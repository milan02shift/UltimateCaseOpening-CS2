r"""CS2 ONLY. Full CS2 econ item catalog from the CLIENT's own files (no internet).
usage: python -I cs2catalog.py <out_dir> <data_dir>
<data_dir> holds three files out of the game's csgo/pak01_dir.vpk (tools/vpk.py): items_game.txt, csgo_english.txt and
vpk_econ_images.txt (the list of the econ pictures); tools/uco_update.py makes it by itself after a CS2 update.
Writes one TSV per item type (UTF-8, tab separated, header line) + summary.txt (counts). Picture column = the path inside
csgo/pak01_dir.vpk ("panorama/images/....vtex_c"), empty if the client has no picture.
"""
import collections, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import itemsgame as ig  # noqa: E402

if len(sys.argv) < 3:
    sys.exit(__doc__)
OUT, DATA = sys.argv[1], sys.argv[2]


# sticker folders that are no tournament -> readable group title (tournaments use their own event name)
STICKER_GROUPS = {
    'alyx': 'Half-Life: Alyx', 'bestiary_capsule': 'Bestiary', 'bf2042': 'Battlefield 2042', 'broken_fang': 'Broken Fang',
    'chicken_capsule': 'Chicken Capsule', 'comm2018_01': 'Community 2018', 'community': 'Community',
    'community01': 'Community 1', 'community02': 'Community 2', 'community2021': 'Community 2021',
    'community2022': 'Community 2022', 'cs20': 'CS20', 'csgo10': '10 Year Birthday', 'danger_zone': 'Danger Zone',
    'enfu_capsule': 'Enfu', 'feral_predators': 'Feral Predators', 'halo': 'Halo', 'illuminate_capsule_01': 'Illuminate 1',
    'illuminate_capsule_02': 'Illuminate 2', 'op_riptide': 'Operation Riptide', 'pinups_capsule': 'Pinups',
    'poorly_drawn': 'Poorly Drawn', 'recoil': 'Recoil', 'riptide_surfshop': 'Riptide Surf Shop',
    'shattered_web': 'Shattered Web', 'skillgroup_capsule': 'Skill Groups', 'slid3_capsule': 'Slid3',
    'spring2022': 'Spring 2022', 'standard': 'Standard', 'stickers2': 'Stickers 2', 'sugarface_capsule': 'Sugarface',
    'team_roles_capsule': 'Team Roles', 'tournament_assets': 'Tournament', 'warhammer': 'Warhammer 40,000',
}


def load_english():
    tok = {}
    rx = re.compile(r'^\s*"([^"]+)"\s+"((?:[^"\\]|\\.)*)"', re.M)
    for m in rx.finditer(open(os.path.join(DATA, 'csgo_english.txt'), encoding='utf-8-sig', errors='replace').read()):
        tok.setdefault(m.group(1).lower(), m.group(2).replace('\\"', '"').replace('\\n', ' '))
    return tok


EN = load_english()
IMG = set(l.split()[0] for l in open(os.path.join(DATA, 'vpk_econ_images.txt'), encoding='utf-8'))


def en(key):
    if not key:
        return ''
    return EN.get(key.lstrip('#').lower(), '')


def pic(path, *suffixes):
    """econ path ('econ/x/y') -> vpk picture path or ''."""
    if not path:
        return ''
    for s in suffixes or ('',):
        p = f'panorama/images/{path}{s}_png.vtex_c'
        if p in IMG:
            return p
    return ''


def write(name, header, rows):
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, name + '.tsv'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\t'.join(header) + '\n')
        for r in rows:
            f.write('\t'.join(str(x).replace('\t', ' ') for x in r) + '\n')
    return len(rows)


def main():
    root = ig.load(os.path.join(DATA, 'items_game.txt'))
    items, prefabs = ig.merged(root, 'items'), ig.merged(root, 'prefabs')
    g = ig.g

    def chain(it, seen=()):
        out = []
        for p in (g(it, 'prefab') or '').split():
            if p in seen:
                continue
            out.append(p)
            if p in prefabs:
                out += chain(prefabs[p], seen + (p,))
        return out

    def inh(it, key):
        """value of key on the item or the first prefab that has it."""
        v = g(it, key)
        if v is not None:
            return v
        for p in chain(it):
            if p in prefabs and g(prefabs[p], key) is not None:
                return g(prefabs[p], key)
        return None

    def teams(it):
        s = set()
        for src in [it] + [prefabs[p] for p in chain(it) if p in prefabs]:
            u = g(src, 'used_by_classes')
            if isinstance(u, dict):
                s |= set(u)
                break
        return ('T' if 'terrorists' in s else '') + ('CT' if 'counter-terrorists' in s else '')

    def name_of(it):
        return en(inh(it, 'item_name'))

    counts = collections.OrderedDict()
    # ---------- weapons / knives / gloves (base items) ----------
    weapons, knives, gloves = {}, {}, {}
    for idx, it in items.items():
        ch = chain(it)
        nm = g(it, 'name') or ''
        if 'melee' in ch or nm in ('weapon_knife', 'weapon_knife_t'):
            knives[nm] = (idx, it, ch)
        elif 'hands' in ch:
            gloves[nm] = (idx, it, ch)
        elif 'weapon_base' in ch and nm.startswith('weapon_'):
            weapons[nm] = (idx, it, ch)
    def cat_of(ch):
        if any(p in ('shotgun', 'machinegun') for p in ch):
            return 'heavy'
        if 'sniper_rifle' in ch:
            return 'sniper'
        return next((c for c in ('secondary', 'smg', 'rifle', 'grenade', 'equipment', 'c4', 'melee') if any(c in p for p in ch)), '?')
    counts['weapons (base)'] = write('weapons', ['defindex', 'class', 'english', 'category', 'teams', 'picture'],
        sorted(((int(i), n, name_of(it), cat_of(ch), teams(it), pic(g(it, 'image_inventory') or f'econ/weapons/base_weapons/{n}'))
                for n, (i, it, ch) in weapons.items()), key=lambda r: r[0]))
    counts['knife types'] = write('knives', ['defindex', 'class', 'english', 'teams', 'picture'],
        sorted(((int(i), n, name_of(it), teams(it), pic(g(it, 'image_inventory') or f'econ/weapons/base_weapons/{n}'))
                for n, (i, it, ch) in knives.items()), key=lambda r: r[0]))
    counts['glove types'] = write('gloves', ['defindex', 'class', 'english', 'paintable', 'picture'],
        sorted(((int(i), n, name_of(it), int('hands_paintable' in ch), pic(g(it, 'image_inventory')))
                for n, (i, it, ch) in gloves.items()), key=lambda r: r[0]))

    # ---------- paint kits on weapons / knives / gloves = every picture in econ/default_generated ----------
    pk = ig.merged(root, 'paint_kits')
    pk_by_name = {g(v, 'name'): (k, v) for k, v in pk.items() if g(v, 'name')}
    rar = ig.merged(root, 'paint_kits_rarity')
    bases = sorted(list(weapons) + list(knives) + list(gloves), key=len, reverse=True)
    combos = set()
    for p in IMG:
        m = re.match(r'panorama/images/econ/default_generated/(.+)_light_png\.vtex_c$', p)
        if not m:
            continue
        s = m.group(1)
        b = next((b for b in bases if s.startswith(b + '_')), None)
        if b and s[len(b) + 1:] in pk_by_name:
            combos.add((b, s[len(b) + 1:]))
    # also the loot-list pairs "[paint]weapon" (should all have pictures)
    txt = open(os.path.join(DATA, 'items_game.txt'), encoding='utf-8', errors='replace').read()
    # paint names may have '-' / capitals ([cu_p90-asiimov], [cu_bizon_Curse])
    listed = set((w, p) for p, w in re.findall(r'"\[([^\]\["]+)\]([a-z0-9_]+)"', txt) if (w in weapons or w in knives or w in gloves) and p in pk_by_name)
    # the rarity the game SHOWS = the rarity of the loot list the pair sits in ("crate_x_ancient" -> Covert);
    # paint_kits_rarity is the paint kit's own rarity (often one lower, e.g. AK Asiimov "legendary" but shown Covert)
    RAR = ('common', 'uncommon', 'rare', 'mythical', 'legendary', 'ancient', 'immortal')
    shown = {}
    for lname, lv in ig.merged(root, 'client_loot_lists').items():
        suf = lname.rsplit('_', 1)[-1]
        if suf in RAR and isinstance(lv, dict):
            for k in lv:
                m = re.match(r'\[([^\]\[]+)\]([a-z0-9_]+)$', k)
                if m:
                    shown[(m.group(2), m.group(1))] = suf
    def gun_rarity(gun, pk_r):
        """in no case list: the paint kit's rarity + (the gun's rarity - 1), like the game (Deagle, Glock, AK-47, AWP,
        M4A4, P2000, M4A1-S, USP-S are 'uncommon' = one grade up; e.g. USP-S | Orion = legendary)"""
        if pk_r not in RAR:
            return pk_r
        up = RAR.index(inh(gun, 'item_rarity') or 'common') if (inh(gun, 'item_rarity') or 'common') in RAR else 0
        return RAR[min(RAR.index(pk_r) + up, len(RAR) - 1)]
    rows = {'weapon_skins': [], 'knife_skins': [], 'glove_skins': []}
    native = {}   # paint name -> (kind, class) of the first item it is made for (picture for CUSTOM lists)
    for b, pname in sorted(combos | listed):
        pid, v = pk_by_name.get(pname, ('', {}))
        kind = 'knife_skins' if b in knives else 'glove_skins' if b in gloves else 'weapon_skins'
        base = (weapons.get(b) or knives.get(b) or gloves.get(b))
        r_ = 'ancient' if kind != 'weapon_skins' else shown.get((b, pname)) or gun_rarity(base[1], rar.get(pname, ''))
        picture = pic(f'econ/default_generated/{b}_{pname.lower()}', '_light')   # game picture names are lower case
        rows[kind].append((base[0], b, pid, pname, en(g(v, 'description_tag')), r_,
                           g(v, 'wear_remap_min') or '0.06', g(v, 'wear_remap_max') or '0.80', int((b, pname) in listed),
                           picture))
        if pid and picture and (pname not in native or (native[pname][0] != 'weapon_skins' and kind == 'weapon_skins')):
            native[pname] = (kind, b, picture)
    hdr = ['defindex', 'class', 'paint_id', 'paint_name', 'english', 'rarity', 'wear_min', 'wear_max', 'in_lootlist', 'picture']
    for k, r in rows.items():
        counts[k.replace('_', ' ')] = write(k, hdr, r)
    # every paint kit that is really used on some item (= its materials exist) -> CUSTOM skin lists.
    # style: 1 solid, 2 hydrographic, 3 spray, 4 anodized, 5 anodized multicolour, 6 anodized airbrushed (fades),
    # 7 custom paint (UV made for one gun), 8 patina, 9 gunsmith (one gun), 10 = new CS2 style; kind = where the game uses it
    used_on = collections.defaultdict(set)
    for b, pname in combos | listed:
        used_on[pname].add('glove' if b in gloves else 'knife' if b in knives else 'weapon')
    pkrows = []
    for pname, (kind, b, picture) in native.items():
        pid, v = pk_by_name[pname]
        pkrows.append((int(pid), pname, en(g(v, 'description_tag')), g(v, 'style') or '', rar.get(pname, ''),
                       g(v, 'wear_remap_min') or '0.06', g(v, 'wear_remap_max') or '0.80', int(g(v, 'use_legacy_model') == '1'),
                       ','.join(sorted(used_on[pname])), b, picture))
    counts['paint kits (used)'] = write('paint_kits', ['paint_id', 'paint_name', 'english', 'style', 'rarity', 'wear_min',
        'wear_max', 'legacy', 'used_on', 'native_class', 'picture'], sorted(pkrows))

    # ---------- agents ----------
    ag = []
    for idx, it in items.items():
        ch = chain(it)
        if 'customplayer' in ch and 'map_based' not in (g(it, 'name') or ''):
            r_ = g(it, 'item_rarity') or inh(it, 'item_rarity') or ''
            ag.append((int(idx), g(it, 'name'), name_of(it), teams(it), r_, 'default' if r_ == 'common' else 'agent',
                       g(it, 'model_player') or '', pic(g(it, 'image_inventory'))))
    counts['agents'] = write('agents', ['defindex', 'name', 'english', 'teams', 'rarity', 'kind', 'model', 'picture'], sorted(ag))

    # ---------- sticker kits: stickers / patches / graffiti ----------
    sk = ig.merged(root, 'sticker_kits')
    st, pa, gr = [], [], []
    for k, v in sk.items():
        if k == '0':
            continue
        nm = g(v, 'name') or ''
        english = en(g(v, 'item_name'))
        if g(v, 'patch_material'):
            pa.append((int(k), nm, english, g(v, 'item_rarity') or '', pic('econ/patches/' + g(v, 'patch_material'))))
        elif nm.startswith('spray_') or g(v, 'sticker_material', ) and 'spray' in (g(v, 'item_name') or '').lower():
            gr.append((int(k), nm, english, g(v, 'item_rarity') or '', pic('econ/stickers/' + (g(v, 'sticker_material') or ''))))
        elif g(v, 'sticker_material'):
            mat = g(v, 'sticker_material')
            ev = g(v, 'tournament_event_id') or ''
            team = g(v, 'tournament_team_id') or ''
            folder = mat.split('/')[0]
            st.append((int(k), nm, english, g(v, 'item_rarity') or '', ev, folder,
                       en('CSGO_Tournament_Event_NameShort_' + ev) if ev else STICKER_GROUPS.get(folder, folder.replace('_', ' ').title()),
                       team, en('CSGO_TeamID_' + team) if team else '', g(v, 'tournament_player_id') or '',
                       pic('econ/stickers/' + mat)))
    counts['stickers'] = write('stickers', ['id', 'name', 'english', 'rarity', 'tournament_event', 'group', 'group_title',
                                            'team_id', 'team', 'player_id', 'picture'], sorted(st))
    counts['patches'] = write('patches', ['id', 'name', 'english', 'rarity', 'picture'], sorted(pa))
    counts['graffiti'] = write('graffiti', ['id', 'name', 'english', 'rarity', 'picture'], sorted(gr))
    tints = ig.merged(root, 'graffiti_tints')
    counts['graffiti tints'] = write('graffiti_tints', ['id', 'name', 'hex'], sorted((int(g(v, 'id')), k, g(v, 'hex_color')) for k, v in tints.items()))

    # ---------- keychains / charms ----------
    kd = ig.merged(root, 'keychain_definitions')
    kc = []
    for k, v in kd.items():
        base = g(v, 'base') or ''
        kind = 'highlight_reel' if g(v, 'highlight_reel') else 'sticker_slab' if g(v, 'name') == 'kc_sticker_display_case' else 'charm'
        img = g(v, 'image_inventory') or (g(kd.get(next((kk for kk, vv in kd.items() if g(vv, 'name') == base), ''), {}), 'image_inventory') if base else '')
        kc.append((int(k), g(v, 'name'), en(g(v, 'loc_name')), kind, g(v, 'item_rarity') or '', g(v, 'highlight_reel') or '',
                   g(v, 'pedestal_display_model') or '', pic(g(v, 'image_inventory')) or pic(img)))
    counts['keychains'] = write('keychains', ['id', 'name', 'english', 'kind', 'rarity', 'highlight_reel', 'model', 'picture'], sorted(kc))

    # ---------- music kits ----------
    md = ig.merged(root, 'music_definitions')
    counts['music kits'] = write('music_kits', ['id', 'name', 'english', 'picture'],
        sorted((int(k), g(v, 'name'), en(g(v, 'loc_name')), pic(g(v, 'image_inventory'))) for k, v in md.items()))

    # ---------- pins / coins / medals / map tokens ("Display" = flair0) ----------
    pins = []
    for idx, it in items.items():
        ch = chain(it)
        if 'collectible' in ch or any('collectible' in p or 'pin' in p for p in ch):
            if 'weapon_case_base' in ch or 'csgo_tool' in ch:
                continue
            kind = next((c for c in ('commodity_pin', 'map_token', 'collectible_untradable', 'collectible') if c in ch), ch[0] if ch else '')
            pins.append((int(idx), g(it, 'name'), name_of(it), kind, int(bool(name_of(it))), pic(g(it, 'image_inventory'))))
    counts['pins / coins / medals'] = write('pins_coins', ['defindex', 'name', 'english', 'kind', 'usable', 'picture'], sorted(pins))

    # ---------- pets ----------
    pd = ig.merged(root, 'pet_definitions')
    counts['pets'] = write('pets', ['id', 'name', 'english', 'model', 'picture'],
        sorted((int(k), g(v, 'name'), en(g(v, 'loc_name')), g(v, 'pedestal_display_model') or '',
                pic('econ/pets/' + (g(v, 'name') or '').replace('_01', ''))) for k, v in pd.items()))

    with open(os.path.join(OUT, 'summary.txt'), 'w', encoding='utf-8', newline='\n') as f:
        for k, v in counts.items():
            nopic = 0
            f.write(f'{k}: {v}\n')
    for k, v in counts.items():
        print(f'{k:24} {v}')


if __name__ == '__main__':
    main()
