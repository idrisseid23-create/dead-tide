// The lamp: fuel, glass, bulbs, engine, fuses, and the beam. Owns state.lamp.
//
// API (beside the contract's beamHits and beamOnDeep):
//   beamHits(pos, radius) 0..1 x level      beamOnDeep() 0..1          aim(yaw,pitch) / aimAt(x,y,z) turn there at wheel speed, then stop
//   lensHits(x,z) 0..1 x level: what the glass does to someone standing in the lamp room, by which way the lens is turned (Crowe)
//   lock(on)  grab(on)  setOn(on)           handFeed(on)  pour()  wipe(pane)  changeBulb()  breakBulb()  fault()  tap()
//   blow(n) lightning in the tower: n fuses go (once, on Night 3)
//   tripFuse() -> fuses left (the Passenger uses this; at 0 the lamp is out until someone resets them)   trip() all at once   resetFuses()
//   lose20() the light loses a fifth, in a way you can mend (also on 'player:rescued')      addCan(litres) one more can in the shed      dropCan()
//   climb -> { mode, speed, every, breakGlass } what the dead do at this light (see lamp-rules.js CLIMB)
//   shaft(on)  fireShaft(floor?)            snapshot() / restore(o) for the night checkpoint
// Extra state.lamp fields: cap (highest level allowed, 1), handOn, fuses 0..4, winch{at,L}, loose[] cans lying about {x,y,z,L}, fix{stage,hits,t},
//   tugs, shown (level smoothed for the eye, with flicker), mirrorUsed{}, and the beam fields listed in lamp-beam.js.
// Extra events: beam:mirror{on} beam:shaft{on,floor,miss} gen:beat gen:tug{n} gen:start gen:stop gen:fixed mirror:part{from} mirror:fixed{floor} lamp:fuse{left}
import { LAMP, lightLevel, climbRule, nightFuel, dirtLoss } from './lamp-rules.js';
import { makeBeam } from './lamp-beam.js';
import { makeJobs } from './lamp-jobs.js';
import { makeProps } from './lamp-props.js';
import { setCarry } from './lamp-spots.js';
// Engine faults come between the pushes, never on top of one (game hours)
const FAULT = { 2: [[2.7, 5], [6.5, 7.2]], 3: [[2.2, 2.7], [4.2, 7]], 4: [[1.9, 2.4]], 5: [[1.1, 1.9]] };
const BLOWN = [1.5, 1.9];      // Night 3: lightning finds the tower, and two of the four fuses go
const NIGHT_KEYS = ['fuseAt', 'on', 'level', 'bulbs', 'spare', 'fuel', 'fuelMax', 'cans', 'hand', 'handOn', 'fault', 'gen', 'breaker', 'fuses', 'winch', 'loose', 'mirrorUsed', 'derrick', 'canL', 'canStock', 'tugs', 'bulbAt', 'bulbClock', 'faultAt'];

export default function create(ctx) {
  const S = ctx.state, L = S.lamp, bus = ctx.bus;
  Object.assign(L, { cap: 1, handOn: false, fuses: LAMP.fuses, winch: { at: 'none', L: 0 }, loose: [], fix: { stage: 0, hits: 0, t: 0 }, tugs: 0, shown: 0, mirrorUsed: {}, derrick: false, canL: 0, canStock: [25, 25, 25, 0, 0, 0, 0, 0, 0, 0, 0, 0], roping: false, bulbAt: 4, bulbClock: 0, faultAt: [], fuseAt: 99 });
  const beam = makeBeam(ctx); let jobs, props, lastPct = -1, low = false, wasLit = false;

  const api = {
    async init() { jobs = makeJobs(ctx, beam, api); if (ctx.renderer) { props = makeProps(ctx); await props.init(); } api.reset(); },
    reset() {
      if (S.player.carry === 'can') setCarry(ctx, null);
      const u = S.run.upgrades, it = S.run.items, n = nightFuel(S.run.night, u.bigTank), rng = ctx.rng;
      L.fuelMax = n.max; L.fuel = n.fuel; L.hand = n.hand; L.handOn = false; L.canL = 0; L.canStock.fill(0); L.cans = 0; L.loose.length = 0;
      if (!n.bought) it.cans = 0;                              // Pell took back what he could
      for (let i = 0; i < n.cans + (it.cans || 0); i++) jobs?.putCan(LAMP.can);
      L.freeCans = n.cans;
      L.panes.fill(0); L.bulbs[0] = L.bulbs[1] = L.bulbs[2] = 1; L.spare = (S.run.flags.noSpares ? 0 : 2) + (it.bulbs || 0);
      L.fault = false; L.fix.stage = 0; L.gen = true; L.on = true; L.breaker = false; L.fuses = LAMP.fuses; L.tugs = 0; L.winch.at = 'none'; L.winch.L = 0; L.mirrorUsed = {}; L.derrick = false; L.roping = false;
      L.bulbClock = 0; L.bulbAt = nextBulb(); L.faultAt.length = 0;
      // about one engine fault a night from Night 2, never in the first hour, never while Night 4's lamp is meant to be off
      const W = FAULT[S.run.night]; if (W) { const w = rng.pick ? rng.pick(W) : W[rng.int(0, W.length - 1)]; L.faultAt.push(rng.range(w[0], w[1])); if (w === W[0] && W.length > 1 && rng.chance(.25)) L.faultAt.push(rng.range(W[1][0], W[1][1])); }
      L.fuseAt = S.run.night === 3 ? BLOWN[0] + (BLOWN[1] - BLOWN[0]) * ((S.run.seed >>> 5) % 97) / 97 : 99;
      beam.reset(); L.level = lightLevel(L); L.shown = L.level; lastPct = -1; low = false; wasLit = L.level > 0;
    },
    fixed(dt) {
      const night = S.clock.running, dh = night ? dt * S.clock.rate : 0;
      if (dh) wear(dh);
      if (L.fix.stage === 1) beatStep(dt);
      if (L.beam.held) { const far = Math.hypot(S.player.x, S.player.z) > 3.3 || S.player.y < 28; if (far || S.player.carry) api.grab(false); }
      if (S.input.lockPressed && (L.beam.held || L.beam.locked) && S.player.y > 28) api.lock(!L.beam.locked);
      beam.step(dt);
      const v = L.level = lightLevel(L), lit = v > 0;
      if (lit !== wasLit) { wasLit = lit; bus.emit(lit ? 'lamp:on' : 'lamp:off'); }
      const pct = Math.round(v * 100); if (pct !== lastPct) { lastPct = pct; bus.emit('lamp:level', { v }); }
      // what the eye sees: quick to die, slow to warm, and it stutters when the light is weak
      const sick = v > 0 && v < .6 ? (.6 - v) * .35 * (Math.sin(ctx.time.now * 31) * Math.sin(ctx.time.now * 7.3) > .55 ? 1 : 0) : 0;
      L.shown += (Math.max(0, v - sick) - L.shown) * Math.min(1, dt * (v > L.shown ? 2.4 : 9));
    },
    update(dt) { props?.update(dt); },

    // ---- the contract
    beamHits: (pos, r) => beam.hits(pos, r),
    beamOnDeep: () => beam.onDeep(),
    lensHits: (x, z) => beam.lens(x, z),
    get climb() { return climbRule(L.level, S.run.night, L.on); },
    get dirtLoss() { return dirtLoss(L.panes); },

    // ---- beam
    aim: (y, p) => beam.aim(y, p), aimAt: (x, y, z) => beam.aimAt(x, y, z), get settled() { return beam.settled; },
    grab(on) { if (L.beam.held === on) return; L.beam.held = on; if (on) L.beam.locked = false; ctx.sys.body?.hold?.(on ? 'wheel' : null); bus.emit('beam:held', { on }); },
    lock(on) { L.beam.locked = on; if (on) beam.cmd.on = false; ctx.sys.audio?.play?.('click', { gain: .8 }); bus.emit('beam:lock', { on }); },
    shaft: (on) => beam.shaft(on), fireShaft: (f) => beam.fire(f),

    // ---- power
    setOn(on) { if (L.on === on) return; L.on = on; ctx.sys.audio?.play?.('switch'); },
    tripFuse() { if (L.fuses > 0) L.fuses--; if (L.fuses === 0) L.breaker = true; bus.emit('lamp:fuse', { left: L.fuses }); return L.fuses; },
    blow(n = 2) { // struck. The glass holds, the fuses do not
      const b = (S.run.seed % 628) / 100, p = new ctx.THREE.Vector3(.9, 26.6, 2.3); ctx.sys.weather?.strike?.(0, b, { tower: true }); for (let i = 0; i < n; i++) ctx.after(.12 + i * .5, () => { api.tripFuse(); ctx.sys.audio?.play?.('switch', { pos: p, gain: 1, rate: .7 }); ctx.sys.particles?.burst?.('sparks', p, { n: 14 }); });
      ctx.after(1.6, () => bus.emit('sound:key', { text: 'two sharp cracks from the room below the lamp' }));
    },
    trip() { L.breaker = true; bus.emit('lamp:fuse', { left: 0 }); },
    resetFuses() { L.breaker = false; L.fuses = LAMP.fuses; bus.emit('lamp:fuse', { left: L.fuses }); },
    fault() { if (L.fault || !L.gen) return false; L.fault = true; L.fix.stage = 0; bus.emit('gen:fault'); return true; },
    tap() { // the engine thumps every 0.9 s. Within 0.2 s of a thump counts, anything else loses one.
      const f = L.fix; if (f.stage !== 1) return false; const off = Math.min(f.t, LAMP.beat - f.t), hit = off <= LAMP.beatSlack;
      f.hits = hit ? f.hits + 1 : Math.max(0, f.hits - 1); ctx.sys.audio?.play?.(hit ? 'tick' : 'creak'); ctx.sys.body?.swing?.();
      if (f.hits >= LAMP.faultBeats) { f.stage = 0; f.hits = 0; L.fault = false; bus.emit('gen:fixed'); } return hit;
    },
    handFeed(on) { L.handOn = on && L.hand > 0; },

    // ---- glass, bulbs, fuel
    wipe(i) { L.panes[i] = 0; ctx.sys.audio?.play?.('wipe'); },
    changeBulb() { const i = jobs.dead(); if (i < 0 || L.spare < 1) return false; L.spare--; if (S.run.items.bulbs > 0 && L.spare < S.run.items.bulbs) S.run.items.bulbs--; L.bulbs[i] = 1; ctx.sys.audio?.play?.('bulb_screw'); bus.emit('bulb:in', { i }); return true; },
    breakBulb() { let i = ctx.rng.int(0, 2); for (let k = 0; k < 3; k++, i = (i + 1) % 3) if (L.bulbs[i]) { L.bulbs[i] = 0; bus.emit('bulb:out', { i }); return i; } return -1; },
    lose20() { if (api.breakBulb() < 0) for (let i = 0; i < 8; i++) L.panes[i] = Math.min(1, L.panes[i] + .5); },
    pour() { // from the can in hand, else from the shed's stock. What does not fit stays in the can.
      const held = S.player.carry === 'can', have = held ? L.canL : jobs.takeCan(), n = Math.min(have, L.fuelMax - L.fuel); L.fuel += n; low = L.fuel < LAMP.fuelLow;
      if (held) { L.canL = have - n; if (L.canL < .5) { L.canL = 0; setCarry(ctx, null); } } else jobs.putCan(have - n);
      bus.emit('fuel:poured', { n }); return n;
    },
    addCan(v = LAMP.can) { jobs.putCan(v); },
    dropCan() { const P = S.player; if (P.carry !== 'can') return; L.loose.push({ x: P.x + Math.sin(P.yaw) * .7, y: P.y, z: P.z - Math.cos(P.yaw) * .7, L: L.canL }); L.canL = 0; setCarry(ctx, null); bus.emit('can:drop'); },

    snapshot() { const o = { panes: Array.from(L.panes), beam: { yaw: L.beam.yaw, pitch: L.beam.pitch, locked: L.beam.locked } }; for (const k of NIGHT_KEYS) o[k] = structuredClone(L[k]); return o; },
    restore(o) { if (!o) return; for (const k of NIGHT_KEYS) if (k in o) L[k] = structuredClone(o[k]); L.panes.set(o.panes); Object.assign(L.beam, o.beam); beam.derive(); },
  };

  const nextBulb = () => ctx.rng.range(LAMP.bulbEvery[0], LAMP.bulbEvery[1]) * (S.run.upgrades.toughBulbs ? 2 : 1) * (S.run.items.blanket ? 1.1 : 1);
  function wear(dh) {
    // dirt: 4% of the light a game hour, twice that in a storm, less with wax
    const rate = (S.weather.storm > .5 ? LAMP.dirtStorm : LAMP.dirtPerHour) * (S.run.upgrades.wax ? LAMP.wax : 1) / LAMP.dirtMax * dh;
    for (let i = 0; i < 8; i++) L.panes[i] = Math.min(1, L.panes[i] + rate);
    if (!L.on) return;
    if (L.handOn) { L.hand -= LAMP.fuelPerHour * dh; if (L.hand <= 0) { L.hand = 0; L.handOn = false; } }
    else if (L.gen && !L.breaker) {
      L.fuel -= LAMP.fuelPerHour * dh;
      if (L.fuel <= 0) { L.fuel = 0; L.gen = false; L.tugs = 0; bus.emit('gen:stop'); }
      if (L.fuel < LAMP.fuelLow && !low) { low = true; bus.emit('fuel:low'); } else if (L.fuel >= LAMP.fuelLow) low = false;
    }
    if (L.level > 0) { L.bulbClock += dh; if (L.bulbClock >= L.bulbAt) { L.bulbClock = 0; L.bulbAt = nextBulb(); api.breakBulb(); } }
    if (S.clock.h >= L.fuseAt && L.fuses === LAMP.fuses && !L.breaker) { const late = S.clock.h > L.fuseAt + .5; L.fuseAt = 99; if (!late) api.blow(2); }
    if (L.faultAt.length && S.clock.h >= L.faultAt[0]) { L.faultAt.shift(); api.fault(); }
  }
  function beatStep(dt) { const f = L.fix; f.t += dt; if (f.t >= LAMP.beat) { f.t -= LAMP.beat; bus.emit('gen:beat'); } }
  // the sea gave you back, and it took a fifth of the light for it
  bus.on('player:rescued', () => api.lose20());
  // bought cans and bulbs that were not used carry over to the next night
  bus.on('night:end', () => { const left = L.cans + L.loose.length; S.run.items.cans = Math.max(0, Math.min(S.run.items.cans || 0, left)); });
  return api;
}
