"""Shared base for every person in DEAD TIDE: MakeHuman (CC0) mesh, shape targets, joints, weights, numpy helpers.
Everything here is plain numpy in MakeHuman space turned into game space: metres, Y up, facing -Z, left hand at -X."""
import os, json, urllib.request
import numpy as np

MH = os.environ.get('DT_MH', '/opt/dt-tools/mh')
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
RAW = 'https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/targets/'
NBODY = 13380                                   # the first 13380 points are skin, the rest are helpers


def _load_obj(path):
    v, vt, groups, cur = [], [], {}, None
    for line in open(path):
        p = line.split()
        if not p: continue
        if p[0] == 'v': v.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': vt.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': cur = groups.setdefault(p[1], [])
        elif p[0] == 'f': cur.append([tuple(int(x or 1) - 1 for x in (q.split('/') + ['1'])[:2]) for q in p[1:]])
    return np.array(v), np.array(vt), groups


class Base:
    """The raw base mesh. Faces are quads kept as (n,4) arrays of point ids and uv ids."""
    _inst = None

    @classmethod
    def get(cls):
        if not cls._inst: cls._inst = cls()
        return cls._inst

    def __init__(self):
        cache = os.path.join(MH, 'base_v2.npz')
        if os.path.exists(cache):
            z = np.load(cache, allow_pickle=False)
            self.v, self.vt = z['v'], z['vt']
            self.groups = {k[2:]: (z['g:' + k[2:]], z['t:' + k[2:]]) for k in z.files if k.startswith('g:')}
        else:
            self.v, self.vt, g = _load_obj(os.path.join(MH, 'base.obj'))
            self.groups = {}
            for k, fs in g.items():
                q = np.array([[c[0] for c in (f if len(f) == 4 else f + [f[-1]])] for f in fs])
                t = np.array([[c[1] for c in (f if len(f) == 4 else f + [f[-1]])] for f in fs])
                self.groups[k] = (q, t)
            out = {'v': self.v, 'vt': self.vt}
            for k, (q, t) in self.groups.items(): out['g:' + k] = q; out['t:' + k] = t
            np.savez(cache, **out)
        skel = json.load(open(os.path.join(MH, 'default.mhskel')))
        self.joints, self.mhbones = skel['joints'], skel['bones']
        w = json.load(open(os.path.join(MH, 'default_weights.mhw')))['weights']
        self.mhw = {k: (np.array([a[0] for a in l], int), np.array([a[1] for a in l])) for k, l in w.items()}


_tcache = {}


def target(name):
    """A shape target as (ids, offsets). Downloaded once, then kept in the tools folder. Returns None if it does not exist."""
    if name in _tcache: return _tcache[name]
    f = os.path.join(MH, 'targets', name.replace('/', '__') + '.npz')
    if not os.path.exists(f):
        try: txt = urllib.request.urlopen(RAW + name + '.target', timeout=40).read().decode()
        except Exception as e:
            print('  no target', name, e); _tcache[name] = None; return None
        rows = [l.split() for l in txt.splitlines() if l and l[0] != '#']
        rows = [r for r in rows if len(r) == 4]
        np.savez(f, i=np.array([int(r[0]) for r in rows], int), d=np.array([[float(x) for x in r[1:]] for r in rows], float).reshape(-1, 3))
    z = np.load(f); _tcache[name] = (z['i'], z['d'])
    return _tcache[name]


def add(v, name, k=1.0):
    """Adds one target. `name` may be 'x/y|z' for two at once. 'lr:' puts it on both sides."""
    if name.startswith('lr:'):
        d, n = name[3:].rsplit('/', 1); add(v, f'{d}/l-{n}', k); add(v, f'{d}/r-{n}', k); return
    t = target(name)
    if t is not None and len(t[0]): np.add.at(v, t[0], t[1] * k)


def macro(v, sex, age, muscle=0., weight=0., height=0., race='caucasian', k=1.0):
    """MakeHuman's own mix. sex 0 woman..1 man; age in years; muscle, weight, height -1..1."""
    ages = [('baby', 1), ('child', 11), ('young', 25), ('old', 90)]
    a = {}
    for (n0, a0), (n1, a1) in zip(ages, ages[1:]):
        if a0 <= age <= a1: t = (age - a0) / (a1 - a0); a = {n0: 1 - t, n1: t}
    sx = {'male': sex, 'female': 1 - sex}
    tri = lambda x, s: {'average' + s: 1 - abs(x), ('max' if x > 0 else 'min') + s: abs(x)}
    mus, wei = tri(muscle, 'muscle'), tri(weight, 'weight')
    for s, ks in sx.items():
        for ag, ka in a.items():
            if ks * ka < .01: continue
            add(v, f'macrodetails/{race}-{s}-{ag}', k * ks * ka)
            for m, km in mus.items():
                for w, kw in wei.items():
                    c = k * ks * ka * km * kw
                    if c < .01: continue
                    add(v, f'macrodetails/universal-{s}-{ag}-{m}-{w}', c)
                    if abs(height) > .01: add(v, f'macrodetails/height/{s}-{ag}-{m}-{w}-{"max" if height > 0 else "min"}height', c * abs(height))


def game_space(v):
    """MakeHuman faces +Z with its left at +X, tenths of a metre. The game faces -Z: half a turn about Y."""
    return np.stack([-v[:, 0], v[:, 1], -v[:, 2]], 1) * .1


def norm(a, axis=-1): return a / np.maximum(np.linalg.norm(a, axis=axis, keepdims=True), 1e-12)


def vertex_normals(v, quads):
    n = np.zeros_like(v); a, b, c, d = (v[quads[:, i]] for i in range(4))
    fn = np.cross(c - a, d - b)
    for i in range(4): np.add.at(n, quads[:, i], fn)
    return norm(n)


def rot(axis, ang):
    x, y, z = norm(np.array(axis, float)); c, s = np.cos(ang), np.sin(ang); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])


# ---- noise -----------------------------------------------------------------------------------------------------------
def _h(i, j, k, s):
    h = (i * 374761393 + j * 668265263 + k * 1274126177 + s * 974634777).astype(np.uint32)
    h = (h ^ (h >> 13)) * np.uint32(1274126177); h ^= h >> 16
    h = (h * np.uint32(2654435761)); h ^= h >> 15
    return h.astype(np.float32) / 4294967295.


def noise3(p, freq=1., seed=0):
    """Value noise, 0..1, smooth. p is (...,3) in metres; freq is cells per metre."""
    q = np.asarray(p, np.float32) * freq + 1000.; i = np.floor(q).astype(np.int64); f = (q - i).astype(np.float32)
    f = f * f * f * (f * (f * 6 - 15) + 10); x, y, z = i[..., 0], i[..., 1], i[..., 2]; u, v, w = f[..., 0], f[..., 1], f[..., 2]
    L = lambda a, b, t: a + (b - a) * t
    return L(L(L(_h(x, y, z, seed), _h(x + 1, y, z, seed), u), L(_h(x, y + 1, z, seed), _h(x + 1, y + 1, z, seed), u), v),
             L(L(_h(x, y, z + 1, seed), _h(x + 1, y, z + 1, seed), u), L(_h(x, y + 1, z + 1, seed), _h(x + 1, y + 1, z + 1, seed), u), v), w)


def fbm3(p, freq=1., oct=4, seed=0, gain=.5):
    s, a, t = 0, 1., 0
    for o in range(oct): s = s + noise3(p, freq * 2.03 ** o, seed + o * 17) * a; t += a; a *= gain
    return s / t


def worley3(p, freq=1., seed=0):
    """Distances to the nearest and second nearest random point, in cells."""
    q = np.asarray(p, np.float32) * freq + 1000.; i = np.floor(q).astype(np.int64); f = (q - i).astype(np.float32)
    d1 = np.full(q.shape[:-1], 9., np.float32); d2 = d1.copy()
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1):
                x, y, z = i[..., 0] + a, i[..., 1] + b, i[..., 2] + c
                d = (a + _h(x, y, z, seed) - f[..., 0]) ** 2 + (b + _h(x, y, z, seed + 5) - f[..., 1]) ** 2 + (c + _h(x, y, z, seed + 9) - f[..., 2]) ** 2
                m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); d1 = np.where(m, d, d1)
    return np.sqrt(d1), np.sqrt(d2)


def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
