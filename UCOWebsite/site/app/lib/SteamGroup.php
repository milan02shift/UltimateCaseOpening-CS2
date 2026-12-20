<?php
declare(strict_types=1);

/**
 * Steam group bonus: money (+ a case at night) after every match for the members of the Steam group who play on the
 * server.
 *  - settings (Admin panel, admin_owners only): the group link + money per match, in ucw_meta 'group_url' / 'group_pay'
 *    (default: no link = off, $10; $0 = no money)
 *  - the member list = Steam's public memberslistxml of that group, read by bin/group_worker.php every REFRESH s into
 *    var/steamgroup.json (name, picture, member count, account ids). Steam down = the last list stays. Steam gives 1000
 *    members a page (by rank, then account number - NOT by the day they joined; a few are listed twice) and refuses
 *    after ~30 pages in a row for ~8 minutes (measured). So: page 1 every REFRESH s (a group of one page is done with
 *    it, a new member counts within 5 minutes); the other pages one by one, the first PAGES_FAST at once, then one
 *    every PAGE_GAP s, and again REFRESH s after the last one: a new member of a group of 25,000 counts after ~10
 *    minutes, of 100,000 after ~40, PAGES_MAX = 500,000 after ~3 hours. Who is read is in at once; who left is out when
 *    two whole reads in a row miss him (people move to another page while the pages are read)
 *  - a MATCH END = the loader's ucw_server.match_no (+1 at every match end AND at every map start): same map + 1 = a
 *    match ended; new map + 2 or more = a match ended and the next map started already; new map + 1 = only a map start
 *    (RTV / admin change, no end) = nothing. Two match ends of one server at least GAP s apart (the map start of the
 *    SAME map right after an end must not count twice)
 *  - who gets it: every group member who is ON that server in T or CT at that moment (ucw_online seen within 45 s,
 *    team 2/3) - once per match end, the state (last match_no) is written in the SAME transaction as the money
 *  - the game reads the new balance at its next look (ucw_sync), like the Admin panel money
 *  - NIGHT CASE: a match end from 00:00 to 07:59 (site clock = the game server's time zone) also gives each of them ONE
 *    random case of kind "weapon_case" (the game's own end-of-match case pool: no souvenir package, collection,
 *    capsule, knife / glove / weapon type case). Admin panel switch ucw_meta 'group_case' (default ON). A full
 *    inventory (4096) = only the money.
 *  - NEVER PAID TWICE: with the drop windows in use (Care::inUse) the money and the night case come with the Claim of
 *    the window (Care); a game plugin that pays them itself writes ucw_meta 'group_game' = now every minute (fresh =
 *    GAME_FRESH). In both cases payRun pays NOTHING, it only moves its match state on.
 *  - ucw_group = the member account ids of the current link (syncTable, every worker tick; empty while no fresh list),
 *    for the game loader.
 */
final class SteamGroup
{
    /** '' = the Steam group part is OFF until a link is set in the Admin panel */
    public const DEFAULT_URL = '';
    public const DEFAULT_PAY = 10.0;
    public const PAY_MAX = 1000.0;
    /** night case hours: from NIGHT_FROM:00 to NIGHT_TO-1:59 */
    public const NIGHT_FROM = 0;
    public const NIGHT_TO = 8;
    /** member list read again after this many seconds */
    public const REFRESH = 300;
    /** a list older than this is not used for money (Steam answered nothing for an hour) */
    private const FRESH = 3600;
    /** two match ends of one server at least this far apart */
    private const GAP = 240;
    /** a game server whose row was not written for this long is off */
    private const SERVER_OFF = 120;
    /** a longer list is not read to its end (!WARN group_big) */
    private const PAGES_MAX = 500;
    /** the first pages one per look (5 s), the others PAGE_GAP s apart */
    private const PAGES_FAST = 10;
    private const PAGE_GAP = 20;
    /** ucw_meta 'group_game' (the loader's heartbeat, every 60 s) at most this old = the game pays, the site does not */
    public const GAME_FRESH = 180;
    /** signature of the member set last written to ucw_group (worker process) */
    private static ?string $tableSig = null;
    /** the same without the ids (link, time, size of the list): equal = nothing to compare at all */
    private static ?string $tableKey = null;
    /** web request: info() as read the first time, [list or null]; a save / a new file forgets it */
    private static ?array $memo = null;
    /** worker: the pages after page 1, read one by one {url, start, page = the next one, seen (account => true), next = not before} */
    private static ?array $job = null;
    /** worker: Steam refuses {url, fails in a row, until = ask nothing before} */
    private static array $busy = ['url' => '', 'fails' => 0, 'until' => 0];
    private const ID64_BASE = 76561197960265728;
    /** a Steam group's 64-bit id - this = its 32-bit id (the clan id a CS2 player wears) */
    private const GID64_BASE = 103582791429521408;

    /** ['url' => normalised group link, 'pay' => dollars per match (0 = off), 'case' => night case on] */
    public static function settings(): array
    {
        $url = self::DEFAULT_URL;
        $pay = self::DEFAULT_PAY;
        $case = true;
        try {
            foreach (Db::all("SELECT k, v FROM ucw_meta WHERE k IN ('group_url', 'group_pay', 'group_case')") as $r) {
                if ($r['k'] === 'group_url') {
                    $url = (string)$r['v'] === '' ? '' : (self::normUrl((string)$r['v']) ?? $url);
                } elseif ($r['k'] === 'group_pay') {
                    $pay = max(0.0, min(self::PAY_MAX, round((float)$r['v'], 2)));
                } else {
                    $case = (string)$r['v'] !== '0';
                }
            }
        } catch (Throwable) {
            // no database = defaults (the page still shows the card)
        }
        return ['url' => $url, 'pay' => $pay, 'case' => $case];
    }

    /** 00:00 - 07:59 on the site's clock (= the game server's) */
    public static function isNight(?int $hour = null): bool
    {
        $h = $hour ?? (int)date('G');
        return $h >= self::NIGHT_FROM && $h < self::NIGHT_TO;
    }

    /** keys of every plain weapon case (kind weapon_case, known item) = the game's end-of-match case pool */
    public static function nightCases(): array
    {
        $out = [];
        foreach (Cases::all() as $key => $c) {
            if (($c['kind'] ?? '') === 'weapon_case' && (int)($c['defindex'] ?? 0) > 0 && Items::get(Items::CASE, (string)$key) !== null) {
                $out[] = (string)$key;
            }
        }
        return $out;
    }

    /** "steamcommunity.com/groups/name", "https://steamcommunity.com/gid/1035...", trailing parts ok -> https link; else null */
    public static function normUrl(string $u): ?string
    {
        $u = trim($u);
        if (!preg_match('#^(?:https?://)?(?:www\.)?steamcommunity\.com/(groups/[A-Za-z0-9_-]{1,64}|gid/\d{1,20})(?:[/?\#].*)?$#i', $u, $m)) {
            return null;
        }
        return 'https://steamcommunity.com/' . $m[1];
    }

    /** Admin panel Save: link + money per match + night case. Returns settings + the card info after a fresh read. */
    public static function save(int $admin, string $url, string $pay, bool $case = true): array
    {
        if (!Admin::can($admin, 'owner')) {
            throw new Refuse('admin');
        }
        $norm = trim($url) === '' ? '' : self::normUrl($url);   // empty link = Steam group OFF
        if ($norm === null) {
            throw new Refuse('group_url');
        }
        $cents = Money::parse($pay);
        if ($cents === null || $cents > self::PAY_MAX * 100) {
            throw new Refuse('group_pay', ['max' => self::PAY_MAX]);
        }
        $old = self::settings();
        $value = round($cents / 100, 2);
        Db::tx(static function (PDO $pdo) use ($norm, $value, $case): void {
            $st = $pdo->prepare('INSERT INTO ucw_meta (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)');
            $st->execute(['group_url', $norm]);
            $st->execute(['group_pay', sprintf('%.2F', $value)]);
            $st->execute(['group_case', $case ? '1' : '0']);
        });
        Logs::write('admin', 'STEAM GROUP SET | ' . $norm . ' | $' . number_format($value, 2, '.', ',') . ' every match | night case '
            . ($case ? 'ON' : 'OFF') . ' | was ' . $old['url'] . ' $' . number_format($old['pay'], 2, '.', ',') . ' case '
            . ($old['case'] ? 'ON' : 'OFF') . ' | by ' . Sync::nameOf(Db::pdo(), $admin) . ' [' . $admin . ']');
        Dbg::log('fx', 'group_set', ['u' => $admin, 'url' => $norm, 'pay' => $value, 'case' => (int)$case]);
        self::$memo = null;   // the link may be another one now
        $info = $norm === '' ? null : self::look(true);   // page 1 at once = name, picture, count (the worker reads a big group's rest)
        return ['url' => $norm, 'pay' => $value, 'case' => $case, 'info' => self::publicInfo($info)];
    }

    /** the cached list of the CURRENT link (null = not read yet / another group's list). One web request reads the file
     *  once (a page asks for every drop window, a big list is megabytes); the worker reads it every time. */
    public static function info(): ?array
    {
        if (self::$memo !== null) {
            return self::$memo[0];
        }
        $c = json_decode((string)@file_get_contents(self::file()), true);
        if (!is_array($c) || ($c['url'] ?? '') !== self::settings()['url']) {
            $c = null;
        }
        if (PHP_SAPI !== 'cli') {
            self::$memo = [$c];
        }
        return $c;
    }

    /** what a page may show (no member list) */
    public static function publicInfo(?array $c): ?array
    {
        if ($c === null) {
            return null;
        }
        return ['name' => (string)($c['name'] ?? ''), 'avatar' => (string)($c['avatar'] ?? ''), 'count' => (int)($c['count'] ?? 0),
            'online' => (int)($c['online'] ?? 0), 'at' => (int)($c['at'] ?? 0)];
    }

    public static function isMember(?array $c, int $acc): bool
    {
        return $c !== null && $acc > 0 && in_array($acc, $c['ids'] ?? [], true);
    }

    /** Home card: link, money, group name/picture/count, is he in it */
    public static function card(?int $acc): array
    {
        $s = self::settings();
        $c = self::info();
        return $s + ['info' => self::publicInfo($c), 'member' => $acc !== null && self::isMember($c, $acc)];
    }

    /** one page of Steam's member list: {ids, pages, count, head} - null = no proper answer (429 = too many pages asked) */
    private static function readPage(string $url, int $p): ?array
    {
        [$code, $body] = Steam::http($url . '/memberslistxml/?xml=1&p=' . $p, null, 10);
        $ok = $code === 200 && str_contains($body, '<memberList>');
        $ids = [];
        $pages = max(1, (int)self::tag($body, 'totalPages'));
        $count = (int)(preg_match('#</groupDetails>\s*<memberCount>(\d+)</memberCount>#', $body, $m) ? $m[1] : 0);
        if ($ok) {
            preg_match_all('#<steamID64>(\d{17})</steamID64>#', $body, $m);
            foreach ($m[1] as $id64) {
                $a = (int)$id64 - self::ID64_BASE;
                if ($a > 0 && $a <= Steam::ACC_MAX) {
                    $ids[] = $a;
                }
            }
            // an empty page that is not the last one = a broken answer: 1000 members would fall out of the group
            $ok = $ids || ($p >= $pages && ($p > 1 || $count === 0));
        }
        if (!$ok) {
            Dbg::log('warn', 'group_read', ['url' => $url, 'page' => $p, 'code' => $code]);
            return null;
        }
        $avatar = self::tag($body, 'avatarFull');
        if (!preg_match('#^https://[a-z0-9.-]+\.(?:steamstatic|akamaihd|steampowered)\.(?:com|net)/#i', $avatar)) {
            $avatar = '';
        }
        return ['ids' => $ids, 'pages' => $pages, 'count' => $count, 'head' => ['id64' => self::tag($body, 'groupID64'),
            'name' => mb_substr(self::tag($body, 'groupName'), 0, 64), 'headline' => mb_substr(self::tag($body, 'headline'), 0, 120),
            'avatar' => $avatar, 'online' => (int)self::tag($body, 'membersOnline')]];
    }

    /**
     * Page 1 = name, picture, count + the first 1000 members. A group of one page is done with it; of a bigger one the
     * list gets everybody read so far, and the worker starts to read the other pages when that is due. $web = the Admin
     * panel's Save: the worker looks again at once ('tried' 0). No answer = null, the old list stays.
     */
    private static function look(bool $web = false): ?array
    {
        $url = self::settings()['url'];
        $old = self::info();
        $r = self::readPage($url, 1);
        if ($r === null) {
            return $web ? $old : null;
        }
        $now = time();
        $c = ['url' => $url] + $r['head'] + ['count' => max($r['count'], count($r['ids'])), 'at' => $now, 'tried' => $now, 'pages' => $r['pages'],
            'full' => $now, 'gone' => [], 'ids' => $r['ids']];
        if ($r['pages'] > 1) {
            $c['full'] = (int)($old['full'] ?? 0);
            $c['gone'] = $old['gone'] ?? [];
            $c['tried'] = $web ? 0 : $now;
            if (!$web && self::$job === null && $now - $c['full'] >= self::REFRESH) {
                self::$job = ['url' => $url, 'start' => $now, 'page' => 2, 'seen' => [], 'next' => 0];
            }
            if (self::$job !== null) {
                self::$job['seen'] += array_fill_keys($r['ids'], true);
            }
            $c['ids'] = array_keys(array_fill_keys($old['ids'] ?? [], true) + array_fill_keys($r['ids'], true) + (self::$job['seen'] ?? []));
        } else {
            self::$job = null;
        }
        self::writeFile($c);
        Dbg::log('fx', 'group_look', ['url' => $url, 'members' => count($c['ids']), 'count' => $c['count'], 'pages' => $r['pages'], 'web' => $web]);
        return $c;
    }

    /** worker: the pages after page 1 are being read */
    public static function reading(): bool
    {
        return self::$job !== null;
    }

    /** worker: how many times in a row Steam did not answer (0 = it answers) */
    public static function refused(): int
    {
        return self::$busy['fails'];
    }

    /**
     * Worker, every look (5 s): ask Steam for at most ONE page - page 1 when it is due, else the next page of the read in
     * progress. No answer: nothing is asked for 1, 2, 4, then 5 minutes, what is read so far stays. Returns the list the
     * site uses now (null = none yet for this link).
     */
    public static function work(): ?array
    {
        $url = self::settings()['url'];
        if ($url !== self::$busy['url']) {   // another link: from the start
            self::$busy = ['url' => $url, 'fails' => 0, 'until' => 0];
            self::$job = null;
        }
        if ($url === '') {   // Steam group OFF: nothing to read
            return null;
        }
        $now = time();
        $c = self::info();
        if ($now < self::$busy['until']) {
            return $c;
        }
        if ($c === null || $now - (int)($c['tried'] ?? 0) >= self::REFRESH) {
            $r = self::look();
        } elseif (self::$job !== null && $now >= self::$job['next']) {
            $r = self::readPage($url, self::$job['page']);
        } else {
            return $c;
        }
        if ($r === null) {
            self::$busy['until'] = $now + min(300, 60 << min(3, self::$busy['fails']++));
            return $c;
        }
        self::$busy['fails'] = 0;
        if (isset($r['head'])) {   // a page of the read in progress, not look()
            return self::page($c, $r);
        }
        return $r;
    }

    /** worker: the next page is in; after the last one the list is written: everybody seen + who is missing the first time */
    private static function page(array $c, array $r): array
    {
        self::$job['seen'] += array_fill_keys($r['ids'], true);
        $p = self::$job['page'];
        if ($p < min($r['pages'], self::PAGES_MAX)) {
            self::$job['page'] = $p + 1;
            self::$job['next'] = $p < self::PAGES_FAST ? 0 : time() + self::PAGE_GAP;
            return $c;
        }
        if ($r['pages'] > self::PAGES_MAX) {
            Dbg::log('warn', 'group_big', ['url' => $c['url'], 'pages' => $r['pages'], 'read' => $p]);
        }
        $seen = self::$job['seen'];
        $was = array_fill_keys($c['gone'] ?? [], true);
        $miss = array_values(array_filter($c['ids'], static fn(int $a): bool => !isset($seen[$a])));
        $c['gone'] = array_values(array_filter($miss, static fn(int $a): bool => !isset($was[$a])));
        $c['ids'] = array_merge(array_keys($seen), $c['gone']);
        $c['full'] = time();
        self::writeFile($c);
        Dbg::log('fx', 'group_read', ['url' => $c['url'], 'members' => count($c['ids']), 'pages' => $p, 'left' => count($miss) - count($c['gone']),
            'maybe' => count($c['gone']), 'secs' => time() - self::$job['start']]);
        self::$job = null;
        return $c;
    }

    /** the game pays the bonus itself: its heartbeat ucw_meta 'group_game' is fresh */
    public static function gamePays(?int $now = null): bool
    {
        $now ??= time();
        $v = Db::all("SELECT v FROM ucw_meta WHERE k = 'group_game'");
        return $v && $now - (int)$v[0]['v'] <= self::GAME_FRESH;
    }

    /**
     * Worker, every tick: ucw_group = exactly the member account ids of the CURRENT link's fresh list (no list, another
     * group's list or a list older than FRESH = empty table = the game pays nobody). Only what changed is deleted /
     * inserted, in one transaction; nothing is written while the set is the same. Returns the member count written.
     */
    public static function syncTable(?array $c = null): int
    {
        $c ??= self::info();
        $key = $c === null || time() - (int)($c['at'] ?? 0) > self::FRESH ? '-' : $c['url'] . '|' . $c['at'] . '|' . count($c['ids'] ?? []);
        if ($key === self::$tableKey) {   // the same list as at the last look
            return $key === '-' ? 0 : count($c['ids'] ?? []);
        }
        $ids = ($c !== null && time() - (int)($c['at'] ?? 0) <= self::FRESH) ? array_values(array_unique(array_map('intval', $c['ids'] ?? []))) : [];
        $ids = array_values(array_filter($ids, static fn(int $a): bool => $a > 0 && $a <= Steam::ACC_MAX));
        sort($ids);
        // Promo bonus by clan tag (NameTagVip): the game compares the clan tag a player wears with this group's 32-bit
        // id (groupID64 - GID64_BASE) = ucw_meta 'group_id32' ('' = no group read)
        $gid = '';
        if ($c !== null && time() - (int)($c['at'] ?? 0) <= self::FRESH && ctype_digit((string)($c['id64'] ?? ''))) {
            $g = (int)$c['id64'] - self::GID64_BASE;
            $gid = $g > 0 && $g <= 4294967295 ? (string)$g : '';
        }
        $sig = sha1(implode(',', $ids) . '|' . $gid);
        if ($sig === self::$tableSig) {
            self::$tableKey = $key;
            return count($ids);
        }
        [$add, $del] = Db::tx(static function (PDO $pdo) use ($ids, $gid): array {
            Db::q($pdo, "INSERT INTO ucw_meta (k, v) VALUES ('group_id32', ?) ON DUPLICATE KEY UPDATE v = VALUES(v)", [$gid]);
            $have = array_map('intval', Db::q($pdo, 'SELECT account_id FROM ucw_group FOR UPDATE')->fetchAll(PDO::FETCH_COLUMN));
            $want = array_fill_keys($ids, true);
            $haveSet = array_fill_keys($have, true);
            $del = array_values(array_filter($have, static fn(int $a): bool => !isset($want[$a])));
            $add = array_values(array_filter($ids, static fn(int $a): bool => !isset($haveSet[$a])));
            foreach (array_chunk($del, 500) as $ch) {
                Db::q($pdo, 'DELETE FROM ucw_group WHERE account_id IN (' . implode(',', array_fill(0, count($ch), '?')) . ')', $ch);
            }
            foreach (array_chunk($add, 500) as $ch) {
                Db::q($pdo, 'INSERT IGNORE INTO ucw_group (account_id) VALUES ' . implode(',', array_fill(0, count($ch), '(?)')), $ch);
            }
            return [count($add), count($del)];
        });
        self::$tableSig = $sig;
        self::$tableKey = $key;
        if ($add || $del) {
            Dbg::log('fx', 'group_table', ['members' => count($ids), 'add' => $add, 'del' => $del]);
        }
        return count($ids);
    }

    /**
     * Worker: every game server that wrote its row lately - a match end since the last look = the money (+ at night one
     * random weapon case) to every group member on that server in T/CT now. Returns the payouts made (for the worker's
     * log). $hour: tests only (the clock hour to use).
     */
    public static function payRun(?int $hour = null): array
    {
        $now = time();
        $s = self::settings();
        if ($s['url'] === '') {   // Steam group OFF
            return [];
        }
        $night = $s['case'] && self::isNight($hour);
        $pool = $night ? self::nightCases() : [];
        $c = self::info();
        $fresh = $c !== null && $now - (int)($c['at'] ?? 0) <= self::FRESH;
        $members = $fresh ? array_fill_keys($c['ids'], true) : [];
        // the game pays it itself / the drop windows pay it at the Claim (Care): the state below only moves on
        $game = self::gamePays($now) || Care::inUse();
        $done = [];
        foreach (Db::all('SELECT server, map, match_no, seen FROM ucw_server WHERE seen >= ?', [$now - self::SERVER_OFF]) as $sv) {
            $server = (string)$sv['server'];
            $key = 'gp:' . substr(sha1($server), 0, 28);
            $map = (string)$sv['map'];
            $no = (int)$sv['match_no'];
            $paid = Db::tx(static function (PDO $pdo) use ($key, $server, $map, $no, $now, $s, $members, $pool, $game): array {
                Db::q($pdo, "INSERT IGNORE INTO ucw_meta (k, v) VALUES (?, '')", [$key]);
                $v = (string)Db::q($pdo, 'SELECT v FROM ucw_meta WHERE k = ? FOR UPDATE', [$key])->fetchColumn();
                $st = $v === '' ? null : explode('|', $v, 3);
                $write = static function (int $paidAt) use ($pdo, $key, $no, $map): void {
                    Db::q($pdo, 'UPDATE ucw_meta SET v = ? WHERE k = ?', [$no . '|' . $paidAt . '|' . mb_substr($map, 0, 200), $key]);
                };
                if ($st === null || count($st) < 3) {   // first look at this server: remember, pay nothing
                    $write(0);
                    return [];
                }
                [$was, $paidAt, $wasMap] = [(int)$st[0], (int)$st[1], (string)$st[2]];
                if ($no === $was) {
                    return [];
                }
                $d = $no - $was;
                $end = $d > 0 && ($map === $wasMap ? $d >= 1 : $d >= 2) && $now - $paidAt >= self::GAP;
                if ($end && $game) {   // already paid by the game or with the drop window
                    $write($now);
                    Dbg::log('dec', 'group_pay', ['srv' => $server, 'why' => 'game_pays', 'map' => $map, 'match' => $no]);
                    return [];
                }
                if (!$end || ($s['pay'] <= 0 && !$pool) || !$members) {
                    $write($paidAt);
                    if ($end) {
                        Dbg::log('dec', 'group_pay', ['srv' => $server, 'why' => !$members ? 'no_list' : 'off', 'map' => $map]);
                    }
                    return [];
                }
                $out = [];
                $on = Db::q($pdo, 'SELECT account_id, name FROM ucw_online WHERE server = ? AND seen >= ? AND team IN (2, 3)',
                    [$server, $now - 45])->fetchAll();
                foreach ($on as $o) {
                    $acc = (int)$o['account_id'];
                    if (!isset($members[$acc])) {
                        continue;
                    }
                    $bal = $s['pay'] > 0 ? Money::credit($pdo, $acc, $s['pay'], 'steam_group') : (float)(Money::balance($acc) ?? 0);
                    $case = '';
                    if ($pool) {   // night: one random plain weapon case
                        $ck = $pool[random_int(0, count($pool) - 1)];
                        try {
                            Items::give($pdo, $acc, Items::get(Items::CASE, $ck));
                            $case = (string)(Cases::get($ck)['name'] ?? $ck);
                        } catch (Refuse $r) {   // full inventory: only the money
                            Dbg::log('dec', 'group_case', ['u' => $acc, 'why' => $r->why]);
                        }
                    }
                    Sync::bump($pdo, $acc);
                    $out[] = ['acc' => $acc, 'name' => (string)$o['name'], 'bal' => $bal, 'case' => $case];
                }
                $write($now);
                Dbg::log('fx', 'group_pay', ['srv' => $server, 'map' => $map, 'match' => $no, 'on' => count($on), 'paid' => count($out)]);
                return $out;
            });
            foreach ($paid as $p) {
                Logs::write('steamgroup', 'STEAM GROUP +$' . number_format($s['pay'], 2, '.', ',') . ($p['case'] !== '' ? ' + ' . $p['case'] . ' (night)' : '')
                    . ' | ' . ($p['name'] !== '' ? $p['name'] : 'player')
                    . ' [' . $p['acc'] . '] | match end on ' . $map . ' | balance $' . number_format(max(0, $p['bal']), 2, '.', ','));
                $done[] = $p + ['server' => $server, 'map' => $map];
            }
        }
        return $done;
    }

    private static function tag(string $xml, string $name): string
    {
        if (!preg_match('#<' . $name . '>(?:<!\[CDATA\[(.*?)\]\]>|([^<]*))</' . $name . '>#s', $xml, $m)) {
            return '';
        }
        return trim(html_entity_decode(($m[1] ?? '') !== '' ? $m[1] : ($m[2] ?? ''), ENT_QUOTES | ENT_HTML5, 'UTF-8'));
    }

    private static function file(): string
    {
        return VAR_DIR . '/steamgroup.json';
    }

    private static function writeFile(array $c): void
    {
        self::$memo = null;
        $tmp = self::file() . '.' . getmypid() . '.tmp';
        if (@file_put_contents($tmp, json_encode($c, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)) !== false) {
            @chmod($tmp, 0660);
            @rename($tmp, self::file());
        }
    }
}
