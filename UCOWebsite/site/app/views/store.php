<?php
/** @var ?array $user @var array $data @var string $tab */
// CS2 STORE: Home = XP rank + Care Package, Market = the market, Tools = the CS2 tools. Home and Tools are drawn by
// site.js.
$tabs = ['home' => t('Home'), 'market' => t('Market'), 'tools' => t('Tools')];
?>
<section class="inv market-page store-page">
  <header class="top-head st-head">
    <h1><?= te('Store') ?></h1>
    <nav class="st-tabs" id="st-tabs" role="tablist">
      <?php foreach ($tabs as $k => $label): ?>
      <button type="button" role="tab" data-st="<?= $k ?>"<?= $tab === $k ? ' class="is-active"' : '' ?>><?= View::e($label) ?></button>
      <?php endforeach; ?>
    </nav>
  </header>

  <div class="st-panel st-home" id="st-home"<?= $tab !== 'home' ? ' hidden' : '' ?>>
    <?php if (!$user): ?>
      <div class="st-signin"><a class="signin-hint" href="/login?back=/store"><?= View::icon('login', 'ico ico-s') ?> <?= te('Sign in through Steam to see your XP rank and Care Package') ?></a></div>
    <?php endif; ?>
    <div class="st-home-box" id="st-home-box"></div>
  </div>

  <div class="st-panel st-market" id="st-market"<?= $tab !== 'market' ? ' hidden' : '' ?>>
    <div class="inv-bar">
      <nav class="mk-tabs" role="tablist">
        <button type="button" class="is-active" data-mk="buy"><?= te('Buy') ?></button>
        <button type="button" data-mk="sell"><?= te('Sell') ?></button>
        <button type="button" data-mk="mine"><?= te('My listings') ?> <span class="mk-count" id="mk-mine-n"></span></button>
      </nav>
      <span class="bar-sep"></span>
      <label class="search"><?= View::icon('search') ?><input type="search" id="mk-search" placeholder="<?= te('Search Items') ?>" autocomplete="off" maxlength="40"></label>
      <span class="bar-fill"></span>
      <?php if (!$user): ?>
        <a class="signin-hint" href="/login?back=/market"><?= View::icon('login', 'ico ico-s') ?> <?= te('Sign in through Steam to buy and sell') ?></a>
      <?php endif; ?>
    </div>
    <div class="inv-sub">
      <span class="muted" id="mk-info"></span>
      <span class="bar-fill"></span>
      <div class="dd dd-right" id="dd-mksort">
        <button type="button" class="dd-btn dd-flat"><span class="dd-label"><?= te('Newest') ?></span><?= View::icon('chev', 'ico ico-s') ?></button>
        <ul class="dd-menu">
          <li data-v="new" class="is-active"><?= te('Newest') ?></li>
          <li data-v="cheap"><?= te('Lowest price') ?></li>
          <li data-v="dear"><?= te('Highest price') ?></li>
        </ul>
      </div>
    </div>
    <div class="grid-wrap" id="mk-wrap">
      <div class="grid" id="mk-grid"></div>
      <p class="empty" id="mk-empty" hidden></p>
      <div class="mk-more"><button type="button" class="btn btn-ghost" id="mk-more" hidden><?= te('Show more') ?></button></div>
    </div>
  </div>

  <div class="st-panel st-tools-panel" id="st-tools"<?= $tab !== 'tools' ? ' hidden' : '' ?>>
    <?php if (!$user): ?>
      <div class="st-signin"><a class="signin-hint" href="/login?back=/store"><?= View::icon('login', 'ico ico-s') ?> <?= te('Sign in through Steam to buy tools') ?></a></div>
    <?php endif; ?>
    <div class="st-tools" id="st-tools-grid"></div>
  </div>
</section>
<div class="modal" id="modal" hidden></div>
<script type="application/json" id="page-data"><?= View::pageData($data) ?></script>
