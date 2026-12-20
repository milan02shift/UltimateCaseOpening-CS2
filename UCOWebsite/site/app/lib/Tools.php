<?php
declare(strict_types=1);

/**
 * CS2 STORE > TOOLS: uc_items type 10 (Items::TOOL), item_key = the tool. As in CS2:
 *  - Storage Unit (casket): holds up to 1000 items, named first; items inside are not in the inventory (locked 3,
 *    uc_items.casket = the unit's uid), can not be traded or sold
 *  - Name Tag (tag): used up when it names a weapon / knife (taking the name off is free)
 *  - Sticker Slab (slab): seals one sticker into a charm (type 9 key "s<sticker kit>" = keychain 37 with the sticker);
 *    "Crack Slab and Extract Sticker" gives the sticker back
 *  - StatTrak Swap Tool (stswap): used up when two StatTrak items of one weapon swap their counters
 *  - Charm Detachment Pack (X3) (detach_pack): 3 charges (uc_items.seed = charges left); a charge takes a charm off a
 *    weapon, the charm comes back to the inventory; can not be traded or sold
 * A tool the player does not own is bought at its Store price in the same step (one click, no "buy first").
 */
final class Tools
{
    /** Store order (CS2 STORE > TOOLS) */
    public const STORE = ['casket', 'tag', 'slab', 'stswap', 'detach_pack'];
    public const INFO = [   // i18n-keys-begin (shown translated)
        'casket' => 'Holds up to 1000 items. Name it, then put items in and take them out any time. Items inside are not in your inventory.',
        'tag' => 'Gives a weapon or knife a name of your own. Used up when it is applied.',
        'slab' => 'Seals one sticker into a charm you can hang on a weapon. Crack the slab to get the sticker back.',
        'stswap' => 'Two StatTrak™ items of the same weapon swap their counters. Used up when it is applied.',
        'detach_pack' => 'Three Charm Detachments: each one takes a charm off a weapon and puts it back in your inventory.',
    ];   // i18n-keys-end
    public const CASKET_MAX = 1000;
    public const PACK_CHARGES = 3;
    public const BUY_MAX = 20;

    public static function item(string $key): ?array
    {
        return Items::get(Items::TOOL, $key);
    }

    /** Store price: site Cfg tool_prices[key], else the CS2 price in the item data */
    public static function price(string $key): float
    {
        $over = (array)Cfg::get('tool_prices', []);
        if (isset($over[$key]) && is_numeric($over[$key]) && (float)$over[$key] >= 0) {
            return round((float)$over[$key], 2);
        }
        $it = self::item($key);
        return $it === null ? 0.0 : round((float)($it['price'] ?? 0), 2);
    }

    /** key => price (the page's texts "buys one for $x") */
    public static function prices(): array
    {
        $out = [];
        foreach (self::STORE as $k) {
            $out[$k] = self::price($k);
        }
        return $out;
    }

    /** the Store's Tools tab */
    public static function store(): array
    {
        $out = [];
        foreach (self::STORE as $k) {
            $it = self::item($k);
            if ($it !== null) {
                $out[] = ['k' => $k, 'name' => (string)$it['name'], 'img' => Items::img($it), 'price' => self::price($k), 'info' => t(self::INFO[$k]) /* i18n-var */,
                    'trade' => (int)($it['tradable'] ?? 1) !== 0];
            }
        }
        return $out;
    }

    /** buy $n of a Store tool into the inventory */
    public static function buy(int $acc, string $key, int $n): int
    {
        Online::need($acc);
        $it = in_array($key, self::STORE, true) ? self::item($key) : null;
        if ($it === null) {
            throw new Refuse('bad');
        }
        $n = max(1, min(self::BUY_MAX, $n));
        $price = self::price($key);
        return Db::tx(static function (PDO $pdo) use ($acc, $key, $it, $n, $price): int {
            Money::charge($pdo, $acc, round($price * $n, 2), 'store_' . $key);
            for ($i = 0; $i < $n; $i++) {
                $row = Items::give($pdo, $acc, $it);
                if ($key === 'detach_pack') {
                    Db::q($pdo, 'UPDATE uc_items SET seed = ? WHERE uid = ? AND account_id = ?', [self::PACK_CHARGES, $row['uid'], $acc]);
                }
            }
            Sync::bump($pdo, $acc);
            Logs::write('inventory', 'STORE BUY | ' . Logs::who($acc) . ' | ' . $n . ' x ' . $it['name'] . ' $' . number_format($price * $n, 2, '.', ''));
            Dbg::log('st', 'store_buy', ['u' => $acc, 'tool' => $key, 'n' => $n]);
            return $n;
        });
    }

    /**
     * use up one of his tools of this kind inside the caller's transaction: his oldest free one goes away; he has none =
     * one is bought at the Store price. Returns the price paid (0 = his own tool).
     */
    public static function useUp(PDO $pdo, int $acc, string $key, string $why): float
    {
        $r = Db::q($pdo, 'SELECT uid FROM uc_items WHERE account_id = ? AND type = ? AND item_key = ? AND locked = 0 ORDER BY uid LIMIT 1 FOR UPDATE',
            [$acc, Items::TOOL, $key])->fetch();
        if ($r) {
            Db::q($pdo, 'DELETE FROM uc_items WHERE uid = ? AND account_id = ?', [(int)$r['uid'], $acc]);
            return 0.0;
        }
        $p = self::price($key);
        Money::charge($pdo, $acc, $p, $why);
        return $p;
    }

    /**
     * one Charm Detachment charge inside the caller's transaction: his pack with the fewest charges left loses one (gone
     * at 0); no pack = a pack is bought (3 charges, one used now, 2 stay). Returns the price paid.
     */
    public static function useCharge(PDO $pdo, int $acc): float
    {
        $r = Db::q($pdo, 'SELECT uid, seed FROM uc_items WHERE account_id = ? AND type = ? AND item_key = ? AND locked = 0 AND seed > 0
            ORDER BY seed, uid LIMIT 1 FOR UPDATE', [$acc, Items::TOOL, 'detach_pack'])->fetch();
        if ($r) {
            if ((int)$r['seed'] <= 1) {
                Db::q($pdo, 'DELETE FROM uc_items WHERE uid = ? AND account_id = ?', [(int)$r['uid'], $acc]);
            } else {
                Db::q($pdo, 'UPDATE uc_items SET seed = seed - 1 WHERE uid = ? AND account_id = ?', [(int)$r['uid'], $acc]);
            }
            return 0.0;
        }
        $p = self::price('detach_pack');
        Money::charge($pdo, $acc, $p, 'store_detach_pack');
        $row = Items::give($pdo, $acc, self::item('detach_pack') ?? throw new Refuse('bad'));
        Db::q($pdo, 'UPDATE uc_items SET seed = ? WHERE uid = ? AND account_id = ?', [self::PACK_CHARGES - 1, $row['uid'], $acc]);
        return $p;
    }
}
