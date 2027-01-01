// The drowned that move. This file is the register and the rules they share; each kind is a small state machine in enemies-<kind>.js.
// API: spawn(type, opts) -> e    push(n, {bloated})    hit(ray{origin,dir}, damage, {reach, arc, weapon}) -> e or null    clear(quiet)    distract(x, z, seconds)
//      e { id, type, x, y, z, yaw, state, t, hp, max, beam, gone, human }
//      active(going) how many are up and after something: never more than MAX_CLIMB (5). room(more) makes room for somebody, false when it cannot: spawn('climber') then gives null
//      knock(e, metres) a shove away from you, taken over a third of a second    pin(e, seconds) nailed where he is    fx = enemies-fx.js (lamps, drops, bubbles)
// Events: enemy:spawn/down/gone/glass{e}  enemy:warn{x,y,z,e}  enemy:letgo{e}  enemy:wind{e} he is about to take hold (always with a sound)  enemy:bite{e, n}
// What is drawn never jumps: a place that changes at once in the rules is caught up with over a quarter of a second (see show()).
import climber from './enemies-climber.js'; import { grabber, hermit, bloated, tangle, passenger } from './enemies-more.js'; import { diver, crowe } from './enemies-deep.js'; import castaway, { juneQuiet } from './enemies-castaway.js'; import { makeFx } from './enemies-fx.js'; import { makeTorch } from './enemies-torch.js';
import { TOP, STAIR0, FLOOR_H } from '../core/map.js'; import { groundHeight } from '../world/ground.js';
export const TYPES = { climber, grabber, hermit, bloated, tangle, passenger, castaway, diver, crowe };
const MAX_CLIMB = 5, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export default function create(ctx) {
  const S = ctx.state, bus = ctx.bus, P = S.player, V = ctx.THREE.Vector3, v = new V(), wind = { e: null }, bite = { e: null, n: 0 }; let fx = null, nextId = 1, free = 0, queue = [], lure = { x: 0, z: 0, t: 0 }, quiet = 0, holding = 0;
  const api = {
    TYPES, v, lure, MAX_CLIMB, active, room, get rush() { let n = 0; for (const e of S.enemies) if (!e.gone && e.state !== 'down' && e.type !== 'hermit' && e.type !== 'castaway' && e.state !== 'hide') n++; return n + queue.length; }, get quietFor() { return quiet; }, get holding() { return holding; }, get fx() { return fx; }, get juneQuiet() { return juneQuiet(S); },
    spawn(type, o = {}) {
      const T = TYPES[type]; if (!T || type === 'climber' && S.mode === 'night' && !o.late && !room(1)) return null; const e = { id: nextId++, type, x: o.x ?? 0, y: o.y ?? 0, z: o.z ?? 0, yaw: o.yaw ?? 0, state: '', t: 0, hp: T.hp, max: T.hp, beam: 0, gone: false, human: null, o, next: 0, seen: 0, vx: 0, vy: 0, vz: 0, hitN: 0, sound: 0, lit: 0, pin: 0, kt: 0, kx: 0, kz: 0, d: null };
      S.enemies.push(e); T.start(e, api, ctx); const m = o.model ?? T.model; if (ctx.renderer && m) { const k = o.skin ?? T.skin, h = ctx.sys.humans?.spawn?.(m, { pos: v.set(e.x, e.y, e.z), yaw: e.yaw, ...(k ? { skin: k } : {}) }); e.human = h || null; } T.pose?.(e, api, ctx); if (type !== 'climber') room(); bus.emit('enemy:spawn', { e }); return e;
    },
    push(n = 2, o = {}) { const a = ctx.rng() * 6.28; for (let i = 0; i < n; i++) queue.push({ t: i * (2.5 + ctx.rng() * 3), type: o.bloated && i === n - 1 ? 'bloated' : 'climber', o: { angle: a + (i - (n - 1) / 2) * .55, planned: true } }); },
    go(e, state) { e.state = state; e.t = 0; TYPES[e.type].pose?.(e, api, ctx, state); },
    clear(silent) { for (const e of S.enemies) { e.human?.dispose?.(); e.gone = true; if (!silent) bus.emit('enemy:gone', { e }); } S.enemies.length = 0; queue.length = 0; },
    distract(x, z, s = 15) { lure.x = x; lure.z = z; lure.t = s; },
    remove(e) { if (e.gone) return; e.gone = true; e.human?.dispose?.(); e.human = null; bus.emit('enemy:gone', { e }); },
    sound(e, n, o) { ctx.sys.audio?.play?.(n, { pos: v.set(e.x, e.y + 1, e.z), ...o }); },
    knock(e, m) { const P2 = P, d = Math.hypot(e.x - P2.x, e.z - P2.z) || 1; e.kt = .34; e.kx = (e.x - P2.x) / d * m / .34; e.kz = (e.z - P2.z) / d * m / .34; },
    pin(e, s) { e.pin = s; e.human?.play?.('cling', { loop: true, fade: .2 }); api.sound(e, 'step_metal', { gain: .8 }); bus.emit('enemy:pin', { e, s }); },
    wind(e, n, o) { wind.e = e; bus.emit('enemy:wind', wind); if (n) api.sound(e, n, o); },   // the sound that comes before every blow
    // how far off they notice you: the coat is what they look for
    notice: () => (P.coat ? 18 : 10) * (P.sheltered ? .1 : P.crouch ? .7 : 1),
    seePlayer(e, r) { const dx = P.x - e.x, dy = P.y - e.y, dz = P.z - e.z; return dx * dx + dz * dz < r * r && Math.abs(dy) < 3.2; },
    // light from the lens on this spot, 0..1. Seconds at full power add up; they fade slowly when the beam leaves.
    burn(e, dt, need, h = .9) { const k = ctx.sys.lamp?.beamHits?.(v.set(e.x, e.y + h, e.z), .7) ?? 0; e.lit = k; if (k > .04) e.beam += dt * k; else e.beam = Math.max(0, e.beam - dt * .25); return e.beam >= need; },
    walk(e, tx, tz, sp, dt) { // over open ground, round the tower and never up a cliff
      let dx = tx - e.x, dz = tz - e.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d; const R = 5.1, r = Math.hypot(e.x, e.z); if (r < R + 1.4 && Math.hypot(tx, tz) > .1 && (dx * e.x + dz * e.z) < 0 && !e.inside) { const s = Math.sign(e.x * dz - e.z * dx) || 1, ox = -e.z / r * s, oz = e.x / r * s; dx = dx * .25 + ox; dz = dz * .25 + oz; const q = Math.hypot(dx, dz); dx /= q; dz /= q; }
      const y0 = groundHeight(e.x, e.z), y1 = groundHeight(e.x + dx * .5, e.z + dz * .5), k = y1 - y0 > .7 ? .35 : y1 - y0 > .35 ? .6 : 1; e.x += dx * sp * k * dt; e.z += dz * sp * k * dt; if (!e.inside) e.y += (Math.max(groundHeight(e.x, e.z), -1.1) - e.y) * Math.min(1, dt * 10);
      let a = Math.atan2(dx, -dz) - e.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); e.yaw += a * Math.min(1, dt * 7); return d;
    },
    // the inside stair: a helix, half a turn a floor. Moves e along it to height ty; true when there
    stairs(e, ty, sp, dt, tr = 2.35) {
      const up = Math.sign(ty - e.y), r = Math.hypot(e.x, e.z) || .01, at = Math.atan2(e.x, -e.z), want = STAIR0 + (e.y - TOP) / FLOOR_H * Math.PI, d = wrap(want - at); let ok = true;
      if (Math.abs(r - tr) > .02) { const nr = r + Math.sign(tr - r) * Math.min(Math.abs(tr - r), sp * dt); e.x = Math.sin(at) * nr; e.z = -Math.cos(at) * nr; ok = false; } else if (Math.abs(d) > .012 && Math.abs(ty - e.y) > .02) { const na = at + Math.sign(d) * Math.min(Math.abs(d), sp / tr * dt); e.x = Math.sin(na) * tr; e.z = -Math.cos(na) * tr; e.yaw = na + Math.sign(d) * Math.PI / 2; ok = false; }
      if (!ok) return false; if (Math.abs(ty - e.y) < .03) { e.y = ty; return true; } const dy = Math.min(Math.abs(ty - e.y), sp * .44 * dt) * up; e.y += dy; const na = STAIR0 + (e.y - TOP) / FLOOR_H * Math.PI; e.x = Math.sin(na) * tr; e.z = -Math.cos(na) * tr; e.yaw = na + up * Math.PI / 2; return false;
    },
    to(e, x, z, sp, dt) { const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz); if (d < .04) return true; const k = Math.min(1, sp * dt / d); e.x += dx * k; e.z += dz * k; let a = Math.atan2(dx, -dz) - e.yaw; e.yaw += wrap(a) * Math.min(1, dt * 7); return d < .2; },
    grabPlayer(e, dmg, steady) { if (P.caught > 0 || P.hp <= 0 || !steady && ctx.time.now < (api.nextGrab || 0)) return; if (!steady) api.nextGrab = ctx.time.now + 1.25;   // steady: a hold that hurts all the time (the Grabber) waits for nobody
      bite.e = e; bite.n = dmg; bus.emit('enemy:bite', bite);   /* a crowd takes turns: nobody dies in three seconds */ ctx.sys.player?.damage?.(dmg, e); if (!ctx.sys.player?.damage) { P.hp = Math.max(0, P.hp - dmg); bus.emit('player:hurt', { n: dmg }); } ctx.sys.player?.shake?.(.35); },
    fall(e, hard) { e.fallV = 0; api.go(e, 'fall'); bus.emit('enemy:letgo', { e }); },
    hit(ray, dmg, { reach = 1.9, arc = .55, weapon = 'club' } = {}) { // nearest thing in front of a swing or a shot
      let best = null, bd = 1e9; for (const e of S.enemies) { if (e.gone || !TYPES[e.type].hit || e.state === 'door' && !e.inside && P.room === 'kitchen' && S.door.open < .3) continue; /* the front door is shut between you */ const dx = e.x - ray.origin.x, dy = e.y + 1 - ray.origin.y, dz = e.z - ray.origin.z, d = Math.hypot(dx, dy, dz); if (d > reach + .5) continue; const c = (dx * ray.dir.x + dy * ray.dir.y + dz * ray.dir.z) / (d || 1); if (c < 1 - arc * (reach > 4 ? .05 : 1)) continue; if (d < bd) { bd = d; best = e; } }
      if (best) { best.hitN++; api.sound(best, 'hit_wet', { gain: 1 }); TYPES[best.type].hit(best, dmg, api, ctx, weapon); } return best;
    },
    init() { fx = makeFx(ctx, api); makeTorch(ctx); },
    reset() { api.clear(true); fx?.reset(); nextId = 1; free = 8; queue = []; lure.t = 0; quiet = 0; holding = 0; },
    fixed(dt) {
      if (lure.t > 0) lure.t -= dt; const live = S.mode === 'night' || S.mode === 'opening' || S.mode === 'dawn';
      for (let i = queue.length - 1; i >= 0; i--) { const q = queue[i]; q.t -= dt; if (q.t <= 0 && (active() < MAX_CLIMB || q.type === 'bloated' && active(false) < MAX_CLIMB)) { queue.splice(i, 1); api.spawn(q.type, q.o); } }
      if (S.mode === 'night' && S.clock.running) { // on their own, when the light is weak
        const c = ctx.sys.lamp?.climb; if (c?.every > 0) { free -= dt; if (free <= 0) { free = c.every * (.85 + ctx.rng() * .3); if (active() < MAX_CLIMB) api.spawn('climber', { angle: ctx.rng() * 6.28 }); } } else free = Math.min(free + dt * .5, 8);
      }
      quiet = api.rush ? 0 : quiet + dt; holding = 0; fx.fixed(dt); if (!live) return;
      for (let i = S.enemies.length - 1; i >= 0; i--) { const e = S.enemies[i]; if (e.gone) { S.enemies.splice(i, 1); continue; } 
        if (e.kt > 0) shove(e, Math.min(dt, e.kt)); if (e.pin > 0) { e.pin -= dt; if (e.pin <= 0) { e.pin = 0; TYPES[e.type].pose?.(e, api, ctx, e.state); TYPES[e.type].unpin?.(e, api, ctx); } else { if (TYPES[e.type].burnt && api.burn(e, dt, TYPES[e.type].burnt)) { e.pin = 0; } else continue; } }
        e.t += dt; TYPES[e.type].step(e, dt, api, ctx); if (e.state === 'hold') holding++; }
      if (holding >= 3 && P.caught <= 0) { ctx.sys.player?.caught?.() ?? bus.emit('player:caught'); }
    },
    update(dt) { fx.update(dt); for (const e of S.enemies) { const h = e.human; if (!h?.root) continue; show(e, h, dt); TYPES[e.type].draw?.(e, dt, api, ctx); } },
    snapshot: () => ({ n: S.enemies.filter(e => !e.gone && e.type === 'climber').length }), restore() {},
  };
  // everyone who is up and after something. A living man at the door is not one of them, nor is one who lies still. going: count the ones on their way back to the sea too
  function active(going = true) { let n = 0; for (const e of S.enemies) if (!e.gone && e.state !== 'down' && e.state !== 'hide' && e.type !== 'castaway' && (going || e.state !== 'leave' && e.state !== 'flee' && e.state !== 'away')) n++; return n; }
  // never more than five at once. When somebody else is to be up (the story brings him in, or a man you clubbed gets to his feet) the Climber farthest from you
  // who is not on the wall yet turns back, or else one who is only standing at the stove goes home. more: how many are about to join. false: there is no room, and nobody who could turn back
  function room(more = 0) {
    if (active(false) + more <= MAX_CLIMB) return true; let b = null, d = -1; for (const e of S.enemies) if (e.type === 'climber' && !e.gone && (e.state === 'swim' || e.state === 'walk' || e.state === 'stove' && e.y < TOP + .6)) { const q = (e.x - P.x) ** 2 + (e.z - P.z) ** 2 + (e.inside ? 0 : 1e4); if (q > d) { d = q; b = e; } }
    if (!b) return false; api.go(b, 'leave'); return active(false) + more <= MAX_CLIMB;
  }
  // where he is drawn: where the rules have him, plus whatever he jumped by, fading out
  function show(e, h, dt) {
    const d = e.d ??= { x: e.x, y: e.y, z: e.z, ox: 0, oy: 0, oz: 0, yaw: e.yaw, slow: 0 }; if (h.driven) { d.x = e.x; d.y = e.y; d.z = e.z; return; } /* limp: the physics has him */ const jx = d.x - e.x, jy = d.y - e.y, jz = d.z - e.z, j = Math.hypot(jx, e.state === 'fall' ? 0 : jy, jz);
    if (j > .07 + dt * 4 && j < 4) { d.ox += jx; d.oy += jy; d.oz += jz; } d.x = e.x; d.y = e.y; d.z = e.z; if (d.slow > 0) d.slow -= dt; const k = Math.exp((d.slow > 0 ? -1.3 : -7) * dt); d.ox *= k; d.oy *= k; d.oz *= k; d.yaw += wrap(e.yaw - d.yaw) * (1 - Math.exp((d.slow > 0 ? -1.6 : -11) * dt)); h.root.position.set(e.x + d.ox, e.y + d.oy, e.z + d.oz); h.root.rotation.y = -d.yaw;
  }
  function shove(e, s) { // never through a wall, never over the rail
    e.kt -= s; const x = e.x + e.kx * s, z = e.z + e.kz * s, r = Math.hypot(x, z), top = e.y > TOP + 20.5, lo = e.inside ? 0 : top ? 3.2 : e.y > TOP - 1 ? 4.9 : 0, hi = e.inside ? 3.35 - Math.max(0, e.y - TOP) * .05 : top ? 4.5 : 1e9, now = Math.hypot(e.x, e.z); if (r < lo && r < now || r > hi && r > now) return; e.x = x; e.z = z;
  }
  // Three holding you, or no health left, and they take you down to the water
  bus.on('horn', () => api.distract(ctx.map.PLACES.horn[0], ctx.map.PLACES.horn[1], 15));
  bus.on('player:free', () => { for (const e of S.enemies) if (e.type === 'tangle') e.tired = ctx.time.now + 14; else if (e.type === 'climber' && !e.gone && ['hold', 'chase', 'inside', 'stove', 'walk', 'up', 'door'].includes(e.state) && Math.hypot(e.x - P.x, e.z - P.z) < 16) api.go(e, 'leave'); });   // you got away: the ones who had you let it be
  bus.on('player:caught', () => { for (const e of S.enemies) if (e.type === 'climber' && e.state === 'hold') api.go(e, 'leave'); });
  return api;
}
