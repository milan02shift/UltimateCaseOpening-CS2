<?php
declare(strict_types=1);

/**
 * Steam profile card of the signed-in player (home page): public profile XML + hours of the two games
 * (Steam Web API, only with config steam_api_key). Cached per player in var/cache/steam/<account>.json for 15 minutes;
 * when Steam does not answer, the last good values stay. Only one request at a time refreshes a player's file.
 */
final class Profile
{
    public const TTL = 900;
    /** Game rows on the card: app id => name + picture (Steam store art). */
    public const APPS = [
        730 => ['name' => 'Counter-Strike 2', 'img' => '/img/games/cs2_730.jpg'],
    ];

    public static function get(int $acc, string $id64): array
    {
        $dir = VAR_DIR . '/cache/steam';
        if (!is_dir($dir)) {
            @mkdir($dir, 0770, true);
        }
        $file = $dir . '/' . $acc . '.json';
        $old = json_decode((string)@file_get_contents($file), true);
        $old = is_array($old) ? $old : ['checked' => 0, 'profile' => null, 'games' => null, 'level' => null];
        if (time() - (int)$old['checked'] < self::TTL) {
            return $old;
        }
        $lock = @fopen($file . '.lock', 'c');
        if ($lock === false || !flock($lock, LOCK_EX | LOCK_NB)) {
            Dbg::log('dec', 'profile_cache', ['u' => $acc, 'why' => 'busy_use_old']);
            return $old;
        }
        try {
            $new = $old;
            $p = Steam::profile($id64);
            if ($p !== null) {
                $new['profile'] = $p;
            }
            $g = Steam::games($id64, array_keys(self::APPS));
            if ($g !== null) {
                $new['games'] = $g['games'];
                $new['level'] = $g['level'] ?? $new['level'];
            }
            // keep trying every minute while Steam is down, full TTL after a good answer
            $new['checked'] = $p !== null ? time() : time() - self::TTL + 60;
            $tmp = $file . '.tmp';
            if (@file_put_contents($tmp, json_encode($new, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)) !== false) {
                @rename($tmp, $file);
            }
            Dbg::log('fx', 'profile_cache', ['u' => $acc, 'xml' => $p !== null, 'games' => $g !== null]);
            return $new;
        } finally {
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }

    /** "70.3" hours text like Steam's profile ("1,234.5"). */
    public static function hours(int $minutes): string
    {
        $h = round($minutes / 60, 1);
        return $h == floor($h) ? number_format($h) : number_format($h, 1);
    }

    /** "5 Dec" this year, "5 Dec, 2024" before. */
    public static function lastPlayed(int $unix): string
    {
        if ($unix <= 0) {
            return '';
        }
        return date('Y', $unix) === date('Y') ? date('j M', $unix) : date('j M, Y', $unix);
    }

    /** STEAM_1:Y:Z and [U:1:N] of an account id. */
    public static function ids(int $acc): array
    {
        return ['steam2' => 'STEAM_1:' . ($acc & 1) . ':' . ($acc >> 1), 'steam3' => '[U:1:' . $acc . ']'];
    }
}
