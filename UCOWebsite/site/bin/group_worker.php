<?php
/**
 * UCO website - Steam group bonus worker (author mln&Clody). Runs for ever as www-data under systemd
 * (ucoweb-group.service, deploy/group_install.sh): php /var/www/ucoweb/bin/group_worker.php
 *
 *  - every TICK s: SteamGroup::syncTable() = ucw_group (member ids) for the GAME; SteamGroup::payRun() = the site pays a
 *    match end: money per match (Admin panel, default $10) to every member of the group who is on that server in T/CT
 *    now - ONLY while ucw_meta 'group_game' is old (a loader that pays the bonus itself keeps it fresh);
 *    lib/SteamGroup.php has the rules
 *  - the member list from Steam, at most one page per tick (SteamGroup::work(): page 1 every REFRESH s, the other pages of
 *    a big group slowly one by one; Steam refuses = a rest of 1 - 5 minutes, the list stays)
 *  - one worker only (lock file); exits 0 every LIFETIME s and when its code changes (systemd starts it again = a new
 *    database connection, the new code); a database / other error = logged, exit 1 (systemd: again in 10 s)
 * Nothing listens anywhere: it only sends HTTPS out to steamcommunity.com and talks to MariaDB on this machine.
 * Options (tests): --once = one look and stop.
 */
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit(1);
}
require __DIR__ . '/../app/bootstrap.php';

const GW_TICK = 5;
const GW_LIFETIME = 3600;

function gw_say(string $s): void
{
    fwrite(STDOUT, date('H:i:s') . ' ' . $s . "\n");
}

function gw_codeSig(): string
{
    $sig = '';
    foreach ([__FILE__, APP_DIR . '/lib/SteamGroup.php', APP_DIR . '/lib/Money.php', APP_DIR . '/lib/Sync.php', APP_DIR . '/lib/InvDot.php'] as $f) {
        $sig .= (string)@filemtime($f) . ',';
    }
    clearstatcache();
    return $sig;
}

$once = in_array('--once', $argv, true);
if (!is_dir(VAR_DIR)) {
    @mkdir(VAR_DIR, 0770, true);
}
$lock = @fopen(VAR_DIR . '/group_worker.lock', 'c');
if ($lock === false || !flock($lock, LOCK_EX | LOCK_NB)) {
    gw_say('another group worker is running - exit');
    exit(1);
}
$started = time();
$sig = gw_codeSig();
$refused = 0;     // Steam refuses: said once, and when it answers again
$careLast = -1;   // newest uc_care id already told (-1 = not read yet: start from now)
$invLast = -1;    // newest uc_items uid already told (the Inventory icon's dot)
gw_say('group worker started' . ($once ? ' (once)' : ''));
try {
    while (true) {
        $now = time();
        $c = SteamGroup::work();
        if (($no = SteamGroup::refused()) !== $refused) {
            if ($no === 0 || $refused === 0) {
                gw_say($no === 0 ? 'Steam answers again' : 'Steam does not answer for ' . SteamGroup::settings()['url'] . ' - asked again in a minute'
                    . ($c === null ? ' (no member list yet)' : ' (the last list stays)'));
            }
            $refused = $no;
        }
        SteamGroup::syncTable();   // ucw_group for the game (a loader may pay at the match end itself); no change = no write
        $careLast = Care::pushNew($careLast);   // new drop windows -> push "care" = the player's open page shows it now
        $invLast = InvDot::pushNew($invLast);   // new items (game drops too) -> push "inv" = his Inventory icon's dot now
        foreach (SteamGroup::payRun() as $p) {
            gw_say('paid ' . $p['name'] . ' [' . $p['acc'] . '] on ' . $p['server'] . ' ' . $p['map']);
        }
        if ($once) {
            break;
        }
        if (($now - $started >= GW_LIFETIME && !SteamGroup::reading()) || gw_codeSig() !== $sig) {   // not in the middle of a long list
            gw_say('restart (lifetime / new code)');
            break;
        }
        sleep(GW_TICK);
    }
} catch (Throwable $e) {
    gw_say('error: ' . $e->getMessage());
    Dbg::err('group_worker', ['msg' => substr($e->getMessage(), 0, 200)]);
    exit(1);
}
exit(0);
