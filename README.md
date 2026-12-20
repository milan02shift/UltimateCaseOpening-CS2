<p align="center"><img src="docs/img/logo.png" width="160" alt="UCO"></p>

<h1 align="center">Ultimate Case Opening for CS2</h1>

<p align="center">
A case opening <b>website</b> for your own Counter-Strike 2 server + a small <b>CounterStrikeSharp plugin</b> that puts the
items on the players.<br>Everything is free. No real money, no deposits, no cash out.
</p>

> [!CAUTION]
> **This project was made directly with AI** (Claude, by Anthropic), from the ideas, rules and testing of a server owner.
> It was tested locally and on one small test server, mostly by one player, bots and made-up accounts, and it passes those
> tests. **It was NOT tested on a live server with real players.** There are most likely still holes and problems in it,
> security ones too. Read the code, try it on a test server first, make backups, and do not put it next to anything you can
> not afford to lose. No warranty of any kind.

> [!WARNING]
> **Valve's server guidelines.** The plugin shows skins, knives, gloves, agents, medals ... to players who do not own them.
> Valve's guidelines for community servers do not allow that. Valve can ban the game server login token (GSLT) of a server that
> does it, and with it the other tokens of the same Steam account. That is why CounterStrikeSharp blocks such plugins until
> you switch `FollowCS2ServerGuidelines` off yourself. **You decide and you carry the risk.** Never use a token of your main
> Steam account.
>
> This project is not made by, connected with or approved by Valve. Counter-Strike, CS2, Steam and all item names and pictures
> belong to Valve. The game pictures are not in this repository: they are made from your own copy of the game.

## What it does

| On the website | In the game |
|---|---|
| Open cases, terminals, souvenir packages, capsules | Skins with wear, pattern, StatTrak, name tag, stickers, charm |
| Inventory, loadout for T and CT, 3D inspect | Knives, gloves, agents with patches, music kits, pins |
| Stickers, patches and charms placed freely on the 3D model | A change on the website is on the player in about 2 seconds |
| Made-up skins: any finish on any gun | Money for kills, bonuses for rank, night, activity, Discord |
| Store, market between players, Trade Up, gifts | Drops at the end of the match, Care Package on a rank up |
| Trade offers, answered in the game with `!yes` / `!no` | Ranks 1 - 40 with the Service Medal at 40 |
| Daily activity goals, invite codes, coupons | Graffiti on the wall, with the item the player equipped |
| Discord bot and cards, Steam group bonus | Many game servers on one database |
| Admin panel, 20 languages | Payments wait on the disk when the database is away |

The full list: [docs/FEATURES.md](docs/FEATURES.md).

There are **no menus in the game**. `!skins`, `!knife`, `!inv` and the other usual commands only show the address of the
website. The website and the plugin talk through one MySQL / MariaDB database.

```mermaid
flowchart LR
    P[Player's browser] -- Steam sign-in, https --> W[UCOWebsite<br>PHP + nginx]
    W <--> D[(MariaDB)]
    L[UCOLoader<br>CounterStrikeSharp plugin] <--> D
    G[CS2 server] --- L
    U[Catalog tool<br>after every CS2 update] --> W
    U --> L
```

## What you need

- A CS2 dedicated server with [Metamod:Source 2](https://www.sourcemm.net/) and
  [CounterStrikeSharp](https://github.com/roflmuffin/CounterStrikeSharp) (made with v1.0.381)
- Linux for the website: Debian 13 or Ubuntu 26.04, with nginx 1.25+, PHP 8.3+ and MariaDB
- A domain name (Steam sign-in and https need one)
- About 2 GB of disk for the website, its pictures and the database

## Install

Step by step: **[docs/INSTALL.md](docs/INSTALL.md)**. The short version:

```bash
git clone https://github.com/milan02shift/UltimateCaseOpening-CS2.git && cd UltimateCaseOpening-CS2
python3 -I UCOWebsite/tools/setup_pictures.py /home/cs2/cs2/game/csgo/pak01_dir.vpk   # the game's pictures, ~20,000
sudo mariadb -e "CREATE DATABASE uco CHARACTER SET utf8mb4"
sudo bash UCOWebsite/deploy/install.sh https://uco.example.com uco                     # website + tables + services
# then: https, the plugin from the Releases page, its database user, UCOLoader.json
```

## Documentation

| | |
|---|---|
| [Install](docs/INSTALL.md) | From an empty machine to the first case, updates, what to do when something does not work |
| [Settings](docs/CONFIGURATION.md) | `config.php` of the website, `UCOLoader.json` of the plugin, the Admin panel |
| [Features](docs/FEATURES.md) | Every part and its rules, with the default numbers |
| [Commands](docs/COMMANDS.md) | Player, server console and test commands |
| [How it is built](docs/ARCHITECTURE.md) | Files, tables, how money and items stay exact, security |
| [New CS2 items](UCOWebsite/tools/PACKING.md) | How the items of a CS2 update get in by themselves |
| [Test report](docs/TESTING.md) | What was tested, by whom (player, bots, nobody) and what was not |

## Found a problem?

Open an [issue](../../issues) with the version, what you did and the debug log (how to switch it on:
[docs/INSTALL.md](docs/INSTALL.md#when-something-does-not-work)). **Never post `config.php`, `UCOLoader.json` or a log with
a password, token or webhook address in it.** A security hole: no details
in public please, see [SECURITY.md](SECURITY.md).

## Who made it

- **mln&Clody**: ideas, rules, design decisions and testing
- **Claude** (Anthropic): the code and this documentation

Other people's work that is used here: [CREDITS.md](CREDITS.md).

## Licence

[GPL-3.0](LICENSE), copyright (C) 2026 mln&Clody. You may use, change and share it. Whoever gives a changed version to others must give
them its source code too, under the same licence. There is no warranty.

This is for our own code, version 0.2.46 included. Other people's parts keep their own licences ([CREDITS.md](CREDITS.md)), and
everything that comes from the game belongs to Valve.
