"""
First install: downloads the market price lists the item prices are made from. Author: mln&Clody

  python3 -I UCOWebsite/tools/fetch_prices.py [<folder>]        default: UCOWebsite/prices_base

Source: https://prices.csgotrader.app (the public price lists of the CSGO Trader extension): the Steam market + eight
other markets, one request each. The lists are not in the repository, they belong to their makers.

This folder is the BASE of your economy: tools/uco_update.py never changes the price of an item that is in it, only newer
items get a price later. Delete it and run this again only when you want all prices new (then uco_update.py --force
--allow-prices).
"""
import gzip
import json
import os
import sys
import urllib.request

URL = "https://prices.csgotrader.app/latest/{}.json"
MARKETS = ("bitskins", "buff163", "csfloat", "csgoempire", "csgotm", "csmoney", "skinport", "youpin")


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "prices_base")
    os.makedirs(out, exist_ok=True)
    bad = 0
    for name in ("steam",) + MARKETS:
        dst = os.path.join(out, ("" if name == "steam" else "m_") + name + ".json")
        if os.path.exists(dst):
            print(f"{name}: kept (already there)")
            continue
        try:
            req = urllib.request.Request(URL.format(name), headers={"User-Agent": "uco-catalog-update/1.0", "Accept-Encoding": "gzip"})
            with urllib.request.urlopen(req, timeout=120) as r:
                b = r.read()
            if b[:2] == b"\x1f\x8b":
                b = gzip.decompress(b)
            d = json.loads(b)
            if not isinstance(d, dict) or len(d) < 1000:
                raise ValueError("not a price list")
            with open(dst + ".tmp", "wb") as f:
                f.write(b)
            os.replace(dst + ".tmp", dst)
            print(f"{name}: {len(d)} items")
        except Exception as e:   # one market missing: the average of the others is used
            bad += 1
            print(f"{name}: not read ({e})")
            if name == "steam":
                print("the Steam list is needed, try again later")
                return 1
    print(f"{out}: {len(MARKETS) + 1 - bad} of {len(MARKETS) + 1} lists")
    return 0


if __name__ == "__main__":
    sys.exit(main())
