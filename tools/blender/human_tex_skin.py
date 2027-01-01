"""Paints the skin atlas in numpy: drowned and living colour, pores and wrinkles as normal maps, AO/roughness/thinness.
Usage: python human_tex_skin.py [size]. Writes assets/tex/skin_*.webp"""
import sys, os, time
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image
from human_core import *
from human_rig import Rig, weights, IDX, S
from human_uv import islands, seam, TEETH, TONGUE
from human_raster import raster, tris, dilate

N = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 2048
OUT = os.path.join(ROOT, 'assets/tex')
lin = lambda h: np.array([((c / 255 + .055) / 1.055) ** 2.4 if c > 10 else c / 255 / 12.92 for c in bytes.fromhex(h)], np.float32)
def srgb(a): a = np.clip(a, 0, 1); return np.where(a < .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)


def main():
    t0 = time.time(); b = Base.get(); v = b.v.copy(); macro(v, 1, 32, .05, -.1, 0); g = game_space(v); q, t = b.groups['body']; W = weights(); r = Rig(g); isl, uv = islands()
    nrm = vertex_normals(g[:NBODY], q); lips = g[seam(isl, 13336, 12962)]; lidL, lidR = g[seam(isl, 13336, 12941)], g[seam(isl, 13336, 5736)]
    near = lambda P, Q: np.sqrt(((P[:, None] - Q[None]) ** 2).sum(-1)).min(1)
    B = g[:NBODY]; f = {}
    f['lip'] = near(B, lips); f['lid'] = np.minimum(near(B, lidL), near(B, lidR))
    f['hand'] = sum(W[:NBODY, IDX[k]] for k in IDX if k.startswith('hand') or k[0] == 'f' and k[1].isdigit()); f['foot'] = sum(W[:NBODY, IDX[k + s]] for k in ('foot', 'toe') for s in S)
    tip = np.min([near(B, r.tip[f'f{i}{s}'][None]) for i in range(1, 6) for s in S], 0); f['tip'] = tip
    # palm side: normal against the back of the hand
    palm = np.zeros(NBODY)
    for s, sg in (('L', 1), ('R', -1)):
        inward = r.W['hand' + s].T @ np.array([sg, 0, 0.]); m = W[:NBODY, IDX['hand' + s]] + sum(W[:NBODY, IDX[f'f{i}{s}_{k}']] for i in range(1, 6) for k in (1, 2, 3)) > .5; palm[m] = (nrm[m] @ inward)
    f['palm'] = palm
    keys = list(f); A = np.concatenate([B, nrm] + [f[k][:, None] for k in keys], 1)
    xy = uv[t] * N; xy[..., 1] = N - xy[..., 1]; idx = np.arange(len(q) * 4).reshape(-1, 4)
    img, mask = raster(xy.reshape(-1, 2), tris(idx), A[q.reshape(-1)], N, N, grow=.02); im2 = Image.new('I', (1, 1))
    iid = np.full((N, N), 0, np.int32); ii, _ = raster(xy.reshape(-1, 2), tris(idx), np.repeat(isl[t[:, 0]], 4)[:, None].astype(float), N, N, grow=.02); iid = np.round(ii[..., 0]).astype(int)
    print('raster', round(time.time() - t0, 1)); M = mask; P = img[M][:, :3]; NN = norm(img[M][:, 3:6]); F = {k: img[M][:, 6 + i] for i, k in enumerate(keys)}; I = iid[M]
    sm = smooth; head, hand, foot, mouth = I == 13336, np.isin(I, (4454, 11686)), np.isin(I, (7300, 14496)), I == 12962
    E = {s: r.p['eye' + s] for s in S}; dist = lambda c: np.linalg.norm(P - c, axis=1)
    fwd, back = np.clip(-NN[:, 2], 0, 1), np.clip(NN[:, 2], 0, 1); up = NN[:, 1]

    # ---- height in metres ---------------------------------------------------------------------------------------------
    w1 = np.stack([noise3(P, 260, 3) - .5, noise3(P, 260, 4) - .5, noise3(P, 260, 5) - .5], 1)
    d1, d2 = worley3(P + w1 * .0006, 900, 1); pore = sm(.35, .05, d1); cell = np.clip(d2 - d1, 0, .5)
    lines = np.abs(noise3(P * [1, 2.2, 1], 420, 8) - .5) * 2; lines = 1 - sm(0, .22, lines)
    nose = np.exp(-((dist(E['L'] * .5 + E['R'] * .5 + [0, -.045, -.035])) / .03) ** 2); cheek = np.exp(-(np.minimum(dist(E['L'] + [-.018, -.04, -.005]), dist(E['R'] + [.018, -.04, -.005])) / .028) ** 2)
    h = -pore * (2.5e-5 + 4.5e-5 * (nose + cheek * .7)) * head - pore * 1.5e-5 * ~head + cell * 2.5e-5 - lines * 2.2e-5
    h += (fbm3(P, 120, 3, 21) - .5) * 3.0e-4 * (1 + .6 * head)                                   # soft unevenness
    # lips: fine upright cracks
    lip = sm(.0105, .0035, F['lip']) * head * sm(.5, .2, np.abs(NN[:, 0])); crack = 1 - sm(0, .3, np.abs(noise3(P * [1, .22, 1], 900, 12) - .5) * 2); h -= crack * lip * 1.4e-4
    # crow's feet and under-eye creases, forehead lines: faint here, strong in the old map
    def creases(k):
        o = np.zeros(len(P), np.float32)
        for s, sg in (('L', -1), ('R', 1)):
            c = E[s] + [sg * .034, .0, .012]; d = P - c; an = np.arctan2(d[:, 1], d[:, 0] * sg + .02); ray = np.sin(an * 17 + noise3(P, 90, 31) * 3); o -= sm(.35, .95, ray) * np.exp(-(np.linalg.norm(d, axis=1) / .016) ** 2)
            c = E[s] + [0, -.012, -.01]; d = P - c; rr = np.hypot(d[:, 0], (d[:, 1] + .012) * 1.3); o -= sm(.3, .95, np.sin(rr * 1500 + noise3(P, 120, 33) * 4)) * np.exp(-((rr - .024) / .008) ** 2) * (d[:, 1] < .004) * .7
        fy = P[:, 1] - E['L'][1] - .05; wob = (fbm3(P * [1, .4, 1], 45, 2, 35) - .5) * .012; ln = sm(.55, .98, np.sin((fy + wob) * 2 * np.pi / .0115)); o -= ln * np.exp(-(fy / .022) ** 2) * sm(.075, .03, np.abs(P[:, 0])) * (P[:, 2] < E['L'][2] + .05) * head
        c = (E['L'] + E['R']) / 2 + [0, .018, -.02]; d = P - c; o -= sm(.6, .98, np.cos(d[:, 0] * 2 * np.pi / .011)) * np.exp(-(d[:, 1] / .013) ** 2 - (d[:, 0] / .012) ** 2) * head
        return o * k
    cr = creases(1.)
    # neck rings
    ny = P[:, 1] + (fbm3(P * [1, .3, 1], 30, 2, 37) - .5) * .02; neck = np.exp(-((P[:, 1] - r.p['neck'][1] - .03) / .045) ** 2) * (np.abs(P[:, 0]) < .1); ring = sm(.7, .99, np.sin(ny * 2 * np.pi / .019)) * neck
    # hands: knuckle folds on the back, flexion creases in the palm, washer-woman ridges at the tips
    kn = np.zeros(len(P), np.float32); pad = np.zeros_like(kn); nail = np.zeros_like(kn); nailrim = np.zeros_like(kn); veinh = np.zeros_like(kn); H = np.nonzero(hand)[0]; PH = P[H]
    for s in S:
        W_ = r.W['hand' + s]; sg = 1 if s == 'L' else -1; back_ = W_.T @ np.array([-sg, 0, 0.])
        for i in range(1, 6):
            for k in (2, 3):
                c = r.p[f'f{i}{s}_{k}']; nx = r.tip[f'f{i}{s}'] if k == 3 else r.p[f'f{i}{s}_3']; ax = norm(nx - r.p[f'f{i}{s}_{k-1}']); d = PH - c; a = d @ ax; rad = np.linalg.norm(d - a[:, None] * ax, axis=1); w = np.exp(-(a / .0052) ** 2) * (rad < .014)
                dors = NN[H] @ norm(back_ - ax * np.dot(back_, ax)) if i > 1 else NN[H] @ norm(np.cross(ax, W_.T @ np.array([0, 0, 1.])) * 1.)
                kn[H] = np.minimum(kn[H], -w * (.25 + .75 * sm(-.2, .5, np.abs(dors))) * sm(.1, .9, np.sin(a * 2 * np.pi / .0026 + noise3(PH, 300, 41) * 3.0)))
            T = r.tip[f'f{i}{s}']; ax = norm(T - r.p[f'f{i}{s}_3']); d = PH - T; a = d @ ax; dv = norm(back_ - ax * np.dot(back_, ax))
            if i == 1: dv = norm(np.cross(ax, np.cross(W_.T @ np.array([-sg * .55, 0, -.85]), ax)))
            sd = np.cross(ax, dv); u_, v_ = (d @ sd) / .0062, (a + .0062) / .0068; facing = NN[H] @ dv; e = np.maximum(np.abs(u_), np.abs(v_)) * .5 + np.hypot(u_, v_) * .5
            m = sm(1.02, .9, e) * sm(.35, .6, facing); nail[H] = np.maximum(nail[H], m); nailrim[H] = np.maximum(nailrim[H], np.exp(-((e - 1.0) / .12) ** 2) * sm(.3, .6, facing)); pad[H] = np.maximum(pad[H], np.exp(-(np.linalg.norm(d + ax * .008, axis=1) / .014) ** 2))
    palm_ = sm(-.1, .5, F['palm']) * hand; warp = np.stack([fbm3(P, 160, 2, 51 + k) - .5 for k in range(3)], 1) * .006
    ridge = 1 - np.abs(noise3(P + warp, 420, 55) * 2 - 1); ridge = sm(.55, .98, ridge); soak = np.clip(np.maximum(pad * (.35 + .65 * sm(-.3, .4, F['palm'])), palm_ * .55) , 0, 1) * (1 - nail); sole = foot * sm(-.2, -.8, up); soak = np.maximum(soak, sole * .7)
    pcre = 1 - sm(0, .1, np.abs(fbm3(P, 38, 2, 58) - .5) * 2); h += kn * 2.6e-4 * (1 - nail) - pcre * palm_ * 2.5e-4 - nailrim * 2.2e-4 * hand + nail * 1.2e-4
    # veins stand up a little on hands, forearms, feet, temples
    vw = P + np.stack([fbm3(P, 22, 3, 61 + k) - .5 for k in range(3)], 1) * .035
    def vein(freq, seed, width): a = np.abs(noise3(vw, freq, seed) - .5) * 2; return sm(width, width * .15, a)
    v1, v2, v3 = vein(17, 71, .055), vein(34, 75, .07), vein(62, 79, .1); limb = sm(.3, .6, F['hand']) * sm(.2, -.4, F['palm']) * (1 - pad)
    h += sm(.0, 1, v1 + v2 * .5) * 2.0e-4 * np.maximum(limb, foot * sm(-.2, .5, up))
    old = np.minimum(h, 9) + cr * 7.5e-4 - ring * 8e-4 + kn * 2.4e-4
    wr = np.abs(noise3(P + np.stack([fbm3(P, 60, 2, 81 + k) - .5 for k in range(3)], 1) * .012, 120, 85) * 2 - 1); wr = 1 - sm(0, .35, wr); fine = 1 - sm(0, .3, np.abs(noise3(P + warp * .7, 320, 88) * 2 - 1)); old -= wr * 3.4e-4 * (1 - lip) * (1 - nail) + fine * 1.1e-4
    young = h + cr * 1.5e-4 - ring * 1.5e-4
    # ---- colour -------------------------------------------------------------------------------------------------------
    f1, f2, f3, f4 = fbm3(P, 11, 4, 101), fbm3(P, 19, 4, 105), fbm3(P, 31, 3, 109), fbm3(P, 75, 3, 113); mix = lambda a, c, k: a + (c - a) * (k[:, None] if np.ndim(k) else k)
    side = sm(.1, -.7, NN[:, 2]) ; under = np.exp(-((dist(E['L']) / .021) ** 2)) + np.exp(-((dist(E['R']) / .021) ** 2)); socket = np.clip(np.maximum(np.exp(-(dist(E['L'] + [.002, -.003, -.012]) / .0195) ** 2), np.exp(-(dist(E['R'] + [-.002, -.003, -.012]) / .0195) ** 2)) * 1.25, 0, 1)
    ear = head * sm(.066, .074, np.abs(P[:, 0])) * np.exp(-((P[:, 1] - E['L'][1] + .012) / .035) ** 2); lipmask = lip
    dead = np.repeat(lin('818884')[None], len(P), 0); dead = mix(dead, lin('687980'), sm(.45, .75, f1) * .6); dead = mix(dead, lin('74806e'), sm(.5, .78, f2) * .5); dead = mix(dead, lin('71677a'), sm(.5, .8, fbm3(P, 14, 3, 117)) * .6); dead = mix(dead, lin('a3aaa0'), sm(.52, .8, f3) * .45)
    marble = np.clip(v1 * .75 + v2 * .5 + v3 * .22, 0, 1) * sm(.3, .62, fbm3(P, 9, 2, 121)); dead = mix(dead, lin('39484f'), marble * .62); dead = mix(dead, lin('4b3f52'), marble * sm(.5, .7, f2) * .4)
    dead = mix(dead, lin('564a5c'), (ear * .55 + nose * .35 + pad * .25)); dead = mix(dead, lin('2c3034'), socket * .80); dead = mix(dead, lin('3a2f3d'), np.exp(-(F['lid'] / .0028) ** 2) * head * .6)
    dead = mix(dead, lin('474552'), lipmask * .78); dead = mix(dead, lin('2b2a33'), np.exp(-(F['lip'] / .0022) ** 2) * head * .7); dead = mix(dead, lin('b9beb2'), soak * .5); dead = mix(dead, lin('5b6468'), ridge * soak * .55)
    dead = mix(dead, lin('596068'), nail * .7); dead = mix(dead, lin('9aa39c'), nail * sm(.0015, .0005, F['tip'] - .0008) * .6); dead = mix(dead, lin('2d2b2a'), nailrim * hand * .7)
    dead *= (1 - pore * .16 * head - lines * .05 - cell * .04)[:, None]; dead *= (.86 + .28 * f4)[:, None]
    spots = sm(.16, .08, worley3(P, 85, 130)[0]) * (fbm3(P, 20, 2, 131) > .55); dead = mix(dead, lin('47403f'), spots * .4)
    # sand stuck on the side he lay on: left cheek and jaw, chest, palms, knees, feet; and salt where it dried
    lay = np.clip(sm(-.005, -.05, P[:, 0]) * head * sm(.9, .2, socket) * sm(E['L'][1] + .045, E['L'][1] - .03, P[:, 1]) + (I == 14469) * sm(.0, -.6, NN[:, 2]) * .9 + palm_ * .7 + foot * .6 + hand * .28, 0, 1)
    gd, _ = worley3(P, 1050, 141); gd2, _ = worley3(P, 620, 142); clump = fbm3(P, 48, 3, 143); amt = sm(.50, .70, clump + lay * .2 - .12) * lay * np.where(I == 14469, .25, 1); grain = (I != 14469) * np.maximum(sm(.5, .28, gd) * (_h3(P, 1050, 7) < amt * .95), sm(.45, .25, gd2) * (_h3(P, 620, 9) < amt * .5)) * (1 - nail * .7)
    gcol = mix(np.repeat(lin('6B6152')[None], len(P), 0), lin('a59a84'), _h3(P, 1050, 11)); gcol = mix(gcol, lin('2e2b27'), (_h3(P, 1050, 13) > .82) * 1.); dead = mix(dead, lin('5c564b'), amt * .35); dead = mix(dead, gcol, grain * .92)
    salt = sm(.58, .78, fbm3(P, 42, 4, 151)) * sm(.45, .9, noise3(P, 1400, 152)) * sm(.3, .7, noise3(P, 420, 153)) * (1 - lay) * (head * .8 + .35); dead = mix(dead, lin('c9cdc6'), salt * .15)
    dh = young + grain * 2.6e-4 - ridge * soak * 2.4e-4 + marble * 3e-5
    live = np.repeat(lin('a8826f')[None], len(P), 0); live = mix(live, lin('b58f7c'), sm(.45, .75, f1) * .5); live = mix(live, lin('94705f'), sm(.5, .78, f2) * .5); live = mix(live, lin('8f7a70'), sm(.5, .8, f3) * .35)
    live = mix(live, lin('99534a'), np.clip(nose * .5 + cheek * .38 + ear * .55 + np.abs(kn) * .5 + pad * .28, 0, 1) * (.6 + .6 * f4)); live = mix(live, lin('6f7a80'), np.clip(v1 + v2 * .5, 0, 1) * (limb * .32 + .09)); live = mix(live, lin('75585a'), socket * .42); live = mix(live, lin('8c5350'), lipmask * .62); live = mix(live, lin('4a2a2a'), np.exp(-(F['lip'] / .002) ** 2) * head * .6)
    live = mix(live, lin('b98d7d'), nail * .6); live = mix(live, lin('c9b7a4'), nail * sm(.0016, .0006, F['tip'] - .0006) * .7); live = mix(live, lin('3a2a22'), nailrim * hand * .6); live *= (1 - pore * .14 * head - lines * .06 - cell * .05)[:, None]; live *= (.9 + .2 * f4)[:, None]
    live = mix(live, lin('5d4034'), sm(.14, .06, worley3(P, 110, 133)[0]) * (fbm3(P, 24, 2, 134) > .52) * .45); live = mix(live, lin('3b352f'), hand * sm(.55, .75, fbm3(P, 90, 3, 160)) * (.25 - kn * .3)) # grime in the lines
    # ---- roughness and thinness -----------------------------------------------------------------------------------------
    rough = .52 + (f4 - .5) * .25 + cell * .1 - nose * .08 * head + grain * .3 + salt * .22 - lipmask * .12 - nail * .2; ao = np.clip(1 - pore * .25 * head - lipmask * crack * .2 - np.exp(-(F['lip'] / .0025) ** 2) * head * .5 + kn * .35 - nailrim * .35 - np.exp(-(F['lid'] / .002) ** 2) * head * .25, 0, 1)
    thin = np.clip(ear * 1.1 + pad * .5 + nose * .35 + hand * .25 + lipmask * .3 + np.exp(-(F['lid'] / .006) ** 2) * head * .4, 0, 1)
    # mouth interior and sockets are dark and wet
    gum = mix(np.repeat(lin('3a2c33')[None], len(P), 0), lin('15121a'), sm(-.13, -.07, P[:, 2])); sock = np.isin(I, (5736, 12941))
    dead[mouth] = gum[mouth] * .8; live[mouth] = gum[mouth] * [1.7, 1.05, 1.]; dead[sock] = lin('3d3036') * .6; live[sock] = lin('6b3a3a') * .6; rough[mouth | sock] = .22; thin[mouth] = .1
    # a glove a size too big: long soft folds lying across every limb, small crumples between them (climbers)
    st = P * np.array([1., 1., 1.]); q1 = np.stack([fbm3(P, 14, 3, 191 + k) - .5 for k in range(3)], 1) * .045; f1 = 1 - np.abs(noise3(st + q1, 42, 195) * 2 - 1) * 1.9; f2 = 1 - np.abs(noise3(st + q1 * .6, 95, 196) * 2 - 1) * 2.1; glove = np.minimum(h, 9) * .6 + np.clip(f1, 0, 1) ** 2 * 1.9e-3 + np.clip(f2, 0, 1) ** 2 * .75e-3 - wr * 2.4e-4 - fine * 1.2e-4
    for a in (dh, young, old, glove): a[mouth | sock] = (fbm3(P[mouth | sock], 300, 2, 170) - .5) * 1e-4
    print('paint', round(time.time() - t0, 1))

    def full(a, k): o = np.zeros((N, N, k), np.float32); o[M] = a if k > 1 else a[:, None]; return dilate(o, M, max(4, N // 200))
    def swatches(col, teeth, tongue):
        for (x, y, w, hh), c, kind in ((TEETH, teeth, 0), (TONGUE, tongue, 1)):
            x0, x1, y0, y1 = int(x * N) - 2, int((x + w) * N) + 2, N - int((y + hh) * N) - 2, min(N, N - int(y * N) + 2); yy, xx = np.mgrid[y0:y1, x0:x1]; pp = np.stack([xx, yy, yy * 0], -1) / N; n_ = fbm3(pp, 90, 4, 201 + kind); t_ = (yy - y0) / (y1 - y0)
            col[y0:y1, x0:x1] = lin(c) * (.55 + .7 * n_)[..., None] * ((.35 + .65 * sm(0, .45, t_)) if kind == 0 else 1.)[..., None] if kind == 0 else lin(c) * (.6 + .7 * n_)[..., None]
        return col
    def save(name, a, size=None, q=86): im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); im = im if not size or size == N else im.resize((size, size), Image.LANCZOS); im.save(os.path.join(OUT, name + '.webp'), quality=q, method=5); print(name, im.size, os.path.getsize(os.path.join(OUT, name + '.webp')) // 1024, 'KB')
    save('skin_dead_col', srgb(swatches(full(dead, 3), '8d8a72', '3b3540'))); save('skin_live_col', srgb(swatches(full(live, 3), 'a89c82', '6d3a3c')))
    # normal maps: slope of the height divided by the real size of a pixel, per island
    Pf = full(P, 3); gx = (np.roll(Pf, -1, 1) - np.roll(Pf, 1, 1)) / 2; gy = (np.roll(Pf, 1, 0) - np.roll(Pf, -1, 0)) / 2; E1, F1, G1 = (gx * gx).sum(-1), (gx * gy).sum(-1), (gy * gy).sum(-1); su, sv = np.sqrt(E1), np.sqrt(G1); med = np.median(su[M]); su, sv = np.clip(su, med * .2, med * 6), np.clip(sv, med * .2, med * 6)
    for name, a in (('skin_dead_nrm', dh), ('skin_live_nrm', young), ('skin_old_nrm', old + grain * 1e-4), ('skin_glove_nrm', glove + grain * .6e-4)):
        H_ = full(a, 1)[..., 0]; dx = (np.roll(H_, -1, 1) - np.roll(H_, 1, 1)) / 2 / su; dy = (np.roll(H_, 1, 0) - np.roll(H_, -1, 0)) / 2 / sv; edge = ~(M & np.roll(M, 1, 0) & np.roll(M, -1, 0) & np.roll(M, 1, 1) & np.roll(M, -1, 1)); dx[edge] = dy[edge] = 0
        n = norm(np.stack([-np.clip(dx, -1.5, 1.5), -np.clip(dy, -1.5, 1.5), np.ones_like(dx)], -1)); save(name, n * .5 + .5, N // 2 if 'glove' in name else None, q=90)
    save('skin_orm', full(np.stack([ao, rough, thin], 1), 3), N // 2); print('done', round(time.time() - t0, 1))


def _h3(P, f, s):
    from human_core import _h
    i = np.floor(P.astype(np.float32) * f + 1000).astype(np.int64); return _h(i[:, 0], i[:, 1], i[:, 2], s)


if __name__ == '__main__': main()
