import {
  makeSpots,
  note
} from "../core/part-KDRHLFE6.js";
import {
  TOP
} from "../core/part-QM752ERP.js";
import "../core/part-M3WFDSJA.js";

// js/actors/wick.js
var DECK = TOP + 21.6;
var PI = Math.PI;
var PLACE = { north: [0, DECK, -3.2, 0, "sit"], lamp: [1.62, DECK, 0.95, -0.5, "sit"], stove: [2.2, TOP, 0.62, 1.45, "loaf"], bunk: [1.72, TOP + 10.8 + 0.5, 2.02, 2.4, "loaf"], service: [-0.95, TOP + 18, -1.45, 2.4, "sit"] };
var BED = [1.7, DECK, -1, 0.6, "sleep"];
var GONE = { 1: [[4.9, 6.05]], 2: [[7.2, 8.4]], 3: [[0.55, 1.7], [3.5, 4.5]], 4: [[1.05, 1.95]], 5: [[4.4, 8.6]] };
var THREAT = /* @__PURE__ */ new Set(["climber", "bloated", "grabber", "passenger", "diver", "tangle", "crowe"]);
var wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function create(ctx) {
  const S = ctx.state, P = S.player, bus = ctx.bus, V = ctx.THREE.Vector3, v = new V(), goal = new V(), crumbs = [], route = [];
  let slot = -1, order = { t: 0, p: new V() }, hissT = 0, hissing = 0, idle = 0, doorT = 0, purr = null, back = 0, steps = 0, still = 0, blanket = null, greeted = false, n = 0;
  const api = { pos: new V(0, DECK, -3.2), yaw: 0, here: true, at: "north", pose: "sit", staring: null, cat: null, stare(p, s = 10) {
    order.t = s;
    order.p.copy(p);
  }, goTo: (k) => put(k) };
  const night = () => S.run.night || 1, snd = (k, o) => ctx.sys.audio?.play?.(k, { pos: v.copy(api.pos).setY(api.pos.y + 0.25).clone(), ...o }), dist = () => Math.hypot(P.x - api.pos.x, P.y - api.pos.y, P.z - api.pos.z);
  const dice = (k) => {
    let h = (S.run.seed ^ Math.imul(night() * 131 + k, 2246822519)) >>> 0;
    h ^= h >>> 14;
    h = Math.imul(h, 3266489917) >>> 0;
    h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  };
  const inSight = (y = api.pos.y) => Math.abs(P.y - y) < 2.4 && dist() < 14;
  const spot = (k) => k === "lamp" && S.run.items?.blanket ? BED : PLACE[k];
  function put(k) {
    const q = spot(k);
    if (!q) return;
    route.length = 0;
    const was = api.here;
    api.at = k;
    api.here = true;
    api.pos.set(q[0], q[1], q[2]);
    api.yaw = q[3];
    api.pose = q[4];
    if (!was) bus.emit("wick:back", { at: k });
  }
  function leave() {
    if (!api.here) return;
    api.here = false;
    api.at = "nowhere";
    api.staring = null;
    route.length = 0;
    bus.emit("wick:gone", {});
  }
  const missing = () => (GONE[night()] || []).some(([a, b]) => S.clock.h >= a && S.clock.h < b);
  function plan() {
    const k = Math.floor(S.clock.h / 0.8), r = dice(k), cold = S.flood.on;
    if (night() === 4) return r < 0.45 ? "north" : r < 0.85 ? "stove" : "bunk";
    if (S.run.items?.blanket && r > 0.45) return "lamp";
    return r < 0.5 || k === 0 ? "north" : r < 0.68 ? "lamp" : r < 0.84 && !cold && night() !== 5 ? "stove" : night() === 3 ? "north" : "bunk";
  }
  const ring = (a, r) => new V(Math.sin(a) * r, DECK, -Math.cos(a) * r);
  function walkIn(inward) {
    const q = spot("lamp"), to = Math.atan2(q[0], -q[2]), way = [ring(0, 3.2), ring(-0.4, 3.2), ring(-0.8, 3.2), ring(-1.2, 3.2), ring(-PI / 2, 3.15), ring(-PI / 2, 2.1)];
    for (let a = -PI / 2 - 0.5; a > to - 2 * PI + 0.3; a -= 0.5) way.push(ring(a, 1.85));
    way.push(new V(q[0], DECK, q[2]));
    if (!inward) way.reverse();
    route.length = 0;
    route.push(...way);
    api.at = inward ? "lamp" : "north";
  }
  function step(to, sp, dt) {
    const dx = to.x - api.pos.x, dy = to.y - api.pos.y, dz = to.z - api.pos.z, d = Math.hypot(dx, dz), k = d > 1e-4 ? Math.min(1, sp * dt / d) : 1;
    api.pos.x += dx * k;
    api.pos.z += dz * k;
    api.pos.y += dy * k;
    if (d > 0.02) api.yaw += wrap(Math.atan2(dx, -dz) - api.yaw) * Math.min(1, dt * 8);
    steps += sp * dt;
    if (steps > 0.42) {
      steps = 0;
      if (S.run.items?.collar) snd("coin", { gain: 0.1, rate: 2.1 + 0.2 * Math.sin(n++), ref: 3 });
    }
    api.pose = sp > 1.8 ? "run" : "walk";
    return d * (1 - k) < 0.03;
  }
  function trail(dt) {
    const c = crumbs[crumbs.length - 1];
    if (!c || Math.hypot(P.x - c.x, P.y - c.y, P.z - c.z) > 0.35) {
      crumbs.push({ x: P.x, y: P.y, z: P.z });
      if (crumbs.length > 60) crumbs.shift();
    }
    if (api.at !== "with you") {
      if (api.here && inSight()) {
        let b = 0, bd = 1e9;
        for (let i = 0; i < crumbs.length; i++) {
          const d = Math.hypot(crumbs[i].x - api.pos.x, crumbs[i].y - api.pos.y, crumbs[i].z - api.pos.z);
          if (d < bd) {
            bd = d;
            b = i;
          }
        }
        crumbs.splice(0, b);
        api.at = "with you";
      } else {
        api.at = "with you";
        const was = api.here;
        api.here = true;
        const q = crumbs[Math.max(0, crumbs.length - 8)];
        api.pos.set(q.x, q.y, q.z);
        if (!was) bus.emit("wick:back", { at: "with you" });
      }
      route.length = 0;
    }
    const gap = Math.hypot(P.x - api.pos.x, P.z - api.pos.z) + Math.abs(P.y - api.pos.y) * 1.4;
    if (P.swim || P.inWater > 0.25 || P.caught > 0) {
      rest(dt);
      return;
    }
    if (gap > 16) {
      const q = crumbs[Math.max(0, crumbs.length - 9)];
      api.pos.set(q.x, q.y, q.z);
      return;
    }
    if (gap < 1.35 || !crumbs.length) {
      still += dt;
      if (still > 0.25) rest(dt);
      return;
    }
    still = 0;
    while (crumbs.length > 1 && Math.hypot(crumbs[0].x - api.pos.x, crumbs[0].z - api.pos.z) < 0.16) crumbs.shift();
    goal.set(crumbs[0].x, crumbs[0].y, crumbs[0].z);
    step(goal, gap > 3.2 ? 3.6 : 1.25, dt);
  }
  function threat() {
    let b = null, bd = 1e9;
    for (const e of S.enemies) {
      if (e.gone || e.state === "down" || e.state === "fall" || e.state === "leave" || e.state === "guest" && e.type === "crowe" || !THREAT.has(e.type)) continue;
      const d = e.type === "passenger" && e.inside ? 0 : Math.hypot(e.x, e.z) + Math.abs(e.y - P.y) * 0.2;
      if (d < bd) {
        bd = d;
        b = e;
      }
    }
    return b;
  }
  function rest(dt) {
    const e = order.t > 0 ? null : threat(), q = api.at === "with you" ? null : spot(api.at);
    let want = q ? q[3] : Math.atan2(P.x - api.pos.x, -(P.z - api.pos.z)), t = null;
    if (order.t > 0) {
      order.t -= dt;
      t = order.p;
    } else if (e) t = v.set(e.x, e.y + 1, e.z);
    if (t) {
      const s = api.staring || (api.staring = { x: 0, y: 0, z: 0, since: -1 });
      s.x = t.x;
      s.y = t.y;
      s.z = t.z;
      if (s.since < 0) {
        s.since = ctx.time.now;
        bus.emit("wick:looks", { x: t.x, y: t.y, z: t.z });
      }
      const a = Math.atan2(t.x - api.pos.x, -(t.z - api.pos.z)), d2 = wrap(a - want);
      if (Math.abs(d2) > 1.1) want = a - Math.sign(d2) * 0.7;
    } else api.staring = null;
    if (hissing > 0) {
      hissing -= dt;
      api.pose = "arch";
    } else if (t) api.pose = "sit";
    else if (S.stir > 70 && api.at === "north") api.pose = "stand";
    else {
      const p = q ? q[4] : "sit";
      idle -= dt;
      if (idle < -14) idle = 5 + 4 * dice(Math.floor(ctx.time.now));
      api.pose = p === "sit" && idle > 0 && api.at !== "north" ? "groom" : p;
    }
    const d = wrap(want - api.yaw);
    if (Math.abs(d) > 0.01) api.yaw += d * Math.min(1, dt * 2.6);
    if (e?.type === "passenger" && hissT <= 0 && Math.abs(e.y - api.pos.y) < 2.4 && Math.hypot(e.x - api.pos.x, e.z - api.pos.z) < 6.5) {
      hissT = 9 + 5 * dice(Math.floor(ctx.time.now));
      hiss(e.x, e.z);
      snd("cat_hiss", { gain: 0.9, ref: 2.4 });
      note(ctx, "Wick is hissing");
      bus.emit("wick:hisses", { at: "passenger" });
    }
  }
  function hiss(x, z) {
    hissing = 2.4;
    api.yaw = Math.atan2(x - api.pos.x, -(z - api.pos.z));
  }
  bus.on("wick:stare", (m) => {
    if (!api.here) return;
    if (m?.pos) api.stare(m.pos, m.s ?? 10);
    else api.stare(v.set(P.x - Math.sin(P.yaw) * 2.6, P.y + 1.5, P.z + Math.cos(P.yaw) * 2.6), m?.s ?? 10);
  });
  bus.on("wick:hiss", (m) => {
    if (!api.here || dist() > 9) return;
    const k = m?.behind ? 1.9 : 1;
    hiss(api.pos.x + (P.x - api.pos.x) * k, api.pos.z + (P.z - api.pos.z) * k);
  });
  bus.on("night:end", () => {
    if (!missingForever()) put("north");
  });
  const missingForever = () => false;
  api.init = async () => {
    makeSpots(ctx).add({ id: "wick.pet", pos: (o) => api.here ? o.copy(api.pos).setY(api.pos.y + 0.2) : o.set(0, -99, 0), radius: 1.5, label: "Stroke the cat", hold: 1, when: () => api.here && !route.length && hissing <= 0 && !P.carry && dist() < 2.2, use() {
      const f = S.run.flags;
      f.petted = (f.petted || 0) + 1;
      P.fear = Math.max(0, (P.fear || 0) - 18);
      api.cat?.lids?.(0.75);
      ctx.after(4, () => api.cat?.lids?.(0));
      purr?.stop?.(0.5);
      purr = ctx.sys.audio?.play?.("cat_purr", { pos: api.pos.clone(), gain: 0.5, loop: false }) || null;
      if (api.staring) note(ctx, "He does not look round.");
    } });
  };
  api.fixed = (dt) => {
    if (S.mode === "title" || S.mode === "boot") return;
    hissT -= dt;
    const walking = route.length > 0;
    if (S.mode === "night") {
      if (S.run.flags.wickFed) {
        trail(dt);
        return;
      }
      if (crumbs.length) {
        crumbs.length = 0;
        if (api.at === "with you") put("north");
      }
      if (missing()) {
        back = 2;
        if (api.here) {
          if (!inSight() && !walking) leave();
          else if (!walking && api.at === "lamp" && ctx.sys.tower?.doorOpen?.("balcony") > 0.5) walkIn(false);
        }
      } else if (!api.here) {
        if ((back -= dt) < 0 && !(ctx.sys.enemies?.rush > 2)) {
          const k = plan(), q = spot(k);
          if (Math.abs(P.y - q[1]) > 2.4) put(k);
        }
      } else {
        const k = Math.floor(S.clock.h / 0.8), guest = S.enemies.find((e) => e.type === "passenger" && e.inside && !e.gone);
        if (guest && api.at !== "service" && !inSight() && Math.abs(P.y - PLACE.service[1]) > 1.5) put("service");
        else if (!guest && k !== slot && !walking && !inSight() && !api.staring) {
          const to = plan();
          if (Math.abs(P.y - spot(to)[1]) > 2.4) {
            slot = k;
            if (to !== api.at) put(to);
          }
        }
      }
      if (!api.here) return;
      if (api.at === "north" && !walking && !missing() && ctx.sys.tower?.doorOpen?.("balcony") > 0.8 && P.room === "lamp" && !api.staring && S.stir < 70) {
        doorT += dt;
        if (doorT > 4) {
          doorT = 0;
          walkIn(true);
          if (!greeted) {
            greeted = true;
            snd("cat_meow", { gain: 0.4 });
          }
        }
      } else doorT = 0;
    }
    if (!api.here) return;
    if (route.length) {
      if (step(route[0], 1, dt)) {
        route.shift();
        if (!route.length) {
          const q = spot(api.at);
          if (q) api.pose = q[4];
        }
      }
    } else rest(dt);
  };
  api.update = () => {
    const near = api.here && S.mode !== "title" && (P.room === "outside" || P.room === "balcony" ? dist() < 75 : Math.abs(P.y - api.pos.y) < 3.2 && dist() < 20);
    let c = api.cat;
    if (!c && near && ctx.sys.humans?.has?.("wick")) {
      c = api.cat = ctx.sys.humans.spawn("wick", { pos: api.pos, yaw: api.yaw, lod: 1 });
    }
    if (!c) return;
    if (c.dead) {
      api.cat = null;
      return;
    }
    c.root.visible = near;
    if (!near) return;
    const d = dist(), want = d < 2.6 ? 0 : d < 22 ? 1 : 2;
    if (want !== c.lod) c.setLOD(want);
    c.root.position.copy(api.pos);
    c.root.rotation.y = -api.yaw;
    if (c.clip !== api.pose) c.play(api.pose, { fade: api.pose === "arch" ? 0.12 : 0.45 });
    c.jaw(hissing > 0.5 ? 1 : 0);
    const s = api.staring;
    if (s) c.look(v.set(s.x, s.y, s.z));
    else if (S.stir > 70 && api.at === "north") c.look(v.set(0, -14, -60));
    else if (api.at === "with you" && api.pose === "sit") c.look(v.set(P.x, P.y + 1.5, P.z));
    else c.look(null);
    if (S.run.items?.blanket && !blanket && ctx.sys.tower?.mats) {
      const T = ctx.THREE, g = new T.CylinderGeometry(0.33, 0.36, 0.05, 22, 1), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.07 * Math.sin(a * 3) + 0.04 * Math.sin(a * 7);
        p.setX(i, p.getX(i) * k);
        p.setZ(i, p.getZ(i) * k);
      }
      g.computeVertexNormals();
      blanket = new T.Mesh(g, ctx.sys.tower.mats.get("fabric"));
      blanket.position.set(BED[0], DECK + 0.025, BED[2]);
      blanket.receiveShadow = true;
      blanket.name = "his blanket";
      ctx.scene.add(blanket);
    }
    if (blanket) blanket.visible = !!S.run.items?.blanket && P.y > DECK - 3;
  };
  api.reset = () => {
    crumbs.length = route.length = 0;
    order.t = 0;
    hissing = hissT = doorT = idle = steps = still = 0;
    back = 1;
    slot = -1;
    greeted = false;
    api.staring = null;
    purr = null;
    if (api.cat) {
      api.cat.dispose?.();
      api.cat = null;
    }
    api.here = true;
    put("north");
  };
  return api;
}
export {
  create as default
};
