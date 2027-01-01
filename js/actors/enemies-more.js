// Grabber, Hermit, Bloated, Tangle and Passenger. Small state machines; the shared rules are in enemies.js. The Diver and Crowe are in enemies-deep.js.
import { TOP, FLOOR_H, ROOMS } from '../core/map.js'; import { coast, groundHeight } from '../world/ground.js'; import { limp } from './enemies-limp.js';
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
    ctx.sys.player?.push?.(nx * .8 * dt * 6, nz * .8 * dt * 6); b.x += nx * .8 * dt; b.z += nz * .8 * dt; b.y = Math.max(groundHeight(b.x, b.z), -1); e.x = b.x; e.y = b.y; e.z = b.z; e.tick += dt; if (e.tick > .5) { e.tick -= .5; api.grabPlayer(e, 2.5, true); if (wet) P.wet = 1; } if (e.sound <= 0) { e.sound = 1.1; api.sound(e, 'drag_sand', { gain: .6 }); } e.sound -= dt;
  },
  hit(e, dmg, api, ctx) { const b = ctx.sys.bodies?.byId?.(e.o.body); if (b) ctx.sys.bodies.strike(b); e.hp -= dmg; api.remove(e); },
};

// HERMIT. A crab wearing a sailor like a coat. The shoes do not touch the floor. Sideways, fast. Only light ends it.
// The man it wears is a body of bodies.js (o.body, phase 'worn'): light, or enough blows, and it drops him where it stands. Beaten but not burnt, it is under a sheet at dawn.
export const hermit = {
  hp: 160, model: 'hermit', burnt: 3,
  start(e, api) { e.side = e.id % 2 ? 1 : -1; e.bare = !!e.o.bare; api.go(e, e.o.still ? 'pretend' : e.o.flee ? 'flee' : 'rise'); },
  pose(e, api, ctx, s) { anim(e, { pretend: 'hermit_lie', rise: 'hermit_rise', circle: 'hermit_scuttle', strike: 'hermit_strike', flee: 'hermit_scuttle', stand: 'hermit_wave', down: 'hermit_lie', hide: 'hermit_lie' }[s ?? e.state], { loop: (s ?? e.state) !== 'rise' }); },
  step(e, dt, api, ctx) {
    const P = ctx.state.player, d = Math.hypot(P.x - e.x, P.z - e.z); e.sound -= dt; if (e.sound <= 0 && e.state !== 'hide') { e.sound = .9 + ctx.rng() * 1.6; api.sound(e, 'knuckles', { gain: .7 }); }
    if (e.state !== 'flee' && e.state !== 'hide' && api.burn(e, dt, 3, .6)) { ctx.bus.emit('enemy:down', { e }); e.burnt = true; drop(e, ctx); return api.go(e, 'flee'); }
    switch (e.state) {
      case 'pretend': if (d < 2.2 && e.t > 1) api.go(e, 'rise'); break;
      case 'rise': if (e.t > 1.3) api.go(e, 'circle'); break;
      case 'circle': { const a = Math.atan2(e.x - P.x, -(e.z - P.z)) + e.side * 3.2 / Math.max(2.4, d) * dt, r = d + (Math.max(1.6, 4.2 - e.t * .7) - d) * dt * 1.5, q = P.x + Math.sin(a) * r - e.x, w = P.z - Math.cos(a) * r - e.z, far = Math.max(1, Math.hypot(q, w) / (3.2 * dt)), x = e.x + q / far, z = e.z + w / far; /* 3.2 m/s and no more, in or round */ if (P.room !== 'outside' && Math.hypot(x, z) < 5.3 || d > 22 || P.caught > 0) { api.go(e, 'stand'); break; } const salt = ctx.sys.money?.trapAt?.(x, e.y, z, 1.4); if (salt?.kind === 'salt') { e.side *= -1; break; } e.x = x; e.z = z; e.y = Math.max(groundHeight(x, z), -.4); e.yaw = Math.atan2(P.x - x, -(P.z - z)) + 1.4 * e.side; if (d < 2 && e.t > 2.5) { api.wind(e, 'knuckles', { gain: 1.1 }); api.go(e, 'strike'); } break; }
      case 'strike': e.yaw = Math.atan2(P.x - e.x, -(P.z - e.z)); if (e.t > .5 && !e.bit) { e.bit = true; if (d < 2.3) api.grabPlayer(e, 20); } if (e.t > 1.1) { e.bit = false; e.side *= -1; api.go(e, 'circle'); } break;
      case 'stand': if (d < 9 && P.room === 'outside') api.go(e, 'circle'); break;                                           // in the dark, trying to wave
      case 'flee': { const a = Math.atan2(e.x, -e.z); api.walk(e, Math.sin(a) * 90, -Math.cos(a) * 90, 3.2, dt); if (coast(e.x, e.z) < .5) { if (e.burnt) return api.remove(e); api.go(e, 'hide'); } break; }   // not burnt: it waits in the wash, and comes in under a sheet at dawn
      case 'down': if (e.t > 8) { e.hp = e.max; api.go(e, 'circle'); } break;
    }
  },
  hit(e, dmg, api, ctx) { if (e.state === 'pretend') return api.go(e, 'rise'); e.hp -= dmg; if (e.hp <= 0) { ctx.bus.emit('enemy:down', { e }); api.go(e, drop(e, ctx) ? 'flee' : 'down'); } else { api.knock(e, .8); api.go(e, 'circle'); } },
  draw(e, dt, api, ctx) { const h = e.human; if (h && e.bare && !e.shed) { e.shed = true; for (const m of h.skinned) if (!/shell/.test(m.name)) { m.userData.hide = true; m.visible = false; } h.autoLOD = false; h.lod = -1; h.setLOD(1); } },   /* only the crab is left: the man lies where it dropped him */
};
function drop(e, ctx) { const b = e.o.body && ctx.sys.bodies?.unwear?.(e.o.body, e); e.bare = true; return b; }

// THE BLOATED. Walks at lights. Bursts into water and small fish, and puts lights out within 6 m for 8 seconds. Never club it.
export const bloated = {
  hp: 140, model: 'bloated', burnt: 4,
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
  hp: 600, model: 'tangle', burnt: 9,
  start(e, api) { e.x = 1.4; e.z = 1.4; e.y = TOP; e.freed = 0; e.cut = 0; e.men = FIVE.slice(); e.inside = true; api.go(e, 'up'); e.solid = null; },
  pose(e, api, ctx, s) { anim(e, { up: 'tangle_roll', wedge: 'tangle_wedge', reach: 'tangle_reach', free: 'tangle_loosen', over: 'tangle_loosen' }[s ?? e.state]); },
  step(e, dt, api, ctx) {
    const S = ctx.state, P = S.player, d = Math.hypot(P.x - e.x, (P.y - e.y) * 1.2, P.z - e.z); e.sound -= dt; if (e.sound <= 0) { e.sound = 9 + ctx.rng() * 7; ctx.sys.voice?.say?.('tangle.' + ctx.rng.int(1, 3), { pos: api.v.set(e.x, e.y + 1, e.z) }); api.sound(e, 'rope', { gain: .9 }); }
    const fire = ctx.sys.money?.trapAt?.(e.x, e.y, e.z, 1.5); if (fire?.lit > 0) { e.hp -= 60 * dt; if (e.hp <= 0) return over(e, api, ctx, true); } if (api.burn(e, dt, 9)) return over(e, api, ctx, true); if (e.state !== 'over') block(e, P, ctx);
    switch (e.state) {
      case 'up': { const top = Y.service, near = d < 2.1 && Math.abs(P.y - e.y) < 2; if (near) { api.go(e, 'wedge'); break; } api.stairs(e, top, 1.6 * .62 * (1 + .8 * Math.sin(e.t * 2.7)), dt); /* it heaves: a shove, a rest, the same pace in all */ if (Math.abs(e.y - top) < .05) { if (e.fused !== true) { e.fused = true; ctx.sys.lamp?.tripFuse?.(); } api.go(e, 'wedge'); } break; }
      case 'wedge': if (d < 2.2 && e.t > 1.4 && ctx.time.now > (e.tired || 0)) { api.wind(e, 'rope', { gain: 1.1 }); api.go(e, 'reach'); } else if (d > 5 && e.t > 9) api.go(e, 'up'); break;
      case 'reach': if (e.t > .7 && !e.bit) { e.bit = true; if (d < 2.3) { api.grabPlayer(e, 30); const a = Math.atan2(P.x - e.x, -(P.z - e.z)); ctx.sys.player?.push?.(Math.sin(a) * 3, -Math.cos(a) * 3); } } if (e.t > 1.6) { e.bit = false; api.go(e, 'wedge'); } break;
      case 'free': if (e.t > 1.5) api.go(e, e.men.length ? 'wedge' : 'over'); break;
      case 'over': if (e.t > 4) api.remove(e); break;
    }
  },
  hit(e, dmg, api, ctx, weapon) { const n = weapon === 'axe' ? dmg * 3 : dmg * .25; e.hp -= n; if (weapon !== 'axe') { api.sound(e, 'rope', { gain: .8 }); return; } e.cut += n; while (e.cut >= 120 && e.men.length) { e.cut -= 120; const who = e.men.shift(); e.freed++; ctx.bus.emit('tangle:free', { who, e, x: e.x, y: e.y, z: e.z }); ctx.sys.voice?.say?.('tangle.free', { pos: api.v.set(e.x, e.y + .6, e.z) }); ctx.sys.bodies?.name?.(who, 'tangle'); } api.go(e, 'free'); if (!e.men.length) over(e, api, ctx, false); },
};
// Five men wide on a stair one man wide: you do not get past. Whichever side you are on, you stay on, however fast you run at it.
const SOLID = 1.15; export function block(e, P, ctx, wide = SOLID, said = 'tangle:block') { const dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz); if (d > wide || Math.abs(P.y - e.y) > 1.9 || P.caught > 0) { if (d > wide + .3) e.side = 0; return; } if (!e.side) { e.sx = dx / (d || 1); e.sz = dz / (d || 1); e.side = 1; } const k = (wide - d) * 4.5; ctx.sys.player?.push?.(e.sx * k, e.sz * k); if (said) ctx.bus.emit(said, BLOCK); }
const BLOCK = {};
function over(e, api, ctx, burnt) { ctx.bus.emit('tangle:over', { burnt, freed: e.freed }); api.go(e, 'over'); }

// THE PASSENGER. Good grey coat, lovely manners. Dry. Let in, he says thank you, walks up, and turns the lamp off one fuse at a time.
export const passenger = {
  hp: 120, model: 'passenger', burnt: 2,
  start(e, api) { e.x = 0; e.z = 5.7; e.y = TOP; e.yaw = 0; e.fuse = 0; api.go(e, 'door'); },
  pose(e, api, ctx, s) { if (s === 'fall' && limp(ctx, e)) return; anim(e, { door: 'stand', in: 'walk_slow', fuses: 'work_bench', away: 'walk_slow', fall: 'fall' }[s ?? e.state]); },
  step(e, dt, api, ctx) {
    const say = (id) => ctx.sys.voice?.say?.(id, { pos: api.v.set(e.x, e.y + 1.6, e.z) }); if (e.state !== 'away' && e.state !== 'fall' && api.burn(e, dt, 2)) { say('passenger.caught'); return api.go(e, 'fall'); }
    switch (e.state) {
      case 'door': break;                                                                                                      // the night's script talks for him, then calls e.enter() or e.leave()
      case 'in': { e.inside = true; if ((e.leg || 0) < 2) { if (ctx.state.door.open < .4 && e.z > 3.9) break; if (e.leg ? api.to(e, 1.2, 1.7, 1.6, dt) : api.to(e, .1, 3, 1.6, dt)) e.leg = (e.leg || 0) + 1; break; } if (e.leg === 2) { if (api.stairs(e, Y.service, 1.6, dt)) e.leg = 3; break; } if (api.to(e, 1.5, -.7, 1.2, dt)) api.go(e, 'fuses'); break; }
      case 'fuses': e.yaw = Math.PI / 2; if (e.t > 6) { e.t = 0; if (e.fuse++ === 0) say('passenger.tired'); else if (e.fuse === 3) say('passenger.fuse'); const left = ctx.sys.lamp?.tripFuse?.() ?? 0; api.sound(e, 'switch'); if (left <= 0) { e.done = true; ctx.bus.emit('passenger:done', {}); api.go(e, 'away'); } } break;
      case 'away': if (e.y > TOP + .05 && e.inside) { api.stairs(e, TOP, 1.6, dt); break; } if (e.inside) { if (api.to(e, 0, 5.6, 1.6, dt)) { e.inside = false; e.t = 0; } break; } out(e, api, 1.6, dt); break;
      case 'fall': e.y -= 0; if (e.t > 2.2) { ctx.sys.particles?.burst?.('burst', api.v.set(e.x, e.y + .7, e.z), { n: 40, speed: 2 }); ctx.sys.places?.wet?.(e.x, e.z, 1); api.remove(e); } break;
    }
  },
  hit(e, dmg, api, ctx) { if (e.state === 'fall') return; e.hp -= dmg; if (e.hp <= 0 || e.hitN >= 3) { ctx.sys.voice?.say?.('passenger.caught', { pos: api.v.set(e.x, e.y + 1.6, e.z) }); ctx.bus.emit('passenger:hit', {}); api.go(e, 'fall'); } },
};
