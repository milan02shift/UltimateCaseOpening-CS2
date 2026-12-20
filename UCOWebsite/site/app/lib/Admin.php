<?php
declare(strict_types=1);

/**
 * Admin panel. Every part has its own flag letters in config admin_flags (default z); the Steam group, Discord, Rank
 * bonuses and Coupons tabs are only for the Steam IDs of admin_owners - see can(). The letters = what the game loader
 * writes into ucw_online (kept after the player leaves): it maps the server's own admin rights to these letters.
 *  - players(): everybody the game or the site knows, first site sign-in first, money, items, inventory value, last
 *    seen;
 *  - a player's inventory = the Inventory page with HIS items, look only (App::adminInventory);
 *  - logs(): the site's own text logs (var/logs/uco), the game's item logs (var/gamelogs = copies of the loader's
 *    logs/ultimate_cases, empty = none) and the money log uc_log, newest first, by player / text / kind;
 *  - setMoney(): the yellow money box + on a player's inventory / the Players list = his balance BECOMES the typed
 *    amount (not added), $0.00 .. MONEY_MAX;
 *  - itemEdit() / itemDelete(): right click on an item of a player's inventory = delete it, float / pattern, StatTrak
 *    on / off, a FIXED name tag;
 *  - catalogJson() / give() / giftsOf() / giftCancel(): "Add item" = any item or a made-up skin, into the player's
 *    inventory at once or on his next drop;
 *  - the Coupons tab = lib/Coupon.php; its log lines are the Logs kind Coupons.
 */
final class Admin
{
    public const PAGE = 150;
    /** most money an admin can set, in cents ($10 million): the game keeps money as float32, whole dollars are exact only up
     *  to 16,777,216 */
    public const MONEY_MAX_CENTS = 1000000000;
    /** filter groups of the Logs tab */
    public const KINDS = [   // i18n-keys-begin (shown translated)
        'all' => 'Everything', 'open' => 'Cases opened', 'drop' => 'Drops & activity', 'market' => 'Market',
        'trade' => 'Trades', 'gift' => 'Gifts', 'inventory' => 'Inventory (delete, name tag, stickers ...)',
        'admin' => 'Admin gives', 'coupon' => 'Coupons', 'money' => 'Money (with kills)',
    ];   // i18n-keys-end
    /** site logs var/logs/uco/<name>_<YYYYMM>.log -> group */
    private const SITE_FILES = ['opening' => 'open', 'market' => 'market', 'trade' => 'trade', 'gifts' => 'gift',
        'inventory' => 'inventory', 'admin' => 'admin', 'steamgroup' => 'drop', 'care' => 'drop', 'coupon' => 'coupon'];
    /** game logs var/gamelogs/<name>.log (the loader's logs/ultimate_cases) -> group */
    private const GAME_FILES = ['opening' => 'open', 'drops' => 'drop', 'market' => 'market', 'trade' => 'trade',
        'gifts' => 'gift', 'inventory' => 'inventory', 'admin' => 'admin'];

    /**
     * Who may use a part of the Admin panel. Parts: 'players' (Players list, inventories, + Add item, money, items, the
     * inventory lamp), 'logs', 'updates' (Catalog updates) = the flag letters of config admin_flags (any of them; z =
     * every letter, like root in the game; '' = everybody signed in; missing = z). 'owner' (Steam group, Discord, Rank
     * bonuses and Coupons tabs) = ONLY the Steam IDs of config admin_owners (empty = nobody).
     */
    public const PARTS = ['players', 'logs', 'updates'];

    public static function can(?int $acc, string $part = 'players'): bool
    {
        if ($acc === null || $acc <= 0) {
            return false;
        }
        if ($part === 'owner') {
            return in_array($acc, self::owners(), true);
        }
        $cfg = Cfg::get('admin_flags', []);
        $need = is_array($cfg) && array_key_exists($part, $cfg) ? trim((string)$cfg[$part]) : 'z';
        if ($need === '') {
            return true;   // config says: everybody signed in
        }
        $need = preg_replace('/[^a-z]/', '', strtolower($need));
        $have = Online::lastFlags($acc);
        return $need !== '' && $have !== '' && (str_contains($have, 'z') || strpbrk($have, $need) !== false);
    }

    /** the tabs of the Admin panel he may open, in the menu's order ([] = no Admin panel for him) */
    public static function tabs(?int $acc): array
    {
        $out = [];
        foreach (['players' => 'players', 'logs' => 'logs', 'group' => 'owner', 'discord' => 'owner', 'ranks' => 'owner', 'coupons' => 'owner', 'updates' => 'updates'] as $tab => $part) {
            if (self::can($acc, $part)) {
                $out[] = $tab;
            }
        }
        return $out;
    }

    /** account ids of config admin_owners: SteamID64 (7656119...), STEAM_1:0:123 or [U:1:246], a comma between */
    public static function owners(): array
    {
        $out = [];
        foreach (preg_split('/[\s,;]+/', (string)Cfg::get('admin_owners', '')) ?: [] as $id) {
            if (($a = Steam::parseTarget($id)) > 0) {
                $out[] = $a;
            }
        }
        return array_values(array_unique($out));
    }

    /**
     * Admin $admin sets the money of $acc to $value ("5000", "5000.50", "$5,000.50"; Money::parse). Refuse 'admin'
     * without the players part (can()), 'money_bad' outside $0.00 .. MONEY_MAX, 'nobody' when neither the game nor the
     * site knows the player. The game reads the new balance at its next look (ucw_sync). Returns the balance after.
     */
    public static function setMoney(int $admin, int $acc, string $value): float
    {
        if (!self::can($admin)) {
            throw new Refuse('admin');
        }
        $cents = Money::parse($value);
        if ($cents === null || $cents > self::MONEY_MAX_CENTS) {
            throw new Refuse('money_bad', ['max' => self::MONEY_MAX_CENTS / 100]);
        }
        if ($acc <= 0 || (Db::one('SELECT 1 AS x FROM uc_players WHERE account_id = ?', [$acc]) === null
                && Db::one('SELECT 1 AS x FROM ucw_players WHERE account_id = ?', [$acc]) === null)) {
            throw new Refuse('nobody');
        }
        $to = $cents / 100;
        [$old, $new, $name, $by] = Db::tx(static function (PDO $pdo) use ($admin, $acc, $to): array {
            [$old, $new] = Money::setTo($pdo, $acc, $to, 'admin_set [' . $admin . ']');
            Sync::bump($pdo, $acc);
            return [$old, $new, Sync::nameOf($pdo, $acc), Sync::nameOf($pdo, $admin)];
        });
        Dbg::log('fx', 'admin_money', ['u' => $admin, 'of' => $acc, 'old' => round($old, 2), 'new' => round($new, 2)]);
        Logs::write('admin', 'MONEY SET | ' . $name . ' [' . $acc . '] | $' . number_format($old, 2, '.', ',') . ' -> $'
            . number_format($new, 2, '.', ',') . ' | by ' . $by . ' [' . $admin . ']');
        return $new;
    }

    /* ------------------------------------------------------------------ his items */

    /** most characters of an admin name tag (uc_items.nametag is VARCHAR(32)) */
    public const TAG_MAX = 32;

    /**
     * Admin $admin changes the item $uid of $acc. $set may hold:
     *  - 'wear' (text "0.041169", 0..1) and / or 'seed' (0..1000): items with a float (painted guns / knives, gloves);
     *    the exterior follows the float;
     *  - 'st' (true = on with 0 kills, a counter that is already there stays / false = off): guns, knives, music kits,
     *    never a Souvenir;
     *  - 'tag' (any text, '' = none): guns / knives. An admin name tag is FIXED (tagfixed 1): the player can not change
     *    or remove it on the site (Inv::nameTag refuses, the menu hides it) and it moves with the item when it is
     *    traded or sold. '' takes it off (tagfixed 0 = the player may name the item again).
     * The player does not have to be on the server. An item in a trade right now is refused; one on the market
     * changes in its listing too. The game reads it at once (ucw_sync).
     */
    public static function itemEdit(int $admin, int $acc, int $uid, array $set): void
    {
        if (!self::can($admin)) {
            throw new Refuse('admin');
        }
        [$r, $log] = Db::tx(static function (PDO $pdo) use ($acc, $uid, $set): array {
            [$r, $it] = self::itemRow($pdo, $acc, $uid);
            $t = (int)$r['type'];
            $cols = [];
            $args = [];
            $log = [];
            if (array_key_exists('wear', $set) || array_key_exists('seed', $set)) {
                if (!Items::hasWear($it)) {
                    throw new Refuse('adm_no_wear');
                }
                if (array_key_exists('wear', $set)) {
                    $w = str_replace(',', '.', trim((string)$set['wear']));
                    if (!preg_match('/^(0?\.\d{1,12}|0|1|1\.0{1,12})$/', $w)) {
                        throw new Refuse('adm_wear_bad');
                    }
                    $cols[] = 'wear = ?';
                    $args[] = (float)$w;
                    $log[] = 'float ' . round((float)$r['wear'], 6) . ' -> ' . round((float)$w, 6);
                }
                if (array_key_exists('seed', $set)) {
                    $s = trim((string)$set['seed']);
                    if (!preg_match('/^\d{1,4}$/', $s) || (int)$s > 1000) {
                        throw new Refuse('adm_seed_bad');
                    }
                    $cols[] = 'seed = ?';
                    $args[] = (int)$s;
                    $log[] = 'pattern ' . (int)$r['seed'] . ' -> ' . (int)$s;
                }
            }
            if (array_key_exists('st', $set)) {
                if ($t !== Items::SKIN && $t !== Items::MUSIC) {
                    throw new Refuse('adm_no_st');
                }
                $on = $set['st'] === true || $set['st'] === 1 || $set['st'] === '1';
                if ($on && (int)$r['souvenir'] > 0) {
                    throw new Refuse('adm_st_souvenir');
                }
                // relative: the game may be adding kills to this row right now
                $cols[] = $on ? 'stattrak = CASE WHEN stattrak < 0 THEN 0 ELSE stattrak END' : 'stattrak = -1';
                $log[] = 'StatTrak ' . ($on ? 'on' : 'off');
            }
            if (array_key_exists('tag', $set)) {
                if ($t !== Items::SKIN) {
                    throw new Refuse('no_tag');
                }
                $tag = self::cleanTag((string)$set['tag']);
                $cols[] = 'nametag = ?';
                $args[] = $tag;
                $cols[] = 'tagfixed = ?';
                $args[] = $tag === '' ? 0 : 1;
                $log[] = $tag === '' ? 'name tag off (was "' . $r['nametag'] . '")' : 'FIXED name tag "' . $tag . '"';
            }
            if ($cols === []) {
                throw new Refuse('adm_nothing');
            }
            $args[] = $uid;
            $args[] = $acc;
            Db::q($pdo, 'UPDATE uc_items SET ' . implode(', ', $cols) . ' WHERE uid = ? AND account_id = ? AND locked IN (0, 1)', $args);
            Sync::bump($pdo, $acc);
            return [$r, $log];
        });
        Dbg::log('fx', 'admin_item', ['u' => $admin, 'of' => $acc, 'uid' => $uid, 'what' => implode(',', array_keys($set))]);
        Logs::write('admin', 'ITEM EDIT | ' . Logs::who($acc) . ' | ' . Logs::item($r) . ' [' . $uid . '] | ' . implode(', ', $log)
            . ' | by ' . Logs::who($admin));
        InvDot::mark($acc);   // his Inventory icon gets the dot
    }

    /** admin deletes the item $uid of $acc (no money back); a market listing of it goes too, a trade right now = refused,
     *  a Storage Unit with items in it = refused (they would be lost unseen) */
    public static function itemDelete(int $admin, int $acc, int $uid): void
    {
        if (!self::can($admin)) {
            throw new Refuse('admin');
        }
        $r = Db::tx(static function (PDO $pdo) use ($acc, $uid): array {
            [$r] = self::itemRow($pdo, $acc, $uid);
            if ((int)$r['type'] === Items::TOOL && (string)$r['item_key'] === 'casket'
                && (int)Db::q($pdo, 'SELECT COUNT(*) c FROM uc_items WHERE account_id = ? AND locked = 3 AND casket = ?', [$acc, $uid])->fetch()['c'] > 0) {
                throw new Refuse('adm_casket_full');
            }
            if ((int)$r['locked'] === 1) {
                Db::q($pdo, 'DELETE FROM uc_market WHERE uid = ? AND seller_id = ?', [$uid, $acc]);
            }
            Db::q($pdo, 'DELETE FROM uc_items WHERE uid = ? AND account_id = ? AND locked IN (0, 1)', [$uid, $acc]);
            Inv::unequipUid($pdo, $acc, $uid);
            Sync::bump($pdo, $acc);
            return $r;
        });
        Dbg::log('fx', 'admin_item_delete', ['u' => $admin, 'of' => $acc, 'uid' => $uid]);
        Logs::write('admin', 'ITEM DELETE | ' . Logs::who($acc) . ' | ' . Logs::item($r) . ' [' . $uid . ']'
            . ((int)$r['locked'] === 1 ? ' (was on the market)' : '') . ' | by ' . Logs::who($admin));
        Push::send('inv', [$acc]);   // his Inventory icon gets the dot at once
    }

    /** an admin name tag: any text (letters of every language, signs), no control / invisible characters, single
     *  spaces, max TAG_MAX characters */
    public static function cleanTag(string $s): string
    {
        if (!mb_check_encoding($s, 'UTF-8')) {
            throw new Refuse('adm_tag_bad');
        }
        $s = (string)preg_replace('/[\p{C}]+/u', '', $s);
        $s = trim((string)preg_replace('/\s+/u', ' ', $s));
        return rtrim(mb_substr($s, 0, self::TAG_MAX));
    }

    /** his item for an admin change: [row, registry item]; gone / in a Storage Unit = 'adm_gone', in a trade right now
     *  = 'in_trade' (the other player is looking at it) */
    private static function itemRow(PDO $pdo, int $acc, int $uid): array
    {
        $r = Db::q($pdo, 'SELECT ' . Inv::ROWS . ' FROM uc_items WHERE uid = ? AND account_id = ? FOR UPDATE', [$uid, $acc])->fetch();
        if (!$r || (int)$r['locked'] === 3) {
            throw new Refuse('adm_gone');
        }
        if ((int)$r['locked'] === 2) {
            throw new Refuse('in_trade');
        }
        $it = Items::get((int)$r['type'], (string)$r['item_key']);
        if ($it === null) {
            throw new Refuse('adm_gone');
        }
        return [$r, $it];
    }

    /** every known player (game uc_players + site ucw_players), site sign-in order first */
    public static function players(): array
    {
        $rows = [];
        foreach (Db::all('SELECT account_id, name, balance, created, last_seen FROM uc_players') as $r) {
            $a = (int)$r['account_id'];
            $rows[$a] = ['acc' => $a, 'name' => (string)$r['name'], 'money' => round((float)$r['balance'], 2),
                'seen' => (int)$r['last_seen'], 'game' => (int)$r['created'], 'site' => 0, 'login' => 0, 'avatar' => '',
                'items' => 0, 'value' => 0.0];
        }
        foreach (Db::all('SELECT account_id, name, avatar, created, last_login FROM ucw_players') as $r) {
            $a = (int)$r['account_id'];
            $rows[$a] ??= ['acc' => $a, 'name' => '', 'money' => 0.0, 'seen' => 0, 'game' => 0, 'items' => 0, 'value' => 0.0];
            if ((string)$r['name'] !== '' && !str_starts_with((string)$r['name'], 'Player ')) {
                $rows[$a]['name'] = (string)$r['name'];   // his Steam name (game rows keep the in-game nick)
            }
            $rows[$a]['avatar'] = (string)$r['avatar'];
            $rows[$a]['site'] = (int)$r['created'];
            $rows[$a]['login'] = (int)$r['last_login'];
        }
        foreach (Db::all('SELECT account_id, type, item_key, wear, stattrak, souvenir FROM uc_items') as $r) {
            $a = (int)$r['account_id'];
            if (!isset($rows[$a])) {
                continue;
            }
            $rows[$a]['items']++;
            $rows[$a]['value'] += Items::rowPrice($r);
        }
        $on = [];
        foreach (Online::all() as $o) {
            $on[(int)$o['account_id']] = true;
        }
        $out = [];
        foreach ($rows as $a => $r) {
            if ($r['name'] === '') {
                $r['name'] = Logs::who($a);
            }
            $r['value'] = round($r['value'], 2);
            $r['steam'] = Steam::steam2($a);
            $r['id64'] = Steam::id64($a);
            $r['on'] = isset($on[$a]);
            $out[] = $r;
        }
        // first site sign-in first; players who never were on the site come after them, first seen in game first
        usort($out, static fn(array $x, array $y): int => [$x['site'] === 0, $x['site'] ?: $x['game'], $x['acc']]
            <=> [$y['site'] === 0, $y['site'] ?: $y['game'], $y['acc']]);
        return $out;
    }

    /** one player for the top of his inventory page (name, picture, money) or null when nobody knows him */
    public static function player(int $acc): ?array
    {
        $g = Db::one('SELECT name, balance, last_seen FROM uc_players WHERE account_id = ?', [$acc]);
        $w = Db::one('SELECT name, avatar FROM ucw_players WHERE account_id = ?', [$acc]);
        if ($g === null && $w === null) {
            return null;
        }
        $name = (string)($w['name'] ?? '');
        if ($name === '' || str_starts_with($name, 'Player ')) {
            $name = (string)($g['name'] ?? '');
        }
        $avatar = (string)($w['avatar'] ?? '');
        if ($avatar === '') {   // never signed in on the site: his Steam picture once per admin session
            Auth::start();
            $cache = $_SESSION['adm_av'] ?? [];
            if (!array_key_exists($acc, $cache)) {
                $pr = Steam::profile(Steam::id64($acc));
                $cache[$acc] = (string)($pr['avatar'] ?? '');
                if ($name === '' && $pr !== null) {
                    $name = (string)$pr['name'];
                }
                $_SESSION['adm_av'] = array_slice($cache, -200, null, true);
            }
            $avatar = (string)$cache[$acc];
        }
        return ['acc' => $acc, 'name' => $name !== '' ? $name : 'Player ' . $acc, 'avatar' => $avatar,
            'money' => $g !== null ? (float)$g['balance'] : null, 'seen' => (int)($g['last_seen'] ?? 0),
            'steam' => Steam::steam2($acc), 'id64' => Steam::id64($acc), 'on' => Online::of($acc) !== null];
    }

    /* ------------------------------------------------------------------ add an item */

    /** the Add item window's groups, like the inventory's group menu - keys = Items::cat() */
    // shown by site.js with L(): i18n-keys-begin js
    public const ADD_CATS = ['weapons' => 'Weapons', 'knives' => 'Knives', 'gloves' => 'Gloves', 'agents' => 'Agents',
        'music' => 'Music Kits', 'coins' => 'Pins & Medals', 'stickers' => 'Stickers', 'patches' => 'Patches',
        'graffiti' => 'Graffiti', 'charms' => 'Charms', 'tools' => 'Tools', 'cases' => 'Containers'];   // i18n-keys-end
    /** most a charm's pattern can be (CS2 keychain seed) */
    public const CHARM_SEED_MAX = 100000;

    /**
     * Everything the Add item window can give, as JSON text (made from the item data, kept in var/cache until the data
     * files change):
     *  - weapons: [def, name, picture, knife 0/1, sticker places, charm 0/1] of every gun / knife that has skins;
     *  - skins: def => [[paint, finish name, grade, picture], ...] = the REAL skins of that weapon (a knife's paint 0 =
     *    the plain knife);
     *  - paints: [[paint, finish name, grade, picture of a real skin with it, that skin's weapon], ...] = every gun /
     *    knife finish (made-up skins = the finishes the picked weapon does not have; glove finishes are not in it);
     *  - items: group => [[key, name, grade, picture(, places, 3D viewer name for agents)], ...] for the other groups.
     */
    public static function catalogJson(): string
    {
        $files = ['items', 'weapons', 'paints', 'catalog'];
        $stamp = (int)@filemtime(__FILE__);   // the list's own shape can change with this file
        foreach ($files as $f) {
            $stamp = max($stamp, (int)@filemtime(APP_DIR . '/data/' . $f . '.php'));
        }
        $cache = VAR_DIR . '/cache/admin_catalog.json';
        if (is_file($cache) && (int)@filemtime($cache) >= $stamp) {
            $s = @file_get_contents($cache);
            if (is_string($s) && $s !== '') {
                return $s;
            }
        }
        $cw = Items::data('catalog')['weapons'] ?? [];
        $paints = Items::data('paints');
        $skins = [];
        $paintImg = [];
        $paintFrom = [];
        $items = array_fill_keys(array_keys(self::ADD_CATS), []);
        foreach (Items::data('items') as $it) {
            $t = (int)$it['t'];
            $name = (string)$it['name'];
            if ($t === Items::SKIN) {
                $def = (int)($it['defindex'] ?? 0);
                $paint = (int)($it['paint'] ?? 0);
                $p = strpos($name, ' | ');
                $skins[$def][] = [$paint, $p !== false ? substr($name, $p + 3) : 'Vanilla', (int)($it['rarity'] ?? 1), Items::img($it)];
                if ($paint > 0 && !isset($paintImg[$paint])) {
                    $paintImg[$paint] = Items::img($it);
                    $paintFrom[$paint] = $p !== false ? substr($name, 0, $p) : '';
                }
                continue;
            }
            $cat = Items::cat($it);
            if (!isset($items[$cat])) {
                continue;
            }
            $row = [(string)$it['k'], $name, (int)($it['rarity'] ?? 1), Items::img($it)];
            if ($t === Items::AGENT) {
                $row[] = Items::places($it)[0];
                $row[] = (string)($it['code'] ?? '');
            }
            $items[$cat][] = $row;
        }
        $weapons = [];
        foreach ($skins as $def => &$list) {
            $w = Items::weapon($def);
            if ($w === null) {
                unset($skins[$def]);
                continue;
            }
            usort($list, static fn(array $a, array $b): int => [$a[0] !== 0, $a[1]] <=> [$b[0] !== 0, $b[1]]);
            $c = $cw[$def] ?? [];
            $knife = (int)($w['knife'] ?? 0) || in_array($def, Items::KNIVES, true) ? 1 : 0;
            $weapons[] = [$def, (string)$w['name'], (string)($c['img'] ?? $list[0][3]), $knife, $knife ? 0 : min(5, (int)($c['stickers'] ?? 0)),
                $knife ? 0 : (int)!empty($c['charm'])];
        }
        unset($list);
        usort($weapons, static fn(array $a, array $b): int => [$a[3], $a[1]] <=> [$b[3], $b[1]]);
        $pl = [];
        foreach ($paintImg as $paint => $img) {
            $p = $paints[$paint] ?? null;
            if ($p !== null) {
                $pl[] = [$paint, (string)$p['name'], (int)($p['rarity'] ?? 1), $img, preg_replace('/^\x{2605} /u', '', $paintFrom[$paint] ?? '')];
            }
        }
        usort($pl, static fn(array $a, array $b): int => $a[1] <=> $b[1]);
        foreach ($items as &$list) {
            usort($list, static fn(array $a, array $b): int => $a[1] <=> $b[1]);
        }
        unset($list);
        $json = (string)json_encode(['cats' => self::ADD_CATS, 'weapons' => $weapons, 'skins' => $skins, 'paints' => $pl, 'items' => $items],
            JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        if (!is_dir(VAR_DIR . '/cache')) {
            @mkdir(VAR_DIR . '/cache', 0750, true);
        }
        @file_put_contents($cache . '.tmp', $json);
        @rename($cache . '.tmp', $cache);
        return $json;
    }

    /** finishes a made-up skin may use: the ones some real gun / knife has (paint => true) */
    private static function gunPaints(): array
    {
        static $set = null;
        if ($set === null) {
            $set = [];
            foreach (Items::data('items') as $it) {
                if ((int)$it['t'] === Items::SKIN && (int)($it['paint'] ?? 0) > 0) {
                    $set[(int)$it['paint']] = true;
                }
            }
        }
        return $set;
    }

    /**
     * Admin $admin gives $acc a new item made in the Add item window. $spec: t + k (a made-up skin = "<def>_<paint>": a
     * gun / knife finish that weapon does not have officially), wear (text 0..1) + seed (0..1000) for items with a
     * float, st (StatTrak on = 0 kills: guns, knives, music kits), tag (an admin name tag = FIXED), stk (the sticker /
     * patch key of every place, '' = empty), charm (charm key) + cseed (its pattern), stkpos (per place [x, y, rot] =
     * moved like the inventory's Move, null = the place's own spot; guns only), cpos ([x, y, z] of the charm, null =
     * the gun's own charm point), stkwear (per place 0..99 = how much of the sticker is scraped, null = new; guns
     * only). $how 'now' = into the inventory at once (the player need not be on the server); 'drop' = it waits for his
     * next match end (uc_care_gift), then shows in its own slot of his drop window and comes with the Claim.
     * @return array the item view
     */
    public static function give(int $admin, int $acc, array $spec, string $how): array
    {
        if (!self::can($admin)) {
            throw new Refuse('admin');
        }
        if (!in_array($how, ['now', 'drop'], true)) {
            throw new Refuse('bad');
        }
        if ($acc <= 0 || (Db::one('SELECT 1 AS x FROM uc_players WHERE account_id = ?', [$acc]) === null
                && Db::one('SELECT 1 AS x FROM ucw_players WHERE account_id = ?', [$acc]) === null)) {
            throw new Refuse('nobody');
        }
        $row = self::buildRow($spec);
        if ($how === 'now') {
            $row = Db::tx(static function (PDO $pdo) use ($acc, $row): array {
                $row = self::insertRow($pdo, $acc, $row);
                Sync::bump($pdo, $acc);
                return $row;
            });
            Push::send('inv', [$acc]);   // his Inventory icon's dot at once
        } else {
            Db::exec('INSERT INTO uc_care_gift (account_id, type, item_key, wear, seed, stattrak, nametag, tagfixed, stickers, charm, admin, created)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [$acc, $row['type'], $row['item_key'], $row['wear'], $row['seed'], $row['stattrak'],
                $row['nametag'], $row['tagfixed'], $row['stickers'], $row['charm'], $admin, time()]);
            $row += ['uid' => 0, 'account_id' => $acc, 'slot' => '', 'locked' => 0, 'souvenir' => 0, 'acquired' => time()];
        }
        Dbg::log('fx', 'admin_give', ['u' => $admin, 'of' => $acc, 'how' => $how, 'item' => $row['type'] . ':' . $row['item_key']]);
        Logs::write('admin', 'ITEM GIVE' . ($how === 'drop' ? ' (his next drop)' : '') . ' | ' . Logs::who($acc) . ' | ' . Logs::item($row)
            . ($row['uid'] ? ' [' . $row['uid'] . ']' : '') . ' | pattern ' . $row['seed'] . ($row['nametag'] !== '' ? ', FIXED name tag "' . $row['nametag'] . '"' : '')
            . ($row['stickers'] !== '' ? ', stickers ' . $row['stickers'] : '') . ($row['charm'] !== '' ? ', charm ' . $row['charm'] : '')
            . ' | by ' . Logs::who($admin));
        $v = Items::view($row);
        if ($v === null) {
            throw new Refuse('adm_item_bad');
        }
        return $v;
    }

    /**
     * Admin panel "+ Add item" for players on the server. $who: one ($acc) / all / random ($n players) / best / worst
     * (scoreboard of this match, only T / CT; a tie = one of them at random). Every player gets his own copy through
     * give() (same checks, same logs). Returns [names, item view].
     */
    public static function giveOnline(int $admin, array $spec, string $how, string $who, int $acc, int $n): array
    {
        if (!self::can($admin)) {
            throw new Refuse('admin');
        }
        if (!in_array($how, ['now', 'drop'], true) || !in_array($who, ['one', 'all', 'random', 'best', 'worst'], true)) {
            throw new Refuse('bad');
        }
        self::buildRow($spec);   // a bad item = nobody gets anything
        $on = Online::withScores();
        if ($who === 'one') {
            $on = array_values(array_filter($on, static fn(array $r): bool => $r['acc'] === $acc));
        } elseif ($who === 'random') {
            if ($n < 1) {
                throw new Refuse('adm_who_n');
            }
            shuffle($on);
            $on = array_slice($on, 0, $n);
        } elseif ($who === 'best' || $who === 'worst') {
            $play = array_values(array_filter($on, static fn(array $r): bool => $r['team'] === 2 || $r['team'] === 3));
            shuffle($play);   // a tie: one of them at random
            usort($play, static function (array $a, array $b) use ($who): int {
                $c = [$b['score'], $b['kills'], $a['deaths']] <=> [$a['score'], $a['kills'], $b['deaths']];
                return $who === 'best' ? $c : -$c;
            });
            $on = array_slice($play, 0, 1);
        }
        if (!$on) {
            throw new Refuse($who === 'best' || $who === 'worst' ? 'adm_who_team' : 'adm_who_none');
        }
        $names = [];
        $view = null;
        foreach ($on as $r) {
            $view = self::give($admin, $r['acc'], $spec, $how);
            $names[] = $r['name'];
        }
        Logs::write('admin', 'ITEM GIVE TO ONLINE PLAYERS | ' . strtoupper($who) . ($who === 'random' ? ' ' . $n : '') . ' | '
            . count($names) . ' player(s): ' . implode(', ', $names) . ' | by ' . Logs::who($admin));
        return ['names' => $names, 'item' => $view];
    }

    /** the checked uc_items columns of a new admin item (see give) */
    private static function buildRow(array $spec): array
    {
        $t = (int)($spec['t'] ?? -1);
        $k = (string)($spec['k'] ?? '');
        if ($t < 0 || $t > Items::TOOL || !preg_match('/^[a-z0-9_]{1,32}$/', $k)) {
            throw new Refuse('bad');
        }
        $it = Items::get($t, $k);
        if ($it === null || (!empty($it['madeup']) && !isset(self::gunPaints()[(int)$it['paint']]))) {
            throw new Refuse('adm_item_bad');
        }
        $row = ['type' => $t, 'item_key' => (string)$it['k'], 'wear' => 0.0, 'seed' => 0, 'stattrak' => -1, 'nametag' => '', 'tagfixed' => 0,
            'stickers' => '', 'charm' => ''];
        if ($t === Items::TOOL && $row['item_key'] === 'detach_pack') {
            $row['seed'] = Tools::PACK_CHARGES;   // the seed of a Charm Detachment Pack = its charges left
        }
        if (Items::hasWear($it)) {
            $w = str_replace(',', '.', trim((string)($spec['wear'] ?? '')));
            if (!preg_match('/^(0?\.\d{1,12}|0|1|1\.0{1,12})$/', $w)) {
                throw new Refuse('adm_wear_bad');
            }
            $s = trim((string)($spec['seed'] ?? ''));
            if (!preg_match('/^\d{1,4}$/', $s) || (int)$s > 1000) {
                throw new Refuse('adm_seed_bad');
            }
            $row['wear'] = (float)$w;
            $row['seed'] = (int)$s;
        }
        if (!empty($spec['st'])) {
            if ($t !== Items::SKIN && $t !== Items::MUSIC) {
                throw new Refuse('adm_no_st');
            }
            $row['stattrak'] = 0;
        }
        $tag = self::cleanTag((string)($spec['tag'] ?? ''));
        if ($tag !== '') {
            if ($t !== Items::SKIN) {
                throw new Refuse('no_tag');
            }
            $row['nametag'] = $tag;
            $row['tagfixed'] = 1;
        }
        $stk = is_array($spec['stk'] ?? null) ? array_values(array_map('strval', $spec['stk'])) : [];
        if (array_filter($stk, static fn(string $x): bool => $x !== '') !== []) {
            [$n] = Items::places($it);
            if ($n <= 0 || count($stk) > $n) {
                throw new Refuse('no_places');
            }
            $need = $t === Items::AGENT ? Items::PATCH : Items::STICKER;
            $sp = is_array($spec['stkpos'] ?? null) ? array_values($spec['stkpos']) : [];
            $sw = is_array($spec['stkwear'] ?? null) ? array_values($spec['stkwear']) : [];
            $list = [];
            for ($i = 0; $i < 5; $i++) {
                $key = $stk[$i] ?? '';
                if ($key === '') {
                    $list[] = [-1, 0.0, 0.0, 0.0, 0.0];
                    continue;
                }
                if (!ctype_digit($key) || Items::get($need, $key) === null) {
                    throw new Refuse('adm_item_bad');
                }
                [$x, $y, $rot] = $t === Items::AGENT ? [0.0, 0.0, 0.0] : self::posOf($sp[$i] ?? null, Items::STK_XY);
                $pct = $t === Items::AGENT ? 0 : ($sw[$i] ?? 0);
                if (!is_int($pct) || $pct < 0 || $pct > Inv::SCRAPE_MAX) {
                    throw new Refuse('scrape_bad');
                }
                $list[] = [(int)$key, round($pct / 100, 3), round(Items::clampF($rot, -180, 180), 3), $x, $y];
            }
            $row['stickers'] = Items::packStickers($list);
        }
        $ck = (string)($spec['charm'] ?? '');
        if ($ck !== '') {
            if (!Items::charmable($it)) {
                throw new Refuse('no_charm');
            }
            if (!preg_match('/^h?\d{1,10}$/', $ck) || Items::get(Items::KEYCHAIN, $ck) === null) {
                throw new Refuse('adm_item_bad');
            }
            $cs = trim((string)($spec['cseed'] ?? '0'));
            if (!preg_match('/^\d{1,6}$/', $cs) || (int)$cs > self::CHARM_SEED_MAX) {
                throw new Refuse('adm_seed_bad');
            }
            $cp = $spec['cpos'] ?? null;
            $row['charm'] = Items::packCharm($ck, (int)$cs, $cp === null ? null : self::posOf($cp, Items::CHARM_X));
        }
        return $row;
    }

    /** a place from the Add item window: [a, b, c] numbers (null = not moved: [0, 0, 0]); a / b clamped to +-$lim like
     *  Inv::stickerMove (a charm's x / y / z: Items::packCharm clamps them itself) */
    private static function posOf(mixed $p, float $lim): array
    {
        if ($p === null) {
            return [0.0, 0.0, 0.0];
        }
        if (!is_array($p) || count($p) !== 3 || array_filter($p, static fn($f): bool => !is_int($f) && !is_float($f)) !== []) {
            throw new Refuse('bad');
        }
        $p = array_values($p);
        return [round(Items::clampF((float)$p[0], -$lim, $lim), 4), round(Items::clampF((float)$p[1], -$lim, $lim), 4), (float)$p[2]];
    }

    /** INSERT an admin-made row (all its columns) into $acc's inventory; Refuse('full') at 4096 like Items::give */
    public static function insertRow(PDO $pdo, int $acc, array $row): array
    {
        $n = (int)Db::q($pdo, 'SELECT COUNT(*) c FROM uc_items WHERE account_id = ? AND locked <> 3', [$acc])->fetch()['c'];
        if ($n >= 4096) {
            throw new Refuse('full');
        }
        $now = time();
        Db::q($pdo, "INSERT INTO uc_items (account_id, type, item_key, wear, seed, stattrak, nametag, stickers, slot, locked, tagfixed, souvenir, charm, acquired)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', 0, ?, 0, ?, ?)", [$acc, (int)$row['type'], (string)$row['item_key'], (float)$row['wear'],
            (int)$row['seed'], (int)$row['stattrak'], (string)$row['nametag'], (string)$row['stickers'], (int)$row['tagfixed'],
            (string)$row['charm'], $now]);
        return ['uid' => (int)$pdo->lastInsertId(), 'account_id' => $acc, 'type' => (int)$row['type'], 'item_key' => (string)$row['item_key'],
            'wear' => (float)$row['wear'], 'seed' => (int)$row['seed'], 'stattrak' => (int)$row['stattrak'], 'nametag' => (string)$row['nametag'],
            'stickers' => (string)$row['stickers'], 'slot' => '', 'locked' => 0, 'tagfixed' => (int)$row['tagfixed'], 'souvenir' => 0,
            'charm' => (string)$row['charm'], 'acquired' => $now];
    }

    /** a uc_care_gift row as an item row (uid 0) */
    public static function giftRow(array $g): array
    {
        return ['uid' => 0, 'account_id' => (int)$g['account_id'], 'type' => (int)$g['type'], 'item_key' => (string)$g['item_key'],
            'wear' => (float)$g['wear'], 'seed' => (int)$g['seed'], 'stattrak' => (int)$g['stattrak'], 'nametag' => (string)$g['nametag'],
            'stickers' => (string)$g['stickers'], 'slot' => '', 'locked' => 0, 'tagfixed' => (int)$g['tagfixed'], 'souvenir' => 0,
            'charm' => (string)$g['charm'], 'acquired' => (int)$g['created']];
    }

    /** his admin gifts not claimed yet (Admin panel: "On his next drop"): ['list' => [{id, ready, v}], 'kits' => sticker kits] */
    public static function giftsOf(int $acc): array
    {
        try {
            $rows = Db::all('SELECT * FROM uc_care_gift WHERE account_id = ? AND claimed = 0 ORDER BY id', [$acc]);
        } catch (Throwable) {
            return ['list' => [], 'kits' => []];   // no table yet (site schema 13)
        }
        $list = [];
        $views = [];
        foreach ($rows as $g) {
            $v = Items::view(self::giftRow($g));
            if ($v !== null) {
                $list[] = ['id' => (int)$g['id'], 'ready' => (int)$g['ready'] > 0, 'v' => $v];
                $views[] = $v;
            }
        }
        return ['list' => $list, 'kits' => Items::kits($views)];
    }

    /** take back an admin gift that he has not claimed yet */
    public static function giftCancel(int $admin, int $acc, int $id): void
    {
        if (!self::can($admin)) {
            throw new Refuse('admin');
        }
        $g = Db::one('SELECT * FROM uc_care_gift WHERE id = ? AND account_id = ? AND claimed = 0', [$id, $acc]);
        if ($g === null || Db::exec('DELETE FROM uc_care_gift WHERE id = ? AND account_id = ? AND claimed = 0', [$id, $acc]) !== 1) {
            throw new Refuse('adm_gift_gone');
        }
        Dbg::log('fx', 'admin_gift_cancel', ['u' => $admin, 'of' => $acc, 'id' => $id]);
        Logs::write('admin', 'GIFT TAKEN BACK | ' . Logs::who($acc) . ' | ' . Logs::item(self::giftRow($g)) . ' | by ' . Logs::who($admin));
    }

    /* ------------------------------------------------------------------ logs */

    /**
     * Log lines newest first: $acc = only lines about him (0 = everybody), $q = text in the line, $kind = a KINDS key,
     * $before = only lines older than this unix time (0 = now; the next page = the 'next' of the last answer).
     * @return array{rows: list<array>, next: int, more: bool}
     */
    public static function logs(int $acc, string $q, string $kind, int $before): array
    {
        $kind = isset(self::KINDS[$kind]) ? $kind : 'all';
        $before = $before > 0 ? $before : PHP_INT_MAX;
        $q = trim($q);
        $t = $q !== '' ? Steam::parseTarget($q) : 0;
        if ($t > 0 && $acc === 0) {   // a Steam ID typed into the search = that player
            $acc = $t;
            $q = '';
        }
        $re = $acc > 0 ? '/\[' . $acc . '\]|STEAM_[01]:' . ($acc & 1) . ':' . ($acc >> 1) . '(?!\d)/' : null;
        $ascii = !preg_match('/[^\x20-\x7e]/', $q);
        $match = static function (string $line) use ($re, $q, $ascii): bool {
            if ($q !== '' && ($ascii ? stripos($line, $q) : mb_stripos($line, $q)) === false) {
                return false;
            }
            return $re === null || preg_match($re, $line) === 1;
        };
        $limit = self::PAGE + 1;   // one more than a page: tells whether there is an older page
        $all = [];
        if ($kind !== 'money') {
            foreach (self::SITE_FILES as $name => $grp) {
                if ($kind !== 'all' && $kind !== $grp) {
                    continue;
                }
                $files = glob(VAR_DIR . '/logs/uco/' . $name . '_*.log') ?: [];
                rsort($files);   // newest month first
                $got = 0;
                foreach ($files as $f) {
                    $rows = self::scanBack($f, $before, $limit - $got, static function (string $l) use ($match, $grp): ?array {
                        return $match($l) ? self::parseSite($l, $grp) : null;
                    });
                    $got += count($rows);
                    array_push($all, ...$rows);
                    if ($got >= $limit) {
                        break;
                    }
                }
            }
            foreach (self::GAME_FILES as $name => $grp) {
                if ($kind !== 'all' && $kind !== $grp) {
                    continue;
                }
                $f = VAR_DIR . '/gamelogs/' . $name . '.log';
                if (is_file($f)) {
                    array_push($all, ...self::scanBack($f, $before, $limit, static function (string $l) use ($match, $grp): ?array {
                        return $match($l) ? self::parseGame($l, $grp) : null;
                    }));
                }
            }
        }
        // the money log: for one player, or the Money kind for everybody (kills of everybody = far too many lines)
        if ($kind === 'money' || ($kind === 'all' && $acc > 0)) {
            array_push($all, ...self::money($acc, $q, $before, $limit, $kind === 'money'));
        }
        usort($all, static fn(array $a, array $b): int => $b['t'] <=> $a['t']);
        $limit = self::PAGE;
        if (count($all) <= $limit) {
            return ['rows' => $all, 'next' => 0, 'more' => false, 'acc' => $acc];
        }
        $cut = $all[$limit - 1]['t'];
        $n = $limit;
        while ($n < count($all) && $all[$n]['t'] === $cut) {   // the whole last second, the next page starts below it
            $n++;
        }
        return ['rows' => array_slice($all, 0, $n), 'next' => $cut, 'more' => true, 'acc' => $acc];
    }

    /**
     * Reads a log from its end: lines older than $before that $keep turns into a row, at least $limit of them (and the
     * whole second of the last one). The logs are written in time order, so this stops early.
     */
    private static function scanBack(string $file, int $before, int $limit, callable $keep): array
    {
        $out = [];
        if ($limit <= 0) {
            return $out;
        }
        $fh = @fopen($file, 'rb');
        if ($fh === false) {
            return $out;
        }
        $pos = (int)@filesize($file);
        $carry = '';
        $last = null;
        while ($pos > 0) {
            $read = min(262144, $pos);
            $pos -= $read;
            fseek($fh, $pos);
            $lines = explode("\n", (string)fread($fh, $read) . $carry);
            $carry = $pos > 0 ? (string)array_shift($lines) : '';
            for ($i = count($lines) - 1; $i >= 0; $i--) {
                if ($lines[$i] === '' || ($r = $keep(rtrim($lines[$i], "\r"))) === null || $r['t'] >= $before) {
                    continue;
                }
                if (count($out) >= $limit && $r['t'] < $last) {
                    fclose($fh);
                    return $out;
                }
                $out[] = $r;
                $last = $r['t'];
            }
        }
        fclose($fh);
        return $out;
    }

    /** "2026-12-06 23:40:41 | OPEN | Nick [123] | ..." (site, Logs::write) */
    private static function parseSite(string $l, string $grp): ?array
    {
        $p = explode(' | ', $l, 3);
        $t = count($p) >= 2 ? strtotime($p[0]) : false;
        if ($t === false) {
            return null;
        }
        return ['t' => $t, 'src' => 'site', 'g' => $grp, 'k' => trim($p[1]), 'x' => (string)($p[2] ?? '')];
    }

    /** "2026-12-06 23:42:21 | STEAM_1:0:123 | Nick | ACTIVITY | 3h | ..." (line of a game log) */
    private static function parseGame(string $l, string $grp): ?array
    {
        $p = explode(' | ', $l, 5);
        $t = count($p) >= 4 ? strtotime($p[0]) : false;
        if ($t === false) {
            return null;
        }
        $sid = trim($p[1]);
        $who = trim($p[2]) . ($sid !== '' && $sid !== 'SERVER' && $sid !== '-' ? ' (' . $sid . ')' : '');
        return ['t' => $t, 'src' => 'game', 'g' => $grp, 'k' => trim($p[3]), 'x' => $who . ' | ' . (string)($p[4] ?? '')];
    }

    /** uc_log rows (every money change of the game and the site); kill money only under Money (one line per kill) */
    private static function money(int $acc, string $q, int $before, int $limit, bool $kills): array
    {
        $w = ['l.stamp < ?'];
        $a = [min($before, 4294967295)];
        if (!$kills) {
            $w[] = "l.reason <> 'kill'";
        }
        if ($acc > 0) {
            $w[] = 'l.account_id = ?';
            $a[] = $acc;
        }
        if ($q !== '') {
            $w[] = '(l.reason LIKE ? OR p.name LIKE ?)';
            $like = '%' . addcslashes($q, '%_\\') . '%';
            $a[] = $like;
            $a[] = $like;
        }
        $sql = 'SELECT l.account_id, l.amount, l.balance, l.reason, l.stamp, p.name FROM uc_log l
            LEFT JOIN uc_players p ON p.account_id = l.account_id WHERE ' . implode(' AND ', $w)
            // one player: newest line first by id (his index is in that order - by time it sorts every kill he ever made)
            . ($acc > 0 ? ' ORDER BY l.id DESC' : ' ORDER BY l.stamp DESC, l.id DESC') . ' LIMIT ' . ($limit + 50);
        $out = [];
        foreach (Db::all($sql, $a) as $r) {
            $amt = (float)$r['amount'];
            $out[] = ['t' => (int)$r['stamp'], 'src' => 'db', 'g' => 'money', 'k' => strtoupper((string)$r['reason']),
                'x' => ((string)$r['name'] !== '' ? $r['name'] : 'player') . ' [' . (int)$r['account_id'] . '] | '
                    . ($amt < 0 ? '-' : '+') . '$' . number_format(abs($amt), 2, '.', ',') . ' | balance $' . number_format((float)$r['balance'], 2, '.', ',')];
        }
        return $out;
    }
}
