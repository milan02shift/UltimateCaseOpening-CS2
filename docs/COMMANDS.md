# Commands

## Players (chat)

| Command | What it does |
|---|---|
| `!balance`, `!credits` | Your money |
| `!skins` `!ws` `!knife` `!gloves` `!agents` `!music` `!pins` `!inv` `!cases` `!market` `!trade` `!uco` ... | Shows the address of the website |
| `!yes` / `!no` | Answer to a trade offer |
| `!spray` (or F twice) | Your graffiti on the wall you look at |
| `!ucochat` / `!ucosound` | Item lines / item sounds on and off, only for you |
| `!dcverify`, `!dcverify CODE` | Link your Discord |
| `!promo`, `!freevip` ... | How to get the Promo bonus |
| `!ip` / `!steam` | Address of the server / the Steam group |

## Server console and rcon

| Command | What it does |
|---|---|
| `css_uco_status` | Database, version and every player: money, rank points, items |
| `css_uco_addcash <#userid or name> <amount>` | Gives money, a minus takes it |
| `css_uco_parked` | Payments the database refused three times and that were set aside |
| `css_uco_parked retry` | Sends them again |
| `uco_debug 0 / 1 / 2` | Debug log off / on / full. Off again after a plugin reload |
| `css_plugins reload UCOLoader` | Reload, only while nobody is on the server |

The `uco_test_...` commands are only for a test server, some of them give real items and money. They are in
[TESTING.md](TESTING.md#test-commands).
