"""
First install: makes every picture of the website out of YOUR copy of CS2. Author: mln&Clody

The repository holds no game pictures (they belong to Valve). This takes them from the game's own pak01_dir.vpk - the
dedicated server has that file too - and writes them into site/public/img (about 20,000 files, 470 MB, WebP):

  python3 -I UCOWebsite/tools/setup_pictures.py <cs2 folder>/game/csgo/pak01_dir.vpk [--pub <site/public>] [--php <php>]

  1. the fixed ones: rank emblems, page background, care package icon (+ the CS2 banner of the profile card from Steam)
  2. every item and case picture (tools/cs2_pics.py, list = site/app/data/pics.txt)
  3. two boxes the game has no good picture for, put together from its own pictures (tools/hand_pics)

Needs PHP with GD + WebP. Run it as a normal user BEFORE deploy/install.sh. It can be stopped and started again: only
missing pictures are made. Later updates are made by tools/uco_update.py.
"""
import os
import shutil
import subprocess
import sys
import tempfile
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from vpk import Vpk  # noqa: E402
import cs2_tex  # noqa: E402

PUB = os.path.join(os.path.dirname(HERE), "site", "public")
PHP = "php"
BACKGROUND = "de_mirage"      # config.php background_map
BANNER = "https://cdn.akamai.steamstatic.com/steam/apps/730/header.jpg"
JPG = "imagejpeg(imagecreatefrompng($argv[1]), $argv[2], 85);"


def php(*args):
    r = subprocess.run([PHP, "-d", "extension=gd", "-d", "memory_limit=512M", *args], stdout=subprocess.PIPE,
                       stderr=subprocess.STDOUT)
    out = r.stdout.decode("utf-8", "replace").strip()
    if r.returncode != 0:
        raise RuntimeError("php: " + out[-300:])
    return out


def png(v, src, path_no_ext):
    return cs2_tex.save(path_no_ext, *cs2_tex.vtex(v.read(src)))


def fixed(v, tmp):
    img = os.path.join(PUB, "img")
    jobs = os.path.join(tmp, "xp.txt")
    with open(jobs, "w", encoding="utf-8", newline="\n") as f:
        for n in range(1, 41):
            dst = os.path.join(img, "xp", f"level{n}.webp")
            if not os.path.exists(dst):
                f.write(png(v, f"panorama/images/icons/xp/level{n}_png.vtex_c", os.path.join(tmp, f"level{n}")) + "\t" + dst + "\n")
    print("rank emblems:", php(os.path.join(HERE, "png2webp.php"), jobs))
    bg = os.path.join(img, "maps", BACKGROUND + ".jpg")
    if not os.path.exists(bg):
        os.makedirs(os.path.dirname(bg), exist_ok=True)
        php("-r", JPG, png(v, f"panorama/images/map_icons/screenshots/1080p/{BACKGROUND}_png.vtex_c", os.path.join(tmp, "bg")), bg)
        print("background:", BACKGROUND)
    icon = os.path.join(PUB, "assets", "img", "care_package.svg")
    if not os.path.exists(icon):
        b = v.read("panorama/images/icons/care_package.vsvg_c")
        with open(icon, "wb") as f:
            f.write(b[b.find(b"<svg"):b.rfind(b"</svg>") + 6] + b"\n")
        print("care package icon")
    banner = os.path.join(img, "games", "cs2_730.jpg")
    if not os.path.exists(banner):
        try:
            with urllib.request.urlopen(BANNER, timeout=30) as r:
                data = r.read(2_000_000)
            if data[:3] != b"\xff\xd8\xff":
                raise ValueError("not a JPEG")
            os.makedirs(os.path.dirname(banner), exist_ok=True)
            with open(banner, "wb") as f:
                f.write(data)
            print("CS2 banner")
        except Exception as e:   # only the profile card misses a picture
            print("CS2 banner: not read (%s)" % e)


def hand(v, tmp):
    """after the item pictures: the first one is built on a finished one"""
    econ = os.path.join(PUB, "img", "econ")
    bud = os.path.join(econ, "tournaments", "bud2025")
    out = os.path.join(bud, "crate_bud2025_promo_de_overpass.webp")
    if not os.path.exists(out):
        badge = png(v, next(f for f in v.entries if f.endswith("/de_overpass_cs2_gold_png.vtex_c")), os.path.join(tmp, "badge"))
        print("Overpass package:", php(os.path.join(HERE, "hand_pics", "overpass_package.php"),
                                       os.path.join(bud, "crate_bud2025_promo_de_nuke.webp"), badge, out, "411", "222", "88", "25"))
    out = os.path.join(econ, "weapon_cases", "crate_spray_std3_box.webp")
    if not os.path.exists(out):
        for n in ("default", "valve_1", "community_1"):
            png(v, f"panorama/images/econ/weapon_cases/crate_spray_pack_{n}_png.vtex_c", os.path.join(tmp, "crate_spray_pack_" + n))
        png(v, "panorama/images/econ/stickers/default2020/ak47_png.vtex_c", os.path.join(tmp, "ak47"))
        php(os.path.join(HERE, "hand_pics", "graffiti3_box.php"), tmp, out, "0.95", "120", "185", "55")
        print("Graffiti #3 box: ok")


def main():
    global PUB, PHP
    a = sys.argv[1:]
    if not a or a[0].startswith("-"):
        print(__doc__)
        return 2
    vpk = a[0]
    for i in range(1, len(a) - 1, 2):
        if a[i] == "--pub":
            PUB = os.path.abspath(a[i + 1])
        elif a[i] == "--php":
            PHP = a[i + 1]
    tmp = tempfile.mkdtemp(prefix="uco_pics_")
    try:
        php("-r", "exit(function_exists('imagewebp') ? 0 : 1);")
    except RuntimeError:
        print("PHP has no GD with WebP: install php-gd")
        return 1
    try:
        v = Vpk(vpk)
        fixed(v, tmp)
        r = subprocess.run([sys.executable, "-I", os.path.join(HERE, "cs2_pics.py"), "--vpk", vpk, "--pub", PUB, "--php", PHP,
                            "--tmp", os.path.join(tmp, "items")])
        hand(v, tmp)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    print("done" if r.returncode == 0 else "some item pictures failed (see above) - the site shows an empty mark for them")
    return r.returncode


if __name__ == "__main__":
    sys.exit(main())
