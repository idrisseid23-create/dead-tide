"""Tiling textures for the lighthouse (and anyone else who wants plaster, iron, brass, wood, fabric...).
Run: /opt/dt-tools/bpy/bin/python tower_tex.py [name ...]   No Blender needed."""
import sys
from lib_mat import *
N = 1024


def paint_base():
    """Old paint on plaster, shared by every paint colour: returns the layers that make it."""
    low, mid, fine = fbm(N, 3, 7, 11, .6), fbm(N, 9, 6, 12, .6), fbm(N, 60, 4, 13)
    web = np.maximum(cracks(N, 7, 21, .03, 14, .42), cracks(N, 24, 22, .05, 5, .4) * sstep(.4, .7, low))
    # paint lifts off where the noise is high, along cracks first, in flakes with crisp edges
    flake = low * .55 + mid * .4 + web * .045 + (worley(N, 34, 23)[2] - .5) * .05 + (fine - .5) * .04
    gone = sstep(.655, .662, flake)
    edge = np.clip(blur(gone, 3) - gone * .999, 0, 1) * (1 - gone)      # curled lip round each hole
    brush = fbm(N, 5, 6, 14, stretch=(14, 1))
    height = .45 + .05 * low + .05 * brush + .03 * fine + .22 * edge * 2 - .3 * gone * (.8 + .4 * mid) - .1 * web * (1 - gone)
    return dict(low=low, mid=mid, fine=fine, web=web, gone=gone, edge=np.clip(edge * 2.4, 0, 1), brush=brush, h=height)


def paint(kind, base):
    low, mid, fine, web, gone, edge, brush = (base[k] for k in ('low', 'mid', 'fine', 'web', 'gone', 'edge', 'brush'))
    drip = fbm(N, 4, 7, 31, .6, stretch=(10, 1)); big = fbm(N, 2, 7, 32, .62); mould = sstep(.5, .74, fbm(N, 4, 8, 33, .68) * .6 + big * .45)
    top, second, under, tone = dict(
        cream=('#9b917a', '#66705c', '#8d887b', '#54624c'), brown=('#57432f', '#3a3026', '#8a8072', '#241b14'),
        red=('#5f2a22', '#43332d', '#7d756b', '#2c1512'), grey=('#6d7778', '#4f5f5c', '#8b887f', '#37433f'))[kind]
    c = lay(flat(N, top), second, mould * (.75 if kind == 'cream' else .55))
    c = shade(c, .86 + .2 * brush) ; c = shade(c, .9 + .16 * low)
    c = lay(c, tone, sstep(.55, .85, drip) * .42)                       # damp runs
    c = lay(c, tone, web * .6 * (1 - gone)); c = lay(c, tone, specks(N, 130, 34, .22, .3) * sstep(.4, .7, mid) * .5)
    bare = shade(flat(N, under), .5 + .5 * mid); bare = lay(bare, '#45413a', sstep(.4, .7, fine * .5 + low * .5) * .6)
    c = lay(c, bare, gone); c = lay(c, np.clip(c * 1.18 + .02, 0, 1), edge * .55)
    c = shade(c, .93 + .1 * fine)
    save_set('paint_' + kind, c, None)
    if kind == 'cream':
        rough = mix(.46 + .22 * mould + .14 * fine, .93, gone) + .12 * web
        save('paint_nrm', normal_map(base['h'], N / 2, .0045), 90)
        save('paint_orm', np.dstack([cavity(base['h'], 8, 2.2), np.clip(rough, 0, 1), np.zeros((N, N))]), 84)


def plaster():
    low, mid, fine = fbm(N, 3, 8, 41, .66), fbm(N, 12, 6, 42, .6), fbm(N, 90, 3, 43)
    trowel = warp(fbm(N, 3, 6, 44, stretch=(1, 7)), (low - .5) * 160, (mid - .5) * 50)
    cr = cracks(N, 4, 45, .012, 20, .4); pit = specks(N, 70, 46, .16, .35)
    c = lay(flat(N, '#8f897b'), '#6b665a', sstep(.35, .8, low)); c = lay(c, '#4a4a40', sstep(.6, .9, fbm(N, 3, 8, 47, .68)) * .7)
    c = shade(c, .84 + .2 * trowel + .1 * fine); c = lay(c, '#2b2823', cr * .8); c = lay(c, '#3c3930', pit * .5)
    h = .5 + .22 * (trowel - .5) + .1 * (mid - .5) + .05 * fine - .3 * cr - .22 * pit
    save_set('plaster', c, h, .86 + .1 * fine, 0, depth=.006)


def stone_col(seed, n=N):
    low, mid, fine = fbm(n, 3, 8, seed, .64), fbm(n, 14, 6, seed + 1, .62), fbm(n, 120, 3, seed + 2)
    c = lay(flat(n, '#625f57'), '#474a47', sstep(.3, .75, low)); c = lay(c, '#77726a', sstep(.6, .85, mid) * .6)
    c = lay(c, '#2c2e2c', sstep(.56, .85, fbm(n, 5, 8, seed + 3, .68)) * .55)
    sp, sp2 = specks(n, 150, seed + 4, .22, .4), specks(n, 170, seed + 5, .2, .35)
    c = lay(c, '#8d897f', sp * .5); c = lay(c, '#262725', sp2 * .6)
    return c, low, mid, fine, sp2


def stone():
    c, low, mid, fine, sp = stone_col(51)
    chip = sstep(.66, .78, fbm(N, 9, 7, 56, .6))
    h = .5 + .25 * (low - .5) + .22 * (mid - .5) + .08 * fine - .12 * sp - .22 * chip * mid
    c = shade(c, .9 + .2 * (1 - chip)); worn = sstep(.45, .7, blur(low, 20))
    save_set('stone', c, h, .62 + .2 * fine + .14 * chip - .12 * worn, 0, depth=.008)


def brick_mask(cols, rows, mortar, wob, seed, n=N, fade=.1):
    """Running-bond layout -> 0..1 brick face, per-brick random, edge distance (in metres-ish units of a row)."""
    u, v = grid(n); w1, w2 = (fbm(n, 5, 7, seed, .55) - .5) * wob, (fbm(n, 5, 7, seed + 1, .55) - .5) * wob
    y = v * rows + w2 * rows; r = np.floor(y).astype(int) % rows; fy = y - np.floor(y)
    x = u * cols + w1 * cols + (r % 2) * .5; cidx = np.floor(x).astype(int) % cols; fx = x - np.floor(x)
    asp = rows / cols                                                  # brick length over height
    d = np.minimum(np.minimum(fy, 1 - fy), np.minimum(fx, 1 - fx) * asp)
    rnd = np.random.default_rng(seed + 9).random((rows, cols, 3)).astype(np.float32)[r, cidx]
    return sstep(mortar, mortar + fade, d), rnd, d


def flag():
    """Slabs of worn slate, laid in courses of uneven width."""
    f, rnd, d = brick_mask(3, 4, .006, .035, 61, fade=.02); c, low, mid, fine, sp = stone_col(64)
    c = shade(c, .72 + .5 * rnd[..., 0]); c = lay(c, '#3f4643', (rnd[..., 1] > .55) * .35)
    lay_ = fbm(N, 4, 6, 67, stretch=(1, 4)); edge_wear = sstep(.0, .07, d)
    grime = sstep(.48, .8, fbm(N, 4, 8, 68, .66)); c = lay(c, '#1e1e1a', grime * .45)
    c = lay(c, '#191815', 1 - f); c = shade(c, .78 + .22 * edge_wear)
    tilt = (rnd[..., 1] - .5) * .12
    h = (.55 + tilt + .12 * (lay_ - .5) + .1 * (mid - .5) + .05 * fine - .12 * (1 - edge_wear)) * f + .12 * (1 - f) * (1 + fine)
    save_set('flag', c, h, mix(.95, .5 + .22 * fine + .2 * grime, f), 0, depth=.012)


def brick():
    """Soot-black brick, damp, with salt bloom."""
    f, rnd, d = brick_mask(8, 24, .05, .008, 71, fade=.08); low, mid, fine = fbm(N, 3, 8, 74, .66), fbm(N, 20, 5, 75, .6), fbm(N, 130, 2, 76)
    c = lay(flat(N, '#3a2f2b'), '#43322b', rnd[..., 0] ** 3); c = lay(c, '#24211f', (rnd[..., 1] > .5) * .7); c = shade(c, .7 + .5 * mid)
    c = lay(c, '#191817', sstep(.35, .7, low) * .55)
    m = shade(flat(N, '#5a5650'), .55 + .5 * fine); c = lay(c, m, 1 - f)
    salt = sstep(.6, .85, fbm(N, 5, 8, 77, .68)) * sstep(.35, .7, mid); c = lay(c, '#8f9089', salt * .42)
    c = lay(c, '#26302a', sstep(.62, .85, fbm(N, 3, 6, 78)) * .5)
    lost = (rnd[..., 2] > .86)
    h = (.62 + (rnd[..., 2] - .5) * .2 + .18 * (mid - .5) + .07 * fine - .25 * lost * mid) * f + (.25 + .12 * fine) * (1 - f)
    save_set('brick', c, h, mix(.95, .66 + .2 * fine + .1 * salt, f), 0, depth=.016)


def dirt():
    low, mid, fine = fbm(N, 3, 6, 81), fbm(N, 14, 6, 82), fbm(N, 80, 3, 83); f1, _, cid = worley(N, 26, 84)
    stones = (1 - sstep(.12, .3, f1 / (.5 + cid))) * (cid < .3)
    c = lay(flat(N, '#3b3129'), '#2a2420', low); c = shade(c, .7 + .55 * mid); c = lay(c, '#565049', stones * .7); c = lay(c, '#4c4238', specks(N, 120, 85, .3, .3) * .5)
    save_set('tower_dirt', c, .4 + .3 * low + .22 * mid + .1 * fine + .25 * stones, mix(.95, .55, sstep(.55, .8, 1 - low) * .7), 0, depth=.03)


def iron():
    """Black cast iron: sand-cast skin, rubbed edges of bare metal, rust coming through."""
    low, mid, fine = fbm(N, 4, 8, 91, .68), fbm(N, 16, 6, 92, .62), fbm(N, 150, 2, 93)
    rust = sstep(.55, .72, low * .55 + mid * .5); deep = sstep(.66, .82, low * .55 + mid * .5); pit = specks(N, 90, 94, .3, .4) * sstep(.45, .6, mid)
    c = shade(flat(N, '#33343a'), .8 + .3 * fine + .15 * low); c = lay(c, '#3d2c25', rust * .7); c = lay(c, '#5a3423', deep * .6 * (.5 + .5 * fine)); c = lay(c, '#1f1a18', pit * .6)
    h = .5 + .1 * mid + .16 * fine + .18 * rust * fine - .3 * pit
    save_set('iron', c, h, np.clip(.52 + .1 * fine + .3 * rust - .1 * low, 0, 1), np.clip(.75 * (1 - rust), 0, 1), depth=.0022)


def metalpaint():
    """Neutral enamel on steel. Tint it with vertex colour. Chips show dark metal and rust."""
    low, mid, fine = fbm(N, 4, 8, 101, .62), fbm(N, 18, 6, 102, .6), fbm(N, 140, 2, 103)
    f = low * .5 + mid * .45 + (worley(N, 50, 104)[2] - .5) * .08 + cracks(N, 12, 105, .03, 10) * .04
    chip = sstep(.665, .675, f); ring = np.clip(blur(chip, 5) * 1.5, 0, 1) * (1 - chip)
    c = shade(flat(N, '#c2c2bc'), .84 + .2 * low + .05 * fine); c = lay(c, '#8c8a80', sstep(.55, .8, fbm(N, 5, 7, 106)) * .45)
    c = lay(c, '#8a6a52', ring * .6); run = blur(chip, (26, 1.2)); c = lay(c, '#77563f', np.clip(run * 1.6, 0, 1) * (1 - chip) * .45)
    c = lay(c, lay(flat(N, '#2f2a28'), '#5a3724', sstep(.45, .6, fbm(N, 40, 4, 107))), chip)
    orange = (fbm(N, 50, 3, 108) - .5) * .12                         # orange peel in the enamel
    h = .55 + orange + .05 * ring - .28 * chip * (.7 + .6 * fine)
    save_set('metalpaint', c, h, mix(.36 + .12 * fine + .14 * low, .8, chip), chip * .45, depth=.0016)


def brass():
    low, mid, fine = fbm(N, 3, 8, 111, .68), fbm(N, 14, 6, 112, .62), fbm(N, 120, 3, 113); spun = fbm(N, 6, 6, 114, stretch=(1, 24))
    tarn = sstep(.42, .72, low * .6 + mid * .42); green = sstep(.74, .84, low * .6 + mid * .45)
    c = lay(flat(N, '#96774e'), '#5c452c', tarn * .85); c = shade(c, .88 + .2 * spun); c = lay(c, '#3a2e20', sstep(.6, .85, fbm(N, 6, 6, 115)) * .6); c = lay(c, '#46594d', green * .4)
    scr = np.maximum(sstep(.82, .9, fbm(N, 4, 6, 116, stretch=(1, 50))), sstep(.84, .92, fbm(N, 4, 6, 117, stretch=(50, 1))))
    c = lay(c, '#c2a066', scr * .35)
    save_set('brass', c, .5 + .1 * spun + .06 * fine + .12 * green - .15 * scr, np.clip(.3 + .3 * tarn + .2 * green + .08 * fine, 0, 1), np.clip(1 - .7 * green - .15 * tarn, 0, 1), depth=.0009)


def grain(seed, rings=7, n=N, knots=2):
    """Wood grain running along u."""
    u, v = grid(n); r = np.random.default_rng(seed)
    bend = (fbm(n, 2, 4, seed, stretch=(1, 2)) - .5) * .5; y = v + bend * .22
    swirl = np.zeros((n, n), np.float32)
    for _ in range(knots):
        kx, ky, s = r.random(), r.random(), .02 + .025 * r.random()
        dx, dy = (u - kx + .5) % 1 - .5, (v - ky + .5) % 1 - .5; swirl += np.exp(-(dx * dx / (16 * s * s) + dy * dy / (2.5 * s * s))) * .11 * np.sign(dy + 1e-6)
    t = (y + swirl) * rings + fbm(n, 3, 4, seed + 1, stretch=(1, 3)) * 2.4
    ring = np.abs(((t * 2) % 2) - 1)
    fibre = fbm(n, 5, 6, seed + 2, stretch=(1, 40)); pores = sstep(.66, .8, fbm(n, 8, 5, seed + 3, stretch=(1, 30)))
    return ring, fibre, pores


def wood():
    """Dark old oak, oiled by hands. Grain along u, one metre."""
    ring, fib, por = grain(121); low, mid = fbm(N, 3, 8, 122, .68), fbm(N, 16, 6, 123, .6)
    c = lay(flat(N, '#4e3a28'), '#33251a', sstep(.35, .95, ring) * .75); c = shade(c, .74 + .5 * fib); c = lay(c, '#1c1510', por * .7)
    c = lay(c, '#6b5a47', sstep(.55, .85, low) * .35); c = lay(c, '#191411', sstep(.58, .82, fbm(N, 5, 8, 124, .7)) * .5)
    dent = specks(N, 24, 125, .2, .25) * mid; chk = sstep(.9, .95, fbm(N, 3, 5, 126, stretch=(1, 44)))
    c = lay(c, '#0f0c0a', chk * .8)
    save_set('wood', c, .5 + .2 * (fib - .5) + .1 * (1 - ring) - .2 * por - .25 * dent - .5 * chk, np.clip(.56 + .2 * fib + .14 * low - .1 * mid, 0, 1), 0, depth=.0035)


def planks():
    """Floorboards along u, 2 m, 11 boards, black gaps, iron nails, dust and boot wear."""
    u, v = grid(N); rows = 11; r = np.floor(v * rows).astype(int) % rows; fy = v * rows - np.floor(v * rows)
    rng = np.random.default_rng(131); off, tone, joint = rng.random(rows), rng.random(rows), rng.random(rows)
    ring, fib, por = grain(132, 26, knots=9); sh = (off[r] * N).astype(np.float32); z = np.zeros_like(sh)
    ring, fib, por = warp(ring, sh, z), warp(fib, sh, z), warp(por, sh, z)
    gap = 1 - sstep(.02, .055, np.minimum(fy, 1 - fy) + (fbm(N, 30, 3, 133) - .5) * .02)
    du = np.abs((u - joint[r] + .5) % 1 - .5) * 2; gap = np.maximum(gap, 1 - sstep(.0015, .004, du))   # end joints
    low, mid, fine = fbm(N, 3, 6, 134), fbm(N, 16, 6, 135), fbm(N, 120, 2, 136)
    c = lay(flat(N, '#5a4a39'), '#3a2e23', sstep(.3, .95, ring) * .7); c = shade(c, (.66 + .5 * tone[r]) * (.78 + .42 * fib)); c = lay(c, '#1d1712', por * .6)
    c = lay(c, '#766a58', sstep(.5, .8, low) * .34); c = lay(c, '#1f1a15', sstep(.56, .84, fbm(N, 4, 8, 137, .68)) * .6)
    nail = np.zeros((N, N), np.float32)
    for e in (.018, -.018):
        for q in (.27, .73): nail = np.maximum(nail, 1 - sstep(.0028, .0042, np.hypot((u - joint[r] - e + .5) % 1 - .5, (fy - q) / rows)))
    for k in (.33, .66):
        for q in (.27, .73): nail = np.maximum(nail, 1 - sstep(.0028, .0042, np.hypot((u - joint[r] - k + .5) % 1 - .5, (fy - q) / rows)))
    c = lay(c, '#201a18', np.clip(blur(nail, 4) * 2, 0, 1) * .6); c = lay(c, '#2b2624', nail); c = lay(c, '#080706', gap)
    cup = 1 - (fy * 2 - 1) ** 2
    h = (.6 + (tone[r] - .5) * .1 + .06 * cup + .1 * (fib - .5) + .05 * (1 - ring) - .08 * por - .12 * nail + .02 * fine) * (1 - gap)
    save_set('planks', c, h, np.clip(mix(.62 + .18 * fib + .16 * low - .14 * mid, .95, gap), 0, 1), nail * .6, depth=.009)


def fabric():
    """Coarse grey wool blanket, half a metre. Tint with vertex colour."""
    u, v = grid(N); t = 84; w1, w2 = (fbm(N, 20, 4, 141) - .5) * .5, (fbm(N, 20, 4, 142) - .5) * .5
    a, b = np.sin((u * t + w1) * 2 * np.pi), np.sin((v * t + w2) * 2 * np.pi); over = (np.sin((u * t + v * t) * np.pi * 1) > 0)
    weave = np.where(over, np.abs(a), np.abs(b)); fuzz = fbm(N, 50, 4, 143); hair = sstep(.72, .85, warp(fbm(N, 8, 6, 144, stretch=(1, 26)), (fuzz - .5) * 60, (fuzz - .5) * 60))
    low = fbm(N, 3, 6, 145); c = shade(flat(N, '#9a9a96'), .5 + .32 * weave + .2 * fuzz); c = shade(c, .82 + .3 * low); c = lay(c, '#c4c2bb', hair * .25); c = lay(c, '#4f4c45', sstep(.55, .82, fbm(N, 3, 8, 146, .66)) * .4)
    save_set('fabric', c, .3 + .4 * weave + .25 * fuzz + .12 * hair, .93, 0, depth=.0014, q=70)


def oilcloth():
    """Kitchen oilcloth: faded blue-green check on off-white, cracked and ringed by mugs."""
    u, v = grid(N); k = 10; ca, cb = (np.floor(u * k * 2) % 2), (np.floor(v * k * 2) % 2); low, mid, fine = fbm(N, 3, 6, 151), fbm(N, 14, 6, 152), fbm(N, 120, 2, 153)
    line = np.maximum(np.abs(np.sin(u * k * 4 * np.pi)) > .985, np.abs(np.sin(v * k * 4 * np.pi)) > .985).astype(np.float32)
    c = flat(N, '#9c9a8b'); c = lay(c, '#4d6a68', ca * .5); c = lay(c, '#3f5c5b', cb * .5); c = lay(c, '#37494a', blur(line, .8) * .5)
    wear = sstep(.5, .72, low * .6 + mid * .45); c = lay(c, '#8b8675', wear * .6); cr = np.maximum(cracks(N, 16, 154, .03, 8, .45), cracks(N, 4, 155, .008, 16, .4))
    ringm = np.zeros((N, N), np.float32); r = np.random.default_rng(156)
    for _ in range(7):
        x, y, s = r.random(), r.random(), .036 + r.random() * .012; d = np.hypot((u - x + .5) % 1 - .5, (v - y + .5) % 1 - .5) + (mid - .5) * .004
        ringm = np.maximum(ringm, (1 - sstep(.001, .004, np.abs(d - s))) * (.3 + .6 * r.random()) * sstep(.3, .5, mid))
    c = lay(c, '#4a3826', ringm * .6); c = lay(c, '#2f2b24', cr * .7); c = lay(c, '#3b372d', sstep(.56, .84, fbm(N, 4, 8, 157, .68)) * .5); c = shade(c, .92 + .12 * fine)
    save_set('oilcloth', c, .5 + .05 * fine + .05 * mid - .2 * cr + .03 * ringm, np.clip(.3 + .3 * wear + .3 * cr + .1 * fine, 0, 1), 0, depth=.0012)


def towerwall():
    """Outside wall, 4 m: granite blocks under a hundred coats of white paint, blistered by salt. Colour is neutral: the big map adds bands and drips."""
    f, rnd, d = brick_mask(5, 10, .02, .018, 161, fade=.06); low, mid, fine = fbm(N, 4, 8, 164, .64), fbm(N, 20, 6, 165, .6), fbm(N, 130, 3, 166)
    lump = fbm(N, 12, 5, 167); cr = np.maximum(cracks(N, 9, 168, .02, 10, .4), cracks(N, 30, 169, .05, 4, .35))
    gone = sstep(.655, .668, low * .42 + mid * .42 + cr * .1 + (1 - sstep(0, .2, d)) * .06 + (worley(N, 70, 170)[2] - .5) * .06)
    edge = np.clip(blur(gone, 2) * 2, 0, 1) * (1 - gone)
    c = shade(flat(N, '#c4c2b8'), .84 + .18 * low + .06 * fine); c = shade(c, .93 + .1 * rnd[..., 0]); c = lay(c, '#8f8b7c', sstep(.5, .85, fbm(N, 5, 8, 171, .68)) * .45)
    c = lay(c, '#6d6a5f', (1 - f) * .55); c = lay(c, '#4a4740', cr * .6)
    s, *_ = stone_col(172); c = lay(c, shade(s, .9 + .4 * (rnd[..., 1] - .5)), gone); c = lay(c, np.clip(c * 1.1, 0, 1), edge * .5)
    h = .62 + (rnd[..., 1] - .5) * .14 + .16 * (lump - .5) + .06 * (mid - .5) + .03 * fine - .2 * (1 - f) + .05 * edge - .09 * gone * (1 + fine) - .05 * cr
    save_set('towerwall', c, h, np.clip(mix(.52 + .16 * low + .1 * fine, .9, gone), 0, 1), 0, depth=.03)


ALL = dict(plaster=plaster, stone=stone, flag=flag, brick=brick, dirt=dirt, iron=iron, metalpaint=metalpaint, brass=brass, wood=wood, planks=planks, fabric=fabric, oilcloth=oilcloth, towerwall=towerwall)
if __name__ == '__main__':
    want = sys.argv[1:] or [*ALL, 'paint']
    for w in want:
        if w == 'paint':
            b = paint_base()
            for k in ('cream', 'brown', 'red', 'grey'): paint(k, b)
        else: ALL[w]()
