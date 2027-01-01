// THE PLAYER: walking, looking, breathing, cold, health. The body you see is body.js; being dragged under is player_caught.js; rowing is player_boat.js.
// As INTERFACES.md: damage(n, from), teleport(x,y,z,yaw,pitch), carry(kind|null), freeze(on,{look}), shake(0..1).
// Added: heal(n)  caught(why)  scare(n) adds fear (0..100)  push(x,z) shoves him, m/s  charge(dt) battery in its cradle (20 s)  blink()  eye (Vector3, the camera's spot)
//   gait {phase 0..1 (left foot lands at 0, right at .5), speed, stride, side}  lids 0..1 how shut the eyes are (also state.player.tired)
//   boat api: takeBoat(x,z,yaw) leaveBoat(x,y,z) rowing {x,y,z,yaw,pitch,roll,speed,stroke,on}   caughtInfo {t, struggle, under}
//   state.player.fear and .cold run 0..100. state.player.sink is metres into the sand. state.player.lee 0..1 is shelter from the wind, .stairs true on a stair, .swim true in deep water.
// Extra events: 'player:land'{v} 'player:tug'{k} 'player:exhausted' 'player:swim'{on} 'player:flash'{on}
import * as THREE from 'three';
import { createCaught } from './player_caught.js';
import { createBoat } from './player_boat.js';
import { createView } from './player_view.js';
export const SPEED = { walk: 1.7, hurry: 3, sprint: 5, stairs: 2.4, crouch: 1.1, swim: .8, can: 2.2, body: 1.5, survivor: 1.8, drum: 2.2 }, SPRINT_S = 8, REST_S = 13, R = .28, TALL = 1.78, LOW = 1.12;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export default function create(ctx) {
  const S = ctx.state, P = S.player, I = S.input, bus = ctx.bus, V3 = THREE.Vector3, pos = new V3(P.x, P.y, P.z), prev = pos.clone(), vel = new V3(), move = new V3(), safe = pos.clone(), wind = new V3(), shove = new V3(), t1 = new V3(), t2 = new V3();
  let rest = 0; const out = { grounded: false, surface: 'rock', normal: new V3(0, 1, 0) }, rayOut = { hit: false, dist: 0 }, gait = { phase: 0, speed: 0, stride: .9, side: 1, n: 0, idle: 0 }, stepMsg = { surface: 'rock', wet: 0, pos: new V3(), run: false, side: 1, heavy: 0 }, landMsg = { v: 0 }, hurtMsg = { n: 0, from: null }, tugMsg = { k: 0 };
  let vy = 0, spent = false, height = TALL, fallV = 0, climb = 0, rise = 0, run = .05, lookFree = true, stillFor = 0, blocked = 0, tick = 0, airborne = 0, invuln = 0, deep = 0, sinkStill = 0, lastRoom = '', noGround = 0, swim = false, settleT = 0;
  P.lee = 0; P.stairs = false; P.swim = false; P.noLight = P.noLight || false;

  const nerves = { shake: 0 }, view = createView(ctx, { pos, prev, vel, gait, out, nerves });
  const api = {
    SPEED, pos, vel, gait, out, view, eye: view.eye, get lids() { return view.lids; }, height: () => height,
    teleport(x, y, z, yaw, pitch) { // a small hop (a boat under you, say) stays smooth; a big one is a cut
      const far = Math.hypot(x - pos.x, y - pos.y, z - pos.z) > .6; if (far) { prev.set(x, y, z); vel.set(0, 0, 0); vy = 0; out.grounded = false; out.trapN = undefined; view.cut(); safe.set(x, y, z); gait.phase = 0; } else prev.copy(pos); pos.set(x, y, z); if (yaw !== undefined) P.yaw = yaw; if (pitch !== undefined) P.pitch = pitch; write(); room(true);
    },
    freeze(on, o) { P.frozen = !!on; lookFree = o?.look === true || !on; if (on) vel.set(0, 0, 0); }, get canLook() { return !P.frozen || lookFree; },
    carry(kind) { P.carry = kind || null; if (kind) P.crouch = false; return P.carry; }, shake(n) { nerves.shake = Math.min(1, nerves.shake + n); }, scare(n) { P.fear = clamp(P.fear + n, 0, 100); }, push(x, z) { shove.x += x; shove.z += z; },
    heal(n) { P.hp = Math.min(100, P.hp + n); return P.hp; }, charge(dt) { P.battery = Math.min(1, P.battery + dt / 20); }, blink: () => view.blink(),
    damage(n, from) {
      if (P.caught > 0 || P.hp <= 0 || S.mode === 'title' || invuln > 0 && n < 50) return P.hp; if (n > 1) rest = 0; P.hp = Math.max(0, P.hp - n); hurtMsg.n = n; hurtMsg.from = from || null; nerves.shake = Math.min(1, nerves.shake + .2 + n * .015); P.fear = clamp(P.fear + n * .7, 0, 100);
      if (from && from.x !== undefined) { const dx = pos.x - from.x, dz = pos.z - from.z, d = Math.hypot(dx, dz) || 1, k = Math.min(2.6, .6 + n * .06); shove.x += dx / d * k; shove.z += dz / d * k; view.jolt(dx / d, dz / d, n); } if (P.carry && n >= 15 && P.carry !== 'can') bus.emit('player:fumble', hurtMsg);
      bus.emit('player:hurt', hurtMsg); if (P.hp <= 0) caught.start('hurt'); return P.hp;
    },
    caught(why = 'held') { return caught.start(why); }, caughtInfo: null, get rowing() { return boat.B; }, takeBoat: (...a) => boat.take(...a), leaveBoat: (...a) => boat.leave(...a),
    async init() { boat.init(); ctx.sys.physics?.setWalker?.(pos); room(true); },
    fixed(dt) { rest += dt; if (rest > 8 && P.hp > 0 && P.hp < 60 && P.caught <= 0 && P.room !== 'outside' && P.room !== 'wreck' && P.room !== 'balcony') P.hp = Math.min(60, P.hp + .8 * dt);      // out of the wind and left alone, you get some of it back
     
      prev.copy(pos); tick++; if (invuln > 0) invuln -= dt; look(); battery(dt);
      if (S.mode === 'title' || S.mode === 'boot' || S.mode === 'dead') { write(); return; }
      const h = ctx.camHold, end = S.mode === 'ending'; if (h && (end || P.frozen && Math.hypot(h.pos.x - pos.x, h.pos.z - pos.z) > 1.6)) { // the endings and the roll call are seen through his eyes too: he stands where the view is
        const dx = h.look.x - h.pos.x, dy = h.look.y - h.pos.y, dz = h.look.z - h.pos.z; pos.set(h.pos.x, h.pos.y - 1.62, h.pos.z); prev.copy(pos); vel.set(0, 0, 0); P.caught = 0; P.boat = false; P.moving = 0; gait.speed = 0; P.yaw = Math.atan2(dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); view.cut(); if (end) room(); write(); return;
      }
      if (P.caught > 0) { caught.fixed(dt); senses(dt); write(); return; } if (P.boat) { if (swim) { swim = P.swim = false; bus.emit('player:swim', { on: false }); } /* climbed in out of the water */ boat.fixed(dt); pos.set(boat.B.sx, boat.B.sy, boat.B.sz); gait.speed = 0; senses(dt); write(); return; }
      if (P.frozen) { vel.set(0, 0, 0); gait.speed = 0; P.moving = 0; if (!ctx.camHold && !ctx.sys.physics) write(); senses(dt); write(); return; }
      walk(dt); senses(dt); write();
    },
    update(dt) { look(); caught.frame(dt); boat.frame(dt); if (P.boat) { view.tiltP = boat.B.pitch * .5; view.tiltR = boat.B.roll * .55; } else view.tiltP = view.tiltR = 0; view.update(dt); },
    reset() { vel.set(0, 0, 0); shove.set(0, 0, 0); vy = 0; P.stamina = 1; spent = false; P.caught = 0; P.frozen = false; lookFree = true; P.boat = false; P.sink = 0; P.tired = 0; P.crouch = false; P.carry = null; P.fear = 0; P.cold = 0; P.wet = .2; P.hp = Math.max(P.hp, 1); P.battery = 1; P.swim = swim = false; P.noLight = false; stillFor = 0; caught.reset(); boat.reset(); view.cut(); safe.copy(pos); },
  };
  const core = { ctx, api, P, pos, prev, vel, view, nerves, wake(x, y, z, yaw) { api.teleport(x, y, z, yaw, 1.1); invuln = 4; } }, caught = createCaught(core), boat = createBoat(core); api.caughtInfo = caught.info;

  function look() { if (!I.lookX && !I.lookY) return; if (api.canLook && P.caught <= 0) { const k = P.carry === 'body' ? .6 : P.carry === 'can' || P.carry === 'drum' ? .8 : 1; P.yaw += I.lookX * k; if (P.yaw > Math.PI) P.yaw -= Math.PI * 2; else if (P.yaw < -Math.PI) P.yaw += Math.PI * 2; P.pitch = clamp(P.pitch + I.lookY, -1.48, 1.48); stillFor = Math.max(0, stillFor - Math.abs(I.lookX + I.lookY) * 30); } else if (P.caught > 0) caught.look(I.lookX, I.lookY); I.lookX = I.lookY = 0; }
  function battery(dt) { // F, and six minutes of light (ten with the big battery)
    if (I.flashPressed && !P.noLight && S.mode !== 'title' && P.caught <= 0) { P.flash = !P.flash; bus.emit('player:flash', { on: P.flash }); ctx.sys.audio?.play?.('click', { gain: .5 }); } if (P.noLight) P.flash = false; if (P.flash && S.mode !== 'title') P.battery = Math.max(0, P.battery - dt / (S.run.upgrades.bigBattery ? 600 : 360));
  }

  // ---- what he stands on, and how fast that lets him go
  const wade = (d) => 1 - .66 * sm(.12, 1.1, d);
  function wanted(mag, sink, dt) {
    const c = P.carry, going = mag > .05, canRun = I.sprint && I.mz > .25 && !c && !P.crouch && !spent && P.inWater < .5 && sink < .12 && !P.stairs; let s = P.crouch ? SPEED.crouch : I.walk || mag < .62 ? SPEED.walk : SPEED.hurry; if (canRun) s = SPEED.sprint;
    if (canRun && going) { P.stamina = Math.max(0, P.stamina - dt / SPRINT_S); if (P.stamina <= 0) { spent = true; bus.emit('player:exhausted'); } } else { P.stamina = Math.min(1, P.stamina + dt / REST_S * (vel.lengthSq() < .1 ? 1.5 : 1)); if (spent && P.stamina > .35) spent = false; }
    if (P.stairs) s = Math.min(s, SPEED.stairs) / Math.sqrt(1 + climb * climb); if (c) s = Math.min(s, SPEED[c] ?? SPEED.can); if (spent) s = Math.min(s, 2.6);
    if (I.mz < -.1) s *= .72; else if (Math.abs(I.mx) > Math.abs(I.mz)) s *= .88;
    const f = P.surface, boots = !!S.run.upgrades.boots; if ((f === 'rock' || f === 'grass') && !boots && P.room === 'outside') s *= .8; s *= wade(P.inWater) * (1 - .88 * sm(.06, .46, sink)); if (P.hp < 30) s *= .88; if (S.lamp.beam.held) s = Math.min(s, 1.2); return { s, running: canRun && going };
  }
  const W = { s: 0, running: false };
  function walk(dt) {
    const ph = ctx.sys.physics, mag = Math.min(1, Math.hypot(I.mx, I.mz)), sand = ctx.sys.sand; P.crouch = I.crouch && !P.carry || P.crouch && !stand(ph);
    // soft patches take a leg to the knee in about eight seconds; at the water's edge each wave takes a little sand from under the heels
    let soft = 0; if (P.surface === 'sand' && out.grounded) { soft = sand?.softAt?.(pos.x, pos.z) || 0; sinkStill = vel.lengthSq() < .05 ? sinkStill + dt : 0; } else sinkStill = 0;
    const edge = P.surface === 'sand' && P.inWater > .01 && P.inWater < .3 ? Math.min(.07, sinkStill * .004) : 0, goal = Math.max(soft * .48, edge), pulling = mag > .1;
    if (P.sink < goal) P.sink = Math.min(goal, P.sink + dt * (soft > .05 ? .06 * soft * (pulling ? .55 : 1) : .004)); else P.sink = Math.max(goal, P.sink - dt * (soft > .05 ? .05 : .5)); if (soft > .1 && P.sink > .12 && pulling && tick % 50 === 0) { tugMsg.k = P.sink / .48; bus.emit('player:tug', tugMsg); ctx.sys.audio?.play?.('mud_suck', { gain: .6 }); nerves.shake = Math.min(1, nerves.shake + .04); }
    const w = wanted(mag, P.sink, dt); W.s = w.s; W.running = w.running; const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw), k = mag > .01 ? w.s * (mag < .62 && !I.walk ? mag / .62 : 1) / Math.hypot(I.mx, I.mz) : 0, tx = (I.mx * cy + I.mz * sy) * k, tz = (I.mx * sy - I.mz * cy) * k;
    // starting and stopping take real time; wet rock and a full run take longer
    const now = Math.hypot(vel.x, vel.z), stop = mag < .05 || tx * vel.x + tz * vel.z < 0, slick = (P.surface === 'rock' || P.surface === 'metal' || P.surface === 'wood') && P.room === 'outside' && !S.run.upgrades.boots ? 1 - .38 * S.weather.wet : 1;
    let a = swim ? 2 : !out.grounded ? 1.2 : stop ? 10.5 * slick : (now > 3.05 ? 4.2 : 8.5) * (P.carry ? .55 : 1) * Math.max(.6, slick); const dx = tx - vel.x, dz = tz - vel.z, d = Math.hypot(dx, dz), step = a * dt; if (d > step) { vel.x += dx / d * step; vel.z += dz / d * step; } else { vel.x = tx; vel.z = tz; }
    blow(dt, ph); move.set(vel.x * dt + shove.x * dt, 0, vel.z * dt + shove.z * dt); const q = Math.exp(-6 * dt); shove.x *= q; shove.z *= q;
    if (S.lamp.beam.held) { const r = Math.hypot(pos.x, pos.z); if (r > 1.45 && r < 2.6) { const k = Math.min(.02, (r - 1.45) * 3 * dt) / r; move.x -= pos.x * k; move.z -= pos.z * k; } } // he steps up to the wheel he is holding
    // up and down
    const water = ph?.waterAt ? ph.waterAt(pos.x, pos.z, pos.y) : -99, depth = water - pos.y, was = out.grounded;
    if (!swim && depth > 1.42 || swim && depth > 1.25) { if (!swim) { swim = P.swim = true; bus.emit('player:swim', { on: true }); ctx.sys.ocean?.splash?.(pos.x, pos.z, 1); ctx.sys.audio?.play?.('splash_big', { gain: .8 }); } const want = water - 1.5; vy += ((want - pos.y) * 9 - vy * 3.2) * dt; vy = clamp(vy, -3, 1.6); deep += dt; afloat(dt); } else { if (swim) { swim = P.swim = false; bus.emit('player:swim', { on: false }); } deep = Math.max(0, deep - dt * 2); vy = was ? 0 : Math.max(-24, vy - 9.81 * dt); }
    move.y = vy * dt - (was && !swim ? .012 : 0); const x0 = pos.x, y0 = pos.y, z0 = pos.z; if (swim) { move.x *= 1; out.grounded = false; }
    if (ph?.moveCapsule) { ph.moveCapsule(pos, move, R, height, out); if (out.hitMoving) ph.pushed?.(out, tx, tz); } else { pos.add(move); const g = ground(); if (pos.y <= g) { pos.y = g; out.grounded = true; } }
    if (out.steep) vy = Math.max(vy, -4); const gone = Math.hypot(pos.x - x0, pos.z - z0), got = gone / dt, dyStep = pos.y - y0;
    if (out.wall && got < Math.hypot(vel.x, vel.z) - .1) { const f = gone > 1e-5 ? got / Math.max(got, Math.hypot(vel.x, vel.z)) : 0; t1.set(pos.x - x0, 0, pos.z - z0).multiplyScalar(1 / dt); vel.x += (t1.x - vel.x) * .5; vel.z += (t1.z - vel.z) * .5; if (f < .05) { vel.x *= .6; vel.z *= .6; } }   // walls take the speed out of him
    if (out.grounded) { if (!was) land(); airborne = 0; fallV = 0; if (gone > .001) { const f = Math.min(1, gone / .5); rise += (Math.abs(dyStep) - rise) * f; run += (gone - run) * f; climb = clamp(rise / run, 0, 1.5); } /* steps come as jumps, so average both over half a metre */ if (out.surface) P.surface = out.surface; P.ground = pos.y; } else { airborne += dt; fallV = -vy; }
    P.stairs = P.room !== 'outside' && climb > .2 && out.grounded; rescue(ph, dt, mag); gait.speed = got < .05 ? 0 : got; stride(dt, w.running, water); P.moving = got > .15 ? (w.running ? 2 : 1) : 0;
    const h = P.crouch ? LOW : TALL; height += clamp(h - height, -dt * 3.2, dt * 2.6); idleEyes(dt, mag);
  }
  const ground = () => (pos.x * pos.x + pos.z * pos.z < 14 ? 7.2 : ctx.sys.physics?.terrain?.(pos.x, pos.z) ?? 7.2);
  function stand(ph) { return !ph?.overlap || ph.overlap(pos.x, pos.y, pos.z, R * .9, TALL) < .03; }
  function land() { const v = fallV; if (v < 1.2) return; landMsg.v = v; bus.emit('player:land', landMsg); view.land(v); footfall(1, true); if (P.inWater > .8) return; if (v > 7.6) { ctx.sys.audio?.play?.('hit_body', { gain: .8 }); api.damage(Math.round((v - 7.6) * 11)); } }
  function rescue(ph, dt, mag) { // never inside a wall, never under the world
    if (pos.y < -24) { if (S.mode !== 'title') api.caught('sea'); pos.copy(safe); vy = 0; return; } if (!ph?.overlap || tick % 12) return; const inside = ph.overlap(pos.x, pos.y, pos.z, R * .7, height * .96);
    if (inside > .06) { if ((blocked += 12 * dt) > .7) { for (let r = .2; r < 2.2; r += .2) for (let k = 0; k < 12; k++) { const x = pos.x + Math.cos(k * .5236) * r, z = pos.z + Math.sin(k * .5236) * r; if (ph.overlap(x, pos.y, z, R, height * .96) < .01) { pos.x = x; pos.z = z; blocked = 0; return; } } pos.copy(safe); blocked = 0; } } else { blocked = 0; if (out.grounded && !swim) safe.copy(pos); }
  }
  function afloat(dt) { // deep water: cold, and it pulls outward
    const t = S.tide, r = Math.hypot(pos.x, pos.z) || 1, pull = .12 + .3 * (t.pull || 0) + .02 * S.weather.wind; vel.x += pos.x / r * pull * dt; vel.z += pos.z / r * pull * dt; P.wet = 1; P.cold = Math.min(100, P.cold + dt * 3.2); if (deep > 6 && tick % 60 === 0) { P.hp = Math.max(0, P.hp - 4); if (P.hp <= 0) api.caught('sea'); } if (deep > 34) api.caught('sea');
  }
  function blow(dt, ph) { // wind: real on the balcony, a lean in the open
    const e = ph?.windAt ? ph.windAt(pos, wind) : 0, s = Math.hypot(wind.x, wind.z); if (tick % 12 === 0) { let c = 1 - e; if (e > 0 && s > 5) { t1.set(-wind.x / s, .05, -wind.z / s); if (ph.ray(t2.set(pos.x, pos.y + 1.1, pos.z), t1, 7, rayOut)) c = .85 - .6 * sm(1, 7, rayOut.dist); } P.lee += (c - P.lee) * .35; }
    const high = pos.y > 27 && pos.x * pos.x + pos.z * pos.z > 6, f = Math.max(0, s - 9) * (high ? .062 : .016) * (1 - P.lee) * (P.crouch ? .45 : 1) * (S.mode === 'dawn' ? .5 : 1); if (s > 0 && f > 0) { shove.x += (wind.x / s * f - shove.x) * Math.min(1, dt * 3) * (Math.abs(shove.x) < f ? 1 : 0); shove.z += (wind.z / s * f - shove.z) * Math.min(1, dt * 3) * (Math.abs(shove.z) < f ? 1 : 0); } P.windPush = f;
  }

  // ---- feet
  function stride(dt, running, water) {
    const v = gait.speed, want = P.carry === 'body' ? .55 : P.crouch ? .5 : v < 2 ? .5 + v * .17 : v < 3.6 ? .84 + (v - 2) * .28 : 1.29 + (v - 3.6) * .22; gait.stride += ((P.stairs ? .62 : want) - gait.stride) * Math.min(1, dt * 6); gait.running = running;
    if (!out.grounded || swim) { gait.idle += dt; return; } if (v < .12) { gait.idle += dt; if (gait.idle > .25) { const r = gait.phase % .5; if (r > .02 && r < .48) { gait.phase = (gait.phase + dt * 1.4) % 1; } } return; } gait.idle = 0;
    const p0 = gait.phase; gait.phase += v * dt / (gait.stride * 2); if (p0 < .5 && gait.phase >= .5) footfall(1, false, running, water); if (gait.phase >= 1) { gait.phase -= 1; footfall(-1, false, running, water); }
  }
  function footfall(side, heavy, running, water) { // side -1 left, 1 right
    gait.side = side; gait.n++; const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw), v = gait.speed, fx = vel.x / (v || 1) * gait.stride * .28, fz = vel.z / (v || 1) * gait.stride * .28, x = pos.x + cy * .1 * side + fx, z = pos.z + sy * .1 * side + fz, s = ctx.sys.sand, m = stepMsg;
    m.surface = P.inWater > .12 ? 'water' : P.surface; m.wet = P.room !== 'outside' ? P.wet * .4 : P.surface === 'sand' ? s?.wetness?.(x, z) ?? S.weather.wet : S.weather.wet; m.pos.set(x, pos.y, z); m.run = !!running; m.side = side; m.heavy = heavy ? 1 : 0; m.depth = P.inWater; m.foot = side < 0 ? 'L' : 'R'; m.yaw = v > .1 ? Math.atan2(vel.x, -vel.z) : P.yaw; bus.emit('step', m); /* sand.js presses the print from this */
    if (P.inWater > .05) ctx.sys.ocean?.splash?.(x, z, Math.min(.6, .12 + v * .08)); view.step(side, running);
  }

  // ---- what the night does to him
  function senses(dt) {
    room(false); const w = S.weather, outside = P.room === 'outside' || P.room === 'balcony', ph = ctx.sys.physics, water = ph?.waterAt ? ph.waterAt(pos.x, pos.z, pos.y) : -99; P.inWater = P.boat ? 0 : Math.max(0, water - pos.y); if (P.caught > 0) P.inWater = Math.max(P.inWater, caught.info.under * 1.8);
    const wetTo = P.inWater > .9 ? 1 : P.inWater > .2 ? .6 : outside ? Math.min(1, w.rain * 1.3 + w.fog * .15 + w.hail * .2) : 0; P.wet += (wetTo - P.wet) * (1 - Math.exp(-dt * (wetTo > P.wet ? (P.inWater > .9 ? 1.5 : .035 * (P.coat ? .6 : 1.4)) : P.room === 'kitchen' ? .02 : outside ? .002 : .006)));
    const jumper = !!S.run.upgrades.jumper, air = outside ? w.temp - Math.min(8, w.wind * .28) * (1 - P.lee) : P.room === 'kitchen' ? 21 : P.room === 'cellar' ? 22 : 11, loss = Math.max(0, 12 - air) / 12 * (P.coat ? .2 : jumper ? .22 : 1) * (1 + P.wet * 1.4) * (P.moving ? .7 : 1.15); P.cold = clamp(P.cold + (loss * .55 - Math.max(0, air - 9) * .11 - (P.moving === 2 ? .25 : .03)) * dt, 0, 100); if (!jumper && S.mode === 'night' && tick % (outside && !P.coat ? 240 : P.cold > 92 ? 120 : 1e9) === 0) api.damage(1);   // out there without the coat: one every four seconds
    P.fear = Math.max(0, P.fear - dt * (P.fear > 60 ? 1.6 : 1.1)); nerves.shake = Math.max(0, nerves.shake - dt * 1.5); shelter();
  }
  let hearth = null, hearthT = 0; // Ward's cottage: crouched by the cold fireplace, no light, for twenty seconds
  function shelter() { if (tick % 15) return; if (!hearth) { hearth = new V3(); if (!ctx.sys.places?.anchor?.('cottage.hearth', hearth) && !ctx.sys.places?.anchor?.('cottage.seat', hearth)) hearth.set(ctx.map.PLACES.cottage[0], ctx.map.PLACES.cottage[2], ctx.map.PLACES.cottage[1] - 2); } const on = P.crouch && !P.flash && Math.hypot(pos.x - hearth.x, pos.z - hearth.z) < 1.9 && Math.abs(pos.y - hearth.y) < 2; hearthT = on ? hearthT + .25 : Math.max(0, hearthT - .1); P.sheltered = on && hearthT < 20; if (on && hearthT >= 20 && hearthT < 20.3) bus.emit('cottage:company'); }
  function idleEyes(dt, mag) { // 40 seconds of nothing and the lids come down. A little sooner each night. Nobody explains it.
    const busy = mag > .05 || I.use || I.fire || P.carry || S.lamp.beam.held || S.menu || (ctx.sys.interact?.progress || 0) > 0 || S.enemies.length > 2; if (busy || S.mode !== 'night') { stillFor = busy ? 0 : stillFor; } else stillFor += dt; const t0 = 40 - 4 * (S.run.night - 1); P.tired = stillFor > t0 ? Math.min(1, P.tired + dt / 11) : Math.max(0, P.tired - dt * 2.4); api.stillFor = stillFor;
  }
  function room(force) { if (!force && tick % 6) return; const t = ctx.sys.tower, r = (t?.roomAt ? t.roomAt(pos) : null) || (t ? null : plainRoom()) || 'outside'; P.room = r === 'outside' ? ctx.sys.places?.roomAt?.(pos) || 'outside' : r; if (P.room !== lastRoom) { lastRoom = P.room; bus.emit('player:room', { room: P.room }); } }
  function plainRoom() { const L = ctx.map.ROOMS, r = Math.hypot(pos.x, pos.z); if (r > 3.8) return null; for (let i = L.length - 1; i >= 0; i--) if (pos.y > L[i].y - .4) return r < L[i].r + .2 ? L[i].id : null; return null; }
  function write() { P.x = pos.x; P.y = pos.y; P.z = pos.z; P.vx = vel.x; P.vy = vy; P.vz = vel.z; P.grounded = out.grounded; P.eye = view.eyeHeight; }
  return api;
}
