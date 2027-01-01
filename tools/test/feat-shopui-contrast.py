"""Real contrast of every word on a screen, from the picture itself. Called by feat-shopui-look.mjs: reads out/ui/<name>.json (text boxes and colours) beside out/ui/<name>.png.
python tools/test/feat-shopui-contrast.py <device pixel ratio> <name> ...      prints the lowest contrast of each screen and every word under 4.5 (under 3 for letters of 24 px and more)"""
import sys, json
import numpy as np
from PIL import Image
lin = lambda v: np.where(v <= .03928, v / 12.92, ((v + .055) / 1.055) ** 2.4)
lum = lambda a: lin(np.asarray(a, 'f') / 255) @ np.array([.2126, .7152, .0722]); k, worst = float(sys.argv[1]), 99; fails = 0
for n in sys.argv[2:]:
    im = np.asarray(Image.open(f'out/ui/{n}.png').convert('RGB')); low, bad = 99, []
    for t in json.load(open(f'out/ui/{n}.json')):
        x, y, w, h = [int(round(q * k)) for q in t['r']]; c = im[max(0, y):y + h, max(0, x):x + w]
        if c.shape[0] < 4 or c.shape[1] < 4: continue
        L = lum(c).ravel(); ink = float(lum(t['c'])); mid = float(np.median(L)); back = float(np.percentile(L, 72 if mid > ink else 28)); ink = ink * t['a'] + back * (1 - t['a']); q = (max(ink, back) + .05) / (min(ink, back) + .05); need = 3 if t['s'] >= 24 else 4.5
        if t.get('off'): continue
        low = min(low, q)
        if q < need: bad.append(f"{q:.1f} {t['t'][:26]}")
    fails += len(bad); print(f"{n:22s} lowest {low:4.1f}" + ('   ' + ' | '.join(bad[:7]) if bad else ''))
print('words that are too faint:', fails)
