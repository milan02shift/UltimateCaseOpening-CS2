#!/bin/bash
# Install / update the UCO website on a Linux server (Debian 13 / Ubuntu). Upload the whole UCOWebsite folder, then run
# as root, with your own domain (it also goes into deploy/nginx-ucoweb-public.conf):
#   bash UCOWebsite/deploy/install.sh https://uco.example.com [database]
# - needs nginx, php-fpm + php-mysql/curl/xml/mbstring (version = the installed php, or UCO_PHPV=8.5), MariaDB with
#   the UCO database the game loader uses (2nd argument, default uco). An existing config.php keeps its own
#   database (a different 2nd argument = nothing installed).
# - copies site/app + site/public to /var/www/ucoweb (app/config.php and var/ are KEPT on updates; with the catalog
#   tool installed also the catalog data in app/data, see "item data" below)
# - nginx site "ucoweb" listens ONLY on 127.0.0.1:8088. It is made public at https://uco.example.com by
#   deploy/nginx-ucoweb-public.conf (443 -> 127.0.0.1:8088, port 80 = only the Let's Encrypt check + redirect), with a
#   certificate of certbot; your firewall must let tcp 80 and 443 in.
#   This script never touches that file (deploy/push_install.sh installs it + the live push service ucoweb-push).
#   Updates: the same command again (the address only goes into a NEW config.php; an existing one keeps its base_url -
#   change it there by hand)
# - database: the site uses the UCO tables of that database (uc_*, ucs_equip - shared with the loader) + its own
#   ucw_* tables. Its tables are made here as root (unix socket); the site user "ucoweb" gets only SELECT/INSERT/
#   UPDATE/DELETE on exactly those tables (never DROP/ALTER/CREATE, never the other tables of the database). Password
#   made here at random, written ONLY into /var/www/ucoweb/app/config.php (root:www-data 640).
set -euo pipefail
BASE="${1:?public base url, e.g. https://uco.example.com}"
HERE="$(cd "$(dirname "$0")" && pwd)"
SRC="$HERE/../site"
DST=/var/www/ucoweb
DBNAME="${2:-uco}"
[ -f "$SRC/app/bootstrap.php" ] || { echo "site/ not found next to deploy/"; exit 1; }
command -v php >/dev/null || { echo "php missing: apt-get install php-fpm php-cli php-mysql php-curl php-xml php-mbstring"; exit 1; }
PHPV="${UCO_PHPV:-$(php -r 'echo PHP_MAJOR_VERSION, ".", PHP_MINOR_VERSION;')}"
if [ -f "$DST/app/config.php" ]; then   # an existing site keeps its database
    CFGDB="$(php -r '$c = require "/var/www/ucoweb/app/config.php"; echo $c["db"]["name"] ?? "";')"
    if [ -n "$CFGDB" ] && [ "$CFGDB" != "$DBNAME" ]; then
        [ -z "${2:-}" ] || { echo "config.php uses database $CFGDB, not $2 - not installing"; exit 1; }
        DBNAME="$CFGDB"
    fi
fi
[[ "$DBNAME" =~ ^[A-Za-z0-9_]{1,64}$ ]] || { echo "bad database name: $DBNAME"; exit 1; }
if ss -ltnH | awk '{print $4}' | grep -E ':3306$' | grep -vqE '^(127\.0\.0\.1|\[::1\]):3306$'; then
    echo "MariaDB listens on a public address - not installing"; exit 1
fi

# --- site files ---
mkdir -p "$DST/var"
CFG_KEEP=""
[ -f "$DST/app/config.php" ] && CFG_KEEP="$(mktemp)" && cp -a "$DST/app/config.php" "$CFG_KEEP"
rm -rf "$DST/app.new" "$DST/public.new"
cp -a "$SRC/app" "$DST/app.new"
# the catalog tool (tools/uco_update.py) makes app/data on this machine: an update keeps its files and
# its report updates.json (never PC-built data over newer server data); the shipped files only start a new install
if [ -f /opt/ucoweb/update/uco_update.py ] && [ -d "$DST/app/data" ]; then
    for f in activity.php cases.php catalog.php items.php paints.php pics.txt pools.php prices.php souvenir.php \
             unique.php weapons.php updates.json; do
        if [ -f "$DST/app/data/$f" ]; then cp -a "$DST/app/data/$f" "$DST/app.new/data/$f"; fi
    done
fi
cp -a "$SRC/public" "$DST/public.new"
if [ -f /opt/ucoweb/update/uco_update.py ] && [ -d "$DST/public/img/econ" ]; then   # + the pictures it made here
    cp -a --update=none "$DST/public/img/econ/." "$DST/public.new/img/econ/"
fi
rm -rf "$DST/app" "$DST/public"
mv "$DST/app.new" "$DST/app"
mv "$DST/public.new" "$DST/public"
chown -R root:root "$DST/app" "$DST/public"
chmod -R u=rwX,go=rX "$DST/app" "$DST/public"
# var/ itself sits in root's folder; what is IN it is www-data's own - root changes nothing in there (a link could send a
# chown / chmod to another file)
chown www-data:www-data "$DST/var"
chmod 750 "$DST/var"
OTHER="$(find "$DST/var" -xdev ! -user www-data -print -quit)"
[ -z "$OTHER" ] || echo "NOTE: $OTHER in var/ is not owned by www-data - the site may not be able to write it"

# --- database user (only the first time; an existing config.php keeps its password) ---
if [ -n "$CFG_KEEP" ]; then
    cp -a "$CFG_KEEP" "$DST/app/config.php" && rm -f "$CFG_KEEP"
else
    SITEPASS="$(openssl rand -hex 24)"
    for H in localhost 127.0.0.1; do
        mariadb -e "CREATE USER IF NOT EXISTS 'ucoweb'@'$H' IDENTIFIED BY '$SITEPASS'; ALTER USER 'ucoweb'@'$H' IDENTIFIED BY '$SITEPASS'"
    done
    (umask 077; BASE="$BASE" DBPASS="$SITEPASS" DBNAME="$DBNAME" php -r '
        $c = require "/var/www/ucoweb/app/config.example.php";
        $c["base_url"] = getenv("BASE");
        $c["db"] = ["host" => "127.0.0.1", "port" => 3306, "name" => getenv("DBNAME"), "user" => "ucoweb", "pass" => getenv("DBPASS")];
        file_put_contents("/var/www/ucoweb/app/config.php", "<?php\n// UCO website - made by deploy/install.sh. Every setting is explained in config.example.php.\nreturn " . var_export($c, true) . ";\n");')
    unset SITEPASS
fi
chown root:www-data "$DST/app/config.php"
chmod 640 "$DST/app/config.php"

# --- tables: made / upgraded as root through the site's own schema code, then grants for exactly those tables ---
TABLES="$(UCOW_SCHEMA_ROOT=1 php -r 'require "/var/www/ucoweb/app/bootstrap.php"; echo implode(" ", Db::ensureSchemaAsRoot("'"$DBNAME"'"));')"
[ -n "$TABLES" ] || { echo "schema step failed"; exit 1; }
for H in localhost 127.0.0.1; do
    for T in $TABLES; do
        mariadb -e "GRANT SELECT, INSERT, UPDATE, DELETE ON \`$DBNAME\`.\`$T\` TO 'ucoweb'@'$H'"
    done
done
echo "tables: $TABLES"
# (the schema step runs the site code as root: its debug log goes to /var/log/ucoweb_schema, never into var/ -
# bootstrap.php)

# --- item data: made on THIS machine from the game's own pak01_dir.vpk by the catalog tool tools/uco_update.py
#     (deploy/update_install.sh, hourly timer ucoweb-update, root + the game user, never www-data). The site reads the
#     loader's settings from the database (ucw_meta 'g:*', Cfg::game) and the Discord settings from the Admin panel
#     (var/discord.json). ---
if [ -f /opt/ucoweb/update/uco_update.py ]; then
    echo "item data: the catalog tool's (kept). New build_data.py / rare_lists.json: deploy/update_install.sh, then" \
         "python3 -I /opt/ucoweb/update/uco_update.py --force --no-steam"
else
    echo "NOTE: catalog tool not installed (deploy/update_install.sh) - the site uses the shipped data files"
fi

# --- Discord cards (worker service; settings from the Admin panel) - deploy/discord_install.sh ---
if [ -f "$HERE/discord_install.sh" ]; then
    bash "$HERE/discord_install.sh" "$DST"
fi

# --- Steam group bonus (worker: member list + money per match end) - deploy/group_install.sh ---
if [ -f "$HERE/group_install.sh" ] && [ -f "$DST/bin/group_worker.php" ]; then
    bash "$HERE/group_install.sh" "$DST"
fi

# --- nginx: local site only ---
SOCK="/run/php/php$PHPV-fpm.sock"   # the php the site runs on, whatever its version (a fixed one = error 502 on another)
[ -S "$SOCK" ] || systemctl start "php$PHPV-fpm" || true
[ -S "$SOCK" ] || { echo "no $SOCK - is php$PHPV-fpm installed? (another version: UCO_PHPV=8.5)"; exit 1; }
sed "s#unix:/run/php/php[0-9.]*-fpm\.sock#unix:$SOCK#" "$HERE/nginx-ucoweb.conf" > /etc/nginx/sites-available/ucoweb
chmod 644 /etc/nginx/sites-available/ucoweb
ln -sf /etc/nginx/sites-available/ucoweb /etc/nginx/sites-enabled/ucoweb
nginx -t
systemctl reload nginx
systemctl reload "php$PHPV-fpm" || systemctl restart "php$PHPV-fpm"

# --- check ---
sleep 0.5
CODE="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8088/)"
echo "site on 127.0.0.1:8088 -> HTTP $CODE"
ss -ltnH | awk '{print $4}' | grep -q '^127.0.0.1:8088$' && echo "listens only on 127.0.0.1:8088" || echo "WARNING: 8088 listener not found"
