import {
  createRunner
} from "../core/part-V4YZRHFE.js";
import {
  knocks
} from "../core/part-MPFG2EII.js";
import {
  handTurn
} from "../core/part-UVDHH6Z3.js";
import {
  coast,
  groundHeight
} from "../core/part-XLOGB446.js";
import {
  LAMP_Y,
  PLACES,
  ROOMS,
  TOP
} from "../core/part-QM752ERP.js";
import "../core/part-M3WFDSJA.js";

// js/scares/kit.js
var Y = Object.fromEntries(ROOMS.map((r) => [r.id, r.y]));
var INDOORS = ["kitchen", "workshop", "radio", "bunk", "watch", "service"];
function makeKit(ctx, D) {
  const S = ctx.state, P = S.player, V = ctx.THREE.Vector3, w = new V(), q = new V(), flatOut = { p: new V(), out: new V(), n: new V(), room: "", k: "" };
  const K = {
    S,
    P,
    V,
    Y,
    bus: ctx.bus,
    draw: !!ctx.renderer,
    snd: (n, pos, o) => ctx.sys.audio?.play?.(n, pos ? { pos: pos.clone ? pos.clone() : new V(pos.x, pos.y, pos.z), ...o } : o),
    cap: (text) => {
      D.say(text);
    },
    get T() {
      return ctx.sys.tower;
    },
    obj: (n) => ctx.sys.tower?.object?.(n) || null,
    show(n, on) {
      const o = K.obj(n);
      if (o) o.visible = on;
      return !!o;
    },
    at: (n, x, y, z) => ctx.sys.tower?.anchor?.(n, new V()) || new V(x, y, z),
    vec: (x, y, z) => new V(x, y, z),
    inside: (r = P.room) => INDOORS.includes(r),
    house: () => INDOORS.includes(P.room) || P.room === "lamp",
    speed: () => ctx.sys.player?.gait?.speed ?? 0,
    storey: () => Math.max(0, Math.min(6, Math.floor((P.y - TOP + 0.3) / 3.6))),
    far: (p) => Math.hypot(p.x - P.x, p.z - P.z),
    dist: (p) => Math.hypot(p.x - P.x, p.y - P.y - 1.2, p.z - P.z),
    eye: (o) => o.set(P.x, P.y + (P.eye || 1.62), P.z),
    dir: (o) => o.set(Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch)),
    aim(p) {
      K.eye(w);
      q.set(p.x - w.x, p.y - w.y, p.z - w.z);
      const l = q.length() || 1;
      K.dir(w);
      return q.dot(w) / l;
    },
    // 1 = he looks straight at it
    // ---- waiting, inside a scene
    *wait(test, max = 1e9, step = 0.1) {
      for (let t = 0; t < max; t += step) {
        if (test()) return true;
        yield step;
      }
      return false;
    },
    *left(at, { r = 7, hold = 0.7, max = 900 } = {}) {
      let n = 0;
      const ok = yield* K.wait(() => {
        n = D.seen(at, r) ? n + 0.1 : n;
        return n > hold;
      }, max);
      if (ok) D.noticed?.();
      yield* K.wait(() => !D.seen(at, 60) && (Math.abs(at.y - P.y) > 3 || K.far(at) > 9), max);
      return ok;
    },
    // ---- the window of this room nearest to where he looks: p on the glass, out half a metre outside, n pointing out
    nearWindow(out = flatOut) {
      if (!K.inside()) return null;
      let bd = 1e9;
      const e = K.eye(new V());
      for (const k of ["a", "b"]) {
        const p = ctx.sys.tower?.anchor?.(`window_${P.room}_${k}`, new V());
        if (!p) continue;
        const d = p.distanceTo(e) * (1.6 - K.aim(p));
        if (d < bd) {
          bd = d;
          out.p.copy(p);
          out.k = k;
          out.room = P.room;
          ctx.sys.tower.anchor(`window_${P.room}_${k}_out`, out.out) || out.out.copy(p);
        }
      }
      if (bd > 1e8) return null;
      out.n.subVectors(out.out, out.p).setY(0).normalize();
      out.out.copy(out.p).addScaledVector(out.n, 1.25);
      return out;
    },
    lit(p, half = 0.1) {
      const b = S.lamp.beam;
      let d = Math.atan2(p.x, -p.z) - b.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      return S.lamp.on && S.lamp.level > 0.05 && Math.abs(d) < half;
    },
    // the beam is over it now
    spawn: (n, o) => ctx.sys.humans?.spawn?.(n, o) || null,
    light: (o) => K.draw ? ctx.sys.lights?.practical?.(o) || null : null,
    dark: () => !P.flash
  };
  return K;
}

// js/scares/props.js
import * as THREE from "three";
var noise = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function soft(n, m, f) {
  const d = new Uint8Array(n * m * 4);
  for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = 255;
    d[i + 3] = Math.max(0, Math.min(1, f((x + 0.5) / n, (y + 0.5) / m))) * 255;
  }
  const t = new THREE.DataTexture(d, n, m);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
var TOES = [[0.5, 0.13, 0.17, 0.11], [0.46, 0.32, 0.11, 0.17], [0.47, 0.58, 0.23, 0.15], [0.35, 0.8, 0.07, 0.08], [0.49, 0.85, 0.055, 0.07], [0.6, 0.83, 0.05, 0.06], [0.7, 0.79, 0.045, 0.055], [0.79, 0.73, 0.04, 0.05]];
var foot = () => soft(64, 128, (u, v) => {
  let a = 0;
  for (const [x, y, rx, ry] of TOES) a = Math.max(a, (1.12 - Math.hypot((u - x) / rx, (v - y) / ry)) * 4);
  a = Math.min(1, a) * (0.74 + 0.26 * noise(Math.floor(u * 24), Math.floor(v * 40)));
  const run = v < 0.1 && Math.abs(u - 0.52) < 0.035 ? 0.7 : 0;
  return Math.max(a, run);
});
var whorl = () => soft(64, 80, (u, v) => {
  const x = (u - 0.5) * 2, y = (v - 0.5) * 2, r = Math.hypot(x, y * 0.86);
  if (r > 1) return 0;
  const k = Math.hypot(x * 1.15, (y + 0.12) * 0.8), g = 0.5 + 0.5 * Math.sin(k * 46 + Math.sin(Math.atan2(y, x) * 2) * 1.4);
  return (g > 0.45 ? 0.9 : 0.12) * Math.min(1, (1 - r) * 5);
});
var bloom = () => soft(48, 64, (u, v) => {
  const r = Math.hypot((u - 0.5) * 2.1, (v - 0.46) * 2.3);
  return Math.min(1, Math.max(0, 1.05 - r) * 1.6) * (0.86 + 0.14 * noise(Math.floor(u * 48), Math.floor(v * 64)));
});
function makeProps(ctx) {
  const draw = !!ctx.renderer, made = {}, m4 = new THREE.Matrix4(), x = new THREE.Vector3(), once = (k, f) => draw ? made[k] ??= f() : null, V = (...a) => new THREE.Vector3(...a);
  const wet = (o) => new THREE.MeshStandardMaterial({ color: 461066, roughness: 0.1, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, ...o });
  const cloth = () => {
    const m = ctx.assets.material("cloth", { side: THREE.DoubleSide, metalness: 0, color: 9146507 });
    m.metalnessMap = null;
    return m;
  };
  return {
    // list: [{p, n: out of the wall, t: the way the toes point}]
    feet(list) {
      const f = once("feet", () => {
        const i = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.122, 0.285), wet({ map: foot(), opacity: 0.94 }), 40);
        i.frustumCulled = false;
        i.name = "bare feet";
        i.renderOrder = 2;
        ctx.scene.add(i);
        return i;
      });
      if (!f) return null;
      list.slice(0, 40).forEach((s, k) => {
        x.crossVectors(s.t, s.n).normalize();
        m4.makeBasis(x.multiplyScalar(k % 2 ? 1 : -1), s.t, s.n).setPosition(s.p.x + s.n.x * 6e-3, s.p.y + s.n.y * 6e-3, s.p.z + s.n.z * 6e-3);
        f.setMatrixAt(k, m4);
      });
      f.count = Math.min(40, list.length);
      f.material.side = THREE.DoubleSide;
      f.instanceMatrix.needsUpdate = true;
      f.visible = true;
      return f;
    },
    // a back tooth, clean and dry, five centimetres from root to crown
    tooth: () => once("tooth", () => {
      const g = new THREE.SphereGeometry(1, 40, 30), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let a = p.getX(i), b = p.getY(i), c = p.getZ(i);
        const ang = Math.atan2(c, a), sq = 1 / Math.max(Math.abs(Math.cos(ang)), Math.abs(Math.sin(ang))) ** 0.55, top = b > 0;
        if (top) {
          a *= 0.0155 * sq;
          c *= 0.0135 * sq;
          const cusp = 26e-4 * Math.cos(a / 0.0155 * 2.9) * Math.cos(c / 0.0135 * 2.9);
          b = Math.min(b * 0.021, 0.0145) - (b > 0.55 ? cusp + 12e-4 : 0);
        } else {
          const k = -b, two = Math.sign(a || 1), w = 1 - 0.55 * k;
          a = a * 0.0148 * sq * (1 - k * 0.5) + two * 52e-4 * k * k;
          c *= 0.0125 * sq * w;
          b = -0.032 * k ** 0.8;
          const split = Math.exp(-((a / 35e-4) ** 2)) * Math.max(0, k - 0.45);
          b += split * 0.024;
        }
        p.setXYZ(i, a, b, c);
      }
      g.computeVertexNormals();
      const col = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const k = Math.min(1, Math.max(0, 0.5 - p.getY(i) / 0.03));
        col.set([0.8 - k * 0.16, 0.75 - k * 0.24, 0.62 - k * 0.3], i * 3);
      }
      g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0 }));
      m.castShadow = m.receiveShadow = true;
      m.name = "tooth";
      ctx.scene.add(m);
      return m;
    }),
    // one fingerprint, bent to the inside of a bulb of radius r
    print: (r = 0.07) => once("print", () => {
      const g = new THREE.SphereGeometry(r, 12, 12, Math.PI / 2 - 0.19, 0.38, Math.PI / 2 - 0.24, 0.48), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: whorl(), color: 788741, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      m.renderOrder = 6;
      m.name = "fingerprint";
      return m;
    }),
    // somebody's breath on glass, w by h metres
    fog: (w, h) => once("fog", () => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: bloom(), color: 11450552, roughness: 0.95, metalness: 0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }));
      m.renderOrder = 7;
      m.name = "breath";
      return m;
    }),
    // the end of a flashlight seen from in front: a small hard disc of light
    torch: () => once("torch", () => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(0.026, 20), new THREE.MeshBasicMaterial({ color: 16054527, side: THREE.DoubleSide, transparent: true }));
      m.name = "other flashlight";
      m.visible = false;
      ctx.scene.add(m);
      return m;
    }),
    // a card of stiff paper with two lines in his own hand
    tag(lines) {
      const o = once("tag", () => {
        const c2 = document.createElement("canvas");
        c2.width = 256;
        c2.height = 144;
        const t2 = new THREE.CanvasTexture(c2);
        t2.colorSpace = THREE.SRGBColorSpace;
        t2.anisotropy = 4;
        const g = new THREE.PlaneGeometry(0.11, 0.062, 6, 1), p = g.attributes.position;
        for (let i = 0; i < p.count; i++) p.setZ(i, 6e-3 * Math.cos(p.getX(i) * 40));
        g.computeVertexNormals();
        const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t2, roughness: 0.9, side: THREE.DoubleSide }));
        m.userData = { c: c2, t: t2 };
        m.name = "tag";
        m.castShadow = true;
        return m;
      });
      if (!o) return null;
      const { c, t } = o.userData, k = c.getContext("2d");
      k.fillStyle = "#b9b19c";
      k.fillRect(0, 0, 256, 144);
      k.fillStyle = "rgba(70,60,40,.25)";
      for (let i = 0; i < 40; i++) k.fillRect(noise(i, 1) * 256, noise(i, 2) * 144, 1 + noise(i, 3) * 9, 1);
      k.fillStyle = "#8d8573";
      k.beginPath();
      k.arc(20, 72, 9, 0, 7);
      k.fill();
      k.fillStyle = "#15171c";
      k.textBaseline = "middle";
      k.font = '600 44px "Special Elite", "Courier New", monospace';
      k.fillText(lines[0], 42, 50, 204);
      k.font = '24px "Special Elite", "Courier New", monospace';
      k.fillText(lines[1], 42, 102, 204);
      t.needsUpdate = true;
      return o;
    },
    // Part of a person, cut by bone and set hard in a pose. Its origin is the wrist; fingers point down -y, the palm of a right hand faces -x.
    hand(model = "sailor2", s = "R") {
      return once("hand", () => {
        const h = ctx.sys.humans?.spawn?.(model, { lod: 0, skin: "dead" });
        if (!h) return null;
        h.pose("stand");
        h.A.copy?.(h.now);
        h.A.hand(s, "grip", 0.62);
        h.dirty = true;
        h.update(0, 0);
        h.root.updateMatrixWorld(true);
        const inv = h.bones["hand" + s].matrixWorld.clone().invert(), v = V(), want = new RegExp(`^(fore|twist|hand)${s}$|^f\\d${s}_`), out = new THREE.Group();
        out.name = "hand";
        h.root.traverse((o) => {
          if (!o.isSkinnedMesh || !o.visible || !/skin/.test(o.material.name + o.name) || /head/.test(o.name + o.parent?.name)) return;
          const g = o.geometry, j = g.attributes.skinIndex, w = g.attributes.skinWeight, I = g.index, ok = (k) => {
            let b = 0, bw = 0;
            for (let c = 0; c < 4; c++) {
              const q = w.getComponent(k, c);
              if (q > bw) {
                bw = q;
                b = j.getComponent(k, c);
              }
            }
            return want.test(o.skeleton.bones[b].name);
          }, map = /* @__PURE__ */ new Map(), idx = [], pos = [], uv = [], col = [], C = g.attributes.color, U = g.attributes.uv;
          o.skeleton.update();
          for (let i = 0; i < I.count; i += 3) {
            const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)];
            if (!t.every(ok)) continue;
            for (const k of t) {
              let n2 = map.get(k);
              if (n2 === void 0) {
                map.set(k, n2 = map.size);
                o.getVertexPosition(k, v);
                v.applyMatrix4(o.matrixWorld).applyMatrix4(inv);
                pos.push(v.x, v.y, v.z);
                uv.push(U.getX(k), U.getY(k));
                if (C) col.push(C.getX(k), C.getY(k), C.getZ(k), C.itemSize > 3 ? C.getW(k) : 1);
              }
              idx.push(n2);
            }
          }
          if (!idx.length) return;
          const n = new THREE.BufferGeometry();
          n.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
          n.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
          if (C) n.setAttribute("color", new THREE.Float32BufferAttribute(col, 4));
          n.setIndex(idx);
          n.computeVertexNormals();
          const m = new THREE.Mesh(n, o.material);
          m.castShadow = m.receiveShadow = true;
          out.add(m);
        });
        h.dispose();
        if (!out.children.length) return null;
        ctx.scene.add(out);
        return out;
      });
    },
    // the wash mirror in the boathouse, always there, and the sheet that one night hangs over it. Hung at p, facing +n
    mirror(p, n) {
      return once("mirror", () => {
        const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 2827035, roughness: 0.7 }), gl = new THREE.MeshStandardMaterial({ color: 9411228, metalness: 1, roughness: 0.12 });
        g.name = "wash mirror";
        const bar = (w, h, a2, b) => {
          const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), wood);
          m.position.set(a2, b, 0.015);
          m.castShadow = true;
          g.add(m);
        };
        bar(0.5, 0.05, 0, 0.375);
        bar(0.5, 0.05, 0, -0.375);
        bar(0.05, 0.8, -0.225, 0);
        bar(0.05, 0.8, 0.225, 0);
        const q = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.72), gl);
        q.position.z = 0.012;
        g.add(q);
        const c = new THREE.PlaneGeometry(0.66, 1.24, 44, 60), a = c.attributes.position;
        for (let i = 0; i < a.count; i++) {
          const X = a.getX(i), v = 0.62 - a.getY(i), d = Math.max(0, v - 0.07), fold = (0.01 + 0.03 * Math.min(1, d * 1.1)) * (Math.sin(X * 31 + Math.sin(d * 3) * 0.7) + 0.5 * Math.sin(X * 57 + 1.3 + d * 2)), pull = 1 - 0.1 * Math.exp(-(((d - 0.2) / 0.25) ** 2));
          let y = 0.415 - d, z = 0.046 + fold * 0.55 + 0.012;
          if (v < 0.07) {
            const k = v / 0.07;
            z = -0.012 + 0.062 * k + fold * 0.2 * k;
            y = 0.405 + 0.02 * Math.sin(k * 3.14);
          }
          y -= 0.035 * (X / 0.33) ** 2 * (1 - Math.min(1, d)) + 0.02 * Math.sin(X * 9 + 2) * d;
          a.setXYZ(i, X * pull, y, Math.max(z, d > 0.82 ? 0.02 : 0.036));
        }
        c.computeVertexNormals();
        const s = new THREE.Mesh(c, cloth());
        s.castShadow = s.receiveShadow = true;
        s.visible = false;
        s.name = "sheet over the mirror";
        g.add(s);
        g.userData.sheet = s;
        g.position.copy(p);
        g.rotation.y = Math.atan2(n.x, n.z);
        ctx.scene.add(g);
        return g;
      });
    },
    made
  };
}

// js/scares/tape.js
var STEP = { sand: "sand", shell: "shell", rock: "rock", grass: "grass", wood: "wood", metal: "metal", grating: "metal", water: "water", dirt: "grass" };
function makeTape(ctx) {
  const N2 = 120, ring = Array.from({ length: N2 }, () => ({ name: "", gain: 0, t: -999 })), bus = ctx.bus, now = () => ctx.time.now;
  let i = 0;
  const put = (name, gain) => {
    const r = ring[i++ % N2];
    r.name = name;
    r.gain = gain;
    r.t = now();
  };
  bus.on("step", (d) => put("step_" + (STEP[d?.surface] || "stone"), d?.run ? 0.8 : 0.6));
  bus.on("lamp:on", () => put("lamp_on", 0.8));
  bus.on("lamp:off", () => put("lamp_off", 0.8));
  bus.on("bell", (d) => {
    if (!d?.fake) put("bell_beach", 0.5);
  });
  bus.on("player:flash", () => put("click", 0.7));
  bus.on("bulb:in", () => put("bulb_screw", 0.7));
  bus.on("body:stored", () => put("sheet", 0.8));
  let was = 0;
  return {
    door(k) {
      const o = k > 0.5 ? 1 : 0;
      if (o !== was) {
        was = o;
        put(o ? "door_open" : "door_close", 0.9);
      }
    },
    take() {
      const t0 = now() - 60, all = ring.filter((r) => r.t > t0).sort((a, b) => a.t - b.t), keep = [];
      let walk = 0;
      for (const r of all) {
        if (/^step/.test(r.name)) {
          if (++walk > 5) continue;
        } else walk = 0;
        keep.push(r);
      }
      const list = keep.slice(-24);
      return list.map((r, k) => ({ name: r.name, gain: r.gain, gap: k ? Math.min(1.1, Math.max(0.28, r.t - list[k - 1].t)) : 0.6 }));
    }
  };
}

// js/scares/events-house.js
function houseEvents(ctx, D, K, X, add) {
  const { S, P, V, Y: Y3, bus, snd, cap, obj, show, at, inside } = K, v = new V(), tape = X.tape = makeTape(ctx), still = () => K.speed() < 0.15, level = (y) => Math.abs(P.y - y) < 2;
  {
    let c = null;
    add(1, 1, 0.2, { bg: true, at: () => at("coat_extra", -0.83, 19.74, -1.66), can: () => P.room !== "bunk" && !!obj("coat_extra"), *run() {
      c = at("coat_extra", -0.83, 19.74, -1.66);
      show("coat_extra", true);
      K.T.puddle?.(c.x, Y3.bunk, c.z + 0.08);
      const low = new V(c.x, Y3.bunk + 0.05, c.z), mid = new V(c.x, c.y - 0.5, c.z);
      let t = 0;
      snd("drip", low, { gain: 0.6 });
      D.runner.run((function* () {
        while (obj("coat_extra")?.visible) {
          if (level(Y3.bunk)) snd("drip", low, { gain: 0.34, ref: 1.4 });
          yield 1.7 + (t = (t + 0.37) % 1);
        }
      })(), "drip");
      yield* K.left(mid, { r: 5 });
      show("coat_extra", false);
    }, off: () => show("coat_extra", false) });
  }
  {
    let glow = null, disc = null;
    const win = { p: new V(), out: new V(), n: new V() }, off = () => {
      glow?.remove?.();
      glow = null;
      if (disc) disc.visible = false;
    };
    add(2, 1, 0.12, { off, can: () => inside() && P.flash && !!K.nearWindow(win), at: () => K.nearWindow(win) && win.p, open: true, *run(forced) {
      if (!K.nearWindow(win)) return;
      const on = yield* K.wait(() => P.flash && K.aim(win.p) > 0.955 && K.dist(win.p) < 6, forced ? 20 : 45, 0.05);
      if (!on && !forced) return;
      yield 0.55;
      const side = K.aim(v.copy(win.p).add(new V(-win.n.z, 0, win.n.x))) > K.aim(win.p) ? -1 : 1;
      snd("tick", win.p, { gain: 0.3 });
      glow = K.light({ pos: win.out.clone(), color: "#eaf1fb", intensity: 0, range: 7.5, halo: 1.5 });
      disc = X.torch();
      if (disc) {
        disc.visible = true;
        disc.rotation.set(0, Math.atan2(-win.n.x, -win.n.z), 0);
      }
      for (let t = 0; t < 2.3; t += 1 / 60) {
        const a = t / 2.3, k = Math.sin(a * Math.PI), s = (a - 0.5) * 2.1 * side;
        v.set(win.out.x - win.n.z * s, win.out.y - 0.12 + 0.07 * Math.sin(a * 7), win.out.z + win.n.x * s);
        const hit = Math.exp(-(((a - 0.5) / 0.2) ** 2));
        if (glow) {
          glow.pos.copy(v);
          glow.intensity = 3 * k + 26 * hit;
        }
        if (disc) {
          disc.position.copy(v);
          disc.scale.setScalar(0.8 + 0.7 * hit);
          disc.material.opacity = Math.min(1, k * 1.6);
        }
        yield 1 / 60;
      }
      off();
      yield 1.2;
      cap("a light, passing the window");
    } });
  }
  {
    const home = /* @__PURE__ */ new Map(), back = () => {
      for (const [o, h] of home) {
        o.position.copy(h.p);
        o.rotation.copy(h.r);
      }
      home.clear();
    };
    add(3, 1, 0.15, { bg: true, off: back, at: () => v.set(-0.6, TOP + 0.6, -1.2), can: () => inside() && P.room !== "kitchen" && !!obj("chair_1"), *run() {
      const hx = -0.675, hz = -2.3, set = [];
      for (let i = 1; i <= 4; i++) {
        const c = obj("chair_" + i);
        if (!c) continue;
        home.set(c, { p: c.position.clone(), r: c.rotation.clone() });
        const a = -0.93 + (i - 1) * 0.62, x = hx + Math.sin(a) * 1.72, z = hz + 0.12 + Math.cos(a) * 1.5;
        c.position.set(x, c.position.y, z);
        c.rotation.set(0, Math.atan2(hx - x, hz - z), 0);
        set.push(c);
      }
      snd("creak", v.set(-0.6, TOP + 0.2, -1), { gain: 0.6 });
      const c0 = new V(-0.6, TOP + 0.6, -1.2);
      let n = 0, t = 0;
      while (t < 900) {
        yield 1 / 30;
        t += 1 / 30;
        if (P.room === "kitchen" && P.y < TOP + 1) for (const c of set) {
          const dx = c.position.x - P.x, dz = c.position.z - P.z, d = Math.hypot(dx, dz);
          if (d < 0.46 && d > 0.01) {
            const k = (0.46 - d) / d;
            c.position.x += dx * k;
            c.position.z += dz * k;
            c.rotation.y += 0.25 * k;
            if (!c.userData.scrape || t - c.userData.scrape > 0.8) {
              c.userData.scrape = t;
              snd("creak", v.set(P.x, TOP + 0.1, P.z), { gain: 0.5, rate: 1.3 });
            }
          }
        }
        if (D.seen(c0, 7)) n += 1 / 30;
        if (n > 0.7 && !level(TOP) && K.far(c0) >= 0 && P.room !== "kitchen") break;
      }
      back();
    } });
  }
  add(4, 1, 0.25, { max: 45, can: () => inside() && P.y < Y3.service - 1 && K.speed() > 0.5, *run(forced) {
    let n = 0, stops = 0, due = [];
    const up = () => v.set(P.x * 0.6, P.y + 3.7, P.z * 0.6).clone(), step = (late) => {
      n++;
      snd("step_wood", up(), { gain: late ? 0.95 : 0.8, rate: 0.84, ref: 2.6 });
    }, off = bus.on("step", () => {
      due.push(0.24);
    });
    let t = 0, idle = 0;
    cap("footsteps above you");
    try {
      while (t < 40 && stops < 2) {
        yield 1 / 30;
        t += 1 / 30;
        for (let i = due.length - 1; i >= 0; i--) if ((due[i] -= 1 / 30) <= 0) {
          due.splice(i, 1);
          step();
        }
        idle = still() ? idle + 1 / 30 : 0;
        if (idle > 0.62 && idle < 0.62 + 1 / 30 + 1e-6 && n > (forced ? 0 : 2)) {
          step(true);
          stops++;
          yield 0.9;
          cap(stops === 1 ? "they stop. One step late" : "one step late again");
        }
      }
    } finally {
      off?.();
    }
  } });
  {
    let path = null, c = null, when = -9;
    const off = () => {
      if (X.made.feet) X.made.feet.visible = false;
    };
    const find = () => {
      if (Math.abs(D.clock - when) < 20 && path && path.room !== P.room) return path;
      when = D.clock;
      path = null;
      const me = K.storey(), rooms = [1, 2, 3, 4].filter((i) => INDOORS[i] !== P.room).sort((a, b) => Math.abs(a - me) - Math.abs(b - me));
      for (const i of rooms) {
        path = wallPath(i);
        if (path) {
          path.room = INDOORS[i];
          c = path.mid;
          break;
        }
      }
      return path;
    };
    add(5, 2, 0.15, { bg: true, off, can: () => inside() && !!find(), at: () => find()?.mid, *run() {
      const p = find();
      if (!p) return;
      X.feet(p.list);
      D.lastPath = p;
      snd("step_water", p.list[p.list.length - 1].p, { gain: 0.3, rate: 0.9 });
      yield* K.left(c, { r: 6, hold: 1 });
      off();
    } });
  }
  function wallPath(i) {
    const ph = ctx.sys.physics, y = TOP + 3.6 * i, hit = { hit: false, dist: 0 }, o = new V(), d = new V(), r0 = 1.15, R = ROOMS.find((r) => r.id === INDOORS[i])?.r || 3;
    if (!ph?.ray) return null;
    const a0 = ctx.rng() * 6.28;
    let best = null;
    for (let k = 0; k < 36; k++) {
      const a = a0 + k * 0.1745, sx = Math.sin(a), sz = -Math.cos(a);
      let lo = 0, h0 = 9;
      d.set(sx, 0, sz);
      for (let h = 2.95; h > 0.1; h -= 0.2) {
        let bad = false;
        for (const e of [-0.13, 0.13]) {
          o.set(sx * r0 - sz * e, y + h, sz * r0 + sx * e);
          ph.ray(o, d, 4, hit);
          const q2 = hit.hit ? hit.dist + r0 : 0;
          if (!lo) lo = q2;
          if (q2 < R - 0.12 || Math.abs(q2 - lo) > 0.07) bad = true;
        }
        if (bad) break;
        h0 = h;
      }
      if (h0 > 1.5) continue;
      const list = [], n = new V(-sx, 0, -sz), side = new V(-sz, 0, sx), up = new V(0, 1, 0), down = new V(0, -1, 0);
      let q = 0, top = 0;
      for (let h = h0 + 0.06; h < 3.05; h += 0.36, q++) {
        const e = q % 2 ? 0.085 : -0.085;
        list.push({ p: new V(sx * lo + side.x * e, y + h, sz * lo + side.z * e), n, t: up });
      }
      const wall = q;
      d.set(0, 1, 0);
      for (let r = lo - 0.24; r > -lo + 0.6; r -= 0.4, q++) {
        const e = q % 2 ? 0.085 : -0.085, x = sx * r + side.x * e, z = sz * r + side.z * e;
        o.set(x, y + 2.3, z);
        ph.ray(o, d, 2, hit);
        if (!hit.hit || hit.dist < 0.85 || top && Math.abs(hit.dist - top) > 0.05) break;
        top = hit.dist;
        list.push({ p: new V(x, y + 2.3 + hit.dist, z), n: down, t: n });
      }
      if (q - wall < 4) continue;
      const c = { list, mid: new V(sx * (lo - 0.2), y + 1.9, sz * (lo - 0.2)), a, lo, wall };
      if (!best || q > best.list.length + 1) best = c;
      if (q > 14) break;
    }
    return best;
  }
  add(8, 1, 0.15, { open: true, at: () => at("tube_" + P.room, P.x * 0.5, P.y + 1.4, P.z * 0.5), can: () => inside(), *run() {
    const p = at("tube_" + P.room, P.x * 0.5, P.y + 1.4, P.z * 0.5);
    ctx.sys.audio?.hush?.(6);
    yield 1.8;
    snd("tube_breath", p, { gain: 1, ref: 2.5 });
    yield 0.5;
    cap("the speaking tube breathes in");
    yield 4;
  } });
  add(10, 2, 0.15, { max: 30, can: () => inside() && K.speed() > 0.5 && !!K.nearWindow(), *run() {
    let n = 0, due = 0;
    const off = bus.on("step", () => {
      due = 0.05;
    });
    try {
      for (let t = 0; t < 26 && n < 11; t += 1 / 30) {
        yield 1 / 30;
        if (due > 0 && (due -= 1 / 30) <= 0) {
          const q = K.nearWindow();
          if (q) {
            n++;
            snd("tick", q.p, { gain: 0.95, rate: 0.78 + 0.05 * (n % 3), ref: 2 });
            if (n === 3) cap("tapping on the glass, in step with you");
          }
        }
      }
      if (n) {
        yield 1.4;
        const q = K.nearWindow();
        if (q && still()) snd("tick", q.p, { gain: 0.95, rate: 0.78, ref: 2 });
      }
    } finally {
      off?.();
    }
  } });
  add(12, 2, 0.05, { once: true, max: 30, can: () => P.stairs, *run(forced) {
    const y0 = P.y;
    yield* K.wait(() => !P.stairs && (forced || Math.abs(P.y - y0) > 0.8), 25, 1 / 30);
    if (P.stairs) return;
    yield 0.12;
    snd("step_stone", v.set(P.x, P.y, P.z), { gain: 1, ref: 2 });
    ctx.sys.player?.view?.land?.(5.5);
    yield 0.8;
    cap("one more stair than there was this morning");
    yield 1;
  } });
  add(13, 2, 0.1, { bg: true, at: () => v.set(0, Y3.watch + 1.6, 0), can: () => P.room !== "watch" && !!K.T?.decal, *run() {
    K.T.decal("eyes_shut", "watch", true);
    const p = at("photo_10", 0, Y3.watch + 1.7, 1.7);
    let n = 0;
    yield* K.wait(() => (n += P.room === "watch" ? 0.1 : 0) > 4, 900);
    yield* K.wait(() => P.room !== "watch" && !level(Y3.watch), 900);
    K.T.decal("eyes_shut", "watch", false);
  }, off: () => K.T?.decal?.("eyes_shut", "watch", false) });
  add(16, 2, 0.1, { max: 40, open: true, at: () => at("radio", -1.9, Y3.radio + 1, -1.5), can: () => ["workshop", "radio", "bunk"].includes(P.room) && !ctx.sys.voice?.busy && tape.take().length > 7, *run() {
    const list = tape.take(), p = at("radio", -1.9, Y3.radio + 1, -1.5), h = snd("static", p, { gain: 0.5, loop: true, ref: 2.4 });
    D.lastTape = list;
    try {
      yield 1.6;
      cap(list.some((s) => /door/.test(s.name)) ? "the radio. Footsteps, and a door" : "the radio. Footsteps");
      let n = 0;
      for (const s of list) {
        yield s.gap;
        snd(s.name, p, { gain: Math.min(1, s.gain * 1.25), rate: 0.93, ref: 2.4 });
        if (++n === Math.ceil(list.length * 0.6)) cap("that was you, a minute ago");
      }
      yield 1.2;
      snd("click", p, { gain: 0.7 });
    } finally {
      h?.stop?.(0.5);
    }
  } });
  add(17, 2, 0.1, { open: true, max: 30, at: () => at("sink_hair", 2.4, 7.88, -2.24), can: () => P.room === "kitchen" && !!obj("sink_hair"), *run() {
    const o = obj("sink_hair"), p = at("sink_hair", 2.4, 7.88, -2.24), y = o.userData.y0 ??= o.position.y;
    snd("mud_suck", p, { gain: 0.5, rate: 0.7, ref: 1.6 });
    yield 1;
    cap("something in the drain");
    o.visible = true;
    for (let t = 0; t < 12; t += 1 / 60) {
      const k = Math.min(1, t / 4.5, (12 - t) / 3.5), e = k * k * (3 - 2 * k);
      o.scale.set(0.45 + 0.55 * e, 0.05 + 1.5 * e, 0.45 + 0.55 * e);
      o.position.y = y - 0.05 * (1 - e) + 4e-3 * Math.sin(t * 2.2) * e;
      if (Math.abs(t - 8.6) < 1 / 120) snd("slosh", p, { gain: 0.45, ref: 1.6 });
      yield 1 / 60;
    }
    o.visible = false;
    snd("drip", p, { gain: 0.5 });
    o.scale.setScalar(1);
    o.position.y = y;
  }, off() {
    const o = obj("sink_hair");
    if (o) {
      o.visible = false;
      o.scale.setScalar(1);
      if (o.userData.y0 !== void 0) o.position.y = o.userData.y0;
    }
  } });
  {
    let own = null;
    const off = () => {
      own?.dispose?.();
      own = null;
    };
    add(20, 2, 0.08, { off, max: 40, can: () => inside() && !P.stairs, *run() {
      const W = ctx.sys.wick, has = W?.pos && W.here !== false && K.dist(W.pos) < 5, p = has ? new V().copy(W.pos) : ahead(1.9);
      if (!p) return;
      const cat = has ? W.cat : own = K.spawn("wick", { pos: p, yaw: Math.atan2(P.x - p.x, -(P.z - p.z)), lod: 0 }), me = new V(), back = new V();
      cat?.play?.("sit");
      const eye = () => me.set(P.x, P.y + 1.5, P.z), hiss = (behind) => {
        if (has) bus.emit("wick:hiss", { behind });
        else cat?.hiss?.();
        snd("cat_hiss", p, { gain: behind ? 0.8 : 0.9, rate: behind ? 0.94 : 1, ref: 2.2 });
      };
      yield* K.wait(() => D.seen(p, 5), 4);
      cat?.look?.(eye());
      yield 0.5;
      hiss(false);
      cap("Wick hisses at you");
      for (let t = 0; t < 2.6; t += 0.1) {
        cat?.look?.(eye());
        yield 0.1;
      }
      back.set(P.x + (P.x - p.x) * 0.9, P.y + 1.75, P.z + (P.z - p.z) * 0.9);
      bus.emit("wick:stare", { s: 6, pos: back.clone() });
      cat?.look?.(back);
      yield 1.4;
      hiss(true);
      cap("then at the space behind you");
      ctx.sys.audio?.hush?.(4);
      for (let t = 0; t < 3; t += 0.1) {
        cat?.look?.(back);
        yield 0.1;
      }
      if (own) {
        yield* K.wait(() => !D.seen(p, 12), 25);
        off();
      }
    } });
  }
  function ahead(r) {
    const ph = ctx.sys.physics, hit = { hit: false, dist: 0 };
    for (const da of [0, 0.5, -0.5, 0.9, -0.9, 1.4, -1.4, 2.2, -2.2]) for (const d of [r, 1.4]) {
      const a = P.yaw + da, x = P.x + Math.sin(a) * d, z = P.z - Math.cos(a) * d, y = ph.groundAt(x, z, P.y + 0.3);
      if (!(Math.abs(y - P.y) < 0.12)) continue;
      ph.ray(v.set(P.x, P.y + 0.35, P.z), new V(Math.sin(a), 0, -Math.cos(a)), d + 0.3, hit);
      if (!hit.hit) return new V(x, y, z);
    }
    return null;
  }
  {
    let on = false;
    const off = () => {
      if (on) K.T?.openWindows?.(0);
      on = false;
    };
    add(21, 2, 0.12, { bg: true, off, can: () => inside() && !!K.T?.openWindows, *run() {
      on = true;
      K.T.openWindows(0.0254);
      snd("wood_knock", v.set(P.x, P.y + 1.5, P.z), { gain: 0.3, rate: 0.8 });
      let h = null, q = null, n = 0, said = false;
      try {
        for (let t = 0; t < 240; t += 0.25) {
          q = K.nearWindow();
          if (q && !h) h = snd("wind_gap", q.p, { gain: 0.3, loop: true, ref: 1.2 });
          if (h && q) h.pos = q.p;
          else if (h && !q) {
            h.stop?.(0.3);
            h = null;
          }
          n = q && D.seen(q.p, 4) ? n + 0.25 : n;
          if (n > 0.75 && !said) {
            said = true;
            cap("the window is open an inch. They all are");
          }
          yield 0.25;
        }
      } finally {
        h?.stop?.(0.6);
      }
      off();
    } });
  }
  {
    let h = null, glow = null;
    const win = { p: new V(), out: new V(), n: new V() }, off = () => {
      h?.dispose?.();
      h = null;
      glow?.remove?.();
      glow = null;
    };
    add(22, 2, 0.05, { once: true, big: true, off, max: 60, at: () => K.nearWindow(win) && win.p, can: () => inside() && P.y > TOP + 3 && !!K.nearWindow(win) && !K.T?.boarded?.(win.room, win.k), *run() {
      if (!K.nearWindow(win)) return;
      const y = win.p.y - 1.52, px = win.p.x + win.n.x * 0.62, pz = win.p.z + win.n.z * 0.62;
      h = K.spawn("climber", { pos: v.set(px, y - 1, pz), yaw: Math.atan2(-win.n.x, win.n.z), lod: 0 });
      h?.play?.("stand", { fade: 0 });
      glow = K.light({ pos: new V(win.p.x - win.n.x * 0.5, win.p.y + 0.1, win.p.z - win.n.z * 0.5), color: "#c9d4d6", intensity: 0, range: 3, halo: 0 });
      D.lastHuman = h;
      const me = new V(), look = () => h?.look?.(me.set(P.x, P.y + 1.6, P.z));
      snd("climb", win.p, { gain: 0.5, rate: 0.8, ref: 2 });
      for (let t = 0; t < 1.8; t += 1 / 60) {
        const k = t / 1.8;
        if (h) h.root.position.y = y - 1 + k * k * (3 - 2 * k);
        if (glow) glow.intensity = 2.2 * k;
        yield 1 / 60;
      }
      look();
      yield* K.wait(() => D.seen(win.p, 7) && K.aim(win.p) > 0.88, 30);
      look();
      yield 0.9;
      h?.play?.("wave", { loop: true, fade: 0.5 });
      yield 1.2;
      cap("it waves");
      for (let t = 0; t < 2.2; t += 0.1) {
        look();
        yield 0.1;
      }
      h?.play?.("stand", { fade: 0.6 });
      yield 1;
      snd("climb", win.p, { gain: 0.4, rate: 0.7, ref: 2 });
      for (let t = 0; t < 2.6; t += 1 / 60) {
        const k = t / 2.6;
        if (h) h.root.position.y = y - 2.1 * k * k;
        if (glow) glow.intensity = 2.2 * (1 - k);
        yield 1 / 60;
      }
      off();
    } });
  }
  {
    let h = null;
    const off = () => {
      h?.dispose?.();
      h = null;
    };
    add(23, 3, 0.06, { once: true, big: true, bg: true, off, at: () => at("bed_5", -2.13, 18.5, 1.55), can: () => P.room !== "bunk" && inside(), *run() {
      const p = at("bed_5", -2.13, 18.5, 1.55), a = Math.atan2(p.x, -p.z), m = ["sailor2", "sailor4", "silas", "keeper"].find((n2) => ctx.sys.humans?.has?.(n2));
      h = m ? K.spawn(m, { pos: p, yaw: a, lod: 0, seed: 23 }) : null;
      h?.pose?.("sit_edge");
      D.lastHuman = h;
      snd("creak", p, { gain: 0.5, rate: 0.8 });
      const head = p.clone();
      head.y += 0.7;
      let n = 0;
      yield* K.wait(() => (n += D.seen(head, 6) && P.room === "bunk" ? 0.05 : 0) > 2.1, 900, 0.05);
      if (n > 2) {
        ctx.sys.player?.blink?.();
        yield 0.1;
      }
      off();
      ctx.sys.audio?.hush?.(5);
      yield 0.9;
      if (n > 2) {
        snd("creak", p, { gain: 0.4 });
        cap("the blanket is still pressed down");
      }
    } });
  }
  add(29, 1, 0.15, { open: true, max: 20, at: () => v.set(0, TOP + 1.05, 3.9), can: () => (P.room === "kitchen" || P.room === "workshop") && S.door.open < 0.1, *run() {
    const p = new V(-0.45, TOP + 1.05, 3.95), q = new V(0, TOP + 1.3, 3.95);
    snd("handle", p, { gain: 0.8, rate: 0.82 });
    K.T?.turnHandle?.(1.9);
    cap("the door handle turns");
    yield 2.6;
    snd("handle", p, { gain: 0.5, rate: 0.9 });
    K.T?.turnHandle?.(0.7);
    yield 2;
    for (let i = 0; i < 2; i++) {
      snd("cloth", q, { gain: 0.5, rate: 0.7 });
      snd("knock_door", q, { gain: 0.2, rate: 0.6 });
      yield 0.62;
    }
    cap("the door is patted, twice");
    yield 1.5;
  } });
  add(33, 4, 0.05, { once: true, bg: true, at: () => at("photo_20", 0.2, 23.06, 1.72), can: () => P.room !== "watch" && !!K.T?.headPhoto, *run() {
    const p = at("photo_20", 0.2, 23.06, 1.72);
    K.T.headPhoto(true);
    const ok = yield* K.wait(() => P.room === "watch" && K.dist(p) < 2.2 && K.aim(p) > 0.93, 900);
    if (ok) {
      yield 1.6;
      cap("the back of your head. Now");
      yield 1;
      snd("puff_out", v.set(P.x - Math.sin(P.yaw) * 0.5, P.y + 1.6, P.z + Math.cos(P.yaw) * 0.5), { gain: 0.35, rate: 0.8, ref: 1 });
      yield* K.wait(() => !D.seen(p, 9), 600);
    }
    K.T.headPhoto(false);
  }, off: () => K.T?.headPhoto?.(false) });
}

// js/scares/events-out.js
var DECK = TOP + 21.6;
var FUNNEL = [PLACES.shed[0] - 1.3, 8.35, PLACES.shed[1] + 1.55];
function outEvents(ctx, D, K, X, add) {
  const { S, P, V, Y: Y3, bus, snd, cap, obj, at, inside } = K, v = new V(), ang = (p) => Math.atan2(p.x, -p.z), high = () => P.room === "lamp" || P.room === "balcony";
  const wave = (x, z) => ctx.sys.ocean?.height?.(x, z) ?? 0, sand = (x, z) => ctx.sys.sand?.inSand?.(x, z) ? ctx.sys.sand.height(x, z) : groundHeight(x, z);
  const spill = (x, y, z, range = 9) => K.light({ pos: new V(x * 0.96, y, z * 0.96), color: "#ffe7bd", intensity: 0, range, halo: 0 });
  add(6, 2, 0.1, { at: () => v.set(PLACES.beach[0], 1, PLACES.beach[1]), can: () => P.room !== "outside" && !S.bodies.some((b) => b.phase === "washing" || b.phase === "ashore" || b.phase === "open" || b.phase === "drag"), *run() {
    const z = 9 + ctx.rng() * 6;
    let a = 30, b = 52;
    for (let i = 0; i < 16; i++) {
      const m = (a + b) / 2;
      if (coast(m, z) > 3.2) a = m;
      else b = m;
    }
    const x = a;
    D.lastShape = { x, y: sand(x, z), z };
    ctx.sys.sand?.effect?.("bodyprint", { x, z, yaw: -1.1, depth: 0.07 });
    for (let i = 0; i < 3; i++) {
      bus.emit("bell", { left: 99, first: i === 0, fake: true });
      if (!i) cap("the beach bell");
      yield 2.6;
    }
    yield 2;
  }, bg: true });
  {
    let bulb = -1, hand = false, on = false;
    const off = () => {
      bulb = -1;
      hand = on = false;
      X.made.print?.removeFromParent?.();
    }, put = (o, r, y, face) => {
      const m = X.print();
      if (!o || !m) return;
      o.add(m);
      m.scale.setScalar(r / 0.07);
      m.position.set(0, y, 0);
      let a = 0;
      if (face) {
        o.updateWorldMatrix(true, false);
        v.set(P.x, P.y + 1.6, P.z);
        o.worldToLocal(v);
        a = Math.atan2(v.x, v.z);
      }
      m.rotation.set(0, a, 0);
    };
    const may = () => {
      const e = D.event(7);
      return !!e && !on && (e.armed || D.tonight.includes(7) && !D.played.has(7) && D.calm);
    };
    bus.on("interact:start", ({ id } = {}) => {
      if (id !== "lamp.bulb" || !may()) return;
      hand = true;
      D.event(7).armed = false;
      D.play(D.event(7), true);
    });
    bus.on("interact:stop", ({ id } = {}) => {
      if (id === "lamp.bulb") hand = false;
    });
    bus.on("bulb:in", (d) => {
      bulb = d?.i ?? 0;
      if (may()) {
        D.event(7).armed = false;
        D.play(D.event(7), true);
      }
    });
    add(7, 1, 0.08, { bg: true, off, open: true, at: () => v.set(0, LAMP_Y, 0), live() {
    }, *run() {
      on = true;
      if (!hand && bulb < 0) {
        bulb = 0;
        D.event(7).armed = true;
      }
      if (hand) {
        put(ctx.sys.body?.items?.get?.("bulb"), 0.0552, 0.135, false);
        yield 1.2;
        cap("a fingerprint on the new bulb");
        yield* K.wait(() => bulb >= 0 || !hand, 12, 0.05);
        hand = false;
        if (bulb < 0) {
          on = false;
          X.made.print?.removeFromParent?.();
          return;
        }
      } else {
        yield 0.6;
        cap("a fingerprint on the new bulb");
      }
      const o = obj("lamp_bulb_" + (bulb + 1)), p = new V(0, LAMP_Y, 0);
      put(o, bulb ? 0.059 : 0.073, bulb ? 0.17 : 0.215, true);
      o?.getWorldPosition(p);
      bulb = -1;
      yield 1.2;
      snd("wipe", p, { gain: 0.5, ref: 1.5 });
      yield 1.2;
      cap("it does not wipe off. It is on the inside");
      yield* K.wait(() => !high(), 400);
      off();
    } });
  }
  {
    let glow = null;
    const off = () => {
      D.heads.hide();
      glow?.remove?.();
      glow = null;
    }, near = () => high() || P.room === "outside" && Math.abs(coast(P.x, P.z)) < 16;
    add(9, 1, 0.2, { bg: true, off, can: () => S.lamp.on && S.lamp.level > 0.1 && near() && !D.heads.on && !!water(), *run(forced) {
      const w0 = water();
      if (!w0) return;
      const a = w0.a, sx = Math.sin(a), sz = -Math.cos(a);
      D.lastHeads = [];
      glow = spill(0, 2, 0, high() ? 15 : 10);
      for (const far of high() ? [40, 27, 15, 6] : [44, 24, 11, 4.5]) {
        const x = w0.x + sx * far, z = w0.z + sz * far, q = { x, y: 0.2, z };
        D.heads.at(x, z, Math.atan2(P.x - x, -(P.z - z)));
        D.lastHeads.push({ x: +x.toFixed(1), z: +z.toFixed(1), far: +Math.hypot(x - P.x, z - P.z).toFixed(1) });
        const t0 = D.clock;
        if (glow) {
          const k = high() ? 0.012 : 0.05;
          glow.pos.set(x + (P.x - x) * k, high() ? 3.4 : 2.6, z + (P.z - z) * k);
        }
        ;
        const swept = () => {
          if (glow) {
            let d = ang(q) - S.lamp.beam.yaw;
            d = Math.atan2(Math.sin(d), Math.cos(d));
            glow.intensity = S.lamp.on ? (high() ? 170 : 46) * S.lamp.level * Math.exp(-((d / 0.16) ** 2)) : 0;
          }
          return K.lit(q, 0.1);
        };
        const ok = yield* K.wait(swept, 75, 1 / 30);
        if (!ok && !forced) break;
        yield* K.wait(() => {
          swept();
          return !K.lit(q, 0.3) && D.clock - t0 > 1.5;
        }, 30, 1 / 30);
      }
      off();
    } });
  }
  function water() {
    const up = high(), x0 = up ? 0 : P.x, z0 = up ? 0 : P.z;
    for (const da of up ? [0.42, -0.42, 0.6, -0.6] : [0, 0.3, -0.3]) {
      const a = up && Math.abs(Math.sin((P.yaw - ang(P)) / 2)) > 0.25 ? P.yaw + (da - 0.42 * Math.sign(da)) : P.yaw + da, sx = Math.sin(a), sz = -Math.cos(a);
      for (let r = up ? 20 : 0.5; r < 110; r += 0.5) {
        const x = x0 + sx * r, z = z0 + sz * r;
        if (coast(x, z) < -1) {
          let free = true;
          for (let k = 5; k < 46; k += 3) if (coast(x + sx * k, z + sz * k) > -0.5) free = false;
          if (free) return { x, z, a };
          break;
        }
      }
    }
    return null;
  }
  {
    let on = false;
    const off = () => {
      if (on && S.mode !== "dawn") ctx.sys.places?.show?.("patience", false);
      on = false;
    };
    add(14, 2, 0.06, { once: true, bg: true, off, at: () => v.set(-6, 1, 50.6), live() {
      if (S.clock.h >= 5 && S.clock.h < 5.5 && D.calm && !(P.room === "outside" && D.seen(v.set(-6, 1, 50.6), 70))) D.play(D.event(14));
    }, *run() {
      const pl = ctx.sys.places, B = new V(-6, 0.8, 50.6);
      if (!pl?.object?.("patience")) return;
      on = true;
      pl.show("patience", true);
      let t = 0, tick = 2, said = false;
      snd("boat_creak", B, { gain: 0.6, ref: 8 });
      while (S.mode === "night" && (S.clock.h < 6.1 || K.far(B) < 40 && P.room === "outside")) {
        yield 1 / 30;
        t += 1 / 30;
        const y = wave(B.x, B.z), dz = wave(B.x, B.z + 2) - wave(B.x, B.z - 2);
        pl.place("patience", B.x, y * 0.8 + 0.02 * Math.sin(t * 0.9), B.z, 0, 0.025 * Math.sin(t * 0.7) + (wave(B.x + 1, B.z) - wave(B.x - 1, B.z)) * 0.25 + dz * 0);
        tick -= 1 / 30;
        const d = K.far(B);
        if (tick <= 0) {
          tick = 1.6 + 2.4 * Math.abs(Math.sin(t * 1.7)) + t * 0.01;
          if (d < 14) snd("tick", v.set(B.x, 1, B.z + 1.6), { gain: 0.7, rate: 1.35, ref: 1.4 });
        }
        if (!said && d < 5.5) {
          said = true;
          cap("nobody in the Patience. The engine is still warm");
        }
      }
      off();
    } });
  }
  {
    let h = null;
    const off = () => {
      h?.dispose?.();
      h = null;
    };
    add(15, 2, 0.08, { big: true, bg: true, off, open: true, at: () => v.set(0, DECK + 1.4, 0), can: () => P.room === "outside" && Math.hypot(P.x, P.z) > 16 && Math.hypot(P.x, P.z) < 62 && S.lamp.on, *run() {
      const a = ang(P) + 0.34, p = new V(Math.sin(a) * 2.02, DECK, -Math.cos(a) * 2.02);
      h = K.spawn("keeper", { pos: p, yaw: a - 1.2, lod: 0, seed: 7 });
      h?.play?.("work_bench", { loop: true });
      D.lastHuman = h;
      D.lastPlace = p.clone();
      const e = p.clone();
      e.y += 1.3;
      let n = 0, said = false;
      yield* K.wait(() => {
        n += D.seen(e, 75) && K.aim(e) > 0.9 ? 0.1 : 0;
        if (n > 2.5 && !said) {
          said = true;
          cap("somebody is working in the lamp room");
        }
        return Math.hypot(P.x, P.z) < 10 || P.room !== "outside" || n > 14 && !D.seen(e, 90);
      }, 300);
      off();
    } });
  }
  add(19, 2, 0.06, { once: true, bg: true, at: () => v.set(...FUNNEL), can: () => P.room !== "shed", *run() {
    const t = X.tooth(), p = new V(...FUNNEL);
    if (t) {
      t.position.set(p.x + 0.012, p.y - 0.035, p.z - 0.01);
      t.rotation.set(1.25, 0.6, 0.35);
      t.visible = true;
    }
    let n = 0;
    yield* K.wait(() => (n += P.room === "shed" && K.dist(p) < 1.9 && K.aim(p) > 0.9 ? 0.1 : 0) > 0.7, 1200);
    if (n > 0.6) {
      cap("a tooth, in the funnel");
      yield 2.8;
      cap("it is too big");
    }
    yield* K.wait(() => P.room !== "shed" && K.far(p) > 6, 1200);
    if (t) t.visible = false;
  }, off() {
    const t = X.made.tooth;
    if (t) t.visible = false;
  } });
  add(24, 2, 0.15, { max: 14, can: () => !ctx.sys.audio?.hushed?.(), *run() {
    ctx.sys.audio?.hush?.(9);
    yield 1.6;
    cap("the sea has stopped");
    yield 7.4;
    cap("the sea again");
    yield 1;
  } });
  {
    const off = () => {
      const f = obj("stair_fish");
      if (f?.visible) K.T.decal("fish", "stair", false);
    };
    add(26, 3, 0.07, { once: true, bg: true, off, at: () => v.set(0, TOP + 3.6 * Math.max(0, K.storey() - 1) + 1.6, 0), can: () => inside() && !P.stairs && K.storey() > 0 && K.storey() < 6 && !!K.T?.decal, *run() {
      const i = K.storey() - 1, y = TOP + 3.6 * i;
      K.T.decal("fish", "stair", true);
      const f = obj("stair_fish"), p = new V(0, y + 1.2, 0);
      D.lastFish = { i, y };
      snd("slosh", p, { gain: 0.6, ref: 2 });
      yield 0.6;
      cap("something wet on the stairs, below");
      const sy = f ? f.scale.y : 1, x0 = f ? f.position.x : 0;
      let n = 0, t = 0, flap = 1.5;
      while (t < 420) {
        yield 1 / 30;
        t += 1 / 30;
        const by = Math.abs(P.y - y) < 4.2;
        if (f) f.scale.y = sy * (1 + 0.03 * Math.sin(t * 3.1));
        flap -= 1 / 30;
        if (flap <= 0 && by) {
          flap = 0.7 + 1.9 * Math.abs(Math.sin(t * 5.3));
          v.set(Math.sin(t * 7) * 2.6, y + 1.8 + Math.sin(t * 3) * 1.3, Math.cos(t * 7) * 2.6);
          snd("splash_small", v, { gain: 0.16, rate: 1.5, ref: 1.2 });
          if (f) {
            f.position.x = x0 + 6e-3;
            yield 1 / 30;
            f.position.x = x0;
          }
        }
        if (by && P.stairs) n += 1 / 30;
        if (n > 1.5 && !by || t > 150 && !by) break;
      }
      off();
    } });
  }
  {
    let h = null, glow = null;
    const off = () => {
      h?.dispose?.();
      h = null;
      glow?.remove?.();
      glow = null;
    };
    add(27, 1, 0.06, { once: true, big: true, bg: true, off, can: () => S.lamp.on && S.lamp.level > 0.3 && (high() || P.y > Y3.watch - 1 && inside()) && S.weather.fog < 0.45, *run(forced) {
      let b = P.yaw, r = 30;
      if (!high()) {
        const q2 = K.nearWindow();
        if (q2) b = Math.atan2(q2.n.x, -q2.n.z);
      }
      let found = false;
      const out = high() && Math.abs(Math.sin((b - ang(P)) / 2)) < 0.15;
      for (const da of out ? [0.36, -0.36, 0.6, -0.6, 0.9, -0.9, 1.3, -1.3] : [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.2, -1.2]) {
        const a = b + da;
        r = 24;
        while (r < 120 && coast(Math.sin(a) * r, -Math.cos(a) * r) > -2) r++;
        if (r < 76) {
          b = a;
          found = true;
          break;
        }
      }
      if (!found) return;
      const far = Math.max(r + 22, 78), x = Math.sin(b) * far, z = -Math.cos(b) * far, q = { x, y: 1, z };
      h = K.spawn("keeper", { pos: v.set(x, 0.02, z), yaw: Math.atan2(-x, z), lod: 1, seed: 27 });
      h?.pose?.("stand");
      D.lastHuman = h;
      D.lastPlace = new V(x, 0, z);
      glow = spill(x, 5, z, 16);
      if (glow) {
        glow.pos.set(x * 0.94, 5.5, z * 0.94);
      }
      let n = 0;
      for (let t = 0; t < 130; t += 1 / 30) {
        yield 1 / 30;
        if (h) h.root.position.y = 0.03;
        let d = ang(q) - S.lamp.beam.yaw;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        const k = S.lamp.on ? S.lamp.level * Math.exp(-((d / 0.17) ** 2)) : 0;
        if (glow) glow.intensity = 420 * k;
        if (k > 0.4) n += D.seen(q, 200) ? 1 / 30 : 0;
        if (n > 0.25 && k < 0.03) break;
      }
      if (n > 0.25) {
        off();
        yield 1;
        cap("there was somebody standing on the water");
      } else off();
    } });
  }
  add(30, 3, 0.03, { once: true, big: true, bg: true, can: () => (P.room === "outside" || P.room === "balcony") && S.weather.cloud < 0.6 && S.weather.fog < 0.4 && !!ctx.sys.sky?.moonBlink, *run() {
    const M = S.env.moonDir, x = M[0], y = M[1], z = M[2], off = () => M[0] * x + M[1] * y + M[2] * z < 0.85, sees = () => {
      K.dir(v);
      return v.x * M[0] + v.y * M[1] + v.z * M[2] > 0.62;
    };
    ctx.sys.sky.moonBlink();
    if (!(yield* K.wait(() => off() && sees(), 130))) return;
    yield 4.6;
    if (sees()) cap("the moon is in the wrong place");
    yield* K.wait(() => !off(), 80);
  } });
}

// js/scares/events-body.js
import * as THREE2 from "three";
var BH = PLACES.boathouse;
function bodyEvents(ctx, D, K, X, add) {
  const { S, P, V, Y: Y3, bus, snd, cap, at, inside } = K, v = new V(), slab = { x: 0, y: 0, z: 0, yaw: 0 }, B = () => ctx.sys.bodies, away = () => P.room !== "boathouse" && Math.hypot(P.x - BH[0], P.z - BH[1]) > 9, mid = () => v.set(BH[0], BH[2] + 1.2, BH[1]);
  const gone = (p, n = 1200) => K.wait(() => away() && !D.seen(p, 30), n), inBH = () => P.room === "boathouse";
  {
    const off = () => {
      const h = X.made.hand;
      if (h) h.visible = false;
    };
    add(11, 2, 0.1, { bg: true, off, at: mid, can: () => away() && !!B()?.holdTag && S.run.stored.some((s) => s.logged && !s.gone && s.n), *run() {
      B().holdTag();
      let s = null;
      for (let i = S.run.stored.length - 1; i >= 0 && !s; i--) {
        const q = S.run.stored[i];
        if (q.logged && !q.gone && q.n) s = q;
      }
      if (!s) return;
      B().house.at(s.slab, slab);
      const c = Math.cos(slab.yaw), n = Math.sin(slab.yaw), to = (x, y, z, o) => o.set(slab.x + x * c - z * n, slab.y + y, slab.z + x * n + z * c), h = X.hand(), p = to(-0.05, 0.27, -0.19, new V());
      if (h) {
        const w = to(-0.17, 0.262, -0.11, new V()), f = p.clone().sub(w).normalize(), down = new V(0, -1, 0);
        down.addScaledVector(f, -down.dot(f)).normalize();
        handTurn("R", f, down, h.quaternion);
        h.position.copy(w);
        h.visible = true;
      }
      D.lastPlace = p;
      snd("sheet", p, { gain: 0.4, rate: 0.8, ref: 2 });
      let t = 0;
      yield* K.wait(() => (t += inBH() && D.seen(p, 4) && K.dist(p) < 3.2 ? 0.1 : 0) > 0.8, 1500);
      if (t > 0.7) cap("he is holding the label you wrote");
      yield* K.wait(() => S.mode !== "night", 4e3, 0.5);
    } });
  }
  {
    const M = () => X.mirror(new V(BH[0] - 4.74, BH[2] + 1.62, BH[1] + 0.9), new V(1, 0, 0)), off = () => {
      const m = X.made.mirror;
      if (m) m.userData.sheet.visible = false;
    };
    D.hangMirror = () => K.draw && M();
    add(18, 2, 0.07, { bg: true, off, at: () => v.set(BH[0] - 4.7, BH[2] + 1.6, BH[1] + 0.9), can: away, *run() {
      const m = M(), p = new V(BH[0] - 4.7, BH[2] + 1.6, BH[1] + 0.9);
      if (m) m.userData.sheet.visible = true;
      D.lastPlace = p;
      let t = 0;
      yield* K.wait(() => (t += inBH() && D.seen(p, 6) ? 0.1 : 0) > 0.9, 1500);
      if (t > 0.8) {
        cap("somebody has covered the mirror for you");
        snd("cloth", p, { gain: 0.3, rate: 0.7 });
      }
      yield* gone(p);
      off();
    } });
  }
  {
    const WORDS = ["Quiet. Sea flat. I have let them in. They were cold.", "Lamp burning. He came back for his coat and I gave it to him.", "Nothing to report. We have all sat down together."], N2 = ["ten", "eleven", "twelve", "one", "two", "three", "four", "five", "six", "seven", "eight"];
    add(25, 2, 0.08, { can: () => S.clock.h < 7.5, *run() {
      const h = Math.ceil(S.clock.h + 0.6), n = N2[h], t = `${n[0].toUpperCase() + n.slice(1)} o’clock. ${WORDS[(S.run.night + h) % WORDS.length]}`;
      (S.run.log ||= []).push(t);
      D.lastLog = { h, text: t };
      const p = at("desk", -0.6, Y3.watch + 0.9, -1.9);
      snd("pen", p, { gain: 0.9, ref: 3 });
      yield 1;
      if (inside() && Math.abs(P.y - Y3.watch) < 5) cap("a pen, writing");
      else {
        yield 1;
        snd("page", P.room === "outside" ? null : v.set(P.x, P.y + 3, P.z), { gain: 0.35 });
        cap("there is a new line in your log");
      }
      yield 2;
    } });
  }
  add(28, 3, 0.08, { max: 60, open: true, at: () => at("knock", -0.6, 6.1, -2.2), can: () => inside() && P.y < Y3.watch && !ctx.sys.voice?.busy && S.door && (K.T?.doorOpen?.("trapdoor") ?? 0) < 0.1, *run() {
    const p = at("knock", -0.6, 6.1, -2.2), hatch = () => P.room === "kitchen" && Math.hypot(P.x + 0.675, P.z + 2.3) < 1.5;
    D.said = [];
    for (const id of ["copy.help1", "copy.help2", "copy.help3"]) {
      if (hatch() && id !== "copy.help1") break;
      D.said.push(id);
      yield ctx.sys.voice?.say?.(id, { pos: p.clone() }) ?? 2;
      yield 2.2;
    }
    if (hatch()) {
      ctx.sys.audio?.hush?.(5);
      yield 1.5;
    }
    yield 0.5;
  } });
  add(31, 3, 0.08, { bg: true, at: mid, can: () => away() && !!B()?.sheet && S.run.stored.some((s) => !s.gone), *run() {
    B().sheet("clean");
    S.run.flags.cleanSheets = S.run.night;
    let t = 0;
    const p = new V(BH[0], BH[2] + 1, BH[1] - 2);
    yield* K.wait(() => (t += inBH() ? 0.1 : 0) > 1.6, 1500);
    if (t > 1.5) cap("somebody has put clean sheets on them");
  } });
  {
    let held = false;
    const off = () => {
      if (held) ctx.sys.body?.heldHand?.(false);
      held = false;
    };
    add(32, 2, 0.04, { once: true, big: true, off, max: 40, can: () => P.stairs && inside() && !P.carry && !P.hurtHand && P.room !== "kitchen", *run(forced) {
      const was = P.flash;
      if (P.flash) {
        P.flash = false;
        snd("click", null, { gain: 0.5 });
      }
      K.T?.dim?.(0.06, 30);
      yield 1.3;
      held = true;
      ctx.sys.body?.heldHand?.(true);
      snd("wipe", v.set(P.x, P.y + 0.8, P.z), { gain: 0.5, rate: 0.7, ref: 1 });
      snd("drip", v.set(P.x, P.y + 0.1, P.z), { gain: 0.5, ref: 1 });
      cap("a wet hand slides into yours");
      ctx.sys.audio?.hush?.(7);
      const r0 = P.room, y0 = P.y;
      let t = 0;
      yield* K.wait(() => {
        t += 0.05;
        return !P.stairs && t > 1 && !forced || P.flash || P.room !== r0 || Math.abs(P.y - y0) > 3.2 || P.caught > 0;
      }, 26, 0.05);
      off();
      K.T?.dim?.(1, 0.1);
      snd("drip", v.set(P.x, P.y + 0.1, P.z), { gain: 0.5, ref: 1 });
      yield 0.7;
      cap("it lets go");
      if (was && !P.flash && !P.noLight) {
        yield 0.8;
        P.flash = true;
        snd("click", null, { gain: 0.5 });
      }
      yield 1;
    } });
  }
  {
    let on = false;
    const off = () => {
      on = false;
      const f = X.made.fog;
      if (f) f.visible = false;
    };
    bus.on("interact:start", ({ id } = {}) => {
      const e = D.event(34);
      if (id !== "body.mirror" || !e || D.played.has(34) && !e.armed || !(e.armed || D.tonight.includes(34))) return;
      e.armed = false;
      on = true;
      D.play(e, true);
    });
    add(34, 2, 0.05, { bg: true, off, live() {
    }, *run() {
      if (!on) {
        D.event(34).armed = true;
        return;
      }
      const m = ctx.sys.body?.items?.get?.("mirror"), f = X.fog(0.19, 0.26);
      if (f && m) {
        m.add(f);
        f.position.set(0, 0.15, -95e-4);
        f.rotation.set(0, Math.PI, 0);
        f.visible = true;
        f.material.opacity = 0.92;
      }
      cap("the glass is fogged. It is not near him yet");
      snd("puff_out", null, { gain: 0.3, rate: 0.8 });
      yield* K.wait(() => !ctx.sys.interact?.holding, 6, 0.05);
      for (let t = 0; t < 1.6; t += 1 / 30) {
        if (f) f.material.opacity = 0.92 * (1 - t / 1.6);
        yield 1 / 30;
      }
      off();
    } });
  }
  {
    let dress = function(h, date) {
      const c = h.bones?.chest, r = h.bones?.handR;
      if (!c || !K.draw) return;
      const t = X.tag(["KEEPER", date]);
      t.position.set(0.115, 0.03, -0.165);
      t.rotation.set(0, Math.PI - 0.25, 0.12);
      c.add(t);
      bits.push(t);
      const g = ctx.sys.body?.items?.get?.("flashlight");
      if (g && r) {
        const f = new THREE2.Group();
        for (const k of g.children) if (!k.userData.light) f.add(k.clone(true));
        f.position.set(0.028, -0.085, -0.01);
        f.rotation.set(0, 0, 0);
        f.rotation.order = "YXZ";
        f.rotation.x = Math.PI / 2;
        f.visible = true;
        r.add(f);
        bits.push(f);
      }
    };
    let b = null, bits = [];
    const MONTH = (n) => `${4 + n + 1} November 2022`, off = () => {
      for (const o of bits) o.removeFromParent();
      bits = [];
    };
    bus.on("body:spawn", (d) => {
      const e = D.event(35), q = d?.body;
      if (!e || !q || D.played.has(35) && !e.armed || !(e.armed || D.tonight.includes(35)) || q.kind !== "dead" || q.extra || q.calm || q.who === 13 || q.who === 12 || q.tape) return;
      e.armed = false;
      b = q;
      D.play(e, true);
    });
    bus.on("body:stored", (d) => {
      if (!b || d?.body !== b) return;
      const L = S.run.laid, i = L.indexOf(0);
      if (i >= 0) L.splice(i, 1);
      const s = S.run.stored.find((x) => x.body === b.id);
      if (s) s.keeper = true;
    });
    add(35, 2, 0, { once: true, big: true, bg: true, rare: "body35", off, live() {
    }, *run() {
      if (!b) {
        D.event(35).armed = true;
        B()?.spawn?.(null, "dead", { z: 12 });
        return;
      }
      const q = b, U = S.run.used || [], i = U.indexOf(q.who);
      if (i >= 0) U.splice(i, 1);
      q.who = 0;
      q.name = "KEEPER";
      q.model = "keeper";
      q.tagged = true;
      q.face = "down";
      D.lastBody = q;
      const date = MONTH(S.run.night);
      const open = (dt) => q.rolled;
      let h = null, said = 0;
      while (S.bodies.includes(q) && q.phase !== "slab" && q.phase !== "logged" && q.phase !== "lost") {
        const n = B().humanOf(q);
        if (n && n !== h) {
          h = n;
          off();
          dress(h, date);
        }
        const d = Math.hypot(q.x - P.x, q.z - P.z);
        if (!said && d < 4 && q.phase !== "washing") {
          said = 1;
          yield 0.6;
          cap("a yellow coat. A black flashlight");
        }
        if (said === 1 && open()) {
          said = 2;
          yield 2.9;
          cap(`the tag says KEEPER, ${date}`);
          ctx.sys.audio?.hush?.(8);
        }
        yield 0.2;
      }
      off();
      b = null;
      const s = S.run.stored.find((x) => x.body === q.id);
      if (s) {
        yield* gone(mid().clone(), 2e3);
        s.gone = true;
      }
    } });
    D.dress = (h, t) => dress(h, t || MONTH(S.run.night));
  }
  {
    let heard = null;
    bus.on("knock", (d) => {
      const e = D.event(36);
      if (!e || !d || d.n !== 3 || d.of !== 3 || D.played.has(36) && !e.armed || !(e.armed || D.tonight.includes(36))) return;
      e.armed = false;
      heard = true;
      D.play(e, true);
    });
    add(36, 1, 0, { once: true, rare: "four", max: 12, live() {
    }, *run() {
      const p = at("trapdoor", -0.675, TOP - 0.05, -2.3), knock = (i) => snd("knock_cellar" + ((i - 1) % 3 + 1), p, { gain: 1.1, ref: 6, rate: 1 });
      if (!heard) {
        for (let i = 1; i < 4; i++) {
          knock(i);
          bus.emit("knock", { n: i, of: 4 });
          if (i === 1) cap("three knocks, below");
          yield 1.7;
        }
      } else yield 1.7;
      heard = null;
      knock(1);
      bus.emit("knock", { n: 4, of: 4 });
      yield 0.7;
      cap("a fourth knock");
      ctx.sys.audio?.hush?.(6);
      yield 3;
    } });
  }
}

// js/scares/events.js
function makeEvents(ctx, D) {
  const E = [], K = D.kit = makeKit(ctx, D), X = D.props = makeProps(ctx), add = (n, from, chance, e) => {
    E.push({ n, from, chance, once: false, big: false, ...e });
  };
  houseEvents(ctx, D, K, X, add);
  outEvents(ctx, D, K, X, add);
  bodyEvents(ctx, D, K, X, add);
  E.sort((a, b) => a.n - b.n);
  E.tick = () => X.tape.door(ctx.state.door.open);
  return E;
}

// js/scares/heads.js
import * as THREE3 from "three";
var MEN = ["sailor2", "sailor4", "sailor1", "climber", "keeper"];
function makeHeads(ctx) {
  let mesh = null, man = null, ring = null, tall = 1.55, list = [], on = false, t = 0;
  const m = new THREE3.Matrix4(), q = new THREE3.Quaternion(), e = new THREE3.Euler(0, 0, 0, "YXZ"), p = new THREE3.Vector3(), s = new THREE3.Vector3(), MAX = 64, step = (a, b, x) => {
    x = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
  function finish(pos, col, idx) {
    const g = new THREE3.BufferGeometry();
    g.setAttribute("position", new THREE3.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE3.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  function cut() {
    for (const name of MEN) {
      const h = ctx.sys.humans?.spawn?.(name, { lod: 1 });
      if (!h) continue;
      h.play?.("stand", { fade: 0 });
      h.update?.(0, 0);
      h.root.updateWorldMatrix(true, true);
      const inv = h.root.matrixWorld.clone().invert(), hp = new THREE3.Vector3(0, 1.5, 0), v = new THREE3.Vector3(), pos = [], col2 = [], idx = [], seen = /* @__PURE__ */ new Map();
      if (h.bones?.head) h.bones.head.getWorldPosition(hp);
      hp.applyMatrix4(inv);
      h.root.traverse((o) => {
        if (!o.isSkinnedMesh || o.name !== "L1_skin") return;
        const I = o.geometry.index, tri = [];
        for (let i = 0; i < I.count; i++) {
          const k = I.getX(i);
          o.getVertexPosition(k, v);
          v.applyMatrix4(o.matrixWorld).applyMatrix4(inv);
          tri.push(v.x - hp.x, v.y - hp.y, v.z - hp.z);
          if (i % 3 < 2) continue;
          if (Math.min(tri[1], tri[4], tri[7]) > -0.2 && Math.max(Math.abs(tri[0]), Math.abs(tri[3]), Math.abs(tri[6])) < 0.2) for (let c = 0; c < 9; c += 3) {
            const x = tri[c], y = tri[c + 1], z = tri[c + 2], key = Math.round(x * 2e3) + "," + Math.round(y * 2e3) + "," + Math.round(z * 2e3);
            let n = seen.get(key);
            if (n === void 0) {
              seen.set(key, n = pos.length / 3);
              pos.push(x, y, z);
              const w = 0.36 * (1 - 0.93 * step(-0.02, 0.03, y - 0.135 + Math.max(0, z + 0.02) * 1.1));
              col2.push(w * 0.86, w, w * 0.96);
            }
            idx.push(n);
          }
          tri.length = 0;
        }
      });
      h.dispose?.();
      if (idx.length > 300) return finish(pos, col2, idx);
    }
    const g = new THREE3.SphereGeometry(0.1, 20, 16), a = g.attributes.position, col = [];
    for (let i = 0; i < a.count; i++) {
      let x = a.getX(i) / 0.1, y = a.getY(i) / 0.1, z = a.getZ(i) / 0.1;
      const jaw = Math.max(0, -y);
      x *= 0.78 - jaw * 0.22;
      y *= 1.28;
      a.setXYZ(i, x * 0.1, y * 0.1 + 0.06, z * 0.1);
      const c = y > 0.55 || z > 0.3 ? 0.03 : 0.36;
      col.push(c * 0.86, c, c * 0.96);
    }
    g.setAttribute("color", new THREE3.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }
  function rings() {
    const n = 128, d = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n * 2 - 1, v = (y + 0.5) / n * 2 - 1, r = Math.hypot(u, v), a = Math.atan2(v, u), w = r + 0.02 * Math.sin(a * 5 + r * 9) + 0.012 * Math.sin(a * 13 + 2), b = 0.55 + 0.45 * Math.sin(a * 7 + w * 20) * Math.sin(a * 3 + 1), k = (Math.exp(-(((w - 0.2) / 0.05) ** 2)) + 0.75 * Math.exp(-(((w - 0.47) / 0.04) ** 2)) * b + 0.5 * Math.exp(-(((w - 0.76) / 0.045) ** 2)) * b) * step(1, 0.8, r), i = (y * n + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = 255;
      d[i + 3] = 255 * Math.min(1, k);
    }
    const tx = new THREE3.DataTexture(d, n, n);
    tx.minFilter = tx.magFilter = THREE3.LinearFilter;
    tx.needsUpdate = true;
    const g = new THREE3.PlaneGeometry(4.4, 4.4, 7, 7).rotateX(-Math.PI / 2), o = new THREE3.Mesh(g, new THREE3.MeshStandardMaterial({ map: tx, color: 12766664, roughness: 0.9, metalness: 0, transparent: true, depthWrite: false, opacity: 0.7, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    o.frustumCulled = false;
    o.name = "rings in the water";
    o.renderOrder = 3;
    ctx.scene.add(o);
    return o;
  }
  const gone = () => {
    man?.dispose?.();
    man = null;
    if (ring) ring.visible = false;
  };
  return {
    get on() {
      return on;
    },
    get man() {
      return man;
    },
    list,
    show({ n = 46, near = 9, far = 62, angle = null, spread = Math.PI } = {}) {
      on = true;
      t = 0;
      gone();
      list.length = 0;
      for (let i = 0, k = 0; i < n && k < 900; k++) {
        const a = (angle ?? 0) + (angle == null ? ctx.rng() * 6.283 : (ctx.rng() - 0.5) * 2 * spread);
        let r = 30;
        while (r < 120 && coast(Math.sin(a) * r, -Math.cos(a) * r) > 0) r += 1;
        r += near + (far - near) * Math.sqrt(ctx.rng());
        const x = Math.sin(a) * r, z = -Math.cos(a) * r;
        if (list.some((h) => (h.x - x) ** 2 + (h.z - z) ** 2 < 4)) continue;
        list.push({ x, z, yaw: Math.atan2(-x, z) + (ctx.rng() - 0.5) * 0.12, k: ctx.rng(), dip: 0 });
        i++;
      }
      if (ctx.renderer && !mesh) {
        mesh = new THREE3.InstancedMesh(cut(), new THREE3.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0 }), MAX);
        mesh.frustumCulled = false;
        mesh.name = "heads";
        ctx.scene.add(mesh);
      }
      if (mesh) {
        mesh.visible = true;
        mesh.count = Math.min(MAX, list.length);
      }
      return list;
    },
    at(x, z, yaw) {
      on = true;
      list.length = 0;
      list.push({ x, z, yaw: yaw ?? Math.atan2(-x, z), k: 0.5, dip: 0 });
      if (mesh) mesh.visible = false;
      if (ctx.renderer && !man) {
        const n = MEN.find((k) => ctx.sys.humans?.has?.(k));
        man = n ? ctx.sys.humans.spawn(n, { lod: 0, skin: "dead", breath: 0, sway: 0.1, blinks: 0 }) : null;
        if (man) {
          man.play?.("stand", { fade: 0 });
          man.update?.(0, 0);
          man.root.updateWorldMatrix(true, true);
          tall = man.bones?.head ? man.bones.head.getWorldPosition(p).y - man.root.position.y : 1.55;
        }
      }
      if (man) {
        man.yaw = list[0].yaw;
        man.root.rotation.y = -man.yaw;
        man.root.position.set(x, -tall, z);
        man.was?.copy?.(man.root.position);
        man.root.visible = true;
        ring ||= rings();
        ring.position.set(x, 0, z);
        ring.visible = true;
      }
      return list[0];
    },
    hide() {
      on = false;
      list.length = 0;
      gone();
      if (mesh) mesh.visible = false;
    },
    update(dt) {
      if (!on) return;
      t += dt;
      if (man) {
        const h = list[0], y = ctx.sys.ocean?.height?.(h.x, h.z) ?? 0;
        man.root.position.set(h.x, y - tall + 0.075 + Math.sin(t * 0.7) * 0.012, h.z);
        const a = ring.geometry.attributes.position, k = 0.86 + 0.14 * Math.sin(t * 0.55);
        ring.scale.set(k, 1, k);
        ring.material.opacity = 0.62 + 0.14 * Math.sin(t * 0.55 + 2);
        for (let i = 0; i < a.count; i++) a.setY(i, (ctx.sys.ocean?.height?.(h.x + a.getX(i) * k, h.z + a.getZ(i) * k) ?? 0) + 0.035);
        a.needsUpdate = true;
        return;
      }
      if (!mesh?.visible) return;
      for (let i = 0; i < mesh.count; i++) {
        const h = list[i];
        if (!h) continue;
        const y = ctx.sys.ocean?.height?.(h.x, h.z) ?? 0;
        p.set(h.x, y + 0.05 - h.dip + Math.sin(t * 0.7 + h.k * 9) * 0.015, h.z);
        e.set(0.04 + h.k * 0.05, -h.yaw, (h.k - 0.5) * 0.14);
        q.setFromEuler(e);
        s.setScalar(0.95 + h.k * 0.12);
        m.compose(p, q, s);
        mesh.setMatrixAt(i, m);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}

// js/scares/dread.js
import * as THREE4 from "three";
var STOREY = 3.6;
var Y2 = Object.fromEntries(ROOMS.map((r) => [r.id, r.y]));
var PLAN = { 1: ["blanket"], 2: ["chair"], 3: ["chain"], 5: ["blanket", "chair", "chain"] };
function makeDread(ctx, D) {
  const S = ctx.state, W = S.weather, P = S.player, V = THREE4.Vector3, R = createRunner(ctx), mist = { k: 0, top: 0, still: false }, out = /* @__PURE__ */ new Set(), made = {}, where = {}, v = new V();
  let knockAt = 0, when = [], t = 0, chairs = null;
  const obj = (n) => ctx.sys.tower?.object?.(n), draw = !!ctx.renderer, level = (y) => Math.abs(P.y - y) < 2, say = (x) => D.say(x);
  const THINGS = {
    blanket: { text: "the blanket has been folded", y: Y2.bunk, pos: () => {
      const b = obj("blanket_1");
      return b ? ctx.sys.tower.anchor("blanket_1", new V()) : new V(1.4, Y2.bunk + 0.4, 2.2);
    }, put(p) {
      const b = obj("blanket_1");
      if (b) b.visible = false;
      const m = made.blanket;
      if (m) {
        m.position.copy(p);
        m.rotation.y = b ? b.rotation.y : 0;
        m.visible = true;
      }
    }, back() {
      const b = obj("blanket_1");
      if (b) b.visible = true;
      if (made.blanket) made.blanket.visible = false;
    } },
    chair: { text: "one chair, stacked on another", y: TOP, pos: () => ctx.sys.tower?.anchor?.("chair_2", new V()) || new V(0.9, TOP + 0.5, -0.8), ok: () => !D.played.has(3) || D.events[2].off, put() {
      const a = obj("chair_2"), b = obj("chair_4");
      if (!a || !b) return;
      chairs = { o: b, p: b.position.clone(), r: b.rotation.clone() };
      b.position.set(a.position.x, a.position.y + 0.925, a.position.z);
      b.rotation.set(0, a.rotation.y, 0);
      b.rotateX(Math.PI);
    }, back() {
      if (chairs) {
        chairs.o.position.copy(chairs.p);
        chairs.o.rotation.copy(chairs.r);
        chairs = null;
      }
    } },
    chain: { text: "a chain, laid in order", y: Y2.workshop, pos: () => new V(0.35, Y2.workshop, 1.55), put(p) {
      if (made.chain) {
        made.chain.position.copy(p);
        made.chain.visible = true;
      }
    }, back() {
      if (made.chain) made.chain.visible = false;
    } }
  };
  async function build() {
    if (!draw) return;
    const g = await ctx.assets.model("sheets");
    let geo = null;
    g?.scene.traverse((o) => {
      if (o.isMesh && o.name === "sheet_folded") {
        o.updateWorldMatrix(true, false);
        geo = o.geometry;
      }
    });
    if (geo) {
      const m2 = ctx.assets.material("fabric", { vertexColors: true, metalness: 0, color: 7236188, name: "blanket" });
      m2.metalnessMap = null;
      const b = made.blanket = new THREE4.Mesh(geo, m2);
      b.castShadow = b.receiveShadow = true;
      b.visible = false;
      b.name = "folded blanket";
      ctx.scene.add(b);
    }
    const L = new THREE4.TorusGeometry(0.021, 62e-4, 6, 12).scale(1, 1.45, 1), m = new THREE4.MeshStandardMaterial({ color: 3881528, metalness: 0.85, roughness: 0.48 }), rows = 7, per = 15, c = made.chain = new THREE4.InstancedMesh(L, m, rows * per), q = new THREE4.Object3D();
    let n = 0;
    for (let r = 0; r < rows; r++) for (let k = 0; k < per; k++) {
      q.position.set((r - 3) * 0.062 + 15e-4 * Math.sin(k * 5 + r), k % 2 ? 0.0215 : 85e-4, (k - 7) * 0.0435);
      q.rotation.set(Math.PI / 2, k % 2 ? Math.PI / 2 : 0, 0);
      if (!(k % 2)) q.rotation.y = 0.05 * Math.sin(k + r * 3);
      q.updateMatrix();
      c.setMatrixAt(n++, q.matrix);
    }
    c.castShadow = c.receiveShadow = true;
    c.visible = false;
    c.frustumCulled = false;
    c.name = "chain in order";
    ctx.scene.add(c);
  }
  let asked = false;
  const api = {
    mist,
    out,
    made,
    things: THINGS,
    tidy(n) {
      const T = THINGS[n];
      if (!T || out.has(n)) return false;
      const p = T.pos();
      T.put(p);
      out.add(n);
      where[n] = { p: p.clone(), t: 0, seen: false };
      (S.run.flags.tidy ||= []).includes(n) || S.run.flags.tidy.push(n);
      ctx.bus.emit("scare:tidy", { n });
      return true;
    },
    // Nothing numbered fits just now. One small thing all the same, and most of them take something away
    touch() {
      for (const n of when) if (!out.has(n.n) && unseen(n.n)) {
        api.tidy(n.n);
        return { k: n.n, pos: where[n.n].p };
      }
      const a = ctx.rng() * 6.28, up = P.room !== "outside", k = ctx.rng.pick(up ? ["still", "settle", "tap", "sigh", "still"] : ["still", "pebble", "still"]), p = new V(P.x + Math.sin(a) * 2.4, P.y + (k === "settle" ? 3.3 : k === "sigh" ? 1.5 : 0.3), P.z + Math.cos(a) * 2.4), A = ctx.sys.audio;
      if (k === "still") A?.hush?.(7);
      else if (k === "settle") A?.play?.("wood_knock", { pos: p, gain: 0.3, rate: 0.55, ref: 2 });
      else if (k === "tap") A?.play?.("drip", { pos: p, gain: 0.5 });
      else if (k === "sigh") A?.play?.("tube_breath", { pos: ctx.sys.tower?.anchor?.("tube_" + P.room, p) || p, gain: 0.25, rate: 0.8, ref: 1.6 });
      else A?.play?.("step_shell", { pos: p.setY(P.y).addScaledVector(v.set(Math.sin(a), 0, Math.cos(a)), 5), gain: 0.5, ref: 2 });
      return { k, pos: k === "still" ? null : p };
    },
    reset() {
      if (!asked) {
        asked = true;
        build();
      }
      R.stopAll();
      for (const n2 of out) THINGS[n2].back();
      out.clear();
      mist.k = 0;
      mist.top = 0;
      t = 0;
      const n = S.run.night || 1, r = ctx.rng;
      when = (PLAN[n] || []).map((k, i) => ({ n: k, h: 0.9 + i * 0.7 + r() * 2.2 }));
      knockAt = n === 4 ? 1.7 + r() * 0.8 : 0;
      if (S.run.flags?.cleanSheets && S.run.flags.cleanSheets !== n || !S.run.flags?.cleanSheets) ctx.sys.bodies?.sheet?.("dirty");
      D.hangMirror?.();
    },
    end() {
      R.stopAll();
    },
    fixed(dt) {
      R.step(dt);
      const n = S.run.night || 1;
      fog(n, dt);
      if (!S.clock.running) return;
      if ((t += dt) < 0.5) return;
      t = 0;
      const h = S.clock.h;
      if (knockAt && h >= knockAt && h < 6 && D.calm && !ctx.sys.voice?.busy) {
        knockAt = 0;
        R.run(knocks({ ctx, state: S, sound: (k, o) => ctx.sys.audio?.play?.(k, o), caption: say }, 3, {}), "knocks");
      }
      for (const w of when) if (h >= w.h && !out.has(w.n) && D.calm && unseen(w.n)) api.tidy(w.n);
      for (const k of out) {
        const w = where[k];
        if (!w.seen && level(THINGS[k].y) && D.seen(w.p, 4)) {
          w.t += 0.5;
          if (w.t >= 1) {
            w.seen = true;
            (S.run.flags.tidyFound ||= []).push(k);
            say(THINGS[k].text);
          }
        }
      }
    }
  };
  const unseen = (n) => {
    const T = THINGS[n];
    return !level(T.y) && (!T.ok || T.ok());
  };
  function fog(n, dt) {
    mist.still = W.wind < 3 && W.rain < 0.05 && W.storm < 0.25 && W.fog < 0.6;
    mist.k = Math.max(0, Math.min(1, mist.k + (mist.still ? dt / 90 : -dt / 45)));
    const e = mist.k * mist.k * (3 - 2 * mist.k), top = TOP + STOREY * n;
    mist.top = TOP - 3 + (top - TOP + 3) * e;
    if (e <= 0) return;
    W.fogTop += (mist.top - W.fogTop) * Math.min(1, e * 6);
    W.fog = Math.max(W.fog, (0.15 + 0.015 * n) * e);
  }
  return api;
}

// js/scares/director.js
var LEAD = 7;
var N = 24;
function create(ctx) {
  const S = ctx.state, bus = ctx.bus, P = S.player, V = ctx.THREE.Vector3, R = createRunner(ctx), heads = makeHeads(ctx), place = new V();
  const look = Array.from({ length: N }, () => ({ x: 0, y: -99, z: 0, dx: 0, dy: 0, dz: 0, t: -99 }));
  let next = 60, blocked = 0, played = /* @__PURE__ */ new Set(), bigDone = false, tick = 0, li = 0, clock = 0, busy = 0, busyT = 0, pending = null, mode = "";
  const api = {
    heads,
    tonight: [],
    log: [],
    events: [],
    runner: R,
    get played() {
      return played;
    },
    get next() {
      return next;
    },
    get bigDone() {
      return bigDone;
    },
    block(s) {
      blocked = Math.max(blocked, s);
    },
    say(text) {
      bus.emit("sound:key", { text });
    },
    noticed: null,
    get clock() {
      return clock;
    },
    get quiet() {
      return quiet();
    },
    get calm() {
      return calm();
    },
    get why() {
      return why() || (busy ? "busy " + busy : ctx.sys.voice?.busy ? "voice" : "");
    },
    seen(p, r = 40) {
      const y = P.y + (P.eye || 1.62), c = Math.cos(P.pitch);
      return sees(P.x, y, P.z, Math.sin(P.yaw) * c, Math.sin(P.pitch), -Math.cos(P.yaw) * c, p, r);
    },
    cool(p) {
      if (api.seen(p, 40)) return 0;
      let k = 0;
      for (const q of look) {
        const a = clock - q.t;
        if (a > 12 || !sees(q.x, q.y, q.z, q.dx, q.dy, q.dz, p, 40)) continue;
        k = Math.max(k, 1 - a / 12);
      }
      return k;
    },
    event: (n) => api.events.find((x) => x.n === n),
    force(n) {
      const e = api.event(n);
      return e ? play(e, true) : false;
    },
    roll() {
      const night = S.run.night || 1, had = before(), r = ctx.rng;
      api.tonight = [];
      S.run.seedRoll ||= { body35: r.chance(1 / 200) ? r.int(2, 4) : 0, four: r.chance(1 / 50) };
      for (const e of api.events) {
        if (night < e.from || e.once && S.run.scares.includes(e.n)) continue;
        if (e.rare) {
          const q = S.run.seedRoll[e.rare];
          if (e.n === 36 ? q : q === night) api.tonight.push(e.n);
        } else if (r.chance(e.chance * (had.has(e.n) ? 0.5 : 1))) api.tonight.push(e.n);
      }
      return api.tonight;
    },
    sweep() {
      R.stopAll();
      heads.hide();
      pending = null;
      busy = 0;
      for (const e of api.events) e.off?.();
    },
    reset() {
      api.sweep();
      next = 50 + ctx.rng() * 40;
      blocked = 25;
      played = /* @__PURE__ */ new Set();
      bigDone = false;
      for (const q of look) q.t = -99;
      dread.reset();
      api.roll();
    },
    init() {
      api.events = makeEvents(ctx, api);
    },
    snapshot: () => ({ tonight: api.tonight.slice(), played: [...played], bigDone }),
    restore(o) {
      if (!o) return;
      api.tonight = o.tonight.slice();
      played = new Set(o.played);
      bigDone = o.bigDone;
    },
    fixed(dt) {
      clock += dt;
      R.step(dt);
      if (mode !== S.mode) {
        if (mode === "night") {
          api.sweep();
          dread.end();
        }
        mode = S.mode;
      }
      if (S.mode !== "night") return;
      if ((tick += dt) > 0.5) {
        tick = 0;
        const q = look[li++ % N], c = Math.cos(P.pitch);
        q.x = P.x;
        q.y = P.y + (P.eye || 1.62);
        q.z = P.z;
        q.dx = Math.sin(P.yaw) * c;
        q.dy = Math.sin(P.pitch);
        q.dz = -Math.cos(P.yaw) * c;
        q.t = clock;
      }
      dread.fixed(dt);
      api.events.tick?.();
      for (let i = 0; i < api.events.length; i++) {
        const e = api.events[i];
        if (e.live && !played.has(e.n) && (e.armed || api.tonight.includes(e.n))) e.live(dt);
      }
      if (blocked > 0) blocked -= dt;
      if (busy && (busyT -= dt) < 0) busy = 0;
      next -= dt;
      if (pending) {
        if (!calm()) {
          note(0, null, "rush");
          pending = null;
        } else if (next <= 0) {
          const p = pending;
          pending = null;
          next = 50 - LEAD + ctx.rng() * 40;
          p();
        }
        return;
      }
      if (next > 0) return;
      if (!quiet()) {
        next = 3;
        return;
      }
      next = LEAD;
      pending = decide;
      lead();
    },
    update(dt) {
      heads.update(dt);
      for (let i = 0; i < api.events.length; i++) api.events[i].draw?.(dt);
      dread.update?.(dt);
    }
  };
  const dread = api.dread = makeDread(ctx, api);
  function sees(x, y, z, dx, dy, dz, p, r) {
    const a = p.x - x, b = p.y - y, c = p.z - z, l = Math.hypot(a, b, c) || 1;
    if (l > r || (a * dx + b * dy + c * dz) / l < 0.7) return false;
    const inT = x * x + z * z < 15 && y > 2, pT = p.x * p.x + p.z * p.z < 14 && p.y > 2;
    return inT && pT ? Math.abs(b) < 2.9 && Math.floor((p.y - 7.15) / 3.6) === Math.floor((y - 7.2) / 3.6) : inT && !pT ? l > 2.4 || y > 28 : true;
  }
  const why = () => blocked > 0 ? "blocked" : !S.clock.running ? "clock" : S.flood?.on ? "flood" : P.caught > 0 || P.dragged ? "held" : P.hp <= 0 ? "down" : (ctx.sys.enemies?.quietFor ?? 99) <= 15 ? "rush" : S.ships.some((s) => !s.gone && s.phase === "lost") ? "wreck" : "";
  const calm = () => !why(), quiet = () => calm() && !busy && !ctx.sys.voice?.busy;
  const before = () => {
    const s = /* @__PURE__ */ new Set();
    for (const r of S.perm.scareRuns || []) if (Array.isArray(r)) r.forEach((n) => s.add(n));
    else if (r.id !== S.run.scareId) r.list.forEach((n) => s.add(n));
    return s;
  };
  function remember(n) {
    if (!S.run.scares.includes(n)) S.run.scares.push(n);
    S.run.scareId ||= S.perm.scareN = (S.perm.scareN || 0) + 1;
    const a = S.perm.scareRuns = (S.perm.scareRuns || []).filter((r2) => r2 && !Array.isArray(r2));
    let r = a.find((x) => x.id === S.run.scareId);
    if (!r) {
      a.push(r = { id: S.run.scareId, list: [] });
      while (a.length > 4) a.shift();
    }
    if (!r.list.includes(n)) r.list.push(n);
    ctx.save?.savePerm?.();
  }
  function note(n, pos, k) {
    const o = { t: +S.clock.h.toFixed(3), s: +clock.toFixed(2), night: S.run.night, n, face: +P.yaw.toFixed(2), room: P.room };
    if (k) o.k = k;
    if (pos) {
      o.pos = [+pos.x.toFixed(2), +pos.y.toFixed(2), +pos.z.toFixed(2)];
      o.cool = +api.cool(pos).toFixed(2);
    }
    api.log.push(o);
    if (api.log.length > 400) api.log.shift();
    return o;
  }
  const ready = (e) => {
    if (e.can && !e.can()) return false;
    if (!e.at || e.open) return true;
    const p = e.at();
    return !!p && !api.seen(p, 14);
  };
  function play(e, forced) {
    if (!forced && (played.has(e.n) || e.big && bigDone)) return false;
    const p = e.at?.();
    if (p) place.copy(p);
    const o = note(e.n, p ? place : null);
    if (forced) o.forced = true;
    played.add(e.n);
    if (e.big) bigDone = true;
    remember(e.n);
    bus.emit("scare:small", { n: e.n });
    if (!e.run) return true;
    if (!e.bg) {
      busy = e.n;
      busyT = e.max || 40;
    }
    R.run((function* () {
      try {
        yield* e.run(forced);
      } finally {
        if (busy === e.n) busy = 0;
        o.end = +clock.toFixed(2);
      }
    })(), "scare " + e.n);
    return true;
  }
  const decide = () => {
    if (ctx.rng.chance(0.25)) {
      note(0, null, "lead");
      return "lead";
    }
    return choose();
  };
  Object.assign(api, { play, decide, pick: choose });
  function choose() {
    let best = null, bs = -1;
    for (const n of api.tonight) {
      const e = api.event(n);
      if (!e || e.live || played.has(n) || e.big && bigDone || !ready(e)) continue;
      const p = e.at?.(), s = (0.5 + ctx.rng()) * (p ? 0.4 + 1.6 * api.cool(p) : 0.6);
      if (s > bs) {
        bs = s;
        best = e;
      }
    }
    if (best) {
      play(best);
      return best.n;
    }
    const t = dread.touch();
    note(-1, t?.pos || null, t?.k || "still");
    return -1;
  }
  function lead() {
    let k = ctx.rng.int(0, 3);
    if (k === 3 && !ctx.sys.tower?.dim) k = 0;
    if (k === 1 && !ctx.sys.wick?.stare && !ctx.sys.wick?.pos) k = 2;
    api.lastLead = k;
    bus.emit("scare:lead", { k });
    if (k === 0) ctx.sys.audio?.hush?.(LEAD + 1.5);
    else if (k === 1) bus.emit("wick:stare", { s: 9 });
    else if (k === 2) {
      const up = P.room !== "outside", a = ctx.rng() * 6.28;
      ctx.sys.audio?.play?.(ctx.rng.pick(up ? ["creak", "drip", "tick"] : ["drip", "creak"]), { pos: new V(P.x + Math.sin(a) * 2.6, P.y + (up ? 3.4 : 1), P.z + Math.cos(a) * 2.6), gain: 0.5 });
    } else ctx.sys.tower.dim(0.55, 1.4);
  }
  bus.on("scare", (d) => {
    if (d?.n !== 36 || played.has(36)) return;
    const p = ctx.sys.tower?.anchor?.("trapdoor", place);
    note(36, p || null).story = true;
    played.add(36);
    remember(36);
  });
  bus.on("player:hurt", () => {
    blocked = Math.max(blocked, 20);
  });
  bus.on("enemy:spawn", ({ e } = {}) => {
    if (e?.type !== "hermit") blocked = Math.max(blocked, 10);
  });
  return api;
}
export {
  create as default
};
