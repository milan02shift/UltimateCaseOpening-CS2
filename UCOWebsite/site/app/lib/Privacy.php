<?php
declare(strict_types=1);

/**
 * Inventory privacy. Table ucw_privacy (schema 15), no row = public:
 * 0 = public (green), 1 = private, the player's own choice (red), 2 = private set by an admin (yellow, he can not
 * change it).
 * Private = nobody sees his inventory in a trade offer and nobody can send him one; he can still send offers himself.
 * Private by an admin = no trade at all, neither way; market and the rest work.
 * The admin panel always shows everything.
 */
final class Privacy
{
    public const PUBLIC = 0;
    public const PRIVATE = 1;
    public const ADMIN = 2;

    private static array $cache = [];

    public static function mode(int $acc): int
    {
        if (!isset(self::$cache[$acc])) {
            try {
                self::$cache[$acc] = (int)(Db::one('SELECT mode FROM ucw_privacy WHERE account_id = ?', [$acc])['mode'] ?? 0);
            } catch (Throwable $e) {
                self::$cache[$acc] = 0;   // table not made yet (schema < 15): everybody public
                Dbg::log('dec', 'privacy', ['why' => 'db', 'u' => $acc]);
            }
        }
        return max(0, min(2, self::$cache[$acc]));
    }

    /** the player's own lamp: public <-> private (refused while an admin made it private) */
    public static function set(int $acc, bool $private): int
    {
        if (self::mode($acc) === self::ADMIN) {
            throw new Refuse('privacy_admin');
        }
        $m = $private ? self::PRIVATE : self::PUBLIC;
        self::write($acc, $m, 0);
        Logs::write('admin', 'INVENTORY ' . ($private ? 'PRIVATE' : 'PUBLIC') . ' | ' . Logs::who($acc) . ' | by himself');
        return $m;
    }

    /** an admin (Admin panel part players) sets it: 0 public, 1 private (he can switch it back), 2 private by an admin (he can not) */
    public static function adminSet(int $admin, int $acc, int $mode): int
    {
        if (!Admin::can($admin)) {
            throw new Refuse('admin');
        }
        if ($acc <= 0 || $mode < 0 || $mode > 2) {
            throw new Refuse('bad');
        }
        self::write($acc, $mode, $admin);
        if ($mode === self::ADMIN) {
            Trade::endFor($acc, 'locked');   // yellow = no trade at all: his open offer ends
        }
        $names = ['PUBLIC', 'PRIVATE', 'PRIVATE BY ADMIN'];
        Logs::write('admin', 'INVENTORY ' . $names[$mode] . ' | ' . Logs::who($acc) . ' | by ' . Logs::who($admin));
        return $mode;
    }

    private static function write(int $acc, int $mode, int $admin): void
    {
        Db::exec('INSERT INTO ucw_privacy (account_id, mode, admin_id, changed) VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE mode = VALUES(mode), admin_id = VALUES(admin_id), changed = VALUES(changed)',
            [$acc, $mode, $admin, time()]);
        self::$cache[$acc] = $mode;
        Dbg::log('st', 'privacy', ['u' => $acc, 'mode' => $mode, 'by' => $admin]);
    }
}
