<?php
/** @var ?array $user @var ?array $profile @var array $feed @var ?array $activity @var array $news @var ?array $online @var array $server @var array $group @var array $discord */
// Home: news + latest unboxings from the server + (signed in) own Steam profile card and today's activity.
$feedRows = [];
foreach ($feed as $f) {
    $it = Items::get((int)$f['type'], (string)$f['item_key']);
    if ($it === null) {
        continue;
    }
    $b = Items::brief($it);
    $st = (int)$f['stattrak'] >= 0 && in_array($b['t'], [Items::SKIN, Items::MUSIC], true);
    $sv = (int)($f['souvenir'] ?? 0) > 0;
    $what = match ((string)$f['kind']) { 'tradeup' => t('Trade Up'), 'drop' => t('End of match drop'), default => (string)$f['source'] };
    $feedRows[] = $b + ['st' => $st && !$sv, 'sv' => $sv, 'player' => (string)$f['player'], 'what' => $what, 'stamp' => (int)$f['stamp'],
        'wear' => Items::hasWear($it) && (float)$f['wear'] > 0 ? Items::WEAR_NAMES[Items::wearGrade((float)$f['wear'])] : ''];
}
// server box under the feed (address, map + players below), A2S via ServerQuery; config home_ip '' = no box
$srvCfg = (array)Cfg::get('server', []);
$srvIp = (string)($srvCfg['home_ip'] ?? '');
$srvLabel = (string)($srvCfg['home_ip_label'] ?? 'IP');
$srvMap = basename((string)($server['map'] ?? ''));
$ago = static function (int $t): string {
    $d = max(0, time() - $t);
    return $d < 60 ? t('just now') : ($d < 3600 ? t('{n} min ago', ['n' => intdiv($d, 60)])
        : ($d < 86400 ? t('{n} h ago', ['n' => intdiv($d, 3600)]) : t('{n} d ago', ['n' => intdiv($d, 86400)])));
};
?>
<section class="home">
  <div class="home-col">
    <?php if ($news): ?>
    <div class="panel news">
      <div class="panel-title"><?= View::icon('news') ?> <?= te('News') ?></div>
      <?php foreach ($news as $n): ?>
        <article class="news-row<?= ($n['image'] ?? '') === '' ? ' no-thumb' : '' ?>">
          <?php if (($n['image'] ?? '') !== ''): ?><div class="news-thumb"><img src="<?= View::e($n['image']) ?>" alt="" loading="lazy"></div><?php endif; ?>
          <div class="news-body">
            <div class="news-date"><?= View::e($n['date'] ?? '') ?></div>
            <h3><?= View::e($n['title'] ?? '') ?></h3>
            <p><?= View::e($n['text'] ?? '') ?></p>
          </div>
        </article>
      <?php endforeach; ?>
    </div>
    <?php endif; ?>
    <div class="panel feed">
      <div class="panel-title"><?= View::icon('case') ?> <?= te('Latest from the server') ?></div>
      <div class="feed-list">
      <?php foreach ($feedRows as $f): ?>
        <div class="feed-row" style="--rc:<?= View::e(Items::RARITY_COLOR[$f['r']] ?? '#b0c3d9') ?>">
          <div class="feed-pic"><img src="<?= View::e($f['img']) ?>" alt="" loading="lazy" referrerpolicy="no-referrer"></div>
          <div class="feed-body">
            <div class="feed-item<?= $f['sv'] ? ' tile-sv' : ($f['st'] ? ' tile-st' : '') ?>"><?= View::e(($f['sv'] ? 'Souvenir ' : ($f['st'] ? 'StatTrak™ ' : '')) . $f['full']) ?><?php if ($f['wear'] !== ''): ?> <span class="muted">(<?= View::e($f['wear']) ?>)</span><?php endif; ?></div>
            <div class="feed-who"><b><?= View::e($f['player']) ?></b> &middot; <?= View::e($f['what']) ?> &middot; <span class="muted"><?= View::e($ago($f['stamp'])) ?></span></div>
          </div>
        </div>
      <?php endforeach; ?>
      <?php if (!$feedRows): ?><p class="muted pad"><?= te('Nothing opened yet.') ?></p><?php endif; ?>
      </div>
      <?php if ($srvIp !== ''): ?>
      <div class="home-srv" id="home-srv">
        <div class="home-srv-ip"><?php if ($srvLabel !== ''): ?><span><?= View::e($srvLabel) ?>:</span> <?php endif; ?><?= View::e($srvIp) ?></div>
        <div class="home-srv-info" data-srv="info"><?php if ($server['online']): ?><?= te('Map:') ?> <b><?= View::e($srvMap) ?></b><i></i><?= te('Players:') ?> <b><?= (int)$server['players'] ?>/<?= (int)$server['max'] ?></b><?php else: ?><span class="muted"><?= te('Server is offline right now') ?></span><?php endif; ?></div>
      </div>
      <?php endif; ?>
    </div>
  </div>

  <?php // the CS2 / Steam group cards on BOTH Home views (signed out = no hours, "Join the group"); the Steam group card only
    // when its link is set (Admin panel). Signed in = the player's hours on our server under the Steam hours (all days of
    // uc_activity = time on T / CT, not spectating, not AFK - counted by the game loader)
    $srvSecs = $user !== null ? (int)(Db::one('SELECT COALESCE(SUM(seconds), 0) AS s FROM uc_activity WHERE account_id = ?',
        [(int)$user['account_id']])['s'] ?? 0) : null;
    $dc = $discord ?? ['on' => false];
    $cards = static function () use ($profile, $group, $srvSecs, $dc): void { ?>
    <div class="prof-games">
      <?php foreach (Profile::APPS as $app => $g): $row = $profile['games'][$app] ?? null; ?>
        <div class="game-row">
          <a class="game-link" href="https://store.steampowered.com/app/<?= (int)$app ?>/" target="_blank" rel="noopener noreferrer" aria-label="<?= te('{name} on Steam', ['name' => $g['name']]) ?>"></a>
          <img src="<?= View::e($g['img']) ?>" alt="">
          <span class="game-name"><?= View::e($g['name']) ?></span>
          <span class="game-hours">
            <b><?= te('{h} hrs on record', ['h' => $row !== null ? Profile::hours((int)$row['minutes']) : '-']) ?></b>
            <?php if ($app === 730 && $srvSecs !== null): ?><small class="game-srv"><?= te('{h} hrs on our server (T / CT)', ['h' => Profile::hours(intdiv($srvSecs, 60))]) ?></small><?php endif; ?>
          </span>
        </div>
      <?php endforeach; ?>
      <?php // 3rd card = the Steam group (link from the Admin panel), money every match for members
        $gi = $group['info'] ?? null; $gpay = (float)($group['pay'] ?? 0); ?>
      <?php if (($group['url'] ?? '') !== ''): ?>
      <div class="game-row group-row">
        <a class="game-link" href="<?= View::e($group['url']) ?>" target="_blank" rel="noopener noreferrer" aria-label="<?= te('Our Steam group') ?>"></a>
        <span class="group-pic">
          <?php if ($gi && $gi['avatar'] !== ''): ?><img src="<?= View::e($gi['avatar']) ?>" alt="" referrerpolicy="no-referrer"><?php endif; ?>
          <span class="group-label">STEAM<b>GROUP</b></span>
        </span>
        <span class="game-name group-name">
          <?= View::e($gi && $gi['name'] !== '' ? $gi['name'] : t('Our Steam group')) ?>
          <small><?= te('Official Steam group') ?><?= $gi ? ' &middot; ' . View::e(tn((int)$gi['count'], '1 member', '{n} members')) . ($gi['online'] > 0 ? ' &middot; ' . te('{n} online', ['n' => (int)$gi['online']]) : '') : '' ?></small>
        </span>
        <span class="game-hours group-pay">
          <?php if ($gpay > 0): ?><b class="group-money">+<?= View::e(Money::show($gpay)) ?> <i><?= te('every match') ?></i></b><?php endif; ?>
          <?php if (!empty($group['case'])): // + 1 random case 00:00 - 07:59 ?><b class="group-money group-case"><?= te('+1 case') ?> <i><?= te('every match {from} - {to}', ['from' => '00:00', 'to' => '07:59']) ?></i></b><?php endif; ?>
          <?php if ($group['member']): ?>
            <span class="group-in" title="<?= te('You get the money at the end of every match you play on the server') ?>">&#10003; <?= te('You are in the group') ?></span>
          <?php else: ?>
            <a class="btn btn-steam game-btn" href="<?= View::e($group['url']) ?>" target="_blank" rel="noopener noreferrer" data-steam="steam://openurl/<?= View::e($group['url']) ?>" data-title="<?= te('Join the group') ?>"><?= View::icon('login', 'ico ico-s') ?> <?= te('Join the group') ?></a>
          <?php endif; ?>
        </span>
      </div>
      <?php endif; ?>
      <?php // the Discord card, same look as the Steam group one; only when the bot is set up and on our Discord server ?>
      <?php if (!empty($dc['on'])): $kx = rtrim(rtrim(number_format((float)$dc['killX'], 2, '.', ''), '0'), '.'); ?>
      <div class="game-row group-row dc-row">
        <?php if ($dc['url'] !== ''): ?><a class="game-link" href="<?= View::e($dc['url']) ?>" target="_blank" rel="noopener noreferrer" aria-label="<?= te('Our Discord') ?>"></a><?php endif; ?>
        <span class="group-pic dc-pic">
          <?php if ($dc['icon'] !== ''): ?><img src="<?= View::e($dc['icon']) ?>" alt="" referrerpolicy="no-referrer"><?php else: ?><span class="dc-logo"><?= View::icon('discord') ?></span><?php endif; ?>
          <span class="group-label dc-label">DISCORD<b>SERVER</b></span>
        </span>
        <span class="game-name group-name">
          <?= View::e($dc['name']) ?>
          <small><?= te('Official Discord') ?><?= $dc['members'] > 0 ? ' &middot; ' . View::e(tn((int)$dc['members'], '1 member', '{n} members')) : '' ?><?= $dc['online'] > 0 ? ' &middot; ' . te('{n} online', ['n' => (int)$dc['online']]) : '' ?></small>
        </span>
        <span class="game-hours group-pay">
          <b class="group-money"><?= te('kill money +x{x}', ['x' => $kx]) ?> <i><?= te('always') ?></i></b>
          <b class="group-money group-case"><?= te('+1 case') ?> <i><?= te('every match {from} - {to}', ['from' => '00:00', 'to' => '07:59']) ?></i></b>
          <?php if ($dc['linked'] && $dc['inGuild']): ?>
            <span class="group-in" title="<?= te('Linked to your game account: the case and the kill money come while you are on our Discord') ?>">&#10003; <?= te('Linked: {name}', ['name' => $dc['dname']]) ?></span>
          <?php elseif ($dc['linked'] && $dc['url'] !== ''): ?>
            <a class="btn btn-discord game-btn" href="<?= View::e($dc['url']) ?>" target="_blank" rel="noopener noreferrer"><?= View::icon('discord', 'ico ico-s') ?> <?= te('Come back') ?></a>
          <?php elseif ($dc['signedIn']): ?>
            <button type="button" class="btn btn-discord game-btn" data-dc-open><?= View::icon('discord', 'ico ico-s') ?> <?= te('Link your Discord') ?></button>
          <?php elseif ($dc['url'] !== ''): ?>
            <a class="btn btn-discord game-btn" href="<?= View::e($dc['url']) ?>" target="_blank" rel="noopener noreferrer"><?= View::icon('discord', 'ico ico-s') ?> <?= te('Join our Discord') ?></a>
          <?php endif; ?>
        </span>
      </div>
      <?php endif; ?>
    </div>
  <?php }; ?>
  <?php if ($user): ?>
  <?php
    $pr = $profile['profile'] ?? [];
    $avatar = (string)(($pr['avatar'] ?? '') !== '' ? $pr['avatar'] : $user['avatar']);
    $ids = Profile::ids((int)$user['account_id']);
    $info = [['Steam ID', $user['id64']], ['SteamID', $ids['steam2']]];
    if (($profile['level'] ?? null) !== null) { $info[] = [t('Steam level'), (string)$profile['level']]; }
  ?>
  <div class="showcase is-profile">
    <div class="prof-head">
      <div class="prof-avatar">
        <?php if ($avatar !== ''): ?><img src="<?= View::e($avatar) ?>" alt="" referrerpolicy="no-referrer"><?php else: ?><span><?= View::e(mb_strtoupper(mb_substr($user['name'], 0, 1))) ?></span><?php endif; ?>
      </div>
      <h2 class="prof-name"><?= View::e($user['name']) ?></h2>
      <?php [$rankName, $rankColor] = Online::rank($online ? (string)$online['flags'] : Online::lastFlags((int)$user['account_id'])); ?>
      <div class="prof-rank" style="--rk:<?= View::e($rankColor) ?>"><?= View::e($rankName) ?></div>
      <dl class="prof-info">
        <?php foreach ($info as [$k, $v]): ?><div><dt><?= View::e($k) ?></dt><dd><?= View::e($v) ?></dd></div><?php endforeach; ?>
      </dl>
    </div>
    <?php if ($activity): ?>
      <a class="home-act" href="/activity">
        <span class="muted"><?= te('Played today') ?></span>
        <strong><?= intdiv($activity['seconds'], 3600) ?>h <?= str_pad((string)intdiv($activity['seconds'] % 3600, 60), 2, '0', STR_PAD_LEFT) ?>m</strong>
        <?php $next = null; foreach ($activity['goals'] as $g) { if (!$g['done'] && !$g['late']) { $next = $g; break; } } ?>
        <span class="muted"><?= $next ? te('Next goal: {h} h - {what}', ['h' => rtrim(rtrim(number_format($next['hours'], 1, '.', ''), '0'), '.'), 'what' => $next['what']]) : te('Every goal for today is done or out of reach') ?></span>
      </a>
    <?php endif; ?>
    <?php $cards(); ?>
    <div class="home-btns">
      <a class="btn btn-ghost" href="/inventory"><?= View::icon('inventory', 'ico ico-s') ?> <?= te('Inventory') ?></a>
      <a class="btn btn-ghost" href="/cases"><?= View::icon('case', 'ico ico-s') ?> <?= te('Cases') ?></a>
      <?php if (!$online): ?><a class="btn btn-green" href="<?= View::e(App::playUrl()) ?>"><?= View::icon('play', 'ico ico-s') ?> <?= te('Join the server') ?></a><?php endif; ?>
    </div>
  </div>
  <?php else: ?>
  <div class="showcase is-guest">
    <div class="guest-card">
      <h2><?= te('Your CS2 inventory, on the web') ?></h2>
      <p><?= te('Open cases, equip skins, knives, gloves, agents, charms, music kits, pins and graffiti, put stickers, patches and name tags on, trade up and use the market. Everything you do here is in the game on the server.') ?></p>
      <a class="btn btn-steam" href="/login?back=/inventory"><?= View::icon('login', 'ico ico-s') ?> <?= te('Sign in through Steam') ?></a>
      <a class="btn btn-ghost" href="/cases"><?= View::icon('case', 'ico ico-s') ?> <?= te('Look at the cases') ?></a>
      <?php /* short note that the sign-in is safe (official Steam OpenID, Steam.php) + steamcommunity.com/dev */ ?>
      <div class="guest-safe">
        <div class="guest-safe-head"><?= View::icon('tos', 'ico ico-s') ?> <?= te('Safe Steam sign-in') ?></div>
        <p><?= te('You sign in on Steam\'s own official page. We never see your password or Steam Guard code and we get no access to your account - Steam only tells us your Steam ID, so we know which inventory is yours.') ?></p>
        <a href="https://steamcommunity.com/dev" target="_blank" rel="noopener noreferrer"><?= te('How Steam sign-in works: {link}', ['link' => 'steamcommunity.com/dev']) ?></a>
      </div>
    </div>
    <?php $cards(); ?>
  </div>
  <?php endif; ?>
</section>
<div class="modal" id="modal" hidden></div>
