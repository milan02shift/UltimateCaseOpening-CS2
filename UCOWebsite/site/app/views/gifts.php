<?php
/** @var ?array $user @var array $gifts @var array $data */
$grade = [1 => t('Consumer Grade'), 2 => t('Industrial Grade'), 3 => t('Mil-Spec'), 4 => t('Restricted'), 5 => t('Classified'), 6 => t('Covert')][$gifts['minGrade']] ?? t('Consumer Grade');
?>
<section class="soon gifts-page">
  <header class="top-head"><h1><?= te('Gifts') ?></h1></header>
  <div class="panel gift-card-wrap">
    <p><?= te('Buy a gift for the players on your server: every player it reaches gets a random weapon skin ({grade} up to Covert, no knives or gloves). You get nothing yourself - that is the point of a gift. Players on a team (not spectators) get them. One gift per player per match.', ['grade' => $grade]) ?></p>
    <div class="gift-grid" id="gift-grid">
      <?php foreach ($gifts['kinds'] as $k): ?>
        <div class="gift-card" data-kind="<?= (int)$k['kind'] ?>">
          <img src="<?= View::e($k['img']) ?>" alt="">
          <strong><?= View::e($k['name']) ?></strong>
          <span class="muted"><?= te(['One random player', 'Half of the players', 'Every player'][$k['kind']]) /* i18n-var i18n-keys-begin 'One random player', 'Half of the players', 'Every player' i18n-keys-end */ ?></span>
          <b class="gift-price"><?= View::e(Money::show($k['price'])) ?></b>
          <button type="button" class="btn btn-green btn-s" data-send="<?= (int)$k['kind'] ?>"><?= te('Send') ?></button>
        </div>
      <?php endforeach; ?>
    </div>
    <p class="muted gift-status" id="gift-status"></p>
    <?php if (!$user): ?>
      <p><?= th('<a href="{url}">Sign in through Steam</a> to send a gift.', ['url' => '/login?back=/gifts']) ?></p>
    <?php endif; ?>
  </div>
</section>
<div class="modal" id="modal" hidden></div>
<script type="application/json" id="page-data"><?= View::pageData($data) ?></script>
