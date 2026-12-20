<?php
declare(strict_types=1);

/**
 * UCO item registry (app/data/*.php made by tools/build_data.py). An item is "<type>:<item_key>" = uc_items.type +
 * uc_items.item_key. A skin key "<def>_<paint>" that is not in the registry = an admin's made-up skin (weapon + paint
 * kit), worth a flat $0.03.
 */
final class Items
{
    public const SKIN = 0;
    public const GLOVE = 1;
    public const AGENT = 2;
    public const STICKER = 3;
    public const MUSIC = 4;
    public const COIN = 5;
    public const PATCH = 6;
    public const GRAFFITI = 7;
    public const CASE = 8;
    /** CS2 charm (keychain def id, or h<reel> = souvenir highlight charm): hangs on a gun, not an equip slot */
    public const KEYCHAIN = 9;
    /** CS2 STORE tool (Tools.php): casket, tag, slab, stswap, detach_pack */
    public const TOOL = 10;
    public const TYPE_NAMES = [0 => 'Weapon', 1 => 'Gloves', 2 => 'Agent', 3 => 'Sticker', 4 => 'Music Kit', 5 => 'Collectible',
        6 => 'Patch', 7 => 'Graffiti', 8 => 'Container', 9 => 'Charm', 10 => 'Tool'];
    /** CS2 keychain 37 = kc_sticker_display_case: the charm a Sticker Slab makes (a sticker sealed in it) */
    public const SLAB_CHARM = 37;

    /** grades and their colours; 99 = gloves "Extraordinary" */
    public const RARITY_COLOR = [0 => '#b0c3d9', 1 => '#b0c3d9', 2 => '#5e98d9', 3 => '#4b69ff', 4 => '#8847ff', 5 => '#d32ce6',
        6 => '#eb4b4b', 7 => '#e4ae39', 99 => '#eb4b4b'];
    // i18n-keys-begin (grade names: shown translated on the website, English in logs)
    private const RARITY_WEAPON = [0 => 'Stock', 1 => 'Consumer Grade', 2 => 'Industrial Grade', 3 => 'Mil-Spec', 4 => 'Restricted',
        5 => 'Classified', 6 => 'Covert', 7 => 'Contraband', 99 => 'Extraordinary'];
    private const RARITY_OTHER = [0 => 'Stock', 1 => 'Base Grade', 2 => 'Base Grade', 3 => 'High Grade', 4 => 'Remarkable',
        5 => 'Exotic', 6 => 'Extraordinary', 7 => 'Contraband', 99 => 'Extraordinary'];
    private const RARITY_AGENT = [3 => 'Distinguished', 4 => 'Exceptional', 5 => 'Superior', 6 => 'Master'];
    // i18n-keys-end

    public const WEARS = ['FN' => [0.0, 0.07], 'MW' => [0.07, 0.15], 'FT' => [0.15, 0.38], 'WW' => [0.38, 0.45], 'BS' => [0.45, 1.0]];
    public const WEAR_NAMES = ['FN' => 'Factory New', 'MW' => 'Minimal Wear', 'FT' => 'Field-Tested', 'WW' => 'Well-Worn', 'BS' => 'Battle-Scarred'];
    /** real CS:GO grade odds of an opened / dropped skin */
    private const WEAR_ODDS = ['FN' => 0.03, 'MW' => 0.24, 'FT' => 0.33, 'WW' => 0.24, 'BS' => 0.16];
    /** price by wear when the price data has no figure for that wear (FT = 1.00) */
    private const WEAR_MULT = ['FN' => 1.60, 'MW' => 1.20, 'FT' => 1.00, 'WW' => 0.80, 'BS' => 0.68];
    private const ST_MULT = 1.35;
    public const MADEUP_PRICE = 0.03;
    /** made-up skins (no real picture) = the case's "Rare Special Item" picture */
    public const MADEUP_IMG = 'https://raw.githubusercontent.com/ByMykel/counter-strike-image-tracker/main/static/panorama/images/econ/weapon_cases/default_rare_item_png.png';

    /* ---- equip slots (ucs_equip.slot) ---- */
    public const SLOT_KNIFE = 500;
    public const SLOT_GLOVES = 5000;
    public const SLOT_AGENT = 4000;
    public const SLOT_COIN = 6000;
    public const SLOT_MUSIC = 7000;
    public const SLOT_SPRAY = 8000;
    public const TEAM = ['t' => 2, 'ct' => 3];
    /** guns of each side's buy menu = the gun slots that side has; CS2: the Zeus x27 (31, both sides) has its own loadout
     *  tab */
    public const GUNS = [
        't' => ['pistol' => [4, 2, 36, 30, 63, 1, 64], 'heavy' => [35, 25, 29, 14, 28], 'zeus' => [31],
            'smg' => [17, 33, 23, 24, 19, 26], 'rifle' => [13, 7, 40, 39, 9, 11]],
        'ct' => ['pistol' => [32, 61, 2, 36, 3, 63, 1, 64], 'heavy' => [35, 25, 27, 14, 28], 'zeus' => [31],
            'smg' => [34, 33, 23, 24, 19, 26], 'rifle' => [10, 16, 60, 40, 8, 9, 38]],
    ];
    public const KNIVES = [500, 503, 505, 506, 507, 508, 509, 512, 514, 515, 516, 517, 518, 519, 520, 521, 522, 523, 525, 526];
    /** CS2 gear with skins worn by both sides: Zeus x27 (31) */
    public const GEAR = [31];
    /** music: def 0 = Valve CS2 (kit 1, the game's default), 70 = Valve CS:GO (valve_01, the kit CS:GO players have free
     *  next to CS2), 2 = Valve CS:GO 2012 (valve_02, the game has no name for it), 999 = None (silence, only when picked) */
    public const MUSIC_NONE = 999;
    /** !lo weapon groups: cookie -> [side, option 0 def, option 1 def] */
    public const LO_GROUPS = [
        'loadout_p2000_usps' => ['ct', 32, 61], 'loadout_57_cz' => ['ct', 3, 63], 'loadout_deagle_r8' => ['ct', 1, 64],
        'loadout_m4a4_m4a1s' => ['ct', 16, 60], 'loadout_mp7_mp5' => ['ct', 33, 23], 'loadout_tec9_cz' => ['t', 30, 63],
        'loadout_deagle_r8_t' => ['t', 1, 64], 'loadout_mp7_mp5_t' => ['t', 33, 23],
    ];

    private static array $cache = [];

    /** data file app/data/<name>.php (opcache keeps it in memory) */
    public static function data(string $name): array
    {
        if (!isset(self::$cache[$name])) {
            $f = APP_DIR . '/data/' . $name . '.php';
            $d = is_file($f) ? require $f : null;
            if (!is_array($d)) {
                Dbg::err('data_bad', ['f' => $name]);
                $d = [];
            }
            self::$cache[$name] = $d;
        }
        return self::$cache[$name];
    }

    /** registry entry, a made-up skin (weapon + paint kit) or null */
    public static function get(int $type, string $key): ?array
    {
        $it = self::data('items')[$type . ':' . $key] ?? null;
        if ($it !== null) {
            return $it;
        }
        // Sticker Slab charm "s<sticker kit>" (CS2 Sticker Slab tool): the sticker sealed in keychain 37
        if ($type === self::KEYCHAIN && preg_match('/^s(\d{1,10})$/', $key, $m)) {
            $st = self::data('items')['3:' . $m[1]] ?? null;
            if ($st !== null) {
                return ['name' => 'Sticker Slab | ' . preg_replace('/^Sticker \| /', '', (string)$st['name']), 'rarity' => (int)($st['rarity'] ?? 1),
                    'defindex' => self::SLAB_CHARM, 'code' => 'kc_sticker_display_case', 'sticker' => (int)$m[1],
                    'img' => (string)(self::data('items')['10:slab']['img'] ?? ''), 'stimg' => (string)($st['img'] ?? ''),
                    'price' => (float)(self::data('prices')['3:' . $m[1]]['price'] ?? ($st['price'] ?? 0)), 't' => self::KEYCHAIN, 'k' => $key];
            }
            return null;
        }
        if ($type === self::SKIN && preg_match('/^(\d+)_(\d+)$/', $key, $m)) {
            $w = self::data('weapons')[(int)$m[1]] ?? null;
            $p = self::data('paints')[(int)$m[2]] ?? null;
            if ($w !== null && $p !== null) {
                return ['name' => ((int)$w['knife'] ? "\u{2605} " : '') . $w['name'] . ' | ' . $p['name'], 'rarity' => (int)($p['rarity'] ?? 1),
                    'defindex' => (int)$m[1], 'class' => $w['class'], 'paint' => (int)$m[2], 'wear_min' => (float)($p['wear_min'] ?? 0),
                    'wear_max' => (float)($p['wear_max'] ?? 1), 'knife' => (int)$w['knife'], 't' => 0, 'k' => $key, 'img' => self::MADEUP_IMG,
                    'madeup' => true];
            }
        }
        return null;
    }

    public static function weapon(int $def): ?array
    {
        return self::data('weapons')[$def] ?? null;
    }

    public static function isKnife(array $it): bool
    {
        return (int)$it['t'] === self::SKIN && (!empty($it['knife']) || in_array((int)($it['defindex'] ?? 0), self::KNIVES, true));
    }

    /** CS2: a charm hangs on guns + Zeus (catalog "charm" 1), never on knives */
    public static function charmable(array $it): bool
    {
        return (int)$it['t'] === self::SKIN && !self::isKnife($it)
            && !empty(self::data('catalog')['weapons'][(int)($it['defindex'] ?? 0)]['charm']);
    }

    /**
     * uc_items.charm ('' = none): "<charm item_key>:<seed>" or, when the charm was moved, "<key>:<seed>:<x>:<y>:<z>" =
     * the game's "keychain slot 0 offset x/y/z" (the gun's model space, inches from the back end; no offset = the gun's
     * own charm point). VARCHAR(32): x CHARM_X_MIN..CHARM_X (each gun has its own 0), y / z +-CHARM_YZ, 1 decimal.
     */
    public static function packCharm(string $key, int $seed, ?array $pos = null): string
    {
        $s = $key . ':' . max(0, $seed);
        if ($pos !== null) {
            $s .= sprintf(':%.1F:%.1F:%.1F', self::clampF($pos[0], self::CHARM_X_MIN, self::CHARM_X), self::clampF($pos[1], -self::CHARM_YZ, self::CHARM_YZ),
                self::clampF($pos[2], -self::CHARM_YZ, self::CHARM_YZ));
        }
        return $s;
    }

    public const CHARM_X_MIN = -20.0;
    public const CHARM_X = 45.0;
    public const CHARM_YZ = 12.0;
    /** free sticker place (CS2 "sticker slot N offset x/y", from the place's own spot) + rotation in degrees */
    public const STK_XY = 0.5;

    public static function clampF(float $v, float $lo, float $hi): float
    {
        return is_finite($v) ? max($lo, min($hi, $v)) : 0.0;
    }

    /** uc_items.charm -> [item_key, seed, ?[x, y, z]] or null */
    public static function parseCharm(string $s): ?array
    {
        if (!preg_match('/^([hs]?\d{1,10}):(\d{1,10})(?::(-?\d{1,3}(?:\.\d{1,3})?):(-?\d{1,3}(?:\.\d{1,3})?):(-?\d{1,3}(?:\.\d{1,3})?))?$/', $s, $m)) {
            return null;
        }
        return [$m[1], (int)$m[2], isset($m[3]) && $m[3] !== '' ? [(float)$m[3], (float)$m[4], (float)$m[5]] : null];
    }

    /** knives + gloves = "special" (rare special items, never in trade up / gifts) */
    public static function isSpecial(array $it): bool
    {
        return self::isKnife($it) || (int)$it['t'] === self::GLOVE;
    }

    /** grade: every knife = Covert, gloves 99 */
    public static function rarity(array $it): int
    {
        if (self::isKnife($it)) {
            return 6;
        }
        if ((int)$it['t'] === self::GLOVE) {
            return 99;
        }
        return (int)($it['rarity'] ?? 1);
    }

    public static function rarityLabel(array $it): string
    {
        $r = self::rarity($it);
        $t = (int)$it['t'];
        if ($t === self::AGENT) {
            return self::RARITY_AGENT[$r] ?? (self::RARITY_OTHER[$r] ?? '');
        }
        if ($t === self::SKIN || $t === self::GLOVE) {
            return self::RARITY_WEAPON[$r] ?? '';
        }
        return self::RARITY_OTHER[$r] ?? '';
    }

    public static function wearGrade(float $w): string
    {
        foreach (self::WEARS as $g => [, $hi]) {
            if ($w < $hi) {
                return $g;
            }
        }
        return 'BS';
    }

    /** item with a wear (painted guns, knives, gloves) */
    public static function hasWear(array $it): bool
    {
        $t = (int)$it['t'];
        return ($t === self::SKIN && empty($it['vanilla'])) || $t === self::GLOVE;   // plain knives: no wear
    }

    /**
     * picture: own / Steam CDN link; containers without one = picture of the dearest item inside; else none.
     * $wear (an owned skin's float): CS2's worn picture of it - <name>_medium (Field-Tested) / _heavy (Well-Worn,
     * Battle-Scarred), made by tools/cs2_pics.py; the plain one is Factory New / Minimal Wear
     */
    public static function img(array $it, ?float $wear = null): string
    {
        if (($it['img'] ?? '') !== '') {
            $img = (string)$it['img'];
            $g = $wear === null ? 'FN' : self::wearGrade($wear);
            if ($g !== 'FN' && $g !== 'MW' && preg_match('#^(/img/econ/default_generated/.+)_light\.webp$#', $img, $m)) {
                $worn = $m[1] . ($g === 'FT' ? '_medium' : '_heavy') . '.webp';
                if (is_file(PUB_DIR . $worn)) {
                    return $worn;
                }
            }
            return $img;
        }
        if ((int)$it['t'] === self::CASE) {
            return Cases::pictureOf((string)$it['k']);
        }
        return '/assets/img/mark.svg';
    }

    /* ------------------------------------------------------------------ prices */

    /** registry price of an item (made-up skins $0.03) x price_multiplier */
    public static function price(array $it): float
    {
        if (!empty($it['madeup'])) {
            return self::MADEUP_PRICE;
        }
        // a custom case owned / listed is worth what the case costs (custom_case_price 'odds')
        if ((int)$it['t'] === self::CASE && Cfg::get('custom_case_price', 'average') === 'odds'
            && ($c = Cases::get((string)$it['k'])) !== null && Cases::byOdds($c)) {
            return Cases::oddsValue($c);
        }
        $p = self::data('prices')[$it['t'] . ':' . $it['k']] ?? null;
        $v = (float)($p['price'] ?? ($it['price'] ?? 0));
        return $v * (float)Cfg::get('price_multiplier', 1.0);
    }

    /** price of an owned row (wear + StatTrak prices, else multipliers); not rounded */
    public static function rowPrice(array $row, ?array $it = null): float
    {
        $type = (int)$row['type'];
        $it ??= self::get($type, (string)$row['item_key']);
        if ($it === null) {
            return 0.0;
        }
        $base = self::price($it);
        if (!empty($it['madeup'])) {
            return $base;
        }
        $wp = self::data('prices')[$type . ':' . $row['item_key']] ?? [];
        $mul = (float)Cfg::get('price_multiplier', 1.0);
        $st = (int)$row['stattrak'] >= 0;
        if ($type === self::SKIN || $type === self::GLOVE) {
            $g = self::wearGrade((float)$row['wear']);
            $st = $st && $type === self::SKIN;
            if ((int)($row['souvenir'] ?? 0) > 0 && (float)($wp['SV_' . $g] ?? 0) > 0) {
                return (float)$wp['SV_' . $g] * $mul;   // SV_ = Souvenir market price
            }
            if ($st && (float)($wp['ST_' . $g] ?? 0) > 0) {
                return (float)$wp['ST_' . $g] * $mul;
            }
            if ((float)($wp[$g] ?? 0) > 0) {
                return (float)$wp[$g] * $mul * ($st ? self::ST_MULT : 1.0);
            }
            return $base * self::WEAR_MULT[$g] * ($st ? self::ST_MULT : 1.0);
        }
        if ($type === self::MUSIC && $st && (float)($wp['ST'] ?? 0) > 0) {
            return (float)$wp['ST'] * $mul;
        }
        return $base;
    }

    /* ------------------------------------------------------------------ new rows */

    /** wear roll: real CS:GO grade odds, then the float inside the item's own finish range */
    public static function rollWear(array $it): float
    {
        $x = self::rand();
        $f = 0.0;
        foreach (self::WEAR_ODDS as $g => $p) {
            if ($x < $p || $g === 'BS') {
                [$lo, $hi] = self::WEARS[$g];
                $f = $lo + ($hi - $lo) * self::rand();
                break;
            }
            $x -= $p;
        }
        $mn = (float)($it['wear_min'] ?? 0.0);
        $mx = (float)($it['wear_max'] ?? 1.0);
        if ($mx <= $mn) {
            $mn = 0.0;
            $mx = 1.0;
        }
        return round($mn + ($mx - $mn) * $f, 6);
    }

    public static function rand(): float
    {
        return random_int(0, PHP_INT_MAX - 1) / PHP_INT_MAX;
    }

    /** INSERT a new owned row and return it. $st: -1 = normal, 0 = new StatTrak. Refuse('full') at 4096 rows. */
    public static function give(PDO $pdo, int $acc, array $it, int $st = -1, ?float $wear = null, ?int $seed = null,
                                int $souvenir = 0): array
    {
        // items in a Storage Unit (locked 3) are not in the inventory, like CS2
        $n = (int)Db::q($pdo, 'SELECT COUNT(*) c FROM uc_items WHERE account_id = ? AND locked <> 3', [$acc])->fetch()['c'];
        if ($n >= 4096) {
            throw new Refuse('full');
        }
        $type = (int)$it['t'];
        $hasWear = self::hasWear($it);
        $row = ['account_id' => $acc, 'type' => $type, 'item_key' => (string)$it['k'],
            'wear' => $hasWear ? ($wear ?? self::rollWear($it)) : 0.0,
            'seed' => $hasWear ? ($seed ?? random_int(0, 1000)) : 0,
            'stattrak' => ($type === self::SKIN || $type === self::MUSIC) ? $st : -1,
            'nametag' => '', 'stickers' => '', 'locked' => 0, 'tagfixed' => 0, 'souvenir' => 0, 'acquired' => time()];
        if ($type === self::TOOL && $row['item_key'] === 'detach_pack') {
            $row['seed'] = Tools::PACK_CHARGES;   // seed = charges left (Tools::useCharge); a new pack is full on every path
        }
        if ($souvenir > 0 && $type === self::SKIN && !self::isKnife($it)) {
            // an item from a souvenir package = Souvenir + the event's gold stickers
            $row['souvenir'] = $souvenir;
            $row['stattrak'] = -1;
            $row['stickers'] = self::souvenirStickers($it, $souvenir);
        }
        Db::q($pdo, "INSERT INTO uc_items (account_id, type, item_key, wear, seed, stattrak, nametag, stickers, slot, locked, tagfixed, souvenir, acquired)
            VALUES (?, ?, ?, ?, ?, ?, '', ?, '', 0, 0, ?, ?)", [$acc, $type, $row['item_key'], $row['wear'], $row['seed'],
            $row['stattrak'], $row['stickers'], $row['souvenir'], $row['acquired']]);
        $row['uid'] = (int)$pdo->lastInsertId();
        return $row;
    }

    /* ------------------------------------------------------------------ souvenirs */

    /** tournament event of a souvenir package (app/data/souvenir.php), 0 = not a souvenir package */
    public static function souvenirEvent(string $caseKey): int
    {
        return (int)(self::data('souvenir')['packages'][$caseKey] ?? 0);
    }

    /** "BLAST.tv Paris 2023" */
    public static function souvenirName(int $event): string
    {
        return (string)(self::data('souvenir')['events'][$event]['name'] ?? '');
    }

    /**
     * The gold stickers of a new souvenir item, as the game makes them (from items_game.txt): 2 different teams of the
     * event, the event logo, 1 autograph of a player of one of those 2 teams - only the kinds the event has. Places
     * from the rear like the game (team, team, logo, autograph); a gun with fewer places keeps the first.
     */
    public static function souvenirStickers(array $it, int $event): string
    {
        $e = self::data('souvenir')['events'][$event] ?? null;
        [$n] = self::places($it);
        if (!$e || $n <= 0) {
            return '';
        }
        $pick = static fn(array $a) => $a ? $a[random_int(0, count($a) - 1)] : null;
        $kits = [];
        $teams = array_map('strval', array_keys((array)($e['teams'] ?? [])));
        $two = [];
        if ($teams) {
            $two[] = $pick($teams);
            $rest = array_values(array_diff($teams, $two));
            if ($rest) {
                $two[] = $pick($rest);
            }
            foreach ($two as $t) {
                $kits[] = (int)$e['teams'][$t];
            }
        }
        $logo = array_values(array_filter(explode(',', (string)($e['logo'] ?? '')), 'strlen'));
        if ($logo) {
            $kits[] = (int)$pick($logo);
        }
        $players = [];
        foreach ($two as $t) {
            foreach (explode(',', (string)($e['players'][$t] ?? '')) as $k) {
                if ($k !== '') {
                    $players[] = $k;
                }
            }
        }
        if ($players) {
            $kits[] = (int)$pick($players);
        }
        $st = [];
        foreach (array_slice($kits, 0, min(5, $n)) as $i => $k) {
            $st[$i] = [$k, 0.0, 0.0];
        }
        return $st ? self::packStickers($st) : '';
    }

    /** name prefix of a row: "Souvenir " / "StatTrak(tm) " / "" ($tm false = plain "StatTrak " for the log files) */
    public static function prefix(array $row, bool $tm = true): string
    {
        if ((int)($row['souvenir'] ?? 0) > 0) {
            return 'Souvenir ';
        }
        $t = (int)($row['type'] ?? -1);
        if ((int)($row['stattrak'] ?? -1) >= 0 && ($t === self::SKIN || $t === self::MUSIC)) {
            return $tm ? "StatTrak\u{2122} " : 'StatTrak ';
        }
        return '';
    }

    /* ------------------------------------------------------------------ equip slots */

    /** ucs_equip slot of an item for a side ('t' / 'ct'), null = can't be worn there */
    public static function slotFor(array $it, string $side): ?int
    {
        $t = (int)$it['t'];
        switch ($t) {
            case self::SKIN:
                if (self::isKnife($it)) {
                    return self::SLOT_KNIFE;
                }
                $def = (int)($it['defindex'] ?? 0);
                if (in_array($def, self::GEAR, true)) {
                    return $def;
                }
                foreach (self::GUNS[$side] ?? [] as $guns) {
                    if (in_array($def, $guns, true)) {
                        return $def;
                    }
                }
                return null;
            case self::GLOVE:
                return self::SLOT_GLOVES;
            case self::AGENT:
                return (int)($it['team'] ?? 0) === self::TEAM[$side] ? self::SLOT_AGENT : null;
            case self::COIN:
                return self::SLOT_COIN;
            case self::MUSIC:
                return self::SLOT_MUSIC;
            case self::GRAFFITI:
                return self::SLOT_SPRAY;
        }
        return null;
    }

    /** sides an item can be worn on */
    public static function sides(array $it): array
    {
        $out = [];
        foreach (['t', 'ct'] as $s) {
            if (self::slotFor($it, $s) !== null) {
                $out[] = $s;
            }
        }
        return $out;
    }

    /** sticker / patch places of a row's item: [count, names] */
    public static function places(array $it): array
    {
        $t = (int)$it['t'];
        if ($t === self::SKIN && !self::isKnife($it)) {
            $w = self::data('catalog')['weapons'][(int)($it['defindex'] ?? 0)] ?? null;
            $n = min(5, (int)($w['stickers'] ?? 0));
            return [$n, array_slice((array)($w['pos'] ?? []), 0, $n)];
        }
        if ($t === self::AGENT) {
            $a = self::data('catalog')['agents'][(int)$it['k']] ?? null;
            $n = min(3, (int)($a['patches'] ?? 0));
            return [$n, array_slice((array)($a['pos'] ?? []), 0, $n)];
        }
        return [0, []];
    }

    /** uc_items.stickers -> 5 x [kit, wear, rot] (kit -1 = empty) */
    public static function parseStickers(string $s): array
    {
        $out = array_fill(0, 5, [-1, 0.0, 0.0, 0.0, 0.0]);
        if ($s === '') {
            return $out;
        }
        foreach (array_slice(explode('|', $s), 0, 5) as $i => $g) {
            $p = explode(',', $g);
            $out[$i] = [(int)($p[0] ?? -1), (float)($p[1] ?? 0), (float)($p[2] ?? 0), (float)($p[3] ?? 0), (float)($p[4] ?? 0)];
        }
        return $out;
    }

    /** 5 x [kit, wear, rot, x, y] -> column text ('' when every place is empty). "kit,wear,rot" (old rows) still
     *  reads; x / y = CS2 free place, written only when the sticker was moved. VARCHAR(192). */
    public static function packStickers(array $st): string
    {
        $used = false;
        $parts = [];
        for ($i = 0; $i < 5; $i++) {
            [$k, $w, $r, $x, $y] = ($st[$i] ?? []) + [-1, 0.0, 0.0, 0.0, 0.0];
            if ((int)$k >= 0) {
                $used = true;
            } else {
                [$k, $w, $r, $x, $y] = [-1, 0.0, 0.0, 0.0, 0.0];
            }
            $p = sprintf('%d,%.3F,%.3F', (int)$k, round((float)$w, 3), round((float)$r, 3));
            if ((float)$x != 0.0 || (float)$y != 0.0) {
                $p .= sprintf(',%.4F,%.4F', round((float)$x, 4), round((float)$y, 4));
            }
            $parts[] = $p;
        }
        return $used ? implode('|', $parts) : '';
    }

    /* ------------------------------------------------------------------ views for the pages */

    /** an owned uc_items row for the page (null = key unknown to the registry: kept in the DB, not shown, like the game) */
    public static function view(array $row, array $equip = []): ?array
    {
        $type = (int)$row['type'];
        $it = self::get($type, (string)$row['item_key']);
        if ($it === null) {
            return null;
        }
        $uid = (int)$row['uid'];
        $name = (string)$it['name'];
        $sub = '';
        if (($p = strpos($name, ' | ')) !== false && in_array($type, [self::SKIN, self::GLOVE], true)) {
            $sub = substr($name, $p + 3);
            $name = substr($name, 0, $p);
        }
        $v = ['uid' => $uid, 't' => $type, 'k' => (string)$row['item_key'], 'name' => $name, 'sub' => $sub,
            'full' => (string)$it['name'], 'img' => self::img($it, self::hasWear($it) ? (float)$row['wear'] : null),
            'r' => self::rarity($it), 'label' => t(self::rarityLabel($it)) /* i18n-var */,
            'st' => (int)$row['stattrak'], 'tag' => (string)$row['nametag'], 'tagfixed' => (int)$row['tagfixed'],
            'locked' => (int)$row['locked'], 'acq' => (int)$row['acquired'], 'value' => round(self::rowPrice($row, $it), 2),
            'cat' => self::cat($it), 'sides' => self::sides($it), 'eq' => [], 'madeup' => !empty($it['madeup'])];
        if ((int)($it['marketable'] ?? 1) === 0) {
            $v['nomk'] = 1;   // the game does not let it on the market (Storage Unit, Charm Detachment Pack, unique items ...)
        }
        if ((int)($it['tradable'] ?? 1) === 0) {
            $v['notr'] = 1;
        }
        if ((int)($row['souvenir'] ?? 0) > 0) {
            $v['sv'] = (int)$row['souvenir'];
            $v['svname'] = self::souvenirName($v['sv']);
        }
        if (self::hasWear($it)) {
            $v['wear'] = (float)$row['wear'];
            $v['grade'] = self::WEAR_NAMES[self::wearGrade((float)$row['wear'])];
            $v['seed'] = (int)$row['seed'];
        }
        if ($type === self::SKIN || $type === self::GLOVE) {
            $v['def'] = (int)($it['defindex'] ?? 0);
            $v['paint'] = (int)($it['paint'] ?? 0);
        }
        if ($type === self::GLOVE && !empty($it['kit'])) {
            $v['gk'] = $it['class'] . '|' . $it['kit'];   // 3D viewer loadout_gloves (an agent wears these gloves)
        }
        if ($type === self::KEYCHAIN) {
            $v['def'] = (int)($it['defindex'] ?? 0);
            $v['code'] = (string)($it['code'] ?? '');
            $v['seed'] = (int)$row['seed'];
            if (!empty($it['sticker'])) {
                $v['wrapped'] = (int)$it['sticker'];   // Sticker Slab: the sticker inside (picture over the slab)
                $v['slab'] = (string)$it['stimg'];
            }
        }
        if ($type === self::TOOL) {
            $v['tool'] = (string)$row['item_key'];
            if ($v['tool'] === 'detach_pack') {
                $v['charges'] = max(0, (int)$row['seed']);
            }
        }
        if ($type === self::AGENT) {
            $v['code'] = (string)($it['code'] ?? '');
            $v['team'] = (int)($it['team'] ?? 0) === 2 ? 't' : 'ct';
        }
        if ($type === self::CASE) {
            $v['open'] = isset(self::data('cases')[(string)$row['item_key']]);
        }
        if (self::charmable($it)) {
            $v['ch'] = 1;
            $c = self::parseCharm((string)($row['charm'] ?? ''));
            $ci = $c === null ? null : self::get(self::KEYCHAIN, $c[0]);
            if ($c !== null) {
                $v['charm'] = ['k' => $c[0], 'seed' => $c[1], 'name' => (string)($ci['name'] ?? ('Charm #' . $c[0])),
                    'img' => $ci === null ? '' : self::img($ci), 'code' => (string)($ci['code'] ?? ''), 'pos' => $c[2]];
                if (!empty($ci['sticker'])) {
                    $v['charm']['wrapped'] = (int)$ci['sticker'];
                    $v['charm']['slab'] = (string)$ci['stimg'];
                }
            }
        }
        [$n, $pos] = self::places($it);
        if ($n > 0) {
            $v['places'] = $pos + array_fill(0, $n, '');
            $v['stk'] = array_slice(self::parseStickers((string)$row['stickers']), 0, $n);
        }
        foreach ($equip as $side => $uids) {
            if (isset($uids[$uid])) {
                $v['eq'][] = $side;
            }
        }
        return $v;
    }

    /** inventory filter family */
    public static function cat(array $it): string
    {
        return match ((int)$it['t']) {
            self::SKIN => self::isKnife($it) ? 'knives' : 'weapons',
            self::GLOVE => 'gloves',
            self::AGENT => 'agents',
            self::STICKER => 'stickers',
            self::MUSIC => 'music',
            self::COIN => 'coins',
            self::PATCH => 'patches',
            self::GRAFFITI => 'graffiti',
            self::KEYCHAIN => 'charms',
            self::TOOL => 'tools',
            default => 'cases',
        };
    }

    /** a registry item (case contents, market groups) for the page */
    public static function brief(array $it): array
    {
        $name = (string)$it['name'];
        $sub = '';
        if (($p = strpos($name, ' | ')) !== false && in_array((int)$it['t'], [self::SKIN, self::GLOVE], true)) {
            $sub = substr($name, $p + 3);
            $name = substr($name, 0, $p);
        }
        return ['ref' => $it['t'] . ':' . $it['k'], 't' => (int)$it['t'], 'name' => $name, 'sub' => $sub, 'full' => (string)$it['name'],
            'img' => self::img($it), 'r' => self::rarity($it), 'label' => t(self::rarityLabel($it)) /* i18n-var */, 'price' => round(self::price($it), 2)];
    }

    /** sticker / patch kits used on the rows shown (name + picture), for the detail view */
    public static function kits(array $views): array
    {
        $out = [];
        foreach ($views as $v) {
            $agent = $v['t'] === self::AGENT;
            foreach ($v['stk'] ?? [] as [$k]) {
                $key = ($agent ? 'p' : 's') . $k;
                if ($k < 0 || isset($out[$key])) {
                    continue;
                }
                $it = self::get($agent ? self::PATCH : self::STICKER, (string)$k);
                $out[$key] = ['name' => $it['name'] ?? ('#' . $k), 'img' => $it ? self::img($it) : ''];
            }
        }
        return $out;
    }

    /** colours / labels the page needs */
    public static function grades(): array
    {
        return self::RARITY_COLOR;
    }
}
