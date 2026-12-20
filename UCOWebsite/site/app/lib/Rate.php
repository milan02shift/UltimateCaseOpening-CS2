<?php
declare(strict_types=1);

/**
 * Limits per player, on top of the per-address limits of nginx (deploy/nginx-ucoweb.conf):
 *  - act(): at most ACT_MAX button presses (POST /act/...) in ACT_SECS seconds, from all his browsers together;
 *  - bad(): BAD_MAX wrong codes in a row (coupon, invite code) = BAD_WAIT seconds without a try. Counted per account in
 *    the database, not in the browser session: signing in again does not reset it.
 * One row per player and kind (ucw_rate, schema 23). The table missing / no rights = no limit, the site still works.
 */
final class Rate
{
    public const ACT_MAX = 120;
    public const ACT_SECS = 30;
    public const BAD_MAX = 5;
    public const BAD_WAIT = 60;

    /** false = too many actions now, refuse this one */
    public static function act(int $acc): bool
    {
        $now = time();
        try {
            // a new window starts with the first action after the old one ran out (n first: it still sees the old `at`)
            Db::exec('INSERT INTO ucw_rate (account_id, kind, at, n) VALUES (?, ?, ?, 1)
                ON DUPLICATE KEY UPDATE n = IF(at <= VALUES(at) - ?, 1, n + 1), at = IF(at <= VALUES(at) - ?, VALUES(at), at)',
                [$acc, 'act', $now, self::ACT_SECS, self::ACT_SECS]);
            $n = (int)(Db::one("SELECT n FROM ucw_rate WHERE account_id = ? AND kind = 'act'", [$acc])['n'] ?? 0);
        } catch (PDOException $e) {
            Dbg::err('rate', ['msg' => Dbg::q($e->getMessage())]);
            return true;
        }
        if ($n === self::ACT_MAX + 1) {   // once per window
            Dbg::log('dec', 'rate', ['u' => $acc, 'why' => 'act', 'n' => $n]);
        }
        return $n <= self::ACT_MAX;
    }

    /** seconds he still has to wait after BAD_MAX wrong codes of this kind ('cpn' / 'ref'); 0 = he may try */
    public static function badWait(int $acc, string $kind): int
    {
        try {
            $r = Db::one('SELECT n, at FROM ucw_rate WHERE account_id = ? AND kind = ?', [$acc, $kind]);
        } catch (PDOException $e) {
            Dbg::err('rate', ['msg' => Dbg::q($e->getMessage())]);
            return 0;
        }
        return $r !== null && (int)$r['n'] >= self::BAD_MAX ? max(0, (int)$r['at'] + self::BAD_WAIT - time()) : 0;
    }

    /** one more wrong code (after the wait each further wrong one waits again, until a right one) */
    public static function bad(int $acc, string $kind): void
    {
        try {
            Db::exec('INSERT INTO ucw_rate (account_id, kind, at, n) VALUES (?, ?, ?, 1)
                ON DUPLICATE KEY UPDATE n = LEAST(n + 1, 60000), at = VALUES(at)', [$acc, $kind, time()]);
        } catch (PDOException $e) {
            Dbg::err('rate', ['msg' => Dbg::q($e->getMessage())]);
        }
    }

    public static function good(int $acc, string $kind): void
    {
        try {
            Db::exec('DELETE FROM ucw_rate WHERE account_id = ? AND kind = ?', [$acc, $kind]);
        } catch (PDOException $e) {
            Dbg::err('rate', ['msg' => Dbg::q($e->getMessage())]);
        }
    }
}
