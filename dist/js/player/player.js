import {
  beachAt,
  coast,
  groundHeight
} from "../core/part-XLOGB446.js";
import "../core/part-QM752ERP.js";
import "../core/part-M3WFDSJA.js";

// js/player/player.js
import * as THREE5 from "three";

// js/player/player_caught.js
import * as THREE2 from "three";

// js/player/player_under.js
import * as THREE from "three";
var TURNS = 2.6;
var SEG = 120;
var SIDES = 6;
var NEAR = 5;
function createUnder({ ctx, P, info }) {
  if (!ctx.renderer) return { update() {
  }, rope: null, glim: null };
  const rope = makeRope(), glim = new THREE.Group(), discs = [], tex = disc(), v = new THREE.Vector3(), eye = new THREE.Vector3();
  let hung = null, t = 0;
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false }));
    m.renderOrder = 50;
    m.frustumCulled = false;
    discs.push(m);
    glim.add(m);
  }
  glim.name = "lamp through water";
  glim.visible = false;
  ctx.scene.add(glim);
  return {
    rope,
    glim,
    update(dt) {
      t += dt;
      const hand = P.rescued ? ctx.sys.body?.human?.bones?.handL : null;
      if (hand !== hung) {
        rope.removeFromParent();
        hung = hand;
        if (hand) {
          const fore = hand.parent;
          rope.position.copy(hand.position).multiplyScalar(0.93);
          rope.quaternion.setFromUnitVectors(v.set(0, 1, 0), eye.copy(hand.position).normalize());
          fore.add(rope);
        }
      }
      const k = info.on ? Math.min(1, Math.max(0, (info.under - 0.5) * 2)) * Math.min(1, 0.15 + (ctx.state.lamp.level || 0)) * (ctx.state.lamp.on === false ? 0 : 1) : 0;
      glim.visible = k > 0.01;
      if (!glim.visible) return;
      const c = ctx.camera;
      c.getWorldPosition(eye);
      v.set(0, ctx.map.LAMP_Y, 0).sub(eye).normalize();
      glim.position.copy(eye).addScaledVector(v, NEAR);
      glim.quaternion.copy(c.quaternion);
      const far = 1 - 0.55 * Math.min(1, Math.max(0, (info.t - 19) / 11));
      for (let i = 0; i < 3; i++) {
        const m = discs[i], a = t * (1.1 + i * 0.43) + i * 2.1;
        m.position.set(Math.sin(a) * 0.16 + Math.sin(a * 2.3) * 0.06, Math.cos(a * 0.8) * 0.09, 0);
        m.scale.set((0.55 + 0.5 * i) * (1 + 0.22 * Math.sin(a * 1.7)) * far, (0.4 + 0.42 * i) * (1 + 0.26 * Math.cos(a * 1.3)) * far, 1);
        m.material.color.setRGB(0.95, 1.1, 0.78).multiplyScalar(k * [1.1, 0.42, 0.16][i] * (0.85 + 0.15 * Math.sin(t * 5 + i)));
      }
    }
  };
}
function disc() {
  const n = 64, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2), a = Math.max(0, 1 - r), i = (y * n + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = 255 * a * a * (3 - 2 * a);
    d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
function makeRope() {
  const pos = [], col = [], idx = [], c = new THREE.Vector3(), c2 = new THREE.Vector3(), d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), at = (u, o) => {
    const th = u * TURNS * Math.PI * 2, R2 = 0.047 + 3e-3 * Math.sin(th * 1.7);
    if (u <= 1) return o.set(Math.cos(th) * R2, -0.016 + u * 0.034 + 3e-3 * Math.sin(th * 2.3), Math.sin(th) * R2 * 0.88);
    const e = TURNS * Math.PI * 2, w = u - 1;
    return o.set(Math.cos(e) * R2 + w * 0.05 * Math.cos(e), 0.018 + w * 0.3, Math.sin(e) * R2 * 0.88 + w * 0.09 * Math.sin(e) + Math.sin(w * 9) * 6e-3);
  };
  for (let i = 0; i <= SEG; i++) {
    const u = i / SEG * 1.35;
    at(u, c);
    at(u + 4e-3, c2);
    d.copy(c2).sub(c).normalize();
    a.crossVectors(d, up).normalize();
    b.crossVectors(a, d);
    for (let s = 0; s < SIDES * 2; s++) {
      const q = s / (SIDES * 2) * Math.PI * 2, lay = Math.cos(q * 3 + u * 190), r = 62e-4 * (1 + 0.2 * lay);
      pos.push(c.x + (a.x * Math.cos(q) + b.x * Math.sin(q)) * r, c.y + (a.y * Math.cos(q) + b.y * Math.sin(q)) * r, c.z + (a.z * Math.cos(q) + b.z * Math.sin(q)) * r);
      const k = 0.55 + 0.45 * lay;
      col.push(0.17 * k + 0.03, 0.135 * k + 0.03, 0.085 * k + 0.025);
    }
  }
  const n = SIDES * 2;
  for (let i = 0; i < SEG; i++) for (let s = 0; s < n; s++) {
    const p = i * n + s, q = i * n + (s + 1) % n;
    idx.push(p, q, p + n, q, q + n, p + n);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0, side: THREE.DoubleSide }));
  m.name = "wet rope";
  m.frustumCulled = false;
  m.castShadow = true;
  return m;
}

// js/player/player_caught.js
var UP = new THREE2.Vector3(0, 1, 0);
var T = 30;
var UNDER = 18;
var clamp = (v, a, b) => v < a ? a : v > b ? b : v;
var sm = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
function createCaught({ ctx, api, P, pos, view, nerves, wake }) {
  const info = { t: 0, struggle: 0, under: 0, why: "", grip: 0, used: false, dir: new THREE2.Vector3(), on: false }, hold = { pos: new THREE2.Vector3(), quat: new THREE2.Quaternion(), k: 0 }, lamp = new THREE2.Vector3(0, ctx.map.LAMP_Y, 0), m = new THREE2.Matrix4(), q = new THREE2.Quaternion(), q2 = new THREE2.Quaternion(), up = new THREE2.Vector3(), e = new THREE2.Euler(), bus = ctx.bus, rope = { x: 0, z: 0, n: 0 }, path = new Float32Array(64 * 2);
  let n = 0, k = 0, wet = 1, speed = 1, lx = 0, ly = 0, free = 0, last = 0, head = 0, cut = 0, chance = 0.3, prints = 0;
  const msg = { k: 0 }, under = createUnder({ ctx, P, info });
  function plan() {
    let x = pos.x, z = pos.z;
    n = 0;
    wet = 0;
    let a = Math.atan2(z, x), best = 1e9;
    for (let i = 0; i < 32; i++) {
      const b = i * Math.PI / 16;
      let c = 0;
      for (let r = 2; r < 60; r += 2) {
        const X = x + Math.cos(b) * r, Z = z + Math.sin(b) * r;
        c = r + Math.max(0, groundHeight(X, Z) - groundHeight(x, z)) * 6 - beachAt(X, Z) * 6;
        if (coast(X, Z) < -3) break;
      }
      if (c < best) {
        best = c;
        a = b;
      }
    }
    while (n < 63) {
      path[n * 2] = x;
      path[n * 2 + 1] = z;
      n++;
      if (!wet && coast(x, z) < -1.5) wet = n;
      if (n > 8 && groundHeight(x, z) < -3 || coast(x, z) < -40) break;
      x += Math.cos(a) * 1.2;
      z += Math.sin(a) * 1.2;
      if (x * x + z * z < 24) {
        x = Math.cos(Math.atan2(z, x)) * 5.2;
        z = Math.sin(Math.atan2(z, x)) * 5.2;
      }
    }
    if (!wet) wet = n;
    speed = wet * 1.2 / (UNDER - 3);
    k = 0;
    head = a;
  }
  const C = {
    info,
    start(why = "held") {
      if (P.caught > 0 || ctx.state.mode === "title") return true;
      info.on = true;
      info.why = why;
      info.t = 0;
      info.struggle = 0;
      info.under = 0;
      info.grip = 0;
      P.caught = 1e-3;
      P.crouch = false;
      P.boat = false;
      view.hold = hold;
      hold.k = 0;
      lx = ly = 0;
      free = 0;
      cut = 0;
      P.flash = false;
      chance = ctx.rng();
      if (P.carry) {
        const was = P.carry;
        P.carry = null;
        bus.emit("player:fumble", { n: 0, was });
      }
      if (P.room !== "outside" && P.room !== "boathouse" || Math.hypot(pos.x, pos.z) < 4.4) {
        cut = 1;
        ctx.sys.render?.fade?.(1, 1.1);
      } else plan();
      nerves.shake = 1;
      ctx.sys.audio?.play?.("drag_start", {});
      bus.emit("player:caught", { why });
      return true;
    },
    look(x, y) {
      lx = clamp(lx + x * 0.5, -0.9, 0.9);
      ly = clamp(ly + y * 0.5, -0.5, 0.5);
    },
    fixed(dt) {
      const I = ctx.state.input, t = info.t += dt;
      P.caught = Math.min(1, t / T);
      if (cut === 1 && t > 1.3) {
        cut = 2;
        pos.set(0, groundHeight(0, 7.4), 7.4);
        plan();
        ctx.sys.render?.fade?.(0, 1.4);
      }
      if (cut === 1) return;
      const tug = 0.55 + 0.9 * Math.pow(Math.max(0, Math.sin(t * 2.3)), 2), rock = coast(pos.x, pos.z) > -1.5 && beachAt(pos.x, pos.z) < 0.4 ? 1 : 0;
      if (I.usePressed || I.firePressed) {
        info.struggle = Math.min(1, info.struggle + 0.075);
        nerves.shake = Math.min(1, nerves.shake + 0.15);
        msg.k = info.struggle;
        bus.emit("player:struggle", msg);
        if (rock && I.usePressed) info.grip = 1;
      }
      info.struggle = Math.max(0, info.struggle - dt * 0.22);
      info.grip = Math.max(0, info.grip - dt * 0.9);
      const v = (k < wet ? speed : Math.max(0.9, (n - wet) * 1.2 / (T - UNDER))) * tug * (1 - 0.85 * info.grip) * (1 - 0.3 * info.struggle);
      k = Math.max(0, Math.min(n - 1.001, k + v * dt / 1.2));
      const i = Math.floor(k), f = k - i, x = path[i * 2] + (path[i * 2 + 2] - path[i * 2]) * f, z = path[i * 2 + 1] + (path[i * 2 + 3] - path[i * 2 + 1]) * f;
      const g = ctx.sys.physics?.terrain?.(x, z) ?? groundHeight(x, z), w = ctx.sys.physics?.waterAt?.(x, z, 0) ?? 0, sink = sm(UNDER - 2, UNDER + 5, t) * 1.2 + sm(UNDER, T, t) * 1.8;
      pos.set(x, Math.max(g, w - 0.35 - sink), z);
      info.dir.set(Math.cos(head), 0, Math.sin(head));
      info.under = clamp((w - pos.y - 0.22) / 0.5, 0, 1);
      if (info.under > 0.6 && !prints) {
        prints = 1;
        bus.emit("player:under", {});
        ctx.sys.audio?.play?.("water_under", {});
      }
      if (Math.hypot(x - last, 0) > 0.3) {
        ctx.sys.sand?.groove?.(rope.x, rope.z, x, z, 0.46, 0.06);
        last = x;
      }
      rope.x = x;
      rope.z = z;
      if (info.under > 0.2 && ctx.time.now * 60 % 20 < 1) ctx.sys.particles?.burst?.("bubbles", pos, { n: 4 });
      if (info.struggle >= 0.97 && t > 3 && info.under < 0.5) {
        free += dt;
        if (free > 0.5 + (info.used ? 1.4 : 0.7) * chance) {
          end(false);
          pos.y = Math.max(pos.y, g);
          P.hp = Math.max(P.hp, 40);
          P.cold = Math.min(100, P.cold + 15);
          nerves.shake = 0.6;
          bus.emit("player:free", {});
          return;
        }
      } else free = Math.max(0, free - dt * 0.5);
      if (t > T - 2.2 && cut !== 3) {
        cut = 3;
        ctx.sys.render?.fade?.(1, 2);
      }
      if (t >= T) finish();
    },
    under,
    frame(dt) {
      under.update(dt);
      if (P.caught <= 0) {
        hold.k = Math.max(0, hold.k - dt * 1.3);
        if (hold.k <= 0) view.hold = null;
        return;
      }
      hold.k = Math.min(1, hold.k + dt * 1.6);
      const t = info.t, u = info.under;
      hold.pos.set(pos.x, pos.y + 0.42 + Math.sin(t * 2.3) * 0.035 - 0.1 * u, pos.z);
      up.set(0, hold.pos.y + (lamp.y - hold.pos.y) * (0.58 + 0.42 * u), 0);
      m.lookAt(hold.pos, up, UP);
      q.setFromRotationMatrix(m);
      e.set(ly + Math.sin(t * 5.1) * 0.03 * (1 - u) + Math.sin(t * 1.3) * 0.05 * u, -lx + Math.sin(t * 3.7) * 0.04, Math.sin(t * 2.3) * 0.09 * (1 - u) + Math.sin(t * 0.8) * 0.14 * u, "YXZ");
      hold.quat.copy(q).multiply(q2.setFromEuler(e));
    },
    reset() {
      info.on = false;
      info.used = false;
      info.t = 0;
      info.under = 0;
      P.caught = 0;
      P.rescued = false;
      view.hold = null;
      hold.k = 0;
      prints = 0;
    }
  };
  function end() {
    P.caught = 0;
    info.on = false;
    info.under = 0;
    prints = 0;
    view.effort = 1;
  }
  function finish() {
    end();
    if (info.used || P.rescued) {
      P.hp = 0;
      bus.emit("player:dead", { why: info.why });
      return;
    }
    info.used = true;
    P.rescued = true;
    P.hp = 45;
    P.wet = 1;
    P.cold = Math.max(P.cold, 62);
    P.stamina = 0.2;
    view.hold = null;
    hold.k = 0;
    const B = ctx.map.PLACES.beach;
    let x = B[0] - 1;
    for (let i = 0; i < 40 && groundHeight(x, B[1] + 2) < 0.95; i++) x -= 0.25;
    wake(x, ctx.sys.physics?.terrain?.(x, B[1] + 2) ?? groundHeight(x, B[1] + 2), B[1] + 2, -1.35);
    P.frozen = true;
    ctx.sys.sand?.press?.(x, B[1] + 2, 1.2, "body", 0.05);
    ctx.sys.render?.fade?.(0, 5);
    bus.emit("player:rescued", {});
    ctx.after(3.5, () => {
      P.frozen = false;
    });
  }
  return C;
}

// js/player/player_boat.js
import * as THREE3 from "three";
var clamp2 = (v, a, b) => v < a ? a : v > b ? b : v;
var PERIOD = 2.1;
var PTS = [[0, -1.7], [0, 1.6], [0.55, 0], [-0.55, 0], [0.4, -0.9], [-0.4, -0.9], [0.45, 0.9], [-0.45, 0.9]];
function createBoat({ ctx, api, P, pos, view }) {
  const B = { on: false, x: ctx.map.PLACES.boat[0], y: 0, z: ctx.map.PLACES.boat[1], yaw: Math.PI, pitch: 0, roll: 0, vx: 0, vz: 0, w: 0, vy: 0, wp: 0, wr: 0, speed: 0, stroke: 0, sideL: 0, sideR: 0, sx: 0, sy: 0, sz: 0, drums: 0 }, I = ctx.state.input, S = ctx.state, bus = ctx.bus, msg = { side: 0, k: 0 }, o = new THREE3.Vector3(), landings = [{ id: "dock", r: 5, out: null }, { id: "wreck", r: 9, out: null }];
  let home = null, pullL = 0, pullR = 0, began = false, obj = null, bumpT = 0;
  const water = (x, z) => ctx.sys.ocean?.height?.(x, z) ?? S.tide.level;
  function landing() {
    const D = ctx.map.PLACES.boat, W = ctx.map.PLACES.wreck;
    if (Math.hypot(B.x - D[0], B.z - D[1]) < 5.5) return "dock";
    if (ctx.sys.wreck?.landing ? ctx.sys.wreck.landing(B.x, B.z) : Math.hypot(B.x - W[0], B.z - W[1]) < 15) return "wreck";
    return coast(B.x, B.z) > -3.4 ? "shore" : null;
  }
  const A = {
    B,
    landing,
    init() {
      const it = ctx.sys.interact;
      if (!it) return;
      it.add({ id: "boat.take", pos: (v) => v.set(B.x, B.y + 0.5, B.z), radius: 5.2, label: "Take the oars", hold: 0.6, when: () => !P.boat && !P.carry && !P.frozen && (S.run.night === 4 || !!S.run.upgrades.hull || S.run.flags.boat === true), use: () => A.take() });
      it.add({ id: "boat.leave", pos: (v) => v.set(pos.x, pos.y + 0.6, pos.z), radius: 9, needLook: false, label: () => landing() === "wreck" ? "Climb aboard" : "Climb out", hold: 0.5, when: () => P.boat && B.speed < 1.1 && !!landing(), use: () => A.step() });
    },
    take(x, z, yaw) {
      if (x !== void 0) {
        B.x = x;
        B.z = z;
        B.yaw = yaw ?? B.yaw;
      }
      B.on = P.boat = true;
      P.crouch = false;
      B.vx = B.vz = B.w = 0;
      B.y = water(B.x, B.z);
      P.yaw = B.yaw;
      began = false;
      seat();
      pos.set(B.sx, B.sy, B.sz);
      view.cut();
      obj = ctx.sys.places?.object?.("rowboat") || ctx.sys.places?.object?.("boat") || null;
      bus.emit("boat:take", {});
    },
    step() {
      const at = landing();
      let x, y, z;
      if (at === "dock") {
        x = -6 + 1.4 * Math.sign(-6 - B.x || 1) * 0;
        z = 46.6;
        y = ctx.sys.physics?.groundAt?.(x, z, 2.4);
        if (!(y > 0)) y = 1.9;
      } else if (at === "wreck") {
        if (ctx.sys.wreck?.anchor?.("board", o)) {
          x = o.x;
          y = o.y;
          z = o.z;
        } else return bus.emit("boat:leave", { at });
      } else {
        const a = Math.atan2(-B.z, -B.x);
        for (let r = 1; r < 9; r += 0.5) {
          x = B.x + Math.cos(a) * r;
          z = B.z + Math.sin(a) * r;
          if (coast(x, z) > 1) break;
        }
        y = groundHeight(x, z);
      }
      A.leave(x, y, z);
      bus.emit("boat:leave", { at });
    },
    leave(x, y, z, yaw) {
      B.on = P.boat = false;
      if (x !== void 0) api.teleport(x, y, z, yaw);
    },
    reset() {
      B.on = false;
      const o2 = ctx.sys.places?.object?.("rowboat");
      B.x = -9.45;
      B.z = 44;
      if (o2 && !home) home = { x: o2.position.x, z: o2.position.z };
      if (home) {
        B.x = home.x;
        B.z = home.z;
      }
      B.yaw = Math.PI;
      B.y = water(B.x, B.z);
      B.vx = B.vz = B.w = 0;
      B.drums = 0;
    },
    fixed(dt) {
      const better = S.run.upgrades.oars ? 1.74 : 1, go = I.mz > 0.2, back = I.mz < -0.2, wantL = go ? I.mx < -0.3 ? 0.2 : 1 : I.mx > 0.3 ? 1 : back ? -0.6 : I.mx < -0.3 ? -0.35 : 0, wantR = go ? I.mx > 0.3 ? 0.2 : 1 : I.mx < -0.3 ? 1 : back ? -0.6 : I.mx > 0.3 ? -0.35 : 0, rowing = wantL || wantR;
      if (rowing || B.stroke > 0.02) {
        const was = B.stroke;
        B.stroke += dt / PERIOD;
        if (was === 0 || !began) {
          pullL = wantL;
          pullR = wantR;
          began = true;
        }
        if (B.stroke >= 1) {
          B.stroke = rowing ? B.stroke - 1 : 0;
          pullL = wantL;
          pullR = wantR;
        }
        if (was < 0.12 && B.stroke >= 0.12) {
          msg.side = pullL && pullR ? 0 : pullL ? -1 : 1;
          msg.k = 1;
          bus.emit("boat:stroke", msg);
          ctx.sys.audio?.play?.("oar", { gain: 0.7 });
          const s2 = Math.sin(B.yaw), c2 = Math.cos(B.yaw);
          if (pullL) ctx.sys.ocean?.splash?.(B.x - c2 * 1.5, B.z - s2 * 1.5, 0.25);
          if (pullR) ctx.sys.ocean?.splash?.(B.x + c2 * 1.5, B.z + s2 * 1.5, 0.25);
        }
      } else began = false;
      const s = Math.sin(B.yaw), c = -Math.cos(B.yaw), drive = B.stroke > 0.12 && B.stroke < 0.55 ? Math.sin((B.stroke - 0.12) / 0.43 * Math.PI) : 0, mass = 265 + B.drums * 170, F = 300 * better * drive * (P.stamina < 0.1 ? 0.85 : 1), fl = F * pullL, fr = F * pullR, fwd = B.vx * s + B.vz * c, side = B.vx * -c + B.vz * s;
      B.sideL = pullL * drive;
      B.sideR = pullR * drive;
      let ax = (fl + fr) * s / mass, az = (fl + fr) * c / mass;
      const dF = (fwd * 9 + fwd * Math.abs(fwd) * 27) / mass, dS = (side * 130 + side * Math.abs(side) * 240) / mass;
      ax -= dF * s + dS * -c;
      az -= dF * c + dS * s;
      const W = S.weather, wx = Math.sin(W.windDir) * W.wind, wz = -Math.cos(W.windDir) * W.wind;
      ax += (wx * 0.55 + Math.sin(ctx.time.now * 0.07) * 1.5) / mass * 2;
      az += (wz * 0.55 + Math.cos(ctx.time.now * 0.053) * 1.5) / mass * 2;
      B.vx += ax * dt;
      B.vz += az * dt;
      B.w += ((fl - fr) * 0.78 / 210 - B.w * (1.15 + Math.abs(B.w) * 1.2)) * dt;
      B.yaw += B.w * dt;
      let nx = B.x + B.vx * dt, nz = B.z + B.vz * dt;
      if (coast(nx, nz) > -1.6 || ctx.sys.wreck?.blocks?.(nx, nz)) {
        B.vx *= -0.25;
        B.vz *= -0.25;
        if (bumpT <= 0) {
          bumpT = 1;
          view.land(3);
          bus.emit("boat:bump", {});
          ctx.sys.audio?.play?.("wood_knock", {});
        }
      } else {
        B.x = nx;
        B.z = nz;
      }
      bumpT -= dt;
      if (Math.hypot(B.x, B.z) > 175) {
        B.vx -= B.x * 2e-3 * dt * 60 * 0.01;
        B.vz -= B.z * 2e-3 * dt * 60 * 0.01;
        B.x *= 0.9995;
        B.z *= 0.9995;
      }
      let y = 0, px = 0, pr = 0;
      const cs = Math.cos(B.yaw), sn = Math.sin(B.yaw);
      for (let i = 0; i < 8; i++) {
        const a = PTS[i][0], b = PTS[i][1], h = water(B.x + a * cs - b * sn, B.z + a * sn + b * cs);
        y += h / 8;
        px -= h * b;
        pr += h * a;
      }
      const tp = clamp2(px / 14, -0.35, 0.35) * 0.9 + drive * 0.012, tr = -clamp2(pr / 1.7, -0.4, 0.4) * 0.8 - I.mx * 0.03;
      B.vy += ((y - B.y) * 26 - B.vy * 5) * dt;
      B.y += B.vy * dt;
      B.wp += ((tp - B.pitch) * 20 - B.wp * 3.4) * dt;
      B.pitch += B.wp * dt;
      B.wr += ((tr - B.roll) * 24 - B.wr * 2.6) * dt;
      B.roll += B.wr * dt;
      B.speed = Math.hypot(B.vx, B.vz);
      P.yaw += B.w * dt;
      P.moving = rowing ? 1 : 0;
      seat();
    },
    frame() {
      const b = ctx.sys.places?.object?.("rowboat");
      if (b && (P.boat || b.visible)) {
        b.position.set(B.x, B.y, B.z);
        b.rotation.set(B.pitch, -B.yaw, B.roll, "YXZ");
      }
    }
  };
  function seat() {
    B.sx = B.x - Math.sin(B.yaw) * 0.25;
    B.sz = B.z + Math.cos(B.yaw) * 0.25;
    B.sy = B.y - 0.46 + Math.sin(B.pitch) * 0.2;
  }
  A.reset();
  return A;
}

// js/player/player_view.js
import * as THREE4 from "three";
var clamp3 = (v, a, b) => v < a ? a : v > b ? b : v;
var TAU = Math.PI * 2;
function createView(ctx, { pos, prev, vel, gait, out, nerves }) {
  const S = ctx.state, P = S.player, cam = ctx.camera, e = new THREE4.Euler(0, 0, 0, "YXZ"), q = new THREE4.Quaternion(), eye = new THREE4.Vector3(pos.x, pos.y + 1.62, pos.z), at = new THREE4.Vector3(), right = new THREE4.Vector3(), ahead = new THREE4.Vector3();
  let feetY = pos.y, feetV = 0, h = 1.62, dip = 0, dipV = 0, roll = 0, leanF = 0, breath = 0, bob = 0, amt = 0, t = 0, yaw0 = 0, turn = 0, jp = 0, jpV = 0, jr = 0, jrV = 0, bend = 0, lids = 0, blinkT = 3, blinkK = 0, cutNow = true, lowK = 0;
  const V = {
    eye,
    lids: 0,
    offset: new THREE4.Vector3(),
    roll: 0,
    effort: 0,
    breath: 0,
    get eyeHeight() {
      return h;
    },
    hold: null,
    tiltP: 0,
    tiltR: 0,
    // tilt: the boat under him. hold: {pos, quat, k} another piece of code may take the camera (being dragged, rowing)
    cut() {
      cutNow = true;
      dip = dipV = jp = jpV = jr = jrV = 0;
    },
    land(v) {
      dipV -= Math.min(2.6, v * 0.33);
      nerves.shake = Math.min(1, nerves.shake + clamp3((v - 4) * 0.07, 0, 0.5));
    },
    step(side, running) {
      dipV -= running ? 0.16 : 0.05;
      jrV += side * (running ? 0.09 : 0.02);
    },
    jolt(dx, dz, n) {
      const s = Math.sin(P.yaw), c = Math.cos(P.yaw), f = dx * s - dz * c, r = dx * c + dz * s, k = 0.35 + n * 0.05;
      jpV += f * k;
      jrV -= r * k;
    },
    blink() {
      blinkK = 1;
    },
    update(dt) {
      t += dt;
      const a = ctx.flags.manual || ctx.alpha === void 0 ? 1 : ctx.alpha, sway = ctx.settings.sway ?? 1, k = (r) => 1 - Math.exp(-r * dt);
      at.copy(prev).lerp(pos, a);
      if (cutNow || Math.abs(at.y - feetY) > 1.2) {
        feetY = at.y;
        feetV = 0;
      } else if (out.grounded) {
        const w = P.stairs ? 11 : 15, acc = (at.y - feetY) * w * w - 2 * w * feetV;
        const n = Math.max(1, Math.ceil(dt / 0.012)), s = dt / n;
        for (let i = 0; i < n; i++) {
          const ac = i ? (at.y - feetY) * w * w - 2 * w * feetV : acc;
          feetV += ac * s;
          feetY += feetV * s;
        }
      } else {
        feetY = at.y;
        feetV = 0;
      }
      const tall = (P.crouch ? 1.02 : 1.62) - P.sink * 0.9 - (P.carry === "body" ? 0.22 : P.carry === "can" ? 0.05 : 0) - (P.tired > 0.3 ? (P.tired - 0.3) * 0.09 : 0);
      h += (tall - h) * (cutNow ? 1 : k(P.crouch ? 9 : 7));
      const sp = gait.speed, want = out.grounded ? clamp3(sp / 3, 0, 1.7) : 0;
      amt += (want - amt) * k(7);
      const ph = gait.phase * TAU;
      const effort = V.effort += ((1 - P.stamina) * 0.9 + (P.hp < 45 ? (45 - P.hp) / 50 : 0) + P.fear * 5e-3 - V.effort) * k(1.2);
      breath += dt * (0.22 + 0.34 * clamp3(effort, 0, 1)) * TAU;
      V.breath = Math.sin(breath);
      const run = gait.running ? 1.35 : 1, by = (-Math.cos(ph * 2) * 0.5 - 0.1) * 0.03 * amt * run * sway, bx = Math.sin(ph) * 0.017 * amt * run * sway, br = Math.sin(breath) * (32e-4 + 9e-3 * effort) * sway;
      bob = by;
      dipV += (-dip * 130 - dipV * 15) * dt;
      dip = clamp3(dip + dipV * dt, -0.34, 0.08);
      jpV += (-jp * 90 - jpV * 13) * dt;
      jp += jpV * dt;
      jrV += (-jr * 90 - jrV * 13) * dt;
      jr += jrV * dt;
      let dy = P.yaw - yaw0;
      yaw0 = P.yaw;
      if (dy > 3) dy -= TAU;
      else if (dy < -3) dy += TAU;
      turn += ((dt ? clamp3(dy / dt, -5, 5) : 0) - turn) * k(6);
      const sn = Math.sin(P.yaw), cs = Math.cos(P.yaw), side = vel.x * cs + vel.z * sn, fwd = vel.x * sn - vel.z * cs, wl = (P.windPush || 0) * (1 - P.lee);
      roll += ((side * -52e-4 - turn * 42e-4 * clamp3(sp, 0, 3) * 0.4) * sway - roll) * k(6);
      leanF += (clamp3(fwd, -2, 5) * 24e-4 * sway - leanF) * k(4);
      const sh = nerves.shake * nerves.shake * (0.3 + 0.7 * sway), cold = clamp3(P.cold / 100 - 0.45, 0, 0.55) * 45e-4 * sway + clamp3(P.fear / 100 - 0.5, 0, 0.5) * 4e-3 * sway, n1 = Math.sin(t * 31.3) * 0.6 + Math.sin(t * 53.7 + 1) * 0.4, n2 = Math.sin(t * 37.1 + 2) * 0.6 + Math.sin(t * 61.9) * 0.4, slow1 = Math.sin(t * 0.61) * 0.6 + Math.sin(t * 1.37 + 0.7) * 0.4, slow2 = Math.sin(t * 0.47 + 2) * 0.6 + Math.sin(t * 1.13) * 0.4;
      right.set(cs, 0, sn);
      ahead.set(sn, 0, -cs);
      const low = clamp3(-P.pitch - 0.5, 0, 1);
      lowK += (low - lowK) * k(12);
      eye.set(at.x, feetY + h, at.z).addScaledVector(right, bx + sh * n1 * 0.02).addScaledVector(ahead, 0.11 + (bend += ((S.lamp.beam.held ? 0.14 : 0) - bend) * k(4)) + lowK * 0.08 + leanF * 0.6);
      eye.y += by + br + dip + sh * n2 * 0.015 - lowK * 0.03;
      const wob = (16e-4 + 4e-3 * effort) * sway;
      e.set(P.pitch + slow1 * wob + br * 0.35 + jp + sh * n2 * 0.05 + cold * n1 - leanF + dip * 0.12 + (P.boat ? 0 : wl * 0.01 * slow1) + V.tiltP, -P.yaw + slow2 * wob + sh * n1 * 0.04 + cold * n2, roll + jr + sh * n2 * 0.05 + Math.sin(ph) * 42e-4 * amt * run * sway + wl * 0.016 * slow2 * sway + V.tiltR, "YXZ");
      q.setFromEuler(e);
      const H = V.hold;
      if (H && H.k > 0) {
        eye.lerp(H.pos, H.k);
        q.slerp(H.quat, H.k);
      }
      cam.position.copy(eye);
      cam.quaternion.copy(q);
      V.roll = e.z;
      blinkT -= dt;
      if (blinkT < 0) {
        blinkT = 3.5 + 4 * Math.abs(Math.sin(t * 7.7));
        if (P.tired > 0.12) blinkK = 0.8;
      }
      blinkK = Math.max(0, blinkK - dt * 5.5);
      const tz = clamp3((P.tired - 0.05) / 0.95, 0, 1), flut = tz > 0.2 && tz < 0.9 ? Math.max(0, Math.sin(t * 1.9) * 0.18 + Math.sin(t * 0.7) * 0.12) : 0;
      lids += (clamp3(tz * 1.04 - flut, 0, 1) - lids) * k(5);
      V.lids = Math.max(lids, blinkK > 0 ? Math.sin(Math.min(1, blinkK) * Math.PI) * 0.9 : 0);
      cutNow = false;
    }
  };
  return V;
}

// js/player/player.js
var SPEED = { walk: 1.7, hurry: 3, sprint: 5, stairs: 2.4, crouch: 1.1, swim: 0.8, can: 2.2, body: 1.5, survivor: 1.8, drum: 2.2 };
var SPRINT_S = 8;
var REST_S = 13;
var R = 0.28;
var TALL = 1.78;
var LOW = 1.12;
var clamp4 = (v, a, b) => v < a ? a : v > b ? b : v;
var sm2 = (a, b, v) => {
  const t = clamp4((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
function create(ctx) {
  const S = ctx.state, P = S.player, I = S.input, bus = ctx.bus, V3 = THREE5.Vector3, pos = new V3(P.x, P.y, P.z), prev = pos.clone(), vel = new V3(), move = new V3(), safe = pos.clone(), wind = new V3(), shove = new V3(), t1 = new V3(), t2 = new V3();
  let rest = 0;
  const out = { grounded: false, surface: "rock", normal: new V3(0, 1, 0) }, rayOut = { hit: false, dist: 0 }, gait = { phase: 0, speed: 0, stride: 0.9, side: 1, n: 0, idle: 0 }, stepMsg = { surface: "rock", wet: 0, pos: new V3(), run: false, side: 1, heavy: 0 }, landMsg = { v: 0 }, hurtMsg = { n: 0, from: null }, tugMsg = { k: 0 };
  let vy = 0, spent = false, height = TALL, fallV = 0, climb = 0, rise = 0, run = 0.05, lookFree = true, stillFor = 0, blocked = 0, tick = 0, airborne = 0, invuln = 0, deep = 0, sinkStill = 0, lastRoom = "", noGround = 0, swim = false, settleT = 0;
  P.lee = 0;
  P.stairs = false;
  P.swim = false;
  P.noLight = P.noLight || false;
  const nerves = { shake: 0 }, view = createView(ctx, { pos, prev, vel, gait, out, nerves });
  const api = {
    SPEED,
    pos,
    vel,
    gait,
    out,
    view,
    eye: view.eye,
    get lids() {
      return view.lids;
    },
    height: () => height,
    teleport(x, y, z, yaw, pitch) {
      const far = Math.hypot(x - pos.x, y - pos.y, z - pos.z) > 0.6;
      if (far) {
        prev.set(x, y, z);
        vel.set(0, 0, 0);
        vy = 0;
        out.grounded = false;
        out.trapN = void 0;
        view.cut();
        safe.set(x, y, z);
        gait.phase = 0;
      } else prev.copy(pos);
      pos.set(x, y, z);
      if (yaw !== void 0) P.yaw = yaw;
      if (pitch !== void 0) P.pitch = pitch;
      write();
      room(true);
    },
    freeze(on, o) {
      P.frozen = !!on;
      lookFree = o?.look === true || !on;
      if (on) vel.set(0, 0, 0);
    },
    get canLook() {
      return !P.frozen || lookFree;
    },
    carry(kind) {
      P.carry = kind || null;
      if (kind) P.crouch = false;
      return P.carry;
    },
    shake(n) {
      nerves.shake = Math.min(1, nerves.shake + n);
    },
    scare(n) {
      P.fear = clamp4(P.fear + n, 0, 100);
    },
    push(x, z) {
      shove.x += x;
      shove.z += z;
    },
    heal(n) {
      P.hp = Math.min(100, P.hp + n);
      return P.hp;
    },
    charge(dt) {
      P.battery = Math.min(1, P.battery + dt / 20);
    },
    blink: () => view.blink(),
    damage(n, from) {
      if (P.caught > 0 || P.hp <= 0 || S.mode === "title" || invuln > 0 && n < 50) return P.hp;
      if (n > 1) rest = 0;
      P.hp = Math.max(0, P.hp - n);
      hurtMsg.n = n;
      hurtMsg.from = from || null;
      nerves.shake = Math.min(1, nerves.shake + 0.2 + n * 0.015);
      P.fear = clamp4(P.fear + n * 0.7, 0, 100);
      if (from && from.x !== void 0) {
        const dx = pos.x - from.x, dz = pos.z - from.z, d = Math.hypot(dx, dz) || 1, k = Math.min(2.6, 0.6 + n * 0.06);
        shove.x += dx / d * k;
        shove.z += dz / d * k;
        view.jolt(dx / d, dz / d, n);
      }
      if (P.carry && n >= 15 && P.carry !== "can") bus.emit("player:fumble", hurtMsg);
      bus.emit("player:hurt", hurtMsg);
      if (P.hp <= 0) caught.start("hurt");
      return P.hp;
    },
    caught(why = "held") {
      return caught.start(why);
    },
    caughtInfo: null,
    get rowing() {
      return boat.B;
    },
    takeBoat: (...a) => boat.take(...a),
    leaveBoat: (...a) => boat.leave(...a),
    async init() {
      boat.init();
      ctx.sys.physics?.setWalker?.(pos);
      room(true);
    },
    fixed(dt) {
      rest += dt;
      if (rest > 8 && P.hp > 0 && P.hp < 60 && P.caught <= 0 && P.room !== "outside" && P.room !== "wreck" && P.room !== "balcony") P.hp = Math.min(60, P.hp + 0.8 * dt);
      prev.copy(pos);
      tick++;
      if (invuln > 0) invuln -= dt;
      look();
      battery(dt);
      if (S.mode === "title" || S.mode === "boot" || S.mode === "dead") {
        write();
        return;
      }
      const h = ctx.camHold, end = S.mode === "ending";
      if (h && (end || P.frozen && Math.hypot(h.pos.x - pos.x, h.pos.z - pos.z) > 1.6)) {
        const dx = h.look.x - h.pos.x, dy = h.look.y - h.pos.y, dz = h.look.z - h.pos.z;
        pos.set(h.pos.x, h.pos.y - 1.62, h.pos.z);
        prev.copy(pos);
        vel.set(0, 0, 0);
        P.caught = 0;
        P.boat = false;
        P.moving = 0;
        gait.speed = 0;
        P.yaw = Math.atan2(dx, -dz);
        P.pitch = Math.atan2(dy, Math.hypot(dx, dz));
        view.cut();
        if (end) room();
        write();
        return;
      }
      if (P.caught > 0) {
        caught.fixed(dt);
        senses(dt);
        write();
        return;
      }
      if (P.boat) {
        if (swim) {
          swim = P.swim = false;
          bus.emit("player:swim", { on: false });
        }
        boat.fixed(dt);
        pos.set(boat.B.sx, boat.B.sy, boat.B.sz);
        gait.speed = 0;
        senses(dt);
        write();
        return;
      }
      if (P.frozen) {
        vel.set(0, 0, 0);
        gait.speed = 0;
        P.moving = 0;
        if (!ctx.camHold && !ctx.sys.physics) write();
        senses(dt);
        write();
        return;
      }
      walk(dt);
      senses(dt);
      write();
    },
    update(dt) {
      look();
      caught.frame(dt);
      boat.frame(dt);
      if (P.boat) {
        view.tiltP = boat.B.pitch * 0.5;
        view.tiltR = boat.B.roll * 0.55;
      } else view.tiltP = view.tiltR = 0;
      view.update(dt);
    },
    reset() {
      vel.set(0, 0, 0);
      shove.set(0, 0, 0);
      vy = 0;
      P.stamina = 1;
      spent = false;
      P.caught = 0;
      P.frozen = false;
      lookFree = true;
      P.boat = false;
      P.sink = 0;
      P.tired = 0;
      P.crouch = false;
      P.carry = null;
      P.fear = 0;
      P.cold = 0;
      P.wet = 0.2;
      P.hp = Math.max(P.hp, 1);
      P.battery = 1;
      P.swim = swim = false;
      P.noLight = false;
      stillFor = 0;
      caught.reset();
      boat.reset();
      view.cut();
      safe.copy(pos);
    }
  };
  const core = { ctx, api, P, pos, prev, vel, view, nerves, wake(x, y, z, yaw) {
    api.teleport(x, y, z, yaw, 1.1);
    invuln = 4;
  } }, caught = createCaught(core), boat = createBoat(core);
  api.caughtInfo = caught.info;
  function look() {
    if (!I.lookX && !I.lookY) return;
    if (api.canLook && P.caught <= 0) {
      const k = P.carry === "body" ? 0.6 : P.carry === "can" || P.carry === "drum" ? 0.8 : 1;
      P.yaw += I.lookX * k;
      if (P.yaw > Math.PI) P.yaw -= Math.PI * 2;
      else if (P.yaw < -Math.PI) P.yaw += Math.PI * 2;
      P.pitch = clamp4(P.pitch + I.lookY, -1.48, 1.48);
      stillFor = Math.max(0, stillFor - Math.abs(I.lookX + I.lookY) * 30);
    } else if (P.caught > 0) caught.look(I.lookX, I.lookY);
    I.lookX = I.lookY = 0;
  }
  function battery(dt) {
    if (I.flashPressed && !P.noLight && S.mode !== "title" && P.caught <= 0) {
      P.flash = !P.flash;
      bus.emit("player:flash", { on: P.flash });
      ctx.sys.audio?.play?.("click", { gain: 0.5 });
    }
    if (P.noLight) P.flash = false;
    if (P.flash && S.mode !== "title") P.battery = Math.max(0, P.battery - dt / (S.run.upgrades.bigBattery ? 600 : 360));
  }
  const wade = (d) => 1 - 0.66 * sm2(0.12, 1.1, d);
  function wanted(mag, sink, dt) {
    const c = P.carry, going = mag > 0.05, canRun = I.sprint && I.mz > 0.25 && !c && !P.crouch && !spent && P.inWater < 0.5 && sink < 0.12 && !P.stairs;
    let s = P.crouch ? SPEED.crouch : I.walk || mag < 0.62 ? SPEED.walk : SPEED.hurry;
    if (canRun) s = SPEED.sprint;
    if (canRun && going) {
      P.stamina = Math.max(0, P.stamina - dt / SPRINT_S);
      if (P.stamina <= 0) {
        spent = true;
        bus.emit("player:exhausted");
      }
    } else {
      P.stamina = Math.min(1, P.stamina + dt / REST_S * (vel.lengthSq() < 0.1 ? 1.5 : 1));
      if (spent && P.stamina > 0.35) spent = false;
    }
    if (P.stairs) s = Math.min(s, SPEED.stairs) / Math.sqrt(1 + climb * climb);
    if (c) s = Math.min(s, SPEED[c] ?? SPEED.can);
    if (spent) s = Math.min(s, 2.6);
    if (I.mz < -0.1) s *= 0.72;
    else if (Math.abs(I.mx) > Math.abs(I.mz)) s *= 0.88;
    const f = P.surface, boots = !!S.run.upgrades.boots;
    if ((f === "rock" || f === "grass") && !boots && P.room === "outside") s *= 0.8;
    s *= wade(P.inWater) * (1 - 0.88 * sm2(0.06, 0.46, sink));
    if (P.hp < 30) s *= 0.88;
    if (S.lamp.beam.held) s = Math.min(s, 1.2);
    return { s, running: canRun && going };
  }
  const W = { s: 0, running: false };
  function walk(dt) {
    const ph = ctx.sys.physics, mag = Math.min(1, Math.hypot(I.mx, I.mz)), sand = ctx.sys.sand;
    P.crouch = I.crouch && !P.carry || P.crouch && !stand(ph);
    let soft = 0;
    if (P.surface === "sand" && out.grounded) {
      soft = sand?.softAt?.(pos.x, pos.z) || 0;
      sinkStill = vel.lengthSq() < 0.05 ? sinkStill + dt : 0;
    } else sinkStill = 0;
    const edge = P.surface === "sand" && P.inWater > 0.01 && P.inWater < 0.3 ? Math.min(0.07, sinkStill * 4e-3) : 0, goal = Math.max(soft * 0.48, edge), pulling = mag > 0.1;
    if (P.sink < goal) P.sink = Math.min(goal, P.sink + dt * (soft > 0.05 ? 0.06 * soft * (pulling ? 0.55 : 1) : 4e-3));
    else P.sink = Math.max(goal, P.sink - dt * (soft > 0.05 ? 0.05 : 0.5));
    if (soft > 0.1 && P.sink > 0.12 && pulling && tick % 50 === 0) {
      tugMsg.k = P.sink / 0.48;
      bus.emit("player:tug", tugMsg);
      ctx.sys.audio?.play?.("mud_suck", { gain: 0.6 });
      nerves.shake = Math.min(1, nerves.shake + 0.04);
    }
    const w = wanted(mag, P.sink, dt);
    W.s = w.s;
    W.running = w.running;
    const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw), k = mag > 0.01 ? w.s * (mag < 0.62 && !I.walk ? mag / 0.62 : 1) / Math.hypot(I.mx, I.mz) : 0, tx = (I.mx * cy + I.mz * sy) * k, tz = (I.mx * sy - I.mz * cy) * k;
    const now = Math.hypot(vel.x, vel.z), stop = mag < 0.05 || tx * vel.x + tz * vel.z < 0, slick = (P.surface === "rock" || P.surface === "metal" || P.surface === "wood") && P.room === "outside" && !S.run.upgrades.boots ? 1 - 0.38 * S.weather.wet : 1;
    let a = swim ? 2 : !out.grounded ? 1.2 : stop ? 10.5 * slick : (now > 3.05 ? 4.2 : 8.5) * (P.carry ? 0.55 : 1) * Math.max(0.6, slick);
    const dx = tx - vel.x, dz = tz - vel.z, d = Math.hypot(dx, dz), step = a * dt;
    if (d > step) {
      vel.x += dx / d * step;
      vel.z += dz / d * step;
    } else {
      vel.x = tx;
      vel.z = tz;
    }
    blow(dt, ph);
    move.set(vel.x * dt + shove.x * dt, 0, vel.z * dt + shove.z * dt);
    const q = Math.exp(-6 * dt);
    shove.x *= q;
    shove.z *= q;
    if (S.lamp.beam.held) {
      const r = Math.hypot(pos.x, pos.z);
      if (r > 1.45 && r < 2.6) {
        const k2 = Math.min(0.02, (r - 1.45) * 3 * dt) / r;
        move.x -= pos.x * k2;
        move.z -= pos.z * k2;
      }
    }
    const water = ph?.waterAt ? ph.waterAt(pos.x, pos.z, pos.y) : -99, depth = water - pos.y, was = out.grounded;
    if (!swim && depth > 1.42 || swim && depth > 1.25) {
      if (!swim) {
        swim = P.swim = true;
        bus.emit("player:swim", { on: true });
        ctx.sys.ocean?.splash?.(pos.x, pos.z, 1);
        ctx.sys.audio?.play?.("splash_big", { gain: 0.8 });
      }
      const want = water - 1.5;
      vy += ((want - pos.y) * 9 - vy * 3.2) * dt;
      vy = clamp4(vy, -3, 1.6);
      deep += dt;
      afloat(dt);
    } else {
      if (swim) {
        swim = P.swim = false;
        bus.emit("player:swim", { on: false });
      }
      deep = Math.max(0, deep - dt * 2);
      vy = was ? 0 : Math.max(-24, vy - 9.81 * dt);
    }
    move.y = vy * dt - (was && !swim ? 0.012 : 0);
    const x0 = pos.x, y0 = pos.y, z0 = pos.z;
    if (swim) {
      move.x *= 1;
      out.grounded = false;
    }
    if (ph?.moveCapsule) {
      ph.moveCapsule(pos, move, R, height, out);
      if (out.hitMoving) ph.pushed?.(out, tx, tz);
    } else {
      pos.add(move);
      const g = ground();
      if (pos.y <= g) {
        pos.y = g;
        out.grounded = true;
      }
    }
    if (out.steep) vy = Math.max(vy, -4);
    const gone = Math.hypot(pos.x - x0, pos.z - z0), got = gone / dt, dyStep = pos.y - y0;
    if (out.wall && got < Math.hypot(vel.x, vel.z) - 0.1) {
      const f = gone > 1e-5 ? got / Math.max(got, Math.hypot(vel.x, vel.z)) : 0;
      t1.set(pos.x - x0, 0, pos.z - z0).multiplyScalar(1 / dt);
      vel.x += (t1.x - vel.x) * 0.5;
      vel.z += (t1.z - vel.z) * 0.5;
      if (f < 0.05) {
        vel.x *= 0.6;
        vel.z *= 0.6;
      }
    }
    if (out.grounded) {
      if (!was) land();
      airborne = 0;
      fallV = 0;
      if (gone > 1e-3) {
        const f = Math.min(1, gone / 0.5);
        rise += (Math.abs(dyStep) - rise) * f;
        run += (gone - run) * f;
        climb = clamp4(rise / run, 0, 1.5);
      }
      if (out.surface) P.surface = out.surface;
      P.ground = pos.y;
    } else {
      airborne += dt;
      fallV = -vy;
    }
    P.stairs = P.room !== "outside" && climb > 0.2 && out.grounded;
    rescue(ph, dt, mag);
    gait.speed = got < 0.05 ? 0 : got;
    stride(dt, w.running, water);
    P.moving = got > 0.15 ? w.running ? 2 : 1 : 0;
    const h = P.crouch ? LOW : TALL;
    height += clamp4(h - height, -dt * 3.2, dt * 2.6);
    idleEyes(dt, mag);
  }
  const ground = () => pos.x * pos.x + pos.z * pos.z < 14 ? 7.2 : ctx.sys.physics?.terrain?.(pos.x, pos.z) ?? 7.2;
  function stand(ph) {
    return !ph?.overlap || ph.overlap(pos.x, pos.y, pos.z, R * 0.9, TALL) < 0.03;
  }
  function land() {
    const v = fallV;
    if (v < 1.2) return;
    landMsg.v = v;
    bus.emit("player:land", landMsg);
    view.land(v);
    footfall(1, true);
    if (P.inWater > 0.8) return;
    if (v > 7.6) {
      ctx.sys.audio?.play?.("hit_body", { gain: 0.8 });
      api.damage(Math.round((v - 7.6) * 11));
    }
  }
  function rescue(ph, dt, mag) {
    if (pos.y < -24) {
      if (S.mode !== "title") api.caught("sea");
      pos.copy(safe);
      vy = 0;
      return;
    }
    if (!ph?.overlap || tick % 12) return;
    const inside = ph.overlap(pos.x, pos.y, pos.z, R * 0.7, height * 0.96);
    if (inside > 0.06) {
      if ((blocked += 12 * dt) > 0.7) {
        for (let r = 0.2; r < 2.2; r += 0.2) for (let k = 0; k < 12; k++) {
          const x = pos.x + Math.cos(k * 0.5236) * r, z = pos.z + Math.sin(k * 0.5236) * r;
          if (ph.overlap(x, pos.y, z, R, height * 0.96) < 0.01) {
            pos.x = x;
            pos.z = z;
            blocked = 0;
            return;
          }
        }
        pos.copy(safe);
        blocked = 0;
      }
    } else {
      blocked = 0;
      if (out.grounded && !swim) safe.copy(pos);
    }
  }
  function afloat(dt) {
    const t = S.tide, r = Math.hypot(pos.x, pos.z) || 1, pull = 0.12 + 0.3 * (t.pull || 0) + 0.02 * S.weather.wind;
    vel.x += pos.x / r * pull * dt;
    vel.z += pos.z / r * pull * dt;
    P.wet = 1;
    P.cold = Math.min(100, P.cold + dt * 3.2);
    if (deep > 6 && tick % 60 === 0) {
      P.hp = Math.max(0, P.hp - 4);
      if (P.hp <= 0) api.caught("sea");
    }
    if (deep > 34) api.caught("sea");
  }
  function blow(dt, ph) {
    const e = ph?.windAt ? ph.windAt(pos, wind) : 0, s = Math.hypot(wind.x, wind.z);
    if (tick % 12 === 0) {
      let c = 1 - e;
      if (e > 0 && s > 5) {
        t1.set(-wind.x / s, 0.05, -wind.z / s);
        if (ph.ray(t2.set(pos.x, pos.y + 1.1, pos.z), t1, 7, rayOut)) c = 0.85 - 0.6 * sm2(1, 7, rayOut.dist);
      }
      P.lee += (c - P.lee) * 0.35;
    }
    const high = pos.y > 27 && pos.x * pos.x + pos.z * pos.z > 6, f = Math.max(0, s - 9) * (high ? 0.062 : 0.016) * (1 - P.lee) * (P.crouch ? 0.45 : 1) * (S.mode === "dawn" ? 0.5 : 1);
    if (s > 0 && f > 0) {
      shove.x += (wind.x / s * f - shove.x) * Math.min(1, dt * 3) * (Math.abs(shove.x) < f ? 1 : 0);
      shove.z += (wind.z / s * f - shove.z) * Math.min(1, dt * 3) * (Math.abs(shove.z) < f ? 1 : 0);
    }
    P.windPush = f;
  }
  function stride(dt, running, water) {
    const v = gait.speed, want = P.carry === "body" ? 0.55 : P.crouch ? 0.5 : v < 2 ? 0.5 + v * 0.17 : v < 3.6 ? 0.84 + (v - 2) * 0.28 : 1.29 + (v - 3.6) * 0.22;
    gait.stride += ((P.stairs ? 0.62 : want) - gait.stride) * Math.min(1, dt * 6);
    gait.running = running;
    if (!out.grounded || swim) {
      gait.idle += dt;
      return;
    }
    if (v < 0.12) {
      gait.idle += dt;
      if (gait.idle > 0.25) {
        const r = gait.phase % 0.5;
        if (r > 0.02 && r < 0.48) {
          gait.phase = (gait.phase + dt * 1.4) % 1;
        }
      }
      return;
    }
    gait.idle = 0;
    const p0 = gait.phase;
    gait.phase += v * dt / (gait.stride * 2);
    if (p0 < 0.5 && gait.phase >= 0.5) footfall(1, false, running, water);
    if (gait.phase >= 1) {
      gait.phase -= 1;
      footfall(-1, false, running, water);
    }
  }
  function footfall(side, heavy, running, water) {
    gait.side = side;
    gait.n++;
    const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw), v = gait.speed, fx = vel.x / (v || 1) * gait.stride * 0.28, fz = vel.z / (v || 1) * gait.stride * 0.28, x = pos.x + cy * 0.1 * side + fx, z = pos.z + sy * 0.1 * side + fz, s = ctx.sys.sand, m = stepMsg;
    m.surface = P.inWater > 0.12 ? "water" : P.surface;
    m.wet = P.room !== "outside" ? P.wet * 0.4 : P.surface === "sand" ? s?.wetness?.(x, z) ?? S.weather.wet : S.weather.wet;
    m.pos.set(x, pos.y, z);
    m.run = !!running;
    m.side = side;
    m.heavy = heavy ? 1 : 0;
    m.depth = P.inWater;
    m.foot = side < 0 ? "L" : "R";
    m.yaw = v > 0.1 ? Math.atan2(vel.x, -vel.z) : P.yaw;
    bus.emit("step", m);
    if (P.inWater > 0.05) ctx.sys.ocean?.splash?.(x, z, Math.min(0.6, 0.12 + v * 0.08));
    view.step(side, running);
  }
  function senses(dt) {
    room(false);
    const w = S.weather, outside = P.room === "outside" || P.room === "balcony", ph = ctx.sys.physics, water = ph?.waterAt ? ph.waterAt(pos.x, pos.z, pos.y) : -99;
    P.inWater = P.boat ? 0 : Math.max(0, water - pos.y);
    if (P.caught > 0) P.inWater = Math.max(P.inWater, caught.info.under * 1.8);
    const wetTo = P.inWater > 0.9 ? 1 : P.inWater > 0.2 ? 0.6 : outside ? Math.min(1, w.rain * 1.3 + w.fog * 0.15 + w.hail * 0.2) : 0;
    P.wet += (wetTo - P.wet) * (1 - Math.exp(-dt * (wetTo > P.wet ? P.inWater > 0.9 ? 1.5 : 0.035 * (P.coat ? 0.6 : 1.4) : P.room === "kitchen" ? 0.02 : outside ? 2e-3 : 6e-3)));
    const jumper = !!S.run.upgrades.jumper, air = outside ? w.temp - Math.min(8, w.wind * 0.28) * (1 - P.lee) : P.room === "kitchen" ? 21 : P.room === "cellar" ? 22 : 11, loss = Math.max(0, 12 - air) / 12 * (P.coat ? 0.2 : jumper ? 0.22 : 1) * (1 + P.wet * 1.4) * (P.moving ? 0.7 : 1.15);
    P.cold = clamp4(P.cold + (loss * 0.55 - Math.max(0, air - 9) * 0.11 - (P.moving === 2 ? 0.25 : 0.03)) * dt, 0, 100);
    if (!jumper && S.mode === "night" && tick % (outside && !P.coat ? 240 : P.cold > 92 ? 120 : 1e9) === 0) api.damage(1);
    P.fear = Math.max(0, P.fear - dt * (P.fear > 60 ? 1.6 : 1.1));
    nerves.shake = Math.max(0, nerves.shake - dt * 1.5);
    shelter();
  }
  let hearth = null, hearthT = 0;
  function shelter() {
    if (tick % 15) return;
    if (!hearth) {
      hearth = new V3();
      if (!ctx.sys.places?.anchor?.("cottage.hearth", hearth) && !ctx.sys.places?.anchor?.("cottage.seat", hearth)) hearth.set(ctx.map.PLACES.cottage[0], ctx.map.PLACES.cottage[2], ctx.map.PLACES.cottage[1] - 2);
    }
    const on = P.crouch && !P.flash && Math.hypot(pos.x - hearth.x, pos.z - hearth.z) < 1.9 && Math.abs(pos.y - hearth.y) < 2;
    hearthT = on ? hearthT + 0.25 : Math.max(0, hearthT - 0.1);
    P.sheltered = on && hearthT < 20;
    if (on && hearthT >= 20 && hearthT < 20.3) bus.emit("cottage:company");
  }
  function idleEyes(dt, mag) {
    const busy = mag > 0.05 || I.use || I.fire || P.carry || S.lamp.beam.held || S.menu || (ctx.sys.interact?.progress || 0) > 0 || S.enemies.length > 2;
    if (busy || S.mode !== "night") {
      stillFor = busy ? 0 : stillFor;
    } else stillFor += dt;
    const t0 = 40 - 4 * (S.run.night - 1);
    P.tired = stillFor > t0 ? Math.min(1, P.tired + dt / 11) : Math.max(0, P.tired - dt * 2.4);
    api.stillFor = stillFor;
  }
  function room(force) {
    if (!force && tick % 6) return;
    const t = ctx.sys.tower, r = (t?.roomAt ? t.roomAt(pos) : null) || (t ? null : plainRoom()) || "outside";
    P.room = r === "outside" ? ctx.sys.places?.roomAt?.(pos) || "outside" : r;
    if (P.room !== lastRoom) {
      lastRoom = P.room;
      bus.emit("player:room", { room: P.room });
    }
  }
  function plainRoom() {
    const L = ctx.map.ROOMS, r = Math.hypot(pos.x, pos.z);
    if (r > 3.8) return null;
    for (let i = L.length - 1; i >= 0; i--) if (pos.y > L[i].y - 0.4) return r < L[i].r + 0.2 ? L[i].id : null;
    return null;
  }
  function write() {
    P.x = pos.x;
    P.y = pos.y;
    P.z = pos.z;
    P.vx = vel.x;
    P.vy = vy;
    P.vz = vel.z;
    P.grounded = out.grounded;
    P.eye = view.eyeHeight;
  }
  return api;
}
export {
  LOW,
  R,
  REST_S,
  SPEED,
  SPRINT_S,
  TALL,
  create as default
};
