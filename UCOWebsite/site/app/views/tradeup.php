<?php
/** @var ?array $user @var array $data */
?>
<section class="inv tu-page">
  <header class="top-head"><h1><?= te('Inventory') ?></h1></header>
  <div class="lo-bar">
    <a class="back" href="/inventory" aria-label="<?= te('Back to inventory') ?>"><?= View::icon('back') ?></a>
    <h2><?= te('Trade Up Contract') ?></h2>
    <span class="bar-fill"></span>
    <?php if (!$user): ?>
      <a class="signin-hint" href="/login?back=/tradeup"><?= View::icon('login', 'ico ico-s') ?> <?= te('Sign in through Steam') ?></a>
    <?php endif; ?>
  </div>
  <div class="tu-top">
    <div class="tu-slots" id="tu-slots"></div>
    <div class="tu-side">
      <p class="muted"><?= th('Put in <b>{n}</b> weapons of the same grade (<b>{k}</b> Covert for a knife or gloves) - all StatTrak™ or none. You get one item of the next grade from the collections of your items. The float is the average of yours. The items you put in are gone for good.', ['n' => 10, 'k' => 5]) ?></p>
      <div class="tu-chance" id="tu-chance"></div>
      <div class="case-btns">
        <button type="button" class="btn btn-green" id="tu-go" disabled><?= te('Sign the contract') ?></button>
        <button type="button" class="btn btn-ghost" id="tu-clear"><?= te('Clear') ?></button>
      </div>
    </div>
  </div>
  <div class="inv-sub">
    <h3 class="case-h"><?= te('Weapons that can go into a contract') ?></h3>
    <span class="bar-fill"></span>
    <div class="dd dd-right" id="dd-tu-sort">
      <button type="button" class="dd-btn dd-flat"><span class="dd-label"><?= te('Quality') ?></span><?= View::icon('chev', 'ico ico-s') ?></button>
      <ul class="dd-menu">
        <li data-v="quality" class="is-active"><?= te('Quality') ?></li>
        <li data-v="value"><?= te('Value') ?></li>
        <li data-v="newest"><?= te('Newest') ?></li>
        <li data-v="alpha"><?= te('Alphabetical') ?></li>
      </ul>
    </div>
  </div>
  <div class="grid-wrap">
    <div class="grid" id="tu-grid"></div>
    <p class="empty" id="tu-empty" hidden><?= te('None of your weapons can go into a contract. Weapons from cases and collections can (no knives, gloves or souvenir items).') ?></p>
  </div>
</section>
<div class="modal" id="modal" hidden></div>
<script type="application/json" id="page-data"><?= View::pageData($data) ?></script>
