"""Bones, weights and the neutral stance.
Every bone's own axes line up with the body (x right, y up, -z forward) when the person stands with arms hanging.
So in the game a pose is just angles from standing: +x on an arm, thigh or elbow swings it forward, -x bends a knee."""
import numpy as np
from human_core import Base, norm, NBODY

S = ('L', 'R')
BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'jaw']
PARENT = {'hips': None, 'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck', 'jaw': 'head'}
for s in S:
    for b, p in (('eye', 'head'), ('lid', 'head'), ('shoulder', 'chest'), ('arm', 'shoulder' + s), ('fore', 'arm' + s), ('twist', 'fore' + s), ('hand', 'fore' + s)):
        BONES.append(b + s); PARENT[b + s] = p
    for f in range(1, 6):
        for k in range(1, 4): n = f'f{f}{s}_{k}'; BONES.append(n); PARENT[n] = f'f{f}{s}_{k-1}' if k > 1 else 'hand' + s
    for b, p in (('thigh', 'hips'), ('shin', 'thigh' + s), ('foot', 'shin' + s), ('toe', 'foot' + s)): BONES.append(b + s); PARENT[b + s] = p
IDX = {b: i for i, b in enumerate(BONES)}


def mh_to_mine():
    m = {'root': {'hips': 1}, 'spine05': {'hips': .7, 'spine': .3}, 'spine04': {'hips': .25, 'spine': .75}, 'spine03': {'spine': .85, 'chest': .15}, 'spine02': {'chest': .8, 'spine': .2}, 'spine01': {'chest': 1},
         'neck01': {'neck': .75, 'chest': .25}, 'neck02': {'neck': 1}, 'neck03': {'neck': .6, 'head': .4}, 'head': {'head': 1}, 'jaw': {'jaw': 1}, 'special04': {'jaw': 1}, 'oris01': {'jaw': 1}}
    for s in S:
        d = '.' + s
        m |= {'breast' + d: {'chest': 1}, 'pelvis' + d: {'hips': 1}, 'clavicle' + d: {'shoulder' + s: .6, 'chest': .4}, 'shoulder01' + d: {'shoulder' + s: .8, 'arm' + s: .2}, 'upperarm01' + d: {'arm' + s: 1}, 'upperarm02' + d: {'arm' + s: 1},
              'lowerarm01' + d: {'fore' + s: 1}, 'lowerarm02' + d: {'twist' + s: 1}, 'wrist' + d: {'hand' + s: 1}, 'upperleg01' + d: {'thigh' + s: .8, 'hips': .2}, 'upperleg02' + d: {'thigh' + s: 1}, 'lowerleg01' + d: {'shin' + s: 1}, 'lowerleg02' + d: {'shin' + s: 1},
              'foot' + d: {'foot' + s: 1}, 'oris07' + d: {'jaw': .8, 'head': .2}, 'eye' + d: {'eye' + s: 1}, 'special05' + d: {'head': 1}, 'orbicularis03' + d: {'lid' + s: .9, 'head': .1}, 'orbicularis04' + d: {'head': 1}}
        for f in range(1, 6):
            for k in range(1, 4): m[f'finger{f}-{k}{d}'] = {f'f{f}{s}_{k}': 1}
        for k in range(1, 5): m[f'metacarpal{k}{d}'] = {'hand' + s: 1}
        for t in range(1, 6):
            for k in range(1, 4): m[f'toe{t}-{k}{d}'] = {'toe' + s: 1}
    return m


def weights():
    """(points, bones) matrix for the whole base mesh, helpers included."""
    b = Base.get(); W = np.zeros((len(b.v), len(BONES))); m = mh_to_mine()
    for k, (i, w) in b.mhw.items():
        t = m.get(k)
        if t is None: t = {'jaw': 1} if k.startswith('tongue') else {'head': 1}
        for n, f in t.items(): np.add.at(W[:, IDX[n]], i, w * f)
    s = W.sum(1); W[s < 1e-6, IDX['head']] = 1; W /= W.sum(1, keepdims=True)
    # lips part cleanly: the lower lip goes with the jaw, the upper lip stays
    from human_uv import islands, seam
    isl, _ = islands(); g = b.v; L = g[seam(isl, 13336, 12962)]; d = np.sqrt(((g[:NBODY, None] - L[None]) ** 2).sum(-1)).min(1) * .1; near = np.exp(-(d / .012) ** 2); J, H = W[:NBODY, IDX['jaw']].copy(), IDX['head']; t = np.clip((J - .12) / .5, 0, 1); t = t * t * (3 - 2 * t) * .96; n = J + (t - J) * near; W[:NBODY, H] += J - n; W[:NBODY, IDX['jaw']] = n; W = np.clip(W, 0, 1); W /= W.sum(1, keepdims=True)
    return W


HEADS = {'hips': 'spine05', 'spine': 'spine04', 'chest': 'spine02', 'neck': 'neck01', 'head': 'head', 'jaw': 'jaw'}
for s in S:
    d = '.' + s; HEADS |= {'eye' + s: 'eye' + d, 'lid' + s: 'eye' + d, 'shoulder' + s: 'clavicle' + d, 'arm' + s: 'upperarm01' + d, 'fore' + s: 'lowerarm01' + d, 'twist' + s: 'lowerarm02' + d, 'hand' + s: 'wrist' + d, 'thigh' + s: 'upperleg01' + d, 'shin' + s: 'lowerleg01' + d, 'foot' + s: 'foot' + d, 'toe' + s: 'toe2-1' + d}
    for f in range(1, 6):
        for k in range(1, 4): HEADS[f'f{f}{s}_{k}'] = f'finger{f}-{k}{d}'


def frame(d, side):
    """Axes with -y along the bone d and x near `side`, as columns."""
    y = -norm(d); x = norm(side - y * np.dot(side, y)); return np.stack([x, y, np.cross(x, y)], 1)


class Rig:
    """p[bone]: joint in the bind mesh. W[bone]: bind -> neutral turn. q[bone]: joint position when standing neutral (feet at y=0)."""

    def __init__(self, v):
        b = Base.get(); J = lambda n: v[b.joints[n]].mean(0)
        self.p = {k: J(b.mhbones[h]['head']) for k, h in HEADS.items()}
        self.tip = {f'f{f}{s}': J(b.mhbones[f'finger{f}-3.{s}']['tail']) for f in range(1, 6) for s in S}
        p, W = self.p, {k: np.eye(3) for k in BONES}; X = np.array([1., 0, 0])
        self.bend = {}
        for s in S:
            up, fo = norm(p['fore' + s] - p['arm' + s]), norm(p['hand' + s] - p['fore' + s]); hinge = norm(np.cross(up, fo)); self.bend[s] = float(np.degrees(np.arccos(np.dot(up, fo))))
            if hinge[0] < 0: hinge = -hinge
            T = frame(np.array([0., -1, 0]), X)
            W['arm' + s] = T @ frame(up, hinge).T; W['fore' + s] = T @ frame(fo, hinge).T
            hd = norm((p[f'f3{s}_1'] + p[f'f4{s}_1']) / 2 - p['hand' + s]); across = norm(p[f'f2{s}_1'] - p[f'f5{s}_1'])      # little finger to index finger
            # hanging hand: fingers down, index finger in front (-z), palm to the thigh
            A = np.stack([-hd, norm(across - hd * np.dot(across, hd))], 1); A = np.column_stack([A, np.cross(A[:, 0], A[:, 1])])
            B = np.array([[0, 1, 0], [0, 0, -1.]]).T; B = np.column_stack([B, np.cross(B[:, 0], B[:, 1])])
            W['hand' + s] = B @ A.T
            for f in range(1, 6):
                for k in range(1, 4): W[f'f{f}{s}_{k}'] = W['hand' + s]
            # the forearm's own twist bone takes half the turn between elbow and wrist
            W['twist' + s] = half(W['fore' + s], W['hand' + s], T)
            for a, c in (('thigh', 'shin'), ('shin', 'foot')):
                d = norm(p[c + s] - p[a + s]); W[a + s] = swing(d, np.array([0., -1, 0]))
        self.W = W; q = {}
        for k in BONES:
            pa = PARENT[k]; q[k] = p[k].copy() if pa is None else q[pa] + W[pa] @ (p[k] - p[pa])
        self.q = q

    def drop(self, dy):
        for k in self.q: self.q[k][1] += dy

    def skin(self, v, Wt, R=None):
        """Bind points -> neutral stance (for measuring and checks)."""
        o = np.zeros_like(v)
        for k, i in IDX.items():
            w = Wt[:, i:i + 1]
            if w.max() > 0: o += w * ((v - self.p[k]) @ self.W[k].T + self.q[k])
        return o


def swing(a, b):
    c = np.cross(a, b); s = np.linalg.norm(c); d = np.dot(a, b)
    if s < 1e-9: return np.eye(3)
    k = c / s; K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]]); return np.eye(3) + K * s + K @ K * (1 - d)


def half(A, B, T):
    """Keeps the bone direction of A and half the twist of B."""
    D = B @ A.T; ang = np.arctan2(D[0, 2] - D[2, 0], D[0, 0] + D[2, 2]) / 2; c, s = np.cos(ang), np.sin(ang)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]) @ A
