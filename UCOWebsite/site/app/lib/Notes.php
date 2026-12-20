<?php
declare(strict_types=1);

/**
 * Notes on the site. No table of its own: the ucw_announce rows that are about ONE player (also printed in game
 * by the loader) - sold (market sale, account_id = seller), tradeinv, tradedone, gift. Every open page of a signed-in
 * player keeps the push socket (Push "note") and asks for the rows above the id it had at page start.
 */
final class Notes
{
    private const KINDS = ['sold', 'tradeinv', 'tradedone', 'gift'];

    /** the newest announce id = where a new page starts (older notes are not shown again) */
    public static function last(): int
    {
        return (int)(Db::one('SELECT COALESCE(MAX(id), 0) AS m FROM ucw_announce')['m'] ?? 0);
    }

    /** ['last' => newest id seen, 'notes' => [['id', 'kind', 'text' (html), 'url'] ...]] */
    public static function after(int $acc, int $after): array
    {
        $ph = implode(',', array_fill(0, count(self::KINDS), '?'));
        $rows = Db::all('SELECT id, stamp, kind, player, type, item_key, wear, stattrak, souvenir, value, source, uid FROM ucw_announce
            WHERE id > ? AND account_id = ? AND kind IN (' . $ph . ') AND stamp <= ? ORDER BY id LIMIT 10',
            array_merge([$after, $acc], self::KINDS, [time()]));
        $out = [];
        $last = $after;
        foreach ($rows as $r) {
            $last = max($last, (int)$r['id']);
            if ((int)$r['stamp'] < time() - 600) {
                continue;   // a page that slept for long: old news is not news
            }
            $who = View::e((string)$r['player']);
            $item = '';
            if ((string)$r['item_key'] !== '') {
                $it = Items::get((int)$r['type'], (string)$r['item_key']);
                $item = View::e(Items::prefix($r) . (string)($it['name'] ?? t('an item')));
            }
            [$text, $url] = match ((string)$r['kind']) {
                'sold' => [(string)$r['source'] !== ''
                    ? th('<b>Sold on the market:</b> {_item} for <b>{money}</b> (bought by {who})', ['_item' => $item, 'money' => Money::show((float)$r['value']), 'who' => (string)$r['source']])
                    : th('<b>Sold on the market:</b> {_item} for <b>{money}</b>', ['_item' => $item, 'money' => Money::show((float)$r['value'])]), '/market#mine'],
                'tradeinv' => [th('<b>{_who}</b> sent you a trade offer - answer <b>!yes</b> / <b>!no</b> in the game.', ['_who' => $who]), '/trade'],
                'tradedone' => [th('<b>Trade with {_who} done</b> - you got {what}.', ['_who' => $who, 'what' => (string)$r['source']]), '/inventory'],
                'gift' => [th('<b>{who}</b> sent you a gift: {_item}.', ['who' => (string)$r['source'], '_item' => $item]), '/inventory'],
                default => ['', ''],
            };
            if ($text !== '') {
                $out[] = ['id' => (int)$r['id'], 'kind' => (string)$r['kind'], 'text' => $text, 'url' => $url];
            }
        }
        return ['last' => $last, 'notes' => $out];
    }
}
