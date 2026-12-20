# Settings

There are three places. After a change of `config.php` nothing has to be restarted. After a change of `UCOLoader.json` reload the
plugin (nobody on the server) or restart the server.

## 1. The website: `/var/www/ucoweb/app/config.php`

Every key is explained in [config.example.php](../UCOWebsite/site/app/config.example.php). An update never changes your file: a
missing key has its default value.

| Key | Default | What it is |
|---|---|---|
| `site_name` | `UCO` | Name on the pages |
| `base_url` | | The exact public address. Steam sign-in needs it |
| `db` | | Database, filled in by `install.sh` |
| `server` | | Address of the game server, for "Play" and the number of players |
| `admin_flags` | `z` | Flag letters that may open *players*, *logs* and *updates*. **Empty = everybody who is signed in is an admin** |
| `admin_owners` | | Steam IDs for Discord, Steam group, Rank bonuses and Coupons. Empty = nobody |
| `start_balance` / `balance_max` | 500000 / 16000000 | Must be the same as in the plugin |
| `price_multiplier` | 1.0 | All prices times this |
| `buy_cases` | true | false = only cases that were dropped can be opened |
| `stattrak_chance` | 0.10 | |
| `market_fee` | 0.15 | |
| `rank_by_wins`, `rank_losses`, `rank_switch_wins`, `xp_per_rank` | | Must be the same as in the plugin |
| `gifts_...`, `trade_...`, `referral_...`, `discord_..._bonus` | | Gifts, trade offers, invite codes |
| `timezone` | `UTC` | For night and the activity day |
| `debug` | 0 | 1 = debug log |
| `dev_login`, `skip_online_check` | false | Local tests only. They work only with PHP's own test server on 127.0.0.1 |

## 2. The plugin: `configs/plugins/UCOLoader/UCOLoader.json`

Written at the first start with all defaults. What each one does stands in [Config.cs](../UCOLoader/src/Config.cs).

| Key | Default | What it is |
|---|---|---|
| `ServerId` | `cs2-1` | Name of this server. Every server needs its own |
| `WebsiteUrl` | | Shown to the players |
| `Database` | | `Host`, `Port`, `Database`, `User`, `Password`, `SslMode`, `SslCa` |
| `Flags` | z h b o a t | Which CounterStrikeSharp permission is which letter. `z` = `@css/root` |
| `KillReward`, `KillRewardThreshold` | 1, 10 | Money for a kill, from how many players the victim's K/D counts |
| `FlagBonus` | | Kill money by letter, until the Admin panel has its own list |
| `NightStart`, `NightEnd`, `NightMultiplier`, `NightCase` | 0, 8, 2, true | Night, in the time zone of the game server |
| `FullDropsMinPlayers` | 10 | From how many players the full drops come |
| `MapBoxSteps` | `10:1 20:2 30:3` | Players : boxes of the map |
| `UniqueDropSteps` | `10:2 20:3 30:5` | Players : unique drops |
| `CarePackagePicks` | 2 | How many of the 4 he takes |
| `RankByWins`, `LossesPerRank`, `WinsPerRankAfterTeamChange` | true, 3, 2 | Ranks |
| `ReferralMatchBonus`, `DiscordKillBonus` | 3, 0.5 | |
| `SprayEnabled`, `SprayCooldown`, `SprayKeep` | true, 30, 128 | Graffiti |
| `NameTagVip` | | Chat lines of the Promo bonus, `!ip` and `!steam` |

`SslMode` is only for a database on another machine: `Preferred` and `Required` do not check who answers, `VerifyCA` and
`VerifyFull` do. `SslCa` = the file of your own certificate authority. MariaDB 11.4 and newer proves itself with the password,
then no file is needed.

## 3. The Admin panel

Saved in the database or in `/var/www/ucoweb/var`, works at once: Discord bot and cards, Steam group and Promo bonus, kill money by
rank, coupons.
