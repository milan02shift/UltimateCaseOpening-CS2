<?php
declare(strict_types=1);

/**
 * Tell the game loader that an account changed (money / items / equip / !lo): ucw_sync.rev + 1 in the SAME
 * transaction as the change; the loader polls it every few seconds and re-reads that player live.
 */
final class Sync
{
    public static function bump(PDO $pdo, int $acc): void
    {
        if ($acc <= 0) {
            return;
        }
        Db::q($pdo, 'INSERT INTO ucw_sync (account_id, rev) VALUES (?, 1) ON DUPLICATE KEY UPDATE rev = rev + 1', [$acc]);
    }

    /**
     * Chat line for the game: the loader prints open / tradeup / gift rows on the server the player is on (+ the item
     * sound). $row = the new uc_items row (type, item_key, wear, stattrak, uid).
     */
    /** $delay = seconds the game waits before the chat line (case open: the reel on the site must stop first);
     *  $at = that moment as a stamp (one stamp for every case of one opening - Econ::open) */
    public static function announce(PDO $pdo, string $kind, int $acc, array $row, float $value, string $source, int $delay = 0,
                                    ?int $at = null): void
    {
        $o = Online::of($acc);
        $name = (string)($o['name'] ?? '');
        if ($name === '') {
            $p = Db::q($pdo, 'SELECT name FROM uc_players WHERE account_id = ?', [$acc])->fetch();
            $name = (string)($p['name'] ?? '');
        }
        Db::q($pdo, 'INSERT INTO ucw_announce (stamp, server, account_id, kind, player, type, item_key, wear, stattrak, souvenir, value, source, uid)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [$at ?? time() + max(0, $delay), (string)($o['server'] ?? ''), $acc, $kind,
            mb_substr($name, 0, 64), (int)$row['type'], (string)$row['item_key'], (float)$row['wear'], (int)$row['stattrak'],
            (int)($row['souvenir'] ?? 0), round($value, 2), mb_substr($source, 0, 96), (int)($row['uid'] ?? 0)]);
        if (random_int(1, 50) === 1) {
            Db::q($pdo, 'DELETE FROM ucw_announce WHERE stamp < ?', [time() - 86400]);
        }
    }

    /**
     * A chat line without an item: "giftsent" (player = giver, source = gift name, printed to everybody on $server) /
     * "tradeinv" (account_id = invited player, player = inviter, uid = the trade id, printed only to him, he answers
     * !yes / !no) / "tradedone" (account_id = one side, player = the other side, source = what he got, only to him).
     * $server '' = every server.
     */
    public static function line(PDO $pdo, string $kind, int $acc, string $server, string $player, string $source, int $uid = 0): void
    {
        Db::q($pdo, 'INSERT INTO ucw_announce (stamp, server, account_id, kind, player, source, uid) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [time(), substr($server, 0, 32), $acc, $kind, mb_substr($player, 0, 64), mb_substr($source, 0, 96), $uid]);
    }

    /** a player's name: in game, else the site's Steam name, else the name in uc_players */
    public static function nameOf(PDO $pdo, int $acc): string
    {
        $n = (string)(Online::of($acc)['name'] ?? '');
        if ($n === '') {
            $n = (string)(Db::q($pdo, 'SELECT name FROM ucw_players WHERE account_id = ?', [$acc])->fetch()['name'] ?? '');
        }
        if ($n === '') {
            $n = (string)(Db::q($pdo, 'SELECT name FROM uc_players WHERE account_id = ?', [$acc])->fetch()['name'] ?? '');
        }
        return $n !== '' ? $n : '#' . $acc;
    }
}
