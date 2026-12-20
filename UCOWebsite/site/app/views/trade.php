<?php
/** @var ?array $user @var array $data */
// a trade offer like Steam's: the sender picks from both inventories, the receiver answers !yes / !no in the game, then
// looks at every item on the site before Accept
$howto = '<div class="panel tr-howto"><h3 class="case-h">' . te('How a trade works') . '</h3><ol>' .
  '<li>' . te('Click a player who is on the server with you. You see your inventory and his.') . '</li>' .
  '<li>' . th('Pick up to {n} of your items to give and up to {n} of his items you want - one side can stay empty. Press <b>Send offer</b>.', ['n' => Trade::maxItems()]) . '</li>' .
  '<li>' . th('He gets it in the game and answers <b>!yes</b> or <b>!no</b> in the chat within {s} seconds (no answer = no).', ['s' => Trade::answerSecs()]) . '</li>' .
  '<li>' . th('After <b>!yes</b> he has {m} minutes on this page. He must open every item of the offer, then he can <b>Accept</b>. After his !yes you can not take the offer back.', ['m' => (int)round(Trade::reviewSecs() / 60)]) . '</li></ol>' .
  '<p class="muted">' . te('Items keep their name tag, stickers and float; a StatTrak™ counter starts again at 0. Your items in an offer are locked until it ends.') . '</p></div>';
?>
<section class="inv trade-page">
  <header class="top-head"><h1><?= te('Trade') ?></h1></header>
  <div class="lo-bar">
    <h2 id="tr-title"><?= te('Trade with a player') ?></h2>
    <span class="bar-fill"></span>
    <span class="muted" id="tr-left"></span>
    <?php if (!$user): ?>
      <a class="signin-hint" href="/login?back=/trade"><?= View::icon('login', 'ico ico-s') ?> <?= te('Sign in through Steam') ?></a>
    <?php endif; ?>
  </div>
  <?php if (!$user): ?>
    <div class="panel tr-note"><p><?= th('Send a trade offer to a player who is on the server with you: pick your items and his, he answers !yes or !no in the game and looks at every item here before he accepts. <a href="{url}">Sign in through Steam</a> to trade.', ['url' => '/login?back=/trade']) ?></p></div>
  <?php else: ?>
    <div id="tr-lobby">
      <div class="tr-cols">
        <div class="panel tr-panel">
          <h3 class="case-h"><?= te('Trade offers') ?></h3>
          <div id="tr-offers"></div>
        </div>
        <div class="panel tr-panel">
          <h3 class="case-h"><?= te('Players on your server') ?></h3>
          <div id="tr-players"></div>
        </div>
      </div>
      <?= $howto ?>
    </div>
    <div id="tr-edit" hidden>
      <div class="tr-cols tr-invs">
        <div class="panel tr-side">
          <div class="tr-head"><h3><?= te('Your inventory') ?></h3><label class="search tr-search"><?= View::icon('search') ?><input type="search" id="tr-q-mine" placeholder="<?= te('Search') ?>" autocomplete="off" maxlength="40"></label></div>
          <div class="grid grid-s tr-scroll" id="tr-inv-mine"></div>
        </div>
        <div class="panel tr-side">
          <div class="tr-head"><h3 id="tr-his-title"><?= te('His inventory') ?></h3><label class="search tr-search"><?= View::icon('search') ?><input type="search" id="tr-q-his" placeholder="<?= te('Search') ?>" autocomplete="off" maxlength="40"></label></div>
          <div class="grid grid-s tr-scroll" id="tr-inv-his"></div>
        </div>
      </div>
      <div class="tr-cols">
        <div class="panel tr-side"><div class="tr-head"><h3><?= te('You give') ?></h3><span class="muted" id="tr-n-give"></span></div><div class="tr-slots" id="tr-give"></div></div>
        <div class="panel tr-side"><div class="tr-head"><h3><?= te('You ask for') ?></h3><span class="muted" id="tr-n-ask"></span></div><div class="tr-slots" id="tr-ask"></div></div>
      </div>
      <div class="tr-btns">
        <button type="button" class="btn btn-green" id="tr-send"><?= te('Send offer') ?></button>
        <button type="button" class="btn btn-ghost" id="tr-back"><?= te('Back') ?></button>
      </div>
    </div>
    <div id="tr-view" hidden>
      <div class="tr-cols">
        <div class="panel tr-side"><div class="tr-head"><h3 id="tr-v-give-h"><?= te('He gives you') ?></h3></div><div class="tr-slots" id="tr-v-give"></div></div>
        <div class="panel tr-side"><div class="tr-head"><h3 id="tr-v-ask-h"><?= te('You give him') ?></h3></div><div class="tr-slots" id="tr-v-ask"></div></div>
      </div>
      <p class="muted tr-help" id="tr-v-help"></p>
      <div class="tr-btns" id="tr-v-btns"></div>
    </div>
  <?php endif; ?>
</section>
<div class="modal" id="modal" hidden></div>
<script type="application/json" id="page-data"><?= View::pageData($data) ?></script>
