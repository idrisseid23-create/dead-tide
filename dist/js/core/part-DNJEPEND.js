import {
  makeGlow
} from "./part-ORE7JQA2.js";
import {
  LAMP_Y
} from "./part-QM752ERP.js";

// js/world/north.js
import * as THREE from "three";
var DIST = [2e3, 2e3, 1600, 900, 700, 400];
var H = 70;
var EYE = 21;
var LURE = 96;
function create(ctx) {
  const S = ctx.state, T = THREE;
  let root = null, glow = null, eye = null, lidU = null, lidL = null, lure = null, U = null, t = 0, next = 6, pulse = [], seen = [], was = false, dist = 2e3, blink = 0;
  const tip = new T.Vector3(), v = new T.Vector3();
  const api = {
    open: 0,
    rise: 0,
    bend: 0,
    lean: 0,
    flash01: 0,
    flashes: 0,
    last: -1,
    copied: 0,
    get next() {
      return next;
    },
    get dist() {
      return dist;
    },
    tip,
    flash(n = 1) {
      for (let i = 0; i < n; i++) pulse.push({ t: ctx.time.now + 1.6 + i * 0.9, n: 0 });
    },
    async init() {
      if (!ctx.renderer) return;
      root = new T.Group();
      root.name = "north";
      ctx.scene.add(root);
      const g = new T.SphereGeometry(1, 150, 84, 0, Math.PI * 2, 0, Math.PI * 0.97), a = g.attributes.position, col = [];
      const n3 = (x, y, z) => Math.sin(x * 1.7 + y * 2.3) * Math.sin(z * 1.9 - y * 1.1) + 0.5 * Math.sin(x * 4.1 - z * 3.3) * Math.sin(y * 5.2 + z * 2.2) + 0.25 * Math.sin(x * 9.7 + z * 8.1) * Math.sin(y * 11 - x * 6);
      for (let i = 0; i < a.count; i++) {
        v.fromBufferAttribute(a, i);
        const lon = Math.atan2(v.x, v.z), up = v.y;
        let x = v.x * 215, y = Math.pow(Math.max(up, 0), 0.82) * H + Math.min(up, 0) * 210, z = v.z * 120;
        if (up < 0) {
          const sw = 1 + up * up * 0.9;
          x = v.x / Math.max(0.2, Math.sqrt(1 - up * up)) * 215 * (1 - 0.45 * -up);
          z = v.z / Math.max(0.2, Math.sqrt(1 - up * up)) * 120 * (1 - 0.3 * -up);
          void sw;
        }
        const rib = Math.pow(Math.abs(Math.sin(x * 0.052)), 7) * 4.5 * Math.max(0, up) * (1 - up * 0.6), q2 = n3(v.x * 3, v.y * 3, v.z * 3);
        x += v.x * q2 * 7;
        y += q2 * 3.2 * (up > 0 ? 1 : 0.3) + rib;
        z += v.z * (q2 * 6 + rib * 1.4);
        const brow = Math.exp(-((x - 18) ** 2 / 900 + (y - 45) ** 2 / 90)) * (v.z > 0 ? 1 : 0), sock = Math.exp(-((x - 18) ** 2 / 620 + (y - 26) ** 2 / 190)) * (v.z > 0.1 ? 1 : 0);
        z += brow * 13 - sock * 15;
        const c = 0.55 + 0.45 * Math.max(0, up) - sock * 0.3 + q2 * 0.1;
        col.push(c, c, c * 1.02);
        a.setXYZ(i, x, y, z);
        void lon;
      }
      g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
      g.computeVertexNormals();
      const skin = new T.MeshStandardMaterial({ color: 1777695, roughness: 0.42, metalness: 0, vertexColors: true });
      const back = new T.Mesh(g, skin);
      back.name = "island";
      root.add(back);
      const sp = new T.ConeGeometry(0.5, 1, 5, 4);
      sp.translate(0, 0.5, 0);
      {
        const b = sp.attributes.position;
        for (let i = 0; i < b.count; i++) b.setX(i, b.getX(i) + Math.pow(b.getY(i), 2) * 0.42);
      }
      sp.computeVertexNormals();
      const N = 190, tr = new T.InstancedMesh(sp, skin.clone(), N), M = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3();
      tr.material.vertexColors = false;
      let sd = 7;
      const r = () => (sd = sd * 16807 % 2147483647) / 2147483647;
      for (let i = 0; i < N; i++) {
        const x = (r() * 2 - 1) * 150, z = (r() * 2 - 1) * 26, k = 1 - Math.pow(x / 215, 2), y = Math.pow(Math.max(0.02, k), 0.41) * H - 4 - Math.abs(z) * 0.25;
        q.setFromEuler(new T.Euler((r() - 0.5) * 0.3, r() * 0.8 - 0.4, -0.1 - r() * 0.25));
        M.compose(v.set(x, y, z), q, s.set(1.1 + r() * 1.5, 7 + r() * 15, 1.1 + r() * 1.5));
        tr.setMatrixAt(i, M);
      }
      tr.name = "trees";
      root.add(tr);
      const em = new T.ShaderMaterial({
        uniforms: U = { uT: { value: 0 }, uLook: { value: new T.Vector2() }, uLit: { value: 0.1 }, uOpen: { value: 0 } },
        vertexShader: "varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
        fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV; uniform float uT, uLit, uOpen; uniform vec2 uLook; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
          void main(){ vec3 p = normalize(vP); vec2 q = p.xy - uLook; float r = length(q * vec2(.92, 1.)), a = atan(q.y, q.x); float fib = n(vec2(a * 16., r * 7.)) * .6 + n(vec2(a * 42., r * 15.)) * .4; vec2 s = q / vec2(.34, .07 + .05 * uLit); float slit = smoothstep(.9, 1.12, length(s) + .1 * n(q * 30.)); float iris = 1. - smoothstep(.56, .6, r); vec3 gold = mix(vec3(.16, .13, .05), vec3(.62, .55, .24), fib) * (1. - .55 * smoothstep(.3, .58, r)); vec3 w = vec3(.33, .32, .27) * (.72 + .28 * n(p.xy * 9.)) * (1. - .55 * smoothstep(.06, .0, abs(n(p.xy * 11. + 3.) - .5))); vec3 c = mix(w, gold, iris); c = mix(vec3(.002, .006, .006) + vec3(.1, .22, .16) * uLit * .25, c, mix(1., slit, iris)); float spec = pow(max(0., dot(reflect(-vV, vN), normalize(vec3(.1, .5, 1.)))), 90.); float rim = .25 + .75 * max(0., dot(vN, vV)); gl_FragColor = vec4(c * rim * (.05 + uLit * .95) + spec * uLit * .8, 1.); }`
      });
      eye = new T.Mesh(new T.SphereGeometry(EYE, 64, 44), em);
      eye.position.set(18, 28, 103);
      eye.scale.z = 0.5;
      eye.name = "eye";
      root.add(eye);
      const lid = (up) => {
        const lg2 = new T.SphereGeometry(EYE * 1.06, 60, 26, 0, Math.PI * 2, 0, Math.PI / 2), b = lg2.attributes.position;
        for (let i = 0; i < b.count; i++) {
          v.fromBufferAttribute(b, i);
          const f = Math.sin(v.y * 1.9 + v.x * 0.12) * 0.28 * Math.min(1, v.y / 4);
          v.multiplyScalar(1 + f / EYE);
          b.setXYZ(i, v.x, v.y, v.z);
        }
        lg2.computeVertexNormals();
        const m = new T.Mesh(lg2, skin.clone());
        m.material.vertexColors = false;
        m.material.side = T.DoubleSide;
        const h = new T.Group();
        h.position.copy(eye.position);
        h.scale.set(1.02, 1, 0.56);
        if (!up) m.rotation.x = Math.PI;
        h.add(m);
        root.add(h);
        return m;
      };
      lidU = lid(true);
      lidL = lid(false);
      const LU = { uBend: { value: 0 }, uLen: { value: LURE } }, lg = new T.CylinderGeometry(1.5, 3.6, LURE, 16, 48);
      lg.translate(0, LURE / 2, 0);
      const lm = new T.MeshStandardMaterial({ color: 7304044, roughness: 0.6, metalness: 0 });
      lm.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, LU);
        sh.vertexShader = "uniform float uBend, uLen;\n" + sh.vertexShader.replace("#include <begin_vertex>", `vec3 transformed = position; { float b = max(uBend, .001), a = b * position.y / uLen, R = uLen / b; transformed.y = R * sin(a) - position.z * sin(a); transformed.z = R * (1. - cos(a)) + position.z * cos(a); }`);
      };
      lure = new T.Mesh(lg, lm);
      lure.position.set(-118, -6, -30);
      lure.name = "gannet light";
      lure.userData.U = LU;
      lure.frustumCulled = false;
      root.add(lure);
      glow = makeGlow(ctx, 2, { min: 4, max: 700 });
    },
    reset() {
      api.open = api.rise = api.bend = 0;
      api.lean = S.run.night === 5 ? 0.12 + 0.5 * Math.min(1, Math.max(0, (S.clock.h - 0.5) / 7)) : 0;
      pulse.length = 0;
      seen.length = 0;
      api.flashes = api.copied = 0;
      api.last = -1;
      was = false;
      next = ctx.time.now + 5;
      dist = DIST[Math.min(5, S.run.night)] || 2e3;
    },
    fixed(dt) {
      const L = S.lamp, b = L.beam, off = Math.atan2(Math.sin(b.yaw), Math.cos(b.yaw)), on = L.on && L.level > 0.1 && Math.abs(off) < 0.12 && b.pitch > -0.35;
      if (on !== was) {
        was = on;
        if (on) {
          seen.push(ctx.time.now);
          if (seen.length > 3) seen.shift();
          if (seen.length === 3 && seen[2] - seen[0] < 14) {
            const gaps = [seen[1] - seen[0], seen[2] - seen[1]];
            seen.length = 0;
            const a = ctx.time.now + 2.2;
            pulse.push({ t: a, n: 1 }, { t: a + gaps[0], n: 2 }, { t: a + gaps[0] + gaps[1], n: 3 });
            ctx.bus.emit("gannet:copy", {});
          }
        }
      }
      const now = ctx.time.now;
      if (now >= next) {
        api.flashes++;
        api.last = next;
        next += 11;
        if (next < now) next = now + 3;
      }
      for (let i = 0; i < pulse.length; i++) {
        const p = pulse[i];
        if (p.n && !p.done && now >= p.t) {
          p.done = true;
          api.copied++;
          ctx.sys.stir?.add?.(10, "gannet");
          ctx.bus.emit("gannet:flash", { n: p.n });
          if (p.n === 3) lure3();
        }
      }
      for (let i = pulse.length - 1; i >= 0; i--) if (now - pulse[i].t > 2) pulse.splice(i, 1);
      {
        const on2 = S.run.night === 5 && S.mode !== "title" && (S.mode !== "ending" || api.bend > 0), to = !on2 ? 0 : 0.12 + 0.5 * Math.min(1, Math.max(0, (S.clock.h - 0.5) / 7));
        api.lean += Math.sign(to - api.lean) * Math.min(Math.abs(to - api.lean), dt * (on2 ? 0.02 : 0.12));
      }
    },
    // on the last night it bends down, a little more every hour
    update(dt) {
      if (!root) return;
      t = ctx.time.now;
      const n = S.run.night, want = api.rise > 0 ? 260 : DIST[Math.min(5, n)] || 2e3;
      if (Math.abs(want - dist) > 1) dist += (want - dist) * Math.min(1, dt * 0.15);
      const fogged = S.weather.fog > 0.72, inT = !["outside", "balcony", "lamp", "wreck"].includes(S.player.room) && !ctx.camHold;
      root.visible = !fogged;
      root.position.set(-30 * (1 - dist / 2400), -3 + Math.sin(t * Math.PI * 2 / 11) * 0.5 + api.rise * 62, -dist);
      root.scale.setScalar(1);
      const o = Math.min(1, api.open) * (blink > 0 ? Math.abs(1 - blink * 2) : 1);
      if (blink > 0) blink -= dt * 1.4;
      else if (o > 0.6 && ctx.rng() < dt * 0.07) blink = 1;
      eye.visible = api.open > 5e-3;
      {
        const on = n === 5, z = 0.2 + 0.36 * Math.min(1, api.open * 3);
        for (const l of [lidU, lidL]) {
          l.parent.visible = on;
          l.parent.scale.z = z;
        }
        eye.scale.z = z * 0.9;
      }
      const lift = 0.03 + o * 0.98;
      lidU.rotation.x = -lift * 1.02;
      lidL.rotation.x = Math.PI + lift * 0.8;
      eye.visible && (U.uT.value = t, U.uOpen.value = o, U.uLook.value.set(Math.sin(t * 0.31) * 0.04, -0.03 + Math.sin(t * 0.23) * 0.02), U.uLit.value += ((0.16 + 0.5 * (S.lamp.on ? S.lamp.level * (Math.abs(Math.sin(S.lamp.beam.yaw)) < 0.2 && Math.cos(S.lamp.beam.yaw) > 0 ? 1.2 : 0.25) : 0) + 0.8 * (S.env.bolt || 0)) * api.open - U.uLit.value) * Math.min(1, dt * 2));
      let k = 0;
      if (api.last > 0) {
        const q = t - api.last;
        k = q < 0 ? 0 : q < 0.25 ? q * 4 : Math.exp(-(q - 0.25) * 2.6);
      }
      for (let i = 0; i < pulse.length; i++) {
        const q = t - pulse[i].t;
        if (q > 0) k = Math.max(k, Math.exp(-q * 5));
      }
      api.flash01 = k;
      const b = Math.max(1e-3, Math.max(api.bend, api.lean) * 1.9);
      lure.userData.U.uBend.value = b;
      const R = LURE / b;
      tip.set(lure.position.x, lure.position.y + R * Math.sin(b), lure.position.z + R * (1 - Math.cos(b))).add(root.position);
      glow.begin();
      const near = 2e3 / dist;
      glow.set(0, tip.x, tip.y, tip.z, [0.86, 0.95, 1], fogged ? 0 : 0.05 + k * (1.1 + near * 0.35), 26 + near * 7);
      glow.set(1, tip.x, tip.y, tip.z, [0.7, 0.86, 0.9], fogged ? 0 : k * 0.25, 120 + near * 12);
      glow.done();
      glow.mesh.visible = !inT || S.player.y > 10;
    },
    snapshot: () => ({}),
    restore() {
    }
  };
  function lure3() {
    const s = S.ships.find((q) => !q.gone && !q.fake && ["near", "far", "lost"].includes(q.phase));
    if (!s) return;
    s.phase = "drift";
    s.lured = true;
    ctx.bus.emit("sound:key", { text: "she has turned for the other light" });
    (S.run.log ||= []).push(`${s.name || "A ship"} saw the second light answer, and turned for it.`);
    ctx.bus.emit("ship:lured", { ship: s });
  }
  void LAMP_Y;
  return api;
}

export {
  DIST,
  create
};
