<?php
declare(strict_types=1);

/** Case opening / buying on the site, and the CS2 terminals. */
final class Econ
{
    /** case reel on the site (site.js casePage: 0.45 s unlock, 5.6 s spin, result at 6.35 s) - the chat line in game waits this long */
    public const REEL_SECS = 7;

    /** most cases in one open (site.js case page x1..x5 buttons) */
    public const OPEN_MAX = 5;

    /**
     * open n cases: owned copies first, else pay the price. One transaction: not enough money for all n
     * = none opened. Returns [[row, special, paid], ...].
     */
    public static function open(int $acc, string $key, int $n = 1): array
    {
        $n = max(1, min(self::OPEN_MAX, $n));
        Online::need($acc);
        $c = Cases::get($key);
        if ($c === null) {
            throw new Refuse('no_case');
        }
        if (Cases::isTerminal($c)) {
            throw new Refuse('terminal_open');   // a terminal only OFFERS items (terminalOpen)
        }
        Auth::start();
        $last = (float)($_SESSION['last_open'] ?? 0);
        if (microtime(true) - $last < 0.5) {
            throw new Refuse('too_fast');
        }
        $_SESSION['last_open'] = microtime(true);
        /* the game prints ONE line per opening (the best item): it knows the cases of one opening by player + case + stamp, so
           every case of this opening gets the SAME stamp (time() could tick over between them and split it in two lines) */
        $at = time() + self::REEL_SECS;
        return Db::tx(static function (PDO $pdo) use ($acc, $c, $key, $n, $at): array {
            $out = [];
            for ($k = 0; $k < $n; $k++) {
                $out[] = self::openOne($pdo, $acc, $c, $key, $at);
            }
            Sync::bump($pdo, $acc);
            return $out;
        });
    }

    /** one case of open(), inside its transaction */
    private static function openOne(PDO $pdo, int $acc, array $c, string $key, int $at): array
    {
            $own = Db::q($pdo, 'SELECT uid FROM uc_items WHERE account_id = ? AND type = 8 AND item_key = ? AND locked = 0
                ORDER BY uid LIMIT 1 FOR UPDATE', [$acc, $key])->fetch();
            $paid = 0.0;
            if ($own) {
                Db::q($pdo, 'DELETE FROM uc_items WHERE uid = ? AND account_id = ?', [(int)$own['uid'], $acc]);
                Db::q($pdo, 'UPDATE ucs_equip SET uid = 0, def = 0, changed = ? WHERE accountid = ? AND uid = ?',
                    [time(), $acc, (int)$own['uid']]);
            } else {
                if (!Cfg::get('buy_cases', true)) {
                    throw new Refuse('buying_off');
                }
                $paid = Cases::price($c);
                Money::charge($pdo, $acc, $paid, 'case');
            }
            $r = Cases::roll($c);
            if ($r === null) {
                throw new Refuse('empty');
            }
            [$it, $special] = $r;
            // souvenir package: Souvenir item with the event's gold stickers, never StatTrak
            $sv = (string)($c['kind'] ?? '') === 'souvenir' ? Items::souvenirEvent($key) : 0;
            $row = Items::give($pdo, $acc, $it, Cases::rollStatTrak($c, $it), null, null, $sv);
            $value = Items::rowPrice($row, $it);
            // the game chat line waits until the reel on the site has stopped (no spoiler)
            Sync::announce($pdo, 'open', $acc, $row, $value, (string)$c['name'], 0, $at);
            Discord::opened($pdo, $acc, $row, $value, (string)$c['name'], $paid);
            Logs::write('opening', 'OPEN | ' . Logs::who($acc) . ' | ' . $c['name'] . ($own ? ' (owned)' : ' $' . number_format($paid, 2, '.', ''))
                . ' | ' . Logs::item($row));
            Dbg::log('st', 'open', ['u' => $acc, 'case' => Dbg::q($key), 'got' => Dbg::q($row['type'] . ':' . $row['item_key']),
                'st' => $row['stattrak'], 'paid' => $paid, 'uid' => $row['uid']]);
            return [$row, $special, $paid];
    }

    /* ------------------------------------------------------------------ CS2 terminals
       Like in CS2: unsealing needs no key and gives nothing yet - the terminal OFFERS one item (rolled like a case: grade
       odds, wear, pattern, StatTrak) at that item's price. Buy = pay the price, the item comes into the inventory.
       Decline = the next offer; the 5th decline destroys the terminal (nothing). One unsealed terminal per player;
       its offer stays (page closed, logged out) for TERMINAL_HOURS, then it is gone.
       A terminal is NEVER opened like a case (Econ::open refuses it; after a purchase the page offers "Unseal another", not
       "Open another"). Like the game's texts (csgo_english "dealer_offer_*", "user_btn_*"): the declined offers stay
       listed ("1st Offer - Declined" + price), the 5th is the "Final Offer", "After purchase, the Terminal is
       discarded", and the Max Offer Limit ("You will only receive offers under that limit") counts from the next offer. */

    public const TERMINAL_DECLINES = 5;
    public const TERMINAL_HOURS = 72;

    /** the player's unsealed terminal: ['case' => key, 'name', 'item' => view, 'special', 'price', 'declines', 'max'] */
    public static function terminalOffer(int $acc): ?array
    {
        $t = Db::one('SELECT * FROM ucw_terminal WHERE account_id = ?', [$acc]);
        if ($t === null) {
            return null;
        }
        $c = Cases::get((string)$t['case_key']);
        [$type, $key] = array_pad(explode(':', (string)$t['item_ref'], 2), 2, '');
        $it = Items::get((int)$type, $key);
        if ($c === null || $it === null || (int)$t['stamp'] + self::TERMINAL_HOURS * 3600 < time()) {
            Db::exec('DELETE FROM ucw_terminal WHERE account_id = ? AND stamp = ?', [$acc, (int)$t['stamp']]);
            Dbg::log('dec', 'terminal', ['u' => $acc, 'what' => 'expired']);
            return null;
        }
        $view = Items::view(self::offerRow($acc, $it, (int)$t['stattrak'], (float)$t['wear'], (int)$t['seed']));
        $old = [];
        foreach (array_filter(explode(';', (string)($t['hist'] ?? ''))) as $h) {
            [$ref, $st, $w, $pr] = array_pad(explode(',', $h), 4, '0');
            [$ht, $hk] = array_pad(explode(':', $ref, 2), 2, '');
            $hi = Items::get((int)$ht, $hk);
            $hv = $hi === null ? null : Items::view(self::offerRow($acc, $hi, (int)$st, (float)$w, 0));
            if ($hv !== null) {
                $old[] = ['name' => $hv['name'], 'sub' => $hv['sub'] ?? '', 'img' => $hv['img'], 'r' => $hv['r'], 'st' => (int)$st >= 0,
                    'price' => round((float)$pr, 2)];
            }
        }
        return ['case' => (string)$t['case_key'], 'name' => (string)$c['name'], 'item' => $view, 'special' => (bool)$t['special'],
            'price' => round((float)$t['price'], 2), 'declines' => (int)$t['declines'], 'max' => self::TERMINAL_DECLINES,
            'declined' => $old, 'limit' => round((float)($t['lim'] ?? 0), 2),
            'expires' => (int)$t['stamp'] + self::TERMINAL_HOURS * 3600, 'tok' => self::offerTok($t)];
    }

    /**
     * Which offer the page shows: Accept / Decline send it back and act only on that very offer - with two tabs,
     * Decline in one rolls a new (maybe dearer) offer that the other tab never showed.
     */
    private static function offerTok(array $t): string
    {
        return hash('sha256', implode('|', [(int)$t['stamp'], (int)$t['declines'], (string)$t['item_ref'], (int)$t['stattrak'],
            (string)$t['wear'], (int)$t['seed'], sprintf('%.2F', (float)$t['price'])]));
    }

    /** the locked terminal row is still the offer the page showed, and not older than TERMINAL_HOURS */
    private static function offerCheck(array $t, string $tok): void
    {
        if ((int)$t['stamp'] + self::TERMINAL_HOURS * 3600 < time()) {
            throw new Refuse('no_offer');   // expired: terminalOffer() removes the row at the next look
        }
        if (!hash_equals(self::offerTok($t), $tok)) {
            throw new Refuse('offer_changed');
        }
    }

    /** Max Offer Limit (0 = none): offers come only under it */
    public static function limitOf(float $lim): float
    {
        return is_finite($lim) && $lim > 0 ? round(min($lim, 1000000), 2) : 0.0;
    }

    /** the game's "Max Offer Limit updated ... You can update the setting at any time": counts from the next offer */
    public static function terminalLimit(int $acc, float $lim): ?array
    {
        Online::need($acc);
        if (Db::exec('UPDATE ucw_terminal SET lim = ? WHERE account_id = ?', [self::limitOf($lim), $acc]) < 0) {
            throw new Refuse('no_offer');
        }
        return self::terminalOffer($acc);
    }

    /** unseal a terminal (an owned one first, else its own price is paid) -> its first offer (under $limit if set) */
    public static function terminalOpen(int $acc, string $key, float $limit = 0.0): array
    {
        Online::need($acc);
        $c = Cases::get($key);
        if ($c === null || !Cases::isTerminal($c)) {
            throw new Refuse('no_case');
        }
        if (self::terminalOffer($acc) !== null) {
            throw new Refuse('terminal_busy');
        }
        Db::tx(static function (PDO $pdo) use ($acc, $c, $key, $limit): void {
            $own = Db::q($pdo, 'SELECT uid FROM uc_items WHERE account_id = ? AND type = 8 AND item_key = ? AND locked = 0
                ORDER BY uid LIMIT 1 FOR UPDATE', [$acc, $key])->fetch();
            $paid = 0.0;
            if ($own) {
                Db::q($pdo, 'DELETE FROM uc_items WHERE uid = ? AND account_id = ?', [(int)$own['uid'], $acc]);
                Db::q($pdo, 'UPDATE ucs_equip SET uid = 0, def = 0, changed = ? WHERE accountid = ? AND uid = ?',
                    [time(), $acc, (int)$own['uid']]);
            } else {
                if (!Cfg::get('buy_cases', true)) {
                    throw new Refuse('buying_off');
                }
                $paid = Cases::price($c);
                Money::charge($pdo, $acc, $paid, 'case');
            }
            // INSERT fails on the primary key if another request unsealed one at the same moment -> nothing happens
            $lim = self::limitOf($limit);
            Db::q($pdo, 'INSERT INTO ucw_terminal (account_id, case_key, item_ref, stamp, lim) VALUES (?, ?, \'\', ?, ?)', [$acc, $key, time(), $lim]);
            self::terminalRoll($pdo, $acc, $c, 0, $lim);
            Sync::bump($pdo, $acc);
            Logs::write('opening', 'TERMINAL | ' . Logs::who($acc) . ' | ' . $c['name'] . ($own ? ' (owned)' : ' $' . number_format($paid, 2, '.', '')) . ' | unsealed');
        });
        return self::terminalOffer($acc) ?? throw new Refuse('no_offer');
    }

    /** decline the offer: the next one, or the 5th decline destroys the terminal (returns null) */
    public static function terminalDecline(int $acc, string $tok): ?array
    {
        Online::need($acc);
        $gone = Db::tx(static function (PDO $pdo) use ($acc, $tok): bool {
            $t = Db::q($pdo, 'SELECT * FROM ucw_terminal WHERE account_id = ? FOR UPDATE', [$acc])->fetch();
            if (!$t) {
                throw new Refuse('no_offer');
            }
            self::offerCheck($t, $tok);
            $n = (int)$t['declines'] + 1;
            $c = Cases::get((string)$t['case_key']);
            if ($n >= self::TERMINAL_DECLINES || $c === null) {
                Db::q($pdo, 'DELETE FROM ucw_terminal WHERE account_id = ?', [$acc]);
                Logs::write('opening', 'TERMINAL | ' . Logs::who($acc) . ' | ' . ($c['name'] ?? $t['case_key']) . ' | declined ' . $n . 'x - destroyed');
                Dbg::log('st', 'terminal', ['u' => $acc, 'what' => 'destroyed', 'n' => $n]);
                return true;
            }
            // the declined offer stays listed (the game: "1st Offer - Declined" + its price)
            $hist = trim((string)($t['hist'] ?? '') . ';' . $t['item_ref'] . ',' . (int)$t['stattrak'] . ','
                . round((float)$t['wear'], 4) . ',' . round((float)$t['price'], 2), ';');
            Db::q($pdo, 'UPDATE ucw_terminal SET hist = ? WHERE account_id = ?', [substr($hist, -400), $acc]);
            self::terminalRoll($pdo, $acc, $c, $n, self::limitOf((float)($t['lim'] ?? 0)));
            return false;
        });
        return $gone ? null : self::terminalOffer($acc);
    }

    /** buy the offered item ($tok = the offer the page showed) for its price -> [row, special] (the row is in the inventory) */
    public static function terminalBuy(int $acc, string $tok): array
    {
        Online::need($acc);
        return Db::tx(static function (PDO $pdo) use ($acc, $tok): array {
            $t = Db::q($pdo, 'SELECT * FROM ucw_terminal WHERE account_id = ? FOR UPDATE', [$acc])->fetch();
            if (!$t) {
                throw new Refuse('no_offer');
            }
            self::offerCheck($t, $tok);
            $c = Cases::get((string)$t['case_key']);
            [$type, $key] = array_pad(explode(':', (string)$t['item_ref'], 2), 2, '');
            $it = Items::get((int)$type, $key);
            if ($c === null || $it === null) {
                throw new Refuse('no_offer');
            }
            $price = round((float)$t['price'], 2);
            Money::charge($pdo, $acc, $price, 'terminal');
            $row = Items::give($pdo, $acc, $it, (int)$t['stattrak'], (float)$t['wear'], (int)$t['seed']);
            Db::q($pdo, 'DELETE FROM ucw_terminal WHERE account_id = ?', [$acc]);
            $value = Items::rowPrice($row, $it);
            Sync::announce($pdo, 'open', $acc, $row, $value, (string)$c['name'], 0, time());
            Discord::opened($pdo, $acc, $row, $value, (string)$c['name'], $price);
            Sync::bump($pdo, $acc);
            Logs::write('opening', 'TERMINAL | ' . Logs::who($acc) . ' | ' . $c['name'] . ' | bought $' . number_format($price, 2, '.', '')
                . ' | ' . Logs::item($row));
            Dbg::log('st', 'terminal', ['u' => $acc, 'what' => 'bought', 'got' => Dbg::q($row['type'] . ':' . $row['item_key']),
                'paid' => $price, 'uid' => $row['uid']]);
            return [$row, (bool)$t['special']];
        });
    }

    /** a new offer for the unsealed terminal (inside the caller's transaction); $lim > 0 = only offers under it
     *  (rolled again up to 400 times like a case; nothing under it = the cheapest one that came up) */
    private static function terminalRoll(PDO $pdo, int $acc, array $c, int $declines, float $lim = 0.0): void
    {
        $best = null;
        for ($try = 0; $try < ($lim > 0 ? 400 : 1); $try++) {
            $r = Cases::roll($c);
            if ($r === null) {
                throw new Refuse('empty');
            }
            [$it, $special] = $r;
            $st = Cases::rollStatTrak($c, $it);
            $wear = Items::hasWear($it) ? Items::rollWear($it) : 0.0;
            $seed = Items::hasWear($it) ? random_int(0, 1000) : 0;
            $price = max(0.01, round(Items::rowPrice(self::offerRow($acc, $it, $st, $wear, $seed), $it), 2));
            if ($best === null || $price < $best[5]) {
                $best = [$it, $special, $st, $wear, $seed, $price];
            }
            if ($lim <= 0 || $price <= $lim) {
                break;
            }
        }
        [$it, $special, $st, $wear, $seed, $price] = $best;
        Db::q($pdo, 'UPDATE ucw_terminal SET item_ref = ?, stattrak = ?, wear = ?, seed = ?, price = ?, special = ?, declines = ?
            WHERE account_id = ?', [$it['t'] . ':' . $it['k'], $st, $wear, $seed, $price, $special ? 1 : 0, $declines, $acc]);
        Dbg::log('st', 'terminal', ['u' => $acc, 'what' => 'offer', 'n' => $declines + 1, 'item' => Dbg::q($it['t'] . ':' . $it['k']),
            'price' => $price]);
    }

    /** an offered item as an inventory row (not in the database) - for its picture, name and price */
    private static function offerRow(int $acc, array $it, int $st, float $wear, int $seed): array
    {
        $type = (int)$it['t'];
        return ['uid' => 0, 'account_id' => $acc, 'type' => $type, 'item_key' => (string)$it['k'], 'wear' => $wear, 'seed' => $seed,
            'stattrak' => ($type === Items::SKIN || $type === Items::MUSIC) ? $st : -1, 'nametag' => '', 'stickers' => '',
            'charm' => '', 'slot' => '', 'locked' => 0, 'tagfixed' => 0, 'souvenir' => 0, 'acquired' => time()];
    }

    /** most cases in one buy (site.js case buy modal uses the same number) */
    public const BUY_MAX = 1000;

    /** buy n cases into the inventory (up to BUY_MAX at once) */
    public static function buy(int $acc, string $key, int $n): int
    {
        Online::need($acc);
        $c = Cases::get($key);
        $it = Items::get(Items::CASE, $key);
        if ($c === null || $it === null) {
            throw new Refuse('no_case');
        }
        if (!Cfg::get('buy_cases', true)) {
            throw new Refuse('buying_off');
        }
        $n = max(1, min(self::BUY_MAX, $n));
        $price = Cases::price($c);
        return Db::tx(static function (PDO $pdo) use ($acc, $c, $it, $n, $price): int {
            for ($i = 0; $i < $n; $i++) {
                Money::charge($pdo, $acc, $price, 'case_buy');
                Items::give($pdo, $acc, $it);
            }
            Sync::bump($pdo, $acc);
            Logs::write('opening', 'BUY | ' . Logs::who($acc) . ' | ' . $n . ' x ' . $c['name'] . ' $' . number_format($price * $n, 2, '.', ''));
            Dbg::log('st', 'buy_case', ['u' => $acc, 'case' => Dbg::q((string)$c['key']), 'n' => $n]);
            return $n;
        });
    }

    /** owned unopened cases: key -> count */
    public static function owned(int $acc): array
    {
        $out = [];
        foreach (Db::all('SELECT item_key, COUNT(*) n FROM uc_items WHERE account_id = ? AND type = 8 AND locked = 0 GROUP BY item_key', [$acc]) as $r) {
            $out[(string)$r['item_key']] = (int)$r['n'];
        }
        return $out;
    }
}
