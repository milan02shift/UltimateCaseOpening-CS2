// UCO Loader for CS2 (mln&Clody) - the game part of Ultimate Case Opening: the WEBSITE does everything (cases, inventory,
// loadout, market ...), this plugin puts on every player what he owns and has equipped on the site. No menus, nothing is
// set in the game.
// Items are handed out by the engine in LoadoutCore.cs: the game's own loadout question is answered with our item, so the
// game itself builds the knife / gun / gloves / agent / music kit / pin.
// The other files: UcoDb.cs = the database, LiveApply.cs = a website change shown at once, Economy.cs = money, drops,
// ranks and the website's chat lines, Activity.cs = daily goals, Spray.cs = graffiti, StatTrak.cs, NameTagVip.cs,
// RankBonus.cs, Referral.cs, DiscordLink.cs, TradeAsk.cs, Prefs.cs.
using System.Collections.Concurrent;
using System.Globalization;
using CounterStrikeSharp.API;
using CounterStrikeSharp.API.Core;
using CounterStrikeSharp.API.Modules.Admin;
using CounterStrikeSharp.API.Modules.Commands;
using CounterStrikeSharp.API.Modules.Cvars;
using CounterStrikeSharp.API.Modules.Timers;
using CounterStrikeSharp.API.Modules.Utils;
using Microsoft.Extensions.Logging;
using MlnClody.Debug;

namespace UCOLoader;

public sealed partial class UCOLoader : BasePlugin, IPluginConfig<UcoConfig>
{
    public override string ModuleName => "UCOLoader";
    public override string ModuleVersion => "0.2.46";
    public override string ModuleAuthor => "mln&Clody";
    public override string ModuleDescription => "Ultimate Case Opening loader: the items players own and equip on the website";

    public UcoConfig Config { get; set; } = new();
    internal DbgLog Dbg = null!;

    // TEST servers only: the first bot plays as this account (its website items, its "on the server" row) - lets the
    // whole pipeline run without a human. 0 = off (a live server).
    public FakeConVar<uint> TestBotAccount = new("uco_test_bot_account", "TEST ONLY: the first bot uses this account's UCO items (0 = off)", 0);

    private Catalog _catalog = new();
    private UcoDb? _db;
    private readonly PlayerState?[] _players = new PlayerState?[65];
    /// <summary>centre HTML that must stay (website box, drop show): CS2 drops a centre HTML message after ~0.5 s, so
    /// it is sent again every tick until its time is up</summary>
    private readonly (string Html, double Until)?[] _center = new (string, double)?[65];
    private readonly ConcurrentQueue<Action> _main = new();
    private double _nextSync, _nextBeat;
    private bool _polling;
    private readonly HashSet<uint> _leaving = new();

    internal double Now => Server.EngineTime;

    /// <summary>run on the game thread (DB results come back through here)</summary>
    internal void Post(Action a) => _main.Enqueue(a);

    // equip slots of the website (ucs_equip.slot): gun = its def, these for the rest
    private const int EqKnife = 500, EqGloves = 5000, EqAgent = 4000, EqCoin = 6000, EqMusic = 7000, EqSpray = 8000;
    private const int MusicCs2 = 1;      // music_definitions 1 = "Valve, Counter-Strike 2" = the website's def 0
    private const int MusicNone = 999;   // website "None" = silence (not built yet: the game's own kit plays)
    private const int SlabCharm = 37;    // keychain 37 kc_sticker_display_case = a Sticker Slab (website Store > Tools)

    // the usual menu commands of skin plugins -> the website picture
    private static readonly string[] WebsiteCommands =
    [
        "skins", "ws", "knife", "knifes", "knives", "kf", "gloves", "glove", "agents", "agent", "music", "pins", "coins",
        "medals", "inv", "inventory", "cases", "case", "market", "trade", "gifts", "uco", "ucoweb", "ucohelp", "web",
        "website", "loadout", "lo", "stickers", "sticker", "charms", "charm", "store", "shop", "sprays", "graffiti",
    ];

    public void OnConfigParsed(UcoConfig config)
    {
        config.SyncSeconds = Math.Clamp(config.SyncSeconds, 1f, 60f);
        config.HeartbeatSeconds = Math.Clamp(config.HeartbeatSeconds, 5f, 30f);
        config.WebsitePictureSeconds = Math.Clamp(config.WebsitePictureSeconds, 2, 30);
        config.ServerId = config.ServerId.Length > 32 ? config.ServerId[..32] : config.ServerId;
        config.WebsiteUrl = config.WebsiteUrl.TrimEnd('/');
        Config = config;
    }

    public override void Load(bool hotReload)
    {
        Dbg = new DbgLog(this, "uco", ModuleVersion);
        Dbg.OnSnapshot = Snapshot;
        try
        {
            _catalog = Catalog.Load(Path.Combine(ModuleDirectory, "catalog"));
        }
        catch (Exception e)
        {
            Logger.LogError("UCOLoader: catalog folder missing or broken ({Msg}) - guns keep the game's own skins", e.Message);
        }
        LoadPools();
        LoadNatives();
        LoadSprayNative();
        var dataDir = Path.GetFullPath(Path.Combine(ModuleDirectory, "..", "..", "data", "UCOLoader"));
        _db = new UcoDb(this, Config.Database, Config.ServerId, dataDir);
        if (!_db.Configured)
            Logger.LogError("UCOLoader: no database in configs/plugins/UCOLoader/UCOLoader.json (Database.User / Database) - nothing is loaded");
        _db.Start();

        RegisterListener<Listeners.OnTick>(OnTick);
        RegisterListener<Listeners.OnClientAuthorized>(OnClientAuthorized);
        RegisterListener<Listeners.OnClientDisconnect>(OnClientDisconnect);
        RegisterListener<Listeners.OnServerHibernationUpdate>(OnHibernate);
        RegisterListener<Listeners.OnPlayerButtonsChanged>(OnButtons);
        RegisterListener<Listeners.OnMapStart>(_ =>
        {
            Dbg.MapStart();
            NewMatch("map");
            ClearInventoryMap();   // every controller (and its inventory) is made again on a new map
            SpraysMapStart();
            _leaving.Clear();      // "left" in the map change itself (every client is dropped, then loads the new map)
            _db?.KeepOnline();
            _flagsDue = true;      // role letters of players who are not here (website admin panel), see RefreshOfflineFlags
            _flagsNext = Now + FlagsFirst;
            _db?.CountMatch();   // + 1 with the next heartbeat (kept while the DB is away)
            _nextBeat = 0;
            WriteGameCfg();
        });
        RegisterListener<Listeners.OnMapEnd>(() => Dbg.MapEnd());
        RegisterListener<Listeners.OnServerPrecacheResources>(OnPrecache);
        RegisterEventHandler<EventPlayerConnectFull>(OnConnectFull);
        RegisterEventHandler<EventPlayerSpawn>(OnSpawn);
        RegisterEventHandler<EventRoundPrestart>((_, _) =>
        {
            QuietRoundChange("round_prestart");
            return HookResult.Continue;
        });
        RegisterEventHandler<EventRoundStart>((_, _) =>
        {
            QuietRoundChange("round_start");
            // the first round of a new match on the same map (mp_match_end_restart 1, mp_match_end_changelevel 0,
            // mp_restartgame after the end ...): OnMapStart does not run then. Rounds played back at 0 after a match
            // end = the game reset the match (fallback when begin_new_match came before that reset)
            if (_matchEnded && GameRules() is { TotalRoundsPlayed: 0 })
                NewMatch("round_start");
            if (!_matchEnded && Config.DropsEnabled)
                FitEndTime(HumansPlaying() * (Config.NightCase && IsNight(DateTime.Now) ? 2 : 1));
            return HookResult.Continue;
        });
        RegisterEventHandler<EventPlayerDeath>(OnDeath);
        RegisterEventHandler<EventRoundMvp>(OnRoundMvp);
        RegisterEventHandler<EventRoundEnd>(OnRoundEndXp);
        RegisterEventHandler<EventCsWinPanelMatch>(OnMatchEnd);
        RegisterEventHandler<EventPlayerTeam>(OnPlayerTeam);
        RegisterEventHandler<EventBeginNewMatch>((_, _) =>
        {
            // a new match after a match end without a map change (mp_match_end_restart 1, changelevel 0 + same map): the
            // per-match state starts again, else nobody gets a rank / drops / the match count again until the next map.
            // Only once the game reset its rounds: an event of the OLD match must never open it for a second payout
            // (round_start catches it otherwise). Warmup end / mp_restartgame inside a match = only the team switches
            // (the match is not over, its XP / kills stay)
            if (_matchEnded && GameRules() is { TotalRoundsPlayed: 0 })
                NewMatch("begin_new_match");
            else
                ResetTeamSwitches("begin_new_match");
            return HookResult.Continue;
        });
        AddCommandListener("jointeam", (p, _) =>
        {
            if (p is { IsValid: true, IsBot: false } && St(p) is { } st)
                st.JoinTeamCmdAt = Now;
            return HookResult.Continue;
        });
        _flagsNext = Now + FlagsFirst;
        foreach (var name in AdminCommands)
        {
            var cmd = name;
            AddCommandListener(cmd, (p, _) =>
            {
                if (p == null || FlagsOf(p).Length > 0)   // the console or somebody with a role, never a player's spam
                    AdminsChanged(cmd);
                return HookResult.Continue;
            }, HookMode.Post);
        }
        AddTimer(1.0f, OnSecond, TimerFlags.REPEAT);
        foreach (var name in WebsiteCommands)
            AddCommand("css_" + name, "UCO: open the website", (p, _) => ShowWebsite(p));
        AddCommand("css_uco_status", "UCO loader: database + player status (server console)", OnStatusCmd);
        AddCommand("css_uco_parked", "UCO (server console / rcon only): database writes set aside after three refusals; \"retry\" = into the queue again", (caller, info) =>
        {
            if (caller != null || _db == null)
                return;
            if (info.ArgCount > 1 && info.GetArg(1).Equals("retry", StringComparison.OrdinalIgnoreCase))
            {
                var (n, other, err) = _db.RetryParked();
                info.ReplyToCommand(err.Length > 0 ? $"[UCO] parked writes: {err}"
                    : $"[UCO] parked writes: {n} in the queue again{(other > 0 ? $", {other} line(s) are no whole writes (kept in the _retried_ file)" : "")}");
                Dbg.Line("db", "parked_retry", $"n={n} other={other} err={DbgLog.Q(err)}");
                return;
            }
            info.ReplyToCommand($"[UCO] parked writes: {_db.Parked()} (css_uco_parked retry = send them again, after the reason is fixed)");
        });
        AddCommand("css_uco_gloves", "UCO (server console / rcon only): gloves refresh for every living human now (test)", (caller, info) =>
        {
            if (caller != null)
                return;
            var n = 0;
            foreach (var p in Utilities.GetPlayers())
            {
                if (!(info.ArgCount > 1 && info.GetArg(1) == "bot") && p is { IsValid: true, IsBot: false, PawnIsAlive: true } && St(p) is { } st && p.PlayerPawn.Value is { IsValid: true } pawn)
                {
                    GlovesLive(p, st, pawn);
                    n++;
                }
            }
            // "bot": the game's own function on the test bot (it takes a bot's gloves off - shows that the call works)
            if (info.ArgCount > 1 && info.GetArg(1) == "bot")
                foreach (var b in Utilities.GetPlayers())
                    if (b is { IsValid: true, IsBot: true, PawnIsAlive: true } && St(b) != null && b.PlayerPawn.Value is { IsValid: true } bp)
                        info.ReplyToCommand($"UCOLoader: bot {b.Slot} gloves {bp.EconGloves.ItemDefinitionIndex}, call {EquipGloves(bp, DbgLog.U(b))}, now {bp.EconGloves.ItemDefinitionIndex}");
            info.ReplyToCommand($"UCOLoader: gloves refresh for {n} player(s)");
            Dbg.Line("in", "gloves_cmd", $"n={n}");
        });
        AddCommand("css_uco_addcash", "UCO (server console / rcon only): css_uco_addcash <#userid|name> <amount> - money, relative", OnAddCash);
        AddCommand("css_spray", "UCO: paint your graffiti on the wall you look at (or double tap F)", OnSprayCmd);
        AddCommand("uco_test_spray", "UCO TEST (server console / rcon only): uco_test_spray <sticker kit> [tint] - living bots spray", OnTestSprayCmd);
        AddCommand("uco_test_referral", "UCO TEST (server console / rcon only): uco_test_referral <account> <account> ... - the per-match invite bonus for these accounts as if they played here now", OnTestReferralCmd);
        AddCommand("uco_test_medal", "UCO TEST (server console / rcon only): uco_test_medal <account> - the Service Medal as if this account reached rank 40 now", OnTestMedalCmd);
        AddCommand("uco_test_money", "UCO TEST (server console / rcon only): uco_test_money <account> <count> <amount> - that many money writes (database outage test)", OnTestMoneyCmd);
        AddCommand("uco_test_match", "UCO TEST (server console / rcon only): count a match end now (ucw_server.match_no + 1 with the next heartbeat, kept while the database is away)", (caller, _) =>
        {
            if (caller != null || _db == null)
                return;
            _db.CountMatch();
            _nextBeat = 0;
            Server.PrintToConsole("[UCO] test match: +1 owed, written with the next heartbeat");
            Dbg.Line("st", "test_match", "owed+1");
        });
        AddCommand("uco_test_teamswitch", "UCO TEST (server console / rcon only): the test bot counts as a player who changed team himself in this match (rank: a win = half a rank)", (caller, info) =>
        {
            if (caller != null)
                return;
            foreach (var b in Utilities.GetPlayers())
            {
                if (b is not { IsValid: true, IsBot: true } || St(b) is not { AccountId: > 0 } st)
                    continue;
                st.TeamSwitched = true;
                Dbg.Line("dec", "team_switch", $"c={st.Slot} a={st.AccountId} test=1");
                info.ReplyToCommand($"[UCO] test team switch: {st.AccountId}");
            }
        });
        AddCommand("uco_test_drops", "UCO TEST (server console / rcon only): uco_test_drops = 6 sample drop lines + sounds now, uco_test_drops end = at the next match end, uco_test_drops open = 2 sample website openings; nobody gets anything", OnTestDropsCmd);
        AddCommand("uco_test_spray_count", "UCO TEST (server console / rcon only): our graffiti entities still alive", OnTestSprayCountCmd);
        RegisterEventHandler<EventInspectWeapon>((e, _) =>
        {
            Dbg.LineV("in", "inspect_evt", $"u={DbgLog.U(e.Userid)}");   // which one comes on F: this or the button (test)
            return HookResult.Continue;
        });
        RegisterTradeCommands();   // !yes / !no to a trade offer
        RegisterDiscordCommands(); // !dcverify [CODE]
        RegisterPrefCommands();
        RegisterRankCommands();    // kill money by rank (RankBonus.cs)
        RegisterNameTagCommands(); // !freevip !ip !steam (Name tag VIP module, NameTagVip.cs)
        AddCommand("css_balance", "UCO: your balance", (p, _) => ShowBalance(p));
        AddCommand("css_credits", "UCO: your balance", (p, _) => ShowBalance(p));
        if (hotReload)
            Server.NextFrame(AdoptPlayers);
    }

    public override void Unload(bool hotReload)
    {
        RestoreEndTime();
        foreach (var st in _players)
        {
            if (st is { Loaded: true })
                ActSave(st);   // sent by Stop below (or kept in the journal)
        }
        _db?.LeaveAllNow();
        _db?.Stop();
        UnloadNatives();
        UnloadSprayNative();
        Dbg.End();
    }

    // ------------------------------------------------------------------ players

    /// <summary>state of a connected player (made on first use); null for HLTV / bots / invalid</summary>
    internal PlayerState? St(CCSPlayerController p)
    {
        if (!p.IsValid || p.IsHLTV || p.Slot < 0 || p.Slot >= _players.Length)
            return null;
        if (p.IsBot && (TestBotAccount.Value == 0 ||
                        _players.Any(o => o != null && o.Slot != p.Slot && o.AccountId == TestBotAccount.Value)))
            return null;
        var st = _players[p.Slot];
        if (st == null)
        {
            st = new PlayerState { Slot = p.Slot, Joined = DateTimeOffset.UtcNow.ToUnixTimeSeconds(), ActInput = Now };
            _players[p.Slot] = st;
        }
        // never the LAN / not-yet-authorized placeholder (account -1): his items would be loaded for a wrong id
        if (st.AccountId == 0 && p.IsBot)
            st.AccountId = TestBotAccount.Value;   // test only (above)
        else if (st.AccountId == 0)
            st.AccountId = AccountOf(p.AuthorizedSteamID);
        MapInventory(p, st);
        return st;
    }

    private void AdoptPlayers()
    {
        foreach (var p in Utilities.GetPlayers())
        {
            if (St(p) is { } st)
                TryLoad(st);
        }
    }

    private void TryLoad(PlayerState st)
    {
        if (st.Loaded || st.Loading || st.AccountId == 0 || _db == null || Now < st.LoadRetryAt)
            return;
        st.Loading = true;
        var slot = st.Slot;
        var acc = st.AccountId;
        var name = Utilities.GetPlayerFromSlot(slot)?.PlayerName ?? "";
        st.Name = name;
        Dbg.Line("st", "load_req", $"c={slot} a={acc}");
        _db.QueueLoad(acc, name, Config.StartBalance, res => OnLoaded(slot, acc, res));
    }

    /// <summary>a new map / match: the per-match counters start again. Never counts a match (ucw_server.match_no): the
    /// match end and the map start do that, a restart in the same match must not pay the invite bonus twice</summary>
    private void NewMatch(string why)
    {
        Dbg.Line("dec", "new_match", $"why={why} was_ended={DbgLog.B(_matchEnded)}");
        _matchEnded = false;
        _show.Clear();
        foreach (var st in _players)
        {
            if (st == null)
                continue;
            st.MatchXp = 0;
            st.Kills = st.Assists = st.Mvps = 0;
        }
        ResetTeamSwitches(why);
    }

    /// <summary>a new match (map start, warmup over / match restart): nobody has changed team in it yet</summary>
    private void ResetTeamSwitches(string why)
    {
        foreach (var st in _players)
        {
            if (st == null)
                continue;
            st.TeamSwitched = false;
            st.LastTeam = 0;
        }
        Dbg.Line("dec", "team_switch_reset", $"why={why}");
    }

    /// <summary>a player who changes T <-> CT HIMSELF during the match (jointeam, outside warmup) gets only half a rank
    /// for a win. Halftime side swaps, admin moves and auto balance have no jointeam of his = no change.</summary>
    private HookResult OnPlayerTeam(EventPlayerTeam e, GameEventInfo info)
    {
        var p = e.Userid;
        if (p is not { IsValid: true, IsBot: false } || e.Disconnect || St(p) is not { } st)
            return HookResult.Continue;
        var team = e.Team;
        if (team is not (2 or 3))
            return HookResult.Continue;
        var prev = e.Oldteam is 2 or 3 ? e.Oldteam : st.LastTeam;
        st.LastTeam = team;
        if (prev is 2 or 3 && prev != team && Now - st.JoinTeamCmdAt < 3 && GameRules() is { WarmupPeriod: false } && !_matchEnded
            && !st.TeamSwitched)
        {
            st.TeamSwitched = true;
            Dbg.Line("dec", "team_switch", $"c={st.Slot} a={st.AccountId} {prev}->{team}");
        }
        return HookResult.Continue;
    }

    internal void OnDbReady()
    {
        WriteGameCfg();
        _nextBeat = 0;
    }

    /// <summary>his equipped items arrived (first load or after a website change): new choices, changed ones shown
    /// now</summary>
    private void OnLoaded(int slot, uint acc, LoadResult? res)
    {
        var st = _players[slot];
        if (st == null || st.AccountId != acc)
            return;   // he left; a new player on that slot loads his own
        st.Loading = false;
        if (res == null)
        {
            st.LoadFails++;
            st.LoadRetryAt = Now + Math.Min(60, 5 * st.LoadFails);
            Dbg.Warn("load_fail", $"c={slot} a={acc} fails={st.LoadFails}");
            return;
        }
        var rows = res.Rows;
        var rev = res.Rev;
        // shown balance = the database's + his own writes still on their way (they are queued behind this read)
        st.Balance = AddTo(res.Balance, _db?.PendingDelta(acc) ?? 0);
        if (res.Xp > st.Xp || res.XpYear != st.XpYear || !st.Loaded)
            (st.Xp, st.XpYear) = (res.Xp, res.XpYear);
        (st.DcLinked, st.Discord) = (res.DcLinked, res.Discord);
        if (res.HasPrefs && res.PrefsAt >= st.PrefsAt)   // a change he made while this read was on its way stays
            (st.ChatOff, st.SoundOff, st.PrefsAt) = (res.ChatOff, res.SoundOff, res.PrefsAt);
        if (res.ActDay > st.ActDay)
            (st.ActDay, st.ActSecs, st.ActSaved, st.ActClaimed) = (res.ActDay, res.ActSecs, res.ActSecs, res.ActClaimed);
        else if (res.ActDay > 0 && res.ActDay == st.ActDay)
        {
            st.ActSecs = Math.Max(st.ActSecs, res.ActSecs);   // never lower (the time counted here is still on its way)
            st.ActSaved = Math.Max(st.ActSaved, res.ActSecs);
            st.ActClaimed |= res.ActClaimed;
        }
        var fresh = new Dictionary<(int team, int key), ItemChoice>();
        var stamp = new Dictionary<(int team, int key), int>();
        foreach (var r in rows)
        {
            if (ToChoice(r) is not { } x)
                continue;
            // music kit + pin are for the whole player: the side changed last on the website wins
            if (stamp.TryGetValue(x.k, out var t) && t > r.Changed)
                continue;
            fresh[x.k] = x.c;
            stamp[x.k] = r.Changed;
        }
        // his own StatTrak kills still on their way to the database count already (else the next re-read would look
        // like a website change and give the weapon again)
        foreach (var c in fresh.Values)
        {
            if (c.StatTrak && c.SourceId > 0 && _db != null)
                c.StCount += _db.PendingSt(c.SourceId);
        }
        var changed = new List<(int team, int key)>();
        foreach (var k in fresh.Keys.Union(st.Choices.Keys))
        {
            var a = st.Choices.GetValueOrDefault(k);
            var b = fresh.GetValueOrDefault(k);
            if (!Same(a, b))
                changed.Add(k);
        }
        var first = !st.Loaded;
        st.Choices.Clear();
        foreach (var (k, c) in fresh)
            st.Choices[k] = c;
        st.Rev = rev;
        st.Loaded = true;
        st.LoadFails = 0;
        if (changed.Count > 0)
            st.Version++;
        Dbg.Line("st", "loaded", $"c={slot} a={acc} rows={rows.Count} items={fresh.Count} changed={changed.Count} rev={rev} first={DbgLog.B(first)}");
        var p = Utilities.GetPlayerFromSlot(slot);
        if (p is not { IsValid: true })
            return;
        if (first)
        {
            ApplyMusic(p, st);
            ApplyPin(p, st);
            return;
        }
        // a website change while he plays: show it now (weapon given again, agent swapped, gloves by GlovesNow ...)
        foreach (var (team, key) in changed)
            ApplyNow(p, st, team, key);
    }

    /// <summary>website equip row -> engine choice; null = nothing the game can show</summary>
    private static ((int team, int key) k, ItemChoice c)? ToChoice(EquipRow r)
    {
        var key = r.Slot switch
        {
            EqKnife => SlotKey.Knife,
            EqGloves => SlotKey.Gloves,
            EqAgent => SlotKey.Agent,
            EqMusic => SlotKey.Music,
            EqCoin => SlotKey.Pin,
            EqSpray => SlotKey.Spray,
            > 0 and < 500 => r.Slot,
            _ => 0,
        };
        if (key == 0 || (r.Team != Team.T && r.Team != Team.CT))
            return null;
        var c = new ItemChoice();
        if (r.Uid == 0)
        {
            c.Def = r.Def;   // the side's default item (0 = the game's own)
            // 0 = the CS2 kit he picked himself, not "nothing picked" (else the kit before would stay)
            if (r.Slot == EqMusic)
                c.Def = r.Def switch { 0 => MusicCs2, MusicNone => 0, _ => r.Def };
        }
        else
        {
            if (r.Type < 0 || r.Locked == 1 || r.Locked == 3)
                return null;   // gone (sold / traded), on the market or in a Storage Unit: the game's own item until he equips another
            switch (r.Type)
            {
                case 0:
                case 1:
                    var dp = r.Key.Split('_');
                    if (dp.Length != 2 || !int.TryParse(dp[0], NumberStyles.Integer, CultureInfo.InvariantCulture, out c.Def) ||
                        !int.TryParse(dp[1], NumberStyles.Integer, CultureInfo.InvariantCulture, out c.Paint))
                        return null;
                    c.Wear = r.Wear;
                    c.Seed = r.Seed;
                    c.StatTrak = r.Type == 0 && r.StatTrak >= 0;
                    c.StCount = Math.Max(0, r.StatTrak);
                    c.SourceId = r.Uid;   // StatTrak +1 writes go to this row (StatTrak.cs)
                    c.NameTag = r.NameTag;
                    ParseSiteStickers(c, r.Stickers);
                    ParseSiteCharm(c, r.Charm);
                    break;
                case 2:   // agent: + its patches
                    if (!int.TryParse(r.Key, NumberStyles.Integer, CultureInfo.InvariantCulture, out c.Def))
                        return null;
                    ParseSiteStickers(c, r.Stickers);
                    break;
                case 4:   // music kit
                case 5:   // pin / coin / medal
                case 7:   // graffiti: its sticker kit (Spray.cs)
                    if (!int.TryParse(r.Key, NumberStyles.Integer, CultureInfo.InvariantCulture, out c.Def))
                        return null;
                    break;
                default:
                    return null;
            }
        }
        var team = SlotKey.IsTeamless(key) ? Team.None : r.Team;
        return ((team, key), c);
    }

    /// <summary>website uc_items.stickers "kit,wear,rot[,x,y]|..." (kit -1 = empty place; x / y = CS2 free place from
    /// the place's own spot - or from the gun's last spot when the gun model has no spot for that place);
    /// on an agent = its patches</summary>
    private static void ParseSiteStickers(ItemChoice c, string text)
    {
        c.Stickers = new StickerPick?[ItemChoice.MaxStickers];
        if (string.IsNullOrEmpty(text))
            return;
        var places = text.Split('|');
        for (var i = 0; i < places.Length && i < ItemChoice.MaxStickers; i++)
        {
            var f = places[i].Split(',');
            if (!int.TryParse(f[0], NumberStyles.Integer, CultureInfo.InvariantCulture, out var kit) || kit <= 0)
                continue;
            c.Stickers[i] = new StickerPick
            {
                Id = kit, Wear = Math.Clamp(F(f, 1), 0f, 1f), Rot = Math.Clamp(F(f, 2), -180f, 180f),
                X = Math.Clamp(F(f, 3), -0.5f, 0.5f), Y = Math.Clamp(F(f, 4), -0.5f, 0.5f),
            };
        }
    }

    /// <summary>website uc_items.charm "&lt;charm item_key&gt;:&lt;pattern&gt;[:x:y:z]" (x/y/z = the player moved it;
    /// h&lt;n&gt; = souvenir highlight charm: not built yet; s&lt;n&gt; = Sticker Slab = charm 37 with sticker kit n
    /// sealed in it)</summary>
    private static void ParseSiteCharm(ItemChoice c, string text)
    {
        var f = (text ?? "").Split(':');
        if (f.Length != 2 && f.Length != 5)
            return;
        int id, sticker = 0;
        if (f[0].StartsWith('s'))
        {
            if (!int.TryParse(f[0].AsSpan(1), NumberStyles.Integer, CultureInfo.InvariantCulture, out sticker) || sticker <= 0)
                return;
            id = SlabCharm;
        }
        else if (!int.TryParse(f[0], NumberStyles.Integer, CultureInfo.InvariantCulture, out id))
        {
            return;
        }
        if (id > 0)
        {
            c.Charm = id;
            c.CharmSticker = sticker;
            c.CharmSeed = int.TryParse(f[1], NumberStyles.Integer, CultureInfo.InvariantCulture, out var s) ? s : 0;
            if (f.Length == 5)
            {
                c.CharmPos = true;
                c.CharmX = Math.Clamp(F(f, 2), -20f, 45f);
                c.CharmY = Math.Clamp(F(f, 3), -12f, 12f);
                c.CharmZ = Math.Clamp(F(f, 4), -12f, 12f);
            }
        }
    }

    private static float F(string[] f, int i) =>
        f.Length > i && float.TryParse(f[i], NumberStyles.Float, CultureInfo.InvariantCulture, out var v) && float.IsFinite(v) ? v : 0f;

    private static bool Same(ItemChoice? a, ItemChoice? b)
    {
        if (a == null || b == null)
            return a == b;
        return a.Def == b.Def && a.Paint == b.Paint && a.Seed == b.Seed && Math.Abs(a.Wear - b.Wear) < 1e-6 &&
               a.StatTrak == b.StatTrak && a.StCount == b.StCount && a.NameTag == b.NameTag &&
               a.StickersText() == b.StickersText() && a.CharmText() == b.CharmText();
    }

    // ------------------------------------------------------------------ website sync + heartbeat

    private void OnSecond()
    {
        TradeAskTick();
        var now = Now;
        ReferralTick(now);   // invite codes: once-per-match bonus
        OwnTick(now);        // a player's own kill money bonus from the Admin panel (RankBonus.cs)
        NameTagTick(now);    // Name tag VIP: letters r / s from his name / clan tag (NameTagVip.cs)
        foreach (var p in Utilities.GetPlayers())
        {
            if (St(p) is { } st)
                TryLoad(st);
        }
        if (_db is not { Ready: true })
            return;
        if (!_flagsBusy && now >= _flagsNext)
            RefreshOfflineFlags(now);
        ActivityTick();
        if (now >= _nextSync && !_polling)
        {
            _nextSync = now + Config.SyncSeconds;
            var accs = _players.Where(s => s is { Loaded: true, Loading: false }).Select(s => s!.AccountId).Distinct().ToList();
            if (accs.Count > 0)
            {
                _polling = true;
                _db.PollRevs(accs, OnRevs);
            }
        }
        if (_leaving.Count > 0)
        {
            // who left in the last second, minus who came back since (one statement for all)
            var back = _players.Where(s => s != null).Select(s => s!.AccountId).ToHashSet();
            _db.Leave(_leaving.Where(a => !back.Contains(a)).ToList());
            _leaving.Clear();
        }
        if (now >= _nextBeat && Heartbeat())
            _nextBeat = now + Config.HeartbeatSeconds;
    }

    /// <summary>a higher revision = the website changed his items: load them again (the diff is shown at once)</summary>
    private void OnRevs(Dictionary<uint, uint>? revs)
    {
        _polling = false;
        if (revs == null)
            return;
        foreach (var st in _players)
        {
            if (st is not { Loaded: true, Loading: false } || !revs.TryGetValue(st.AccountId, out var rev) || rev == st.Rev)
                continue;
            Dbg.Line("dec", "sync", $"c={st.Slot} a={st.AccountId} rev={st.Rev}->{rev}");
            st.Loading = true;
            var slot = st.Slot;
            var acc = st.AccountId;
            _db!.QueueLoad(acc, st.Name, Config.StartBalance, res => OnLoaded(slot, acc, res));
        }
    }

    /// <summary>ONE database job: who is here + the CS2 loadouts that changed. False = the last beat has not
    /// answered yet (nothing sent, again next second).</summary>
    private bool Heartbeat()
    {
        var rows = new List<OnlineRow>();
        var cslo = new List<(uint acc, List<(int team, int slot, int def)> list)>();
        var sent = new List<(PlayerState st, string text)>();
        foreach (var p in Utilities.GetPlayers())
        {
            if (St(p) is not { AccountId: > 0 } st)
                continue;
            var ms = p.ActionTrackingServices?.MatchStats;
            rows.Add(new OnlineRow(st.AccountId, p.PlayerName, FlagsOf(p), p.TeamNum, st.Joined, p.UserId ?? 0, p.Score, ms?.Kills ?? 0, ms?.Deaths ?? 0));
            // his CS2 loadout guns -> ucw_cslo when they changed (website Loadout page)
            if (st.IsBot || ReadCsLoadout(st) is not { } lo)
                continue;
            var text = string.Join(';', lo.Select(x => $"{x.team}:{x.slot}:{x.def}"));
            if (text == st.CsLoSent)
                continue;
            cslo.Add((st.AccountId, lo));
            sent.Add((st, text));
        }
        var ok = _db!.Heartbeat(rows, Server.MapName, cslo, landed =>
        {
            foreach (var (st, text) in sent)
            {
                if (landed)
                    st.CsLoSent = text;
            }
        });
        if (ok)
        {
            foreach (var (st, text) in sent)
                Dbg.Line("st", "cslo", $"a={st.AccountId} {text}");
        }
        return ok;
    }

    /// <summary>the website's role letters this player has (config Flags: letter -> CounterStrikeSharp permission);
    /// r / s ONLY from his name / clan tag (Name tag VIP), never from admin flags</summary>
    private string FlagsOf(CCSPlayerController p) =>
        FlagLetters(perm => AdminManager.PlayerHasPermissions(p, perm)) + (NtvOn ? NtvLetters(St(p)) : "");

    /// <summary>the same letters for a player who is not here: CounterStrikeSharp's admin data by his SteamID (Name tag
    /// VIP letters only while he is here)</summary>
    private string FlagsOf(CounterStrikeSharp.API.Modules.Entities.SteamID id) => FlagLetters(perm => AdminManager.PlayerHasPermissions(id, perm));

    private string FlagLetters(Func<string, bool> has)
    {
        var s = "";
        foreach (var (letter, perm) in Config.Flags)
        {
            if (letter is "r" or "s")
                continue;   // only the Name tag VIP module gives these two - an admin flag r / s gives nothing
            if (letter.Length == 1 && perm.Length > 0 && has(perm))
                s += letter;
        }
        return s;
    }

    private const ulong SteamId64Base = 76561197960265728UL;   // SteamID64 = account id + this

    /// <summary>account id of a player's SteamID, 0 = none. From the whole 64-bit number: CounterStrikeSharp's own
    /// SteamID.AccountId is a signed int, so new accounts above 2147483647 come out negative there. 4294967295 = the
    /// LAN / not-yet-authorized placeholder (its "-1"), never a player.</summary>
    private static uint AccountOf(CounterStrikeSharp.API.Modules.Entities.SteamID? id) =>
        id is { SteamId64: > SteamId64Base and < SteamId64Base + uint.MaxValue } ? (uint)(id.SteamId64 - SteamId64Base) : 0;
    private bool _flagsDue = true, _flagsBusy, _asleep;   // _flagsDue = plugin start / map start: r / s of who left go too
    private double _flagsNext;
    private readonly Dictionary<uint, string> _flagsTaken = new();   // account -> server of the row: lost every letter in this run
    private const double FlagsEvery = 60, FlagsFirst = 20;           // FlagsFirst: an admin plugin reads its own list after a start

    /// <summary>commands that change who is an admin: the letters are looked at right after them</summary>
    private static readonly string[] AdminCommands =
        ["css_admins_reload", "css_groups_reload", "css_reladmin", "css_addadmin", "css_deladmin", "css_addgroup", "css_delgroup"];

    /// <summary>ucw_online keeps the last role letters of a player who left (the website's admin panel reads them), so an
    /// admin taken out of CounterStrikeSharp's admins while he is away would keep the panel. Every minute (again in 30 s
    /// when the database does not answer), after an admin command and when the server goes to sleep, the rows with
    /// letters of players who are NOT here get the letters their SteamID has now; only rows that changed, through the
    /// write queue. Rows of THIS server + of servers that gave no sign for a day (switched off, another ServerId
    /// since). Players here = the heartbeat writes them from the controller. Somebody who lost every letter while the
    /// admin list was being read again gets them back at the next look.</summary>
    private void RefreshOfflineFlags(double now)
    {
        var whole = _flagsDue;
        _flagsBusy = true;
        _flagsNext = now + 30;
        _db!.OnlineFlags(rows =>
        {
            _flagsBusy = false;
            if (rows == null || _db == null)
                return;   // database away: again in 30 s
            if (whole)
                _flagsDue = false;
            _flagsNext = Math.Max(_flagsNext, now + FlagsEvery);
            var here = _players.Where(s => s != null).Select(s => s!.AccountId).ToHashSet();
            var changed = 0;
            void Change(uint acc, string server, string old, string flags)
            {
                _db.QueueFlags(acc, server, old, flags);
                changed++;
                Dbg.Line("st", "flags_offline", $"a={acc} {DbgLog.Q(old)}->{DbgLog.Q(flags)} srv={DbgLog.Q(server)}");
            }
            string Letters(uint acc) => FlagsOf(new CounterStrikeSharp.API.Modules.Entities.SteamID(acc + SteamId64Base));
            foreach (var (acc, server) in _flagsTaken.ToList())
            {
                var back = here.Contains(acc) || rows.Any(r => r.acc == acc) ? "" : Letters(acc);
                if (back.Length > 0)
                    Change(acc, server, "", Cut(back, 32));
                if (back.Length > 0 || here.Contains(acc))
                    _flagsTaken.Remove(acc);
            }
            foreach (var (acc, server, old) in rows)
            {
                if (acc == 0 || here.Contains(acc))
                    continue;
                // r / s (name / clan tag) are known only while he is here: the last ones stay until the next map start
                var flags = Cut(Letters(acc) + (whole ? "" : string.Concat(old.Where(ch => ch is 'r' or 's'))), 32);
                if (flags == old)
                    continue;
                Change(acc, server, old, flags);
                if (flags.Length == 0)
                    _flagsTaken[acc] = server;
            }
            if (changed > 0 || whole)
                Dbg.Line("st", "flags_refresh", $"rows={rows.Count} changed={changed} whole={DbgLog.B(whole)}");
        });
    }

    /// <summary>an admin command was used (server console / an admin): the next second looks at the letters again; an
    /// empty server sleeps and runs no frames, so there it is asked and written now</summary>
    private void AdminsChanged(string cmd)
    {
        Dbg.Line("st", "admins_changed", $"cmd={cmd} asleep={DbgLog.B(_asleep)}");
        if (!_asleep)
        {
            _flagsNext = Math.Min(_flagsNext, Now + 2);
            return;
        }
        if (_db is { Ready: true } && !_flagsBusy)
            RefreshOfflineFlags(Now);
        Settle(3);
    }

    /// <summary>nobody is on the server: wait here until the database has everything, at most
    /// <paramref name="seconds"/></summary>
    private void Settle(int seconds)
    {
        var until = DateTime.UtcNow.AddSeconds(seconds);
        while (_db != null && DateTime.UtcNow < until)
        {
            RunPosted();
            _db.Pump(Now);
            if (_db.Idle && !_flagsBusy)
                break;
            Thread.Sleep(5);
        }
    }

    internal void DbError(string what, string msg, int fails)
    {
        // one log line per outage (and every 50th), the debug log gets every one
        if (fails == 1 || fails % 50 == 0)
            Logger.LogError("UCOLoader: database {What} failed ({Fails}x): {Msg}", what, fails, msg);
        Dbg.Err("db", $"what={what} fails={fails} err={DbgLog.Q(msg)}");
    }

    // ------------------------------------------------------------------ listeners / events

    /// <summary>the last player left = the server sleeps and runs no more frames, so what he earned in his last second
    /// would wait in the journal until somebody joins (the website shows his old money until then). Sent now, 3 s at
    /// most - nobody is on the server; a database that is away = it waits in the journal as always. The same at a
    /// server start (an empty server sleeps at once): the database connection is finished and what a crash left is sent
    /// now.</summary>
    private void OnHibernate(bool sleeping)
    {
        Dbg.Line("ctx", "hibernate", $"on={DbgLog.B(sleeping)} queued={_db?.Pending ?? 0}");
        _asleep = sleeping;
        if (!sleeping || _db == null)
            return;
        // the role letters once more (an admin taken out in the last minute) - not right after a start, the admin plugins
        // have not read their lists yet
        if (_db.Ready && !_flagsDue && !_flagsBusy)
            RefreshOfflineFlags(Now);
        if (_db.Idle && !_flagsBusy)
            return;
        var had = _db.Pending;
        Settle(3);
        Dbg.Line("db", "sleep_flush", $"had={had} left={_db.Pending}");
    }

    private void OnTick()
    {
        RunPosted();
        var now = Now;
        _db?.Pump(now);
        AnnounceTick(now);
        CenterTick(now);
        RunWaitingLive();
    }

    /// <summary>what the background threads handed over to the game thread</summary>
    private void RunPosted()
    {
        while (_main.TryDequeue(out var a))
        {
            try
            {
                a();
            }
            catch (Exception e)
            {
                Logger.LogError("UCOLoader: {Msg}", e.ToString());
            }
        }
    }

    /// <summary>show centre HTML to a player for <paramref name="secs"/> seconds (replaces what he sees there
    /// now)</summary>
    internal void CenterShow(CCSPlayerController p, string html, double secs)
    {
        if (p.Slot < 0 || p.Slot >= _center.Length)
            return;
        _center[p.Slot] = (html, Now + secs);
        p.PrintToCenterHtml(html, 1);
    }

    private void CenterTick(double now)
    {
        for (var i = 0; i < _center.Length; i++)
        {
            if (_center[i] is not { } c)
                continue;
            if (now >= c.Until || Utilities.GetPlayerFromSlot(i) is not { IsValid: true, IsBot: false } p)
            {
                _center[i] = null;
                continue;
            }
            p.PrintToCenterHtml(c.Html, 1);
        }
    }

    private void OnClientAuthorized(int slot, CounterStrikeSharp.API.Modules.Entities.SteamID id)
    {
        if (Utilities.GetPlayerFromSlot(slot) is { } p && St(p) is { } st)
            TryLoad(st);
    }

    private void OnClientDisconnect(int slot)
    {
        if (slot >= 0 && slot < _center.Length)
            _center[slot] = null;
        if (slot >= 0 && slot < _tradeAsk.Length)
            _tradeAsk[slot] = null;
        if (slot < 0 || slot >= _players.Length || _players[slot] is not { } st)
            return;
        if (st.Loaded)
            ActSave(st);   // his last seconds of activity time
        if (st.AccountId > 0)
            _leaving.Add(st.AccountId);   // sent with the others of this second (OnSecond)
        UnmapInventory(st);
        _players[slot] = null;
    }

    private void OnPrecache(ResourceManifest manifest)
    {
        foreach (var a in _catalog.Agents.Values)
        {
            if (a.Model.Length > 0)
                manifest.AddResource(a.Model);
        }
    }

    private HookResult OnConnectFull(EventPlayerConnectFull e, GameEventInfo info)
    {
        if (e.Userid is { IsValid: true } p && St(p) is { } st)
            TryLoad(st);
        return HookResult.Continue;
    }

    private HookResult OnSpawn(EventPlayerSpawn e, GameEventInfo info)
    {
        if (e.Userid is { IsValid: true } p && St(p) != null)
        {
            var slot = p.Slot;
            AddTimer(0.25f, () => SpawnApply(slot, 0));
        }
        return HookResult.Continue;
    }

    /// <summary>after spawn: what the game did not build from our loadout answer is put on here; music kit + pin are set
    /// again (the game resets m_iMusicKitID during spawn)</summary>
    private void SpawnApply(int slot, int tries)
    {
        var p = Utilities.GetPlayerFromSlot(slot);
        var st = _players[slot];
        if (p is not { IsValid: true } || st == null)
            return;
        if (Quiet() && tries < 40)
        {
            AddTimer(0.25f, () => SpawnApply(slot, tries + 1));   // client crash guard (Quiet.cs)
            return;
        }
        ApplyMusic(p, st);
        ApplyPin(p, st);
        var pawn = p.PlayerPawn.Value;
        if (pawn is not { IsValid: true } || !p.PawnIsAlive)
            return;
        var team = p.TeamNum;
        // the model is set only when it is not his agent already: setting it again after the game has put his gloves on
        // makes the client build the arms again with default gloves (after a set the gloves follow, GlovesAfterModel);
        // missing patches alone = patches only
        var modelSet = false;
        if (Resolve(st, team, SlotKey.Agent) is { Def: > 0 } a && _catalog.Agents.TryGetValue(a.Def, out var agent))
        {
            if ((pawn.CBodyComponent?.SceneNode?.GetSkeletonInstance().ModelState.ModelName ?? "") != agent.Model)
            {
                ApplyAgent(p, st, pawn);
                modelSet = true;
            }
            else if (!PatchesOn(pawn, a))
            {
                SetPatches(pawn, a);
                Dbg.Line("fx", "patches", $"u={DbgLog.U(p)} def={a.Def}");
            }
        }
        // Gloves. The server value can not tell whether they are drawn right: m_EconGloves can hold his gloves while the
        // client still shows the default ones. The full refresh (GlovesLive: gloves item, built-in hands off, weapon
        // drawn again, steps 0.2 s apart) runs after a change of side (the new side's agent model resets the hands
        // switch), the hands check at every other spawn. After a restart (warmup start / end, mp_restartgame) or on a
        // new side it runs once more GlovesLateSecs later: one that runs while the client is still busy with the
        // restart is lost
        var newSide = st.SpawnTeam != (int)team;
        // a REAL team change, not his first spawn after joining / a map change / a plugin reload (SpawnTeam 0)
        var sideChange = newSide && st.SpawnTeam != 0;
        st.SpawnTeam = (int)team;
        var rules = GameRules();
        var warm = rules?.WarmupPeriod ?? false;
        var played = rules?.TotalRoundsPlayed ?? 0;
        var restart = st.SpawnPlayed >= 0 && (warm != st.SpawnWarm || played < st.SpawnPlayed);
        st.SpawnWarm = warm;
        st.SpawnPlayed = played;
        if (Resolve(st, team, SlotKey.Gloves) is not { Def: > 0 })
        {
            // no gloves of ours: the pawn may still have the hands switched off from earlier gloves (same pawn every
            // round) -> built-in hands on when it has no gloves item (WeaponPaints does the same), once more 0.3 s later
            if (pawn.EconGloves.ItemDefinitionIndex == 0)
            {
                ShowHands(pawn);
                AddTimer(0.3f, () =>
                {
                    if (pawn.IsValid && pawn.EconGloves.ItemDefinitionIndex == 0)
                        ShowHands(pawn);
                });
            }
        }
        else if (!modelSet)
        {
            // the game sometimes leaves the built-in hands on (seen on a CT agent), so this runs at EVERY spawn:
            // nothing to see when the game's gloves are right
            var refresh = true;
            Dbg.Line("fx", "gloves_spawn", $"u={DbgLog.U(p)} team={(int)team} new_side={DbgLog.B(newSide)} restart={DbgLog.B(restart)} " +
                                           $"refresh={DbgLog.B(refresh)} pawn_def={pawn.EconGloves.ItemDefinitionIndex}");
            if (!refresh)
                return;   // same side = the game's own gloves are right
            // the full refresh only at the FIRST spawn on a new side; every other spawn = the hands check (invisible
            // unless the game left the built-in hands on). A new gloves item (gloves_built=1) is no reason for the full
            // refresh: the game's own new item is right, a refresh at every spawn can lose the paint. It is only logged
            var built = st.GlovesBuilt.Remove((int)team);
            Dbg.Line("fx", "gloves_built", $"u={DbgLog.U(p)} built={DbgLog.B(built)}");
            Dbg.Line("fx", "gloves_side", $"u={DbgLog.U(p)} side_change={DbgLog.B(sideChange)}");
            if (GlovesSpawnRefresh.Value != 0 || sideChange)
                GlovesLive(p, st, pawn);
            else
                HandsCheck(p, st, pawn, "spawn");
            if (newSide || restart)
            {
                var idx = pawn.Index;
                AddTimer(GlovesLateSecs, () => GlovesLate(slot, idx, 0));
            }
        }
    }

    private const float GlovesLateSecs = 3.0f;

    /// <summary>the second gloves refresh after a restart / side change (same pawn, still alive; waits out the quiet
    /// window like every look change)</summary>
    private void GlovesLate(int slot, uint pawnIndex, int tries)
    {
        var p = Utilities.GetPlayerFromSlot(slot);
        var st = _players[slot];
        if (p is not { IsValid: true } || st == null || !p.PawnIsAlive || p.PlayerPawn.Value is not { IsValid: true } pawn ||
            pawn.Index != pawnIndex)
            return;
        if (Quiet())
        {
            if (tries < 20)
                AddTimer(0.5f, () => GlovesLate(slot, pawnIndex, tries + 1));
            return;
        }
        if (Resolve(st, p.TeamNum, SlotKey.Gloves) is not { Def: > 0 })
            return;
        Dbg.Line("fx", "gloves_late", $"u={DbgLog.U(p)} team={(int)p.TeamNum} tries={tries}");
        if (GlovesSpawnRefresh.Value != 0)
            GlovesLive(p, st, pawn);
        else
            HandsCheck(p, st, pawn, "late");
    }

    // ------------------------------------------------------------------ commands

    /// <summary>every menu command shows the picture that points to the website (Steam overlay browser: CS2 has no MOTD /
    /// scoreboard website button)</summary>
    private void ShowWebsite(CCSPlayerController? p)
    {
        if (p is not { IsValid: true } || p.IsBot)
            return;
        var url = Config.WebsiteUrl;
        var host = url.Replace("https://", "").Replace("http://", "");
        CenterShow(p, $"<img src='{url}{Config.WebsitePicture}' width='300' height='84'/><br>" +
                      $"<font class='fontSize-l' color='#9fd356'>{host}</font>",
            Config.WebsitePictureSeconds);
        p.PrintToChat(Chat($"Everything is on the website: {ChatColors.Lime}{host}{ChatColors.Default} - " +
                           "Steam overlay (Shift+Tab) -> web browser."));
        Dbg.Line("in", "website_cmd", $"u={DbgLog.U(p)}");
    }

    private void OnStatusCmd(CCSPlayerController? caller, CommandInfo info)
    {
        if (caller != null)
            return;
        info.ReplyToCommand($"UCOLoader {ModuleVersion}: db configured={_db?.Configured} ready={_db?.Ready} queued={_db?.Pending} xp_table={_db?.HasXp} hook={_hooked} " +
                            $"guidelines_block={GuidelinesBlock} server={Config.ServerId}");
        foreach (var st in _players)
        {
            if (st == null)
                continue;
            info.ReplyToCommand($"  c={st.Slot} a={st.AccountId} loaded={st.Loaded} rev={st.Rev} items={st.Choices.Count} " +
                                $"balance={st.Balance:F2} xp={st.Xp} match_xp={st.MatchXp} k={st.Kills} chat={(st.ChatOff ? "off" : "on")} sound={(st.SoundOff ? "off" : "on")}");
        }
    }

    /// <summary>console only: relative money for a player (a negative amount takes money, at most his balance)</summary>
    private void OnAddCash(CCSPlayerController? caller, CommandInfo info)
    {
        if (caller != null)
            return;
        if (info.ArgCount < 3 || !double.TryParse(info.GetArg(2), NumberStyles.Float, CultureInfo.InvariantCulture, out var amt) || !double.IsFinite(amt))
        {
            info.ReplyToCommand("usage: css_uco_addcash <#userid|name> <amount>");
            return;
        }
        var arg = info.GetArg(1);
        var p = Utilities.GetPlayers().FirstOrDefault(x => x.IsValid && (arg.StartsWith('#') ? "#" + x.UserId == arg
            : x.PlayerName.Contains(arg, StringComparison.OrdinalIgnoreCase)));
        if (p == null || St(p) is not { AccountId: > 0 } st)
        {
            info.ReplyToCommand("UCOLoader: no such player with a confirmed Steam account");
            return;
        }
        if (amt < 0)
        {
            if (!st.Loaded)
            {
                info.ReplyToCommand("UCOLoader: his balance is still loading - money is not taken now");
                return;
            }
            amt = -Math.Min(-amt, Math.Max(0, st.Balance));
        }
        Credit(st, p.PlayerName, amt, "admin");
        info.ReplyToCommand($"UCOLoader: {p.PlayerName} {(amt >= 0 ? "+" : "")}{amt:F2}, balance now {st.Balance:F2}");
        Dbg.Line("in", "addcash", $"u={DbgLog.U(p)} d={amt:F2}");
    }

    private void ShowBalance(CCSPlayerController? p)
    {
        if (p is not { IsValid: true } || St(p) is not { } st)
            return;
        p.PrintToChat(st.Loaded
            ? Chat($"Your balance: {ChatColors.Lime}{Money(Math.Max(0, st.Balance))}{ChatColors.Default}{(st.Balance >= Config.MaxBalance ? " (the most you can have)" : "")} - spend it on the website: {Host()}")
            : Chat("Your balance is still loading - try again in a moment."));
    }

    // ------------------------------------------------------------------ misc

    private string Chat(string text)
    {
        var prefix = Config.ChatPrefix;
        foreach (var f in typeof(ChatColors).GetFields())
        {
            if (f.GetValue(null) is char ch)
                prefix = prefix.Replace("{" + f.Name.ToLowerInvariant() + "}", ch.ToString(), StringComparison.Ordinal);
        }
        return $"{prefix} {text}";
    }

    private void Snapshot()
    {
        Dbg.Line("snap", "state", $"players={_players.Count(s => s != null)} loaded={_players.Count(s => s is { Loaded: true })} " +
                                  $"db_ready={DbgLog.B(_db?.Ready ?? false)} queued={_db?.Pending ?? 0} pool={_pool.Count} hook={DbgLog.B(_hooked)} " +
                                  $"sprays={_sprays.Count} spray_cd={_sprayNext.Count}");
    }
}
