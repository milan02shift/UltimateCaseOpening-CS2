<?php
declare(strict_types=1);

/**
 * Community market: table uc_market, listing = uc_items locked 1 + unequipped for good; whole cents, min $0.03, fee 15
 * % floored (min 1 cent, the seller keeps >= 1 cent), the seller is paid at once even when offline. A buy is ONE
 * transaction (claim listing -> charge -> move -> payout).
 */
final class Market
{
    public static function fee(): float
    {
        return (float)Cfg::get('market_fee', 0.15);
    }

    public static function minCents(): int
    {
        return (int)round((float)Cfg::get('market_min_price', 0.03) * 100);
    }

    public static function maxCents(): int
    {
        return (int)round((float)Cfg::get('market_max_price', 1000000) * 100);
    }

    /** seller payout in cents: $0.03 -> 2, $1.00 -> 85, $12.50 -> 1063 */
    public static function payoutCents(int $c): int
    {
        $fee = self::fee();
        if ($fee <= 0 || $c <= 1) {
            return $c;
        }
        $f = (int)floor($c * $fee + 0.0001);
        $f = max(1, min($c - 1, $f));
        return $c - $f;
    }

    /** put a row on the market */
    public static function list(int $acc, int $uid, int $cents): int
    {
        Online::need($acc);
        if ($cents < self::minCents() || $cents > self::maxCents()) {
            throw new Refuse('price', ['min' => self::minCents(), 'max' => self::maxCents()]);
        }
        return Db::tx(static function (PDO $pdo) use ($acc, $uid, $cents): int {
            $r = Db::q($pdo, 'SELECT ' . Inv::ROWS . ' FROM uc_items WHERE uid = ? AND account_id = ? FOR UPDATE', [$uid, $acc])->fetch();
            if (!$r) {
                throw new Refuse('gone');
            }
            if ((int)$r['locked'] !== 0) {
                throw new Refuse(Inv::lockWhy((int)$r['locked']));
            }
            $it = Items::get((int)$r['type'], (string)$r['item_key']);
            if ($it === null || (int)($it['marketable'] ?? 1) === 0) {
                throw new Refuse('not_marketable');
            }
            Db::q($pdo, "UPDATE uc_items SET locked = 1, slot = '' WHERE uid = ? AND account_id = ?", [$uid, $acc]);
            Inv::unequipUid($pdo, $acc, $uid);
            $name = (string)(Db::q($pdo, 'SELECT name FROM uc_players WHERE account_id = ?', [$acc])->fetch()['name'] ?? '');
            $name = mb_substr(preg_replace('/[\x00-\x1f\x7f]/', ' ', $name), 0, 64);
            Db::q($pdo, 'INSERT INTO uc_market (uid, seller_id, seller_name, price, listed_at) VALUES (?, ?, ?, ?, ?)',
                [$uid, $acc, $name, sprintf('%.2F', $cents / 100), time()]);
            $id = (int)$pdo->lastInsertId();
            Sync::bump($pdo, $acc);
            Logs::write('market', 'LIST | ' . Logs::who($acc) . ' | ' . Logs::item($r) . ' | for $' . number_format($cents / 100, 2, '.', ''));
            Discord::market($pdo, 'listed', $acc, $r, $cents, null, 0);
            return $id;
        });
    }

    /** take a listing back (stays unequipped) */
    public static function cancel(int $acc, int $id): void
    {
        Online::need($acc);
        Db::tx(static function (PDO $pdo) use ($acc, $id): void {
            $l = Db::q($pdo, 'SELECT uid FROM uc_market WHERE id = ? AND seller_id = ? FOR UPDATE', [$id, $acc])->fetch();
            if (!$l || Db::q($pdo, 'DELETE FROM uc_market WHERE id = ? AND seller_id = ?', [$id, $acc])->rowCount() !== 1) {
                throw new Refuse('listing_gone');
            }
            Db::q($pdo, 'UPDATE uc_items SET locked = 0 WHERE uid = ? AND account_id = ? AND locked = 1', [(int)$l['uid'], $acc]);
            Sync::bump($pdo, $acc);
            Logs::write('market', 'UNLIST | ' . Logs::who($acc) . ' | uid ' . (int)$l['uid']);
            Discord::market($pdo, 'unlisted', $acc, ['uid' => (int)$l['uid']], 0, null, 0);
        });
    }

    /** buy a listing; $cents = the price the buyer saw (changed = refused) */
    public static function buy(int $acc, int $id, int $cents): array
    {
        Online::need($acc);
        $r = Db::tx(static function (PDO $pdo) use ($acc, $id, $cents): array {
            $l = Db::q($pdo, 'SELECT m.uid, m.price, m.seller_id FROM uc_market m JOIN uc_items i ON i.uid = m.uid AND i.account_id = m.seller_id
                WHERE m.id = ? FOR UPDATE', [$id])->fetch();
            if (!$l) {
                throw new Refuse('listing_gone');
            }
            $seller = (int)$l['seller_id'];
            $price = (int)round((float)$l['price'] * 100);
            if ($seller === $acc) {
                throw new Refuse('own');
            }
            if ($cents >= 0 && $cents !== $price) {
                throw new Refuse('price_changed');
            }
            if (Db::q($pdo, 'DELETE FROM uc_market WHERE id = ?', [$id])->rowCount() !== 1) {
                throw new Refuse('listing_gone');
            }
            Money::charge($pdo, $acc, $price / 100, 'market_buy');
            $uid = (int)$l['uid'];
            $row = Db::q($pdo, 'SELECT ' . Inv::ROWS . ' FROM uc_items WHERE uid = ? AND account_id = ?', [$uid, $seller])->fetch();
            // name tag / stickers / wear / seed kept, StatTrak counter back to 0 (stays StatTrak)
            $n = Db::q($pdo, "UPDATE uc_items SET account_id = ?, slot = '', locked = 0,
                stattrak = CASE WHEN stattrak >= 0 THEN 0 ELSE stattrak END WHERE uid = ? AND account_id = ?", [$acc, $uid, $seller])->rowCount();
            if ($n !== 1 || !$row) {
                throw new Refuse('listing_gone');
            }
            Inv::unequipUid($pdo, $seller, $uid);
            $pay = self::payoutCents($price);
            Money::credit($pdo, $seller, $pay / 100, 'market_sale');
            Sync::bump($pdo, $acc);
            Sync::bump($pdo, $seller);
            Logs::write('market', 'BUY | ' . Logs::who($acc) . ' from ' . Logs::who($seller) . ' | ' . Logs::item($row) . ' | $'
                . number_format($price / 100, 2, '.', '') . ' (seller got $' . number_format($pay / 100, 2, '.', '') . ')');
            Discord::market($pdo, 'bought', $seller, $row, $price, $acc, $pay);
            // the seller is told: game chat (loader, kind "sold") + a note on any open page of the site
            Sync::announce($pdo, 'sold', $seller, $row, $pay / 100, Sync::nameOf($pdo, $acc));
            return ['uid' => $uid, 'price' => $price, 'seller' => $seller];
        });
        Push::send('note', [$r['seller']]);
        return $r;
    }

    /** listings sent per page: the whole market (up to 5000 listings) would be too much for every visitor */
    public const PAGE = 60;

    /**
     * One page of the Buy list: search + sort on the server, only the page is built and sent.
     * $q = words of name / name tag / grade / wear (all must match), $sort new|cheap|dear. -> ['rows', 'total']
     */
    public static function page(?int $me, string $q, string $sort, int $offset): array
    {
        self::sweep();
        $rows = Db::all('SELECT m.id, m.price, m.listed_at, i.type, i.item_key, i.nametag, i.wear
            FROM uc_market m JOIN uc_items i ON i.uid = m.uid AND i.account_id = m.seller_id');
        $words = preg_split('/\s+/', mb_strtolower(trim(mb_substr($q, 0, 40))), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $hit = [];
        foreach ($rows as $r) {
            $it = Items::get((int)$r['type'], (string)$r['item_key']);
            if ($it === null) {
                continue;
            }
            if ($words) {
                $txt = mb_strtolower($it['name'] . ' ' . $r['nametag'] . ' ' . Items::rarityLabel($it)
                    . (Items::hasWear($it) ? ' ' . Items::WEAR_NAMES[Items::wearGrade((float)$r['wear'])] : ''));
                foreach ($words as $w) {
                    if (!str_contains($txt, $w)) {
                        continue 2;
                    }
                }
            }
            $hit[] = [(int)$r['id'], (int)round((float)$r['price'] * 100), (int)$r['listed_at']];
        }
        usort($hit, match ($sort) {
            'cheap' => static fn($a, $b) => $a[1] <=> $b[1] ?: $b[2] <=> $a[2] ?: $b[0] <=> $a[0],
            'dear' => static fn($a, $b) => $b[1] <=> $a[1] ?: $b[2] <=> $a[2] ?: $b[0] <=> $a[0],
            default => static fn($a, $b) => $b[2] <=> $a[2] ?: $b[0] <=> $a[0],
        });
        $ids = array_column(array_slice($hit, max(0, $offset), self::PAGE), 0);
        return ['rows' => self::views($ids, $me, null), 'total' => count($hit)];
    }

    /** every listing of one seller, newest first */
    public static function mine(int $acc): array
    {
        return self::views([], $acc, $acc);
    }

    /** listing views of these ids in this order (or every listing of $seller, newest first) */
    private static function views(array $ids, ?int $me, ?int $seller): array
    {
        if ($seller === null && !$ids) {
            return [];
        }
        $sql = 'SELECT m.id, m.price, m.seller_id, m.seller_name, m.listed_at, i.uid, i.type, i.item_key, i.wear, i.seed,
            i.stattrak, i.nametag, i.stickers, i.locked, i.tagfixed, i.souvenir, i.charm, i.acquired
            FROM uc_market m JOIN uc_items i ON i.uid = m.uid AND i.account_id = m.seller_id WHERE ';
        $rows = $seller !== null
            ? Db::all($sql . 'm.seller_id = ? ORDER BY m.listed_at DESC, m.id DESC', [$seller])
            : Db::all($sql . 'm.id IN (' . implode(',', array_fill(0, count($ids), '?')) . ')', $ids);
        $out = [];
        foreach ($rows as $r) {
            $v = Items::view($r);
            if ($v === null) {
                continue;
            }
            $v['locked'] = 0;
            $out[(int)$r['id']] = ['id' => (int)$r['id'], 'price' => (int)round((float)$r['price'] * 100), 'seller' => (string)$r['seller_id'],
                'seller_name' => (string)$r['seller_name'], 'at' => (int)$r['listed_at'], 'mine' => $me !== null && (int)$r['seller_id'] === $me,
                'item' => $v];
        }
        if ($seller !== null) {
            return array_values($out);
        }
        $sorted = [];
        foreach ($ids as $id) {
            if (isset($out[$id])) {
                $sorted[] = $out[$id];
            }
        }
        return $sorted;
    }

    /**
     * Clean up now and then: listings whose row the seller no longer has are removed. Market locks without a listing
     * are NOT freed here (a listing being written in another request could lose its lock) - the site lists in one
     * transaction, so it never leaves such a lock; old ones: Market::freeOrphans() from the CLI.
     */
    private static function sweep(): void
    {
        if (random_int(1, 20) !== 1) {
            return;
        }
        Db::exec('DELETE FROM uc_market WHERE NOT EXISTS (SELECT 1 FROM uc_items WHERE uc_items.uid = uc_market.uid
            AND uc_items.account_id = uc_market.seller_id)');
    }

    /** CLI / install only: free market locks that have no listing */
    public static function freeOrphans(): int
    {
        return Db::exec('UPDATE uc_items SET locked = 0 WHERE locked = 1 AND uid NOT IN (SELECT uid FROM uc_market)');
    }
}
