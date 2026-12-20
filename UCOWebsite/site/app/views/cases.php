<?php
/** @var ?array $user @var array $groups @var array<string,int> $owned */
// a drop-down like the inventory's, ONE category on the page. Every category's tiles wait in a <template> (not drawn,
// pictures not loaded) until it is picked, so the page stays small.
$first = $groups[0]['name'] ?? '';
?>
<section class="inv cases-page">
  <header class="top-head"><h1><?= te('Cases') ?></h1></header>
  <div class="inv-bar">
    <div class="dd" id="dd-casecat">
      <button type="button" class="dd-btn dd-wide"><span class="dd-label"><?= te($first) /* i18n-var */ ?></span><?= View::icon('chev', 'ico ico-s') ?></button>
      <ul class="dd-menu">
        <?php foreach ($groups as $i => $g): ?>
          <li data-v="<?= $i ?>"<?= $i === 0 ? ' class="is-active"' : '' ?>><?= te($g['name']) /* i18n-var */ ?></li>
        <?php endforeach; ?>
      </ul>
    </div>
    <a class="bar-link" href="/inventory"><?= te('Inventory') ?></a>
    <span class="bar-fill"></span>
    <label class="search"><?= View::icon('search') ?><input type="search" id="case-search" placeholder="<?= te('Search Cases') ?>" autocomplete="off" maxlength="40"></label>
    <label class="search"><?= View::icon('search') ?><input type="search" id="skin-search" placeholder="<?= te('Search Skin') ?>" autocomplete="off" maxlength="60" title="<?= te('Which case, collection, capsule or box has it') ?>"></label>
  </div>
  <div class="inv-sub">
    <span class="muted"><?= te('Open a case you own, or open it straight away for its price. Money comes from kills, daily activity and the market.') ?></span>
    <span class="bar-fill"></span>
    <?php if (!$user): ?>
      <a class="signin-hint" href="/login?back=/cases"><?= View::icon('login', 'ico ico-s') ?> <?= te('Sign in through Steam to open cases') ?></a>
    <?php endif; ?>
  </div>
  <div class="grid-wrap" id="where-wrap" hidden>
    <h3 class="case-h"><?= te('Where to get it') ?> <span class="muted" id="where-n"></span></h3>
    <div class="where-list" id="where-list"></div>
    <p class="empty" id="where-empty" hidden><?= te('Nothing found - no case, collection, capsule or box has it.') ?></p>
  </div>
  <div class="grid-wrap" id="cases-wrap">
    <h3 class="case-h"><span id="case-h-name"><?= te($first) /* i18n-var */ ?></span> <span class="muted" id="case-h-n"></span></h3>
    <div class="grid grid-cases" id="case-grid"></div>
    <p class="empty" id="case-empty" hidden><?= te('No case matches.') ?></p>
  </div>
  <?php foreach ($groups as $gi => $g): ?>
    <template class="case-tpl" data-cat="<?= $gi ?>" data-name="<?= te($g['name']) /* i18n-var */ ?>">
      <?php foreach ($g['cases'] as $i => $c): $n = (int)($owned[$c['key']] ?? 0); ?>
        <a class="tile case-tile" href="/cases/<?= View::e($c['key']) ?>" data-name="<?= View::e(mb_strtolower($c['name'])) ?>" style="animation-delay:<?= min($i, 30) * 12 ?>ms">
          <div class="tile-pic" style="--rc:#b0c3d9">
            <img src="<?= View::e($c['img']) ?>" alt="" loading="lazy" referrerpolicy="no-referrer">
            <?php if ($n > 0): ?><span class="case-owned" title="<?= te('Cases you own') ?>"><?= $n ?></span><?php endif; ?>
          </div>
          <div class="tile-name"><?= View::e($c['name']) ?></div>
          <div class="tile-skin"><?= View::e(Money::show($c['price'])) ?><?php if ($c['terminal']): ?> <span class="muted" title="<?= te('A terminal offers you an item - you pay that item\'s price to keep it, like in CS2') ?>">&middot; <?= te('pay to keep') ?></span><?php endif; ?></div>
        </a>
      <?php endforeach; ?>
    </template>
  <?php endforeach; ?>
</section>
