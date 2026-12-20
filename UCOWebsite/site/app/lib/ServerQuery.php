<?php
declare(strict_types=1);

/** A2S_INFO of the game server, cached in var/cache/a2s.json (20 s) so page views never hammer the server. */
final class ServerQuery
{
    private const TTL = 20;

    public static function info(): array
    {
        $cfg = (array)Cfg::get('server', []);
        $host = (string)($cfg['host'] ?? '');
        $port = (int)($cfg['port'] ?? 27015);
        $base = ['online' => false, 'name' => (string)($cfg['name'] ?? 'Game server'), 'map' => '', 'players' => 0,
            'max' => 0, 'bots' => 0, 'address' => $host !== '' ? $host . ':' . $port : '', 'checked' => time()];
        if ($host === '') {
            return $base;
        }
        $dir = VAR_DIR . '/cache';
        if (!is_dir($dir)) {
            @mkdir($dir, 0770, true);
        }
        $file = $dir . '/a2s.json';
        $c = @json_decode((string)@file_get_contents($file), true);
        if (is_array($c) && ($c['checked'] ?? 0) > time() - self::TTL) {
            return $c;
        }
        $lock = @fopen($file . '.lock', 'c');
        if ($lock && !flock($lock, LOCK_EX | LOCK_NB)) {
            // somebody else is asking right now - old answer is good enough
            fclose($lock);
            return is_array($c) ? $c : $base;
        }
        $info = self::query($host, $port);
        // a game server bound to its public IP may answer A2S only there (127.0.0.1 times out) -> try "public" too
        $pub = (string)($cfg['public'] ?? '');
        if ($info === null && $pub !== '' && $pub !== $host . ':' . $port) {
            [$ph, $pp] = array_pad(explode(':', $pub, 2), 2, '27015');
            $info = self::query($ph, (int)$pp);
        }
        $info ??= [];
        $out = array_merge($base, $info, ['online' => $info !== [], 'checked' => time()]);
        @file_put_contents($file . '.tmp', json_encode($out));
        @rename($file . '.tmp', $file);
        if ($lock) {
            flock($lock, LOCK_UN);
            fclose($lock);
        }
        return $out;
    }

    private static function query(string $host, int $port): ?array
    {
        $a = Dbg::asyncBegin('a2s_info');
        $sock = @stream_socket_client('udp://' . $host . ':' . $port, $errno, $errstr, 1);
        if (!$sock) {
            Dbg::asyncEnd($a, false, ['why' => 'socket']);
            return null;
        }
        stream_set_timeout($sock, 1);
        $req = "\xFF\xFF\xFF\xFFTSource Engine Query\x00";
        fwrite($sock, $req);
        $data = fread($sock, 1400);
        if (is_string($data) && strlen($data) >= 9 && $data[4] === 'A') {
            // newer engines answer with a challenge first
            fwrite($sock, $req . substr($data, 5, 4));
            $data = fread($sock, 1400);
        }
        fclose($sock);
        if (!is_string($data) || strlen($data) < 6 || substr($data, 0, 5) !== "\xFF\xFF\xFF\xFFI") {
            Dbg::asyncEnd($a, false, ['why' => 'no_answer']);
            return null;
        }
        $p = 6;
        $str = static function () use ($data, &$p): string {
            $e = strpos($data, "\x00", $p);
            if ($e === false) {
                $e = strlen($data);
            }
            $s = substr($data, $p, $e - $p);
            $p = $e + 1;
            return $s;
        };
        $name = $str();
        $map = $str();
        $str(); // folder
        $str(); // game
        $p += 2; // app id
        $players = ord($data[$p] ?? "\0");
        $max = ord($data[$p + 1] ?? "\0");
        $bots = ord($data[$p + 2] ?? "\0");
        Dbg::asyncEnd($a, true, ['players' => $players, 'max' => $max]);
        return [
            'name' => mb_substr(mb_convert_encoding($name, 'UTF-8', 'UTF-8'), 0, 64),
            'map' => preg_replace('/[^A-Za-z0-9_\-\/]/', '', $map) ?? '',
            'players' => $players,
            'max' => $max,
            'bots' => $bots,
        ];
    }
}
