<?php
declare(strict_types=1);

/**
 * Drop windows (uc_care rows the game loader writes at the match end), like CS2's Weekly Care Package (panorama
 * rankup_redemption_store: items offered, the player selects some, "Claim").
 *  - rank up = Care Package: rank_at = the rank, 4 items (a case or this map's collection / souvenir, a gun skin,
 *    2 stickers / graffiti); the player picks `picks` (2) of them, the other 2 are gone
 *  - no rank up = Match Drop: rank_at 0, 1 case or 1 skin, the player takes it
 *  - the window opens BY ITSELF: on page load and every 15 s (/act/carewait; the push topic "care" when the push server
 *    runs), once per new window
 *  - 2 pictures on top: +1 random weapon case for a member of the Steam group, +1 for a linked Discord (linked AND on
 *    our Discord now); green = the player gets it with this window
 *  - Steam group money (Admin panel, default $10) comes with every window - the site's group worker then pays no match
 *    end itself (never both). The Discord kill money x0.5 is only written down here, the game loader pays it
 *  - ADMIN GIFTS: an item an admin gave "on his next drop" (uc_care_gift) is ready after the player's next match end
 *    (the loader sets ready) and shows in its OWN slot of the drop window ("From the admin"), only when there is one;
 *    it comes with the Claim, no pick. Ready gifts with no window = a window with only that slot.
 *  - UNIQUE MAP DROPS: the game loader writes the unique drop of the match end into uc_care_unique; it shows in its OWN
 *    slot ("Unique map drop"), only when there is one, already marked - it comes with the Claim and can not be left
 *    out. A unique with no window of the game = a window with only that slot (and the admin's, if any).
 */
final class Care
{
    /** Discord linked: kill money + this, ALWAYS while linked - the default of the game loader's DiscordKillBonus, used
     *  until the loader has written its own value */
    public const DISCORD_KILL_X = 0.5;

    /** the drop windows are in use (table uc_care, site schema 11): the Steam group money goes with them */
    public static function inUse(): bool
    {
        static $on = null;
        if ($on === null) {
            try {
                $on = Db::one("SHOW TABLES LIKE 'uc_care'") !== null;
            } catch (Throwable) {
                $on = false;
            }
        }
        return $on;
    }

    /** newest waiting window: ['n' => how many wait, 'id' => newest id (0 = none), 'gift' => newest ready admin gift id,
     *  'uniq' => newest unclaimed unique map drop id (0 = none)] - the page's light look */
    public static function peek(int $acc): array
    {
        try {
            $r = Db::one('SELECT COUNT(*) n, COALESCE(MAX(id), 0) m FROM uc_care WHERE account_id = ? AND claimed = 0', [$acc]);
        } catch (Throwable) {
            return ['n' => 0, 'id' => 0, 'gift' => 0, 'uniq' => 0];
        }
        $n = (int)($r['n'] ?? 0);
        $gift = self::giftTop($acc);
        $uniq = self::uniqTop($acc);
        return ['n' => $n + ($n === 0 && ($gift > 0 || $uniq > 0) ? 1 : 0), 'id' => (int)($r['m'] ?? 0), 'gift' => $gift, 'uniq' => $uniq];
    }

    /** newest unclaimed unique map drop id (0 = none / no table yet, site schema 14) */
    private static function uniqTop(int $acc): int
    {
        try {
            return (int)(Db::one('SELECT COALESCE(MAX(id), 0) m FROM uc_care_unique WHERE account_id = ? AND claimed = 0', [$acc])['m'] ?? 0);
        } catch (Throwable) {
            return 0;
        }
    }

    /** a uc_care_unique row as an inventory row (uid 0 until it is claimed) */
    private static function uniqRow(array $u): array
    {
        return ['uid' => 0, 'account_id' => (int)$u['account_id'], 'type' => (int)$u['type'], 'item_key' => (string)$u['item_key'],
            'wear' => (float)$u['wear'], 'seed' => (int)$u['seed'], 'stattrak' => -1, 'nametag' => '', 'stickers' => '', 'slot' => '',
            'locked' => 0, 'tagfixed' => 0, 'souvenir' => 0, 'charm' => '', 'acquired' => (int)$u['created']];
    }

    /** unclaimed unique map drops as item views (the drop window's unique slot) */
    private static function uniqViews(int $acc): array
    {
        try {
            $rows = Db::all('SELECT * FROM uc_care_unique WHERE account_id = ? AND claimed = 0 ORDER BY id LIMIT 50', [$acc]);
        } catch (Throwable) {
            return [];
        }
        $out = [];
        foreach ($rows as $u) {
            $v = Items::view(self::uniqRow($u));
            if ($v !== null) {
                $out[] = $v;
            }
        }
        return $out;
    }

    /** newest ready, unclaimed admin gift id (0 = none / no table yet) */
    private static function giftTop(int $acc): int
    {
        try {
            return (int)(Db::one('SELECT COALESCE(MAX(id), 0) m FROM uc_care_gift WHERE account_id = ? AND ready > 0 AND claimed = 0', [$acc])['m'] ?? 0);
        } catch (Throwable) {
            return 0;
        }
    }

    /** ready, unclaimed admin gifts as item views (the drop window's admin slot) */
    private static function giftViews(int $acc): array
    {
        try {
            $rows = Db::all('SELECT * FROM uc_care_gift WHERE account_id = ? AND ready > 0 AND claimed = 0 ORDER BY id LIMIT 50', [$acc]);
        } catch (Throwable) {
            return [];
        }
        $out = [];
        foreach ($rows as $g) {
            $v = Items::view(Admin::giftRow($g));
            if ($v !== null) {
                $out[] = $v;
            }
        }
        return $out;
    }

    /** worker: push "care" to the players of drop windows newer than $last; returns the new newest id */
    public static function pushNew(int $last): int
    {
        try {
            if ($last < 0) {
                return (int)(Db::one('SELECT COALESCE(MAX(id), 0) m FROM uc_care')['m'] ?? 0);
            }
            $rows = Db::all('SELECT id, account_id FROM uc_care WHERE id > ? ORDER BY id LIMIT 500', [$last]);
        } catch (Throwable) {
            return $last;   // no table yet
        }
        foreach ($rows as $r) {
            $last = max($last, (int)$r['id']);
        }
        if ($rows) {
            Push::send('care', array_column($rows, 'account_id'));
        }
        return $last;
    }

    /** linked AND on our Discord now (leaving stops the bonus, coming back starts it again) */
    public static function discordLinked(int $acc): bool
    {
        return DcLink::active($acc);
    }

    /**
     * The 2 pictures on top of a window: Steam group + Discord. 'on' = the player is in the group / linked + on our
     * Discord (green), 'case' = +1 random case with THIS window. The cases come only with a window of a match that
     * ended 00:00 - 07:59; the group money comes every match, the Discord kill money x0.5 always. $at = the match end
     * (uc_care.created), 0 = now.
     */
    public static function bonuses(int $acc, int $at = 0): array
    {
        $s = SteamGroup::settings();
        $group = $s['url'] !== '' && SteamGroup::isMember(SteamGroup::info(), $acc);
        $dc = self::discordLinked($acc);
        $night = SteamGroup::isNight((int)date('G', $at > 0 ? $at : time()));
        $gCase = $group && $s['case'] && $night;
        $cases = SteamGroup::nightCases();
        $img = $cases ? (string)(Items::get(Items::CASE, $cases[count($cases) - 1])['img'] ?? '') : '';
        $hrs = ['from' => sprintf('%02d:00', SteamGroup::NIGHT_FROM), 'to' => sprintf('%02d:59', SteamGroup::NIGHT_TO - 1)];
        $kx = rtrim(rtrim(number_format(DcLink::killX(), 2, '.', ''), '0'), '.');
        // the text = what a member / a linked player gets with THIS window (also shown to those who are not); website language
        $gc = $s['case'] && $night;
        $money = $s['pay'] > 0 ? Money::show($s['pay']) : '';
        $gWhat = $gc ? ($money !== '' ? t('+1 random case + {money}', ['money' => $money]) : t('+1 random case'))
            : ($money !== '' ? '+' . $money : t('+1 random case at night'));
        $gParts = [];
        if ($money !== '') {
            $gParts[] = t('{money} every match', ['money' => $money]);
        }
        if ($s['case']) {
            $gParts[] = t('+1 random case with drops of matches that end {from} - {to}', $hrs);
        }
        $gHead = $group ? t('You are in our Steam group:') : ($s['url'] === '' ? t('Steam group: not set up yet -') : t('Join our Steam group:'));
        return [
            ['key' => 'group', 'title' => t('Steam group'), 'on' => $group, 'case' => $gCase, 'img' => $img, 'url' => $s['url'],
                'what' => $gWhat,
                'pay' => $group ? (float)$s['pay'] : 0.0,
                'tip' => $gHead . ' ' . implode(', ', $gParts) . ($group && $gCase ? ' ' . t('(this one: yes)') : '')],
            ['key' => 'discord', 'title' => 'Discord', 'on' => $dc, 'case' => $dc && $night, 'img' => $img, 'url' => '',
                'what' => $night ? t('+1 random case + x{x} kill money', ['x' => $kx]) : t('+x{x} kill money', ['x' => $kx]),
                'pay' => 0.0,
                'tip' => ($dc ? t('Your Discord is linked:') : t('Link your Discord to the game (profile menu -> Discord, or /verify in our Discord):'))
                    . ' ' . t('x{x} kill money always while you are on our Discord, +1 random case with drops of matches that end {from} - {to}', ['x' => $kx] + $hrs)
                    . ($dc && $night ? ' ' . t('(this one: yes)') : '')],
        ];
    }

    /** the group / Discord part of one claim: ['cases' => key => random plain weapon case, 'pay' => group money];
     *  $at = the window's match end (the night cases) */
    private static function bonusCases(int $acc, int $at): array
    {
        $pool = SteamGroup::nightCases();
        $out = ['cases' => [], 'pay' => 0.0];
        foreach (self::bonuses($acc, $at) as $b) {
            if ($b['case'] && $pool) {
                $out['cases'][$b['key']] = $pool[random_int(0, count($pool) - 1)];
            }
            $out['pay'] += $b['on'] ? $b['pay'] : 0.0;
        }
        return $out;
    }

    /** packages still waiting for this player (0 = none, also when the table is missing) */
    public static function waiting(int $acc): int
    {
        try {
            $r = Db::one('SELECT COUNT(*) c FROM uc_care WHERE account_id = ? AND claimed = 0', [$acc]);
        } catch (Throwable) {
            return 0;
        }
        $n = (int)($r['c'] ?? 0);
        return $n > 0 ? $n : (self::giftTop($acc) > 0 || self::uniqTop($acc) > 0 ? 1 : 0);
    }

    /**
     * the oldest waiting package: ['id', 'rank', 'name', 'picks', 'items' => [item view, ...], 'left' => waiting count]
     * or null
     */
    public static function state(int $acc): ?array
    {
        try {
            $r = Db::one('SELECT id, rank_at, offer, picks, created FROM uc_care WHERE account_id = ? AND claimed = 0 ORDER BY id LIMIT 1', [$acc]);
        } catch (Throwable) {
            return null;
        }
        $gifts = self::giftViews($acc);
        $uniq = self::uniqViews($acc);
        $kits = Items::kits(array_merge($gifts, $uniq));
        if ($r === null) {
            // unique drops / admin gifts, no window of the game: a window with only those slots
            return $gifts === [] && $uniq === [] ? null : ['id' => 0, 'kind' => $uniq !== [] ? 'unique' : 'gift', 'rank' => 0, 'name' => '',
                'picks' => 0, 'items' => [], 'gifts' => $gifts, 'uniques' => $uniq, 'kits' => $kits, 'gift' => self::giftTop($acc),
                'uniq' => self::uniqTop($acc), 'left' => 1, 'bonus' => []];
        }
        $items = [];
        foreach (self::offer($acc, (string)$r['offer']) as $o) {
            $items[] = Items::view($o['row']);
        }
        $rank = min(Xp::RANKS, max(0, (int)$r['rank_at']));
        return ['id' => (int)$r['id'], 'kind' => $rank > 0 ? 'care' : 'drop', 'rank' => $rank,
            'name' => $rank > 0 ? Xp::title($rank) : '',
            'picks' => max(1, min(count($items), (int)$r['picks'])), 'items' => $items, 'gifts' => $gifts, 'uniques' => $uniq, 'kits' => $kits,
            'gift' => self::giftTop($acc), 'uniq' => self::uniqTop($acc), 'left' => self::waiting($acc), 'bonus' => self::bonuses($acc, (int)$r['created'])];
    }

    /**
     * claim: the chosen offer positions (0-3) come into the inventory, the package is closed. Exactly `picks` positions.
     * One transaction: the row is locked and closed with "claimed = 0" in the WHERE (a second click / tab gets 'care_gone').
     * @return array{got: list<array>, next: ?array}
     */
    public static function claim(int $acc, int $id, array $pick): array
    {
        Online::need($acc);
        $pick = array_values(array_unique(array_map('intval', array_filter($pick, 'is_numeric'))));
        $extra = $id > 0 ? self::bonusCases($acc, (int)(Db::one('SELECT created FROM uc_care WHERE id = ? AND account_id = ?', [$id, $acc])['created'] ?? 0))
            : ['pay' => 0.0, 'cases' => []];
        $got = Db::tx(static function (PDO $pdo) use ($acc, $id, $pick, $extra): array {
            // the unique slot (marked, he can not leave it out) + the admin slot come with every Claim - taken only after
            // the window's own checks (their log lines are files: a refused Claim must not write any)
            if ($id === 0) {   // a window with only the unique / admin slots
                $uni = self::claimUniques($pdo, $acc);
                $gif = self::claimGifts($pdo, $acc);
                $rows = array_merge($uni, $gif);
                if ($rows === []) {
                    throw new Refuse('care_gone');
                }
                Discord::claimed($pdo, $acc, $gif, 'admin');   // Discord card (a unique map drop had its card at match end, from the loader's announce row)
                Sync::bump($pdo, $acc);
                return $rows;
            }
            $r = Db::q($pdo, 'SELECT id, rank_at, offer, picks FROM uc_care WHERE id = ? AND account_id = ? AND claimed = 0 FOR UPDATE',
                [$id, $acc])->fetch();
            if (!$r) {
                throw new Refuse('care_gone');
            }
            $offer = self::offer($acc, (string)$r['offer']);
            $need = max(1, min(count($offer), (int)$r['picks']));
            if (count($pick) !== $need || array_filter($pick, static fn(int $i): bool => $i < 0 || $i >= count($offer))) {
                throw new Refuse('care_pick', ['n' => $need]);
            }
            $uni = self::claimUniques($pdo, $acc);
            $gif = self::claimGifts($pdo, $acc);
            $rows = array_merge($uni, $gif);
            if (Db::q($pdo, 'UPDATE uc_care SET claimed = ?, picked = ? WHERE id = ? AND account_id = ? AND claimed = 0',
                [time(), implode(',', $pick), $id, $acc])->rowCount() !== 1) {
                throw new Refuse('care_gone');
            }
            $what = (int)$r['rank_at'] > 0 ? 'CARE PACKAGE | ' . Logs::who($acc) . ' | rank ' . (int)$r['rank_at'] : 'MATCH DROP | ' . Logs::who($acc);
            $picked = [];
            foreach ($pick as $i) {
                $o = $offer[$i];
                $row = Items::give($pdo, $acc, $o['item'], -1, $o['wear'], $o['seed']);
                $rows[] = $row;
                $picked[] = $row;
                Logs::write('care', $what . ' | ' . Logs::item($row));
            }
            // Discord cards of what he took. No card here: the unique map drop (its card came at
            // match end from the loader's "drop" announce row, everybody sees it at once) and the Steam group / Discord
            // bonus cases (no drops)
            Discord::claimed($pdo, $acc, $gif, 'admin');
            Discord::claimed($pdo, $acc, $picked, (int)$r['rank_at'] > 0 ? 'care' : 'match', (int)$r['rank_at']);
            if ($extra['pay'] > 0) {   // Steam group money of this match (Admin panel, default $10)
                Money::credit($pdo, $acc, $extra['pay'], 'steam_group');
                Logs::write('care', $what . ' | +' . Money::show($extra['pay']) . ' (Steam group)');
            }
            foreach ($extra['cases'] as $why => $key) {   // +1 random case: Steam group / Discord (green on top of the window)
                $it = Items::get(Items::CASE, $key);
                if ($it !== null) {
                    $row = Items::give($pdo, $acc, $it, -1, 0.0, 0);
                    $rows[] = $row;
                    Logs::write('care', $what . ' | +1 case (' . ($why === 'group' ? 'Steam group' : 'Discord') . ') | ' . Logs::item($row));
                }
            }
            Dbg::log('st', 'care_claim', ['u' => $acc, 'id' => $id, 'pick' => implode(',', $pick),
                'got' => Dbg::q(implode(',', array_map(static fn(array $x): string => $x['type'] . ':' . $x['item_key'], $rows)))]);
            Sync::bump($pdo, $acc);
            return $rows;
        });
        Push::send('inv', [$acc]);   // the Inventory icon's dot at once
        return ['got' => array_values(array_filter(array_map(static fn(array $row): ?array => Items::view($row), $got))), 'pay' => $extra['pay'],
            'next' => self::state($acc)];
    }

    /** his unique map drops into his inventory (in the Claim's transaction): the new rows. Owner in every WHERE,
     *  claimed = 0 guard (a second tab / click gets 'care_gone'). */
    private static function claimUniques(PDO $pdo, int $acc): array
    {
        try {
            $list = Db::q($pdo, 'SELECT * FROM uc_care_unique WHERE account_id = ? AND claimed = 0 ORDER BY id LIMIT 50 FOR UPDATE',
                [$acc])->fetchAll();
        } catch (PDOException) {
            return [];   // no table yet (site schema 14)
        }
        $rows = [];
        foreach ($list as $u) {
            $it = Items::get((int)$u['type'], (string)$u['item_key']);
            if ($it === null) {
                continue;   // the item data no longer has it: it stays waiting
            }
            $row = Items::give($pdo, $acc, $it, -1, (float)$u['wear'], (int)$u['seed']);
            if (Db::q($pdo, 'UPDATE uc_care_unique SET claimed = ?, uid = ? WHERE id = ? AND account_id = ? AND claimed = 0',
                    [time(), $row['uid'], (int)$u['id'], $acc])->rowCount() !== 1) {
                throw new Refuse('care_gone');
            }
            $rows[] = $row;
            Logs::write('care', 'UNIQUE MAP DROP | ' . Logs::who($acc) . ' | ' . Logs::item($row) . ' [' . $row['uid'] . ']');
        }
        if ($rows) {
            Dbg::log('st', 'care_unique', ['u' => $acc, 'n' => count($rows),
                'got' => Dbg::q(implode(',', array_map(static fn(array $x): string => $x['type'] . ':' . $x['item_key'], $rows)))]);
        }
        return $rows;
    }

    /** the ready admin gifts into his inventory (in the Claim's transaction): the new rows */
    private static function claimGifts(PDO $pdo, int $acc): array
    {
        try {
            $gifts = Db::q($pdo, 'SELECT * FROM uc_care_gift WHERE account_id = ? AND ready > 0 AND claimed = 0 ORDER BY id LIMIT 50 FOR UPDATE',
                [$acc])->fetchAll();
        } catch (PDOException) {
            return [];   // no table yet (site schema 13)
        }
        $rows = [];
        foreach ($gifts as $g) {
            if (Items::get((int)$g['type'], (string)$g['item_key']) === null) {
                continue;   // the item data no longer has it: it stays waiting
            }
            $row = Admin::insertRow($pdo, $acc, Admin::giftRow($g));
            if (Db::q($pdo, 'UPDATE uc_care_gift SET claimed = ?, uid = ? WHERE id = ? AND account_id = ? AND claimed = 0',
                    [time(), $row['uid'], (int)$g['id'], $acc])->rowCount() !== 1) {
                throw new Refuse('care_gone');
            }
            $rows[] = $row;
            Logs::write('care', 'ADMIN GIFT | ' . Logs::who($acc) . ' | ' . Logs::item($row) . ' [' . $row['uid'] . '] | from ' . Logs::who((int)$g['admin']));
        }
        return $rows;
    }

    /**
     * Store > Home: the XP rank + its Care Package - the waiting package / drop (claimed through the drop window), else
     * the last claimed Care Package with CLAIMED on the items the player took ("picked"; older packages show no marks)
     */
    public static function home(int $acc): array
    {
        $out = ['xp' => Xp::of($acc), 'wait' => null, 'last' => null];
        $w = self::state($acc);
        if ($w !== null) {
            $out['wait'] = ['id' => $w['id'], 'kind' => $w['kind'], 'rank' => $w['rank'], 'name' => $w['name'], 'picks' => $w['picks'],
                'items' => array_values(array_filter($w['items'])), 'left' => $w['left']];
            return $out;
        }
        try {
            $r = Db::one('SELECT id, rank_at, offer, picks, picked, claimed FROM uc_care WHERE account_id = ? AND claimed > 0 AND rank_at > 0
                ORDER BY id DESC LIMIT 1', [$acc]);
        } catch (Throwable) {
            return $out;   // no table / no picked column yet
        }
        if ($r !== null) {
            $items = [];
            foreach (self::offer($acc, (string)$r['offer']) as $o) {
                $items[] = Items::view($o['row']);
            }
            $picked = [];
            foreach (explode(',', (string)$r['picked']) as $p) {
                if ($p !== '' && ctype_digit($p) && (int)$p < count($items)) {
                    $picked[] = (int)$p;
                }
            }
            $rank = min(Xp::RANKS, max(1, (int)$r['rank_at']));
            $out['last'] = ['id' => (int)$r['id'], 'rank' => $rank, 'name' => Xp::title($rank), 'items' => $items,
                'picked' => $picked, 'claimed' => (int)$r['claimed']];
        }
        return $out;
    }

    /**
     * the package's offered items that still exist in the item data: [['item' => data, 'wear', 'seed', 'row' => view row]]
     * (an item the data no longer has is left out of the offer)
     */
    private static function offer(int $acc, string $json): array
    {
        $out = [];
        $list = json_decode($json, true);
        foreach (is_array($list) ? array_slice($list, 0, 8) : [] as $o) {
            [$type, $key] = array_pad(explode(':', (string)($o['r'] ?? ''), 2), 2, '');
            $it = $key !== '' ? Items::get((int)$type, $key) : null;
            if ($it === null) {
                continue;
            }
            $wear = max(0.0, min(1.0, (float)($o['w'] ?? 0)));
            $seed = max(0, min(1000, (int)($o['s'] ?? 0)));
            $t = (int)$it['t'];
            $out[] = ['item' => $it, 'wear' => $wear, 'seed' => $seed,
                'row' => ['uid' => 0, 'account_id' => $acc, 'type' => $t, 'item_key' => (string)$it['k'], 'wear' => $wear, 'seed' => $seed,
                    'stattrak' => -1, 'nametag' => '', 'stickers' => '', 'charm' => '', 'slot' => '', 'locked' => 0, 'tagfixed' => 0,
                    'souvenir' => 0, 'acquired' => time()]];
        }
        return $out;
    }
}
