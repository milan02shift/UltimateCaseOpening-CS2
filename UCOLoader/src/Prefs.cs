// !ucochat / !ucosound: the player who types it switches the UCO item chat lines / item sounds on and off FOR HIMSELF,
// everybody else keeps them. Both are ON by default.
//  - chat off  = no lines about case openings, Trade Ups, gifts and other players' match end drops. His OWN match end
//    drop / Care Package line stays (CS2 has no drop screen), and so do kill money, activity, rank up, trade offers,
//    command answers
//  - sound off = no match end drop sounds, no red / knife / gloves opening sound, no gift sound, no rank up sound
//  - remembered: uc_players.chat_off / sound_off (website schema 22), written through the queue
using CounterStrikeSharp.API;
using CounterStrikeSharp.API.Core;
using CounterStrikeSharp.API.Modules.Commands;
using CounterStrikeSharp.API.Modules.Utils;
using MlnClody.Debug;

namespace UCOLoader;

public sealed partial class UCOLoader
{
    private void RegisterPrefCommands()
    {
        AddCommand("css_ucochat", "UCO: item chat lines (case openings, Trade Ups, gifts, drops) on / off, only for you", (p, _) => TogglePref(p, sound: false));
        AddCommand("css_ucosound", "UCO: item sounds (drops, Covert items, knives, gloves) on / off, only for you", (p, _) => TogglePref(p, sound: true));
        AddCommand("uco_test_pref", "UCO TEST (server console / rcon only): uco_test_pref <userid> chat|sound - like !ucochat / !ucosound of that player", OnTestPrefCmd);
    }

    private void TogglePref(CCSPlayerController? p, bool sound)
    {
        if (p is not { IsValid: true } || St(p) is not { } st)
            return;
        if (!st.Loaded)
        {
            p.PrintToChat(Chat("Your settings are still loading - try again in a moment."));   // never write over what was not read
            return;
        }
        var now = Now;
        if (now < st.PrefNext)
            return;   // a bound key held down: one change per second
        st.PrefNext = now + 1;
        if (sound)
            st.SoundOff = !st.SoundOff;
        else
            st.ChatOff = !st.ChatOff;
        st.PrefsAt = Math.Max(st.PrefsAt + 1, DateTimeOffset.UtcNow.ToUnixTimeSeconds());
        if (_db is { HasPrefs: true })
        {
            // his own choice, absolute: the newest one wins, also when an older write lands later
            _db.Queue(_db.NewWrite(st.AccountId, "pref")
                .Add("UPDATE uc_players SET chat_off = @c, sound_off = @s, prefs_at = @t WHERE account_id = @a AND prefs_at <= @t",
                    ("@c", st.ChatOff ? 1 : 0), ("@s", st.SoundOff ? 1 : 0), ("@t", st.PrefsAt), ("@a", st.AccountId)));
        }
        var cmd = sound ? "!ucosound" : "!ucochat";
        var what = sound ? "sounds" : "chat lines";
        var about = sound ? "drops, Covert items, knives and gloves" : "case openings, Trade Ups, gifts and drops of other players";
        var off = sound ? st.SoundOff : st.ChatOff;
        p.PrintToChat(Chat(off
            ? $"UCO {what} {ChatColors.Red}OFF{ChatColors.Default} for you ({about}). Type {ChatColors.Lime}{cmd}{ChatColors.Default} to turn them on."
            : $"UCO {what} {ChatColors.Lime}ON{ChatColors.Default} for you ({about}). Type {ChatColors.Lime}{cmd}{ChatColors.Default} to turn them off."));
        Dbg.Line("fx", "pref", $"c={st.Slot} a={st.AccountId} chat_off={DbgLog.B(st.ChatOff)} sound_off={DbgLog.B(st.SoundOff)} saved={DbgLog.B(_db is { HasPrefs: true })}");
    }

    /// <summary>an item chat line about <paramref name="about"/> (account, 0 = somebody) for everybody who wants
    /// them</summary>
    private int ItemLineAll(string line, uint about = 0)
    {
        var n = 0;
        foreach (var p in Utilities.GetPlayers())
        {
            if (p is not { IsValid: true, IsBot: false, IsHLTV: false } || !WantsItemLine(p, about))
                continue;
            p.PrintToChat(line);
            n++;
        }
        return n;
    }

    /// <summary>his chat lines are on, or the line is about his own match end drop</summary>
    private bool WantsItemLine(CCSPlayerController p, uint own = 0) =>
        St(p) is not { ChatOff: true } st || (own != 0 && st.AccountId == own);

    private void OnTestPrefCmd(CCSPlayerController? caller, CommandInfo info)
    {
        if (caller != null)
            return;   // server console / rcon only
        if (info.ArgCount < 3 || !int.TryParse(info.GetArg(1), out var uid) || Utilities.GetPlayerFromUserid(uid) is not { IsValid: true } p ||
            St(p) is not { } st || info.GetArg(2) is not ("chat" or "sound"))
        {
            info.ReplyToCommand("uco_test_pref <userid> chat|sound");
            return;
        }
        TogglePref(p, info.GetArg(2) == "sound");
        info.ReplyToCommand($"UCO: {p.PlayerName} chat {(st.ChatOff ? "OFF" : "ON")}, sound {(st.SoundOff ? "OFF" : "ON")}");
    }
}
