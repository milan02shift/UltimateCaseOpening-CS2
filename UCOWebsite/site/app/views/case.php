<?php
/** @var ?array $user @var array $case @var int $owned @var array $data */
$col = static fn(int $r): string => Items::RARITY_COLOR[$r] ?? '#b0c3d9';
?>
<section class="inv case-page" data-key="<?= View::e($case['key']) ?>">
  <header class="top-head"><h1><?= te('Cases') ?></h1></header>
  <div class="lo-bar">
    <a class="back" href="/cases" aria-label="<?= te('Back to cases') ?>"><?= View::icon('back') ?></a>
    <h2><?= View::e($case['name']) ?></h2>
    <span class="muted case-cat"><?= te($case['category']) /* i18n-var */ ?></span>
    <span class="bar-fill"></span>
    <?php if (!$user): ?>
      <a class="signin-hint" href="/login?back=/cases"><?= View::icon('login', 'ico ico-s') ?> <?= te('Sign in through Steam to open cases') ?></a>
    <?php endif; ?>
  </div>
  <div class="case-top">
    <div class="case-art<?= str_contains((string)$case['img'], '/case_pics/') ? ' is-guns' : '' ?>"><img src="<?= View::e($case['img']) ?>" alt="" referrerpolicy="no-referrer"></div>
    <div class="case-info">
      <div class="case-price"><span class="muted"><?= te('Price') ?></span> <strong><?= View::e(Money::show($case['price'])) ?></strong></div>
      <div class="case-own"><span class="muted"><?= te('You own') ?></span> <strong id="case-owned"><?= (int)$owned ?></strong></div>
      <div class="case-btns">
        <?php if ($case['terminal']): ?>
          <button type="button" class="btn btn-green" id="case-open"<?= $user ? '' : ' disabled' ?>><?= te('Unseal terminal') ?></button>
        <?php else: ?>
        <button type="button" class="btn btn-green" id="case-open"<?= $user ? '' : ' disabled' ?>><?= te('Open case') ?></button>
        <div class="case-n" id="case-n" role="group" aria-label="<?= te('Cases at once') ?>">
          <?php for ($k = 1; $k <= Econ::OPEN_MAX; $k++): ?>
            <button type="button" data-n="<?= $k ?>" aria-pressed="<?= $k === 1 ? 'true' : 'false' ?>">x<?= $k ?></button>
          <?php endfor; ?>
        </div>
        <?php endif; ?>
        <?php if (!empty($data['buyCases'])): ?>
          <button type="button" class="btn btn-ghost" id="case-buy"<?= $user ? '' : ' disabled' ?>><?= te('Buy to inventory') ?></button>
        <?php endif; ?>
        <button type="button" class="btn btn-ghost btn-snd" id="case-snd" aria-pressed="true"><?= te('Sound: on') ?></button>
      </div>
      <?php if ($case['terminal']): ?>
      <?php /* no key word (nothing here needs a key), the 5 offers first */ ?>
      <p class="case-note case-term-note"><?= th('<b>Uplink Terminal - like in CS2:</b> up to {n} offers, one after another - you can decline them all and get nothing, the terminal is then destroyed. Unsealing it starts a deal with the Arms Dealer: he OFFERS you one item from the list below, with its wear, pattern and price. Accept the offer = you pay its price, the item comes into your inventory and the terminal is discarded. Decline it = he offers the next one, offer {n} is the final offer. Max Offer Limit: offers come only under that price. An owned terminal is unsealed first; without one its price is paid. The deal waits for you {h} hours, even if you leave the page.', ['n' => Econ::TERMINAL_DECLINES, 'h' => Econ::TERMINAL_HOURS]) ?></p>
      <?php else: ?>
      <p class="muted case-note"><?= te('An owned case is opened first; without one the price is paid.') ?><?= $case['st'] ? ' ' . te('1 in 10 weapons is StatTrak™.') : '' ?><?= $case['kind'] === 'souvenir' ? ' ' . te('Every weapon is a Souvenir with gold tournament stickers.') : '' ?> <?= te('Everybody on the server sees what you got.') ?></p>
      <?php endif; ?>
    </div>
  </div>
  <div class="reel-stack" id="reel-stack"></div>
  <div class="grid-wrap">
    <?php if ($case['items']): ?>
    <h3 class="case-h"><?= te('Contains one of the following:') ?></h3>
    <div class="grid grid-case">
      <?php foreach ($case['items'] as $i => $it): ?>
        <div class="tile is-static" style="animation-delay:<?= min($i, 30) * 12 ?>ms" title="<?= te('{name} - about {money}', ['name' => $it['label'], 'money' => Money::show($it['price'])]) ?>">
          <div class="tile-pic" style="--rc:<?= View::e($col($it['r'])) ?>"><img src="<?= View::e($it['img']) ?>" alt="" loading="lazy" referrerpolicy="no-referrer"></div>
          <div class="tile-name"><?= View::e($it['name']) ?></div>
          <div class="tile-skin"><?= View::e($it['sub']) ?></div>
        </div>
      <?php endforeach; ?>
      <?php if ($case['special']): ?>
        <div class="tile is-static tile-special" title="<?= te('Rare Special Item') ?>">
          <div class="tile-pic" style="--rc:#e4ae39"><span class="special-mark">&#9733;</span></div>
          <div class="tile-name">&#9733; <?= te('Rare Special Item') ?> &#9733;</div>
          <div class="tile-skin">&nbsp;</div>
        </div>
      <?php endif; ?>
    </div>
    <?php endif; ?>
    <?php if ($case['rare']): ?>
      <h3 class="case-h"><?= te('Contains one of the following:') ?></h3>
      <div class="grid grid-case">
        <?php foreach ($case['rare'] as $i => $it): ?>
          <div class="tile is-static" style="animation-delay:<?= min($i, 30) * 8 ?>ms">
            <div class="tile-pic" style="--rc:<?= View::e($col($it['r'])) ?>"><img src="<?= View::e($it['img']) ?>" alt="" loading="lazy" referrerpolicy="no-referrer"></div>
            <div class="tile-name"><?= View::e($it['name']) ?></div>
            <div class="tile-skin"><?= View::e($it['sub']) ?></div>
          </div>
        <?php endforeach; ?>
      </div>
    <?php endif; ?>
  </div>
</section>
<div class="modal" id="modal" hidden></div>
<script type="application/json" id="page-data"><?= View::pageData($data) ?></script>
