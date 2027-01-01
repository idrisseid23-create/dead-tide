import {
  knocks,
  talk
} from "./part-MPFG2EII.js";
import {
  slabAt
} from "./part-XTEPFF34.js";
import {
  Kit
} from "./part-6NO47MMP.js";
import {
  coast,
  groundHeight
} from "./part-XLOGB446.js";
import {
  PATHS,
  PLACES,
  TOP
} from "./part-QM752ERP.js";
import {
  makeRng
} from "./part-2SAEKNQP.js";

// js/story/beats.js
function addSpot(api, d) {
  const { ctx } = api, off = ctx.sys.interact?.add?.(d) ?? (ctx.workSpots?.set(d.id, d), () => ctx.workSpots?.delete(d.id));
  api.onEnd(() => off?.());
  return off;
}
function* bell(api, who, kind, { line = null, wait = 2, opts = {}, log = true } = {}) {
  const b = api.ctx.sys.bodies?.spawn?.(who, kind, opts);
  yield () => !b || b.phase !== "washing";
  yield wait;
  if (line) yield api.say(line);
  if (!b) return null;
  yield () => b.phase === "logged" || b.phase === "lost" || b.phase === "saved" || b.phase === "died";
  if (log && b.phase === "logged") api.log(`${b.name}. Logged and locked.`);
  return b;
}
function* annie(api, { x, y, z, yaw = 0, pose = "stand", line = null, more = null, near: near2 = 4.5, until: until2 = 60, hum = false, coat = true, give = true }) {
  const { ctx, state } = api, V2 = ctx.THREE.Vector3, P = state.player, f = state.run.flags, at = new V2(x, y, z), head = new V2(x, y + (pose === "sit_edge" ? 0.75 : 1.05), z), a = ctx.sys.humans?.spawn?.("annie", { pos: at, yaw, lod: 0 });
  a?.pose?.(pose);
  api.onEnd(() => a?.dispose?.());
  ctx.bus.emit("annie", { x, y, z, night: state.run.night });
  const dist = () => Math.hypot(P.x - x, (P.y - y) * 1.4, P.z - z), facing = () => {
    const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz) || 1;
    return (Math.sin(P.yaw) * dx - Math.cos(P.yaw) * dz) / d;
  };
  const water = api.run((function* () {
    for (; ; ) {
      ctx.sys.particles?.burst?.("drip", head, { n: 2, spread: 0.22 });
      if (dist() < 12) api.sound("drip", { pos: head, gain: 0.5 });
      yield 0.4 + ctx.rng() * 0.3;
    }
  })(), "annie water"), end = ctx.time.now + until2;
  if (hum) api.sound("tune", { pos: head, gain: 0.22, rate: 1.5 });
  let spoke = false, given = false;
  const has = () => give && !!state.run.items.button && !f.buttonGiven && P.coat, off = give ? addSpot(api, { id: "annie.button", pos: new V2(x, head.y - 0.25, z), radius: 2.6, label: "Give her the button", hold: 0.8, when: () => spoke && !given && has(), use() {
    given = true;
  } }) : null;
  yield () => dist() < near2 && facing() > 0.5 || ctx.time.now > end;
  if (ctx.time.now <= end && line) {
    if (coat && !P.coat) {
      api.caption("she looks at your sleeves, and does not say anything");
      f.annieSilent = state.run.night;
      yield 5;
    } else {
      yield 0.9;
      a?.look?.(ctx.camera.position);
      yield api.say(line, { pos: head });
      spoke = true;
      let said = false, t = ctx.time.now + 2.2;
      yield () => {
        if (more && !said && !has() && ctx.time.now > t) {
          said = true;
          t = 1e9;
          if (dist() < near2 * 1.6) api.say(more, { pos: head });
        }
        return given || (has() ? dist() > near2 * 2.4 || ctx.time.now > end + 40 : facing() < 0.1 || dist() < 1.4 || dist() > near2 * 2.2 || ctx.time.now > end + 15);
      };
      if (given) {
        yield* button(api, pose === "stand" ? a : null, head);
        yield () => facing() < 0.1 || dist() > near2 * 2.2 || ctx.time.now > end + 60;
      }
    }
  }
  off?.();
  water.stop();
  a?.dispose?.();
  api.sound("splash_small", { pos: at, gain: 0.2 });
  ctx.sys.tower?.puddle?.(x, y, z);
  return spoke;
}
function* button(api, a, head) {
  const { ctx, state } = api;
  state.run.flags.buttonGiven = true;
  delete state.run.items.button;
  a?.play?.("offer", { loop: false });
  api.sound("click", { pos: head, gain: 0.3 });
  yield 1.4;
  yield api.say("annie.button", { pos: head });
  ctx.sys.bodies?.name?.(27, "button");
  ctx.bus.emit("achievement", { id: "hold_on" });
  api.log("I gave her the button. She shut her hand on it. Annie Crowe. I wrote her down.");
  yield 1.2;
  a?.pose?.("stand", 0.6);
}
function walksIn(api, i = 0, { stop = null, at = null } = {}) {
  const { ctx, state } = api, E = ctx.sys.enemies, D = state.door, e = E?.spawn?.("climber", { angle: Math.PI + Math.sin(i * 2.3) * 0.22, planned: true, walks: true });
  if (!e) return null;
  if (at) {
    e.x = at[0];
    e.z = at[1];
    e.y = TOP;
    E.go(e, "walk");
  }
  api.run((function* () {
    const off = () => e.gone || stop?.() || !["swim", "walk"].includes(e.state);
    yield () => off() || e.state === "walk" && Math.hypot(e.x, e.z - 7) < 9;
    if (off() || D.barred && D.hp > 0) return;
    E.go(e, "door");
    yield () => e.gone || e.state !== "door" || Math.hypot(e.x, e.z - 5.1) < 2.6;
    if (e.gone || e.state !== "door" || D.open > 0.5) return;
    if (D.barred) return;
    ctx.sys.spots?.door?.(1);
    yield 7;
    if (!stop?.()) ctx.sys.spots?.door?.(0);
  })(), "comes in");
  return e;
}
function* caller(api, { who, lines, wait = 40, model = who, onSpawn = null }) {
  const { ctx, state } = api, P = state.player, V2 = ctx.THREE.Vector3, door = new V2(0, TOP + 1.2, 4.2), mouth = new V2(0, TOP + 1.62, 5.4), D = state.door, off = [];
  let asked = 0, out = null, talking = false, e = null, h = null;
  for (let i = 0; i < 3; i++) {
    api.sound("knock_door", { pos: door, gain: 1 });
    if (!i) api.caption("somebody is knocking at the front door");
    yield 1.3;
  }
  if (who === "passenger") {
    e = ctx.sys.enemies?.spawn?.("passenger", {});
    onSpawn?.(e);
  } else h = ctx.sys.humans?.spawn?.(model, { pos: new V2(0, TOP, 5.7), yaw: 0, lod: 0 });
  h?.pose?.("stand");
  api.onEnd(() => h?.dispose?.());
  yield 1;
  api.run((function* () {
    yield api.say(lines.knock, { pos: mouth });
  })(), "caller");
  const add = (d) => off.push(addSpot(api, d));
  add({ id: "door.slot", pos: new V2(0, TOP + 1.55, 3.9), radius: 2.1, label: "Look through the slot", hold: 0.3, when: () => !out && !talking && P.room === "kitchen", use() {
    talking = true;
  } });
  let left = wait, said = false;
  while (!out) {
    yield 0.1;
    left -= 0.1;
    if (e?.gone || e && e.state !== "door") {
      out = "hit";
      break;
    }
    if (D.open > 0.6 && P.room === "kitchen") {
      out = "in";
      break;
    }
    if (talking) {
      ctx.sys.tower?.slot?.(true);
      ctx.sys.player?.freeze?.(true, { look: true });
      api.sound("click", { pos: door });
      yield 0.5;
      while (!out) {
        const list = [...asked < 2 ? [asked ? ["b", "Why aren’t you wet?"] : ["a", "Which ship are you from?"]] : [], ["c", "Go away."], ["d", "Come in."]];
        const i = yield api.choice(list.map((q) => q[1]), { timeout: 14 }), k = i >= 0 ? list[i][0] : "x";
        if (k !== "x") (state.run.flags.said ||= []).push("reply.door." + k);
        yield 0.5;
        if (k === "a") {
          asked++;
          yield api.say(lines.ship, { pos: mouth });
        } else if (k === "b") {
          asked++;
          yield api.say(lines.wet, { pos: mouth });
        } else if (k === "c") {
          out = "away";
          if (lines.away) yield api.say(lines.away, { pos: mouth });
        } else if (k === "d") out = "in";
        else break;
      }
      ctx.sys.player?.freeze?.(false);
      ctx.sys.tower?.slot?.(false);
      talking = false;
    }
    if (left < 18 && !said && !out) {
      said = true;
      if (lines.wait) yield api.say(lines.wait, { pos: mouth });
    }
    if (left <= 0 && !out) out = D.barred || who !== "passenger" ? "none" : "self";
  }
  for (const o of off) o?.();
  if (out === "in" || out === "self") {
    D.barred = false;
    ctx.sys.spots?.door?.(1);
    ctx.sys.tower?.bar?.(false);
    if (out === "self") api.caption("the front door opens. You had not barred it");
    yield 1.1;
    if (lines.in) yield api.say(lines.in, { pos: mouth });
    if (e && !e.gone) {
      ctx.sys.enemies.go(e, "in");
    }
    api.run((function* () {
      yield 7;
      ctx.sys.spots?.door?.(0);
    })(), "door shuts");
  } else if (e && !e.gone && e.state === "door") ctx.sys.enemies.go(e, "away");
  return { out, e, h, asked };
}
var PASSENGER = (wet) => ({ knock: wet ? "passenger.n2.wet" : "passenger.n2.knock", ship: "passenger.ship", wet: "passenger.dry", away: "passenger.away", wait: "passenger.wait", in: "passenger.thanks" });
var CASTAWAY = (n) => ({ knock: "castaway." + n, ship: `castaway.${n}.ship`, wet: `castaway.${n}.ship`, away: null, wait: null, in: `castaway.${n}.in` });

// js/story/night2.js
function* passenger(api, wet) {
  const f = api.state.run.flags;
  if (f.passenger) return;
  f.passenger = true;
  const S = api.ctx.sys;
  api.run((function* () {
    yield 5;
    yield api.say("june.n2.door");
  })(), "june door");
  const r = yield* caller(api, { who: "passenger", lines: PASSENGER(wet), onSpawn: (e) => {
    f.atDoor = true;
  } });
  f.atDoor = false;
  const A = (id) => api.ctx.bus.emit("achievement", { id });
  if (r.out === "away") {
    A("we_dont_want_any");
    api.log("A man at the door in a good coat. It was raining on him. He was dry.");
  }
  if (r.out !== "in" && r.out !== "self") return;
  A("good_evening");
  api.log("I let him in. He said thank you. I did not hear him on the stairs.");
  yield () => !r.e || r.e.gone || r.e.state === "fuses";
  if (r.e && !r.e.gone) {
    yield 5;
    yield api.say("june.n2.fuses");
  }
}
function* lowTide(api) {
  const { ctx, state } = api, V2 = ctx.THREE.Vector3, at = new V2(PLACES.throat[0] + 0.9, 0.3, PLACES.throat[1] + 4.5);
  ctx.sys.places?.anchor?.("boots", at);
  ctx.sys.places?.show?.("boots", true);
  let seen = false;
  const q = { id: "boots", pos: at, radius: 2.4, label: "A pair of boots", hold: 0.6, when: () => !seen && state.tide.low, use() {
    seen = true;
    api.caption("laces tied. Socks folded inside. E.T. inked on the tongue");
    api.log("Elias’s boots, in the cave under the north side. Tied, side by side. He took them off himself.");
    state.run.flags.boots = true;
  } };
  const off = ctx.sys.interact?.add?.(q) ?? (ctx.workSpots?.set(q.id, q), () => ctx.workSpots?.delete(q.id));
  api.onEnd(() => off?.());
  yield () => state.clock.h > 7.6;
  off?.();
}
var night2_default = {
  title: "Fog",
  weather: [[0, "fog", 0], [9.6, "mist", 30]],
  // all night, until it lifts
  setup(api, at) {
    const f = api.state.run.flags;
    f.soup = false;
    f.asked = false;
    f.atDoor = f.fakeOut = false;
    if (!at) {
      f.passenger = f.fakeHome = f.cellarSaid = false;
    }
  },
  events: [
    { h: 0.03, id: "greeting", *run(api) {
      yield 3;
      yield* talk(api, "june.n2.greeting", [["reply.n2.a", "How many more?"], ["reply.n2.b", "I’m listening."]], ["june.n2.re.a", "june.n2.re.b"]);
      yield 2;
      yield api.say("june.n2.list");
      api.log("June’s list: Margaret Ross about eleven. Solan about five. Nobody else.");
      yield 5;
      yield api.say("june.n2.forecast");
    } },
    { h: 1, id: "ship1", *run(api) {
      api.ctx.sys.ships?.spawn?.({ id: "margaret" });
      yield 3;
      yield api.say("june.n2.ship1");
    } },
    { h: 1.25, id: "horn", *run(api) {
      yield api.say("june.n2.horn");
    } },
    { h: 1.67, id: "bell1", *run(api) {
      yield* bell(api, null, null, { line: "june.sys.bell1" });
    } },
    { h: 2, id: "push1", *run(api) {
      yield* api.push(2);
    } },
    { h: 2.5, id: "fake", *run(api) {
      const { ctx, state } = api, f = state.run.flags, N = ctx.sys.ships, s = N?.spawn?.({ id: "isobel", fake: true });
      if (!s) return;
      f.fakeOut = true;
      if (N.marks) {
        const m = N.marks[0], k = (N.RULES?.near ?? 185) * 0.45, d = Math.hypot(s.x - m[0], s.z - m[1]) || 1;
        s.x = m[0] + (s.x - m[0]) / d * k;
        s.z = m[1] + (s.z - m[1]) / d * k;
        s.phase = "near";
      }
      s.talk = 40;
      const end = () => s.gone || s.phase === "landed" || s.phase === "refused";
      const ask = api.run((function* () {
        yield 9;
        if (!end()) yield api.say("fake.n2.off");
      })(), "is your light off yet");
      yield end;
      yield 2;
      ask.stop();
      f.fakeOut = false;
      if (!f.fakeHome) return void (yield api.say("june.n2.fakeout"));
      yield api.say("june.n2.fakein");
      yield 2;
      yield () => state.clock.h >= 3.17;
      yield* passenger(api, false);
    } },
    { h: 3.5, id: "knocks", *run(api) {
      const { state, ctx } = api, f = state.run.flags;
      if (f.knockedBack) return;
      yield () => f.atDoor || !f.fakeOut && !(f.fakeHome && !f.passenger) || state.clock.h > 4.1;
      if (f.atDoor) yield 2.5;
      yield* knocks(api);
      if (f.atDoor && !f.cellarSaid) {
        f.cellarSaid = true;
        yield 1;
        yield api.say("passenger.n2.cellar", { pos: new ctx.THREE.Vector3(0, TOP + 1.6, 5.4) });
      }
    } },
    { h: 4, id: "annie", *run(api) {
      const P = api.state.player;
      yield () => P.stairs || api.state.clock.h > 5.5;
      if (!P.stairs) return;
      const a = Math.atan2(P.x, -P.z) - 1.25, y = P.y - 1.25 / Math.PI * 3.6;
      if (y < TOP - 0.1) return;
      yield* annie(api, { x: Math.sin(a) * 2.3, y, z: -Math.cos(a) * 2.3, yaw: a + Math.PI / 2, line: "annie.n2.coat", near: 5, until: 25 });
    } },
    { h: 4.6, id: "voice", *run(api) {
      yield api.say("june.n2.voice");
    } },
    { h: 5, id: "bell2", *run(api) {
      yield* bell(api, null, "grabber", { line: "june.sys.bell2" });
    } },
    { h: 5.5, id: "caller", *run(api) {
      if (!api.state.run.flags.passenger) yield* passenger(api, true);
    } },
    { h: 5.75, id: "push2", *run(api) {
      yield* api.push(2);
    } },
    { h: 6, id: "boots", *run(api) {
      yield* lowTide(api);
    } },
    { h: 7, id: "ship2", *run(api) {
      api.ctx.sys.ships?.spawn?.({ id: "solan" });
      yield 4;
      yield api.say("june.n2.ship2");
    } },
    { h: 7.75, id: "push3", *run(api) {
      yield* api.push(3, { bloated: true });
    } },
    { h: 8.33, id: "bell3", *run(api) {
      api.run(bell(api, null, null, { line: null }), "bell3");
      yield 12;
      const A = api.ctx.sys.audio;
      A?.hush?.(13);
      yield 7;
      const o = api.ctx.THREE.Vector3;
      api.say("dead.breath", { pos: new o(0, 2, 90) });
      api.caption("out in the fog, hundreds of voices breathe in");
      yield 7;
      yield api.say("june.n2.breath");
    } },
    { h: 9.5, id: "footprints", *run(api) {
      api.ctx.sys.tower?.footprints?.(true);
      api.state.run.flags.footprints = true;
      yield () => api.state.mode === "dawn";
    } }
  ]
};

// js/story/shots.js
var V = (api, x, y, z) => new api.ctx.THREE.Vector3(x, y, z);
var ease = (k) => k * k * (3 - 2 * k);
var LAMPF = TOP + 21.6;
function* move(api, a, b, la, lb, s, each) {
  const h = api.ctx.camHold ||= { pos: a.clone(), look: la.clone() }, t0 = api.ctx.time.now;
  for (; ; ) {
    const k = Math.min(1, (api.ctx.time.now - t0) / s), e = ease(k);
    h.pos.lerpVectors(a, b, e);
    h.look.lerpVectors(la, lb, e);
    each?.(k);
    if (k >= 1) return;
    yield 0;
  }
}
var card = (api, id, title, text) => {
  api.end(id, { title, text: text.map((t) => `<p>${t}</p>`).join("") });
};

// js/story/hat.js
var HEADGEAR = /cloth|oilskin|metal/;
var cut = /* @__PURE__ */ new WeakMap();
function split(ctx, mesh, head) {
  const g = mesh.geometry;
  let r = cut.get(g);
  if (r) return r;
  const T = ctx.THREE, J = g.attributes.skinIndex, W = g.attributes.skinWeight, I = g.index, n = I ? I.count : g.attributes.position.count, on = (i) => {
    let w = 0, all = 0;
    for (let k = 0; k < 4; k++) {
      const q = W.getComponent(i, k);
      all += q;
      if (J.getComponent(i, k) === head) w += q;
    }
    return w > all * 0.9;
  }, keep = [], take = [];
  for (let t = 0; t < n; t += 3) {
    const a = I ? I.getX(t) : t, b = I ? I.getX(t + 1) : t + 1, c = I ? I.getX(t + 2) : t + 2;
    (on(a) && on(b) && on(c) ? take : keep).push(a, b, c);
  }
  if (!take.length) {
    r = [null, null];
    cut.set(g, r);
    return r;
  }
  const rest = new T.BufferGeometry();
  for (const k in g.attributes) rest.setAttribute(k, g.attributes[k]);
  rest.morphAttributes = g.morphAttributes;
  rest.morphTargetsRelative = g.morphTargetsRelative;
  rest.setIndex(keep);
  rest.boundingSphere = g.boundingSphere;
  rest.boundingBox = g.boundingBox;
  const m = new T.Matrix4().multiplyMatrices(mesh.skeleton.boneInverses[head], mesh.bindMatrix), map = /* @__PURE__ */ new Map(), pos = [], nor = [], uv = [], col = [], ix = [], v = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(m), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color;
  for (const i of take) {
    let k = map.get(i);
    if (k === void 0) {
      k = map.size;
      map.set(i, k);
      v.fromBufferAttribute(P, i).applyMatrix4(m);
      pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      nor.push(v.x, v.y, v.z);
      if (U) uv.push(U.getX(i), U.getY(i));
      if (C) for (let k2 = 0; k2 < C.itemSize; k2++) col.push(C.getComponent(i, k2));
    }
    ix.push(k);
  }
  const hat = new T.BufferGeometry();
  hat.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  hat.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
  if (U) hat.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  if (C) hat.setAttribute("color", new T.Float32BufferAttribute(col, C.itemSize));
  hat.setIndex(ix);
  r = [rest, hat];
  cut.set(g, r);
  return r;
}
function hatOff(ctx, h) {
  if (!ctx.renderer || !h?.skinned || h.hatless) return null;
  const T = ctx.THREE, g = new T.Group();
  g.name = "hat";
  let any = false;
  for (const m of h.skinned) {
    if (!HEADGEAR.test(m.material?.name || m.name) && !HEADGEAR.test(m.name)) continue;
    const head = m.skeleton.bones.indexOf(h.bones.head);
    if (head < 0) continue;
    const [rest, hat] = split(ctx, m, head);
    if (!hat) continue;
    m.geometry = rest;
    if (/L1/.test(m.name + (m.parent?.name || ""))) continue;
    const q = new T.Mesh(hat, m.material);
    q.castShadow = true;
    q.userData.hat = true;
    g.add(q);
    any = true;
  }
  if (!any) return null;
  h.hatless = true;
  const box = new T.Box3().setFromObject(g), c = box.getCenter(new T.Vector3());
  for (const q of g.children) q.position.set(-c.x, -box.min.y, -c.z);
  return g;
}
function hold(hat, h, where = "L") {
  if (!hat) return;
  h.root.updateWorldMatrix(true, true);
  if (where === "knee") {
    h.root.add(hat);
    hat.position.set(0, 0.13 * h.size, -0.4 * h.size);
    hat.rotation.set(-0.1, 0.25, 0);
    return;
  }
  const b = h.bones["hand" + where], p = b.getWorldPosition(hat.position.clone());
  h.root.worldToLocal(p);
  h.root.add(hat);
  hat.position.set(p.x * 0.7, p.y - 0.03, p.z - 0.13);
  hat.rotation.set(-1.25, where === "L" ? 0.4 : -0.4, 0);
  hat.updateWorldMatrix(true, false);
  b.attach(hat);
}

// js/story/feelers.js
var SEG = 46;
var RAD = 11;
var WALL = 5.2;
function makeFeelers(ctx, n = 6) {
  const T = ctx.THREE, list = [], v = new T.Vector3(), uT = { value: 0 };
  let mesh = null, att = null, want = 0;
  for (let i = 0; i < n; i++) {
    const a = 0.55 + i * Math.PI * 2 / n + Math.sin(i * 7.3) * 0.25, dx = Math.sin(a), dz = -Math.cos(a);
    let r = 64;
    while (r > 24 && coast(dx * r, dz * r) < -2.5) r -= 0.5;
    r += 1.5;
    const b = 2.08 + Math.sin(i * 3.1) * 0.3, R = (r - WALL - Math.max(0, Math.sin(i * 5.3)) * 5) / (1 - Math.cos(b));
    list.push({ a, r, b, L: R * b, R, ph: i * 2.4, k: 0, pull: 0, lit: 0, next: 3 + i * 2.1, late: i * 1.3 });
  }
  if (ctx.renderer) {
    const g = new T.CylinderGeometry(1, 1, 1, RAD, SEG, true);
    g.translate(0, 0.5, 0);
    const P = g.attributes.position, c = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const s = P.getY(i), under = P.getX(i) > 0.2 ? 1 : 0, m2 = 0.5 + 0.5 * Math.sin(s * 210) * Math.sin(s * 31 + P.getZ(i) * 2.2), k = 0.62 + 0.2 * m2 + 0.16 * under;
      c[i * 3] = k * 1.02;
      c[i * 3 + 1] = k * 0.96;
      c[i * 3 + 2] = k * 0.9;
    }
    g.setAttribute("color", new T.BufferAttribute(c, 3));
    g.setAttribute("aF", att = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    att.setUsage(T.DynamicDrawUsage);
    const m = new T.MeshStandardMaterial({ name: "feeler", color: 10196107, roughness: 0.34, metalness: 0, vertexColors: true });
    m.customProgramCacheKey = () => "feeler";
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uT = uT;
      sh.vertexShader = "attribute vec4 aF; uniform float uT;\n" + sh.vertexShader.replace("#include <beginnormal_vertex>", "float fs = position.y, fb = aF.x, fa = fb * fs; vec3 n1 = vec3(cos(fa), -sin(fa), 0.); vec3 objectNormal = normalize(n1 * normal.x + vec3(0., 0., 1.) * normal.z);").replace("#include <begin_vertex>", `float fR = aF.y / fb, fr = mix(.62, .05, pow(fs, .72)) * (1. + .07 * sin(fs * 190.)); float fw = fs * (1. - fs) * 4., fo = sin(fs * 5.2 - uT * .47 + aF.z * 1.7) * 2.1 * fw + sin(fs * 11. - uT * .9 + aF.z) * .55 * fs; vec3 transformed = n1 * fo + vec3(fR * (1. - cos(fa)), fR * sin(fa), sin(fs * 3.4 - uT * .31 + aF.z) * 5. * fs * (1. - fs * .55) + sin(fs * 10. + uT * 1.15 + aF.z * 2.) * .4 * fs * fs) + (n1 * position.x + vec3(0., 0., 1.) * position.z) * fr; transformed.y -= (1. - aF.w) * (fR + 4.);`);
    };
    mesh = new T.InstancedMesh(g, m, n);
    mesh.name = "feelers";
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    const q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), M = new T.Matrix4(), one = new T.Vector3(1, 1, 1);
    list.forEach((f, i) => {
      const x = Math.sin(f.a) * f.r, z = -Math.cos(f.a) * f.r;
      q.setFromAxisAngle(up, Math.atan2(z, -x));
      mesh.setMatrixAt(i, M.compose(v.set(x, -1.5, z), q, one));
    });
    ctx.scene.add(mesh);
  }
  const bend = (f) => f.b * (0.96 + 0.04 * Math.sin(ctx.time.now * 0.41 + f.ph)) * (1 - f.pull * 0.42);
  const api = {
    list,
    get up() {
      let c = 0;
      for (const f of list) if (f.k > 0.6) c++;
      return c;
    },
    get pulled() {
      let c = 0;
      for (const f of list) if (f.pull > 0.5) c++;
      return c;
    },
    tip(i, o) {
      const f = list[i], b = bend(f), R = f.L / b, d = f.r - R * (1 - Math.cos(b));
      return o.set(Math.sin(f.a) * d, -1.5 + R * Math.sin(b) - (1 - f.k) * (R + 4), -Math.cos(f.a) * d);
    },
    rise() {
      want = 1;
    },
    fall() {
      want = 0;
    },
    step(dt) {
      uT.value = ctx.time.now;
      for (let i = 0; i < n; i++) {
        const f = list[i];
        if (want && f.late > 0) {
          f.late -= dt;
        } else f.k += Math.sign(want - f.k) * Math.min(Math.abs(want - f.k), dt / (want ? 9 : 5));
        api.tip(i, v);
        const k = ctx.sys.lamp?.beamHits?.(v, 1.2) ?? 0;
        f.lit = k > 0.06 ? Math.min(1.2, f.lit + dt * 2) : Math.max(0, f.lit - dt * 0.12);
        const p = f.lit > 0.5 ? 1 : 0;
        f.pull += Math.sign(p - f.pull) * Math.min(Math.abs(p - f.pull), dt * (p ? 1.2 : 0.12));
        if (f.k > 0.9 && f.pull < 0.2 && (f.next -= dt) <= 0) {
          f.next = 7 + ctx.rng() * 9;
          ctx.sys.audio?.play?.(ctx.rng.chance(0.5) ? "wipe" : "slosh", { pos: v, gain: 0.6, rate: 0.6, ref: 5 });
        }
        if (att) att.setXYZW(i, bend(f), f.L, f.ph, f.k * f.k * (3 - 2 * f.k));
      }
      if (att) att.needsUpdate = true;
    },
    dispose() {
      if (!mesh) return;
      ctx.scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
      mesh = null;
      att = null;
    }
  };
  void TOP;
  return api;
}

// js/story/prints.js
function sole() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 128;
  const g = c.getContext("2d"), e = (x, y, a, b, r = 0) => {
    g.beginPath();
    g.ellipse(x, y, a, b, r, 0, 7);
    g.fill();
  };
  g.fillStyle = "#000";
  g.fillRect(0, 0, 64, 128);
  g.filter = "blur(1.6px)";
  g.fillStyle = "#fff";
  e(31, 104, 13, 17);
  e(25, 78, 8, 22, 0.12);
  e(31, 47, 18, 15, -0.25);
  e(44, 24, 7.5, 9);
  e(32, 21, 4.6, 6);
  e(23.5, 24, 4, 5.4);
  e(16.5, 29, 3.6, 4.8);
  e(11, 36, 3.2, 4.2);
  return c;
}
function makePrints(ctx) {
  const T = ctx.THREE, rng = makeRng(41), pts = [[0, 4.6], ...PATHS[0]], seg = [];
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    seg.push([len, l, pts[i - 1], pts[i]]);
    len += l;
  }
  const out = { count: 0, last: { x: 0, y: TOP, z: 4.6 }, dispose() {
  } }, end = len - 4.5, list = [], at = (s2) => {
    const q2 = seg.find((k2) => s2 <= k2[0] + k2[1]) || seg[seg.length - 1], k = (s2 - q2[0]) / q2[1], dx = (q2[3][0] - q2[2][0]) / q2[1], dz = (q2[3][1] - q2[2][1]) / q2[1];
    return [q2[2][0] + (q2[3][0] - q2[2][0]) * k, q2[2][1] + (q2[3][1] - q2[2][1]) * k, dx, dz];
  };
  for (let who = 0; who < 9; who++) {
    const off = (rng() - 0.5) * 1.7, size = who === 4 ? 0.66 : 0.9 + rng() * 0.2, step = 0.66 * size, stop = end - rng() * 2.2;
    for (let s2 = rng() * 0.6, n = 0; s2 < stop; s2 += step * (0.94 + rng() * 0.12), n++) {
      const [x, z, dx, dz] = at(s2), side = n % 2 ? 1 : -1, w = off * Math.min(1, s2 / 3) + side * 0.1 * size, px = x - dz * w, pz = z + dx * w;
      if (coast(px, pz) < 2) break;
      list.push([px, pz, Math.atan2(dx, -dz) + side * 0.09 + (rng() - 0.5) * 0.1, size, side]);
      if (pz > out.last.z) {
        out.last.x = px;
        out.last.z = pz;
      }
    }
  }
  out.count = list.length;
  out.last.y = groundHeight(out.last.x, out.last.z);
  if (!ctx.renderer) return out;
  const tex = new T.CanvasTexture(sole()), m = new T.MeshStandardMaterial({ name: "wet print", color: 461066, roughness: 0.07, metalness: 0, transparent: true, opacity: 0.82, alphaMap: tex, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), g = new T.PlaneGeometry(0.125, 0.28);
  g.rotateX(-Math.PI / 2);
  const M = new T.Matrix4(), q = new T.Quaternion(), y = new T.Quaternion(), up = new T.Vector3(0, 1, 0), nrm = new T.Vector3(), p = new T.Vector3(), s = new T.Vector3(), group = new T.Group(), D = 0.18;
  group.name = "prints in the morning";
  for (const foot of [1, -1]) {
    const mine = list.filter((l) => l[4] === foot), geo = g.clone();
    if (foot > 0) {
      const u = geo.attributes.uv;
      for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i));
    }
    const mesh = new T.InstancedMesh(geo, m, mine.length);
    mesh.receiveShadow = true;
    mesh.renderOrder = 3;
    mesh.frustumCulled = false;
    group.add(mesh);
    mine.forEach(([x, z, yaw, k], i) => {
      nrm.set(groundHeight(x - D, z) - groundHeight(x + D, z), 2 * D, groundHeight(x, z - D) - groundHeight(x, z + D)).normalize();
      q.setFromUnitVectors(up, nrm).multiply(y.setFromAxisAngle(up, -yaw));
      mesh.setMatrixAt(i, M.compose(p.set(x, groundHeight(x, z) + 0.022, z), q, s.set(k, 1, k)));
    });
  }
  ctx.scene.add(group);
  out.mesh = group;
  out.dispose = () => {
    ctx.scene.remove(group);
    for (const c of group.children) {
      c.geometry.dispose();
      c.dispose();
    }
    g.dispose();
    m.dispose();
    tex.dispose();
  };
  return out;
}

// js/story/rollcall.js
var two = (n) => "june.name." + String(n).padStart(2, "0");
function rollNames(state) {
  const s = new Set([...state.perm.book, ...state.run.laid, ...state.run.named].filter((n) => n >= 1 && n <= 41)), names = [...s].filter((n) => n !== 1 && n !== 27).sort((a, b) => a - b);
  return { names, full: names.length === 39, annie: s.has(27) };
}
var near = (h, p) => {
  if (h?.root) h.root.position.set(p.x, p.y, p.z);
  if (h?.root) h.root.rotation.y = -p.yaw;
};
function* hermits(api, f) {
  const { ctx, state } = api, S = ctx.sys, at = V(api, 0, 0, 0);
  let n = 0;
  while (!f.rollDone) {
    const a = 0.9 + n * 2.2 + ctx.rng() * 0.8, sn = Math.sin(a), cs = -Math.cos(a), p = { x: 0, y: 0, z: 0, yaw: 0 };
    let r = 20;
    while (r < 60 && coast(sn * r, cs * r) > 0.5) r += 0.5;
    const h = S.humans?.spawn?.("hermit", { pos: at.set(sn * r, -0.5, cs * r), yaw: 0, lod: 1 });
    h?.play?.("hermit_scuttle", { loop: true });
    const off = () => h?.dispose?.();
    api.onEnd(off);
    n++;
    f.hermits = n;
    let in_ = true, stay = 0;
    for (let t = 0; t < 70; t += 1 / 30) {
      p.x = sn * r;
      p.z = cs * r;
      p.y = groundHeight(p.x, p.z);
      p.yaw = Math.atan2(in_ ? -p.x : p.x, in_ ? p.z : -p.z);
      near(h, p);
      at.set(p.x, p.y + 0.6, p.z);
      const lit = (S.lamp?.beamHits?.(at, 0.8) ?? 0) > 0.05;
      if (in_ && (r <= 5.6 || lit)) {
        if (!stay) {
          h?.play?.(lit ? "hermit_lie" : "hermit_wave", { loop: true });
          if (!lit) {
            api.sound("knock_door", { pos: at, gain: 0.6, rate: 1.3 });
            if (n < 3) api.caption(n === 1 ? "something knocks on the kitchen glass. Somebody is holding it shut" : "it tries the next window. There is somebody at that one too");
            ctx.bus.emit("window:held", { n });
          }
        }
        stay += 1 / 30;
        if (stay > (lit ? 0.6 : 4.5)) {
          in_ = false;
          h?.play?.("hermit_scuttle", { loop: true });
        }
      } else r += (in_ ? -1.7 : 2.4) / 30;
      if (!in_ && coast(p.x, p.z) < -1) break;
      if (Math.floor(t * 30) % 11 === 0 && Math.hypot(p.x - state.player.x, p.z - state.player.z) < 40) api.sound("wood_knock", { pos: at, gain: 0.16, rate: 1.9 });
      yield 1 / 30;
    }
    off();
    yield 6 + ctx.rng() * 6;
  }
}
var CARRY = { on_back: { spine: [-10, 0, 0], chest: [-6, 0, 0], neck: [6, 10, 0], head: [6, 16, 8], arm: [84, -30, -4], fore: [58, 0, 0], handL: [0, -30, 0], handR: [0, -30, 0], thigh: [72, 26, 20], shin: [-64, 0, 0], foot: [-16, 0, 0], hand: "rest" } };
var CAP = [1.05, 2.25];
var BACK = { y: 0.52, z: 0.27 };
function ride(j, an, p) {
  near(j, p);
  if (!an?.root) return;
  const s = Math.sin(p.yaw), c = -Math.cos(p.yaw);
  an.root.position.set(p.x - s * BACK.z, p.y + BACK.y, p.z - c * BACK.z);
  an.root.rotation.y = -p.yaw;
}
function* family(api, e, q, known) {
  const { ctx, state } = api, S = ctx.sys, H = S.humans, E = S.enemies, cap = { x: e?.x ?? CAP[0], y: LAMPF, z: e?.z ?? CAP[1] }, p = { x: 0, y: LAMPF - 3.3, z: 0, yaw: 0 };
  if (H?.POSES) Object.assign(H.POSES, CARRY);
  const a0 = -99;
  void a0;
  for (let i = 0; i < 900 && !E?.stairs?.(p, LAMPF - 3.2, 9, 1 / 30); i++) ;
  const j = H?.spawn?.("joss", { pos: V(api, p.x, p.y, p.z), yaw: p.yaw, lod: 0 }), an = H?.spawn?.("annie", { pos: V(api, p.x, p.y, p.z), yaw: p.yaw, lod: 0 }), head = V(api, 0, 0, 0), look = V(api, 0, 0, 0), ch = V(api, cap.x, LAMPF + 2.2, cap.z);
  api.onEnd(() => {
    j?.dispose?.();
    an?.dispose?.();
  });
  j?.play?.("stairs", { loop: true });
  an?.pose?.("on_back");
  ctx.bus.emit("carried", {});
  S.player?.freeze?.(true);
  state.player.flash = false;
  api.caption("bare feet on the stairs, and somebody small humming");
  const cam = ctx.camHold = { pos: V(api, 2.72, LAMPF + 1.5, -0.5), look: V(api, -0.8, LAMPF + 0.7, 2.1) }, track = (x, y, z, k = 0.06) => {
    cam.look.x += (x - cam.look.x) * k;
    cam.look.y += (y - cam.look.y) * k;
    cam.look.z += (z - cam.look.z) * k;
  };
  q.cam = cam;
  for (let t = 0, s = 0; t < 30; t += 1 / 30) {
    const there = E?.stairs ? E.stairs(p, LAMPF, 0.85, 1 / 30) : true;
    ride(j, an, p);
    track(p.x, Math.max(LAMPF + 0.5, p.y + 1.1), p.z);
    if ((s -= 1 / 30) <= 0) {
      s = 0.62;
      api.sound("step_metal", { pos: look.set(p.x, p.y, p.z), gain: 0.28 });
    }
    if (there) break;
    yield 1 / 30;
  }
  j?.play?.("walk_slow", { loop: true });
  const t1 = { x: cap.x - 1.5, z: 2.2 };
  for (let t = 0; t < 6; t += 1 / 30) {
    const there = E?.to ? E.to(p, t1.x, t1.z, 0.7, 1 / 30) : true;
    ride(j, an, p);
    track(p.x, p.y + 1.1, p.z);
    if (there) break;
    yield 1 / 30;
  }
  const face = Math.atan2(cap.x - p.x, -(cap.z - p.z));
  for (let t = 0; t < 1; t += 1 / 30) {
    p.yaw += Math.atan2(Math.sin(face - p.yaw), Math.cos(face - p.yaw)) * 0.12;
    ride(j, an, p);
    yield 1 / 30;
  }
  j?.pose?.("kneel", 0.9);
  for (let t = 0; t < 1; t += 1 / 30) {
    ride(j, an, { ...p, y: p.y - 0.43 * t });
    yield 1 / 30;
  }
  const c = { x: p.x - Math.sin(p.yaw) * 0.3, y: LAMPF, z: p.z + Math.cos(p.yaw) * 0.3, yaw: p.yaw };
  an?.play?.("walk_slow", { loop: true, fade: 0.6 });
  near(an, c);
  api.sound("step_metal", { pos: look.set(c.x, c.y, c.z), gain: 0.2 });
  yield 0.5;
  j?.look?.(ch);
  const side = { x: p.x + Math.cos(p.yaw) * 0.55, z: p.z + Math.sin(p.yaw) * 0.55 }, goal = { x: cap.x - Math.sin(face) * 0.95, z: cap.z + Math.cos(face) * 0.95 };
  for (const g of [side, goal]) for (let t = 0; t < 7; t += 1 / 30) {
    const there = E?.to ? E.to(c, g.x, g.z, 0.6, 1 / 30) : true;
    near(an, c);
    track((c.x + cap.x) / 2, LAMPF + 1.35, (c.z + cap.z) / 2);
    if (there) break;
    yield 1 / 30;
  }
  an?.play?.("stand", { loop: true, fade: 0.5 });
  an?.look?.(ch);
  head.set(c.x, LAMPF + 1.05, c.z);
  e?.human?.look?.(head);
  if (e) {
    const w = Math.atan2(c.x - e.x, -(c.z - e.z));
    for (let t = 0; t < 1.6; t += 1 / 30) {
      e.yaw += Math.atan2(Math.sin(w - e.yaw), Math.cos(w - e.yaw)) * 0.07;
      track((c.x + cap.x) / 2, LAMPF + 1.5, (c.z + cap.z) / 2);
      yield 1 / 30;
    }
  }
  yield 1.4;
  if (!known) {
    yield api.say(two(27), { now: true });
  }
  S.marigold?.lamp?.(26, 1);
  S.bodies?.name?.(27, "let in");
  q.count++;
  ctx.bus.emit("roll:name", { n: 27 });
  yield 1.2;
  yield api.say("annie.end2.tall", { pos: head });
  yield 1.2;
  yield api.say("crowe.end2.coat", { pos: ch });
  yield 4.5;
}
function* endingTwo(api, e) {
  const { ctx, state } = api, S = ctx.sys, f = state.run.flags, P = state.player, E = S.enemies, C = state.clock, { names, full, annie: annie2 } = rollNames(state), head = V(api, 0, TOP + 2.3, 3), T0 = Math.max(C.h, 5), q = { count: 0, cam: null };
  C.running = false;
  f.roll = true;
  f.rollDone = false;
  state.stir = 0;
  for (const o of [...state.enemies]) if (o !== e) E?.remove?.(o);
  if (e) E.go(e, "guest");
  ctx.bus.emit("crowe:guest", {});
  S.audio?.duck?.(12);
  S.weather?.set?.("calm", 40);
  yield 1.6;
  if (e) {
    const h = e.human, b = h?.bones?.spine, c = h?.bones?.chest;
    let bend = 0;
    if (b && h.update) {
      const u = h.update;
      h.update = function(...a) {
        u.apply(h, a);
        if (bend > 0.01) {
          b.rotateX(-0.42 * bend);
          c.rotateX(-0.3 * bend);
          h.bones.head.rotateX(0.25 * bend);
        }
      };
      api.onEnd(() => {
        h.update = u;
      });
    }
    h?.play?.("crowe_walk", { loop: true });
    let ring2 = 0;
    for (let t = 0; t < 7; t += 1 / 30) {
      const z = e.z;
      bend = Math.max(0, Math.min(1, (z - 2.9) / 0.5, (6.1 - z) / 0.5));
      if (E.to(e, z > 2.6 ? 0.1 : 1.05, z > 2.6 ? 2.5 : 1.7, 0.85, 1 / 30) && z < 2.6) break;
      if ((ring2 -= 1 / 30) <= 0) {
        ring2 = 1.2;
        api.sound("bell_crowe", { pos: V(api, e.x, e.y, e.z), gain: 0.45 });
      }
      yield 1 / 30;
    }
    bend = 0;
    h?.play?.("stand", { loop: true });
    const w = Math.atan2(P.x - e.x, -(P.z - e.z));
    for (let t = 0; t < 1; t += 1 / 30) {
      e.yaw += Math.atan2(Math.sin(w - e.yaw), Math.cos(w - e.yaw)) * 0.09;
      yield 1 / 30;
    }
    const hat = hatOff(ctx, h);
    hold(hat, h, "L");
    api.sound("cloth", { pos: head, gain: 0.6 });
    f.hatOff = true;
    ctx.bus.emit("crowe:hat", {});
    api.caption("he takes off his hat");
    yield 1;
  }
  yield api.say("crowe.end2.in", { pos: head });
  S.bodies?.name?.(1, "let in");
  api.log("I lifted the bar. He took his hat off to come in.");
  yield 1.5;
  const helpers = [];
  for (const [r, w] of [["kitchen", "a"], ["kitchen", "b"], ["workshop", "a"], ["workshop", "b"], ["radio", "a"], ["bunk", "a"]]) {
    const p = V(api, 0, 0, 0);
    if (!S.tower?.anchor?.(`window_${r}_${w}`, p)) continue;
    const a = Math.atan2(p.x, -p.z), at = V(api, p.x - Math.sin(a) * 0.62, TOP + { kitchen: 0, workshop: 3.6, radio: 7.2, bunk: 10.8 }[r], p.z + Math.cos(a) * 0.62), h = S.humans?.spawn?.("sailor" + (helpers.length + 1), { pos: at, yaw: a, lod: 1 });
    h?.play?.("hold_window", { loop: true });
    helpers.push(h);
  }
  f.holders = helpers.length;
  api.onEnd(() => helpers.forEach((h) => h?.dispose?.()));
  const feel = makeFeelers(ctx, 6);
  api.onEnd(() => feel.dispose());
  feel.rise();
  f.feelers = feel.list.length;
  api.run((function* () {
    for (; ; ) {
      feel.step(1 / 30);
      P.tired = 0;
      yield 1 / 30;
    }
  })(), "feelers");
  api.run(hermits(api, f), "hermits");
  api.sound("wave_big", { gain: 0.9 });
  api.run((function* () {
    yield 7;
    api.caption("long pale things are coming up out of the sea");
    ctx.bus.emit("feelers", {});
  })(), "seen");
  yield api.say("june.end2.calling");
  api.caption("ring her bell where the ship can hear it: the lamp room");
  if (e) api.run((function* () {
    const h = e.human;
    h?.play?.("crowe_climb", { loop: true });
    let ring2 = 0;
    while (!E.stairs(e, LAMPF, 1.05, 1 / 30)) {
      if ((ring2 -= 1 / 30) <= 0) {
        ring2 = 1.3;
        api.sound("bell_crowe", { pos: V(api, e.x, e.y, e.z), gain: 0.4 });
      }
      yield 1 / 30;
    }
    h?.play?.("crowe_walk", { loop: true });
    for (let t = 0; t < 6 && !E.to(e, CAP[0], CAP[1], 0.8, 1 / 30); t += 1 / 30) yield 1 / 30;
    h?.play?.("stand", { loop: true });
    e.up = true;
    for (let t = 0; t < 1.5; t += 1 / 30) {
      e.yaw += Math.atan2(Math.sin(Math.PI / 2 - e.yaw), Math.cos(Math.PI / 2 - e.yaw)) * 0.07;
      yield 1 / 30;
    }
  })(), "captain goes up");
  let i = 0, ring = false;
  const off = addSpot(api, { id: "roll.bell", pos: (o) => (o || V(api, 0, 0, 0)).set(P.x + Math.sin(P.yaw) * 0.5, P.y + 1.2, P.z - Math.cos(P.yaw) * 0.5), radius: 2, needLook: false, label: "Ring her bell", hold: 0.5, when: () => P.y > LAMPF - 0.6 && !ring && i < names.length, use() {
    ring = true;
  } });
  S.body?.hold?.("bell");
  while (i < names.length) {
    const t0 = ctx.time.now;
    let told = false;
    yield () => {
      const w = ctx.time.now - t0;
      if (w > 25 && !told && P.y > LAMPF - 0.6) {
        told = true;
        api.caption("the bell is in your hand");
      }
      return ring || w > (i ? 45 : 90);
    };
    api.sound("bell_hand", { gain: 1 });
    ctx.bus.emit("roll:ring", { i });
    yield 0.7;
    const n = names[i], at = V(api, 0, 0, 0);
    yield api.say(two(n));
    S.marigold?.lamp?.(n - 1, 1);
    q.count++;
    ctx.bus.emit("roll:name", { n });
    S.marigold?.railPos?.(n - 1, at);
    if (n !== 4) api.say("dead.here" + (1 + i % 4), { pos: at, over: true });
    yield n === 4 ? 1.4 : 0.75;
    i++;
    C.h = T0 + (9.6 - T0) * i / names.length;
    ring = false;
  }
  off();
  if (annie2) {
    api.sound("bell_hand", { gain: 1 });
    yield 0.7;
    yield api.say(two(27));
    S.marigold?.lamp?.(26, 1);
    api.caption("nobody says here. Somebody is humming, a long way down the stairs");
    api.sound("tune", { pos: V(api, 0, TOP + 9, 2), gain: 0.5, rate: 1.5 });
    yield 2.4;
  }
  yield 0.8;
  yield api.say("june.end2.last");
  yield 1.2;
  api.sound("bell_hand", { gain: 1 });
  yield 0.7;
  yield api.say(two(1));
  S.marigold?.lamp?.(0, 1);
  q.count++;
  ctx.bus.emit("roll:name", { n: 1 });
  yield 1.2;
  yield () => !e || e.gone || e.up || ctx.time.now > 1e9;
  yield api.say("crowe.end2.here", { pos: V(api, CAP[0], LAMPF + 2.3, CAP[1]) });
  f.rollDone = true;
  feel.fall();
  S.body?.hold?.(null);
  yield 1.5;
  yield* family(api, e, q, annie2);
  f.rollCount = q.count;
  f.rollLamps = S.marigold?.lampCount ?? 0;
  api.fade(1, 3);
  yield 3.2;
  ctx.camHold = null;
  if (e) E.remove(e);
  yield* morning(api, full);
  card(api, full ? "rollcall" : "letin", full ? "Roll Call" : "Let them in", ["There are wet footprints going out of the door, and none going into the sea.", full ? "Forty-one aboard. Forty-one ashore." : `${q.count} of them had somebody to say their name.`, "The rock is cold for the first time."]);
}
function* morning(api, full) {
  const { ctx, state } = api, S = ctx.sys, H = S.humans, n = PLACES.dockHead, shot = (a, b2) => {
    ctx.camHold = { pos: a, look: b2 };
  };
  state.mode = "ending";
  S.enemies?.clear?.(true);
  S.marigold?.go?.(1);
  S.weather?.set?.("clear", 0.1);
  state.env.dawn = 0.75;
  if (S.north) {
    S.north.open = 0;
    S.north.bend = 0;
  }
  S.player?.freeze?.(true);
  state.lamp.on = false;
  S.tower?.openDoor?.("front", 1);
  const pr = makePrints(ctx);
  api.onEnd(() => pr.dispose());
  state.run.flags.morningPrints = pr.count;
  ctx.bus.emit("prints", { n: pr.count, last: pr.last });
  const L = pr.last;
  api.fade(0, 2.5);
  api.run(move(api, V(api, 1.5, TOP + 1.7, 5.4), V(api, L.x + 2.1, L.y + 1.75, L.z - 4.6), V(api, -0.4, TOP + 0.1, 8.6), V(api, L.x - 0.3, L.y, L.z + 1.2), 12), "prints");
  yield 1.5;
  api.sound("gull", { pos: V(api, 20, 12, 40), gain: 0.5 });
  yield 12;
  api.caption("they stop before the water");
  yield 2.5;
  api.fade(1, 1.6);
  yield 1.8;
  void n;
  if (full) {
    const r = V(api, 1.6, TOP + 7.65, -1.2), set = V(api, 2.4, TOP + 8.3, -1.6), Y = TOP + 7.2;
    S.tower?.anchor?.("radio_chair", r);
    S.tower?.anchor?.("radio", set);
    const seat = r.y > Y + 0.3 ? r.y : Y + 0.46, yaw = Math.atan2(set.x - r.x, -(set.z - r.z)), d = Math.hypot(r.x, r.z) || 1, p = { x: -r.x / d * 1.5, y: Y, z: -r.z / d * 1.5, yaw: 0 }, ju = H?.spawn?.("june", { pos: V(api, p.x, p.y, p.z), yaw: 0, lod: 0 });
    api.onEnd(() => ju?.dispose?.());
    ju?.play?.("walk_slow", { loop: true });
    const g = { x: r.x - Math.sin(yaw) * 0.1, z: r.z + Math.cos(yaw) * 0.1 }, side = { x: r.x * 0.72 + Math.cos(yaw) * 0.55, z: r.z * 0.72 + Math.sin(yaw) * 0.55 }, c2 = V(api, -r.x / d * 2.1 + 0.5, Y + 1.55, -r.z / d * 2.1 + 0.3);
    shot(c2, V(api, r.x, Y + 0.95, r.z));
    api.fade(0, 2.2);
    let s = 0;
    ctx.bus.emit("june:in", {});
    for (const k of [side, g]) for (let t = 0; t < 7; t += 1 / 30) {
      const there = S.enemies?.to ? S.enemies.to(p, k.x, k.z, 0.62, 1 / 30) : true;
      near(ju, p);
      if ((s -= 1 / 30) <= 0) {
        s = 0.75;
        api.sound("step_wood", { pos: V(api, p.x, Y, p.z), gain: 0.35 });
      }
      if (there) break;
      yield 1 / 30;
    }
    ju?.pose?.("sit", 1);
    const a = { ...p };
    for (let t = 0; t <= 1.001; t += 1 / 30) {
      const e = t * t * (3 - 2 * t);
      p.x = a.x + (r.x - a.x) * e;
      p.z = a.z + (r.z - a.z) * e;
      p.y = Y + (seat - Y) * e;
      p.yaw = a.yaw + Math.atan2(Math.sin(yaw - a.yaw), Math.cos(yaw - a.yaw)) * e;
      near(ju, p);
      yield 1 / 30;
    }
    api.sound("creak", { pos: r, gain: 0.5 });
    ju?.look?.(set);
    yield 1.6;
    api.sound("switch", { pos: set, gain: 0.5 });
    yield 0.8;
    yield api.say("june.end2.signoff", { pos: V(api, r.x, seat + 0.8, r.z) });
    yield 0.8;
    api.sound("switch", { pos: set, gain: 0.5 });
    yield 2.6;
    ctx.bus.emit("achievement", { id: "roll_call" });
    state.perm.juneGone = true;
    ctx.save.savePerm();
    api.fade(1, 1.8);
    yield 2;
    ju?.dispose?.();
    S.tower?.puddle?.(r.x, Y, r.z);
    api.fade(0, 1.6);
    yield 1.8;
    for (let k = 0; k < 3; k++) {
      api.sound("drip", { pos: r, gain: 0.7 });
      yield 1.1;
    }
    api.fade(1, 1.6);
    yield 1.8;
  }
  const c = V(api, -1.3, TOP - 4.5, 0.5);
  S.tower?.anchor?.("silas_chair", c);
  const sil = H?.spawn?.("silas", { pos: c, yaw: Math.atan2(-c.x, c.z), lod: 0 });
  sil?.play?.("sleep_chair", { loop: true });
  sil?.jaw?.(0.5);
  api.onEnd(() => sil?.dispose?.());
  const y = Math.atan2(-c.x, c.z);
  shot(V(api, c.x + Math.sin(y + 0.6) * 1.7, c.y + 1.05, c.z - Math.cos(y + 0.6) * 1.7), V(api, c.x, c.y + 0.62, c.z));
  api.fade(0, 2.5);
  ctx.bus.emit("silas:asleep", {});
  yield 1;
  api.caption("he is asleep. He is snoring");
  for (let k = 0; k < 3; k++) {
    api.sound("snore", { pos: V(api, c.x, c.y + 0.8, c.z), gain: 0.9 });
    yield 3.1;
  }
  api.fade(1, 2);
  yield 2.2;
  sil?.dispose?.();
  S.places?.show?.("patience", true);
  const b = V(api, -6, 0.7, 54);
  S.places?.place?.("patience", -6, 0.1, 54, 0);
  S.places?.anchor?.("patience.seat", b);
  const pell = H?.spawn?.("pell", { pos: b, yaw: 0, lod: 0 });
  pell?.pose?.("sit");
  api.onEnd(() => pell?.dispose?.());
  ctx.camHold = null;
  api.run(move(api, V(api, -3, 3.4, 47), V(api, -2, 5.5, 44), V(api, -6, 1.6, 54), V(api, -6, 1.4, 62), 13), "cam");
  api.fade(0, 2.5);
  yield 3;
  pell?.look?.(V(api, 4, -1, 58));
  yield api.say("pell.end2.empty", { pos: V(api, b.x, b.y + 1, b.z) });
  yield 5;
  api.fade(1, 3);
  yield 3.2;
  ctx.camHold = null;
  ctx.bus.emit("achievement", { id: "called_in" });
}

// js/story/endings.js
function* endingOne(api) {
  const { ctx, state } = api, S = ctx.sys;
  state.mode = "ending";
  const c = state.enemies.find((q) => q.type === "crowe" && !q.gone);
  for (const q of [...state.enemies]) if (q !== c) S.enemies?.remove?.(q);
  if (c && !c.beaten) {
    c.beaten = true;
    S.enemies.go(c, "stop");
    yield 1.2;
    S.audio?.hush?.(4);
    yield api.say("crowe.end1", { pos: V(api, c.x, c.y + 2, c.z) });
    yield 1;
    S.enemies.go(c, "leave");
    state.run.flags.croweBeaten = true;
    yield 9;
  }
  S.marigold?.go?.(12);
  S.weather?.set?.("clear", 12);
  ctx.bus.emit("achievement", { id: "sixty_years" });
  S.ui?.card?.("8 am", "You kept the light.", 4);
  const N = S.north;
  api.run((function* () {
    const o = N?.open ?? 0, b = N?.bend ?? 0;
    for (let t = 0; t < 6; t += 1 / 30) {
      if (N) {
        N.open = o * (1 - t / 6);
        N.bend = b * (1 - t / 6);
      }
      state.env.dawn = t / 6;
      yield 1 / 30;
    }
  })(), "eye shuts");
  yield 6;
  yield api.say("june.end1.morning");
  api.fade(1, 1.6);
  yield 2;
  S.enemies?.clear?.(true);
  S.player?.freeze?.(true);
  const boat = V(api, -6, 0.7, 50.6);
  S.places?.show?.("patience", true);
  S.places?.place?.("patience", -6, 0, 50.4, 0, 0);
  S.places?.anchor?.("patience.seat", boat);
  const pell = S.humans?.spawn?.("pell", { pos: boat, yaw: 0, lod: 0 });
  pell?.pose?.("offer");
  api.onEnd(() => pell?.dispose?.());
  api.fade(0, 1.6);
  api.run(move(api, V(api, -6, 3.3, 45.4), V(api, -6, 3.25, 46.4), V(api, -6, 1.8, 50.6), V(api, -6, 1.9, 50.6), 8), "cam");
  yield 2.2;
  yield api.say("pell.end1.contract", { pos: boat });
  yield 2.5;
  api.fade(1, 1.4);
  yield 1.6;
  pell?.dispose?.();
  S.player?.teleport?.(1.9, LAMPF, 0.7, 1.9);
  S.body?.age?.(0);
  api.fade(0, 1.5);
  const eye = V(api, 1.35, LAMPF + 1.68, 0.5), look = V(api, 9, LAMPF - 0.1, 3.4);
  ctx.camHold = { pos: eye, look };
  const sky = ["clear", "rain", "storm", "calm", "fog", "clear", "rain", "calm"];
  let blink = 4;
  const t0 = ctx.time.now;
  let i = -1;
  for (; ; ) {
    const t = ctx.time.now - t0;
    if (t > 40) break;
    const q = Math.floor(t / 5);
    if (q !== i) {
      i = q;
      S.weather?.set?.(sky[i % 8], 1.6);
    }
    state.env.dawn = 0.5 - 0.5 * Math.cos(t * Math.PI * 2 / 2.5);
    S.body?.age?.(t / 40);
    blink -= 1 / 30;
    if (blink <= 0 && t < 30) {
      api.fade(1, 0.07);
      yield 0.1;
      api.fade(0, 0.12);
      blink = 2.6 + t * 0.32;
    }
    yield 1 / 30;
  }
  state.env.dawn = 0;
  S.weather?.set?.("calm", 3);
  yield 2;
  api.sound("door_front", { pos: V(api, 0, TOP + 1, 4), gain: 0.8 });
  yield 2;
  api.fade(1, 2.5);
  yield 2.6;
  yield api.say("newkeeper.end1", { pos: V(api, 0, TOP + 2, 1) });
  yield 0.8;
  api.sound("chain", { gain: 1 });
  yield 2.2;
  yield api.say("silas.end1.chain");
  yield 2;
  for (let n = 0; n < 3; n++) {
    api.sound("knock_cellar", { gain: 1.1 });
    yield 1.7;
  }
  yield 1.5;
  ctx.camHold = null;
  ctx.bus.emit("achievement", { id: "new_silas" });
  card(api, "keep", "Keep it lit", ["The light at Black Rock has not gone out since.", "The keeper’s post is listed as filled."]);
}
function* panic(api, e) {
  const { ctx, state } = api, S = ctx.sys, E = S.enemies;
  if (e) E.go(e, "guest");
  yield 1.5;
  yield api.say("silas.n5.warn", { pos: V(api, 0.9, TOP + 1.2, -0.9) });
  for (let i = 0; i < 5; i++) {
    walksIn(api, i, { at: [(i - 2) * 0.9, 6.6 + i % 2] });
    api.say("dead.oneofus" + (1 + i % 3), { over: true, pos: V(api, (i - 2) * 0.6, TOP + 1.5, 6) });
    yield 1.4;
  }
  api.sound("crowd_panic", { gain: 1 });
  yield 4;
  S.lamp?.trip?.();
  state.lamp.on = false;
  yield 3;
  yield api.say("silas.n5.turning", { pos: V(api, 0.9, TOP + 1.2, -0.9) });
  yield 6;
  api.endingThree();
}
function* endingThree(api) {
  const { ctx, state } = api, S = ctx.sys, N = S.north;
  state.mode = "ending";
  S.player?.freeze?.(true);
  S.audio?.hush?.(6);
  state.lamp.on = false;
  api.fade(1, 0.8);
  yield 1;
  S.enemies?.clear?.(true);
  S.weather?.set?.("calm", 0.1);
  S.marigold?.go?.(2);
  S.player?.teleport?.(0, LAMPF, -3.05, 0);
  const a = V(api, 0, LAMPF + 1.66, -3), l = V(api, 0, LAMPF - 1, -400), look = V(api, 2, 26, -400);
  ctx.camHold = { pos: a.clone(), look: l.clone() };
  api.fade(0, 2);
  yield 1.5;
  api.run((function* () {
    const o = N?.open ?? 0;
    for (let t = 0; t < 12; t += 1 / 30) {
      if (N) {
        N.open = o + (1.15 - o) * ease(Math.min(1, t / 10));
        N.bend = Math.min(1, t / 12);
      }
      yield 1 / 30;
    }
  })(), "eye");
  api.sound("tower_groan", { gain: 1.2, rate: 0.4 });
  yield* move(api, a, V(api, 0, LAMPF + 1.66, -3.1), l, look, 7);
  yield 9;
  S.player?.shake?.(1);
  api.sound("tower_groan", { gain: 1.5, rate: 0.3 });
  api.sound("glass_break", { gain: 0.8 });
  const t0 = ctx.time.now, h = ctx.camHold, up = ctx.camera.up;
  for (; ; ) {
    const t = ctx.time.now - t0, k = Math.min(1, t / 11), e = ease(k);
    if (N) N.rise = e;
    h.roll = 0.34 * e + Math.sin(t * 2.1) * 0.01;
    state.tide.drop = e * 85;
    h.pos.set(0, LAMPF + 1.66, -3.1);
    h.look.set(2 + e * 24, 26 + e * 42, -400 + e * 130);
    if (k >= 1) break;
    yield 0;
  }
  void up;
  api.sound("fall_sea", { gain: 1.3 });
  yield 2;
  api.fade(1, 2.4);
  yield 3;
  if (N) {
    N.rise = 0;
    N.open = 0;
  }
  state.tide.drop = 0;
  h.roll = 0;
  state.env.dawn = 0.35;
  S.places?.show?.("patience", true);
  S.places?.place?.("patience", 30, 0, 150, 0.6);
  const b = V(api, 30, 0.35, 151), pell = S.humans?.spawn?.("pell", { pos: b, yaw: 0.6, lod: 0 });
  pell?.pose?.("sit");
  api.onEnd(() => pell?.dispose?.());
  const c0 = V(api, 34, 1.9, 145.5), c1 = V(api, 35.5, 2.6, 143.5);
  api.run(move(api, c0, c1, V(api, 30, 1, 150.5), V(api, 30, 1, 150.5), 14), "cam");
  S.north?.root?.(false);
  api.fade(0, 3);
  yield 4;
  pell?.play?.("point", { loop: false });
  yield api.say("pell.end3.one", { pos: b });
  yield 4;
  api.fade(1, 3);
  yield 3.4;
  ctx.camHold = null;
  ctx.bus.emit("achievement", { id: "island_stands" });
  card(api, "dark", "Lights out", ["There is no rock at 58°48′N, 7°20′W.", "It is not on any chart. It never was for long."]);
}

// js/story/silas.js
var spotOf = (api, d) => {
  const f = api.ctx.sys.interact?.add?.(d) ?? (api.ctx.workSpots?.set(d.id, d), () => api.ctx.workSpots?.delete(d.id));
  api.onEnd(() => f?.());
  return f;
};
function sitter(api, { at, yaw, pose = "sit", lines, label = "Talk to him", id = "silas.talk", model = "silas", menu = null, radius = 2.4 }) {
  const V2 = api.ctx.THREE.Vector3, h = api.ctx.sys.humans?.spawn?.(model, { pos: at.clone(), yaw, lod: 0 });
  h?.pose?.(pose);
  h?.play?.(pose, { loop: true });
  api.onEnd(() => h?.dispose?.());
  const mouth = new V2(at.x, at.y + 1.15, at.z);
  let i = 0, busy = false, asked = false;
  const off = spotOf(api, { id, pos: mouth, radius, label, when: () => !busy, use() {
    busy = true;
    h?.look?.(api.ctx.camera.position);
    api.run((function* () {
      if (menu && !asked) {
        asked = true;
        const k = yield api.choice(menu.map((m) => m[1]), { timeout: 12 });
        if (k >= 0) {
          (api.state.run.flags.said ||= []).push(menu[k][0]);
          yield 0.5;
          yield api.say(menu[k][2], { pos: mouth });
        } else asked = false;
      } else {
        yield api.say(lines[Math.min(i, lines.length - 1)], { pos: mouth });
        i++;
      }
      busy = false;
    })(), "sitter");
  } });
  return { h, mouth, off, say: (line) => api.say(line, { pos: mouth }), gone() {
    off?.();
    h?.dispose?.();
  } };
}
function* stairs(api) {
  const { ctx, state } = api, V2 = ctx.THREE.Vector3, P = state.player, a = Math.PI * 1.15 + 0.55, y = TOP + 0.63, at = new V2(Math.sin(a) * 2.55, y, -Math.cos(a) * 2.55), head = new V2(at.x, at.y + 1.6, at.z), h = ctx.sys.humans?.spawn?.("silas", { pos: at, yaw: a - Math.PI / 2, lod: 0 });
  h?.pose?.("cover_face");
  h?.play?.("cover_face", { loop: true });
  api.onEnd(() => h?.dispose?.());
  const end = ctx.time.now + 120;
  yield () => Math.hypot(P.x - at.x, P.y - at.y, P.z - at.z) < 4.2 || ctx.time.now > end;
  if (ctx.time.now > end) {
    h?.dispose?.();
    return;
  }
  ctx.sys.audio?.duck?.(8);
  yield 0.6;
  yield api.say("silas.n4.stairs", { pos: head });
  yield 2.5;
  yield () => {
    const dx = at.x - P.x, dz = at.z - P.z, d = Math.hypot(dx, dz) || 1;
    return (Math.sin(P.yaw) * dx - Math.cos(P.yaw) * dz) / d < 0.2 || d > 6;
  };
  h?.dispose?.();
  api.sound("step_stone", { pos: at, gain: 0.4 });
  state.run.flags.metSilas = true;
  api.log("A man on my stairs with his hands over his eyes. Hair to his waist. He asked me to leave it on.");
  ctx.bus.emit("achievement", { id: "silas" });
}
function inCellar(api) {
  const V2 = api.ctx.THREE.Vector3, at = new V2(-1.3, TOP - 4.5, 0.5);
  api.ctx.sys.tower?.anchor?.("chair_cellar", at);
  return sitter(api, { at, yaw: Math.atan2(-at.x, at.z), lines: ["silas.n4.hear", "silas.n4.eleven", "silas.n4.sleep", "silas.n4.hear"], menu: [["reply.silas.a", "Who are you?", "silas.n4.re.a"], ["reply.silas.b", "How long have you been down there?", "silas.n4.re.b"]] });
}

// js/story/night5.js
var laid = (S) => S.run.laid.length;
var V3 = (api, x, y, z) => new api.ctx.THREE.Vector3(x, y, z);
var LOOKS = ["sailor1", "sailor2", "sailor3", "sailor4", "sailor5", "sailor6"];
function* walkers(api, stored, now = false) {
  const { ctx } = api, B = PLACES.boathouse, M = PLACES.beach, H = ctx.sys.humans, all = stored.slice(0, 12), list = [], a = V3(api, B[0] - 1, B[2], B[1] + 4), tmp = {};
  ctx.sys.places?.anchor?.("boathouse.door", a);
  a.y = B[2];
  all.forEach((q, i) => {
    const s = slabAt(Math.max(0, q.slab ?? i), tmp), h = H?.spawn?.(ctx.sys.bodies?.person?.(q.n)?.model || LOOKS[i % 6], { pos: V3(api, s.x, s.y + 0.06, s.z), yaw: s.yaw, lod: i < 4 ? 1 : 2 });
    if (h?.root && !now) {
      h.root.rotation.y = -s.yaw;
      h.play?.("sit_up", { loop: false, fade: 0 });
    }
    list.push({ h, k: now ? 1e3 : -3.6 - i * 3.1, sx: s.x, sz: s.z, sy: s.y, up: false, x: M[0] + 2.5 + Math.sin(i * 1.7) * 0.7, z: M[1] - 7 + i * 1.5 });
  });
  api.onEnd(() => {
    for (const w of list) w.h?.dispose?.();
  });
  api.state.run.flags.walkers = list.length;
  api.run((function* () {
    const dt = 1 / 30;
    for (; ; ) {
      let moving = false;
      for (const w of list) {
        if (w.done) continue;
        moving = true;
        w.k += dt;
        if (w.k < 0) continue;
        const r = w.h?.root;
        if (!w.up) {
          w.up = true;
          w.h?.play?.("walk_dead", { loop: true, fade: 0.7 });
        }
        const d1 = Math.hypot(a.x - w.sx, a.z - w.sz), L = Math.hypot(w.x - a.x, w.z - a.z), s = w.k * 0.85, in_ = s < d1, k = in_ ? s / d1 : Math.min(1, (s - d1) / L), x = in_ ? w.sx + (a.x - w.sx) * k : a.x + (w.x - a.x) * k, z = in_ ? w.sz + (a.z - w.sz) * k : a.z + (w.z - a.z) * k;
        if (r) {
          r.position.set(x, in_ ? Math.max(B[2] + 0.02, w.sy * (1 - k * 3)) : Math.max(groundHeight(x, z), ctx.sys.sand?.inSand?.(x, z) ? ctx.sys.sand.height(x, z) : -9), z);
          r.rotation.y = -(in_ ? Math.atan2(a.x - w.sx, -(a.z - w.sz)) : Math.atan2(w.x - a.x, -(w.z - a.z)));
        }
        if (!in_ && k >= 1) {
          w.done = true;
          if (r) r.rotation.y = -Math.PI / 2;
          w.h?.play?.("stand", { loop: true });
          ctx.bus.emit("walker:there", {});
        }
      }
      if (!moving) return;
      yield dt;
    }
  })(), "walkers");
  return list;
}
function shoes(api) {
  const { ctx } = api;
  if (!ctx.renderer) return;
  const g = new ctx.THREE.Group(), k = new Kit(ctx, g), a = V3(api, -6, 1.65, 47);
  ctx.sys.places?.anchor?.("dock.end", a);
  k.base.identity();
  for (let i = 0; i < 41; i++) {
    const c = i === 26 ? 0.62 : i % 7 === 3 ? 0.85 : 1, z = a.z - 0.2 - i * 0.385;
    for (const s of [-0.055, 0.055]) {
      k.box("oilskin", [a.x - 2.05, a.y + 0.035 * c, z + s * c], [0.27 * c, 0.07 * c, 0.088 * c], { tint: i === 26 ? 5917212 : [1906966, 2826522, 1447446, 3352092][i % 4], ch: 0.02 });
      k.box("oilskin", [a.x - 1.98, a.y + 0.085 * c, z + s * c], [0.12 * c, 0.07 * c, 0.08 * c], { tint: 1380623, ch: 0.02 });
    }
  }
  k.build("shoes");
  g.name = "forty-one pairs";
  ctx.scene.add(g);
  api.onEnd(() => ctx.scene.remove(g));
}
function* joss(api) {
  const { ctx, state } = api, P = state.player, f = state.run.flags;
  if (!state.run.laid.includes(13) || f.jossCame) return;
  yield () => P.caught > 0.12 || state.clock.h > 3 && P.room === "outside" && coast(P.x, P.z) < 9.5 && P.z < 30 && P.z > -6 || state.clock.h > 9.9;
  if (state.clock.h > 9.9) return;
  f.jossCame = true;
  const taken = P.caught > 0, a = Math.atan2(-P.x, P.z), x0 = P.x, z0 = P.z;
  if (!taken) {
    ctx.sys.player?.freeze?.(true);
    api.sound("wave_big", { pos: V3(api, P.x, 1, P.z), gain: 1.2 });
    ctx.sys.ocean?.splash?.(P.x, P.z, 1.5);
    ctx.sys.player?.shake?.(0.8);
  }
  yield 1.2;
  const up = V3(api, x0 + Math.sin(a) * 1.5, 0, z0 - Math.cos(a) * 1.5);
  up.y = groundHeight(up.x, up.z);
  const h = ctx.sys.humans?.spawn?.("joss", { pos: up, yaw: a + Math.PI, lod: 0 });
  h?.pose?.("haul");
  h?.play?.("haul", { loop: true });
  api.onEnd(() => h?.dispose?.());
  ctx.sys.audio?.hush?.(3);
  ctx.sys.body?.heldHand?.(h);
  yield 0.8;
  yield api.say("joss.n5.hold", { pos: V3(api, up.x, up.y + 1.5, up.z), over: true });
  P.caught = 0;
  ctx.sys.player?.release?.();
  ctx.sys.player?.freeze?.(true, { look: true });
  for (let t = 0; t < 5; t += 1 / 30) {
    const k = t / 5 * 6, x = x0 + Math.sin(a) * k, z = z0 - Math.cos(a) * k, y = groundHeight(x, z);
    ctx.sys.player?.teleport?.(x, y, z);
    if (h?.root) {
      h.root.position.set(x + Math.sin(a) * 1.4, groundHeight(x + Math.sin(a) * 1.4, z - Math.cos(a) * 1.4), z - Math.cos(a) * 1.4);
    }
    yield 1 / 30;
  }
  ctx.sys.player?.freeze?.(false);
  P.hp = Math.max(P.hp, 60);
  yield 2.5;
  h?.dispose?.();
  ctx.bus.emit("joss:held", {});
  api.log("Striped shirt. He had me by the wrist. He pulled me up, not down.");
}
function* waves(api) {
  const { ctx, state } = api, E = ctx.sys.enemies, f = state.run.flags, C = state.clock, now = () => ctx.time.now, live = () => Math.max(0, (E?.rush ?? 0) - (state.enemies.some((e) => e.type === "crowe" && !e.gone) ? 1 : 0));
  f.toClimb ??= ctx.sys.bodies?.unnamed?.() ?? 20;
  f.climbed ??= 0;
  let k = 0;
  while (f.climbed < f.toClimb && C.h < 9.7 && !f.letIn) {
    if (C.h > 4.35 && C.h < 5.3) {
      yield 1;
      continue;
    }
    const left = f.toClimb - f.climbed, size = C.h < 5 ? 5 : Math.min(5, Math.max(2, Math.ceil(left / Math.max(1, Math.floor((9.4 - C.h) * 72 / 52))))), n = Math.min(left, size, 5 - live());
    if (n > 0) {
      E?.push?.(n, { bloated: k++ === 1 });
      f.climbed += n;
    }
    const t0 = now();
    let clear = 0;
    yield 1;
    yield () => {
      if (live()) clear = 0;
      else clear ||= now();
      return clear && now() - clear > 21 || live() && live() < 5 && now() - t0 > 62;
    };
  }
}
function* dark(api) {
  const { ctx, state } = api, f = state.run.flags, N = ctx.sys.north;
  if (f.darkAsked) return;
  f.darkAsked = true;
  ctx.sys.audio?.hush?.(5);
  yield 1.6;
  const P = state.player;
  yield* until(api, () => state.lamp.on, 0.1);
  if (state.lamp.on) {
    f.darkAsked = false;
    return;
  }
  api.say("silas.n5.turning", { pos: P.room === "kitchen" ? api.silas?.mouth : V3(api, P.x * 0.2, Math.max(TOP, P.y - 3), P.z * 0.2), now: true });
  ctx.sys.player?.shake?.(0.3);
  api.sound("tower_groan", { gain: 1, rate: 0.45 });
  yield* until(api, () => state.lamp.on, 9);
  f.darkAsked = false;
  if (state.lamp.on) {
    if (N) N.open = 0;
    return;
  }
  api.endingThree();
}
function* until(api, test, s) {
  const end = api.ctx.time.now + s;
  yield () => test() || api.ctx.time.now > end;
}
function* crowe(api) {
  const { ctx, state } = api, D = state.door, f = state.run.flags, mouth = V3(api, 0, TOP + 2.35, 5.6), E = ctx.sys.enemies, P = state.player;
  const e = E?.spawn?.("crowe", {});
  for (let i = 0; i < 3; i++) {
    api.sound("knock_door", { pos: V3(api, 0, TOP + 1.8, 4.2), gain: 1.3, rate: 0.72 });
    if (!i) api.caption("three knocks at the front door. Slow. Polite");
    yield 2.1;
  }
  yield 0.8;
  api.run((function* () {
    yield 9;
    yield api.say("june.n5.door");
  })(), "june door");
  yield api.say("crowe.n5.door", { pos: mouth });
  const enough = laid(state) >= 10;
  f.croweAt = state.clock.h;
  const barred = D.barred;
  yield () => !D.barred && barred || D.open > 0.5 || state.clock.h >= 6;
  if (!D.barred && barred || D.open > 0.5) {
    f.letIn = true;
    ctx.sys.spots?.door?.(1);
    if (enough && state.run.clapper) return yield* endingTwo(api, e);
    return yield* panic(api, e);
  }
  yield api.say("crowe.break", { pos: mouth });
  if (e) E.go(e, "break");
  api.run((function* () {
    const say = ["crowe.keeper", "crowe.forty", "crowe.stairs"];
    for (const id of say) {
      yield 42;
      if (!e || e.gone || e.beaten || e.floor >= 6) return;
      yield api.say(id, { pos: V3(api, e.x, e.y + 2, e.z) });
    }
  })(), "crowe says");
  yield () => !e || e.gone || e.state === "lamp" || e.beaten;
  if (e && e.state === "lamp") yield api.say("crowe.lamp", { pos: V3(api, e.x, e.y + 2, e.z) });
}
var night5_default = {
  title: "The Marigold",
  setup(api, at) {
    const { ctx, state } = api, f = state.run.flags, off = [];
    f.soup = true;
    f.asked = false;
    f.letIn = f.darkAsked = f.roll = false;
    if (!at) {
      f.jossCame = false;
      delete f.toClimb;
      delete f.climbed;
    }
    ctx.sys.tower?.mug?.(false);
    shoes(api);
    const t = V3(api, 0.9, TOP, -0.9);
    ctx.sys.tower?.anchor?.("chair_table", t);
    const s = sitter(api, { at: t, yaw: 2.3, lines: ["silas.n5.table", "silas.oneofus1", "silas.n5.sit", "silas.oneofus2"] });
    f.silasAt = [s.mouth.x, s.mouth.y, s.mouth.z];
    api.silas = s;
    if (at > 2) ctx.sys.marigold?.come?.(0.1);
    const on = (n, fn) => {
      const h = ctx.bus.on(n, fn);
      off.push(() => typeof h === "function" ? h() : ctx.bus.off?.(n, fn));
    };
    api.onEnd(() => {
      for (const o of off) o();
    });
    on("crowe:beaten", () => api.run((function* () {
      const e = state.enemies.find((q) => q.type === "crowe");
      ctx.sys.audio?.hush?.(4);
      yield 2.5;
      yield api.say("crowe.end1", { pos: V3(api, e?.x ?? 1, (e?.y ?? TOP + 21.6) + 2, e?.z ?? 1) });
      f.croweBeaten = true;
    })(), "beaten"));
    on("crowe:dark", () => api.run((function* () {
      yield 3;
      api.endingThree();
    })(), "dark"));
    on("lamp:off", () => {
      if (state.mode === "night" && !state.lamp.on && !f.letIn && !state.enemies.some((e) => e.type === "crowe" && e.state === "stop")) api.run(dark(api), "you pulled it");
    });
  },
  events: [
    { h: 0.03, id: "greeting", *run(api) {
      const { ctx } = api, B = PLACES.beach;
      for (let i2 = 0; i2 < 41; i2++) ctx.sys.sand?.press?.(B[0] - 3 + i2 % 5 * 1.5 + Math.sin(i2 * 5) * 0.4, B[1] - 12 + i2 * 0.6, Math.sin(i2 * 3) * 0.6 + 1.5, "body", 0.06);
      yield 3;
      yield api.say("june.n5.greeting");
      const i = yield api.choice(["Are you coming in, June?", "Stay on the line."], { timeout: 10 });
      if (i >= 0) {
        (api.state.run.flags.said ||= []).push(["reply.n5.a", "reply.n5.b"][i]);
        yield 0.5;
        yield api.say(["june.n5.re.a", "june.n5.re.b"][i]);
      }
      api.log("No ships. No bell. The mug is cold.");
    } },
    {
      h: 0.75,
      id: "rise",
      *run(api) {
        const S = api.ctx.sys, R = api.state.run, st = R.stored.filter((q) => q.n && !q.gone).map((q) => ({ n: q.n, slab: q.slab }));
        S.bodies?.house?.riseAll?.();
        R.flags.rose = st;
        api.sound("sheets", { pos: V3(api, PLACES.boathouse[0], PLACES.boathouse[2] + 1, PLACES.boathouse[1]), gain: 1 });
        api.caption("cloth, sliding, in the boathouse");
        if (api.state.morgue) api.state.morgue.locked = false;
        yield* walkers(api, st);
        yield 6;
        if (api.state.player.room === "kitchen" || api.state.player.room === "workshop") yield api.silas?.say("silas.n5.sheets");
      },
      skip(api) {
        api.run(walkers(api, api.state.run.flags.rose || [], true), "on the sand");
      }
    },
    { h: 1.6, id: "step", *run(api) {
      const P = api.state.player;
      yield () => P.room === "outside" || api.state.clock.h > 2.6;
      if (P.room !== "outside") return;
      yield* annie(api, { x: 0.9, y: TOP, z: 7.4, yaw: Math.PI, pose: "sit_edge", line: "annie.n5.step", near: 5, until: 60 });
    } },
    { h: 2, id: "ship", *run(api) {
      api.ctx.sys.marigold?.come?.(36);
      api.sound("horn_ship", { pos: V3(api, 260, 8, 10), gain: 1.3, ref: 60, rate: 0.8 });
      yield 9;
      yield api.say("june.n5.ship");
    } },
    { h: 2.5, id: "waves", *run(api) {
      api.run(waves(api), "waves");
    }, skip(api) {
      api.run(waves(api), "waves");
    } },
    { h: 2.95, id: "joss", *run(api) {
      yield* joss(api);
    }, skip(api) {
      api.run(joss(api), "joss");
    } },
    { h: 3.2, id: "roll", *run(api) {
      const n = api.state.run.laid;
      if (!n.length) {
        yield api.say("june.n5.nolist");
        return;
      }
      yield api.say("june.n5.readfirst");
      yield 1;
      for (const i of n.slice()) {
        yield api.say("june.name." + String(i).padStart(2, "0"));
        yield n.length > 16 ? 0.7 : 1.4;
        if (api.state.clock.h > 4.85) break;
      }
      yield api.say("june.n5.readlast");
    } },
    { h: 4.5, id: "advice", *run(api) {
      const S = api.state, ok = laid(S) >= 10 && S.run.clapper, P = S.player;
      const pos = P.room === "kitchen" ? api.silas?.mouth : V3(api, P.x * 0.2, Math.max(TOP, P.y - 3), P.z * 0.2);
      const few = laid(S) < 10;
      yield api.say(ok ? "silas.n5.enough" : few ? "silas.n5.warn" : "silas.n4.roll", { pos });
      api.log(ok ? "“When he knocks, lift the bar.”" : few ? "“They’ll not trust a keeper who never asked.”" : "“Ring her bell and call the roll.” I have no bell.");
    } },
    { h: 5, id: "crowe", *run(api) {
      yield* crowe(api);
    } },
    { h: 8.9, id: "boil", *run(api) {
      const { ctx, state } = api, O = ctx.sys.ocean, at = V3(api, 2, 0, -84);
      api.onEnd(() => O?.boil?.(at.x, at.z, 10, 0));
      api.caption("the sea is boiling, to the north");
      for (let t = 0; t < 46; t += 0.25) {
        O?.boil?.(at.x, at.z, 19 + Math.min(7, t), Math.min(1, t / 5) * (t > 30 ? Math.max(0.25, 1 - (t - 30) / 14) : 1));
        if (Math.floor(t * 4) % 5 === 0) api.sound("bubbles", { pos: at, gain: 1.3, rate: 0.6, ref: 30 });
        yield 0.25;
      }
      void state;
    } },
    { h: 9, id: "eye", *run(api) {
      const N = api.ctx.sys.north;
      api.ctx.sys.audio?.hush?.(4);
      api.sound("tower_groan", { gain: 1.2, rate: 0.5 });
      api.run((function* () {
        for (let t = 0; t < 14; t += 1 / 30) {
          if (N) {
            N.open = 0.42 * Math.min(1, t / 9);
            N.bend = Math.min(0.55, t / 20);
          }
          yield 1 / 30;
        }
      })(), "eye opens");
      yield 3;
      yield api.say("june.n5.eye");
    } }
  ],
  dawn: (api) => endingOne(api)
};

// js/story/dawn.js
var DAWN_S = 90;
var LINES = { 1: ["pell.dawn.face"], 2: ["pell.dawn2.fog"], 3: ["pell.dawn3.june", "pell.dawn4.can"], 4: ["pell.dawn.still"] };
var WRECK = Math.atan2(PLACES.wreck[0] + 6, -(PLACES.wreck[1] - 50.6));
var WORDS = ["no one", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
function* dawn(api) {
  const { ctx, state, bus } = { ctx: api.ctx, state: api.state, bus: api.ctx.bus }, n = state.run.night, P = state.player, V2 = ctx.THREE.Vector3, S = ctx.sys, f = state.run.flags;
  let t = 0, over = false, counted = false, pellSaid = false, tried = 0;
  const off = [];
  bus.emit("dawn:start", { n });
  const hermits2 = state.enemies.filter((e) => e.type === "hermit" && !e.gone).length;
  S.enemies?.clear?.(true);
  S.weather?.set?.("clear", 30);
  const M = S.bodies?.house?.dawn?.(hermits2);
  S.money?.earn?.(50, "wage");
  S.ui?.card?.("8 am", "You kept the light.", 4);
  api.sound("gull", { gain: 0.4, pos: new V2(20, 30, 20), ref: 20 });
  const boat = new V2(-6, 0.7, 50.6);
  S.places?.show?.("patience", true);
  S.places?.place?.("patience", -6, 0, 50.4, 0, 0);
  S.places?.anchor?.("patience.seat", boat);
  const pell = S.humans?.spawn?.("pell", { pos: boat, yaw: 0, lod: 0 });
  pell?.pose?.("sit");
  const head = new V2(boat.x, boat.y + 1.15, boat.z);
  api.onEnd(() => {
    pell?.dispose?.();
    S.places?.show?.("patience", false);
    for (const o of off) o?.();
  });
  const near2 = (x, z, r) => Math.hypot(P.x - x, P.z - z) < r, add = (d) => off.push(addSpot(api, d)), crate = new V2(boat.x, boat.y + 0.6, boat.z - 1.2);
  S.places?.anchor?.("patience.crate", crate);
  add({ id: "dawn.shop", pos: crate, radius: 4, label: "See what Pell has", needLook: true, when: () => !over, use() {
    if (!f.coinSaid) {
      f.coinSaid = true;
      api.say("pell.dawn.coin", { pos: head });
    }
    S.ui?.open?.("shop", {});
  } });
  const logAt = new V2(PLACES.boathouse[0] - 4.2, PLACES.boathouse[2] + 1.2, PLACES.boathouse[1] + 2.7);
  S.places?.anchor?.("morgue.log", logAt);
  add({ id: "dawn.count", pos: logAt, radius: 2.4, label: "Count them and write it down", when: () => !over && !counted, use() {
    Promise.resolve(S.ui?.open?.("number", { title: "How many are in the boathouse?", text: M ? `You logged ${WORDS[M.logged] ?? M.logged}.` : "", start: M?.logged ?? 0 })).then((v) => {
      if (v == null || v < 0) return;
      tried++;
      const r = S.bodies.house.count ? S.bodies.count(v) : { right: true };
      if (r.right) {
        counted = true;
        api.caption("you write it down. It is right");
        api.sound("pen", {});
      } else {
        api.caption(tried > 1 ? "that is not what is lying there" : "you look again");
        if (tried === 2) api.say("pell.dawn.miscount");
      }
    });
  } });
  const bed = new V2(1.8, ctx.map.TOP + 10.8 + 0.6, -1.2);
  S.tower?.anchor?.("bed", bed);
  add({ id: "dawn.sleep", pos: bed, radius: 2.4, label: "Sleep", hold: 1, when: () => !over && t > 8, use() {
    over = true;
  } });
  if (S.voice?.line?.(`june.n${n}.signoff`)) api.run((function* () {
    yield 4;
    yield api.say(`june.n${n}.signoff`);
  })(), "signoff");
  const turn = function* (yaw, s = 1) {
    const r = pell?.root;
    if (!r) return;
    const a = r.rotation.y, d = Math.atan2(Math.sin(-yaw - a), Math.cos(-yaw - a));
    for (let k = 0; k < 1; k += 1 / 30 / s) {
      r.rotation.y = a + d * k * k * (3 - 2 * k);
      pell.yaw = -r.rotation.y;
      yield 1 / 30;
    }
  };
  api.run((function* () {
    yield () => near2(boat.x, boat.z, 11);
    yield 0.6;
    const away = n === 3, eyes = new V2();
    if (away) {
      bus.emit("pell:away", {});
      pell?.look?.(new V2(boat.x + 9, boat.y, boat.z + 14));
    } else {
      pell?.look?.(eyes.set(P.x, P.y + 1.5, P.z));
      pell?.play?.("point", { loop: false });
    }
    yield 1;
    if (away) pell?.play?.("sit", { loop: true });
    yield api.say(n === 4 ? "pell.dawn.onetwo" : "pell.dawn.one", { pos: head });
    bus.emit("pell:count", { n, two: n === 4 });
    pellSaid = true;
    yield 2;
    if (!away) pell?.pose?.("sit", 0.8);
    for (const id of LINES[n] || []) {
      if (id === "pell.dawn4.can") {
        yield 1.2;
        api.run(turn(WRECK * 0.55), "pell turns");
        pell?.look?.(new V2(PLACES.wreck[0], 3, PLACES.wreck[1]));
        yield 0.8;
        pell?.play?.("point", { loop: false });
        bus.emit("pell:wreck", {});
      }
      yield api.say(id, { pos: head });
      yield 1.4;
    }
    if (away) {
      api.run(turn(0), "pell turns back");
      pell?.pose?.("sit", 0.8);
    }
    if (f.hugh && !f.hughSaid) {
      f.hughSaid = n;
      yield 1;
      pell?.look?.(new V2(boat.x, boat.y, boat.z - 2));
      const cap = hatOff(ctx, pell);
      hold(cap, pell, "knee");
      api.sound("cloth", { pos: head, gain: 0.5 });
      bus.emit("pell:cap", { off: true });
      api.caption("he takes off his cap");
      yield 2;
      yield api.say("pell.hugh", { pos: head });
    } else if (f.hughSaid && f.hughSaid < n && !f.hughDock) {
      f.hughDock = n;
      yield 1;
      pell?.play?.("step_dock", { loop: false });
      api.sound("step_wood", { pos: head, gain: 0.8 });
      bus.emit("pell:dock", {});
      api.caption("he puts one foot on the dock");
      yield 2;
      yield api.say("pell.hugh.dock", { pos: head });
      yield 3.5;
      pell?.pose?.("sit", 1);
      yield 2;
      yield api.say("pell.oil", { pos: head });
    }
  })(), "pell");
  const busy = () => state.menu === "shop" || state.menu === "number" || (S.bodies?.house?.inHouse?.(P.x, P.z, 0.5) ?? false);
  let left = false;
  while (!over) {
    yield 0.1;
    if (!busy()) t += 0.1;
    state.clock.h = 10 + t / 900;
    state.env.dawn = Math.min(1, 0.35 + t / DAWN_S * 0.65);
    if (t >= DAWN_S - 7 && !left) {
      left = true;
      if (near2(boat.x, boat.z, 30)) api.say("pell.dawn.leave", { pos: head });
      api.run((function* () {
        yield 3;
        api.sound("rope", { pos: head });
        for (let i = 0; i < 240; i++) {
          S.places?.move?.("patience", 0, 0, 0.045);
          if (pell?.root) pell.root.position.z += 0.045;
          yield 1 / 30;
        }
      })(), "pell leaves");
    }
    if (t >= DAWN_S) over = true;
  }
  ctx.sys.player?.freeze?.(true);
  S.ui?.close?.();
  api.fade(1, 2.5);
  bus.emit("dawn:end", { n });
  yield 3;
  api.finishNight();
}

export {
  addSpot,
  bell,
  annie,
  walksIn,
  caller,
  PASSENGER,
  CASTAWAY,
  night2_default,
  stairs,
  inCellar,
  endingThree,
  night5_default,
  dawn
};
