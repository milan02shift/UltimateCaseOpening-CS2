// Copied from LoadoutSkins CS2 (same authors, mln&Clody) for UCOLoader - the engine that hands out the items.
// CLIENT CRASH GUARD. Rebuilding a pawn's look (gloves, agent model) or swapping weapons while CS2 deletes and re-creates
// the round's entities can crash CS2 clients: gloves written on two pawns 0.23 s after a round restart were followed by a
// client time-out. So nothing of that runs in the QUIET window:
//   - while the game rules say a restart is coming (m_bGameRestart = mp_restartgame / warmup end), or from 1 s before
//     to QuietAfter s after the round restart time (m_flRestartRoundTime);
//   - QuietAfter s after round_prestart / round_start (also covers restarts without a restart time).
// A live change made in the window waits (per player, per slot) and runs right after it; the spawn look (gloves / agent)
// waits too. Music kit + pin are controller fields (no entity rebuild) and stay immediate.
using CounterStrikeSharp.API;
using CounterStrikeSharp.API.Core;
using MlnClody.Debug;

namespace UCOLoader;

public sealed partial class UCOLoader
{
    private const float QuietBefore = 1.0f;   // s before the round restart time
    private const float QuietAfter = 1.5f;    // s after a round change
    private float _quietUntil;                // game time (Server.CurrentTime)
    private CCSGameRulesProxy? _rulesProxy;

    private CCSGameRules? GameRules()
    {
        if (_rulesProxy is not { IsValid: true })
            _rulesProxy = Utilities.FindAllEntitiesByDesignerName<CCSGameRulesProxy>("cs_gamerules").FirstOrDefault();
        return _rulesProxy is { IsValid: true } ? _rulesProxy.GameRules : null;
    }

    /// <summary>true while CS2 is (about to be) re-creating the round's entities: no pawn look change, no weapon
    /// swap</summary>
    internal bool Quiet()
    {
        var now = Server.CurrentTime;
        if (now < _quietUntil)
            return true;
        var r = GameRules();
        if (r == null)
            return false;
        if (r.GameRestart)
            return true;
        var t = r.RestartRoundTime;
        return t > 0 && now >= t - QuietBefore && now < t + QuietAfter;
    }

    private void QuietRoundChange(string why)
    {
        _quietUntil = Server.CurrentTime + QuietAfter;
        Dbg.Line("fx", "quiet", $"why={why} until={_quietUntil:F2}");
    }

    /// <summary>live changes that waited for the quiet window (OnTick, cheap when nothing waits)</summary>
    private void RunWaitingLive()
    {
        if (_liveWaiting == 0 || Quiet())
            return;
        _liveWaiting = 0;
        foreach (var p in Utilities.GetPlayers())
        {
            if (St(p) is not { } st || st.LiveWait.Count == 0)
                continue;
            var list = st.LiveWait.ToList();
            st.LiveWait.Clear();
            foreach (var (team, key) in list)
            {
                Dbg.Line("fx", "live_run", $"u={DbgLog.U(p)} team={team} key={SlotKey.Name(key)}");
                ApplyNow(p, st, team, key);
            }
        }
    }

    private int _liveWaiting;
}
