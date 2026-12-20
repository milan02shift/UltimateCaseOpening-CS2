<?php
/** @var string $content @var string $view @var string $title @var ?array $user */
$site = (string)Cfg::get('site_name', 'UCO');
$discordUrl = (string)Cfg::get('discord_url', '');   // '' = no Discord button
// Play / Join = the steam://connect link itself (the Steam overlay browser does not follow a server redirect to
// steam://, it only spins)
$playHref = App::playUrl();
// the server XP rank row of CS2's player card, under the picture in the profile menu (Xp.php = the loader's rank math)
$xpRow = $user ? Xp::of((int)$user['account_id']) : null;
// rank up Care Packages waiting = the parachute lights up, a click = pick 2 of 4
$careWaiting = $xpRow ? Care::waiting((int)$user['account_id']) : 0;
// a Care Package comes only in a match with that many players (loader FullDropsMinPlayers)
$careMin = $xpRow ? (int)(Cfg::game('uc_cases_drops_min_players') ?? '10') : 0;
$careIdle = $careMin > 0 ? t('Next rank up (in a match with {n}+ players): a Care Package - pick 2 of 4', ['n' => $careMin])
    : t('Next rank up: a Care Package - pick 2 of 4');
$bg = preg_replace('/[^a-z0-9_]/', '', (string)Cfg::get('background_map', 'de_mirage')) ?: 'de_mirage';
$page = $page ?? $view;
$groups = ['inventory' => ['inventory', 'loadout', 'tradeup'], 'cases' => ['cases', 'case']];
$nav = static fn(string $p): string => $page === $p || ($page !== 'admin' && in_array($view, $groups[$p] ?? [], true)) ? ' is-active' : '';
$viewOf = $viewOf ?? null;              // admin panel: whose inventory is shown (look only)
$tosTip = t('Terms of Service · No real money - everything is earned by playing · Not affiliated with Valve');   // tooltip of the red shield
$here = in_array($view, ['loadout', 'inventory', 'cases', 'store', 'activity', 'tradeup', 'trade', 'gifts'], true) ? '/' . $view : '/';
$balance = $balance ?? null;            // USD (uc_players.balance), null = not shown
// Signed in but never in the game (App::page noRow): the money button shows the start money he gets with his first
// money (the game's first join or a coupon - Money::credit makes his row with it), so the coupon box works for him too
if ($user && $balance === null && !empty($noRow)) {
    $balance = (float)Cfg::get('start_balance', 500000.0);
}
$online = $online ?? null;              // ucw_online row = he is on the game server
$isAdmin = false;                       // Admin panel button: any tab his rank may open (the page checks again)
if ($user) {
    try {
        $isAdmin = Admin::tabs((int)$user['account_id']) !== [];
    } catch (Throwable) {
        $isAdmin = false;
    }
}
// Steam overlay browser: the lite look (site.css "lite look")
$lite = str_contains($_SERVER['HTTP_USER_AGENT'] ?? '', 'Valve Steam');
?><!doctype html>
<html lang="<?= View::e(I18n::htmlLang()) ?>" data-lang="<?= View::e(I18n::lang()) ?>"<?= $lite ? ' class="is-lite"' : '' ?>>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= View::e($title) ?> - <?= View::e($site) ?></title>
<link rel="preload" href="/assets/fonts/Rajdhani-SemiBold.ttf" as="font" type="font/ttf" crossorigin>
<link rel="stylesheet" href="<?= View::asset('assets/css/site.css') ?>">
<link rel="preconnect" href="https://3d.chainskins.net">
<link rel="preconnect" href="https://3dassets.chainskins.net" crossorigin>
<link rel="icon" href="<?= View::asset('assets/img/logo.svg') ?>" type="image/svg+xml">
</head>
<?php /* data-csrf: pages without page-data (home, activity, cases ...) still post - Care Package, Discord code, friend code */ ?>
<body class="v-<?= View::e($view) ?> p-<?= View::e($page) ?>"<?= $user ? ' data-csrf="' . View::e(Auth::csrf()) . '"' : '' ?>>
<div class="bg" style="background-image:url('/img/maps/<?= $bg ?>.jpg?v=<?= (int)@filemtime(PUB_DIR . '/img/maps/' . $bg . '.jpg') ?>')"></div>
<div class="bg-tint"></div>

<?php // ONE bar at the top, like the CS2 main menu: pages, money, profile, Terms ?>
<header class="topbar" aria-label="Main">
  <?php // the page buttons are in the middle of the bar, the Play button next to the logo ?>
  <div class="tb-left">
    <a class="tb-brand" href="/" aria-label="Home">
      <img src="<?= View::asset('assets/img/logo.svg') ?>" alt="">
      <span class="tb-brand-text"><?= View::e($site) ?></span>
    </a>
    <a class="tb-play<?= $nav('play') ?>" href="<?= View::e($playHref) ?>" data-tip="<?= te('Join the server') ?>"><?= View::icon('play') ?><span><?= te('Play') ?></span></a>
    <?php /* language flag next to Play */
    $lg = I18n::LANGS[I18n::lang()]; ?>
    <button class="tb-lang" type="button" data-pop="pop-lang" data-tip="<?= View::e($lg[0]) ?>" aria-label="<?= te('Language') ?>"><img src="<?= View::asset('assets/img/flags/' . $lg[1] . '.svg') ?>" alt=""></button>
  </div>
  <div class="tb-fill"></div>
  <nav class="tb-nav">
    <?php /* dot: the player's items changed */
    $idot = $user && InvDot::on((int)$user['account_id']); ?>
    <a class="tb-btn<?= $nav('inventory') ?>" href="/inventory" data-tip="<?= te('Inventory') ?>"><?= View::icon('inventory') ?><?= $idot ? '<i class="tb-dot is-inv"></i>' : '' ?></a>
    <a class="tb-btn<?= $nav('cases') ?>" href="/cases" data-tip="<?= te('Cases') ?>"><?= View::icon('case') ?></a>
    <a class="tb-btn<?= $nav('store') ?>" href="/store" data-tip="<?= te('Store') ?>"><?= View::icon('store') ?></a>
    <?php /* a dot when a trade offer waits for the player - red = he said !yes (look now), yellow = answer it */
    $tdot = $user ? Trade::dot((int)$user['account_id']) : 0; ?>
    <a class="tb-btn<?= $nav('trade') ?>" href="/trade" data-tip="<?= te('Trade with a player') ?>"><?= View::icon('trade') ?><?= $tdot ? '<i class="tb-dot' . ($tdot === 1 ? ' is-yes' : '') . '"></i>' : '' ?></a>
    <a class="tb-btn<?= $nav('gifts') ?>" href="/gifts" data-tip="<?= te('Gifts') ?>"><?= View::icon('gift') ?></a>
    <a class="tb-btn<?= $nav('activity') ?>" href="/activity" data-tip="<?= te('Daily activity') ?>"><?= View::icon('clock') ?></a>
    <?php if ($discordUrl !== ''): ?>
    <a class="tb-btn" href="<?= View::e($discordUrl) ?>" target="_blank" rel="noopener noreferrer" data-tip="Discord"><?= View::icon('discord') ?></a>
    <?php endif; ?>
  </nav>
  <div class="tb-fill"></div>
  <div class="tb-right">
    <?php if ($viewOf): /* admin panel: whose inventory this is */ ?>
    <a class="tb-view" href="/admin" data-tip="<?= te('Inventory of {name} - look only', ['name' => $viewOf['name']]) ?>">
      <?php if ($viewOf['avatar'] !== ''): ?><img src="<?= View::e($viewOf['avatar']) ?>" alt="" referrerpolicy="no-referrer"><?php else: ?><span><?= View::e(mb_strtoupper(mb_substr($viewOf['name'], 0, 1))) ?></span><?php endif; ?>
      <i class="rail-dot<?= $viewOf['on'] ? ' is-on' : '' ?>"></i>
      <small><?= View::e($viewOf['name']) ?></small>
    </a>
    <?php endif; ?>
    <?php if ($user && $balance !== null): // the money opens the coupon box ?>
    <button type="button" class="wallet<?= $balance < 0 ? ' is-debt' : ($balance >= Money::max() ? ' is-full' : '') ?>" data-pop="pop-wallet" data-tip="<?= $balance < 0 ? te('You owe {money} - your next earnings pay it back first', ['money' => Money::show(-$balance)]) : ($balance >= Money::max() ? te('Your wallet is full ({max}) - money over that is lost, spend some', ['max' => Money::show(Money::max())]) : te('Your balance - click to enter a coupon')) ?>" id="wallet"><?= View::e(Money::show($balance)) ?></button>
    <?php endif; ?>
    <a class="tb-btn tb-tos<?= $nav('terms') ?>" href="/terms" data-tip="<?= View::e($tosTip) ?>"><?= View::icon('tos') ?></a>
    <?php if ($isAdmin): /* Admin panel button, right after the red shield */ ?>
    <a class="tb-btn tb-admin<?= $nav('admin') ?>" href="/admin" data-tip="<?= te('Admin panel') ?>"><?= View::icon('admin') ?></a>
    <?php endif; ?>
    <?php if ($user): ?>
      <button class="tb-me" type="button" data-pop="pop-profile" data-tip="<?= View::e($user['name']) ?>" aria-label="<?= te('Profile') ?>">
        <?php if ($user['avatar'] !== ''): ?><img src="<?= View::e($user['avatar']) ?>" alt="" referrerpolicy="no-referrer"><?php else: ?><span><?= View::e(mb_strtoupper(mb_substr($user['name'], 0, 1))) ?></span><?php endif; ?>
        <i class="rail-dot<?= $online ? ' is-on' : '' ?>"></i>
      </button>
    <?php else: ?>
      <a class="tb-me tb-guest" href="/login?back=<?= View::e($here) ?>" data-tip="<?= te('Sign in through Steam') ?>"><?= View::icon('user') ?></a>
    <?php endif; ?>
  </div>
</header>

<main class="main">
<?php if ($user && !$viewOf && $online === null && in_array($view, ['inventory', 'loadout', 'cases', 'case', 'store', 'tradeup', 'trade', 'gifts'], true)): ?>
  <div class="offline-bar" id="offline-bar">
    <?= View::icon('lock', 'ico ico-s') ?>
    <span><?= te('You are not on the server. Join it to open cases, equip, trade or sell - looking works without it.') ?></span>
    <a class="btn btn-green btn-s" href="<?= View::e($playHref) ?>"><?= te('Join the server') ?></a>
  </div>
<?php endif; ?>
<?= $content ?>
</main>
<?php if ($user && $balance !== null): // the coupon box under the money (site.js couponInit) ?>
<div class="pop pop-wallet" id="pop-wallet" hidden>
  <div class="ref-head"><?= te('Coupon') ?></div>
  <div class="ref-enter"><input type="text" id="cpn-in" maxlength="20" placeholder="XXXX-XXXX-XXXX" autocomplete="off" spellcheck="false"><button type="button" class="btn btn-green btn-s" id="cpn-go"><?= te('Redeem') ?></button></div>
  <p class="muted ref-txt"><?= te('Got a coupon code? Type it here - the money comes at once. Every coupon works once per player.') ?></p>
</div>
<?php endif; ?>
<?php if ($user): ?>
<div class="pop pop-profile" id="pop-profile" hidden>
  <div class="pop-user">
    <?php if ($user['avatar'] !== ''): ?><img src="<?= View::e($user['avatar']) ?>" alt="" referrerpolicy="no-referrer"><?php endif; ?>
    <div><strong><?= View::e($user['name']) ?></strong><span class="muted"><?= $online ? te('On the server') : te('Not on the server') ?></span></div>
  </div>
  <?php if ($xpRow):
      $xpTip = Xp::tip($xpRow);
      // live + fills like CS2 (site.js Xpb) ?>
  <div class="pop-xp" id="pop-xp" data-acc="<?= (int)$user['account_id'] ?>" data-total="<?= (int)$xpRow['total'] ?>" data-per="<?= (int)$xpRow['per'] ?>" data-names="<?= View::e(json_encode(Xp::names())) ?>">
    <img class="pop-xp-ico" src="<?= View::asset('img/xp/level' . $xpRow['rank'] . '.webp') ?>" alt="">
    <div class="pop-xp-main">
      <div class="pop-xp-name"><?= View::e(Xp::title($xpRow['rank'])) ?></div>
      <div class="pop-xp-line">
        <div class="pop-xp-bar" data-tip="<?= View::e($xpTip) ?>"><i style="width: <?= $xpRow['pct'] ?>%"></i></div>
        <button type="button" class="pop-xp-drop<?= $careWaiting > 0 ? ' is-on' : '' ?>" id="care-open" data-n="<?= $careWaiting ?>" data-tip="<?= View::e($careWaiting > 1 ? t('Drop waiting ({n}) - open it', ['n' => $careWaiting]) : ($careWaiting > 0 ? t('Drop waiting - open it') : $careIdle)) ?>" data-tip-idle="<?= View::e($careIdle) ?>"><img src="<?= View::asset('assets/img/care_package.svg') ?>" alt=""><?= $careWaiting > 1 ? '<b>' . $careWaiting . '</b>' : '' ?></button>
      </div>
    </div>
  </div>
  <?php endif; ?>
  <?php /* the player's invite code, filled by site.js refInit when the menu opens */ ?>
  <div class="pop-ref" id="pop-ref" hidden></div>
  <a class="pop-link" href="https://steamcommunity.com/profiles/<?= View::e($user['id64']) ?>" target="_blank" rel="noopener noreferrer"><?= View::icon('ext') ?> <?= te('Steam profile') ?></a>
  <form method="post" action="/logout"><input type="hidden" name="csrf" value="<?= View::e(Auth::csrf()) ?>"><button class="pop-link" type="submit"><?= View::icon('power') ?> <?= te('Sign out') ?></button></form>
</div>
<?php endif; ?>

<div class="pop pop-lang" id="pop-lang" hidden>
  <?php foreach (I18n::LANGS as $code => [$lname, $lflag]): ?>
  <button type="button" class="lang-pick<?= $code === I18n::lang() ? ' is-active' : '' ?>" data-lang-pick="<?= View::e($code) ?>"><img src="<?= View::asset('assets/img/flags/' . $lflag . '.svg') ?>" alt=""><span><?= View::e($lname) ?></span></button>
  <?php endforeach; ?>
</div>

<div class="toast" id="toast" role="status" aria-live="polite"></div>
<?php if (($ljs = I18n::jsUrl()) !== ''): ?><script src="<?= View::e($ljs) ?>" defer></script>
<?php endif; ?><script src="<?= View::asset('assets/js/site.js') ?>" defer></script>
</body>
</html>
