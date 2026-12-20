<?php
/** @var ?array $user @var array $data @var string $tab @var string $side */
?>
<section class="lo" data-tab="<?= View::e($tab) ?>">
  <header class="top-head"><h1><?= te('Inventory') ?></h1></header>
  <div class="lo-bar">
    <a class="back" href="/inventory" aria-label="<?= te('Back to inventory') ?>"><?= View::icon('back') ?></a>
    <h2><?= te('Loadout') ?></h2>
    <div class="team-toggle" role="radiogroup" aria-label="<?= te('Team') ?>">
      <button type="button" role="radio" data-team="t" class="<?= $side === 't' ? 'is-active' : '' ?>" aria-label="<?= te('Terrorist') ?>"><span class="radio"></span><?= View::team('t') ?></button>
      <button type="button" role="radio" data-team="ct" class="<?= $side === 'ct' ? 'is-active' : '' ?>" aria-label="<?= te('Counter-Terrorist') ?>"><span class="radio"></span><?= View::team('ct') ?></button>
    </div>
    <div class="lo-gear" id="lo-gear"></div>
  </div>
  <?php if (!$user): ?>
    <div class="lo-signin"><a class="signin-hint" href="/login?back=/loadout"><?= View::icon('login', 'ico ico-s') ?> <?= te('Sign in through Steam') ?></a></div>
  <?php endif; ?>
  <div class="lo-body">
    <div class="lo-left">
      <div class="lo-grid" id="lo-grid"></div>
      <p class="muted lo-note" id="lo-note" hidden></p>
    </div>
    <div class="lo-right">
      <div class="lo-right-head">
        <span class="lo-slot-title" id="slot-title"></span>
        <span class="bar-fill"></span>
        <div class="dd dd-right" id="dd-lsort">
          <button type="button" class="dd-btn dd-flat"><span class="dd-label"><?= te('Quality') ?></span><?= View::icon('chev', 'ico ico-s') ?></button>
          <ul class="dd-menu">
            <li data-v="quality" class="is-active"><?= te('Quality') ?></li>
            <li data-v="value"><?= te('Value') ?></li>
            <li data-v="alpha"><?= te('Alphabetical') ?></li>
            <li data-v="newest"><?= te('Newest') ?></li>
          </ul>
        </div>
      </div>
      <div class="grid grid-slot" id="slot-items"></div>
      <p class="empty" id="slot-empty" hidden><?= te('You have no item for this yet.') ?></p>
    </div>
  </div>
  <div class="team-icons" hidden><?= View::team('t', 'team-emblem tpl-t') ?><?= View::team('ct', 'team-emblem tpl-ct') ?></div>
</section>
<div class="modal" id="modal" hidden></div>
<script type="application/json" id="page-data"><?= View::pageData($data) ?></script>
