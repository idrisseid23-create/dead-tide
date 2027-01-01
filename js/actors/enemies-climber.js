// Climber. Out of the sea, over the rock, up the wall in bursts. He stops to look at the lamp. Light makes him let go, without a sound.
// swim -> walk -> climb <-> cling -> over -> glass -> inside -> stove | chase -> hold -> chase ... fall -> sink. Knocked down: down -> up.
import { TOP, outerRadius, ROOMS, STAIR0, FLOOR_H } from '../core/map.js'; import { coast, groundHeight } from '../world/ground.js';
export const BEAM_TIME = 3, GRAB = 15; const DECK = TOP + 21.6, R_GLASS = 3.05, R_STAIR = 2.35;
const ang = (e) => Math.atan2(e.x, -e.z), put = (e, a, r) => { e.x = Math.sin(a) * r; e.z = -Math.cos(a) * r; };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const stairAngle = (y) => STAIR0 + (y - TOP) / FLOOR_H * Math.PI;
export default {
  hp: 100, model: 'climber',
  start(e, api, ctx) { const a = e.o.angle ?? ctx.rng() * 6.28; e.a = a; let r = 62; while (r > 20 && coast(Math.sin(a) * r, -Math.cos(a) * r) < -2.5) r -= .5; put(e, a, r); e.y = -1.2; e.yaw = a + Math.PI; e.burst = 0; e.looks = 0; e.warned = false; api.go(e, 'swim'); },
  pose(e, api, ctx, s) { const h = e.human; if (!h) return; const c = { swim: 'crawl', walk: 'walk_dead', climb: 'climb', cling: 'cling', over: 'climb_over', glass: 'hands_up', inside: 'walk_dead', stove: 'hands_out', chase: 'walk_dead', hold: 'grab', fall: 'fall', down: 'lie', up: 'get_up', leave: 'crawl', sink: 'lie' }[s ?? e.state]; h.play?.(c, { loop: !['climb_over', 'get_up', 'fall', 'lie'].includes(c), fade: .25 }); },
  step(e, dt, api, ctx) {
    const S = ctx.state, P = S.player, c = ctx.sys.lamp?.climb || { speed: .8, breakGlass: false, mode: 'safe' }, out = !e.inside, calm = c.mode === 'peace' || e.calm && e.inside; if (c.mode === 'peace') e.calm = true;   // Night 4, lamp put out by hand: they want the stove, not you
    if (out && !['fall', 'sink', 'leave'].includes(e.state) && api.burn(e, dt, BEAM_TIME)) return api.fall(e);
    e.sound -= dt;
    switch (e.state) {
      case 'swim': { const d = api.walk(e, 0, 0, 1.3, dt); if (coast(e.x, e.z) > 1.5 || d < 20) { api.sound(e, 'splash_small', { gain: .5 }); api.go(e, 'walk'); } break; }
      case 'walk': { // to the wall, or to you, or to a noise
        if (api.lure.t > 0 && Math.hypot(api.lure.x - e.x, api.lure.z - e.z) > 3) { api.walk(e, api.lure.x, api.lure.z, 1.8, dt); break; }
        if (!calm && P.room === 'outside' && P.caught <= 0 && api.seePlayer(e, api.notice()) && !e.o.tutorial) { api.go(e, 'chase'); break; }
        const a = ang(e), r = outerRadius(e.y + .3) + .34; api.walk(e, 0, 0, 2.6, dt); if (Math.hypot(e.x, e.z) < r + .25) { e.a = a; put(e, a, r); e.y = Math.max(e.y, groundHeight(e.x, e.z)); e.yaw = a + Math.PI; const door = c.speed > 1 && Math.abs(wrap(a - Math.PI)) < .9 && ctx.rng.chance(.5); api.go(e, door ? 'door' : 'climb'); } if (e.sound <= 0) { e.sound = .5; api.sound(e, 'step_rock', { gain: .35 }); } break; }
      case 'door': { const D = S.door; api.walk(e, 0, 5.1, 1.6, dt); if (Math.hypot(e.x, e.z - 5.1) < .6) { e.sound <= 0 && (e.sound = 1.7, D.open > .5 ? 0 : (D.hp -= D.barred ? 12 : 30, api.sound(e, 'door_hit', { gain: .9 }), ctx.bus.emit('door:hit', { hp: D.hp }))); if (D.hp <= 0 || D.open > .5) { D.hp = Math.max(0, D.hp); D.open = D.want = 1; ctx.sys.tower?.openDoor?.('front', 1); e.inside = true; e.y = TOP; e.to = 'stove'; api.go(e, 'inside'); } } break; }
      case 'climb': { // bursts: eight or nine quick reaches, then dead still
        e.yaw = e.a + Math.PI; e.burst -= dt; if (e.burst <= 0) { e.burst = 1.5 + ctx.rng() * 1.4; if (ctx.rng.chance(.55)) { api.go(e, 'cling'); e.hang = .35 + ctx.rng() * .7; break; } }
        if (!e.warned && e.y > TOP + 2.5) { e.warned = true; ctx.bus.emit('enemy:warn', { x: e.x, y: e.y + 4, z: e.z }); ctx.sys.particles?.burst?.('drip_up', api.v.set(e.x * 1.02, e.y + 4, e.z * 1.02), { n: 14 }); }
        e.y += c.speed * 1.28 * dt; e.a += Math.sin(e.id * 9 + e.y * .5) * .05 * dt; put(e, e.a, outerRadius(e.y) + .3); if (e.sound <= 0) { e.sound = .28 + ctx.rng() * .3; api.sound(e, 'climb', { gain: .6, ref: 3.5 }); } if (e.y > DECK - .55) api.go(e, 'over'); break; }
      case 'cling': { e.hang -= dt; if (e.human) e.human.look?.(api.v.set(0, DECK + 2, 0)); if (e.hang <= 0) api.go(e, 'climb'); break; }
      case 'over': { const k = Math.min(1, e.t / 1.7); e.y = DECK - .55 + .55 * k + Math.sin(k * 3.14) * .9; put(e, e.a, 4.75 - (4.75 - 3.95) * k); if (k >= 1) { e.y = DECK; api.go(e, 'glass'); api.sound(e, 'step_metal', { gain: .7 }); } break; }
      case 'glass': { // hands on the glass. He is not looking at you
        const near = P.room === 'balcony' || (P.y > DECK - 1 && Math.hypot(P.x, P.z) > 3.2); if (near && !calm && P.caught <= 0) { const pa = Math.atan2(P.x, -P.z), d = wrap(pa - ang(e)); if (Math.abs(d) < .28) { api.go(e, 'hold'); break; } e.a += Math.sign(d) * dt * .32; put(e, e.a, 3.9); e.yaw = pa > e.a ? e.a + Math.PI / 2 : e.a - Math.PI / 2; break; }
        put(e, e.a, 3.55); e.yaw = e.a + Math.PI; if (e.sound <= 0) { e.sound = 2.4; api.sound(e, 'wipe', { gain: .3 }); const i = Math.floor(((e.a / 6.283) % 1 + 1) % 1 * 8); S.lamp.panes[i] = Math.min(1, S.lamp.panes[i] + .22); }
        if (c.breakGlass && e.t > 2.5) { ctx.bus.emit('enemy:glass', { e }); ctx.sys.tower?.breakPane?.(Math.floor(((e.a / 6.283) % 1 + 1) % 1 * 8)); e.inside = true; e.y = DECK; api.go(e, 'inside'); e.to = 'you'; }
        else if (e.t > 13) { api.sound(e, 'door_open', { gain: .5 }); e.inside = true; e.y = DECK; e.to = P.room === 'lamp' ? 'you' : ctx.rng.chance(.45) ? 'lamp' : 'stove'; api.go(e, 'inside'); } break; }
      case 'inside': { // through the rooms. Most of them only want the stove
        const r = Math.hypot(e.x, e.z), same = Math.abs(P.y - e.y) < 1.6 && P.room !== 'outside'; if (same && !calm && P.caught <= 0 && (e.to === 'you' || e.seen > 2.2)) { api.go(e, 'chase'); break; } if (same && Math.hypot(P.x - e.x, P.z - e.z) < 3) e.seen += dt;
        if (calm) e.to = 'stove'; if (e.to === 'lamp' && e.y > DECK - .5) { e.x += (0.9 - e.x) * dt * .8; e.z += (.2 - e.z) * dt * .8; if (e.t > 5) { ctx.sys.lamp?.breakBulb?.(); e.to = 'stove'; e.t = 0; } break; }
        const goal = TOP; if (e.y > goal + .05) { const a = stairAngle(e.y), tr = R_STAIR; if (r > tr + .4 || r < tr - .4) { const q = tr / (r || 1); e.x += (e.x * q - e.x) * dt * 2 + (r < .2 ? dt : 0); e.z += (e.z * q - e.z) * dt * 2; } const d = wrap(a - ang(e)); if (Math.abs(d) > .25) { const na = ang(e) + Math.sign(d) * dt * .8; put(e, na, Math.max(.6, r)); } else { e.y -= .62 * dt; put(e, stairAngle(e.y), tr); e.yaw = stairAngle(e.y) - Math.PI / 2; } if (e.sound <= 0) { e.sound = .8; api.sound(e, 'step_stone', { gain: .4 }); } }
        else { e.y = goal; const sx = -1.5, sz = -1, d = Math.hypot(sx - e.x, sz - e.z); if (d > .35) { e.x += (sx - e.x) / d * dt; e.z += (sz - e.z) / d * dt; e.yaw = Math.atan2(sx - e.x, -(sz - e.z)); } else { e.seen = 0; api.go(e, 'stove'); } } break; }
      case 'stove': { e.yaw = Math.atan2(-2.4 - e.x, 1.6 + e.z); if (!calm && api.seePlayer(e, 2.3) && P.caught <= 0) { e.seen += dt; if (e.seen > 2.5) api.go(e, 'chase'); } if (c.mode === 'peace') break; if (calm || e.t > 40) api.go(e, 'leave'); break; }
      case 'chase': { const dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz), sp = e.inside ? 1.7 : 2.6; if (calm || P.caught > 0 || Math.abs(P.y - e.y) > 3.5 || d > api.notice() * 1.5) { if (e.inside) { e.to = 'stove'; e.seen = 0; api.go(e, 'inside'); } else api.go(e, 'walk'); break; } if (d < .95) { api.go(e, 'hold'); break; } if (e.inside) { e.x += dx / d * sp * dt; e.z += dz / d * sp * dt; e.yaw = Math.atan2(dx, -dz); e.y += (P.y - e.y) * Math.min(1, dt * 3); } else api.walk(e, P.x, P.z, sp, dt); if (e.sound <= 0) { e.sound = 2.5 + ctx.rng() * 2; api.sound(e, 'dead_moan', { gain: .7 }); } break; }
      case 'hold': { const d = Math.hypot(P.x - e.x, P.z - e.z); e.yaw = Math.atan2(P.x - e.x, -(P.z - e.z)); if (d > 1.5 || P.caught > 0) { api.go(e, 'chase'); break; } if (e.t > .55 && !e.bit) { e.bit = true; api.grabPlayer(e, GRAB); api.sound(e, 'dead_gasp', { gain: .9 }); } if (e.t > 1.7) { e.bit = false; e.t = 0; } break; }
      case 'fall': { e.fallV = (e.fallV || 0) + 9.81 * dt; e.y -= e.fallV * dt; const r = Math.hypot(e.x, e.z); if (r < 14) { e.x *= 1 + .28 * dt; e.z *= 1 + .28 * dt; } const g = Math.max(-1, groundHeight(e.x, e.z)); if (e.y <= g) { e.y = g; if (e.fallV > 4) api.sound(e, 'body_drop', { gain: .8 }); api.go(e, 'leave'); } break; }
      case 'leave': { if (e.inside) { // out the way a person would go: down to the kitchen, then the front door
        if (e.y > TOP + .6) { e.calm = true; e.to = 'stove'; api.go(e, 'inside'); break; } const D = S.door, d = Math.hypot(e.x, e.z - 4.9); if (D.open < .5 && D.hp > 0 && Math.hypot(e.x, e.z - 3.1) < .5) { if (e.t > 3) { D.barred = false; D.want = 1; } e.yaw = Math.PI; break; } api.to(e, e.x * .6, Math.abs(e.x) > .5 && e.z < 2.6 ? 2.8 : 5.2, 1.15, dt); if (e.z > 4.9 || d < .3 || e.t > 30) { e.inside = false; e.t = 0; } break; } if (e.t < 2.5) break; const a = ang(e); api.walk(e, Math.sin(a) * 90, -Math.cos(a) * 90, 1.5, dt); if (coast(e.x, e.z) < -2 || e.t > 50) { api.sound(e, 'splash_small', { gain: .4 }); api.remove(e); } break; }
      case 'down': { if (e.t > (e.downFor || 8)) { e.hp = Math.max(e.hp, e.max * .5); api.go(e, 'up'); } break; }
      case 'up': if (e.t > 1.6) api.go(e, e.inside ? 'inside' : 'walk'); break;
    }
  },
  hit(e, dmg, api, ctx, weapon) { if (e.state === 'down' || e.state === 'fall') return; e.hp -= dmg; if (['climb', 'cling', 'over', 'glass'].includes(e.state) && (e.hitN >= 2 || e.hp <= 0)) return api.fall(e); if (e.hp <= 0) { e.hp = e.max; e.downFor = 45; ctx.bus.emit('enemy:down', { e }); return api.go(e, 'down'); } if (e.hitN % 2 === 0) { e.downFor = 8; ctx.bus.emit('enemy:down', { e }); return api.go(e, 'down'); } const P = ctx.state.player, d = Math.hypot(e.x - P.x, e.z - P.z) || 1; e.x += (e.x - P.x) / d * .5; e.z += (e.z - P.z) / d * .5; e.bit = false; api.go(e, 'chase'); e.t = -.6; },
  draw(e, dt, api, ctx) { const h = e.human; if (!h) return; if (e.state === 'chase' || e.state === 'hold' || e.state === 'glass') h.look?.(ctx.camera.position); },
};
