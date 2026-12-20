<?php
declare(strict_types=1);

/**
 * Kill money bonus by rank, set in the Admin panel tab "Rank bonuses". Author mln&Clody.
 *  - ucw_meta 'rb_n' = number of rows (missing = never saved here: the game's own list, its json FlagBonus =
 *    'g:uc_activity_flag_bonus') + 'rb:01' .. = "multiplier|rank"; the game loader reads them every 30 s
 *  - a rank = website letters of the game's config Flags (z, h, b ...), s / r / sr = the promo bonus by the name / clan
 *    tag / both (NameTagVip.php, never shown as letters), "#group" = an admin group of the game server, "@permission"
 *  - only ONE counts: the first one of the list a player has. "Both" always stands before its two halves (the game
 *    would never reach it after them). The name / clan tag never counts for somebody with VIP or an admin rank,
 *    wherever it stands
 *  - ONE PLAYER for some hours: ucw_meta 'pb:<account id>' = "multiplier|end" (unix time of the database, 0 = until it
 *    is removed here). His own bonus and his rank's: the better one counts (the game decides, RankBonus.cs)
 *  - the game writes what it knows: 'g:uc_rank_flags' ("z=@css/root h=..."), 'g:uc_rank_groups:<server>' ("#a|#b", one
 *    row per game server: the list here = the groups of all of them)
 */
final class RankBonus
{
    public const ROWS_MAX = 30;
    public const X_MAX = 100;
    public const HOURS_MAX = 8760;   // one player: a year
    private const PLAYERS_MAX = 200;

    private const NAMES = ['z' => 'Head Admin', 'h' => 'Senior Admin', 'b' => 'Admin', 'o' => 'MOD', 't' => '★ VIP ★',
        'sr' => 'Promo bonus', 's' => 'Promo bonus', 'r' => 'Promo bonus', 'a' => 'SLOT'];

    /** ['set' => saved in the Admin panel, 'rows' => [['key' => rank, 'x' => multiplier], ...] in the order that counts] */
    public static function settings(): array
    {
        $meta = [];
        try {
            foreach (Db::all("SELECT k, v FROM ucw_meta WHERE k = 'rb_n' OR k LIKE 'rb:%'") as $r) {
                $meta[(string)$r['k']] = (string)$r['v'];
            }
        } catch (Throwable) {
            // no database = the game's own list below (empty too)
        }
        $rows = [];
        if (isset($meta['rb_n'])) {
            for ($i = 1; $i <= min(99, (int)$meta['rb_n']); $i++) {
                $p = explode('|', $meta[sprintf('rb:%02d', $i)] ?? '', 2);
                if (count($p) === 2 && is_numeric($p[0]) && (float)$p[0] > 0 && $p[1] !== '') {
                    $rows[] = ['key' => $p[1], 'x' => (float)$p[0]];
                }
            }
            return ['set' => true, 'rows' => $rows];
        }
        foreach (preg_split('/\s+/', Cfg::game('uc_activity_flag_bonus') ?? '') ?: [] as $part) {
            if (preg_match('/^([a-z]+|[#@].+):([0-9.]+)$/', $part, $m) && (float)$m[2] > 0) {
                $rows[] = ['key' => self::key($m[1]), 'x' => (float)$m[2]];
            }
        }
        return ['set' => false, 'rows' => $rows];
    }

    /** one spelling of a rank: 'rs' and 'sr' are the same */
    private static function key(string $k): string
    {
        return $k === 'rs' ? 'sr' : $k;
    }

    /** the promo bonus (name / clan tag)? */
    private static function free(string $key): bool
    {
        return in_array($key, ['s', 'r', 'sr'], true);
    }

    /** rank names: config 'role_names' first, else the default names */
    public static function name(string $key): string
    {
        $names = (array)Cfg::get('role_names', []) + self::NAMES;
        if (isset($names[$key])) {
            return (string)$names[$key];
        }
        if ($key !== '' && ($key[0] === '#' || $key[0] === '@')) {
            $n = substr($key, 1);
            return str_contains($n, '/') ? substr($n, (int)strrpos($n, '/') + 1) : $n;   // "#css/vip" = vip
        }
        return 'flag ' . strtoupper($key);
    }

    /** the Bonuses page: the rows somebody can have, with names; a promo row says how to get it, never a letter */
    public static function shown(): array
    {
        $nv = NameTagVip::settings();
        $tag = $nv['on'] ? NameTagVip::firstName($nv['name']) : '';
        $clan = $nv['on'] && SteamGroup::settings()['url'] !== '' ? $nv['tag'] : '';
        $out = [];
        foreach (self::settings()['rows'] as $r) {
            $k = $r['key'];
            $letters = preg_match('/^[a-z]+$/', $k) === 1;
            if ($letters && (($tag === '' && str_contains($k, 's')) || ($clan === '' && str_contains($k, 'r')))) {
                continue;   // nobody can get it on this server (s / r never from admin flags)
            }
            $who = match ($k) {
                's' => t('Promo bonus - {tag} in your Steam name', ['tag' => $tag]),
                'r' => t('Promo bonus - our Steam group + its clan tag {clan}', ['clan' => $clan]),
                'sr' => t('Promo bonus - both: {tag} in your name + the {clan} clan tag', ['tag' => $tag, 'clan' => $clan]),
                default => self::name($k),
            };
            $out[] = ['flag' => $letters && !self::free($k) ? strtoupper($k) : '', 'who' => $who, 'x' => $r['x'], 'free' => self::free($k)];
        }
        return $out;
    }

    /** the Admin panel tab: the rows + every rank he can pick */
    public static function adminView(): array
    {
        $s = self::settings();
        $perm = [];
        foreach (preg_split('/\s+/', Cfg::game('uc_rank_flags') ?? '') ?: [] as $kv) {
            if (preg_match('/^([a-z])=(@\S+)$/', $kv, $m) && !self::free($m[1])) {
                $perm[$m[1]] = $m[2];
            }
        }
        if (!$perm) {   // an older game loader: the usual letters, without their permissions
            $perm = array_fill_keys(['z', 'h', 'b', 'o', 't', 'a'], '');
        }
        $ranks = [];
        foreach ($perm as $l => $p) {
            $ranks[] = ['key' => (string)$l, 'name' => '[' . strtoupper((string)$l) . '] ' . self::name((string)$l) . ($p !== '' ? ' - ' . $p : '')];
        }
        $groups = [];
        $all = array_unique(explode('|', implode('|', Cfg::gameEach('uc_rank_groups'))));
        natcasesort($all);
        foreach ($all as $g) {
            if (self::clean($g) !== '' && $g[0] === '#') {
                $groups[] = ['key' => $g, 'name' => $g];
            }
        }
        return ['set' => $s['set'], 'rows' => array_map(static fn(array $r): array => ['key' => $r['key'], 'x' => self::x($r['x'])], $s['rows']),
            'ranks' => $ranks, 'groups' => $groups, 'players' => self::players(), 'hoursMax' => self::HOURS_MAX, 'rowsMax' => self::ROWS_MAX];
    }

    /** a rank as the game compares it, '' = not one */
    private static function clean(mixed $k): string
    {
        $k = is_string($k) ? trim($k) : '';
        if (preg_match('/^[a-z]{1,8}$/', $k)) {
            return self::key($k);
        }
        return preg_match('/^[#@][^\x00-\x1F\x7F|<>"\'&\\\\]{1,59}$/u', $k) ? $k : '';
    }

    /** a typed multiplier ("2", "1.75", "1,5"): 1.01 - X_MAX, two decimals */
    private static function typed(mixed $x): float
    {
        $s = is_string($x) ? str_replace(',', '.', trim($x)) : '';
        if (!preg_match('/^\d{1,3}(\.\d{1,2})?$/', $s) || (float)$s <= 1 || (float)$s > self::X_MAX) {
            throw new Refuse('rank_x', ['max' => self::X_MAX]);
        }
        return (float)$s;
    }

    /** Admin panel Save: the whole list [{key, x}, ...]. Returns the tab's data after. */
    public static function save(int $admin, mixed $list): array
    {
        if (!Admin::can($admin, 'owner')) {
            throw new Refuse('admin');
        }
        if (!is_array($list) || !array_is_list($list) || count($list) > self::ROWS_MAX) {
            throw new Refuse('rank_many', ['max' => self::ROWS_MAX]);
        }
        $rows = [];
        foreach ($list as $r) {
            $key = self::clean(is_array($r) ? ($r['key'] ?? null) : null);
            if ($key === '') {
                throw new Refuse('rank_key');
            }
            $x = self::typed($r['x'] ?? null);
            if (isset($rows[$key])) {
                throw new Refuse('rank_twice');
            }
            $rows[$key] = $x;
        }
        if (isset($rows['sr'])) {   // "both" in front of its halves
            $keys = array_keys($rows);
            $at = min(array_map(static fn(string $k): int => ($i = array_search($k, $keys, true)) === false ? 999 : $i, ['sr', 's', 'r']));
            if ($keys[$at] !== 'sr') {
                $x = $rows['sr'];
                unset($rows['sr']);
                $rows = array_slice($rows, 0, $at, true) + ['sr' => $x] + array_slice($rows, $at, null, true);
            }
        }
        $was = self::settings()['rows'];
        Db::tx(static function (PDO $pdo) use ($rows): void {
            $pdo->exec("DELETE FROM ucw_meta WHERE k LIKE 'rb:%'");
            $st = $pdo->prepare('INSERT INTO ucw_meta (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)');
            $st->execute(['rb_n', (string)count($rows)]);
            $i = 0;
            foreach ($rows as $k => $x) {
                $st->execute([sprintf('rb:%02d', ++$i), self::x($x) . '|' . $k]);
            }
        });
        $text = static fn(array $l): string => $l ? implode(', ', array_map(static fn(array $r): string => $r[0] . ' x' . self::x($r[1]), $l)) : 'empty';
        Logs::write('admin', 'RANK BONUS SET | ' . $text(array_map(static fn($k, float $x): array => [(string)$k, $x], array_keys($rows), $rows))
            . ' | was ' . $text(array_map(static fn(array $r): array => [$r['key'], $r['x']], $was))
            . ' | by ' . Sync::nameOf(Db::pdo(), $admin) . ' [' . $admin . ']');
        Dbg::log('fx', 'rank_bonus_set', ['u' => $admin, 'n' => count($rows)]);
        return self::adminView();
    }

    /** 'pb:' rows that still run: [account id => ['x' => multiplier, 'until' => unix time, 0 = no end]] ($acc = only his) */
    private static function own(?int $acc = null): array
    {
        $out = [];
        foreach (Db::all("SELECT k, v, UNIX_TIMESTAMP() AS now FROM ucw_meta WHERE " . ($acc === null ? "k LIKE 'pb:%'" : 'k = ?'), $acc === null ? [] : ['pb:' . $acc]) as $r) {
            $p = explode('|', (string)$r['v']);
            $a = (int)substr((string)$r['k'], 3);
            if ($a > 0 && count($p) === 2 && is_numeric($p[0]) && (float)$p[0] > 0 && ctype_digit($p[1]) && ((int)$p[1] === 0 || (int)$p[1] > (int)$r['now'])) {
                $out[$a] = ['x' => (float)$p[0], 'until' => (int)$p[1]];
            }
        }
        return $out;
    }

    /** his own bonus for the Bonuses page, null = none */
    public static function mine(?int $acc): ?array
    {
        try {
            return $acc ? (self::own($acc)[$acc] ?? null) : null;
        } catch (Throwable) {
            return null;
        }
    }

    /** the Admin panel: players with their own bonus, the one that ends first on top */
    private static function players(): array
    {
        $out = [];
        foreach (self::own() as $acc => $b) {
            $out[] = ['acc' => $acc, 'id64' => Steam::id64($acc), 'name' => Sync::nameOf(Db::pdo(), $acc), 'x' => self::x($b['x']), 'until' => $b['until']];
        }
        usort($out, static fn(array $a, array $b): int => ($a['until'] ?: PHP_INT_MAX) <=> ($b['until'] ?: PHP_INT_MAX) ?: $a['acc'] <=> $b['acc']);
        return $out;
    }

    /** Admin panel: a bonus for one player, $hours 0 = until it is removed; a new one replaces his old one.
     *  $id = any Steam ID form (7656119..., STEAM_1:0:x, [U:1:x], profile link) */
    public static function give(int $admin, string $id, mixed $x, mixed $hours): array
    {
        if (!Admin::can($admin, 'owner')) {
            throw new Refuse('admin');
        }
        $acc = Steam::parseTarget($id);
        if ($acc <= 0 || $acc > 4294967295) {
            throw new Refuse('own_id');
        }
        $x = self::typed($x);
        if (!is_int($hours) || $hours < 0 || $hours > self::HOURS_MAX) {
            throw new Refuse('own_time', ['max' => intdiv(self::HOURS_MAX, 24)]);
        }
        $own = self::own();
        if (!isset($own[$acc]) && count($own) >= self::PLAYERS_MAX) {
            throw new Refuse('own_many', ['max' => self::PLAYERS_MAX]);
        }
        Db::tx(static function (PDO $pdo) use ($acc, $x, $hours): void {
            $now = (int)Db::q($pdo, 'SELECT UNIX_TIMESTAMP() AS now', [])->fetch()['now'];
            $pdo->prepare("DELETE FROM ucw_meta WHERE k LIKE 'pb:%' AND SUBSTRING_INDEX(v, '|', -1) + 0 BETWEEN 1 AND ?")->execute([$now]);   // the ones that are over
            $pdo->prepare('INSERT INTO ucw_meta (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)')
                ->execute(['pb:' . $acc, self::x($x) . '|' . ($hours > 0 ? $now + $hours * 3600 : 0)]);
        });
        Logs::write('admin', 'PLAYER BONUS SET | ' . Sync::nameOf(Db::pdo(), $acc) . ' [' . $acc . '] x' . self::x($x) . ' for ' . ($hours > 0 ? $hours . ' h' : 'always')
            . ' | by ' . Sync::nameOf(Db::pdo(), $admin) . ' [' . $admin . ']');
        Dbg::log('fx', 'own_bonus', ['u' => $admin, 'to' => $acc, 'x' => $x, 'h' => $hours]);
        return self::adminView();
    }

    /** Admin panel: take a player's own bonus away */
    public static function take(int $admin, int $acc): array
    {
        if (!Admin::can($admin, 'owner')) {
            throw new Refuse('admin');
        }
        if (Db::q(Db::pdo(), 'DELETE FROM ucw_meta WHERE k = ?', ['pb:' . $acc])->rowCount() > 0) {
            Logs::write('admin', 'PLAYER BONUS REMOVED | ' . Sync::nameOf(Db::pdo(), $acc) . ' [' . $acc . '] | by ' . Sync::nameOf(Db::pdo(), $admin) . ' [' . $admin . ']');
            Dbg::log('fx', 'own_bonus', ['u' => $admin, 'to' => $acc, 'x' => 0, 'h' => 0]);
        }
        return self::adminView();
    }

    /** 2.0 -> "2", 1.75 -> "1.75" (always a point, the game reads it) */
    public static function x(float $x): string
    {
        return rtrim(rtrim(number_format($x, 2, '.', ''), '0'), '.');
    }
}
