// Name tag VIP: a kill money bonus for players who carry the server's name in their own name or wear the clan tag of its
// Steam group.
//  - letter s = a name tag (e.g. the server address) in his name
//  - letter r = the clan tag of the Steam group equipped in game (CCSPlayerController.m_unClanId32bit = the group's
//    32-bit id; CS2 gets it from the GC persona data CSOPersonaDataPublic.clan_id, there is no cl_clanid userinfo) AND
//    he is in that group (the website's member list ucw_group, asked again every GroupRecheckSeconds): the id, not the
//    tag text (tags are not unique), and membership checked apart
//  - both = r + s = the "sr" entry of FlagBonus; one taken away = the other stays; none = no bonus
//  - r / s ONLY from here, NEVER from admin permissions; no on / off switch: a text set = that option works, both empty =
//    nobody has r / s
//  - players see it as "Promo bonus", never as "VIP"; only the code and the config use the module's name
//  - ONLY for ordinary players: somebody with a rank (VIP, MOD, Admin, Senior, Head Admin = any website letter but a =
//    SLOT) never has r / s, gets no chat line and no promo line - his rank's bonus counts
//  - the letters are INSIDE the loader only (FlagBonus keys s / r / sr, ucw_online for the website's Home "VIP"): no chat
//    line, no website text shows S / R / SR - chat says name / clan tag / both
//  - SETTINGS = the website's Admin panel: ucw_meta 'ntv_name' (texts for s, commas between), 'ntv_tag' (the clan tag
//    text, shown only), the group = the Admin panel's Steam group ('group_id32' = its 32-bit id, written by the website
//    with its member list ucw_group). Read every SiteRecheckSeconds; an empty text = that option off; no database yet =
//    off
//  - chat: a new one = a thank-you line with the kill money it gives, the last one gone = "promo bonus is off", one of
//    two gone = no line; promo line to players without it every PromoSeconds; !freevip (and its aliases) = the two
//    options + his status in chat; !ip / !steam = config lines in chat + console. No !discord / !dc: other plugins
//    often have them
// The kill money of r / s / sr = the rank list of the website's Admin panel (RankBonus.cs); the website's Bonuses page
// names the three rows from the same Admin panel settings.

using System.Globalization;
using CounterStrikeSharp.API;
using CounterStrikeSharp.API.Core;
using CounterStrikeSharp.API.Modules.Admin;
using CounterStrikeSharp.API.Modules.Commands;
using CounterStrikeSharp.API.Modules.Utils;
using MlnClody.Debug;

namespace UCOLoader;

public sealed partial class UCOLoader
{
    private double _ntvNextCheck, _ntvNextGroup, _ntvNextPromo = -1, _ntvNextSite;
    private bool _ntvGroupBusy, _ntvSiteBusy;
    // the website's Admin panel settings (NtvSettings): the texts for s, the clan tag text, the group's 32-bit id
    private string[] _ntvNames = [];
    private string _ntvTag = "";
    private uint _ntvGid;
    private string? _ntvTestName;   // TEST ONLY (uco_test_ntv): the test bot's name / clan id instead of the real ones
    private uint _ntvTestClan;
    private bool _ntvTestRank;      // ... and whether it has a rank
    private const double NtvRankWait = 10;

    private NameTagVipConfig Ntv => Config.NameTagVip;

    private string[] NtvTags() => _ntvNames;

    private bool NtvClanOn => _ntvGid > 0 && _ntvTag.Length > 0;

    /// <summary>the module works now: at least one of the two options is set in the Admin panel</summary>
    private bool NtvOn => _ntvNames.Length > 0 || NtvClanOn;

    private void RegisterNameTagCommands()
    {
        AddCommand("uco_test_ntv", "UCO TEST (server console / rcon only): uco_test_ntv name <text> | clan <group id> | rank 0/1 | off - the test bot's name / clan tag / rank for Name tag VIP",
            OnTestNtvCmd);
        foreach (var c in Ntv.InfoCommands.Split(new[] { ' ', ',' }, StringSplitOptions.RemoveEmptyEntries))
            AddCommand("css_" + c.ToLowerInvariant(), "UCO: promo bonus - your name / our clan tag", (p, _) => NtvInfo(p));
        if (Ntv.IpLines.Count > 0)
            AddCommand("css_ip", "UCO: the server address", (p, info) => NtvLines(p, info, Ntv.IpLines));
        if (Ntv.SteamLines.Count > 0)
            AddCommand("css_steam", "UCO: our Steam group", (p, info) => NtvLines(p, info, Ntv.SteamLines));
    }

    /// <summary>the role letters this module gives him now ("" / "r" / "s" / "rs")</summary>
    private static string NtvLetters(PlayerState? st) => st == null ? "" : (st.NtvR ? "r" : "") + (st.NtvS ? "s" : "");

    /// <summary>kill money of these module letters alone (RankBonus.cs list)</summary>
    private string NtvX(string letters)
    {
        var r = RankOf(letters, _ => false, _ => false);
        return "x" + (r?.X ?? 1.0).ToString("0.##", CultureInfo.InvariantCulture);
    }

    private string NtvName(CCSPlayerController p) => p.IsBot && _ntvTestName != null ? _ntvTestName : p.PlayerName ?? "";

    private uint NtvClanId(CCSPlayerController p) => p.IsBot ? _ntvTestClan : p.ClanId32bit;

    /// <summary>every second (OnSecond): the Admin panel settings every SiteRecheckSeconds, name / clan tag every 2 s,
    /// the group list when someone needs it, the promo line</summary>
    private void NameTagTick(double now)
    {
        NtvSiteTick(now);
        if (!NtvOn)
            return;
        if (now >= _ntvNextCheck)
        {
            _ntvNextCheck = now + 2;
            foreach (var p in Utilities.GetPlayers())
            {
                if (St(p) is { } st)
                    NtvCheck(p, st);
            }
        }
        NtvGroupTick(now);
        if (Ntv.PromoSeconds > 0)
        {
            if (_ntvNextPromo < 0)
                _ntvNextPromo = now + Ntv.PromoSeconds;   // not at once after a map start
            else if (now >= _ntvNextPromo)
            {
                _ntvNextPromo = now + Ntv.PromoSeconds;
                NtvPromo();
            }
        }
    }

    /// <summary>the Admin panel settings (ucw_meta) every SiteRecheckSeconds; a database error keeps the old
    /// ones</summary>
    private void NtvSiteTick(double now)
    {
        if (_ntvSiteBusy || now < _ntvNextSite || _db is not { Ready: true })
            return;
        _ntvSiteBusy = true;
        _db.NtvSettings(map =>
        {
            _ntvSiteBusy = false;
            _ntvNextSite = Now + Math.Max(5, Ntv.SiteRecheckSeconds);
            if (map != null)
            {
                RankApplySite(map);
                OwnApplySite(map);
                RankGroupsTick();
                NtvApplySite(map);
            }
        });
    }

    private void NtvApplySite(Dictionary<string, string> map)
    {
        var names = (map.GetValueOrDefault("ntv_name") ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(NtvClean).Where(t => t.Length > 0).Take(8).ToArray();
        var tag = NtvClean(map.GetValueOrDefault("ntv_tag") ?? "");
        var gid = uint.TryParse(map.GetValueOrDefault("group_id32"), NumberStyles.None, CultureInfo.InvariantCulture, out var g) ? g : 0;
        if (tag == _ntvTag && gid == _ntvGid && names.SequenceEqual(_ntvNames))
            return;
        var wasOn = NtvOn;
        (_ntvNames, _ntvTag, _ntvGid) = (names, tag, gid);
        Dbg.Line("in", "ntv_site", $"names={DbgLog.Q(string.Join(",", names))} tag={DbgLog.Q(tag)} gid={gid} works={DbgLog.B(NtvOn)}");
        if (!NtvOn)
        {
            foreach (var st in _players)   // nothing set: nobody has r / s (never from admin flags; no chat line)
            {
                if (st == null)
                    continue;
                st.NtvR = st.NtvS = st.NtvName = st.NtvClan = st.NtvAsked = false;
            }
            if (wasOn)
                _ntvNextPromo = -1;
            return;
        }
        _ntvNextCheck = 0;   // letters with the new settings at the next second
    }

    /// <summary>printable text for the chat lines (no control / colour characters), at most 64 letters</summary>
    private static string NtvClean(string s)
    {
        var t = new string(s.Where(ch => !char.IsControl(ch) && ch is not ('\u200B' or '\u200E' or '\u200F' or '\uFEFF')).ToArray()).Trim();
        return t.Length > 64 ? t[..64] : t;
    }

    /// <summary>he has a rank (see the top), so the name / clan tag gives him nothing. No rank must last NtvRankWait
    /// seconds: the admin plugin empties and fills the admins again at a map start / after every change, and the admins
    /// of a player who just joined can come a moment later</summary>
    private bool NtvHasRank(CCSPlayerController p, PlayerState st)
    {
        var has = p.IsBot ? _ntvTestRank : FlagLetters(perm => AdminManager.PlayerHasPermissions(p, perm)).Any(c => c != 'a');
        if (has || st.NtvRankAt == 0)
            st.NtvRankAt = Now;
        st.NtvRanked = has || (st.NtvRanked && Now - st.NtvRankAt < NtvRankWait);
        return has || Now - st.NtvRankAt < NtvRankWait;
    }

    private void NtvCheck(CCSPlayerController p, PlayerState st)
    {
        var name = NtvName(p);
        var hasName = NtvTags().Any(t => name.Contains(t, StringComparison.OrdinalIgnoreCase));
        var hasClan = NtvClanOn && NtvClanId(p) == _ntvGid;
        st.NtvName = hasName;
        if (hasClan != st.NtvClan)
        {
            st.NtvClan = hasClan;
            st.NtvAsked = false;   // put on now: ask the group list at once (taken off: the next put-on asks again)
            Dbg.Line("st", "ntv_clan", $"a={st.AccountId} on={DbgLog.B(hasClan)} id={NtvClanId(p)}");
        }
        var ranked = NtvHasRank(p, st);
        var r = !ranked && hasClan && (!Ntv.ClanNeedsMember || st.NtvMember);
        var s = !ranked && hasName;
        if (r == st.NtvR && s == st.NtvS)
            return;
        var hadAny = st.NtvR || st.NtvS;
        var newR = r && !st.NtvR;
        var newS = s && !st.NtvS;
        st.NtvR = r;
        st.NtvS = s;
        Dbg.Line("dec", "ntv", $"a={st.AccountId} s={DbgLog.B(s)} r={DbgLog.B(r)} name_tag={DbgLog.B(hasName)} clan={DbgLog.B(hasClan)} member={DbgLog.B(st.NtvMember)} rank={DbgLog.B(ranked)}");
        if (!Ntv.Notify || p.IsBot || ranked)
            return;
        var x = NtvX(NtvLetters(st));
        if (newS)
            p.PrintToChat($" {ChatColors.DarkRed}[PROMO]{ChatColors.Default} Thank you for wearing {ChatColors.Green}{NtvTags()[0]}{ChatColors.Default} in your name! " +
                          $"{ChatColors.LightRed}Promo bonus{ChatColors.Default} is on: kill money {ChatColors.Lime}{x}{ChatColors.Default}.");
        if (newR)
            p.PrintToChat($" {ChatColors.DarkRed}[PROMO]{ChatColors.Default} Thank you for joining our Steam group and wearing the {ChatColors.Green}{_ntvTag}{ChatColors.Default} clan tag! " +
                          $"{ChatColors.LightRed}Promo bonus{ChatColors.Default} is on: kill money {ChatColors.Lime}{x}{ChatColors.Default}.");
        if (!r && !s && hadAny)
            p.PrintToChat($" {ChatColors.DarkRed}[PROMO]{ChatColors.Default} You no longer have {NtvBoth()} - your {ChatColors.LightRed}promo bonus{ChatColors.Default} is off.");
    }

    /// <summary>"X in your name or the Y clan tag equipped" with only the options this server uses</summary>
    private string NtvBoth()
    {
        var parts = new List<string>();
        if (NtvTags().Length > 0)
            parts.Add($"{ChatColors.Green}{NtvTags()[0]}{ChatColors.Default} in your name");
        if (NtvClanOn)
            parts.Add($"the {ChatColors.Green}{_ntvTag}{ChatColors.Default} clan tag equipped");
        return string.Join(" or ", parts);
    }

    /// <summary>the group list: at once for a player who just put the tag on, all wearers again every
    /// GroupRecheckSeconds</summary>
    private void NtvGroupTick(double now)
    {
        if (!NtvClanOn || !Ntv.ClanNeedsMember || _ntvGroupBusy || _db is not { Ready: true })
            return;
        var wearers = _players.Where(s => s is { NtvClan: true, AccountId: > 0 }).Select(s => s!).ToList();
        if (wearers.Count == 0 || (now < _ntvNextGroup && wearers.All(s => s.NtvAsked)))
            return;
        _ntvGroupBusy = true;
        var accs = wearers.Select(s => s.AccountId).Distinct().ToList();
        _db.GroupMembers(accs, set =>
        {
            _ntvGroupBusy = false;
            if (set == null)
            {
                _ntvNextGroup = Now + 30;   // database away: keep what we had, try again
                foreach (var s in wearers)
                    s.NtvAsked = true;
                return;
            }
            _ntvNextGroup = Now + Math.Max(10, Ntv.GroupRecheckSeconds);
            foreach (var s in _players)
            {
                if (s is { AccountId: > 0 } && accs.Contains(s.AccountId))
                {
                    s.NtvMember = set.Contains(s.AccountId);
                    s.NtvAsked = true;
                }
            }
            Dbg.Line("in", "ntv_group", $"asked={accs.Count} members={set.Count}");
            _ntvNextCheck = 0;   // letters again at the next second
        });
    }

    private void NtvPromo()
    {
        var text = NtvPromoText();
        if (text.Length == 0)
            return;
        foreach (var p in Utilities.GetPlayers())
        {
            if (p is { IsValid: true, IsBot: false, IsHLTV: false } && St(p) is { } st && !st.NtvR && !st.NtvS && !st.NtvRanked)
                p.PrintToChat(text);
        }
    }

    private string NtvPromoText()
    {
        var name = NtvTags().Length > 0 ? $"put {ChatColors.Green}{NtvTags()[0]}{ChatColors.Default} in your Steam name" : "";
        var clan = NtvClanOn ? $"join our Steam group and equip the {ChatColors.Green}{_ntvTag}{ChatColors.Default} clan tag" : "";
        if (name.Length == 0 && clan.Length == 0)
            return "";
        var how = name.Length > 0 && clan.Length > 0 ? $"{name} {ChatColors.LightRed}OR{ChatColors.Default} {clan}" : name + clan;
        return $" {ChatColors.DarkRed}[PROMO]{ChatColors.Default} Promo bonus: {how}! ({ChatColors.Lime}!{NtvInfoCmd()}{ChatColors.Default})";
    }

    private string NtvInfoCmd()   // the name shown in the promo line; all names of the config work
    {
        var all = Ntv.InfoCommands.Split(new[] { ' ', ',' }, StringSplitOptions.RemoveEmptyEntries);
        return all.FirstOrDefault(c => c.Equals("promo", StringComparison.OrdinalIgnoreCase)) ?? all.FirstOrDefault() ?? "promo";
    }

    /// <summary>!freevip: his status + the two options with their kill money (chat lines)</summary>
    private void NtvInfo(CCSPlayerController? p)
    {
        if (p is not { IsValid: true, IsBot: false } || St(p) is not { } st)
            return;
        if (!NtvOn)
        {
            p.PrintToChat($" {ChatColors.DarkRed}[PROMO]{ChatColors.Default} The promo bonus by name / clan tag is not used on this server.");
            return;
        }
        if (st.NtvRanked)
        {
            p.PrintToChat($" {ChatColors.DarkRed}[PROMO]{ChatColors.Default} You have a rank on this server: its bonus counts. The promo bonus (name / clan tag) is only for players without a rank.");
            return;
        }
        var letters = NtvLetters(st);
        var how = st.NtvS && st.NtvR ? "name + clan tag" : st.NtvS ? "name" : "clan tag";   // never the letters S / R
        p.PrintToChat(letters.Length > 0
            ? $" {ChatColors.DarkRed}[PROMO]{ChatColors.Default} Promo bonus: {ChatColors.Lime}ACTIVE{ChatColors.Default} ({how}) - kill money {ChatColors.Lime}{NtvX(letters)}{ChatColors.Default}"
            : $" {ChatColors.DarkRed}[PROMO]{ChatColors.Default} Promo bonus: {ChatColors.Red}NOT ACTIVE{ChatColors.Default}");
        var n = 1;
        if (NtvTags().Length > 0)
            p.PrintToChat($" {ChatColors.Grey}Option {n++}:{ChatColors.Default} put {ChatColors.Green}{NtvTags()[0]}{ChatColors.Default} in your Steam name - kill money {ChatColors.Lime}{NtvX("s")}{ChatColors.Default}");
        if (NtvClanOn)
        {
            p.PrintToChat($" {ChatColors.Grey}Option {n++}:{ChatColors.Default} join our Steam group & equip the clan tag {ChatColors.Green}{_ntvTag}{ChatColors.Default} - kill money {ChatColors.Lime}{NtvX("r")}{ChatColors.Default}");
            if (st.NtvClan && !st.NtvR && st.NtvAsked)
                p.PrintToChat($" {ChatColors.Grey}You wear the clan tag, but our Steam group does not list you as a member yet.{ChatColors.Default}");
        }
        if (n > 2)
            p.PrintToChat($" {ChatColors.Grey}Both:{ChatColors.Default} kill money {ChatColors.Lime}{NtvX("rs")}{ChatColors.Default}. Only ONE of the two options is needed!");
    }

    /// <summary>!ip / !steam: the config lines in chat AND his console (copy from there)</summary>
    private static void NtvLines(CCSPlayerController? p, CommandInfo info, List<string> lines)
    {
        if (p is not { IsValid: true })
        {
            foreach (var l in lines)
                info.ReplyToCommand(l);
            return;
        }
        foreach (var l in lines)
        {
            p.PrintToChat($" {ChatColors.Green}{l}");
            p.PrintToConsole(l);
        }
    }

    private void OnTestNtvCmd(CCSPlayerController? caller, CommandInfo info)
    {
        if (caller != null)
            return;
        var what = info.ArgCount > 1 ? info.GetArg(1).ToLowerInvariant() : "";
        switch (what)
        {
            case "name":
                _ntvTestName = info.ArgCount > 2 ? info.ArgString[(info.ArgString.IndexOf(' ') + 1)..].Trim().Trim('"') : "";
                break;
            case "clan":
                _ntvTestClan = info.ArgCount > 2 && uint.TryParse(info.GetArg(2), NumberStyles.None, CultureInfo.InvariantCulture, out var id) ? id : 0;
                break;
            case "rank":
                _ntvTestRank = info.GetArg(2) == "1";
                break;
            case "off":
                _ntvTestName = null;
                _ntvTestClan = 0;
                _ntvTestRank = false;
                break;
            default:
                info.ReplyToCommand("uco_test_ntv name <text> | clan <group id> | rank 0/1 | off");
                return;
        }
        var bot = Utilities.GetPlayers().FirstOrDefault(p => p.IsBot && St(p) != null);
        var st = bot == null ? null : St(bot);
        if (bot != null && st != null && NtvOn)
            NtvCheck(bot, st);
        info.ReplyToCommand($"UCOLoader ntv: test name='{_ntvTestName}' clan={_ntvTestClan} bot={(bot == null ? "none" : bot.Slot.ToString(CultureInfo.InvariantCulture))} " +
                            $"letters='{NtvLetters(st)}' member={DbgLog.B(st?.NtvMember ?? false)} works={DbgLog.B(NtvOn)} names='{string.Join(",", _ntvNames)}' tag='{_ntvTag}' gid={_ntvGid}");
    }
}
