<?php
declare(strict_types=1);

/**
 * A player must be ON the game server to do anything with his items or money on the site. The game loader writes
 * ucw_online (heartbeat every 15 s, row deleted when he leaves); seen older than SECS = not on the server.
 */
final class Online
{
    public const SECS = 45;
    private static array $cache = [];

    /** his ucw_online row (server, name, flags, team, joined, seen) or null when he is not on a server */
    public static function of(int $acc): ?array
    {
        if (!array_key_exists($acc, self::$cache)) {
            self::$cache[$acc] = Db::one('SELECT server, name, flags, team, joined, seen FROM ucw_online
                WHERE account_id = ? AND seen >= ?', [$acc, time() - self::SECS]);
            if (self::$cache[$acc] === null && self::local()) {
                self::$cache[$acc] = ['server' => 'local', 'name' => 'Local ' . $acc, 'flags' => '', 'team' => 0,
                    'joined' => time(), 'seen' => time()];
            }
        }
        return self::$cache[$acc];
    }

    /** local dev only: config skip_online_check + php -S on 127.0.0.1 (same guard as App dev_login) */
    private static function local(): bool
    {
        return Cfg::get('skip_online_check', false) && PHP_SAPI === 'cli-server'
            && in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true);
    }

    /** refuse the action when he is not on the server */
    public static function need(int $acc): array
    {
        $o = self::of($acc);
        if ($o === null) {
            Dbg::log('dec', 'online', ['u' => $acc, 'why' => 'offline']);
            throw new Refuse('offline');
        }
        return $o;
    }

    /** everybody on the servers right now (gifts, trade partners) */
    public static function all(): array
    {
        return Db::all('SELECT account_id, server, name, flags, team FROM ucw_online WHERE seen >= ? ORDER BY name',
            [time() - self::SECS]);
    }

    /** everybody on the servers right now with his scoreboard of this match (admin Add item to online players);
     *  a database without the score columns (schema < 17) = everybody 0 */
    public static function withScores(): array
    {
        try {
            $rows = Db::all('SELECT account_id, server, name, team, score, kills, deaths FROM ucw_online WHERE seen >= ? ORDER BY name',
                [time() - self::SECS]);
        } catch (PDOException $e) {
            $rows = array_map(static fn(array $r): array => $r + ['score' => 0, 'kills' => 0, 'deaths' => 0], self::all());
        }
        return array_map(static fn(array $r): array => ['acc' => (int)$r['account_id'], 'server' => (string)$r['server'],
            'name' => (string)$r['name'], 'team' => (int)$r['team'], 'score' => (int)$r['score'], 'kills' => (int)$r['kills'],
            'deaths' => (int)$r['deaths']], $rows);
    }

    /** last known admin flag letters (the loader keeps the row, with seen 0, after he leaves; "" = never seen / none) */
    public static function lastFlags(int $acc): string
    {
        try {
            return (string)(Db::one('SELECT flags FROM ucw_online WHERE account_id = ?', [$acc])['flags'] ?? '');
        } catch (PDOException $e) {
            return '';
        }
    }

    /**
     * Role of those flags for the chat, the strongest wins: [label, chat colour]. SLOT is weaker than VIP (a VIP has
     * both a and t). A name / clan tag is no VIP but a promo bonus, shown only when the player has nothing else. No
     * role = "Member", green.
     */
    public static function rank(string $flags): array
    {
        foreach ([['z', 'Head ADMIN', '#ff4040'], ['h', 'Senior ADMIN', '#4b69ff'], ['b', 'ADMIN', '#5e98d9'],
                  ['o', 'MOD', '#e4ae39'], ['t', '★ VIP ★', '#b981f0'], ['a', 'SLOT', '#ffffff'],
                  ['s', t('Promo bonus'), '#d32ce6'], ['r', t('Promo bonus'), '#d32ce6']] as [$f, $label, $color]) {
            if (str_contains($flags, $f)) {
                return [$label, $color];
            }
        }
        return [t('Member'), '#40fe40'];
    }

    /** admin flag letters he has in game ("" = none) */
    public static function flags(int $acc): string
    {
        return (string)(self::of($acc)['flags'] ?? '');
    }
}
