// StatTrak +1 on kills. A kill of an enemy PLAYER with his own StatTrak gun or knife:
//  - the number on the weapon in his hand goes up at once (the CS2 client draws "kill eater" live: the native attribute
//    set notifies the network itself; m_AttributeManager is marked changed too);
//  - our cached loadout item view gets the same number (the next spawn builds the weapon with it);
//  - uc_items.stattrak = stattrak + 1 (RELATIVE write; only while the row is still his and StatTrak).
// Nothing for: bots, teammates, himself, grenades / fire / C4, a weapon another player owns (the weapon carries the
// owner's account), a weapon that is not his UCO item. TEST ONLY: uco_test_st_bots 1 = bot victims count.
using CounterStrikeSharp.API;
using CounterStrikeSharp.API.Core;
using CounterStrikeSharp.API.Modules.Cvars;
using MlnClody.Debug;

namespace UCOLoader;

public sealed partial class UCOLoader
{
    public FakeConVar<int> TestStBots = new("uco_test_st_bots", "TEST ONLY: kills of bots count for StatTrak (0 = off, like CS2)", 0);

    /// <summary>kills that never count (the weapon in his hand did not make them). The Zeus counts: CS2 has StatTrak Zeus
    /// skins</summary>
    private static readonly HashSet<string> StSkipWeapons = new(StringComparer.OrdinalIgnoreCase)
    {
        "hegrenade", "inferno", "molotov", "incgrenade", "flashbang", "smokegrenade", "decoy", "planted_c4", "c4",
        "world", "worldent", "prop_exploding_barrel", "trigger_hurt", "env_explosion", "point_hurt", "",
    };

    private void StatTrakKill(CCSPlayerController killer, CCSPlayerController victim, PlayerState st, string weapon)
    {
        var u = DbgLog.U(killer);
        if (victim.IsBot && TestStBots.Value <= 0)
        {
            Dbg.Line("dec", "st_skip", $"u={u} why=bot_victim");
            return;
        }
        if (StSkipWeapons.Contains(weapon))
        {
            Dbg.Line("dec", "st_skip", $"u={u} why=weapon w={DbgLog.Q(weapon)}");
            return;
        }
        var w = killer.PlayerPawn.Value?.WeaponServices?.ActiveWeapon.Value;
        if (w is not { IsValid: true })
        {
            Dbg.Line("dec", "st_skip", $"u={u} why=no_weapon w={DbgLog.Q(weapon)}");
            return;
        }
        var item = w.AttributeManager.Item;
        var def = item.ItemDefinitionIndex;
        var knife = IsKnife(def);
        if (knife != (weapon.Contains("knife", StringComparison.OrdinalIgnoreCase) || weapon.Contains("bayonet", StringComparison.OrdinalIgnoreCase)))
        {
            Dbg.Line("dec", "st_skip", $"u={u} why=not_in_hand w={DbgLog.Q(weapon)} def={def}");
            return;
        }
        var team = killer.TeamNum;
        var c = Resolve(st, team, knife ? SlotKey.Knife : def);
        if (c == null || !c.StatTrak || c.SourceId <= 0 || c.Def != def || item.AccountID != st.AccountId || item.ItemID == 0)
        {
            Dbg.Line("dec", "st_skip", $"u={u} why=not_his_st def={def} choice={c?.Def ?? 0} st={DbgLog.B(c?.StatTrak ?? false)} " +
                                       $"uid={c?.SourceId ?? 0} acc={item.AccountID}");
            return;
        }
        if (_db == null || _setAttr == null)
            return;
        c.StCount++;
        var bits = IntBits(c.StCount);
        SetAttr(item.NetworkedDynamicAttributes, "kill eater", bits);
        SetAttr(item.AttributeList, "kill eater", bits);
        Utilities.SetStateChanged(w, "CEconEntity", "m_AttributeManager");
        // our loadout answer for that slot: same number, so the next spawn's weapon shows it (no rebuild)
        var cached = 0;
        foreach (var ((t, _), (_, ptr, built)) in st.Items)
        {
            if (t != team || ptr == nint.Zero || built.SourceId != c.SourceId)
                continue;
            var iv = new CEconItemView(ptr);
            if (iv.ItemDefinitionIndex != def)
                continue;
            SetAttr(iv.NetworkedDynamicAttributes, "kill eater", bits);
            SetAttr(iv.AttributeList, "kill eater", bits);
            built.StCount = c.StCount;   // the item keeps its id (not "changed")
            cached++;
        }
        var job = _db.NewWrite(st.AccountId, "st");
        job.Uid = c.SourceId;
        job.Add("UPDATE uc_items SET stattrak = stattrak + 1 WHERE uid = @u AND account_id = @a AND stattrak >= 0",
            ("@u", c.SourceId), ("@a", st.AccountId));
        _db.Queue(job);
        Dbg.Line("fx", "stattrak", $"u={u} uid={c.SourceId} def={def} n={c.StCount} cached={cached} w={DbgLog.Q(weapon)} victim_bot={DbgLog.B(victim.IsBot)}");
    }
}
