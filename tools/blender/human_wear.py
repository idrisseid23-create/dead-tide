"""Clothes: pick a region of the body, cut it clean, drape it, hem it, give it cloth coordinates."""
import numpy as np
from human_core import *
from human_rig import IDX, S, PARENT
from human_cloth import *
from human_person import Part, corners, tri_normals
from human_raster import tris
TILE = .5                                                      # metres of cloth per texture


class Piece:
    """A garment being cut: points, quads, uv per corner (metres), stripe coordinate per corner, weights."""
    def __init__(self, P, region, cuts=(), offset=.006, close=None):
        keep = region[P.q].all(1); self.P = P; ids, inv = np.unique(P.q[keep], return_inverse=True); q = inv.reshape(-1, 4)
        self.ids = ids; self.q = q; v = P.B[ids].copy(); raw = P.b.vt[P.t[keep]]; e3 = np.linalg.norm(v[q[:, 0]] - v[q[:, 1]], axis=1); e2 = np.linalg.norm(raw[:, 0] - raw[:, 1], axis=1); self.uv = raw * np.median(e3 / np.maximum(e2, 1e-9))
        if np.ndim(offset): offset = np.asarray(offset)[ids, None]
        self.a = {'v': v + P.N[ids] * offset, 'W': P.BW[ids].copy(), 'y': P.y[ids, None].copy(), 'arm': P.arm[ids, None].copy(), 'leg': P.leg[ids, None].copy(), 'pin': np.zeros((len(ids), 1))}; self.offset = float(np.mean(offset))
        for c in cuts: self.cut(*c)
        self.base = self.q.copy()

    @property
    def v(self): return self.a['v']

    def rim(self): return [np.array(l) for l in loops(self.q)]

    def cut(self, kind, at, wob=.0):
        """Snaps the open edge that is nearest to a given height ('y', standing) or sleeve/leg length ('arm','leg')."""
        P = self.P; done = set()
        def tuck(near, sd=None, d=None):                                        # points beyond or right at the line go back inside it, in order
            a = self.a[kind][:, 0]; side = (self.v[:, 0] < 0) == (sd == 'L') if sd else np.ones(len(a), bool); below = np.median(a[side & (a > -.9)]) < at; g = 1 if below else -1; rim = np.zeros(len(a), bool); rim[np.concatenate(self.rim())] = True; x = (at - a) * g; m = side & ~rim & (x < near) & (x > -near) & (a > -.9); nx = near * .18 + (x[m] + near) / (2 * near) * near * .82; da = (at - nx * g) - a[m]
            if kind == 'y': self.v[m, 1] += da
            else: self.v[m] += da[:, None] * d
            self.a[kind][m, 0] = at - nx * g
        for L in self.rim():
            f = self.a[kind][L, 0]
            if kind == 'y':
                if abs(np.median(f) - at) < .09 and 'y' not in done: done.add('y'); tuck(.045)
                if abs(np.median(f) - at) < .09: self.v[L, 1] += at + wob * np.sin(np.arange(len(L)) * .7) - f; self.a['y'][L, 0] = at
            elif np.median(f) > .05 and abs(np.median(f) - at) < .25:
                s = 'L' if self.v[L, 0].mean() < 0 else 'R'; d1, d2 = P.axis[kind + s]; d = d2 if at > 1 else d1; tuck(.13, s, d); self.v[L] += (at - f)[:, None] * d; self.a[kind][L, 0] = at

    def split_uv(self):
        """Corner values as a flat attribute, in step with the quads."""
        return self.uv

    def dense(self, n=1):
        for _ in range(n):
            a, q2 = subdivide(self.a, self.q); c = self.uv; m = [(c[:, i] + c[:, (i + 1) % 4]) / 2 for i in range(4)]; f = c.mean(1)
            self.uv = np.concatenate([np.stack([c[:, 0], m[0], f, m[3]], 1), np.stack([m[0], c[:, 1], m[1], f], 1), np.stack([f, m[1], c[:, 2], m[2]], 1), np.stack([m[3], f, m[2], c[:, 3]], 1)]); self.a, self.q = a, q2
        return self

    def skirt(self, to_y, rings=8, flare=.25, pick='low', wave=0., follow=1.):
        """Adds cloth below the lowest open edge: coat tails, dresses."""
        P = self.P; rim = [l for l in self.rim() if len(l) > 16]; L = min(rim, key=lambda l: self.v[l, 1].mean()); m = len(L); p0 = self.v[L].copy(); W0 = self.a['W'][L]; c = p0.mean(0); y0 = p0[:, 1].mean(); to_y = to_y - P.rig.q['hips'][1] + P.rig.p['hips'][1]; ln = y0 - to_y; out = norm((p0 - c) * [1, 0, 1]); seg = np.linalg.norm(np.roll(p0, -1, 0) - p0, axis=1); arc = np.concatenate([[0], np.cumsum(seg)]); prev = L; n0 = len(self.v)
        left = smooth(.05, -.05, p0[:, 0] - c[0])[:, None]; tl, tr = np.zeros_like(W0), np.zeros_like(W0); tl[:, IDX['thighL']] = 1; tr[:, IDX['thighR']] = 1; leg = left * tl + (1 - left) * tr; an = np.arctan2(out[:, 0], -out[:, 2])
        add = {k: [] for k in self.a}; Q, U = [], []
        for r in range(1, rings + 1):
            f = r / rings; p = p0.copy(); p[:, 1] = p0[:, 1] * (1 - f) + to_y * f; p += out * (flare * ln * f * (1 + wave * np.sin(an * 9 + 1)))[:, None]; kn = P.rig.p['shinL'][1]; sh = smooth(kn + .03 * P.scale, kn - .10 * P.scale, p[:, 1])[:, None]; low = leg.copy(); low[:, IDX['shinL']] = leg[:, IDX['thighL']]; low[:, IDX['shinR']] = leg[:, IDX['thighR']]; low[:, IDX['thighL']] = low[:, IDX['thighR']] = 0; k = np.clip(f * 2.6 + .25, 0, 1) * follow; W = W0 * (1 - k) + (leg * (1 - sh) + low * sh) * k; W /= W.sum(1, keepdims=True); ids = n0 + (r - 1) * m + np.arange(m)
            for kk in add: add[kk].append(p if kk == 'v' else W if kk == 'W' else (self.a['y'][L] - ln * f if kk == 'y' else np.full((m, 1), -1.)))
            a, b = prev, np.roll(prev, -1); Q.append(np.stack([a, b, np.roll(ids, -1), ids], 1)); y1, y2 = -(r - 1) / rings * ln, -f * ln; U.append(np.stack([np.stack([arc[:-1], np.full(m, y1)], 1), np.stack([arc[1:], np.full(m, y1)], 1), np.stack([arc[1:], np.full(m, y2)], 1), np.stack([arc[:-1], np.full(m, y2)], 1)], 1)); prev = ids
        Q, U = np.concatenate(Q), np.concatenate(U)
        # match the winding of the piece above
        d = {(int(a), int(b)) for f in self.q for a, b in zip(f, np.roll(f, -1))}
        if (int(Q[0, 0]), int(Q[0, 1])) in d: Q, U = Q[:, [1, 0, 3, 2]], U[:, [1, 0, 3, 2]]
        self.a = {k: np.concatenate([a] + add[k]) for k, a in self.a.items()}; self.q = np.concatenate([self.q, Q]); self.uv = np.concatenate([self.uv, U]); return self

    def fall(self, over=(), pin=None, smoothit=1, **kw):
        """Drapes over the body and over clothes already on."""
        P = self.P; V, Q, o = [P.B], [P.q], NBODY
        for g in over: V.append(g.v); Q.append(g.q + o); o += len(g.v)
        if pin is None and self.a['pin'].max() > 0: pin = self.a['pin'][:, 0]
        V, Q = np.concatenate(V), np.concatenate(Q); self.v0 = self.v.copy(); self.a['v'] = drape(self.v, self.q, V, Q, pin, log=kw.pop('log', P.name), **kw); gap = kw.get('gap', .004) * .8
        if smoothit: self.a['v'] = laplace(self.v, self.q, .35, smoothit)
        for L in self.rim():                                                    # cuffs, hems and necks are knitted or sewn: no frayed zigzag
            p = self.v[L]
            for _ in range(10): p = p * .5 + (np.roll(p, 1, 0) + np.roll(p, -1, 0)) * .25
            self.v[L] = p
        self.a['v'] = laplace(self.v, self.q, .3, 1); self.cuffs()
        self.a['v'], n = keep_out(self.v, V, Q, gap); return self

    def cuffs(self, reach=.30):
        """Sleeve and leg ends go back to the clean shape they had before draping (falling cloth folds them inside out), slightly rounded."""
        P, v0 = self.P, self.v0
        for L in self.rim():
            for kind in ('arm', 'leg'):
                f = np.median(self.a[kind][L, 0])
                if f < .25 or len(L) > 200: continue
                s = 'L' if v0[L, 0].mean() < 0 else 'R'; i = 1 if f > 1 else 0; ax = norm(P.axis[kind + s][i]); o = P.rig.p[{'arm': ('arm', 'fore'), 'leg': ('thigh', 'shin')}[kind][i] + s]; a = self.a[kind][:, 0]; side = (v0[:, 0] < 0) == (s == 'L'); ms = np.nonzero((a > max(f - .92, i)) & side)[0]; k2 = smooth(min(.92, f - i), .22, f - a[ms]); dt = (v0[ms] - self.v[ms]) @ ax; self.v[ms] += (k2 * dt)[:, None] * ax # a wet sleeve slides down the arm: put its length back in order first
                m = np.nonzero((a > f - reach * 1.2) & side)[0]
                d = v0[m] - o; t = d @ ax; pp = d - t[:, None] * ax; u = norm(np.cross(ax, [0.1, .2, 1.])); w = np.cross(ax, u); edge = v0[L] - o; cen = (edge - (edge @ ax)[:, None] * ax).mean(0); cu, cw = pp @ u - cen @ u, pp @ w - cen @ w; th = np.arctan2(cw, cu); rho = np.hypot(cu, cw); z = t - t.max()
                A = np.stack([np.ones_like(th), np.cos(th), np.sin(th), np.cos(2 * th), np.sin(2 * th)], 1); A = np.concatenate([A, A * z[:, None] * 10], 1); fit = A @ np.linalg.lstsq(A, rho, rcond=None)[0]; fit = np.clip(fit, rho * .8, rho * 1.35); k = smooth(reach, reach * .35, f - a[m])[:, None]
                te = np.median((v0[L] - o) @ ax); onrim = np.isin(m, L); t = np.where(onrim, te, np.minimum(t, te - .002)); clean = o + ax * t[:, None] + cen + (np.cos(th) * fit)[:, None] * u + (np.sin(th) * fit)[:, None] * w; self.v[m] = self.v[m] * (1 - k) + clean * k
                d = self.v - o; t = d @ ax; far = np.linalg.norm(d - t[:, None] * ax, axis=1); over = side & (t > te - .0015) & (far < .13 * P.scale) & ~np.isin(np.arange(len(t)), L); self.v[over] += ((te - .002 - t[over]))[:, None] * ax; break # nothing may hang out past the edge

    def hide(self, rings=2, keep=()):
        """Skin well inside this garment is removed."""
        P = self.P; m = np.zeros(NBODY, bool); m[self.ids] = True
        for _ in range(rings):
            bad = ~m; f = bad[P.q].any(1); m[np.unique(P.q[f])] = False
        P.hide |= m; return self

    def sew(self, name, mat='cloth', color=(1, 1, 1), stripes=False, budget=None, depth=.018, thick=.0035, lods=(0, 1, 2), dirt=None, group=None):
        W = self.a['W']; e = np.concatenate([self.q[:, [0, 1]], self.q[:, [1, 2]], self.q[:, [2, 3]], self.q[:, [3, 0]]]); dg = np.bincount(e.ravel(), minlength=len(W))[:, None]
        for _ in range(9): o = np.zeros_like(W); np.add.at(o, e[:, 0], W[e[:, 1]]); np.add.at(o, e[:, 1], W[e[:, 0]]); W = W * .4 + o / np.maximum(dg, 1) * .6
        self.a['W'] = W / W.sum(1, keepdims=True); nq = len(self.q); a, q = hem(self.a, self.q, depth, thick); extra = len(q) - nq; pv = np.zeros((len(a['v']), 2)); pv[self.q.ravel()] = self.uv.reshape(-1, 2)
        # hems copy the edge's own coordinate, pushed in a little
        rest = a['v'][len(self.v):]; near = np.zeros((len(a['v']), 2)); near[:len(self.v)] = pv[:len(self.v)]; self._hemuv(a, q, nq, near); uv = np.concatenate([self.uv, near[q[nq:]]]) / TILE; uv1 = None
        if stripes:
            P = self.P; arm = a['arm'][:, 0]; aw = sum(a['W'][:, IDX[k + s]] for k in ('arm', 'fore', 'twist', 'hand') for s in S); fa = (aw[q].mean(1) > .55) & (arm[q].min(1) > 0); la = np.linalg.norm(P.axis['armL'][0]); lb = np.linalg.norm(P.axis['armL'][1]); al = np.where(arm < 1, arm * la, la + (arm - 1) * lb); zc = P.rig.q['chest'][2] * .5 + P.nv[P.w('chest') > .8][:, 2].mean() * .5; y0 = P.rig.q['armL'][1] - .10 * P.scale; yy = a['y'][:, 0]; dz = np.maximum(0, .125 * P.scale - np.abs(a['v'][:, 2] - zc)) * smooth(y0, y0 + .05, yy); ht = np.where(yy > y0, y0 + np.sqrt((np.maximum(yy - y0, 0)) ** 2 + dz ** 2), yy); h = np.where(fa[:, None], -al[q], ht[q]); uv1 = np.stack([uv[..., 0] * TILE / .24, h / .24], -1)
        i, u, u1, cq = corners(a['v'], q, uv, uv1=uv1); n = vertex_normals(a['v'], q)[i]; col = np.ones((len(i), 4)); col[:, :3] = np.array(color); v = a['v'][i]
        if dirt is not None: col[:, :3] *= dirt(self, a, i)
        p = Part(name, mat, v, tris(cq), u, a['W'][i] / a['W'][i].sum(1, keepdims=True), col, n, budget, lods, group, u1); self.P.parts.append(p); return self

    def _hemuv(self, a, q, nq, near):
        known = np.zeros(len(near), bool); known[:len(self.v)] = True
        for f in q[nq:]:
            for x, y in ((0, 3), (1, 2), (3, 0), (2, 1)):
                if not known[f[y]] and known[f[x]]: near[f[y]] = near[f[x]] + .004; known[f[y]] = True


def soak(low=.55, seed=3, k=.35):
    """Darker, wetter towards the hem, with tide marks."""
    def f(pc, a, i):
        y = a['y'][i, 0]; v = a['v'][i]; n = fbm3(v, 7, 3, seed); return (1 - k * smooth(low + .25, low - .25, y + (n - .5) * .5))[:, None] * (.82 + .36 * fbm3(v, 14, 3, seed + 5))[:, None] * np.array([1, 1, 1.])
    return f
