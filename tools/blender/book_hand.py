"""The keeper's right hand holding the open logbook by its outer edge: thumb on the page, fingers behind. The page hides the left one by turning this over.
  /opt/dt-tools/bpy/bin/python tools/blender/book_hand.py <out.png> coat|bare [samples] [width]     what the book covers is cut out, so the picture lies on top of the page"""
import bpy, sys, math
from mathutils import Vector, Matrix, Quaternion
out, wear = sys.argv[1], sys.argv[2]; spp = int(sys.argv[3]) if len(sys.argv) > 3 else 32; W = int(sys.argv[4]) if len(sys.argv) > 4 else 480
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath='/home/user/dead-tide/assets/models/keeper.glb')
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o.name not in ('L0_skin', 'L0_oilskin'): bpy.data.objects.remove(o)
# only the right arm from the elbow down, in the game's own skin and sleeve
import bmesh
for o in [o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith('L0')]:
    ids = {g.index for g in o.vertex_groups if g.name.endswith('R') and g.name[:4] in ('fore', 'twis', 'hand', 'armR') or 'R_' in g.name}; m = bmesh.new(); m.from_mesh(o.data); L = m.verts.layers.deform.active; bmesh.ops.delete(m, geom=[v for v in m.verts if sum(x for i, x in v[L].items() if i in ids) < .5], context='VERTS'); bmesh.ops.delete(m, geom=[q for q in m.faces if (lambda g: g > .02 and q.calc_area() / g ** 2 < .05)(max(e.calc_length() for e in q.edges))], context='FACES'); m.to_mesh(o.data); m.free()
    for mt in o.data.materials:
        k = mt.name.split('.')[0]; k = {'skin': 'skin_live', 'oilskin': 'oilskin' if wear == 'coat' else 'cloth'}.get(k, k); nt = mt.node_tree; b = next(q for q in nt.nodes if q.type == 'BSDF_PRINCIPLED'); T = '/home/user/dead-tide/assets/tex/'
        uv = nt.nodes.new('ShaderNodeUVMap'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value[1] = -1; nt.links.new(uv.outputs[0], mp.inputs[0])      # the game reads these textures from the top down
        def img(f, c): n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(T + f); n.image.colorspace_settings.name = c; nt.links.new(mp.outputs[0], n.inputs[0]); return n
        col = img(k + '_col.webp', 'sRGB'); nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = .8; nt.links.new(img(k + '_nrm.webp', 'Non-Color').outputs[0], nm.inputs['Color']); 
        if k == 'skin_live': bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .25; bp.inputs['Distance'].default_value = .002; nt.links.new(col.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])      # the nails have no room in the normal map
        else: nt.links.new(nm.outputs[0], b.inputs['Normal'])
        at = o.data.color_attributes; src = col.outputs[0]
        if len(at): v = nt.nodes.new('ShaderNodeVertexColor'); v.layer_name = at[0].name; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1; nt.links.new(src, mx.inputs[6]); nt.links.new(v.outputs[0], mx.inputs[7]); src = mx.outputs[2]; print('colour', at[0].name)
        if k == 'cloth': hs = nt.nodes.new('ShaderNodeMix'); hs.data_type = 'RGBA'; hs.blend_type = 'MULTIPLY'; hs.inputs['Factor'].default_value = 1; nt.links.new(col.outputs[0], hs.inputs[6]); hs.inputs[7].default_value = (.11, .135, .16, 1); src = hs.outputs[2]; mp.inputs['Scale'].default_value = (3, -3, 1)      # without the coat: the navy jumper
        nt.links.new(src, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .5 if k == 'skin_live' else .42 if k == 'oilskin' else .9
        if k == 'skin_live': b.inputs['Subsurface Weight'].default_value = .12; b.inputs['Subsurface Scale'].default_value = .006
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; PB = arm.pose.bones; up = lambda: bpy.context.view_layer.update()
H = lambda n: arm.matrix_world @ PB[n].head
# ---- the hand's own directions, turned to the reader's: x right, y up the page, z towards his eyes
w = H('handR'); F = (H('f3R_1') - w).normalized(); T = (H('f2R_1') - H('f5R_1')); T = (T - F * T.dot(F)).normalized(); N = T.cross(F)
a = math.radians(128); f = Vector((math.cos(a), math.sin(a), -.16)).normalized(); n = Vector((-.10, .06, 1)); n = (n - f * n.dot(f)).normalized(); t = f.cross(n)
A = Matrix((T, F, N)).transposed(); B = Matrix((t, f, n)).transposed(); R = (B @ A.transposed()).to_4x4(); arm.matrix_world = R @ Matrix.Translation(-w) @ arm.matrix_world; up()
def aim(b, child, to): # turn a bone so that its child lies in this direction
    p = PB[b]; h = H(b); d = (H(child) - h) if isinstance(child, str) else child; q = d.normalized().rotation_difference(Vector(to).normalized()).to_matrix().to_4x4(); M = Matrix.Translation(h) @ q @ Matrix.Translation(-h) @ (arm.matrix_world @ p.matrix); p.matrix = arm.matrix_world.inverted() @ M; up()
def tipdir(b): # the last joint has no child: it goes on the way it grew
    p = PB[b]; prev = H(b) - H(b[:-1] + '2'); return prev
for k, (s, c) in enumerate(((.10, -.30), (.02, -.28), (-.08, -.28), (-.2, -.30))): # four fingers flat behind the boards
    q = f'f{k + 2}R_'; d = (f + t * s); d.z = -.10; aim(q + '1', q + '2', d); d2 = d.copy(); d2.z = .10; aim(q + '2', q + '3', d2)
roll = math.radians(float(sys.argv[5]) if len(sys.argv) > 5 else 45)
for q, c, to, k in (('f1R_1', 'f1R_2', (.16, .52, .84), .5), ('f1R_2', 'f1R_3', (-.62, .70, .10), .5)): # the ball of the thumb on the paper, the nail to the light
    aim(q, c, to); p = PB[q]; h = H(q); M = Matrix.Translation(h) @ Matrix.Rotation(roll * k, 4, (H(c) - h).normalized()) @ Matrix.Translation(-h) @ (arm.matrix_world @ p.matrix); p.matrix = arm.matrix_world.inverted() @ M; up()
last = H('f1R_3') - H('f1R_2')
p = PB['f1R_3']; h = H('f1R_3'); ax = last.normalized().cross(Vector((0, 0, 1))).normalized(); M = Matrix.Translation(h) @ Matrix.Rotation(math.radians(-20), 4, ax) @ Matrix.Translation(-h) @ (arm.matrix_world @ p.matrix); p.matrix = arm.matrix_world.inverted() @ M; up()
print('thumb', [tuple(round(v, 3) for v in H(b)) for b in ('f1R_1', 'f1R_2', 'f1R_3')], 'index', tuple(round(v, 3) for v in H('f2R_1')))
# ---- the book: everything left of its edge and above its foot, a thick half of a book
ex, ey = H('f1R_1').x + .004, H('f1R_1').y - .046; z1 = H('f1R_3').z - .0095; z0 = z1 - .013
bpy.ops.mesh.primitive_cube_add(size=1); b = bpy.context.object; b.scale = (.6, .6, z1 - z0); b.location = (ex - .3, ey + .3, (z0 + z1) / 2); b.is_holdout = True
print('book', round(ex, 3), round(ey, 3), 'thick', round(z1 - z0, 3))
S = bpy.context.scene; c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = .30; C = bpy.data.objects.new('c', c); C.location = (ex + .03, ey + .03, 2); S.collection.objects.link(C); S.camera = C
def light(loc, e, size, col): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (Vector((ex, ey, 0)) - o.location).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
light((-.5, .8, .9), 12, .25, (1, .80, .56)); light((.9, .1, .7), 2.2, .5, (.55, .72, .85))
S.world = bpy.data.worlds.new('w'); S.world.use_nodes = True; S.world.node_tree.nodes['Background'].inputs[0].default_value = (.05, .06, .065, 1)
S.render.engine = 'CYCLES'; S.cycles.samples = spp; S.cycles.use_denoising = True; S.render.film_transparent = True; S.render.resolution_x = W; S.render.resolution_y = int(W * 1.0); S.view_settings.view_transform = 'AgX'; S.render.filepath = out; S.render.image_settings.color_mode = 'RGBA'; bpy.ops.render.render(write_still=True)
