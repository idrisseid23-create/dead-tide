"""Everything you can touch in the lighthouse. Each maker returns Parts in its own frame: front +z, y up, standing on y=0.
fill(rooms) places them. Merged props keep a named node; movers stay objects of their own."""
from tower_kit import *
from tower_atlas import rect
ENAMEL, GREEN, GREY, BLACK, CREAM = (.72, .74, .7), (.1, .2, .17), (.34, .36, .36), (.1, .1, .105), (.6, .58, .48)


# ---------- small kit ----------
def pic(name, w, h, sub=None, mat='atlas', nu=2):
    """A picture from the prop sheet on a flat card facing +z, centred."""
    p = patch([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], mat, nu, 2, off=False, tile=1); u0, v0, u1, v1 = rect(name, sub); k = p.L / np.array([w, h]); k = k - k.reshape(-1, 2).min(0); p.U = np.stack([u0 + (u1 - u0) * k[..., 0], v0 + (v1 - v0) * k[..., 1]], 2); return p
def on_cyl(p, R, a=0):
    """Bends a flat card (in xy, facing +z) on to the inside of a round wall of radius R at angle a."""
    q = p.P.reshape(-1, 3); t = np.radians(a) + q[:, 0] / R; rr = R - q[:, 2]; p.P = np.stack([rr * np.sin(t), q[:, 1], -rr * np.cos(t)], 1).reshape(p.P.shape); p.N = corner_normals(p.P, 50); return p
def box(w, h, d, m='wood', b=.006, s=(1, 1, 1), seg=1, grain=None): return rbox(w, h, d, m, b, s, seg, grain)
def bolt(x, y, z, r=.008, m='iron'): return lathe([(0, r * .7), (r * .7, r * .6), (r, 0)][::-1], m, 7).rx(90).move(x, y, z)
def bar(p, q, r, m='iron', seg=8, n=2): return tube(np.linspace(np.array(p, float), np.array(q, float), n + 1), r, m, seg)
def leg(p, q, r0, r1, m='wood', seg=9): t = np.linspace(0, 1, 6); return tube(np.array(p, float) + (np.array(q, float) - np.array(p, float)) * t[:, None], r0 + (r1 - r0) * t + .004 * np.sin(t * np.pi * 2), m, seg)
def knob(r, m='brass'): return lathe([(0, r * 1.3), (r * .8, r * 1.2), (r, r * .8), (r * .75, r * .35), (r * .45, 0)][::-1], m, 14).rx(90)
def panel_door(w, h, m='wood', t=.022):
    f = .055; return [box(f, h, t, m, .004, (1, 3, 1)).move(-w / 2 + f / 2, 0, 0), box(f, h, t, m, .004, (1, 3, 1)).move(w / 2 - f / 2, 0, 0), *[box(w - 2 * f, f, t, m, .004, (2, 1, 1)).move(0, s * (h / 2 - f / 2), 0) for s in (-1, 1)], box(w - 2 * f + .01, h - 2 * f + .01, t * .5, m, .003, (2, 2, 1))]
def pull(w=.09): return [tube(smooth_path([[-w / 2, 0, 0], [-w / 2, 0, .022], [0, -.006, .03], [w / 2, 0, .022], [w / 2, 0, 0]], 4), .0045, 'brass', 7)]
def jar(r, h, m='glassjar', lid='metalpaint', c=(.3, .3, .3)): return [lathe([(0, 0), (r * .95, 0), (r, .008), (r, h * .8), (r * .75, h * .92), (r * .75, h)], m, 18), lathe([(r * .8, h), (r * .8, h + .018), (r * .7, h + .022), (0, h + .022)], lid, 18).tint(*c)]
def tin(r, h, c, label=None): o = [lathe([(0, 0), (r, 0), (r + .002, .004), (r, .008), (r, h - .008), (r + .002, h - .004), (r, h), (r - .006, h), (r - .007, h - .006), (0, h - .006)], 'metalpaint', 22).tint(*c).dirty(.5, 8, 2)]; o += [wrap(pic('labels', r * 2.1, h * .64, (label * .25, 0, label * .25 + .25, 1), nu=9).move(0, h * .5, 0), r + .0015)] if label is not None else []; return o
def wrap(p, R):
    """Bends a card on to the outside of a tin of radius R, facing +z."""
    q = p.P.reshape(-1, 3); t = q[:, 0] / R; p.P = np.stack([R * np.sin(t), q[:, 1], R * np.cos(t)], 1).reshape(p.P.shape); p.N = corner_normals(p.P, 60); return p
def book(w, h, t, c, m='fabric'): return [box(w, h, .004, m, .0015).move(0, 0, t / 2).tint(*c), box(w, h, .004, m, .0015).move(0, 0, -t / 2).tint(*c), box(.005, h, t, m, .002).move(-w / 2, 0, 0).tint(*c), box(w - .012, h - .014, t - .004, 'plaster', .001).tint(.75, .68, .52)]


def chair(seed=0):
    """Kitchen chair: saddled seat, splayed legs, five spindles, bent top rail."""
    r = np.random.default_rng(seed); s = extrude(rrect(.42, .40, .07, 4), .036, 'wood', .008).rx(-90).move(0, .44, 0); s.bend(lambda p: p - np.c_[p[:, 0] * 0, .012 * np.exp(-((np.abs(p[:, 0]) - .09) / .09) ** 2 - ((p[:, 2] + .02) / .13) ** 2) * (p[:, 1] > .44), p[:, 0] * 0]); o = [s]
    L = [(.15, .15), (-.15, .15), (.14, -.15), (-.14, -.15)]; foot = [(x * 1.28, z * 1.3) for x, z in L]
    for (x, z), (fx, fz) in zip(L, foot): o.append(tube(np.array([[x, .43, z], [x * 1.06, .33, z * 1.07], [x * 1.13, .22, z * 1.15], [x * 1.2, .1, z * 1.22], [fx, 0, fz]]), np.array([.013, .019, .021, .017, .012]), 'wood', 9))
    m = lambda a, b, h: np.array([(a[0] + (b[0] - a[0]) * 0) * (1.28 - .28 * h / .43), h, a[1] * (1.3 - .3 * h / .43)]); P = [m(l, l, .2) for l in L]
    for i, j in ((0, 2), (1, 3)): o.append(tube(np.linspace(P[i], P[j], 5), np.array([.008, .012, .014, .012, .008]), 'wood', 8))
    o.append(tube(np.linspace((P[0] + P[2]) / 2, (P[1] + P[3]) / 2, 5), np.array([.008, .012, .014, .012, .008]), 'wood', 8))
    top = lambda x: np.array([x, .88 - .1 * x * x * 4, -.245 + .9 * x * x])
    for x in (-.165, .165): o.append(tube(smooth_path([[x * .95, .44, -.165], [x * 1.02, .62, -.195], top(x * 1.08) + [0, .03, 0]], 5), np.linspace(.015, .011, 11), 'wood', 9))
    for x in (-.1, -.05, 0, .05, .1): o.append(tube(smooth_path([[x * .9, .45, -.172], [x, .66, -.215], top(x)], 4), .0065, 'wood', 7))
    X = np.linspace(-.21, .21, 11); C = np.array([top(x) for x in X]); G = np.stack([C + [0, h, d] for h, d in ((-.032, .008), (-.032, -.008), (-.02, -.012), (.028, -.012), (.04, -.005), (.04, .005), (.028, .011), (-.02, .012), (-.032, .008))], 1); rail = surf(G, 'wood', flip=True, angle=40); o += [rail, box(.006, .06, .02, 'wood', .003).move(-.21, top(-.21)[1] + .004, top(-.21)[2]), box(.006, .06, .02, 'wood', .003).move(.21, top(.21)[1] + .004, top(.21)[2])]
    c = .62 + .2 * r.random(); return [p.tint(c, c * .96, c * .9).dirty(.35, 5, seed) for p in o]


def stove():
    """Black iron range: fire door with slits, oven, hot plates, brass rail, flue. Front is +z."""
    o = [box(.96, .6, .58, 'iron', .012, (4, 3, 2), 2).move(0, .48, 0), box(1.02, .035, .66, 'iron', .01, (4, 1, 3), 2).move(0, .8, .01), box(1.0, .03, .62, 'iron', .008, (3, 1, 2)).move(0, .185, .005), box(1.0, .16, .02, 'iron', .006, (4, 1, 1)).move(0, .9, -.3)]
    for x in (-.4, .4):
        for z in (-.22, .22): o.append(tube(smooth_path([[x, .18, z], [x * 1.09, .11, z * 1.1], [x * 1.04, .04, z * 1.05], [x * 1.13, .012, z * 1.16]], 4), np.linspace(.032, .019, 13), 'iron', 9))
    for x, r in ((-.24, .12), (.06, .1), (.3, .085)): o += [torus(r, .006, 'iron', 30, 6).move(x, .818, .04), lathe([(0, .822), (r - .012, .822), (r - .008, .816)][::-1], 'iron', 30).move(x, 0, .04), bar([x - .018, .827, .04], [x + .018, .827, .04], .005)]
    o += [*[q.move(.2, .5, .3) for q in (box(.4, .4, .022, 'iron', .008, (2, 2, 1), 2), box(.32, .32, .012, 'iron', .005).move(0, 0, .014))], box(.34, .09, .02, 'iron', .006, (2, 1, 1)).move(-.25, .275, .3), knob(.016, 'brass').move(-.25, .275, .31)]; o += [q.move(.2, .655, .318) for q in pull(.2)]
    for x in (-.44, -.06): o.append(box(.02, .36, .03, 'iron', .004).move(x, .53, .3))      # fire door frame
    for y in (.36, .7): o.append(box(.4, .02, .03, 'iron', .004).move(-.25, y, .3))
    o += [bar([-.46, .76, .38], [.46, .76, .38], .011, 'brass', 10, 6), *[tube(smooth_path([[x, .76, .38], [x, .755, .35], [x, .74, .3]], 3), .008, 'brass', 7) for x in (-.43, .43)], bolt(-.43, .76, .391, .014, 'brass'), bolt(.43, .76, .391, .014, 'brass')]
    o += [lathe([(.1, .815), (.1, .84), (.082, .86), (.076, .9)], 'iron', 24).move(.0, 0, -.2), tube([[0, .88, -.2], [0, 1.4, -.2], [0, 1.95, -.2], [0, 2.38, -.2]], .07, 'iron', 20), tube(smooth_path([[0, 2.36, -.2], [0, 2.52, -.215], [0, 2.6, -.3], [0, 2.62, -.44], [0, 2.62, -.6]], 5), .07, 'iron', 20), *[torus(.074, .007, 'iron', 24, 6).move(0, y, -.2) for y in (.92, 1.66, 2.36)], lathe([(.07, 0), (.12, .004), (.12, .012), (.07, .016)], 'iron', 24).rx(90).move(0, 2.62, -.43)]
    return [p.dirty(.3, 3, 3, low=0) for p in o]
def stove_door():
    """Hinged on its left edge (x=0). Slits let the fire show."""
    o = [box(.06, .3, .018, 'iron', .004, (1, 2, 1)).move(.03, 0, 0), box(.06, .3, .018, 'iron', .004, (1, 2, 1)).move(.32, 0, 0)]
    for k, y in enumerate(np.linspace(-.135, .135, 6)): o.append(box(.26, .03 if k in (0, 5) else .026, .016, 'iron', .004, (2, 1, 1)).move(.175, y, 0))
    return o + [tube(smooth_path([[.325, .02, .008], [.325, .02, .045], [.325, -.02, .06], [.325, -.07, .058]], 4), .007, 'iron', 8), bar([-.006, -.13, 0], [-.006, .13, 0], .009)]
def coals():
    """What burns behind the door."""
    r = np.random.default_rng(3); o = []
    for k in range(34): p = rbox(*(r.uniform(.035, .075, 3)), 'glow_coal', .01).warp(.012, 12, k).ry(r.uniform(0, 360)).rx(r.uniform(-40, 40)).move(r.uniform(-.15, .15), .05 + r.uniform(0, .09), r.uniform(-.1, .1)); p.C *= r.uniform(.25, 1); o.append(p)
    back = patch([-.19, 0, -.14], [.19, 0, -.14], [.19, .34, -.14], [-.19, .34, -.14], 'glow_coal', 4, 5); q = back.P[..., 1]; back.C *= (.34 * np.exp(-q * 6))[..., None]; return o + [back]
def kettle(): b = lathe([(0, 0), (.1, 0), (.112, .012), (.115, .05), (.1, .1), (.07, .13), (.045, .14), (.045, .146), (.02, .155), (.008, .17), (.012, .18), (0, .188)], 'iron', 26); return [b, tube(smooth_path([[.1, .05, 0], [.15, .07, 0], [.17, .12, 0], [.2, .15, 0]], 4), np.linspace(.022, .011, 13), 'iron', 10), tube(smooth_path([[-.075, .12, 0], [-.085, .2, 0], [0, .245, 0], [.085, .2, 0], [.075, .12, 0]], 5), .006, 'iron', 7)]
def pot(): return [lathe([(0, .004), (.125, 0), (.135, .01), (.14, .15), (.148, .155), (.146, .162), (.132, .16), (.13, .1), (.0, .1)], 'metalpaint', 30).tint(.2, .23, .28).dirty(.5, 6), lathe([(0, .118), (.131, .118)][::-1], 'fabric', 24).tint(.16, .09, .05), *[tube(smooth_path([[s * .135, .13, -.03], [s * .175, .135, -.02], [s * .175, .135, .02], [s * .135, .13, .03]], 4), .006, 'iron', 7) for s in (-1, 1)], tube(smooth_path([[.02, .1, 0], [.07, .2, .01], [.14, .3, .02], [.15, .31, .02]], 4), .005, 'metalpaint', 7).tint(.5)]
def mug(): return [lathe([(0, 0), (.036, 0), (.04, .004), (.041, .08), (.043, .086), (.041, .089), (.0385, .085), (.038, .06), (0, .06)], 'metalpaint', 26).tint(*ENAMEL).dirty(.4, 14), lathe([(0, .068), (.0378, .068)][::-1], 'glasswet', 20).tint(.05, .025, .012), tube(smooth_path([[.04, .07, 0], [.066, .07, 0], [.07, .045, 0], [.056, .02, 0], [.039, .018, 0]], 5), .0045, 'metalpaint', 8).tint(*ENAMEL)]


def table_():
    """Deal table under a draped oilcloth."""
    w, d, h = 1.25, .82, .74; o = [box(w, .032, d, 'wood', .006, (4, 1, 3)).move(0, h, 0), *[box(w - .16, .09, .022, 'wood', .003, (3, 1, 1)).move(0, h - .06, s * (d / 2 - .07)) for s in (-1, 1)], *[box(.022, .09, d - .16, 'wood', .003, (1, 1, 2)).move(s * (w / 2 - .07), h - .06, 0) for s in (-1, 1)]]
    pr = [(0, 0), (.02, 0), (.024, .02), (.018, .05), (.026, .09), (.03, .2), (.034, .34), (.028, .4), (.036, .43), (.03, .46), (.034, .5)]
    for x in (-1, 1):
        for z in (-1, 1): p = (x * (w / 2 - .07), z * (d / 2 - .07)); o += [lathe(pr, 'wood', 14).move(p[0], 0, p[1]), box(.066, .25, .066, 'wood', .005).move(p[0], .615, p[1])]
    for p in o: p.tint(.75).dirty(.35, 3, 2, low=0)
    hang = .2; s, t = np.linspace(-w / 2 - hang, w / 2 + hang, 53), np.linspace(-d / 2 - hang, d / 2 + hang, 41); S, T = np.meshgrid(s, t, indexing='ij'); hw, hd = w / 2 + .006, d / 2 + .006; ox, oz = np.maximum(np.abs(S) - hw, 0), np.maximum(np.abs(T) - hd, 0); ov = np.hypot(ox, oz); along = np.where(ox > oz, T, S); fold = np.sin(along * 17 + np.sin(along * 5) * 2) * .5 + np.sin(along * 31 + 1) * .25
    out = .012 + ov * .1 + ov * fold * .16; dx, dz = np.where(ov > 0, ox / np.maximum(ov, 1e-6), 0) * np.sign(S), np.where(ov > 0, oz / np.maximum(ov, 1e-6), 0) * np.sign(T); e = ov > 0
    G = np.stack([np.clip(S, -hw, hw) + e * dx * out, h + .0185 + .0012 * np.sin(S * 11) * np.sin(T * 9) - ov * .985, np.clip(T, -hd, hd) + e * dz * out], 2); c = cloth(G[:, ::-1], 'oilcloth', .0016); c.U = c.U * .93; o.append(c.dirty(.35, 2.2, 6)); return o


def sink():
    """White glazed trough on brick piers, brass tap, drainer with plates."""
    w, d, h = .78, .5, .24; W2 = (.66, .67, .62); o = []; t = .03
    o += [box(w, h, t, 'metalpaint', .01, (4, 2, 1), 2).move(0, .76, d / 2), box(w, h, t, 'metalpaint', .01, (4, 2, 1), 2).move(0, .76, -d / 2), *[box(t, h, d, 'metalpaint', .01, (1, 2, 3), 2).move(s * w / 2, .76, 0) for s in (-1, 1)], box(w, t, d, 'metalpaint', .01, (4, 1, 3), 2).move(0, .655, 0), lathe([(0, .002), (.022, .002), (.026, .006), (.03, 0)][::-1], 'brass', 16).move(0, .67, 0)]
    for p in o: p.tint(*W2).dirty(.55, 4, 3)
    for s in (-1, 1): o.append(box(.2, .64, .42, 'brick', .01, (1, 3, 2)).move(s * .3, .32, -.02).tint(.8).dirty(.4, 2, 2, low=0))
    o += [tube(smooth_path([[0, .9, -.3], [0, 1.0, -.29], [0, 1.03, -.22], [0, 1.02, -.14], [0, .98, -.12]], 5), .012, 'brass', 10), lathe([(.018, 0), (.018, .03), (.012, .04), (.012, .07)], 'brass', 12).move(0, .97, -.28), *[bar([-.035 * np.cos(a), 1.045, -.28 - .035 * np.sin(a)], [.035 * np.cos(a), 1.045, -.28 + .035 * np.sin(a)], .005, 'brass') for a in (0, np.pi / 2)], tube(smooth_path([[0, .64, 0], [0, .5, 0], [.03, .42, -.02], [.0, .36, -.1], [0, .36, -.35]], 4), .022, 'iron', 10)]
    for k in range(6): o.append(box(.42, .018, .07, 'wood', .004, (2, 1, 1)).move(.64, .875 - .0, -.2 + k * .078).tint(.9))
    o += [box(.03, .05, .48, 'wood', .004).move(.5, .845, 0), box(.03, .05, .48, 'wood', .004).move(.82, .845, 0), leg([.8, .84, .18], [.8, 0, .18], .02, .018), leg([.8, .84, -.18], [.8, 0, -.18], .02, .018)]
    for k in range(5): o.append(lathe([(0, 0), (.06, 0), (.07, .004), (.115, .016), (.118, .019), (.11, .018), (.07, .008), (0, .007)], 'metalpaint', 28).move(.66 + .004 * (k % 2), .886 + k * .008, -.03).tint(.66, .68, .66).dirty(.3, 8, k))
    return o


def dresser():
    """Painted dresser with plate shelves. The left drawer is a separate object."""
    w, d, T = .96, .44, (.34, .38, .33); o = [box(w, .03, d + .03, 'wood', .008, (3, 1, 2), 2).move(0, .86, .01), box(w - .02, .84, .02, 'metalpaint', .003, (3, 3, 1)).move(0, .42, -d / 2 + .012), *[box(.022, .84, d, 'metalpaint', .003, (1, 3, 2)).move(s * (w / 2 - .012), .42, 0) for s in (-1, 0, 1)], box(w - .03, .06, .03, 'metalpaint', .004, (3, 1, 1)).move(0, .03, d / 2 - .03), box(w - .03, .02, d - .03, 'wood', .003).move(0, .62, 0), box(w - .03, .02, d - .03, 'wood', .003).move(0, .07, 0)]
    for s in (-1, 1): o += [q.move(s * .235, .34, d / 2) for q in (*panel_door(.45, .52, 'metalpaint'), knob(.014).move(-s * .18, .03, .011))]
    o += [box(.45, .18, .02, 'metalpaint', .005, (2, 1, 1)).move(.235, .735, d / 2)]; o += [q.move(.235, .745, d / 2 + .01) for q in pull()]; top = .875
    o += [box(.022, 1.0, .2, 'metalpaint', .003, (1, 4, 1)).move(s * (w / 2 - .012), top + .5, -d / 2 + .11) for s in (-1, 1)]; o.append(box(w - .03, 1.0, .012, 'metalpaint', .002, (3, 4, 1)).move(0, top + .5, -d / 2 + .012)); o.append(box(w + .04, .05, .25, 'metalpaint', .01, (3, 1, 1), 2).move(0, top + 1.02, -d / 2 + .12))
    for y in (.34, .68): o += [box(w - .04, .02, .2, 'metalpaint', .003, (3, 1, 1)).move(0, top + y, -d / 2 + .11), box(w - .04, .035, .01, 'metalpaint', .003, (3, 1, 1)).move(0, top + y + .012, -d / 2 + .205)]
    for p in o: p.C = np.where((np.array([p.mat == 'metalpaint'])), p.C * T, p.C); p.dirty(.45, 2.5, 3, low=0)
    for k in range(4): o.append(lathe([(0, 0), (.06, 0), (.07, .004), (.108, .016), (.11, .019), (.07, .009), (0, .007)], 'metalpaint', 26).rx(78).move(-.33 + k * .22, top + .35 + .115, -d / 2 + .06).tint(.6, .63, .62).dirty(.35, 8, k))
    for k, (r, h, c, l) in enumerate(((.045, .11, (.5, .2, .14), 1), (.05, .15, (.3, .36, .34), 2), (.038, .09, (.5, .47, .38), 1), (.05, .13, (.25, .3, .32), None))): o += [q.ry(-10 + 13 * k).move(-.32 + k * .2, top + .69, -d / 2 + .12) for q in tin(r, h, c, l)]
    for k in range(3): o += [q.move(-.3 + k * .13, top, -.06 - .05 * (k % 2)) for q in jar(.045, .13, c=(.3, .2, .15))]
    o += [q.move(.25, top, -.05) for q in lantern()]; return o
def drawer(): return [box(.44, .18, .02, 'metalpaint', .005, (2, 1, 1)).tint(.34, .38, .33).dirty(.4, 4), *[box(.012, .13, .36, 'wood', .002).move(s * .2, -.01, -.19) for s in (-1, 1)], box(.4, .01, .36, 'wood', .002).move(0, -.07, -.19), box(.4, .13, .012, 'wood', .002).move(0, -.01, -.37), *[q.move(0, .01, .01) for q in pull()], box(.13, .035, .085, 'metalpaint', .004).move(.05, -.045, -.12).tint(.12), box(.02, .02, .2, 'iron', .003).ry(20).move(-.1, -.055, -.18)]
def lantern(): return [lathe([(0, 0), (.07, 0), (.075, .01), (.075, .045), (.055, .055), (.03, .065), (.03, .075), (.05, .08)], 'metalpaint', 22).tint(.16, .19, .17), lathe([(.046, .08), (.056, .12), (.05, .18), (.036, .21)], 'glassjar', 20), lathe([(.04, .21), (.046, .22), (.04, .24), (.03, .26), (.035, .27), (0, .285)], 'metalpaint', 20).tint(.16, .19, .17), *[tube(smooth_path([[s * .07, .05, 0], [s * .078, .14, 0], [s * .05, .22, 0]], 4), .004, 'iron', 6) for s in (-1, 1)], tube(smooth_path([[-.06, .2, 0], [-.05, .3, 0], [0, .34, 0], [.05, .3, 0], [.06, .2, 0]], 5), .003, 'iron', 6)]


def cradle():
    """Charging cradle for the black flashlight: board, two sprung clips, contact plate, cloth-covered wire."""
    return [box(.16, .3, .022, 'wood', .006, (1, 2, 1), 2).tint(.7), *[tube(smooth_path([[-.045, y, .02], [-.05, y, .06], [-.034, y, .092], [-.03, y, .1]], 4), .006, 'brass', 7, flat=.5) for y in (-.06, .08)], *[tube(smooth_path([[.045, y, .02], [.05, y, .06], [.034, y, .092], [.03, y, .1]], 4), .006, 'brass', 7, flat=.5) for y in (-.06, .08)], *[box(.1, .03, .01, 'brass', .003).move(0, y, .015) for y in (-.06, .08)], box(.08, .035, .06, 'metalpaint', .006).tint(.1).move(0, -.13, .04), tube(smooth_path([[.03, -.13, .03], [.09, -.16, .02], [.07, -.24, .01], [.05, -.34, .006], [.05, -.55, .005]], 5), .0045, 'fabric', 7).tint(.25, .2, .16), *[bolt(x, y, .012, .006, 'brass') for x in (-.06, .06) for y in (-.13, .13)]]
def speaking(h0, h1, mouth=1.42):
    """Brass tube up the wall with a flared mouthpiece and a whistle plug on a chain."""
    o = [bar([0, h0, 0], [0, h1, 0], .017, 'brass', 12, 8), *[box(.07, .03, .012, 'brass', .003).move(0, y, -.012) for y in np.arange(h0 + .25, h1 - .1, .85)]]
    return o + [tube(smooth_path([[0, mouth - .14, 0], [0, mouth - .06, .02], [0, mouth - .01, .06]], 4), .019, 'brass', 12), lathe([(.018, 0), (.02, .02), (.03, .045), (.052, .065), (.056, .068), (.052, .07), (.028, .05), (.014, .02)], 'brass', 26).rx(62).move(0, mouth - .01, .055), chain(smooth_path([[.02, mouth - .05, .05], [.05, mouth - .13, .05], [.07, mouth - .1, .05], [.075, mouth - .07, .05]], 4), 'brass', .014, .0016), lathe([(0, 0), (.014, 0), (.018, .01), (.018, .03), (.008, .04), (.008, .055)], 'brass', 12).move(.078, mouth - .12, .05)]
def hooks(n=4, w=.66):
    o = [box(w, .11, .024, 'wood', .006, (4, 1, 1), 2).tint(.6)]
    for k in range(n): x = (k + .5) / n * w - w / 2; o += [box(.03, .08, .006, 'iron', .002).move(x, 0, .015), tube(smooth_path([[x, .02, .016], [x, .03, .05], [x, .045, .085], [x, .07, .09]], 4), .006, 'iron', 8), tube(smooth_path([[x, -.01, .016], [x, -.045, .035], [x, -.045, .065], [x, -.015, .07]], 4), .006, 'iron', 8), lathe([(0, -.009), (.009, 0), (0, .009)], 'iron', 8).move(x, .072, .09)]
    return [p.dirty(.3, 6) for p in o]
def bulb(L=1.0, shade=True):
    """Pivot at the ceiling hook. Cord, holder, enamel shade. The glass itself is separate (it glows)."""
    o = [tube([[0, 0, 0], [0, -L * .5, 0], [0, -L + .1, 0]], .004, 'fabric', 7).tint(.14, .12, .1), lathe([(.01, -L + .12), (.02, -L + .11), (.022, -L + .06), (.018, -L + .05)][::-1], 'brass', 14)]
    if shade: o += [lathe([(.15, -L - .03), (.145, -L - .01), (.06, -L + .05), (.026, -L + .075), (.02, -L + .1)], 'metalpaint', 34).tint(.15, .2, .17).dirty(.4, 6), lathe([(.149, -L - .03), (.143, -L - .012), (.06, -L + .046), (.02, -L + .065)], 'metalpaint', 34, inward=True).tint(.8, .8, .75)]
    return o
def bulb_glass(L=1.0, y=0): return [lathe([(0, -L - .055), (.018, -L - .05), (.029, -L - .03), (.03, -L - .012), (.022, -L + .012), (.013, -L + .04)], 'glow_bulb', 16)]


# ---------- rooms ----------
def fill(R):
    import tower_props2 as P2
    kitchen(R['kitchen']); P2.workshop(R['workshop']); P2.radio(R['radio']); P2.bunk(R['bunk']); P2.watch(R['watch'])
    import tower_props3 as P3
    P3.service(R['service']); P3.lamp(R['lamp']); P3.cellar(R['cellar'], R['kitchen']); P3.hidden(R)
def light(rm, name, a, r, y, L=1.0, shade=True, dead=False):
    """Hanging lamp: pivot object, glass child, and a mark where the light sits."""
    at = W(a, r, y); rm.prop('bulb_' + name, bulb(L, shade), at=at, yaw=0, move=True, L=L); g = bulb_glass(L); [setattr(q, 'mat', 'glassjar' if dead else q.mat) for q in g]; rm.prop('bulbglass_' + name, g, at=at, yaw=0, move=True, lit=False, parent='bulb_' + name); rm.mark('light_' + name, at=at - [0, L + .02, 0])


def kitchen(rm):
    R = 3.7; rm.prop('stove', stove(), 92, R - .44); s = W(92, R - .44); f = lambda x, y, z: s + rot('y', -92) @ np.array([x, y, z])
    rm.prop('stove_door', stove_door(), at=f(-.425, .53, .318), yaw=-92, move=True); rm.prop('stove_fire', coals(), at=f(-.25, .37, .16), yaw=-92, move=True, lit=False); rm.prop('kettle', kettle(), at=f(.28, .82, .02), yaw=-60, move=True); rm.prop('pot', pot(), at=f(-.24, .824, .04), yaw=-120, move=True); rm.mark('stove_light', at=f(-.25, .5, .5)); rm.mark('stove_warm', at=f(0, 0, .95)); rm.colbox(92, R - .44, 0, (.98, .9, .66), surface='iron')
    tx, tz = .7, -.05; rm.prop('table', table_(), at=(tx, 0, tz), yaw=12); rm.colbox(at=(tx, 0, tz), yaw=12, size=(1.27, .77, .84)); ch = [(.02, .78, 184), (1.28, -.02, 98), (.1, -.72, -4), (-1.2, .06, -82)]
    for k, (x, z, yw) in enumerate(ch): q = rot('y', 12) @ np.array([x * .92, 0, z]); rm.prop(f'chair_{k + 1}', chair(k), at=(tx + q[0], 0, tz + q[2]), yaw=yw + 12, move=True); rm.mark(f'seat_{k + 1}', at=(tx + q[0], .46, tz + q[2]), yaw=yw + 12)
    tt = lambda x, z: np.array([tx, .762, tz]) + rot('y', 12) @ np.array([x, 0, z]); rm.prop('mug', mug(), at=tt(.28, .2), yaw=40, move=True); rm.prop('logbook', open_book('log', .46, .32), at=tt(-.22, .1), yaw=18, move=True); rm.prop('inkwell', [lathe([(0, 0), (.026, 0), (.03, .006), (.03, .026), (.014, .034), (.014, .042), (.01, .042), (.01, .02), (0, .02)], 'glassjar', 16), tube(smooth_path([[.0, .02, 0], [.03, .07, .01], [.07, .13, .02]], 4), .0032, 'wood', 7)], at=tt(.02, .26), yaw=0); rm.prop('tablelamp_plate', [lathe([(0, 0), (.07, 0), (.1, .012), (.1, .016), (.065, .006), (0, .006)], 'metalpaint', 26).tint(*ENAMEL), box(.1, .05, .07, 'plaster', .018, (2, 1, 1), 2).warp(.006, 20).move(0, .03, 0).tint(.5, .3, .15)], at=tt(.38, -.18), yaw=0)
    rm.prop('sink', sink(), 47, R - .42); rm.colbox(47, R - .42, 0, (.84, .9, .55), surface='stone'); rm.prop('dresser', dresser(), 130, R - .28); d = W(130, R - .28) + rot('y', -130) @ np.array([-.235, .735, .222]); rm.prop('drawer', drawer(), at=d, yaw=-130, move=True, slide=.28); rm.colbox(130, R - .28, 0, (.98, .88, .46)); rm.colbox(130, R - .36, .88, (.98, 1.05, .24))
    rm.prop('cradle_kitchen', cradle(), 113, R - .03, 1.4); rm.prop('speaking_tube_kitchen', speaking(.9, 3.56), 107, R - .035); rm.prop('hooks_kitchen', hooks(4), 200, R - .03, 1.72); rm.mark('kitchen_hook', 200, R - .12, 1.7)
    rm.prop('door_rules', [pic('rules', .34, .23), *[bolt(x, y, .001, .004, 'brass') for x in (-.15, .15) for y in (-.1, .1)]], 161, R - .012, 1.62)
    r = np.random.default_rng(4); sc = [lathe([(0, 0), (.1, 0), (.12, .02), (.16, .26), (.165, .27), (.155, .262), (.115, .03), (0, .03)], 'iron', 24), tube(smooth_path([[-.16, .25, 0], [-.1, .36, 0], [.1, .36, 0], [.16, .25, 0]], 5), .005, 'iron', 7)]; sc += [rbox(*r.uniform(.04, .08, 3), 'iron', .008).warp(.01, 14, k).ry(r.uniform(0, 360)).move(r.uniform(-.09, .09), .22 + r.uniform(0, .05), r.uniform(-.09, .09)).tint(.35) for k in range(16)]; rm.prop('coal_scuttle', sc, 74, R - .5)
    rm.prop('broom', [bar([0, .22, 0], [.16, 1.5, -.1], .012, 'wood', 9, 5), *[tube(smooth_path([[.0, .25, 0], [x * .5, .12, z * .5], [x, 0, z]], 3), .006, 'fabric', 5).tint(.3, .22, .13) for x in np.linspace(-.1, .1, 8) for z in (-.02, .02)]], 156, R - .15)
    g = np.meshgrid(np.linspace(-.55, .55, 23), np.linspace(-.35, .35, 15), indexing='ij'); rug = cloth(np.stack([g[0], .012 + .004 * np.sin(g[0] * 14 + g[1] * 9) + .006 * noise3(np.c_[g[0].ravel(), g[1].ravel(), g[0].ravel() * 0], 6).reshape(g[0].shape), -g[1]], 2), 'fabric', .01); rug.C *= (np.array([.5, .32, .28]) * (.6 + .5 * (np.sin(rug.P[..., 2:3] * 55) > 0))); rm.prop('rug', [rug.dirty(.5, 3)], 88, 2.35)
    light(rm, 'kitchen', 84, .86, 3.3, 1.0); rm.mark('kitchen_winch', at=(0, 1.2, .1))
    front_door(rm); trapdoor(rm)


def open_book(pic_name, w, h, cover=(.12, .07, .05)):
    """Book lying open, pages curling up from the spine. Lies flat, top edge towards -z."""
    o = []; n = 11
    for s in (-1, 1):
        x = np.linspace(0, 1, n); y = .006 + .02 * np.sin(np.minimum(1, x * 1.25) * np.pi) ** .8 * (1 - .4 * x) + .004; X = s * x * w / 2; G = np.stack([np.stack([X, y, np.full(n, z)], 1) for z in (h / 2, -h / 2)], 1)
        p = surf(G if s > 0 else G[::-1], 'atlas', off=False, tile=1); u0, v0, u1, v1 = rect(pic_name); q = p.P; p.U = np.stack([u0 + (u1 - u0) * (q[..., 0] / w + .5), v0 + (v1 - v0) * (.5 - q[..., 2] / h)], 2); o.append(p)
        e = np.stack([np.stack([X, y * 0 + .004, np.full(n, h / 2)], 1), np.stack([X, y, np.full(n, h / 2)], 1)], 1); o.append(surf(e if s > 0 else e[::-1], 'plaster', lm=.5).tint(.6, .54, .42)); o.append(box(w / 2 + .012, .005, h + .02, 'fabric', .002).move(s * (w / 4 + .004), .003, 0).tint(*cover)); o.append(box(.004, .018, h, 'plaster', .001).move(s * w / 2, .013, 0).tint(.6, .54, .42))
    return o


def front_door(rm):
    """Black oak, five planks, iron straps, a slot at eye height with a sliding shutter, ring handle, and a bar in iron hooks. Hinge on the east."""
    w, h = 1.3, 2.9; o = []; n = 5; T = (.3, .28, .26); pw = w / n; slot = (1.6, 1.68)
    for k in range(n):
        x = -pw * (k + .5)
        if k == 2: segs = [(0, slot[0]), (slot[1], h)]
        else: segs = [(0, h)]
        for a, b in segs: o.append(rbox(pw - .004, b - a, .062, 'wood', .007, (1, max(1, int((b - a) / .3)), 1), 2, grain='y').uvshift(k * .23, k * .41).warp(.0015, 5, k).move(x, (a + b) / 2, 0).tint(*[t * (.85 + .3 * ((k * 7) % 5) / 5) for t in T]))
    for y in (.32, 1.25, 2.45): o.append(rbox(w - .08, .19, .045, 'wood', .008, (4, 1, 1), 2).move(-w / 2, y, -.053).tint(*T))
    for y in (.32, 1.25, 2.45):                                                  # outside straps, tapering, with square nails
        X = np.linspace(-.02, -w + .07, 12); G = [(X[0], .042), *[(x, .042 - .014 * (i / 11)) for i, x in enumerate(X)]]; poly = [(x, -b) for x, b in G[1:]][::-1] + [(x, b) for x, b in G[1:]]; o.append(extrude(poly[::1], .009, 'iron', .002).move(0, y, .036)); o += [rbox(.022, .022, .014, 'iron', .004).rz(45 * (i % 2)).move(x, y, .042) for i, x in enumerate(np.linspace(-.09, -w + .14, 7))]; o += [bar([0, y - .075, .03], [0, y + .075, .03], .017, 'iron', 10)]
    fx = -pw * 2.5
    for y, hh in ((slot[0] - .018, .03), (slot[1] + .018, .03)): o += [rbox(.3, hh, .02, 'iron', .004).move(fx, y, z) for z in (.036, -.036)]
    o += [rbox(.03, .12, .02, 'iron', .004).move(fx + s * .135, 1.64, z) for s in (-1, 1) for z in (.036, -.036)]
    for z, s in ((.04, 1), (-.082, -1)): o += [lathe([(.05, 0), (.05, .006), (.03, .012), (.014, .016)], 'iron', 20).rx(90 * s).move(-w + .13, 1.05, z)]
    ring = [q for z, s in ((.062, 1), (-.104, -1)) for q in (torus(.055, .009, 'iron', 26, 8).rx(90 - 8 * s).move(0, -.05, z), bar([0, 0, z - s * .02], [0, 0, z + s * .012], .014))]
    o += [rbox(.13, .2, .05, 'iron', .006).move(-w + .1, 1.32, -.09), lathe([(.0, .004), (.012, .004), (.016, 0)][::-1], 'brass', 12).rx(90).move(-w + .13, 1.2, .032)]
    for p in o: p.dirty(.35, 3, 5, low=0)
    hz = 3.74; rm.prop('front_door', o, at=(w / 2, .005, hz), yaw=0, move=True); rm.prop('door_ring', ring, at=(w / 2 - w + .13, 1.055, hz), yaw=0, move=True, parent='front_door'); rm.prop('door_slot', [rbox(.24, .1, .01, 'iron', .003), knob(.012, 'iron').ry(180).move(.08, 0, -.006)], at=(w / 2 + fx, 1.645, hz - .05), yaw=0, move=True, parent='front_door', slide=.24); rm.mark('door_handle', at=(-w / 2 + .13, 1.02, hz - .1)); rm.mark('door_slot_eye', at=(0, 1.64, hz - .35)); rm.mark('door_out', at=(0, 0, 5.2), yaw=0); rm.mark('door_in', at=(0, 0, 2.6), yaw=180)
    fr = [rbox(.2, 3.02, .1, 'wood', .008, (1, 7, 1), 2, grain='y').move(s * (w / 2 + .105), 1.5, hz - .01).tint(*T) for s in (-1, 1)] + [rbox(w + .3, .2, .1, 'wood', .008, (4, 1, 1), 2).move(0, 3.005, hz - .01).tint(*T)]
    fr += [rbox(.05, 2.92, .03, 'wood', .006, (1, 7, 1), grain='y').move(s * (w / 2 - .008), 1.46, hz + .062).tint(*T) for s in (-1, 1)] + [rbox(w, .05, .03, 'wood', .006, (4, 1, 1)).move(0, 2.892, hz + .062).tint(*T), rbox(w + .1, .04, .2, 'iron', .008, (4, 1, 1)).move(0, -.014, hz + .01)]   # stops the leaf shuts against, and an iron sill
    for s in (-1, 1): fr += [rbox(.06, .2, .014, 'iron', .004).move(s * (w / 2 + .12), 1.42, 3.6), tube(smooth_path([[s * (w / 2 + .12), 1.36, 3.6], [s * (w / 2 + .12), 1.33, 3.56], [s * (w / 2 + .12), 1.345, 3.5], [s * (w / 2 + .12), 1.47, 3.485]], 5), .013, 'iron', 9)]
    [p.dirty(.35, 3, 6, low=0) for p in fr]; rm.prop('door_frame', fr, at=(0, 0, 0), yaw=0, move=True); rm.prop('door_bar', [rbox(1.72, .135, .07, 'wood', .012, (6, 1, 1), 2).warp(.003, 4).tint(.55).dirty(.35, 3), *[rbox(.05, .14, .076, 'iron', .004).move(x, 0, 0) for x in (-.7, .7)]], at=(0, 1.43, 3.535), yaw=0, move=True); rm.props[-1]['lit'] = False      # not baked: its shadow would stay on the wall when the bar is off


def trapdoor(rm):
    """Two heavy leaves over the cellar stair, a chain through their rings, and a padlock as big as a fist."""
    from tower_shell import HATCH
    x0, x1, z0, z1 = HATCH; L, d = x1 - x0, (z1 - z0) / 2; cx = (x0 + x1) / 2
    def leaf(s):                                                                   # s=1: hinge on the north edge, opens upwards
        o = []; n = 3
        for k in range(n): o.append(rbox(L - .01, .042, d / n - .004, 'wood', .006, (8, 1, 1), 2).uvshift(.2 * k, .33 * k + s * .2).warp(.0025, 5, k).move(0, -.021, s * d * (k + .5) / n).tint(.55 + .12 * (k % 2)))
        for x in (-.85, 0, .85): o.append(rbox(.14, .04, d - .05, 'wood', .006, (1, 1, 2)).move(x, -.062, s * d / 2).tint(.5))
        for x in (-.8, .8): o += [rbox(.055, .008, d - .03, 'iron', .002, (1, 1, 2)).move(x, .004, s * d / 2), *[lathe([(.011, 0), (.008, .006), (0, .008)], 'iron', 8).move(x, .008, s * z) for z in (.08, .22, .38)], bar([x - .06, .004, 0], [x + .06, .004, 0], .013, 'iron', 9)]
        o += [lathe([(.05, 0), (.05, .004), (.02, .01)], 'iron', 16).move(0, 0, s * (d - .1)), torus(.05, .008, 'iron', 22, 8).rx(8 * s).move(0, .016, s * (d - .1))]
        return [p.dirty(.4, 3, 4) for p in o]
    rm.prop('trapdoor_n', leaf(1), at=(cx, .006, z0), yaw=0, move=True); rm.prop('trapdoor_s', leaf(-1), at=(cx, .006, z1), yaw=0, move=True); m = (z0 + z1) / 2
    path = smooth_path([[-.05, .03, .14], [-.1, .05, .06], [-.02, .045, -.02], [.05, .03, -.1], [.0, .05, -.13], [-.16, .03, -.06], [-.28, .012, .02], [-.42, .012, .1], [-.5, .012, .02], [-.4, .012, -.1], [-.22, .014, -.14], [-.06, .03, -.12]], 6); pl = padlock()
    rm.prop('trapdoor_chain', [chain(path, 'iron', .06, .0068).dirty(.3, 6)], at=(cx, .006, m), yaw=0, move=True); rm.prop('padlock', pl, at=(cx + .07, .03, m + .02), yaw=35, move=True); rm.mark('trapdoor', at=(cx, .1, m)); rm.mark('cellar_door', at=(x0 - .5, 0, m + .1), yaw=-90)
def padlock(): b = extrude(rrect(.085, .095, .02, 4), .036, 'brass', .006).tint(.8, .75, .7); return [p.rx(-84).move(0, .005, 0) for p in (b, tube(smooth_path([[-.028, .04, 0], [-.028, .085, 0], [0, .108, 0], [.028, .085, 0], [.028, .04, 0]], 6), .0085, 'iron', 10), lathe([(.012, 0), (.012, .003), (.004, .004), (0, .002)], 'iron', 12).rx(90).move(0, -.012, .018), pic('plate', .04, .04, (.2, .3, .8, .75)).move(0, .02, .0185))]
