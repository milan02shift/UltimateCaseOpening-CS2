<?php
declare(strict_types=1);

/**
 * "Sign in through Steam" = Steam OpenID 2.0 (no API key, Steam never gives the site a password).
 * Name + avatar from the public profile XML (steamcommunity.com/profiles/<id64>/?xml=1).
 */
final class Steam
{
    public const OP = 'https://steamcommunity.com/openid/login';
    public const ID64_BASE = 76561197960265728;
    /** regex of a player's SteamID64 (no anchors): 7656119... ends at account 2039734271, after it comes 7656120...; the
     *  last one is 76561202255233023 (account ACC_MAX) - accountId() / parseTarget() give 0 for more */
    public const ID64 = '7656(?:119|120)\d{10}';
    public const ACC_MAX = 4294967295;

    /** URL that sends the player to Steam's sign-in page. $state is bound to his session. */
    public static function loginUrl(string $returnTo): string
    {
        $p = [
            'openid.ns' => 'http://specs.openid.net/auth/2.0',
            'openid.mode' => 'checkid_setup',
            'openid.return_to' => $returnTo,
            'openid.realm' => Cfg::baseUrl() . '/',
            'openid.identity' => 'http://specs.openid.net/auth/2.0/identifier_select',
            'openid.claimed_id' => 'http://specs.openid.net/auth/2.0/identifier_select',
        ];
        return self::OP . '?' . http_build_query($p);
    }

    /**
     * Read the openid.* fields of the answer exactly as sent (PHP's $_GET turns '.' into '_').
     * @return array<string,string>
     */
    public static function answerParams(string $query): array
    {
        $out = [];
        foreach (explode('&', $query) as $pair) {
            if ($pair === '') {
                continue;
            }
            $kv = explode('=', $pair, 2);
            $k = urldecode($kv[0]);
            if (str_starts_with($k, 'openid.')) {
                $out[$k] = urldecode($kv[1] ?? '');
            }
        }
        return $out;
    }

    /**
     * Check Steam's answer. Returns the SteamID64 (string) or '' when it is not valid.
     * Steps: mode id_res, return_to is exactly ours, endpoint is Steam, claimed_id = identity = Steam id URL,
     * then Steam itself confirms the signature (check_authentication, a nonce works only once).
     */
    public static function verify(array $p, string $expectedReturnTo): string
    {
        if (($p['openid.mode'] ?? '') !== 'id_res') {
            Dbg::log('dec', 'openid', ['why' => 'mode_' . preg_replace('/\W/', '', $p['openid.mode'] ?? 'none')]);
            return '';
        }
        if (($p['openid.return_to'] ?? '') !== $expectedReturnTo) {
            Dbg::log('dec', 'openid', ['why' => 'return_to_mismatch']);
            return '';
        }
        if (($p['openid.op_endpoint'] ?? '') !== self::OP) {
            Dbg::log('dec', 'openid', ['why' => 'bad_endpoint']);
            return '';
        }
        $claimed = $p['openid.claimed_id'] ?? '';
        if (!preg_match('#^https://steamcommunity\.com/openid/id/(' . self::ID64 . ')\z#', $claimed, $m)
            || self::accountId($m[1]) === 0 || ($p['openid.identity'] ?? '') !== $claimed) {
            Dbg::log('dec', 'openid', ['why' => 'bad_claimed_id']);
            return '';
        }
        $signed = explode(',', $p['openid.signed'] ?? '');
        foreach (['return_to', 'claimed_id', 'identity', 'op_endpoint', 'response_nonce', 'assoc_handle'] as $need) {
            if (!in_array($need, $signed, true)) {
                Dbg::log('dec', 'openid', ['why' => 'unsigned_' . $need]);
                return '';
            }
        }
        $post = $p;
        $post['openid.mode'] = 'check_authentication';
        $a = Dbg::asyncBegin('openid_check');
        [$code, $body] = self::http(self::OP, http_build_query($post));
        $ok = $code === 200 && preg_match('/^is_valid\s*:\s*true\s*$/m', $body) === 1;
        Dbg::asyncEnd($a, $code === 200, ['http' => $code, 'valid' => $ok]);
        return $ok ? $m[1] : '';
    }

    /** account id of a SteamID64, 0 = not a player's number (callers refuse 0) */
    public static function accountId(string $id64): int
    {
        return self::acc((int)$id64 - self::ID64_BASE);
    }

    private static function acc(int $a): int
    {
        return $a > 0 && $a <= self::ACC_MAX ? $a : 0;
    }

    /** STEAM_1:x:y of an account id (admin panel, logs) */
    public static function steam2(int $acc): string
    {
        return 'STEAM_1:' . ($acc & 1) . ':' . ($acc >> 1);
    }

    /** account id of a typed Steam ID (STEAM_1:x:y, [U:1:x], 7656..., profile link), 0 = none */
    public static function parseTarget(string $s): int
    {
        $s = trim($s);
        if (preg_match('#^STEAM_[0-5]:([01]):(\d{1,10})$#i', $s, $m)) {
            return self::acc((int)$m[2] * 2 + (int)$m[1]);
        }
        if (preg_match('#^\[?U:1:(\d{1,10})\]?$#i', $s, $m)) {
            return self::acc((int)$m[1]);
        }
        if (preg_match('#(?:^|/profiles/)(' . self::ID64 . ')(?:/|$)#', $s, $m)) {
            return self::accountId($m[1]);
        }
        return 0;
    }

    public static function id64(int $acc): string
    {
        return (string)($acc + self::ID64_BASE);
    }

    /**
     * Public profile (no API key): name, big avatar, member since, location, online state, VAC/trade state.
     * Returns null when Steam does not answer.
     */
    public static function profile(string $id64): ?array
    {
        $a = Dbg::asyncBegin('profile_xml');
        [$code, $body] = self::http('https://steamcommunity.com/profiles/' . $id64 . '/?xml=1');
        if ($code !== 200 || $body === '') {
            Dbg::asyncEnd($a, false, ['http' => $code]);
            return null;
        }
        $prev = libxml_use_internal_errors(true);
        $x = simplexml_load_string($body, 'SimpleXMLElement', LIBXML_NOCDATA | LIBXML_NONET);
        libxml_use_internal_errors($prev);
        if ($x === false || !isset($x->steamID64) || (string)$x->steamID64 !== $id64) {
            Dbg::asyncEnd($a, false, ['http' => $code, 'why' => 'bad_xml']);
            return null;
        }
        $name = trim((string)$x->steamID);
        $avatar = trim((string)($x->avatarFull ?? ''));
        if ($avatar === '') {
            $avatar = trim((string)($x->avatarMedium ?? ''));
        }
        if (!preg_match('#^https://[a-z0-9.\-]+\.(steamstatic|akamaihd)\.(com|net)/#i', $avatar)) {
            $avatar = '';
        }
        $txt = static fn($v, int $max = 80): string => mb_substr(trim(strip_tags(html_entity_decode((string)$v, ENT_QUOTES | ENT_HTML5, 'UTF-8'))), 0, $max);
        Dbg::asyncEnd($a, true, ['http' => $code, 'name_len' => mb_strlen($name), 'avatar' => $avatar !== '']);
        return [
            'name' => mb_substr($name, 0, 64),
            'avatar' => mb_substr($avatar, 0, 255),
            'member_since' => $txt($x->memberSince ?? ''),
            'location' => $txt($x->location ?? ''),
            'state' => $txt($x->onlineState ?? '', 20),
            'state_msg' => $txt($x->stateMessage ?? ''),
            'public' => (string)($x->privacyState ?? '') === 'public',
            'vac' => (string)($x->vacBanned ?? '0') === '1',
            'trade_ban' => $txt($x->tradeBanState ?? '', 30),
            'limited' => (string)($x->isLimitedAccount ?? '0') === '1',
        ];
    }

    /**
     * Hours + last played of the given apps and the Steam level (Steam Web API, needs config steam_api_key).
     * Returns null without a key or when Steam does not answer; games = [] when the player hides his game details.
     * @return ?array{games: array<int,array{minutes:int,last:int}>, level: ?int}
     */
    public static function games(string $id64, array $appIds): ?array
    {
        $key = self::apiKey();
        if ($key === '' || !preg_match('/^' . self::ID64 . '\z/', $id64)) {
            return null;
        }
        $q = ['key' => $key, 'steamid' => $id64, 'include_played_free_games' => 1, 'include_free_sub' => 1, 'format' => 'json'];
        foreach (array_values($appIds) as $i => $app) {
            $q['appids_filter[' . $i . ']'] = (int)$app;
        }
        $a = Dbg::asyncBegin('owned_games'); // the URL holds the key: never logged
        [$code, $body] = self::http('https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?' . http_build_query($q));
        $games = $code === 200 ? self::parseGames($body, $appIds) : null;
        Dbg::asyncEnd($a, $games !== null, ['http' => $code, 'n' => $games === null ? -1 : count($games)]);
        if ($games === null) {
            return null;
        }
        $level = null;
        $a = Dbg::asyncBegin('steam_level');
        [$code, $body] = self::http('https://api.steampowered.com/IPlayerService/GetSteamLevel/v1/?'
            . http_build_query(['key' => $key, 'steamid' => $id64]));
        $j = $code === 200 ? json_decode($body, true) : null;
        if (is_array($j) && isset($j['response']['player_level'])) {
            $level = (int)$j['response']['player_level'];
        }
        Dbg::asyncEnd($a, $level !== null, ['http' => $code]);
        return ['games' => $games, 'level' => $level];
    }

    /**
     * The Steam Web API key for the CS2 hours on Home = config.php steam_api_key, else var/steam_api.json (pasted in
     * the Admin panel -> Steam group, admin_owners only). A secret: shown only as its last 4 letters, never logged,
     * never in project files.
     */
    public static function keyFile(): string
    {
        return VAR_DIR . '/steam_api.json';
    }

    public static function apiKey(): string
    {
        $k = trim((string)Cfg::get('steam_api_key', ''));
        if ($k !== '') {
            return $k;
        }
        $raw = @file_get_contents(self::keyFile());
        $j = is_string($raw) ? json_decode($raw, true) : null;
        $k = is_array($j) ? (string)($j['key'] ?? '') : '';
        return preg_match('/^[0-9A-F]{32}$/', $k) ? $k : '';
    }

    /** Admin panel: set?, its last 4 letters, in config.php (then the panel can not change it) */
    public static function keyView(): array
    {
        $k = self::apiKey();
        return ['set' => $k !== '', 'end' => $k !== '' ? substr($k, -4) : '', 'config' => trim((string)Cfg::get('steam_api_key', '')) !== ''];
    }

    /** key field: "-" = remove, else a new key - tried on Steam with the admin's own Steam ID before it is kept */
    public static function keySave(int $admin, string $in): array
    {
        if (!Admin::can($admin, 'owner')) {
            throw new Refuse('admin');
        }
        if (trim((string)Cfg::get('steam_api_key', '')) !== '') {
            throw new Refuse('skey_config');
        }
        $in = trim($in);
        $key = '';
        if ($in !== '-') {
            $key = strtoupper($in);
            if (!preg_match('/^[0-9A-F]{32}$/', $key)) {
                throw new Refuse('skey_form');
            }
            $a = Dbg::asyncBegin('steam_key_test'); // the URL holds the key: never logged
            [$code] = self::http('https://api.steampowered.com/IPlayerService/GetSteamLevel/v1/?'
                . http_build_query(['key' => $key, 'steamid' => self::id64($admin)]));
            Dbg::asyncEnd($a, $code === 200, ['http' => $code]);
            if ($code === 401 || $code === 403) {
                throw new Refuse('skey_bad');
            }
            if ($code !== 200) {
                throw new Refuse('skey_steam');
            }
        }
        $file = self::keyFile();
        if ($key === '') {
            if (is_file($file) && !@unlink($file)) {
                throw new Refuse('skey_save');
            }
        } else {
            $tmp = $file . '.tmp' . getmypid();
            $json = json_encode(['key' => $key]);
            if ($json === false || @file_put_contents($tmp, $json . "\n") === false || !@chmod($tmp, 0640) || !@rename($tmp, $file)) {
                @unlink($tmp);
                throw new Refuse('skey_save');
            }
        }
        // the Home cards were read without (or with the old) key: read them again at the next visit
        foreach (glob(VAR_DIR . '/cache/steam/*.json') ?: [] as $f) {
            @unlink($f);
        }
        Logs::write('admin', 'STEAM API KEY | ' . Logs::who($admin) . ' | ' . ($key !== '' ? 'set' : 'removed'));
        return self::keyView();
    }

    /** GetOwnedGames answer -> [appid => [minutes, last played unix]] for the wanted apps; null if not an answer. */
    public static function parseGames(string $body, array $appIds): ?array
    {
        $j = json_decode($body, true);
        if (!is_array($j) || !isset($j['response']) || !is_array($j['response'])) {
            return null;
        }
        $out = [];
        foreach ($j['response']['games'] ?? [] as $g) {
            $app = (int)($g['appid'] ?? 0);
            if (in_array($app, $appIds, true)) {
                $out[$app] = ['minutes' => max(0, (int)($g['playtime_forever'] ?? 0)), 'last' => max(0, (int)($g['rtime_last_played'] ?? 0))];
            }
        }
        return $out;
    }

    /** Small HTTPS client: [status, body]. POST when $post !== null. */
    public static function http(string $url, ?string $post = null, int $timeout = 6): array
    {
        if (function_exists('curl_init')) {
            $ch = curl_init($url);
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_FOLLOWLOCATION => false,
                CURLOPT_TIMEOUT => $timeout,
                CURLOPT_CONNECTTIMEOUT => 4,
                CURLOPT_USERAGENT => 'ucoweb/' . UCOW_VERSION,
                CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
                CURLOPT_SSL_VERIFYPEER => true,
            ]);
            if ($post !== null) {
                curl_setopt($ch, CURLOPT_POST, true);
                curl_setopt($ch, CURLOPT_POSTFIELDS, $post);
                curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/x-www-form-urlencoded']);
            }
            $body = curl_exec($ch);
            $code = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
            unset($ch); // curl_close() is deprecated in PHP 8.5; the handle closes when it goes away
            return [$body === false ? 0 : $code, $body === false ? '' : (string)$body];
        }
        $ctx = stream_context_create(['http' => [
            'method' => $post === null ? 'GET' : 'POST',
            'header' => "User-Agent: ucoweb/" . UCOW_VERSION . "\r\n" .
                ($post === null ? '' : "Content-Type: application/x-www-form-urlencoded\r\n"),
            'content' => $post ?? '',
            'timeout' => $timeout,
            'ignore_errors' => true,
            'follow_location' => 0,
        ]]);
        $body = @file_get_contents($url, false, $ctx);
        $code = 0;
        foreach ($http_response_header ?? [] as $h) {
            if (preg_match('#^HTTP/\S+\s+(\d{3})#', $h, $m)) {
                $code = (int)$m[1];
            }
        }
        return [$code, $body === false ? '' : $body];
    }
}
