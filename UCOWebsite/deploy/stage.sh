#!/bin/bash
# UCO website - STAGING test on the server (never touches the live tables of the site's database except reading a copy).
#   Database = the live config.php's db name; UCO_DB=<name> bash deploy/stage.sh make = another
#   bash deploy/stage.sh make     copy uc_* tables of that database into ucoweb_stage, test player 70001 ($1000,
#                                 "on the server")
#   bash deploy/stage.sh run      php -S 127.0.0.1:8090 as www-data with dev_login (open it through an SSH tunnel:
#                                 ssh -L 8091:127.0.0.1:8090 root@<server>), heartbeat keeps 70001 "on the server";
#                                 1 h max
#   bash deploy/stage.sh drop     drop ucoweb_stage + its grants (leave nothing behind)
#   UCO_STAGE_SRC=<uploaded UCOWebsite/site> bash deploy/stage.sh make = test NEW code before it goes live: app + public
#   copied to /var/www/ucoweb_stage/code with the live built data (app/data) and generated pictures; run uses it too
#   push (live page socket): staging runs its own push server on 127.0.0.1:8097 (ws) / 8098 (udp), the page connects
#   to ws://127.0.0.1:8093/ws -> tunnel also -L 8093:127.0.0.1:8097
# Test player sign-in: http://127.0.0.1:8091/devlogin?id=76561197960335729&offline=1
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
DST=/var/www/ucoweb
STG=/var/www/ucoweb_stage
code_dir() { if [ -d "$STG/code/app" ]; then echo "$STG/code"; else echo "$DST"; fi; }
case "${1:-}" in
make)
    DB="${UCO_DB:-$(php -r '$c = require "/var/www/ucoweb/app/config.php"; echo $c["db"]["name"] ?? "";')}"
    DB="${DB:-uco}"
    [[ "$DB" =~ ^[A-Za-z0-9_]{1,64}$ ]] && [ "$DB" != ucoweb_stage ] || { echo "bad database name: $DB"; exit 1; }
    mariadb -e "DROP DATABASE IF EXISTS ucoweb_stage; CREATE DATABASE ucoweb_stage CHARACTER SET utf8mb4"
    mariadb-dump --single-transaction --skip-lock-tables "$DB" uc_players uc_items ucs_equip uc_market uc_log uc_activity uc_pending uc_wq_applied | mariadb ucoweb_stage
    for H in localhost 127.0.0.1; do mariadb -e "GRANT SELECT, INSERT, UPDATE, DELETE ON \`ucoweb_stage\`.* TO 'ucoweb'@'$H'"; done
    rm -rf "${STG:?}/var"; mkdir -p "$STG/var"   # always new: root's own folder until the chown below (an old one = www-data's)
    if [ -n "${UCO_STAGE_SRC:-}" ]; then
        rm -rf "$STG/code"; mkdir -p "$STG/code"
        cp -a "$UCO_STAGE_SRC/app" "$UCO_STAGE_SRC/public" "$STG/code/"
        [ -d "$UCO_STAGE_SRC/bin" ] && cp -a "$UCO_STAGE_SRC/bin" "$STG/code/"
        cp -a "$DST/app/data/." "$STG/code/app/data/"      # the live data built from the game's configs
        cp -an "$DST/public/." "$STG/code/public/"         # generated pictures the new copy does not ship
        rm -f "$STG/code/app/config.php"
        chown -R root:root "$STG/code"; chmod -R u=rwX,go=rX "$STG/code"
    fi
    CODE="$(code_dir)"
    php -r '$c = require "/var/www/ucoweb/app/config.php"; $c["db"]["name"] = "ucoweb_stage"; $c["dev_login"] = true;
        $c["base_url"] = "http://127.0.0.1:8091"; $c["var_dir"] = "/var/www/ucoweb_stage/var"; $c["debug"] = 2;
        $c["push"] = ["url" => "ws://127.0.0.1:8093/ws", "udp_port" => 8098, "secret_file" => "/var/www/ucoweb_stage/var/push_secret"];
        file_put_contents("/var/www/ucoweb_stage/config.php", "<?php\nreturn " . var_export($c, true) . ";\n");'
    chown root:www-data "$STG/config.php"; chmod 640 "$STG/config.php"
    UCOW_CONFIG="$STG/config.php" UCOW_SCHEMA_ROOT=1 php -r 'require "'"$CODE"'/app/bootstrap.php"; Db::ensureSchemaAsRoot("ucoweb_stage");'
    [ -f "$HERE/../tools/push_server.py" ] && install -m 644 "$HERE/../tools/push_server.py" "$STG/push_server.py"
    [ -s "$STG/var/push_secret" ] || openssl rand -hex 32 > "$STG/var/push_secret"
    chown -R www-data:www-data "$STG/var"
    NOW=$(date +%s)
    mariadb ucoweb_stage -e "INSERT INTO uc_players (account_id, name, balance, created, last_seen) VALUES (70001, 'StageTester', 1000, $NOW, $NOW)
        ON DUPLICATE KEY UPDATE balance = 1000; INSERT INTO ucw_online (account_id, server, name, flags, team, joined, seen)
        VALUES (70001, 'stage', 'StageTester', '', 2, $NOW, $NOW) ON DUPLICATE KEY UPDATE seen = $NOW"
    echo "staging made" ;;
run)
    cd "$(code_dir)"
    [ -f "$STG/push_server.py" ] && (timeout 3600 runuser -u www-data -- python3 -I "$STG/push_server.py" --secret "$STG/var/push_secret"         --ws-port 8097 --udp-port 8098 >"$STG/push.log" 2>&1 &)
    (timeout 3600 bash -c 'while :; do mariadb ucoweb_stage -e "UPDATE ucw_online SET seen = UNIX_TIMESTAMP() WHERE server = '"'"'stage'"'"' AND seen > 0"; sleep 10; done' >/dev/null 2>&1 &)
    exec timeout 3600 runuser -u www-data -- env UCOW_CONFIG="$STG/config.php" php -S 127.0.0.1:8090 -t public public/index.php ;;
drop)
    pkill -f 'php -S 127.0.0.1:8090' || true
    pkill -f 'ucw_online SET seen' || true
    pkill -f '[u]coweb_stage/push_server.py' || true
    for H in localhost 127.0.0.1; do mariadb -e "REVOKE ALL PRIVILEGES ON \`ucoweb_stage\`.* FROM 'ucoweb'@'$H'" 2>/dev/null || true; done
    mariadb -e "DROP DATABASE IF EXISTS ucoweb_stage"
    rm -rf "$STG"
    echo "staging dropped" ;;
*) echo "usage: stage.sh make|run|drop"; exit 1 ;;
esac
