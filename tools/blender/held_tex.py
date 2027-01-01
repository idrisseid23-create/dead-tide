"""Paints one 2048 atlas (4x4 tiles of 512) for everything the keeper holds: colour, normal and roughness/metal. Run: python3 held_tex.py <outdir>
Tiles (col,row from the top left): 0 dark wood, 1 ash wood with a burned name, 2 red leather, 3 worn steel, 4 black rubber, 5 brass, 6 orange plastic, 7 fuel can paint,
8 string, 9 rag, 10 pale metal, 11 black paint, 12 axe red, 13 new handle, 14 dark plastic, 15 cloth tape."""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
N = 512; rng = np.random.default_rng(41)
def noise(fx, fy=None, oct=4, seed=None, gain=.5):
    fy = fy or fx; r = np.random.default_rng(seed) if seed is not None else rng; out = np.zeros((N, N)); amp = 1; tot = 0
    for o in range(oct):
        a, b = max(2, int(fx * 2 ** o)), max(2, int(fy * 2 ** o)); g = r.random((min(b, N), min(a, N)))
        im = np.asarray(Image.fromarray((g * 65535).astype(np.int32), 'I').resize((N, N), Image.BICUBIC), float) / 65535
        out += im * amp; tot += amp; amp *= gain
    return np.clip(out / tot, 0, 1)
def st(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, k): return np.asarray(a, float) * (1 - k[..., None]) + np.asarray(b, float) * k[..., None] if np.ndim(k) else None
def flat(c): return np.ones((N, N, 3)) * np.array(c, float)
V, U = np.mgrid[0:N, 0:N] / N
def scratches(n, l, seed, w=1):
    r = np.random.default_rng(seed); im = Image.new('L', (N, N), 0); d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y, a, k = r.random() * N, r.random() * N, r.random() * 6.3, r.random() ** 2 * l; d.line([x, y, x + np.cos(a) * k, y + np.sin(a) * k], fill=int(60 + 190 * r.random()), width=w)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(.5)), float) / 255
def wood(base, dark, seed, stretch=18):
    g = noise(stretch, 2, 4, seed); rings = .5 + .5 * np.sin((U * 26 + g * 7 + noise(3, 2, 2, seed + 1) * 6) * 2); fine = noise(160, 6, 2, seed + 2); k = np.clip(rings * .55 + fine * .5 + g * .2 - .2, 0, 1); c = mix(base, dark, k); pores = st(.72, .8, noise(200, 14, 1, seed + 3)); c *= (1 - .35 * pores)[..., None]; return c, k * .5 + pores * .5
tiles = []
def add(c, h, rough, metal=0., n=1.): tiles.append((np.clip(c, 0, 1), h, np.clip(np.ones((N, N)) * rough, .04, 1), np.clip(np.ones((N, N)) * metal, 0, 1), n))
# 0 table leg: old varnish worn through where hands and blows were
c, h = wood([.20, .125, .075], [.085, .05, .032], 1); worn = st(.52, .68, noise(5, 5, 5, 2)); s = scratches(90, 90, 3); c = mix(c, [.33, .25, .17], worn * .6); c = mix(c, [.30, .24, .18], s * .7); add(c * (.75 + .5 * noise(3, 3, 3, 4))[..., None], -h * .5 - s * .6, .42 + .35 * worn + .2 * s, 0, 1.2)
# 1 ash bat, grey with age, the name burned in
c, h = wood([.38, .30, .205], [.24, .18, .118], 5, 12); im = Image.new('L', (N, N), 0); d = ImageDraw.Draw(im)
F = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
try: f = ImageFont.truetype(F, 30)
except OSError: f = ImageFont.load_default()
t = Image.new('L', (250, 44), 0); ImageDraw.Draw(t).text((6, 4), 'M. PELL 1959', fill=255, font=f); t = t.rotate(90, expand=True); im.paste(t, (236, 96)); b = np.asarray(im.filter(ImageFilter.GaussianBlur(.8)), float) / 255; halo = np.asarray(im.filter(ImageFilter.GaussianBlur(6)), float) / 255
grime = st(.35, .8, noise(4, 4, 5, 6)) * .5 + st(.62, .9, V) * .7; c = mix(c, [.15, .115, .08], np.clip(grime, 0, 1) * .7); c = mix(c, [.16, .09, .05], halo * .7); c = mix(c, [.028, .018, .014], b); s = scratches(60, 80, 7); add(c, -h * .35 - b * 1.4 - s * .5, .5 + .2 * grime, 0, 1.)
# 2 boxing glove leather, cracked, salt in the cracks
cr = noise(26, 26, 3, 8); crack = 1 - st(0, .045, np.abs(cr - .5)); crack *= st(.35, .6, noise(4, 4, 3, 9)); c = mix([.235, .035, .03], [.12, .022, .02], noise(6, 6, 5, 10)); rub = st(.55, .75, noise(7, 7, 4, 11)); c = mix(c, [.33, .12, .09], rub * .55); c = mix(c, [.30, .22, .19], crack * .55); add(c, noise(60, 60, 2, 12) * .25 - crack, .42 + .25 * rub + .3 * crack, 0, 1.3)
# 3 worn steel, pitted, brown in the pits
p = st(.60, .72, noise(24, 24, 4, 13)); s = scratches(260, 160, 14); c = mix(flat([.42, .43, .44]), [.20, .125, .075], p); c = c * (.75 + .4 * noise(5, 40, 3, 15))[..., None] + s[..., None] * .12; add(c, -p * .8 - s * .3, .34 + .4 * p, 1 - .7 * p, .8)
# 4 black rubber with a grip pattern
g = (np.abs(((U + V) * 24) % 1 - .5) < .16) | (np.abs(((U - V) * 24) % 1 - .5) < .16); c = flat([.028, .03, .031]) * (.8 + .6 * noise(6, 6, 4, 16))[..., None]; dust = st(.5, .8, noise(9, 9, 5, 17)); c = mix(c, [.10, .10, .095], dust * .35); add(c, -g.astype(float), .62 + .2 * dust, 0, 1.)
# 5 brass gone brown and green in the corners
v = noise(7, 7, 5, 18); g = st(.62, .78, noise(10, 10, 4, 19)); c = mix([.33, .25, .135], [.13, .092, .055], v); c = mix(c, [.10, .17, .14], g * .6); s = scratches(160, 120, 20); add(c + s[..., None] * .12, -s * .4 - g * .2, .3 + .3 * v + .3 * g, 1 - .6 * g, .7)
# 6 orange plastic of a flare gun, scuffed
s = scratches(200, 70, 21); w = st(.55, .8, noise(6, 6, 5, 22)); c = mix([.60, .155, .035], [.36, .095, .03], noise(4, 4, 4, 23)); c = mix(c, [.50, .30, .22], s * .6); c = mix(c, [.10, .07, .05], w * .45); add(c, noise(120, 120, 1, 24) * .2 - s * .4, .5 + .2 * s, 0, .7)
# 7 fuel can: dull red-brown paint over rust, drips of fuel
r = st(.55, .66, noise(9, 9, 5, 25) * .8 + .2 * noise(40, 40, 2, 26)); e = st(.50, .55, noise(9, 9, 5, 25) * .8 + .2 * noise(40, 40, 2, 26)) - r; c = mix([.215, .05, .036], [.135, .04, .032], noise(5, 5, 4, 27)); c = mix(c, [.125, .06, .032], r); c = mix(c, [.28, .17, .13], e * .5); dr = st(.6, .85, noise(40, 2, 3, 28)) * st(.0, .5, V); c = c * (1 - .45 * dr)[..., None]; s = scratches(80, 120, 29); c = mix(c, [.3, .28, .26], s * .5); add(c, -r * .9 + noise(120, 120, 2, 30) * .3 * r - s * .4, .38 + .5 * r - .15 * dr, .55 * r * .4, 1.2)
# 8 tarred string wound tight
q = (V * 34 + np.sin(U * 6.283) * .25) % 1; rnd = np.sqrt(np.clip(1 - (q * 2 - 1) ** 2, 0, 1)); tw = .5 + .5 * np.sin((U * 60 + V * 34 * 3.14) * 2); c = flat([.25, .205, .15]) * (.35 + .65 * rnd)[..., None] * (.8 + .25 * tw)[..., None]; c = mix(c, [.07, .055, .045], st(.45, .8, noise(5, 5, 4, 31)) * .8); add(c, rnd * 1.2 + tw * .25, .85, 0, 2.2)
# 9 grey rag, oily
wv = (.5 + .5 * np.sin(U * 6.283 * 128)) * (.5 + .5 * np.sin(V * 6.283 * 128)); oil = st(.5, .72, noise(4, 4, 5, 32)); c = mix([.33, .325, .30], [.25, .24, .215], noise(8, 8, 4, 33)); c = mix(c, [.075, .068, .058], oil * .85); add(c * (.8 + .2 * wv)[..., None], wv * .5 + noise(12, 12, 3, 34) * .5, .92 - .3 * oil, 0, .8)
# 10 pale metal (reflector, bulb base)
s = scratches(150, 60, 35); c = flat([.50, .505, .50]) * (.8 + .25 * noise(6, 6, 4, 36))[..., None]; add(c, -s * .3, .32 + .2 * s, 1, .5)
# 11 black paint chipped to bare metal
ch = st(.69, .72, noise(16, 16, 5, 37)); s = scratches(160, 90, 38); k = np.clip(ch + s * .6, 0, 1); c = mix(flat([.024, .026, .028]), [.30, .30, .30], k); add(c, -k * .6, .40 + .1 * noise(8, 8, 3, 39), .15 + .8 * k, .8)
# 12 axe head: red paint above, bare ground edge below (v grows towards the edge)
ch = st(.60, .64, noise(12, 12, 5, 40)); edge = st(.70, .74, V + .05 * noise(20, 20, 3, 41)); s = scratches(240, 110, 42); c = mix([.27, .03, .024], [.16, .025, .02], noise(5, 5, 4, 43)); c = mix(c, [.16, .10, .07], ch); c = mix(c, [.45, .46, .47], edge); c = c + s[..., None] * .1 * (.3 + edge[..., None]); add(c, -ch * .8 - s * .5, .42 + .3 * ch - .12 * edge, .9 * np.maximum(edge, ch * .4), .9)
# 13 new ash handle
c, h = wood([.50, .385, .24], [.37, .27, .155], 44, 14); grime = st(.5, .85, noise(4, 4, 5, 45)); c = mix(c, [.22, .17, .115], grime * .55); add(c, -h * .35, .5 + .2 * grime, 0, .8)
# 14 dark plastic and stock
c = flat([.045, .043, .042]) * (.8 + .5 * noise(5, 5, 4, 46))[..., None]; s = scratches(120, 80, 47); c = mix(c, [.13, .125, .12], s * .6); add(c, noise(140, 140, 1, 48) * .25 - s * .3, .55, 0, .6)
# 15 cloth tape, edges lifting, dirty glue
q = (V * 9 + U * .6) % 1; ed = 1 - st(0, .05, np.minimum(q, 1 - q)); wv = (.5 + .5 * np.sin(U * 6.283 * 90)) * (.5 + .5 * np.sin(V * 6.283 * 90)); c = mix([.105, .105, .10], [.16, .155, .145], noise(6, 6, 4, 49)); c = mix(c, [.045, .04, .036], ed); add(c * (.8 + .25 * wv)[..., None], st(0, .12, q) * .8 + wv * .25, .8, 0, 1.1)
out = sys.argv[1]; A = np.zeros((2048, 2048, 3)); O = np.zeros((2048, 2048, 3)); NM = np.zeros((2048, 2048, 3))
for i, (c, h, r, mt, n) in enumerate(tiles):
    x, y = (i % 4) * N, (i // 4) * N; A[y:y + N, x:x + N] = c; O[y:y + N, x:x + N] = np.stack([np.ones((N, N)), r, mt], -1)
    h = np.asarray(h, float); gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * n * 1.6; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * n * 1.6; v = np.stack([-gx, gy, np.ones_like(h)], -1); v /= np.linalg.norm(v, axis=-1, keepdims=True); NM[y:y + N, x:x + N] = v * .5 + .5
sr = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.power(np.maximum(c, 1e-9), 1 / 2.4) - .055)
for n, a in (('col', sr(A)), ('nrm', NM), ('orm', O)): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).resize((2048, 2048) if n == 'col' else (1024, 1024), Image.LANCZOS).save(f'{out}/held_{n}.png')
print('ok', len(tiles))
