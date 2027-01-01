// Everything the keeper does with his hands for the light: wheel, glass, bulbs, fuses, fuel, engine, winch, shaft mirrors.
// Positions ask the tower and the shed for a named anchor first, and fall back to sensible spots from the map.
import { makeSpots, anchorPos, setCarry, note } from './lamp-spots.js';
import { LAMP } from './lamp-rules.js';
import { PLACES, TOP, LOW_TIDE } from '../core/map.js';
const ROOM = { kitchen: TOP, workshop: TOP + 3.6, service: TOP + 18, lamp: TOP + 21.6 }, SHED = PLACES.shed;
export const MAX_LOOSE = 6, ROPE = [-.98, TOP + 21.72, 1.02];      // the bought rope: a coil by the shaft in the lamp room

export function makeJobs(ctx, beam, api) {
  const S = ctx.state, L = S.lamp, P = S.player, add = makeSpots(ctx).add, bus = ctx.bus;
  const tower = (n, x, y, z) => anchorPos(ctx, 'tower', n, x, y, z), places = (n, x, y, z) => anchorPos(ctx, 'places', n, x, y, z);
  const shed = (n, dx, dy, dz) => places(n, SHED[0] + dx, SHED[2] + dy, SHED[1] + dz);
  const snd = (name, pos, o) => ctx.sys.audio?.play?.(name, { pos, ...o });
  const free = () => !P.carry, at = new ctx.THREE.Vector3();
  const inLamp = () => P.y > ROOM.lamp - .6;

  // ---- lamp room
  const sw = tower(['lamp.switch', 'switch', 'bigSwitch'], -1.7, ROOM.lamp + 1.35, 1.6);
  add({ id: 'lamp.on', pos: sw, label: 'Throw the big switch', when: () => !L.on, use: () => api.setOn(true) });
  add({ id: 'lamp.off', pos: sw, label: 'Turn the lamp off', hold: 1.5, when: () => L.on, use: () => api.setOn(false) });
  // the wheel runs right round the lens: you can take it from any side
  const wheel = (out) => { const d = Math.hypot(P.x, P.z) || 1; return out.set(P.x / d * 1.05, ROOM.lamp + 1.1, P.z / d * 1.05); };
  add({ id: 'lamp.wheel', pos: wheel, radius: 1.9, label: 'Take the wheel', when: () => inLamp() && !L.beam.held && !L.beam.shaft && free(), use: () => api.grab(true) });
  add({ id: 'lamp.release', pos: wheel, radius: 2.4, needLook: false, label: 'Let go of the wheel', when: () => L.beam.held, use: () => api.grab(false) });
  for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; add({ id: 'pane.' + i, pos: tower('pane.' + i, Math.sin(a) * 2.6, ROOM.lamp + 1.5, -Math.cos(a) * 2.6), radius: 1.7, label: 'Wipe the glass', hold: LAMP.paneTime, when: () => L.panes[i] > .05 && free() && !L.beam.held, use: () => api.wipe(i) }); }
  add({ id: 'lamp.bulb', pos: tower(['lamp.bulb', 'bulb'], .7, ROOM.lamp + 1.7, .7), radius: 2, label: 'Change the burnt bulb', hold: LAMP.bulbTime, when: () => L.spare > 0 && dead() >= 0 && !L.beam.held, use: () => api.changeBulb() });
  const dead = () => L.bulbs[0] ? L.bulbs[1] ? L.bulbs[2] ? -1 : 2 : 1 : 0;
  // the weight shaft
  const hole = tower(['lamp.shaft', 'shaft.lamp'], -.9, ROOM.lamp + .9, -.9);
  add({ id: 'lamp.shaft', pos: hole, label: 'Tip the beam down the shaft', hold: .5, when: () => S.run.night === 5 && !L.beam.shaft && beam.shaftReady() && !L.beam.held, use: () => beam.shaft(true) });
  add({ id: 'lamp.shaft.fire', pos: hole, radius: 2.2, needLook: false, label: 'Throw the light', when: () => L.beam.shaft === 'down', use: () => beam.fire() });
  add({ id: 'lamp.shaft.up', pos: wheel, radius: 1.5, label: 'Swing the lens back up', when: () => !!L.beam.shaft && inLamp(), use: () => beam.shaft(false) });

  // ---- service room
  add({ id: 'fuse.reset', pos: tower(['service.fusebox', 'fusebox', 'fuses'], 2.3, ROOM.service + 1.5, -.9), label: 'Reset the fuses', hold: LAMP.fuseTime, when: () => L.breaker || L.fuses < LAMP.fuses, use: () => api.resetFuses() });
  const hand = tower(['service.handtank', 'handtank', 'handTank'], -2.2, ROOM.service + 1.1, .9);
  const atService = () => L.winch.at === 'service' && L.winch.L > 0;
  add({ id: 'hand.pour', pos: hand, label: 'Fill the hand tank', hold: LAMP.pourTime, when: () => S.run.night !== 4 && L.hand < LAMP.hand - .5 && (P.carry === 'can' || (free() && atService())), use: () => {
    const fromCan = P.carry === 'can', have = fromCan ? L.canL : L.winch.L, n = Math.min(have, LAMP.hand - L.hand); L.hand += n;
    if (fromCan) { L.canL = have - n; if (L.canL < .5) { L.canL = 0; setCarry(ctx, null); } } else { L.winch.L = have - n; if (L.winch.L < .5) { L.winch.L = 0; L.winch.at = 'none'; } }
    snd('pour', hand(at)); } });
  add({ id: 'hand.open', pos: hand, label: 'Open the hand feed', when: () => !L.handOn && L.hand > 0 && (L.fault || !L.gen || L.fuel < LAMP.fuelLow) && P.carry !== 'can', use: () => api.handFeed(true) });
  add({ id: 'hand.close', pos: hand, label: 'Shut the hand feed', when: () => L.handOn, use: () => api.handFeed(false) });
  const hook = tower(['kitchen.winch', 'winch.kitchen'], .9, ROOM.kitchen + 1.2, 0), crank = tower(['service.winch', 'winch.service', 'winch'], .9, ROOM.service + 1.1, .3);
  add({ id: 'winch.hook', pos: hook, label: 'Hook the can on the winch', hold: 1, when: () => P.carry === 'can' && L.winch.at === 'none', use: () => { L.winch.at = 'kitchen'; L.winch.L = L.canL; L.canL = 0; setCarry(ctx, null); snd('chain', hook(at)); } });
  add({ id: 'winch.up', pos: crank, label: 'Wind the winch', hold: 6, when: () => L.winch.at === 'kitchen', use: () => { L.winch.at = 'service'; snd('winch', crank(at)); } });
  add({ id: 'winch.unhook', pos: hook, label: 'Take the can back', when: () => free() && L.winch.at === 'kitchen', use: () => { L.canL = L.winch.L; L.winch.L = 0; L.winch.at = 'none'; setCarry(ctx, 'can'); } });
  // fast rope, if bought: lamp room to kitchen in 6 s, down only. The coil on the floor beside the shaft is drawn by lamp-props.js
  add({ id: 'rope.down', pos: (o) => o.set(...ROPE), radius: 1.9, label: 'Go down the rope', hold: .4, when: () => !!S.run.upgrades.rope && !P.carry && !L.beam.held && !L.beam.shaft, use: () => {
    ctx.sys.player?.freeze?.(true); ctx.sys.render?.fade?.(1, .5); snd('rope', hook(at)); L.roping = true;
    ctx.after(6, () => { L.roping = false; if (ctx.sys.player?.teleport) ctx.sys.player.teleport(.9, ROOM.kitchen, .9, Math.PI); else { P.x = .9; P.y = ROOM.kitchen; P.z = .9; P.room = 'kitchen'; } ctx.sys.player?.freeze?.(false); ctx.sys.render?.fade?.(0, .4); }); } });

  // ---- generator shed
  const stock = () => L.cans > 0, tank = shed(['shed.tank', 'tank', 'shed.funnel'], -1.4, .9, 1.2), cans = shed(['shed.cans', 'cans'], -1.9, .5, -1.1), engine = shed(['shed.engine', 'engine', 'generator'], .6, .8, 0), starter = shed(['shed.starter', 'starter'], .6, .9, -.9);
  add({ id: 'shed.pour', pos: tank, label: 'Pour the fuel in', hold: LAMP.pourTime, when: () => L.fuelMax - L.fuel > 1 && (P.carry === 'can' || (free() && stock())), use: () => { api.pour(); snd('pour', tank(at)); } });
  add({ id: 'can.take', pos: cans, label: 'Take a can', hold: .5, when: () => free() && stock(), use: () => { L.canL = takeCan(); setCarry(ctx, 'can'); snd('can', cans(at)); } });
  add({ id: 'can.back', pos: cans, label: 'Put the can back', when: () => P.carry === 'can', use: () => { putCan(L.canL); L.canL = 0; setCarry(ctx, null); snd('can', cans(at)); } });
  add({ id: 'gen.start', pos: starter, label: 'Pull the starter', hold: LAMP.tugTime, when: () => !L.gen && L.fuel > 0 && free(), use: () => { L.tugs++; snd('starter', starter(at)); bus.emit('gen:tug', { n: L.tugs }); if (L.tugs >= LAMP.tugs) { L.tugs = 0; L.gen = true; snd('gen_start', engine(at)); bus.emit('gen:start'); } } });
  add({ id: 'gen.fix', pos: engine, label: 'Hold the engine steady', hold: LAMP.faultHold, when: () => L.fault && L.fix.stage === 0 && L.gen && free(), use: () => { L.fix.stage = 1; L.fix.hits = 0; L.fix.t = 0; } });
  add({ id: 'gen.beat', pos: engine, label: 'Tap on the beat', when: () => L.fault && L.fix.stage === 1, use: () => api.tap() });

  // ---- a can set down anywhere, or a drum from the boat
  const feet = (out) => out.set(P.x + Math.sin(P.yaw) * .8, P.y + .15, P.z - Math.cos(P.yaw) * .8);
  add({ id: 'can.drop', pos: feet, radius: 1.5, label: 'Put the can down', when: () => P.carry === 'can' && L.loose.length < MAX_LOOSE, use: () => api.dropCan() });
  const near = () => { let b = -1, d = 2.2 * 2.2; for (let i = 0; i < L.loose.length; i++) { const c = L.loose[i], q = (c.x - P.x) ** 2 + (c.z - P.z) ** 2 + (c.y - P.y) ** 2; if (q < d) { d = q; b = i; } } return b; };
  add({ id: 'can.pick', pos: (out) => { const c = L.loose[near()]; return c ? out.set(c.x, c.y + .35, c.z) : out.set(0, -99, 0); }, label: 'Pick up the can', when: () => free() && near() >= 0, use: () => { const c = L.loose.splice(near(), 1)[0]; L.canL = c.L; setCarry(ctx, 'can'); snd('can', at.set(c.x, c.y, c.z)); } });
  // the derrick: wound up empty at 5 am it brings a can with a 1962 label
  add({ id: 'derrick.can', pos: places(['derrick.winch', 'derrick'], PLACES.derrick[0], PLACES.derrick[2] + 1, PLACES.derrick[1]), label: 'Wind the basket up', hold: 5, when: () => free() && !L.derrick && S.run.night !== 4 && S.clock.h >= 7 && S.clock.h < 7.6, use: () => { L.derrick = true; L.canL = LAMP.can; setCarry(ctx, 'can'); note(ctx, 'The basket comes up with a can in it. The label says 1962.'); } });

  // ---- shaft mirrors: one part each from the workshop vice, the wreck and the Throat
  const M = S.run, ok = (t) => !S.run.mirrorParts[t] && !S.run.mirrors[PART[t]], lowTide = () => { const w = LOW_TIDE[S.run.night]; return !!w && S.clock.h >= w[0] && S.clock.h < w[1]; };
  const part = (t, text) => { S.run.mirrorParts[t] = true; note(ctx, text); bus.emit('mirror:part', { from: t }); };
  add({ id: 'work.vice', pos: tower(['workshop.vice', 'vice'], -2.6, ROOM.workshop + 1, .6), label: 'Free the brass from the vice', hold: 2, when: () => ok('vice'), use: () => part('vice', 'A brass mirror arm. It fits something in the shaft.') });
  add({ id: 'throat.mirror', pos: places(['throat.mirror', 'throat.end'], PLACES.throat[0], PLACES.throat[2] + .6, PLACES.throat[1] + 6), label: 'Take the brass mirror', hold: 1, when: () => ok('throat') && S.run.night >= 2 && lowTide(), use: () => part('throat', 'A brass mirror, polished by something patient.') });
  add({ id: 'wreck.mirror', pos: anchorPos(ctx, 'wreck', ['mirror', 'wreck.mirror'], PLACES.wreck[0], 3, PLACES.wreck[1]), label: 'Take the brass mirror', hold: 1, when: () => ok('wreck') && S.run.night === 4, use: () => part('wreck', 'A brass mirror, cold and very clean.') });
  const waiting = () => { for (const t in PART) if (S.run.mirrorParts[t] && !S.run.mirrors[PART[t]]) return t; return null; };
  add({ id: 'work.mirrors', pos: tower(['workshop.bench', 'bench', 'workbench'], -2.5, ROOM.workshop + 1, -.6), label: 'Mend a shaft mirror', hold: 6, when: () => !!waiting(), use: () => { const t = waiting(), f = PART[t]; S.run.mirrors[f] = true; note(ctx, `The ${f} mirror is mended.`); bus.emit('mirror:fixed', { floor: f }); } });

  // stock of cans in the shed. L.cans is how many, L.canStock what is in each.
  function takeCan() { let b = 0; for (let i = 1; i < L.cans; i++) if (L.canStock[i] < L.canStock[b]) b = i; const v = L.canStock[b]; for (let i = b; i < L.cans - 1; i++) L.canStock[i] = L.canStock[i + 1]; L.cans--; L.canStock[L.cans] = 0; return v; }   // part-full ones go first
  function putCan(v) { if (v > .5 && L.cans < L.canStock.length) L.canStock[L.cans++] = v; }
  return { takeCan, putCan, dead };
}
export const PART = { vice: 'workshop', wreck: 'bunk', throat: 'service' };
