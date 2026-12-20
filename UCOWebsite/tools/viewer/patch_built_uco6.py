"""UCO patch uco6 of our built ChainSkins viewer copy.
1. The viewer tells the site how far the item is: {type:'cs3d:progress', got, total} in bytes of the files it knows about so
   far (85 % = downloaded, 15 % = unpacked); the site (site.js v3bar) makes the percent of it.
2. A skin's pictures (about ten, 2048-4096 px, 30+ MB) were unpacked inside texSubImage2D on the page's own thread, every one
   two or three times: the whole page (and any loading bar) stood still for 2.5 - 3.5 s. Now createImageBitmap unpacks each
   one once, in the background. The big weapon pictures are let go again when the item is shown (up to 400 MB of memory).
Not in patch_viewer.py: a rebuild needs this patch again (after uco2, uco4, uco5).
Usage: python -I patch_built_uco6.py <site>/public/assets/3d   (uco5 files -> uco6 files, uco5 removed)"""
import sys
from pathlib import Path
root = Path(sys.argv[1])
a = root / 'assets'
ep, ix = a / 'embed-page-DMvxZTan-uco5.js', a / 'index-BLosPfrE-uco5.js'
s = ep.read_text(encoding='utf-8')


def rep(old, new):
    global s
    assert s.count(old) == 1, f'embed-page: expected 1 match, found {s.count(old)}: {old[:70]}'
    s = s.replace(old, new)


UCO = r'''/* UCO (mln&Clody) 2026-12-18: loading progress + pictures unpacked in the background (tools/viewer/patch_built_uco6.py) */
const ucoTexture=Object.getPrototypeOf(Ft),ucoBmp=new Map;let ucoList=[],ucoTop=0,ucoTimer=0;
function ucoTell(){ucoTimer||(ucoTimer=setTimeout(()=>{ucoTimer=0;let w=0,d=0;for(const k of ucoList)w+=k.total,d+=k.total*(.85*Math.min(1,k.got/k.total)+(k.done?.15:0));
d>ucoTop&&(ucoTop=d,we({type:"cs3d:progress",got:Math.round(d),total:Math.round(w)}))},40))}
function ucoAsset(w){const k={got:0,total:w||4e6,done:!1};ucoList.push(k);return{size(g,t){k.got=g;k.total=t>0?t:Math.max(k.total,g);ucoTell()},end(){k.got=k.total;k.done=!0;ucoTell()}}}
function ucoReset(){ucoList=ucoList.filter(k=>!k.done);ucoTop=0}
async function ucoFetch(u,k){const r=await ucoNet(u,{mode:"cors",credentials:"omit"});if(!r.ok)throw new Error(u+" "+r.status);
const n=+r.headers.get("content-length")||0,rd=r.body.getReader(),parts=[];let g=0;k.size(0,n);for(;;){const c=await rd.read();if(c.done)break;parts.push(c.value);g+=c.value.length;k.size(g,n)}
return createImageBitmap(new Blob(parts,{type:r.headers.get("content-type")||""}),{premultiplyAlpha:"none",colorSpaceConversion:"none"})}
async function ucoTex(u){let e=ucoBmp.get(u);if(!e){const k=ucoAsset();e={wait:0,p:ucoFetch(u,k).finally(k.end)};ucoBmp.set(u,e);e.p.catch(()=>ucoBmp.delete(u))}
e.wait++;const t=new ucoTexture(await e.p);let up=!1;t.onUpdate=()=>{up||(up=!0,e.wait--)};t.needsUpdate=!0;return t}
function ucoClean(){setTimeout(()=>{for(const[u,e]of ucoBmp){ucoBmp.delete(u);!e.wait&&/\/(weapons|paintkits)\//.test(u)&&!/sticker|keychain|charm|patch|stattrak/i.test(u)&&e.p.then(b=>{e.wait||b.close()},()=>{})}},1500)}
const ucoNet=window.fetch.bind(window);
window.fetch=async function(u,o){if(typeof u!="string"||!/^https?:/.test(u)||u.startsWith(location.origin+"/")||/\.glb(\?|$)/.test(u))return ucoNet(u,o);const k=ucoAsset(2e5);
try{const r=await ucoNet(u,o),n=+r.headers.get("content-length")||0;k.size(0,n);if(!r.body){k.end();return r}
(async()=>{const rd=r.clone().body.getReader();let g=0;for(;;){const c=await rd.read();if(c.done)break;g+=c.value.length;k.size(g,n)}})().catch(()=>{}).finally(k.end);return r}catch(e){k.end();throw e}};
{const L=Object.getPrototypeOf(js.prototype),f=L.loadAsync;L.loadAsync=function(u,p){if(!/\.glb(\?|$)/.test(u))return f.call(this,u,p);const k=ucoAsset();
return f.call(this,u,e=>{k.size(e.loaded,e.total);p&&p(e)}).finally(k.end)}}
'''
rep('const fi=t=>t.replace(/\\.png$/i,".webp");', UCO + 'const fi=t=>t.replace(/\\.png$/i,".webp");')
rep('o=await this.loader.loadAsync(this.url(fi(e))).catch(()=>this.loader.loadAsync(a)).catch(',
    'o=await ucoTex(this.url(fi(e))).catch(()=>ucoTex(a)).catch(')
rep('if(e==="loading")s.current=!1,we({type:"cs3d:loading"});', 'if(e==="loading")s.current=!1,ucoReset(),we({type:"cs3d:loading"});')
rep('e==="ready"?we({type:"cs3d:loaded",item:o()}):', 'e==="ready"?(we({type:"cs3d:loaded",item:o()}),ucoClean()):')
# the page imports the index chunk back: both names change together (a mixed pair = React 'removeChild' crash)
rep('index-BLosPfrE-uco5.js', 'index-BLosPfrE-uco6.js')
(a / 'embed-page-DMvxZTan-uco6.js').write_text(s, encoding='utf-8', newline='')
x = ix.read_text(encoding='utf-8')
assert x.count('embed-page-DMvxZTan-uco5.js') == 2, 'index: expected 2 references'
(a / 'index-BLosPfrE-uco6.js').write_text(x.replace('embed-page-DMvxZTan-uco5.js', 'embed-page-DMvxZTan-uco6.js'), encoding='utf-8', newline='')
h = (root / 'index.html').read_text(encoding='utf-8')
assert h.count('index-BLosPfrE-uco5.js') == 1, 'index.html: expected 1 reference'
(root / 'index.html').write_text(h.replace('index-BLosPfrE-uco5.js', 'index-BLosPfrE-uco6.js'), encoding='utf-8', newline='\n')
ep.unlink(); ix.unlink()
print('uco6 ok')
