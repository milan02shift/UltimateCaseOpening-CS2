<?php
declare(strict_types=1);

/**
 * Discord bot settings + status for the website. The bot itself = bin/discord_bot.php (service ucoweb-dcbot); it reads
 * var/discord_bot.json (written here, Admin panel -> Discord, admin_owners only) and writes
 * var/discord_bot_status.json (what it sees: connected, the server, the role, the channels).
 * The bot token is a secret: shown only as its last 4 letters, never logged, never in project files.
 */
final class DcBot
{
    public const ROLE_DEFAULT = 'UCO Verified';
    /** Create Invite + Manage Server (read invite uses) + View Channels + Send Messages + Embed Links + Manage Roles */
    public const PERMISSIONS = 268454945;

    public static function file(): string
    {
        return VAR_DIR . '/discord_bot.json';
    }

    public static function statusFile(): string
    {
        return VAR_DIR . '/discord_bot_status.json';
    }

    public static function tokenOk(string $t): bool
    {
        return (bool)preg_match('/^[A-Za-z0-9_-]{20,40}\.[A-Za-z0-9_-]{4,10}\.[A-Za-z0-9_-]{20,80}$/', $t);
    }

    /** the bot's application id = the first part of its token (base64 of the bot user id) */
    public static function appIdOf(string $token): string
    {
        $p = explode('.', $token)[0] ?? '';
        $id = base64_decode(strtr($p, '-_', '+/') . str_repeat('=', (4 - strlen($p) % 4) % 4), true);
        return is_string($id) && preg_match('/^\d{6,20}$/', $id) ? $id : '';
    }

    /** @return array{token:string, guild:string, channel:string, role:string} */
    public static function settings(): array
    {
        $out = ['token' => '', 'guild' => '', 'channel' => '', 'role' => self::ROLE_DEFAULT];
        $raw = @file_get_contents(self::file());
        $j = is_string($raw) ? json_decode($raw, true) : null;
        if (is_array($j)) {
            $out['token'] = self::tokenOk((string)($j['token'] ?? '')) ? (string)$j['token'] : '';
            $out['guild'] = preg_match('/^\d{6,20}$/', (string)($j['guild'] ?? '')) ? (string)$j['guild'] : '';
            $out['channel'] = preg_match('/^\d{6,20}$/', (string)($j['channel'] ?? '')) ? (string)$j['channel'] : '';
            $r = trim((string)($j['role'] ?? ''));
            $out['role'] = $r !== '' ? mb_substr($r, 0, 80) : self::ROLE_DEFAULT;
        }
        return $out;
    }

    /** what the bot wrote about itself; 'set' = a token is saved, 'alive' = it wrote within 3 minutes */
    public static function status(): array
    {
        $raw = @file_get_contents(self::statusFile());
        $j = is_string($raw) ? json_decode($raw, true) : null;
        $j = is_array($j) ? $j : [];
        $at = (int)($j['at'] ?? 0);
        return $j + ['set' => self::settings()['token'] !== '', 'alive' => $at > time() - 180, 'state' => 'off', 'at' => $at];
    }

    /** Admin panel -> Discord, bot part */
    public static function adminView(): array
    {
        $s = self::settings();
        $st = self::status();
        $app = $s['token'] !== '' ? self::appIdOf($s['token']) : '';
        return [
            'token' => $s['token'] !== '' ? "\u{2026}" . substr($s['token'], -4) : '',
            'guild' => $s['guild'], 'channel' => $s['channel'], 'role' => $s['role'],
            'add' => $app !== '' ? 'https://discord.com/oauth2/authorize?client_id=' . $app . '&scope=bot%20applications.commands&permissions=' . self::PERMISSIONS : '',
            'state' => (string)($st['state'] ?? 'off'), 'alive' => (bool)$st['alive'], 'at' => (int)$st['at'],
            'error' => (string)($st['error'] ?? ''), 'botName' => (string)($st['bot'] ?? ''),
            'guilds' => array_values(array_filter((array)($st['guilds'] ?? []), 'is_array')),
            'server' => (array)($st['server'] ?? []),
            'verifyBonus' => DcLink::verifyBonus(), 'invitedBonus' => DcLink::invitedBonus(), 'inviteBonus' => DcLink::inviteBonus(),
            'matchBonus' => DcLink::matchBonus(), 'killX' => DcLink::killX(),
            'linked' => self::count('SELECT COUNT(*) AS n FROM ucw_dc_link'), 'onServer' => self::count('SELECT COUNT(*) AS n FROM ucw_dc_link WHERE in_guild = 1'),
            'invites' => self::count('SELECT COUNT(*) AS n FROM ucw_dc_ref'),
        ];
    }

    private static function count(string $sql): int
    {
        try {
            return (int)(Db::one($sql)['n'] ?? 0);
        } catch (Throwable) {
            return 0;
        }
    }

    /** token field: empty = keep, "-" = remove, else a new token */
    public static function adminSave(int $admin, array $in): array
    {
        if (!Admin::can($admin, 'owner')) {
            throw new Refuse('admin');
        }
        $s = self::settings();
        $t = trim((string)($in['token'] ?? ''));
        if ($t === '-') {
            $s['token'] = '';
        } elseif ($t !== '') {
            if (!self::tokenOk($t)) {
                throw new Refuse('dc_token');
            }
            $s['token'] = $t;
        }
        foreach (['guild', 'channel'] as $k) {
            $v = trim((string)($in[$k] ?? ''));
            if ($v !== '' && !preg_match('/^\d{6,20}$/', $v)) {
                throw new Refuse('dc_id');
            }
            $s[$k] = $v;
        }
        $r = trim(preg_replace('/[\x00-\x1F@#]/u', '', (string)($in['role'] ?? '')) ?? '');
        $s['role'] = $r !== '' ? mb_substr($r, 0, 80) : self::ROLE_DEFAULT;
        $json = json_encode($s, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        $tmp = self::file() . '.tmp' . getmypid();
        if ($json === false || @file_put_contents($tmp, $json . "\n") === false || !@chmod($tmp, 0640) || !@rename($tmp, self::file())) {
            @unlink($tmp);
            throw new Refuse('dc_save');
        }
        Logs::write('admin', 'DISCORD BOT SETTINGS | ' . Logs::who($admin) . ' | token ' . ($s['token'] !== '' ? 'set' : 'none')
            . ' | server ' . ($s['guild'] ?: 'auto') . ' | invite channel ' . ($s['channel'] ?: 'auto') . ' | role ' . $s['role']);
        return self::adminView();
    }
}
