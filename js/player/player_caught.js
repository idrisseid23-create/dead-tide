// Being caught: thirty seconds on your back, pulled to the sea by the collar, looking over your own boots at the lamp through black water.
// Pressing E or swinging struggles. Near rock you can catch hold. Sometimes you tear free. Once a night you wake on the sand with a wet rope
// round your wrist; the second time it is over ('player:dead'). Events: 'player:caught'{why} 'player:struggle'{k} 'player:under' 'player:free' 'player:rescued' 'player:dead'.
// The light's lost fifth is the lamp's own business: it listens for 'player:rescued'.
import * as THREE from 'three';
import { coast, groundHeight, beachAt } from '../world/ground.js';
import { createUnder } from './player_under.js';
const UP = new THREE.Vector3(0, 1, 0), T = 30, UNDER = 18, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function createCaught({ ctx, api, P, pos, view, nerves, wake }) {
  const info = { t: 0, struggle: 0, under: 0, why: '', grip: 0, used: false, dir: new THREE.Vector3(), on: false }, hold = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), k: 0 }, lamp = new THREE.Vector3(0, ctx.map.LAMP_Y, 0), m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), up = new THREE.Vector3(), e = new THREE.Euler(), bus = ctx.bus, rope = { x: 0, z: 0, n: 0 }, path = new Float32Array(64 * 2);
  let n = 0, k = 0, wet = 1, speed = 1, lx = 0, ly = 0, free = 0, last = 0, head = 0, cut = 0, chance = .3, prints = 0;
  const msg = { k: 0 }, under = createUnder({ ctx, P, info });
  function plan() { // steepest way down to deep water from here, as a line of points a metre apart
    let x = pos.x, z = pos.z; n = 0; wet = 0; let a = Math.atan2(z, x), best = 1e9; for (let i = 0; i < 32; i++) { const b = i * Math.PI / 16; let c = 0; for (let r = 2; r < 60; r += 2) { const X = x + Math.cos(b) * r, Z = z + Math.sin(b) * r; c = r + Math.max(0, groundHeight(X, Z) - groundHeight(x, z)) * 6 - beachAt(X, Z) * 6; if (coast(X, Z) < -3) break; } if (c < best) { best = c; a = b; } }
    while (n < 63) { path[n * 2] = x; path[n * 2 + 1] = z; n++; if (!wet && coast(x, z) < -1.5) wet = n; if (n > 8 && groundHeight(x, z) < -3 || coast(x, z) < -40) break; /* already out at sea: still a few metres of path, never a single point */ x += Math.cos(a) * 1.2; z += Math.sin(a) * 1.2; if (x * x + z * z < 24) { x = Math.cos(Math.atan2(z, x)) * 5.2; z = Math.sin(Math.atan2(z, x)) * 5.2; } } if (!wet) wet = n; speed = wet * 1.2 / (UNDER - 3); k = 0; head = a;   // in the water by fifteen seconds, and under it for the last twelve
  }
  const C = {
    info,
    start(why = 'held') {
      if (P.caught > 0 || ctx.state.mode === 'title') return true; info.on = true; info.why = why; info.t = 0; info.struggle = 0; info.under = 0; info.grip = 0; P.caught = .001; P.crouch = false; P.boat = false; view.hold = hold; hold.k = 0; lx = ly = 0; free = 0; cut = 0; P.flash = false; chance = ctx.rng(); if (P.carry) { const was = P.carry; P.carry = null; bus.emit('player:fumble', { n: 0, was }); }
      if (P.room !== 'outside' && P.room !== 'boathouse' || Math.hypot(pos.x, pos.z) < 4.4) { cut = 1; ctx.sys.render?.fade?.(1, 1.1); } else plan(); nerves.shake = 1; ctx.sys.audio?.play?.('drag_start', {}); bus.emit('player:caught', { why }); return true;
    },
    look(x, y) { lx = clamp(lx + x * .5, -.9, .9); ly = clamp(ly + y * .5, -.5, .5); },
    fixed(dt) {
      const I = ctx.state.input, t = info.t += dt; P.caught = Math.min(1, t / T); if (cut === 1 && t > 1.3) { cut = 2; pos.set(0, groundHeight(0, 7.4), 7.4); plan(); ctx.sys.render?.fade?.(0, 1.4); } if (cut === 1) return;
      // pulled along: a tug, a rest, a tug. Rock gives you something to hold
      const tug = .55 + .9 * Math.pow(Math.max(0, Math.sin(t * 2.3)), 2), rock = coast(pos.x, pos.z) > -1.5 && beachAt(pos.x, pos.z) < .4 ? 1 : 0; if (I.usePressed || I.firePressed) { info.struggle = Math.min(1, info.struggle + .075); nerves.shake = Math.min(1, nerves.shake + .15); msg.k = info.struggle; bus.emit('player:struggle', msg); if (rock && I.usePressed) info.grip = 1; }
      info.struggle = Math.max(0, info.struggle - dt * .22); info.grip = Math.max(0, info.grip - dt * .9); const v = (k < wet ? speed : Math.max(.9, (n - wet) * 1.2 / (T - UNDER))) * tug * (1 - .85 * info.grip) * (1 - .3 * info.struggle); k = Math.max(0, Math.min(n - 1.001, k + v * dt / 1.2)); const i = Math.floor(k), f = k - i, x = path[i * 2] + (path[i * 2 + 2] - path[i * 2]) * f, z = path[i * 2 + 1] + (path[i * 2 + 3] - path[i * 2 + 1]) * f;
      const g = ctx.sys.physics?.terrain?.(x, z) ?? groundHeight(x, z), w = ctx.sys.physics?.waterAt?.(x, z, 0) ?? 0, sink = sm(UNDER - 2, UNDER + 5, t) * 1.2 + sm(UNDER, T, t) * 1.8; pos.set(x, Math.max(g, w - .35 - sink), z); info.dir.set(Math.cos(head), 0, Math.sin(head)); info.under = clamp((w - pos.y - .22) / .5, 0, 1); if (info.under > .6 && !prints) { prints = 1; bus.emit('player:under', {}); ctx.sys.audio?.play?.('water_under', {}); }
      if (Math.hypot(x - last, 0) > .3) { ctx.sys.sand?.groove?.(rope.x, rope.z, x, z, .46, .06); last = x; } rope.x = x; rope.z = z; if (info.under > .2 && ctx.time.now * 60 % 20 < 1) ctx.sys.particles?.burst?.('bubbles', pos, { n: 4 });
      if (info.struggle >= .97 && t > 3 && info.under < .5) { free += dt; if (free > .5 + (info.used ? 1.4 : .7) * chance) { end(false); pos.y = Math.max(pos.y, g); P.hp = Math.max(P.hp, 40); P.cold = Math.min(100, P.cold + 15); nerves.shake = .6; bus.emit('player:free', {}); return; } } else free = Math.max(0, free - dt * .5);
      if (t > T - 2.2 && cut !== 3) { cut = 3; ctx.sys.render?.fade?.(1, 2); } if (t >= T) finish();
    },
    under,
    frame(dt) { under.update(dt); // on your back: the eye low, the lamp up there getting smaller and wavering
      if (P.caught <= 0) { hold.k = Math.max(0, hold.k - dt * 1.3); if (hold.k <= 0 && view.hold === hold) view.hold = null; return; } hold.k = Math.min(1, hold.k + dt * 1.6); const t = info.t, u = info.under; hold.pos.set(pos.x, pos.y + .42 + Math.sin(t * 2.3) * .035 - .1 * u, pos.z); up.set(0, hold.pos.y + (lamp.y - hold.pos.y) * (.58 + .42 * u), 0); // over his own boots, back at the lamp; under water only the lamp
      m.lookAt(hold.pos, up, UP); q.setFromRotationMatrix(m); e.set(ly + Math.sin(t * 5.1) * .03 * (1 - u) + Math.sin(t * 1.3) * .05 * u, -lx + Math.sin(t * 3.7) * .04, Math.sin(t * 2.3) * .09 * (1 - u) + Math.sin(t * .8) * .14 * u, 'YXZ'); hold.quat.copy(q).multiply(q2.setFromEuler(e));
    },
    reset() { info.on = false; info.used = false; info.t = 0; info.under = 0; P.caught = 0; P.rescued = false; view.hold = null; hold.k = 0; prints = 0; },
  };
  function end() { P.caught = 0; info.on = false; info.under = 0; prints = 0; view.effort = 1; }
  function finish() {
    end(); if (info.used || P.rescued) { P.hp = 0; bus.emit('player:dead', { why: info.why }); return; }
    info.used = true; P.rescued = true; P.hp = 45; P.wet = 1; P.cold = Math.max(P.cold, 62); P.stamina = .2; view.hold = null; hold.k = 0; const B = ctx.map.PLACES.beach; let x = B[0] - 1; for (let i = 0; i < 40 && groundHeight(x, B[1] + 2) < .95; i++) x -= .25; wake(x, ctx.sys.physics?.terrain?.(x, B[1] + 2) ?? groundHeight(x, B[1] + 2), B[1] + 2, -1.35);
    P.frozen = true; ctx.sys.sand?.press?.(x, B[1] + 2, 1.2, 'body', .05); ctx.sys.render?.fade?.(0, 5); bus.emit('player:rescued', {}); ctx.after(3.5, () => { P.frozen = false; });
  }
  return C;
}
