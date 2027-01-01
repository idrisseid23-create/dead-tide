import {
  BODY_PLAN,
  DRAWABLE,
  KINDS,
  MIX,
  PEOPLE,
  TANGLE,
  WORDS,
  makeHouse,
  person
} from "../core/part-XTEPFF34.js";
import {
  PAY
} from "../core/part-VIKSDVXI.js";
import {
  anchorPos,
  makeSpots,
  note,
  setCarry
} from "../core/part-KDRHLFE6.js";
import {
  coast,
  groundHeight
} from "../core/part-XLOGB446.js";
import {
  PLACES,
  TOP
} from "../core/part-QM752ERP.js";
import "../core/part-M3WFDSJA.js";

// js/game/bodies-jobs.js
function makeJobs(ctx, api, house) {
  const S = ctx.state, add = makeSpots(ctx).add, P = S.player;
  const c = () => {
    const b = api.current;
    return b && b.phase !== "bunk" && !b.held && !api.dragged ? b : null;
  };
  const open = () => {
    const b = c();
    return b && b.rolled ? b : null;
  };
  const on = (f, s, h) => (out) => {
    const b = api.current;
    if (!b) return out.set(0, -99, 0);
    const a = Math.sin(b.yaw), k = -Math.cos(b.yaw);
    return out.set(b.x + a * f - k * s, b.y + h, b.z + k * f + a * s);
  };
  const chest = on(0.3, 0, 0.2), head = on(0.72, 0, 0.18), wrist = on(-0.05, 0.42, 0.1), foot = on(-0.85, 0, 0.12), R = 2.2;
  add({ id: "body.roll", pos: chest, radius: R, label: "Roll the body over", hold: 3, when: () => {
    const b = c();
    return !!b && !b.rolled && !P.carry;
  }, use: () => api.roll(c()) });
  add({ id: "body.eyes", pos: head, radius: R, label: "Look at the eyes", hold: 3, when: () => {
    const b = open();
    return !!b && !b.eyes;
  }, use: () => api.check(c(), "eyes") });
  add({ id: "body.mirror", pos: head, radius: R, label: "Hold the mirror to the mouth", hold: 3, when: () => {
    const b = open();
    return !!b && !!b.eyes && !b.mirror;
  }, use: () => api.check(c(), "mirror") });
  add({ id: "body.pulse", pos: wrist, radius: R, label: "Feel for a pulse", hold: 3, when: () => {
    const b = open();
    return !!b && !b.pulse;
  }, use: () => api.check(c(), "pulse") });
  const alive = (b) => b.kind === "survivor" && (b.mirror || b.pulse || b.sign);
  add({ id: "body.tag", pos: foot, radius: R, label: "Tie a tag on", hold: 0.6, when: () => {
    const b = open();
    return !!b && !b.tagged && b.who > 0 && !alive(b);
  }, use: () => api.tag(c()) });
  add({ id: "body.drag", pos: chest, radius: R, label: "Drag to the boathouse", hold: 0.4, when: () => {
    const b = open();
    return !!b && b.tagged && !P.carry;
  }, use: () => api.drag(c()) });
  add({ id: "body.carry", pos: chest, radius: R, label: "Carry him to the stove", hold: 1, when: () => {
    const b = open();
    return !!b && alive(b) && b.phase === "open" && !P.carry;
  }, use: () => api.carry(c()) });
  add({ id: "body.answer", pos: head, radius: R, label: 'Answer: "Yes?"', when: () => {
    const b = open();
    return !!b && b.ask > 0;
  }, use: () => api.answer(c()) });
  add({ id: "body.button", pos: wrist, radius: R, label: "Open his fist", hold: 1, when: () => {
    const b = open();
    return !!b && b.who === 13 && !!b.pulse && !S.run.items.button;
  }, use: () => {
    S.run.items.button = 1;
    note(ctx, "A yellow coat button. Small.");
    ctx.bus.emit("button:found");
  } });
  add({ id: "body.tape", pos: wrist, radius: R, label: "Take the tape", hold: 1, when: () => {
    const b = open();
    return !!b && b.tape > 0 && !!b.pulse;
  }, use: () => {
    const b = c(), n = b.tape;
    b.tape = 0;
    if (!S.run.tapes.includes(n)) S.run.tapes.push(n);
    ctx.bus.emit("tape:found", { n });
  } });
  add({ id: "body.drop", pos: (o) => {
    const b = api.dragged;
    return b ? o.set(b.x, b.y + 0.2, b.z) : o.set(0, -99, 0);
  }, radius: 3, needLook: false, label: "Let go", when: () => !!api.dragged && !house.inHouse(P.x, P.z, 0.6), use: () => api.letGo() });
  add({ id: "stove.lay", pos: anchorPos(ctx, "tower", ["kitchen.stove", "stove"], -2.4, TOP + 0.6, -1.6), radius: 2.6, label: "Set him by the stove", hold: 1.5, when: () => P.carry === "survivor", use: () => api.toStove() });
  const bunk = () => {
    const b = api.current;
    return b && b.phase === "bunk" ? b : null;
  };
  add({ id: "bunk.tag", pos: (o) => {
    const b = bunk();
    return b ? o.set(b.x, b.y + 0.3, b.z) : o.set(0, -99, 0);
  }, radius: R, label: "Read the tag", hold: 3, when: () => !!bunk(), use: () => {
    const b = bunk();
    b.phase = "named";
    b.tagged = true;
    note(ctx, api.line(b.who));
    api.name(b.who, "wreck");
  } });
}

// js/game/bodies-poses.js
var LIE = {
  // rolled over: one arm flung out, feet fallen outward
  lie_back2: { hips: [-90, 180, 0], spine: [-3, -4, -3], chest: [-2, 2, -4], neck: [-4, -12, -4], head: [-2, -26, -8], armL: [4, 30, 88], foreL: [34, 0, 0], handL: [10, 0, 0], armR: [-5, 18, 16], foreR: [16, 0, 0], handR: [4, -10, 0], thighL: [6, 26, 10], shinL: [-16, 0, 0], thighR: [2, 20, 5], shinR: [-5, 0, 0], foot: [-32, 0, 0], hand: "dead", jaw: 0.3, lids: 0.3, eyes: [-2, 6] },
  // as the sea leaves them: on the front, face turned, one arm up the sand
  lie_front2: { hips: [-90, 0, 0], spine: [2, 4, 3], chest: [2, 5, 2], neck: [12, 16, 5], head: [9, 36, 7], armL: [-14, -16, 10], foreL: [8, 0, 0], handL: [6, -20, 0], armR: [120, -20, 36], foreR: [48, 0, 0], handR: [-6, -40, 0], thighL: [2, 9, 6], shinL: [-8, 0, 0], thighR: [26, 20, 20], shinR: [-48, 0, 0], foot: [-42, 0, 0], hand: "dead", jaw: 0.24, lids: 0.35 },
  // the collar in your fist: chest off the ground, head hanging back, arms trailing above
  lie_drag: { hips: [-90, 180, 0], spine: [-7, 0, 1], chest: [-10, 0, 2], neck: [14, 8, 6], head: [20, 15, 12], armL: [14, 20, 40], foreL: [10, 0, 0], handL: [-14, 0, 0], armR: [10, 24, 54], foreR: [16, 0, 0], handR: [-10, 0, 0], thighL: [-2, 14, 4], shinL: [-3, 0, 0], thighR: [1, 20, 6], shinR: [-8, 0, 0], foot: [-36, 0, 0], hand: "dead", jaw: 0.55, lids: 0.3 },
  // the ten in the storm and the six in the bunks: straight, arms at the sides. Somebody put them like this.
  lie_line: { hips: [-90, 180, 0], neck: [-2, 0, 0], head: [-3, 0, 0], arm: [-3, 8, 9], fore: [8, 0, 0], thigh: [0, 6, 1.5], shin: [-2, 0, 0], foot: [-26, 0, 0], hand: "dead", jaw: 0.12, lids: 0.55 }
};
function addPoses(table) {
  if (table) for (const k in LIE) table[k] ??= LIE[k];
}

// js/game/bodies-view.js
var NEXT = ["sailor4", "sailor1", "sailor2", "sailor3", "sailor5", "sailor6", "joss"];
var FAR = 95;
var SHOWN = /* @__PURE__ */ new Set(["washing", "ashore", "open", "drag", "bunk", "named", "saved", "died"]);
function makeView(ctx, api, house) {
  const T = ctx.THREE, S = ctx.state, P = S.player, live = /* @__PURE__ */ new Map(), v = new T.Vector3(), w = new T.Vector3(), q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), m4 = new T.Matrix4(), e = new T.Euler(0, 0, 0, "YXZ"), sc = new T.Vector3(), cam = ctx.camera, fwd = new T.Vector3();
  let sheets = null, sig = -1, slow = 0, clean = false, spread = false, holds = -1, clock = 0;
  const H = () => ctx.sys.humans, ground = (x, z) => house.inHouse(x, z, 0.2) ? 1.82 : ctx.sys.sand?.inSand?.(x, z) ? ctx.sys.sand.height(x, z) : groundHeight(x, z);
  const modelFor = (n) => H()?.has?.(n) ? n : NEXT.find((k) => H()?.has?.(k)) || null;
  const inView = (x, y, z, wide = 0.35) => {
    v.set(x - cam.position.x, y - cam.position.y, z - cam.position.z);
    const d = v.length();
    if (d < 0.01) return true;
    return v.dot(fwd) / d > wide && d < 60;
  };
  const FRONT = ["drowned", "face_down", "lie_front2"], BACK = ["back", "lie_back2"];
  function poseName(b) {
    if (b.phase === "drag") return "lie_drag";
    if (b.phase === "saved") return "curled";
    if (b.phase === "bunk" || b.phase === "named") return b.who % 3 ? "lie_line" : "hands_folded";
    if (b.face !== "up") return b.who === 13 ? "joss" : FRONT[b.id % 3];
    if (b.kind === "survivor") return "curled";
    if (b.who === 12) return "hands_folded";
    return BACK[b.id % 2];
  }
  function lay(o, name, fade) {
    const b = o.b, h = o.h;
    if (o.limp) {
      o.limp = false;
      h.ragdoll(false);
    }
    o.name = name;
    h.yaw = b.yaw;
    h.root.position.set(b.x, b.y, b.z);
    h.root.quaternion.setFromAxisAngle(UP, -h.yaw);
    const flat = b.phase === "bunk" || b.phase === "named" || b.phase === "saved", G = flat ? () => b.y : ground;
    h.pose(name);
    try {
      h.settle(G, { sink: flat ? 0.035 : 0.022, tilt: !flat });
    } catch (x) {
      if (!o.warned) {
        o.warned = true;
        console.warn("[bodies] could not settle", h.name, x);
      }
      h.root.position.y = b.y - 0.78 * h.size;
    }
    o.lift = h.root.position.y - b.y;
    o.tilt.copy(h.root.quaternion);
    if (fade) {
    }
  }
  function make(b) {
    const n = modelFor(b.model);
    if (!n) return null;
    const h = H().spawn(n, { pos: v.set(b.x, b.y, b.z), yaw: b.yaw, lod: 1, seed: b.id * 97 + b.who, skin: b.kind === "survivor" ? "live" : "dead" });
    if (!h) return null;
    const o = { b, h, name: "", lift: 0, tilt: new T.Quaternion(), going: 0, was: b.phase, jaw: 0, stir: 0, roll: 0, eyes: false, warned: false };
    h.root.name = "body " + b.id;
    live.set(b.id, o);
    lay(o, poseName(b));
    if (b.dropped > ctx.time.now - 0.6) {
      h.root.position.set(b.x, b.y + 0.12, b.z);
      h.root.quaternion.setFromAxisAngle(UP, -b.yaw);
      h.pose("limp");
      slump(o);
    }
    return o;
  }
  function slump(o, up = 0) {
    const h = o.h;
    if (o.limp || !h.ragdoll || !ctx.sys.physics?.ragdoll) return;
    h.root.visible = true;
    h.root.position.y += up;
    h.root.updateMatrixWorld(true);
    o.limp = !!h.ragdoll(true, { mass: 82, damp: 1.15 });
  }
  const end = (o) => {
    o.h.dispose();
    live.delete(o.b.id);
  };
  const view = {
    live,
    humanOf: (b) => b ? live.get(b.id)?.h ?? null : null,
    async init() {
      addPoses(H()?.POSES);
      const names = [...new Set(PEOPLE.filter((p) => !p.special).map((p) => p.model))];
      await H()?.load?.(names);
      const g = await ctx.assets.model("sheets");
      if (!g) return;
      const geo = {};
      g.scene.updateMatrixWorld(true);
      g.scene.traverse((o) => {
        if (o.isMesh) geo[o.name] = o.geometry;
      });
      const cloth = ctx.assets.material("cloth", { vertexColors: true, side: T.DoubleSide, metalness: 0, color: 7699317, name: "sheet" }), wire = new T.MeshStandardMaterial({ name: "wire", color: 7105126, roughness: 0.5, metalness: 0.8, vertexColors: true }), card = new T.MeshStandardMaterial({ name: "label", color: 11051923, roughness: 0.9, vertexColors: true, side: T.DoubleSide });
      cloth.metalnessMap = null;
      sheets = { cloth };
      const mk = (k, name, mat) => {
        if (!geo[name]) return;
        const i = sheets[k] = new T.InstancedMesh(geo[name], mat, 24);
        i.name = name;
        i.count = 0;
        i.castShadow = k !== "label";
        i.receiveShadow = true;
        i.frustumCulled = false;
        i.instanceMatrix.setUsage(T.DynamicDrawUsage);
        ctx.scene.add(i);
      };
      mk("a", "sheet_a", cloth);
      mk("b", "sheet_b", cloth);
      mk("folded", "sheet_folded", cloth);
      mk("tie", "sheet_tie", wire);
      mk("label", "sheet_label", card);
    },
    add() {
    },
    // made in update(), when it is near enough to matter
    drop(b) {
      const o = live.get(b.id);
      if (o) end(o);
      sig = -1;
    },
    lose(b) {
      const o = live.get(b.id);
      if (o) {
        o.going = 1e-3;
        o.sea = o.was === "ashore" || o.was === "washing";
      }
      sig = -1;
    },
    pose(b) {
      const o = live.get(b.id);
      if (!o) return;
      if (b.phase === "carried") {
        o.h.root.visible = false;
        return;
      }
      if (b.phase === "open" && o.name === "lie_drag" && o.was === "drag") {
        o.name = "";
        o.roll = 0;
        slump(o, 0.02);
        return;
      }
      lay(o, poseName(b), true);
      o.roll = b.phase === "open" ? 0.5 : 0;
    },
    sign(b, s) {
      const o = live.get(b.id);
      if (!o) return;
      const h = o.h;
      if (s === "fingers") {
        if (H().CLIPS?.finger_curl) h.play("finger_curl", { loop: false, fade: 0.4 });
        else if (h.A?.hand) {
          h.old.copy(h.now);
          h.A.hand("R", "grip", 0.8);
          h.fade = 2.4;
          h.fadeT = 0;
          h.dirty = true;
        }
      } else if (s === "chest") o.stir = 1.6;
      else if (s === "keeper") o.jaw = 1.1;
      else if (s === "cough") {
        o.stir = 1.1;
        o.jaw = 0.5;
      }
    },
    sheets(what) {
      if (what === "clean") clean = true;
      else if (what === "dirty") clean = false;
      else if (what === "reflection") {
        spread = true;
        sig = -1;
      }
      if (sheets?.cloth) sheets.cloth.color.set(clean ? 11120811 : 7699317);
    },
    holdTag() {
      const s = S.run.stored;
      for (let i = s.length - 1; i >= 0; i--) if (s[i].logged && !s[i].gone && s[i].n) {
        holds = s[i].slab;
        sig = -1;
        return true;
      }
      return false;
    },
    update(dt) {
      cam.getWorldDirection(fwd);
      clock += dt;
      slow -= dt;
      const B = S.bodies, C = cam.position;
      if (slow <= 0) {
        slow = 0.25;
        for (let i = 0; i < B.length; i++) {
          const b = B[i];
          if (!live.has(b.id) && SHOWN.has(b.phase) && Math.hypot(b.x - C.x, b.z - C.z) < FAR) make(b);
        }
      }
      for (const o of live.values()) {
        const b = o.b, h = o.h, r = h.root, d = Math.hypot(b.x - C.x, b.y - C.y, b.z - C.z);
        if (o.going) {
          o.going += dt;
          if (o.sea) {
            const k = o.going / 7;
            r.position.x = b.x + k * k * 9;
            r.position.y = b.y + o.lift - k * k * 1.5 + Math.sin(k * 9) * 0.05;
            r.rotateY(dt * 0.09);
            if (k >= 1) {
              end(o);
            }
          } else if (!inView(b.x, b.y, b.z, 0.2)) end(o);
          continue;
        }
        if (b.phase === "slab" || b.phase === "logged") {
          end(o);
          sig = -1;
          continue;
        }
        if (b.phase === "worn") {
          end(o);
          continue;
        }
        if (b.phase === "carried") {
          r.visible = false;
          continue;
        }
        r.visible = d < FAR + 10;
        if (!r.visible) {
          if (d > FAR + 25) end(o);
          continue;
        }
        h.setLOD(d < 6 ? 0 : d < 20 ? 1 : 2);
        if (b.phase !== o.was) {
          const a = o.was;
          o.was = b.phase;
          if (a === "washing" || a === "carried" || b.phase === "named" && a !== "bunk") lay(o, poseName(b));
          if (a === "carried" && b.phase === "died") slump(o, 0.8);
        }
        if (b.phase === "washing") {
          const sea = Math.sin(clock * 1.9 + b.id) * 0.5 + Math.sin(clock * 1.2) * 0.5, f = Math.min(1, Math.max(0, (b.x - b.x1) / 4));
          r.position.set(b.x, b.y + o.lift + f * 0.03 * sea, b.z);
          q.setFromEuler(e.set(0.05 * sea * f, 0, 0.12 * f * Math.sin(clock * 1.4 + b.id)));
          r.quaternion.copy(o.tilt).multiply(q);
        } else if (b.phase === "drag") {
          h.yaw = b.yaw;
          const s = 0.6, fx = Math.sin(b.yaw), fz = -Math.cos(b.yaw), pit = Math.atan2(ground(b.x + fx * s, b.z + fz * s) - ground(b.x - fx * s, b.z - fz * s), s * 2), g = Math.min(1, dt * 10), jog = Math.min(1, Math.hypot(P.vx || 0, P.vz || 0)) * Math.sin(clock * 6.5);
          q.setFromEuler(e.set(pit + 0.05, -h.yaw, jog * 0.025));
          r.quaternion.slerp(q, g);
          r.position.set(b.x, b.y + o.lift + 0.05, b.z);
        } else if (o.roll > 0 && !o.limp) {
          o.roll = Math.max(0, o.roll - dt);
          const k = o.roll / 0.5;
          q.setFromAxisAngle(w.set(0, 0, 1), k * k * 0.85);
          r.quaternion.copy(o.tilt).multiply(q);
          r.position.set(b.x, b.y + o.lift + k * 0.05, b.z);
        }
        life(o, b, h, d, dt);
      }
      board();
    }
  };
  function life(o, b, h, d, dt) {
    if (b.held > 0 && h.reach) {
      h.reach("R", w.set(P.x, P.y + 0.1, P.z), 0.96);
      o.held = true;
    } else if (o.held) {
      o.held = false;
      h.reach("R", null);
      lay(o, poseName(b));
    }
    if (d < 9 && b.rolled) {
      if (b.kind === "grabber" && !b.quiet) {
        w.copy(cam.position);
        o.look ??= w.clone();
        o.look.lerp(w, Math.min(1, dt * 1.1));
        h.eyes(o.look);
        o.eyes = true;
      } else if (b.kind === "survivor") {
        if (!h.breath && b.phase !== "died") h.breath = 0.5;
      } else if (o.eyes) {
        o.eyes = false;
        h.eyes(null);
      }
    }
    if (b.phase === "died" && h.breath) h.breath = 0;
    if (b.phase === "saved" && !h.breath) h.breath = 0.8;
    if (o.stir > 0) {
      o.stir -= dt;
      h.breath = o.stir > 0 ? 1.6 : b.kind === "survivor" ? 0.5 : 0;
      if (o.stir <= 0) h.dirty = true;
    }
    if (o.jaw > 0) {
      o.jaw -= dt;
      h.jaw(o.jaw > 0 ? 0.25 + 0.3 * Math.abs(Math.sin(o.jaw * 9)) : 0.15);
    }
  }
  function board() {
    if (!sheets) return;
    const near = Math.hypot(cam.position.x - 35, cam.position.z + 9) < 42;
    for (const k of ["a", "b", "folded", "tie", "label"]) if (sheets[k]) sheets[k].visible = near;
    if (!near) return;
    const s = S.run.stored;
    let n = s.length * 1e6 + (S.run.deaths === 0 ? 7 : 0);
    for (let i = 0; i < s.length; i++) n += (s[i].slab + 1) * (1 + (s[i].gone ? 1e3 : 0) + (s[i].tied ? 100 : 0) + (s[i].lifted ? 40 : 0) + (s[i].logged ? 10 : 0)) * (i + 3);
    if (n === sig) return;
    sig = n;
    const c = { a: 0, b: 0, folded: 0, tie: 0, label: 0 }, put = (k, t2, dx, dy, dz, yaw, kx = 1, ky = 1, kz = 1) => {
      const i = sheets[k];
      if (!i || c[k] >= 24) return;
      const s0 = Math.sin(t2.yaw), c0 = Math.cos(t2.yaw);
      v.set(t2.x + dx * c0 - dz * s0, t2.y + dy, t2.z + dx * s0 + dz * c0);
      q.setFromAxisAngle(UP, -(t2.yaw + yaw));
      i.setMatrixAt(c[k]++, m4.compose(v, q, sc.set(kx, ky, kz)));
    }, t = { x: 0, y: 0, z: 0, yaw: 0 };
    for (const o of s) {
      house.at(o.slab, t);
      const r = (o.n * 37 + o.slab * 11) % 17 / 17;
      if (o.gone) {
        put("folded", t, 0.02, 0, -0.05, r * 0.1 - 0.05);
        continue;
      }
      const short = o.kind === "hermit" && !o.n ? 0.74 : 0.97 + r * 0.05;
      put((o.n + o.slab) % 2 ? "a" : "b", t, 0, 0, short < 0.9 ? -0.25 : 0, (r - 0.5) * 0.05, 0.96 + r * 0.07, 0.94 + r * 7 % 1 * 0.12, short);
      if (o.tied) put("tie", t, 0, 8e-3, 0, 0, 1, 1.03, 1);
      if (o.logged && o.n) holds === o.slab ? put("label", t, -0.02, 0.235, -0.2, 1.9) : put("label", t, 0.1, 0.1, 0.93, r - 0.5);
    }
    if (S.run.deaths === 0) {
      house.at(23, t);
      spread ? put("b", t, 0, 0, 0, 0.03, 1, 0.16, 1) : put("folded", t, 0, 0, 0.1, 0.04);
    }
    for (const k in c) if (sheets[k]) {
      sheets[k].count = c[k];
      sheets[k].instanceMatrix.needsUpdate = true;
    }
  }
  return view;
}

// js/game/bodies-lost.js
var WHERE = { cottage: [-4.9, 2.2, 75], graves: [1.4, 0.8, 300], shed: [-4.2, 2.4, 80], dockHead: [0.9, 1.9, 178], horn: [-3.1, 1.2, 165], mast: [1.2, -1.1, 20], pools: [-2, 3, 10] };
var LATER = 40;
var BEAM = 1.5;
var FALL = 1.5;
function makeLost(ctx, api) {
  const S = ctx.state, P = S.player, T = ctx.THREE, v = new T.Vector3(), people = /* @__PURE__ */ new Map();
  let slow = 0;
  const near = () => {
    let b = null, d = 3.2;
    for (const q of S.bodies) {
      if (q.phase !== "lost" || !(q.stand <= 0) || q.lying) continue;
      const k = (q.x - P.x) ** 2 + (q.z - P.z) ** 2;
      if (k < d && Math.abs(q.y - P.y) < 2) {
        d = k;
        b = q;
      }
    }
    return b;
  };
  const down = (b) => {
    if (b.lying) return;
    b.lying = 1e-3;
    const h = people.get(b.id);
    if (h) {
      h.lyingPose = "face_down";
      h.play("fall", { loop: false, fade: 0.3 });
    }
    ctx.sys.audio?.play?.("body_drop", { pos: v.set(b.x, b.y + 0.3, b.z), gain: 0.6 });
    note(ctx, b.model === "maud" ? "She lies down. She was only waiting." : "He lies down. He was only waiting.");
    ctx.bus.emit("body:found", { body: b });
  };
  makeSpots(ctx).add({ id: "body.lost", pos: (o) => {
    const b = near();
    return b ? o.set(b.x, b.y + 1.38, b.z) : o.set(0, -99, 0);
  }, radius: 1.9, label: () => near()?.model === "maud" ? "Touch her shoulder" : "Touch his shoulder", hold: 1, when: () => !P.carry && !!near(), use: () => {
    const b = near();
    if (b) down(b);
  } });
  const lost = {
    near,
    at: (b) => people.get(b.id) || null,
    free(hides) {
      return hides.filter((h) => !S.bodies.some((b) => b.phase === "lost" && b.hide === h));
    },
    place(b, hide) {
      b.hide = WHERE[hide] && PLACES[hide] ? hide : null;
      if (!b.hide) return;
      const w = WHERE[hide], p = PLACES[hide];
      b.stand = LATER;
      b.lying = 0;
      b.lit = 0;
      b.at = { x: p[0] + w[0], z: p[1] + w[1], yaw: w[2] * Math.PI / 180 };
    },
    fixed(dt) {
      for (const b of S.bodies) {
        if (b.phase !== "lost" || !b.hide) continue;
        if (b.stand > 0) {
          b.stand -= dt;
          if (b.stand <= 0) {
            if (Math.hypot(b.at.x - P.x, b.at.z - P.z) < 16) {
              b.stand = 4;
              continue;
            }
            b.x = b.at.x;
            b.z = b.at.z;
            b.yaw = b.at.yaw;
            b.y = Math.max(groundHeight(b.x, b.z), ctx.sys.physics?.groundAt?.(b.x, b.z, groundHeight(b.x, b.z) + 2) ?? -9);
          }
          continue;
        }
        if (b.lying) {
          b.lying += dt;
          if (b.lying > FALL) {
            b.lying = 0;
            b.hide = null;
            b.phase = "open";
            b.touched = true;
            b.face = "down";
            b.rolled = false;
            b.left = 0;
            b.until = 0;
            const a = S.run.lost, i = a.indexOf(b.who);
            if (i >= 0) a.splice(i, 1);
            people.get(b.id)?.dispose();
            people.delete(b.id);
          }
          continue;
        }
        const k = ctx.sys.lamp?.beamHits?.(v.set(b.x, b.y + 1, b.z), 0.7) ?? 0;
        b.lit = k > 0.04 ? (b.lit || 0) + dt * k : 0;
        if (b.lit > BEAM) down(b);
      }
    },
    update(dt) {
      if ((slow -= dt) > 0) return;
      slow = 0.3;
      const C = ctx.camera.position;
      for (const [id, h] of people) {
        const b = api.byId(id);
        if (!b || b.phase !== "lost") {
          h.dispose();
          people.delete(id);
        } else h.root.visible = Math.hypot(b.x - C.x, b.z - C.z) < 75;
      }
      for (const b of S.bodies) if (b.phase === "lost" && b.hide && b.stand <= 0 && !b.lying && !people.has(b.id) && Math.hypot(b.x - C.x, b.z - C.z) < 70) {
        const h = ctx.sys.humans?.spawn?.(b.model, { pos: v.set(b.x, b.y, b.z), yaw: b.yaw, seed: b.id * 97 + b.who, skin: "dead", idle: "limp", sway: 0.25 });
        if (h) {
          h.play("stand", { fade: 0 });
          h.root.name = "lost " + b.id;
          people.set(b.id, h);
        }
      }
    },
    reset() {
      for (const h of people.values()) h.dispose();
      people.clear();
    }
  };
  return lost;
}

// js/game/bodies.js
var TIMES = { bell: 90, check: 3, wash: 7, reach: 2.3, air: 60, beam: { grabber: 1.5, hermit: 3 }, drag: 1.5 };
var HIDES = ["cottage", "graves", "shed", "dockHead", "horn", "mast"];
function create(ctx) {
  const S = ctx.state, bus = ctx.bus, P = S.player, v = new ctx.THREE.Vector3();
  let nextId = 1, house, view, lost, cur = null, toll = 0, grooveX = 0, grooveZ = 0;
  const run = () => S.run, used = () => run().used || (run().used = []);
  const say = (id, b) => ctx.sys.voice?.say?.(id, { pos: v.set(b.x, b.y + 0.3, b.z) }), snd = (n, b, o) => ctx.sys.audio?.play?.(n, { pos: v.set(b.x, b.y + 0.3, b.z), ...o });
  const ground = (x, z) => house && house.inHouse(x, z, 0.2) ? 1.82 : ctx.sys.sand?.inSand?.(x, z) ? ctx.sys.sand.height(x, z) : groundHeight(x, z);
  function shoreX(z, d) {
    let a = 30, b = 52;
    for (let i = 0; i < 18; i++) {
      const m = (a + b) / 2;
      if (coast(m, z) > d) a = m;
      else b = m;
    }
    return (a + b) / 2;
  }
  const api = {
    people: PEOPLE,
    TIMES,
    KINDS,
    plan: (n) => BODY_PLAN[n] || [],
    get current() {
      return cur;
    },
    get dragged() {
      const a = S.bodies;
      for (let i = 0; i < a.length; i++) if (a[i].phase === "drag") return a[i];
      return null;
    },
    byId(id) {
      const a = S.bodies;
      for (let i = 0; i < a.length; i++) if (a[i].id === id) return a[i];
      return null;
    },
    humanOf: (b) => view?.humanOf(b) ?? null,
    sheet(what) {
      view?.sheets(what);
    },
    holdTag() {
      view?.holdTag();
    },
    // small changes in the boathouse while you are away (scares 11, 18, 31)
    line: (n) => {
      const p = person(n);
      return p ? `${p.name}, ${p.role}. ${p.detail}` : "Nobody.";
    },
    get house() {
      return house;
    },
    get lost() {
      return lost;
    },
    count: (n) => house.count(n),
    headOf(out) {
      return cur ? out.set(cur.x + Math.sin(cur.yaw) * 0.72, cur.y + 0.2, cur.z - Math.cos(cur.yaw) * 0.72) : null;
    },
    async init() {
      house = makeHouse(ctx, api);
      lost = makeLost(ctx, api);
      makeJobs(ctx, api, house);
      if (ctx.renderer) {
        view = makeView(ctx, api, house);
        await view.init();
      }
      api.reset();
    },
    reset() {
      for (const b of S.bodies) view?.drop(b);
      S.bodies.length = 0;
      cur = null;
      toll = 0;
      house?.reset();
      lost?.reset();
      if (!run().hidden.length) api.hide();
      if (run().night === 4) api.fillBunks();
      if (P.carry === "body" || P.carry === "survivor") setCarry(ctx, null);
    },
    // ---- who is not so dead. Decided once, at the start of a run.
    hide() {
      const r = ctx.rng, h = run().hidden;
      h.length = 0;
      h.push({ night: 2, i: 1, kind: "grabber" });
      h.push({ night: 3, i: r.int(0, 10), kind: r.pick(MIX) });
      h.push({ night: 4, i: r.pick([0, 2, 3]), kind: r.chance(0.5) ? "survivor" : r.pick(MIX) });
    },
    kindFor(i) {
      for (const h of run().hidden) if (h.night === run().night && h.i === i) return h.kind;
      return "dead";
    },
    draw() {
      const free = DRAWABLE.filter((n) => !used().includes(n)), fresh = free.filter((n) => !S.perm.book.includes(n)), old = free.filter((n) => S.perm.book.includes(n));
      const from = fresh.length && (!old.length || ctx.rng.chance(0.7)) ? fresh : old.length ? old : free;
      return from.length ? ctx.rng.pick(from) : 0;
    },
    spawn(who, kind, o = {}) {
      let n = 0;
      for (const b2 of S.bodies) if (!b2.extra && b2.phase !== "bunk" && b2.phase !== "named") n++;
      if (typeof who === "string") who = PEOPLE.find((p2) => p2.model === who)?.n;
      kind = kind || (o.extra ? "dead" : api.kindFor(n));
      who = kind === "survivor" ? 0 : who || api.draw();
      if (who && !used().includes(who)) used().push(who);
      const p = person(who), z = o.z ?? (o.storm !== void 0 ? 1.5 + o.storm * 2.1 : 12 + ctx.rng.range(-7, 7)), joss = who === 13;
      const x = shoreX(z, joss ? 0.9 : o.storm !== void 0 ? 2.4 : ctx.rng.range(1.5, 2.9)), b = {
        id: nextId++,
        who,
        name: p?.name ?? "Nobody you know",
        model: p?.model ?? "sailor4",
        kind,
        x: x + 7,
        y: 0,
        z,
        x1: x,
        yaw: joss ? -Math.PI / 2 : o.storm !== void 0 ? -Math.PI / 2 : ctx.rng.range(-2.4, -0.7),
        phase: "washing",
        t: 0,
        bell: TIMES.bell,
        until: o.until ?? 0,
        calm: !!o.calm || o.storm !== void 0,
        rolled: false,
        touched: false,
        eyes: null,
        mirror: null,
        pulse: null,
        tagged: false,
        slab: -1,
        quiet: false,
        held: 0,
        sign: false,
        signT: 0,
        beam: 0,
        air: 0,
        left: 0,
        extra: !!o.extra,
        away: !!o.away,
        tape: o.tape || 0,
        face: who === 12 ? "up" : "down",
        looked: 0,
        ask: 0
      };
      if (joss || who === 12) b.rolled = false;
      S.bodies.push(b);
      view?.add(b);
      bus.emit("body:spawn", { body: b });
      return b;
    },
    storm(n = 10, until = 7) {
      for (let i = 0; i < n; i++) api.spawn(null, null, { storm: i, until });
    },
    fillBunks() {
      for (let i = 0; i < 6; i++) {
        const who = api.draw();
        if (!who) return;
        used().push(who);
        const p = person(who);
        v.set(99 + i % 3 * 2.1 - 2, 2.4 + (i > 2 ? 1 : 0), 99);
        ctx.sys.wreck?.anchor?.("bunk." + i, v);
        S.bodies.push({ id: nextId++, who, name: p.name, model: p.model, kind: "dead", x: v.x, y: v.y, z: v.z, yaw: 0, phase: "bunk", bunk: i, tagged: false, t: 0, bell: 0 });
      }
    },
    unnamed() {
      let n = 38;
      for (const k of run().laid) if (k !== 1 && k !== 4 && k !== 27) n--;
      return n;
    },
    // ---- hands on
    touch(b) {
      if (b.touched) return;
      b.touched = true;
      if (b.phase === "ashore" || b.phase === "washing") {
        b.x = b.x1;
        b.phase = "open";
      }
      bus.emit("body:touch", { body: b });
    },
    roll(b) {
      api.touch(b);
      b.rolled = true;
      b.face = "up";
      snd("body_roll", b);
      view?.pose(b);
      bus.emit("body:roll", { body: b });
      note(ctx, b.who ? person(b.who).detail : "Nobody you know. His clothes are new.");
    },
    check(b, what) {
      if (!b.rolled || !KINDS[b.kind]) return null;
      const r = b[what] = KINDS[b.kind][what];
      note(ctx, WORDS[what][r]);
      bus.emit("body:check", { body: b, what, result: r });
      const done = (b.eyes ? 1 : 0) + (b.mirror ? 1 : 0) + (b.pulse ? 1 : 0);
      if (b.kind === "whisperer" && done === 2 && !b.sign) {
        sign(b);
        b.ask = 9;
        say(b.model === "maud" ? "whisperer.keeper.f" : "whisperer.keeper", b);
      }
      if (b.kind === "survivor" && done === 3 && !b.sign) {
        sign(b);
        say("survivor.cough", b);
      }
      if (b.kind === "grabber" && !b.quiet && done === 3) grab(b);
      return r;
    },
    tag(b) {
      if (!b.rolled || b.tagged) return;
      if (b.kind === "grabber" && !b.quiet) return grab(b);
      if (b.kind === "hermit") return hermit(b, true);
      b.tagged = true;
      ctx.sys.audio?.play?.("pen");
      note(ctx, "A blank tag. It wants a name.");
      bus.emit("body:tag", { body: b });
    },
    drag(b) {
      if (api.dragged || P.carry || b.held) return;
      if (b.kind === "grabber" && !b.quiet) return grab(b);
      if (b.kind === "hermit") return hermit(b, true);
      b.phase = "drag";
      setCarry(ctx, "body");
      grooveX = b.x;
      grooveZ = b.z;
      view?.pose(b);
      bus.emit("body:drag", { body: b });
    },
    letGo() {
      const b = api.dragged;
      if (!b) return;
      b.phase = "open";
      b.left = 0;
      setCarry(ctx, null);
      view?.pose(b);
      bus.emit("body:drop", { body: b });
    },
    carry(b) {
      if (b.kind !== "survivor" || P.carry) return;
      b.phase = "carried";
      b.air = TIMES.air;
      setCarry(ctx, "survivor");
      say("survivor.carry", b);
      view?.pose(b);
      bus.emit("body:carry", { body: b });
    },
    toStove() {
      const b = S.bodies.find((q) => q.phase === "carried");
      if (!b) return;
      b.phase = "saved";
      setCarry(ctx, null);
      run().flags.survivor = true;
      earn(PAY.survivor, "survivor");
      b.x = -1.28;
      b.y = TOP;
      b.z = -2.2;
      b.yaw = Math.atan2(-2.4 - b.x, 1.6 + b.z);
      say("survivor.stove", b);
      view?.pose(b);
      bus.emit("body:saved", { body: b });
      bus.emit("achievement", { id: "still_warm" });
      const n = ctx.rng.int(1, 3), night = run().night, still = () => b.phase === "saved" && run().night === night;
      ctx.after(14, () => {
        if (still()) say("survivor.thanks", b);
      });
      ctx.after(32, () => {
        if (!still()) return;
        say("survivor.truth." + n, b);
        run().flags.truth = n;
        (run().log ||= []).push(["“She isn’t lost. She knows exactly where you are.”", "“The ones you’ve laid out don’t climb.”", "“He’ll not break your door if you open it. He always asks first.”"][n - 1]);
        bus.emit("survivor:truth", { n });
      });
    },
    unwear(id, e) {
      const b = api.byId(id);
      if (!b || b.phase !== "worn") return null;
      b.phase = "open";
      b.x = e.x;
      b.z = e.z;
      b.y = ground(b.x, b.z);
      b.yaw = e.yaw ?? b.yaw;
      b.dropped = ctx.time.now;
      b.left = 0;
      b.face = "up";
      b.rolled = true;
      snd("body_drop", b);
      view?.pose(b);
      bus.emit("body:dropped", { body: b });
      return b;
    },
    strike(b) {
      snd("hit_wet", b);
      bus.emit("body:struck", { body: b });
      if (b.kind === "grabber") quiet(b);
      else if (b.kind === "hermit") hermit(b, true);
      else if (b.kind === "survivor" && b.phase !== "died") {
        b.phase = "died";
        run().flags.struck = true;
        run().cash = Math.max(0, run().cash - 100);
        bus.emit("body:died", { body: b });
      }
    },
    answer(b) {
      if (b.kind !== "whisperer" || b.ask <= 0) return;
      b.ask = 0;
      bus.emit("body:answered", { body: b });
      lose(b, "answered");
    },
    // A person is called in, from the boathouse, a bunk, the Tangle, June, Annie, Crowe or the ring.
    name(n, how) {
      const r = run(), book = S.perm.book, p = person(n);
      if (!p) return false;
      const first = !book.includes(n);
      if (!r.laid.includes(n)) r.laid.push(n);
      if (!r.named.includes(n)) r.named.push(n);
      if (first) {
        book.push(n);
        ctx.save?.savePerm?.();
      }
      bus.emit("name", { n, how, first });
      const a = (id) => bus.emit("achievement", { id });
      if (n === 13) a("he_could_swim");
      if (n === 25) {
        a("brother");
        r.flags.hugh = true;
        r.flags.halfPrice = r.night;
      }
      if (n === 41) a("forty_and_one");
      if (r.named.includes(35) && r.named.includes(36)) a("wrong_tags");
      if (book.length >= 20) a("halfway_down");
      if (book.length >= 41) a("the_whole_ship");
      return true;
    },
    fixed(dt) {
      const B = S.bodies, clock = S.clock.running;
      cur = null;
      let best = TIMES.reach * TIMES.reach, waiting = Infinity;
      lost.fixed(dt);
      for (let i = 0; i < B.length; i++) {
        const b = B[i];
        if (b.phase === "washing") wash(b, dt);
        else if (b.phase === "ashore") {
          if (!b.calm && clock && !(S.input.use && dist(b) < TIMES.reach)) {
            b.bell -= dt;
            if (b.bell < waiting) waiting = b.bell;
            if (b.bell <= 0) lose(b, "sea");
          }
        } else if (b.phase === "open") open(b, dt);
        else if (b.phase === "drag") pull(b, dt);
        else if (b.phase === "carried") {
          b.x = P.x;
          b.y = P.y;
          b.z = P.z;
          b.air -= dt;
          if (b.air <= 0) {
            b.phase = "died";
            setCarry(ctx, null);
            note(ctx, "He has stopped shaking.");
            bus.emit("body:died", { body: b });
          }
        }
        if (b.until && clock && S.clock.h >= b.until && (b.phase === "ashore" || b.phase === "open")) lose(b, "storm");
        if (b.phase === "ashore" || b.phase === "open" || b.phase === "bunk") {
          const d = (b.x - P.x) ** 2 + (b.z - P.z) ** 2;
          if (d < best && Math.abs(b.y - P.y) < 2.5) {
            best = d;
            cur = b;
          }
        }
      }
      if (waiting < Infinity) {
        toll -= dt;
        if (toll <= 0) {
          toll = 2.2 + waiting * 0.075;
          bus.emit("bell", { left: waiting, first: false });
        }
      }
      if (S.input.firePressed && cur && cur.phase === "open" && Math.sin(P.yaw) * (cur.x - P.x) - Math.cos(P.yaw) * (cur.z - P.z) > 0 && P.pitch < -0.3) api.strike(cur);
      house.fixed(dt);
    },
    update(dt) {
      view?.update(dt);
      lost?.update(dt);
    },
    snapshot: () => ({ nextId, bodies: structuredClone(S.bodies), morgue: { ...S.morgue } }),
    restore(o) {
      if (!o) return;
      for (const b of S.bodies) view?.drop(b);
      S.bodies.length = 0;
      for (const b of structuredClone(o.bodies)) {
        S.bodies.push(b);
        if (b.phase !== "slab" && b.phase !== "logged" && b.phase !== "lost") view?.add(b);
      }
      nextId = o.nextId;
      Object.assign(S.morgue, o.morgue);
    }
  };
  const dist = (b) => Math.hypot(b.x - P.x, b.z - P.z), earn = (n, why) => ctx.sys.money ? ctx.sys.money.earn(n, why) : run().cash += n;
  function sign(b) {
    b.sign = true;
    const s = KINDS[b.kind].sign;
    note(ctx, WORDS.sign[s]);
    view?.sign(b, s);
    bus.emit("body:sign", { body: b, sign: s });
  }
  function grab(b) {
    if (b.held || b.quiet) return;
    b.held = 8;
    snd("sting_grab", b, { bus: "scare" });
    ctx.sys.enemies?.spawn?.("grabber", { x: b.x, y: b.y, z: b.z, body: b.id });
    bus.emit("body:grab", { body: b });
  }
  function quiet(b) {
    if (b.quiet) return;
    b.quiet = true;
    b.held = 0;
    bus.emit("body:quiet", { body: b });
  }
  function hermit(b, angry) {
    if (b.phase === "drag") api.letGo();
    b.kind = "dead";
    b.quiet = true;
    snd("body_drop", b);
    const e = ctx.sys.enemies?.spawn?.("hermit", { x: b.x, y: b.y, z: b.z, yaw: b.yaw, flee: !angry, bare: !angry, body: b.id });
    if (angry && e) b.phase = "worn";
    else view?.pose(b);
    bus.emit("body:hermit", { body: b, angry });
  }
  function wash(b, dt) {
    b.t += dt;
    const k = Math.min(1, b.t / TIMES.wash), e = k * k * (3 - 2 * k), s = Math.sin(k * 9) * 0.5 * (1 - k);
    b.x = b.x1 + 7 * (1 - e) + s;
    b.y = Math.max(ground(b.x, b.z), (ctx.sys.ocean?.height?.(b.x, b.z) ?? 0) - 0.15);
    if (k >= 1) {
      b.x = b.x1;
      b.y = ground(b.x, b.z);
      b.phase = "ashore";
      ctx.sys.sand?.press?.(b.x, b.z, b.yaw, "body", 0.05);
      snd("body_drop", b, { gain: 0.5 });
      if (!b.calm) {
        toll = 4;
        bus.emit("bell", { left: b.bell, first: true });
      }
    }
  }
  function open(b, dt) {
    if (b.held > 0) {
      b.held -= dt;
      if (b.held <= 0) quiet(b);
    }
    if (b.kind === "grabber" && !b.quiet || b.kind === "hermit") {
      const p = ctx.sys.lamp?.beamHits?.(v.set(b.x, b.y + 0.3, b.z), 0.8) ?? 0;
      b.beam = p > 0 ? b.beam + p * dt : Math.max(0, b.beam - dt * 0.5);
      if (b.beam >= TIMES.beam[b.kind]) b.kind === "hermit" ? hermit(b, false) : quiet(b);
    }
    if (b.ask > 0) b.ask -= dt;
    const d = dist(b);
    if (b.rolled && !b.sign && d < 4) {
      b.signT += dt;
      const away = Math.sin(P.yaw) * (b.x - P.x) - Math.cos(P.yaw) * (b.z - P.z) < 0;
      if (away) b.looked += dt;
      if (b.kind === "grabber" && !b.quiet && (b.looked > 0.6 || b.signT > 8)) sign(b);
      else if (b.kind === "hermit" && b.signT > 5) sign(b);
      else if (b.kind === "survivor" && b.signT > 12) {
        sign(b);
        say("survivor.cough", b);
      }
    }
    if (d > 10 && !b.until) {
      b.left += dt;
      if (b.left > TIMES.bell) lose(b, "left");
    } else b.left = 0;
  }
  function pull(b, dt) {
    const hx = P.x - Math.sin(P.yaw) * 0.1, hz = P.z + Math.cos(P.yaw) * 0.1, dx = hx - b.x, dz = hz - b.z, d = Math.hypot(dx, dz) || 1, L = 1.25;
    if (d > L) {
      const go = Math.min(d - L, 3 * dt);
      b.x += dx / d * go;
      b.z += dz / d * go;
      if (d - L > 2.5) {
        b.x += dx / d * (d - L - 2.5);
        b.z += dz / d * (d - L - 2.5);
      }
    }
    b.yaw = Math.atan2(dx, -dz);
    const y = ground(b.x, b.z);
    b.y += (y - b.y) * Math.min(1, dt * 12);
    const g = Math.hypot(b.x - grooveX, b.z - grooveZ);
    if (g > 0.3) {
      ctx.sys.sand?.groove?.(grooveX, grooveZ, b.x, b.z, 0.42, 0.05);
      grooveX = b.x;
      grooveZ = b.z;
    }
    if (S.morgue.locked && house.inHouse(P.x, P.z, 1.2)) house.unlock();
  }
  function lose(b, why) {
    const was = b.phase;
    if (was === "drag") api.letGo();
    b.phase = "lost";
    if (b.who && !run().lost.includes(b.who)) run().lost.push(b.who);
    let hide = ctx.rng.pick(lost.free(HIDES).length ? lost.free(HIDES) : HIDES);
    if (run().flags.photoPlace) {
      hide = run().flags.photoPlace;
      run().flags.photoPlace = null;
    }
    if (why === "storm") hide = null;
    b.hide = null;
    if (hide) lost.place(b, hide);
    view?.lose(b);
    bus.emit("body:lost", { body: b, why, hide });
  }
  bus.on("enemy:gone", ({ e }) => {
    if (e.type === "hermit" && e.o.body) api.unwear(e.o.body, e);
  });
  bus.on("body:lost", ({ body, from, hide }) => {
    if (from === "boathouse" && body?.phase === "logged") {
      body.phase = "lost";
      body.tagged = false;
      lost.place(body, hide);
    }
  });
  bus.on("night:start", ({ n }) => {
    const who = run().flags.lateOut;
    if (!who) return;
    ctx.after(3, () => {
      if (run().night !== n || S.mode !== "night" || S.clock.h > 3 || !run().flags.lateOut) return;
      run().flags.lateOut = null;
      ctx.sys.enemies?.spawn?.("climber", { late: who, model: person(who)?.model ?? "sailor4", skin: "dead" });
      bus.emit("late:in", { who });
    });
  });
  bus.on("ship:wrecked", () => {
    ctx.after(70, () => api.spawn(null, ctx.state.run.night > 1 && ctx.rng.chance(0.35) ? ctx.rng.pick(MIX) : "dead", { extra: true }));
  });
  bus.on("dawn:start", () => {
    let h = 0;
    for (const b of S.bodies) if (b.kind === "hermit" && b.phase === "lost") h++;
    for (const b of S.bodies) if (b.phase === "named") earn(PAY.body, "bodies");
    let six = 0;
    for (const b of S.bodies) if (b.until && b.phase === "logged") six++;
    if (six >= 6) bus.emit("achievement", { id: "six_of_ten" });
    house.dawn(h);
  });
  return api;
}
export {
  TANGLE,
  TIMES,
  create as default
};
