"""Parts only a few people have: a raised hood, live eels, an anchor chain, a brass helmet, barnacles, fish, a crab, floating hair, lost fingers."""
import numpy as np
from human_core import *
from human_rig import IDX, BONES, S
from human_hair import Strips, scalp_line
from human_props import *


def hood_up(P, color, mat='oilskin', peak=.024):
    """Raincoat hood over the head: rings from the collar up, open at the face, meeting above the brow."""
    r, k = P.rig, P.scale; hk = k * P.headk; a, b, c, top = head_ring(P); e = (r.p['eyeL'] + r.p['eyeR']) / 2; y0 = r.p['neck'][1] - .004 * k; h = top + .020 * hk - y0; tb, tc = (e[1] + .050 * hk - y0) / h, (e[1] - .088 * hk - y0) / h; nL, nA = 22, 41; rows = []; R = P.rng
    for i in range(nL):
        t = i / (nL - 1); s = np.interp(t, [0, tc * .7, tc + .12, .62, .76, .88, .96, 1], [.86, .90, 1.14, 1.20, 1.15, .90, .56, .04]); op = np.radians(np.interp(t, [0, tc * .6, tc * .95, tc + .10, tb - .08, tb, tb + .05, 1], [1.5, 2.5, 20, 50, 46, 24, 0, 0])); row = []
        for j in range(nA):
            an = op + (2 * np.pi - 2 * op) * j / (nA - 1); fx, fz = np.sin(an), -np.cos(an); fr = max(0, -fz); dz = b * s * (1.10 + (.16 if t > tc else .02) * (fz > 0)); lip = peak * hk * fr ** .8 * smooth(tc - .05, tc + .15, t) * smooth(1, .80, t); w = .004 * np.sin(an * 11 + t * 3) * smooth(.45, 0, t) + .0035 * np.sin(an * 5 + t * 17) + .002 * np.sin(an * 3 - t * 29)
            p = np.array([fx * (a * s * 1.06 + w * k), y0 + h * t - .010 * hk * fr * smooth(tb - .1, tb + .1, t), c[2] + fz * (dz + w * k) - lip + .006 * hk]); p[2] += (1 - smooth(0, .30, t)) * .014 * k; row.append(p)
        rows.append(row)
    V = np.array(rows).transpose(1, 0, 2); cen = np.array([0, e[1], c[2]]); nr = norm(V - cen); inn = V - nr * .005 * k; edge = lambda q: np.concatenate([q[:1], q, q[-1:]])
    allv = np.concatenate([inn[::-1], V, inn[-1:] * 0 + inn[:1] * 0 + inn[-1:]]); allv = np.concatenate([V, inn[::-1], V[:1]]); m = len(allv); v = allv.reshape(-1, 3); T = grid_tris(m, nL); fn = np.cross(v[T[:, 1]] - v[T[:, 0]], v[T[:, 2]] - v[T[:, 0]]); ok = T[:, 0] < nA * nL - nL; f = (fn[ok] * (v[T[ok]].mean(1) - cen)).sum(); T = T if f > 0 else T[:, ::-1]
    W = np.zeros((len(v), len(BONES))); q = smooth(y0 + .01 * k, y0 + .085 * hk, v[:, 1]); W[:, IDX['head']] = q; W[:, IDX['chest']] = (1 - q) * .55; W[:, IDX['neck']] = (1 - q) * .45; uv = np.stack([np.repeat(np.arange(m), nL) * .019 / .5, np.tile(np.arange(nL), m) * .017 / .5], 1); part(P, 'hoodup', mat, v, T, uv, color, W=W)


def eels(P, n=10, color=(.030, .032, .022), length=(.20, .34)):
    """His beard. Each one is alive: three bones along it, moved by the code."""
    r, k = P.rig, P.scale; hk = k * P.headk; e = (r.p['eyeL'] + r.p['eyeR']) / 2
    for i in range(n):
        f = (i + .5) / n * 2 - 1; an = f * 1.35; o = e + np.array([np.sin(an) * .050, -.108 + .022 * abs(f) ** 1.5, 0]) * hk; h = P.tree.ray_cast(o + np.array([np.sin(an) * .2, -.02, -np.cos(an) * .2]), norm(np.array([-np.sin(an), .1, np.cos(an)])), .5); p0 = np.array(h[0]) if h[0] is not None else o; nn = np.array(h[1]) if h[0] is not None else np.array([0, 0, -1.]); L = P.rng.uniform(*length) * hk * (1.1 - .35 * abs(f)); m = 15; rad = P.rng.uniform(.0085, .0135) * hk; d = norm(nn * .9 + np.array([np.sin(an) * .25, -.5, 0])); pts = [p0 - nn * .012 * hk]
        for j in range(m - 1): d = norm(d + np.array([np.sin(j * .9 + i * 2.1) * .28, -.34, np.cos(j * .8 + i) * .10])); q = pts[-1] + d * L / (m - 1); g, gn, _, _ = P.tree.find_nearest(q); g, gn = np.array(g), np.array(gn); s_ = (q - g) @ gn; q = q + gn * max(0, rad * 1.1 - s_) if j > 1 else q; pts.append(q)
        pts = np.array(pts); t = np.linspace(0, 1, m); R_ = rad * np.interp(t, [0, .1, .55, .84, .90, .97, 1], [.9, 1, .96, .74, .82, .50, .05]); v, T, uv = tube(pts, R_, 8, .12, .85); rel = v - np.repeat(pts, 9, 0); up = norm(nn * [1, 0, 1]); bel = .5 + .5 * np.tanh(-(rel @ up) / rad * 2); cols = [P.bone(f'e{i}_{j + 1}', 'jaw' if j == 0 else f'e{i}_{j}', pts[[1, 5, 10][j]]) for j in range(3)]; W = np.zeros((len(v), len(BONES) + len(P.extra))); tt = np.repeat(t, 9) * 14; w3 = smooth(8.5, 11.5, tt); w2 = smooth(3.5, 6.5, tt) * (1 - w3); w1 = smooth(-.5, 1.5, tt) * (1 - w2 - w3); W[:, cols[0]], W[:, cols[1]], W[:, cols[2]] = w1, w2, w3; W[:, IDX['jaw']] = 1 - w1 - w2 - w3
        pt = part(P, f'eel{i}', 'oilskin', v, T, uv, np.array(color) * P.rng.uniform(.7, 1.5), W=W, lods=(0, 1) if i % 2 else (0, 1, 2)); pt.col[:, :3] *= (1 + bel * 1.4)[:, None]


def chain_arm(P, turns=6.5, tail=.80, color=(.060, .040, .028), link=.050):
    """Anchor chain sunk into the right arm, the loose end hanging from the fist on five bones."""
    r, k = P.rig, P.scale; lk = link * k; a, e, h = r.p['armR'], r.p['foreR'], r.p['handR']; path, rad = [], []; cum = [np.linalg.norm(e - a), np.linalg.norm(h - e)]; tot = sum(cum); m = int(turns * 26)
    for i in range(m):
        t = .10 + .93 * i / m; d = t * tot; c, ax = (a + (e - a) * d / cum[0], norm(e - a)) if d < cum[0] else (e + (h - e) * (d - cum[0]) / cum[1], norm(h - e)); u = norm(np.cross(ax, [0, 0, 1.])); w = np.cross(ax, u); an = i / 26 * 2 * np.pi; dr = u * np.cos(an) + w * np.sin(an); q = P.tree.ray_cast(c + dr * .3 * k, -dr, .3 * k); rr = .3 * k - q[3] if q[0] is not None else .05 * k; rr = min(rr, .085 * k); path.append(c + dr * (rr - lk * .02)); rad.append(dr)
    path, rad = np.array(path), np.array(rad)
    for _ in range(3): path[1:-1] = path[1:-1] * .5 + (path[2:] + path[:-2]) * .25
    from mathutils.kdtree import KDTree
    kd = KDTree(len(path)); [kd.insert(q, i) for i, q in enumerate(path)]; kd.balance(); arm = np.nonzero(P.BW[:, [IDX['armR'], IDX['foreR'], IDX['twistR']]].sum(1) > .4)[0]; ds = np.array([kd.find(q)[2] for q in P.B[arm]]) / k; swell = np.exp(-((ds - .030) / .012) ** 2); P.B[arm] += P.N[arm] * (swell * .011 * k)[:, None]; near = np.exp(-(ds / .026) ** 2)[:, None] # the flesh has closed over the chain: a ridge on both sides, rust and bruise between
    P.refresh(); P.tint[arm] = P.tint[arm] * (1 - near * .62) + near * .62 * np.array([.62, .44, .40])
    v, t, uv = chain(path, lk, lk * .165, 10, 6, radial=rad); nl = len(v) // (11 * 7); cen = v.reshape(nl, -1, 3).mean(1); W, _ = P.nearest(cen); W = np.repeat(W, 11 * 7, 0); n = fbm3(v, 30, 3, 7)[:, None]; pt = part(P, 'chain', 'metal', v, t, uv, (1, 1, 1), W=W, budget=3000); pt.col[:, :3] = np.array(color) * (.5 + n * 1.3)
    d = norm(r.p['f3R_1'] - h); p0 = h + d * .05 * k; n2 = 14; pts = np.array([p0 + d * tail * k * i / (n2 - 1) for i in range(n2)]); v, t, uv = chain(pts, lk, lk * .165, 10, 6); nl = len(v) // (11 * 7); cols = [P.bone(f'ch_{i + 1}', 'handR' if i == 0 else f'ch_{i}', p0 + d * tail * k * i / 5) for i in range(5)]; W = np.zeros((len(v), len(BONES) + len(P.extra)))
    for i in range(nl): s = (i + .5) / nl * 5; j = min(4, int(s)); W[i * 77:(i + 1) * 77, cols[j]] = 1
    n = fbm3(v, 30, 3, 8)[:, None]; pt = part(P, 'chaintail', 'metal', v, t, uv, (1, 1, 1), W=W, budget=1900); pt.col[:, :3] = np.array(color) * (.5 + n * 1.3)


def lathe(c, prof, n=28, ax=(1, 1), arc=.5):
    V, U = [], []
    for i, (r, y) in enumerate(prof):
        for j in range(n + 1): t = j / n * 2 * np.pi; V.append(c + np.array([np.sin(t) * r * ax[0], y, -np.cos(t) * r * ax[1]])); U.append([j / n * 2 * np.pi * r / arc, y / arc])
    return np.array(V), grid_tris(len(prof), n + 1), np.array(U)


def out_from(v, t, c):
    f = (np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]) * (v[t].mean(1) - c)).sum(); return t if f > 0 else t[:, ::-1]


def helmet(P, brass=(.15, .085, .035)):
    """Copper and brass standard dress: helmet with four barred windows, breastplate with its bolts, murky water inside."""
    r, k = P.rig, P.scale; e = (r.p['eyeL'] + r.p['eyeR']) / 2; c = np.array([0, e[1] - .008 * k, r.p['head'][2] - .006 * k]); R = .152 * k; lw = lambda v, bone: np.eye(len(BONES))[np.full(len(v), IDX[bone])]
    def add(name, v, t, uv, bone, col=brass, mat='metal', lods=(0, 1, 2), green=1.):
        n = fbm3(v, 16, 4, 31)[:, None]; g = smooth(.50, .72, n + .10 * (1 - norm(v - c)[:, 1:2])) * green; p = part(P, name, mat, v, t, uv, (1, 1, 1), W=lw(v, bone), lods=lods); p.col[:, :3] = np.array(col) * (.55 + n * .8) * (1 - g) + np.array([.035, .075, .060]) * g; return p
    hp = [(R * np.sin(a) * (1 if a < 1.9 else 1), R * np.cos(a) * 1.05) for a in np.linspace(.02, 2.45, 20)]; v, t, uv = lathe(c, hp, 36); wins = [np.array([0, .02, -1.]), np.array([-1, .02, -.12]), np.array([1, .02, -.12]), np.array([0, .78, -.66])]; rw = [.058 * k, .050 * k, .050 * k, .040 * k]; d = norm(v - c); cut = np.zeros(len(v), bool)
    for w, q in zip(wins, rw): cut |= np.arccos(np.clip(d @ norm(w), -1, 1)) < q / R * .93
    t = t[~cut[t].all(1)]; add('helm', v, out_from(v, t, c), uv, 'head')
    for w, q in zip(wins, rw):
        w = norm(w); u = norm(np.cross([0, 1, 0.], w)) if abs(w[1]) < .9 else np.array([1., 0, 0]); z = np.cross(w, u); cc = c + w * np.sqrt(R * R - q * q); ring = np.array([cc + (u * np.cos(a) + z * np.sin(a)) * q for a in np.linspace(0, 2 * np.pi, 25)]); v, t, uv = tube(ring, .0085 * k, 8); add('rim', v, t, uv, 'head', np.array(brass) * 1.2, green=.6)
        for s_ in (-.36, .36): x = np.sqrt(1 - s_ * s_) * q; v, t, uv = tube(np.array([cc + w * .013 * k + u * s_ * q + z * y for y in (-x, 0, x)]), .0032 * k, 5); add('bar', v, t, uv, 'head', lods=(0, 1)); v, t, uv = tube(np.array([cc + w * .013 * k + z * s_ * q + u * y for y in (-x, 0, x)]), .0032 * k, 5); add('bar', v, t, uv, 'head', lods=(0, 1))
    v, t, uv = lathe(c, [(R * .955 * np.sin(a), R * .955 * np.cos(a)) for a in np.linspace(.02, 3.1, 13)], 20); g = part(P, 'water', 'glass', v, out_from(v, t, c), uv, (.050, .075, .062), W=lw(v, 'head'), lods=(0, 1, 2)); g.ao = False
    nk = np.array([0, c[1] - R * .86, c[2] + .004 * k]); v, t, uv = lathe(nk, [(R * .74, .034 * k), (R * .80, .026 * k), (R * .80, -.004 * k), (R * .95, -.010 * k), (R * .98, -.026 * k), (R * 1.24, -.052 * k), (R * 1.52, -.092 * k), (R * 1.62, -.140 * k), (R * 1.60, -.146 * k), (R * 1.3, -.13 * k)], 32, (1.06, .82)); add('breast', v, out_from(v, t, nk - [0, .2, 0]), uv, 'chest')
    for i in range(12): a = (i + .5) / 12 * 2 * np.pi; q = nk + np.array([np.sin(a) * R * 1.50 * 1.06, -.088 * k, -np.cos(a) * R * 1.50 * .82]); v, t, uv = lathe(q, [(.0095 * k, -.01), (.0095 * k, .008 * k), (.006 * k, .012 * k), (.0005, .0125 * k)], 6); add('bolt', v, out_from(v, t, q), uv, 'chest', lods=(0,))
    hose = np.array([c + np.array(x) * k for x in ((.03, .07, .135), (.05, .10, .20), (.08, .02, .27), (.10, -.14, .27), (.09, -.34, .24), (.12, -.52, .25))]); s_ = np.linspace(0, 1, 26); hose = np.stack([np.interp(s_, np.linspace(0, 1, 6), hose[:, i]) for i in range(3)], 1)
    for _ in range(4): hose[1:-1] = hose[1:-1] * .5 + (hose[2:] + hose[:-2]) * .25
    v, t, uv = tube(hose, .012 * k * (1 + .06 * np.sin(np.arange(26) * 2.2)), 8); W = lw(v, 'chest'); q = smooth(c[1] - .1 * k, c[1] + .02 * k, v[:, 1]); W[:, IDX['chest']] = 1 - q; W[:, IDX['head']] = q; part(P, 'hose', 'oilskin', v, t, uv, (.03, .03, .028), W=W, lods=(0, 1))
    for z in (-1, 1): # lead weights, front and back
        q = P.solid().ray_cast((0, r.p['chest'][1] + .02 * k, z * .8), (0, 0, -z), 1.); p = np.array(q[0]); box(P, p + np.array([0, -.03 * k, z * .018 * k]), np.array([.078, .070, .020]) * k, (.055, .058, .060), name='lead', mat='metal', bone='chest', lods=(0, 1, 2))


def barnacle(c, n, r, h, rng):
    """One small volcano of plates with a dark mouth."""
    u = norm(np.cross(n, [.3, .8, .5])); w = np.cross(n, u); V = []; m = 9; j = rng.uniform(.85, 1.15, m)
    for rr, y in ((1, -.15), (.82, .45), (.50, 1), (.36, .96), (.24, .35), (.01, .25)): V += [c + (u * np.cos(a) + w * np.sin(a)) * r * rr * q + n * h * y for a, q in zip(np.arange(m) / m * 2 * np.pi, j)]
    V = np.array(V); T = grid_tris(6, m, True); T = out_from(V, T[:m * 4], c - n * h) if False else T; f = (np.cross(V[T[:m * 2, 1]] - V[T[:m * 2, 0]], V[T[:m * 2, 2]] - V[T[:m * 2, 0]]) * (V[T[:m * 2]].mean(1) - c)).sum(); T = T if f > 0 else T[:, ::-1]; col = np.repeat([.8, .9, 1, .5, .12, .04], m); return V, T, V[:, :2] / .1, col


def barnacles(P, color=(.20, .195, .17), patches=()):
    """Where the fingernails were. patches: [(bind point, radius, count)] for shoulders and brow."""
    r, k = P.rig, P.scale; V, T, U, C, W, o = [], [], [], [], [], 0
    def put(c, n, rr, h, w):
        nonlocal o; v, t, u, q = barnacle(c, n, rr, h, P.rng); V.append(v); T.append(t + o); U.append(u); C.append(np.outer(q, color) * P.rng.uniform(.8, 1.2)); W.append(np.repeat(w[None], len(v), 0)); o += len(v)
    for s in S:
        palm = norm(np.cross(r.p[f'f2{s}_1'] - r.p['hand' + s], r.p[f'f5{s}_1'] - r.p['hand' + s])); palm = palm if s == 'R' else -palm
        q, nn, _, _ = P.tree.find_nearest(r.p[f'f3{s}_1'] + palm * .05); palm = palm if np.array(nn) @ palm > 0 else -palm; back = palm if P.N[np.argmin(np.linalg.norm(P.B - (r.p[f'f3{s}_1'] + palm * .03), axis=1))] @ palm > 0 else -palm
        for f in range(1, 6):
            tip, j = r.tip[f'f{f}{s}'], r.p[f'f{f}{s}_3']; d = norm(tip - j); w = np.zeros(len(BONES)); w[IDX[f'f{f}{s}_3']] = 1
            for a, b, R_, h in ((.80, 0, .0062, .0085), (.52, .35, .0042, .0052), (.60, -.45, .0036, .0045)): x = j + (tip - j) * a + np.cross(d, back) * .004 * b; h_ = P.tree.ray_cast(x + back * .03, -back, .05); c = np.array(h_[0]) if h_[0] is not None else x; put(c, norm(back + d * .55), R_ * k * (1.15 if f == 1 else 1), h * k, w)
    for c, R_, n in patches:
        for _ in range(n): q = np.asarray(c) + P.rng.normal(0, R_, 3); g, gn, ix, _ = P.tree.find_nearest(q); g, gn = np.array(g), np.array(gn); w, _ = P.nearest(g[None]); z = P.rng.uniform(.5, 1.3); put(g, gn, .0060 * k * z, .0052 * k * z, w[0])
    v = np.concatenate(V); p = part(P, 'barnacles', 'skin_shell', v, np.concatenate(T), np.concatenate(U), (1, 1, 1), W=np.concatenate(W), lods=(0, 1)); p.mat = 'oilskin'; p.col[:, :3] = np.concatenate(C)


def fish(P, spots, color=(.40, .44, .43)):
    """Small fish, each on its own bone in the belly."""
    for i, (c, L, yaw) in enumerate(spots):
        c = np.asarray(c, float); s = np.linspace(0, 1, 9); R_ = L * np.interp(s, [0, .08, .32, .62, .84, .87, 1], [.02, .09, .16, .10, .025, .03, .11]); ax = np.array([np.sin(yaw), .1, -np.cos(yaw)]); pts = np.array([c + ax * (.5 - x) * L for x in s]); v, t, uv = tube(pts, R_, 8, .1); rel = v - np.repeat(pts, 9, 0); side = norm(np.cross(ax, [0, 1, 0])); v = v - np.outer(rel @ side, side) * np.repeat(np.interp(s, [0, .3, .84, 1], [.4, .45, .5, .92]), 9)[:, None]; col = P.bone(f'fish_{i + 1}', 'spine', P.rig.p['spine'] + [0, 0, -.045]); W = P.one(len(v), col); p = part(P, f'fish{i}', 'oilskin', v, t, uv, color, W=W, lods=(0, 1)); p.ao = False; p.col[:, :3] *= (1 - .80 * smooth(0, L * .1, rel[:, 1]))[:, None]


def float_hair(P, color, n=300, length=(.24, .46), group=6):
    """Hair that hangs in water that is not there. Neighbouring strands read the same slow current, so they drift in locks: back off the face, then up."""
    r, k = P.rig, P.scale; h = scalp_line(P, P.B, .062, .012, -.052); hd = r.p['head']; top = P.B[P.headw > .5][:, 1].max(); cr = np.array([0, top - .07 * k, hd[2] + .02]); on = np.nonzero((P.headw > .5) & (h > .002) & ~P.ear)[0]; cols, dirs = [], []
    for i in range(group): a = i / group * 2 * np.pi + .3; d = norm(np.array([np.sin(a) * .6, .55, .45 - np.cos(a) * .40])); dirs.append(d); cols.append([P.bone(f'hr{i}_{j + 1}', 'head' if j == 0 else f'hr{i}_{j}', cr + d * (.085 + .11 * j) * k) for j in range(3)])
    st = Strips(); dirs = np.array(dirs); m = 13; cur = lambda q, f, sd: np.array([noise3(q[None], f, sd + c)[0] - .5 for c in (0, 7, 13)]) * 2
    for c in range(n):
        v = P.rng.choice(on); p, nn = P.B[v].copy(), P.N[v]; L = P.rng.uniform(*length) * k; step = L / (m - 1); back = np.array([np.sign(p[0]) * .55, -.10, .9]); d = norm(back - nn * (back @ nn) + nn * .22); pts = [p - nn * .002]; off = P.rng.normal(0, .05, 3)
        for j in range(m - 1):
            f = j / (m - 1); q = pts[-1]; flow = norm(np.array([0, .30 - .15 * f, .16]) + norm(q - cr) * .42 * (1 - f) + cur(q, 6.5, 21) * (.7 + 1.9 * f) + cur(q, 12, 51) * 1.1 * f + off); d = norm(d * (1 - .26 - .20 * f) + flow * (.26 + .20 * f)); q = q + d * step; near, n2, _, dist = P.tree.find_nearest(q); gap = (q - np.array(near)) @ np.array(n2)
            if gap < .005 * k: q = np.array(near) + np.array(n2) * .005 * k
            pts.append(q)
        t = np.linspace(0, 1, m); pts = np.array(pts); nr = norm(norm(pts - cr) + np.array([0, 0, -.25])); st.add(pts, nr, P.rng.uniform(.0035, .0085) * k * np.minimum(1, t * 5 + .25) * (1 - t ** 1.7 * .90), np.array(color) * P.rng.uniform(.6, 1.5), lift=.12, u0=P.rng.uniform(0, 1))
    def W(V):
        q = V - cr; dist = np.linalg.norm(q, axis=1); w = np.maximum(0, norm(q) @ dirs.T) ** 6 + 1e-6; w /= w.sum(1, keepdims=True); o = np.zeros((len(V), len(BONES) + len(P.extra))); a = smooth(.085 * k, .14 * k, dist); b = smooth(.17 * k, .22 * k, dist); c_ = smooth(.25 * k, .30 * k, dist); o[:, IDX['head']] = 1 - a
        for i in range(group): o[:, cols[i][0]] = w[:, i] * a * (1 - b); o[:, cols[i][1]] = w[:, i] * b * (1 - c_); o[:, cols[i][2]] = w[:, i] * c_
        return o
    st.part(P, 'hair', (0, 1), W=W, budget=9000)


def lose_fingers(P, s='L', which=(4, 5), at=2):
    """Old stumps: the finger ends just past a joint."""
    for f in which:
        j = P.rig.p[f'f{f}{s}_{at}']; tip = P.rig.tip[f'f{f}{s}']; d = norm(tip - j); W = sum(P.BW[:, IDX[f'f{f}{s}_{q}']] for q in range(at, 4)) + P.BW[:, IDX[f'f{f}{s}_{at - 1}']] * .5; m = np.nonzero(W > .45)[0]; x = P.B[m] - j; a = x @ d; pp = x - a[:, None] * d; L = a.max(); q = np.maximum(a, 0); P.B[m] = j + d * np.where(a > 0, .0075 * (1 - np.exp(-q / .0075)), a)[:, None] + pp * np.where(a > 0, np.sqrt(np.clip(1 - (q / L) ** .8, .004, 1)), 1)[:, None]


def crab(P, color=(.058, .047, .034), size=1.):
    """The thing that wears him. Built standing (its bones sit on the root): body c0_1, legs c1..c8, claws kL, kR."""
    R = P.rng; ctr = np.array([0, .36, .02]) * size; c0 = P.bone('c0_1', None, ctr); nb = lambda W, *c: W
    def shell(v, t, uv, W, name, col=1., lods=(0, 1, 2)):
        p = part(P, name, 'shell', v, t, uv, (1, 1, 1), W=W, lods=lods); n = fbm3(v, 9, 4, 41)[:, None]; n2 = fbm3(v, 40, 2, 42)[:, None]; silt = smooth(.50, .68, fbm3(v, 22, 4, 43))[:, None]; p.col[:, :3] = np.array(color) * (.45 + n * 1.1) * (.8 + n2 * .5) * (.3 + .7 * np.array(col)) * (1 - silt) + np.array([.095, .092, .080]) * silt; p.ao = False; return p
    a, b, h = .27 * size, .20 * size, .095 * size; rows, cols = 15, 32; V, U = [], []
    for i in range(rows):
        f = i / (rows - 1) * np.pi; 
        for j in range(cols + 1):
            t = j / cols * 2 * np.pi; y = np.cos(f); r = np.sin(f) ** .55; sc = 1 + .035 * np.sin(t * 11) * (abs(y) < .4); x = np.array([np.sin(t) * a * r * sc, (h if y > 0 else h * .55) * y, -np.cos(t) * b * r * sc * (1 + .15 * np.cos(t))]); bump = .010 * size * (worley3(x[None] + 5, 22, 3)[0] if False else fbm3(x[None], 28, 3, 44)[0]) * max(0, y); x = x + np.array([0, bump * 2, 0]); V.append(ctr + x); U.append([t * .15, f * .2])
    V = np.array(V); T = out_from(V, grid_tris(rows, cols + 1), ctr); shell(V, T, np.array(U), P.one(len(V), c0), 'crabshell')
    for s in (-1, 1): e0 = ctr + np.array([s * .05, .03, -.185]) * size; v, t, uv = tube(np.array([e0, e0 + np.array([s * .01, .045, -.02]) * size, e0 + np.array([s * .012, .060, -.024]) * size]), np.array([.006, .0055, .009]) * size, 7); shell(v, t, uv, P.one(len(v), c0), 'crabeye', .25, (0, 1))
    def limb(path, rad, col, bones):
        v, t, uv = tube(np.array(path), np.array(rad), 8, .2, .8); return v, t, uv
    for i in range(1, 9):
        sd = 1 if i < 5 else -1; q = (i - 1) % 4; az = np.radians([-38, -8, 20, 46][q]); d = np.array([sd * np.cos(az), 0, np.sin(az)]); p0 = ctr + np.array([d[0] * a * .86, -.02 * size, d[2] * b * .9]); L1, L2 = .24 * size * [1, 1.08, 1.05, .9][q], .40 * size * [1, 1.06, 1.04, .9][q]; kn = p0 + d * L1 * .88 + np.array([0, L1 * .52, 0]); ft = np.array([kn[0] + d[0] * L2 * .52, .004, kn[2] + d[2] * L2 * .52]); b1 = P.bone(f'c{i}_1', 'c0_1', p0); b2 = P.bone(f'c{i}_2', f'c{i}_1', kn)
        v, t, uv = tube(np.array([p0 - d * .03, p0 + d * .02, p0 + (kn - p0) * .5, p0 + (kn - p0) * .88, kn]), np.array([.018, .022, .026, .022, .019]) * size, 8, .2, .75); shell(v, t, uv, P.one(len(v), b1), f'leg{i}a')
        md = kn + (ft - kn) * .45 + np.array([d[0], 0, d[2]]) * .018 * size; v, t, uv = tube(np.array([kn + norm(kn - ft) * .010, kn, kn + (md - kn) * .5, md, md + (ft - md) * .12, md + (ft - md) * .6, ft]), np.array([.012, .019, .019, .013, .015, .009, .0015]) * size, 8, .2, .75); shell(v, t, uv, P.one(len(v), b2), f'leg{i}b')
    for s, sd in (('L', -1), ('R', 1)): # claws: forearm, thick hand, one moving finger
        p0 = ctr + np.array([sd * .15, -.01, -.16]) * size; el = p0 + np.array([sd * .13, .03, -.13]) * size; wr = el + np.array([-sd * .05, .0, -.15]) * size; g = 1.25 if s == 'R' else 1.; b1 = P.bone(f'k{s}_1', 'c0_1', p0); b2 = P.bone(f'k{s}_2', f'k{s}_1', wr + np.array([sd * .012, 0, -.075 * g]) * size)
        v, t, uv = tube(np.array([p0, p0 + (el - p0) * .5, el, el + (wr - el) * .4, wr]), np.array([.022, .030, .027, .030, .018]) * size, 9, .2); shell(v, t, uv, P.one(len(v), b1), 'arm' + s)
        z = np.array([-sd * .10, 0, -1.]); z = norm(z); hp = wr + z * np.array([0, .02, .05, .09, .13, .17, .20])[:, None] * size * g; hp[:, 0] += -sd * np.array([0, .004, .010, .014, .018, .012, .0]) * size; v, t, uv = tube(hp, np.array([.018, .036, .048, .044, .024, .014, .002]) * size * g, 10, .2, .62); shell(v, t, uv, P.one(len(v), b1), 'claw' + s)
        q0 = wr + np.array([sd * .018, 0, -.070 * g]) * size; fp = q0 + z * np.array([0, .03, .065, .10, .125])[:, None] * size * g; fp[:, 0] += sd * np.array([.0, .012, .016, .008, -.008]) * size; v, t, uv = tube(fp, np.array([.015, .020, .015, .010, .0015]) * size * g, 8, .2, .7); shell(v, t, uv, P.one(len(v), b2), 'pinch' + s)


def fist_button(P, s='L', color=(.767, .462, .0116), r_=.0115):
    """The coat button he tore off somebody. Lies in the palm; the closed fingers show its edge."""
    r, k = P.rig, P.scale; h = r.p['hand' + s]; kn = (r.p[f'f2{s}_1'] + r.p[f'f3{s}_1']) / 2; d = norm(kn - h); ac = norm(r.p[f'f2{s}_1'] - r.p[f'f5{s}_1']); pn = np.cross(d, ac); c0 = h + (kn - h) * .80; q = P.tree.ray_cast(c0 + pn * .08, -pn, .12); q2 = P.tree.ray_cast(c0 - pn * .08, pn, .12); thumb = r.tip[f'f1{s}'] - c0; pn = pn if thumb @ pn > 0 else -pn; q = P.tree.ray_cast(c0 + pn * .08, -pn, .12); c = np.array(q[0]) + pn * .0035 if q[0] is not None else c0 + pn * .012; V, T = [], []
    for rr, z in ((.0, -.002), (1, -.002), (1.06, .0), (1, .002), (.80, .0024), (.68, .0014), (0, .0014)): V += [c + (d * np.cos(a) + ac * np.sin(a)) * r_ * k * rr + pn * z * k for a in np.arange(14) / 14 * 2 * np.pi]
    V = np.array(V); T = grid_tris(7, 14, True); part(P, 'button', 'oilskin', V, out_from(V, T, c), V[:, :2] / .5, color, bone='hand' + s, lods=(0,))


def jackets(P, n=6, color=(.150, .150, .138)):
    """Six canvas and cork life jackets in a heap beside her, their straps still looped over the arm. One bone on the ground: the code lays it at her side.
    Each is two panels of three stuffed blocks, split down the front, with a neck hole."""
    b = P.bone('lj1', None, [0, 0, 0]); rng = P.rng
    for i in range(n):
        nu, nv = 17, 19; y0 = .040 + i * .050; yaw = rng.uniform(-.6, .6) + (np.pi if i % 2 else 0); off = np.array([rng.uniform(-.05, .05), 0, rng.uniform(-.06, .06)]); tilt = rng.uniform(-.14, .14, 2); droop = rng.uniform(.3, .6); V = []; C = []
        for sgn in (1, -1):
            for a in range(nu):
                for c in range(nv):
                    u, v = a / (nu - 1) * 2 - 1, c / (nv - 1) * 2 - 1; x, z = u * .155, v * .215; pad = abs(np.sin((u + 1) * np.pi)) ** .45 * abs(np.sin((v + 1) * np.pi * 1.5)) ** .45; neck = smooth(.34, .22, np.hypot(u, (v - .35) * 1.3)); split = smooth(.05, .0, abs(u)) * (v < .35); edge = max(abs(u), abs(v)); rim = 1 - smooth(.90, 1., edge); th = (.006 + .030 * pad * rim) * (1 - neck) + .001; x *= 1 - .07 * (1 - abs(np.sin((v + 1) * np.pi * 1.5)) ** .5) * abs(u); V.append([x, sgn * th - droop * .06 * (u * u + v * v * .6), z]); C.append(.30 + .70 * (pad * rim) ** .6 * (1 - neck) * (1 - split * .7))
        V = np.array(V); R = np.array([[np.cos(yaw), 0, np.sin(yaw)], [0, 1, 0], [-np.sin(yaw), 0, np.cos(yaw)]]); V[:, 1] += V[:, 0] * tilt[0] + V[:, 2] * tilt[1]; V = V @ R.T + off + [0, y0, 0]; V[:, 1] = np.maximum(V[:, 1], .003); m = nu * nv; g = grid_tris(nu, nv); keep = np.array([np.hypot(u, (v - .35) * 1.3) > .24 for u in np.linspace(-1, 1, nu) for v in np.linspace(-1, 1, nv)]); g = g[keep[g].any(1)]; T = np.concatenate([g, g[:, ::-1] + m]); nn = np.cross(V[g[:, 1]] - V[g[:, 0]], V[g[:, 2]] - V[g[:, 0]])[:, 1].mean(); T = T if nn > 0 else T[:, ::-1]; uv = np.tile(np.stack(np.meshgrid(np.arange(nu) * .05, np.arange(nv) * .06, indexing='ij'), -1).reshape(-1, 2), (2, 1)); p = part(P, f'jacket{i}', 'cloth', V, T, uv, np.array(color) * rng.uniform(.75, 1.2), W=P.one(len(V), b), lods=(0, 1), budget=900); p.ao = False; p.col[:, 3] = np.array(C) * np.repeat([1, .35], m); p.col[:, :3] *= (.55 + .8 * fbm3(V + i, 14, 3, 5))[:, None]
        t = np.linspace(0, 2 * np.pi, 22); loop = np.stack([.07 * np.cos(t) + off[0] - .08, y0 + .022 + .012 * np.sin(t * 2 + i), .15 * np.sin(t) * (1 - .3 * np.cos(t)) + off[2]], 1); v, tt, uu = tube(loop, .0055, 5, .1, .35); p = part(P, f'jstrap{i}', 'cloth', v, tt, uu, (.10, .095, .08), W=P.one(len(v), b), lods=(0,)); p.ao = False
    a0, a1 = P.rig.p['foreL'], P.rig.p['handL']; ax = norm(a1 - a0); u = norm(np.cross(ax, [0, 0, 1.])); w = np.cross(ax, u); tree = P.solid()
    for i in range(n): c = a0 + (a1 - a0) * (.22 + .09 * i); ring = [];  [ring.append(c + d * ((.2 - h[3]) + .004 if (h := tree.ray_cast(c + d * .2, -d, .2))[0] is not None else .05) + ax * .006 * np.sin(t * 2 + i)) for t in np.linspace(0, 2 * np.pi, 19) for d in [u * np.cos(t) + w * np.sin(t)]]; v, tt, uu = tube(np.array(ring), .0055, 5, .1, .6); part(P, f'loop{i}', 'cloth', v, tt, uu, (.10, .095, .08), lods=(0, 1))
