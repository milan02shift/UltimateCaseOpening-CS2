<?php
/** @var string $page @var string $title */
$text = match ($page) {
    'watch' => t('Watch matches played on the server - coming soon.'),
    'stats' => t('Server statistics - top players, maps and records - coming soon.'),
    'admin' => t('Sign in through Steam first - the admin panel is only for Head Admins.'),
    'noadmin' => t('Your rank can not open the admin panel.'),
    'play' => t('The Play button will connect you to the server - coming soon.'),
    'dberror' => t('The site can not reach its database right now. Nothing was changed - please try again in a moment.'),
    default => t('This page does not exist.'),
};
$icon = match ($page) {
    'watch' => 'watch', 'stats' => 'stats', 'play' => 'play', 'admin' => 'admin', 'noadmin' => 'admin', default => 'lock',
};
?>
<section class="soon">
  <header class="top-head"><h1><?= View::e($title) ?></h1></header>
  <div class="soon-card panel">
    <div class="soon-icon"><?= View::icon($icon) ?></div>
    <p><?= View::e($text) ?></p>
    <a class="btn btn-ghost" href="/inventory"><?= View::icon('inventory', 'ico ico-s') ?> <?= te('Inventory') ?></a>
  </div>
</section>
