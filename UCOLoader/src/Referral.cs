// Invite codes in the game: every minute the humans on T / CT go to the database; an inviter who plays with a player he
// invited gets ReferralMatchBonus once per this server's match (ucw_ref_match decides - UcoDb.QueueReferral). The code,
// the first bonuses and the rules who may enter a code = the website.

using CounterStrikeSharp.API;
using CounterStrikeSharp.API.Core;
using CounterStrikeSharp.API.Modules.Utils;
using MlnClody.Debug;

namespace UCOLoader;

public sealed partial class UCOLoader
{
    private double _nextRef;
    private bool _refBusy;

    /// <summary>test (server console / rcon only): the same database step for given accounts, without two humans
    /// here</summary>
    private void OnTestReferralCmd(CCSPlayerController? caller, CounterStrikeSharp.API.Modules.Commands.CommandInfo info)
    {
        if (caller != null || _db == null)
            return;
        var accs = new List<uint>();
        for (var i = 1; i < info.ArgCount; i++)
        {
            if (uint.TryParse(info.GetArg(i), out var a) && a > 0)
                accs.Add(a);
        }
        _db.QueueReferral(accs, Math.Round(Config.ReferralMatchBonus, 2), Config.MaxBalance, Config.LogTransactions, paid =>
        {
            var text = paid == null ? "nothing (off / db)" : paid.Count == 0 ? "nothing new this match"
                : string.Join(", ", paid.Select(x => $"{x.Inviter}<-{x.Invitee} +{x.Amount:0.##}"));
            Server.PrintToConsole($"[UCO] test referral: {text}");
            Dbg.Line("st", "referral_test", text);
        });
    }

    private void ReferralTick(double now)
    {
        if (now < _nextRef || _refBusy || _db == null || Config.ReferralMatchBonus <= 0)
            return;
        _nextRef = now + 60;
        var here = new List<uint>();
        foreach (var p in Utilities.GetPlayers())
        {
            if (p is { IsValid: true, IsBot: false } && p.TeamNum is 2 or 3 && St(p) is { Loaded: true, AccountId: > 0 } st)
                here.Add(st.AccountId);
        }
        if (here.Count < 2)
            return;
        _refBusy = true;
        var amount = Math.Round(Config.ReferralMatchBonus, 2);
        _db.QueueReferral(here, amount, Config.MaxBalance, Config.LogTransactions, paid =>
        {
            _refBusy = false;
            if (paid == null)
                return;
            foreach (var (inviter, invitee, amt) in paid)
            {
                CCSPlayerController? pi = null, pe = null;
                foreach (var p in Utilities.GetPlayers())
                {
                    if (St(p) is not { } s)
                        continue;
                    if (s.AccountId == inviter)
                        pi = p;
                    else if (s.AccountId == invitee)
                        pe = p;
                }
                if (pi != null && St(pi) is { } sti)
                {
                    sti.Balance = AddTo(sti.Balance, amt);
                    pi.PrintToChat(Chat($"{ChatColors.Lime}+${amt:0.##}{ChatColors.Default}: you play with {ChatColors.Lime}{pe?.PlayerName ?? "a friend"}" +
                                        $"{ChatColors.Default}, who you invited (once per match)."));
                }
                Dbg.Line("st", "referral_match", $"inviter={inviter} invitee={invitee} d={amt:0.##}");
            }
        });
    }
}
