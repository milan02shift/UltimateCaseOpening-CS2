// Kill money bonus by rank.
//  - the list = the website's Admin panel tab "Rank bonuses": ucw_meta 'rb_n' (number of rows; missing = never saved
//    there) + 'rb:01' .. = "multiplier|rank", read with the promo bonus settings every SiteRecheckSeconds. Never saved
//    there = the json's FlagBonus. A database error keeps the last list.
//  - a rank = website letters (config Flags; s / r / sr = promo bonus), "#group" = an admin group of this server
//    (CounterStrikeSharp admin_groups.json or CS2-SimpleAdmin's css_addgroup) or "@permission"
//  - ONE counts: the first one of the list he has. The promo bonus (name / clan tag) is never for somebody with a rank,
//    wherever it stands in the list (NameTagVip.cs NtvHasRank)
//  - ONE PLAYER for some hours: ucw_meta 'pb:<account id>' = "multiplier|end" (unix time of the database, 0 = until the
//    admin removes it), given on the same tab. His own bonus and his rank's: the BETTER one counts. Chat tells him when
//    it starts (or when he joins) and when it ends.
//  - this server writes which ranks it knows for the website's list: 'g:uc_rank_flags' ("z=@css/root h=...") and
//    'g:uc_rank_groups:<8 hex of the ServerId>' (group names, '|' between), again when they change. One row PER SERVER:
//    in one shared row a second server without an admin plugin would empty the list

using System.Collections;
using System.Globalization;
using System.Reflection;
using CounterStrikeSharp.API;
using CounterStrikeSharp.API.Core;
using CounterStrikeSharp.API.Modules.Admin;
using CounterStrikeSharp.API.Modules.Commands;
using CounterStrikeSharp.API.Modules.Entities;
using CounterStrikeSharp.API.Modules.Utils;
using MlnClody.Debug;

namespace UCOLoader;

public sealed partial class UCOLoader
{
    private sealed record RankX(string Key, double X);

    private List<RankX>? _rankSite;     // the Admin panel's list; null = never saved there
    private List<RankX>? _rankJson;     // the config's FlagBonus
    private string _rankSent = "\0";    // the last groups text written for the website

    private List<RankX> Ranks => _rankSite ?? (_rankJson ??= ParseFlagBonus(Config.FlagBonus));

    private static List<RankX> ParseFlagBonus(string text)
    {
        var list = new List<RankX>();
        foreach (var e in text.Split(' ', StringSplitOptions.RemoveEmptyEntries))
        {
            var c = e.LastIndexOf(':');
            if (c > 0 && double.TryParse(e[(c + 1)..], NumberStyles.Float, CultureInfo.InvariantCulture, out var x) && double.IsFinite(x) && x > 0)
                list.Add(new RankX(e[..c], x));
        }
        return list;
    }

    /// <summary>the Admin panel rows of one ucw_meta read (called with the promo bonus settings)</summary>
    private void RankApplySite(Dictionary<string, string> map)
    {
        List<RankX>? list = null;
        if (int.TryParse(map.GetValueOrDefault("rb_n"), NumberStyles.None, CultureInfo.InvariantCulture, out var n))
        {
            list = [];
            for (var i = 1; i <= Math.Min(n, 99); i++)
            {
                var v = map.GetValueOrDefault("rb:" + i.ToString("00", CultureInfo.InvariantCulture)) ?? "";
                var c = v.IndexOf('|');
                if (c > 0 && c < v.Length - 1 && double.TryParse(v[..c], NumberStyles.Float, CultureInfo.InvariantCulture, out var x) &&
                    double.IsFinite(x) && x > 0)
                    list.Add(new RankX(v[(c + 1)..], x));
                else
                    Dbg.Line("dec", "rank_row", $"i={i} bad={DbgLog.Q(v)}");
            }
        }
        if (list == null ? _rankSite == null : _rankSite != null && list.SequenceEqual(_rankSite))
            return;
        _rankSite = list;
        Dbg.Line("in", "rank_list", $"from={(list == null ? "json" : "site")} n={Ranks.Count} list={DbgLog.Q(RankText(Ranks))}");
    }

    private static string RankText(IEnumerable<RankX> list) =>
        string.Join(" ", list.Select(r => r.Key + ":" + r.X.ToString("0.##", CultureInfo.InvariantCulture)));

    /// <summary>the first rank of the list he has (one counts), null = none; letters = his website letters,
    /// group / perm = his admin groups / permissions</summary>
    private RankX? RankOf(string letters, Func<string, bool> group, Func<string, bool> perm)
    {
        foreach (var r in Ranks)
        {
            if (r.Key[0] switch { '#' => group(r.Key), '@' => perm(r.Key), _ => r.Key.All(letters.Contains) })
                return r;
        }
        return null;
    }

    private RankX? RankOf(CCSPlayerController p) =>
        RankOf(FlagsOf(p), g => AdminManager.PlayerInGroup(p, g), f => AdminManager.PlayerHasPermissions(p, f));

    private readonly Dictionary<uint, (double X, double EndsAt, long End)> _ownX = new();   // account -> x, end on our clock (0 = no end), end in the database
    private double _ownNext;

    /// <summary>the players with their own bonus (the same ucw_meta read; 'now' = the database's clock)</summary>
    private void OwnApplySite(Dictionary<string, string> map)
    {
        _ownX.Clear();
        if (!long.TryParse(map.GetValueOrDefault("now"), NumberStyles.None, CultureInfo.InvariantCulture, out var now))
            return;
        foreach (var (k, v) in map)
        {
            if (!k.StartsWith("pb:", StringComparison.Ordinal) || !uint.TryParse(k.AsSpan(3), NumberStyles.None, CultureInfo.InvariantCulture, out var acc))
                continue;
            var c = v.IndexOf('|');
            if (c > 0 && double.TryParse(v[..c], NumberStyles.Float, CultureInfo.InvariantCulture, out var x) && double.IsFinite(x) && x > 0 &&
                long.TryParse(v[(c + 1)..], NumberStyles.None, CultureInfo.InvariantCulture, out var end) && (end == 0 || end > now))
                _ownX[acc] = (x, end == 0 ? 0 : Now + (end - now), end);
        }
        _ownNext = 0;
    }

    private double OwnX(uint acc) => _ownX.TryGetValue(acc, out var b) && (b.EndsAt == 0 || Now < b.EndsAt) ? b.X : 0;

    /// <summary>every second (OnSecond), works every 2 s: the player hears that his own bonus is on / over</summary>
    private void OwnTick(double now)
    {
        if (now < _ownNext)
            return;
        _ownNext = now + 2;
        foreach (var p in Utilities.GetPlayers())
        {
            if (St(p) is not { Loaded: true } st)
                continue;
            var x = OwnX(st.AccountId);
            var end = x > 0 ? _ownX[st.AccountId].End : 0;
            if (x == st.OwnX && end == st.OwnEnd)
                continue;
            var had = st.OwnX;
            (st.OwnX, st.OwnEnd) = (x, end);
            Dbg.Line("dec", "own_x", $"a={st.AccountId} x={x.ToString("0.##", CultureInfo.InvariantCulture)} end={end} had={had.ToString("0.##", CultureInfo.InvariantCulture)}");
            if (p.IsBot)
                continue;
            if (x > 0)
            {
                var min = end == 0 ? 0 : (int)Math.Ceiling((_ownX[st.AccountId].EndsAt - now) / 60);
                var left = end == 0 ? "" : " for " + (min >= 60 ? $"{min / 60} h" + (min % 60 > 0 ? $" {min % 60} min" : "") : $"{Math.Max(1, min)} min");
                p.PrintToChat($" {ChatColors.Green}[UCO]{ChatColors.Default} You have kill money {ChatColors.Lime}x{x.ToString("0.##", CultureInfo.InvariantCulture)}{ChatColors.Default}{left}!");
            }
            else
                p.PrintToChat($" {ChatColors.Green}[UCO]{ChatColors.Default} Your kill money {ChatColors.Lime}x{had.ToString("0.##", CultureInfo.InvariantCulture)}{ChatColors.Default} bonus is over.");
        }
    }

    /// <summary>the admin groups this server knows now. CounterStrikeSharp has no public list of them: its private
    /// AdminManager.Groups (a framework without that field = no groups in the website's list, typing one still
    /// works)</summary>
    private List<string> AdminGroups()
    {
        try
        {
            if (typeof(AdminManager).GetField("Groups", BindingFlags.Static | BindingFlags.NonPublic | BindingFlags.Public)?.GetValue(null) is IDictionary d)
                return d.Keys.Cast<object>().Select(k => k.ToString() ?? "").Where(k => k.Length is > 1 and <= 60 && k[0] == '#' && !k.Contains('|'))
                    .OrderBy(k => k, StringComparer.OrdinalIgnoreCase).ToList();
        }
        catch (Exception e)
        {
            Dbg.Line("dec", "rank_groups", "ex=" + DbgLog.Q(e.Message));
        }
        return [];
    }

    private double _rankEmptyAt;   // since when this server knows no admin group (0 = it knows some)

    /// <summary>every SiteRecheckSeconds: the groups for the website's list, written only when they changed</summary>
    private void RankGroupsTick()
    {
        var text = "";
        foreach (var g in AdminGroups())
        {
            if (text.Length + g.Length + 1 > 250)
                break;   // ucw_meta.v is VARCHAR(255): whole names only
            text += (text.Length > 0 ? "|" : "") + g;
        }
        // the admin plugin brings its groups some seconds after a server start: an empty list counts only after a minute
        // (else every start would empty the website's list, and an empty server sleeps before it is written again)
        if (text.Length > 0)
            _rankEmptyAt = 0;
        else if (_rankEmptyAt == 0)
            _rankEmptyAt = Now;
        if (text == _rankSent || _db is not { Ready: true } || (text.Length == 0 && Now - _rankEmptyAt < 60))
            return;
        _rankSent = text;
        var id = Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(Config.ServerId)))[..8].ToLowerInvariant();
        _db.WriteGameCfg(new Dictionary<string, string> { ["uc_rank_groups:" + id] = text });
        Dbg.Line("fx", "rank_groups", "groups=" + DbgLog.Q(text));
    }

    /// <summary>the letters and the permissions behind them, for the website's list (no s / r: those are promo
    /// bonus)</summary>
    private string RankFlagsText() =>
        string.Join(" ", Config.Flags.Where(f => f.Key.Length == 1 && f.Key is not ("r" or "s") && f.Value.Length > 0).Select(f => f.Key + "=" + f.Value));

    private void RegisterRankCommands() =>
        AddCommand("uco_test_rank", "UCO TEST (server console / rcon only): uco_test_rank [steamid64] [letters] - the kill money list in use and what this Steam ID gets",
            OnTestRankCmd);

    private void OnTestRankCmd(CCSPlayerController? caller, CommandInfo info)
    {
        if (caller != null)
            return;
        Server.PrintToConsole($"[UCO] kill money by rank ({(_rankSite == null ? "config json" : "website Admin panel")}): {RankText(Ranks)}");
        Server.PrintToConsole($"[UCO] admin groups here: {string.Join(" ", AdminGroups())}");
        if (!ulong.TryParse(info.GetArg(1), out var id) || id <= SteamId64Base || id - SteamId64Base > uint.MaxValue)
            return;
        var sid = new SteamID(id);
        var letters = FlagsOf(sid) + info.GetArg(2);
        var r = RankOf(letters, g => AdminManager.PlayerInGroup(sid, g), f => AdminManager.PlayerHasPermissions(sid, f));
        var own = OwnX((uint)(id - SteamId64Base));
        Server.PrintToConsole($"[UCO] {id}: letters '{letters}' -> {(r == null ? "no bonus" : r.Key + " x" + r.X.ToString("0.##", CultureInfo.InvariantCulture))}" +
                              (own > 0 ? $", his own x{own.ToString("0.##", CultureInfo.InvariantCulture)}" : ""));
        foreach (var p in Utilities.GetPlayers().Where(p => St(p)?.AccountId == (uint)(id - SteamId64Base)))
            Server.PrintToConsole($"[UCO] {p.PlayerName} is here: kill money x{Multiplier(p).ToString("0.##", CultureInfo.InvariantCulture)} now (night, activity goal and Discord included)");
    }
}
