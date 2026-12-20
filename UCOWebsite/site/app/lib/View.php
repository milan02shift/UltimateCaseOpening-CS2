<?php
declare(strict_types=1);

/** Templates, escaping, own SVG icons. */
final class View
{
    public static function e(mixed $s): string
    {
        return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }

    /** Asset URL with a version from the file time (browser cache busting). */
    public static function asset(string $path): string
    {
        $f = PUB_DIR . '/' . ltrim($path, '/');
        $v = is_file($f) ? (string)filemtime($f) : UCOW_VERSION;
        return '/' . ltrim($path, '/') . '?v=' . $v;
    }

    public static function render(string $view, array $vars = [], int $code = 200): void
    {
        http_response_code($code);
        header('Content-Type: text/html; charset=utf-8');
        $vars['view'] = $view;
        extract($vars, EXTR_SKIP);
        ob_start();
        require APP_DIR . '/views/' . $view . '.php';
        $content = ob_get_clean();
        require APP_DIR . '/views/layout.php';
    }

    public static function json(array $data, int $code = 200): void
    {
        http_response_code($code);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    }

    /** JSON for <script type="application/json"> (safe inside HTML). */
    public static function pageData(array $data): string
    {
        return json_encode($data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    }

    /** Own icons (drawn for this site, 24x24). */
    public static function icon(string $name, string $class = 'ico'): string
    {
        $p = match ($name) {
            'play' => '<path d="M9 5.8v12.4a.8.8 0 0 0 1.2.7l9.6-6.2a.8.8 0 0 0 0-1.4L10.2 5.1A.8.8 0 0 0 9 5.8z" fill="currentColor"/>',
            // case with a karambit cut out (the game's kill feed icon knife_karambit.svg)
            'inventory' => '<path fill="currentColor" fill-rule="evenodd" d="M9 4.5h6A1.5 1.5 0 0 1 16.5 6v1.5H20A1.5 1.5 0 0 1 21.5 9v9.5A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5V9A1.5 1.5 0 0 1 4 7.5h3.5V6A1.5 1.5 0 0 1 9 4.5zm0 3h6V6H9zM5.33 14.65c-.08 .01 -.16 .04 -.26 .11c-.09 .06 -.19 .13 -.28 .23c-.08 .08 -.14 .17 -.18 .25c-.02 .06 -.05 .18 -.08 .34c-.02 .13 -.02 .25 0 .35c.01 .06 .05 .16 .11 .3c.05 .12 .14 .24 .29 .34c.15 .11 .31 .18 .47 .22c.16 .03 .32 .01 .48 -.04c.15 -.06 .28 -.14 .39 -.25c.12 -.12 .2 -.23 .25 -.35c.04 -.12 .06 -.27 .06 -.46c0 -.18 -.05 -.35 -.15 -.51c-.09 -.15 -.21 -.29 -.38 -.4c-.12 -.08 -.25 -.13 -.4 -.14C5.59 14.63 5.48 14.63 5.33 14.65zM20.07 15.35c.13 .32 .2 .58 .23 .79c-.15 -.24 -.37 -.51 -.66 -.8c-.58 -.58 -1.22 -1 -1.91 -1.27c-.63 -.24 -1.14 -.39 -1.54 -.46c-.16 -.02 -.32 -.04 -.49 -.04c-.08 0 -.23 0 -.45 0c-.53 .01 -1.07 .09 -1.61 .24c-.17 .05 -.34 .1 -.49 .15l-.18 .07l.02 .06c.01 .04 -0 .07 -.03 .1c-.04 .02 -.12 .06 -.25 .12c-.13 .05 -.22 .08 -.25 .08c-.04 -.01 -.06 -.03 -.09 -.09c-.01 -.01 -.03 -.06 -.06 -.15c-.05 -.14 -.13 -.29 -.26 -.44c-.2 -.25 -.43 -.38 -.68 -.41c-.35 -.05 -.66 .07 -.92 .34c-.08 .08 -.15 .18 -.22 .28l-.07 .14c-.08 -.05 -.18 -.08 -.31 -.1c-.26 -.04 -.51 -.01 -.75 .11c-.2 .09 -.38 .24 -.53 .45c-.05 .06 -.1 .13 -.13 .19l-.04 .08c-.09 -.01 -.2 -.02 -.32 -.03c-.23 -.01 -.41 .03 -.53 .1c-.12 .07 -.22 .18 -.32 .34c-.03 .05 -.06 .1 -.1 .17c-.02 .05 -.04 .09 -.04 .11c-.02 .04 -.04 .05 -.06 .04l-.03 -.02v.14c0 .11 -.01 .21 -.03 .3c-.02 .11 -.09 .25 -.2 .43c-.11 .17 -.19 .29 -.25 .35c-.09 .09 -.22 .18 -.38 .25c-.22 .11 -.43 .15 -.64 .15c-.19 -.01 -.46 -.1 -.79 -.27c-.1 -.06 -.2 -.12 -.31 -.18l-.12 -.09l-.54 -.12l-.04 -.09C3.75 16.28 3.81 16.18 3.88 16.07c.13 -.22 .21 -.41 .24 -.56c.04 -.15 .1 -.34 .17 -.58l.09 -.31l.18 -.1l-.1 -.1c.02 -.07 .04 -.14 .06 -.21c.06 -.13 .1 -.21 .14 -.22c.03 -.01 .07 -.01 .11 0c.04 0 .07 -.01 .1 -.03c.06 -.03 .09 -.06 .09 -.1c-.01 -.03 -.01 -.06 -.01 -.07C4.97 13.76 5 13.74 5.05 13.74c.01 0 .04 .01 .1 .03c.05 .02 .08 .01 .09 -.01c.01 -.01 .03 -.06 .04 -.13c.02 -.06 .04 -.11 .07 -.12c.05 -.04 .1 -.04 .17 0c.03 .02 .05 .04 .07 .04c.02 .01 .05 0 .07 -.02c.04 -.03 .05 -.07 .05 -.13c-.01 -.05 .02 -.09 .07 -.12c.05 -.03 .1 -.03 .15 -.02c.01 0 .02 .01 .05 .02c.01 .01 .02 .01 .03 .01c.02 -.01 .03 -.04 .03 -.08c-.01 -.05 0 -.08 .02 -.11c.06 -.06 .11 -.08 .17 -.08c.04 0 .06 0 .06 0c.02 0 .05 -.01 .07 -.03c.02 -.02 .04 -.05 .06 -.08c.01 -.01 .02 -.03 .03 -.05c.01 -.01 .05 -.04 .12 -.07c.04 -.02 .07 -.03 .11 -.05l.02 -.06l.41 -.23c.33 -.18 .64 -.33 .94 -.46c.29 -.12 .7 -.25 1.21 -.39c.26 -.07 .49 -.13 .69 -.17l.26 .12l.12 -.04l.12 .01c.1 .01 .2 .02 .3 .03c.32 .01 .59 -.01 .82 -.05c.34 -.08 .63 -.19 .85 -.34c.11 -.08 .19 -.15 .24 -.21l.54 -.07l.1 .12l.01 .1l1.24 .1c.45 .06 .82 .14 1.11 .22c.33 .1 .69 .23 1.07 .4c.35 .16 .63 .31 .83 .46c.22 .15 .45 .32 .68 .52c.27 .23 .49 .46 .67 .67C19.43 14.07 19.82 14.7 20.07 15.35z"/>',
            'watch' => '<path fill="currentColor" fill-rule="evenodd" d="M7.6 2.6l4.4 4 4.4-4 1 1.1L13.9 7H20a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 20 20h-1v1.2h-2V20H7v1.2H5V20H4a1.5 1.5 0 0 1-1.5-1.5v-10A1.5 1.5 0 0 1 4 7h6.1L6.6 3.7zM4.5 9v9h11.7V9zm13.7 1.2a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm0 3.4a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"/>',
            'stats' => '<circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path fill="currentColor" d="M7.2 13.2h2.2v4.3H7.2zm3.7-3.6h2.2v7.9h-2.2zm3.7-2.6h2.2v10.5h-2.2z"/>',
            'crosshair' => '<circle cx="12" cy="12" r="6.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 1.8v6M12 16.2v6M1.8 12h6M16.2 12h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="12" r="1.7" fill="#e8b74a"/>',
            'market' => '<path fill="currentColor" d="M2.5 3.5h2.6c.5 0 .9.3 1 .8l.4 1.7h14.1c.7 0 1.1.6 1 1.2l-1.5 6.4c-.1.5-.5.8-1 .8H8.3l.4 1.6h10.6v1.8H7.9c-.5 0-.9-.3-1-.8L4.3 5.3H2.5z"/><circle cx="9.3" cy="20" r="1.5" fill="currentColor"/><circle cx="17.3" cy="20" r="1.5" fill="currentColor"/>',
            // CS2 STORE: a shopping bag
            'store' => '<path fill="currentColor" d="M5.4 8h13.2a1 1 0 0 1 1 .92l.95 11A1.5 1.5 0 0 1 19.05 21.5H4.95a1.5 1.5 0 0 1-1.5-1.58l.95-11A1 1 0 0 1 5.4 8z"/><path d="M8.6 10.5V7a3.4 3.4 0 0 1 6.8 0v3.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
            'user' => '<circle cx="12" cy="7.8" r="4.1" fill="currentColor"/><path fill="currentColor" d="M3.5 20.5c.4-4.6 4-7.2 8.5-7.2s8.1 2.6 8.5 7.2z"/>',
            'search' => '<circle cx="10.5" cy="10.5" r="6.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.2 15.2l5.3 5.3" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
            'chev' => '<path d="M6 9.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
            'back' => '<path d="M20 12H5m6-6.5L4.5 12l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
            'ext' => '<path d="M13.5 4.5h6v6m0-6l-8 8M10 5.5H5.5a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
            'power' => '<path d="M12 3.5v8M6.6 6.7a7.6 7.6 0 1 0 10.8 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
            'login' => '<path d="M10.5 16.5l4.5-4.5-4.5-4.5M15 12H3.5M13.5 4h5a1.5 1.5 0 0 1 1.5 1.5v13a1.5 1.5 0 0 1-1.5 1.5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
            'news' => '<path fill="currentColor" fill-rule="evenodd" d="M4 4h16a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 20 17H9.5L5 20.5V17H4a1.5 1.5 0 0 1-1.5-1.5v-10A1.5 1.5 0 0 1 4 4zm2.5 3.5v1.8h11V7.5zm0 3.6v1.8h7.5v-1.8z"/>',
            'server' => '<path fill="currentColor" fill-rule="evenodd" d="M4.5 3.5h15A1.5 1.5 0 0 1 21 5v4a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 9V5a1.5 1.5 0 0 1 1.5-1.5zm0 10h15A1.5 1.5 0 0 1 21 15v4a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19v-4a1.5 1.5 0 0 1 1.5-1.5zM6 6.2v1.6h1.6V6.2zm0 10v1.6h1.6v-1.6zm4 -10v1.6h6.5V6.2zm0 10v1.6h6.5v-1.6z"/>',
            'players' => '<circle cx="9" cy="8" r="3.4" fill="currentColor"/><path fill="currentColor" d="M2.5 19.5c.3-3.8 3-6 6.5-6s6.2 2.2 6.5 6z"/><circle cx="16.6" cy="8.6" r="2.7" fill="currentColor" opacity=".75"/><path fill="currentColor" opacity=".75" d="M16.4 13.2c2.9 0 5 1.8 5.2 5H17c-.2-2-1-3.6-2.3-4.7.5-.2 1.1-.3 1.7-.3z"/>',
            'lock' => '<path fill="currentColor" fill-rule="evenodd" d="M8 10V7.5a4 4 0 0 1 8 0V10h1a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 17 21H7a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 7 10zm2 0h4V7.5a2 2 0 0 0-4 0zm2 3.3a1.6 1.6 0 0 0-.8 3V18h1.6v-1.7a1.6 1.6 0 0 0-.8-3z"/>',
            'tradeup' => '<path d="M7 20V6m0 0L3.5 9.5M7 6l3.5 3.5M17 4v14m0 0l-3.5-3.5M17 18l3.5-3.5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
            'loadout' => '<circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 3.4v17.2M3.4 12h17.2M5.9 5.9l12.2 12.2M18.1 5.9L5.9 18.1" stroke="currentColor" stroke-width="1.2" opacity=".55"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/>',
            'case' => '<path fill="currentColor" fill-rule="evenodd" d="M9 3.5h6A1.5 1.5 0 0 1 16.5 5v1.5h3A1.5 1.5 0 0 1 21 8v10.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5V8a1.5 1.5 0 0 1 1.5-1.5h3V5A1.5 1.5 0 0 1 9 3.5zm0 3h6V5.3H9zM4.8 11.2v1.6h14.4v-1.6zm6 -0.8v3.2h2.4v-3.2z"/>',
            'clock' => '<circle cx="12" cy="12" r="8.8" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 6.8V12l3.6 2.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
            'discord' => '<path fill="currentColor" d="M19.3 5.4A17 17 0 0 0 15.1 4l-.5 1a15.6 15.6 0 0 0-5.2 0l-.5-1a17 17 0 0 0-4.2 1.4C2 9.4 1.3 13.3 1.6 17.1a17 17 0 0 0 5.2 2.6l1.1-1.8a11 11 0 0 1-1.7-.8l.4-.3a12.2 12.2 0 0 0 10.8 0l.4.3c-.5.3-1.1.6-1.7.8l1.1 1.8a17 17 0 0 0 5.2-2.6c.4-4.4-.7-8.3-3.1-11.7zM8.7 14.8c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.8 2.1-1.9 2.1zm6.6 0c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.8 2.1-1.9 2.1z"/>',
            'tos' => '<path fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M12 3l7.5 3v5.6c0 4.6-3.2 8.2-7.5 9.4-4.3-1.2-7.5-4.8-7.5-9.4V6z"/><path d="M8.8 9.6h6.4M8.8 12.4h6.4M8.8 15.2h4" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>',   /* red Terms of Service shield */
            'admin' => '<path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M12 3l7.5 3v5.6c0 4.6-3.2 8.2-7.5 9.4-4.3-1.2-7.5-4.8-7.5-9.4V6z"/><path d="M8.6 12.2l2.4 2.4 4.6-4.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
            'help' => '<circle cx="12" cy="12" r="8.8" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M9.4 9.4a2.7 2.7 0 1 1 3.6 2.5c-.6.3-1 .8-1 1.5v.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="17" r="1.2" fill="currentColor"/>',
            'trade' => '<path d="M4 8h13.5m0 0L14 4.5M17.5 8L14 11.5M20 16H6.5m0 0L10 12.5M6.5 16l3.5 3.5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
            'gift' => '<path fill="currentColor" fill-rule="evenodd" d="M8.6 3.3c1.4 0 2.6.9 3.4 2.3.8-1.4 2-2.3 3.4-2.3a2.6 2.6 0 0 1 2.3 3.9H20a1.5 1.5 0 0 1 1.5 1.5v2.2a1 1 0 0 1-1 1H20v7.3a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.2v-7.3h-.5a1 1 0 0 1-1-1V8.7A1.5 1.5 0 0 1 4 7.2h2.3a2.6 2.6 0 0 1 2.3-3.9zm0 1.8a.8.8 0 0 0 0 1.6l2.1.4c-.5-1.2-1.3-2-2.1-2zm6.8 0c-.8 0-1.6.8-2.1 2l2.1-.4a.8.8 0 0 0 0-1.6zM6 11.9v7h5.1v-7zm6.9 0v7H18v-7zM4.3 9v1.1h6.8V9zm8.6 0v1.1h6.8V9z"/>',
            'ban' => '<g transform="rotate(-45 12 12)"><rect x="5.5" y="1.6" width="13" height="5.6" rx="1.2" fill="currentColor"/><rect x="10.8" y="7" width="2.4" height="11" rx="1.1" fill="currentColor"/></g><rect x="12.5" y="19.2" width="9" height="2.6" rx=".7" fill="currentColor"/>',
            default => '',
        };
        return '<svg class="' . self::e($class) . '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' . $p . '</svg>';
    }

    /** Own team emblems: T = bomb, CT = shield with star. */
    public static function team(string $team, string $class = 'team-emblem'): string
    {
        if ($team === 't') {
            $p = '<circle cx="32" cy="32" r="30" fill="url(#tg)"/><circle cx="32" cy="32" r="26.5" fill="#1c1a17" stroke="#d9b45c" stroke-width="1.5"/>'
                . '<circle cx="29" cy="36.5" r="12" fill="#d9b45c"/><rect x="30.5" y="20.5" width="7" height="6" rx="1.2" transform="rotate(35 34 23.5)" fill="#d9b45c"/>'
                . '<path d="M37 20c2.2-4.4 6-5 8.6-2.6" fill="none" stroke="#d9b45c" stroke-width="2" stroke-linecap="round"/>'
                . '<path d="M47.5 14.5l1.6-3.2M49.5 18.2l3.4-.8M45.4 13.1l-.6-3.4" stroke="#f3d68f" stroke-width="1.8" stroke-linecap="round"/>'
                . '<path d="M22.5 34.5a7.5 7.5 0 0 1 6-6" fill="none" stroke="#1c1a17" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>'
                . '<defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9c97a"/><stop offset="1" stop-color="#8f6a26"/></linearGradient></defs>';
        } else {
            $p = '<circle cx="32" cy="32" r="30" fill="url(#cg)"/><circle cx="32" cy="32" r="26.5" fill="#141a22" stroke="#8fb3e3" stroke-width="1.5"/>'
                . '<path d="M32 13.5l15 5.2v10.6c0 10.2-6.4 17.6-15 21.2-8.6-3.6-15-11-15-21.2V18.7z" fill="#8fb3e3"/>'
                . '<path d="M32 17.6l11.3 3.9v7.9c0 8-4.8 13.9-11.3 16.8-6.5-2.9-11.3-8.8-11.3-16.8v-7.9z" fill="#141a22"/>'
                . '<path d="M32 22.6l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" fill="#8fb3e3"/>'
                . '<defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b3cdef"/><stop offset="1" stop-color="#3f5f8c"/></linearGradient></defs>';
        }
        return '<svg class="' . self::e($class) . ' team-' . $team . '" viewBox="0 0 64 64" aria-hidden="true">' . $p . '</svg>';
    }
}
