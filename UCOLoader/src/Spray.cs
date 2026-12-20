// Graffiti: the graffiti he equipped on the website (slot 8000, T / CT) is drawn on the wall by the SERVER: double tap F
// (inspect, twice within 0.4 s; one F stays a normal inspect) or !spray, cooldown 30 s, flag z = no cooldown.
// CS2's own T key (+spray_menu) is client-only: without an opened graffiti in the REAL Steam inventory the client says
// "You do not have any opened graffiti" and sends nothing - a server can not unlock it.
// How: the game's own graffiti entity player_spray_decal (CPlayerSprayDecal) made by the server - m_nPlayer = the
// graffiti sticker kit, m_nTintID = colour - every client draws it from its own game files (materials/decals/sprays,
// nothing to download) and it is an entity, so r_cleardecals does not take it away and late joiners see it.
// Where: the game's own check CCSPlayerPawn::IsAbleToApplySpray (range, surface, angle) - it fills the trace of the
// wall point.
using Vector3 = System.Numerics.Vector3;
using System.Runtime.InteropServices;
using CounterStrikeSharp.API;
using CounterStrikeSharp.API.Core;
using CounterStrikeSharp.API.Modules.Commands;
using CounterStrikeSharp.API.Modules.Memory.DynamicFunctions;
using CounterStrikeSharp.API.Modules.Utils;
using Microsoft.Extensions.Logging;
using MlnClody.Debug;

namespace UCOLoader;

public sealed partial class UCOLoader
{
    private const double SprayTapSeconds = 0.4;   // F twice within this = spray
    private const int GraffitiTints = 19;          // items_game graffiti_tints ids 1..19
    private const int TraceBufferSize = 1024;      // CGameTrace is 192 bytes (gamedata); more to be safe
    private const string TooFar = "#SFUI_Notice_SprayPaint_OutOfRange";

    private MemoryFunctionWithReturn<nint, nint, nint, nint, nint>? _ableToSpray;
    private int _traceEndPos = -1, _traceNormal = -1;
    private nint _traceBuf, _fwdBuf, _rightBuf;
    private readonly double[] _lastInspect = new double[65];
    private readonly Dictionary<string, double> _sprayNext = new();   // account (bots: "c<slot>") -> engine time
    private readonly List<uint> _sprays = new();                       // our decal entities of this map, oldest first

    // the game's own reasons (csgo_english.txt) for the tokens IsAbleToApplySpray returns
    private static readonly Dictionary<string, string> SprayErrors = new()
    {
        ["#SFUI_Notice_SprayPaint_NotAlive"] = "You must be alive to apply graffiti.",
        [TooFar] = "You are too far from a surface.",
        ["#SFUI_Notice_SprayPaint_BadSurface"] = "Surface within range is not paintable.",
        ["#SFUI_Notice_SprayPaint_Obstructed"] = "Paintable surface within range is obstructed.",
        ["#SFUI_Notice_SprayPaint_TooClose"] = "You are too close to a surface.",
        ["#SFUI_Notice_SprayPaint_GrazingAngle"] = "You are not looking straight at the paintable surface.",
    };

    private void LoadSprayNative()
    {
        try
        {
            _ableToSpray = new MemoryFunctionWithReturn<nint, nint, nint, nint, nint>(OwnSig("UCOLoader_IsAbleToApplySpray"));
            _traceEndPos = OwnOffset("UCOLoader_CGameTrace_EndPos");
            _traceNormal = OwnOffset("UCOLoader_CGameTrace_HitNormal");
            if (_traceEndPos < 0 || _traceNormal < 0 || _traceEndPos + 12 > TraceBufferSize || _traceNormal + 12 > TraceBufferSize)
                throw new InvalidOperationException($"trace offsets {_traceEndPos} / {_traceNormal}");
            _traceBuf = Marshal.AllocHGlobal(TraceBufferSize);
            _fwdBuf = Marshal.AllocHGlobal(16);
            _rightBuf = Marshal.AllocHGlobal(16);
            Dbg.Line("st", "spray_native", $"ok=1 end={_traceEndPos} normal={_traceNormal}");
        }
        catch (Exception e)
        {
            // a CS2 update moved it: everything else keeps working, graffiti says it is off
            _ableToSpray = null;
            Logger.LogError("UCOLoader: graffiti function not found ({Msg}) - update gamedata/ucoloader.json", e.Message);
            Dbg.Err("spray_native", $"err={DbgLog.Q(e.Message)}");
        }
    }

    // CounterStrikeSharp reads gamedata/*.json only when IT starts: a key added by a plugin update is missing until the
    // server restarts -> then the loader reads its own gamedata/ucoloader.json (same file, same keys)
    private string OwnSig(string key)
    {
        try
        {
            return GameData.GetSignature(key);
        }
        catch (Exception)
        {
            var s = OwnGamedata(key, "signatures");
            Dbg.Line("st", "own_gamedata", $"key={key}");
            return s.GetString() ?? throw new InvalidOperationException(key);
        }
    }

    private int OwnOffset(string key)
    {
        try
        {
            return GameData.GetOffset(key);
        }
        catch (Exception)
        {
            Dbg.Line("st", "own_gamedata", $"key={key}");
            return OwnGamedata(key, "offsets").GetInt32();
        }
    }

    private System.Text.Json.JsonElement OwnGamedata(string key, string kind)
    {
        var file = Path.GetFullPath(Path.Combine(ModuleDirectory, "..", "..", "gamedata", "ucoloader.json"));
        using var doc = System.Text.Json.JsonDocument.Parse(File.ReadAllText(file));
        var os = OperatingSystem.IsWindows() ? "windows" : "linux";
        return doc.RootElement.GetProperty(key).GetProperty(kind).GetProperty(os).Clone();
    }

    private void UnloadSprayNative()
    {
        foreach (var b in new[] { _traceBuf, _fwdBuf, _rightBuf })
        {
            if (b != nint.Zero)
                Marshal.FreeHGlobal(b);
        }
        _traceBuf = _fwdBuf = _rightBuf = nint.Zero;
        _ableToSpray = null;
    }

    private void SpraysMapStart()
    {
        _sprays.Clear();       // the map's entities are gone
        _sprayNext.Clear();    // cooldown is per map
        Array.Clear(_lastInspect);
    }

    /// <summary>F (inspect) pressed: twice within 0.4 s = spray. The inspect itself always goes on.</summary>
    private void SprayButtons(CCSPlayerController p, PlayerButtons pressed)
    {
        if ((pressed & PlayerButtons.Inspect) == 0 || p.Slot < 0 || p.Slot >= _lastInspect.Length)
            return;
        var now = Now;
        var gap = now - _lastInspect[p.Slot];
        Dbg.LineV("in", "inspect", $"u={DbgLog.U(p)} gap={DbgLog.F((float)Math.Min(gap, 999))}");
        if (Dbg.V && p.PlayerPawn.Value?.WeaponServices?.ActiveWeapon.Value is { IsValid: true } gun)
            Dbg.LineV("fx", "gun_attrs", $"u={DbgLog.U(p)} cls={gun.DesignerName} ent={gun.Index} id={gun.AttributeManager.Item.ItemID} net={AttrsText(gun)}");
        if (gap <= SprayTapSeconds)
        {
            _lastInspect[p.Slot] = 0;   // a third tap starts a new pair
            Dbg.Line("in", "spray_double_f", $"u={DbgLog.U(p)}");
            DoSpray(p, true);
        }
        else
        {
            _lastInspect[p.Slot] = now;
        }
    }

    private void OnSprayCmd(CCSPlayerController? p, CommandInfo info)
    {
        if (p is not { IsValid: true })
            return;
        Dbg.Line("in", "cmd", $"u={DbgLog.U(p)} cmd=css_spray");
        DoSpray(p, false);
    }

    /// <summary>fromKey (double F): quiet when he has no graffiti / is dead / no wall is near - a double inspect is
    /// normal play; only a real try (graffiti equipped, wall close) talks. kit / tint &gt; 0 = test command.</summary>
    private bool DoSpray(CCSPlayerController p, bool fromKey, int kitOverride = 0, int tintOverride = -1)
    {
        using var sect = Dbg.Section("spray");
        var u = DbgLog.U(p);
        if (!Config.SprayEnabled)
        {
            Dbg.Line("dec", "spray", $"u={u} key={DbgLog.B(fromKey)} why=off");
            return false;
        }
        if (_ableToSpray == null || _traceBuf == nint.Zero)
        {
            Dbg.Line("dec", "spray", $"u={u} key={DbgLog.B(fromKey)} why=no_native");
            if (!fromKey)
                p.PrintToChat(Chat("Graffiti does not work on this server right now."));
            return false;
        }
        var pawn = p.PlayerPawn.Value;
        if (!p.PawnIsAlive || pawn is not { IsValid: true })
        {
            Dbg.Line("dec", "spray", $"u={u} key={DbgLog.B(fromKey)} why=dead");
            if (!fromKey)
                p.PrintToChat(Chat(SprayErrors["#SFUI_Notice_SprayPaint_NotAlive"]));
            return false;
        }
        var team = (int)p.TeamNum;
        if (team is not (Team.T or Team.CT))
        {
            Dbg.Line("dec", "spray", $"u={u} key={DbgLog.B(fromKey)} why=team team={team}");
            return false;
        }
        var st = St(p);
        var kit = kitOverride > 0 ? kitOverride : st?.Get(team, SlotKey.Spray) is { Def: > 0 } c ? c.Def : 0;
        if (kit <= 0)
        {
            Dbg.Line("dec", "spray", $"u={u} key={DbgLog.B(fromKey)} why=no_graffiti loaded={DbgLog.B(st?.Loaded ?? false)} team={team}");
            if (!fromKey)
                p.PrintToChat(Chat($"You have no graffiti equipped for this side - equip one on the website: {ChatColors.Lime}{Host()}"));
            return false;
        }
        var now = Now;
        var who = st is { AccountId: > 0 } ? st.AccountId.ToString(System.Globalization.CultureInfo.InvariantCulture) : "c" + p.Slot;
        var noCooldown = kitOverride > 0 || FlagsOf(p).Contains('z');   // flag z = no cooldown
        if (!noCooldown && _sprayNext.TryGetValue(who, out var next) && now < next)
        {
            Dbg.Line("dec", "spray", $"u={u} key={DbgLog.B(fromKey)} why=cooldown left={DbgLog.F((float)(next - now))}");
            p.PrintToChat(Chat($"You can spray again in {Math.Ceiling(next - now):0} s."));
            return false;
        }

        // the game's own check: in range, paintable, not obstructed, not too close, straight on; fills the wall point
        Marshal.Copy(Zero, 0, _traceBuf, TraceBufferSize);
        Marshal.Copy(Zero, 0, _fwdBuf, 16);
        Marshal.Copy(Zero, 0, _rightBuf, 16);
        var err = _ableToSpray.Invoke(pawn.Handle, _traceBuf, _fwdBuf, _rightBuf);
        if (err != nint.Zero)
        {
            var token = Marshal.PtrToStringUTF8(err) ?? "?";
            Dbg.Line("dec", "spray", $"u={u} key={DbgLog.B(fromKey)} why=game_check token={DbgLog.Q(token)}");
            if (!fromKey || token != TooFar)
                p.PrintToChat(Chat(SprayErrors.TryGetValue(token, out var text) ? text : "You can not apply graffiti here."));
            return false;
        }
        var end = Marshal.PtrToStructure<Vector3>(_traceBuf + _traceEndPos);
        var normal = Marshal.PtrToStructure<Vector3>(_traceBuf + _traceNormal);
        var right = Marshal.PtrToStructure<Vector3>(_rightBuf);
        var origin = pawn.AbsOrigin is { } o ? new Vector3(o.X, o.Y, o.Z) : end;
        // a CS2 update that moves the trace fields must not paint graffiti at a random place
        var nlen = normal.Length();
        if (!float.IsFinite(end.X + end.Y + end.Z) || nlen < 0.9f || nlen > 1.1f || Vector3.Distance(origin, end) > 260f)
        {
            Dbg.Warn("spray_trace", $"u={u} end={V(end)} normal={V(normal)} origin={V(origin)}");
            p.PrintToChat(Chat("Graffiti does not work on this server right now."));
            return false;
        }
        var ms = pawn.MovementServices?.As<CCSPlayer_MovementServices>();
        var left = ms?.Left is { } l && (l.X != 0 || l.Y != 0 || l.Z != 0) ? new Vector3(l.X, l.Y, l.Z) : -right;
        var tint = tintOverride >= 0 ? tintOverride : Tintable(kit) ? _rng.Next(1, GraffitiTints + 1) : 0;

        var d = Utilities.CreateEntityByName<CPlayerSprayDecal>("player_spray_decal");
        if (d == null)
        {
            Dbg.Err("spray_create", $"u={u} kit={kit}");
            return false;
        }
        Set(d.EndPos, end);
        Set(d.Start, end);
        Set(d.Left, left);
        Set(d.Normal, normal);
        d.AccountID = st?.AccountId ?? 0;
        d.Player = kit;     // = the graffiti sticker kit (not a player index)
        d.TintID = tint;
        d.DispatchSpawn();
        pawn.EmitSound("SprayCan.Shake");
        pawn.EmitSound("SprayCan.Paint");

        _sprays.Add(d.EntityHandle.Raw);
        var removed = 0;
        while (_sprays.Count > Math.Max(1, Config.SprayKeep))
        {
            var old = new CHandle<CPlayerSprayDecal>(_sprays[0]);
            _sprays.RemoveAt(0);
            if (old.Value is { IsValid: true } oe)
            {
                oe.Remove();
                removed++;
            }
        }
        if (!noCooldown)
            _sprayNext[who] = now + Math.Max(0, Config.SprayCooldown);
        Dbg.Line("fx", "spray", $"u={u} key={DbgLog.B(fromKey)} kit={kit} tint={tint} e={d.Index} end={V(end)} normal={V(normal)} " +
                                $"left={V(left)} kept={_sprays.Count} removed={removed} z={DbgLog.B(noCooldown)}");
        return true;
    }

    /// <summary>graffiti with colours = the 93 "default" ones (market "Sealed Graffiti | X (Colour)", 19 colours each);
    /// team / tournament / capsule graffiti have their own colours (tint 0)</summary>
    private bool Tintable(int kit) =>
        _pools.ByRef.TryGetValue("7:" + kit.ToString(System.Globalization.CultureInfo.InvariantCulture), out var it) &&
        (it.Img.Contains("/stickers/default/", StringComparison.Ordinal) ||
         it.Img.Contains("/stickers/default2019/", StringComparison.Ordinal) ||
         it.Img.Contains("/stickers/default2020/", StringComparison.Ordinal));

    private static void Set(Vector v, Vector3 x)
    {
        v.X = x.X;
        v.Y = x.Y;
        v.Z = x.Z;
    }

    private static string V(Vector3 v) => $"{DbgLog.F(v.X)},{DbgLog.F(v.Y)},{DbgLog.F(v.Z)}";

    /// <summary>TEST servers (server console / rcon): uco_test_spray &lt;sticker kit&gt; [tint] - every living bot looks
    /// around (8 directions, level) and sprays where the game allows it; prints what the game gave back</summary>
    private void OnTestSprayCmd(CCSPlayerController? caller, CommandInfo info)
    {
        if (caller != null)
            return;
        if (!int.TryParse(info.GetArg(1), out var kit) || kit <= 0)
        {
            info.ReplyToCommand("usage: uco_test_spray <sticker kit> [tint 0-19]");
            return;
        }
        var tint = int.TryParse(info.GetArg(2), out var t) ? Math.Clamp(t, 0, GraffitiTints) : -1;
        var done = 0;
        var tried = 0;
        foreach (var p in Utilities.GetPlayers())
        {
            if (p is not { IsValid: true, IsBot: true, PawnIsAlive: true } || p.PlayerPawn.Value is not { IsValid: true } pawn)
                continue;
            var eye = pawn.EyeAngles;
            var (pitch, yaw) = (eye.X, eye.Y);
            for (var i = 0; i < 8; i++)
            {
                tried++;
                eye.X = 0;
                eye.Y = yaw + i * 45;
                var ok = DoSpray(p, true, kit, tint);
                eye.X = pitch;
                eye.Y = yaw;
                if (ok)
                {
                    done++;
                    var e = _sprays.Count > 0 ? new CHandle<CPlayerSprayDecal>(_sprays[^1]).Value : null;
                    var fwd = Marshal.PtrToStructure<Vector3>(_fwdBuf);
                    var o = pawn.AbsOrigin;
                    info.ReplyToCommand($"spray {p.PlayerName}: e={e?.Index} end={e?.EndPos.X:0.0},{e?.EndPos.Y:0.0},{e?.EndPos.Z:0.0} " +
                                        $"normal={e?.Normal.X:0.00},{e?.Normal.Y:0.00},{e?.Normal.Z:0.00} fwd={V(fwd)} origin={o?.X:0.0},{o?.Y:0.0},{o?.Z:0.0} " +
                                        $"kit={e?.Player} tint={e?.TintID} class={e?.DesignerName}");
                    break;
                }
            }
        }
        info.ReplyToCommand($"uco_test_spray: {done} sprayed, {tried} tries, {_sprays.Count} kept");
    }

    /// <summary>TEST: how many of our decal entities still live (after a round restart / map change)</summary>
    private void OnTestSprayCountCmd(CCSPlayerController? caller, CommandInfo info)
    {
        if (caller != null)
            return;
        var alive = _sprays.Count(h => new CHandle<CPlayerSprayDecal>(h).Value is { IsValid: true });
        var all = Utilities.FindAllEntitiesByDesignerName<CPlayerSprayDecal>("player_spray_decal").Count();
        info.ReplyToCommand($"uco_test_spray_count: kept={_sprays.Count} alive={alive} entities={all}");
    }
}
