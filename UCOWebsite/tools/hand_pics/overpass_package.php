<?php
// Budapest 2025 Overpass Souvenir Package picture (the game has none): the Nuke package + the gold Overpass map badge
[$base, $badge, $out, $cx, $cy, $d, $dark] = array_slice($argv, 1);
$im = imagecreatefromwebp($base);
imagealphablending($im, true);
imagesavealpha($im, true);
$b = imagecreatefrompng($badge);
imagealphablending($b, false);
imagesavealpha($b, true);
// the badge circle in its 512 x 384 picture: centre (258, 190), diameter 340
$s = (float)$d / 340.0;
$w = (int)round(imagesx($b) * $s);
$h = (int)round(imagesy($b) * $s);
$sm = imagecreatetruecolor($w, $h);
imagealphablending($sm, false);
imagesavealpha($sm, true);
imagefill($sm, 0, 0, imagecolorallocatealpha($sm, 0, 0, 0, 127));
imagecopyresampled($sm, $b, 0, 0, 0, 0, $w, $h, imagesx($b), imagesy($b));
if ((int)$dark > 0) {
    imagefilter($sm, IMG_FILTER_BRIGHTNESS, -(int)$dark);
}
imagealphablending($im, true);
imagecopy($im, $sm, (int)round($cx - 258 * $s), (int)round($cy - 190 * $s), 0, 0, $w, $h);
imagewebp($im, $out, 90);
echo "ok\n";
