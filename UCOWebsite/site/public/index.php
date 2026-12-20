<?php
// UCO website - the only PHP file in the web root. Everything else is in ../app (not reachable from the web).
declare(strict_types=1);

if (PHP_SAPI === 'cli-server') {
    // local test server (php -S): let it serve real files from public/ itself
    $f = realpath(__DIR__ . (string)parse_url((string)$_SERVER['REQUEST_URI'], PHP_URL_PATH));
    if ($f !== false && is_file($f) && str_starts_with($f, __DIR__ . DIRECTORY_SEPARATOR) && basename($f) !== 'index.php') {
        return false;
    }
}

require dirname(__DIR__) . '/app/bootstrap.php';
App::run();
