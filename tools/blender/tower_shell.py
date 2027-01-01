"""The building itself: walls, windows, floors, ceilings, stairs, doorways, cellar. Returns rooms and stair groups."""
from tower_kit import *
CRE, GRN, LINE = (1, 1, 1), (.42, .52, .42), (.16, .16, .15)
DADO = dict(kitchen=((.50, .60, .50), 1.15), workshop=((.55, .5, .46), 1.1), bunk=((.55, .62, .58), 1.15), watch=((.34, .40, .34), 1.15), service=((.42, .36, .36), 1.15), radio=((.62, .74, .64), 1.1))
WHITE = (.62, .63, .58)


def colour_wall(p, id, y0):
    """Two-tone institutional paint: dark dado, black line, pale above. Damp creeps from the floor and hangs under the windows."""
    y = p.P[..., 1] - y0; q = p.P.reshape(-1, 3)
    if id in DADO:
        c, h = DADO[id]; dado = np.all(y < h + .001, axis=1); line = np.all((y > h - .001) & (y < h + .05), axis=1); p.C[dado] *= c; p.C[line] *= LINE
    k = 1 - .42 * np.exp(-np.maximum(y.ravel(), 0) * 3.2) - .25 * np.exp(-np.maximum(3.5 - y.ravel(), 0) * 4); k *= 1 - .4 * fbm3(q, 1.1, 4, 31) ** 1.5
    a = np.degrees(np.arctan2(q[:, 0], -q[:, 2])) % 360
    for wa in WIN.get(id, ()):
        d = np.abs((a - wa + 180) % 360 - 180) * np.pi / 180 * RAD[id]; run = np.clip(1 - d / .62, 0, 1) ** .6 * (y.ravel() < WIN_Y) * (.35 + .65 * noise3(np.c_[a * .9, a * 0, a * 0], 1, 5)); k *= 1 - .5 * run
    p.C *= k.reshape(y.shape)[..., None]; return p


def window(room, tag, a, R, yb):
    """Deep splayed recess, stone sill, painted sash with four lights. Glass is its own object so it can break."""
    id = room.id; ro = outer(yb + 1.7); g = min(R + .5, ro - .17); w, h, y0 = WIN_W / 2, WIN_H, yb + WIN_Y; pm = PAINT[id]; iw, il, iu = .55, y0 - .07, y0 + h + .1
    zi = np.sqrt(R * R - iw * iw)                                                   # local: x right, y up, z towards the middle (negative = out)
    f = [(-w, y0), (w, y0), (w, y0 + h), (-w, y0 + h)]; o = [(-iw, il), (iw, il), (iw, iu), (-iw, iu)]
    F, O = [np.array([x, y, -g]) for x, y in f], [np.array([x, y, -zi]) for x, y in o]
    rev = [patch(F[1], O[1], O[2], F[2], pm, 4, 6), patch(O[0], F[0], F[3], O[3], pm, 4, 6), patch(F[3], F[2], O[2], O[3], pm, 5, 4)]
    for p in rev: p.dirty(.5, 2, 4, low=il)
    sill = rbox(iw * 2 + .1, .07, g - zi + .13, 'stone', .014, (5, 1, 2), 2).move(0, 0, 0).warp(.003, 6).rx(3).move(0, il + .02, -(g + zi) / 2 + .03).dirty(.55, 2.2, 6)
    fr = []; fz = -g + .0
    for x in (-w + .03, w - .03): fr.append(rbox(.07, h, .09, 'metalpaint', .006, (1, 3, 1)).move(x, y0 + h / 2, fz))
    for y in (y0 + .03, y0 + h - .03): fr.append(rbox(w * 2 - .13, .07, .09, 'metalpaint', .006, (3, 1, 1)).move(0, y, fz))
    fr.append(rbox(w * 2 - .13, .05, .06, 'metalpaint', .006, (3, 1, 1)).move(0, y0 + h * .5, fz)); fr.append(rbox(.03, h * .5 - .08, .04, 'metalpaint', .005, (1, 2, 1)).move(0, y0 + h * .25 + .01, fz)); fr.append(rbox(.03, h * .5 - .08, .04, 'metalpaint', .005, (1, 2, 1)).move(0, y0 + h * .75 - .01, fz))
    cat = [cyl(.012, .05, 'brass', 10).rx(90).move(0, y0 + h * .5 + .03, fz + .03), rbox(.07, .012, .018, 'brass', .004).move(.02, y0 + h * .5 + .035, fz + .07)]
    for p in fr: p.tint(*WHITE).dirty(.5, 5, 8, low=y0)
    all_ = [*rev, sill, *fr, *cat]
    for p in group(all_): p.ry(-a)
    room.add(*all_)
    gl = patch([-w, y0, -g - .01], [w, y0, -g - .01], [w, y0 + h, -g - .01], [-w, y0 + h, -g - .01], 'winglass', 2, 2, off=False, tile=1); gl.U = (gl.L - gl.L.reshape(-1, 2).min(0)) / np.array([w * 2, h]); gl.move(0, 0, g)
    room.prop(f'win_{id}_{tag}', gl, at=(*(W(a, g, 0)[[0]]), yb - FLOOR[id] + 0, W(a, g, 0)[2]), yaw=-a, move=True, lit=False) if False else room.props.append(_raw(f'win_{id}_{tag}', [gl], W(a, g, 0), -a))
    # boards, hidden until someone nails them up
    bs = [rbox(1.22, .17, .028, 'wood', .004, (4, 1, 1)).warp(.004, 4, k).rz((-4, 3, -2, 5, -3)[k]).move((k % 2) * .03, yb + 1.2 + k * .24, 0).dirty(.4, 3, k) for k in range(5)]
    for k, b in enumerate(list(bs)):
        for sx in (-.52, .52): bs.append(cyl(.006, .006, 'iron', 6).rx(90).move(sx, yb + 1.2 + k * .24 + sx * np.tan(np.radians((-4, 3, -2, 5, -3)[k])), .017))
    room.props.append(_raw(f'boards_{id}_{tag}', bs, W(a, zi - .03, 0), -a, hide=True))
    room.mark(f'window_{id}_{tag}', a, R - .25, WIN_Y + .65); room.mark(f'window_{id}_{tag}_out', a, ro + .3, WIN_Y + .65)
    # collision: recess and glass
    r_ = rot('y', -a); Q = lambda *p: np.stack([quad(*[r_ @ v for v in s]) for s in p]).reshape(-1, 3, 3)
    room.col('stone', Q([F[1], O[1], O[2], F[2]], [O[0], F[0], F[3], O[3]], [F[3], F[2], O[2], O[3]], [O[0], O[1], F[1], F[0]])); room.col('glass', Q([F[0], F[1], F[2], F[3]]))
def _raw(name, parts, pos, yaw, hide=False, **ex):
    """Mover modelled with y already in tower height, pivot at floor level of the tower (y=0)."""
    for q in parts: q.ry(yaw).move(*pos)
    al = np.concatenate([q.P.reshape(-1, 3) for q in parts]); return dict(name=name, pos=np.asarray(pos, float), yaw=yaw, lo=al.min(0), hi=al.max(0), move=True, lit=parts[0].mat != 'winglass', hide=hide, ex=ex, parts=parts)


def rail_ring(r, y, h, mat='iron', posts=14, gate=None, a0=0, a1=360):
    """Forged rail: uprights, a top bar, a lower bar."""
    o = []; full = a1 - a0 >= 360; n = posts
    for k in range(n if full else n + 1):
        a = a0 + (a1 - a0) * k / n; p = W(a, r, y); o.append(tube([p, p + [0, h * .5, 0], p + [0, h, 0]], .011, mat, 8, caps=False)); o.append(lathe([(0, 0), (.026, 0), (.022, .012), (.013, .022), (.011, .03)], mat, 10).move(*p)); o.append(lathe([(.011, -.03), (.02, -.015), (.011, 0)], mat, 10).move(*(p + [0, h * .5, 0])))
    for yy, rr in ((h, .02), (h * .5, .009), (.08, .009)):
        o.append(tube(arc(r, a0, a1, y + yy, 57), rr, mat, 8, caps=not full, closed=full))
    return [q.dirty(.3, 4) for q in o]
def col_ring(r, y0, y1, a0=0, a1=360, n=24, both=True):
    a = np.linspace(a0, a1, n + 1); A, B = [W(v, r, y0) for v in a], [W(v, r, y1) for v in a]; t = strip(A, B); return np.concatenate([t, t[:, ::-1]]) if both else t
def col_sector(r0, r1, a0, a1, y, n=None):
    n = n or max(2, int(abs(a1 - a0) / 9)); a = np.linspace(a0, a1, n + 1); return strip([W(v, r1, y) for v in a], [W(v, r0, y) for v in a])
def col_wall(R, y0, y1, holes, n=40):
    """Inner wall for collision with holes [(a, half width, y0, y1)]."""
    cut = sorted({*np.linspace(0, 360, n + 1), *[v % 360 for a, hw, *_ in holes for v in (a - np.degrees(np.arcsin(hw / R)), a + np.degrees(np.arcsin(hw / R)))]}); out = []
    for a, b in zip(cut[:-1], cut[1:]):
        m = (a + b) / 2; H = [h for h in holes if abs((m - h[0] + 180) % 360 - 180) < np.degrees(np.arcsin(h[1] / R))]; seg = [(y0, y1)] if not H else [(y0, H[0][2]), (H[0][3], y1)]
        for s0, s1 in seg:
            if s1 - s0 > .01: out.append(quad(W(a, R, s0), W(b, R, s0), W(b, R, s1), W(a, R, s1)))
    return np.concatenate(out)


def shell_room(i):
    """One storey, 0 kitchen .. 5 service."""
    id, R, y = UP[i], RAD[UP[i]], FLOOR[UP[i]]; rm = Room(id); th = theta(i); pm = PAINT[id]; cl = y + (SLAB + CEIL - .04)
    wa, wb = WIN[id]; holes = [(a, .55, y + WIN_Y - .07, y + WIN_Y + WIN_H + .1) for a in (wa, wb)]
    if i == 0: holes.append((180, .74, y, y + 2.97))
    spans = [(0, 360)] if i == 0 else [(th - LAND, th - 130 + 360)]
    d = DADO[id][1]
    for a0, a1 in spans: rm.add(colour_wall(cyl_wall(R, y, cl, pm, holes, a0, a1, lines=(y + d, y + d + .05)), id, y))
    for tag, a in zip('ab', (wa, wb)): window(rm, tag, a, R, y)
    # skirting where there is no stair
    sk0, sk1 = (16, 166) if i == 0 else (th + RAMP - 60, th + 230)
    rm.add(lathe([(R - .03, y), (R - .03, y + .13), (R - .018, y + .15), (R + .01, y + .15)], 'wood', 48, inward=True, a0=sk0, a1=sk1).tint(.5).dirty(.4))
    # floor
    if i == 0: kitchen_floor(rm)
    else:
        Rc = R - STAIR_W - .1; uvr = 23 + 41 * i; fl = [sector(.5, Rc, 0, 360, y, 'planks', uvr=uvr), sector(Rc, R + .04, th - LAND, th - 130 + 360, y, 'planks', uvr=uvr)]
        for p in fl:
            q = p.P.reshape(-1, 3); rr = np.hypot(q[:, 0], q[:, 2]); k = (.72 + .5 * np.exp(-((rr - 1.15) / .45) ** 2)) * (1 - .45 * np.exp(-np.maximum(R - rr, 0) * 7)) * (1 - .35 * fbm3(q, 1.6, 3, 8)); p.C *= k.reshape(p.P.shape[:2])[..., None]   # worn walk round the shaft, dirt at the wall
        rm.add(*fl); rm.col('wood', col_sector(.5, Rc, 0, 360, y), col_sector(Rc, R + .02, th - LAND, th + 230, y))
        rm.add(lathe([(.5, y - .33), (.47, y - .33), (.47, y + .025), (.5, y + .035), (.57, y + .03), (.575, y)], 'iron', 48).flip() if False else lathe([(.505, y - .34), (.47, y - .33), (.465, y + .02), (.475, y + .032), (.57, y + .03), (.578, y + .001)][::-1], 'iron', 48).dirty(.3)); rm.add(*rail_ring(.545, y + .02, 1.0)); rm.col('iron', col_ring(.56, y, y + 1.02, n=16))
        partition(rm, i)
    ceiling(rm, i)
    # collision of the wall
    rm.col('stone', col_wall(R, y, y + CEIL + .28, holes)); rm.col('wood', ceil_col(i))
    rm.mark('room_' + id, at=(0, 0, 0)); rm.mark(f'landing_{id}', th - 11, R - .55, 0) if i else None
    return rm


def hole_edges(i):
    """Angles of the stair hole in the ceiling of storey i, and its inner radius."""
    t = theta(i); return t + HOLE0, t + RAMP, RAD[UP[i + 1]] - STAIR_W - .1
def ceil_col(i):
    a0, a1, Rc = hole_edges(i); y = FLOOR[UP[i]] + CEIL; R = RAD[UP[i]]; return [col_sector(.5, Rc, 0, 360, y)[:, ::-1], col_sector(Rc, R, a1, a0 + 360, y)[:, ::-1]]


def ceiling(rm, i):
    """Boards on joists. The service room has riveted iron under the lamp instead."""
    id, R, y = rm.id, RAD[rm.id], FLOOR[rm.id]; a0, a1, Rc = hole_edges(i); top = y + CEIL + .26; iron = id == 'service'; m = 'metalpaint' if iron else 'planks'; uvr = 23 + 41 * (i + 1)
    for p in (sector(.5 if i < 5 else .5, Rc, 0, 360, top, m, up=False, uvr=uvr), sector(Rc, R + .03, a1, a0 + 360, top, m, up=False, uvr=uvr)): rm.add(p.tint(*((.34, .31, .28) if iron else (.52, .5, .48))).dirty(.5, 1.4, 12))
    bar = lambda L, mt: rbox(L, .2, .085, mt, .006, (max(1, int(L / .5)), 1, 1)).tint(.6).warp(.004, 3)
    if iron:
        for k in range(8):
            a = k * 45 + 10; r0, r1 = .62, R - .02; m_ = a % 360
            inh = any(a0 - 4 < a + s < a1 + 4 for s in (0, 360)); r1 = Rc - .02 if inh else r1
            for dy, w, h in ((-.02, .11, .02), (-.18, .11, .02), (-.1, .016, .15)): rm.add(put([rbox(w, h, r1 - r0, 'metalpaint', .003, (1, 1, 4)).tint(.3, .26, .24).dirty(.5, 3)], a, (r0 + r1) / 2, top + dy))
        rm.add(lathe([(.62, top), (.62, top - .2), (.5, top - .22), (.5, top)][::-1], 'metalpaint', 40).tint(.3, .26, .24))
    else:
        ja = 23 + 41 * (i + 1) + 90; c, s = np.cos(np.radians(ja)), np.sin(np.radians(ja)); t = np.arange(-R, R, .02)
        for o in np.arange(-R + .28, R, .52):
            x, z = t * c - o * s, t * s + o * c; rr, aa = np.hypot(x, z), np.degrees(np.arctan2(x, -z)); ok = (rr < R - .01) & (rr > .66)
            for k in (-360, 0, 360): ok &= ~((rr > Rc - .02) & (aa + k > a0 - 2) & (aa + k < a1 + 1))
            ix = np.flatnonzero(np.diff(np.r_[0, ok.astype(int), 0]))
            for p, q in zip(ix[::2], ix[1::2]):
                L = (q - p) * .02
                if L > .3: m_ = (t[p] + t[q - 1]) / 2; rm.add(bar(L, 'wood').ry(-ja).move(m_ * c - o * s, top - .1, m_ * s + o * c).dirty(.45, 2.5, 5))
        rm.add(lathe([(.68, top), (.68, top - .22), (.5, top - .22), (.5, top)][::-1], 'wood', 40).tint(.5).dirty(.4))


def partition(rm, i):
    """Board wall round the stairwell that comes up from below, with the landing doorway at its end."""
    id, R, y, th = rm.id, RAD[rm.id], FLOOR[rm.id], theta(i); Rc = R - STAIR_W - .1; a0, a1 = th - 130, th - LAND; top = y + CEIL + .26
    tint = dict(workshop=(.62, .5, .38), radio=(.5, .58, .5), bunk=(.6, .66, .62), watch=(.5, .46, .4), service=(.62, .3, .26))[id]
    p = cyl_wall(Rc, y, top, 'planks', a0=a0, a1=a1, inward=False, lump=.002, da=4, dy=.3).uvrot().tint(*tint).dirty(.45, 1.5, 7, low=y); rm.add(p)
    e0, e1 = W(a0, Rc), W(a0, R + .03); up = lambda v, h: v + [0, h, 0]
    rm.add(patch(up(e1, y), up(e0, y), up(e0, top), up(e1, top), 'planks', 5, 12).uvrot().tint(*tint).dirty(.45, 1.5, 7, low=y))
    rm.add(put([rbox(.09, CEIL + .26, .09, 'wood', .008, (1, 8, 1)).tint(.55)], a0, Rc + .01, y + (CEIL + .26) / 2)); rm.add(lathe([(Rc - .02, y), (Rc - .02, y + .12), (Rc, y + .135)], 'wood', 24, a0=a0, a1=a1).flip().tint(.5) if False else tube(arc(Rc - .012, a0, a1, y + .065, 24), .065, 'wood', 4, flat=.25).tint(.5).dirty(.4))
    doorway(rm, i, tint)
    rm.col('wood', col_ring(Rc, y - .3, y + CEIL, a0, a1, 12), np.concatenate([quad(up(e1, y - .3), up(e0, y - .3), up(e0, y + CEIL), up(e1, y + CEIL)), quad(up(e0, y - .3), up(e1, y - .3), up(e1, y + CEIL), up(e0, y + CEIL))]))
    L = lambda r0, r1, h0, h1: np.concatenate([quad(up(W(a1, r0), h0), up(W(a1, r1), h0), up(W(a1, r1), h1), up(W(a1, r0), h1)), quad(up(W(a1, r1), h0), up(W(a1, r0), h0), up(W(a1, r0), h1), up(W(a1, r1), h1))]); rm.col('wood', L(Rc, R, y + 2.8, y + CEIL))


def doorway(rm, i, tint):
    """Frame 1.1 x 2.8 m across the stair head, with a plank door hung on the outer wall."""
    id, R, y, th = rm.id, RAD[rm.id], FLOOR[rm.id], theta(i); a = th - LAND; r0, r1 = R - STAIR_W, R; mid = (r0 + r1) / 2; f = []
    for x in (-STAIR_W / 2 - .03, STAIR_W / 2 - .02): f.append(rbox(.08, 2.84, .15, 'wood', .008, (1, 6, 1), 2).move(x, 1.42, 0))
    f.append(rbox(STAIR_W + .1, .1, .15, 'wood', .008, (3, 1, 1), 2).move(-.01, 2.85, 0)); f.append(rbox(STAIR_W + .1, CEIL + .26 - 2.9, .05, 'planks', .003, (3, 2, 1)).uvrot().tint(*[t * 1.1 for t in tint]).move(-.01, (CEIL + .26 + 2.9) / 2, 0)); f.append(rbox(STAIR_W, .03, .16, 'stone', .008, (4, 1, 1), 2).move(0, .006, 0))
    for p in f: p.tint(.75).dirty(.4, 2, 3)
    # frame plane holds the radius: its local x runs along the radius, its face looks along the stair
    rm.add(*put(f, at=W(a, mid, y), yaw=-a + 90))
    d = []; lw = STAIR_W - .06; n = 6
    for k in range(n): d.append(rbox(lw / n - .003, 2.74, .035, 'wood', .005, (1, 6, 1), grain='y').uvshift(k * .13, k * .37).move(lw * ((k + .5) / n), 1.39, 0).tint(*[.55 + .7 * t * (1 + .12 * np.sin(k * 2.3)) for t in tint]))
    for h in (.35, 1.4, 2.4): d.append(rbox(lw - .06, .13, .03, 'wood', .006, (3, 1, 1)).move(lw / 2, h, -.03).tint(.6)); d += [rbox(lw * .8, .045, .006, 'iron', .002, (4, 1, 1)).move(lw * .42, h, .02)] if h != 1.4 else []
    for z in (.02, -.05): d.append(lathe([(0, .05), (.022, .047), (.027, .035), (.018, .02), (.01, 0)][::-1], 'brass', 14).rx(90 if z > 0 else -90).move(lw - .07, 1.05, z))
    d.append(rbox(.07, .16, .01, 'iron', .003).move(lw - .07, 1.02, .02))
    for p in d: p.dirty(.35, 3, 9, low=0)
    hinge = W(a, r1 - .035, y); hinge = hinge + W(a + 90, .0, 0)
    rm.props.append(_raw2('door_' + id, d, hinge, -a + 90 + 180, open=-100 if True else 0))
    rm.mark('doorway_' + id, a, mid, 0)
def _raw2(name, parts, pos, yaw, hide=False, **ex):
    for q in parts: q.ry(yaw).move(*pos)
    al = np.concatenate([q.P.reshape(-1, 3) for q in parts]); return dict(name=name, pos=np.asarray(pos, float), yaw=yaw, lo=al.min(0), hi=al.max(0), move=True, lit=True, hide=hide, ex=ex, parts=parts)


def plan_grid(R, y, mat, rects=(), circles=(), up=True, step=.16, **k):
    """Floor cut from a square grid: cells outside R or inside the holes are dropped. Walls hide the ragged rim."""
    L = np.arange(-R - .1, R + .11, step); X = np.unique(np.round(np.r_[[v for v in L if all(abs(v - e) > .04 for r in rects for e in r[:2])], [e for r in rects for e in r[:2]]], 5)); Z = np.unique(np.round(np.r_[[v for v in L if all(abs(v - e) > .04 for r in rects for e in r[2:])], [e for r in rects for e in r[2:]]], 5))
    x, z = np.meshgrid(X, Z, indexing='ij'); F = grid_faces(len(X), len(Z), flip=up); cx, cz = x.ravel()[F].mean(1), z.ravel()[F].mean(1); keep = np.hypot(cx, cz) < R + .1
    for a, b, c, d in rects: keep &= ~((cx > a) & (cx < b) & (cz > c) & (cz < d))
    for a, b, r in circles: keep &= np.hypot(cx - a, cz - b) > r
    V = np.stack([x, np.full_like(x, y), z], 2).reshape(-1, 3); return make(V, F[keep], mat, np.stack([x, -z], 2).reshape(-1, 2), off=False, **k)
HATCH = (-1.8, .45, -2.8, -1.8)
WELL = (-1.15, 1.0)


def kitchen_floor(rm):
    p = plan_grid(3.7, 0, 'flag', [HATCH]); q = p.P.reshape(-1, 3); rr = np.hypot(q[:, 0], q[:, 2]); k = (1 - .45 * np.exp(-np.maximum(3.7 - rr, 0) * 5)) * (1 - .4 * fbm3(q, 1.3, 4, 18)) * (1 - .3 * np.exp(-(q[:, 0] ** 2 + (q[:, 2] - 3) ** 2) * .9)); p.C *= k.reshape(p.P.shape[:2])[..., None]; rm.add(p)
    rm.add(lathe([(0, .012), (.1, .014), (.11, .004), (.44, .004), (.45, .014), (.5, .014), (.51, 0)][::-1], 'iron', 40).dirty(.4))   # iron plate where the clockwork weight used to land
    for k in range(6): rm.add(rbox(.05, .012, .3, 'iron', .004).move(0, .008, .28).ry(k * 60))
    x0, x1, z0, z1 = HATCH
    for cx, cz, w, d in (((x0 + x1) / 2, z0 - .05, x1 - x0 + .2, .1), ((x0 + x1) / 2, z1 + .05, x1 - x0 + .2, .1), (x0 - .05, (z0 + z1) / 2, .1, 1), (x1 + .05, (z0 + z1) / 2, .1, 1)): rm.add(rbox(w, .09, d, 'stone', .012, (max(1, int(w / .3)), 1, max(1, int(d / .3))), 2).warp(.003, 8).move(cx, -.03, cz).tint(.8).dirty(.4))
    g = lambda *s: np.concatenate([quad(*v) for v in s]); c = plan_grid(3.7, 0, 'flag', [HATCH], step=.62); rm.col('stone', c)


def stair(i):
    """Worn stone flight from storey i to i+1, hugging the wall, with its soffit and iron rail. Also the boxed upper part."""
    g = Room('stair_' + UP[i]); y0, y1 = FLOOR[UP[i]], FLOOR[UP[i + 1]]; Ra, Rb = RAD[UP[i]], RAD[UP[i + 1]]; th = theta(i); n = 20; da = RAMP / n; rise = 3.6 / n
    rin = lambda t: Ra + (Rb - Ra) * t - STAIR_W
    for k in range(1, n + 1):
        t = (k - .5) / n; a0, a1 = (k - 1) * da, k * da; y = y0 + k * rise; ro = (Ra if y - y0 < CEIL else Rb) + .03; ri = rin(t) - .03; nose = np.degrees(.022 / ((ri + ro) / 2))
        if k == n: continue                                                            # the last riser is the landing edge itself
        prof = [(a0 - nose * .2, y - rise - .02), (a0 - nose * .2, y - .05), (a0 - nose, y - .04), (a0 - nose * 1.05, y - .02), (a0 - nose * .8, y - .005), (a0 - nose * .2, y), (a0 + da * .4, y), (a1 + nose * .3, y)]
        rs = np.linspace(ri, ro, 8); r_ = np.random.default_rng(i * 31 + k); dip = .011 + .008 * r_.random(); c = .42 + .1 * r_.random()
        G = np.array([[W(th + a, r, yy - (dip * np.exp(-((((r - ri) / (ro - ri)) - c) / .26) ** 2) * (yy > y - .045) * (1 if j < 7 else .5))) for r in rs] for j, (a, yy) in enumerate(prof)])
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G, axis=0), axis=2).mean(1))]; uv = np.stack(np.meshgrid(s + k * .31, rs + k * .17, indexing='ij'), 2)
        p = surf(G, 'stone', uv, flip=True, angle=40, off=False); q = p.P.reshape(-1, 3); rr = np.hypot(q[:, 0], q[:, 2]); u = (rr - ri) / (ro - ri); p.C *= ((.62 + .5 * np.exp(-((u - c) / .3) ** 2)) * (1 - .3 * fbm3(q, 2.3, 3, 4))).reshape(p.P.shape[:2])[..., None]
        end = make(np.array([G[j, 0] for j in range(8)] + [W(th + a1 + nose * .3, ri, y - rise - .02)]), [[8, j + 1, j] for j in range(7)], 'stone', np.array([[a * .05, yy] for a, yy in prof] + [[a1 * .05, y - rise - .02]])).tint(.7)
        g.add(p, end)
    # soffit, side and top riser
    T = np.linspace(0, 1, 41); under = lambda t: max(y0, y0 + 3.6 * t - .2); rows = np.array([[W(th + t * RAMP, r, under(t)) for r in np.linspace(rin(t), Ra + .02, 6)] for t in T]); g.add(surf(rows, 'plaster', flip=False).tint(.75).dirty(.5, 1.6, 3))
    side = np.array([[W(th + t * RAMP, rin(t) , yy) for yy in (under(t), max(y0, y0 + 3.6 * t - .1), y0 + np.floor(t * n * .9999) * rise + .02)] for t in np.linspace(0, .9999, 81)]); g.add(surf(side, 'plaster', flip=True).tint(.7).dirty(.5, 2, 3))
    e = th + RAMP; g.add(patch(W(e, rin(1), y1 - .3), W(e, Rb + .03, y1 - .3), W(e, Rb + .03, y1), W(e, rin(1), y1), 'stone', 5, 3).flip().tint(.7))
    # rail on the open side: every other step has an upright, a flat bar runs on top
    yr = lambda t: y0 + 3.6 * t + .18 + .88; cut = y0 + CEIL - .02; pts = []
    for k in range(1, n):
        for f_ in ((.25, .75) if k % 2 else (.5,)):
            t = (k - 1 + f_) / n; b, top = y0 + k * rise - .01, min(yr(t), y0 + CEIL + (.0 if yr(t) > cut else 0)); p = W(th + t * RAMP, rin(t) + .05)
            if top - b > .12: g.add(tube([p + [0, b, 0], p + [0, (b + top) / 2, 0], p + [0, top, 0]], .0095, 'iron', 7, caps=False).dirty(.3, 5), lathe([(.024, 0), (.02, .01), (.01, .02)], 'iron', 8).move(*(p + [0, b + .005, 0])))
    tt = [t for t in np.linspace(.012, 1, 60) if yr(t) < cut]; h = [W(th + t * RAMP, rin(t) + .05, yr(t)) for t in tt]; s0 = h[0]; f = W(th - 90 + 0, .0); curl = [s0 + W(th - 90, .05 + .03 * k, -.02 * k * k) for k in (2, 1)]
    g.add(tube(np.array([curl[0] - [0, .05, 0], *curl, *h]), .021, 'iron', 10, flat=.7).dirty(.35, 4)); p = W(th - 2.2, rin(0) + .05); g.add(tube([p + [0, y0, 0], p + [0, y0 + .5, 0], p + [0, y0 + .96, 0]], .018, 'iron', 10), lathe([(0, -.04), (.03, -.025), (.038, 0), (.03, .025), (0, .04)], 'brass', 16).move(*(p + [0, y0 + 1.09, 0])))
    # collision: a smooth ramp through the middle of the steps, the underside, and the rail as a thin wall
    L = [(-da / 2, y0)] + [(a, y0 + rise * a / da + rise / 2) for a in np.linspace(0, RAMP - da / 2, 20)] + [(RAMP, y1)]; A, B = [W(th + a, Ra + .02, y) for a, y in L], [W(th + a, rin(max(0, a) / RAMP), y) for a, y in L]; g.col('stone', strip(A, B))
    U = [(a, under(a / RAMP)) for a in np.linspace(0, RAMP, 14)]; g.col('stone', strip([W(th + a, rin(a / RAMP), y) for a, y in U], [W(th + a, Ra + .02, y) for a, y in U])); g.col('stone', strip([W(th + a, rin(a / RAMP), under(a / RAMP)) for a in np.linspace(0, RAMP, 14)], [W(th + a, rin(a / RAMP), y0 + 3.6 * a / RAMP) for a in np.linspace(0, RAMP, 14)]))
    rl = [(a, rin(a / RAMP) + .05) for a in np.linspace(2, RAMP, 20)]; w = strip([W(th + a, r, y0 + 3.6 * a / RAMP) for a, r in rl], [W(th + a, r, min(y1 - .3, y0 + 3.6 * a / RAMP + 1.05)) for a, r in rl]); g.col('iron', np.concatenate([w, w[:, ::-1]]))
    well(g, i); return g


def well(g, i):
    """Inside of the boxed stairwell above the ceiling of storey i."""
    up, Rb, y1 = UP[i + 1], RAD[UP[i + 1]], FLOOR[UP[i + 1]]; a0, a1 = theta(i) + HOLE0, theta(i) + RAMP; lamp = up == 'lamp'; top = y1 + (CEIL + .26 if not lamp else 0); Ri = Rb - STAIR_W
    g.add(cyl_wall(Rb, y1 - .34, top if not lamp else y1 + .02, 'plaster', a0=a0, a1=a1, lump=.005).tint(.8).dirty(.5, 1.2, 9)); g.add(sector(Rb, RAD[UP[i]] + .02, a0, a1, y1 - .34, 'plaster', up=False, nr=2).tint(.6))
    bot = y1 - .3; fas = 'planks' if not lamp else 'metalpaint'; T = (.62, .55, .46) if not lamp else (.34, .31, .28)
    p = cyl_wall(Ri, bot, top if not lamp else y1, fas, a0=a0, a1=a1, inward=True, lump=0, da=4, dy=.3); g.add((p if lamp else p.uvrot()).tint(*T).dirty(.45, 1.5, 7))
    g.add(sector(Ri - .1, Ri, a0, a1, bot, 'wood', up=False, nr=2).tint(.6))                       # lower lip
    e0, e1 = W(a0, Ri - .1), W(a0, Rb + .03); v = lambda p, h: p + [0, h, 0]; t_ = top if not lamp else y1
    q = patch(v(e0, bot), v(e1, bot), v(e1, t_), v(e0, t_), fas, 5, 10 if not lamp else 2).tint(*T).dirty(.45, 1.5, 7); g.add(q if lamp else q.uvrot())
    if not lamp: g.add(sector(Ri, Rb + .03, a0, a1, top, 'planks', up=False, uvr=23 + 41 * (i + 2)).tint(.4).dirty(.4)); g.col('stone', col_ring(Rb, y1 - .3, y1 + CEIL, a0, a1, 12)); g.col('wood', col_sector(Ri, Rb, a0, a1, y1 + CEIL)[:, ::-1])


def cellar():
    """Black brick, warm dirt, an open well, and a wooden stair under the hatch."""
    rm = Room('cellar'); y, c = -4.5, -.9; R = 3.7; x0, x1, z0, z1 = HATCH
    w = cyl_wall(R, y, c + .02, 'brick', lump=.02); q = w.P.reshape(-1, 3); k = (1 - .5 * np.exp(-np.maximum(q[:, 1] - y, 0) * 2.2)) * (1 - .45 * fbm3(q, .9, 4, 21)); w.C *= (.75 * k).reshape(w.P.shape[:2])[..., None]; rm.add(w)
    f = plan_grid(R, y, 'tower_dirt', circles=[(*WELL, .86)]); f.bend(lambda p: p + np.c_[p[:, 0] * 0, (fbm3(p, .9, 3, 4) - .5) * .09 * np.clip((np.hypot(p[:, 0] - WELL[0], p[:, 2] - WELL[1]) - 1) * 2, 0, 1), p[:, 0] * 0]); rm.add(f.dirty(.4, 1.1))
    hole = (x0, 1.62, z0, -1.32); rm.add(plan_grid(R, c, 'brick', [hole], up=False).tint(.5).dirty(.5))
    far = [(x1, 0), (1.62, c)]                                                       # sloping throat of the hatch
    P = lambda x, yy, z: np.array([x, yy, z])
    rm.add(patch(P(x0, c, z1 + .0), P(x0, c, z0), P(x0, 0, z0), P(x0, 0, z1), 'stone', 4, 4), patch(P(x0, c, z0), P(1.62, c, z0), P(x1, 0, z0), P(x0, 0, z0), 'stone', 8, 4), patch(P(1.62, c, hole[3]), P(x0, c, hole[3]), P(x0, 0, z1), P(x1, 0, z1), 'stone', 8, 4), patch(P(1.62, c, z0), P(1.62, c, hole[3]), P(x1, 0, z1), P(x1, 0, z0), 'stone', 4, 4))
    for z in (-1.1, .25, 1.6, 2.75): L = 2 * np.sqrt(R * R - z * z) - .02; rm.add(rbox(L, .2, .16, 'wood', .012, (10, 1, 1), 2).warp(.008, 2, 3).move(0, c - .1, z).tint(.42).dirty(.4))
    # well
    wx, wz = WELL; rm.add(lathe([(.99, -.1), (.985, .36), (.96, .43), (.9, .455), (.8, .45), (.755, .41), (.75, .3), (.75, -3.6)], 'stone', 48).bend(lambda p: p + np.c_[noise3(p, 5, 1) - .5, noise3(p, 5, 2) - .5, noise3(p, 5, 3) - .5] * .03).move(wx, y, wz).tint(.55).dirty(.5, 2)); rm.add(lathe([(0, 0), (.76, 0)][::-1], 'wellwater', 32).move(wx, y - 3.1, wz))
    for k in range(9): a = k * 40 + 7; rm.add(put([rbox(.012, .012, .5, 'iron', .003)], at=(wx + .74 * np.sin(np.radians(a)), y - .4 - k * .28, wz - .74 * np.cos(np.radians(a))), yaw=-a)) if False else None
    path, ln = hatch_path(); d = np.gradient(path, axis=0); hd = np.stack([d[:, 0], d[:, 2]], 1); hd /= np.linalg.norm(hd, axis=1, keepdims=True); nr = np.stack([-hd[:, 1], hd[:, 0]], 1)
    s = np.r_[0, np.cumsum(np.hypot(d[1:, 0], d[1:, 2]))]; ys = path[:, 1]; n = 22
    for k in range(1, n):
        yy = -k * 4.5 / n; j = np.argmin(np.abs(ys - (yy + .1))); p = path[j]; yaw = np.degrees(np.arctan2(hd[j, 0], hd[j, 1])); r_ = np.random.default_rng(k); rm.add(rbox(.96, .045, .27, 'wood', .008, (4, 1, 1), 2).warp(.006, 4, k).bend(lambda v: v - np.c_[v[:, 0] * 0, .008 * np.exp(-(v[:, 0] / .22) ** 2) * (v[:, 1] > 0), v[:, 0] * 0]).rz(r_.normal() * .7).ry(yaw).move(p[0], yy, p[2]).tint(.62 + .2 * r_.random()).dirty(.4, 3, k))
    for sd in (-.5, .5):
        C = path + np.c_[nr[:, 0] * sd, np.zeros(len(path)), nr[:, 1] * sd]; G = np.stack([C + np.c_[nr[:, 0] * o, np.full(len(C), h), nr[:, 1] * o] for o, h in ((-.022, -.27), (.022, -.27), (.022, .04), (-.022, .04), (-.022, -.27))], 1); G[..., 1] = np.maximum(G[..., 1], y); rm.add(surf(G[::2], 'wood', flip=False, angle=30).tint(.55).dirty(.4))
        for j in (int(len(C) * .45), int(len(C) * .7)): h = C[j, 1] - y - .1; rm.add(rbox(.1, h, .1, 'wood', .008, (1, 4, 1)).move(C[j, 0], y + h / 2, C[j, 2]).tint(.5).dirty(.4))
    hr = path + np.c_[nr[:, 0] * .47, np.full(len(path), .95), nr[:, 1] * .47]; lowr = hr[hr[:, 1] < c - .05]; rm.add(tube(lowr[::3], .022, 'wood', 8).tint(.7))
    for j in range(len(path) - 1, 0, -34):
        if hr[j, 1] < c - .05: q = hr[j]; rm.add(tube([q - [0, 1.0, 0], q - [0, .5, 0], q], .018, 'wood', 7).tint(.6))
    # collision
    A, B = path + np.c_[nr[:, 0] * .5, np.zeros(len(path)), nr[:, 1] * .5], path - np.c_[nr[:, 0] * .5, np.zeros(len(path)), nr[:, 1] * .5]; rm.col('wood', strip(B[::4], A[::4]), strip(A[::4] - [0, .25, 0], B[::4] - [0, .25, 0]))
    hs = [h for h in range(0, len(path), 6) if path[h, 1] < c - .2]
    for sd in (.49, -.49): E = path + np.c_[nr[:, 0] * sd, np.zeros(len(path)), nr[:, 1] * sd]; E = E[hs]; t = strip(E, E + [0, 1, 0]); rm.col('wood', t, t[:, ::-1]) if sd > 0 or True else None
    rm.col('stone', col_wall(R, y, c, [])); rm.col('dirt', plan_grid(R, y, 'tower_dirt', circles=[(*WELL, .9)], step=.4)); rm.col('stone', plan_grid(R, c, 'brick', [hole], up=False, step=.6))
    for v in range(4): pass
    rm.col('stone', quad(P(x0, c, z1), P(x0, c, z0), P(x0, 0, z0), P(x0, 0, z1)), quad(P(x0, c, z0), P(1.62, c, z0), P(x1, 0, z0), P(x0, 0, z0)), quad(P(1.62, c, hole[3]), P(x0, c, hole[3]), P(x0, 0, z1), P(x1, 0, z1)), quad(P(1.62, c, z0), P(1.62, c, hole[3]), P(x1, 0, z1), P(x1, 0, z0)))
    wr = np.array([W(a, .97) for a in np.linspace(0, 360, 17)]) + [wx, y, wz]; wi = np.array([W(a, .75) for a in np.linspace(0, 360, 17)]) + [wx, y, wz]; U = np.array([0, .45, 0]); rm.col('stone', strip(wr + U, wr), strip(wi + U, wr + U), strip(wi - [0, 3.5, 0], wi + U)); wt = strip(wr, wr + U)
    rm.mark('hatch_top', at=(x0 - .1, 4.5, -2.3), yaw=-90); rm.mark('hatch_bottom', at=(path[-1, 0], 0, path[-1, 2] + .3)); rm.mark('well', at=(wx, .45, wz)); rm.mark('room_cellar', at=(0, 0, 0)); return rm


def hatch_path():
    """Centre line of the cellar stair, from the hatch to the dirt: points every few centimetres."""
    st = np.linspace(0, 1.8, 40); a = np.linspace(0, 71.4, 90)[1:]; L = np.radians(a) * 2.8; p = [np.stack([-1.8 + st, -.95 * st, np.full(40, -2.3)], 1), np.stack([2.8 * np.sin(np.radians(a)), -1.71 - 2.79 * L / L[-1], .5 - 2.8 * np.cos(np.radians(a))], 1)]; q = np.concatenate(p); return q, None
