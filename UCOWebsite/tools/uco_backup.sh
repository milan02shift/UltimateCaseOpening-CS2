#!/bin/bash
# UCO database backup. Runs as root from ucoweb-backup.timer, every 6 hours
# (deploy/backup_install.sh <database> [more databases]). By hand:  uco_backup.sh <database> [more]
# - mariadb-dump --single-transaction: one consistent moment of all InnoDB tables, the game and the site go on writing
# - a file counts only when it is whole (gzip ok + "Dump completed" at its end); it is written as .part first
# - the first good one of a day (a big one: of a week) is RESTORED into a database of its own (uco_backup_check, made and
#   dropped here) and the table count + the money tables are read there: a backup nobody ever restored is not a backup
# - kept: everything of the last 7 days, then one a day, 30 days. Only its own files in DIR are ever deleted
# - root only (0600 / 0700): the files hold every player's data. No password anywhere (unix socket login of root)
# Bring one back (into a NEW database, never over the live one; then look at it, then decide):
#   mariadb -e "CREATE DATABASE uco_restored CHARACTER SET utf8mb4"; zcat FILE | mariadb uco_restored
set -uo pipefail
DIR="${UCO_BACKUP_DIR:-/var/backups/uco_db}"
CHECK=uco_backup_check
MINFREE_MB=2048
# another MariaDB on this machine: UCO_BACKUP_SOCKET=/path/to.sock (an environment MYSQL_UNIX_PORT loses against my.cnf)
SOCK=(); [ -n "${UCO_BACKUP_SOCKET:-}" ] && SOCK=("--socket=$UCO_BACKUP_SOCKET")
sql() { command mariadb "${SOCK[@]}" "$@"; }
say() { echo "$(date '+%F %T') $*"; }
[ "$(id -u)" = 0 ] || { echo "run as root"; exit 1; }
[ $# -ge 1 ] || { echo "usage: $0 <database> [more databases]"; exit 1; }
umask 077
install -d -m 700 -o root -g root "$DIR"
exec 9>"$DIR/.lock"; flock -n 9 || { say "another backup is running"; exit 0; }
[ "$(df -Pm "$DIR" | awk 'NR==2 {print $4}')" -ge "$MINFREE_MB" ] || { say "ERROR less than $MINFREE_MB MB free - no backup made"; exit 1; }
bad=0
for db in "$@"; do
    [[ "$db" =~ ^[A-Za-z0-9_]{1,48}$ && "$db" != "$CHECK" ]] || { say "ERROR bad database name"; bad=1; continue; }
    f="$DIR/${db}_$(date +%Y%m%d_%H%M%S).sql.gz"
    rm -f "$DIR/${db}"_*.part
    if ! mariadb-dump "${SOCK[@]}" --single-transaction --quick --routines --triggers --events "$db" | gzip -6 > "$f.part" \
        || ! gzip -t "$f.part" || ! zcat "$f.part" | tail -n 3 | grep -q "Dump completed"; then
        say "ERROR $db: the dump is not whole"; rm -f "$f.part"; bad=1; continue
    fi
    sync "$f.part"; mv "$f.part" "$f"
    note=""
    # once a day; a big one (over 20 MB packed = minutes of work for the database) once a week
    days=0; [ "$(stat -c %s "$f")" -gt 20000000 ] && days=6
    done_at=$(ls "$DIR/" -A | sed -nE "s/^\.checked_${db}_([0-9]{8})$/\1/p" | sort | tail -n 1)
    if [ -z "$done_at" ] || [ "$done_at" -lt "$(date -d "-$days day" +%Y%m%d)" ]; then
        sql -e "DROP DATABASE IF EXISTS $CHECK; CREATE DATABASE $CHECK CHARACTER SET utf8mb4"
        want=$(sql -N -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = '$db'")
        if zcat "$f" | sql "$CHECK" && have=$(sql -N -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = '$CHECK'") \
            && [ "$want" = "$have" ] && [ "$have" -gt 0 ]; then
            p=$(sql -N "$CHECK" -e "SELECT CONCAT(', players ', COUNT(*), ', money ', COALESCE(SUM(balance), 0)) FROM uc_players" 2>/dev/null)
            note="restore test ok ($have tables$p)"
            rm -f "$DIR/.checked_${db}_"*; touch "$DIR/.checked_${db}_$(date +%Y%m%d)"
        else
            say "ERROR $db: restore test failed ($(basename "$f"), tables ${have:-?} of $want)"; bad=1
        fi
        sql -e "DROP DATABASE IF EXISTS $CHECK"
    fi
    say "$db $(basename "$f") $(stat -c %s "$f") bytes $note"
    # 7 days: all; older: the first of each day; over 30 days: gone
    last=""
    for old in $(ls "$DIR" | grep -E "^${db}_[0-9]{8}_[0-9]{6}\.sql\.gz$" | sort); do
        d="${old#"${db}_"}"; d="${d%%_*}"
        age=$(( ($(date -d "$(date +%Y%m%d)" +%s) - $(date -d "$d" +%s)) / 86400 ))
        if [ "$age" -gt 30 ] || { [ "$age" -gt 7 ] && [ "$d" = "$last" ]; }; then rm -f "$DIR/$old"; fi
        last="$d"
    done
done
exit $bad
