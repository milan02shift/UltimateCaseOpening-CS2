# Our copy of the ChainSkins 3D viewer

The site's 3D inspect runs our own build of https://github.com/ChainSkins/cs2-3d-viewer (MIT, Copyright (c) 2026
ChainSkins) at `/3d` (App.php serves `public/assets/3d/index.html`). Why: no chainskins.net badge on the 3D, and faster
loading. The 3D files (models, textures, maps) still come from their asset server `https://3dassets.chainskins.net/`
(their README: any origin can read them). When our copy does not start, the site falls back to their hosted embed by
itself (site.js, the badge is then back).

## Build (Windows, Git Bash)

Node.js (v26 was used). `<checkout>` = a clone of cs2-3d-viewer, `<repo>` = this repository.

```
cd <checkout>
git pull                                      # their newest version (then patch again)
npm ci --ignore-scripts
python -I <repo>/UCOWebsite/tools/viewer/patch_viewer.py .
VITE_ASSET_BASE=https://3dassets.chainskins.net/ npx tsc -b
MSYS_NO_PATHCONV=1 VITE_ASSET_BASE=https://3dassets.chainskins.net/ npx vite build --base=/assets/3d/
python -I <repo>/UCOWebsite/tools/viewer/post_build.py dist <repo>/UCOWebsite/site/public/assets/3d LICENSE
```

`MSYS_NO_PATHCONV=1` is needed: Git Bash otherwise turns `/assets/3d/` into `/Program Files/Git/assets/3d/`.

## What the patches do (patch_viewer.py)

1. `embed-page.tsx`: no `EmbedBadge`.
2. `routes.tsx`: only the embed page, router base `/3d`.
3. `model-loader.ts` `weapon()`: the gun's GLB downloads together with its textures (their code fetched it after them).
4. `composite.ts` + `embed-page.tsx`: the shader table and texture channel list download when the page starts.
5. `skin-viewer.ts` `load()`: a stale gun load is dropped (loadToken check, like their other show functions).

## Patches in the built files (after post_build.py)

- `-uco2`: the `cs3d:stickers` message (only the stickers change, the gun is not loaded again). It was made in the built
  `embed-page-*.js` only - it is NOT in patch_viewer.py: a rebuild loses it.
- `-uco4`: made-up skins (a gun with a finish it never had) = `patch_built_uco4.py` on the uco2 files. The page chunk
  imports the index chunk back: both names must change together (a mixed pair = React "removeChild" crash).
- `-uco5`: their `SkinViewer.load()` had no stale check - a gun still downloading when the next item was asked for was
  drawn TOGETHER with the next one (and its charm / stickers ended up off the gun). `patch_built_uco5.py` on the uco4
  files; also in patch_viewer.py (patch 5), so a rebuild keeps it. The uco2 / uco4 files stay on the server for browsers
  that still have the old index cached.
- `-uco6` (loading bar + faster Inspect): `patch_built_uco6.py` on the uco5 files. Adds
  `cs3d:progress {got, total}` (bytes of the files known so far, 85 % downloaded + 15 % unpacked) and unpacks the
  pictures with fetch + createImageBitmap in the background, once per URL (before: 4096 px pictures were unpacked in
  texSubImage2D on the page's own thread, 2-3 times each = 2.5-3.5 s freeze). Big weapon bitmaps are closed 1.5 s after
  loaded. NOT in patch_viewer.py: after a rebuild of the viewer run / redo this patch. -uco5 files stay on the server.
- Static files are cached 30 days (nginx): a changed file ALWAYS gets a new name, never a reused one.

## When to rebuild

When ChainSkins changes its data format (a CS2 update with new item kinds), our old copy may fail on new items and
the site falls back to their embed (badge back). Pull, patch, build, deploy `public/assets/3d/` again. If the patch
script stops ("expected 1 match"), their code changed: look at the file and update the script.
