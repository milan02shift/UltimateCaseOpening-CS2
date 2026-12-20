#!/bin/bash
# UCO website - live push. As root on the server:
#   bash UCOWebsite/deploy/push_install.sh
# - tools/push_server.py -> /opt/ucoweb/tools/, service ucoweb-push (user www-data, WebSocket 127.0.0.1:8095 +
#   UDP 127.0.0.1:8096 - nothing new on a public address, no firewall change)
# - secret /var/www/ucoweb/var/push_secret (www-data 640, made once; a new one = every open page reconnects after its
#   next reload). var/ belongs to www-data, so the file is made AS www-data: root writing, chown-ing or chmod-ing a name
#   in there could be sent to another file by a link
# - nginx: the public site file (deploy/nginx-ucoweb-public.conf, location = /ws) is installed from this folder and
#   switched on. From then on the site is on the internet (ports 80 / 443)
# - put your own domain into that file first, and get its certificate (docs/INSTALL.md)
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
DST=/var/www/ucoweb
if grep -v '^ *#' "$HERE/nginx-ucoweb-public.conf" | grep -q 'uco\.example\.com'; then
    echo "push: put your own domain into deploy/nginx-ucoweb-public.conf first"; exit 1
fi
mkdir -p /opt/ucoweb/tools
install -m 644 "$HERE/../tools/push_server.py" /opt/ucoweb/tools/push_server.py
[ -d "$DST/var" ] || { echo "push: $DST/var missing - run install.sh first"; exit 1; }
runuser -u www-data -- sh -c 'umask 027; [ -s "$1" ] || openssl rand -hex 32 > "$1"' sh "$DST/var/push_secret"
runuser -u www-data -- sh -c '[ -s "$1" ] && [ -r "$1" ]' sh "$DST/var/push_secret" || { echo "push: no readable $DST/var/push_secret"; exit 1; }
cat > /etc/systemd/system/ucoweb-push.service <<EOS
[Unit]
Description=UCO website: live page push (WebSocket 127.0.0.1:8095 behind nginx /ws, UDP 127.0.0.1:8096 from the site)
After=network.target

[Service]
User=www-data
Group=www-data
ExecStart=/usr/bin/python3 -I /opt/ucoweb/tools/push_server.py --secret $DST/var/push_secret --ws-port 8095 --udp-port 8096
Restart=always
RestartSec=2
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
PrivateDevices=yes
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX
MemoryMax=256M

[Install]
WantedBy=multi-user.target
EOS
systemctl daemon-reload
systemctl enable ucoweb-push >/dev/null 2>&1
systemctl restart ucoweb-push
install -m 644 "$HERE/nginx-ucoweb-public.conf" /etc/nginx/sites-available/ucoweb_public
ln -sf /etc/nginx/sites-available/ucoweb_public /etc/nginx/sites-enabled/ucoweb_public
nginx -t
systemctl reload nginx
sleep 1
systemctl is-active ucoweb-push
ss -lntuH | awk '{print $1, $5}' | grep -E ':(8095|8096)$'
