"""Rooms, angles and bookkeeping shared by the tower scripts. Numbers mirror js/core/map.js."""
from tower_geo import *
TOP = 7.2
IDS = ['cellar', 'kitchen', 'workshop', 'radio', 'bunk', 'watch', 'service', 'lamp']
FLOOR = dict(cellar=-4.5, kitchen=0, workshop=3.6, radio=7.2, bunk=10.8, watch=14.4, service=18, lamp=21.6)      # above the kitchen floor
RAD = dict(cellar=3.7, kitchen=3.7, workshop=3.5, radio=3.35, bunk=3.15, watch=2.95, service=2.8, lamp=2.6)
UP = ['kitchen', 'workshop', 'radio', 'bunk', 'watch', 'service', 'lamp']     # storeys 0..6
CEIL, SLAB, STAIR_W = 3.3, .3, 1.1
RAMP, HOLE0, LAND = 158., 50., 22.                                             # stair sweep, where its ceiling hole starts, landing arc
def theta(i): return 207. + 180 * (i % 2)                                       # where the flight leaving storey i starts (0 = north, clockwise)
def outer(y): return 3.4 + 1.1 * (1 - min(1, max(0, y / 21.6))) ** 1.7
def W(a, r, y=0.): t = np.radians(a); return np.array([r * np.sin(t), y, -r * np.cos(t)])
WIN = {k: (theta(i) + 195, theta(i) + 20) for i, k in enumerate(UP[:6])}          # window a (free wall) and b (beside the stair foot)
WIN_W, WIN_H, WIN_Y = .9, 1.3, 1.05                                            # glass size and sill height
PAINT = dict(kitchen='paint_cream', workshop='paint_brown', radio='paint_grey', bunk='paint_grey', watch='paint_cream', service='paint_red', lamp='metalpaint')


def group(parts):
    """Flatten nested lists of Parts."""
    o = []
    for p in parts: o += group(p) if isinstance(p, (list, tuple)) else [p]
    return o
def put(parts, a=None, r=0., y=0., yaw=None, at=None):
    """Stand a prop (front = +z, y up) at angle a and radius r facing the middle, or at a point with a yaw in degrees."""
    yaw = -a if yaw is None else yaw; p = W(a, r, y) if at is None else np.asarray(at, float)
    for q in group([parts]): q.ry(yaw).move(*p)
    return parts


class Room:
    """Everything that belongs to one visibility group, in tower space (y=0 at the kitchen floor)."""
    def __init__(s, id): s.id, s.static, s.props, s.marks, s.cols = id, [], [], [], {}
    def add(s, *p): s.static += group(p); return s
    def prop(s, name, parts, a=None, r=0., y=0., yaw=None, at=None, move=False, lit=True, hide=False, **ex):
        """Named object. move=True keeps it a mesh of its own (pivot = its origin); otherwise it is merged and the name marks the place."""
        parts = group([parts]); yw = (-a if yaw is None else yaw); pos = W(a, r, 0) if at is None else np.asarray(at, float); pos = pos + np.array([0, (FLOOR.get(s.id, 0) if at is None or len(at) == 3 and ex.pop('rel', True) else 0) + (y if at is None else 0), 0])
        for q in parts: q.ry(yw).move(*pos)
        al = np.concatenate([q.P.reshape(-1, 3) for q in parts]); info = dict(name=name, pos=pos, yaw=yw, lo=al.min(0), hi=al.max(0), move=move, lit=lit, hide=hide, ex=ex, parts=parts)
        s.props.append(info)
        if not move: s.static += parts
        return info
    def mark(s, name, a=None, r=0., y=0., at=None, yaw=None): s.marks.append((name, (W(a, r, 0) if at is None else np.asarray(at, float)) + np.array([0, FLOOR.get(s.id, 0) + (y if at is None else 0), 0]), (-a if yaw is None else yaw) if (a is not None or yaw is not None) else 0))
    def col(s, surface, *P):
        """Collision triangles (m,3,3) or Parts, in tower space."""
        s.cols.setdefault(surface, []).extend(p.P if isinstance(p, Part) else np.asarray(p, float) for p in group([*P]))
    def colbox(s, a=None, r=0, y=0, size=(1, 1, 1), yaw=None, at=None, surface='wood'):
        b = box12(*size).move(0, size[1] / 2, 0); put([b], a, r, y, yaw, at); b.move(0, FLOOR.get(s.id, 0), 0); s.col(surface, b)


def box12(w, h, d):
    """Plain 12-triangle box for collision."""
    v = np.array([[x, y, z] for x in (-w / 2, w / 2) for y in (-h / 2, h / 2) for z in (-d / 2, d / 2)]); f = np.array([[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]])
    return make(v, f, 'wood', v[:, :2])
def quad(a, b, c, d): return np.array([[a, b, c], [a, c, d]], float)
def strip(A, B):
    """Triangles between two equal polylines."""
    A, B = np.asarray(A, float), np.asarray(B, float); return np.concatenate([np.stack([A[:-1], B[:-1], B[1:]], 1), np.stack([A[:-1], B[1:], A[1:]], 1)])


def cyl_wall(R, y0, y1, mat, holes=(), a0=0, a1=360, inward=True, da=3.2, dy=.2, lines=(), tint=None, lump=.006, bands=None, out_r=None, uv1=False, **k):
    """Round wall with rectangular holes [(angle, half width, y0, y1)]. Grid lines snap to the holes. R may be a function of y."""
    Rf = R if callable(R) else (lambda y: R)
    As, Ys = list(np.linspace(a0, a1, max(2, int((a1 - a0) / da) + 1))), list(np.linspace(y0, y1, max(2, int((y1 - y0) / dy) + 1))) + list(lines); hs = []
    for a, hw, h0, h1 in holes:
        d = np.degrees(np.arcsin(hw / Rf((h0 + h1) / 2)))
        for s in (-360, 0, 360):
            if a + s + d > a0 and a + s - d < a1: hs.append((a + s - d, a + s + d, h0, h1)); As = [v for v in As if not (a + s - d - .9 < v < a + s - d + .9 or a + s + d - .9 < v < a + s + d + .9)] + [a + s - d, a + s + d]
        Ys = [v for v in Ys if abs(v - h0) > .05 and abs(v - h1) > .05 or v in (y0, y1)] + [h0, h1]
    As, Ys = np.unique(np.round(As, 6)), np.unique(np.round(Ys, 6)); A, Y = np.meshgrid(As, Ys, indexing='ij'); rr = np.vectorize(Rf)(Y)
    X = np.stack([np.sin(np.radians(A)), Y, -np.cos(np.radians(A))], 2)
    if lump:                                                                       # uneven old plaster, but true at the edges of the holes and ends
        q = np.stack([X[..., 0] * rr, Y, X[..., 2] * rr], 2).reshape(-1, 3); d = (fbm3(q, 1.3, 2, 9).reshape(A.shape) - .5) * 2 * lump
        for h in hs: d *= np.clip((np.maximum(np.maximum(h[0] - A, A - h[1]) * np.pi / 180 * rr, np.maximum(h[2] - Y, Y - h[3]))) / .25, 0, 1)
        rr = rr + d
    G = np.stack([X[..., 0] * rr, Y, X[..., 2] * rr], 2); F = grid_faces(len(As), len(Ys), flip=not inward); cA, cY = G.reshape(-1, 3), None
    mid_a, mid_y = A.ravel()[F].mean(1), Y.ravel()[F].mean(1); keep = np.ones(len(F), bool)
    for h in hs: keep &= ~((mid_a > h[0]) & (mid_a < h[1]) & (mid_y > h[2]) & (mid_y < h[3]))
    ur = Rf((y0 + y1) / 2) if out_r is None else out_r; uv = np.stack([(-1 if inward else 1) * np.radians(A) * ur * -1, Y], 2).reshape(-1, 2)
    F = F[keep]; parts = []; qa = np.floor((mid_a[keep] - a0) / max(1e-6, (a1 - a0)) * max(1, round((a1 - a0) / 90))).astype(int)   # lightmap charts of a quarter turn
    for s in np.unique(qa): parts.append(make(cA, F[qa == s], mat, uv, ch=np.stack([np.radians(A) * ur, Y], 2).reshape(-1, 2), off=False, **k))
    p = join(parts); p.N = corner_normals(p.P, 30); return p
