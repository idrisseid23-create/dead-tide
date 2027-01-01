import {
  DOME_FRAG,
  DOME_VERT,
  SKY_UNIFORMS,
  cloudNoise
} from "../core/part-WS6F7EP6.js";
import {
  makeRng
} from "../core/part-2SAEKNQP.js";
import "../core/part-M3WFDSJA.js";

// js/env/sky.js
import * as THREE2 from "three";

// js/env/sky-bolt.js
import * as THREE from "three";
var MAIN = 44;
var BR = 6;
var BN = 11;
var SEG = MAIN + BR * BN;
function createBolt(scene) {
  const rng = makeRng(77), pos = new Float32Array(SEG * 4 * 3), side = new Float32Array(SEG * 4), idx = [];
  for (let i = 0; i < SEG; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute("aSide", new THREE.BufferAttribute(side, 1).setUsage(THREE.DynamicDrawUsage));
  g.setIndex(idx);
  const u = { uI: { value: 0 }, uRight: { value: new THREE.Vector3(1, 0, 0) }, uW: { value: 3 }, uHaze: { value: 1 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
    vertexShader: "attribute float aSide; uniform vec3 uRight; uniform float uW, uHaze; varying float vS, vH; void main(){ vS=sign(aSide); vec3 q=position-cameraPosition; vH=mix(1.,min(90.,exp(1.15/(max(q.y,0.)/length(q)+.06)-1.3)),uHaze)*min(1.,.25+abs(aSide)); float d=-(viewMatrix*vec4(position,1.)).z, w=max(uW*abs(aSide),d*.0042*(.35+.65*abs(aSide))*step(.001,abs(aSide))); gl_Position=projectionMatrix*viewMatrix*vec4(position+uRight*vS*w,1.); }",
    fragmentShader: "uniform float uI; varying float vS, vH; // vH: burns through the rain haze that lies thickest near the sea\n void main(){ float a=1.-abs(vS); gl_FragColor=vec4(vec3(.72,.8,1.)*(pow(a,2.)*.9+smoothstep(.45,.85,a)*8.)*uI*vH,1.); }"
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = -900;
  mesh.name = "bolt";
  scene.add(mesh);
  let n = 0, ox = 0, oy = 0, oz = 0, rx = 1, rz = 0;
  const seg = (a, ay, b, by, wa, wb) => {
    const ax = ox + rx * a, az = oz + rz * a, bx = ox + rx * b, bz = oz + rz * b;
    ay += oy;
    by += oy;
    const q = n * 12, s = n * 4;
    n++;
    for (let k = 0; k < 2; k++) {
      pos[q + k * 3] = ax;
      pos[q + k * 3 + 1] = ay;
      pos[q + k * 3 + 2] = az;
      pos[q + 6 + k * 3] = bx;
      pos[q + 7 + k * 3] = by;
      pos[q + 8 + k * 3] = bz;
    }
    side[s] = -wa;
    side[s + 1] = wa;
    side[s + 2] = -wb;
    side[s + 3] = wb;
  };
  return {
    // Foot of the bolt at (x,y0,z), cloud base at y1. (dx,dz) points from the camera to it.
    strike(x, y0, z, y1, dx, dz, scale, haze) {
      u.uHaze.value = haze;
      n = 0;
      ox = x;
      oy = y0;
      oz = z;
      rx = -dz;
      rz = dx;
      u.uRight.value.set(rx, 0, rz);
      u.uW.value = scale;
      const H = y1 - y0, step = H / MAIN;
      let px = (rng() - 0.5) * H * 0.5, py = H, vx = 0, b = 0;
      for (let i = 0; i < MAIN; i++) {
        const left = MAIN - i, nx = i === MAIN - 1 ? 0 : px - px / left + (vx = vx * 0.35 + (rng() - 0.5) * step * 1.9), ny = py - step, w = 1 - 0.35 * i / MAIN;
        seg(px, py, nx, ny, w, w);
        if (b < BR && i > 4 && i < MAIN - 10 && rng() < 0.2) {
          b++;
          let qx = nx, qy = ny;
          const d = (rng() < 0.5 ? -1 : 1) * (0.7 + rng() * 0.9);
          for (let k = 0; k < BN; k++) {
            const ex = qx + (d * 0.7 + (rng() - 0.5) * 1.7) * step * 0.8, ey = qy - step * (0.35 + rng() * 0.7);
            seg(qx, qy, ex, ey, 0.5 * (1 - k / BN) + 0.08, 0.5 * (1 - (k + 1) / BN) + 0.05);
            qx = ex;
            qy = ey;
          }
        }
        px = nx;
        py = ny;
      }
      while (n < SEG) seg(0, -999, 0, -999, 0, 0);
      g.attributes.position.needsUpdate = g.attributes.aSide.needsUpdate = true;
    },
    show(i) {
      mesh.visible = i > 0.01;
      u.uI.value = i;
    }
  };
}

// js/env/sky.js
var lerp = (a, b, t) => a + (b - a) * t;
var clamp = (v, a, b) => Math.min(b, Math.max(a, v));
var sm = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
var RAD = Math.PI / 180;
var CLEAR = [34e-4, 72e-4, 98e-4, 78e-4, 0.015, 0.0165];
var MURK = [3e-3, 54e-4, 6e-3, 52e-4, 92e-4, 96e-4];
var DAWN = [0.115, 0.15, 0.185, 0.33, 0.315, 0.285];
var DAWNMURK = [0.16, 0.175, 0.185, 0.25, 0.25, 0.245];
function create(ctx) {
  const E = ctx.state.env, W = ctx.state.weather, noise = cloudNoise(makeRng(4242)), fl = { t: -9, k: 0, two: 0.2, x: 0, z: -1, bolt: 0 };
  Object.assign(E, { moon: 0.5, sun: 0, sunDir: [0.8, -0.2, 0.4], ambientColor: [0.02, 0.035, 0.04], zenith: [0, 0, 0], horizon: [0, 0, 0], flash: 0, flashDir: [0, 0.2, -1] });
  const cloud = new THREE2.Vector4(0.5, 0.3, 0, 1), drift = new THREE2.Vector4(), lit = new THREE2.Vector3(), dark = new THREE2.Vector3(), rot = new THREE2.Matrix3(), stars = new THREE2.Vector2(1, 0);
  const uniforms = { ...SKY_UNIFORMS, uCloudTex: { value: noise.tex }, uCloud: { value: cloud }, uDrift: { value: drift }, uCloudLit: { value: lit }, uCloudDark: { value: dark }, uStarRot: { value: rot }, uStars: { value: stars }, uLid: { value: 0 } }, bk = { on: 0, t: 0, off: 0 }, look = new THREE2.Vector3();
  let dome, envScene, pmrem, envRT, bolt, envAge = 99, envDawn = -1, envK = 0.6, tick = 0, lastStep = -1;
  const m4 = new THREE2.Matrix4(), pole = new THREE2.Vector3(0, Math.sin(58.8 * RAD), -Math.cos(58.8 * RAD));
  const put = (v, a) => {
    v.x = a[0];
    v.y = a[1];
    v.z = a[2];
  };
  const dirOf = (out, az, alt) => {
    out[0] = Math.sin(az * RAD) * Math.cos(alt * RAD);
    out[1] = Math.sin(alt * RAD);
    out[2] = -Math.cos(az * RAD) * Math.cos(alt * RAD);
  };
  const cloudAt = (x, y, z) => {
    const k = 0.17 / (y + 0.11), u = x * k, v = z * k, n = noise.R(u + drift.x, v + drift.y) * 0.72 + noise.R(u * 3.37 + drift.z, v * 3.37 + drift.w) * 0.2 + noise.B(u * 3.37 + drift.z, v * 3.37 + drift.w) * 0.12 - 0.02;
    return sm(cloud.x, cloud.x + cloud.y, n);
  };
  function solve() {
    const h = ctx.state.clock.h, step = Math.round(h / 0.04);
    if (step !== lastStep) {
      lastStep = step;
      const q = step * 0.04;
      dirOf(E.moonDir, 128 + q * 15.5 + bk.off, 20 + 30 * Math.sin((q + 2.2) / 12.5 * Math.PI));
      dirOf(E.sunDir, 116 + Math.max(0, q - 9) * 6, -9 + 15 * sm(8.9, 10.15, q));
    }
    const dawn = E.dawn = sm(8.95, 10, h), c = W.cloud, murk = sm(0.35, 0.95, c), st = W.storm, day = dawn * dawn * 0.55 + dawn * 0.45;
    cloud.x = 1.02 - c * 1.12;
    cloud.y = 0.3 + 0.75 * c * c;
    cloud.z = 3.5 * sm(0.72, 1, c);
    cloud.w = 1;
    const occ = cloudAt(E.moonDir[0], E.moonDir[1], E.moonDir[2]), clear = Math.exp(-occ * 3.2 - cloud.z) * (1 - 0.55 * sm(0.1, 1, W.fog)) * (1 - 0.7 * W.rain);
    E.moon += (clear - E.moon) * 0.08;
    W.moon = E.moon;
    const open = 1 - murk * 0.75;
    E.sun = sm(9.25, 9.95, h) * (1 - 0.8 * murk) * (1 - 0.6 * W.fog);
    for (let i = 0; i < 3; i++) {
      const nz = lerp(CLEAR[i], MURK[i], murk) * (1 - 0.45 * st), nh = lerp(CLEAR[i + 3], MURK[i + 3], murk) * (1 - 0.4 * st);
      E.zenith[i] = lerp(nz, lerp(DAWN[i], DAWNMURK[i], murk), day);
      E.horizon[i] = lerp(nh, lerp(DAWN[i + 3], DAWNMURK[i + 3], murk), day);
      E.ambientColor[i] = (E.zenith[i] * 0.6 + E.horizon[i] * 0.4) * 2.6 + [6e-3, 75e-4, 85e-4][i] * E.moon * (1 - day);
    }
    E.ambient = E.ambientColor[1] / 0.037;
    put(SKY_UNIFORMS.uSkyZen.value, E.zenith);
    put(SKY_UNIFORMS.uSkyHor.value, E.horizon);
    put(SKY_UNIFORMS.uSkyAmb.value, E.ambientColor);
    put(SKY_UNIFORMS.uMoonDir.value, E.moonDir);
    put(SKY_UNIFORMS.uSunDir.value, E.sunDir);
    const mk = (1 - day) * open * (1 - 0.6 * W.fog);
    SKY_UNIFORMS.uMoonCol.value.set(0.145 * mk, 0.185 * mk, 0.2 * mk);
    const sk = sm(8.9, 9.8, h) * (1 - 0.55 * murk);
    SKY_UNIFORMS.uSunCol.value.set(0.95 * sk, 0.68 * sk, 0.42 * sk);
    const lk = lerp(1, 0.22, murk) * (1 - 0.6 * st) * (1 - day);
    lit.set(0.055 * lk, 0.078 * lk, 0.088 * lk);
    const dk = lerp(0.55, 0.8, murk) * (1 - 0.35 * st);
    dark.set(lerp(52e-4, 0.17, day) * dk, lerp(88e-4, 0.175, day) * dk, lerp(98e-4, 0.185, day) * dk);
    stars.x = (1 - sm(0, 0.6, day)) * (1 - 0.5 * murk);
    stars.y = ctx.time.now;
  }
  ctx.bus.on("lightning", (e) => {
    const far = Math.max(60, e.dist);
    fl.t = ctx.time.now;
    fl.k = e.tower ? 1.6 : clamp(1.35 / (1 + (far / 2600) ** 1.6), 0.05, 1.3);
    fl.two = 0.17 + ctx.time.now * 7.31 % 1 * 0.1;
    fl.x = Math.sin(e.bearing);
    fl.z = -Math.cos(e.bearing);
    E.flashDir[0] = fl.x * 0.97;
    E.flashDir[1] = 0.24;
    E.flashDir[2] = fl.z * 0.97;
    SKY_UNIFORMS.uFlash.value.set(fl.x * 0.97, 0.24, fl.z * 0.97, 0);
    fl.bolt = 0;
    if (bolt && !e.tower && far < 7e3) {
      const c = ctx.camera.position, r = Math.min(far, 2100), k = r / far;
      fl.bolt = 1;
      bolt.strike(c.x + fl.x * r, -2, c.z + fl.z * r, 950 * k + 60, fl.x, fl.z, Math.max(0.8, 3.4 * k * (r / 900)), Math.min(1, W.rain * 1.3));
    }
  });
  function blink(dt) {
    ctx.camera.getWorldDirection(look);
    const M = E.moonDir, seen = look.x * M[0] + look.y * M[1] + look.z * M[2] > 0.62;
    bk.t += dt;
    let lid = 0;
    if (bk.on === 1) {
      if (!seen && bk.t > 0.5 || bk.t > 20) {
        bk.on = 2;
        bk.t = 0;
        bk.off = -64;
        lastStep = -1;
      }
    } else if (bk.on === 2) {
      if (seen || bk.t > 90) {
        bk.on = 3;
        bk.t = 0;
      }
    } else {
      const t = bk.t, b = (a, w) => sm(a, a + 0.13, t) * (1 - sm(a + 0.13 + w, a + 0.45 + w, t));
      lid = Math.max(b(2.2, 0.05), b(3.3, 0.5));
      if (t > 6 && (!seen || t > 60)) {
        bk.on = 0;
        bk.off = 0;
        lastStep = -1;
      }
    }
    uniforms.uLid.value = lid;
  }
  function flash() {
    const t = ctx.time.now - fl.t;
    if (t > 1.2) {
      E.flash = 0;
      SKY_UNIFORMS.uFlash.value.w = 0;
      bolt?.show(0);
      return;
    }
    let f;
    if (ctx.settings?.flashes === false) {
      f = Math.sin(clamp(t / 1.1, 0, 1) * Math.PI) * 0.22;
      bolt?.show(0);
    } else {
      const p = (a) => t < a ? 0 : Math.min(1, (t - a) / 0.012) * Math.exp(-(t - a) / 0.06);
      f = p(0) * 0.8 + p(fl.two) + 0.1 * Math.exp(-t / 0.22);
      bolt?.show(fl.bolt * clamp(f * 1.4, 0, 1));
    }
    E.flash = f * fl.k;
    SKY_UNIFORMS.uFlash.value.w = E.flash;
  }
  function env() {
    const d = ctx.state.env.dawn;
    envAge += 1 / 60;
    if (envRT && envAge < 22 && Math.abs(d - envDawn) < 0.06) return;
    envAge = 0;
    envDawn = d;
    const old = envRT, tgt = ctx.renderer.getRenderTarget();
    envRT = pmrem.fromScene(envScene, 0.02, 0.1, 20, { size: 64 });
    ctx.renderer.setRenderTarget(tgt);
    ctx.scene.environment = envRT.texture;
    ctx.cfg.envMap = envRT.texture;
    old?.dispose();
  }
  return {
    uniforms: SKY_UNIFORMS,
    cloudNoise: noise,
    moonBlink() {
      if (!bk.on) {
        bk.on = 1;
        bk.t = 0;
      }
    },
    refreshEnv() {
      envAge = 99;
    },
    init() {
      solve();
      if (!ctx.renderer) return;
      const mk = (defines) => new THREE2.ShaderMaterial({ uniforms, defines, vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, side: THREE2.BackSide, depthWrite: false, fog: false, toneMapped: false });
      dome = new THREE2.Mesh(new THREE2.SphereGeometry(2600, 32, 20), mk({}));
      dome.name = "sky";
      dome.frustumCulled = false;
      dome.renderOrder = -1e3;
      dome.castShadow = dome.receiveShadow = false;
      ctx.scene.add(dome);
      envScene = new THREE2.Scene();
      envScene.add(new THREE2.Mesh(new THREE2.SphereGeometry(10, 24, 16), mk({ SKY_ENV: 1 })));
      pmrem = new THREE2.PMREMGenerator(ctx.renderer);
      bolt = createBolt(ctx.scene);
      ctx.cfg.sky = { dome };
    },
    reset() {
      lastStep = -1;
      fl.t = -9;
      bk.on = bk.off = 0;
      uniforms.uLid.value = 0;
      E.flash = 0;
      solve();
      E.moon = W.moon = Math.exp(-cloudAt(E.moonDir[0], E.moonDir[1], E.moonDir[2]) * 3.2 - cloud.z);
      envAge = 99;
    },
    fixed(dt) {
      const s = (5 + W.wind * 0.9) * 45e-6 * dt * 1.6, x = Math.sin(W.windDir) * s, z = -Math.cos(W.windDir) * s;
      drift.x -= x;
      drift.y -= z;
      drift.z -= x * 4.1;
      drift.w -= z * 4.1;
      flash();
      if (bk.on) blink(dt);
      if (tick++ % 6 === 0) solve();
    },
    update(dt = 0) {
      if (!dome) return;
      dome.position.copy(ctx.camera.position);
      const a = -(ctx.state.clock.h + 3) * 15 * RAD;
      m4.makeRotationAxis(pole, a);
      rot.setFromMatrix4(m4);
      env();
      const room = ctx.state.player.room, want = !room || room === "outside" || room === "balcony" ? 0.6 : room === "lamp" ? 0.3 : 0.05;
      envK += (want - envK) * Math.min(1, dt * 3);
      ctx.scene.environmentIntensity = envK;
    }
  };
}
export {
  create as default
};
