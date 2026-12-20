<?php
/** @var ?array $user @var string $tab @var ?array $act @var ?array $bonus @var ?array $top @var ?array $invites */
$hm = static fn(int $s): string => t('{h}h {m}m', ['h' => intdiv($s, 3600), 'm' => str_pad((string)intdiv($s % 3600, 60), 2, '0', STR_PAD_LEFT)]);
$tabs = ['day' => t('My day'), 'bonus' => t('Bonuses'), 'top' => t('Most active'), 'invites' => t('Invites')];
?>
<section class="soon act-page">
  <header class="top-head"><h1><?= te('Daily activity') ?></h1></header>
  <?php /* Bonuses tab: what the night, the ranks and the goals give + who reached the goals and how often */ ?>
  <nav class="lo-tabs act-tabs">
    <?php foreach ($tabs as $id => $label): ?>
      <a href="/activity<?= $id === 'day' ? '' : '?tab=' . $id ?>" class="<?= $id === $tab ? 'is-active' : '' ?>"><?= View::e($label) ?></a>
    <?php endforeach; ?>
  </nav>

  <?php if ($tab === 'day'): ?>
  <div class="panel act-card">
    <?php if (!$user): ?>
      <p><?= th('Play on the server every day and get money, cases and a kill money bonus. <a href="{url}">Sign in through Steam</a> to see your goals.', ['url' => '/login?back=/activity']) ?></p>
    <?php else: ?>
      <div class="act-head">
        <div><span class="muted"><?= te('Played today') ?></span><strong><?= View::e($hm($act['seconds'])) ?></strong></div>
        <div><span class="muted"><?= te('Server time') ?></span><strong><?= View::e($act['clock']) ?></strong></div>
        <div><span class="muted"><?= te('Day ends in') ?></span><strong><?= View::e($hm($act['left'])) ?></strong></div>
      </div>
      <ul class="act-goals">
        <?php foreach ($act['goals'] as $g): $p = min(100, (int)floor($act['seconds'] * 100 / max(1, $g['need']))); ?>
          <li class="<?= $g['done'] ? 'is-done' : ($g['late'] ? 'is-late' : '') ?>">
            <span class="act-mark"><?= $g['done'] ? '&#10003;' : ($g['late'] ? '&#10007;' : '') ?></span>
            <span class="act-h"><?= te('{n} h', ['n' => rtrim(rtrim(number_format($g['hours'], 1, '.', ''), '0'), '.')]) ?></span>
            <span class="act-what"><?= View::e($g['what']) ?></span>
            <span class="act-bar"><i style="width:<?= $g['done'] ? 100 : $p ?>%"></i></span>
            <span class="act-left muted"><?= $g['done'] ? te('done') : ($g['late'] ? te('not enough time left today') : te('{time} to go', ['time' => $hm(max(0, $g['need'] - $act['seconds']))])) ?></span>
          </li>
        <?php endforeach; ?>
      </ul>
      <p class="muted"><?= th('Only time on a team counts (not spectating, not AFK). The game pays a goal the moment you reach it - also cases go straight into your inventory. A new day starts at 00:00 server time. Shown values update every minute in game. What else raises your money: <a href="{url}">Bonuses</a>.', ['url' => '/activity?tab=bonus']) ?></p>
    <?php endif; ?>
  </div>

  <?php elseif ($tab === 'bonus'): $b = $bonus; ?>
  <div class="panel act-card act-bonus">
    <div class="act-head">
      <div><span class="muted"><?= te('Server time') ?></span><strong><?= View::e($b['clock']) ?></strong></div>
      <div class="<?= $b['nightNow'] ? 'is-on' : '' ?>"><span class="muted"><?= te('Night bonus') ?></span><strong><?= $b['nightNow'] ? te('ON now') : te('off now') ?></strong></div>
      <div><span class="muted"><?= te('Night hours') ?></span><strong><?= View::e($b['nightFrom'] . ' - ' . $b['nightTo']) ?></strong></div>
    </div>

    <h3><?= te('Night {from} - {to} (server time)', ['from' => $b['nightFrom'], 'to' => $b['nightTo']]) ?></h3>
    <ul class="bonus-list">
      <?php if ((float)$b['nightPct'] > 0): ?>
        <li><?= th('<b class="bx">+{pct}%</b> money for every kill.', ['pct' => $b['nightPct']]) ?></li>
      <?php endif; ?>
      <?php if ($b['nightCase']): ?>
        <li><?= th('<b class="bx">+1</b> free random case for everybody on T or CT at the end of every match.') ?></li>
      <?php endif; ?>
      <?php if ((float)$b['nightX'] > 1): ?>
        <li><?= th('<b class="bx">x{x}</b> money for every kill.', ['x' => $b['nightX']]) ?></li>
      <?php endif; ?>
      <?php if ($b['nightDrops'] > 1): ?>
        <li><?= th('<b class="bx">x{n}</b> end-of-match drops: everybody gets {n} drops instead of one, the MVP {n} Coverts, the unique map drops {n} times as many - and never the same item twice.', ['n' => (int)$b['nightDrops']]) ?></li>
      <?php endif; ?>
    </ul>

    <?php if ($b['mine']): // a bonus of this player only, for some hours ?>
      <h3><?= te('Your own bonus') ?></h3>
      <ul class="bonus-list">
        <li><b class="bx">x<?= View::e(RankBonus::x($b['mine']['x'])) ?></b> <?= $b['mine']['until'] ? th('money for every kill until <b>{date}</b> (server time)',
          ['date' => (new DateTimeImmutable('@' . $b['mine']['until']))->setTimezone(Activity::tz())->format('d/m/Y H:i')]) : te('money for every kill') ?></li>
      </ul>
      <p class="muted"><?= te('This one and your rank are not added together - the better one counts.') ?></p>
    <?php endif; ?>
    <?php if ($b['flags']): ?>
      <h3><?= te('Kill money by role') ?></h3>
      <p class="muted"><?= te('Only ONE counts - the first one in this list that you have.') ?></p>
      <ul class="bonus-list bonus-roles">
        <?php foreach ($b['flags'] as $f): ?>
          <li><b class="bx">x<?= View::e($f['x']) ?></b> <?php if ($f['flag'] !== ''): ?><span class="flag">[<?= View::e($f['flag']) ?>]</span> <?php endif; ?><?= View::e($f['who']) ?></li>
        <?php endforeach; ?>
      </ul>
      <?php if (in_array(true, array_column($b['flags'], 'free'), true)): // the promo bonus does not add to a VIP / admin rank ?>
        <p class="muted"><?= te('The bonus for the name / clan tag is only for players without VIP or an admin rank.') ?></p>
      <?php endif; ?>
    <?php endif; ?>

    <?php if ($b['goalX']): ?>
      <h3><?= te('Daily activity') ?></h3>
      <ul class="bonus-list">
        <li><?= th('<b class="bx">x{x}</b> money for every kill until 00:00 after {h} hours played that day (<a href="{url}">My day</a>).', ['x' => $b['goalX']['x'], 'h' => $b['goalX']['hours'], 'url' => '/activity']) ?></li>
      </ul>
    <?php endif; ?>

    <h3><?= te('How they add up') ?></h3>
    <?php if ($b['stack'] === 2): ?>
      <?php $top1 = $b['flags'][0] ?? null; $sum = (float)$b['nightX'] + (float)($top1['x'] ?? 0) + (float)($b['goalX']['x'] ?? 0); ?>
      <p><?php if ($top1 && $b['goalX']): ?><?= th('Bonuses you have are <b>added</b>, not multiplied: {who} x{a} + night x{b} + {h} h x{c} = <b>x{sum}</b> - a $1 kill pays ${sum}. One bonus alone = that bonus, none = x1.',
        ['who' => $top1['who'], 'a' => $top1['x'], 'b' => $b['nightX'], 'h' => $b['goalX']['hours'], 'c' => $b['goalX']['x'], 'sum' => Activity::num($sum)]) ?><?php else: ?><?= th('Bonuses you have are <b>added</b>, not multiplied. One bonus alone = that bonus, none = x1.') ?><?php endif; ?></p>
    <?php else: ?>
      <p><?= te('Bonuses you have are multiplied with each other.') ?></p>
    <?php endif; ?>
    <p class="muted"><?= te('Bonuses work on kill money only. Goal prizes, drops and chickens are never multiplied. Under {n} players a kill pays ${money}; from {n} players up it depends on the K/D of the player you killed.', ['n' => (int)$b['killFrom'], 'money' => $b['killReward']]) ?></p>

    <?php if ($b['dropsOn']): ?>
      <h3><?= te('End-of-match drops') ?></h3>
      <ul class="bonus-list">
        <li><?= te('Every player on T or CT at the end of the match gets a drop window here on the site (it opens by itself; you take it while you are on the server).') ?></li>
        <li><?= $b['dropsMin'] > 0
            ? th('<b>Rank up</b> with {p}+ players (a won match, {n} lost in a row, or 2 wins after changing team yourself): a <b>Care Package</b> - pick 2 of 4: a random case, a random gun skin (the player with the most MVPs: a Covert), 2 random stickers or graffiti.', ['p' => (int)$b['dropsMin'], 'n' => Xp::losses()])
            : th('<b>Rank up</b> (a won match, {n} lost in a row, or 2 wins after changing team yourself): a <b>Care Package</b> - pick 2 of 4: a random case, a random gun skin (the player with the most MVPs: a Covert), 2 random stickers or graffiti.', ['n' => Xp::losses()]) ?></li>
        <li><?= $b['dropsMin'] > 0
            ? th('<b>No rank up</b> with {p}+ players (lost, draw ...): a <b>Match Drop</b> - 1 case ({pct}%) or 1 gun skin, never a Covert.', ['p' => (int)$b['dropsMin'], 'pct' => (int)$b['casePct']])
            : th('<b>No rank up</b> (lost, draw ...): a <b>Match Drop</b> - 1 case ({pct}%) or 1 gun skin, never a Covert.', ['pct' => (int)$b['casePct']]) ?></li>
        <?php if ($b['dropsMin'] > 0): ?>
          <li><?= th('<b>Under {p} players</b> on T and CT (bots do not count): everybody gets only <b>1 random case</b>. Your rank still goes up as always (wins, losses in a row ...).', ['p' => (int)$b['dropsMin']]) ?></li>
        <?php endif; ?>
        <?php if ($b['mapBox']): ?>
          <li><?php $u = []; foreach ($b['mapBox'] as $pl => $n) { $u[] = t('{p}+ players: {n}', ['p' => $pl, 'n' => $n]); } ?><?= th('<b>Map souvenir</b>: {list} random players get this map\'s souvenir package or collection instead of the case (or of the Match Drop). A map without them: drops as always.', ['list' => implode(', ', $u)]) ?></li>
        <?php endif; ?>
        <li><?= th('<b>Steam group</b> members: the group money every match and <b>+1 random case</b> with the drops of matches that end {from} - {to}.', ['from' => '00:00', 'to' => '07:59']) ?></li>
        <li><?= th('<b>Discord</b> linked to the game (profile menu &rarr; Discord, or <b>/verify</b> in our Discord): kill money <b>+x{x}</b> all the time and <b>+1 random case</b> with the drops of matches that end {from} - {to}, while you are on our Discord.', ['x' => Activity::num(DcLink::killX()), 'from' => '00:00', 'to' => '07:59']) ?></li>
        <?php if ($b['uniqueDrops']): ?>
          <li><?php $u = []; foreach ($b['uniqueDrops'] as $pl => $n) { $u[] = t('{p}+ players on a team: {n}', ['p' => $pl, 'n' => $n]); } ?><?= th('<b>Unique map drops</b> on top - items no case has: {list}. Not on {maps}. Which item is unique: <a href="{url}">Cases</a> &rarr; Search Skin.', ['list' => implode(', ', $u), 'maps' => implode(', ', $b['uniqueMaps']), 'url' => '/cases']) ?></li>
        <?php endif; ?>
      </ul>
    <?php endif; ?>

    <?php if ($b['chickenMaps']): ?>
      <h3><?= te('Chickens') ?></h3>
      <ul class="bonus-list">
        <li><?= te('A map\'s own chicken pays ${min} - ${max} (no bonus). With a knife, zeus or bare hands x{x} + a tactical grenade, breach charge or healthshot. Maps: {maps}.', ['min' => $b['chickenMin'], 'max' => $b['chickenMax'], 'x' => $b['chickenMelee'], 'maps' => implode(', ', $b['chickenMaps'])]) ?></li>
      </ul>
    <?php endif; ?>
  </div>

  <?php elseif ($tab === 'invites'): $iv = $invites ?? []; ?>
  <?php // Invites tab: who brought the most players, with a website code and on Discord ?>
  <div class="panel act-card act-top">
    <p class="muted"><?= te('Who brought the most players: with his invite code on the website, or with his Discord invite link (/invite in our Discord, counted when the friend links his game). One invite per player.') ?>
      <?= $user ? th('Your code: click your picture (top right) &rarr; Invite friends.') : th('<a href="{url}">Sign in through Steam</a> to get your code.', ['url' => '/login?back=/activity?tab=invites']) ?></p>
    <?php if (!$iv): ?>
      <p><?= te('Nobody has an invite code yet.') ?></p>
    <?php else: ?>
      <div class="act-top-wrap">
        <table class="act-table">
          <thead><tr><th>#</th><th class="l"><?= te('Player') ?></th><th><?= te('Website') ?></th><th>Discord</th><th><?= te('Matches together') ?></th><th><?= te('Earned') ?></th></tr></thead>
          <tbody>
            <?php foreach ($iv as $i => $r): ?>
              <tr class="<?= $user && (int)($user['account_id'] ?? 0) === $r['acc'] ? 'is-me' : '' ?>">
                <td><?= $i + 1 ?></td>
                <td class="l"><span class="act-pl"><?php if ($r['avatar'] !== ''): ?><img src="<?= View::e($r['avatar']) ?>" alt="" loading="lazy" referrerpolicy="no-referrer"><?php endif; ?><?= View::e($r['name']) ?></span></td>
                <td><b><?= $r['site'] ?></b></td><td><b class="act-dc"><?= $r['dc'] ?></b></td><td><?= $r['matches'] ?></td><td><?= View::e(Money::show($r['earned'])) ?></td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>
    <?php endif; ?>
  </div>

  <?php else: $t = $top; ?>
  <div class="panel act-card act-top">
    <p class="muted"><?= te('How many days each player reached each daily goal. Most goals first.') ?></p>
    <?php if (!$t['rows']): ?>
      <p><?= te('Nobody reached a goal yet.') ?></p>
    <?php else: ?>
      <div class="act-top-wrap">
        <table class="act-table">
          <thead><tr><th>#</th><th class="l"><?= te('Player') ?></th>
            <?php foreach ($t['goals'] as $h): ?><th><?= te('{n} h', ['n' => Activity::num($h)]) ?></th><?php endforeach; ?>
            <th><?= te('Goals') ?></th><th><?= te('Days') ?></th></tr></thead>
          <tbody>
            <?php foreach ($t['rows'] as $i => $r): ?>
              <tr class="<?= $user && (int)($user['account_id'] ?? 0) === $r['acc'] ? 'is-me' : '' ?>">
                <td><?= $i + 1 ?></td>
                <td class="l"><span class="act-pl"><?php if ($r['avatar'] !== ''): ?><img src="<?= View::e($r['avatar']) ?>" alt="" loading="lazy" referrerpolicy="no-referrer"><?php endif; ?><?= View::e($r['name']) ?></span></td>
                <?php foreach ($t['goals'] as $id => $h): $n = $r['per'][$id] ?? 0; ?>
                  <td class="<?= $n > 0 ? '' : 'muted' ?>"><?= $n > 0 ? '&times;' . $n : '-' ?></td>
                <?php endforeach; ?>
                <td><b><?= $r['total'] ?></b></td><td><?= $r['days'] ?></td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>
    <?php endif; ?>
  </div>
  <?php endif; ?>
</section>
