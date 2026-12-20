// Copied from LoadoutSkins CS2 (same authors, mln&Clody) for UCOLoader - the engine that hands out the items.
// A change on the website shows right away - weapon / knife re-given (the game builds it again through GetItemInLoadout),
// gloves refreshed, agent model swapped, music kit + pin set. "Default" for the agent comes back at the next spawn.
// A live change that cannot be clean plays the FULL DRAW animation once (no half animation, no blink). Removing the
// weapon and giving the new one a frame later leaves one frame without a weapon = the game starts another draw, then
// switches again. So it all happens in ONE frame: engine drop of the old one, new one given, engine select (holster +
// deploy), old one deleted -> the client only sees "active weapon = the new one" and plays its normal deploy from the
// start (see Regive).
// Weapon state stays: clip, reserve (never more than before), silencer, burst mode.
using CounterStrikeSharp.API;
using CounterStrikeSharp.API.Core;
using CounterStrikeSharp.API.Core.Attributes.Registration;
using CounterStrikeSharp.API.Modules.Commands;
using CounterStrikeSharp.API.Modules.Cvars;
using CounterStrikeSharp.API.Modules.Memory;
using CounterStrikeSharp.API.Modules.Utils;
using MlnClody.Debug;

namespace UCOLoader;

public sealed partial class UCOLoader
{
    private void ApplyNow(CCSPlayerController p, PlayerState st, int team, int key)
    {
        if (key == SlotKey.Spray)
            return;   // graffiti: the next spray uses the new one (nothing to put on him)
        if (key == SlotKey.Music)
        {
            ApplyMusic(p, st, true);
            return;
        }
        if (key == SlotKey.Pin)
        {
            ApplyPin(p, st, true);
            return;
        }
        if (Quiet())
        {
            // round change in progress: no weapon swap / gloves / agent now (client crash guard, Quiet.cs)
            if (st.LiveWait.Add((team, key)))
                _liveWaiting++;
            Dbg.Line("fx", "live_wait", $"u={DbgLog.U(p)} team={team} key={SlotKey.Name(key)}");
            return;
        }
        var pawn = p.PlayerPawn.Value;
        if (!_hooked || pawn is not { IsValid: true } || !p.PawnIsAlive || p.TeamNum != team)
        {
            // the reason is in the log; dead / other side = his next spawn shows it (that is right)
            var why = !_hooked ? "nohook" : pawn is not { IsValid: true } ? "nopawn" : !p.PawnIsAlive ? "dead" : "side";
            Dbg.Line("fx", "live_skip", $"u={DbgLog.U(p)} team={team} his_team={p.TeamNum} key={SlotKey.Name(key)} why={why}");
            return;
        }
        Dbg.Line("fx", "live_apply", $"u={DbgLog.U(p)} team={team} key={SlotKey.Name(key)}");
        switch (key)
        {
            case SlotKey.Knife:
                RegiveKnife(p, pawn);
                break;
            case SlotKey.Gloves:
                GlovesNow(p, st, pawn);
                break;
            case SlotKey.Agent:
                ApplyAgent(p, st, pawn);
                break;
            default:
                RegiveWeapon(p, pawn, key);
                break;
        }
    }

    private static bool IsKnife(int def) => Catalog.IsDefaultKnife(def) || def is >= 500 and < 600;

    private void RegiveWeapon(CCSPlayerController p, CCSPlayerPawn pawn, int def)
    {
        var ws = pawn.WeaponServices;
        if (ws == null || !_catalog.Weapons.TryGetValue(def, out var info))
            return;
        CBasePlayerWeapon? target = null;
        foreach (var h in ws.MyWeapons)
        {
            var w = h.Value;
            if (w is { IsValid: true } && w.AttributeManager.Item.ItemDefinitionIndex == def)
            {
                target = w;
                break;
            }
        }
        if (target == null)
            return;   // he does not carry it - he gets it the next time the game hands it out
        Regive(p, target, info.Class, true);
    }

    private void RegiveKnife(CCSPlayerController p, CCSPlayerPawn pawn)
    {
        var ws = pawn.WeaponServices;
        if (ws == null)
            return;
        foreach (var h in ws.MyWeapons)
        {
            var w = h.Value;
            if (w is { IsValid: true } && IsKnife(w.AttributeManager.Item.ItemDefinitionIndex))
            {
                Regive(p, w, p.TeamNum == Team.T ? "weapon_knife_t" : "weapon_knife", false);
                return;
            }
        }
    }

    // Everything in ONE frame:
    //  - GiveNamedItem only puts the new one into his inventory when that slot is free; a deleted entity frees the slot
    //    only at the end of the frame -> the old one is first DROPPED by the engine (that detaches it at once);
    //  - the "weapon_switch <class>" command picks the FIRST weapon of that class = the old one -> the engine's select
    //    function is called directly (holster old, deploy new = the normal full draw);
    //  - then the dropped old one is deleted. The client only sees "active weapon = the new one", never empty hands.
    // Both functions are vtable indexes from gamedata. Without them (or for the C4: a drop tells the team "bomb dropped")
    // the old way runs: delete now, give + select next frame (one frame with empty hands).
    private void Regive(CCSPlayerController p, CBasePlayerWeapon old, string cls, bool ammo)
    {
        var u = DbgLog.U(p);
        var pawn = p.PlayerPawn.Value;
        var ws = pawn?.WeaponServices;
        if (pawn == null || ws == null)
            return;
        var active = ws.ActiveWeapon.Raw == old.EntityHandle.Raw;
        var state = ammo ? WState.Of(old) : null;
        var oldAttrs = Dbg.V ? AttrsText(old) : "";
        if (_dropIndex < 0 || _selectIndex < 0 || cls == "weapon_c4" || !Drop(ws, old, pawn))
        {
            RegiveLate(p, old, cls, state, active, u);
            return;
        }
        var ptr = p.GiveNamedItem(cls);
        var w = ptr == nint.Zero ? null : new CCSWeaponBase(ptr);
        if (w == null || w.OwnerEntity.Raw != pawn.EntityHandle.Raw)
        {
            // should not happen: keep the dropped old one at his feet (he picks it up by walking over it)
            Dbg.Warn("regive_fail", $"u={u} cls={cls} given={DbgLog.B(w != null)}");
            w?.Remove();
            return;
        }
        state?.ApplyTo(w);   // exactly what he had: never more ammo
        var selected = active && Select(ws, w);
        old.Remove();
        if (Dbg.V)
            Dbg.LineV("fx", "regive_attrs", $"u={u} cls={cls} ent={w.Index} id={w.AttributeManager.Item.ItemID} old={oldAttrs} new={AttrsText(w)}");
        Dbg.Line("fx", "regive", $"u={u} cls={cls} def={w.AttributeManager.Item.ItemDefinitionIndex} active={DbgLog.B(active)} " +
                                 $"selected={DbgLog.B(selected)} clip={w.Clip1} reserve={w.ReserveAmmo[0]}");
        if (active && !selected)
            SwitchNextFrame(p, w, u);
    }

    /// <summary>the old way: delete now, give next frame (slot free then), put it into his hand if it was there</summary>
    private void RegiveLate(CCSPlayerController p, CBasePlayerWeapon old, string cls, WState? state, bool active, string u)
    {
        old.Remove();
        Server.NextFrame(() =>
        {
            if (!p.IsValid || !p.PawnIsAlive || p.PlayerPawn.Value?.WeaponServices is not { } ws)
                return;
            var ptr = p.GiveNamedItem(cls);
            if (ptr == nint.Zero)
            {
                Dbg.Warn("regive_fail", $"u={u} cls={cls} late=1");
                return;
            }
            var w = new CCSWeaponBase(ptr);
            state?.ApplyTo(w);
            var selected = active && (ws.ActiveWeapon.Raw == w.EntityHandle.Raw || Select(ws, w));
            Dbg.Line("fx", "regive", $"u={u} cls={cls} late=1 active={DbgLog.B(active)} selected={DbgLog.B(selected)}");
            if (active && !selected)
                SwitchNextFrame(p, w, u);
        });
    }

    /// <summary>last resort: the game's own command (finds the new one once the old one is gone)</summary>
    private void SwitchNextFrame(CCSPlayerController p, CCSWeaponBase w, string u)
    {
        Server.NextFrame(() =>
        {
            if (!p.IsValid || !w.IsValid || !p.PawnIsAlive)
                return;
            p.ExecuteClientCommandFromServer("weapon_switch " + w.DesignerName);
            Dbg.Line("fx", "regive_switch", $"u={u} in_hand={DbgLog.B(p.PlayerPawn.Value?.WeaponServices?.ActiveWeapon.Raw == w.EntityHandle.Raw)}");
        });
    }

    private VirtualFunctionVoid<nint, nint, nint, nint>? _dropFn;
    private VirtualFunctionWithReturn<nint, nint, int, bool>? _selectFn;

    /// <summary>engine drop (CCSPlayer_WeaponServices vtable): detaches the weapon from him right now, no throw.
    /// If it was in his hand the engine selects his next best weapon (all inside this frame, the client never sees
    /// it).</summary>
    private bool Drop(CPlayer_WeaponServices ws, CBasePlayerWeapon w, CCSPlayerPawn pawn)
    {
        try
        {
            // every player's weapon services is a CCSPlayer_WeaponServices = one vtable -> made once
            _dropFn ??= new VirtualFunctionVoid<nint, nint, nint, nint>(ws.Handle, _dropIndex);
            _dropFn.Invoke(ws.Handle, w.Handle, 0, 0);
        }
        catch (Exception e)
        {
            Dbg.Err("drop", $"err={DbgLog.Q(e.Message)}");
            return false;
        }
        return w.OwnerEntity.Raw != pawn.EntityHandle.Raw;
    }

    /// <summary>engine select (CCSPlayer_WeaponServices vtable, the function "weapon_switch" calls): holsters the weapon
    /// in his hand and deploys the new one. True when the new one is in his hand afterwards.</summary>
    private bool Select(CPlayer_WeaponServices ws, CBasePlayerWeapon w)
    {
        try
        {
            _selectFn ??= new VirtualFunctionWithReturn<nint, nint, int, bool>(ws.Handle, _selectIndex);
            _selectFn.Invoke(ws.Handle, w.Handle, 0);
        }
        catch (Exception e)
        {
            Dbg.Err("select", $"err={DbgLog.Q(e.Message)}");
            return false;
        }
        return ws.ActiveWeapon.Raw == w.EntityHandle.Raw;
    }

    /// <summary>clip, reserve (never more than he had), silencer, burst mode.</summary>
    private sealed record WState(int Clip, int Reserve, bool Silencer, bool Burst, CSWeaponMode Mode)
    {
        public static WState Of(CBasePlayerWeapon from)
        {
            var f = new CCSWeaponBase(from.Handle);
            return new WState(f.Clip1, f.ReserveAmmo[0], f.SilencerOn, f.BurstMode, f.WeaponMode);
        }

        public void ApplyTo(CCSWeaponBase to)
        {
            if (to.Clip1 != Clip || to.ReserveAmmo[0] != Reserve)
            {
                to.Clip1 = Clip;
                to.ReserveAmmo[0] = Reserve;
                Utilities.SetStateChanged(to, "CBasePlayerWeapon", "m_iClip1");
                Utilities.SetStateChanged(to, "CBasePlayerWeapon", "m_pReserveAmmo");
            }
            if (to.SilencerOn != Silencer || to.BurstMode != Burst || to.WeaponMode != Mode)
            {
                to.SilencerOn = Silencer;
                to.BurstMode = Burst;
                to.WeaponMode = Mode;
                Utilities.SetStateChanged(to, "CCSWeaponBase", "m_bSilencerOn");
                Utilities.SetStateChanged(to, "CCSWeaponBase", "m_bBurstMode");
                Utilities.SetStateChanged(to, "CCSWeaponBase", "m_weaponMode");
            }
        }
    }

    /// <summary>gloves change: re-give the weapon in hand (same item) so the new gloves come in with one full draw.
    /// Only knives and guns of our catalog (no grenades / C4 / medi-shot) and only the player's own or a default item
    /// (never replace a weapon he picked up from somebody else).</summary>
    private void Redraw(CCSPlayerController p, CCSPlayerPawn pawn)
    {
        var ws = pawn.WeaponServices;
        if (ws?.ActiveWeapon.Value is not { IsValid: true } w)
        {
            Dbg.Line("fx", "redraw_skip", $"u={DbgLog.U(p)} why=no_active");
            return;
        }
        var it = w.AttributeManager.Item;
        var def = it.ItemDefinitionIndex;
        var st = St(p);
        if (st == null || (it.ItemID != 0 && it.AccountID != st.AccountId))
        {
            Dbg.Line("fx", "redraw_skip", $"u={DbgLog.U(p)} why=foreign def={def} acc={it.AccountID}");
            return;
        }
        if (IsKnife(def))
            Regive(p, w, p.TeamNum == Team.T ? "weapon_knife_t" : "weapon_knife", false);
        else if (_catalog.Weapons.TryGetValue(def, out var info) && info.Category is "secondary" or "smg" or "rifle" or "sniper" or "heavy" or "equipment" && def != 57)
            Regive(p, w, info.Class, true);
        else
            Dbg.Line("fx", "redraw_skip", $"u={DbgLog.U(p)} why=class def={def}");
    }

    /// <summary>weapon in hand drawn again AFTER the hands are off (HideHands sets 1 after GlovesStep): the client builds
    /// the first-person arms when the weapon is drawn, so without a new draw he keeps seeing the default gloves</summary>
    private void RedrawLater(CCSPlayerController p, CCSPlayerPawn pawn)
    {
        AddTimer(GlovesStep + 0.1f, () =>
        {
            if (!pawn.IsValid || !p.IsValid || !p.PawnIsAlive || p.PlayerPawn.Value?.Index != pawn.Index)
                return;
            if (Quiet())
            {
                Dbg.Line("fx", "redraw_skip", $"u={DbgLog.U(p)} why=quiet");
                return;
            }
            Redraw(p, pawn);
        });
    }

    /// <summary>full gloves refresh: his gloves item on the pawn + the agent's built-in hands hidden (HideHands) + the
    /// weapon in hand drawn again.
    /// CS2 agent models have NO "default_gloves" bodygroup (only a mesh of that name): the hands switch is the bodygroup
    /// "first_or_third_person" (game files: agents/models/ctm_diver/ctm_diver_varianta.vmdl_c; WeaponPaints build 478
    /// fixed the same, its issue 551). Setting "default_gloves,1" does nothing and the built-in hands stay over his
    /// gloves.</summary>
    private void GlovesLive(CCSPlayerController p, PlayerState st, CCSPlayerPawn pawn)
    {
        if (Resolve(st, p.TeamNum, SlotKey.Gloves) is not { Def: > 0 } || _setAttr == null)
        {
            Dbg.Line("fx", "gloves_skip", $"u={DbgLog.U(p)} why={(_setAttr == null ? "no_attr_fn" : "default")}");
            return;   // no gloves of ours: GlovesOff took them off already
        }
        var ok = ApplyGloves(p, st, pawn);
        if (ok)
            RedrawLater(p, pawn);
        Dbg.Line("fx", "gloves_live", $"u={DbgLog.U(p)} ok={DbgLog.B(ok)}");
    }

    public FakeConVar<int> GlovesLiveOn = new("uco_gloves_live",
        "Gloves equipped on the website while alive: 1 = on the hands at once (default), 0 = at the next spawn", 1);

    /// <summary>gloves changed on the website while he is alive. The GAME puts them on (EquipGloves = the function it
    /// runs at every round start): writing the fields ourselves can lose the paint. Every new pair also gets its own
    /// wear shift (BuildItem), so the player's game never reuses an old picture.</summary>
    private void GlovesNow(CCSPlayerController p, PlayerState st, CCSPlayerPawn pawn)
    {
        if (Resolve(st, p.TeamNum, SlotKey.Gloves) is not { Def: > 0 } c)
        {
            GlovesOff(p, st, pawn);
            return;
        }
        if (p.IsBot)
        {
            GlovesLive(p, st, pawn);   // bots: the game's function never gives a bot gloves
            return;
        }
        if (GlovesLiveOn.Value == 0 || !EquipGloves(pawn, DbgLog.U(p)))
        {
            Dbg.Line("fx", "gloves_next_spawn", $"u={DbgLog.U(p)} team={p.TeamNum} def={c.Def}");
            p.PrintToChat(Chat($"Gloves: you get your new gloves at your {ChatColors.Lime}next spawn{ChatColors.Default}."));
            return;
        }
        pawn.AcceptInput("SetBodygroup", pawn, pawn, HandsGroup + (HandsOff(pawn, pawn.EconGloves.ItemDefinitionIndex) ? ",1" : ",0"));
        RedrawLater(p, pawn);
        var u = DbgLog.U(p);
        AddTimer(0.5f, () =>
        {
            if (pawn.IsValid)
                Dbg.Line("fx", "gloves_on_check", $"u={u} want={c.Def} def={pawn.EconGloves.ItemDefinitionIndex} mask=0x{MeshMask(pawn):X}");
        });
    }

    /// <summary>the game's own function: asks the loadout for slot 41 (our hook answers), copies that item onto the
    /// pawn and raises m_nEconGlovesChanged when it is another one. Takes any component of the pawn. False = not
    /// available.</summary>
    private bool EquipGloves(CCSPlayerPawn pawn, string u)
    {
        var svc = pawn.ItemServices?.Handle ?? nint.Zero;
        if (_equipGloves == null || svc == nint.Zero)
            return false;
        if (System.Runtime.InteropServices.Marshal.ReadIntPtr(svc + _componentPawn) != pawn.Handle)
        {
            Dbg.Err("gloves_component", $"u={u} offset={_componentPawn}");
            return false;
        }
        var before = GlovesState(pawn.EconGloves);
        var n = pawn.EconGlovesChanged;
        _equipGloves.Invoke(svc);
        Dbg.Line("fx", "gloves_on", $"u={u} before[{before}] after[{GlovesState(pawn.EconGloves)}] changed={n}->{pawn.EconGlovesChanged}");
        return true;
    }

    /// <summary>his gloves are gone (sold, traded, on the market, in a Storage Unit, taken off) -> off his hands now,
    /// not at the end of the round. The item gets exactly what the game itself writes at the next round for a player
    /// without gloves (def 0, id 0, init 0, the rest stays, counter + 1), then the built-in hands on + weapon in hand
    /// drawn again.</summary>
    private void GlovesOff(CCSPlayerController p, PlayerState st, CCSPlayerPawn pawn)
    {
        var gl = pawn.EconGloves;
        if (gl.ItemDefinitionIndex == 0)
        {
            Dbg.Line("fx", "gloves_off_skip", $"u={DbgLog.U(p)} why=none_on");
            return;
        }
        var before = GlovesState(gl);
        gl.ItemDefinitionIndex = 0;
        gl.ItemID = 0;
        gl.Initialized = false;
        pawn.EconGlovesChanged++;
        Utilities.SetStateChanged(pawn, "CCSPlayerPawn", "m_EconGloves");
        Utilities.SetStateChanged(pawn, "CCSPlayerPawn", "m_nEconGlovesChanged");
        ShowHands(pawn);
        RedrawLater(p, pawn);
        Dbg.Line("fx", "gloves_off", $"u={DbgLog.U(p)} before[{before}] after[{GlovesState(gl)}] changed={pawn.EconGlovesChanged}");
        var u = DbgLog.U(p);
        AddTimer(0.5f, () =>
        {
            if (pawn.IsValid)
                Dbg.Line("fx", "gloves_off_check", $"u={u} def={pawn.EconGloves.ItemDefinitionIndex} mask=0x{MeshMask(pawn):X}");
        });
    }

    /// <summary>gloves at spawn. 0 (default) = the full refresh only at the first spawn on a new side (the game puts
    /// the new side's agent model on, which resets the hands switch), the hands check at every other spawn: on the same
    /// side the game's own gloves are right. 1 = the full refresh at every spawn, like WeaponPaints. The hands check
    /// sees only the hands switch, never the paint. A plugin reload sets it to 0.</summary>
    public FakeConVar<int> GlovesSpawnRefresh = new("uco_gloves_spawn_refresh",
        "Gloves at spawn: 0 = full refresh only at the first spawn on a new side, else hands check (default), 1 = full refresh at every spawn", 0);

    /// <summary>time between the steps of a gloves refresh (the client must see each step on its own)</summary>
    private const float GlovesStep = 0.2f;

    /// <summary>bodygroup of every agent model that switches its built-in hands: 0 thirdperson_default,
    /// 1 thirdperson_hide_default_gloves, 2 firstperson_default, 3 firstperson_hide_default_gloves (the game uses 1 when
    /// it puts inventory gloves on; the first-person view follows)</summary>
    private const string HandsGroup = "first_or_third_person";

    /// <summary>built-in hands off so his gloves show: through 0 first (a value that is already 1 would not be sent
    /// again), 1 GlovesStep later</summary>
    private void HideHands(CCSPlayerPawn pawn)
    {
        pawn.AcceptInput("SetBodygroup", pawn, pawn, HandsGroup + ",0");
        AddTimer(GlovesStep, () =>
        {
            if (pawn.IsValid && HandsOff(pawn, pawn.EconGloves.ItemDefinitionIndex))
                pawn.AcceptInput("SetBodygroup", pawn, pawn, HandsGroup + ",1");
        });
    }

    /// <summary>gloves item that needs the built-in hands off: every gloves item except none and his OWN team's default
    /// (5028 T / 5029 CT = the built-in hands themselves). The OTHER team's default (5028 on a CT, 5029 on a T) has its
    /// own model in items_game (model_player agents/models/shared/arms/glove_fingerless / glove_hardknuckle) -> the
    /// hands go off and the client draws that model</summary>
    private static bool HandsOff(CCSPlayerPawn pawn, int def) =>
        def != 0 && !(def == 5028 && pawn.TeamNum == (byte)CsTeam.Terrorist) && !(def == 5029 && pawn.TeamNum == (byte)CsTeam.CounterTerrorist);

    /// <summary>TEST: css_uco_hands [0-3] = set the hands bodygroup on every living human (none = only show), then log
    /// the model + mesh group mask. Agent models: meshGroups first_or_third_person @0 thirdperson_default,
    /// @1 thirdperson_hide_default_gloves, @2 firstperson_default, @3 firstperson_hide_default_gloves, defusekit @0
    /// hidden / @1 visible</summary>
    [ConsoleCommand("css_uco_hands", "UCO TEST (server console / rcon only): css_uco_hands [0-3] - hands bodygroup on every living human, then show the mesh group mask")]
    public void OnHandsCmd(CCSPlayerController? caller, CommandInfo info)
    {
        if (caller != null)
            return;
        var arg = info.ArgCount > 1 ? info.GetArg(1) : "";
        foreach (var p in Utilities.GetPlayers())
        {
            if (p is not { IsValid: true, IsBot: false, PawnIsAlive: true } || p.PlayerPawn.Value is not { IsValid: true } pawn)
                continue;
            if (arg is "0" or "1" or "2" or "3")
                pawn.AcceptInput("SetBodygroup", pawn, pawn, HandsGroup + "," + arg);
            var u = DbgLog.U(p);
            Server.NextFrame(() =>
            {
                if (!pawn.IsValid)
                    return;
                var ms = pawn.CBodyComponent?.SceneNode?.GetSkeletonInstance().ModelState;
                var line = $"u={u} set={(arg.Length > 0 ? arg : "-")} team={pawn.TeamNum} gloves={pawn.EconGloves.ItemDefinitionIndex} " +
                           $"mask=0x{ms?.MeshGroupMask ?? 0:X} model={DbgLog.Q(ms?.ModelName ?? "")}";
                Dbg.Line("fx", "hands_cmd", line);
                Server.PrintToConsole("UCOLoader hands: " + line);
            });
        }
        info.ReplyToCommand("UCOLoader: hands command done (result in the server console / debug log)");
    }

    /// <summary>mesh group mask of the pawn's model (which choice of every bodygroup is on)</summary>
    private static ulong MeshMask(CCSPlayerPawn pawn) =>
        pawn.CBodyComponent?.SceneNode?.GetSkeletonInstance().ModelState.MeshGroupMask ?? 0;

    /// <summary>spawn check: the hands switch is set to 1 (hidden) - the same value again changes nothing and the player
    /// sees nothing. Only when the mask DID change (the hands were on) the full refresh follows (gloves + weapon drawn
    /// again).</summary>
    private void HandsCheck(CCSPlayerController p, PlayerState st, CCSPlayerPawn pawn, string why)
    {
        if (Resolve(st, p.TeamNum, SlotKey.Gloves) is not { Def: > 0 } c || !HandsOff(pawn, c.Def))
            return;
        var before = MeshMask(pawn);
        pawn.AcceptInput("SetBodygroup", pawn, pawn, HandsGroup + ",1");
        var u = DbgLog.U(p);
        Server.NextFrame(() =>
        {
            if (!pawn.IsValid || !p.IsValid || !p.PawnIsAlive || p.PlayerPawn.Value?.Index != pawn.Index)
                return;
            var after = MeshMask(pawn);
            var fix = after != before;
            Dbg.Line("fx", "hands_check", $"u={u} why={why} mask=0x{before:X}->0x{after:X} refresh={DbgLog.B(fix)}");
            if (fix && !Quiet())
                GlovesLive(p, st, pawn);
        });
    }

    /// <summary>built-in hands on (no gloves item / default gloves): else empty sleeves</summary>
    private static void ShowHands(CCSPlayerPawn pawn) => pawn.AcceptInput("SetBodygroup", pawn, pawn, HandsGroup + ",0");

    private bool ApplyGloves(CCSPlayerController p, PlayerState st, CCSPlayerPawn pawn)
    {
        var c = Resolve(st, p.TeamNum, SlotKey.Gloves);
        if (c == null || c.Def <= 0 || _setAttr == null)
            return false;   // no gloves of ours
        GlovesOn(pawn, st, c);
        Dbg.Line("fx", "gloves", $"u={DbgLog.U(p)} def={c.Def} paint={c.Paint}");
        return true;
    }

    /// <summary>gloves item on a body (his pawn or his doll)</summary>
    private void GlovesOn(CCSPlayerPawn pawn, PlayerState st, ItemChoice c)
    {
        if (_setAttr == null)
            return;
        var gl = pawn.EconGloves;
        // what the game's own gloves item was before ours replaces it -> gloves_state in the log
        var before = GlovesState(gl);
        var id = _nextItemId++;
        gl.ItemDefinitionIndex = (ushort)c.Def;
        gl.EntityQuality = Catalog.IsDefaultGloves(c.Def) ? 0 : 4;
        gl.EntityLevel = 1;
        gl.ItemID = id;
        gl.ItemIDLow = (uint)(id & 0xFFFF_FFFF);
        gl.ItemIDHigh = (uint)(id >> 32);
        gl.AccountID = st.AccountId;
        foreach (var list in new[] { gl.NetworkedDynamicAttributes, gl.AttributeList })
        {
            SetAttr(list, "set item texture prefab", c.Paint);
            SetAttr(list, "set item texture seed", c.Seed);
            SetAttr(list, "set item texture wear", c.Wear);
        }
        gl.Initialized = true;
        Dbg.Line("fx", "gloves_state", $"before[{before}] after[{GlovesState(gl)}] changed={pawn.EconGlovesChanged}");
        pawn.EconGlovesChanged++;
        Utilities.SetStateChanged(pawn, "CCSPlayerPawn", "m_EconGloves");
        Utilities.SetStateChanged(pawn, "CCSPlayerPawn", "m_nEconGlovesChanged");
        // own team's default = the built-in hands stay; the other team's default + every gloves skin = hands off
        if (HandsOff(pawn, c.Def))
            HideHands(pawn);
        else
            ShowHands(pawn);
    }

    private static string GlovesState(CEconItemView gl) =>
        $"def={gl.ItemDefinitionIndex} id={gl.ItemID} hi={gl.ItemIDHigh} lo={gl.ItemIDLow} q={gl.EntityQuality} init={DbgLog.B(gl.Initialized)} " +
        $"acc={gl.AccountID} net={AttrCount(gl.NetworkedDynamicAttributes)} list={AttrCount(gl.AttributeList)}";

    private void ApplyAgent(CCSPlayerController p, PlayerState st, CCSPlayerPawn pawn)
    {
        var c = Resolve(st, p.TeamNum, SlotKey.Agent);
        if (c == null || c.Def <= 0 || !_catalog.Agents.TryGetValue(c.Def, out var agent))
            return;   // Default: the game's own model comes back at the next spawn
        var had = pawn.CBodyComponent?.SceneNode?.GetSkeletonInstance().ModelState.ModelName ?? "";
        pawn.SetModel(agent.Model);
        SetPatches(pawn, c);
        HangWeapons(p, pawn);
        // a new model makes the client build the arms again with the model's default gloves -> his gloves go on again
        // next frame (+ the weapon in hand drawn again), and the model's own gloves are hidden once more the frame after
        if (Resolve(st, p.TeamNum, SlotKey.Gloves) is { Def: > 0 })
            GlovesAfterModel(p, st, pawn);
        Dbg.Line("fx", "agent", $"u={DbgLog.U(p)} def={c.Def} had={DbgLog.Q(had)}");
    }

    /// <summary>bomb on the back, knife on the thigh, pistol and grenades on the belt after a live agent change.
    /// The client works out a carried weapon's place on the body once, as a NUMBER in the model's list of places, and
    /// every agent model has its own list (tm_phoenix: 0 knife, 6 bomb; tm_professional_varf2: 0 pistol, 6 grenade) -
    /// after SetModel the old numbers point at the wrong places (bomb on the belly, knife on the back). The server's
    /// own data is the same before and after. Parent off and on again = the client works the place out again, the
    /// weapons stay the same entities.</summary>
    private void HangWeapons(CCSPlayerController p, CCSPlayerPawn pawn)
    {
        var u = DbgLog.U(p);
        Server.NextFrame(() =>   // the new model first
        {
            if (!pawn.IsValid || !p.IsValid || !p.PawnIsAlive || p.PlayerPawn.Value?.Index != pawn.Index || pawn.WeaponServices is not { } ws)
                return;
            var list = ws.MyWeapons.Select(h => h.Value).OfType<CBasePlayerWeapon>().Where(w => w.IsValid).ToList();
            foreach (var w in list)
                w.AcceptInput("ClearParent");
            AddTimer(HangStep, () =>
            {
                var n = 0;
                foreach (var w in list)
                {
                    // dropped / swapped / dead in between: it is not on his body any more
                    if (!w.IsValid || !pawn.IsValid || w.OwnerEntity.Raw != pawn.EntityHandle.Raw)
                        continue;
                    w.AcceptInput("SetParent", pawn, pawn, "!activator");
                    w.AcceptInput("SetParentAttachment", pawn, pawn, "weapon_center");   // where the game itself puts them
                    n++;
                }
                Dbg.Line("fx", "hang_weapons", $"u={u} n={n} of={list.Count}");
            });
        });
    }

    /// <summary>the client must see the weapon without a parent once (one snapshot is enough; 0.1 s = also with a lost
    /// one)</summary>
    private const float HangStep = 0.1f;

    /// <summary>his gloves again after the player model changed (SetModel)</summary>
    private void GlovesAfterModel(CCSPlayerController p, PlayerState st, CCSPlayerPawn pawn)
    {
        var u = DbgLog.U(p);
        AddTimer(GlovesStep, () =>   // not the same frame as the model (GlovesLive)
        {
            var ok = pawn.IsValid && p.IsValid && p.PawnIsAlive && p.PlayerPawn.Value?.Index == pawn.Index && ApplyGloves(p, st, pawn);
            if (ok)
                RedrawLater(p, pawn);
            Dbg.Line("fx", "gloves_after_model", $"u={u} ok={DbgLog.B(ok)}");
        });
    }

    /// <summary>agent patches: the pawn's m_vecPlayerPatchEconIndices = the patch (sticker kit) id per place, 0 = none;
    /// the client draws them</summary>
    private void SetPatches(CCSPlayerPawn pawn, ItemChoice c)
    {
        var idx = pawn.PlayerPatchEconIndices;
        var ids = new uint[idx.Length];
        for (var i = 0; i < idx.Length; i++)
            idx[i] = ids[i] = PatchAt(c, i);
        Utilities.SetStateChanged(pawn, "CCSPlayerPawn", "m_vecPlayerPatchEconIndices");
        Dbg.Line("fx", "patches", $"def={c.Def} ids={string.Join('/', ids)}");
    }

    private static bool PatchesOn(CCSPlayerPawn pawn, ItemChoice c)
    {
        var idx = pawn.PlayerPatchEconIndices;
        for (var i = 0; i < idx.Length; i++)
            if (idx[i] != PatchAt(c, i))
                return false;
        return true;
    }

    private static uint PatchAt(ItemChoice c, int i) => i < c.Stickers.Length && c.Stickers[i] is { Id: > 0 } s ? (uint)s.Id : 0u;

    /// <summary>live = changed on the website while he plays: nothing chosen any more = the kit before must go (CS2
    /// kit)</summary>
    private void ApplyMusic(CCSPlayerController p, PlayerState st, bool live = false)
    {
        var def = Resolve(st, Team.None, SlotKey.Music)?.Def ?? 0;
        if (def <= 0)
        {
            if (!live)
                return;
            def = MusicCs2;
        }
        p.MusicKitID = def;
        Utilities.SetStateChanged(p, "CCSPlayerController", "m_iMusicKitID");
        var inv = p.InventoryServices;
        if (inv != null)
        {
            inv.MusicID = (ushort)def;
            Utilities.SetStateChanged(p, "CCSPlayerController", "m_pInventoryServices");
        }
        Dbg.Line("fx", "music", $"u={DbgLog.U(p)} id={def} live={DbgLog.B(live)}");
    }

    /// <summary>live = changed on the website while he plays: no pin any more = off the scoreboard now</summary>
    private void ApplyPin(CCSPlayerController p, PlayerState st, bool live = false)
    {
        var def = Math.Max(0, Resolve(st, Team.None, SlotKey.Pin)?.Def ?? 0);
        var inv = p.InventoryServices;
        if ((def == 0 && !live) || inv == null)
            return;
        inv.Rank[5] = (MedalRank_t)def;   // 5 = display item (pin / coin / medal on the scoreboard)
        Utilities.SetStateChanged(p, "CCSPlayerController", "m_pInventoryServices");
        Dbg.Line("fx", "pin", $"u={DbgLog.U(p)} def={def} live={DbgLog.B(live)}");
    }
}
