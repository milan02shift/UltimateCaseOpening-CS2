<?php
declare(strict_types=1);

/**
 * The Inventory icon's dot: something changed in his items since he last looked at his Inventory page.
 * - "changed" = the list of his item rows is not the one he saw (a new item: drop, case, gift, trade, market buy, admin
 *   give, Care Package; an item gone: sold, traded away, deleted) - one signature of his uids, no column on uc_items -
 *   or an admin edited one of his items (mark), or his Service Medal got its next level (the same uid, another item_key:
 *   loader GiveMedal). StatTrak kills, equip, his own name tags / stickers are no change.
 * - seen = he opened his Inventory page (or it was open while it changed); the first look ever only starts counting.
 * - live: the group worker pushes "inv" for every new uc_items row (the game's drops too), Admin pushes on an edit,
 *   trades / market sales push "note"; the page then asks /act/state, which carries the dot.
 */
final class InvDot
{
    /** count : sum : xor of crc32 of his uids (pins / medals: + their item) - changes with every row that comes or goes */
    private static function sig(int $acc): string
    {
        $r = Db::one('SELECT COUNT(*) AS n, COALESCE(SUM(uid), 0) AS s, COALESCE(BIT_XOR(CRC32(IF(type = 5, CONCAT(uid, item_key), uid))), 0) AS x FROM uc_items WHERE account_id = ?', [$acc]);
        return ($r['n'] ?? 0) . ':' . ($r['s'] ?? 0) . ':' . ($r['x'] ?? 0);
    }

    /** true = show the dot */
    public static function on(int $acc): bool
    {
        try {
            $r = Db::one('SELECT seen, sig, mark FROM ucw_inv_seen WHERE account_id = ?', [$acc]);
            $sig = self::sig($acc);
            if ($r === null) {
                self::write($acc, $sig);
                return false;
            }
            return $sig !== (string)$r['sig'] || (int)$r['mark'] > (int)$r['seen'];
        } catch (Throwable $e) {
            return false;   // no table yet (schema < 18): no dot
        }
    }

    /** he looked at his inventory now */
    public static function seen(int $acc): void
    {
        try {
            self::write($acc, self::sig($acc));
        } catch (Throwable $e) {
            Dbg::log('dec', 'invdot', ['u' => $acc, 'why' => 'db']);
        }
    }

    private static function write(int $acc, string $sig): void
    {
        Db::exec('INSERT INTO ucw_inv_seen (account_id, seen, sig, mark) VALUES (?, ?, ?, 0)
            ON DUPLICATE KEY UPDATE seen = VALUES(seen), sig = VALUES(sig)', [$acc, time(), $sig]);
    }

    /** a change the signature does not see (an admin edited his item): dot until he looks */
    public static function mark(int $acc): void
    {
        try {
            Db::exec('INSERT INTO ucw_inv_seen (account_id, seen, sig, mark) VALUES (?, 0, \'\', ?)
                ON DUPLICATE KEY UPDATE mark = VALUES(mark)', [$acc, time()]);
        } catch (Throwable $e) {
            Dbg::log('dec', 'invdot', ['u' => $acc, 'why' => 'db']);
        }
        Push::send('inv', [$acc]);
    }

    /** group worker: new uc_items rows since $last -> push "inv" to their owners (the game's drops included).
     *  -1 = start from now. Returns the newest uid told. */
    public static function pushNew(int $last): int
    {
        try {
            if ($last < 0) {
                return (int)(Db::one('SELECT COALESCE(MAX(uid), 0) AS m FROM uc_items')['m'] ?? 0);
            }
            $rows = Db::all('SELECT uid, account_id FROM uc_items WHERE uid > ? ORDER BY uid LIMIT 500', [$last]);
        } catch (Throwable $e) {
            return $last;
        }
        foreach ($rows as $r) {
            $last = max($last, (int)$r['uid']);
        }
        if ($rows) {
            Push::send('inv', array_values(array_unique(array_map('intval', array_column($rows, 'account_id')))));
        }
        return $last;
    }
}
