#!/usr/bin/env python3
"""
UCO catalog auto-update (CS2 only). Author: mln&Clody

Installed by deploy/update_install.sh into /opt/ucoweb/update (root-owned) and run as root every hour by the systemd
Installed by deploy/update_install.sh into /opt/ucoweb/update (root-owned) and run as root every hour by the systemd
timer ucoweb-update.timer:   python3 -I /opt/ucoweb/update/uco_update.py [--force] [--prices] [--no-steam] [--dry] [--allow-gone]
  1. CS2 update? steamcmd app_info (as the game user) public buildid vs steamapps/appmanifest_730.acf.
  2. New CS2 build: only while NO human is on the game server (rcon status). Humans on -> "waiting", next hour again.
     Empty -> CS2 stopped, steamcmd app_update 730, (build + deploy below), CS2 started again (if it was running).
  3. Once a day (first run after PRICE_HOUR), as the game user: fresh price lists (prices.csgotrader.app) into
     STATE/prices. ONLY items newer than the base price lists get a price - an old item keeps exactly its price.
  4. Build as the game user (never root) into STATE/stage: items_game / english / picture list out of the game's own
     pak01_dir.vpk -> cs2catalog.py (loader TSVs) + build_data.py (site data + loader uco_items / uco_rules) +
     cs2_pics.py (ONLY the new pictures). A new case whose knife / glove list the game does not hold (it lives on
     Valve's servers) -> CSGO-API (ByMykel) crates.json by the case defindex -> STATE/rare_lists.json, built again.
     Still unknown -> the report says so (the case is there without knives / gloves until it is known).
  5. Compare with the live site: new / gone items, new cases, new prices, new pictures. Nothing changed -> nothing sent.
  6. Checks: php -l every data file, items >= 98 % of before, no case gone + uco_pack.py: where every new item went and
     the catalog rules over the whole catalog. A check fails -> NOTHING is deployed, the report says which rule.
  7. Deploy (root): backup to BACKUPS/<time> (last 5 kept), data files -> SITE/app/data (temp + rename), new pictures
     -> SITE/public, loader TSVs that the plugin already has -> its catalog folder (copied AS the game user: its own
     folder), php-fpm reload. The game loader reads its catalog when it loads: CS2 restart, or
     "css_plugins reload UCOLoader" while the server is empty. Then the plugin's tables as one zip for the OTHER game
     servers -> SITE/app/data/pack/UCOLoader_catalog.zip (Admin panel -> Catalog updates -> the download button).
  8. Report -> SITE/app/data/updates.json (website Admin panel -> Catalog updates, newest first), log LOG.
The whole way of an item into the plugin, kind by kind, with the catalog rules: PACKING.md next to this file's source.
SAFETY: the game server runs as the game user, so STATE, the stage and the game folder are untrusted for root.
Everything that writes there runs AS the game user (steamcmd, price lists, build, pictures, loader TSVs); root never
writes, chowns or follows a link there. Root keeps its own state in ROOT_STATE and reads the game user's files only
through safe_read() (no symlink anywhere on the path, a plain file with one name, owner checked, size cap). Every name
in result.json must match a strict pattern, every PHP data file must be pure generated data (php_literal(): arrays /
strings / numbers only, nothing that runs), every new picture a real WebP / a clean SVG, and root does the item / case
checks again on what it read itself. Paths (UCO_*) must be real folders, not links.
--force = build + compare + deploy now (no CS2 update needed), --prices = fetch the price lists now,
--no-steam = no steamcmd at all, --dry = build + compare + report only (nothing deployed, server untouched),
--allow-gone = cases may disappear (ONLY for a change you want; check first in uc_items / uc_market that
nobody owns or sells one of them - the report still lists them).
--allow-prices = old items may change their price (ONLY for a price change you want).
Internal (run as the game user by the root step, refused as root): --stage <dir> = the build step,
--prices-step = the price lists, --tsv-install <dir> <file.tsv>... = the new loader TSVs into its catalog folder,
--seen-ok <dir> = the game's list of things this run has shown (the next run reports only newer ones).
"""
import gzip
import io
import json
import os
import re
import shutil
import socket
import stat
import struct
import subprocess
import sys
import tempfile
import time
import urllib.request
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ENV = os.environ.get
GAME_ROOT = ENV("UCO_GAME_ROOT", "/home/cs2/cs2")            # steamcmd force_install_dir
GAME_USER = ENV("UCO_GAME_USER", "cs2")
SITE = ENV("UCO_SITE", "/var/www/ucoweb")
STATE = ENV("UCO_STATE", "/home/cs2/uco_update")              # work folder, owned by GAME_USER
ROOT_STATE = ENV("UCO_ROOT_STATE", "/var/lib/uco_update")     # root's own state.json (0700) - never in STATE
START = ENV("UCO_START", "/home/cs2/cs2_start.sh")            # "<START>" starts CS2, "<START> --stop" stops it
RCON_PW = ENV("UCO_RCON_PW", "/home/cs2/rcon_pw.txt")
RCON_PORT = int(ENV("UCO_RCON_PORT", "27015"))
STEAMCMD = ENV("UCO_STEAMCMD", "/usr/games/steamcmd")
BACKUPS = ENV("UCO_BACKUPS", "/var/backups/uco_catalog")
LOG = ENV("UCO_LOG", "/var/log/uco_update.log")
PRICE_HOUR = 6
KEEP_BACKUPS = 5
KEEP_REPORTS = 40
VPK = os.path.join(GAME_ROOT, "game", "csgo", "pak01_dir.vpk")
MANIFEST = os.path.join(GAME_ROOT, "steamapps", "appmanifest_730.acf")
PLUGIN_CAT = os.path.join(GAME_ROOT, "game", "csgo", "addons", "counterstrikesharp", "plugins", "UCOLoader", "catalog")
DATA_FILES = ("activity.php", "cases.php", "catalog.php", "items.php", "paints.php", "pics.txt", "pools.php",
              "prices.php", "souvenir.php", "unique.php", "weapons.php")
PRICE_URL = "https://prices.csgotrader.app/latest/{}.json"
MARKETS = ("bitskins", "buff163", "csfloat", "csgoempire", "csgotm", "csmoney", "skinport", "youpin")
CRATES_URL = "https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/crates.json"
UA = "uco-catalog-update/1.0"
TYPE_NAMES = {0: "Skins / knives", 1: "Gloves", 2: "Agents", 3: "Stickers", 4: "Music kits", 5: "Pins / coins",
              6: "Patches", 7: "Graffiti", 8: "Cases", 9: "Charms"}
# names root accepts from result.json (written by the game user): fullmatch only, no "..", no "/" at the start
PIC_NAME = re.compile(r"img/econ/(?:[A-Za-z0-9_][A-Za-z0-9_.-]{0,120}/){0,8}[A-Za-z0-9_][A-Za-z0-9_.-]{0,160}\.(?:webp|svg)")
PICS_LINE = re.compile(r"[^\t\r\n]{1,400}\t" + PIC_NAME.pattern)            # one line of pics.txt
TSV_NAME = re.compile(r"[a-z0-9_]{1,64}\.tsv")
PACK = os.path.join("app", "data", "pack", "UCOLoader_catalog.zip")     # under SITE; never in public/
PACK_HOWTO = """UCO - new CS2 items for ANOTHER game server
CS2 build {build}, made {when} (UTC)

1. The game server must have the same CS2 update.
2. Drag the folder "addons" over game/csgo on the server and say yes to "replace". Only the plugin's item tables
   (catalog/*.tsv) are inside: no config, no password, nothing of yours is changed.
3. When nobody is on the server: css_plugins reload UCOLoader   (or restart the server).

The website and the database are shared, they already have the new items. Without this step the server still works, but
it does not drop the new items and can not show them on players.
"""
DATA_NAME = re.compile("|".join(re.escape(f) for f in DATA_FILES))
O_NOFOLLOW = getattr(os, "O_NOFOLLOW", 0)      # Linux; 0 only on Windows (tests) - main() refuses to run without it
O_DIRECTORY = getattr(os, "O_DIRECTORY", 0)


def log(msg):
    line = time.strftime("%Y-%m-%d %H:%M:%S ") + msg
    print(line, flush=True)


def run(cmd, user=None, timeout=3600, check=True, quiet=False):
    """a command (list); user = run it as that user (sudo -H, clean environment). Returns its output text."""
    name = os.path.basename(cmd[2] if cmd[1:2] == ["-I"] else cmd[0])
    if user:   # sudo drops the environment: the UCO_* paths of the service go along (same folders on both sides)
        keep = [f"{k}={v}" for k, v in sorted(os.environ.items()) if k.startswith("UCO_")]
        cmd = ["sudo", "-H", "-u", user, "--", "env", "PYTHONDONTWRITEBYTECODE=1", "LANG=C.UTF-8"] + keep + cmd
    r = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=timeout)
    out = r.stdout.decode("utf-8", "replace")
    if not quiet:
        for ln in out.splitlines()[-40:]:
            print("    " + ln)
    if check and r.returncode != 0:
        raise RuntimeError(f"{name} failed ({r.returncode})")
    return out


def fetch(url, timeout=120):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "gzip"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        b = r.read()
        if r.headers.get("Content-Encoding") == "gzip" or b[:2] == b"\x1f\x8b":
            b = gzip.decompress(b)
    return b


def read_json(path, default):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return default


def write_json(path, data, indent=None):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        json.dump(data, f, indent=indent, ensure_ascii=False)
    os.replace(tmp, path)


# ------------------------------------------------------------------ root <-> the game user's files (never trusted)

def game_uid():
    return __import__("pwd").getpwnam(GAME_USER).pw_uid


def open_nofollow(path, flags):
    """open path WITHOUT following a symlink anywhere on it (every folder from / down, and the last part): the game
    user owns STATE and the game folder and could put a link there (-> /etc/shadow, /root ...). -> fd"""
    if not (O_NOFOLLOW and O_DIRECTORY):
        raise RuntimeError("no O_NOFOLLOW on this system")
    parts = [p for p in os.path.abspath(path).split("/") if p]
    fd = os.open("/", os.O_RDONLY | O_DIRECTORY)
    for i, p in enumerate(parts):
        try:
            nfd = os.open(p, (flags if i == len(parts) - 1 else os.O_RDONLY | O_DIRECTORY) | O_NOFOLLOW, dir_fd=fd)
        finally:
            os.close(fd)
        fd = nfd
    return fd


def safe_read(path, uids, limit):
    """root: bytes of a file the game user controls - no link on the path, a regular file (no FIFO / device) with ONE
    name (no hard link), owner in uids, at most limit bytes. Else OSError / RuntimeError. Checks run on the bytes read
    here, so a file changed later can not slip past them."""
    fd = open_nofollow(path, os.O_RDONLY | os.O_NONBLOCK | os.O_NOCTTY)
    try:
        s = os.fstat(fd)
        if not stat.S_ISREG(s.st_mode) or s.st_nlink != 1 or s.st_uid not in uids or s.st_size > limit:
            raise RuntimeError(f"{path}: not a plain file of {GAME_USER} (link / owner / size) - refused")
        out, n = [], 0
        while True:
            b = os.read(fd, 1 << 20)
            if not b:
                break
            n += len(b)
            if n > limit:
                raise RuntimeError(f"{path}: too big - refused")
            out.append(b)
        return b"".join(out)
    finally:
        os.close(fd)


def make_game_dir(path, uid, gid):
    """root: make the game user's work folder if it is missing. An existing one is never touched (its owner may have
    swapped it for a link); made through the parent's fd, chown never follows a link."""
    parent, name = os.path.split(os.path.abspath(path))
    fd = open_nofollow(parent, os.O_RDONLY | O_DIRECTORY)
    try:
        try:
            os.mkdir(name, 0o755, dir_fd=fd)
        except FileExistsError:
            return
        os.chown(name, uid, gid, dir_fd=fd, follow_symlinks=False)
    finally:
        os.close(fd)


def inside(base, rel):
    """base + a checked relative name ("a/b.webp"); never outside base"""
    p = os.path.normpath(os.path.join(base, *rel.split("/")))
    if not p.startswith(os.path.normpath(base) + os.sep):
        raise RuntimeError(f"{rel}: outside {base}")
    return p


def put_file(dst, data):
    """root: data -> dst (root:root 0644) through a fresh temp file (O_EXCL, no link) + rename. Only into root's own
    folders (SITE, BACKUPS), never into a folder of the game user."""
    d = os.path.dirname(dst)
    if not os.path.isdir(d):
        os.makedirs(d, exist_ok=True)
        os.chmod(d, 0o755)
    fd, tmp = tempfile.mkstemp(prefix=".uco_", dir=d)
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
            os.fchmod(f.fileno(), 0o644)
            os.fchown(f.fileno(), 0, 0)
        os.replace(tmp, dst)
    except BaseException:
        try:
            os.unlink(tmp)
        except OSError:
            pass
        raise


PHP_HEAD = re.compile(r"<\?php\n(?://[^\r\n]*\n)*return ")
PHP_TOKEN = re.compile(r"[ \t\r\n]*(?:([\[\],])|(=>)|'((?:[^'\\]|\\.)*)'|(-?[0-9]+(?:\.[0-9]+)?(?:[eE][-+]?[0-9]+)?)"
                       r"|(true|false|null)(?![A-Za-z0-9_\x80-\U0010ffff]))", re.S)


def php_literal(text):
    """the value of a generated data file (build_data.py write(): "<?php", "// ..." lines, "return", ONE literal made of
    [ ] , => single-quoted strings, numbers, true / false / null, then ";"). Anything else - a variable, a call, a
    constant, "?>", a second statement - -> ValueError, so nothing the game user wrote can run as PHP on the site."""
    m = PHP_HEAD.match(text)
    if not m or "?>" in m.group(0):
        raise ValueError("no generated data header")

    def tok(pos):
        t = PHP_TOKEN.match(text, pos)
        if not t:
            raise ValueError(f"not data at char {pos}")
        return t

    def value(pos, depth):
        t = tok(pos)
        if t.group(3) is not None:
            return re.sub(r"\\([\\'])", r"\1", t.group(3)), t.end()
        if t.group(4) is not None:
            n = t.group(4)
            return (float(n) if "." in n or "e" in n.lower() else int(n)), t.end()
        if t.group(5):
            return {"true": True, "false": False, "null": None}[t.group(5)], t.end()
        if t.group(1) != "[" or depth > 32:
            raise ValueError(f"not data at char {t.start()}")
        t2 = tok(t.end())
        if t2.group(1) == "]":
            return [], t2.end()
        items, keyed, pos = [], None, t.end()
        while True:
            v, pos = value(pos, depth + 1)
            t2, k = tok(pos), None
            if t2.group(2):
                if isinstance(v, bool) or not isinstance(v, (str, int)):
                    raise ValueError(f"bad key at char {t2.start()}")
                k = v
                v, pos = value(t2.end(), depth + 1)
                t2 = tok(pos)
            if keyed is None:
                keyed = k is not None
            elif keyed != (k is not None):
                raise ValueError(f"mixed array at char {t2.start()}")
            items.append((k, v))
            if t2.group(1) == "]":
                return (dict(items) if keyed else [x for _, x in items]), t2.end()
            if t2.group(1) != ",":
                raise ValueError(f"not data at char {t2.start()}")
            pos = t2.end()

    val, pos = value(m.end(), 0)
    if not re.fullmatch(r"[ \t\r\n]*;[ \t\r\n]*", text[pos:]):
        raise ValueError(f"something after the data at char {pos}")
    return val


SVG_BAD = re.compile(r"<\s*(?:[A-Za-z0-9_.-]+:)?(?:script|foreignObject|iframe|embed|object|animate\w*|set|handler)\b"
                     r"|<!|<\?|javascript:|\bon[a-z]+\s*=|href\s*=(?!\s*[\"']?(?:#|data:image/(?:png|jpeg|webp|gif);base64,))",
                     re.I)


def pic_ok(name, b):
    """a new picture is a real WebP, or an SVG with nothing that can run when it is opened on its own"""
    if name.endswith(".webp"):
        return len(b) > 12 and b[:4] == b"RIFF" and b[8:12] == b"WEBP"
    try:
        s = b.decode("utf-8")
    except UnicodeDecodeError:
        return False
    return s.startswith("<svg") and not SVG_BAD.search(s)


def read_result(st_dir, uid):
    """result.json of the build (the game user wrote it): only the known fields, right types, short texts; a bad file
    name anywhere = the whole result refused"""
    def txt(x, n=300):
        return [v[:n] for v in x[:200] if isinstance(v, str)] if isinstance(x, list) else []

    def num(x):
        return x if isinstance(x, int) and not isinstance(x, bool) and 0 <= x < 10 ** 9 else 0

    def names(x, rx, most):
        x = x if x is not None else []
        if not isinstance(x, list) or len(x) > most or not all(isinstance(v, str) and rx.fullmatch(v) for v in x):
            raise ValueError("a file name in result.json is not one the build makes")
        return sorted(set(x))

    def money(x):
        return round(float(x), 2) if isinstance(x, (int, float)) and not isinstance(x, bool) and 0 <= x < 10 ** 8 else 0

    def items(x):
        return [{"k": v["k"][:64], "n": v["n"][:200], "t": num(v["t"])} | (   # w = where it went, p = its price (uco_pack.py)
                    {"w": v["w"][:200], "p": money(v.get("p"))} if isinstance(v.get("w"), str) else {})
                for v in (x if isinstance(x, list) else [])[:50000]
                if isinstance(v, dict) and isinstance(v.get("k"), str) and isinstance(v.get("n"), str) and isinstance(v.get("t"), int)]

    try:
        r = json.loads(safe_read(os.path.join(st_dir, "result.json"), (uid,), 32 << 20))
        r = r if isinstance(r, dict) else {}
        out = {"ok": r.get("ok") is True, "errors": txt(r.get("errors")), "need": txt(r.get("need")),
               "new": items(r.get("new")), "gone": items(r.get("gone")), "cases_new": txt(r.get("cases_new"), 200),
               "look": txt(r.get("look"), 400), "moved": txt(r.get("moved"), 400),
               "rare_added": txt(r.get("rare_added"), 200), "pics": names(r.get("pics"), PIC_NAME, 200000),
               "changed": names(r.get("changed"), DATA_NAME, len(DATA_FILES)), "tsv": names(r.get("tsv"), TSV_NAME, 100)}
        out.update({k: num(r.get(k)) for k in ("priced", "count_old", "count_new", "seconds", "pics_skipped", "rules")})
        return out
    except (OSError, ValueError, RuntimeError) as e:
        return {"ok": False, "errors": [f"result.json refused ({e})"]}


def load_state(path, uid):
    """root's own state; the first time, the known values of the old STATE/state.json (read without links, only
    these keys and types)"""
    st = read_json(path, None)
    if isinstance(st, dict):
        return st
    st = {}
    try:
        old = json.loads(safe_read(os.path.join(STATE, "state.json"), (0, uid), 1 << 16))
    except (OSError, ValueError, RuntimeError):
        old = {}
    for k, v in (old.items() if isinstance(old, dict) else []):
        if (k in ("retry", "loader_pending") and isinstance(v, bool)) or \
                (k in ("prices_day", "waiting_for") and isinstance(v, str) and re.fullmatch(r"[0-9-]{0,20}", v)):
            st[k] = v
    return st


# ------------------------------------------------------------------ game server (rcon, start / stop)

def rcon(cmd):
    """one command on the game server; None = server not answering"""
    try:   # the game user's file, sent to a port the game user listens on: never through a link (-> a root secret)
        pw = safe_read(RCON_PW, (game_uid(),), 4096).decode("utf-8").strip()
    except (OSError, RuntimeError, KeyError, UnicodeDecodeError):
        return None

    def pkt(i, t, body):
        b = body.encode("utf-8") + b"\x00\x00"
        return struct.pack("<iii", len(b) + 8, i, t) + b

    def recv(s):
        hdr = b""
        while len(hdr) < 4:
            c = s.recv(4 - len(hdr))
            if not c:
                raise ConnectionError("closed")
            hdr += c
        n = struct.unpack("<i", hdr)[0]
        data = b""
        while len(data) < n:
            c = s.recv(n - len(data))
            if not c:
                raise ConnectionError("closed")
            data += c
        i, t = struct.unpack("<ii", data[:8])
        return i, t, data[8:-2].decode("utf-8", "replace")

    try:
        s = socket.create_connection(("127.0.0.1", RCON_PORT), timeout=10)
        s.sendall(pkt(1, 3, pw))
        while True:
            i, t, _ = recv(s)
            if t == 2:
                if i == -1:
                    return None
                break
        s.sendall(pkt(10, 2, cmd))
        out, end = [], time.time() + 4
        s.settimeout(0.8)
        while time.time() < end:
            try:
                i, t, body = recv(s)
            except socket.timeout:
                if out:
                    break
                continue
            except ConnectionError:
                break
            if i == 10:
                out.append(body)
        s.close()
        return "".join(out)
    except OSError:
        return None


def humans():
    """humans on the game server, None = the server is not running / not answering"""
    st = rcon("status")
    if st is None:
        return None
    m = re.search(r"players\s*:\s*(\d+) humans", st)
    return int(m.group(1)) if m else 0


def server_stop():
    run(["bash", "-lc", f"'{START}' --stop"], user=GAME_USER, timeout=120)


def server_start():
    run(["bash", "-lc", f"'{START}'"], user=GAME_USER, timeout=120)
    for _ in range(60):
        time.sleep(5)
        pl = rcon("css_plugins list")
        if pl and "UCOLoader" in pl:
            return True
    return False


def loader_reload():
    """the game loader reads its catalog again (only while the server is empty); keeps the uco_debug value"""
    dbg = rcon("uco_debug") or ""
    m = re.search(r"uco_debug\s*=\s*(\d+)", dbg)
    rcon("css_plugins reload UCOLoader")
    time.sleep(3)
    if m:
        rcon("uco_debug " + m.group(1))
    pl = rcon("css_plugins list") or ""
    return "UCOLoader" in pl


# ------------------------------------------------------------------ CS2 version (steamcmd)

def installed_build():
    m = re.search(r'"buildid"\s+"(\d+)"', safe_read(MANIFEST, (0, game_uid()), 1 << 20).decode("utf-8", "replace"))
    return m.group(1) if m else ""


def latest_build():
    out = run([STEAMCMD, "+login", "anonymous", "+app_info_update", "1", "+app_info_print", "730", "+quit"],
              user=GAME_USER, timeout=300, check=False, quiet=True)
    i = out.find('"branches"')
    m = re.search(r'"public"\s*\{[^}]*?"buildid"\s+"(\d+)"', out[i:] if i >= 0 else out)
    return m.group(1) if m else ""


def steam_update():
    run([STEAMCMD, "+force_install_dir", GAME_ROOT, "+login", "anonymous", "+app_update", "730", "+quit"],
        user=GAME_USER, timeout=7200, quiet=True)


# ------------------------------------------------------------------ prices: only names with no price yet

WEAR_SUFFIX = re.compile(r" \((Factory New|Minimal Wear|Field-Tested|Well-Worn|Battle-Scarred)\)$")


def item_name(n):
    """market name -> the item itself, e.g. Souvenir AK-47 | X (Field-Tested) -> AK-47 | X"""
    n = re.sub(r"^(\u2605 )?(StatTrak\u2122 |Souvenir )", r"\1", n)
    return WEAR_SUFFIX.sub("", n)


def has_price(v):
    return isinstance(v, dict) and any(isinstance(x, (int, float)) and x > 0 for x in v.values())


def ensure_prices():
    """as the game user: STATE/prices starts as a copy of the base price files"""
    dst, base = os.path.join(STATE, "prices"), os.path.join(HERE, "prices_base")
    if not os.path.isdir(dst) and os.path.isdir(base):
        shutil.copytree(base, dst)


def prices_update():
    """as the game user (--prices-step): STATE/prices = the base price files + fresh prices ONLY for names the base
    files do not have at all (items newer than the base prices). An item the base has - priced or not - keeps exactly
    that. -> names added"""
    dst = os.path.join(STATE, "prices")
    os.makedirs(dst, exist_ok=True)
    base_dir = os.path.join(HERE, "prices_base")
    added = 0
    for name in ["steam"] + ["m_" + m for m in MARKETS]:
        f = name + ".json"
        base = read_json(os.path.join(base_dir, f), {})
        known = {item_name(k) for k in base}   # every item the base prices knew (any wear / StatTrak / Souvenir)
        cur = read_json(os.path.join(dst, f), None)
        if cur is None:
            cur = dict(base)
        try:
            fresh = json.loads(fetch(PRICE_URL.format(name[2:] if name.startswith("m_") else name)))
        except Exception as e:   # one site down: the others still count
            log(f"  prices {name}: not read ({e})")
            continue
        n = 0
        for k, v in fresh.items():   # only ITEMS the base lists never had (a new wear of an old item: no)
            if item_name(k) not in known and not has_price(cur.get(k)) and has_price(v):
                cur[k] = v
                n += 1
        write_json(os.path.join(dst, f), cur)
        added += n
        log(f"  prices {name}: +{n} names")
    for f in os.listdir(base_dir) if os.path.isdir(base_dir) else []:   # hand-made price files (Doppler phases ...)
        if f.endswith(".json") and not os.path.exists(os.path.join(dst, f)):
            shutil.copyfile(os.path.join(base_dir, f), os.path.join(dst, f))
    return added


# ------------------------------------------------------------------ build step (as the game user)

def php_json(code, *files):
    out = subprocess.run(["php", "-d", "memory_limit=1024M", "-r", code] + list(files), stdout=subprocess.PIPE,
                         stderr=subprocess.PIPE, timeout=300)
    if out.returncode != 0:
        raise RuntimeError("php: " + out.stderr.decode("utf-8", "replace")[:300])
    return json.loads(out.stdout.decode("utf-8"))


ITEMS_CODE = (r'$o = []; foreach ((is_file($argv[1]) ? require $argv[1] : []) as $k => $it) '
              r'{ $o[$k] = [$it["name"] ?? "", (int)($it["paint"] ?? 0)]; } echo json_encode($o ?: new stdClass);')
PRICES_CODE = (r'$o = []; foreach ((is_file($argv[1]) ? require $argv[1] : []) as $k => $p) '
               r'{ $o[$k] = (float)($p["price"] ?? 0); } echo json_encode($o ?: new stdClass);')
CASES_CODE = (r'$o = []; foreach ((is_file($argv[1]) ? require $argv[1] : []) as $k => $c) '
              r'{ $o[$k] = [$c["name"] ?? "", $c["rare_pool"] ?? ""]; } echo json_encode($o ?: new stdClass);')


def rare_from_crates(missing, items):
    """{list name: {case, def}} -> {list name: [item refs]} from CSGO-API crates.json (by the case defindex)"""
    try:
        crates = json.loads(fetch(CRATES_URL))
    except Exception as e:
        log(f"  CSGO-API crates.json not read ({e})")
        return {}
    by_def = {str(c.get("def_index") or ""): c for c in crates if isinstance(c, dict)}
    by_name = {}
    for k, (n, paint) in items.items():
        if k[:2] in ("0:", "1:"):
            by_name.setdefault(n, []).append((k, paint))
    found = {}
    for lst, info in missing.items():
        c = by_def.get(str(info.get("def")))
        if not c or not c.get("contains_rare"):
            continue
        refs = []
        for r in c["contains_rare"]:
            cand = by_name.get(r.get("name") or "", [])
            pi = r.get("paint_index")
            pick = [k for k, p in cand if pi and str(p) == str(pi)] or ([k for k, p in cand] if not pi else [])
            if not pick and pi is None:
                pick = [k for k, p in cand]
            for k in pick:
                if k not in refs:
                    refs.append(k)
        if refs:
            found[lst] = refs
    return found


def packing(py, dst, data, live, allow_prices):
    """where every new item went + the catalog rules (uco_pack.py) -> pack.json; not made = nothing is sent"""
    out = os.path.join(dst, "pack.json")
    if os.path.lexists(out):
        os.remove(out)
    run(py + [os.path.join(HERE, "uco_pack.py"), "--new", data, "--old", live, "--catalog", os.path.join(dst, "catalog"),
              "--game", os.path.join(dst, "gamedata"), "--base", os.path.join(HERE, "prices_base"), "--seen",
              os.path.join(STATE, "seen.json"), "--out", out, "--list", os.path.join(dst, "packing_list.tsv")]
        + (["--allow-prices"] if allow_prices else []), timeout=900)
    with open(out, encoding="utf-8") as f:
        return json.load(f)


def seen_ok(dst):
    """as the game user (--seen-ok): what the game has now = known from here on (the report told it)"""
    seen = read_json(os.path.join(dst, "pack.json"), {}).get("seen")
    if isinstance(seen, dict) and seen.get("items"):
        write_json(os.path.join(STATE, "seen.json"), seen)
    return 0


def stage(dst, allow_gone=False, allow_prices=False):
    """the build, as the game user: dst/{gamedata,catalog,data,pics,tmp} + dst/result.json"""
    t0 = time.time()
    res = {"ok": False, "need": [], "errors": []}
    try:
        os.makedirs(dst, exist_ok=True)
        if os.path.lexists(os.path.join(dst, "result.json")):   # never an old result read as this run's
            os.remove(os.path.join(dst, "result.json"))
        ensure_prices()
        for sub in ("gamedata", "catalog", "data", "pics", "tmp"):
            p = os.path.join(dst, sub)
            if os.path.isdir(p):
                shutil.rmtree(p)
            os.makedirs(p)
        sys.path.insert(0, HERE)
        from vpk import Vpk
        v = Vpk(VPK)
        gd = os.path.join(dst, "gamedata")
        for src, f in (("scripts/items/items_game.txt", "items_game.txt"), ("resource/csgo_english.txt", "csgo_english.txt")):
            with open(os.path.join(gd, f), "wb") as o:
                o.write(v.read(src))
        with open(os.path.join(gd, "vpk_econ_images.txt"), "w", encoding="utf-8", newline="\n") as o:
            for n, e in sorted(v.entries.items()):
                if n.startswith("panorama/images/econ/"):
                    o.write(f"{n} {e[2] + len(e[3])}\n")
        py = [sys.executable, "-I"]
        run(py + [os.path.join(HERE, "cs2catalog.py"), os.path.join(dst, "catalog"), gd], timeout=900)
        rare = os.path.join(STATE, "rare_lists.json")
        shipped = read_json(os.path.join(HERE, "rare_lists.json"), {"lists": {}})
        own = read_json(rare, {"lists": {}})
        merged = dict(shipped)
        merged["lists"] = dict(own.get("lists", {}), **shipped.get("lists", {}))   # a hand-made list (repo) wins
        write_json(rare, merged, indent=1)
        data = os.path.join(dst, "data")
        build = py + [os.path.join(HERE, "build_data.py"), "--vpk", VPK, "--prices", os.path.join(STATE, "prices"),
                      "--out", data, "--pub", os.path.join(SITE, "public"), "--loader", os.path.join(dst, "catalog"),
                      "--rare", rare]
        run(build, timeout=1800)
        missing = read_json(os.path.join(data, "missing_rare.json"), {})
        if missing:
            items = php_json(ITEMS_CODE, os.path.join(data, "items.php"))
            got = rare_from_crates(missing, items)
            res["rare_added"] = sorted(missing[x].get("case", x) for x in got)
            if got:
                merged["lists"].update(got)
                write_json(rare, merged, indent=1)
                log(f"  knife / glove lists from CSGO-API: {', '.join(sorted(got))} - building again")
                run(build, timeout=1800)
                missing = read_json(os.path.join(data, "missing_rare.json"), {})
            for lst, info in sorted(missing.items()):
                res["need"].append(f"{info.get('case')}: its knives / gloves are not known yet (list {lst}) - "
                                   f"tried again every hour")
        out = run(py + [os.path.join(HERE, "cs2_pics.py"), "--vpk", VPK, "--pub", os.path.join(SITE, "public"),
                        "--list", os.path.join(data, "pics.txt"), "--dest", os.path.join(dst, "pics"),
                        "--tmp", os.path.join(dst, "tmp"), "--php", "php"], timeout=3600, check=False)
        res["pics_skipped"] = len(re.findall(r"^\s*skip ", out, re.M))
        # ---- compare with the live site
        live = os.path.join(SITE, "app", "data")
        old_i = php_json(ITEMS_CODE, os.path.join(live, "items.php"))
        new_i = php_json(ITEMS_CODE, os.path.join(data, "items.php"))
        old_p = php_json(PRICES_CODE, os.path.join(live, "prices.php"))
        new_p = php_json(PRICES_CODE, os.path.join(data, "prices.php"))
        old_c = php_json(CASES_CODE, os.path.join(live, "cases.php"))
        new_c = php_json(CASES_CODE, os.path.join(data, "cases.php"))
        res["new"] = [{"k": k, "n": new_i[k][0], "t": int(k.split(":")[0])} for k in new_i if k not in old_i]
        res["gone"] = [{"k": k, "n": old_i[k][0], "t": int(k.split(":")[0])} for k in old_i if k not in new_i]
        res["cases_new"] = [new_c[k][0] for k in new_c if k not in old_c]
        res["cases_gone"] = [old_c[k][0] for k in old_c if k not in new_c]
        res["priced"] = sum(1 for k, p in new_p.items() if k in old_i and old_p.get(k, 0) != p)
        res["count_old"], res["count_new"] = len(old_i), len(new_i)
        pics = []
        for root, _, files in os.walk(os.path.join(dst, "pics")):
            pics += [os.path.relpath(os.path.join(root, f), os.path.join(dst, "pics")).replace(os.sep, "/") for f in files]
        res["pics"] = sorted(p for p in pics if PIC_NAME.fullmatch(p))   # a left-over "x.webp.tmp" is not a picture
        changed = []
        for f in DATA_FILES:
            a, b = os.path.join(data, f), os.path.join(live, f)
            if not os.path.isfile(a):
                res["errors"].append(f"{f} was not made")
            elif not os.path.isfile(b) or open(a, "rb").read() != open(b, "rb").read():
                changed.append(f)
        res["changed"] = changed
        tsv = []
        if os.path.isdir(PLUGIN_CAT):
            for f in sorted(os.listdir(PLUGIN_CAT)):
                a, b = os.path.join(dst, "catalog", f), os.path.join(PLUGIN_CAT, f)
                if TSV_NAME.fullmatch(f) and os.path.isfile(a) and open(a, "rb").read() != open(b, "rb").read():
                    tsv.append(f)
        res["tsv"] = tsv
        # ---- where everything went + the catalog rules
        pk = packing(py, dst, data, live, allow_prices)
        for it in res["new"]:
            it.update(pk["placed"].get(it["k"], {}))
        res["look"], res["moved"], res["rules"] = pk["look"], pk["moved"], pk["rules"]
        res["errors"] += pk["broken"]
        # ---- checks: one fails = nothing deployed
        for f in DATA_FILES:
            if f.endswith(".php") and os.path.isfile(os.path.join(data, f)):
                r = subprocess.run(["php", "-l", os.path.join(data, f)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
                if r.returncode != 0:
                    res["errors"].append(f"{f}: php -l failed")
        if old_i and len(new_i) < 0.98 * len(old_i):
            res["errors"].append(f"items {len(old_i)} -> {len(new_i)}: too many gone, not sent")
        if res["cases_gone"] and not allow_gone:
            res["errors"].append("cases gone: " + ", ".join(res["cases_gone"][:10]) + " - not sent")
        res["ok"] = not res["errors"]
    except Exception as e:
        res["errors"].append(f"build failed: {e}")
    res["seconds"] = round(time.time() - t0)
    write_json(os.path.join(dst, "result.json"), res, indent=1)
    return 0 if res["ok"] else 1


# ------------------------------------------------------------------ deploy (root)

def check_stage(st_dir, res, uid, allow_gone):
    """root, before anything is sent: every changed data file of the build read safely and checked to be generated
    data only (PHP: php_literal, pics.txt: its line format); the item / case checks of the build done again on what
    root read itself (the game user wrote result.json). A failure -> RuntimeError, nothing sent. -> {file: bytes}"""
    live = os.path.join(SITE, "app", "data")
    out = {}
    for f in res.get("changed", []):
        b = safe_read(inside(os.path.join(st_dir, "data"), f), (uid,), 256 << 20)
        try:
            text = b.decode("utf-8")
            if f.endswith(".php"):
                new = php_literal(text)
            elif text and (not text.endswith("\n") or not all(PICS_LINE.fullmatch(x) for x in text[:-1].split("\n"))):
                raise ValueError("a line is not '<vpk picture>\\t<img/econ/... picture>'")
        except ValueError as e:   # UnicodeDecodeError is one too
            raise RuntimeError(f"{f}: not plain generated data ({e}) - not sent")
        if f in ("items.php", "cases.php"):
            if not isinstance(new, dict):
                raise RuntimeError(f"{f}: not a list by key - not sent")
            lf = os.path.join(live, f)
            try:
                old = php_literal(open(lf, encoding="utf-8").read()) if os.path.isfile(lf) else {}
            except ValueError as e:
                raise RuntimeError(f"the live {f} is not generated data ({e}) - not sent")
            old = old if isinstance(old, dict) else {}
            if f == "items.php" and old and len(new) < 0.98 * len(old):
                raise RuntimeError(f"items {len(old)} -> {len(new)}: too many gone, not sent")
            gone = [str(v.get("name", k) if isinstance(v, dict) else k) for k, v in old.items() if k not in new]
            if f == "cases.php" and gone and not allow_gone:
                raise RuntimeError("cases gone: " + ", ".join(gone[:10]) + " - not sent")
        out[f] = b
    return out


def tsv_install(st_dir, names):
    """as the game user (--tsv-install): the new loader TSVs -> PLUGIN_CAT, its own folder (temp + rename)"""
    for f in names:
        if not TSV_NAME.fullmatch(f):
            raise ValueError(f"not a loader TSV name: {f}")
        dst = os.path.join(PLUGIN_CAT, f)
        shutil.copyfile(os.path.join(st_dir, "catalog", f), dst + ".uco_new")
        os.chmod(dst + ".uco_new", 0o644)
        os.replace(dst + ".uco_new", dst)
    return 0


def deploy(st_dir, res, data, uid):
    stamp = time.strftime("%Y%m%d-%H%M%S")
    bk = os.path.join(BACKUPS, stamp)
    os.makedirs(os.path.join(bk, "data"), exist_ok=True)
    os.makedirs(os.path.join(bk, "catalog"), exist_ok=True)
    live = os.path.join(SITE, "app", "data")
    for f in DATA_FILES:
        if os.path.isfile(os.path.join(live, f)):
            shutil.copy2(os.path.join(live, f), os.path.join(bk, "data", f))
    for f in res.get("tsv", []):   # the loader folder is the game user's: read without links, best effort
        try:
            put_file(os.path.join(bk, "catalog", f), safe_read(inside(PLUGIN_CAT, f), (uid,), 256 << 20))
        except (OSError, RuntimeError) as e:
            log(f"  backup of {f} skipped ({e})")
    old = sorted(d for d in os.listdir(BACKUPS) if re.match(r"^\d{8}-\d{6}$", d))
    for d in old[:-KEEP_BACKUPS]:
        shutil.rmtree(os.path.join(BACKUPS, d), ignore_errors=True)
    # pictures first (a data file never points at a picture that is not there yet), then the data, items.php last
    pub = os.path.join(SITE, "public")
    res["pics_refused"] = []
    for rel in res.get("pics", []):
        try:
            b = safe_read(inside(os.path.join(st_dir, "pics"), rel), (uid,), 16 << 20)
            if not pic_ok(rel, b):
                raise RuntimeError("not a real WebP / a clean SVG")
        except (OSError, RuntimeError) as e:   # that picture only: the site shows its empty mark
            res["pics_refused"].append(rel)
            log(f"  picture {rel} refused ({e})")
            continue
        put_file(inside(pub, rel), b)
    for f in sorted(data, key=lambda x: x == "items.php"):
        put_file(os.path.join(live, f), data[f])
    if res.get("tsv"):   # as the game user: root never writes into its folders
        run([sys.executable, "-I", os.path.abspath(__file__), "--tsv-install", st_dir] + res["tsv"], user=GAME_USER,
            timeout=300)
    units = run(["systemctl", "list-units", "--type=service", "--state=active", "--no-legend", "php*-fpm.service"],
                check=False, quiet=True)
    for u in re.findall(r"(php[\d.]+-fpm\.service)", units):
        run(["systemctl", "reload", u], check=False, quiet=True)
    return stamp


def make_pack(uid, build):
    """root: the plugin's own tables (its catalog folder, read without links, plain text only) as one zip for the other
    game servers -> SITE/PACK. Only tables: never a dll or a config from the game user's folder. -> how many files"""
    buf, n = io.BytesIO(), 0
    when = time.gmtime()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        def add(name, b):
            zi = zipfile.ZipInfo(name, when[:6])
            zi.compress_type, zi.external_attr = zipfile.ZIP_DEFLATED, 0o644 << 16
            z.writestr(zi, b)
        add("HOW TO.txt", PACK_HOWTO.format(build=build, when=time.strftime("%Y-%m-%d %H:%M", when)).replace("\n", "\r\n").encode())
        for f in sorted(x for x in os.listdir(PLUGIN_CAT) if TSV_NAME.fullmatch(x)):
            b = safe_read(inside(PLUGIN_CAT, f), (uid,), 64 << 20)
            if re.search(r"[\x00-\x08\x0b-\x1f\x7f]", b.decode("utf-8").replace("\r\n", "\n")):
                raise RuntimeError(f"{f}: not a plain text table")
            add("addons/counterstrikesharp/plugins/UCOLoader/catalog/" + f, b)
            n += 1
    if not n:
        raise RuntimeError("the plugin has no catalog")
    put_file(os.path.join(SITE, PACK), buf.getvalue())
    return n


def report(entry):
    path = os.path.join(SITE, "app", "data", "updates.json")
    lst = read_json(path, [])
    if not isinstance(lst, list):
        lst = []
    entry["t"] = int(time.time())
    if entry.get("kind") == "error" and lst and isinstance(lst[0], dict) and lst[0].get("kind") == "error" \
            and lst[0].get("msg") == entry.get("msg"):
        lst.pop(0)   # the same problem every hour = one line with the newest time, the older reports stay readable
    lst.insert(0, entry)
    write_json(path, lst[:KEEP_REPORTS])
    os.chmod(path, 0o644)
    os.chown(path, 0, 0)
    log("report: " + entry.get("msg", ""))


def summary(res):
    by = {}
    for it in res.get("new", []):
        by[it["t"]] = by.get(it["t"], 0) + 1
    parts = [f"{n} {TYPE_NAMES.get(t, 'other').lower()}" for t, n in sorted(by.items())]
    return ", ".join(parts)


# ------------------------------------------------------------------ main (root)

def main():
    a = sys.argv[1:]
    if a[:1] in (["--stage"], ["--prices-step"], ["--tsv-install"], ["--seen-ok"]):   # the game user's steps
        if hasattr(os, "geteuid") and os.geteuid() == 0:
            print("internal step: runs as the game user only (uco_update.py as root starts it)")
            return 2
        if a[0] == "--stage":
            return stage(a[1], "--allow-gone" in a, "--allow-prices" in a)
        if a[0] == "--seen-ok":
            return seen_ok(a[1])
        if a[0] == "--tsv-install":
            return tsv_install(a[1], a[2:])
        ensure_prices()
        print(f"PRICES_ADDED {prices_update()}")
        return 0
    force, want_prices, no_steam, dry = "--force" in a, "--prices" in a, "--no-steam" in a, "--dry" in a
    allow_gone, allow_prices = "--allow-gone" in a, "--allow-prices" in a
    if os.geteuid() != 0:
        print("run as root (it switches to the game user for steamcmd and the build)")
        return 2
    if not (O_NOFOLLOW and O_DIRECTORY):
        print("needs Linux (O_NOFOLLOW)")
        return 2
    os.makedirs(os.path.dirname(LOG), exist_ok=True)
    import fcntl   # Linux only (the module itself also loads on Windows for tests)
    lock = open("/run/uco_update.lock", "w")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        print("another uco_update is running")
        return 0
    gu = __import__("pwd").getpwnam(GAME_USER)
    make_game_dir(STATE, gu.pw_uid, gu.pw_gid)
    os.makedirs(ROOT_STATE, mode=0o700, exist_ok=True)
    st_path = os.path.join(ROOT_STATE, "state.json")
    st = load_state(st_path, gu.pw_uid)
    today = time.strftime("%Y-%m-%d")
    have = installed_build()
    latest = "" if no_steam else latest_build()
    cs2_new = bool(latest and have and latest != have)
    prices_due = want_prices or (st.get("prices_day") != today and time.localtime().tm_hour >= PRICE_HOUR)
    retry = bool(st.get("retry"))          # a case without its knife list, a failed build: try again
    loader_pending = bool(st.get("loader_pending"))
    log(f"start: CS2 build {have}, Steam {latest or '?'}{' (NEW)' if cs2_new else ''}, prices due {prices_due}, "
        f"retry {retry}, loader reload pending {loader_pending}{' FORCE' if force else ''}{' DRY' if dry else ''}")
    if not (cs2_new or prices_due or retry or force or loader_pending):
        log("nothing to do")
        return 0
    h = humans()
    if loader_pending and not (cs2_new or prices_due or retry or force):
        if h == 0 and loader_reload():
            st["loader_pending"] = False
            write_json(st_path, st)
            log("game loader reloaded (new catalog)")
        return 0
    was_running = h is not None
    stopped = False
    entry = {"kind": "update" if cs2_new else "check" if force else "prices" if prices_due else "retry",
             "from": have, "to": latest or have}
    try:
        if cs2_new and not dry:
            if h:
                if st.get("waiting_for") != latest:
                    report(dict(entry, kind="waiting", msg=f"CS2 update {have} -> {latest}: waiting until nobody "
                                f"is on the game server ({h} on now) - checked every hour"))
                    st["waiting_for"] = latest
                return 0
            if was_running:   # nobody on it (checked above)
                server_stop()
                stopped = True
            log(f"steamcmd: CS2 {have} -> {latest}")
            steam_update()
            now = installed_build()
            if now == have:
                raise RuntimeError(f"steamcmd did not update CS2 (still {now})")
            entry["to"] = now
            st["waiting_for"] = ""
        if prices_due:   # as the game user, in its own folder (STATE/prices; the stage copies the base if missing)
            log("price lists: only items newer than the base prices (as " + GAME_USER + ")")
            out = run([sys.executable, "-I", os.path.abspath(__file__), "--prices-step"], user=GAME_USER, timeout=1800)
            m = re.search(r"^PRICES_ADDED (\d{1,9})$", out, re.M)
            entry["prices_added"] = int(m.group(1)) if m else 0
            st["prices_day"] = today
        sd = os.path.join(STATE, "stage")
        log("build (as " + GAME_USER + ")")
        run([sys.executable, "-I", os.path.abspath(__file__), "--stage", sd] + (["--allow-gone"] if allow_gone else [])
            + (["--allow-prices"] if allow_prices else []), user=GAME_USER, timeout=7200, check=False)
        res = read_result(sd, gu.pw_uid)
        entry.update({k: res.get(k) for k in ("new", "gone", "cases_new", "need", "priced", "count_old", "count_new",
                                              "seconds", "pics_skipped", "rare_added", "look", "moved", "rules")})
        entry["pics"] = len(res.get("pics", []))
        st["retry"] = bool(res.get("need")) or not res.get("ok")
        if not res.get("ok"):
            entry["kind"] = "error"
            entry["errors"] = res.get("errors", [])
            entry.pop("moved", None)   # nothing was sent, so nothing moved
            report(dict(entry, msg="Catalog NOT updated: " + "; ".join(res.get("errors", []))[:300]))
            return 1

        def shown():   # the report told what is new in the game: the next run starts from here
            if not dry:
                run([sys.executable, "-I", os.path.abspath(__file__), "--seen-ok", sd], user=GAME_USER, timeout=60, check=False)
        anything = res.get("changed") or res.get("pics") or res.get("tsv")
        if not anything:
            log("built: nothing new for the site")
            if not dry and not os.path.isfile(os.path.join(SITE, PACK)):
                log(f"zip for the other game servers: {make_pack(gu.pw_uid, entry['to'])} tables")
            if cs2_new or res.get("look"):
                report(dict(entry, msg=(f"CS2 updated {have} -> {entry['to']}: " if cs2_new else "") + "no new items"))
            shown()
            return 0
        data = check_stage(sd, res, gu.pw_uid, allow_gone)   # root's own checks (a failure -> nothing sent)
        if dry:
            report(dict(entry, kind="dry", msg="TEST run (nothing sent): " + (summary(res) or "no new items") +
                        f", {len(res.get('changed', []))} data files, {entry['pics']} pictures would change"))
            return 0
        stamp = deploy(sd, res, data, gu.pw_uid)
        msg = []
        if cs2_new:
            msg.append(f"CS2 updated {have} -> {entry['to']}")
        msg.append(("new: " + summary(res)) if res.get("new") else "no new items")
        if res.get("cases_new"):
            msg.append("new cases: " + ", ".join(res["cases_new"]))
        if res.get("priced"):
            msg.append(f"{res['priced']} prices filled in")
        if res.get("pics_refused"):
            msg.append(f"{len(res['pics_refused'])} new pictures refused (not a real WebP / a clean SVG - see the log)")
        if res.get("tsv"):
            if stopped:
                msg.append("game loader catalog updated")
            elif h == 0 and loader_reload():
                msg.append("game loader catalog updated (reloaded)")
            else:
                st["loader_pending"] = True
                msg.append("game loader gets the new catalog when the server is empty")
        if res.get("rules"):
            msg.append(f"{res['rules']} catalog rules checked, all OK")
        entry["backup"] = stamp
        try:
            n = make_pack(gu.pw_uid, entry["to"])
            log(f"zip for the other game servers: {n} tables")
        except (OSError, RuntimeError, UnicodeDecodeError) as e:   # the site and this server have everything already
            msg.append(f"the zip for other servers was not made ({e})")
        report(dict(entry, msg="; ".join(msg)))
        shown()
        return 0
    except Exception as e:
        report(dict(entry, kind="error", msg=f"Catalog update failed: {e}"))
        st["retry"] = True
        return 1
    finally:
        if stopped:
            ok = server_start()
            log("CS2 started again" + ("" if ok else " - BUT the loader did not answer in 5 min"))
            if not ok:
                report(dict(entry, kind="error", msg="CS2 was updated but the game server did not come back "
                            "(Metamod / CounterStrikeSharp may need an update)"))
        write_json(st_path, st)


if __name__ == "__main__":
    sys.exit(main())
