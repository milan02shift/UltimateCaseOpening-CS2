#!/bin/bash
# UCO website - Steam group bonus worker (author mln&Clody). Called by
# deploy/install.sh as root after the site files are in place:  bash deploy/group_install.sh /var/www/ucoweb
# - systemd ucoweb-group.service = php <site>/bin/group_worker.php as www-data, for ever (restarts itself every hour)
# - it reads the group's public member list from steamcommunity.com and pays the Admin panel money per match to the
#   members who are on the game server at a match end. Nothing is opened to the internet (HTTPS out + MariaDB here).
set -euo pipefail
DST="${1:?site folder, e.g. /var/www/ucoweb}"
[ -f "$DST/bin/group_worker.php" ] || { echo "group: $DST/bin/group_worker.php missing - copy site/bin first"; exit 1; }
PHP="$(command -v php)"
"$PHP" -l "$DST/bin/group_worker.php" >/dev/null
"$PHP" -l "$DST/app/lib/SteamGroup.php" >/dev/null
cat > /etc/systemd/system/ucoweb-group.service <<UNIT
[Unit]
Description=UCO website: Steam group bonus (member list + money per match end)
After=network-online.target mariadb.service
Wants=network-online.target

[Service]
User=www-data
Group=www-data
ExecStart=$PHP $DST/bin/group_worker.php
Restart=always
RestartSec=10
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=full
ProtectHome=yes

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable ucoweb-group.service >/dev/null 2>&1
systemctl restart ucoweb-group.service
sleep 1
echo "group worker: $(systemctl is-active ucoweb-group.service) (log: journalctl -u ucoweb-group)"
