// DbgLog.cs - debug-log system for CS2 / CounterStrikeSharp plugins (mln&Clody). It knows nothing about the plugin it is
// used in: the same file works in any other one.
//
//   Dbg = new DbgLog(this, "myplugin", ModuleVersion);   // in Load(); creates <prefix>_debug / <prefix>_debug_maxmb
//   Dbg.WatchCvar("mp_freezetime");                      // game cvars the plugin reads (values in ctx lines + changes)
//   Dbg.OnSnapshot = () => Dbg.Line("snap", "state", $"n={x}");   // optional, every 60 s; must not call game natives:
//                                                        // it also runs at map end
//   OnMapStart: Dbg.MapStart();  OnMapEnd: Dbg.MapEnd();
//   Unload: Dbg.End();  (BEFORE clearing the plugin's own lists)
//
// NO game natives inside Raw / Open at map end: Server.TickCount / EngineTime / MaxPlayers read the engine globals, which
// are gone during a map change -> access violation, server crash. The same at server boot: plugins load before the first
// map. Tick / engine time / map are cached on the game thread (OnTick, MapStart) - never read them in the constructor.
//
// Line: <seq> <unix> <tick> <cat> <ev> [k=v ...]   values without spaces, free strings through DbgLog.Q() -> "quoted"
// Header: # DBG fmt=1 plugin=.. pver=.. css=.. os=.. port=.. map=.. tickrate=.. unix=.. level=.. open=..
// Folder: addons/counterstrikesharp/logs/<prefix>_debug/<prefix>_YYYYMMDD.log (14 days kept)
// The lines of a frame are handed to a background thread (BgFile): a slow disk never stops the game.
using System.Collections.Concurrent;
using System.Diagnostics;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Text;
using CounterStrikeSharp.API;
using CounterStrikeSharp.API.Core;
using CounterStrikeSharp.API.Modules.Cvars;
using CounterStrikeSharp.API.Modules.Cvars.Validators;
using CounterStrikeSharp.API.Modules.Timers;

namespace MlnClody.Debug;

public sealed class DbgLog
{
    public const int Fmt = 1;
    private const int Flood = 200;        // max lines per (cat ev) per second, rest counted in !FLOOD
    private const long SlowUs = 2000;     // section slower than this -> !SLOW
    private const int KeepDays = 14;
    private const float SnapSec = 60f;

    private readonly BasePlugin _plugin;
    private readonly string _prefix;
    private readonly string _pver;
    private readonly string _dir;
    private readonly List<string> _cvars = new();
    private readonly Dictionary<string, int> _flood = new();
    private readonly Dictionary<string, (long n, long tot, long max)> _time = new();
    private readonly Stack<(string name, long start)> _sections = new();
    private readonly Dictionary<string, string> _cvarLast = new();
    private StreamWriter? _file;            // over a BgFile: the disk is never touched on the game thread
    private string _day = "";
    private long _seq;
    private long _bytes;
    private long _lines;
    private long _dropped;
    private bool _capped;
    private bool _failed;
    private long _floodSec;
    private int _asyncId;
    private bool _dirty;
    private bool _nativesOk;                // true only after a game tick / map start; false again from map end
    private bool _contextPending;           // file opened while natives were unsafe -> ctx lines on the next tick
    private int _tick;                      // cached Server.TickCount (Raw must not call natives)
    private double _engineTime;             // cached Server.EngineTime
    private string _map = "-";
    private string _tickRate = "0";

    // public FIELDS: CounterStrikeSharp's RegisterFakeConVars(object) only registers fields, not properties
    public readonly FakeConVar<int> LevelCvar;
    public readonly FakeConVar<int> MaxMbCvar;
    public int Level { get; private set; }
    public bool On => Level > 0;
    public bool V => Level > 1;
    public Action? OnSnapshot { get; set; }

    public DbgLog(BasePlugin plugin, string prefix, string pver)
    {
        _plugin = plugin;
        _prefix = prefix;
        _pver = pver;
        var cssRoot = Path.GetFullPath(Path.Combine(plugin.ModuleDirectory, "..", ".."));   // .../addons/counterstrikesharp
        _dir = Path.Combine(cssRoot, "logs", prefix + "_debug");
        LevelCvar = new FakeConVar<int>(prefix + "_debug",
            $"Debug log to addons/counterstrikesharp/logs/{prefix}_debug/ (0 = off, 1 = on, 2 = verbose)", 0,
            ConVarFlags.FCVAR_NONE, new RangeValidator<int>(0, 2));
        MaxMbCvar = new FakeConVar<int>(prefix + "_debug_maxmb", "Debug log: max MB per day (after that only problem lines)",
            100, ConVarFlags.FCVAR_NONE, new RangeValidator<int>(1, 100000));
        plugin.RegisterFakeConVars(this);
        LevelCvar.ValueChanged += (_, v) => SetLevel(v);
        // no RefreshNatives here: at server boot the plugin loads before the first map = no engine globals yet (a crash
        // in GetTickCount) -> the first OnTick / MapStart fills the cache
        Level = LevelCvar.Value;

        // every plugin with a debug log registers dbg_mark (CounterStrikeSharp calls all of them)
        plugin.AddCommand("dbg_mark", "dbg_mark <text> - marker line in every debug log (server console / rcon)", (caller, info) =>
        {
            if (caller == null)
                Mark(info.ArgString);
        });
        plugin.RegisterEventHandler<EventRoundStart>((_, _) => { RoundLine(true, 0, 0); return HookResult.Continue; });
        plugin.RegisterEventHandler<EventRoundEnd>((e, _) => { RoundLine(false, e.Winner, e.Reason); return HookResult.Continue; });
        plugin.RegisterEventHandler<EventPlayerConnectFull>((e, _) => { if (e.Userid != null) Who(e.Userid, "who"); return HookResult.Continue; });
        plugin.RegisterEventHandler<EventPlayerDisconnect>((e, _) =>
        {
            if (On && Ensure())
                Raw("ctx", "left", $"u={U(e.Userid)} reason={Q(e.Reason.ToString(CultureInfo.InvariantCulture))}");
            return HookResult.Continue;
        });
        plugin.RegisterEventHandler<EventPlayerTeam>((e, _) =>
        {
            if (On && Ensure())
                Raw("ctx", "team", $"u={U(e.Userid)} old={e.Oldteam} new={e.Team} disc={B(e.Disconnect)} bot={B(e.Isbot)}");
            return HookResult.Continue;
        });
        plugin.RegisterListener<Listeners.OnTick>(OnTick);
        plugin.AddTimer(SnapSec, Snapshot, TimerFlags.REPEAT);
        if (On)
            Open("load");
    }

    // ------------------------------------------------------------ public API

    public void WatchCvar(string name)
    {
        if (!_cvars.Contains(name))
            _cvars.Add(name);
    }

    public void MapStart()
    {
        RefreshNatives(true);
        if (!On || !Ensure())
            return;
        Raw("ctx", "map_start", $"map={_map} maxcl={Server.MaxPlayers}");
        Context();
    }

    public void MapEnd()
    {
        _nativesOk = false;
        if (!On || _file == null)
            return;
        Dump();
        Raw("ctx", "map_end", "");
        _file.Flush();
    }

    public void End()
    {
        if (_file == null)
            return;
        Dump();
        Raw("ctx", "unload", "");
        Close();
    }

    /// <summary>cat: in (input), dec (decision, with why=), st (state), fx (effect), async, snap. body = "k=v k=v",
    /// strings through Q().</summary>
    public void Line(string cat, string ev, string body = "")
    {
        if (Level <= 0)
            return;
        Write(cat, ev, body, false);
    }

    /// <summary>verbose = level 2 only (per tick / per shot)</summary>
    public void LineV(string cat, string ev, string body = "")
    {
        if (Level <= 1)
            return;
        Write(cat, ev, body, false);
    }

    public void Warn(string ev, string body = "")
    {
        if (Level > 0)
            Write("!WARN", ev, body, true);
    }

    public void Err(string ev, string body = "")
    {
        if (Level > 0)
            Write("!ERR", ev, body, true);
    }

    /// <summary>returns cond; logs !ASSERT when false</summary>
    public bool Assert(bool cond, string ev, string body = "")
    {
        if (!cond && Level > 0)
            Write("!ASSERT", ev, body, true);
        return cond;
    }

    /// <summary>timing section: using var _ = Dbg.Section("name"); - every return path closes it.
    /// A section still open at the end of the frame = the handler threw = !ABORT.</summary>
    public Sect Section(string name)
    {
        if (Level <= 0)
            return default;
        _sections.Push((name, Stopwatch.GetTimestamp()));
        Dirty();
        return new Sect(this, name);
    }

    public readonly struct Sect : IDisposable
    {
        private readonly DbgLog? _log;
        private readonly string _name;
        internal Sect(DbgLog log, string name) { _log = log; _name = name; }
        public void Dispose() => _log?.EndSection(_name);
    }

    public int AsyncBegin(string name, string body = "")
    {
        if (Level <= 0)
            return 0;
        var id = ++_asyncId;
        if (Ensure())
            Raw("async", name, $"id={id} t={_engineTime.ToString("F3", CultureInfo.InvariantCulture)}{Sp(body)}");
        return id;
    }

    /// <summary>call on the GAME thread (after Server.NextFrame)</summary>
    public void AsyncEnd(string name, int id, bool ok, string body = "")
    {
        if (Level <= 0 || id == 0 || !Ensure())
            return;
        Raw(ok ? "async" : "!ASYNCFAIL", name + "<", $"id={id} t={_engineTime.ToString("F3", CultureInfo.InvariantCulture)}{Sp(body)}");
    }

    /// <summary>player reference = userid (the ctx who lines say who it is); 0 = world/console</summary>
    public static string U(CCSPlayerController? p) =>
        p is { IsValid: true } && p.UserId.HasValue ? p.UserId.Value.ToString(CultureInfo.InvariantCulture) : "0";

    /// <summary>quote a free string: "text", " -> ', control chars -> ?</summary>
    public static string Q(string? s)
    {
        var sb = new StringBuilder((s?.Length ?? 0) + 2);
        sb.Append('"');
        foreach (var c in s ?? "")
            sb.Append(c == '"' ? '\'' : c < 32 ? '?' : c);
        sb.Append('"');
        return sb.ToString();
    }

    public static string B(bool b) => b ? "1" : "0";

    public static string F(float f) => f.ToString("0.###", CultureInfo.InvariantCulture);

    // ------------------------------------------------------------ internals

    private static string Sp(string body) => body.Length > 0 ? " " + body : "";

    private void EndSection(string name)
    {
        if (Level <= 0 || _sections.Count == 0)
            return;
        var (open, start) = _sections.Pop();
        var us = (Stopwatch.GetTimestamp() - start) * 1_000_000 / Stopwatch.Frequency;
        if (open != name && Ensure())
            Raw("!NEST", name, $"open={open} us={us}");
        var st = _time.TryGetValue(open, out var t) ? t : (0L, 0L, 0L);
        _time[open] = (st.Item1 + 1, st.Item2 + us, Math.Max(st.Item3, us));
        if (us >= SlowUs && Ensure())
            Raw("!SLOW", open, $"us={us}");
    }

    private void Write(string cat, string ev, string body, bool problem)
    {
        if (!Ensure())
            return;
        if (!problem)
        {
            if (_capped)
            {
                _dropped++;
                return;
            }
            var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            if (now != _floodSec)
            {
                FloodFlush();
                _floodSec = now;
            }
            var key = cat + "|" + ev;
            var n = _flood.TryGetValue(key, out var c) ? c + 1 : 1;
            _flood[key] = n;
            if (n > Flood)
            {
                _dropped++;
                return;
            }
        }
        Raw(cat, ev, body);
        if (!_capped && _bytes > (long)MaxMbCvar.Value * 1048576)
        {
            _capped = true;
            Raw("!CAP", "bytes", $"bytes={_bytes} maxmb={MaxMbCvar.Value}");
        }
    }

    private void Raw(string cat, string ev, string body)
    {
        if (_file == null)
            return;
        var line = $"{++_seq} {DateTimeOffset.UtcNow.ToUnixTimeSeconds()} {_tick} {cat} {ev}{Sp(body)}";
        _file.Write(line);
        _file.Write('\n');
        _bytes += Encoding.UTF8.GetByteCount(line) + 1;
        _lines++;
        Dirty();
    }

    private bool Ensure()
    {
        if (_file != null)
        {
            if (DateTime.Now.ToString("yyyyMMdd", CultureInfo.InvariantCulture) == _day)
                return true;
            Raw("ctx", "close", "reason=day");
            Close();
        }
        return Open("day");
    }

    private bool Open(string why)
    {
        if (_file != null)
            return true;
        if (_failed)
            return false;
        try
        {
            _day = DateTime.Now.ToString("yyyyMMdd", CultureInfo.InvariantCulture);
            Directory.CreateDirectory(_dir);
            var path = Path.Combine(_dir, $"{_prefix}_{_day}.log");
            _bytes = File.Exists(path) ? new FileInfo(path).Length : 0;
            _capped = _bytes > (long)MaxMbCvar.Value * 1048576;
            _file = new StreamWriter(new BgFile(new FileStream(path, FileMode.Append, FileAccess.Write, FileShare.ReadWrite)), new UTF8Encoding(false));
        }
        catch (Exception e)
        {
            _failed = true;
            _plugin.Logger.LogDbgError(e.Message);
            return false;
        }
        var os = RuntimeInformation.IsOSPlatform(OSPlatform.Windows) ? "windows" : "linux";
        var port = ConVar<int>.Find("hostport")?.Value ?? 0;
        var map = _map;
        var tick = _tickRate;
        var css = typeof(BasePlugin).Assembly.GetName().Version?.ToString() ?? "-";
        _file.Write($"# DBG fmt={Fmt} plugin={_prefix} pver={_pver} css={css} os={os} port={port} map={map} tickrate={tick} " +
                    $"unix={DateTimeOffset.UtcNow.ToUnixTimeSeconds()} level={Level} open={why}\n");
        if (_nativesOk)
            Context();
        else
            _contextPending = true;
        Prune();
        return true;
    }

    private void Close()
    {
        try
        {
            _file?.Flush();
            _file?.Dispose();
        }
        catch (Exception)
        {
            // file already gone - nothing to keep
        }
        _file = null;
    }

    private void Context()
    {
        foreach (var p in Utilities.GetPlayers())
            WhoRaw(p, "who");
        foreach (var name in _cvars)
        {
            var v = CvarValue(name);
            _cvarLast[name] = v;
            Raw("ctx", "cvar", $"n={name} v={Q(v)}");
        }
    }

    // ConVar<T>.Find is only a lookup by name; ValueAsString (ConVarBase) works for every cvar type
    private static string CvarValue(string name)
    {
        try
        {
            var cv = ConVar<string>.Find(name);
            return cv is { IsValid: true } ? cv.ValueAsString : "<none>";
        }
        catch (Exception)
        {
            return "?";
        }
    }

    private void Who(CCSPlayerController p, string ev)
    {
        if (On && Ensure())
            WhoRaw(p, ev);
    }

    private void WhoRaw(CCSPlayerController p, string ev)
    {
        if (!p.IsValid)
            return;
        var acc = p.IsBot ? 0 : (uint)(p.AuthorizedSteamID?.AccountId ?? 0);   // the API gives a signed int
        Raw("ctx", ev, $"u={U(p)} c={p.Slot} a={acc} bot={B(p.IsBot)} team={p.TeamNum} alive={B(p.PawnIsAlive)} name={Q(p.PlayerName)}");
    }

    private void RoundLine(bool start, int winner, int reason)
    {
        if (!On || !Ensure())
            return;
        var rules = Utilities.FindAllEntitiesByDesignerName<CCSGameRulesProxy>("cs_gamerules").FirstOrDefault()?.GameRules;
        var played = rules?.TotalRoundsPlayed ?? -1;
        if (start)
            Raw("ctx", "round_start", $"played={played} warm={B(rules?.WarmupPeriod ?? false)}");
        else
            Raw("ctx", "round_end", $"winner={winner} reason={reason} played={played}");
        // cvar changes since the last round (CS2 has no cheap change hook for game cvars)
        foreach (var name in _cvars)
        {
            var v = CvarValue(name);
            if (_cvarLast.TryGetValue(name, out var old) && old != v)
                Raw("ctx", "cvar_chg", $"n={name} from={Q(old)} to={Q(v)}");
            _cvarLast[name] = v;
        }
    }

    private void Prune()
    {
        try
        {
            var limit = DateTime.Now.AddDays(-KeepDays);
            foreach (var f in Directory.EnumerateFiles(_dir, _prefix + "_*.log"))
            {
                if (File.GetLastWriteTime(f) < limit)
                    File.Delete(f);
            }
        }
        catch (Exception)
        {
            // pruning is best effort
        }
    }

    private void Dirty() => _dirty = true;

    /// <summary>game thread only, never at map end: cache the engine values Raw / Open print</summary>
    private void RefreshNatives(bool map)
    {
        _nativesOk = true;
        _tick = Server.TickCount;
        _engineTime = Server.EngineTime;
        if (!map)
            return;
        _map = string.IsNullOrEmpty(Server.MapName) ? "-" : Server.MapName;
        _tickRate = Server.TickInterval > 0 ? (1f / Server.TickInterval).ToString("0", CultureInfo.InvariantCulture) : "0";
    }

    private void OnTick()
    {
        RefreshNatives(false);
        if (_contextPending && _file != null)
        {
            _contextPending = false;
            Context();
        }
        if (!_dirty)
            return;
        _dirty = false;
        if (_sections.Count > 0)   // a section never closed this frame = the handler threw
        {
            while (_sections.Count > 0)
            {
                var (name, _) = _sections.Pop();
                Raw("!ABORT", name, $"depth={_sections.Count}");
            }
        }
        _file?.Flush();
    }

    private void FloodFlush()
    {
        foreach (var (key, n) in _flood)
        {
            if (n > Flood)
                Raw("!FLOOD", key, $"kept={Flood} dropped={n - Flood} sec={_floodSec}");
        }
        _flood.Clear();
    }

    private void Dump()
    {
        if (_file == null)
            return;
        FloodFlush();
        foreach (var (key, st) in _time)
            Raw("time", key, $"n={st.n} tot_us={st.tot} max_us={st.max}");
        _time.Clear();
        var who = "";
        if (_nativesOk)
        {
            var players = Utilities.GetPlayers();
            var bots = players.Count(p => p.IsBot);
            who = $" humans={players.Count - bots} bots={bots}";
        }
        Raw("snap", "dbg", $"lines={_lines} bytes={_bytes} dropped={_dropped} capped={B(_capped)}{who}");
        try
        {
            OnSnapshot?.Invoke();
        }
        catch (Exception e)
        {
            Raw("!ERR", "snapshot", $"err={Q(e.Message)}");
        }
    }

    private void Snapshot()
    {
        if (On && Ensure())
        {
            Dump();
            _file?.Flush();   // no frames while hibernating -> flush here too
        }
    }

    private void SetLevel(int level)
    {
        var old = Level;
        Level = level;
        _sections.Clear();
        _failed = false;
        if (Level > 0)
        {
            if (Open("level") && Ensure())
                Raw("ctx", "level", $"from={old} to={Level}");
        }
        else if (_file != null)
        {
            Dump();
            Raw("ctx", "level", $"from={old} to=0");
            Close();
        }
    }

    private void Mark(string text)
    {
        if (!On || !Ensure())
            return;
        Raw("mark", "user", $"text={Q(text)}");
        _file?.Flush();
    }
}

internal static class DbgLogExt
{
    public static void LogDbgError(this Microsoft.Extensions.Logging.ILogger logger, string msg) =>
        Microsoft.Extensions.Logging.LoggerExtensions.LogError(logger, "[dbglog] {Msg}", msg);
}

/// <summary>a file written by its own background thread (the debug log's lines): Write only copies the bytes, Dispose
/// writes what is left (1 s at most). A disk that stands still or fails = lines dropped, never memory without end,
/// never an exception in the game.</summary>
internal sealed class BgFile : Stream
{
    private const long MaxWaiting = 16 * 1048576;
    private readonly FileStream _f;
    private readonly BlockingCollection<byte[]> _q = new();
    private readonly Thread _thread;
    private long _waiting;

    public BgFile(FileStream f)
    {
        _f = f;
        _thread = new Thread(Run) { IsBackground = true, Name = "dbglog" };
        _thread.Start();
    }

    private void Run()
    {
        foreach (var b in _q.GetConsumingEnumerable())
        {
            try
            {
                _f.Write(b);
                if (_q.Count == 0)
                    _f.Flush();
            }
            catch (Exception)
            {
                // disk full / file gone: these lines are lost, the next ones are tried again
            }
            Interlocked.Add(ref _waiting, -b.Length);
        }
        try
        {
            _f.Dispose();
        }
        catch (Exception)
        {
            // nothing to keep
        }
    }

    public override void Write(ReadOnlySpan<byte> buffer)
    {
        if (buffer.Length == 0 || _q.IsAddingCompleted || Interlocked.Read(ref _waiting) > MaxWaiting)
            return;
        Interlocked.Add(ref _waiting, buffer.Length);
        _q.Add(buffer.ToArray());
    }

    public override void Write(byte[] buffer, int offset, int count) => Write(buffer.AsSpan(offset, count));

    protected override void Dispose(bool disposing)
    {
        if (disposing && !_q.IsAddingCompleted)
        {
            _q.CompleteAdding();
            _thread.Join(1000);
        }
        base.Dispose(disposing);
    }

    public override void Flush()
    {
        // the thread flushes when nothing waits
    }

    public override bool CanRead => false;
    public override bool CanSeek => false;
    public override bool CanWrite => true;
    public override long Length => throw new NotSupportedException();
    public override long Position { get => throw new NotSupportedException(); set => throw new NotSupportedException(); }
    public override int Read(byte[] buffer, int offset, int count) => throw new NotSupportedException();
    public override long Seek(long offset, SeekOrigin origin) => throw new NotSupportedException();
    public override void SetLength(long value) => throw new NotSupportedException();
}
