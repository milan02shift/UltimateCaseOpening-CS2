"""Small read-only VPK (v1/v2) reader (pak01_dir.vpk of CS2 / CS:GO).

Usage as a module:
    v = Vpk("<game>/csgo/pak01_dir.vpk")
    for path in v.files(): ...
    data = v.read("resource/flash/econ/weapons/base_weapons/weapon_ak47.png")

Command line:
    python -I vpk.py <pak01_dir.vpk> list [substring]
    python -I vpk.py <pak01_dir.vpk> get <path> <out_file>
"""
import os
import struct
import sys

VPK_SIG = 0x55AA1234


class Vpk:
    def __init__(self, dir_path):
        self.dir_path = dir_path
        self.base = dir_path[:-len("_dir.vpk")] if dir_path.endswith("_dir.vpk") else None
        self.entries = {}
        self._handles = {}
        with open(dir_path, "rb") as f:
            sig, ver, tree_size = struct.unpack("<III", f.read(12))
            if sig != VPK_SIG:
                raise ValueError("not a VPK file: " + dir_path)
            header = 12
            if ver == 2:
                f.read(16)
                header = 28
            elif ver != 1:
                raise ValueError("unknown VPK version %d" % ver)
            tree = f.read(tree_size)
        self.data_start = header + tree_size
        self._parse(tree)

    @staticmethod
    def _cstr(buf, pos):
        end = buf.index(b"\0", pos)
        return buf[pos:end].decode("utf-8", "replace"), end + 1

    def _parse(self, t):
        p = 0
        while True:
            ext, p = self._cstr(t, p)
            if not ext:
                break
            while True:
                folder, p = self._cstr(t, p)
                if not folder:
                    break
                while True:
                    name, p = self._cstr(t, p)
                    if not name:
                        break
                    crc, preload, arc, off, length, term = struct.unpack_from("<IHHIIH", t, p)
                    p += 18
                    pre = t[p:p + preload]
                    p += preload
                    full = name if ext == " " else name + "." + ext
                    if folder != " ":
                        full = folder + "/" + full
                    self.entries[full.lower()] = (arc, off, length, pre)

    def files(self):
        return self.entries.keys()

    def exists(self, path):
        return path.lower().replace("\\", "/") in self.entries

    def _handle(self, arc):
        h = self._handles.get(arc)
        if h is None:
            if arc == 0x7FFF:
                h = open(self.dir_path, "rb")
            else:
                h = open("%s_%03d.vpk" % (self.base, arc), "rb")
            self._handles[arc] = h
        return h

    def read(self, path):
        arc, off, length, pre = self.entries[path.lower().replace("\\", "/")]
        if length == 0:
            return pre
        h = self._handle(arc)
        h.seek(off + (self.data_start if arc == 0x7FFF else 0))
        return pre + h.read(length)


def main(argv):
    if len(argv) < 3:
        print(__doc__)
        return 1
    v = Vpk(argv[1])
    if argv[2] == "list":
        sub = argv[3].lower() if len(argv) > 3 else ""
        for k in sorted(v.files()):
            if sub in k:
                print(k)
    elif argv[2] == "get":
        data = v.read(argv[3])
        with open(argv[4], "wb") as f:
            f.write(data)
        print("%d bytes" % len(data))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
