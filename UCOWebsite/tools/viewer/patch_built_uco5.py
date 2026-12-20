"""UCO patch uco5 of our built ChainSkins viewer copy. Their SkinViewer.load()
had no stale check: when the next item was asked for while a gun was still downloading (the site warms the 3D on
hover, then the click / the sticker page loads another one), BOTH guns landed in the scene. Every other show
function of theirs checks loadToken; load() now does too (also in patch_viewer.py patch 5, for a rebuild).
Usage: python -I patch_built_uco5.py <site>/public/assets/3d   (uco4 files -> uco5 files, uco4 removed)"""
import sys
from pathlib import Path
root = Path(sys.argv[1])
a = root / 'assets'
ep4, ix4 = a / 'embed-page-DMvxZTan-uco4.js', a / 'index-BLosPfrE-uco4.js'
s = ep4.read_text(encoding='utf-8')
old = ('async load(e){e.style!=="glove"&&(this.lastWeapon=e),this.clear(),this.item=e;'
       'const n=e.style==="glove"?await this.loader.gloves(e):await this.loader.weapon(e);')
new = ('async load(e){e.style!=="glove"&&(this.lastWeapon=e),this.clear();const ucoT=this.loadToken;this.item=e;'
       'const n=e.style==="glove"?await this.loader.gloves(e):await this.loader.weapon(e);'
       '/* UCO (mln&Clody) 2026-12-12: a newer item was asked for - drop this one */if(ucoT!==this.loadToken)return;')
assert s.count(old) == 1, 'embed-page: load() start not found once'
s = s.replace(old, new)
old2 = 'await Promise.all([this.attachments.apply(),this.statTrak.apply()]),this.fixed.patchAdded(),this.setSeed(e.seed)}'
new2 = ('await Promise.all([this.attachments.apply(),this.statTrak.apply()]);if(ucoT!==this.loadToken)return;'
        'this.fixed.patchAdded(),this.setSeed(e.seed)}')
assert s.count(old2) == 1, 'embed-page: load() end not found once'
s = s.replace(old2, new2)
# the page imports the index chunk back: both names change together (a mixed pair = React 'removeChild' crash)
assert s.count('index-BLosPfrE-uco4.js') == 1, 'embed-page: index import not found once'
s = s.replace('index-BLosPfrE-uco4.js', 'index-BLosPfrE-uco5.js')
(a / 'embed-page-DMvxZTan-uco5.js').write_text(s, encoding='utf-8', newline='')
x = ix4.read_text(encoding='utf-8')
assert x.count('embed-page-DMvxZTan-uco4.js') == 2, 'index: expected 2 references'
x = x.replace('embed-page-DMvxZTan-uco4.js', 'embed-page-DMvxZTan-uco5.js')
(a / 'index-BLosPfrE-uco5.js').write_text(x, encoding='utf-8', newline='')
h = (root / 'index.html').read_text(encoding='utf-8')
assert h.count('index-BLosPfrE-uco4.js') == 1, 'index.html: expected 1 reference'
(root / 'index.html').write_text(h.replace('index-BLosPfrE-uco4.js', 'index-BLosPfrE-uco5.js'), encoding='utf-8', newline='\n')
ep4.unlink(); ix4.unlink()
print('uco5 ok')
