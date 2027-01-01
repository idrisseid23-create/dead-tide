"""One-off pictures for the lighthouse: the big outside paint map, the prop sheet (dials, map, poster, pages) and glass dirt.
Run: /opt/dt-tools/bpy/bin/python tower_tex2.py [macro] [atlas] [glass]"""
import os, sys
from PIL import ImageDraw, ImageFont, ImageFilter
from lib_mat import *
from tower_atlas import AT
from tower_kit import WIN, FLOOR, UP, WIN_Y, WIN_H, outer
F = '/usr/share/fonts/truetype/'; SERIF, SERIFB, ITAL, SANS, SANSB, MONO = F + 'crosextra/Caladea-Regular.ttf', F + 'crosextra/Caladea-Bold.ttf', F + 'freefont/FreeSerifItalic.ttf' if os.path.exists(F + 'freefont/FreeSerifItalic.ttf') else F + 'liberation/LiberationSerif-Italic.ttf', F + 'freefont/FreeSans.ttf' if os.path.exists(F + 'freefont/FreeSans.ttf') else F + 'liberation/LiberationSans-Regular.ttf', F + 'liberation/LiberationSans-Bold.ttf', F + 'freefont/FreeMono.ttf'
font = lambda p, s: ImageFont.truetype(p, s)


# ---------- outside paint ----------
def macro():
    """u = compass angle / 360, v = height from -0.6 to 21.05 m. rgb multiplies the tiling wall, alpha = paint gone, stone showing."""
    n = 2048; H0, H1 = -.6, 21.05; u, v = grid(n); y = (H1 - (H1 - H0) * v).astype(np.float32); m = lambda a: np.clip(a, 0, 1)
    low, mid, big, st = fbm(n, 4, 8, 301, .62), fbm(n, 16, 7, 302, .6), fbm(n, 3, 7, 303, .6), fbm(n, 24, 7, 304, .6, stretch=(4, 1))
    c = lay(flat(n, '#e6e2d6'), '#b9b5a4', sstep(.35, .8, low)); c = lay(c, '#8f9284', sstep(.55, .9, big) * .5)
    wob = (fbm(n, 30, 4, 305) - .5) * .05
    for y0, y1 in ((4.9, 8.5), (12.7, 16.3)):                                     # two bands, hand painted, worn thin
        b = sstep(y0 - .02, y0 + .02, y + wob) * (1 - sstep(y1 - .02, y1 + .02, y + wob)); thin = sstep(.5, .74, mid * .5 + low * .35 + st * .2); red = lay(flat(n, '#7b4032'), '#5f3a2f', sstep(.3, .8, low)); red = lay(red, '#a07a6a', sstep(.42, .8, st) * .6)
        c = lay(c, red, b * (1 - .78 * thin))
    gone = sstep(.64, .66, mid * .42 + low * .42 + .16 * sstep(3.5, -.3, y) + .05 * st); stain = np.zeros((n, n), np.float32); rust = np.zeros_like(stain); r = np.random.default_rng(306)
    def streak(a, top, L, w, amt, layer):                                         # one run of dirty water
        x0 = a / 360 * n; yy = (H1 - top) / (H1 - H0) * n; ln = L / (H1 - H0) * n; i0, i1 = int(max(0, yy)), int(min(n, yy + ln)); ww = w / 28. * n
        if i1 <= i0: return
        t = (np.arange(i0, i1) - yy) / ln; wander = np.interp(t, np.linspace(0, 1, 7), np.cumsum(r.normal(0, .9, 7))); k = int(ww * 3 + 12); xs = np.arange(-k, k + 1); g = np.exp(-((xs[None] - (wander[:, None] - wander[0])) / (ww * (1 - .5 * t[:, None]))) ** 2) * (amt * (1 - t) ** .8 * np.minimum(1, t * (40 if w < .15 else 5)))[:, None]
        cols = (int(x0) + xs) % n; layer[i0:i1, cols] = np.maximum(layer[i0:i1, cols], g)
    for id in UP[:6]:
        for a in WIN[id]:
            s = FLOOR[id] + WIN_Y - .06; d = 1 / (outer(s) * np.pi / 180); streak(a, s, 3.4, .3, .42, stain); streak(a + .1 / d * 0 + 2, s - .2, 2.2, .2, .3, stain)
            for _ in range(26): streak(a + r.uniform(-.56, .56) * d, s - r.uniform(0, .05), r.uniform(.6, 5.5), r.uniform(.015, .07), r.uniform(.35, .95), stain)
            for o in (-.5, -.42, .42, .5, r.uniform(-.3, .3)): streak(a + o * d, s, r.uniform(.5, 2.6), r.uniform(.02, .045), r.uniform(.5, .9), rust)
    for k in range(190): streak(r.uniform(0, 360), H1 - .4, r.uniform(.4, 7) * r.random(), r.uniform(.02, .1), r.uniform(.2, .7), stain)
    for k in range(24): streak(k * 15 + 7.5, H1 - .4, r.uniform(1, 5), r.uniform(.03, .06), r.uniform(.3, .8), rust)
    for yy in (7.1, 14.3):
        for k in range(60): streak(r.uniform(0, 360), yy, r.uniform(.3, 2.4), r.uniform(.02, .07), r.uniform(.15, .55), stain)
    for o in (-1.1, -.8, .8, 1.1): streak(180 + o * 12.7, 3.0, 2.8, .05, .6, rust)
    stain *= .55 + .6 * mid; rust *= .5 + .7 * mid
    c = lay(c, '#4b4a3e', m(stain) * .8); c = lay(c, '#6b3d26', m(rust) * .75)
    c = lay(c, '#3f4a38', sstep(3.2, .0, y + (low - .5) * 3) * .75); c = lay(c, '#2a2c26', sstep(.9, -.5, y + (mid - .5) * 1.2) * .7); c = lay(c, '#cfcdc2', sstep(.58, .8, fbm(n, 9, 7, 307, .62)) * sstep(6, 1.5, y) * .35)    # algae, splash, salt
    a = np.clip(1 - gone * .97, 0, 1); im = np.dstack([np.clip(c, 0, 1), a]); p = TEX + '/tower_macro.webp'; Image.fromarray((im * 255).astype(np.uint8), 'RGBA').save(p, quality=80, method=5, exact=True); print('macro', os.path.getsize(p) // 1024, 'KB')


# ---------- prop sheet ----------
def text(d, xy, s, f, fill, anchor='mm', r=None, jit=0):
    """Plain or slightly hand-written text."""
    if not r: return d.text(xy, s, font=f, fill=fill, anchor=anchor)
    x, y = xy
    for ch in s: d.text((x, y + r.normal(0, jit)), ch, font=f, fill=fill, anchor='ls'); x += d.textlength(ch, font=f) * r.uniform(.94, 1.03)
def paper(w, h, seed, tone='#b9ad93', dark='#6d5e45', n=1024):
    c = lay(flat(n, tone), dark, sstep(.45, .85, fbm(n, 3, 8, seed, .66)) * .6); c = shade(c, .9 + .15 * fbm(n, 60, 4, seed + 1)); c = lay(c, '#4a3c2a', specks(n, 60, seed + 2, .2, .12) * .6); u, v = grid(n); e = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)); c = lay(c, '#4b3d2b', (1 - sstep(0, .09, e + (fbm(n, 12, 6, seed + 3) - .5) * .06)) * .6)
    return Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)
def age(im, seed, amt=.5, n=1024):
    """Dirt, fading and fine noise over a drawn picture."""
    w, h = im.size; g = lambda a: np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((w, h), Image.BILINEAR)) / 255.
    a = np.asarray(im.convert('RGB')) / 255.; d = g(sstep(.45, .8, fbm(n, 3, 8, seed, .68))); f = g(fbm(n, 90, 3, seed + 1)); a = a * (1 - amt * .45 * d[..., None]) * (.93 + .12 * f[..., None]); s = g(cracks(n, 5, seed + 2, .012, 16, .35)); a = a * (1 - .25 * amt * s[..., None]); return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))


def atlas():
    S = Image.new('RGBA', (2048, 2048), (20, 18, 16, 255)); r = np.random.default_rng(5)
    def place(n, im): x, y, w, h = AT[n]; S.paste(im.resize((w, h), Image.LANCZOS) if im.size != (w, h) else im, (x, y))
    pf = '/tmp/dt-tower/portraits.png'
    if os.path.exists(pf): place('portraits', Image.open(pf).convert('RGB'))
    # clock: enamel face, Roman numerals. Hands are real objects
    k = 768; im = Image.new('RGB', (k, k), '#b8b2a0'); d = ImageDraw.Draw(im); c = k / 2; d.ellipse([14, 14, k - 14, k - 14], fill='#c9c4b2', outline='#2a2722', width=6)
    for i in range(60): a = i * np.pi / 30; r0 = .44 if i % 5 else .415; d.line([c + np.sin(a) * k * r0, c - np.cos(a) * k * r0, c + np.sin(a) * k * .46, c - np.cos(a) * k * .46], fill='#26231f', width=3 if i % 5 else 8)
    for i, s in enumerate('XII I II III IIII V VI VII VIII IX X XI'.split()):
        a = i * np.pi / 6; t = Image.new('RGBA', (160, 90), (0, 0, 0, 0)); ImageDraw.Draw(t).text((80, 45), s, font=font(SERIFB, 64), fill='#1e1b18', anchor='mm'); t = t.rotate(-i * 30 + (180 if 3 < i < 9 else 0), expand=True, resample=Image.BICUBIC); im.paste(t, (int(c + np.sin(a) * k * .33 - t.width / 2), int(c - np.cos(a) * k * .33 - t.height / 2)), t)
    d.text((c, c + 95), 'LIGHTS BOARD', font=font(SERIF, 30), fill='#3a352d', anchor='mm'); place('clock', age(im, 401, .8))
    # lamp dial: 0 to 100, red under 30, pale safe arc from 60
    im = Image.new('RGB', (k, k), '#b5b1a2'); d = ImageDraw.Draw(im); d.ellipse([10, 10, k - 10, k - 10], fill='#c4c0b0'); A = lambda p: -135 + 270 * p / 100
    d.arc([120, 120, k - 120, k - 120], A(0) - 90, A(30) - 90, fill='#7d2b22', width=34); d.arc([120, 120, k - 120, k - 120], A(30) - 90, A(60) - 90, fill='#6e675a', width=22); d.arc([120, 120, k - 120, k - 120], A(60) - 90, A(100) - 90, fill='#3b5750', width=34)
    for p in range(0, 101, 2):
        a = np.radians(A(p)); q = p % 10 == 0; d.line([c + np.sin(a) * k * (.37 if q else .4), c - np.cos(a) * k * (.37 if q else .4), c + np.sin(a) * k * .44, c - np.cos(a) * k * .44], fill='#201d19', width=7 if q else 3)
        if p % 20 == 0: d.text((c + np.sin(a) * k * .29, c - np.cos(a) * k * .29), str(p), font=font(SANSB, 50), fill='#201d19', anchor='mm')
    d.text((c, c + 120), 'LIGHT', font=font(SANSB, 44), fill='#201d19', anchor='mm'); d.text((c, c + 165), 'PER CENT', font=font(SANS, 26), fill='#201d19', anchor='mm'); place('gauge', age(im, 404, .7))
    # radio scale, amber on black, lit from behind by code
    im = Image.new('RGB', (1536, 384), '#140d06'); d = ImageDraw.Draw(im); am = '#E0A03A'
    for row, (a, b, nm) in enumerate(((1.5, 4.0, 'MARINE'), (4, 9, 'SHIP SHORE'), (9, 18, 'DISTANT'))):
        y = 90 + row * 100; d.line([60, y, 1476, y], fill=am, width=3); d.text((70, y - 52), nm, font=font(SANSB, 24), fill='#a8702a', anchor='lm')
        for i in range(101): x = 60 + 14.16 * i; h = 30 if i % 10 == 0 else 16 if i % 5 == 0 else 9; d.line([x, y, x, y - h], fill=am, width=4 if i % 10 == 0 else 2)
        for i in range(1, 10): d.text((60 + 141.6 * i, y + 26), f'{a + (b - a) * i / 10:.1f}'.rstrip('0').rstrip('.'), font=font(SANS, 30), fill=am, anchor='mm')
    place('radio', age(im, 407, .5))
    # poster: how ships' lights look when they come at you
    im = paper(768, 1024, 410, '#a9a28c', '#5f5846'); d = ImageDraw.Draw(im); d.rectangle([26, 26, 742, 998], outline='#2b2b26', width=6); d.text((384, 92), 'KNOW THEIR LIGHTS', font=font(SERIFB, 62), fill='#23231f', anchor='mm'); d.line([80, 138, 688, 138], fill='#23231f', width=4)
    def hull(cx, cy, s, L, R): d.polygon([(cx - 120 * s, cy), (cx + 120 * s, cy), (cx + 70 * s, cy + 120 * s), (cx, cy + 150 * s), (cx - 70 * s, cy + 120 * s)], fill='#2c2e2c'); d.rectangle([cx - 60 * s, cy - 80 * s, cx + 60 * s, cy], fill='#343633'); d.rectangle([cx - 7, cy - 170 * s, cx + 7, cy - 80 * s], fill='#2c2e2c'); d.ellipse([cx - 112 * s - 20, cy - 34, cx - 112 * s + 20, cy + 6], fill=L); d.ellipse([cx + 112 * s - 20, cy - 34, cx + 112 * s + 20, cy + 6], fill=R)
    hull(384, 330, 1.1, '#2FA36B', '#D1342B'); d.text((384, 545), 'COMING AT YOU', font=font(SANSB, 38), fill='#23231f', anchor='mm'); d.text((384, 592), 'green on your left, red on your right', font=font(ITAL, 36), fill='#23231f', anchor='mm'); hull(384, 750, .62, '#D1342B', '#2FA36B'); d.text((384, 880), 'GOING AWAY', font=font(SANSB, 34), fill='#23231f', anchor='mm'); d.text((384, 940), 'Coming with red on your left: it is not a ship.', font=font(ITAL, 31), fill='#4b1d17', anchor='mm'); place('poster', age(im, 413, .8))
    # fuse labels
    im = Image.new('RGB', (768, 512), '#3a3d3a'); d = ImageDraw.Draw(im)
    for i, s in enumerate('LAMP 1|LAMP 2|LAMP 3|HORN|RADIO|STAIRS|KITCHEN|HIM|MAST|PUMP|SHED|SPARE'.split('|')): x, y = 30 + (i % 4) * 184, 40 + (i // 4) * 160; d.rectangle([x, y, x + 160, y + 62], fill='#a8a08a', outline='#1d1c19', width=3); text(d, (x + 80, y + 31), s, font(ITAL if s == 'HIM' else SANSB, 40 if s == 'HIM' else 27), '#211e1a')
    place('fuses', age(im, 416, .7))
    im = paper(768, 512, 419); d = ImageDraw.Draw(im); d.text((384, 60), 'THE DOOR', font=font(SERIFB, 54), fill='#2a2620', anchor='mm')
    for i, s in enumerate(('Bar it before midnight.', 'Look through the slot. Ask the name.', 'Nobody has walked here. Nobody can.', 'If he is wet he has come from the sea.', 'If he knows your name, leave it barred.')): text(d, (60, 148 + i * 66), s, font(ITAL, 42), '#2b2a33', r=r, jit=1.3)
    place('rules', age(im, 422, .7)); chart(place, r); pages(place, r); small(S, place, r)
    p = TEX + '/tower_atlas.webp'; S.save(p, quality=88, method=5, exact=True); print('atlas', os.path.getsize(p) // 1024, 'KB')
    if os.path.exists(pf.replace('.png', '_shut.png')):                              # the same sheet, half size, every eye shut: swapped onto the frames for one scare
        place('portraits', Image.open(pf.replace('.png', '_shut.png')).convert('RGB')); q = TEX + '/tower_atlas_shut.webp'; S.resize((1024, 1024), Image.LANCZOS).save(q, quality=86, method=5); print('shut', os.path.getsize(q) // 1024, 'KB')


def chart(place, r):
    """Wall map: Black Rock, the Teeth, sea lanes, soundings, damp."""
    W_, H_ = 2048, 1536; im = paper(W_, H_, 430, '#a8a48d', '#63604a'); d = ImageDraw.Draw(im); ink = '#2b3532'; cx, cy = 900, 800
    for i in range(0, W_, 128): d.line([i, 40, i, H_ - 40], fill='#8b8a76', width=2)
    for j in range(0, H_, 128): d.line([40, j, W_ - 40, j], fill='#8b8a76', width=2)
    d.rectangle([40, 40, W_ - 40, H_ - 40], outline=ink, width=6); d.rectangle([56, 56, W_ - 56, H_ - 56], outline=ink, width=2); R = [45.5, 45.5, 49, 44, 39, 38.5, 42, 46, 49, 50, 49, 44.5, 42.5, 43, 46, 46.5]
    def coast(k, dx=0): return [(cx + dx + np.cos(t) * k * np.interp(t / TAU_ * 16 % 16, range(17), R + R[:1]) * (1 + .05 * np.sin(t * 9 + k)), cy + np.sin(t) * k * np.interp(t / TAU_ * 16 % 16, range(17), R + R[:1]) * (1 + .05 * np.cos(t * 7 + k))) for t in np.linspace(0, TAU_, 160)]
    TAU_ = np.pi * 2
    for k in (11, 8.4, 6.6): d.line(coast(k), fill='#5d6f6b', width=2)
    d.polygon(coast(5), fill='#8c8466', outline=ink); d.line(coast(5), fill=ink, width=5); d.ellipse([cx - 12, cy - 12, cx + 12, cy + 12], fill='#6e2620'); d.text((cx, cy - 46), 'BLACK ROCK', font=font(SERIFB, 42), fill=ink, anchor='mm'); d.text((cx, cy + 44), 'Lt. Fl. 29 m', font=font(ITAL, 30), fill=ink, anchor='mm')
    for i in range(14): a = i * .45; x, y = cx + 520 + 90 * np.cos(a * 2.3) + i * 8, cy + 470 + 60 * np.sin(a * 3.1) + i * 4; d.polygon([(x - 14, y + 12), (x, y - 16), (x + 13, y + 12)], outline=ink, fill='#77745c')
    d.text((cx + 600, cy + 580), 'THE TEETH', font=font(SERIFB, 40), fill=ink, anchor='mm'); d.text((cx + 600, cy + 622), 'wk. Marigold 1962', font=font(ITAL, 30), fill='#5a221c', anchor='mm')
    for _ in range(170): x, y = r.uniform(80, W_ - 80), r.uniform(80, H_ - 80); q = np.hypot(x - cx, y - cy); (q > 330) and d.text((x, y), str(int(q / 24 + r.integers(0, 9))), font=font(SANS, 22), fill='#56605c', anchor='mm')
    d.line([(W_ - 60, 380), (1500, 620), (1260, 1190), (820, H_ - 60)], fill='#6e4a3f', width=5); d.text((1640, 470), 'northern lane', font=font(ITAL, 34), fill='#6e4a3f', anchor='mm'); d.text((cx, 130), 'no bottom', font=font(ITAL, 40), fill=ink, anchor='mm'); d.ellipse([cx - 210, 76, cx + 210, 186], outline='#6e2620', width=5)
    for a in range(0, 360, 15): t = np.radians(a); q = 120 if a % 45 else 170; d.line([(260, 1260), (260 + np.sin(t) * q, 1260 - np.cos(t) * q)], fill=ink, width=2 if a % 45 else 5)
    d.text((260, 1066), 'N', font=font(SERIFB, 48), fill=ink, anchor='mm'); place('map', age(im, 433, .9))


def pages(place, r):
    im = paper(1280, 896, 440, '#b3a98f', '#6a5d45'); d = ImageDraw.Draw(im)
    for i in range(26): d.line([40, 90 + i * 30, 1240, 90 + i * 30], fill='#8b8f8a', width=2)
    for x in (140, 760): d.line([x, 50, x, 860], fill='#8a4a40', width=2)
    L = 'Wind SW 4. Glass clean.|Lamp lit 18:40. Steady.|Ship, two lights, passed.|Oil 125. Three cans.|Quiet. Too quiet, Maud|would say, and laugh.|Counted the steps. 120.|Counted again. 121.|Three knocks at half three.|Did not answer.|Glass wiped twice.|There is a hand on the|outside. Forty feet up.|Did not sleep.'.split('|')
    for i, s in enumerate(L): text(d, (160, 118 + i * 52), s, font(ITAL, 44), '#26283a', r=r, jit=1.6)
    for i, s in enumerate('Bulb 2 gone. Changed.|He was at the door again.|He asked about the light.|He said please.|Ned says never open.|Ned is dead twenty years.|Keep it lit.|Keep it lit.|Keep it lit.'.split('|')): text(d, (784, 118 + i * 60), s, font(ITAL, 44), '#26283a', r=r, jit=2.4)
    sh = np.exp(-((np.arange(1280) - 640) / 50.) ** 2) * .55; a = np.asarray(im) * (1 - sh[None, :, None]); place('log', age(Image.fromarray(a.astype(np.uint8)), 443, .6))
    im = paper(768, 896, 446, '#aba086', '#5e523c'); d = ImageDraw.Draw(im); d.text((384, 56), 'THE FORTY-ONE', font=font(SERIFB, 46), fill='#231f1a', anchor='mm')
    for i in range(21): d.line([50, 120 + i * 36, 360, 120 + i * 36], fill='#6f6a5b', width=2); d.line([408, 120 + i * 36, 718, 120 + i * 36], fill='#6f6a5b', width=2)
    for i, s in enumerate(('1  Edm. Crowe, master', '2  A. Crowe', '8  Amos Lyle', '13')): text(d, (56, 114 + (i * 36 if i < 2 else 252 if i == 2 else 432)), s, font(ITAL, 31), '#24263a', r=r, jit=1)
    sh = np.exp(-((np.arange(768) - 384) / 26.) ** 2) * .5; a = np.asarray(im) * (1 - sh[None, :, None]); place('book', age(Image.fromarray(a.astype(np.uint8)), 449, .6))


def small(S, place, r):
    # tally marks scratched into brick: alpha picture
    x0, y0, w, h = AT['tally']; m = Image.new('L', (w * 2, h * 2), 0); d = ImageDraw.Draw(m)
    for row in range(9):
        x = 14
        while x < w * 2 - 60:
            y = 12 + row * 56 + r.normal(0, 2); s = r.uniform(34, 42)
            for k in range(4): xx = x + k * 8.5 + r.normal(0, .8); d.line([xx, y + r.normal(0, 2), xx + r.normal(0, 2), y + s], fill=int(r.uniform(150, 240)), width=3)
            d.line([x - 6, y + s * .8, x + 33, y + s * .2], fill=int(r.uniform(150, 240)), width=3); x += r.uniform(46, 52)
    a = np.asarray(m.resize((w, h), Image.LANCZOS)) / 255. * (.5 + .7 * np.asarray(Image.fromarray((fbm(1024, 6, 7, 460) * 255).astype(np.uint8)).resize((w, h))) / 255.); S.paste(Image.fromarray((np.dstack([np.full((h, w), .5), np.full((h, w), .48), np.full((h, w), .44), np.clip(a, 0, 1)]) * 255).astype(np.uint8), 'RGBA'), (x0, y0))
    # engraved knob plate for the radio
    im = Image.new('RGB', (1024, 512), '#22251f'); d = ImageDraw.Draw(im)
    for i, s in enumerate(('GAIN', 'TUNE', 'BAND', 'SQUELCH')):
        cx = 128 + i * 256; d.text((cx, 40), s, font=font(SANSB, 34), fill='#a9a692', anchor='mm')
        for t in range(-135, 136, 27): q = np.radians(t); d.line([cx + np.sin(q) * 92, 190 - np.cos(q) * 92, cx + np.sin(q) * 108, 190 - np.cos(q) * 108], fill='#a9a692', width=4)
    d.text((512, 400), 'COASTAL TRANSCEIVER  TYPE 9', font=font(SANSB, 46), fill='#a9a692', anchor='mm'); d.text((512, 456), 'LIGHTS BOARD PROPERTY', font=font(SANS, 30), fill='#8b887a', anchor='mm'); place('knobs', age(im, 463, .6))
    im = Image.new('RGB', (1024, 512), '#5e5a4e'); d = ImageDraw.Draw(im)                # four paper labels for tins and jars
    for i, (c, t, b) in enumerate((('#7d3528', 'RED LEAD', 'for ironwork'), ('#3d5a5a', 'SOUP', 'mutton'), ('#b3aa92', 'LAMP OIL', 'keep from flame'), ('#a89f86', 'NAILS', '2 in.'))): d.rectangle([i * 256, 0, i * 256 + 255, 511], fill=c); d.rectangle([i * 256 + 14, 90, i * 256 + 242, 420], outline='#1f1c18' if i > 1 else '#c3bca6', width=5); q = '#1f1c18' if i > 1 else '#c9c2ac'; d.text((i * 256 + 128, 210), t, font=font(SERIFB, 42), fill=q, anchor='mm'); d.text((i * 256 + 128, 300), b, font=font(ITAL, 34), fill=q, anchor='mm')
    place('labels', age(im, 466, .9))
    im = paper(512, 512, 469); d = ImageDraw.Draw(im); d.text((256, 50), 'MV MARIGOLD 1962', font=font(SANSB, 30), fill='#2a2620', anchor='mm')
    for i in range(14): d.line([40, 104 + i * 28, 40 + r.uniform(200, 400), 104 + i * 28], fill='#4a463c', width=6)
    place('list', age(im, 472, .7)); im = Image.new('RGB', (512, 512), '#6b5535'); d = ImageDraw.Draw(im); d.ellipse([30, 30, 482, 482], outline='#33281a', width=8)
    for i, s in enumerate(('LIGHTS BOARD', '1911', 'KEEP IT LIT')): d.text((256, 180 + i * 76), s, font=font(SERIFB, 52), fill='#2c2216', anchor='mm')
    place('plate', age(im, 475, .8))
    x0, y0, w, h = AT['scratch']; m = Image.new('L', (w * 2, h * 2), 0); d = ImageDraw.Draw(m)
    for i, s in enumerate(('ONE OF US HAS', 'TO BE AWAKE')): text(d, (30, 104 + i * 104), s, font(SANS, 98), 235, r=r, jit=5)
    S.paste(Image.fromarray(np.dstack([np.full((h, w), .55), np.full((h, w), .5), np.full((h, w), .42), np.asarray(m.resize((w, h), Image.LANCZOS)) / 255.]).__mul__(255).astype(np.uint8), 'RGBA'), (x0, y0))
    # a grease handprint, long fingers, pads darker than the gaps
    k = 512; m = np.zeros((k, k), np.float32); yy, xx = np.mgrid[0:k, 0:k] / k
    def pad(x, y, a, b, t=0, v=1.): c, s = np.cos(t), np.sin(t); q = ((xx - x) * c + (yy - y) * s) / a, (-(xx - x) * s + (yy - y) * c) / b; np.maximum(m, v * (1 - sstep(.75, 1.05, np.hypot(*q))), out=m)
    pad(.5, .74, .15, .16); pad(.38, .8, .075, .13, -.5); pad(.5, .62, .16, .06, 0, .9); pad(.62, .8, .07, .12, .2, .9)
    for x, y, t, L in ((.33, .5, -.16, 1.), (.45, .46, -.04, 1.12), (.57, .47, .06, 1.08), (.68, .53, .2, .92)):
        for q, (o, a, b) in enumerate(((0, .034, .055), (.125, .033, .052), (.25, .036, .055))): pad(x + np.sin(t) * o * L, y - np.cos(t) * o * L, a, b * L, t, .8 + .2 * (q == 2))
    for o, a, b in ((0, .04, .06), (.11, .042, .065)): pad(.24 - o * .55, .7 - o * .9, a, b, -.6)
    rid = .72 + .28 * np.sin((np.hypot(xx - .5, yy - .9) * 190 + 5 * fbm(512, 5, 4, 480))); m = blur(m, 1.5) * rid * (.35 + .8 * fbm(512, 7, 6, 481)); drag = blur(m, (14, 1)) * .25; x0, y0, w, h = AT['hand']; A = np.asarray(Image.fromarray((np.clip(m + drag, 0, 1) * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)) / 255.
    S.paste(Image.fromarray((np.dstack([np.full((h, w), .72), np.full((h, w), .74), np.full((h, w), .7), A]) * 255).astype(np.uint8), 'RGBA'), (x0, y0)); im = paper(768, 256, 484); d = ImageDraw.Draw(im); text(d, (250, 160), "don't", font(ITAL, 120), '#2b2a33', r=r, jit=3); place('note', age(im, 487, .6))


def glass():
    """Dirt on glass: r = salt haze and spots, g = streaks that run down, b = smears from a rag, a unused."""
    n = 1024; low, mid = fbm(n, 4, 8, 501, .62), fbm(n, 22, 6, 502, .6); sp = np.maximum(specks(n, 40, 503, .34, .6), specks(n, 110, 504, .3, .5) * .8); ring = np.clip(sp - blur(sp, 2.5) * .8, 0, 1) * 1.6; u, v = grid(n)
    corner = 1 - np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v) * 2) * 3.2; R_ = np.clip(.22 * low + .5 * ring + .35 * sstep(.4, .8, mid) + .45 * np.clip(corner, 0, 1) ** 2, 0, 1); G = np.clip(sstep(.52, .8, fbm(n, 14, 7, 505, .6, stretch=(6, 1))) * (.4 + .8 * low), 0, 1)
    t = warp(fbm(n, 4, 6, 506, .6, stretch=(1, 20)), np.zeros((n, n), np.float32), np.sin(u * np.pi * 2) * 70); save('glass_dirt', np.dstack([R_, G, sstep(.45, .8, t)]), 82); print('glass')


if __name__ == '__main__':
    w = sys.argv[1:] or ['macro', 'atlas', 'glass']
    for k in w: globals()[k]()
