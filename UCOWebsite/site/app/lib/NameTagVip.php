<?php
declare(strict_types=1);

/**
 * Promo bonus by name tag / clan tag (the game loader's Name tag VIP module) - its settings live HERE, in the Admin
 * panel. Author mln&Clody.
 *  - no on / off switch and NEVER admin flags: a text set = that option works, both empty = nobody has [S] / [R];
 *    'ntv_on' is still written (= a text is set), only for game loaders older than 0.2.22
 *  - ucw_meta 'ntv_name' (text in the Steam name = [S]; several with commas), 'ntv_tag' (the Steam
 *    group's clan tag text = [R], shown in the game's lines and on the Bonuses page)
 *  - the group of [R] = the Admin panel's Steam group (its member list ucw_group); SteamGroup::syncTable writes its
 *    32-bit id into ucw_meta 'group_id32', the loader compares it with the clan tag a player wears
 *  - an empty text = that option off; the game loader reads these rows every 30 s (every game server the same)
 */
final class NameTagVip
{
    public const NAME_MAX = 64;
    public const TAG_MAX = 32;

    /** ['on' => bool, 'name' => text in the Steam name, 'tag' => clan tag text, 'gid' => 32-bit id of the Steam group (0 = not read yet)] */
    public static function settings(): array
    {
        $s = ['on' => false, 'name' => '', 'tag' => '', 'gid' => 0];
        try {
            foreach (Db::all("SELECT k, v FROM ucw_meta WHERE k IN ('ntv_on', 'ntv_name', 'ntv_tag', 'group_id32')") as $r) {
                $v = (string)$r['v'];
                match ((string)$r['k']) {
                    'ntv_name' => $s['name'] = self::clean($v, self::NAME_MAX, true),
                    'ntv_tag' => $s['tag'] = self::clean($v, self::TAG_MAX, false),
                    default => $s['gid'] = ctype_digit($v) && (int)$v <= 4294967295 ? (int)$v : 0,
                };
            }
        } catch (Throwable) {
            // no database = off
        }
        $s['on'] = $s['name'] !== '' || $s['tag'] !== '';   // no switch: a text set = on
        return $s;
    }

    /** the first text of the name list (what the pages and the game lines show) */
    public static function firstName(string $names): string
    {
        foreach (explode(',', $names) as $n) {
            if (trim($n) !== '') {
                return trim($n);
            }
        }
        return '';
    }

    /** printable text only (the game prints it in chat: no control / colour characters), one space between words */
    public static function clean(string $s, int $max, bool $list): string
    {
        $s = preg_replace('/[\x00-\x1F\x7F\x{200B}-\x{200F}\x{2028}-\x{202E}\x{2060}-\x{206F}\x{FEFF}]/u', ' ', $s) ?? '';
        $s = trim(preg_replace('/\s+/u', ' ', $s) ?? '');
        if ($list) {   // "a.com, b.com" -> "a.com, b.com" (no empty parts)
            $s = implode(', ', array_values(array_filter(array_map('trim', explode(',', $s)), static fn(string $x): bool => $x !== '')));
        } else {   // one clan tag: no commas
            $s = str_replace(',', ' ', $s);
        }
        return mb_substr($s, 0, $max);
    }

    /** Admin panel Save: the two texts (no on / off). Returns the settings after. */
    public static function save(int $admin, string $name, string $tag): array
    {
        if (!Admin::can($admin, 'owner')) {
            throw new Refuse('admin');
        }
        if (mb_strlen(trim($name)) > self::NAME_MAX * 2 || mb_strlen(trim($tag)) > self::TAG_MAX) {
            throw new Refuse('ntv_long', ['name' => self::NAME_MAX, 'tag' => self::TAG_MAX]);
        }
        $name = self::clean($name, self::NAME_MAX, true);
        $tag = self::clean($tag, self::TAG_MAX, false);
        $on = $name !== '' || $tag !== '';
        $old = self::settings();
        Db::tx(static function (PDO $pdo) use ($on, $name, $tag): void {
            $st = $pdo->prepare('INSERT INTO ucw_meta (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)');
            $st->execute(['ntv_on', $on ? '1' : '0']);
            $st->execute(['ntv_name', $name]);
            $st->execute(['ntv_tag', $tag]);
        });
        Logs::write('admin', 'PROMO BONUS SET | ' . ($on ? 'ON' : 'OFF') . ' | name: ' . ($name === '' ? '-' : $name) . ' | clan tag: '
            . ($tag === '' ? '-' : $tag) . ' | was ' . ($old['on'] ? 'ON' : 'OFF') . ' ' . ($old['name'] === '' ? '-' : $old['name'])
            . ' / ' . ($old['tag'] === '' ? '-' : $old['tag']) . ' | by ' . Sync::nameOf(Db::pdo(), $admin) . ' [' . $admin . ']');
        Dbg::log('fx', 'ntv_set', ['u' => $admin, 'on' => (int)$on, 'name' => $name, 'tag' => $tag]);
        return self::settings();
    }
}
