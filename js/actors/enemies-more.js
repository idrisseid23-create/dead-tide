// Everyone who is not a Climber. Small state machines; the shared rules are in enemies.js.
import { TOP, FLOOR_H, ROOMS } from '../core/map.js'; import { coast, groundHeight } from '../world/ground.js';
const Y = Object.fromEntries(ROOMS.map(r => [r.id, r.y])), DOOR_Z = 5, anim = (e, c, o) => e.human?.play?.(c, { loop: true, fade: .3, ...o });
const shore = (a) => { let r = 62; while (r > 20 && coast(Math.sin(a) * r, -Math.cos(a) * r) < -2.5) r -= .5; return [Math.sin(a) * r, -Math.cos(a) * r]; };
const out = (e, api, sp, dt) => { const a = Math.atan2(e.x, -e.z); api.walk(e, Math.sin(a) * 90, -Math.cos(a) * 90, sp, dt); if (coast(e.x, e.z) < -2 || e.t > 60) { api.sound(e, 'splash_small', { gain: .5 }); api.remove(e); } };

// GRABBER. A body on the sand with its hand round your ankle. Pulls you to the water; the wrist is the weak place. The body itself is drawn by the bodies system.
export const grabber = {
  hp: 80, model: null,
  start(e, api) { api.go(e, 'hold'); e.tick = 0; },
  step(e, dt, api, ctx) {
    const P = ctx.state.player, B = ctx.sys.bodies, b = B?.byId?.(e.o.body); if (!b || b.quiet || b.held <= 0 || P.caught > 0) { api.remove(e); return; } const d = Math.hypot(P.x - b.x, P.z - b.z); if (d > 2.6) { b.held = 0; api.remove(e); return; }
    if (api.burn(e, dt, 1.5, .3)) { b.beam = 9; B.strike(b); api.remove(e); return; } b.held = Math.max(b.held, .2); const wet = coast(P.x, P.z) < -1; let nx = coast(P.x - .5, P.z) - coast(P.x + .5, P.z), nz = coast(P.x, P.z - .5) - coast(P.x, P.z + .5); const q = Math.hypot(nx, nz) || 1; nx /= q; nz /= q;
    ctx.sys.player?.push?.(nx * .8 * dt * 6, nz * .8 * dt * 6); b.x += nx * .8 * dt; b.z += nz * .8 * dt; b.y = Math.max(groundHeight(b.x, b.z), -1); e.x = b.x; e.y = b.y; e.z = b.z; e.tick += dt; if (e.tick > .5) { e.tick -= .5; api.grabPlayer(e, 2.5); if (wet) P.wet = 1; } if (e.sound <= 0) { e.sound = 1.1; api.sound(e, 'drag_sand', { gain: .6 }); } e.sound -= dt;
  },
  hit(e, dmg, api, ctx) { const b = ctx.sys.bodies?.byId?.(e.o.body); if (b) ctx.sys.bodies.strike(b); e.hp -= dmg; api.remove(e); },
};

// HERMIT. A crab wearing a sailor like a coat. The shoes do not touch the floor. Sideways, fast. Only light ends it.
export const hermit = {
  hp: 160, model: 'hermit',
  start(e, api) { e.side = e.id % 2 ? 1 : -1; api.go(e, e.o.still ? 'pretend' : e.o.flee ? 'flee' : 'rise'); },
  pose(e, api, ctx, s) { anim(e, { pretend: 'hermit_lie', rise: 'hermit_rise', circle: 'hermit_scuttle', strike: 'hermit_strike', flee: 'hermit_scuttle', stand: 'hermit_wave', down: 'hermit_lie', hide: 'hermit_lie' }[s ?? e.state], { loop: (s ?? e.state) !== 'rise' }); },
  step(e, dt, api, ctx) {
    const P = ctx.state.player, d = Math.hypot(P.x - e.x, P.z - e.z); e.sound -= dt; if (e.sound <= 0 && e.state !== 'hide') { e.sound = .9 + ctx.rng() * 1.6; api.sound(e, 'knuckles', { gain: .7 }); }
    if (e.state !== 'flee' && e.state !== 'hide' && api.burn(e, dt, 3, .6)) { ctx.bus.emit('enemy:down', { e }); e.burnt = true; return api.go(e, 'flee'); }
    switch (e.state) {
      case 'pretend': if (d < 2.2 && e.t > 1) api.go(e, 'rise'); break;
      case 'rise': if (e.t > 1.3) api.go(e, 'circle'); break;
      case 'circle': { const a = Math.atan2(e.x - P.x, -(e.z - P.z)) + e.side * 3.2 / Math.max(2.4, d) * dt, r = d + (Math.max(1.6, 4.2 - e.t * .7) - d) * dt * 1.5, x = P.x + Math.sin(a) * r, z = P.z - Math.cos(a) * r; if (P.room !== 'outside' && Math.hypot(x, z) < 5.3 || d > 22 || P.caught > 0) { api.go(e, 'stand'); break; } const salt = ctx.sys.money?.trapAt?.(x, e.y, z, 1.4); if (salt?.kind === 'salt') { e.side *= -1; break; } e.x = x; e.z = z; e.y = Math.max(groundHeight(x, z), -.4); e.yaw = Math.atan2(P.x - x, -(P.z - z)) + 1.4 * e.side; if (d < 2 && e.t > 2.5) api.go(e, 'strike'); break; }
      case 'strike': e.yaw = Math.atan2(P.x - e.x, -(P.z - e.z)); if (e.t > .5 && !e.bit) { e.bit = true; if (d < 2.3) api.grabPlayer(e, 20); } if (e.t > 1.1) { e.bit = false; e.side *= -1; api.go(e, 'circle'); } break;
      case 'stand': if (d < 9 && P.room === 'outside') api.go(e, 'circle'); break;                                           // in the dark, trying to wave
      case 'flee': { const a = Math.atan2(e.x, -e.z); api.walk(e, Math.sin(a) * 90, -Math.cos(a) * 90, 3.2, dt); if (coast(e.x, e.z) < .5) { if (e.burnt) return api.remove(e); api.go(e, 'hide'); } break; }   // not burnt: it waits in the wash, and comes in under a sheet at dawn
      case 'down': if (e.t > 8) { e.hp = e.max; api.go(e, 'circle'); } break;
    }
  },
  hit(e, dmg, api, ctx) { if (e.state === 'pretend') return api.go(e, 'rise'); e.hp -= dmg; if (e.hp <= 0) { ctx.bus.emit('enemy:down', { e }); api.go(e, 'down'); } else { const P = ctx.state.player, d = Math.hypot(e.x - P.x, e.z - P.z) || 1; e.x += (e.x - P.x) / d * .8; e.z += (e.z - P.z) / d * .8; api.go(e, 'circle'); } },
};

// THE BLOATED. Walks at lights. Bursts into water and small fish, and puts lights out within 6 m for 8 seconds. Never club it.
export const bloated = {
  hp: 140, model: 'bloated',
  start(e, api, ctx) { const [x, z] = shore(e.o.angle ?? ctx.rng() * 6.28); e.x = x; e.z = z; e.y = -1.1; api.go(e, 'walk'); },
  pose(e) { anim(e, 'bloated_walk'); },
  step(e, dt, api, ctx) {
    const S = ctx.state, P = S.player, d = Math.hypot(P.x - e.x, P.z - e.z); e.sound -= dt; if (e.sound <= 0) { e.sound = 1.25; api.sound(e, 'slosh', { gain: .75, rate: .8 }); } if (api.burn(e, dt, 4)) return burst(e, api, ctx);
    let tx = 0, tz = DOOR_Z + .6, best = 99; for (const q of LAMPS(ctx)) { const k = Math.hypot(q[0] - e.x, q[1] - e.z); if (k < best) { best = k; tx = q[0]; tz = q[1]; } } const mine = P.room === 'outside' && P.light > .1 && d < 26; if (mine) { tx = P.x; tz = P.z; }   // a light that moves is the one he wants
    const k = Math.hypot(tx - e.x, tz - e.z); if (k < 7 && !e.warned) { e.warned = true; ctx.bus.emit('lights:flicker', { x: tx, z: tz, n: 2 }); } if ((mine ? d < 1.3 : k < 1.1)) { if (!e.o.angle && !mine) e.stay = (e.stay || 0) + dt; else e.stay = (e.stay || 0) + dt; if (e.stay > (mine ? .5 : 3)) return burst(e, api, ctx); } else api.walk(e, tx, tz, 1.4, dt); if (e.t > 120) burst(e, api, ctx);
  },
  hit(e, dmg, api, ctx) { e.hp -= dmg; burst(e, api, ctx); },
};
const LAMPS = (ctx) => { const M = ctx.map.PLACES; return [[0, DOOR_Z + .6], [M.shed[0] + 3.4, M.shed[1]], [-7.4, 46.5], [M.boathouse[0] - 2, M.boathouse[1] + 4.2]]; };
function burst(e, api, ctx) {
  if (e.gone) return; const P = ctx.state.player, d = Math.hypot(P.x - e.x, P.z - e.z), p = api.v.set(e.x, e.y + 1, e.z); api.sound(e, 'burst', { gain: 1.1 }); ctx.sys.particles?.burst?.('burst', p, { n: 90, speed: 5 }); ctx.sys.particles?.burst?.('fish', p, { n: 12, speed: 3 }); ctx.sys.ground?.puddle?.(e.x, e.z, 2.2); ctx.bus.emit('lights:out', { x: e.x, y: e.y + 1, z: e.z, r: 6, s: 8 });
  if (d < 6) P.lightOut = 8; if (d < 3.4 && Math.abs(P.y - e.y) < 3) { api.grabPlayer(e, 10); P.wet = 1; } if (Math.hypot(e.x, e.z - DOOR_Z) < 2.6) { const D = ctx.state.door; D.hp = Math.max(0, D.hp - 60); ctx.bus.emit('door:hit', { hp: D.hp }); } api.remove(e);
}

// THE TANGLE. Five men in one net. Comes up the stairs using the walls, and stops where it can stop you. The axe cuts the net, never the men.
const FIVE = [14, 15, 16, 17, 18];
export const tangle = {
  hp: 600, model: 'tangle',
  start(e, api) { e.x = 1.4; e.z = 1.4; e.y = TOP; e.freed = 0; e.cut = 0; e.men = FIVE.slice(); e.inside = true; api.go(e, 'up'); e.solid = null; },
  pose(e, api, ctx, s) { anim(e, { up: 'tangle_roll', wedge: 'tangle_wedge', reach: 'tangle_reach', free: 'tangle_loosen', over: 'tangle_loosen' }[s ?? e.state]); },
  step(e, dt, api, ctx) {
    const S = ctx.state, P = S.player, d = Math.hypot(P.x - e.x, (P.y - e.y) * 1.2, P.z - e.z); e.sound -= dt; if (e.sound <= 0) { e.sound = 9 + ctx.rng() * 7; ctx.sys.voice?.say?.('tangle.' + ctx.rng.int(1, 3), { pos: api.v.set(e.x, e.y + 1, e.z) }); api.sound(e, 'rope', { gain: .9 }); }
    const fire = ctx.sys.money?.trapAt?.(e.x, e.y, e.z, 1.5); if (fire?.lit > 0) { e.hp -= 60 * dt; if (e.hp <= 0) return over(e, api, ctx, true); } if (api.burn(e, dt, 9)) return over(e, api, ctx, true);
    switch (e.state) {
      case 'up': { const top = Y.service, near = d < 2.1 && Math.abs(P.y - e.y) < 2; if (near) { api.go(e, 'wedge'); break; } api.stairs(e, top, 1.6 * .62, dt); if (Math.abs(e.y - top) < .05) { if (e.fused !== true) { e.fused = true; ctx.sys.lamp?.tripFuse?.(); } api.go(e, 'wedge'); } break; }
      case 'wedge': if (d < 2.2 && e.t > 1.4 && ctx.time.now > (e.tired || 0)) api.go(e, 'reach'); else if (d > 5 && e.t > 9) api.go(e, 'up'); break;
      case 'reach': if (e.t > .7 && !e.bit) { e.bit = true; if (d < 2.3) { api.grabPlayer(e, 30); const a = Math.atan2(P.x - e.x, -(P.z - e.z)); ctx.sys.player?.push?.(Math.sin(a) * 3, -Math.cos(a) * 3); } } if (e.t > 1.6) { e.bit = false; api.go(e, 'wedge'); } break;
      case 'free': if (e.t > 1.5) api.go(e, e.men.length ? 'wedge' : 'over'); break;
      case 'over': if (e.t > 4) api.remove(e); break;
    }
  },
  hit(e, dmg, api, ctx, weapon) { const n = weapon === 'axe' ? dmg * 3 : dmg * .25; e.hp -= n; if (weapon !== 'axe') { api.sound(e, 'rope', { gain: .8 }); return; } e.cut += n; while (e.cut >= 120 && e.men.length) { e.cut -= 120; const who = e.men.shift(); e.freed++; ctx.bus.emit('tangle:free', { who, e, x: e.x, y: e.y, z: e.z }); ctx.sys.voice?.say?.('tangle.free', { pos: api.v.set(e.x, e.y + .6, e.z) }); ctx.sys.bodies?.name?.(who, 'tangle'); } api.go(e, 'free'); if (!e.men.length) over(e, api, ctx, false); },
};
function over(e, api, ctx, burnt) { ctx.bus.emit('tangle:over', { burnt, freed: e.freed }); api.go(e, 'over'); }

// THE PASSENGER. Good grey coat, lovely manners. Dry. Let in, he says thank you, walks up, and turns the lamp off one fuse at a time.
export const passenger = {
  hp: 120, model: 'passenger',
  start(e, api) { e.x = 0; e.z = 5.7; e.y = TOP; e.yaw = 0; e.fuse = 0; api.go(e, 'door'); },
  pose(e, api, ctx, s) { anim(e, { door: 'stand', in: 'walk_slow', fuses: 'work_bench', away: 'walk_slow', fall: 'fall' }[s ?? e.state]); },
  step(e, dt, api, ctx) {
    const say = (id) => ctx.sys.voice?.say?.(id, { pos: api.v.set(e.x, e.y + 1.6, e.z) }); if (e.state !== 'away' && e.state !== 'fall' && api.burn(e, dt, 2)) { say('passenger.caught'); return api.go(e, 'fall'); }
    switch (e.state) {
      case 'door': break;                                                                                                      // the night's script talks for him, then calls e.enter() or e.leave()
      case 'in': { e.inside = true; if (e.z > 3 && e.t < 6) { api.to(e, 1.2, 1.6, 1.6, dt); if (Math.hypot(e.x - 1.2, e.z - 1.6) < .3) e.z = 2.9; break; } if (api.stairs(e, Y.service, 1.6, dt)) { if (api.to(e, 1.5, -.7, 1.2, dt)) api.go(e, 'fuses'); } break; }
      case 'fuses': e.yaw = Math.PI / 2; if (e.t > 6) { e.t = 0; if (e.fuse++ === 0) say('passenger.tired'); else if (e.fuse === 3) say('passenger.fuse'); const left = ctx.sys.lamp?.tripFuse?.() ?? 0; api.sound(e, 'switch'); if (left <= 0) { e.done = true; ctx.bus.emit('passenger:done', {}); api.go(e, 'away'); } } break;
      case 'away': if (e.y > TOP + .05 && e.inside) { api.stairs(e, TOP, 1.6, dt); break; } if (e.inside) { if (api.to(e, 0, 5.6, 1.6, dt)) { e.inside = false; e.t = 0; } break; } out(e, api, 1.6, dt); break;
      case 'fall': e.y -= 0; if (e.t > 2.2) { ctx.sys.particles?.burst?.('burst', api.v.set(e.x, e.y + .7, e.z), { n: 40, speed: 2 }); ctx.sys.places?.wet?.(e.x, e.z, 1); api.remove(e); } break;
    }
  },
  hit(e, dmg, api, ctx) { if (e.state === 'fall') return; e.hp -= dmg; if (e.hp <= 0 || e.hitN >= 3) { ctx.sys.voice?.say?.('passenger.caught', { pos: api.v.set(e.x, e.y + 1.6, e.z) }); ctx.bus.emit('passenger:hit', {}); api.go(e, 'fall'); } },
};

// THE DIVER. Walks straight at whoever is holding a light. Put it out and stand still, and he goes past.
export const diver = {
  hp: 400, model: 'diver',
  start(e, api) { e.helmet = 240; e.path = e.o.path || [[e.x, e.z]]; e.k = 0; api.go(e, 'patrol'); },
  pose(e, api, ctx, s) { anim(e, { patrol: 'diver_walk', hunt: 'diver_walk', hold: 'grab', open: 'diver_fall' }[s ?? e.state]); },
  step(e, dt, api, ctx) {
    const P = ctx.state.player, dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz), same = Math.abs(P.y - e.y) < 2.2, lit = same && P.light > .05 && d < 16; e.sound -= dt; if (e.sound <= 0) { e.sound = 1.6; api.sound(e, 'diver', { gain: .8, ref: 4 }); } P.bubbles = same && d < 9 ? 1 - d / 9 : 0;
    const go = (x, z, sp) => { const a = x - e.x, b = z - e.z, l = Math.hypot(a, b) || 1; e.x += a / l * sp * dt; e.z += b / l * sp * dt; e.yaw += Math.atan2(Math.sin(Math.atan2(a, -b) - e.yaw), Math.cos(Math.atan2(a, -b) - e.yaw)) * Math.min(1, dt * 2.5); const f = ctx.sys.wreck?.floorY?.(e.x, e.z, e.y + .3); if (f) e.y += (f - e.y) * Math.min(1, dt * 6); return l; };
    switch (e.state) {
      case 'patrol': { if (lit || (same && d < 3 && P.speed > .6)) { api.go(e, 'hunt'); break; } const q = e.path[e.k]; if (go(q[0], q[1], .8) < .4) e.k = (e.k + 1) % e.path.length; break; }
      case 'hunt': { if (lit || (same && P.speed > .6 && d < 5)) { e.lx = P.x; e.lz = P.z; e.lost = 0; } else e.lost = (e.lost || 0) + dt; if (d < 1.05 && (lit || P.speed > .6)) { if (!e.face) { e.face = true; ctx.sys.audio?.play?.('sting_diver', { bus: 'scare' }); ctx.bus.emit('diver:face', { e }); } api.go(e, 'hold'); break; } if (go(e.lx ?? P.x, e.lz ?? P.z, 1.1) < .5 && e.lost > 2) api.go(e, 'patrol'); break; }
      case 'hold': e.yaw = Math.atan2(dx, -dz); if (e.t > .7 && !e.bit) { e.bit = true; if (d < 1.7) api.grabPlayer(e, 40); } if (e.t > 2.4) { e.bit = false; api.go(e, 'hunt'); } break;
      case 'open': if (e.t > 7) { e.still = true; } break;
    }
  },
  hit(e, dmg, api, ctx, weapon) { if (e.state === 'open') return; api.sound(e, 'step_metal', { gain: 1 }); if (weapon !== 'harpoon' && weapon !== 'shotgun') return; e.helmet -= dmg; if (e.helmet <= 0) { ctx.bus.emit('diver:open', { e }); ctx.sys.particles?.burst?.('burst', api.v.set(e.x, e.y + 1.7, e.z), { n: 60, speed: 3 }); api.sound(e, 'splash_big'); api.go(e, 'open'); } },
};

// CAPTAIN CROWE. One floor every 30 seconds, a bell with every step. Only the beam counts: 24 seconds of it, from the shaft mirrors and the lamp room together.
export const CROWE = { floor: 30, slow: 8, total: 24, lens: 10, swing: 3, wind: 1.5 };
const MIRROR = ['workshop', 'bunk', 'service'], FLOORS = ['kitchen', 'workshop', 'radio', 'bunk', 'watch', 'service', 'lamp'];
export const crowe = {
  hp: 9999, model: 'crowe',
  start(e, api) { e.x = 0; e.z = 5.9; e.y = TOP; e.yaw = 0; e.floor = 0; e.light = 0; e.slow = 0; e.at = 0; e.hits = {}; api.go(e, 'door'); },
  pose(e, api, ctx, s) { anim(e, { door: 'stand', guest: 'stand', break: 'crowe_strike', climb: 'crowe_climb', stop: 'stand', lamp: 'crowe_walk', wind: 'crowe_wind', swing: 'crowe_strike', lens: 'hands_out', stagger: 'crowe_stagger', leave: 'crowe_climb' }[s ?? e.state]); },
  step(e, dt, api, ctx) {
    const S = ctx.state, P = S.player, d = Math.hypot(P.x - e.x, P.z - e.z), same = Math.abs(P.y - e.y) < 2, bell = () => { if (e.sound <= 0) { e.sound = e.state === 'lamp' ? 1.4 : 1.15; api.sound(e, 'bell_crowe', { gain: 1, ref: 6 }); } }; e.sound -= dt;
    switch (e.state) {
      case 'door': case 'guest': break;
      case 'break': if (e.t > 3.2) { const D = S.door; D.hp = 0; D.barred = false; D.want = 1; ctx.sys.tower?.openDoor?.('front', 1); e.inside = true; api.to(e, 1.1, 1.8, 1.7, dt); if (Math.hypot(e.x - 1.1, e.z - 1.8) < .4) { e.at = 0; api.go(e, 'climb'); ctx.bus.emit('crowe:floor', { floor: 0, room: 'kitchen' }); } } else if (e.sound <= 0) { e.sound = 1; api.sound(e, 'door_hit', { gain: 1.3 }); ctx.sys.player?.shake?.(.25); } break;
      case 'climb': { // stop on each floor, then the stairs. 30 seconds in all, 8 more for each mirror
        if (e.slow > 0) { e.slow -= dt; break; } e.at += dt; const f = e.floor, stop = 12, y0 = TOP + f * FLOOR_H; if (e.at > stop) { bell(); api.stairs(e, y0 + FLOOR_H, FLOOR_H / (CROWE.floor - stop) / .44 * 1.12, dt); } else if (e.at > 2 && e.at < 3 && e.sound <= 0) bell();
        if (same && d < CROWE.swing && P.caught <= 0) { api.go(e, 'wind'); e.back = 'climb'; break; }
        if (e.at >= CROWE.floor) { e.at = 0; e.floor++; e.y = y0 + FLOOR_H; ctx.bus.emit('crowe:floor', { floor: e.floor, room: FLOORS[e.floor] }); if (e.floor >= 6) { ctx.bus.emit('crowe:lamp', { e }); e.lensT = 0; api.go(e, 'lamp'); } } break; }
      case 'lamp': { // the lens, or you if you are in reach. Light from the wheel burns him here
        bell(); if (lampLight(e, dt, ctx)) return end(e, api, ctx); const r = Math.hypot(e.x, e.z); if (same && d < CROWE.swing && e.t > 2.2 && P.caught <= 0) { api.go(e, 'wind'); e.back = 'lamp'; break; } if (r > 1.5) api.to(e, 0, 0, .9 * (e.lit > .2 ? .35 : 1), dt); else api.go(e, 'lens'); break; }
      case 'lens': { if (lampLight(e, dt, ctx)) return end(e, api, ctx); e.lensT += dt * (e.lit > .2 ? 0 : 1); e.yaw = Math.atan2(-e.x, e.z); if (e.lit > .2 && e.t > 1.2) { api.go(e, 'stagger'); break; } if (same && d < 1.9 && e.t > 2.5) { api.go(e, 'wind'); e.back = 'lens'; break; } if (e.lensT >= CROWE.lens) { S.lamp.on = false; ctx.bus.emit('crowe:dark', {}); api.go(e, 'stop'); } break; }
      case 'wind': if (e.back !== 'climb') lampLight(e, dt, ctx); e.yaw = Math.atan2(P.x - e.x, -(P.z - e.z)); if (e.t >= CROWE.wind) { api.go(e, 'swing'); api.sound(e, 'chain', { gain: 1.2 }); } break;      // his bell goes quiet first: that is the warning
      case 'swing': if (e.t > .22 && !e.bit) { e.bit = true; if (same && d < CROWE.swing) api.grabPlayer(e, 50); } if (e.t > 1.3) { e.bit = false; api.go(e, e.back || 'lamp'); } break;
      case 'stagger': if (lampLight(e, dt, ctx)) return end(e, api, ctx); { const a = Math.atan2(e.x, -e.z); if (Math.hypot(e.x, e.z) < 2.7) { e.x += Math.sin(a) * .5 * dt; e.z -= Math.cos(a) * .5 * dt; } } if (e.t > 2.6 && e.lit < .1) api.go(e, 'lamp'); break;
      case 'stop': break;
      case 'leave': if (e.t < 5) break; bell(); if (e.y > TOP + .05) api.stairs(e, TOP, .9, dt); else if (api.to(e, 0, 5.8, 1.2, dt)) { ctx.bus.emit('crowe:gone', {}); api.remove(e); } break;
    }
  },
  hit(e, dmg, api) { api.sound(e, 'step_metal', { gain: .7 }); },
  mirror(e, room, seconds, api, ctx) { const i = MIRROR.indexOf(room); if (i < 0 || e.hits[room] || FLOORS[e.floor] !== room) return false; e.hits[room] = true; e.light += seconds; e.slow += CROWE.slow; ctx.bus.emit('crowe:hit', { room, light: e.light }); api.sound(e, 'dead_moan', { gain: 1.2, rate: .6 }); if (e.light >= CROWE.total) end(e, api, ctx); return true; },
};
function lampLight(e, dt, ctx) { const k = ctx.sys.lamp?.lensHits?.(e.x, e.z) ?? ctx.sys.lamp?.beamHits?.({ x: e.x, y: e.y + 1.2, z: e.z }, .8) ?? 0; e.lit = k; if (k > .03 && ctx.state.lamp.level > 0) e.light += dt * k; return e.light >= CROWE.total; }
function end(e, api, ctx) { if (e.beaten) return; e.beaten = true; ctx.bus.emit('crowe:beaten', { e }); api.go(e, 'leave'); }
