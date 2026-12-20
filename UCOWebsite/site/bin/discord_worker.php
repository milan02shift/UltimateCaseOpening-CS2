<?php
/**
 * UCO website - Discord card worker (author mln&Clody). Runs for ever as www-data under systemd
 * (ucoweb-discord.service, deploy/discord_install.sh): php /var/www/ucoweb/bin/discord_worker.php
 *
 *  - settings = var/discord.json (written by the Admin panel's Discord page, Discord::adminSave), read again when the
 *    file changes; no file = cards wait (nothing sent, nothing deleted)
 *  - var/discord_worker.alive touched every minute (the Admin page shows "the card sender runs")
 *  - ucw_discord rows in id order: kind off / no webhook for it / opening under uc_discord_open_min_price = deleted
 *    unsent; else POST (JSON) to the kind's webhook (uc_discord_webhook_<kind>, else uc_discord_webhook):
 *    2xx = deleted, 429 = waits Discord's retry_after (the card stays first), other 4xx = Discord refused it (deleted,
 *    logged), network / 5xx = again later (5 s, 10 s, 20 s, 40 s), given up after MAX_TRIES (logged)
 *  - a card older than CARD_MAX_AGE (30 min) is dropped unsent (old news - e.g. made before Discord was set up)
 *  - one post per uc_discord_interval seconds (0.5 - 10, default 1); at most MAX_WAITING cards wait (the oldest are
 *    dropped beyond that)
 *  - end-of-match drops: new ucw_announce rows kind "drop" (written by the loader) -> drop cards; last id in ucw_meta
 *    'discord_drop_last' (first start = MAX(id): old drops are never posted); an id that is missing below a newer one
 *    (a transaction not committed yet) is looked for again for HOLE_WAIT seconds, then given up
 *  - author pictures: ucw_players.avatar, else the public Steam profile XML (here only, never in a web request)
 *  - restarts itself (exit 0, systemd starts it again) every LIFETIME seconds and when app/data changes (item data)
 * Webhook URLs are secrets: never printed / logged. Options (tests): --once (stop when nothing waits or no database), --seconds=N.
 */
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit(1);
}
require __DIR__ . '/../app/bootstrap.php';

final class DiscordWorker
{
    private const MAX_WAITING = 60;
    private const MAX_TRIES = 5;
    private const HOLE_WAIT = 10;
    private const HOLES_MAX = 200;
    /** drop rows older than this when they are first seen (worker was down) are not posted any more */
    private const DROP_MAX_AGE = 600;
    /** a card older than this is old news: deleted unsent (Discord set up late, worker stopped for hours ...) */
    private const CARD_MAX_AGE = 1800;
    private const LIFETIME = 3600;
    private const META_KEY = 'discord_drop_last';

    private ?PDO $pdo = null;
    private bool $dbDown = false;
    private float $dbRetryAt = 0.0;
    private ?array $s = null;
    private string $sFile;
    private string $sSig = "\0";   // never a real signature: the first look always reads / reports
    private bool $sMissingSaid = false;
    private float $nextSend = 0.0;
    private float $nextDrops = 0.0;
    private float $nextTrim = 0.0;
    private float $nextAlive = 0.0;
    private float $nextDataCheck = 0.0;
    private int $dropLast = -1;
    /** @var array<int,int> missing announce id => first seen */
    private array $holes = [];
    /** @var array<int,array{0:string,1:int}> account => [avatar url, valid until] */
    private array $avatars = [];
    private array $dataSig = [];
    private bool $stop = false;
    private int $started;
    private array $n = ['sent' => 0, 'off' => 0, 'refused' => 0, 'gaveup' => 0, 'trimmed' => 0, 'drops' => 0, 'rate' => 0];
    /** @var resource|null */
    private $lock = null;

    public function __construct(private bool $once, private int $seconds)
    {
        $this->started = time();
        $this->sFile = Discord::settingsFile();
        $this->dataSig = $this->dataSig();
    }

    public function run(): int
    {
        $lf = VAR_DIR . '/discord_worker.lock';
        if (!is_dir(VAR_DIR)) {
            @mkdir(VAR_DIR, 0770, true);
        }
        $this->lock = @fopen($lf, 'c');
        if ($this->lock === false || !flock($this->lock, LOCK_EX | LOCK_NB)) {
            $this->say('another discord worker is running (lock ' . $lf . ') - exit');
            return 1;
        }
        if (function_exists('pcntl_async_signals')) {
            pcntl_async_signals(true);
            $h = function (): void {
                $this->stop = true;
            };
            pcntl_signal(SIGTERM, $h);
            pcntl_signal(SIGINT, $h);
        }
        $this->say('started (pid ' . getmypid() . ', settings ' . $this->sFile . ')');
        while (!$this->stop) {
            $now = microtime(true);
            if ($this->seconds > 0 && $now - $this->started >= $this->seconds) {
                break;
            }
            if (!$this->once && $now - $this->started >= self::LIFETIME) {
                $this->say('lifetime reached - restart');
                break;
            }
            if ($now >= $this->nextDataCheck) {
                $this->nextDataCheck = $now + 30;
                if ($this->dataSig() !== $this->dataSig) {
                    $this->say('item data changed - restart');
                    break;
                }
            }
            if ($now >= $this->nextAlive) {
                $this->nextAlive = $now + 60;
                @touch(VAR_DIR . '/discord_worker.alive');
            }
            $this->loadSettings();
            $pdo = $this->db();
            if ($pdo === null) {
                if ($this->once) {
                    break;   // test run: no database = nothing to do
                }
                $this->nap(1.0);
                continue;
            }
            $busy = false;
            try {
                if ($now >= $this->nextDrops) {
                    $this->nextDrops = $now + 2.0;
                    $this->drops($pdo);
                }
                if ($now >= $this->nextTrim) {
                    $this->nextTrim = $now + 10.0;
                    $this->trim($pdo);
                }
                if ($this->s !== null && microtime(true) >= $this->nextSend) {
                    $busy = $this->sendOne($pdo);
                }
                if ($this->once && !$busy && !$this->holes && $this->waiting($pdo) === 0) {
                    break;
                }
            } catch (PDOException $e) {
                $this->dbLost($e);
            }
            $this->nap($busy ? 0.05 : 0.25);
        }
        $this->say(sprintf('stopped: sent %d, off %d, refused %d, gave up %d, trimmed %d, drop cards %d, rate limited %d',
            $this->n['sent'], $this->n['off'], $this->n['refused'], $this->n['gaveup'], $this->n['trimmed'], $this->n['drops'], $this->n['rate']));
        return 0;
    }

    /* ------------------------------------------------------------------ settings + database */

    private function loadSettings(): void
    {
        clearstatcache(true, $this->sFile);
        $st = @stat($this->sFile);
        $sig = $st === false ? '' : $st['mtime'] . ':' . $st['size'] . ':' . $st['ino'];
        if ($sig === $this->sSig && ($this->s !== null || $sig === '')) {
            return;   // same file (a broken file is read again until it is good)
        }
        $this->sSig = $sig;
        $this->s = $sig === '' ? null : Discord::readSettings($this->sFile);
        Discord::useSettings($this->s);
        if ($this->s === null) {
            if (!$this->sMissingSaid) {
                $this->say('no readable settings file - cards wait');
                $this->sMissingSaid = true;
            }
            return;
        }
        $this->sMissingSaid = false;
        $on = [];
        foreach (Discord::KINDS as $k) {
            $on[] = $k . '=' . (Discord::kindOn($this->s, $k) ? 'on' : 'off');
        }
        $this->say('settings read: ' . implode(' ', $on) . ', interval ' . Discord::interval($this->s) . ' s');
    }

    private function db(): ?PDO
    {
        if ($this->pdo !== null) {
            return $this->pdo;
        }
        if (microtime(true) < $this->dbRetryAt) {
            return null;
        }
        $c = (array)Cfg::get('db', []);
        try {
            $pdo = new PDO(sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', (string)($c['host'] ?? '127.0.0.1'),
                (int)($c['port'] ?? 3306), (string)($c['name'] ?? 'uco')), (string)($c['user'] ?? ''), (string)($c['pass'] ?? ''), [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
                PDO::ATTR_TIMEOUT => 5,
            ]);
            $pdo->exec('SET NAMES utf8mb4');
            $pdo->exec('SET SESSION innodb_lock_wait_timeout = 5');
            $this->pdo = $pdo;
            if ($this->dbDown) {
                $this->say('database back');
            }
            $this->dbDown = false;
            return $pdo;
        } catch (PDOException $e) {
            $this->dbLost($e);
            return null;
        }
    }

    private function dbLost(Throwable $e): void
    {
        if ($this->pdo !== null && $this->pdo->inTransaction()) {
            try {
                $this->pdo->rollBack();
            } catch (Throwable) {
            }
        }
        $this->pdo = null;
        $this->dropLast = -1;   // read again from ucw_meta (a rolled back move must not be skipped)
        if (!$this->dbDown) {
            $this->say('database error, trying again every 5 s: ' . $this->clean($e->getMessage()));
        }
        $this->dbDown = true;
        $this->dbRetryAt = microtime(true) + 5.0;
    }

    private function waiting(PDO $pdo): int
    {
        return (int)$pdo->query('SELECT COUNT(*) FROM ucw_discord')->fetchColumn();
    }

    /** at most MAX_WAITING cards wait: the oldest beyond that are dropped */
    private function trim(PDO $pdo): void
    {
        $old = Db::q($pdo, 'DELETE FROM ucw_discord WHERE made < ?', [time() - self::CARD_MAX_AGE])->rowCount();
        if ($old > 0) {
            $this->n['trimmed'] += $old;
            $this->say($old . ' card(s) older than ' . (self::CARD_MAX_AGE / 60) . ' min dropped unsent');
        }
        $n = $this->waiting($pdo);
        if ($n <= self::MAX_WAITING) {
            return;
        }
        $keep = (int)$pdo->query(sprintf('SELECT id FROM ucw_discord ORDER BY id DESC LIMIT 1 OFFSET %d', self::MAX_WAITING - 1))->fetchColumn();
        $gone = Db::q($pdo, 'DELETE FROM ucw_discord WHERE id < ?', [$keep])->rowCount();
        $this->n['trimmed'] += $gone;
        $this->say('queue full (' . $n . ' waiting): the ' . $gone . ' oldest card(s) dropped');
    }

    /* ------------------------------------------------------------------ sending */

    /** one due card; false = nothing to do */
    private function sendOne(PDO $pdo): bool
    {
        $r = Db::q($pdo, 'SELECT id, kind, body, made, tries FROM ucw_discord WHERE next_at <= ? ORDER BY id LIMIT 1', [time()])->fetch();
        if (!$r) {
            return false;
        }
        $id = (int)$r['id'];
        $kind = (string)$r['kind'];
        $card = json_decode((string)$r['body'], true);
        if (!is_array($card) || (int)($card['v'] ?? 0) !== Discord::V || !in_array($kind, Discord::KINDS, true)) {
            $this->delete($pdo, $id);
            $this->n['refused']++;
            $this->say('card #' . $id . ' (' . $this->clean($kind) . ') is not readable - deleted');
            return true;
        }
        $s = (array)$this->s;
        if (!Discord::kindOn($s, $kind) || ($kind === 'open' && Discord::underMin($s, isset($card['value']) ? (float)$card['value'] : null))) {
            $this->delete($pdo, $id);   // that kind is off / has no webhook
            $this->n['off']++;
            return true;
        }
        $url = Discord::hook($s, $kind);
        if (!$this->urlOk($url)) {
            $this->delete($pdo, $id);
            $this->n['refused']++;
            $this->say('card #' . $id . ' (' . $kind . '): the webhook of this kind is not an https address - deleted');
            return true;
        }
        $acc = (int)($card['acc'] ?? 0);
        $msg = Discord::compose($card, $s, $acc > 0 ? $this->avatar($pdo, $acc) : '');
        [$code, $answer, $err] = $this->post($url, Discord::json($msg));
        $this->nextSend = microtime(true) + Discord::interval($s);
        if ($code >= 200 && $code < 300) {
            $this->delete($pdo, $id);
            $this->n['sent']++;
            Dbg::logV('fx', 'discord_sent', ['id' => $id, 'kind' => $kind, 'http' => $code]);
            return true;
        }
        if ($code === 429) {
            // rate limited: wait what Discord says ("retry_after" seconds), the card stays first
            $j = json_decode($answer, true);
            $wait = is_array($j) && isset($j['retry_after']) && is_numeric($j['retry_after']) ? (float)$j['retry_after'] + 0.25 : 2.0;
            if ($wait < 0.5 || $wait > 120.0) {
                $wait = 2.0;
            }
            $this->nextSend = microtime(true) + $wait;
            $this->n['rate']++;
            $this->say(sprintf('rate limited by Discord - waiting %.2f s', $wait));
            return true;
        }
        if ($code >= 400 && $code < 500) {
            // Discord refused this card (bad webhook / bad card): never sent again
            $this->delete($pdo, $id);
            $this->n['refused']++;
            $this->say('Discord refused card #' . $id . ' (' . $kind . ', HTTP ' . $code . '): ' . $this->clean(substr($answer, 0, 300)));
            Logs::write('discord', 'REFUSED | #' . $id . ' ' . $kind . ' | HTTP ' . $code . ' | ' . $this->clean(substr($answer, 0, 300)));
            return true;
        }
        $tries = (int)$r['tries'] + 1;
        $why = $code > 0 ? 'HTTP ' . $code : $this->clean($err);
        if ($tries >= self::MAX_TRIES) {
            $this->delete($pdo, $id);
            $this->n['gaveup']++;
            $this->say('card #' . $id . ' (' . $kind . ') failed ' . $tries . ' times (' . $why . ') - given up');
            Logs::write('discord', 'GAVE UP | #' . $id . ' ' . $kind . ' | ' . $tries . ' tries | ' . $why);
            return true;
        }
        $wait = 5 * (2 ** ($tries - 1));
        Db::q($pdo, 'UPDATE ucw_discord SET tries = ?, next_at = ? WHERE id = ?', [$tries, time() + $wait, $id]);
        $this->say('card #' . $id . ' (' . $kind . ') not sent (' . $why . ') - again in ' . $wait . ' s');
        return true;
    }

    private function delete(PDO $pdo, int $id): void
    {
        Db::q($pdo, 'DELETE FROM ucw_discord WHERE id = ?', [$id]);
    }

    /** https only (plain http only to this machine: tests with a local fake webhook) */
    private function urlOk(string $url): bool
    {
        $p = parse_url($url);
        if (!is_array($p) || empty($p['host'])) {
            return false;
        }
        $scheme = strtolower((string)($p['scheme'] ?? ''));
        return $scheme === 'https' || ($scheme === 'http' && in_array(strtolower((string)$p['host']), ['127.0.0.1', 'localhost'], true));
    }

    /** POST JSON: [http status (0 = no answer), answer body, error text] */
    private function post(string $url, string $json): array
    {
        if (function_exists('curl_init')) {
            $ch = curl_init($url);
            curl_setopt_array($ch, [
                CURLOPT_POST => true,
                CURLOPT_POSTFIELDS => $json,
                CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_FOLLOWLOCATION => false,
                CURLOPT_TIMEOUT => 15,
                CURLOPT_CONNECTTIMEOUT => 5,
                CURLOPT_USERAGENT => 'ucoweb-discord/' . UCOW_VERSION,
                CURLOPT_PROTOCOLS => CURLPROTO_HTTPS | CURLPROTO_HTTP,
                CURLOPT_SSL_VERIFYPEER => true,
            ]);
            $body = curl_exec($ch);
            $code = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
            $err = $body === false ? curl_error($ch) : '';
            unset($ch);
            return [$body === false ? 0 : $code, $body === false ? '' : (string)$body, $err];
        }
        $ctx = stream_context_create(['http' => ['method' => 'POST', 'content' => $json, 'timeout' => 15, 'ignore_errors' => true,
            'follow_location' => 0, 'header' => "Content-Type: application/json\r\nUser-Agent: ucoweb-discord/" . UCOW_VERSION . "\r\n"]]);
        $body = @file_get_contents($url, false, $ctx);
        $code = 0;
        foreach ($http_response_header ?? [] as $h) {
            if (preg_match('#^HTTP/\S+\s+(\d{3})#', $h, $m)) {
                $code = (int)$m[1];
            }
        }
        return [$code, $body === false ? '' : $body, $body === false ? 'no answer' : ''];
    }

    /** the player's Steam picture: site sign-in (ucw_players), else his public profile XML; '' = none */
    private function avatar(PDO $pdo, int $acc): string
    {
        $c = $this->avatars[$acc] ?? null;
        if ($c !== null && $c[1] > time()) {
            return $c[0];
        }
        if (count($this->avatars) > 5000) {
            $this->avatars = [];
        }
        $a = (string)(Db::q($pdo, 'SELECT avatar FROM ucw_players WHERE account_id = ?', [$acc])->fetch()['avatar'] ?? '');
        if (str_starts_with($a, 'https://')) {
            $this->avatars[$acc] = [$a, time() + 600];
            return $a;
        }
        $p = Steam::profile(Steam::id64($acc));
        $a = (string)($p['avatar'] ?? '');
        // no answer (Steam down) = asked again in 2 min; an answer without a picture (private) = 1 h
        $this->avatars[$acc] = [$a, time() + ($p === null ? 120 : 3600)];
        return $a;
    }

    /* ------------------------------------------------------------------ end-of-match drops (ucw_announce) */

    private function drops(PDO $pdo): void
    {
        if ($this->dropLast < 0) {
            $v = Db::q($pdo, 'SELECT v FROM ucw_meta WHERE k = ?', [self::META_KEY])->fetch();
            if ($v === false) {
                $max = (int)$pdo->query('SELECT COALESCE(MAX(id), 0) FROM ucw_announce')->fetchColumn();
                try {
                    Db::q($pdo, 'INSERT INTO ucw_meta (k, v) VALUES (?, ?)', [self::META_KEY, (string)$max]);
                    $this->say('drops: first start, old drops skipped (last id ' . $max . ')');
                } catch (PDOException $e) {
                    if ((int)($e->errorInfo[1] ?? 0) !== 1062) {
                        throw $e;
                    }
                }
                $v = Db::q($pdo, 'SELECT v FROM ucw_meta WHERE k = ?', [self::META_KEY])->fetch();
            }
            $this->dropLast = (int)($v['v'] ?? 0);
            $this->holes = [];
        }
        $cols = 'id, stamp, server, account_id, kind, player, type, item_key, wear, stattrak, value, source, uid';
        $rows = Db::q($pdo, 'SELECT ' . $cols . ' FROM ucw_announce WHERE id > ? ORDER BY id LIMIT 100', [$this->dropLast])->fetchAll();
        $late = [];
        if ($this->holes) {
            $ids = array_keys($this->holes);
            $late = Db::q($pdo, 'SELECT ' . $cols . ' FROM ucw_announce WHERE id IN (' . implode(',', array_fill(0, count($ids), '?')) . ')',
                $ids)->fetchAll();
        }
        $now = time();
        if ($rows || $late) {
            $pdo->beginTransaction();
            try {
                foreach ($late as $a) {
                    unset($this->holes[(int)$a['id']]);
                    $this->dropRow($pdo, $a, $now);
                }
                $last = $this->dropLast;
                foreach ($rows as $a) {
                    $id = (int)$a['id'];
                    for ($m = $last + 1; $m < $id && count($this->holes) < self::HOLES_MAX; $m++) {
                        $this->holes[$m] ??= $now;   // not committed yet? looked for again for HOLE_WAIT s
                    }
                    $this->dropRow($pdo, $a, $now);
                    $last = $id;
                }
                if ($last !== $this->dropLast) {
                    Db::q($pdo, 'UPDATE ucw_meta SET v = ? WHERE k = ?', [(string)$last, self::META_KEY]);
                }
                $pdo->commit();
                $this->dropLast = $last;
            } catch (Throwable $e) {
                if ($pdo->inTransaction()) {
                    $pdo->rollBack();
                }
                throw $e;
            }
        }
        foreach ($this->holes as $id => $t) {
            if ($now - $t >= self::HOLE_WAIT) {
                unset($this->holes[$id]);
            }
        }
    }

    private function dropRow(PDO $pdo, array $a, int $now): void
    {
        if ((string)$a['kind'] !== 'drop') {
            return;
        }
        if ((int)$a['stamp'] < $now - self::DROP_MAX_AGE) {
            Dbg::log('dec', 'discord_drop', ['id' => (int)$a['id'], 'why' => 'old']);
            return;
        }
        if (Discord::drop($pdo, $a)) {
            $this->n['drops']++;
        }
    }

    /* ------------------------------------------------------------------ small things */

    /** mtimes of the item data files (rebuilt by ucoweb-data.service) */
    private function dataSig(): array
    {
        $out = [];
        foreach (['items', 'prices', 'cases', 'pools', 'weapons', 'paints', 'netpics'] as $f) {
            $p = APP_DIR . '/data/' . $f . '.php';
            clearstatcache(true, $p);
            $out[$f] = @filemtime($p) ?: 0;
        }
        return $out;
    }

    private function nap(float $secs): void
    {
        $end = microtime(true) + $secs;
        while (!$this->stop && microtime(true) < $end) {
            usleep(50000);
        }
    }

    /** never a URL (webhook tokens) in a log line, one line only */
    private function clean(string $s): string
    {
        $s = preg_replace('#[a-z][a-z0-9+.\-]*://\S+#i', '<url>', $s) ?? '';
        $s = preg_replace('#/api/webhooks/\S+#i', '<url>', $s) ?? '';
        return trim(preg_replace('/[\x00-\x1f\x7f]+/', ' ', $s) ?? '');
    }

    private function say(string $line): void
    {
        fwrite(STDOUT, date('Y-m-d H:i:s') . ' discord: ' . $line . "\n");
    }
}

$opt = getopt('', ['once', 'seconds:']);
exit((new DiscordWorker(isset($opt['once']), (int)($opt['seconds'] ?? 0)))->run());
