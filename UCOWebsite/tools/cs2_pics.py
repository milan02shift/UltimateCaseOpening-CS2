"""
CS2 item pictures for the website. Author: mln&Clody

  python -I tools/cs2_pics.py [--vpk <CS2 game/csgo/pak01_dir.vpk>] [--pub <site/public>] [--php <php.exe>] [--tmp <folder>]
                             [--list <pics.txt>] [--dest <folder>]
--list = another pics.txt (default site/app/data/pics.txt); --dest = write the new pictures there (same paths as under
--pub) instead of into --pub: a picture counts as made when it is in --pub OR in --dest (tools/uco_update.py).

tools/build_data.py writes site/app/data/pics.txt ("<picture in the vpk>\t<site file>"). This takes every picture
that is not in --pub yet out of CS2's pak01_dir.vpk (panorama/images/econ/..._png.vtex_c, tools/cs2_tex.py: Python
standard library only), writes it as PNG into --tmp, then PHP GD (tools/png2webp.php) makes the site's .webp files.
Run it again after a CS2 update: only new pictures are made.
"""
import os
import shutil
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from vpk import Vpk  # noqa: E402
import cs2_tex  # noqa: E402

ROOT = os.path.dirname(HERE)
VPK = ""   # --vpk <CS2>/game/csgo/pak01_dir.vpk
PUB = os.path.join(ROOT, "site", "public")
PHP = "php"
TMP = os.path.join(ROOT, "tools", "_pics_tmp")
LIST = os.path.join(ROOT, "site", "app", "data", "pics.txt")
DEST = ""


def main():
    global VPK, PUB, PHP, TMP, LIST, DEST
    a = sys.argv[1:]
    for i in range(0, len(a) - 1, 2):
        if a[i] == "--vpk":
            VPK = a[i + 1]
        elif a[i] == "--pub":
            PUB = a[i + 1]
        elif a[i] == "--php":
            PHP = a[i + 1]
        elif a[i] == "--tmp":
            TMP = a[i + 1]
        elif a[i] == "--list":
            LIST = a[i + 1]
        elif a[i] == "--dest":
            DEST = a[i + 1]
    if not VPK:
        print("--vpk <CS2 folder>/game/csgo/pak01_dir.vpk is missing")
        return 2
    out = DEST or PUB
    todo = []
    for line in open(LIST, encoding="utf-8"):
        src, rel = line.rstrip("\n").split("\t")
        if not os.path.exists(os.path.join(PUB, *rel.split("/"))) and not os.path.exists(os.path.join(out, *rel.split("/"))):
            todo.append((src, rel))
    print(f"{len(todo)} pictures to make")
    if not todo:
        return 0
    v = Vpk(VPK)
    os.makedirs(TMP, exist_ok=True)
    jobs = os.path.join(TMP, "jobs.txt")
    made = os.path.join(TMP, "made.txt")
    t0, bad, n_made = time.time(), 0, 0
    with open(jobs, "w", encoding="utf-8", newline="\n") as jf, open(made, "w", encoding="utf-8", newline="\n") as mf:
        for n, (src, rel) in enumerate(todo, 1):
            if src.startswith("made:"):   # "made:<layout>:<game picture>|<part>|...", a part "@<site png>" = a file of
                # the site (the yellow box + the gun picture, the empty capsule + what is inside)
                try:
                    layout, _, srcs = src[len("made:"):].partition(":")
                    pngs = []
                    for k, part in enumerate(srcs.split("|")):
                        tmp = os.path.join(TMP, rel[:-5].replace("/", "__") + f"__{k}")
                        if part.startswith("@"):
                            if not part.endswith(".png") or ".." in part.split("/"):
                                raise ValueError("not a site png")
                            shutil.copyfile(os.path.join(PUB, *part[1:].split("/")), tmp + ".png")
                            pngs.append(tmp + ".png")
                        else:
                            w, h, pic = cs2_tex.vtex(v.read(part))
                            pngs.append(cs2_tex.save(tmp, w, h, pic))
                    mf.write("\t".join([os.path.join(out, *rel.split("/")), layout] + pngs) + "\n")
                    n_made += 1
                except Exception as e:
                    bad += 1
                    print(f"  skip {rel}: {e}")
                continue
            if src.endswith(".vsvg_c"):   # a vector icon: the SVG text inside the compiled file, as it is
                b = v.read(src)
                i, j = b.find(b"<svg"), b.rfind(b"</svg>")
                if i < 0 or j < i:
                    bad += 1
                    print(f"  skip {src}: no svg")
                    continue
                dst = os.path.join(out, *rel.split("/"))
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                with open(dst, "wb") as f:
                    f.write(b[i:j + 6])
                continue
            try:
                w, h, pic = cs2_tex.vtex(v.read(src))
                png = cs2_tex.save(os.path.join(TMP, rel[:-5].replace("/", "__")), w, h, pic)
                jf.write(png + "\t" + os.path.join(out, *rel.split("/")) + "\n")
            except Exception as e:   # unknown texture format: no picture (the site shows its empty mark)
                bad += 1
                print(f"  skip {src}: {e}")
            if n % 1000 == 0:
                print(f"  {n}/{len(todo)} ({time.time() - t0:.0f} s)")
    print(f"decoded {len(todo) - bad}, skipped {bad}; WebP through PHP GD ...")
    r = subprocess.run([PHP, "-d", "extension=gd", "-d", "memory_limit=512M", os.path.join(HERE, "png2webp.php"), jobs])
    if n_made:
        m = subprocess.run([PHP, "-d", "extension=gd", "-d", "memory_limit=512M", os.path.join(HERE, "made_pic.php"), made])
        return r.returncode or m.returncode
    return r.returncode


if __name__ == "__main__":
    sys.exit(main())
