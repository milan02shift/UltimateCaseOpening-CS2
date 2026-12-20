"""
CS2 texture (.vtex_c) -> PNG with the Python standard library only (no Pillow / lz4 needed). Author: mln&Clody

Used for the CS2 map pictures of the site background (panorama/images/map_icons/screenshots/1080p/<map>_png.vtex_c)
and any other BGRA8888 / RGBA8888 panorama picture.

  python -I tools/cs2_tex.py <pak01_dir.vpk> <path in vpk> <out.png>
  python -I tools/cs2_tex.py <pak01_dir.vpk> --maps de_mirage,de_dust2 <out folder>
      -> <out folder>/<map>.png (1080p screenshot, stored as a PNG inside the texture). Make the site's JPG from it
         (PHP GD, 85 %):
         php -d extension=gd -r "imagejpeg(imagecreatefrompng($argv[1]), $argv[2], 85);" de_mirage.png de_mirage.jpg
"""
import os
import struct
import sys
import zlib

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vpk import Vpk  # noqa: E402


def lz4_block(src, size):
    """LZ4 block format decoder (pure Python): src = one compressed block, size = its uncompressed size"""
    out = bytearray()
    i, n = 0, len(src)
    while i < n:
        tok = src[i]
        i += 1
        lit = tok >> 4
        if lit == 15:
            while True:
                b = src[i]
                i += 1
                lit += b
                if b != 255:
                    break
        out += src[i:i + lit]
        i += lit
        if i >= n:
            break
        off = src[i] | (src[i + 1] << 8)
        i += 2
        ml = tok & 15
        if ml == 15:
            while True:
                b = src[i]
                i += 1
                ml += b
                if b != 255:
                    break
        ml += 4
        start = len(out) - off
        if off >= ml:
            out += out[start:start + ml]
        else:   # overlapping copy (run of a repeated pattern)
            pat = bytes(out[start:])
            rep = (ml // off) + 1
            out += (pat * rep)[:ml]
    if len(out) != size:
        raise ValueError("lz4: %d bytes, expected %d" % (len(out), size))
    return bytes(out)


def vtex(data):
    """-> (width, height, RGBA bytes) of the largest mip (BGRA8888 28 / RGBA8888 4), or an Embedded PNG / JPEG
    file (formats 15-18, e.g. the panorama map screenshots = 18 PNG_DXT5)"""
    _, _, _, boff, bcnt = struct.unpack_from("<IHHII", data, 0)
    p = 8 + boff
    dp = None
    for k in range(bcnt):
        off = struct.unpack_from("<I", data, p + 4 + k * 12)[0]
        if data[p + k * 12:p + k * 12 + 4] == b"DATA":
            dp = p + k * 12 + 4 + off
    if dp is None:
        raise ValueError("no DATA block")
    w, h = struct.unpack_from("<HH", data, dp + 20)
    fmt = data[dp + 26]
    if fmt in (15, 16, 17, 18):   # JPEG_/PNG_ RGBA8888 / DXT5: the picture file itself is stored inside
        return w, h, embedded(data, fmt)
    if fmt not in (4, 28):
        raise ValueError("texture format %d (not BGRA/RGBA 8888)" % fmt)
    eo, ec = struct.unpack_from("<II", data, dp + 32)
    ep = dp + 32 + eo
    sizes = None
    for k in range(ec):
        typ, off, _ = struct.unpack_from("<III", data, ep + k * 12)
        if typ == 4:   # COMPRESSED_MIP_SIZE
            st = ep + k * 12 + 4 + off
            _, mo, cnt = struct.unpack_from("<III", data, st)
            sizes = struct.unpack_from("<%di" % cnt, data, st + 4 + mo)   # largest mip first
    full = w * h * 4   # the largest mip is the last one in the file
    if sizes and sizes[0] != full:
        raw = lz4_block(data[len(data) - sizes[0]:], full)
    else:
        raw = data[len(data) - full:]
    if fmt == 28:   # BGRA -> RGBA
        a = bytearray(raw)
        a[0::4], a[2::4] = raw[2::4], raw[0::4]
        raw = bytes(a)
    return w, h, raw


class Embedded(bytes):
    """a whole PNG / JPEG file found inside the texture (formats 15-18); .ext = png / jpg"""
    ext = "png"


def embedded(data, fmt):
    sig, end = (b"\x89PNG\r\n\x1a\n", b"IEND") if fmt in (16, 18) else (b"\xff\xd8\xff", b"\xff\xd9")
    a = data.find(sig)
    if a < 0:
        raise ValueError("format %d: no %s inside" % (fmt, "PNG" if fmt in (16, 18) else "JPEG"))
    b = data.rfind(end)
    b = b + 8 if fmt in (16, 18) else b + 2   # IEND + crc / EOI
    e = Embedded(data[a:b])
    e.ext = "png" if fmt in (16, 18) else "jpg"
    return e


def save(path_no_ext, w, h, pic):
    """writes <path>.png (or .jpg for an embedded JPEG); returns the file name"""
    if isinstance(pic, Embedded):
        out = path_no_ext + "." + pic.ext
        data = bytes(pic)
    else:
        out = path_no_ext + ".png"
        data = png(w, h, pic)
    with open(out, "wb") as f:
        f.write(data)
    return out


def png(w, h, rgba):
    """RGBA bytes -> PNG file bytes (zlib, filter 0)"""
    stride = w * 4
    rows = b"".join(b"\x00" + rgba[y * stride:(y + 1) * stride] for y in range(h))

    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(rows, 6)) + chunk(b"IEND", b""))


def main():
    if len(sys.argv) < 4:
        print(__doc__)
        return 2
    v = Vpk(sys.argv[1])
    if sys.argv[2] == "--maps":
        os.makedirs(sys.argv[4], exist_ok=True)
        for m in sys.argv[3].split(","):
            src = "panorama/images/map_icons/screenshots/1080p/%s_png.vtex_c" % m.strip()
            if not v.exists(src):
                print("missing", src)
                continue
            w, h, pic = vtex(v.read(src))
            print(m, w, h, save(os.path.join(sys.argv[4], m.strip()), w, h, pic))
        return 0
    w, h, pic = vtex(v.read(sys.argv[2]))
    print(w, h, save(os.path.splitext(sys.argv[3])[0], w, h, pic))
    return 0


if __name__ == "__main__":
    sys.exit(main())
