#!/bin/bash
# UCO website - the Discord bot (author mln&Clody). As root, after install.sh / discord_install.sh (they copy site/bin):
#   bash deploy/dcbot_install.sh /var/www/ucoweb
# - bot: <site>/bin/discord_bot.php (root-owned, www-data only reads it), systemd unit ucoweb-dcbot.service
#   (User=www-data, Restart=always; the bot ends itself every 6 h and systemd starts it again)
# - settings: Admin panel -> Discord -> bot (token / server / channel / role) = <site>/var/discord_bot.json (www-data,
#   640); no token = the bot waits. The token is never printed (not here, not in the bot's log)
# Nothing is opened to the internet: the bot only connects OUT to Discord (gateway wss + REST https) and to MariaDB on
# this machine.
set -euo pipefail
DST="${1:?site folder, e.g. /var/www/ucoweb}"
[ -f "$DST/bin/discord_bot.php" ] || { echo "dcbot: $DST/bin/discord_bot.php missing - run discord_install.sh (it copies site/bin)"; exit 1; }
[ -f "$DST/app/bootstrap.php" ] || { echo "dcbot: $DST/app missing - run install.sh first"; exit 1; }
PHP="$(command -v php)"
"$PHP" -l "$DST/bin/discord_bot.php" >/dev/null
mkdir -p "$DST/var"
chown www-data:www-data "$DST/var"

cat > /etc/systemd/system/ucoweb-dcbot.service <<EOF
[Unit]
Description=UCO website: Discord bot (link game + website + Discord, invites, role)
After=network-online.target mariadb.service
Wants=network-online.target

[Service]
User=www-data
Group=www-data
ExecStart=$PHP $DST/bin/discord_bot.php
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
systemctl enable ucoweb-dcbot.service >/dev/null 2>&1
systemctl restart ucoweb-dcbot.service
sleep 1
echo "discord bot: $(systemctl is-active ucoweb-dcbot.service) (log: journalctl -u ucoweb-dcbot)"
