// Arms and what they hold stay out of walls, whatever side the wall is on. body.js first draws the arms in when something is AHEAD of him (crowd);
// this is the exact part: it knows where elbow, knuckles and the ends of the held thing want to be, feels for something solid between the middle of his
// own body (which the walls keep out) and each of them, and shifts wrist and elbow just far enough. createGuard(ctx, rig) -> the calls below.
//   begin(k, dt)                    once a frame, k(rate) -> how much of the way to go this frame. Feels for FOUR points a frame, in turn, so the cost is fixed
//   ends(Vector3 offsets, n)        world offsets from the wrist to the ends of the thing in the hand that arm() bends next (up to 8)
//   arm(s, p, q, pole, held)        p wrist wanted (changed in place), q hand turn, pole elbow wish (changed in place). held 1: the wrist is on a thing that stays where it is, so only the elbow may give way. 2: no walls at all
//   need                            metres the worse arm had to give way: body.js draws the arms in by it, so a long club is raised and not only pushed
// Each point is felt for where it wants to be and, once it has been moved, also where it is, or one wall would push it into the next. A wall is kept as a plane (point and normal in the world), so turning round quickly needs no new feeling, and how fast he nears it (walking, turning) is counted LEAD seconds ahead. Nothing here allocates after the start.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), N = 10, RAYS = 4, FAR = .28, BAND = .15, LEAD = .05, R_ELBOW = .088, R_ARM = .08, R_CUFF = .068, R_HAND = .058, R_END = .038, UP = [.088, .058, .038, .038, .038, .038, .038, .038, .038, .038], FAST = 4;   // sleeve, hand, torch: half their thickness and a centimetre
export function createGuard(ctx, rig) {
  const P = ctx.state.player, o = V(), d = V(), e = V(), w = V(), e0 = V(), w0 = V(), t = V(), ax = V(), hit = { hit: false, dist: 0, point: V(), normal: V() }, side = (s) => ({ s, n: 2, fresh: false, used: false, off: Array.from({ length: N }, V), at: Array.from({ length: N }, V), now: Array.from({ length: N }, V), odd: 0, wall: Array.from({ length: N * 2 }, () => ({ on: false, y: 0, p: V(), n: V() })), dw: V(), de: V() }), A = { L: side('L'), R: side('R') }, both = [A.L, A.R]; let turn = 0, K = null, ended = 0, step = 0, pushed = false, vx = 0, vz = 0, om = 0, yaw0 = 0;
  function feel(a, i, real) { // from the middle of his chest out to the point and a little further. Low points are felt for from above, so a table top between is found too
    const q = (real ? a.now : a.at)[i], m = a.wall[real ? N + i : i], lo = P.y + (P.crouch ? .72 : 1.12), hi = P.y + (P.crouch ? .86 : 1.5); o.set(P.x, Math.min(hi, Math.max(lo, q.y)), P.z); d.subVectors(q, o); const l = d.length(); if (l < .03) { m.on = false; return; } d.multiplyScalar(1 / l);
    m.on = !!ctx.sys.physics?.ray?.(o, d, l + UP[i] + FAR, hit); if (!m.on) return; m.p.copy(hit.point); m.n.copy(hit.normal); if (m.n.dot(d) > 0) m.n.negate(); m.y = q.y;
  }
  const out = (p, r, a, move, own) => { for (let g = 0; g < a.n * 2; g++) { const j = g >> 1, m = a.wall[g & 1 ? N + j : j]; if (!m.on || j !== own && Math.abs(m.y - p.y) > BAND) continue; const k = r + Math.max(0, LEAD * -((vx - om * (p.z - P.z)) * m.n.x + (vz + om * (p.x - P.x)) * m.n.z)) - ((p.x - m.p.x) * m.n.x + (p.y - m.p.y) * m.n.y + (p.z - m.p.z) * m.n.z); if (k > 0) { if (k > .0004) pushed = true; move.addScaledVector(m.n, k); if (move !== p) p.addScaledVector(m.n, k); } } };
  function elbow(s, W, pole, res) { // where the two bones put the elbow for this wrist: the same sum as rig.limb
    const S = rig.shoulder[s], la = rig.la, lb = rig.lb; ax.subVectors(W, S); const want = ax.length() || 1, l = Math.min((la + lb) * .995, Math.max(Math.abs(la - lb) + .06, want)); ax.multiplyScalar(1 / want); t.copy(pole).addScaledVector(ax, -pole.dot(ax)); if (t.lengthSq() < 1e-6) t.set(0, 0, 1).addScaledVector(ax, -ax.z); t.normalize();
    const c = Math.min(1, Math.max(-1, (la * la + l * l - lb * lb) / (2 * la * l))); return res.copy(S).addScaledVector(ax, la * c).addScaledVector(t, la * Math.sqrt(1 - c * c));
  }
  const ease = (v, to) => { d.subVectors(to, v).multiplyScalar(K(to.lengthSq() > v.lengthSq() ? 42 : 9)); const l = d.length(), m = FAST * step; if (l > m) d.multiplyScalar(m / l); v.add(d); };   // quickly away from a wall, slowly back, and never a jump
  const G = {
    need: 0, A,
    begin(k, dt) { K = k; step = dt; vx = P.vx || 0; vz = P.vz || 0; const dy = Math.atan2(Math.sin(P.yaw - yaw0), Math.cos(P.yaw - yaw0)); yaw0 = P.yaw; if (dt > 0) om += (Math.min(7, Math.max(-7, dy / dt)) - om) * k(25); let n = 0; const m = A.L.n + A.R.n; G.need = Math.max(A.L.used ? A.L.dw.length() : 0, A.R.used ? A.R.dw.length() : 0); for (let c = 0; c < m && n < RAYS; c++) { turn = (turn + 1) % m; const a = turn < A.L.n ? A.L : A.R; if (!a.used) continue; const i = turn < A.L.n ? turn : turn - A.L.n, far = a.dw.lengthSq() + a.de.lengthSq() > 4e-4; if (i === 0) a.odd ^= 1; if (!far) a.wall[N + i].on = false; feel(a, i, far && (i & 1) === a.odd); n++; } for (const a of both) a.used = false; ended = 0; },
    ends(list, n) { ended = Math.min(n, N - 2); G.list = list; }, list: null,
    arm(s, p, q, pole, held) {
      const a = A[s], S = rig.shoulder[s], la = rig.la, lb = rig.lb, was = a.n; a.off[1].set(0, -.075, 0).applyQuaternion(q); a.n = 2; if (ended) for (let i = 0; i < ended; i++) a.off[a.n++].copy(G.list[i]); else if (!held) a.off[a.n++].set(0, -.165, 0).applyQuaternion(q); ended = 0;
      w0.copy(p); elbow(s, p, pole, e0); a.at[0].copy(e0); for (let i = 1; i < a.n; i++) a.at[i].copy(p).add(a.off[i]); if (a.n !== was || !a.fresh) for (let i = 0; i < a.n; i++) { if (!a.fresh || i >= was) { a.wall[N + i].on = false; feel(a, i, false); } } a.used = true;
      let any = false; for (let i = 0; i < a.n; i++) any ||= a.wall[i].on || a.wall[N + i].on; w.copy(w0); e.copy(e0);
      if (any && held !== 2) for (let it = 0; it < 6; it++) {
        pushed = false;         out(e, R_ELBOW, a, e, 0); t.addVectors(e, w).multiplyScalar(.5); d.set(0, 0, 0); out(t, R_ARM, a, d, -1); e.add(d); if (!held) { w.add(d); t.copy(w); out(t, R_CUFF, a, w, -1); t.copy(w).add(a.off[1]); out(t, R_HAND, a, w, 1); for (let i = 2; i < a.n; i++) { o.copy(w).add(a.off[i]); out(o, R_END, a, w, i); } }
        if (!pushed) break; if (!held) { d.subVectors(w, S); const l = d.length(), m = (la + lb) * .99; if (l > m) w.copy(S).addScaledVector(d, m / l); }
        d.subVectors(e, S); e.copy(S).addScaledVector(d, la / (d.length() || 1)); d.subVectors(w, e); const l = d.length() || 1, c = (l - lb) / l; if (held) e.addScaledVector(d, c); else { e.addScaledVector(d, c * .5); w.addScaledVector(d, -c * .5); } d.subVectors(e, S); e.copy(S).addScaledVector(d, la / (d.length() || 1));
      }
      w.sub(w0); e.sub(e0); if (!a.fresh) { a.dw.copy(w); a.de.copy(e); } else { ease(a.dw, w); ease(a.de, e); } a.fresh = true;
      p.add(a.dw); if (a.de.lengthSq() > 1e-7) pole.copy(e0).add(a.de).sub(S); a.now[0].copy(e0).add(a.de); for (let i = 1; i < a.n; i++) a.now[i].copy(p).add(a.off[i]);
    },
    cut() { for (const a of both) { a.fresh = false; a.used = false; a.dw.set(0, 0, 0); a.de.set(0, 0, 0); for (const m of a.wall) m.on = false; } G.need = 0; },
  };
  return G;
}
