<?php
/**
 * UCO website - Discord bot (author mln&Clody). Runs for ever as www-data under systemd
 * (ucoweb-dcbot.service, deploy/dcbot_install.sh): php /var/www/ucoweb/bin/discord_bot.php
 *
 *  - settings = var/discord_bot.json (Admin panel -> Discord: token, server, invite channel, role name); no token = it waits
 *  - Discord gateway (websocket, PHP only, no libraries): intents GUILDS + GUILD_MEMBERS ("Server Members Intent" must
 *    be ON in the Developer Portal) + GUILD_INVITES; heartbeats, resume after a drop
 *  - slash commands on the chosen server: /verify [code] (link the game, lib/DcLink.php), /invite (his own invite link,
 *    only when linked), /uco (his status)
 *  - role "UCO Verified" (made by the bot when missing) for every linked member on the server; leaving = no role, no
 *    kill money bonus and no Discord case; coming back = all of it again (no new verify money)
 *  - who invited whom: invite uses before / after a join (Manage Server permission); the FIRST join of a Discord account
 *    decides (ucw_dc_member: every member already there when the bot starts is written down with no inviter, so an old
 *    member who leaves and joins again with a friend's link brings nothing)
 *  - every 2 s: codes typed in the game (ucw_dc_typed, game loader "!dcverify CODE") -> DcLink; roles to give
 *  - every 10 min: the member list again (in_guild of every link, roles, ucw_dc_member)
 *  - status -> var/discord_bot_status.json (Admin panel shows it); restarts itself every LIFETIME seconds (systemd)
 * The token is a secret: never printed / logged. Options (tests): --seconds=N.
 */
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit(1);
}
require __DIR__ . '/../app/bootstrap.php';

/** RFC 6455 websocket client over TLS (text frames, no compression) - enough for Discord's gateway */
final class DcWs
{
    /** @var resource|null */
    private $s = null;
    private string $buf = '';
    private string $frag = '';
    private int $fragOp = 0;

    public function open(string $url, float $timeout = 15.0): void
    {
        $u = parse_url($url);
        if (!is_array($u) || ($u['scheme'] ?? '') !== 'wss' || empty($u['host'])) {
            throw new RuntimeException('ws: bad url');
        }
        $host = (string)$u['host'];
        $path = (string)($u['path'] ?? '/');
        $path = ($path === '' ? '/' : $path) . (isset($u['query']) ? '?' . $u['query'] : '');
        $ctx = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true, 'peer_name' => $host, 'SNI_enabled' => true]]);
        $s = @stream_socket_client('tls://' . $host . ':' . (int)($u['port'] ?? 443), $no, $err, $timeout, STREAM_CLIENT_CONNECT, $ctx);
        if ($s === false) {
            throw new RuntimeException('ws: connect failed (' . $err . ')');
        }
        $this->s = $s;
        $this->buf = $this->frag = '';
        stream_set_timeout($s, (int)ceil($timeout));
        $key = base64_encode(random_bytes(16));
        $this->write("GET $path HTTP/1.1\r\nHost: $host\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: $key\r\n"
            . "Sec-WebSocket-Version: 13\r\nUser-Agent: DiscordBot (https://discord.com/developers, 1.0)\r\n\r\n");
        $head = '';
        $end = microtime(true) + $timeout;
        while (!str_contains($head, "\r\n\r\n")) {
            $c = fread($s, 8192);
            if ($c === false || ($c === '' && (feof($s) || microtime(true) > $end)) || strlen($head) > 65536) {
                throw new RuntimeException('ws: no handshake answer');
            }
            $head .= $c;
        }
        [$h, $rest] = explode("\r\n\r\n", $head, 2);
        if (!preg_match('#^HTTP/1\.1 101#', $h)) {
            throw new RuntimeException('ws: refused (' . strtok($h, "\r\n") . ')');
        }
        $want = base64_encode(sha1($key . '258EAFA5-E914-47DA-95CA-C5AB0DC85B11', true));
        if (!preg_match('/^Sec-WebSocket-Accept:\s*(\S+)/mi', $h, $m) || trim($m[1]) !== $want) {
            throw new RuntimeException('ws: bad handshake');
        }
        $this->buf = $rest;
        stream_set_blocking($s, false);
    }

    public function isOpen(): bool
    {
        return $this->s !== null;
    }

    private function write(string $data): void
    {
        $end = microtime(true) + 15;
        while ($data !== '') {
            $n = @fwrite($this->s, $data);
            if ($n === false) {
                throw new RuntimeException('ws: write failed');
            }
            if ($n === 0) {
                if (microtime(true) > $end) {
                    throw new RuntimeException('ws: write timeout');
                }
                $r = null;
                $w = [$this->s];
                $e = null;
                @stream_select($r, $w, $e, 1);
                continue;
            }
            $data = (string)substr($data, $n);
        }
    }

    public function send(string $data, int $op = 1): void
    {
        $len = strlen($data);
        $h = chr(0x80 | $op);
        if ($len < 126) {
            $h .= chr(0x80 | $len);
        } elseif ($len < 65536) {
            $h .= chr(0x80 | 126) . pack('n', $len);
        } else {
            $h .= chr(0x80 | 127) . pack('J', $len);
        }
        $mask = random_bytes(4);
        $this->write($h . $mask . ($data ^ substr(str_repeat($mask, intdiv($len, 4) + 1), 0, $len)));
    }

    /**
     * the next whole message within $wait seconds: [1, text] / [2, binary] / [8, close code, reason]; null = nothing yet
     */
    public function read(float $wait): ?array
    {
        $end = microtime(true) + max(0.0, $wait);
        while (true) {
            $m = $this->parse();
            if ($m !== null) {
                return $m;
            }
            $c = @fread($this->s, 65536);
            if ($c === false) {
                throw new RuntimeException('ws: read failed');
            }
            if ($c !== '') {
                $this->buf .= $c;
                continue;
            }
            if (feof($this->s)) {
                throw new RuntimeException('ws: connection closed');
            }
            $left = $end - microtime(true);
            if ($left <= 0) {
                return null;
            }
            $r = [$this->s];
            $w = null;
            $e = null;
            $sec = (int)$left;
            @stream_select($r, $w, $e, $sec, (int)(($left - $sec) * 1e6));
        }
    }

    private function parse(): ?array
    {
        while (true) {
            $n = strlen($this->buf);
            if ($n < 2) {
                return null;
            }
            $b0 = ord($this->buf[0]);
            $b1 = ord($this->buf[1]);
            $len = $b1 & 0x7F;
            $p = 2;
            if ($len === 126) {
                if ($n < 4) {
                    return null;
                }
                $len = unpack('n', substr($this->buf, 2, 2))[1];
                $p = 4;
            } elseif ($len === 127) {
                if ($n < 10) {
                    return null;
                }
                $len = unpack('J', substr($this->buf, 2, 8))[1];
                $p = 10;
            }
            if ($len > 64 * 1024 * 1024) {
                throw new RuntimeException('ws: frame too big');
            }
            $mask = '';
            if (($b1 & 0x80) !== 0) {
                if ($n < $p + 4) {
                    return null;
                }
                $mask = substr($this->buf, $p, 4);
                $p += 4;
            }
            if ($n < $p + $len) {
                return null;
            }
            $data = (string)substr($this->buf, $p, $len);
            $this->buf = (string)substr($this->buf, $p + $len);
            if ($mask !== '') {
                $data ^= substr(str_repeat($mask, intdiv($len, 4) + 1), 0, $len);
            }
            $op = $b0 & 0x0F;
            $fin = ($b0 & 0x80) !== 0;
            if ($op === 9) {
                $this->send($data, 10);   // ping -> pong
                continue;
            }
            if ($op === 10) {
                continue;
            }
            if ($op === 8) {
                $code = strlen($data) >= 2 ? unpack('n', substr($data, 0, 2))[1] : 1005;
                return [8, $code, (string)substr($data, 2)];
            }
            if ($op === 0) {
                $this->frag .= $data;
                if ($fin) {
                    $m = [$this->fragOp, $this->frag];
                    $this->frag = '';
                    return $m;
                }
                continue;
            }
            if ($fin) {
                return [$op, $data];
            }
            $this->fragOp = $op;
            $this->frag = $data;
        }
    }

    public function close(int $code = 1000): void
    {
        if ($this->s === null) {
            return;
        }
        try {
            $this->send(pack('n', $code), 8);
        } catch (Throwable) {
        }
        @fclose($this->s);
        $this->s = null;
    }
}

final class DiscordBot
{
    private const API = 'https://discord.com/api/v10';
    private const GATEWAY = 'wss://gateway.discord.gg/?v=10&encoding=json';
    private const INTENTS = 1 | 2 | 64;   // GUILDS, GUILD_MEMBERS (privileged), GUILD_INVITES
    private const LIFETIME = 6 * 3600;
    private const ROLE_COLOR = 0x4FE073;

    private bool $stop = false;
    private float $started;
    private float $until = 0.0;
    private DcWs $ws;
    private array $s = ['token' => ''];
    private string $sSig = "\0";
    private bool $settingsChanged = false;
    // gateway session
    private ?int $seq = null;
    private string $sessionId = '';
    private string $resumeUrl = '';
    private float $hbEvery = 41.25;
    private float $nextHb = 0.0;
    private bool $acked = true;
    private bool $ready = false;
    // what the bot knows
    private string $appId = '';
    private string $botName = '';
    /** @var array<string,string> guild id => name */
    private array $guilds = [];
    private string $guild = '';
    private array $server = [];   // our guild: name, channels, system channel, role id ...
    private string $roleId = '';
    /** @var array<string,int> invite code => uses (our guild) */
    private array $inv = [];
    private bool $invOk = true;
    private string $error = '';
    private string $state = 'starting';
    private float $nextPoll = 0.0;
    private float $nextSync = 0.0;
    private float $nextStatus = 0.0;
    private string $badToken = '';
    private int $fails = 0;

    public function __construct(array $argv)
    {
        $this->started = microtime(true);
        $this->ws = new DcWs();
        foreach ($argv as $a) {
            if (preg_match('/^--seconds=(\d+)$/', $a, $m)) {
                $this->until = $this->started + (int)$m[1];
            }
        }
    }

    public function run(): int
    {
        if (function_exists('pcntl_async_signals')) {
            pcntl_async_signals(true);
            $h = function (): void {
                $this->stop = true;
            };
            pcntl_signal(SIGTERM, $h);
            pcntl_signal(SIGINT, $h);
        }
        $this->say('started (pid ' . getmypid() . ')');
        while (!$this->stop && !$this->timeUp()) {
            $this->loadSettings();
            $tok = (string)$this->s['token'];
            if ($tok === '' || $tok === $this->badToken) {
                $this->setState($tok === '' ? 'no_token' : 'token_wrong', $tok === '' ? '' : 'Discord refused the token - paste a new one.');
                $this->status(true);
                $this->nap(5);
                continue;
            }
            try {
                $this->session();
                $this->fails = 0;
                $this->nap(2);   // closed by Discord / settings changed: a short breath, then again (resume when it can)
            } catch (Throwable $e) {
                $this->fails++;
                $this->ws->close(1011);
                $this->ready = false;
                $this->setState('reconnecting', $this->clean($e->getMessage()));
                $this->say('gateway: ' . $this->clean($e->getMessage()));
                $this->status(true);
                $this->nap(min(60, 2 ** min(6, $this->fails)));
            }
        }
        $this->ws->close(1000);
        $this->setState('stopped', '');
        $this->status(true);
        $this->say('stopped');
        return 0;
    }

    private function timeUp(): bool
    {
        $now = microtime(true);
        return ($this->until > 0 && $now >= $this->until) || $now - $this->started >= self::LIFETIME;
    }

    /* ------------------------------------------------------------------ gateway */

    private function session(): void
    {
        $resume = $this->sessionId !== '' && $this->seq !== null && $this->resumeUrl !== '';
        $this->ws->open($resume ? rtrim($this->resumeUrl, '/') . '/?v=10&encoding=json' : self::GATEWAY);
        $hello = $this->ws->read(20);
        $h = $hello !== null && $hello[0] === 1 ? json_decode($hello[1], true) : null;
        if (!is_array($h) || (int)($h['op'] ?? -1) !== 10) {
            throw new RuntimeException('no hello from the gateway');
        }
        $this->hbEvery = max(5.0, (float)($h['d']['heartbeat_interval'] ?? 41250) / 1000);
        $this->nextHb = microtime(true) + $this->hbEvery * (mt_rand(1, 1000) / 1000);
        $this->acked = true;
        if ($resume) {
            $this->op(6, ['token' => $this->s['token'], 'session_id' => $this->sessionId, 'seq' => $this->seq]);
        } else {
            $this->identify();
        }
        $this->setState('connecting', '');
        while (!$this->stop && !$this->timeUp()) {
            $now = microtime(true);
            $m = $this->ws->read(max(0.05, min($this->nextHb, $this->nextPoll ?: $now + 2) - $now));
            if ($m !== null) {
                if ($m[0] === 8) {
                    $this->closed((int)$m[1]);
                    return;
                }
                $d = json_decode((string)$m[1], true);
                if (is_array($d)) {
                    $this->gateway($d);
                }
                if (!$this->ws->isOpen()) {
                    return;
                }
            }
            $now = microtime(true);
            if ($now >= $this->nextHb) {
                if (!$this->acked) {
                    throw new RuntimeException('no heartbeat answer');   // zombie connection: resume
                }
                $this->op(1, $this->seq);
                $this->acked = false;
                $this->nextHb = $now + $this->hbEvery;
            }
            if ($now >= $this->nextPoll) {
                $this->nextPoll = $now + 2;
                $this->loadSettings();
                if ($this->settingsChanged) {
                    $this->settingsChanged = false;
                    $this->say('settings changed - connecting again');
                    $this->sessionId = '';
                    $this->seq = null;
                    $this->ws->close(1000);
                    return;
                }
                if ($this->ready && $this->guild !== '') {
                    $this->poll();
                }
                $this->status(false);
            }
        }
        $this->ws->close(1000);
    }

    private function identify(): void
    {
        $this->op(2, ['token' => $this->s['token'], 'intents' => self::INTENTS,
            'properties' => ['os' => 'linux', 'browser' => 'uco', 'device' => 'uco']]);
    }

    private function op(int $op, mixed $d): void
    {
        $this->ws->send((string)json_encode(['op' => $op, 'd' => $d], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
    }

    private function closed(int $code): void
    {
        $this->ws->close(1000);
        $this->ready = false;
        $this->say('gateway closed ' . $code);
        if ($code === 4004) {
            $this->badToken = (string)$this->s['token'];
            $this->sessionId = '';
            $this->say('the token was refused - waiting for a new one');
        } elseif ($code === 4014 || $code === 4013) {
            $this->sessionId = '';
            $this->setState('intents', 'Turn ON "Server Members Intent" (Developer Portal -> your app -> Bot), then wait a minute.');
            $this->status(true);
            $this->nap(60);
        } elseif (in_array($code, [4007, 4009, 4010, 4011, 4012], true)) {
            $this->sessionId = '';
            $this->seq = null;
        }
    }

    private function gateway(array $p): void
    {
        $op = (int)($p['op'] ?? -1);
        if ($op === 11) {
            $this->acked = true;
            return;
        }
        if ($op === 1) {
            $this->op(1, $this->seq);
            return;
        }
        if ($op === 7) {   // Discord asks for a reconnect: resume
            $this->ws->close(4000);
            return;
        }
        if ($op === 9) {   // invalid session
            if (empty($p['d'])) {
                $this->sessionId = '';
                $this->seq = null;
            }
            $this->ws->close(4000);
            $this->nap(mt_rand(1, 5));
            return;
        }
        if ($op !== 0) {
            return;
        }
        if (isset($p['s'])) {
            $this->seq = (int)$p['s'];
        }
        $d = is_array($p['d'] ?? null) ? $p['d'] : [];
        try {
            switch ((string)($p['t'] ?? '')) {
                case 'READY':
                    $this->sessionId = (string)($d['session_id'] ?? '');
                    $this->resumeUrl = (string)($d['resume_gateway_url'] ?? '');
                    $this->appId = (string)($d['application']['id'] ?? '');
                    $this->botName = (string)($d['user']['username'] ?? '');
                    $this->guilds = [];
                    $this->guild = '';
                    $this->ready = true;
                    $this->badToken = '';
                    $this->setState(($d['guilds'] ?? []) === [] ? 'no_server' : 'ready', ($d['guilds'] ?? []) === [] ? 'The bot is not on a Discord server yet - use the "Add the bot" link.' : '');
                    $this->say('ready as ' . $this->botName . ', on ' . count((array)($d['guilds'] ?? [])) . ' server(s)');
                    break;
                case 'RESUMED':
                    $this->ready = true;
                    $this->setState($this->guild !== '' ? 'ready' : $this->state, '');
                    break;
                case 'GUILD_CREATE':
                    $this->guildCreate($d);
                    break;
                case 'GUILD_DELETE':
                    unset($this->guilds[(string)($d['id'] ?? '')]);
                    if ((string)($d['id'] ?? '') === $this->guild && empty($d['unavailable'])) {
                        $this->guild = '';
                        $this->setState('no_server', 'The bot was removed from the Discord server.');
                    }
                    break;
                case 'GUILD_MEMBER_ADD':
                    if ((string)($d['guild_id'] ?? '') === $this->guild && empty($d['user']['bot'])) {
                        $this->memberJoin((string)($d['user']['id'] ?? ''), $this->nameOf($d['user'] ?? []));
                    }
                    break;
                case 'GUILD_MEMBER_REMOVE':
                    if ((string)($d['guild_id'] ?? '') === $this->guild) {
                        $this->memberLeave((string)($d['user']['id'] ?? ''));
                    }
                    break;
                case 'GUILD_MEMBER_UPDATE':
                    if ((string)($d['guild_id'] ?? '') === $this->guild && $this->roleId !== '' && !in_array($this->roleId, (array)($d['roles'] ?? []), true)) {
                        // somebody took the role away by hand: a linked member gets it again with the next poll
                        Db::exec('UPDATE ucw_dc_link SET role = 0 WHERE discord_id = ? AND in_guild = 1 AND role = 1', [(string)($d['user']['id'] ?? '0')]);
                    }
                    break;
                case 'GUILD_ROLE_DELETE':
                    if ((string)($d['guild_id'] ?? '') === $this->guild && (string)($d['role_id'] ?? '') === $this->roleId) {
                        $this->roleId = '';
                        Db::exec('UPDATE ucw_dc_link SET role = 0 WHERE role = 1');
                    }
                    break;
                case 'INVITE_CREATE':
                    if ((string)($d['guild_id'] ?? '') === $this->guild) {
                        $this->inv[(string)($d['code'] ?? '')] = (int)($d['uses'] ?? 0);
                    }
                    break;
                case 'INVITE_DELETE':
                    if ((string)($d['guild_id'] ?? '') === $this->guild) {
                        $c = (string)($d['code'] ?? '');
                        unset($this->inv[$c]);
                        Db::exec('DELETE FROM ucw_dc_inv WHERE code = ?', [$c]);   // his next /invite makes a new one
                    }
                    break;
                case 'INTERACTION_CREATE':
                    $this->interaction($d);
                    break;
            }
        } catch (PDOException $e) {
            Db::reset();
            $this->say('database error: ' . $this->clean($e->getMessage()));
        } catch (Throwable $e) {
            $this->say('event ' . (string)($p['t'] ?? '') . ' failed: ' . $this->clean($e->getMessage()));
        }
    }

    /* ------------------------------------------------------------------ our server */

    private function guildCreate(array $d): void
    {
        $id = (string)($d['id'] ?? '');
        if ($id === '') {
            return;
        }
        $this->guilds[$id] = (string)($d['name'] ?? $id);
        $want = (string)$this->s['guild'];
        if (($want !== '' && $id !== $want) || ($want === '' && $this->guild !== '' && $this->guild !== $id)) {
            return;   // not ours (several servers: the Admin panel picks one)
        }
        $this->guild = $id;
        $this->error = '';   // "not on a server yet" (READY) is over; the checks below say what is still missing
        $ch = [];
        foreach ((array)($d['channels'] ?? []) as $c) {
            if ((int)($c['type'] ?? -1) === 0) {
                $ch[] = ['id' => (string)$c['id'], 'name' => (string)($c['name'] ?? ''), 'pos' => (int)($c['position'] ?? 0)];
            }
        }
        usort($ch, static fn(array $a, array $b): int => $a['pos'] <=> $b['pos']);
        $this->server = ['id' => $id, 'name' => (string)($d['name'] ?? ''), 'members' => (int)($d['member_count'] ?? 0),
            'channels' => array_map(static fn(array $c): array => ['id' => $c['id'], 'name' => $c['name']], $ch),
            'system' => (string)($d['system_channel_id'] ?? ''), 'rules' => (string)($d['rules_channel_id'] ?? ''),
            // the website's Discord card
            'icon' => preg_match('/^(a_)?[0-9a-f]{32}$/', (string)($d['icon'] ?? '')) ? 'https://cdn.discordapp.com/icons/' . $id . '/' . $d['icon'] . '.png?size=128' : '',
            'online' => 0, 'join' => ''];
        // the role: found by name, else made now (a new role sits under the bot's own role, so the bot may give it)
        $this->roleId = '';
        foreach ((array)($d['roles'] ?? []) as $r) {
            if (strcasecmp((string)($r['name'] ?? ''), (string)$this->s['role']) === 0) {
                $this->roleId = (string)$r['id'];
            }
        }
        $this->ensureRole();
        $this->commands();
        $this->loadInvites();
        try {
            $this->server['join'] = $this->joinLink();
        } catch (PDOException $e) {
            Db::reset();
            $this->say('database error: ' . $this->clean($e->getMessage()));
        }
        $this->nextSync = 0;   // the member list now (poll)
        $this->setState('ready', $this->error);
        $this->say('server "' . $this->server['name'] . '" (' . $this->server['members'] . ' members), role ' . ($this->roleId !== '' ? 'ok' : 'MISSING'));
        $this->status(true);
    }

    private function ensureRole(): void
    {
        if ($this->roleId !== '' || $this->guild === '') {
            return;
        }
        [$code, $j] = $this->api('POST', '/guilds/' . $this->guild . '/roles', ['name' => (string)$this->s['role'],
            'color' => self::ROLE_COLOR, 'hoist' => false, 'mentionable' => false, 'permissions' => '0']);
        if ($code === 200 && isset($j['id'])) {
            $this->roleId = (string)$j['id'];
            Db::exec('UPDATE ucw_dc_link SET role = 0 WHERE role = 1');
            $this->say('role "' . $this->s['role'] . '" made');
        } else {
            $this->error = 'The bot could not make the role "' . $this->s['role'] . '" (it needs Manage Roles).';
        }
    }

    private function commands(): void
    {
        $cmds = [
            ['name' => 'verify', 'description' => 'Link your Discord to the game: get a code, or enter the code from the game / website',
                'options' => [['type' => 3, 'name' => 'code', 'description' => 'The code from the game (!dcverify) or the website', 'required' => false]]],
            ['name' => 'invite', 'description' => 'Your own invite link (linked players only)'],
            ['name' => 'uco', 'description' => 'Your UCO link: game account, bonus, invites'],
        ];
        [$code] = $this->api('PUT', '/applications/' . $this->appId . '/guilds/' . $this->guild . '/commands', $cmds);
        if ($code !== 200) {
            $this->error = 'The slash commands could not be added (' . $code . ') - add the bot again with the link from the Admin panel.';
        }
    }

    private function loadInvites(): bool
    {
        [$code, $j] = $this->api('GET', '/guilds/' . $this->guild . '/invites');
        if ($code !== 200 || !is_array($j)) {
            $this->invOk = false;
            $this->error = 'The bot can not read the invites (it needs Manage Server) - invites are not counted.';
            return false;
        }
        $this->invOk = true;
        $this->inv = [];
        foreach ($j as $i) {
            $this->inv[(string)($i['code'] ?? '')] = (int)($i['uses'] ?? 0);
        }
        return true;
    }

    private function memberJoin(string $did, string $name): void
    {
        if (!preg_match('/^\d{6,20}$/', $did)) {
            return;
        }
        // which invite was used: the one whose uses went up (two joins at the same moment = nobody gets it)
        $before = $this->inv;
        $code = '';
        $inviter = 0;
        if ($this->invOk && $this->loadInvites()) {
            $up = [];
            foreach ($this->inv as $c => $n) {
                if ($n > ($before[$c] ?? 0)) {
                    $up[] = (string)$c;
                }
            }
            if (count($up) === 1) {
                $code = $up[0];
                $own = Db::one('SELECT i.account_id, l.discord_id FROM ucw_dc_inv i LEFT JOIN ucw_dc_link l ON l.account_id = i.account_id WHERE i.code = ?', [$code]);
                if ($own !== null && (string)($own['discord_id'] ?? '') !== $did) {
                    $inviter = (int)$own['account_id'];
                    Db::exec('UPDATE ucw_dc_inv SET uses = uses + 1 WHERE code = ?', [$code]);
                }
            }
        }
        $now = time();
        // the FIRST join decides the inviter; a member we knew before keeps his row (no inviter now)
        $new = Db::exec('INSERT IGNORE INTO ucw_dc_member (discord_id, first_join, inviter, code, joins, last_join) VALUES (?, ?, ?, ?, 1, ?)',
            [$did, $now, $inviter, $code, $now]) === 1;
        if (!$new) {
            Db::exec('UPDATE ucw_dc_member SET joins = joins + 1, last_join = ? WHERE discord_id = ?', [$now, $did]);
        }
        Dbg::log('in', 'dc_join', ['dc' => $did, 'new' => $new ? 1 : 0, 'inviter' => $new ? $inviter : 0, 'code' => $code]);
        $this->say('joined: ' . $this->clean($name) . ($new ? ($inviter > 0 ? ' (invite of #' . $inviter . ')' : '') : ' (was here before - no invite counts)'));
        $this->setInGuild($did, true);
    }

    private function memberLeave(string $did): void
    {
        if (preg_match('/^\d{6,20}$/', $did)) {
            $this->setInGuild($did, false);
        }
    }

    /** a linked member came / left: in_guild + the game's chat line (the loader turns his kill money bonus on / off with it) */
    private function setInGuild(string $did, bool $in): void
    {
        Db::tx(static function (PDO $pdo) use ($did, $in): void {
            $r = Db::q($pdo, 'SELECT account_id, in_guild FROM ucw_dc_link WHERE discord_id = ? FOR UPDATE', [$did])->fetch();
            if (!$r || (int)$r['in_guild'] === ($in ? 1 : 0)) {
                return;
            }
            Db::q($pdo, 'UPDATE ucw_dc_link SET in_guild = ?, role = 0, changed = ? WHERE account_id = ?', [$in ? 1 : 0, time(), (int)$r['account_id']]);
            $kx = rtrim(rtrim(number_format(DcLink::killX(), 2, '.', ''), '0'), '.');
            Sync::line($pdo, $in ? 'dcin' : 'dcout', (int)$r['account_id'], '', '', $in
                ? 'You are back on our Discord: kill money +x' . $kx . ' and the Discord case again.'
                : 'You left our Discord: no kill money +x' . $kx . ' and no Discord case until you come back.');
        });
    }

    /** every 2 s: game codes, roles; every 10 min the member list */
    private function poll(): void
    {
        try {
            foreach (Db::all('SELECT id, account_id, code, at FROM ucw_dc_typed WHERE done = 0 ORDER BY id LIMIT 20') as $t) {
                Db::exec('UPDATE ucw_dc_typed SET done = 1 WHERE id = ?', [(int)$t['id']]);
                if ((int)$t['at'] < time() - DcLink::CODE_TTL) {
                    continue;
                }
                try {
                    DcLink::linkByCode((int)$t['account_id'], (string)$t['code'], 'game');
                } catch (Refuse $r) {
                    Db::tx(static function (PDO $pdo) use ($t, $r): void {
                        Sync::line($pdo, 'dcrefused', (int)$t['account_id'], '', '', DcLink::gameText($r->why));
                    });
                } catch (PDOException $e) {
                    throw $e;
                } catch (Throwable $e) {
                    $this->say('game code failed: ' . $this->clean($e->getMessage()));
                }
            }
            if ($this->roleId === '') {
                $this->ensureRole();
            }
            if ($this->roleId !== '') {
                foreach (Db::all('SELECT account_id, discord_id FROM ucw_dc_link WHERE in_guild = 1 AND role = 0 LIMIT 10') as $l) {
                    [$code] = $this->api('PUT', '/guilds/' . $this->guild . '/members/' . $l['discord_id'] . '/roles/' . $this->roleId);
                    if ($code === 204) {
                        Db::exec('UPDATE ucw_dc_link SET role = 1 WHERE account_id = ? AND in_guild = 1', [(int)$l['account_id']]);
                    } elseif ($code === 404) {
                        $this->setInGuild((string)$l['discord_id'], false);   // not on the server any more
                    } else {
                        $this->error = 'The bot can not give the role "' . $this->s['role'] . '" (' . $code . ') - in Discord drag the bot\'s own role ABOVE it.';
                        break;
                    }
                }
            }
            if (microtime(true) >= $this->nextSync) {
                $this->nextSync = microtime(true) + 600;
                $this->syncMembers();
                Db::exec('DELETE FROM ucw_dc_typed WHERE done = 1 AND at < ?', [time() - 86400]);
            }
        } catch (PDOException $e) {
            Db::reset();
            $this->say('database error: ' . $this->clean($e->getMessage()));
        }
    }

    /** the whole member list: in_guild of every link, roles, and every member written down (first join = now if unknown) */
    private function syncMembers(): void
    {
        $here = [];
        $after = '0';
        for ($page = 0; $page < 100; $page++) {
            [$code, $j] = $this->api('GET', '/guilds/' . $this->guild . '/members?limit=1000&after=' . $after);
            if ($code !== 200 || !is_array($j)) {
                $this->error = 'The bot can not read the member list (' . $code . ') - turn ON "Server Members Intent".';
                return;
            }
            foreach ($j as $m) {
                $id = (string)($m['user']['id'] ?? '');
                if ($id !== '' && empty($m['user']['bot'])) {
                    $here[$id] = $this->roleId !== '' && in_array($this->roleId, (array)($m['roles'] ?? []), true);
                }
                $after = $id !== '' ? $id : $after;
            }
            if (count($j) < 1000) {
                break;
            }
        }
        $now = time();
        foreach (array_chunk(array_keys($here), 500) as $ids) {
            $ph = implode(',', array_fill(0, count($ids), '(?, ?, 0, \'\', 1, ?)'));
            $args = [];
            foreach ($ids as $id) {
                array_push($args, $id, $now, $now);
            }
            Db::exec("INSERT IGNORE INTO ucw_dc_member (discord_id, first_join, inviter, code, joins, last_join) VALUES $ph", $args);
        }
        foreach (Db::all('SELECT account_id, discord_id, in_guild, role FROM ucw_dc_link') as $l) {
            $did = (string)$l['discord_id'];
            $in = isset($here[$did]);
            if ($in !== ((int)$l['in_guild'] === 1)) {
                $this->setInGuild($did, $in);
            } elseif ($in && ($here[$did] ? 1 : 0) !== (int)$l['role']) {
                Db::exec('UPDATE ucw_dc_link SET role = ? WHERE account_id = ?', [$here[$did] ? 1 : 0, (int)$l['account_id']]);
            }
        }
        $this->server['members'] = count($here);
        // the website card shows Discord's own numbers (like its invite card: bots counted too)
        [$code, $g] = $this->api('GET', '/guilds/' . $this->guild . '?with_counts=true');
        if ($code === 200 && is_array($g)) {
            $this->server['members'] = (int)($g['approximate_member_count'] ?? $this->server['members']);
            $this->server['online'] = (int)($g['approximate_presence_count'] ?? 0);
        }
    }

    /* ------------------------------------------------------------------ slash commands */

    private function interaction(array $d): void
    {
        if ((int)($d['type'] ?? 0) !== 2) {
            return;
        }
        $id = (string)($d['id'] ?? '');
        $tok = (string)($d['token'] ?? '');
        $u = (array)($d['member']['user'] ?? $d['user'] ?? []);
        $did = (string)($u['id'] ?? '');
        $name = $this->nameOf($u);
        $cmd = (string)($d['data']['name'] ?? '');
        $opt = [];
        foreach ((array)($d['data']['options'] ?? []) as $o) {
            $opt[(string)($o['name'] ?? '')] = (string)($o['value'] ?? '');
        }
        if ((string)($d['guild_id'] ?? '') !== $this->guild || !preg_match('/^\d{6,20}$/', $did)) {
            $this->reply($id, $tok, 'Use this on our Discord server.');
            return;
        }
        Dbg::log('in', 'dc_cmd', ['dc' => $did, 'cmd' => $cmd]);
        try {
            match ($cmd) {
                'verify' => $this->cmdVerify($id, $tok, $did, $name, trim($opt['code'] ?? '')),
                'invite' => $this->cmdInvite($id, $tok, $did),
                'uco' => $this->cmdStatus($id, $tok, $did),
                default => $this->reply($id, $tok, 'Unknown command.'),
            };
        } catch (Refuse $r) {
            $this->reply($id, $tok, DcLink::text($r->why));
        } catch (PDOException $e) {
            Db::reset();
            $this->reply($id, $tok, 'The database did not answer - try again in a minute.');
            $this->say('database error: ' . $this->clean($e->getMessage()));
        } catch (Throwable $e) {
            $this->reply($id, $tok, 'That did not work - try again in a minute.');
            $this->say('/' . $cmd . ' failed: ' . $this->clean($e->getMessage()));
        }
    }

    private function cmdVerify(string $id, string $tok, string $did, string $name, string $code): void
    {
        $l = Db::one('SELECT account_id FROM ucw_dc_link WHERE discord_id = ?', [$did]);
        if ($l !== null) {
            $this->reply($id, $tok, 'You are already linked to **' . $this->md($this->gameName((int)$l['account_id'])) . '**. Your invite link: `/invite`');
            return;
        }
        $site = rtrim(Cfg::baseUrl(), '/');
        if ($code === '') {
            $c = DcLink::discordCode($did, $name);
            $this->reply($id, $tok, "Your code: **$c** (10 minutes)\n"
                . "- in the game on our server type `!dcverify $c` in the chat, or\n"
                . "- on the website $site open your profile menu -> Discord and enter it.\n"
                . 'Or the other way: type `!dcverify` in the game and then `/verify` with that code here.');
            return;
        }
        $r = DcLink::verifyFromDiscord($did, $name, $code);
        $this->reply($id, $tok, $this->linkedText($r));
        $this->nextPoll = 0;   // the role at once
    }

    private function linkedText(array $r): string
    {
        $kx = rtrim(rtrim(number_format(DcLink::killX(), 2, '.', ''), '0'), '.');
        return 'Linked to **' . $this->md($this->gameName((int)$r['acc'])) . '**!'
            . ($r['bonus'] > 0 ? ' +' . Money::show((float)$r['bonus']) . '.' : '')
            . "\nWhile you are on this Discord: kill money +x$kx always and +1 random case at night (matches that end 00:00 - 07:59)."
            . ((string)($r['note'] ?? '') !== '' ? "\n" . $r['note'] : '')
            . "\nInvite friends with `/invite`: +" . Money::show(DcLink::inviteBonus()) . ' when a friend links his game, +'
            . Money::show(DcLink::matchBonus()) . ' every match you play together.';
    }

    private function cmdInvite(string $id, string $tok, string $did): void
    {
        $l = Db::one('SELECT account_id FROM ucw_dc_link WHERE discord_id = ?', [$did]);
        if ($l === null) {
            $this->reply($id, $tok, 'Only linked players get an invite link - link your game first with `/verify`.');
            return;
        }
        $acc = (int)$l['account_id'];
        $have = Db::one('SELECT code FROM ucw_dc_inv WHERE account_id = ?', [$acc]);
        $code = $have !== null && isset($this->inv[(string)$have['code']]) ? (string)$have['code'] : '';
        if ($code === '') {
            $this->defer($id, $tok);
            $code = $this->makeInvite($acc);
            $text = $code === '' ? 'The invite link could not be made - an admin has to check the bot (Admin panel -> Discord).' : $this->inviteText($code);
            $this->api('PATCH', '/webhooks/' . $this->appId . '/' . $tok . '/messages/@original', ['content' => $text]);
            return;
        }
        $this->reply($id, $tok, $this->inviteText($code));
    }

    private function inviteText(string $code): string
    {
        return "Your invite link: https://discord.gg/$code\n"
            . 'A friend who joins with it for the first time and links his game: he gets ' . Money::show(DcLink::invitedBonus())
            . ', you get ' . Money::show(DcLink::inviteBonus()) . ' and ' . Money::show(DcLink::matchBonus()) . ' every match you play together. '
            . 'One invite per player (website or Discord) - players who were on this Discord before do not count.';
    }

    /** the website's "Join our Discord" link: one lasting invite of the bot that is NOBODY's (ucw_dc_inv account 0 - a
     *  join with it counts for nobody). unique: a reused "similar" invite could be a player's own link. */
    private function joinLink(): string
    {
        $have = Db::one('SELECT code FROM ucw_dc_inv WHERE account_id = 0');
        if ($have !== null && isset($this->inv[(string)$have['code']])) {
            return 'https://discord.gg/' . $have['code'];
        }
        $chs = array_values(array_unique(array_filter([(string)$this->s['channel'], (string)($this->server['system'] ?? ''),
            (string)($this->server['rules'] ?? ''), (string)($this->server['channels'][0]['id'] ?? '')])));
        foreach (array_slice($chs, 0, 4) as $ch) {
            [$code, $j] = $this->api('POST', '/channels/' . $ch . '/invites', ['max_age' => 0, 'max_uses' => 0, 'temporary' => false, 'unique' => true]);
            if ($code === 200 && isset($j['code'])) {
                $c = (string)$j['code'];
                $this->inv[$c] = 0;
                Db::exec('INSERT INTO ucw_dc_inv (account_id, code, uses, made) VALUES (0, ?, 0, ?) ON DUPLICATE KEY UPDATE code = VALUES(code), uses = 0, made = VALUES(made)',
                    [$c, time()]);
                return 'https://discord.gg/' . $c;
            }
        }
        return '';
    }

    private function makeInvite(int $acc): string
    {
        $chs = [];
        foreach ([(string)$this->s['channel'], (string)($this->server['system'] ?? ''), (string)($this->server['rules'] ?? '')] as $c) {
            if ($c !== '') {
                $chs[] = $c;
            }
        }
        foreach ((array)($this->server['channels'] ?? []) as $c) {
            $chs[] = (string)$c['id'];
        }
        foreach (array_slice(array_values(array_unique($chs)), 0, 6) as $ch) {
            [$code, $j] = $this->api('POST', '/channels/' . $ch . '/invites', ['max_age' => 0, 'max_uses' => 0, 'temporary' => false, 'unique' => true]);
            if ($code === 200 && isset($j['code'])) {
                $c = (string)$j['code'];
                $this->inv[$c] = 0;
                Db::exec('INSERT INTO ucw_dc_inv (account_id, code, uses, made) VALUES (?, ?, 0, ?) ON DUPLICATE KEY UPDATE code = VALUES(code), uses = 0, made = VALUES(made)',
                    [$acc, $c, time()]);
                return $c;
            }
        }
        $this->error = 'The bot can not make invite links (it needs Create Invite on a text channel).';
        return '';
    }

    private function cmdStatus(string $id, string $tok, string $did): void
    {
        $l = Db::one('SELECT account_id, in_guild FROM ucw_dc_link WHERE discord_id = ?', [$did]);
        if ($l === null) {
            $kx = rtrim(rtrim(number_format(DcLink::killX(), 2, '.', ''), '0'), '.');
            $this->reply($id, $tok, 'Not linked yet. `/verify` gives you a code for the game. Linked = kill money +x' . $kx
                . ' always and +1 random case at night (00:00 - 07:59) while you are here' . (DcLink::verifyBonus() > 0 ? ', ' . Money::show(DcLink::verifyBonus()) . ' once' : '')
                . '; ' . Money::show(DcLink::invitedBonus()) . ' once if a friend invited you with his link.');
            return;
        }
        $acc = (int)$l['account_id'];
        $n = (int)(Db::one('SELECT COUNT(*) AS n FROM ucw_dc_ref WHERE inviter = ?', [$acc])['n'] ?? 0);
        $e = (float)(Db::one("SELECT COALESCE(SUM(amount), 0) AS s FROM uc_log WHERE account_id = ? AND (reason LIKE 'discord_invite%' OR reason LIKE 'discord_match%')", [$acc])['s'] ?? 0);
        $kx = rtrim(rtrim(number_format(DcLink::killX(), 2, '.', ''), '0'), '.');
        $this->reply($id, $tok, 'Linked to **' . $this->md($this->gameName($acc)) . "**\nKill money +x$kx and the Discord case: ON\n"
            . 'Friends invited on Discord: ' . $n . ' (earned ' . Money::show($e) . ')');
    }

    private function reply(string $id, string $tok, string $text): void
    {
        $this->api('POST', '/interactions/' . $id . '/' . $tok . '/callback', ['type' => 4, 'data' => ['content' => mb_substr($text, 0, 1900), 'flags' => 64,
            'allowed_mentions' => ['parse' => []]]]);
    }

    private function defer(string $id, string $tok): void
    {
        $this->api('POST', '/interactions/' . $id . '/' . $tok . '/callback', ['type' => 5, 'data' => ['flags' => 64]]);
    }

    /* ------------------------------------------------------------------ small things */

    /** REST call; [http code, json|null]. 429 = waits retry_after (at most 5 s) once. The token is never logged. */
    private function api(string $method, string $path, ?array $body = null): array
    {
        for ($try = 0; $try < 2; $try++) {
            $ch = curl_init(self::API . $path);
            $h = ['Authorization: Bot ' . $this->s['token'], 'User-Agent: DiscordBot (https://discord.com/developers, 1.0)'];
            $opt = [CURLOPT_CUSTOMREQUEST => $method, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10, CURLOPT_CONNECTTIMEOUT => 5,
                CURLOPT_FOLLOWLOCATION => false, CURLOPT_PROTOCOLS => CURLPROTO_HTTPS, CURLOPT_SSL_VERIFYPEER => true];
            if ($body !== null) {
                $opt[CURLOPT_POSTFIELDS] = (string)json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
                $h[] = 'Content-Type: application/json';
            } elseif ($method === 'PUT' || $method === 'POST') {
                $opt[CURLOPT_POSTFIELDS] = '';
                $h[] = 'Content-Length: 0';
            }
            $opt[CURLOPT_HTTPHEADER] = $h;
            curl_setopt_array($ch, $opt);
            $raw = curl_exec($ch);
            $code = $raw === false ? 0 : (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
            unset($ch);
            $j = is_string($raw) && $raw !== '' ? json_decode($raw, true) : null;
            if ($code === 429 && $try === 0) {
                $wait = (float)($j['retry_after'] ?? 1);
                if ($wait <= 5) {
                    usleep((int)($wait * 1e6) + 100000);
                    continue;
                }
            }
            if ($code >= 400 || $code === 0) {
                Dbg::log('out', 'dc_api', ['m' => $method, 'path' => preg_replace('#/(interactions|webhooks)/.*$#', '/$1/...', $path), 'code' => $code,
                    'err' => Dbg::q(substr((string)($j['message'] ?? ''), 0, 80))]);
            }
            return [$code, $j];
        }
        return [429, null];
    }

    /** his name in the game / on the website */
    private function gameName(int $acc): string
    {
        return Sync::nameOf(Db::pdo(), $acc);
    }

    private function nameOf(array $u): string
    {
        $n = (string)($u['global_name'] ?? '');
        return mb_substr($n !== '' ? $n : (string)($u['username'] ?? ''), 0, 64);
    }

    /** a game name inside Discord markdown */
    private function md(string $s): string
    {
        return preg_replace('/([\\\\*_`~|>])/', '\\\\$1', $s) ?? $s;
    }

    private function loadSettings(): void
    {
        $f = DcBot::file();
        clearstatcache(true, $f);
        $st = @stat($f);
        $sig = $st === false ? '' : $st['mtime'] . ':' . $st['size'] . ':' . $st['ino'];
        if ($sig === $this->sSig) {
            return;
        }
        $first = $this->sSig === "\0";
        $old = $this->s;
        $this->sSig = $sig;
        $this->s = DcBot::settings();
        if (!$first && ($old['token'] !== $this->s['token'] || ($old['guild'] ?? '') !== $this->s['guild'] || ($old['role'] ?? '') !== $this->s['role'])) {
            $this->settingsChanged = true;
        }
    }

    private function setState(string $state, string $error): void
    {
        $this->state = $state;
        $this->error = $error;
    }

    /** var/discord_bot_status.json for the Admin panel (every 30 s, or now) */
    private function status(bool $now): void
    {
        if (!$now && microtime(true) < $this->nextStatus) {
            return;
        }
        $this->nextStatus = microtime(true) + 30;
        $g = [];
        foreach ($this->guilds as $id => $n) {
            $g[] = ['id' => (string)$id, 'name' => $n];
        }
        $out = ['at' => time(), 'state' => $this->state, 'error' => $this->error, 'bot' => $this->botName, 'app' => $this->appId,
            'guilds' => $g, 'server' => $this->guild === '' ? [] : $this->server + ['role' => $this->roleId !== '', 'invites' => $this->invOk]];
        $f = DcBot::statusFile();
        $tmp = $f . '.tmp';
        if (@file_put_contents($tmp, (string)json_encode($out, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)) !== false) {
            @chmod($tmp, 0640);
            @rename($tmp, $f);
        }
    }

    private function nap(float $secs): void
    {
        $end = microtime(true) + $secs;
        while (!$this->stop && microtime(true) < $end) {
            usleep(100000);
        }
    }

    private function clean(string $s): string
    {
        $t = (string)($this->s['token'] ?? '');
        if ($t !== '') {
            $s = str_replace($t, '[token]', $s);
        }
        return substr(preg_replace('/\s+/', ' ', $s) ?? '', 0, 300);
    }

    private function say(string $line): void
    {
        fwrite(STDOUT, date('Y-m-d H:i:s') . ' dcbot: ' . $line . "\n");
    }
}

exit((new DiscordBot($argv))->run());
