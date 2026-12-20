<?php
declare(strict_types=1);

/**
 * Containers (app/data/cases.php). Roll: the rare special item 0.26 % (always when the case has no normal items), else
 * the grades in the case weighted 5^k (lowest grade biggest), uniform inside the grade; StatTrak 10 % for skins (knives
 * too), never from souvenir / collection, and only on a skin that really has StatTrak (items.php "st"); a music box
 * named "StatTrak..." is always StatTrak.
 */
final class Cases
{
    private const ODDS_SPECIAL = 0.0026;
    private const TIER_RATIO = 5;
    private const ST_CHANCE = 0.10;
    /** menu order of the categories */
    public const CATEGORIES = [   // i18n-keys-begin (shown translated)
        'Weapon Cases', 'Souvenir Packages', 'Collections', 'Sticker Capsules', 'Graffiti Boxes',
        'Patch Capsules', 'Agent Capsules', 'Music Kit Boxes', 'Pins and Collectibles', 'Weapon Type Cases', 'Knife Cases',
        'Glove Cases', 'Custom Cases',
    ];   // i18n-keys-end
    private const MYSTERY = 'https://raw.githubusercontent.com/ByMykel/counter-strike-image-tracker/main/static/panorama/images/econ/weapon_cases/default_rare_item_png.png';

    /** these categories go the other way: "All Knives / All Gloves Case" and the AK-47 Case first (every other list:
     *  newest first) */
    private const AS_CSGO = ['Weapon Type Cases', 'Knife Cases', 'Glove Cases'];

    private static array $resolved = [];

    /** every openable case (cases/*.cfg) by key */
    public static function all(): array
    {
        return Items::data('cases');
    }

    public static function get(string $key): ?array
    {
        $c = self::all()[$key] ?? null;
        if ($c === null) {
            return null;
        }
        $c['key'] = $key;
        return $c;
    }

    /** normal items + rare list as registry entries (unknown refs skipped) */
    public static function contents(array $c): array
    {
        $k = (string)$c['key'];
        if (isset(self::$resolved[$k])) {
            return self::$resolved[$k];
        }
        $norm = [];
        foreach ((array)$c['items'] as $ref) {
            $it = self::ref((string)$ref);
            if ($it !== null) {
                $norm[] = $it;
            }
        }
        $rare = [];
        $list = (array)$c['rare'];
        if (!$list && ($c['rare_pool'] ?? '') !== '') {
            $list = Items::data('pools')[(string)$c['rare_pool']] ?? [];
        }
        foreach ($list as $ref) {
            $it = self::ref((string)$ref);
            if ($it !== null) {
                $rare[] = $it;
            }
        }
        return self::$resolved[$k] = [$norm, $rare];
    }

    private static function ref(string $ref): ?array
    {
        if (!preg_match('/^(\d):(.+)$/', $ref, $m)) {
            return null;
        }
        return Items::get((int)$m[1], $m[2]);
    }

    /**
     * Config custom_case_price: 'odds' = a Weapon Type / Knife / Glove Case (kind custom) costs what one opening gives
     * on average (the odds of roll()); 'average' (default) = the average of every item inside, each counted once.
     */
    public static function byOdds(array $c): bool
    {
        return ($c['kind'] ?? '') === 'custom' && Cfg::get('custom_case_price', 'average') === 'odds';
    }

    private static array $odds = [];

    /** what one opening gives on average = the odds of roll() x Items::price (already x price_multiplier), not rounded */
    public static function oddsValue(array $c): float
    {
        $k = (string)$c['key'];
        if (isset(self::$odds[$k])) {
            return self::$odds[$k];
        }
        [$norm, $rare] = self::contents($c);
        $avg = static function (array $list): float {
            $s = 0.0;
            foreach ($list as $it) {
                $s += Items::price($it);
            }
            return $list ? $s / count($list) : 0.0;
        };
        if (!$norm) {
            return self::$odds[$k] = $avg($rare);   // knife / glove case: every item the same chance
        }
        $byGrade = [];
        foreach ($norm as $it) {
            $byGrade[Items::rarity($it)][] = $it;
        }
        ksort($byGrade);
        $n = count($byGrade);
        $i = 0;
        $total = 0;
        $w = [];
        foreach (array_keys($byGrade) as $g) {
            $w[$g] = self::TIER_RATIO ** ($n - 1 - $i++);
            $total += $w[$g];
        }
        $ev = 0.0;
        foreach ($byGrade as $g => $list) {
            $ev += $w[$g] / $total * $avg($list);
        }
        if ($rare) {
            $ev = (1 - self::ODDS_SPECIAL) * $ev + self::ODDS_SPECIAL * $avg($rare);
        }
        return self::$odds[$k] = $ev;
    }

    /** price to open (not owned) / buy: cfg price x multiplier; <= 0 = average of the contents, rounded to cents;
     *  custom_case_price 'odds' = oddsValue for a custom case */
    public static function price(array $c): float
    {
        if (isset($c['key']) && self::byOdds($c)) {
            return round(self::oddsValue($c), 2);
        }
        $p = (float)($c['price'] ?? 0);
        if ($p > 0) {
            return round($p * (float)Cfg::get('price_multiplier', 1.0), 2);
        }
        [$norm, $rare] = self::contents($c);
        $all = array_merge($norm, $rare);
        if (!$all) {
            return 0.0;
        }
        $sum = 0.0;
        foreach ($all as $it) {
            $sum += Items::price($it);
        }
        return round($sum / count($all), 2);
    }

    /** picture of a case: its own, else the dearest item inside, else the mystery picture */
    public static function pictureOf(string $key): string
    {
        $c = self::all()[$key] ?? null;
        if ($c !== null && ($c['img'] ?? '') !== '') {
            return (string)$c['img'];
        }
        if ($c !== null) {
            $c['key'] = $key;
            [$norm, $rare] = self::contents($c);
            $best = null;
            $bp = -1.0;
            foreach (array_merge($norm, $rare) as $it) {
                $p = Items::price($it);
                if ($p > $bp && ($it['img'] ?? '') !== '') {
                    $bp = $p;
                    $best = $it;
                }
            }
            if ($best !== null) {
                return (string)$best['img'];
            }
        }
        return self::MYSTERY;
    }

    /** roll one item: [registry item, special?] or null when nothing can come out */
    public static function roll(array $c): ?array
    {
        [$norm, $rare] = self::contents($c);
        if ($rare && (!$norm || Items::rand() < self::ODDS_SPECIAL)) {
            return [$rare[random_int(0, count($rare) - 1)], true];
        }
        if (!$norm) {
            return null;
        }
        $byGrade = [];
        foreach ($norm as $it) {
            $byGrade[Items::rarity($it)][] = $it;
        }
        ksort($byGrade);
        $grades = array_keys($byGrade);
        $n = count($grades);
        $total = 0;
        $w = [];
        foreach ($grades as $i => $g) {
            $w[$g] = self::TIER_RATIO ** ($n - 1 - $i);
            $total += $w[$g];
        }
        $x = random_int(0, $total - 1);
        foreach ($grades as $g) {
            if ($x < $w[$g]) {
                $list = $byGrade[$g];
                return [$list[random_int(0, count($list) - 1)], false];
            }
            $x -= $w[$g];
        }
        return null;
    }

    /** StatTrak of an opened item: 0 = StatTrak, -1 = not */
    public static function rollStatTrak(array $c, array $it): int
    {
        $t = (int)$it['t'];
        if ($t === Items::MUSIC) {
            return str_starts_with((string)$c['name'], 'StatTrak') ? 0 : -1;
        }
        if ($t !== Items::SKIN || in_array((string)($c['kind'] ?? ''), ['souvenir', 'collection'], true) || empty($it['st'])) {
            return -1;   // no StatTrak version of this skin exists (e.g. AWP | Dragon Lore from the Rifle Case)
        }
        return Items::rand() < (float)Cfg::get('stattrak_chance', self::ST_CHANCE) ? 0 : -1;
    }

    /**
     * CS2 terminal (Sealed Genesis / Dead Hand Terminal): no key, it OFFERS one item at that item's price - pay it to
     * keep the item, or decline. The game names every one "... Terminal".
     */
    public static function isTerminal(array $c): bool
    {
        return str_ends_with((string)($c['name'] ?? ''), ' Terminal');
    }

    /**
     * The case list grouped by category (menu order), each with picture + price: terminals first, then the newest - the
     * oldest at the bottom. Weapon Type / Knife / Glove Cases go the other way (see above).
     */
    public static function grouped(): array
    {
        $groups = [];
        foreach (self::all() as $key => $c) {
            $groups[(string)($c['category'] ?? 'Weapon Cases')][] = ['key' => (string)$key, 'name' => (string)$c['name'],
                'img' => self::pictureOf((string)$key), 'price' => self::price($c + ['key' => $key]), 'order' => (int)$c['order'],
                'terminal' => self::isTerminal($c)];
        }
        $out = [];
        $cats = array_merge(self::CATEGORIES, array_diff(array_keys($groups), self::CATEGORIES));
        foreach ($cats as $cat) {
            if (!empty($groups[$cat])) {
                $list = $groups[$cat];
                $up = in_array($cat, self::AS_CSGO, true);
                usort($list, static fn($a, $b) => $b['terminal'] <=> $a['terminal']
                    ?: ($up ? $a['order'] <=> $b['order'] : $b['order'] <=> $a['order']));
                $out[] = ['name' => $cat, 'cases' => $list];
            }
        }
        return $out;
    }

    /**
     * skin search on the Cases page: items whose name has every word of $q, each with the containers it can
     * come out of (normal or rare/special) and whether it is a unique map drop. Items in neither are left out.
     */
    public static function where(string $q, int $limit = 48): array
    {
        $words = array_values(array_filter(preg_split('/\s+/u', mb_strtolower(trim($q))) ?: [], static fn($w) => $w !== ''));
        if (!$words || mb_strlen(implode('', $words)) < 2) {
            return [];
        }
        $in = [];
        $pools = Items::data('pools');
        foreach (self::all() as $key => $c) {
            // the rare pool of a case with normal items stays hidden; a knife / glove case (no normal items) lists its
            // rare items as its contents
            $list = (array)$c['items'] ?: ((array)$c['rare'] ?: (($c['rare_pool'] ?? '') !== '' ? ($pools[(string)$c['rare_pool']] ?? []) : []));
            foreach ($list as $ref) {
                $in[(string)$ref][(string)$key] = true;
            }
        }
        $uniq = array_flip(array_map('strval', (array)(Items::data('unique')['items'] ?? [])));
        $hits = [];
        foreach (Items::data('items') as $ref => $it) {
            $ref = (string)$ref;
            if (!isset($in[$ref]) && !isset($uniq[$ref])) {
                continue;
            }
            $name = mb_strtolower((string)$it['name']);
            foreach ($words as $w) {
                if (!str_contains($name, $w)) {
                    continue 2;
                }
            }
            $hits[] = [$ref, $it];
            if (count($hits) >= 400) {
                break;
            }
        }
        usort($hits, static fn($a, $b) => strcmp((string)$a[1]['name'], (string)$b[1]['name']));
        $out = [];
        $all = self::all();
        foreach (array_slice($hits, 0, $limit) as [$ref, $it]) {
            $from = [];
            foreach (array_keys($in[$ref] ?? []) as $key) {
                $c = $all[$key];
                $from[] = ['key' => (string)$key, 'name' => (string)$c['name'], 'cat' => t((string)($c['category'] ?? '')),   /* i18n-var */
                    'img' => self::pictureOf((string)$key)];
            }
            $out[] = ['item' => Items::brief($it), 'from' => $from, 'unique' => isset($uniq[$ref])];
        }
        return ['rows' => $out, 'more' => count($hits) > $limit];
    }

    /**
     * Case page: contents worst -> best, then ONE gold "Rare Special Item" tile - which items it can be is NOT sent;
     * 'special' = the case has such a pool. A knife / glove case (no normal items) lists its rare items as its contents
     * ('rare').
     */
    public static function view(array $c): array
    {
        [$norm, $rare] = self::contents($c);
        $items = array_map([Items::class, 'brief'], $norm);
        usort($items, static fn($a, $b) => $a['r'] <=> $b['r'] ?: strcmp($a['full'], $b['full']));
        $r = [];
        if (!$items) {
            $r = array_map([Items::class, 'brief'], $rare);
            usort($r, static fn($a, $b) => strcmp($a['full'], $b['full']));
        }
        return ['key' => (string)$c['key'], 'name' => (string)$c['name'], 'img' => self::pictureOf((string)$c['key']),
            'price' => self::price($c), 'category' => (string)($c['category'] ?? ''), 'kind' => (string)($c['kind'] ?? ''),
            'items' => $items, 'rare' => $r, 'special' => $items && $rare, 'terminal' => self::isTerminal($c),
            'st' => !in_array((string)($c['kind'] ?? ''), ['souvenir', 'collection'], true)];
    }
}
