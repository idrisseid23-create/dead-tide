import {
  anchorPos,
  makeSpots,
  note
} from "./part-KDRHLFE6.js";
import {
  PLACES,
  ROOMS,
  TOP,
  outerRadius
} from "./part-QM752ERP.js";

// js/game/money-view.js
var MAX = 6;
function makeView(ctx) {
  const T = ctx.THREE, S = ctx.state, V = (x, y, z) => new T.Vector3(x, y, z), pool = {}, count = {}, boarded = /* @__PURE__ */ new Map();
  let slow = 0, sig = 0, fire = null, time = 0, mats = null;
  const lamps = [];
  let mergeGeometries;
  const rnd = (i) => {
    const s = Math.sin(i * 127.1 + 11.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const clean = (g) => {
    g.deleteAttribute("uv");
    return g.index ? g.toNonIndexed() : g;
  }, rod = (a, b, r, n = 4) => {
    const d = b.clone().sub(a), g = new T.CylinderGeometry(r, r, d.length(), n, 1);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    return clean(g);
  };
  const shapes = {
    barbed() {
      const pts = [], parts = [];
      for (let i = 0; i <= 110; i++) {
        const a = i / 110 * Math.PI * 2 * 7.3, k = i / 110, r = 0.17 + 0.035 * rnd(Math.floor(a / 6.283)) + 0.012 * Math.sin(a * 2.3);
        pts.push(V((k - 0.5) * 1.5 + 0.03 * Math.sin(a * 0.7), 0.175 + Math.sin(a) * r * 0.92, Math.cos(a) * r));
      }
      parts.push(clean(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 330, 42e-4, 4, false)));
      for (let i = 1; i < 110; i += 2) {
        const p = pts[i], d = pts[i + 1].clone().sub(p).normalize(), u = V(rnd(i) - 0.5, rnd(i + 50) - 0.5, rnd(i + 90) - 0.5).cross(d).normalize(), w = d.clone().cross(u);
        for (const q of [u, w]) parts.push(rod(p.clone().addScaledVector(q, -0.016), p.clone().addScaledVector(q, 0.016), 26e-4, 3));
      }
      return mergeGeometries(parts);
    },
    oil() {
      return clean(new T.LatheGeometry([[0, 4e-3], [0.235, 4e-3], [0.25, 0.012], [0.272, 0.075], [0.28, 0.078], [0.277, 0.07], [0.255, 0.012], [0.24, 0], [0, 0]].map((p) => new T.Vector2(p[0], p[1])), 36));
    },
    rattle() {
      const parts = [], at = (k) => V((k - 0.5) * 1.6, 0.3 - 0.1 * Math.sin(k * Math.PI), 0.015 * Math.sin(k * 9));
      for (let i = 0; i < 16; i++) parts.push(rod(at(i / 16), at((i + 1) / 16), 2e-3, 3));
      for (let i = 0; i < 6; i++) {
        const p = at((i + 0.7) / 6.5), h = 0.085 + 0.03 * rnd(i), r = 0.033 + 8e-3 * rnd(i + 9), g = clean(new T.LatheGeometry([[0, 0], [r, 0], [r, h * 0.96], [r * 1.05, h], [r * 0.92, h * 0.97], [r * 0.9, 4e-3], [0, 4e-3]].map((q) => new T.Vector2(q[0], q[1])), 16));
        g.rotateX(0.25 * (rnd(i + 3) - 0.5));
        g.rotateZ(0.5 * (rnd(i + 7) - 0.5) + Math.PI);
        g.translate(p.x, p.y - 0.03, p.z);
        parts.push(g);
        parts.push(rod(p, V(p.x, p.y - 0.035, p.z), 15e-4, 3));
      }
      for (const s of [0, 1]) parts.push(rod(V((s - 0.5) * 1.6, 0, 0), V((s - 0.5) * 1.6, 0.32, 0), 6e-3, 5));
      return mergeGeometries(parts);
    },
    salt() {
      const n = 70, pos = [], row = (k) => {
        const x = (k - 0.5) * 1.5, w = Math.max(3e-3, 4e-3 + 0.02 * rnd(Math.floor(k * 23)) * rnd(Math.floor(k * 9) + 2) + 7e-3 * rnd(Math.floor(k * 70))), z = 0.03 * Math.sin(k * 5.1) + 6e-3 * rnd(Math.floor(k * 70) + 5), h = 4e-3 + 9e-3 * rnd(Math.floor(k * 31) + 3);
        return [V(x, 1e-3, z - w), V(x, h, z - w * 0.25), V(x, h * 0.8, z + w * 0.3), V(x, 1e-3, z + w)];
      };
      for (let i = 0; i < n; i++) {
        const a = row(i / n), b = row((i + 1) / n);
        for (let j = 0; j < 3; j++) for (const p of [a[j], a[j + 1], b[j + 1], a[j], b[j + 1], b[j]]) pos.push(p.x, p.y, p.z);
      }
      for (let i = 0; i < 220; i++) {
        const x = (rnd(i) - 0.5) * 1.55, z = (rnd(i + 200) - 0.5) * (rnd(i + 400) - 0.5) * 0.5, s = 25e-4 + 3e-3 * rnd(i + 300);
        pos.push(x - s, 2e-3, z, x, 2e-3 + s, z + s, x + s, 2e-3, z - s);
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      return g;
    }
  };
  function flames() {
    const g = mergeGeometries([0, 1, 2].map((i) => {
      const p = new T.PlaneGeometry(0.62, 0.8, 1, 1);
      p.translate(0, 0.42, 0);
      p.rotateY(i * Math.PI / 3);
      return p;
    }));
    const m = new T.ShaderMaterial({
      uniforms: { uT: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: "varying vec2 v; varying float s; void main(){ v = uv; mat4 M = modelMatrix * instanceMatrix; vec4 w = M * vec4(position, 1.); s = M[3].x + M[3].z + normal.x * 3.; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `varying vec2 v; varying float s; uniform float uT; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main(){ float y = v.y, t = uT * 1.5 + s; vec2 p = vec2((v.x - .5) * 2., y); p.x += (n(vec2(p.x * 2. + s, y * 3. - t * 2.)) - .5) * y * 1.1; float w = .78 * (1. - y) * (.55 + .6 * n(vec2(s, t * 1.7))), b = smoothstep(w, w * .2, abs(p.x)) * (.35 + .9 * n(vec2(p.x * 5. + s, y * 5. - t * 3.4))) * smoothstep(0., .06, y) * (1. - y); gl_FragColor = vec4(mix(vec3(1.1, .16, .03), vec3(3.2, .95, .28), b) * b * 2.2, 1.); }`
    });
    return { g, m };
  }
  return {
    async init() {
      ({ mergeGeometries } = await import("three/addons/utils/BufferGeometryUtils.js"));
      const std = (o) => new T.MeshStandardMaterial(o);
      mats = { barbed: std({ name: "barbed", color: 5985360, roughness: 0.5, metalness: 0.85 }), oil: std({ name: "pan", color: 3948350, roughness: 0.55, metalness: 0.8, side: T.DoubleSide }), rattle: std({ name: "tins", color: 4803399, roughness: 0.5, metalness: 0.75, side: T.DoubleSide }), salt: std({ name: "salt", color: 9278351, roughness: 0.95, side: T.DoubleSide }) };
      for (const k in shapes) {
        const m = pool[k] = new T.InstancedMesh(shapes[k](), mats[k], MAX);
        m.name = "trap " + k;
        m.count = 0;
        m.castShadow = k !== "salt";
        m.receiveShadow = true;
        m.frustumCulled = false;
        ctx.scene.add(m);
      }
      const pool2 = new T.InstancedMesh(new T.CircleGeometry(0.262, 36).rotateX(-Math.PI / 2).translate(0, 0.042, 0), std({ name: "oil", color: 724236, roughness: 0.06, metalness: 0 }), MAX);
      pool2.name = "trap oil top";
      pool2.count = 0;
      pool2.frustumCulled = false;
      pool2.receiveShadow = true;
      ctx.scene.add(pool2);
      pool.top = pool2;
      const f = flames();
      fire = new T.InstancedMesh(f.g, f.m, MAX);
      fire.name = "trap fire";
      fire.count = 0;
      fire.frustumCulled = false;
      ctx.scene.add(fire);
    },
    update(dt) {
      if (!mats) return;
      time += dt;
      fire.material.uniforms.uT.value = time;
      slow -= dt;
      const a = S.run.placed || [];
      if (slow <= 0) {
        slow = 0.25;
        let s = a.length;
        for (let i = 0; i < a.length; i++) {
          const t = a[i];
          s += (i + 1) * (t.x * 31.7 + t.z * 17.3 + t.y + t.uses * 0.37 + t.kind.length * 5.1 + (t.lit > 0 ? 911 : 0));
        }
        if (s !== sig) {
          sig = s;
          write(a);
        }
      }
      for (let i = 0; i < lamps.length; i++) {
        const L = lamps[i];
        L.h.intensity = L.t.lit > 0 ? 11 + 4 * Math.sin(time * 17 + i * 3) * Math.sin(time * 7.3) + 2 * Math.sin(time * 29) : 0;
      }
    },
    clear() {
      sig = NaN;
    }
  };
  function write(a) {
    const o = new T.Object3D();
    for (const k in pool) count[k] = 0;
    let f = 0;
    for (const L of lamps) L.h.remove?.();
    lamps.length = 0;
    for (const t of a) {
      if (t.kind === "boards") {
        boards(t);
        continue;
      }
      const m = pool[t.kind];
      if (!m || count[t.kind] >= MAX) continue;
      o.position.set(t.x, t.y + 4e-3, t.z);
      o.rotation.set(0, -(t.yaw || 0), 0);
      o.scale.setScalar(1);
      o.updateMatrix();
      m.setMatrixAt(count[t.kind]++, o.matrix);
      if (t.kind === "oil") {
        pool.top.setMatrixAt(count.top++, o.matrix);
        if (t.lit > 0) {
          fire.setMatrixAt(f++, o.matrix);
          const h = ctx.sys.lights?.practical?.({ pos: V(t.x, t.y + 0.45, t.z), color: "#FF8A48", intensity: 11, room: t.room && t.room !== "outside" ? t.room : null, range: 7, halo: 0.6 });
          if (h) lamps.push({ h, t });
        }
      }
    }
    for (const k in pool) {
      pool[k].count = count[k];
      pool[k].instanceMatrix.needsUpdate = true;
    }
    fire.count = f;
    fire.instanceMatrix.needsUpdate = true;
    for (const [k, t] of boarded) if (!a.includes(t)) {
      const [room, side] = k.split("|");
      ctx.sys.tower?.board?.(room, side, false);
      boarded.delete(k);
    }
  }
  function boards(t) {
    const w = ctx.sys.tower;
    if (!w?.board || [...boarded.values()].includes(t)) return;
    let best = "a", d = 1e9;
    for (const s of ["a", "b"]) {
      const p = w.anchor?.(`window_${t.room}_${s}`, V(0, 0, 0));
      if (p) {
        const q = Math.hypot(p.x - t.x, p.z - t.z);
        if (q < d) {
          d = q;
          best = s;
        }
      }
    }
    if (w.board(t.room, best, true)) boarded.set(t.room + "|" + best, t);
  }
}

// js/game/money-traps.js
var Y = Object.fromEntries(ROOMS.map((r) => [r.id, r.y]));
var WIN_Y = 1.7;
var SILL = 100;
var BLOW = 30;
var EVERY = 1.5;
var WIN = { kitchen: [[2.31, -2.56], [-2.52, 2.35]], workshop: [[-2.17, 2.42], [2.38, -2.22]], radio: [[2.07, -2.3], [-2.27, 2.11]], bunk: [[-1.94, 2.16], [2.12, -1.98]], watch: [[1.81, -2.01], [-1.97, 1.84]], service: [[-1.71, 1.9], [1.86, -1.74]] };
var wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
var R2 = { barbed: 1.15, oil: 0.8, rattle: 0.9, salt: 1.2 };
function makeTraps(ctx, money) {
  const S = ctx.state, bus = ctx.bus, P = S.player, v = new ctx.THREE.Vector3(), E = () => ctx.sys.enemies, last = /* @__PURE__ */ new Map(), pins = /* @__PURE__ */ new Map(), shove = [];
  let broken = {}, hp = {}, loose = 50;
  const windows = [];
  for (const room in WIN) WIN[room].forEach(([x, z], i) => windows.push({ key: room + "|" + "ab"[i], room, side: "ab"[i], x, z, y: Y[room] + WIN_Y, a: Math.atan2(x, -z) }));
  const snd = (n, x, y, z, o) => ctx.sys.audio?.play?.(n, { pos: v.set(x, y, z), ...o }), placed = () => S.run.placed || [];
  const api = {
    windows,
    log: [],
    winHp: (key) => hp[key] ?? SILL,
    get broken() {
      return broken;
    },
    near(x, y, z, room) {
      let b = null, d = 2.3;
      for (const w of windows) {
        if (w.room !== room || Math.abs(w.y - y) > 3) continue;
        const q = Math.hypot(w.x - x, w.z - z);
        if (q < d) {
          d = q;
          b = w;
        }
      }
      return b;
    },
    boardsOn: (key) => placed().find((t) => t.kind === "boards" && t.win === key) || null,
    reset() {
      last.clear();
      pins.clear();
      shove.length = 0;
      broken = {};
      hp = {};
      loose = 40 + ctx.rng() * 50;
      api.log.length = 0;
    },
    fixed(dt) {
      const A = S.enemies, T = placed();
      if (!A.length && !T.length) return;
      for (let i = 0; i < A.length; i++) {
        const e = A[i];
        if (e.gone) {
          last.delete(e.id);
          pins.delete(e.id);
          continue;
        }
        let q = last.get(e.id);
        if (!q) last.set(e.id, q = { x: e.x, y: e.y, z: e.z, a: e.a, inT: null, oiled: null, sill: false, tried: "" });
        const pin = pins.get(e.id);
        if (pin) {
          pin.t -= dt;
          if (pin.t <= 0) pins.delete(e.id);
          else {
            e.x = pin.x;
            e.z = pin.z;
            if (e.state !== "fall" && e.state !== "down") e.y = pin.y;
            if (e.state === "hold") {
              e.state = "chase";
              e.t = -0.2;
            }
          }
        }
        if (e.type !== "crowe") {
          let hit = null;
          for (let k = 0; k < T.length; k++) {
            const t = T[k];
            if (t.kind === "boards" || t.kind === "eye") continue;
            if (!touches(t, e)) continue;
            hit = t;
            if (t.kind === "barbed") {
              if (e.state !== "fall" && e.state !== "down") {
                const o = 0.5;
                e.x = q.x + (e.x - q.x) * o;
                e.y = q.y + (e.y - q.y) * o;
                e.z = q.z + (e.z - q.z) * o;
                if (e.a !== void 0 && q.a !== void 0) e.a = q.a + (e.a - q.a) * o;
              }
              if (q.inT !== t) {
                money.wearTrap(t, 1);
                snd("chain", t.x, t.y + 0.2, t.z, { gain: 0.35, rate: 1.5 });
                bus.emit("trap:hit", { trap: t, e });
              }
            } else if (t.kind === "oil") oil(t, e, q, dt);
            else if (t.kind === "rattle") {
              if (q.inT !== t) rattle(t, e);
            } else if (t.kind === "salt" && e.type === "hermit") {
              const d0 = Math.hypot(q.x - t.x, q.z - t.z), d1 = Math.hypot(e.x - t.x, e.z - t.z);
              if (d1 < d0) {
                e.x = q.x;
                e.z = q.z;
                if (e.state === "leap") {
                  e.state = "circle";
                  e.t = 0;
                }
              }
              if (q.inT !== t) bus.emit("trap:hit", { trap: t, e });
            }
            break;
          }
          q.inT = hit;
        }
        if (e.type === "climber") window_(e, q, dt);
        q.x = e.x;
        q.y = e.y;
        q.z = e.z;
        q.a = e.a;
      }
      for (let i = shove.length - 1; i >= 0; i--) {
        const s = shove[i], e = s.e;
        shove.splice(i, 1);
        if (e.gone || ["fall", "climb", "cling", "over"].includes(e.state)) continue;
        const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1, more = s.to - d;
        if (more <= 0) continue;
        let x = e.x + dx / d * more, z = e.z + dz / d * more;
        const r = Math.hypot(x, z), in_ = e.inside || P.room !== "outside" && P.room !== "balcony" && r < 6;
        if (in_ && r > 2.8) {
          x *= 2.8 / r;
          z *= 2.8 / r;
        }
        e.x = x;
        e.z = z;
        const q = last.get(e.id);
        if (q) {
          q.x = x;
          q.z = z;
        }
      }
      if (S.clock.running) {
        loose -= dt;
        if (loose <= 0) {
          loose = 70 + ctx.rng() * 110;
          const t = T.filter((t2) => t2.kind === "rattle");
          if (t.length && !E()?.rush) rattle(ctx.rng.pick(t), null);
        }
      }
    }
  };
  function touches(t, e) {
    const r = R2[t.kind] || 1, out = !e.inside && ["climb", "cling", "sill"].includes(e.state);
    if (out) return t.win && t.kind === "barbed" ? Math.abs(e.y + 1 - t.wy) < 1.6 && Math.abs(wrap(Math.atan2(e.x, -e.z) - t.wa)) < 0.42 : false;
    return Math.abs(t.y - e.y) < (t.stairs ? 1.1 : 1.4) && (t.x - e.x) ** 2 + (t.z - e.z) ** 2 < r * r;
  }
  function oil(t, e, q, dt) {
    if (t.lit > 0) {
      if (e.type === "tangle" || e.state === "down") return;
      e.hp -= 10 * dt;
      q.burn = (q.burn || 0) + 10 * dt;
      if (e.hp <= 0) {
        const T = E()?.TYPES?.[e.type];
        T?.hit?.(e, 1, E(), ctx, "fire");
      }
      return;
    }
    if (q.oiled === t || e.state === "fall" || e.state === "down") return;
    q.oiled = t;
    if (e.type !== "climber" && e.type !== "hermit") return;
    snd("slosh", e.x, e.y + 0.2, e.z, { gain: 0.6 });
    snd("body_drop", e.x, e.y + 0.2, e.z, { gain: 0.8 });
    bus.emit("trap:hit", { trap: t, e });
    e.downFor = 3;
    E()?.go?.(e, "down");
    if (e.type === "hermit") e.t = 5;
  }
  function rattle(t, e) {
    for (let i = 0; i < (e ? 4 : 2); i++) ctx.after(i * 0.16, () => snd("can", t.x, t.y + 0.3, t.z, { gain: e ? 0.9 : 0.5, rate: 1.15 + 0.1 * (i % 3) }));
    note(ctx, `tins rattling, ${where(t)}`);
    api.log.push({ h: S.clock.h, by: e?.type ?? null });
    bus.emit("trap:rattle", { trap: t, e: e || null });
  }
  const where = (t) => t.stairs ? "on the stair" : t.room && Y[t.room] !== void 0 ? `in the ${t.room === "lamp" || t.room === "radio" || t.room === "watch" || t.room === "bunk" || t.room === "service" ? t.room + " room" : t.room}` : "outside";
  function window_(e, q, dt) {
    const c = ctx.sys.lamp?.climb;
    if (e.state === "climb" && c?.breakGlass && e.y > TOP + 1) {
      if (!q.win) {
        const room = ROOMS.find((r) => r.y > TOP && r.id !== "lamp" && r.y + 0.3 > e.y && r.y - e.y < 3.3);
        if (room && q.tried !== room.id) {
          q.tried = room.id;
          let b = null, d = 1.25;
          for (const w2 of windows) if (w2.room === room.id) {
            const k = Math.abs(wrap(w2.a - e.a));
            if (k < d) {
              d = k;
              b = w2;
            }
          }
          if (b && ctx.rng.chance(room.id === "workshop" ? 0.7 : 0.3)) q.win = b;
        }
      }
      const w = q.win;
      if (w) {
        const d = wrap(w.a - e.a);
        e.a += Math.sign(d) * Math.min(Math.abs(d), dt * 0.55);
        if (e.y > w.y - 1.25) {
          if (Math.abs(d) < 0.12) {
            e.state = "sill";
            e.t = 0;
            e.y = w.y - 1.2;
            e.blow = 0.9;
            e.human?.play?.("hands_up", { loop: true, fade: 0.25 });
            note(ctx, `somebody is at the ${w.room === "workshop" ? "workshop" : w.room + " room"} window`);
          } else q.win = null;
        }
      }
    } else if (e.state === "sill") {
      const w = q.win;
      if (!w) return E()?.fall?.(e);
      q.sill = true;
      const r = outerRadius(e.y) + 0.28;
      e.a = w.a;
      e.x = Math.sin(w.a) * r;
      e.z = -Math.cos(w.a) * r;
      e.yaw = w.a + Math.PI;
      e.blow -= dt;
      if (e.blow > 0) return;
      e.blow = EVERY;
      const b = api.boardsOn(w.key);
      if (b) {
        b.hp -= BLOW;
        if (b.hp <= 0) {
          const over = -b.hp;
          money.wearTrap(b, 1);
          hp[w.key] = (hp[w.key] ?? SILL) - over;
        }
        snd("wood_knock", w.x, w.y, w.z, { gain: 1 });
      } else {
        hp[w.key] = (hp[w.key] ?? SILL) - BLOW;
        snd("tick", w.x, w.y, w.z, { gain: 1, rate: 0.7 });
      }
      bus.emit("window:hit", { key: w.key, hp: hp[w.key] ?? SILL, boards: b ? Math.max(0, b.hp) : 0 });
      ctx.sys.tower?.kick?.(w.room, 0.15, 0.1);
      if ((hp[w.key] ?? SILL) > 0 || api.boardsOn(w.key)) return;
      broken[w.key] = true;
      snd("glass_break", w.x, w.y, w.z, { gain: 1.1 });
      if (!S.run.flags.glassSting) {
        S.run.flags.glassSting = true;
        snd("sting_glass", w.x, w.y, w.z, { bus: "scare" });
      }
      note(ctx, "a window has gone in");
      bus.emit("window:broken", { key: w.key, e });
      e.inside = true;
      e.y = Y[w.room];
      e.x = Math.sin(w.a) * 2.3;
      e.z = -Math.cos(w.a) * 2.3;
      e.to = ctx.rng.chance(0.4) ? "you" : "stove";
      q.win = null;
      q.sill = false;
      E()?.go?.(e, "inside");
    } else if (q.sill) {
      q.sill = false;
      q.win = null;
      if (!e.inside && e.y > TOP + 2 && ["chase", "down", "walk"].includes(e.state)) E()?.fall?.(e);
    }
  }
  bus.on("player:hit", ({ weapon, e }) => {
    if (!e || e.gone) return;
    if (weapon === "harpoon" && e.type !== "crowe") pins.set(e.id, { t: 6, x: e.x, y: e.y, z: e.z });
    if (weapon === "bat" && e.type !== "crowe" && e.type !== "tangle" && e.type !== "diver") {
      const q = last.get(e.id) || e;
      shove.push({ e, to: Math.hypot(q.x - P.x, q.z - P.z) + 3 });
    }
  });
  return api;
}

// js/game/money-odd.js
var Y2 = Object.fromEntries(ROOMS.map((r) => [r.id, r.y]));
var SAY = { frontKey: "pell.dawn.key", tuesday: "pell.dawn.tuesday", smallCoat: "pell.dawn.coat", glassEye: "pell.dawn.works", photo: "pell.dawn.damp", ring: "pell.dawn.damp", shotgun: "pell.dawn.works" };
var WHERE = { cottage: "The cottage. The far wall, and something against it.", graves: "The nine stones. There are ten shapes.", shed: "The fuel shed. The door is a little open.", pools: "The pools, from above. One of the crabs is not a crab.", dockHead: "The head of the dock. It was taken from the water.", horn: "The fog horn. Somebody is sitting under it.", mast: "The foot of the mast. The wire is down." };
function makeOdd(ctx, money) {
  const S = ctx.state, P = S.player, bus = ctx.bus, T = ctx.THREE, v = new T.Vector3(), f = new T.Vector3();
  let eye = null, cloud = 0, clouded = false, still = 0, aim = null, hands = 14, held = null, slow = 0, shot = null, grip = null, gripT = 0, pal = null;
  const it = () => S.run.items, snd = (n, p, o) => ctx.sys.audio?.play?.(n, { pos: p, ...o }), say = (id) => ctx.sys.voice?.say?.(id, { pos: pell(new T.Vector3()) });
  const pell = (o) => ctx.sys.places?.anchor?.("patience.seat", o)?.add?.(v.set(0, 1.1, 0)) || o.set(-6, 1.9, 50.5);
  const look = () => f.set(Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch));
  const doorFor = (room) => room === "kitchen" || room === "outside" ? { x: 0, y: TOP, z: 5.7, r: 2.1 } : { x: 0, y: Y2[room] ?? TOP, z: 0, r: 3.4, stair: true };
  const api = {
    get eye() {
      return eye;
    },
    get clouded() {
      return clouded;
    },
    get grip() {
      return gripT;
    },
    init() {
      const add = makeSpots(ctx).add, D = S.door, out = () => P.room === "outside" && it().frontKey > 0 && D.open < 0.1 && D.hp > 0 && P.z > 4.6;
      add({ id: "door.key", pos: (o) => o.set(0.45, TOP + 1.1, 4.75), radius: 2, label: () => D.barred ? "Unlock it with your own key" : "Lock it with your own key", hold: 0.8, when: out, use() {
        D.barred = !D.barred;
        ctx.sys.tower?.bar?.(D.barred);
        snd("switch", v.set(0.45, TOP + 1.1, 4.5).clone(), { gain: 0.8 });
        if (!S.run.flags.keyFits) {
          S.run.flags.keyFits = true;
          note(ctx, "it fits. It has always fitted");
        }
        bus.emit("door:key", { on: D.barred });
      } });
      add({ id: "odd.eye", pos: (o) => {
        const t = eyeTrap();
        return t ? o.set(t.x, t.y + 0.12, t.z) : o.set(0, -99, 0);
      }, radius: 1.9, label: "Pick up the glass eye", hold: 0.4, when: () => !!eyeTrap() && !P.carry, use() {
        const a = S.run.placed, t = eyeTrap();
        a.splice(a.indexOf(t), 1);
        it().glassEye = 1;
        clouded = false;
      } });
    },
    reset() {
      clouded = false;
      cloud = 0;
      still = 0;
      aim = null;
      hands = 12 + ctx.rng() * 10;
      gripT = 0;
      if (grip) grip.visible = false;
    },
    setEye() {
      if (!(it().glassEye > 0)) return false;
      it().glassEye = 0;
      const a = S.run.placed || (S.run.placed = []), d = doorFor(P.room);
      a.push({ kind: "eye", x: P.x + Math.sin(P.yaw) * 0.55, y: P.y, z: P.z - Math.cos(P.yaw) * 0.55, room: P.room, uses: 1, hp: 0, lit: 0, door: d });
      note(ctx, P.room === "outside" || P.room === "kitchen" ? "it looks at the front door" : "it looks at the stair");
      bus.emit("trap:placed", { trap: a[a.length - 1] });
      return true;
    },
    photo() {
      const p = S.run.flags.photoPlace;
      if (!p || !(it().photo > 0)) return null;
      if (!shot || shot.place !== p) shot = { place: p, text: WHERE[p] || "", url: ctx.renderer ? snap(p) : "" };
      return shot;
    },
    fixed(dt) {
      const t = eyeTrap();
      eye = t;
      if (t) {
        const d = t.door, A = S.enemies;
        let on = false;
        for (let i = 0; i < A.length && !on; i++) {
          const e = A[i];
          if (!e.gone && e.state !== "down" && Math.abs(e.y - d.y) < (d.stair ? 2.2 : 1.6) && (e.x - d.x) ** 2 + (e.z - d.z) ** 2 < d.r * d.r) on = true;
        }
        if (on !== clouded) {
          clouded = on;
          bus.emit("eye:cloud", { on });
          if (Math.hypot(P.x - t.x, P.z - t.z) < 4 && Math.abs(P.y - t.y) < 2) note(ctx, on ? "the glass eye has clouded over" : "the glass eye is clear");
        }
        cloud += ((on ? 1 : 0) - cloud) * Math.min(1, dt * 1.6);
      }
      if (S.run.upgrades.binoculars && S.ships.length && ["lamp", "balcony", "outside"].includes(P.room) && !P.boat && !P.carry) {
        slow -= dt;
        if (slow <= 0) {
          slow = 0.1;
          look();
          let best = null, bc = 0.9975;
          for (const s of S.ships) {
            if (s.gone || s.read || s.phase === "refused") continue;
            v.set(s.x - P.x, 4 - P.y - 1.6, s.z - P.z).normalize();
            const c = v.dot(f);
            if (c > bc) {
              bc = c;
              best = s;
            }
          }
          still = best && best === aim && P.speed < 0.4 && S.weather.fog < 0.6 ? still + 0.1 : 0;
          aim = best;
          if (still > 1.3) {
            aim.read = true;
            still = 0;
            note(ctx, `through the glasses: ${aim.name}`);
            (S.run.log ||= []).push(`Read through the glasses: ${aim.name}.`);
            bus.emit("ship:read", { ship: aim });
          }
        }
      }
      if (P.boat) {
        const B = ctx.sys.player?.rowing;
        if (gripT > 0) {
          gripT -= dt;
          if (B) {
            B.wr += held * 2.6 * dt;
            B.w += held * 0.16 * dt;
          }
        }
        if (!S.run.upgrades.lantern && S.clock.running) {
          hands -= dt;
          if (hands <= 0 && B && B.speed > 0.3) {
            hands = 17 + ctx.rng() * 14;
            gripT = 3.4;
            held = ctx.rng.chance(0.5) ? 1 : -1;
            P.cold = Math.min(100, (P.cold || 0) + 6);
            snd("slosh", v.set(B.x + Math.cos(B.yaw) * 0.7 * held, B.y + 0.2, B.z + Math.sin(B.yaw) * 0.7 * held).clone(), { gain: 0.9 });
            snd("wood_knock", v.clone(), { gain: 0.6 });
            note(ctx, "hands on the side of the boat");
            bus.emit("boat:hands", { side: held });
          }
        }
      } else {
        gripT = 0;
        if (hands < 8) hands = 8;
      }
    },
    update(dt) {
      if (!ctx.renderer) return;
      drawEye();
      drawHands(dt);
    }
  };
  const eyeTrap = () => {
    const a = S.run.placed;
    if (a) {
      for (let i = 0; i < a.length; i++) if (a[i].kind === "eye") return a[i];
    }
    return null;
  };
  let em = null, iris = null;
  function drawEye() {
    if (!eye) {
      if (em) em.visible = false;
      return;
    }
    if (!em) {
      em = new T.Group();
      em.name = "glass eye";
      const white = new T.MeshPhysicalMaterial({ name: "eye", color: 14210764, roughness: 0.08, clearcoat: 1 }), b = new T.Mesh(new T.SphereGeometry(0.021, 24, 18), white);
      iris = new T.Mesh(new T.SphereGeometry(0.0214, 20, 8, 0, 6.3, 0, 0.55).rotateX(-Math.PI / 2), new T.MeshPhysicalMaterial({ name: "iris", color: 3228746, roughness: 0.05, clearcoat: 1 }));
      const dish = new T.Mesh(new T.LatheGeometry([[0, 4e-3], [0.03, 4e-3], [0.046, 0.014], [0.049, 0.017], [0.044, 0.012], [0.03, 0], [0, 0]].map((p) => new T.Vector2(...p)), 28), new T.MeshStandardMaterial({ name: "saucer", color: 11119264, roughness: 0.35, side: T.DoubleSide }));
      b.position.y = iris.position.y = 0.025;
      em.add(dish, b, iris);
      ctx.scene.add(em);
      pal = [new T.Color(3228746), new T.Color(12172726)];
    }
    em.visible = true;
    em.position.set(eye.x, eye.y + 4e-3, eye.z);
    em.rotation.y = -Math.atan2(eye.door.x - eye.x, -(eye.door.z - eye.z));
    iris.material.color.lerpColors(pal[0], pal[1], cloud);
    iris.material.roughness = 0.05 + cloud * 0.5;
  }
  function drawHands() {
    if (gripT <= 0) {
      if (grip) grip.visible = false;
      return;
    }
    const B = ctx.sys.player?.rowing;
    if (!B) return;
    if (!grip) {
      const skin = new T.MeshPhysicalMaterial({ name: "drowned hand", color: 8161153, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.3 }), g = new T.Group();
      for (let h = 0; h < 2; h++) for (let i = 0; i < 4; i++) {
        const c2 = new T.CatmullRomCurve3([[0.05, -0.12, 0], [0.035, -0.01, 0], [0, 0.022, 0], [-0.045, 0.012, 0], [-0.062, -0.032, 0]].map((p) => new T.Vector3(p[0], p[1] + (i === 0 || i === 3 ? -6e-3 : 0), p[2]))), m = new T.Mesh(new T.TubeGeometry(c2, 14, 95e-4 - 8e-4 * (i === 3), 8), skin), tip = new T.Mesh(new T.SphereGeometry(96e-4, 8, 6), skin);
        tip.position.copy(c2.getPoint(1));
        m.position.z = tip.position.z = h * 0.42 + i * 0.023 - 0.24;
        g.add(m, tip);
      }
      g.name = "hands on the boat";
      grip = g;
      ctx.scene.add(g);
    }
    const k = Math.min(1, (3.4 - gripT) * 2.2, gripT * 2);
    grip.visible = true;
    grip.rotation.set(B.pitch, -B.yaw + (held > 0 ? 0 : Math.PI), B.roll * held, "YXZ");
    const c = Math.cos(B.yaw), s = Math.sin(B.yaw), x = 0.66 * held, z = -0.55;
    grip.position.set(B.x + c * x - s * z, B.y + 0.34 - (1 - k) * 0.16, B.z + s * x + c * z);
  }
  function snap(place) {
    const q = PLACES[place];
    if (!q) return "";
    const W = 300, H = 220, rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType }), cam = new T.PerspectiveCamera(46, W / H, 0.1, 400), a = place === "dockHead" ? 1.2 : Math.atan2(q[0], -q[1]) + 2.6, r = 9;
    cam.position.set(q[0] + Math.sin(a) * r, q[2] + 2.3, q[1] - Math.cos(a) * r);
    cam.lookAt(q[0], q[2] + 0.9, q[1]);
    cam.updateMatrixWorld();
    try {
      const R = ctx.renderer, keep = R.getRenderTarget(), auto = R.autoClear;
      R.setRenderTarget(rt);
      R.autoClear = true;
      R.render(ctx.scene, cam);
      const px = new Uint16Array(W * H * 4);
      R.readRenderTargetPixels(rt, 0, 0, W, H, px);
      R.setRenderTarget(keep);
      R.autoClear = auto;
      rt.dispose();
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const g = c.getContext("2d"), im = g.createImageData(W, H), h = T.DataUtils.fromHalfFloat;
      let mean = 0;
      for (let i = 0; i < W * H; i++) mean += h(px[i * 4]) * 0.3 + h(px[i * 4 + 1]) * 0.6 + h(px[i * 4 + 2]) * 0.1;
      mean = mean / (W * H) || 0.01;
      const ex = 0.2 / Math.max(mean, 1e-4);
      let s = 7;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = ((H - 1 - y) * W + x) * 4, o = (y * W + x) * 4;
        let l = (h(px[i]) * 0.3 + h(px[i + 1]) * 0.6 + h(px[i + 2]) * 0.1) * ex;
        l = Math.pow(l / (1 + l), 0.62);
        s = s * 16807 % 2147483647;
        l = Math.min(1, Math.max(0, l + (s / 2147483647 - 0.5) * 0.1));
        im.data[o] = 30 + l * 205;
        im.data[o + 1] = 27 + l * 192;
        im.data[o + 2] = 22 + l * 160;
        im.data[o + 3] = 255;
      }
      g.putImageData(im, 0, 0);
      const d = document.createElement("canvas");
      d.width = W;
      d.height = H;
      const e = d.getContext("2d");
      e.filter = "blur(2.6px)";
      e.drawImage(c, 0, 0);
      e.filter = "blur(5px)";
      e.fillStyle = "#17130fb0";
      e.beginPath();
      e.ellipse(W * 0.56, H * 0.6, 11, 30, 0.1, 0, 7);
      e.fill();
      e.beginPath();
      e.arc(W * 0.565, H * 0.455, 8, 0, 7);
      e.fill();
      return d.toDataURL("image/jpeg", 0.8);
    } catch (e) {
      console.warn("[money] photo", e);
      rt.dispose();
      return "";
    }
  }
  bus.on("shop:buy", ({ id }) => {
    if (SAY[id]) say(SAY[id]);
  });
  bus.on("shop:no", ({ id, why }) => {
    if (id === "smallCoat") say(SAY.smallCoat);
    else if (why === "Coin first.") say("pell.dawn.short");
  });
  return api;
}

// js/game/money-mark.js
var Y3 = ROOMS.find((r) => r.id === "workshop").y;
var AT = { club: [0.27, 0.1], bat: [0.36, 0.15], gloves: [0.05, 0.06], axe: [0.16, 0.12], flare: [0.1, 0.07], harpoon: [0.2, 0.13], shotgun: [0.2, 0.13] };
function makeMarks(ctx) {
  const S = ctx.state, T = ctx.THREE, peg = anchorPos(ctx, "tower", ["axe_peg"], 0.5, Y3 + 1.8, 3.35), here = () => S.run.night >= 3 && !S.run.endless && !S.run.weapons.axe;
  let axe = null, cut = null, slow = 0, key = "", busy = false;
  const api = {
    get axe() {
      return axe;
    },
    get cut() {
      return cut;
    },
    init() {
      makeSpots(ctx).add({ id: "work.axe", pos: (o) => {
        peg(o);
        o.y -= 0.35;
        return o;
      }, radius: 2.1, label: "Take the old axe", hold: 0.5, when: () => here() && !S.player.carry, use() {
        S.run.weapons.axe = { lvl: 1 };
        S.run.weapon = "axe";
        ctx.sys.body?.draw?.("axe");
        ctx.sys.audio?.play?.("wood_knock", { gain: 0.6 });
        ctx.bus.emit("weapon:found", { id: "axe" });
      } });
    },
    update(dt) {
      if (!ctx.renderer || (slow -= dt) > 0) return;
      slow = 0.3;
      hang();
      scratch();
    }
  };
  async function hang() {
    if (axe) {
      axe.visible = here();
      return;
    }
    if (!here() || busy) return;
    busy = true;
    const g = await ctx.assets.model("held");
    let src = null;
    g?.scene.traverse((n) => {
      if (!src && n.name === "axe") src = n;
    });
    if (!src) return;
    axe = new T.Group();
    axe.name = "the old axe";
    const c = src.clone(true);
    c.position.set(0, 0, 0);
    c.rotation.set(0, Math.PI / 2, 0);
    c.traverse((o) => {
      if (o.isMesh) {
        o.material = o.material.clone();
        o.material.color.multiplyScalar(0.62);
        o.castShadow = o.receiveShadow = true;
      }
    });
    axe.add(c);
    const box = new T.Box3().setFromObject(c), p = peg(new T.Vector3()), a = Math.atan2(p.x, -p.z), r = Math.hypot(p.x, p.z) - 0.02, up = ctx.sys.tower?.object?.("paint_tin")?.parent;
    axe.position.set(Math.sin(a) * r, p.y - box.max.y + 0.07, -Math.cos(a) * r);
    axe.rotation.set(0, -a, 0.05);
    if (up) {
      axe.position.y -= TOP;
      up.add(axe);
    } else ctx.scene.add(axe);
  }
  function scratch() {
    const k = S.run.weapon, n = S.run.weapons[k]?.name, root = n && ctx.scene.getObjectByName("held"), g = root?.children.find((o2) => o2.name === k || k === "gloves" && /glove/.test(o2.name));
    if (!g || !g.children.length) {
      if (cut) cut.visible = false;
      return;
    }
    const id = k + n;
    if (key === id) {
      if (cut) cut.visible = true;
      return;
    }
    key = id;
    cut?.removeFromParent();
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 48;
    const x = c.getContext("2d");
    x.font = "34px Hand, cursive";
    x.textAlign = "center";
    x.lineJoin = "round";
    for (const [dx, dy, col, w] of [[1.6, 1.8, "#cfc3a8", 2.2], [0, 0, "#120d0a", 3]]) {
      x.strokeStyle = col;
      x.lineWidth = w;
      x.strokeText(n, 128 + dx, 36 + dy, 246);
    }
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    const [y, len] = AT[k] || [0.15, 0.1], keep = g.visible, ray = new T.Raycaster(), o = new T.Vector3(0, y, 0.4), d = new T.Vector3(0, 0, -1);
    g.visible = true;
    root.updateMatrixWorld(true);
    o.applyMatrix4(g.matrixWorld);
    d.transformDirection(g.matrixWorld);
    ray.set(o, d);
    const hit = ray.intersectObject(g, true)[0];
    g.visible = keep;
    const z = hit ? g.worldToLocal(hit.point.clone()).z : 0.03;
    cut = new T.Mesh(new T.PlaneGeometry(len, len * 0.19), new T.MeshStandardMaterial({ name: "scratched name", map: t, transparent: true, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, side: T.DoubleSide }));
    cut.rotation.set(0, 0, Math.PI / 2);
    cut.position.set(0, y, z + 16e-4);
    g.add(cut);
  }
  return api;
}

// js/game/money.js
var PAY = { wage: 50, ship: 60, fake: 40, body: 35, brass: 80, count: 20, survivor: 75, ring: 100 };
var WEAPONS = {
  // damage, seconds between blows, what it does beyond that (the enemies builder reads these)
  club: { dmg: 20, every: 0.9, down: 8 },
  bat: { dmg: 30, every: 1, push: 3 },
  gloves: { dmg: 18, every: 0.45, breaks: true },
  axe: { dmg: 45, every: 1.5, net: 3 },
  flare: { dmg: 60, every: 1.2, ammo: "flare", light: 6, lasts: 15, fire: true },
  harpoon: { dmg: 120, every: 2.2, ammo: "bolt", pin: 6, helmet: true },
  shotgun: { dmg: 240, every: 1.6, ammo: "shell", range: 7 }
};
var I = (id, group, name, price, text, o = {}) => ({ id, group, name, price, text, ...o });
var SHOP = [
  I("bat", "weapons", "Baseball bat", 150, '30. Pushes them back 3 m. "M. PELL 1959" burned in.'),
  I("gloves", "weapons", "Boxing gloves", 300, "18, twice as fast. Breaks any grab."),
  I("axe", "weapons", "Axe", 350, "45, slow. Three times that on nets."),
  I("flare", "weapons", "Flare gun", 450, "60. Lights 6 m for 15 seconds. Sets oil alight. Three flares.", { gives: ["flare", 3] }),
  I("harpoon", "weapons", "Harpoon gun", 700, "120. Pins one for 6 seconds. Four bolts.", { gives: ["bolt", 4] }),
  I("shotgun", "weapons", "Shotgun", 1e3, "240, close up. Four shells. Smells of church.", { gives: ["shell", 4] }),
  I("ammo.flare", "weapons", "Flare", 30, "One flare.", { ammo: "flare", for: "flare" }),
  I("ammo.bolt", "weapons", "Bolt", 40, "One bolt.", { ammo: "bolt", for: "harpoon" }),
  I("ammo.shell", "weapons", "Shell", 75, "One shell. He has two a day.", { ammo: "shell", for: "shotgun", perDawn: 2 }),
  I("care", "weapons", "Weapon care", 80, "10% harder. Level 3 has a name scratched in.", { care: true }),
  I("barbed", "traps", "Barbed wire roll", 40, "Halves their speed on one window or stair. Five uses.", { item: "barbed", n: 5 }),
  I("oil", "traps", "Oil pan", 35, "Slippery. Burns 6 seconds with a flare.", { item: "oil" }),
  I("boards", "traps", "Window boards", 25, "A window holds 150 longer.", { item: "boards" }),
  I("door", "traps", "Stronger door", 150, "400 to 700, then 1,100.", { levels: [150, 300], up: "door", from: 1 }),
  I("rattle", "traps", "Tin cans on string", 20, "Rattles when crossed.", { item: "rattle" }),
  I("salt", "traps", "Salt line", 60, "No Hermit crosses it for a night.", { item: "salt" }),
  I("bulb", "lamp", "Spare bulb", 25, "For the lamp.", { item: "bulbs" }),
  I("toughBulbs", "lamp", "Tough bulbs", 180, "Burn out half as often.", { up: "toughBulbs" }),
  I("wax", "lamp", "Glass wax", 120, "Dirt builds 40% slower.", { up: "wax" }),
  I("gearing", "lamp", "Brass gearing", 200, "The beam turns half as fast again.", { up: "gearing" }),
  I("wideLens", "lamp", "Wide lens", 260, "The beam is 40% wider.", { up: "wideLens" }),
  I("bigTank", "lamp", "Extra tank", 220, "Holds 75 litres, not 50.", { up: "bigTank" }),
  I("can", "lamp", "Fuel can", 60, "25 litres.", { item: "cans" }),
  I("rope", "lamp", "Fast rope", 240, "Lamp room to kitchen in 6 seconds. Down only.", { up: "rope" }),
  I("mirrors", "lamp", "Shaft mirrors", 150, "All three, mended.", { mirrors: true }),
  I("bigBattery", "tools", "Big flashlight battery", 60, "10 minutes, not 6.", { up: "bigBattery" }),
  I("aid", "tools", "First aid tin", 40, "For you.", { item: "aid" }),
  I("binoculars", "tools", "Brass binoculars", 90, "Read ship names early.", { up: "binoculars" }),
  I("jumper", "tools", "Wool jumper", 80, "Warm without the coat.", { up: "jumper" }),
  I("boots", "tools", "Nailed boots", 110, "No slipping, no slowing on rock.", { up: "boots" }),
  I("oars", "tools", "Better oars", 90, "Row in 41 seconds, not 54.", { up: "oars" }),
  I("lantern", "tools", "Boat lantern", 70, "Hands will not touch the boat.", { up: "lantern" }),
  I("hull", "tools", "Hull patch", 120, "Row on any night.", { up: "hull" }),
  I("pilchards", "cat", "Tin of pilchards", 15, "Wick follows you for a night.", { item: "pilchards" }),
  I("collar", "cat", "Collar with a bell", 30, "You always know where he is.", { item: "collar", once: true }),
  I("blanket", "cat", "Wool blanket", 25, "He sleeps by the lamp.", { item: "blanket", once: true }),
  I("frontKey", "odd", "Your own front door key", 5, "You never lost it.", { item: "frontKey", once: true }),
  I("tuesday", "odd", "Jar of Tuesday", 90, "Fuel, full to the brim. The label says 1962.", { item: "cans", once: true, flag: "tuesday" }),
  I("glassEye", "odd", "Glass eye", 65, "Leave it facing a door.", { item: "glassEye", once: true }),
  I("photo", "odd", "A photo of tonight", 50, "Blurry.", { item: "photo", perDawn: 1 }),
  I("ring", "odd", "Somebody's wedding ring", 40, "Inside: C.B.", { item: "ring", once: true }),
  I("smallCoat", "odd", "A small yellow coat", 0, `"That one's spoken for."`, { never: true })
];
var SWAPS = [
  // starting swaps, never straight power. One opens after each finished run
  { id: "bat", text: "Start with the bat and no cash.", apply(r) {
    r.weapons.bat = { lvl: 1 };
    r.weapon = "bat";
    r.cash = 0;
  } },
  { id: "oil", text: "Start with a can of oil and no club.", apply(r) {
    delete r.weapons.club;
    r.weapon = null;
    r.items.cans = 1;
  } },
  { id: "flare", text: "Start with a flare gun, one flare and no club.", apply(r) {
    delete r.weapons.club;
    r.weapons.flare = { lvl: 1 };
    r.weapon = "flare";
    r.ammo.flare = 1;
  } },
  { id: "wire", text: "Start with a roll of wire and no spare bulbs.", apply(r) {
    r.items.barbed = 5;
    r.flags.noSpares = true;
  } }
];
var SCRATCHED = ["HUGH", "NELL", "STILL HERE", "TUESDAY", "GOOD NIGHT", "FORTY-ONE"];
var SECTIONS = { weapons: "Weapons", traps: "Traps and doors", lamp: "Lamp and tower", tools: "Tools, clothes and boat", cat: "For the cat", odd: "Things he should not have" };
var CARRY = {
  aid: ["First aid tin", "Lint, a pin, something brown in a bottle.", "Use it"],
  pilchards: ["Tin of pilchards", "For Wick.", "Open it for Wick"],
  barbed: ["Barbed wire", "Put it across a stair, or on a window sill.", "Set it down here"],
  oil: ["Oil pan", "Slippery. A flare will light it.", "Set it down here"],
  boards: ["Window boards", "Stand at a window.", "Nail them up"],
  rattle: ["Tin cans on string", "Shin height.", "String them here"],
  salt: ["Salt", "One line. It lasts till morning.", "Pour it here"],
  glassEye: ["Glass eye", "It wants to face a door.", "Set it down here"],
  photo: ["A photo of tonight", "Blurry.", "Look at it"],
  frontKey: ["Your own front door key", "You never lost it.", null],
  ring: ["Somebody's wedding ring", "Inside: C.B.", null],
  button: ["A small yellow button", "It was in his fist.", null],
  wire: ["Plain wire", "For tying one down.", null],
  bulbs: ["Spare bulbs", "In the lamp room box.", null],
  cans: ["Fuel cans", "In the shed.", null],
  collar: ["Collar with a bell", "He is wearing it.", null],
  blanket: ["Wool blanket", "By the lamp.", null]
};
var HIDE = ["cottage", "graves", "shed", "pools", "dockHead", "horn"];
var DOOR = [0, 400, 700, 1100];
var NAMES = { club: "club", bat: "bat", gloves: "gloves", axe: "axe", flare: "flare gun", harpoon: "harpoon gun", shotgun: "shotgun" };
function create(ctx) {
  const S = ctx.state, bus = ctx.bus, byId = new Map(SHOP.map((i) => [i.id, i]));
  let ledger = {}, sold = {}, view = null, tr = null, odd = null, marks = null;
  const run = () => S.run, traps = () => run().placed || (run().placed = []);
  const api = {
    shop: SHOP,
    swaps: SWAPS,
    names: SCRATCHED,
    sections: SECTIONS,
    get ledger() {
      return ledger;
    },
    get traps() {
      return tr;
    },
    get odd() {
      return odd;
    },
    get marks() {
      return marks;
    },
    async init() {
      if (ctx.renderer) {
        view = makeView(ctx);
        await view.init();
      }
      makeSpots(ctx).add({ id: "body.ring", pos: (o) => ctx.sys.bodies?.headOf?.(o) ?? o.set(0, -99, 0), label: "Give him his ring", hold: 1, when: () => run().items.ring > 0 && ctx.sys.bodies?.current?.who === 6, use: () => api.sellRing() });
      odd.init();
      marks.init();
    },
    reset() {
      ledger = {};
      run().placed = traps().filter((t) => t.kind !== "salt" || t.night === nightId());
      tr.reset();
      odd.reset();
      const lvl = run().upgrades.door || 1;
      S.door.max = DOOR[lvl];
      S.door.hp = S.door.max;
      run().flags.wickFed = false;
    },
    earn(n, why = "other") {
      if (why === "wage" && ledger.wage) return;
      run().cash += n;
      ledger[why] = (ledger[why] || 0) + n;
      bus.emit("money", { n, why, cash: run().cash });
    },
    spend(n) {
      if (run().cash < n) return false;
      run().cash -= n;
      bus.emit("money", { n: -n, why: "spent", cash: run().cash });
      return true;
    },
    // ---- the fish crate
    list: () => SHOP.map((i) => {
      const r = run(), why = api.canBuy(i.id), lv = api.level(i), w = r.weapons[r.weapon], owned = !!(i.group === "weapons" && r.weapons[i.id]) || why === "Done already." || why === "You have it." || why === "As good as it gets.";
      let name = i.name, text = i.text;
      if (i.care) {
        name = w ? `Weapon care: ${NAMES[r.weapon]}` : i.name;
        text = w && w.lvl < 3 ? `Level ${w.lvl} to ${w.lvl + 1}. 10% harder.${w.lvl === 2 ? " He will scratch a name in it." : ""}` : i.text;
      }
      if (i.levels) text = lv < 3 ? `Holds ${DOOR[lv + 1].toLocaleString("en")}, not ${DOOR[lv].toLocaleString("en")}.` : "Holds 1,100.";
      return { id: i.id, section: SECTIONS[i.group], group: i.group, name, text, price: i.never ? null : api.price(i.id) || null, owned, ok: !why, why: owned ? "yours" : why, n: i.ammo ? r.ammo[i.ammo] : i.item && !i.once ? r.items[i.item] || 0 : 0 };
    }),
    carry() {
      const it = run().items, out = [];
      for (const id in CARRY) if (it[id] > 0) {
        const [name, text, use] = CARRY[id];
        out.push({ id, name, text, use, n: it[id], unit: id === "barbed" ? "uses" : "" });
      }
      return out;
    },
    photo: () => odd.photo(),
    level: (i) => i.levels ? run().upgrades[i.up] || i.from : 0,
    price(id) {
      const i = byId.get(id);
      if (!i) return NaN;
      let p = i.price;
      if (i.levels) p = i.levels[api.level(i) - i.from] ?? 0;
      if (i.care) p = (run().weapons[run().weapon]?.lvl || 1) < 2 ? 80 : 160;
      return run().flags.halfPrice === run().night ? Math.ceil(p / 2) : p;
    },
    canBuy(id) {
      const i = byId.get(id), r = run();
      if (!i) return "No such thing.";
      if (i.never) return "That one's spoken for.";
      if (i.group === "weapons" && r.weapons[id]) return "You have one.";
      if (i.for && !r.weapons[i.for]) return "Nothing to put it in.";
      if (i.perDawn && (sold[id] || 0) >= i.perDawn) return "No more today.";
      if (i.care) {
        const w = r.weapons[r.weapon];
        if (!w) return "Nothing to mend.";
        if (w.lvl >= 3) return "As good as it gets.";
      }
      if (i.levels ? !(i.levels[api.level(i) - i.from] >= 0) : i.up && r.upgrades[i.up]) return "Done already.";
      if (i.mirrors && r.mirrors.workshop && r.mirrors.bunk && r.mirrors.service) return "Done already.";
      if (i.once && (i.flag ? r.flags[i.flag] : r.items[i.item])) return "You have it.";
      if ((id === "can" || id === "tuesday") && r.night === 3) return "No fuel. Not today.";
      if (r.cash < api.price(id)) return "Coin first.";
      return null;
    },
    buy(id) {
      const no = api.canBuy(id);
      if (no) {
        bus.emit("shop:no", { id, why: no });
        return false;
      }
      const i = byId.get(id), r = run();
      api.spend(api.price(id));
      sold[id] = (sold[id] || 0) + 1;
      if (i.ammo) r.ammo[i.ammo]++;
      else if (i.care) r.weapons[r.weapon].lvl++;
      else if (i.group === "weapons") {
        r.weapons[id] = { lvl: 1 };
        r.weapon = id;
        if (i.gives) r.ammo[i.gives[0]] += i.gives[1];
      } else if (i.levels) r.upgrades[i.up] = api.level(i) + 1;
      else if (i.up) r.upgrades[i.up] = true;
      else if (i.mirrors) r.mirrors.workshop = r.mirrors.bunk = r.mirrors.service = true;
      else if (i.item) {
        r.items[i.item] = (r.items[i.item] || 0) + (i.n || 1);
        if (i.flag) r.flags[i.flag] = true;
      }
      if (id === "photo") r.flags.photoPlace = ctx.rng.pick(HIDE);
      bus.emit("shop:buy", { id });
      return true;
    },
    damageOf(w = run().weapon) {
      const q = WEAPONS[w];
      return q ? q.dmg * (1 + 0.1 * ((run().weapons[w]?.lvl || 1) - 1)) : 5;
    },
    nameWeapon(name) {
      const w = run().weapons[run().weapon];
      if (w?.lvl >= 3 && SCRATCHED.includes(name)) w.name = name;
    },
    // ---- using things
    use(item) {
      const it = run().items, P = S.player;
      if (!(it[item] > 0)) return false;
      if (item === "aid") {
        if (P.hp >= 100) return false;
        it.aid--;
        if (ctx.sys.player?.heal) ctx.sys.player.heal(50);
        else P.hp = Math.min(100, P.hp + 50);
        return true;
      }
      if (item === "pilchards") {
        it.pilchards--;
        run().flags.wickFed = true;
        S.perm.pilchards = S.perm.pilchards + 1;
        bus.emit("cat:fed", { n: S.perm.pilchards });
        return true;
      }
      if (item === "glassEye") return odd.setEye();
      if (["barbed", "oil", "boards", "rattle", "salt"].includes(item)) return api.place(item);
      return false;
    },
    canPlace(kind) {
      const P = S.player;
      if (P.boat || P.caught > 0 || P.inWater > 0.3) return "Not here.";
      if (kind === "boards") {
        const w = tr.near(P.x, P.y + 1.6, P.z, P.room);
        return !w ? "Stand at a window." : tr.boardsOn(w.key) ? "Boarded already." : null;
      }
      return null;
    },
    place(kind) {
      const it = run().items, P = S.player;
      if (!(it[kind] > 0) || api.canPlace(kind)) return false;
      const win = kind === "boards" || kind === "barbed" && !P.stairs ? tr.near(P.x, P.y + 1.6, P.z, P.room) : null, n = kind === "barbed" ? Math.min(5, it.barbed) : 1;
      it[kind] -= n;
      const f = P.stairs || win ? 0 : 0.6;
      const t = { kind, x: win ? win.x * 0.88 : P.x + Math.sin(P.yaw) * f, y: win && kind === "barbed" ? win.y - 0.62 : P.y, z: win ? win.z * 0.88 : P.z - Math.cos(P.yaw) * f, yaw: win ? win.a : P.yaw, room: P.room, stairs: !!P.stairs, uses: kind === "barbed" ? n : kind === "boards" ? 0 : 1, hp: kind === "boards" ? 150 : 0, lit: 0, night: nightId(), win: win?.key, wa: win?.a, wy: win?.y };
      traps().push(t);
      ctx.sys.audio?.play?.({ barbed: "chain", oil: "slosh", boards: "hammer", rattle: "can", salt: "cloth" }[kind], { pos: new ctx.THREE.Vector3(t.x, t.y + 0.3, t.z), gain: 0.7 });
      bus.emit("trap:placed", { trap: t });
      return true;
    },
    trapAt(x, y, z, r = 1.3) {
      const a = traps();
      for (let i = 0; i < a.length; i++) {
        const t = a[i];
        if (Math.abs(t.y - y) < 1.8 && (t.x - x) ** 2 + (t.z - z) ** 2 < r * r) return t;
      }
      return null;
    },
    wearTrap(t, n = 1) {
      t.uses -= n;
      if (t.uses <= 0 && t.hp <= 0) {
        const a = traps(), i = a.indexOf(t);
        if (i >= 0) a.splice(i, 1);
      }
    },
    sellRing() {
      if (!(run().items.ring > 0)) return;
      run().items.ring = 0;
      api.earn(PAY.ring, "ring");
      ctx.sys.bodies?.name?.(6, "ring");
      bus.emit("ring:given");
    },
    applySwap(id) {
      const s = SWAPS.find((q) => q.id === id);
      if (s && S.perm.swaps.includes(id)) s.apply(run());
    },
    fixed(dt) {
      const a = run().placed;
      if (a) for (let i = a.length - 1; i >= 0; i--) {
        const t = a[i];
        if (t.lit > 0) {
          t.lit = Math.max(0, t.lit - dt);
          if (t.lit <= 0) a.splice(i, 1);
        }
      }
      tr.fixed(dt);
      odd.fixed(dt);
    },
    // lit: seconds an oil pan still burns, and then it is an empty pan
    update(dt) {
      view?.update(dt);
      odd.update(dt);
      marks.update(dt);
    },
    snapshot: () => ({ ledger: { ...ledger } }),
    restore(o) {
      ledger = { ...o?.ledger || {} };
    }
  };
  function nightId() {
    const e = run().endless;
    return e ? "e" + e.n : run().night;
  }
  tr = makeTraps(ctx, api);
  odd = makeOdd(ctx, api);
  marks = makeMarks(ctx);
  bus.on("dawn:start", () => {
    sold = {};
    api.earn(PAY.wage, "wage");
  });
  bus.on("night:end", () => {
    run().flags.noSpares = false;
  });
  bus.on("ending", () => {
    const next = SWAPS.find((s) => !S.perm.swaps.includes(s.id));
    if (next) S.perm.swaps.push(next.id);
  });
  return api;
}

export {
  PAY,
  WEAPONS,
  SHOP,
  SWAPS,
  SCRATCHED,
  SECTIONS,
  create
};
