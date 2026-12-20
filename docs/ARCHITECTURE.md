# How it is built

## Folders

| Folder | What is in it |
|---|---|
| `UCOWebsite/site/public` | The only folder the web sees: `index.php`, JavaScript, CSS, our own sounds, the 3D viewer |
| `UCOWebsite/site/app/lib` | The website itself, plain PHP, no framework. `App.php` = all addresses, `Db.php` = tables and transactions, `Inv.php`, `Cases.php`, `Market.php`, `Trade.php`, `Admin.php` ... |
| `UCOWebsite/site/app/views` | The pages |
| `UCOWebsite/site/app/lang` | 20 languages |
| `UCOWebsite/site/app/data` | Items, cases, prices. **Made by a tool from the game files, not by hand** |
| `UCOWebsite/site/bin` | Services: Discord cards, Discord bot, Steam group |
| `UCOWebsite/deploy` | Install scripts and nginx files |
| `UCOWebsite/tools` | Tools that read the game's files and make data and pictures, the live push server, backup |
| `UCOLoader/src` | The plugin, C# |
| `UCOLoader/src/catalog` | The plugin's item tables, made by the same tool |

Where to start reading: `App.php` (website) and `UCOLoader.cs` (plugin). `LoadoutCore.cs` and `LiveApply.cs` are the part that
gives items to players, `UcoDb.cs` and `DiskQueue.cs` the database.

## Website and plugin

They never talk to each other directly, only through the database:

| Table | Who writes | For what |
|---|---|---|
| `uc_players`, `uc_log` | both | Money and every change of it |
| `uc_items`, `ucs_equip` | both / website | Items, and what is equipped |
| `ucw_sync` | website | "Read this player again" - the plugin looks every 2 seconds |
| `ucw_online`, `ucw_server` | plugin, every 15 s | Who is on which server, with his admin letters and score |
| `ucw_announce` | both | Chat lines: openings, drops, trades |
| `uc_care`, `uc_care_gift`, `uc_care_unique` | both | Drop windows |
| `ucw_trade`, `ucw_trade_items` | website, the plugin the answer | Trade offers |
| `uc_xp`, `uc_activity` | plugin | Rank and daily time |
| `ucw_meta` | plugin | Its settings, so the website shows the right numbers |

## How an item gets on a player

The plugin does not change a weapon after it was given. It answers the game's own question "what does this player have in this
loadout slot" with the item from the database, so the game builds the weapon itself, with wear, stickers, charm and name tag.
For this it hooks a few functions of `server.dll` / `libserver.so`. Their signatures are in `gamedata/ucoloader.json` and **a CS2
update can break them**.

## Money and items stay exact

- Money is always changed relative (`balance = balance + x`), never written as a whole number somebody remembered.
- On the website everything that moves an item or money is one database transaction with locked rows. A deadlock is repeated.
- The plugin writes every payment to a file on the disk first, then to the database, with a marker. When the database is away it
  waits; after a crash it is sent again, and the marker makes sure it is not paid twice.
- What the database refuses three times is set aside (`css_uco_parked`), not lost.

## Security

What is there:

- Steam OpenID sign-in, checked with Steam. No passwords are stored.
- Every change needs a token of the page (CSRF). All SQL goes through parameters. A Content Security Policy.
- The website has its own database user without the right to change tables. Every game server gets its own user with only the
  rights it needs (`UCOLoader/deploy/db_rights.sh`).
- `app/` and `var/` are not reachable from the web. Limits against too many requests, in nginx and in PHP.
- The tool that runs as root does not trust files of the game user: no links, strict names, data files must be pure data.

What to know:

- **Who has the password of a game server's database user can give himself money, items and admin letters.** The plugin has
  to write exactly those. Keep `UCOLoader.json` readable only by the game user.
- The website believes the admin letters the game servers write. They are renewed every minute while a server is awake, and at once
  after `css_admins_reload`.
- `admin_flags` with an empty value makes everybody an admin.
- The 3D viewer loads models from `3dassets.chainskins.net`, pictures of Discord cards come from Steam's servers.
- No outsider has checked this code.
