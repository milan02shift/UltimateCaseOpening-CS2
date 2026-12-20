<?php
declare(strict_types=1);

/**
 * uc_players.balance (USD, DECIMAL(14,2) = exact cents): ALWAYS relative writes (the game adds kill money at any
 * moment), a spend needs the money (no debt from spending), negative balance = debt shown as $0, every change logged in
 * uc_log with the balance after it. THE MOST A PLAYER CAN HAVE = max() (config balance_max, $16,000,000; the loader's
 * MaxBalance is the same): money over it is gone. A balance that is over it already never goes down because of it.
 */
final class Money
{
    /** the most money one player can have */
    public static function max(): float
    {
        return round((float)Cfg::get('balance_max', 16000000.0), 2);
    }

    /** SQL: the balance after + ? (arguments: [amount, max()], both as "%.2F") */
    private const ADD = 'LEAST(balance + CAST(? AS DECIMAL(14,2)), GREATEST(balance, CAST(? AS DECIMAL(14,2))))';

    public static function balance(int $acc): ?float
    {
        $r = Db::one('SELECT balance FROM uc_players WHERE account_id = ?', [$acc]);
        return $r === null ? null : (float)$r['balance'];
    }

    /** take $amt; Refuse('money') when he does not have it. Returns the balance after. */
    public static function charge(PDO $pdo, int $acc, float $amt, string $reason): float
    {
        $amt = round($amt, 2);
        if ($amt <= 0) {
            return self::now($pdo, $acc);
        }
        $a = sprintf('%.2F', $amt);
        $n = Db::q($pdo, 'UPDATE uc_players SET balance = balance - CAST(? AS DECIMAL(14,2)) WHERE account_id = ? AND balance >= CAST(? AS DECIMAL(14,2))',
            [$a, $acc, $a])->rowCount();
        if ($n !== 1) {
            $have = self::now($pdo, $acc);
            Dbg::log('dec', 'charge', ['u' => $acc, 'why' => 'money', 'amt' => $a, 'have' => round($have, 2)]);
            throw new Refuse('money', ['need' => round($amt, 2), 'have' => round(max(0, $have), 2)]);
        }
        $bal = self::now($pdo, $acc);
        self::log($pdo, $acc, -$amt, $bal, $reason);
        return $bal;
    }

    /** give $amt (seller payout, refunds); a player without a row gets one with the start balance first. uc_log: the
     *  amount he was given + the balance after it (the balance = max() there = the rest of it is gone) */
    public static function credit(PDO $pdo, int $acc, float $amt, string $reason): float
    {
        $amt = round($amt, 2);
        if ($amt <= 0 || $acc <= 0) {
            return self::now($pdo, $acc);
        }
        $add = [sprintf('%.2F', $amt), sprintf('%.2F', self::max()), $acc];
        $n = Db::q($pdo, 'UPDATE uc_players SET balance = ' . self::ADD . ' WHERE account_id = ?', $add)->rowCount();
        if ($n !== 1) {
            $now = time();
            Db::q($pdo, 'INSERT IGNORE INTO uc_players (account_id, name, balance, created, last_seen) VALUES (?, ?, ?, ?, ?)',
                [$acc, '', sprintf('%.2F', (float)Cfg::get('start_balance', 500000.0)), $now, $now]);
            Db::q($pdo, 'UPDATE uc_players SET balance = ' . self::ADD . ' WHERE account_id = ?', $add);
        }
        $bal = self::now($pdo, $acc);
        self::log($pdo, $acc, $amt, $bal, $reason);
        if ($bal >= self::max()) {
            Dbg::log('dec', 'credit', ['u' => $acc, 'why' => 'full', 'amt' => sprintf('%.2F', $amt), 'for' => preg_replace('/ .*/', '', $reason)]);
        }
        return $bal;
    }

    /** debt allowed (market reversal only) */
    public static function take(PDO $pdo, int $acc, float $amt, string $reason): float
    {
        Db::q($pdo, 'UPDATE uc_players SET balance = balance - CAST(? AS DECIMAL(14,2)) WHERE account_id = ?', [sprintf('%.2F', round($amt, 2)), $acc]);
        $bal = self::now($pdo, $acc);
        self::log($pdo, $acc, -$amt, $bal, $reason);
        return $bal;
    }

    /**
     * Admin panel: the player's balance BECOMES $to (not added; 0 = 0). The row is locked first (FOR UPDATE), so a kill
     * reward the game adds (relative) waits for the lock and lands on top of $to, never lost. A player the game never
     * saw gets his row here. uc_log gets the difference. Returns [before, after].
     */
    public static function setTo(PDO $pdo, int $acc, float $to, string $reason): array
    {
        $r = Db::q($pdo, 'SELECT balance FROM uc_players WHERE account_id = ? FOR UPDATE', [$acc])->fetch();
        if (!$r) {
            $now = time();
            Db::q($pdo, 'INSERT IGNORE INTO uc_players (account_id, name, balance, created, last_seen) VALUES (?, ?, 0, ?, ?)',
                [$acc, '', $now, $now]);
            $r = Db::q($pdo, 'SELECT balance FROM uc_players WHERE account_id = ? FOR UPDATE', [$acc])->fetch();
        }
        $old = (float)($r['balance'] ?? 0);
        $to = min(round($to, 2), self::max());
        $diff = $to - $old;
        Db::q($pdo, 'UPDATE uc_players SET balance = ? WHERE account_id = ?', [sprintf('%.2F', $to), $acc]);
        $bal = self::now($pdo, $acc);
        self::log($pdo, $acc, $diff, $bal, $reason);
        return [$old, $bal];
    }

    private static function now(PDO $pdo, int $acc): float
    {
        $r = Db::q($pdo, 'SELECT balance FROM uc_players WHERE account_id = ?', [$acc])->fetch();
        return $r ? (float)$r['balance'] : 0.0;
    }

    private static function log(PDO $pdo, int $acc, float $amt, float $bal, string $reason): void
    {
        if (!Cfg::get('log_transactions', true)) {
            return;
        }
        Db::q($pdo, 'INSERT INTO uc_log (account_id, amount, balance, reason, stamp) VALUES (?, ?, ?, ?, ?)',
            [$acc, sprintf('%.2F', round($amt, 2)), sprintf('%.2F', round($bal, 2)), substr($reason, 0, 32), time()]);
    }

    /** money somebody typed -> cents, null = not money: "12", "12.5", "12,50", "$1,234.56", "1,234" (a comma before exactly
     *  3 digits = thousands). The only reader of typed money: market price, coupon, set money, Steam group pay, Discord. */
    public static function parse(string $v): ?int
    {
        $v = str_replace([' ', '$'], '', trim($v));
        if (preg_match('/^\d{1,3}(,\d{3})+(\.\d{0,2})?$/', $v)) {
            $v = str_replace(',', '', $v);
        }
        if (!preg_match('/^(\d{1,9})(?:[.,](\d{0,2}))?$/', $v, $m)) {
            return null;
        }
        return (int)$m[1] * 100 + (int)str_pad($m[2] ?? '', 2, '0');
    }

    /** "$1,234.56"; a debt is shown as $0.00 */
    public static function show(float $v): string
    {
        return '$' . number_format(max(0.0, round($v, 2)), 2, '.', ',');
    }
}
