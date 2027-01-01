import {
  TOP
} from "../core/part-QM752ERP.js";
import "../core/part-M3WFDSJA.js";

// js/world/flood.js
import * as THREE from "three";
var FULL = 3.78;
var KNEE = 0.5;
var FILL_S = 216;
var DRAIN_S = 20;
function create(ctx) {
  const F = ctx.state.flood, S = ctx.state;
  let mesh = null, rate = 0, snd = null, t = 0, wasOpen = false;
  const floaters = [], v = new THREE.Vector3(), dummy = new THREE.Object3D();
  let bits = null;
  const U = { time: { value: 0 }, flow: { value: 0 } };
  const api = {
    floaters,
    add: (f) => floaters.push(f),
    level: () => F.on ? TOP + F.y : -99,
    start() {
      F.on = true;
      F.y = Math.max(F.y, 0.01);
      F.rising = true;
      ctx.sys.audio?.play?.("splash_big", { pos: v.set(1.4, TOP - 0.5, 1.4), gain: 0.8 });
      ctx.bus.emit("flood", { on: true });
    },
    stop() {
      F.rising = false;
    },
    reset() {
      F.on = false;
      F.y = 0;
      F.rising = false;
      rate = 0;
      wasOpen = false;
      if (mesh) mesh.visible = false;
      if (bits) bits.visible = false;
    },
    async init() {
      if (!ctx.renderer) return;
      const g = new THREE.CircleGeometry(3.72, 64, 0, Math.PI * 2);
      g.rotateX(-Math.PI / 2);
      const m = new THREE.MeshStandardMaterial({ color: 726291, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.86, depthWrite: false });
      m.onBeforeCompile = (s) => {
        s.uniforms.fT = U.time;
        s.uniforms.fF = U.flow;
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 fW;").replace("#include <project_vertex>", "#include <project_vertex>\nfW = (modelMatrix * vec4(transformed, 1.)).xyz;");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 fW; uniform float fT, fF;").replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n{ vec2 p = fW.xz; vec2 g = vec2(0.); float a = 1.; for (int i = 0; i < 5; i++) { float fi = float(i); vec2 d = vec2(cos(fi * 2.4 + .5), sin(fi * 2.4 + .5)); float k = 2.2 * pow(1.7, fi), ph = dot(p, d) * k + fT * (1.1 + fi * .5); g += d * cos(ph) * a * .05; a *= .72; } g.y += fF * .1 * sin(p.y * 9. - fT * 9.); normal = normalize(normal + (viewMatrix * vec4(-g.x, 0., -g.y, 0.)).xyz); }");
      };
      mesh = new THREE.Mesh(g, m);
      mesh.name = "flood";
      mesh.visible = false;
      mesh.receiveShadow = true;
      mesh.renderOrder = 2;
      ctx.scene.add(mesh);
      const jar = new THREE.CylinderGeometry(0.05, 0.05, 0.13, 10), jm = new THREE.MeshStandardMaterial({ color: 10466216, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.5 });
      bits = new THREE.InstancedMesh(jar, jm, 14);
      bits.visible = false;
      bits.name = "flood jars";
      ctx.scene.add(bits);
      for (let i = 0; i < 14; i++) floaters.push({ x: Math.sin(i * 2.4) * (1 + i % 4 * 0.6), z: Math.cos(i * 2.4) * (1 + i % 4 * 0.6), a: i, jar: i });
    },
    fixed(dt) {
      if (!F.on) return;
      const open = S.door.open > 0.45 || S.door.hp <= 0;
      if (open && !wasOpen && F.y > 1) {
        ctx.bus.emit("flood:drain", {});
        ctx.sys.audio?.play?.("fall_sea", { pos: v.set(0, TOP + 1, 5), gain: 1 });
        if (Math.hypot(S.player.x, S.player.z) < 3.6 && S.player.y < TOP + F.y) ctx.sys.player?.push?.(0, 3.5);
      }
      wasOpen = open;
      if (open && F.y > KNEE) {
        F.y = Math.max(KNEE, F.y - (FULL - KNEE) / DRAIN_S * dt);
        rate = -1;
      } else if (F.rising && !open && F.y < FULL) {
        F.y = Math.min(FULL, F.y + FULL / FILL_S * dt);
        rate = 0.2;
      } else if (!F.rising) {
        F.y -= 0.01 * dt;
        rate = 0;
        if (F.y <= 0.01) {
          F.on = false;
          F.y = 0;
        }
      } else rate *= 0.95;
    },
    update(dt) {
      if (!mesh) return;
      const inT = S.player.room !== "outside" || Math.hypot(ctx.camera.position.x, ctx.camera.position.z) < 9;
      mesh.visible = F.on && inT;
      bits.visible = mesh.visible && F.y > 0.3;
      if (!mesh.visible) return;
      t += dt;
      U.time.value = t;
      U.flow.value += ((rate < 0 ? 1 : 0) - U.flow.value) * Math.min(1, dt * 2);
      mesh.position.y = TOP + F.y + Math.sin(t * 0.8) * 6e-3;
      if (!bits.visible) return;
      const up = F.y > 3.5 ? 1 : 0;
      for (const f of floaters) {
        f.x += Math.sin(t * 0.21 + f.a) * 0.03 * dt + (rate < 0 ? (0 - f.x) * 0.2 * dt : 0);
        f.z += Math.cos(t * 0.17 + f.a * 1.7) * 0.03 * dt + (rate < 0 ? (3 - f.z) * 0.25 * dt : 0);
        const r = Math.hypot(f.x, f.z);
        if (r > 3.3) {
          f.x *= 3.3 / r;
          f.z *= 3.3 / r;
        }
        if (f.jar === void 0) continue;
        dummy.position.set(f.x, TOP + F.y + Math.sin(t * 1.3 + f.a) * 0.012, f.z);
        dummy.rotation.set(1.35 + Math.sin(t + f.a) * 0.12, f.a + t * 0.05, Math.cos(t * 0.9 + f.a) * 0.1);
        dummy.updateMatrix();
        bits.setMatrixAt(f.jar, dummy.matrix);
      }
      bits.instanceMatrix.needsUpdate = true;
    },
    snapshot: () => ({ on: F.on, y: F.y, rising: F.rising }),
    restore(o) {
      if (o) Object.assign(F, o);
    }
  };
  return api;
}
export {
  DRAIN_S,
  FILL_S,
  FULL,
  KNEE,
  create as default
};
