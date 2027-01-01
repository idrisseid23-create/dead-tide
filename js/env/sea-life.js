// What the water does when something goes into it, and what comes up out of it.
//   Splashes: every loose thing that physics moves is watched. When it meets the water it makes rings and a splash that fit its size and its
//             speed, and it drips when it comes out again. A mug plips, a fuel can throws water to your knees, a man is a man.
//   Bubbles:  strings of them rise from the drowned while they are still in the water, and from the wreck. They climb at 0.2 to 0.3 m a second
//             (small ones slower), wobble, swell a little and burst in a ring.
// createSeaLife(ctx) -> { last {x,z,size,speed,what}, splashes, bubbles [{on,x,y,z,r,v}], rise(x,z,depth,n), burst count `popped`, rate(size, speed) }
import * as THREE from 'three'; import { PLACES } from '../core/map.js'; import { makeRng } from '../core/rng.js';
const N = 40, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export function createSeaLife(ctx) {
  const rng = makeRng(977), P = ctx.state.player, v = new THREE.Vector3(), up = { x: 0, y: 1, z: 0 }, drip = { count: 5, size: .012, speed: .4, dir: { x: 0, y: -1, z: 0 }, spread: .5 }, one = { count: 1, size: .02, speed: 0, life: 3 }, dome = { count: 3, size: .05, speed: .05, dir: up, spread: 1, life: .45 }, bubbles = Array.from({ length: N }, () => ({ on: false, x: 0, y: 0, z: 0, r: .006, v: .25, a: 0, top: 0, near: false })); let at = 0, next = 2, wreckT = 3, popT = 0;
  const ocean = () => ctx.sys.ocean, level = (x, z) => x * x + z * z < 16 ? -99 : ocean()?.height?.(x, z) ?? -99;
  const api = {
    last: { x: 0, z: 0, size: 0, speed: 0, what: '' }, splashes: 0, popped: 0, bubbles,
    rate: (half, speed) => clamp(.06 + half * 2.1 * (.35 + .22 * speed), .05, 2.2),      // half: half the thickness of the thing, m. 1 = a man falling in
    enter(x, z, half, speed, what) {
      const s = api.rate(half, speed), L = api.last; L.x = x; L.z = z; L.size = s; L.speed = speed; L.what = what; api.splashes++; ocean()?.splash?.(x, z, s); v.set(x, level(x, z), z);
      ctx.sys.audio?.play?.(s > .75 ? 'splash_big' : 'splash_small', { pos: v, gain: clamp(.2 + s * .7, .2, 1), rate: clamp(1.45 - s * .6, .7, 1.4) }); if (s > .25) api.rise(x, z, .5 + half * 2, Math.round(2 + s * 5), half);
    },
    rise(x, z, depth = 1, n = 4, wide = .2) { // n bubbles start `depth` metres down
      for (let i = 0; i < n; i++) { const b = bubbles[at]; at = (at + 1) % N; const q = rng(); b.on = true; b.x = x + (rng() - .5) * wide * 2; b.z = z + (rng() - .5) * wide * 2; b.top = level(b.x, b.z); b.y = b.top - depth * (.6 + .7 * rng()); b.r = .004 + .011 * q * q; b.v = .2 + .1 * q; b.a = rng() * 6.28; if (ctx.renderer) { v.set(b.x, b.y, b.z); one.size = b.r * 2; one.life = (b.top - b.y) / .25; ctx.sys.particles?.burst?.('bubbles', v, one); } }
    },
    reset() { for (const b of bubbles) b.on = false; next = 2; wreckT = 3; },
    fixed(dt) {
      const ph = ctx.sys.physics, B = ph?.bodies, D = ph?.dolls; popT -= dt;
      if (B) for (let i = 0; i < B.length; i++) { const h = B[i]; if (!h.active || h.asleep || h.kin || h.pos.y > 7) continue; const fast = h.fell || 0; h.fell = Math.hypot(h.vel.x * .4, h.vel.y, h.vel.z * .4); const s = level(h.pos.x, h.pos.z), t = Math.min(h.half[0], h.half[1], h.half[2]), under = h.pos.y - t * .6 < s; if (h.sea === undefined) { h.sea = under; continue; } if (under && !h.sea) { h.sea = true; const sp = Math.max(fast, h.fell); if (sp > .35) api.enter(h.pos.x, h.pos.z, Math.cbrt(h.half[0] * h.half[1] * h.half[2]), sp, h.obj?.name || 'thing'); } else if (!under && h.sea && h.pos.y - t > s + .06) { h.sea = false; if (ctx.renderer) ctx.sys.particles?.burst?.('drip', h.pos, drip); } }
      if (D) for (let i = 0; i < D.length; i++) { const R = D[i]; if (!R.active || R.asleep) continue; const under = R.inWater > .12; if (R.sea === undefined) { R.sea = under; continue; } if (under && !R.sea) { R.sea = true; api.enter(R.pos.x, R.pos.z, .27, Math.max(1, R.vel?.length?.() ?? 1.5), 'man'); } else if (R.inWater < .02) R.sea = false; }
      for (let i = 0; i < N; i++) { const b = bubbles[i]; if (!b.on) continue; b.y += b.v * dt; b.a += dt * 7; b.x += Math.sin(b.a) * .02 * dt * 6; b.z += Math.cos(b.a * .87) * .018 * dt * 6; b.r *= 1 + .05 * dt; if (b.y < b.top) continue; b.on = false; api.popped++; const d = Math.hypot(b.x - P.x, b.z - P.z); if (d > 30) continue; ocean()?.ring?.(b.x, b.z, .05 + b.r * 9); if (popT <= 0 && d < 9) { popT = .09 + rng() * .2; v.set(b.x, b.top, b.z); ctx.sys.audio?.play?.('bubble_pop', { pos: v, gain: .12 + b.r * 9, rate: 1.5 - b.r * 30 }); if (ctx.renderer) ctx.sys.particles?.burst?.('bubbles', v, dome); } }
      if ((next -= dt) <= 0) { next = .35 + rng() * 1.1; const L = ctx.state.bodies; for (let i = 0; i < L.length; i++) { const b = L[i]; if (b.phase !== 'washing' || Math.hypot(b.x - P.x, b.z - P.z) > 40) continue; const deep = level(b.x, b.z) - (ctx.sys.ground?.height?.(b.x, b.z) ?? -2); if (deep > .25) api.rise(b.x + Math.sin(b.yaw) * .6, b.z - Math.cos(b.yaw) * .6, Math.min(1.2, deep), rng.int(2, 5), .16); } }
      if ((wreckT -= dt) <= 0) { wreckT = .6 + rng() * 2.4; const W = PLACES.wreck, d = Math.hypot(W[0] - P.x, W[1] - P.z); if (d < 48 && ctx.state.run.night < 5) { const a = rng() * 6.28, r = 7 + 9 * rng(), x = W[0] + Math.sin(a) * r, z = W[1] - Math.cos(a) * r; if (!ctx.sys.wreck?.inside?.(v.set(x, 1, z))) api.rise(x, z, 2.2, rng.int(3, 8), .45); } }
    },
  };
  return api;
}
