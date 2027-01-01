"""Blender side of the lighthouse: loads the cached meshes, lights and materials. Used by tower_view.py and tower_bake.py."""
import pickle, sys, os
import bpy, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from lib_mat import bl_material, TEX, to_lin
from PIL import Image
CACHE = '/tmp/dt-tower/tower.pkl'
NRM = {'paint_cream': 'paint', 'paint_brown': 'paint', 'paint_red': 'paint', 'paint_grey': 'paint'}
B = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)                    # game axes -> Blender axes
FLAT = dict(winglass=(.05, .06, .06), wellwater=(.01, .012, .012), lens=(.5, .55, .55), bulb=(.8, .8, .8), water=(.02, .03, .03))


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.render.threads_mode = 'AUTO'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.012, .018, .022, 1); return s


def mean_col(m):
    p = f'{TEX}/{m}_col.webp'
    return to_lin(np.asarray(Image.open(p).convert('RGB').resize((64, 64))) / 255.).reshape(-1, 3).mean(0) if os.path.exists(p) else np.array(FLAT.get(m, (.3, .3, .3)))


def material(m, full):
    """full: real textures for previews. Otherwise a plain diffuse with the mean colour, which is all a light bake needs."""
    n = m + ('' if full else '_flat')
    if n in bpy.data.materials: return bpy.data.materials[n]
    if full and m.startswith('glow'): 
        k = bpy.data.materials.new(n); k.use_nodes = True; t = k.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Emission Strength'].default_value = 6; b.inputs['Emission Color'].default_value = (1, .55, .2, 1); return k
    if full and os.path.exists(f'{TEX}/{m}_col.webp'):
        k = bl_material(m, vcol='Col')
        if m in NRM:                                                              # paint colours share one relief
            t = k.node_tree; mp = next(x for x in t.nodes if x.type == 'MAPPING'); bs = next(x for x in t.nodes if x.type == 'BSDF_PRINCIPLED')
            i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f'{TEX}/paint_nrm.webp', check_existing=True); i.image.colorspace_settings.name = 'Non-Color'; nm = t.nodes.new('ShaderNodeNormalMap'); nm.uv_map = 'UVMap'; t.links.new(mp.outputs[0], i.inputs[0]); t.links.new(i.outputs[0], nm.inputs['Color']); t.links.new(nm.outputs[0], bs.inputs['Normal'])
            o = t.nodes.new('ShaderNodeTexImage'); o.image = bpy.data.images.load(f'{TEX}/paint_orm.webp', check_existing=True); o.image.colorspace_settings.name = 'Non-Color'; sp = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(mp.outputs[0], o.inputs[0]); t.links.new(o.outputs[0], sp.inputs[0]); t.links.new(sp.outputs[1], bs.inputs['Roughness'])
        return k
    k = bpy.data.materials.new(n); k.use_nodes = True; t = k.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); c = mean_col(m)
    if m in ('winglass', 'lens'): b = t.nodes.new('ShaderNodeBsdfTransparent'); t.links.new(b.outputs[0], o.inputs[0]); return k
    b = t.nodes.new('ShaderNodeBsdfDiffuse'); a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[7].default_value = (*c, 1)
    t.links.new(a.outputs[0], mx.inputs[6]); t.links.new(mx.outputs[2], b.inputs[0]); t.links.new(b.outputs[0], o.inputs[0]); return k


def mesh(name, mats, full):
    """{(material, has lightmap uv): arrays} -> one Blender object."""
    P, N, U, C, Q, F, M, o = [], [], [], [], [], [], [], 0; ks = list(mats)
    for i, k in enumerate(ks):
        w = mats[k]; P.append(w['P']); N.append(w['N']); U.append(w['U']); C.append(w['C']); Q.append(w['Q'] if w['Q'] is not None else np.zeros_like(w['U'])); F.append(w['F'] + o); M.append(np.full(len(w['F']), i)); o += len(w['P'])
    P, N, U, C, Q, F, M = (np.concatenate(a) for a in (P, N, U, C, Q, F, M)); me = bpy.data.meshes.new(name); nf = len(F)
    me.vertices.add(len(P)); me.vertices.foreach_set('co', B(P).astype('f').ravel()); me.loops.add(nf * 3); me.loops.foreach_set('vertex_index', F.ravel().astype('i')); me.polygons.add(nf); me.polygons.foreach_set('loop_start', np.arange(0, nf * 3, 3, dtype='i')); me.polygons.foreach_set('material_index', M.astype('i')); me.polygons.foreach_set('use_smooth', np.ones(nf, bool))
    for ln, a in (('UVMap', U), ('LM', Q)): me.uv_layers.new(name=ln).uv.foreach_set('vector', a[F.ravel()].astype('f').ravel())
    me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[C, np.ones(len(C))].astype('f').ravel())
    for m, _ in ks: me.materials.append(material(m, full))
    me.update(calc_edges=True); me.normals_split_custom_set_from_vertices(B(N).astype('f')); ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob


def load(ids=None, full=True, hidden=False):
    d = pickle.load(open(CACHE, 'rb')); out = {}
    for id, L in d.items():
        if ids and id not in ids: continue
        for (n, vis), mats in L.items():
            if vis or hidden: out[(id, n)] = mesh(f'{id}:{n}', mats, full)
    return out


def point(pos, watts, col=(1, .72, .42), r=.03, name='bulb'):
    l = bpy.data.lights.new(name, 'POINT'); l.energy = watts; l.color = col; l.shadow_soft_size = r; o = bpy.data.objects.new(name, l); o.location = B(np.array(pos, float)); bpy.context.scene.collection.objects.link(o); return o
def area(pos, look, w, h, watts, col, name='win'):
    from mathutils import Vector
    l = bpy.data.lights.new(name, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = w, h; l.energy = watts; l.color = col; o = bpy.data.objects.new(name, l); a, b = Vector(B(np.array(pos, float))), Vector(B(np.array(look, float))); o.location = a; o.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o
def camera(pos, look, fov=75):
    from mathutils import Vector
    c = bpy.data.cameras.new('c'); c.angle = np.radians(fov); c.clip_start = .02; o = bpy.data.objects.new('c', c); a, b = Vector(B(np.array(pos, float))), Vector(B(np.array(look, float))); o.location = a; o.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera = o; return o
