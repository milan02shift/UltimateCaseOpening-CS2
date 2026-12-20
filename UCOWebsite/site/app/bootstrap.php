<?php
// UCO website - bootstrap (shared by every request). Author: mln&Clody
declare(strict_types=1);

const UCOW_VERSION = '0.1.0';
define('APP_DIR', __DIR__);
define('SITE_DIR', dirname(__DIR__));
define('PUB_DIR', SITE_DIR . '/public');

spl_autoload_register(static function (string $class): void {
    $file = APP_DIR . '/lib/' . $class . '.php';
    if (is_file($file)) {
        require $file;
    }
});

require APP_DIR . '/lib/I18n.php';   // website languages: t() / te() / th() / tn()

// UCOW_CONFIG (environment) = config file outside the package - used only for local tests.
$ucowcfg = (string)getenv('UCOW_CONFIG');
Cfg::load($ucowcfg !== '' && is_file($ucowcfg) ? $ucowcfg
    : (is_file(APP_DIR . '/config.php') ? APP_DIR . '/config.php' : APP_DIR . '/config.example.php'));
unset($ucowcfg);
// The schema step is the only site code that runs as root (install.sh, stage.sh). It never writes into var/, the folder
// of www-data (a link there could send root's write to another file): its debug log goes to /var/log/ucoweb_schema.
define('VAR_DIR', PHP_SAPI === 'cli' && getenv('UCOW_SCHEMA_ROOT') === '1' && DIRECTORY_SEPARATOR === '/'
    ? '/var/log/ucoweb_schema' : Cfg::get('var_dir', SITE_DIR . '/var'));

date_default_timezone_set(Cfg::get('timezone', 'UTC'));
ini_set('display_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);

Dbg::init((int)Cfg::get('debug', 0), (int)Cfg::get('debug_maxmb', 100), VAR_DIR . '/logs/ucow_debug');
