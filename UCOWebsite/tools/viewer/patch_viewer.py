"""UCO patches for our own copy of the ChainSkins cs2-3d-viewer (MIT, https://github.com/ChainSkins/cs2-3d-viewer).

The site serves this copy at /3d (App.php) instead of framing 3d.chainskins.net/embed:
  1. no chainskins.net badge on the 3D (their hosted embed always draws it),
  2. only the embed page, under the base path /3d,
  3. the gun's model (GLB) and the skin's own pattern download together with the base textures (their viewer
     fetched them one after the other),
  4. the shader table + texture channel list download at the start, not after the textures.
  5. a gun that is still loading when the next item is asked for is dropped (their load() had no stale check:
     both guns were drawn).
The 3D files still come from their asset server (their README: "CORS: any origin can read").

Usage: python -I patch_viewer.py <checkout of cs2-3d-viewer>   (safe to run again: a patched file is left alone)
Then build: see BUILD.md next to this file.
"""
import sys
from pathlib import Path

MARK = 'UCO (mln&Clody)'


def patch(root: Path, rel: str, pairs: list[tuple[str, str]]) -> None:
    p = root / rel
    raw = p.read_text(encoding='utf-8')
    if MARK in raw:
        print(f'{rel}: already patched')
        return
    s = raw
    for old, new in pairs:
        n = s.count(old)
        if n != 1:
            raise SystemExit(f'{rel}: expected 1 match, found {n} for: {old[:70]!r} - their code changed, update this script')
        s = s.replace(old, new)
    p.write_text(s, encoding='utf-8', newline='')
    print(f'{rel}: patched')


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    root = Path(sys.argv[1])
    if not (root / 'src' / 'pages' / 'embed-page.tsx').is_file():
        raise SystemExit(f'{root}: not a cs2-3d-viewer checkout')

    # 1. no badge (the screenshot watermark in lib/watermark.ts stays: the site never asks for screenshots)
    patch(root, 'src/pages/embed-page.tsx', [
        ("import { EmbedBadge } from '@/components/embed/embed-badge'\n",
         f"// {MARK}: our copy for the UCO site draws no chainskins.net badge\n"),
        ("      <EmbedBadge href={(selection && shareUrl()) || HOME} />\n", ''),
        ("const HOME = 'https://chainskins.net'\n", ''),
        # 4. the shader table and texture channels start downloading with the page
        ("import { DEFAULT_FLOAT } from '@/lib/config'\n",
         "import { ASSET_BASE, DEFAULT_FLOAT } from '@/lib/config'\n"
         "import { warmCompositeData } from '@/lib/materials/composite'\n"),
        ("export function EmbedPage() {\n",
         f"warmCompositeData(ASSET_BASE)   // {MARK}: was fetched only after the textures\n\n"
         "export function EmbedPage() {\n"),
    ])

    # 2. only the embed, under /3d (any path below it shows the embed)
    patch(root, 'src/routes.tsx', [
        ("export const router = createBrowserRouter(routes)\n",
         f"// {MARK}: the UCO site serves only the embed, at /3d\n"
         "void routes\n"
         "export const router = createBrowserRouter([\n"
         "  {\n"
         "    element: <Root />,\n"
         "    HydrateFallback: PageSpinner,\n"
         "    children: [{ path: '*', lazy: async () => ({ Component: (await import('@/pages/embed-page')).EmbedPage }) }],\n"
         "  },\n"
         "], { basename: '/3d' })\n"),
    ])

    # 3. the model together with the textures
    patch(root, 'src/lib/viewer/model-loader.ts', [
        ("  async weapon(item: WeaponItem): Promise<THREE.Object3D> {\n"
         "    const t = this.textures\n"
         "    const finish = await this.weaponFinish(item)\n",
         "  async weapon(item: WeaponItem): Promise<THREE.Object3D> {\n"
         "    const t = this.textures\n"
         f"    // {MARK}: the model downloads while the finish's textures do (it waited for them, ~1 s more)\n"
         "    const modelLoad = this.gltf.loadAsync(t.url(this.opts.modelOverride ?? item.model))\n"
         "    modelLoad.catch(() => {})\n"
         "    const finish = await this.weaponFinish(item)\n"),
        ("    const root = (await this.gltf.loadAsync(t.url(this.opts.modelOverride ?? item.model))).scene\n"
         "    const hide = ",
         "    const root = (await modelLoad).scene\n"
         "    const hide = "),
        # 3b. the skin's own pattern (composite pass textures + shader) with the base textures, not after them
        ("    const [paint, wear, grunge, base, normal, orm, rough, ao, masks, pos, surface] = await Promise.all([\n",
         f"    // {MARK}: the skin's pattern pass + glitter download with the base textures (they waited for them)\n"
         "    const compositeLoad: Promise<WeaponComposite | null> = item.style === 'composite'\n"
         "      ? WeaponComposite.create(this.renderer, this.opts.assetBase, item.composite, (path, srgb) => (path.endsWith('.exr') ? t.exr(path) : t.load(path, srgb)))\n"
         "      : Promise.resolve(null)\n"
         "    compositeLoad.catch(() => {})\n"
         "    const glitterPath = item.style === 'composite' ? item.composite.materialTextures?.g_tGlitterNormal : undefined\n"
         "    const glitterLoad: Promise<THREE.Texture | null> = glitterPath ? t.load(glitterPath, false) : Promise.resolve(null)\n"
         "    glitterLoad.catch(() => {})\n"
         "    const [paint, wear, grunge, base, normal, orm, rough, ao, masks, pos, surface] = await Promise.all([\n"),
        ("    const composite = item.style === 'composite'\n"
         "      ? await WeaponComposite.create(this.renderer, this.opts.assetBase, item.composite, (path, srgb) => (path.endsWith('.exr') ? t.exr(path) : t.load(path, srgb)))\n"
         "      : null\n"
         "    const glitterPath = item.style === 'composite' ? item.composite.materialTextures?.g_tGlitterNormal : undefined\n"
         "    const glitterNormal = glitterPath ? await t.load(glitterPath, false) : null\n",
         "    const composite = await compositeLoad\n"
         "    const glitterNormal = await glitterLoad\n"),
    ])

    # 4. (the function the embed page calls)
    patch(root, 'src/lib/materials/composite.ts', [
        ("export function loadCompositeTable(base: string): Promise<CompositeTable> {\n",
         f"/** {MARK}: start the shader table + texture channels at once (both are kept, later calls reuse them) */\n"
         "export function warmCompositeData(base: string): void {\n"
         "  loadCompositeTable(base).catch(() => { tablePromise = null })\n"
         "  void loadChannels(base)\n"
         "}\n\n"
         "export function loadCompositeTable(base: string): Promise<CompositeTable> {\n"),
    ])


    # 5. a stale gun load must not land in the scene (every other show* function checks loadToken, load() did not)
    patch(root, 'src/lib/viewer/skin-viewer.ts', [
        ("    this.clear()\n"
         "    this.item = item\n"
         "    const root = item.style === 'glove' ? await this.loader.gloves(item) : await this.loader.weapon(item)\n",
         "    this.clear()\n"
         "    const token = this.loadToken\n"
         "    this.item = item\n"
         "    const root = item.style === 'glove' ? await this.loader.gloves(item) : await this.loader.weapon(item)\n"
         f"    // {MARK}: a newer item was asked for while this one loaded - drop this one (else both are drawn)\n"
         "    if (token !== this.loadToken) return\n"),
        ("    await Promise.all([this.attachments.apply(), this.statTrak.apply()])\n"
         "    this.fixed.patchAdded()\n",
         "    await Promise.all([this.attachments.apply(), this.statTrak.apply()])\n"
         "    if (token !== this.loadToken) return\n"
         "    this.fixed.patchAdded()\n"),
    ])


main()
