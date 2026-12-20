// Trade offers in the game: the website writes ucw_announce "tradeinv" (uid = the offer, source =
// "give:ask:answerSecs:reviewSecs"); the receiver gets a chat line + a centre picture with a countdown and answers
// !yes / !no. The answer goes into ucw_trade.b_game (1 = yes at b_game_at -> reviewSecs on the website, 2 = no); no
// answer in time = no.

using System.Globalization;
using System.Net;
using CounterStrikeSharp.API;
using CounterStrikeSharp.API.Core;
using CounterStrikeSharp.API.Modules.Commands;
using CounterStrikeSharp.API.Modules.Utils;
using MlnClody.Debug;

namespace UCOLoader;

public sealed partial class UCOLoader
{
    private sealed record TradeAskRec(long Id, uint Account, string From, int Give, int Ask, int Review, double Until);

    /// <summary>per slot: the trade offer he must answer now</summary>
    private readonly TradeAskRec?[] _tradeAsk = new TradeAskRec?[65];

    private void RegisterTradeCommands()
    {
        AddCommand("css_yes", "UCO: yes to the trade offer you got (look at it on the website)", (p, _) => OnTradeAnswer(p, true));
        AddCommand("css_no", "UCO: no to the trade offer you got", (p, _) => OnTradeAnswer(p, false));
    }

    /// <summary>"tradeinv" from the website: ask him (chat + centre picture), the answer within the offer's answer
    /// time</summary>
    private void TradeAsk(CCSPlayerController p, AnnounceRow r)
    {
        var f = r.Source.Split(':');
        int N(int i, int d) => f.Length > i && int.TryParse(f[i], NumberStyles.Integer, CultureInfo.InvariantCulture, out var v) ? v : d;
        int give = N(0, 0), ask = N(1, 0), answer = Math.Clamp(N(2, 15), 5, 120), review = Math.Clamp(N(3, 120), 30, 900);
        var age = DateTimeOffset.UtcNow.ToUnixTimeSeconds() - r.Stamp;
        if (r.Uid <= 0 || age > answer + 5 || St(p) is not { AccountId: > 0 } st || st.AccountId != r.Account)
            return;   // too old (the website ended it already) or not his
        var rec = new TradeAskRec(r.Uid, r.Account, r.Player, give, ask, review, Now + Math.Max(3, answer - Math.Max(0, age)));
        _tradeAsk[p.Slot] = rec;
        p.PrintToChat(Chat($"{ChatColors.Lime}{r.Player}{ChatColors.Default} sent you a trade offer: gives {give} item{(give == 1 ? "" : "s")}, " +
                           $"wants {ask} of yours. Type {ChatColors.Gold}!yes{ChatColors.Default} to look at it on {Host()} " +
                           $"({review / 60} min) or {ChatColors.LightRed}!no{ChatColors.Default}."));
        TradeAskShow(p, rec);
        Dbg.Line("in", "trade_ask", $"u={DbgLog.U(p)} id={r.Uid} give={give} ask={ask} secs={rec.Until - Now:0}");
    }

    private void TradeAskShow(CCSPlayerController p, TradeAskRec rec)
    {
        var left = Math.Max(0, (int)Math.Ceiling(rec.Until - Now));
        CenterShow(p, "<font class='fontSize-l' color='#9fd356'>TRADE OFFER</font><br>" +
                      $"<font class='fontSize-m'>{WebUtility.HtmlEncode(rec.From)}</font><br>" +
                      $"<font class='fontSize-s'>gives {rec.Give} item{(rec.Give == 1 ? "" : "s")} - wants {rec.Ask} of yours</font><br>" +
                      "<font class='fontSize-m' color='#f2c94c'>!yes</font><font class='fontSize-s'> = look at it on the website</font>" +
                      "<font class='fontSize-s'> &nbsp; </font><font class='fontSize-m' color='#ff6b6b'>!no</font><br>" +
                      $"<font class='fontSize-m'>{left}</font>", 1.2);
    }

    /// <summary>every second: the countdown in the centre, no answer in time = no</summary>
    private void TradeAskTick()
    {
        for (var i = 0; i < _tradeAsk.Length; i++)
        {
            if (_tradeAsk[i] is not { } rec)
                continue;
            var p = Utilities.GetPlayerFromSlot(i);
            if (p is not { IsValid: true } || St(p) is not { } st || st.AccountId != rec.Account)
            {
                _tradeAsk[i] = null;
                continue;
            }
            if (Now >= rec.Until)
            {
                _tradeAsk[i] = null;
                TradeAnswerWrite(rec, 2);
                p.PrintToChat(Chat($"No answer - the trade offer from {ChatColors.Lime}{rec.From}{ChatColors.Default} is declined."));
                Dbg.Line("dec", "trade_answer", $"u={DbgLog.U(p)} id={rec.Id} yes=0 why=timeout");
                continue;
            }
            TradeAskShow(p, rec);
        }
    }

    private void OnTradeAnswer(CCSPlayerController? p, bool yes)
    {
        if (p is not { IsValid: true } || p.IsBot || p.Slot < 0 || p.Slot >= _tradeAsk.Length)
            return;
        if (_tradeAsk[p.Slot] is not { } rec || Now >= rec.Until)
        {
            p.PrintToChat(Chat("You have no trade offer to answer now."));
            return;
        }
        _tradeAsk[p.Slot] = null;
        TradeAnswerWrite(rec, yes ? 1 : 2);
        if (yes)
        {
            CenterShow(p, "<font class='fontSize-l' color='#9fd356'>TRADE OFFER</font><br>" +
                          $"<font class='fontSize-m'>open {WebUtility.HtmlEncode(Host())} - Trade</font><br>" +
                          $"<font class='fontSize-s'>look at every item, then Accept ({rec.Review / 60} min)</font>", 6);
            p.PrintToChat(Chat($"Open {ChatColors.Lime}{Host()}{ChatColors.Default} - Trade within {rec.Review / 60} min, look at every item, " +
                               "then Accept. Steam overlay (Shift+Tab) -> web browser."));
        }
        else
        {
            CenterShow(p, "<font class='fontSize-m' color='#ff6b6b'>Trade offer declined</font>", 2);
            p.PrintToChat(Chat($"You declined the trade offer from {ChatColors.Lime}{rec.From}{ChatColors.Default}."));
        }
        Dbg.Line("in", "trade_answer", $"u={DbgLog.U(p)} id={rec.Id} yes={(yes ? 1 : 0)}");
    }

    /// <summary>his answer into the offer (only while it waits for one: a conditional write on the website's own
    /// row)</summary>
    private void TradeAnswerWrite(TradeAskRec rec, int answer)
    {
        if (_db == null)
            return;
        _db.Queue(_db.NewWrite(rec.Account, "trade_answer")
            .Add("UPDATE ucw_trade SET b_game = @g, b_game_at = @t, touched = @t WHERE id = @id AND b = @a AND state = 0 AND b_game = 0",
                ("@g", answer), ("@t", DateTimeOffset.UtcNow.ToUnixTimeSeconds()), ("@id", rec.Id), ("@a", rec.Account)));
    }
}
