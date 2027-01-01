# Ground textures, all made from noise (numpy + PIL, no Blender needed, no photos).
# Run: /opt/dt-tools/bpy/bin/python tools/blender/tex_ground.py [rock sand grass shell mud]
# Writes assets/tex/<name>_{col,nrm,orm}.webp, tileable, 1024 px. Real sizes: rock 3 m, sand .7 m, grass 2 m, shell 1.5 m, mud 2 m.
import sys, os, numpy as np
from PIL import Image, ImageDraw
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/tex'); N = 1024
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32) / N
sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))

def pnoise(f, seed, u=xx, v=yy):                       # tileable gradient noise, about -1..1
    f = int(f); g = np.random.default_rng(seed); a = g.random((f, f)) * 2 * np.pi; gx, gy = np.cos(a), np.sin(a)
    x, y = u * f, v * f; xi, yi = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = x - xi, y - yi
    s = lambda t: t * t * t * (t * (t * 6 - 15) + 10)
    d = lambda i, j: gx[(yi + j) % f, (xi + i) % f] * (fx - i) + gy[(yi + j) % f, (xi + i) % f] * (fy - j)
    a, b = s(fx), s(fy); return ((d(0, 0) * (1 - a) + d(1, 0) * a) * (1 - b) + (d(0, 1) * (1 - a) + d(1, 1) * a) * b) * 1.5
def fbm(f, o, seed, gain=.5, ridge=False, u=xx, v=yy):
    s = 0; w = 1; t = 0
    for i in range(o):
        n = pnoise(f * 2 ** i, seed + i * 17, u, v); s = s + w * ((1 - 2 * np.abs(n)) if ridge else n); t += w; w *= gain
    return s / t
def worley(f, seed, u=xx, v=yy, jit=.95):              # F1, F2, cell id, vector to the cell point (in cells)
    f = int(f); g = np.random.default_rng(seed); px, py = .5 + (g.random((f, f)) - .5) * jit, .5 + (g.random((f, f)) - .5) * jit
    x, y = u * f, v * f; xi, yi = np.floor(x).astype(int), np.floor(y).astype(int); F1 = np.full(x.shape, 9., np.float32); F2 = F1.copy(); ID = np.zeros(x.shape, int); DX = F1 * 0; DY = F1 * 0
    for j in (-1, 0, 1):
        for i in (-1, 0, 1):
            cx, cy = (xi + i) % f, (yi + j) % f; dx, dy = xi + i + px[cy, cx] - x, yi + j + py[cy, cx] - y; d = np.sqrt(dx * dx + dy * dy); m = d < F1
            F2 = np.where(m, F1, np.minimum(F2, d)); F1 = np.where(m, d, F1); ID = np.where(m, cy * f + cx, ID); DX = np.where(m, dx, DX); DY = np.where(m, dy, DY)
    return F1, F2, ID, DX, DY
def blur(h, s):
    k = np.fft.fftfreq(N)[:, None] ** 2 + np.fft.fftfreq(N)[None, :] ** 2
    if h.ndim == 3: return np.stack([blur(h[..., i], s) for i in range(h.shape[2])], -1)
    return np.fft.ifft2(np.fft.fft2(h) * np.exp(-2 * np.pi ** 2 * s * s * k)).real.astype(np.float32)
def facets(f, seed, u, v, tilt=1.):                     # every cell is a flat tilted face: broken stone
    F1, F2, ID, DX, DY = worley(f, seed, u, v); g = np.random.default_rng(seed + 5); a = g.random(f * f) * 6.283; k = g.random(f * f) * tilt
    return (g.random(f * f) - .5)[ID] + (np.cos(a) * k)[ID] * DX + (np.sin(a) * k)[ID] * DY, F2 - F1, ID
lin = lambda r, g, b: np.array([r, g, b], np.float32) / 255
mix = lambda a, b, t: a * (1 - t[..., None]) + b * t[..., None]
def save(name, col, h, size_m, rough, depth, ao_k=1., nq=82, cq=82):   # h in metres
    px = size_m / N; dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px) * depth; dv = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) / (2 * px) * depth
    l = np.sqrt(dx * dx + dv * dv + 1); nrm = np.stack([-dx / l, -dv / l, 1 / l], -1) * .5 + .5
    ao = np.ones_like(h); sd = h.std() + 1e-9
    for s in (3, 10, 32): ao *= 1 - np.clip((blur(h, s) - h) / sd * .22 * ao_k, 0, .55)
    orm = np.stack([ao, np.clip(rough, .03, 1), np.zeros_like(h)], -1)
    for k, im, q in (('col', col, cq), ('nrm', nrm, nq), ('orm', orm, 76)):
        p = os.path.join(OUT, f'{name}_{k}.webp'); Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).save(p, quality=q, method=6); print(p, os.path.getsize(p) // 1024, 'KB', 'mean', (np.clip(im, 0, 1).mean((0, 1)) * 255).round())

def rock():                                             # dark sea-cliff slate and gneiss: split layers, broken steps, few joints
    g = np.random.default_rng(3); wx, wy = xx + fbm(3, 5, 1) * .07, yy + fbm(3, 5, 2) * .07; U, V = wx + wy, 3 * wy - 2 * wx      # whole numbers keep it tileable; V runs across the layers
    low = fbm(2, 5, 3, .55); q = V * 3 + low * 3.2 + fbm(9, 4, 4, .6) * .55; fr = q - np.floor(q); lay = np.floor(q).astype(int) % 9; step = np.floor(q) + sm(.80, 1., fr) - V * 3      # ledges: flat treads, quick drops
    q2 = V * 11 + low * 5 + fbm(14, 4, 5, .65) * 1.1; f2_ = q2 - np.floor(q2); step2 = sm(.62, 1., f2_) - f2_
    b, eb, ib = facets(5, 11, U * 2, V, 1.1); c, ec, _ = facets(13, 12, U * 2 + fbm(20, 2, 6) * .02, V, .9)
    brk = sm(-.2, .3, fbm(3, 4, 30)); fine = fbm(24, 6, 20, .66); grit = fbm(128, 3, 21, .7); rid = fbm(5, 6, 22, .58, True)
    jm = sm(.08, .38, fbm(5, 3, 31)); joint = (1 - sm(.0, .026 + .02 * jm, eb)) * jm * .8; pits = sm(.5, .15, worley(52, 40, wx, wy)[0]) * sm(.1, .45, fbm(5, 3, 41))
    h = step * .014 + low * .030 + step2 * .0042 * (.3 + .7 * brk) + b * .010 * brk + c * .0042 * brk + rid * .0065 + fine * .0060 + grit * .0012 - joint * .012 - pits * .003
    cav = np.clip((blur(h, 7) - h) / (h - blur(h, 7)).std(), -2, 2) * .5; edge = np.clip(-cav, 0, 1)
    base = mix(lin(74, 78, 77), lin(102, 99, 93), sm(-.4, .5, fbm(3, 5, 50) + np.sin(q2 * 3.14) * .12)); base = base * (1 + (g.random(9)[lay] - .5)[..., None] * .26 + (g.random(25)[ib] - .5)[..., None] * .12 * brk[..., None])
    base = mix(base, lin(66, 55, 47), sm(.05, .6, fbm(4, 6, 51) + cav * .2) * .55)          # iron-brown stain
    base = mix(base, lin(48, 59, 55), sm(.05, .6, fbm(5, 6, 52)) * .5)                      # green-black film
    sp = pnoise(256, 60) + pnoise(400, 61) * .7; base = base * (1 + sp[..., None] * .22 + fine[..., None] * .30)
    vein = (1 - sm(.0, .012, np.abs(low + fbm(6, 4, 62) * .25 - .1))) * sm(.05, .3, fbm(3, 3, 63)); base = mix(base, lin(140, 139, 134), vein * .4)
    lw = fbm(18, 4, 70) * .022; lf1, _, lid, _, _ = worley(17, 71, xx + lw, yy + fbm(18, 4, 73) * .022); r = g.random(289)[lid] * .28 + .12; lich = sm(r, r - .10, lf1 + fine * .25) * (g.random(289)[lid] > .76) * sm(-.15, .25, fbm(3, 3, 72)); base = mix(base, lin(118, 122, 115) * (1 + grit * .6)[..., None], lich * .5)      # grey crust lichen
    base = base * (1 - np.clip(cav, 0, 1) * .5)[..., None] + edge[..., None] * .05; base = mix(base, lin(24, 25, 24), np.clip(joint, 0, 1) * .6)
    save('rock', base, h, 3.0, .78 + grit * .12 - edge * .12 + lich * .12 + np.clip(cav, 0, 1) * .1, 1.1)

def sand():                                             # coarse grey-brown sand with black and quartz grains
    f1, f2, gid, _, _ = worley(330, 1, jit=1.); g = np.random.default_rng(9); r = g.random(330 * 330)[gid]; r2 = g.random(330 * 330)[gid]
    dome = np.clip(.75 - f1, 0, 1); lump = fbm(5, 6, 3, .55); mid = fbm(48, 3, 5, .6)
    h = dome * .00055 * (.5 + r2) + lump * .0032 + mid * .0006
    pal = np.stack([lin(118, 106, 89), lin(104, 95, 82), lin(132, 121, 104), lin(62, 58, 54), lin(168, 162, 150), lin(96, 74, 58), lin(38, 37, 36), lin(146, 134, 120)]); pick = np.digitize(r, [.27, .50, .70, .81, .90, .955, .985])
    col = pal[pick] * (.86 + .28 * r2)[..., None] * (.80 + .36 * dome)[..., None]; col *= (1 + lump * .16 + fbm(3, 3, 8) * .12)[..., None]
    col = mix(col, lin(54, 50, 45), sm(.18, .55, fbm(9, 5, 11)) * .28)               # dark mineral drifts
    for i in range(110):                                 # broken shell bits and grit, 2 to 6 mm
        cx, cy, a = g.random() * N, g.random() * N, g.random() * 6.28; L, W = g.uniform(2.5, 7.5), g.uniform(1.6, 4); R = 10; ix = (np.arange(-R, R + 1) + int(cx)) % N; iy = (np.arange(-R, R + 1) + int(cy)) % N
        v, u = np.mgrid[-R:R + 1, -R:R + 1].astype(float); p, q = u * np.cos(a) + v * np.sin(a), -u * np.sin(a) + v * np.cos(a); m = np.clip(1.25 - (np.abs(p / L) ** 2.5 + np.abs(q / W) ** 2.5), 0, 1); m = np.minimum(m * 3, 1); c = [lin(176, 170, 160), lin(52, 52, 56), lin(140, 128, 118), lin(94, 84, 76)][g.integers(4)]
        s = np.ix_(iy, ix); col[s] = mix(col[s], c * (.9 + .2 * np.sin(q * 2))[..., None], m); h[s] += m * .0011
    save('sand', col, h, .7, np.clip(.90 - (r > .81) * (r < .9) * .25 + mid * .05, 0, 1), 1.0, .8, 78, 80)

def strokes(n, seed, size_m, lo, hi, width, pal, bg_h):   # blades lying on each other, later ones on top
    S = 2; M = N * S; g = np.random.default_rng(seed); ci = Image.fromarray(np.zeros((M, M, 3), np.uint8)); hi_ = Image.fromarray(np.zeros((M, M), np.uint8)); mi = Image.new('L', (M, M), 0); dc, dh, dm = ImageDraw.Draw(ci), ImageDraw.Draw(hi_), ImageDraw.Draw(mi)
    flow = fbm(3, 2, seed + 1)
    for i in range(n):
        x, y = g.random(2) * M; a = flow[int(y / S) % N, int(x / S) % N] * 5 + g.normal() * .9; L = g.uniform(lo, hi) * M / size_m; cur = g.normal() * .9; k = 6; pts = []
        for j in range(k + 1): pts.append((x, y)); x += np.cos(a) * L / k; y += np.sin(a) * L / k; a += cur / k
        c = pal[g.choice(len(pal), p=None)] * g.uniform(.55, 1.15) * (.45 + .55 * i / n); z = int(60 + 190 * i / n); w = max(2, int(g.uniform(*width) * S))
        for ox in (-M, 0, M):
            for oy in (-M, 0, M):
                q = [(px + ox, py + oy) for px, py in pts]; xs = [p[0] for p in q]; ys = [p[1] for p in q]
                if max(xs) < 0 or min(xs) > M or max(ys) < 0 or min(ys) > M: continue
                for j in range(k):
                    ww = max(1, int(w * (1 - (j / k) ** 2 * .8))); t = tuple(int(v) for v in np.clip(c * 1.28 * (1 + .25 * j / k) * 255, 0, 255)); dc.line([q[j], q[j + 1]], fill=t, width=ww); dh.line([q[j], q[j + 1]], fill=int(z * (.75 + .25 * np.sin(j / k * 3.1))), width=ww); dm.line([q[j], q[j + 1]], fill=255, width=ww)
    f = lambda im: np.asarray(im.resize((N, N), Image.BOX), np.float32) / 255
    return f(ci), f(hi_), f(mi)
def grass():                                            # short wet turf over black soil, seen from above
    pal = np.stack([lin(58, 66, 42), lin(46, 58, 38), lin(66, 70, 50), lin(84, 78, 62), lin(40, 50, 34), lin(70, 62, 50), lin(52, 62, 46)])
    c, h, m = strokes(15000, 5, 2.0, .06, .17, (1.2, 2.6), pal, 0); gap = sm(-.1, .45, fbm(4, 4, 90)); m = m * (1 - gap * .0)
    soil = mix(lin(34, 30, 25), lin(50, 44, 36), sm(-.4, .5, fbm(16, 5, 91))); col = soil * (1 - m[..., None]) + c; moss = sm(.15, .5, fbm(6, 5, 92)); col = mix(col, lin(44, 54, 34) * (1 + pnoise(200, 93) * .4)[..., None], moss * (1 - h) * .7)
    hh = blur(h, .8) * .018 + fbm(5, 4, 94) * .012; save('grass', col * (1 + fbm(3, 3, 95) * .35)[..., None], hh, 2.0, .86 - h * .12, .55, 1.2, 74, 78)

def shell():                                            # crushed shell path: pale fragments trodden into grit
    g = np.random.default_rng(21); col = mix(lin(92, 86, 77), lin(122, 116, 106), sm(-.5, .5, fbm(40, 4, 100))) * (1 + pnoise(330, 101) * .25)[..., None]; h = fbm(8, 4, 102) * .004 + fbm(90, 3, 103) * .0008
    pal = np.stack([lin(176, 172, 163), lin(156, 150, 140), lin(186, 183, 176), lin(132, 126, 118), lin(74, 78, 90), lin(150, 138, 128), lin(104, 98, 92), lin(168, 158, 150)]); K = 11000
    for i in range(K):
        t = i / K; r = (g.random() ** 2.2 * 15 + 3.5) * (1.15 - t * .25); R = int(r * 1.2) + 2; cx, cy = g.integers(0, N, 2); v, u = np.mgrid[-R:R + 1, -R:R + 1].astype(np.float32); a = g.random() * 6.283; p, q = u * np.cos(a) + v * np.sin(a), (-u * np.sin(a) + v * np.cos(a)) * g.uniform(1, 2.1)
        d = np.sqrt(p * p + q * q) / r; cut = np.ones_like(d)
        for _ in range(g.integers(1, 4)): b = g.random() * 6.283; cut = np.minimum(cut, np.clip((g.uniform(.15, .8) * r - (p * np.cos(b) + q * np.sin(b))) * 1.2 + .5, 0, 1))
        m = np.clip((1 - d) * r * .9, 0, 1) * cut; 
        if m.max() < .3: continue
        rib = np.sin(np.arctan2(q, p + r * .9) * g.uniform(18, 40)) * .5 + np.sin(d * r * g.uniform(.8, 1.6)) * .5; dome = np.sqrt(np.clip(1 - d * d, 0, 1)) * (1 if g.random() < .6 else -.6); tl = (u * g.normal() + v * g.normal()) / r
        c = pal[g.integers(8)] * g.uniform(.72, 1.05); s = np.ix_((np.arange(-R, R + 1) + cy) % N, (np.arange(-R, R + 1) + cx) % N)
        col[s] = mix(col[s], c * (1 + rib * .09 + dome * .06)[..., None], m * .96); h[s] = h[s] * (1 - m) + m * (.0035 * t + .0016 + dome * r * .00016 + rib * .00022 + tl * .0012)
    dirt = sm(-.05, .5, fbm(5, 5, 104) + (blur(h, 6) - h) * 260); col = mix(col, lin(66, 60, 51) * (1 + pnoise(300, 105) * .3)[..., None], dirt * .62); save('shell', col, h, 1.5, .72 + dirt * .2, 1.0, 1.1, 78, 80)

def mud():                                              # trodden black-brown earth with small stones
    g = np.random.default_rng(31); h = fbm(4, 6, 110, .5) * .014 + fbm(30, 4, 111, .6) * .003; col = mix(lin(48, 41, 34), lin(70, 61, 50), sm(-.5, .5, fbm(5, 6, 112))) * (1 + pnoise(300, 113) * .18)[..., None]
    for i in range(700):
        r = g.random() ** 4 * 12 + 1.8; R = int(r) + 2; v, u = np.mgrid[-R:R + 1, -R:R + 1].astype(np.float32); a = g.random() * 3.14; p, q = u * np.cos(a) + v * np.sin(a), (-u * np.sin(a) + v * np.cos(a)) * g.uniform(1, 1.6); d = np.sqrt(p * p + q * q) / r * (1 + .16 * np.sin(np.arctan2(q, p) * 3 + a * 7) + .1 * np.sin(np.arctan2(q, p) * 5 + a * 3)); m = np.clip((1 - d) * r, 0, 1) * .8; s = np.ix_((np.arange(-R, R + 1) + g.integers(N)) % N, (np.arange(-R, R + 1) + g.integers(N)) % N)
        col[s] = mix(col[s], lin(*([84, 84, 80] if g.random() < .6 else [64, 56, 50])) * g.uniform(.6, 1.1), m); h[s] += m * np.sqrt(np.clip(1 - d * d, 0, 1)) * r * .0008
    save('mud', col, h, 2.0, .78 - np.clip(h / h.std(), -1, 1) * .08, 1.0, 1., 76, 78)

todo = sys.argv[1:] or ['rock', 'sand', 'grass', 'shell', 'mud']
for t in todo: globals()[t]()
