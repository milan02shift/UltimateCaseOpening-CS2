<?php
declare(strict_types=1);

/** Site configuration (app/config.php). */
final class Cfg
{
    private static array $c = [];
    private static ?array $game = null;

    public static function load(string $file): void
    {
        $c = require $file;
        self::$c = is_array($c) ? $c : [];
    }

    /** site settings = config.php; the game loader has its own config, see game() */
    public static function get(string $key, mixed $default = null): mixed
    {
        return self::$c[$key] ?? $default;
    }

    /**
     * One setting of the GAME loader (kill money, night hours, activity / flag bonuses ...), shown on the site's
     * Activity page. ONE COPY: the loader keeps them in its own config and writes them into ucw_meta rows 'g:<cvar>'
     * (one row each) at every start / map. null = not there (the loader never ran / no database).
     */
    public static function game(string $cvar): ?string
    {
        if (self::$game === null) {
            self::$game = [];
            try {
                // one row per setting (ucw_meta.v is VARCHAR(255): one JSON for all of them would not fit)
                foreach (Db::all("SELECT k, v FROM ucw_meta WHERE k LIKE 'g:%'") as $r) {
                    self::$game[substr((string)$r['k'], 2)] = (string)$r['v'];
                }
            } catch (Throwable $e) {
                Dbg::log('dec', 'game_cfg', ['why' => 'db_failed']);
            }
        }
        $v = self::$game[$cvar] ?? null;
        return $v === null || is_array($v) ? null : trim((string)$v);
    }

    /** the same setting of every game server (rows 'g:<cvar>' + 'g:<cvar>:<server>'), empty ones left out */
    public static function gameEach(string $cvar): array
    {
        self::game($cvar);   // reads the rows once
        $out = [];
        foreach (self::$game ?? [] as $k => $v) {
            if (($k === $cvar || str_starts_with((string)$k, $cvar . ':')) && trim((string)$v) !== '') {
                $out[] = trim((string)$v);
            }
        }
        return $out;
    }

    /** Public base URL without trailing slash. */
    public static function baseUrl(): string
    {
        $u = rtrim((string)self::get('base_url', ''), '/');
        if ($u !== '') {
            return $u;
        }
        $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
        $host = preg_replace('/[^A-Za-z0-9.\-:\[\]]/', '', (string)($_SERVER['HTTP_HOST'] ?? '127.0.0.1'));
        return ($https ? 'https' : 'http') . '://' . $host;
    }

    public static function isHttps(): bool
    {
        return str_starts_with(self::baseUrl(), 'https://');
    }
}
