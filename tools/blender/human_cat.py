"""Wick, the keeper's cat. Black, wet, one torn ear, pale green eyes. Volumes merged into one skin, short fur as fine strips.
Run like human_make.py, under the Blender lock:  python human_cat.py   then  node human_pack.mjs wick"""
import os, sys, json
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import bpy
from mathutils.bvhtree import BVHTree
from human_core import *
from human_person import CACHE, Part, tri_normals
from human_hair import Strips
from human_props import tube
# joints, standing, facing -Z, metres
J = {'hips': (0, .232, .135, None), 'spine': (0, .240, .050, 'hips'), 'chest': (0, .232, -.055, 'spine'), 'neck': (0, .262, -.120, 'chest'), 'head': (0, .303, -.158, 'neck'), 'jaw': (0, .292, -.170, 'head'), 'earL': (-.022, .335, -.150, 'head'), 'earR': (.022, .335, -.150, 'head'), 'eyeL': (-.0168, .3125, -.2030, 'head'), 'eyeR': (.0168, .3125, -.2030, 'head')}
for s, x in (('L', -1), ('R', 1)):
    J[f'sh{s}'] = (x * .034, .215, -.092, 'chest'); J[f'el{s}'] = (x * .038, .128, -.062, f'sh{s}'); J[f'wr{s}'] = (x * .034, .046, -.082, f'el{s}'); J[f'pa{s}'] = (x * .034, .014, -.096, f'wr{s}')
    J[f'hi{s}'] = (x * .036, .205, .138, 'hips'); J[f'kn{s}'] = (x * .046, .130, .096, f'hi{s}'); J[f'ho{s}'] = (x * .038, .062, .168, f'kn{s}'); J[f'fo{s}'] = (x * .036, .014, .140, f'ho{s}')
for i in range(8): a = i / 7; J[f'tail{i + 1}'] = (0, .248 - .05 * a - .03 * np.sin(a * 3), .185 + .29 * a, f'tail{i}' if i else 'hips')
NAMES = list(J); P0 = {k: np.array(v[:3], float) for k, v in J.items()}; PAR = {k: v[3] for k, v in J.items()}
# blobs: joint a, joint b, radius a, radius b, flatten
B = [('hips', 'spine', .060, .060), ('spine', 'chest', .060, .066), ('chest', 'neck', .064, .046), ('neck', 'head', .043, .040)]
for s in 'LR': B += [(f'sh{s}', f'el{s}', .036, .0185), (f'el{s}', f'wr{s}', .0165, .0115), (f'wr{s}', f'pa{s}', .0125, .0145), (f'hi{s}', f'kn{s}', .046, .026), (f'kn{s}', f'ho{s}', .022, .0115), (f'ho{s}', f'fo{s}', .0115, .0125)]
for i in range(7): B.append((f'tail{i + 1}', f'tail{i + 2}', .0135 - i * .0007, .0130 - i * .0007))


def capsule(a, b, ra, rb, n=12, m=14):
    t = np.linspace(0, 1, 7); pts, rr = [], []
    for k in (-1, -.8, -.45): pts.append(a + norm(a - b) * ra * -k); rr.append(ra * np.sqrt(1 - k * k))
    for x in t: pts.append(a + (b - a) * x); rr.append(ra + (rb - ra) * x)
    for k in (.45, .8, 1): pts.append(b + norm(b - a) * rb * k); rr.append(rb * np.sqrt(max(0, 1 - k * k)))
    v, f, _ = tube(np.array(pts), np.maximum(rr, 1e-4), m); return v, f


def ball(c, r, n=12, m=16):
    c, r = np.array(c, float), np.array(r, float); v = np.array([c + r * [np.sin(p) * np.cos(t), np.cos(p), np.sin(p) * np.sin(t)] for p in np.linspace(.001, np.pi - .001, n) for t in np.linspace(0, 2 * np.pi, m, endpoint=False)]); f = []
    for i in range(n - 1):
        for j in range(m): a, b, c_, d = i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j; f += [[a, b, c_], [a, c_, d]]
    return v, np.array(f)


def build():
    parts = [capsule(P0[a], P0[b], ra, rb) for a, b, ra, rb in B]; h = P0['head']
    parts += [ball(h + [0, .008, -.012], (.041, .037, .040)), ball(h + [0, -.007, -.045], (.0185, .0135, .0150)), ball(h + [-.0085, -.008, -.050], (.0105, .0090, .0095)), ball(h + [.0085, -.008, -.050], (.0105, .0090, .0095)), ball(h + [0, -.018, -.040], (.0125, .0075, .0125)), ball(h + [-.026, -.004, -.022], (.016, .017, .016)), ball(h + [.026, -.004, -.022], (.016, .017, .016)), ball(h + [0, .004, -.050], (.0075, .012, .011)), ball(P0['chest'] + [0, -.018, -.015], (.050, .060, .060)), ball(P0['spine'] + [0, -.018, .02], (.050, .050, .085))]
    for s in 'LR': # paws with toes
        for k, r in ((f'pa{s}', 1.), (f'fo{s}', .95)):
            for dx in (-.0085, -.0030, .0030, .0085): parts.append(ball(P0[k] + [dx, -.004, -.013 + abs(dx) * .45], np.array([.0050, .0072, .0092]) * r, 8, 10))
    V, F, o = [], [], 0
    for v, f in parts: V.append(v); F.append(f + o); o += len(v)
    V, F = np.concatenate(V), np.concatenate(F); bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('c'); me.from_pydata(V.tolist(), [], F.tolist()); ob = bpy.data.objects.new('c', me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob
    r = ob.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .0030; s = ob.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = 7; d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = .30
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = ev.to_mesh(); m.calc_loop_triangles(); v = np.array([x.co[:] for x in m.vertices]); t = np.array([x.vertices[:] for x in m.loop_triangles]); return v, t


def weights(v, pw=6):
    """By distance to each bone's own piece."""
    seg = [(a, b) for a, b, *_ in B] + [('head', None), ('jaw', None)]; W = np.zeros((len(v), len(NAMES)))
    for a, b in seg:
        p = P0[a]; q = P0[b] if b else p + (np.array([0, .005, -.02]) if a == 'head' else np.array([0, -.012, -.03])); d = q - p; t = np.clip(((v - p) @ d) / (d @ d), 0, 1); ds = np.linalg.norm(v - p - t[:, None] * d, axis=1); r = {'hips': .055, 'spine': .06, 'chest': .06, 'neck': .043, 'head': .035, 'jaw': .03}.get(a, .018); W[:, NAMES.index(a)] = np.maximum(W[:, NAMES.index(a)], 1 / (.004 + ds / r) ** pw)
    sd = v[:, 0]
    for k, n in enumerate(NAMES):
        if n[-1] in 'LR' and n[:-1] in ('sh', 'el', 'wr', 'pa', 'hi', 'kn', 'ho', 'fo'): W[:, k] *= (sd < .004) if n[-1] == 'L' else (sd > -.004)
    e = P0['head']; W[:, NAMES.index('jaw')] *= (v[:, 1] < e[1] - .0150) & (v[:, 2] < e[2] - .020); W /= W.sum(1, keepdims=True); W[W < .03] = 0; return W / W.sum(1, keepdims=True)


def wick():
    v, t = build(); n = tri_normals(v, t); rng = np.random.default_rng(7); W = weights(v); col = np.ones((len(v), 4)); fur = np.array([.0105, .0100, .0105]); col[:, :3] = fur * (.7 + .7 * fbm3(v, 60, 3, 3))[:, None]; h = P0['head']; nose = np.linalg.norm(v - (h + [0, -.0005, -.0605]), axis=1) < .0062; col[nose, :3] = (.030, .022, .022); limb = np.isin(np.argmax(W, 1), [NAMES.index(a + s) for a in ('el', 'wr', 'kn', 'ho', 'sh', 'hi') for s in 'LR']); uv = np.where(limb[:, None], np.stack([(v[:, 0] + v[:, 2]) * 26, v[:, 1] * 9], 1), np.stack([(v[:, 0] * .7 + v[:, 1]) * 24, v[:, 2] * 8], 1)); parts = [Part('cat', 'fur', v, t, uv, W, col, n, budget=7000)]
    one = lambda m, b: np.eye(len(NAMES))[np.full(m, NAMES.index(b))]; tree = BVHTree.FromPolygons(v.tolist(), t.tolist())
    for s, x in (('L', -1), ('R', 1)): # ears: cupped triangles. The left one is torn
        b0 = P0['ear' + s]; V, T, U = [], [], []; rows, cols = 7, 9
        for i in range(rows):
            f = i / (rows - 1)
            for j in range(cols): g = j / (cols - 1) * 2 - 1; w = .0165 * (1 - f) ** .8 + .0008; cut = .010 * max(0, 1 - abs(g - .45) / .42) if s == 'L' else 0; cut += .005 * max(0, 1 - abs(g + .5) / .25) if s == 'L' else 0; y = min(f * .036, .036 - cut * 1.5 * smooth(.3, .9, f)); V.append(b0 + [x * (.004 + .008 * f) + g * w, y - .006, -.004 + .012 * (1 - g * g) * (1 - f * .6) - .006]); U.append([g * .2, f * .3])
        for i in range(rows - 1):
            for j in range(cols - 1): a = i * cols + j; T += [[a, a + 1, a + cols + 1], [a, a + cols + 1, a + cols]]
        V = np.array(V); c = np.ones((len(V), 4)); c[:, :3] = fur * 1.3; parts.append(Part('ear' + s, 'fur', V, np.array(T), np.array(U), one(len(V), 'ear' + s), c))
        e = P0['eye' + s]; E, ET = ball(e + [-x * .0004, 0, .0042], (.0088, .0088, .0088), 14, 18); d = norm(E - (e + [-x * .0004, 0, .0042])); ax = norm(np.array([x * .30, .04, -1.])); u_ = norm(np.cross([0, 1, 0], ax)); w_ = np.cross(ax, u_); an = np.arccos(np.clip(d @ ax, -1, 1)) / 1.6; ph = np.arctan2(d @ w_, d @ u_); ce = 2; cx, cy = (ce % 4 + .5) / 4, 1 - (ce // 4 + .5) / 2; ru = np.clip(an, 0, 1) * .62; eu = np.stack([cx + np.cos(ph) * ru * .125 * .92, cy + np.sin(ph) * ru * .25 * .92], 1); c = np.ones((len(E), 4)); c[:, :3] = (.55, .80, .42); parts.append(Part('eye' + s, 'eye', E, ET, eu, one(len(E), 'eye' + s), c))
    st = Strips(); ids = rng.choice(len(v), 2400, p=(lambda a: a / a.sum())(np.where(v[:, 1] > .05, 1., .2))) # fur lying back, in wet points
    for i in ids:
        b = NAMES[int(np.argmax(W[i]))]; p, nn = v[i], n[i]; fl = np.array([0, -.35, 1.]) if b not in ('head', 'jaw') else np.array([0, .25, 1.]); fl = np.array([0, -1., .25]) if b[:2] in ('sh', 'el', 'wr', 'hi', 'kn', 'ho') else fl; d = norm(fl - nn * (fl @ nn) + rng.normal(0, .22, 3)); L = rng.uniform(.009, .017) * (.5 if b in ('head', 'jaw', 'paL', 'paR', 'foL', 'foR') else 1); st.add(np.array([p - nn * .001, p + d * L * .55 + nn * .0010, p + d * L + nn * .0009]), np.repeat(nn[None], 3, 0), np.array([.0007, .0008, .0001]), fur * rng.uniform(.7, 2.0), u0=rng.uniform(0, 1))
    class Fake: pass
    F = Fake(); F.parts = parts; F.nearest = lambda V, **k: (W[np.array([tree.find_nearest(a)[2] for a in V])][:, :] if False else near(V), None)
    from mathutils.kdtree import KDTree
    kd = KDTree(len(v)); [kd.insert(a, i) for i, a in enumerate(v)]; kd.balance(); near = lambda V: W[[kd.find(a)[1] for a in V]]; st.part(F, 'furtips', (0,), mat='fur')
    ws = Strips()
    for x in (-1, 1):
        for k in range(7): p = h + np.array([x * .011, -.006 - .0025 * (k % 3), -.056 + .002 * (k // 3)]); d = norm(np.array([x, rng.uniform(-.15, .25), rng.uniform(-.15, .35)])); ws.add(np.array([p, p + d * .018, p + d * .034 + [0, -.003, .004]]), np.repeat(np.array([[0, 1., 0]]), 3, 0), np.array([.0003, .00025, .00005]), (.30, .30, .29))
    ws.part(F, 'whiskers', (0,)); blob, off, Jn = [], 0, {'name': 'wick', 'parts': [], 'bones': [], 'meta': {'height': .30, 'cat': 1, 'skin': 'dead'}}
    def put(a, ty):
        nonlocal off; b = np.ascontiguousarray(a, ty).tobytes(); b += b'\0' * (-len(b) % 4); blob.append(b); o = off; off += len(b); return o
    for k in NAMES: M = np.eye(4); M[:3, 3] = -P0[k]; Jn['bones'].append({'name': k, 'parent': PAR[k], 't': (P0[k] - (P0[PAR[k]] if PAR[k] else 0)).tolist(), 'ibm': M.T.ravel().tolist()})
    for p in parts:
        top = np.argsort(-p.W, 1)[:, :4]; w = np.take_along_axis(p.W, top, 1); w /= w.sum(1, keepdims=True); wi = np.round(w * 255).astype(int); wi[:, 0] += 255 - wi.sum(1); top[wi == 0] = 0; Jn['parts'].append({'name': p.name, 'mat': p.mat, 'nv': len(p.v), 'nt': len(p.tri), 'budget': p.budget, 'lods': list(p.lods), 'group': None, 'v': put(p.v, 'f4'), 'n': put(p.n, 'f4'), 'uv': put(p.uv, 'f4'), 'col': put(np.clip(p.col, 0, 1), 'f4'), 'j': put(top, 'u1'), 'w': put(wi, 'u1'), 'tri': put(p.tri, 'u4'), 'far': put(p.col[:, :3], 'f4')})
    open(os.path.join(CACHE, 'wick.bin'), 'wb').write(b''.join(blob)); json.dump(Jn, open(os.path.join(CACHE, 'wick.json'), 'w')); print('wick', [(p.name, len(p.tri)) for p in parts])


if __name__ == '__main__': wick()
