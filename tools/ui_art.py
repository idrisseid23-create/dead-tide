"""Paper, cloth and the goods for the screens. Out: assets/images/{paper,notice,cloth,goods}.webp and js/ui/goods.js (where each item is on the sheet).
Run: python3 tools/ui_art.py <dir with the PNGs from tools/blender/shop_items.py> <cloth.png>"""
import sys, os, json, numpy as np; from PIL import Image, ImageFilter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = ROOT + '/assets/images/'; R = np.random.default_rng(62)
def noise(w, h, cell, oct=5, gain=.55):
    a = np.zeros((h, w)); g = 1; t = 0
    for _ in range(oct):
        n = R.random((max(2, int(h / cell) + 2), max(2, int(w / cell) + 2))) * 255; im = Image.fromarray(n.astype('uint8')).resize((w, h), Image.BICUBIC); a += np.asarray(im) / 255 * g; t += g; g *= gain; cell = max(1, cell / 2)
    return a / t
def mix(a, b, k): return a + (np.array(b, float) - a) * np.clip(k, 0, 1)[..., None]
sm = lambda a, b, v: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1))
def soft(a, r):
    for ax in (0, 1): p = np.concatenate([np.repeat(a.take([0], ax), r + 1, ax), a, np.repeat(a.take([-1], ax), r, ax)], ax).cumsum(ax); n = 2 * r + 1; a = (p.take(range(n, p.shape[ax]), ax) - p.take(range(0, p.shape[ax] - n), ax)) / n
    return a
def save(a, name, q=72): Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save(OUT + name + '.webp', quality=q, method=6)
def sheet(w, h, base, old, tide=.8, crease=(), foxing=90):
    y, x = np.mgrid[0:h, 0:w]; u, v = x / w, y / h; a = np.ones((h, w, 3)) * np.array(base, float); a = mix(a, old, .75 * noise(w, h, 260) ** 2 * 1.6 - .1); f = noise(w, h, 5, 3); a += ((f - .5) * 15)[..., None]
    fib = np.asarray(Image.fromarray((R.random((h, w)) * 255).astype('uint8')).filter(ImageFilter.BoxBlur(1)).resize((w, h))).astype(float); a += ((fib - 127) * .09)[..., None]
    e = np.minimum(np.minimum(u, 1 - u) * w / h, np.minimum(v, 1 - v)); a = mix(a, [116, 100, 74], .62 * (1 - sm(0, .11, e + (noise(w, h, 80) - .5) * .07)))      # handled edges
    # the sea has been up it: a wavy line with a hard brown lip, and the paper under it a little cleaner and cockled
    for lev, k in ((tide, 1), (tide + .07, .45)):
        line = lev + (noise(w, h, 210, 4) - .5) * .26 + .03 * np.sin(u * 9 + lev * 20); d = v - line; a = mix(a, [122, 97, 62], k * .5 * np.exp(-np.where(d > 0, d / .022, -d / .0035))); a = mix(a, [176, 172, 150], k * .28 * sm(.0, .09, d))
    for _ in range(foxing):
        cx, cy, r = R.random(), R.random(), R.random() ** 3 * .012 + .0015; d = np.hypot((u - cx) * w / h, v - cy) / r; a = mix(a, [124, 88, 50], .34 * np.exp(-d ** 2))
    for ax, p in crease: c = (u if ax == 'x' else v) - p + (noise(w, h, 300, 2) - .5) * .004; a += (np.where(c > 0, 1, -1) * 13 * np.exp(-np.abs(c) / .004) - 8 * np.exp(-np.abs(c) / .0012))[..., None]
    return a
save(sheet(1280, 960, [207, 199, 174], [184, 170, 136]), 'paper', 66); save(sheet(1000, 1200, [214, 209, 190], [190, 180, 152], .86, (('y', .335), ('y', .668), ('x', .5)), 50), 'notice', 66)
# the tablecloth: the simulated one (tools/blender/shop_cloth.py), quieter, with the creases from the drawer it lived in and a tide line
if len(sys.argv) > 2:
    im = Image.open(sys.argv[2]).convert('RGB'); w, h = im.size; y, x = np.mgrid[0:h, 0:w]; u, v = x / w, y / h; c = np.asarray(im).astype(float); c = (c * .62 + np.asarray(im.filter(ImageFilter.GaussianBlur(14))) * .38) * 1.06 + 14
    for k in (u - .5, v - .5, u - 1 / 6, u - 5 / 6): c += (np.where(k > 0, 1, -1) * 13 * np.exp(-np.abs(k) / .004))[..., None]
    d = v - (.8 + (noise(w, h, 260, 3) - .5) * .5); c = mix(c, [112, 96, 70], .42 * np.exp(-np.where(d > 0, d / .03, -d / .004))); save(c, 'cloth', 58)
if len(sys.argv) > 1:
    fs = sorted(f[:-4] for f in os.listdir(sys.argv[1]) if f.endswith('.png')); N = 7; C = 176; M = -(-len(fs) // N); at = {}; A = Image.new('RGBA', (N * C, M * C))
    for i, f in enumerate(fs): im = Image.open(f'{sys.argv[1]}/{f}.png').convert('RGBA').filter(ImageFilter.GaussianBlur(.5)).resize((C, C), Image.LANCZOS); A.alpha_composite(im, (i % N * C, i // N * C)); at[f] = [i % N, i // N]
    A.save(OUT + 'goods.webp', quality=80, method=6); open(ROOT + '/js/ui/goods.js', 'w').write(f"// Where each of Pell's goods is on assets/images/goods.webp, in cells of one. Written by tools/ui_art.py.\nexport const COLS = {N}, ROWS = {M}, AT = {json.dumps(at, separators=(',', ':'))};\n")
for f in sorted(os.listdir(OUT)): print(f, os.path.getsize(OUT + f))
