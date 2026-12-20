<?php
declare(strict_types=1);

/**
 * Discord webhook cards, made by the website. Author mln&Clody.
 * The look: bot "UCO Info" with a case picture, author line "nick  #userid" + Steam avatar -> Steam profile,
 * item names in their grade colour (```ansi), Steam ID | Balance | Time <t:unix:F>, own webhook per kind.
 *
 *  open     📦 Case opened          GREEN, picture                     Econ::open
 *  trade    🤝 Trade completed      gold, text only, both players      Trade::execute
 *  market   🏷️ listed BLUE / 💰 bought GREEN (the BUYER's card) / ↩️ taken off RED, picture   Market::list/buy/cancel
 *  delete   🗑️ Item deleted         BLACK 0x010101, picture             Inv::delete
 *  tradeup  📜 Trade Up Contract    GREEN, the 10 / 5 names in + picture of the result      Inv::tradeUp
 *  drop     🎁 Match / 🏆 MVP (GOLD) / 🎁 Admin / 🗺️ Unique map drop / 🎖️ Care Package, GREEN, picture - CS2: the
 *           end-of-match drops wait in the drop window and the card is made when the player takes them (Care::claim ->
 *           claimed()); items the game gives at once come as the loader's ucw_announce "drop" rows, read by
 *           bin/discord_worker.php (end-of-match drops only, never activity rewards / night cases / gifts)
 *  test     ✅ test card from the Admin panel (to the main webhook, else the first one set)
 *
 * PICTURES: a DIRECT link to the item's picture on Steam (app/data/netpics.php, tools/net_pics.php) - never our own
 * files, so nobody has to upload 17 000 pictures; no link = no picture; a custom item (made-up skin, custom case) = the
 * gold Rare Special Item picture.
 *
 * The builders run INSIDE the action's transaction ($pdo): the card row (ucw_discord) exists only when the action
 * committed. A row = the embed WITHOUT webhook URL, bot name / picture, footer and author picture; the worker adds
 * those from var/discord.json when it posts. var/discord.json is written by the Admin panel's Discord page (adminSave,
 * admin_owners only). A card never stops an action: an error here is logged and the card skipped - only a lost
 * transaction / connection (deadlock, server gone) is thrown on, because the action can not commit then anyway.
 */
final class Discord
{
    /** body format of a ucw_discord row */
    public const V = 1;
    public const KINDS = ['open', 'trade', 'market', 'delete', 'tradeup', 'drop', 'test'];
    /** on/off setting of each kind */
    private const SWITCH = ['open' => 'uc_discord_open', 'trade' => 'uc_discord_trade', 'market' => 'uc_discord_market',
        'delete' => 'uc_discord_delete', 'tradeup' => 'uc_discord_tradeup', 'drop' => 'uc_discord_drop'];

    public const COL_TRADE = 0xF1C40F;
    public const COL_LISTED = 0x3498DB;
    public const COL_SOLD = 0x2ECC71;
    public const COL_WITHDRAWN = 0xE74C3C;
    public const COL_GREEN = 0x2ECC71;
    public const COL_DELETED = 0x010101;   // 0 = "no colour" in Discord, 1 = black
    public const COL_MVP = 0xF1C40F;       // the match MVP's drop

    private const AVATAR_CASE = 'https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJKz2lu_XsnXwtmkJjSU91dh8bji61XxRCKg0MSz_nUDvPb-OPFvdKTFDzbAkbp16bY5Gn6wkx9ysj7Xntf9IC6WZgA-Sswnnj45WXo';
    private const MYSTERY_IMG = 'https://raw.githubusercontent.com/ByMykel/counter-strike-image-tracker/main/static/panorama/images/econ/weapon_cases/default_rare_item_png.png';

    /** every setting with its default */
    public const DEFAULTS = [
        'uc_discord_webhook' => '',
        'uc_discord_open' => '1',
        'uc_discord_open_min_price' => '0.0',
        'uc_discord_trade' => '1',
        'uc_discord_market' => '1',
        'uc_discord_tradeup' => '1',
        'uc_discord_footer' => '',
        'uc_discord_interval' => '1.0',
        'uc_discord_delete' => '1',
        'uc_discord_drop' => '1',
        'uc_discord_name' => 'UCO Info',
        'uc_discord_avatar' => self::AVATAR_CASE,
        'uc_discord_mystery_image' => self::MYSTERY_IMG,
        'uc_discord_webhook_open' => '',
        'uc_discord_webhook_trade' => '',
        'uc_discord_webhook_market' => '',
        'uc_discord_webhook_delete' => '',
        'uc_discord_webhook_tradeup' => '',
        'uc_discord_webhook_drop' => '',
        'hostname' => 'Counter-Strike 2',
    ];

    /** grade names (index = bucket(); 8 = gloves) */
    private const GRADE = ['Stock', 'Consumer Grade', 'Industrial Grade', 'Mil-Spec', 'Restricted', 'Classified', 'Covert',
        'Contraband', 'Extraordinary'];
    /** zero-width space: the empty fields that keep the 3-per-row grid */
    private const ZW = "\u{200B}";

    private static ?array $settings = null;
    private static bool $loaded = false;

    /* ================================================================== the cards (public) */

    /** 1. case opened - GREEN, big picture; $value = the row price the chat shows; $paid 0 = his own case */
    public static function opened(PDO $pdo, int $acc, array $row, float $value, string $caseName, float $paid): void
    {
        self::guard('open', static function () use ($pdo, $acc, $row, $value, $caseName, $paid): void {
            $it = self::wanted('open', $value) ? self::itemOf($row) : null;
            if ($it === null) {
                return;
            }
            $w = self::who($pdo, $acc);
            $desc = 'opened **' . self::md($caseName !== '' ? $caseName : 'a case') . "**\n"
                . self::itemBlock($it, Items::prefix($row));
            $f = [self::field('Item', self::detail($it, $row), false), self::field('Value', self::usd($value), true),
                self::field('Paid', $paid > 0 ? self::usd($paid) : 'own case', true), self::field(self::ZW, self::ZW, true)];
            self::enqueue($pdo, 'open', self::card($w, "\u{1F4E6}  Case opened", self::COL_GREEN, $desc,
                self::picture($it), array_merge($f, self::playerFields($w))), $value);
        });
    }

    /** 4. deleted - BLACK, picture (or the mystery one), name in colour; $value = what the row was worth */
    public static function deleted(PDO $pdo, int $acc, array $row, float $value): void
    {
        self::guard('delete', static function () use ($pdo, $acc, $row, $value): void {
            $it = self::wanted('delete') ? self::itemOf($row) : null;
            if ($it === null) {
                return;
            }
            $w = self::who($pdo, $acc);
            $desc = "deleted\n" . self::itemBlock($it, Items::prefix($row));
            $f = [self::field('Item', self::detail($it, $row), false), self::field('Value', self::usd($value), true),
                self::field(self::ZW, self::ZW, true), self::field(self::ZW, self::ZW, true)];
            self::enqueue($pdo, 'delete', self::card($w, "\u{1F5D1}\u{FE0F}  Item deleted", self::COL_DELETED, $desc,
                self::picture($it), array_merge($f, self::playerFields($w))));
        });
    }

    /** 5. Trade Up Contract - GREEN, the 10 / 5 names that went in (colours), picture only of what came out */
    public static function tradeUp(PDO $pdo, int $acc, array $inputRows, array $resultRow, float $value): void
    {
        self::guard('tradeup', static function () use ($pdo, $acc, $inputRows, $resultRow, $value): void {
            $it = self::wanted('tradeup') ? self::itemOf($resultRow) : null;
            if ($it === null) {
                return;
            }
            $w = self::who($pdo, $acc);
            $count = count($inputRows);
            $lines = self::listLines($inputRows, 1400);
            if ($lines === '') {
                $first = $inputRows ? self::itemOf((array)reset($inputRows)) : null;
                $st = $inputRows && (int)(reset($inputRows)['stattrak'] ?? -1) >= 0;
                $lines = $count . " \u{00D7} " . ($st ? "StatTrak\u{2122} " : '') . self::GRADE[self::bucket($first ? Items::rarity($first) : 0)];
            }
            $desc = 'signed a Trade Up Contract - ' . $count . " items in:\n" . self::ansiBlock($lines) . "\n\u{279C} got:\n"
                . self::itemBlock($it, Items::prefix($resultRow));
            $f = [self::field('Item', self::detail($it, $resultRow), false), self::field('Value', self::usd($value), true),
                self::field(self::ZW, self::ZW, true), self::field(self::ZW, self::ZW, true)];
            self::enqueue($pdo, 'tradeup', self::card($w, "\u{1F4DC}  Trade Up Contract", self::COL_GREEN, $desc,
                self::picture($it), array_merge($f, self::playerFields($w))));
        });
    }

    /**
     * 3. market: $what 'listed' BLUE (seller) / 'bought' GREEN (the BUYER's card) / 'unlisted' RED (seller), picture.
     * $row = the uc_items row (read before it moved); ['uid' => n] alone = read here (seller's row).
     * $priceCents = listing price, $buyer + $payoutCents only for 'bought'.
     */
    public static function market(PDO $pdo, string $what, int $seller, array $row, int $priceCents, ?int $buyer, int $payoutCents): void
    {
        self::guard('market', static function () use ($pdo, $what, $seller, $row, $priceCents, $buyer, $payoutCents): void {
            if (!in_array($what, ['listed', 'bought', 'unlisted'], true) || !self::wanted('market')) {
                return;
            }
            if (!isset($row['type']) && isset($row['uid'])) {
                $row = Db::q($pdo, 'SELECT uid, type, item_key, wear, seed, stattrak, souvenir FROM uc_items WHERE uid = ? AND account_id = ?',
                    [(int)$row['uid'], $seller])->fetch() ?: [];
            }
            $it = isset($row['type']) ? self::itemOf($row) : null;
            if ($it === null) {
                return;
            }
            $s = self::who($pdo, $seller);
            $ms = self::md($s['name']);
            $price = self::usd($priceCents / 100);
            $block = self::itemBlock($it, Items::prefix($row));
            $w = $s;
            $f = [self::field('Item', self::detail($it, $row), false)];
            if ($what === 'listed') {
                $title = "\u{1F3F7}\u{FE0F}  New market listing";
                $color = self::COL_LISTED;
                $desc = 'put on the market for **' . $price . "**\n" . $block;
                array_push($f, self::field('Price', $price, true), self::field(self::ZW, self::ZW, true), self::field(self::ZW, self::ZW, true));
            } elseif ($what === 'bought') {
                $title = "\u{1F4B0}  Bought on the market";
                $color = self::COL_SOLD;
                if ($buyer !== null && $buyer > 0) {
                    $w = self::who($pdo, $buyer);   // the card is the BUYER's
                    $desc = 'bought from **' . $ms . '** for **' . $price . "**\n" . $block;
                } else {
                    $desc = '**' . $ms . '** sold it for **' . $price . "**\n" . $block;
                }
                $link = '[' . $ms . '](' . self::profileUrl($seller) . ')';
                $sv = $s['online']
                    ? $link . self::uid($s) . "\n`" . self::steamId($seller) . "`\n\u{1F4B0} " . self::usd(max(0.0, (float)$s['balance']))
                    : $link . " (offline)\n`" . self::steamId($seller) . '`';
                array_push($f, self::field('Price', $price, true), self::field('Seller got', self::usd($payoutCents / 100), true),
                    self::field('Seller', $sv, true));
            } else {
                $title = "\u{21A9}\u{FE0F}  Taken off the market";
                $color = self::COL_WITHDRAWN;
                $desc = "took it off the market\n" . $block;
            }
            self::enqueue($pdo, 'market', self::card($w, $title, $color, $desc, self::picture($it),
                array_merge($f, self::playerFields($w))));
        });
    }

    /**
     * 2. trade completed - text only, both players with #userid + Steam ID + balance,
     * what each GAVE in colour + credits. $rowsA / $rowsB = uc_items rows each side gave (read before they moved),
     * $cashA / $cashB in cents.
     */
    public static function trade(PDO $pdo, int $accA, array $rowsA, int $cashA, int $accB, array $rowsB, int $cashB): void
    {
        self::guard('trade', static function () use ($pdo, $accA, $rowsA, $cashA, $accB, $rowsB, $cashB): void {
            if (!self::wanted('trade')) {
                return;
            }
            $a = self::who($pdo, $accA);
            $b = self::who($pdo, $accB);
            $line = static fn(array $p): string => '[' . self::md($p['name']) . '](' . self::profileUrl($p['acc']) . ')' . self::uid($p)
                . '  `' . self::steamId($p['acc']) . "`  \u{1F4B0} **" . self::usd(max(0.0, (float)$p['balance'])) . '**';
            $desc = $line($a) . "\n\u{21C4}\n" . $line($b);
            $f = [self::field($a['name'] . ' gave', self::tradeSide($rowsA, $cashA), false),
                self::field($b['name'] . ' gave', self::tradeSide($rowsB, $cashB), false),
                self::field('Time', '<t:' . time() . ':F>', true)];
            self::enqueue($pdo, 'trade', ['acc' => 0, 'author' => null, 'title' => "\u{1F91D}  Trade completed", 'color' => self::COL_TRADE,
                'description' => self::cut($desc, 4096), 'pic' => false, 'image' => '', 'fields' => $f]);
        });
    }

    /** loader sources that are not end-of-match drops: no card */
    private const NOT_DROPS = ['activity', 'night', 'medal', 'gift'];

    /**
     * 6. a drop the game gave at once (worker only): one ucw_announce row kind "drop" (loader: source match / mvp /
     * admin / unique / rank, uid = the new uc_items row) -> card. Returns true when a card was queued.
     */
    public static function drop(PDO $pdo, array $a): bool
    {
        $done = false;
        self::guard('drop', static function () use ($pdo, $a, &$done): void {
            $acc = (int)$a['account_id'];
            $row = ['type' => (int)$a['type'], 'item_key' => (string)$a['item_key'], 'wear' => (float)$a['wear'], 'seed' => -1,
                'stattrak' => (int)$a['stattrak']];
            if (in_array((string)$a['source'], self::NOT_DROPS, true)) {
                return;
            }
            $it = self::wanted('drop') ? self::itemOf($row) : null;
            if ($it === null || $acc <= 0) {
                return;
            }
            if ((int)$a['uid'] > 0) {   // pattern + float of the dropped row (the announce row has no pattern)
                $r = Db::q($pdo, 'SELECT wear, seed FROM uc_items WHERE uid = ? AND account_id = ?', [(int)$a['uid'], $acc])->fetch();
                if ($r) {
                    $row['wear'] = (float)$r['wear'];
                    $row['seed'] = (int)$r['seed'];
                }
            }
            self::dropCard($pdo, $acc, $row, $it, (string)$a['source'], (string)$a['server'], (string)$a['player'], (float)$a['value']);
            $done = true;
        });
        return $done;
    }

    /**
     * 6b. CS2 drop window (Care::claim, in its transaction): the items the player took -> one card each. $source match
     * (his picks of the end-of-match window) / care (rank up Care Package, $rank) / admin (an admin's gift on his next
     * drop). A unique map drop is NOT sent from here: its card comes at match end from the loader's "drop" announce row
     * (6a). The map = where he plays now (ucw_online -> ucw_server).
     */
    public static function claimed(PDO $pdo, int $acc, array $rows, string $source, int $rank = 0): void
    {
        self::guard('drop', static function () use ($pdo, $acc, $rows, $source, $rank): void {
            if ($rows === [] || !self::wanted('drop')) {
                return;
            }
            $o = Db::q($pdo, 'SELECT server FROM ucw_online WHERE account_id = ?', [$acc])->fetch();
            foreach ($rows as $row) {
                $it = self::itemOf($row);
                if ($it !== null) {
                    self::dropCard($pdo, $acc, $row, $it, $source, (string)($o['server'] ?? ''), '', Items::rowPrice($row, $it), $rank);
                }
            }
        });
    }

    private static function dropCard(PDO $pdo, int $acc, array $row, array $it, string $source, string $server, string $player,
                                     float $value, int $rank = 0): void
    {
        $w = self::who($pdo, $acc, $player);
        $map = $server !== '' ? Db::q($pdo, 'SELECT map FROM ucw_server WHERE server = ?', [$server])->fetch() : false;
        $map = preg_replace('#^workshop/\d+/#', '', (string)(is_array($map) ? ($map['map'] ?? '') : ''));   // "workshop/<id>/name" -> "name"
        $mm = self::md($map !== '' ? $map : 'unknown map');
        $block = self::itemBlock($it, Items::prefix($row));
        $color = self::COL_GREEN;
        switch ($source) {
            case 'mvp':
                $title = "\u{1F3C6}  MVP drop";
                $color = self::COL_MVP;
                $desc = 'match MVP on **' . $mm . "** - got\n" . $block;
                break;
            case 'admin':
                $title = "\u{1F381}  Admin drop";
                $desc = 'got an admin drop at the end of the match on **' . $mm . "**\n" . $block;
                break;
            case 'unique':
                $title = "\u{1F5FA}\u{FE0F}  Unique map drop";
                $desc = 'got a unique drop at the end of the match on **' . $mm . "**\n" . $block;
                break;
            case 'care':
            case 'rank':
                $title = "\u{1F396}\u{FE0F}  Care Package";
                $desc = ($rank > 0 ? 'reached rank **' . $rank . '** and got' : 'ranked up and got') . "\n" . $block;
                break;
            default:
                $title = "\u{1F381}  Match drop";
                $desc = 'got a drop at the end of the match on **' . $mm . "**\n" . $block;
        }
        $f = [self::field('Item', self::detail($it, $row), false), self::field('Value', self::usd($value), true),
            self::field(self::ZW, self::ZW, true), self::field(self::ZW, self::ZW, true)];
        self::enqueue($pdo, 'drop', self::card($w, $title, $color, $desc, self::picture($it), array_merge($f, self::playerFields($w))));
    }

    /**
     * 7. test card (Admin panel "Send a test card"): looks like a case opening of the admin with one random item that
     *    has a
     * picture, so the admin sees that the webhook, the bot name / picture and the item pictures work. Its own
     * transaction.
     */
    public static function test(int $acc): void
    {
        $s = self::readSettings(self::settingsFile());
        if ($s === null || self::hook($s, 'test') === '') {
            throw new Refuse('dc_nohook');
        }
        $np = self::netPics();
        $keys = array_keys($np);
        if ($keys === []) {
            throw new Refuse('dc_nopics');
        }
        [$t, $k] = explode(':', (string)$keys[random_int(0, count($keys) - 1)], 2);
        $it = Items::get((int)$t, $k);
        if ($it === null) {
            throw new Refuse('dc_nopics');
        }
        Db::tx(static function (PDO $pdo) use ($acc, $it, $t, $k): void {
            $row = ['type' => (int)$t, 'item_key' => $k, 'wear' => 0.07, 'seed' => 1, 'stattrak' => -1];
            $w = self::who($pdo, $acc);
            $desc = "sent a **test card** from the Admin panel - this is how a case opening looks\n" . self::itemBlock($it, Items::prefix($row));
            $f = [self::field('Item', self::detail($it, $row), false), self::field('Value', self::usd(Items::rowPrice($row, $it)), true),
                self::field(self::ZW, self::ZW, true), self::field(self::ZW, self::ZW, true)];
            self::enqueue($pdo, 'test', self::card($w, "\u{2705}  Test card", self::COL_GREEN, $desc, self::picture($it),
                array_merge($f, self::playerFields($w))));
        });
    }

    /* ================================================================== settings (var/discord.json) */

    public static function settingsFile(): string
    {
        return (string)Cfg::get('discord_settings', VAR_DIR . '/discord.json');
    }

    /** the settings of this request (read once); null = no settings file (Discord not set up: cards are queued anyway) */
    public static function settings(): ?array
    {
        if (!self::$loaded) {
            self::$settings = self::readSettings(self::settingsFile());
            self::$loaded = true;
        }
        return self::$settings;
    }

    /** worker: the settings it just (re)read */
    public static function useSettings(?array $s): void
    {
        self::$settings = $s;
        self::$loaded = true;
    }

    /** discord.json -> DEFAULTS + its values (strings); null = missing / not JSON */
    public static function readSettings(string $file): ?array
    {
        $t = @file_get_contents($file);
        $j = $t === false ? null : json_decode($t, true);
        if (!is_array($j)) {
            return null;
        }
        $out = self::DEFAULTS;
        foreach ($j as $k => $v) {
            if (is_string($k) && is_scalar($v)) {
                $out[$k] = is_bool($v) ? ($v ? '1' : '0') : (string)$v;
            }
        }
        return $out;
    }

    /** the webhook of a kind: its own (uc_discord_webhook_<kind>), else uc_discord_webhook; '' = none.
     *  The test card: the main one, else the first one that is set. */
    public static function hook(array $s, string $kind): string
    {
        if ($kind === 'test') {
            foreach (array_merge([''], array_slice(self::KINDS, 0, 6)) as $k) {
                $u = trim((string)($s['uc_discord_webhook' . ($k !== '' ? '_' . $k : '')] ?? ''));
                if ($u !== '') {
                    return $u;
                }
            }
            return '';
        }
        $u = trim((string)($s['uc_discord_webhook_' . $kind] ?? ''));
        return $u !== '' ? $u : trim((string)($s['uc_discord_webhook'] ?? ''));
    }

    /** kind switched on AND a webhook for it; the test card needs only a webhook */
    public static function kindOn(array $s, string $kind): bool
    {
        if ($kind === 'test') {
            return self::hook($s, 'test') !== '';
        }
        $sw = self::SWITCH[$kind] ?? null;
        return $sw !== null && self::on((string)($s[$sw] ?? '0')) && self::hook($s, $kind) !== '';
    }

    /** a 0 / 1 setting: the integer value != 0 */
    public static function on(string $v): bool
    {
        return (int)(float)trim($v) !== 0;
    }

    /** seconds between two posts (uc_discord_interval, 0.5 - 10) */
    public static function interval(array $s): float
    {
        return max(0.5, min(10.0, (float)($s['uc_discord_interval'] ?? 1.0)));
    }

    /** the opening is worth less than uc_discord_open_min_price (the row price, not rounded) */
    public static function underMin(array $s, ?float $value): bool
    {
        return $value !== null && $value < (float)($s['uc_discord_open_min_price'] ?? 0);
    }

    /* ================================================================== Admin panel page */

    /** the webhook keys of the page: '' = the main one, then one per kind */
    private const HOOK_KEYS = ['', 'open', 'drop', 'market', 'trade', 'tradeup', 'delete'];

    /** a Discord webhook address (discord.com / discordapp.com, also ptb / canary) */
    public static function webhookOk(string $u): bool
    {
        return (bool)preg_match('#^https://((ptb|canary)\.)?discord(app)?\.com/api(/v\d+)?/webhooks/\d{5,25}/[A-Za-z0-9_\-]{20,100}$#', $u);
    }

    /** the page's values: webhooks are NOT sent back (only "set" + the last 4 characters), the rest as it is */
    public static function adminView(): array
    {
        $s = self::readSettings(self::settingsFile()) ?? self::DEFAULTS;
        $hooks = [];
        foreach (self::HOOK_KEYS as $k) {
            $u = trim((string)($s['uc_discord_webhook' . ($k !== '' ? '_' . $k : '')] ?? ''));
            $hooks[$k === '' ? 'main' : $k] = $u === '' ? '' : '…' . substr($u, -4);
        }
        $on = [];
        foreach (self::SWITCH as $k => $cvar) {
            $on[$k] = self::on((string)($s[$cvar] ?? '1'));
        }
        return ['hooks' => $hooks, 'on' => $on, 'min' => (float)($s['uc_discord_open_min_price'] ?? 0),
            'name' => (string)($s['uc_discord_name'] ?? 'UCO Info'), 'avatar' => (string)($s['uc_discord_avatar'] ?? ''),
            'footer' => (string)($s['uc_discord_footer'] ?? ''), 'pics' => count(self::netPics()),
            'worker' => self::workerSeen()];
    }

    /**
     * Saves the page into var/discord.json (the worker reads it again within a second). A webhook field: empty = keep
     * the one there is, "-" = remove it, else a new address (must be a Discord webhook). Never printed / logged.
     */
    public static function adminSave(int $admin, array $in): array
    {
        $s = self::readSettings(self::settingsFile()) ?? self::DEFAULTS;
        foreach (self::HOOK_KEYS as $k) {
            $key = 'uc_discord_webhook' . ($k !== '' ? '_' . $k : '');
            $v = trim((string)($in['hook_' . ($k === '' ? 'main' : $k)] ?? ''));
            if ($v === '-') {
                $s[$key] = '';
            } elseif ($v !== '') {
                if (!self::webhookOk($v)) {
                    throw new Refuse('dc_hook');
                }
                $s[$key] = $v;
            }
        }
        foreach (self::SWITCH as $k => $cvar) {
            $s[$cvar] = !empty($in['on_' . $k]) ? '1' : '0';
        }
        $min = Money::parse((string)($in['min'] ?? '0'));
        if ($min === null || $min > 100000 * 100) {
            throw new Refuse('dc_min');
        }
        $s['uc_discord_open_min_price'] = (string)round($min / 100, 2);
        $name = trim((string)($in['name'] ?? ''));
        $s['uc_discord_name'] = self::cut($name !== '' ? $name : 'UCO Info', 80);
        $av = trim((string)($in['avatar'] ?? ''));
        if ($av !== '' && (!preg_match('#^https://[^\s"\'<>]+$#', $av) || strlen($av) > 500)) {
            throw new Refuse('dc_avatar');
        }
        $s['uc_discord_avatar'] = $av !== '' ? $av : self::AVATAR_CASE;
        $s['uc_discord_footer'] = self::cut(trim((string)($in['footer'] ?? '')), 200);
        $srv = (array)Cfg::get('server', []);
        $s['hostname'] = trim((string)($srv['name'] ?? '')) !== '' ? trim((string)$srv['name']) : 'Counter-Strike 2';
        $file = self::settingsFile();
        $tmp = $file . '.tmp';
        if (@file_put_contents($tmp, self::json($s), LOCK_EX) === false || !@rename($tmp, $file)) {
            @unlink($tmp);
            throw new Refuse('dc_save');
        }
        @chmod($file, 0640);
        $on = implode(' ', array_map(static fn(string $k): string => $k . '=' . ($s[self::SWITCH[$k]] === '1' ? 'on' : 'off'), array_keys(self::SWITCH)));
        Logs::write('admin', 'DISCORD SETTINGS | ' . Logs::who($admin) . ' | ' . $on . ' | min ' . $s['uc_discord_open_min_price']
            . ' | webhooks set: ' . count(array_filter(self::HOOK_KEYS, static fn(string $k): bool
                => trim((string)$s['uc_discord_webhook' . ($k !== '' ? '_' . $k : '')]) !== '')));
        self::$loaded = false;
        return self::adminView();
    }

    /** the worker's last "alive" mark (var/discord_worker.alive, written every minute) - 0 = never seen */
    private static function workerSeen(): int
    {
        $t = @filemtime(VAR_DIR . '/discord_worker.alive');
        return $t === false ? 0 : (int)$t;
    }

    /** app/data/netpics.php: "<type>:<key>" -> Steam picture link (short form, tools/net_pics.php); [] = not built */
    private static function netPics(): array
    {
        static $np = null;
        if ($np === null) {
            $f = APP_DIR . '/data/netpics.php';
            $np = is_file($f) ? (array)(require $f) : [];
        }
        return $np;
    }

    /* ================================================================== the message (worker) */

    /**
     * A queued card -> the webhook message: bot name / picture (uc_discord_name / _avatar), author picture ($avatar,
     * '' = none), footer (uc_discord_footer, empty = hostname, + " • Ultimate Case Opening").
     */
    public static function compose(array $card, array $s, string $avatar): array
    {
        $e = [];
        $au = $card['author'] ?? null;
        if (is_array($au) && (string)($au['name'] ?? '') !== '') {
            $a = ['name' => self::cut((string)$au['name'], 256)];
            if ((string)($au['url'] ?? '') !== '') {
                $a['url'] = (string)$au['url'];
            }
            if ($avatar !== '') {
                $a['icon_url'] = $avatar;
            }
            $e['author'] = $a;
        }
        $e['title'] = self::cut((string)($card['title'] ?? ''), 256);
        $e['color'] = (int)($card['color'] ?? 0);
        $e['description'] = self::cut((string)($card['description'] ?? ''), 4096);
        // no picture link = no picture (custom items get theirs in picture())
        $img = (string)($card['image'] ?? '');
        if ($img !== '') {
            $e['image'] = ['url' => $img];
        }
        $e['fields'] = array_values(array_slice((array)($card['fields'] ?? []), 0, 25));
        $footer = (string)($s['uc_discord_footer'] ?? '');
        if ($footer === '') {
            $footer = (string)($s['hostname'] ?? '');
        }
        $e['footer'] = ['text' => self::cut($footer . " \u{2022} Ultimate Case Opening", 2048)];
        $msg = ['username' => self::botName((string)($s['uc_discord_name'] ?? 'UCO Info'))];
        $av = trim((string)($s['uc_discord_avatar'] ?? ''));
        if (str_starts_with($av, 'http')) {
            $msg['avatar_url'] = $av;
        }
        $msg['allowed_mentions'] = ['parse' => []];
        $msg['embeds'] = [$e];
        return $msg;
    }

    /** the webhook name: Discord refuses names with "discord" / "clyde", 1-80 characters */
    public static function botName(string $n): string
    {
        $n = trim(str_ireplace(['discord', 'clyde'], ['disc0rd', 'clyd3'], $n));
        $n = self::cut($n, 80);
        return $n !== '' ? $n : 'Player';
    }

    /** JSON of a message / body (raw UTF-8, invalid bytes replaced) */
    public static function json(array $v): string
    {
        return json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE | JSON_THROW_ON_ERROR);
    }

    /* ================================================================== building blocks */

    /** run a builder; errors are logged, only a lost transaction / connection is thrown on (the action fails anyway) */
    private static function guard(string $kind, callable $fn): void
    {
        try {
            $fn();
        } catch (PDOException $e) {
            $code = (int)($e->errorInfo[1] ?? 0);
            if ((string)$e->getCode() === '40001' || in_array($code, [1213, 2006, 2013, 1927, 4031], true)) {
                throw $e;
            }
            self::failed($kind, $e);
        } catch (Throwable $e) {
            self::failed($kind, $e);
        }
    }

    private static function failed(string $kind, Throwable $e): void
    {
        Dbg::err('discord_card', ['kind' => $kind, 'err' => Dbg::q(get_class($e) . ': ' . $e->getMessage())]);
        error_log('ucoweb discord: ' . $kind . ' card skipped - ' . get_class($e) . ': ' . $e->getMessage());
    }

    /** false = the settings file says this kind is off / the opening is under the minimum (no file = queue it) */
    private static function wanted(string $kind, ?float $value = null): bool
    {
        $s = self::settings();
        if ($s === null) {
            return true;
        }
        $ok = self::kindOn($s, $kind) && !($kind === 'open' && self::underMin($s, $value));
        if (!$ok) {
            Dbg::log('dec', 'discord_card', ['kind' => $kind, 'why' => 'off']);
        }
        return $ok;
    }

    /** INSERT the card (ucw_discord) in the caller's transaction */
    private static function enqueue(PDO $pdo, string $kind, array $card, ?float $value = null): void
    {
        $body = self::json(['v' => self::V] + $card + ['value' => $value, 'made' => time()]);
        Db::q($pdo, 'INSERT INTO ucw_discord (kind, body, made, tries, next_at) VALUES (?, ?, ?, 0, 0)', [$kind, $body, time()]);
        Dbg::log('fx', 'discord_card', ['kind' => $kind, 'acc' => $card['acc'] ?? 0, 'bytes' => strlen($body)]);
    }

    /** a player card: author "nick  #userid" -> Steam profile (his picture is added by the worker) */
    private static function card(array $w, string $title, int $color, string $desc, string $image, array $fields): array
    {
        return ['acc' => $w['acc'], 'author' => ['name' => self::cut(self::label($w), 256), 'url' => self::profileUrl($w['acc'])],
            'title' => $title, 'color' => $color, 'description' => self::cut($desc, 4096), 'pic' => true, 'image' => $image,
            'fields' => $fields];
    }

    /**
     * Player info for a card, read in the action's transaction: nick from the server (ucw_online, else uc_players /
     * ucw_players), #userid while he is on a server, balance (uc_players, after the action).
     * @return array{acc:int,name:string,userid:int,online:bool,balance:?float}
     */
    private static function who(PDO $pdo, int $acc, string $name = ''): array
    {
        try {
            $o = Db::q($pdo, 'SELECT name, seen, userid FROM ucw_online WHERE account_id = ?', [$acc])->fetch() ?: null;
        } catch (PDOException $e) {
            if ((int)($e->errorInfo[1] ?? 0) !== 1054) {   // schema 1 (no userid column yet)
                throw $e;
            }
            $o = Db::q($pdo, 'SELECT name, seen FROM ucw_online WHERE account_id = ?', [$acc])->fetch() ?: null;
        }
        $p = Db::q($pdo, 'SELECT name, balance FROM uc_players WHERE account_id = ?', [$acc])->fetch() ?: null;
        $online = $o !== null && (int)$o['seen'] >= time() - Online::SECS;
        foreach ([$name, (string)($o['name'] ?? ''), (string)($p['name'] ?? '')] as $n) {
            if (trim($n) !== '') {
                $name = trim($n);
                break;
            }
        }
        if (trim($name) === '') {
            $name = (string)(Db::q($pdo, 'SELECT name FROM ucw_players WHERE account_id = ?', [$acc])->fetch()['name'] ?? '');
        }
        $name = trim(preg_replace('/[\x00-\x1f\x7f]/', ' ', $name) ?? '');
        return ['acc' => $acc, 'name' => $name !== '' ? $name : 'Player', 'userid' => $online ? (int)($o['userid'] ?? 0) : 0,
            'online' => $online, 'balance' => $p !== null ? (float)$p['balance'] : null];
    }

    /** "Nick  #12", "Nick (offline)" when he is not on a server */
    private static function label(array $w): string
    {
        return $w['online'] ? $w['name'] . self::uid($w) : $w['name'] . ' (offline)';
    }

    /** "  #12" while he is on a server with a known #userid */
    private static function uid(array $w): string
    {
        return $w['online'] && $w['userid'] > 0 ? '  #' . $w['userid'] : '';
    }

    /** Steam ID (+ profile link), balance (as the game shows it, a debt = $0; "(offline)" off the server), time */
    private static function playerFields(array $w): array
    {
        return [
            self::field('Steam ID', '`' . self::steamId($w['acc']) . "`\n[Steam profile](" . self::profileUrl($w['acc']) . ')', true),
            self::field('Balance', $w['online'] && $w['balance'] !== null ? self::usd(max(0.0, $w['balance'])) : '(offline)', true),
            self::field('Time', '<t:' . time() . ':F>', true),
        ];
    }

    private static function field(string $name, string $value, bool $inline): array
    {
        return ['name' => self::cut($name !== '' ? $name : '-', 256), 'value' => self::cut($value !== '' ? $value : '-', 1024),
            'inline' => $inline];
    }

    public static function steamId(int $acc): string
    {
        return $acc > 0 ? 'STEAM_1:' . ($acc & 1) . ':' . ($acc >> 1) : 'UNKNOWN';
    }

    public static function profileUrl(int $acc): string
    {
        return 'https://steamcommunity.com/profiles/' . Steam::id64($acc);
    }

    /** registry entry of a row (null = key unknown: no card) */
    private static function itemOf(array $row): ?array
    {
        return Items::get((int)$row['type'], (string)$row['item_key']);
    }

    /** "$12.34" (rounded, never cut) */
    private static function usd(float $v): string
    {
        return '$' . number_format(round($v, 2), 2, '.', '');
    }

    /** a player's name / map / case inside Discord markdown: * _ ~ ` | > [ ] \ shown as they are */
    private static function md(string $s): string
    {
        return preg_replace('/([*_~`|>\[\]\\\\])/', '\\\\$1', $s) ?? $s;
    }

    private static function cut(string $s, int $chars): string
    {
        return mb_strlen($s) > $chars ? mb_substr($s, 0, $chars) : $s;
    }

    /** grade -> index of GRADE: 99+ = 8 (gloves), 0..7 */
    private static function bucket(int $r): int
    {
        return $r >= 99 ? 8 : max(0, min(7, $r));
    }

    /** "Covert" + second line "Field-Tested • 0.2512 • Pattern 661" for painted guns / knives / gloves */
    private static function detail(array $it, array $row): string
    {
        $grade = self::GRADE[self::bucket(Items::rarity($it))];
        $type = (int)$row['type'];
        $wear = (float)($row['wear'] ?? -1);
        if (($type === Items::SKIN || $type === Items::GLOVE) && (int)($it['paint'] ?? 0) > 0 && $wear >= 0.0) {
            $seed = (int)($row['seed'] ?? -1);
            return $grade . "\n" . Items::WEAR_NAMES[Items::wearGrade($wear)] . " \u{2022} " . sprintf('%.4F', $wear)
                . ($seed >= 0 ? " \u{2022} Pattern " . $seed : '');
        }
        return $grade;
    }

    /** ANSI colour of a grade for a ```ansi block (Discord has 8 text colours: Restricted purple = white on indigo) */
    private static function ansiStart(int $r): string
    {
        return match ($r) {
            1 => "\e[1;37m",
            2 => "\e[1;36m",
            3 => "\e[1;34m",
            4 => "\e[1;45;37m",
            5 => "\e[1;35m",
            6, 99 => "\e[1;31m",   // knives / gloves red
            7 => "\e[1;33m",
            default => "\e[1;37m",
        };
    }

    /** one coloured line "<colour>StatTrak™ AK-47 | Redline<reset>" ($pre = Items::prefix: StatTrak™ / Souvenir) */
    private static function ansiLine(int $rarity, string $pre, string $name): string
    {
        return self::ansiStart($rarity) . $pre . $name . "\e[0m";
    }

    /** ```ansi block around lines */
    private static function ansiBlock(string $lines): string
    {
        return "```ansi\n" . $lines . "\n```";
    }

    private static function itemBlock(array $it, string $pre): string
    {
        return self::ansiBlock(self::ansiLine(Items::rarity($it), $pre, (string)$it['name']));
    }

    /** rows -> coloured lines, "… +n more" past $maxBytes (unknown keys are not listed) */
    private static function listLines(array $rows, int $maxBytes): string
    {
        $out = '';
        $shown = 0;
        $total = 0;
        foreach ($rows as $r) {
            $it = is_array($r) ? self::itemOf($r) : null;
            if ($it === null) {
                continue;
            }
            $total++;
            $line = self::ansiLine(Items::rarity($it), Items::prefix($r), (string)$it['name']);
            if (strlen($out) + strlen($line) + 1 > $maxBytes) {
                continue;
            }
            $out .= ($out !== '' ? "\n" : '') . $line;
            $shown++;
        }
        if ($total > $shown) {
            $out .= ($out !== '' ? "\n" : '') . "\u{2026} +" . ($total - $shown) . ' more';
        }
        return $out;
    }

    /** one side of a trade: coloured names (```ansi) + 💵 credits, "nothing" */
    private static function tradeSide(array $rows, int $cents): string
    {
        $lines = self::listLines($rows, 900);
        $out = $lines !== '' ? self::ansiBlock($lines) : '';
        if ($cents > 0) {
            $out .= ($out !== '' ? "\n" : '') . "\u{1F4B5} " . self::usd($cents / 100);
        }
        return $out !== '' ? $out : 'nothing';
    }

    /**
     * The item's web picture for Discord: Steam CDN / own https link as it is, a site file ("/img/...") = the public
     * site address + path, nothing else ('' = the worker puts the mystery picture; SVG is not shown by Discord).
     */
    public static function picture(array $it): string
    {
        $t = (int)($it['t'] ?? -1);
        $k = (string)($it['k'] ?? '');
        // custom = not a real CS2 item: a made-up skin or a custom case (Weapon Type / Knife / Glove Case ...)
        if (!empty($it['madeup']) || ($t === Items::CASE && ((Cases::all()[$k] ?? [])['kind'] ?? '') === 'custom')) {
            return self::MYSTERY_IMG;
        }
        $u = (string)(self::netPics()[$t . ':' . $k] ?? '');
        if ($u === '') {
            return '';
        }
        if (str_starts_with($u, 'a:')) {
            return 'https://community.akamai.steamstatic.com/economy/image/' . substr($u, 2);
        }
        if (str_starts_with($u, 'c:')) {
            return 'https://cdn.steamstatic.com/apps/730/icons/' . substr($u, 2);
        }
        return preg_match('#^https://#', $u) ? $u : '';
    }
}
