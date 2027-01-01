"""Props of the middle rooms: workshop, radio room, bunk room, watch room."""
from tower_props import *


def ring(rm, name, parts, phi, r, y=0, **k): return rm.prop(name, parts, theta(UP.index(rm.id)) + phi, r, y, **k)
def col(rm, phi, r, y, size, surface='wood'): rm.colbox(theta(UP.index(rm.id)) + phi, r, y, size, surface=surface)


# ---------- workshop ----------
def bench(w=1.75, d=.64, h=.9):
    o = [box(w, .06, .2, 'wood', .008, (6, 1, 1), 2).uvshift(.1 * k, .27 * k).warp(.002, 5, k).move(0, h, -d / 2 + .11 + k * .212).tint(.72 + .08 * (k % 2)) for k in range(3)]; o += [box(w - .04, .16, .035, 'wood', .005, (4, 1, 1)).move(0, h - .1, d / 2 - .03).tint(.65)]
    for x in (-w / 2 + .1, w / 2 - .1):
        for z in (-d / 2 + .08, d / 2 - .08): o.append(box(.09, h - .03, .09, 'wood', .008, (1, 3, 1)).move(x, h / 2 - .015, z).tint(.65))
        o.append(box(.05, .09, d - .1, 'wood', .005).move(x, .2, 0).tint(.6))
    o += [box(w - .15, .03, d - .1, 'wood', .005, (4, 1, 2)).move(0, .25, 0).tint(.5), *[q.move(-.35, h - .09, d / 2 - .012) for q in (box(.5, .12, .02, 'wood', .005).tint(.8), *[v.move(0, 0, .01) for v in pull()])]]
    r = np.random.default_rng(2)                                                   # shavings, offcuts, a toolbox under the top
    o += [box(.42, .2, .22, 'metalpaint', .012, (2, 1, 1), 2).move(.45, .365, .02).tint(.3, .12, .1), box(.44, .03, .24, 'metalpaint', .01).move(.45, .475, .02).tint(.3, .12, .1), tube(smooth_path([[.35, .49, .02], [.36, .53, .02], [.54, .53, .02], [.55, .49, .02]], 4), .008, 'iron', 7)]
    for k in range(7): o.append(box(r.uniform(.1, .3), .03, .06, 'wood', .004).ry(r.uniform(-20, 20)).move(-.35 + r.uniform(-.25, .25), .285 + .03 * (k % 3), r.uniform(-.15, .15)).tint(r.uniform(.5, 1)))
    return [p.dirty(.5, 2.5, 4, low=0) for p in o]
def vice():
    """Cast vice: fixed jaw and base here, sliding jaw and screw are the mover."""
    return [lathe([(0, 0), (.09, 0), (.095, .012), (.07, .03), (.055, .05), (.06, .07), (0, .07)], 'iron', 22), box(.12, .07, .17, 'iron', .012, (1, 1, 2), 2).move(0, .1, -.03), box(.15, .075, .045, 'iron', .01, (1, 1, 1), 2).move(0, .165, -.005), box(.15, .03, .012, 'metalpaint', .003).move(0, .187, .022).tint(.5), box(.08, .03, .09, 'iron', .008).move(0, .215, -.06)]
def vice_jaw(): return [box(.15, .11, .045, 'iron', .01, (1, 1, 1), 2).move(0, .155, 0), box(.15, .03, .012, 'metalpaint', .003).move(0, .187, -.028).tint(.5), box(.05, .045, .2, 'iron', .006).move(0, .105, -.05), lathe([(0, 0), (.018, 0), (.022, .02), (.022, .04), (.014, .05), (.012, .1)], 'iron', 14).rx(90).move(0, .105, .02), bar([-.1, .105, .1], [.1, .105, .1], .007), *[lathe([(0, -.012), (.012, 0), (0, .012)], 'iron', 9).move(x, .105, .1) for x in (-.1, .1)]]


def hammer(): return [bar([0, -.15, 0], [0, .12, 0], .012, 'wood', 9, 5), box(.11, .032, .032, 'iron', .007, seg=2).move(0, .13, 0), box(.05, .018, .03, 'iron', .004).rz(-12).move(-.07, .125, 0)]
def saw(): return [extrude([(-.25, -.02), (.16, -.055), (.16, .05), (-.25, .03)], .002, 'metalpaint', .0006).tint(.4), extrude([(.14, -.06), (.27, -.08), (.29, .0), (.25, .06), (.15, .05)], .022, 'wood', .006)]
def spanner(L=.22): return [extrude([(-.01, -L / 2), (.01, -L / 2), (.008, L / 2 - .05), (.026, L / 2 - .02), (.022, L / 2 + .02), (.008, L / 2 + .024), (.008, L / 2), (-.008, L / 2), (-.008, L / 2 + .024), (-.022, L / 2 + .02), (-.026, L / 2 - .02), (-.008, L / 2 - .05)], .008, 'iron', .0018)]
def driver(L=.24): return [lathe([(0, -L / 2), (.011, -L / 2 + .004), (.014, -L / 2 + .04), (.011, -L / 2 + .09), (.007, -L / 2 + .1)], 'wood', 12), bar([0, -L / 2 + .1, 0], [0, L / 2, 0], .0035)]
def pliers(): return [tube(smooth_path([[s * .03, -.1, 0], [s * .024, -.04, 0], [s * .004, .02, 0], [-s * .008, .05, 0], [-s * .003, .085, 0]], 4), .0065, 'iron', 7) for s in (-1, 1)] + [cyl(.012, .016, 'iron', 12).rx(90).move(0, .03, -.008)]
def brace(): return [tube(smooth_path([[0, -.18, 0], [0, -.08, 0], [.07, -.06, 0], [.07, .05, 0], [0, .07, 0], [0, .13, 0]], 6), .008, 'iron', 8), lathe([(0, .17), (.03, .165), (.03, .15), (.012, .13)][::-1], 'wood', 16), lathe([(.012, -.18), (.014, -.14), (.009, -.12)], 'brass', 10)]
def outline(parts, grow=.012):
    """The painted shadow behind a tool: its silhouette, grown a little, as a thin plate."""
    p = np.concatenate([q.P.reshape(-1, 3)[:, :2] for q in parts]); c = p.mean(0); n = 26; a = np.arctan2(*(p - c).T[::-1]); d = np.hypot(*(p - c).T); o = []
    for k in range(n): m = np.abs((a - k * TAU / n + np.pi) % TAU - np.pi) < TAU / n * .8; o.append((d[m].max() if m.any() else .01) + grow)
    t = np.arange(n) * TAU / n; return extrude(np.stack([c[0] + np.array(o) * np.cos(t), c[1] + np.array(o) * np.sin(t)], 1), .002, 'metalpaint', .0006).tint(.2, .2, .175)
def tool_wall():
    """Board of outlined tools. Every tool hangs on its own pale shadow, but one shadow has no tool and no name."""
    o = [box(.28, 1.02, .022, 'wood', .004, (1, 4, 1), grain='y').uvshift(k * .19, k * .3).move(-.7 + k * .28, 0, -.012).tint(.42 + .06 * (k % 2)) for k in range(6)]; kit = [(hammer(), -.66, .2), (hammer(), -.5, .18), (saw(), -.2, .36), (saw(), -.2, .2), (spanner(.2), .12, .3), (spanner(.24), .2, .3), (spanner(.28), .29, .3), (spanner(.32), .39, .3), (driver(.2), -.66, -.16), (driver(.24), -.58, -.16), (driver(.28), -.5, -.16), (pliers(), -.36, -.16), (pliers(), -.22, -.16), (brace(), -.02, -.14), (driver(.16), .14, -.12)]
    for t, x, y in kit: o.append(outline(t).move(x, y, .001)); o += [q.move(x, y, .018) for q in t]; o.append(bar([x, y + .06, 0], [x, y + .065, .035], .003))
    # the shape you do not recognise: a long hand with too many joints, or a key for something that is not a lock
    s = [(.0, -.2), (.03, -.19), (.035, -.05), (.07, .0), (.085, .09), (.07, .17), (.05, .165), (.055, .09), (.04, .03), (.03, .11), (.035, .22), (.015, .225), (.008, .11), (-.005, .03), (-.02, .12), (-.03, .2), (-.05, .19), (-.035, .1), (-.03, .0), (-.06, .06), (-.09, .08), (-.095, .06), (-.06, .0), (-.03, -.06)]; o.append(extrude(np.array(s) * 1.1, .002, 'metalpaint', .0006).tint(.2, .2, .175).move(.5, -.12, .001)); o.append(bar([.5, .02, 0], [.5, .025, .035], .003)); return [p.dirty(.35, 4, 2) for p in o]
def weapon_rack(): return [box(.9, .07, .03, 'wood', .006, (4, 1, 1)).move(0, .55, 0).tint(.5), box(.9, .07, .03, 'wood', .006, (4, 1, 1)).move(0, -.2, 0).tint(.5), *[box(.06, .95, .025, 'wood', .005, (1, 3, 1)).move(x, .18, -.02).tint(.5) for x in (-.4, .4)]] + [tube(smooth_path([[x - .03, y, .012], [x - .035, y, .06], [x - .03, y + .02, .085]], 4), .006, 'iron', 7) for x in np.linspace(-.34, .34, 5) for y in (.55, -.2)] + [tube(smooth_path([[x + .03, y, .012], [x + .035, y, .06], [x + .03, y + .02, .085]], 4), .006, 'iron', 7) for x in np.linspace(-.34, .34, 5) for y in (.55, -.2)]
def shelf(w, d=.22): return [box(w, .024, d, 'wood', .005, (4, 1, 1)).tint(.6), *[extrude([(0, 0), (.15, 0), (0, -.15)], .02, 'iron', .003).ry(-90).move(x, -.014, -d / 2) for x in (-w * .36, w * .36)]]
def wire_coil(): return [tube(np.array([[(.1 + .008 * np.sin(t * 3.1)) * np.cos(t), (.1 + .008 * np.sin(t * 2.3)) * np.sin(t), .012 * np.sin(t * .37) + .004 * np.cos(t * 5)] for t in np.linspace(0, TAU * 9, 200)]), .0028, 'iron', 5)]
def stool(h=.58): return [lathe([(0, h - .035), (.15, h - .035), (.165, h - .02), (.16, h), (.1, h - .006), (0, h - .01)], 'wood', 28)] + [leg([.1 * np.cos(a), h - .03, .1 * np.sin(a)], [.19 * np.cos(a), 0, .19 * np.sin(a)], .018, .015) for a in (.4, 2.5, 4.6)] + [torus(.145, .008, 'iron', 24, 6).move(0, .2, 0)]
def mirror_arm(): return [tube(smooth_path([[.57, 1.0, 0], [.5, 1.05, 0], [.36, 1.02, 0]], 5), .016, 'brass', 9), torus(.3, .018, 'brass', 40, 8).rx(-45).move(0, 1.02, 0), lathe([(0, 0), (.29, .0), (.29, .008), (0, .012)], 'mirror', 40).rx(-45).move(0, 1.02, 0), box(.07, .09, .07, 'brass', .01).move(.57, .98, 0)]


def workshop(rm):
    R = 3.5; b = R - .44; ring(rm, 'workbench', bench(), 131, b); col(rm, 131, b, 0, (1.77, .93, .66)); th = theta(1); loc = lambda x, y, z: W(th + 131, b) + rot('y', -(th + 131)) @ np.array([x, y, z])
    rm.prop('vice', vice(), at=loc(.55, .93, .14), yaw=-(th + 131)); rm.prop('vice_jaw', vice_jaw(), at=loc(.55, .93, .215), yaw=-(th + 131), move=True); ring(rm, 'tool_wall', tool_wall(), 131, R - .13, 1.62); ring(rm, 'weapon_rack', weapon_rack(), 172, R - .07, 1.25); [rm.mark(f'rack_{k + 1}', th + 172 + (k - 2) * 2.9, R - .17, 1.45) for k in range(5)]; rm.mark('axe_peg', th + 172, R - .1, 1.8)
    r = np.random.default_rng(8); top = [*[q.ry(20 * k).move(-.6 + k * .11, .93, -.2 + .02 * (k % 3)) for k in range(4) for q in jar(.04, .1, c=(.35, .36, .33))], *[q.rx(90).rz(40).move(-.15, .945, .1) for q in hammer()], *[q.rx(90).rz(-70).move(.12, .935, -.05) for q in driver()], *[box(.02, .003, .016, 'plaster', .001).ry(r.uniform(0, 90)).move(r.uniform(-.7, .4), .932, r.uniform(-.2, .28)).tint(.8, .65, .45) for _ in range(30)]]; rm.prop('bench_things', top, at=loc(0, 0, 0), yaw=-(th + 131)); rm.prop('dead_bulb', [lathe([(0, 0), (.03, .006), (.046, .04), (.04, .08), (.02, .11), (.018, .15), (0, .155)], 'glassjar', 18), lathe([(.019, .11), (.021, .115), (.021, .15), (.01, .158), (0, .158)], 'brass', 16)], at=loc(-.25, .975, .16), yaw=30)
    ring(rm, 'shelf_low', [*shelf(1.0), *[q.move(-.36 + k * .2, .012, 0) for k, a in enumerate((tin(.05, .12, (.3, .31, .3), 3), tin(.06, .15, (.36, .15, .1), 0), tin(.045, .1, (.25, .28, .26), 2))) for q in a], *[q.move(.3, .012, .01) for q in jar(.05, .13, c=(.25, .2, .15))]], 221, R - .18, 1.45); a = th + 221; rm.prop('paint_tin', [*tin(.075, .16, (.42, .17, .12), 0), tube(smooth_path([[-.075, .13, 0], [-.085, .2, .02], [0, .235, .03], [.085, .2, .02], [.075, .13, 0]], 5), .0028, 'iron', 6)], at=W(a, R - .18, 1.462) + rot('y', -a) @ np.array([.14, 0, 0]), yaw=-a + 20, move=True)
    drum = [lathe([(0, 0), (.27, 0), (.285, .012), (.28, .02), (.28, .28), (.29, .295), (.28, .31), (.28, .57), (.29, .585), (.28, .6), (.28, .85), (.285, .862), (.27, .87), (.265, .855), (0, .855)], 'metalpaint', 40).tint(.14, .2, .2).dirty(.6, 2, 3, low=0), cyl(.03, .02, 'iron', 12).move(.16, .855, .05)]; ring(rm, 'oil_drum', drum, 214, R - .34); col(rm, 214, R - .34, 0, (.5, .87, .5), 'iron'); ring(rm, 'stool_workshop', [p.tint(.7) for p in stool()], 106, 1.75, move=True)
    bs = [box(.17, 1.9, .028, 'wood', .004, (1, 5, 1), grain='y').uvshift(k * .17, k * .4).warp(.004, 3, k).rx(-7 + k * .6).rz(2 - k * 1.5).move(-.3 + k * .12, .95, .15 + k * .03).tint(.75 + .1 * (k % 3)) for k in range(5)]; ring(rm, 'spare_boards', bs, 251, R - 1.2 - .33, 0); ring(rm, 'wire', [*wire_coil(), bar([0, .1, -.03], [0, .11, .05], .006)], 272, R - 1.2 - .035, 1.35); ring(rm, 'saw_rope', [*[q.move(0, 0, .0) for q in (tube(np.array([[(.15 + .012 * np.sin(t * 2.7)) * np.cos(t), (.2 + .01 * np.sin(t * 1.9)) * np.sin(t), .03 * np.sin(t * .3)] for t in np.linspace(0, TAU * 6, 150)]), .009, 'fabric', 6).tint(.5, .4, .28),)], bar([0, .2, -.03], [0, .21, .05], .007)], 292, R - 1.2 - .05, 1.4); ring(rm, 'hooks_workshop', hooks(4, .6), 316, R - 1.2 - .03, 1.7)
    light(rm, 'workshop', th + 150, 1.25, 3.3, 1.0, shade=False); rm.prop('mirror_workshop', mirror_arm(), at=(0, 0, 0), yaw=40, move=True, hide=True)
    ring(rm, 'jars_floor', [q.move(x, 0, z) for x, z, s in ((0, 0, 1), (.13, .05, .8), (.05, .16, 1.1)) for q in jar(.055 * s, .16 * s, c=(.3, .25, .2))], 92, R - .3)


# ---------- radio room ----------
def radio_set():
    """Green transceiver as big as a wardrobe: three racks, louvres, dials, meters, a shelf for the operator."""
    w, d, h = 1.22, .56, 1.96; G = GREEN; o = [box(w, h, d, 'metalpaint', .018, (5, 8, 2), 2).move(0, h / 2 + .06, -.02).tint(*G), box(w - .06, .08, d - .06, 'iron', .006).move(0, .04, -.02), box(w + .02, .04, .4, 'metalpaint', .01, (4, 1, 2), 2).move(0, .74, .42).tint(.13, .23, .19), box(w, .03, .03, 'metalpaint', .006).move(0, .71, .6).tint(.13, .23, .19)]
    for s in (-1, 1): o.append(extrude([(0, 0), (.36, 0), (0, -.3)], .02, 'metalpaint', .004).tint(*G).ry(-90).move(s * .5, .72, .25))
    z = d / 2 - .02
    def rack(y, hh, t=(.12, .22, .185)): return [box(w - .06, hh, .022, 'metalpaint', .006, (4, 2, 1), 2).move(0, y, z + .008).tint(*t), *[bolt(x, y + s * (hh / 2 - .025), z + .018, .009, 'brass') for x in (-w / 2 + .055, w / 2 - .055) for s in (-1, 1)], *[tube(smooth_path([[x, y - .07, z + .018], [x, y - .06, z + .055], [x, y + .06, z + .055], [x, y + .07, z + .018]], 4), .007, 'iron', 8) for x in (-w / 2 + .09, w / 2 - .09)]]
    o += rack(1.78, .34) + rack(1.33, .5) + rack(.9, .24) + rack(.4, .5)
    for k in range(7): o.append(box(.74, .012, .016, 'metalpaint', .004, (3, 1, 1)).rx(35).move(0, 1.66 + k * .036, z + .022).tint(.06, .1, .085)); o.append(box(.7, .012, .016, 'metalpaint', .004, (3, 1, 1)).rx(35).move(0, .25 + k * .045, z + .022).tint(.06, .1, .085))
    o += [box(.8, .215, .03, 'iron', .008, (3, 1, 1), 2).move(-.0, 1.455, z + .022), pic('knobs', .84, .21, (0, 0, 1, .62)).move(0, 1.2, z + .0205), pic('knobs', .5, .07, (0, .7, 1, .98)).move(0, .815, z + .0205)]
    for x in (-.36, 0, .36): o += [q.move(x, .92, z + .02) for q in (lathe([(0, 0), (.055, 0), (.055, .02), (.048, .028), (.046, .02), (0, .02)], 'iron', 26).rx(90), pic('gauge', .088, .088).move(0, 0, .0205), bar([0, -.02, .022], [.022, .018, .022], .0012))]
    for k in range(6): o += [q.move(-.25 + k * .1, 1.07, z + .018) for q in (lathe([(.009, 0), (.009, .01), (.004, .012)], 'brass', 10).rx(90), bar([0, 0, .01], [0, .012 * (1 if k % 2 else -1), .028], .003, 'brass'))]
    o += [lathe([(0, 0), (.045, 0), (.05, .012), (.05, .03), (.044, .036), (0, .038)], 'iron', 20).rx(90).move(.42, .79 + .0, .52).rx(0), box(.13, .018, .1, 'wood', .005).move(-.35, .77, .48), bar([-.35, .79, .43], [-.35, .8, .53], .006, 'brass'), lathe([(0, 0), (.016, 0), (.018, .008), (.012, .014), (0, .016)], 'iron', 12).move(-.35, .803, .535), box(.03, .02, .03, 'brass', .004).move(-.35, .785, .44)]
    o += [lathe([(0, 0), (.06, 0), (.065, .01), (.03, .02), (.012, .03), (.012, .16)], 'iron', 20).move(.1, .76, .5), lathe([(0, 0), (.03, .004), (.034, .02), (.034, .045), (.02, .055), (0, .057)], 'iron', 18).rx(70).move(.1, .92, .48)]; return [p.dirty(.4, 2.5, 5, low=0) for p in o]
def radio_dial(): return [pic('radio', .76, .18, mat='glow_radio', nu=4)]
def rknob(r=.032): return [lathe([(0, .036), (r * .75, .035), (r * .8, .03), (r * .85, .012), (r, .008), (r, 0)][::-1], 'metalpaint', 24).rx(90).tint(.07), box(.004, r * .7, .003, 'metalpaint', .001).move(0, r * .4, .0365).tint(.7)]
def headphones():
    o = [tube(smooth_path([[-.075, 0, 0], [-.082, .07, 0], [-.05, .135, 0], [0, .155, 0], [.05, .135, 0], [.082, .07, 0], [.075, 0, 0]], 6), .006, 'iron', 8, flat=2.2)]
    for s in (-1, 1): o += [q.rz(-90 * s).move(s * .062, -.015, 0) for q in (lathe([(0, -.012), (.036, -.01), (.042, .002), (.04, .016), (.028, .022), (.014, .02), (0, .02)], 'metalpaint', 24).tint(.06),)]; o.append(torus(.03, .012, 'fabric', 24, 8).rz(90).move(s * .045, -.015, 0).tint(.08))
    return o + [tube(smooth_path([[-.07, -.05, 0], [-.08, -.12, .03], [-.02, -.16, .06], [.05, -.15, .04]], 5), .003, 'fabric', 6).tint(.1)]
def blanket_wall(R, a0, a1, y0, y1, tint, seed=0, sg=1):
    """Old blanket nailed to a round wall, sagging between its nails. sg=1 faces inwards."""
    r = np.random.default_rng(seed); nu, nv = max(9, int(abs(a1 - a0) * .5)), 13; u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing='ij'); nails = 4; sag = .035 * np.abs(np.sin(u * np.pi * nails)) * v ** 3; fold = .022 * np.sin(u * np.pi * 2 * nails + seed) * (1 - v * .6) + .03 * (fbm3(np.stack([u.ravel() * 5, v.ravel() * 3, u.ravel() * 0 + seed], 1), 1, 3).reshape(u.shape) - .3)
    rr = R - sg * (.02 + np.maximum(0, fold)); a = np.radians(a0 + (a1 - a0) * u); G = np.stack([rr * np.sin(a), y0 + (y1 - y0) * v - sag + .02 * np.sin(u * 7 + seed), -rr * np.cos(a)], 2); c = cloth(G if sg > 0 else G[::-1], 'fabric', .007).tint(*tint); band = np.abs(((c.P[..., 1] - y0) / (y1 - y0)) - .12) < .035; c.C[band] *= .45; return [c.dirty(.5, 2, seed)]


def radio(rm):
    R = 3.35; th = theta(2); a = th + 140; b = R - .42; rm.prop('radio', radio_set(), a, b); rm.colbox(a, b, 0, (1.24, 2.03, .6), surface='iron'); rm.colbox(a, b - .42, .7, (1.2, .06, .4), surface='iron'); loc = lambda x, y, z: W(a, b) + rot('y', -a) @ np.array([x, y, z]); z = .28
    rm.prop('radio_dial', radio_dial(), at=loc(0, 1.455, z + .0), yaw=-a, move=True, lit=False); rm.prop('radio_needle', [box(.004, .16, .003, 'metalpaint', .001).tint(.5, .08, .05)], at=loc(-.1, 1.455, z + .006), yaw=-a, move=True, slide=.34)
    for k in range(4): rm.prop(f'radio_knob_{k + 1}', rknob(), at=loc(-.315 + k * .21, 1.2 - .0, z + .0205 - .28 + .28 - .0), yaw=-a, move=True)
    rm.prop('headphones', headphones(), at=loc(.46, .78, .5), yaw=-a + 30, move=True); rm.prop('radio_note', [pic('note', .15, .05).rz(-6)], at=loc(.612, 1.16, -.1), yaw=-a + 90); rm.prop('radio_plug', [box(.05, .03, .03, 'metalpaint', .006).tint(.08), bar([.02, .008, 0], [.045, .008, 0], .003, 'brass'), bar([.02, -.008, 0], [.045, -.008, 0], .003, 'brass'), tube(smooth_path([[-.025, 0, 0], [-.06, -.02, 0], [-.05, -.3, .0], [.02, -.7, .0]], 5), .005, 'fabric', 6).tint(.1)], at=loc(.63, 1.06, -.1), yaw=-a + 90)
    rm.mark('radio_front', at=loc(0, 0, 1.15)); rm.prop('radio_chair', chair(7), at=loc(.05, 0, 1.0), yaw=-a + 180 + 14, move=True); rm.mark('radio_light', at=loc(0, 1.4, .6))
    m = [on_cyl(pic('map', 1.16, .84, nu=14), R - .03, th + 172).move(0, 1.62, 0)]; m += [tube(np.array([W(th + 172 + s * 10.3, R - .035, 1.62 + y) for s in np.linspace(-1, 1, 13)]), .013, 'wood', 8) for y in (-.43, .43)]; r = np.random.default_rng(6)
    for k in range(9): an, yy = th + 172 + r.uniform(-7, 7), 1.62 + r.uniform(-.3, .32); q = W(an, R - .032, yy); m += [bar(q, W(an, R - .055, yy), .0012), lathe([(0, -.006), (.006, 0), (0, .006)], 'metalpaint', 8).tint(*((.45, .05, .04), (.05, .25, .15), (.5, .5, .48))[k % 3]).move(*W(an, R - .057, yy))]
    rm.prop('map', m, at=(0, 0, 0), yaw=0); rm.mark('wall_map', th + 172, R - .1, 1.62); rm.prop('passenger_list', [pic('list', .2, .2).rz(3), bolt(0, .09, .001, .005, 'brass')], th + 228, R - .012, 1.5)
    T = ((.3, .33, .36), (.36, .27, .2), (.25, .31, .26), (.4, .37, .32)); bl = []; spans = [(208, 231, .75, 2.5), (100, 118, .5, 1.75), (152, 161, .6, 2.45)]
    for k, (u, v, y0, y1) in enumerate(spans): bl += blanket_wall(R, th + u, th + v, y0, y1, T[k % 4], k)
    Rc = R - 1.2
    for k in range(4): bl += blanket_wall(Rc, th + 236 + k * 24, th + 258 + k * 24, .55 + .1 * (k % 2), 2.5, T[(k + 1) % 4], k + 5)
    rm.prop('blankets', bl, at=(0, 0, 0), yaw=0); bt = [box(.34, .24, .2, 'metalpaint', .01, (2, 1, 1)).move(0, .12, 0).tint(.07), *[lathe([(.016, 0), (.016, .02), (.008, .024)], 'brass', 10).move(x, .24, 0) for x in (-.1, .1)], tube(smooth_path([[-.1, .26, 0], [-.12, .3, .05], [-.2, .14, .12], [-.35, .01, .1]], 5), .005, 'fabric', 6).tint(.3, .05, .04)]
    rm.prop('batteries', [*bt, *[q.copy().move(.38, 0, .02) for q in bt[:3]]], th + 96, R - .25); rm.colbox(th + 96, R - .25, 0, (.75, .26, .24), surface='iron'); rm.prop('tea_mug', [q.scale(1.05) for q in mug()], at=loc(-.52, .76, .5), yaw=-a - 50, move=True); light(rm, 'radio', th + 185, 1.35, 3.3, .8)
    rm.mark('radio_back', at=loc(.55, 1.1, -.2))


# ---------- bunk room ----------
def sheet(w, L, h, drop, seed, tint, k=(26, 17), head=.42, thick=.008, lump=.03):
    """Blanket over a mattress: flat on top, hanging at the sides, folds where it falls. Length along x."""
    u, v = np.meshgrid(np.linspace(-L / 2, L / 2 - head, k[0]), np.linspace(-w / 2 - drop, w / 2 + drop, k[1]), indexing='ij'); hw = w / 2 + .012; o = np.maximum(np.abs(v) - hw, 0); e = np.maximum(-(u + L / 2 - .02), 0); q = np.stack([u.ravel() * 3, v.ravel() * 3, u.ravel() * 0 + seed * 3.7], 1); n = fbm3(q, 1.2, 4, seed).reshape(u.shape); f = np.sin(u * 15 + 3 * n + seed) * o * .28
    G = np.stack([u, h + .012 + lump * (n - .25) * np.exp(-o * 8) - o * .97, np.clip(v, -hw, hw) + np.sign(v) * (.008 + np.minimum(o * .12, .02)) * (o > 0) + np.sign(v) * np.abs(f)], 2); c = cloth(G[:, ::-1], 'fabric', thick).tint(*tint); s = np.abs(c.P[..., 0] - (L / 2 - head - .16)) < .022; c.C[s] *= .35; return [c.dirty(.4, 2, seed)]
def pillow(seed=0): n = 13; u, v = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n), indexing='ij'); t = .055 * ((1 - u ** 4) * (1 - v ** 4)) ** .45; ns = fbm3(np.stack([u.ravel() * 2, v.ravel() * 2, u.ravel() * 0 + seed], 1), 1.3, 3, seed).reshape(u.shape); a = np.stack([v * .17 * (1 - .07 * u * u), t * (.8 + .7 * ns) + .05, -u * .27 * (1 - .07 * v * v)], 2); b = a * np.array([1, 0, 1]) + np.stack([u * 0, .05 - t * .7, u * 0], 2); return [join([surf(a[::-1], 'fabric', angle=70), surf(b, 'fabric', angle=70)], 70).tint(.72, .7, .62).dirty(.45, 5, seed)]
def frame_(L, w, levels, h):
    """Iron bedstead, length along x, head at +x."""
    o = []
    for x in (-L / 2, L / 2):
        for z in (-w / 2, w / 2): o += [bar([x, 0, z], [x, h, z], .017, 'iron', 10, 5), lathe([(0, -.022), (.02, -.01), (.025, .002), (.018, .016), (0, .026)], 'brass', 12).move(x, h + .01, z)]
        for l in levels:
            for y in (l + .42, l + .2):
                if y < h: o.append(bar([x, y, -w / 2], [x, y, w / 2], .009, 'iron', 8, 3))
            for z in np.linspace(-w / 2, w / 2, 7)[1:-1]: o.append(bar([x, l - .02, z], [x, min(l + .42, h - .02), z], .006, 'iron', 6, 2)) if l + .2 < h else None
    for l in levels:
        for z in (-w / 2, w / 2): o.append(box(L, .045, .03, 'iron', .004, (5, 1, 1)).move(0, l, z))
        for x in np.linspace(-L / 2 + .1, L / 2 - .1, 13): o.append(box(.022, .004, w, 'iron', .001).move(x, l + .008, 0))
    return [p.dirty(.35, 4, 5) for p in o]
def mattress(L, w, h, seed): b = box(L - .05, .11, w - .05, 'fabric', .035, (10, 1, 5), 2).tint(.5, .48, .42).warp(.012, 3, seed).move(0, h + .068, 0); return [b.dirty(.5, 3, seed)]


def bunk(rm):
    R = 3.15; th = theta(3); L, w = 1.86, .7; n = 1; r_ = R - w / 2 - .17; G = ((.3, .34, .36), (.33, .33, .31), (.27, .32, .33), (.35, .35, .37))
    for phi, lv in ((121, (.36, 1.2)), (164.5, (.36, 1.2))):
        a = th + phi; rm.prop(f'bunk_frame_{"ab"[n > 2]}', frame_(L, w, lv, 1.68), a, r_); rm.colbox(a, r_, .0, (L, .52, w), surface='wood'); rm.colbox(a, r_, 1.15, (L, .2, w), surface='wood')
        ld = a; rm.add(put([bar([-.62 + s * .15, .0, w / 2 + .13 + 0], [-.62 + s * .15, 1.32, w / 2 + .02], .012, 'iron', 8, 4) for s in (-1, 1)] + [bar([-.77, .25 * k, w / 2 + .13 - .083 * k * .25], [-.47, .25 * k, w / 2 + .13 - .083 * k * .25], .009, 'iron', 7) for k in range(1, 6)], a, r_, FLOOR['bunk']))
        for l in lv:
            at = W(a, r_, l); rm.prop(f'bed_{n}', mattress(L, w, 0, n), at=at, yaw=-a); rm.prop(f'pillow_{n}', pillow(n), at=at + rot('y', -a) @ np.array([L / 2 - .24, .1, 0]), yaw=-a + 4 * (-1) ** n, move=True); rm.prop(f'blanket_{n}', sheet(w - .04, L - .06, .12, .2, n, G[n - 1]), at=at, yaw=-a, move=True); rm.mark(f'bed_{n}_lie', at=at + [0, .16, 0], yaw=-a + 90); n += 1
    a = th + 207; r5 = R - w / 2 - .17; at = W(a, r5, 0); o = frame_(L - .06, w, (.4,), .78); o += [box(L - .1, .006, w - .04, 'iron', .002, (6, 1, 3)).move(0, .415, 0), *[box(.09, .012, .09, 'iron', .003).move(x, .006, z) for x in (-L / 2 + .03, L / 2 - .03) for z in (-w / 2, w / 2)], *[lathe([(.014, 0), (.014, .012), (.008, .016), (0, .016)], 'iron', 6).move(x + dx, .01, z) for x in (-L / 2 + .03, L / 2 - .03) for z in (-w / 2, w / 2) for dx in (-.03, .03)]]
    for x in (-.55, 0, .5): X = np.linspace(-1, 1, 21); hang = np.maximum(0, np.abs(X) - .55); P = np.stack([x + .03 * np.sin(X * 3 + x * 5), .43 + .008 * np.sin(X * 9) - hang * .6, X * .44 * (1 - hang * .3)], 1); G_ = np.stack([P + [-.028, 0, 0], P + [.028, 0, 0]], 1); o += [cloth(G_[::-1], 'fabric', .006).tint(.16, .1, .06), box(.05, .01, .07, 'brass', .003).move(x + .03, .44, .16)]
    rm.prop('bed_5', o, at=at, yaw=-a); rm.prop('bed_5_scratch', [pic('scratch', .62, .155, mat='atlas_decal').rx(-90)], at=W(a, r5 - .1, .012), yaw=-a); rm.colbox(a, r5, 0, (L, .44, w), surface='iron'); rm.mark('bed', th + 121, r_ - .5, .6); rm.mark('pillow', at=W(th + 164.5, r_, .5))
    def locker(): return [q for s in (-1, 1) for q in (box(.36, 1.7, .34, 'metalpaint', .01, (1, 5, 1), 2).move(s * .185, .87, -.02).tint(.28, .33, .32), box(.32, 1.62, .016, 'metalpaint', .005, (1, 5, 1)).move(s * .185, .87, .155).tint(.3, .36, .34), *[box(.16, .006, .006, 'metalpaint', .001).move(s * .185, 1.5 + k * .03, .164).tint(.05) for k in range(4)], box(.014, .07, .02, 'brass', .003).move(s * .185 + .12, .9, .168))]
    Rc = R - 1.2; rm.prop('lockers', [p.dirty(.5, 2, 4, low=0) for p in locker()], th + 262, Rc - .2); rm.colbox(th + 262, Rc - .2, 0, (.74, 1.74, .36), surface='iron'); rm.prop('hooks_bunk', hooks(3, .5), th + 297, Rc - .03, 1.7); rm.mark('coat_hook', th + 297, Rc - .12, 1.68)
    nl = [box(.14, .2, .02, 'metalpaint', .004).tint(.2), tube(smooth_path([[0, .04, .01], [0, .07, .07], [0, .05, .11]], 4), .008, 'iron', 8), lathe([(.06, -.03), (.055, .0), (.03, .04), (.012, .055)], 'metalpaint', 22).tint(.1, .14, .18).move(0, .0, .11)]; na, ny = th + 229.6, -(th + 230) - 90; rm.prop('night_lamp', nl, na, Rc + .5, 1.62, yaw=ny); q = W(na, Rc + .5, 1.62) + rot('y', ny) @ np.array([0, -.02, .11]); rm.prop('night_lamp_bulb', [lathe([(0, -.03), (.022, -.02), (.026, 0), (.014, .03)], 'glow_night', 14)], at=q, yaw=0, move=True, lit=False); rm.mark('light_night', at=q - [0, .06, 0])
    for k, x in enumerate((-.12, .05)): rm.prop(f'boot_{k + 1}', boot(), at=W(th + 142, 1.95) + [x, 0, .04 * k], yaw=-(th + 142) + 12 * k, move=True)
    rp = smooth_path([W(a - 4, r5, .5), W(a - 9, R - .3, .9), W(th + 195, R - .02, 1.1), W(th + 195, R + .35, 1.16)], 9); rm.prop('blanket_rope', [tube(rp, .035 + .012 * np.sin(np.arange(len(rp)) * 1.3), 'fabric', 9, lobes=3, twist=14).tint(.33, .36, .38), *[torus(.03, .024, 'fabric', 14, 8).rx(90).move(*rp[k]).tint(.33, .36, .38) for k in (8, 17)]], at=(0, 0, 0), yaw=0, move=True, hide=True); light(rm, 'bunk', th + 175, 1.1, 3.3, .7, dead=True); rm.prop('mirror_bunk', mirror_arm(), at=(0, 0, 0), yaw=-60, move=True, hide=True)
def boot(): s = [(0, .0, .045), (0, .02, .046), (.0, .07, .043), (-.005, .12, .042), (-.01, .2, .05), (-.01, .3, .056)]; leg_ = lathe([(r, y) for _, y, r in s], 'metalpaint', 18).tint(.05); foot = tube(smooth_path([[0, .045, -.045], [0, .048, .0], [0, .04, .09], [0, .032, .16], [0, .03, .19]], 4), np.r_[np.linspace(.035, .046, 6), np.linspace(.046, .036, 9), [.024, .008]], 'metalpaint', 14, flat=1.05).tint(.05); return [leg_, foot, extrude([(-.045, -.07), (.045, -.07), (.05, .05), (.045, .16), (.0, .2), (-.045, .16), (-.05, .05)], .022, 'metalpaint', .004).rx(90).move(0, .011, 0).tint(.035), lathe([(.054, .3), (.06, .296), (.06, .31), (.052, .31), (.046, .24)], 'metalpaint', 18).tint(.05).move(0, 0, 0)]


def book_far(w, h, t, c):
    """A shelved book: plain cover box and page block."""
    a, b = box12(w, h, t), box12(w - .004, h - .012, t - .006); a.mat, b.mat = 'fabric', 'plaster'; return [a.tint(*c), b.move(.004, 0, 0).tint(.6, .54, .42)]


# ---------- watch room ----------
def desk():
    w, d, h = 1.24, .6, .76; o = [box(w, .032, d, 'wood', .008, (4, 1, 2), 2).move(0, h, 0), box(.72, .004, .42, 'fabric', .001).move(-.05, h + .018, .02).tint(.1, .18, .13), box(w - .06, .11, .02, 'wood', .004, (3, 1, 1)).move(0, h - .075, d / 2 - .03), box(w - .06, .5, .015, 'wood', .003, (3, 2, 1)).move(0, h - .27, -d / 2 + .03)]
    for s in (-1, 1): o += [box(.34, .6, d - .06, 'wood', .005, (1, 2, 2)).move(s * (w / 2 - .19), h - .32, -.005), box(.3, .05, d - .1, 'wood', .005).move(s * (w / 2 - .19), .1, 0), *[leg([s * (w / 2 - .19) + x, .1, z], [s * (w / 2 - .19) + x, 0, z], .022, .016) for x in (-.12, .12) for z in (-.2, .2)]]; o += [q.move(s * (w / 2 - .19), h - .2 - k * .17, d / 2 - .03) for k in range(3) for q in (box(.3, .15, .016, 'wood', .005), *[v.move(0, 0, .008) for v in pull(.07)])]
    o += [box(w, .16, .018, 'wood', .004, (3, 1, 1)).move(0, h + .09, -d / 2 + .02), box(w - .1, .014, .12, 'wood', .003).move(0, h + .17, -d / 2 + .07)]; return [p.tint(.72, .66, .6).dirty(.35, 3, 2, low=0) for p in o]
def desk_lamp(): return [lathe([(0, 0), (.075, 0), (.08, .01), (.07, .02), (.025, .03), (.012, .045), (.01, .3)], 'brass', 26), tube(smooth_path([[0, .29, 0], [0, .35, .01], [0, .38, .06], [0, .37, .1]], 5), .008, 'brass', 9), tube(np.array([[-.1, .36, .1], [-.05, .36, .1], [.05, .36, .1], [.1, .36, .1]]), .05, 'metalpaint', 16).tint(.05, .16, .1)]
def wall_clock(): return [lathe([(0, 0), (.2, 0), (.215, .01), (.215, .045), (.2, .062), (.178, .066), (.172, .05), (0, .05)], 'wood', 48).rx(90).tint(.5), torus(.174, .006, 'brass', 48, 8).rx(90).move(0, 0, .062), pic('clock', .345, .345, (.01, .01, .99, .99)).move(0, 0, .0515)]
def clip_disc(p, r):
    """Keeps the triangles of a card inside a circle (cards drawn with a fine grid)."""
    m = np.hypot(p.P[..., 0], p.P[..., 1]).max(1) < r
    for a in 'PNULC': setattr(p, a, getattr(p, a)[m])
    p.K = p.K[m]; return p
def hand(L, w): return [extrude([(-w * .5, -L * .18), (w * .5, -L * .18), (w * .35, 0), (w * .5, L * .55), (0, L), (-w * .5, L * .55), (-w * .35, 0)], .002, 'metalpaint', .0005).tint(.03), cyl(w * .9, .004, 'brass', 12).rx(90)]
def bookstand(): return [lathe([(0, 0), (.2, 0), (.205, .02), (.18, .03), (.05, .05), (.035, .08), (.045, .14), (.03, .2), (.028, .6), (.04, .7), (.028, .76), (.05, .86), (.05, .9), (0, .9)], 'wood', 26).tint(.5), box(.52, .024, .4, 'wood', .006, (2, 1, 2), 2).rx(28).move(0, .98, 0).tint(.55), box(.52, .035, .02, 'wood', .005).rx(28).move(0, .9 - .005, .18).tint(.55)]


def watch(rm):
    R = 2.95; th = theta(4); a = th + 133; b = R - .41; loc = lambda x, y, z: W(a, b) + rot('y', -a) @ np.array([x, y, z]); rm.prop('desk', desk(), a, b); rm.colbox(a, b, 0, (1.26, .8, .62)); rm.prop('desk_lamp', desk_lamp(), at=loc(-.45, .776, -.14), yaw=-a + 25); rm.prop('desk_lamp_glow', [bar([-.06, .335, .1], [.06, .335, .1], .012, 'glow_bulb', 8)], at=loc(-.45, .776, -.14), yaw=-a + 25, move=True, lit=False); rm.mark('light_watch', at=loc(-.42, 1.06, .0))
    r = np.random.default_rng(3); pp = [q.ry(r.uniform(-25, 25)).move(r.uniform(-.25, .35), .782 + k * .0012, r.uniform(-.08, .16)) for k in range(7) for q in [pic('list' if k % 2 else 'rules', .2, .15 if k % 2 == 0 else .2).rx(-90)]]; rm.prop('papers', pp, at=loc(0, 0, 0), yaw=-a); rm.prop('pen', [tube(np.array([[-.08, .008, 0], [0, .009, 0], [.06, .007, 0], [.085, .004, 0]]), np.array([.004, .005, .0045, .001]), 'wood', 8).tint(.2)], at=loc(.2, .78, .14), yaw=-a + 50, move=True); rm.prop('desk_things', [*[q.move(.48, .936, -.22) for q in tin(.035, .09, (.3, .28, .2), 2)], *[q.rx(90).rz(0).move(-.05 + k * .0, .965, -.22) for k in range(0) for q in book(.15, .2, .03, (.2, .1, .08))], *[q.ry(90).move(-.1 + k * .038, 1.03, -.225) for k, c in enumerate(((.2, .08, .06), (.1, .14, .16), (.16, .15, .1), (.2, .08, .06), (.08, .1, .08))) for q in book(.11, .17 + .01 * (k % 3), .03, c)]], at=loc(0, 0, 0), yaw=-a)
    rm.prop('desk_chair', chair(11), at=loc(.02, 0, .68), yaw=-a + 180 - 12, move=True); rm.mark('desk_seat', at=loc(.02, .46, .68), yaw=-a); rm.mark('papers_front', at=loc(0, .8, .3))
    ck = wall_clock(); disc = pic('clock', .345, .345, (.01, .01, .99, .99)); g = np.linspace(-.1725, .1725, 30); X = np.stack(np.meshgrid(g, g, indexing='ij'), 2); f = surf(np.stack([X[..., 0], X[..., 1], X[..., 0] * 0], 2), 'atlas', off=False, tile=1); u0, v0, u1, v1 = rect('clock', (.01, .01, .99, .99)); f.U = np.stack([u0 + (u1 - u0) * (f.P[..., 0] / .345 + .5), v0 + (v1 - v0) * (f.P[..., 1] / .345 + .5)], 2); ck[2] = clip_disc(f, .174).move(0, 0, .0515)
    ca = th + 133; cp = W(ca, R - .03, 1.95); rm.prop('clock', ck, at=cp, yaw=-ca); rm.prop('clock_hour', hand(.085, .014), at=cp + rot('y', -ca) @ np.array([0, 0, .055]), yaw=-ca, move=True); rm.prop('clock_minute', hand(.125, .01), at=cp + rot('y', -ca) @ np.array([0, 0, .0585]), yaw=-ca, move=True); rm.mark('clock_face', at=cp)
    s = th + 176; rm.prop('book_stand', [p.dirty(.35, 3, 4, low=0) for p in bookstand()], s, R - .5); rm.colbox(s, R - .5, 0, (.4, 1.0, .36)); bk = open_book('book', .46, .34, (.05, .08, .09)); [p.rx(28) for p in bk]; rm.prop('book', bk, s, R - .5, 1.0, move=True); rm.mark('book_front', s, R - 1.25, 0)
    sh = [box(.03, 1.5, .24, 'wood', .004, (1, 4, 1)).move(x, .75, 0).tint(.45) for x in (-.36, .36)] + [box(.72, .022, .24, 'wood', .004, (2, 1, 1)).move(0, y, 0).tint(.5) for y in (.1, .46, .82, 1.18, 1.48)]; r = np.random.default_rng(9)
    for y in (.11, .47, .83, 1.19):
        x = -.33
        while x < .3: t, hh = r.uniform(.025, .05), r.uniform(.2, .28); sh += [q.ry(90).rz(-r.uniform(0, 5)).move(x + t / 2, y + .004 + hh / 2, .01) for q in book_far(.17, hh, t, tuple(r.uniform(.05, .2, 3)))]; x += t + .003 + (r.random() > .88) * .08
    rm.prop('log_shelf', [p.dirty(.4, 3, 3, low=0) for p in sh], th + 219, R - .2); rm.colbox(th + 219, R - .2, 0, (.76, 1.5, .26)); frames(rm, R - 1.2, th); light(rm, 'watch_hang', th + 185, 1.15, 3.3, .8)


def frames(rm, Rc, th):
    """Twenty keepers in two rows. Each frame is its own object, pivoted on its nail wire, so it can turn to the sea."""
    w, h = .165, .215
    dark = (.3, .3, .7, .45)                                                   # a plain patch of the prop sheet, tinted, so a frame is one draw
    for k in range(20):
        c, row = k % 10, k // 10; a = th + 239 + c * 9.7; n = .22 + .07 * (k % 3); fr = [*[box(w, .018, .018, 'atlas', .004).move(0, s * (h / 2 - .009), 0) for s in (-1, 1)], *[box(.018, h, .018, 'atlas', .004).move(s * (w / 2 - .009), 0, 0) for s in (-1, 1)], box(w - .01, h - .01, .004, 'atlas', .001).move(0, 0, -.007)]; u0, v0, u1, v1 = rect('list', dark)
        for p in fr: p.U = np.array([u0, v0]) + (p.U - p.U.reshape(-1, 2).min(0)) % 1. * .2 * np.array([u1 - u0, v1 - v0]); p.tint(n, n * .78, n * .6)
        fr.append(pic('portraits', w - .034, h - .034, ((k % 5) / 5 + .012, (k // 5) / 4 + .01, (k % 5) / 5 + .188, (k // 5) / 4 + .24)).move(0, 0, -.003))
        rm.prop(f'photo_{k + 1}', [p.density(1.5) for p in fr], a, Rc - .022, 1.76 - row * .3, move=True)
