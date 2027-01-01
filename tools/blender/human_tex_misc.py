"""Eye atlas, wet hair, soaked cloth, oilskin and Joss's stripes. All painted in numpy, all tile.
Usage: python human_tex_misc.py. Writes assets/tex/{eye,hair,cloth,oilskin,stripe}_*.webp"""
import sys, os
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image
from human_core import smooth, norm, ROOT, _h
from human_tex_skin import lin, srgb
OUT = os.path.join(ROOT, 'assets/tex')


def grad2(u, v, per, seed):
    """Tiling gradient noise, about -0.7..0.7. u, v in cells; per = (pu, pv) cells before it repeats."""
    i, j = np.floor(u).astype(np.int64), np.floor(v).astype(np.int64); x, y = u - i, v - j; s = x * x * x * (x * (x * 6 - 15) + 10), y * y * y * (y * (y * 6 - 15) + 10)
    def g(a, b): h = _h((i + a) % per[0], (j + b) % per[1], i * 0, seed) * 6.28318; return np.cos(h) * (x - a) + np.sin(h) * (y - b)
    l = lambda a, b, t: a + (b - a) * t
    return l(l(g(0, 0), g(1, 0), s[0]), l(g(0, 1), g(1, 1), s[0]), s[1])


def tf(u, v, f, seed, oct=4, gain=.5, fv=None):
    o, a = 0, 1.; fv = fv or f
    for k in range(oct): n = 2 ** k; o = o + grad2(u * f * n, v * fv * n, (f * n, fv * n), seed + k * 13) * a; a *= gain
    return o


def worl(u, v, f, seed):
    i, j = np.floor(u * f).astype(np.int64), np.floor(v * f).astype(np.int64); x, y = u * f - i, v * f - j; d1 = np.full(u.shape, 9.); d2 = d1.copy()
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            p, q = (i + a) % f, (j + b) % f; d = (a + _h(p, q, p * 0, seed) - x) ** 2 + (b + _h(p, q, p * 0, seed + 3) - y) ** 2; m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); d1 = np.where(m, d, d1)
    return np.sqrt(d1), np.sqrt(d2)


def nmap(h, metres, strength=1.):
    """Height in metres over a tile `metres` wide -> normal map (green up)."""
    s = metres / h.shape[1]; sy = metres / h.shape[0] ; dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 / s * strength; dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) / 2 / sy * strength
    return norm(np.stack([-dx, -dy, np.ones_like(h)], -1)) * .5 + .5


def save(name, a, q=86):
    a = np.clip(a, 0, 1); Image.fromarray((a * 255 + .5).astype(np.uint8)).save(os.path.join(OUT, name + '.webp'), quality=q, method=5); print(name, a.shape, os.path.getsize(os.path.join(OUT, name + '.webp')) // 1024, 'KB')


def uvgrid(w, h): y, x = np.mgrid[0:h, 0:w]; return (x + .5) / w, 1 - (y + .5) / h


def eyes():
    """Cells 4x2, each a front view of an eyeball: radius 1 = 100 degrees from the pupil. 0 drowned, 1 drowned blind, 2 old grey-blue (Pell), 3 keeper hazel, 4 Silas cracked china, 5 child/June brown, 6 Passenger too clean, 7 black wet bead."""
    C = 256; img = np.zeros((C * 2, C * 4, 3)); y, x = np.mgrid[0:C, 0:C]; x, y = (x + .5) / C * 2 - 1, 1 - (y + .5) / C * 2; r = np.hypot(x, y) * 1.02; a = np.arctan2(y, x); ua = a / (2 * np.pi) + .5; iris = .305
    def cell(k, white, vein, ir0, ir1, rim, cloud, pup, pr, crack=0, limb=1.):
        s = k * 40; n1 = tf(ua, r * .5, 8, 300 + s, 4, .55, fv=4); n2 = tf(x * .5 + .5, y * .5 + .5, 4, 310 + s, 4); w = lin(white) * (1 + n2 * .35)[..., None]
        # thin vessels creeping in from the sides
        v_ = np.abs(tf(ua + n2 * .05, r * .25, 14, 320 + s, 3, .6, fv=3)); vs = smooth(.07, .0, v_) * smooth(.36, .95, r); w = w + (lin(vein) - w) * (vs * .55)[..., None]; w = w * (1 - .55 * smooth(.55, 1., r))[..., None]
        if crack:
            d1, d2 = worl(x * .5 + .5 + n2 * .02, y * .5 + .5, 9, 330); c1 = smooth(.06, .0, d2 - d1); d1, d2 = worl(x * .5 + .5, y * .5 + .5, 21, 340); c2 = smooth(.07, 0, d2 - d1) * (n2 > -.05); w = w + (lin('4a443f') - w) * np.clip(c1 * .75 + c2 * .35, 0, 1)[..., None]
        fib = tf(ua, r, 40, 350 + s, 3, .6, fv=2); t = np.clip(r / iris, 0, 1); ic = lin(ir0) + (lin(ir1) - lin(ir0)) * smooth(.35, .95, t)[..., None]; ic = ic * (1 + fib * .9)[..., None]; ic = ic + (lin(rim) - ic) * (smooth(.74, 1., t) * .8 * limb)[..., None]; p = smooth(pr + .03, pr - .03, t); ic = ic + (lin(pup) - ic) * p[..., None]
        m = smooth(iris + .022, iris - .018, r); o = w + (ic - w) * m[..., None]
        if cloud: cl = np.clip(cloud * (.75 + n2 * .9 + tf(x * .5 + .5, y * .5 + .5, 9, 360 + s, 3) * .5), 0, 1) * smooth(iris * 1.5, iris * .7, r); o = o + (lin('a9b7b8') - o) * cl[..., None]
        Y, X = (k // 4) * C, (k % 4) * C; img[Y:Y + C, X:X + C] = o
    cell(0, '8f928a', '5c414a', '5b6e73', '3d4f55', '1c2529', .40, '2c383c', .44); cell(1, '8a8f87', '4e3e49', '718388', '5c6e73', '2c373b', .70, '55666a', .40)
    cell(2, 'b3a894', '8d4a42', '7f9097', '566a74', '2b3238', .12, '08090a', .33); cell(3, 'bfb5a3', '94504a', '6b5a3c', '4b4a33', '1f2019', 0, '050505', .42)
    cell(4, 'bdb8a9', '7c6a5e', '8e9a99', '6f7d7e', '3f484a', .25, '101214', .22, crack=1); cell(5, 'b9b3a5', '8a544e', '4c3524', '33251b', '15100d', 0, '040404', .5)
    cell(6, 'c9c8c1', 'c9c8c1', '6c7678', '5d686b', '565f62', 0, '0a0b0c', .30, limb=.2); cell(7, '0a0c0c', '050505', '0a0c0c', '060707', '050505', 0, '030303', .3)
    save('eye_col', srgb(img), 90)


def hair():
    """Wet strands, pressed together. The normal map is kept lossless: lossy WebP turns fine strands into a hatch."""
    u, v = uvgrid(512, 512); warp = tf(u, v, 3, 401, 2, fv=2) * .03; s0, s1, s2 = tf(u + warp, v, 48, 402, 3, .6, fv=2), tf(u + warp, v, 18, 404, 2, .5, fv=1), tf(u + warp, v, 7, 403, 2, .5, fv=1); h = s1 * .45 + s2 * 1.1
    col = np.clip(.46 + s0 * .22 + s1 * .24 + s2 * .3, .1, 1); save('hair_col', srgb(np.stack([col] * 3, -1))); n = nmap(h * 1.1e-3, .06, 1.)[::2, ::2]; Image.fromarray((n * 255 + .5).astype(np.uint8)).save(os.path.join(OUT, 'hair_nrm.webp'), lossless=True, method=6); print('hair_nrm', os.path.getsize(os.path.join(OUT, 'hair_nrm.webp')) // 1024, 'KB')


def cloth():
    """Half a metre of soaked wool-cotton: knit, clinging ridges, water stains, salt tide lines."""
    N = 1024; u, v = uvgrid(N, N); w1, w2 = tf(u, v, 3, 501, 3) * .085, tf(u, v, 3, 505, 3) * .085
    a = tf(u + w1, v + w2, 5, 511, 2, .5, fv=3); b = tf(u - w2, v + w1, 9, 515, 2, .5, fv=6); c = tf(u + w2 * .6, v - w1 * .6, 19, 519, 2, .5, fv=14); rid = lambda n, k: np.clip(1 - np.abs(n) * k, 0, 1) ** 2
    fold = rid(a, 4.2) * 1.0 * smooth(-.25, .15, tf(u, v, 2, 521, 2)) + rid(b, 4.5) * .5 * smooth(-.2, .2, tf(u, v, 4, 523, 2)) + rid(c, 4.) * .2
    # knit: small V stitches, 2.6 mm
    ku, kv = u * 190, v * 150; cu = np.abs((ku % 1) - .5) * 2; st = np.sin((kv + cu * .75) * 2 * np.pi) * .5 + .5; knit = (1 - cu ** 2) * .6 + st * .4; fuzz = tf(u, v, 120, 531, 2)
    h = fold * 2.3e-3 + knit * 2.6e-4 + fuzz * 1.0e-4; save('cloth_nrm', nmap(h, .5, 1.), 90)
    wet = tf(u, v, 2, 541, 4); stain = tf(u, v, 4, 545, 4); line = rid(stain - .06, 40) * .5; col = .60 + knit * .10 + fuzz * .12 + wet * .16 - smooth(0, .8, fold) * -.05 + line * .10; grit = (_h((u * N).astype(int), (v * N).astype(int), (u * 0).astype(int), 7) > .985) * (stain > .1); col = col + grit * .12
    tint = np.stack([col * 1.0, col * 1.0, col * .985], -1); save('cloth_col', srgb(np.clip(tint, .05, 1))); rough = np.clip(.66 - wet * .30 - fold * .16 + (1 - knit) * .1 + line * .2, .22, .95); ao = np.clip(.72 + fold * .4 - (1 - knit) * .15, 0, 1)
    save('cloth_orm', np.stack([ao, rough, 0 * ao], -1)[::2, ::2], 82)


def oilskin():
    """Half a metre of waxed cotton: soft rolls, a few sharp folded creases, grime, runs of water. Creases come from ridged noise, so they start and stop instead of closing into cells."""
    N = 1024; u, v = uvgrid(N, N); w1, w2 = tf(u, v, 2, 601, 3) * .10, tf(u, v, 2, 605, 3) * .10; rid = lambda a, b, sd, k: np.clip(1 - np.abs(tf(u * 1 + a, v + b, k, sd, 3, .45)) * 5.5, 0, 1)
    cr = rid(w1, w2, 611, 4) ** 3 * smooth(-.05, .35, tf(u, v, 3, 612, 2)); cr2 = rid(-w2, w1, 613, 9) ** 4 * smooth(0, .4, tf(u, v, 4, 615, 2)); roll = tf(u + w2, v - w1, 3, 617, 3); roll2 = tf(u - w1, v + w2, 7, 618, 3)
    wv = (np.sin(u * 2 * np.pi * 320) * np.sin(v * 2 * np.pi * 320)); h = roll * 6.0e-3 + roll2 * 1.9e-3 + cr * 1.1e-3 + cr2 * .45e-3 + wv * 2.6e-5 + tf(u, v, 60, 619, 3) * 1.1e-4; save('oilskin_nrm', nmap(h, .5, 1.), 90)
    grime = tf(u, v, 3, 621, 5, .6); worn = cr * smooth(-.1, .3, tf(u, v, 5, 625, 3)); col = .82 + grime * .32 - cr * .05 + worn * .07 + roll2 * .10 + tf(u, v, 90, 627, 2) * .06; drip = smooth(.18, .5, tf(u, v, 24, 629, 3, .6, fv=2)) * .20; col = col - drip * smooth(-.2, .3, grime)
    c3 = np.stack([col, col * (1 - .05 * np.clip(.3 - grime, 0, 1)), col * (1 - .22 * np.clip(.25 - grime, 0, 1))], -1); save('oilskin_col', srgb(np.clip(c3, .04, 1))); rough = np.clip(.38 - grime * .22 + worn * .22 + wv * .02 - drip * .3, .15, .8); ao = np.clip(1 - cr * .25, 0, 1); save('oilskin_orm', np.stack([ao, rough, 0 * ao], -1)[::2, ::2], 82)


def stripe():
    """Joss's jersey: navy and dirty white, 6 stripes in 0.24 m. u runs round him, v up."""
    w, h = 256, 512; u, v = uvgrid(w, h); wob = tf(u, v, 6, 701, 3) * .0016 + tf(u, v, 40, 703, 2) * .0012; s = ((v + wob) * 6) % 1; m = smooth(.0, .035, s) * smooth(.50, .465, s); bl = tf(u, v, 3, 705, 4); navy, white = lin('1b2636'), lin('a19f90')
    w_ = white * (1 + bl * .30)[..., None]; w_ = w_ + (lin('7b7a66') - w_) * (smooth(.0, .5, tf(u, v, 2, 709, 4)) * .6)[..., None]; w_ = w_ + (navy - w_) * (np.clip(smooth(.14, 0, s) + smooth(.38, .5, s), 0, 1) * .12)[..., None]        # the dye has run a little
    n_ = navy * (1 + bl * .5)[..., None]; save('stripe_col', srgb(n_ + (w_ - n_) * m[..., None]), 90)


if __name__ == '__main__':
    pick = sys.argv[1:] or ['eyes', 'hair', 'cloth', 'oilskin', 'stripe']
    for p in pick: globals()[p]()
