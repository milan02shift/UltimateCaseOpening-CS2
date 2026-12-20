<?php
// CS:GO Graffiti #3 Collection box picture: the game's empty graffiti box (crate_spray_pack_default) + the collection's
// Recoil AK-47 graffiti on its front, where the game's other graffiti boxes have their sign, on the splash of the game's
// CS:GO Graffiti Box painted green (the green of the collection's own wall picture). The game has only that wall picture
// (crate_spray_std3). Author mln&Clody.
//   PNGs out of the game: python -I tools/cs2_tex.py <pak01_dir.vpk> panorama/images/econ/weapon_cases/<name>_png.vtex_c
//   <folder>/<name>.png for crate_spray_pack_default / _valve_1 / _community_1, and .../econ/stickers/default2020/
//   ak47_png.vtex_c -> <folder>/ak47.png; then (PHP with GD):
//   php graffiti3_box.php <folder> site/public/img/econ/weapon_cases/crate_spray_std3_box.webp 0.95 120 185 55
[$dir, $out] = [$argv[1], $argv[2]];
$base = imagecreatefrompng("$dir/crate_spray_pack_default.png");
$W = imagesx($base); $H = imagesy($base);
$boxes = [];
foreach (['valve_1', 'community_1'] as $n) {   // (the Perfect World box has its own colours)
    $o = imagecreatefrompng("$dir/crate_spray_pack_$n.png");
    [$x0, $y0, $x1, $y1, $c] = [$W, $H, -1, -1, 0];
    for ($y = 0; $y < $H; $y++) for ($x = 0; $x < $W; $x++) {
        $a = imagecolorsforindex($base, imagecolorat($base, $x, $y)); $b = imagecolorsforindex($o, imagecolorat($o, $x, $y));
        if ($b['alpha'] < 40 && abs($a['red'] - $b['red']) + abs($a['green'] - $b['green']) + abs($a['blue'] - $b['blue']) > 90) {
            $x0 = min($x0, $x); $x1 = max($x1, $x); $y0 = min($y0, $y); $y1 = max($y1, $y); $c++;
        }
    }
    echo "$n sign x $x0-$x1 y $y0-$y1 ($c px)\n";
    $boxes[] = [$x0, $y0, $x1, $y1];
}
if (($argv[3] ?? '') === 'measure') exit;
// the sign area = the average of the three
$cx = array_sum(array_map(fn($b) => ($b[0] + $b[2]) / 2, $boxes)) / count($boxes);
$cy = array_sum(array_map(fn($b) => ($b[1] + $b[3]) / 2, $boxes)) / count($boxes);
$sz = array_sum(array_map(fn($b) => max($b[2] - $b[0], $b[3] - $b[1]), $boxes)) / count($boxes);
$g = imagecreatefrompng("$dir/ak47.png");
imagealphablending($g, false); imagesavealpha($g, true);
// trim the graffiti to its drawn part
[$gx0, $gy0, $gx1, $gy1] = [imagesx($g), imagesy($g), -1, -1];
for ($y = 0; $y < imagesy($g); $y++) for ($x = 0; $x < imagesx($g); $x++) {
    if ((imagecolorat($g, $x, $y) >> 24 & 0x7F) < 100) { $gx0 = min($gx0, $x); $gx1 = max($gx1, $x); $gy0 = min($gy0, $y); $gy1 = max($gy1, $y); }
}
$gw = $gx1 - $gx0 + 1; $gh = $gy1 - $gy0 + 1;
$s = $sz * (float)($argv[3] ?? 1.0) / max($gw, $gh);
$tw = (int)round($gw * $s); $th = (int)round($gh * $s);
$sm = imagecreatetruecolor($tw, $th);
imagealphablending($sm, false); imagesavealpha($sm, true);
imagefill($sm, 0, 0, imagecolorallocatealpha($sm, 0, 0, 0, 127));
imagecopyresampled($sm, $g, 0, 0, $gx0, $gy0, $tw, $th, $gw, $gh);
imagealphablending($base, true); imagesavealpha($base, true);
// the paint splash of the game's CS:GO Graffiti Box (its blue splash + sign area), painted in the collection's green
$v = imagecreatefrompng("$dir/crate_spray_pack_valve_1.png");
[$sr, $sg, $sb] = [(int)($argv[4] ?? 88), (int)($argv[5] ?? 140), (int)($argv[6] ?? 40)];
$ref = imagecreatefrompng("$dir/crate_spray_pack_default.png");
for ($y = 0; $y < $H; $y++) for ($x = 0; $x < $W; $x++) {
    $a = imagecolorsforindex($ref, imagecolorat($ref, $x, $y)); $b = imagecolorsforindex($v, imagecolorat($v, $x, $y));
    $d = abs($a['red'] - $b['red']) + abs($a['green'] - $b['green']) + abs($a['blue'] - $b['blue']);
    if ($b['alpha'] < 40 && $d > 40) {
        $k = min(1.0, ($d - 40) / 120.0);   // soft edge
        $sh = ($a['red'] + $a['green'] + $a['blue']) / 3 / 170.0;   // keep the wood's light / shadow
        $col = [min(255, $sr * $sh), min(255, $sg * $sh), min(255, $sb * $sh)];
        imagesetpixel($base, $x, $y, imagecolorallocatealpha($base, (int)($a['red'] * (1 - $k) + $col[0] * $k),
            (int)($a['green'] * (1 - $k) + $col[1] * $k), (int)($a['blue'] * (1 - $k) + $col[2] * $k), $a['alpha']));
    }
}
imagecopy($base, $sm, (int)round($cx - $tw / 2), (int)round($cy - $th / 2), 0, 0, $tw, $th);
str_ends_with($out, '.webp') ? imagewebp($base, $out, 90) : imagepng($base, $out);
printf("sign centre %.0f,%.0f size %.0f -> graffiti %dx%d\n", $cx, $cy, $sz, $tw, $th);
