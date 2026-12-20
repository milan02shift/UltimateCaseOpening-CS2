#!/bin/bash
# UCO catalog auto-update (tools/uco_update.py). Install / update, as root:
#   bash update_install.sh <package folder> [--enable]
# package folder:
#   tools/        uco_update.py uco_pack.py build_data.py kv.py vpk.py cs2_pics.py cs2_tex.py png2webp.php made_pic.php
#                 rare_lists.json cs2catalog.py itemsgame.py (all from UCOWebsite/tools)
#   prices_base/  the price files the site data was built with (old prices never change, only missing ones are added)
# - files -> /opt/ucoweb/update (root-owned; the game user only reads them)
# - systemd ucoweb-update.service (oneshot, root; steamcmd, the price lists, the build and the loader TSVs run as the
#   game user - root never writes into its folders and reads them without following links, uco_update.py SAFETY) +
#   ucoweb-update.timer (every hour). --enable starts the timer. Log /var/log/uco_update.log, root's own state
#   /var/lib/uco_update/state.json (made by the tool, 0700), report -> <site>/app/data/updates.json
#   (website Admin panel -> Catalog updates).
# - opens nothing: it only reads HTTPS (Steam through steamcmd, prices.csgotrader.app, raw.githubusercontent.com).
# - paths: UCO_GAME_ROOT UCO_GAME_USER UCO_SITE UCO_STATE UCO_ROOT_STATE UCO_START UCO_RCON_PW UCO_RCON_PORT (defaults:
#   uco_update.py; real folders, no symlink in them). Set ones are written into the service.
# - needs php-gd (WebP) for the pictures of new items: without it the data still updates, the new pictures do not.
set -euo pipefail
PKG="${1:?package folder (tools/ + prices_base/)}"
ENABLE="${2:-}"
DST=/opt/ucoweb/update
FILES="uco_update.py uco_pack.py build_data.py kv.py vpk.py cs2_pics.py cs2_tex.py png2webp.php made_pic.php rare_lists.json cs2catalog.py itemsgame.py"
[ "$(id -u)" = 0 ] || { echo "run as root"; exit 1; }
for f in $FILES; do [ -f "$PKG/tools/$f" ] || { echo "missing $PKG/tools/$f"; exit 1; }; done
command -v php >/dev/null || { echo "php missing"; exit 1; }
command -v sudo >/dev/null || { echo "sudo missing"; exit 1; }

install -d -m 755 -o root -g root /opt/ucoweb "$DST" "$DST/prices_base"
for f in $FILES; do install -m 644 -o root -g root "$PKG/tools/$f" "$DST/$f"; done
if [ -d "$PKG/prices_base" ]; then
    find "$PKG/prices_base" -maxdepth 1 -name '*.json' -exec install -m 644 -o root -g root {} "$DST/prices_base/" \;
fi
for f in $DST/*.py; do python3 -I -c 'import ast, sys; ast.parse(open(sys.argv[1], encoding="utf-8").read())' "$f"; done
php -l "$DST/png2webp.php" >/dev/null
php -l "$DST/made_pic.php" >/dev/null
php -r 'exit(function_exists("imagewebp") ? 0 : 1);' 2>/dev/null \
    || echo "NOTE: php has no GD / WebP - new item pictures are not made until php-gd is installed"

ENVLINES=""
for v in UCO_GAME_ROOT UCO_GAME_USER UCO_SITE UCO_STATE UCO_ROOT_STATE UCO_START UCO_RCON_PW UCO_RCON_PORT; do
    [ -n "${!v:-}" ] && ENVLINES+="Environment=$v=${!v}"$'\n'
done
cat > /etc/systemd/system/ucoweb-update.service <<UNIT
[Unit]
Description=UCO catalog: CS2 update check + new items for the website and the game loader (tools/uco_update.py)
After=network-online.target mariadb.service
Wants=network-online.target
[Service]
Type=oneshot
${ENVLINES}ExecStart=/usr/bin/python3 -I $DST/uco_update.py
StandardOutput=append:/var/log/uco_update.log
StandardError=append:/var/log/uco_update.log
TimeoutStartSec=3h
Nice=10
IOSchedulingClass=idle
UNIT
cat > /etc/systemd/system/ucoweb-update.timer <<UNIT
[Unit]
Description=UCO catalog: every hour (tools/uco_update.py)
[Timer]
OnCalendar=hourly
RandomizedDelaySec=600
Persistent=true
[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload
if [ "$ENABLE" = "--enable" ]; then
    systemctl enable --now ucoweb-update.timer >/dev/null 2>&1
fi
echo "uco_update installed in $DST (timer: $(systemctl is-enabled ucoweb-update.timer 2>/dev/null || true)," \
     "$(systemctl is-active ucoweb-update.timer 2>/dev/null || true))"
