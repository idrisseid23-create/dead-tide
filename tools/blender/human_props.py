"""Small things people wear: straps, belts, buttons, hats, hoods, chains, tubes. Everything is shaped to the body by ray casts."""
import numpy as np
from mathutils.bvhtree import BVHTree
from human_core import *
from human_rig import IDX, BONES, S
from human_person import Part, tri_normals
from human_raster import tris


def fix_out(P, v, t, tree=None):
    """Turns triangles so they face away from the body."""
    tree = tree or P.tree; c = v[t].mean(1); n = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); s = 0.
    for k in range(0, len(t), max(1, len(t) // 200)): q, nn, _, _ = tree.find_nearest(c[k]); s += np.dot(n[k], nn)
    return t if s >= 0 else t[:, ::-1]


def grid_tris(rows, cols, wrap=False, o=0):
    T = []; c2 = cols if wrap else cols - 1
    for i in range(rows - 1):
        for j in range(c2): a, b, c, d = i * cols + j, i * cols + (j + 1) % cols, (i + 1) * cols + (j + 1) % cols, (i + 1) * cols + j; T += [[a, b, c], [a, c, d]]
    return np.array(T) + o


def part(P, name, mat, v, t, uv, color, W=None, bone=None, **k):
    v = np.asarray(v, float)
    if bone: W = np.zeros((len(v), len(BONES))); W[:, IDX[bone]] = 1
    elif W is None: W, _ = P.nearest(v)
    col = np.ones((len(v), 4)); col[:, :3] = color; p = Part(name, mat, v, t, uv, W, col, **k); P.parts.append(p); return p


def strap(P, pts, width, color, name='strap', mat='cloth', thick=.003, tree=None, n=40, lods=(0, 1), lift=.0025, W=None, straight=False):
    """A band laid over the clothes through rough points (they are pulled onto the surface)."""
    tree = tree or P.solid(); pts = np.array(pts, float); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]); s = np.linspace(0, L[-1], n); c = np.stack([np.interp(s, L, pts[:, i]) for i in range(3)], 1)
    for _ in range(4): c[1:-1] = c[1:-1] * .5 + (c[2:] + c[:-2]) * .25
    nr = np.zeros_like(c)
    for i in range(n): q, nn, _, _ = tree.find_nearest(c[i]); c[i], nr[i] = q, nn
    for _ in range(3): c[1:-1] = c[1:-1] * .5 + (c[2:] + c[:-2]) * .25; nr[1:-1] += nr[2:] + nr[:-2]; nr = norm(nr)
    if straight: # down the front: keeps its line, takes only the depth from the cloth
        x0 = np.interp(s, L, pts[:, 0]); yy = np.interp(s, L, pts[:, 1]); z = np.array([(lambda h: h[0][2] if h[0] is not None else np.nan)(tree.ray_cast((a, b, -.9), (0, 0, 1), 1.3)) for a, b in zip(x0, yy)]); ok = ~np.isnan(z); z = np.interp(np.arange(n), np.nonzero(ok)[0], z[ok])
        for _ in range(3): z[1:-1] = np.minimum(z[1:-1], z[1:-1] * .5 + (z[2:] + z[:-2]) * .25)
        c = np.stack([x0, yy, z], 1); nr = np.repeat(np.array([[0, 0, -1.]]), n, 0)
    for i in range(0 if straight else n): q, nn, _, d = tree.find_nearest(c[i]); q, nn = np.array(q), np.array(nn); c[i] = q if (c[i] - q) @ nn < 0 else c[i]
    t = norm(np.gradient(c, axis=0)); side = norm(np.cross(t, nr)); o = [(-.5, -.001), (-.5, lift + thick * .6), (0, lift + thick), (.5, lift + thick * .6), (.5, -.001)]; V = np.concatenate([c + side * width * a + nr * b for a, b in o]).reshape(5, n, 3).transpose(1, 0, 2).reshape(-1, 3); uv = np.stack([np.tile([0, .1, .5, .9, 1.], n) * width / .5, np.repeat(s, 5) / .5], 1); T = fix_out(P, V, grid_tris(n, 5), tree); return part(P, name, mat, V, T, uv, color, lods=lods, W=None if W is None else W(V))


def band(P, y, width, color, name='belt', mat='oilskin', thick=.004, n=44, tree=None, buckle=None, lods=(0, 1)):
    """A belt at standing height y."""
    tree = tree or P.solid(); off = y - P.rig.q['hips'][1] + P.rig.p['hips'][1]; c = np.array([0, off, P.rig.p['hips'][2] + .0]); pts = []
    for i in range(n):
        a = i / n * 2 * np.pi; d = np.array([np.sin(a), 0, -np.cos(a)]); r = tree.ray_cast(c + d * .31 * P.scale, -d, .31 * P.scale); pts.append(np.array(r[0]) if r[0] is not None else c + d * .16 * P.scale)
    pts = np.array(pts)
    for _ in range(6): pts = np.maximum(pts * 0 - 9, pts * .5 + (np.roll(pts, 1, 0) + np.roll(pts, -1, 0)) * .25)
    out = norm((pts - c) * [1, 0, 1]); pts += out * .004; V, U = [], []
    for f, b in ((-.5, -.002), (-.5, thick), (.5, thick), (.5, -.002)): V.append(pts + out * b + np.array([0, width * f, 0]))
    V = np.concatenate(V).reshape(4, n, 3).transpose(1, 0, 2).reshape(-1, 3); uv = np.stack([np.repeat(np.arange(n) / n * .9 / .5, 4), np.tile([0, .02, .1, .12], n)], 1); T = []
    for i in range(n):
        for k in range(3): a, b_ = i * 4 + k, ((i + 1) % n) * 4 + k; T += [[a, b_, b_ + 1], [a, b_ + 1, a + 1]]
    T = fix_out(P, V, np.array(T), tree); part(P, name, mat, V, T, uv, color, lods=lods)
    if buckle is not None: f = pts[0]; box(P, f + np.array([0, 0, -thick - .003]), (.022, width * .62, .003), buckle, name='buckle', mat='metal', lods=(0,))


def box(P, c, h, color, name='box', mat='cloth', R=None, bone=None, lods=(0, 1), W=None, soft=.0):
    s = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], float); f = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]; V, T, U = [], [], []
    for q in f: a = len(V); V += [s[i] * h for i in q]; U += [[0, 0], [.1, 0], [.1, .1], [0, .1]]; T += [[a, a + 1, a + 2], [a, a + 2, a + 3]]
    V = np.array(V); V = (V @ R.T if R is not None else V) + c; return part(P, name, mat, V, np.array(T), np.array(U), color, W=W, bone=bone, lods=lods)


def buttons(P, x, ys, size, color, tree=None, mat='oilskin', name='buttons', proud=.003):
    """Round buttons down the front, at standing heights ys."""
    tree = tree or P.solid(); V, T, U, o = [], [], [], 0; dy = P.rig.p['chest'][1] - P.rig.q['chest'][1]
    for y in ys:
        h = tree.ray_cast((x, y + dy, -.8), (0, 0, 1), 1.2)
        if h[0] is None: continue
        c, n = np.array(h[0]), norm(np.array(h[1])); u = norm(np.cross([0, 1, 0], n)); w = np.cross(n, u)
        for r, z in ((1, -.001), (1, proud), (.82, proud + .0012), (.66, proud + .0004), (0, proud + .0004)):
            for k in range(10): a = k / 10 * 2 * np.pi; V.append(c + (u * np.cos(a) + w * np.sin(a)) * size * r + n * z); U.append([.5 + .04 * np.cos(a) * r, .5 + .04 * np.sin(a) * r])
        T.append(grid_tris(5, 10, True, o)); o += 50
    V, T = np.array(V), np.concatenate(T); part(P, name, mat, V, fix_out(P, V, T, tree), np.array(U), color, lods=(0,))


def tube(path, rad, sides=8, vlen=.25, flat=1.):
    """Round tube along a path. rad per point. Returns v, t, uv."""
    path = np.asarray(path, float); n = len(path); rad = np.broadcast_to(rad, (n,)); t = norm(np.gradient(path, axis=0)); u = norm(np.cross(t[0], [0.3, .1, .9])); V, U = [], []; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])
    for i in range(n):
        u = norm(u - t[i] * (u @ t[i])); w = np.cross(t[i], u)
        for k in range(sides + 1): a = k / sides * 2 * np.pi; V.append(path[i] + (u * np.cos(a) + w * np.sin(a) * flat) * rad[i]); U.append([k / sides, L[i] / vlen])
    T = grid_tris(n, sides + 1)[:, ::-1]; return np.array(V), T, np.array(U)


def merge(parts):
    V, T, U, o = [], [], [], 0
    for v, t, u in parts: V.append(v); T.append(np.asarray(t) + o); U.append(u); o += len(v)
    return np.concatenate(V), np.concatenate(T), np.concatenate(U)


def head_ring(P, up=.05):
    """Half width, half depth, centre and top of the head at a height above the eyes."""
    B = P.B[(P.headw > .5) & ~P.ear]; k = P.scale * P.headk; e = (P.rig.p['eyeL'] + P.rig.p['eyeR']) / 2; m = np.abs(B[:, 1] - e[1] - up * k) < .008 * k; R = B[m]; return np.abs(R[:, 0]).max(), (R[:, 2].max() - R[:, 2].min()) / 2, np.array([0, e[1] + up * k, (R[:, 2].max() + R[:, 2].min()) / 2]), B[:, 1].max()


def hat(P, kind, color, band_color=None, mat='cloth', tilt=0., group=None, lods=(0, 1, 2)):
    """'flat' working cap, 'captain' peaked cap, 'fedora'. Lathed on the head's own oval."""
    a, b, c, top = head_ring(P, .042 if kind != 'fedora' else .036); h = top - c[1]; n = 40; rng = P.rng; A = np.arange(n) / n * 2 * np.pi
    R = {'flat': [(1.02, -.022), (1.05, .000), (1.16, .016), (1.24, .030), (1.18, h * .72), (.95, h + .006), (.5, h + .014), (.02, h + .015)], 'captain': [(1.03, -.014), (1.045, -.002), (1.05, .028), (1.06, .034), (1.30, .062), (1.30, .070), (1.05, .084), (.5, h + .010), (.02, h + .012)],
         'fedora': [(1.52, .012), (1.60, .002), (1.59, -.003), (1.3, -.004), (1.06, .002), (1.05, .012), (1.04, .045), (1.02, h * .7), (.94, h + .012), (.80, h + .028), (.55, h + .020), (.25, h + .012), (.02, h + .010)]}[kind]
    V, U = [], []
    for i, (r, y) in enumerate(R):
        for k in range(n + 1):
            t = A[k % n]; fx, fz = np.sin(t), -np.cos(t); rr = r + (.02 * np.sin(t * 3 + i) if kind == 'flat' and i > 1 else 0); p = np.array([fx * a * rr, y, fz * b * rr])
            if kind == 'flat' and i > 1 and fz < 0: p[2] += fz * .018 * min(i, 5) / 5; p[1] -= .012 * -fz * (i > 2)
            if kind == 'captain' and i in (4, 5, 6): p[1] += .014 * -fz
            if kind == 'fedora' and i < 4: p[1] += .012 * abs(fx) ** 2 - .014 * max(0, -fz) ** 2
            if kind == 'fedora' and i > 7: p[0] *= .72 if i > 8 else .9; p[1] -= .016 * (abs(fx) < .5) * (i > 9); p[1] += .008 * max(0, -fz)
            V.append(c + p); U.append([k / n * 2 * np.pi * a / .5, (y + r * a) / .5])
    V = np.array(V); T = grid_tris(len(R), n + 1); cen = c + [0, .03, .0]; f = ((np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])) * (V[T].mean(1) - cen)).sum(); T = T if f > 0 else T[:, ::-1]
    parts = [(V, T, np.array(U))]; part(P, 'hat', mat, V, T, np.array(U), color, bone='head', lods=lods, group=group)
    if kind in ('flat', 'captain'): # the peak
        m = 21; V2 = []; L = .052 if kind == 'captain' else .042
        for up in (0, .003):
            for j in range(4):
                for k in range(m): t = (k / (m - 1) - .5) * 2.1; f = j / 3; r = .99; ext = L * f * np.cos(t * .74) ** .7; V2.append(c + np.array([np.sin(t) * (a * r + ext * .55), -.004 - .024 * f * np.cos(t) ** 2 + up, -np.cos(t) * (b * r) - ext - .014 * np.cos(t) * (kind == 'flat')]))
        V2 = np.array(V2); g = grid_tris(4, m); T2 = np.concatenate([g, g[:, ::-1] + 4 * m]); part(P, 'peak', 'oilskin', V2, T2, V2[:, [0, 2]] / .5, (.012, .012, .014) if kind == 'captain' else np.array(color) * .9, bone='head', lods=(0, 1), group=group)
    if band_color is not None:
        y0, y1 = (.003, .032) if kind == 'fedora' else (-.002, .028); V3 = np.array([c + np.array([np.sin(t) * a * 1.065, y, -np.cos(t) * b * 1.065]) for y in (y0, y1) for t in np.arange(n + 1) / n * 2 * np.pi]); T3 = grid_tris(2, n + 1); f = (np.cross(V3[T3[:, 1]] - V3[T3[:, 0]], V3[T3[:, 2]] - V3[T3[:, 0]]) * (V3[T3].mean(1) - cen)).sum(); part(P, 'hatband', 'cloth', V3, T3 if f > 0 else T3[:, ::-1], V3[:, [0, 1]] / .5, band_color, bone='head', lods=(0,), group=group)


def hood_down(P, color, mat='oilskin', size=1.):
    """The hood lying folded on the shoulders: a soft roll round the neck that widens into a bag at the back."""
    r = P.rig; k = P.scale; nk = r.p['neck'] + np.array([0, .005, .012]) * k; nA, nC = 33, 15; V, U = [], []; tree = P.solid(); rng = P.rng
    for i in range(nA):
        a = (i / (nA - 1) - .5) * 2 * np.radians(146); bk = np.cos(a * .5) ** 1.5; d = np.array([np.sin(a), 0, np.cos(a)]); rad = (.072 + .030 * bk) * k; drop = .150 * bk ** 3 * size * k; en = smooth(0, .22, 1 - abs(a) / np.radians(146)); th = (.013 + .017 * bk) * k * size * (.12 + .88 * en); c = nk + d * (rad + .006 * k) + np.array([0, .004 - .052 * (1 - bk) - .022 * (1 - en), -.016 * (1 - bk)]) * k
        for j in range(nC + 1):
            t = j / nC * 2 * np.pi; ou, upv = np.cos(t), np.sin(t); fold = 1 + .10 * np.sin(a * 7 + t * 2) + .08 * np.sin(a * 13 + 1.3 - t); p = c + d * ou * th * fold * (1.25 if ou > 0 else .8) + np.array([0, upv * th * fold * 1.15, 0]); dn = max(0, -upv) ** 1.0 * (ou > -.55); p = p + np.array([0, -drop * dn, 0]) + d * drop * .16 * dn
            q, n, _, dist = tree.find_nearest(p); s = (p - np.array(q)) @ np.array(n)
            if s < .004 and dist < .08: p = np.array(q) + np.array(n) * .005
            V.append(p); U.append([a * rad / .5 * 1.4, j / nC * .30 / .5 * (1 + bk)])
    V = np.array(V); T = grid_tris(nA, nC + 1); cen = V.reshape(nA, nC + 1, 3).mean(1); f = (np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]) * (V[T].mean(1) - np.repeat(cen[:-1], nC * 2, 0))).sum(); T = T if f > 0 else T[:, ::-1]; W = np.zeros((len(V), len(BONES))); W[:, IDX['chest']] = .9; W[:, IDX['neck']] = .1; part(P, 'hood', mat, V, T, np.array(U), color, W=W)


def chain(path, link=.052, wire=.0085, seg=10, sides=6, radial=None):
    """Anchor chain: stud links turned a quarter each time along a path."""
    path = np.asarray(path, float); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]); pitch = link * 1.42; n = int(L[-1] / pitch); out = []; ref = np.array([.2, .3, .9])
    for i in range(n):
        s = (i + .5) * pitch; c = np.array([np.interp(s, L, path[:, k]) for k in range(3)]); c2 = np.array([np.interp(min(s + .01, L[-1]), L, path[:, k]) for k in range(3)]); c1 = np.array([np.interp(max(s - .01, 0), L, path[:, k]) for k in range(3)]); t = norm(c2 - c1); u = norm(np.cross(t, ref)); w = np.cross(t, u); ref = u * .2 + w * .98; a = np.arange(seg + 1) / seg * 2 * np.pi; side = u if i % 2 else w
        if radial is not None: r0 = norm(np.array([np.interp(s, L, radial[:, k]) for k in range(3)])); side = norm(np.cross(t, r0) + (.55 if i % 2 else -.55) * r0) # lies against something round: every link half sunk
        P_ = c + np.outer(np.cos(a) * link, t) + np.outer(np.sin(a) * link * .62, side); v, tt, uu = tube(P_, wire, sides, .1); out.append((v, tt, uu))
    return merge(out)
