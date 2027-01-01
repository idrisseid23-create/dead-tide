"""The covered dead and the fuel can: assets/models/sheets.glb (sheet_a, sheet_b, sheet_folded, sheet_tie, sheet_label) and assets/models/can.glb.
The sheets are a real cloth fall over a plain lying shape, then thinned out. Game axes: y up, head towards -z, origin on the boards under the middle of the back.
Each cloth fall takes about a minute, so it is run on its own and kept in /tmp/dt-sheets; the last call puts the files together:
   flock /tmp/dt-blender.lock /opt/dt-tools/bpy/bin/python tools/blender/sheets.py a ; ... sheets.py b ; ... sheets.py [preview]"""
import sys, os, math
import numpy as np, bpy, bmesh
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.dirname(__file__))
from lib_mat import ROOT, bl_material
PRE = 'preview' in sys.argv; KEEP = '/tmp/dt-sheets'
def g2b(x, y, z): return (x, -z, y)
def new(name, v, f, uv=None, mat=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata([g2b(*p) for p in v], [], f); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    if uv is not None:
        l = me.uv_layers.new(name='UVMap'); [setattr(l.data[i], 'uv', uv[me.loops[i].vertex_index]) for i in range(len(me.loops))]
    for p in me.polygons: p.use_smooth = smooth
    if mat: me.materials.append(mat)
    return ob
def blob(parts):
    """Lying person from simple rounded parts -> one collision mesh (voxel remesh)."""
    bm = bmesh.new()
    for (x, y, z), (rx, ry, rz) in parts: bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=1, matrix=Matrix.Translation(g2b(x, y, z)) @ Matrix.Diagonal((rx, rz, ry, 1)))
    me = bpy.data.meshes.new('blob'); bm.to_mesh(me); ob = bpy.data.objects.new('blob', me); bpy.context.collection.objects.link(ob); m = ob.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .016; s = ob.modifiers.new('s', 'SMOOTH'); s.iterations = 4; s.factor = .5; return ob
def limb(a, b, ra, rb, n=7): return [(tuple(a[i] + (b[i] - a[i]) * k / (n - 1) for i in range(3)), (ra + (rb - ra) * k / (n - 1),) * 3) for k in range(n)]
def person(kind):
    o = .03 if kind == 'b' else 0; p = [((.01 + o, .115, -.755), (.078, .105, .108)), ((.012 + o * 1.4, .222, -.74), (.014, .02, .026)), ((0, .11, -.6), (.06, .06, .09)), ((0, .125, -.4), (.185, .115, .2)), ((0, .11, -.16), (.155, .095, .2)), ((0, .11, .03), (.175, .1, .15))]
    for s in (1, -1): p += [((s * .2, .11, -.47), (.07, .07, .08))] + limb((s * .2, .09, .05 + .03 * s), (s * .1, .07, .45), .085, .062) + limb((s * .1, .07, .45), (s * .085, .05, .82), .062, .042) + [((s * .1, .05, .85), (.04, .045, .045)), ((s * (.125 + o), .15, .87), (.04, .115, .042))]
    if kind == 'a': p += limb((.22, .11, -.47), (.27, .07, -.18), .05, .04) + limb((.27, .07, -.18), (.25, .05, .08), .04, .035) + limb((-.22, .11, -.47), (-.27, .07, -.18), .05, .04) + limb((-.27, .07, -.18), (-.25, .05, .08), .04, .035)
    else: p += limb((.22, .11, -.47), (.27, .08, -.18), .05, .04) + limb((.27, .08, -.18), (.03, .225, -.14), .04, .033) + limb((-.22, .11, -.47), (-.27, .08, -.2), .05, .04) + limb((-.27, .08, -.2), (-.02, .245, -.2), .04, .033)
    return p
def shade(ob, blocks, dark=.5, wet=True):
    """Ambient shade and damp, into vertex colours."""
    me = ob.data; dg = bpy.context.evaluated_depsgraph_get(); trees = [BVHTree.FromObject(o, dg) for o in blocks]; r = np.random.default_rng(3); D = r.normal(size=(36, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; col = me.color_attributes.new('Col', 'BYTE_COLOR', 'POINT'); ph = r.random(6) * 6
    for v in me.vertices:
        n = v.normal if v.normal.z > -.2 else -v.normal; q = v.co + n * .006; hit = tot = 0
        for d in D:
            d = Vector(d); d = d if d.dot(n) > 0 else -d; w = d.dot(n); h = min([(t.ray_cast(q, d, .35)[3] or 9) for t in trees]); tot += w; hit += w * max(0, 1 - h / .35)
        a = 1 - dark * 1.5 * hit / tot; x, y = v.co.x, v.co.y; w = .5 + .5 * math.sin(x * 7 + ph[0] + math.sin(y * 5 + ph[1]) * 1.3) * math.sin(y * 4.1 + ph[2] + math.sin(x * 9 + ph[3])); damp = max(0, min(1, (w - .55) * 3.2 + (.06 - v.co.z) * 5)) if wet else 0; a = max(.12, a) * (1 - .42 * damp); col.data[v.index].color = (a, a * (1 - .02 * damp), a * (1 - .06 * damp), 1)
def drape(name, kind, seed):
    body = blob(person(kind)); bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, 0)); floor = bpy.context.object
    for o, th in ((body, .004), (floor, .003)): m = o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = th; o.collision.cloth_friction = 12 if o is body else 25; o.collision.damping = .6
    W, L, nx, nz = 1.32, 2.42, 58, 106; rnd = np.random.default_rng(seed); ph = rnd.random(8) * 6.28
    v, uv = [], []
    for j in range(nz + 1):
        for i in range(nx + 1): x, z = (i / nx - .5) * W, (j / nz - .5) * L; y = .30 + .012 * math.sin(x * 11 + ph[0] + z * 2) + .010 * math.sin(z * 9 + ph[1] + x * 3) + .006 * math.sin(x * 23 + z * 17 + ph[2]); a = .03 * math.sin(ph[3]); v.append((x + z * a, y, z + .1)); uv.append((x / .8 + .5, z / .8))
    f = [(j * (nx + 1) + i, (j + 1) * (nx + 1) + i, (j + 1) * (nx + 1) + i + 1, j * (nx + 1) + i + 1) for j in range(nz) for i in range(nx)]; ob = new(name, v, f, uv)
    c = ob.modifiers.new('cloth', 'CLOTH'); s = c.settings; s.quality = 5; s.mass = .35; s.tension_stiffness = s.compression_stiffness = 22; s.shear_stiffness = 6; s.bending_stiffness = .35; s.air_damping = 1.5; s.tension_damping = s.compression_damping = 8; s.bending_damping = .6; k = c.collision_settings; k.collision_quality = 2; k.distance_min = .004; k.use_self_collision = True; k.self_distance_min = .003; c.point_cache.frame_end = 46
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = 46
    for fr in range(1, 47): sc.frame_set(fr)
    bpy.context.view_layer.objects.active = ob; me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); ob.modifiers.clear(); ob.data = me
    d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = .21; d.use_collapse_triangulate = True; bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); ob.modifiers.clear(); ob.data = me; me.name = name
    os.makedirs(KEEP, exist_ok=True); np.savez(f'{KEEP}/{name}.npz', v=np.array([q.co[:] for q in me.vertices]), f=np.array([p.vertices[:] for p in me.polygons]), uv=np.array([l.uv[:] for l in me.uv_layers[0].data])); print(name, 'fell', len(me.polygons), 'tris', 'top', round(max(q.co.z for q in me.vertices), 3), flush=True)
def kept(name):
    d = np.load(f'{KEEP}/{name}.npz'); me = bpy.data.meshes.new(name); me.from_pydata(d['v'].tolist(), [], d['f'].tolist()); l = me.uv_layers.new(name='UVMap'); [setattr(l.data[i], 'uv', c) for i, c in enumerate(d['uv'].tolist())]; ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); bpy.ops.mesh.primitive_plane_add(size=6); floor = bpy.context.object
    for p in me.polygons: p.use_smooth = True
    for q in me.vertices: q.co.z = max(.004, q.co.z)
    shade(ob, [ob, floor]); bpy.data.objects.remove(floor); print(name, len(me.polygons), 'tris', 'top', round(max(q.co.z for q in me.vertices), 3), flush=True); return ob
def folded():
    """Folded in four and squared off, the way he was taught. That is the worst of it."""
    v, f, uv = [], [], []; r = np.random.default_rng(5)
    for l in range(5):
        w, d, h = .46 - l * .004, .34 - l * .003, .011; ox, oz, y0 = r.uniform(-.006, .006), r.uniform(-.006, .006), l * .0125 + .002; b = len(v); N = 14; prof = [(-1, 0), (-1.012, .5), (-1, 1)]
        ring = []
        for i in range(48):
            a = i / 48 * 2 * math.pi; cx = math.copysign(min(1, abs(math.cos(a)) * 1.55) ** .8, math.cos(a)); cz = math.copysign(min(1, abs(math.sin(a)) * 1.55) ** .8, math.sin(a)); ring.append((cx, cz))
        for lev, (s, y) in enumerate(((.985, 0), (1, .25), (1, .75), (.985, 1), (.6, 1.06), (0, 1.1))):
            for cx, cz in ring: wob = .004 * math.sin(cx * 5 + l) * math.cos(cz * 4 + l * 2); v.append((ox + cx * w / 2 * s, y0 + y * h + wob * (lev > 2), oz + cz * d / 2 * s)); uv.append(((ox + cx * w / 2 * s) / .8, (oz + cz * d / 2 * s) / .8 + y * .01))
        for lev in range(5):
            for i in range(48): q = (i + 1) % 48; f.append((b + lev * 48 + i, b + (lev + 1) * 48 + i, b + (lev + 1) * 48 + q, b + lev * 48 + q))
    ob = new('sheet_folded', v, f, uv); shade(ob, [ob], .5, False); return ob
def tie(ref):
    """Three turns of wire, lying on the cloth."""
    t = BVHTree.FromObject(ref, bpy.context.evaluated_depsgraph_get()); v, f = [], []; r = .0035
    for z0, tilt in ((-.34, .1), (.02, -.14), (.5, .08)):
        pts = []; top = -1
        for i in range(25): x = (i / 24 - .5) * .94; z = z0 + x * tilt; h = t.ray_cast(Vector(g2b(x, 1, z)), Vector((0, 0, -1))); pts.append([x, (h[0].z if h[0] else 0) + r, z])
        for _ in range(3): # wire is stiff: it bridges the hollows
            for i in range(1, 24): pts[i][1] = max(pts[i][1], (pts[i - 1][1] + pts[i + 1][1]) / 2)
        b = len(v)
        for x, y, z in pts:
            for k in range(5): a = k / 5 * 6.283; v.append((x, y + math.sin(a) * r, z + math.cos(a) * r))
        for i in range(24):
            for k in range(5): q = (k + 1) % 5; f.append((b + i * 5 + k, b + i * 5 + q, b + (i + 1) * 5 + q, b + (i + 1) * 5 + k))
    ob = new('sheet_tie', v, f); col = ob.data.color_attributes.new('Col', 'BYTE_COLOR', 'POINT'); [setattr(c, 'color', (.5, .45, .42, 1)) for c in col.data]; return ob
def label():
    w, h = .05, .088; v = [(-w / 2, .012, 0), (w / 2, .016, .004), (w / 2, .008, h), (-w / 2, .005, h - .004), (-.002, .02, -.11), (.002, .02, -.11), (.003, .014, .006), (-.003, .014, .006)]; ob = new('sheet_label', v, [(3, 2, 1, 0), (7, 6, 5, 4)], [(0, 0), (.06, 0), (.06, .1), (0, .1), (0, 0), (.01, 0), (.01, .1), (0, .1)], smooth=False); col = ob.data.color_attributes.new('Col', 'BYTE_COLOR', 'POINT'); [setattr(c, 'color', (.95, .88, .74, 1)) for c in col.data]; return ob
def can():
    """A pressed-steel twenty litre can: 0.345 wide, 0.165 deep, 0.47 high, three handles, a hinged cap. Origin at the bottom."""
    bm = bmesh.new(); H, W, T = .43, .345, .165; nx, ny = 22, 26
    def side(x, y): # the pressed cross and the rim groove
        u, w = x / (W / 2), (y - H / 2) / (H / 2); d = min(abs(u * .92 - w * .92), abs(u * .92 + w * .92)) / 1.3; k = max(0, 1 - max(abs(u), abs(w)) * 1.18); return .009 * math.exp(-(d / .09) ** 2) * min(1, k * 5) - .006 * max(0, min(1, k * 7))
    rc = .05; grid = {}
    for s in (1, -1):
        for i in range(nx + 1):
            for j in range(ny + 1):
                x, y = (i / nx - .5) * W, j / ny * H; dx, dy = max(0, abs(x) - (W / 2 - rc)), max(0, abs(y - H / 2) - (H / 2 - rc)); q = math.hypot(dx, dy)
                if q > rc: k = rc / q; x = math.copysign(W / 2 - rc + dx * k, x); y = H / 2 + math.copysign(H / 2 - rc + dy * k, y - H / 2)
                e = min(1, max(0, (rc - q) / .016)) if dx or dy else min(1, min(W / 2 - abs(x), H / 2 - abs(y - H / 2)) / .016); z = s * (T / 2 - .014 * (1 - math.sqrt(max(0, 1 - (1 - e) ** 2))) + side(x, y)); grid[s, i, j] = bm.verts.new(g2b(x, y, z))
        for i in range(nx):
            for j in range(ny): a = [grid[s, i, j], grid[s, i + 1, j], grid[s, i + 1, j + 1], grid[s, i, j + 1]]; bm.faces.new(a if s > 0 else a[::-1])
    edge = [(i, 0) for i in range(nx)] + [(nx, j) for j in range(ny)] + [(i, ny) for i in range(nx, 0, -1)] + [(0, j) for j in range(ny, 0, -1)]
    for a, b in zip(edge, edge[1:] + edge[:1]): bm.faces.new([grid[-1, *a], grid[-1, *b], grid[1, *b], grid[1, *a]])
    def bar(a, b, r, n=8):
        a, b = Vector(g2b(*a)), Vector(g2b(*b)); d = b - a; bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=d.length, matrix=Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4())
    for z in (-.045, 0, .045): bar((-.115, H + .036, z), (.06, H + .036, z), .0085); bar((-.115, H + .036, z), (-.125, H - .005, z), .0085); bar((.06, H + .036, z), (.07, H - .005, z), .0085)
    bar((.118, H - .03, 0), (.135, H + .03, 0), .03, 14); bar((.134, H + .028, 0), (.137, H + .042, 0), .036, 14); bar((.1, H + .03, -.03), (.1, H + .03, .03), .006); bar((.137, H + .04, -.0), (.165, H + .0, 0), .005)
    me = bpy.data.meshes.new('can'); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0004); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); ob = bpy.data.objects.new('can', me); bpy.context.collection.objects.link(ob); uv = me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        p.use_smooth = True; n = p.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        for li in p.loop_indices: c = me.vertices[me.loops[li].vertex_index].co; uv.data[li].uv = [(c.y, c.z), (c.x, c.z), (c.x, c.y)][ax] if ax != 2 else (c.x, c.y)
    me.set_sharp_from_angle(angle=math.radians(38)); shade(ob, [ob], .6, False); r = np.random.default_rng(9); ca = me.color_attributes['Col']
    for v in me.vertices: a = ca.data[v.index].color[0]; x, y, z = v.co; w = math.sin(x * 31 + math.sin(z * 23) * 1.5) * math.sin(z * 19 + y * 40); rust = max(0, min(1, (w - .45) * 2.5 + max(0, .07 - z) * 9)); g = (.17, .215, .165); u = (.20, .105, .06); ca.data[v.index].color = (*[a * (g[i] * (1 - rust) + u[i] * rust) * 1.5 for i in range(3)], 1)
    return ob
def export(name, obs):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; out = os.path.join(ROOT, 'assets/models', name + '.glb'); bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_all_vertex_colors=True, export_vertex_color='ACTIVE', export_materials='NONE', export_animations=False); print(name, sum(len(p.vertices) - 2 for o in obs for p in o.data.polygons), 'tris', os.path.getsize(out) // 1024, 'KB', flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
if sys.argv[1:] in (['a'], ['b']): drape('sheet_' + sys.argv[1], sys.argv[1], ord(sys.argv[1]) - 96); sys.exit()
a = kept('sheet_a'); b = kept('sheet_b'); fo = folded(); ti = tie(a); la = label(); ca = can(); export('sheets', [a, b, fo, ti, la]); export('can', [ca])
if PRE:
    for o, x in ((a, 0), (b, 1.1), (fo, 2), (ti, 0), (la, 2), (ca, 2)): o.location.x = x
    fo.location.y = .5; la.location = (1.1, -.9, .1); ca.location.y = -.35; sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.render.resolution_x, sc.render.resolution_y = 1000, 560; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = .25; m = bpy.data.materials.new('p'); m.use_nodes = True; t = m.node_tree; vc = t.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; t.links.new(vc.outputs[0], t.nodes['Principled BSDF'].inputs['Base Color']); [o.data.materials.append(m) for o in (a, b, fo, ti, la, ca)]; bpy.ops.mesh.primitive_plane_add(size=9)
    s = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'AREA')); s.data.energy = 90; s.data.size = .6; s.location = (-1.4, 1.6, 1.3); s.rotation_euler = (Vector((.7, 0, 0)) - s.location).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(s); cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 38; cam.location = (.9, -2.7, 1.5); cam.rotation_euler = (Vector((.95, -.1, .05)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = os.path.join(ROOT, 'out/sheets.png'); bpy.ops.render.render(write_still=True)
