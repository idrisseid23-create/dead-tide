import {
  makeGlow
} from "../core/part-ORE7JQA2.js";
import {
  Kit,
  rnd
} from "../core/part-6NO47MMP.js";
import "../core/part-M3WFDSJA.js";

// js/world/marigold.js
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
var FROM = [430, -60];
var AT = [92, 24];
var YAW = Math.PI * 1.06;
var L0 = -32;
var L1 = 32;
var clamp = (v, a, b) => v < a ? a : v > b ? b : v;
var sheer = (z) => 6.1 + 2.1 * Math.pow(clamp((-z - 8) / 24, 0, 1), 1.7) + 0.9 * Math.pow(clamp((z - 12) / 20, 0, 1), 1.6);
var half = (y, z) => {
  const t = clamp((z - L0 - (1 - clamp(y / 8, 0, 1)) * 3.4) / 13, 0, 1), s = clamp((L1 - z + 1 - (1 - clamp(y / 6, 0, 1)) * 4) / 8, 0, 1);
  return 4.7 * (1 - Math.pow(1 - t, 2.3)) * Math.pow(s, 0.45) * Math.pow(clamp((y + 1.6) / 3.4, 0, 1), 0.4);
};
function create(ctx) {
  const S = ctx.state;
  let root = null, glow = null, folk = null, hats = null, held = null, pos = { x: FROM[0], z: FROM[1], yaw: YAW, k: 0, v: 0, want: 0 }, sway = 0;
  const lamps = [], rail = [], on = new Float32Array(41), v = new THREE.Vector3(), m4 = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  let shown = false, win = null;
  for (let i = 0; i < 41; i++) {
    const z = 24 - i * 1.19 + i % 3 * 0.12;
    rail.push([half(7, z) - 0.45 - (i % 5 === 2 ? 0.5 : 0), z]);
  }
  const api = {
    get here() {
      return pos.want === 1 && pos.k > 0.98;
    },
    get lampCount() {
      let n = 0;
      for (const k of on) if (k > 0.5) n++;
      return n;
    },
    root: () => root,
    come(s = 40) {
      shown = true;
      pos.want = 1;
      pos.speed = 1 / s;
      if (root) root.visible = true;
      api.hats();
    },
    go(s = 30) {
      pos.want = -1;
      pos.speed = 1 / s;
    },
    lamp(i, k = 1) {
      on[clamp(i, 0, 40)] = k;
    },
    railPos(i, o) {
      const [x, z] = rail[clamp(i, 0, 40)];
      return root ? o.set(x, sheer(z) + 0.9, z).applyMatrix4(root.matrixWorld) : o.set(AT[0] - 5, 7, AT[1] + z);
    },
    hats() {
      if (!folk) return;
      const laid = new Set(S.run.laid || []);
      for (let i = 0; i < 41; i++) {
        const no = laid.has(i + 1);
        folk.getMatrixAt(i, m4);
        hats.setMatrixAt(i, no ? zero : m4);
        held.setMatrixAt(i, no ? m4 : zero);
      }
      hats.instanceMatrix.needsUpdate = held.instanceMatrix.needsUpdate = true;
    },
    async init() {
      if (!ctx.renderer) return;
      root = new THREE.Group();
      root.name = "marigold";
      root.visible = false;
      ctx.scene.add(root);
      const k = new Kit(ctx, root);
      k.base.identity();
      const BLACK = 2433823, CREAM = 9341560, WOOD = 5917752, win0 = [];
      for (const sd of [1, -1]) for (let r = 0; r < 9; r++) {
        const p = [], uv = [], ix = [], n = 56, a0 = r / 9, a1 = (r + 1) / 9 + 0.01;
        for (let j = 0; j <= n; j++) {
          const z = L0 + (L1 - L0) * j / n;
          for (const a of [a0, a1]) {
            const y = -1.6 + a * (sheer(z) + 1.6 + 0.95);
            p.push(sd * (half(y, z) + r % 2 * 0.015), y, Math.max(z, L0 + (1 - clamp(y / 8, 0, 1)) * 3.4));
            uv.push(z * 0.4, y * 0.4);
          }
        }
        for (let j = 0; j < n; j++) {
          const q2 = j * 2;
          sd > 0 ? ix.push(q2, q2 + 1, q2 + 2, q2 + 1, q2 + 3, q2 + 2) : ix.push(q2, q2 + 2, q2 + 1, q2 + 1, q2 + 2, q2 + 3);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
        g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        g.setIndex(ix);
        g.computeVertexNormals();
        k.geo(g, "iron:two", { tint: r === 8 ? CREAM : BLACK, vary: 0.1 });
      }
      for (let z = L0 + 1; z < L1 - 0.5; z += 1) {
        const w = Math.min(half(6, z), half(6, z + 1)) - 0.05;
        if (w > 0.15) k.box("wood", [0, (sheer(z) + sheer(z + 1)) / 2, z + 0.5], [w * 2, 0.08, 1.01], { tint: WOOD, rot: [Math.atan2(sheer(z) - sheer(z + 1), 1), 0, 0] });
      }
      const house = (z0, z1, w, y, h, tint = CREAM) => {
        k.box("metalpaint", [0, y + h / 2, (z0 + z1) / 2], [w * 2, h, z1 - z0], { tint, ch: 0.05 });
        k.box("wood", [0, y + h + 0.04, (z0 + z1) / 2], [w * 2 + 0.7, 0.08, z1 - z0 + 0.7], { tint: WOOD });
        for (let z = z0 + 0.8; z < z1 - 0.4; z += 1.5) for (const s2 of [-1, 1]) win0.push([s2 * (w + 0.02), y + h * 0.6, z, 0]);
        for (let x = -w + 0.8; x < w - 0.4; x += 1.4) win0.push([x, y + h * 0.6, z0 - 0.02, 1]);
      };
      house(2, 22, 3.3, 6.3, 2.4);
      house(4, 19, 3, 8.8, 2.3);
      house(4.5, 9, 2.7, 11.2, 2.2);
      house(-26, -20, 2, 7.6, 1.8);
      k.cyl("metalpaint", [0, 14.2, 14], 1.05, 5.4, { r2: 0.95, tint: 7027240, seg: 26 });
      k.cyl("metalpaint", [0, 16.3, 14], 1.02, 0.8, { tint: 1841688, seg: 26 });
      for (const z of [-14, 25]) {
        k.cyl("wood", [0, 15, z], 0.2, 18, { r2: 0.09, tint: 8022604, seg: 10 });
        k.pipe("iron", [[0, 23, z], [0, 18, z + (z < 0 ? -9 : 4)], [0, sheer(z + (z < 0 ? -17 : 6)) + 0.8, z + (z < 0 ? -17 : 6)]], 0.025, { tint: 2236962, sides: 4 });
        for (const s2 of [-1, 1]) k.pipe("iron", [[0, 21, z], [s2 * 4, sheer(z) + 0.9, z + 2.5]], 0.022, { tint: 2236962, sides: 4 });
      }
      k.pipe("wood", [[0, 9.4, -14], [0, 13.5, -5.5]], 0.1, { tint: 8022604 });
      for (const z of [-17, -7]) {
        k.box("wood", [0, 7, z], [4, 1, 4.6], { tint: 5260854 });
      }
      for (const s2 of [-1, 1]) for (const z of [8, 14.5]) {
        const b = new Kit(ctx, root);
        b.parts = k.parts;
        b.base.makeTranslation(s2 * 3.9, 9.7, z);
        b.hull("wood", 5, 1.5, 0.7, { tint: 9276026, strakes: 5 });
      }
      for (const sd of [1, -1]) {
        k.pipe("iron", Array.from({ length: 30 }, (_, i) => {
          const z = L0 + 0.6 + i * 2.15;
          return [sd * (half(7.5, z) + 0.02), sheer(z) + 1.08, z];
        }), 0.04, { tint: WOOD, sides: 6 });
      }
      for (let z = L0 + 4; z < L1 - 3; z += 1.9) for (const sd of [1, -1]) win0.push([sd * (half(3.9, z) + 0.03), 3.9, z, 2]);
      k.build("marigold whole");
      const gs = win0.map(([x, y, z, t]) => {
        const g = t === 2 ? new THREE.CircleGeometry(0.17, 14) : new THREE.PlaneGeometry(0.62, 0.72);
        g.rotateY(t === 1 ? Math.PI : x > 0 ? Math.PI / 2 : -Math.PI / 2);
        g.translate(x, y, z);
        return g;
      });
      win = new THREE.MeshStandardMaterial({ color: 1314310, emissive: 16758629, emissiveIntensity: 2.6, roughness: 0.4 });
      const wm = new THREE.Mesh(mergeGeometries(gs), win);
      wm.name = "her windows";
      root.add(wm);
      const body = mergeGeometries([new THREE.LatheGeometry([[0, 0], [0.17, 0], [0.19, 0.5], [0.16, 0.85], [0.2, 1.2], [0.215, 1.38], [0.13, 1.47], [0.062, 1.5], [0, 1.5]].map((p) => new THREE.Vector2(...p)), 12), new THREE.SphereGeometry(0.105, 12, 10).scale(0.86, 1.15, 1).translate(0, 1.63, -0.02), new THREE.CapsuleGeometry(0.055, 0.62, 3, 7).rotateZ(0.1).translate(0.24, 1.02, -0.02), new THREE.CapsuleGeometry(0.055, 0.62, 3, 7).rotateZ(-0.1).translate(-0.24, 1.02, -0.02)].map((g) => {
        g.deleteAttribute("uv");
        return g.toNonIndexed();
      }));
      body.computeVertexNormals();
      const hat = mergeGeometries([new THREE.CylinderGeometry(0.105, 0.115, 0.09, 14).translate(0, 1.755, 0), new THREE.CylinderGeometry(0.15, 0.15, 0.012, 16).translate(0, 1.715, -0.03)].map((g) => {
        g.deleteAttribute("uv");
        return g.toNonIndexed();
      })), low = hat.clone().translate(0, -0.62, -0.24);
      const cm = new THREE.MeshStandardMaterial({ color: 2303786, roughness: 0.8, metalness: 0 }), hm = new THREE.MeshStandardMaterial({ color: 1316634, roughness: 0.8, metalness: 0 });
      folk = new THREE.InstancedMesh(body, cm, 41);
      hats = new THREE.InstancedMesh(hat, hm, 41);
      held = new THREE.InstancedMesh(low, hm, 41);
      const q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3();
      rail.forEach(([x, z], i) => {
        const h = i === 26 ? 0.7 : i === 0 ? 1.12 : rnd(0.93, 1.05);
        q.setFromEuler(e.set(0.05, -Math.PI / 2 + rnd(-0.25, 0.25), 0));
        m4.compose(v.set(x, sheer(z) + 0.42, z), q, s.set(h * rnd(0.92, 1.12), h, h));
        folk.setMatrixAt(i, m4);
      });
      for (const m of [folk, hats, held]) {
        m.frustumCulled = false;
        root.add(m);
      }
      api.hats();
      for (let i = 0; i < 26; i++) lamps.push([0, 23 - Math.abs(i - 12.5) * 0.9 + 1, L0 + 3 + i * 2.3]);
      glow = makeGlow(ctx, 41 + 26 + 14, { min: 3, max: 120 });
      glow.mesh.visible = false;
      for (const z of [-20, 4, 22]) (api.pl ||= []).push(ctx.sys.lights?.practical?.({ pos: new THREE.Vector3(), color: "#ffb765", intensity: 0, range: 26 }));
    },
    reset() {
      pos = { x: FROM[0], z: FROM[1], yaw: YAW, k: 0, want: 0, speed: 0 };
      on.fill(0);
      shown = false;
      if (root) {
        root.visible = false;
        glow.mesh.visible = false;
      }
    },
    fixed(dt) {
      if (pos.want > 0) pos.k = Math.min(1, pos.k + dt * pos.speed);
      else if (pos.want < 0) {
        pos.k = Math.max(0, pos.k - dt * pos.speed);
        if (pos.k <= 0) {
          shown = false;
          pos.want = 0;
        }
      }
    },
    update() {
      if (!root) return;
      root.visible = glow.mesh.visible = shown;
      if (!shown) {
        for (const p of api.pl || []) if (p) p.intensity = 0;
        return;
      }
      const k = 1 - Math.pow(1 - pos.k, 2.2), t = ctx.time.now, x = FROM[0] + (AT[0] - FROM[0]) * k, z = FROM[1] + (AT[1] - FROM[1]) * k + Math.sin(k * Math.PI) * 60, h = (a) => ctx.sys.ocean?.height?.(x + Math.sin(YAW) * a, z - Math.cos(YAW) * a) ?? 0;
      sway += ((h(20) + h(-20)) / 2 - sway) * 0.03;
      const yaw = YAW + (1 - k) * 1.1;
      root.position.set(x, sway * 0.6, z);
      root.rotation.set(Math.sin(t * 0.31) * 8e-3, -yaw, Math.sin(t * 0.47) * 0.022 + 0.01);
      root.updateMatrixWorld();
      const fl = 0.9 + 0.1 * Math.sin(t * 7.3) * Math.sin(t * 1.7);
      win.emissiveIntensity = 2.6 * fl;
      glow.begin();
      let n = 0;
      const W = [1, 0.68, 0.36], L = [1, 0.86, 0.62];
      for (let i = 0; i < 41; i++) {
        api.railPos(i, v);
        on[i] > 0 ? glow.set(n++, v.x, v.y + 0.2, v.z, L, 0.9 * on[i], 1.7) : glow.set(n++, v.x, v.y, v.z, L, 0, 1);
      }
      for (const [a, b, c] of lamps) {
        v.set(a, b, c).applyMatrix4(root.matrixWorld);
        glow.set(n++, v.x, v.y, v.z, W, 0.6 * fl, 1.9);
      }
      for (let i = 0; i < 14; i++) {
        v.set(3.4, i % 2 ? 7.8 : 10.1, 3 + i * 1.35).applyMatrix4(root.matrixWorld);
        glow.set(n++, v.x, v.y, v.z, W, 0.28 * fl, 3);
      }
      glow.done();
      (api.pl || []).forEach((p, i) => {
        if (p) {
          p.pos.set(-5.5, 9, [-18, 5, 20][i]).applyMatrix4(root.matrixWorld);
          p.intensity = 60 * fl;
        }
      });
    },
    snapshot: () => ({ ...pos, shown, on: [...on] }),
    restore(o) {
      if (o) {
        Object.assign(pos, o);
        shown = o.shown;
        on.set(o.on);
      }
    }
  };
  return api;
}
export {
  create as default
};
