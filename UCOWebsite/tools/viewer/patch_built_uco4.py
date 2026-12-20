"""UCO patch uco4 of our built ChainSkins viewer copy: a gun / knife with a finish it never had
(made-up skin, e.g. AK-47 + the MP7's Whiteout) = that gun's model + the finish's own data (the viewer loads the two
apart: loadItemData(item) + loadKitData(kit)). Their code refused: "no skin with paint kit N in the catalog".
Usage: python -I patch_built_uco4.py <site>/public/assets/3d   (uco2 files -> uco4 files, uco2 removed)"""
import sys
from pathlib import Path
root = Path(sys.argv[1])
a = root / 'assets'
ep2, ix2 = a / 'embed-page-DMvxZTan-uco2.js', a / 'index-BLosPfrE-uco2.js'
s = ep2.read_text(encoding='utf-8')
old = 'const o=e.skins.find(u=>u.item===a&&u.paintIndex===t.paintindex);if(!o)return t.paintindex?'
new = ('let o=e.skins.find(u=>u.item===a&&u.paintIndex===t.paintindex);'
       '/* UCO (mln&Clody) 2026-12-12: made-up skin = this gun + the finish of another one */'
       'if(!o&&t.paintindex){const g=e.skins.find(u=>u.paintIndex===t.paintindex);g&&(o={...g,item:a})}'
       'if(!o)return t.paintindex?')
assert s.count(old) == 1, 'embed-page: lookup not found once'
s = s.replace(old, new)
# the page imports the index chunk back: it must be the uco4 one too (two copies = React 'removeChild' crash)
assert s.count('index-BLosPfrE-uco2.js') == 1, 'embed-page: index import not found once'
s = s.replace('index-BLosPfrE-uco2.js', 'index-BLosPfrE-uco4.js')
(a / 'embed-page-DMvxZTan-uco4.js').write_text(s, encoding='utf-8', newline='')
x = ix2.read_text(encoding='utf-8')
assert x.count('embed-page-DMvxZTan-uco2.js') == 2, 'index: expected 2 references'
x = x.replace('embed-page-DMvxZTan-uco2.js', 'embed-page-DMvxZTan-uco4.js')
(a / 'index-BLosPfrE-uco4.js').write_text(x, encoding='utf-8', newline='')
h = (root / 'index.html').read_text(encoding='utf-8')
assert h.count('index-BLosPfrE-uco2.js') == 1, 'index.html: expected 1 reference'
(root / 'index.html').write_text(h.replace('index-BLosPfrE-uco2.js', 'index-BLosPfrE-uco4.js'), encoding='utf-8', newline='\n')
ep2.unlink(); ix2.unlink()
print('uco4 ok')
