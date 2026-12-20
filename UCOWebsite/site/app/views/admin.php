<?php
/** @var ?array $user @var array $data @var array $tabs */
// only the tabs his rank may open (config admin_flags / admin_owners, App::adminPage)
$tabNames = ['players' => t('Players'), 'logs' => t('Logs'), 'group' => t('Steam group'), 'discord' => t('Discord'), 'ranks' => t('Rank bonuses'), 'coupons' => t('Coupons'), 'updates' => t('Catalog updates')];
// Admin panel - players in a list (# picture name, first site sign-in first) with an INVENTORY button (= his inventory,
// look only) + LOGS (everything: cases, drops, market, trades, gifts, inventory, admin gives, money). Rows are drawn by
// site.js (adminPage) from page-data and /act/admin/logs.
?>
<section class="inv bans-page admin-page">
  <header class="top-head"><h1><?= te('Admin panel') ?></h1></header>
  <div class="inv-bar">
    <div class="dd" id="dd-adm">
      <button type="button" class="dd-btn dd-wide"><span class="dd-label"><?= View::e($tabNames[$tabs[0]]) ?></span><?= View::icon('chev', 'ico ico-s') ?></button>
      <ul class="dd-menu">
        <?php foreach ($tabs as $i => $tb): ?>
          <li data-v="<?= View::e($tb) ?>"<?= $i === 0 ? ' class="is-active"' : '' ?>><?= View::e($tabNames[$tb]) ?></li>
        <?php endforeach; ?>
      </ul>
    </div>
    <?php if (in_array('players', $tabs, true)): // an item for players on the server ?>
    <button type="button" class="btn btn-green adm-add" id="adm-add-online" data-tip="<?= te('An item for players on the server: one, all, random, the best or the worst') ?>">+ <?= te('Add item') ?></button>
    <?php endif; ?>
    <div class="dd" id="dd-kind" hidden>
      <button type="button" class="dd-btn dd-wide"><span class="dd-label"><?= te('Everything') ?></span><?= View::icon('chev', 'ico ico-s') ?></button>
      <ul class="dd-menu">
        <?php foreach (Admin::KINDS as $k => $label): ?>
          <li data-v="<?= View::e($k) ?>"<?= $k === 'all' ? ' class="is-active"' : '' ?>><?= te($label) /* i18n-var */ ?></li>
        <?php endforeach; ?>
      </ul>
    </div>
    <span class="bar-fill"></span>
    <?php if (in_array('updates', $tabs, true)): // the new items for a game server on another machine ?>
    <a class="btn btn-ghost adm-add" id="adm-pack" href="/admin/catalog.zip" download hidden data-tip="<?= te('The new items for a game server on another machine: unzip, drag over game/csgo, reload the plugin') ?>"><?= te('Download for another server') ?></a>
    <?php endif; ?>
    <label class="search"><?= View::icon('search') ?><input type="search" id="adm-search" placeholder="<?= te('Search Player / Steam ID') ?>" autocomplete="off" maxlength="64"></label>
  </div>
  <div class="inv-sub">
    <span class="muted" id="adm-sub"></span>
    <span class="adm-chip" id="adm-who" hidden></span>
    <span class="bar-fill"></span>
    <span class="muted" id="adm-n"></span>
  </div>
  <div class="grid-wrap" id="adm-scroll">
    <?php // make a coupon, the list below = the table; admin_owners only. site.js adminPage fills / sends it. ?>
    <?php if (in_array('coupons', $tabs, true)): ?>
    <form class="adm-group adm-cpn" id="adm-cpn" hidden autocomplete="off">
      <div class="adm-cpn-row">
        <label class="adm-gfield"><span><?= te('Value') ?></span>
          <select id="cpn-kind">
            <option value="fixed"><?= te('Fixed amount') ?></option>
            <option value="random"><?= te('Random between two amounts') ?></option>
            <option value="grow"><?= te('Growing - worth more the later it is used') ?></option>
          </select>
        </label>
        <label class="adm-gfield adm-gpay"><span id="cpn-a-l"><?= te('Amount') ?></span>
          <span class="adm-gmoney">$<input type="text" id="cpn-a" inputmode="decimal" maxlength="12" spellcheck="false" placeholder="100"></span>
        </label>
        <label class="adm-gfield adm-gpay" id="cpn-b-f" hidden><span><?= te('Up to') ?></span>
          <span class="adm-gmoney">$<input type="text" id="cpn-b" inputmode="decimal" maxlength="12" spellcheck="false" placeholder="200"></span>
        </label>
        <label class="adm-gfield adm-gpay" id="cpn-pct-f" hidden><span><?= te('Grows by') ?></span>
          <span class="adm-gmoney"><input type="text" id="cpn-pct" inputmode="decimal" maxlength="7" spellcheck="false" placeholder="10">%</span>
        </label>
        <label class="adm-gfield" id="cpn-step-f" hidden><span><?= te('Every') ?></span>
          <select id="cpn-step">
            <option value="minute"><?= te('minute') ?></option>
            <option value="hour"><?= te('hour') ?></option>
            <option value="day" selected><?= te('day') ?></option>
          </select>
        </label>
      </div>
      <div class="adm-cpn-row">
        <label class="adm-gfield"><span><?= te('Starts') ?></span><input type="datetime-local" id="cpn-from"></label>
        <label class="adm-gfield"><span><?= te('Ends') ?></span><input type="datetime-local" id="cpn-to"></label>
        <label class="adm-gfield adm-gpay"><span><?= te('Players') ?></span><input type="text" id="cpn-uses" inputmode="numeric" maxlength="6" value="1" spellcheck="false"></label>
      </div>
      <label class="adm-gfield"><span><?= te('Note (only you see it)') ?></span><input type="text" id="cpn-note" maxlength="64" spellcheck="false" placeholder="<?= te('Discord giveaway') ?>"></label>
      <p class="muted adm-gnote" id="cpn-sum"></p>
      <div class="modal-btns"><button type="submit" class="btn btn-green" id="cpn-make"><?= te('Make a coupon') ?></button></div>
    </form>
    <?php endif; ?>
    <?php // kill money by rank, admin_owners only. site.js adminPage draws the rows and sends the whole list. ?>
    <?php if (in_array('ranks', $tabs, true)): ?>
    <form class="adm-group adm-rk" id="adm-rk" hidden autocomplete="off">
      <div class="adm-gfield"><span><?= te('Kill money by rank') ?></span></div>
      <div id="rk-rows"></div>
      <div><button type="button" class="btn btn-ghost" id="rk-add">+ <?= te('Add a rank') ?></button></div>
      <p class="muted adm-gnote"><?= te('A player gets only ONE of these: the first one in the list that he has, so put the best rank on top (arrows). x2 = double kill money. The game uses a saved list within 30 seconds and the Bonuses page shows it.') ?> <?= te('The bonus for the name / clan tag is only for players without VIP or an admin rank.') ?></p>
      <div class="modal-btns"><button type="submit" class="btn btn-green" id="rk-save"><?= te('Save') ?></button></div>
    </form>
    <?php // kill money for one player for some hours, by Steam ID (no group or rank needed) ?>
    <form class="adm-group adm-rk adm-cpn" id="adm-own" hidden autocomplete="off">
      <div class="adm-gfield"><span><?= te('Kill money for one player') ?></span></div>
      <div id="own-rows"></div>
      <div class="adm-cpn-row">
        <label class="adm-gfield"><span><?= te('Steam ID') ?></span><input type="text" id="own-id" maxlength="120" spellcheck="false" placeholder="76561198000000000"></label>
        <label class="adm-gfield adm-gpay"><span><?= te('Bonus') ?></span><span class="adm-gmoney">x<input type="text" id="own-x" inputmode="decimal" maxlength="6" spellcheck="false" value="3"></span></label>
        <label class="adm-gfield adm-gpay"><span><?= te('How long') ?></span><input type="text" id="own-n" inputmode="numeric" maxlength="4" spellcheck="false" value="12"></label>
        <label class="adm-gfield adm-gpay"><span>&nbsp;</span>
          <select id="own-u">
            <option value="1"><?= te('hours') ?></option>
            <option value="24"><?= te('days') ?></option>
            <option value="0"><?= te('no end') ?></option>
          </select>
        </label>
      </div>
      <p class="muted adm-gnote"><?= te('For a giveaway winner, for example. Any Steam ID works: 7656119... (CS2), STEAM_1:0:... (CS:GO) or the link of his profile. If his rank gives more, the better one counts. The time runs also while he is not playing.') ?></p>
      <div class="modal-btns"><button type="submit" class="btn btn-green" id="own-give"><?= te('Give the bonus') ?></button></div>
    </form>
    <?php endif; ?>
    <div class="ban-wrap"><table class="act-table ban-table adm-table" id="adm-table"></table></div>
    <p class="empty" id="adm-empty" hidden></p>
    <div class="adm-more"><button type="button" class="btn btn-ghost" id="adm-more" hidden><?= te('Load older') ?></button></div>
    <?php // Steam group link + money every match for its members on the server ?>
    <form class="adm-group" id="adm-group" hidden autocomplete="off">
      <div class="adm-gcard" id="adm-gcard"></div>
      <label class="adm-gfield"><span><?= te('Steam group link') ?></span>
        <input type="text" id="adm-gurl" maxlength="200" spellcheck="false" placeholder="https://steamcommunity.com/groups/...">
      </label>
      <label class="adm-gfield adm-gpay"><span><?= te('Money every match') ?></span>
        <span class="adm-gmoney">$<input type="text" id="adm-gpay" inputmode="decimal" maxlength="7" spellcheck="false"></span>
      </label>
      <label class="adm-gcheck"><input type="checkbox" id="adm-gcase"> <span><?= te('+1 random case at night ({from} - {to})', ['from' => '00:00', 'to' => '07:59']) ?></span></label>
      <p class="muted adm-gnote"><?= te('At the end of every match each member of this group who is on the server in T or CT gets this money, at night also one random weapon case (no souvenir package, collection or capsule). $0 = no money. The member list is read from Steam every 5 minutes, the card on Home shows the group.') ?></p>
      <div class="modal-btns"><button type="submit" class="btn btn-green" id="adm-gsave"><?= te('Save') ?></button></div>
    </form>
    <?php // Promo bonus from the name / clan tag (the game loader's Name tag VIP module), admin_owners only; no letters
          // S / R / SR anywhere ?>
    <form class="adm-group" id="adm-ntv" hidden autocomplete="off">
      <div class="adm-gcard" id="adm-ncard"></div>
      <label class="adm-gfield"><span><?= te('Text in the Steam name') ?></span>
        <input type="text" id="ntv-name" spellcheck="false" placeholder="play.example.com">
      </label>
      <label class="adm-gfield"><span><?= te('Clan tag of the Steam group') ?></span>
        <input type="text" id="ntv-tag" spellcheck="false" placeholder="example">
      </label>
      <p class="muted adm-gnote"><?= te('Name = this text anywhere in his Steam name (several: a comma between them). Clan tag = he is a member of the Steam group above and wears its clan tag in CS2 (the game checks the group, the tag text is only shown). An empty field = that option is off. It is not an admin flag: only the name or the clan tag gives it. Every game server reads this within 30 seconds.') ?></p>
      <div class="modal-btns"><button type="submit" class="btn btn-green" id="ntv-save"><?= te('Save') ?></button></div>
    </form>
    <?php // the Steam Web API key for the CS2 hours on Home, admin_owners only ?>
    <form class="adm-group" id="adm-skey" hidden autocomplete="off">
      <div class="adm-gcard" id="adm-kcard"></div>
      <label class="adm-gfield"><span><?= te('Steam Web API key') ?></span>
        <input type="password" id="skey-key" maxlength="40" spellcheck="false" autocomplete="new-password">
      </label>
      <p class="muted adm-gnote"><?= te('The CS2 hours on Home are read from Steam with this key. Get one on Steam (button below), paste it here and save. Steam tests it first; only its last 4 letters are shown and it is never logged. "-" removes it.') ?></p>
      <div class="modal-btns">
        <button type="submit" class="btn btn-green" id="adm-ksave"><?= te('Save the key') ?></button>
        <a class="btn btn-ghost" href="https://steamcommunity.com/dev/apikey" target="_blank" rel="noopener noreferrer"><?= te('Get a key on Steam') ?></a>
      </div>
    </form>
    <?php // the Discord bot (links game accounts and Discord accounts), admin_owners only ?>
    <form class="adm-group adm-dc adm-bot" id="adm-bot" hidden autocomplete="off">
      <div class="adm-gcard" id="adm-bcard"></div>
      <label class="adm-gfield"><span><?= th('Bot token (Developer Portal &rarr; your app &rarr; Bot &rarr; Reset Token)') ?></span>
        <input type="password" id="bot-token" maxlength="200" spellcheck="false" autocomplete="new-password">
      </label>
      <label class="adm-gfield"><span><?= te('Discord server') ?></span><select id="bot-guild"></select></label>
      <label class="adm-gfield"><span><?= te('Channel of the invite links') ?></span><select id="bot-channel"></select></label>
      <label class="adm-gfield"><span><?= te('Role of linked players') ?></span><input type="text" id="bot-role" maxlength="80" spellcheck="false"></label>
      <p class="muted adm-gnote" id="bot-note"></p>
      <div class="modal-btns">
        <button type="submit" class="btn btn-green" id="adm-bsave"><?= te('Save the bot') ?></button>
        <a class="btn btn-ghost" id="bot-add" href="#" target="_blank" rel="noopener noreferrer" hidden><?= te('Add the bot to your Discord') ?></a>
      </div>
    </form>
    <?php // the settings of the Discord webhook cards, admin_owners only ?>
    <form class="adm-group adm-dc" id="adm-dc" hidden autocomplete="off">
      <div class="adm-gcard" id="adm-dcard"></div>
      <label class="adm-gfield"><span><?= te('Webhook - all cards') ?></span>
        <input type="text" id="dc-hook-main" maxlength="300" spellcheck="false" data-hook="main">
      </label>
      <details class="adm-dc-more">
        <summary><?= te('Own webhook for one kind of card (empty = the one above)') ?></summary>
        <?php foreach (['open' => t('Case opened'), 'drop' => t('Drops'), 'market' => t('Market'), 'trade' => t('Trade'), 'tradeup' => t('Trade Up'), 'delete' => t('Item deleted')] as $k => $label): ?>
          <label class="adm-gfield"><span><?= View::e($label) ?></span>
            <input type="text" id="dc-hook-<?= View::e($k) ?>" maxlength="300" spellcheck="false" data-hook="<?= View::e($k) ?>">
          </label>
        <?php endforeach; ?>
      </details>
      <div class="adm-dc-on">
        <?php foreach (['open' => t('Case opened'), 'drop' => t('Drops'), 'market' => t('Market'), 'trade' => t('Trade'), 'tradeup' => t('Trade Up'), 'delete' => t('Item deleted')] as $k => $label): ?>
          <label class="adm-gcheck"><input type="checkbox" id="dc-on-<?= View::e($k) ?>"> <span><?= View::e($label) ?></span></label>
        <?php endforeach; ?>
      </div>
      <label class="adm-gfield adm-gpay"><span><?= te('Case opened: only items worth at least') ?></span>
        <span class="adm-gmoney">$<input type="text" id="dc-min" inputmode="decimal" maxlength="9" spellcheck="false"></span>
      </label>
      <label class="adm-gfield"><span><?= te('Bot name') ?></span><input type="text" id="dc-name" maxlength="80" spellcheck="false"></label>
      <label class="adm-gfield"><span><?= te('Bot picture (link)') ?></span><input type="text" id="dc-avatar" maxlength="500" spellcheck="false"></label>
      <label class="adm-gfield"><span><?= te('Footer text (empty = the server name)') ?></span><input type="text" id="dc-footer" maxlength="200" spellcheck="false"></label>
      <p class="muted adm-gnote"><?= th('Cards are sent for: case openings, drops (when the player takes them from his drop window), market, trade, Trade Up and deleted items. The item picture is a direct link to its picture on Steam - an item with no picture there gets none, a made-up skin or a custom case gets the gold Rare Special Item picture. A webhook field: empty = keep the one that is set, <b>-</b> = remove it.') ?></p>
      <div class="modal-btns">
        <button type="submit" class="btn btn-green" id="adm-dsave"><?= te('Save') ?></button>
        <button type="button" class="btn btn-ghost" id="adm-dtest"><?= te('Send a test card') ?></button>
      </div>
    </form>
  </div>
</section>
<div class="modal" id="modal" hidden></div>
<script type="application/json" id="page-data"><?= View::pageData($data) ?></script>
