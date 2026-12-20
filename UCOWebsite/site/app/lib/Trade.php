<?php
declare(strict_types=1);

/**
 * Trade between two players = a TRADE OFFER like Steam's:
 * - the sender (on the server) clicks a player of his server, sees his own inventory and that player's, and picks up
 *   to trade_max_items of his own items to GIVE and up to trade_max_items of the other player's items to ASK FOR
 *   (only items, no money; one side may stay empty, so he can ask for something and give nothing).
 *   Sent = his items are locked (uc_items.locked 2: no equip / market / delete / name tag while the offer lives);
 *   the asked items are NOT locked (an offer never blocks somebody else's inventory) - checked again at Accept.
 * - the receiver is told in the game (loader: chat + centre picture, "tradeinv") and answers !yes / !no within
 *   trade_answer_secs (15): no answer = no. !yes (b_game 1, b_game_at) = trade_review_secs (120) to open the site and
 *   look; the site can say Yes / No too. After his Yes the sender can NOT take the offer back (and send a new one).
 * - the receiver must open (click) EVERY item of the offer, his and the sender's, before Accept unlocks (the page
 *   counts them, so nobody accepts without looking); Accept = the swap, ONE transaction: every given item still the
 *   sender's + locked for this offer, every asked item still the receiver's + free, then both lists move (name tag /
 *   stickers / wear kept, StatTrak counter back to 0, unequipped from the giver). Anything changed = the offer ends,
 *   nothing moves.
 * - a "no" (also no answer) = the sender waits trade_decline_rounds x ROUND_SECS before he can ask that player again.
 * - a private inventory (Privacy) gets no offers and nobody sees it here; its player can still send offers himself.
 *   Private by an admin (yellow) = no trade at all, neither way; setting it ends his open offer.
 * Table ucw_trade: a = sender, b = receiver, state 0 = open offer, 2 = done, 3 = ended (end_reason);
 * b_game 0 = no answer yet, 1 = yes at b_game_at, 2 = no. ucw_trade_items side 0 = the sender's uids (given),
 * side 1 = the receiver's uids (asked for), fp = how the item looked when the offer was sent (look(): skin, wear,
 * pattern, name tag, stickers, charm ...). The asked items are not locked, so the receiver could strip them after his
 * !yes (charm / stickers / name tag off) and accept: Accept compares fp and ends the offer ('changed'). Send does the
 * same with what the sender's page showed. Old live-table rows (state 1) are ended by sweep().
 * Locking: every change first locks both players' uc_players rows (lower account id first), then the trade row.
 */
final class Trade
{
    /** one "round" of trade_decline_rounds on the site */
    private const ROUND_SECS = 120;
    /** a finished offer is shown to both for this long */
    private const RESULT_SECS = 60;
    /** the loader shows the offer a moment after it was sent (it polls ucw_announce): extra time for the answer */
    private const ANSWER_GRACE = 10;
    /** players whose trade page must look again (Push "trade" after the transaction) */
    private static array $notify = [];
    /** players with a new note (offer / trade done): Push "note" after the transaction - any page shows it */
    private static array $notes = [];

    public static function maxItems(): int
    {
        return max(1, (int)Cfg::get('trade_max_items', 10));
    }

    /** seconds to answer !yes / !no in the game */
    public static function answerSecs(): int
    {
        return max(5, (int)Cfg::get('trade_answer_secs', 15));
    }

    /** seconds after his Yes to look at the offer and accept it */
    public static function reviewSecs(): int
    {
        return max(30, (int)Cfg::get('trade_review_secs', 120));
    }

    private static function on(): void
    {
        if (!Cfg::get('trade_enabled', true)) {
            throw new Refuse('trade_off');
        }
    }

    /** seconds an open offer has left now (answer time, or look time after his Yes) */
    private static function left(array $t, int $now): int
    {
        if ((int)$t['b_game'] === 1) {
            return max(0, (int)$t['b_game_at'] + self::reviewSecs() - $now);
        }
        return max(0, (int)$t['created'] + self::answerSecs() + self::ANSWER_GRACE - $now);
    }

    /** uids from the page: whole numbers > 0, each once, at most $max */
    private static function uids(array $in, int $max): array
    {
        $out = [];
        foreach ($in as $u) {
            $u = (int)$u;
            if ($u > 0) {
                $out[$u] = $u;
            }
        }
        if (count($out) > $max) {
            throw new Refuse('trade_full', ['max' => $max]);
        }
        return array_values($out);
    }

    /* ------------------------------------------------------------------ the sender */

    /**
     * send an offer: $give = my uids, $ask = his uids, $looks = uid -> how the page showed each asked item (inv() 'look'):
     * changed since he looked (stickers / charm / name tag off just before Send) = refused, he looks again. Returns ['id']
     */
    public static function send(int $acc, int $to, array $give, array $ask, array $looks): array
    {
        self::on();
        $o = Online::need($acc);
        if (Privacy::mode($acc) === Privacy::ADMIN) {
            throw new Refuse('trade_admin_lock');   // yellow = no trade at all
        }
        if ($to <= 0 || $to === $acc) {
            throw new Refuse('trade_target');
        }
        $t = Online::of($to);
        if ($t === null || (string)$t['server'] !== (string)$o['server']) {
            throw new Refuse('trade_target_gone');
        }
        if (Privacy::mode($to) !== Privacy::PUBLIC) {
            throw new Refuse('trade_private');   // a private inventory gets no trade offers
        }
        $max = self::maxItems();
        $give = self::uids($give, $max);
        $ask = self::uids($ask, $max);
        if (!$give && !$ask) {
            throw new Refuse('trade_empty');
        }
        self::sweep();
        return self::run(static function (PDO $pdo) use ($acc, $to, $o, $t, $give, $ask, $looks): array {
            self::lockPlayers($pdo, $acc, $to);
            if (self::openOf($pdo, $acc) !== null) {
                return ['refuse' => 'trade_busy'];
            }
            if (self::openOf($pdo, $to) !== null) {
                return ['refuse' => 'trade_target_busy'];
            }
            $now = time();
            $w = Db::q($pdo, 'SELECT until FROM ucw_trade_wait WHERE a = ? AND b = ?', [$acc, $to])->fetch();
            if ($w && (int)$w['until'] > $now) {
                return ['refuse' => 'trade_wait', 'info' => ['secs' => (int)$w['until'] - $now]];
            }
            // my items: mine, free, tradable -> locked for this offer; his: his, free, tradable (not locked)
            $fp = [];
            foreach ([[$give, $acc, 'mine'], [$ask, $to, 'his']] as [$list, $owner, $whose]) {
                foreach ($list as $uid) {
                    $r = Db::q($pdo, 'SELECT ' . Inv::ROWS . ' FROM uc_items WHERE uid = ? AND account_id = ? FOR UPDATE', [$uid, $owner])->fetch();
                    if (!$r) {
                        return ['refuse' => $whose === 'mine' ? 'gone' : 'trade_his_gone'];
                    }
                    if ((int)$r['locked'] !== 0) {
                        return ['refuse' => $whose === 'mine' ? Inv::lockWhy((int)$r['locked']) : 'trade_his_locked'];
                    }
                    $it = Items::get((int)$r['type'], (string)$r['item_key']);
                    if ($it === null || (int)($it['tradable'] ?? 1) === 0) {
                        return ['refuse' => 'not_tradable'];
                    }
                    $fp[$uid] = self::look($r);
                    $saw = $looks[$uid] ?? '';
                    if ($whose === 'his' && (!is_string($saw) || !hash_equals($fp[$uid], $saw))) {
                        Dbg::log('dec', 'trade_send', ['u' => $acc, 'to' => $to, 'why' => 'his_changed', 'uid' => $uid]);
                        return ['refuse' => 'trade_his_changed'];
                    }
                }
            }
            Db::q($pdo, 'INSERT INTO ucw_trade (a, b, server, state, created, touched) VALUES (?, ?, ?, 0, ?, ?)',
                [$acc, $to, substr((string)$o['server'], 0, 32), $now, $now]);
            $id = (int)$pdo->lastInsertId();
            foreach ($give as $uid) {
                Db::q($pdo, 'UPDATE uc_items SET locked = 2 WHERE uid = ? AND account_id = ? AND locked = 0', [$uid, $acc]);
                Db::q($pdo, 'INSERT INTO ucw_trade_items (trade_id, side, uid, fp) VALUES (?, 0, ?, ?)', [$id, $uid, $fp[$uid]]);
            }
            foreach ($ask as $uid) {
                Db::q($pdo, 'INSERT INTO ucw_trade_items (trade_id, side, uid, fp) VALUES (?, 1, ?, ?)', [$id, $uid, $fp[$uid]]);
            }
            if ($give) {
                Sync::bump($pdo, $acc);
            }
            // the game line: player = sender, source = "gives N - asks M" (loader: chat + centre picture, !yes / !no)
            Sync::line($pdo, 'tradeinv', $to, (string)$t['server'], (string)$o['name'],
                count($give) . ':' . count($ask) . ':' . self::answerSecs() . ':' . self::reviewSecs(), $id);
            self::$notes[$to] = true;
            Logs::write('trade', 'OFFER | ' . Logs::who($acc) . ' -> ' . Logs::who($to) . ' | gives ' . count($give) . ' | asks ' . count($ask));
            Dbg::log('st', 'trade_offer', ['u' => $acc, 'to' => $to, 'id' => $id, 'give' => count($give), 'ask' => count($ask)]);
            return ['id' => $id];
        });
    }

    /* ------------------------------------------------------------------ the receiver */

    /** the receiver answers on the site (the game's !yes / !no write the same b_game) */
    public static function answer(int $acc, int $id, bool $yes): array
    {
        if ($yes) {
            self::on();
            Online::need($acc);
        }
        return self::onOffer($acc, $id, static function (PDO $pdo, array $t, bool $isA) use ($yes): array {
            if ($isA) {
                return ['refuse' => 'trade_gone'];
            }
            if (!$yes) {
                self::finish($pdo, $t, 'declined');
                return [];
            }
            if ((int)$t['b_game'] === 0) {
                Db::q($pdo, 'UPDATE ucw_trade SET b_game = 1, b_game_at = ?, touched = ? WHERE id = ? AND b_game = 0',
                    [time(), time(), (int)$t['id']]);
                Dbg::log('st', 'trade_yes', ['id' => (int)$t['id'], 'from' => 'site']);
            }
            return [];
        });
    }

    /** the sender takes his offer back (only before the receiver said yes) / the receiver says no */
    public static function cancel(int $acc, int $id): void
    {
        self::onOffer($acc, $id, static function (PDO $pdo, array $t, bool $isA) use ($acc): array {
            if ($isA && (int)$t['b_game'] === 1) {
                return ['refuse' => 'trade_said_yes'];
            }
            self::finish($pdo, $t, $isA ? 'withdrawn' : 'declined', $acc);
            return [];
        });
    }

    /** the receiver accepts (after his Yes; the page made him open every item first) = the swap */
    public static function accept(int $acc, int $id): array
    {
        self::on();
        Online::need($acc);
        return self::onOffer($acc, $id, static function (PDO $pdo, array $t, bool $isA): array {
            if ($isA) {
                return ['refuse' => 'trade_gone'];
            }
            if ((int)$t['b_game'] !== 1) {
                return ['refuse' => 'trade_say_yes'];
            }
            return self::execute($pdo, $t);
        });
    }

    /* ------------------------------------------------------------------ the swap */

    /** Accept: the last look + the swap in the caller's transaction (both players and the trade row are locked) */
    private static function execute(PDO $pdo, array $t): array
    {
        $id = (int)$t['id'];
        $acc = ['a' => (int)$t['a'], 'b' => (int)$t['b']];
        if (Privacy::mode($acc['a']) === Privacy::ADMIN || Privacy::mode($acc['b']) === Privacy::ADMIN) {
            self::finish($pdo, $t, 'locked');   // an admin locked trading for one of them meanwhile
            return ['ended' => 'locked'];
        }
        $rows = ['a' => [], 'b' => []];
        foreach (Db::q($pdo, 'SELECT side, uid, fp FROM ucw_trade_items WHERE trade_id = ? ORDER BY uid', [$id])->fetchAll() as $ti) {
            $s = (int)$ti['side'] === 0 ? 'a' : 'b';
            $r = Db::q($pdo, 'SELECT ' . Inv::ROWS . ' FROM uc_items WHERE uid = ? AND account_id = ? FOR UPDATE',
                [(int)$ti['uid'], $acc[$s]])->fetch();
            $it = $r ? Items::get((int)$r['type'], (string)$r['item_key']) : null;
            // given items: still locked for this offer; asked items: still free (not on the market / in storage / a trade)
            if (!$r || (int)$r['locked'] !== ($s === 'a' ? 2 : 0) || $it === null || (int)($it['tradable'] ?? 1) === 0) {
                Dbg::log('dec', 'trade_execute', ['id' => $id, 'why' => 'validation', 'uid' => (int)$ti['uid'], 'side' => $s]);
                self::finish($pdo, $t, 'validation');
                return ['ended' => 'validation'];
            }
            // changed since the offer was sent (charm / stickers / name tag taken off ...) = the offer ends, nothing moves
            if (!hash_equals((string)$ti['fp'], self::look($r))) {
                Dbg::log('dec', 'trade_execute', ['id' => $id, 'why' => 'changed', 'uid' => (int)$ti['uid'], 'side' => $s]);
                self::finish($pdo, $t, 'changed');
                return ['ended' => 'changed'];
            }
            $rows[$s][] = $r;
        }
        if (!$rows['a'] && !$rows['b']) {
            self::finish($pdo, $t, 'validation');
            return ['ended' => 'validation'];
        }
        foreach (['a' => 'b', 'b' => 'a'] as $from => $to) {
            $lock = $from === 'a' ? 2 : 0;
            foreach ($rows[$from] as $r) {
                // name tag / stickers / wear / seed kept, StatTrak counter back to 0 (stays StatTrak)
                $n = Db::q($pdo, "UPDATE uc_items SET account_id = ?, slot = '', locked = 0,
                    stattrak = CASE WHEN stattrak >= 0 THEN 0 ELSE stattrak END WHERE uid = ? AND account_id = ? AND locked = ?",
                    [$acc[$to], (int)$r['uid'], $acc[$from], $lock])->rowCount();
                if ($n !== 1) {
                    throw new RuntimeException('trade ' . $id . ': uid ' . $r['uid'] . ' did not move');   // all rolled back
                }
                Inv::unequipUid($pdo, $acc[$from], (int)$r['uid']);
            }
        }
        Db::q($pdo, 'DELETE FROM ucw_trade_items WHERE trade_id = ?', [$id]);
        Db::q($pdo, "UPDATE ucw_trade SET state = 2, ended = ?, end_reason = 'done' WHERE id = ?", [time(), $id]);
        Sync::bump($pdo, $acc['a']);
        Sync::bump($pdo, $acc['b']);
        foreach (['a' => 'b', 'b' => 'a'] as $me => $other) {
            $n = count($rows[$other]);
            Sync::line($pdo, 'tradedone', $acc[$me], (string)(Online::of($acc[$me])['server'] ?? ''), Sync::nameOf($pdo, $acc[$other]),
                $n > 0 ? $n . ' item' . ($n === 1 ? '' : 's') : 'nothing', $id);
            self::$notes[$acc[$me]] = true;
        }
        $list = static fn(array $rs): string => $rs ? implode(', ', array_map([Logs::class, 'item'], $rs)) : 'nothing';
        foreach (['a' => 'b', 'b' => 'a'] as $me => $other) {
            Logs::write('trade', 'TRADE | ' . Logs::who($acc[$me]) . ' with ' . Logs::who($acc[$other]) . ' | gave ' . $list($rows[$me])
                . ' | got ' . $list($rows[$other]));
        }
        Discord::trade($pdo, $acc['a'], $rows['a'], 0, $acc['b'], $rows['b'], 0);
        Dbg::log('st', 'trade_done', ['id' => $id, 'a' => $acc['a'], 'b' => $acc['b'], 'na' => count($rows['a']), 'nb' => count($rows['b'])]);
        return ['done' => true];
    }

    /**
     * How an item looks to the player who gets it: skin, wear, pattern, StatTrak or not, Souvenir, name tag, stickers,
     * charm. Not the StatTrak count (his kills change it, and a trade sets it to 0 anyway), not locked / acquired.
     * sha256, never a short checksum: the player picks his name tag himself, so with crc32 he could strip the item and
     * find a tag that gives the old number again within a second.
     */
    private static function look(array $r): string
    {
        return hash('sha256', implode("\x1f", [(int)$r['type'], (string)$r['item_key'], (string)$r['wear'], (int)$r['seed'],
            (int)$r['stattrak'] >= 0 ? 1 : 0, (int)$r['souvenir'], (string)$r['nametag'], (string)$r['stickers'], (string)$r['charm']]));
    }

    /* ------------------------------------------------------------------ state for the page */

    /** the other player's items an offer can ask for (he is on my server): free + tradable, as the page shows them */
    public static function inv(int $acc, int $other): array
    {
        self::on();
        $o = Online::need($acc);
        if (Privacy::mode($acc) === Privacy::ADMIN) {
            throw new Refuse('trade_admin_lock');
        }
        $t = Online::of($other);
        if ($other <= 0 || $other === $acc || $t === null || (string)$t['server'] !== (string)$o['server']) {
            throw new Refuse('trade_target_gone');
        }
        if (Privacy::mode($other) !== Privacy::PUBLIC) {
            throw new Refuse('trade_private');
        }
        $items = [];
        foreach (Db::all('SELECT ' . Inv::ROWS . ' FROM uc_items WHERE account_id = ? AND locked = 0 ORDER BY uid DESC', [$other]) as $r) {
            $it = Items::get((int)$r['type'], (string)$r['item_key']);
            if ($it === null || (int)($it['tradable'] ?? 1) === 0) {
                continue;
            }
            $v = Items::view($r);
            if ($v !== null) {
                $items[] = $v + ['look' => self::look($r)];   // comes back with Send
            }
        }
        // my own items that can go into an offer (free + tradable)
        $mine = [];
        foreach (Db::all('SELECT uid, type, item_key FROM uc_items WHERE account_id = ? AND locked = 0', [$acc]) as $r) {
            $it = Items::get((int)$r['type'], (string)$r['item_key']);
            if ($it !== null && (int)($it['tradable'] ?? 1) !== 0) {
                $mine[] = (int)$r['uid'];
            }
        }
        return ['who' => self::who($other), 'items' => $items, 'mine' => $mine, 'kits' => Items::kits($items)];
    }

    /** everything the trade page shows (looked at again on every push / every few seconds) */
    public static function state(int $acc): array
    {
        self::sweep();
        $o = Online::of($acc);
        $out = ['enabled' => (bool)Cfg::get('trade_enabled', true), 'online' => $o !== null, 'maxItems' => self::maxItems(),
            'locked' => Privacy::mode($acc) === Privacy::ADMIN, 'private' => Privacy::mode($acc) !== Privacy::PUBLIC,
            'answerSecs' => self::answerSecs(), 'reviewSecs' => self::reviewSecs(),
            'outgoing' => null, 'incoming' => null, 'players' => [], 'result' => null, 'kits' => []];
        $now = time();
        $busy = [];
        foreach (Db::all('SELECT a, b FROM ucw_trade WHERE state = 0') as $r) {
            $busy[(int)$r['a']] = $busy[(int)$r['b']] = true;
        }
        $views = [];
        foreach (Db::all('SELECT * FROM ucw_trade WHERE (a = ? OR b = ?) AND state = 0 ORDER BY id DESC', [$acc, $acc]) as $t) {
            $isA = (int)$t['a'] === $acc;
            if ($isA ? $out['outgoing'] !== null : $out['incoming'] !== null) {
                continue;
            }
            $v = self::offer($t, $now);
            $views = array_merge($views, $v['give'], $v['ask']);
            $out[$isA ? 'outgoing' : 'incoming'] = $v;
        }
        $out['kits'] = Items::kits($views);
        if ($o !== null) {
            foreach (Online::all() as $p) {
                $pa = (int)$p['account_id'];
                if ($pa !== $acc && (string)$p['server'] === (string)$o['server']) {
                    $out['players'][] = self::who($pa) + ['busy' => isset($busy[$pa]), 'private' => Privacy::mode($pa) !== Privacy::PUBLIC];
                }
            }
        }
        $last = Db::one('SELECT id, a, b, state, end_reason, ended FROM ucw_trade WHERE (a = ? OR b = ?) AND state >= 2 AND ended >= ?
            ORDER BY ended DESC, id DESC LIMIT 1', [$acc, $acc, $now - self::RESULT_SECS]);
        // "withdrawn" = the sender's own step - nothing to tell; "busy" = old live-table rows
        if ($last !== null && !in_array((string)$last['end_reason'], ['withdrawn', 'busy'], true)) {
            $other = (int)$last['a'] === $acc ? (int)$last['b'] : (int)$last['a'];
            $out['result'] = ['id' => (int)$last['id'], 'reason' => (string)$last['end_reason'], 'who' => self::who($other),
                'mine' => (int)$last['a'] === $acc];
        }
        return $out;
    }

    /** an open offer as the page shows it: give = the sender's items, ask = the receiver's items (gone = not there now) */
    private static function offer(array $t, int $now): array
    {
        $acc = ['a' => (int)$t['a'], 'b' => (int)$t['b']];
        $sides = ['a' => [], 'b' => []];
        foreach (Db::all('SELECT side, uid FROM ucw_trade_items WHERE trade_id = ? ORDER BY uid', [(int)$t['id']]) as $ti) {
            $sides[(int)$ti['side'] === 0 ? 'a' : 'b'][] = (int)$ti['uid'];
        }
        $view = static function (string $s) use ($sides, $acc): array {
            $out = [];
            $uids = $sides[$s];
            if (!$uids) {
                return $out;
            }
            $ph = implode(',', array_fill(0, count($uids), '?'));
            $found = [];
            foreach (Db::all('SELECT ' . Inv::ROWS . ' FROM uc_items WHERE account_id = ? AND uid IN (' . $ph . ') ORDER BY uid',
                array_merge([$acc[$s]], $uids)) as $r) {
                $v = Items::view($r);
                if ($v === null) {
                    continue;
                }
                $v['gone'] = (int)$r['locked'] !== ($s === 'a' ? 2 : 0);
                $found[(int)$r['uid']] = true;
                $out[] = $v;
            }
            foreach ($uids as $u) {
                if (!isset($found[$u])) {
                    $out[] = ['uid' => $u, 'gone' => true, 'missing' => true];   // not his any more
                }
            }
            return $out;
        };
        return ['id' => (int)$t['id'], 'from' => self::who($acc['a']), 'to' => self::who($acc['b']),
            'give' => $view('a'), 'ask' => $view('b'), 'yes' => (int)$t['b_game'] === 1, 'left' => self::left($t, $now)];
    }

    /** name + Steam picture of a player (in-game name first) */
    private static function who(int $acc): array
    {
        $o = Online::of($acc);
        $p = Db::one('SELECT name, avatar FROM ucw_players WHERE account_id = ?', [$acc]);
        $name = (string)($o['name'] ?? '');
        if ($name === '') {
            $name = (string)($p['name'] ?? '');
        }
        if ($name === '') {
            $name = (string)(Db::one('SELECT name FROM uc_players WHERE account_id = ?', [$acc])['name'] ?? ('#' . $acc));
        }
        return ['acc' => $acc, 'name' => $name, 'avatar' => (string)($p['avatar'] ?? ''), 'on' => $o !== null];
    }

    /** an incoming offer waits for this player (the trade icon's dot): 1 = he said yes (look now), 2 = not answered yet */
    public static function dot(int $acc): int
    {
        $t = Db::one('SELECT b_game, b_game_at, created FROM ucw_trade WHERE b = ? AND state = 0 ORDER BY id DESC LIMIT 1', [$acc]);
        if ($t === null || (int)$t['b_game'] === 2 || self::left($t, time()) <= 0) {
            return 0;
        }
        return (int)$t['b_game'] === 1 ? 1 : 2;
    }

    /* ------------------------------------------------------------------ housekeeping */

    /** ends offers that were declined in the game or ran out; ends old live-table rows; deletes old rows now and then */
    public static function sweep(): void
    {
        $now = time();
        foreach (Db::all('SELECT id, state, created, b_game, b_game_at FROM ucw_trade WHERE state IN (0, 1)') as $r) {
            if ((int)$r['state'] === 1) {
                self::endById((int)$r['id'], 'expired');   // a table of the old system
            } elseif ((int)$r['b_game'] === 2) {
                self::endById((int)$r['id'], 'declined');   // !no in the game (loader)
            } elseif (self::left($r, $now) <= 0) {
                self::endById((int)$r['id'], (int)$r['b_game'] === 1 ? 'expired' : 'noanswer');
            }
        }
        if (random_int(1, 50) === 1) {
            Db::exec('DELETE FROM ucw_trade WHERE state >= 2 AND ended < ?', [$now - 7 * 86400]);
            Db::exec('DELETE FROM ucw_trade_wait WHERE until < ?', [$now]);
        }
    }

    /** his rows still locked for a trade while he has sent no open offer (old system / a crash) */
    public static function freeMine(int $acc): void
    {
        $freed = false;
        Db::tx(static function (PDO $pdo) use ($acc, &$freed): void {
            self::lockPlayers($pdo, $acc, $acc);
            if (Db::q($pdo, 'SELECT id FROM ucw_trade WHERE a = ? AND state IN (0, 1) LIMIT 1', [$acc])->fetch()) {
                return;
            }
            if (Db::q($pdo, 'UPDATE uc_items SET locked = 0 WHERE account_id = ? AND locked = 2', [$acc])->rowCount() > 0) {
                Sync::bump($pdo, $acc);
                Dbg::log('fx', 'trade_free_locks', ['u' => $acc]);
                $freed = true;
            }
        });
        if ($freed) {
            self::flush();
        } else {
            self::$notify = [];
            self::$notes = [];
        }
    }

    /** an admin locked his trading (Privacy yellow): his open offer, sent or got, ends now */
    public static function endFor(int $acc, string $reason): void
    {
        foreach (Db::all('SELECT id FROM ucw_trade WHERE (a = ? OR b = ?) AND state = 0', [$acc, $acc]) as $r) {
            self::endById((int)$r['id'], $reason);
        }
    }

    private static function endById(int $id, string $reason): void
    {
        $row = Db::one('SELECT a, b FROM ucw_trade WHERE id = ?', [$id]);
        if ($row === null) {
            return;
        }
        Db::tx(static function (PDO $pdo) use ($id, $row, $reason): void {
            self::lockPlayers($pdo, (int)$row['a'], (int)$row['b']);
            $t = Db::q($pdo, 'SELECT * FROM ucw_trade WHERE id = ? FOR UPDATE', [$id])->fetch();
            if ($t && (int)$t['state'] <= 1) {
                self::finish($pdo, $t, $reason);
            }
        });
        self::flush();
    }

    /* ------------------------------------------------------------------ inside a transaction */

    /** Db::tx whose closure may answer ['refuse' => code]: the transaction is kept (an ended offer stays ended), then refused */
    private static function run(callable $fn): array
    {
        try {
            $r = Db::tx($fn);
        } finally {
            self::flush();
        }
        if (isset($r['refuse'])) {
            throw new Refuse((string)$r['refuse'], (array)($r['info'] ?? []));
        }
        return $r;
    }

    /** an action on an open offer of mine: players + trade row locked, ran out = ended here. $fn($pdo, $t, $isSender) */
    private static function onOffer(int $acc, int $id, callable $fn): array
    {
        $row = Db::one('SELECT a, b FROM ucw_trade WHERE id = ?', [$id]);
        if ($row === null || ((int)$row['a'] !== $acc && (int)$row['b'] !== $acc)) {
            throw new Refuse('trade_gone');
        }
        $a = (int)$row['a'];
        $b = (int)$row['b'];
        return self::run(static function (PDO $pdo) use ($acc, $id, $a, $b, $fn): array {
            self::lockPlayers($pdo, $a, $b);
            $t = Db::q($pdo, 'SELECT * FROM ucw_trade WHERE id = ? FOR UPDATE', [$id])->fetch();
            if (!$t || (int)$t['state'] !== 0) {
                return ['refuse' => 'trade_gone'];
            }
            if ((int)$t['b_game'] === 2) {
                self::finish($pdo, $t, 'declined');
                return ['refuse' => 'trade_gone'];
            }
            if (self::left($t, time()) <= 0) {
                self::finish($pdo, $t, (int)$t['b_game'] === 1 ? 'expired' : 'noanswer');
                return ['refuse' => 'trade_gone'];
            }
            return $fn($pdo, $t, $acc === $a);
        });
    }

    /** every trade change of a player goes through his uc_players row lock (lower account id first) */
    private static function lockPlayers(PDO $pdo, int $x, int $y): void
    {
        $ids = [min($x, $y), max($x, $y)];
        self::$notify[$x] = self::$notify[$y] = true;
        Db::q($pdo, 'SELECT account_id FROM uc_players WHERE account_id IN (?, ?) ORDER BY account_id FOR UPDATE', $ids)->fetchAll();
    }

    /** his open offer (sent or got, state 0) or null */
    private static function openOf(PDO $pdo, int $acc): ?array
    {
        $r = Db::q($pdo, 'SELECT * FROM ucw_trade WHERE (a = ? OR b = ?) AND state = 0 LIMIT 1', [$acc, $acc])->fetch();
        return $r ?: null;
    }

    /** an offer ends without a swap: the sender's items unlocked; a no (also no answer) = the sender waits before asking again */
    private static function finish(PDO $pdo, array $t, string $reason, int $by = 0): void
    {
        $id = (int)$t['id'];
        $a = (int)$t['a'];
        $b = (int)$t['b'];
        $now = time();
        foreach (Db::q($pdo, 'SELECT side, uid FROM ucw_trade_items WHERE trade_id = ?', [$id])->fetchAll() as $ti) {
            Db::q($pdo, 'UPDATE uc_items SET locked = 0 WHERE uid = ? AND account_id = ? AND locked = 2',
                [(int)$ti['uid'], (int)$ti['side'] === 0 ? $a : $b]);
        }
        Db::q($pdo, 'DELETE FROM ucw_trade_items WHERE trade_id = ?', [$id]);
        Db::q($pdo, 'UPDATE ucw_trade SET state = 3, ended = ?, end_reason = ?, a_ready = 0, b_ready = 0 WHERE id = ?', [$now, $reason, $id]);
        $rounds = (int)Cfg::get('trade_decline_rounds', 3);
        if ($rounds > 0 && in_array($reason, ['declined', 'noanswer'], true)) {
            Db::q($pdo, 'INSERT INTO ucw_trade_wait (a, b, until) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE until = VALUES(until)',
                [$a, $b, $now + $rounds * self::ROUND_SECS]);
        }
        Sync::bump($pdo, $a);
        Sync::bump($pdo, $b);
        Logs::write('trade', 'END | ' . Logs::who($a) . ' -> ' . Logs::who($b) . ' | ' . $reason . ($by > 0 ? ' by [' . $by . ']' : ''));
        Dbg::log('fx', 'trade_end', ['id' => $id, 'why' => $reason, 'by' => $by]);
    }

    /** after the transaction (kept or rolled back): one Push "trade" to every noted player */
    private static function flush(): void
    {
        $n = array_keys(self::$notify);
        $m = array_keys(self::$notes);
        self::$notify = [];
        self::$notes = [];
        Push::send('trade', $n);
        Push::send('note', $m);
    }
}
