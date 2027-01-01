// What every small event needs: where things are, what he can see of them, and ways to wait. Shared by events-house/out/body.js and dread.js.
// makeKit(ctx, D) -> { snd, cap, anchor, obj, show, inside, speed, flat, wait, left, every, nearWindow, aim, lit, lift, part, spawn, ... }   D = the director (seen, cool)
import { TOP, ROOMS } from '../core/map.js';
export const Y = Object.fromEntries(ROOMS.map(r => [r.id, r.y]));
export const INDOORS = ['kitchen', 'workshop', 'radio', 'bunk', 'watch', 'service'];
export function makeKit(ctx, D) {
  const S = ctx.state, P = S.player, V = ctx.THREE.Vector3, w = new V(), q = new V(), flatOut = { p: new V(), out: new V(), n: new V(), room: '', k: '' };
  const K = {
    S, P, V, Y, bus: ctx.bus, draw: !!ctx.renderer,
    snd: (n, pos, o) => ctx.sys.audio?.play?.(n, pos ? { pos: pos.clone ? pos.clone() : new V(pos.x, pos.y, pos.z), ...o } : o), cap: (text) => { D.say(text); },
    get T() { return ctx.sys.tower; }, obj: (n) => ctx.sys.tower?.object?.(n) || null, show(n, on) { const o = K.obj(n); if (o) o.visible = on; return !!o; },
    at: (n, x, y, z) => ctx.sys.tower?.anchor?.(n, new V()) || new V(x, y, z), vec: (x, y, z) => new V(x, y, z),
    inside: (r = P.room) => INDOORS.includes(r), house: () => INDOORS.includes(P.room) || P.room === 'lamp', speed: () => ctx.sys.player?.gait?.speed ?? 0, storey: () => Math.max(0, Math.min(6, Math.floor((P.y - TOP + .3) / 3.6))),
    far: (p) => Math.hypot(p.x - P.x, p.z - P.z), dist: (p) => Math.hypot(p.x - P.x, p.y - P.y - 1.2, p.z - P.z),
    eye: (o) => o.set(P.x, P.y + (P.eye || 1.62), P.z), dir: (o) => o.set(Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch)),
    aim(p) { K.eye(w); q.set(p.x - w.x, p.y - w.y, p.z - w.z); const l = q.length() || 1; K.dir(w); return q.dot(w) / l; },   // 1 = he looks straight at it
    // ---- waiting, inside a scene
    *wait(test, max = 1e9, step = .1) { for (let t = 0; t < max; t += step) { if (test()) return true; yield step; } return false; },
    *left(at, { r = 7, hold = .7, max = 900 } = {}) { // he has had a good look, and is now somewhere he cannot see it from
      let n = 0; const ok = yield* K.wait(() => { n = D.seen(at, r) ? n + .1 : n; return n > hold; }, max); if (ok) D.noticed?.(); yield* K.wait(() => !D.seen(at, 60) && (Math.abs(at.y - P.y) > 3 || K.far(at) > 9), max); return ok; },
    // ---- the window of this room nearest to where he looks: p on the glass, out half a metre outside, n pointing out
    nearWindow(out = flatOut) {
      if (!K.inside()) return null; let bd = 1e9; const e = K.eye(new V()); for (const k of ['a', 'b']) { const p = ctx.sys.tower?.anchor?.(`window_${P.room}_${k}`, new V()); if (!p) continue; const d = p.distanceTo(e) * (1.6 - K.aim(p)); if (d < bd) { bd = d; out.p.copy(p); out.k = k; out.room = P.room; (ctx.sys.tower.anchor(`window_${P.room}_${k}_out`, out.out) || out.out.copy(p)); } } if (bd > 1e8) return null;
      out.n.subVectors(out.out, out.p).setY(0).normalize(); out.out.copy(out.p).addScaledVector(out.n, 1.25); return out;
    },
    lit(p, half = .1) { const b = S.lamp.beam; let d = Math.atan2(p.x, -p.z) - b.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); return S.lamp.on && S.lamp.level > .05 && Math.abs(d) < half; },   // the beam is over it now
    spawn: (n, o) => ctx.sys.humans?.spawn?.(n, o) || null, light: (o) => K.draw ? ctx.sys.lights?.practical?.(o) || null : null,
    // Somebody far out in the beam: real lamps are not drawn past 70 m, so his own colours are lifted instead. lift(human) -> set(0..1), set.end()
    lift(h, gain = 9) { const L = []; h?.root?.traverse(o => { if (!o.isMesh || Array.isArray(o.material) || !o.material?.color) return; const a = o.material, m = a.clone(); m.onBeforeCompile = a.onBeforeCompile; m.customProgramCacheKey = a.customProgramCacheKey; o.material = m; L.push({ o, a, m, c: a.color.clone() }); }); const set = (k) => { for (let i = 0; i < L.length; i++) L[i].m.color.copy(L[i].c).multiplyScalar(1 + gain * k); }; set.end = () => { for (const q of L) { q.o.material = q.a; q.m.dispose(); } L.length = 0; }; return set; },   // every level of detail: far off he changes to his far one
    // The fog on a window draws back round whoever stands behind it: k 0..1 how far, in the middle of the pane
    part(room, side, k) { const p = ctx.sys.particles?.out?.glass?.of?.(room, side); if (!p) return; const M = p.mask, w = 24, h = 40; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const d = Math.hypot(((i + .5) / w - .5) / .62, ((j + .5) / h - .52) / .66), q = Math.min(1, Math.max(0, (k * 1.15 - d) / .15)); if (q > M[j * w + i]) M[j * w + i] = q; } p.dirty = true; },
  };
  return K;
}
