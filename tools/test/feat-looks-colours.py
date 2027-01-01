# Area "looks": colours without running the game. python3 tools/test/feat-looks-colours.py
# 1. What has the yellow of the oilskin coat: pictures, pictures inside models, colours written in code and style sheets.  2. Every colour picture: darkest and brightest part, linear, against 0.02 and 0.8.
import glob, io, json, re, struct, colorsys, numpy as np
from PIL import Image
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
def yellow(a):  # share of points with the coat's hue: 40 to 62 degrees, strong and not dark
    mx, mn = a.max(-1), a.min(-1); d = mx - mn + 1e-6; r, g, b = a[..., 0], a[..., 1], a[..., 2]; h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60; return float(((h > 40) & (h < 62) & (d / (mx + 1e-6) > .55) & (mx > .35)).mean())
res = {'yellow': [], 'range': []}; pics = []
for f in sorted(glob.glob('assets/tex/*.webp') + glob.glob('assets/images/*.webp')): pics.append((f[7:], Image.open(f)))
for f in sorted(glob.glob('assets/models/*.glb')):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); o = 28 + n
    for i in j.get('images', []):
        if 'bufferView' in i: v = j['bufferViews'][i['bufferView']]; s = o + v.get('byteOffset', 0); pics.append((f[14:] + ':' + str(i.get('name')), Image.open(io.BytesIO(b[s:s + v['byteLength']]))))
    for m in j.get('materials', []):
        c = m.get('pbrMetallicRoughness', {}).get('baseColorFactor'); 
        if c:
            a = np.array([[[x ** (1 / 2.2) for x in c[:3]]]]); 
            if yellow(a) > 0: res['yellow'].append([f[14:] + ' material ' + m.get('name', '?'), 1.0])
for name, im in pics:
    a = np.asarray(im.convert('RGB').resize((256, 256), Image.BOX), float) / 255; y = yellow(a)
    if re.search(r'_nrm|_orm|_msk|_lm_|splat|dirt\.', name): continue
    if y > .004: res['yellow'].append([name, round(y, 3)])
    if '_col' in name or ':' in name or 'atlas' in name: L = lin(a) @ [.2126, .7152, .0722]; res['range'].append([name, round(float(np.percentile(L, 2)), 4), round(float(L.mean()), 4), round(float(np.percentile(L, 99)), 3)])
code = []
for f in sorted(glob.glob('js/**/*.js', recursive=True) + glob.glob('css/*.css')):
    for m in re.finditer(r'#([0-9a-fA-F]{6})\b|0x([0-9a-fA-F]{6})\b', open(f).read()):
        h = m.group(1) or m.group(2); c = np.array([[[int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]]])
        if yellow(c) > 0: code.append(f + ' #' + h)
res['code'] = sorted(set(code)); res['out'] = [r for r in res['range'] if r[2] < .02 or r[3] > .8]; json.dump(res, open('out/proof/looks-colours.json', 'w'), indent=1)
print('yellow pictures and materials:', res['yellow']); print('yellow in code:', res['code']); print(len(res['range']), 'colour pictures, average or brightest outside 0.02 to 0.8:'); [print('  ', r) for r in res['out']]; print('dark parts under .02 (2 of 100 points):', len([r for r in res['range'] if r[1] < .02]))
