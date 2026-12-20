// Copied from LoadoutSkins CS2 (same authors, mln&Clody) for UCOLoader - the engine that hands out the items.
// Item catalog: TSV files made from the CS2 client's own items_game + pictures (plugin folder catalog\).
using System.Globalization;
using System.Text.RegularExpressions;

namespace UCOLoader;

public sealed record Weapon(int Def, string Class, string Name, string Category, bool T, bool CT, string Picture);

public sealed record Skin(int Def, string Class, int Paint, string PaintName, string Name, int Rarity, float WearMin,
    float WearMax, string Picture);

public sealed record Knife(int Def, string Class, string Name, string Picture);

public sealed record Glove(int Def, string Class, string Name, string Picture);

public sealed record Agent(int Def, string Code, string Name, bool T, bool CT, int Rarity, string Model, string Picture);

public sealed record Music(int Id, string Code, string Name, string Picture);

public sealed record Pin(int Def, string Name, string Kind, string Picture, string Group);

/// <summary>a sticker kit (no patches / graffiti). Group = tournament short name or capsule title; Team = team of a
/// tournament sticker ("" = the event's own stickers); Player != 0 = an autograph.</summary>
public sealed record Sticker(int Id, string Name, int Rarity, int Event, string Group, string Team, long Player, string Picture);

/// <summary>a weapon charm (keychain_definitions). Highlight = a Major souvenir highlight charm.</summary>
public sealed record Charm(int Id, string Name, int Rarity, bool Highlight, string Picture);

public sealed record PaintKit(int Id, string Code, string Name, int Style, float WearMin, float WearMax, string UsedOn,
    string Picture);

public sealed class Catalog
{
    // weapon categories shown in the menu, in this order (weapons.tsv "category")
    public static readonly (string key, string title)[] Categories =
    [
        ("secondary", "Pistols"), ("smg", "SMGs"), ("rifle", "Rifles"), ("sniper", "Snipers"), ("heavy", "Heavy"),
        ("equipment", "Zeus"),
    ];

    // default knives and gloves: both sides may equip either one. The Golden Knife is left out: CS2 shows it as a plain
    // knife without a HUD icon
    public static readonly (int def, string name)[] DefaultKnifeItems = [(42, "Default Knife CT"), (59, "Default Knife T")];
    public static readonly (int def, string name)[] DefaultGloveItems = [(5029, "Default Gloves CT"), (5028, "Default Gloves T")];

    public readonly Dictionary<int, Weapon> Weapons = new();
    public readonly Dictionary<int, List<Skin>> WeaponSkins = new();   // weapon def -> skins (best rarity first)
    public readonly Dictionary<int, Knife> Knives = new();             // skinnable knives only (500+)
    public readonly Dictionary<int, List<Skin>> KnifeSkins = new();
    public readonly Dictionary<int, Glove> Gloves = new();             // paintable gloves only
    public readonly Dictionary<int, List<Skin>> GloveSkins = new();
    public readonly Dictionary<int, Agent> Agents = new();             // collectible agents (kind=agent)
    public readonly Dictionary<int, Music> MusicKits = new();
    public readonly Dictionary<int, Pin> Pins = new();
    public readonly Dictionary<int, PaintKit> PaintKits = new();
    public readonly Dictionary<int, Sticker> Stickers = new();
    public readonly Dictionary<int, Charm> Charms = new();
    /// <summary>sticker groups in menu order: tournaments newest first, then the capsules A-Z</summary>
    public readonly List<string> StickerGroups = new();
    public readonly Dictionary<int, string> BasePictures = new();       // default knives / gloves: def -> picture
    public readonly Dictionary<(int def, int paint), Skin> SkinByPair = new();

    public static Catalog Load(string dir)
    {
        var c = new Catalog();
        foreach (var r in Rows(dir, "weapons.tsv"))
        {
            var teams = r["teams"];
            c.Weapons[Int(r["defindex"])] = new Weapon(Int(r["defindex"]), r["class"], r["english"], r["category"],
                teams.StartsWith('T') , teams.Contains("CT", StringComparison.Ordinal), Pic(r["picture"]));
        }
        ReadSkins(dir, "weapon_skins.tsv", c.WeaponSkins, c.SkinByPair);
        foreach (var r in Rows(dir, "knives.tsv"))
        {
            var def = Int(r["defindex"]);
            if (def >= 500)
                c.Knives[def] = new Knife(def, r["class"], r["english"], Pic(r["picture"]));
            else
                c.BasePictures[def] = Pic(r["picture"]);
        }
        ReadSkins(dir, "knife_skins.tsv", c.KnifeSkins, c.SkinByPair);
        foreach (var r in Rows(dir, "gloves.tsv"))
        {
            if (r["paintable"] == "1")
                c.Gloves[Int(r["defindex"])] = new Glove(Int(r["defindex"]), r["class"], r["english"], Pic(r["picture"]));
            else
                c.BasePictures[Int(r["defindex"])] = Pic(r["picture"]);
        }
        ReadSkins(dir, "glove_skins.tsv", c.GloveSkins, c.SkinByPair);
        foreach (var r in Rows(dir, "agents.tsv"))
        {
            if (r["kind"] != "agent")
                continue;
            var teams = r["teams"];
            c.Agents[Int(r["defindex"])] = new Agent(Int(r["defindex"]), r["name"], r["english"], teams == "T",
                teams == "CT", RarityRank(r["rarity"]), r["model"], Pic(r["picture"]));
        }
        foreach (var r in Rows(dir, "music_kits.tsv"))
        {
            var id = Int(r["id"]);
            var name = r["english"].Length > 0 ? r["english"] : r["name"];
            if (id > 2)   // 1 / 2 = Valve's default kits (= "Default")
                c.MusicKits[id] = new Music(id, r["name"], name, Pic(r["picture"]));
        }
        foreach (var r in Rows(dir, "pins_coins.tsv"))
        {
            if (r["usable"] == "1" && r["english"].Length > 0 && r["picture"].Length > 0)
                c.Pins[Int(r["defindex"])] = new Pin(Int(r["defindex"]), r["english"], r["kind"], Pic(r["picture"]),
                    PinGroup(r["name"], r["english"], r["kind"]));
        }
        var native = new Dictionary<int, string>();
        foreach (var r in Rows(dir, "paint_kits.tsv"))
        {
            var id = Int(r["paint_id"]);
            if (id > 0 && r["english"].Length > 0)
            {
                c.PaintKits[id] = new PaintKit(id, r["paint_name"], r["english"], Int(r["style"]), Flt(r["wear_min"]),
                    Flt(r["wear_max"]), r["used_on"], Pic(r["picture"]));
                native[id] = r["native_class"];
            }
        }
        foreach (var r in Rows(dir, "stickers.tsv"))
        {
            var id = Int(r["id"]);
            var name = r["english"].Length > 0 ? r["english"] : r["name"];
            if (id > 0 && r["picture"].Length > 0)
                c.Stickers[id] = new Sticker(id, name, RarityRank(r["rarity"]), Int(r["tournament_event"]), r["group_title"],
                    r["team_id"] is "" or "0" ? "" : r["team"].Length > 0 ? r["team"] : "Team " + r["team_id"],
                    long.TryParse(r["player_id"], NumberStyles.Integer, CultureInfo.InvariantCulture, out var pl) ? pl : 0,
                    Pic(r["picture"]));
        }
        c.StickerGroups.AddRange(c.Stickers.Values.GroupBy(x => x.Group)
            .OrderByDescending(g => g.Max(x => x.Event)).ThenBy(g => g.Key, StringComparer.Ordinal).Select(g => g.Key));
        foreach (var r in Rows(dir, "keychains.tsv"))
        {
            var id = Int(r["id"]);
            if (id > 0 && r["kind"] != "sticker_slab" && r["english"].Length > 0 && r["picture"].Length > 0)
                c.Charms[id] = new Charm(id, r["english"], RarityRank(r["rarity"]), r["kind"] == "highlight_reel", Pic(r["picture"]));
        }
        // same English name twice (e.g. Case Hardened 44 = AK-47 paint, 1482 = knife paint): add the item it was made for
        var itemName = c.Weapons.Values.Select(w => (w.Class, w.Name)).Concat(c.Knives.Values.Select(k => (k.Class, k.Name)))
            .GroupBy(x => x.Class).ToDictionary(g => g.Key, g => g.First().Name);
        foreach (var same in c.PaintKits.Values.Where(k => k.UsedOn != "glove").GroupBy(k => k.Name).Where(g => g.Count() > 1).ToList())
        {
            foreach (var k in same)
                c.PaintKits[k.Id] = k with { Name = $"{k.Name} ({itemName.GetValueOrDefault(native[k.Id]) ?? k.Code})" };
        }
        return c;
    }

    public static bool IsDefaultKnife(int def) => def is 41 or 42 or 59 or 80;

    public static bool IsDefaultGloves(int def) => def is 5028 or 5029;

    /// <summary>guns + Zeus + C4 take stickers and a charm (exactly these 36 definitions have the items_game prefabs
    /// weapon_supports_stickers / weapon_supports_keychains); knives / gloves / grenades never</summary>
    public static bool TakesDeco(int def) => def is (>= 1 and <= 4) or (>= 7 and <= 11) or 13 or 14 or 16 or 17 or 19
        or (>= 23 and <= 36) or 38 or 39 or 40 or 49 or 60 or 61 or 63 or 64;

    public string KnifeName(int def) =>
        Knives.TryGetValue(def, out var k) ? k.Name : DefaultKnifeItems.FirstOrDefault(x => x.def == def).name ?? "Knife";

    public string GlovesName(int def) =>
        Gloves.TryGetValue(def, out var g) ? g.Name : DefaultGloveItems.FirstOrDefault(x => x.def == def).name ?? "Gloves";

    public string WeaponName(int def) => Weapons.TryGetValue(def, out var w) ? w.Name : "#" + def;

    public Skin? FindSkin(int def, int paint) => SkinByPair.TryGetValue((def, paint), out var s) ? s : null;

    // ------------------------------------------------------------------ helpers

    // items_game rarity -> rank (higher = rarer); colours = CS2 rarity colours
    public static int RarityRank(string rarity) => rarity switch
    {
        "common" => 1,
        "uncommon" => 2,
        "rare" => 3,
        "mythical" => 4,
        "legendary" => 5,
        "ancient" => 6,
        "immortal" => 7,
        _ => 0,
    };

    public static string RarityColor(int rank) => rank switch
    {
        1 => "#b0c3d9",
        2 => "#5e98d9",
        3 => "#4b69ff",
        4 => "#8847ff",
        5 => "#d32ce6",
        6 => "#eb4b4b",
        7 => "#e4ae39",
        _ => "#ffffff",
    };

    // Display groups: title + A-Z (false) or game order
    public static readonly (string title, bool byName)[] PinGroupList =
    [
        ("Pins", true), ("Service Medals", false), ("Premier Medals", false), ("Operation Coins", false),
        ("Major Trophies", false), ("Pick'Em Trophies", false), ("Map Coins", true), ("Veteran & Badges", false),
    ];

    private static string PinGroup(string code, string english, string kind)
    {
        var both = code + " " + english;
        if (kind == "map_token")
            return "Map Coins";
        if (kind == "commodity_pin" || code.StartsWith("Collectible Pin", StringComparison.Ordinal))
            return "Pins";
        if (code.StartsWith("prestige coin", StringComparison.Ordinal))
            return "Service Medals";
        if (code.StartsWith("premier season coin", StringComparison.Ordinal))
            return "Premier Medals";
        if (Regex.IsMatch(both, "Community ?Season|Operation", RegexOptions.IgnoreCase) && code.Contains("Coin", StringComparison.OrdinalIgnoreCase))
            return "Operation Coins";
        if (Regex.IsMatch(both, "Pick ?'?Em|Fantasy", RegexOptions.IgnoreCase))
            return "Pick'Em Trophies";
        if (Regex.IsMatch(both, "Champion|Finalist|Legend|Challenger|Contender", RegexOptions.IgnoreCase))
            return "Major Trophies";
        return "Veteran & Badges";
    }

    /// <summary>vpk path "panorama/images/....png.vtex_c" -> "s2r://panorama/images/....png.vtex" (works in centre
    /// HTML)</summary>
    private static string Pic(string vpkPath) =>
        vpkPath.Length == 0 ? "" : "s2r://" + (vpkPath.EndsWith("_c", StringComparison.Ordinal) ? vpkPath[..^2] : vpkPath);

    private static void ReadSkins(string dir, string file, Dictionary<int, List<Skin>> into, Dictionary<(int, int), Skin> pairs)
    {
        foreach (var r in Rows(dir, file))
        {
            var s = new Skin(Int(r["defindex"]), r["class"], Int(r["paint_id"]), r["paint_name"], r["english"],
                RarityRank(r["rarity"]), Flt(r["wear_min"]), Flt(r["wear_max"]), Pic(r["picture"]));
            if (!into.TryGetValue(s.Def, out var list))
                into[s.Def] = list = new List<Skin>();
            list.Add(s);
            pairs[(s.Def, s.Paint)] = s;
        }
        foreach (var list in into.Values)
            list.Sort((a, b) => a.Rarity != b.Rarity ? b.Rarity.CompareTo(a.Rarity) : string.CompareOrdinal(a.Name, b.Name));
    }

    private static IEnumerable<Dictionary<string, string>> Rows(string dir, string file)
    {
        var lines = File.ReadAllLines(Path.Combine(dir, file));
        if (lines.Length == 0)
            yield break;
        var head = lines[0].Split('\t');
        for (var i = 1; i < lines.Length; i++)
        {
            if (lines[i].Length == 0)
                continue;
            var cols = lines[i].Split('\t');
            var row = new Dictionary<string, string>(head.Length);
            for (var k = 0; k < head.Length; k++)
                row[head[k]] = k < cols.Length ? cols[k] : "";
            yield return row;
        }
    }

    private static int Int(string s) => int.TryParse(s, NumberStyles.Integer, CultureInfo.InvariantCulture, out var v) ? v : 0;

    private static float Flt(string s) => float.TryParse(s, NumberStyles.Float, CultureInfo.InvariantCulture, out var v) ? v : 0f;
}
