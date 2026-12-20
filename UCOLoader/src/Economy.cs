// UCO money, end-of-match drops, server XP and the website's chat lines.
//  - kill money: flat KillReward below KillRewardThreshold players, else the victim's K/D; x the killer's bonuses
//    (Multiplier) - written relative through the queue, with a uc_log row
//  - match end: a rank up = a Care Package (a case or this map's collection / souvenir, a gun skin (Covert for the top
//    MVP), 2 stickers / graffiti; pick 2 of 4 on the website), no rank up = 1 case or 1 skin below Covert, night = + 1
//    free case; then the end of the match is made longer and every drop is told to everybody: a chat line + CS2's own
//    end-of-match drop sound of its grade, one drop every ShowSeconds (no centre picture: CS2's end screen covers it)
//  - server rank: by wins (won = rank up, 3 lost in a row = rank up; after changing team himself 2 wins for one);
//    reaching rank 40 = the newest Service Medal of the catalog
//  - ucw_announce: the website's case openings, gifts, trades and sales as chat lines
using System.Globalization;
using CounterStrikeSharp.API;
using CounterStrikeSharp.API.Core;
using CounterStrikeSharp.API.Modules.Commands;
using CounterStrikeSharp.API.Modules.Cvars;
using CounterStrikeSharp.API.Modules.Timers;
using CounterStrikeSharp.API.Modules.Utils;
using Microsoft.Extensions.Logging;
using MlnClody.Debug;

namespace UCOLoader;

public sealed partial class UCOLoader
{
    private const int TeamT = 2, TeamCT = 3, RanksPerMedal = 40;

    private Pools _pools = new();

    private bool _matchEnded;
    private int? _restartDelayOrig;
    private readonly List<ShowRec> _show = new();

    /// <summary>one chat line + sound of the end-of-match show: an item (drop / medal), or a rank up Care Package
    /// (Why "care", Item = the best of its 4 items, Rank = the rank reached)</summary>
    private sealed record ShowRec(string Player, UItem? Item, string Why, int Rank, uint Account = 0);

    /// <summary>CS2 resource/csgo_english.txt SFUI_XP_RankName_1..40 (same list as the website's Xp.php)</summary>
    private static readonly string[] RankNames =
    [
        "", "Recruit", "Private", "Private", "Private", "Corporal", "Corporal", "Corporal", "Corporal",
        "Sergeant", "Sergeant", "Sergeant", "Sergeant", "Master Sergeant", "Master Sergeant", "Master Sergeant", "Master Sergeant",
        "Sergeant Major", "Sergeant Major", "Sergeant Major", "Sergeant Major", "Lieutenant", "Lieutenant", "Lieutenant", "Lieutenant",
        "Captain", "Captain", "Captain", "Captain", "Major", "Major", "Major", "Major", "Colonel", "Colonel", "Colonel",
        "Brigadier General", "Major General", "Lieutenant General", "General", "Global General",
    ];

    // announcements
    // look-back (ids below the newest seen one, for rows that committed late) + new rows per poll: the page is both, so
    // a full look-back can never fill it. With a page of the look-back's size, 64+ ids in a row would bring back only
    // rows seen before: _annMax would never move and new rows (trade offers, Discord lines ...) would never be read
    private const int AnnLookBack = 64, AnnPage = 64;
    private long _annMax = -1;          // -1 = start point not read yet
    private bool _annBusy;
    private double _nextAnn;
    private readonly HashSet<long> _annSeen = new();

    /// <summary>one item of a match end; Web = it waits in his drop window on the website (uc_care), not given
    /// here</summary>
    private sealed record DropRec(PlayerState St, string Name, UItem Item, string Source, bool Web = false);

    // ------------------------------------------------------------------ money

    /// <summary>money is exact cents in the database (DECIMAL(14,2), website schema 23), rounded like MariaDB
    /// does</summary>
    private static double Cents(double v) => Math.Round(v, 2, MidpointRounding.AwayFromZero);

    /// <summary>the shown balance after + add: the same rule as UcoDb.AddMoney (at most MaxBalance, the rest is
    /// gone)</summary>
    private double AddTo(double balance, double add) =>
        Cents(add <= 0 ? balance + add : Math.Min(balance + add, Math.Max(balance, Config.MaxBalance)));

    /// <summary>money for a player: written relative (never read-modify-write), his shown balance moves at once</summary>
    internal void Credit(PlayerState st, string name, double amount, string reason)
    {
        amount = Cents(amount);
        if (_db == null || st.AccountId == 0 || amount == 0 || !double.IsFinite(amount))
            return;
        _db.Queue(MoneyJob(st.AccountId, name, amount, reason));
        st.Balance = AddTo(st.Balance, amount);
        Dbg.Line("st", "money", $"c={st.Slot} a={st.AccountId} d={amount.ToString("F4", CultureInfo.InvariantCulture)} why={reason}");
    }

    private QJob MoneyJob(uint acc, string name, double amount, string reason)
    {
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var job = _db!.NewWrite(acc, "money", amount)
            .Add("INSERT IGNORE INTO uc_players (account_id, name, balance, created, last_seen) VALUES (@a, @n, @b, @t, @t)",
                ("@a", acc), ("@n", Cut(name, 64)), ("@b", Config.StartBalance), ("@t", now))
            .Add($"UPDATE uc_players SET balance = {UcoDb.AddMoney}, last_seen = @t WHERE account_id = @a",
                ("@a", acc), ("@d", amount), ("@max", Config.MaxBalance), ("@t", now));
        if (Config.LogTransactions)
        {
            job.Add("INSERT INTO uc_log (account_id, amount, balance, reason, stamp) SELECT account_id, @d, balance, @r, @t FROM uc_players WHERE account_id = @a",
                ("@a", acc), ("@d", amount), ("@r", reason), ("@t", now));
        }
        return job;
    }

    /// <summary>TEST servers (server console / rcon only): uco_test_money &lt;account&gt; &lt;count&gt; &lt;amount&gt;
    /// = that many money writes for an account that need not be here (same write as kill money) - the "database stopped
    /// in the middle of a match" test</summary>
    private void OnTestMoneyCmd(CCSPlayerController? caller, CounterStrikeSharp.API.Modules.Commands.CommandInfo info)
    {
        if (caller != null || _db == null || info.ArgCount < 4 || !uint.TryParse(info.GetArg(1), out var acc) || acc == 0
            || !int.TryParse(info.GetArg(2), out var n) || n is < 1 or > 1000
            || !double.TryParse(info.GetArg(3), NumberStyles.Float, CultureInfo.InvariantCulture, out var amount) || !double.IsFinite(amount))
        {
            Server.PrintToConsole("[UCO] uco_test_money <account> <count 1-1000> <amount>");
            return;
        }
        for (var i = 0; i < n; i++)
            _db.Queue(MoneyJob(acc, "uco_test_money", Cents(amount), "test_money"));
        Server.PrintToConsole($"[UCO] test money: {n} writes queued for {acc}, waiting now {_db.Pending}");
        Dbg.Line("st", "test_money", $"a={acc} n={n} d={amount.ToString("F4", CultureInfo.InvariantCulture)} q={_db.Pending}");
    }

    private bool IsNight(DateTime now)
    {
        int s = Config.NightStart, e = Config.NightEnd, h = now.Hour;
        if (s == e)
            return false;
        return s < e ? h >= s && h < e : h >= s || h < e;
    }

    /// <summary>kill money multiplier: his rank (first of the list he has, RankBonus.cs) + night + activity goal, added
    /// up as BonusStack says, Discord on top</summary>
    private double Multiplier(CCSPlayerController p)
    {
        var parts = new List<double>();
        parts.Add(Math.Max(RankOf(p)?.X ?? 1.0, St(p) is { } me ? OwnX(me.AccountId) : 0));   // the better of his rank's bonus and his own (RankBonus.cs)
        if (Config.NightMultiplier > 0 && IsNight(DateTime.Now))
            parts.Add(Config.NightMultiplier);
        parts.Add(GoalMultiplier(p));            // activity goal "kill money x1.5 until midnight" (Activity.cs)
        // linked + on the server's Discord = + DiscordKillBonus on top of the total, never a bonus of its own in the sum:
        // x1.5 + 0.5 = x2
        var discord = Config.DiscordKillBonus > 0 && St(p) is { Discord: true } ? Config.DiscordKillBonus : 0.0;
        parts.RemoveAll(x => Math.Abs(x - 1.0) < 1e-9);
        if (parts.Count == 0)
            return 1.0 + discord;
        return discord + Config.BonusStack switch
        {
            0 => parts.Aggregate(1.0, (a, b) => a * b),
            1 => 1.0 + parts.Sum(x => x - 1.0),
            _ => parts.Sum(),
        };
    }

    private static List<CCSPlayerController> Playing() =>
        Utilities.GetPlayers().Where(p => p is { IsValid: true, IsHLTV: false } && p.TeamNum is TeamT or TeamCT).ToList();

    private int HumansPlaying() => Playing().Count(p => !p.IsBot);

    private HookResult OnDeath(EventPlayerDeath e, GameEventInfo info)
    {
        var victim = e.Userid;
        var killer = e.Attacker;
        if (victim is not { IsValid: true } || killer is not { IsValid: true } || killer == victim)
            return HookResult.Continue;
        var ffa = ConVar<bool>.Find("mp_teammates_are_enemies")?.Value ?? false;
        if (killer.TeamNum == victim.TeamNum && !ffa)
            return HookResult.Continue;
        if (St(killer) is { AccountId: > 0 } st)
        {
            st.Kills++;
            if (!_matchEnded)
                st.MatchXp += Config.XpKill;
            KillMoney(killer, victim, st);
            StatTrakKill(killer, victim, st, e.Weapon ?? "");
        }
        if (e.Assister is { IsValid: true } a && a != killer && St(a) is { AccountId: > 0 } ast && (a.TeamNum != victim.TeamNum || ffa))
        {
            ast.Assists++;
            if (!_matchEnded)
                ast.MatchXp += Config.XpAssist;
        }
        return HookResult.Continue;
    }

    private void KillMoney(CCSPlayerController killer, CCSPlayerController victim, PlayerState st)
    {
        if (Config.KillReward <= 0 && Config.KillRewardThreshold <= 0)
            return;
        double money;
        if (HumansPlaying() < Config.KillRewardThreshold)
        {
            money = Config.KillReward;
        }
        else
        {
            var ms = victim.ActionTrackingServices?.MatchStats;
            var k = ms?.Kills ?? 0;
            var d = Math.Max(ms?.Deaths ?? 1, 1);
            money = (double)k / d;
        }
        if (Config.KillRewardMax > 0)
            money = Math.Min(money, Config.KillRewardMax);
        if (money <= 0)
            return;
        var mult = Multiplier(killer);
        money = Math.Round(money * mult, 2);
        if (money <= 0)
            return;
        Credit(st, killer.PlayerName, money, "kill");
        var x = Math.Abs(mult - 1.0) > 1e-9 ? $" {ChatColors.Grey}(x{mult.ToString("0.##", CultureInfo.InvariantCulture)})" : "";
        killer.PrintToChat(Chat($"{ChatColors.Lime}+{Money(money)}{ChatColors.Default} for killing {victim.PlayerName}{x}"));
    }

    private HookResult OnRoundMvp(EventRoundMvp e, GameEventInfo info)
    {
        if (e.Userid is { IsValid: true } p && St(p) is { AccountId: > 0 } st && !_matchEnded)
        {
            st.Mvps++;
            st.MatchXp += Config.XpMvp;
        }
        return HookResult.Continue;
    }

    private HookResult OnRoundEndXp(EventRoundEnd e, GameEventInfo info)
    {
        if (_matchEnded || e.Winner is not (TeamT or TeamCT))
            return HookResult.Continue;
        foreach (var p in Playing())
        {
            if (p.TeamNum == e.Winner && St(p) is { AccountId: > 0 } st)
                st.MatchXp += Config.XpRoundWin;
        }
        return HookResult.Continue;
    }

    private static string Money(double v) => "$" + v.ToString("N2", CultureInfo.InvariantCulture);

    // ------------------------------------------------------------------ end of the match

    /// <summary>the end-of-match time must fit the drop show; set at every round start for the players there now, and
    /// again with the real count at the match end</summary>
    private void FitEndTime(int shows)
    {
        var cv = ConVar<int>.Find("mp_match_restart_delay");   // whole seconds in CS2 (default 25)
        if (cv == null)
            return;
        _restartDelayOrig ??= cv.Value;
        // base = the config's EndMatchSeconds, 0 = the server's own value; never shorter than the drop show needs
        var baseSec = Config.EndMatchSeconds > 0 ? Config.EndMatchSeconds : _restartDelayOrig.Value;
        var want = (int)Math.Ceiling(Math.Clamp(Math.Max(baseSec, shows > 0 ? Config.ShowStartSeconds + shows * Config.ShowSeconds + 3 : 0), 5f, 300f));
        if (cv.Value != want)
        {
            Server.ExecuteCommand("mp_match_restart_delay " + want.ToString(CultureInfo.InvariantCulture));
            Dbg.Line("dec", "end_time", $"shows={shows} delay={want}");
        }
    }

    private void RestoreEndTime()
    {
        if (_restartDelayOrig is { } v)
            Server.ExecuteCommand("mp_match_restart_delay " + v.ToString(CultureInfo.InvariantCulture));
    }

    private HookResult OnMatchEnd(EventCsWinPanelMatch e, GameEventInfo info)
    {
        if (_matchEnded)
            return HookResult.Continue;
        _matchEnded = true;
        _db?.CountMatch();   // + 1 with the next heartbeat (kept while the DB is away)
        _nextBeat = 0;
        var players = Playing().Select(p => (p, st: St(p))).Where(x => x.st is { AccountId: > 0 }).Select(x => (x.p, st: x.st!)).ToList();
        var drops = new List<DropRec>();
        var cares = new List<ShowRec>();
        var ranks = new Dictionary<PlayerState, List<int>>();   // the ranks each player reached in this match
        if (Config.XpEnabled && _db is { HasXp: true })
            MatchXp(players, drops, ranks);
        MatchDrops(players, drops, cares, ranks);
        MatchGifts(players);
        foreach (var d in drops.Where(d => !d.Web))
        {
            if (d.Source == "medal")
                GiveMedal(d.St.AccountId, d.Name);
            else
                GiveItem(d.St, d.Name, d.Item, d.Source);
        }
        Dbg.Line("dec", "match_end", $"players={players.Count} drops={drops.Count} care={cares.Count}");
        _show.Clear();
        // a medal's line waits for the level the database gave him (GiveMedal)
        _show.AddRange(drops.Select(d => new ShowRec(d.Name, d.Source == "medal" ? null : d.Item, d.Web ? (d.Source == "unique" ? "web_unique" : "web") : d.Source, 0, d.St.AccountId)));
        _show.AddRange(cares);
        if (_testShowNext)
        {
            _testShowNext = false;
            _show.AddRange(TestShow());
        }
        FitEndTime(_show.Count);
        RunShow(Config.ShowStartSeconds);
        return HookResult.Continue;
    }

    /// <summary>the show: one line + sound every ShowSeconds</summary>
    private void RunShow(float t)
    {
        for (var i = 0; i < _show.Count; i++)
        {
            var n = i;
            AddTimer(Math.Max(0.1f, t), () => ShowDrop(n), TimerFlags.STOP_ON_MAPCHANGE);
            t += Config.ShowSeconds;
        }
    }

    /// <summary>a rank up = a Care Package of 4, he picks 2 on the website: 1 random weapon case (MapBoxSteps: 10
    /// players = 1 random player gets this map's collection box or souvenir package instead, 20 = 2, 30 = 3; for a
    /// Match Drop it replaces the item), 1 random gun skin (only Covert for the player with the most MVPs, never Covert
    /// for the others; souvenir / collection skins come as plain skins), 2 random stickers / graffiti. No rank up
    /// (lost, draw ...) = 1 case or 1 skin, never Covert; night = everybody 1 free random case on top. One item never
    /// twice for the same player in one match end. Fewer than FullDropsMinPlayers humans: every player only 1 random
    /// case in his drop window.</summary>
    private void MatchDrops(List<(CCSPlayerController p, PlayerState st)> players, List<DropRec> drops, List<ShowRec> cares,
        Dictionary<PlayerState, List<int>> ranks)
    {
        var humans = players.Count(x => !x.p.IsBot);
        var box = _pools.ForMap(Server.MapName);
        // MapBoxSteps: that many random players get the map's box (none on a map without one)
        var lucky = box == null ? [] : players.OrderBy(_ => _rng.Next()).Take(MapBoxCount(humans)).Select(x => x.st).ToHashSet();
        // the Covert skin goes to the one player with the most MVPs (then kills) of the match
        var mvp = players.Where(x => x.p.MVPs > 0).OrderByDescending(x => x.p.MVPs).ThenByDescending(x => x.st.Kills)
            .Select(x => x.st).FirstOrDefault();
        var night = Config.DropsEnabled && Config.NightCase && IsNight(DateTime.Now);
        // fewer humans on T / CT than FullDropsMinPlayers = every player only 1 random weapon case (his drop window),
        // no Care Package, no map box; the rank itself still counts (MatchXp)
        var full = humans >= Config.FullDropsMinPlayers;
        if (!full)
            lucky.Clear();
        Dbg.Line("dec", "drops", $"humans={humans} full={DbgLog.B(full)} map={DbgLog.Q(Server.MapName)} map_box={DbgLog.B(box != null)} lucky={DbgLog.Q(string.Join(",", lucky.Select(s => s.Slot)))} mvp={mvp?.Slot ?? -1} night={DbgLog.B(night)}");
        foreach (var (p, st) in players)
        {
            var reached = full && Config.RankUpDrop && ranks.TryGetValue(st, out var r) ? r : [];
            for (var u = 0; u < reached.Count; u++)
            {
                var offer = new List<DropRec>();
                void Add(UItem? it)
                {
                    if (it != null)
                        offer.Add(new DropRec(st, p.PlayerName, it, "rank"));
                }
                Add((u == 0 && lucky.Contains(st) ? PickMapBox(box, st, [.. drops, .. offer]) : null) ?? Pick(_pools.Cases, st, [.. drops, .. offer]));
                Add(st == mvp && u == 0
                    ? Pick(_pools.CovertSkins, st, [.. drops, .. offer]) ?? Pick(_pools.CommonSkins, st, [.. drops, .. offer])
                    : Pick(_pools.CommonSkins, st, [.. drops, .. offer]));
                Add(PickSmall(st, [.. drops, .. offer]));
                Add(PickSmall(st, [.. drops, .. offer]));
                if (offer.Count == 0)
                    continue;
                if (_db is { HasCare: true })
                {
                    CarePackage(st, reached[u], offer, Config.CarePackagePicks);
                    cares.Add(new ShowRec(p.PlayerName, offer.Select(o => o.Item).MaxBy(Grade), "care", reached[u], st.AccountId));
                }
                else
                {
                    drops.AddRange(offer);   // website without uc_care: the 4 items at once
                }
            }
            var luckyDrop = reached.Count == 0 && lucky.Contains(st);
            if (reached.Count == 0 && Config.DropsEnabled && (luckyDrop || _rng.Next(100) < Config.DropChance))
            {
                // no rank up: 1 item that waits in his drop window on the website (uc_care, rank 0, take 1 of 1); a
                // lucky one = the map box
                var it = !full ? Pick(_pools.Cases, st, drops)   // under FullDropsMinPlayers: only a random case
                    : (luckyDrop ? PickMapBox(box, st, drops) : null) ?? (_rng.Next(100) < Config.DropCaseChance
                    ? Pick(_pools.Cases, st, drops) ?? Pick(_pools.CommonSkins, st, drops)
                    : Pick(_pools.CommonSkins, st, drops) ?? Pick(_pools.Cases, st, drops));
                if (it != null)
                {
                    var web = _db is { HasCare: true };
                    var d = new DropRec(st, p.PlayerName, it, "match", web);
                    if (web)
                        CarePackage(st, 0, [d], 1);
                    drops.Add(d);
                }
            }
            if (night && Pick(_pools.Cases, st, drops) is { } nc)
                drops.Add(new DropRec(st, p.PlayerName, nc, "night"));   // at night everybody gets a free random case
        }
        // UNIQUE MAP DROPS on top: UniqueDropSteps says how many for this many players on T / CT (empty = uco_rules.tsv
        // unique_drops, the website's list), each to a DIFFERENT random player, a random item no case has; never on the
        // premier maps (no_unique_maps). It waits in its own, already marked slot of his drop window (uc_care_unique) and
        // comes with the Claim; a website without that table = given at once
        if (!Config.DropsEnabled)
            return;
        var uniq = _pools.UniqueCount(Server.MapName, players.Count, Config.UniqueDropSteps);
        Dbg.Line("dec", "unique", $"map={DbgLog.Q(Server.MapName)} players={players.Count} drops={uniq}");
        foreach (var (p, st) in players.OrderBy(_ => _rng.Next()).Take(uniq))
        {
            if (Pick(_pools.UniquePool, st, drops) is not { } ui)
                continue;
            var web = _db is { HasUnique: true };
            if (web)
                UniqueSlot(st, p.PlayerName, ui);
            drops.Add(new DropRec(st, p.PlayerName, ui, "unique", web));
        }
    }

    /// <summary>a unique map drop into his drop window's unique slot (uc_care_unique, wear + pattern rolled now, like a
    /// drop) + the ucw_announce "drop" row (website feed / Discord "Unique map drop": everybody sees it now, uid 0 = the
    /// inventory row comes with his Claim), one transaction</summary>
    private void UniqueSlot(PlayerState st, string name, UItem it)
    {
        if (_db == null || st.AccountId == 0)
            return;
        var (wear, seed) = RollWear(it);
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        _db.Queue(_db.NewWrite(st.AccountId, "unique")
            .Add("INSERT INTO uc_care_unique (account_id, type, item_key, wear, seed, created) VALUES (@a, @ty, @k, @w, @s, @t)",
                ("@a", st.AccountId), ("@ty", it.Type), ("@k", it.Key), ("@w", wear), ("@s", seed), ("@t", now))
            .Add("INSERT INTO ucw_announce (stamp, server, account_id, kind, player, type, item_key, wear, stattrak, souvenir, value, source, uid) " +
                 "VALUES (@t, @srv, @a, 'drop', @n, @ty, @k, @w, -1, 0, @v, 'unique', 0)",
                ("@t", now), ("@srv", Config.ServerId), ("@a", st.AccountId), ("@n", Cut(name, 64)), ("@ty", it.Type), ("@k", it.Key),
                ("@w", wear), ("@v", it.Price)));
        Dbg.Line("dec", "unique_slot", $"c={st.Slot} a={st.AccountId} item={it.Ref} wear={wear:0.000000} seed={seed}");
    }

    /// <summary>an admin's gift "on his next drop" (uc_care_gift) becomes ready at this match end for every player here;
    /// the website then shows it in its own slot of his drop window. UPDATE only (relative: rows the website wrote,
    /// ready 0 -> now), one per player, nothing to do when he has none.</summary>
    private void MatchGifts(List<(CCSPlayerController p, PlayerState st)> players)
    {
        if (_db is not { HasGift: true })
            return;
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        foreach (var (_, st) in players)
        {
            _db.Queue(_db.NewWrite(st.AccountId, "gift")
                .Add("UPDATE uc_care_gift SET ready = @t WHERE account_id = @a AND ready = 0 AND claimed = 0",
                    ("@a", st.AccountId), ("@t", now)));
        }
        Dbg.Line("dec", "gifts", $"players={players.Count}");
    }

    /// <summary>how many players get the map's box with this many humans on T / CT (MapBoxSteps "10:1 20:2
    /// 30:3")</summary>
    private int MapBoxCount(int humans)
    {
        var n = 0;
        foreach (var kv in Config.MapBoxSteps.Split(' ', StringSplitOptions.RemoveEmptyEntries))
        {
            var x = kv.Split(':');
            if (x.Length == 2 && int.TryParse(x[0], NumberStyles.Integer, CultureInfo.InvariantCulture, out var pl) &&
                int.TryParse(x[1], NumberStyles.Integer, CultureInfo.InvariantCulture, out var c) && humans >= pl && pl > 0)
                n = Math.Max(n, Math.Clamp(c, 0, 64));
        }
        return n;
    }

    /// <summary>this map's box: both kinds = 50/50 a collection box or a souvenir package, one kind = that one</summary>
    private UItem? PickMapBox(Pools.MapBox? box, PlayerState st, List<DropRec> already)
    {
        if (box == null)
            return null;
        var first = box.Collections.Count > 0 && (box.Souvenirs.Count == 0 || _rng.Next(2) == 0) ? box.Collections : box.Souvenirs;
        return Pick(first, st, already) ?? Pick(first == box.Collections ? box.Souvenirs : box.Collections, st, already);
    }

    /// <summary>one small item of a Care Package: a sticker or a graffiti, 50/50</summary>
    private UItem? PickSmall(PlayerState st, List<DropRec> already)
    {
        var first = _rng.Next(2) == 0 ? _pools.Stickers : _pools.Graffiti;
        return Pick(first, st, already) ?? Pick(first == _pools.Stickers ? _pools.Graffiti : _pools.Stickers, st, already);
    }

    /// <summary>server rank of the match; every rank reached goes into <paramref name="ranks"/> (MatchDrops makes its
    /// Care Package), rank 40 = the newest Service Medal (Pools.RankMedal). RankByWins: uc_xp.xp = LossesPerRank points
    /// per rank; a win fills the current rank (= rank up, the lost-in-a-row count starts again), a loss = 1 point
    /// (LossesPerRank losses in a row = rank up), a draw = 0.</summary>
    private void MatchXp(List<(CCSPlayerController p, PlayerState st)> players, List<DropRec> drops, Dictionary<PlayerState, List<int>> ranks)
    {
        var year = DateTime.Now.Year;
        var byWins = Config.RankByWins;
        var losses = Math.Clamp(Config.LossesPerRank, 1, 12);
        var switchedWins = Math.Clamp(Config.WinsPerRankAfterTeamChange, 1, 12);
        // points per rank = a number both counts divide (3 losses, 2 wins after a team change -> 6: a loss 2, such a
        // win 3)
        var per = byWins ? Lcm(losses, switchedWins) : Math.Max(100, Config.XpPerRank);
        // by wins: the team with more points at the end (any mode with team scores), 0 = draw / no team result;
        // XP points: the team that won the last round = the match on a normal end
        var winner = byWins ? MatchWinner() : GameRules()?.RoundWinStatus ?? 0;
        Dbg.Line("dec", "match_result", $"by_wins={DbgLog.B(byWins)} winner={winner} per={per}");
        foreach (var (p, st) in players)
        {
            if (!st.Loaded)
                continue;   // his XP is unknown: no rank math on a guess (the kills still paid money)
            var old = st.XpYear == year ? st.Xp : 0u;
            int gain;
            if (byWins)
            {
                st.MatchXp = 0;
                if (winner is not (TeamT or TeamCT) || p.TeamNum is not (TeamT or TeamCT))
                    continue;   // draw, no team result or not in a team: nothing changes
                gain = p.TeamNum != winner ? per / losses
                    : st.TeamSwitched ? per / switchedWins   // changed team himself: half a rank
                    : per - (int)(old % (uint)per);         // a clean win fills the rank = rank up
            }
            else
            {
                gain = Math.Max(0, st.MatchXp + (p.TeamNum == winner ? Config.XpMatchWin : 0));
                st.MatchXp = 0;
            }
            if (gain <= 0)
                continue;
            var now = old + (uint)gain;
            _db!.Queue(_db.NewWrite(st.AccountId, "xp").Add(
                "INSERT INTO uc_xp (account_id, year, xp, changed) VALUES (@a, @y, @d, @t) " +
                "ON DUPLICATE KEY UPDATE xp = CASE WHEN year = @y THEN xp + @d ELSE @d END, year = @y, changed = @t",
                ("@a", st.AccountId), ("@y", year), ("@d", gain), ("@t", DateTimeOffset.UtcNow.ToUnixTimeSeconds())));
            st.Xp = now;
            st.XpYear = year;
            var ups = (int)(now / per - old / per);
            Dbg.Line("dec", "xp", $"c={st.Slot} a={st.AccountId} gain={gain} xp={old}->{now} rank={RankOf(now, per)} ups={ups}");
            if (ups <= 0)
                continue;
            var rankNow = RankOf(now, per);
            var why = !byWins ? $"+{gain} XP" : p.TeamNum != winner ? $"{losses} lost in a row" : st.TeamSwitched ? $"{switchedWins} won after a team change" : "match won";
            p.PrintToChat(Chat($"{ChatColors.Gold}RANK UP!{ChatColors.Default} {RankNames[rankNow]} Rank {rankNow} ({why})"));
            PlaySound(p, RankUpSound);
            var got = new List<int>();
            for (var u = ups - 1; u >= 0; u--)
                got.Add(RankOf(now - (uint)(u * per), per));   // every rank reached, oldest first
            ranks[st] = got;
            // rank 40 reached (each time) = the NEWEST Service Medal in the catalog; GiveMedal decides the level by the
            // medal he owns then
            var cyclesOld = (old + (uint)per) / ((uint)per * RanksPerMedal);
            var cyclesNow = (now + (uint)per) / ((uint)per * RanksPerMedal);
            for (var c = cyclesOld + 1; c <= cyclesNow; c++)
            {
                if (_pools.RankMedal.Count == 0)
                    break;
                Dbg.Line("dec", "medal", $"c={st.Slot} a={st.AccountId} year={_pools.RankMedalYear} rank40={c}");
                drops.Add(new DropRec(st, p.PlayerName, _pools.RankMedal.First().Value, "medal"));
            }
        }
    }

    private static int RankOf(uint xp, int per) => (int)(xp / (uint)per % RanksPerMedal) + 1;

    private static int Lcm(int a, int b)
    {
        int x = a, y = b;
        while (y != 0)
            (x, y) = (y, x % y);
        return a / x * b;
    }

    /// <summary>T 2 / CT 3 = the team with more points at the match end, 0 = draw or no team scores</summary>
    private static int MatchWinner()
    {
        int t = -1, ct = -1;
        foreach (var tm in Utilities.FindAllEntitiesByDesignerName<CCSTeam>("cs_team_manager"))
        {
            if (tm.TeamNum == TeamT)
                t = tm.Score;
            else if (tm.TeamNum == TeamCT)
                ct = tm.Score;
        }
        return t < 0 || ct < 0 || t == ct ? 0 : t > ct ? TeamT : TeamCT;
    }

    /// <summary>a drop window on the website: uc_care row with the offered items (wear + pattern rolled now, like a
    /// drop); the player picks <paramref name="picks"/> of them there, which gives them. Rank up = the Care Package
    /// (rank, 4 items, pick 2), no rank up = rank 0, 1 item, take it</summary>
    private void CarePackage(PlayerState st, int rank, List<DropRec> offer, int picks)
    {
        if (_db == null || st.AccountId == 0)
            return;
        var items = offer.Select(d =>
        {
            var (w, s) = RollWear(d.Item);
            return new Dictionary<string, object> { ["r"] = $"{d.Item.Type}:{d.Item.Key}", ["w"] = w, ["s"] = s };
        }).ToList();
        var json = System.Text.Json.JsonSerializer.Serialize(items);
        _db.Queue(_db.NewWrite(st.AccountId, "care")
            .Add("INSERT INTO uc_care (account_id, rank_at, offer, picks, created) VALUES (@a, @r, @o, @k, @t)",
                ("@a", st.AccountId), ("@r", rank), ("@o", json), ("@k", Math.Clamp(picks, 1, offer.Count)),
                ("@t", DateTimeOffset.UtcNow.ToUnixTimeSeconds())));
        Dbg.Line("dec", "care", $"c={st.Slot} a={st.AccountId} rank={rank} offer={DbgLog.Q(string.Join(",", offer.Select(d => d.Item.Ref)))}");
    }

    /// <summary>like a real case opening: a grade by its odds, a float inside the grade, mapped into the skin's own
    /// range</summary>
    private (float wear, int seed) RollWear(UItem it)
    {
        if (!it.HasWear)
            return (0, 0);
        var roll = _rng.NextDouble();
        var (lo, hi) = roll < 0.03 ? (0.0, 0.07) : roll < 0.27 ? (0.07, 0.15) : roll < 0.60 ? (0.15, 0.38) : roll < 0.84 ? (0.38, 0.45) : (0.45, 1.0);
        var f = lo + (hi - lo) * _rng.NextDouble();
        return ((float)Math.Round(it.WearMin + (it.WearMax - it.WearMin) * f, 6), _rng.Next(0, 1001));
    }

    private UItem? Pick(List<UItem> pool, PlayerState st, List<DropRec> already)
    {
        if (pool.Count == 0)
            return null;
        for (var i = 0; i < 32; i++)
        {
            var it = pool[_rng.Next(pool.Count)];
            if (!already.Any(d => d.St == st && d.Item == it))
                return it;
        }
        return pool.FirstOrDefault(it => !already.Any(d => d.St == st && d.Item == it));
    }

    /// <summary>a new item for him: uc_items row + the ucw_announce "drop" row (website feed / Discord), one
    /// transaction</summary>
    private void GiveItem(PlayerState st, string name, UItem it, string source)
    {
        if (_db == null || st.AccountId == 0)
            return;
        var (wear, seed) = RollWear(it);
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        _db.Queue(_db.NewWrite(st.AccountId, "item")
            .Add("INSERT INTO uc_items (account_id, type, item_key, wear, seed, stattrak, nametag, stickers, slot, locked, tagfixed, souvenir, charm, acquired) " +
                 "VALUES (@a, @ty, @k, @w, @s, -1, '', '', '', 0, 0, 0, '', @t)",
                ("@a", st.AccountId), ("@ty", it.Type), ("@k", it.Key), ("@w", wear), ("@s", seed), ("@t", now))
            .Add("INSERT INTO ucw_announce (stamp, server, account_id, kind, player, type, item_key, wear, stattrak, souvenir, value, source, uid) " +
                 "VALUES (@t, @srv, @a, 'drop', @n, @ty, @k, @w, -1, 0, @v, @src, LAST_INSERT_ID())",
                ("@t", now), ("@srv", Config.ServerId), ("@a", st.AccountId), ("@n", Cut(name, 64)), ("@ty", it.Type), ("@k", it.Key),
                ("@w", wear), ("@v", it.Price), ("@src", source)));
        Dbg.Line("dec", "drop", $"c={st.Slot} a={st.AccountId} item={it.Ref} src={source} wear={wear:0.000000} seed={seed}");
    }

    /// <summary>rank 40 = the newest Service Medal. The best medal of that year he OWNS now (own or bought, also in a
    /// Storage Unit) becomes the next level - the same item, so it stays on him -; none (sold, traded), or only red
    /// ones (the last level) = a new Level 1. One on the market or in a trade offer is not touched (its buyer sees that
    /// level). Decided in the database in one journaled write (a sale on the website a second before counts, nothing is
    /// lost while the database is away); "acquired" = this moment marks the row for the statements after it.</summary>
    private void GiveMedal(uint acc, string name)
    {
        if (_db == null || acc == 0 || _pools.RankMedal.Count == 0)
            return;
        var levels = _pools.RankMedal.Values.ToList();   // by level
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var n = levels.Count;
        var args = new List<(string, object)> { ("@a", acc), ("@t", now), ("@ty", levels[0].Type) };
        for (var i = 0; i < n; i++)
            args.Add(("@k" + i, levels[i].Key));
        var all = string.Join(", ", Enumerable.Range(0, n).Select(i => "@k" + i));
        var job = _db.NewWrite(acc, "medal");
        if (n > 1)
        {
            job.Add("UPDATE uc_items SET item_key = CASE item_key " +
                    string.Join(" ", Enumerable.Range(0, n - 1).Select(i => $"WHEN @k{i} THEN @k{i + 1}")) + " ELSE item_key END, acquired = @t " +
                    $"WHERE account_id = @a AND type = @ty AND item_key IN ({string.Join(", ", Enumerable.Range(0, n - 1).Select(i => "@k" + i))}) AND locked IN (0, 3) " +
                    "ORDER BY CASE item_key " + string.Join(" ", Enumerable.Range(0, n - 1).Select(i => $"WHEN @k{i} THEN {i}")) + " ELSE -1 END DESC, locked, uid LIMIT 1", [.. args]);
        }
        job.Add("INSERT INTO uc_items (account_id, type, item_key, wear, seed, stattrak, nametag, stickers, slot, locked, tagfixed, souvenir, charm, acquired) " +
                "SELECT @a, @ty, @k0, 0, 0, -1, '', '', '', 0, 0, 0, '', @t FROM DUAL WHERE NOT EXISTS " +
                $"(SELECT 1 FROM uc_items i WHERE i.account_id = @a AND i.type = @ty AND i.item_key IN ({all}) AND i.acquired = @t AND i.locked IN (0, 3))", [.. args])
           .Add("INSERT INTO ucw_announce (stamp, server, account_id, kind, player, type, item_key, wear, stattrak, souvenir, value, source, uid) " +
                "SELECT @t, @srv, @a, 'drop', @n, i.type, i.item_key, 0, -1, 0, @v, 'medal', i.uid FROM uc_items i " +
                $"WHERE i.account_id = @a AND i.type = @ty AND i.item_key IN ({all}) AND i.acquired = @t AND i.locked IN (0, 3) ORDER BY i.uid DESC LIMIT 1",
                [.. args, ("@srv", Config.ServerId), ("@n", Cut(name, 64)), ("@v", levels[0].Price)])
           // the medal on him changes its colour: read his items again
           .Add("INSERT INTO ucw_sync (account_id, rev) VALUES (@a, 1) ON DUPLICATE KEY UPDATE rev = rev + 1", ("@a", acc));
        _db.Queue(job);
        _db.QueueMedalRead(acc, now, key =>
        {
            var level = levels.FindIndex(x => x.Key == key);
            Dbg.Line("dec", "medal_level", $"a={acc} item={key ?? "?"} level={level + 1}");
            var at = _show.FindIndex(s => s.Why == "medal" && s.Account == acc && s.Item == null);
            if (level >= 0 && at >= 0)
                _show[at] = _show[at] with { Item = levels[level] };
        });
    }

    private void OnTestMedalCmd(CCSPlayerController? caller, CommandInfo info)
    {
        if (caller != null || !uint.TryParse(info.GetArg(1), out var acc) || acc == 0)
            return;
        GiveMedal(acc, "Test");
        Server.PrintToConsole($"[UCO] test medal for {acc}: as if he reached rank 40 now");
    }

    /// <summary>one drop for everybody: a chat line + CS2's own end-of-match drop sound of its grade (no centre picture:
    /// CS2's end screen covers it)</summary>
    private void ShowDrop(int i)
    {
        if (i < 0 || i >= _show.Count)
            return;
        var (player, item, why, rank, account) = _show[i];
        if (item == null)
            return;
        var grade = Grade(item);
        var name = $"{RarityChat(item)}{item.Name}{ChatColors.Default}";
        string line;
        if (why == "care")
        {
            rank = Math.Clamp(rank, 1, RanksPerMedal);
            line = $"{player} ranked up: {ChatColors.Gold}{RankNames[rank]} Rank {rank}{ChatColors.Default} - Care Package with {name} on the website";
        }
        else
        {
            line = $"{player} got {name}" + (why.StartsWith("web", StringComparison.Ordinal) ? " (take it on the website)" : "");
        }
        var seen = ItemLineAll(Chat(line), account);
        var heard = SoundAll(DropSounds[grade]);
        Dbg.Line("fx", "show", $"n={i} item={item.Ref} why={why} grade={grade} sound={DropSounds[grade]} seen={seen} heard={heard}");
    }

    /// <summary>CS2 soundevents/game_sounds_ui (item_drop1_common .. item_drop6_ancient; the same volume at any
    /// distance, so the end screen's camera does not matter); index = grade 1..6</summary>
    private static readonly string[] DropSounds =
    [
        "EndMatch.ItemRevealRarityCommon", "EndMatch.ItemRevealRarityCommon", "EndMatch.ItemRevealRarityUncommon", "EndMatch.ItemRevealRarityRare",
        "EndMatch.ItemRevealRarityMythical", "EndMatch.ItemRevealRarityLegendary", "EndMatch.ItemRevealRarityAncient",
    ];

    private const string RankUpSound = "UI.XP.LevelUp";

    /// <summary>1 (cases, grey) .. 6 (red and everything above it: knives, gloves, contraband)</summary>
    private static int Grade(UItem it) => it.Special ? 6 : Math.Clamp(it.Rarity, 1, 6);

    /// <summary>an item sound only this player hears (from his own pawn: his client always knows that entity); nothing
    /// when he turned them off with !ucosound</summary>
    private bool PlaySound(CCSPlayerController p, string sound)
    {
        if (St(p) is { SoundOff: true })
            return false;
        CBaseEntity? from = p.Pawn.Value is { IsValid: true } pawn ? pawn : p;
        return from.EmitSound(sound, new RecipientFilter(p)) != 0;
    }

    /// <summary>a red item, a knife or gloves opened on the website: everybody hears it, nothing for a lower
    /// item</summary>
    private void RedSound() => Dbg.Line("fx", "red_sound", $"heard={SoundAll(DropSounds[6])}");

    private int SoundAll(string sound)
    {
        var heard = 0;
        foreach (var p in Utilities.GetPlayers())
        {
            if (p is { IsValid: true, IsBot: false, IsHLTV: false } && PlaySound(p, sound))
                heard++;
        }
        return heard;
    }

    // ------------------------------------------------------------------ test: the drop lines + sounds, nothing given

    private bool _testShowNext;

    /// <summary>6 sample lines, grade 1 .. 6 (a case ... AWP | Dragon Lore); only chat + sound, nobody gets
    /// anything</summary>
    private List<ShowRec> TestShow()
    {
        var list = new List<ShowRec>();
        for (var g = 1; g <= 6; g++)
        {
            var it = g == 6 ? _pools.CovertSkins.FirstOrDefault(x => x.Name.Contains("Dragon Lore", StringComparison.Ordinal)) ?? _pools.CovertSkins.FirstOrDefault()
                : g == 1 ? _pools.Cases.FirstOrDefault() : _pools.CommonSkins.FirstOrDefault(x => Grade(x) == g);
            if (it != null)
                list.Add(new ShowRec("TEST", it, "test", 0));
        }
        return list;
    }

    private void OnTestDropsCmd(CCSPlayerController? caller, CommandInfo info)
    {
        if (caller != null)
            return;   // server console / rcon only
        if (info.ArgCount > 1 && info.GetArg(1) == "end")
        {
            _testShowNext = true;
            info.ReplyToCommand("UCO: 6 test drop lines come with the next match end (nobody gets anything)");
            return;
        }
        if (info.ArgCount > 1 && info.GetArg(1) == "open")
        {
            // an opening of the website as the chat line shows it: a purple skin (no sound), then a Dragon Lore (sound)
            var t = TestShow();
            foreach (var it in new[] { t.Find(x => Grade(x.Item!) == 4)?.Item, t.Find(x => Grade(x.Item!) == 6)?.Item }.OfType<UItem>())
                AnnounceLine(new AnnounceRow(0, 0, "", uint.MaxValue, "open", "TEST", it.Type, it.Key, -1, 0, "a test case", 0, 0));
            info.ReplyToCommand("UCO: 2 test opening lines now (nobody gets anything)");
            return;
        }
        if (_matchEnded)
        {
            info.ReplyToCommand("UCO: the match is over, wait for the next one");
            return;
        }
        _show.Clear();
        _show.AddRange(TestShow());
        RunShow(0.1f);
        info.ReplyToCommand($"UCO: {_show.Count} test drop lines now (nobody gets anything)");
    }

    private static char RarityChat(UItem it) => it.Special ? ChatColors.Gold : it.Rarity switch
    {
        1 => ChatColors.Silver, 2 => ChatColors.LightBlue, 3 => ChatColors.Blue, 4 => ChatColors.Purple, 5 => ChatColors.Magenta,
        6 => ChatColors.Red, 7 => ChatColors.Gold, _ => ChatColors.Default,
    };

    private static string Cut(string s, int n) => s.Length <= n ? s : s[..n];

    // ------------------------------------------------------------------ website chat lines (ucw_announce)

    private void AnnounceTick(double now)
    {
        if (_db is not { Ready: true } || _annBusy || now < _nextAnn)
            return;
        _nextAnn = now + 2;
        _annBusy = true;
        if (_annMax < 0)
        {
            _db.AnnounceStart(b =>
            {
                _annBusy = false;
                if (b != null)
                    _annMax = b.Value;
            });
            return;
        }
        // a little back from the newest seen id: a row whose transaction committed late (lower id) is still found.
        // The look-back holds at most AnnLookBack rows (ids are unique), so every page brings up to AnnPage new ones
        _db.AnnounceAfter(Math.Max(0, _annMax - AnnLookBack), AnnLookBack + AnnPage, rows =>
        {
            _annBusy = false;
            if (rows == null)
                return;
            var before = _annMax;
            OnAnnounce(rows);
            // a full page that moved on = more may wait (a burst): the next page at once, not in 2 s
            // (a case still opening stops the page without moving on = the normal 2 s)
            if (rows.Count >= AnnLookBack + AnnPage && _annMax > before)
                _nextAnn = 0;
        });
    }

    private void OnAnnounce(List<AnnounceRow> rows)
    {
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var opens = new List<AnnounceRow>();
        foreach (var r in rows)
        {
            if (_annSeen.Contains(r.Id))
                continue;
            if (r.Stamp > now && r.Stamp <= now + 30)
                break;   // a case still opening on the website: it and every later row wait (order kept)
            _annSeen.Add(r.Id);
            _annMax = Math.Max(_annMax, r.Id);
            if (r.Stamp < now - 120 || (r.Server.Length > 0 && r.Server != Config.ServerId && r.Kind != "tradeinv" && r.Kind != "sold" && r.Kind != "tradedone" && r.Kind != "gift"))
                continue;
            if (r.Kind is "open" or "tradeup")
                opens.Add(r);
            else
                AnnounceLine(r);
        }
        // one line per opening (several cases at once = the best item)
        foreach (var g in opens.GroupBy(r => (r.Account, r.Source, r.Stamp)))
        {
            var best = g.OrderByDescending(r => _pools.Get(r.Type, r.Key) is { Special: true } ? 100 : _pools.Get(r.Type, r.Key)?.Rarity ?? 0)
                .ThenByDescending(r => r.Value).First();
            AnnounceLine(best);
        }
        _annSeen.RemoveWhere(id => id < _annMax - 256);
    }

    private void AnnounceLine(AnnounceRow r)
    {
        var it = _pools.Get(r.Type, r.Key);
        var itemName = (it != null ? RarityChat(it) + it.Name : r.Key) + (r.Souvenir > 0 ? " (Souvenir)" : "");
        var who = Utilities.GetPlayers().FirstOrDefault(p => p is { IsValid: true, IsBot: false } && St(p) is { } s && s.AccountId == r.Account);
        var name = who?.PlayerName ?? r.Player;
        switch (r.Kind)
        {
            case "open":
            case "tradeup":
            {
                var shout = it is { Special: true } || (it?.Rarity ?? 0) >= Config.AnnounceRarity;
                var from = r.Kind == "tradeup" ? "a Trade Up Contract" : r.Source;
                var line = Chat($"{ChatColors.Lime}{name}{ChatColors.Default} unboxed {itemName}{ChatColors.Default} from {from}");
                if (shout)
                    ItemLineAll(line);
                else if (who != null && WantsItemLine(who))
                    who.PrintToChat(line);
                if (shout && it != null && Grade(it) == 6)
                    RedSound();
                break;
            }
            case "gift":
                if (who != null && WantsItemLine(who))
                    who.PrintToChat(Chat($"[Gift] {r.Source} sent you {itemName}"));
                if (who != null && it != null && Grade(it) == 6)
                    PlaySound(who, DropSounds[6]);
                break;
            case "giftsent":
                ItemLineAll(Chat($"{ChatColors.Lime}{name}{ChatColors.Default} sent a gift: {r.Source}"));
                break;
            case "tradeinv":   // a trade offer: chat + centre picture, !yes / !no (TradeAsk.cs)
                if (who != null)
                    TradeAsk(who, r);
                break;
            case "sold":
                who?.PrintToChat(Chat($"Your {itemName}{ChatColors.Default} was sold on the market for {ChatColors.Lime}{Money(r.Value)}"));
                break;
            case "tradedone":
                who?.PrintToChat(Chat($"Your trade with {r.Player} is done: {r.Source}"));
                break;
            case "dclinked" or "dcrefused" or "dcin" or "dcout" or "dcinvited" or "dcnote":
                DiscordLine(who, r);   // the website's Discord bot (DiscordLink.cs)
                break;
        }
        Dbg.Line("in", "announce", $"id={r.Id} kind={r.Kind} a={r.Account}");
    }

    private string Host() => Config.WebsiteUrl.Replace("https://", "").Replace("http://", "");

    // ------------------------------------------------------------------ the game's settings for the website

    /// <summary>the website's Bonuses page shows what the game does (setting names as in the website's
    /// Activity.php)</summary>
    private void WriteGameCfg()
    {
        var inv = CultureInfo.InvariantCulture;
        _rankSent = "\0";   // the admin groups too, at the next settings read (RankBonus.cs)
        _db?.WriteGameCfg(new Dictionary<string, string>
        {
            ["uc_cases_night_start"] = Config.NightStart.ToString(inv),
            ["uc_cases_night_end"] = Config.NightEnd.ToString(inv),
            ["uc_cases_night_multiplier"] = Config.NightMultiplier.ToString(inv),
            ["uc_cases_night_kill_bonus"] = "0",   // not used: the night bonus is the multiplier above
            ["uc_cases_night_case"] = Config.NightCase ? "1" : "0",
            ["uc_cases_night_drops"] = "1",        // no double drops at night (a free case instead)
            ["uc_care_picks"] = Config.CarePackagePicks.ToString(inv),
            ["uc_cases_drops_case_chance"] = Config.DropCaseChance.ToString(inv),
            ["uc_activity_flag_bonus"] = Config.FlagBonus,   // the website's Admin panel list replaces it (RankBonus.cs)
            ["uc_rank_flags"] = RankFlagsText(),
            ["uc_discord_kill_bonus"] = Config.DiscordKillBonus.ToString(inv),
            ["uc_activity_enable"] = Config.ActivityEnabled ? "1" : "0",
            ["uc_activity_afk"] = Config.ActivityAfkSeconds.ToString(inv),
            ["uc_activity_stack"] = Config.BonusStack.ToString(inv),
            ["uc_cases_kill_reward"] = Config.KillReward.ToString(inv),
            ["uc_cases_kill_reward_threshold"] = Config.KillRewardThreshold.ToString(inv),
            ["uc_cases_drops_enabled"] = Config.DropsEnabled ? "1" : "0",
            ["uc_cases_drops_min_players"] = Config.FullDropsMinPlayers.ToString(inv),   // full drops from here, fewer = 1 case
            ["uc_referral_match_bonus"] = Config.ReferralMatchBonus.ToString("0.##", inv),   // invite codes: per shared match
            ["uc_map_box_steps"] = Config.MapBoxSteps,
            ["uc_unique_drop_steps"] = Config.UniqueDropSteps,   // '' = the website's own list (unique.php)
            ["uc_chicken_maps"] = "",
        });
    }

    private void LoadPools()
    {
        try
        {
            _pools = Pools.Load(Path.Combine(ModuleDirectory, "catalog"));
            Logger.LogInformation("UCOLoader: drop pools {C} cases, {K} common skins, {V} covert skins, {S} stickers, {G} graffiti, {M} maps with a collection / souvenir ({B} boxes), {U} unique, rank 40 medal {Y} ({L} levels)",
                _pools.Cases.Count, _pools.CommonSkins.Count, _pools.CovertSkins.Count, _pools.Stickers.Count, _pools.Graffiti.Count,
                _pools.MapBoxes.Count, _pools.MapBoxes.Values.Sum(b => b.Collections.Count + b.Souvenirs.Count), _pools.UniquePool.Count, _pools.RankMedalYear, _pools.RankMedal.Count);
        }
        catch (Exception e)
        {
            Logger.LogError("UCOLoader: catalog/uco_items.tsv missing or broken ({Msg}) - no drops", e.Message);
        }
    }
}
