"""
Case pictures of the weapon type cases that show what can come out (a picture must not make a player buy the wrong
case): a one-gun case = that gun blacked out, big; a case of several guns = every gun of it blacked out, side by side.
Writes site/public/img/econ/case_pics/<case key>.png; build_data.py uses a file there before any other case picture.

Input (stdin) = JSON [{"key": case key, "guns": [weapon class, ...]}, ...] - made by the site's own data; the
guns are drawn from the HUD weapon icons (full side views - the skin pictures of long guns like the AWP are cut off by
their frame) in the CS:GO client's pak01_dir.vpk:
  cd site && php -r "$(python -I ../tools/case_pics.py --pick)" | python -I ../tools/case_pics.py <pak01_dir.vpk>
"""
import io
import json
import os
import sys

import pymupdf
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vpk import Vpk  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "site", "public", "img", "econ", "case_pics")
W, H = 512, 384

# php -r for the input: every gun of each weapon type case (its weapon class), in defindex order.
# Item keys are "<type>:<defindex>_<paint>".
PICK = r'''
$c = require "app/data/cases.php"; $it = require "app/data/items.php"; $out = [];
foreach ($c as $k => $x) {
  if (($x["category"] ?? "") !== "Weapon Type Cases") continue;
  $guns = [];
  foreach ($x["items"] as $i) {
    if (!empty($it[$i]["class"])) $guns[(int)explode("_", explode(":", $i)[1])[0]] = $it[$i]["class"];
  }
  ksort($guns);
  $out[] = ["key" => $k, "guns" => array_values($guns)];
}
echo json_encode($out);
'''


def icon(v, cls):
    """the gun's HUD icon (white shape) drawn about 1500 px wide, cropped to the gun"""
    svg = v.read("materials/panorama/images/icons/equipment/" + cls.removeprefix("weapon_") + ".svg")
    page = pymupdf.open(stream=svg, filetype="svg")[0]
    k = 1500 / max(page.rect.width, page.rect.height)
    im = Image.open(io.BytesIO(page.get_pixmap(matrix=pymupdf.Matrix(k, k), alpha=True).tobytes("png"))).convert("RGBA")
    return im.crop(im.getchannel("A").getbbox())


def fit(g, w, h):
    g = g.copy()
    g.thumbnail((int(w), int(h)), Image.LANCZOS)
    return g


def silhouette(g, top, bottom):
    """the gun's shape filled with a vertical gradient"""
    grad = Image.new("RGBA", g.size)
    d = ImageDraw.Draw(grad)
    for y in range(g.height):
        t = y / max(1, g.height - 1)
        d.line([(0, y), (g.width, y)], fill=tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3)) + (255,))
    grad.putalpha(g.getchannel("A"))
    return grad


def shadowed(canvas, g, x, y, alpha=0.55, blur=6, off=(4, 8)):
    s = Image.new("RGBA", g.size, (0, 0, 0, 0))
    s.putalpha(g.getchannel("A").point(lambda a: int(a * alpha)))
    canvas.alpha_composite(s.filter(ImageFilter.GaussianBlur(blur)), (x + off[0], y + off[1]))
    canvas.alpha_composite(g, (x, y))


def black(g):
    """the gun blacked out"""
    return silhouette(g, (44, 47, 53), (16, 17, 20))


def single(gun):
    """one-gun case: the gun blacked out, big"""
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    g = fit(black(gun), W * 0.92, H * 0.78)
    shadowed(canvas, g, int((W - g.width) / 2), int((H - g.height) / 2), alpha=0.5, blur=8, off=(5, 10))
    return canvas


def grid(n, guns):
    """columns for n guns: the one that draws the smallest gun biggest"""
    best = None
    for cols in range(1, n + 1):
        rows = -(-n // cols)
        cw, ch = W / cols, H / rows
        least = min(min(cw * 0.9 / g.width, ch * 0.84 / g.height) * g.width for g in guns)
        if best is None or least > best[0]:
            best = (least, cols, rows)
    return best[1], best[2]


def lineup(guns):
    """case of several guns: every gun of it blacked out, in rows (a short last row centred)"""
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    cols, rows = grid(len(guns), guns)
    cw, ch = W / cols, H / rows
    for k, gun in enumerate(guns):
        r, c = divmod(k, cols)
        left = min(cols, len(guns) - r * cols)   # guns in this row
        x0 = (W - left * cw) / 2 + c * cw
        g = fit(black(gun), cw * 0.9, ch * 0.84)
        shadowed(canvas, g, int(x0 + (cw - g.width) / 2), int(r * ch + (ch - g.height) / 2), alpha=0.45, blur=4, off=(2, 4))
    return canvas


def picture(guns):
    return single(guns[0]) if len(guns) == 1 else lineup(guns)


def main():
    if sys.argv[1:] == ["--pick"]:
        print(PICK)
        return
    v = Vpk(sys.argv[1])
    todo = json.load(sys.stdin)
    os.makedirs(OUT, exist_ok=True)
    for c in todo:
        guns = [icon(v, g) for g in c["guns"]]
        assert guns, c["key"]
        dst = os.path.join(OUT, c["key"] + ".png")
        picture(guns).save(dst, optimize=True)
        print(c["key"], len(guns), "guns ->", os.path.relpath(dst, ROOT))


if __name__ == "__main__":
    main()
