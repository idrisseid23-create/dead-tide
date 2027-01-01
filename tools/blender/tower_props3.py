"""Props of the service room, the lamp room (lens, wheel, switch, dial) and the cellar, plus hidden things the scares switch on."""
from tower_props2 import *
LENS_Y = 1.9                                                                   # centre of the glass above the lamp room floor


def coat(tint, seed=0, L=1.12):
    """Long oilskin hung from a hook by its loop: everything sags from one point, flat, in deep folds, sleeves limp and creased."""
    nu, nv = 120, 44; a, v = np.meshgrid(np.linspace(0, TAU, nu), np.linspace(0, 1, nv), indexing='ij'); V_ = [0, .04, .1, .17, .3, .6, 1]
    w = np.interp(v, V_, [.045, .07, .13, .165, .172, .19, .225]); d = np.interp(v, V_, [.03, .04, .05, .055, .055, .065, .085]); nz = lambda f, o, sd: fbm3(np.stack([np.cos(a).ravel() * 1.3, v.ravel() * 1.1, np.sin(a).ravel() * 1.3 + sd], 1), f, o, sd).reshape(a.shape)
    n, m = nz(1.3, 3, seed), nz(5, 3, seed + 7); fold = 1 - 2 * np.abs(np.sin(a * 4.5 + 5 * n + seed)) ** .7; flat = 1 - np.exp(-(np.abs(a - TAU / 4) / .27) ** 4); k = np.clip((v - .1) / .5, 0, 1) ** .8 * flat        # sharp valleys, round ridges
    x = np.cos(a) * (w + .012 * k * fold); z = np.sin(a) * d + (.026 * k * fold + .018 * (m - .5) * flat * np.clip(v * 8, 0, 1)) * np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .5 + d + .012 + .02 * v; y = -v * L + (.035 * np.sin(a * 2 + seed) + .02 * (n - .5)) * v - .05 * (np.abs(np.cos(a)) ** 2) * np.exp(-((v - .1) / .1) ** 2)
    G = np.stack([x, y, z], 2); o = [surf(G, 'oilskin', angle=80), surf((G * np.array([.9, 1, .88]) + [0, .002, .006])[::-1], 'oilskin', angle=80).tint(.3)]
    for s in (-1, 1):                                                          # sleeves come out of the shoulder, flatten, and crease at the elbow
        q = smooth_path([[s * .08, -.085, .062], [s * .135, -.135, .066], [s * .172, -.22, .07], [s * .19, -.4, .082 + .01 * s], [s * .182, -.56, .1], [s * .176, -.74, .105]], 9); t = np.linspace(0, 1, len(q)); r = np.interp(t, [0, .12, .25, .6, 1], [.018, .038, .048, .046, .046]) * (1 + .1 * np.sin(t * 31 + seed + s) * np.exp(-((t - .6) / .2) ** 2) + .05 * np.sin(t * 13 + s))
        sl = tube(q, r, 'oilskin', 26, flat=.52, angle=80); P = sl.P.reshape(-1, 3); sl.P = (P + np.stack([fbm3(P, 9, 2, seed + 3 + c) - .5 for c in range(3)], 1) * [.03, .01, .04]).reshape(sl.P.shape); sl.N = corner_normals(sl.P, 80); o.append(sl)
    h = np.linspace(TAU * .25 + .32, TAU * 1.25 - .32, 40); pr = np.array([(0, -.02), (.004, .016), (.012, .024), (.026, .014), (.045, -.018), (.056, -.05)]); cg = np.stack([np.stack([np.cos(h) * (.058 + e), np.full_like(h, -.03 + y_) + .008 * np.sin(h * 3 + seed) * (e > .02), .048 + np.sin(h) * (.036 + e * .55)], 1) for e, y_ in pr], 1)  # turned-down collar, open in front
    o.append(surf(cg, 'oilskin', angle=80))
    fz = lambda yy: np.interp(yy, -G[nu // 4, :, 1], G[nu // 4, :, 2])
    st = np.linspace(.14, L * .96, 30); fx = .028; fl = np.stack([np.stack([np.full_like(st, e), -st, np.array([fz(q_) for q_ in st]) + .004 - .004 * (abs(e) > .027)], 1) for e in (-fx, -fx + .003, fx - .003, fx)], 1); o.append(surf(fl, 'oilskin', angle=60))  # button flap
    for p in o: p.tint(*tint)
    o[1].tint(.3)
    for b in range(5): o.append(lathe([(.011, 0), (.01, .003), (0, .004)], 'iron', 12).rx(90).move(0, -.2 - b * .17, fz(.2 + b * .17) + .005))
    o.append(tube(smooth_path([[-.02, -.02, .03], [0, .03, .03], [.02, -.02, .03]], 5), .003, 'fabric', 5).tint(.1)); return [p.dirty(.8, 2.5, seed, low=-L).dirty(.6, 11, seed + 3) for p in o]                 # old, greasy, dark at the hem


# ---------- service room ----------
def fusebox():
    o = [box(.62, .86, .03, 'metalpaint', .004, (2, 3, 1)).move(0, 0, .015), *[box(.03, .86, .17, 'metalpaint', .005, (1, 3, 1)).move(s * .295, 0, .09) for s in (-1, 1)], *[box(.62, .03, .17, 'metalpaint', .005, (2, 1, 1)).move(0, s * .415, .09) for s in (-1, 1)], pic('fuses', .54, .42, (0, 0, 1, 1)).move(0, .17, .0315), box(.54, .02, .05, 'iron', .004).move(0, -.06, .05)]
    for p in o: p.C = p.C * (np.array([.36, .38, .37]) if p.mat == 'metalpaint' else 1)
    for k in range(3): o.append(tube(smooth_path([[-.18 + k * .18, .42, .09], [-.18 + k * .18, .75, .09], [-.18 + k * .16, 1.0, .05], [-.18 + k * .16, 1.75, .04]], 5), .018, 'iron', 10)); o.append(lathe([(.026, 0), (.026, .03), (.019, .035)], 'iron', 8).move(-.18 + k * .18, .43, .09))
    o += [box(.2, .2, .07, 'metalpaint', .01, seg=2).move(.13, -.25, .06).tint(.08), box(.012, .05, .008, 'metalpaint', .002).move(.13, -.17, .098).tint(.6)]
    return [p.dirty(.45, 3, 4) for p in o]
def fuse(): return [lathe([(.021, 0), (.023, .008), (.021, .02), (.021, .05), (.014, .056), (0, .057)], 'metalpaint', 18).rx(90).tint(.72, .7, .64), lathe([(.008, 0), (.008, .004), (0, .005)], 'brass', 10).rx(90).move(0, 0, .056)]
def fusedoor(): return [p.dirty(.5, 3, 7) for p in (box(.62, .86, .014, 'metalpaint', .005, (2, 3, 1)).move(.31, 0, 0).tint(.36, .38, .37), box(.52, .74, .01, 'metalpaint', .004, (2, 3, 1)).move(.31, 0, .01).tint(.33, .35, .34), knob(.014, 'iron').move(.57, 0, .008), pic('labels', .2, .1, (.5, 0, .75, .55)).move(.31, .22, .0155))]
def breaker(): return [box(.03, .1, .024, 'metalpaint', .006, seg=2).move(0, .045, .012).tint(.42, .07, .05), cyl(.014, .05, 'iron', 12).rz(90).move(.025, 0, .01)]


def handtank():
    """Ten litres on two brackets: riveted drum, sight glass, filler cap, brass cock and a copper pipe up to the lamp."""
    o = [lathe([(0, 0), (.145, 0), (.155, .008), (.152, .02), (.152, .33), (.155, .342), (.145, .35), (.05, .362), (.045, .385), (.05, .39), (.05, .405), (0, .408)], 'metalpaint', 36).tint(.35, .15, .11).dirty(.6, 3, 5)]
    for y in (.06, .29): o += [torus(.154, .006, 'iron', 36, 6).move(0, y, 0), box(.05, .03, .1, 'iron', .004).move(0, y, -.19)]
    o += [lathe([(.009, .05), (.009, .31)], 'glassjar', 12).move(.11, 0, .125), *[box(.03, .024, .04, 'brass', .005).move(.11, y, .118) for y in (.045, .315)], tube(smooth_path([[0, 0, 0], [0, -.06, 0], [0, -.1, .0], [-.06, -.14, -.05], [-.2, -.14, -.15], [-.26, -.05, -.18], [-.26, .6, -.18], [-.26, 2.0, -.18]], 5), .011, 'brass', 10), lathe([(.02, -.02), (.022, 0), (.02, .02)], 'brass', 12).move(0, -.06, 0), *[torus(.014, .004, 'brass', 12, 6).move(-.26, y, -.18) for y in (.3, .9, 1.5)], box(.5, .03, .08, 'iron', .004).move(0, -.02, -.19)]
    return o
def cock(): return [box(.11, .012, .018, 'brass', .004).move(.03, 0, 0), cyl(.011, .04, 'brass', 12).rx(90).move(0, 0, -.012), lathe([(0, -.012), (.012, 0), (0, .012)], 'metalpaint', 12).move(.088, 0, 0).tint(.4, .06, .04)]
def jerry(tint, open_=True):
    """Pressed-steel fuel can with its cross of ribs and three handles."""
    o = [box(.345, .44, .165, 'metalpaint', .03, (3, 4, 1), 3).move(0, .22, 0).tint(*tint)]
    for s in (-1, 1): o += [tube(np.array([[-.12 * s2, .07, s * .083], [0, .2, s * .083], [.12 * s2, .33, s * .083]]), .008, 'metalpaint', 7, flat=.5).tint(*tint) for s2 in (-1, 1)]
    for z in (-.05, 0, .05): o.append(tube(smooth_path([[-.1, .435, z], [-.09, .475, z], [.03, .475, z], [.045, .435, z]], 4), .009, 'metalpaint', 8).tint(*tint))
    o += [lathe([(.03, .43), (.03, .47), (.026, .474), (.022, .45)], 'metalpaint', 16).tint(*tint).move(.12, 0, 0), *([tube(smooth_path([[.15, .46, 0], [.19, .47, 0], [.21, .44, 0]], 4), .005, 'iron', 7), cyl(.031, .014, 'metalpaint', 16).rz(-70).move(.222, .415, 0).tint(*tint)] if open_ else [cyl(.033, .016, 'metalpaint', 16).move(.12, .472, 0).tint(*tint)])]; return [p.dirty(.6, 4, 3, low=0) for p in o]
def bigbulb(glass='glassjar'): return [lathe([(0, .33), (.03, .325), (.062, .3), (.078, .255), (.078, .21), (.06, .165), (.036, .13), (.032, .105)][::-1], glass, 26), lathe([(0, 0), (.012, .002), (.02, .012), (.034, .016), (.036, .05), (.034, .1), (.038, .106), (.03, .112)], 'brass', 22), *[bar([s * .012, .11, 0], [s * .02, .2, 0], .0015) for s in (-1, 1)], coil(.006, .012, 4, .0011, 'iron', 8, 4).rz(90).move(.022, .2, 0)]
def crate():
    o = []; w, d, h = .62, .46, .34
    for s in (-1, 1):
        for k in range(3): o += [box(w, h / 3 - .008, .016, 'wood', .003, (4, 1, 1)).uvshift(k * .2, k * .31).move(0, h / 6 + k * h / 3, s * d / 2), box(.016, h / 3 - .008, d - .016, 'wood', .003, (1, 1, 3)).uvshift(k * .3, k * .17).move(s * w / 2, h / 6 + k * h / 3, 0)]
        o += [box(.045, h, .018, 'wood', .003).move(x, h / 2, s * (d / 2 + .016)) for x in (-w / 2 + .03, w / 2 - .03)]
    o.append(box(w - .02, .015, d - .02, 'wood', .002).move(0, .012, 0)); r = np.random.default_rng(5)
    for k in range(170): x, z, a = r.uniform(-w / 2 + .05, w / 2 - .05), r.uniform(-d / 2 + .05, d / 2 - .05), r.uniform(0, TAU); L = r.uniform(.05, .13); y = h - .1 + r.uniform(-.03, .05); q = tube(np.array([[x - L * np.cos(a), y - r.uniform(0, .03), z - L * np.sin(a)], [x, y + r.uniform(0, .025), z], [x + L * np.cos(a), y - r.uniform(0, .03), z + L * np.sin(a)]]), .0022, 'fabric', 3, caps=False); q.P[..., 0] = np.clip(q.P[..., 0], -w / 2 + .012, w / 2 - .012); q.P[..., 2] = np.clip(q.P[..., 2], -d / 2 + .012, d / 2 - .012); o.append(q.tint(*(np.array([.5, .42, .3]) * r.uniform(.6, 1.1))))
    o.append(box(w - .03, .01, d - .03, 'fabric', .002).move(0, h - .12, 0).tint(.26, .21, .15)); return [p.dirty(.4, 4, 2) for p in o]


def winch():
    """Two cast side frames, drum, big gear, and a jib that puts the rope over the shaft. Front +z is the side you stand on; the shaft is behind."""
    o = []
    for s in (-1, 1): o += [extrude([(-.17, 0), (.17, 0), (.15, .05), (.055, .62), (.045, .78), (-.045, .78), (-.055, .62), (-.15, .05)], .028, 'iron', .006).ry(90).move(s * .2, 0, 0), box(.05, .035, .4, 'iron', .006).move(s * .2, .016, 0), cyl(.03, .05, 'brass', 16).rz(90).move(s * .225, .7, 0), *[lathe([(.014, 0), (.014, .012), (0, .016)], 'iron', 6).move(s * .2, .034, z) for z in (-.17, .17)]]
    o += [bar([-.2, .2, 0], [.2, .2, 0], .014), tube(smooth_path([[.2, .05, -.12], [.2, .9, -.12], [.2, 1.7, -.12], [.16, 1.98, -.2], [.02, 2.06, -.42], [0, 2.06, -.52]], 6), .026, 'iron', 12), *[torus(.03, .008, 'iron', 16, 6).move(.2, y, -.12) for y in (.3, .74, 1.3)], box(.02, .13, .07, 'iron', .006).move(-.026, 2.03, -.55), box(.02, .13, .07, 'iron', .006).move(.026, 2.03, -.55), lathe([(.05, -.014), (.04, -.004), (.04, .004), (.05, .014)], 'brass', 24).rz(90).move(0, 2.0, -.55), tube(np.array([[0, .76, .04], [0, 1.3, -.2], [0, 2.045, -.535]]), .008, 'fabric', 7).tint(.35, .28, .2)]
    return [p.dirty(.35, 4, 3) for p in o]
def winch_drum():
    """Turns on its axle (x). Rope wound on, spur gear at one end, crank at the other."""
    o = [cyl(.065, .3, 'iron', 28).rz(90).move(.15, 0, 0), *[lathe([(.02, 0), (.115, 0), (.118, .006), (.115, .014), (.02, .014)], 'iron', 36).rz(90).move(x, 0, 0) for x in (-.14, .15)]]; t = np.linspace(0, TAU * 15, 15 * 14); o.append(tube(np.stack([-.12 + .24 * np.abs((t / TAU / 15 * 2) % 2 - 1), .073 * np.cos(t), .073 * np.sin(t)], 1), .0085, 'fabric', 6).tint(.4, .32, .23)); g = []
    for k in range(40): a = k * TAU / 40; g += [(.128 * np.cos(a - .05), .128 * np.sin(a - .05)), (.142 * np.cos(a - .025), .142 * np.sin(a - .025)), (.142 * np.cos(a + .025), .142 * np.sin(a + .025)), (.128 * np.cos(a + .05), .128 * np.sin(a + .05))]
    o += [extrude(g, .022, 'iron', .002).ry(90).move(-.165, 0, 0), bar([-.26, 0, 0], [.3, 0, 0], .016), box(.018, .3, .035, 'iron', .005).move(.29, .13, 0), lathe([(.012, 0), (.018, .01), (.019, .07), (.014, .11), (0, .114)], 'wood', 16).rz(-90).move(.3, .26, 0)]; return [p.dirty(.3, 5) for p in o]
def hook_(): return [lathe([(0, .1), (.03, .085), (.04, .05), (.03, .012), (0, 0)][::-1], 'iron', 18), tube(smooth_path([[0, 0, 0], [0, -.04, 0], [.035, -.08, 0], [.03, -.13, 0], [-.02, -.145, 0], [-.045, -.11, 0]], 5), np.r_[np.full(18, .0095), np.linspace(.0095, .003, 8)], 'iron', 9)]


def service(rm):
    R = 2.8; th = theta(5); ring_ = lambda n, p, phi, r, y=0, **k: rm.prop(n, p, th + phi, r, y, **k); a = th + 128; b = R - .05; loc = lambda x, y, z: W(a, b) + rot('y', -a) @ np.array([x, y, z]); FY = 1.45
    ring_('fusebox', fusebox(), 128, b, FY); rm.prop('fusebox_door', fusedoor(), at=loc(-.31, FY, .18), yaw=-a - 118, move=True); rm.prop('breaker', breaker(), at=loc(.13, FY - .27, .095), yaw=-a, move=True)
    for k in range(12): rm.prop(f'fuse_{k + 1}', fuse(), at=loc(-.205 + (k % 4) * .1365, FY + .275 - (k // 4) * .125, .034), yaw=-a, move=k < 4)
    rm.mark('fusebox_back', at=loc(-.34, FY - .2, .06)); rm.mark('fusebox_front', at=loc(0, 0, .7)); rm.colbox(a, b - .09, FY - .43, (.62, .86, .2), surface='iron')
    ring_('hand_tank', handtank(), 160, R - .24, 1.12); ta = th + 160; rm.prop('handtank_cock', cock(), at=W(ta, R - .24, 1.06) + rot('y', -ta) @ np.array([0, 0, .025]), yaw=-ta, move=True); rm.prop('handtank_level', [lathe([(0, 0), (.0065, 0), (.0065, 1), (0, 1)], 'metalpaint', 8).tint(.16, .05, .03)], at=W(ta, R - .24, 1.175) + rot('y', -ta) @ np.array([.11, 0, .125]), yaw=-ta, move=True)
    ring_('emergency_can', jerry((.42, .09, .07)), 178, R - .22, yaw=-(th + 178) + 14); rm.prop('dust_ring', [lathe([(.1, 0), (.17, .001)][::-1], 'tower_dirt', 24)], at=W(th + 189, R - .3, .004), yaw=0)
    c = th + 219; ring_('bulb_crate', crate(), 219, R - .33); rm.colbox(c, R - .33, 0, (.64, .34, .48)); q = lambda x, y, z: W(c, R - .33) + rot('y', -c) @ np.array([x, y, z])
    for k in range(6): i = rm.prop(f'spare_bulb_{k + 1}', [p.rz(-90).ry(8 * (k % 3) - 8 + (180 if k % 2 else 0)) for p in bigbulb()], at=q(-.13 * (-1) ** (k % 2), .335 - .01 * (k // 2), -.13 + (k // 2) * .13), yaw=-c, move=True)
    wa = th + 196; rm.prop('winch', winch(), W(0, 0, 0) is not None and wa, .88, yaw=-wa + 180); rm.colbox(wa, .88, 0, (.5, .85, .38), surface='iron'); rm.prop('winch_drum', winch_drum(), at=W(wa, .88, .7), yaw=-wa + 180, move=True); piv = W(wa, .33, 2.0); rm.mark('winch_pulley', at=piv); rm.mark('winch_crank', at=W(wa, 1.1, .95)); rm.prop('winch_rope', [tube(np.array([[0, 0, 0], [0, -.5, 0], [0, -1, 0]]), .008, 'fabric', 7).tint(.38, .3, .22)], at=piv, yaw=0, move=True, lit=False, shaft=True); rm.prop('winch_hook', hook_(), at=piv - [0, .5, 0], yaw=0, move=True, lit=False, shaft=True)
    tr = [box(.62, .7, .36, 'metalpaint', .02, (3, 3, 2), 2).move(0, .41, 0).tint(.28, .3, .3), *[box(.02, .56, .05, 'metalpaint', .004, (1, 3, 1)).move(-.27 + k * .077, .4, .2).tint(.28, .3, .3) for k in range(8)], *[lathe([(.03, 0), (.045, .02), (.03, .035), (.045, .055), (.03, .07), (.02, .1)], 'metalpaint', 16).move(x, .76, 0).tint(.28, .13, .08) for x in (-.18, 0, .18)], *[tube(smooth_path([[x, .85, 0], [x, 1.05, 0], [x * .6, 1.6, -.1], [x * .5, 3.3, -.14]], 5), .014, 'fabric', 8).tint(.07) for x in (-.18, 0, .18)], pic('plate', .16, .12, (.1, .2, .9, .8)).move(0, .62, .1815), *[box(.06, .06, .4, 'iron', .005).move(x, .03, 0) for x in (-.24, .24)]]; ring_('transformer', [p.dirty(.5, 3, 6, low=0) for p in tr], 98, R - .24); rm.colbox(th + 98, R - .24, 0, (.64, .8, .42), surface='iron')
    Rc = R - 1.2; rg = [bar([-.3, 0, .05], [.3, 0, .05], .009, 'iron', 8, 3), *[bar([s * .3, 0, 0], [s * .3, 0, .05], .009) for s in (-1, 1)]]
    for k in range(4):
        u, v = np.meshgrid(np.linspace(0, 1, 9), np.linspace(-1, 1, 15), indexing='ij'); n = np.sin(u * 9 + k) * .012 * np.abs(v); x = -.22 + k * .135 + (u - .5) * .11 * (1 + .3 * np.abs(v)); L = .2 + .05 * (k % 3); y = .012 - np.abs(v) * L * np.where(v > 0, 1, .7); z = .05 + np.sign(v) * np.minimum(np.abs(v) * 8, 1) * .014 + n; rg.append(cloth(np.stack([x, y, z], 2), 'fabric', .004).tint(*((.34, .33, .3), (.3, .2, .17), (.24, .27, .28), (.4, .38, .33))[k]).dirty(.9, 6, k))
    ring_('rags', rg, 262, Rc - .0, 1.35); ring_('hooks_service', hooks(3, .45), 292, Rc - .03, 1.72); light(rm, 'service', th + 165, 1.35, 3.3, .7, shade=False); rm.prop('mirror_service', mirror_arm(), at=(0, 0, 0), yaw=160, move=True, hide=True)


# ---------- lamp room ----------
def prism_ring(r, y0, y1, d, a0, a1, seg, tilt=0.):
    """One glass ring of the lens: flat inside, a wedge outside that throws light level."""
    m = (y0 + y1) / 2 + tilt; return lathe([(r - .012, y1 - .004), (r - .012, y0 + .004), (r, y0 + .002), (r + d, m), (r, y1 - .002), (r - .012, y1 - .004)], 'lensglass', seg, angle=20, a0=a0, a1=a1)
def bullseye(r, R):
    """The front panel: a round boss and the stepped rings round it, bent to the barrel, facing north (-z)."""
    o = []; rs = [0, .085, .125, .16, .19, .218, .243, .266, .287, .306]
    for k in range(len(rs) - 1):
        a, b = rs[k], rs[k + 1]; prof = [(a, .05), (a + (b - a) * .5, .036), (b - .003, .012), (b - .001, .0)] if k else [(0, .07), (.03, .066), (.06, .05), (.08, .026), (.084, 0)]
        o.append(lathe([(x, h) for x, h in prof][::-1], 'lensglass', 48, angle=20))
    for p in o: p.rx(-90); p.P[..., 2] += -np.sqrt(np.maximum(0, R * R - p.P[..., 0] ** 2)) + 0; p.N = corner_normals(p.P, 20)
    return o
def lens():
    """Revolving optic, pivot at the focal point. Rows of prisms above and below, a bullseye to the front, a polished mirror behind."""
    o = []; R = .84; bf = 42                                                      # half angle of the front panel
    for s in (-1, 1):
        for k in range(8): y = .33 + k * .07; r = R - .0032 * k * k; o.append(prism_ring(r, *(sorted((s * y, s * (y + .066)))), .045, 0, 360, 72, s * -.018))
    for k in range(9): y = -.315 + k * .07; d = .03 + .02 * abs(k - 4) / 4; o.append(prism_ring(R, y, y + .066, d, bf, 360 - bf, 54, (4 - k) * .004))
    for s in (-1, 1): o += [prism_ring(R, *(sorted((s * .31, s * .33))), .02, -bf, bf, 20)]
    be = [patch([-.56, -.3, 0], [.56, -.3, 0], [.56, .3, 0], [-.56, .3, 0], 'lensglass', 21, 11)]; p = be[0]; p.ry(180); ang = p.P[..., 0] / .56 * np.radians(bf); p.P[..., 2] = -np.cos(ang) * (R - .002); p.P[..., 0] = np.sin(ang) * (R - .002); p.N = corner_normals(p.P, 30); o += be + bullseye(0, R)
    fr = []
    for y, r, h in ((-.93, .87, .05), (.9, .72, .04)): fr.append(lathe([(r - .05, y), (r + .02, y), (r + .03, y + .01), (r + .03, y + h - .01), (r + .02, y + h), (r - .05, y + h), (r - .05, y)], 'brass', 72, angle=30))
    for y in (-.325, .32): fr.append(lathe([(R - .02, y - .01), (R + .05, y - .01), (R + .05, y + .01), (R - .02, y + .01), (R - .02, y - .01)], 'brass', 72, angle=30))
    for a in (bf, 90, 138, 180, 222, 270, 360 - bf):                            # vertical ribs follow the curve of the rings
        y = np.linspace(-.9, .91, 15); k = np.maximum(0, (np.abs(y) - .33) / .07); rr = R - .0032 * k * k + .035; fr.append(tube(np.stack([rr * np.sin(np.radians(a)), y, -rr * np.cos(np.radians(a))], 1), .016, 'brass', 8))
    fr += [lathe([(.0, .98), (.05, .975), (.06, .95), (.1, .945), (.13, .925), (.7, .925), (.7, .915), (.0, .915)], 'brass', 48, angle=30), *[tube(np.array([W(a, .1, .93), W(a, .4, .955), W(a, .7, .93)]), .014, 'brass', 8) for a in range(0, 360, 45)]]
    mir = lathe([(.02, .24), (.2, .2), (.3, .12), (.34, 0), (.3, -.12), (.2, -.2), (.02, -.24)], 'mirror', 24, a0=130, a1=230, inward=True); return o, fr + [mir, *[bar(W(a, .33, 0), W(a, .8, 0), .01, 'brass') for a in (140, 220)]]
def gear_ring():
    """Toothed brass wheel under the lens; worn bright where hands have pushed it round from the wrong side."""
    o = [lathe([(.74, -.06), (.9, -.06), (.9, 0), (.74, 0), (.74, -.06)], 'brass', 96, angle=30)]; g = []
    for k in range(96): a = k * TAU / 96; o.append(rbox(.03, .05, .03, 'brass', .004).ry(-np.degrees(a)).move(*W(np.degrees(a), .912, -.03)))
    return [*o, *[box(.045, .03, .74, 'brass', .006).ry(-a).move(*W(a, .38, -.03)) for a in range(0, 360, 60)], lathe([(0, -.07), (.1, -.07), (.1, .01), (.08, .02), (0, .02)], 'brass', 30)]
def socket(): return [lathe([(.05, -.9), (.045, -.5), (.06, -.3), (.07, -.28), (.07, -.25), (.03, -.24), (.03, -.19), (0, -.19)], 'brass', 26), *[tube(smooth_path([[.03 * np.cos(a), -.3, .03 * np.sin(a)], [.13 * np.cos(a), -.28, .13 * np.sin(a)], [.14 * np.cos(a), -.2, .14 * np.sin(a)]], 4), .01, 'brass', 8) for a in (.5, 2.6, 4.7)]]


def lamp(rm):
    R = 2.6; L = LENS_Y; gl, fr = lens(); c = (0, L, 0); rm.prop('lens', [*fr, *[p.move(0, -.93, 0) for p in gear_ring()], *socket()], at=c, yaw=0, move=True); rm.prop('lens_glass', gl, at=c, yaw=0, move=True, lit=False, parent='lens')
    for k, (x, z) in enumerate(((0, 0), (.13, .055), (-.11, .085))): rm.prop(f'lamp_bulb_{k + 1}', [p.scale(.8) if k else p for p in bigbulb('glow_lamp')], at=(x, L - .2, z), yaw=0, move=True, lit=False, parent='lens')
    ped = [lathe([(.56, 0), (.6, 0), (.6, .03), (.57, .05), (.53, .05), (.53, 0), (.56, 0)], 'iron', 48, angle=30), lathe([(.5, .84), (.72, .84), (.74, .86), (.74, .895), (.72, .905), (.5, .905), (.5, .84)], 'iron', 64, angle=30)]
    for a in range(20, 380, 60): ped += [tube(smooth_path([W(a, .565, .03), W(a, .55, .3), W(a, .565, .62), W(a, .63, .85)], 5), np.linspace(.034, .026, 16), 'iron', 12), box(.03, .14, .1, 'iron', .006).ry(-a).move(*W(a, .6, .8)), lathe([(0, -.02), (.026, -.018), (.028, 0), (.026, .018), (0, .02)], 'brass', 18).rx(90).ry(-a).move(*W(a, .66, .925))]
    ped += [tube(arc(.556, 0, 360, .42, 49), .012, 'iron', 8, caps=False, closed=True)]; rm.prop('pedestal', [p.dirty(.35, 3, 3) for p in ped], at=(0, 0, 0), yaw=0); rm.col('iron', *[q for q in (cyl_col(.92, FLOOR['lamp'], FLOOR['lamp'] + 2.9),)])
    # hand wheel on its column, driving the gear through a pinion
    wa, wr = 318, 1.42; col_ = [lathe([(.12, 0), (.125, .02), (.1, .04), (.05, .07), (.04, .2), (.045, .5), (.04, .84), (.06, .87), (.065, .98), (.05, 1.02), (0, 1.03)], 'iron', 28), bar([0, .95, -.36], [0, .95, .11], .018, 'brass', 12, 4), lathe([(.055, 0), (.055, .05), (.03, .06)], 'brass', 20).rx(-90).move(0, .95, -.33), tube(np.array([[0, .97, -.36], [0, .94, -.44], [0, .9, -.5]]), .03, 'iron', 10)]; rm.prop('wheel_column', [p.dirty(.3, 4) for p in col_], wa, wr, yaw=-wa + 180); hw = [torus(.3, .017, 'brass', 48, 10).rx(90), torus(.27, .006, 'brass', 40, 6).rx(90), lathe([(0, -.03), (.045, -.03), (.05, 0), (.04, .035), (0, .04)], 'brass', 22).rx(90)]
    for k in range(6): a = k * TAU / 6; hw += [leg([.03 * np.cos(a), .03 * np.sin(a), 0], [.3 * np.cos(a), .3 * np.sin(a), 0], .011, .008, 'brass'), lathe([(.016, 0), (.02, .03), (.017, .07), (.02, .095), (0, .105)], 'wood', 14).rz(-90 + np.degrees(a)).move(.315 * np.cos(a), .315 * np.sin(a), 0).tint(.55)]
    wp = W(wa, wr + .125, .95); rm.prop('wheel', hw, at=wp, yaw=-wa + 180, move=True); rm.mark('wheel_stand', wa, wr + .68, 0, yaw=-wa); rm.colbox(wa, wr, 0, (.3, 1.05, .3), surface='iron')
    # switchboard
    sa, sr = 246, R - .2; sb = [box(.58, .74, .035, 'stone', .006, (3, 4, 1), 2).move(0, 1.35, 0).tint(.14), *[box(.05, 1.72, .04, 'iron', .005, (1, 5, 1)).move(s * .24, .86, -.04) for s in (-1, 1)], *[box(.14, .02, .12, 'iron', .004).move(s * .24, .01, -.04) for s in (-1, 1)], *[bolt(s * .25, 1.35 + t * .33, .018, .012, 'brass') for s in (-1, 1) for t in (-1, 1)]]
    sb += [*[q.move(.14, 1.54, .018) for q in (lathe([(0, 0), (.115, 0), (.12, .01), (.118, .04), (.108, .046), (.102, .03), (0, .03)], 'brass', 40).rx(90),)], *[lathe([(0, 0), (.03, 0), (.034, .008), (.03, .02), (0, .022)], 'metalpaint', 16).rx(90).move(-.16 + k * .1, 1.07, .018).tint(*t) for k, t in enumerate(((.35, .05, .04), (.06, .2, .1), (.2, .2, .2)))], *[box(.05, .05, .045, 'metalpaint', .006).move(-.13 + s * .055, y, .04).tint(.5, .46, .4) for s in (-1, 1) for y in (1.26, 1.5)], *[box(.022, .05, .05, 'brass', .003).move(-.13 + s * .055, y, .08) for s in (-1, 1) for y in (1.26, 1.5)], *[tube(smooth_path([[x, .98, -.02], [x, .6, -.03], [x * 1.2, .2, .0], [x * 1.3, .01, .05]], 4), .012, 'fabric', 8).tint(.07) for x in (-.12, -.06, .05)], pic('plate', .13, .1, (.1, .2, .9, .8)).move(.14, 1.33, .019)]
    gd = pic('gauge', .204, .204); g = np.linspace(-.102, .102, 20); X = np.stack(np.meshgrid(g, g, indexing='ij'), 2); f = surf(np.stack([X[..., 0], X[..., 1], X[..., 0] * 0], 2), 'atlas', off=False, tile=1); u0, v0, u1, v1 = rect('gauge'); f.U = np.stack([u0 + (u1 - u0) * (f.P[..., 0] / .204 + .5), v0 + (v1 - v0) * (f.P[..., 1] / .204 + .5)], 2); sb.append(clip_disc(f, .1035).move(.14, 1.54, .0495)); rm.prop('switchboard', [p.dirty(.3, 4) if p.mat != 'atlas' else p for p in sb], sa, sr); sl = lambda x, y, z: W(sa, sr) + rot('y', -sa) @ np.array([x, y, z]); rm.colbox(sa, sr, 0, (.6, 1.72, .14), surface='iron')
    sw = [*[box(.016, .27, .03, 'brass', .003).move(s * .055, .135, .0) for s in (-1, 1)], box(.17, .035, .035, 'metalpaint', .008, seg=2).move(0, .255, .0).tint(.06), bar([-.075, 0, 0], [.075, 0, 0], .009, 'iron'), lathe([(.012, 0), (.014, .02), (.022, .06), (.024, .12), (.018, .16), (0, .17)], 'wood', 18).rx(90).move(0, .255, .015).tint(.35)]; rm.prop('big_switch', sw, at=sl(-.13, 1.26, .085), yaw=-sa, move=True); rm.prop('lamp_dial_needle', [box(.005, .085, .003, 'metalpaint', .001).move(0, .028, 0).tint(.35, .04, .03), cyl(.008, .005, 'brass', 12).rx(90)], at=sl(.14, 1.54, .056), yaw=-sa, move=True); rm.mark('switch_front', at=sl(0, 0, .75))
    pb = [box(.46, .62, .02, 'wood', .004, (2, 3, 1)).tint(.35), pic('poster', .42, .56).move(0, 0, .0108), *[box(.46, .022, .03, 'metalpaint', .004).move(0, s * .3, .004).tint(.2) for s in (-1, 1)], *[box(.022, .62, .03, 'metalpaint', .004).move(s * .22, 0, .004).tint(.2) for s in (-1, 1)]]; rm.prop('poster', pb, 202.5, R - .06, 1.32); rm.prop('cradle_lamp', cradle(), 292.5, R - .05, 1.15); rm.prop('speaking_tube_lamp', speaking(0, 1.5, 1.38), 211, R - .1)
    sh = [box(.5, .02, .18, 'wood', .004, (2, 1, 1)).tint(.5), *[bar([s * .2, -.0, .0], [s * .2, -.14, -.08], .007) for s in (-1, 1)], *[q.move(-.14, .01, 0) for q in tin(.04, .1, (.3, .31, .3), 2)], cloth(np.stack([*(lambda u, v: (u * .1 + .09, .016 + .03 * np.maximum(0, fbm3(np.stack([u.ravel() * 2, v.ravel() * 2, u.ravel() * 0], 1), 1.5, 3).reshape(u.shape)) * (1 - u * u) * (1 - v * v) * 2, -v * .07))(*np.meshgrid(np.linspace(-1, 1, 11), np.linspace(-1, 1, 9), indexing='ij'))], 2), 'fabric', .005).tint(.38, .36, .31).dirty(.9, 8)]; rm.prop('shelf_lamp', sh, 22.5, R - .12, .95)
    rm.prop('glass_cloth', [cloth(np.stack([*(lambda u, v: (u * .09, -v * .3 - .02, .02 + .012 * np.sin(u * 7) * v))(*np.meshgrid(np.linspace(-1, 1, 11), np.linspace(0, 1, 9), indexing='ij'))], 2)[::-1], 'fabric', .005).tint(.42, .41, .37).dirty(.9, 8)], 337.5, R - .05, 1.0)
    for k in range(8): rm.mark(f'pane_{k}', k * 45, R - .05, 1.5)
    rm.mark('bulb_change', W(0, 0, 0) is not None and 45, .95, 1.75); rm.mark('shaft_lamp', 315, 1.0, .9); rm.mark('lens_centre', at=c)
def cyl_col(r, y0, y1, n=20): v = np.linspace(0, 360, n + 1); return strip([W(a, r, y1) for a in v], [W(a, r, y0) for a in v])[:, ::-1]


# ---------- cellar ----------
def armchair():
    """Silas's chair: square, black oak, arms worn pale by sixty years of the same two hands."""
    o = []; T = (.3, .27, .24)
    for x in (-.29, .29): o += [box(.065, .62, .065, 'wood', .008, (1, 3, 1), 2).move(x, .31, .24), box(.065, 1.22, .065, 'wood', .008, (1, 5, 1), 2).rx(-5).move(x, .6, -.27), box(.085, .035, .6, 'wood', .012, (1, 1, 3), 3).move(x, .64, -.0), box(.03, .08, .46, 'wood', .005, (1, 1, 2)).move(x, .38, -.01), box(.03, .05, .46, 'wood', .005).move(x, .12, -.01)]
    o += [box(.56, .04, .52, 'wood', .012, (3, 1, 3), 2).move(0, .43, .0), *[box(.1, .62, .018, 'wood', .005, (1, 3, 1)).rx(-5).move(-.2 + k * .133, .82, -.285) for k in range(4)], box(.6, .1, .04, 'wood', .01, (3, 1, 1), 2).rx(-5).move(0, 1.15, -.315), box(.56, .05, .03, 'wood', .006).move(0, .12, .24)]; [p.tint(*T).dirty(.45, 4, 2, low=0) for p in o]
    for p in (o[2], o[7]): q = p.P; w = np.exp(-((q[..., 2] - .16) / .1) ** 2)[..., None]; p.C = p.C * (1 - w) + w * np.array([.85, .74, .6])
    return o + [cloth(np.stack([*(lambda u, v: (u * .24, .462 + .02 * (1 - u ** 4) * (1 - v ** 4), -v * .22))(*np.meshgrid(np.linspace(-1, 1, 13), np.linspace(-1, 1, 11), indexing='ij'))], 2), 'fabric', .012).tint(.22, .2, .18).dirty(.8, 5)]
def bowl(): return [lathe([(0, .004), (.05, 0), (.06, .006), (.1, .045), (.112, .062), (.108, .066), (.096, .048), (.05, .014), (0, .012)], 'metalpaint', 30).tint(.5, .52, .5).dirty(.6, 8, 3), lathe([(0, .044), (.093, .044)][::-1], 'glasswet', 26).tint(.03, .05, .05)]


def cellar(rm, kit):
    from tower_shell import WELL
    wx, wz = WELL; ca = 62; d = np.array([np.sin(np.radians(ca)), 0, -np.cos(np.radians(ca))]); p = np.array([wx, 0, wz]) + np.array([.74, 0, .68]) / 1.005 * 1.72; yaw = np.degrees(np.arctan2(wx - p[0], wz - p[2])); rm.prop('silas_chair', armchair(), at=p, yaw=yaw); rm.colbox(at=p, yaw=yaw, size=(.66, 1.2, .62)); rm.mark('silas_seat', at=p + [0, .47, 0], yaw=yaw); rm.prop('eye_bowl', bowl(), at=p + rot('y', yaw) @ np.array([.55, 0, .2]), yaw=20, move=True)
    R = 3.7; n = 0                                                                # the tally: 21,900 strokes, one sheet of them repeated round the wall
    for a in (196, 222, 248, 274, 300, 326):
        for row in range(3 if 220 < a < 310 else 2): n += 1; rm.add(on_cyl(pic('tally', 1.62, .46, mat='atlas_decal', nu=14), R - .03, a + 4 * (row % 2)).move(0, -4.5 + .95 + row * .52, 0))
    rm.mark('tally', 248, R - .1, 1.5); rm.prop('tin_cup', [lathe([(0, .002), (.03, 0), (.035, .004), (.038, .075), (.04, .08), (.036, .076), (.032, .008), (0, .008)], 'iron', 20).rz(84).move(0, .036, 0)], at=p + rot('y', yaw) @ np.array([-.6, .0, .3]), yaw=50); rm.mark('knock', at=(-.6, 3.4, -2.2)); r = np.random.default_rng(12)
    br = [rbox(.22, .07, .105, 'brick', .008).warp(.006, 9, k).rz(r.uniform(-8, 8)).ry(r.uniform(0, 360)).move(*(W(r.uniform(20, 70), R - r.uniform(.25, .7)) + [0, .03 + .06 * (k % 2), 0])).tint(.5) for k in range(14)]; rm.prop('fallen_bricks', br, at=(0, 0, 0), yaw=0)


def fish(L, seed=0):
    """A dead herring on its side, along x, lying on y=0."""
    u = np.linspace(0, 1, 15); h = L * .115 * np.sin(np.pi * np.minimum(1, u * 1.06 + .06)) ** .75 * (1 - .35 * u) + .003; path = np.stack([(u - .5) * L, h * .42, .05 * L * np.sin(u * 3 + seed)], 1); b = tube(path, h, 'metalpaint', 12, angle=70); b.P[..., 1] *= .42 / .7; c = np.clip((b.P[..., 2] - np.interp(b.P[..., 0], path[:, 0], path[:, 2])) / (L * .1), -1, 1); b.C = np.clip((np.array([.42, .46, .46]) * (1 - .5 * np.maximum(c, 0))[..., None]), 0, 1)
    e = path[-1]; tail = [extrude([(0, -.006), (L * .17, -L * .12), (L * .12, 0), (L * .17, L * .12), (0, .006)], .002, 'metalpaint', .0005).rx(-90).move(e[0] - .004, .006, e[2]).tint(.25, .28, .28)]; eye = [lathe([(.005, 0), (.004, .0015), (0, .002)], 'metalpaint', 10).move(-L * .42, h[1] * .9, path[1, 2]).tint(.04)]; return [b, *tail, *eye]
def hidden(R):
    """Objects that start invisible: the spare coat, hair in the sink, the keeper's own coat, mirrors."""
    b = R['bunk']; th = theta(3); Rc = RAD['bunk'] - 1.2; a = th + 297; Y = (.5, .345, .045)
    for n, dx in (('coat_keeper', -.3), ('coat_extra', .3)): b.prop(n, coat(Y, 1 if dx < 0 else 4), at=W(a, Rc - .12, 1.74) + rot('y', -a) @ np.array([dx, 0, 0]), yaw=-a, move=True, hide=True)
    k = R['kitchen']; s = W(47, 3.7 - .42, .68); h = []; r = np.random.default_rng(1)
    for i in range(70): t = r.uniform(0, TAU); q = r.uniform(.01, .05); h.append(tube(smooth_path([[q * np.cos(t), 0, q * np.sin(t)], [q * 2 * np.cos(t + .5), .05 + r.uniform(0, .03), q * 2 * np.sin(t + .5)], [(.08 + q) * np.cos(t + 1), .03 + r.uniform(0, .02), (.06 + q) * np.sin(t + 1)], [(.14 + q) * np.cos(t + 1.3), .004, (.1 + q) * np.sin(t + 1.3)]], 3), .0016, 'metalpaint', 3, caps=False).tint(.02, .018, .016))
    k.prop('sink_hair', h, at=s, yaw=0, move=True, hide=True)
    R['service'].prop('winch_can', jerry((.2, .24, .2), False), at=W(theta(5) + 196, .33, .9), yaw=0, move=True, hide=True, shaft=True)
    f = []; t0 = theta(0)                                                         # five wet fish on five steps of the kitchen flight; the game turns the group to the flight it needs
    for n, (st, a_) in enumerate(((5, 20), (8, 130), (11, 75), (14, 200), (16, 40))): fa = t0 + st * RAMP / 20 - RAMP / 40; f += [q.ry(a_).move(*W(fa, 3.15 + .12 * (-1) ** n, st * .18 + .004)) for q in fish(.24 + .03 * (n % 3), n)]
    k.prop('stair_fish', f, at=(0, 0, 0), yaw=0, move=True, hide=True)
    for i, id in enumerate(UP[1:6]): R[id].prop(f'speaking_tube_{id}', speaking(0, 3.3), theta(i + 1) + 333, RAD[id] - 1.2 - .035); R[id].mark('tube_' + id, theta(i + 1) + 333, RAD[id] - 1.35, 1.45)
    R['kitchen'].mark('tube_kitchen', 107, 3.5, 1.45); R['lamp'].mark('tube_lamp', 211, 2.3, 1.4)
