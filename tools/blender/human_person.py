"""One person: shape, rig, and the list of mesh parts (skin, eyes, teeth, hair, clothes) that human_make.py fills in.
A part has points in bind space, normals, uv, colour (rgb tint, a = shade in creases), 4 bone weights, and triangles."""
import json, os
import numpy as np
import bpy  # must come before mathutils
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from human_core import *
from human_rig import *
from human_uv import islands, seam, TEETH, TONGUE
from human_raster import tris

CACHE = os.path.join(ROOT, '.cache/humans')
FACE = 'expression/units/caucasian/'
MORPHS = {'open': [(FACE + 'mouth-open', .55), (FACE + 'mouth-depression', .25)], 'wide': [(FACE + 'mouth-retraction', .8), (FACE + 'mouth-parling', .5)], 'closed': [(FACE + 'mouth-compression', .9)],
          'worry': [(FACE + f'eyebrows-{s}-inner-up', .9) for s in ('left', 'right')], 'frown': [(FACE + f'eyebrows-{s}-down', .9) for s in ('left', 'right')] + [(FACE + 'nose-compression', .3)]}


class Part:
    def __init__(self, name, mat, v, tri, uv, W, col=None, n=None, budget=None, lods=(0, 1, 2), group=None, uv1=None, near=None, morph=None, ao=True):
        self.name, self.mat, self.v, self.tri, self.uv, self.W, self.n, self.budget, self.lods, self.group, self.uv1, self.near, self.morph, self.ao = name, mat, np.asarray(v, float), np.asarray(tri, int), np.asarray(uv, float), W, n, budget, lods, group, uv1, near, morph or {}, ao
        self.col = np.ones((len(v), 4)) if col is None else col
        if self.n is None: self.n = tri_normals(self.v, self.tri)


def tri_normals(v, t):
    n = np.zeros_like(v); fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    for i in range(3): np.add.at(n, t[:, i], fn)
    return norm(n)


def corners(v, q, uv, n=None, uv1=None, attrs=()):
    """Quads with uv per corner -> split points. Returns (point ids, uv, uv1, quads)."""
    k = [q.reshape(-1, 1).astype(float), np.round(uv.reshape(-1, 2), 5)] + ([np.round(uv1.reshape(-1, 2), 5)] if uv1 is not None else []); k = np.concatenate(k, 1)
    u, inv = np.unique(k, axis=0, return_inverse=True); return u[:, 0].astype(int), u[:, 1:3], (u[:, 3:5] if uv1 is not None else None), inv.reshape(q.shape)


class Person:
    def __init__(self, name, age=30, sex=1, muscle=0., weight=0., height=0., shape=(), scale=1., expr=(), race='caucasian', seed=1):
        self.extra = {}; b = self.b = Base.get(); self.name, self.seed, self.rng = name, seed, np.random.default_rng(seed); v = b.v.copy(); macro(v, sex, age, muscle, weight, height, race)
        for n, k in shape: add(v, n, k)
        self.neutral_face = v.copy()
        for n, k in expr: add(v, FACE + n, k)
        self.g = game_space(v) * scale; self.scale = scale; self.q, self.t = b.groups['body']; self.isl, self.uv = islands(); self.W = weights(); self.rig = Rig(self.g)
        self.B = self.g[:NBODY]; self.N = vertex_normals(self.B, self.q); self.BW = self.W[:NBODY]; self.parts = []; self.hide = np.zeros(NBODY, bool); self.meta = {}
        low = self.rig.skin(self.B, self.BW)[:, 1].min(); self.rig.drop(-low); self.nv = self.rig.skin(self.B, self.BW); self.morphs = {}
        for m, l in MORPHS.items():
            d = np.zeros_like(v)
            for n, k in l: add(d, n, k)
            self.morphs[m] = game_space(d) * scale
        r = self.rig; self.fields()
        self.tint = np.ones((NBODY, 3)); self.tree = BVHTree.FromPolygons(self.B.tolist(), self.q.tolist()); self.height = self.nv[:, 1].max()
        self.headk = (self.B[self.headw > .5][:, 1].max() - r.p['eyeL'][1]) / (.108 * scale); u = np.zeros((NBODY, 2)); u[self.q.ravel()] = b.vt[self.t.ravel()]; self.ear = (np.hypot(u[:, 0] - .848, u[:, 1] - .624) < .036) | (np.hypot(u[:, 0] - .848, u[:, 1] - .342) < .036)

    def fields(self):
        """Distances along arms and legs (0 shoulder/hip, 1 elbow/knee, 2 wrist/ankle) and height when standing."""
        r, B = self.rig, self.B; self.y = self.nv[:, 1]; self.arm = np.full(NBODY, -1.); self.leg = np.full(NBODY, -1.); self.axis = {}
        for s in S:
            sel = (B[:, 0] < 0) == (s == 'L')
            for f, (a, c, e) in (('arm', ('arm', 'fore', 'hand')), ('leg', ('thigh', 'shin', 'foot'))):
                pa, pc, pe = (r.p[k + s] for k in (a, c, e)); d1, d2 = pc - pa, pe - pc; t1 = ((B - pa) @ d1) / (d1 @ d1); t2 = ((B - pc) @ d2) / (d2 @ d2); up = self.w(a, c, 'twist', 'hand', s=s) if f == 'arm' else self.w(a, c, 'foot', 'toe', s=s)
                mid = (B - pc) @ norm(norm(d1) + norm(d2)) > 0; val = np.where(mid, 1 + np.maximum(t2, 0), np.minimum(t1, 1)); arr = getattr(self, f); m = sel & (up > .02); arr[m] = val[m]; self.axis[f + s] = (d1, d2)
        self.hand = self.w('hand') + sum(self.w(f'f{i}', k=True) for i in range(1, 6)); self.headw = self.w('head', s='') + self.w('jaw', s='') + self.w('eye') + self.w('lid')

    def w(self, *names, s='LR', k=False):
        o = np.zeros(NBODY)
        for n in names:
            if k:
                for z in S:
                    for j in (1, 2, 3): o += self.BW[:, IDX[f'{n}{z}_{j}']]
            elif n in IDX: o += self.BW[:, IDX[n]]
            else:
                for z in s: o += self.BW[:, IDX[n + z]]
        return o

    # ---- skin --------------------------------------------------------------------------------------------------------
    def skin(self, group=None, morph=False, head_budget=None, budget=None, lods=(0, 1, 2), thin=None):
        """Everything not hidden by clothes. Head and the rest can be separate parts (the keeper needs that)."""
        keep = ~self.hide[self.q].all(1); head = (self.isl[self.t[:, 0]] == 13336) | np.isin(self.isl[self.t[:, 0]], (12962, 5736, 12941))
        for nm, m, grp, bud in (('head', keep & head, group, head_budget), ('skin', keep & ~head, None, budget)):
            if not m.any(): continue
            uv = self.uv[self.t[m]]; i, u, _, q = corners(self.B, self.q[m], uv); col = np.concatenate([self.tint[i], np.ones((len(i), 1))], 1)
            p = Part(nm, 'skin', self.B[i], tris(q), u, self.BW[i], col, self.N[i], bud, lods, grp); p.ids = i
            if morph and nm == 'head': p.morph = {k: d[:NBODY][i] for k, d in self.morphs.items()}
            self.parts.append(p)

    def eyes(self, cell=0, group=None, size=1.0, cellR=None):
        V, T, U, Wt, o = [], [], [], [], 0; rows, cols = 9, 16
        for s, gname in (('L', 'helper-l-eye'), ('R', 'helper-r-eye')):
            ids = np.unique(self.b.groups[gname][0]); pts = self.g[ids]; c = (pts.min(0) + pts.max(0)) / 2; rad = (pts.max(0) - pts.min(0))[:2].mean() / 2 * size; c0 = self.rig.p['eye' + s]; self.meta['eye' + s] = [float(x) for x in (c - c0)]
            ang = np.array([0, 7, 14, 20, 27, 36, 50, 68, 92]) / 180 * np.pi; cl = cellR if cellR is not None and s == 'R' else cell; cx, cy = (cl % 4 + .5) / 4, 1 - (cl // 4 + .5) / 2
            for a in ang:
                r_ = rad * (1 + .055 * np.exp(-(a / .42) ** 4))                                  # the cornea bulges
                for j in range(cols): t = j / cols * 2 * np.pi; V.append(c + r_ * np.array([np.sin(a) * np.cos(t), np.sin(a) * np.sin(t), -np.cos(a)])); k = a / np.radians(100) * .98; U.append([cx - np.cos(t) * k * .125, cy + np.sin(t) * k * .25])
            for i in range(rows - 1):
                for j in range(cols): A, B_, C, D = o + i * cols + j, o + i * cols + (j + 1) % cols, o + (i + 1) * cols + (j + 1) % cols, o + (i + 1) * cols + j; T += [[A, C, D], [A, B_, C]] if i else [[A, C, D]]
            n = rows * cols; w = np.zeros((n, len(BONES))); w[:, IDX['eye' + s]] = 1; Wt.append(w); o += n
        V = np.array(V); p = Part('eyes', 'eye', V, T, U, np.concatenate(Wt), lods=(0, 1), group=group); self.parts.append(p)

    def teeth(self, group=None, missing=(), tint=(1, 1, 1)):
        V, T, U, Wt, C, o = [], [], [], [], [], 0
        for gname, bone, up, wid in (('helper-upper-teeth', 'head', -1, [8.2, 6.6, 7.4, 6.8, 6.8, 9, 9]), ('helper-lower-teeth', 'jaw', 1, [5.3, 5.8, 6.6, 6.9, 7, 10, 10])):
            pts = self.g[np.unique(self.b.groups[gname][0])]; x1 = np.abs(pts[:, 0]).max(); zf = pts[:, 2].min(); zb = pts[:, 2].max(); yc = pts[:, 1].mean(); hh = (pts[:, 1].max() - pts[:, 1].min()) * .5; tot = sum(wid); s_ = 0
            for k, wd in enumerate(wid):
                for sg in (-1, 1):
                    if (gname[7], k * sg) in missing: continue
                    a = (s_ + wd / 2) / tot * np.pi / 2; c = np.array([sg * np.sin(a) * x1 * .93, yc, zb - (zb - zf) * np.cos(a) * .96 + .001]); f = norm(np.array([sg * np.sin(a) * (zb - zf), 0, -np.cos(a) * x1])); r_ = np.array([-f[2], 0, f[0]]); hw = wd * .00046 * (x1 / .024); h_ = hh * (1.02 - .05 * (k % 3)) * self.rng.uniform(.93, 1.04); tilt = self.rng.normal(0, .05)
                    for i in range(4):
                        el = (i / 3 - .5) * np.pi * .98
                        for j in range(6): az = j / 6 * 2 * np.pi; e = lambda x, p: np.sign(x) * abs(x) ** p; x, y, z = e(np.cos(el), .45) * e(np.cos(az), .5), e(np.sin(el), .5), e(np.cos(el), .45) * e(np.sin(az), .6); V.append(c + r_ * (x * hw + y * tilt * h_) + np.array([0, y * h_, 0]) + f * z * .0028); U.append([TEETH[0] + TEETH[2] * (.5 + .4 * np.sin(k * 2.1 + sg)), TEETH[1] + TEETH[3] * (.5 + .45 * y * -up)]); C.append(list(np.array(tint) * self.rng.uniform(.8, 1)) + [1])
                    for i in range(3):
                        for j in range(6): A, B_, D_, E = o + i * 6 + j, o + i * 6 + (j + 1) % 6, o + (i + 1) * 6 + (j + 1) % 6, o + (i + 1) * 6 + j; T += [[A, D_, B_], [A, E, D_]]
                    w = np.zeros((24, len(BONES))); w[:, IDX[bone]] = 1; Wt.append(w); o += 24
                s_ += wd
        self.parts.append(Part('teeth', 'skin', V, T, U, np.concatenate(Wt), np.array(C), lods=(0,), group=group))
        q, t = self.b.groups['helper-tongue']; ids, inv = np.unique(q, return_inverse=True); v = self.g[ids]; lo, hi = v.min(0), v.max(0); uv = np.stack([TONGUE[0] + TONGUE[2] * (v[:, 0] - lo[0]) / (hi[0] - lo[0]), TONGUE[1] + TONGUE[3] * (v[:, 2] - lo[2]) / (hi[2] - lo[2])], 1); w = np.zeros((len(v), len(BONES))); w[:, IDX['jaw']] = 1
        self.parts.append(Part('tongue', 'skin', v, tris(inv.reshape(q.shape)), uv, w, lods=(0,), group=group))

    # ---- helpers for things that lie on the body -----------------------------------------------------------------------
    def refresh(self):
        """After moving body points by hand."""
        self.N = vertex_normals(self.B, self.q); self.tree = BVHTree.FromPolygons(self.B.tolist(), self.q.tolist()); self.__dict__.pop('_kd', None)

    def nearest(self, pts, k=3, src=None, W=None):
        """Weights for loose points from the closest body points."""
        src = self.B if src is None else src; W = self.BW if W is None else W
        if not hasattr(self, '_kd') or self._kdn != len(src): self._kd = KDTree(len(src)); [self._kd.insert(p, i) for i, p in enumerate(src)]; self._kd.balance(); self._kdn = len(src)
        out = np.zeros((len(pts), W.shape[1])); ids = np.zeros(len(pts), int)
        for i, p in enumerate(pts):
            r = self._kd.find_n(p, k); d = np.array([1 / (x[2] + .002) for x in r]); d /= d.sum(); out[i] = sum(W[x[1]] * y for x, y in zip(r, d)); ids[i] = r[0][1]
        return out, ids

    def solid(self):
        """Body plus clothes so far, for things that must lie on top."""
        vs, ts, o = [self.B], [tris(self.q)], NBODY
        for p in self.parts:
            if p.mat in ('cloth', 'oilskin'): vs.append(p.v); ts.append(p.tri + o); o += len(p.v)
        return BVHTree.FromPolygons(np.concatenate(vs).tolist(), np.concatenate(ts).tolist())

    # ---- bones beyond the standard ones (eels, chains, crab legs, floating hair) ----
    extra = None

    def bone(self, name, parent, p):
        """p in the bind pose; parent None = stands on the root, p then is a standing position. Returns its column."""
        r = self.rig; p = np.asarray(p, float); self.extra[name] = parent; r.p[name] = p.copy(); r.W[name] = np.eye(3) if parent is None else r.W[parent]; r.q[name] = p.copy() if parent is None else r.q[parent] + r.W[parent] @ (p - r.p[parent]); return len(BONES) + list(self.extra).index(name)

    def one(self, n, col):
        W = np.zeros((n, len(BONES) + max(len(self.extra), 1))); W[:, col] = 1; return W

    # ---- finish --------------------------------------------------------------------------------------------------------
    def shade(self, rays=36, far=.35):
        """Darkness in creases, by casting rays in the bind pose."""
        vs, ts, o = [], [], 0
        for p in self.parts:
            if 0 in p.lods and p.mat != 'eye': vs.append(p.v); ts.append(p.tri + o); o += len(p.v)
        tree = BVHTree.FromPolygons(np.concatenate(vs).tolist(), np.concatenate(ts).tolist()); g = np.pi * (3 - 5 ** .5); i = np.arange(rays); z = np.sqrt((i + .5) / rays); rr = np.sqrt(1 - z * z); H = np.stack([rr * np.cos(i * g), rr * np.sin(i * g), z], 1)
        for p in self.parts:
            if p.mat == 'eye' or not p.ao: continue
            key = np.round(np.concatenate([p.v, p.n], 1), 4); u, idx, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); ao = np.ones(len(idx))
            for m, k in enumerate(idx):
                n = p.n[k]; a = np.array([0., 1, 0]) if abs(n[1]) < .9 else np.array([1., 0, 0]); x = norm(np.cross(a, n)); y = np.cross(n, x); D = H @ np.stack([x, y, n]); P0 = p.v[k] + n * .0012; hit = 0.
                for d in D:
                    r = tree.ray_cast(P0, d, far)
                    if r[0] is not None: hit += 1 - (r[3] / far) ** .5 * .9
                ao[m] = 1 - hit / rays
            p.col[:, 3] = np.minimum(p.col[:, 3], np.clip(ao[inv.ravel()] * 1.12, .05, 1))

    def write(self, path=None):
        os.makedirs(CACHE, exist_ok=True); blob, off, J = [], 0, {'name': self.name, 'parts': [], 'bones': [], 'meta': self.meta}
        def put(a, t):
            nonlocal off; d = np.ascontiguousarray(a, t).tobytes(); d += b'\0' * (-len(d) % 4); blob.append(d); o = off; off += len(d); return o
        r = self.rig; names = list(BONES) + list(self.extra)
        for k in names:
            pa = self.extra[k] if k in self.extra else PARENT[k]; t = r.q[k] - (r.q[pa] if pa else 0); R = r.W[k]; M = np.eye(4); M[:3, :3] = R; M[:3, 3] = r.q[k] - R @ r.p[k]; G = np.eye(4); G[:3, 3] = -r.q[k]; ib = G @ M        # bind point -> bone space
            J['bones'].append({'name': k, 'parent': pa, 't': t.tolist(), 'ibm': ib.T.ravel().tolist()})
        for p in self.parts:
            if p.W.shape[1] < len(names): p.W = np.pad(p.W, ((0, 0), (0, len(names) - p.W.shape[1])))
            top = np.argsort(-p.W, 1)[:, :4]; w = np.take_along_axis(p.W, top, 1); w[w < .004] = 0; w /= w.sum(1, keepdims=True); wi = np.round(w * 255).astype(int); wi[:, 0] += 255 - wi.sum(1); top[wi == 0] = 0
            e = {'name': p.name, 'mat': p.mat, 'nv': len(p.v), 'nt': len(p.tri), 'budget': p.budget, 'lods': list(p.lods), 'group': p.group, 'v': put(p.v, 'f4'), 'n': put(p.n, 'f4'), 'uv': put(p.uv, 'f4'), 'col': put(np.clip(p.col, 0, 1), 'f4'), 'j': put(top, 'u1'), 'w': put(wi, 'u1'), 'tri': put(p.tri, 'u4')}
            if p.uv1 is not None: e['uv1'] = put(p.uv1, 'f4')
            if getattr(p, 'far', None) is not None: e['far'] = put(p.far, 'f4')
            if p.morph: e['morph'] = {k: put(d, 'f4') for k, d in p.morph.items()}
            J['parts'].append(e)
        open(os.path.join(CACHE, self.name + '.bin'), 'wb').write(b''.join(blob)); json.dump(J, open(os.path.join(CACHE, self.name + '.json'), 'w')); print(f'  {self.name}: height {self.height:.2f} m,', ', '.join(f'{p.name} {len(p.tri)}' for p in self.parts))
