<?php
declare(strict_types=1);

/** Request router. Every page and action goes through here (public/index.php). */
final class App
{
    /** loadout tabs: id => [label, slots for a side ('guns' = that buy-menu group)] */
    public const TABS = ['pistol' => 'Pistols', 'smg' => 'SMGs', 'rifle' => 'Rifles', 'heavy' => 'Heavy', 'zeus' => 'Zeus x27', 'knife' => 'Knife',
        'gloves' => 'Gloves', 'agent' => 'Agent', 'music' => 'Music Kit', 'coin' => 'Pin / Medal', 'spray' => 'Graffiti'];

    public static function run(): void
    {
        self::headers();
        $path = rawurldecode((string)parse_url((string)($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH));
        $path = '/' . trim($path, '/');
        $method = (string)($_SERVER['REQUEST_METHOD'] ?? 'GET');
        Dbg::log('in', 'req', ['m' => $method, 'p' => Dbg::q(substr($path, 0, 60))]);

        try {
            if (preg_match('#^/loadout(?:/([a-z]+))?$#', $path, $m)) {
                self::loadout($m[1] ?? 'pistol');
                return;
            }
            if (preg_match('#^/cases/([A-Za-z0-9_]{1,32})$#', $path, $m)) {
                self::casePage($m[1]);
                return;
            }
            if (preg_match('#^/i18n/([a-z_]{2,8})$#', $path, $m)) {   // the page language's texts for site.js
                I18n::serveJs($m[1]);
                return;
            }
            if (preg_match('#^/admin/inv/(\d{1,10})$#', $path, $m)) {
                self::adminInventory((int)$m[1]);
                return;
            }
            if (str_starts_with($path, '/act/') && $method === 'POST' && $path !== '/act/server') {
                self::act(substr($path, 5));
                return;
            }
            switch ($path) {
                case '/':
                    self::home();
                    return;
                case '/3d':
                    self::viewer3d();
                    return;
                case '/inventory':
                    self::inventory();
                    return;
                case '/tradeup':
                    self::tradeUp();
                    return;
                case '/cases':
                    self::cases();
                    return;
                case '/market':   // old address: the Store, on its Market tab
                    self::store('market');
                    return;
                case '/store':
                    self::store('home');
                    return;
                case '/activity':
                    self::activity();
                    return;
                case '/terms':
                    View::render('terms', ['title' => t('Terms of Service'), 'user' => self::userSafe()]);
                    return;
                case '/trade':
                    self::tradePage();
                    return;
                case '/gifts':
                    self::giftsPage();
                    return;
                case '/act/trade':
                    $me = Auth::accountId();
                    if ($me === null) {
                        View::json(['ok' => false, 'error' => 'signin'], 401);
                        return;
                    }
                    View::json(['ok' => true, 'trade' => Trade::state($me), 'balance' => Money::balance($me),
                        'online' => Online::of($me) !== null]);
                    return;
                case '/admin':
                    self::adminPage();
                    return;
                case '/act/admin/online':   // Add item to players on the server (part players)
                    if (!Admin::can(Auth::accountId())) {
                        View::json(['ok' => false, 'error' => 'admin'], 403);
                        return;
                    }
                    View::json(['ok' => true, 'online' => Online::withScores()]);
                    return;
                case '/act/admin/catalog':   // everything the Add item window can give (part players)
                    if (!Admin::can(Auth::accountId())) {
                        View::json(['ok' => false, 'error' => 'admin'], 403);
                        return;
                    }
                    header('Content-Type: application/json; charset=utf-8');
                    header('Cache-Control: private, no-cache');
                    echo Admin::catalogJson();
                    return;
                case '/admin/catalog.zip':   // the plugin's new item tables for another game server (part updates)
                    self::catalogZip();
                    return;
                case '/act/admin/logs':
                    if (!Admin::can(Auth::accountId(), 'logs')) {
                        View::json(['ok' => false, 'error' => 'admin'], 403);
                        return;
                    }
                    View::json(['ok' => true] + Admin::logs(max(0, (int)($_GET['acc'] ?? 0)), mb_substr((string)($_GET['q'] ?? ''), 0, 64),
                        (string)($_GET['kind'] ?? 'all'), max(0, (int)($_GET['before'] ?? 0))));
                    return;
                case '/act/admin/coupon/uses':   // who used a coupon
                    if (!Admin::can(Auth::accountId(), 'owner')) {
                        View::json(['ok' => false, 'error' => 'admin'], 403);
                        return;
                    }
                    View::json(['ok' => true, 'uses' => Coupon::usesOf(max(0, (int)($_GET['id'] ?? 0)))]);
                    return;
                case '/act/admin/dcbot':   // the Discord bot's state, read again while the admin looks at it
                    if (!Admin::can(Auth::accountId(), 'owner')) {
                        View::json(['ok' => false, 'error' => 'admin'], 403);
                        return;
                    }
                    View::json(['ok' => true, 'bot' => DcBot::adminView()]);
                    return;
                case '/play':
                    self::soon(substr($path, 1));
                    return;
                case '/login':
                    self::login();
                    return;
                case '/auth':
                    self::auth();
                    return;
                case '/logout':
                    self::logout($method);
                    return;
                case '/devlogin':
                    self::devLogin();
                    return;
                case '/act/market':
                    $me = Auth::accountId();
                    $pg = Market::page($me, (string)($_GET['q'] ?? ''), (string)($_GET['sort'] ?? 'new'), max(0, min(1000000, (int)($_GET['o'] ?? 0))));
                    $mine = $me !== null && isset($_GET['mine']) ? Market::mine($me) : null;
                    View::json(['ok' => true, 'rows' => $pg['rows'], 'total' => $pg['total'], 'mine' => $mine,
                        'kits' => Items::kits(array_column(array_merge($pg['rows'], $mine ?? []), 'item'))]);
                    return;
                case '/act/invseen':   // his Inventory page closes: what it showed counts as seen
                    $me = Auth::accountId();
                    if ($me !== null) {
                        InvDot::seen($me);
                    }
                    View::json(['ok' => true]);
                    return;
                case '/act/ref':   // the player's invite code + invites, profile menu
                    $me = Auth::accountId();
                    if ($me === null) {
                        View::json(['ok' => false, 'error' => 'signin'], 401);
                        return;
                    }
                    View::json(['ok' => true, 'ref' => Referral::state($me), 'dc' => DcLink::state($me)]);
                    return;
                case '/act/notes':
                    $me = Auth::accountId();
                    if ($me === null) {
                        View::json(['ok' => false, 'error' => 'signin'], 401);
                        return;
                    }
                    if (!isset($_GET['after'])) {   // page start: only the cursor + the socket
                        View::json(['ok' => true, 'last' => Notes::last(), 'push' => Push::client($me)]);
                        return;
                    }
                    // + the Inventory / Trade icons' dots:
                    // a page without the live socket asks this every 10 s, so both dots come by themselves
                    View::json(['ok' => true, 'invdot' => InvDot::on($me), 'tradedot' => Trade::dot($me)]
                        + Notes::after($me, max(0, (int)$_GET['after'])));
                    return;
                case '/act/carewait':   // the drop window opens by itself (site.js careInit)
                    $me = Auth::accountId();
                    // + the XP rank: the profile menu / Store Home bar update live and fill
                    $xp = $me === null ? null : Xp::of($me);
                    // + on the server or not: the window opens by itself only there, the dot follows it live
                    View::json($me === null ? ['ok' => false, 'error' => 'signin']
                        : ['ok' => true] + Care::peek($me) + ['xp' => $xp === null ? null : $xp + ['tip' => Xp::tip($xp)],
                            'online' => Online::of($me) !== null], $me === null ? 401 : 200);
                    return;
                case '/act/where':
                    $r = Cases::where(mb_substr((string)($_GET['q'] ?? ''), 0, 60));
                    View::json(['ok' => true, 'rows' => $r['rows'] ?? [], 'more' => $r['more'] ?? false,
                        'uniqueMaps' => array_values((array)(Items::data('unique')['maps'] ?? [])), 'grades' => Items::grades()]);
                    return;
                case '/act/state':
                    self::state();
                    return;
                case '/act/server':
                    View::json(ServerQuery::info());
                    return;
            }
            Dbg::log('dec', 'route', ['why' => 'not_found']);
            View::render('soon', ['page' => 'notfound', 'title' => t('Not found'), 'user' => self::userSafe()], 404);
        } catch (PDOException $e) {
            Dbg::err('db', ['msg' => Dbg::q($e->getMessage())]);
            error_log('ucoweb db: ' . $e->getMessage());
            if (str_starts_with($path, '/act/')) {
                View::json(['ok' => false, 'error' => 'db'], 503);
            } else {
                View::render('soon', ['page' => 'dberror', 'title' => t('Try again'), 'user' => null], 503);
            }
        } catch (Throwable $e) {
            Dbg::err('exception', ['cls' => get_class($e), 'msg' => Dbg::q($e->getMessage()), 'line' => $e->getLine(),
                'file' => basename($e->getFile())]);
            error_log('ucoweb: ' . $e);
            if (!headers_sent()) {
                http_response_code(500);
            }
            echo View::e(t('Something went wrong.'));
        }
    }

    private static function headers(): void
    {
        $ws = Push::cspSource();   // the live push socket (wss://<this host>/ws)
        header("Content-Security-Policy: default-src 'self'; img-src 'self' data: blob: https:; style-src 'self' 'unsafe-inline'; "
            . "script-src 'self'; font-src 'self'; connect-src 'self'" . ($ws !== '' ? ' ' . $ws : '') . "; form-action 'self' https://steamcommunity.com; "
            . "frame-src 'self' https://3d.chainskins.net; frame-ancestors 'none'; base-uri 'self'; object-src 'none'");
        header('X-Content-Type-Options: nosniff');
        header('Referrer-Policy: same-origin');
        header('X-Frame-Options: DENY');
        if (Cfg::isHttps()) {
            header('Strict-Transport-Security: max-age=31536000');
        }
    }

    /** the 3D files of the inspect viewer (models, textures, maps) - ChainSkins' asset server */
    public const CS3D_ASSETS = 'https://3dassets.chainskins.net';

    /** Our own copy of the ChainSkins cs2-3d-viewer embed (MIT, tools/viewer/BUILD.md), for the inspect window only.
     *  It has its own headers: framed by this site only, WebGL + WebAssembly. */
    private static function viewer3d(): void
    {
        $f = dirname(__DIR__, 2) . '/public/assets/3d/index.html';
        if (!is_file($f)) {
            http_response_code(404);
            echo 'No 3D viewer on this site.';
            return;
        }
        $a = self::CS3D_ASSETS;
        header("Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; "
            . "img-src 'self' data: blob: $a; media-src 'self' blob: $a; connect-src 'self' $a; font-src 'self' data:; "
            . "worker-src 'self' blob:; frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'none'");
        header('X-Frame-Options: SAMEORIGIN');
        header('Content-Type: text/html; charset=utf-8');
        header('Cache-Control: no-cache');
        readfile($f);
    }

    /** User for pages that must work even when the DB is down. */
    private static function userSafe(): ?array
    {
        try {
            return Auth::user();
        } catch (Throwable) {
            return null;
        }
    }

    /** common page variables: user, balance, on-the-server state */
    private static function page(): array
    {
        $user = Auth::user();
        $acc = $user['account_id'] ?? null;
        $bal = $acc !== null ? Money::balance($acc) : null;
        // noRow = signed in, never in the game (no uc_players row): the money button still opens the coupon box
        return ['user' => $user, 'acc' => $acc, 'balance' => $bal, 'noRow' => $acc !== null && $bal === null,
            'online' => $acc !== null ? Online::of($acc) : null];
    }

    /** data every interactive page gets (page-data JSON) */
    private static function clientData(array $p, array $more = []): array
    {
        return $more + [
            'signedIn' => $p['user'] !== null,
            'csrf' => Auth::csrf(),
            'online' => $p['online'] !== null,
            'balance' => $p['balance'],
            'balanceMax' => Money::max(),
            'grades' => Items::RARITY_COLOR,
            'market' => ['min' => Market::minCents(), 'max' => Market::maxCents(), 'fee' => Market::fee()],
            'tools' => Tools::prices(),   // Store > Tools prices: a tool he does not own is bought at this price when used
            'play' => self::playUrl(),
        ];
    }

    public static function playUrl(): string
    {
        $u = (string)Cfg::get('play_url', '');
        if ($u !== '') {
            return $u;
        }
        $s = (array)Cfg::get('server', []);
        return 'steam://connect/' . ($s['public'] ?? (($s['host'] ?? '127.0.0.1') . ':' . ($s['port'] ?? 27015)));
    }

    /** result window (case / trade up): tu = 1 when the row can go into a Trade Up Contract (its Trade Up icon) */
    private static function withTu(?array $v): ?array
    {
        if ($v !== null && $v['t'] === Items::SKIN && !$v['locked']) {
            $it = Items::get($v['t'], $v['k']);
            $v['tu'] = $it !== null && empty($v['sv']) && Inv::tradeUpOutputs($it) ? 1 : 0;
        }
        return $v;
    }

    /** inventory state for the page (items, worn slots, sticker kits) */
    private static function invData(?int $acc): array
    {
        if ($acc === null) {
            return ['items' => [], 'slots' => ['t' => [], 'ct' => []], 'chg' => ['t' => [], 'ct' => []], 'kits' => []];
        }
        [$views, $slots, $chg] = Inv::load($acc);
        return ['items' => $views, 'slots' => $slots, 'chg' => $chg, 'kits' => Items::kits($views), 'privacy' => Privacy::mode($acc)];
    }

    private static function home(): void
    {
        $p = self::page();
        try {
            $feed = Db::all("SELECT kind, player, type, item_key, wear, stattrak, souvenir, value, source, stamp FROM ucw_announce
                WHERE kind IN ('open', 'tradeup', 'drop') AND stamp <= UNIX_TIMESTAMP() ORDER BY id DESC LIMIT 18");
        } catch (PDOException $e) {
            Dbg::err('db', ['where' => 'home_feed', 'msg' => Dbg::q($e->getMessage())]);
            $feed = [];
        }
        View::render('home', $p + [
            'title' => t('Home'),
            'profile' => $p['user'] ? Profile::get($p['user']['account_id'], $p['user']['id64']) : null,
            'feed' => $feed,
            'activity' => $p['acc'] !== null ? Activity::view($p['acc']) : null,
            'news' => self::news(),
            'server' => ServerQuery::info(),
            'group' => SteamGroup::card($p['acc']),   // Steam group card + money per match
            'discord' => DcLink::homeCard($p['acc']), // the Discord card, like the Steam group one
        ]);
    }

    /** app/content/news.json: [{date, title, text, image}] newest first, written by hand */
    private static function news(): array
    {
        $n = json_decode((string)@file_get_contents(APP_DIR . '/content/news.json'), true);
        return is_array($n) ? array_slice($n, 0, 6) : [];
    }

    private static function inventory(): void
    {
        $p = self::page();
        if ($p['acc'] !== null) {
            InvDot::seen($p['acc']);   // he looks at his items now: the Inventory icon's dot goes away
        }
        View::render('inventory', $p + ['title' => t('Inventory'), 'data' => self::clientData($p, self::invData($p['acc']))]);
    }

    private static function loadout(string $tab): void
    {
        if (!isset(self::TABS[$tab])) {
            $tab = 'pistol';
        }
        $p = self::page();
        $side = (string)($_GET['team'] ?? 'ct') === 't' ? 't' : 'ct';
        $cat = Items::data('catalog');
        /* CS2 loadout: the game's own columns (items_game flexible_loadout: secondary0 = Starting Pistol, the other pistols,
           smg + shotgun + machinegun = Mid-Tier, rifle + sniper = Rifles). Every gun of the side is its own place with its
           own skin, there are no pairs (USP-S and P2000 both). */
        $start = ['t' => [4], 'ct' => [32, 61]];
        $gun = static function (int $d) use ($cat): array {
            $w = $cat['weapons'][$d] ?? [];
            return ['def' => $d, 'name' => (string)($w['name'] ?? ('#' . $d)), 'img' => (string)($w['img'] ?? '')];
        };
        $cols = [];
        foreach (['t', 'ct'] as $s) {
            $g = Items::GUNS[$s];
            $cols[$s] = [
                'start' => array_map($gun, $start[$s]),
                'other' => array_map($gun, array_values(array_diff($g['pistol'], $start[$s]))),
                'mid' => array_map($gun, array_merge($g['smg'], $g['heavy'])),
                'rifle' => array_map($gun, $g['rifle']),
            ];
        }
        /* only HIS guns: the game server reads the guns of the player's own CS2 loadout (5 per column, like the game's screen)
           into ucw_cslo; until a server has seen him the page shows every gun of the side */
        $mine = ['t' => false, 'ct' => false];
        if ($p['acc'] !== null) {
            try {
                $rows = Db::all('SELECT team, slot, def FROM ucw_cslo WHERE account_id = ? ORDER BY team, slot', [$p['acc']]);
            } catch (Throwable $e) {
                Dbg::err('cslo_read', ['e' => $e->getMessage()]);
                $rows = [];
            }
            $by = [];
            foreach ($rows as $r) {
                $d = (int)$r['def'];
                if ($d > 0 && isset($cat['weapons'][$d])) {
                    $by[(int)$r['team'] === 2 ? 't' : 'ct'][(int)$r['slot']] = $d;
                }
            }
            foreach ($by as $s => $slots) {
                $pick = static fn(int $a, int $b): array => array_map($gun, array_values(array_filter($slots,
                    static fn($k) => $k >= $a && $k <= $b, ARRAY_FILTER_USE_KEY)));
                $cols[$s] = ['start' => $pick(2, 2), 'other' => $pick(3, 6), 'mid' => $pick(8, 12), 'rifle' => $pick(14, 18)];
                $mine[$s] = true;
            }
        }
        $zeus = $gun(Items::GUNS['ct']['zeus'][0]);
        View::render('loadout', $p + ['title' => t('Loadout'), 'tab' => $tab, 'side' => $side,
            'data' => self::clientData($p, self::invData($p['acc']) + ['tab' => $tab, 'side' => $side, 'cols' => $cols, 'zeus' => $zeus, 'mine' => $mine,
                'defaults' => $cat['defaults'] ?? []])]);
    }

    private static function tradeUp(): void
    {
        $p = self::page();
        $inv = self::invData($p['acc']);
        // which rows can go into a contract (+ their possible results, for the preview)
        $ok = [];
        foreach ($inv['items'] as $v) {
            if ($v['t'] !== Items::SKIN || $v['locked'] || !empty($v['sv'])) {
                continue;   // souvenirs never go into a contract
            }
            $it = Items::get($v['t'], $v['k']);
            $outs = $it ? Inv::tradeUpOutputs($it) : [];
            if ($outs) {
                $ok[$v['uid']] = array_map(static fn($o) => $o['t'] . ':' . $o['k'], $outs);
            }
        }
        $briefs = [];
        foreach ($ok as $refs) {
            foreach ($refs as $ref) {
                if (!isset($briefs[$ref])) {
                    [$t, $k] = explode(':', $ref, 2);
                    $briefs[$ref] = Items::brief(Items::get((int)$t, $k));
                }
            }
        }
        View::render('tradeup', $p + ['title' => t('Trade Up Contract'),
            'data' => self::clientData($p, $inv + ['tu' => $ok, 'outs' => $briefs])]);
    }

    private static function cases(): void
    {
        $p = self::page();
        View::render('cases', $p + ['title' => t('Cases'), 'groups' => Cases::grouped(),
            'owned' => $p['acc'] !== null ? Econ::owned($p['acc']) : []]);
    }

    private static function casePage(string $key): void
    {
        $c = Cases::get($key);
        if ($c === null) {
            Dbg::log('dec', 'case_page', ['why' => 'no_case']);
            View::render('soon', ['page' => 'notfound', 'title' => t('Not found'), 'user' => self::userSafe()], 404);
            return;
        }
        $p = self::page();
        $owned = $p['acc'] !== null ? (Econ::owned($p['acc'])[$key] ?? 0) : 0;
        $cv = Cases::view($c);
        View::render('case', $p + ['title' => $c['name'], 'case' => $cv, 'owned' => $owned,
            'data' => self::clientData($p, ['case' => $cv, 'owned' => $owned, 'buyCases' => (bool)Cfg::get('buy_cases', true),
                'offer' => $p['acc'] !== null && $cv['terminal'] ? Econ::terminalOffer($p['acc']) : null])]);
    }

    /** CS2 STORE: Home (XP rank + Care Package), Market, Tools */
    private static function store(string $tab): void
    {
        $p = self::page();
        $sell = [];
        if ($p['acc'] !== null) {
            foreach (self::invData($p['acc'])['items'] as $v) {
                if (!$v['locked']) {
                    $sell[] = $v;
                }
            }
        }
        $pg = Market::page($p['acc'], '', 'new', 0);
        $mine = $p['acc'] !== null ? Market::mine($p['acc']) : [];
        View::render('store', $p + ['title' => t('Store'), 'tab' => $tab, 'data' => self::clientData($p, ['listings' => $pg['rows'],
            'total' => $pg['total'], 'mine' => $mine, 'pageSize' => Market::PAGE, 'sell' => $sell,
            'kits' => Items::kits(array_merge($sell, array_column($pg['rows'], 'item'), array_column($mine, 'item'))),
            'store' => ['tab' => $tab, 'tools' => Tools::store(), 'home' => $p['acc'] !== null ? Care::home($p['acc']) : null]])]);
    }

    /** trade offers like Steam's: the page listens on the push socket (Push), else polls /act/trade */
    private static function tradePage(): void
    {
        $p = self::page();
        if ($p['acc'] !== null) {
            Trade::freeMine($p['acc']);
        }
        View::render('trade', $p + ['title' => t('Trade'), 'data' => self::clientData($p, self::invData($p['acc'])
            + ['trade' => $p['acc'] !== null ? Trade::state($p['acc']) : null,
               'push' => Push::client($p['acc'])])]);
    }

    /** gifts */
    private static function giftsPage(): void
    {
        $p = self::page();
        $g = Gifts::state($p['acc']);
        View::render('gifts', $p + ['title' => t('Gifts'), 'gifts' => $g, 'data' => self::clientData($p, ['gifts' => $g])]);
    }

    /** Admin panel = players (first site sign-in first) + logs and settings; who sees which tab = config admin_flags /
     *  admin_owners - a tab he may not open is not drawn and gets no data */
    private static function adminPage(): void
    {
        $p = self::page();
        $tabs = Admin::tabs($p['acc']);
        if ($tabs === []) {
            Dbg::log('dec', 'admin', ['u' => $p['acc'] ?? 0, 'why' => 'no_part']);
            View::render('soon', ['page' => $p['user'] ? 'noadmin' : 'admin', 'title' => t('Admin panel'), 'user' => $p['user']], 403);
            return;
        }
        $has = static fn(string $t): bool => in_array($t, $tabs, true);
        $a = ['tabs' => $tabs, 'kinds' => Admin::KINDS, 'page' => Admin::PAGE, 'players' => $has('players') ? Admin::players() : []];
        if ($has('updates')) {
            $a['updates'] = self::catalogUpdates();
            $a['pack'] = is_file(self::CATALOG_ZIP) ? (int)filemtime(self::CATALOG_ZIP) : 0;
        }
        if ($has('coupons')) {   // coupons, admin_owners only
            $a['coupons'] = Coupon::adminList();
            $a['cpn'] = ['max' => Admin::MONEY_MAX_CENTS / 100, 'pctMax' => Coupon::PCT_MAX, 'usesMax' => Coupon::USES_MAX,
                'noteMax' => Coupon::NOTE_MAX, 'days' => Coupon::DAYS_MAX];
        }
        if ($has('ranks')) {   // kill money by rank, admin_owners only
            $a['ranks'] = RankBonus::adminView();
        }
        if ($has('group')) {   // Steam group + Discord, admin_owners only
            $a += ['group' => SteamGroup::settings() + ['info' => SteamGroup::publicInfo(SteamGroup::info()), 'max' => SteamGroup::PAY_MAX],
                'discord' => Discord::adminView(), 'bot' => DcBot::adminView(), 'skey' => Steam::keyView(),
                'ntv' => NameTagVip::settings() + ['nameMax' => NameTagVip::NAME_MAX, 'tagMax' => NameTagVip::TAG_MAX]];
        }
        View::render('admin', $p + ['title' => t('Admin panel'), 'tabs' => $tabs, 'data' => self::clientData($p, ['admin' => $a])]);
    }

    /** what tools/uco_update.py did after CS2 updates, newest first
     *  (app/data/updates.json, written by that tool as root; missing = it never ran) */
    private static function catalogUpdates(): array
    {
        $f = APP_DIR . '/data/updates.json';
        $d = is_file($f) ? json_decode((string)file_get_contents($f), true) : [];
        return is_array($d) ? array_values(array_filter($d, 'is_array')) : [];
    }

    private const CATALOG_ZIP = APP_DIR . '/data/pack/UCOLoader_catalog.zip';

    /** the plugin's item tables as one zip for the OTHER game servers, made by tools/uco_update.py after every catalog
     *  update (tables + how-to, no config). Outside public/: served only here. */
    private static function catalogZip(): void
    {
        $acc = Auth::accountId();
        if (!Admin::can($acc, 'updates')) {
            View::render('soon', ['page' => $acc ? 'noadmin' : 'admin', 'title' => t('Admin panel'), 'user' => self::userSafe()], 403);
            return;
        }
        if (!is_file(self::CATALOG_ZIP)) {
            View::render('soon', ['page' => 'notfound', 'title' => t('Not found'), 'user' => self::userSafe()], 404);
            return;
        }
        Dbg::log('st', 'admin_pack', ['u' => $acc]);
        header('Content-Type: application/zip');
        header('Content-Disposition: attachment; filename="UCOLoader_catalog_' . gmdate('Y-m-d', (int)filemtime(self::CATALOG_ZIP)) . '.zip"');
        header('Content-Length: ' . filesize(self::CATALOG_ZIP));
        header('Cache-Control: private, no-store');
        readfile(self::CATALOG_ZIP);
    }

    /** his inventory as he sees it, look only: the Inventory page with his items (Admin panel part players) */
    private static function adminInventory(int $acc): void
    {
        $p = self::page();
        if (!Admin::can($p['acc'])) {
            View::render('soon', ['page' => $p['user'] ? 'noadmin' : 'admin', 'title' => t('Admin panel'), 'user' => $p['user']], 403);
            return;
        }
        $who = Admin::player($acc);
        if ($who === null) {
            View::render('soon', ['page' => 'notfound', 'title' => t('Not found'), 'user' => $p['user']], 404);
            return;
        }
        Dbg::log('st', 'admin_inv', ['u' => $p['acc'], 'of' => $acc]);
        View::render('inventory', $p + ['title' => t('Inventory of {name}', ['name' => $who['name']]), 'viewOf' => $who, 'page' => 'admin',
            'data' => self::clientData($p, self::invData($acc) + ['readOnly' => true, 'viewOf' => $who, 'adminGifts' => Admin::giftsOf($acc)])]);
    }

    private static function activity(): void
    {
        $p = self::page();
        $tab = in_array($_GET['tab'] ?? '', ['bonus', 'top', 'invites'], true) ? (string)$_GET['tab'] : 'day';
        View::render('activity', $p + ['title' => t('Activity'), 'tab' => $tab, 'act' => $p['acc'] !== null && $tab === 'day' ? Activity::view($p['acc']) : null,
            'bonus' => $tab === 'bonus' ? Activity::bonuses() + ['mine' => RankBonus::mine($p['acc'])] : null, 'top' => $tab === 'top' ? Activity::top() : null,
            'invites' => $tab === 'invites' ? Referral::top() : null]);
    }

    private static function soon(string $page): void
    {
        if ($page === 'play') {
            header('Location: ' . self::playUrl(), true, 302);
            return;
        }
        $titles = ['admin' => t('Admin panel')];
        View::render('soon', ['page' => $page, 'title' => $titles[$page] ?? t('Coming soon'), 'user' => self::userSafe()]);
    }

    private static function login(): void
    {
        Auth::start();
        $state = bin2hex(random_bytes(12));
        $_SESSION['openid_state'] = $state;
        $back = (string)($_GET['back'] ?? '/');
        // only a path of this site: "//example.com" would be another host (open redirect)
        $_SESSION['login_back'] = preg_match('#^/(?!/)[A-Za-z0-9_/]*$#', $back) ? $back : '/';
        Dbg::log('fx', 'login_redirect');
        header('Location: ' . Steam::loginUrl(Cfg::baseUrl() . '/auth?s=' . $state), true, 302);
    }

    private static function auth(): void
    {
        Auth::start();
        $state = (string)($_SESSION['openid_state'] ?? '');
        unset($_SESSION['openid_state']);
        $got = (string)($_GET['s'] ?? '');
        if ($state === '' || !hash_equals($state, $got)) {
            Dbg::log('dec', 'auth', ['why' => 'state_mismatch']);
            header('Location: /?login=failed', true, 302);
            return;
        }
        $params = Steam::answerParams((string)($_SERVER['QUERY_STRING'] ?? ''));
        $id64 = Steam::verify($params, Cfg::baseUrl() . '/auth?s=' . $state);
        if ($id64 === '') {
            header('Location: /?login=failed', true, 302);
            return;
        }
        Auth::login($id64, Steam::profile($id64));
        $back = (string)($_SESSION['login_back'] ?? '/');
        unset($_SESSION['login_back']);
        if (!preg_match('#^/(?!/)[A-Za-z0-9_/]*$#', $back)) {
            $back = '/';   // a session from before the check above
        }
        header('Location: ' . $back, true, 302);
    }

    private static function logout(string $method): void
    {
        if ($method !== 'POST' || !Auth::checkCsrf($_POST['csrf'] ?? null)) {
            Dbg::log('dec', 'logout', ['why' => 'bad_csrf_or_method']);
            header('Location: /', true, 302);
            return;
        }
        Auth::logout();
        header('Location: /', true, 302);
    }

    /** Local test sign-in without Steam: php -S on 127.0.0.1 + config dev_login only. */
    private static function devLogin(): void
    {
        $remote = (string)($_SERVER['REMOTE_ADDR'] ?? '');
        if (!Cfg::get('dev_login', false) || PHP_SAPI !== 'cli-server' || !in_array($remote, ['127.0.0.1', '::1'], true)) {
            Dbg::log('dec', 'devlogin', ['why' => 'not_allowed']);
            View::render('soon', ['page' => 'notfound', 'title' => t('Not found'), 'user' => null], 404);
            return;
        }
        $id = (string)($_GET['id'] ?? '');
        if (!preg_match('/^' . Steam::ID64 . '\z/', $id) || Steam::accountId($id) === 0) {
            echo 'id=<steamid64>';
            return;
        }
        $profile = isset($_GET['offline']) ? ['name' => 'Test Player', 'avatar' => ''] : Steam::profile($id);
        Auth::login($id, $profile);
        header('Location: /inventory', true, 302);
    }

    /** GET /act/state: balance + inventory again (after an action / when the page comes back) */
    private static function state(): void
    {
        $acc = Auth::accountId();
        if ($acc === null) {
            View::json(['ok' => false, 'error' => 'signin'], 401);
            return;
        }
        // invdot = the Inventory icon's dot; ?inv=1 = asked by his open Inventory page: he sees it now
        if (isset($_GET['inv'])) {
            InvDot::seen($acc);
        }
        View::json(['ok' => true, 'balance' => Money::balance($acc), 'online' => Online::of($acc) !== null,
            'invdot' => !isset($_GET['inv']) && InvDot::on($acc)] + self::invData($acc));
    }

    /** POST JSON actions: CSRF, sign-in, then the action; Refuse -> {ok:false, error} with the state again */
    private static function act(string $what): void
    {
        $in = json_decode((string)file_get_contents('php://input'), true);
        if (!is_array($in) || !Auth::checkCsrf($_SERVER['HTTP_X_CSRF'] ?? null)) {
            Dbg::log('dec', 'act', ['why' => 'bad_csrf']);
            View::json(['ok' => false, 'error' => 'csrf'], 403);
            return;
        }
        $acc = Auth::accountId();
        if ($acc === null) {
            View::json(['ok' => false, 'error' => 'signin'], 401);
            return;
        }
        if (!Rate::act($acc)) {   // too many actions in a short time
            View::json(['ok' => false, 'error' => 'slow'], 429);
            return;
        }
        $i = static fn(string $k): int => (int)($in[$k] ?? 0);
        $s = static fn(string $k): string => is_string($in[$k] ?? null) ? $in[$k] : '';
        Dbg::log('in', 'act', ['u' => $acc, 'what' => preg_replace('/[^a-z\/]/', '', $what)]);
        $out = ['ok' => true];
        $inv = true;
        try {
            switch ($what) {
                case 'open':
                    $got = Econ::open($acc, $s('key'), max(1, $i('n')));
                    [$row, $special] = $got[0];
                    $out['item'] = self::withTu(Items::view($row));
                    $out['special'] = $special;
                    $out['items'] = array_map(static fn(array $g): array => ['item' => self::withTu(Items::view($g[0])), 'special' => $g[1]], $got);
                    $out['owned'] = Econ::owned($acc)[$s('key')] ?? 0;
                    $inv = false;
                    break;
                case 'term_open':
                    $out['offer'] = Econ::terminalOpen($acc, $s('key'), (float)($in['limit'] ?? 0));
                    $out['owned'] = Econ::owned($acc)[$s('key')] ?? 0;
                    $inv = false;
                    break;
                case 'term_limit':
                    $out['offer'] = Econ::terminalLimit($acc, (float)($in['limit'] ?? 0));
                    $inv = false;
                    break;
                case 'term_decline':
                    $out['offer'] = Econ::terminalDecline($acc, $s('tok'));
                    $inv = false;
                    break;
                case 'term_buy':
                    [$row, $special] = Econ::terminalBuy($acc, $s('tok'));
                    $out['item'] = self::withTu(Items::view($row));
                    $out['special'] = $special;
                    break;
                case 'buycase':
                    $out['n'] = Econ::buy($acc, $s('key'), $i('n'));
                    $out['owned'] = Econ::owned($acc)[$s('key')] ?? 0;
                    $inv = false;
                    break;
                case 'equip':
                    $out['sides'] = Inv::equipRow($acc, $i('uid'), $s('side'));
                    break;
                case 'unequip':
                    Inv::unequipRow($acc, $i('uid'), $s('side'));
                    break;
                case 'default':
                    Inv::setDefault($acc, $s('side'), $i('slot'), $i('def'));
                    break;
                case 'delete':
                    Inv::delete($acc, $i('uid'));
                    break;
                case 'nametag':
                    $out += Inv::nameTag($acc, $i('uid'), $s('text'));
                    break;
                case 'sticker':
                    if ($s('what') === 'apply') {
                        Inv::stickerApply($acc, $i('uid'), $i('place'), $i('sticker'), (float)($in['x'] ?? 0), (float)($in['y'] ?? 0),
                            (float)($in['rot'] ?? 0));
                        $out['done'] = 'apply';
                    } elseif ($s('what') === 'move') {
                        Inv::stickerMove($acc, $i('uid'), $i('place'), (float)($in['x'] ?? 0), (float)($in['y'] ?? 0), (float)($in['rot'] ?? 0));
                        $out['done'] = 'move';
                    } elseif ($s('what') === 'scrape') {
                        if (!isset($in['pct']) || !is_int($in['pct'])) {
                            throw new Refuse('bad');   // an old page that still sends steps instead of a percentage
                        }
                        Inv::stickerScrape($acc, $i('uid'), $i('place'), $in['pct']);
                        $out['done'] = 'scrape';
                    } else {
                        $out['done'] = Inv::stickerEdit($acc, $i('uid'), $i('place'), $s('what'));
                    }
                    break;
                case 'charm':
                    if ($s('what') === 'apply') {
                        Inv::charmApply($acc, $i('uid'), $i('charm'));
                    } elseif ($s('what') === 'off') {
                        $out['price'] = Inv::charmRemove($acc, $i('uid'));
                    } elseif ($s('what') === 'move') {
                        $home = !empty($in['home']);
                        Inv::charmMove($acc, $i('uid'), $home ? null : [(float)($in['x'] ?? 0), (float)($in['y'] ?? 0), (float)($in['z'] ?? 0)]);
                    } else {
                        throw new Refuse('bad');
                    }
                    break;
                case 'store':          // Store > Home again (after a Care Package claim)
                    $inv = false;
                    $out['home'] = Care::home($acc);
                    break;
                case 'store/buy':      // Store > Tools
                    $out['n'] = Tools::buy($acc, $s('key'), $i('n'));
                    break;
                case 'casket':         // CS2 Storage Unit
                    switch ($s('what')) {
                        case 'list':
                            $inv = false;
                            break;
                        case 'name':
                            $out['label'] = Inv::casketName($acc, $i('uid'), $s('text'));
                            break;
                        case 'put':
                            $out['n'] = Inv::casketPut($acc, $i('uid'), (array)($in['uids'] ?? []));
                            break;
                        case 'take':
                            $out['n'] = Inv::casketTake($acc, $i('uid'), (array)($in['uids'] ?? []));
                            break;
                        default:
                            throw new Refuse('bad');
                    }
                    $out['casket'] = Inv::casketList($acc, $i('uid'));
                    break;
                case 'slab':           // CS2 Sticker Slab: seal a sticker / crack the slab
                    if ($s('what') === 'seal') {
                        $out['price'] = Inv::slabSeal($acc, $i('uid'));
                    } elseif ($s('what') === 'crack') {
                        Inv::slabCrack($acc, $i('uid'));
                    } else {
                        throw new Refuse('bad');
                    }
                    break;
                case 'stswap':
                    $out += Inv::statTrakSwap($acc, $i('a'), $i('b'));
                    break;
                case 'tradeup':
                    $out['item'] = self::withTu(Items::view(Inv::tradeUp($acc, array_slice((array)($in['uids'] ?? []), 0, 10))));
                    break;
                case 'market/list':
                    $out['id'] = Market::list($acc, $i('uid'), Money::parse($s('price')) ?? -1);
                    break;
                case 'market/cancel':
                    Market::cancel($acc, $i('id'));
                    break;
                case 'market/buy':
                    $out += Market::buy($acc, $i('id'), $i('price'));
                    break;
                case 'gift':
                    $out['gift'] = Gifts::send($acc, $i('kind'));
                    $inv = false;
                    break;
                case 'trade/send':      // an offer like Steam's
                    $out += Trade::send($acc, $i('to'), (array)($in['give'] ?? []), (array)($in['ask'] ?? []), (array)($in['looks'] ?? []));
                    $inv = true;
                    break;
                case 'trade/inv':       // the other player's items an offer can ask for
                    $out['tinv'] = Trade::inv($acc, $i('acc'));
                    $inv = false;
                    break;
                case 'trade/answer':
                    $out += Trade::answer($acc, $i('id'), !empty($in['yes']));
                    break;
                case 'trade/cancel':
                    Trade::cancel($acc, $i('id'));
                    break;
                case 'trade/accept':
                    $out += Trade::accept($acc, $i('id'));
                    break;
                case 'care':          // the waiting rank up Care Package
                    $inv = false;
                    $out['care'] = Care::state($acc);
                    break;
                case 'care/claim':
                    $out += Care::claim($acc, $i('id'), is_array($in['pick'] ?? null) ? $in['pick'] : []);
                    break;
                case 'admin/money':   // yellow money box + = SET a player's money (part players)
                    $inv = false;
                    $out['money'] = round(Admin::setMoney($acc, $i('acc'), $s('money')), 2);
                    break;
                case 'admin/item':    // right click on an item of a player's inventory (part players)
                    $inv = false;
                    Admin::itemEdit($acc, $i('acc'), $i('uid'), is_array($in['set'] ?? null) ? $in['set'] : []);
                    $out['view'] = self::invData($i('acc'));   // the page shows the PLAYER's inventory, not the admin's
                    break;
                case 'admin/item/delete':
                    $inv = false;
                    Admin::itemDelete($acc, $i('acc'), $i('uid'));
                    $out['view'] = self::invData($i('acc'));
                    break;
                case 'admin/give':    // Add item: at once or on the player's next drop (part players)
                    $inv = false;
                    $out['item'] = Admin::give($acc, $i('acc'), is_array($in['spec'] ?? null) ? $in['spec'] : [], $s('how'));
                    $out['view'] = self::invData($i('acc'));
                    $out['gifts'] = Admin::giftsOf($i('acc'));
                    break;
                case 'admin/give_online':   // ... the same to players on the server: one / all / random N / best / worst
                    $inv = false;
                    $out += Admin::giveOnline($acc, is_array($in['spec'] ?? null) ? $in['spec'] : [], $s('how'), $s('who'), $i('acc'), $i('n'));
                    break;
                case 'admin/gift/cancel':
                    $inv = false;
                    Admin::giftCancel($acc, $i('acc'), $i('id'));
                    $out['gifts'] = Admin::giftsOf($i('acc'));
                    break;
                case 'coupon':        // a coupon code
                    $inv = false;
                    $out['coupon'] = Coupon::redeem($acc, $s('code'));
                    break;
                case 'admin/coupon/make':   // a coupon is made on the Admin panel tab Coupons
                    $inv = false;
                    $out['made'] = Coupon::make($acc, $in);
                    $out['coupons'] = Coupon::adminList();
                    break;
                case 'admin/coupon/end':    // a coupon is ended now
                    $inv = false;
                    Coupon::end($acc, $i('id'));
                    $out['coupons'] = Coupon::adminList();
                    break;
                case 'ref/enter':     // a new player enters a friend's code, on the server or not
                    $inv = false;
                    $out += Referral::enter($acc, $s('code'));
                    break;
                case 'dc/code':       // Discord link: a code he types in Discord (/verify CODE)
                    $inv = false;
                    $out['code'] = DcLink::gameCode($acc);
                    $out['dc'] = DcLink::state($acc);
                    break;
                case 'dc/link':       // ... or the code he got in Discord (/verify), typed here
                    $inv = false;
                    $r = DcLink::linkByCode($acc, $s('code'), 'website');
                    $out['link'] = ['bonus' => $r['bonus'], 'note' => $r['note'], 'name' => $r['dname']];
                    $out['dc'] = DcLink::state($acc);
                    break;
                case 'privacy':       // the inventory lamp, green public / red private
                    $inv = false;
                    $out['privacy'] = Privacy::set($acc, !empty($in['private']));
                    break;
                case 'admin/privacy': // ... and yellow = private by an admin, he can not change it (part players)
                    $inv = false;
                    $out['privacy'] = Privacy::adminSet($acc, $i('acc'), $i('mode'));
                    break;
                case 'admin/group':   // Steam group link + money per match
                    $inv = false;
                    $out['group'] = SteamGroup::save($acc, $s('url'), $s('pay'), $i('case') === 1);
                    break;
                case 'admin/ntv':   // promo bonus by name / clan tag
                    $inv = false;
                    $out['ntv'] = NameTagVip::save($acc, $s('name'), $s('tag'));
                    break;
                case 'admin/ranks':   // kill money bonus by rank
                    $inv = false;
                    $out['ranks'] = RankBonus::save($acc, $in['rows'] ?? null);
                    break;
                case 'admin/ranks/give':   // ... and for one player, for some hours
                    $inv = false;
                    $out['ranks'] = RankBonus::give($acc, $s('id'), $in['x'] ?? null, $in['hours'] ?? null);
                    break;
                case 'admin/ranks/take':
                    $inv = false;
                    $out['ranks'] = RankBonus::take($acc, $i('acc'));
                    break;
                case 'admin/steamkey':       // Steam Web API key for the CS2 hours
                    $inv = false;
                    $out['skey'] = Steam::keySave($acc, $s('key'));
                    break;
                case 'admin/dcbot':          // the Discord bot
                    $inv = false;
                    $out['bot'] = DcBot::adminSave($acc, $in);
                    break;
                case 'admin/discord':        // Discord webhook cards
                case 'admin/discord_test':
                    $inv = false;
                    if (!Admin::can($acc, 'owner')) {   // Discord tab = admin_owners only
                        throw new Refuse('admin');
                    }
                    if ($what === 'admin/discord') {
                        $out['discord'] = Discord::adminSave($acc, $in);
                    } else {
                        Discord::test($acc);
                    }
                    break;
                default:
                    View::json(['ok' => false, 'error' => 'what'], 404);
                    return;
            }
        } catch (Refuse $r) {
            Dbg::log('dec', 'refused', ['u' => $acc, 'what' => preg_replace('/[^a-z\/]/', '', $what), 'why' => $r->why]);
            $out = ['ok' => false, 'error' => $r->why, 'info' => $r->info];
        }
        if (str_starts_with($what, 'trade/')) {
            $out['trade'] = Trade::state($acc);   // the page redraws the table / invites from it (also after a refusal)
        }
        if ($what === 'gift') {
            $out['gifts'] = Gifts::state($acc);
        }
        $out['balance'] = Money::balance($acc);
        $out['online'] = Online::of($acc) !== null;
        if ($inv) {
            $out += self::invData($acc);
        }
        View::json($out, $out['ok'] ? 200 : 409);
    }
}
