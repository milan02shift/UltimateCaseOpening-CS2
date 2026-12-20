"""
CS2 game data -> UCO website data (site/app/data/*.php). Author: mln&Clody

  python -I tools/build_data.py [--vpk <pak01_dir.vpk>] [--prices <folder>] [--out <app/data>] [--pub <public>]
                                [--loader <UCOLoader/src/catalog>] [--rare <rare_lists.json>]
  (tools/uco_update.py runs it on the server after every CS2 update - see that file)

Source = CS2's OWN files, read straight out of pak01_dir.vpk (nothing from CS:GO):
  scripts/items/items_game.txt  every item, paint kit, sticker kit, charm, music kit, container + its loot list
  resource/csgo_english.txt     the English names
  panorama/images/econ/...      which pictures exist (tools/cs2_pics.py takes them out, see pics.txt)
Prices = market price files in --prices (prices.csgotrader.app/latest/<x>.json, one request each, gzip): steam.json
(Steam market sale averages) + m_<site>.json (lowest listing per site). Steam first, else the plain average of the sites;
Doppler / Gamma Doppler phases = the sites' price of that phase (Steam sells all phases as one item).
Rare special items of the weapon cases (knives / gloves) = tools/rare_lists.json: items_game.txt NAMES the list of
every case, but what is inside lives on Valve's servers.

Where an item goes (tools/PACKING.md): the containers hold what CS2's own containers (+ the site's Weapon Type / Knife /
Glove cases, the game's agent dossiers) hold; EVERY item in no container is a UNIQUE map drop (unique.php) - not
tradable / not marketable (old Service Medals, operation coins ...) AND market items no CS2 case has (store music kits,
stickers / graffiti / charms / pins without a capsule, NO_CASE below).

Writes (PHP arrays: opcache keeps them in memory) into --out, each through a temp file + rename:
  items.php     "<type>:<key>" -> item. Types (uc_items.type): 0 weapon skin / knife (key <def>_<paint>, <def>_0 =
                plain knife), 1 gloves (<def>_<paint>), 2 agent (def), 3 sticker (kit id), 4 music kit (id),
                5 pin / coin / medal (def), 6 patch (kit id), 7 graffiti (kit id), 8 container (def or custom key),
                9 charm (keychain def id, or h<reel> = souvenir highlight charm)
  weapons.php   weapon def -> name, class, slot, team, knife, sticker_slots
  paints.php    paint kit id -> name, rarity, wear range (custom skins: any finish on any gun)
  cases.php     container key -> name, category, kind, defindex, price, return, items, rare, rare_pool, order, img
  pools.php     rare list name -> items
  unique.php    unique map drops: maps WITHOUT them, players -> drops, items
  souvenir.php  souvenir package -> tournament event; event -> name + gold sticker kits; package -> highlight charms
  prices.php    "<type>:<key>" -> price (+ FN..BS, ST_FN..ST_BS, SV_FN..SV_BS for skins, ST for music kits)
  activity.php  daily activity goals (shown on the site)
  catalog.php   sticker / patch places, base weapon pictures, default pictures
  pics.txt      "<vpk picture path>\t<site file>" of every picture used (input of tools/cs2_pics.py)
"""
import collections
import json
import os
import random
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from vpk import Vpk  # noqa: E402

ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "site", "app", "data")
PUB = os.path.join(ROOT, "site", "public")
VPK = ""        # --vpk <CS2>/game/csgo/pak01_dir.vpk
PRICES = os.path.join(ROOT, "prices_base")   # tools/fetch_prices.py
# pictures the game does not have, made by hand from its own pictures:
# econ path -> site file under site/public (tools/hand_pics/ has how each was made)
HAND_PICS = {
    # Budapest 2025 Overpass Souvenir Package: the game has its model, no picture -> the Nuke package + the gold
    # Overpass map badge (tools/hand_pics/overpass_package.php)
    "econ/tournaments/bud2025/crate_bud2025_promo_de_overpass": "img/econ/tournaments/bud2025/crate_bud2025_promo_de_overpass.webp",
}
# containers with a site picture made by hand instead of the game's (used when it is there, like HAND_PICS):
# CS:GO Graffiti #3 Collection - the game shows a graffiti wall; ours = the game's empty graffiti box + its Recoil AK-47
# graffiti on a green splash (tools/hand_pics/graffiti3_box.php)
OWN_BOX_PICS = {"selfopeningitem_crate_spray_std3": "img/econ/weapon_cases/crate_spray_std3_box.webp"}
# music kits that are free defaults, not drops: in the data, never a unique drop, always in the loader list
FREE_KITS = {"4:70"}
LOADER_OUT = os.path.join(os.path.dirname(ROOT), "UCOLoader", "src", "catalog")   # --loader: the game loader copy
RARE = os.path.join(HERE, "rare_lists.json")   # --rare: the knife / glove lists (tools/uco_update.py keeps its own copy)
MISSING_RARE = {}   # rare list a case uses that RARE does not know -> {case name, def} (written to OUT/missing_rare.json)

RARITY = {"default": 0, "common": 1, "uncommon": 2, "rare": 3, "mythical": 4, "legendary": 5, "ancient": 6, "immortal": 7}
WEARS = (("FN", "Factory New", 0.0, 0.07), ("MW", "Minimal Wear", 0.07, 0.15), ("FT", "Field-Tested", 0.15, 0.38),
         ("WW", "Well-Worn", 0.38, 0.45), ("BS", "Battle-Scarred", 0.45, 1.0))
WEAR_ODDS = {"FN": 0.03, "MW": 0.24, "FT": 0.33, "WW": 0.24, "BS": 0.16}   # UCO open / drop odds (site Items.php)
WEAR_MULT = {"FN": 1.60, "MW": 1.20, "FT": 1.00, "WW": 0.80, "BS": 0.68}   # price of a wear with no market price
ST = "StatTrak\u2122 "
STAR = "\u2605 "
NEVER_SOLD = 0.03
MARKETS = ("bitskins", "buff163", "csfloat", "csgoempire", "csgotm", "csmoney", "skinport", "youpin")   # no trade bots
# Kukri (CS2, Kilowatt 2024) uses the CS2 "_knife" copies of six old finishes; every other knife the old ids
KUKRI = 526
KNIFE_PAINT_COPY = {1478: 5, 1479: 12, 1480: 42, 1481: 43, 1482: 44, 1483: 77}
SERVICE_MEDAL = re.compile(r"^prestige coin (\d{4})")
# a loot list / item set entry "[paint kit]weapon_class": 34 entries have a '-' in the paint kit name
# ([cu_p90-asiimov]weapon_p90, [am_m4a1-s_alloy_orange]...) and 2 have capitals ([cu_bizon_Curse]weapon_bizon), so
# [a-z0-9_]+ is not enough (P90 | Asiimov & co. would be missing from their cases)
LOOT_ENTRY = re.compile(r"\[([^\]\[]+)\]([a-z0-9_]+)$")
# a container with fewer items than this is not made - its item stays a unique map drop
MIN_CASE_ITEMS = 2
# every list of cases goes by release date, the newest on top. items_game.txt has "first_sale_date" on most boxes but NOT
# on the weapon cases, and its own order is not always the release order (CS20 Case is written after the Shattered Web
# Case, Case 2 before Operation Bravo, Battlefield 2042 before the Riptide sticker collection). No date anywhere = the
# place where items_game.txt added it (the file grows update by update).
WEAPON_CASE_DATES = {
    "4001": "2013/08/14", "4002": "2013/08/14", "4003": "2013/09/19", "4004": "2013/11/08", "4005": "2013/12/18",
    "4009": "2013/12/18", "4010": "2014/02/12", "4011": "2014/02/20", "4017": "2014/05/01", "4018": "2014/07/01",
    "4019": "2014/07/10", "4029": "2014/11/11", "4061": "2015/01/08", "4089": "2015/04/15", "4091": "2015/05/26",
    "4138": "2015/09/17", "4186": "2015/12/08", "4187": "2016/02/17", "4233": "2016/04/27", "4236": "2016/06/15",
    "4281": "2016/08/18", "4288": "2016/11/28", "4351": "2017/03/15", "4352": "2017/05/23", "4403": "2017/09/14",
    "4471": "2018/02/15", "4482": "2018/08/02", "4548": "2018/12/06", "4598": "2019/03/13", "4669": "2019/10/18",
    "4620": "2019/11/18", "4695": "2020/03/31", "4698": "2020/08/06", "4717": "2020/12/03", "4747": "2021/05/03",
    "4790": "2021/09/21", "4818": "2022/01/20", "4846": "2022/07/01", "4880": "2023/02/09", "4904": "2024/02/06",
    "7003": "2024/10/02", "7007": "2025/03/31"}
GAME_DATE_FIX = {"4719": "2020/12/03",   # Recoil Sticker Collection (Operation Broken Fang): the game says 2019/10/1
                 "4600": "2019/11/18"}   # Shattered Web Sticker Collection: the game says 2019/10/1 (copied date)
# a capsule whose game picture is no box (Cologne / Singapore 2026 show the "Major credits" coins) or none = the game's
# empty sticker capsule + 3 random pictures of what is inside (tools/made_pic.php)
PLACEHOLDER_PICS = {"/img/econ/tournaments/major_credits.webp"}
EMPTY_CAPSULE = "panorama/images/econ/weapon_cases/crate_sticker_pack01_png.vtex_c"
# the Weapon Type Cases = the game's yellow case box with the case's own black gun picture
# (site/public/img/econ/case_pics/<key>.png) on its front
YELLOW_BOX = "panorama/images/econ/weapon_cases/crate_community_default_png.vtex_c"
MADE_KINDS = {"sticker_capsule", "charm_capsule", "patch_capsule", "graffiti_box"}
GAME_ORDER_KEPT = {"Collections"}   # by the game's item_sets order (done in the order loop)
CSGO_ORDER = {"Weapon Type Cases", "Knife Cases", "Glove Cases"}   # a fixed order of their own, not dates


def kv_first_lines(text):
    """(section, key) -> line of its first definition in items_game.txt (later line = added by a later update)"""
    pos, depth, last, sec = {}, 0, None, None
    for n, line in enumerate(text.splitlines(), 1):
        s = line.strip()
        if s == "{":
            depth += 1
            if depth == 2:
                sec = last
            elif depth == 3 and sec is not None:
                pos.setdefault((sec, last), n)
        elif s == "}":
            depth -= 1
        else:
            m = re.fullmatch(r'"([^"]*)"', s)
            if m:
                last = m.group(1)
    return pos


CATEGORY_ORDER = ["Weapon Cases", "Souvenir Packages", "Collections", "Sticker Capsules", "Graffiti Boxes",
                  "Patch Capsules", "Charm Capsules", "Agent Capsules", "Music Kit Boxes", "Pins and Collectibles",
                  "Weapon Type Cases", "Knife Cases", "Glove Cases"]
# the site's own cases: weapon type cases in this order, All Knives / All Gloves first, one case per knife / glove type
WEAPON_TYPE_CASES = [("custom_ak_47_case", "AK-47 Case", "weapon_ak47"), ("custom_m4a4_case", "M4A4 Case", "weapon_m4a1"),
                     ("custom_m4a1_s_case", "M4A1-S Case", "weapon_m4a1_silencer"),
                     ("custom_pistol_case", "Pistol Case", "weapon_deagle"), ("custom_heavy_case", "Heavy Case", "weapon_negev"),
                     ("custom_smg_case", "SMG Case", "weapon_p90"), ("custom_rifle_case", "Rifle Case", "weapon_awp")]
# items that are never in any case (unique map drops), even when they are on the market
NO_CASE = {"2:4711"}   # Cmdr. Mae 'Dead Cold' Jamison | SWAT
# the operations of the game's agent dossiers (items character_operator_dossier_op<N>_<grade>). A newer operation: its
# name = the game's "Operation <name> Challenge Coin" of that season number (op12 = CommunitySeasonTwelve...), so its
# agents get their capsules without a change here
OPERATIONS = {"9": "Shattered Web", "09": "Shattered Web", "10": "Broken Fang", "11": "Riptide"}
SEASON_WORDS = {12: "Twelve", 13: "Thirteen", 14: "Fourteen", 15: "Fifteen", 16: "Sixteen", 17: "Seventeen", 18: "Eighteen",
                19: "Nineteen", 20: "Twenty"}
NO_UNIQUE_MAPS = ["de_dust2", "de_mirage", "de_inferno", "de_nuke", "de_anubis", "de_ancient", "de_cache"]
UNIQUE_DROPS = {10: 2, 20: 3, 30: 5}   # players on the server -> unique drops, 10+ only (the loader cfg UniqueDropSteps can change it)
# each gun's own sticker spots on its old (legacy) / new model = the StickerMarkup list of the CS2 weapon model
# (weapons/models/*/weapon_*.vmdl_c; the website's 3D viewer counts the same). The loader tells the game which spot a
# sticker past the model's spots (5th sticker on an AK-47) is measured from.
STICKER_SPOTS = {1: (4, 5), 2: (4, 4), 3: (7, 6), 4: (5, 4), 7: (4, 4), 8: (5, 5), 9: (5, 4), 10: (6, 5), 11: (5, 5),
                 13: (4, 4), 14: (4, 4), 16: (7, 4), 17: (4, 5), 19: (5, 5), 23: (8, 6), 24: (4, 4), 25: (5, 5),
                 26: (4, 4), 27: (4, 4), 28: (4, 4), 29: (5, 5), 30: (5, 4), 31: (5, 5), 32: (5, 6), 33: (6, 6),
                 34: (5, 4), 35: (5, 5), 36: (7, 6), 38: (4, 4), 39: (4, 4), 40: (4, 4), 49: (4, 4), 60: (5, 5),
                 61: (5, 5), 63: (6, 5), 64: (5, 5)}
ACTIVITY = {1: {"hours": 1.0, "money": 50.0}, 2: {"hours": 2.5, "money": 250.0}, 3: {"hours": 3.0, "cases": 1.0},
            4: {"hours": 5.0, "agent_cases": 1.0}, 5: {"hours": 6.0, "money": 500.0, "multiplier": 1.5},
            6: {"hours": 8.0, "cases": 5.0}, 7: {"hours": 10.0, "money": 1000.0}}


# ------------------------------------------------------------------ KeyValues (items_game.txt)

TOK = re.compile(r'"((?:[^"\\]|\\.)*)"|([{}])|//[^\n]*')


def kv_parse(s):
    """KV1 text -> dict; every key -> list of values (duplicate keys kept)"""
    st, key = [{}], None
    for m in TOK.finditer(s):
        if m.group(0).startswith("//"):
            continue
        if m.group(2) == "{":
            d = {}
            st[-1].setdefault(key, []).append(d)
            st.append(d)
            key = None
        elif m.group(2) == "}":
            st.pop()
        elif key is None:
            key = m.group(1)
        else:
            st[-1].setdefault(key, []).append(m.group(1))
            key = None
    return st[0]


def g(d, k):
    v = d.get(k) if isinstance(d, dict) else None
    return v[-1] if isinstance(v, list) else v


def merged(root, sec):
    out = {}
    for blk in root.get(sec, []):
        for k, v in blk.items():
            out[k] = v[-1]
    return out


# ------------------------------------------------------------------ output

def php(v, ind=""):
    if isinstance(v, dict):
        if not v:
            return "[]"
        nxt = ind + " "
        return "[\n" + ",\n".join(nxt + php(k) + "=>" + php(x, nxt) for k, x in v.items()) + "\n" + ind + "]"
    if isinstance(v, (list, tuple)):
        return "[" + ",".join(php(x, ind) for x in v) + "]"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, int):
        return str(v)
    if isinstance(v, float):
        r = repr(v)
        return r if ("." in r or "e" in r or "inf" in r or "nan" in r) else r + ".0"
    if v is None:
        return "null"
    return "'" + str(v).replace("\\", "\\\\").replace("'", "\\'") + "'"


def write(name, data, note):
    path = os.path.join(OUT, name)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        f.write("<?php\n// " + note + "\n// Generated by tools/build_data.py from the CS2 game files - do not edit by hand.\nreturn ")
        f.write(php(data))
        f.write(";\n")
    os.replace(tmp, path)
    print(f"{name}: {len(data)}")


# ------------------------------------------------------------------ prices

class Prices:
    def __init__(self, folder):
        self.steam, self.sites = {}, []
        p = os.path.join(folder, "steam.json")
        if os.path.exists(p):
            self.steam = json.load(open(p, encoding="utf-8"))
        for m in MARKETS:
            p = os.path.join(folder, "m_" + m + ".json")
            if os.path.exists(p):
                self.sites.append(json.load(open(p, encoding="utf-8")))
        # Doppler / Gamma Doppler phases from csgoskins.gg (mean of ALL its stores), optional file:
        # "karambit-doppler-ruby" -> {"factory-new": .., "stattrak-minimal-wear": ..}
        p = os.path.join(folder, "csgoskins_doppler.json")
        self.cgs = json.load(open(p, encoding="utf-8")).get("items", {}) if os.path.exists(p) else {}
        if not self.steam and not self.sites:
            print(f"WARNING: no price files in {folder} - every item gets {NEVER_SOLD}")

    @staticmethod
    def num(v):
        """a site's value -> price or None (number, or {price | starting_at ...}; highest_order = a buy order, skipped)"""
        if isinstance(v, (int, float)) and not isinstance(v, bool):
            return float(v) if v > 0 else None
        if isinstance(v, dict):
            for k in ("price", "starting_at", "suggested_price"):
                x = Prices.num(v.get(k))
                if x:
                    return x
        return None

    @staticmethod
    def phases(v):
        """{phase: price} of a site's Doppler / Gamma Doppler item (buff163 / csfloat: starting_at.doppler, csmoney: doppler)"""
        if not isinstance(v, dict):
            return {}
        d = v.get("doppler")
        if not isinstance(d, dict) and isinstance(v.get("starting_at"), dict):
            d = v["starting_at"].get("doppler")
        return {k: float(x) for k, x in (d or {}).items() if isinstance(x, (int, float)) and x > 0}

    def get_phase(self, name, phase):
        """Steam has ONE item for all Doppler phases; the sites price each phase -> (mean of the sites, how many sites)"""
        m = re.match(r"^(?:\u2605 )?(StatTrak\u2122 |Souvenir )?(.+) \| (.+) \((.+)\)$", name)
        if m and self.cgs:
            slug = lambda t: re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")
            row = self.cgs.get(f"{slug(m.group(2))}-{slug(m.group(3))}-{slug(phase)}") or {}
            x = row.get(("stattrak-" if m.group(1) == ST else "souvenir-" if m.group(1) else "") + slug(m.group(4)))
            if isinstance(x, (int, float)) and x > 0:
                return round(float(x), 2), 99
        vals = [p[phase] for p in (self.phases(site.get(name)) for site in self.sites) if phase in p]
        return (round(sum(vals) / len(vals), 2), len(vals)) if vals else (None, 0)

    def get(self, name):
        """market price of one market_hash_name, None = not on the market"""
        s = self.steam.get(name)
        if isinstance(s, dict):
            for k in ("last_7d", "last_24h", "last_30d", "last_90d"):
                x = s.get(k)
                if isinstance(x, (int, float)) and x > 0:
                    return round(float(x), 2)
        vals = [x for x in (self.num(site.get(name)) for site in self.sites) if x]
        return round(sum(vals) / len(vals), 2) if vals else None


def phase_of(paint_name):
    """Doppler / Gamma Doppler phase of a paint kit ("am_ruby_marbleized" -> "Ruby"), "" = no phase"""
    # only the Doppler kits (am_*_marbleized*, am_*doppler_phase*): "an_emerald" (CZ75 / Dual Berettas / SCAR-20 |
    # Emerald) and "specialist_emerald_web" are not the Gamma Doppler Emerald phase
    if "marbleized" not in paint_name and "doppler" not in paint_name:
        return ""
    for k, ph in (("ruby", "Ruby"), ("sapphire", "Sapphire"), ("blackpearl", "Black Pearl"), ("emerald", "Emerald")):
        if k in paint_name:
            return ph
    m = re.search(r"phase(\d)", paint_name)
    return f"Phase {m.group(1)}" if m and "doppler" in paint_name else ""


def wear_prices(pr, base, wmin, wmax, knife, phase=""):
    """skin / glove market name without wear -> {FN.., ST_FN.., SV_FN..} + expected value 'price' (UCO odds, ST 10 %).
    phase (Doppler / Gamma Doppler): the sites' price of THAT phase first (Steam has one item for all phases)"""
    out, lone = {}, set()
    star = STAR if knife else ""
    rare_phase = phase in ("Ruby", "Sapphire", "Black Pearl", "Emerald")
    for code, wname, lo, hi in WEARS:
        if hi <= wmin or lo >= wmax:
            continue
        for pre, tag in (("", ""), ("ST_", ST), ("SV_", "Souvenir ")):
            if tag == "Souvenir " and knife:
                continue
            mh = f"{star}{tag}{base} ({wname})"
            x, n = pr.get_phase(mh, phase) if phase else (None, 0)
            if x and n == 1:
                lone.add(pre + code)
            if not x and not rare_phase:   # Phase 1-4: the one Steam item is a fair price; Ruby & co. are worth far more
                x = pr.get(mh)
            if x:
                out[pre + code] = x
    # a wear priced by ONE site and > 3x the median of the other wears = a silly listing
    for k in sorted(lone):
        pre = k[:-2]
        others = sorted(v for kk, v in out.items() if kk != k and kk[:-2] == pre and len(kk) == len(k))
        if others and out[k] > 3 * others[len(others) // 2]:
            del out[k]
    have = [c for c, _, lo, hi in WEARS if hi > wmin and lo < wmax]
    if not have:
        have = ["FT"]
    ev, total = 0.0, 0.0
    for c in have:
        p = out.get(c)
        if p is None:   # nearest wear with a price x the UCO wear ratio
            near = [x for x in have if out.get(x)]
            if near:
                n = min(near, key=lambda x: abs([w[0] for w in WEARS].index(x) - [w[0] for w in WEARS].index(c)))
                p = out[n] * WEAR_MULT[c] / WEAR_MULT[n]
        if p is None:
            continue
        stp = out.get("ST_" + c)
        v = p * 0.9 + stp * 0.1 if stp else p
        ev += v * WEAR_ODDS[c]
        total += WEAR_ODDS[c]
    out["price"] = round(ev / total, 2) if total else None
    return out


# ------------------------------------------------------------------ main

def args():
    global OUT, PUB, VPK, PRICES, LOADER_OUT, RARE
    a = sys.argv[1:]
    for i in range(0, len(a) - 1, 2):
        if a[i] == "--out":
            OUT = a[i + 1]
        elif a[i] == "--rare":
            RARE = a[i + 1]
        elif a[i] == "--pub":
            PUB = a[i + 1]
        elif a[i] == "--vpk":
            VPK = a[i + 1]
        elif a[i] == "--prices":
            PRICES = a[i + 1]
        elif a[i] == "--loader":
            LOADER_OUT = a[i + 1]
        else:
            print(__doc__)
            sys.exit(2)


def main():
    args()
    if not VPK:
        print("--vpk <CS2 folder>/game/csgo/pak01_dir.vpk is missing")
        return 2
    v = Vpk(VPK)
    ig_text = v.read("scripts/items/items_game.txt").decode("utf-8", "replace")
    root = kv_parse(ig_text)["items_game"][0]
    ig_lines = kv_first_lines(ig_text)   # where each box / list / set was added
    en_tok = {}
    for m in re.finditer(r'^\s*"([^"]+)"\s+"((?:[^"\\]|\\.)*)"',
                         v.read("resource/csgo_english.txt").decode("utf-8-sig", "replace"), re.M):
        en_tok.setdefault(m.group(1).lower(), m.group(2).replace('\\"', '"').replace("\\n", " "))
    img_set = {n for n in v.entries if n.startswith("panorama/images/econ/") and n.endswith("_png.vtex_c")}
    # new collection icons are vector only (set_timed_drops_achroma / _exuberant: no _png) -> the SVG itself
    svg_set = {n for n in v.entries if n.startswith("panorama/images/econ/") and n.endswith(".vsvg_c")}
    pr = Prices(PRICES)
    os.makedirs(OUT, exist_ok=True)

    def en(tok):
        return en_tok.get((tok or "").lstrip("#").lower(), "") if tok else ""

    pics = {}

    def pic(econ_path, *suffixes):
        """econ path ("econ/x/y") -> site picture "/img/econ/x/y.webp" (+ pics.txt line), "" = no picture"""
        if not econ_path:
            return ""
        for s in suffixes or ("",):
            src = f"panorama/images/{econ_path}{s}_png.vtex_c"
            if src in img_set:
                rel = f"img/{econ_path}{s}.webp"
                pics[src] = rel
                return "/" + rel
        src = f"panorama/images/{econ_path}.vsvg_c"
        if src in svg_set:
            rel = f"img/{econ_path}.svg"
            pics[src] = rel
            return "/" + rel
        hand = HAND_PICS.get(econ_path)
        if hand and os.path.exists(os.path.join(PUB, *hand.split("/"))):   # --pub (the live site)
            return "/" + hand
        return ""

    items_def, prefabs = merged(root, "items"), merged(root, "prefabs")

    def operation(num):
        """agent dossier number ("11") -> operation name"""
        if num in OPERATIONS:
            return OPERATIONS[num]
        rx = re.compile(r"csgo_collectible_communityseason" + SEASON_WORDS.get(int(num), "?").lower() + r"\d{4}_coin1$")
        for tok, text in en_tok.items():
            m = re.match(r"(?:Operation )?(.+?) Challenge Coin$", text) if rx.match(tok) else None
            if m:
                return m.group(1)
        return f"Operation {int(num)}"

    def chain(it, seen=()):
        out = []
        for p in (g(it, "prefab") or "").split():
            if p in seen:
                continue
            out.append(p)
            if p in prefabs:
                out += chain(prefabs[p], seen + (p,))
        return out

    def inh(it, key):
        x = g(it, key)
        if x is not None:
            return x
        for p in chain(it):
            if p in prefabs and g(prefabs[p], key) is not None:
                return g(prefabs[p], key)
        return None

    def attr(it, name):
        """item attribute value (own attributes first, then the prefabs')"""
        for src in [it] + [prefabs[p] for p in chain(it) if p in prefabs]:
            a = g(src, "attributes")
            if isinstance(a, dict) and name in a:
                x = g(a, name)
                return g(x, "value") if isinstance(x, dict) else x
        return None

    def teams(it):
        for src in [it] + [prefabs[p] for p in chain(it) if p in prefabs]:
            u = g(src, "used_by_classes")
            if isinstance(u, dict):
                return (2 if "terrorists" in u else 0) | (3 if "counter-terrorists" in u else 0) if len(u) == 1 else 0
        return 0

    # ---------------- base weapons / knives / gloves
    weapons, knives, gloves = {}, {}, {}
    for idx, it in items_def.items():
        ch = chain(it)
        nm = g(it, "name") or ""
        if not idx.isdigit():
            continue
        if "melee" in ch or nm in ("weapon_knife", "weapon_knife_t"):
            knives[nm] = (int(idx), it, ch)
        elif "hands" in ch:
            gloves[nm] = (int(idx), it, ch)
        elif "weapon_base" in ch and nm.startswith("weapon_"):
            weapons[nm] = (int(idx), it, ch)

    def slot_of(ch, cls):
        if cls == "weapon_taser":
            return "taser"
        if any(p in ("shotgun", "machinegun") for p in ch):
            return "heavy"
        if "sniper_rifle" in ch:
            return "sniper"
        return next((c for c in ("secondary", "smg", "rifle", "grenade", "equipment", "c4") if any(c in p for p in ch)), "")

    # weapons the site shows (guns + Zeus; skins + stickers + charms on them: these 35 + C4)
    guns = {n: x for n, x in weapons.items() if slot_of(x[2], n) in ("secondary", "smg", "rifle", "sniper", "heavy", "taser")}
    wtab = {}
    for n, (d, it, ch) in guns.items():
        t = teams(it)
        wtab[d] = {"name": en(inh(it, "item_name")), "class": n, "slot": "pistol" if slot_of(ch, n) == "secondary" else slot_of(ch, n),
                   "team": t, "knife": 0, "sticker_slots": 5}
    for n, (d, it, ch) in knives.items():
        if n in ("weapon_knifegg", "weapon_knife_ghost") or not en(inh(it, "item_name")):
            continue
        wtab[d] = {"name": en(inh(it, "item_name")), "class": n, "slot": "knife", "team": teams(it), "knife": 1, "sticker_slots": 0}
    write("weapons.php", dict(sorted(wtab.items())), "weapons + knives by defindex (CS2)")

    # ---------------- paint kits
    pk = merged(root, "paint_kits")
    pk_by_name = {g(x, "name"): (int(k), x) for k, x in pk.items() if g(x, "name") and k.isdigit()}
    pk_rar = merged(root, "paint_kits_rarity")
    paints = {}
    for name, (pid, x) in pk_by_name.items():
        e = en(g(x, "description_tag"))
        if pid == 0 or not e:
            continue
        paints[pid] = {"name": e, "rarity": RARITY.get(pk_rar.get(name, ""), 1),
                       "wear_min": float(g(x, "wear_remap_min") or 0.06), "wear_max": float(g(x, "wear_remap_max") or 0.80)}
    write("paints.php", dict(sorted(paints.items())), "paint kits by id (custom skins: any finish on any gun / knife)")

    # ---------------- loot lists: the rarity the game SHOWS for a pair = the rarity of its list
    cll = merged(root, "client_loot_lists")
    rev = merged(root, "revolving_loot_lists")
    shown = {}
    for lname, lv in cll.items():
        suf = lname.rsplit("_", 1)[-1]
        if suf in RARITY and isinstance(lv, dict):
            for k in lv:
                m = re.match(LOOT_ENTRY, k)
                if m:
                    shown.setdefault((m.group(2), m.group(1)), suf)

    items, prices = {}, {}

    def add(t, key, it, price_info):
        it["t"], it["k"] = t, str(key)
        ref = f"{t}:{key}"
        items[ref] = it
        if isinstance(price_info, dict):
            p = {k: x for k, x in price_info.items() if x is not None}
            if p.get("price") is not None:
                prices[ref] = p
        elif price_info is not None:
            prices[ref] = {"price": price_info}
        return ref

    # ---------------- skins (guns, Zeus, knives) + gloves: every pair the game has a picture of or puts in a loot list
    bases = sorted(list(guns) + list(knives) + list(gloves), key=len, reverse=True)
    combos = set()
    for p in img_set:
        m = re.match(r"panorama/images/econ/default_generated/(.+)_light_png\.vtex_c$", p)
        if m:
            s = m.group(1)
            b = next((b for b in bases if s.startswith(b + "_")), None)
            if b and s[len(b) + 1:] in pk_by_name:
                combos.add((b, s[len(b) + 1:]))
    txt_pairs = set()
    for lv in cll.values():
        if isinstance(lv, dict):
            for k in lv:
                m = re.match(LOOT_ENTRY, k)
                if m and m.group(2) in bases and m.group(1) in pk_by_name:
                    txt_pairs.add((m.group(2), m.group(1)))
    skin_ref = {}   # (class, paint name) -> ref
    for b, pname in sorted(combos | txt_pairs):
        pid, x = pk_by_name[pname]
        if pid == 0:
            continue
        is_knife, is_glove = b in knives, b in gloves
        d, it, ch = (knives.get(b) or gloves.get(b) or guns.get(b))
        if is_knife and (b in ("weapon_knifegg", "weapon_knife_ghost") or d not in wtab):
            continue
        # one market item per knife + finish name: the Kukri uses the CS2 copies, every other knife the old kit
        if is_knife and (pid in (KNIFE_PAINT_COPY.values() if d == KUKRI else KNIFE_PAINT_COPY)):
            continue
        base_name = en(inh(it, "item_name"))
        fin = en(g(x, "description_tag"))
        if not base_name or not fin:
            continue
        full = f"{base_name} | {fin}"
        wmin, wmax = float(g(x, "wear_remap_min") or 0.06), float(g(x, "wear_remap_max") or 0.80)
        img = pic(f"econ/default_generated/{b}_{pname.lower()}", "_light")   # game picture names are lower case
        for worn in ("_medium", "_heavy"):
            pic(f"econ/default_generated/{b}_{pname.lower()}", worn)
        if is_glove:
            # "kit" = the paint kit's own name: the 3D viewer's loadout_gloves wants "class|kit" (agent wearing his gloves)
            ref = add(1, f"{d}_{pid}", {"name": STAR + full, "rarity": 99, "defindex": d, "class": b, "paint": pid, "kit": pname,
                                        "wear_min": wmin, "wear_max": wmax, "special": 1, "img": img},
                      wear_prices(pr, full, wmin, wmax, True, phase_of(pname)))
        else:
            if is_knife:
                rar = 6
            elif (b, pname) in shown:
                rar = RARITY.get(shown[(b, pname)], 1)
            else:
                # in no case list: the paint kit's own rarity + (the gun's rarity - 1) like the game - Deagle, Glock,
                # AK-47, AWP, M4A4, P2000, M4A1-S, USP-S are "uncommon" = one grade up (USP-S | Orion = Classified;
                # checked on 1446 skins in case lists)
                rar = min(RARITY.get(pk_rar.get(pname, ""), 1) + RARITY.get(inh(it, "item_rarity") or "common", 1) - 1, 7)
            ref = add(0, f"{d}_{pid}", {"name": (STAR if is_knife else "") + full, "rarity": rar, "defindex": d, "class": b,
                                        "paint": pid, "wear_min": wmin, "wear_max": wmax, "knife": int(is_knife), "img": img},
                      wear_prices(pr, full, wmin, wmax, is_knife, phase_of(pname)))
        skin_ref[(b, pname)] = ref
    # plain knives (no finish): "★ Karambit" - one market item for every wear, no float
    for n, (d, it, ch) in knives.items():
        if d not in wtab or n in ("weapon_knife", "weapon_knife_t"):
            continue
        name = en(inh(it, "item_name"))
        p = pr.get(STAR + name)
        stp = pr.get(STAR + ST + name)
        info = {"price": round(p * 0.9 + stp * 0.1, 2) if p and stp else p}
        for c in ("FN", "MW", "FT", "WW", "BS"):
            if p:
                info[c] = p
            if stp:
                info["ST_" + c] = stp
        add(0, f"{d}_0", {"name": STAR + name, "rarity": 6, "defindex": d, "class": n, "paint": 0, "wear_min": 0.0,
                          "wear_max": 0.0, "knife": 1, "vanilla": 1,
                          "img": pic(g(it, "image_inventory") or f"econ/weapons/base_weapons/{n}")}, info)

    # ---------------- agents
    agent_by_name = {}
    for idx, it in items_def.items():
        ch = chain(it)
        if "customplayer" not in ch or not idx.isdigit():
            continue
        r = g(it, "item_rarity") or inh(it, "item_rarity") or ""
        name = en(inh(it, "item_name"))
        if r in ("", "common", "default") or not name:
            continue
        team = teams(it)
        ref = add(2, idx, {"name": name, "rarity": RARITY.get(r, 3), "defindex": int(idx), "model": g(it, "model_player") or "",
                           "code": g(it, "name") or "",
                           "team": team, "img": pic(g(it, "image_inventory"))}, pr.get(name))
        agent_by_name[g(it, "name")] = ref

    # ---------------- sticker kits: stickers / patches / graffiti
    sk = merged(root, "sticker_kits")
    spray_kits = set()
    for lv in cll.values():
        if isinstance(lv, dict):
            for k in lv:
                m = re.match(r"\[([^\]\[]+)\]spray$", k)
                if m:
                    spray_kits.add(m.group(1))
    tinted = collections.defaultdict(list)   # "Sealed Graffiti | X" -> its colour items "Sealed Graffiti | X (Brick Red)"
    for n in pr.steam:
        m = re.match(r"^(Sealed Graffiti \| .+) \([^()]+\)$", n)
        if m:
            tinted[m.group(1)].append(n)
    kit_ref = {}
    for k, x in sk.items():
        if not k.isdigit() or k == "0":
            continue
        nm = g(x, "name") or ""
        e = en(g(x, "item_name"))
        if not e:
            continue
        r = RARITY.get(g(x, "item_rarity") or "", 1)
        if g(x, "patch_material"):
            ref = add(6, k, {"name": "Patch | " + e, "rarity": r, "defindex": int(k), "material": g(x, "patch_material"),
                             "img": pic("econ/patches/" + g(x, "patch_material"))}, pr.get("Patch | " + e))
            kit_ref[("patch", nm)] = ref
        elif g(x, "sticker_material") and (nm in spray_kits or nm.startswith("spray_") or nm.endswith("_graffiti")
                                           or (g(x, "item_name") or "").lower().startswith("#spraykit")):
            mat = g(x, "sticker_material")
            base = "Sealed Graffiti | " + e
            p = pr.get(base)
            if p is None:   # tinted graffiti: one market item per colour -> average of the colours
                vals = [x for x in (pr.get(n) for n in tinted.get(base, [])) if x]
                p = round(sum(vals) / len(vals), 2) if vals else None
            ref = add(7, k, {"name": base, "rarity": r, "defindex": int(k), "material": mat,
                             "img": pic("econ/stickers/" + mat)}, p)
            kit_ref[("spray", nm)] = ref
        elif g(x, "sticker_material"):
            mat = g(x, "sticker_material")
            ev = int(g(x, "tournament_event_id") or 0)
            ref = add(3, k, {"name": "Sticker | " + e, "rarity": r, "defindex": int(k), "material": mat, "event": ev,
                             "img": pic("econ/stickers/" + mat)}, pr.get("Sticker | " + e))
            kit_ref[("sticker", nm)] = ref

    # ---------------- music kits (1 / 2 / 70 = the game's own Valve kits = the default, not items:
    # 70 "Valve, CS:GO" (valve_01) is the kit CS:GO players have free next to CS2, 2 = the CS:GO 2012 one)
    music_ref = {}
    for k, x in merged(root, "music_definitions").items():
        if not k.isdigit() or int(k) <= 2:
            continue
        e = en(g(x, "loc_name"))
        if not e:
            continue
        name = "Music Kit | " + e
        p, stp = pr.get(name), pr.get(ST + name)
        info = {"price": p}
        if stp:
            info["ST"] = stp
        if f"4:{k}" in FREE_KITS:
            info = None   # free default: no price
        music_ref[g(x, "name")] = add(4, k, {"name": name, "rarity": 3, "defindex": 0, "music_id": int(k),
                                              "img": pic(g(x, "image_inventory"))}, info)

    # ---------------- pins / coins / medals
    coin_ref = {}
    for idx, it in items_def.items():
        ch = chain(it)
        if not idx.isdigit() or not any("collectible" in p or "pin" in p for p in ch):
            continue
        if "weapon_case_base" in ch or "csgo_tool" in ch:
            continue
        name = en(inh(it, "item_name"))
        if not name:
            continue
        nm = g(it, "name") or ""
        m = SERVICE_MEDAL.match(nm)
        if m:   # "2026 Service Medal" + its level (6 levels a year in CS2)
            lv = re.search(r"level (\d+)", nm)
            name = f"{name} (Level {lv.group(1) if lv else 1})"
        coin_ref[nm] = add(5, idx, {"name": name, "rarity": RARITY.get(inh(it, "item_rarity") or "", 6), "defindex": int(idx),
                                    "kind": next((c for c in ("commodity_pin", "map_token", "collectible_untradable", "collectible")
                                                  if c in ch), ch[0] if ch else ""),
                                    "medal_year": int(m.group(1)) if m else 0, "img": pic(g(it, "image_inventory"))},
                           pr.get(name))

    # ---------------- charms (keychains) + souvenir highlight charms
    kd = merged(root, "keychain_definitions")
    kc_ref, kc_base, kc_reel = {}, {}, {}
    for k, x in kd.items():
        if not k.isdigit():
            continue
        nm = g(x, "name") or ""
        if g(x, "highlight_reel"):
            kc_reel[nm] = g(x, "highlight_reel")   # a highlight charm: its site item is made from highlight_reels below
            continue
        kc_base[nm] = (int(k), x)
        e = en(g(x, "loc_name"))
        if not e or nm == "kc_sticker_display_case":
            continue
        kc_ref[nm] = add(9, k, {"name": "Charm | " + e, "rarity": RARITY.get(g(x, "item_rarity") or "", 3), "defindex": int(k),
                                "code": nm,
                                "img": pic(g(x, "image_inventory"))}, pr.get("Charm | " + e))
    reels = merged(root, "highlight_reels")
    reel_ref = collections.defaultdict(list)   # (event, map) -> refs
    reel_by_id = {}   # highlight reel id -> ref (the Cologne 2026 Highlight packs list them by keychain name)
    for k, x in reels.items():
        rid = g(x, "id") or ""
        ev = int(g(x, "tournament event id") or 0)
        loc = en("HighlightReel_" + rid)
        evname = " ".join(en(f"CSGO_Tournament_Event_NameShort_{ev}").split()[-2:])   # "BLAST.tv Austin 2025" -> "Austin 2025"
        tag = rid.split("_", 1)[0]
        if not loc or not evname:
            continue
        base = kc_base.get("kc_" + tag)
        name = f"Souvenir Charm | {evname} Highlight | {loc}"
        ref = add(9, "h" + k, {"name": name, "rarity": 6, "defindex": base[0] if base else 0, "reel": rid, "event": ev,
                               "code": "kc_" + tag,
                               "map": g(x, "map") or "", "img": pic(f"econ/keychains/{tag}/kc_{tag}")}, pr.get(name))
        reel_ref[(ev, g(x, "map") or "")].append(ref)
        reel_by_id[rid] = ref

    # ---------------- containers
    def resolve(lname, seen=None):
        """loot list -> item refs (recursive), unusual list names (rare lists), produces StatTrak?"""
        seen = seen if seen is not None else set()
        out, rare, flags = [], [], set()
        if lname in seen:
            return out, rare, flags
        seen.add(lname)
        lv = cll.get(lname)
        if not isinstance(lv, dict):
            if lname.endswith("_unusual") or lname == "unusual_revolving_list":
                rare.append(lname)
            return out, rare, flags
        for k in lv:
            m = re.match(LOOT_ENTRY, k)
            ref = None
            if m:
                a, b = m.group(1), m.group(2)
                if b in ("sticker", "patch", "spray"):
                    ref = kit_ref.get((b, a))
                elif b == "keychain":
                    ref = kc_ref.get(a) or reel_by_id.get(kc_reel.get(a, ""))
                elif b == "musickit":
                    ref = music_ref.get(a)
                else:
                    ref = skin_ref.get((b, a))
            elif k in cll:
                o, r, f = resolve(k, seen)
                out += o
                rare += r
                flags |= f
                continue
            elif k in ("will_produce_stattrak", "match_highlight_reel_keychain"):
                flags.add(k)
            elif k.endswith("_unusual") or k == "unusual_revolving_list":
                rare.append(k)
            elif k.startswith("customplayer_"):
                ref = agent_by_name.get(k)
            else:
                ref = coin_ref.get(k)
            if ref and ref not in out:
                out.append(ref)
        return out, rare, flags

    rare_lists = json.load(open(RARE, encoding="utf-8"))["lists"]
    pools = {n: [r for r in refs if r in items] for n, refs in rare_lists.items()}
    write("pools.php", pools, "rare special item lists (knives / gloves) of the weapon cases")

    cases, sv_pkg, sv_hl = {}, {}, {}
    set_has_box = set()
    box_map, set_map = {}, {}   # case key -> map of a souvenir package, item set -> map (the loader's map souvenirs)
    case_set = {}   # box item id -> its item set (Collections order)
    case_src = {}   # case key -> (items_game section, key) of its definition (release order)
    for idx, it in items_def.items():
        if not idx.isdigit():
            continue
        ser = attr(it, "set supply crate series")
        ch = chain(it)
        own_list = None
        if not ser or ser not in rev:
            # the self-opening graffiti collections (CS:GO Graffiti #2 / Trolling = Shattered Web, CS:GO Graffiti #3 =
            # Broken Fang star rewards) have no crate series - their graffiti are in loot_list_name
            own_list = g(it, "loot_list_name")
            if not (own_list in cll and "graffiti_box" in ch and (g(it, "name") or "").startswith("selfopeningitem_")):
                continue
        name = en(g(it, "item_name") or inh(it, "item_name"))
        if not name or any(p.startswith("coupon") for p in ch) or "casket" in (g(it, "name") or ""):
            continue
        content, rare, flags = resolve(rev[ser] if own_list is None else own_list)
        if len(content) < MIN_CASE_ITEMS and not rare:   # 1 item = no box, it stays unique
            continue
        stage = g(it, "item_description") or ""
        if stage.startswith("#CSGO_Tournament_Event_Stage_") and en(stage):
            name = f"{name} ({en(stage)})"   # Cologne 2026 Highlight (Stage I) ... (Grand Final)
        for r in rare:
            if r not in pools:
                MISSING_RARE.setdefault(r, {"case": name, "def": int(idx)})
        rare = [r for r in rare if r in pools]
        types = collections.Counter(int(r.split(":")[0]) for r in content)
        top = types.most_common(1)[0][0] if types else 0
        souvenir = any("souvenir" in p for p in ch) or (g(it, "name") or "").endswith("_promo") or "_promo_" in (g(it, "name") or "")
        if souvenir:
            kind, cat = "souvenir", "Souvenir Packages"
        elif top == 0:
            kind, cat = ("collection", "Collections") if "selfopening" in " ".join(ch) and not attr(it, "volatile container") else ("weapon_case", "Weapon Cases")
        else:
            kind, cat = {3: ("sticker_capsule", "Sticker Capsules"), 7: ("graffiti_box", "Graffiti Boxes"),
                         6: ("patch_capsule", "Patch Capsules"), 9: ("charm_capsule", "Charm Capsules"),
                         4: ("music_box", "Music Kit Boxes"), 5: ("pins_capsule", "Pins and Collectibles"),
                         2: ("agent_capsule", "Agent Capsules")}.get(top, ("weapon_case", "Weapon Cases"))
        if kind == "music_box" and "will_produce_stattrak" in flags and not name.startswith("StatTrak"):
            name = ST + name
        tagset = g(g(g(it, "tags") or {}, "ItemSet") or {}, "tag_value")
        if tagset and not souvenir:
            case_set[idx] = tagset
            # a map collection with ONLY souvenir packages (Dust 2, Mirage, Inferno, Nuke, ... 18) gets its own
            # "The ... Collection" too - else its plain skins could not go into a Trade Up
            set_has_box.add(tagset)
        own_pic = OWN_BOX_PICS.get(g(it, "name") or "")
        if own_pic and not os.path.exists(os.path.join(PUB, *own_pic.split("/"))):   # --pub (the live site)
            own_pic = None
        ref = add(8, idx, {"name": name, "rarity": 1, "defindex": int(idx), "kind": kind,
                           "img": "/" + own_pic if own_pic else pic(g(it, "image_inventory") or "")}, pr.get(name))
        cases[idx] = {"name": name, "category": cat, "kind": kind, "defindex": int(idx), "rare_pool": rare[0] if rare else "",
                      "items": content, "rare": []}
        case_src[idx] = ("items", idx)
        if souvenir:
            bm = re.search(r"_((?:de|cs|ar)_[a-z0-9]+)$", g(it, "name") or "")   # crate_bud2025_promo_de_dust2
            if bm:
                box_map[idx] = bm.group(1)
                if tagset:
                    set_map[tagset] = bm.group(1)
            ev = int(attr(it, "tournament event id") or 0)
            if ev:
                sv_pkg[idx] = ev
            mp = re.search(r"_(de|cs|ar)_[a-z0-9]+$", g(it, "name") or "")
            if "match_highlight_reel_keychain" in flags and ev and mp:
                hl = reel_ref.get((ev, mp.group(0)[1:]), [])
                if hl:
                    sv_hl[idx] = hl

    # Armory rewards (CS2 "operational_point_redeemable", item_name "lootlist:<list>"): charm collections, sticker
    # collections ... = containers too; weapon sets among them are made below from item_sets
    item_sets = merged(root, "item_sets")

    def redeemables(node, out):
        if isinstance(node, dict):
            for k, vals in node.items():
                for x in vals:
                    if k == "operational_point_redeemable" and isinstance(x, dict):
                        out.append(x)
                    elif isinstance(x, dict):
                        redeemables(x, out)
        return out
    for r in redeemables(root, []):
        ln = (g(r, "item_name") or "")[len("lootlist:"):] if (g(r, "item_name") or "").startswith("lootlist:") else ""
        if not ln or ln in item_sets or ln not in cll:
            continue
        content, _, _ = resolve(ln)
        if len(content) < MIN_CASE_ITEMS:   # 1 item = no box
            continue
        callout = (g(r, "callout") or "").lstrip("#")
        name = en(callout[:-6] if callout.endswith("_short") else callout) or en(callout)
        key = "ar_" + re.sub(r"^(keychain_pack_|sticker_pack_)", "", ln[:-len("_lootlist")] if ln.endswith("_lootlist") else ln)
        if not name or len(key) > 31 or key in cases:
            continue
        top = collections.Counter(int(x.split(":")[0]) for x in content).most_common(1)[0][0]
        kind, cat = {3: ("sticker_capsule", "Sticker Capsules"), 9: ("charm_capsule", "Charm Capsules"),
                     6: ("patch_capsule", "Patch Capsules"), 7: ("graffiti_box", "Graffiti Boxes")}.get(top, ("collection", "Collections"))
        base = ln[:-len("_lootlist")] if ln.endswith("_lootlist") else ln
        img = (pic(f"econ/weapon_cases/crate_{base}_capsule") or pic(f"econ/weapon_cases/crate_{base}")
               or pic("econ/set_icons/" + (g(r, "ui_set_image") or "")) or "")
        add(8, key, {"name": name, "rarity": 1, "defindex": 0, "kind": kind, "img": img}, pr.get(name))
        cases[key] = {"name": name, "category": cat, "kind": kind, "defindex": 0, "rare_pool": "", "items": content, "rare": []}
        case_src[key] = ("client_loot_lists", ln)
    # collections without a box of their own (map / operation / armory collections) = "set_<name>" containers
    for sname, sx in item_sets.items():
        if sname in set_has_box or not isinstance(sx, dict):
            continue
        content = []
        for k in (g(sx, "items") or {}):
            m = re.match(LOOT_ENTRY, k)
            if m and skin_ref.get((m.group(2), m.group(1))):
                content.append(skin_ref[(m.group(2), m.group(1))])
        name = en(g(sx, "name"))
        if len(content) < MIN_CASE_ITEMS or not name or len(sname) > 31:
            continue
        add(8, sname, {"name": name, "rarity": 1, "defindex": 0, "kind": "collection",
                       "img": pic("econ/set_icons/" + sname)}, None)
        cases[sname] = {"name": name, "category": "Collections", "kind": "collection", "defindex": 0, "rare_pool": "",
                        "items": content, "rare": []}
        case_src[sname] = ("item_sets", sname)

    def value(ref):
        return (prices.get(ref) or {}).get("price") or NEVER_SOLD

    def custom(key, name, cat, kind, content, rare=(), img=""):
        add(8, key, {"name": name, "rarity": 1, "defindex": 0, "kind": kind, "img": img}, None)
        cases[key] = {"name": name, "category": cat, "kind": kind, "defindex": 0, "rare_pool": "",
                      "items": list(content), "rare": list(rare)}

    marketable = {r for r in items if (prices.get(r) or {}).get("price")}
    sk_items = [r for r, it in items.items() if it["t"] == 0 and not it.get("knife") and r in marketable]
    by_class = collections.defaultdict(list)
    for r in sk_items:
        by_class[items[r]["class"]].append(r)
    slot = {wtab[d]["class"]: wtab[d]["slot"] for d in wtab}
    groups = {
        "custom_ak_47_case": by_class["weapon_ak47"], "custom_m4a4_case": by_class["weapon_m4a1"],
        "custom_m4a1_s_case": by_class["weapon_m4a1_silencer"],
        "custom_pistol_case": [r for c, rs in by_class.items() if slot.get(c) in ("pistol", "taser") for r in rs],
        "custom_heavy_case": [r for c, rs in by_class.items() if slot.get(c) == "heavy" for r in rs],
        "custom_smg_case": [r for c, rs in by_class.items() if slot.get(c) == "smg" for r in rs],
        "custom_rifle_case": [r for c, rs in by_class.items() if slot.get(c) in ("rifle", "sniper")
                              and c not in ("weapon_ak47", "weapon_m4a1", "weapon_m4a1_silencer") for r in rs]}
    for key, name, cls in WEAPON_TYPE_CASES:
        # the site's own gun silhouette picture (site/public/img/econ/case_pics/<key>.png, made by tools/case_pics.py),
        # put onto the game's yellow box: made picture "made:box:<box>|@<that png>" (tools/cs2_pics.py + made_pic.php)
        img = f"/img/econ/case_pics/{key}.png"
        if YELLOW_BOX in img_set and os.path.exists(os.path.join(PUB, *img[1:].split("/"))):   # --pub (the live site)
            pics[f"made:box:{YELLOW_BOX}|@{img[1:]}"] = f"img/econ/made/{key}.webp"
            img = f"/img/econ/made/{key}.webp"
        custom(key, name, "Weapon Type Cases", "custom", sorted(groups[key]), img=img)
    kn = [r for r, it in items.items() if it["t"] == 0 and it.get("knife") and r in marketable]
    custom("custom_knife_collection_case", "All Knives Case", "Knife Cases", "custom", [], sorted(kn),
           pic("econ/weapons/base_weapons/weapon_knife"))
    for n, (d, it, ch) in sorted(knives.items(), key=lambda x: en(inh(x[1][1], "item_name"))):
        mine = sorted(r for r in kn if items[r]["defindex"] == d)
        if len(mine) >= MIN_CASE_ITEMS:
            nm = en(inh(it, "item_name"))
            custom("custom_" + re.sub(r"[^a-z0-9]+", "_", nm.lower()).strip("_") + "_case",
                   nm + (" Case" if nm.endswith(("Knife", "Bayonet", "Daggers", "Karambit")) else " Knife Case"),
                   "Knife Cases", "custom", [], mine, pic(g(it, "image_inventory") or f"econ/weapons/base_weapons/{n}"))
    gl = [r for r, it in items.items() if it["t"] == 1 and r in marketable]
    custom("custom_glove_collection_case", "All Gloves Case", "Glove Cases", "custom", [], sorted(gl),
           pic("econ/weapons/base_weapons/ct_gloves"))
    for n, (d, it, ch) in sorted(gloves.items(), key=lambda x: en(inh(x[1][1], "item_name"))):
        mine = sorted(r for r in gl if items[r]["defindex"] == d)
        if len(mine) >= MIN_CASE_ITEMS:
            nm = en(inh(it, "item_name"))
            custom("custom_" + re.sub(r"[^a-z0-9]+", "_", nm.lower()).strip("_") + "_case", nm + " Case", "Glove Cases",
                   "custom", [], mine, items[max(mine, key=value)]["img"])
    # agent capsules = the game's own operation agent dossiers (star rewards: Shattered Web op09, Broken Fang op10,
    # Riptide op11; one per operation and grade, picture = the dossier folder). A dossier holding only NO_CASE agents
    # (Broken Fang "Master Agent - Commander Mae") is not made, she stays a unique map drop. Written oldest operation /
    # lowest grade first = the site shows a category newest first: Riptide Master ... Shattered Web Distinguished.
    grade = {"rare": 3, "mythical": 4, "legendary": 5, "ancient": 6}
    dossiers = []
    for idx, it in items_def.items():
        m = re.match(r"character_operator_dossier_op(\d+)_([a-z]+)\d*$", g(it, "name") or "")
        ln = g(it, "loot_list_name") or ""
        if not idx.isdigit() or not m or ln not in cll:
            continue
        content = [r for r in resolve(ln)[0] if r in items and items[r]["t"] == 2 and r not in NO_CASE]
        name = en(g(it, "item_name"))
        if len(content) >= MIN_CASE_ITEMS and name:
            dossiers.append((int(m.group(1)), grade.get(m.group(2), 0), int(idx), idx, f"{operation(m.group(1))} {name}",
                             content, g(it, "image_inventory") or "econ/weapon_cases/dossier"))
    for *_, idx, name, content, img in sorted(dossiers):
        add(8, idx, {"name": name, "rarity": 1, "defindex": int(idx), "kind": "agent_capsule", "img": pic(img)}, None)
        cases[idx] = {"name": name, "category": "Agent Capsules", "kind": "agent_capsule", "defindex": int(idx),
                      "rare_pool": "", "items": sorted(content), "rare": []}

    # StatTrak only on a skin that really has it = it is in a weapon case / terminal (category Weapon Cases, its knives
    # too) or a StatTrak version is on the market (ST_ price, e.g. M4A4 | Howl). The rest (StatTrak AWP | Dragon Lore ...)
    # never comes StatTrak from the Weapon Type Cases.
    st_ok = set()
    for c in cases.values():
        if c["category"] == "Weapon Cases" and c["kind"] == "weapon_case":
            st_ok.update(c["items"])
            st_ok.update(c["rare"])
            st_ok.update(pools.get(c["rare_pool"], []))
    for r, it in items.items():
        if it["t"] == 0 and (r in st_ok or any(k.startswith("ST_") for k in (prices.get(r) or {}))):
            it["st"] = 1
    print("  skins that can be StatTrak:", sum(1 for it in items.values() if it.get("st")))

    # every market item in no container = a unique map drop - only counted here
    inside = set()
    for c in cases.values():
        inside.update(c["items"])
        inside.update(c["rare"])
        inside.update(pools.get(c["rare_pool"], []))
    for refs in sv_hl.values():
        inside.update(refs)
    extra = collections.Counter(items[r]["t"] for r in marketable if r not in inside and items[r]["t"] != 8)
    print("  market items in no container (-> unique) per type:", dict(sorted(extra.items())))

    # prices + order of the containers
    def contents(c):
        return c["items"] + c["rare"] + pools.get(c["rare_pool"], [])
    # made capsule pictures ("made:capsule:<capsule>|<part>|..." in pics.txt, tools/cs2_pics.py + made_pic.php); the pick
    # is seeded with the case key = the same 3 every build
    src_of = {"/" + rel: src for src, rel in pics.items()}
    for key, c in cases.items():
        it8 = items["8:" + key]
        if c["kind"] not in MADE_KINDS or (it8.get("img") and it8["img"] not in PLACEHOLDER_PICS) or EMPTY_CAPSULE not in img_set:
            continue
        parts = sorted({src_of[items[r]["img"]] for r in contents(c) if items.get(r, {}).get("img") in src_of
                        and src_of[items[r]["img"]].endswith("_png.vtex_c")})
        if parts:
            src = "made:capsule:" + "|".join([EMPTY_CAPSULE] + random.Random(key).sample(parts, min(3, len(parts))))
            pics.setdefault(src, f"img/econ/made/{key}.webp")   # same pictures inside (Cologne 2026 Highlights) = one
            it8["img"] = "/" + pics[src]
            print(f"  made picture: {c['name']} ({min(3, len(parts))} of {len(parts)} pictures inside)")

    # release order of every case: weapon case table / the game's own first_sale_date / the tournament's date,
    # else the date of the box added just before it in items_game.txt
    def day(s):
        p = re.split(r"[/-]", s or "")
        return int(p[0]) * 10000 + int(p[1]) * 100 + int(p[2]) if len(p) == 3 and all(x.isdigit() for x in p) else 0
    ev_of, own_day = {}, {}
    for key in cases:
        it = items_def.get(key) if key.isdigit() else None
        if isinstance(it, dict):
            ev_of[key] = int(attr(it, "tournament event id") or 0)
            # inh: tournament capsules carry the date on their tournament prefab (cologne2026_sticker_capsule_prefab ...)
            own_day[key] = day(WEAPON_CASE_DATES.get(key) or GAME_DATE_FIX.get(key) or inh(it, "first_sale_date"))
    ev_day = {}
    for key, d in own_day.items():
        if d and ev_of.get(key):
            ev_day[ev_of[key]] = min(d, ev_day.get(ev_of[key], d))

    def src_line(key):
        return ig_lines.get(case_src.get(key), 10 ** 9)
    rel, carry = {}, 0
    for key in sorted(cases, key=src_line):
        ev = ev_of.get(key, 0)
        d = own_day.get(key) or ev_day.get(ev) or (max([x for e, x in ev_day.items() if e < ev] or [0]) if ev else 0)
        if d:
            carry = d
        rel[key] = (d or carry, ev, src_line(key))

    order = 0
    set_pos = {s: i for i, s in enumerate(item_sets)}   # items_game item_sets = release order (oldest first)
    for cat in CATEGORY_ORDER + sorted({c["category"] for c in cases.values()} - set(CATEGORY_ORDER)):
        in_cat = [(key, c) for key, c in cases.items() if c["category"] == cat]
        if cat == "Collections":
            # every collection goes by its item set's place: a collection sold as a box (Anubis Collection Package) is
            # made before the box-less sets and would look oldest
            lost = [c["name"] for key, c in in_cat if case_set.get(key, key) not in set_pos]
            if lost:
                print("  WARNING collections with no item set (kept at the bottom):", lost)
            in_cat.sort(key=lambda kc: set_pos.get(case_set.get(kc[0], kc[0]), -1))
        elif cat not in CSGO_ORDER:
            in_cat.sort(key=lambda kc: rel[kc[0]])   # oldest first here, the site shows the newest on top
        for key, c in in_cat:
            p = (prices.get("8:" + key) or {}).get("price")
            if p is None:
                vals = [value(r) for r in contents(c)]
                p = round(sum(vals) / len(vals), 2) if vals else NEVER_SOLD
                prices["8:" + key] = {"price": p}
            c["price"] = p
            c["return"] = round(p * 0.1, 2)
            c["order"] = order
            c["img"] = items["8:" + key].get("img", "")
            order += 1
    cases = dict(sorted(cases.items(), key=lambda kv: kv[1]["order"]))
    write("cases.php", cases, "containers by item_key (order = menu order)")
    with open(os.path.join(OUT, "missing_rare.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(MISSING_RARE, f, indent=1, sort_keys=True)   # empty {} = every case knows its knives / gloves
    if MISSING_RARE:
        print("WARNING: rare lists not in", RARE, "->", MISSING_RARE)

    # ---------------- which box belongs to which map (the loader's map souvenirs): a souvenir package says it in its game
    # name, a collection = the map of its souvenir packages, else the map with the collection's own name ("The 2021 Train
    # Collection" -> de_train). Theme collections (Norse, Havoc ...) have no map
    map_by_name = {}
    for tok, text in en_tok.items():
        m = re.match(r"sfui_map_((?:de|cs|ar)_[a-z0-9]+)$", tok)   # no _night / _scrimmagemap copies
        if m:
            map_by_name.setdefault(text.lower(), m.group(1))
    for key, c in cases.items():
        if c["kind"] == "collection":
            m = re.match(r"The (?:\d{4} )?(.+) Collection(?: Package)?$", c["name"])
            mp = set_map.get(case_set.get(key, key)) or (map_by_name.get(m.group(1).lower()) if m else None)
            if mp:
                box_map[key] = mp

    # ---------------- unique map drops: every item in no container (market price or not)
    for c in cases.values():
        inside.update(contents(c))
    # the NEWEST Service Medal: only the game loader's rank-40 reward, never a unique drop; every
    # older year (also the running one once a newer medal is out) stays unique
    newest_medal = max((it.get("medal_year", 0) for it in items.values() if it["t"] == 5), default=0)
    rank_medal = {r for r, it in items.items() if it["t"] == 5 and newest_medal and it.get("medal_year") == newest_medal}
    uniq = sorted(r for r, it in items.items() if it["t"] != 8 and r not in inside and not it.get("vanilla") and r not in FREE_KITS
                  and r not in rank_medal)
    write("unique.php", {"maps": NO_UNIQUE_MAPS, "drops": UNIQUE_DROPS, "items": uniq},
          "unique map drops: maps WITHOUT them, players -> drops, items (in no container)")

    # ---------------- souvenirs: package -> event; event -> gold sticker kits (logo / teams / player autographs)
    events = {}
    for k, x in sk.items():
        nm = g(x, "name") or ""
        ev = int(g(x, "tournament_event_id") or 0)
        # the GOLD kit = name ENDS with "_gold": "_gold" anywhere would also take the player Golden's paper / foil
        # autographs (boston2018_signature_golden, _golden_foil ... London 2018, Katowice 2019, Berlin 2019) and
        # Cologne 2026 "_gold_champion" / "_gold_ranking"
        if not ev or not nm.endswith("_gold") or "champion" in (g(x, "item_name") or "").lower() \
                or "teampatch" in nm or "graffiti" in nm or g(x, "patch_material"):
            continue
        e = events.setdefault(ev, {"name": en(f"CSGO_Tournament_Event_Name_{ev}"), "logo": [], "teams": {}, "players": {}})
        team, player = int(g(x, "tournament_team_id") or 0), int(g(x, "tournament_player_id") or 0)
        if player and team:
            e["players"].setdefault(team, []).append(k)
        elif team:
            e["teams"].setdefault(team, k)
        else:
            e["logo"].append(k)
    sv_events = {}
    for ev in sorted(set(sv_pkg.values())):
        e = events.get(ev, {"name": en(f"CSGO_Tournament_Event_Name_{ev}"), "logo": [], "teams": {}, "players": {}})
        sv_events[ev] = {"name": e["name"], "logo": ",".join(e["logo"]), "teams": {t: int(kk) for t, kk in sorted(e["teams"].items())},
                         "players": {t: ",".join(ps) for t, ps in sorted(e["players"].items())}}
    write("souvenir.php", {"packages": sv_pkg, "events": sv_events, "highlights": sv_hl},
          "souvenir packages: package -> event, event -> name + gold sticker kits, package -> highlight charms")

    # ---------------- CS2 STORE tools: type 10, bought in the site's Store, used from the inventory; price = the CS2
    # store price (site Cfg tool_prices can change it). Added after the unique pool: never a drop. A Charm Detachment Pack
    # row keeps its charges left in uc_items.seed (3 when bought).
    for key, name, d, path, price, trade in [
            ("casket", "Storage Unit", 1201, "econ/tools/casket", 1.75, False),
            ("tag", "Name Tag", 1200, "econ/tools/tag", 1.75, True),
            ("slab", "Sticker Slab", 4000, "econ/keychains/sticker_display_case/kc_sticker_display_case", 0.45, True),
            ("stswap", "StatTrak\u2122 Swap Tool", 1324, "econ/tools/stattrak_swap_tool", 0.45, True),
            ("detach_pack", "Charm Detachment Pack (X3)", 4950, "econ/tools/keychain_remove_tool_pack", 0.89, False)]:
        it = {"name": name, "rarity": 1, "defindex": d, "img": pic(path), "price": price, "tool": key}
        if not trade:
            it["tradable"], it["marketable"] = 0, 0
        add(10, key, it, None)

    # an item from a case / capsule with no market price yet (new items no market sells yet) = $0.03 until a market has
    # it: the next price fetch (daily 06:00 UTC) writes the real price over it. Here, after the containers' prices (they
    # already count such an item as $0.03) and the marketable / unique sets (unchanged: these items stay what they were
    # there). Unique-pool items are not touched.
    noprice = collections.Counter()
    for r in sorted(inside):
        it = items.get(r)
        if it and it["t"] not in (8, 10) and not (prices.get(r) or {}).get("price"):
            prices.setdefault(r, {})["price"] = NEVER_SOLD
            noprice[it["t"]] += 1
    print("  no market price yet -> $%.2f per type:" % NEVER_SOLD, dict(sorted(noprice.items())))

    write("items.php", items, "UCO item registry, key = \"<type>:<item_key>\" (uc_items.type + item_key)")
    write("prices.php", prices, "USD prices by \"<type>:<item_key>\"")
    write("activity.php", ACTIVITY, "daily activity goals")

    # ---------------- catalog: sticker places, base pictures, defaults
    cat = {"weapons": {}, "agents": {}, "defaults": {}}
    for d, w in wtab.items():
        it = (guns.get(w["class"]) or knives.get(w["class"]))[1]
        cat["weapons"][d] = {"name": w["name"], "class": w["class"],
                             "img": pic(g(it, "image_inventory") or "econ/weapons/base_weapons/" + w["class"]),
                             "stickers": w["sticker_slots"], "pos": [f"Slot {i + 1}" for i in range(w["sticker_slots"])],
                             "knife": w["knife"], "charm": 0 if w["knife"] else 1}
    for r, it in items.items():
        if it["t"] == 2:   # CS2 agents wear patches; 3 places each
            cat["agents"][it["defindex"]] = {"patches": 3, "pos": ["Patch 1", "Patch 2", "Patch 3"], "group": ""}
    for name, rel in (("knife_42", "econ/weapons/base_weapons/weapon_knife"), ("knife_59", "econ/weapons/base_weapons/weapon_knife_t"),
                      ("music_1", "econ/music_kits/valve_cs2_01"), ("music_2", "econ/music_kits/valve_02"), ("music_70", "econ/music_kits/valve_01"),
                      ("gloves", "econ/weapons/base_weapons/t_gloves"), ("agent_t", "econ/characters/customplayer_tm_phoenix"),
                      ("agent_ct", "econ/characters/customplayer_ctm_sas"),
                      # the website's gifts (Gifts::KINDS 0 / 1 / 2): CS:GO's gift pictures, still in CS2's files
                      ("gift_0", "econ/weapon_cases/gift1player"), ("gift_1", "econ/weapon_cases/gift9players"),
                      ("gift_2", "econ/weapon_cases/gift25spectators")):
        p = pic(rel)
        if p:
            cat["defaults"][name] = p
    write("catalog.php", cat, "weapons/knives by def (sticker places, charm), agents by def (patch places), default pictures")

    with open(os.path.join(OUT, "pics.txt"), "w", encoding="utf-8", newline="\n") as f:
        for src, rel in sorted(pics.items()):
            f.write(f"{src}\t{rel}\n")
    print(f"pics.txt: {len(pics)} pictures")

    # ---------------- the game loader's copy (UCOLoader catalog): drop pools + activity goals + unique-drop rules, so
    # the game gives exactly the items the site knows (keys, rarity, price, picture)
    if LOADER_OUT and os.path.isdir(LOADER_OUT):
        uq = set(uniq)
        n = 0
        with open(os.path.join(LOADER_OUT, "uco_items.tsv"), "w", encoding="utf-8", newline="\n") as f:
            f.write("# UCO items for the loader (written by UCOWebsite/tools/build_data.py - do not edit)\n"
                    "# ref\ttype\tkey\trarity\tprice\tflags\tkind\twear_min\twear_max\tname\timg   flags: k knife, g gloves, u unique-drop pool\n")
            for r, it in sorted(items.items()):
                t = it["t"]
                price = (prices.get(r) or {}).get("price") or 0
                fl = ("k" if it.get("knife") else "") + ("g" if t == 1 else "") + ("u" if r in uq else "")
                if t == 10 or (not price and "u" not in fl and r not in FREE_KITS and r not in rank_medal):
                    continue   # never dropped: not on the market, not a unique drop, not the rank-40 medal
                clean = lambda x: str(x).replace("\t", " ").replace("\n", " ")
                f.write(f"{r}\t{t}\t{it['k']}\t{it.get('rarity', 0)}\t{price:.2f}\t{fl}\t{it.get('kind', '')}\t"
                        f"{it.get('wear_min', 0)}\t{it.get('wear_max', 0)}\t"
                        f"{clean(it.get('name', ''))}\t{it.get('img', '')}\n")
                n += 1
        with open(os.path.join(LOADER_OUT, "uco_rules.tsv"), "w", encoding="utf-8", newline="\n") as f:
            f.write("# UCO rules shared with the website (written by build_data.py - do not edit)\n")
            f.write("no_unique_maps\t" + " ".join(NO_UNIQUE_MAPS) + "\n")
            f.write("unique_drops\t" + " ".join(f"{k}:{v}" for k, v in sorted(UNIQUE_DROPS.items())) + "\n")
            for gid, gl in sorted(ACTIVITY.items()):
                f.write(f"activity\t{gid}\t" + " ".join(f"{k}:{v}" for k, v in gl.items()) + "\n")
            legacy = sorted(int(k) for k, x in pk.items() if k.isdigit() and str(g(x, "use_legacy_model")) == "1")
            f.write("legacy_paints\t" + " ".join(map(str, legacy)) + "\n")
            f.write("box_maps\t" + " ".join(f"{k}:{m}" for k, m in sorted(box_map.items()) if k in cases) + "\n")
            f.write("sticker_spots\t" + " ".join(f"{d}:{a}/{b}" for d, (a, b) in sorted(STICKER_SPOTS.items())) + "\n")
        print(f"loader catalog: {n} items -> {LOADER_OUT}")
    fam = collections.Counter(it["t"] for it in items.values())
    print("items per type:", dict(sorted(fam.items())), "| marketable:", len(marketable), "| unique pool:", len(uniq))


if __name__ == "__main__":
    sys.exit(main())
