r"""CS2 ONLY. Parse scripts/items/items_game.txt (out of the game's pak01_dir.vpk, tools/vpk.py) and summarize the econ schema.
usage: python -I itemsgame.py <items_game.txt>           -> summary of item categories / definitions
       import itemsgame; root = itemsgame.load(path)     -> dict tree (every key -> list of values, KV1 duplicates kept)
"""
import collections, re, sys

TOK = re.compile(r'"((?:[^"\\]|\\.)*)"|([{}])|//[^\n]*')


def parse(s):
    st, key = [{}], None
    for m in TOK.finditer(s):
        if m.group(0).startswith('//'):
            continue
        if m.group(2) == '{':
            d = {}
            st[-1].setdefault(key, []).append(d)
            st.append(d)
            key = None
        elif m.group(2) == '}':
            st.pop()
        elif key is None:
            key = m.group(1)
        else:
            st[-1].setdefault(key, []).append(m.group(1))
            key = None
    return st[0]


def load(path):
    return parse(open(path, encoding='utf-8', errors='replace').read())['items_game'][0]


def merged(root, sec):
    out = {}
    for blk in root.get(sec, []):
        for k, v in blk.items():
            out[k] = v[-1]
    return out


def g(d, k):
    v = d.get(k) if isinstance(d, dict) else None
    return v[-1] if isinstance(v, list) else v


def main():
    if len(sys.argv) < 2:
        sys.exit('usage: itemsgame.py <items_game.txt>')
    root = load(sys.argv[1])
    items, prefabs = merged(root, 'items'), merged(root, 'prefabs')

    def chain(it, seen=()):
        out = []
        for p in (g(it, 'prefab') or '').split():
            if p in seen:
                continue
            out.append(p)
            if p in prefabs:
                out += chain(prefabs[p], seen + (p,))
        return out
    cat, ex = collections.Counter(), collections.defaultdict(list)
    for idx, it in items.items():
        ch = chain(it)
        key = ch[-1] if ch else '-'
        key = ' > '.join(ch[-2:]) if ch else '-'
        cat[key] += 1
        if len(ex[key]) < 3:
            ex[key].append(f"{idx}:{g(it, 'name')}")
    for k, v in cat.most_common(60):
        print(f'{v:5} {k:50} {ex[k]}')
    for sec in ('keychain_definitions', 'music_definitions', 'pet_definitions', 'sticker_kits', 'paint_kits', 'graffiti_tints'):
        m = merged(root, sec)
        print(f'{sec}: {len(m)}  e.g. {list(m.items())[1:2]}')
    sk = merged(root, 'sticker_kits')
    patches = [k for k, v in sk.items() if 'patch' in (g(v, 'patch_material') or g(v, 'name') or '')]
    sprays = [k for k, v in sk.items() if (g(v, 'name') or '').startswith('spray_')]
    print('patch kits', len(patches), [(k, g(sk[k], 'name')) for k in patches[:3]])
    print('spray kits', len(sprays), [(k, g(sk[k], 'name')) for k in sprays[:3]])


if __name__ == '__main__':
    main()
