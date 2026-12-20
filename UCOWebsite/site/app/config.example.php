<?php
// UCO website for CS2 - configuration.
// Copy this file to config.php (same folder) and change it there. config.php is never overwritten by an update.
// This folder (app/) is NOT reachable from the web - only public/ is the web root.
// Never put config.php into git: it holds the database password and keys.

return [
    // Name shown in the browser tab and on the pages.
    'site_name' => 'UCO',

    // Public address of the site WITHOUT a trailing slash, exactly as players open it.
    // Steam sign-in sends players back to this address, so it must be right.
    // Empty = taken from the request (only for local tests).
    'base_url' => '',

    // Database = the same MySQL / MariaDB database the game loader (UCOLoader) uses.
    'db' => [
        'host' => '127.0.0.1',
        'port' => 3306,
        'name' => 'uco',
        'user' => '',
        'pass' => '',
    ],

    // Debug log: 0 = off (default), 1 = on, 2 = verbose.
    // Files: var/logs/ucow_debug/ucow_YYYYMMDD.log (not reachable from the web, kept for 14 days).
    'debug'       => 0,
    'debug_maxmb' => 100, // MB per day; above it only problem lines are written

    // "Join the server" button. Empty = steam://connect/<server public>.
    'play_url' => '',

    // Discord button in the top bar + Discord link on the Terms page. Empty = no Discord button.
    'discord_url' => '',
    // Not used any more: the webhooks of the Discord cards are set in the Admin panel, tab Discord.
    'discord_webhooks' => [
        'open'   => '',   // case openings + Trade Up
        'drop'   => '',   // end-of-match drops
        'market' => '',   // market sales
    ],

    // Game server. 'public' = the address players connect to ("Join the server").
    // 'host' / 'port' = where this machine asks the game server for its map and players (A2S query).
    'server' => [
        'host'   => '127.0.0.1',
        'port'   => 27015,
        'public' => '',
        'name'   => '',
        // Home page box under "Latest from the server": "<home_ip_label>: <home_ip>", map + players below it.
        // home_ip '' = no box.
        'home_ip_label' => 'IP',
        'home_ip'       => '',
    ],

    // Names of the admin / VIP flag letters on the Activity page (bonus list). Missing letters keep the default name.
    'role_names' => [
        // 'z' => 'Head Admin', 'h' => 'Senior Admin', 'b' => 'Admin', 'o' => 'MOD', 't' => 'VIP+', 's' => 'VIP', 'r' => 'VIP', 'a' => 'SLOT',
    ],

    // Admin panel: which flag letters may open each part of it. The letters are the ones in "Flags" of the game
    // loader's config (UCOLoader.json, for example z = @css/root). Several letters = any of them ('zhb').
    // z always passes (root = every letter). Missing = 'z'.
    // Careful: '' = EVERYBODY who is signed in, and they can then also change items and money.
    'admin_flags' => [
        'players' => 'z',   // players list, a player's inventory and money, adding / changing items, inventory privacy
        'logs'    => 'z',   // logs
        'updates' => 'z',   // catalog updates
    ],
    // Server owner's tabs of the Admin panel: Steam group (group link and money, promo bonus, Steam API key), Discord
    // (bot and cards), Rank bonuses and Coupons. ONLY these Steam IDs may open them, admin flags do not count.
    // SteamID64 (7656119...), STEAM_1:0:123 or [U:1:246]; several = a comma between. Empty = nobody can open them.
    'admin_owners' => '',

    // Steam Web API key (https://steamcommunity.com/dev/apikey) - ONLY for the CS2 hours and the Steam level on the
    // home profile card. Empty = those parts show "-". Put it only in app/config.php on the server.
    'steam_api_key' => '',

    // Map picture used as the page background (file public/img/maps/<name>.jpg).
    'background_map' => 'de_mirage',

    // Time zone of the game server (night bonus, activity day).
    'timezone' => 'UTC',

    // ---- UCO economy (these belong to the site; kill money and activity are set in the game loader's config) ----
    'start_balance'       => 500000.0,  // money of a brand-new player
    'balance_max'         => 16000000.0, // the most money a player can have; anything above it is lost
    'price_multiplier'    => 1.0,       // all item / case prices x this
    'buy_cases'           => true,      // true = cases can be opened / bought for money, false = only owned cases
    'custom_case_price'   => 'average', // price of Weapon Type / Knife / Glove Cases:
                                        // 'average' (default) = the average price of every item inside;
                                        // 'odds' = what one opening gives on average
    'stattrak_chance'     => 0.10,      // StatTrak chance of a weapon from a case (0.10 = 10 %)
    'tool_prices'         => [],        // Store > Tools prices, e.g. ['tag' => 1.75, 'casket' => 1.75, 'slab' => 0.45,
                                        // 'stswap' => 0.45, 'detach_pack' => 0.89]; a missing one = the CS2 store price
    'market_fee'          => 0.15,      // market fee, paid by the seller (0.15 = 15 %)
    'market_min_price'    => 0.03,      // lowest market price
    'market_max_price'    => 1000000,   // highest market price
    'log_transactions'    => true,      // write every money change into the uc_log table
    'game_timezone'       => '',        // time zone for the day of the daily activity; empty = 'timezone' above
    // Server rank (bar in the profile menu) - must match the game loader's config:
    'rank_by_wins'        => true,      // loader "RankByWins": a won match = rank up, rank_losses lost matches = rank up
    'rank_losses'         => 3,         // loader "LossesPerRank"
    'rank_switch_wins'    => 2,         // loader "WinsPerRankAfterTeamChange": wins needed after changing team
    'xp_per_rank'         => 5000,      // loader "XpPerRank" (only when rank_by_wins is false)
    // Gifts: a player pays, other players on his game server get a random gun skin.
    'gifts_enabled'        => true,
    'gifts_min_players'    => 10,       // players needed on T + CT
    'gifts_min_rarity'     => 1,        // lowest grade a gift can be: 1 = Consumer Grade ... 6 = Covert
    'gifts_tier_ratio'     => 2.0,      // every grade is this many times rarer than the grade below it
    'gifts_max_per_match'  => 0,        // gifts per match on one server, 0 = no limit (a player can send one per match)
    'gifts_price_single'   => 100.0,    // gift for 1 random player
    'gifts_price_half'     => 500.0,    // gift for half of the players
    'gifts_price_all'      => 1000.0,   // gift for every player
    // Trade offers between players: items only, up to trade_max_items per side.
    'trade_enabled'        => true,
    'trade_timeout'        => 180.0,    // not used any more
    'trade_max_items'      => 10,
    'trade_allow_cash'     => true,     // not used any more: trade offers are items only
    'trade_answer_secs'    => 15,       // seconds to answer !yes / !no in the game (no answer = no)
    'trade_review_secs'    => 120,      // seconds after !yes to look at every item on the site and Accept
    'trade_decline_rounds' => 3,        // after a "no": wait this many x 2 minutes before asking the same player again

    // Invite codes: every player has a code; a NEW player enters a friend's code once.
    'referral_enabled'      => true,
    'referral_new_bonus'    => 250.0,   // the new player gets this on top of his start money
    'referral_invite_bonus' => 25.0,    // the friend whose code it is gets this once (+ the loader's ReferralMatchBonus
                                        // every match they play together, once per match)
    'referral_new_hours'    => 24,      // a code can be entered only this long after the first visit (site or game)

    // Discord link (the bot's token, server and role are set in the Admin panel, tab Discord).
    // A linked player gets more kill money (loader "DiscordKillBonus") and 1 random case with his drops at night
    // (00:00 - 07:59), as long as he is on your Discord server.
    // Money comes only from invites (one invite per player, website OR Discord):
    'discord_verify_bonus'  => 0.0,     // money for linking without an invite
    'discord_invited_bonus' => 100.0,   // a player who came with an invite link gets this ONCE when he links his game
    'discord_invite_bonus'  => 3.0,     // the inviter gets this when that friend links his game (+ the loader's
                                        // ReferralMatchBonus every match they play together, once per match)

    // Local tests only: /devlogin?id=<steamid64> signs in without Steam.
    // Works ONLY with the PHP built-in server (php -S) on 127.0.0.1, never under nginx/php-fpm.
    'dev_login' => false,
    // Local tests only: treat every player as "on the server" (skips the "join the server first" check).
    // Works ONLY with the PHP built-in server (php -S) on 127.0.0.1, never under nginx/php-fpm.
    'skip_online_check' => false,
];
