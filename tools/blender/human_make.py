"""Builds people. Usage (under the Blender lock): python human_make.py joss maud ...   then  node human_pack.mjs joss maud ...
Each function below is one person: age, build, face, clothes, hair."""
import sys, os, time
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image
from human_core import *
from human_rig import IDX, S
from human_person import Person, Part, CACHE
from human_wear import *
from human_hair import *
from human_props import *
from human_boots import boots
from human_more import fist_button, jackets
TEX = os.path.join(ROOT, 'assets/tex'); _tx = {}


def sample(name, uv, wrap=True):
    """Average texture colour (linear) at uv, from a small copy. Materials without a picture count as plain."""
    if not os.path.exists(os.path.join(TEX, name + '.webp')): return np.ones((len(uv), 3)) * .8
    if name not in _tx:
        im = Image.open(os.path.join(TEX, name + '.webp')).convert('RGB').resize((128, 128), Image.BOX); a = np.asarray(im, np.float32) / 255; _tx[name] = np.where(a > .04045, ((a + .055) / 1.055) ** 2.4, a / 12.92)
    a = _tx[name]; x = np.floor((uv[:, 0] % 1) * 128).astype(int) % 128; y = np.floor((1 - uv[:, 1] % 1) * 128).astype(int) % 128; return a[y, x]


def finish(P, skin='dead', rays=36, stripe='stripe_col'):
    """Shade, far colours, write."""
    t = time.time(); P.shade(rays); P.meta['skin'] = skin; P.meta['height'] = float(P.height)
    for p in P.parts:
        if p.mat == 'skin': c = np.clip(sample(f"skin_{'live' if skin == 'pale' else skin.split('_')[0]}_col", p.uv) * ((1.15, 1.6, 1.95) if skin == 'pale' else 1), 0, .8)
        elif p.mat == 'eye': c = sample('eye_col', p.uv)
        elif p.mat == 'hair': c = np.full((len(p.v), 3), .42)
        else: c = sample(stripe, p.uv1) if p.uv1 is not None else sample(p.mat + '_col', p.uv)
        p.far = np.clip(c * p.col[:, :3] * (.35 + .65 * p.col[:, 3:4]), 0, 1)
    P.write(); print(f'  shade+write {time.time() - t:.1f} s')


# ---- standard garments -------------------------------------------------------------------------------------------------
def torso(P): return P.w('spine', 'chest', 'shoulder', 'arm', 'fore', 'twist')


def trousers(P, color, legs=1.93, waist=None, slack=.10, frames=18, budget=3600, mat='cloth', offset=.005, sew=True, over=(), name='trousers', wet=.3, gap=.004, flare=.016):
    hy = P.rig.q['hips'][1]; waist = waist if waist is not None else hy + .05 * P.scale; r = ((P.w('hips') + P.w('spine') + P.leg * 0 + P.w('thigh', 'shin')) > .5) & (P.y < waist + .035) & (P.leg < legs + .1) & (P.w('foot', 'toe') < .6) & (P.w('fore', 'twist') + P.hand < .1); pc = Piece(P, r, [('y', waist), ('leg', legs)], offset + flare * smooth(.95, 1.9, P.leg)).dense(1)
    top = smooth(waist - .03, waist - .005, pc.a['y'][:, 0]); pc.fall(over, pin=top, frames=frames, slack=slack, gap=gap, log=name); pc.hide(2)
    return pc.sew(name, mat, color, budget=budget, dirt=soak(.45, 3, wet)) if sew else pc


def top(P, color, sleeve=1.9, hem=None, neck=.5, offset=.007, slack=.10, frames=20, budget=6500, mat='cloth', over=(), stripes=False, name='shirt', gap=.005, collar=0., depth=.018, thick=.0035, wet=.25, sew=True, bend=.4, skirt=None, dense=1, mass=.35, flare=.2, rings=9, bare=None):
    hy = P.rig.q['hips'][1]; hem = hem if hem is not None else hy - .07 * P.scale; r = (P.y > hem - .035) & ((P.arm < sleeve + .1) if sleeve else (P.w('arm', 'fore', 'twist') < .42)) & (P.hand < .45) & (P.w('neck') + P.headw < neck) & (P.w('foot', 'toe', 'shin') < .1); r &= ~((P.w('thigh') > .75) & (P.y < hem)); r &= ~((P.B[:, 0] > 0) & (P.arm > .22)) if bare == 'R' else True; pc = Piece(P, r, [('y', hem)] + ([('arm', sleeve)] if sleeve else []), offset)
    L = [l for l in pc.rim() if np.median(pc.a['y'][l, 0]) > P.rig.q['neck'][1] - .1 * P.scale and len(l) > 20]
    for l in L: pc.v[l] = laplace_loop(pc.v[l], 6)
    if collar and L: raise_collar(P, pc, L[0], collar)
    if skirt: pc.skirt(skirt, rings, flare)
    pc.dense(dense); pc.fall(over, frames=frames, slack=slack, gap=gap, bend=bend, mass=mass, log=name); pc.hide(2)
    return pc.sew(name, mat, color, stripes, budget, depth, thick, dirt=soak(.8, 5, wet)) if sew else pc


def laplace_loop(p, it):
    for _ in range(it): p = p * .5 + (np.roll(p, 1, 0) + np.roll(p, -1, 0)) * .25
    return p


def raise_collar(P, pc, L, h, lean=.25, rings=2):
    """A standing collar from the neck edge."""
    m = len(L); p0 = pc.v[L].copy(); c = p0.mean(0); out = norm((p0 - c) * [1, 0, 1]); n0 = len(pc.v); prev = L; Q, U = [], []; add = {k: [] for k in pc.a}; arc = np.concatenate([[0], np.cumsum(np.linalg.norm(np.roll(p0, -1, 0) - p0, axis=1))])
    for r in range(1, rings + 1):
        f = r / rings; p = p0 + np.array([0, h * f, 0]) + out * lean * h * f; ids = n0 + (r - 1) * m + np.arange(m)
        for k in add: add[k].append(p if k == 'v' else np.full((m, 1), .8) if k == 'pin' else pc.a[k][L] + (h * f if k == 'y' else 0))
        Q.append(np.stack([prev, np.roll(prev, -1), np.roll(ids, -1), ids], 1)); U.append(np.stack([np.stack([arc[:-1], np.full(m, h * (f - 1 / rings))], 1), np.stack([arc[1:], np.full(m, h * (f - 1 / rings))], 1), np.stack([arc[1:], np.full(m, h * f)], 1), np.stack([arc[:-1], np.full(m, h * f)], 1)], 1)); prev = ids
    Q, U = np.concatenate(Q), np.concatenate(U); d = {(int(a), int(b)) for f in pc.q for a, b in zip(f, np.roll(f, -1))}
    if (int(Q[0, 0]), int(Q[0, 1])) in d: Q, U = Q[:, [1, 0, 3, 2]], U[:, [1, 0, 3, 2]]
    pc.a = {k: np.concatenate([a] + add[k]) for k, a in pc.a.items()}; pc.q = np.concatenate([pc.q, Q]); pc.uv = np.concatenate([pc.uv, U])


# ---- people ------------------------------------------------------------------------------------------------------------
GAUNT = [('lr:cheek/cheek-volume-decr', .55), ('lr:cheek/cheek-bones-incr', .35), ('lr:eyes/eye-bag-in', .5), ('lr:eyes/eye-bag-incr', .25)]


def joss():
    P = Person('joss', 23, 1, .25, -.35, .25, [('head/head-oval', .35), ('head/head-rectangular', .25), ('chin/chin-prominent-incr', .25), ('nose/nose-hump-incr', .3), ('nose/nose-scale-vert-incr', .25), ('mouth/mouth-scale-horiz-incr', .25), ('asym/asym-nose-1-l', .4), ('asym/asym-mouth-1-r', .35), ('asym/asym-eye-3-l', .3), ('lr:eyes/eye-scale-incr', .15), ('chin/chin-width-incr', .2)] + GAUNT, seed=13)
    tr = trousers(P, (.040, .042, .046), budget=2600); top(P, (1, 1, 1), stripes=True, over=(tr,), sleeve=1.86, slack=.12, frames=24, budget=6000, neck=.74); hair(P, (.026, .019, .014), (.055, .105), 170, fringe=1.2); brows(P, (.022, .018, .014), morph=True); P.skin(morph=True, head_budget=7000, budget=5600); P.eyes(0); P.teeth(); lashes(P)
    c = P.rig.p['chest'][1]; e = P.rig.p['eyeL']; weed(P, [(e + [.05, .11, .03], (-.6, -.2, .8), .24, .012), ((.13, c + .24, -.02), (-.8, -.2, .5), .38, .017), ((-.03, c + .2, .12), (.5, -1, 0), .34, .012)]); fist_button(P); finish(P)


YELLOW = (.767, .462, .0116)                                    # #E3B51C, keeper's coats and the button only
NAVY, SOOT, TAR, WOOL, LINEN = (.030, .038, .058), (.040, .042, .046), (.030, .030, .028), (.062, .068, .070), (.36, .35, .31)


def body(P, cell=0, morph=False, head_budget=6400, budget=5200, group=None, mouth=True, lash=True, cellR=None):
    P.skin(morph=morph, head_budget=head_budget, budget=budget, group=group); P.eyes(cell, group=group, cellR=cellR)
    if mouth: P.teeth(group=group)
    if lash: lashes(P, group=group)


def cy(P, f): return P.rig.p['chest'][1] + f * P.scale          # height relative to the chest joint, in the bind pose


def sailor1():
    """18 to 20, slight. Heavy navy jersey, rolled neck, canvas trousers."""
    P = Person('sailor1', 19, 1, -.15, -.45, .0, [('head/head-round', .35), ('lr:eyes/eye-scale-incr', .35), ('nose/nose-point-up', .4), ('nose/nose-scale-vert-decr', .3), ('lr:ears/ear-wing-incr', .6), ('chin/chin-width-decr', .3), ('mouth/mouth-upperlip-volume-incr', .3), ('asym/asym-eye-1-l', .4), ('asym/asym-jaw-2-r', .4)], seed=21)
    tr = trousers(P, (.085, .078, .066), slack=.16, budget=2600); top(P, NAVY, over=(tr,), sleeve=1.93, collar=.035, offset=.011, slack=.13, gap=.008, thick=.006, budget=4600, name='jersey', hem=P.rig.q['hips'][1] - .12 * P.scale); hair(P, (.075, .050, .026), (.05, .09), 150, fringe=.8, part_side=-.3); brows(P, (.05, .036, .022), 60, .8); body(P, 1)
    weed(P, [((-.14, cy(P, .24), .0), (.7, -.4, .4), .34, .013)]); finish(P)


def sailor2():
    """45, thick-set bosun. Collarless work shirt, braces, moustache."""
    P = Person('sailor2', 47, 1, .45, .35, -.1, [('head/head-square', .6), ('nose/nose-width3-incr', .5), ('nose/nose-hump-incr', .6), ('chin/chin-prominent-incr', .4), ('chin/chin-cleft-incr', .5), ('forehead/forehead-nubian-incr', .3), ('lr:cheek/cheek-bones-incr', .5), ('asym/asym-nose-3-r', .7), ('asym/asym-brown-1-l', .5), ('neck/neck-scale-horiz-incr', .3)], seed=22)
    tr = trousers(P, (.052, .047, .040), slack=.12, budget=2600); sh = top(P, (.20, .20, .185), over=(tr,), sleeve=1.42, slack=.15, budget=4400, name='shirt', wet=.35); t = P.solid(); y0 = P.rig.p['hips'][1] + .05
    for sg in (-1, 1): strap(P, [(sg * .075, y0, -.3), (sg * .085, cy(P, .05), -.3), (sg * .095, cy(P, .2), -.2), (sg * .09, cy(P, .33), .0), (sg * .07, cy(P, .2), .2), (sg * .03, cy(P, .0), .25), (sg * .05, y0, .25)], .032, (.045, .030, .024), tree=t)
    hair(P, (.035, .032, .030), (.03, .055), 120, front=.072, fringe=.4, grey=.35); brows(P, (.035, .030, .026), 110, 1.25, grey=.2); moustache(P, (.040, .034, .028), grey=.3); body(P, 0); finish(P)


def sailor3():
    """50, narrow, neat. White shirt gone grey, waistcoat, dark trousers."""
    P = Person('sailor3', 52, 1, -.3, -.5, .35, [('head/head-oval', .6), ('head/head-scale-vert-incr', .3), ('nose/nose-scale-vert-incr', .5), ('nose/nose-width2-decr', .5), ('mouth/mouth-upperlip-volume-decr', .5), ('mouth/mouth-angles-down', .5), ('chin/chin-height-incr', .4), ('neck/neck-scale-vert-incr', .4), ('asym/asym-eye-5-r', .4)] + GAUNT, seed=23)
    tr = trousers(P, SOOT, budget=2400); sh = top(P, LINEN, over=(tr,), sleeve=1.95, collar=.03, slack=.13, budget=4000, name='shirt', wet=.3); wc = top(P, (.048, .050, .056), over=(tr, sh), sleeve=None, neck=.30, collar=.010, offset=.019, slack=.03, frames=12, gap=.005, budget=2600, name='waistcoat', hem=P.rig.q['hips'][1] - .01); buttons(P, 0., [P.rig.q['chest'][1] + y for y in (-.16, -.09, -.02, .05, .12)], .0075, (.03, .03, .03))
    hair(P, (.030, .028, .027), (.05, .08), 130, front=.078, fringe=.3, grey=.25, part_side=.5, bald=.0); brows(P, (.03, .028, .026), 70); body(P, 1); finish(P)


def sailor4():
    """36, strong, dark-haired engineer. Boiler suit open at the neck."""
    P = Person('sailor4', 36, 1, .35, -.05, .15, [('head/head-rectangular', .5), ('nose/nose-curve-convex', .4), ('nose/nose-flaring-incr', .5), ('mouth/mouth-lowerlip-volume-incr', .5), ('mouth/mouth-upperlip-volume-incr', .4), ('lr:eyes/eye-eyefold-down', .4), ('chin/chin-jaw-drop-incr', .2), ('asym/asym-cheek-1-l', .5), ('asym/asym-temple-1-r', .4)], race='african', seed=24)
    P.tint *= np.array([.80, .76, .74]); tr = trousers(P, (.060, .070, .078), slack=.17, offset=.008, budget=2800, name='suit_legs', wet=.4); top(P, (.060, .070, .078), over=(tr,), sleeve=1.9, collar=.045, slack=.17, offset=.010, gap=.006, budget=4600, name='suit', wet=.4, hem=P.rig.q['hips'][1] - .005); band(P, P.rig.q['hips'][1] + .03, .034, (.055, .062, .068), name='waistband', mat='cloth'); buttons(P, 0., [P.rig.q['chest'][1] + y for y in (-.14, -.05, .04, .13, .21)], .008, (.10, .10, .10))
    hair(P, (.016, .014, .013), (.018, .034), 170, front=.066, fringe=.1, width=(.003, .006)); brows(P, (.016, .014, .013), 90, 1.1); body(P, 0); finish(P)


def sailor5():
    """55, heavy. Black oilskin jacket over nothing much, thick neck, sparse hair."""
    P = Person('sailor5', 57, 1, .0, .85, -.05, [('head/head-round', .6), ('neck/neck-double-incr', .8), ('lr:cheek/cheek-volume-incr', .6), ('nose/nose-point-width-incr', .7), ('nose/nose-width3-incr', .4), ('mouth/mouth-scale-horiz-decr', .2), ('lr:eyes/eye-bag-incr', .7), ('stomach/stomach-tone-decr', .6), ('asym/asym-jaw-1-l', .4)], seed=25)
    tr = trousers(P, (.045, .043, .042), slack=.13, budget=2600); top(P, (.034, .037, .038), over=(tr,), sleeve=1.9, collar=.05, slack=.12, offset=.014, gap=.008, thick=.005, bend=2.5, budget=4600, name='jacket', mat='oilskin', wet=.1, hem=P.rig.q['hips'][1] - .10 * P.scale); placket(P, .0, -.30, .25, (.032, .035, .036)); buttons(P, .0, [P.rig.q['chest'][1] + y for y in (-.25, -.12, .01, .14)], .010, (.05, .045, .03))
    hair(P, (.05, .046, .042), (.03, .06), 80, front=.085, fringe=.2, grey=.5, bald=.055); brows(P, (.05, .045, .04), 80, 1.1, grey=.4); body(P, 0); finish(P)


def sailor6():
    """68, lean, old. Long wool gansey, white beard."""
    P = Person('sailor6', 72, 1, -.1, -.3, .1, [('head/head-age-incr', .4), ('nose/nose-scale-depth-incr', .5), ('nose/nose-point-down', .5), ('lr:ears/ear-scale-incr', .5), ('lr:ears/ear-lobe-incr', .6), ('head/head-rectangular', .4), ('asym/asym-mouth-2-l', .5), ('lr:eyes/eye-eyefold-down', .5)] + GAUNT, seed=26)
    tr = trousers(P, (.050, .046, .038), slack=.14, budget=2400); top(P, (.090, .086, .074), over=(tr,), sleeve=1.9, collar=.02, slack=.13, offset=.011, gap=.008, thick=.006, budget=4400, name='gansey', wet=.35); hair(P, (.16, .16, .15), (.07, .13), 120, front=.082, fringe=.3, grey=.8, bald=.05); brows(P, (.16, .15, .14), 100, 1.3, grey=.8); beard(P, (.15, .145, .135), .085, grey=.8); body(P, 1, head_budget=6000); finish(P, 'dead', stripe='stripe_col')


def maud():
    """34, stewardess. Grey-navy dress to the knee, white collar, hair come down."""
    P = Person('maud', 34, 0, -.1, -.15, .1, [('head/head-oval', .5), ('mouth/mouth-cupidsbow-incr', .4), ('mouth/mouth-lowerlip-volume-incr', .3), ('lr:eyes/eye-scale-incr', .25), ('nose/nose-scale-horiz-decr', .25), ('lr:cheek/cheek-bones-incr', .3), ('breast/breast-volume-vert-down', .2), ('asym/asym-brown-2-r', .3), ('asym/asym-mouth-1-l', .3)], seed=31)
    top(P, (.070, .082, .105), sleeve=1.35, hem=P.rig.q['hips'][1] - .02, skirt=P.rig.q['shinL'][1] + .02, collar=0., neck=.25, offset=.006, slack=.09, flare=.16, rings=11, budget=6400, name='dress', wet=.35, frames=26); band(P, P.rig.q['spine'][1] + .03, .030, (.045, .05, .06), name='belt', mat='cloth', buckle=(.3, .3, .3)); collar_flat(P, (.42, .42, .39)); buttons(P, 0., [P.rig.q['chest'][1] + y for y in (-.05, .02, .09, .16)], .007, (.35, .35, .33))
    hair(P, (.040, .024, .016), (.16, .30), 170, front=.064, fringe=-.24, width=(.0035, .008), part_side=.9); brows(P, (.035, .024, .018), 60, .7); body(P, 0, budget=5600); weed(P, [((.06, cy(P, .36), .05), (.3, -1, .2), .30, .013)]); jackets(P); finish(P)


def keeper():
    """The player. Yellow raincoat with the hood down, dark trousers, black rubber boots. Living skin. The head is its own mesh."""
    P = Person('keeper', 33, 1, .15, -.1, .05, [('head/head-oval', .3), ('nose/nose-hump-incr', .3), ('chin/chin-prominent-incr', .2)] + [(n, k * .5) for n, k in GAUNT], seed=41)
    tr = trousers(P, (.048, .050, .056), legs=1.52, slack=.10, budget=2200, flare=.0); ct = top(P, YELLOW, over=(tr,), sleeve=1.96, neck=.5, collar=.040, offset=.016, slack=.13, gap=.010, thick=.005, bend=3.5, budget=8200, name='coat', mat='oilskin', wet=.06, hem=P.rig.q['hips'][1] - .02, skirt=P.rig.q['shinL'][1] + .06, flare=.17, rings=10, frames=26, depth=.03); boots(P, 1.36, TAR, over=(tr,))
    placket(P, .012, -.56, .22, np.array(YELLOW) * .92, width=.05); buttons(P, .012, [P.rig.q['chest'][1] + y for y in (-.50, -.36, -.22, -.08, .06, .19)], .0115, np.array(YELLOW) * .55); hood_down(P, np.array(YELLOW) * .95)
    hair(P, (.035, .026, .020), (.04, .075), 120, fringe=.8, group='keeper_head'); brows(P, (.03, .022, .017), 70, group='keeper_head'); body(P, 3, head_budget=5200, budget=5600, group='keeper_head'); finish(P, 'live')


def moustache(P, color, n=230, grey=0., length=1.):
    """Wet, combed down by the sea over the upper lip."""
    st = Strips(); r = P.rig; k = P.scale * P.headk; e = (r.p['eyeL'] + r.p['eyeR']) / 2
    for i in range(n):
        x = P.rng.uniform(-.031, .031) * k; y = -.0585 * k + P.rng.normal(0, .0030) * k - abs(x) * .13; h = P.tree.ray_cast(e + [x, y, -.07], (0, 0, 1))
        if h[0] is None: continue
        p, nn = np.array(h[0]), np.array(h[1]); d = norm(np.array([np.sign(x) * (.05 + abs(x) * 20) + P.rng.normal(0, .10), -1, 0])); L = length * P.rng.uniform(.009, .0155) * k; pts = []; q = p - nn * .0006
        for t in range(4):
            pts.append(q.copy()); q = q + d * L / 3; g, gn, _, _ = P.tree.find_nearest(q); g, gn = np.array(g), np.array(gn); q = g + gn * (.0012 + .0009 * t) if (q - g) @ gn < .0022 else q; d = norm(d + np.array([0, -.25, 0]))
        c = np.array(color) * P.rng.uniform(.5, 1.5); c = c + (.3 - c) * grey * P.rng.uniform(0, 1); st.add(np.array(pts), np.repeat(nn[None], 4, 0), np.array([.0006, .0012, .0011, .0002]) * k, c)
    st.part(P, 'moustache', (0,)); P.tint[(P.headw > .5) & (np.hypot((P.B[:, 0] - e[0]) / .033, (P.B[:, 1] - e[1] + .061 * k) / .008) < 1)] *= .55


def beard(P, color, length=.07, n=260, grey=0., gap=True):
    st, s1 = Strips(), Strips(); r = P.rig; k = P.scale * P.headk; e = (r.p['eyeL'] + r.p['eyeR']) / 2; d = P.B - e; m = (P.headw + P.w('neck') > .5) & ~P.ear & (d[:, 1] < -.040 * k - np.abs(d[:, 0]) * -.25) & (d[:, 1] > -.135 * k) & (d[:, 2] < .075 * k) & (np.abs(d[:, 0]) < .078 * k); mouth = (np.hypot(d[:, 0] / .030, (d[:, 1] + .068 * k) / .012) < 1); c_ = np.nonzero(m & ~mouth & (P.N[:, 1] < .5))[0]; P.tint[m & ~mouth] *= .7
    for i in range(n):
        v = P.rng.choice(c_); p, nn = P.B[v], P.N[v]; L = length * k * P.rng.uniform(.5, 1.1) * (1.1 if d[v, 1] < -.08 * k else .6); dr = norm(nn * .55 + np.array([-d[v, 0] * 2, -1, .05])); pts = []; q = p - nn * .001
        for t in range(6): pts.append(q.copy()); dr = norm(dr * .7 + np.array([-q[0] * 3, -1, .02]) * .4); q = q + dr * L / 5
        c = np.array(color) * P.rng.uniform(.6, 1.3); c = c + (.34 - c) * grey * P.rng.uniform(.3, 1); w = P.rng.uniform(.004, .008) * k * np.array([.3, .9, 1, .8, .5, .12]); nn2 = np.repeat(norm(nn * [1, .2, 1])[None], 6, 0); st.add(np.array(pts), nn2, w, c)
        if i % 4 == 0: s1.add(np.array(pts)[::2], nn2[::2], w[1::2] * 2, c)
    jw = lambda V: np.eye(len(IDX))[np.full(len(V), IDX['jaw'])] * .85 + np.eye(len(IDX))[np.full(len(V), IDX['head'])] * .15
    st.part(P, 'beard', (0,), W=jw); s1.part(P, 'beard1', (1,), W=jw)


def stubble(P, color=(.34, .335, .32), n=420):
    """Two days without a razor: a pale bloom on the skin and short fine hairs."""
    st = Strips(); r = P.rig; k = P.scale * P.headk; e = (r.p['eyeL'] + r.p['eyeR']) / 2; d = (P.B - e) / k; m = (P.headw + P.w('neck') > .5) & ~P.ear & (d[:, 1] < -.038 - .02 * (np.abs(d[:, 0]) < .03)) & (d[:, 1] > -.135) & (d[:, 2] < .07) & (np.abs(d[:, 0]) < .078); mouth = np.hypot(d[:, 0] / .030, (d[:, 1] + .068) / .012) < 1; m &= ~mouth; g = m * (.5 + .5 * noise3(P.B, 180, 9)) * .45; P.tint = P.tint * (1 - g[:, None]) + g[:, None] * np.array([.95, 1.25, 1.5]); P.tint = np.clip(P.tint, 0, 1); q = P.q[m[P.q].all(1)]
    for i in range(n): f = q[P.rng.integers(len(q))]; w = P.rng.dirichlet([1, 1, 1, 1]); p, nn = w @ P.B[f], norm(w @ P.N[f]); dr = norm(nn * .8 + np.array([P.rng.normal(0, .3), -.9, 0])); L = P.rng.uniform(.0025, .0055) * k; st.add(np.array([p - nn * .0005, p + dr * L]), np.repeat(nn[None], 2, 0), np.array([.00055, .0002]) * k, np.array(color) * P.rng.uniform(.7, 1.2), lift=.2)
    st.part(P, 'stubble', (0,))


def placket(P, x, y0, y1, color, width=.042, mat='oilskin', name='placket'):
    """The buttoned strip down the front. Heights relative to the chest joint, standing."""
    c = P.rig.p['chest'][1]; ys = np.linspace(y0, y1, 12) * P.scale + c; strap(P, [(x, y, -.5) for y in ys], width * P.scale, color, name, mat, thick=.0035, n=36, straight=True)


def collar_flat(P, color, mat='cloth'):
    """A soft flat collar round a dress neck."""
    t = P.solid(); r = P.rig; c = r.p['neck'] + [0, -.02 * P.scale, .0]; V, U = [], []; n = 36
    for i in range(n + 1):
        a = (i / n - .5) * 2 * np.pi * .97; d = np.array([np.sin(a), 0, np.cos(a)]); fr = smooth(.3, 1., -np.cos(a))
        for j in range(4):
            f = j / 3; p = c + d * (.062 + .052 * f) * P.scale + np.array([0, .012 - .034 * f - .050 * fr * (1 + .35 * f), 0]) * P.scale; q, nn, _, _ = t.find_nearest(p); V.append(np.array(q) + np.array(nn) * (.004 + .002 * np.sin(f * 3))); U.append([a * .1 / .5, f * .05 / .5])
    V = np.array(V); part(P, 'collar', mat, V, fix_out(P, V, grid_tris(n + 1, 4), t), np.array(U), color, lods=(0, 1))



if __name__ == '__main__':
    import human_make2
    for n in sys.argv[1:]: t = time.time(); print(n); (globals().get(n) or getattr(human_make2, n))(); print(f'  {n} total {time.time() - t:.1f} s', flush=True)
