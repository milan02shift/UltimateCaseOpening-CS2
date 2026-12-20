"""After `vite build` of our ChainSkins viewer copy: put only what the embed needs into the site.

Usage: python -I post_build.py <viewer checkout>/dist <site>/public/assets/3d <viewer checkout>/LICENSE

- index.html: no inline script (the site's CSP allows none) -> the dark theme their embed always uses is set on <html>;
  no favicons / share cards / other hosts' preconnects (it only ever runs inside the site's inspect window)
- copies index.html + assets/ (js, css, fonts); not their picker icons, logo, example page or Cloudflare _headers
- LICENSE.txt = their MIT notice (it must travel with every copy of their code)
"""
import re
import shutil
import sys
from pathlib import Path

if len(sys.argv) != 4:
    raise SystemExit(__doc__)
dist, out, lic = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
html = (dist / 'index.html').read_text(encoding='utf-8')
if '/assets/3d/assets/' not in html or 'Program Files' in html:
    raise SystemExit('index.html: wrong base path (build with --base=/assets/3d/ and MSYS_NO_PATHCONV=1)')

html, n = re.subn(r'\n  <script>\n.*?\n  </script>', '', html, flags=re.S)
if n != 1:
    raise SystemExit(f'index.html: expected 1 inline script, found {n} - their page changed, check this script')
html = html.replace('<html lang="en" translate="no">', '<html lang="en" translate="no" class="dark">', 1)
html = re.sub(r'\n  <link rel="(?:icon|shortcut icon|apple-touch-icon|mask-icon)"[^>]*>', '', html)
html = re.sub(r'\n  <link rel="preconnect" href="https://(?!3dassets\.)[^"]*"[^>]*>', '', html)
html = re.sub(r'\n  <meta (?:name|property)="(?:og:|twitter:|apple-|mobile-|description|author)[^>]*>', '', html)
html = html.replace('<title>ChainSkins 3D Viewer</title>', '<title>3D inspect (ChainSkins cs2-3d-viewer, MIT)</title>')
if '<script>' in html:
    raise SystemExit('index.html: an inline script is left')

if out.exists():
    shutil.rmtree(out)
shutil.copytree(dist / 'assets', out / 'assets')
(out / 'index.html').write_text(html, encoding='utf-8', newline='\n')
shutil.copyfile(lic, out / 'LICENSE.txt')
files = sorted(p.relative_to(out).as_posix() for p in out.rglob('*') if p.is_file())
print(len(files), 'files ->', out)
for f in files:
    print('  ', f)
