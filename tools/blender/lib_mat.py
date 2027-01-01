"""Shared material and texture helpers for every Blender/numpy script in DEAD TIDE.

Textures (numpy only, no Blender needed, run with /opt/dt-tools/bpy/bin/python):
    from lib_mat import *
    h = fbm(1024, 4, 6, seed=3)                     # tileable noise 0..1
    save_set('wood', col, height, rough, metal)     # writes assets/tex/wood_col|nrm|orm.webp
Colours are sRGB 0..1 arrays (n,n,3). Everything tiles. Normal maps are OpenGL style (+Y up), as Three.js wants.
ORM = ambient shade, roughness, metal in r,g,b.

Blender side (imports bpy lazily):
    m = bl_material('wood', tile=1.0)               # Principled material from assets/tex, metres per tile
"""
import os
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
TEX = os.path.join(ROOT, 'assets/tex')
# metres covered by one repeat of each shared texture (UVs are metres / TILE)
TILE = dict(oilskin=1, plaster=2, paint_cream=2, paint_brown=2, paint_red=2, paint_grey=2, towerwall=4, stone=2, flag=2, brick=2,
            tower_dirt=2, iron=1, metalpaint=1, brass=1, wood=1, planks=2, fabric=.5, oilcloth=1)


# ---------- noise (all tileable) ----------
def smooth(t): return t * t * (3 - 2 * t)
def sstep(a, b, v): return smooth(np.clip((v - a) / (b - a), 0, 1))
def mix(a, b, t): return a * (1 - t) + b * t
def norm01(a): return (a - a.min()) / max(1e-9, a.max() - a.min())


def grid(n):
    v, u = np.mgrid[0:n, 0:n] / n
    return u.astype(np.float32), v.astype(np.float32)


def value_noise(n, cx, cy, seed):
    """Tileable smooth noise with cx by cy cells."""
    g = np.random.default_rng(seed).random((cy, cx), dtype=np.float32)
    x, y = np.arange(n) / n * cx, np.arange(n) / n * cy
    xi, yi = x.astype(int), y.astype(int)
    fx, fy = smooth(x - xi)[None, :], smooth(y - yi)[:, None]
    x1, y1 = (xi + 1) % cx, (yi + 1) % cy
    a, b = g[np.ix_(yi, xi)], g[np.ix_(yi, x1)]
    c, d = g[np.ix_(y1, xi)], g[np.ix_(y1, x1)]
    return ((a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy).astype(np.float32)


def fbm(n, cells=4, octaves=6, seed=0, gain=.5, stretch=(1, 1)):
    """Layered noise, 0..1. stretch=(1,8) makes streaks along x, (8,1) along y."""
    out, amp, tot = np.zeros((n, n), np.float32), 1., 0.
    for o in range(octaves):
        cx, cy = int(cells * stretch[0] * 2 ** o), int(cells * stretch[1] * 2 ** o)
        if max(cx, cy) > n: break
        out += amp * value_noise(n, max(1, cx), max(1, cy), seed * 131 + o)
        tot += amp; amp *= gain
    return norm01(out / tot)


def worley(n, cells, seed=0, jitter=1., aspect=1):
    """Tileable cell noise -> nearest distance, second nearest, cell id (0..1). Distances are in cell widths."""
    r = np.random.default_rng(seed)
    cx, cy = cells, max(1, int(cells * aspect))
    px, py = .5 + (r.random((cy, cx)) - .5) * jitter, .5 + (r.random((cy, cx)) - .5) * jitter
    ids = r.random((cy, cx)).astype(np.float32)
    u, v = grid(n); x, y = u * cx, v * cy
    xi, yi = x.astype(int), y.astype(int)
    f1, f2, cid = np.full((n, n), 9., np.float32), np.full((n, n), 9., np.float32), np.zeros((n, n), np.float32)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            gx, gy = (xi + dx) % cx, (yi + dy) % cy
            d = np.hypot(xi + dx + px[gy, gx] - x, yi + dy + py[gy, gx] - y).astype(np.float32)
            near = d < f1
            f2 = np.where(near, f1, np.minimum(f2, d)); cid = np.where(near, ids[gy, gx], cid); f1 = np.where(near, d, f1)
    return f1, f2, cid


def blur(a, sigma):
    """Wrapped Gaussian blur, sigma in pixels (or (sy, sx))."""
    sy, sx = (sigma, sigma) if np.isscalar(sigma) else sigma
    h, w = a.shape[:2]
    k = np.exp(-2 * (np.pi * sy * np.fft.fftfreq(h))[:, None] ** 2 - 2 * (np.pi * sx * np.fft.rfftfreq(w))[None, :] ** 2)
    f = lambda c: np.fft.irfft2(np.fft.rfft2(c) * k, s=(h, w)).astype(np.float32)
    return f(a) if a.ndim == 2 else np.dstack([f(a[..., i]) for i in range(a.shape[2])])


def warp(a, dx, dy):
    """Shift pixels by dx, dy (in pixels, arrays), wrapped and bilinear."""
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    x, y = (x + dx) % w, (y + dy) % h
    xi, yi = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - xi, y - yi
    if a.ndim == 3: fx, fy = fx[..., None], fy[..., None]
    xi, yi = xi % w, yi % h; x1, y1 = (xi + 1) % w, (yi + 1) % h
    return ((a[yi, xi] * (1 - fx) + a[yi, x1] * fx) * (1 - fy) + (a[y1, xi] * (1 - fx) + a[y1, x1] * fx) * fy).astype(np.float32)


def cracks(n, cells, seed, width=.03, wob=12, keep=.5):
    """Thin wandering crack lines, 1 on the crack. They start and die out; keep is how much of the net survives."""
    f1, f2, _ = worley(n, cells, seed)
    d = warp(f2 - f1, (fbm(n, 4, 7, seed + 1, .62) - .5) * wob * 5, (fbm(n, 4, 7, seed + 2, .62) - .5) * wob * 5)
    alive = sstep(1 - keep - .1, 1 - keep + .12, fbm(n, max(2, cells // 3), 5, seed + 3, .6))
    w = width * (.35 + .65 * fbm(n, cells, 4, seed + 4))
    return (1 - sstep(w * .3, w, d)) * alive


def specks(n, cells, seed, size=.18, keep=.5):
    """Round pits or spots, 1 in the middle."""
    f1, _, cid = worley(n, cells, seed)
    return (1 - sstep(size * .4, size, f1 / (.4 + cid))) * (cid < keep)


# ---------- colour ----------
def rgb(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)
def flat(n, c): return np.ones((n, n, 3), np.float32) * (rgb(c) if isinstance(c, str) else np.array(c, np.float32))
def lay(base, c, mask):
    """Paint colour c (hex, rgb or image) over base through mask."""
    c = rgb(c) if isinstance(c, str) else np.asarray(c, np.float32)
    return base * (1 - mask[..., None]) + c * mask[..., None]
def shade(col, a): return col * a[..., None]
def to_lin(c): return np.where(c <= .04045, c / 12.92, ((np.maximum(c, 0) + .055) / 1.055) ** 2.4)
def to_srgb(c): return np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)


# ---------- maps from height ----------
def normal_map(h, px_per_m, depth):
    """h 0..1 is a height of `depth` metres. Returns the packed normal map."""
    z = h * depth * px_per_m
    dx = (np.roll(z, -1, 1) - np.roll(z, 1, 1)) * .5
    dy = (np.roll(z, -1, 0) - np.roll(z, 1, 0)) * .5
    n = np.dstack([-dx, dy, np.ones_like(z)])   # image rows run down, so +v (up) is -row
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n * .5 + .5


def cavity(h, sigma=10, k=3.):
    """Cheap ambient shade: how far a point lies below its surroundings."""
    return np.clip(1 - np.maximum(0, blur(h, sigma) - h) * k, .25, 1)


def save(name, a, q=86):
    os.makedirs(TEX, exist_ok=True)
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
    p = os.path.join(TEX, name + '.webp'); im.save(p, quality=q, method=5)
    return os.path.getsize(p)


def save_set(name, col, height=None, rough=.8, metal=0., tile_m=None, depth=.006, ao=None, size=1024, q=84):
    """Write <name>_col, and _nrm + _orm when height is given. col is clamped to albedo 0.02..0.8 (linear)."""
    n = col.shape[0]; tile_m = tile_m or TILE.get(name, 1)
    c = to_srgb(np.clip(to_lin(np.clip(col, 0, 1)), .02, .8))
    shrink = lambda a: a if n == size else np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((size, size), Image.LANCZOS)) / 255.
    b = save(name + '_col', shrink(c), q)
    if height is not None:
        b += save(name + '_nrm', shrink(normal_map(height, n / tile_m, depth)), min(90, q + 6))
        full = lambda v: np.broadcast_to(np.asarray(v, np.float32), (n, n))
        b += save(name + '_orm', shrink(np.dstack([cavity(height) if ao is None else ao, np.clip(full(rough), .05, 1), full(metal)])), 84)
    print(f'{name}: {b / 1024:.0f} KB', flush=True)


# ---------- Blender side ----------
def bl_material(name, tile=None, tint=None, uv='UVMap', vcol=None):
    """Principled material using assets/tex/<name>_col|nrm|orm.webp. UVs are in metres unless tile is 1 already."""
    import bpy
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True; t = m.node_tree; t.nodes.clear()
    out, bs = t.nodes.new('ShaderNodeOutputMaterial'), t.nodes.new('ShaderNodeBsdfPrincipled')
    t.links.new(bs.outputs[0], out.inputs[0])
    uvn = t.nodes.new('ShaderNodeUVMap'); uvn.uv_map = uv
    mp = t.nodes.new('ShaderNodeMapping'); s = 1 / (tile or 1); mp.inputs['Scale'].default_value = (s, s, s)
    t.links.new(uvn.outputs[0], mp.inputs[0])
    def img(suffix, srgb):
        p = os.path.join(TEX, f'{name}_{suffix}.webp')
        if not os.path.exists(p): return None
        i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(p, check_existing=True)
        i.image.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'
        t.links.new(mp.outputs[0], i.inputs[0]); return i
    c = img('col', True)
    if c:
        src = c.outputs[0]
        for extra in ([('v', vcol)] if vcol else []) + ([('t', tint)] if tint else []):
            mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
            t.links.new(src, mx.inputs[6])
            if extra[0] == 'v':
                a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = vcol; t.links.new(a.outputs[0], mx.inputs[7])
            else: mx.inputs[7].default_value = (*tint[:3], 1)
            src = mx.outputs[2]
        t.links.new(src, bs.inputs['Base Color'])
    nr = img('nrm', False)
    if nr:
        nm = t.nodes.new('ShaderNodeNormalMap'); nm.uv_map = uv
        t.links.new(nr.outputs[0], nm.inputs['Color']); t.links.new(nm.outputs[0], bs.inputs['Normal'])
    o = img('orm', False)
    if o:
        sp = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(o.outputs[0], sp.inputs[0])
        t.links.new(sp.outputs[1], bs.inputs['Roughness']); t.links.new(sp.outputs[2], bs.inputs['Metallic'])
    return m
