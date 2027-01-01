# Makes the sea's two textures with numpy only: python3 tools/blender/sea_tex.py
#  foam_msk.webp  1024: R lace (ranked, so threshold 1-c covers a share c), G bubbles, B patchiness
#  spray_msk.webp  512: 2x2 sheet of greys: soft puff, thrown drops, bubble, torn sheet of water
import numpy as np
from PIL import Image
import os
OUT = os.path.join(os.path.dirname(__file__), '../../assets/tex'); rng = np.random.default_rng(1962)

def vnoise(n, size, r=rng):
    g = r.random((n, n)); t = np.arange(size) * n / size; i = t.astype(int); f = t - i; f = f * f * f * (f * (f * 6 - 15) + 10); j = (i + 1) % n
    a = g[np.ix_(i, i)] * (1 - f)[None] + g[np.ix_(i, j)] * f[None]; b = g[np.ix_(j, i)] * (1 - f)[None] + g[np.ix_(j, j)] * f[None]
    return a * (1 - f)[:, None] + b * f[:, None]
def fbm(n, size, oct=5, gain=.55):
    s = 0; w = 0; a = 1
    for o in range(oct):
        if n * 2 ** o > size: break
        s = s + vnoise(n * 2 ** o, size) * a; w += a; a *= gain
    return s / w
def worley(n, size, wx, wy, keep=1.0):
    # tiling F1,F2 distances, in cells
    px = .14 + .72 * rng.random((n, n)); py = .14 + .72 * rng.random((n, n)); y, x = np.mgrid[0:size, 0:size] / size * n; x = x + wx * n; y = y + wy * n; ci = np.floor(x).astype(int); cj = np.floor(y).astype(int)
    f1 = np.full((size, size), 9.); f2 = f1.copy()
    for dj in (-1, 0, 1):
        for di in (-1, 0, 1):
            i = (ci + di); j = (cj + dj); d = np.hypot(i + px[j % n, i % n] - x, j + py[j % n, i % n] - y); m = d < f1; f2 = np.where(m, f1, np.minimum(f2, d)); f1 = np.where(m, d, f1)
    return f1, f2
def rank(a):
    o = a.ravel().argsort(); r = np.empty(a.size); r[o] = np.linspace(0, 1, a.size); return r.reshape(a.shape)
def save(img, name, q=90):
    Image.fromarray((np.clip(img, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(OUT, name), quality=q, method=6); print(name, os.path.getsize(os.path.join(OUT, name)))

S = 1024; wx = (fbm(4, S) - .5) * .11 + (fbm(16, S) - .5) * .03; wy = (fbm(4, S) - .5) * .11 + (fbm(16, S) - .5) * .03; patch = fbm(3, S, 6)
lace = 0
for n, w, k in ((9, .9, 3.2), (21, .8, 2.6), (47, .62, 2.1), (110, .42, 1.7)):
    f1, f2 = worley(n, S, wx, wy); wall = np.exp(-(f2 - f1) * k * (2. + 1.6 * vnoise(n // 2 + 2, S))); lace = np.maximum(lace, wall * w * (.55 + .75 * vnoise(max(3, n // 3), S))) + wall * w * .22
lace = rank(lace * (.62 + .75 * patch) + fbm(96, S, 3) * .1)
f1, f2 = worley(120, S, wx * .3, wy * .3); g1, _ = worley(230, S, 0, 0); sz = .55 + .9 * vnoise(60, S); f1 = f1 / sz; g1 = g1 / (.5 + vnoise(90, S)); bub = np.clip(1.15 - f1 * 1.5, 0, 1) * .6 + np.exp(-((f1 - .42) / .09) ** 2) * .45 + np.clip(1 - g1 * 1.6, 0, 1) * .25
save(np.dstack([lace, bub / bub.max(), rank(patch)]), 'foam_msk.webp', 78)

H = 256; y, x = np.mgrid[0:H, 0:H] / (H / 2) - 1 + 1 / H; r = np.hypot(x, y); edge = np.clip((1 - r) / .35, 0, 1); edge = edge * edge * (3 - 2 * edge)
n1 = fbm(4, H, 6, .62); puff = edge * np.clip(n1 * 1.9 - .55 - r * .25, 0, 1) ** 1.2 * .9
d = np.zeros((H, H)); n2 = fbm(5, H, 5)
for k in range(1500):                                            # thrown water: torn clumps and loose drops, all falling their own way
    cx, cy = rng.normal(0, .34, 2); q = np.hypot(cx, cy)
    if q > .9: continue
    den = n2[int((cy * .5 + .5) * (H - 1)), int((cx * .5 + .5) * (H - 1))]
    if rng.random() > np.clip((den - .36) * 4.2, .04, 1): continue
    s = .006 + .034 * rng.random() ** 7; a = 1.57 + rng.normal(0, .5); st = 1 + 1.6 * rng.random() ** 2; i0, i1 = [int(np.clip((cy + t) * H / 2 + H / 2, 0, H)) for t in (-.2, .2)]; j0, j1 = [int(np.clip((cx + t) * H / 2 + H / 2, 0, H)) for t in (-.2, .2)]; xx, yy = x[i0:i1, j0:j1], y[i0:i1, j0:j1]
    u = (xx - cx) * np.cos(a) + (yy - cy) * np.sin(a); v = -(xx - cx) * np.sin(a) + (yy - cy) * np.cos(a); d[i0:i1, j0:j1] = np.maximum(d[i0:i1, j0:j1], np.exp(-((u / (s * st)) ** 2 + (v / s) ** 2)) * (.35 + .65 * rng.random()))
body = np.clip((n2 - .44) * 4.5, 0, 1) * np.clip(1 - r * 1.25, 0, 1) ** .8
drops = np.clip(d * np.clip((1 - r) * 5, 0, 1) + body * .55, 0, 1)
ang = np.arctan2(y, x); rim = np.exp(-((r - .8) / .055) ** 2) * (.35 + .65 * np.clip(np.cos(ang + 2.2), 0, 1) ** 2) + np.exp(-(((x + .34) ** 2 + (y + .38) ** 2) / .014)) * .9 + (r < .8) * .05; bubble = np.clip(rim, 0, 1)
sx = (fbm(5, H, 5) - .5) * .9; yy = np.clip(((y * .5 + .5) * H).astype(int), 0, H - 1); col = fbm(20, H, 4)[40, np.clip(((x * .5 + .5 + sx * .16) % 1 * H).astype(int), 0, H - 1)]; col2 = fbm(44, H, 3)[90, np.clip(((x * .5 + .5 + sx * .1) % 1 * H).astype(int), 0, H - 1)]
body = np.clip(1.25 - np.abs(x + sx * .5) * 1.9, 0, 1) * np.clip((1 - np.abs(y)) * 2.2, 0, 1); sheet = np.clip((col * 1.5 + col2 * .9 - .95 - .35 * np.maximum(0, -y)) * 1.5 * (.35 + n1), 0, 1) * body + d * .5 * edge
at = np.block([[puff, drops], [bubble, sheet]]); save(np.dstack([at] * 3), 'spray_msk.webp', 88)
