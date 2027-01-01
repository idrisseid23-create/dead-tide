"""The framed keepers in the watch room. Uses the finished people of the game (assets/models/*.glb, read only), reshapes each head a little,
dresses them in caps, and photographs them as old prints. flock /tmp/dt-blender.lock python tower_people.py FROM TO [test]
then (no Blender) python tower_people.py sheet"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')); OUT = '/tmp/dt-tower/port/'
# base, cap (0 none, 1 peaked, 2 wool, 3 sou'wester), year, grey hair 0..1, width, jaw, length, nose, turn
WHO = [('sailor3', 1, 1874, .5, 1.05, 1.1, 1, 1.1, 8), ('sailor1', 2, 1889, .1, .95, .92, 1.05, 1, -12), ('sailor4', 1, 1901, .8, 1.02, 1.0, .97, 1.15, 5), ('joss', 0, 1908, .0, 1.06, 1.12, .98, .95, -6), ('sailor2', 1, 1912, .3, .96, .95, 1.06, 1.1, 10),
       ('sailor4', 0, 1919, .2, 1.03, .9, 1.02, 1.05, -9), ('sailor1', 1, 1926, .6, 1.07, 1.12, .96, 1.2, 4), ('sailor3', 2, 1931, .0, .94, .9, 1.04, .95, -14), ('sailor2', 0, 1938, .9, 1.04, 1.08, .99, 1, 7), ('sailor3', 3, 1944, .2, .97, .94, 1.05, 1.1, -4),
       ('joss', 1, 1951, .4, .95, .93, 1.05, 1.15, 12), ('sailor4', 2, 1957, .7, 1.06, 1.1, .97, .95, -7), ('sailor1', 0, 1962, .3, 1.0, 1.0, 1.02, 1.1, 3), ('sailor3', 1, 1969, .9, 1.0, 1.02, 1.03, 1.05, -10), ('sailor2', 2, 1977, .1, 1.05, 1.1, .96, .9, 9),
       ('sailor2', 0, 1988, .5, .95, .9, 1.04, 1.0, -5), ('joss', 2, 1999, .8, 1.03, 1.0, 1.0, 1.1, 6), ('sailor4', 0, 2009, .4, .96, 1.02, 1.05, 1.1, -8), ('sailor1', 0, 2021, .15, 1.02, 1.0, 1.0, .98, 2), ('keeper', 0, 2022, .0, 1, 1, 1, 1, 0)]


def shoot(k, shut=False, back=False):
    import bpy, json
    from mathutils import Vector, Quaternion
    base, cap, year, grey, wid, jaw, lng, nose, turn = WHO[k]; bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 40; s.cycles.use_denoising = True; s.cycles.max_bounces = 4
    bpy.ops.import_scene.gltf(filepath=f'{ROOT}/assets/models/{base}.glb'); arm = next(o for o in s.objects if o.type == 'ARMATURE'); B = lambda n: arm.matrix_world @ arm.pose.bones[n].head
    eL, eR, hd, nk = B('eyeL'), B('eyeR'), B('head'), B('neck'); mid = (eL + eR) / 2; up = Vector((0, 0, 1)); fwd = (mid - hd); fwd.z = 0; fwd.normalize(); side = fwd.cross(up); S_ = (eL - eR).length / .064
    if shut:
        for n in ('lidL', 'lidR'):
            pb = arm.pose.bones.get(n)
            if pb: pb.rotation_mode = 'QUATERNION'; ax = (arm.matrix_world.to_3x3() @ pb.bone.matrix_local.to_3x3()).inverted() @ side; pb.rotation_quaternion = Quaternion(ax, np.radians(SHUT)) @ pb.rotation_quaternion
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); names = []
    for o in [o for o in s.objects if o.type == 'MESH']:
        if o.name[:3] in ('L1_', 'L2_', 'L3_'): bpy.data.objects.remove(o); continue
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); n = len(me.vertices); co = np.empty(n * 3, 'f'); me.vertices.foreach_get('co', co); M = np.array(o.evaluated_get(dg).matrix_world); P = co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
        q = P - np.array(mid); x, y, z = q @ np.array(side), q @ np.array(fwd), q[:, 2]; h = np.clip((z + .2 * S_) / (.06 * S_), 0, 1); low = np.clip((-z - .03 * S_) / (.05 * S_), 0, 1) * h; x2 = x * (1 + (wid - 1) * h + (jaw - 1) * low); z2 = z * (1 + (lng - 1) * h); ns = np.exp(-(x / (.016 * S_)) ** 2 - ((z + .035 * S_) / (.02 * S_)) ** 2) * (y > 0); y2 = y + ns * (nose - 1) * .05 * S_
        P = np.array(mid) + x2[:, None] * np.array(side) + y2[:, None] * np.array(fwd) + z2[:, None] * np.array(up); me.vertices.foreach_set('co', P.astype('f').ravel()); me.update(); ob = bpy.data.objects.new(o.name + '_f', me); s.collection.objects.link(ob)
        for i, m in enumerate(me.materials): me.materials[i] = mat(bpy, (m.name if m else 'cloth').split('.')[0], me, grey); names.append(m.name if m else '-')
        o.hide_render = True
    if cap: hat(bpy, cap, np.array(mid), np.array(side), np.array(fwd), S_)
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.055, .06, .062, 1)
    def area(p, t, size, e): l = bpy.data.lights.new('a', 'AREA'); l.size = size; l.energy = e; o = bpy.data.objects.new('a', l); o.location = p; o.rotation_euler = (Vector(t) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
    r = np.random.default_rng(k); sd = 1 if r.random() < .6 else -1; area(mid + fwd * .9 + side * .8 * sd + up * .55, mid, .5, 11); area(mid + fwd * .8 - side * 1.1 * sd + up * .1, mid, .9, 2.2); area(mid - fwd * .8 + up * .7 - side * .5 * sd, mid, .4, 5)
    bk = bpy.data.meshes.new('b'); c = mid - fwd * (.9 if not back else -.9); bk.from_pydata([list(c + side * a * 1.5 + up * b * 1.5) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [], [(0, 1, 2, 3)]); bo = bpy.data.objects.new('b', bk); m = bpy.data.materials.new('bg'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.16, .16, .155, 1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1; bk.materials.append(m); s.collection.objects.link(bo)
    a = np.radians(turn) + (np.pi if back else 0); d = fwd * np.cos(a) + side * np.sin(a); cam = bpy.data.cameras.new('c'); cam.lens = 85; cam.sensor_width = 36; co_ = bpy.data.objects.new('c', cam); tgt = mid - up * .055 * S_; co_.location = tgt + d * 1.12 * S_ + up * .02; co_.rotation_euler = (tgt - co_.location).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(co_); s.camera = co_
    s.render.resolution_x = s.render.resolution_y = 288; s.view_settings.view_transform = 'Standard'; s.view_settings.exposure = 1.1; s.render.filepath = f'{OUT}{k:02d}{"s" if shut else "b" if back else ""}.png'; bpy.ops.render.render(write_still=True)
    from bpy_extras.object_utils import world_to_camera_view as wv
    json.dump([[*wv(s, co_, e)][:2] for e in (eL, eR)], open(f'{OUT}{k:02d}.json', 'w')); print('SHOT', k, base, shut, sorted(set(names)))
SHUT = -34


def mat(bpy, n, me, grey):
    key = n + 'x'; m = bpy.data.materials.get(key)
    if m: return m
    m = bpy.data.materials.new(key); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; L = t.links; tex = dict(skin='skin_live_col', skin_live='skin_live_col', eye='eye_col', hair='hair_col', cloth='cloth_col', oilskin='oilskin_col').get(n); col = None
    if tex and os.path.exists(f'{ROOT}/assets/tex/{tex}.webp'):
        i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f'{ROOT}/assets/tex/{tex}.webp', check_existing=True); col = i.outputs[0]
        if n == 'hair': L.new(i.outputs[1], b.inputs['Alpha'])
    ca = me.color_attributes
    if len(ca):
        v = t.nodes.new('ShaderNodeVertexColor'); v.layer_name = ca[0].name; x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; L.new(v.outputs[0], x.inputs[6])
        if col: L.new(col, x.inputs[7])
        else: x.inputs[7].default_value = (1, 1, 1, 1)
        col = x.outputs[2]
    if n == 'hair' and col and grey > 0: g = t.nodes.new('ShaderNodeMix'); g.data_type = 'RGBA'; g.inputs[0].default_value = grey; g.inputs[7].default_value = (.35, .34, .32, 1); L.new(col, g.inputs[6]); col = g.outputs[2]
    if col: L.new(col, b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = dict(eye=.12, skin=.5, hair=.55).get(n, .8); return m


def hat(bpy, kind, c, side, fwd, S):
    import tower_geo as G
    k = S; o = []
    if kind == 1: o = [G.lathe([(.083, .0), (.085, .035), (.108, .058), (.112, .068), (.1, .08), (.05, .088), (0, .09)], 'x', 40), G.surf(np.array([[[np.sin(a) * (.082 + r), .006 - r * .75, np.cos(a) * (.1 + r * 1.05)] for r in (0, .02, .045)] for a in np.linspace(-1.0, 1.0, 15)]), 'x'), G.surf(np.array([[[np.sin(a) * (.082 + r), .003 - r * .75, np.cos(a) * (.1 + r * 1.05)] for r in (0, .02, .045)] for a in np.linspace(-1.0, 1.0, 15)])[::-1], 'x')]
    elif kind == 2: o = [G.lathe([(.088, -.012), (.094, -.006), (.095, .03), (.09, .034), (.09, .06), (.07, .09), (.035, .108), (0, .112)], 'x', 40)]
    else: o = [G.lathe([(.15, -.035), (.1, .0), (.092, .03), (.085, .06), (.05, .088), (0, .095)], 'x', 40), G.lathe([(.15, -.035), (.1, .0), (.092, .03)], 'x', 40, inward=True)]
    V = np.concatenate([p.P.reshape(-1, 3) for p in o]); V[:, 2] *= 1.14 if kind == 1 else 1.22; V[:, [0, 2]] *= {1: 1.17, 2: 1.05, 3: 1.14}[kind]; V[:, 0] *= .95; V[:, 1] *= 1.1; P = c + (V[:, :1] * side + V[:, 1:2] * np.array([0, 0, 1]) + (V[:, 2:] - .075) * fwd) * k + np.array([0, 0, 1]) * .026 * k; me = bpy.data.meshes.new('hat'); me.from_pydata(P.tolist(), [], np.arange(len(P)).reshape(-1, 3).tolist()); me.update(); m = bpy.data.materials.new('hat'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = ((.02, .022, .03, 1), (.05, .045, .04, 1), (.06, .06, .05, 1))[kind - 1]; b.inputs['Roughness'].default_value = (.7, .95, .4)[kind - 1]; me.materials.append(m); import bpy as bp; ob = bp.data.objects.new('hat', me); bp.context.scene.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'sheet': from tower_people2 import sheet; sheet(WHO)
    else:
        os.makedirs(OUT, exist_ok=True)
        for k in range(int(a[0]), int(a[1])):
            for v in (a[2].split(',') if len(a) > 2 else ['', 's']): shoot(k, v == 's', v == 'b')
