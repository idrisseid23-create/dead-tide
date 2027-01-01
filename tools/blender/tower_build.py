"""Builds the lighthouse: geometry, lightmap charts, GLBs, and a cache for the light bake.
Run: /opt/dt-tools/bpy/bin/python tower_build.py [quick]   (no Blender lock needed: numpy only)"""
import os, pickle, sys, time
from tower_kit import *
from lib_mat import ROOT
import tower_shell as S
CACHE = '/tmp/dt-tower'; TILES = {k: i for i, k in enumerate(IDS)}            # lightmap atlas 4 x 2


def build(only=None):
    os.makedirs(CACHE, exist_ok=True); rooms = {}
    try: import tower_props as PR
    except ImportError as e: PR = None; print('no props yet', e)
    try: import tower_ext as EX
    except ImportError as e: EX = None; print('no exterior yet', e)
    for i, id in enumerate(UP[:6]): rooms[id] = S.shell_room(i); rooms['stair_' + id] = S.stair(i)
    rooms['cellar'] = S.cellar()
    if EX: rooms.update(EX.build())
    if PR: PR.fill(rooms)
    return rooms


def pack(rooms, size=1024):
    """Each room shares its tile with the flight that leaves it."""
    for id in IDS:
        if id not in rooms: continue
        parts = list(rooms[id].static) + [q for p in rooms[id].props if p['move'] and p['lit'] and not p['hide'] for q in p['parts']]
        if 'stair_' + id in rooms: parts += rooms['stair_' + id].static
        d = pack_charts(parts, size); print(f'  lightmap {id}: {d:.0f} px/m, {len(parts)} parts')


def by_mat(parts):
    o = {}
    for p in parts: o.setdefault((p.mat, hasattr(p, 'Q')), []).append(p)
    return o


def export(rooms, path, ids, tiles=True):
    g = GLB(); root = g.node('tower', t=(0, TOP, 0)); stat = {}; seen = set()
    def q_of(yaw): h = np.radians(yaw) / 2; return [0, np.sin(h), 0, np.cos(h)]
    def put_mesh(name, parts, parent, tile, mv=None):
        """Parts -> one child mesh under parent; mv=(pos,yaw) moves geometry into the pivot's frame first."""
        if mv:
            pos, yaw = mv; R = rot('y', yaw); ps = []
            for p in parts:
                q = Part((p.P - pos) @ R, p.N @ R, p.U, p.L, p.K, p.mat, p.C);
                if hasattr(p, 'Q'): q.Q = p.Q
                ps.append(q)
            parts = ps
        w = {}
        for (m, hasq), ps in by_mat(parts).items(): w[m + ('' if hasq else '__free')] = weld(ps)
        mi, c, k = g.mesh(name, w, tile=tile); g.node(name, parent, t=c, sc=k, mesh=mi); return sum(len(v['F']) for v in w.values()), len(w)
    for id in ids:
        rm = rooms[id]; base = id.replace('stair_', ''); t = TILES.get(base); tile = None if t is None or not tiles else ((t % 4) / 4, (t // 4) / 2, .25, .5); gr = g.node(('room_' if id in IDS else '') + id, root); tr = dc = 0
        if rm.static: a, b = put_mesh('static_' + id, rm.static, gr, tile); tr += a; dc += b
        for p in rm.props:
            assert p['name'] not in seen, p['name']; seen.add(p['name']); ex = {k: v for k, v in p['ex'].items()}; ex.update(room=base, size=[round(float(v), 3) for v in p['hi'] - p['lo']])
            if p['move']:
                if p['hide']: ex['hide'] = True
                n = g.node(p['name'], gr, t=p['pos'], q=q_of(p['yaw']), extras=ex); a, b = put_mesh('m_' + p['name'], p['parts'], n, tile, (p['pos'], p['yaw']))
                if not p['hide']: tr += a; dc += b
            else: ex['static'] = True; g.node(p['name'], gr, t=p['pos'], q=q_of(p['yaw']), extras=ex)
        for n, pos, yaw in rm.marks:
            if n not in seen: seen.add(n); g.node(n, gr, t=pos, q=q_of(yaw), extras=dict(anchor=True, room=base))
        for s, tri in rm.cols.items():
            P = np.concatenate([np.asarray(a, float).reshape(-1, 3, 3) for a in tri]); V, inv = np.unique(np.round(P.reshape(-1, 3), 4), axis=0, return_inverse=True); F = inv.ravel().reshape(-1, 3)
            mi, c, k = g.mesh(f'col_{id}_{s}', {'col': dict(P=V, F=F)}, plain=True); g.node(f'col_{id}_{s}', gr, mesh=mi, extras=dict(surface=s, room=base))
        stat[id] = (tr, dc)
    n = g.write(path); print(f'{os.path.basename(path)} {n / 1e6:.2f} MB'); return stat


def cache(rooms):
    """Welded meshes in tower space for the bake and preview scripts."""
    out = {}
    for id, rm in rooms.items():
        L = {}; 
        for p in rm.static: L.setdefault(('static', True), []).append(p)
        for pr in rm.props:
            if pr['move']: L.setdefault((pr['name'], not pr['hide']), []).extend(pr['parts'])
        out[id] = {k: {m: weld(ps) for m, ps in by_mat(v).items()} for k, v in L.items()}
    pickle.dump(out, open(CACHE + '/tower.pkl', 'wb')); import json; json.dump({n: [float(v) for v in p] for rm in rooms.values() for n, p, _ in rm.marks}, open(CACHE + '/marks.json', 'w'))


if __name__ == '__main__':
    t = time.time(); R = build(); print(f'built {time.time() - t:.1f}s'); pack(R); print(f'packed {time.time() - t:.1f}s'); cache(R)
    A = [k for k in R if k in IDS or k.startswith('stair_')]; st = export(R, ROOT + '/assets/models/tower.glb', A)
    B = [k for k in R if k not in A]; st.update(export(R, ROOT + '/assets/models/tower_ext.glb', B, False) if B else {})
    for k, v in st.items(): print(f'  {k:16s} {v[0]:7d} tris {v[1]:3d} draws')
    print(f'done {time.time() - t:.1f}s')
