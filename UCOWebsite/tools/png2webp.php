<?php
// PNG / JPEG -> WebP for tools/cs2_pics.py. Author: mln&Clody
// usage: php -d extension=gd tools/png2webp.php <jobs.txt>   (lines "<png or jpg>\t<webp to write>")
// Keeps the transparency, quality 85; deletes each temp picture after its WebP is written.
declare(strict_types=1);

$jobs = $argv[1] ?? '';
if ($jobs === '' || !is_file($jobs) || !function_exists('imagewebp')) {
    fwrite(STDERR, "usage: php -d extension=gd png2webp.php <jobs.txt> (needs GD with WebP)\n");
    exit(2);
}
$ok = 0;
$bad = 0;
foreach (file($jobs, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
    [$src, $dst] = explode("\t", $line) + [1 => ''];
    $im = str_ends_with($src, '.jpg') ? @imagecreatefromjpeg($src) : @imagecreatefrompng($src);
    if ($im === false || $dst === '') {
        $bad++;
        continue;
    }
    imagepalettetotruecolor($im);
    imagealphablending($im, false);
    imagesavealpha($im, true);
    @mkdir(dirname($dst), 0775, true);
    if (imagewebp($im, $dst . '.tmp', 85) && rename($dst . '.tmp', $dst)) {
        $ok++;
        @unlink($src);
    } else {
        $bad++;
    }
    imagedestroy($im);
    if (($ok + $bad) % 2000 === 0) {
        echo "  webp ", $ok + $bad, "\n";
    }
}
echo "webp: $ok written, $bad failed\n";
exit($bad > 0 ? 1 : 0);
