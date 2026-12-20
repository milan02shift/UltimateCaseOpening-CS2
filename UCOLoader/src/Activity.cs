// UCO daily activity:
//  - time on T / CT TODAY (server clock, a new day at 00:00), not spectating, not AFK (ActivityAfkSeconds without a key
//    or mouse input) - counted every second, written every minute and when the player leaves; the website's Activity
//    page reads it, the sum of all days = "hrs on our server" on its home page
//  - goals = catalog/uco_rules.tsv "activity" (the same list as the website): money, random weapon cases, random agent
//    cases, kill money xN until midnight - paid the moment a player reaches one, cases straight into his inventory
//  - pay once per account + day + goal: the claim bit and the prize are ONE queued transaction whose prize statements
//    only run while the bit is not set yet (another server or a replayed write can never pay it twice); the column owed
//    stays 0, so "claimed" always means "paid"
using System.Globalization;
using CounterStrikeSharp.API;
using CounterStrikeSharp.API.Core;
using CounterStrikeSharp.API.Modules.Utils;
using Microsoft.Extensions.Logging;

namespace UCOLoader;

public sealed partial class UCOLoader
{
    private const int ActSaveEvery = 60;
    private double _actNextSave;

    /// <summary>today on the server clock (yyyyMMdd) = uc_activity.day; the website uses the same clock
    /// (game_timezone)</summary>
    internal static int Today() =>
        int.Parse(DateTime.Now.ToString("yyyyMMdd", CultureInfo.InvariantCulture), CultureInfo.InvariantCulture);

    private bool ActOn => Config.ActivityEnabled && _db is { Ready: true, HasActivity: true };

    /// <summary>a key pressed or let go = he is not AFK</summary>
    private void OnButtons(CCSPlayerController p, PlayerButtons pressed, PlayerButtons released)
    {
        if (p is { IsValid: true, IsHLTV: false } && p.Slot >= 0 && p.Slot < _players.Length && _players[p.Slot] is { } st)
            st.ActInput = Now;
        if (p is { IsValid: true, IsHLTV: false, IsBot: false })
            SprayButtons(p, pressed);   // double F = graffiti (Spray.cs)
    }

    /// <summary>every second: count, pay the goals reached, write the time every minute</summary>
    private void ActivityTick()
    {
        if (!ActOn)
            return;
        var now = Now;
        var today = Today();
        var afk = Config.ActivityAfkSeconds;
        foreach (var p in Utilities.GetPlayers())
        {
            if (St(p) is not { Loaded: true, AccountId: > 0, ActDay: > 0 } st)
                continue;
            if (st.ActDay != today)
            {
                ActSave(st);   // the old day's last seconds, then a new day: nothing played, nothing paid
                Dbg.Line("act", "new_day", $"c={st.Slot} a={st.AccountId} old={st.ActDay} secs={st.ActSecs} day={today}");
                (st.ActDay, st.ActSecs, st.ActSaved, st.ActClaimed) = (today, 0, 0, 0u);
            }
            ActLook(p, st, now);
            if (p.TeamNum is not (TeamT or TeamCT) || (afk > 0 && now - st.ActInput > afk))
                continue;
            st.ActSecs++;
            ActGoals(p, st);
        }
        if (now < _actNextSave)
            return;
        _actNextSave = now + ActSaveEvery;
        foreach (var st in _players)
        {
            if (st is { Loaded: true, AccountId: > 0 })
                ActSave(st);
        }
    }

    /// <summary>mouse input = his view turned (alive: eye angles, dead: the observer's view)</summary>
    private static void ActLook(CCSPlayerController p, PlayerState st, double now)
    {
        float x = 0, y = 0;
        var pawn = p.Pawn.Value;
        if (pawn is { IsValid: true } && pawn.V_angle is { } v)
            (x, y) = (v.X, v.Y);
        if (p.PlayerPawn.Value is { IsValid: true, LifeState: 0 } alive && alive.EyeAngles is { } e)
            (x, y) = (x + e.X * 7.0f, y + e.Y * 7.0f);
        if (st.ActLooked && (Math.Abs(x - st.ActPitch) > 0.01f || Math.Abs(y - st.ActYaw) > 0.01f))
            st.ActInput = now;
        (st.ActPitch, st.ActYaw, st.ActLooked) = (x, y, true);
    }

    /// <summary>his seconds of today (absolute, never lower: a late or replayed write can not lower it)</summary>
    private void ActSave(PlayerState st)
    {
        if (_db == null || !ActOn || st.AccountId == 0 || st.ActDay == 0 || st.ActSecs <= st.ActSaved)
            return;
        _db.Queue(_db.NewWrite(st.AccountId, "act_time")
            .Add("INSERT INTO uc_activity (account_id, day, seconds, claimed, owed) VALUES (@a, @d, @s, 0, 0) " +
                 "ON DUPLICATE KEY UPDATE seconds = GREATEST(seconds, @s)",
                ("@a", st.AccountId), ("@d", st.ActDay), ("@s", st.ActSecs)));
        st.ActSaved = st.ActSecs;
    }

    private static uint GoalBit(Goal g) => 1u << (g.Id - 1);

    private void ActGoals(CCSPlayerController p, PlayerState st)
    {
        foreach (var g in _pools.Goals.Values)
        {
            var bit = GoalBit(g);
            if ((st.ActClaimed & bit) != 0 || g.Hours <= 0 || st.ActSecs < (int)Math.Round(g.Hours * 3600.0))
                continue;
            st.ActClaimed |= bit;
            PayGoal(p, st, g, bit);
        }
    }

    /// <summary>one goal: claim bit + prize in one transaction (the prize only while the bit is not set)</summary>
    private void PayGoal(CCSPlayerController p, PlayerState st, Goal g, uint bit)
    {
        if (_db == null)
            return;
        var acc = st.AccountId;
        var name = p.PlayerName;
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        const string Open = " FROM uc_activity WHERE account_id = @a AND day = @d AND (claimed & @b) = 0";
        var job = _db.NewWrite(acc, "activity", g.Money)
            .Add("INSERT INTO uc_activity (account_id, day, seconds, claimed, owed) VALUES (@a, @d, @s, 0, 0) " +
                 "ON DUPLICATE KEY UPDATE seconds = GREATEST(seconds, @s)",
                ("@a", acc), ("@d", st.ActDay), ("@s", st.ActSecs));
        if (g.Money > 0)
        {
            job.Add("INSERT IGNORE INTO uc_players (account_id, name, balance, created, last_seen) VALUES (@a, @n, @sb, @t, @t)",
                    ("@a", acc), ("@n", Cut(name, 64)), ("@sb", Config.StartBalance), ("@t", now))
                .Add("UPDATE uc_players p JOIN uc_activity a ON a.account_id = p.account_id AND a.day = @d " +
                     "SET p.balance = LEAST(p.balance + @m, GREATEST(p.balance, @max)), p.last_seen = @t WHERE p.account_id = @a AND (a.claimed & @b) = 0",
                    ("@a", acc), ("@d", st.ActDay), ("@b", (long)bit), ("@m", g.Money), ("@max", Config.MaxBalance), ("@t", now));
            if (Config.LogTransactions)
            {
                job.Add("INSERT INTO uc_log (account_id, amount, balance, reason, stamp) SELECT p.account_id, @m, p.balance, 'activity', @t " +
                        "FROM uc_players p JOIN uc_activity a ON a.account_id = p.account_id AND a.day = @d " +
                        "WHERE p.account_id = @a AND (a.claimed & @b) = 0",
                    ("@a", acc), ("@d", st.ActDay), ("@b", (long)bit), ("@m", g.Money), ("@t", now));
            }
        }
        var items = new List<UItem>();
        for (var i = 0; i < g.Cases; i++)
        {
            if (Rand(_pools.Cases) is { } c)
                items.Add(c);
        }
        for (var i = 0; i < g.AgentCases; i++)
        {
            if (Rand(_pools.AgentCases) is { } c)
                items.Add(c);
        }
        foreach (var it in items)
        {
            var (wear, seed) = RollWear(it);
            job.Add("INSERT INTO uc_items (account_id, type, item_key, wear, seed, stattrak, nametag, stickers, slot, locked, tagfixed, souvenir, charm, acquired) " +
                    "SELECT @a, @ty, @k, @w, @sd, -1, '', '', '', 0, 0, 0, '', @t" + Open,
                    ("@a", acc), ("@d", st.ActDay), ("@b", (long)bit), ("@ty", it.Type), ("@k", it.Key), ("@w", wear), ("@sd", seed), ("@t", now))
                .Add("INSERT INTO ucw_announce (stamp, server, account_id, kind, player, type, item_key, wear, stattrak, souvenir, value, source, uid) " +
                     "SELECT @t, @srv, @a, 'drop', @n, @ty, @k, @w, -1, 0, @v, 'activity', LAST_INSERT_ID()" + Open,
                    ("@a", acc), ("@d", st.ActDay), ("@b", (long)bit), ("@t", now), ("@srv", Config.ServerId), ("@n", Cut(name, 64)),
                    ("@ty", it.Type), ("@k", it.Key), ("@w", wear), ("@v", it.Price));
        }
        job.Add("UPDATE uc_activity SET claimed = claimed | @b WHERE account_id = @a AND day = @d",
            ("@a", acc), ("@d", st.ActDay), ("@b", (long)bit));
        _db.Queue(job);
        st.Balance = AddTo(st.Balance, g.Money);
        st.ActSaved = Math.Max(st.ActSaved, st.ActSecs);
        var what = GoalText(g, items);
        p.PrintToChat(Chat($"{ChatColors.Green}{Hrs(g.Hours)} played today:{ChatColors.Default} {what}"));
        Logger.LogInformation("UCOLoader: activity {Name} [{Acc}] {H} today: {What}", name, acc, Hrs(g.Hours), what);
        Dbg.Line("act", "goal", $"c={st.Slot} a={acc} goal={g.Id} secs={st.ActSecs} money={g.Money.ToString("F2", CultureInfo.InvariantCulture)} items={items.Count}");
    }

    private static string Hrs(float h) => h.ToString("0.##", CultureInfo.InvariantCulture) + "h";

    private static string GoalText(Goal g, List<UItem> items)
    {
        var parts = new List<string>();
        if (g.Money > 0)
            parts.Add(Money(g.Money));
        parts.AddRange(items.GroupBy(i => i.Name).Select(x => (x.Count() > 1 ? x.Count() + "x " : "") + x.Key));
        if (g.Multiplier > 1)
            parts.Add("kill money x" + g.Multiplier.ToString("0.##", CultureInfo.InvariantCulture) + " until midnight");
        return parts.Count > 0 ? string.Join(" + ", parts) : "goal reached";
    }

    /// <summary>the best "kill money xN until midnight" of the goals he reached today (1 = none)</summary>
    private double GoalMultiplier(CCSPlayerController p)
    {
        if (!ActOn || St(p) is not { ActDay: > 0 } st || st.ActDay != Today())
            return 1.0;
        var best = 1.0;
        foreach (var g in _pools.Goals.Values)
        {
            if (g.Multiplier > best && (st.ActClaimed & GoalBit(g)) != 0)
                best = g.Multiplier;
        }
        return best;
    }

    private static UItem? Rand(List<UItem> pool) => pool.Count == 0 ? null : pool[Random.Shared.Next(pool.Count)];
}
