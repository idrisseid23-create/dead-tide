"""One 1024 sheet for every ship and buoy: assets/tex/ship_col|nrm|orm.webp. Four quarters, each 8 m across when laid on steel:
   (0,0) hull paint, black, weeping rust   (1,0) grey-white upperworks, streaked   (0,1) deck: worn green-black paint and planks   (1,1) 4x4 small swatches
Run: /opt/dt-tools/bpy/bin/python tools/blender/ships_tex.py"""
import numpy as np, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from lib_mat import *
N = 512
rgb = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
u, v = grid(N)   # v runs down the picture
def fill(c): return np.ones((N, N, 3), np.float32) * rgb(c)
def lay(img, c, a): return img * (1 - a[..., None]) + rgb(c) * a[..., None]

def plates(nx, ny):
    """Welded seams: thin lines, with a slight dish in every plate."""
    sx = np.abs(((u * nx) % 1) - .5) * 2; off = (np.floor(v * ny) % 2) * .5; sx = np.abs(((u * nx + off) % 1) - .5) * 2; sy = np.abs(((v * ny) % 1) - .5) * 2
    seam = np.maximum(sstep(.965, .99, sx), sstep(.95, .985, sy)); dish = (1 - sx ** 2) * (1 - sy ** 2)
    return seam, dish

def drips(seed, density, length):
    """Rust that starts at points and runs down."""
    r = np.random.default_rng(seed); out = np.zeros((N, N), np.float32); yy = np.arange(N)
    for _ in range(density):
        x0, y0, l, w, k = r.integers(N), r.integers(N), r.uniform(.3, 1) * length * N, r.uniform(1, 5), r.uniform(.3, 1)
        t = ((yy - y0) % N) / l; prof = np.clip(1 - t, 0, 1) ** 1.5 * k; wob = np.cumsum(r.normal(0, .18, N)); cx = x0 + np.interp(t * l, yy, wob)
        for dx in range(-7, 8): xs = ((cx + dx).astype(int)) % N; out[yy, xs] = np.maximum(out[yy, xs], prof * np.exp(-(dx / w) ** 2))
    return np.clip(out, 0, 1)

def hull():
    seam, dish = plates(4, 5); n = fbm(N, 5, 6, 3); m = fbm(N, 20, 4, 9); scab = sstep(.6, .78, fbm(N, 7, 6, 21)); run = drips(5, 260, .34) * (.35 + .65 * m); salt = sstep(.5, .9, fbm(N, 4, 6, 33, stretch=(1, 3))) * .3
    c = fill('#1d2224'); c = lay(c, '#2e3536', n * .6); c = lay(c, '#6b7574', salt); c = lay(c, '#4b3022', np.clip(run * 1.05, 0, 1)); c = lay(c, '#3a2419', scab * .85); c = lay(c, '#6a4128', scab * sstep(.45, .7, m) * .6); c = lay(c, '#14181a', seam * .6)
    h = .5 + dish * .1 - seam * .12 + n * .06 - scab * .1 + scab * m * .16; rough = .48 + .3 * scab + .2 * run + .1 * n; return c, h, rough, np.clip(.15 - scab * .15, 0, 1)
def upper():
    seam, dish = plates(3, 3); n = fbm(N, 4, 6, 4); m = fbm(N, 24, 4, 10); run = drips(8, 120, .6) * (.3 + .7 * m); scab = sstep(.68, .82, fbm(N, 8, 6, 24)); grime = sstep(.35, .95, v * .55 + n * .6)
    c = fill('#98a09c'); c = lay(c, '#767f7b', n * .8); c = lay(c, '#4d5754', grime * .5); c = lay(c, '#6a4a34', np.clip(run, 0, 1) * .85); c = lay(c, '#472c1e', scab * .8); c = lay(c, '#5b6461', seam * .6)
    h = .5 + dish * .05 - seam * .08 - scab * .09 + m * .03; return c, h, .42 + .2 * n + .3 * scab, np.zeros((N, N))
def deck():
    n = fbm(N, 6, 6, 5); m = fbm(N, 30, 3, 12); wear = sstep(.5, .75, fbm(N, 4, 6, 26)); wet = sstep(.55, .8, fbm(N, 3, 5, 41)); pl = np.abs(((u * 40) % 1) - .5) * 2; groove = sstep(.88, .97, pl)
    c = fill('#2b322e'); c = lay(c, '#3e4640', n); c = lay(c, '#4b4338', wear * .7); c = lay(c, '#4a2e1f', wear * sstep(.55, .8, m) * .7); c = lay(c, '#141816', groove * .75); c = lay(c, '#1a1f1d', wet * .5)
    return c, .5 - groove * .1 + n * .05 + m * .03, np.clip(.62 - wet * .42 + wear * .15, .12, 1), np.zeros((N, N))
def swatches():
    # row by row: glass, boot-top red lead, funnel black, rope and net / weed, hatch canvas, wood, grey steel / bright worn steel, rubber, white raft, dark inside / weed 2, guano, cable, lifebuoy off-white
    cols = ['#0d1416', '#3b1d19', '#17191a', '#37412f', '#1b2412', '#3a4038', '#4a3a2b', '#525a5a', '#737b7c', '#121314', '#8f9692', '#07090a', '#26301a', '#8c918a', '#1c1f20', '#7d827e']; ro = [.06, .7, .6, .95, .9, .85, .8, .5, .35, .85, .5, 1, .95, .9, .6, .7]; me = [0, 0, 0, 0, 0, 0, 0, .6, .8, 0, 0, 0, 0, 0, .3, 0]
    c = np.zeros((N, N, 3), np.float32); r = np.zeros((N, N), np.float32); mt = np.zeros((N, N), np.float32); q = N // 4; n = fbm(N, 16, 5, 6); m = fbm(N, 50, 3, 7); s = fbm(N, 24, 4, 8, stretch=(6, 1))
    for i in range(16):
        y, x = (i // 4) * q, (i % 4) * q; sl = (slice(y, y + q), slice(x, x + q)); k = (.72 + .56 * n[sl])[..., None]; c[sl] = rgb(cols[i]) * k; r[sl] = ro[i] + (n[sl] - .5) * .2; mt[sl] = me[i]
        if i in (1, 2, 7, 8): a = (sstep(.55, .75, n[sl]) * .7)[..., None]; c[sl] = c[sl] * (1 - a) + rgb('#4d2f20') * a; r[sl] += a[..., 0] * .3
        if i in (3, 4, 12): c[sl] *= (.5 + s[sl])[..., None]
        if i == 3: g = ((np.mgrid[0:q, 0:q][0] + np.mgrid[0:q, 0:q][1]) % 9 < 2) | ((np.mgrid[0:q, 0:q][0] - np.mgrid[0:q, 0:q][1]) % 9 < 2); c[sl] = np.where(g[..., None], c[sl] * 1.5, c[sl] * .35)
    return c, .5 + n * .06 + m * .04, np.clip(r, .04, 1), mt
parts = [hull(), upper(), deck(), swatches()]
def sheet(i): return np.block([[parts[0][i], parts[1][i]], [parts[2][i], parts[3][i]]]) if parts[0][i].ndim == 2 else np.concatenate([np.concatenate([parts[0][i], parts[1][i]], 1), np.concatenate([parts[2][i], parts[3][i]], 1)], 0)
save_set('ship', sheet(0), sheet(1), sheet(2), sheet(3))
print('ship sheet done')
