"""Builds assets/models/held.glb: everything the keeper carries. Run: flock /tmp/dt-blender.lock /opt/dt-tools/bpy/bin/python held.py <dir with held_*.png> <out.glb>
Axes in the game: +Y towards the business end, -Z the striking face (or the underside of a gun). The origin is where the main hand closes."""
import sys, os, math, numpy as np, bpy, bmesh
from mathutils import Vector
TEX, OUT = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
def img(n, data=False):
    i = bpy.data.images.load(f'{TEX}/held_{n}.png'); i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return i
M = bpy.data.materials.new('held'); M.use_nodes = True; nt = M.node_tree; bs = nt.nodes['Principled BSDF']
def tex(n, d): t = nt.nodes.new('ShaderNodeTexImage'); t.image = img(n, d); return t
nt.links.new(tex('col', False).outputs[0], bs.inputs['Base Color']); nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tex('nrm', True).outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], bs.inputs['Normal'])
sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(tex('orm', True).outputs[0], sp.inputs[0]); nt.links.new(sp.outputs[1], bs.inputs['Roughness']); nt.links.new(sp.outputs[2], bs.inputs['Metallic'])
def plain(name, col, rough, metal=0., alpha=1.):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Alpha'].default_value = alpha
    if alpha < 1: m.surface_render_method = 'BLENDED'
    return m
GLASS, LENS, MIRROR = plain('glass', (.75, .8, .8), .06, 0, .22), plain('lens', (.55, .6, .6), .12), plain('mirror', (.62, .66, .66), .05, 1.)
P = .035                                             # keeps clear of the neighbouring tiles
class Item:
    def __init__(s, name): s.name = name; s.v, s.f, s.uv, s.m, s.smooth = [], [], [], [], []; s.mats = [M]
    def uvs(s, t, u, v): x, y = t % 4, t // 4; return ((x + P + (1 - 2 * P) * u) / 4, 1 - (y + P + (1 - 2 * P) * v) / 4)
    def mat(s, m):
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def grid(s, pts, nu, nv, t, uvf, mat=M, smooth=True, flip=False, wrap=True):
        b = len(s.v); s.v += [tuple(p) for p in pts]; mi = s.mat(mat)
        for j in range(nv - 1):
            for i in range(nu - 1 if not wrap else nu):
                a, c = i, (i + 1) % nu if wrap else i + 1; q = [b + j * nu + a, b + j * nu + c, b + (j + 1) * nu + c, b + (j + 1) * nu + a]; uv = [uvf(i, j), uvf(i + 1, j), uvf(i + 1, j + 1), uvf(i, j + 1)]
                if flip: q.reverse(); uv.reverse()
                s.f.append(q); s.uv.append([s.uvs(t, *k) for k in uv]); s.m.append(mi); s.smooth.append(smooth)
    def lathe(s, prof, t, seg=24, at=(0, 0, 0), axis='y', span=(0, 1), ru=(0, 1), sq=1., mat=M, wob=0., smooth=True):
        """prof: [(radius, height)], bottom to top. sq squashes z."""
        L = [0]
        for a, c in zip(prof, prof[1:]): L.append(L[-1] + math.hypot(c[0] - a[0], c[1] - a[1]))
        pts = []
        for j, (r, y) in enumerate(prof):
            for i in range(seg):
                a = i / seg * 2 * math.pi; k = r * (1 + wob * math.sin(3 * a + y * 40)); p = (k * math.cos(a), y, k * math.sin(a) * sq)
                p = {'y': p, 'z': (p[0], -p[2], p[1]), 'x': (p[1], p[0], p[2])}[axis]; pts.append((p[0] + at[0], p[1] + at[1], p[2] + at[2]))
        s.grid(pts, seg, len(prof), t, lambda i, j: (ru[0] + (ru[1] - ru[0]) * (1 - abs(2 * i / seg - 1)), span[1] + (span[0] - span[1]) * L[j] / L[-1]), mat, smooth, flip=axis != 'x' and axis != 'z')
    def tube(s, path, r, t, seg=10, span=(0, 1), sq=1., mat=M, cap=True):
        p = [Vector(q) for q in path]; rs = r if isinstance(r, (list, tuple)) else [r] * len(p); L = [0]
        for a, c in zip(p, p[1:]): L.append(L[-1] + (c - a).length)
        n = None; pts = []
        for i, q in enumerate(p):
            d = (p[min(i + 1, len(p) - 1)] - p[max(i - 1, 0)]).normalized(); n = (Vector((1, 0, 0)) if abs(d.x) < .9 else Vector((0, 0, 1))) if n is None else n; n = (n - d * n.dot(d)).normalized(); b = d.cross(n)
            for k in range(seg): a = k / seg * 2 * math.pi; pts.append(q + n * math.cos(a) * rs[i] + b * math.sin(a) * rs[i] * sq)
        if cap: pts = [p[0]] * seg + pts + [p[-1]] * seg; L = [0] + L + [L[-1]]
        s.grid(pts, seg, len(pts) // seg, t, lambda i, j: (1 - abs(2 * i / seg - 1), span[0] + (span[1] - span[0]) * L[j] / L[-1]), mat, True)
    def prism(s, poly, w, t, bevel=.002, at=(0, 0, 0), taper=None, mat=M, uvbox=None, seg=2):
        """poly in (y, z), width along x, edges rounded. taper(y, z) scales the width."""
        bm = bmesh.new(); A = [bm.verts.new((-w / 2 * (taper(y, z) if taper else 1), y, z)) for y, z in poly]; B = [bm.verts.new((w / 2 * (taper(y, z) if taper else 1), y, z)) for y, z in poly]; n = len(poly)
        bm.faces.new(A); bm.faces.new(B[::-1]); [bm.faces.new((A[i], B[i], B[(i + 1) % n], A[(i + 1) % n])) for i in range(n)]
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if bevel: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .5], offset=bevel, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
        ys, zs = [q[0] for q in poly], [q[1] for q in poly]; y0, y1, z0, z1 = uvbox or (min(ys), max(ys), min(zs), max(zs)); sc = max(y1 - y0, z1 - z0) if not uvbox else None; b = len(s.v); bm.verts.index_update(); mi = s.mat(mat)
        s.v += [(v.co.x + at[0], v.co.y + at[1], v.co.z + at[2]) for v in bm.verts]
        for f in bm.faces:
            nx = abs(f.normal.x) > .5; s.f.append([b + v.index for v in f.verts]); s.uv.append([s.uvs(t, min(1, max(0, ((v.co.z if nx else v.co.x + .5 * (z1 - z0)) - (z0 if nx else 0)) / (sc or (z1 - z0)))), min(1, max(0, (v.co.y - y0) / (sc or (y1 - y0))))) for v in f.verts]); s.m.append(mi); s.smooth.append(True)
        bm.free()
    def box(s, c, h, t, bevel=.003, mat=M, seg=2): s.prism([(-h[1], -h[2]), (h[1], -h[2]), (h[1], h[2]), (-h[1], h[2])], h[0] * 2, t, bevel, c, mat=mat, seg=seg)
    def done(s):
        me = bpy.data.meshes.new(s.name); me.from_pydata([(x, -z, y) for x, y, z in s.v], [], s.f); ul = me.uv_layers.new(name='UVMap')
        for m in s.mats: me.materials.append(m)
        for p, uv, m, sm in zip(me.polygons, s.uv, s.m, s.smooth):
            p.material_index = m; p.use_smooth = sm
            for li, q in zip(p.loop_indices, uv): ul.data[li].uv = q
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6); bm.to_mesh(me); bm.free()
        o = bpy.data.objects.new(s.name, me); bpy.context.collection.objects.link(o); w = o.modifiers.new('n', 'WEIGHTED_NORMAL'); w.keep_sharp = True; me.set_sharp_from_angle(angle=.75); return o
def arc(cy, cz, r, a0, a1, n): return [(cy + r * math.cos(a), cz + r * math.sin(a)) for a in np.linspace(a0, a1, n)]

i = Item('club')                                    # a table leg: square block at the top, turned beads, string for the hand
i.lathe([(0, -.105), (.015, -.105), (.019, -.1), (.0195, -.088), (.0165, -.08), (.0165, .11), (.018, .118), (.0235, .13), (.0245, .14), (.0215, .15), (.0195, .158), (.0205, .2), (.0235, .27), (.0262, .33), (.0268, .36), (.0235, .385), (.0205, .395), (.0265, .405), (.0285, .415), (.0265, .425), (.021, .434), (.0235, .445), (.0275, .455), (.0275, .47)], 0, 28, wob=.012)
i.box((0, .525, 0), (.0275, .068, .0275), 0, .006, seg=3); i.lathe([(.0175, -.078), (.0195, -.074), (.0192, .0), (.0195, .1), (.0175, .106)], 8, 24); i.tube([(.018, .09, .004), (.027, .07, .01), (.03, .03, .016), (.027, -.01, .018), (.0295, -.05, .014)], .0017, 8, 6); i.box((.02, .575, .01), (.011, .0015, .0025), 3, .0005); i.done()
i = Item('bat'); R = [(0, -.118), (.018, -.118), (.0238, -.112), (.0238, -.104), (.017, -.096), (.0128, -.085), (.0122, -.02), (.0128, .1), (.0148, .2), (.0195, .32), (.0255, .42), (.0305, .52), (.0328, .6), (.0332, .68), (.0325, .715), (.029, .732), (.02, .741), (0, .743)]; i.lathe(R, 1, 30); i.lathe([(.0125, -.086), (.0142, -.083), (.0139, 0), (.0143, .09), (.0128, .094)], 15, 22); i.done()
i = Item('axe')
def hx(y): return -.014 * math.sin((y + .14) / .74 * 3.1) + .012 * max(0, -y - .02) * 6
i.tube([(0, y, hx(y)) for y in np.linspace(-.17, .6, 22)], [.0155 + .007 * max(0, -(y + .1)) * 14 - .0015 * math.sin((y + .1) * 4) for y in np.linspace(-.17, .6, 22)], 13, 16, sq=1.55)
hd = [(.50, .036), (.505, -.01), (.492, -.055), (.462, -.105), (.445, -.128)] + [(.445 + .145 * k, -.128 - .016 * math.sin(k * math.pi)) for k in np.linspace(.08, .92, 7)] + [(.590, -.128), (.582, -.105), (.572, -.055), (.568, -.01), (.572, .036)]
i.prism(hd, .034, 12, .0012, taper=lambda y, z: 1 if z > -.012 else max(.045, 1 - (abs(z) - .012) / .117 * .93), uvbox=(.43, .60, .05, -.145)); i.v[-1:] = i.v[-1:]; i.box((0, .603, hx(.6)), (.003, .004, .016), 3, .0008); i.done()
i = Item('flare')                                   # fat barrel, hammer, big trigger guard
i.lathe([(.0135, .155), (.0185, .155), (.0195, .152), (.0195, .03), (.0215, .026), (.0215, .006), (.018, .002), (0, .002)][::-1], 6, 26, at=(0, 0, .038)); i.lathe([(.0135, .156), (.0135, .07), (0, .07)][::-1], 11, 20, at=(0, 0, .038)); i.prism([(.034, .03), (.034, .006), (.012, -.012), (-.004, -.014), (-.012, .004), (-.03, .034), (-.018, .056), (.004, .058), (.02, .05)], .024, 6, .004)
i.prism([(.018, .006), (-.012, .010), (-.030, -.072), (-.024, -.082), (.006, -.082), (.012, -.074)], .029, 14, .007, seg=3); i.tube([(.0, .03, .008), (0, .058, .004), (0, .062, -.014), (0, .048, -.030), (0, .020, -.032), (0, .006, -.028)], .0028, 11, 8); i.tube([(0, .030, .012), (0, .034, -.006), (0, .030, -.018)], .0026, 3, 8); i.prism([(-.012, .046), (-.03, .062), (-.036, .060), (-.022, .038)], .008, 3, .0015); i.done()
i = Item('harpoon')                                 # brass tube, black grip and butt, one barbed bolt
i.lathe([(0, -.05), (.018, -.05), (.0185, -.046), (.0185, .47), (.0165, .472)], 5, 24, at=(0, 0, .035)); [i.lathe([(.018, y), (.0222, y + .003), (.0222, y + .017), (.018, y + .02)], 11, 24, at=(0, 0, .035)) for y in (-.03, .13, .30, .445)]; i.tube([(0, y, .035) for y in np.linspace(.40, .70, 6)], .0048, 3, 10)
i.tube([(0, .70, .035), (0, .712, .035), (0, .765, .035), (0, .79, .035)], [.0048, .0095, .006, .0006], 3, 10); [i.tube([(0, .742, .035), (sx * .011, .728, .035), (sx * .019, .702, .035)], [.004, .003, .0008], 3, 6) for sx in (-1, 1)]; i.prism([(.02, .020), (-.014, .020), (-.040, -.078), (-.010, -.086)], .031, 14, .008, seg=3); i.prism([(-.045, .05), (-.045, .016), (-.16, .0), (-.245, -.03), (-.265, -.022), (-.258, .05), (-.2, .052)], .036, 11, .008, seg=3)
i.tube([(0, .022, .016), (0, .056, .010), (0, .066, -.012), (0, .046, -.030), (0, .012, -.028)], .003, 11, 8); i.tube([(0, .03, .012), (0, .036, -.006), (0, .031, -.018)], .0026, 3, 8); i.tube([(.021 * math.cos(a) , .15 + a * .0042, .035 - .021 * math.sin(a) - .006) for a in np.linspace(0, 6.283 * 5, 90)], .0022, 8, 6); i.prism([(.2, .012), (.2, -.004), (.34, -.004), (.34, .012)], .032, 14, .006); i.done()
i = Item('shotgun')                                 # two short barrels, sawn, taped at the wrist and the fore end
for sx in (-1, 1): i.lathe([(0, .03), (.0125, .03), (.0128, .04), (.0118, .2), (.0115, .425), (.0092, .425), (.0092, .30), (0, .30)], 11, 20, at=(sx * .0118, 0, .032))
i.prism([(.055, .046), (.055, .004), (.02, .0), (-.03, .004), (-.06, .012), (-.055, .036), (-.03, .046)], .046, 3, .005, seg=3); i.prism([(.235, .024), (.235, .008), (.20, .002), (.06, .002), (.06, .024)], .04, 0, .007, seg=3); i.prism([(.20, .027), (.20, .0), (.10, .0), (.10, .027)], .0425, 15, .007, seg=3)
i.prism([(-.045, .030), (-.05, .006), (-.085, -.012), (-.13, -.040), (-.185, -.070), (-.205, -.058), (-.20, -.030), (-.145, .0), (-.09, .022)], .034, 0, .010, seg=3); i.prism([(-.07, .030), (-.075, -.006), (-.135, -.042), (-.15, -.006), (-.10, .022)], .0365, 15, .010, seg=3); i.tube([(0, .01, .004), (0, .026, -.014), (0, .008, -.030), (0, -.03, -.026), (0, -.045, -.004)], .0027, 11, 8); [i.tube([(0, y, .006), (0, y + .004, -.008), (0, y - .002, -.018)], .0022, 3, 8) for y in (.002, -.016)]; [i.prism([(-.028, .044), (-.040, .060), (-.046, .057), (-.036, .038)], .007, 3, .0015, at=(sx * .012, 0, 0)) for sx in (-1, 1)]; i.done()
i = Item('can')                                     # 20 litre can hanging from its three handles
W, D = .17, .078; body = [(-.045, -D + .02), (-.07, -D), (-.49, -D), (-.505, -D + .012), (-.505, D - .012), (-.49, D), (-.07, D), (-.045, D - .02)]; i.prism(body, W * 2, 7, .014, seg=4)
for z in (-1, 1): [i.tube([(sx * .135, -.10, z * (D + .0005)), (0, -.28, z * (D + .004)), (-sx * .135, -.455, z * (D + .0005))], .006, 7, 8) for sx in (-1, 1)]
i.tube([(W + .001, -.06, 0), (W + .003, -.28, 0), (W + .001, -.49, 0)], .004, 7, 6); i.tube([(-W - .001, -.06, 0), (-W - .003, -.28, 0), (-W - .001, -.49, 0)], .004, 7, 6)
for z in (-.034, 0, .034): i.tube([(-.085, -.05, z), (-.083, -.012, z), (-.07, 0, z), (0, .001, z), (.05, 0, z), (.066, -.012, z), (.068, -.05, z)], .0075, 7, 10)
i.lathe([(.026, -.05), (.026, -.022), (.03, -.020), (.03, -.006), (.026, -.002), (0, -.002)], 11, 20, at=(.125, 0, 0)); i.tube([(.10, -.03, 0), (.115, .006, 0), (.14, .008, 0), (.158, -.02, 0)], .004, 3, 8); i.done()
i = Item('bulb')                                    # a lighthouse lamp: tall clear glass, tungsten bars, a heavy base
i.lathe([(0, -.05), (.006, -.05), (.0095, -.044), (.0195, -.04)] + [(.0195 + .0012 * (k % 2), -.04 + .0045 * k) for k in range(10)] + [(.023, .008), (.026, .014), (.026, .022), (.02, .026)], 10, 24); i.lathe([(.02, .022), (.024, .05), (.04, .085), (.0525, .12), (.0555, .15), (.051, .182), (.036, .207), (.016, .219), (0, .2215)], 10, 28, mat=GLASS); i.lathe([(0, .05), (.011, .05), (.008, .075), (0, .08)], 10, 12)
for a in range(4): c, q = math.cos(a * 1.5708 + .4), math.sin(a * 1.5708 + .4); i.tube([(c * .006, .07, q * .006), (c * .016, .11, q * .016), (c * .016, .165, q * .016)], .0009, 3, 5); i.tube([(c * .016 + .0022 * math.cos(t * 30), .115 + t * .044, q * .016 + .0022 * math.sin(t * 30)) for t in np.linspace(0, 1, 40)], .0006, 10, 4)
i.done()
i = Item('rag'); n = 30; r = np.random.default_rng(3); g = np.array([[math.hypot(a / (n - 1) - .5, b / (n - 1) - .5) for a in range(n)] for b in range(n)]); pts = []
for b in range(n):
    for a in range(n):
        x, z = a / (n - 1) - .5, b / (n - 1) - .5; d = math.hypot(x, z); th = math.atan2(z, x); fold = math.sin(th * 7 + d * 5) * .020 * min(1, d * 3.2) + math.sin(th * 3 + 1) * .016 * d * 2; rr = .034 + d * .070 + fold * .5; hh = -.155 * max(0, d - .05) ** .9 * 1.25 + .02 + math.sin(th * 5 + 2) * .016 * d; pts.append((math.cos(th) * rr * min(1, d * 6), hh, math.sin(th) * rr * min(1, d * 6)))
i.grid(pts, n, n, 9, lambda a, b: (a / (n - 1), b / (n - 1)), wrap=False); i.grid([(x * .97, y - .002, z * .97) for x, y, z in pts], n, n, 9, lambda a, b: (a / (n - 1), b / (n - 1)), wrap=False, flip=True); i.done()
i = Item('mirror'); i.box((0, .15, .0), (.115, .15, .005), 11, .0025); i.box((0, .15, -.006), (.101, .136, .0012), 10, .0006, mat=MIRROR); [i.box((0, .15 + s * .1455, -.0055), (.115, .0075, .0035), 5, .0015) for s in (-1, 1)]; [i.box((s * .1085, .15, -.0055), (.0065, .15, .0035), 5, .0015) for s in (-1, 1)]; i.done()
i = Item('pen'); i.lathe([(0, -.085), (.0034, -.084), (.0048, -.078), (.0054, -.03), (.0055, .012), (.0045, .016), (.0038, .034), (.0036, .036), (0, .036)], 14, 16); i.lathe([(.0056, .006), (.0059, .008), (.0059, .011), (.0056, .013)], 5, 16); i.prism([(.034, .0026), (.034, .001), (.052, -.0004), (.053, 0)], .005, 5, .0003, taper=lambda y, z: 1 if y < .04 else .12); i.done()
i = Item('oar'); i.lathe([(0, -.1), (.014, -.1), (.0165, -.09), (.0165, .06), (.02, .075), (.0235, .12), (.0235, .7), (.021, 1.3), (.019, 1.62)], 0, 14); i.lathe([(.0236, .46), (.0262, .465), (.0262, .645), (.0236, .65)], 2, 14); i.prism([(1.56, .012), (1.66, .05), (1.8, .066), (2.17, .07), (2.2, .05), (2.2, -.05), (2.17, -.07), (1.8, -.066), (1.66, -.05), (1.56, -.012)], .03, 0, .004, taper=lambda y, z: max(.32, 1 - (y - 1.56) * 1.6)); i.done()
i = Item('flashlight')                              # black rubber and painted steel, the lens its own material
i.lathe([(0, -.092), (.012, -.092), (.0165, -.089), (.0178, -.084), (.0178, -.074), (.0168, -.072), (.0168, .058), (.0178, .060), (.0178, .067), (.0195, .074), (.0262, .094), (.0282, .100), (.0288, .104), (.0288, .122), (.0278, .1245), (.0255, .1245), (.0245, .121)], 11, 30)
i.lathe([(.0166, -.066), (.0182, -.064), (.0182, .048), (.0166, .050)], 4, 28); [i.lathe([(.0285, y), (.0296, y + .0012), (.0285, y + .0024)], 4, 30) for y in (.106, .111, .116)]; i.lathe([(.0245, .119), (.0245, .1195), (.012, .1203), (0, .1206)][:], 10, 28, mat=LENS); i.box((0, .030, .0188), (.0052, .011, .0032), 14, .0015); i.tube([(0, -.088, -.016), (0, -.098, -.012), (0, -.102, 0), (0, -.098, .012), (0, -.088, .016)], .0018, 3, 6); i.done()
# boxing gloves: soft lumps joined and smoothed, in the hand's own axes (fingers -Y, back of the hand away from the palm, thumb -Z)
def glove(s):
    k = -1 if s == 'L' else 1; mb = bpy.data.metaballs.new('g'); mb.resolution = .0085; mb.threshold = .55; ob = bpy.data.objects.new('g', mb); bpy.context.collection.objects.link(ob)
    def ball(x, y, z, r, sx=1, sy=1, sz=1): e = mb.elements.new(type='ELLIPSOID'); e.co = (x * k, -z, y); e.radius = r * 1.45; e.size_x, e.size_y, e.size_z = sx, sz, sy
    ball(.008, -.075, .0, .060, .82, 1, 1); ball(.004, -.118, .002, .058, .86, .8, 1); ball(-.022, -.135, .004, .044, .9, .7, 1.15); ball(-.030, -.098, .004, .034, .8, .9, 1.2); ball(.004, -.02, .003, .050, .9, 1.1, .98); ball(.0, .022, .002, .049, .92, .9, .98); ball(-.020, -.062, -.050, .027, .9, 1.25, .9); ball(-.030, -.098, -.050, .024, .9, 1.1, .9)
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); bpy.data.objects.remove(ob); g = Item('glove' + s); V = [(v.co.x, v.co.z, -v.co.y) for v in me.vertices]; b = 0; g.v = V
    for p in me.polygons:
        vs = list(p.vertices); ctr = np.mean([V[q] for q in vs], 0); a0 = math.atan2(ctr[2], ctr[0]); uv = []
        for q in vs: x, y, z = V[q]; a = math.atan2(z, x); a += 6.2832 * round((a0 - a) / 6.2832); uv.append(g.uvs(2, 1 - abs(((a / 3.14159 + 1) % 2) - 1), min(1, max(0, -(y - .03) / .22))))
        g.f.append(vs); g.uv.append(uv); g.m.append(0); g.smooth.append(True)
    g.lathe([(.034, -.012), (.0415, -.006), (.0412, .008), (.0395, .03), (.041, .058), (.0432, .064), (.0432, .07), (.0395, .072), (.036, .06)], 2, 26, at=(0, 0, .002), sq=1.05); [g.tube([(-k * .0395 * math.cos(t) , .012 + j * .013 + q * .006 * t, .002 + .041 * math.sin(t)) for t in np.linspace(-.5, .5, 7)], .0016, 8, 5) for j in range(4) for q in (-1, 1)]; return g.done()
glove('L'); glove('R')
for o in list(bpy.context.scene.objects): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_yup=True, export_image_format='WEBP', export_image_quality=82, export_animations=False, export_tangents=False)
print('tris', {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.context.scene.objects}, os.path.getsize(OUT) // 1024, 'KB')
