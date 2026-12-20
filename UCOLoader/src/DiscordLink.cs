// Discord link in the game: one command, !dcverify
//  - !dcverify       = a code (10 min) to type on the server's Discord: /verify CODE (ucw_dc_code side 1, through the
//                    write queue)
//  - !dcverify CODE  = the code the player got in Discord (/verify): written to ucw_dc_typed, the website's Discord bot
//                    finishes the link (money, role) and answers with a chat line (ucw_announce "dclinked" / "dcrefused")
//  - linked + on that Discord = kill money + DiscordKillBonus (Economy.Multiplier); "dcin" / "dcout" lines from the bot
//    switch it on / off live, the player load reads it (ucw_dc_link.in_guild)
// The money, the role, who invited whom = the website (lib/DcLink.php, bin/discord_bot.php).

using System.Security.Cryptography;
using CounterStrikeSharp.API.Core;
using CounterStrikeSharp.API.Modules.Commands;
using CounterStrikeSharp.API.Modules.Utils;

namespace UCOLoader;

public sealed partial class UCOLoader
{
    private const string DcAbc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";   // no 0 / O / 1 / I (the website's codes)
    private readonly double[] _dcNext = new double[65];

    private void RegisterDiscordCommands()
    {
        AddCommand("css_dcverify", "UCO: link your Discord - !dcverify = a code for our Discord (/verify CODE), !dcverify CODE = the code from our Discord",
            (p, info) =>
            {
                if (info.ArgString.Trim().Length == 0)
                    OnDiscordCmd(p);
                else
                    OnVerifyCmd(p, info);
            });
    }

    private string DcKillX() => Config.DiscordKillBonus.ToString("0.##", System.Globalization.CultureInfo.InvariantCulture);

    private string DcWhere() => Config.DiscordUrl.Length > 0 ? $" ({ChatColors.Lime}{Config.DiscordUrl}{ChatColors.Default})" : "";

    /// <summary>his state ready for a Discord command (loaded, the website has the tables, not spamming)</summary>
    private PlayerState? DcCheck(CCSPlayerController? p)
    {
        if (p is not { IsValid: true, IsBot: false } || St(p) is not { } st)
            return null;
        if (!st.Loaded || st.AccountId == 0 || _db is not { Ready: true })
        {
            p.PrintToChat(Chat("Your data is still loading - try again in a moment."));
            return null;
        }
        if (!_db.HasDiscord)
        {
            p.PrintToChat(Chat("Discord linking is not set up on this server yet."));
            return null;
        }
        if (Now < _dcNext[p.Slot])
        {
            p.PrintToChat(Chat("Wait a few seconds."));
            return null;
        }
        _dcNext[p.Slot] = Now + 5;
        return st;
    }

    private void OnDiscordCmd(CCSPlayerController? p)
    {
        if (DcCheck(p) is not { } st || p == null)
            return;
        if (st.DcLinked)
        {
            p.PrintToChat(Chat(st.Discord
                ? $"Your Discord is linked: kill money {ChatColors.Lime}+x{DcKillX()}{ChatColors.Default} always, +1 case at night (00:00 - 07:59). Invite friends with /invite in Discord."
                : $"Your Discord is linked, but you are not on our Discord now{DcWhere()} - come back for kill money +x{DcKillX()}."));
            return;
        }
        var code = string.Concat(Enumerable.Range(0, 6).Select(_ => DcAbc[RandomNumberGenerator.GetInt32(DcAbc.Length)]));
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        _db!.Queue(_db.NewWrite(st.AccountId, "dc_code")
            .Add("DELETE FROM ucw_dc_code WHERE side = 1 AND account_id = @a", ("@a", st.AccountId))
            .Add("INSERT IGNORE INTO ucw_dc_code (code, side, account_id, discord_id, dname, made) VALUES (@c, 1, @a, 0, '', @t)",
                ("@c", code), ("@a", st.AccountId), ("@t", now)));
        p.PrintToChat(Chat($"Your Discord code: {ChatColors.Gold}{code}{ChatColors.Default} (10 min) - type {ChatColors.Lime}/verify {code}{ChatColors.Default} in our Discord{DcWhere()}."));
        Dbg.Line("dec", "dc_code", $"c={p.Slot} a={st.AccountId}");
    }

    private void OnVerifyCmd(CCSPlayerController? p, CommandInfo info)
    {
        var code = new string(info.ArgString.Where(char.IsAsciiLetterOrDigit).Select(char.ToUpperInvariant).ToArray());
        if (p is { IsValid: true, IsBot: false } && (code.Length is < 4 or > 12))
        {
            p.PrintToChat(Chat($"Type {ChatColors.Lime}!dcverify CODE{ChatColors.Default} - the code you get with /verify in our Discord{DcWhere()}."));
            return;
        }
        if (DcCheck(p) is not { } st || p == null)
            return;
        if (st.DcLinked)
        {
            p.PrintToChat(Chat("Your Discord is already linked."));
            return;
        }
        _db!.Queue(_db.NewWrite(st.AccountId, "dc_typed")
            .Add("INSERT INTO ucw_dc_typed (account_id, code, at, done) VALUES (@a, @c, @t, 0)",
                ("@a", st.AccountId), ("@c", code), ("@t", DateTimeOffset.UtcNow.ToUnixTimeSeconds())));
        p.PrintToChat(Chat("Checking the code ..."));
        Dbg.Line("dec", "dc_typed", $"c={p.Slot} a={st.AccountId}");
    }

    /// <summary>the Discord bot's chat lines for one player (Economy.AnnounceLine)</summary>
    private void DiscordLine(CCSPlayerController? who, AnnounceRow r)
    {
        var st = who != null ? St(who) : null;
        switch (r.Kind)
        {
            case "dclinked":
                if (st != null)
                    (st.DcLinked, st.Discord) = (true, true);
                who?.PrintToChat(Chat($"{ChatColors.Lime}Discord linked{ChatColors.Default} ({r.Player}): {r.Source}"));
                break;
            case "dcrefused":
                who?.PrintToChat(Chat($"Discord: {r.Source}"));
                break;
            case "dcin":
                if (st != null)
                    (st.DcLinked, st.Discord) = (true, true);
                who?.PrintToChat(Chat(r.Source));
                break;
            case "dcout":
                if (st != null)
                    st.Discord = false;
                who?.PrintToChat(Chat(r.Source));
                break;
            case "dcinvited":
                who?.PrintToChat(Chat($"{ChatColors.Lime}{r.Player}{ChatColors.Default} linked his game with your Discord invite" +
                                      (r.Source.Length > 0 ? $": {ChatColors.Lime}{r.Source}" : ".")));
                break;
            case "dcnote":   // why a Discord invite did not count (to the joined player: no name; to the inviter: his friend's name)
                who?.PrintToChat(Chat(r.Player.Length > 0 ? $"{r.Player} {r.Source}" : r.Source));
                break;
        }
    }
}
