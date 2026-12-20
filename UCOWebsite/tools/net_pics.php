<?php
declare(strict_types=1);

/**
 * Discord card pictures = DIRECT links to pictures on the net, never our own files. Author mln&Clody.
 *
 * Reads the public item lists of the CSGO-API project (github.com/ByMykel/CSGO-API, MIT: every CS2 item with its Steam
 * picture link) and writes app/data/netpics.php = "<type>:<key>" of OUR registry (app/data/items.php) -> picture link.
 * Only links to Steam's own picture servers are taken (nothing else can get into a card). An item with no link there =
 * no picture on its card. Made-up skins and custom cases are not in it: Discord.php gives them the Rare Special Item
 * picture. Run again after a catalog update (new cases / stickers): php tools/net_pics.php [site dir] [json dir]
 *   [json dir] = the lists already downloaded (else they are downloaded now, about 35 MB).
 */

$site = rtrim($argv[1] ?? dirname(__DIR__) . '/site', '/\\');
$jsonDir = $argv[2] ?? '';
$base = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/';
$lists = ['skins', 'base_weapons', 'agents', 'stickers', 'music_kits', 'collectibles', 'patches', 'graffiti', 'crates',
    'keychains', 'highlights', 'tools'];

ini_set('memory_limit', '1536M');
$items = require $site . '/app/data/items.php';

function fetchList(string $name, string $base, string $dir): array
{
    if ($dir !== '' && is_file("$dir/$name.json")) {
        $t = file_get_contents("$dir/$name.json");
    } else {
        $ctx = stream_context_create(['http' => ['timeout' => 120, 'header' => "User-Agent: uco-site-tools\r\n"]]);
        $t = @file_get_contents($base . $name . '.json', false, $ctx);
    }
    $j = $t === false ? null : json_decode((string)$t, true);
    if (!is_array($j)) {
        fwrite(STDERR, "list $name: could not read it\n");
        return [];
    }
    return $j;
}

/** only Steam's picture servers (and the CS2 image mirror the site already uses for the Rare Special Item) */
function okUrl(mixed $u): string
{
    if (!is_string($u) || strlen($u) > 600 || preg_match('#[\s"\'<>\\\\]#', $u)) {
        return '';
    }
    return preg_match('#^https://(community\.akamai\.steamstatic\.com|community\.cloudflare\.steamstatic\.com|cdn\.steamstatic\.com|steamcdn-a\.akamaihd\.net)/#', $u)
        ? $u : '';
}

function norm(string $n): string
{
    $n = str_replace(["\u{2605}", "\u{2122}", 'StatTrak', 'Souvenir '], '', $n);
    return trim((string)preg_replace('/\s+/u', ' ', mb_strtolower($n)));
}

$byDef = [];    // list => def => url
$byName = [];   // norm name => url
$skin = [];     // "weapon_paint" => url
foreach ($lists as $l) {
    foreach (fetchList($l, $base, $jsonDir) as $e) {
        if (!is_array($e) || ($u = okUrl($e['image'] ?? null)) === '') {
            continue;
        }
        if ($l === 'skins') {
            $w = (int)($e['weapon']['weapon_id'] ?? 0);
            if ($w > 0) {
                $skin[$w . '_' . (int)($e['paint_index'] ?? 0)] ??= $u;
            }
        } elseif ($l === 'base_weapons') {
            $d = (int)($e['def_index'] ?? 0);
            if ($d > 0) {
                $skin[$d . '_0'] ??= $u;
            }
        } else {
            $d = (string)($e['def_index'] ?? '');
            $id = (string)($e['id'] ?? '');
            if ($d !== '') {
                // the plain one first (graffiti "graffiti-1697" before its colours, music kits before StatTrak)
                if (!isset($byDef[$l][$d]) || $id === preg_replace('/s$/', '', $l) . '-' . $d) {
                    $byDef[$l][$d] = $u;
                }
            }
        }
        foreach (['name', 'market_hash_name'] as $f) {
            if (is_string($e[$f] ?? null) && $e[$f] !== '') {
                $byName[norm($e[$f])] ??= $u;
            }
        }
    }
}

$listOf = [2 => 'agents', 3 => 'stickers', 4 => 'music_kits', 5 => 'collectibles', 6 => 'patches', 7 => 'graffiti',
    8 => 'crates', 9 => 'keychains', 10 => 'tools'];
$out = [];
$miss = [];
$count = [];
foreach ($items as $tk => $it) {
    [$t, $k] = explode(':', (string)$tk, 2);
    $t = (int)$t;
    $count[$t] = ($count[$t] ?? 0) + 1;
    $u = '';
    if ($t === 0 || $t === 1) {
        $u = $skin[(int)($it['defindex'] ?? 0) . '_' . (int)($it['paint'] ?? 0)] ?? '';
    } elseif ($t === 9 && str_starts_with($k, 'h')) {
        $u = $byDef['highlights'][substr($k, 1)] ?? '';
        if ($u !== '' && isset($it['name'])) {   // the highlight number must be the same charm: check the name
            $u = ($byName[norm((string)$it['name'])] ?? '') !== '' ? $byName[norm((string)$it['name'])] : $u;
        }
    } elseif (isset($listOf[$t])) {
        $u = $byDef[$listOf[$t]][(string)($t === 4 ? ($it['music_id'] ?? $k) : ($it['defindex'] ?? $k))] ?? '';
    }
    if ($u === '' && isset($it['name'])) {
        $u = $byName[norm((string)$it['name'])] ?? '';
    }
    if ($u === '') {
        $miss[$t] = ($miss[$t] ?? 0) + 1;
        continue;
    }
    // short form: the two Steam picture servers as one letter (the file is ~17 000 lines)
    $u = preg_replace('#^https://community\.akamai\.steamstatic\.com/economy/image/#', 'a:', $u);
    $u = preg_replace('#^https://cdn\.steamstatic\.com/apps/730/icons/#', 'c:', $u);
    $out[$t . ':' . $k] = $u;
}

ksort($count);
foreach ($count as $t => $n) {
    printf("type %2d: %5d items, %5d with a picture link, %4d without\n", $t, $n, $n - ($miss[$t] ?? 0), $miss[$t] ?? 0);
}
if (count($out) < 1000) {
    fwrite(STDERR, "only " . count($out) . " links - the lists did not download? app/data/netpics.php NOT changed\n");
    exit(1);
}
$file = $site . '/app/data/netpics.php';
$php = "<?php\n// made by tools/net_pics.php " . gmdate('Y-m-d') . " from github.com/ByMykel/CSGO-API (MIT): item -> Steam picture link\n"
    . "// (a: = https://community.akamai.steamstatic.com/economy/image/, c: = https://cdn.steamstatic.com/apps/730/icons/)\n"
    . 'return ' . var_export($out, true) . ";\n";
file_put_contents($file . '.tmp', $php);
rename($file . '.tmp', $file);
echo "written: $file (" . count($out) . " links)\n";
