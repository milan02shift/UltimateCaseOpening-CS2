#!/bin/bash
# UCO database backup every 6 hours (tools/uco_backup.sh). As root:
#   bash backup_install.sh <folder with uco_backup.sh> <database> [more databases]
# - script -> /opt/ucoweb/backup (root), files -> /var/backups/uco_db (root only), log /var/log/uco_backup.log
# - systemd ucoweb-backup.service + .timer; a failed run shows in: systemctl --failed
# - off: systemctl disable --now ucoweb-backup.timer (the files stay). Opens nothing, sends nothing anywhere: copy the
#   folder to another machine now and then, a backup on the same disk does not help when the disk dies.
set -euo pipefail
SRC="${1:?folder with uco_backup.sh}"; shift
[ $# -ge 1 ] || { echo "database name(s) missing"; exit 1; }
[ "$(id -u)" = 0 ] || { echo "run as root"; exit 1; }
for db in "$@"; do
    [[ "$db" =~ ^[A-Za-z0-9_]{1,48}$ ]] || { echo "bad database name"; exit 1; }
    [ "$(mariadb -N -e "SELECT COUNT(*) FROM information_schema.schemata WHERE schema_name = '$db'")" = 1 ] || { echo "no database $db"; exit 1; }
done
bash -n "$SRC/uco_backup.sh"
install -d -m 755 -o root -g root /opt/ucoweb /opt/ucoweb/backup
install -m 755 -o root -g root "$SRC/uco_backup.sh" /opt/ucoweb/backup/uco_backup.sh
cat > /etc/systemd/system/ucoweb-backup.service <<UNIT
[Unit]
Description=UCO database backup (tools/uco_backup.sh)
After=mariadb.service
[Service]
Type=oneshot
ExecStart=/opt/ucoweb/backup/uco_backup.sh $*
StandardOutput=append:/var/log/uco_backup.log
StandardError=append:/var/log/uco_backup.log
TimeoutStartSec=2h
Nice=10
IOSchedulingClass=idle
UNIT
cat > /etc/systemd/system/ucoweb-backup.timer <<UNIT
[Unit]
Description=UCO database backup: every 6 hours
[Timer]
OnCalendar=*-*-* 01/6:40:00
RandomizedDelaySec=300
Persistent=true
[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload
systemctl enable --now ucoweb-backup.timer >/dev/null 2>&1
systemctl start ucoweb-backup.service
tail -n 3 /var/log/uco_backup.log
echo "timer: $(systemctl is-active ucoweb-backup.timer), next: $(systemctl show ucoweb-backup.timer -p NextElapseUSecRealtime --value)"
