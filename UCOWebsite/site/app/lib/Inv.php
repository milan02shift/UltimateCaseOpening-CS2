<?php
declare(strict_types=1);

/**
 * Inventory + loadout on the site (equip, name tag, stickers / patches, charms, StatTrak Swap, Trade Up, Storage Units,
 * delete) on uc_items / ucs_equip. Every write: the item's owner in WHERE, one transaction, ucw_sync bump so the game
 * loader re-reads the player at once.
 */
final class Inv
{
    public const ROWS = 'uid, type, item_key, wear, seed, stattrak, nametag, stickers, locked, tagfixed, souvenir, charm, acquired';

    /** his rows (newest first); items in a Storage Unit (locked 3) are not in the inventory, like CS2 */
    public static function rows(int $acc): array
    {
        return Db::all('SELECT ' . self::ROWS . ' FROM uc_items WHERE account_id = ? AND locked <> 3 ORDER BY uid DESC LIMIT 4096', [$acc]);
    }

    /** why a locked row can not be used: 1 market, 2 trade, 3 Storage Unit */
    public static function lockWhy(int $locked): string
    {
        return match ($locked) {
            1 => 'on_market',
            3 => 'in_storage',
            default => 'in_trade',
        };
    }

    /** ucs_equip of an account: ['t' => [slot => [uid, def, changed]], 'ct' => ...] (team 2 / 3 only) */
    public static function equip(int $acc): array
    {
        $out = ['t' => [], 'ct' => []];
        foreach (Db::all('SELECT team, slot, uid, def, changed FROM ucs_equip WHERE accountid = ?', [$acc]) as $r) {
            $side = (int)$r['team'] === 2 ? 't' : ((int)$r['team'] === 3 ? 'ct' : null);
            if ($side !== null) {
                $out[$side][(int)$r['slot']] = [(int)$r['uid'], (int)$r['def'], (int)$r['changed']];
            }
        }
        return $out;
    }

    /**
     * What the game really applies: a uid that is gone / not his / locked / not fitting = nothing.
     * Returns [views, equipBySide (slot => uid|['def'=>n]), changedBySide (slot => unix time of the last choice)].
     */
    public static function load(int $acc): array
    {
        $rows = self::rows($acc);
        $byUid = [];
        foreach ($rows as $r) {
            $byUid[(int)$r['uid']] = $r;
        }
        $eq = self::equip($acc);
        $worn = ['t' => [], 'ct' => []];
        $slots = ['t' => [], 'ct' => []];
        $changed = ['t' => [], 'ct' => []];
        foreach ($eq as $side => $list) {
            foreach ($list as $slot => [$uid, $def, $chg]) {
                $changed[$side][$slot] = $chg;
                if ($uid > 0) {
                    $r = $byUid[$uid] ?? null;
                    $it = $r ? Items::get((int)$r['type'], (string)$r['item_key']) : null;
                    if ($it === null || (int)$r['locked'] !== 0 || Items::slotFor($it, $side) !== $slot) {
                        continue;
                    }
                    $worn[$side][$uid] = true;
                    $slots[$side][$slot] = $uid;
                } elseif ($def > 0) {
                    $slots[$side][$slot] = ['def' => $def];
                }
            }
        }
        $inside = [];   // Storage Unit uid => items in it
        foreach ($rows as $r) {
            if ((int)$r['type'] === Items::TOOL && (string)$r['item_key'] === 'casket') {
                $inside = self::casketCounts($acc);
                break;
            }
        }
        $views = [];
        foreach ($rows as $r) {
            $v = Items::view($r, $worn);
            if ($v !== null) {
                if (($v['tool'] ?? '') === 'casket') {
                    $v['inside'] = $inside[$v['uid']] ?? 0;
                }
                $views[] = $v;
            }
        }
        return [$views, $slots, $changed];
    }

    /** one of his rows, locked FOR UPDATE inside a transaction; Refuse('gone') when it is not his any more */
    private static function row(PDO $pdo, int $acc, int $uid, bool $free = true): array
    {
        $r = Db::q($pdo, 'SELECT ' . self::ROWS . ' FROM uc_items WHERE uid = ? AND account_id = ? FOR UPDATE', [$uid, $acc])->fetch();
        if (!$r) {
            throw new Refuse('gone');
        }
        if ($free && (int)$r['locked'] !== 0) {
            throw new Refuse(self::lockWhy((int)$r['locked']));
        }
        return $r;
    }

    private static function item(array $r): array
    {
        $it = Items::get((int)$r['type'], (string)$r['item_key']);
        if ($it === null) {
            throw new Refuse('gone');
        }
        return $it;
    }

    /** INSERT IGNORE + UPDATE ... changed <= now (the newest choice wins, rows are never deleted) */
    public static function writeEquip(PDO $pdo, int $acc, string $side, int $slot, int $uid, int $def): void
    {
        $team = Items::TEAM[$side];
        $now = time();
        Db::q($pdo, 'INSERT IGNORE INTO ucs_equip (accountid, team, slot) VALUES (?, ?, ?)', [$acc, $team, $slot]);
        Db::q($pdo, 'UPDATE ucs_equip SET uid = ?, def = ?, changed = ? WHERE accountid = ? AND team = ? AND slot = ? AND changed <= ?',
            [$uid, $def, $now, $acc, $team, $slot, $now]);
    }

    /** every ucs_equip row of that uid -> nothing (a market listing = unequipped for good) */
    public static function unequipUid(PDO $pdo, int $acc, int $uid): void
    {
        $now = time();
        Db::q($pdo, 'UPDATE ucs_equip SET uid = 0, def = 0, changed = ? WHERE accountid = ? AND uid = ? AND changed <= ?',
            [$now, $acc, $uid, $now]);
    }

    /** a gun of a !lo group (P2000/USP-S, M4A4/M4A1-S ...) chosen on the site = that gun is the side's !lo choice (ucw_lo) */
    private static function loChoice(PDO $pdo, int $acc, string $side, int $def): void
    {
        foreach (Items::LO_GROUPS as $cookie => [$s, $d0, $d1]) {
            if ($s === $side && ($def === $d0 || $def === $d1)) {
                $cls = (string)(Items::weapon($def)['class'] ?? '');
                if ($cls !== '') {
                    Db::q($pdo, 'INSERT INTO ucw_lo (account_id, cookie, value, changed) VALUES (?, ?, ?, ?)
                        ON DUPLICATE KEY UPDATE value = VALUES(value), changed = VALUES(changed)', [$acc, $cookie, $cls, time()]);
                }
            }
        }
    }

    /** equip a row on a side ('t' / 'ct' / 'both') */
    public static function equipRow(int $acc, int $uid, string $sides): array
    {
        Online::need($acc);
        return Db::tx(static function (PDO $pdo) use ($acc, $uid, $sides): array {
            $r = self::row($pdo, $acc, $uid);
            $it = self::item($r);
            $want = $sides === 'both' ? ['t', 'ct'] : [$sides];
            $done = [];
            foreach ($want as $side) {
                $slot = Items::slotFor($it, $side);
                if ($slot === null) {
                    continue;
                }
                self::writeEquip($pdo, $acc, $side, $slot, $uid, 0);
                $done[] = $side;
                // a gun skin of a !lo group = that gun becomes the side's !lo choice
                if ((int)$r['type'] === Items::SKIN && !Items::isKnife($it)) {
                    self::loChoice($pdo, $acc, $side, (int)$it['defindex']);
                }
            }
            if (!$done) {
                throw new Refuse('not_fit');
            }
            Sync::bump($pdo, $acc);
            Dbg::log('st', 'equip', ['u' => $acc, 'uid' => $uid, 'sides' => implode(',', $done)]);
            return $done;
        });
    }

    /**
     * put the side's default in a slot: def 0 = own default / nothing; knife 59 (T knife on CT) / 42 (CT knife on T);
     * music 0 = Valve CS2 (the game's own), 70 = Valve CS:GO, 2 = Valve CS:GO 2012, 999 = None (silence)
     */
    public static function setDefault(int $acc, string $side, int $slot, int $def): void
    {
        Online::need($acc);
        if (!isset(Items::TEAM[$side])) {
            throw new Refuse('bad');
        }
        $ok = match (true) {
            $slot === Items::SLOT_KNIFE => in_array($def, [0, $side === 't' ? 42 : 59], true),
            $slot === Items::SLOT_MUSIC => in_array($def, [0, 70, 2, Items::MUSIC_NONE], true),
            in_array($slot, [Items::SLOT_GLOVES, Items::SLOT_AGENT, Items::SLOT_COIN, Items::SLOT_SPRAY], true) => $def === 0,
            default => $def === 0 && in_array($slot, array_merge(...array_values(Items::GUNS[$side])), true),
        };
        if (!$ok) {
            throw new Refuse('bad');
        }
        Db::tx(static function (PDO $pdo) use ($acc, $side, $slot, $def): void {
            self::writeEquip($pdo, $acc, $side, $slot, 0, $def);
            self::loChoice($pdo, $acc, $side, $slot);
            Sync::bump($pdo, $acc);
        });
        Dbg::log('st', 'equip_default', ['u' => $acc, 'side' => $side, 'slot' => $slot, 'def' => $def]);
    }

    /** take a row off one side / both */
    public static function unequipRow(int $acc, int $uid, string $sides): void
    {
        Online::need($acc);
        Db::tx(static function (PDO $pdo) use ($acc, $uid, $sides): void {
            $team = $sides === 'both' ? [2, 3] : [Items::TEAM[$sides] ?? 0];
            $now = time();
            foreach ($team as $t) {
                Db::q($pdo, 'UPDATE ucs_equip SET uid = 0, def = 0, changed = ? WHERE accountid = ? AND team = ? AND uid = ? AND changed <= ?',
                    [$now, $acc, $t, $uid, $now]);
            }
            Sync::bump($pdo, $acc);
        });
    }

    /** delete for good (no money back) */
    public static function delete(int $acc, int $uid): array
    {
        Online::need($acc);
        return Db::tx(static function (PDO $pdo) use ($acc, $uid): array {
            $r = self::row($pdo, $acc, $uid);
            if ((int)$r['type'] === Items::TOOL && (string)$r['item_key'] === 'casket' && self::casketCount($pdo, $acc, $uid) > 0) {
                throw new Refuse('casket_not_empty');
            }
            Db::q($pdo, 'DELETE FROM uc_items WHERE uid = ? AND account_id = ?', [$uid, $acc]);
            self::unequipUid($pdo, $acc, $uid);
            Sync::bump($pdo, $acc);
            Logs::write('inventory', 'DELETE | ' . Logs::who($acc) . ' | ' . Logs::item($r));
            Discord::deleted($pdo, $acc, $r, Items::rowPrice($r));
            return $r;
        });
    }

    /* ------------------------------------------------------------------ name tag */

    /** letters, digits, single spaces, max 20 */
    public static function cleanTag(string $s): string
    {
        $s = preg_replace('/[^A-Za-z0-9 ]/', '', $s);
        $s = trim(preg_replace('/ {2,}/', ' ', $s));
        return rtrim(substr($s, 0, 20));
    }

    /** set or remove ('' = free) the name tag of a gun / knife; a new name uses up one Name Tag (CS2 STORE > TOOLS) - a
     *  player who has none buys one at its Store price */
    public static function nameTag(int $acc, int $uid, string $text): array
    {
        Online::need($acc);
        $tag = self::cleanTag($text);
        return Db::tx(static function (PDO $pdo) use ($acc, $uid, $tag): array {
            $r = self::row($pdo, $acc, $uid);
            if ((int)$r['type'] !== Items::SKIN) {
                throw new Refuse('no_tag');
            }
            if ((int)$r['tagfixed'] === 1) {
                throw new Refuse('tag_fixed');
            }
            $price = 0.0;
            if ($tag !== '') {
                $price = Tools::useUp($pdo, $acc, 'tag', 'nametag');
            }
            Db::q($pdo, 'UPDATE uc_items SET nametag = ? WHERE uid = ? AND account_id = ? AND tagfixed = 0 AND locked = 0', [$tag, $uid, $acc]);
            Sync::bump($pdo, $acc);
            Logs::write('inventory', ($tag === '' ? 'NAMETAG OFF' : 'NAMETAG "' . $tag . '" ' . ($price > 0 ? '(Name Tag bought $' . number_format($price, 2, '.', '') . ')' : '(own Name Tag)'))
                . ' | ' . Logs::who($acc) . ' | ' . Logs::item($r));
            return ['tag' => $tag, 'price' => $price];
        });
    }

    /* ------------------------------------------------------------------ stickers / patches */

    /** target row + its places; guns get stickers (type 3), agents patches (type 6) */
    private static function placesOf(array $r): array
    {
        if ((int)($r['souvenir'] ?? 0) > 0) {
            throw new Refuse('souvenir_stk');   // a souvenir keeps its tournament stickers, nothing is added
        }
        $it = self::item($r);
        [$n] = Items::places($it);
        if ($n <= 0) {
            throw new Refuse('no_places');
        }
        return [$it, $n, Items::parseStickers((string)$r['stickers'])];
    }

    /** x / y / rot = where the new sticker sits (CS2: placed + turned before it is applied); agent patches: fixed places */
    public static function stickerApply(int $acc, int $uid, int $place, int $stickerUid, float $x = 0.0, float $y = 0.0, float $rot = 0.0): void
    {
        Online::need($acc);
        Db::tx(static function (PDO $pdo) use ($acc, $uid, $place, $stickerUid, $x, $y, $rot): void {
            $r = self::row($pdo, $acc, $uid);
            [, $n, $st] = self::placesOf($r);
            if ($place < 0 || $place >= $n || $st[$place][0] >= 0) {
                throw new Refuse('place_used');
            }
            $s = self::row($pdo, $acc, $stickerUid);
            $need = (int)$r['type'] === Items::AGENT ? Items::PATCH : Items::STICKER;
            if ((int)$s['type'] !== $need) {
                throw new Refuse('bad');
            }
            Db::q($pdo, 'DELETE FROM uc_items WHERE uid = ? AND account_id = ?', [$stickerUid, $acc]);
            $st[$place] = $need === Items::PATCH ? [(int)$s['item_key'], 0.0, 0.0, 0.0, 0.0]
                : [(int)$s['item_key'], 0.0, round(Items::clampF($rot, -180, 180), 3), round(Items::clampF($x, -Items::STK_XY, Items::STK_XY), 4),
                    round(Items::clampF($y, -Items::STK_XY, Items::STK_XY), 4)];
            Db::q($pdo, 'UPDATE uc_items SET stickers = ? WHERE uid = ? AND account_id = ?', [Items::packStickers($st), $uid, $acc]);
            Sync::bump($pdo, $acc);
            Logs::write('inventory', 'APPLY | ' . Logs::who($acc) . ' | ' . Logs::item($s) . ' -> place ' . ($place + 1) . ' of ' . Logs::item($r));
        });
    }

    /** the most a sticker can be scraped, in % (more = gone; "remove" is the way to take it off) */
    public const SCRAPE_MAX = 99;

    /**
     * Scrape a sticker TO $pct %: never back (less than it is now is refused), never gone.
     * Guns only, patches do not wear.
     */
    public static function stickerScrape(int $acc, int $uid, int $place, int $pct): void
    {
        Online::need($acc);
        Db::tx(static function (PDO $pdo) use ($acc, $uid, $place, $pct): void {
            $r = self::row($pdo, $acc, $uid);
            if ((int)$r['type'] === Items::AGENT || $pct < 0 || $pct > self::SCRAPE_MAX) {
                throw new Refuse('bad');
            }
            [, $n, $st] = self::placesOf($r);
            if ($place < 0 || $place >= $n || $st[$place][0] < 0) {
                throw new Refuse('place_empty');
            }
            if ($pct < (int)round($st[$place][1] * 100)) {
                throw new Refuse('scrape_back');
            }
            $st[$place][1] = round($pct / 100, 3);
            Db::q($pdo, 'UPDATE uc_items SET stickers = ? WHERE uid = ? AND account_id = ?', [Items::packStickers($st), $uid, $acc]);
            Sync::bump($pdo, $acc);
        });
        Dbg::log('st', 'sticker_scrape', ['u' => $acc, 'uid' => $uid, 'place' => $place, 'pct' => $pct]);
    }

    /** remove (sticker / patch destroyed) */
    public static function stickerEdit(int $acc, int $uid, int $place, string $what): string
    {
        Online::need($acc);
        return Db::tx(static function (PDO $pdo) use ($acc, $uid, $place, $what): string {
            $r = self::row($pdo, $acc, $uid);
            [, $n, $st] = self::placesOf($r);
            if ($place < 0 || $place >= $n || $st[$place][0] < 0) {
                throw new Refuse('place_empty');
            }
            if ($what !== 'remove') {
                throw new Refuse('bad');
            }
            $st[$place] = [-1, 0.0, 0.0, 0.0, 0.0];
            Db::q($pdo, 'UPDATE uc_items SET stickers = ? WHERE uid = ? AND account_id = ?', [Items::packStickers($st), $uid, $acc]);
            Sync::bump($pdo, $acc);
            return $what;
        });
    }

    /**
     * CS2 free sticker place: move a sticker from its place's own spot (x / y) and turn it (degrees). Guns only - agent
     * patches sit on their fixed places. x = y = rot = 0 = back on the place's own spot.
     */
    public static function stickerMove(int $acc, int $uid, int $place, float $x, float $y, float $rot): void
    {
        Online::need($acc);
        Db::tx(static function (PDO $pdo) use ($acc, $uid, $place, $x, $y, $rot): void {
            $r = self::row($pdo, $acc, $uid);
            if ((int)$r['type'] === Items::AGENT) {
                throw new Refuse('bad');
            }
            [, $n, $st] = self::placesOf($r);
            if ($place < 0 || $place >= $n || $st[$place][0] < 0) {
                throw new Refuse('place_empty');
            }
            $st[$place][2] = round(Items::clampF($rot, -180, 180), 3);
            $st[$place][3] = round(Items::clampF($x, -Items::STK_XY, Items::STK_XY), 4);
            $st[$place][4] = round(Items::clampF($y, -Items::STK_XY, Items::STK_XY), 4);
            Db::q($pdo, 'UPDATE uc_items SET stickers = ? WHERE uid = ? AND account_id = ?', [Items::packStickers($st), $uid, $acc]);
            Sync::bump($pdo, $acc);
        });
        Dbg::log('st', 'sticker_move', ['u' => $acc, 'uid' => $uid, 'place' => $place, 'x' => round($x, 4), 'y' => round($y, 4), 'rot' => round($rot, 1)]);
    }

    /** move the charm on its gun (x / y / z = the game's keychain offsets), or $pos null = back on the gun's own point */
    public static function charmMove(int $acc, int $uid, ?array $pos): void
    {
        Online::need($acc);
        Db::tx(static function (PDO $pdo) use ($acc, $uid, $pos): void {
            $r = self::row($pdo, $acc, $uid);
            $ch = Items::parseCharm((string)($r['charm'] ?? ''));
            if ($ch === null) {
                throw new Refuse('place_empty');
            }
            Db::q($pdo, 'UPDATE uc_items SET charm = ? WHERE uid = ? AND account_id = ?', [Items::packCharm($ch[0], $ch[1], $pos), $uid, $acc]);
            Sync::bump($pdo, $acc);
        });
        Dbg::log('st', 'charm_move', ['u' => $acc, 'uid' => $uid, 'pos' => $pos === null ? 'home' : implode('/', array_map(static fn($f) => round($f, 1), $pos))]);
    }

    /* ------------------------------------------------------------------ CS2 charms */

    /** hang a charm (type 9 row) on a gun: the charm row goes away, the gun keeps "<key>:<seed>" */
    public static function charmApply(int $acc, int $uid, int $charmUid): void
    {
        Online::need($acc);
        Db::tx(static function (PDO $pdo) use ($acc, $uid, $charmUid): void {
            $r = self::row($pdo, $acc, $uid);
            if (!Items::charmable(self::item($r))) {
                throw new Refuse('no_charm');
            }
            if ((string)($r['charm'] ?? '') !== '') {
                throw new Refuse('place_used');
            }
            $c = self::row($pdo, $acc, $charmUid);
            if ((int)$c['type'] !== Items::KEYCHAIN) {
                throw new Refuse('bad');
            }
            Db::q($pdo, 'DELETE FROM uc_items WHERE uid = ? AND account_id = ?', [$charmUid, $acc]);
            Db::q($pdo, 'UPDATE uc_items SET charm = ? WHERE uid = ? AND account_id = ?',
                [Items::packCharm((string)$c['item_key'], (int)$c['seed']), $uid, $acc]);
            Sync::bump($pdo, $acc);
            Logs::write('inventory', 'CHARM | ' . Logs::who($acc) . ' | ' . Logs::item($c) . ' -> ' . Logs::item($r));
        });
    }

    /** take the charm off a gun: it comes back to the inventory as it was (same charm, same pattern); uses one Charm
     *  Detachment charge like CS2 - returns the price paid (0 = own pack) */
    public static function charmRemove(int $acc, int $uid): float
    {
        Online::need($acc);
        return Db::tx(static function (PDO $pdo) use ($acc, $uid): float {
            $r = self::row($pdo, $acc, $uid);
            $ch = Items::parseCharm((string)($r['charm'] ?? ''));
            if ($ch === null) {
                throw new Refuse('place_empty');
            }
            $price = Tools::useCharge($pdo, $acc);
            Db::q($pdo, "UPDATE uc_items SET charm = '' WHERE uid = ? AND account_id = ?", [$uid, $acc]);
            Db::q($pdo, 'INSERT INTO uc_items (account_id, type, item_key, wear, seed, stattrak, acquired) VALUES (?, ?, ?, 0, ?, -1, ?)',
                [$acc, Items::KEYCHAIN, $ch[0], $ch[1], time()]);
            Sync::bump($pdo, $acc);
            Logs::write('inventory', 'CHARM OFF | ' . Logs::who($acc) . ' | ' . $ch[0] . ' <- ' . Logs::item($r)
                . ($price > 0 ? ' | Charm Detachment Pack bought $' . number_format($price, 2, '.', '') : ''));
            return $price;
        });
    }

    /* ------------------------------------------------------------------ CS2 Storage Unit (Store > Tools) */

    /** Storage Unit uid => items in it */
    public static function casketCounts(int $acc): array
    {
        $out = [];
        try {
            foreach (Db::all('SELECT casket, COUNT(*) n FROM uc_items WHERE account_id = ? AND locked = 3 GROUP BY casket', [$acc]) as $r) {
                $out[(int)$r['casket']] = (int)$r['n'];
            }
        } catch (Throwable) {
            return [];   // no casket column yet (site schema < 12)
        }
        return $out;
    }

    private static function casketCount(PDO $pdo, int $acc, int $uid): int
    {
        return (int)Db::q($pdo, 'SELECT COUNT(*) c FROM uc_items WHERE account_id = ? AND locked = 3 AND casket = ?', [$acc, $uid])->fetch()['c'];
    }

    /** one of his free Storage Units, locked FOR UPDATE */
    private static function casketRow(PDO $pdo, int $acc, int $uid): array
    {
        $c = self::row($pdo, $acc, $uid);
        if ((int)$c['type'] !== Items::TOOL || (string)$c['item_key'] !== 'casket') {
            throw new Refuse('bad');
        }
        return $c;
    }

    /** name / rename a Storage Unit (CS2: a new unit is named before it is used; free) - same letters as a name tag */
    public static function casketName(int $acc, int $uid, string $text): string
    {
        Online::need($acc);
        $label = self::cleanTag($text);
        if ($label === '') {
            throw new Refuse('casket_name');
        }
        Db::tx(static function (PDO $pdo) use ($acc, $uid, $label): void {
            self::casketRow($pdo, $acc, $uid);
            Db::q($pdo, 'UPDATE uc_items SET nametag = ? WHERE uid = ? AND account_id = ?', [$label, $uid, $acc]);
        });
        return $label;
    }

    /** items in a Storage Unit (newest first) for its window - looking only, no need to be on the server */
    public static function casketList(int $acc, int $uid): array
    {
        $c = Db::one('SELECT ' . self::ROWS . ' FROM uc_items WHERE uid = ? AND account_id = ? AND type = ? AND item_key = ?',
            [$uid, $acc, Items::TOOL, 'casket']);
        if ($c === null) {
            throw new Refuse('gone');
        }
        $views = [];
        foreach (Db::all('SELECT ' . self::ROWS . ' FROM uc_items WHERE account_id = ? AND locked = 3 AND casket = ? ORDER BY uid DESC LIMIT '
            . Tools::CASKET_MAX, [$acc, $uid]) as $r) {
            $v = Items::view($r);
            if ($v !== null) {
                $views[] = $v;
            }
        }
        return ['uid' => $uid, 'label' => (string)$c['nametag'], 'items' => $views, 'kits' => Items::kits($views), 'max' => Tools::CASKET_MAX];
    }

    /** put free items into a named Storage Unit (max 1000 in it; no unit in a unit); they come off every loadout */
    public static function casketPut(int $acc, int $uid, array $uids): int
    {
        Online::need($acc);
        $uids = array_slice(array_values(array_unique(array_filter(array_map('intval', $uids), static fn(int $u): bool => $u > 0))), 0, Tools::CASKET_MAX);
        if (!$uids) {
            throw new Refuse('bad');
        }
        return Db::tx(static function (PDO $pdo) use ($acc, $uid, $uids): int {
            $c = self::casketRow($pdo, $acc, $uid);
            if ((string)$c['nametag'] === '') {
                throw new Refuse('casket_name');
            }
            $have = self::casketCount($pdo, $acc, $uid);
            if ($have + count($uids) > Tools::CASKET_MAX) {
                throw new Refuse('casket_full', ['max' => Tools::CASKET_MAX, 'room' => max(0, Tools::CASKET_MAX - $have)]);
            }
            foreach ($uids as $u) {
                $r = self::row($pdo, $acc, $u);
                if ((int)$r['type'] === Items::TOOL && (string)$r['item_key'] === 'casket') {
                    throw new Refuse('casket_in');
                }
                Db::q($pdo, "UPDATE uc_items SET locked = 3, casket = ?, slot = '' WHERE uid = ? AND account_id = ? AND locked = 0", [$uid, $u, $acc]);
                self::unequipUid($pdo, $acc, $u);
            }
            Sync::bump($pdo, $acc);
            Logs::write('inventory', 'STORAGE IN | ' . Logs::who($acc) . ' | ' . count($uids) . ' item(s) -> "' . $c['nametag'] . '" [' . $uid . ']');
            return count($uids);
        });
    }

    /** take items out of a Storage Unit back into the inventory (the inventory limit counts) */
    public static function casketTake(int $acc, int $uid, array $uids): int
    {
        Online::need($acc);
        $uids = array_slice(array_values(array_unique(array_filter(array_map('intval', $uids), static fn(int $u): bool => $u > 0))), 0, Tools::CASKET_MAX);
        if (!$uids) {
            throw new Refuse('bad');
        }
        return Db::tx(static function (PDO $pdo) use ($acc, $uid, $uids): int {
            $c = self::casketRow($pdo, $acc, $uid);
            $n = (int)Db::q($pdo, 'SELECT COUNT(*) c FROM uc_items WHERE account_id = ? AND locked <> 3', [$acc])->fetch()['c'];
            if ($n + count($uids) > 4096) {
                throw new Refuse('full');
            }
            $done = 0;
            foreach ($uids as $u) {
                $done += Db::q($pdo, 'UPDATE uc_items SET locked = 0, casket = 0 WHERE uid = ? AND account_id = ? AND locked = 3 AND casket = ?',
                    [$u, $acc, $uid])->rowCount();
            }
            if ($done === 0) {
                throw new Refuse('gone');
            }
            Sync::bump($pdo, $acc);
            Logs::write('inventory', 'STORAGE OUT | ' . Logs::who($acc) . ' | ' . $done . ' item(s) <- "' . $c['nametag'] . '" [' . $uid . ']');
            return $done;
        });
    }

    /* ------------------------------------------------------------------ CS2 Sticker Slab (Store > Tools) */

    /** seal a sticker into a Sticker Slab = a charm (type 9 "s<kit>"); uses up one Sticker Slab (none = bought) */
    public static function slabSeal(int $acc, int $stickerUid): float
    {
        Online::need($acc);
        return Db::tx(static function (PDO $pdo) use ($acc, $stickerUid): float {
            $s = self::row($pdo, $acc, $stickerUid);
            if ((int)$s['type'] !== Items::STICKER || Items::get(Items::KEYCHAIN, 's' . $s['item_key']) === null) {
                throw new Refuse('no_slab');
            }
            $price = Tools::useUp($pdo, $acc, 'slab', 'sticker_slab');
            Db::q($pdo, 'UPDATE uc_items SET type = ?, item_key = ?, wear = 0, seed = 0, stattrak = -1 WHERE uid = ? AND account_id = ?',
                [Items::KEYCHAIN, 's' . $s['item_key'], $stickerUid, $acc]);
            Sync::bump($pdo, $acc);
            Logs::write('inventory', 'SLAB SEAL | ' . Logs::who($acc) . ' | ' . Logs::item($s)
                . ($price > 0 ? ' | Sticker Slab bought $' . number_format($price, 2, '.', '') : ''));
            return $price;
        });
    }

    /** "Crack Slab and Extract Sticker": the slab is gone, the sticker is back (free) */
    public static function slabCrack(int $acc, int $uid): void
    {
        Online::need($acc);
        Db::tx(static function (PDO $pdo) use ($acc, $uid): void {
            $r = self::row($pdo, $acc, $uid);
            if ((int)$r['type'] !== Items::KEYCHAIN || !preg_match('/^s(\d{1,10})$/', (string)$r['item_key'], $m)) {
                throw new Refuse('bad');
            }
            Db::q($pdo, 'UPDATE uc_items SET type = ?, item_key = ?, seed = 0 WHERE uid = ? AND account_id = ?', [Items::STICKER, $m[1], $uid, $acc]);
            Sync::bump($pdo, $acc);
            Logs::write('inventory', 'SLAB CRACK | ' . Logs::who($acc) . ' | ' . Logs::item($r));
        });
    }

    /* ------------------------------------------------------------------ StatTrak Swap Tool */

    /** uses up one StatTrak Swap Tool (CS2 STORE > TOOLS); a player who has none buys one at its Store price */
    public static function statTrakSwap(int $acc, int $ua, int $ub): array
    {
        Online::need($acc);
        if ($ua === $ub) {
            throw new Refuse('bad');
        }
        return Db::tx(static function (PDO $pdo) use ($acc, $ua, $ub): array {
            $a = self::row($pdo, $acc, $ua);
            $b = self::row($pdo, $acc, $ub);
            $ia = self::item($a);
            $ib = self::item($b);
            if ((int)$a['type'] !== Items::SKIN || (int)$b['type'] !== Items::SKIN || (int)$ia['defindex'] !== (int)$ib['defindex']
                || (int)$a['stattrak'] < 0 || (int)$b['stattrak'] < 0) {
                throw new Refuse('swap_bad');
            }
            $price = Tools::useUp($pdo, $acc, 'stswap', 'stattrak_swap');
            $sa = (int)$a['stattrak'];
            $sb = (int)$b['stattrak'];
            if ($sa !== $sb) {
                $q = 'UPDATE uc_items SET stattrak = CASE WHEN stattrak + ? < 0 THEN 0 ELSE stattrak + ? END WHERE uid = ? AND account_id = ? AND stattrak >= 0';
                Db::q($pdo, $q, [$sb - $sa, $sb - $sa, $ua, $acc]);
                Db::q($pdo, $q, [$sa - $sb, $sa - $sb, $ub, $acc]);
            }
            Sync::bump($pdo, $acc);
            Logs::write('inventory', 'ST SWAP | ' . Logs::who($acc) . ' | ' . Logs::item($a) . ' ' . $sa . ' <-> ' . Logs::item($b) . ' ' . $sb
                . ' | $' . number_format($price, 2, '.', ''));
            return ['price' => $price, 'a' => $sb, 'b' => $sa];
        });
    }

    /* ------------------------------------------------------------------ Trade Up Contract */

    /** "type:key" of a normal case item -> its collection case key (first Weapon Case listing it, else a Collection) */
    private static function collections(): array
    {
        static $map = null;
        if ($map !== null) {
            return $map;
        }
        $map = [];
        foreach (['Weapon Cases', 'Collections'] as $cat) {
            foreach (Cases::all() as $key => $c) {
                if (($c['category'] ?? '') !== $cat) {
                    continue;
                }
                foreach ((array)$c['items'] as $ref) {
                    $map[(string)$ref] ??= (string)$key;
                }
            }
        }
        return $map;
    }

    /** possible results of one input item (registry entry), [] = can't go into a contract */
    public static function tradeUpOutputs(array $it): array
    {
        $grade = Items::rarity($it);
        if ((int)$it['t'] !== Items::SKIN || Items::isSpecial($it) || $grade < 1 || $grade > 6) {
            return [];
        }
        $key = self::collections()[$it['t'] . ':' . $it['k']] ?? null;
        $c = $key !== null ? Cases::get($key) : null;
        if ($c === null || ($grade === 6 && ($c['category'] ?? '') !== 'Weapon Cases')) {
            return [];
        }
        [$norm, $rare] = Cases::contents($c);
        if ($grade === 6) {
            return $rare;
        }
        return array_values(array_filter($norm, static fn($o) => (int)$o['t'] === Items::SKIN && !Items::isSpecial($o)
            && Items::rarity($o) === $grade + 1));
    }

    /** the 10 (5 Covert) rows -> one item of the next grade; result first, then the inputs are deleted */
    public static function tradeUp(int $acc, array $uids): array
    {
        Online::need($acc);
        $uids = array_values(array_unique(array_map('intval', $uids)));
        return Db::tx(static function (PDO $pdo) use ($acc, $uids): array {
            $rows = [];
            $grade = null;
            $st = null;
            foreach ($uids as $u) {
                $r = self::row($pdo, $acc, $u);
                $it = self::item($r);
                $g = Items::rarity($it);
                $grade ??= $g;
                $st ??= (int)$r['stattrak'] >= 0;
                if ($g !== $grade || ((int)$r['stattrak'] >= 0) !== $st || (int)$r['souvenir'] > 0 || !self::tradeUpOutputs($it)) {
                    throw new Refuse('tu_bad');
                }
                $rows[] = [$r, $it];
            }
            $need = $grade === 6 ? 5 : 10;
            if (count($rows) !== $need) {
                throw new Refuse('tu_count', ['need' => $need]);
            }
            [$r0, $in] = $rows[random_int(0, $need - 1)];
            $outs = self::tradeUpOutputs($in);
            $res = $outs[random_int(0, count($outs) - 1)];
            $avg = 0.0;
            foreach ($rows as [$r]) {
                $avg += (float)$r['wear'];
            }
            $avg /= $need;
            $mn = (float)($res['wear_min'] ?? 0);
            $mx = (float)($res['wear_max'] ?? 1);
            if ($mx <= $mn) {
                $mn = 0.0;
                $mx = 1.0;
            }
            $resSt = $st && (int)$res['t'] === Items::SKIN && !empty($res['st']) ? 0 : -1;   // StatTrak only when the result has a StatTrak version
            $new = Items::give($pdo, $acc, $res, $resSt, round($mn + $avg * ($mx - $mn), 6));
            foreach ($rows as [$r]) {
                Db::q($pdo, 'DELETE FROM uc_items WHERE uid = ? AND account_id = ?', [(int)$r['uid'], $acc]);
                self::unequipUid($pdo, $acc, (int)$r['uid']);
            }
            $value = Items::rowPrice($new, $res);
            Sync::bump($pdo, $acc);
            Sync::announce($pdo, 'tradeup', $acc, $new, $value, 'Trade Up Contract');
            Discord::tradeUp($pdo, $acc, array_column($rows, 0), $new, $value);
            Logs::write('inventory', 'TRADE UP | ' . Logs::who($acc) . ' | ' . $need . ' x ' . Items::rarityLabel($rows[0][1])
                . ' -> ' . Logs::item($new));
            return $new;
        });
    }
}
