"""Draws the things in Pell's fish crate, one small picture each, for js/ui/ui-shop.js. Out: PNGs, one per item, packed by tools/ui_art.py.
Run: flock /tmp/dt-blender.lock /opt/dt-tools/bpy/bin/python tools/blender/shop_items.py <out dir> [id ...]"""
import bpy, sys, os, math, random
from mathutils import Vector, Euler
OUT = sys.argv[1]; ONLY = sys.argv[2:]; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); os.makedirs(OUT, exist_ok=True); random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 56; S.cycles.use_denoising = False; S.render.film_transparent = True; S.render.resolution_x = S.render.resolution_y = 208; S.view_settings.view_transform = 'Standard'; S.render.image_settings.color_mode = 'RGBA'
def hexc(h): c = [int(h[i:i+2], 16) / 255 for i in (1, 3, 5)]; return [x / 12.92 if x < .04 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]
MATS = {}
def mat(name, col, rough=.7, metal=0, noise=.35, scale=9, bump=.15, glass=0, emit=0):
    if name in MATS: return MATS[name]
    m = MATS[name] = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if glass: b.inputs['Transmission Weight'].default_value = glass
    t = N.new('ShaderNodeTexCoord'); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 9; r = N.new('ShaderNodeMix'); r.data_type = 'RGBA'; c = hexc(col); r.inputs[6].default_value = c; r.inputs[7].default_value = [x * (1 - noise * 1.5) if x * (1 - noise * 1.5) > 0 else 0 for x in c[:3]] + [1]
    L.new(t.outputs['Object'], n.inputs['Vector']); L.new(n.outputs['Fac'], r.inputs[0]); L.new(r.outputs[2], b.inputs['Base Color'])
    if bump: u = N.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .01; L.new(n.outputs['Fac'], u.inputs['Height']); L.new(u.outputs['Normal'], b.inputs['Normal'])
    return m
IRON = lambda: mat('iron', '#4a4a48', .55, .8, .5); BRASS = lambda: mat('brass', '#8d6f3e', .35, .95, .45); WOOD = lambda: mat('wood', '#8a6a48', .75, 0, .5, 14); DARK = lambda: mat('dark', '#1b1c1d', .5, .2, .3); TIN = lambda: mat('tin', '#9a9c98', .35, .9, .35); WHITE = lambda: mat('white', '#c9c6ba', .7, 0, .2); RED = lambda: mat('red', '#7d2b22', .6, .1, .45); WOOL = lambda: mat('wool', '#39464c', .95, 0, .4, 40, .5); LEATHER = lambda: mat('leather', '#3a2a20', .55, 0, .5, 12, .35); ROPE = lambda: mat('rope', '#8d8068', .9, 0, .5, 30, .6); GLASS = lambda: mat('glass', '#dfe8e4', .04, 0, 0, 1, 0, 1); PAPER = lambda: mat('paper', '#b9b29a', .9, 0, .25, 4, .1)
def put(o, m, smooth=True, bevel=0):
    o.data.materials.clear(); o.data.materials.append(m)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3
    if smooth and hasattr(o.data, 'polygons'):
        for p in o.data.polygons: p.use_smooth = True
    return o
def box(s, at=(0, 0, 0), m=None, rot=(0, 0, 0), bev=.008): bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=rot); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return put(o, m or WOOD(), False, bev)
def cyl(r, h, at=(0, 0, 0), m=None, rot=(0, 0, 0), r2=None, seg=40, bev=.004): bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r if r2 is None else r2, depth=h, location=at, rotation=rot); o = put(bpy.context.object, m or TIN(), False, bev); [setattr(p, 'use_smooth', len(p.vertices) == 4) for p in o.data.polygons]; return o
def ball(r, at=(0, 0, 0), m=None, s=(1, 1, 1)): bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=at, segments=40, ring_count=24); o = bpy.context.object; o.scale = s; return put(o, m or GLASS())
def ring(R, r, at=(0, 0, 0), m=None, rot=(0, 0, 0)): bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=at, rotation=rot, major_segments=64, minor_segments=14); return put(bpy.context.object, m or BRASS())
def pipe(pts, r, m=None, closed=False):
    c = bpy.data.curves.new('p', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 4; s = c.splines.new('NURBS'); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    s.use_endpoint_u = True; s.use_cyclic_u = closed; s.order_u = 4; o = bpy.data.objects.new('p', c); S.collection.objects.link(o); o.data.materials.append(m or ROPE()); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH'); return bpy.context.object
def coil(R, r, n, m, z=0, rise=0, jit=.0): return pipe([((R + random.uniform(-jit, jit)) * math.cos(i * .3), (R + random.uniform(-jit, jit)) * math.sin(i * .3), z + r + rise * i * .3 / 6.283 + random.uniform(0, jit)) for i in range(int(n * 21))], r, m)
HELD = {}
def held(name, size=1.0, rot=(0, 0, 0), lay=True):
    if not HELD:
        bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, 'assets/models/held.glb'))
        for o in list(S.objects): o.hide_render = True; HELD[o.name] = o
    src = HELD[name]; src.hide_render = False; srcs = [src] + list(src.children_recursive)
    for o in srcs: o.hide_render = False
    bpy.context.view_layer.update(); src.rotation_mode = 'XYZ'; src.rotation_euler = rot; src.location = (0, 0, 0); bpy.context.view_layer.update(); P = [o.matrix_world @ Vector(c) for o in srcs if o.type == 'MESH' for c in o.bound_box]; lo = Vector([min(p[i] for p in P) for i in range(3)]); hi = Vector([max(p[i] for p in P) for i in range(3)]); k = size / max(hi - lo); src.scale = src.scale * k; bpy.context.view_layer.update()
    P = [o.matrix_world @ Vector(c) for o in srcs if o.type == 'MESH' for c in o.bound_box]; lo = Vector([min(p[i] for p in P) for i in range(3)]); hi = Vector([max(p[i] for p in P) for i in range(3)]); src.location += Vector((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z)); return src
def cloth(w, h, m, folds=5, amp=.03, at=(0, 0, 0)):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=70, y_subdivisions=70, size=1, location=at); o = bpy.context.object; o.scale = (w, h, 1); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    for v in o.data.vertices: v.co.z = .02 + amp * (math.sin(v.co.x * folds * 6 + math.sin(v.co.y * 7) * 1.3) * .5 + math.sin(v.co.y * folds * 4 + v.co.x * 5) * .5 + .8)
    s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .02; return put(o, m)
X90, Y90 = math.pi / 2, math.pi / 2
def can25(m, label=None):
    box((.42, .2, .56), (0, 0, .28), m, bev=.04); box((.3, .05, .03), (0, 0, .61), m, bev=.012); [box((.03, .05, .06), (x, 0, .58), m) for x in (-.13, .13)]; cyl(.045, .07, (.15, 0, .59), IRON())
    for y in (-.101,): box((.24, .01, .02), (0, y, .4), m); box((.24, .01, .02), (0, y, .16), m)
    if label: box((.26, .006, .2), (0, -.103, .28), PAPER(), bev=0)
def bulb(at=(0, 0, 0), k=1, m=None):
    x, y, z = at; ball(.13 * k, (x, y, z + .13 * k), GLASS(), (1, 1, 1.05)); cyl(.055 * k, .12 * k, (x, y, z + .3 * k), m or BRASS(), r2=.05 * k); cyl(.03 * k, .03 * k, (x, y, z + .375 * k), IRON()); pipe([(x - .04 * k, y, z + .24 * k), (x - .03 * k, y, z + .12 * k), (x, y, z + .15 * k), (x + .03 * k, y, z + .12 * k), (x + .04 * k, y, z + .24 * k)], .005 * k, IRON())
def I_care(): box((.34, .16, .07), (0, .05, .035), mat('stone', '#6d716e', .85), bev=.015); held('rag', .42).location += Vector((.16, -.14, 0)); cyl(.055, .16, (-.24, -.1, .08), TIN()); cyl(.03, .05, (-.24, -.1, .185), IRON())
def I_barbed():
    for i in range(4): coil(.3 - i * .012, .011, 2, IRON(), z=.02 + i * .045, jit=.03)
    for i in range(46): a = random.random() * 6.28; R = .3 + random.uniform(-.04, .04); z = random.uniform(.02, .2); c = Vector((R * math.cos(a), R * math.sin(a), z)); [pipe([c - d * .045, c - d * .01, c + d * .01, c + d * .045], .005, IRON()) for d in [Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-1, 1))).normalized()]]
def I_oil(): cyl(.34, .09, (0, 0, .045), IRON(), r2=.37); cyl(.33, .01, (0, 0, .088), mat('oilm', '#0c0a07', .05, .2, .1, 3, 0)); ring(.37, .014, (0, 0, .09), IRON()); box((.16, .05, .02), (.43, 0, .08), IRON())
def I_boards():
    for i in range(3): box((.92, .17, .04), (random.uniform(-.03, .03), -.02 + i * .02, .02 + i * .045), WOOD(), (0, 0, (-.12, .1, .02)[i]), .006)
    for i in range(5): cyl(.006, .12, (.1 + i * .05, -.27 + (i % 2) * .04, .008), IRON(), (0, X90, .3 + i * .5)); 
def I_door(): box((.5, .8, .05), (0, 0, .025), mat('doorp', '#3c4a44', .6, .2, .5)); [box((.52, .07, .02), (0, y, .06), IRON()) for y in (-.28, 0, .28)]; [cyl(.02, .02, (x, y, .075), IRON()) for x in (-.2, 0, .2) for y in (-.28, 0, .28)]; ring(.05, .012, (.17, .12, .07), BRASS())
def I_rattle():
    pts = [(-.48 + i * .12, .12 * math.sin(i * 1.1), .01) for i in range(9)]; pipe(pts, .008, ROPE())
    for i, (x, y, a) in enumerate([(-.3, -.04, .4), (-.02, .1, 1.9), (.26, -.06, 2.7)]): cyl(.085, .2, (x, y, .087), TIN(), (X90, 0, a)); ring(.086, .006, (x + .1 * math.sin(a), y - .1 * math.cos(a), .087), TIN(), (X90, 0, a))
def I_salt(): cloth_bag(WHITE()); [ball(.012 + random.random() * .01, (.2 + random.gauss(0, .07), -.24 + random.gauss(0, .05), .01), WHITE(), (1, 1, .6)) for _ in range(90)]
def cloth_bag(m):
    o = ball(.24, (0, .05, .2), m, (1, .85, .95)); b = o.modifiers.new('d', 'DISPLACE'); t = bpy.data.textures.new('c', 'CLOUDS'); t.noise_scale = .2; b.texture = t; b.strength = .06; cyl(.07, .12, (0, .05, .45), m, r2=.13); ring(.075, .012, (0, .05, .41), ROPE())
def I_bulb(): bulb((0, 0, .0)); MATS
def I_toughBulbs(): box((.5, .34, .2), (0, .02, .1), PAPER(), bev=.01); [bulb((-.14 + i * .14, 0, .12), .62, IRON()) for i in range(3)]
def I_wax(): cyl(.2, .09, (-.06, .05, .045), TIN()); cyl(.185, .02, (-.06, .05, .09), mat('waxm', '#a59a78', .35, 0, .15)); cyl(.205, .03, (.24, -.14, .11), TIN(), (1.1, 0, .6))
def gear(R, h, at, teeth=16):
    cyl(R, h, at, BRASS()); [box((R * .2, R * .17, h), (at[0] + math.cos(i * 6.283 / teeth) * R * 1.06, at[1] + math.sin(i * 6.283 / teeth) * R * 1.06, at[2]), BRASS(), (0, 0, i * 6.283 / teeth), .004) for i in range(teeth)]; cyl(R * .28, h * 1.5, at, IRON())
def I_gearing(): gear(.25, .06, (-.1, .04, .03)); gear(.14, .06, (.3, -.1, .03), 10)
def I_wideLens(): ball(.3, (0, 0, .1), GLASS(), (1, 1, .32)); ring(.3, .025, (0, 0, .1), BRASS()); [ring(.06 + i * .06, .006, (0, 0, .19 - i * .02), GLASS()) for i in range(4)]; [cyl(.02, .1, (.3 * math.cos(a), .3 * math.sin(a), .05), BRASS()) for a in (0, 2.1, 4.2)]
def I_bigTank(): cyl(.22, .78, (0, 0, .24), mat('tank', '#4d5a50', .5, .5, .5), (0, X90, 0)); [ring(.222, .01, (x, 0, .24), IRON(), (0, X90, 0)) for x in (-.26, .26)]; cyl(.05, .07, (.05, 0, .47), BRASS()); [box((.05, .36, .05), (x, 0, .025), IRON()) for x in (-.25, .25)]
def I_can(): can25(mat('cang', '#4b5a4c', .5, .4, .5))
def I_rope(): [coil(.27 - i * .004, .028, 1.05, ROPE(), z=.0 + i * .05, jit=.006) for i in range(4)]; box((.09, .03, .12), (.33, -.08, .1), IRON()); ring(.05, .014, (.36, -.14, .03), IRON())
def I_mirrors(): cyl(.27, .03, (0, 0, .05), BRASS(), (.12, 0, 0)); cyl(.245, .012, (0, -.002, .068), mat('mir', '#aebbb6', .06, 1, 0, 1, 0), (.12, 0, 0)); pipe([(-.28, 0, .06), (-.34, .06, .02), (0, .34, .02), (.34, .06, .02), (.28, 0, .06)], .016, IRON())
def I_bigBattery(): [cyl(.105, .42, (-.13 + i * .26, 0, .105), (mat('bat1', '#5b2a22', .6), mat('bat1', '#5b2a22'))[i], (X90, 0, .12 - i * .3)) for i in range(2)]; [cyl(.03, .03, (-.13 + i * .26 + .22 * math.sin(.12 - i * .3), -.22 * math.cos(.12 - i * .3), .105), BRASS(), (X90, 0, .12 - i * .3)) for i in range(2)]; [cyl(.107, .1, (-.13 + i * .26 + .15 * math.sin(.12 - i * .3), -.15 * math.cos(.12 - i * .3), .105), WHITE(), (X90, 0, .12 - i * .3)) for i in range(2)]
def I_aid(): box((.5, .36, .16), (0, 0, .08), WHITE(), bev=.03); box((.16, .05, .006), (0, 0, .163), RED(), bev=0); box((.05, .16, .006), (0, 0, .164), RED(), bev=0); box((.08, .02, .05), (0, -.185, .1), IRON())
def I_binoculars():
    for x in (-.11, .11): cyl(.085, .2, (x, -.12, .09), DARK(), (X90, 0, 0), r2=.07); cyl(.06, .22, (x, .07, .09), BRASS(), (X90, 0, 0)); cyl(.05, .05, (x, .2, .09), DARK(), (X90, 0, 0)); cyl(.078, .01, (x, -.222, .09), GLASS(), (X90, 0, 0)); ring(.085, .008, (x, -.22, .09), BRASS(), (X90, 0, 0))
    cyl(.022, .2, (0, .04, .1), BRASS(), (X90, 0, 0)); box((.16, .06, .03), (0, .1, .1), BRASS())
def I_jumper():
    for i in range(3): o = box((.62 - i * .01, .44, .075), (0, 0, .04 + i * .07), WOOL(), bev=.034)
    ring(.11, .03, (0, .09, .215), WOOL(), (.1, 0, 0)); [box((.14, .36, .05), (x, -.02, .2), WOOL(), (0, 0, a), .024) for x, a in ((-.2, .12), (.2, -.12))]
def I_boots():
    for x, a in ((-.15, .2), (.15, -.12)):
        cyl(.085, .34, (x, .1, .2), LEATHER(), r2=.1); ball(.1, (x - .1 * math.sin(a) * .4, -.06, .07), LEATHER(), (.9, 1.9, .72)); box((.17, .42, .03), (x, -.03, .012), DARK(), (0, 0, a * .3), .012); ring(.1, .012, (x, .1, .37), LEATHER()); [cyl(.012, .012, (x + (i % 2 - .5) * .1, -.19 + i * .045, .0), IRON()) for i in range(7)]
def I_oars():
    for y, a in ((-.07, .42), (.07, .34)): d = Vector((math.cos(a), math.sin(a), 0)); cyl(.02, .78, (-.06 * d.x, -.06 * d.y + y, .03), WOOD(), (0, X90, a)); box((.3, .1, .018), (.42 * d.x, .42 * d.y + y, .03), WOOD(), (0, 0, a), .008); cyl(.027, .12, (-.38 * d.x, -.38 * d.y + y, .03), LEATHER(), (0, X90, a))
def I_lantern(): cyl(.15, .05, (0, 0, .025), IRON()); cyl(.11, .24, (0, 0, .17), GLASS(), r2=.1); cyl(.14, .03, (0, 0, .3), IRON()); cyl(.12, .1, (0, 0, .36), IRON(), r2=.04); [cyl(.007, .27, (.125 * math.cos(a), .125 * math.sin(a), .17), IRON()) for a in (.4, 1.97, 3.54, 5.1)]; ring(.1, .008, (0, 0, .45), IRON(), (X90, 0, .5)); cyl(.03, .08, (0, 0, .08), BRASS())
def I_hull(): box((.5, .36, .025), (0, 0, .02), mat('copper', '#5f6f62', .5, .7, .6), (0, 0, .15), .006); [cyl(.013, .012, (.22 * math.cos(i * .5) * 1.0, .15 * math.sin(i * .5), .035), BRASS()) for i in range(12)]; cyl(.08, .14, (.27, -.2, .07), TIN()); cyl(.07, .006, (.27, -.2, .142), mat('pitch', '#0e0c0a', .1))
def I_pilchards(): box((.44, .28, .09), (0, 0, .045), TIN(), bev=.04); box((.36, .2, .004), (0, 0, .092), mat('lab', '#31525a', .6, 0, .3), bev=.03); ball(.1, (-.02, 0, .088), TIN(), (1.25, .38, .1)); box((.05, .05, .003), (.1, 0, .096), TIN(), (0, 0, .78), .0); ring(.03, .006, (.19, -.1, .1), TIN())
def I_collar(): ring(.2, .018, (0, 0, .02), mat('coll', '#4c2723', .6)); ball(.055, (0, -.22, .05), BRASS()); box((.005, .06, .012), (0, -.255, .025), DARK()); box((.05, .05, .02), (.14, .15, .03), IRON(), (0, 0, .8))
def I_blanket(): [box((.64, .46, .07), (0, 0, .035 + i * .07), mat('blk%d' % (i % 2), ('#6a6e68', '#565a55')[i % 2], .95, 0, .35, 40, .5), bev=.03) for i in range(3)]; [box((.05, .47, .214), (x, 0, .106), mat('blks', '#7d3a30', .95), bev=.03) for x in (-.2, .2)]
def key(m, k=1): ring(.085 * k, .018 * k, (-.27 * k, 0, .02), m); cyl(.018 * k, .46 * k, (.05 * k, 0, .02), m, (0, X90, 0)); [box((.035 * k, .09 * k, .025 * k), (x * k, -.06 * k, .02), m, bev=.003) for x in (.19, .25)]; ring(.026 * k, .01 * k, (-.15 * k, 0, .02), m, (0, X90, 0))
def I_frontKey(): key(IRON(), 1.15); pipe([(-.38, 0, .02), (-.5, .09, .01), (-.46, .2, .01), (-.34, .1, .02)], .006, ROPE()); box((.17, .1, .004), (-.4, .24, .01), PAPER(), (0, 0, .4), 0)
def I_tuesday(): cyl(.2, .44, (0, 0, .22), mat('jarf', '#6e5a3c', .05, 0, .15, 3, 0, .75)); cyl(.205, .012, (0, 0, .01), GLASS()); cyl(.15, .05, (0, 0, .46), GLASS()); cyl(.165, .06, (0, 0, .51), IRON()); box((.24, .012, .17), (0, -.198, .22), PAPER(), bev=0)
def I_glassEye():
    box((.34, .34, .05), (0, 0, .025), mat('velv', '#2c1d22', .98, 0, .3, 30, .3), bev=.03); ball(.13, (0, 0, .13), mat('eyew', '#d4d2c6', .08, 0, .06)); d = Vector((-.2, -.62, .76)).normalized(); c = Vector((0, 0, .13)); q = d.to_track_quat('Z', 'Y').to_euler(); cyl(.062, .01, c + d * .121, mat('iris', '#4c6a72', .15, 0, .6, 30), q); cyl(.028, .012, c + d * .125, mat('pup', '#040506', .05, 0, 0), q)
def I_photo(): box((.44, .36, .008), (0, 0, .01), WHITE(), (0, 0, -.12), 0); box((.37, .28, .006), (0, .008, .014), mat('ph', '#3b3a33', .25, 0, 1, 5, 0), (0, 0, -.12), 0); box((.1, .12, .004), (-.07, .03, .018), mat('ph2', '#8c8976', .3, 0, .9, 8, 0), (0, 0, -.12), 0)
def I_ring(): ring(.15, .024, (0, 0, .03), BRASS(), (.16, .1, 0)); pipe([(-.15, 0, .04), (-.3, .14, .01), (-.1, .32, .01), (.2, .26, .01), (.36, .32, .01)], .006, ROPE())
def I_smallCoat():
    Y = mat('yel', '#c79a1c', .38, 0, .25, 6); cloth(.5, .58, Y, 2, .025); [box((.15, .4, .05), (x, .0, .045), Y, (0, 0, a), .024) for x, a in ((-.3, -.3), (.3, .3))]; ring(.1, .035, (0, .27, .06), Y, (.3, 0, 0)); [cyl(.016, .012, (.03, .14 - i * .12, .09), DARK()) for i in range(4)]
def I_ammo_flare(): [(cyl(.045, .2, (-.2 + i * .2, 0, .045), mat('shl', '#8f3c26', .5), (X90, 0, -.2 + i * .25)), cyl(.047, .05, (-.2 + i * .2 - .12 * math.sin(-.2 + i * .25) * -1, .12, .047), BRASS(), (X90, 0, -.2 + i * .25))) for i in range(3)]
def I_ammo_bolt(): [(cyl(.012, .84, (0, -.1 + i * .1, .02), IRON(), (0, X90, .3 + i * .05)), cyl(.03, .12, (.45 * math.cos(.3 + i * .05), -.1 + i * .1 + .45 * math.sin(.3 + i * .05), .02), BRASS(), (0, X90, .3 + i * .05), r2=.001)) for i in range(3)]
def I_ammo_shell(): [(cyl(.05, .17, (x, y, .05), mat('sh', '#6b2a24', .55), (X90, 0, a)), cyl(.053, .05, (x + .1 * math.sin(a), y - .1 * math.cos(a), .05), BRASS(), (X90, 0, a))) for x, y, a in ((-.16, 0, .3), (.06, .05, 1.2), (.2, -.14, -.5))]
def I_club(): held('club', .95, (X90, 0, -.85))
def I_bat(): held('bat', .98, (X90, 0, -.85))
def I_axe(): held('axe', .95, (X90, 0, -.85))
def I_gloves(): held('gloveL', .5, (0, 0, .4)).location += Vector((-.22, .04, 0)); held('gloveR', .5, (0, 0, -.5)).location += Vector((.22, -.04, 0))
def I_flare(): held('flare', .72, (X90, 0, -1.0))
def I_harpoon(): held('harpoon', .98, (X90, 0, -.85))
def I_shotgun(): held('shotgun', .98, (X90, 0, -.85))
ITEMS = {k[2:].replace('ammo_', 'ammo.'): v for k, v in list(globals().items()) if k.startswith('I_')}
# dawn: a big cold sky to the left, a little warmth from behind
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.50, .58, .62, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.05
def sun(rot, e, c, a=.5): l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = c; l.angle = a; o = bpy.data.objects.new('s', l); o.rotation_euler = rot; S.collection.objects.link(o)
sun((.75, -.55, 0), 4.6, (.9, .96, 1), .3); sun((-1.1, .5, 0), 1.6, (1, .82, .62), .6)
bpy.ops.mesh.primitive_plane_add(size=6); floor = bpy.context.object; floor.is_shadow_catcher = True
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); S.collection.objects.link(cam); S.camera = cam; cd.type = 'ORTHO'; keep = set(S.objects)
def held_reset():
    for o in HELD.values(): o.hide_render = True
for name, f in ITEMS.items():
    if ONLY and name not in ONLY: continue
    for o in list(S.objects):
        if o not in keep and o.name not in HELD: bpy.data.objects.remove(o)
    held_reset(); f(); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); P = []
    for o in S.objects:
        if o in keep or o.hide_render or o.type not in ('MESH', 'CURVE'): continue
        P += [o.matrix_world @ Vector(c) for c in o.evaluated_get(dg).bound_box]
    d = Euler((.72, 0, 0)).to_matrix() @ Vector((0, 0, 1)); cam.rotation_euler = (.72, 0, 0); R = cam.rotation_euler.to_matrix().inverted(); Q = [R @ p for p in P]; x0, x1, y0, y1 = min(q.x for q in Q), max(q.x for q in Q), min(q.y for q in Q), max(q.y for q in Q); k = max(x1 - x0, y1 - y0) * 1.16; c = cam.rotation_euler.to_matrix() @ Vector(((x0 + x1) / 2, (y0 + y1) / 2 - .01, 0)); cam.location = c + d * 6; cd.ortho_scale = k; S.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True)
print('items', len(ITEMS))
