"""Builds the ships and the channel buoy: assets/models/ship_trawler|ship_coaster|ship_ghost|ship_buoy.glb. One material ('ship') plus 'shiplit' for windows with a light behind them.
Game axes while building: x right (starboard), y up from the water line, bow towards -z. Empties L_* mark where the lights go. Vertex colour: R = ambient shade, G = light from her own deck lamps.
Run: flock /tmp/dt-blender.lock /opt/dt-tools/bpy/bin/python tools/blender/ships.py [preview]"""
import sys, os, math, random
import numpy as np, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.dirname(__file__))
from lib_mat import bl_material, ROOT
sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (v - a) / (b - a))))
Q = dict(hull=(0, .5), upper=(.5, .5), deck=(0, 0))                                         # lower left corner of each quarter in UV (v up)
SW = {n: (.5 + (i % 4) * .125, .5 - (i // 4 + 1) * .125) for i, n in enumerate(['glass', 'red', 'funnel', 'net', 'weed', 'canvas', 'wood', 'steel', 'worn', 'rubber', 'raft', 'dark', 'weed2', 'guano', 'cable', 'buoyw'])}

class Build:
    def __init__(s, seed): s.v, s.f, s.uv, s.lit, s.sm, s.r, s.lights = [], [], [], [], [], random.Random(seed), {}
    def face(s, pts, tile, uvs=None, lit=False, smooth=False):
        i = len(s.v); s.v += [tuple(p) for p in pts]; s.f.append(tuple(range(i, i + len(pts)))); s.lit.append(lit); s.sm.append(smooth)
        if uvs is None:                                                                      # lay the sheet on in metres: 8 m a quarter, never past its edge
            a, b, d = np.array(pts[0]), np.array(pts[1]), np.array(pts[-1]); w, h = np.linalg.norm(b - a), np.linalg.norm(d - a); size = .5 if tile in Q else .125; per = 8 if tile in Q else 3
            kw, kh = min(1, w / per), min(1, h / per); ou, ov = s.r.random() * (1 - kw), s.r.random() * (1 - kh) if tile != 'upper' else (1 - kh)
            uvs = [(ou, ov), (ou + kw, ov), (ou + kw, ov + kh), (ou, ov + kh)][:len(pts)] if len(pts) <= 4 else [(.5 + .4 * math.cos(k / len(pts) * 6.283), .5 + .4 * math.sin(k / len(pts) * 6.283)) for k in range(len(pts))]
        o, size, e = (Q[tile], .5, .004) if tile in Q else (SW[tile], .125, .008); s.uv.append([(o[0] + e + u * (size - 2 * e), o[1] + e + w * (size - 2 * e)) for u, w in uvs])
    def box(s, cx, cy, cz, sx, sy, sz, tile='upper', top=None, yaw=0, taper=0, lean=0, skip=''):
        """cy is the bottom. taper shrinks the top, lean pushes the top along z."""
        c, n = math.cos(yaw), math.sin(yaw); P = lambda x, y, z: (cx + x * c - z * n, cy + y, cz + x * n + z * c); hx, hz = sx / 2, sz / 2; tx, tz = hx * (1 - taper), hz * (1 - taper)
        b = [P(-hx, 0, hz), P(hx, 0, hz), P(hx, 0, -hz), P(-hx, 0, -hz)]; t = [P(-tx, sy, tz + lean), P(tx, sy, tz + lean), P(tx, sy, -tz + lean), P(-tx, sy, -tz + lean)]
        for k, name in enumerate(('back', 'right', 'front', 'left')):
            if name not in skip: s.face([b[k], b[(k + 1) % 4], t[(k + 1) % 4], t[k]], tile)
        if 'top' not in skip: s.face(t, top or tile)
        if 'bottom' not in skip: s.face(b[::-1], tile)
    def tube(s, a, b, r0, r1=None, n=8, tile='steel', cap=True):
        a, b = np.array(a, float), np.array(b, float); r1 = r0 if r1 is None else r1; d = b - a; L = np.linalg.norm(d); d /= L; up = np.array([0, 1, 0.]) if abs(d[1]) < .9 else np.array([1., 0, 0]); x = np.cross(up, d); x /= np.linalg.norm(x); y = np.cross(d, x)
        ring = lambda c, r: [c + x * math.cos(k / n * 6.28318) * r + y * math.sin(k / n * 6.28318) * r for k in range(n)]; A, B = ring(a, r0), ring(b, r1); h = min(1, L / (8 if tile in Q else 3))
        for k in range(n): q = (k + 1) % n; s.face([A[k], A[q], B[q], B[k]], tile, [(k / n, 0), ((k + 1) / n, 0), ((k + 1) / n, h), (k / n, h)], smooth=True)
        if cap: s.face(B, tile); s.face(A[::-1], tile)
    def wire(s, a, b, r=.025, sag=0, n=1):
        a, b = np.array(a, float), np.array(b, float); pts = [a + (b - a) * k / n - np.array([0, sag * 4 * (k / n) * (1 - k / n), 0]) for k in range(n + 1)]
        for p, q in zip(pts, pts[1:]): s.tube(p, q, r, n=3, tile='cable', cap=False)
    def rail(s, pts, y, h=1., every=1.6):
        for a, b in zip(pts, pts[1:]):
            L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, round(L / every))
            for k in range(n + 1): x, z = a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n; s.tube((x, y, z), (x, y + h, z), .03, n=3, tile='worn', cap=False)
            for q in (.5, 1): s.tube((a[0], y + h * q, a[1]), (b[0], y + h * q, b[1]), .028, n=3, tile='worn', cap=False)
    def windows(s, x0, x1, y, h, z, n, side, lit=(), gap=.28, lean=0):
        """A row on a wall. side: 'front' 'back' at z, or 'left' 'right' with x0..x1 running along z and z the wall's x."""
        w = (x1 - x0) / n
        for k in range(n):
            a, b = x0 + w * (k + gap / 2), x0 + w * (k + 1 - gap / 2); e = .03
            if side == 'front': p = [(b, y, z - e), (a, y, z - e), (a, y + h, z - e + lean), (b, y + h, z - e + lean)]
            elif side == 'back': p = [(a, y, z + e), (b, y, z + e), (b, y + h, z + e), (a, y + h, z + e)]
            elif side == 'right': p = [(z + e, y, b), (z + e, y, a), (z + e, y + h, a), (z + e, y + h, b)]
            else: p = [(z - e, y, a), (z - e, y, b), (z - e, y + h, b), (z - e, y + h, a)]
            s.face(p, 'glass', lit=k in lit)
    def light(s, name, x, y, z): s.lights['L_' + name] = (x, y, z)

def hull(b, L, B, draft, mid, bow, stern, bul=.9, rake=2.4, cruiser=False, fore=.8, aft=None, foredeck=True, n=30):
    """Lofted hull with flare, bulwarks and a deck. Returns sheer(s), half(s), zed(s). s: 0 stern .. 1 bow."""
    fore = round(fore * n) / n; aft = round(aft * n) / n if aft else None                         # steps in the deck fall on a frame
    sheer = lambda s: mid + (bow - mid) * max(0, (s - .45) / .55) ** 2 + (stern - mid) * max(0, (.4 - s) / .4) ** 2
    plan = lambda s: (sm(-.12, .16, s) if cruiser else .74 + .26 * sm(0, .28, s)) * (1 - max(0, (s - .56) / .44) ** 2.5)
    def half(s, v): bil = 1 - (1 - min(1, v / .5)) ** 2.6; f = sm(.55, 1, s); return plan(s) * B / 2 * (bil * (1 - f) + bil * (.12 + .88 * v ** 1.15) * f if v < 1 else 1)
    zed = lambda s, y=0: L / 2 - s * L - rake * sm(.72, 1, s) * (y + draft) / (bow + draft)
    lv = [(-draft, 'red'), (-draft * .8, 'red'), (-draft * .4, 'red'), (0, 'red'), (.38, 'hull')]; S = [i / n for i in range(n + 1)]
    def col(s): top = sheer(s); ys = [y for y, _ in lv] + [.38 + (top - .38) * k / 5 for k in range(1, 6)]; return [(half(s, (y + draft) / (top + draft)), y, zed(s, y)) for y in ys]
    C = [col(s) for s in S]; rows = len(C[0]); blocks = min((k for k in range(1, n) if n % k == 0), key=lambda k: abs(k - L / 8))
    for i in range(n):
        for j in range(rows - 1):
            p, q = C[i], C[i + 1]; tile = 'red' if j < 4 else 'hull'; u0, u1 = (i / n * blocks) % 1, (i / n * blocks) % 1 + blocks / n; u1 = min(1, u1); yv = lambda c, r: 1 - min(1, (c[-1][1] - c[r][1]) / 8)
            for sg in (1, -1):
                pts = [(sg * p[j][0], p[j][1], p[j][2]), (sg * q[j][0], q[j][1], q[j][2]), (sg * q[j + 1][0], q[j + 1][1], q[j + 1][2]), (sg * p[j + 1][0], p[j + 1][1], p[j + 1][2])]; uv = [(u0, yv(p, j)), (u1, yv(q, j)), (u1, yv(q, j + 1)), (u0, yv(p, j + 1))] if tile == 'hull' else [(u0, j / 4), (u1, j / 4), (u1, (j + 1) / 4), (u0, (j + 1) / 4)]
                b.face(pts if sg > 0 else pts[::-1], tile, uv if sg > 0 else uv[::-1], smooth=True)
    for sg in (1, -1):                                                                       # stern plate
        p = C[0]
        for j in range(rows - 1): pts = [(0, p[j][1], p[j][2]), (sg * p[j][0], p[j][1], p[j][2]), (sg * p[j + 1][0], p[j + 1][1], p[j + 1][2]), (0, p[j + 1][1], p[j + 1][2])]; b.face(pts if sg > 0 else pts[::-1], 'red' if j < 4 else 'hull')
    dk = lambda s: sheer(s) - (0.02 if (foredeck and s > fore) or (aft and s < aft) else bul)
    for i in range(n):                                                                       # deck, inner bulwark, cap rail
        a, c = S[i], S[i + 1]; ya, yc = dk(a + 1e-6), dk(c - 1e-6); lev = lambda e, y: .985 * (y + draft) / (sheer(e) + draft); ha, hc = max(0, half(a, lev(a, ya)) - .1), max(0, half(c, lev(c, yc)) - .1); za, zc = zed(a, ya), zed(c, yc)
        b.face([(-ha, ya, za), (ha, ya, za), (hc, yc, zc), (-hc, yc, zc)], 'deck')
        for sg in (1, -1):
            ta, tc = sheer(a), sheer(c); oa, oc = half(a, 1), half(c, 1); p = [(sg * ha, ya, za), (sg * hc, yc, zc), (sg * max(0, oc - .08), tc, zed(c, tc)), (sg * (oa - .08), ta, zed(a, ta))]; b.face(p[::-1] if sg > 0 else p, 'upper')
            p = [(sg * (oa - .09), ta + .03, zed(a, ta)), (sg * max(0, oc - .09), tc + .03, zed(c, tc)), (sg * (oc + .05), tc + .03, zed(c, tc)), (sg * (oa + .05), ta + .03, zed(a, ta))]; b.face(p if sg < 0 else p[::-1], 'worn')
            p = [(sg * (oa + .05), ta - .12, zed(a, ta)), (sg * (oc + .05), tc - .12, zed(c, tc)), (sg * (oc + .05), tc + .03, zed(c, tc)), (sg * (oa + .05), ta + .03, zed(a, ta))]; b.face(p if sg > 0 else p[::-1], 'worn')
    for e in ([fore] if foredeck else []) + ([aft] if aft else []): lo, hi = sheer(e) - bul, sheer(e); hw = half(e, .985 * (lo + draft) / (hi + draft)) - .1; ht = half(e, .97) - .1; z = zed(e, sheer(e)); b.face([(-hw, lo, z), (hw, lo, z), (ht, hi, z), (-ht, hi, z)] if e > .5 else [(hw, lo, z), (-hw, lo, z), (-ht, hi, z), (ht, hi, z)], 'upper')
    for sg in (1, -1): b.tube((sg * (half(.9, .8) + .05), sheer(.9) - 1.0, zed(.9, sheer(.9) - 1)), (sg * (half(.9, .7) + .1), sheer(.9) - 2, zed(.9, sheer(.9) - 2)), .09, n=5); b.box(sg * (half(.9, .7) + .12), sheer(.9) - 2.2, zed(.9, sheer(.9) - 2), .12, .22, .95, 'steel')   # anchors
    return sheer, half, zed, dk

def funnel(b, x, y, z, r, h): b.tube((x, y, z), (x, y + h, z + .25), r, r * .9, 12, 'funnel'); b.tube((x, y + h, z + .25), (x, y + h + .35, z + .28), r * .55, n=8, tile='dark'); b.tube((x, y + h * .62, z + .16), (x, y + h * .78, z + .2), r * 1.015, n=12, tile='worn', cap=False)
def mast(b, x, y, z, h, r=.13, yard=1.6): b.tube((x, y, z), (x, y + h, z), r, r * .55, 7, 'worn'); b.tube((x - yard / 2, y + h * .72, z), (x + yard / 2, y + h * .72, z), .05, n=4, tile='worn'); b.tube((x, y + h, z), (x, y + h + 1.1, z), .02, n=3, tile='cable')
def radar(b, x, y, z): b.tube((x, y, z), (x, y + .35, z), .12, n=6, tile='raft'); b.box(x, y + .35, z, 1.9, .16, .18, 'raft', yaw=.5)
def raft(b, x, y, z): b.tube((x, y + .35, z - .65), (x, y + .35, z + .65), .33, n=9, tile='raft')
def heap(b, x, y, z, rx, h, rz, tile='net'):
    n, m = 12, 4; r = b.r; P = [[(x + math.cos(k / n * 6.283) * rx * math.cos(j / m * 1.5) * r.uniform(.82, 1.12), y + h * math.sin(j / m * 1.5) * r.uniform(.85, 1.1), z + math.sin(k / n * 6.283) * rz * math.cos(j / m * 1.5) * r.uniform(.82, 1.12)) for k in range(n)] for j in range(m + 1)]
    for j in range(m):
        for k in range(n): q = (k + 1) % n; b.face([P[j][q], P[j][k], P[j + 1][k], P[j + 1][q]], tile, [(k / n, j / m), ((k + 1) / n, j / m), ((k + 1) / n, (j + 1) / m), (k / n, (j + 1) / m)], smooth=True)

def trawler():
    b = Build(4); L = 26; sheer, half, zed, dk = hull(b, L, 7.4, 2.7, 1.9, 4.5, 2.35, fore=.77, rake=2.2); D = 1.05
    b.box(0, D, -2.6, 5.0, 2.5, 7.2, 'upper', 'deck'); b.windows(-5.4, .4, D + 1.3, .55, 2.5, 4, 'right', gap=.5); b.windows(-5.4, .4, D + 1.3, .55, -2.5, 4, 'left', lit=(1,), gap=.5); b.box(1.2, D, 1.05, .85, 2.0, .12, 'wood')
    W = D + 2.5; b.box(0, W, -3.9, 4.3, 2.35, 3.5, 'upper', 'upper', lean=-.1); b.box(0, W + 2.35, -4.05, 4.9, .14, 4.2, 'upper'); b.windows(-2.05, 2.05, W + 1.05, .85, -5.7, 6, 'front', lit=(1, 2, 4), gap=.16, lean=-.04); b.windows(-5.4, -2.5, W + 1.05, .85, 2.15, 3, 'right', lit=(0, 1), gap=.2); b.windows(-5.4, -2.5, W + 1.05, .85, -2.15, 3, 'left', lit=(0,), gap=.2); b.windows(-1.4, 1.4, W + 1.1, .7, -2.15, 2, 'back', gap=.4)
    b.rail([(-2.45, 1), (-2.45, -2.1)], W, 1.); b.rail([(2.45, 1), (2.45, -2.1)], W, 1.); b.rail([(-2.45, 1), (2.45, 1)], W, 1.)
    funnel(b, -1.2, W, -.6, .5, 2.6); raft(b, 1.6, W, -.9); raft(b, 1.6, W + 2.5, -3.2); R = W + 2.49; mast(b, 0, R, -3.3, 4.6, yard=2.4); radar(b, 0, R + .02, -5.1); b.tube((1.4, R, -5.2), (1.4, R + 2.6, -5.2), .02, n=3, tile='cable'); b.tube((-1.5, R, -4.6), (-1.5, R + 3.1, -4.6), .02, n=3, tile='cable')
    for sg in (1, -1): b.tube((sg * 2.9, 1.3, 9.3), (sg * 2.1, 7.2, 9.0), .2, .16, 7, 'steel'); b.tube((sg * 2.5, 1.3, 6.9), (sg * 2.25, 5.9, 9.05), .1, n=6, tile='steel'); b.box(sg * 3.15, 2.2, 10.9, .14, 1.9, 1.5, 'steel', yaw=sg * .12); b.wire((sg * 2.1, 6.6, 9.1), (sg * 3.1, 4.05, 10.9)); b.wire((sg * 1.2, 7.1, 9), (sg * .8, 2.3, 3.2), .02)
    b.tube((-2.3, 7.15, 9.02), (2.3, 7.15, 9.02), .19, n=7, tile='steel'); b.tube((-1.6, 2.3, 7.2), (1.6, 2.3, 7.2), .85, n=12, tile='net'); [b.tube((x, 2.3, 7.2), (x + .1, 2.3, 7.2), 1.15, n=14, tile='steel') for x in (-1.75, 1.65)]; [b.box(x, 1.2, 7.2, .2, 1.2, .5, 'steel') for x in (-1.9, 1.9)]
    b.tube((-1.3, 1.75, 2.9), (1.3, 1.75, 2.9), .5, n=10, tile='steel'); b.box(0, 1.1, 2.9, 3.2, .35, 1.3, 'steel'); heap(b, 1.5, 1.25, 5, .9, .7, 1.1); b.box(-1.9, 1.15, 4.9, 1.1, .75, 1.6, 'wood')
    f = sheer(.88); b.box(0, f, zed(.87, f), 1.4, .7, .9, 'steel'); b.tube((-.9, f + .45, zed(.87, f)), (.9, f + .45, zed(.87, f)), .3, n=8, tile='worn'); M = -7.6; fy = sheer(.8); mast(b, 0, fy, M, 5.6, .15, 1.2); b.tube((0, fy + 1, M + .2), (0, fy + 4.4, M + 3.2), .08, n=5, tile='worn'); top = (0, R + 4.5, -3.3)
    b.wire((0, fy + 5.5, M), (0, sheer(.99) + .1, zed(.985, 4)), .022); b.wire((0, fy + 5.5, M), top, .02, .2, 3); b.wire(top, (0, 7.3, 9), .022, .35, 4); [b.wire((0, fy + 5.2, M), (sg * half(.72, 1), sheer(.72), zed(.72, 2.6)), .02) for sg in (1, -1)]
    b.rail([(half(.8, 1) - .1, zed(.8, 3)), (half(.9, 1) - .1, zed(.9, 3.6)), (.25, zed(.985, 4.2))], sheer(.88), .9, 1.4); b.rail([(-half(.8, 1) + .1, zed(.8, 3)), (-half(.9, 1) + .1, zed(.9, 3.6)), (-.25, zed(.985, 4.2))], sheer(.88), .9, 1.4)
    for k, s in enumerate((.2, .33, .46, .6)):                                                # old tyres
        for sg in (1, -1): x = half(s, .9); b.tube((sg * (x + .02), sheer(s) - .75, zed(s)), (sg * (x + .27), sheer(s) - .8, zed(s)), .43, n=10, tile='rubber')
    b.light('port', -2.35, W + 1.75, -5.0); b.light('star', 2.35, W + 1.75, -5.0); b.light('mast', 0, R + 4.9, -3.3); b.light('stern', 0, 3.6, 12.4); b.light('deck1', -1.5, 6.9, 8.7); b.light('deck2', 1.5, 6.9, 8.7); return b

def hatch(b, z, y, w, l): b.box(0, y, z, w, 1.15, l, 'upper', 'canvas'); b.box(0, y + 1.15, z, w + .25, .16, l + .25, 'canvas'); [b.box(0, y + 1.31, z - l / 2 + l * k / 5, w + .2, .07, .12, 'steel') for k in range(1, 5)]
def boat(b, x, y, z, sg):
    for k in range(8):
        a, c = k / 8, (k + 1) / 8; w = lambda q: .95 * math.sin(math.pi * min(1, .12 + q * .88)) ** .6; P = lambda q, h: (x + sg * w(q) * h * .5, y + .5 - .55 * math.sqrt(max(0, 1 - h * h)) * .9, z - 2.9 + 5.8 * q)
        for m in range(6): h0, h1 = -1 + m / 3, -1 + (m + 1) / 3; b.face([P(a, h0), P(c, h0), P(c, h1), P(a, h1)] if sg < 0 else [P(a, h1), P(c, h1), P(c, h0), P(a, h0)], 'raft', smooth=True)
        b.face([P(a, -1), P(a, 1), P(c, 1), P(c, -1)] if sg > 0 else [P(a, 1), P(a, -1), P(c, -1), P(c, 1)], 'canvas')
    for q in (-2, 2): b.tube((x - sg * .9, y - 1.1, z + q), (x - sg * .5, y + 1.3, z + q), .09, n=5, tile='worn'); b.tube((x - sg * .5, y + 1.3, z + q), (x + sg * .15, y + 1.5, z + q), .08, n=5, tile='worn'); b.wire((x + sg * .1, y + 1.5, z + q), (x, y + .4, z + q), .02)
def block(b, w, l, z, y, h, n_side, lits=(), tile='upper'): b.box(0, y, z, w, h, l, tile, 'deck'); b.windows(z - l / 2 + .4, z + l / 2 - .4, y + h * .48, .62, w / 2, n_side, 'right', lit=lits, gap=.55); b.windows(z - l / 2 + .4, z + l / 2 - .4, y + h * .48, .62, -w / 2, n_side, 'left', lit=tuple(n_side - 1 - k for k in lits), gap=.55)

def coaster():
    b = Build(8); L = 58; sheer, half, zed, dk = hull(b, L, 10.4, 3.6, 2.7, 6.2, 3.7, bul=1., fore=.86, aft=.24, rake=3.2, n=42); D = 1.72
    for z, l in ((-11.5, 15.5), (5.5, 14.5)): hatch(b, z, D, 6.6, l)
    A = 20.4; y = sheer(.14) - .1; block(b, 8.4, 12, A, y, 2.5, 6, (1, 4)); block(b, 7.4, 9.6, A - .6, y + 2.5, 2.4, 5, (2,)); y2 = y + 4.9; block(b, 6.4, 5.6, A - 1.9, y2, 2.5, 3); b.box(0, y2, A - 4.1, 10.6, .16, 2.1, 'deck'); b.box(0, y2 + 2.5, A - 1.9, 7.2, .15, 6.4, 'upper')
    b.windows(-3.1, 3.1, y2 + 1.15, .9, A - 4.7, 8, 'front', lit=(2, 3), gap=.14); b.windows(-3.6, 3.6, y + 3.7, .6, A - 5.4, 6, 'front', lit=(4,), gap=.5); b.rail([(-5.2, A - 5.1), (-5.2, A - 3.1), (-3.3, A - 3.1)], y2 + .1, 1.05); b.rail([(5.2, A - 5.1), (5.2, A - 3.1), (3.3, A - 3.1)], y2 + .1, 1.05); b.rail([(-5.2, A - 5.1), (-3.2, A - 5.1)], y2 + .1, 1.05); b.rail([(5.2, A - 5.1), (3.2, A - 5.1)], y2 + .1, 1.05)
    b.rail([(-4.1, A + 6), (4.1, A + 6)], y + 2.5, 1.); b.rail([(-4.1, A + 6), (-4.1, A + 4.4)], y + 2.5, 1.); b.rail([(4.1, A + 6), (4.1, A + 4.4)], y + 2.5, 1.)
    funnel(b, 0, y + 4.9, A + 2.6, 1.05, 3.7); [b.tube((x, y + 2.5, A + 5.2), (x, y + 4.2, A + 5.2), .22, n=7, tile='upper') for x in (-2.4, 2.4)]; boat(b, -4.9, y + 3.4, A + 1.5, -1); boat(b, 4.9, y + 3.4, A + 1.5, 1); R = y2 + 2.65; mast(b, 0, R, A - 1.4, 5.5, .17, 3); radar(b, 1.5, R, A - 3.2)
    for z in (-2.9, -20.2): b.tube((0, D, z), (0, D + 11, z), .26, .17, 8, 'worn'); b.tube((-1.9, D + 9.2, z), (1.9, D + 9.2, z), .1, n=5, tile='worn'); b.box(0, D, z, 2.6, 1.9, 1.5, 'steel'); [b.tube((sg * .7, D + 2.1, z + .2), (sg * 1.4, D + 7.4, z + d), .13, .09, 6, 'worn') for sg in (1, -1) for d in ((8.6,) if z > -5 else (8.,))]; [b.wire((sg * 1.8, D + 9.2, z), (sg * half(.5, 1), sheer(.5), z + 2.4), .022) for sg in (1, -1)]; [b.wire((sg * .5, D + 9.4, z), (sg * 1.4, D + 7.5, z + 8.2), .02) for sg in (1, -1)]
    f = sheer(.92); b.box(0, f, zed(.91, f), 2.4, .9, 1.4, 'steel'); b.tube((-1.5, f + .6, zed(.91, f)), (1.5, f + .6, zed(.91, f)), .4, n=8, tile='worn'); b.tube((0, f, zed(.965, f)), (0, f + 3.2, zed(.965, f)), .07, n=5, tile='worn')
    fr = lambda sg: [(sg * (half(s, 1) - .1), zed(s, 5.4)) for s in (.87, .92, .96)] + [(sg * .3, zed(.992, 6))]; b.rail(fr(1), sheer(.93), 1., 1.5); b.rail(fr(-1), sheer(.93), 1., 1.5); b.wire((0, D + 11, -20.2), (0, f + 3, zed(.965, f)), .02); b.wire((0, D + 11, -20.2), (0, D + 11, -2.9), .02, .3, 3); b.wire((0, D + 11, -2.9), (0, R + 5.3, A - 1.4), .02, .3, 3)
    b.light('port', -5.25, y2 + 1.3, A - 4.6); b.light('star', 5.25, y2 + 1.3, A - 4.6); b.light('mast', 0, D + 11.3, -20.2); b.light('mast2', 0, R + 5.8, A - 1.4); b.light('stern', 0, y + 1.9, L / 2 + .1); b.light('deck1', 0, y2 - .5, A - 5.6); return b

def ghost():
    """A three-island tramp of the 1920s. Nothing you could point at, until you notice how still she sits and what hangs off the rails."""
    b = Build(13); L = 54; sheer, half, zed, dk = hull(b, L, 9.4, 3.4, 2.4, 5.4, 4.3, bul=1., fore=.83, aft=.17, rake=.9, cruiser=True, n=40); D = 1.42
    hatch(b, -13.2, D, 5.2, 8.6); hatch(b, 12.2, D, 5.2, 8.4); A = -.6; y = D; block(b, 8.6, 12.6, A, y, 2.5, 7, (3,)); block(b, 6.6, 6.2, A - 2.5, y + 2.5, 2.3, 3); y2 = y + 4.8; b.box(0, y2, A - 3.6, 9., .14, 3.6, 'deck'); b.box(0, y2, A - 2.9, 4.6, 2.2, 3, 'wood', 'canvas'); b.windows(-2.2, 2.2, y2 + .95, .8, A - 4.4, 5, 'front', gap=.16)
    b.rail([(-4.4, A - 1.9), (-4.4, A - 5.3), (4.4, A - 5.3), (4.4, A - 1.9)], y2 + .1, 1.05, 1.5); b.box(0, y + 2.5, A + 3.4, 5.2, 1.3, 5, 'upper', 'deck'); b.tube((0, y + 2.5, A + 3.2), (0, y + 10.6, A + 3.9), .95, .88, 14, 'funnel'); b.tube((0, y + 10.6, A + 3.9), (0, y + 10.7, A + 3.9), .7, n=12, tile='dark'); [b.tube((x, y + 2.5, A + 5.2), (x, y + 5, A + 5.2), .2, .2, 7, 'upper') for x in (-2.8, 2.8)]; boat(b, -3.9, y + 3.6, A + 2.9, -1); b.wire((3.6, y + 5.1, A + .9), (4.4, y + 1.2, A + 1.1), .025)   # the other boat is gone
    for z in (-7.6, 7.3 + 11): b.tube((0, D, z), (.15, D + 14.5, z + .5), .25, .13, 8, 'worn'); [b.tube((sg * .5, D + 1.6, z), (sg * 1.1, D + 7.6, z + (-7 if z < 0 else -6.5)), .12, .08, 6, 'worn') for sg in (1, -1)]; [b.wire((.1, D + 12.5, z + .4), (sg * half(.55, 1) * (1 if z < 0 else .9), sheer(.55), z + d), .022) for sg in (1, -1) for d in (1.5, 3)]
    b.wire((.15, D + 14.4, -7.1), (.15, D + 14.4, 18.8), .02, 1.3, 7); b.wire((.1, D + 14, -7.2), (0, sheer(.99), zed(.985, 5)), .02)
    fr = lambda sg: [(sg * (half(s, 1) - .1), zed(s, 4.8)) for s in (.84, .9, .95)]; b.rail(fr(1), sheer(.9), 1., 1.5); b.rail(fr(-1), sheer(.9), 1., 1.5); r = b.r
    for k in range(150):                                                                      # weed over the sides, longest where nobody would look first
        s, sg = r.uniform(.03, .95), r.choice((-1, 1)); x = half(s, 1) + .07; top = sheer(s) + .05; l = r.uniform(.5, 2.6) * (.6 + .6 * abs(s - .5)); w = r.uniform(.08, .28); z = zed(s, top); pts = [(sg * x, top, z - w), (sg * x, top, z + w), (sg * (x + .04) - sg * .05 * l, top - l, z + w * .3), (sg * (x + .04) - sg * .05 * l, top - l, z - w * .4)]; b.face(pts if sg < 0 else pts[::-1], r.choice(('weed', 'weed2')))
    for k in range(14): x, z = r.uniform(-3, 3), r.choice((-7.6, 18.3)); heap(b, x * .6, D, z + r.uniform(-1, 1), r.uniform(.3, .8), r.uniform(.15, .5), r.uniform(.3, .8), 'weed')
    b.light('port', -4.45, y2 + 1.2, A - 5.0); b.light('star', 4.45, y2 + 1.2, A - 5.0); b.light('mast', .1, D + 13.5, -7.1); b.light('mast2', .15, D + 14.9, 18.8); b.light('stern', 0, sheer(.02) + .9, L / 2 - .6); b.light('deck1', 0, y + 2.1, A - 7); return b

def buoy():
    b = Build(2); b.tube((0, -1.3, 0), (0, .55, 0), 1.25, 1.25, 18, 'hull'); b.tube((0, .55, 0), (0, .75, 0), 1.25, .95, 18, 'hull'); b.tube((0, -.2, 0), (0, .02, 0), 1.3, 1.3, 18, 'weed', cap=False); b.tube((0, .1, 0), (0, .3, 0), 1.38, 1.38, 18, 'rubber')
    for k in range(4):
        a, c = k * 1.5708 + .785, (k + 1) * 1.5708 + .785; P = lambda q, h: (math.cos(q) * (.85 - h * .13), .7 + h, math.sin(q) * (.85 - h * .13)); b.tube(P(a, 0), P(a, 3.3), .055, n=5, tile='steel'); [b.tube(P(a, h), P(c, h), .035, n=4, tile='steel') for h in (1.1, 2.2, 3.3)]; b.tube(P(a, 0), P(c, 1.1), .03, n=3, tile='steel'); b.tube(P(a, 1.1), P(c, 2.2), .03, n=3, tile='steel'); b.face([P(a, 2.35), P(a, 3.2), P(c, 3.2), P(c, 2.35)], 'hull'); b.face([P(a, 2.35), P(c, 2.35), P(c, 3.2), P(a, 3.2)], 'hull')
    b.tube((0, 1.5, 0), (0, 1.95, 0), .34, .16, 12, 'worn'); b.tube((0, 4, 0), (0, 4.08, 0), .5, n=10, tile='steel'); b.tube((0, 4.08, 0), (0, 4.3, 0), .15, n=8, tile='steel'); b.tube((0, 4.3, 0), (0, 4.6, 0), .13, n=8, tile='glass'); b.tube((0, 4.6, 0), (0, 4.66, 0), .16, n=8, tile='guano'); b.light('lamp', 0, 4.45, 0); return b

# ---------- to Blender, shade, export
def finish(name, b):
    bpy.ops.wm.read_factory_settings(use_empty=True); g2b = lambda p: (p[0], -p[2], p[1]); me = bpy.data.meshes.new(name); me.from_pydata([g2b(p) for p in b.v], [], b.f); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    uv = me.uv_layers.new(name='UVMap'); k = 0
    for f in b.uv:
        for c in f: uv.data[k].uv = c; k += 1
    for p, l, s in zip(me.polygons, b.lit, b.sm): p.material_index = int(l); p.use_smooth = s
    mat = bl_material('ship', tile=1); lit = bpy.data.materials.new('shiplit'); lit.use_nodes = True; lit.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.6, .68, .62, 1); me.materials.append(mat); me.materials.append(lit)
    # weld so smooth parts shade smoothly, then hand-made ambient shade: 40 rays from every vertex
    import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0005); bm.to_mesh(me); bm.free(); me.update(); tree = BVHTree.FromObject(ob, bpy.context.evaluated_depsgraph_get()); rnd = np.random.default_rng(1); D = rnd.normal(size=(40, 3)); D /= np.linalg.norm(D, axis=1)[:, None]
    col = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER'); cache = {}; decks = [Vector(g2b(p)) for k_, p in b.lights.items() if k_.startswith('L_deck')]
    for p in me.polygons:
        n = p.normal
        for li in p.loop_indices:
            vi = me.loops[li].vertex_index; key = (vi, round(n.x, 1), round(n.y, 1), round(n.z, 1))
            if key not in cache:
                c = me.vertices[vi].co; q = c.lerp(p.center, .12) + n * .04; hit = tot = 0
                for d in D:
                    d = Vector(d)
                    if d.dot(n) < 0: d = -d
                    w = d.dot(n); h = tree.ray_cast(q, d, 5.); tot += w; hit += w * (1 - h[3] / 5) if h[0] is not None else 0
                low = max(0, min(1, (c.z + 1) / 2.4)); cache[key] = (1 - .78 * hit / tot) * (.55 + .45 * low)
                glow = 0                                                                    # G channel: what the ship's own deck lights fall on, so they need no real lights in the game
                for L in decks: to = L - q; d2 = max(.6, to.length_squared); to.normalize(); nl = to.dot(n); glow += nl * 9 / d2 if nl > 0 and tree.ray_cast(q + to * .02, to, max(.05, math.sqrt(d2) - .35))[0] is None else 0
                cache[key] = (cache[key], 1 - math.exp(-glow))
            a, g = cache[key]; col.data[li].color = (a, g, 0, 1)
    for n_, p in b.lights.items(): e = bpy.data.objects.new(n_, None); e.location = g2b(p); bpy.context.collection.objects.link(e)
    out = os.path.join(ROOT, 'assets/models', f'ship_{name}.glb'); mat.node_tree.nodes.clear() if 'preview' not in sys.argv else None      # the game puts the shared sheet on, so no pictures inside the file
    if 'preview' in sys.argv: return preview(name, ob, len(me.polygons))
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_apply=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_normals=True, export_tangents=False, export_materials='EXPORT', export_animations=False); print(name, sum(len(p.vertices) - 2 for p in me.polygons), 'tris', os.path.getsize(out) // 1024, 'KB', flush=True)

def preview(name, ob, n):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.render.resolution_x, sc.render.resolution_y = 900, 420; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.35, .42, .46, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8
    s = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); s.data.energy = 2.2; s.rotation_euler = (.9, .2, .8); bpy.context.collection.objects.link(s); L = max(ob.dimensions); cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 50; bpy.ops.mesh.primitive_plane_add(size=900, location=(0, 0, 0)); pl = bpy.context.object; m = bpy.data.materials.new('sea'); m.use_nodes = True; bs = m.node_tree.nodes['Principled BSDF']; bs.inputs['Base Color'].default_value = (.01, .02, .022, 1); bs.inputs['Roughness'].default_value = .25; pl.data.materials.append(m)
    for i, (x, y, z) in enumerate(((.75, .95, .3), (-1., -.35, .22))): c = Vector((x * L * 1.15, y * L * 1.15, z * L)); cam.location = c; cam.rotation_euler = (Vector((0, 0, L * .07)) - c).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = os.path.join(ROOT, 'out', f'ship_{name}_{i}.png'); bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    only = [a for a in sys.argv[1:] if a in ('trawler', 'coaster', 'ghost', 'buoy')] or ['trawler', 'coaster', 'ghost', 'buoy']
    for n in only: finish(n, globals()[n]())
