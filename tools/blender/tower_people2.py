"""Turns the twenty studio shots into old prints with dark rings under the eyes that get worse along the row.
python tower_people.py sheet -> /tmp/dt-tower/portraits.png and portraits_shut.png (5 x 4 cells of 256)."""
import json, os
import numpy as np
from PIL import Image, ImageFilter
OUT = '/tmp/dt-tower/port/'; C = 256


def noise(r, n, size=C):
    return np.asarray(Image.fromarray((r.random((n, n)) * 255).astype('u1')).resize((size, size), Image.BICUBIC), 'f') / 255


def blob(x, y, a, b, t=0.):
    yy, xx = np.mgrid[0:C, 0:C].astype('f'); u, v = (xx - x) * np.cos(t) + (yy - y) * np.sin(t), -(xx - x) * np.sin(t) + (yy - y) * np.cos(t); return np.exp(-(u / a) ** 2 - (v / b) ** 2)


def cat(im, r):
    """The keeper of 1962 has a black cat on his shoulder, one ear torn."""
    from PIL import ImageDraw
    L = Image.new('L', (C * 4, C * 4)); d = ImageDraw.Draw(L); P = lambda *q: [(int(x * 4), int(y * 4)) for x, y in q]
    d.ellipse(P((196, 176), (246, 262)), fill=255); d.ellipse(P((196, 144), (232, 180)), fill=255); d.polygon(P((197, 160), (199, 136), (212, 149)), fill=255); d.polygon(P((216, 148), (224, 143), (226, 149), (229, 142), (231, 163)), fill=255); d.line(P((240, 240), (252, 224), (250, 206)), fill=255, width=26)
    m = np.asarray(L.resize((C, C), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.9)), 'f')[..., None] / 255; fur = .035 + .05 * noise(r, 90)[..., None] + .07 * blob(206, 156, 9, 14)[..., None]
    im = im * (1 - m) + fur * m
    for x in (206, 222): im += (blob(x, 161, 2.6, 1.9) - .9 * blob(x, 161, .8, 2.2))[..., None] * .42
    return im


def old(k, year, im, eyes, shut):
    r = np.random.default_rng(900 + k); w = (k / 18) ** 1.25
    if eyes:                                                                      # rings: a bruise under each eye and in the socket, worse every year
        for ex, ey in eyes:
            x, y = ex * C, (1 - ey) * C; side = np.sign(x - np.mean([e[0] for e in eyes]) * C) or 1
            ring = .9 * blob(x + side, y + 7.5, 10.5, 4.6, side * .12) + .55 * blob(x, y - 1, 12, 7) * (.35 + .65 * w) + .5 * blob(x - side * 7, y + 2, 5, 6); im = im * (1 - np.clip(ring * (.16 + .74 * w), 0, .88)[..., None] * np.array([.92, 1., .94]))
        if k == 18: mx, my = np.mean([e[0] for e in eyes]) * C, (1 - eyes[0][1]) * C + 36; im = im * (1 - .30 * (blob(mx, my + 4, 25, 17) * (.55 + .9 * noise(r, 128)))[..., None])      # unshaven
    if year == 1962: im = cat(im, r)
    g = im @ np.array([.35, .5, .15]); g = np.asarray(Image.fromarray((np.clip(g, 0, 1) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(max(0., 1.15 - (year - 1874) / 130))), 'f') / 255
    if year < 1960: t = np.clip(1.25 - (year - 1874) / 110, .25, 1); tone = np.array([1., .86, .66]) * t + np.array([.97, .96, .92]) * (1 - t); q = (g[..., None] * .86 + .05) * tone
    elif year < 1970: q = (g[..., None] * .95 + .02) * np.array([.96, .96, .93])
    else: q = im * .62 + g[..., None] * np.array([.42, .38, .34]) + (np.array([.06, .035, .03]) if year < 2000 else 0)
    yy, xx = np.mgrid[0:C, 0:C] / C - .5; q *= (1 - .75 * np.clip(np.hypot(xx, yy) * 1.35 - .32, 0, 1))[..., None]; q += (r.normal(0, .024, (C, C)) + .05 * (noise(r, 7) - .5))[..., None]
    dmp = np.clip((noise(r, 5) * .7 + noise(r, 19) * .3 - .62) * 5, 0, 1) * np.clip(np.hypot(xx, yy) * 3 - .7, 0, 1); q = q * (1 - .4 * dmp[..., None]) + dmp[..., None] * .4 * np.array([.34, .29, .21]); return np.clip(q, 0, 1)


def blank():
    """The twentieth frame: bare backing card with the pale shape where a photo was held."""
    r = np.random.default_rng(77); q = np.ones((C, C, 3)) * np.array([.30, .26, .20]) * (.78 + .3 * noise(r, 9) + .14 * noise(r, 60))[..., None]; q[26:-26, 30:-30] *= 1.13; yy, xx = np.mgrid[0:C, 0:C] / C - .5; return np.clip(q * (1 - .6 * np.clip(np.hypot(xx, yy) * 1.3 - .25, 0, 1))[..., None] + r.normal(0, .012, (C, C, 1)), 0, 1)


def sheet(who):
    for suf in ('', 's'):
        S = Image.new('RGB', (C * 5, C * 4))
        for k in range(20):
            if k == 19: f = OUT + '19b.png'; q = blank() if not suf or not os.path.exists(f) else old(19, 2022, np.asarray(Image.open(f).convert('RGB').resize((C, C), Image.LANCZOS), 'f') / 255 * .8, None, True)
            else: q = old(k, who[k][2], np.asarray(Image.open(f'{OUT}{k:02d}{suf}.png').convert('RGB').resize((C, C), Image.LANCZOS), 'f') / 255, json.load(open(f'{OUT}{k:02d}.json')), bool(suf))
            S.paste(Image.fromarray((q * 255).astype('u1')), (k % 5 * C, k // 5 * C))
        S.save('/tmp/dt-tower/portraits' + ('_shut' if suf else '') + '.png')
    print('sheets written')
