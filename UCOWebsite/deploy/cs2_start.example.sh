#!/bin/bash
# EXAMPLE start script for the CS2 server, in the shape tools/uco_update.py needs (UCO_START):
#   cs2_start.sh           starts the server       cs2_start.sh --stop    stops it and waits
# Run by the game user, never by root. Change the paths, the port and the map.
# The RCON password is new at every start and goes into a file only the game user can read (UCO_RCON_PW).
set -u
HOME_DIR=/home/cs2
G="$HOME_DIR/cs2/game"
PORT=27015
if [ "${1:-}" = "--stop" ]; then
    tmux kill-session -t cs2 2>/dev/null
    for _ in $(seq 1 20); do pgrep -f "$G/bin/linuxsteamrt64/cs2" >/dev/null || break; sleep 1; done
    exit 0
fi
pgrep -f "$G/bin/linuxsteamrt64/cs2" >/dev/null && { echo "already running"; exit 1; }
PW=$(head -c 64 /dev/urandom | tr -dc 'a-z0-9' | head -c 24)
( umask 077; printf '%s' "$PW" > "$HOME_DIR/rcon_pw.txt" )
TOK=""   # your Steam game server token, one line in gslt.txt (chmod 600)
[ -s "$HOME_DIR/gslt.txt" ] && TOK="+sv_setsteamaccount $(tr -dc 'A-Za-z0-9' < "$HOME_DIR/gslt.txt")"
# every CS2 update writes a new gameinfo.gi WITHOUT the Metamod line: put it back before the start
grep -q 'csgo/addons/metamod' "$G/csgo/gameinfo.gi" || \
    sed -i -E '0,/^(\t+)Game\tcsgo\r?$/s//\1Game\tcsgo\/addons\/metamod\n&/' "$G/csgo/gameinfo.gi"
cd "$G" || exit 1
tmux new-session -d -s cs2 "./cs2.sh -dedicated -condebug -port $PORT $TOK +rcon_password $PW +map ${1:-de_dust2}"
echo "starting on port $PORT"
