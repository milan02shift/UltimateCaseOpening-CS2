<?php
declare(strict_types=1);

/**
 * Invite codes:
 * - every player has one random code (ucw_ref_code, made the first time he opens his profile menu);
 * - a NEW player (first seen on the site or in the game less than referral_new_hours ago) enters a friend's code once,
 *   on the server or not: he gets referral_new_bonus on top of his start money, the friend gets referral_invite_bonus;
 * - the code's owner must be in the database longer than him (old players can not invite each other) and must not be
 *   somebody he invited himself;
 * - then the friend gets the game's ReferralMatchBonus every match they both play on the same server (the game loader,
 *   ucw_ref_match: one row per invited player per server match = paid once per match, never more by re-joining).
 */
final class Referral
{
    private const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // no 0 / O / 1 / I

    public static function on(): bool
    {
        return (bool)Cfg::get('referral_enabled', true);
    }

    public static function newHours(): int
    {
        return max(1, (int)Cfg::get('referral_new_hours', 24));
    }

    /** his code (made now when he has none) */
    public static function code(int $acc): string
    {
        $c = Db::one('SELECT code FROM ucw_ref_code WHERE account_id = ?', [$acc]);
        if ($c !== null) {
            return (string)$c['code'];
        }
        for ($try = 0; $try < 8; $try++) {
            $code = '';
            for ($i = 0; $i < 6; $i++) {
                $code .= self::ABC[random_int(0, strlen(self::ABC) - 1)];
            }
            try {
                Db::exec('INSERT INTO ucw_ref_code (account_id, code, created) VALUES (?, ?, ?)', [$acc, $code, time()]);
                return $code;
            } catch (PDOException $e) {
                // the same code exists (try another) or he got one meanwhile (another tab)
                $c = Db::one('SELECT code FROM ucw_ref_code WHERE account_id = ?', [$acc]);
                if ($c !== null) {
                    return (string)$c['code'];
                }
            }
        }
        throw new RuntimeException('referral: no free code');
    }

    /** the first time we saw him (website sign-in or the game), 0 = never */
    private static function firstSeen(PDO $pdo, int $acc): int
    {
        $t = [];
        foreach (['uc_players', 'ucw_players'] as $tb) {
            $r = Db::q($pdo, "SELECT created FROM $tb WHERE account_id = ?", [$acc])->fetch();
            if ($r && (int)$r['created'] > 0) {
                $t[] = (int)$r['created'];
            }
        }
        return $t ? min($t) : 0;
    }

    /** what his profile menu shows */
    public static function state(int $acc): array
    {
        $out = ['on' => self::on(), 'code' => '', 'invited' => 0, 'earned' => 0.0, 'by' => null, 'canEnter' => false, 'hoursLeft' => 0,
            'newBonus' => (float)Cfg::get('referral_new_bonus', 250.0), 'inviteBonus' => (float)Cfg::get('referral_invite_bonus', 25.0),
            'matchBonus' => (float)(Cfg::game('uc_referral_match_bonus') ?? '3')];
        if (!$out['on']) {
            return $out;
        }
        try {
            $out['code'] = self::code($acc);
            $out['invited'] = (int)(Db::one('SELECT COUNT(*) AS n FROM ucw_ref WHERE inviter = ?', [$acc])['n'] ?? 0);
            $out['earned'] = round((float)(Db::one("SELECT COALESCE(SUM(amount), 0) AS s FROM uc_log WHERE account_id = ?
                AND (reason LIKE 'referral_invite%' OR reason LIKE 'referral_match%')", [$acc])['s'] ?? 0), 2);
            $by = Db::one('SELECT inviter FROM ucw_ref WHERE invitee = ?', [$acc]);
            if ($by !== null) {
                $out['by'] = self::name((int)$by['inviter']);
            } else {
                $first = 0;
                Db::tx(static function (PDO $pdo) use ($acc, &$first): void {
                    $first = self::firstSeen($pdo, $acc);
                });
                $left = ($first > 0 ? $first : time()) + self::newHours() * 3600 - time();
                $out['canEnter'] = $left > 0;
                $out['hoursLeft'] = max(0, (int)ceil($left / 3600));
            }
        } catch (Throwable $e) {
            Dbg::err('referral_state', ['u' => $acc, 'msg' => Dbg::q($e->getMessage())]);   // tables not made yet (schema < 16)
            $out['on'] = false;
        }
        return $out;
    }

    /** a new player enters a friend's code, on the server or not: both get their bonus */
    public static function enter(int $acc, string $code): array
    {
        if (!self::on()) {
            throw new Refuse('ref_off');
        }
        $wait = Rate::badWait($acc, 'ref');   // wrong codes in a row = a short wait (like the coupons)
        if ($wait > 0) {
            Dbg::log('dec', 'referral', ['u' => $acc, 'why' => 'wait']);
            throw new Refuse('cpn_wait', ['secs' => $wait]);
        }
        $code = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $code) ?? '');
        $own = $code === '' || strlen($code) > 12 ? null : Db::one('SELECT account_id FROM ucw_ref_code WHERE code = ?', [$code]);
        if ($own === null) {
            Rate::bad($acc, 'ref');
            throw new Refuse('ref_code');
        }
        Rate::good($acc, 'ref');
        $inv = (int)$own['account_id'];
        if ($inv === $acc) {
            throw new Refuse('ref_self');
        }
        $newBonus = round((float)Cfg::get('referral_new_bonus', 250.0), 2);
        $invBonus = round((float)Cfg::get('referral_invite_bonus', 25.0), 2);
        $r = Db::tx(static function (PDO $pdo) use ($acc, $inv, $newBonus, $invBonus): array {
            // both rows locked (lower id first, like trade) - two tabs / two codes at once can not both pass
            Db::q($pdo, 'SELECT account_id FROM uc_players WHERE account_id IN (?, ?) ORDER BY account_id FOR UPDATE',
                [min($acc, $inv), max($acc, $inv)])->fetchAll();
            if (Db::q($pdo, 'SELECT inviter FROM ucw_ref WHERE invitee = ? FOR UPDATE', [$acc])->fetch()) {
                return ['refuse' => 'ref_done'];                       // one code per player, ever
            }
            $now = time();
            $mine = self::firstSeen($pdo, $acc);
            if ($mine > 0 && $mine < $now - self::newHours() * 3600) {
                return ['refuse' => 'ref_old', 'info' => ['h' => self::newHours()]];   // only a new player
            }
            $his = self::firstSeen($pdo, $inv);
            if ($his === 0 || ($mine > 0 && $his >= $mine)) {
                return ['refuse' => 'ref_newer'];                      // the friend must be here longer than him
            }
            $back = Db::q($pdo, 'SELECT inviter FROM ucw_ref WHERE invitee = ?', [$inv])->fetch();
            if ($back && (int)$back['inviter'] === $acc) {
                return ['refuse' => 'ref_self'];                       // not the code of somebody he invited
            }
            // ONE invite per player, website or Discord, whichever came first: invited with a Discord link already = no code here
            if (Db::q($pdo, 'SELECT 1 FROM ucw_dc_ref WHERE invitee = ?', [$acc])->fetch()) {
                return ['refuse' => 'ref_discord'];
            }
            if (Db::q($pdo, 'SELECT 1 FROM ucw_dc_ref WHERE invitee = ? AND inviter = ?', [$inv, $acc])->fetch()) {
                return ['refuse' => 'ref_self'];                       // he invited that player on Discord himself
            }
            Db::q($pdo, 'INSERT INTO ucw_ref (invitee, inviter, created) VALUES (?, ?, ?)', [$acc, $inv, $now]);
            $bal = Money::credit($pdo, $acc, $newBonus, 'referral_new [' . $inv . ']');
            Money::credit($pdo, $inv, $invBonus, 'referral_invite [' . $acc . ']');
            Sync::bump($pdo, $acc);
            Sync::bump($pdo, $inv);
            return ['balance' => round($bal, 2)];
        });
        if (isset($r['refuse'])) {
            Dbg::log('dec', 'referral', ['u' => $acc, 'inv' => $inv, 'why' => $r['refuse']]);
            throw new Refuse((string)$r['refuse'], (array)($r['info'] ?? []));
        }
        Logs::write('admin', 'REFERRAL | ' . Logs::who($acc) . ' entered the code of ' . Logs::who($inv) . ' | +$' . number_format($newBonus, 2)
            . ' / +$' . number_format($invBonus, 2));
        Dbg::log('st', 'referral', ['u' => $acc, 'inv' => $inv, 'new' => $newBonus, 'invite' => $invBonus]);
        return $r + ['ref' => self::state($acc)];
    }

    /** Activity page tab "Invites": who brought the most new players; matches played with them + money earned with invites.
     *  Website codes and Discord links are counted apart and sorted by both together. Every player with a website code
     *  or a linked Discord is listed, with 0 too */
    public static function top(int $limit = 50): array
    {
        try {
            // the last 2 parts: everybody who CAN invite (a website code / a linked Discord) is listed, 0 too
            $rows = Db::all('SELECT x.acc, SUM(x.site) AS site, SUM(x.dc) AS dc, SUM(x.site) + SUM(x.dc) AS invited, MIN(x.first) AS first,
                    COALESCE(NULLIF(w.name, \'\'), p.name, \'\') AS name, COALESCE(w.avatar, \'\') AS avatar
                FROM (SELECT inviter AS acc, 1 AS site, 0 AS dc, created AS first FROM ucw_ref
                      UNION ALL SELECT inviter, 0, 1, created FROM ucw_dc_ref
                      UNION ALL SELECT account_id, 0, 0, created FROM ucw_ref_code
                      UNION ALL SELECT account_id, 0, 0, linked FROM ucw_dc_link) x
                LEFT JOIN ucw_players w ON w.account_id = x.acc LEFT JOIN uc_players p ON p.account_id = x.acc
                GROUP BY x.acc, w.name, p.name, w.avatar ORDER BY invited DESC, first ASC, x.acc LIMIT ' . max(1, min(200, $limit)));
            if (!$rows) {
                return [];
            }
            $ids = array_map(static fn(array $r): int => (int)$r['acc'], $rows);
            $ph = implode(',', array_fill(0, count($ids), '?'));
            $m = [];
            foreach (['ucw_ref_match', 'ucw_dc_ref_match'] as $tb) {
                foreach (Db::all("SELECT inviter, COUNT(*) AS n FROM $tb WHERE inviter IN ($ph) GROUP BY inviter", $ids) as $x) {
                    $m[(int)$x['inviter']] = ($m[(int)$x['inviter']] ?? 0) + (int)$x['n'];
                }
            }
            $e = [];
            foreach (Db::all("SELECT account_id, SUM(amount) AS s FROM uc_log WHERE account_id IN ($ph)
                    AND (reason LIKE 'referral_invite%' OR reason LIKE 'referral_match%' OR reason LIKE 'discord_invite%'
                    OR reason LIKE 'discord_match%') GROUP BY account_id", $ids) as $x) {
                $e[(int)$x['account_id']] = round((float)$x['s'], 2);
            }
            return array_map(static fn(array $r): array => ['acc' => (int)$r['acc'],
                'name' => (string)$r['name'] !== '' ? (string)$r['name'] : '#' . (int)$r['acc'], 'avatar' => (string)$r['avatar'],
                'invited' => (int)$r['invited'], 'site' => (int)$r['site'], 'dc' => (int)$r['dc'],
                'matches' => $m[(int)$r['acc']] ?? 0, 'earned' => $e[(int)$r['acc']] ?? 0.0], $rows);
        } catch (Throwable $e) {
            Dbg::err('referral_top', ['msg' => Dbg::q($e->getMessage())]);
            return [];
        }
    }

    private static function name(int $acc): string
    {
        $o = Online::of($acc);
        if ($o !== null && (string)$o['name'] !== '') {
            return (string)$o['name'];
        }
        foreach (['ucw_players', 'uc_players'] as $tb) {
            $n = (string)(Db::one("SELECT name FROM $tb WHERE account_id = ?", [$acc])['name'] ?? '');
            if ($n !== '') {
                return $n;
            }
        }
        return 'Player ' . $acc;
    }
}
