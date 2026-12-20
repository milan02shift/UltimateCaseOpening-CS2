<?php
declare(strict_types=1);

/**
 * Gifts: a player pays, OTHER players on his game server get one random gun skin each; he gets nothing himself.
 * - Gift Package = 1 random player, Pallet of Presents = half the players (rounded up), Audience Participation
 *   Parcel = everybody; receivers = players on a team (T / CT) of HIS server, never him, never spectators, shuffled.
 * - the server needs gifts_min_players on a team (the sender included when he plays); one gift per player per match,
 *   gifts_max_per_match per server match (0 = no limit). A match = ucw_server.match_no (the loader counts +1 at every
 *   map start and match end).
 * - skin pool = EVERY gun finish (no knives / gloves) of grade gifts_min_rarity .. Covert; grades weighted 1 : ratio :
 *   ratio^2 ... from the top down (gifts_tier_ratio 2; 5 would be the ladder of a case), the finish inside a grade
 *   uniform; wear with the real CS:GO odds, never StatTrak.
 * - prices = config gifts_price_*, not touched by price_multiplier.
 * - nobody could get one = nothing paid; some could not (inventory full) = their share back in whole cents.
 * Chat in game, printed by the loader: one "gift" row per receiver (+ item sound, only for him) and one "giftsent" row
 * for everybody on that server.
 */
final class Gifts
{
    /** kind => [name, price setting, default price]; picture = catalog defaults "gift_<kind>" (tools/build_data.py:
     *  CS:GO's gift pictures from CS2's files, econ/weapon_cases/gift1player / gift9players / gift25spectators) */
    public const KINDS = [
        0 => ['Gift Package', 'gifts_price_single', 100.0],
        1 => ['Pallet of Presents', 'gifts_price_half', 500.0],
        2 => ['Audience Participation Parcel', 'gifts_price_all', 1000.0],
    ];

    private static ?array $pool = null;

    public static function price(int $kind): float
    {
        [, $key, $def] = self::KINDS[$kind];
        return round(max(0.0, (float)Cfg::get($key, $def)), 2);
    }

    /** what the page shows: on/off, prices, how many it would reach now, already sent this match */
    public static function state(?int $acc): array
    {
        $kinds = [];
        $pics = Items::data('catalog')['defaults'] ?? [];
        foreach (self::KINDS as $k => [$name]) {
            $kinds[] = ['kind' => $k, 'name' => $name, 'img' => (string)($pics['gift_' . $k] ?? ''), 'price' => self::price($k)];
        }
        $out = ['enabled' => (bool)Cfg::get('gifts_enabled', true), 'kinds' => $kinds,
            'minPlayers' => (int)Cfg::get('gifts_min_players', 10), 'minGrade' => (int)Cfg::get('gifts_min_rarity', 1),
            'online' => false, 'playing' => 0, 'reach' => [0, 0, 0], 'sent' => false, 'matchFull' => false];
        $o = $acc !== null ? Online::of($acc) : null;
        if ($o === null) {
            return $out;
        }
        $out['online'] = true;
        [$playing, $others] = self::players((string)$o['server'], $acc);
        $out['playing'] = $playing;
        foreach (self::KINDS as $k => $_) {
            $out['reach'][$k] = self::want($k, count($others));
        }
        $m = Db::one('SELECT match_no FROM ucw_server WHERE server = ?', [(string)$o['server']]);
        if ($m !== null) {
            $mk = self::matchKey((string)$o['server'], (int)$m['match_no']);
            $out['sent'] = Db::one('SELECT id FROM ucw_gift WHERE match_key = ? AND account_id = ? LIMIT 1', [$mk, $acc]) !== null;
            $max = (int)Cfg::get('gifts_max_per_match', 0);
            if ($max > 0) {
                $out['matchFull'] = (int)(Db::one('SELECT COUNT(*) c FROM ucw_gift WHERE match_key = ?', [$mk])['c'] ?? 0) >= $max;
            }
        }
        return $out;
    }

    /**
     * Send a gift. Returns ['name', 'delivered', 'want', 'refund', 'got' => [[nick, item view] ...]].
     * One transaction: the server row is locked first, so two gifts on one server never pass the limits together.
     */
    public static function send(int $acc, int $kind): array
    {
        $o = Online::need($acc);
        if (!isset(self::KINDS[$kind])) {
            throw new Refuse('what');
        }
        if (!Cfg::get('gifts_enabled', true)) {
            throw new Refuse('gifts_off');
        }
        if (!self::pool()) {
            throw new Refuse('gift_pool');
        }
        $server = (string)$o['server'];
        $giver = (string)$o['name'];
        $name = self::KINDS[$kind][0];
        $price = self::price($kind);
        $told = [];
        $res = Db::tx(static function (PDO $pdo) use ($acc, $kind, $server, $giver, $name, $price, &$told): array {
            $told = [];
            $m = Db::q($pdo, 'SELECT match_no FROM ucw_server WHERE server = ? FOR UPDATE', [$server])->fetch();
            if (!$m) {
                throw new Refuse('gift_match');   // the loader has not written its server row yet (a few seconds after start)
            }
            $mk = self::matchKey($server, (int)$m['match_no']);
            if (Db::q($pdo, 'SELECT id FROM ucw_gift WHERE match_key = ? AND account_id = ? LIMIT 1', [$mk, $acc])->fetch()) {
                throw new Refuse('gift_sent');
            }
            $max = (int)Cfg::get('gifts_max_per_match', 0);
            if ($max > 0 && (int)Db::q($pdo, 'SELECT COUNT(*) c FROM ucw_gift WHERE match_key = ?', [$mk])->fetch()['c'] >= $max) {
                throw new Refuse('gift_match_full', ['max' => $max]);
            }
            [$playing, $others] = self::players($server, $acc);
            $min = (int)Cfg::get('gifts_min_players', 10);
            if ($playing < $min) {
                throw new Refuse('gift_players', ['need' => $min, 'have' => $playing]);
            }
            $want = self::want($kind, count($others));
            if ($want <= 0) {
                throw new Refuse('gift_nobody');
            }
            // shuffled, so a half-server gift is not always the same half
            for ($i = count($others) - 1; $i > 0; $i--) {
                $j = random_int(0, $i);
                [$others[$i], $others[$j]] = [$others[$j], $others[$i]];
            }
            Money::charge($pdo, $acc, $price, 'gift');
            $got = [];
            foreach (array_slice($others, 0, $want) as $to) {
                $it = self::roll();
                if ($it === null) {
                    continue;
                }
                try {
                    $row = Items::give($pdo, (int)$to['account_id'], $it, -1);
                } catch (Refuse $r) {
                    // inventory full (4096 rows): he gets nothing, his share is paid back below
                    Logs::write('gifts', 'GIFT MISS | ' . $name . ' | from ' . $giver . ' [' . $acc . '] | to ' . $to['name']
                        . ' [' . $to['account_id'] . '] | ' . $r->why);
                    continue;
                }
                $value = Items::rowPrice($row, $it);
                Sync::bump($pdo, (int)$to['account_id']);
                Sync::announce($pdo, 'gift', (int)$to['account_id'], $row, $value, $giver);
                $told[] = (int)$to['account_id'];
                Logs::write('gifts', 'GIFT | ' . $name . ' | from ' . $giver . ' [' . $acc . '] | to ' . $to['name'] . ' ['
                    . $to['account_id'] . '] | ' . Logs::item($row));
                $got[] = [(string)$to['name'], Items::view($row)];
            }
            $delivered = count($got);
            if ($delivered === 0) {
                throw new Refuse('gift_nobody');   // rolled back: nothing paid, nothing booked
            }
            $back = 0.0;
            if ($delivered < $want) {
                $back = floor($price * ($want - $delivered) / $want * 100.0) / 100.0;
                if ($back > 0) {
                    Money::credit($pdo, $acc, $back, 'gift_refund');
                    Logs::write('gifts', 'GIFT PART | ' . $name . ' | ' . Logs::who($acc) . ' | ' . $delivered . ' of ' . $want
                        . ' delivered, refunded $' . number_format($back, 2, '.', ''));
                }
            }
            Db::q($pdo, 'INSERT INTO ucw_gift (account_id, match_key, kind, price, delivered, stamp) VALUES (?, ?, ?, ?, ?, ?)',
                [$acc, $mk, $kind, sprintf('%.2F', $price - $back), $delivered, time()]);
            Sync::bump($pdo, $acc);
            Sync::line($pdo, 'giftsent', $acc, $server, $giver, $name);
            Dbg::log('st', 'gift', ['u' => $acc, 'kind' => $kind, 'price' => $price, 'want' => $want, 'got' => $delivered,
                'back' => $back, 'match' => Dbg::q($mk)]);
            if (random_int(1, 50) === 1) {
                Db::q($pdo, 'DELETE FROM ucw_gift WHERE stamp < ?', [time() - 7 * 86400]);
            }
            return ['name' => $name, 'delivered' => $delivered, 'want' => $want, 'refund' => $back, 'got' => $got];
        });
        Push::send('note', $told);
        return $res;
    }

    /** [players on a team of that server (him included), the others on a team = who can get one] */
    private static function players(string $server, int $acc): array
    {
        $rows = Db::all('SELECT account_id, name FROM ucw_online WHERE server = ? AND seen >= ? AND team IN (2, 3)',
            [$server, time() - Online::SECS]);
        $others = array_values(array_filter($rows, static fn($r) => (int)$r['account_id'] !== $acc));
        return [count($rows), $others];
    }

    private static function want(int $kind, int $count): int
    {
        return min($count, match ($kind) {
            0 => 1,
            1 => (int)ceil($count * 0.5),
            default => $count,
        });
    }

    private static function matchKey(string $server, int $no): string
    {
        return substr($server, 0, 32) . ':' . $no;
    }

    /** giftable finishes by grade */
    private static function pool(): array
    {
        if (self::$pool !== null) {
            return self::$pool;
        }
        $min = (int)Cfg::get('gifts_min_rarity', 1);
        $pool = [];
        foreach (Items::data('items') as $it) {
            if ((int)($it['t'] ?? -1) !== Items::SKIN || Items::isSpecial($it) || !empty($it['special'])) {
                continue;
            }
            $r = (int)($it['rarity'] ?? 0);
            if ($r === 7) {
                $r = 6;   // Contraband (M4A4 | Howl) has no grade of its own in the ladder
            }
            if ($r < $min || $r > 6) {
                continue;
            }
            $pool[$r][] = $it;
        }
        ksort($pool);
        return self::$pool = $pool;
    }

    /** one finish: grades present weighted ratio^(n-1-i) from the lowest, uniform inside the grade */
    private static function roll(): ?array
    {
        $pool = self::pool();
        if (!$pool) {
            return null;
        }
        $ratio = max(1.0, (float)Cfg::get('gifts_tier_ratio', 2.0));
        $grades = array_keys($pool);
        $n = count($grades);
        $w = [];
        $total = 0.0;
        foreach ($grades as $i => $g) {
            $w[$g] = $ratio ** ($n - 1 - $i);
            $total += $w[$g];
        }
        $x = Items::rand() * $total;
        $pick = $grades[$n - 1];
        foreach ($grades as $g) {
            $x -= $w[$g];
            if ($x <= 0) {
                $pick = $g;
                break;
            }
        }
        $list = $pool[$pick];
        return $list[random_int(0, count($list) - 1)];
    }
}
