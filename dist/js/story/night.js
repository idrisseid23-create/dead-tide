import {
  CASTAWAY,
  addSpot,
  annie,
  bell,
  caller,
  dawn,
  endingThree,
  inCellar,
  night2_default,
  night5_default,
  stairs,
  walksIn
} from "../core/part-YIZZRW3I.js";
import {
  createRunner
} from "../core/part-V4YZRHFE.js";
import {
  knocks,
  night1_default
} from "../core/part-MPFG2EII.js";
import "../core/part-XTEPFF34.js";
import "../core/part-VIKSDVXI.js";
import {
  DIST
} from "../core/part-DNJEPEND.js";
import "../core/part-ORE7JQA2.js";
import "../core/part-KDRHLFE6.js";
import "../core/part-6NO47MMP.js";
import {
  freshRun
} from "../core/part-LPT7VQXK.js";
import {
  groundHeight
} from "../core/part-XLOGB446.js";
import {
  PLACES,
  ROOMS,
  TOP
} from "../core/part-QM752ERP.js";
import "../core/part-2SAEKNQP.js";
import "../core/part-M3WFDSJA.js";

// js/story/say.js
var createSay = (ctx) => {
  const miss = /* @__PURE__ */ new Set();
  return (id, o = {}) => {
    const v = ctx.sys.voice;
    if (!v?.say) {
      return new Promise((r) => ctx.after(2, r));
    }
    if (v.line && !v.line(id) && !miss.has(id)) {
      miss.add(id);
      console.warn("[story] no line", id);
    }
    return v.say(id, o);
  };
};

// js/story/opening.js
function* opening(api) {
  const { ctx, state } = api, S = ctx.sys, V = ctx.THREE.Vector3, P = state.player, f = state.run.flags, off = [];
  let gate = {};
  const add = (d) => {
    const o = (S.interact?.add ?? ((q) => {
      ctx.workSpots?.set(q.id, q);
      return () => ctx.workSpots?.delete(q.id);
    }))(d);
    off.push(o);
    return o;
  }, anchor = (sys, n, x, y, z) => {
    const v = new V(x, y, z);
    S[sys]?.anchor?.(n, v);
    return v;
  };
  api.onEnd(() => {
    for (const o of off) o?.();
    S.places?.show?.("patience", false);
    pell?.dispose?.();
    S.scares?.heads?.hide?.();
    state.lamp.cap = 1;
  });
  let pell = null, heads = null;
  state.lamp.on = false;
  state.lamp.gen = true;
  P.coat = false;
  P.flash = false;
  P.noLight = true;
  ctx.after(0.05, () => {
    state.lamp.on = false;
  });
  S.weather?.set?.("calm", 0);
  state.player.room = "outside";
  api.fade(1, 0);
  S.places?.show?.("patience", true);
  S.places?.place?.("patience", -6, 0, 104, 0);
  pell = S.humans?.spawn?.("pell", { pos: new V(-6, 0.7, 105.6), yaw: 0, lod: 0 });
  pell?.pose?.("row");
  pell?.play?.("row", { loop: true });
  const seat = new V();
  const ride = { z: 104, v: 0, on: true };
  S.player?.freeze?.(true, { look: true });
  P.boat = false;
  S.player?.teleport?.(-6, 0.55, 103.4, 0);
  const rower = api.run((function* () {
    let i = 0;
    while (ride.on) {
      const s = i++ % 2;
      api.sound("oar", { pos: new V(-6 + (s ? 1.1 : -1.1), 0.4, ride.z + 1), gain: 0.8 });
      ride.v = Math.min(3.1, ride.v + 1.35);
      if (i % 3 === 0) api.sound("boat_creak", { pos: new V(-6, 0.4, ride.z), gain: 0.5 });
      yield 1.25;
    }
  })(), "oars");
  const mover = api.run((function* () {
    for (; ; ) {
      const dt = 1 / 60;
      ride.v *= 1 - 0.42 * dt;
      if (ride.in) ride.v = Math.max(0.12, Math.min(ride.v, 0.25 + (ride.z - 50.4) * 0.42));
      ride.z = Math.max(50.4, ride.z - ride.v * dt);
      const w = S.ocean?.height?.(-6, ride.z) ?? 0, y = w * 0.55;
      S.places?.place?.("patience", -6, y, ride.z, 0, Math.sin(ctx.time.now * 1.1) * 0.03);
      if (pell?.root) pell.root.position.set(-6, 0.32 + y, ride.z + 1.15);
      if (P.frozen) S.player?.teleport?.(-6, 0.1 + y, ride.z - 0.35, void 0, void 0);
      yield 0;
    }
  })(), "boat");
  yield 3.5;
  yield api.say("pell.open.count", { pos: new V(-6, 1.3, ride.z + 1.3) });
  yield 3;
  api.fade(0, 5);
  yield () => ride.z < 56.5;
  ride.on = false;
  ride.in = true;
  yield () => ride.z <= 50.55;
  api.sound("rope", { pos: new V(-6, 1, 49) });
  api.sound("boat_creak", { pos: new V(-6, 1, 49) });
  yield 1;
  const pv = new V(-6, 1.4, 51.6);
  pell?.pose?.("sit");
  yield api.say("pell.open.light", { pos: pv });
  let landed = false;
  add({ id: "open.land", pos: anchor("places", "dock.end", -6, 1.7, 48), radius: 4.5, needLook: false, label: "Climb out", when: () => !landed, use() {
    landed = true;
  } });
  const nudge = ctx.time.now + 14;
  yield () => landed || ctx.time.now > nudge && S.player == null;
  api.sound("step_wood", {});
  const dk = anchor("places", "dock.end", -6, 1.62, 47);
  S.player?.freeze?.(false);
  S.player?.teleport?.(dk.x, dk.y, Math.min(dk.z, 47) - 0.6, 0);
  P.noLight = true;
  const hook = anchor("places", "dock.hook", -4.2, 3.2, 31.4);
  S.places?.show?.("coat", true);
  S.places?.show?.("torch", true);
  yield 1;
  yield api.say("pell.open.coat", { pos: pv });
  let coat = false;
  add({ id: "open.coat", pos: hook, radius: 2.6, label: "Put on the coat", hold: 1, when: () => !coat, use() {
    coat = true;
    P.coat = true;
    P.noLight = false;
    P.flash = true;
    S.places?.show?.("coat", false);
    S.places?.show?.("torch", false);
    api.sound("cloth", {});
    api.sound("click", {});
  } });
  yield () => coat;
  api.caption("the coat is heavy, and nearly dry");
  const leave = api.run((function* () {
    yield 7;
    let z = ride.z;
    mover.stop();
    for (let i = 0; i < 1500; i++) {
      z += 0.035;
      if (i % 40 === 0) api.sound("oar", { pos: new V(-6, 0.4, z), gain: 0.7 });
      S.places?.place?.("patience", -6, (S.ocean?.height?.(-6, z) ?? 0) * 0.55, z, Math.PI, 0);
      if (pell?.root) {
        pell.root.position.set(-6, 0.32, z - 1.15);
        pell.root.rotation.y = Math.PI;
      }
      yield 1 / 30;
    }
    S.places?.show?.("patience", false);
    pell?.dispose?.();
    pell = null;
  })(), "pell goes");
  let read = false;
  const book = anchor("tower", "logbook", 0.6, TOP + 0.85, -0.4);
  add({ id: "open.book", pos: book, radius: 2.2, label: "Read the open page", when: () => !read, use() {
    read = true;
    if (!state.run.pages.includes("page.elias")) state.run.pages.push("page.elias");
    S.ui?.open?.("page", { title: "The logbook", text: "They only climb in the dark." });
  } });
  yield () => read || P.y > TOP + 3;
  let lit = false;
  const sw = anchor("tower", "switch", 1.9, TOP + 21.6 + 1.3, 1.4);
  add({ id: "open.switch", pos: sw, radius: 2.2, label: "Throw the switch", hold: 0.5, when: () => !lit, use() {
    lit = true;
  } });
  yield () => lit;
  S.audio?.hush?.(2);
  api.sound("switch", { pos: sw });
  yield 0.9;
  const b = state.lamp.beam;
  b.yaw = 2.2;
  b.pitch = -0.32;
  b.locked = true;
  state.lamp.on = true;
  S.player?.freeze?.(false);
  heads = S.scares?.heads?.show?.() ?? null;
  const t0 = ctx.time.now;
  yield () => {
    const k = (ctx.time.now - t0) / 2.6;
    b.yaw = 2.2 - 1.5 * Math.min(1, k);
    return k >= 1;
  };
  ctx.bus.emit("scare", { id: "heads" });
  S.scares?.heads?.hide?.();
  b.locked = false;
  yield 1.6;
  yield api.say("june.open.hello");
  yield 0.8;
  const ship = S.ships?.spawn?.({ id: "provider", practice: true });
  if (ship && S.ships.marks) {
    const m = S.ships.marks[1];
    ship.mark = 1;
    ship.phase = "near";
    ship.x = m[0] * 1.3 + 12;
    ship.z = m[1] * 1.3 + 26;
  }
  yield api.say("june.open.beam1");
  yield 5;
  const sg = () => !ship || ship.gone || ship.phase === "clear" || ship.phase === "wrecked";
  const hint = ctx.time.now + 14;
  yield () => sg() || ctx.time.now > hint;
  if (!sg()) {
    yield api.say("june.open.beam2");
    const h2 = ctx.time.now + 12;
    yield () => sg() || ctx.time.now > h2;
    if (!sg()) yield api.say("june.open.beam3");
  }
  const give = ctx.time.now + 60;
  yield () => sg() || ctx.time.now > give;
  yield 1;
  yield api.say("june.open.done");
  yield 3;
  const e = S.enemies?.spawn?.("climber", { angle: 1.57, tutorial: true });
  yield () => !e || e.state === "climb" || e.gone;
  yield 1;
  yield api.say("june.open.climber");
  yield () => !e || e.gone || e.state === "fall" || e.state === "down";
  yield 2.2;
  yield api.say("june.open.good");
  yield 5;
  S.audio?.hush?.(1.5);
  yield 1.2;
  S.sand?.effect?.("bodyprint", { x: PLACES.beach[0], z: PLACES.beach[1] });
  for (let i = 0; i < 3; i++) {
    ctx.bus.emit("bell", { left: 60, first: i === 0, story: true });
    yield 2.6;
  }
  api.caption("a bell, down on the beach");
  yield 1;
  yield api.say("june.open.bell");
  const B = PLACES.beach, far = () => Math.hypot(P.x - B[0], P.z - B[1]), t9 = ctx.time.now;
  let ring = t9 + 5, up = 0, said = false, was = ctx.time.now;
  yield () => {
    const t = ctx.time.now, d = far();
    if (t > ring && d > 14) {
      ring = t + 6.5;
      ctx.bus.emit("bell", { left: 60, first: false, story: true });
    }
    up += P.y > TOP + 18 ? t - was : 0;
    was = t;
    return d < 5.5 || up > 45 || t > t9 + 110;
  };
  if (far() < 7) {
    api.caption("nobody. Only the shape of somebody, pressed in the sand");
    ctx.bus.emit("open:shape", {});
    said = true;
    yield 5.5;
  }
  yield said ? 0.5 : 2;
  state.perm.openingDone = true;
  ctx.save.savePerm();
  api.fade(1, 1.2);
  yield 1.6;
  state.run.coat = true;
  ctx.save.saveRun({ night: 1, h: 0 });
  api.start(1);
}

// js/story/title.js
function createTitle(ctx, api) {
  const { THREE, state } = ctx;
  let on = false, t = 0, joss = null, moved = false;
  let X = 41.6;
  const Z = 10.5, at = new THREE.Vector3();
  return {
    show() {
      on = true;
      t = 0;
      moved = false;
      state.clock.h = 3;
      state.run.night = 1;
      ctx.sys.weather?.set?.("calm", 0);
      const sea = state.tide.level ?? -1.2;
      for (X = 39; X < 50 && groundHeight(X, Z) > sea + 0.1; X += 0.1) ;
      X -= 0.15;
      const y = groundHeight(X, Z);
      joss?.dispose?.();
      joss = ctx.sys.humans?.spawn?.("joss", { pos: new THREE.Vector3(X, y, Z), yaw: -1.25, lod: 0, lying: true });
      joss?.pose?.("joss");
      joss?.ground?.();
      const px = X - 2.35, pz = Z + 1.75, py = groundHeight(px, pz), dx = X - 0.75 - px, dz = Z - 0.95 - pz;
      ctx.camHold = null;
      ctx.titleShot = at.set(X - 0.5, y + 0.35, Z - 0.15);
      ctx.sys.player?.freeze?.(true);
      ctx.sys.player?.teleport?.(px, py, pz, Math.atan2(dx, -dz), -0.4);
      state.player.coat = true;
      state.player.flash = true;
      state.lamp.on = true;
      state.lamp.beam.locked = true;
      ctx.sys.body?.show?.(true);
    },
    hide() {
      if (!on) return;
      on = false;
      joss?.dispose?.();
      joss = null;
      ctx.titleShot = null;
      state.player.flash = false;
      state.player.coat = false;
      ctx.sys.body?.show?.(true);
    },
    fixed(dt) {
      if (!on) return;
      t += dt;
      const b = state.lamp.beam;
      b.yaw = 1.05 + t * 0.16 % 1.3;
      b.pitch = -0.62;
      b.locked = true;
      if (!moved && t > 120) {
        moved = true;
        ctx.sys.render?.fade?.(0.92, 0.05);
        ctx.after(0.12, () => {
          joss?.pose?.("joss_moved");
          ctx.sys.render?.fade?.(0, 0.3);
        });
      }
    },
    update() {
    }
  };
}

// js/story/extras.js
var Y = Object.fromEntries(ROOMS.map((r) => [r.id, r.y]));
function createExtras(ctx, api) {
  const { state, bus } = ctx, V = ctx.THREE.Vector3, S = ctx.sys, P = state.player, tmp = new V();
  const at = (sys, n, x, y, z) => {
    const v = new V(x, y, z);
    S[sys]?.anchor?.(n, v);
    return v;
  };
  function page(id, title) {
    for (const l of [state.run.pages, state.perm.pages]) if (!l.includes(id)) l.push(id);
    ctx.save.savePerm();
    S.ui?.open?.("page", { title, text: S.voice?.line?.(id)?.text ?? id });
    bus.emit("page:found", { id });
  }
  const taken = (d) => {
    for (const o of S.interact?.list || ctx.workSpots?.values?.() || []) {
      if (o.id === d.id) return true;
      if (!/nell|scratch|tally|frame|logbook/.test(o.id)) continue;
      const q = typeof o.pos === "function" ? o.pos(tmp) || tmp : o.pos;
      if (q && Math.hypot(q.x - d.pos.x, q.y - d.pos.y, q.z - d.pos.z) < 0.7) return true;
    }
    return false;
  };
  const hint = (id, text) => {
    state.run.hints ||= [];
    if (!state.run.hints.includes(id)) state.run.hints.push(id);
    api.caption(text);
    bus.emit("hint", { id });
  };
  function finds() {
    const f = state.run.flags, list = [
      { id: "nell", pos: at("places", "nell", PLACES.cottage[0] + 0.9, PLACES.cottage[2] + 0.85, PLACES.cottage[1] + 0.3), radius: 2.4, label: "Read the letter", hold: 0.6, use() {
        page("page.nell", "A letter");
      } },
      { id: "logbook", pos: at("tower", "logbook", 0.6, TOP + 0.85, -0.4), radius: 1.9, label: "Read the open page", use() {
        page("page.elias", "The logbook");
      } },
      { id: "scratch", pos: at("tower", "bed_5_scratch", -1.9, Y.bunk + 0.3, -1.2), radius: 2.2, label: "Look under the fifth bed", hold: 0.8, use() {
        hint("scratch", "scratched in the iron: ONE OF US HAS TO BE AWAKE");
        api.sound("cloth", { gain: 0.3 });
      } },
      { id: "frame", pos: at("tower", "photo_20", 1.5, Y.watch + 1.6, -1.9), radius: 2, label: "Look at the last frame", hold: 0.4, use() {
        hint("frame", state.run.night < 2 ? "nineteen keepers. The twentieth frame is empty" : state.run.night < 4 ? "there is something in the twentieth frame now. Somebody in a yellow coat" : "the twentieth frame has you in it");
      } },
      { id: "tally", pos: at("tower", "tally", -3, Y.cellar + 1.5, 0), radius: 2.6, label: "Count the marks", hold: 1.2, when: () => !!f.cellarOpen || state.run.night > 4, use() {
        hint("tally", "in fives, floor to ceiling. Twenty-one thousand nine hundred. One for every day");
      } }
    ];
    for (const d of list) if (!taken(d)) addSpot(api, { when: () => true, ...d });
  }
  function* restless(n) {
    const f = state.run.flags;
    yield () => f.knockedBack;
    while (state.clock.h < 9.3) {
      const wait = 55 + ctx.rng() * 130, end = ctx.time.now + wait;
      yield () => ctx.time.now > end || f.atDoor && !f.cellarSaid;
      if (f.atDoor) yield 9;
      yield () => !(S.enemies?.rush > 1) && !S.voice?.busy || ctx.time.now > end + 40;
      if (state.clock.h > 9.5) return;
      yield* knocks(api, 3, { quiet: true });
      (f.oddKnocks ||= []).push(+(state.clock.h + (n - 1) * 10).toFixed(2));
      if (f.atDoor && !f.cellarSaid) {
        f.cellarSaid = true;
        yield 1;
        yield api.say("passenger.n2.cellar", { pos: new V(0, TOP + 1.6, 5.4) });
      }
    }
  }
  function* helmet() {
    yield 0.9;
    api.caption("brass, being screwed shut");
    for (let i = 0; i < 3; i++) {
      api.sound("bulb_screw", { gain: 0.9, rate: 0.55 - i * 0.03 });
      yield 1.25;
    }
    api.sound("step_metal", { gain: 0.5, rate: 0.6 });
    yield 0.8;
    const t0 = ctx.time.now;
    api.caption("breathing, inside the helmet");
    bus.emit("tape:helmet", {});
    for (let i = 0; ctx.time.now - t0 < 10.9; i++) {
      api.sound(i % 2 ? "breath_out" : "breath_in", { gain: 0.9, rate: 0.7 });
      yield Math.min(1.84, Math.max(0.05, 11 - (ctx.time.now - t0)));
    }
    api.sound("click", { gain: 0.6 });
    bus.emit("tape:end", { n: 7, breath: ctx.time.now - t0 });
  }
  bus.on("tape:found", ({ n }) => {
    if (!state.perm.tapes.includes(n)) {
      state.perm.tapes.push(n);
      ctx.save.savePerm();
    }
  });
  bus.on("voice:end", ({ line, done }) => {
    if (line === "elias.tape7" && done) api.run(helmet(), "helmet");
  });
  return { start(n) {
    finds();
    if (n < 3) api.run(restless(n), "restless knocks");
  } };
}

// js/story/night3.js
function* castaway(api) {
  const { ctx, state } = api, f = state.run.flags;
  if (f.castaway || ctx.rng.chance(0.35)) return;
  f.castaway = true;
  const n = ctx.rng.pick([1, 2]), r = yield* caller(api, { who: "castaway", model: n === 1 ? "sailor4" : "sailor1", lines: CASTAWAY(n), wait: 45 });
  if (r.out === "in") {
    f.savedCastaway = true;
    ctx.sys.money?.earn?.(25, "castaway");
    api.log("Somebody real came to the door. Dripping. I nearly did not open it.");
    const h = r.h;
    if (h?.root) {
      h.play?.("walk_slow", { loop: true });
      for (let t = 0; t < 4; t += 1 / 30) {
        const k = t / 4;
        h.root.position.set(-1.6 * k, TOP, 5.7 - 5.6 * k);
        h.root.rotation.y = 0.3 * k;
        yield 1 / 30;
      }
      h.play?.("sit", { loop: true });
      h.root.rotation.y = 1.2;
    }
    yield () => state.mode === "dawn";
  } else {
    r.h?.dispose?.();
    if (r.out === "away" || r.out === "none") {
      api.caption("wet footsteps, going back the way they came");
      f.turnedAway = true;
    }
  }
}
function straight(list) {
  const a = list[0], z = list.at(-1);
  if (!z || a === z) return;
  const at = (b) => a.x1 + (z.x1 - a.x1) * (b.z - a.z) / (z.z - a.z), k = Math.max(...list.map((b) => at(b) - b.x1));
  for (const b of list) {
    const x = at(b) - k;
    b.x += x - b.x1;
    b.x1 = x;
  }
}
function* ten(api, again = false) {
  const { ctx, state } = api;
  if (!again) {
    ctx.sys.bodies?.storm?.(10, 7);
    straight(state.bodies.filter((b) => b.until));
  }
  const bellRun = api.run((function* () {
    let i = 0;
    while (state.clock.h < 7) {
      ctx.bus.emit("bell", { left: (7 - state.clock.h) * 72, first: i++ === 0, storm: true });
      yield 2.9;
    }
  })(), "storm bell");
  if (!again) {
    yield 3;
    yield api.say("june.n3.eye");
    yield 9;
    yield api.say("june.n3.ten");
  }
  yield () => state.clock.h >= 6.72;
  yield api.say("june.n3.wind");
  yield () => state.clock.h >= 7;
  bellRun.stop();
  const got = state.bodies.filter((b) => b.until && ["slab", "logged"].includes(b.phase)).length;
  api.log(got ? `Ten on the sand. I brought in ${["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "all ten"][got]}.` : "Ten on the sand. I did not get to any of them.");
}
function* marigold(api) {
  const { ctx, state } = api, f = state.run.flags;
  ctx.sys.audio?.duck?.(20);
  yield api.say("june.n3.marigold");
  const open = api.sound("static", { gain: 0.1, loop: true });
  api.onEnd(() => open?.stop?.());
  api.caption("the line stays open");
  yield () => state.clock.h >= 9.33;
  open?.stop?.(2);
  const i = yield api.choice(["It’s 2022, June.", "I can hear you. Hold on."], { timeout: 18 });
  yield 0.6;
  if (i === 0) {
    (f.said ||= []).push("reply.n3.a");
    ctx.sys.audio?.hush?.(7);
    yield 5.5;
    yield api.say("june.n3.truth");
    f.toldJune = true;
    ctx.sys.bodies?.name?.(4, "june");
    ctx.bus.emit("achievement", { id: "what_year_is_it" });
    api.log("I told June what year it is. She stayed on the line. I wrote her name in the Book.");
    yield 4;
    yield api.say("june.n3.stay");
  } else if (i === 1) {
    (f.said ||= []).push("reply.n3.b");
    yield api.say("june.n3.coming");
  } else yield api.say("june.n3.silence");
}
var FAR = 1600;
var NEAR = 900;
var night3_default = {
  title: "Storm",
  before(api, at) {
    DIST[3] = at > 0.5 ? NEAR : FAR;
  },
  setup(api, at) {
    api.onEnd(() => {
      DIST[3] = NEAR;
    });
    let n = 0;
    const out = api.ctx.bus.on("flood:drain", () => {
      const two = !n++;
      api.caption("the water goes out. Somebody was waiting for the door");
      walksIn(api, 0, { at: [2.3, 7.4] });
      if (two || api.ctx.rng.chance(0.4)) walksIn(api, 1, { at: [-2.6, 8.1] });
    });
    api.onEnd(() => out?.());
    const f = api.state.run.flags;
    f.soup = false;
    f.asked = false;
    if (!at) {
      f.castaway = false;
    }
  },
  events: [
    { h: 0.03, id: "greeting", *run(api) {
      yield 3;
      yield api.say("june.n3.greeting");
      yield 1.5;
      yield api.say("june.n3.list");
      api.log("June’s list: Corran at quarter past eleven. Dunlin at six, if she is still coming.");
      yield 3;
      yield api.say("june.n3.forecast");
    } },
    { h: 0.5, id: "nearer", *run(api) {
      const { ctx, state } = api, P = state.player, W = ctx.sys.weather;
      W?.strike?.(2600, 0.05);
      ctx.bus.emit("north:seen", { dist: DIST[3] });
      yield 3;
      DIST[3] = NEAR;
      yield 17;
      yield () => P.y > TOP + 9 || P.room === "outside" || state.clock.h > 0.95;
      W?.strike?.(1100, 0.04);
      yield 0.5;
      state.run.flags.nearer = true;
      ctx.bus.emit("north:seen", { dist: DIST[3] });
    } },
    { h: 1, id: "flood", *run(api) {
      const S = api.ctx.sys;
      S.player?.shake?.(0.4);
      api.sound("tower_groan", {});
      api.caption("water, coming up the well");
      yield 2;
      S.flood?.start?.();
      yield 5;
      yield api.say("june.n3.flood");
    } },
    { h: 1.25, id: "ship1", *run(api) {
      api.ctx.sys.ships?.spawn?.({ id: "corran" });
    } },
    { h: 1.67, id: "push1", *run(api) {
      yield* api.push(2);
    } },
    { h: 2, id: "bell1", *run(api) {
      yield* bell(api, null, null, { line: "june.sys.bell1" });
    } },
    { h: 2.5, id: "feet", *run(api) {
      yield api.say("june.n3.feet");
    } },
    { h: 3, id: "knocks", *run(api) {
      yield* knocks(api, 3, { under: true });
      api.log("The knocks came up through the water.");
    } },
    { h: 3.33, id: "push2", *run(api) {
      yield* api.push(2, { bloated: true }, 25);
    } },
    { h: 4, id: "eye", *run(api) {
      yield* ten(api);
    }, skip(api) {
      if (api.state.clock.h < 7) api.run(ten(api, true), "eye");
    } },
    { h: 5.6, id: "annie", *run(api) {
      const w = api.ctx.sys.tower?.anchor?.("window_kitchen_b_out", new api.ctx.THREE.Vector3());
      if (!w) return;
      yield () => api.state.player.room === "kitchen" || api.state.clock.h > 7;
      if (api.state.player.room !== "kitchen") return;
      yield* annie(api, { x: w.x, y: w.y - 1.1, z: w.z, yaw: Math.atan2(-w.x, w.z), line: "annie.n3.window", near: 4, until: 30 });
    } },
    { h: 7.25, id: "tangle", *run(api) {
      const E = api.ctx.sys.enemies;
      yield () => (E?.quietFor ?? 99) >= 20 || api.state.clock.h > 7.5;
      const e = E?.spawn?.("tangle", {});
      api.ctx.sys.flood?.stop?.();
      api.sound("rope", { gain: 1 });
      api.caption("rope, creaking, inside the walls");
      yield 5;
      yield api.say("june.n3.stairs");
      yield () => !e || e.gone;
      if (e?.freed) api.log(`Five men in one net. I cut ${["none", "one", "two", "three", "four", "all five"][e.freed]} of them out.`);
    } },
    { h: 7.6, id: "castaway", *run(api) {
      yield* castaway(api);
    } },
    { h: 8, id: "fake", *run(api) {
      const s = api.ctx.sys.ships?.spawn?.({ id: "dunlin", fake: true });
      yield 4;
      yield api.say("june.n3.dunlin");
      if (!s) return;
      yield () => s.gone || s.phase === "landed" || s.phase === "refused";
      yield 2;
      yield api.say(s.phase === "landed" ? "june.sys.fakein" : "june.sys.refused");
    } },
    { h: 8.33, id: "push3", *run(api) {
      yield* api.push(2);
    } },
    { h: 9, id: "marigold", *run(api) {
      yield* marigold(api);
    } },
    { h: 9.5, id: "calm", *run(api) {
      api.ctx.sys.flood?.stop?.();
    } }
  ]
};

// js/story/night4.js
var atWreck = (S) => Math.hypot(S.player.x - PLACES.wreck[0], S.player.z - PLACES.wreck[1]) < 24;
function* trip(api) {
  const { ctx, state } = api, L = state.lamp, P = state.player, f = state.run.flags, V = ctx.THREE.Vector3;
  yield () => !L.on || state.clock.h > 6.9;
  if (L.on) return;
  f.dark = true;
  ctx.sys.audio?.hush?.(4);
  yield 3.5;
  api.caption("the hum stops. Everything it was covering is still there");
  api.run((function* () {
    const lit = () => L.on;
    yield 9;
    for (let i = 0; i < 5 && !lit(); i++) {
      walksIn(api, i, { stop: lit });
      yield 13 + ctx.rng() * 8;
    }
  })(), "to the stove");
  api.run((function* () {
    yield 16;
    if (!atWreck(state)) yield api.say("dead.warm", { pos: new V(0, TOP + 1.5, 9) });
  })(), "warm");
  let d = null;
  api.run((function* () {
    yield () => P.boat || state.clock.h > 7;
    if (!P.boat) return;
    yield 7;
    yield api.say("june.n4.rowing");
    f.rowed = true;
  })(), "rowing");
  api.run((function* () {
    yield () => atWreck(state) && !P.boat || state.clock.h > 7;
    if (!atWreck(state)) return;
    f.boarded = true;
    api.log("Aboard her. The table is laid. Somebody is winning at cards below.");
    const p = ctx.sys.wreck?.patrol?.() || [[PLACES.wreck[0], PLACES.wreck[1]]];
    d = ctx.sys.enemies?.spawn?.("diver", { x: p[2]?.[0] ?? p[0][0], z: p[2]?.[1] ?? p[0][1], y: p[0][2], path: p, face: ctx.rng.chance(0.25) ? "elias" : null });
    yield () => !atWreck(state) || P.boat;
    if (d && !d.gone) ctx.sys.enemies?.remove?.(d);
  })(), "diver");
  api.run((function* () {
    const A = ctx.sys.wreck?.anchor?.("annie", new V());
    if (!A) return;
    yield () => atWreck(state) && P.y > A.y - 2 && Math.hypot(P.x - A.x, P.z - A.z) < 7.5 && !P.boat || state.clock.h > 7.2;
    if (!atWreck(state)) return;
    const s = yield* annie(api, { x: A.x, y: A.y, z: A.z, yaw: Math.atan2(P.x - A.x, -(P.z - A.z)), line: "annie.n4.bed", more: "annie.n4.why", near: 3.6, until: 70 });
    if (s) f.annieBed = true;
  })(), "annie aboard");
  yield () => L.on || state.clock.h >= 10;
  if (!L.on) return;
  yield 1.6;
  yield api.say("june.n4.relit");
  f.relit = state.clock.h;
}
var PLACED = [[2.4, 8.8], [-9.4, -3.5], [6.2, 18.4], [-15.5, 1.6], [-3.6, 20.5]];
function* washedUp(api) {
  const { ctx, state } = api, P = state.player, b = ctx.sys.bodies?.spawn?.(null, null, { away: true });
  yield 2;
  yield api.say("june.n4.bell");
  if (!b) return;
  yield () => b.phase === "lost" || b.touched || state.clock.h > 9.5;
  if (b.phase !== "lost") return;
  yield () => !P.boat && P.room !== "wreck" && Math.hypot(P.x - PLACES.wreck[0], P.z - PLACES.wreck[1]) > 60 || state.clock.h > 9.5;
  if (state.clock.h > 9.5) return;
  yield 1.5;
  const open = PLACED.filter(([x2, z2]) => Math.hypot(P.x - x2, P.z - z2) > 11), [x, z] = ctx.rng.pick(open.length ? open : PLACED), L = state.run.lost, i = L.indexOf(b.who);
  if (i >= 0) L.splice(i, 1);
  Object.assign(b, { x, z, y: groundHeight(x, z), x1: x, calm: true, bell: 1e9, phase: "ashore", yaw: ctx.rng.range(-3, 3), t: 0 });
  if (!state.bodies.includes(b)) state.bodies.push(b);
  state.run.flags.placed = [x, z];
  ctx.bus.emit("body:placed", { body: b });
  yield () => Math.hypot(P.x - x, P.z - z) < 7 || b.phase !== "ashore";
  api.caption("the one from the beach. Nobody carried him here");
  yield () => b.phase === "logged" || b.phase === "lost";
  if (b.phase === "logged") api.log(`${b.name}. I did not find him on the beach.`);
}
var night4_default = {
  title: "No Fuel",
  checkpoint: 2.75,
  setup(api, at) {
    const f = api.state.run.flags;
    if (!at) {
      for (const h of api.state.run.hidden) if (h.night === 4 && h.i === 3) h.i = api.ctx.rng.pick([0, 2]);
    }
    f.soup = false;
    f.asked = false;
    if (!at) {
      f.dark = f.rowed = f.boarded = f.relit = false;
    }
    if (at > 2.77) api.run(trip(api), "trip");
    if (at >= 7) inCellar(api);
  },
  events: [
    { h: 0.05, id: "quiet", *run(api) {
      yield 4;
      api.caption("the radio is silent");
    } },
    { h: 0.5, id: "sum", *run(api) {
      const L = api.state.lamp;
      const all = Math.round((L.fuel + L.cans * 25 + api.state.clock.h * 10) / 5) * 5;
      api.log(`${all} litres, and nothing else on the rock. The lamp drinks ten an hour. I have done the sum three times.`);
      yield 1;
      api.caption(all === 45 ? "forty-five litres. The lamp burns ten an hour" : `${all} litres. The lamp burns ten an hour`);
    } },
    { h: 1, id: "bell1", *run(api) {
      yield* bell(api, null, null, {});
    } },
    { h: 1.5, id: "push1", *run(api) {
      yield* api.push(2);
    } },
    { h: 2.77, id: "low", *run(api) {
      const S = api.state;
      api.run(trip(api), "trip");
      yield api.say("june.n4.low");
      const i = yield api.choice(["I’m going out for the fuel.", "What happens at five minutes?"], { timeout: 10 });
      if (i >= 0) {
        (S.run.flags.said ||= []).push(["reply.n4.a", "reply.n4.b"][i]);
        yield 0.5;
        yield api.say(["june.n4.re.a", "june.n4.re.b"][i]);
      }
      api.log("Dead low water at one. Put the lamp out. Four minutes, not five.");
    } },
    { h: 5, id: "bell2", *run(api) {
      yield* washedUp(api);
    } },
    { h: 6.17, id: "chain", *run(api) {
      const { ctx, state } = api, P = state.player;
      ctx.sys.tower?.openDoor?.("trapdoor", 1);
      ctx.sys.tower?.chainLaid?.(true);
      api.sound("chain", { pos: new ctx.THREE.Vector3(1.6, TOP, 1.4), gain: 0.5 });
      state.run.flags.cellarOpen = true;
      const t = new ctx.THREE.Vector3(1.6, TOP, 1.4);
      ctx.sys.tower?.anchor?.("trapdoor", t);
      yield () => P.room === "kitchen" && Math.hypot(P.x - t.x, P.z - t.z) < 4.2 || state.clock.h > 9;
      if (state.clock.h > 9) return;
      api.caption("the cellar is open. The chain is laid out on the floor, link by link");
      api.log("The cellar is open. The chain is undone link by link and laid out on the floor, very neat.");
    } },
    { h: 6.2, id: "silas", *run(api) {
      const { state, ctx } = api, P = state.player;
      yield () => state.lamp.on || state.clock.h > 9;
      if (state.clock.h <= 9) {
        yield 3;
        yield* stairs(api);
      }
      const s = inCellar(api);
      yield 4;
      yield () => P.room === "kitchen" && !ctx.sys.voice?.busy;
      yield 1;
      yield s.say("silas.n4.chain");
    } },
    { h: 7.1, id: "list", *run(api) {
      yield api.say("june.n4.list");
    } },
    { h: 7.33, id: "push2", *run(api) {
      const S = api.state, f = S.run.flags;
      yield () => f.relit && S.clock.h > f.relit + 1.2 || S.clock.h > 8.4;
      yield* api.push(2, { bloated: true });
    } },
    // never while you are still carrying the first drum
    { h: 7.75, id: "bell3", *run(api) {
      api.ctx.sys.ships?.spawn?.({ id: "hester" });
      yield* bell(api, null, null, { line: "june.sys.bell2" });
    } },
    { h: 8.75, id: "bell4", *run(api) {
      const b = yield* bell(api, null, null, { opts: { tape: 7 }, line: "june.sys.bell3" });
      if (b?.phase === "logged") api.state.run.flags.tape7 = true;
    } },
    { h: 9, id: "push3", *run(api) {
      yield* api.push(2);
    } },
    { h: 9.5, id: "roll", *run(api) {
      const P = api.state.player, V = api.ctx.THREE.Vector3;
      yield api.say("silas.n4.roll", { pos: new V(P.x * 0.2, Math.max(TOP, P.y - 3), P.z * 0.2) });
      api.log("“Ring her bell and call the roll. They only ever wanted calling in.”");
    } }
  ]
};

// js/story/night.js
var NIGHTS = [null, night1_default, night2_default, night3_default, night4_default, night5_default];
var WORD = ["", "One", "Two", "Three", "Four", "Five"];
var KEEP = ["tide", "lamp", "stir", "ships", "bodies", "money", "enemies", "spots", "flood", "scares", "wreck", "marigold"];
function create(ctx) {
  const { state, bus, save } = ctx, R = createRunner(ctx), C = state.clock;
  let def = null, done = /* @__PURE__ */ new Set(), lastHour = -1, over = false, title = null, cleanups = [], extras = null, held = false;
  const QUIET = 20;
  const api = {
    ctx,
    state,
    run: (g, n) => R.run(g, n),
    say: createSay(ctx),
    word: WORD,
    get def() {
      return def;
    },
    get scenes() {
      return R.active;
    },
    onEnd: (f) => cleanups.push(f),
    // tidy-up when this night or scene ends
    choice: (list, o) => ctx.sys.ui?.choice ? ctx.sys.ui.choice(list, o) : Promise.resolve(0),
    sound: (n, o) => ctx.sys.audio?.play?.(n, { loop: false, ...o }),
    // once, unless the scene asks for a loop
    caption: (text) => bus.emit("sound:key", { text }),
    fade: (to, s, col) => {
      ctx.sys.render?.fade?.(to, s, col);
    },
    log: (text) => {
      (state.run.log ||= []).push(text);
    },
    // after every rush the sea gives you at least 20 seconds. wait: the longest the story will stand back for it
    *push(n = 2, o = {}, wait = 45) {
      const E = ctx.sys.enemies, end = ctx.time.now + wait;
      yield () => !E || !E.rush && E.quietFor >= QUIET || E.rush > 0 && ctx.time.now > end;
      E?.push?.(n, o);
    },
    async init() {
      title = createTitle(ctx, api);
      extras = createExtras(ctx, api);
      bus.on("ready", () => api.toTitle());
      const E = ctx.sys.enemies;
      if (E) {
        const { spawn, fixed } = E;
        let own = false;
        E.fixed = (dt) => {
          own = true;
          try {
            fixed(dt);
          } finally {
            own = false;
          }
        };
        E.spawn = (type, o = {}) => own && type === "climber" && !o.planned && (state.run.night === 5 || !E.rush && E.quietFor < QUIET) ? null : spawn(type, o);
      }
    },
    newRun(swap) {
      const seed = (ctx.flags.seed || ctx.rng() * 4294967295) >>> 0;
      state.run = freshRun(seed);
      ctx.rng.seed(seed);
      bus.emit("run:new", { seed });
      if (swap) ctx.sys.money?.applySwap?.(swap);
      if (!state.perm.openingDone && !ctx.flags.skipOpening) api.opening();
      else {
        save.saveRun({ night: 1, h: 0 });
        api.start(1);
      }
    },
    continueRun() {
      const at = save.loadRun();
      if (!at) return api.newRun();
      api.start(at.night, { at: at.h, cp: state.run.cp });
    },
    clear() {
      over = false;
      R.stopAll();
      ctx.sys.voice?.stop?.();
      for (const f of cleanups.splice(0)) try {
        f();
      } catch (e) {
        console.warn(e);
      }
      title?.hide();
      done = /* @__PURE__ */ new Set();
      lastHour = -1;
      C.running = false;
      state.player.frozen = false;
      ctx.camHold = null;
      ctx.reset();
    },
    opening() {
      api.clear();
      state.mode = "opening";
      state.run.night = 1;
      state.clock.h = 0;
      R.run(opening(api), "opening");
    },
    start(n, { at = 0, cp = null } = {}) {
      def = NIGHTS[n];
      if (!def) return api.toTitle();
      state.run.night = n;
      held = false;
      ctx.rng.seed((state.run.seed ^ n * 7919 ^ Math.round(at * 100)) >>> 0);
      C.h = at;
      def.before?.(api, at);
      api.clear();
      def = NIGHTS[n];
      C.h = at;
      C.checkpoint = at > 0;
      state.mode = "night";
      if (at > 0 && cp) {
        for (const k of KEEP) if (cp[k] !== void 0) try {
          ctx.sys[k]?.restore?.(structuredClone(cp[k]));
        } catch (e) {
          console.warn("restore", k, e);
        }
      }
      for (const e of def.events) if (e.h < at) {
        done.add(e.id);
        e.skip?.(api);
      }
      if (def.weather) {
        const w = def.weather.filter((x) => x[0] <= at).pop();
        ctx.sys.weather?.set?.(w ? w[1] : "calm", 0);
      }
      const s = def.spawn?.(at) || [0, ctx.map.TOP, 5.9, 0];
      ctx.sys.player?.teleport?.(s[0], s[1], s[2], s[3]);
      ctx.sys.player?.freeze?.(false);
      state.player.coat = state.run.coat !== false;
      if (!ctx.sys.player) Object.assign(state.player, { x: s[0], y: s[1], z: s[2] });
      if (!at) {
        state.player.hp = 100;
        state.player.battery = 1;
      }
      if (at > 0) {
        const P = state.player;
        P.hp = Math.max(P.hp, 70);
        P.cold = Math.min(P.cold, 30);
        P.stamina = 1;
        P.battery = Math.max(P.battery ?? 1, 0.5);
        const L = state.lamp, D = state.door;
        L.spare = Math.max(L.spare, 2);
        if (L.bulbs.indexOf(0) !== L.bulbs.lastIndexOf(0)) L.bulbs[L.bulbs.indexOf(0)] = 1;
        if (n !== 4) L.fuel = Math.max(L.fuel, 20);
        D.hp = Math.max(D.hp, D.max * 0.5);
      }
      def.setup?.(api, at);
      extras?.start(n, at);
      C.running = true;
      api.fade(1, 0);
      api.fade(0, 2.5);
      ctx.sys.ui?.card?.(at ? ctx.sys.ui.screens.clock(at) : "Night " + WORD[n], at ? "" : def.title, 4);
      bus.emit("night:start", { n, at });
    },
    skipTo(h) {
      C.h = h;
    },
    // debug: everything before h still plays, close together
    fixed(dt) {
      title?.fixed(dt);
      R.step(dt);
      if (state.mode !== "night" || !C.running || over) return;
      const a = C.h;
      C.h += dt * C.rate;
      if (Math.floor(C.h) !== lastHour) {
        lastHour = Math.floor(C.h);
        bus.emit("night:hour", { h: lastHour });
      }
      for (const w of def.weather || []) if (w[0] > a && w[0] <= C.h) ctx.sys.weather?.set?.(w[1], w[2] ?? 60);
      const cp = def.checkpoint ?? 5;
      if (!C.checkpoint && C.h >= cp) {
        C.checkpoint = true;
        api.checkpoint(cp);
      }
      for (const e of def.events) if (e.h <= C.h && !done.has(e.id)) {
        done.add(e.id);
        bus.emit("big", { id: `n${state.run.night}.${e.id}` });
        R.run(e.run(api), e.id);
      }
      if (C.h >= 10 && state.lamp.level <= 0 && state.stir < 99) {
        C.h = 9.999;
        if (!held) {
          held = true;
          api.caption("it will not get light until the lamp is lit");
        }
        return;
      }
      if (C.h >= 10) {
        C.h = 10;
        C.running = false;
        if (state.player.caught > 0) revive();
        bus.emit("night:end", { n: state.run.night });
        state.mode = "dawn";
        R.run(def.dawn ? def.dawn(api) : dawn(api), "dawn");
      }
    },
    checkpoint(h = C.h) {
      const cp = {};
      for (const k of KEEP) {
        const v = ctx.sys[k]?.snapshot?.();
        if (v !== void 0) cp[k] = v;
      }
      state.run.cp = structuredClone(cp);
      save.saveRun({ night: state.run.night, h });
      bus.emit("saved", {});
    },
    finishNight() {
      const n = state.run.night + 1;
      delete state.run.cp;
      state.run.night = n;
      save.saveRun({ night: n, h: 0 });
      api.start(n);
    },
    // dawn is over
    lost(text) {
      if (over) return;
      over = true;
      C.running = false;
      state.run.deaths++;
      state.perm.deaths = (state.perm.deaths || 0) + 1;
      save.savePerm();
      R.stopAll();
      ctx.camHold = null;
      const at = save.peekRun()?.at;
      const now = state.run, v = save.peekRun();
      if (v?.run) {
        state.run = v.run;
        v.run.deaths = now.deaths;
        save.saveRun(v.at);
        state.run = now;
      }
      api.fade(1, 1.2);
      bus.emit("lost", {});
      R.run((function* () {
        yield 2.4;
        state.mode = "dead";
        ctx.sys.ui?.open?.("dead", { text, at });
      })(), "lost");
    },
    finale(gen, name) {
      if (state.mode === "ending") return;
      over = true;
      C.running = false;
      R.stopAll();
      ctx.sys.voice?.stop?.();
      R.run(gen, name);
    },
    endingThree: () => api.finale(endingThree(api), "ending three"),
    toTitle() {
      api.clear();
      state.mode = "title";
      state.paused = false;
      title?.show();
      ctx.sys.ui?.open?.(state.perm.seenWarning ? "title" : "warning", { then: () => ctx.sys.ui.open("title") });
    },
    end(id, o) {
      over = true;
      C.running = false;
      state.run.ending = id;
      state.mode = "ending";
      state.perm.endings[id] = (state.perm.endings[id] || 0) + 1;
      state.perm.runs++;
      state.perm.service++;
      for (const n of state.run.named) if (!state.perm.book.includes(n)) state.perm.book.push(n);
      save.savePerm();
      save.clearRun();
      bus.emit("ending", { id });
      ctx.sys.ui?.open?.("ending", o);
    },
    update(dt) {
      title?.update(dt);
      const h = ctx.camHold;
      if (h) {
        ctx.camera.position.copy(h.pos);
        ctx.camera.up.set(0, 1, 0);
        ctx.camera.lookAt(h.look);
        if (h.roll) ctx.camera.rotateZ(h.roll);
      }
    }
    // a scene can hold the camera
  };
  bus.on("player:dead", () => {
    if (state.mode === "night") return api.lost("The sea kept you.");
    revive();
  });
  function revive() {
    const P = state.player;
    ctx.sys.player?.reset?.();
    P.hp = Math.max(P.hp, 45);
    ctx.sys.player?.teleport?.(0, ctx.map.TOP + 0.05, 6.4, 0);
    ctx.sys.player?.freeze?.(false);
    ctx.sys.render?.fade?.(0, 2);
  }
  bus.on("stir:wake", (d) => {
    if (d.ending) {
      api.endingThree?.() ?? api.lost("The light went out.");
    } else api.lost("The light went out. Something moved underneath you.");
  });
  return api;
}
export {
  create as default
};
