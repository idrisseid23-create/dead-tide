"""Quick Cycles pictures of the cached tower. flock /tmp/dt-blender.lock python tower_view.py out.png "kitchen,stair_kitchen" px,py,pz lx,ly,lz [fov] [samples] [bx,by,bz,watts;...]
Positions are in tower space: y=0 at the kitchen floor."""
import sys; from tower_bl import *
V = lambda s: np.array([float(v) for v in s.split(',')])
a = sys.argv[1:]; s = reset(); load(a[1].split(',')); camera(V(a[2]), V(a[3]), float(a[4]) if len(a) > 4 else 80)
for b in (a[6].split(';') if len(a) > 6 else []): v = V(b); point(v[:3], v[3], tuple(v[4:7]) if len(v) > 6 else (1, .74, .46))
s.cycles.samples = int(a[5]) if len(a) > 5 else 24; s.cycles.use_denoising = True; s.cycles.max_bounces = 5; s.render.resolution_x, s.render.resolution_y = 720, 405; s.view_settings.view_transform = 'AgX'; s.view_settings.exposure = 3.2; s.render.filepath = a[0]; s.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)
