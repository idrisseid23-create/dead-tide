// The Diver (Night 4, aboard the wreck) and Captain Crowe (Night 5). Small state machines; the shared rules are in enemies.js.
import { TOP, FLOOR_H } from '../core/map.js'; import { groundHeight } from '../world/ground.js'; import { block } from './enemies-more.js';
const anim = (e, c, o) => e.human?.play?.(c, { loop: true, fade: .3, ...o });

// THE DIVER. Walks straight at whoever is holding a light. Put it out and stand still, and he goes past.
export const diver = {
  hp: 400, model: 'diver',
  start(e, api) { e.helmet = 240; e.path = e.o.path || [[e.x, e.z]]; e.k = 0; api.go(e, 'patrol'); },
  pose(e, api, ctx, s) { anim(e, { patrol: 'diver_walk', hunt: 'diver_walk', hold: 'grab', open: 'diver_fall' }[s ?? e.state]); },
  step(e, dt, api, ctx) {
    const P = ctx.state.player, dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz), same = Math.abs(P.y - e.y) < 2.2, lit = same && P.light > .05 && d < 16; e.sound -= dt; if (e.sound <= 0) { e.sound = 1.6; api.sound(e, 'diver', { gain: .8, ref: 4 }); } P.bubbles = e.state === 'open' ? 0 : same && d < 20 ? Math.min(1, 1.15 - d / 20) : d < 9 ? .25 : 0;   /* before he comes into sight */
    const go = (x, z, sp) => { const a = x - e.x, b = z - e.z, l = Math.hypot(a, b); if (l < 1e-4) return 0; e.x += a / l * sp * dt; e.z += b / l * sp * dt; e.yaw += Math.atan2(Math.sin(Math.atan2(a, -b) - e.yaw), Math.cos(Math.atan2(a, -b) - e.yaw)) * Math.min(1, dt * 2.5); const f = ctx.sys.wreck?.floorY?.(e.x, e.z, e.y + .3), y = f && Math.abs(f - e.y) < 1.5 ? f : groundHeight(e.x, e.z); /* the ship's deck runs on for ever in that sum: off her, it is the ground */ if (!e.inside && Math.abs(y - e.y) < 1.5) e.y += (y - e.y) * Math.min(1, dt * 6); return l; };
    switch (e.state) {
      case 'patrol': { if (lit || (same && d < 3 && P.speed > .6)) { api.go(e, 'hunt'); break; } const q = e.path[e.k]; if (go(q[0], q[1], .8) < .4) e.k = (e.k + 1) % e.path.length; break; }
      case 'hunt': { if (lit || (same && P.speed > .6 && d < 5)) { e.lx = P.x; e.lz = P.z; e.lost = 0; } else e.lost = (e.lost || 0) + dt; if (d < 1.05 && (lit || P.speed > .6)) { api.wind(e, 'diver', { gain: 1.1 }); if (!e.face) { e.face = true; ctx.sys.audio?.play?.('sting_diver', { bus: 'scare' }); ctx.bus.emit('diver:face', { e }); } api.go(e, 'hold'); break; } if (go(e.lx ?? P.x, e.lz ?? P.z, 1.1) < .5 && e.lost > 2) api.go(e, 'patrol'); break; }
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
  pose(e, api, ctx, s) { anim(e, { door: 'stand', guest: 'stand', break: 'crowe_strike', climb: 'crowe_climb', stop: 'crowe_stoop', lamp: 'crowe_walk', wind: 'crowe_wind', swing: 'crowe_strike', lens: 'hands_out', stagger: 'crowe_stagger', leave: 'crowe_climb' }[s ?? e.state]); },
  step(e, dt, api, ctx) {
    const S = ctx.state, P = S.player, d = Math.hypot(P.x - e.x, P.z - e.z), same = Math.abs(P.y - e.y) < 2, bell = () => { if (e.sound <= 0) { e.sound = e.state === 'lamp' ? 1.4 : 1.15; api.sound(e, 'bell_crowe', { gain: 1, ref: 6 }); } }; e.sound -= dt; if (e.inside && e.state !== 'leave') block(e, P, ctx, 1.05, '');      // he fills the stairs: there is no way past him
    switch (e.state) {
      case 'door': case 'guest': break;
      case 'break': if (e.t > 3.2) { const D = S.door; D.hp = 0; D.barred = false; D.want = 1; ctx.sys.tower?.openDoor?.('front', 1); e.inside = true; api.to(e, 1.1, 1.8, 1.7, dt); if (Math.hypot(e.x - 1.1, e.z - 1.8) < .4) { e.at = 0; api.go(e, 'climb'); ctx.bus.emit('crowe:floor', { floor: 0, room: 'kitchen' }); } } else if (e.sound <= 0) { e.sound = 1; api.sound(e, 'door_hit', { gain: 1.3 }); ctx.sys.player?.shake?.(.25); } break;
      case 'climb': { // stop on each floor, then the stairs. 30 seconds in all, 8 more for each mirror
        if (e.slow > 0) { e.slow -= dt; break; } e.at += dt; const f = e.floor, stop = 12, y0 = TOP + f * FLOOR_H; if (e.at > stop) { bell(); api.stairs(e, y0 + FLOOR_H, FLOOR_H / (CROWE.floor - stop) / .44 * 1.32, dt); } else if (e.at > 2 && e.at < 3 && e.sound <= 0) bell();
        if (f === 5 && e.y > TOP + 6 * FLOOR_H - 1.4 && lampLight(e, dt, ctx)) return end(e, api, ctx);      // his head is through the floor: the lens can reach him
        if (same && d < CROWE.swing && P.caught <= 0) { api.wind(e); api.go(e, 'wind'); e.back = 'climb'; break; }
        if (e.at >= CROWE.floor) { e.at = 0; e.floor++; e.y = y0 + FLOOR_H; ctx.bus.emit('crowe:floor', { floor: e.floor, room: FLOORS[e.floor] }); if (e.floor >= 6) { ctx.bus.emit('crowe:lamp', { e }); e.lensT = 0; api.go(e, 'lamp'); } } break; }
      case 'lamp': { // the lens, or you if you are in reach. Light from the wheel burns him here
        bell(); if (lampLight(e, dt, ctx)) return end(e, api, ctx); const r = Math.hypot(e.x, e.z); if (same && d < CROWE.swing && e.t > 2.2 && P.caught <= 0) { api.wind(e); api.go(e, 'wind'); e.back = 'lamp'; break; } if (e.after > 0) { // the light does not stop him for long: he comes round the lens after you, one hand up against it
          e.after -= dt; const ea = Math.atan2(e.x, -e.z), pa = Math.atan2(P.x, -P.z), da = Math.atan2(Math.sin(pa - ea), Math.cos(pa - ea)), t = ea + Math.sign(da || 1) * Math.min(.6, Math.abs(da)); api.to(e, Math.sin(t) * 1.75, -Math.cos(t) * 1.75, e.lit > .2 ? .62 : 1, dt); break; }
        if (r > 1.5) api.to(e, 0, 0, .9 * (e.lit > .2 ? .35 : 1), dt); else api.go(e, 'lens'); break; }
      case 'lens': { if (lampLight(e, dt, ctx)) return end(e, api, ctx); e.lensT += dt * (e.lit > .2 ? 0 : 1); e.yaw = Math.atan2(-e.x, e.z); if (e.lit > .2 && e.t > 1.2) { api.go(e, 'stagger'); break; } if (same && d < 1.9 && e.t > 2.5) { api.wind(e); api.go(e, 'wind'); e.back = 'lens'; break; } if (e.lensT >= CROWE.lens) { S.lamp.on = false; ctx.bus.emit('crowe:dark', {}); api.go(e, 'stop'); } break; }
      case 'wind': if ((e.back !== 'climb' || e.floor === 5 && e.y > TOP + 6 * FLOOR_H - 1.4) && lampLight(e, dt, ctx)) return end(e, api, ctx); e.yaw = Math.atan2(P.x - e.x, -(P.z - e.z)); if (e.t >= CROWE.wind) { api.go(e, 'swing'); api.sound(e, 'chain', { gain: 1.2 }); } break;      // his bell goes quiet first: that is the warning
      case 'swing': if (e.t > .22 && !e.bit) { e.bit = true; if (same && d < CROWE.swing) api.grabPlayer(e, 50); } if (e.t > 1.3) { e.bit = false; api.go(e, e.back || 'lamp'); } break;
      case 'stagger': if (lampLight(e, dt, ctx)) return end(e, api, ctx); { const a = Math.atan2(e.x, -e.z); if (Math.hypot(e.x, e.z) < 2.7) { e.x += Math.sin(a) * .5 * dt; e.z -= Math.cos(a) * .5 * dt; } } if (e.t > 2.6) { e.after = same && P.room === 'lamp' ? 6 : 0; api.go(e, 'lamp'); } break;
      case 'stop': break;
      case 'leave': if (e.t < 5) break; bell(); if (e.y > TOP + .05) api.stairs(e, TOP, .9, dt); else if (api.to(e, 0, 5.8, 1.2, dt)) { ctx.bus.emit('crowe:gone', {}); api.remove(e); } break;
    }
  },
  hit(e, dmg, api) { api.sound(e, 'step_metal', { gain: .7 }); },
  mirror(e, room, seconds, api, ctx) { const i = MIRROR.indexOf(room); if (i < 0 || e.hits[room] || FLOORS[e.floor] !== room) return false; e.hits[room] = true; e.light += seconds; e.slow += CROWE.slow; ctx.bus.emit('crowe:hit', { room, light: e.light }); api.sound(e, 'dead_moan', { gain: 1.2, rate: .6 }); if (e.light >= CROWE.total) end(e, api, ctx); return true; },
};
function lampLight(e, dt, ctx) { const k = ctx.sys.lamp?.lensHits?.(e.x, e.z) ?? ctx.sys.lamp?.beamHits?.({ x: e.x, y: e.y + 1.2, z: e.z }, .8) ?? 0; e.lit = k; if (k > .03 && ctx.state.lamp.level > 0) e.light += dt * k; return e.light >= CROWE.total; }
function end(e, api, ctx) { if (e.beaten) return; e.beaten = true; ctx.bus.emit('crowe:beaten', { e }); api.go(e, 'leave'); }
