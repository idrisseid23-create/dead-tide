"""Garments: cut from the body mesh, made denser, let fall with Blender's cloth solver, given hems.
Run only under the Blender lock. Returns plain numpy meshes that keep the body's weights."""
import numpy as np, bpy, time, os, hashlib
from mathutils.bvhtree import BVHTree
from human_core import norm, vertex_normals, fbm3, smooth, ROOT


def sub(quads, keep):
    """Body quads -> small mesh: (ids of body points used, quads into them)."""
    q = quads[keep]; ids, inv = np.unique(q, return_inverse=True); return ids, inv.reshape(q.shape)


def edges_of(q):
    e = np.sort(np.concatenate([q[:, [0, 1]], q[:, [1, 2]], q[:, [2, 3]], q[:, [3, 0]]]), 1); e, c = np.unique(e, axis=0, return_counts=True); return e, c


def subdivide(attrs, q, smooth_pos=True):
    """One round of quad subdivision. attrs: dict of (n,k) arrays, 'v' is smoothed (Catmull-Clark), the rest stay linear."""
    n = len(attrs['v']); es = np.sort(np.concatenate([q[:, [0, 1]], q[:, [1, 2]], q[:, [2, 3]], q[:, [3, 0]]]), 1)
    e, inv, cnt = np.unique(es, axis=0, return_inverse=True, return_counts=True); inv = inv.reshape(4, -1).T; m = len(q); ei = n + inv; fi = n + len(e) + np.arange(m)
    out = {}
    for k, a in attrs.items():
        mid = (a[e[:, 0]] + a[e[:, 1]]) / 2; fc = a[q].mean(1); new = a.copy()
        if k == 'v' and smooth_pos:
            ef = np.zeros_like(mid); np.add.at(ef, inv.ravel(), np.repeat(fc, 4, 0)); inner = cnt == 2
            mid2 = mid.copy(); mid2[inner] = (mid[inner] * 2 + ef[inner]) / 4
            val = np.zeros(n); F = np.zeros_like(a); E = np.zeros_like(a); np.add.at(val, q.ravel(), 1); np.add.at(F, q.ravel(), np.repeat(fc, 4, 0))
            ec = np.zeros(n); np.add.at(ec, e.ravel(), 1); np.add.at(E, e[:, 0], mid); np.add.at(E, e[:, 1], mid)
            bd = np.zeros(n, bool); bd[e[~inner].ravel()] = True; ok = ~bd & (val > 2)
            v_ = val[ok][:, None]; new[ok] = (F[ok] / v_ + 2 * E[ok] / ec[ok][:, None] + (v_ - 3) * a[ok]) / v_
            # open edges: smooth along the edge only
            be = e[~inner]; B = np.zeros_like(a); bc = np.zeros(n); np.add.at(B, be[:, 0], a[be[:, 1]]); np.add.at(B, be[:, 1], a[be[:, 0]]); np.add.at(bc, be.ravel(), 1); o2 = bd & (bc == 2); new[o2] = a[o2] * .75 + B[o2] * .125
            mid = mid2
        out[k] = np.concatenate([new, mid, fc])
    a, b, c, d = q.T; w, x, y, z = ei.T
    return out, np.concatenate([np.stack([a, w, fi, z], 1), np.stack([w, b, x, fi], 1), np.stack([fi, x, c, y], 1), np.stack([z, fi, y, d], 1)])


def laplace(v, q, k=.5, it=1, mask=None):
    e, _ = edges_of(q); c = np.zeros(len(v)); np.add.at(c, e.ravel(), 1)
    for _ in range(it):
        s = np.zeros_like(v); np.add.at(s, e[:, 0], v[e[:, 1]]); np.add.at(s, e[:, 1], v[e[:, 0]]); d = (s / np.maximum(c, 1)[:, None] - v) * k
        v = v + (d if mask is None else d * mask[:, None])
    return v


def _mesh(name, v, q):
    # Blender is Z up: (x, -z, y)
    me = bpy.data.meshes.new(name); me.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).tolist(), [], q.tolist()); me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o


def drape(v, q, body_v, body_q, pin=None, frames=26, slack=.08, mass=.35, bend=.4, stiff=12., gap=.004, gravity=1., wind=None, pressure=0, selfc=False, log=''):
    """Lets cloth fall on the body. slack .08 = cut 8% too big. pin: 0..1 per point."""
    h = hashlib.sha1(); [h.update(np.round(np.asarray(a, float), 5).tobytes()) for a in (v, q, body_v, body_q, pin if pin is not None else [0], [frames, slack, mass, bend, stiff, gap, gravity, pressure, selfc])]; cf = os.path.join(ROOT, '.cache/humans', 'cloth_' + h.hexdigest()[:16] + '.npy')
    if os.path.exists(cf): return np.load(cf)
    t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.gravity = (0, 0, -9.81 * gravity); sc.frame_start = 1; sc.frame_end = frames
    bo = _mesh('body', body_v, body_q); cm = bo.modifiers.new('c', 'COLLISION'); bo.collision.thickness_outer = gap; bo.collision.thickness_inner = .02; bo.collision.cloth_friction = 12; bo.collision.damping = .6
    o = _mesh('cloth', v, q); g = o.vertex_groups.new(name='pin')
    if pin is not None:
        for w in np.unique(np.round(pin, 2)):
            if w > 0: g.add(np.nonzero(np.round(pin, 2) == w)[0].tolist(), float(w), 'REPLACE')
    m = o.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.quality = 6; s.mass = mass; s.tension_stiffness = stiff; s.compression_stiffness = stiff * .6; s.shear_stiffness = stiff * .4; s.bending_stiffness = bend; s.tension_damping = s.compression_damping = 8; s.air_damping = 2.5
    s.shrink_min = -slack
    if pin is not None: s.vertex_group_mass = 'pin'; s.pin_stiffness = 1.5
    if pressure: s.use_pressure = True; s.uniform_pressure_force = pressure
    c = m.collision_settings; c.use_collision = True; c.distance_min = gap; c.collision_quality = 3; c.use_self_collision = selfc; c.self_distance_min = gap
    m.point_cache.frame_start = 1; m.point_cache.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); a = np.zeros(len(v) * 3, np.float32); ev.data.vertices.foreach_get('co', a); a = a.reshape(-1, 3).astype(float); r = np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
    print(f'  drape {log}: {len(v)} points, {frames} frames, {time.time() - t:.1f} s, moved {np.linalg.norm(r - v, axis=1).mean() * 100:.1f} cm'); os.makedirs(os.path.dirname(cf), exist_ok=True); np.save(cf, r); return r


def keep_out(v, body_v, body_q, gap=.003):
    """Pushes cloth points that ended inside the body back out."""
    t = BVHTree.FromPolygons(body_v.tolist(), body_q.tolist()); n = 0; v = v.copy()
    for i, p in enumerate(v):
        c, nn, _, d = t.find_nearest(p)
        if c is None: continue
        s = (p[0] - c[0]) * nn[0] + (p[1] - c[1]) * nn[1] + (p[2] - c[2]) * nn[2]
        if s < gap and d < .05: k = gap - s; v[i] = p + np.array(nn) * k; n += 1
    return v, n


def loops(q):
    """Open edges as ordered loops of point ids."""
    d = {}; s = set()
    for f in q:
        for a, b in zip(f, np.roll(f, -1)): s.add((int(a), int(b)))
    nx = {a: b for a, b in s if (b, a) not in s}; out = []
    while nx:
        a = next(iter(nx)); l = [a]; b = nx.pop(a)
        while b != l[0] and b in nx: l.append(b); b = nx.pop(b)
        out.append(l)
    return out


def hem(attrs, q, depth=.018, thick=.0035, roll=.0015):
    """Turns every open edge inward so cloth has thickness: a rounded lip, then a strip going back inside."""
    v = attrs['v']; n = vertex_normals(v, q); base = len(v); add = {k: [] for k in attrs}; nq = []; cnt = base
    for L in loops(q):
        L = np.array(L); m = len(L)
        if m < 4: continue
        # direction back into the cloth, away from the open edge
        tan = norm(v[np.roll(L, -1)] - v[np.roll(L, 1)]); inn = norm(np.cross(n[L], tan)); ctr = np.zeros_like(inn)
        nb = {}
        for f in q[np.isin(q, L).any(1)]:
            for a in f: nb.setdefault(int(a), []).extend(int(x) for x in f)
        c = np.array([v[[x for x in nb[int(a)]]].mean(0) for a in L]); sg = np.sign(((c - v[L]) * inn).sum(1, keepdims=True)); sg[sg == 0] = 1; inn *= np.sign(sg.mean()) or 1
        rings = [v[L] - n[L] * thick * .5 - inn * roll, v[L] - n[L] * thick, v[L] - n[L] * thick * 1.1 + inn * depth]; prev = L
        for r in rings:
            ids = cnt + np.arange(m); cnt += m
            for k in attrs: add[k].append(r if k == 'v' else attrs[k][L])
            nq.append(np.stack([np.roll(prev, -1), prev, ids, np.roll(ids, -1)], 1)); prev = ids
    if not nq: return attrs, q
    return {k: np.concatenate([a] + add[k]) for k, a in attrs.items()}, np.concatenate([q] + nq)
