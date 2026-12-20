// Copied from LoadoutSkins CS2 (same authors, mln&Clody) for UCOLoader - the engine that hands out the items.
// Data model: what a player picked (ItemChoice) per team + slot key, and his runtime state.
namespace UCOLoader;

/// <summary>Row key in the DB and in memory. Weapons use their item definition index (1..99) as the key.</summary>
public static class SlotKey
{
    public const int Knife = 1000;
    public const int Gloves = 1001;
    public const int Agent = 1002;
    public const int Music = 1003;
    public const int Pin = 1004;
    public const int Spray = 1005;   // graffiti: Def = its sticker kit; never in the game's loadout (Spray.cs draws it)

    public static bool IsTeamless(int key) => key is Music or Pin;

    public static string Name(int key) => key switch
    {
        Knife => "knife",
        Gloves => "gloves",
        Agent => "agent",
        Music => "music",
        Pin => "pin",
        Spray => "spray",
        _ => "w" + key,
    };
}

public static class Team
{
    public const int None = 0;
    public const int T = 2;
    public const int CT = 3;

    public static string Name(int team) => team switch { T => "T", CT => "CT", _ => "-" };
}

/// <summary>One choice. Def 0 = the game's own item (Default). Def -1 = random item every spawn.
/// Paint 0 = vanilla, Paint -1 = random skin (of the chosen Def) every spawn.</summary>
public sealed class ItemChoice
{
    public const int Random = -1;

    public int Def;
    public int Paint;
    public int Seed;
    public float Wear;
    public bool StatTrak;
    public int StCount;
    public string NameTag = "";
    public int Source;          // not used (always 0)
    public long SourceId;       // uc_items uid of the item (0 = the game's own item)
    public long Changed;        // unix ms when the player made this choice (replay guard)
    public bool StReset;        // runtime: a new skin was picked -> the next save sets the StatTrak count to 0
    // weapons only (guns + Zeus + C4 = items_game prefab weapon_supports_stickers / _keychains; knives have none)
    public StickerPick?[] Stickers = new StickerPick?[MaxStickers];
    public int Charm;           // keychain_definitions id (0 = no charm)
    public int CharmSeed;
    public float CharmX, CharmY, CharmZ;   // charm position on the gun = the game's keychain offset x/y/z
    public bool CharmPos;       // the player moved the charm (website); false = no offset attributes = the gun's own spot
    public int CharmSticker;    // Sticker Slab (charm 37): the sticker kit sealed in it ("keychain slot 0 sticker"), 0 = none

    public const int MaxStickers = 5;   // items_game game_info max_num_stickers

    public ItemChoice Clone()
    {
        var c = (ItemChoice)MemberwiseClone();
        c.Stickers = Stickers.Select(s => s?.Clone()).ToArray();
        return c;
    }

    public bool HasDeco => Charm > 0 || Stickers.Any(s => s is { Id: > 0 });

    // DB / journal text: "id,wear,x,y,rot" per sticker slot, slots split by ';' ("0" = empty); charm "id,seed,x,y,z"
    public string StickersText()
    {
        if (!Stickers.Any(s => s is { Id: > 0 }))
            return "";
        return string.Join(';', Stickers.Select(s => s is { Id: > 0 }
            ? string.Join(',', s.Id.ToString(Inv), F(s.Wear), F(s.X), F(s.Y), F(s.Rot))
            : "0"));
    }

    public string CharmText() => Charm > 0
        ? string.Join(',', Charm.ToString(Inv), CharmSeed.ToString(Inv), F(CharmX), F(CharmY), F(CharmZ)) + (CharmPos ? ",p" : "")
          + (CharmSticker > 0 ? ",s" + CharmSticker.ToString(Inv) : "")
        : "";

    public void ParseStickers(string text)
    {
        Stickers = new StickerPick?[MaxStickers];
        var slots = (text ?? "").Split(';');
        for (var i = 0; i < slots.Length && i < MaxStickers; i++)
        {
            var f = slots[i].Split(',');
            if (!int.TryParse(f[0], System.Globalization.NumberStyles.Integer, Inv, out var id) || id <= 0)
                continue;
            Stickers[i] = new StickerPick { Id = id, Wear = P(f, 1), X = P(f, 2), Y = P(f, 3), Rot = P(f, 4) };
        }
    }

    public void ParseCharm(string text)
    {
        var f = (text ?? "").Split(',');
        Charm = int.TryParse(f[0], System.Globalization.NumberStyles.Integer, Inv, out var id) && id > 0 ? id : 0;
        CharmSeed = Charm > 0 ? (int)P(f, 1) : 0;
        CharmX = P(f, 2);
        CharmY = P(f, 3);
        CharmZ = P(f, 4);
        var s = f.FirstOrDefault(x => x.Length > 1 && x[0] == 's');
        CharmSticker = Charm > 0 && s != null && int.TryParse(s.AsSpan(1), System.Globalization.NumberStyles.Integer, Inv, out var k) ? k : 0;
    }

    private static readonly System.Globalization.CultureInfo Inv = System.Globalization.CultureInfo.InvariantCulture;

    private static string F(float v) => v == 0 ? "0" : v.ToString("0.#####", Inv);

    private static float P(string[] f, int i) =>
        f.Length > i && float.TryParse(f[i], System.Globalization.NumberStyles.Float, Inv, out var v) && float.IsFinite(v) ? v : 0f;

    public bool IsDefault => Def == 0;
}

/// <summary>One sticker on a weapon slot (sticker_kits id; wear 0 = new .. 1 = scraped; X/Y/Rot = free
/// placement)</summary>
public sealed class StickerPick
{
    public int Id;
    public float Wear;
    public float X;
    public float Y;
    public float Rot;

    public StickerPick Clone() => (StickerPick)MemberwiseClone();
}

/// <summary>Per connected player (by slot). Game thread only.</summary>
public sealed class PlayerState
{
    public int Slot;
    public uint AccountId;          // 0 until Steam authorized
    public bool IsBot;
    public bool Loaded;             // DB load landed -> saves allowed
    public bool Loading;            // one load in flight
    public double LoadRetryAt;      // engine time of the next load try after a failure
    public int LoadFails;
    public nint Inventory;          // CCSPlayerInventory* (InventoryServices + 0x70)
    public int SpawnTeam;           // team of his last spawn (0 = none yet): first spawn on a side = gloves refresh
    public bool SpawnWarm;          // warmup at his last spawn
    public int SpawnPlayed = -1;   // rounds played at his last spawn (-1 = no spawn yet); warmup / rounds changed back = a restart -> second gloves refresh
    /// <summary>sides whose gloves item the game built NEW (other gloves / first build) since his last spawn there (debug
    /// log)</summary>
    public readonly HashSet<int> GlovesBuilt = new();
    public string CsLoSent = "";    // his CS2 loadout guns as last written to ucw_cslo ("" = write again)

    // (team, key) -> choice. Before the load lands, choices go to PreLoad and are merged in after it.
    public readonly Dictionary<(int team, int key), ItemChoice> Choices = new();
    public readonly Dictionary<(int team, int key), ItemChoice> PreLoad = new();
    public readonly HashSet<(int team, int key)> Dirty = new();
    public readonly HashSet<(int team, int key)> LiveWait = new();   // live changes waiting for the quiet window (Quiet.cs)
    public double SaveAt;            // engine time of the debounced save (0 = nothing waiting)

    // random picks for this life: (team, key) -> resolved choice; cleared on death / round prestart
    public readonly Dictionary<(int team, int key), ItemChoice> Rolled = new();

    // item views we built: (team, slot) -> (choice version, pointer, the choice it was built from). A slot whose choice
    // did not change keeps its item (same item id): new ids for EVERY slot after one website change = new gloves + agent
    // ids at the next spawn, the client builds the arms again and draws none that round
    public readonly Dictionary<(int team, int slot), (int version, nint ptr, ItemChoice built)> Items = new();
    public int Version;              // bumped on every choice change -> new item views
    public uint Rev;                 // UCO: ucw_sync revision of his items when they were loaded (website change = higher)
    public long Joined;              // UCO: unix time he joined this server (ucw_online.joined)
    public string Name = "";          // UCO: in-game name (uc_players.name, drop lines)
    public double Balance;           // UCO: money as the database has it + his writes still queued (shown only)
    public bool DcLinked;            // UCO: his Discord is linked
    public double OwnX;              // UCO: his own kill money bonus he was told about (RankBonus.cs); 0 = none
    public long OwnEnd;
    public bool ChatOff, SoundOff;   // UCO: !ucochat / !ucosound off for him (Prefs.cs), default on
    public long PrefsAt;             // ... unix time of his last change (uc_players.prefs_at)
    public double PrefNext;          // ... engine time of the next change he may make
    public bool Discord;             // UCO: ... and he is on the server's Discord now = kill money + DiscordKillBonus
    public uint Xp;                  // UCO: server XP of this year (uc_xp), loaded with his items
    public int XpYear;
    public int MatchXp;              // UCO: XP earned in this match (written at the match end)
    public int Kills, Assists, Mvps; // UCO: this match (XP + drops)
    public bool TeamSwitched;        // UCO: changed T <-> CT himself in this match (rank: a won match = half a rank)
    public int LastTeam;             // UCO: his last T / CT team in this match (T -> spectator -> CT is a change too)
    public double JoinTeamCmdAt;     // UCO: engine time of his last "jointeam" (his own choice, not halftime / admin)
    public int ActDay;               // UCO activity: the day his time belongs to (yyyyMMdd); 0 = not read yet = no saves
    public int ActSecs;              // seconds on T / CT that day, not AFK
    public int ActSaved;             // seconds as last written
    public uint ActClaimed;          // goals paid that day (uc_activity.claimed bits)
    public double ActInput;          // engine time of his last key / mouse input (AFK check)
    public float ActPitch, ActYaw;   // his view at the last look (a change = mouse input)
    public bool ActLooked;
    public bool NtvName, NtvClan;    // Name tag VIP: a name tag in his name / the group's clan tag on (NameTagVip.cs)
    public bool NtvMember, NtvAsked; // ... in the website's Steam group (asked at least once since he put the tag on)
    public bool NtvRanked;           // ... he has a rank (VIP and up): the name / clan tag gives nothing
    public double NtvRankAt;         // ... when that was seen last (0 = not looked yet)
    public bool NtvS, NtvR;          // ... the letters he has now (s = name, r = clan tag + member)

    public ItemChoice? Get(int team, int key)
    {
        if (SlotKey.IsTeamless(key))
            team = Team.None;
        return PreLoad.TryGetValue((team, key), out var p) ? p : Choices.TryGetValue((team, key), out var c) ? c : null;
    }
}
