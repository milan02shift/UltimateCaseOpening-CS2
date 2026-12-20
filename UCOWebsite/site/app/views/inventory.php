<?php
/** @var ?array $user @var array $data @var ?array $viewOf (admin panel: a player's inventory, look only) */
$viewOf = $viewOf ?? null;
?>
<section class="inv<?= $viewOf ? ' is-viewof' : '' ?>">
  <?php if ($viewOf): ?>
  <header class="top-head adm-head">
    <h1><?= te('Inventory of {name}', ['name' => $viewOf['name']]) ?></h1>
    <span class="adm-head-info">
      <a class="ban-sid" href="https://steamcommunity.com/profiles/<?= View::e($viewOf['id64']) ?>" target="_blank" rel="noopener noreferrer"><?= View::e($viewOf['steam']) ?></a>
      <?php $vm = max(0.0, (float)($viewOf['money'] ?? 0)); /* yellow box + = set the player's money (admin part players) */ ?>
      <span><?= te('Money') ?> <span class="adm-mbox" data-acc="<?= (int)$viewOf['acc'] ?>" data-name="<?= View::e($viewOf['name']) ?>" data-money="<?= sprintf('%.2F', $vm) ?>"><b class="adm-money"><?= View::e(Money::show($vm)) ?></b><button type="button" class="adm-mplus" title="<?= te('Set his money') ?>" aria-label="<?= te('Set his money') ?>">+</button></span></span>
      <span class="<?= $viewOf['on'] ? 'adm-on' : 'muted' ?>"><?= $viewOf['on'] ? te('On the server') : te('Not on the server') ?></span>
      <span class="adm-look" data-tip="<?= te('Right click an item: delete, float / pattern, StatTrak, fixed name tag') ?>"><?= View::icon('lock', 'ico ico-s') ?> <?= te('Look only') ?> &middot; <?= te('right click = admin') ?></span>
      <?php /* the Add item window */ ?>
      <button type="button" class="btn btn-green adm-add" id="adm-add">+ <?= te('Add item') ?></button>
      <button type="button" class="adm-gifts" id="adm-gifts" hidden></button>
    </span>
  </header>
  <?php else: ?>
  <header class="top-head"><h1><?= te('Inventory') ?></h1></header>
  <?php endif; ?>
  <div class="inv-bar">
    <div class="dd" id="dd-cat">
      <button type="button" class="dd-btn dd-wide"><span class="dd-label"><?= te('Everything') ?></span><?= View::icon('chev', 'ico ico-s') ?></button>
      <ul class="dd-menu">
        <li data-v="all" class="is-active"><?= te('Everything') ?></li>
        <li data-v="weapons"><?= te('Weapons') ?></li>
        <li data-v="knives"><?= te('Knives') ?></li>
        <li data-v="gloves"><?= te('Gloves') ?></li>
        <li data-v="agents"><?= te('Agents') ?></li>
        <li data-v="music"><?= te('Music Kits') ?></li>
        <li data-v="coins"><?= te('Pins & Medals') ?></li>
        <li data-v="stickers"><?= te('Stickers') ?></li>
        <li data-v="patches"><?= te('Patches') ?></li>
        <li data-v="graffiti"><?= te('Graffiti') ?></li>
        <li data-v="charms"><?= te('Charms') ?></li>
        <li data-v="tools"><?= te('Tools') ?></li>
        <li data-v="cases"><?= te('Containers') ?></li>
      </ul>
    </div>
    <?php if ($viewOf): ?>
    <a class="bar-link" href="/admin"><?= te('Players') ?></a>
    <?php if (Admin::can($user ? (int)$user['account_id'] : null, 'logs')): /* only when the admin's rank may read the Logs */ ?>
    <a class="bar-link" href="/admin#logs=<?= (int)$viewOf['acc'] ?>"><?= te('His logs') ?></a>
    <?php endif; ?>
    <?php else: ?>
    <a class="bar-link" href="/loadout"><?= te('Loadout') ?></a>
    <a class="bar-link" href="/cases"><?= te('Cases') ?></a>
    <a class="bar-link" href="/tradeup"><?= te('Trade Up') ?></a>
    <?php endif; ?>
    <span class="bar-sep"></span>
    <label class="search"><?= View::icon('search') ?><input type="search" id="inv-search" placeholder="<?= te('Search Items') ?>" autocomplete="off" maxlength="40"></label>
    <?php if ($user): ?><span class="inv-value" id="inv-value"></span>
    <?php /* inventory lamp: green public / red private / yellow private by an admin */ ?>
    <button type="button" class="inv-lamp" id="inv-lamp" hidden><i></i><span></span></button><?php endif; ?>
  </div>
  <div class="inv-sub">
    <?php if (!$user): ?>
      <a class="signin-hint" href="/login?back=/inventory"><?= View::icon('login', 'ico ico-s') ?> <?= te('Sign in through Steam to see your inventory') ?></a>
    <?php else: ?>
      <span class="muted" id="inv-count"></span>
    <?php endif; ?>
    <span class="bar-fill"></span>
    <div class="dd dd-right" id="dd-sort">
      <button type="button" class="dd-btn dd-flat"><span class="dd-label"><?= te('Newest') ?></span><?= View::icon('chev', 'ico ico-s') ?></button>
      <ul class="dd-menu">
        <li data-v="newest" class="is-active"><?= te('Newest') ?></li>
        <li data-v="quality"><?= te('Quality') ?></li>
        <li data-v="value"><?= te('Value') ?></li>
        <li data-v="alpha"><?= te('Alphabetical') ?></li>
        <li data-v="equipped"><?= te('Equipped') ?></li>
      </ul>
    </div>
  </div>
  <div class="grid-wrap"><div class="grid" id="inv-grid"></div><p class="empty" id="inv-empty" hidden><?= te('Nothing here yet. Cases drop at the end of every match on the server.') ?></p></div>
</section>
<div class="ctx" id="ctx" hidden></div>
<div class="modal" id="modal" hidden></div>
<script type="application/json" id="page-data"><?= View::pageData($data) ?></script>
