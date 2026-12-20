<?php
declare(strict_types=1);

/**
 * Website languages. Author: mln&Clody
 *
 * - English = the master: the English texts in the code ARE the keys. app/lang/<code>.json = {"English":
 *   "translation"}; a text missing there shows in English. Item names are never translated (they come from the item
 *   data as they are).
 * - plural keys = "one form|other form" (English); the translation = that language's forms joined with | in the order
 *   of I18n::form() (2 or 3 forms). {n} = the number.
 * - {name} = a value put in by the code. th(): values are escaped, {_name} = HTML put in as it is.
 * - the player's choice = cookie uco_lang (flag menu next to Play); no cookie = the browser's language when we have it,
 *   else English. CLI (bot, workers, tests) = English unless I18n::use() says otherwise.
 * - texts that go into the database / the game chat / Discord stay English: only what the website shows uses t().
 * - tools/i18n_extract.py collects every t / te / th / tn (PHP) and L / LN (site.js) key into app/lang/en.json.
 */
final class I18n
{
    /** code => [own name, flag picture (assets/img/flags), html lang] in the order of the menu */
    public const LANGS = [
        'en' => ['English', 'gb', 'en'],
        'fr' => ['Français', 'fr', 'fr'],
        'es' => ['Español', 'es', 'es'],
        'pt_p' => ['Português', 'pt', 'pt'],
        'it' => ['Italiano', 'it', 'it'],
        'de' => ['Deutsch', 'de', 'de'],
        'pl' => ['Polski', 'pl', 'pl'],
        'cze' => ['Čeština', 'cz', 'cs'],
        'sk' => ['Slovenčina', 'sk', 'sk'],
        'hu' => ['Magyar', 'hu', 'hu'],
        'balkan' => ['Balkanski (SRB/CRO/MNE/BIH)', 'yu', 'sh'],
        'ro' => ['Română', 'ro', 'ro'],
        'el' => ['Ελληνικά', 'gr', 'el'],
        'tr' => ['Türkçe', 'tr', 'tr'],
        'ua' => ['Українська', 'ua', 'uk'],
        'ru' => ['Русский', 'ru', 'ru'],
        'fi' => ['Suomi', 'fi', 'fi'],
        'sv' => ['Svenska', 'se', 'sv'],
        'no' => ['Norsk', 'no', 'nb'],
        'da' => ['Dansk', 'dk', 'da'],
    ];
    /** browser language (first part of the tag) => our code */
    private const BROWSER = [
        'en' => 'en', 'fr' => 'fr', 'es' => 'es', 'pt' => 'pt_p', 'it' => 'it', 'de' => 'de', 'pl' => 'pl', 'cs' => 'cze',
        'sk' => 'sk', 'hu' => 'hu', 'sr' => 'balkan', 'hr' => 'balkan', 'bs' => 'balkan', 'sh' => 'balkan', 'cnr' => 'balkan',
        'me' => 'balkan', 'ro' => 'ro', 'el' => 'el', 'tr' => 'tr', 'uk' => 'ua', 'ru' => 'ru', 'fi' => 'fi', 'sv' => 'sv',
        'no' => 'no', 'nb' => 'no', 'nn' => 'no', 'da' => 'da',
    ];
    public const COOKIE = 'uco_lang';

    private static ?string $lang = null;
    /** @var array<string, string> */
    private static array $dict = [];

    /** the language of this request */
    public static function lang(): string
    {
        if (self::$lang === null) {
            $c = (string)($_COOKIE[self::COOKIE] ?? '');
            self::use(isset(self::LANGS[$c]) ? $c
                : (PHP_SAPI === 'cli' ? 'en' : self::fromBrowser((string)($_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? ''))));
        }
        return (string)self::$lang;
    }

    /** switch the language (tests, CLI); an unknown code = English */
    public static function use(string $code): void
    {
        self::$lang = isset(self::LANGS[$code]) ? $code : 'en';
        self::$dict = self::load(self::$lang);
    }

    /** "de-DE,de;q=0.9,en;q=0.8" -> the best language we have, else English */
    public static function fromBrowser(string $h): string
    {
        $best = 'en';
        $bq = -1.0;
        foreach (explode(',', strtolower($h)) as $i => $part) {
            $bits = explode(';', trim($part));
            $tag = explode('-', trim($bits[0]))[0];
            $q = 1.0 - $i * 0.0001;   // same q = the earlier one wins
            foreach (array_slice($bits, 1) as $b) {
                if (str_starts_with(trim($b), 'q=')) {
                    $q = (float)substr(trim($b), 2) - $i * 0.0001;
                }
            }
            if (isset(self::BROWSER[$tag]) && $q > $bq) {
                $best = self::BROWSER[$tag];
                $bq = $q;
            }
        }
        return $best;
    }

    /**
     * the translations of one language. The JSON is turned into a PHP file in var/lang (opcache keeps it in memory);
     * made again when the JSON is newer. No file = English.
     */
    public static function load(string $code): array
    {
        if ($code === 'en' || !isset(self::LANGS[$code])) {
            return [];
        }
        $src = APP_DIR . '/lang/' . $code . '.json';
        $mt = is_file($src) ? (int)filemtime($src) : 0;
        if ($mt === 0) {
            return [];
        }
        $dir = (defined('VAR_DIR') ? VAR_DIR : SITE_DIR . '/var') . '/lang';
        $php = $dir . '/' . $code . '.php';
        if (is_file($php) && (int)filemtime($php) >= $mt) {
            $d = @include $php;
            if (is_array($d)) {
                return $d;
            }
        }
        $d = json_decode((string)file_get_contents($src), true);
        if (!is_array($d)) {
            return [];
        }
        $d = array_filter($d, static fn($v, $k): bool => is_string($v) && $v !== '' && is_string($k), ARRAY_FILTER_USE_BOTH);
        if ((is_dir($dir) || @mkdir($dir, 0750, true)) && is_writable($dir)) {
            $tmp = $php . '.' . getmypid() . '.tmp';
            if (@file_put_contents($tmp, '<?php return ' . var_export($d, true) . ";\n") !== false) {
                @rename($tmp, $php);
            }
        }
        return $d;
    }

    /** plural form index of $n in a language (the order the translations use) */
    public static function form(string $code, int $n): int
    {
        $n = abs($n);
        $m10 = $n % 10;
        $m100 = $n % 100;
        return match ($code) {
            'fr' => $n <= 1 ? 0 : 1,
            'balkan', 'ru', 'ua' => $m10 === 1 && $m100 !== 11 ? 0 : ($m10 >= 2 && $m10 <= 4 && ($m100 < 12 || $m100 > 14) ? 1 : 2),
            'pl' => $n === 1 ? 0 : ($m10 >= 2 && $m10 <= 4 && ($m100 < 12 || $m100 > 14) ? 1 : 2),
            'cze', 'sk' => $n === 1 ? 0 : ($n >= 2 && $n <= 4 ? 1 : 2),
            'ro' => $n === 1 ? 0 : ($n === 0 || ($m100 >= 2 && $m100 <= 19) ? 1 : 2),
            default => $n === 1 ? 0 : 1,
        };
    }

    /** translate (no escaping): {name} = $v['name'] */
    public static function t(string $en, array $v = []): string
    {
        self::lang();
        $s = self::$dict[$en] ?? $en;
        return $v === [] ? $s : self::fill($s, $v, false);
    }

    /** plural: "one|other" key, {n} = the number */
    public static function n(int $n, string $one, string $other, array $v = []): string
    {
        $code = self::lang();
        $key = $one . '|' . $other;
        $tr = self::$dict[$key] ?? null;
        $forms = $tr !== null ? explode('|', $tr) : [$one, $other];
        $i = $tr !== null ? self::form($code, $n) : ($n === 1 ? 0 : 1);
        $s = $forms[min($i, count($forms) - 1)];
        return self::fill($s, $v + ['n' => number_format($n)], false);
    }

    /** {name} -> value; $html: values escaped, except {_name} */
    public static function fill(string $s, array $v, bool $html): string
    {
        return (string)preg_replace_callback('/\{(\w+)\}/', static function (array $m) use ($v, $html): string {
            if (!array_key_exists($m[1], $v)) {
                return $m[0];
            }
            $x = (string)$v[$m[1]];
            return $html && $m[1][0] !== '_' ? View::e($x) : $x;
        }, $s);
    }

    /** the html lang attribute */
    public static function htmlLang(): string
    {
        return self::LANGS[self::lang()][2];
    }

    /** GET /i18n/<code>: the texts site.js uses, as window.UCO_L (cached a year: the link carries the file time) */
    public static function serveJs(string $code): void
    {
        $d = isset(self::LANGS[$code]) ? self::load($code) : [];
        $keys = is_file(APP_DIR . '/lang/en.json') ? json_decode((string)file_get_contents(APP_DIR . '/lang/en.json'), true) : [];
        $js = [];
        foreach (is_array($keys) ? $keys : [] as $k => $where) {
            if (is_string($where) && str_contains($where, 'js') && isset($d[$k])) {
                $js[$k] = $d[$k];
            }
        }
        header('Content-Type: application/javascript; charset=utf-8');
        header('Cache-Control: public, max-age=31536000, immutable');
        echo 'window.UCO_L=' . json_encode((object)$js, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) . ";\n";
    }

    /** the script link of the page language ('' = English, nothing to load) */
    public static function jsUrl(): string
    {
        $code = self::lang();
        $f = APP_DIR . '/lang/' . $code . '.json';
        return $code === 'en' || !is_file($f) ? '' : '/i18n/' . $code . '?v=' . (int)filemtime($f) . '-' . (int)@filemtime(APP_DIR . '/lang/en.json');
    }
}

/** translate, plain text (escape it yourself when it goes into HTML - or use te()) */
function t(string $en, array $v = []): string
{
    return I18n::t($en, $v);
}

/** translate for HTML text or an attribute (all escaped) */
function te(string $en, array $v = []): string
{
    return View::e(I18n::t($en, $v));
}

/** translate a text that has HTML tags in it; the values are escaped ({_name} = HTML as it is) */
function th(string $en, array $v = []): string
{
    I18n::lang();
    return I18n::fill(I18n::t($en), $v, true);
}

/** plural, plain text: tn($n, '1 case', '{n} cases') */
function tn(int $n, string $one, string $other, array $v = []): string
{
    return I18n::n($n, $one, $other, $v);
}
