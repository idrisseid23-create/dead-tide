"""Wet hair as flat clumps pressed to the head, brows, lashes, weed. All one material ('hair'), coloured per point."""
import numpy as np
from human_core import norm, smooth, noise3
from human_rig import IDX, BONES
from human_person import Part


def scalp_line(P, pts, front=.060, side=.012, nape=-.052):
    """How far each point is above the hairline (metres)."""
    r = P.rig; k = P.scale; e = (r.p['eyeL'] + r.p['eyeR']) / 2; c = e + np.array([0, 0, .085 * k]); d = pts - c; a = np.degrees(np.arctan2(np.abs(d[:, 0]), -d[:, 2])); hs = P.headk * k
    line = np.interp(a, [0, 22, 38, 52, 68, 80, 96, 112, 130, 180], [front, front + .002, front - .010, front - .022, side, side - .006, side + .010, nape + .03, nape, nape - .004]) * hs; return (pts[:, 1] - e[1]) - line


class Strips:
    """Collects tapered ribbons with a raised middle."""
    def __init__(self): self.V, self.T, self.U, self.C, self.o = [], [], [], [], 0

    def add(self, pts, nrm, width, col, lift=.3, vlen=.07, u0=0., tipcol=None):
        m = len(pts); pts = np.asarray(pts); t = norm(np.gradient(pts, axis=0)); s = norm(np.cross(t, nrm)); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]); width = np.broadcast_to(width, (m,))
        for i in range(m):
            w = width[i]; c = np.array(col) * (1 if tipcol is None else 1); f = i / (m - 1)
            self.V += [pts[i] - s[i] * w / 2, pts[i] + nrm[i] * w * lift, pts[i] + s[i] * w / 2]; uw = w / .045
            self.U += [[u0, L[i] / vlen], [u0 + uw / 2, L[i] / vlen], [u0 + uw, L[i] / vlen]]; cc = np.array(c) if tipcol is None else np.array(c) * (1 - f) + np.array(tipcol) * f; self.C += [[*(cc * .6), .55], [*cc, 1], [*(cc * .6), .55]]
        for i in range(m - 1):
            a = self.o + i * 3
            for k in (0, 1): self.T += [[a + k, a + k + 1, a + k + 4], [a + k, a + k + 4, a + k + 3]]
        self.o += m * 3

    def part(self, P, name, lods, W=None, budget=None, group=None, morph=False, mat='hair', near=None):
        V = np.array(self.V); w, ids = (near or P.nearest)(V) if W is None else (W(V), None); p = Part(name, mat, V, self.T, np.array(self.U), w, np.array(self.C), lods=lods, group=group, budget=budget, ao=False)
        # make sure faces point outward: flip by comparing with the body normal
        if ids is not None:
            n = np.cross(V[p.tri[:, 1]] - V[p.tri[:, 0]], V[p.tri[:, 2]] - V[p.tri[:, 0]]); f = (n * P.N[ids[p.tri[:, 0]]]).sum(1) < 0; p.tri[f] = p.tri[f][:, ::-1]; from human_person import tri_normals; p.n = tri_normals(V, p.tri)
            if morph: p.morph = {k: d[:len(P.B)][ids] for k, d in P.morphs.items()}
        P.parts.append(p); return p


def walk(tree, p, d, length, n, lift, grav=(0, -1, 0), stick=1., wob=None):
    """Follows the surface from p, pulled along d then by gravity."""
    step = length / (n - 1); pts, nr = [], []; p = np.array(p, float); g = np.array(grav, float); q, nn, _, _ = tree.find_nearest(p); nn = np.array(nn)
    for i in range(n):
        f = i / (n - 1); pts.append(p + nn * (lift * (1 - f * .65))); nr.append(nn.copy()); d = norm(d * .72 + g * .28 + (wob[i] if wob is not None else 0)); t = d - nn * (d @ nn); t = norm(t) if np.linalg.norm(t) > .05 else d; p2 = p + t * step; q, n2, _, dist = tree.find_nearest(p2)
        q, n2 = np.array(q), np.array(n2)
        if dist < step * 1.6 * stick: p = q; nn = norm(nn * .4 + n2 * .6)
        else: p = p2 + g * step * .15
        d = t
    return np.array(pts), np.array(nr)


def hair(P, color=(.030, .026, .022), length=(.05, .09), count=150, front=.060, width=(.0035, .0085), part_side=.25, fringe=.5, lods=True, group=None, side=.012, nape=-.052, cap=.0035, grey=0., bald=0., spread=1., back=0.):
    """Scalp cap plus clumps. Also darkens the scalp skin under it."""
    rng = P.rng; h = scalp_line(P, P.B, front, side, nape); on = (P.headw > .5) & (h > 0) & (np.abs(P.B[:, 0]) < .085 * P.scale * P.headk + .002); inear = (P.headw > .5) & P.ear; on &= ~inear; top = P.B[P.headw > .5][:, 1].max(); crown = np.array([0, top, P.rig.p['head'][2] + .035 * P.scale])
    if bald: on &= ~(np.linalg.norm((P.B - crown - [0, 0, -.02]) * [1, .6, 1], axis=1) < bald)
    col = np.array(color); k = smooth(-.004, .006, h + (noise3(P.B, 260, 5) - .5) * .008) * on; P.tint = P.tint * (1 - k[:, None] * .78) + k[:, None] * .78 * np.array(color) * 3.0
    keep = on[P.q].all(1); q = P.q[keep]; ids, inv = np.unique(q, return_inverse=True); q = inv.reshape(q.shape); v = P.B[ids]; lift = cap * smooth(0, .018, h[ids]); ridge = np.arctan2(v[:, 0], -(v[:, 2] - crown[2])); lift = lift * (.55 + .9 * np.abs(np.sin(ridge * 17 + noise3(v, 60, 11) * 5)) * smooth(0, .03, np.hypot(v[:, 0], v[:, 2] - crown[2]))); d = v - crown; az = np.arctan2(d[:, 0], -d[:, 2]); pol = np.linalg.norm(d, axis=1); cy = crown[1] - .085 * P.headk * P.scale; roll = np.arctan2(v[:, 0], v[:, 1] - cy); uv = np.stack([roll * .085 / .045, np.arctan2(v[:, 2] - crown[2], np.hypot(v[:, 0], v[:, 1] - cy)) * .09 / .07], 1)
    # split where the angle wraps at the back of the head
    from human_person import corners; from human_raster import tris
    cu = uv[q].copy(); span = cu[..., 0].max(1) - cu[..., 0].min(1) > 5; per = 2 * np.pi * .085 / .045; m = span[:, None] & (cu[..., 0] < 0); cu[..., 0][m] += per; i, u, _, cq = corners(v, q, cu); gcol = np.repeat(np.append(col * .8, 1)[None], len(i), 0); gcol[:, :3] *= (.75 + .5 * noise3(v[i], 90, 7))[:, None]
    P.parts.append(Part('haircap', 'hair', v[i] + P.N[ids][i] * lift[i][:, None], tris(cq), u, P.BW[ids][i], gcol, lods=(0, 1, 2), group=group))
    cand = np.nonzero(on & (h > .002))[0]; wts = 1 / (1 + 30 * np.maximum(h[cand] - .05, 0)); wts *= 1 + fringe * 3 * (P.B[cand, 2] < P.rig.p['head'][2] - .05 * P.scale) * (h[cand] < .03); wts /= wts.sum(); st, st1 = Strips(), Strips()
    for c in range(count):
        i = rng.choice(cand, p=wts); p = P.B[i] + rng.normal(0, .002, 3); out = P.B[i] - crown - np.array([part_side * .03, 0, 0]); out[1] *= .4; d = norm(out + rng.normal(0, .009 * spread, 3) + np.array([0, -.01, back * .05])); L = rng.uniform(*length) * (1.15 if h[i] > .03 else .85); n = 7 if L < .13 else 10 if L < .35 else int(L / .036); w0 = rng.uniform(*width)
        wob = np.cumsum(rng.normal(0, .035 * spread, (n, 3)), 0); up = rng.uniform(.0028, .0060) if rng.random() < .62 else rng.uniform(.007, .0135); pts, nr = walk(P.tree, p, d, L, n, up * P.headk * P.scale, wob=wob); rise = np.sin(np.linspace(0, 1, n) * np.pi * .8)[:, None] * nr * (up - .0028) * rng.uniform(0, .7); pts = pts + rise; pts[0] -= nr[0] * .0038; f = np.linspace(0, 1, n); w = w0 * np.minimum(1, f * 4 + .12) * (1 - f ** 1.6 * .88); cc = col * rng.uniform(.6, 1.5); cc = cc + (np.array([.30, .31, .30]) - cc) * (grey * rng.uniform(.3, 1)); st.add(pts, nr, w, cc, u0=rng.uniform(0, 1))
        if c % 3 == 0: st1.add(pts[::2], nr[::2], w[::2] * 1.9, cc, u0=rng.uniform(0, 1))
    if count: st.part(P, 'hair', (0,), group=group); st1.part(P, 'hair1', (1,), group=group)


def hang_hair(P, color, length=(.5, .8), count=190, front=.066, width=(.005, .013), part_x=.004, over=5, grey=.2, side=.012, nape=-.052, gap=(.003, .016)):
    """Long wet hair. Runs over the skull from a middle parting, then hangs straight down and is only ever pushed off the body, never glued to it.
    over: how many clumps fall across the face."""
    from mathutils.kdtree import KDTree
    rng = P.rng; k = P.scale * P.headk; h = scalp_line(P, P.B, front, side, nape); on = (P.headw > .5) & (h > .003) & ~P.ear & (np.abs(P.B[:, 0]) < .085 * k + .002); cand = np.nonzero(on)[0]; hz = P.rig.p['head'][2]; lim = abs(P.rig.p['armL'][0]) * .74; col = np.array(color); g = np.array([0, -1., 0]); st, st1 = Strips(), Strips()
    for c in range(count):
        face = c < over; i = rng.choice(cand if not face else cand[(h[cand] < .03) & (P.B[cand, 2] < hz - .05 * k) & (np.abs(P.B[cand, 0]) < .05 * k)]); p = P.B[i] + rng.normal(0, .002, 3); x = p[0] - part_x; sg = np.sign(x) or 1; zf = (p[2] - hz) / (.09 * k); d = norm(np.array([sg * (1.1 if not face else .25), -.15, (.35 + .5 * max(0, zf)) if not face else -.5])); L = rng.uniform(*length); n = max(8, int(L / .036)); step = L / (n - 1); up = rng.uniform(*gap) * k; w0 = rng.uniform(*width); wob = np.cumsum(rng.normal(0, .035, (n, 3)), 0) * [1, 0, 1]; pts, nr = [], []; nn = P.N[i].copy()
        for j in range(n):
            pts.append(p.copy()); nr.append(nn.copy()); t = d - nn * min(0, d @ nn); d = norm(t * .62 + g * .38 + wob[j] * .5); p = p + d * step; lay = up * min(1, j / 3 + .25)
            for _ in range(2):
                q, n2, _, dist = P.tree.find_nearest(p); q, n2 = np.array(q), np.array(n2); s = (p - q) @ n2
                if s < lay: p = q + n2 * lay
            if abs(p[0]) > lim: p[0] = np.sign(p[0]) * (lim + (abs(p[0]) - lim) * .25); d = norm(d * [0, 1, 1] + [0, 0, .5 * (1 if p[2] > hz - .01 else -1)]) # slides off the shoulder in front or behind, never along the arm
            flat = norm(np.array([p[0], 0, p[2] - hz]) + 1e-6); nn = norm(nn * .3 + (n2 if dist < .03 else flat) * .7)
        pts, nr = np.array(pts), np.array(nr); pts[0] -= nr[0] * (.003 + lay * .2); f = np.linspace(0, 1, n); w = w0 * np.minimum(1, f * 6 + .15) * (1 - f ** 2.2 * .85); cc = col * rng.uniform(.55, 1.5); cc = cc + (np.array([.30, .31, .30]) - cc) * (grey * rng.uniform(.2, 1)); u0 = rng.uniform(); st.add(pts, nr, w, cc, lift=.14, u0=u0)
        if c % 3 == 0: st1.add(pts[::2], nr[::2], w[::2] * 2.1, cc, lift=.14, u0=u0)
    arms = P.BW[:, [IDX[b + s] for b in ('arm', 'fore', 'hand') for s in 'LR']].sum(1); ok = np.nonzero(arms < .25)[0]; tree = KDTree(len(ok)); [tree.insert(P.B[j], n) for n, j in enumerate(ok)]; tree.balance(); near = lambda V: (lambda i: (P.BW[ok[i]], ok[i]))(np.array([tree.find(v)[1] for v in V]))
    st.part(P, 'hair', (0,), near=near); st1.part(P, 'hair1', (1,), near=near)


def brows(P, color=(.03, .026, .022), n=90, thick=1., group=None, morph=False, grey=0., up=0.):
    st = Strips(); r = P.rig; k = P.scale * P.headk; rng = P.rng
    for s, sg in (('L', -1), ('R', 1)):
        e = r.p['eye' + s]
        for i in range(n):
            f = (i + rng.uniform(-.4, .4)) / n; x = sg * (-.014 + .038 * f) * k; y = (.0175 + up + .0055 * np.sin(min(1, f * 1.25) * np.pi * .75) - .002 * f) * k + rng.normal(0, .0016 * thick) * k; o = e + np.array([x, y, -.05]); h = P.tree.ray_cast(o, (0, 0, 1))
            if h[0] is None: continue
            p = np.array(h[0]); nn = np.array(h[1]); d = norm(np.array([sg * (.5 + f), .75 - 1.25 * f + rng.normal(0, .2), 0])); L = rng.uniform(.005, .0085) * k; pts = np.array([p + d * L * t + nn * (.0003 + .0006 * t) for t in (0, .5, 1)]); pts = np.array([np.array(P.tree.find_nearest(a)[0]) + nn * (.0004 + .0005 * t) for a, t in zip(pts, (0, .5, 1))]); c = np.array(color) * rng.uniform(.7, 1.5); c = c + (.33 - c) * grey * rng.uniform(.4, 1); st.add(pts, np.repeat(nn[None], 3, 0), np.array([.0006, .0007, .0002]) * k * thick, c, lift=.15)
    st.part(P, 'brows', (0,), group=group, morph=morph)


def lashes(P, color=(.02, .018, .016), group=None):
    from human_uv import seam
    st = Strips(); k = P.scale * P.headk
    for s, isl, sg in (('L', 12941, -1), ('R', 5736, 1)):
        ids = seam(P.isl, 13336, isl); pts = P.B[ids]; e = P.rig.p['eye' + s]; mid = pts[:, 1].mean()
        for i, p in zip(ids, pts):
            if abs(p[0] - e[0]) > .0155 * k: continue
            upr = p[1] > e[1] - .0005 * k; dx = (p[0] - e[0]) * .22
            for j in range(3 if upr else 1): a = p + P.rng.normal(0, .0007, 3) * [1, .3, .3] + np.array([0, 0, -.0022]) * k; L = k * P.rng.uniform(.8, 1.15); st.add(np.array([a, a + np.array([dx * .5, -.0006 if upr else -.0006, -.0034]) * L, a + np.array([dx * 1.2, .0009 if upr else -.0022, -.0066 if upr else -.0046]) * L]), np.repeat(np.array([[0, 1., 0]]), 3, 0), np.array([.0006, .0005, .0001]) * k, color, lift=.05)
    st.part(P, 'lashes', (0,), group=group)


def weed(P, spots, lods=(0, 1), group=None, solid=None):
    """Kelp ribbons lying over the body. spots: [(start, direction, length, width)]."""
    st = Strips(); tree = solid or P.solid(); rng = P.rng
    for p, d, L, w in spots:
        n = max(6, int(L / .022)); wob = rng.normal(0, .22, (n, 3)); pts, nr = walk(tree, np.array(p, float), norm(np.array(d, float)), L, n, .004, wob=wob); f = np.linspace(0, 1, n); ww = w * np.minimum(1, f * 6 + .25) * (1 - f ** 3 * .8) * (1 + .25 * np.sin(f * 23 + rng.uniform(0, 6))); c = np.array([.022, .026, .012]) * rng.uniform(.7, 1.5); st.add(pts, nr, ww, c, lift=.12, vlen=.12, u0=rng.uniform(0, 1))
    return st.part(P, 'weed', lods, group=group)
