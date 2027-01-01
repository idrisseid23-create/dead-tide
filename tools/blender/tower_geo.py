"""Mesh kit for the lighthouse: bevelled boxes, lathes, tubes, cloth, sectors. Pure numpy, game axes (y up, -z north).
Every shape knows its tiling UVs (metres / tile) and its own lightmap charts, so lightmaps never need an unwrap step."""
import json, struct
import numpy as np
from lib_mat import TILE
RNG = np.random.default_rng(7)
TAU = np.pi * 2


def noise3(p, f=1., seed=0):
    """Smooth 3D noise 0..1 at points p (n,3)."""
    q = np.asarray(p) * f + 1000.; i = np.floor(q).astype(np.int64); t = q - i; t = t * t * (3 - 2 * t)
    def h(a, b, c):
        v = (a * 374761393 + b * 668265263 + c * 2147483647 + seed * 1274126177) & 0xffffffff
        v = ((v ^ (v >> 13)) * 1274126177) & 0xffffffff; return ((v ^ (v >> 16)) & 0xffff) / 65535.
    x, y, z = i[:, 0], i[:, 1], i[:, 2]; a, b, c = t[:, 0], t[:, 1], t[:, 2]
    l = lambda u, v, w: u * (1 - w) + v * w
    return l(l(l(h(x, y, z), h(x + 1, y, z), a), l(h(x, y + 1, z), h(x + 1, y + 1, z), a), b), l(l(h(x, y, z + 1), h(x + 1, y, z + 1), a), l(h(x, y + 1, z + 1), h(x + 1, y + 1, z + 1), a), b), c)
def fbm3(p, f=1., o=3, seed=0):
    s = a = 0.; w = 1.
    for k in range(o): s = s + w * noise3(p, f * 2 ** k, seed + k); a += w; w *= .55
    return s / a


def corner_normals(P, angle):
    """Smooth normals per corner; big faces win, so bevels catch the light and flats stay flat."""
    fn = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); un = fn / np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-12)
    m = len(P); _, vid = np.unique(np.round(P.reshape(-1, 3) * 2e4).astype(np.int64), axis=0, return_inverse=True); vid = vid.ravel()
    order = np.argsort(vid, kind='stable'); sv = vid[order]; start = np.r_[0, np.flatnonzero(np.diff(sv)) + 1]; cnt = np.diff(np.r_[start, len(sv)])
    gid = np.repeat(np.arange(len(cnt)), cnt); reps = cnt[gid]; A = np.repeat(np.arange(len(sv)), reps)
    first = np.repeat(start[gid], reps); B = first + (np.arange(len(A)) - np.repeat(np.cumsum(reps) - reps, reps))
    fa, fb = order[A] // 3, order[B] // 3; ok = np.einsum('ij,ij->i', un[fa], un[fb]) > np.cos(np.radians(angle))
    N = np.zeros((m * 3, 3)); np.add.at(N, order[A][ok], fn[fb[ok]])
    return (N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)).reshape(m, 3, 3)


class Part:
    """Triangles of one material. P,N (m,3,3)  U (m,3,2) tiling uv  L (m,3,2) chart metres  K (m) chart id  C (m,3,3) linear tint."""
    def __init__(s, P, N, U, L, K, mat, C=None, lm=1.):
        s.P, s.N, s.U, s.L, s.K, s.mat, s.lm = P, N, U, L, K, mat, lm; s.C = np.ones_like(P) if C is None else C
    def copy(s): return Part(s.P.copy(), s.N.copy(), s.U.copy(), s.L.copy(), s.K.copy(), s.mat, s.C.copy(), s.lm)
    def xf(s, R, t=(0, 0, 0)): s.P = s.P @ R.T + np.asarray(t, float); s.N = s.N @ np.linalg.inv(R); s.N /= np.maximum(np.linalg.norm(s.N, axis=2, keepdims=True), 1e-12); return s
    def move(s, x=0, y=0, z=0): s.P = s.P + np.array([x, y, z], float); return s
    def rx(s, d): return s.xf(rot('x', d))
    def ry(s, d): return s.xf(rot('y', d))
    def rz(s, d): return s.xf(rot('z', d))
    def scale(s, x, y=None, z=None): return s.xf(np.diag([x, x if y is None else y, x if z is None else z]).astype(float))
    def tint(s, *c): s.C = s.C * np.array(c if len(c) == 3 else c * 3 if len(c) == 1 else c, float); return s
    def density(s, k): s.lm *= k; return s
    def uvshift(s, u, v): s.U = s.U + np.array([u, v]); return s
    def uvrot(s): s.U = s.U[..., ::-1].copy(); return s
    def dirty(s, amp=.35, f=1.6, seed=3, low=None):
        """Large soft grime in the tint, darker towards y=low if given."""
        p = s.P.reshape(-1, 3); k = 1 - amp * fbm3(p, f, 3, seed) ** 1.3
        if low is not None: k *= 1 - .45 * np.exp(-np.maximum(0, p[:, 1] - low) * 7)
        s.C = s.C * k.reshape(s.P.shape[:2])[..., None]; return s
    def warp(s, amp=.002, f=9, seed=5):
        """Hand-made unevenness: moves points a little, same move for the same place."""
        p = s.P.reshape(-1, 3); d = np.stack([noise3(p, f, seed + i) - .5 for i in range(3)], 1) * 2 * amp; s.P = (p + d).reshape(s.P.shape); return s
    def bend(s, fn): s.P = fn(s.P.reshape(-1, 3)).reshape(s.P.shape); s.N = corner_normals(s.P, 40); return s
    def flip(s):
        for a in 'PNULC': setattr(s, a, getattr(s, a)[:, ::-1].copy())
        s.N = -s.N; return s


def rot(ax, d):
    c, s = np.cos(np.radians(d)), np.sin(np.radians(d))
    return np.array(dict(x=[[1, 0, 0], [0, c, -s], [0, s, c]], y=[[c, 0, s], [0, 1, 0], [-s, 0, c]], z=[[c, -s, 0], [s, c, 0], [0, 0, 1]])[ax], float)
def tris(F):
    F = np.asarray(F); return F if F.shape[1] == 3 else np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])


def make(V, F, mat, uv, ch=None, angle=35, tile=None, lm=1., off=True):
    """V points, F faces, uv per point in metres, ch per point chart metres (defaults to uv)."""
    V, F, uv = np.asarray(V, float), tris(F), np.asarray(uv, float); P = V[F]
    ar = np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1); k = ar > 1e-10; F, P = F[k], P[k]
    t = tile or TILE.get(mat, 1); U = uv[F] / t; L = (uv if ch is None else np.asarray(ch, float))[F]
    if off: U = U + RNG.random(2)
    return Part(P, corner_normals(P, angle), U, L, np.zeros(len(F), int), mat, lm=lm)


def grid_faces(nu, nv, flip=False):
    i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv - 1), indexing='ij'); a = (i * nv + j).ravel()
    f = np.stack([a, a + nv, a + nv + 1, a + 1], 1); return f[:, ::-1] if flip else f


def surf(G, mat, uv=None, flip=False, angle=35, lm=1., tile=None, off=True):
    """Grid of points G (nu,nv,3) -> one sheet. Faces towards dU x dV."""
    nu, nv = G.shape[:2]
    if uv is None:
        du = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G, axis=0), axis=2).mean(1))]; dv = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G, axis=1), axis=2).mean(0))]
        uv = np.stack(np.meshgrid(du, dv, indexing='ij'), 2)
    return make(G.reshape(-1, 3), grid_faces(nu, nv, flip), mat, uv.reshape(-1, 2), angle=angle, lm=lm, tile=tile, off=off)


def patch(a, b, c, d, mat, nu=2, nv=2, **k):
    """Flat or twisted quad a-b-c-d, counter-clockwise seen from the front."""
    a, b, c, d = (np.asarray(p, float) for p in (a, b, c, d)); u, v = np.linspace(0, 1, nu)[:, None, None], np.linspace(0, 1, nv)[None, :, None]
    return surf((a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + c * u) * v, mat, **k)


def rbox(w, h, d, mat, bev=.006, sub=(1, 1, 1), seg=1, grain=None, lm=1., tile=None):
    """Box with rounded edges, centred. grain='x'|'y'|'z' turns the texture's u along that axis."""
    hs = np.array([w, h, d]) / 2.; bev = min(bev, hs.min() * .98); parts = []
    th = np.tan(np.linspace(0, np.pi / 4, seg + 1)) * bev
    def line(i): m = hs[i] - bev; return np.unique(np.round(np.r_[-m - th[::-1], np.linspace(-m, m, sub[i] + 1), m + th], 7))
    g = {None: None, 'x': 0, 'y': 1, 'z': 2}[grain]
    for ax in range(3):
        a, b = [(1, 2), (2, 0), (0, 1)][ax]; A, B = line(a), line(b); u, v = np.meshgrid(A, B, indexing='ij')
        for sg in (1, -1):
            c = np.zeros((*u.shape, 3)); c[..., a], c[..., b], c[..., ax] = u, v, sg * hs[ax]
            inn = np.clip(c, -(hs - bev), hs - bev); dv = c - inn; n = np.linalg.norm(dv, axis=2, keepdims=True); p = inn + dv / np.maximum(n, 1e-12) * bev
            uu, vv = (u, v) if (g == a or (g is None and a != 1) or g == ax) else (v, u)
            parts.append(surf(p, mat, np.stack([uu, vv], 2), flip=sg < 0, angle=50, lm=lm, tile=tile))
    return join(parts, smooth=50)


def join(parts, smooth=None):
    """Merge same-material parts, keeping their charts apart. smooth: weld normals over the joins."""
    K, o = [], 0
    for p in parts: K.append(p.K + o * 1 + 0); o += p.K.max() + 1
    c = lambda a: np.concatenate([getattr(p, a) for p in parts]); r = Part(c('P'), c('N'), c('U'), c('L'), np.concatenate(K), parts[0].mat, c('C'), parts[0].lm)
    if smooth: r.N = corner_normals(r.P, smooth)
    return r


def lathe(prof, mat, seg=32, angle=38, a0=0, a1=360, lm=1., tile=None, inward=False):
    """Spin [(r,y)...] round y. Profile runs bottom to top for outward faces."""
    pr = np.asarray(prof, float); a = np.radians(np.linspace(a0, a1, seg + 1)); G = np.stack([np.sin(a)[:, None] * pr[:, 0], np.broadcast_to(pr[:, 1], (seg + 1, len(pr))), -np.cos(a)[:, None] * pr[:, 0]], 2)
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(pr, axis=0).T))]; rm = max(pr[:, 0].max() * .8, .004); uv = np.stack(np.meshgrid(a * rm, s, indexing='ij'), 2)
    p = surf(G, mat, uv, flip=not inward, angle=angle, lm=lm, tile=tile); p.N = corner_normals(p.P, angle); return p
def cyl(r, h, mat, seg=24, bev=.003, **k):
    """Solid cylinder from y=0 to h with eased edges."""
    b = min(bev, r * .5, h * .4); return lathe([(0, 0), (r - b, 0), (r - b * .3, b * .3), (r, b), (r, h - b), (r - b * .3, h - b * .3), (r - b, h), (0, h)], mat, seg, **k)


def frames(path):
    T = np.gradient(path, axis=0); T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9); up = np.array([0, 1., 0]) if abs(T[0, 1]) < .9 else np.array([1., 0, 0])
    X = np.zeros_like(path); x = up - T[0] * (up @ T[0]); X[0] = x / np.linalg.norm(x)
    for i in range(1, len(path)): x = X[i - 1] - T[i] * (X[i - 1] @ T[i]); X[i] = x / max(1e-9, np.linalg.norm(x))
    return T, X, np.cross(T, X)
def tube(path, r, mat, seg=8, caps=True, closed=False, lm=1., twist=0., lobes=0, flat=1., tile=None, angle=50):
    """Round bar along a path. r may vary. lobes+twist make rope. flat squashes it."""
    path = np.asarray(path, float); n = len(path); T, X, Y = frames(path); r = np.broadcast_to(np.asarray(r, float), (n,)); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    a = np.linspace(0, TAU, seg + 1)[None, :] + (twist * s)[:, None]; k = (1 + .18 * np.cos(lobes * (a - (twist * s)[:, None]))) if lobes else 1.
    G = path[:, None] + (X[:, None] * np.cos(a)[..., None] + Y[:, None] * (np.sin(a) * flat)[..., None]) * (r[:, None] * k)[..., None]
    uv = np.stack(np.meshgrid(s, np.linspace(0, 1, seg + 1) * TAU * r.mean(), indexing='ij'), 2); P = [surf(G, mat, uv, flip=True, angle=angle, lm=lm, tile=tile)]
    P[0].N = corner_normals(P[0].P, angle)
    if caps and not closed:
        for i, sg in ((0, 1), (n - 1, -1)):
            ring = G[i, :-1]; V = np.r_[ring, [path[i]]]; F = [[seg, (j + 1) % seg, j] if sg > 0 else [seg, j, (j + 1) % seg] for j in range(seg)]
            d = V - path[i]; P.append(make(V, F, mat, np.stack([d @ X[i], d @ Y[i]], 1), lm=lm, tile=tile))
    return join(P)
def smooth_path(pts, n=8):
    """Catmull-Rom through points."""
    p = np.asarray(pts, float); q = np.r_[[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]; out = []
    for i in range(1, len(q) - 2):
        t = np.linspace(0, 1, n, endpoint=i == len(q) - 3)[:, None] if i < len(q) - 3 else np.linspace(0, 1, n + 1)[:, None]; a, b, c, d = q[i - 1:i + 3]
        out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3))
    o = np.concatenate(out); k = np.r_[True, np.linalg.norm(np.diff(o, axis=0), axis=1) > 1e-6]; return o[k]
def arc(r, a0, a1, y, n=24): a = np.radians(np.linspace(a0, a1, n)); return np.stack([r * np.sin(a), np.full(n, y) if np.isscalar(y) else y, -r * np.cos(a)], 1)
def torus(R, r, mat, seg=32, rs=10, **k): return tube(arc(R, 0, 360, 0, seg + 1), r, mat, rs, caps=False, closed=True, **k)


def cloth(G, mat, thick=.006, lm=1., tile=None):
    """Two-sided cloth from a grid of points (nu,nv,3)."""
    f = surf(G, mat, lm=lm, tile=tile, angle=70); du, dv = np.gradient(G, axis=0), np.gradient(G, axis=1); n = np.cross(du, dv); n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-9); H = G - n * thick
    b = surf(H, mat, flip=True, lm=lm * .6, tile=tile, angle=70); ed = []
    for a, c in ((G[0], H[0]), (H[-1], G[-1]), (H[:, 0], G[:, 0]), (G[:, -1], H[:, -1])): ed.append(surf(np.stack([a, c], 1), mat, lm=lm * .5, tile=tile, angle=70))
    return join([f, b, *ed])


def sector(r0, r1, a0, a1, y, mat, up=True, nr=None, na=None, lm=1., uvr=0.):
    """Flat ring piece in the floor plane. UVs are world metres, turned by uvr degrees."""
    nr = nr or max(2, int((r1 - r0) / .28) + 1); na = na or max(2, int(abs(a1 - a0) / 360 * TAU * r1 / .28) + 1)
    r, a = np.meshgrid(np.linspace(r0, r1, nr), np.radians(np.linspace(a0, a1, na)), indexing='ij'); G = np.stack([r * np.sin(a), np.full_like(r, y), -r * np.cos(a)], 2)
    c, s = np.cos(np.radians(uvr)), np.sin(np.radians(uvr)); uv = np.stack([G[..., 0] * c - G[..., 2] * s, G[..., 0] * s + G[..., 2] * c], 2)
    return surf(G, mat, uv, flip=up, lm=lm, off=False)


def extrude(poly, t, mat, bev=.003, lm=1.):
    """Flat shape in xy (counter-clockwise), thickness t along z, centred, eased rim. Simple polygons only."""
    p = np.asarray(poly, float); n = len(p); e = np.roll(p, -1, 0) - p; nr = np.stack([e[:, 1], -e[:, 0]], 1); nr /= np.linalg.norm(nr, axis=1, keepdims=True); vn = nr + np.roll(nr, 1, 0); vn /= np.maximum((vn * nr).sum(1, keepdims=True), .25)
    F = earclip(p); parts = []
    for z, fl in ((t / 2, False), (-t / 2, True)):
        V = np.c_[p - vn * bev, np.full(n, z)]; parts.append(make(V, np.array(F)[:, ::-1] if fl else F, mat, p, lm=lm))
    q = np.r_[p, p[:1]]; v2 = np.r_[vn, vn[:1]]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; zz = [(-t / 2, bev), (-t / 2 + bev, 0), (t / 2 - bev, 0), (t / 2, bev)]
    G = np.stack([np.c_[q - v2 * b, np.full(n + 1, z)] for z, b in zz], 1); parts.append(surf(G, mat, np.stack(np.meshgrid(s, [0, bev, t, t + bev], indexing='ij'), 2), lm=lm)); return join(parts, smooth=38)
def earclip(p):
    idx, out = list(range(len(p))), []; X = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); g = 0
    while len(idx) > 3 and g < 9999:
        g += 1
        for k in range(len(idx)):
            a, b, c = idx[k - 1], idx[k], idx[(k + 1) % len(idx)]
            if X(p[a], p[b], p[c]) <= 1e-12: continue
            if any(i not in (a, b, c) and X(p[a], p[b], p[i]) >= 0 and X(p[b], p[c], p[i]) >= 0 and X(p[c], p[a], p[i]) >= 0 for i in idx): continue
            out.append([a, b, c]); idx.pop(k); break
        else: out.append([idx[0], idx[1], idx[2]]); idx.pop(1)
    out.append(idx); return out
def rrect(w, h, r, n=4):
    """Rounded rectangle outline, counter-clockwise."""
    o = []
    for cx, cy, a in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for t in np.radians(np.linspace(a, a + 90, n + 1)): o.append((cx + r * np.cos(t), cy + r * np.sin(t)))
    return o


def chain(path, mat, L=.06, r=.007, lm=1.):
    """Oval links along a path, every other one turned."""
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]; n = max(2, int(s[-1] / (L - r * 2.4))); t = np.linspace(0, s[-1], n); pt = np.stack([np.interp(t, s, path[:, i]) for i in range(3)], 1); T = np.gradient(pt, axis=0); out = []
    w = L * .34
    for i in range(n):
        a = np.linspace(0, TAU, 15); k = np.stack([np.sign(np.cos(a)) * (L / 2 - w) + np.cos(a) * w, np.sin(a) * w, 0 * a], 1); z = T[i] / np.linalg.norm(T[i]); u = np.array([0, 1., 0]) if abs(z[1]) < .8 else np.array([1., 0, 0]); x = np.cross(u, z); x /= np.linalg.norm(x); y = np.cross(z, x)
        if i % 2: x, y = y, -x
        out.append(tube(pt[i] + k[:, :1] * z + k[:, 1:2] * x, r, mat, 6, caps=False, closed=True, lm=lm))
    return join(out)
def coil(r, pitch, turns, wire, mat, n=14, seg=6, **k): a = np.linspace(0, turns * TAU, int(turns * n) + 1); return tube(np.stack([r * np.cos(a), a / TAU * pitch, r * np.sin(a)], 1), wire, mat, seg, **k)


# ---------- lightmap packing ----------
def pack_charts(parts, size=1024, pad=2, want=70):
    """Gives each part a Q (m,3,2) lightmap uv in 0..1. Returns pixels per metre used."""
    R = []
    for i, p in enumerate(parts):
        nk = p.K.max() + 1; L, K = p.L.reshape(-1, 2), np.repeat(p.K, 3); lo = np.full((nk, 2), 1e9); hi = -lo; np.minimum.at(lo, K, L); np.maximum.at(hi, K, L)
        for k in np.unique(p.K): R.append((i, k, *lo[k], *np.maximum(hi[k] - lo[k], 1e-4), p.lm))
    R = np.array(R)
    def attempt(d):
        w, h = np.ceil(R[:, 4] * d * R[:, 6]) + 1 + 2 * pad, np.ceil(R[:, 5] * d * R[:, 6]) + 1 + 2 * pad; turn = h > w; W, H = np.where(turn, h, w), np.where(turn, w, h)
        if W.max() > size: return None
        o = np.lexsort((-W, -H)); xy = np.zeros((len(R), 2)); shelves = []; top = 0
        for i in o:                                                 # shelf packing, best of the open shelves
            for s in shelves:
                if s[1] + W[i] <= size and H[i] <= s[2]: xy[i] = s[1], s[0]; s[1] += W[i]; break
            else:
                if top + H[i] > size: return None
                xy[i] = 0, top; shelves.append([top, W[i], H[i]]); top += H[i]
        return xy, turn
    lo, hi, best = 2., want * 1., None
    for _ in range(11):
        mid = hi if best is None and _ == 0 else (lo + hi) / 2; r = attempt(mid)
        if r: best = (mid, *r); lo = mid
        else: hi = mid
        if hi - lo < .4: break
    d, xy, turn = best; at = {(int(a), int(b)): j for j, (a, b) in enumerate(R[:, :2])}
    for i, p in enumerate(parts):
        j = np.array([at[(i, k)] for k in p.K]); q = (p.L - R[j, 2:4][:, None]) * (d * R[j, 6])[:, None, None]; q = np.where(turn[j][:, None, None], q[..., ::-1], q)
        p.Q = (q + xy[j][:, None] + pad + .5) / size
    return d


# ---------- GLB ----------
def weld(parts, extra=None):
    """Parts of one material -> indexed arrays."""
    c = lambda a: np.concatenate([getattr(p, a).reshape(-1, getattr(p, a).shape[-1]) for p in parts]); P, N, U, C = c('P'), c('N'), c('U'), np.clip(c('C'), 0, 1); Q = c('Q') if hasattr(parts[0], 'Q') else None
    key = [np.round(P * 2e4), np.round(N * 500), np.round(U * 4096), np.round(C * 250)] + ([np.round(Q * 32768)] if Q is not None else [])
    _, i, inv = np.unique(np.hstack(key).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    F = inv.ravel().reshape(-1, 3); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    return dict(P=P[i], N=N[i], U=U[i], C=C[i], Q=None if Q is None else Q[i], F=F)


class GLB:
    def __init__(s): s.j = dict(asset=dict(version='2.0', generator='dead-tide tower_geo'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[], buffers=[]); s.b = bytearray(); s.m = {}
    def mat(s, n):
        if n not in s.m: s.m[n] = len(s.j['materials']); s.j['materials'].append(dict(name=n, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.8)))
        return s.m[n]
    def acc(s, a, ct, ty, norm=False, target=34962, mm=False):
        while len(s.b) % 4: s.b.append(0)
        st = a.dtype.itemsize * (a.shape[1] if a.ndim > 1 else 1); pad = (-st) % 4 if target == 34962 else 0
        if pad: a = np.hstack([a, np.zeros((len(a), pad // a.dtype.itemsize), a.dtype)])
        bv = dict(buffer=0, byteOffset=len(s.b), byteLength=a.nbytes, target=target)
        if target == 34962: bv['byteStride'] = st + pad
        s.j['bufferViews'].append(bv); s.b += a.tobytes(); d = dict(bufferView=len(s.j['bufferViews']) - 1, componentType=ct, count=len(a), type=ty)
        if norm: d['normalized'] = True
        if mm: n = dict(VEC3=3)[ty]; d['min'], d['max'] = a[:, :n].min(0).tolist(), a[:, :n].max(0).tolist()
        s.j['accessors'].append(d); return len(s.j['accessors']) - 1
    def mesh(s, name, by_mat, tile=None, plain=False):
        """by_mat: {material: welded dict}. tile=(ox,oy,sx,sy) places lightmap uvs in the big atlas. Returns mesh index, centre and scale for its node."""
        al = np.concatenate([w['P'] for w in by_mat.values()]); lo, hi = al.min(0), al.max(0); c, k = (lo + hi) / 2, max(1e-6, (hi - lo).max() / 2); pr = []
        for m, w in by_mat.items():
            if plain: at = dict(POSITION=s.acc(w['P'].astype('<f4'), 5126, 'VEC3', mm=True))
            else:
                at = dict(POSITION=s.acc(np.round((w['P'] - c) / k * 32767).astype('<i2'), 5122, 'VEC3', True, mm=True), NORMAL=s.acc(np.round(w['N'] * 127).astype('i1'), 5120, 'VEC3', True), TEXCOORD_0=s.acc(w['U'].astype('<f4'), 5126, 'VEC2'))
                if (w['C'] < .995).any(): at['COLOR_0'] = s.acc(np.round(np.c_[w['C'], np.ones(len(w['C']))] * 255).astype('u1'), 5121, 'VEC4', True)
                if w['Q'] is not None: q = w['Q'] if tile is None else w['Q'] * np.array(tile[2:]) + np.array(tile[:2]); at['TEXCOORD_1'] = s.acc(np.round(np.clip(q, 0, 1) * 65535).astype('<u2'), 5123, 'VEC2', True)
            big = len(w['P']) > 65535; pr.append(dict(attributes=at, indices=s.acc(w['F'].ravel().astype('<u4' if big else '<u2'), 5125 if big else 5123, 'SCALAR', target=34963), material=s.mat(m)))
        s.j['meshes'].append(dict(name=name, primitives=pr)); return len(s.j['meshes']) - 1, c, k
    def node(s, name, parent=None, t=None, q=None, sc=None, mesh=None, extras=None):
        d = dict(name=name)
        if t is not None: d['translation'] = [float(v) for v in t]
        if q is not None: d['rotation'] = [float(v) for v in q]
        if sc is not None: d['scale'] = [float(sc)] * 3
        if mesh is not None: d['mesh'] = mesh
        if extras: d['extras'] = extras
        s.j['nodes'].append(d); i = len(s.j['nodes']) - 1
        if parent is None: s.j['scenes'][0]['nodes'].append(i)
        else: s.j['nodes'][parent].setdefault('children', []).append(i)
        return i
    def write(s, path):
        while len(s.b) % 4: s.b.append(0)
        s.j['buffers'] = [dict(byteLength=len(s.b))]; js = json.dumps(s.j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
        with open(path, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(s.b)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(s.b), 0x004E4942) + s.b)
        return 28 + len(js) + len(s.b)
