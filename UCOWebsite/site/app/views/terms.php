<?php
/** @var ?array $user @var string $title */
$site = (string)Cfg::get('site_name', 'UCO');
$discord = (string)Cfg::get('discord_url', '');   // '' = no Discord link
// The page says clearly that this is no real gambling: money comes only from playing.
?>
<?php $bugTo = $discord !== '' ? th('<a href="{url}" target="_blank" rel="noopener noreferrer">us on Discord</a>', ['url' => $discord]) : te('an admin');
      $askTo = $discord !== '' ? '<a href="' . View::e($discord) . '" target="_blank" rel="noopener noreferrer">Discord</a>' : te('an admin'); ?>
<section class="soon terms-page">
  <header class="top-head"><h1><?= te('Terms of Service') ?></h1></header>
  <div class="panel terms-card">
    <p class="terms-lead"><?= th('This site belongs to the {site} CS2 community servers. It shows the servers\' own item system: cases, skins, the market, trades and gifts. <b>It is not gambling and there is no real money anywhere on it.</b>', ['site' => $site]) ?></p>

    <h3><?= te('1. No real money - you earn it only by playing') ?></h3>
    <ul>
      <li><?= th('The money on this site ($) is a <b>virtual points currency of our servers</b>. You get it <b>only by playing</b> on them: kills, daily activity goals, end-of-match drops.') ?></li>
      <li><?= th('It can <b>not</b> be bought with real money, paid in, paid out, cashed out or turned into anything outside our servers.') ?></li>
      <li><?= te('Opening a case costs only these points. There are no deposits, no withdrawals and no real-money prizes.') ?></li>
      <li><?= te('VIP status only raises the money you earn by playing. It never gives points, cases or items by itself.') ?></li>
    </ul>

    <h3><?= te('2. Items have no real value') ?></h3>
    <ul>
      <li><?= th('Skins, cases, stickers, agents and all other items here exist <b>only on our servers and this site</b>. They are <b>not</b> Steam inventory items, can not be moved to Steam and can not be sold for real money.') ?></li>
      <li><?= te('Prices you see are points of our system. They follow the old Steam market only as a guide.') ?></li>
      <li><?= te('Selling or buying items, points or accounts for real money (or for anything outside our servers) is not allowed. Items and points that took part in such a deal can be removed.') ?></li>
    </ul>

    <h3><?= te('3. Fair play') ?></h3>
    <ul>
      <li><?= te('Cheating, abusing bugs, farming with more accounts or with programs is not allowed. Admins can take back items and points got that way and ban the accounts.') ?></li>
      <li><?= th('Found a bug? Tell {_who} - do not use it.', ['_who' => $bugTo]) ?></li>
    </ul>

    <h3><?= te('4. Your account and data') ?></h3>
    <ul>
      <li><?= te('You sign in through Steam. We never see your Steam password. We keep your Steam ID, name, avatar, your items, points and play time on our servers - nothing else (no e-mail, no payment data).') ?></li>
      <li><?= te('Public Steam profile details (level, hours in CS2) are shown on your profile card only when your profile shows them.') ?></li>
    </ul>

    <h3><?= te('5. No guarantee') ?></h3>
    <ul>
      <li><?= te('The site and the servers are free and run as they are. They can change, be down, or end at any time.') ?></li>
      <li><?= te('To keep the item system fair, admins can change prices, cases and rules, and fix or reset items and points.') ?></li>
    </ul>

    <h3><?= te('6. Not Valve') ?></h3>
    <ul>
      <li><?= te('This site is not made by, connected to or supported by Valve Corporation. Counter-Strike, CS2, Steam and the item names and pictures belong to Valve Corporation.') ?></li>
    </ul>

    <p class="muted"><?= th('Using the site or the servers means you accept these terms. Questions: {_who}.', ['_who' => $askTo]) ?></p>
  </div>
</section>
