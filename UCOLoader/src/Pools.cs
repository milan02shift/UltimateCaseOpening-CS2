// UCO items the loader can give (drops, activity cases, medals): catalog/uco_items.tsv + uco_rules.tsv, written by the
// website's tools/build_data.py from the same CS2 files + prices as the website (keys, rarity, price, picture match).
using System.Globalization;
using System.Text.RegularExpressions;

namespace UCOLoader;

public sealed record UItem(string Ref, int Type, string Key, int Rarity, double Price, string Flags, string Kind,
    float WearMin, float WearMax, string Name, string Img)
{
    public bool Knife => Flags.Contains('k');
    public bool Gloves => Flags.Contains('g');
    public bool Unique => Flags.Contains('u');
    public bool Special => Knife || Gloves;
    public bool HasWear => Type is 0 or 1;
}

public sealed record Goal(int Id, float Hours, double Money, int Cases, int AgentCases, double Multiplier);

internal sealed class Pools
{
    public const int Covert = 6;

    public readonly Dictionary<string, UItem> ByRef = new();
    public readonly List<UItem> Cases = new();        // real CS2 weapon cases on the market
    public readonly List<UItem> AgentCases = new();
    public readonly List<UItem> StickerCapsules = new();
    public readonly List<UItem> CovertSkins = new();  // guns, rarity Covert (no knives / gloves)
    public readonly List<UItem> CommonSkins = new();  // guns, rarity below Covert
    public readonly List<UItem> Stickers = new();     // stickers on the market (Care Package)
    public readonly List<UItem> Graffiti = new();     // sealed graffiti on the market (Care Package)
    public readonly Dictionary<string, MapBox> MapBoxes = new(StringComparer.OrdinalIgnoreCase);   // map -> its boxes
    public readonly List<UItem> UniquePool = new();   // items in no container and not on the market (unique map drops)
    public readonly HashSet<string> NoUniqueMaps = new(StringComparer.OrdinalIgnoreCase);
    /// <summary>uco_rules.tsv: paint kits drawn on the gun's old (legacy) model + each gun's own sticker spots on the
    /// old / new model (from the 3D viewer's model data)</summary>
    public readonly HashSet<int> LegacyPaints = new();
    public readonly Dictionary<int, (int Legacy, int Hd)> Spots = new();

    /// <summary>how many own sticker spots this gun + finish has (0 = not known: every place has its own)</summary>
    public int StickerSpots(int def, int paint) =>
        Spots.TryGetValue(def, out var s) ? (LegacyPaints.Contains(paint) ? s.Legacy : s.Hd) : 0;
    public readonly SortedDictionary<int, int> UniqueSteps = new();   // players -> drops
    public readonly SortedDictionary<int, Goal> Goals = new();

    /// <summary>the NEWEST Service Medal in the catalog: level -> item; rank 40 gives only this one, it is never a unique
    /// drop (older years stay unique). A new CS2 medal (catalog update) takes over by itself.</summary>
    public readonly SortedDictionary<int, UItem> RankMedal = new();
    public int RankMedalYear;

    private static readonly Regex MedalName = new(@"^(\d{4}) Service Medal \(Level (\d+)\)$", RegexOptions.CultureInvariant);

    /// <summary>a map's own collection boxes and souvenir packages</summary>
    public sealed class MapBox
    {
        public readonly List<UItem> Collections = new();
        public readonly List<UItem> Souvenirs = new();
    }

    /// <summary>collection box key -> map (only map collections; theme collections like Norse / Havoc have no map). The
    /// website's builder reads it out of the game files (uco_rules.tsv "box_maps"), so a new map needs no new plugin;
    /// this list and SouvenirWords are only for an older catalog without that line.</summary>
    private static readonly Dictionary<string, string> CollectionMaps = new()
    {
        ["4882"] = "de_anubis", ["set_dust"] = "de_dust", ["set_train_2021"] = "de_train", ["set_canals"] = "de_canals",
        ["set_stmarc"] = "de_stmarc", ["set_baggage"] = "ar_baggage", ["set_bank"] = "de_bank", ["set_safehouse"] = "de_safehouse",
        ["set_assault"] = "cs_assault", ["set_aztec"] = "de_aztec", ["set_italy"] = "cs_italy", ["set_lake"] = "de_lake",
        ["set_militia"] = "cs_militia", ["set_office"] = "cs_office",
        // map collections that have only souvenir packages in CS2: the website sells them as Collections of their own
        ["set_dust_2"] = "de_dust2", ["set_dust_2_2021"] = "de_dust2", ["set_inferno"] = "de_inferno", ["set_inferno_2"] = "de_inferno",
        ["set_nuke"] = "de_nuke", ["set_nuke_2"] = "de_nuke", ["set_mirage"] = "de_mirage", ["set_mirage_2021"] = "de_mirage",
        ["set_train"] = "de_train", ["set_train_2025"] = "de_train", ["set_overpass"] = "de_overpass",
        ["set_overpass_2024"] = "de_overpass", ["set_cobblestone"] = "de_cbble", ["set_cache"] = "de_cache",
        ["set_vertigo"] = "de_vertigo", ["set_vertigo_2021"] = "de_vertigo", ["set_op10_ancient"] = "de_ancient",
    };

    /// <summary>souvenir package name word -> map ("ESL One Cologne 2014 Dust II Souvenir Package" -> de_dust2)</summary>
    private static readonly (string Word, string Map)[] SouvenirWords =
    [
        ("dust ii", "de_dust2"), ("inferno", "de_inferno"), ("mirage", "de_mirage"), ("nuke", "de_nuke"), ("train", "de_train"),
        ("cache", "de_cache"), ("cobblestone", "de_cbble"), ("overpass", "de_overpass"), ("vertigo", "de_vertigo"),
        ("ancient", "de_ancient"), ("anubis", "de_anubis"),
    ];

    private static string? SouvenirMap(string name)
    {
        var low = " " + name.ToLowerInvariant() + " ";
        foreach (var (w, m) in SouvenirWords)
        {
            if (low.Contains(" " + w + " ", StringComparison.Ordinal))
                return m;
        }
        return null;
    }

    private MapBox Box(string map)
    {
        if (!MapBoxes.TryGetValue(map, out var b))
            MapBoxes[map] = b = new MapBox();
        return b;
    }

    /// <summary>the boxes of the map being played ("de_dust2", also "workshop/123/de_dust2"), null = none</summary>
    public MapBox? ForMap(string map) =>
        MapBoxes.TryGetValue(MapKey(map), out var b) && (b.Collections.Count > 0 || b.Souvenirs.Count > 0) ? b : null;

    /// <summary>plain map name ("workshop/123/de_cache" -> "de_cache")</summary>
    public static string MapKey(string map)
    {
        var m = map.Replace('\\', '/');
        return m[(m.LastIndexOf('/') + 1)..];
    }

    /// <summary>unique map drops of a match end on this map with this many players on T / CT (0 = none: a premier map,
    /// fewer players than the first step, or an empty unique pool). <paramref name="steps"/> = the loader cfg's
    /// UniqueDropSteps "10:2 20:3 30:5"; empty = the website's list (unique_drops).</summary>
    public int UniqueCount(string map, int players, string? steps = null)
    {
        if (UniquePool.Count == 0 || NoUniqueMaps.Contains(MapKey(map)))
            return 0;
        var n = 0;
        foreach (var (pl, c) in string.IsNullOrWhiteSpace(steps) ? UniqueSteps : ParseSteps(steps))
        {
            if (pl > 0 && players >= pl)
                n = Math.Clamp(c, 0, 64);
        }
        return n;
    }

    /// <summary>"10:2 20:3 30:5" -> players -> how many (bad parts are skipped)</summary>
    public static SortedDictionary<int, int> ParseSteps(string s)
    {
        var d = new SortedDictionary<int, int>();
        foreach (var kv in s.Split(' ', StringSplitOptions.RemoveEmptyEntries))
        {
            var x = kv.Split(':');
            if (x.Length == 2 && int.TryParse(x[0], NumberStyles.Integer, CultureInfo.InvariantCulture, out var pl) &&
                int.TryParse(x[1], NumberStyles.Integer, CultureInfo.InvariantCulture, out var c) && pl > 0)
                d[pl] = c;
        }
        return d;
    }

    /// <summary>uco_rules.tsv "box_maps": box key -> map; null = an older catalog without it</summary>
    private static Dictionary<string, string>? BoxMaps(string rules)
    {
        foreach (var line in File.ReadLines(rules))
        {
            if (!line.StartsWith("box_maps\t", StringComparison.Ordinal))
                continue;
            var d = new Dictionary<string, string>();
            foreach (var kv in line[9..].Split(' ', StringSplitOptions.RemoveEmptyEntries))
            {
                var x = kv.Split(':');
                if (x.Length == 2 && x[0].Length > 0 && x[1].Length > 0)
                    d[x[0]] = x[1];
            }
            return d.Count > 0 ? d : null;
        }
        return null;
    }

    public static Pools Load(string dir)
    {
        var p = new Pools();
        var rules = Path.Combine(dir, "uco_rules.tsv");
        var boxMaps = BoxMaps(rules);
        string? MapOf(UItem box) => boxMaps != null ? boxMaps.GetValueOrDefault(box.Key)
            : box.Kind == "souvenir" ? SouvenirMap(box.Name) : CollectionMaps.GetValueOrDefault(box.Key);
        var medals = new List<(int Year, int Level, UItem It)>();
        foreach (var line in File.ReadLines(Path.Combine(dir, "uco_items.tsv")))
        {
            if (line.Length == 0 || line[0] == '#')
                continue;
            var f = line.Split('\t');
            if (f.Length < 11)
                continue;
            var it = new UItem(f[0], I(f[1]), f[2], I(f[3]), D(f[4]), f[5], f[6], (float)D(f[7]), (float)D(f[8]), f[9], f[10]);
            p.ByRef[it.Ref] = it;
            if (it.Type == 5 && MedalName.Match(it.Name) is { Success: true } mm)
                medals.Add((I(mm.Groups[1].Value), I(mm.Groups[2].Value), it));
            var market = it.Price > 0;
            if (it.Unique)
                p.UniquePool.Add(it);
            if (!market || it.Unique)
                continue;   // a unique item (in no case) drops only as a unique map drop
            switch (it.Type)
            {
                case 8 when it.Kind == "weapon_case":
                    p.Cases.Add(it);
                    break;
                case 8 when it.Kind == "agent_capsule":
                    p.AgentCases.Add(it);
                    break;
                case 8 when it.Kind == "sticker_capsule":
                    p.StickerCapsules.Add(it);
                    break;
                case 0 when !it.Special && it.Rarity == Covert:
                    p.CovertSkins.Add(it);
                    break;
                case 0 when !it.Special && it.Rarity is > 0 and < Covert:
                    p.CommonSkins.Add(it);
                    break;
                case 8 when it.Kind == "collection" && MapOf(it) is { } cm:
                    p.Box(cm).Collections.Add(it);
                    break;
                case 8 when it.Kind == "souvenir" && MapOf(it) is { } sm:
                    p.Box(sm).Souvenirs.Add(it);
                    break;
                case 3:
                    p.Stickers.Add(it);
                    break;
                case 7:
                    p.Graffiti.Add(it);
                    break;
            }
        }
        if (medals.Count > 0)
        {
            p.RankMedalYear = medals.Max(m => m.Year);
            foreach (var (year, level, it) in medals)
            {
                if (year == p.RankMedalYear && level > 0)
                    p.RankMedal[level] = it;
            }
            // an older catalog still has it in the unique pool: never a unique drop
            p.UniquePool.RemoveAll(it => p.RankMedal.ContainsValue(it));
        }
        foreach (var line in File.ReadLines(rules))
        {
            if (line.Length == 0 || line[0] == '#')
                continue;
            var f = line.Split('\t');
            switch (f[0])
            {
                case "no_unique_maps" when f.Length > 1:
                    foreach (var m in f[1].Split(' ', StringSplitOptions.RemoveEmptyEntries))
                        p.NoUniqueMaps.Add(m);
                    break;
                case "legacy_paints" when f.Length > 1:
                    foreach (var x in f[1].Split(' ', StringSplitOptions.RemoveEmptyEntries))
                        p.LegacyPaints.Add(I(x));
                    break;
                case "sticker_spots" when f.Length > 1:
                    foreach (var kv in f[1].Split(' ', StringSplitOptions.RemoveEmptyEntries))
                    {
                        var x = kv.Split(':', '/');
                        if (x.Length == 3)
                            p.Spots[I(x[0])] = (I(x[1]), I(x[2]));
                    }
                    break;
                case "unique_drops" when f.Length > 1:
                    foreach (var kv in f[1].Split(' ', StringSplitOptions.RemoveEmptyEntries))
                    {
                        var x = kv.Split(':');
                        if (x.Length == 2)
                            p.UniqueSteps[I(x[0])] = I(x[1]);
                    }
                    break;
                case "activity" when f.Length > 2:
                    var v = f[2].Split(' ', StringSplitOptions.RemoveEmptyEntries).Select(kv => kv.Split(':'))
                        .Where(x => x.Length == 2).ToDictionary(x => x[0], x => D(x[1]));
                    var id = I(f[1]);
                    if (id is >= 1 and <= 31)
                    {
                        p.Goals[id] = new Goal(id, (float)v.GetValueOrDefault("hours"), v.GetValueOrDefault("money"),
                            (int)v.GetValueOrDefault("cases"), (int)v.GetValueOrDefault("agent_cases"), v.GetValueOrDefault("multiplier"));
                    }
                    break;
            }
        }
        return p;
    }

    public UItem? Get(int type, string key) => ByRef.GetValueOrDefault($"{type}:{key}");

    private static int I(string s) => int.TryParse(s, NumberStyles.Integer, CultureInfo.InvariantCulture, out var v) ? v : 0;

    private static double D(string s) =>
        double.TryParse(s, NumberStyles.Float, CultureInfo.InvariantCulture, out var v) && double.IsFinite(v) ? v : 0;
}
