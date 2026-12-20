<?php
declare(strict_types=1);

/**
 * Database (PDO, MariaDB/MySQL only):
 *  - the site works on the uc_* / ucs_equip tables it shares with the game loader (the same money and items in the game
 *    and on the site); its own tables are ucw_*
 *  - tables are made / upgraded ONLY by deploy/install.sh as root (ensureSchemaAsRoot): CREATE TABLE IF NOT EXISTS,
 *    ADD COLUMN / INDEX only after a check, never DROP / TRUNCATE. The site user itself has only
 *    SELECT/INSERT/UPDATE/DELETE on exactly those tables.
 *  - InnoDB + utf8mb4, prepared statements only (no player text ever goes into SQL)
 *  - player key = Steam account id; every row write carries the item's owner in WHERE
 *  - multi-statement writes = one transaction (run again after a deadlock / a changed row); money only relative
 */
final class Db
{
    /** ucw_meta 'schema' - raise when a table / column / index is added below */
    public const SCHEMA = 26;
    /** every money column: DECIMAL(14,2), never DOUBLE */
    private const MONEY = [
        'uc_players' => ['balance'],
        'uc_log' => ['amount', 'balance'],
        'uc_market' => ['price'],
        'uc_pending' => ['amount'],
        'ucw_announce' => ['value'],
        'ucw_coupon' => ['amount', 'amount_max', 'given'],
        'ucw_coupon_use' => ['amount'],
        'ucw_dc_bonus' => ['amount'],
        'ucw_dc_ref_match' => ['amount'],
        'ucw_gift' => ['price'],
        'ucw_ref_match' => ['amount'],
        'ucw_terminal' => ['price', 'lim'],
    ];
    private static ?PDO $pdo = null;
    private static bool $checked = false;

    public static function pdo(): PDO
    {
        if (self::$pdo !== null) {
            return self::$pdo;
        }
        $c = (array)Cfg::get('db', []);
        $a = Dbg::asyncBegin('db_connect', []);
        try {
            self::$pdo = self::connect((string)($c['host'] ?? '127.0.0.1'), (int)($c['port'] ?? 3306),
                (string)($c['name'] ?? 'uco'), (string)($c['user'] ?? ''), (string)($c['pass'] ?? ''));
            Dbg::asyncEnd($a, true);
        } catch (Throwable $e) {
            Dbg::asyncEnd($a, false, ['err' => Dbg::q($e->getMessage())]);
            throw $e;
        }
        self::checkSchema();
        return self::$pdo;
    }

    private static function connect(string $host, int $port, string $name, string $user, string $pass, string $socket = ''): PDO
    {
        $dsn = $socket !== ''
            ? sprintf('mysql:unix_socket=%s;dbname=%s;charset=utf8mb4', $socket, $name)
            : sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $host, $port, $name);
        $pdo = new PDO($dsn, $user, $pass, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
            PDO::ATTR_TIMEOUT => 5,
            // rowCount() of an UPDATE = rows MATCHED (a write that changes nothing still says "the row is there")
            // PHP 8.5 calls PDO::MYSQL_ATTR_FOUND_ROWS deprecated - Pdo\Mysql (PHP 8.4+) when it is there
            (class_exists('Pdo\\Mysql') ? constant('Pdo\\Mysql::ATTR_FOUND_ROWS') : constant('PDO::MYSQL_ATTR_FOUND_ROWS')) => true,
        ]);
        $pdo->exec("SET NAMES utf8mb4");
        // a writer waits at most 5 s for a row lock, then the request fails cleanly (rolled back, "try again")
        $pdo->exec("SET SESSION innodb_lock_wait_timeout = 5");
        return $pdo;
    }

    /** a long running process (bin/discord_bot.php) after a database error: the next call connects again */
    public static function reset(): void
    {
        self::$pdo = null;
    }

    /** the server undid the WHOLE transaction because of somebody else's: run it again, that is the documented answer.
     *  1213 = deadlock; 1020 = "Record has changed since last read" (MariaDB 11.6+ innodb_snapshot_isolation: a plain SELECT
     *  in the transaction, then a write to a row that e.g. the game changed in between). Not 1205 (a row locked longer than
     *  our 5 s): a second wait would only keep the page busy longer - it fails cleanly ("try again"). */
    private const AGAIN = [1213, 1020];
    private const TX_TRIES = 8;
    /** what to do after the commit (log file lines ...): dropped when the transaction is undone, so a retried or a failed
     *  action never leaves a line about something that did not happen. null = no transaction now */
    private static ?array $after = null;

    /** Run $fn inside one transaction; rolls back on any error and re-throws - after a deadlock / a changed row (AGAIN) the
     *  whole $fn runs again from the start, so everything it does outside the database goes through afterCommit(). */
    public static function tx(callable $fn): mixed
    {
        $pdo = self::pdo();
        for ($try = 1; ; $try++) {
            $pdo->beginTransaction();
            self::$after = [];
            try {
                $r = $fn($pdo);
                $pdo->commit();
                $after = self::$after ?? [];
                self::$after = null;
                foreach ($after as $do) {
                    $do();
                }
                return $r;
            } catch (Throwable $e) {
                self::$after = null;
                if ($pdo->inTransaction()) {
                    $pdo->rollBack();
                }
                $code = $e instanceof PDOException ? (int)($e->errorInfo[1] ?? 0) : 0;
                if (!in_array($code, self::AGAIN, true) || $try >= self::TX_TRIES) {
                    throw $e;
                }
                Dbg::log('db', 'tx_again', ['code' => $code, 'try' => $try]);
                usleep(random_int(2000, 8000) * $try);   // not at the same moment as the other one again
            }
        }
    }

    /** $do runs after the running transaction is committed; now when there is none */
    public static function afterCommit(callable $do): void
    {
        if (self::$after === null) {
            $do();
        } else {
            self::$after[] = $do;
        }
    }

    public static function one(string $sql, array $args = []): ?array
    {
        $st = self::pdo()->prepare($sql);
        $st->execute($args);
        $r = $st->fetch();
        return $r === false ? null : $r;
    }

    public static function all(string $sql, array $args = []): array
    {
        $st = self::pdo()->prepare($sql);
        $st->execute($args);
        return $st->fetchAll();
    }

    /** one write by itself (its own transaction): after a deadlock it is sent again too */
    public static function exec(string $sql, array $args = []): int
    {
        $pdo = self::pdo();
        for ($try = 1; ; $try++) {
            try {
                $st = $pdo->prepare($sql);
                $st->execute($args);
                return $st->rowCount();
            } catch (PDOException $e) {
                if (!in_array((int)($e->errorInfo[1] ?? 0), self::AGAIN, true) || $try >= self::TX_TRIES || $pdo->inTransaction() || self::$after !== null) {
                    throw $e;
                }
                usleep(random_int(2000, 8000) * $try);
            }
        }
    }

    /** Same statement inside a transaction callback ($pdo given). */
    public static function q(PDO $pdo, string $sql, array $args = []): PDOStatement
    {
        $st = $pdo->prepare($sql);
        $st->execute($args);
        return $st;
    }

    /** The schema must have been made by install.sh; an old one = log once per request, pages still try. */
    private static function checkSchema(): void
    {
        if (self::$checked) {
            return;
        }
        self::$checked = true;
        try {
            $r = self::$pdo->query("SELECT v FROM ucw_meta WHERE k = 'schema'")->fetch();
            $v = $r ? (int)$r['v'] : 0;
        } catch (PDOException) {
            $v = 0;
        }
        if ($v < self::SCHEMA) {
            Dbg::err('db_schema_old', ['have' => $v, 'need' => self::SCHEMA]);
            error_log('ucoweb: database schema ' . $v . ' < ' . self::SCHEMA . ' - run deploy/install.sh');
        }
    }

    /**
     * install.sh only (CLI as root, UCOW_SCHEMA_ROOT=1): connect through the MariaDB unix socket as root, make /
     * upgrade every table, return the table names the site user gets rights on.
     * @return string[]
     */
    public static function ensureSchemaAsRoot(string $dbName): array
    {
        if (PHP_SAPI !== 'cli' || getenv('UCOW_SCHEMA_ROOT') !== '1') {
            throw new RuntimeException('schema: install.sh only');
        }
        $sock = '';
        foreach (['/run/mysqld/mysqld.sock', '/var/run/mysqld/mysqld.sock', '/tmp/mysql.sock'] as $s) {
            if (file_exists($s)) {
                $sock = $s;
                break;
            }
        }
        self::$pdo = self::connect('', 0, $dbName, 'root', '', $sock);
        self::$checked = true;
        $pdo = self::$pdo;
        $eng = ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4';
        $sql = [];

        /* ---- tables shared with the game loader (an existing database has them already, then they are only checked) ---- */
        $sql['uc_players'] = "CREATE TABLE IF NOT EXISTS uc_players (
            account_id INT UNSIGNED NOT NULL PRIMARY KEY,
            name VARCHAR(64) NOT NULL DEFAULT '',
            balance DECIMAL(14,2) NOT NULL DEFAULT 0,
            created INT UNSIGNED NOT NULL DEFAULT 0,
            last_seen INT UNSIGNED NOT NULL DEFAULT 0
        )$eng";
        $sql['uc_items'] = "CREATE TABLE IF NOT EXISTS uc_items (
            uid INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
            account_id INT UNSIGNED NOT NULL,
            type TINYINT UNSIGNED NOT NULL,
            item_key VARCHAR(32) NOT NULL,
            wear FLOAT NOT NULL DEFAULT 0,
            seed INT NOT NULL DEFAULT 0,
            stattrak INT NOT NULL DEFAULT -1,
            nametag VARCHAR(32) NOT NULL DEFAULT '',
            stickers VARCHAR(192) NOT NULL DEFAULT '',
            slot VARCHAR(16) NOT NULL DEFAULT '',
            locked TINYINT NOT NULL DEFAULT 0,
            tagfixed TINYINT NOT NULL DEFAULT 0,
            souvenir INT NOT NULL DEFAULT 0,
            charm VARCHAR(32) NOT NULL DEFAULT '',
            acquired INT UNSIGNED NOT NULL DEFAULT 0,
            KEY uc_items_owner (account_id),
            KEY uc_items_slot (account_id, slot)
        )$eng";
        $sql['ucs_equip'] = "CREATE TABLE IF NOT EXISTS ucs_equip (
            accountid INT UNSIGNED NOT NULL,
            team TINYINT NOT NULL,
            slot INT NOT NULL,
            uid INT NOT NULL DEFAULT 0,
            def INT NOT NULL DEFAULT 0,
            changed INT NOT NULL DEFAULT 0,
            PRIMARY KEY (accountid, team, slot)
        )$eng";
        $sql['uc_market'] = "CREATE TABLE IF NOT EXISTS uc_market (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
            uid INT UNSIGNED NOT NULL,
            seller_id INT UNSIGNED NOT NULL,
            seller_name VARCHAR(64) NOT NULL DEFAULT '',
            price DECIMAL(14,2) NOT NULL DEFAULT 0,
            listed_at INT UNSIGNED NOT NULL DEFAULT 0,
            UNIQUE KEY uid (uid),
            KEY uc_market_seller (seller_id)
        )$eng";
        $sql['uc_log'] = "CREATE TABLE IF NOT EXISTS uc_log (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
            account_id INT UNSIGNED NOT NULL,
            amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            balance DECIMAL(14,2) NOT NULL DEFAULT 0,
            reason VARCHAR(32) NOT NULL DEFAULT '',
            stamp INT UNSIGNED NOT NULL DEFAULT 0,
            KEY uc_log_owner (account_id)
        )$eng";
        $sql['uc_activity'] = "CREATE TABLE IF NOT EXISTS uc_activity (
            account_id INT UNSIGNED NOT NULL,
            day INT UNSIGNED NOT NULL,
            seconds INT UNSIGNED NOT NULL DEFAULT 0,
            claimed INT UNSIGNED NOT NULL DEFAULT 0,
            owed INT UNSIGNED NOT NULL DEFAULT 0,
            PRIMARY KEY (account_id, day)
        )$eng";
        $sql['uc_pending'] = "CREATE TABLE IF NOT EXISTS uc_pending (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
            account_id INT UNSIGNED NOT NULL,
            amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            reason VARCHAR(32) NOT NULL DEFAULT '',
            stamp INT UNSIGNED NOT NULL DEFAULT 0,
            KEY uc_pending_owner (account_id)
        )$eng";
        // uc_wq_applied (below) = write markers of the game loader's queue, the site reads / writes nothing there
        // server XP of the game loader (schema 8): this year's XP; rank = XP / XpPerRank, rank 40 = this year's
        // Service Medal; a new year starts from 0 (the loader writes xp relative, guarded by year)
        $sql['uc_xp'] = "CREATE TABLE IF NOT EXISTS uc_xp (
            account_id INT UNSIGNED NOT NULL PRIMARY KEY,
            year SMALLINT UNSIGNED NOT NULL DEFAULT 0,
            xp INT UNSIGNED NOT NULL DEFAULT 0,
            changed INT UNSIGNED NOT NULL DEFAULT 0
        )$eng";
        // rank up Care Package (schema 11): the game loader writes one row per server rank up with the 4 offered items
        // (offer = JSON [{"r":"type:key","w":wear,"s":pattern}]); the player picks `picks` of them on the website,
        // which gives them (uc_items) and sets claimed = time (0 = still waiting)
        $sql['uc_care'] = "CREATE TABLE IF NOT EXISTS uc_care (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
            account_id INT UNSIGNED NOT NULL,
            rank_at SMALLINT UNSIGNED NOT NULL DEFAULT 0,
            offer VARCHAR(1024) NOT NULL DEFAULT '',
            picks TINYINT UNSIGNED NOT NULL DEFAULT 2,
            created INT UNSIGNED NOT NULL DEFAULT 0,
            claimed INT UNSIGNED NOT NULL DEFAULT 0,
            KEY uc_care_owner (account_id, claimed)
        )$eng";
        // admin gift on the player's next drop (schema 13): the Admin panel writes the whole item here; the game loader
        // sets ready = time at his next match end (UPDATE only); then it shows in his drop window on the website (its
        // own slot, drawn only when there is a gift) and comes with the Claim (claimed = time, uid = the new uc_items
        // row)
        $sql['uc_care_gift'] = "CREATE TABLE IF NOT EXISTS uc_care_gift (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
            account_id INT UNSIGNED NOT NULL,
            type TINYINT UNSIGNED NOT NULL,
            item_key VARCHAR(32) NOT NULL,
            wear FLOAT NOT NULL DEFAULT 0,
            seed INT NOT NULL DEFAULT 0,
            stattrak INT NOT NULL DEFAULT -1,
            nametag VARCHAR(32) NOT NULL DEFAULT '',
            tagfixed TINYINT NOT NULL DEFAULT 0,
            stickers VARCHAR(192) NOT NULL DEFAULT '',
            charm VARCHAR(32) NOT NULL DEFAULT '',
            admin INT UNSIGNED NOT NULL DEFAULT 0,
            created INT UNSIGNED NOT NULL DEFAULT 0,
            ready INT UNSIGNED NOT NULL DEFAULT 0,
            claimed INT UNSIGNED NOT NULL DEFAULT 0,
            uid INT UNSIGNED NOT NULL DEFAULT 0,
            KEY uc_care_gift_owner (account_id, claimed)
        )$eng";
        // unique map drop in its own slot of the drop window (schema 14): the game loader writes the row at the match
        // end (wear / pattern rolled there), the site gives it with the player's next Claim (claimed = when, uid = the
        // new uc_items row)
        $sql['uc_care_unique'] = "CREATE TABLE IF NOT EXISTS uc_care_unique (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
            account_id INT UNSIGNED NOT NULL,
            type TINYINT UNSIGNED NOT NULL,
            item_key VARCHAR(32) NOT NULL,
            wear FLOAT NOT NULL DEFAULT 0,
            seed INT NOT NULL DEFAULT 0,
            created INT UNSIGNED NOT NULL DEFAULT 0,
            claimed INT UNSIGNED NOT NULL DEFAULT 0,
            uid INT UNSIGNED NOT NULL DEFAULT 0,
            KEY uc_care_unique_owner (account_id, claimed)
        )$eng";
        $sql['uc_wq_applied'] = "CREATE TABLE IF NOT EXISTS uc_wq_applied (
            id VARCHAR(64) NOT NULL PRIMARY KEY,
            ts INT UNSIGNED NOT NULL DEFAULT 0,
            res INT NOT NULL DEFAULT -1,
            KEY uc_wq_applied_ts (ts)
        )$eng";

        /* ---- website tables ---- */
        $sql['ucw_meta'] = "CREATE TABLE IF NOT EXISTS ucw_meta (
            k VARCHAR(32) NOT NULL PRIMARY KEY,
            v VARCHAR(255) NOT NULL DEFAULT ''
        )$eng";
        // Steam group members of the CURRENT group link (schema 6): bin/group_worker.php keeps it equal to Steam's list
        // (empty = no fresh list). The site pays them with every drop window, the loader reads it for the promo bonus
        // by clan tag
        $sql['ucw_group'] = "CREATE TABLE IF NOT EXISTS ucw_group (
            account_id INT UNSIGNED NOT NULL PRIMARY KEY
        )$eng";
        // site sign-in data (Steam profile name + picture); money / items stay in uc_players / uc_items
        $sql['ucw_players'] = "CREATE TABLE IF NOT EXISTS ucw_players (
            account_id INT UNSIGNED NOT NULL PRIMARY KEY,
            name VARCHAR(64) NOT NULL DEFAULT '',
            avatar VARCHAR(255) NOT NULL DEFAULT '',
            created INT UNSIGNED NOT NULL DEFAULT 0,
            last_login INT UNSIGNED NOT NULL DEFAULT 0,
            profile_checked INT UNSIGNED NOT NULL DEFAULT 0
        )$eng";
        // tables shared with the game loader:
        // chat lines for the game: the site writes open / tradeup / gift rows, the loader prints them;
        // the loader writes "drop" rows (end-of-match drops, already shown in game) for the site's own use
        $sql['ucw_announce'] = "CREATE TABLE IF NOT EXISTS ucw_announce (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
            stamp INT UNSIGNED NOT NULL,
            server VARCHAR(32) NOT NULL DEFAULT '',
            account_id INT UNSIGNED NOT NULL,
            kind VARCHAR(16) NOT NULL,
            player VARCHAR(64) NOT NULL DEFAULT '',
            type TINYINT UNSIGNED NOT NULL DEFAULT 0,
            item_key VARCHAR(32) NOT NULL DEFAULT '',
            wear FLOAT NOT NULL DEFAULT 0,
            stattrak INT NOT NULL DEFAULT -1,
            souvenir INT NOT NULL DEFAULT 0,
            value DECIMAL(14,2) NOT NULL DEFAULT 0,
            source VARCHAR(96) NOT NULL DEFAULT '',
            uid INT UNSIGNED NOT NULL DEFAULT 0,
            KEY ucw_announce_stamp (stamp)
        )$eng";
        // who is on a game server right now: written only by the loader (heartbeat 15 s);
        // seen older than Online::SECS = not on the server
        $sql['ucw_online'] = "CREATE TABLE IF NOT EXISTS ucw_online (
            account_id INT UNSIGNED NOT NULL PRIMARY KEY,
            server VARCHAR(32) NOT NULL DEFAULT '',
            name VARCHAR(64) NOT NULL DEFAULT '',
            flags VARCHAR(32) NOT NULL DEFAULT '',
            team TINYINT NOT NULL DEFAULT 0,
            joined INT UNSIGNED NOT NULL DEFAULT 0,
            seen INT UNSIGNED NOT NULL DEFAULT 0,
            userid INT UNSIGNED NOT NULL DEFAULT 0,
            score INT NOT NULL DEFAULT 0,
            kills INT NOT NULL DEFAULT 0,
            deaths INT NOT NULL DEFAULT 0,
            KEY ucw_online_seen (seen)
        )$eng";
        // change counter per account: the site bumps it in the same transaction as every change of that
        // player's money / items / equip / !lo, the loader polls it and re-reads that player live
        $sql['ucw_sync'] = "CREATE TABLE IF NOT EXISTS ucw_sync (
            account_id INT UNSIGNED NOT NULL PRIMARY KEY,
            rev INT UNSIGNED NOT NULL DEFAULT 0
        )$eng";
        // !lo weapon-group choices the site wants set (equip of a gun skin of a group); the loader sets the cookie
        // and deletes the row
        $sql['ucw_lo'] = "CREATE TABLE IF NOT EXISTS ucw_lo (
            account_id INT UNSIGNED NOT NULL,
            cookie VARCHAR(32) NOT NULL,
            value VARCHAR(64) NOT NULL DEFAULT '',
            changed INT UNSIGNED NOT NULL DEFAULT 0,
            PRIMARY KEY (account_id, cookie)
        )$eng";

        // per game server (loader): map + match number (+1 at every map start and match end) - gifts "one per match"
        $sql['ucw_server'] = "CREATE TABLE IF NOT EXISTS ucw_server (
            server VARCHAR(32) NOT NULL PRIMARY KEY,
            map VARCHAR(64) NOT NULL DEFAULT '',
            match_no INT UNSIGNED NOT NULL DEFAULT 0,
            seen INT UNSIGNED NOT NULL DEFAULT 0
        )$eng";

        /* ---- site-only tables (trade, gifts, Discord cards) ---- */
        // trade offers between two players (lib/Trade.php): a = sender, b = receiver; state 0 open offer, 2 done, 3
        // ended. Not used any more (from the older live trade table, state 1): *_cash, *_ready, *_rev, *_changed_ms
        $sql['ucw_trade'] = "CREATE TABLE IF NOT EXISTS ucw_trade (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
            a INT UNSIGNED NOT NULL,
            b INT UNSIGNED NOT NULL,
            server VARCHAR(32) NOT NULL DEFAULT '',
            state TINYINT UNSIGNED NOT NULL DEFAULT 0,
            a_cash INT UNSIGNED NOT NULL DEFAULT 0,
            b_cash INT UNSIGNED NOT NULL DEFAULT 0,
            a_ready TINYINT UNSIGNED NOT NULL DEFAULT 0,
            b_ready TINYINT UNSIGNED NOT NULL DEFAULT 0,
            a_rev INT UNSIGNED NOT NULL DEFAULT 0,
            b_rev INT UNSIGNED NOT NULL DEFAULT 0,
            a_changed_ms BIGINT UNSIGNED NOT NULL DEFAULT 0,
            b_changed_ms BIGINT UNSIGNED NOT NULL DEFAULT 0,
            created INT UNSIGNED NOT NULL DEFAULT 0,
            touched INT UNSIGNED NOT NULL DEFAULT 0,
            ended INT UNSIGNED NOT NULL DEFAULT 0,
            end_reason VARCHAR(24) NOT NULL DEFAULT '',
            b_game TINYINT UNSIGNED NOT NULL DEFAULT 0,
            b_game_at INT UNSIGNED NOT NULL DEFAULT 0,
            KEY ucw_trade_a (a, state),
            KEY ucw_trade_b (b, state)
        )$eng";
        // items of a trade offer (the sender's uc_items rows are locked = 2 while the offer is open)
        $sql['ucw_trade_items'] = "CREATE TABLE IF NOT EXISTS ucw_trade_items (
            trade_id INT UNSIGNED NOT NULL,
            side TINYINT UNSIGNED NOT NULL,
            uid INT UNSIGNED NOT NULL,
            fp CHAR(64) NOT NULL DEFAULT '',
            PRIMARY KEY (trade_id, uid),
            KEY ucw_trade_items_uid (uid)
        )$eng";
        // "no" to a trade offer: the sender waits before asking the same player again
        $sql['ucw_trade_wait'] = "CREATE TABLE IF NOT EXISTS ucw_trade_wait (
            a INT UNSIGNED NOT NULL,
            b INT UNSIGNED NOT NULL,
            until INT UNSIGNED NOT NULL DEFAULT 0,
            PRIMARY KEY (a, b)
        )$eng";
        // inventory privacy (schema 15): no row = public; mode 1 = private (his choice), 2 = private by an admin (locked)
        $sql['ucw_privacy'] = "CREATE TABLE IF NOT EXISTS ucw_privacy (
            account_id INT UNSIGNED NOT NULL PRIMARY KEY,
            mode TINYINT UNSIGNED NOT NULL DEFAULT 0,
            admin_id INT UNSIGNED NOT NULL DEFAULT 0,
            changed INT UNSIGNED NOT NULL DEFAULT 0
        )$eng";
        // invite codes (schema 16): a player's code; who invited whom (one inviter per player, ever); the per-match
        // bonus the game loader paid (one row per invited player per server match = once per match, re-joining pays
        // nothing more)
        // the Inventory icon's dot (schema 18): when the player last looked at his inventory, the signature of his uids
        // then, an admin edit after it (lib/InvDot.php)
        $sql['ucw_inv_seen'] = "CREATE TABLE IF NOT EXISTS ucw_inv_seen (
            account_id INT UNSIGNED NOT NULL PRIMARY KEY,
            seen INT UNSIGNED NOT NULL DEFAULT 0,
            sig VARCHAR(64) NOT NULL DEFAULT '',
            mark INT UNSIGNED NOT NULL DEFAULT 0
        )$eng";
        $sql['ucw_ref_code'] = "CREATE TABLE IF NOT EXISTS ucw_ref_code (
            account_id INT UNSIGNED NOT NULL PRIMARY KEY,
            code VARCHAR(12) NOT NULL,
            created INT UNSIGNED NOT NULL DEFAULT 0,
            UNIQUE KEY ucw_ref_code_code (code)
        )$eng";
        $sql['ucw_ref'] = "CREATE TABLE IF NOT EXISTS ucw_ref (
            invitee INT UNSIGNED NOT NULL PRIMARY KEY,
            inviter INT UNSIGNED NOT NULL,
            created INT UNSIGNED NOT NULL DEFAULT 0,
            KEY ucw_ref_inviter (inviter)
        )$eng";
        // Discord bot (schema 19, lib/DcLink.php + bin/discord_bot.php): one Discord account per game account and back;
        // in_guild = the player is on our Discord now (x0.5 kill money + the Discord case only then); role 1 = "UCO
        // Verified" given
        $sql['ucw_dc_link'] = "CREATE TABLE IF NOT EXISTS ucw_dc_link (
            account_id INT UNSIGNED NOT NULL PRIMARY KEY,
            discord_id BIGINT UNSIGNED NOT NULL,
            dname VARCHAR(64) NOT NULL DEFAULT '',
            linked INT UNSIGNED NOT NULL DEFAULT 0,
            in_guild TINYINT UNSIGNED NOT NULL DEFAULT 0,
            role TINYINT UNSIGNED NOT NULL DEFAULT 0,
            changed INT UNSIGNED NOT NULL DEFAULT 0,
            UNIQUE KEY ucw_dc_link_discord (discord_id)
        )$eng";
        // the verify money: once per game account AND once per Discord account, ever - kept even if a link is ever removed
        $sql['ucw_dc_bonus'] = "CREATE TABLE IF NOT EXISTS ucw_dc_bonus (
            account_id INT UNSIGNED NOT NULL PRIMARY KEY,
            discord_id BIGINT UNSIGNED NOT NULL,
            amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            paid INT UNSIGNED NOT NULL DEFAULT 0,
            UNIQUE KEY ucw_dc_bonus_discord (discord_id)
        )$eng";
        // link codes (10 min): side 1 = made in the game (!dcverify) / on the website for account_id -> typed in Discord
        // (/verify CODE); side 2 = made in Discord (/verify) for discord_id -> typed in the game (!dcverify CODE) / website
        $sql['ucw_dc_code'] = "CREATE TABLE IF NOT EXISTS ucw_dc_code (
            code VARCHAR(12) NOT NULL PRIMARY KEY,
            side TINYINT UNSIGNED NOT NULL,
            account_id INT UNSIGNED NOT NULL DEFAULT 0,
            discord_id BIGINT UNSIGNED NOT NULL DEFAULT 0,
            dname VARCHAR(64) NOT NULL DEFAULT '',
            made INT UNSIGNED NOT NULL DEFAULT 0,
            KEY ucw_dc_code_acc (account_id),
            KEY ucw_dc_code_dc (discord_id)
        )$eng";
        // a Discord code typed in the game (!dcverify CODE, written by the game loader): the bot finishes the link
        $sql['ucw_dc_typed'] = "CREATE TABLE IF NOT EXISTS ucw_dc_typed (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
            account_id INT UNSIGNED NOT NULL,
            code VARCHAR(12) NOT NULL DEFAULT '',
            at INT UNSIGNED NOT NULL DEFAULT 0,
            done TINYINT UNSIGNED NOT NULL DEFAULT 0,
            KEY ucw_dc_typed_done (done, id)
        )$eng";
        // the player's own Discord invite link (only a linked player gets one)
        $sql['ucw_dc_inv'] = "CREATE TABLE IF NOT EXISTS ucw_dc_inv (
            account_id INT UNSIGNED NOT NULL PRIMARY KEY,
            code VARCHAR(32) NOT NULL,
            uses INT UNSIGNED NOT NULL DEFAULT 0,
            made INT UNSIGNED NOT NULL DEFAULT 0,
            UNIQUE KEY ucw_dc_inv_code (code)
        )$eng";
        // every Discord account that ever joined: the FIRST join decides who invited it (leaving + joining again with
        // another link changes nothing)
        $sql['ucw_dc_member'] = "CREATE TABLE IF NOT EXISTS ucw_dc_member (
            discord_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
            first_join INT UNSIGNED NOT NULL DEFAULT 0,
            inviter INT UNSIGNED NOT NULL DEFAULT 0,
            code VARCHAR(32) NOT NULL DEFAULT '',
            joins INT UNSIGNED NOT NULL DEFAULT 0,
            last_join INT UNSIGNED NOT NULL DEFAULT 0
        )$eng";
        // Discord invites that counted (the friend linked his game): one inviter per player, ever; the per-match $3 when
        // they play together (game loader, like ucw_ref_match)
        $sql['ucw_dc_ref'] = "CREATE TABLE IF NOT EXISTS ucw_dc_ref (
            invitee INT UNSIGNED NOT NULL PRIMARY KEY,
            inviter INT UNSIGNED NOT NULL,
            discord_id BIGINT UNSIGNED NOT NULL DEFAULT 0,
            created INT UNSIGNED NOT NULL DEFAULT 0,
            KEY ucw_dc_ref_inviter (inviter)
        )$eng";
        $sql['ucw_dc_ref_match'] = "CREATE TABLE IF NOT EXISTS ucw_dc_ref_match (
            invitee INT UNSIGNED NOT NULL,
            server VARCHAR(32) NOT NULL,
            match_no INT UNSIGNED NOT NULL,
            inviter INT UNSIGNED NOT NULL,
            amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            paid INT UNSIGNED NOT NULL DEFAULT 0,
            PRIMARY KEY (invitee, server, match_no),
            KEY ucw_dc_ref_match_inviter (inviter)
        )$eng";
        $sql['ucw_ref_match'] = "CREATE TABLE IF NOT EXISTS ucw_ref_match (
            invitee INT UNSIGNED NOT NULL,
            server VARCHAR(32) NOT NULL,
            match_no INT UNSIGNED NOT NULL,
            inviter INT UNSIGNED NOT NULL,
            amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            paid INT UNSIGNED NOT NULL DEFAULT 0,
            PRIMARY KEY (invitee, server, match_no),
            KEY ucw_ref_match_inviter (inviter)
        )$eng";
        // gifts sent (one per player per match, config gifts_max_per_match per match); match = server:match_no
        $sql['ucw_gift'] = "CREATE TABLE IF NOT EXISTS ucw_gift (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
            account_id INT UNSIGNED NOT NULL,
            match_key VARCHAR(48) NOT NULL,
            kind TINYINT UNSIGNED NOT NULL DEFAULT 0,
            price DECIMAL(14,2) NOT NULL DEFAULT 0,
            delivered INT UNSIGNED NOT NULL DEFAULT 0,
            stamp INT UNSIGNED NOT NULL DEFAULT 0,
            KEY ucw_gift_match (match_key, account_id)
        )$eng";
        // CS2 terminal (schema 9): the ONE unsealed terminal of a player - the item it offers now
        // (exact wear / pattern / StatTrak) and that item's price; declines = offers turned down (the 5th destroys it)
        $sql['ucw_terminal'] = "CREATE TABLE IF NOT EXISTS ucw_terminal (
            account_id INT UNSIGNED NOT NULL PRIMARY KEY,
            case_key VARCHAR(32) NOT NULL,
            item_ref VARCHAR(48) NOT NULL,
            stattrak INT NOT NULL DEFAULT -1,
            wear FLOAT NOT NULL DEFAULT 0,
            seed INT NOT NULL DEFAULT 0,
            price DECIMAL(14,2) NOT NULL DEFAULT 0,
            special TINYINT UNSIGNED NOT NULL DEFAULT 0,
            declines TINYINT UNSIGNED NOT NULL DEFAULT 0,
            stamp INT UNSIGNED NOT NULL DEFAULT 0
        )$eng";
        // the CS2 loadout of a player as a game server read it (schema 10): the gun in each of his own loadout slots
        // (CS2 loadout_slot_t 2-6 pistols, 8-12 Mid-Tier, 14-18 Rifles; team 2 T / 3 CT; def 0 = none). Written by the
        // loader (the server he is on owns the rows), read by the Loadout page.
        $sql['ucw_cslo'] = "CREATE TABLE IF NOT EXISTS ucw_cslo (
            account_id INT UNSIGNED NOT NULL,
            team TINYINT UNSIGNED NOT NULL,
            slot TINYINT UNSIGNED NOT NULL,
            def INT UNSIGNED NOT NULL DEFAULT 0,
            seen INT UNSIGNED NOT NULL DEFAULT 0,
            PRIMARY KEY (account_id, team, slot)
        )$eng";
        // Discord cards waiting to be sent (written in the same transaction as the action, sent by the worker)
        $sql['ucw_discord'] = "CREATE TABLE IF NOT EXISTS ucw_discord (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
            kind VARCHAR(16) NOT NULL,
            body MEDIUMTEXT NOT NULL,
            made INT UNSIGNED NOT NULL DEFAULT 0,
            tries TINYINT UNSIGNED NOT NULL DEFAULT 0,
            next_at INT UNSIGNED NOT NULL DEFAULT 0,
            KEY ucw_discord_next (next_at)
        )$eng";

        // coupons (schema 21, lib/Coupon.php): kind 0 fixed / 1 random amount..amount_max / 2 growing (amount +
        // grow_pct % per grow_step seconds); starts..ends; uses_max players (0 = no limit); closed = when it stopped
        // (close_why 1 expired, 2 used up, 3 ended by an admin). One row per player who used it (PRIMARY KEY = every
        // player once).
        $sql['ucw_coupon'] = "CREATE TABLE IF NOT EXISTS ucw_coupon (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
            code VARCHAR(16) NOT NULL,
            kind TINYINT UNSIGNED NOT NULL DEFAULT 0,
            amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            amount_max DECIMAL(14,2) NOT NULL DEFAULT 0,
            grow_pct DOUBLE NOT NULL DEFAULT 0,
            grow_step INT UNSIGNED NOT NULL DEFAULT 0,
            starts INT UNSIGNED NOT NULL DEFAULT 0,
            ends INT UNSIGNED NOT NULL DEFAULT 0,
            uses_max INT UNSIGNED NOT NULL DEFAULT 1,
            uses INT UNSIGNED NOT NULL DEFAULT 0,
            given DECIMAL(14,2) NOT NULL DEFAULT 0,
            note VARCHAR(64) NOT NULL DEFAULT '',
            admin INT UNSIGNED NOT NULL DEFAULT 0,
            created INT UNSIGNED NOT NULL DEFAULT 0,
            closed INT UNSIGNED NOT NULL DEFAULT 0,
            close_why TINYINT UNSIGNED NOT NULL DEFAULT 0,
            closed_by INT UNSIGNED NOT NULL DEFAULT 0,
            UNIQUE KEY ucw_coupon_code (code),
            KEY ucw_coupon_open (closed, ends)
        )$eng";
        $sql['ucw_coupon_use'] = "CREATE TABLE IF NOT EXISTS ucw_coupon_use (
            coupon_id INT UNSIGNED NOT NULL,
            account_id INT UNSIGNED NOT NULL,
            amount DECIMAL(14,2) NOT NULL DEFAULT 0,
            at INT UNSIGNED NOT NULL DEFAULT 0,
            PRIMARY KEY (coupon_id, account_id),
            KEY ucw_coupon_use_acc (account_id)
        )$eng";

        // limits per player (schema 23, lib/Rate.php): kind act = his button presses, cpn / ref = wrong
        // coupon / invite codes in a row; at = start of the window / the last wrong one. One row per player and kind.
        $sql['ucw_rate'] = "CREATE TABLE IF NOT EXISTS ucw_rate (
            account_id INT UNSIGNED NOT NULL,
            kind VARCHAR(8) NOT NULL,
            at INT UNSIGNED NOT NULL DEFAULT 0,
            n INT UNSIGNED NOT NULL DEFAULT 0,
            PRIMARY KEY (account_id, kind)
        )$eng";

        foreach ($sql as $q) {
            $pdo->exec($q);
        }
        // schema 2: the loader writes the player's #userid (Discord cards "nick #userid")
        self::ensureColumn('ucw_online', 'userid', 'INT UNSIGNED NOT NULL DEFAULT 0');
        // schema 3: the answer to a trade offer given in the game (the loader writes it, the site acts on it)
        self::ensureColumn('ucw_trade', 'b_game', 'TINYINT UNSIGNED NOT NULL DEFAULT 0');
        self::ensureColumn('ucw_trade', 'b_game_at', 'INT UNSIGNED NOT NULL DEFAULT 0');
        // schema 5: souvenir items = tournament event id (0 = not a souvenir), on the row and on its chat line
        // (the loader adds the same column to uc_items on its own and reads it: Souvenir quality in game)
        self::ensureColumn('uc_items', 'souvenir', 'INT NOT NULL DEFAULT 0');
        self::ensureColumn('ucw_announce', 'souvenir', 'INT NOT NULL DEFAULT 0');
        // schema 7: the charm hanging on a gun = "<charm item_key>:<pattern seed>" ('' = none);
        // the loader reads it (keychain slot 0 attributes)
        self::ensureColumn('uc_items', 'charm', "VARCHAR(32) NOT NULL DEFAULT ''");
        // schema 10 (terminal like the game's UP-Link): the declined offers ("type:key,st,wear,price;...")
        // and the player's Max Offer Limit (0 = none)
        self::ensureColumn('ucw_terminal', 'hist', "VARCHAR(400) NOT NULL DEFAULT ''");
        self::ensureColumn('ucw_terminal', 'lim', 'DECIMAL(14,2) NOT NULL DEFAULT 0');
        // schema 12 (Store): the Care Package items the player picked ("0,2", shown CLAIMED on Store > Home) and
        // the Storage Unit an item is in (uc_items.casket = the unit's uid; the row has locked 3 while it is inside)
        self::ensureColumn('uc_care', 'picked', "VARCHAR(16) NOT NULL DEFAULT ''");
        self::ensureColumn('uc_items', 'casket', 'INT UNSIGNED NOT NULL DEFAULT 0');
        self::ensureIndex('uc_items', 'uc_items_casket', 'account_id, casket', false);
        // schema 17 (admin "Add item" to online players: best / worst = the scoreboard of this match, written by the
        // game loader 0.2.13+ with every heartbeat)
        self::ensureColumn('ucw_online', 'score', 'INT NOT NULL DEFAULT 0');
        self::ensureColumn('ucw_online', 'kills', 'INT NOT NULL DEFAULT 0');
        self::ensureColumn('ucw_online', 'deaths', 'INT NOT NULL DEFAULT 0');
        // schema 20: how each item of a trade offer looked when it was sent (Trade::look); Accept ends the offer when
        // one looks different now, so nobody can strip an item (charm, stickers, name tag) between !yes and Accept
        // schema 25: sha256 (64 characters) instead of crc32 (8), which could be forged with a chosen name tag; an
        // offer that was open during the change ends as 'changed' at Accept
        self::ensureColumn('ucw_trade_items', 'fp', "CHAR(64) NOT NULL DEFAULT ''");
        self::ensureChar('ucw_trade_items', 'fp', 64);
        // schema 22: !ucochat / !ucosound of the game = item chat lines / item sounds off for this player; prefs_at =
        // when he changed it. Written and read by the game loader only (0.2.30+)
        self::ensureColumn('uc_players', 'chat_off', 'TINYINT NOT NULL DEFAULT 0');
        self::ensureColumn('uc_players', 'sound_off', 'TINYINT NOT NULL DEFAULT 0');
        self::ensureColumn('uc_players', 'prefs_at', 'INT UNSIGNED NOT NULL DEFAULT 0');
        // schema 23: money = exact cents. DOUBLE -> DECIMAL(14,2) on the tables made before;
        // the same numbers, rounded to the cent (497552.98999999935 -> 497552.99)
        foreach (self::MONEY as $table => $cols) {
            foreach ($cols as $col) {
                self::ensureCents($table, $col);
            }
        }
        // schema 24: uc_log gets one line per kill = millions of rows on a full server; without this index the sum of
        // one player's invite money (Referral) read all his kills and the admin's Money log read the whole table
        self::ensureIndex('uc_log', 'uc_log_reason', 'account_id, reason, amount', false);
        self::ensureIndex('uc_log', 'uc_log_stamp', 'stamp', false);
        // schema 26: new Steam accounts get ids above 2147483647, the old signed INT could not hold them (nothing
        // equipped). The same numbers, more room; every other account column has it already
        self::ensureUnsigned('ucs_equip', 'accountid');
        $pdo->prepare("INSERT INTO ucw_meta (k, v) VALUES ('schema', ?) ON DUPLICATE KEY UPDATE v = GREATEST(CAST(v AS UNSIGNED), CAST(VALUES(v) AS UNSIGNED))")
            ->execute([(string)self::SCHEMA]);
        return array_keys($sql);
    }

    /** ADD a column only when it is missing - install.sh only. */
    private static function ensureColumn(string $table, string $col, string $type): void
    {
        $st = self::$pdo->prepare('SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?');
        $st->execute([$table, $col]);
        if ((int)$st->fetchColumn() === 0) {
            self::$pdo->exec(sprintf('ALTER TABLE %s ADD COLUMN %s %s', $table, $col, $type));
        }
    }

    /** a CHAR column made shorter by an older version gets its new length (only then, never shorter) - install.sh only. */
    private static function ensureChar(string $table, string $col, int $len): void
    {
        $st = self::$pdo->prepare('SELECT character_maximum_length FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?');
        $st->execute([$table, $col]);
        if ((int)$st->fetchColumn() < $len) {
            self::$pdo->exec(sprintf("ALTER TABLE %s MODIFY COLUMN %s CHAR(%d) NOT NULL DEFAULT ''", $table, $col, $len));
        }
    }

    /** a money column made as DOUBLE by an older version becomes DECIMAL(14,2) (only then) - install.sh only. */
    private static function ensureCents(string $table, string $col): void
    {
        $st = self::$pdo->prepare('SELECT data_type FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?');
        $st->execute([$table, $col]);
        if (strtolower((string)$st->fetchColumn()) === 'double') {
            self::$pdo->exec(sprintf('ALTER TABLE %s MODIFY COLUMN %s DECIMAL(14,2) NOT NULL DEFAULT 0', $table, $col));
        }
    }

    /** a signed INT NOT NULL account column made by an older version becomes INT UNSIGNED (only then) - install.sh only. */
    private static function ensureUnsigned(string $table, string $col): void
    {
        $st = self::$pdo->prepare('SELECT column_type FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?');
        $st->execute([$table, $col]);
        if (preg_match('/^int(\(\d+\))?$/i', (string)$st->fetchColumn()) === 1) {
            self::$pdo->exec(sprintf('ALTER TABLE %s MODIFY COLUMN %s INT UNSIGNED NOT NULL', $table, $col));
        }
    }

    /** Create an index only when it is missing - install.sh only. */
    private static function ensureIndex(string $table, string $name, string $cols, bool $unique): void
    {
        $st = self::$pdo->prepare('SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = ? AND index_name = ?');
        $st->execute([$table, $name]);
        if ((int)$st->fetchColumn() === 0) {
            self::$pdo->exec(sprintf('CREATE %sINDEX %s ON %s (%s)', $unique ? 'UNIQUE ' : '', $name, $table, $cols));
        }
    }
}
