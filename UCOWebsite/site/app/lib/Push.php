<?php
declare(strict_types=1);

/**
 * Live page updates. tools/push_server.py keeps one WebSocket per open page (nginx /ws -> 127.0.0.1:8095, service
 * ucoweb-push). After a change the site sends ONE UDP datagram "<topic> <acc>,<acc>" to 127.0.0.1:<udp_port>; the pages
 * of those players fetch their state once. No data goes through the socket. The page gets a token
 * "<acc>.<expires>.<HMAC-SHA256(secret, acc.expires), 32 hex>"; secret = var/push_secret (deploy/push_install.sh). No
 * secret = no token = the page only polls (slowly).
 *
 * config.php 'push' => ['url' => '' (= wss://<this host>/ws), 'udp_port' => 8096, 'secret_file' => var/push_secret]
 */
final class Push
{
    private const TTL = 86400;
    private static ?string $secret = null;

    private static function cfg(): array
    {
        return (array)Cfg::get('push', []) + ['url' => '', 'udp_port' => 8096, 'secret_file' => VAR_DIR . '/push_secret'];
    }

    private static function secret(): string
    {
        if (self::$secret === null) {
            self::$secret = trim((string)@file_get_contents((string)self::cfg()['secret_file']));
        }
        return self::$secret;
    }

    /** page data: ['url' => '' or the socket address, 'token' => ...]; null = no push server set up */
    public static function client(?int $acc): ?array
    {
        if ($acc === null || $acc <= 0 || strlen(self::secret()) < 32) {
            return null;
        }
        $msg = $acc . '.' . (time() + self::TTL);
        return ['url' => (string)self::cfg()['url'], 'token' => $msg . '.' . substr(hash_hmac('sha256', $msg, self::secret()), 0, 32)];
    }

    /** CSP connect-src for the socket: origin of the configured url, else ws(s)://<base_url host[:port]> */
    public static function cspSource(): string
    {
        $u = (string)self::cfg()['url'];
        $p = parse_url($u !== '' ? $u : (string)Cfg::get('base_url', ''));
        if (!is_array($p) || !isset($p['scheme'], $p['host'])) {
            return '';
        }
        $scheme = $u !== '' ? $p['scheme'] : ($p['scheme'] === 'https' ? 'wss' : 'ws');
        $src = $scheme . '://' . $p['host'] . (isset($p['port']) ? ':' . (int)$p['port'] : '');
        return preg_match('~^wss?://[A-Za-z0-9.\-]+(:\d+)?$~', $src) ? $src : '';
    }

    /** "<topic> acc,acc" to the push server; never fails a request (server down = the pages poll) */
    public static function send(string $topic, array $accs): void
    {
        $ids = [];
        foreach ($accs as $a) {
            if ((int)$a > 0) {
                $ids[(int)$a] = true;
            }
        }
        if ($ids === [] || strlen(self::secret()) < 32) {
            return;
        }
        $s = @stream_socket_client('udp://127.0.0.1:' . (int)self::cfg()['udp_port'], $errno, $errstr, 0.2);
        if ($s === false) {
            return;
        }
        @fwrite($s, $topic . ' ' . implode(',', array_keys($ids)));
        fclose($s);
        Dbg::log('fx', 'push', ['topic' => $topic, 'n' => count($ids)]);
    }
}
