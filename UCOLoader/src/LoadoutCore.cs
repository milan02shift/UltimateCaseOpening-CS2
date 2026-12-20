// Copied from LoadoutSkins CS2 (same authors, mln&Clody) for UCOLoader - the engine that hands out the items.
// Natural ownership: we answer CCSPlayerInventory::GetItemInLoadout(inv, team, slot) with OUR item view,
// so the GAME itself builds the weapon / knife / gloves / agent / music kit / pin from it - spawn, buy menu,
// GiveNamedItem.
using System.Runtime.InteropServices;
using CounterStrikeSharp.API;
using CounterStrikeSharp.API.Core;
using CounterStrikeSharp.API.Modules.Memory;
using CounterStrikeSharp.API.Modules.Memory.DynamicFunctions;
using Microsoft.Extensions.Logging;
using MlnClody.Debug;

namespace UCOLoader;

public sealed partial class UCOLoader
{
    private const int InventoryInServices = 0x70;   // CCSPlayerInventory = InventoryServices + 0x70 (Linux and Windows)
    private const int ItemViewSize = 0x1000;        // sizeof(CEconItemView) = 0x3e8 on Linux; more to be safe
    private const int GoldenKnife = 41;
    private const int SlotKnife = 0, SlotC4 = 1, SlotAgent = 38, SlotGloves = 41, SlotMusic = 54, SlotPin = 55;
    private const int C4Def = 49;   // weapon_c4: no skins, only stickers / charm / name tag
    private const ushort MusicKitItemDef = 1314;    // items_game "musickit" (attribute "music id" says which kit)
    private static readonly byte[] Zero = new byte[ItemViewSize];

    private MemoryFunctionVoid<nint, string, float>? _setAttr;
    private MemoryFunctionWithReturn<nint, int, int, nint>? _getItemInLoadout;
    private MemoryFunctionVoid<nint>? _itemViewCtor;
    private MemoryFunctionVoid<nint>? _equipGloves;   // the game's own "gloves from the loadout onto the pawn" (round start)
    private int _componentPawn = -1;                  // CPlayerPawnComponent -> its pawn
    private int _glovesLook = (int)(DateTimeOffset.UtcNow.ToUnixTimeSeconds() % 20);
    private int _dropIndex = -1, _selectIndex = -1;
    private bool _hooked;
    internal bool GuidelinesBlock;
    private readonly Dictionary<nint, PlayerState> _invMap = new();
    // item view memory, reused per (controller slot, team, loadout slot) for the whole server run: never freed, because
    // the game may still hold a pointer to it; a new choice rewrites it in place (game thread only).
    private readonly Dictionary<(int player, int team, int slot), nint> _pool = new();
    // "LS" + counter, far below the game's default-item range. The counter starts at the load time in ms: a plugin
    // reload must never hand out an item id again - the client keeps an item's stickers by its id
    private ulong _nextItemId = 0x4C53_0000_0000UL + (ulong)(DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() & 0xFFFF_FFFF);
    private readonly Random _rng = new();

    private void LoadNatives()
    {
        // CounterStrikeSharp blocks item ids / account ids while core.json "FollowCS2ServerGuidelines" is true:
        // then no items are handed out at all (menus + saving still work) and the log says why
        try
        {
            Schema.GetSchemaOffset("CEconItemView", "m_iAccountID");
        }
        catch (Exception)
        {
            GuidelinesBlock = true;
            Logger.LogError("UCOLoader: set \"FollowCS2ServerGuidelines\": false in addons/counterstrikesharp/configs/core.json " +
                            "and restart - while it is true CounterStrikeSharp blocks item ids, so no skins are given (GSLT risk: see README)");
            Dbg.Err("guidelines_on");
            return;
        }
        try
        {
            _setAttr = new MemoryFunctionVoid<nint, string, float>(GameData.GetSignature("UCOLoader_SetOrAddAttributeValueByName"));
            _itemViewCtor = new MemoryFunctionVoid<nint>(GameData.GetSignature("UCOLoader_CEconItemViewCtor"));
            _getItemInLoadout = new MemoryFunctionWithReturn<nint, int, int, nint>(GameData.GetSignature("UCOLoader_GetItemInLoadout"));
            _getItemInLoadout.Hook(OnGetItemInLoadout, HookMode.Post);
            _hooked = true;
            Dbg.Line("st", "natives", "ok=1");
        }
        catch (Exception e)
        {
            // a CS2 update moved a function: the plugin keeps running (menus + saving), items are not handed out
            Logger.LogError("UCOLoader: game functions not found ({Msg}) - update gamedata/ucoloader.json", e.Message);
            Dbg.Err("natives", $"err={DbgLog.Q(e.Message)}");
        }
        try
        {
            _componentPawn = OwnOffset("UCOLoader_PawnComponent_Pawn");
            _equipGloves = new MemoryFunctionVoid<nint>(OwnSig("UCOLoader_EquipGloves"));
            Dbg.Line("st", "gloves_native", "ok=1");
        }
        catch (Exception e)
        {
            // not found (Windows has no signature, or a CS2 update moved it): new gloves wait for the next spawn
            _equipGloves = null;
            Dbg.Line("st", "gloves_native", $"ok=0 err={DbgLog.Q(e.Message)}");
        }
        try
        {
            // vtable indexes of the engine's weapon drop + select (the select is what the game's own "weapon_switch"
            // calls)
            _dropIndex = GameData.GetOffset("UCOLoader_WeaponServices_DropWeapon");
            _selectIndex = GameData.GetOffset("UCOLoader_WeaponServices_SelectItem");
            Dbg.Line("st", "weapon_vfuncs", $"drop={_dropIndex} select={_selectIndex}");
        }
        catch (Exception e)
        {
            // live changes still work the old way: the new weapon comes into his hand one frame later
            _dropIndex = _selectIndex = -1;
            Logger.LogWarning("UCOLoader: weapon drop/select offsets not found ({Msg}) - update gamedata/ucoloader.json", e.Message);
            Dbg.Warn("weapon_vfuncs", $"err={DbgLog.Q(e.Message)}");
        }
    }

    private void UnloadNatives()
    {
        if (_hooked)
            _getItemInLoadout!.Unhook(OnGetItemInLoadout, HookMode.Post);
        _hooked = false;
    }

    private void MapInventory(CCSPlayerController p, PlayerState st)
    {
        var services = p.InventoryServices;
        if (services == null)
            return;
        var inv = services.Handle + InventoryInServices;
        if (st.Inventory == inv && _invMap.TryGetValue(inv, out var cur) && cur == st)
            return;
        // the entry must still be HIS: after a map change player Y can get the inventory address player X had. X's remap
        // must not remove Y's entry: Y (same address = early return) would never get it back = no skins all map
        UnmapInventory(st);
        st.Inventory = inv;
        _invMap[inv] = st;   // this address is his now (a stale entry of somebody else is replaced)
        Dbg.Line("st", "inv_map", $"c={st.Slot} inv={inv:X}");
    }

    /// <summary>his entry goes only while it still points at him (another player may have his old address now)</summary>
    private void UnmapInventory(PlayerState st)
    {
        if (st.Inventory != nint.Zero && _invMap.TryGetValue(st.Inventory, out var cur) && cur == st)
            _invMap.Remove(st.Inventory);
        st.Inventory = nint.Zero;
    }

    /// <summary>map start: the game makes every controller again, no old address may point at a player (else a new
    /// player on an old address gets the other player's items until his own remap)</summary>
    private void ClearInventoryMap()
    {
        _invMap.Clear();
        foreach (var st in _players)
        {
            if (st != null)
                st.Inventory = nint.Zero;
        }
    }

    /* his own CS2 loadout: the gun in each of his loadout slots, asked from the game's own GetItemInLoadout (our hook
       stays out while we ask) -> ucw_cslo -> the website's Loadout page shows only those guns. Slots = CS2
       loadout_slot_t. */
    private static readonly int[] CsLoSlots = [2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18];
    private bool _probing;

    private List<(int team, int slot, int def)>? ReadCsLoadout(PlayerState st)
    {
        if (_getItemInLoadout == null || st.Inventory == nint.Zero || st.IsBot || !_hooked)
            return null;
        var list = new List<(int team, int slot, int def)>(CsLoSlots.Length * 2);
        _probing = true;
        try
        {
            foreach (var team in (int[])[Team.T, Team.CT])
            {
                foreach (var slot in CsLoSlots)
                {
                    var ptr = _getItemInLoadout.Invoke(st.Inventory, team, slot);
                    int def = ptr == nint.Zero ? 0 : new CEconItemView(ptr).ItemDefinitionIndex;
                    list.Add((team, slot, _catalog.WeaponSkins.ContainsKey(def) ? def : 0));
                }
            }
        }
        finally
        {
            _probing = false;
        }
        return list;
    }

    private HookResult OnGetItemInLoadout(DynamicHook hook)
    {
        if (_probing)
            return HookResult.Continue;   // ReadCsLoadout asks for the game's own item
        var inv = hook.GetParam<nint>(0);
        if (!_invMap.TryGetValue(inv, out var st) || st.IsBot)
            return HookResult.Continue;
        var team = hook.GetParam<int>(1);
        var slot = hook.GetParam<int>(2);
        var baseItem = hook.GetReturn<nint>();
        var baseDef = baseItem == nint.Zero ? 0 : new CEconItemView(baseItem).ItemDefinitionIndex;
        var key = KeyForSlot(slot, baseDef);
        if (key == 0)
            return HookResult.Continue;
        var choice = Resolve(st, team, key);
        if (choice == null || choice.Def == 0 || (key == SlotKey.Knife && choice.Def == GoldenKnife))
            return HookResult.Continue;   // 41 weapon_knifegg: the game makes NO knife from it -> the game's own knife
        var ptr = ItemFor(st, team, slot, choice);
        if (ptr == nint.Zero)
            return HookResult.Continue;
        Dbg.LineV("dec", "loadout", $"c={st.Slot} team={team} slot={slot} base={baseDef} def={choice.Def} paint={choice.Paint}");
        hook.SetReturn(ptr);
        return HookResult.Changed;
    }

    /// <summary>loadout slot (+ the game's item in it) -> our row key; 0 = not ours</summary>
    private int KeyForSlot(int slot, int baseDef) => slot switch
    {
        SlotKnife => SlotKey.Knife,
        SlotAgent => SlotKey.Agent,
        SlotGloves => SlotKey.Gloves,
        SlotMusic => SlotKey.Music,
        SlotPin => SlotKey.Pin,
        SlotC4 => C4Def,
        >= 2 and <= 37 when _catalog.WeaponSkins.ContainsKey(baseDef) => baseDef,
        _ => 0,
    };

    /// <summary>the choice for this life: Random picks are rolled once per life (cleared on death / round
    /// prestart)</summary>
    private ItemChoice? Resolve(PlayerState st, int team, int key)
    {
        var c = st.Get(team, key);
        if (c == null || (c.Def != ItemChoice.Random && c.Paint != ItemChoice.Random))
            return c;
        var t = SlotKey.IsTeamless(key) ? Team.None : team;
        if (st.Rolled.TryGetValue((t, key), out var r))
            return r;
        r = Roll(t, key, c);
        st.Rolled[(t, key)] = r;
        Dbg.Line("dec", "roll", $"c={st.Slot} team={t} key={SlotKey.Name(key)} def={r.Def} paint={r.Paint}");
        return r;
    }

    private ItemChoice Roll(int team, int key, ItemChoice c)
    {
        var r = c.Clone();
        r.Seed = _rng.Next(0, 1001);
        switch (key)
        {
            case SlotKey.Knife:
                var knifeRolled = r.Def == ItemChoice.Random;
                if (knifeRolled)
                    r.Def = Pick(_catalog.Knives.Keys);
                RollSkin(r, _catalog.KnifeSkins, knifeRolled);
                break;
            case SlotKey.Gloves:
                var glovesRolled = r.Def == ItemChoice.Random;
                if (glovesRolled)
                    r.Def = Pick(_catalog.Gloves.Keys);
                RollSkin(r, _catalog.GloveSkins, glovesRolled);
                break;
            case SlotKey.Agent:
                r.Def = Pick(_catalog.Agents.Values.Where(a => team == Team.T ? a.T : a.CT).Select(a => a.Def));
                break;
            case SlotKey.Music:
                r.Def = Pick(_catalog.MusicKits.Keys);
                break;
            case SlotKey.Pin:
                r.Def = Pick(_catalog.Pins.Keys);
                break;
            default:
                r.Def = key;
                RollSkin(r, _catalog.WeaponSkins, false);
                break;
        }
        return r;
    }

    // a random knife / glove TYPE always gets a random skin too (force)
    private void RollSkin(ItemChoice r, Dictionary<int, List<Skin>> skins, bool force)
    {
        if (r.Paint != ItemChoice.Random && !force)
            return;
        if (skins.TryGetValue(r.Def, out var list) && list.Count > 0)
        {
            var s = list[_rng.Next(list.Count)];
            r.Paint = s.Paint;
            r.Wear = s.WearMin;
        }
        else
        {
            r.Paint = 0;
        }
    }

    private int Pick(IEnumerable<int> items)
    {
        var list = items as IList<int> ?? items.ToList();
        return list.Count == 0 ? 0 : list[_rng.Next(list.Count)];
    }

    /// <summary>our item view for this (team, slot), rebuilt in place only when THIS slot's choice changed (a real
    /// inventory item keeps its id; see PlayerState.Items)</summary>
    private nint ItemFor(PlayerState st, int team, int slot, ItemChoice c)
    {
        if (st.Items.TryGetValue((team, slot), out var it))
        {
            if (it.version == st.Version)
                return it.ptr;
            if (Same(it.built, c) && it.built.SourceId == c.SourceId)
            {
                st.Items[(team, slot)] = (st.Version, it.ptr, it.built);
                Dbg.Line("dec", "item_kept", $"c={st.Slot} slot={slot} def={c.Def}");
                return it.ptr;
            }
        }
        if (!_pool.TryGetValue((st.Slot, team, slot), out var ptr))
        {
            ptr = Marshal.AllocHGlobal(ItemViewSize);
            _pool[(st.Slot, team, slot)] = ptr;
        }
        if (!BuildItem(ptr, st, slot, c))
            return nint.Zero;
        st.Items[(team, slot)] = (st.Version, ptr, c.Clone());
        if (slot == SlotGloves)
            st.GlovesBuilt.Add(team);   // a NEW gloves item since his last spawn on this side (debug log line gloves_built)
        return ptr;
    }

    private bool BuildItem(nint ptr, PlayerState st, int slot, ItemChoice c)
    {
        if (_itemViewCtor == null || _setAttr == null)
            return false;
        Marshal.Copy(Zero, 0, ptr, ItemViewSize);
        _itemViewCtor.Invoke(ptr);
        var item = new CEconItemView(ptr);
        var id = _nextItemId++;
        var def = slot == SlotMusic ? MusicKitItemDef : (ushort)c.Def;
        item.ItemDefinitionIndex = def;
        item.EntityQuality = slot switch
        {
            SlotKnife when Catalog.IsDefaultKnife(c.Def) => 0,   // 0 = normal (default knives have no star)
            SlotGloves when Catalog.IsDefaultGloves(c.Def) => 0,
            SlotKnife => c.StatTrak ? 9 : 3,       // 3 = unusual (the star)
            >= 2 and <= 37 when c.StatTrak => 9,   // 9 = strange (StatTrak)
            _ => 4,                                // 4 = unique
        };
        item.EntityLevel = 1;
        item.ItemID = id;
        item.ItemIDLow = (uint)(id & 0xFFFF_FFFF);
        item.ItemIDHigh = (uint)(id >> 32);
        item.AccountID = st.AccountId;
        item.Initialized = true;
        if (c.NameTag.Length > 0)
            item.CustomName = c.NameTag;
        var wear = c.Paint > 0 && Catalog.TakesDeco(def) ? LookWear(c) : c.Wear;
        if (slot == SlotGloves && c.Paint > 0)
        {
            // every new gloves item looks 0.001 .. 0.020 different to the player's game: it keeps the picture it made
            // for a paint + seed + wear, and after some changes the same gloves came back as plain leather until a
            // reconnect. Database / website keep the real wear.
            var d = (1 + _glovesLook++ % 20) * 0.001f;
            wear = c.Wear > 0.5f ? c.Wear - d : c.Wear + d;
        }
        var lists = new[] { item.NetworkedDynamicAttributes, item.AttributeList };
        foreach (var list in lists)
        {
            if (slot == SlotMusic)
            {
                SetAttr(list, "music id", IntBits(c.Def));
                continue;
            }
            if (c.Paint > 0)
            {
                SetAttr(list, "set item texture prefab", c.Paint);
                SetAttr(list, "set item texture seed", c.Seed);
                SetAttr(list, "set item texture wear", wear);
            }
            if (c.StatTrak)
            {
                SetAttr(list, "kill eater", IntBits(c.StCount));
                SetAttr(list, "kill eater score type", IntBits(0));
            }
            if (Catalog.TakesDeco(def))
                SetDeco(list, c);
            else if (slot == SlotAgent)
                SetPatchAttrs(list, c);
        }
        Dbg.Line("fx", "item_built", $"c={st.Slot} slot={slot} def={def} paint={c.Paint} id={id}" + (wear != c.Wear ? $" wear={c.Wear:0.####}->{wear:0.####}" : ""));
        return true;
    }

    /// <summary>the player's game keeps the picture it made of a gun: a sticker scraped / turned on a gun he had
    /// already seen would keep its old look, although the new gun carries the new wear / rotation. A moved / turned /
    /// scraped sticker therefore shifts the float the game sees by 0.001 .. 0.020 (fixed per sticker set, not seen by
    /// eye) = another gun picture. Only this attribute: the database and the website keep the real float.</summary>
    private static float LookWear(ItemChoice c)
    {
        if (!c.Stickers.Any(s => s is { Id: > 0 } && (s.Wear != 0 || s.X != 0 || s.Y != 0 || s.Rot != 0)))
            return c.Wear;
        var h = 2166136261u;   // FNV-1a: the same stickers = the same shift on every server start
        foreach (var ch in c.StickersText())
            h = (h ^ ch) * 16777619u;
        var d = (1 + (h ^ (h >> 15)) % 20) * 0.001f;
        return c.Wear > 0.5f ? c.Wear - d : c.Wear + d;
    }

    /// <summary>stickers + charm (attribute names / int-stored ids from items_game attributes 113.., 278..,
    /// 299..)</summary>
    private void SetDeco(CAttributeList list, ItemChoice c)
    {
        // CS2: "sticker slot N" = the Nth sticker, "sticker slot N schema" = the gun model's own sticker spot its offset
        // x / y start from. A place the model has no spot for (5th sticker on an AK-47: 4 spots) is measured from the
        // LAST spot (the website's 3D viewer does the same), so the game gets schema = last spot; without it the game
        // draws nothing there.
        var spots = _pools.StickerSpots(c.Def, c.Paint);
        // every sticker's id / wear / spot first, the free-place offsets after: the game draws a 5th sticker in this
        // order
        int n = 0, schema = -1;
        for (var i = 0; i < c.Stickers.Length; i++)
        {
            if (c.Stickers[i] is not { Id: > 0 } s)
                continue;
            SetAttr(list, $"sticker slot {i} id", IntBits(s.Id));   // stored_as_integer 1
            SetAttr(list, $"sticker slot {i} wear", s.Wear);
            n++;
            if (spots > 0 && i >= spots)
            {
                SetAttr(list, $"sticker slot {i} schema", IntBits(spots - 1));   // stored_as_integer 1
                schema = spots - 1;
            }
        }
        for (var i = 0; i < c.Stickers.Length; i++)
        {
            if (c.Stickers[i] is not { Id: > 0 } s || (s.X == 0 && s.Y == 0 && s.Rot == 0))
                continue;
            SetAttr(list, $"sticker slot {i} offset x", s.X);
            SetAttr(list, $"sticker slot {i} offset y", s.Y);
            SetAttr(list, $"sticker slot {i} rotation", s.Rot);
        }
        if (n > 0)
            Dbg.Line("fx", "stickers", $"def={c.Def} paint={c.Paint} n={n} spots={spots} schema={schema} attrs={AttrCount(list)}");
        if (c.Charm <= 0)
            return;
        SetAttr(list, "keychain slot 0 id", IntBits(c.Charm));      // stored_as_integer 1
        SetAttr(list, "keychain slot 0 seed", IntBits(c.CharmSeed)); // stored_as_integer 1
        if (c.CharmSticker > 0)   // Sticker Slab (charm 37): the sealed sticker, attribute 321 (stored_as_integer 1)
            SetAttr(list, "keychain slot 0 sticker", IntBits(c.CharmSticker));
        // not moved: the gun's own default charm point (no offsets = 0,0,0 = the model's origin at the grip: the charm
        // hangs at the hand / inside the gun) - CharmHome.cs; old or new body like the finish
        if (!c.CharmPos)
        {
            var legacy = _pools.LegacyPaints.Contains(c.Paint);
            if (!CharmHome.TryGet(c.Def, legacy, out var at))
                return;
            SetAttr(list, "keychain slot 0 offset x", at.X);
            SetAttr(list, "keychain slot 0 offset y", at.Y);
            SetAttr(list, "keychain slot 0 offset z", at.Z);
            Dbg.Line("fx", "charm_home", $"def={c.Def} paint={c.Paint} legacy={(legacy ? 1 : 0)} at={at.X:0.###},{at.Y:0.###},{at.Z:0.###}");
            return;
        }
        SetAttr(list, "keychain slot 0 offset x", c.CharmX);
        SetAttr(list, "keychain slot 0 offset y", c.CharmY);
        SetAttr(list, "keychain slot 0 offset z", c.CharmZ);
    }

    /// <summary>agent patches ON the agent item, like a real CS2 agent ("sticker slot N id"): the game can then put
    /// them on at spawn itself; the after-spawn check sets them only if the game did not</summary>
    private void SetPatchAttrs(CAttributeList list, ItemChoice c)
    {
        for (var i = 0; i < c.Stickers.Length; i++)
            if (c.Stickers[i] is { Id: > 0 } s)
                SetAttr(list, $"sticker slot {i} id", IntBits(s.Id));   // stored_as_integer 1
    }

    private void SetAttr(CAttributeList list, string name, float value) => _setAttr!.Invoke(list.Handle, name, value);

    private static float IntBits(int value) => BitConverter.Int32BitsToSingle(value);

    /// <summary>debug: what a gun really carries, "attribute def=value" of the list the client gets (#n = int-stored);
    /// m_Attributes = CUtlVector of 0x48-byte items</summary>
    private static string AttrsText(CBasePlayerWeapon w)
    {
        var list = w.AttributeManager.Item.NetworkedDynamicAttributes;
        var vec = list.Handle + Schema.GetSchemaOffset("CAttributeList", "m_Attributes");
        var count = Marshal.ReadInt32(vec);
        var data = Marshal.ReadIntPtr(vec + 8);
        if (count is <= 0 or > 64 || data == nint.Zero)
            return "-";
        var defOff = Schema.GetSchemaOffset("CEconItemAttribute", "m_iAttributeDefinitionIndex");
        var valOff = Schema.GetSchemaOffset("CEconItemAttribute", "m_flValue");
        var parts = new string[count];
        for (var i = 0; i < count; i++)
        {
            var raw = Marshal.ReadInt32(data + i * 0x48 + valOff);
            var val = raw is > 0 and < 0x0080_0000 ? "#" + raw.ToString(System.Globalization.CultureInfo.InvariantCulture)
                : BitConverter.Int32BitsToSingle(raw).ToString("0.####", System.Globalization.CultureInfo.InvariantCulture);
            parts[i] = $"{(ushort)Marshal.ReadInt16(data + i * 0x48 + defOff)}={val}";
        }
        return string.Join(",", parts);
    }

    /// <summary>how many attributes a CAttributeList holds (m_Attributes = CUtlVector: int count @ +0; CSS reads
    /// CAttributeList.Attributes only for CHandle vectors)</summary>
    private static int AttrCount(CAttributeList list)
    {
        var off = Schema.GetSchemaOffset("CAttributeList", "m_Attributes");
        return System.Runtime.InteropServices.Marshal.ReadInt32(list.Handle + off);
    }
}
