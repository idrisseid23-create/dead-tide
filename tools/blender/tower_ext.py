"""Outside of the tower, the gallery (balcony) and the lantern with its lens. Tower space, y=0 at the kitchen floor."""
from tower_kit import *
from tower_shell import _raw, _raw2, window, rail_ring, col_ring, col_sector, col_wall, strip, quad
LY = FLOOR['lamp']; GR = .0                                                       # lamp room floor; gallery grating sits flush with it
DOOR_A = 270.                                                                     # the glass door to the balcony faces west
IRON_T, RUST_T = (.34, .33, .31), (.48, .2, .13)


def build():
    return dict(exterior=exterior(), gallery=gallery(), roof=roof(), lamp=lamp_room())


def exterior():
    g = Room('exterior'); top = LY - .55; holes = []
    for id in UP[:6]:
        for a in WIN[id]: holes.append((a, .5, FLOOR[id] + WIN_Y - .03, FLOOR[id] + WIN_Y + WIN_H + .04))
    holes.append((180, .74, 0, 2.97))
    w = cyl_wall(outer, -.6, top, 'towerwall', holes, inward=False, da=4.2, dy=.5, lump=.03, out_r=4.0, lines=(0,)); y = w.P[..., 1]; a = np.degrees(np.arctan2(w.P[..., 0], -w.P[..., 2])) % 360
    m = a.max(1) - a.min(1) > 180; a[m] = np.where(a[m] < 180, a[m] + 360, a[m]); w.Q = np.stack([a / 360, (y + .6) / (top + .6)], 2); w.Q[..., 0] = np.clip(w.Q[..., 0], 0, 1); g.add(w)     # seam faces clamp at the north side
    for id in UP[:6]:
        for a_ in WIN[id]:
            y0 = FLOOR[id] + WIN_Y; R = RAD[id]; ro = outer(y0 + .6); gz = min(R + .5, outer(y0 + .65 - 0) - .17); gz = min(R + .5, outer(FLOOR[id] + 1.7) - .17); z = lambda yy, x=.5: np.sqrt(outer(yy) ** 2 - x * x); ps = []
            yb, yt = y0 - .03, y0 + WIN_H + .04; I = [(-.45, y0), (.45, y0), (.45, y0 + 1.3), (-.45, y0 + 1.3)]; O = [(-.5, yb), (.5, yb), (.5, yt), (-.5, yt)]; i3, o3 = [np.array([x, yy, -gz - .03]) for x, yy in I], [np.array([x, yy, -z(yy)]) for x, yy in O]
            ps += [patch(o3[1], i3[1], i3[2], o3[2], 'stone', 2, 5).flip(), patch(i3[0], o3[0], o3[3], i3[3], 'stone', 2, 5).flip(), patch(i3[3], o3[3], o3[2], i3[2], 'stone', 2, 4)]
            d = ro - gz + .07; ps.append(rbox(1.16, .09, d + .04, 'stone', .014, (6, 1, 2), 2).warp(.006, 5).rx(-4).move(0, y0 - .05, -gz - d / 2)); ps.append(rbox(1.3, .2, .1, 'stone', .016, (5, 1, 1), 2).warp(.006, 4).move(0, yt + .1, -ro - .0))
            for p in ps: p.tint(.95).dirty(.5, 2, 3); p.ry(-a_)
            for p in ps: p.N = corner_normals(p.P, 40)
            g.add(ps); k = patch([.45, y0, -gz + .02], [-.45, y0, -gz + .02], [-.45, y0 + 1.3, -gz + .02], [.45, y0 + 1.3, -gz + .02], 'glow_window', off=False); k.U = (k.L - k.L.reshape(-1, 2).min(0)) / np.array([.9, 1.3]); k.ry(-a_); k.C *= 0; k.C[..., 0] = UP.index(id) / 8; g.winback = getattr(g, 'winback', []) + [k]
    g.props.append(_raw('window_glow', g.winback, (0, 0, 0), 0)); g.props[-1]['lit'] = False
    # plinth, string courses, cornice
    g.add(lathe([(4.86, -.7), (4.83, .18), (4.78, .26), (4.62, .33), (4.5, .36)], 'stone', 96, a0=191, a1=529).tint(1.0).dirty(.5, 1.2).warp(.012, 3))
    for yy in (7.2, 14.4): r = outer(yy); g.add(lathe([(r - .02, yy - .13), (r + .05, yy - .1), (r + .07, yy - .02), (r + .06, yy + .03), (r - .02, yy + .1)], 'towerwall', 96).dirty(.5))
    r = outer(top); g.add(lathe([(r - .02, top - .5), (r + .05, top - .46), (r + .06, top - .38), (r + .0, top - .33)], 'towerwall', 96).dirty(.5)); g.add(lathe([(r - .02, top - .06), (r + .1, top), (r + .16, top + .12), (r + .17, LY - .2), (r + .1, LY - .16), (3.0, LY - .14), (2.6, LY - .14)], 'stone', 96).tint(.9).dirty(.6, 1.3))
    door_case(g)
    # collision: outer skin with a doorway
    ys = np.linspace(-.6, top, 8); ang = [*np.linspace(180 + 9.4, 540 - 9.4, 40)]
    for y0, y1 in zip(ys[:-1], ys[1:]): g.col('stone', strip([W(v, outer(y1), y1) for v in ang], [W(v, outer(y0), y0) for v in ang]))
    dr = [180 - 9.4, 180 + 9.4]; g.col('stone', strip([W(v, outer(top), top) for v in dr], [W(v, outer(2.97), 2.97) for v in dr])); ri = 3.66
    for s in (-1, 1): q = quad([s * .74, 0, ri], [s * .74, 0, 4.46], [s * .74, 2.97, 4.4], [s * .74, 2.97, ri]); g.col('stone', q, q[:, ::-1])
    g.col('stone', quad([-.74, 2.97, ri], [.74, 2.97, ri], [.74, 2.97, 4.4], [-.74, 2.97, 4.4]), quad([-.8, 0, 3.4], [-.8, 0, 5.9], [.8, 0, 5.9], [.8, 0, 3.4])); pl = [(4.84, -.6), (4.8, .3), (4.4, .34)]
    an2 = np.linspace(192, 528, 36)
    for (ra, ya), (rb, yb) in zip(pl[:-1], pl[1:]): g.col('stone', strip([W(v, rb, yb) for v in an2], [W(v, ra, ya) for v in an2]))
    return g


def door_case(g):
    """Granite surround, worn threshold, and the lamp over the door. The leaf itself belongs to the kitchen."""
    P = []; z0 = 4.44
    for s in (-1, 1):
        for k in range(6): h = 2.97 / 6; w = .3 if k % 2 else .22; P.append(rbox(w, h - .012, .46, 'stone', .02, (2, 3, 2), 2).warp(.008, 4, k).move(s * (.74 + w / 2 - .02), h * (k + .5), z0 - .08).tint(.9 + .2 * (k % 2)))
        P.append(patch([s * .74, 0, 3.66], [s * .74, 0, z0 - .2], [s * .74, 2.97, z0 - .2], [s * .74, 2.97, 3.66], 'stone', 5, 12)) ; P[-1] = P[-1] if s < 0 else P[-1].flip()
    P.append(rbox(2.15, .34, .52, 'stone', .025, (8, 2, 2), 2).warp(.008, 3).move(0, 3.14, z0 - .06)); P.append(patch([-.74, 2.97, 3.66], [.74, 2.97, 3.66], [.74, 2.97, z0], [-.74, 2.97, z0], 'stone', 5, 4)); P.append(rbox(2.3, .07, .62, 'stone', .02, (8, 1, 2), 2).move(0, 3.345, z0 - .02).rx(1.0))
    for z, w, d, h in ((3.98, 1.5, .78, .06), (4.95, 2.1, 1.1, .05)): P.append(rbox(w, .22, d, 'stone', .02, (10, 1, 6), 2).bend(lambda v, w=w: v - np.c_[v[:, 0] * 0, .016 * np.exp(-(v[:, 0] / .33) ** 2) * (v[:, 1] > 0), v[:, 0] * 0]).warp(.004, 4).move(0, -.11 + (0 if z < 4.5 else -.02), z))
    for p in P: p.dirty(.5, 1.7, 3, low=0)
    g.add(P); B = [tube(smooth_path([[0, 3.62, 4.42], [0, 3.72, 4.62], [0, 3.66, 4.8]], 6), .016, 'iron', 8), cyl(.07, .03, 'iron', 16).rx(90).move(0, 3.62, 4.42), lathe([(.16, 0), (.15, .02), (.08, .06), (.045, .1), (.045, .13), (0, .13)], 'metalpaint', 24).tint(.2, .24, .22).move(0, 3.56, 4.8), lathe([(.145, .018), (.07, .055), (.0, .06)][::-1], 'metalpaint', 24, inward=True).tint(.8).move(0, 3.56, 4.8)]
    for k in range(6): B.append(tube([W(k * 60, .066, 3.57) + [0, 0, 4.8], W(k * 60, .07, 3.5) + [0, 0, 4.8], W(k * 60, .03, 3.43) + [0, 0, 4.8]], .003, 'iron', 5))
    g.add(B); g.props.append(_raw('door_lamp', [lathe([(0, -.09), (.03, -.08), (.042, -.05), (.035, -.01), (.02, .02)], 'glow_bulb', 14).move(0, 3.55, 4.8)], (0, 0, 0), 0)); g.props[-1]['lit'] = False; g.mark('door_lamp_pos', at=(0, 3.5, 4.8)); g.mark('front_step', at=(0, 0, 5.3), yaw=0)


def gallery():
    g = Room('gallery'); y = LY; r0, r1 = 3.0, 4.1
    ring = lambda r, w, h, yy, n=96, m='iron': lathe([(r - w / 2, yy - h), (r + w / 2, yy - h), (r + w / 2, yy), (r - w / 2, yy), (r - w / 2, yy - h)], m, n, angle=20)
    g.add(lathe([(2.70, y - .15), (3.03, y - .15), (3.03, y + .004), (2.7, y + .004)], 'metalpaint', 96, angle=20).tint(.3, .28, .26).dirty(.5))
    gr = []                                                                       # real bars, so the drop shows between them
    for k in range(23): r = r0 + .045 + k * .046; gr.append(lathe([(r + .0045, y - .03), (r + .0045, y), (r - .0045, y), (r - .0045, y - .03)], 'iron', 64, angle=20))
    for k in range(112): a = k * 360 / 112; b = box12(.007, .012, r1 - r0); b.mat = 'iron'; gr.append(put([b], a, (r0 + r1) / 2, y - .004))
    gr = group(gr)
    g.props.append(_raw('grating', gr, (0, 0, 0), 0)); g.props[-1]['lit'] = False
    g.add(ring(r1, .05, .12, y + .012), ring(r0 + .012, .03, .1, y)); [g.add(put([rbox(.05, .05, r1 - r0, 'iron', .004)], k * 15 + 7.5, (r0 + r1) / 2, y - .056)) for k in range(24)]
    for k in range(24):                                                          # forged brackets
        a = k * 15 + 7.5; p = [(r1 - .04, y - .09), (r1 - .2, y - .2), (3.72, y - .5), (3.5, y - .95)]; c = smooth_path([W(a, *q) for q in p], 5); g.add(tube(c, .024, 'iron', 7), tube(smooth_path([W(a, 3.5, y - .12), W(a, 3.46, y - .5), W(a, 3.46, y - 1.02)], 4), .026, 'iron', 6)); s = np.linspace(0, 1.6 * TAU, 20); g.add(tube(np.array([W(a, 3.62 + .075 * (1 - t / 14) * np.cos(t), y - .26 + .075 * (1 - t / 14) * np.sin(t)) for t in s]), .009, 'iron', 5, caps=False))
    rl = r1 - .04
    for k in range(24):
        p = W(k * 15, rl, y); g.add(tube([p - [0, .1, 0], p + [0, .5, 0], p + [0, 1.1, 0]], .016, 'iron', 8), lathe([(.045, 0), (.04, .012), (.024, .03), (.018, .05)], 'iron', 10).move(*p), lathe([(0, -.035), (.026, -.02), (.032, 0), (.026, .02), (0, .034)], 'iron', 10).move(*(p + [0, 1.1, 0])))
    for h, r in ((1.1, .024), (.74, .011), (.4, .011)): g.add(tube(arc(rl, 0, 360, y + h, 97), r, 'iron', 8, caps=False, closed=True))
    for p in g.static: p.dirty(.35, 2, 4)
    # hinged brass mirror that rides the rail: pivot on the tower axis, flap pivot at the rail
    arm = [tube(smooth_path([W(0, rl + .02, 1.1), W(0, rl + .09, 1.02), W(0, rl + .1, .8)], 4), .018, 'brass', 8), tube([W(0, rl - .05, 1.1), W(0, rl, 1.1), W(0, rl + .05, 1.1)], .034, 'brass', 12), rbox(.9, .03, .03, 'brass', .006).move(0, .8, -(rl + .1))]
    g.props.append(_raw2('balcony_mirror', [p.move(0, y, 0) for p in arm], (0, y, 0), 0)); fl = [rbox(.86, .62, .012, 'mirror', .004, (1, 1, 1)).move(0, .33, 0)] + [rbox(w, h, .03, 'brass', .006, (2, 2, 1)).move(x, yy, 0) for x, yy, w, h in ((0, .02, .92, .04), (0, .64, .92, .04), (-.44, .33, .04, .6), (.44, .33, .04, .6))] + [rbox(.84, .6, .008, 'brass', .002).move(0, .33, .012)]
    g.props.append(_raw2('balcony_mirror_flap', fl, (0, y + .8, -(rl + .1)), 0, parent='balcony_mirror')); [p.update(lit=False) for p in g.props]
    g.col('iron', col_sector(2.62, r1 + .02, 0, 360, y, 40), col_sector(2.62, r1 + .02, 0, 360, y - .06, 40)[:, ::-1]); g.col('iron', col_ring(rl, y, y + 1.12, n=40))
    for n, a in (('n', 0), ('e', 90), ('s', 180), ('w', 270)): g.mark('balcony_' + n, a, 3.5, y)
    g.mark('wick', 0, 3.75, y, yaw=0); return g


def roof():
    g = Room('roof'); y = LY; n = 16; pr = [(2.9, 3.68), (3.02, 3.7), (3.06, 3.78), (3.02, 3.85), (2.86, 3.86), (2.55, 4.06), (2.05, 4.4), (1.5, 4.72), (.95, 4.98), (.5, 5.16), (.3, 5.3), (.24, 5.5)]; t = (.3, .29, .28)
    g.add(lathe([(r, y + h) for r, h in pr], 'metalpaint', 96, angle=30).tint(*t).dirty(.6, 1.1, 3)); g.add(lathe([(2.6, y + 3.66), (2.9, y + 3.68)], 'metalpaint', 64).tint(*t))
    for k in range(n): a = k * 360 / n; g.add(tube(smooth_path([W(a, r + .004, y + h + .012) for r, h in pr[4:-1]], 3), .022, 'metalpaint', 6).tint(*t).dirty(.5))
    g.add(lathe([(.24, y + 5.46), (.3, y + 5.5), (.3, y + 5.54), (.2, y + 5.58), (.2, y + 5.64), (.3, y + 5.72), (.36, y + 5.88), (.34, y + 6.04), (.24, y + 6.18), (.1, y + 6.25), (.04, y + 6.3)], 'metalpaint', 40).tint(*t).dirty(.5)); g.add(tube([[0, y + 6.2, 0], [0, y + 7, 0], [0, y + 8, 0]], np.array([.02, .014, .005]), 'iron', 8))
    vane = [tube([[0, 0, 0], [0, .09, 0], [0, .18, 0]], .022, 'iron', 8), rbox(.9, .012, .012, 'iron', .003).move(0, .12, 0), extrude([(-.45, -.1), (-.16, -.03), (-.16, .03), (-.45, .12), (-.4, .0)], .006, 'iron', .001).move(0, .12, 0), extrude([(.58, 0), (.42, .06), (.42, -.06)], .006, 'iron', .001).move(0, .12, 0)]; g.props.append(_raw2('weather_vane', vane, (0, y + 7.0, 0), 0)); g.props[-1]['lit'] = False
    for k in range(8): a = k * 45 + 22.5; g.add(tube([W(a, 3.02, y + 3.76), W(a, 3.1, y + 3.74), W(a, 3.14, y + 3.66)], .016, 'iron', 6))
    g.col('iron', *[strip([W(a, rb, y + hb) for a in np.linspace(0, 360, 17)], [W(a, ra, y + ha) for a in np.linspace(0, 360, 17)]) for (ra, ha), (rb, hb) in zip([(3.02, 3.72), (2.05, 4.4)], [(2.05, 4.4), (0, 5.3)])]); return g


def lamp_room():
    """Lantern: iron floor, low wall, eight curved panes, ribbed ceiling, and the stair hole with its rail."""
    rm = Room('lamp'); R, y = 2.6, LY; th = theta(6); a0, a1 = th - 130, th - LAND; Rc = R - STAIR_W - .1; W_T, R_T = (.56, .58, .54), (.4, .17, .13)
    for p in (sector(.5, Rc, 0, 360, y, 'iron'), sector(Rc, R + .12, a1, a0 + 360, y, 'iron')): rm.add(p.tint(1.1).dirty(.5, 1.5)); 
    for a in np.arange(0, 360, 22.5):                                            # floor plates: raised seams and rivets
        inh = any(a0 - 1 < a + s < a1 + 1 for s in (0, 360)); r1 = Rc if inh else R; rm.add(put([rbox(.05, .01, r1 - 1.0, 'iron', .003, (1, 1, 3))], a, (1.0 + r1) / 2, y + .004)); [rm.add(lathe([(.011, 0), (.009, .006), (0, .009)], 'iron', 8).move(*W(a + d, r, y))) for r in np.arange(1.1, r1 - .04, .14) for d in (.0,)]
    rm.add(lathe([(.98, y), (.98, y + .012), (1.02, y + .012), (1.02, y)][::-1], 'iron', 64)); rm.col('iron', col_sector(.5, Rc, 0, 360, y), col_sector(Rc, R + .1, a1, a0 + 360, y))
    rm.add(lathe([(Rc + .1, y - .3), (Rc + .1, y + .05), (Rc + .04, y + .06), (Rc - .02, y + .05), (Rc - .03, y)][::1], 'iron', 40, a0=a0, a1=a1)); rm.add(*rail_ring(Rc + .03, y + .04, .98, posts=8, a0=a0, a1=a1)); rm.col('iron', col_ring(Rc + .03, y, y + 1.02, a0, a1, 12))
    p0, p1 = W(a0, Rc + .03, y), W(a0, R - .05, y); rm.add(tube([p0 + [0, 1.02, 0], (p0 + p1) / 2 + [0, 1.02, 0], p1 + [0, 1.02, 0]], .02, 'iron', 8), tube([p0 + [0, .53, 0], (p0 + p1) / 2 + [0, .53, 0], p1 + [0, .53, 0]], .009, 'iron', 6), put([rbox(.05, .07, R - Rc, 'iron', .006)], a0, (R + Rc) / 2, y + .02)); q = quad(p0, p1, p1 + [0, 1, 0], p0 + [0, 1, 0]); rm.col('iron', q, q[:, ::-1])
    # low wall, with a gap for the balcony door
    dg = np.degrees(np.arcsin(.5 / R)); s0, s1 = DOOR_A + dg, DOOR_A - dg + 360; H = .62
    mw = cyl_wall(R, y, y + H, 'metalpaint', a0=s0, a1=s1, lump=0, dy=.15).tint(*W_T).dirty(.55, 1.6, 4, low=y); rm.add(mw); rm.add(lathe([(R - .05, y + H - .03), (R - .055, y + H), (R - .04, y + H + .02), (R + .12, y + H + .02), (R + .125, y + H - .02)][::-1], 'metalpaint', 90, a0=s0, a1=s1, angle=30).tint(*W_T).dirty(.5)); rm.add(cyl_wall(R + .1, y, y + H, 'metalpaint', a0=s0, a1=s1, inward=False, lump=0, dy=.15).tint(*R_T).dirty(.6, 1.5, 6, low=y))
    for a in np.arange(0, 360, 22.5):
        if abs((a - DOOR_A + 180) % 360 - 180) > 15: rm.add(put([rbox(.06, H - .04, .02, 'metalpaint', .004, (1, 3, 1)).tint(*W_T), *[lathe([(.01, 0), (.008, .005), (0, .008)], 'metalpaint', 7).rx(90).move(0, h, .01).tint(.5) for h in (-.24, -.12, 0, .12, .24)]], a, R - .008, y + H / 2))
    # standards between the panes
    T0, T1 = y + H, y + 3.64
    for k in range(8):
        a = k * 45 + 22.5; rm.add(put([rbox(.055, T1 - T0, .1, 'metalpaint', .01, (1, 10, 1), 2).tint(*W_T).dirty(.5, 2, 3), rbox(.1, T1 - T0, .018, 'metalpaint', .004, (1, 10, 1)).move(0, 0, .03).tint(*W_T).dirty(.5, 2, 3)], a, R + .03, (T0 + T1) / 2))
    rm.add(lathe([(R - .05, T1 - .03), (R - .05, T1 + .05), (R + .1, T1 + .05), (R + .1, T1 - .03), (R - .05, T1 - .03)][::-1], 'metalpaint', 90, angle=30).tint(*W_T).dirty(.5))
    for k in range(8):
        c = k * 45; d = 22.5 - .65; half = 5 if k == 6 else 0; spans = [(c - d, c + d, T0 + .015, T1 - .02)] if k != 6 else [(c - d, c - dg - .6, T0 + .015, T1 - .02), (c + dg + .6, c + d, T0 + .015, T1 - .02), (c - dg + .6, c + dg - .6, y + 2.24, T1 - .02)]; gl = []
        for u0, u1, v0, v1 in spans:
            A = np.radians(np.linspace(u0, u1, max(3, int((u1 - u0) / 4) + 1))); V = np.linspace(v0, v1, 2); G = np.array([[[(R + .035) * np.sin(t), v, -(R + .035) * np.cos(t)] for v in V] for t in A]); p = surf(G, 'paneglass', flip=False, off=False); p.U = np.stack([(np.degrees(np.broadcast_to(A[:, None], (len(A), 2))) - c + 22.5) / 45, (np.broadcast_to(V, (len(A), 2)) - y - H) / 3.0], 2).reshape(-1, 2)[grid_tri(len(A), 2)]; gl.append(p)
        for p in gl: p.C *= 0; p.C[..., 0] = k / 8
        rm.props.append(_raw(f'pane_{k}', gl, (0, 0, 0), 0)); rm.props[-1]['lit'] = False; rm.mark(f'pane_{k}_in', c, R - .45, 0); rm.mark(f'pane_{k}_out', c, R + .55, 0)
    balcony_door(rm, W_T, R_T, dg)
    # ceiling: sheet iron cone with ribs, a vent ring over the lens
    rm.add(lathe([(R + .02, y + 3.68), (1.9, y + 4.1), (1.1, y + 4.42), (.55, y + 4.52), (.5, y + 4.6), (.42, y + 4.9), (0, y + 4.95)], 'metalpaint', 72, inward=True, angle=30).tint(*W_T).dirty(.7, 1.2, 5))
    for k in range(16): rm.add(tube(smooth_path([W(k * 22.5, r, y + h) for r, h in ((2.58, 3.67), (1.9, 4.08), (1.1, 4.4), (.56, 4.5))], 4), .025, 'metalpaint', 6, flat=.6).tint(*W_T).dirty(.5))
    rm.add(torus(.56, .035, 'metalpaint', 40, 8).move(0, y + 4.5, 0).tint(*W_T))
    hh = [(0, 360)]; w = [v for v in np.linspace(s0, s1, 42)]; rm.col('iron', strip([W(v, R, y + H) for v in w], [W(v, R, y) for v in w]), strip([W(v, R + .1, y) for v in w], [W(v, R + .1, y + H) for v in w])); rm.col('glass', strip([W(v, R + .03, T1) for v in w], [W(v, R + .03, y + H) for v in w]), strip([W(v, R + .04, y + H) for v in w], [W(v, R + .04, T1) for v in w])); dw = [s1 - 360, s0]; dg_ = strip([W(v, R + .03, T1) for v in dw], [W(v, R + .03, y + 2.24) for v in dw]); rm.col('glass', dg_, dg_[:, ::-1]); cl = np.linspace(0, 360, 17); rm.col('iron', strip([W(v, .1, y + 4.5) for v in cl], [W(v, R, y + 3.66) for v in cl]))
    rm.mark('centre_lamp', at=(0, 0, 0)); rm.mark('landing_lamp', th - 11, R - .55, 0); rm.mark('balcony_door_in', DOOR_A, 2.1, 0); rm.mark('balcony_door_out', DOOR_A, 3.5, 0); return rm


def grid_tri(nu, nv): return tris(grid_faces(nu, nv))


def balcony_door(rm, wt, rt, dg):
    y = LY; hw = .5; z = -np.sqrt(2.6 ** 2 - hw * hw); f = []
    for s in (-1, 1): f.append(rbox(.07, 2.26, .12, 'metalpaint', .01, (1, 7, 1), 2).move(s * (hw + .01), 1.13, 0))
    f += [rbox(1.1, .07, .12, 'metalpaint', .01, (3, 1, 1), 2).move(0, 2.23, 0), rbox(1.0, .04, .16, 'iron', .008, (3, 1, 1)).move(0, .012, 0)]
    for p in f: p.tint(*wt).dirty(.5, 2)
    rm.add(*put(f, DOOR_A, -z + .03, y)); d = []; w = .93; fr = ((w / 2, .03, w, .06), (w / 2, .66, w, .09), (w / 2, 2.14, w, .07), (.035, 1.08, .07, 2.12), (w - .035, 1.08, .07, 2.12))
    for x, yy, ww, hh in fr: d.append(rbox(ww, hh, .045, 'metalpaint', .008, (max(1, int(ww / .3)), max(1, int(hh / .3)), 1), 2).move(x, yy + .02, 0))
    d.append(rbox(w - .1, .6, .012, 'metalpaint', .003, (3, 2, 1)).move(w / 2, .36, 0))
    for p in d: p.tint(*wt).dirty(.55, 2, 3, low=0)
    gl = patch([.07, .72, 0], [w - .07, .72, 0], [w - .07, 2.12, 0], [.07, 2.12, 0], 'paneglass', off=False); gl.C *= 0; gl.C[..., 0] = 6 / 8; gl.U = gl.L / np.array([1.6, 3.]) ; d.append(gl)
    for s in (-1, 1): d += [tube(smooth_path([[w - .06, 1.0, s * .024], [w - .06, 1.0, s * .07], [w - .1, 1.0, s * .085], [w - .19, 1.0, s * .08]], 5), .011, 'brass', 8), cyl(.028, .012, 'brass', 16).rx(90 * s).move(w - .06, 1.0, s * .024)]
    rm.props.append(_raw2('balcony_door', d, W(DOOR_A, -z + .03, y) + rot('y', -DOOR_A) @ np.array([-w / 2, 0, 0]), -DOOR_A, hinge=1))
