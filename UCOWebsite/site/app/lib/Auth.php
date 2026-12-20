<?php
declare(strict_types=1);

/** Session + signed-in player. Session files live in var/sessions (outside the web root). */
final class Auth
{
    private static ?array $user = null;
    private static bool $started = false;

    private const KEEP = 30 * 86400;        // a signed-in player stays signed in (the cookie lives as long)
    private const KEEP_GUEST = 2 * 86400;   // a visitor who never signed in (mostly robots, each visit = a new file)

    public static function start(): void
    {
        if (self::$started) {
            return;
        }
        self::$started = true;
        $dir = VAR_DIR . '/sessions';
        if (!is_dir($dir)) {
            @mkdir($dir, 0770, true);
        }
        session_save_path($dir);
        session_name('ucowsid');
        ini_set('session.use_strict_mode', '1');
        ini_set('session.use_only_cookies', '1');
        ini_set('session.gc_maxlifetime', (string)self::KEEP);
        session_set_cookie_params([
            'lifetime' => self::KEEP,
            'path' => '/',
            'secure' => Cfg::isHttps(),
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        session_start();
        if (empty($_SESSION['csrf'])) {
            $_SESSION['csrf'] = bin2hex(random_bytes(16));
        }
        if (random_int(1, 50) === 1) {
            register_shutdown_function(static fn() => self::sweep($dir));
        }
    }

    /** At most once an hour: old session files go. Nobody else does it: PHP's own cleaner is off on Debian / Ubuntu and
     *  the system's timer looks only into PHP's default folder. Every visit refreshes the file's time. */
    private static function sweep(string $dir): void
    {
        $stamp = $dir . '/.sweep';
        $now = time();
        if ((int)@filemtime($stamp) > $now - 3600 || !@touch($stamp)) {
            return;
        }
        $n = 0;
        foreach (@scandir($dir) ?: [] as $f) {
            $p = $dir . '/' . $f;
            if (!str_starts_with($f, 'sess_') || ($t = @filemtime($p)) === false || $t > $now - self::KEEP_GUEST) {
                continue;
            }
            if ($t <= $now - self::KEEP || !str_contains((string)@file_get_contents($p), 'acc|i:')) {
                $n += (int)@unlink($p);
            }
        }
        Dbg::log('st', 'sess_sweep', ['gone' => $n]);
    }

    public static function csrf(): string
    {
        self::start();
        return (string)$_SESSION['csrf'];
    }

    public static function checkCsrf(?string $token): bool
    {
        self::start();
        return is_string($token) && hash_equals((string)$_SESSION['csrf'], $token);
    }

    public static function accountId(): ?int
    {
        self::start();
        $a = $_SESSION['acc'] ?? null;
        return is_int($a) && $a > 0 ? $a : null;
    }

    /** Signed-in player row (name, avatar) or null. */
    public static function user(): ?array
    {
        if (self::$user !== null) {
            return self::$user;
        }
        $acc = self::accountId();
        if ($acc === null) {
            return null;
        }
        $row = Db::one('SELECT account_id, name, avatar FROM ucw_players WHERE account_id = ?', [$acc]);
        if ($row === null) {
            Dbg::log('dec', 'session_user', ['u' => $acc, 'why' => 'no_row']);
            unset($_SESSION['acc']);
            return null;
        }
        $row['account_id'] = (int)$row['account_id'];
        $row['id64'] = Steam::id64($row['account_id']);
        return self::$user = $row;
    }

    /** Sign in: player row created/updated, new session id. */
    public static function login(string $id64, ?array $profile): void
    {
        self::start();
        $acc = Steam::accountId($id64);
        $now = time();
        $name = $profile['name'] ?? '';
        $avatar = $profile['avatar'] ?? '';
        $sql = 'INSERT INTO ucw_players (account_id, name, avatar, created, last_login, profile_checked) VALUES (?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE last_login = VALUES(last_login),
                name = IF(VALUES(profile_checked) > 0, VALUES(name), name),
                avatar = IF(VALUES(profile_checked) > 0, VALUES(avatar), avatar),
                profile_checked = GREATEST(profile_checked, VALUES(profile_checked))';
        Db::exec($sql, [$acc, $name !== '' ? $name : 'Player ' . $acc, $avatar, $now, $now, $profile ? $now : 0]);
        session_regenerate_id(true);
        $_SESSION['acc'] = $acc;
        $_SESSION['csrf'] = bin2hex(random_bytes(16));
        self::$user = null;
        Dbg::log('st', 'login', ['u' => $acc, 'profile' => $profile !== null]);
    }

    public static function logout(): void
    {
        self::start();
        Dbg::log('st', 'logout', ['u' => self::accountId() ?? 0]);
        $_SESSION = [];
        session_regenerate_id(true);
        $_SESSION['csrf'] = bin2hex(random_bytes(16));
        self::$user = null;
    }
}
