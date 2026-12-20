# Test report and how to test again

> [!CAUTION]
> All of this is **one small test server**, one real player, bots and made-up accounts. **Nothing here was tested on a live
> server with many real players.**

Test of the website (`UCOWebsite`) and the game plugin (`UCOLoader`). Fresh install with new, empty databases on 2026-12-15, played
through step by step on 2026-12-18.
The `!admin` menu in the tables is CS2-SimpleAdmin, another plugin that ran on the same server.

**Result: all 16 steps are done. 3 things need a second real player and 3 things still need one look (see "Not tested yet").**

## What it was tested with

| Part | Version |
|---|---|
| CS2 dedicated server | 1.42.0.2, Linux |
| Metamod / CounterStrikeSharp | 2.0.0-dev+1494 / v1.0.381 |
| UCOLoader | 0.2.23 at the start, **0.2.44** at the end (after it: see "Versions 0.2.45 and 0.2.46") |
| Website database | schema 21 at the start, **25** at the end |
| CS2-SimpleAdmin / MenuManager / PlayerSettings | 1.9.1 / 1.4.1 / 0.9.4 |

One real player + easy bots. Other players (gift, trade, market, invite code) were made-up accounts in the database. They were
deleted after the test.

## The 16 steps

"Player" = a real player did it in the game or on the site, and the log was checked after it.
"Made-up" = checked with bots or made-up accounts and the log only.

| # | What to do | What must happen | Result |
|---|---|---|---|
| 1 | Sign in with Steam, join the server, kill bots | $500,000 start money, kill money right, the site shows you on the server | OK, player |
| 2 | Open the pages of the site, other languages | every page opens, nothing cut off | OK, player. Home had to be scrolled on 1080p: fixed for every screen size |
| 3 | Open cases (one and x5), the terminal, Inspect | the reel stops on the item you get, red dot on the Inventory, 3D opens | OK, player. Terminal window broke after a declined offer: fixed |
| 4 | Equip knife, gloves, agent, guns, Zeus, music kit, pin, graffiti | all of it shows in the game at once | OK, player. Wrong place of the weapons on the body after a live agent change: fixed (seen on bots) |
| 5 | Stickers (put, move, rotate, scrape), charm, patches | the game shows the same as the site | OK, player. Redraw of a changed sticker and "Move" starting from the wrong place: fixed |
| 6 | Kill money, `!balance`, StatTrak | money and counters go up and are saved | OK, player (StatTrak on bots needs the test switch below) |
| 7 | Chat commands and 2 graffiti | `!skins`, `!ip`, `!steam`, `!promo`, graffiti on the wall | OK, player |
| 8 | Play a short match to the end | rank up after a win, drop lines in chat with sounds, drop window on the site | OK, player |
| 9 | Store: Market, Name Tag, StatTrak, Trade Up, Gifts | list, buy, 10 items -> 1, gift to everybody on the server | OK, player (who GETS a gift: made-up) |
| 10 | Admin panel | Add item (now and with the next drop), trade lock, take an item back, fixed name tag, delete | OK, player |
| 11 | Coupons | random amount, growing amount, the same code a second time is refused | OK, player |
| 12 | Promo bonus (`!promo`) | a player with a rank is told that his rank counts | OK, player |
| 13 | Discord | link, role, cards in the channels, +0.5 kill money | OK, player |
| 14 | Trade | offer, declined, accepted, counter offer, `!yes` in the game | OK, player against made-up accounts |
| 15 | `!admin` menu of CS2-SimpleAdmin next to the plugin | noclip, god, slay work, admin letters reach the site | OK, player |
| 16 | Rank 40, Care Package, Unique, invite code, night | see the next table | OK, player |

### Step 16 in detail

| What | Seen |
|---|---|
| Rank 39 -> 40 | 2027 Service Medal, Level 1 (gray) |
| Rank 40 again | the same medal became Level 2 (green), on the player and on the site, chat line + sound |
| Care Package | 4 items, 2 taken |
| Unique map drop (a map that is not in Premier) | Hive Map Coin, already marked in the same window |
| Night | kill money x2 on top, 1 extra case straight into the inventory |
| Invite code (made-up new player) | he gets $250, the owner of the code $25 |
| Invite bonus of a match played together (started with a test command) | $3 for the owner of the code |
| Own code / the same code twice | refused |

The medal rule was also checked on made-up accounts: nothing owned, gray to red and gray again after red, a bought one, one on the
Market, one in a trade offer, one in a Storage Unit, an old year's medal, a sold one. All right.

## Bugs found in the test and fixed

| Where | What was wrong |
|---|---|
| Site | Home, item windows and Store pages did not fit every screen size |
| Site | the terminal window broke after the first declined offer |
| Site | 3D Inspect loaded slowly and froze the page (now a 0-100 % bar, and 3D only on Inspect) |
| Site | scraping a sticker: now you type the % you want; "Move" starts where the sticker is |
| Site | the red dot on the Inventory was sometimes missing after an admin gave an item |
| Site | admin log showed "player" instead of the name of somebody who is offline |
| Site | the rank bar named the wrong medal year |
| Game | weapons hung in the wrong place after an agent change while alive |
| Game | the normal CS2 music kit did not replace another kit; a pin could not be taken off |
| Game | a changed sticker was not redrawn |
| Game | Discord added 1.5 instead of 0.5 to the kill money when another bonus was active |
| Game | Claim said "You are not on the server" during the map change, right when the Care Package opens |
| Game | sold or traded gloves stayed on the hands until the next round, new ones came only then (now both at once, the colours stay: OK, player) |
| Game + site | money was not kept in exact cents |
| Site | nothing stopped a robot that sends too many requests |
| Site | Inspect of a pin turned in 3D and its back had no texture (pins, coins and medals show the picture only now) |
| Game | a server start looked for the saved payments of a crash under the wrong port: on a port other than 27015 they were not sent |
| Game | the last payment before the server was empty reached the website only when the next player joined |
| Game + site | a second server without an admin plugin emptied the list of admin groups on the site |
| Site | trade: after `!yes` a player could take the charm and stickers off, choose a special name tag and still accept |
| Site | trade: items stripped just before Send were not noticed |
| Site | an action failed with "try again" when the same player got money from the game in that moment (now repeated by itself) |
| Site | the Invites list and the admin's Money log became slow with millions of log lines |
| Game | a full database disk: payments were set aside in a file instead of waiting, and there was no way to send them again |
| Game | the game server's disk full + a crash in that moment: some payments were paid twice |
| Test server | a CS2 update removed the Metamod line from `gameinfo.gi`, no plugin was loaded (the start script puts it back now) |

## New because of the test

- `!ucochat` and `!ucosound`: every player turns the item lines and sounds on / off for himself
- match end: drops in chat with the CS2 drop sounds (no picture in the middle of the screen, the end screen covers it)
- Admin panel: kill money by rank, and for one Steam ID for some hours
- "Free VIP" is called "Promo bonus"
- gifts can be every gun skin (no knives and gloves), rarer skins come less often
- rank 40 upgrades the medal you own; sold, traded away or only a red one = a new gray one
- nobody can have more than $16,000,000, money over that is lost
- our own case opening sounds on the site, no Valve sound files (in the game they are the game's own)

## Deep database test (2026-12-18)

On a copy of the database (its own MariaDB) with a second game server and a private copy of the site. Made-up players only.

| What | Result |
|---|---|
| The database killed 6 times while the game writes (kill -9) | 6600 of 6600 payments, $660.00 exact |
| Database read only / disk full / a player's row locked for 25 s | everything waits, then lands, exact |
| 12 players buy, open, sell, trade, gift, use a coupon at once + kill money, 20 s | money exact, no item twice or lost, a coupon for 5 used 5 times |
| Deadlocks made on purpose | 864 payments repeated at once, exact |
| A right missing in the database, then given back | payments set aside, sent again with `css_uco_parked retry`, exact |
| The game server's disk full and a crash in the middle | nobody paid twice (before the fix: 6 of 20 players) |
| A database as big as after a year (5 million log lines, 2 million items, 100,000 players) | every page fast after two new indexes; a full inventory (4096 items) about half a second |
| Backup while money moves, restored into a new database | all 43 tables, every player's money fits his log |

Not tested: a real power cut, a database on another machine.

## Second round with bots (2026-12-18)

A second game server on the same machine and the same database, short matches with easy bots, a private copy of the site.

| What | Result |
|---|---|
| Match 1:1 | nobody's rank changes, one Match Drop, right |
| Win after a team change | half a rank, two of them = 1 rank. In the next match a win is a whole rank again |
| Three lost matches in a row | 1 rank, right |
| Both servers pay the same player at once (4000 x $0.10) | $400.00 exact |
| Match counter, "X unboxed ..." lines | each server only its own; trade offers and gifts on both |
| Player goes from one server to the other | money, time and "on the server" go with him |
| Server killed in a match, 300 payments waiting | lost on the first try (wrong port, fixed), then every one arrived once |
| Server stopped in a match | the same, nothing lost. The match itself is gone, the rank stays as it was |
| Admin rights (root, MOD, senior, VIP, player, owner without a rank) | each sees only his tabs, the site refuses the rest also when the button is sent by hand |

## Versions 0.2.45 and 0.2.46 (2026-12-18 to 2026-12-20)

Coupons, many Steam ID numbers on one account, big Steam groups, safer installers, admin letters that go away at once,
`SslMode` / `SslCa`. Tested by the AI only, with made-up accounts, bots and a false database server in the middle of the
connection. No real player has used them yet.

## Coverage (2026-12-18)

116 things that can be tested, each counted once. Counted when the test ended, from the list of features and the logs.

- **65 %** (75) a real player did it
- **22 %** (26) checked only with bots, made-up accounts or measurements
- **13 %** (15) nobody on this install

| Part | Things | Player | Bots / made-up only | Nobody |
|---|---|---|---|---|
| Site: account and pages | 13 | 9 | 2 | 2 |
| Site: cases | 7 | 5 | 0 | 2 |
| Site: inventory and tools | 10 | 7 | 3 | 0 |
| Site: market, trade, gifts, codes | 15 | 9 | 6 | 0 |
| Discord | 5 | 4 | 1 | 0 |
| Admin panel | 15 | 11 | 2 | 2 |
| Game: items | 14 | 11 | 2 | 1 |
| Game: money and commands | 11 | 7 | 0 | 4 |
| Game: end of the match | 13 | 9 | 3 | 1 |
| Server safety | 9 | 1 | 6 | 2 |
| Admin menu (other plugin) | 4 | 2 | 1 | 1 |
| **Together** | **116** | **75** | **26** | **15** |

Only with bots / made-up accounts:

- Site: account and pages: full wallet ($16,000,000)
- Site: account and pages: limit for robots
- Site: inventory and tools: Storage Unit: name, put in, take out
- Site: inventory and tools: Sticker Slab
- Site: inventory and tools: delete your own item
- Site: market, trade, gifts, codes: somebody buys YOUR item
- Site: market, trade, gifts, codes: get a gift
- Site: market, trade, gifts, codes: coupon run out / ended / player limit
- Site: market, trade, gifts, codes: a new player uses your code
- Site: market, trade, gifts, codes: invite bonus of a match played together
- Site: market, trade, gifts, codes: cancel your own trade offer
- Discord: Discord invites
- Admin panel: end a coupon
- Admin panel: an admin with fewer rights sees only his tabs
- Game: items: agent changed while alive
- Game: items: Sticker Slab in the game
- Game: end of the match: win after a team change = half a rank
- Game: end of the match: draw = nothing
- Game: end of the match: red medal, sold medal = gray again
- Server safety: database goes away in a match
- Server safety: plugin reloaded at that moment
- Server safety: disk stops answering
- Server safety: exact cents, many payments at once
- Server safety: whole server restarted / crashed in the middle of a match
- Server safety: two servers on one database
- Admin menu: the player stands still in noclip

Nobody yet:

- Site: account and pages: Activity goal 6 h (x1.5 until midnight)
- Site: account and pages: sign out and look at the site as a guest
- Site: cases: buy a case and keep it closed
- Site: cases: the new opening sounds (nobody said how they sound)
- Admin panel: give / take money
- Admin panel: change the rank bonus list
- Game: items: StatTrak on a real player
- Game: money and commands: kill money from 10 players (by the victim's kills / deaths)
- Game: money and commands: no activity time while AFK
- Game: money and commands: promo bonus: name / clan tag of a player without a rank
- Game: money and commands: !no or no answer on a trade
- Game: end of the match: drops with 10 real players
- Server safety: many real players at the same time
- Server safety: Windows server with this version
- Admin menu: kick / mute a real player

## Not tested yet

These need a second real player on the server:

1. A player who **gets a gift**: the chat line and the sound.
2. **Kick and mute** of a real player from `!admin`. On bots they fail inside CS2-SimpleAdmin, because bots have no Steam ID.
3. **Promo bonus of a player without a rank**: the thank-you line and the clan tag.

These only need one player:

4. The **agent change while alive**: tested on bots, nobody has confirmed it with his own eyes.
5. **The new opening sounds** on the site: how they sound.

Not built: music kit "None" (silence).

## How to test again

### Alone on the server

By the rules the Care Package and the Unique map drops need 10 players, and night is 00:00-07:59. To see them alone, change these in
`configs/plugins/UCOLoader/UCOLoader.json` and reload the plugin (`css_plugins reload UCOLoader`):

| Key | Normal | For the test |
|---|---|---|
| `FullDropsMinPlayers` | `10` | `1` |
| `UniqueDropSteps` | `"10:2 20:3 30:5"` | `"1:1"` |
| `NightStart` / `NightEnd` | `0` / `8` | `0` / `24` |

**Put the normal values back and reload after the test.** Unique drops never fall on the Premier maps.

`mp_maxrounds 6` makes a match short (until the next map). Do not change team in it: a win is then only half a rank.

### Test commands

Server console or rcon only, players can not use them. **Only on a test server:** some of them give real items or money.

| Command | What it does |
|---|---|
| `css_uco_status` | database, version and every player: money, rank points, items |
| `css_uco_parked` / `css_uco_parked retry` | payments the database refused and that were set aside / send them again |
| `uco_debug 2` | full debug log (back to normal after a plugin reload) |
| `uco_test_st_bots 1` | kills of bots count for StatTrak |
| `uco_test_bot_account <account>` | the first bot wears the items of this account (0 = off) |
| `uco_test_drops` / `uco_test_drops end` | sample drop lines and sounds now / at the next match end (nobody gets anything) |
| `uco_test_medal <account>` | the medal as if this account reached rank 40 now (**gives it**) |
| `uco_test_teamswitch` | the test bot counts as a player who changed team in this match (a win = half a rank) |
| `uco_test_referral <account> <account>` | the invite bonus of one match (**pays it**) |
| `uco_test_rank <steamid64>` | the kill money of this player and why |
| `uco_test_ntv name <text>` / `rank 0/1` / `off` | Promo bonus on a bot |
| `uco_test_match` | counts one match end |
| `uco_test_money <account> <count> <amount>` | many money writes (test of a database outage, **pays it**) |
| `uco_test_spray <kit>` | bots paint graffiti |
| `menufreeze_test <slot> [0\|1]` | holds a player or bot as if his menu is open |

### Where to look when something is wrong

- game: `addons/counterstrikesharp/logs/uco_debug/`
- site: `var/logs/ucow_debug/`, and `var/logs/uco/` for market, trade, gifts, drops, coupons and admin
- a good run has no `WARN` and no `ERR` lines

### After a test

1. Put the config and the server settings back.
2. Delete made-up accounts from the database. Make a backup first, and check that no real player's items are still with them.
3. Take test rank points back, then reload UCOLoader: the game keeps the higher number until then.
