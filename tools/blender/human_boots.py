"""Rubber and leather boots: rings wrapped round a smoothed-out foot, with a real sole. Works in the bind pose."""
import bmesh, bpy
import numpy as np
from mathutils.bvhtree import BVHTree
from human_core import *
from human_rig import IDX, BONES, S
from human_props import part, grid_tris, fix_out


def _hull(p):
    bm = bmesh.new(); [bm.verts.new(x) for x in p]; bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.triangulate(bm, faces=bm.faces); bm.verts.ensure_lookup_table(); bm.verts.index_update(); v = [tuple(x.co) for x in bm.verts]; f = [[q.index for q in g.verts] for g in bm.faces]; bm.free(); return BVHTree.FromPolygons(v, f)


def boots(P, top=1.4, color=(.03, .03, .028), over=(), mat='oilskin', sole_color=(.016, .016, .016), gap=.006, shaft_gap=.013, fold=True, sole=.024, big=1., name='boots', lods=(0, 1, 2)):
    r, k = P.rig, P.scale; nc = 24; ids = np.arange(NBODY)
    for s in S:
        sd = (P.B[:, 0] < 0) if s == 'L' else (P.B[:, 0] >= 0); foot = P.w('foot', 'toe') > .45; F = P.B[sd & foot]; an, kn, to = r.p['foot' + s], r.p['shin' + s], r.p['toe' + s]; fw = norm((to - an) * [1, 0, 1]); up = np.array([0, 1., 0]); side = np.cross(fw, up); g0 = F[:, 1].min(); f = (F - an) @ fw
        ball = (to - an) @ fw; trees = [_hull(F[f > ball - .035 * k]), _hull(F[(f > -1) & (f < ball + .01 * k) & (F[:, 1] < an[1] - .02 * k)]), _hull(F[(f < ball + .02 * k)] * 1.)]; shin = sd & (P.w('shin', 'foot') > .4); qs = P.q[shin[P.q].all(1)]; trees.append(BVHTree.FromPolygons(P.B.tolist(), qs.tolist())); shaft = [BVHTree.FromPolygons(o.v.tolist(), o.q[((o.v[o.q][:, :, 0].mean(1) < 0) == (s == 'L')) & (o.a['leg'][o.q][:, :, 0].mean(1) > .9)].tolist()) for o in over]
        def cast(c, d, more=()):
            best = 0.
            for t in list(trees) + list(more): h = t.ray_cast(c + d * .5, -d, .5); best = max(best, .5 - h[3]) if h[0] is not None else best
            return best
        ax = norm(an - kn); ln = np.linalg.norm(an - kn); t0 = top - 1; rings, cens, soft = [], [], []; piv = an + fw * .060 * k + up * .030 * k; n1 = 10
        for i in range(n1): t = t0 + (1 - t0 - .16) * i / (n1 - 1); c = kn + ax * ln * t; u, w = side - ax * (side @ ax), None; u = norm(u); w = np.cross(ax, u); w = w if w @ fw > 0 else -w; rings.append((c, u, w, shaft_gap * (1 if i < n1 - 2 else .8), shaft if i < 4 else ()))
        for th in np.radians([12, 28, 44, 60, 76]): e = -fw * np.cos(th) - up * np.sin(th); d = cast(piv + e * .03 * k, e); c = piv + e * (.03 * k + d) * .5; rings.append((c, side, -e, gap * 1.3, ()))
        L = f.max(); p0 = (piv - an) @ fw; cy = g0 + .034 * k
        for q in (.0, .12, .26, .40, .55, .68, .80, .89, .955, .99): x = p0 + (L + .006 - p0) * q; rings.append((np.array([0, cy - .010 * q * k, 0]) + (an + fw * x) * [1, 0, 1], side, up, gap, ()))
        V = []
        for (c, u, w, g, mo) in rings:
            a = np.arange(nc) / nc * 2 * np.pi; rr = np.array([cast(c, u * np.cos(x) + w * np.sin(x), mo) for x in a]); rr = np.where(rr < .004, np.median(rr), rr)
            for _ in range(2): rr = rr * .5 + (np.roll(rr, 1) + np.roll(rr, -1)) * .25
            V.append([c + (u * np.cos(x) + w * np.sin(x)) * (q + g * big) for x, q in zip(a, rr)])
        V = np.array(V); n = len(V)
        for _ in range(3): V[1:-1] = V[1:-1] * .6 + (V[2:] + V[:-2]) * .2
        for _ in range(8): V[1:n1 - 1] = V[1:n1 - 1] * .5 + (V[2:n1] + V[:n1 - 2]) * .25
        V[-1] = V[-1].mean(0) + (V[-1] - V[-1].mean(0)) * .55
        if fold: # creases where the rubber gives at the ankle and instep, and a slack shaft
            for i in range(n): c = V[i].mean(0); wv = .0034 * np.sin(i * 2.4 + np.arange(nc) / nc * 2 * np.pi * 2 + P.rng.uniform(0, 1)) * smooth(2, 7, i) * smooth(20, 13, i); V[i] += norm(V[i] - c) * np.asarray(wv)[:, None]
        V[..., 1] = np.maximum(V[..., 1], g0 + .002); tip = V[-1].mean(0) + fw * .004 * k; rim = V[0]; c0 = rim.mean(0); inn = [c0 + (rim - c0) * .955 + ax * d for d in (-.0045, .0, .05)]; out = [c0 + (rim - c0) * 1.03 + ax * d for d in (.016, .0)]; V2 = np.concatenate([np.array(inn)[::-1], np.array(out)[::-1], V[1:], tip[None, None].repeat(nc, 1)]); m = len(V2); v = V2.reshape(-1, 3); arc = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(V2.mean(1), axis=0), axis=1))]); uv = np.stack([np.tile(np.minimum(np.arange(nc), nc - np.arange(nc)) * .016 / .5, m), np.repeat(arc, nc) / .5], 1); T = grid_tris(m, nc, True)
        cen = V2.mean(1); fn = np.cross(v[T[:, 1]] - v[T[:, 0]], v[T[:, 2]] - v[T[:, 0]]); rw = T[:, 0] // nc; ok = rw > 6; T = T if (fn[ok] * (v[T[ok]].mean(1) - cen[rw[ok]])).sum() > 0 else T[:, ::-1]; W, _ = P.nearest(v); part(P, name + s, mat, v, T, uv, color, W=W, lods=lods)
        # the sole: an outline round the foot, a step where the heel begins
        lo = V.reshape(-1, 3); lo = lo[lo[:, 1] < g0 + .045 * k]; cc = an + fw * ball * .55; ns = 32; O = []
        for i in range(ns): a = i / ns * 2 * np.pi; d = fw * np.cos(a) + side * np.sin(a); rel = (lo - cc) * [1, 0, 1]; al = rel @ d; pr = np.linalg.norm(rel - al[:, None] * d, axis=1); q = al[(pr < .012) & (al > 0)]; O.append(q.max() if len(q) else .04)
        O = np.array(O); O = O * .5 + (np.roll(O, 1) + np.roll(O, -1)) * .25; SV = []; A = np.arange(ns) / ns * 2 * np.pi; D_ = np.outer(np.cos(A), fw) + np.outer(np.sin(A), side); base = cc * [1, 0, 1]
        for e, y in ((-.004, sole + .004), (.0045, sole), (.005, sole * .45), (.0035, -.001), (-.05, -.001)):
            P_ = base + D_ * (O + e)[:, None]; z = (P_ - an) @ fw; arch = smooth(-.01, .008, z) * smooth(.075 * k, .05 * k, z) * .010 * (y < .01); P_ = P_ + up * (g0 + y + arch)[:, None]; SV.append(P_)
        SV = np.concatenate(SV); T = grid_tris(5, ns, True); fn = np.cross(SV[T[:, 1]] - SV[T[:, 0]], SV[T[:, 2]] - SV[T[:, 0]]); T = T if (fn[ns * 2:ns * 4] * (SV[T[ns * 2:ns * 4]].mean(1) - (base + up * g0))).sum() > 0 else T[:, ::-1]; W, _ = P.nearest(SV); part(P, 'sole' + s, 'oilskin', SV, T, SV[:, [0, 2]] / .5, sole_color, W=W, lods=(0, 1))
    P.hide |= (P.leg > top + .03) & (P.w('shin', 'foot', 'toe') > .5) | (P.w('foot', 'toe') > .5)
