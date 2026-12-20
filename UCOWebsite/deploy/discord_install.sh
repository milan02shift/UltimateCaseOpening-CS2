#!/bin/bash
# UCO website - Discord cards (author mln&Clody). Called by deploy/install.sh as root:
#   bash deploy/discord_install.sh /var/www/ucoweb
# - worker: site/bin -> <site>/bin (root-owned, www-data only reads it), systemd unit ucoweb-discord.service
#   (User=www-data, Restart=always) = php <site>/bin/discord_worker.php, enabled + restarted
# - settings: the Admin panel's Discord page writes <site>/var/discord.json (www-data, 640); until it is saved the cards
#   wait (nothing is sent)
# - pictures: app/data/netpics.php (tools/net_pics.php, direct links to Steam's pictures - nothing to upload)
# Nothing is opened to the internet (the worker only sends HTTPS out to Discord / Steam and talks to MariaDB on this
# machine). Webhook URLs are never printed.
set -euo pipefail
DST="${1:?site folder, e.g. /var/www/ucoweb}"
HERE="$(cd "$(dirname "$0")" && pwd)"
SRC="$HERE/../site"
[ -f "$SRC/bin/discord_worker.php" ] || { echo "discord: site/bin/discord_worker.php not found next to deploy/"; exit 1; }
[ -f "$DST/app/bootstrap.php" ] || { echo "discord: $DST/app missing - run install.sh first"; exit 1; }
PHP="$(command -v php)"

# --- worker files ---
rm -rf "$DST/bin.new"
cp -a "$SRC/bin" "$DST/bin.new"
rm -rf "$DST/bin"
mv "$DST/bin.new" "$DST/bin"
chown -R root:root "$DST/bin"
chmod -R u=rwX,go=rX "$DST/bin"
"$PHP" -l "$DST/bin/discord_worker.php" >/dev/null

# --- settings: written by the Admin panel (var/discord.json); the folder must be www-data's ---
mkdir -p "$DST/var"
chown www-data:www-data "$DST/var"

# --- service ---
cat > /etc/systemd/system/ucoweb-discord.service <<EOF
[Unit]
Description=UCO website: Discord webhook cards (ucw_discord queue + end-of-match drops)
After=network-online.target mariadb.service
Wants=network-online.target

[Service]
User=www-data
Group=www-data
ExecStart=$PHP $DST/bin/discord_worker.php
Restart=always
RestartSec=5
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=full
ProtectHome=yes

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable ucoweb-discord.service >/dev/null 2>&1
systemctl restart ucoweb-discord.service
sleep 1
echo "discord worker: $(systemctl is-active ucoweb-discord.service) (log: journalctl -u ucoweb-discord)"
