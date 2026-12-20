# How a new CS2 item gets into the plugin

What the catalog update tool does with the new skins, guns, cases and other items of a CS2 update, step by step, and
the rules it checks before anything is sent.

Everything below happens by itself, every hour, on the server. Nobody has to run anything after a CS2 update.
What happened is in **Admin panel -> Catalog updates**: click the number in "New items" to see every new item, where it
went and its price. Yellow lines = something a person should look at.

## 1. The way of an item

| Step | What | Who does it |
|---|---|---|
| 1 | Steam has a new CS2 build -> wait until nobody is on the server, update, start again | `uco_update.py` |
| 2 | Read the game's own files (`pak01_dir.vpk`: `items_game.txt`, `csgo_english.txt`, pictures) | `build_data.py`, `cs2catalog.py` |
| 3 | Knife / glove list of a new case (it is not in the game files) from ByMykel CSGO-API | `uco_update.py` |
| 4 | Prices for the NEW items only; no market has it yet = $0.03 | `uco_update.py`, `build_data.py` |
| 5 | Put every item into its boxes or into the unique map drops (part 2) | `build_data.py` |
| 6 | Make the missing pictures (WebP) | `cs2_pics.py` |
| 7 | **Check the catalog rules (part 3) and write where everything went** | `uco_pack.py` |
| 8 | All good -> send: site data, pictures, the plugin's tables (it reloads when the server is empty) | `uco_update.py` |
| 9 | Make the zip for other game servers (part 5) | `uco_update.py` |

A failed check in step 7 = NOTHING is sent, the old catalog stays, the report says which rule and which item. It tries
again every hour.

## 2. Where each kind goes

| New thing in the game | Where it goes |
|---|---|
| Weapon case / terminal | Weapon Cases, on top. Also a normal drop in the game (match end, night, activity) |
| Skin from a case | That case + the Weapon Type Case of its gun (AK-47, M4A4, M4A1-S, AWP, Pistol, SMG, Heavy) when it has a price |
| Knife / glove of a new case | That case's gold items + the Knife Case of that knife / the Glove Case |
| Map collection | Collections + drop on that map with 10+ players |
| Souvenir package | Souvenir Packages + drop on that map with 10+ players. Its skins must also be in a collection |
| Theme collection (no map) | Collections, only on the website |
| Sticker / patch / graffiti / charm box with 2 or more items | Its own capsule / box; no picture in the game = empty capsule + 3 stickers from it |
| A box with only 1 item | The box is not made, the item is a unique map drop |
| Agents of a new operation | Agent Capsules, one per dossier; name of the operation from the game's own coin |
| Item that no box gives (agent, sticker, music kit, coin, pin ...) | Unique map drop: every map except the premier pool |
| Service Medal of a new year | Rank 40 reward only. The medal of the year before moves to the unique map drops |
| New gun | Its skins go like above; the gun itself is on the website (loadout, Add item, made-up skins) |

Prices: an old item NEVER changes its price because of an update (the economy does not move). Only a new item,
or one that still has $0.03, gets a price when a market has it.

### Which map a box belongs to
The tool reads it from the game and writes it to the plugin (`uco_rules.tsv`, line `box_maps`):
- souvenir package: the map in its game name (`..._promo_de_nuke` = de_nuke);
- collection: the map of the souvenir package with the same items, else the map with the same English name ("The 2021
  Dust 2 Collection" = de_dust2).

So a brand new map gets its boxes in the plugin without a new plugin version (UCOLoader 0.2.44+).

## 3. The catalog rules that are checked every time

- Every item is in a box or is a unique map drop, and no item is in both.
- Items that must stay out of every box (`NO_CASE` in `build_data.py`, e.g. Cmdr. Mae) are in none.
- The newest Service Medal comes only from rank 40; every older one is a unique map drop.
- No box with fewer than 2 items.
- Every item in a box has a price.
- Every souvenir skin is also in a collection / case.
- The 7 Weapon Type Cases are in the fixed order.
- The premier maps without unique drops are the same on the site and in the plugin.
- The plugin gets every item the site has.
- The site and the plugin agree which items are unique.
- Old items keep their price.

Besides these: at least 98 % of the old items must still be there and no box may disappear.

## 4. Yellow lines: what they mean and what to do

| Line in the report | What to do |
|---|---|
| its knives / gloves are not known yet | Nothing. It asks again every hour until the list is out |
| no picture in the game files | Nothing for medals with a placeholder; else make one by hand (`HAND_PICS` in `build_data.py`) |
| NEW GUN ... its sticker spots are not known | Look at the gun once in the game, add its line to `STICKER_SPOTS` in `build_data.py`. Until then only the place of some stickers can be wrong |
| NEW KNIFE ... | Look at it once in the game. Its Knife Case is made when a market has prices |
| ... is not on top of ... | The game has no date on that box. Add its date to the date table in `build_data.py` |
| the game does not say which map | The package is on the website, but it does not drop on a map |
| the plugin can not show it yet | The plugin needs new code for this item |
| NEW KIND OF THING in the game | Valve added something UCO has never seen (like charms once). The site and the plugin need new code |
| new things of the game that UCO does not use | Usually nothing (passes, tools, boxes with 1 item). Look if one of them should be in UCO |

A yellow line never stops the update. Each one is shown once, not every hour.

### What the tool can NOT see (a person has to say it)
- **Premier map pool.** The game files do not have the real list. When Valve changes it: `NO_UNIQUE_MAPS` in
  `build_data.py` (the site and the plugin both get it from there).
- **3D view of a brand new gun / skin.** The 3D files come from ChainSkins; until they have it, the picture is shown.
- **Whether a new gun looks right in the hands.** Once in the game, by eye.

## 5. Another game server

The website and the database are shared, so they have everything at once. A game server on another machine needs the
plugin's new tables:
1. update CS2 on that server;
2. Admin panel -> Catalog updates -> **Download for another server**;
3. unzip, drag `addons` over `game/csgo`, yes to replace (only `catalog/*.tsv` inside: no config, no password);
4. nobody on the server: `css_plugins reload UCOLoader`, or restart.

The zip is made again after every catalog update (`app/data/pack/`, not public; only an admin with the "updates" part
can download it).

## 6. By hand (on the server, as root)

| Command | What it does |
|---|---|
| `python3 -I /opt/ucoweb/update/uco_update.py --dry --force --no-steam` | Test run: builds and checks everything, sends nothing |
| `python3 -I /opt/ucoweb/update/uco_update.py --force --no-steam` | Build and send now |
| `... --allow-prices` | Old items may change price. ONLY for a price change you want |
| `... --allow-gone` | Boxes may disappear. ONLY for a change you want |
| `less /var/log/uco_update.log` | The whole log |
| `less /home/cs2/uco_update/stage/packing_list.tsv` | EVERY item of UCO, where it is and its price (not only the new ones) |

A changed rule / table in `build_data.py` or `uco_pack.py`: `deploy/update_install.sh <package>`, then the test run,
then the real one.

**Undo:** the last 5 versions are in `/var/backups/uco_catalog/<time>`. Stop the hourly run first (`systemctl stop
ucoweb-update.timer`, or it sends the new one again), then copy `data/` back to `/var/www/ucoweb/app/data` and `catalog/`
back to the plugin's `catalog` folder and reload the plugin.

## 7. How it was tested

- The real CS2 files: the same catalog as before to the last byte, 13 rules OK, 179 boxes on the same maps as before.
- A made-up CS2 update in a closed copy: new gun, case, 5 finishes, map collection + souvenir package for 2 new maps,
  theme collection, operation 12 with agents, sticker capsule, box with 1 item, 2028 Service Medal, an unknown kind of
  thing. Every item went where part 2 says; the plugin read it (25 maps instead of 23, 182 boxes, medal 2028).
- Every check of part 3 was given a catalog broken on purpose: all caught, and nothing was sent.
