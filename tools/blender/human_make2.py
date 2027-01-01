"""The people who are more than drowned: Annie, Silas, Pell, Crowe, the Passenger, June, and the ones that come for you."""
import numpy as np
from human_make import *
from human_make import _tx
from human_more import *
BRASS = (.052, .062, .050)                                       # old buttons gone green: a warm lamp on clean brass would read as yellow


def annie():
    """8 years old. Her father's small yellow coat, hood up, bare feet. Never hurt: clean skin, only pale and wet."""
    P = Person('annie', 9, 0, -.2, -.15, .43, [('head/head-round', .25), ('lr:eyes/eye-scale-incr', .15)], seed=51)
    h = P.rig.q; lg = trousers(P, (.030, .032, .038), legs=1.10, slack=.06, offset=.004, flare=.0, budget=1500, name='leggings', wet=.2); ct = top(P, YELLOW, over=(lg,), sleeve=1.97, neck=.5, collar=.02, offset=.017 * P.scale, slack=.16, gap=.007, thick=.004, bend=3., budget=6400, name='coat', mat='oilskin', wet=.06, hem=h['hips'][1] - .015, skirt=h['shinL'][1] - .02, flare=.24, rings=9, frames=26, depth=.02)
    placket(P, .008, -.34, .13, np.array(YELLOW) * .92, width=.036); buttons(P, .008, [h['chest'][1] + y * .68 for y in (-.44, -.26, -.10, .06)], .0095, np.array(YELLOW) * .5)
    hair(P, (.045, .030, .018), (.05, .11), 120, fringe=1.2, width=(.002, .005)); hood_up(P, np.array(YELLOW) * .97); brows(P, (.045, .032, .022), 50, .6, morph=True); body(P, 5, morph=True, head_budget=6800, budget=4600); finish(P, 'pale')


def silas():
    """31 and stays 31. Long, thin, white as paper, hair to his waist. Sixty years in one shirt."""
    P = Person('silas', 31, 1, -.75, -.95, .30, [('head/head-oval', .6), ('head/head-scale-vert-incr', .35), ('nose/nose-scale-vert-incr', .4), ('nose/nose-width2-decr', .5), ('lr:cheek/cheek-bones-incr', .7), ('lr:cheek/cheek-volume-decr', .9), ('lr:eyes/eye-scale-incr', .35), ('lr:eyes/eye-bag-in', .8), ('neck/neck-scale-vert-incr', .5), ('mouth/mouth-upperlip-volume-decr', .5), ('asym/asym-eye-1-l', .3), ('asym/asym-jaw-2-r', .3)], seed=61)
    tr = trousers(P, (.060, .058, .054), slack=.16, budget=2400, wet=.15, flare=.024); top(P, (.34, .325, .285), over=(tr,), sleeve=1.9, collar=.022, offset=.013, slack=.11, gap=.007, hem=P.rig.q['hips'][1] - .03, skirt=P.rig.q['hips'][1] - .20 * P.scale, flare=.03, rings=4, budget=5400, name='shirt', wet=.25, depth=.016, bend=.5)
    P.tree, keep = P.solid(), P.tree; hair(P, (.070, .064, .056), count=0, front=.070); hang_hair(P, (.070, .064, .056), (.58, .86), 200, front=.070, over=7, grey=.25); P.tree = keep
    brows(P, (.085, .078, .068), 60, .7, morph=True); body(P, 4, morph=True, head_budget=8200, budget=5200); finish(P, 'pale')


def pell():
    """77. Grey oilskins, a cap, a face like a dried apple, two fingers missing on the left hand. Alive."""
    P = Person('pell', 80, 1, -.05, -.25, -.45, [('head/head-age-incr', .8), ('head/head-round', .35), ('nose/nose-scale-depth-incr', .45), ('nose/nose-point-width-incr', .6), ('nose/nose-point-down', .35), ('lr:ears/ear-scale-incr', .5), ('lr:ears/ear-wing-incr', .35), ('lr:cheek/cheek-bones-incr', .4), ('lr:cheek/cheek-volume-decr', .5), ('lr:eyes/eye-bag-incr', .7), ('lr:eyes/eye-eyefold-down', .8), ('mouth/mouth-upperlip-volume-decr', .8), ('mouth/mouth-lowerlip-volume-decr', .6), ('mouth/mouth-angles-down', .5), ('chin/chin-prominent-incr', .5), ('asym/asym-mouth-1-l', .5), ('asym/asym-nose-1-r', .4)], seed=71)
    lose_fingers(P); P.refresh(); g = (.105, .115, .120); tr = trousers(P, np.array(g) * .9, slack=.12, offset=.013, budget=2600, mat='oilskin', wet=.1, flare=.022, name='leggings'); top(P, g, over=(tr,), sleeve=1.88, collar=.045, offset=.018, slack=.13, gap=.009, thick=.005, bend=3., budget=6000, name='jacket', mat='oilskin', wet=.08, hem=P.rig.q['hips'][1] - .15 * P.scale)
    placket(P, .012, -.36, .22, np.array(g) * .9, width=.05); buttons(P, .012, [P.rig.q['chest'][1] + y * P.scale for y in (-.30, -.15, .0, .14)], .011, (.05, .05, .048)); boots(P, 1.72, TAR, over=()); hat(P, 'flat', (.050, .050, .048))
    hair(P, (.24, .24, .23), (.03, .06), 90, front=.085, fringe=.1, grey=.9, bald=.05); brows(P, (.28, .27, .25), 110, 1.5, morph=True, grey=.9); stubble(P); body(P, 2, morph=True, head_budget=8600, budget=3600); finish(P, 'live_old')


def crowe():
    """Captain Edmund Crowe, 46, 2.7 metres. Anchor chain grown into the right arm. The beard is alive."""
    P = Person('crowe', 48, 1, .35, .1, .35, [('head/head-rectangular', .7), ('forehead/forehead-nubian-incr', .4), ('nose/nose-hump-incr', .6), ('nose/nose-scale-vert-incr', .4), ('chin/chin-width-incr', .5), ('lr:cheek/cheek-bones-incr', .7), ('lr:eyes/eye-bag-in', .7), ('lr:eyes/eye-eyefold-down', .5), ('neck/neck-scale-horiz-incr', .3), ('asym/asym-brown-1-l', .4)] + GAUNT, scale=1.44, seed=81)
    k = P.scale; P.hide |= False; tr = trousers(P, (.030, .032, .038), legs=1.52, slack=.11, flare=.0, budget=2400); ct = top(P, (.026, .031, .044), over=(tr,), sleeve=1.93, collar=.052 * k, neck=.5, offset=.018 * k, slack=.14, gap=.010, thick=.007, bend=2., budget=8600, name='coat', wet=.35, hem=P.rig.q['hips'][1] - .02, skirt=P.rig.q['shinL'][1] - .10 * k, flare=.15, rings=12, frames=28, depth=.03, bare='R')
    for x in (-.060, .060): buttons(P, x * k, [P.rig.q['chest'][1] + y * k for y in (-.26, -.15, -.04, .07, .17)], .0125 * k, BRASS, mat='metal')
    band(P, P.rig.q['spine'][1] - .02 * k, .05 * k, (.030, .026, .022), thick=.006, buckle=BRASS); boots(P, 1.38, TAR, over=(tr,), big=1.5); chain_arm(P); hat(P, 'captain', (.024, .028, .040), band_color=(.016, .016, .018)); hair(P, (.030, .028, .026), (.10, .20), 130, front=.075, fringe=.3, width=(.004, .009), grey=.3); brows(P, (.030, .027, .024), 110, 1.5, morph=True, grey=.3)
    eels(P); weed(P, [((-.15 * k, cy(P, .24), -.03), (-.2, -1, -.3), .55, .020), ((.10 * k, cy(P, .28), .05), (.3, -1, .3), .60, .022), ((-.05 * k, cy(P, .2), -.2), (.2, -1, .0), .4, .016)]); body(P, 1, morph=True, head_budget=8200, budget=5000); finish(P)


def passenger():
    """A good grey coat, a hat, and bone dry. His mouth is four millimetres too far to the left."""
    P = Person('passenger', 44, 1, -.1, -.25, .2, [('head/head-oval', .5), ('nose/nose-width2-decr', .2), ('mouth/mouth-angles-up', .35), ('lr:cheek/cheek-bones-incr', .15)], seed=91)
    e = (P.rig.p['eyeL'] + P.rig.p['eyeR']) / 2; kk = P.scale * P.headk; d = (P.B - e) / kk; w = np.exp(-((d[:, 0] / .034) ** 2 + ((d[:, 1] + .070) / .022) ** 2) ** 1.5) * (P.headw > .5); mv = np.array([-.0042, .0006, 0]) * kk; P.B += w[:, None] * mv; P.refresh()
    g = (.135, .138, .142); tr = trousers(P, (.055, .056, .060), slack=.07, flare=.026, offset=.008, budget=2400, wet=.0); sh = top(P, (.52, .52, .50), over=(tr,), sleeve=1.97, collar=.035, slack=.06, budget=1800, name='shirt', wet=0.); ct = top(P, g, over=(tr, sh), sleeve=1.90, collar=.050, neck=.36, offset=.020, slack=.07, gap=.010, thick=.006, bend=3., budget=8200, name='coat', wet=0., hem=P.rig.q['hips'][1] - .02, skirt=P.rig.q['shinL'][1] - .02, flare=.11, rings=11, frames=26, depth=.03)
    placket(P, .014, -.52, .17, np.array(g) * .96, width=.06, mat='cloth'); buttons(P, .014, [P.rig.q['chest'][1] + y for y in (-.34, -.18, -.02, .13)], .0125, (.05, .05, .05)); boots(P, 1.82, (.022, .018, .016), gap=.003, sole=.016, fold=False, name='shoes'); hat(P, 'fedora', (.105, .107, .110), band_color=(.03, .03, .032))
    hair(P, (.045, .038, .032), (.03, .05), 120, front=.072, fringe=.1, width=(.003, .006)); brows(P, (.045, .036, .03), 70, .8, morph=True); body(P, 6, morph=True, head_budget=8600, budget=2600); P.tint = np.clip(P.tint, 0, 1); finish(P, 'live')


def june():
    """29. Neat cardigan, pencil behind her ear. Her hair has never come out of the water."""
    P = Person('june', 29, 0, -.15, -.3, .05, [('head/head-oval', .5), ('lr:eyes/eye-scale-incr', .3), ('mouth/mouth-cupidsbow-incr', .5), ('mouth/mouth-lowerlip-volume-incr', .25), ('nose/nose-point-up', .3), ('nose/nose-scale-horiz-decr', .3), ('chin/chin-width-decr', .3), ('mouth/mouth-angles-up', .25)], seed=101)
    hy = P.rig.q['hips'][1]; sk = top(P, (.050, .060, .066), sleeve=None, neck=.05, hem=hy - .02, skirt=P.rig.q['shinL'][1] - .03, flare=.12, rings=9, offset=.006, slack=.06, budget=3800, name='dress', wet=.1, frames=22); cd = top(P, (.155, .165, .150), over=(sk,), sleeve=1.9, collar=.012, offset=.013, slack=.02, frames=12, gap=.007, thick=.005, budget=4400, name='cardigan', wet=.1, hem=hy - .04); dr = next(p for p in P.parts if p.name == 'dress'); ys = dr.v[:, 1] + P.rig.q['hips'][1] - P.rig.p['hips'][1]; dr.tri = dr.tri[~((ys[dr.tri] > hy + .01) & (ys[dr.tri] < P.rig.q['chest'][1] + .10)).all(1)]; collar_flat(P, (.46, .46, .43)); buttons(P, 0., [P.rig.q['chest'][1] + y for y in (-.18, -.11, -.04, .03, .10)], .0065, (.40, .39, .36)); boots(P, 1.90, (.020, .018, .018), gap=.002, sole=.014, fold=False, name='shoes')
    hair(P, (.055, .034, .022), (.03, .06), 50, fringe=.2, width=(.002, .005), cap=.008); float_hair(P, (.060, .038, .024)); ear = P.B[P.ear & (P.B[:, 0] > 0)]; c = np.array([ear[:, 0].mean() - .002, ear[:, 1].max() - .006, ear[:, 2].mean()]); ax = norm(np.array([.10, .22, -1.])); v, t, uv = tube(np.array([c - ax * .075, c + ax * .080, c + ax * .081, c + ax * .096]), np.array([.0036, .0036, .0034, .0004]), 6); part(P, 'pencil', 'oilskin', v, t, uv, (.17, .050, .030), bone='head', lods=(0, 1))
    brows(P, (.05, .034, .024), 55, .65, morph=True); body(P, 5, morph=True, head_budget=7600, budget=3600); finish(P, 'pale')


def wrinkle(P, amp=1.):
    """Skin a size too big: rings on arms, legs and neck, hanging on the underside, like a wet glove."""
    k = P.scale; lim = P.w('arm', 'fore', 'twist', 'hand', 'thigh', 'shin', 'neck') * (1 - P.headw * .7); n = fbm3(P.B, 9, 3, 61); al = np.where(P.arm > 0, P.arm * .28, np.where(P.leg > 0, P.leg * .42, P.y)); r = np.abs(np.sin(al * 92 + n * 9)) ** .6; P.B += P.N * ((r - .35) * .0055 * k * amp * lim * (1 - P.hand * .75))[:, None]; und = np.clip(-P.N[:, 1], 0, 1) * P.w('arm', 'fore') + np.clip(P.N[:, 2], 0, 1) * P.w('thigh') * .5; P.B[:, 1] -= und * (.010 + .016 * n) * k * amp; ck = np.exp(-(((np.abs(P.B[:, 0]) - .05 * k) / .028) ** 2 + ((P.B[:, 1] - P.rig.p['jaw'][1] + .035 * k) / .03) ** 2)) * P.headw; P.B[:, 1] -= ck * .012 * k * amp


def climber():
    """Comes up the outside of the tower. Loose wrinkled skin, barnacles where the nails were."""
    P = Person('climber', 62, 1, -.35, -.85, .45, [('head/head-rectangular', .4), ('lr:cheek/cheek-volume-decr', 1.), ('lr:cheek/cheek-bones-incr', .6), ('lr:eyes/eye-bag-in', .9), ('lr:eyes/eye-scale-incr', .3), ('mouth/mouth-scale-horiz-incr', .5), ('mouth/mouth-upperlip-volume-decr', .8), ('mouth/mouth-lowerlip-volume-decr', .8), ('nose/nose-scale-depth-decr', .4), ('chin/chin-height-incr', .5), ('asym/asym-jaw-1-l', .7), ('asym/asym-eye-2-r', .5)], seed=111)
    wrinkle(P); P.refresh(); tr = trousers(P, (.040, .043, .040), legs=1.62, slack=.16, budget=2000, wet=.4); top(P, (.075, .080, .072), over=(tr,), sleeve=.72, hem=P.rig.q['hips'][1] + .04, slack=.17, budget=3000, name='vest', wet=.45, collar=0., neck=.3)
    hair(P, (.020, .021, .017), (.14, .30), 110, front=.075, fringe=-.1, width=(.004, .009), bald=.02); barnacles(P, patches=[((-.17, cy(P, .24), .02), .030, 16), ((.10, cy(P, .20), .12), .035, 18), ((.05, cy(P, .52), .02), .018, 7)]); weed(P, [((.14, cy(P, .24), .02), (.4, -1, .2), .42, .014), ((-.05, cy(P, .22), .12), (-.2, -1, .1), .5, .016)]); body(P, 1, head_budget=6800, budget=7600); finish(P, 'dead_glove')


def diver():
    """Salvage diver, 1963. Brass helmet still full of the water he went down in, weeds on the suit, lead boots."""
    P = Person('diver', 40, 1, .3, .3, .2, [], seed=121); c = (.120, .112, .090); tr = trousers(P, c, slack=.22, offset=.026, flare=.012, legs=1.86, budget=3200, name='suit_legs', wet=.35, gap=.012, frames=22); top(P, c, over=(tr,), sleeve=1.95, collar=.03, offset=.028, slack=.22, gap=.014, thick=.006, bend=1.4, budget=5600, name='suit', wet=.35, frames=24); band(P, P.rig.q['hips'][1] + .05, .055, (.035, .028, .022), buckle=BRASS, thick=.008)
    boots(P, 1.66, (.060, .050, .040), over=(tr,), big=2.1, gap=.011, sole=.050, sole_color=(.070, .074, .076), name='leadboots'); body(P, 1, head_budget=2600, budget=3000, lash=False); P.tint[P.hand > .3] *= .35; helmet(P); weed(P, [((-.14, cy(P, .20), -.05), (-.1, -1, -.3), .60, .020), ((.16, cy(P, .22), .02), (.3, -1, .1), .65, .022), ((.03, cy(P, .2), .2), (.1, -1, .1), .70, .024), ((-.06, cy(P, -.1), -.25), (0, -1, 0), .5, .018)]); finish(P)


def bloated():
    """Clear right through, like a jellyfish. Something small is living in him."""
    P = Person('bloated', 50, 1, -.3, 1., -.1, [('neck/neck-double-incr', 1.), ('lr:cheek/cheek-volume-incr', 1.), ('stomach/stomach-tone-decr', 1.), ('head/head-round', .9)], seed=131)
    amt = .040 * P.w('spine', 'hips') + .030 * P.w('chest') + .016 * P.w('thigh', 'arm') + .008 * P.w('fore', 'shin') + .010 * P.w('neck') + .004 * P.headw; P.B += P.N * (amt * (.75 + .5 * fbm3(P.B, 5, 2, 9)))[:, None]; P.B += P.N * ((np.exp(-((P.B[:, 1] - P.rig.p['spine'][1]) / .12) ** 2) * np.clip(-P.N[:, 2], 0, 1) * .05) * P.w('spine', 'hips'))[:, None]; P.refresh()
    tr = trousers(P, (.050, .054, .050), legs=.82, slack=.10, budget=1600, wet=.4, flare=0., name='rags'); P.hide[:] = False; s, c = P.rig.p['spine'], P.rig.p['chest']; fish(P, [(s + [-.06, .05, -.11], .135, .7), (s + [.08, -.01, -.10], .115, -1.1), (s + [.01, .12, -.07], .095, 2.3), (s + [-.02, -.05, -.14], .120, -.3), (c + [.05, -.05, -.06], .080, 1.6), (s + [.11, .07, -.02], .085, 3.0), (c + [-.06, .0, -.05], .070, -2.0), (s + [-.10, -.02, -.03], .075, 1.2)])
    body(P, 1, head_budget=5200, budget=6800, mouth=False, lash=False)
    for p in P.parts:
        if p.name == 'eyes': p.col[:, :3] *= .30 # sunk in the clear flesh, not shining out of it
        if p.mat == 'skin': p.mat = 'jelly'; p.col[:, :3] = np.array([.30, .40, .38]) * (.7 + .5 * fbm3(p.v, 12, 3, 3))[:, None]
    hair(P, (.05, .055, .045), (.04, .09), 50, front=.085, fringe=.2, bald=.05); P.tint[:] = 1; finish(P)


def hermit():
    """A crab the size of a dog, wearing a stoker. He was not using it."""
    P = Person('hermit', 50, 1, -.1, -.4, .0, [('head/head-square', .4), ('nose/nose-width3-incr', .4), ('chin/chin-width-incr', .4), ('asym/asym-jaw-1-l', .6)] + GAUNT, seed=141); tr = trousers(P, (.040, .038, .036), slack=.16, budget=1900, wet=.4); top(P, (.046, .044, .042), over=(tr,), sleeve=1.96, collar=.05, offset=.016, slack=.18, gap=.008, thick=.005, budget=5200, name='coat', wet=.45, hem=P.rig.q['hips'][1] - .02, skirt=P.rig.q['hips'][1] - .36, flare=.30, rings=6, frames=24); boots(P, 1.80, (.024, .020, .018), gap=.004, sole=.018, name='shoes')
    hair(P, (.035, .030, .025), (.05, .10), 90, front=.080, fringe=.4, grey=.3); brows(P, (.035, .030, .025), 70); body(P, 1, head_budget=5200, budget=2400); crab(P); finish(P)
