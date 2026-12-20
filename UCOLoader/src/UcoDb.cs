// The UCO database (the website's MySQL / MariaDB).
//  - every query runs off the game thread (async); results come back to the game thread through UCOLoader.Post
//  - every value is a parameter, player names too
//  - player key = Steam account id; a failed load = retry later, never an empty loadout / start balance
//  - WRITES (money, items, XP) go through ONE ordered queue: one transaction in flight, each starts with its marker in
//    uc_wq_applied (a re-sent write never lands twice), mirrored to an append-only journal file,
//    a DB that is away = wait, a write the DB refuses = 3 strikes then parked in a file
//  - MANY SERVERS, ONE DATABASE: up to 32 waiting writes go in ONE transaction (one batch = one round trip on MariaDB),
//    at most 8 connections per server, the heartbeat is ONE job (server row + all players + their CS2 loadouts), leaves
//    are sent together once a second, the journal file has the server's port in its name (two servers in one install
//    never share it)
//  - player LOADS are barriers in the same queue: they run after every write queued before them
//  - direct (not queued): the "on the server" rows ucw_online / ucw_server (this server owns them), the ucw_sync /
//    ucw_announce looks (reads), ucw_meta settings rows
//  - tables are made by the website's deploy/install.sh; the loader never creates, drops or alters a table
using System.Data.Common;
using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Logging;
using MlnClody.Debug;
using MySqlConnector;

namespace UCOLoader;

/// <summary>one ucs_equip row + the uc_items row it points at (Type -1 = the item is gone: sold / traded /
/// deleted)</summary>
public sealed class EquipRow
{
    public int Team;
    public int Slot;
    public long Uid;
    public int Def;
    public int Changed;
    public int Type = -1;
    public string Key = "";
    public float Wear;
    public int Seed;
    public int StatTrak = -1;
    public string NameTag = "";
    public string Stickers = "";
    public string Charm = "";
    public int Locked;
}

/// <summary>what a player load / re-read brings back</summary>
public sealed class LoadResult
{
    public readonly List<EquipRow> Rows = new();
    public uint Rev;
    public double Balance;
    public uint Xp;
    public int XpYear;
    public int ActDay;          // the day of the activity values (0 = no uc_activity table)
    public bool HasPrefs, ChatOff, SoundOff;   // !ucochat / !ucosound (uc_players, website schema 22)
    public long PrefsAt;
    public bool DcLinked;       // his Discord is linked (ucw_dc_link row)
    public bool Discord;        // ... and he is on the server's Discord now (kill money + DiscordKillBonus)
    public int ActSecs;
    public uint ActClaimed;
}

/// <summary>one player's "on the server" row (ucw_online); Score / Kills / Deaths = his scoreboard in this match (website
/// admin "Add item" to the best / worst player)</summary>
public sealed record OnlineRow(uint Account, string Name, string Flags, int Team, long Joined, int UserId, int Score = 0, int Kills = 0, int Deaths = 0);

/// <summary>a row of ucw_announce (the website's case openings, gifts, trades ... shown in the game chat)</summary>
public sealed record AnnounceRow(long Id, long Stamp, string Server, uint Account, string Kind, string Player, int Type,
    string Key, int StatTrak, double Value, string Source, int Souvenir, long Uid);

/// <summary>a queued SQL value (kept in the journal as text: type letter + invariant text)</summary>
public sealed class QArg
{
    public string N { get; set; } = "";
    public string T { get; set; } = "s";   // i long, d double, s string
    public string V { get; set; } = "";

    public object Value() => T switch
    {
        "i" => long.Parse(V, CultureInfo.InvariantCulture),
        "d" => double.Parse(V, CultureInfo.InvariantCulture),
        _ => V,
    };
}

public sealed class QStmt
{
    public string Sql { get; set; } = "";
    public List<QArg> Args { get; set; } = new();
}

/// <summary>one queued write (one transaction) or a load barrier (not journaled)</summary>
public sealed class QJob
{
    public string Id { get; set; } = "";
    public uint Account { get; set; }
    public string Tag { get; set; } = "";
    public double Delta { get; set; }        // money change of this write (his shown balance counts it until it lands)
    public long Uid { get; set; }            // StatTrak +1 write (tag "st"): the uc_items uid (StatTrak.cs)
    public List<QStmt> Stmts { get; set; } = new();

    [JsonIgnore] public Func<MySqlConnection, Task<object>>? Load;
    [JsonIgnore] public Action<object?>? Done;
    [JsonIgnore] public int Strikes;
    [JsonIgnore] public int DbgId;
    [JsonIgnore] public bool IsLoad => Load != null;

    public QJob Add(string sql, params (string name, object value)[] args)
    {
        var st = new QStmt { Sql = sql };
        foreach (var (name, value) in args)
        {
            st.Args.Add(value switch
            {
                int or long or uint or short or byte or bool => new QArg
                    { N = name, T = "i", V = Convert.ToInt64(value, CultureInfo.InvariantCulture).ToString(CultureInfo.InvariantCulture) },
                float or double => new QArg { N = name, T = "d", V = Convert.ToDouble(value, CultureInfo.InvariantCulture).ToString("R", CultureInfo.InvariantCulture) },
                _ => new QArg { N = name, T = "s", V = value?.ToString() ?? "" },
            });
        }
        Stmts.Add(st);
        return this;
    }
}

internal enum DbOutcome { Ok, Landed, Again, Down, Bad }

internal sealed class UcoDb
{
    /// <summary>SQL: the balance after + @d, never over @max (Config.MaxBalance, the rest is gone); a balance that is
    /// over it already never goes down because of it, a negative @d always counts</summary>
    internal const string AddMoney = "LEAST(balance + @d, GREATEST(balance, @max))";

    private const int MaxStrikes = 3;
    private const int BatchMax = 32;          // waiting writes sent in one transaction (fewer round trips / commits)
    private const int PoolMax = 8;            // connections per server at most (N servers x 8 << max_connections 151)
    private const double DownRetry = 5.0;
    private const double AgainRetry = 0.1;    // a deadlock / a changed row: the same transaction once more, at once
    private const int AgainMax = 50;          // ... so many times in a row, then it waits like a database that is away
    private const double NotReadyRetry = 30.0;
    private static readonly JsonSerializerOptions Json = new() { WriteIndented = false };
    private static readonly string[] Tables =
        ["uc_players", "uc_items", "uc_log", "uc_wq_applied", "ucs_equip", "ucw_online", "ucw_server", "ucw_sync", "ucw_announce", "ucw_meta"];

    private readonly UCOLoader _p;
    private readonly string _cs;
    private readonly string _server;
    private readonly string _journal;
    private readonly string _oldJournal;
    private readonly string _owedFile;
    private readonly string _parked;
    private readonly DiskQueue _disk;         // every file below dataDir is written by its thread, never by the game's
    private double _diskErrAt;
    private readonly string _idBase;
    private readonly LinkedList<QJob> _queue = new();
    private long _idCounter;
    private bool _ready, _initBusy, _inFlight, _stopping;
    private volatile bool _hasPrefs;   // uc_players.chat_off / sound_off / prefs_at (website schema 22)
    private volatile bool _hasScore;   // ucw_online.score / kills / deaths are there (website schema 17)
    private volatile bool _hasDiscord;   // the Discord link tables (website schema 19)
    private double _retryAt;
    private List<string> _prevMarkers = new();   // markers of the last landed send: deleted by the next one
    private List<QJob>? _flight;
    private int _again;                           // deadlocks in a row
    private int _solo;                            // after a refused batch: this many sends go one write at a time
    private long _matchNo;                        // this server's ucw_server.match_no that landed (read at "database ready")
    private int _matchOwed;                       // match ends / map starts not written yet (DB away): sent with the next beat
    private bool _beatBusy;
    private const int DiskWaitMs = 5000;      // a send waits this long (in the background) for the journal lines before it
    private int _journalLive, _journalDone;
    private bool _journalHold;   // the journal could not be read at the start: never deleted / rewritten in this run
    private int _directFails;

    public readonly bool Configured;
    public bool Ready => _ready;
    public bool HasXp { get; private set; }
    /// <summary>uc_care (website schema 11): a rank up = a Care Package the player picks 2 of 4 from on the
    /// website</summary>
    public bool HasCare { get; private set; }
    /// <summary>uc_care_gift (website schema 13): an admin's gift "on his next drop" - the loader marks it ready at his
    /// match end, the website shows it in his drop window</summary>
    public bool HasGift { get; private set; }
    /// <summary>uc_care_unique (website schema 14): a unique map drop waits in its own, already marked slot of his drop
    /// window and comes with the Claim; without the table it is given at once</summary>
    public bool HasUnique { get; private set; }

    /// <summary>ucw_dc_* (website schema 19): !dcverify, kill money + DiscordKillBonus while on the server's Discord, the
    /// per-match bonus of Discord invites</summary>
    public bool HasDiscord => _hasDiscord;

    /// <summary>uc_players.chat_off / sound_off (website schema 22): !ucochat / !ucosound are remembered; without them
    /// they work until he leaves the server</summary>
    public bool HasPrefs => _hasPrefs;

    /// <summary>uc_activity exists (daily activity time + goals)</summary>
    public bool HasActivity { get; private set; }
    public int Pending => _queue.Count(j => !j.IsLoad);

    public UcoDb(UCOLoader p, DbConfig c, string server, string dataDir)
    {
        _p = p;
        _server = server;
        Configured = c.User.Length > 0 && c.Database.Length > 0;
        _cs = new MySqlConnectionStringBuilder
        {
            Server = c.Host,
            Port = (uint)Math.Clamp(c.Port, 1, 65535),
            Database = c.Database,
            UserID = c.User,
            Password = c.Password,
            CharacterSet = "utf8mb4",
            ConnectionTimeout = 5,
            DefaultCommandTimeout = 15,
            Pooling = true,
            MaximumPoolSize = PoolMax,
            ConnectionIdleTimeout = 60,
            SslMode = SslModeOf(p, c),
            SslCa = c.SslCa,
        }.ConnectionString;
        Directory.CreateDirectory(dataDir);
        var port = ServerPort();
        // the port in the name: two servers started from one install (shared addons folder) never share a journal
        _journal = Path.Combine(dataDir, $"pending_writes_{port}.journal");
        _oldJournal = Path.Combine(dataDir, "pending_writes.journal");   // older versions: one file without the port
        _parked = Path.Combine(dataDir, $"parked_writes_{port}.txt");
        _owedFile = Path.Combine(dataDir, $"match_owed_{port}.txt");
        _disk = new DiskQueue("uco-disk", (file, msg) => _p.Post(() => DiskError(file, msg)));
        // unique write ids across servers sharing one DB; uc_wq_applied.id is VARCHAR(64)
        _idBase = $"{(uint)Environment.MachineName.GetHashCode():x8}-{port:x}-{DateTimeOffset.UtcNow.ToUnixTimeSeconds():x}-{Random.Shared.Next():x8}";
    }

    /// <summary>config Database.SslMode: Preferred (encrypted when the database offers it), Required (always encrypted,
    /// but nobody checks who answers), VerifyCA / VerifyFull (the certificate too, SslCa = the CA file), None. A word
    /// it does not know = VerifyFull, never less than was meant. A database on another machine without a check = said
    /// once.</summary>
    private static MySqlSslMode SslModeOf(UCOLoader p, DbConfig c)
    {
        if (!Enum.TryParse<MySqlSslMode>(c.SslMode.Trim(), true, out var mode) || !Enum.IsDefined(mode))
        {
            p.Logger.LogError("UCOLoader: Database.SslMode \"{Mode}\" is not None / Preferred / Required / VerifyCA / VerifyFull - VerifyFull is used", c.SslMode);
            mode = MySqlSslMode.VerifyFull;
        }
        var host = c.Host.Trim();
        if (mode < MySqlSslMode.VerifyCA && c.User.Length > 0 && host is not ("127.0.0.1" or "localhost" or "::1" or "") && !host.StartsWith('/'))
            p.Logger.LogWarning("UCOLoader: the database is on another machine and Database.SslMode is {Mode}: nobody checks that it is really your database. " +
                "Use VerifyCA / VerifyFull with SslCa, or a VPN / tunnel", mode);
        return mode;
    }

    /// <summary>this server's port for the file names, the command line first: at a server START the plugin loads
    /// before the cvar hostport is set (it still says 27015), after a plugin reload it is right - the cvar alone would
    /// make a server on 27016 look for its waiting writes in two different files and never send some of them.</summary>
    private static int ServerPort()
    {
        var port = 0;
        try
        {
            var args = File.Exists("/proc/self/cmdline")
                ? File.ReadAllText("/proc/self/cmdline").Split('\0', StringSplitOptions.RemoveEmptyEntries)
                : Environment.GetCommandLineArgs();
            for (var i = 0; i + 1 < args.Length; i++)
            {
                if (args[i].ToLowerInvariant() is "-port" or "+hostport" or "-hostport" && int.TryParse(args[i + 1], out var n) && n is > 0 and < 65536)
                    port = n;
            }
        }
        catch (Exception)
        {
            // not readable: the cvar below
        }
        return port > 0 ? port : CounterStrikeSharp.API.Modules.Cvars.ConVar<int>.Find("hostport")?.Value ?? 0;
    }

    // ------------------------------------------------------------------ game thread API

    public void Start()
    {
        try
        {
            if (File.Exists(_owedFile) && int.TryParse(File.ReadAllText(_owedFile).Trim(), NumberStyles.Integer, CultureInfo.InvariantCulture, out var owed) && owed > 0)
                _matchOwed = Math.Min(owed, 1000);
        }
        catch (Exception e)
        {
            _p.Logger.LogError("UCOLoader: match count file: {Msg}", e.Message);
        }
        ReplayJournal();
        BeginInit();
    }

    /// <summary>nothing is being sent and nothing can be sent now (no jobs, or the database is away and the next try
    /// waits)</summary>
    public bool Idle => _ready ? !_inFlight && (_queue.Count == 0 || _p.Now < _retryAt) : !Configured || (!_initBusy && _p.Now < _retryAt);

    /// <summary>every frame on the game thread</summary>
    public void Pump(double now)
    {
        if (_stopping || !Configured)
            return;
        if (!_ready)
        {
            if (!_initBusy && now >= _retryAt)
                BeginInit();
            return;
        }
        if (_inFlight || _queue.Count == 0 || now < _retryAt)
            return;
        // a load is a barrier: alone. Writes: the waiting ones up to the next load, BatchMax at most, one transaction
        var batch = new List<QJob>();
        var max = _solo > 0 ? 1 : BatchMax;
        for (var n = _queue.First; n != null && batch.Count < max; n = n.Next)
        {
            if (n.Value.IsLoad)
            {
                if (batch.Count == 0)
                    batch.Add(n.Value);
                break;
            }
            batch.Add(n.Value);
        }
        if (_solo > 0 && !batch[0].IsLoad)
            _solo--;
        Send(batch);
    }

    public QJob NewWrite(uint account, string tag, double delta = 0) =>
        new() { Id = $"{_idBase}-{++_idCounter}", Account = account, Tag = tag, Delta = delta };

    public void Queue(QJob job)
    {
        if (!Configured || job.Stmts.Count == 0)
            return;
        Journal(() => "+" + JsonSerializer.Serialize(job, Json));   // nobody changes a job after this
        _journalLive++;
        _queue.AddLast(job);
        _p.Dbg.Line("db", "queue", $"id={job.Id} a={job.Account} tag={job.Tag} n={job.Stmts.Count} q={_queue.Count}");
    }

    /// <summary>money of his writes that are still waiting (his shown balance = DB balance + this)</summary>
    public double PendingDelta(uint account) => _queue.Where(j => !j.IsLoad && j.Account == account).Sum(j => j.Delta);

    /// <summary>StatTrak +1 writes of this item still waiting (a re-read counts them, so a kill never looks like a
    /// website change)</summary>
    public int PendingSt(long uid) => _queue.Count(j => !j.IsLoad && j.Tag == "st" && j.Uid == uid);

    /// <summary>a player's equipped items + balance + XP + sync revision, read AFTER every write queued before
    /// it</summary>
    public void QueueLoad(uint account, string name, double startBalance, Action<LoadResult?> done)
    {
        if (!Configured)
        {
            done(null);
            return;
        }
        // HasXp / HasActivity are read when the job RUNS (Pump sends it only after "database ready"), not when it is
        // queued: a player who is on the server during a plugin load is queued before the tables are known = XP 0, a
        // wrong rank at his next rank up
        _queue.AddLast(new QJob
        {
            Id = "load-" + account,
            Account = account,
            Load = c => LoadPlayer(c, account, name, startBalance, HasXp, HasActivity ? UCOLoader.Today() : 0),
            Done = o => done(o as LoadResult),
        });
    }

    /// <summary>the medal his "medal" write queued just before gave him at that moment (GiveMedal): its item key, null
    /// = not known</summary>
    public void QueueMedalRead(uint account, long stamp, Action<string?> done)
    {
        _queue.AddLast(new QJob
        {
            Id = "medal-" + account,
            Account = account,
            Load = async c =>
            {
                await using var cmd = Cmd(c, null, "SELECT item_key FROM ucw_announce WHERE account_id = @a AND stamp = @t AND kind = 'drop' AND source = 'medal' ORDER BY id DESC LIMIT 1",
                    ("@a", account), ("@t", stamp));
                return await cmd.ExecuteScalarAsync().ConfigureAwait(false) as string ?? "";
            },
            Done = o => done(o as string is { Length: > 0 } k ? k : null),
        });
    }

    /// <summary>invite codes: pay every inviter whose invited player is here with him now, once per this server's match.
    /// Runs in the write queue's order (after his earlier writes) like a load; exactly once by itself: the ucw_ref_match
    /// row (invitee, server, match_no) is inserted first and only a NEW row pays (INSERT IGNORE affected rows, same
    /// transaction) - a re-run, a reload or a second server never pays that match again.
    /// Tables missing / no rights (website schema &lt; 16, grants) = nothing paid, a debug line, the queue goes
    /// on.</summary>
    public void QueueReferral(IReadOnlyList<uint> here, double amount, double max, bool log, Action<List<(uint Inviter, uint Invitee, double Amount)>?> done)
    {
        if (!Configured || here.Count < 2 || amount <= 0)
        {
            done(null);
            return;
        }
        var list = here.ToArray();
        _queue.AddLast(new QJob
        {
            Id = "ref-" + DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
            Load = c => RefPay(c, list, amount, max, log),
            Done = o => done(o as List<(uint, uint, double)>),
        });
    }

    private async Task<object> RefPay(MySqlConnection c, uint[] here, double amount, double max, bool log)
    {
        var paid = new List<(uint Inviter, uint Invitee, double Amount)>();
        try
        {
            var inList = string.Join(",", here.Select(a => a.ToString(CultureInfo.InvariantCulture)));   // uints only
            await using var tx = await c.BeginTransactionAsync().ConfigureAwait(false);
            long match;
            await using (var cmd = Cmd(c, tx, "SELECT match_no FROM ucw_server WHERE server = @s", ("@s", _server)))
            {
                var o = await cmd.ExecuteScalarAsync().ConfigureAwait(false);
                if (o == null || o is DBNull)
                    return paid;
                match = Convert.ToInt64(o, CultureInfo.InvariantCulture);
            }
            // website invite codes (ucw_ref) + Discord invites (ucw_dc_ref; one invite per player, so a pair is never in
            // both): each pays in its own match table, once per invited player per match
            var pairs = new List<(uint inviter, uint invitee, bool dc)>();
            foreach (var (table, dc) in _hasDiscord ? new[] { ("ucw_ref", false), ("ucw_dc_ref", true) } : new[] { ("ucw_ref", false) })
            {
                await using var cmd = Cmd(c, tx, $"SELECT inviter, invitee FROM {table} WHERE invitee IN ({inList}) AND inviter IN ({inList})");
                await using var r = await cmd.ExecuteReaderAsync().ConfigureAwait(false);
                while (await r.ReadAsync().ConfigureAwait(false))
                    pairs.Add((Convert.ToUInt32(r.GetValue(0), CultureInfo.InvariantCulture), Convert.ToUInt32(r.GetValue(1), CultureInfo.InvariantCulture), dc));
            }
            var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            foreach (var (inviter, invitee, dc) in pairs)
            {
                var n = await Exec(c, tx, $@"INSERT IGNORE INTO {(dc ? "ucw_dc_ref_match" : "ucw_ref_match")} (invitee, server, match_no, inviter, amount, paid)
                    VALUES (@e, @s, @m, @i, @d, @t)", ("@e", invitee), ("@s", _server), ("@m", match), ("@i", inviter), ("@d", amount), ("@t", now))
                    .ConfigureAwait(false);
                if (n != 1)
                    continue;   // this match was paid already
                await Exec(c, tx, $"UPDATE uc_players SET balance = {AddMoney} WHERE account_id = @i", ("@d", amount), ("@max", max), ("@i", inviter)).ConfigureAwait(false);
                if (log)
                    await Exec(c, tx, @"INSERT INTO uc_log (account_id, amount, balance, reason, stamp)
                        SELECT account_id, @d, balance, @r, @t FROM uc_players WHERE account_id = @i",
                        ("@i", inviter), ("@d", amount), ("@r", (dc ? "discord_match [" : "referral_match [") + invitee + "]"), ("@t", now)).ConfigureAwait(false);
                paid.Add((inviter, invitee, amount));
            }
            await tx.CommitAsync().ConfigureAwait(false);
        }
        catch (MySqlException e)
        {
            paid.Clear();
            _p.Post(() => _p.Dbg.Line("dec", "referral", $"why=db err={DbgLog.Q(e.Message)}"));
        }
        return paid;
    }

    /// <summary>Unload: send what is left (blocking, a few seconds at most); the rest stays in the journal</summary>
    public void Stop()
    {
        _stopping = true;
        try
        {
            StopDb();
        }
        finally
        {
            if (!_disk.Close(5000))
                _p.Logger.LogError("UCOLoader: the disk did not answer in time - the last journal lines may be missing");
        }
    }

    private void StopDb()
    {
        if (!_ready)
            return;
        var deadline = DateTime.UtcNow.AddSeconds(3);
        // markers whose write is known to have landed (the last answered send + what lands here): not needed any more
        var known = new List<string>(_prevMarkers);
        try
        {
            using var c = new MySqlConnection(_cs);
            c.Open();
            foreach (var job in _queue.Where(j => !j.IsLoad).ToList())
            {
                if (DateTime.UtcNow > deadline || _flight?.Contains(job) == true)
                    continue;   // the one in flight may still land: its marker decides on the next start
                using var tx = c.BeginTransaction();
                try
                {
                    using var m = new MySqlCommand("INSERT INTO uc_wq_applied (id, ts) VALUES (@id, @ts)", c, tx);
                    m.Parameters.AddWithValue("@id", job.Id);
                    m.Parameters.AddWithValue("@ts", DateTimeOffset.UtcNow.ToUnixTimeSeconds());
                    m.ExecuteNonQuery();
                }
                catch (MySqlException e) when (e.ErrorCode == MySqlErrorCode.DuplicateKeyEntry)
                {
                    tx.Rollback();
                    Done(job);   // landed before (only the marker says so - a duplicate inside a write is an error)
                    continue;
                }
                foreach (var st in job.Stmts)
                {
                    using var cmd = new MySqlCommand(st.Sql, c, tx);
                    foreach (var a in st.Args)
                        cmd.Parameters.AddWithValue(a.N, a.Value());
                    cmd.ExecuteNonQuery();
                }
                tx.Commit();
                Done(job);
                known.Add(job.Id);
            }
            // their "-" lines first, then the markers: the other way round a crash in between would send them again
            var disk = _disk.Flushed();
            if (known.Count > 0 && DateTime.UtcNow <= deadline.AddSeconds(1) && disk.Wait(1000) && disk.Result)
            {
                using var del = new MySqlCommand("DELETE FROM uc_wq_applied WHERE id IN (" + string.Join(", ", known.Select((_, i) => "@p" + i)) + ")", c);
                for (var i = 0; i < known.Count; i++)
                    del.Parameters.AddWithValue("@p" + i, known[i]);
                del.ExecuteNonQuery();
            }
        }
        catch (Exception e)
        {
            _p.Logger.LogError("UCOLoader: {N} database writes wait in the journal for the next start ({Msg})", Pending, e.Message);
        }
    }

    // ------------------------------------------------------------------ init

    private void BeginInit()
    {
        if (!Configured)
            return;
        _initBusy = true;
        Task.Run(InitAsync).ContinueWith(t =>
        {
            var (ok, hasXp, hasCare, hasAct, hasGift, hasUnique, err) = t.IsFaulted ? (false, false, false, false, false, false, t.Exception?.GetBaseException().Message ?? "?") : t.Result;
            _p.Post(() =>
            {
                _initBusy = false;
                if (!ok)
                {
                    _retryAt = _p.Now + NotReadyRetry;
                    _p.Logger.LogError("UCOLoader: database not ready ({Err}) - next try in {S} s", err, NotReadyRetry);
                    _p.Dbg.Err("db_init", $"err={DbgLog.Q(err)}");
                    return;
                }
                _ready = true;
                HasXp = hasXp;
                HasCare = hasCare;
                HasGift = hasGift;
                HasUnique = hasUnique;
                HasActivity = hasAct;
                _p.Logger.LogInformation("UCOLoader: database ready (XP table: {Xp}, Care Package table: {Care}, activity table: {Act}), {N} saved writes waiting",
                    hasXp ? "yes" : "no - run the website's install.sh", hasCare ? "yes" : "no - rank up items are given at once",
                    hasAct ? "yes" : "no - activity time is not counted", Pending);
                _p.Dbg.Line("db", "ready", $"xp={DbgLog.B(hasXp)} care={DbgLog.B(hasCare)} gift={DbgLog.B(hasGift)} unique={DbgLog.B(hasUnique)} pending={Pending}");
                _p.OnDbReady();
            });
        });
    }

    private async Task<(bool ok, bool hasXp, bool hasCare, bool hasAct, bool hasGift, bool hasUnique, string err)> InitAsync()
    {
        try
        {
            await using var c = await Open().ConfigureAwait(false);
            var have = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            await using (var cmd = Cmd(c, null, "SELECT table_name FROM information_schema.tables WHERE table_schema = DATABASE()"))
            await using (var r = await cmd.ExecuteReaderAsync().ConfigureAwait(false))
            {
                while (await r.ReadAsync().ConfigureAwait(false))
                    have.Add(r.GetString(0));
            }
            var missing = Tables.Where(t => !have.Contains(t)).ToList();
            await using (var cmd = Cmd(c, null, "SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'ucw_online' AND column_name = 'score'"))
                _hasScore = Convert.ToInt64(await cmd.ExecuteScalarAsync().ConfigureAwait(false), CultureInfo.InvariantCulture) > 0;
            await using (var cmd = Cmd(c, null, "SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'uc_players' AND column_name IN ('chat_off', 'sound_off', 'prefs_at')"))
                _hasPrefs = Convert.ToInt64(await cmd.ExecuteScalarAsync().ConfigureAwait(false), CultureInfo.InvariantCulture) == 3;
            _hasDiscord = new[] { "ucw_dc_link", "ucw_dc_code", "ucw_dc_typed", "ucw_dc_ref", "ucw_dc_ref_match" }.All(have.Contains);
            if (missing.Count > 0)
                return (false, false, false, false, false, false, "tables missing: " + string.Join(", ", missing) + " - run the website's deploy/install.sh");
            // this server's match counter as it is in the DB: the heartbeat writes "at least this + the owed ones" (an
            // absolute value this server owns, GREATEST = a heartbeat sent twice never counts a match twice)
            await using (var cmd = Cmd(c, null, "SELECT match_no FROM ucw_server WHERE server = @s", ("@s", _server)))
            {
                var o = await cmd.ExecuteScalarAsync().ConfigureAwait(false);
                Interlocked.Exchange(ref _matchNo, o is null or DBNull ? 0 : Convert.ToInt64(o, CultureInfo.InvariantCulture));
            }
            // old write markers (30 days; every server's own writes land within seconds)
            await Exec(c, null, "DELETE FROM uc_wq_applied WHERE ts < @t",
                ("@t", DateTimeOffset.UtcNow.ToUnixTimeSeconds() - 30L * 86400)).ConfigureAwait(false);
            return (true, have.Contains("uc_xp"), have.Contains("uc_care"), have.Contains("uc_activity"), have.Contains("uc_care_gift"),
                have.Contains("uc_care_unique"), "");
        }
        catch (Exception e)
        {
            return (false, false, false, false, false, false, e.Message);
        }
    }

    // ------------------------------------------------------------------ queue

    private void Send(List<QJob> batch)
    {
        _inFlight = true;
        _flight = batch;
        foreach (var job in batch)
            job.DbgId = _p.Dbg.AsyncBegin(job.IsLoad ? "db_load" : "db_write", $"jid={job.Id} a={job.Account} tag={job.Tag} batch={batch.Count}");
        var prev = _prevMarkers.ToArray();
        // the journal first, then the database - waited for in the background, the game goes on. A disk that does
        // not answer or is full: the money still goes to the database, only the old markers stay (pruned after 30 days)
        var disk = batch[0].IsLoad ? Task.FromResult(true) : _disk.Flushed();
        Task.Run(async () =>
        {
            var safe = await Task.WhenAny(disk, Task.Delay(DiskWaitMs)).ConfigureAwait(false) == disk && await disk.ConfigureAwait(false);
            return await SendAsync(batch, safe ? prev : []).ConfigureAwait(false);
        }).ContinueWith(t =>
        {
            var res = t.IsFaulted ? (DbOutcome.Down, t.Exception?.GetBaseException().Message ?? "?", (object?)null, (HashSet<string>?)null) : t.Result;
            _p.Post(() => Finish(batch, res));
        });
    }

    private void Finish(List<QJob> batch, (DbOutcome outcome, string err, object? result, HashSet<string>? landed) res)
    {
        if (!ReferenceEquals(_flight, batch))
            return;
        _inFlight = false;
        _flight = null;
        foreach (var job in batch)
        {
            var off = res.outcome == DbOutcome.Ok || (res.outcome == DbOutcome.Landed && res.landed!.Contains(job.Id));
            _p.Dbg.AsyncEnd(job.IsLoad ? "db_load" : "db_write", job.DbgId, off,
                $"out={(res.outcome == DbOutcome.Landed && !off ? "Again" : res.outcome.ToString())}{(res.err.Length > 0 ? " err=" + DbgLog.Q(res.err) : "")}");
        }
        var head = batch[0];
        if (res.outcome == DbOutcome.Again && ++_again > AgainMax)
            res.outcome = DbOutcome.Down;
        if (res.outcome != DbOutcome.Again)
            _again = 0;
        switch (res.outcome)
        {
            case DbOutcome.Again:
                // the server undid the whole transaction because of somebody else's: everything stays where it is (a load
                // too) and goes again, no strike
                _retryAt = _p.Now + AgainRetry;
                break;
            case DbOutcome.Ok:
                foreach (var job in batch)
                    Done(job);
                if (head.IsLoad)
                    head.Done?.Invoke(res.result);
                else
                    _prevMarkers = batch.Select(j => j.Id).ToList();
                break;
            case DbOutcome.Landed:
                // an earlier send of these landed, its answer was lost: off the queue, the others go again
                foreach (var job in batch.Where(j => res.landed!.Contains(j.Id)))
                    Done(job);
                _prevMarkers = res.landed!.ToList();
                break;
            case DbOutcome.Down:
                if (head.IsLoad)
                {
                    // a load is not kept: the player retries it himself (his state stays as it is)
                    _queue.Remove(head);
                    head.Done?.Invoke(null);
                }
                _retryAt = _p.Now + DownRetry;
                _p.Dbg.Warn("db_down", $"jid={head.Id} batch={batch.Count} retry={DownRetry} err={DbgLog.Q(res.err)}");
                _p.DbError("queue", res.err, 1);
                break;
            case DbOutcome.Bad:
                if (batch.Count > 1)
                {
                    // the database refuses one of these: send them one at a time to find it (no strike for the others)
                    _solo = batch.Count;
                    _retryAt = _p.Now + 1;
                    _p.Dbg.Warn("db_batch_refused", $"batch={batch.Count} err={DbgLog.Q(res.err)}");
                    break;
                }
                head.Strikes++;
                _p.Logger.LogError("UCOLoader: database refused {Id} ({Err}), strike {N}/{Max}", head.Id, res.err, head.Strikes, MaxStrikes);
                if (head.Strikes < MaxStrikes)
                {
                    _retryAt = _p.Now + 1;
                    break;
                }
                Done(head);
                if (head.IsLoad)
                {
                    head.Done?.Invoke(null);
                    break;
                }
                // a write that can never land must not block the queue: park it
                ParkText(res.err, JsonSerializer.Serialize(head, Json));
                _p.Dbg.Err("db_parked", $"jid={head.Id} err={DbgLog.Q(res.err)}");
                break;
        }
    }

    private void Done(QJob job)
    {
        _queue.Remove(job);
        if (job.IsLoad)
            return;
        Journal(() => "-" + job.Id);
        _journalLive = Math.Max(0, _journalLive - 1);
        _journalDone++;
        CompactJournalIfNeeded();
    }

    /// <summary>one send: a load alone, or up to BatchMax writes in ONE transaction - their markers (one row each, one
    /// statement), the delete of the last send's markers, then every statement in queue order. MySqlBatch: one round
    /// trip on MariaDB 10.2+, plain one-after-another elsewhere (same result).</summary>
    private async Task<(DbOutcome, string, object?, HashSet<string>?)> SendAsync(List<QJob> batch, string[] prev)
    {
        try
        {
            await using var c = await Open().ConfigureAwait(false);
            if (batch[0].Load is { } load)
                return (DbOutcome.Ok, "", await load(c).ConfigureAwait(false), null);
            await using var tx = await c.BeginTransactionAsync().ConfigureAwait(false);
            await using var b = new MySqlBatch(c, tx);
            var mark = new MySqlBatchCommand("INSERT INTO uc_wq_applied (id, ts) VALUES " +
                string.Join(", ", batch.Select((_, i) => $"(@m{i}, @ts)")));
            for (var i = 0; i < batch.Count; i++)
                mark.Parameters.AddWithValue("@m" + i, batch[i].Id);
            mark.Parameters.AddWithValue("@ts", DateTimeOffset.UtcNow.ToUnixTimeSeconds());
            b.BatchCommands.Add(mark);
            if (prev.Length > 0)
            {
                var del = new MySqlBatchCommand("DELETE FROM uc_wq_applied WHERE id IN (" + string.Join(", ", prev.Select((_, i) => "@p" + i)) + ")");
                for (var i = 0; i < prev.Length; i++)
                    del.Parameters.AddWithValue("@p" + i, prev[i]);
                b.BatchCommands.Add(del);
            }
            foreach (var job in batch)
            {
                foreach (var st in job.Stmts)
                {
                    var cmd = new MySqlBatchCommand(st.Sql);
                    foreach (var a in st.Args)
                        cmd.Parameters.AddWithValue(a.N, a.Value());
                    b.BatchCommands.Add(cmd);
                }
            }
            try
            {
                await b.ExecuteNonQueryAsync().ConfigureAwait(false);
            }
            catch (MySqlException e) when (e.ErrorCode == MySqlErrorCode.DuplicateKeyEntry)
            {
                await tx.RollbackAsync().ConfigureAwait(false);
                // which of these landed before (their markers are there)? none = the duplicate is in a write itself
                var landed = await Applied(c, batch).ConfigureAwait(false);
                if (landed.Count > 0)
                    return (DbOutcome.Landed, "", null, landed);
                throw;
            }
            await tx.CommitAsync().ConfigureAwait(false);
            return (DbOutcome.Ok, "", null, null);
        }
        catch (Exception e)
        {
            if (IsAgain(e))
                return (DbOutcome.Again, e.Message, null, null);
            if (IsWaiting(e))
                return (DbOutcome.Down, e.Message, null, null);
            // the DB answers a probe -> a write itself is bad (strike / one at a time); no answer -> the DB is away
            // (wait)
            return (await Probe().ConfigureAwait(false) ? DbOutcome.Bad : DbOutcome.Down, e.Message, null, null);
        }
    }

    private static async Task<HashSet<string>> Applied(MySqlConnection c, List<QJob> batch)
    {
        var names = batch.Select((_, i) => "@m" + i).ToArray();
        var set = new HashSet<string>();
        await using var cmd = Cmd(c, null, $"SELECT id FROM uc_wq_applied WHERE id IN ({string.Join(", ", names)})",
            batch.Select((j, i) => (names[i], (object)j.Id)).ToArray());
        await using var r = await cmd.ExecuteReaderAsync().ConfigureAwait(false);
        while (await r.ReadAsync().ConfigureAwait(false))
            set.Add(r.GetString(0));
        return set;
    }

    private async Task<object> LoadPlayer(MySqlConnection c, uint acc, string name, double startBalance, bool hasXp, int actDay)
    {
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var res = new LoadResult();
        // his row (new player = start balance, like the website), name + last seen (he is on this server now)
        await Exec(c, null, "INSERT IGNORE INTO uc_players (account_id, name, balance, created, last_seen) VALUES (@a, @n, @b, @t, @t)",
            ("@a", acc), ("@n", Cut(name, 64)), ("@b", startBalance), ("@t", now)).ConfigureAwait(false);
        await Exec(c, null, "UPDATE uc_players SET name = @n, last_seen = @t WHERE account_id = @a",
            ("@a", acc), ("@n", Cut(name, 64)), ("@t", now)).ConfigureAwait(false);
        await using (var cmd = Cmd(c, null, "SELECT balance FROM uc_players WHERE account_id = @a", ("@a", acc)))
        {
            var v = await cmd.ExecuteScalarAsync().ConfigureAwait(false);
            if (v is null or DBNull)
                throw new InvalidOperationException("no player row after INSERT IGNORE");   // a failed load, never an empty player
            res.Balance = Convert.ToDouble(v, CultureInfo.InvariantCulture);
        }
        if (_hasPrefs)
        {
            await using var cmd = Cmd(c, null, "SELECT chat_off, sound_off, prefs_at FROM uc_players WHERE account_id = @a", ("@a", acc));
            await using var r = await cmd.ExecuteReaderAsync().ConfigureAwait(false);
            if (await r.ReadAsync().ConfigureAwait(false))
            {
                res.ChatOff = Convert.ToInt32(r.GetValue(0), CultureInfo.InvariantCulture) != 0;
                res.SoundOff = Convert.ToInt32(r.GetValue(1), CultureInfo.InvariantCulture) != 0;
                res.PrefsAt = Convert.ToInt64(r.GetValue(2), CultureInfo.InvariantCulture);
                res.HasPrefs = true;
            }
        }
        await using (var cmd = Cmd(c, null, @"SELECT e.team, e.slot, e.uid, e.def, e.changed, i.type, i.item_key, i.wear, i.seed,
                   i.stattrak, i.nametag, i.stickers, i.charm, i.locked
            FROM ucs_equip e LEFT JOIN uc_items i ON i.uid = e.uid AND i.account_id = e.accountid
            WHERE e.accountid = @a", ("@a", acc)))
        await using (var r = await cmd.ExecuteReaderAsync().ConfigureAwait(false))
        {
            while (await r.ReadAsync().ConfigureAwait(false))
            {
                var row = new EquipRow
                {
                    Team = r.GetInt32(0),
                    Slot = r.GetInt32(1),
                    Uid = r.GetInt64(2),
                    Def = r.GetInt32(3),
                    Changed = r.GetInt32(4),
                };
                if (!r.IsDBNull(5))
                {
                    row.Type = r.GetInt32(5);
                    row.Key = r.GetString(6);
                    row.Wear = r.GetFloat(7);
                    row.Seed = r.GetInt32(8);
                    row.StatTrak = r.GetInt32(9);
                    row.NameTag = r.GetString(10);
                    row.Stickers = r.GetString(11);
                    row.Charm = r.GetString(12);
                    row.Locked = r.GetInt32(13);
                }
                res.Rows.Add(row);
            }
        }
        await using (var cmd = Cmd(c, null, "SELECT rev FROM ucw_sync WHERE account_id = @a", ("@a", acc)))
        {
            if (await cmd.ExecuteScalarAsync().ConfigureAwait(false) is { } v and not DBNull)
                res.Rev = Convert.ToUInt32(v, CultureInfo.InvariantCulture);
        }
        if (hasXp)
        {
            await using var cmd = Cmd(c, null, "SELECT xp, year FROM uc_xp WHERE account_id = @a", ("@a", acc));
            await using var r = await cmd.ExecuteReaderAsync().ConfigureAwait(false);
            if (await r.ReadAsync().ConfigureAwait(false))
            {
                res.Xp = Convert.ToUInt32(r.GetValue(0), CultureInfo.InvariantCulture);
                res.XpYear = Convert.ToInt32(r.GetValue(1), CultureInfo.InvariantCulture);
            }
        }
        if (actDay > 0)
        {
            await using var cmd = Cmd(c, null, "SELECT seconds, claimed FROM uc_activity WHERE account_id = @a AND day = @d", ("@a", acc), ("@d", actDay));
            await using var r = await cmd.ExecuteReaderAsync().ConfigureAwait(false);
            if (await r.ReadAsync().ConfigureAwait(false))
            {
                res.ActSecs = Convert.ToInt32(r.GetValue(0), CultureInfo.InvariantCulture);
                res.ActClaimed = Convert.ToUInt32(r.GetValue(1), CultureInfo.InvariantCulture);
            }
            res.ActDay = actDay;   // no row = nothing played that day yet (the row exists after the first save)
        }
        if (_hasDiscord)
        {
            try
            {
                await using var cmd = Cmd(c, null, "SELECT in_guild FROM ucw_dc_link WHERE account_id = @a", ("@a", acc));
                if (await cmd.ExecuteScalarAsync().ConfigureAwait(false) is { } v and not DBNull)
                    (res.DcLinked, res.Discord) = (true, Convert.ToInt32(v, CultureInfo.InvariantCulture) == 1);
            }
            catch (MySqlException)
            {
                // no right on the table yet (GRANT): no Discord bonus, the load itself goes on
            }
        }
        return res;
    }

    // ------------------------------------------------------------------ direct (not queued)

    /// <summary>run a direct job off the game thread; its result (or null after an error) comes back on the game
    /// thread</summary>
    private void Run<T>(string what, Func<MySqlConnection, Task<T>> job, Action<T?> done) where T : class
    {
        if (!Configured || !_ready)
        {
            done(null);
            return;
        }
        Task.Run(async () =>
        {
            try
            {
                await using var c = await Open().ConfigureAwait(false);
                var r = await job(c).ConfigureAwait(false);
                Interlocked.Exchange(ref _directFails, 0);
                _p.Post(() => done(r));
            }
            catch (Exception e)
            {
                var n = Interlocked.Increment(ref _directFails);
                _p.Post(() =>
                {
                    _p.DbError(what, e.Message, n);
                    done(null);
                });
            }
        });
    }

    /// <summary>sync revisions of these players (the website raises one after every change of his items /
    /// money)</summary>
    public void PollRevs(IReadOnlyList<uint> accs, Action<Dictionary<uint, uint>?> done)
    {
        Run("revs", async c =>
        {
            var map = new Dictionary<uint, uint>();
            if (accs.Count == 0)
                return map;
            var names = accs.Select((_, i) => "@a" + i).ToArray();
            await using var cmd = Cmd(c, null, $"SELECT account_id, rev FROM ucw_sync WHERE account_id IN ({string.Join(',', names)})",
                accs.Select((a, i) => (names[i], (object)a)).ToArray());
            await using var r = await cmd.ExecuteReaderAsync().ConfigureAwait(false);
            while (await r.ReadAsync().ConfigureAwait(false))
                map[Convert.ToUInt32(r.GetValue(0), CultureInfo.InvariantCulture)] = Convert.ToUInt32(r.GetValue(1), CultureInfo.InvariantCulture);
            return map;
        }, done);
    }

    /// <summary>Name tag VIP (NameTagVip.cs): which of these accounts are in the website's Steam group (ucw_group = its
    /// member list, written by the website's group worker; read only)</summary>
    public void GroupMembers(IReadOnlyList<uint> accs, Action<HashSet<uint>?> done)
    {
        Run("group_read", async c =>
        {
            var set = new HashSet<uint>();
            if (accs.Count == 0)
                return set;
            var names = accs.Select((_, i) => "@a" + i).ToArray();
            await using var cmd = Cmd(c, null, $"SELECT account_id FROM ucw_group WHERE account_id IN ({string.Join(',', names)})",
                accs.Select((a, i) => (names[i], (object)a)).ToArray());
            await using var r = await cmd.ExecuteReaderAsync().ConfigureAwait(false);
            while (await r.ReadAsync().ConfigureAwait(false))
                set.Add(Convert.ToUInt32(r.GetValue(0), CultureInfo.InvariantCulture));
            return set;
        }, done);
    }

    /// <summary>the website's Admin panel settings in one read (read only; missing rows are not in the map): Name tag VIP
    /// (ucw_meta 'ntv_name' / 'ntv_tag' + the Steam group's 32-bit id 'group_id32', NameTagVip.cs), the kill money by
    /// rank 'rb_n' / 'rb:NN' and by player 'pb:<account>' (RankBonus.cs; 'now' = the database's clock)</summary>
    public void NtvSettings(Action<Dictionary<string, string>?> done)
    {
        Run("ntv_read", async c =>
        {
            var map = new Dictionary<string, string>(StringComparer.Ordinal);
            await using var cmd = Cmd(c, null, "SELECT k, v FROM ucw_meta WHERE k IN ('ntv_name', 'ntv_tag', 'group_id32', 'rb_n') OR k LIKE 'rb:%' OR k LIKE 'pb:%' " +
                "UNION ALL SELECT 'now', CAST(UNIX_TIMESTAMP() AS CHAR)");
            await using var r = await cmd.ExecuteReaderAsync().ConfigureAwait(false);
            while (await r.ReadAsync().ConfigureAwait(false))
                map[r.GetString(0)] = r.IsDBNull(1) ? "" : r.GetString(1);
            return map;
        }, done);
    }

    /// <summary>a match ended / a new map started: ucw_server.match_no + 1, written with the next heartbeat (kept while
    /// the DB is away - invite codes and gifts count matches by it)</summary>
    public void CountMatch()
    {
        _matchOwed++;
        SaveOwed();
    }

    /// <summary>the owed match count survives a plugin reload / server restart too (a file next to the journal)</summary>
    private void SaveOwed()
    {
        var owed = _matchOwed.ToString(CultureInfo.InvariantCulture);
        if (_matchOwed > 0)
            _disk.Write(_owedFile, () => owed);
        else
            _disk.Delete(_owedFile);
    }

    /// <summary>ONE job: this server's row + every player's "on the server" row + the CS2 loadouts that changed.
    /// Busy (the last one has not answered) = false, nothing sent: the caller tries again a second later.
    /// done(false) = not written (the caller sends the loadouts again).</summary>
    public bool Heartbeat(IReadOnlyList<OnlineRow> rows, string map, IReadOnlyList<(uint acc, List<(int team, int slot, int def)> list)> cslo,
        Action<bool> done)
    {
        if (_beatBusy || !Configured || !_ready)
            return false;
        _beatBusy = true;
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var owed = _matchOwed;
        var target = Interlocked.Read(ref _matchNo) + owed;
        var score = _hasScore;
        Run("heartbeat", async c =>
        {
            await using var tx = await c.BeginTransactionAsync().ConfigureAwait(false);
            await using var b = new MySqlBatch(c, tx);
            var sv = new MySqlBatchCommand(@"INSERT INTO ucw_server (server, map, match_no, seen) VALUES (@s, @m, @n, @t)
                ON DUPLICATE KEY UPDATE map = VALUES(map), match_no = GREATEST(match_no, VALUES(match_no)), seen = VALUES(seen)");
            sv.Parameters.AddWithValue("@s", _server);
            sv.Parameters.AddWithValue("@m", Cut(map, 64));
            sv.Parameters.AddWithValue("@n", target);
            sv.Parameters.AddWithValue("@t", now);
            b.BatchCommands.Add(sv);
            if (rows.Count > 0)
            {
                var cols = score ? "account_id, server, name, flags, team, joined, seen, userid, score, kills, deaths"
                    : "account_id, server, name, flags, team, joined, seen, userid";
                var vals = new List<string>();
                var on = new MySqlBatchCommand();
                on.Parameters.AddWithValue("@s", _server);
                on.Parameters.AddWithValue("@t", now);
                for (var i = 0; i < rows.Count; i++)
                {
                    var o = rows[i];
                    vals.Add(score ? $"(@a{i}, @s, @n{i}, @f{i}, @g{i}, @j{i}, @t, @u{i}, @c{i}, @k{i}, @d{i})"
                        : $"(@a{i}, @s, @n{i}, @f{i}, @g{i}, @j{i}, @t, @u{i})");
                    on.Parameters.AddWithValue("@a" + i, o.Account);
                    on.Parameters.AddWithValue("@n" + i, Cut(o.Name, 64));
                    on.Parameters.AddWithValue("@f" + i, Cut(o.Flags, 32));
                    on.Parameters.AddWithValue("@g" + i, o.Team);
                    on.Parameters.AddWithValue("@j" + i, o.Joined);
                    on.Parameters.AddWithValue("@u" + i, Math.Max(0, o.UserId));
                    if (score)
                    {
                        on.Parameters.AddWithValue("@c" + i, o.Score);
                        on.Parameters.AddWithValue("@k" + i, o.Kills);
                        on.Parameters.AddWithValue("@d" + i, o.Deaths);
                    }
                }
                on.CommandText = $"INSERT INTO ucw_online ({cols}) VALUES {string.Join(", ", vals)} ON DUPLICATE KEY UPDATE " +
                    "server = VALUES(server), name = VALUES(name), flags = VALUES(flags), team = VALUES(team), joined = VALUES(joined), " +
                    "seen = VALUES(seen), userid = VALUES(userid)" +
                    (score ? ", score = VALUES(score), kills = VALUES(kills), deaths = VALUES(deaths)" : "");
                b.BatchCommands.Add(on);
            }
            // his CS2 loadout guns (ucw_cslo, website Loadout page): this server saw them last = it owns the rows now.
            // Only whole numbers from the game, still parameters. The table is the website's (schema 10).
            var lo = new List<string>();
            var cs = new MySqlBatchCommand();
            cs.Parameters.AddWithValue("@t", now);
            var k = 0;
            foreach (var (acc, list) in cslo)
            {
                foreach (var (team, slot, def) in list)
                {
                    lo.Add($"(@a{k}, @m{k}, @s{k}, @d{k}, @t)");
                    cs.Parameters.AddWithValue("@a" + k, acc);
                    cs.Parameters.AddWithValue("@m" + k, team);
                    cs.Parameters.AddWithValue("@s" + k, slot);
                    cs.Parameters.AddWithValue("@d" + k, def);
                    k++;
                }
            }
            if (lo.Count > 0)
            {
                cs.CommandText = "INSERT INTO ucw_cslo (account_id, team, slot, def, seen) VALUES " + string.Join(", ", lo) +
                    " ON DUPLICATE KEY UPDATE def = VALUES(def), seen = VALUES(seen)";
                b.BatchCommands.Add(cs);
            }
            await b.ExecuteNonQueryAsync().ConfigureAwait(false);
            await tx.CommitAsync().ConfigureAwait(false);
            return new Box<int>(rows.Count);
        }, r =>
        {
            _beatBusy = false;
            if (r != null)
            {
                Interlocked.Exchange(ref _matchNo, Math.Max(Interlocked.Read(ref _matchNo), target));
                _matchOwed = Math.Max(0, _matchOwed - owed);
                SaveOwed();
            }
            done(r != null);
        });
        return true;
    }

    /// <summary>they left this server: seen 0 (the row stays - it keeps his last role letters for the website); all who
    /// left in the last second in one statement (a map change = 20 leaves, one connection)</summary>
    public void Leave(IReadOnlyList<uint> accs)
    {
        if (accs.Count == 0)
            return;
        var names = accs.Select((_, i) => "@a" + i).ToArray();
        var args = accs.Select((a, i) => (names[i], (object)a)).Append(("@s", (object)_server)).ToArray();
        var sql = $"UPDATE ucw_online SET seen = 0 WHERE server = @s AND account_id IN ({string.Join(", ", names)})";
        Run("leave", async c => new Box<int>(await Exec(c, null, sql, args).ConfigureAwait(false)), _ => { });
    }

    /// <summary>map start: who was here a moment ago is loading the new map and still counts as on the server (the
    /// website's 45 s start again now; the next beat writes him, who does not come back runs out). Else a Claim in the
    /// drop window during the map change is refused with "You are not on the server" = exactly when the window opens
    /// after a match.</summary>
    public void KeepOnline()
    {
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        Run("keep_online", async c => new Box<int>(await Exec(c, null, "UPDATE ucw_online SET seen = @t WHERE server = @s AND seen >= @o",
            ("@t", now), ("@s", _server), ("@o", now - 45)).ConfigureAwait(false)), r => _p.Dbg.Line("st", "keep_online", $"rows={r?.Value ?? -1}"));
    }

    /// <summary>plugin unload: everybody of this server is off (blocking is allowed only in Unload)</summary>
    public void LeaveAllNow()
    {
        if (!Configured || !_ready)
            return;
        try
        {
            using var c = new MySqlConnection(_cs);
            c.Open();
            using var cmd = new MySqlCommand("UPDATE ucw_online SET seen = 0 WHERE server = @s AND seen <> 0", c);
            cmd.Parameters.AddWithValue("@s", _server);
            cmd.ExecuteNonQuery();
        }
        catch (DbException)
        {
            // the website counts him offline 45 s after the last heartbeat anyway
        }
    }

    /// <summary>"on the server" rows that carry role letters (players here or gone) of this server and of servers without
    /// a heartbeat for a day (switched off for good, another ServerId now): account, server, flags</summary>
    public void OnlineFlags(Action<List<(uint acc, string server, string flags)>?> done)
    {
        Run("flags_read", async c =>
        {
            var list = new List<(uint acc, string server, string flags)>();
            await using var cmd = Cmd(c, null, "SELECT account_id, server, flags FROM ucw_online WHERE flags <> '' AND (server = @s OR server NOT IN " +
                "(SELECT server FROM ucw_server WHERE seen >= @d))", ("@s", _server), ("@d", DateTimeOffset.UtcNow.ToUnixTimeSeconds() - 86400));
            await using var r = await cmd.ExecuteReaderAsync().ConfigureAwait(false);
            while (await r.ReadAsync().ConfigureAwait(false))
                list.Add((Convert.ToUInt32(r.GetValue(0), CultureInfo.InvariantCulture), r.GetString(1), r.GetString(2)));
            return list;
        }, done);
    }

    /// <summary>new role letters for a player who is not here (CounterStrikeSharp admins changed): through the write
    /// queue, only while the row is still that server's and still has the letters read (a newer heartbeat - he came
    /// back, here or on another server - always wins, also when this lands late after an outage)</summary>
    public void QueueFlags(uint acc, string server, string old, string flags)
    {
        Queue(NewWrite(acc, "flags").Add("UPDATE ucw_online SET flags = @f WHERE account_id = @a AND server = @s AND flags = @o",
            ("@a", acc), ("@s", server), ("@o", old), ("@f", Cut(flags, 32))));
    }

    /// <summary>the newest ucw_announce id (start point: older rows were shown before this server came up)</summary>
    public void AnnounceStart(Action<Box<long>?> done)
    {
        Run("announce_start", async c =>
        {
            await using var cmd = Cmd(c, null, "SELECT COALESCE(MAX(id), 0) FROM ucw_announce");
            return new Box<long>(Convert.ToInt64(await cmd.ExecuteScalarAsync().ConfigureAwait(false), CultureInfo.InvariantCulture));
        }, done);
    }

    /// <summary>rows after <paramref name="after"/> in id order, at most <paramref name="limit"/> (the caller's
    /// look-back + page: the look-back alone can never fill it)</summary>
    public void AnnounceAfter(long after, int limit, Action<List<AnnounceRow>?> done)
    {
        var lim = Math.Clamp(limit, 1, 1000).ToString(CultureInfo.InvariantCulture);   // a number of ours, never player text
        Run("announce", async c =>
        {
            var list = new List<AnnounceRow>();
            await using var cmd = Cmd(c, null, @"SELECT id, stamp, server, account_id, kind, player, type, item_key, stattrak, value, source, souvenir, uid
                FROM ucw_announce WHERE id > @id ORDER BY id LIMIT " + lim, ("@id", after));
            await using var r = await cmd.ExecuteReaderAsync().ConfigureAwait(false);
            while (await r.ReadAsync().ConfigureAwait(false))
            {
                list.Add(new AnnounceRow(r.GetInt64(0), Convert.ToInt64(r.GetValue(1), CultureInfo.InvariantCulture), r.GetString(2),
                    Convert.ToUInt32(r.GetValue(3), CultureInfo.InvariantCulture), r.GetString(4), r.GetString(5), Convert.ToInt32(r.GetValue(6), CultureInfo.InvariantCulture),
                    r.GetString(7), r.GetInt32(8), r.GetDouble(9), r.GetString(10), r.GetInt32(11),
                    Convert.ToInt64(r.GetValue(12), CultureInfo.InvariantCulture)));
            }
            return list;
        }, done);
    }

    /// <summary>the game's settings for the website's Bonuses page (ucw_meta rows "g:&lt;setting&gt;"; this server owns
    /// them)</summary>
    public void WriteGameCfg(IReadOnlyDictionary<string, string> cfg)
    {
        if (cfg.Count == 0)
            return;
        var vals = new List<string>();
        var args = new List<(string name, object value)>();
        var i = 0;
        foreach (var (k, v) in cfg)
        {
            vals.Add($"(@k{i}, @v{i})");
            args.Add(("@k" + i, Cut("g:" + k, 32)));
            args.Add(("@v" + i, Cut(v, 255)));
            i++;
        }
        var sql = "INSERT INTO ucw_meta (k, v) VALUES " + string.Join(", ", vals) + " ON DUPLICATE KEY UPDATE v = VALUES(v)";
        var a = args.ToArray();
        Run("game_cfg", async c => new Box<int>(await Exec(c, null, sql, a).ConfigureAwait(false)), _ => { });
    }

    // ------------------------------------------------------------------ low level

    private async Task<MySqlConnection> Open()
    {
        var c = new MySqlConnection(_cs);
        try
        {
            await c.OpenAsync().ConfigureAwait(false);
        }
        catch
        {
            await c.DisposeAsync().ConfigureAwait(false);
            throw;
        }
        return c;
    }

    private static MySqlCommand Cmd(MySqlConnection c, MySqlTransaction? tx, string sql, params (string name, object value)[] args)
    {
        var cmd = new MySqlCommand(sql, c, tx);
        foreach (var (name, value) in args)
            cmd.Parameters.AddWithValue(name, value);
        return cmd;
    }

    private static async Task<int> Exec(MySqlConnection c, MySqlTransaction? tx, string sql, params (string name, object value)[] args)
    {
        await using var cmd = Cmd(c, tx, sql, args);
        return await cmd.ExecuteNonQueryAsync().ConfigureAwait(false);
    }

    private async Task<bool> Probe()
    {
        try
        {
            await using var c = await Open().ConfigureAwait(false);
            await using var cmd = Cmd(c, null, "SELECT 1");
            await cmd.ExecuteScalarAsync().ConfigureAwait(false);
            return true;
        }
        catch (Exception)
        {
            return false;
        }
    }

    /// <summary>1213 deadlock, 1020 a row changed since this transaction's first read (MariaDB 11.6+ snapshot isolation),
    /// 1412 a table was altered meanwhile: the documented answer is to run the whole transaction again</summary>
    private static bool IsAgain(Exception e) => e is MySqlException { Number: 1213 or 1020 or 1412 };

    /// <summary>the DB answered but can not write right now -> wait, never a strike. It is the server's trouble, not this
    /// write's: disk full (InnoDB says "table is full", 1114), no memory, read only, shutting down, too many
    /// connections, a limit of the user, a lock held too long, a statement cut off by a time limit, a cluster node that
    /// is not ready.</summary>
    private static bool IsWaiting(Exception e) => e switch
    {
        MySqlException m => m.ErrorCode == MySqlErrorCode.UnableToConnectToHost || m.Number is
            3 or 1021 or 1026 or 1030 or 1114 or 1878              // disk: can not write / full / storage engine error
            or 1037 or 1038 or 1041 or 1135 or 1206 or 1637        // memory, threads, lock table, transaction slots
            or 1036 or 1207 or 1290 or 1792 or 1836                // read only (table, transaction, server)
            or 1040 or 1129 or 1203 or 1226                        // too many connections, host blocked, user's limit
            or 1047 or 1053 or 1077 or 1152 or 1158 or 1159 or 1160 or 1161 or 1180 or 1317 or 1927 or 2006 or 2013 or 4031   // shutdown, killed, lost
            or 1205 or 1969 or 3024,                               // a lock / a statement took too long
        TimeoutException or IOException => true,
        _ => false,
    };

    private static string Cut(string s, int max) => s.Length <= max ? s : s[..max];

    // ------------------------------------------------------------------ journal

    private void Journal(Func<string> line) => _disk.Append(_journal, () => line() + "\n");

    /// <summary>a file could not be written (disk full, no rights): one line a minute, the database writes go
    /// on</summary>
    private void DiskError(string file, string msg)
    {
        if (_p.Now < _diskErrAt)
            return;
        _diskErrAt = _p.Now + 60;
        _p.Logger.LogError("UCOLoader: {File} could not be written: {Msg}", file, msg);
        _p.Dbg.Err("disk", $"f={file} err={DbgLog.Q(msg)}");
    }

    private void ReplayJournal()
    {
        var tmp = _journal + ".tmp";
        try
        {
            if (!File.Exists(_journal) && File.Exists(tmp))
                File.Move(tmp, _journal);
            // older versions: one file without the port - the first server that starts takes it over
            if (!File.Exists(_journal) && File.Exists(_oldJournal))
            {
                try
                {
                    File.Move(_oldJournal, _journal);
                }
                catch (IOException)
                {
                    // another server of this install took it a moment ago
                }
            }
            if (!File.Exists(_journal))
                return;
            var live = new Dictionary<string, QJob>();
            var order = new List<string>();
            var bad = 0;
            foreach (var line in File.ReadAllLines(_journal))
            {
                if (line.Length < 2)
                    continue;
                if (line[0] == '+')
                {
                    // ONE bad line (a crash in the middle of a write) must not stop the replay: thrown out of the whole
                    // read, the queue would stay empty and the first landed write would delete the file = every waiting
                    // write lost. Skipped, its text kept in the parked file (never thrown away), the good ones replayed
                    QJob? job;
                    try
                    {
                        job = JsonSerializer.Deserialize<QJob>(line[1..], Json);
                    }
                    catch (Exception)
                    {
                        job = null;
                    }
                    if (job == null || job.Id.Length == 0)
                    {
                        bad++;
                        ParkText("unreadable journal line", line);
                        continue;
                    }
                    live[job.Id] = job;
                    order.Add(job.Id);
                }
                else if (line[0] == '-')
                {
                    live.Remove(line[1..]);
                }
            }
            foreach (var id in order)
            {
                if (live.TryGetValue(id, out var job))
                    _queue.AddLast(job);
            }
            _journalLive = _queue.Count;
            _journalDone = 0;
            RewriteJournal();
            if (bad > 0)   // one line for all of them (log once)
                _p.Logger.LogError("UCOLoader: {N} unreadable line(s) in the journal skipped - kept in {File}", bad, Path.GetFileName(_parked));
            if (_queue.Count > 0)
                _p.Logger.LogInformation("UCOLoader: {N} database writes from the last run are waiting", _queue.Count);
            _p.Dbg.Line("db", "journal_replay", $"live={_queue.Count} bad={bad}");
        }
        catch (Exception e)
        {
            // the file could not be read at all: it must not be deleted / rewritten in this run (its writes are not in
            // the queue) - new lines go on after it, the next start reads everything again
            _journalHold = true;
            Journal(() => "");   // a half last line must not swallow the next one
            _p.Logger.LogError("UCOLoader: journal read failed (file kept as it is, read again at the next start): {Msg}", e.Message);
        }
    }

    /// <summary>a line that can never be sent, kept for a human (parked file, like a refused write)</summary>
    private void ParkText(string why, string text)
    {
        var line = $"{DateTime.UtcNow:O}\t{why.Replace('\n', ' ')}\t{text.Replace('\n', ' ')}\n";
        _disk.Append(_parked, () => line);
    }

    /// <summary>uco_parked retry (server console): the writes set aside after three refusals go into the queue again,
    /// once the reason (a missing right, an old table) is fixed. Same write id = the marker keeps it exactly once. The
    /// file is renamed first (_retried_), so a line is never taken twice; lines that are no writes are only
    /// counted.</summary>
    public (int queued, int other, string error) RetryParked()
    {
        try
        {
            if (!File.Exists(_parked))
                return (0, 0, "");
            var done = Path.ChangeExtension(_parked, null) + $"_retried_{DateTime.UtcNow:yyyyMMdd_HHmmss}.txt";
            File.Move(_parked, done);
            var (n, other) = (0, 0);
            foreach (var line in File.ReadAllLines(done))
            {
                var cut = line.Split('\t', 3);
                QJob? job = null;
                try
                {
                    job = cut.Length == 3 && cut[2].StartsWith('{') ? JsonSerializer.Deserialize<QJob>(cut[2], Json) : null;
                }
                catch (JsonException)
                {
                    // not a whole write: stays in the renamed file
                }
                if (job is not { Id.Length: > 0, Stmts.Count: > 0 } || _queue.Any(j => j.Id == job.Id))
                {
                    other++;
                    continue;
                }
                Queue(job);
                n++;
            }
            return (n, other, "");
        }
        catch (Exception e)
        {
            return (0, 0, e.Message);
        }
    }

    /// <summary>how many writes are set aside (0 = no file)</summary>
    public int Parked()
    {
        try
        {
            return File.Exists(_parked) ? File.ReadLines(_parked).Count(l => l.Length > 0) : 0;
        }
        catch (Exception)
        {
            return -1;   // being written right now
        }
    }

    private void CompactJournalIfNeeded()
    {
        if (_journalHold)
            return;   // not read at the start: kept whole for the next start
        if (_journalLive == 0)
        {
            // a .tmp left by a failed compaction would come back at the next start (journal missing + .tmp = use
            // it) and send writes again that landed long ago (their markers deleted by then) = twice. The .tmp
            // first: if the journal delete is not reached, the journal (all lines done) stays and nothing comes back
            _disk.Delete(_journal + ".tmp");
            _disk.Delete(_journal);
            _journalDone = 0;
            return;
        }
        if (_journalDone > 64 && _journalDone > _journalLive * 4)
            RewriteJournal();
    }

    private void RewriteJournal()
    {
        // what waits now; the lines queued after this go behind it (one disk thread, in order). Not written = the old
        // journal stays whole
        var jobs = _queue.Where(j => !j.IsLoad).ToArray();
        _disk.Write(_journal, () => string.Concat(jobs.Select(j => "+" + JsonSerializer.Serialize(j, Json) + "\n")));
        _journalDone = 0;
    }
}

public sealed class Box<T>(T value)
{
    public readonly T Value = value;
}
