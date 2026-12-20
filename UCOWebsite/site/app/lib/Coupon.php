<?php
declare(strict_types=1);

/**
 * Coupons:
 * - only the Steam IDs of config admin_owners (Admin::can($acc, 'owner')) make / end coupons, Admin panel > Coupons;
 * - a code = LEN letters / digits from random_int (the system's crypto random: no pattern, no counter, no time in it;
 *   32^12 = 2^60 codes), shown XXXX-XXXX-XXXX; wrong codes in a row = a short wait (lib/Rate.php, per player);
 * - value: fixed, random between two amounts (rolled when a player uses it), or growing: the start amount + pct of it
 *   for every full minute / hour / day since the start (simple, not compound: $100 + 10 % a day = $150 on day 5),
 *   never above Admin::MONEY_MAX_CENTS;
 * - it works from `starts` to `ends`; `uses_max` players (0 = no limit), every player once (PRIMARY KEY of
 *   ucw_coupon_use); the coupon row is locked while it is used, so two players at once can not take the last use;
 * - the player types it in the box under his money (top bar): the money comes at once (Money::credit, uc_log
 *   'coupon [id]'), on the server or not;
 * - logs: var/logs/uco/coupon_<YYYYMM>.log (Admin panel > Logs > Coupons: made by whom, used by whom and when, expired,
 *   used up, ended - the code is cut there, because other admins can read the Logs too) + who used it on the Coupons
 *   tab.
 */
final class Coupon
{
    private const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // no 0 / O / 1 / I
    public const LEN = 12;
    public const KINDS = ['fixed' => 0, 'random' => 1, 'grow' => 2];
    public const STEPS = ['minute' => 60, 'hour' => 3600, 'day' => 86400];
    public const USES_MAX = 100000;
    public const PCT_MAX = 1000;
    public const NOTE_MAX = 64;
    public const DAYS_MAX = 1100;      // longest a coupon can run (about 3 years)
    public const LIST_MAX = 300;
    private const CLOSE_EXPIRED = 1;
    private const CLOSE_FULL = 2;
    private const CLOSE_ENDED = 3;

    /* ------------------------------------------------------------------ player */

    /** $acc types a code into the box under his money. Returns ['amount' => what he got, 'id' => coupon id]. */
    public static function redeem(int $acc, string $typed): array
    {
        $now = time();
        $wait = Rate::badWait($acc, 'cpn');
        if ($wait > 0) {
            Dbg::log('dec', 'coupon', ['u' => $acc, 'why' => 'wait']);
            throw new Refuse('cpn_wait', ['secs' => $wait]);
        }
        $code = self::clean($typed);
        self::sweep();
        $r = $code === '' ? ['refuse' => 'cpn_code'] : Db::tx(static function (PDO $pdo) use ($acc, $code, $now): array {
            $c = Db::q($pdo, 'SELECT * FROM ucw_coupon WHERE code = ? FOR UPDATE', [$code])->fetch();
            if (!$c) {
                return ['refuse' => 'cpn_code'];
            }
            $id = (int)$c['id'];
            if ((int)$c['close_why'] === self::CLOSE_ENDED || ((int)$c['closed'] > 0 && (int)$c['close_why'] === self::CLOSE_EXPIRED) || (int)$c['ends'] < $now) {
                return ['refuse' => 'cpn_over', 'id' => $id];
            }
            if ((int)$c['starts'] > $now) {
                return ['refuse' => 'cpn_soon', 'id' => $id, 'info' => ['t' => (int)$c['starts']]];
            }
            if (Db::q($pdo, 'SELECT 1 FROM ucw_coupon_use WHERE coupon_id = ? AND account_id = ?', [$id, $acc])->fetch()) {
                return ['refuse' => 'cpn_done', 'id' => $id];
            }
            $max = (int)$c['uses_max'];
            if ($max > 0 && (int)$c['uses'] >= $max) {
                return ['refuse' => 'cpn_full', 'id' => $id];
            }
            $cents = self::roll($c, $now);
            $amt = $cents / 100;
            // the row is locked (FOR UPDATE): this UPDATE always matches; the WHERE is the second guard
            $n = Db::q($pdo, 'UPDATE ucw_coupon SET uses = uses + 1, given = given + ? WHERE id = ? AND (uses_max = 0 OR uses < uses_max)',
                [sprintf('%.2F', $amt), $id])->rowCount();
            if ($n !== 1) {
                return ['refuse' => 'cpn_full', 'id' => $id];
            }
            Db::q($pdo, 'INSERT INTO ucw_coupon_use (coupon_id, account_id, amount, at) VALUES (?, ?, ?, ?)', [$id, $acc, sprintf('%.2F', $amt), $now]);
            $uses = (int)$c['uses'] + 1;
            $full = $max > 0 && $uses >= $max;
            if ($full) {
                Db::q($pdo, 'UPDATE ucw_coupon SET closed = ?, close_why = ? WHERE id = ? AND closed = 0', [$now, self::CLOSE_FULL, $id]);
            }
            $bal = Money::credit($pdo, $acc, $amt, 'coupon [' . $id . ']');
            Sync::bump($pdo, $acc);
            return ['id' => $id, 'amount' => $amt, 'balance' => $bal, 'uses' => $uses, 'max' => $max, 'full' => $full, 'code' => (string)$c['code']];
        });
        if (isset($r['refuse'])) {
            if ($r['refuse'] === 'cpn_code') {
                Rate::bad($acc, 'cpn');
            }
            // never the typed text (the debug log has no free text typed by players), only its length
            Dbg::log('dec', 'coupon', ['u' => $acc, 'why' => $r['refuse'], 'id' => (int)($r['id'] ?? 0), 'len' => strlen($code)]);
            throw new Refuse((string)$r['refuse'], (array)($r['info'] ?? []));
        }
        Rate::good($acc, 'cpn');
        $uses = $r['uses'] . '/' . ($r['max'] > 0 ? $r['max'] : '-');
        Logs::write('coupon', 'USED | ' . Logs::who($acc) . ' | ' . self::tag($r['id'], $r['code']) . ' | +$' . number_format($r['amount'], 2, '.', ',')
            . ' | used ' . $uses);
        if ($r['full']) {
            Logs::write('coupon', 'USED UP | ' . self::tag($r['id'], $r['code']) . ' | used ' . $uses . ' | last by ' . Logs::who($acc));
            Dbg::log('st', 'coupon_close', ['id' => $r['id'], 'why' => 'full']);
        }
        Dbg::log('fx', 'coupon_use', ['u' => $acc, 'id' => $r['id'], 'amt' => $r['amount'], 'uses' => $r['uses'], 'max' => $r['max']]);
        return ['id' => $r['id'], 'amount' => round($r['amount'], 2)];
    }

    /* ------------------------------------------------------------------ Admin panel > Coupons (admin_owners only) */

    /**
     * Makes a coupon. $in: kind fixed|random|grow, a (amount / random from / grow start), b (random to),
     * pct + step minute|hour|day (grow), starts / ends (unix, the browser's clock), uses (players, 0 = no limit), note.
     * Returns the new coupon (admin view, with its whole code).
     */
    public static function make(int $admin, array $in): array
    {
        if (!Admin::can($admin, 'owner')) {
            throw new Refuse('admin');
        }
        $in = array_map(static fn(mixed $v): string => is_scalar($v) ? (string)$v : '', $in);   // JSON from the page: text only
        $kind = self::KINDS[$in['kind'] ?? ''] ?? -1;
        if ($kind < 0) {
            throw new Refuse('bad');
        }
        $max = Admin::MONEY_MAX_CENTS;
        $a = Money::parse($in['a'] ?? '');
        if ($a === null || $a < 1 || $a > $max) {
            throw new Refuse('cpn_money', ['max' => $max / 100]);
        }
        $b = 0;
        $pct = 0.0;
        $step = 0;
        if ($kind === self::KINDS['random']) {
            $b = Money::parse($in['b'] ?? '');
            if ($b === null || $b < 1 || $b > $max) {
                throw new Refuse('cpn_money', ['max' => $max / 100]);
            }
            if ($b <= $a) {
                throw new Refuse('cpn_range');
            }
        } elseif ($kind === self::KINDS['grow']) {
            $p = str_replace(',', '.', trim(($in['pct'] ?? '')));
            if (!preg_match('/^\d{1,4}(?:\.\d{1,2})?$/', $p) || (float)$p <= 0 || (float)$p > self::PCT_MAX) {
                throw new Refuse('cpn_pct', ['max' => self::PCT_MAX]);
            }
            $pct = (float)$p;
            $step = self::STEPS[$in['step'] ?? ''] ?? 0;
            if ($step === 0) {
                throw new Refuse('bad');
            }
        }
        $now = time();
        $starts = preg_match('/^\d{1,10}$/', $in['starts'] ?? '') ? (int)$in['starts'] : 0;
        $ends = preg_match('/^\d{1,10}$/', $in['ends'] ?? '') ? (int)$in['ends'] : 0;
        if ($starts <= 0) {
            $starts = $now;
        }
        if ($ends <= $starts || $ends <= $now || $ends - $starts > self::DAYS_MAX * 86400 || $starts > $now + self::DAYS_MAX * 86400) {
            throw new Refuse('cpn_time');
        }
        $uses = trim(($in['uses'] ?? '1'));
        if (!preg_match('/^\d{1,6}$/', $uses) || (int)$uses > self::USES_MAX) {
            throw new Refuse('cpn_uses', ['max' => self::USES_MAX]);
        }
        $uses = (int)$uses;
        $note = self::cleanNote($in['note'] ?? '');
        $id = 0;
        $code = '';
        for ($try = 0; $try < 8 && $id === 0; $try++) {
            $code = '';
            for ($i = 0; $i < self::LEN; $i++) {
                $code .= self::ABC[random_int(0, strlen(self::ABC) - 1)];
            }
            try {
                Db::exec('INSERT INTO ucw_coupon (code, kind, amount, amount_max, grow_pct, grow_step, starts, ends, uses_max, note, admin, created)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    [$code, $kind, sprintf('%.2F', $a / 100), sprintf('%.2F', $b / 100), $pct, $step, $starts, $ends, $uses, $note, $admin, $now]);
                $id = (int)Db::pdo()->lastInsertId();
            } catch (PDOException $e) {
                if (($e->errorInfo[1] ?? 0) !== 1062) {   // only "that code exists already" is tried again
                    throw $e;
                }
            }
        }
        if ($id === 0) {
            throw new RuntimeException('coupon: no free code');
        }
        $row = Db::one('SELECT * FROM ucw_coupon WHERE id = ?', [$id]);
        $v = self::view($row, $now, self::names([$admin]));
        Logs::write('coupon', 'CREATED | ' . self::tag($id, $code) . ' | ' . self::valueText($row) . ' | '
            . ($uses > 0 ? $uses . ' player' . ($uses === 1 ? '' : 's') : 'no player limit') . ' | ' . date('Y-m-d H:i', $starts) . ' - ' . date('Y-m-d H:i T', $ends)
            . ($note !== '' ? ' | note: ' . $note : '') . ' | by ' . Logs::who($admin));
        Dbg::log('st', 'coupon_make', ['u' => $admin, 'id' => $id, 'kind' => array_search($kind, self::KINDS, true), 'a' => $a / 100, 'b' => $b / 100,
            'pct' => $pct, 'step' => $step, 'from' => $starts, 'to' => $ends, 'uses' => $uses]);
        return $v;
    }

    /** ends a coupon now (nobody can use it after this); the row and its uses stay */
    public static function end(int $admin, int $id): void
    {
        if (!Admin::can($admin, 'owner')) {
            throw new Refuse('admin');
        }
        $now = time();
        $c = Db::one('SELECT id, code, uses, uses_max FROM ucw_coupon WHERE id = ?', [$id]);
        if ($c === null || Db::exec('UPDATE ucw_coupon SET closed = ?, close_why = ?, closed_by = ?, ends = LEAST(ends, ?) WHERE id = ? AND closed = 0 AND ends >= ?',
                [$now, self::CLOSE_ENDED, $admin, $now, $id, $now]) !== 1) {
            throw new Refuse('cpn_gone');
        }
        Logs::write('coupon', 'ENDED | ' . self::tag($id, (string)$c['code']) . ' | used ' . (int)$c['uses'] . '/' . ((int)$c['uses_max'] > 0 ? (int)$c['uses_max'] : '-')
            . ' | by ' . Logs::who($admin));
        Dbg::log('st', 'coupon_close', ['u' => $admin, 'id' => $id, 'why' => 'ended']);
    }

    /** every coupon, newest first (the Coupons tab) */
    public static function adminList(): array
    {
        self::sweep();
        $now = time();
        try {
            $rows = Db::all('SELECT * FROM ucw_coupon ORDER BY id DESC LIMIT ' . self::LIST_MAX);
        } catch (PDOException $e) {
            Dbg::err('coupon_list', ['msg' => Dbg::q($e->getMessage())]);   // tables not made yet (schema < 21): the panel still opens
            return [];
        }
        $names = self::names(array_map(static fn(array $r): int => (int)$r['admin'], $rows));
        return array_map(static fn(array $r): array => self::view($r, $now, $names), $rows);
    }

    /** who used coupon $id, newest first */
    public static function usesOf(int $id): array
    {
        $rows = Db::all('SELECT u.account_id, u.amount, u.at, COALESCE(NULLIF(w.name, \'\'), p.name, \'\') AS name, COALESCE(w.avatar, \'\') AS avatar
            FROM ucw_coupon_use u LEFT JOIN ucw_players w ON w.account_id = u.account_id LEFT JOIN uc_players p ON p.account_id = u.account_id
            WHERE u.coupon_id = ? ORDER BY u.at DESC, u.account_id LIMIT 2000', [$id]);
        return array_map(static fn(array $r): array => ['acc' => (int)$r['account_id'], 'name' => (string)$r['name'] !== '' ? (string)$r['name'] : '#' . (int)$r['account_id'],
            'avatar' => (string)$r['avatar'], 'amount' => round((float)$r['amount'], 2), 'at' => (int)$r['at']], $rows);
    }

    /**
     * Coupons whose time is over are closed with an EXPIRED log line (the line's own time = when the site noticed it,
     * the line says when it ended). Runs when the Coupons tab opens and when a player types a code.
     */
    public static function sweep(): void
    {
        $now = time();
        try {
            foreach (Db::all('SELECT id, code, ends, uses, uses_max FROM ucw_coupon WHERE closed = 0 AND ends < ? LIMIT 200', [$now]) as $c) {
                if (Db::exec('UPDATE ucw_coupon SET closed = ?, close_why = ? WHERE id = ? AND closed = 0', [$now, self::CLOSE_EXPIRED, (int)$c['id']]) === 1) {
                    Logs::write('coupon', 'EXPIRED | ' . self::tag((int)$c['id'], (string)$c['code']) . ' | ended ' . date('Y-m-d H:i T', (int)$c['ends'])
                        . ' | used ' . (int)$c['uses'] . '/' . ((int)$c['uses_max'] > 0 ? (int)$c['uses_max'] : '-'));
                    Dbg::log('st', 'coupon_close', ['id' => (int)$c['id'], 'why' => 'expired']);
                }
            }
        } catch (PDOException $e) {
            Dbg::err('coupon_sweep', ['msg' => Dbg::q($e->getMessage())]);   // tables not made yet (schema < 21)
        }
    }

    /* ------------------------------------------------------------------ helpers */

    /** what a player gets now, in cents (random = rolled now) */
    private static function roll(array $c, int $now): int
    {
        $a = (int)round((float)$c['amount'] * 100);
        $kind = (int)$c['kind'];
        if ($kind === self::KINDS['random']) {
            $b = (int)round((float)$c['amount_max'] * 100);
            return $b > $a ? random_int($a, $b) : $a;
        }
        if ($kind === self::KINDS['grow']) {
            return self::growAt($c, $now);
        }
        return $a;
    }

    /** a growing coupon's value at $t (cents): start + start * pct % * full steps since the start, at most MONEY_MAX */
    private static function growAt(array $c, int $t): int
    {
        $a = (int)round((float)$c['amount'] * 100);
        $step = max(1, (int)$c['grow_step']);
        $steps = intdiv(max(0, min($t, (int)$c['ends']) - (int)$c['starts']), $step);
        $v = (int)round($a + $a * (float)$c['grow_pct'] / 100 * $steps);
        return min(Admin::MONEY_MAX_CENTS, max($a, $v));
    }

    /** the Coupons tab's row */
    private static function view(array $r, int $now, array $names): array
    {
        $kind = (string)array_search((int)$r['kind'], self::KINDS, true);
        $max = (int)$r['uses_max'];
        $uses = (int)$r['uses'];
        $why = (int)$r['close_why'];
        $state = $why === self::CLOSE_ENDED ? 'ended' : ($why === self::CLOSE_FULL || ($max > 0 && $uses >= $max) ? 'full'
            : ((int)$r['ends'] < $now ? 'expired' : ((int)$r['starts'] > $now ? 'wait' : 'on')));
        $v = ['id' => (int)$r['id'], 'code' => self::show((string)$r['code']), 'kind' => $kind ?: 'fixed', 'amount' => round((float)$r['amount'], 2),
            'max' => round((float)$r['amount_max'], 2), 'pct' => round((float)$r['grow_pct'], 2),
            'step' => (string)(array_search((int)$r['grow_step'], self::STEPS, true) ?: ''), 'starts' => (int)$r['starts'], 'ends' => (int)$r['ends'],
            'usesMax' => $max, 'uses' => $uses, 'given' => round((float)$r['given'], 2), 'note' => (string)$r['note'],
            'by' => $names[(int)$r['admin']] ?? ('#' . (int)$r['admin']), 'created' => (int)$r['created'], 'state' => $state, 'closed' => (int)$r['closed']];
        if ($kind === 'grow') {
            $v['now'] = self::growAt($r, max($now, (int)$r['starts'])) / 100;
            $v['last'] = self::growAt($r, (int)$r['ends']) / 100;
        }
        return $v;
    }

    /** "$100.00" / "$50.00 - $100.00 random" / "$100.00 +10% a day (end $250.00)" for a log line */
    private static function valueText(array $r): string
    {
        $m = static fn(float $v): string => '$' . number_format($v, 2, '.', ',');
        return match ((int)$r['kind']) {
            self::KINDS['random'] => 'random ' . $m((float)$r['amount']) . ' - ' . $m((float)$r['amount_max']),
            self::KINDS['grow'] => 'growing ' . $m((float)$r['amount']) . ' +' . round((float)$r['grow_pct'], 2) . '% a '
                . (array_search((int)$r['grow_step'], self::STEPS, true) ?: '?') . ' (end ' . $m(self::growAt($r, (int)$r['ends']) / 100) . ')',
            default => 'fixed ' . $m((float)$r['amount']),
        };
    }

    /** "#12 K7QM-****-****" - every admin with the Logs tab reads this line, the whole code is only on the Coupons tab */
    private static function tag(int $id, string $code): string
    {
        return '#' . $id . ' ' . substr($code, 0, 4) . '-****-****';
    }

    /** "K7QMX2WAP9RT" -> "K7QM-X2WA-P9RT" */
    public static function show(string $code): string
    {
        return implode('-', str_split($code, 4));
    }

    /** what a player typed -> the stored form ('' = can not be a code) */
    private static function clean(string $s): string
    {
        $s = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $s) ?? '');
        return strlen($s) === self::LEN && strspn($s, self::ABC) === self::LEN ? $s : '';
    }

    private static function cleanNote(string $s): string
    {
        $s = trim(preg_replace('/[\s\x00-\x1f\x7f|]+/u', ' ', $s) ?? '');   // '|' = the log's column mark
        return mb_substr($s, 0, self::NOTE_MAX);
    }

    /** account id -> shown name */
    private static function names(array $ids): array
    {
        $ids = array_values(array_unique(array_filter($ids)));
        if (!$ids) {
            return [];
        }
        $ph = implode(',', array_fill(0, count($ids), '?'));
        $out = [];
        foreach (['uc_players', 'ucw_players'] as $tb) {   // the site's Steam name wins over the game's
            foreach (Db::all("SELECT account_id, name FROM $tb WHERE account_id IN ($ph)", $ids) as $r) {
                if ((string)$r['name'] !== '') {
                    $out[(int)$r['account_id']] = (string)$r['name'];
                }
            }
        }
        return $out;
    }
}
