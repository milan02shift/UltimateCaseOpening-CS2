# Install

> [!CAUTION]
> Made directly with AI, never tested on a live server. Do this on a **test server** first. Read also the warning about
> [Valve's server guidelines](../README.md).

The scripts were run on one Ubuntu 26.04 machine. This guide from the first to the last line, on a completely empty machine, was
**not** tried yet: please open an issue when a step is wrong.

Written for **Debian 13 / Ubuntu 26.04**, the website and the game server on the same machine. Commands with `sudo` need root.
Replace everywhere: `uco.example.com` = your domain, `/home/cs2/cs2` = the folder of your CS2 server, `cs2` = the user it runs
as, `uco` = the database.

## 1. The game server

1. A working CS2 dedicated server with **Metamod:Source 2** and **CounterStrikeSharp** (made with v1.0.381).
   `meta list` and `css_plugins list` in the server console must answer.
2. `game/csgo/addons/counterstrikesharp/configs/core.json`: `"FollowCS2ServerGuidelines": false`. Without it nobody gets
   the skins. Know what it means: see the warning in the README.

## 2. Packages

```bash
sudo apt install git nginx mariadb-server python3 openssl sudo certbot python3-certbot-nginx \
     php-fpm php-cli php-mysql php-curl php-xml php-mbstring php-gd
```

nginx must be 1.25.1 or newer (`nginx -v`). MariaDB must listen on this machine only (the default, `bind-address =
127.0.0.1`): the installer stops when it is open to the internet.

## 3. The code and the pictures

The repository has no game pictures, they belong to Valve. This makes them from your own server files (about 20,000
pictures, 470 MB; 18 minutes on a normal PC, longer on a small server. It can be stopped and started again):

```bash
git clone https://github.com/milan02shift/UltimateCaseOpening-CS2.git
cd UltimateCaseOpening-CS2
python3 -I UCOWebsite/tools/setup_pictures.py /home/cs2/cs2/game/csgo/pak01_dir.vpk
```

## 4. The website

```bash
sudo mariadb -e "CREATE DATABASE uco CHARACTER SET utf8mb4"
sudo bash UCOWebsite/deploy/install.sh https://uco.example.com uco
```

It copies the site to `/var/www/ucoweb`, makes the tables and a database user with a random password, writes
`/var/www/ucoweb/app/config.php`, and starts the services for Discord cards and the Steam group. The site then answers
only on `127.0.0.1:8088`, nobody can reach it from outside yet. Last line: `HTTP 200`.

## 5. The domain and https

Point the domain to the server and open ports 80 and 443 in your firewall. Then:

```bash
sudo certbot certonly --nginx --deploy-hook "systemctl reload nginx" -d YOUR.DOMAIN
sed -i 's/uco\.example\.com/YOUR.DOMAIN/g' UCOWebsite/deploy/nginx-ucoweb-public.conf
sudo bash UCOWebsite/deploy/push_install.sh
```

`push_install.sh` starts the small service that makes open pages change live, and switches the public nginx site on: **from then
on everybody can open it**. If nginx already has another `default_server` on 443, remove the last block of that file first.

Open `https://YOUR.DOMAIN` and sign in with Steam.

## 6. The plugin

1. Download `UCOLoader.zip` from [Releases](../../../releases) (or build it: `dotnet build UCOLoader/src -c Release`) and
   unpack it over `game/csgo`.
2. Start the server once. It writes `addons/counterstrikesharp/configs/plugins/UCOLoader/UCOLoader.json`.
3. A database user for this game server, with exactly the rights it needs. Use a long random password:

   ```bash
   sudo mariadb -e "CREATE USER 'uco_server1'@'localhost' IDENTIFIED BY 'A-LONG-RANDOM-PASSWORD'"
   sudo bash UCOLoader/deploy/db_rights.sh uco uco_server1 localhost
   ```

4. Fill in `UCOLoader.json`: `Database` (host, name, user, password), `ServerId` (a short name of this server) and
   `WebsiteUrl`. Then `chmod 600 UCOLoader.json`: the password is in it.
5. Restart the server. `css_uco_status` must say `ready=True`.

Join the server, open the website, open a case, equip the skin. It is on you in about two seconds.

## 7. The first admin

- The Admin panel opens for players with the flag letter `z` = the permission `@css/root` of CounterStrikeSharp
  (`configs/admins.json`). Join the server once, so the website sees it.
- The tabs for Discord, the Steam group and coupons open only for the Steam IDs in `admin_owners` of
  `/var/www/ucoweb/app/config.php`.

Removed somebody's admin rights? Use `css_admins_reload` in the server console after it. The website takes the rights from
the game server, and an empty or stopped server can not tell it by itself.

## 8. Optional

| What | How |
|---|---|
| **New CS2 items by themselves** | See [below](#new-cs2-items-by-themselves) |
| **Discord bot** (links game and Discord, invites, role) | Make an application on discord.com/developers, switch on *Server Members Intent*, `sudo bash UCOWebsite/deploy/dcbot_install.sh /var/www/ucoweb`, put the token into Admin panel -> Discord |
| **Discord cards** | Admin panel -> Discord: webhook addresses |
| **Steam group bonus** | Admin panel -> Steam group |
| **Backup every 6 hours** | `sudo bash UCOWebsite/deploy/backup_install.sh UCOWebsite/tools uco`. Copy `/var/backups/uco_db` to another machine too |
| **Hours and level on the profile card** | A Steam Web API key in `config.php` (`steam_api_key`) |
| **A second game server** | Steps 6.1 - 6.5 again with its own database user and its own `ServerId` |
| **A database on another machine** | `"SslMode": "VerifyFull"` in `UCOLoader.json`, or a VPN. Never open MariaDB to the whole internet |

### New CS2 items by themselves

`tools/uco_update.py` looks for a CS2 update every hour. When nobody is on the server it updates the game, reads the new
items out of it, gives them prices, makes the pictures and sends all of it to the website and the plugin. How it decides
where an item goes: [PACKING.md](../UCOWebsite/tools/PACKING.md).

It **stops and starts your CS2 server**, so it needs a start script in a fixed shape. An example:
[cs2_start.example.sh](../UCOWebsite/deploy/cs2_start.example.sh) (copy it, change the paths, `chmod +x`). It also needs `steamcmd`
and `tmux`.

```bash
python3 -I UCOWebsite/tools/fetch_prices.py          # today's market prices = the base of your economy
sudo env UCO_GAME_ROOT=/home/cs2/cs2 UCO_GAME_USER=cs2 UCO_START=/home/cs2/cs2_start.sh UCO_RCON_PW=/home/cs2/rcon_pw.txt \
     bash UCOWebsite/deploy/update_install.sh UCOWebsite
sudo systemctl start --no-block ucoweb-update        # a first look, log: /var/log/uco_update.log
sudo systemctl enable --now ucoweb-update.timer      # every hour from now on
```

The repository has prices of December 2026. To start with the prices of today, run once, with the same `UCO_...` settings
in front of it:

```bash
sudo python3 -I /opt/ucoweb/update/uco_update.py --force --no-steam --allow-prices
```

Without this tool everything works, but new skins do not come in, and after a CS2 update you update the game yourself.

## Updates of this project

```bash
git pull      # says no when a file you changed is new here too (the nginx one): git stash, git pull, git stash pop
sudo bash UCOWebsite/deploy/install.sh https://YOUR.DOMAIN uco     # keeps config.php, var/ and the pictures it made
sudo bash UCOLoader/deploy/db_rights.sh uco uco_server1 localhost  # new tables may need new rights
```

Plus the new `UCOLoader.zip`. Your `UCOLoader.json` stays, new settings get their default value. Make a backup first.

## When something does not work

| What you see | Look at |
|---|---|
| `css_uco_status` says `ready=False` | `addons/counterstrikesharp/logs/`: the line "database not ready" says why (password, rights, table missing) |
| Skins do not show, everything else works | `FollowCS2ServerGuidelines` in `core.json` |
| After a CS2 update no plugin is loaded | The update removed the Metamod line from `gameinfo.gi` |
| After a CS2 update the plugin does not start or the server crashes | The signatures in `gamedata/ucoloader.json` are old. Take the plugin out until there is a new version |
| "You are not on the server" on the website | The plugin has no database, or you joined less than 15 seconds ago |
| Error 502 | `systemctl status php*-fpm` |
| Pictures are missing | `setup_pictures.py` again, then `install.sh` again |
| Somebody has an admin panel he should not have | `css_admins_reload` in the server console |

**Debug logs** (off by default):
- game: `uco_debug 1` in the server console -> `addons/counterstrikesharp/logs/uco_debug/`
- website: `'debug' => 1` in `config.php` -> `/var/www/ucoweb/var/logs/ucow_debug/`

Take passwords, tokens and webhook addresses out before you show a log or a config to anybody.

## Remove it

Stop and disable the services `ucoweb-push`, `ucoweb-discord`, `ucoweb-group`, `ucoweb-dcbot`, the timers `ucoweb-update` and
`ucoweb-backup`, delete the nginx files `ucoweb` and `ucoweb_public`, `/var/www/ucoweb`, `/opt/ucoweb`, the plugin folder, its
gamedata and config, and at the end the database and its users.
