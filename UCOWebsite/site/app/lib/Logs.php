<?php
declare(strict_types=1);

/**
 * Text logs for humans, like the loader's logs/ultimate_cases/*.log on the game server (opening, inventory, market,
 * trade, gifts): var/logs/uco/<kind>_<YYYYMM>.log, one line per action. Never stops an action when it can't write.
 */
final class Logs
{
    public static function write(string $kind, string $line): void
    {
        $dir = VAR_DIR . '/logs/uco';
        if (!is_dir($dir)) {
            @mkdir($dir, 0770, true);
        }
        $file = $dir . '/' . $kind . '_' . date('Ym') . '.log';
        $line = date('Y-m-d H:i:s') . ' | ' . preg_replace('/[\x00-\x1f\x7f]/', ' ', $line) . "\n";
        // inside a transaction: written when it is committed (undone = no line, run again = one line)
        Db::afterCommit(static fn() => @file_put_contents($file, $line, FILE_APPEND | LOCK_EX));
    }

    /** "nick [acc]" for a line; somebody who is not on the server = his last known name */
    public static function who(int $acc): string
    {
        static $names = [];
        if (!isset($names[$acc])) {
            try {
                $n = Sync::nameOf(Db::pdo(), $acc);
            } catch (PDOException $e) {
                $n = '';
            }
            $names[$acc] = $n === '' || $n === '#' . $acc ? 'player' : $n;
        }
        return $names[$acc] . ' [' . $acc . ']';
    }

    /** "StatTrak AK-47 | Redline (Field-Tested) $25.71" / "Souvenir AWP | ..." */
    public static function item(array $row): string
    {
        $it = Items::get((int)$row['type'], (string)$row['item_key']);
        $n = Items::prefix($row, false) . ($it['name'] ?? $row['item_key']);
        if ($it !== null && Items::hasWear($it)) {
            $n .= ' (' . Items::WEAR_NAMES[Items::wearGrade((float)$row['wear'])] . ' ' . round((float)$row['wear'], 6) . ')';
        }
        return $n . ' $' . number_format(round(Items::rowPrice($row, $it), 2), 2, '.', '');
    }
}
