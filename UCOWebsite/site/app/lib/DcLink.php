<?php
declare(strict_types=1);

/**
 * Discord <-> game <-> website link:
 * - a random code (10 min) made on one side, typed on the other: game "!dcverify" / website -> Discord "/verify CODE";
 *   Discord "/verify" -> game "!dcverify CODE" / website. One Discord account per game account and back.
 * - linked = Discord role "UCO Verified" (the bot) + while the player is on our Discord: kill money +x0.5 (game loader)
 *   and +1 random case with the drop windows of matches that end 00:00 - 07:59 (Care). Leaving the Discord stops that,
 *   coming back starts it again.
 * - a plain link = NO money (discord_verify_bonus 0), only x0.5 + the Discord case. MONEY = the invite system: a player
 *   who came with a friend's invite link that counts gets discord_invited_bonus ($100) ONCE per game account and once
 *   per Discord account, ever (ucw_dc_bonus).
 * - invites: only a linked player gets an invite link (/invite). A Discord account counts for the link it FIRST joined
 *   with (ucw_dc_member). It counts when that friend links his game (so a fake Discord account brings nothing) and:
 *   not the inviter himself; ONE invite per player, website OR Discord, whichever came first (Referral::enter refuses a
 *   code after a Discord invite); not the player who invited the inviter on the website. Then the inviter gets
 *   discord_invite_bonus ($3) at once and the game's per-match invite bonus ($3) every match they play together (game
 *   loader, ucw_dc_ref_match).
 */
final class DcLink
{
    private const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // no 0 / O / 1 / I
    public const CODE_TTL = 600;
    public const SIDE_GAME = 1;      // made in the game / on the website, typed in Discord
    public const SIDE_DISCORD = 2;   // made in Discord, typed in the game / on the website

    public static function verifyBonus(): float
    {
        return round(max(0.0, (float)Cfg::get('discord_verify_bonus', 0.0)), 2);   // a plain link = x0.5 kill money + the Discord case, no money by default
    }

    public static function invitedBonus(): float
    {
        return round(max(0.0, (float)Cfg::get('discord_invited_bonus', 100.0)), 2);
    }

    public static function inviteBonus(): float
    {
        return round(max(0.0, (float)Cfg::get('discord_invite_bonus', 3.0)), 2);
    }

    public static function matchBonus(): float
    {
        return round((float)(Cfg::game('uc_referral_match_bonus') ?? '3'), 2);
    }

    public static function killX(): float
    {
        return (float)(Cfg::game('uc_discord_kill_bonus') ?? (string)Care::DISCORD_KILL_X);
    }

    /** a new code (an older one of the same player is replaced) */
    private static function newCode(int $side, int $acc, string $did, string $dname): string
    {
        $now = time();
        Db::exec('DELETE FROM ucw_dc_code WHERE made < ?', [$now - self::CODE_TTL]);
        if ($side === self::SIDE_GAME) {
            Db::exec('DELETE FROM ucw_dc_code WHERE side = ? AND account_id = ?', [$side, $acc]);
        } else {
            Db::exec('DELETE FROM ucw_dc_code WHERE side = ? AND discord_id = ?', [$side, $did]);
        }
        for ($try = 0; $try < 8; $try++) {
            $code = '';
            for ($i = 0; $i < 6; $i++) {
                $code .= self::ABC[random_int(0, strlen(self::ABC) - 1)];
            }
            try {
                Db::exec('INSERT INTO ucw_dc_code (code, side, account_id, discord_id, dname, made) VALUES (?, ?, ?, ?, ?, ?)',
                    [$code, $side, $acc, $did === '' ? '0' : $did, mb_substr($dname, 0, 64), $now]);
                return $code;
            } catch (PDOException) {
                // the same code exists: try another
            }
        }
        throw new RuntimeException('discord: no free code');
    }

    /** website / game side: a code he types in Discord (/verify CODE) */
    public static function gameCode(int $acc): string
    {
        if (self::linkOf($acc) !== null) {
            throw new Refuse('dc_linked');
        }
        return self::newCode(self::SIDE_GAME, $acc, '', '');
    }

    /** Discord side (/verify without a code): a code he types in the game (!dcverify CODE) or on the website */
    public static function discordCode(string $did, string $dname): string
    {
        return self::newCode(self::SIDE_DISCORD, 0, $did, $dname);
    }

    private static function clean(string $code): string
    {
        $c = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $code) ?? '');
        return strlen($c) > 12 ? '' : $c;
    }

    /** game (!dcverify CODE, through the bot) or website: a code made in Discord */
    public static function linkByCode(int $acc, string $code, string $via): array
    {
        $code = self::clean($code);
        $c = $code === '' ? null : Db::one('SELECT side, discord_id, dname, made FROM ucw_dc_code WHERE code = ?', [$code]);
        if ($c === null || (int)$c['made'] < time() - self::CODE_TTL) {
            throw new Refuse('dc_code');
        }
        if ((int)$c['side'] !== self::SIDE_DISCORD) {
            throw new Refuse('dc_code_side');   // his own game code: that one goes into Discord
        }
        return self::complete($acc, (string)$c['discord_id'], (string)$c['dname'], $via, $code);
    }

    /** Discord (/verify CODE): a code made in the game / on the website */
    public static function verifyFromDiscord(string $did, string $dname, string $code): array
    {
        $code = self::clean($code);
        $c = $code === '' ? null : Db::one('SELECT side, account_id, made FROM ucw_dc_code WHERE code = ?', [$code]);
        if ($c === null || (int)$c['made'] < time() - self::CODE_TTL) {
            throw new Refuse('dc_code');
        }
        if ((int)$c['side'] !== self::SIDE_GAME) {
            throw new Refuse('dc_code_side');   // his own Discord code: that one goes into the game
        }
        return self::complete((int)$c['account_id'], $did, $dname, 'discord', $code);
    }

    /**
     * The link itself, one transaction: the link row, the verify money (once ever), a counted invite (+ the inviter's
     * money), chat lines for the game. Refuse dc_same / dc_acc_taken / dc_dc_taken.
     * @return array{acc:int, dname:string, bonus:float, invitedBy:int, inviteBonus:float}
     */
    public static function complete(int $acc, string $did, string $dname, string $via, string $code = ''): array
    {
        if ($acc <= 0 || !preg_match('/^[1-9]\d{5,19}$/', $did)) {
            throw new Refuse('dc_code');
        }
        $verify = self::verifyBonus();
        $invited = self::invitedBonus();
        $invBonus = self::inviteBonus();
        $r = Db::tx(static function (PDO $pdo) use ($acc, $did, $dname, $code, $verify, $invited, $invBonus): array {
            $now = time();
            foreach (Db::q($pdo, 'SELECT account_id, discord_id FROM ucw_dc_link WHERE account_id = ? OR discord_id = ? FOR UPDATE', [$acc, $did])->fetchAll() as $x) {
                if ((int)$x['account_id'] === $acc && (string)$x['discord_id'] === $did) {
                    return ['refuse' => 'dc_same'];
                }
                return ['refuse' => (int)$x['account_id'] === $acc ? 'dc_acc_taken' : 'dc_dc_taken'];
            }
            Db::q($pdo, 'INSERT INTO ucw_dc_link (account_id, discord_id, dname, linked, in_guild, role, changed) VALUES (?, ?, ?, ?, 1, 0, ?)',
                [$acc, $did, mb_substr($dname, 0, 64), $now, $now]);
            // the link he FIRST joined our Discord with (bot, ucw_dc_member) - does it count?
            $m = Db::q($pdo, 'SELECT inviter FROM ucw_dc_member WHERE discord_id = ? FOR UPDATE', [$did])->fetch();
            $inviter = $m ? (int)$m['inviter'] : 0;
            $counts = false;
            $why = 'none';
            if ($inviter > 0) {
                $why = 'ok';
                if ($inviter === $acc) {
                    $why = 'self';
                } elseif (Db::q($pdo, 'SELECT 1 FROM ucw_ref WHERE invitee = ?', [$acc])->fetch()) {
                    $why = 'site_invited';  // one invite per player, website or Discord
                } elseif (Db::q($pdo, 'SELECT 1 FROM ucw_ref WHERE invitee = ? AND inviter = ?', [$inviter, $acc])->fetch()) {
                    $why = 'site_pair';     // he invited his inviter on the website: two players can not invite each other
                } elseif (Db::q($pdo, 'SELECT 1 FROM ucw_dc_ref WHERE invitee = ? FOR UPDATE', [$acc])->fetch()) {
                    $why = 'counted';       // one inviter per player, ever
                } elseif (!Db::q($pdo, 'SELECT 1 FROM ucw_dc_link WHERE account_id = ?', [$inviter])->fetch()) {
                    $why = 'inviter_unlinked';
                } else {
                    Db::q($pdo, 'INSERT INTO ucw_dc_ref (invitee, inviter, discord_id, created) VALUES (?, ?, ?, ?)', [$acc, $inviter, $did, $now]);
                    $counts = true;
                }
            }
            // the money of the invited player ($100; a plain link = $0): once per game account AND per Discord account,
            // ever
            $amount = $counts ? $invited : $verify;
            $paid = $amount > 0 && Db::q($pdo, 'INSERT IGNORE INTO ucw_dc_bonus (account_id, discord_id, amount, paid) VALUES (?, ?, ?, ?)',
                [$acc, $did, $amount, $now])->rowCount() === 1;
            $bonus = 0.0;
            if ($paid) {
                Money::credit($pdo, $acc, $amount, $counts ? 'discord_invited [' . $inviter . ']' : 'discord_verify');
                $bonus = $amount;
            }
            $ib = 0.0;
            if ($counts && $invBonus > 0) {
                Money::credit($pdo, $inviter, $invBonus, 'discord_invite [' . $acc . ']');
                $ib = $invBonus;
                Sync::bump($pdo, $inviter);
            }
            Db::q($pdo, 'DELETE FROM ucw_dc_code WHERE code = ? OR (side = ? AND account_id = ?) OR (side = ? AND discord_id = ?)',
                [$code, self::SIDE_GAME, $acc, self::SIDE_DISCORD, $did]);
            Sync::bump($pdo, $acc);
            // why a friend's link did not count - said to both
            $note = self::noteFor($why);
            // the game: chat line + kill money x0.5 from now on (loader: "dclinked"); the inviter's line
            $kx = rtrim(rtrim(number_format(self::killX(), 2, '.', ''), '0'), '.');
            // (ucw_announce.source = 96 characters: the note is its own line)
            Sync::line($pdo, 'dclinked', $acc, '', mb_substr($dname, 0, 64),
                ($bonus > 0 ? '+' . Money::show($bonus) . ', ' : '') . 'kill money +x' . $kx . ' + the Discord case while you are on our Discord');
            if ($note !== '') {
                Sync::line($pdo, 'dcnote', $acc, '', '', $note);
            }
            if ($counts) {
                Sync::line($pdo, 'dcinvited', $inviter, '', Sync::nameOf($pdo, $acc), $ib > 0 ? '+' . Money::show($ib) : '');
            } elseif ($inviter > 0 && $inviter !== $acc && $note !== '') {
                Sync::line($pdo, 'dcnote', $inviter, '', Sync::nameOf($pdo, $acc), self::noteForInviter($why));
            }
            return ['acc' => $acc, 'dname' => $dname, 'bonus' => $bonus, 'invitedBy' => $counts ? $inviter : 0, 'inviteBonus' => $ib,
                'inviteWhy' => $why, 'paidBefore' => !$paid, 'note' => $note, 'inviter' => $inviter];
        });
        if (isset($r['refuse'])) {
            Dbg::log('dec', 'dc_link', ['u' => $acc, 'why' => $r['refuse']]);
            throw new Refuse((string)$r['refuse']);
        }
        Logs::write('admin', 'DISCORD LINK | ' . Logs::who($acc) . ' | Discord ' . $dname . ' (' . $did . ') via ' . $via . ' | '
            . ($r['bonus'] > 0 ? '+$' . number_format($r['bonus'], 2) : ($r['paidBefore'] ? 'no money (paid once before)' : 'no money'))
            . ($r['invitedBy'] > 0 ? ' | invited by ' . Logs::who($r['invitedBy']) . ' +$' . number_format($r['inviteBonus'], 2)
                : ($r['inviteWhy'] !== 'none' ? ' | invite not counted: ' . $r['inviteWhy'] : '')));
        Dbg::log('st', 'dc_link', ['u' => $acc, 'via' => $via, 'bonus' => $r['bonus'], 'inv' => $r['invitedBy'], 'why' => $r['inviteWhy']]);
        Push::send('inv', [$acc]);
        return $r;
    }

    /** a refusal said in Discord / the game chat (the website has the same texts in site.js) */
    public static function text(string $why): string
    {
        return match ($why) {
            'dc_code' => 'That code is wrong or older than 10 minutes - make a new one.',
            'dc_code_side' => 'That is a code for the other side: a game / website code goes into Discord (/verify CODE), a Discord code into the game (!dcverify CODE) or the website.',
            'dc_same' => 'You are already linked.',
            'dc_linked' => 'Your Discord is already linked.',
            'dc_acc_taken' => 'This game account is already linked to another Discord account.',
            'dc_dc_taken' => 'This Discord account is already linked to another game account.',
            default => 'That did not work (' . $why . ').',
        };
    }

    /** the joined player: why his friend's Discord link brought nothing ('' = it counted / there was none). Also a game
     *  chat line: at most 96 characters (ucw_announce.source) */
    public static function noteFor(string $why): string
    {
        return match ($why) {
            'site_invited' => 'You were already invited on the website - the Discord invite does not count.',
            'site_pair' => 'You invited that player on the website - his Discord link does not count.',
            'counted' => 'You were already invited on Discord before - one invite per player.',
            'self' => 'That was your own invite link.',
            default => '',
        };
    }

    /** the inviter (game chat, after his friend's name; at most 96 characters): why the friend brought nothing */
    private static function noteForInviter(string $why): string
    {
        return match ($why) {
            'site_invited' => 'joined with your Discord link, but was already invited on the website.',
            'site_pair' => 'joined with your Discord link, but he invited you on the website.',
            'counted' => 'joined with your Discord link, but was invited on Discord before.',
            default => '',
        };
    }

    /** a refusal as a game chat line (!dcverify CODE; at most 96 characters) */
    public static function gameText(string $why): string
    {
        return match ($why) {
            'dc_code' => 'Wrong code or older than 10 min - get a new one with /verify in our Discord.',
            'dc_code_side' => 'That code goes into Discord (/verify CODE) - here goes the code Discord gave you.',
            'dc_same', 'dc_linked' => 'Your Discord is already linked.',
            'dc_acc_taken' => 'Your game account is already linked to another Discord account.',
            'dc_dc_taken' => 'That Discord account is already linked to another game account.',
            default => 'That did not work (' . $why . ').',
        };
    }

    /** his link row, null = not linked (also when the tables are not made yet) */
    public static function linkOf(int $acc): ?array
    {
        try {
            return Db::one('SELECT discord_id, dname, linked, in_guild FROM ucw_dc_link WHERE account_id = ?', [$acc]);
        } catch (Throwable) {
            return null;
        }
    }

    /** linked AND on our Discord now (x0.5 kill money + the Discord case of the drop windows) */
    public static function active(int $acc): bool
    {
        $l = self::linkOf($acc);
        return $l !== null && (int)$l['in_guild'] === 1;
    }

    /** Home: the Discord card under the CS2 / Steam group cards; on = the bot is set up and on our server. $acc null =
     *  signed out. */
    public static function homeCard(?int $acc): array
    {
        $st = DcBot::status();
        $sv = is_array($st['server'] ?? null) ? $st['server'] : [];
        $url = trim((string)Cfg::get('discord_url', ''));
        $out = ['on' => !empty($st['set']) && (string)($sv['name'] ?? '') !== '', 'name' => (string)($sv['name'] ?? ''),
            'icon' => (string)($sv['icon'] ?? ''), 'members' => (int)($sv['members'] ?? 0), 'online' => (int)($sv['online'] ?? 0),
            'url' => $url !== '' ? $url : (string)($sv['join'] ?? ''), 'killX' => self::killX(), 'signedIn' => $acc !== null,
            'linked' => false, 'inGuild' => false, 'dname' => ''];
        if ($acc !== null && $out['on'] && ($l = self::linkOf($acc)) !== null) {
            $out['linked'] = true;
            $out['inGuild'] = (int)$l['in_guild'] === 1;
            $out['dname'] = (string)$l['dname'];
        }
        return $out;
    }

    public static function state(int $acc): array
    {
        $bot = DcBot::status();
        $out = ['on' => $bot['set'], 'linked' => false, 'name' => '', 'inGuild' => false, 'invited' => 0, 'url' => (string)Cfg::get('discord_url', ''),
            'verifyBonus' => self::verifyBonus(), 'invitedBonus' => self::invitedBonus(), 'inviteBonus' => self::inviteBonus(),
            'matchBonus' => self::matchBonus(), 'killX' => self::killX(), 'paid' => false];
        $l = self::linkOf($acc);
        if ($l !== null) {
            $out['linked'] = true;
            $out['name'] = (string)$l['dname'];
            $out['inGuild'] = (int)$l['in_guild'] === 1;
        }
        try {
            $out['invited'] = (int)(Db::one('SELECT COUNT(*) AS n FROM ucw_dc_ref WHERE inviter = ?', [$acc])['n'] ?? 0);
            $out['paid'] = Db::one('SELECT 1 AS x FROM ucw_dc_bonus WHERE account_id = ?', [$acc]) !== null;
        } catch (Throwable) {
            $out['on'] = false;   // tables not made yet (schema < 19)
        }
        return $out;
    }
}
