"""Light bake with Cycles on the CPU. Short runs that add up, so the Blender lock is never held for long.
  flock /tmp/dt-blender.lock python tower_bake.py cal                     how many watts make one candela
  flock /tmp/dt-blender.lock python tower_bake.py lit|dark|stove ROOM SPP SEED [SIZE]
  python tower_bake.py compose                                            filters, packs the atlases and writes the json (no Blender)
Lit = direct light with its shadows plus every bounce of the room's fixed lamps. Dark = open sky through the windows."""
import json, os, pickle, sys, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tower_lights import LAMPS, STOVE
IDS = ['cellar', 'kitchen', 'workshop', 'radio', 'bunk', 'watch', 'service', 'lamp']; D = '/tmp/dt-tower/'; N = 1024
hexc = lambda h: np.array([((c / 255 + .055) / 1.055) ** 2.4 if c > 10 else c / 255 / 12.92 for c in bytes.fromhex(h[1:])])


def bake(mode, room, spp, seed, size=N):
    from tower_bl import reset, mesh, point, B, bpy
    t0 = time.time(); s = reset(); d = pickle.load(open(D + 'tower.pkl', 'rb')); marks = json.load(open(D + 'marks.json')); lit, free = {}, {}
    for id in (room, 'stair_' + room):
        for (n, vis), mats in d.get(id, {}).items():
            if not vis or n == 'door_bar' or n.startswith('win_') or n.startswith('pane_') or n == 'lens_glass': continue
            for (m, q), w in mats.items():
                if not m.startswith('glow') and m not in ('paneglass', 'lensglass', 'atlas_decal', 'glassjar'): (lit if q else free).setdefault(m, []).append(w)
    def cat(g):
        o = {}
        for m, L in g.items():
            off = np.cumsum([0] + [len(w['P']) for w in L]); o[(m, True)] = {k: np.concatenate([w[k] for w in L]) if L[0][k] is not None else None for k in 'PNUCQ'}; o[(m, True)]['F'] = np.concatenate([w['F'] + off[i] for i, w in enumerate(L)])
        return o
    ob = mesh('lit', cat(lit), False); mesh('free', cat(free), False) if free else None; img = bpy.data.images.new('bake', size, size, float_buffer=True, alpha=True)
    for m in ob.data.materials: nt = m.node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; nt.nodes.active = n
    k = json.load(open(D + 'cal.json'))['w_per_cd']; bg = s.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1 if mode == 'dark' else 0
    for a, c, cd, *_ in ({'lit': LAMPS.get(room, []), 'stove': STOVE, 'dark': []}[mode]): point(marks[a], cd * k, tuple(hexc(c)), .3 if room == 'lamp' else .03)
    c = s.cycles; c.samples = spp; c.seed = seed; c.max_bounces = 6; c.diffuse_bounces = 5; c.sample_clamp_indirect = 1.2 if mode != 'dark' else 4; c.use_adaptive_sampling = False; c.caustics_reflective = c.caustics_refractive = False
    ob.data.uv_layers['LM'].active = True; ob.select_set(True); bpy.context.view_layer.objects.active = ob; t1 = time.time(); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, uv_layer='LM', margin=0, use_clear=True)
    a = np.empty(size * size * 4, 'f'); img.pixels.foreach_get(a); a = a.reshape(size, size, 4); f = f'{D}bake_{mode}_{room}.npz'; old = np.load(f) if os.path.exists(f) and seed else None; sm, w = (a[..., :3] * spp, spp) if old is None or old['s'].shape != a[..., :3].shape else (old['s'] + a[..., :3] * spp, old['w'] + spp); np.savez(f, s=sm, w=w, m=a[..., 3] > .5); e = sm / w; print(f'BAKE {mode} {room} {spp}spp setup {t1 - t0:.1f}s bake {time.time() - t1:.1f}s total spp {int(w)} mean {e[a[..., 3] > .5].mean():.4f} max {e.max():.2f} covered {(a[..., 3] > .5).mean():.2f}')


def cal():
    from tower_bl import reset, point, bpy
    s = reset(); bpy.ops.mesh.primitive_plane_add(size=.02); ob = bpy.context.object; m = bpy.data.materials.new('w'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.8, .8, .8, 1); ob.data.materials.append(m); img = bpy.data.images.new('b', 16, 16, float_buffer=True); n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; m.node_tree.nodes.active = n
    s.world.node_tree.nodes['Background'].inputs[1].default_value = 0; point((0, 1, 0), 1, (1, 1, 1), .001); s.cycles.samples = 16; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=0); v = np.array(img.pixels[:]).reshape(-1, 4)[:, :3].mean(); json.dump(dict(w_per_cd=float(1 / v)), open(D + 'cal.json', 'w')); print('1 W at 1 m bakes to', v, '-> watts per candela', 1 / v)


def blur(a, r):
    """Separable gaussian."""
    x = np.arange(-3 * r, 3 * r + 1); k = np.exp(-x * x / (2. * r * r)); k /= k.sum()
    for ax in (0, 1): a = sum(w * np.roll(a, int(i), ax) for w, i in zip(k, x))
    return a
def clean(e, m, r, sig):
    """Joint filter: neighbours count only inside the charts and only when they are about as bright, so shadow edges stay."""
    l = e.mean(2); K = np.stack([np.where(np.roll(m, d, (0, 1)), np.roll(l, d, (0, 1)), np.nan) for d in ((0, 0), (0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1), (0, 2), (0, -2), (2, 0), (-2, 0))])
    with np.errstate(all='ignore'):
        import warnings; warnings.simplefilter('ignore'); med = np.nan_to_num(np.nanmedian(K, 0)); k = np.where(m & (l > med * 1.5 + .004), (med * 1.25 + .004) / np.maximum(l, 1e-6), 1)            # single bright texels are noise, not light
    e = e * k[..., None]
    L = np.log(e.mean(2) + 1e-3); g = np.exp(blur(np.where(m, L, 0), 1) / 1); W = np.zeros(m.shape); S = np.zeros_like(e); L1 = blur(np.where(m, L, 0), 1.0) / np.maximum(blur(m * 1., 1.0), 1e-3)
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            mm = np.roll(m, (dy, dx), (0, 1)); w = mm * np.exp(-(dx * dx + dy * dy) / (r * r * .7)) * np.exp(-((np.roll(L1, (dy, dx), (0, 1)) - L1) / sig) ** 2); W += w; S += np.roll(e, (dy, dx), (0, 1)) * w[..., None]
    return np.where((W > 0)[..., None], S / np.maximum(W, 1e-9)[..., None], e)
def grow(e, m, n=10):
    for _ in range(n):
        w = np.zeros(m.shape); s = np.zeros_like(e)
        for d in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)): q = np.roll(m, d, (0, 1)); w += q; s += np.roll(e, d, (0, 1)) * q[..., None]
        f = ~m & (w > 0); e[f] = s[f] / w[f][..., None]; m = m | f
    e[~m] = e[m].mean(0) if m.any() else 0; return e
def compose():
    from PIL import Image
    from lib_mat import TEX, ROOT
    J = dict(lamps={}, rooms={}); marks = json.load(open(D + 'marks.json')); tiles = {}
    for mode in ('lit', 'dark'):
        for i, id in enumerate(IDS):
            src = (mode, id) if not (mode == 'lit' and id == 'cellar') else ('stove', 'kitchen'); f = f'{D}bake_{src[0]}_{src[1]}.npz'
            if not os.path.exists(f): print('no', f); continue
            z = np.load(f); e, m = (z['s'] / z['w']).astype('f8'), z['m']; e = clean(e, m, 2, .35 if mode == 'lit' else .6); avg = e[m].mean(0); e = grow(e, m); tiles[(mode, i)] = (e, avg); J['rooms'].setdefault(id, {})[mode] = [round(float(v), 4) for v in avg]
    for mode, size in (('lit', 1024), ('dark', 512)):
        A = np.zeros((size * 2, size * 4, 3)); mx = []
        for i in range(8):
            if (mode, i) not in tiles: mx.append(0); continue
            e = tiles[(mode, i)][0]; M = min(9., float(np.percentile(e, 99.85))); mx.append(round(M, 4)); q = np.sqrt(np.clip(e / M, 0, 1)); q = q.reshape(size, e.shape[0] // size, size, -1, 3).mean((1, 3)) if e.shape[0] > size else q; x, y = i % 4, i // 4; A[y * size:(y + 1) * size, x * size:(x + 1) * size] = q
        dit = (np.random.default_rng(1).random(A.shape) - .5) / 255; Image.fromarray((np.clip(A + dit, 0, 1)[::-1] * 255 + .5).astype('u1')).save(f'{TEX}/tower_lm_{mode}.webp', quality=92 if mode == 'lit' else 90, method=6); J['max_' + mode] = mx; print(mode, 'max', mx, os.path.getsize(f'{TEX}/tower_lm_{mode}.webp') // 1024, 'KB')
    for id, L in LAMPS.items(): J['lamps'][id] = [dict(at=a, color=c, cd=cd, flicker=f, halo=h) for a, c, cd, f, h in L]
    J['stove'] = [dict(at=a, color=c, cd=cd, flicker=f, halo=h) for a, c, cd, f, h in STOVE]; json.dump(J, open(ROOT + '/assets/models/tower_light.json', 'w')); print(json.dumps(J['rooms']))


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'cal': cal()
    elif a[0] == 'compose': compose()
    else: bake(a[0], a[1], int(a[2]), int(a[3]), *(int(v) for v in a[4:5]))
