#!/usr/bin/env python3
"""
UCO packing check: where every new CS2 item goes + the catalog rules, checked before anything is sent. Author: mln&Clody
The whole way of an item from the game into the plugin: tools/PACKING.md.

tools/uco_update.py runs it as the game user after every build (build_data.py made the files, this only reads them):
  uco_pack.py --new <built data> --old <live data> --catalog <built loader TSVs> --game <items_game.txt folder>
              --base <prices_base> --seen <seen.json of the last run> --out <pack.json> [--list <file.tsv>] [--allow-prices]
pack.json:
  placed  {"0:7_1449": {"w": "The Fever Case, AK-47 Case", "p": 12.3}, ...}   every NEW item: where it went, its price
  moved   ["6 old items: rank 40 reward -> unique map drop (2027 Service Medal (Level 1), ...)"]
  look    things a person should look at (sent anyway)
  broken  a catalog rule that does not hold -> uco_update.py sends NOTHING and says which one
  rules   how many rules were checked
--list = the whole catalog, one line per item: ref, name, where, price.
"""
import collections
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_data as bd            # noqa: E402  (only its lists and the KeyValues reader)
from uco_update import MARKETS, item_name, php_literal   # noqa: E402

NEVER_SOLD = bd.NEVER_SOLD
MEDAL = "rank 40 reward"
UNIQUE = "unique map drop"
FREE = "free music kit, everybody has it"
NOWHERE = "NOWHERE"
OWN_CATS = ("Weapon Type Cases", "Knife Cases", "Glove Cases")   # made by us from everything on the market
ORDERED = set(bd.CATEGORY_ORDER) - bd.CSGO_ORDER
# item type -> (loader TSV, column(s) of its key in uc_items)
LOADER_TSV = {1: ("glove_skins.tsv", (0, 2)), 2: ("agents.tsv", (0,)), 3: ("stickers.tsv", (0,)), 4: ("music_kits.tsv", (0,)),
              5: ("pins_coins.tsv", (0,)), 6: ("patches.tsv", (0,)), 7: ("graffiti.tsv", (0,)), 9: ("keychains.tsv", (0,))}


def some(names, n=4):
    """"A, B, C (+12)" """
    names = list(names)
    return ", ".join(names[:n]) + (f" (+{len(names) - n})" if len(names) > n else "")


class Data:
    """the generated site data of one folder + who holds what"""

    def __init__(self, folder):
        def load(f):
            p = os.path.join(folder, f)
            return php_literal(open(p, encoding="utf-8").read()) if os.path.isfile(p) else {}
        self.items, self.cases, self.pools = load("items.php"), load("cases.php"), load("pools.php") or {}
        self.cases = {str(k): c for k, c in (self.cases or {}).items()}
        self.prices, self.weapons = load("prices.php"), load("weapons.php")
        u, sv = load("unique.php") or {}, load("souvenir.php") or {}
        self.unique, self.maps = set(u.get("items", [])), list(u.get("maps", []))
        self.inside = collections.defaultdict(list)   # item -> keys of the boxes that can give it
        hl = sv.get("highlights") or {}
        for key, c in self.cases.items():
            for r in self.content(c) + list((hl.get(int(key)) if key.isdigit() else None) or hl.get(key) or []):
                if key not in self.inside[r]:
                    self.inside[r].append(key)
        years = [it.get("medal_year", 0) for it in self.items.values() if it["t"] == 5]
        self.year = max(years or [0])
        self.medal = {r for r, it in self.items.items() if it["t"] == 5 and self.year and it.get("medal_year") == self.year}

    def content(self, c):
        return list(c["items"]) + list(c["rare"]) + list(self.pools.get(c["rare_pool"], []) if c["rare_pool"] else [])

    def price(self, ref):
        return (self.prices.get(ref) or {}).get("price") or 0

    def place(self, ref):
        """what an item belongs to, without names: medal / unique / box / free / none"""
        if ref in self.medal and ref not in self.unique:
            return MEDAL
        if ref in self.unique:
            return UNIQUE
        if self.inside.get(ref):
            return "box"
        return FREE if ref in bd.FREE_KITS else NOWHERE

    def where(self, ref, box_maps):
        """the line the admin reads"""
        it = self.items[ref]
        if it["t"] == 10:
            return "Store, Tools"
        if it["t"] == 8:
            return self.box(str(it["k"]), box_maps)
        p = self.place(ref)
        if p != "box":
            return "no box yet: goes into the Knife Cases when a market has its price" if p == NOWHERE and it.get("vanilla") else p
        own = [k for k in self.inside[ref] if self.cases[k]["category"] in OWN_CATS]
        game = [k for k in self.inside[ref] if k not in own]
        return some([self.cases[k]["name"] for k in game], 3) + (" + " if game and own else "") + some([self.cases[k]["name"] for k in own], 2)

    def box(self, key, box_maps):
        c = self.cases.get(key)
        if not c:
            return NOWHERE
        n = len(c["items"])
        rare = len(self.content(c)) - n
        out = f"{c['category']}: {n} items" + (f" + {rare} knives / gloves" if rare else "")
        if c["kind"] in ("collection", "souvenir"):
            m = box_maps.get(key)
            out += f"; map drop on {m} (10+ players)" if m else "; no map of its own, only on the website"
        elif c["kind"] == "weapon_case":
            out += "; the game drops it too (match end, night, activity)"
        elif c["kind"] == "agent_capsule":
            out += "; the game gives it too (activity)"
        return out


def rows(path):
    if not os.path.isfile(path):
        return []
    return [x.rstrip("\n").split("\t") for x in open(path, encoding="utf-8") if x.strip() and x[0] != "#"]


def rules_tsv(catalog):
    """uco_rules.tsv -> {name: text}"""
    return {f[0]: f[1] for f in rows(os.path.join(catalog, "uco_rules.tsv")) if len(f) == 2}


# ------------------------------------------------------------------ the catalog rules (a list of problems; [] = it holds)

def check_rules(new, old, catalog, base, allow_prices):
    """(["<rule>: <problem>", ...], number of rules checked); the rules: tools/PACKING.md part 3"""
    bad, n = [], 0
    it, name = new.items, lambda refs: some(new.items[r]["name"] for r in sorted(refs))

    def rule(which, problem_refs, text):
        nonlocal n
        n += 1
        if problem_refs:
            bad.append(f"{which}: {text} - {name(problem_refs) if not isinstance(problem_refs, str) else problem_refs}")

    things = [r for r, x in it.items() if x["t"] not in (8, 10)]
    rule("item placement", [r for r in things if new.place(r) == NOWHERE and not it[r].get("vanilla")],
         "an item is in no box and no unique map drop")
    rule("item placement", [r for r in new.unique if r in new.inside], "an item is in a box AND a unique map drop")
    rule("item placement", [r for r in bd.NO_CASE if r in new.inside], "an item that must stay out of every box is in one")
    rule("Service Medal", [r for r in new.medal if r in new.unique or r in new.inside],
         "the newest Service Medal comes only from rank 40")
    rule("Service Medal", [r for r in things if it[r]["t"] == 5 and 0 < it[r].get("medal_year", 0) < new.year
                                         and r not in new.unique], "an older Service Medal is not a unique map drop")
    rule("box size", ["8:" + k for k, c in new.cases.items() if len(new.content(c)) < bd.MIN_CASE_ITEMS], "a box with 1 item")
    rule("item price", [r for r in new.inside if r in it and new.price(r) <= 0], "an item in a box has no price")
    rule("souvenir skins", [r for r, ks in new.inside.items() if it[r]["t"] == 0 and any(new.cases[k]["kind"] == "souvenir" for k in ks)
                          and not any(new.cases[k]["category"] in ("Collections", "Weapon Cases") for k in ks)],
         "a souvenir skin is in no collection")
    want = [k for k, _, _ in bd.WEAPON_TYPE_CASES]
    have = sorted((c["order"], k) for k, c in new.cases.items() if c["category"] == "Weapon Type Cases")
    rule("case order", "" if [k for _, k in have] == want else "the list is " + ", ".join(k for _, k in have),
         "the 7 Weapon Type Cases are not in the fixed order")
    tsv = rules_tsv(catalog)
    same = sorted(new.maps) == sorted(bd.NO_UNIQUE_MAPS) == sorted(tsv.get("no_unique_maps", "").split(" "))
    rule("map pool", "" if same else f"site {' '.join(new.maps)} / plugin {tsv.get('no_unique_maps')}",
         "the premier maps without unique drops differ")
    # the plugin's copy = the site's: every item that can drop, the same unique pool
    mine = {f[0]: f for f in rows(os.path.join(catalog, "uco_items.tsv")) if len(f) >= 11}
    rule("plugin tables", [r for r in it if it[r]["t"] != 10 and r not in mine and (new.price(r) > 0 or r in new.medal or r in new.unique)],
         "the plugin does not get an item the site has")
    rule("plugin tables", [r for r in it if ("u" in mine[r][5] if r in mine else False) != (r in new.unique)],
         "the plugin and the site disagree about a unique map drop")
    # old items keep their price ("the economy does not move"): names the base price lists know
    known = set()
    for f in ["steam"] + ["m_" + m for m in MARKETS]:
        p = os.path.join(base, f + ".json")
        if os.path.isfile(p):
            known.update(item_name(k) for k in json.load(open(p, encoding="utf-8")))
    moved = [] if allow_prices else [r for r in things if r in old.items and it[r]["name"] in known
                                     and old.price(r) > NEVER_SOLD and abs(old.price(r) - new.price(r)) > 0.005]
    rule("old prices", moved, "the price of an old item changed (wanted? run with --allow-prices)")
    return bad, n


# ------------------------------------------------------------------ things a person should look at

def look_at(new, old, fresh, catalog, game, seen_path):
    """(lines, the new seen.json)"""
    out = []
    it = new.items
    tsv = rules_tsv(catalog)
    maps = dict(x.split(":") for x in tsv.get("box_maps", "").split(" ") if ":" in x)
    nopic = [it[r]["name"] for r in fresh if not it[r].get("img")]
    if nopic:
        out.append(f"no picture in the game files: {some(nopic)}")
    # the plugin's own tables (what it needs to put the item on a player)
    for t in sorted({it[r]["t"] for r in fresh} - {8, 10}):
        files = [("weapon_skins.tsv", (0, 2)), ("knife_skins.tsv", (0, 2))] if t == 0 else [LOADER_TSV[t]]
        if t in (6, 7):   # patches / graffiti: the plugin takes them from the website, it has no table of its own
            continue
        keys = {"_".join(f[c] for c in cols) for name, cols in files for f in rows(os.path.join(catalog, name)) if len(f) > cols[-1]}
        lost = [it[r]["name"] for r in fresh if it[r]["t"] == t and str(it[r]["k"]) not in keys
                and not it[r].get("vanilla") and not str(it[r]["k"]).startswith("h")]
        if lost:
            out.append(f"the plugin can not show it yet (not in {files[0][0]}): {some(lost)}")
    # a new gun / knife: the only things that still need a person
    spots = {x.split(":")[0] for x in tsv.get("sticker_spots", "").split(" ")}
    for d, w in new.weapons.items():
        if d in old.weapons:
            continue
        if w.get("knife"):
            out.append(f"NEW KNIFE {w['name']}: its own Knife Case is made when a market has prices; look at it once in the game")
        else:
            out.append(f"NEW GUN {w['name']}: look at it once in the game" + (
                "" if str(d) in spots else "; its sticker spots are not known (STICKER_SPOTS in build_data.py), the 5th sticker can be wrong")
                + ("" if w.get("slot") else "; unknown kind of gun, it is in no Weapon Type Case"))
    for r in fresh:
        key = str(it[r]["k"])
        if it[r]["t"] != 8 or key not in new.cases:
            continue
        c = new.cases[key]
        if c["kind"] == "souvenir" and key not in maps:
            out.append(f"{c['name']}: the game does not say which map, no map drop for it")
        above = [x["name"] for k, x in new.cases.items() if x["category"] == c["category"] and x["order"] > c["order"] and k in old.cases]
        if c["category"] in ORDERED and above and old.cases:
            out.append(f"{c['name']} is not on top of {c['category']} (no date in the game) - under {above[-1]}")
    if new.medal and old.year and new.year > old.year and len(new.medal) != 6:
        out.append(f"the {new.year} Service Medal has {len(new.medal)} levels, not 6")
    # things of the game that no part of UCO knows: compared with the last run
    seen_new = {"sections": [], "items": []}
    ig = os.path.join(game, "items_game.txt")
    if os.path.isfile(ig):
        root = bd.kv_parse(open(ig, encoding="utf-8", errors="replace").read())["items_game"][0]
        en = {}
        for m in re.finditer(r'^\s*"([^"]+)"\s+"((?:[^"\\]|\\.)*)"', open(os.path.join(game, "csgo_english.txt"),
                             encoding="utf-8-sig", errors="replace").read(), re.M):
            en.setdefault(m.group(1).lower(), m.group(2))
        defs = bd.merged(root, "items")
        seen_new = {"sections": sorted(root), "items": sorted((k for k in defs if k.isdigit()), key=int)}
        try:
            seen = json.load(open(seen_path, encoding="utf-8"))
            s_old, i_old = set(seen["sections"]), set(seen["items"])
        except (OSError, ValueError, KeyError, TypeError):
            s_old = i_old = None   # the first run: nothing to compare with
        if s_old is not None:
            for s in sorted(set(root) - s_old):
                out.append(f"NEW KIND OF THING in the game: \"{s}\" - UCO does not know it (the site and the plugin need new code)")
            used = {str(d) for d in new.weapons} | {str(x.get("defindex")) for x in it.values() if x["t"] in (0, 1, 2, 5, 8, 10)}
            rest = []
            for d in seen_new["items"]:
                if d not in i_old and d not in used:
                    tok = bd.g(defs[d], "item_name") or ""
                    rest.append(en.get(tok.lstrip("#").lower()) or bd.g(defs[d], "name") or d)
            if rest:
                out.append(f"{len(rest)} new things of the game that UCO does not use: {some(sorted(set(rest)), 6)}")
    return out, seen_new


def moved_lines(new, old):
    """old items whose place changed: "6 old items: rank 40 reward -> unique map drop (...)" """
    by = collections.defaultdict(list)
    for r, x in new.items.items():
        if r in old.items and x["t"] not in (8, 10):
            a, b = old.place(r), new.place(r)
            if a != b:
                by[(a, b)].append(r)
    out = []
    for (a, b), refs in sorted(by.items()):
        to = some(sorted({new.cases[k]["name"] for r in refs for k in new.inside[r]}), 3) if b == "box" else b
        out.append(f"{len(refs)} old item{'s' if len(refs) > 1 else ''}: {a} -> {to} ({some([new.items[r]['name'] for r in sorted(refs)], 3)})")
    return out


def main():
    a, o = sys.argv[1:], {}
    while a:
        if a[0] == "--allow-prices":
            o["allow-prices"] = True
            a = a[1:]
        elif a[0][2:] in ("new", "old", "catalog", "game", "base", "seen", "out", "list") and len(a) > 1:
            o[a[0][2:]] = a[1]
            a = a[2:]
        else:
            print(__doc__)
            return 2
    new, old = Data(o["new"]), Data(o["old"])
    fresh = sorted(r for r in new.items if r not in old.items)
    maps = dict(x.split(":") for x in rules_tsv(o["catalog"]).get("box_maps", "").split(" ") if ":" in x)
    broken, n = check_rules(new, old, o["catalog"], o["base"], o.get("allow-prices", False))
    look, seen = look_at(new, old, fresh, o["catalog"], o["game"], o["seen"])
    res = {"placed": {r: {"w": new.where(r, maps)[:200], "p": round(new.price(r), 2)} for r in fresh},
           "moved": moved_lines(new, old), "look": look, "broken": broken, "rules": n, "seen": seen}
    tmp = o["out"] + ".tmp"
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    os.replace(tmp, o["out"])
    if "list" in o:
        with open(o["list"], "w", encoding="utf-8", newline="\n") as f:
            f.write("# ref\tname\twhere\tprice\n")
            for r in sorted(new.items, key=lambda r: (new.items[r]["t"], new.items[r]["name"])):
                f.write(f"{r}\t{new.items[r]['name']}\t{new.where(r, maps)}\t{new.price(r):.2f}\n")
    print(f"packing: {len(fresh)} new items, {len(res['moved'])} moves, {len(look)} to look at, {n} catalog rules checked, "
          f"{len(broken)} broken")
    for x in broken + look:
        print("  " + x)
    return 0


if __name__ == "__main__":
    sys.exit(main())
