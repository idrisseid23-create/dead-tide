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
TEX = os.path.join(ROOT, 'assets/tex'); _tx = {}


def sample(name, uv, wrap=True):
    """Average texture colour (linear) at uv, from a small copy."""
    if name not in _tx:
        im = Image.open(os.path.join(TEX, name + '.webp')).convert('RGB').resize((128, 128), Image.BOX); a = np.asarray(im, np.float32) / 255; _tx[name] = np.where(a > .04045, ((a + .055) / 1.055) ** 2.4, a / 12.92)
    a = _tx[name]; x = np.floor((uv[:, 0] % 1) * 128).astype(int) % 128; y = np.floor((1 - uv[:, 1] % 1) * 128).astype(int) % 128; return a[y, x]


def finish(P, skin='dead', rays=36, stripe='stripe_col'):
    """Shade, far colours, write."""
    t = time.time(); P.shade(rays); P.meta['skin'] = skin; P.meta['height'] = float(P.height)
    for p in P.parts:
        if p.mat == 'skin': c = sample(f'skin_{skin}_col', p.uv)
        elif p.mat == 'eye': c = sample('eye_col', p.uv)
        elif p.mat == 'hair': c = np.full((len(p.v), 3), .42)
        else: c = sample(stripe, p.uv1) if p.uv1 is not None else sample(p.mat + '_col', p.uv)
        p.far = np.clip(c * p.col[:, :3] * (.35 + .65 * p.col[:, 3:4]), 0, 1)
    P.write(); print(f'  shade+write {time.time() - t:.1f} s')


# ---- standard garments -------------------------------------------------------------------------------------------------
def torso(P): return P.w('spine', 'chest', 'shoulder', 'arm', 'fore', 'twist')


def trousers(P, color, legs=1.93, waist=None, slack=.10, frames=18, budget=3600, mat='cloth', offset=.005, sew=True, over=(), name='trousers', wet=.3, gap=.004):
    hy = P.rig.q['hips'][1]; waist = waist if waist is not None else hy + .05 * P.scale; r = ((P.w('hips') + P.w('spine') + P.leg * 0 + P.w('thigh', 'shin')) > .5) & (P.y < waist + .035) & (P.leg < legs + .1) & (P.w('foot', 'toe') < .6) & (P.w('fore', 'twist') + P.hand < .1); pc = Piece(P, r, [('y', waist), ('leg', legs)], offset).dense(1)
    top = smooth(waist - .03, waist - .005, pc.a['y'][:, 0]); pc.fall(over, pin=top, frames=frames, slack=slack, gap=gap, log=name); pc.hide(2)
    return pc.sew(name, mat, color, budget=budget, dirt=soak(.45, 3, wet)) if sew else pc


def top(P, color, sleeve=1.9, hem=None, neck=.5, offset=.007, slack=.10, frames=20, budget=6500, mat='cloth', over=(), stripes=False, name='shirt', gap=.005, collar=0., depth=.018, thick=.0035, wet=.25, sew=True, bend=.4, skirt=None, dense=1, mass=.35, flare=.2, rings=9):
    hy = P.rig.q['hips'][1]; hem = hem if hem is not None else hy - .07 * P.scale; r = (P.y > hem - .035) & (P.arm < sleeve + .1) & (P.hand < .45) & (P.w('neck') + P.headw < neck) & (P.w('foot', 'toe', 'shin') < .1); r &= ~((P.w('thigh') > .75) & (P.y < hem)); pc = Piece(P, r, [('y', hem)] + ([('arm', sleeve)] if sleeve else []), offset)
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
        for k in add: add[k].append(p if k == 'v' else pc.a[k][L] + (h * f if k == 'y' else 0))
        Q.append(np.stack([prev, np.roll(prev, -1), np.roll(ids, -1), ids], 1)); U.append(np.stack([np.stack([arc[:-1], np.full(m, h * (f - 1 / rings))], 1), np.stack([arc[1:], np.full(m, h * (f - 1 / rings))], 1), np.stack([arc[1:], np.full(m, h * f)], 1), np.stack([arc[:-1], np.full(m, h * f)], 1)], 1)); prev = ids
    Q, U = np.concatenate(Q), np.concatenate(U); d = {(int(a), int(b)) for f in pc.q for a, b in zip(f, np.roll(f, -1))}
    if (int(Q[0, 0]), int(Q[0, 1])) in d: Q, U = Q[:, [1, 0, 3, 2]], U[:, [1, 0, 3, 2]]
    pc.a = {k: np.concatenate([a] + add[k]) for k, a in pc.a.items()}; pc.q = np.concatenate([pc.q, Q]); pc.uv = np.concatenate([pc.uv, U])


# ---- people ------------------------------------------------------------------------------------------------------------
GAUNT = [('lr:cheek/cheek-volume-decr', .55), ('lr:cheek/cheek-bones-incr', .35), ('lr:eyes/eye-bag-in', .5), ('lr:eyes/eye-bag-incr', .25)]


def joss():
    P = Person('joss', 23, 1, .25, -.35, .25, [('head/head-oval', .35), ('head/head-rectangular', .25), ('chin/chin-prominent-incr', .25), ('nose/nose-hump-incr', .3), ('nose/nose-scale-vert-incr', .25), ('mouth/mouth-scale-horiz-incr', .25), ('asym/asym-nose-1-l', .4), ('asym/asym-mouth-1-r', .35), ('asym/asym-eye-3-l', .3), ('lr:eyes/eye-scale-incr', .15), ('chin/chin-width-incr', .2)] + GAUNT, seed=13)
    tr = trousers(P, (.040, .042, .046), budget=2600); top(P, (1, 1, 1), stripes=True, over=(tr,), sleeve=1.86, slack=.12, frames=24, budget=6000, neck=.74); hair(P, (.022, .017, .013), (.055, .105), 170, fringe=1.2); brows(P, (.022, .018, .014), morph=True); P.skin(morph=True, head_budget=7000, budget=5600); P.eyes(0); P.teeth(); lashes(P)
    c = P.rig.p['chest'][1]; e = P.rig.p['eyeL']; weed(P, [(e + [.05, .11, .03], (-.6, -.2, .8), .24, .012), ((.13, c + .24, -.02), (-.8, -.2, .5), .38, .017), ((-.03, c + .2, .12), (.5, -1, 0), .34, .012)]); finish(P)


if __name__ == '__main__':
    for n in sys.argv[1:]: t = time.time(); print(n); globals()[n](); print(f'  {n} total {time.time() - t:.1f} s', flush=True)
