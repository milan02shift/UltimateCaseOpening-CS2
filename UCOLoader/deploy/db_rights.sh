#!/bin/bash
# UCO loader - exact database rights for a game server's user (author mln&Clody). As root on the
# database machine, after the website's deploy/install.sh and after every website update that brings new tables:
#   bash db_rights.sh <database> <user> [host] [--dry]        e.g.  bash db_rights.sh uco uco_server1 localhost
# - the user must exist already (CREATE USER ... - give EVERY game server its own user and password)
# - gives exactly what the loader uses (the list below) and takes everything else in THIS database away from that user;
#   first gives, then takes: a running server does not notice. Other databases and users are not touched
# - no DELETE on players, items or the money log, nothing at all on market, trade items, coupons, Discord settings ...
# What stays possible with a stolen game server password: that server's job itself (money, items, the admin letters in
# ucw_online). So the password file UCOLoader.json = chmod 600, owner = the game user.
set -euo pipefail
DRY=0; ARGS=()
for a in "$@"; do if [ "$a" = --dry ]; then DRY=1; else ARGS+=("$a"); fi; done
DB="${ARGS[0]:?database}"; U="${ARGS[1]:?user}"; H="${ARGS[2]:-localhost}"
[[ "$DB" =~ ^[A-Za-z0-9_]{1,64}$ && "$U" =~ ^[A-Za-z0-9_]{1,80}$ && "$H" =~ ^[A-Za-z0-9_.:%-]{1,255}$ ]] || { echo "bad name"; exit 1; }
[ "$U" != root ] || { echo "not for root"; exit 1; }
sql() { mariadb -N -B -e "$1"; }
[ "$(sql "SELECT COUNT(*) FROM mysql.user WHERE user = '$U' AND host = '$H'")" = 1 ] || { echo "no user $U@$H"; exit 1; }
declare -A NEED=(
    [uc_players]="SELECT,INSERT,UPDATE"   [uc_items]="SELECT,INSERT,UPDATE"      [uc_log]="INSERT"
    [uc_xp]="SELECT,INSERT,UPDATE"        [uc_activity]="SELECT,INSERT,UPDATE"   [uc_wq_applied]="SELECT,INSERT,DELETE"
    [ucs_equip]="SELECT"                  [uc_care]="INSERT"                     [uc_care_gift]="SELECT,UPDATE"
    [uc_care_unique]="INSERT"             [ucw_announce]="SELECT,INSERT"         [ucw_cslo]="SELECT,INSERT,UPDATE"
    [ucw_online]="SELECT,INSERT,UPDATE"   [ucw_server]="SELECT,INSERT,UPDATE"    [ucw_sync]="SELECT,INSERT,UPDATE"
    [ucw_meta]="SELECT,INSERT,UPDATE"     [ucw_group]="SELECT"                   [ucw_trade]="SELECT,UPDATE"
    [ucw_ref]="SELECT"                    [ucw_ref_match]="SELECT,INSERT"        [ucw_dc_ref]="SELECT"
    [ucw_dc_ref_match]="SELECT,INSERT"    [ucw_dc_link]="SELECT"                 [ucw_dc_code]="SELECT,INSERT,DELETE"
    [ucw_dc_typed]="INSERT"
)
run() { echo "$1"; [ "$DRY" = 1 ] || sql "$1"; }
for t in $(printf '%s\n' "${!NEED[@]}" | sort); do
    if [ "$(sql "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = '$DB' AND table_name = '$t'")" = 1 ]; then
        run "GRANT ${NEED[$t]} ON \`$DB\`.\`$t\` TO '$U'@'$H'"
    else
        echo "-- no table $t (older website) - skipped"
    fi
done
# a grant on the whole database (GRANT ... ON db.*) would make the list above useless
if [ "$(sql "SELECT COUNT(*) FROM mysql.db WHERE db = '$DB' AND user = '$U' AND host = '$H'")" != 0 ]; then
    run "REVOKE ALL PRIVILEGES, GRANT OPTION ON \`$DB\`.* FROM '$U'@'$H'"
fi
while IFS=$'\t' read -r t have; do
    extra=""
    for p in ${have//,/ }; do [[ ",${NEED[$t]:-}," == *",${p^^},"* ]] || extra="$extra,${p^^}"; done
    [ -z "$extra" ] || run "REVOKE ${extra#,} ON \`$DB\`.\`$t\` FROM '$U'@'$H'"
done < <(sql "SELECT table_name, REPLACE(table_priv, ' ', '_') FROM mysql.tables_priv WHERE db = '$DB' AND user = '$U' AND host = '$H' AND table_priv <> ''")
[ "$(sql "SELECT COUNT(*) FROM mysql.global_priv WHERE user = '$U' AND host = '$H' AND COALESCE(JSON_VALUE(priv, '\$.access'), 0) <> 0")" = 0 ] \
    || echo "WARNING: $U@$H has rights on the WHOLE database server (GRANT ... ON *.*) - look at: SHOW GRANTS FOR '$U'@'$H'"
[ "$DRY" = 1 ] && echo "-- dry run, nothing changed" || echo "done: $U@$H on $DB"
