<?php
declare(strict_types=1);

/**
 * Daily activity goals: the GAME counts the time and pays them, the site only shows the table uc_activity (read only,
 * never claims). Day = the game server's local date (config game_timezone).
 */
final class Activity
{
    public static function view(int $acc): array
    {
        $tz = new DateTimeZone(((string)Cfg::get('game_timezone', '') ?: (string)Cfg::get('timezone', 'UTC')));
        $now = new DateTimeImmutable('now', $tz);
        $day = (int)$now->format('Ymd');
        $r = Db::one('SELECT seconds, claimed, owed FROM uc_activity WHERE account_id = ? AND day = ?', [$acc, $day]);
        $secs = (int)($r['seconds'] ?? 0);
        $claimed = (int)($r['claimed'] ?? 0);
        $left = (new DateTimeImmutable('tomorrow', $tz))->getTimestamp() - $now->getTimestamp();
        $goals = [];
        foreach (Items::data('activity') as $id => $g) {
            $need = (int)round((float)($g['hours'] ?? 0) * 3600);
            if ($id < 1 || $id > 31 || $need <= 0) {
                continue;
            }
            $what = [];
            if ((float)($g['money'] ?? 0) > 0) {
                $what[] = Money::show((float)$g['money']);
            }
            if ((int)($g['cases'] ?? 0) > 0) {
                $what[] = tn((int)$g['cases'], '1 weapon case', '{n} weapon cases');
            }
            if ((int)($g['agent_cases'] ?? 0) > 0) {
                $what[] = tn((int)$g['agent_cases'], '1 agent case', '{n} agent cases');
            }
            if ((float)($g['multiplier'] ?? 0) > 1) {
                $what[] = t('kill money x{x} until midnight', ['x' => rtrim(rtrim(number_format((float)$g['multiplier'], 2, '.', ''), '0'), '.')]);
            }
            $done = ($claimed & (1 << ($id - 1))) !== 0;
            $goals[] = ['hours' => (float)$g['hours'], 'need' => $need, 'what' => implode(' + ', $what), 'done' => $done,
                'late' => !$done && $need - $secs > $left];
        }
        usort($goals, static fn($a, $b) => $a['need'] <=> $b['need']);
        return ['seconds' => $secs, 'goals' => $goals, 'clock' => $now->format('H:i'), 'left' => $left];
    }

    public static function tz(): DateTimeZone
    {
        return new DateTimeZone(((string)Cfg::get('game_timezone', '') ?: (string)Cfg::get('timezone', 'UTC')));
    }

    /** "1.50" -> "1.5", "2" -> "2" */
    public static function num(float $v): string
    {
        return rtrim(rtrim(number_format($v, 2, '.', ''), '0'), '.');
    }

    /** goal id -> hours (1..31, the game's claimed bits) */
    public static function goalHours(): array
    {
        $out = [];
        foreach (Items::data('activity') as $id => $g) {
            if ($id >= 1 && $id <= 31 && (float)($g['hours'] ?? 0) > 0) {
                $out[(int)$id] = (float)$g['hours'];
            }
        }
        asort($out);
        return $out;
    }

    /** Bonuses tab: every value comes from the game loader's own settings (Cfg::game) */
    public static function bonuses(): array
    {
        $now = new DateTimeImmutable('now', self::tz());
        $g = static fn(string $c, string $d): string => Cfg::game($c) ?? $d;
        $ns = (int)$g('uc_cases_night_start', '0');
        $ne = (int)$g('uc_cases_night_end', '8');
        $h = (int)$now->format('G');
        $nightNow = $ns === $ne ? false : ($ns < $ne ? ($h >= $ns && $h < $ne) : ($h >= $ns || $h < $ne));
        // kill money by rank: the Admin panel's list, else the game's own one (RankBonus.php); the promo rows
        // say how to get them, without letters
        $flags = array_map(static fn(array $r): array => ['x' => self::num($r['x'])] + $r, RankBonus::shown());
        $goalX = null;
        foreach (Items::data('activity') as $a) {
            if ((float)($a['multiplier'] ?? 0) > 1) {
                $goalX = ['hours' => self::num((float)$a['hours']), 'x' => self::num((float)$a['multiplier'])];
            }
        }
        $u = Items::data('unique');
        return ['clock' => $now->format('H:i'), 'nightNow' => $nightNow, 'nightFrom' => sprintf('%02d:00', $ns), 'nightTo' => sprintf('%02d:00', $ne),
            'nightX' => self::num((float)$g('uc_cases_night_multiplier', '1')), 'nightDrops' => max(1, (int)$g('uc_cases_night_drops', '1')),
            // night = +N % kill money + 1 free random case for everybody at the match end
            'nightPct' => self::num((float)$g('uc_cases_night_kill_bonus', '0')), 'nightCase' => $g('uc_cases_night_case', '0') !== '0',
            'casePct' => max(0, min(100, (int)$g('uc_cases_drops_case_chance', '25'))),
            'mapBox' => self::steps($g('uc_map_box_steps', '10:1 20:2 30:3')),
            'flags' => $flags, 'goalX' => $goalX, 'stack' => (int)$g('uc_activity_stack', '2'),
            'killReward' => self::num((float)$g('uc_cases_kill_reward', '1')), 'killFrom' => (int)$g('uc_cases_kill_reward_threshold', '10'),
            'dropsOn' => (int)$g('uc_cases_drops_enabled', '1') !== 0, 'dropsMin' => (int)$g('uc_cases_drops_min_players', '10'),
            'uniqueMaps' => array_values((array)($u['maps'] ?? [])), 'uniqueDrops' => self::steps($g('uc_unique_drop_steps', '')) ?: (array)($u['drops'] ?? []),   // the loader's UniqueDropSteps, else the list from the item data
            'chickenMaps' => array_values(array_filter(preg_split('/\s+/', $g('uc_chicken_maps', '')) ?: [])),
            'chickenMin' => self::num((float)$g('uc_chicken_min', '25')), 'chickenMax' => self::num((float)$g('uc_chicken_max', '75')),
            'chickenMelee' => self::num((float)$g('uc_chicken_melee_multiplier', '1.5'))];
    }

    /** "10:1 20:2 30:3" -> [10 => 1, 20 => 2, 30 => 3] (map box steps of the game loader) */
    private static function steps(string $s): array
    {
        $out = [];
        foreach (preg_split('/\s+/', trim($s)) ?: [] as $kv) {
            if (preg_match('/^(\d+):(\d+)$/', $kv, $m) && (int)$m[1] > 0 && (int)$m[2] > 0) {
                $out[(int)$m[1]] = (int)$m[2];
            }
        }
        ksort($out);
        return $out;
    }

    /** Top tab: how many days each player reached each goal (uc_activity.claimed bits = paid goals), most goals first. */
    public static function top(int $limit = 50): array
    {
        $hours = self::goalHours();
        if (!$hours) {
            return ['goals' => [], 'rows' => []];
        }
        $cols = '';
        foreach (array_keys($hours) as $id) {
            $cols .= ', SUM((a.claimed >> ' . ($id - 1) . ') & 1) AS g' . $id;
        }
        $rows = Db::all('SELECT a.account_id, COUNT(*) AS days, SUM(BIT_COUNT(a.claimed)) AS total, MAX(a.day) AS last' . $cols . ',
                COALESCE(NULLIF(w.name, \'\'), p.name, \'\') AS name, COALESCE(w.avatar, \'\') AS avatar
            FROM uc_activity a LEFT JOIN ucw_players w ON w.account_id = a.account_id LEFT JOIN uc_players p ON p.account_id = a.account_id
            WHERE a.claimed > 0 GROUP BY a.account_id, w.name, p.name, w.avatar ORDER BY total DESC, days DESC, a.account_id LIMIT ' . max(1, min(200, $limit)));
        $out = [];
        foreach ($rows as $r) {
            $per = [];
            foreach (array_keys($hours) as $id) {
                $per[$id] = (int)$r['g' . $id];
            }
            $out[] = ['acc' => (int)$r['account_id'], 'name' => (string)$r['name'] !== '' ? (string)$r['name'] : ('#' . (int)$r['account_id']),
                'avatar' => (string)$r['avatar'], 'days' => (int)$r['days'], 'total' => (int)$r['total'], 'per' => $per];
        }
        return ['goals' => $hours, 'rows' => $out];
    }
}
