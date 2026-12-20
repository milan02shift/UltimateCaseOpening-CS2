<?php
// Case / capsule pictures the site makes itself, for tools/cs2_pics.py. Author: mln&Clody
// capsule = the game's empty sticker capsule, 3 random pictures of what is inside stuck on its lower right side (like
//   the CS2 capsule pictures).
// box = the game's yellow case box with the case's own black gun picture (site/public/img/econ/case_pics/<case>.png)
//   PRINTED on the middle panel of its front: turned with the box (perspective), the box's dirt and light showing
//   through the black paint.
// usage: php -d extension=gd tools/made_pic.php <jobs.txt>
//        (lines "<webp to write>\t<capsule|box>\t<capsule / box png>\t<part png>...")
// Deletes the temp PNGs after its WebP is written.
declare(strict_types=1);

const W = 512;
const H = 384;

function canvas(int $w, int $h): GdImage
{
    $c = imagecreatetruecolor($w, $h);
    imagealphablending($c, false);
    imagesavealpha($c, true);
    imagefilledrectangle($c, 0, 0, $w - 1, $h - 1, imagecolorallocatealpha($c, 0, 0, 0, 127));
    imagealphablending($c, true);
    return $c;
}

function load(string $f): ?GdImage
{
    $im = @imagecreatefrompng($f);
    if ($im === false) {
        return null;
    }
    imagepalettetotruecolor($im);
    imagesavealpha($im, true);
    return $im;
}

/** cut away the empty (transparent) border */
function trimmed(GdImage $im): GdImage
{
    $w = imagesx($im);
    $h = imagesy($im);
    [$x0, $y0, $x1, $y1] = [$w, $h, -1, -1];
    for ($y = 0; $y < $h; $y++) {
        for ($x = 0; $x < $w; $x++) {
            if (((imagecolorat($im, $x, $y) >> 24) & 0x7F) < 120) {
                $x0 = min($x0, $x);
                $x1 = max($x1, $x);
                $y0 = min($y0, $y);
                $y1 = max($y1, $y);
            }
        }
    }
    if ($x1 < 0) {
        return $im;
    }
    $c = canvas($x1 - $x0 + 1, $y1 - $y0 + 1);
    imagealphablending($c, false);
    imagecopy($c, $im, 0, 0, $x0, $y0, $x1 - $x0 + 1, $y1 - $y0 + 1);
    return $c;
}

/** scaled to fit a box, transparency kept */
function fitted(GdImage $im, int $bw, int $bh): GdImage
{
    $w = imagesx($im);
    $h = imagesy($im);
    $s = min($bw / $w, $bh / $h);
    $nw = max(1, (int)round($w * $s));
    $nh = max(1, (int)round($h * $s));
    $c = canvas($nw, $nh);
    imagealphablending($c, false);
    imagecopyresampled($c, $im, 0, 0, 0, 0, $nw, $nh, $w, $h);
    return $c;
}

function rotated(GdImage $im, float $deg): GdImage
{
    $r = imagerotate($im, $deg, imagecolorallocatealpha($im, 0, 0, 0, 127));
    imagesavealpha($r, true);
    return $r;
}

/** inverse of the unit square -> quad (TL, TR, BR, BL) perspective mapping, as a 3x3 */
function quadInverse(array $q): array
{
    [[$x0, $y0], [$x1, $y1], [$x2, $y2], [$x3, $y3]] = $q;
    $dx1 = $x1 - $x2;
    $dx2 = $x3 - $x2;
    $dx3 = $x0 - $x1 + $x2 - $x3;
    $dy1 = $y1 - $y2;
    $dy2 = $y3 - $y2;
    $dy3 = $y0 - $y1 + $y2 - $y3;
    $den = $dx1 * $dy2 - $dx2 * $dy1;
    $g = ($dx3 * $dy2 - $dx2 * $dy3) / $den;
    $h = ($dx1 * $dy3 - $dx3 * $dy1) / $den;
    [$a, $b, $c] = [$x1 - $x0 + $g * $x1, $x3 - $x0 + $h * $x3, $x0];
    [$d, $e, $f] = [$y1 - $y0 + $g * $y1, $y3 - $y0 + $h * $y3, $y0];
    return [
        [$e - $f * $h, $c * $h - $b, $b * $f - $c * $e],
        [$f * $g - $d, $a - $c * $g, $c * $d - $a * $f],
        [$d * $h - $e * $g, $b * $g - $a * $h, $a * $e - $b * $d],
    ];
}

/** the gun picture centred (margins $mu / $mv, shift $vs) in a decal shaped like the face $fw x $fh */
function decal(GdImage $gun, float $fw, float $fh, float $mu, float $mv, float $vs): GdImage
{
    $w = 800;
    $h = max(1, (int)round($w * $fh / $fw));
    $c = canvas($w, $h);
    imagealphablending($c, false);
    $g = trimmed($gun);
    $s = min($w * (1 - 2 * $mu) / imagesx($g), $h * (1 - 2 * $mv) / imagesy($g));
    $nw = (int)round(imagesx($g) * $s);
    $nh = (int)round(imagesy($g) * $s);
    imagecopyresampled($c, $g, intdiv($w - $nw, 2), intdiv($h - $nh, 2) + (int)($vs * $h), 0, 0, $nw, $nh, imagesx($g), imagesy($g));
    return $c;
}

/** $decal printed on $base inside quad $q (base pixels): multiply with dark paint, $k = paint strength */
function printed(GdImage $base, GdImage $decal, array $q, float $k): void
{
    $m = quadInverse($q);
    $dw = imagesx($decal);
    $dh = imagesy($decal);
    $xs = array_column($q, 0);
    $ys = array_column($q, 1);
    imagealphablending($base, false);
    for ($y = max(0, (int)floor(min($ys))); $y <= min(imagesy($base) - 1, (int)ceil(max($ys))); $y++) {
        for ($x = max(0, (int)floor(min($xs))); $x <= min(imagesx($base) - 1, (int)ceil(max($xs))); $x++) {
            $w = $m[2][0] * $x + $m[2][1] * $y + $m[2][2];
            $u = ($m[0][0] * $x + $m[0][1] * $y + $m[0][2]) / $w;
            $v = ($m[1][0] * $x + $m[1][1] * $y + $m[1][2]) / $w;
            if ($u < 0 || $u >= 1 || $v < 0 || $v >= 1) {
                continue;
            }
            $t = (1 - ((imagecolorat($decal, (int)($u * $dw), (int)($v * $dh)) >> 24) & 0x7F) / 127) * $k;
            if ($t <= 0) {
                continue;
            }
            $p = imagecolorat($base, $x, $y);
            $r = (int)((($p >> 16) & 255) * (1 - $t * 0.9));
            $g = (int)((($p >> 8) & 255) * (1 - $t * 0.9));
            $b = (int)(($p & 255) * (1 - $t * 0.88));
            imagesetpixel($base, $x, $y, ($p & 0x7F000000) | ($r << 16) | ($g << 8) | $b);
        }
    }
    imagealphablending($base, true);
}

/** a soft dark shadow of the sticker's shape (like the stickers on the CS2 capsule pictures) */
function shadowed(GdImage $dst, GdImage $im, int $x, int $y): void
{
    $w = imagesx($im);
    $h = imagesy($im);
    $s = canvas($w, $h);
    imagealphablending($s, false);
    for ($py = 0; $py < $h; $py++) {
        for ($px = 0; $px < $w; $px++) {
            $a = (imagecolorat($im, $px, $py) >> 24) & 0x7F;
            if ($a < 127) {
                imagesetpixel($s, $px, $py, imagecolorallocatealpha($s, 0, 0, 0, 127 - (int)((127 - $a) * 0.6)));
            }
        }
    }
    imagealphablending($s, true);
    for ($i = 0; $i < 3; $i++) {
        imagefilter($s, IMG_FILTER_GAUSSIAN_BLUR);
    }
    imagecopy($dst, $s, $x + 5, $y + 6, 0, 0, $w, $h);
}

$jobs = $argv[1] ?? '';
if ($jobs === '' || !is_file($jobs) || !function_exists('imagewebp')) {
    fwrite(STDERR, "usage: php -d extension=gd made_pic.php <jobs.txt> (needs GD with WebP)\n");
    exit(2);
}
// per layout: where the capsule / box goes (left, box w, box h, y shift), then
//   'shadow': the places of 1 / 2 / 3 pictures (centre x, centre y, box w, box h, turn; drawn back to front)
//   'print':  the face the picture is printed on (TL, TR, BR, BL as parts of the game picture's width / height; the
//             yellow box crate_community_default 256x198: its middle front panel between the ribs) + margins
$layouts = [
    'capsule' => [[30, 330, 330, -8], [
        1 => [[340, 250, 220, 220, -6]],
        2 => [[400, 200, 190, 190, 7], [270, 275, 200, 200, -6]],
        3 => [[420, 165, 170, 170, 8], [335, 260, 185, 185, -4], [205, 290, 180, 180, -9]],
    ], 'shadow'],
    'box' => [[16, 480, 372, 0], [
        'face' => [[51 / 256, 66 / 198], [121 / 256, 84 / 198], [121 / 256, 170 / 198], [51 / 256, 151 / 198]],
        'margin' => [0.04, 0.12, -0.04],
    ], 'print'],
];
$ok = 0;
$bad = 0;
foreach (file($jobs, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
    $f = explode("\t", $line);
    $dst = array_shift($f);
    $layout = $layouts[(string)array_shift($f)] ?? null;
    $capPng = (string)array_shift($f);
    $cap = load($capPng);
    $parts = array_values(array_filter(array_map('load', $f)));
    if ($layout === null || $cap === null || !$parts || $dst === '') {
        $bad++;
        continue;
    }
    [[$left, $bw, $bh, $shift], $places, $how] = $layout;
    $c = canvas(W, H);
    if ($how === 'print') {   // at 4x the game picture, so the printed edges stay sharp
        $big = canvas(imagesx($cap) * 4, imagesy($cap) * 4);
        imagealphablending($big, false);
        imagecopyresampled($big, $cap, 0, 0, 0, 0, imagesx($big), imagesy($big), imagesx($cap), imagesy($cap));
        $q = array_map(fn($p) => [$p[0] * imagesx($big), $p[1] * imagesy($big)], $places['face']);
        printed($big, decal($parts[0], hypot($q[1][0] - $q[0][0], $q[1][1] - $q[0][1]),
            hypot($q[3][0] - $q[0][0], $q[3][1] - $q[0][1]), ...$places['margin']), $q, 0.92);
        $cap = $big;
        $places = [1 => []];
    }
    $parts = array_slice($parts, 0, max(array_keys($places)));
    $capsule = fitted(trimmed($cap), $bw, $bh);
    imagecopy($c, $capsule, $left, (int)((H - imagesy($capsule)) / 2) + $shift, 0, 0, imagesx($capsule), imagesy($capsule));
    foreach ($places[count($parts)] as $i => [$cx, $cy, $pw, $ph, $deg]) {
        $p = rotated(fitted(trimmed($parts[$i]), $pw, $ph), $deg);
        $x = $cx - intdiv(imagesx($p), 2);
        $y = $cy - intdiv(imagesy($p), 2);
        shadowed($c, $p, $x, $y);
        imagecopy($c, $p, $x, $y, 0, 0, imagesx($p), imagesy($p));
    }
    imagealphablending($c, false);
    imagesavealpha($c, true);
    @mkdir(dirname($dst), 0775, true);
    if (imagewebp($c, $dst . '.tmp', 85) && rename($dst . '.tmp', $dst)) {
        $ok++;
        foreach (array_merge([$capPng], $f) as $png) {
            @unlink($png);
        }
    } else {
        $bad++;
    }
}
echo "made pictures: $ok written, $bad failed\n";
exit($bad > 0 ? 1 : 0);
