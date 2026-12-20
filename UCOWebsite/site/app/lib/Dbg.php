<?php
declare(strict_types=1);

/**
 * Debug log.
 *
 * Config 'debug' 0 = off (default, no file I/O), 1 = on, 2 = verbose. 'debug_maxmb' per day.
 * Folder var/logs/ucow_debug/ (outside the web root), file ucow_YYYYMMDD.log, 14 days kept.
 * Line: <seq> <unix.mmm> <rid> <cat> <ev> k=v k=v ...
 *   seq  = line number inside the request (starts at 1 = new request), rid = request id (8 hex)
 *   cat  = in | dec | st | fx | async | snap | ctx | !WARN | !ERR | !ASSERT | !SLOW | !ABORT | !CAP | !ASYNCFAIL
 * Header line '# DBG fmt=1 ...' when a day file is created. Lines are kept in memory and written once at the end
 * of the request (one locked append) - a fatal error is still written by the shutdown handler (!ABORT).
 * Never logged: IPs, passwords, keys, session ids, cookies, OpenID signatures, free text typed by players.
 */
final class Dbg
{
    public const FMT = 1;
    private const PREFIX = 'ucow';
    private const KEEP_DAYS = 14;
    private const SLOW_MS = 500;

    private static int $level = 0;
    private static int $maxBytes = 0;
    private static string $dir = '';
    private static string $rid = '';
    private static int $seq = 0;
    private static array $lines = [];
    private static float $t0 = 0.0;
    private static array $async = [];
    private static int $asyncId = 0;

    public static function init(int $level, int $maxMb, string $dir): void
    {
        self::$level = max(0, min(2, $level));
        self::$t0 = microtime(true);
        if (self::$level === 0) {
            return;
        }
        self::$maxBytes = max(1, $maxMb) * 1048576;
        self::$dir = $dir;
        self::$rid = bin2hex(random_bytes(4));
        register_shutdown_function([self::class, 'shutdown']);
    }

    public static function on(): bool
    {
        return self::$level > 0;
    }

    public static function v(): bool
    {
        return self::$level > 1;
    }

    /** Quote a string value (no spaces in values). */
    public static function q(string $s): string
    {
        $s = preg_replace('/[\x00-\x1f"\\\\]/', '_', $s) ?? '';
        if (strlen($s) > 80) {
            $s = substr($s, 0, 80) . '~';
        }
        return '"' . $s . '"';
    }

    private static function kv(array $kv): string
    {
        $out = '';
        foreach ($kv as $k => $v) {
            if (is_bool($v)) {
                $v = $v ? '1' : '0';
            } elseif ($v === null) {
                $v = '-';
            } elseif (is_float($v)) {
                $v = rtrim(rtrim(sprintf('%.3f', $v), '0'), '.');
            } else {
                $v = (string)$v;
                $quoted = strlen($v) >= 2 && $v[0] === '"' && $v[-1] === '"' && strpbrk(substr($v, 1, -1), "\"\r\n") === false;
                if (!$quoted && ($v === '' || preg_match('/[\s"=]/', $v))) {
                    $v = self::q($v);
                }
            }
            $out .= ' ' . $k . '=' . $v;
        }
        return $out;
    }

    public static function log(string $cat, string $ev, array $kv = []): void
    {
        if (self::$level === 0) {
            return;
        }
        self::$seq++;
        self::$lines[] = sprintf('%d %.3f %s %s %s%s', self::$seq, microtime(true), self::$rid, $cat, $ev, self::kv($kv));
    }

    /** Level 2 only. */
    public static function logV(string $cat, string $ev, array $kv = []): void
    {
        if (self::$level > 1) {
            self::log($cat, $ev, $kv);
        }
    }

    public static function warn(string $ev, array $kv = []): void
    {
        self::log('!WARN', $ev, $kv);
    }

    public static function err(string $ev, array $kv = []): void
    {
        self::log('!ERR', $ev, $kv);
    }

    public static function assert(bool $cond, string $ev, array $kv = []): bool
    {
        if (!$cond) {
            self::log('!ASSERT', $ev, $kv);
        }
        return $cond;
    }

    public static function asyncBegin(string $name, array $kv = []): int
    {
        if (self::$level === 0) {
            return 0;
        }
        $id = ++self::$asyncId;
        self::$async[$id] = [$name, microtime(true)];
        self::log('async', 'begin', ['name' => $name, 'id' => $id] + $kv);
        return $id;
    }

    public static function asyncEnd(int $id, bool $ok, array $kv = []): void
    {
        if (self::$level === 0 || !isset(self::$async[$id])) {
            return;
        }
        [$name, $t] = self::$async[$id];
        unset(self::$async[$id]);
        $kv = ['name' => $name, 'id' => $id, 'ok' => $ok, 'ms' => round((microtime(true) - $t) * 1000, 1)] + $kv;
        self::log($ok ? 'async' : '!ASYNCFAIL', 'end', $kv);
    }

    public static function shutdown(): void
    {
        if (self::$level === 0) {
            return;
        }
        $e = error_get_last();
        if ($e !== null && in_array($e['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR, E_USER_ERROR], true)) {
            self::log('!ABORT', 'fatal', ['type' => $e['type'], 'file' => basename((string)$e['file']), 'line' => $e['line'],
                'msg' => self::q((string)$e['message'])]);
        }
        foreach (self::$async as $id => [$name]) {
            self::log('!ASYNCFAIL', 'never_ended', ['name' => $name, 'id' => $id]);
        }
        $ms = round((microtime(true) - self::$t0) * 1000, 1);
        self::log($ms > self::SLOW_MS ? '!SLOW' : 'ctx', 'req_end', ['ms' => $ms, 'code' => http_response_code(),
            'mem_kb' => (int)(memory_get_peak_usage() / 1024)]);
        self::flush();
    }

    private static function flush(): void
    {
        if (!self::$lines) {
            return;
        }
        if (!is_dir(self::$dir) && !@mkdir(self::$dir, 0770, true) && !is_dir(self::$dir)) {
            return;
        }
        $file = self::$dir . '/' . self::PREFIX . '_' . date('Ymd') . '.log';
        $new = !is_file($file);
        $size = $new ? 0 : (int)@filesize($file);
        $out = '';
        if ($new) {
            $out .= sprintf("# DBG fmt=%d plugin=%s pver=%s php=%s os=%s sapi=%s unix=%d level=%d\n", self::FMT, self::PREFIX,
                UCOW_VERSION, PHP_VERSION, PHP_OS_FAMILY, PHP_SAPI, time(), self::$level);
            self::prune();
        }
        $capped = $size >= self::$maxBytes;
        foreach (self::$lines as $l) {
            if ($capped) {
                $parts = explode(' ', $l, 5);
                if (!isset($parts[3]) || $parts[3][0] !== '!') {
                    continue;
                }
            }
            $out .= $l . "\n";
        }
        if (!$capped && $size + strlen($out) >= self::$maxBytes) {
            $out .= sprintf("0 %.3f %s !CAP day_limit mb=%d\n", microtime(true), self::$rid, (int)(self::$maxBytes / 1048576));
        }
        if ($out !== '') {
            @file_put_contents($file, $out, FILE_APPEND | LOCK_EX);
        }
        self::$lines = [];
    }

    private static function prune(): void
    {
        $limit = time() - self::KEEP_DAYS * 86400;
        foreach (glob(self::$dir . '/' . self::PREFIX . '_*.log') ?: [] as $f) {
            if (@filemtime($f) < $limit) {
                @unlink($f);
            }
        }
    }
}
