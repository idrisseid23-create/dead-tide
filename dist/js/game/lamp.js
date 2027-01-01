import {
  anchorPos,
  makeSpots,
  note,
  setCarry
} from "../core/part-KDRHLFE6.js";
import {
  LAMP_Y,
  LOW_TIDE,
  MIRROR_FLOORS,
  PLACES,
  ROOMS,
  TOP,
  outerRadius
} from "../core/part-QM752ERP.js";
import "../core/part-M3WFDSJA.js";

// js/game/lamp-rules.js
var LAMP = {
  panes: 8,
  paneTime: 3,
  dirtPerHour: 0.04,
  dirtStorm: 0.08,
  dirtMax: 0.4,
  wax: 0.6,
  bulbs: 3,
  bulbCost: 0.2,
  bulbTime: 5,
  bulbEvery: [2.8, 5.2],
  // game hours of light between burnt bulbs, about 4 on average
  faultCost: 0.3,
  faultHold: 5,
  faultBeats: 4,
  beat: 0.9,
  beatSlack: 0.2,
  // hold 5 s, then 4 taps on the beat: about 10 s in all
  fuelPerHour: 10,
  fuelLow: 10,
  fuelLowCost: 0.06,
  tank: 50,
  bigTank: 75,
  can: 25,
  pourTime: 6,
  tugs: 3,
  tugTime: 1.33,
  hand: 10,
  fuses: 4,
  fuseCost: 0.25,
  fuseTime: 3,
  turn: 60,
  turnGeared: 90
  // degrees a second
};
function dirtLoss(panes) {
  let s = 0;
  for (let i = 0; i < 8; i++) s += panes[i];
  return s / 8 * LAMP.dirtMax;
}
function lightLevel(L) {
  const hand = L.handOn && L.hand > 0;
  if (!L.on || L.breaker || !hand && (!L.gen || L.fuel <= 0)) return 0;
  let v = 1 - dirtLoss(L.panes);
  for (let i = 0; i < 3; i++) if (!L.bulbs[i]) v -= LAMP.bulbCost;
  if (!hand) {
    if (L.fault) v -= LAMP.faultCost;
    if (L.fuel < LAMP.fuelLow) v -= (LAMP.fuelLow - L.fuel) * LAMP.fuelLowCost;
  }
  v -= (LAMP.fuses - L.fuses) * LAMP.fuseCost;
  return Math.min(L.cap, Math.max(0, v));
}
var rule = (o) => Object.freeze(o);
var CLIMB = {
  safe: rule({ mode: "safe", speed: 0.8, every: 0, breakGlass: false }),
  // 60% and up: planned pushes only
  free: rule({ mode: "free", speed: 1.2, every: 30, breakGlass: false }),
  // 30 to 60%
  fast: rule({ mode: "fast", speed: 1.8, every: 17, breakGlass: true }),
  // under 30%
  dark: rule({ mode: "dark", speed: 1.8, every: 17, breakGlass: true }),
  // no light: the Sleeper swims at you
  peace: rule({ mode: "peace", speed: 0.8, every: 0, breakGlass: false })
  // Night 4, lamp switched off by hand: they come in and stand by the stove
};
function climbRule(level, night, on) {
  if (night === 4 && !on) return CLIMB.peace;
  return level <= 5e-4 ? CLIMB.dark : level < 0.3 ? CLIMB.fast : level < 0.6 ? CLIMB.free : CLIMB.safe;
}
function nightFuel(night, big) {
  const max = big ? LAMP.bigTank : LAMP.tank;
  if (night === 4) return { max, fuel: 20, cans: 1, hand: 0, bought: false };
  return { max, fuel: max, cans: night === 5 ? 2 : 3, hand: LAMP.hand, bought: true };
}

// js/game/lamp-beam.js
var D = Math.PI / 180;
var LAMP_FLOOR = TOP + 21.6;
var MIRROR_AT = -30 * D;
var STRIP_AT = -40 * D;
var STRIP_OUT = 35;
var RAIL = 3.9;
var WALL_R = 4.6;
var W0 = 0.7;
var SPREAD = 0.036;
var STRIP_HALF = 2.5;
var clamp = (v, a, b) => v < a ? a : v > b ? b : v;
var sm = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
var wrap = (a) => {
  a = (a + Math.PI) % (Math.PI * 2);
  return (a < 0 ? a + Math.PI * 2 : a) - Math.PI;
};
function makeBeam(ctx) {
  const S = ctx.state, L = S.lamp, B = L.beam;
  const cmd = { on: false, yaw: 0, pitch: 0 };
  let idle = 0, him = null;
  const wide = () => S.run.upgrades.wideLens ? 1.4 : 1;
  Object.assign(B, { held: false, strip: false, mirrorK: 0, shaftT: 0, half: W0, spread: SPREAD, dx: 1, dy: 0, dz: 0, ox: 0, oy: LAMP_Y, oz: 0, gx: 0, gz: 0 });
  function setMirror() {
    const was = B.mirror;
    B.mirror = B.pitch < MIRROR_AT - (was ? -0.4 * D : 0);
    B.strip = B.pitch < STRIP_AT - (B.strip ? -0.4 * D : 0);
    if (B.mirror !== was) ctx.bus.emit("beam:mirror", { on: B.mirror });
  }
  function derive() {
    const cy = Math.cos(B.yaw), sy = Math.sin(B.yaw), cp = Math.cos(B.pitch), sp = Math.sin(B.pitch);
    B.dx = sy * cp;
    B.dy = sp;
    B.dz = -cy * cp;
    B.half = W0 * wide();
    B.spread = SPREAD * wide();
    if (B.strip) {
      B.ox = sy * WALL_R;
      B.oy = LAMP_Y - 0.9;
      B.oz = -cy * WALL_R;
    } else {
      const k = B.mirror ? RAIL / cp : 0;
      B.ox = B.dx * k;
      B.oy = LAMP_Y + B.dy * k;
      B.oz = B.dz * k;
    }
    const far = B.pitch < -0.6 * D ? Math.min(3e3, LAMP_Y / -Math.tan(B.pitch)) : 3e3;
    B.gx = sy * far;
    B.gz = -cy * far;
    B.target = classify(far);
  }
  function classify(far) {
    if (B.shaft) return "inside";
    if (B.strip) return "wall";
    if (onDeep() > 0.3) return "deep";
    if (Math.hypot(B.gx - 39, B.gz - 12) < 16) return "beach";
    if (Math.hypot(B.gx + 6, B.gz - 42) < 12) return "dock";
    for (let i = 0; i < S.ships.length; i++) {
      const s = S.ships[i];
      if (!s.gone && (s.lit > 0.2 || s.markLit > 0.2)) return "ship";
    }
    return far < 52 ? "rock" : "sea";
  }
  function onDeep() {
    if (B.shaft || B.pitch > -6.4 * D || B.pitch < -30 * D) return 0;
    const far = LAMP_Y / -Math.tan(B.pitch), a = Math.abs(wrap(B.yaw));
    return (1 - sm(38 * D, 46 * D, a)) * sm(48, 58, far) * (1 - sm(240, 275, far));
  }
  return {
    reset() {
      cmd.on = false;
      idle = 0;
      him = null;
      Object.assign(B, { yaw: 1.57, pitch: -6 * D, locked: false, held: false, mirror: false, strip: false, mirrorK: 0, shaft: null, shaftT: 0 });
      derive();
    },
    cmd,
    derive,
    get turn() {
      return (S.run.upgrades.gearing ? LAMP.turnGeared : LAMP.turn) * D;
    },
    aim(yaw, pitch) {
      cmd.on = true;
      cmd.yaw = yaw;
      cmd.pitch = clamp(pitch, -88 * D, 12 * D);
      B.locked = false;
    },
    // Point at a place in the world. Near ground and the walls are reached by the mirror strip.
    aimAt(x, y, z) {
      const h = Math.hypot(x, z), yaw = Math.atan2(x, -z);
      let p = Math.atan2(y - LAMP_Y, h);
      if (y < LAMP_Y - 2 && h < STRIP_OUT && p < -30 * D) p = Math.min(p, -45 * D);
      this.aim(yaw, p);
      return p;
    },
    get settled() {
      return !cmd.on;
    },
    step(dt) {
      if (B.shaftT > 0) {
        if (him && !him.gone) B.yaw = Math.atan2(him.x, -him.z);
        B.shaftT -= dt;
        if (B.shaftT <= 0) B.shaft = B.shaft && "down";
      }
      let ty = B.yaw, tp = B.pitch, move = false;
      if (B.shaft) {
        idle = 0;
      } else if (cmd.on) {
        ty = cmd.yaw;
        tp = cmd.pitch;
        move = true;
        idle = 0;
      } else if (B.held && !B.locked) {
        ty = S.player.yaw;
        tp = clamp(S.player.pitch, -88 * D, 12 * D);
        move = true;
        idle = 0;
      } else if (!B.locked) {
        idle += dt;
        if (idle > 3) {
          const k = Math.min(1, (idle - 3) / 3);
          B.yaw = wrap(B.yaw + 6 * D * k * dt);
          B.pitch += clamp(-5 * D - B.pitch, -8 * D * dt, 8 * D * dt);
        }
      } else idle = 0;
      if (move) {
        const a = wrap(ty - B.yaw), b = tp - B.pitch, d = Math.hypot(a, b), max = this.turn * dt, go = Math.min(d, max, d * 9 * dt + 6e-4);
        if (d > 1e-5) {
          B.yaw = wrap(B.yaw + a / d * go);
          B.pitch += b / d * go;
        }
        if (cmd.on && d < 4e-3) cmd.on = false;
      }
      setMirror();
      B.mirrorK = clamp(B.mirrorK + (B.strip ? dt : -dt) / 0.4, 0, 1);
      derive();
    },
    onDeep: () => L.level > 0 ? onDeep() : 0,
    // 0..1: how much full-strength light falls on a ball at pos. Includes the lamp's level, so 1 means "one second of beam time per second".
    hits(pos, r = 0.4) {
      if (L.level <= 0) return 0;
      const x = pos.x, y = pos.y, z = pos.z, h = Math.hypot(x, z), inside = y > TOP - 5 && y < LAMP_FLOOR && h < outerRadius(Math.max(TOP, y)) - 0.35;
      if (B.shaft) {
        if (!inside) return 0;
        if (B.shaft === "down") return h < 0.5 + r ? L.level : 0;
        for (let i = 0; i < ROOMS.length; i++) {
          const q = ROOMS[i];
          if (q.id === B.shaft) return y > q.y - 0.6 && y < q.y + q.h ? L.level : 0;
        }
        return 0;
      }
      if (inside) return 0;
      const sy = Math.sin(B.yaw), cy = Math.cos(B.yaw);
      if (B.strip) {
        if (B.mirrorK < 0.6 || y > LAMP_Y - 1.2) return 0;
        const f = x * sy - z * cy, w2 = STRIP_HALF * wide();
        if (f <= 0) return 0;
        return L.level * (1 - sm(w2 * 0.9, w2 * 1.1 + r, Math.abs(x * cy + z * sy))) * (1 - sm(STRIP_OUT, STRIP_OUT + 2 + r, f));
      }
      const dy = y - LAMP_Y, t = x * B.dx + dy * B.dy + z * B.dz;
      if (t <= 0) return 0;
      if (dy < -1.9 && dy / h < -0.9) return 0;
      const px = x - t * B.dx, py = dy - t * B.dy, pz = z - t * B.dz, w = B.half + t * B.spread;
      return L.level * (1 - sm(w * 0.9, w * 1.1 + r, Math.sqrt(px * px + py * py + pz * pz)));
    },
    // In the lamp room itself: the lens burns whoever it faces, whatever the height of the beam. Full within 25 degrees, nothing past 40.
    lens(x, z) {
      if (B.shaft || L.level <= 0) return 0;
      return L.level * (1 - sm(25 * D, 40 * D, Math.abs(wrap(Math.atan2(x, -z) - B.yaw))));
    },
    // ---- the weight shaft (Night 5)
    shaftReady() {
      const m = S.run.mirrors;
      return m.workshop || m.bunk || m.service;
    },
    shaft(on) {
      if (on && !this.shaftReady()) return false;
      B.shaft = on ? "down" : null;
      B.shaftT = 0;
      if (on) {
        B.locked = false;
        cmd.on = false;
      }
      ctx.bus.emit("beam:shaft", { on, floor: null });
      return true;
    },
    // Throw it at him. Works only while he stands on a floor with a mended, unused mirror. Each mirror works once, for 4 s.
    fire(floor) {
      if (B.shaft !== "down" || L.level <= 0) return false;
      let he = null;
      for (const e of S.enemies) if (e.type === "crowe" && !e.gone) he = e;
      if (!floor && he) floor = he.state === "climb" ? ROOMS[(he.floor ?? 0) + 1]?.id : null;
      if (!MIRROR_FLOORS.includes(floor) || !S.run.mirrors[floor] || L.mirrorUsed[floor]) {
        ctx.bus.emit("beam:shaft", { on: true, floor: null, miss: true });
        return false;
      }
      L.mirrorUsed[floor] = true;
      B.shaft = floor;
      B.shaftT = 4;
      him = he;
      if (he) B.yaw = Math.atan2(he.x, -he.z);
      derive();
      ctx.bus.emit("beam:shaft", { on: true, floor });
      const en = ctx.sys.enemies;
      if (he) en?.TYPES?.crowe?.mirror?.(he, floor, 4, en, ctx);
      return true;
    }
  };
}

// js/game/lamp-jobs.js
var ROOM = { kitchen: TOP, workshop: TOP + 3.6, service: TOP + 18, lamp: TOP + 21.6 };
var SHED = PLACES.shed;
var MAX_LOOSE = 6;
function makeJobs(ctx, beam, api) {
  const S = ctx.state, L = S.lamp, P = S.player, add = makeSpots(ctx).add, bus = ctx.bus;
  const tower = (n, x, y, z) => anchorPos(ctx, "tower", n, x, y, z), places = (n, x, y, z) => anchorPos(ctx, "places", n, x, y, z);
  const shed = (n, dx, dy, dz) => places(n, SHED[0] + dx, SHED[2] + dy, SHED[1] + dz);
  const snd = (name, pos, o) => ctx.sys.audio?.play?.(name, { pos, ...o });
  const free = () => !P.carry, at = new ctx.THREE.Vector3();
  const inLamp = () => P.y > ROOM.lamp - 0.6;
  const sw = tower(["lamp.switch", "switch", "bigSwitch"], -1.7, ROOM.lamp + 1.35, 1.6);
  add({ id: "lamp.on", pos: sw, label: "Throw the big switch", when: () => !L.on, use: () => api.setOn(true) });
  add({ id: "lamp.off", pos: sw, label: "Turn the lamp off", hold: 1.5, when: () => L.on, use: () => api.setOn(false) });
  const wheel = (out) => {
    const d = Math.hypot(P.x, P.z) || 1;
    return out.set(P.x / d * 1.05, ROOM.lamp + 1.1, P.z / d * 1.05);
  };
  add({ id: "lamp.wheel", pos: wheel, radius: 1.9, label: "Take the wheel", when: () => inLamp() && !L.beam.held && !L.beam.shaft && free(), use: () => api.grab(true) });
  add({ id: "lamp.release", pos: wheel, radius: 2.4, needLook: false, label: "Let go of the wheel", when: () => L.beam.held, use: () => api.grab(false) });
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * Math.PI / 4;
    add({ id: "pane." + i, pos: tower("pane." + i, Math.sin(a) * 2.6, ROOM.lamp + 1.5, -Math.cos(a) * 2.6), radius: 1.7, label: "Wipe the glass", hold: LAMP.paneTime, when: () => L.panes[i] > 0.05 && free() && !L.beam.held, use: () => api.wipe(i) });
  }
  add({ id: "lamp.bulb", pos: tower(["lamp.bulb", "bulb"], 0.7, ROOM.lamp + 1.7, 0.7), radius: 2, label: "Change the burnt bulb", hold: LAMP.bulbTime, when: () => L.spare > 0 && dead() >= 0 && !L.beam.held, use: () => api.changeBulb() });
  const dead = () => L.bulbs[0] ? L.bulbs[1] ? L.bulbs[2] ? -1 : 2 : 1 : 0;
  const hole = tower(["lamp.shaft", "shaft.lamp"], -0.9, ROOM.lamp + 0.9, -0.9);
  add({ id: "lamp.shaft", pos: hole, label: "Tip the beam down the shaft", hold: 0.5, when: () => S.run.night === 5 && !L.beam.shaft && beam.shaftReady() && !L.beam.held, use: () => beam.shaft(true) });
  add({ id: "lamp.shaft.fire", pos: hole, radius: 2.2, needLook: false, label: "Throw the light", when: () => L.beam.shaft === "down", use: () => beam.fire() });
  add({ id: "lamp.shaft.up", pos: wheel, radius: 1.5, label: "Swing the lens back up", when: () => !!L.beam.shaft && inLamp(), use: () => beam.shaft(false) });
  add({ id: "fuse.reset", pos: tower(["service.fusebox", "fusebox", "fuses"], 2.3, ROOM.service + 1.5, -0.9), label: "Reset the fuses", hold: LAMP.fuseTime, when: () => L.breaker || L.fuses < LAMP.fuses, use: () => api.resetFuses() });
  const hand = tower(["service.handtank", "handtank", "handTank"], -2.2, ROOM.service + 1.1, 0.9);
  const atService = () => L.winch.at === "service" && L.winch.L > 0;
  add({ id: "hand.pour", pos: hand, label: "Fill the hand tank", hold: LAMP.pourTime, when: () => S.run.night !== 4 && L.hand < LAMP.hand - 0.5 && (P.carry === "can" || free() && atService()), use: () => {
    const fromCan = P.carry === "can", have = fromCan ? L.canL : L.winch.L, n = Math.min(have, LAMP.hand - L.hand);
    L.hand += n;
    if (fromCan) {
      L.canL = have - n;
      if (L.canL < 0.5) {
        L.canL = 0;
        setCarry(ctx, null);
      }
    } else {
      L.winch.L = have - n;
      if (L.winch.L < 0.5) {
        L.winch.L = 0;
        L.winch.at = "none";
      }
    }
    snd("pour", hand(at));
  } });
  add({ id: "hand.open", pos: hand, label: "Open the hand feed", when: () => !L.handOn && L.hand > 0 && (L.fault || !L.gen || L.fuel < LAMP.fuelLow) && P.carry !== "can", use: () => api.handFeed(true) });
  add({ id: "hand.close", pos: hand, label: "Shut the hand feed", when: () => L.handOn, use: () => api.handFeed(false) });
  const hook = tower(["kitchen.winch", "winch.kitchen"], 0.9, ROOM.kitchen + 1.2, 0), crank = tower(["service.winch", "winch.service", "winch"], 0.9, ROOM.service + 1.1, 0.3);
  add({ id: "winch.hook", pos: hook, label: "Hook the can on the winch", hold: 1, when: () => P.carry === "can" && L.winch.at === "none", use: () => {
    L.winch.at = "kitchen";
    L.winch.L = L.canL;
    L.canL = 0;
    setCarry(ctx, null);
    snd("chain", hook(at));
  } });
  add({ id: "winch.up", pos: crank, label: "Wind the winch", hold: 6, when: () => L.winch.at === "kitchen", use: () => {
    L.winch.at = "service";
    snd("winch", crank(at));
  } });
  add({ id: "winch.unhook", pos: hook, label: "Take the can back", when: () => free() && L.winch.at === "kitchen", use: () => {
    L.canL = L.winch.L;
    L.winch.L = 0;
    L.winch.at = "none";
    setCarry(ctx, "can");
  } });
  add({ id: "rope.down", pos: tower(["lamp.rope", "rope"], 0.9, ROOM.lamp + 1, -0.9), label: "Go down the rope", hold: 0.4, when: () => !!S.run.upgrades.rope && !P.carry && !L.beam.held && !L.beam.shaft, use: () => {
    ctx.sys.player?.freeze?.(true);
    ctx.sys.render?.fade?.(1, 0.5);
    snd("rope", hook(at));
    L.roping = true;
    ctx.after(6, () => {
      L.roping = false;
      if (ctx.sys.player?.teleport) ctx.sys.player.teleport(0.9, ROOM.kitchen, 0.9, Math.PI);
      else {
        P.x = 0.9;
        P.y = ROOM.kitchen;
        P.z = 0.9;
        P.room = "kitchen";
      }
      ctx.sys.player?.freeze?.(false);
      ctx.sys.render?.fade?.(0, 0.4);
    });
  } });
  const stock = () => L.cans > 0, tank = shed(["shed.tank", "tank", "shed.funnel"], -1.4, 0.9, 1.2), cans = shed(["shed.cans", "cans"], -1.9, 0.5, -1.1), engine = shed(["shed.engine", "engine", "generator"], 0.6, 0.8, 0), starter = shed(["shed.starter", "starter"], 0.6, 0.9, -0.9);
  add({ id: "shed.pour", pos: tank, label: "Pour the fuel in", hold: LAMP.pourTime, when: () => L.fuelMax - L.fuel > 1 && (P.carry === "can" || free() && stock()), use: () => {
    api.pour();
    snd("pour", tank(at));
  } });
  add({ id: "can.take", pos: cans, label: "Take a can", hold: 0.5, when: () => free() && stock(), use: () => {
    L.canL = takeCan();
    setCarry(ctx, "can");
    snd("can", cans(at));
  } });
  add({ id: "can.back", pos: cans, label: "Put the can back", when: () => P.carry === "can", use: () => {
    putCan(L.canL);
    L.canL = 0;
    setCarry(ctx, null);
    snd("can", cans(at));
  } });
  add({ id: "gen.start", pos: starter, label: "Pull the starter", hold: LAMP.tugTime, when: () => !L.gen && L.fuel > 0 && free(), use: () => {
    L.tugs++;
    snd("starter", starter(at));
    bus.emit("gen:tug", { n: L.tugs });
    if (L.tugs >= LAMP.tugs) {
      L.tugs = 0;
      L.gen = true;
      snd("gen_start", engine(at));
      bus.emit("gen:start");
    }
  } });
  add({ id: "gen.fix", pos: engine, label: "Hold the engine steady", hold: LAMP.faultHold, when: () => L.fault && L.fix.stage === 0 && L.gen && free(), use: () => {
    L.fix.stage = 1;
    L.fix.hits = 0;
    L.fix.t = 0;
  } });
  add({ id: "gen.beat", pos: engine, label: "Tap on the beat", when: () => L.fault && L.fix.stage === 1, use: () => api.tap() });
  const feet = (out) => out.set(P.x + Math.sin(P.yaw) * 0.8, P.y + 0.15, P.z - Math.cos(P.yaw) * 0.8);
  add({ id: "can.drop", pos: feet, radius: 1.5, label: "Put the can down", when: () => P.carry === "can" && L.loose.length < MAX_LOOSE, use: () => api.dropCan() });
  const near = () => {
    let b = -1, d = 2.2 * 2.2;
    for (let i = 0; i < L.loose.length; i++) {
      const c = L.loose[i], q = (c.x - P.x) ** 2 + (c.z - P.z) ** 2 + (c.y - P.y) ** 2;
      if (q < d) {
        d = q;
        b = i;
      }
    }
    return b;
  };
  add({ id: "can.pick", pos: (out) => {
    const c = L.loose[near()];
    return c ? out.set(c.x, c.y + 0.35, c.z) : out.set(0, -99, 0);
  }, label: "Pick up the can", when: () => free() && near() >= 0, use: () => {
    const c = L.loose.splice(near(), 1)[0];
    L.canL = c.L;
    setCarry(ctx, "can");
    snd("can", at.set(c.x, c.y, c.z));
  } });
  add({ id: "derrick.can", pos: places(["derrick.winch", "derrick"], PLACES.derrick[0], PLACES.derrick[2] + 1, PLACES.derrick[1]), label: "Wind the basket up", hold: 5, when: () => free() && !L.derrick && S.run.night !== 4 && S.clock.h >= 7 && S.clock.h < 7.6, use: () => {
    L.derrick = true;
    L.canL = LAMP.can;
    setCarry(ctx, "can");
    note(ctx, "The basket comes up with a can in it. The label says 1962.");
  } });
  const M = S.run, ok = (t) => !S.run.mirrorParts[t] && !S.run.mirrors[PART[t]], lowTide = () => {
    const w = LOW_TIDE[S.run.night];
    return !!w && S.clock.h >= w[0] && S.clock.h < w[1];
  };
  const part = (t, text) => {
    S.run.mirrorParts[t] = true;
    note(ctx, text);
    bus.emit("mirror:part", { from: t });
  };
  add({ id: "work.vice", pos: tower(["workshop.vice", "vice"], -2.6, ROOM.workshop + 1, 0.6), label: "Free the brass from the vice", hold: 2, when: () => ok("vice"), use: () => part("vice", "A brass mirror arm. It fits something in the shaft.") });
  add({ id: "throat.mirror", pos: places(["throat.mirror", "throat.end"], PLACES.throat[0], PLACES.throat[2] + 0.6, PLACES.throat[1] + 6), label: "Take the brass mirror", hold: 1, when: () => ok("throat") && S.run.night >= 2 && lowTide(), use: () => part("throat", "A brass mirror, polished by something patient.") });
  add({ id: "wreck.mirror", pos: anchorPos(ctx, "wreck", ["mirror", "wreck.mirror"], PLACES.wreck[0], 3, PLACES.wreck[1]), label: "Take the brass mirror", hold: 1, when: () => ok("wreck") && S.run.night === 4, use: () => part("wreck", "A brass mirror, cold and very clean.") });
  const waiting = () => {
    for (const t in PART) if (S.run.mirrorParts[t] && !S.run.mirrors[PART[t]]) return t;
    return null;
  };
  add({ id: "work.mirrors", pos: tower(["workshop.bench", "bench", "workbench"], -2.5, ROOM.workshop + 1, -0.6), label: "Mend a shaft mirror", hold: 6, when: () => !!waiting(), use: () => {
    const t = waiting(), f = PART[t];
    S.run.mirrors[f] = true;
    note(ctx, `The ${f} mirror is mended.`);
    bus.emit("mirror:fixed", { floor: f });
  } });
  function takeCan() {
    let b = 0;
    for (let i = 1; i < L.cans; i++) if (L.canStock[i] < L.canStock[b]) b = i;
    const v = L.canStock[b];
    for (let i = b; i < L.cans - 1; i++) L.canStock[i] = L.canStock[i + 1];
    L.cans--;
    L.canStock[L.cans] = 0;
    return v;
  }
  function putCan(v) {
    if (v > 0.5 && L.cans < L.canStock.length) L.canStock[L.cans++] = v;
  }
  return { takeCan, putCan, dead };
}
var PART = { vice: "workshop", wreck: "bunk", throat: "service" };

// js/game/lamp-props.js
function makeProps(ctx) {
  const T = ctx.THREE, L = ctx.state.lamp, m = new T.Object3D();
  let inst = null;
  return {
    async init() {
      const g = await ctx.assets.model("can");
      let mesh = null;
      g?.scene.traverse((o) => {
        if (o.isMesh && !mesh) mesh = o;
      });
      let geo, mat;
      if (mesh) {
        mesh.updateWorldMatrix(true, false);
        geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
        const o = ctx.assets.material("metalpaint", { vertexColors: true, metalness: 0 });
        o.map = o.metalnessMap = null;
        o.color.setRGB(0.2, 0.2, 0.2);
        o.name = "can";
        mat = o;
      } else {
        geo = new T.BoxGeometry(0.34, 0.44, 0.16);
        geo.translate(0, 0.22, 0);
        mat = new T.MeshStandardMaterial({ color: 2765616, roughness: 0.55, metalness: 0.6 });
      }
      inst = new T.InstancedMesh(geo, mat, MAX_LOOSE);
      inst.castShadow = inst.receiveShadow = true;
      inst.frustumCulled = false;
      inst.count = 0;
      inst.name = "loose cans";
      ctx.scene.add(inst);
    },
    update() {
      if (!inst) return;
      if (inst.count !== L.loose.length || inst.count) {
        inst.count = L.loose.length;
        for (let i = 0; i < inst.count; i++) {
          const c = L.loose[i];
          m.position.set(c.x, c.y, c.z);
          m.rotation.y = c.x * 7 + c.z * 3;
          m.updateMatrix();
          inst.setMatrixAt(i, m.matrix);
        }
        inst.instanceMatrix.needsUpdate = true;
      }
    }
  };
}

// js/game/lamp.js
var FAULT = { 2: [[2.7, 5], [6.5, 7.2]], 3: [[2.2, 2.7], [4.2, 7]], 4: [[1.9, 2.4]], 5: [[1.1, 1.9]] };
var BLOWN = [1.5, 1.9];
var NIGHT_KEYS = ["fuseAt", "on", "level", "bulbs", "spare", "fuel", "fuelMax", "cans", "hand", "handOn", "fault", "gen", "breaker", "fuses", "winch", "loose", "mirrorUsed", "derrick", "canL", "canStock", "tugs", "bulbAt", "bulbClock", "faultAt"];
function create(ctx) {
  const S = ctx.state, L = S.lamp, bus = ctx.bus;
  Object.assign(L, { cap: 1, handOn: false, fuses: LAMP.fuses, winch: { at: "none", L: 0 }, loose: [], fix: { stage: 0, hits: 0, t: 0 }, tugs: 0, shown: 0, mirrorUsed: {}, derrick: false, canL: 0, canStock: [25, 25, 25, 0, 0, 0, 0, 0, 0, 0, 0, 0], roping: false, bulbAt: 4, bulbClock: 0, faultAt: [], fuseAt: 99 });
  const beam = makeBeam(ctx);
  let jobs, props, lastPct = -1, low = false, wasLit = false;
  const api = {
    async init() {
      jobs = makeJobs(ctx, beam, api);
      if (ctx.renderer) {
        props = makeProps(ctx);
        await props.init();
      }
      api.reset();
    },
    reset() {
      if (S.player.carry === "can") setCarry(ctx, null);
      const u = S.run.upgrades, it = S.run.items, n = nightFuel(S.run.night, u.bigTank), rng = ctx.rng;
      L.fuelMax = n.max;
      L.fuel = n.fuel;
      L.hand = n.hand;
      L.handOn = false;
      L.canL = 0;
      L.canStock.fill(0);
      L.cans = 0;
      L.loose.length = 0;
      if (!n.bought) it.cans = 0;
      for (let i = 0; i < n.cans + (it.cans || 0); i++) jobs?.putCan(LAMP.can);
      L.freeCans = n.cans;
      L.panes.fill(0);
      L.bulbs[0] = L.bulbs[1] = L.bulbs[2] = 1;
      L.spare = (S.run.flags.noSpares ? 0 : 2) + (it.bulbs || 0);
      L.fault = false;
      L.fix.stage = 0;
      L.gen = true;
      L.on = true;
      L.breaker = false;
      L.fuses = LAMP.fuses;
      L.tugs = 0;
      L.winch.at = "none";
      L.winch.L = 0;
      L.mirrorUsed = {};
      L.derrick = false;
      L.roping = false;
      L.bulbClock = 0;
      L.bulbAt = nextBulb();
      L.faultAt.length = 0;
      const W = FAULT[S.run.night];
      if (W) {
        const w = rng.pick ? rng.pick(W) : W[rng.int(0, W.length - 1)];
        L.faultAt.push(rng.range(w[0], w[1]));
        if (w === W[0] && W.length > 1 && rng.chance(0.25)) L.faultAt.push(rng.range(W[1][0], W[1][1]));
      }
      L.fuseAt = S.run.night === 3 ? BLOWN[0] + (BLOWN[1] - BLOWN[0]) * ((S.run.seed >>> 5) % 97) / 97 : 99;
      beam.reset();
      L.level = lightLevel(L);
      L.shown = L.level;
      lastPct = -1;
      low = false;
      wasLit = L.level > 0;
    },
    fixed(dt) {
      const night = S.clock.running, dh = night ? dt * S.clock.rate : 0;
      if (dh) wear(dh);
      if (L.fix.stage === 1) beatStep(dt);
      if (L.beam.held) {
        const far = Math.hypot(S.player.x, S.player.z) > 3.3 || S.player.y < 28;
        if (far || S.player.carry) api.grab(false);
      }
      if (S.input.lockPressed && (L.beam.held || L.beam.locked) && S.player.y > 28) api.lock(!L.beam.locked);
      beam.step(dt);
      const v = L.level = lightLevel(L), lit = v > 0;
      if (lit !== wasLit) {
        wasLit = lit;
        bus.emit(lit ? "lamp:on" : "lamp:off");
      }
      const pct = Math.round(v * 100);
      if (pct !== lastPct) {
        lastPct = pct;
        bus.emit("lamp:level", { v });
      }
      const sick = v > 0 && v < 0.6 ? (0.6 - v) * 0.35 * (Math.sin(ctx.time.now * 31) * Math.sin(ctx.time.now * 7.3) > 0.55 ? 1 : 0) : 0;
      L.shown += (Math.max(0, v - sick) - L.shown) * Math.min(1, dt * (v > L.shown ? 2.4 : 9));
    },
    update(dt) {
      props?.update(dt);
    },
    // ---- the contract
    beamHits: (pos, r) => beam.hits(pos, r),
    beamOnDeep: () => beam.onDeep(),
    lensHits: (x, z) => beam.lens(x, z),
    get climb() {
      return climbRule(L.level, S.run.night, L.on);
    },
    get dirtLoss() {
      return dirtLoss(L.panes);
    },
    // ---- beam
    aim: (y, p) => beam.aim(y, p),
    aimAt: (x, y, z) => beam.aimAt(x, y, z),
    get settled() {
      return beam.settled;
    },
    grab(on) {
      if (L.beam.held === on) return;
      L.beam.held = on;
      if (on) L.beam.locked = false;
      ctx.sys.body?.hold?.(on ? "wheel" : null);
      bus.emit("beam:held", { on });
    },
    lock(on) {
      L.beam.locked = on;
      if (on) beam.cmd.on = false;
      ctx.sys.audio?.play?.("click", { gain: 0.8 });
      bus.emit("beam:lock", { on });
    },
    shaft: (on) => beam.shaft(on),
    fireShaft: (f) => beam.fire(f),
    // ---- power
    setOn(on) {
      if (L.on === on) return;
      L.on = on;
      ctx.sys.audio?.play?.("switch");
    },
    tripFuse() {
      if (L.fuses > 0) L.fuses--;
      if (L.fuses === 0) L.breaker = true;
      bus.emit("lamp:fuse", { left: L.fuses });
      return L.fuses;
    },
    blow(n = 2) {
      const b = S.run.seed % 628 / 100, p = new ctx.THREE.Vector3(0.9, 26.6, 2.3);
      ctx.sys.weather?.strike?.(0, b, { tower: true });
      for (let i = 0; i < n; i++) ctx.after(0.12 + i * 0.5, () => {
        api.tripFuse();
        ctx.sys.audio?.play?.("switch", { pos: p, gain: 1, rate: 0.7 });
        ctx.sys.particles?.burst?.("sparks", p, { n: 14 });
      });
      ctx.after(1.6, () => bus.emit("sound:key", { text: "two sharp cracks from the room below the lamp" }));
    },
    trip() {
      L.breaker = true;
      bus.emit("lamp:fuse", { left: 0 });
    },
    resetFuses() {
      L.breaker = false;
      L.fuses = LAMP.fuses;
      bus.emit("lamp:fuse", { left: L.fuses });
    },
    fault() {
      if (L.fault || !L.gen) return false;
      L.fault = true;
      L.fix.stage = 0;
      bus.emit("gen:fault");
      return true;
    },
    tap() {
      const f = L.fix;
      if (f.stage !== 1) return false;
      const off = Math.min(f.t, LAMP.beat - f.t), hit = off <= LAMP.beatSlack;
      f.hits = hit ? f.hits + 1 : Math.max(0, f.hits - 1);
      ctx.sys.audio?.play?.(hit ? "tick" : "creak");
      ctx.sys.body?.swing?.();
      if (f.hits >= LAMP.faultBeats) {
        f.stage = 0;
        f.hits = 0;
        L.fault = false;
        bus.emit("gen:fixed");
      }
      return hit;
    },
    handFeed(on) {
      L.handOn = on && L.hand > 0;
    },
    // ---- glass, bulbs, fuel
    wipe(i) {
      L.panes[i] = 0;
      ctx.sys.audio?.play?.("wipe");
    },
    changeBulb() {
      const i = jobs.dead();
      if (i < 0 || L.spare < 1) return false;
      L.spare--;
      if (S.run.items.bulbs > 0 && L.spare < S.run.items.bulbs) S.run.items.bulbs--;
      L.bulbs[i] = 1;
      ctx.sys.audio?.play?.("bulb_screw");
      bus.emit("bulb:in", { i });
      return true;
    },
    breakBulb() {
      let i = ctx.rng.int(0, 2);
      for (let k = 0; k < 3; k++, i = (i + 1) % 3) if (L.bulbs[i]) {
        L.bulbs[i] = 0;
        bus.emit("bulb:out", { i });
        return i;
      }
      return -1;
    },
    lose20() {
      if (api.breakBulb() < 0) for (let i = 0; i < 8; i++) L.panes[i] = Math.min(1, L.panes[i] + 0.5);
    },
    pour() {
      const held = S.player.carry === "can", have = held ? L.canL : jobs.takeCan(), n = Math.min(have, L.fuelMax - L.fuel);
      L.fuel += n;
      low = L.fuel < LAMP.fuelLow;
      if (held) {
        L.canL = have - n;
        if (L.canL < 0.5) {
          L.canL = 0;
          setCarry(ctx, null);
        }
      } else jobs.putCan(have - n);
      bus.emit("fuel:poured", { n });
      return n;
    },
    addCan(v = LAMP.can) {
      jobs.putCan(v);
    },
    dropCan() {
      const P = S.player;
      if (P.carry !== "can") return;
      L.loose.push({ x: P.x + Math.sin(P.yaw) * 0.7, y: P.y, z: P.z - Math.cos(P.yaw) * 0.7, L: L.canL });
      L.canL = 0;
      setCarry(ctx, null);
      bus.emit("can:drop");
    },
    snapshot() {
      const o = { panes: Array.from(L.panes), beam: { yaw: L.beam.yaw, pitch: L.beam.pitch, locked: L.beam.locked } };
      for (const k of NIGHT_KEYS) o[k] = structuredClone(L[k]);
      return o;
    },
    restore(o) {
      if (!o) return;
      for (const k of NIGHT_KEYS) if (k in o) L[k] = structuredClone(o[k]);
      L.panes.set(o.panes);
      Object.assign(L.beam, o.beam);
      beam.derive();
    }
  };
  const nextBulb = () => ctx.rng.range(LAMP.bulbEvery[0], LAMP.bulbEvery[1]) * (S.run.upgrades.toughBulbs ? 2 : 1) * (S.run.items.blanket ? 1.1 : 1);
  function wear(dh) {
    const rate = (S.weather.storm > 0.5 ? LAMP.dirtStorm : LAMP.dirtPerHour) * (S.run.upgrades.wax ? LAMP.wax : 1) / LAMP.dirtMax * dh;
    for (let i = 0; i < 8; i++) L.panes[i] = Math.min(1, L.panes[i] + rate);
    if (!L.on) return;
    if (L.handOn) {
      L.hand -= LAMP.fuelPerHour * dh;
      if (L.hand <= 0) {
        L.hand = 0;
        L.handOn = false;
      }
    } else if (L.gen && !L.breaker) {
      L.fuel -= LAMP.fuelPerHour * dh;
      if (L.fuel <= 0) {
        L.fuel = 0;
        L.gen = false;
        L.tugs = 0;
        bus.emit("gen:stop");
      }
      if (L.fuel < LAMP.fuelLow && !low) {
        low = true;
        bus.emit("fuel:low");
      } else if (L.fuel >= LAMP.fuelLow) low = false;
    }
    if (L.level > 0) {
      L.bulbClock += dh;
      if (L.bulbClock >= L.bulbAt) {
        L.bulbClock = 0;
        L.bulbAt = nextBulb();
        api.breakBulb();
      }
    }
    if (S.clock.h >= L.fuseAt && L.fuses === LAMP.fuses && !L.breaker) {
      const late = S.clock.h > L.fuseAt + 0.5;
      L.fuseAt = 99;
      if (!late) api.blow(2);
    }
    if (L.faultAt.length && S.clock.h >= L.faultAt[0]) {
      L.faultAt.shift();
      api.fault();
    }
  }
  function beatStep(dt) {
    const f = L.fix;
    f.t += dt;
    if (f.t >= LAMP.beat) {
      f.t -= LAMP.beat;
      bus.emit("gen:beat");
    }
  }
  bus.on("player:rescued", () => api.lose20());
  bus.on("night:end", () => {
    const left = L.cans + L.loose.length;
    S.run.items.cans = Math.max(0, Math.min(S.run.items.cans || 0, left));
  });
  return api;
}
export {
  create as default
};
