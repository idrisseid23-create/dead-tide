import {
  FOG,
  fogBetween
} from "../core/part-VD4CFG3I.js";
import {
  LAMP_Y,
  ROOMS
} from "../core/part-QM752ERP.js";
import "../core/part-M3WFDSJA.js";

// js/render/lights.js
import * as THREE from "three";
var LAMP = "#FFF1C9";
var BEAM_CD = 76e3;
var MIRROR_CD = 2600;
var ROOM_CD = 420;
var FLASH_CD = 80;
var POOL = { low: 2, medium: 3, high: 4 };
var LENS_R = 0.7;
var SPREAD = 0.036;
var clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
var smooth = (t) => t * t * (3 - 2 * t);
var wob = (t, s) => Math.sin(t * 7.3 + s) * 0.5 + Math.sin(t * 17.9 + s * 2.1) * 0.3 + Math.sin(t * 41.7 + s * 0.7) * 0.2;
function makeCookie(n = 256) {
  const d = new Uint8Array(n * n * 4), hot = Math.tan(12 * Math.PI / 180) / Math.tan(25 * Math.PI / 180);
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) {
    const u = (x + 0.5) / n * 2 - 1, v = (y + 0.5) / n * 2 - 1, r = Math.hypot(u, v), a = Math.atan2(v, u), r2 = Math.hypot(u - 0.035, v + 0.02);
    let k = 0.17 * (1 - smooth(clamp((r - 0.55) / 0.43))) + 0.83 * (1 - smooth(clamp((r2 - hot * 0.42) / (hot * 0.86))));
    k *= 1 + 0.1 * Math.sin(r2 * 58) * Math.exp(-r2 * 2.2) + 0.05 * Math.sin(r * 23 + 1.3);
    k *= 1 - 0.16 * Math.exp(-((r2 - 0.1) ** 2) / 12e-4);
    k *= 1 + 0.05 * Math.sin(a * 3 + 0.6) * clamp(r * 1.6);
    k += 0.016 * Math.exp(-((r - 0.8) ** 2) / 4e-3);
    k *= 1 - smooth(clamp((r - 0.74) / 0.25));
    if (r >= 0.99) k = 0;
    const c = clamp(k), edge = clamp((r - hot * 0.6) * 1.6);
    d[i] = 255 * c * (1 - 0.05 * edge);
    d[i + 1] = 255 * c;
    d[i + 2] = 255 * clamp(c * (1 + 0.07 * edge));
    d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.name = "flash cookie";
  t.needsUpdate = true;
  return t;
}
function create(ctx) {
  const { state, bus, scene, settings, renderer } = ctx, S = state, aim = (t) => {
    scene.add(t);
    return t;
  };
  const beam = new THREE.SpotLight(LAMP, 0, 900, Math.atan(SPREAD), 0.38, 2), flash = new THREE.SpotLight("#EFF6FF", 0, 60, 25 * Math.PI / 180, 0.12, 2), moon = new THREE.DirectionalLight("#93C3EE", 0), hemi = new THREE.HemisphereLight("#5E989F", "#1B2A2A", 0.13);
  beam.name = "beam";
  flash.name = "flashlight";
  moon.name = "moon";
  aim(beam.target);
  aim(flash.target);
  aim(moon.target);
  scene.add(beam, flash, moon, hemi);
  beam.castShadow = flash.castShadow = true;
  beam.shadow.bias = -6e-5;
  beam.shadow.normalBias = 0.03;
  beam.shadow.radius = 1.6;
  flash.shadow.bias = -35e-5;
  flash.shadow.normalBias = 0.012;
  flash.shadow.radius = 2.2;
  flash.shadow.camera.near = 0.3;
  moon.shadow.bias = -6e-4;
  moon.shadow.normalBias = 0.06;
  moon.shadow.radius = 1.5;
  Object.assign(moon.shadow.camera, { near: 1, far: 190, left: -44, right: 44, top: 44, bottom: -44 });
  for (const l of [beam, flash, moon]) l.shadow.autoUpdate = false;
  if (renderer) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    flash.map = makeCookie();
  }
  const handles = [], pool = [];
  let seq = 0;
  function practical({ pos, color = "#FFD9A0", intensity = 8, flicker = 0, room = null, range = 9, halo = 1 } = {}) {
    const h = { pos: pos || new THREE.Vector3(), color: new THREE.Color(color), intensity, flicker, room, range, halo, on: true, now: 0, score: 0, slot: -1, seed: seq++ * 2.399 % 6.28, remove() {
      const i = handles.indexOf(h);
      if (i >= 0) handles.splice(i, 1);
      h.on = false;
      h.intensity = 0;
    } };
    handles.push(h);
    return h;
  }
  const lens = practical({ pos: new THREE.Vector3(0, LAMP_Y, 0), color: LAMP, intensity: 0, room: "lamp", range: 15, halo: 0 });
  function sizePool() {
    const n = POOL[ctx.quality.name] ?? 3;
    while (pool.length < n) {
      const l = new THREE.PointLight(16777215, 0, 9, 2);
      l.name = "lamp " + pool.length;
      scene.add(l);
      pool.push({ l, h: null, k: 0 });
    }
    while (pool.length > n) {
      const p = pool.pop();
      if (p.h) p.h.slot = -1;
      scene.remove(p.l);
    }
  }
  function applyLevel() {
    const q = ctx.quality;
    sizePool();
    beam.shadow.mapSize.set(q.beamMap, q.beamMap);
    flash.shadow.mapSize.set(q.flashMap, q.flashMap);
    moon.castShadow = q.moonMap > 0;
    if (q.moonMap) moon.shadow.mapSize.set(q.moonMap, q.moonMap);
    age.beam = age.flash = age.moon = 999;
  }
  const flickerOf = (h, t) => {
    const f2 = h.flicker;
    if (!f2) return 1;
    const s = h.seed, A = ctx.state.weather, w = h.room ? 0 : Math.min(1, (A.now || 0) / 20);
    if (f2 === "fire") return 0.82 + 0.2 * wob(t * 0.9, s) + 0.08 * wob(t * 2.6, s + 1) - w * (0.22 * A.gust - 0.24 * wob(t * 1.9, s + 2));
    if (f2 === "tube") return wob(t * 0.7, s) > 0.62 && wob(t * 6, s) > 0 ? 0.25 : 0.97 + 0.03 * Math.sin(t * 90);
    if (f2 === "gen") return 0.93 + 0.07 * Math.sin(t * 27) + 0.05 * wob(t, s);
    if (f2 === "bulb") return 0.97 + 0.03 * wob(t * 1.4, s) - (wob(t * 0.31, s) > 0.86 ? 0.35 : 0);
    return 1 - f2 * (0.3 + 0.35 * wob(t, s));
  };
  const v = new THREE.Vector3(), f = new THREE.Vector3(), up = new THREE.Vector3(), right = new THREE.Vector3(), fdir = new THREE.Vector3(0, 0, -1), lastBeam = new THREE.Vector3(), lastMoon = new THREE.Vector3(), lastAt = new THREE.Vector3(1e9, 0, 0), moonDir = new THREE.Vector3(0.3, 0.7, -0.5).normalize(), strikeDir = new THREE.Vector3(0, 1, 0), white = new THREE.Color("#EAF3FF"), moonCol = new THREE.Color("#93C3EE"), sunCol = new THREE.Color("#FFD9B8");
  const info = { pos: new THREE.Vector3(0, LAMP_Y, 0), dir: new THREE.Vector3(1, 0, 0), right: new THREE.Vector3(0, 0, 1), cos: 1, start: LENS_R / SPREAD, halfWidth: 0, mode: "sea", level: 0 }, age = { beam: 999, flash: 999, moon: 999 };
  let frame = 0, lit = 0, flashLit = 0, beamMoved = true, hardCut = true, inside = 0, moonPower = 0, stormMoon = false, mode = "";
  const pulses = new Float64Array(8).fill(-99);
  let pi = 0, bolt = null;
  const boltS = { t: -99, amp: 0, second: 0, soft: false };
  const recent = (now) => {
    let n = 0;
    for (const p of pulses) if (now - p < 1.05) n++;
    return n;
  }, mark = (t) => {
    pulses[pi] = t;
    pi = (pi + 1) % 8;
  };
  function strike(dist = 800, bearing = 0) {
    const now = ctx.time.now, n = recent(now);
    if (n >= 3) return false;
    const two = n + 2 <= 3;
    boltS.t = now;
    boltS.soft = settings.flashes === false;
    boltS.amp = clamp(1.15 - dist / 4200, 0.18, 1);
    boltS.second = two && !boltS.soft ? 0.17 + now * 7.31 % 1 * 0.1 : 0;
    mark(now);
    if (boltS.second) mark(now + boltS.second);
    bolt = boltS;
    const el = clamp(Math.atan2(700, Math.max(dist, 200)), 0.32, 1.1);
    strikeDir.set(Math.sin(bearing) * Math.cos(el), Math.sin(el), -Math.cos(bearing) * Math.cos(el));
    age.moon = 999;
    return true;
  }
  bus.on("lightning", (e) => strike(e?.dist, e?.bearing));
  function boltNow() {
    if (!bolt) return 0;
    const t = ctx.time.now - bolt.t;
    if (t < 0 || t > 1.4) {
      bolt = null;
      return 0;
    }
    if (bolt.soft) return bolt.amp * 0.28 * Math.sin(Math.PI * clamp(t / 1.2)) ** 2;
    const one = (x, d) => x < 0 ? 0 : x < 0.016 ? 1 : Math.exp(-(x - 0.016) / d);
    return bolt.amp * clamp(0.8 * one(t, 0.05) + (bolt.second ? one(t - bolt.second, 0.085) : 0));
  }
  function placeBeam(dt) {
    const L = S.lamp, b = L.beam, was = mode, half = b.half || LENS_R, grow = b.spread || SPREAD, back = half / grow;
    let cd = BEAM_CD * (SPREAD / grow) ** 2, angle = Math.atan(grow), near = back + 5;
    info.halfWidth = 0;
    info.start = back;
    const sy = Math.sin(b.yaw), cy = Math.cos(b.yaw), cp = Math.cos(b.pitch), known = b.dx !== void 0;
    info.right.set(cy, 0, sy);
    const room = typeof b.shaft === "string" && b.shaft !== "down" ? ROOMS.find((x) => x.id === b.shaft) : null;
    if (room) {
      mode = "room";
      info.dir.set(sy, -0.06, -cy).normalize();
      info.pos.set(0, room.y + 1.4, 0);
      angle = 0.42;
      cd = ROOM_CD;
      near = 0.45;
      info.start = 0.15;
    } else if (b.shaft) {
      mode = "shaft";
      info.dir.set(0, -1, 0);
      info.pos.set(0, LAMP_Y + back, 0);
      near = back + 1.2;
      cd *= 0.5;
    } else if (b.mirror && b.strip !== false) {
      mode = "mirror";
      const k = 0.46;
      info.dir.set(sy * Math.sin(k), -Math.cos(k), -cy * Math.sin(k));
      if (known) info.pos.set(b.ox, b.oy, b.oz);
      else info.pos.set(sy * 4.6, LAMP_Y - 0.9, -cy * 4.6);
      angle = 0.53;
      cd = MIRROR_CD;
      near = 0.8;
      info.start = 0.25;
      info.halfWidth = 2.5 * grow / SPREAD;
    } else {
      mode = "sea";
      info.dir.set(sy * cp, Math.sin(b.pitch), -cy * cp);
      info.pos.set(0, LAMP_Y, 0);
      if (b.mirror) {
        near = back + 0.7;
        if (known) info.pos.set(b.ox, b.oy, b.oz);
      }
      info.pos.addScaledVector(info.dir, -back);
    }
    info.mode = mode;
    info.cos = Math.cos(angle);
    beam.angle = angle;
    beam.penumbra = mode === "sea" || mode === "shaft" ? 0.38 : 0.3;
    if (mode !== was) hardCut = true;
    if (beam.shadow.camera.near !== near) {
      beam.shadow.camera.near = near;
      beam.shadow.camera.updateProjectionMatrix();
    }
    const want = clamp(L.level);
    lit = dt > 0 && !hardCut ? lit + (want - lit) * (1 - Math.exp(-dt * 9)) : want;
    if (lit < 2e-3) lit = 0;
    info.level = lit;
    const sag = lit > 0 && lit < 0.45 ? 1 - (0.45 - lit) * 0.5 * Math.max(0, wob(ctx.time.now * 0.8, 3)) : 1, power = Math.pow(lit, 1.15) * sag;
    beam.intensity = cd * power;
    lens.intensity = 26 * power;
    beam.position.copy(info.pos);
    beam.target.position.copy(info.pos).addScaledVector(info.dir, 20);
    beamMoved = hardCut || lastBeam.distanceToSquared(info.dir) > 1e-9;
    const turn = lastBeam.distanceTo(info.dir);
    lastBeam.copy(info.dir);
    FOG[16] = info.start;
    FOG[17] = info.halfWidth;
    FOG[18] = 0.7;
    FOG[20] = info.right.x;
    FOG[21] = 0;
    FOG[22] = info.right.z;
    api.keep = hardCut ? 0 : clamp(0.88 - turn * 14, 0.45, 0.88);
    hardCut = false;
  }
  function placeFlash(dt, cam, move) {
    const P = S.player, e = cam.matrixWorld.elements;
    right.set(e[0], e[1], e[2]);
    up.set(e[4], e[5], e[6]);
    f.set(-e[8], -e[9], -e[10]);
    if (dt <= 0 || fdir.dot(f) < 0.7) fdir.copy(f);
    else {
      fdir.lerp(f, 1 - Math.exp(-dt * 13)).normalize();
      if (fdir.dot(f) < 0.985) fdir.lerp(f, 0.35).normalize();
    }
    const b = clamp(P.battery ?? 1), t = ctx.time.now;
    let k = b > 0.2 ? 1 : 0.38 + 0.62 * b / 0.2;
    if (b <= 0) k = 0.035;
    else if (b < 0.2) {
      const w = wob(t * 0.55, 1.7), bad = 1 - b / 0.2;
      if (w > 0.78 - bad * 0.45) k *= 0.25 + 0.5 * Math.max(0, wob(t * 3.1, 0.4));
      k *= 1 - 0.08 * bad * (1 + wob(t, 2));
    }
    const want = P.flash ? k : 0;
    flashLit = dt > 0 ? flashLit + (want - flashLit) * (1 - Math.exp(-dt * 38)) : want;
    if (flashLit < 2e-3) flashLit = 0;
    flash.intensity = FLASH_CD * flashLit;
    if (!move) return;
    const sh = 25e-4 + 6e-3 * clamp((P.fear || 0) * 0.01 + (P.cold || 0) * 5e-3);
    if (api.flashAnchor) v.setFromMatrixPosition(api.flashAnchor.matrixWorld);
    else v.setFromMatrixPosition(cam.matrixWorld).addScaledVector(right, 0.21).addScaledVector(up, -0.25).addScaledVector(f, 0.1);
    flash.position.copy(v);
    flash.target.position.copy(v).addScaledVector(fdir, 10).addScaledVector(right, sh * 10 * wob(t * 0.35, 5) - 0.12).addScaledVector(up, sh * 10 * wob(t * 0.31, 9) + 0.12);
    const at = ctx.titleShot || ctx.camHold?.flashAt;
    if (at) flash.target.position.copy(at).addScaledVector(right, 0.02 * wob(t * 0.35, 5)).addScaledVector(up, 0.02 * wob(t * 0.31, 9));
  }
  function placeMoon(cam) {
    const W = S.weather, E = S.env, m = E.moonDir, b = boltNow();
    api.flash01 = b;
    if (m) moonDir.set(m[0] ?? m.x, m[1] ?? m.y, m[2] ?? m.z).normalize();
    v.setFromMatrixPosition(cam.matrixWorld);
    const through = fogBetween(v.y, 120, 120 / Math.max(0.2, moonDir.y) * 0.5);
    moonPower = clamp(moonDir.y * 8) * (E.moon !== void 0 ? clamp(E.moon) : clamp(W.moon ?? 0.5) * (1 - 0.94 * clamp(W.cloud ?? 0)) * (1 - 0.5 * clamp(W.rain || 0))) * through;
    const sun = clamp(E.sun || 0), day = sun > 0.03 && (E.sunDir?.[1] ?? 0) > 0.01;
    if (day) moonDir.set(E.sunDir[0], E.sunDir[1], E.sunDir[2]).normalize();
    const storm = b > 4e-3, dim = ctx.quality.moonMap ? 1 : 1 - 0.96 * inside;
    if (storm !== stormMoon) {
      stormMoon = storm;
      age.moon = 999;
    }
    moon.color.copy(storm ? white : day ? sunCol : moonCol);
    moon.intensity = (storm ? 7.5 * b : day ? 1.9 * sun : 0.42 * moonPower) * dim;
    api.moonGlow = (day ? sun * 0.2 : moonPower * 0.012) * (1 - inside);
    if (day) moonPower = sun;
    const d = storm ? strikeDir : moonDir, gx = Math.round(v.x / 8) * 8, gz = Math.round(v.z / 8) * 8, gy = Math.round(v.y / 8) * 8;
    if (d.distanceToSquared(lastMoon) > 9e-6 || gx !== lastAt.x || gy !== lastAt.y || gz !== lastAt.z) {
      lastMoon.copy(d);
      lastAt.set(gx, gy, gz);
      age.moon = 999;
    }
    moon.target.position.copy(lastAt);
    moon.position.copy(lastAt).addScaledVector(lastMoon, 95);
    inside = S.player.room && S.player.room !== "outside" ? 1 : S.player.sheltered ? 0.8 : 0;
    const a = E.ambientColor, room = (1 - 0.62 * inside) * (1 + 0.5 * moonPower);
    if (a) {
      hemi.color.setRGB(a[0] * 0.8 + 4e-3, a[1] * 0.94 + 5e-3, a[2] * 0.94 + 5e-3);
      hemi.groundColor.copy(hemi.color).multiplyScalar(0.3);
      hemi.intensity = 1.5 * room;
    } else {
      const dawn = clamp(E.dawn || 0);
      hemi.color.setRGB(0.15 + 0.22 * dawn, 0.3 + 0.09 * dawn, 0.33 + 0.07 * dawn);
      hemi.intensity = 0.24 * (E.ambient ?? 1) * room * (1 + 11 * dawn);
    }
    if (storm) {
      hemi.color.lerp(white, b * 0.8);
      hemi.intensity = hemi.intensity * (1 - b * 0.8) + b * 0.9 * (1 - 0.75 * inside);
    }
  }
  function placeLamps(dt, cam) {
    v.setFromMatrixPosition(cam.matrixWorld);
    const room = S.player.room || "outside", t = ctx.time.now, here = ROOMS.findIndex((r) => r.id === room);
    for (let i = 0; i < handles.length; i++) {
      const h = handles[i];
      h.now = h.on && h.intensity > 3e-3 ? h.intensity * Math.max(0, flickerOf(h, t)) : 0;
      if (!h.now) {
        h.score = 0;
        continue;
      }
      const d2 = v.distanceToSquared(h.pos), r = h.room ? ROOMS.findIndex((x) => x.id === h.room) : -1;
      let k = 1;
      if (here >= 0) k = r === here ? 6 : r >= 0 && Math.abs(r - here) === 1 ? 0.6 : r >= 0 ? 0 : 0.5;
      else if (r >= 0 && h !== lens) k = 0.15;
      h.score = d2 > 70 * 70 ? 0 : k * h.intensity / (d2 + 4) * (h.slot >= 0 ? 1.3 : 1);
    }
    for (let n = 0; n < pool.length; n++) {
      let best = null;
      for (let i = 0; i < handles.length; i++) {
        const h = handles[i];
        if (h.score > 0 && h.pick !== frame && (!best || h.score > best.score)) best = h;
      }
      if (best) best.pick = frame;
    }
    for (let n = 0; n < pool.length; n++) {
      const p = pool[n], stay = p.h && p.h.pick === frame && p.h.on;
      p.k = dt > 0 ? clamp(p.k + (stay ? dt * 5 : -dt * 5)) : stay ? 1 : 0;
      if (!stay && p.k <= 0) {
        if (p.h) p.h.slot = -1;
        p.h = null;
        for (let i = 0; i < handles.length; i++) {
          const h = handles[i];
          if (h.pick === frame && h.slot < 0) {
            p.h = h;
            h.slot = n;
            if (dt <= 0) p.k = 1;
            break;
          }
        }
      }
      if (p.h) {
        p.l.position.copy(p.h.pos);
        p.l.color.copy(p.h.color);
        p.l.distance = p.h.range;
        p.l.intensity = p.h.now * p.k;
      } else p.l.intensity = 0;
    }
  }
  function schedule() {
    let left = ctx.quality.shadows || 1;
    age.beam++;
    age.flash++;
    age.moon++;
    doBeam = doFlash = doMoon = false;
    const moonOn = moon.castShadow && (stormMoon || moonPower > 0.02), wantFlash = flashLit > 0 || S.player.flash, wantBeam = S.lamp.level > 0 || lit > 0, moonBad = age.moon >= 999;
    if (stormMoon && moon.castShadow && moonBad) {
      doMoon = true;
      left--;
    }
    if (left > 0 && wantFlash && !(left === 1 && wantBeam && age.beam > (beamMoved ? 1 : 5) && age.flash < 3)) {
      doFlash = true;
      left--;
    }
    if (left > 0 && wantBeam && (beamMoved || age.beam > 2)) {
      doBeam = true;
      left--;
    }
    if (!doMoon && moonOn && (moonBad || age.moon > 12)) {
      if (left > 0) {
        doMoon = true;
        left--;
      } else if (moonBad && doBeam && frame % 4 === 0) {
        doMoon = true;
        doBeam = false;
      }
    }
  }
  let doBeam = false, doFlash = false, doMoon = false;
  const api = {
    beam,
    flash,
    moon,
    hemi,
    practical,
    strike,
    beamInfo: info,
    moonDir,
    flash01: 0,
    moonGlow: 0,
    keep: 0.85,
    flashAnchor: null,
    handles,
    shadowsDrawn: 0,
    lens,
    beamNear(p) {
      if (!lit) return 0;
      v.copy(p).sub(info.pos);
      const along = v.dot(info.dir);
      if (along < info.start) return 0;
      const off = Math.sqrt(Math.max(0, v.lengthSq() - along * along)), w = along * Math.sqrt(1 - info.cos * info.cos);
      return lit * Math.exp(-Math.max(0, off - w) / 4) * clamp(60 / (along + 20));
    },
    // called by render just before drawing, when the camera has its final place for this frame
    sync(dt) {
      frame++;
      const cam = ctx.camera, q = ctx.quality;
      if (beam.shadow.mapSize.x !== q.beamMap) {
        beam.shadow.mapSize.set(q.beamMap, q.beamMap);
        age.beam = 999;
      }
      if (flash.shadow.mapSize.x !== q.flashMap) {
        flash.shadow.mapSize.set(q.flashMap, q.flashMap);
        age.flash = 999;
      }
      if (moon.castShadow && q.moonMap && moon.shadow.mapSize.x !== q.moonMap) {
        moon.shadow.mapSize.set(q.moonMap, q.moonMap);
        age.moon = 999;
      }
      placeBeam(dt);
      placeMoon(cam);
      schedule();
      placeFlash(dt, cam, doFlash || !S.player.flash || age.flash > 4);
      placeLamps(dt, cam);
      if (first) {
        first = false;
        doBeam = doFlash = true;
        doMoon = moon.castShadow;
      }
      if (doBeam) age.beam = 0;
      if (doFlash) age.flash = 0;
      if (doMoon) age.moon = 0;
      beam.shadow.needsUpdate = doBeam;
      flash.shadow.needsUpdate = doFlash;
      moon.shadow.needsUpdate = doMoon;
      api.shadowsDrawn = (doBeam ? 1 : 0) + (doFlash ? 1 : 0) + (doMoon ? 1 : 0);
    },
    // hands the volumetric pass everything it needs about the lights
    fillVolume(U) {
      U.beamPos.value.set(info.pos.x, info.pos.y, info.pos.z, info.cos);
      U.beamDir.value.set(info.dir.x, info.dir.y, info.dir.z, Math.cos(beam.angle * (1 - beam.penumbra)));
      U.beamShape.value.set(info.start, info.halfWidth, 0.7, 0);
      U.beamRight.value.copy(info.right);
      U.beamCol.value.set(beam.color.r, beam.color.g, beam.color.b).multiplyScalar(beam.intensity);
      U.beamMap.value = beam.shadow.map?.depthTexture ?? null;
      U.beamMatrix.value.copy(beam.shadow.matrix);
      fdirNow.copy(flash.target.position).sub(flash.position).normalize();
      U.flashPos.value.set(flash.position.x, flash.position.y, flash.position.z, Math.cos(flash.angle));
      U.flashDir.value.set(fdirNow.x, fdirNow.y, fdirNow.z, Math.cos(flash.angle * 0.48));
      U.flashCol.value.set(flash.color.r, flash.color.g, flash.color.b).multiplyScalar(flash.intensity);
      U.flashMap.value = flash.shadow.map?.depthTexture ?? null;
      U.flashMatrix.value.copy(flash.shadow.matrix);
      const P = U.haloPos.value, C = U.haloCol.value;
      P[0].set(0, LAMP_Y, 0, mode === "sea" || mode === "mirror" ? 130 * lit : 0);
      C[0].set(beam.color.r, beam.color.g, beam.color.b);
      for (let i = 1; i < 4; i++) {
        const p = pool[i - 1], h = p?.h;
        if (h && h.halo > 0) {
          P[i].set(h.pos.x, h.pos.y, h.pos.z, p.l.intensity * h.halo);
          C[i].set(h.color.r, h.color.g, h.color.b);
        } else P[i].w = 0;
      }
    },
    fixed() {
    },
    // lightning runs on ctx.time.now, so it needs no step of its own
    reset() {
      bolt = null;
      pulses.fill(-99);
      hardCut = true;
      lastAt.set(1e9, 0, 0);
    }
  };
  const fdirNow = new THREE.Vector3();
  let first = true;
  applyLevel();
  bus.on("quality", applyLevel);
  return api;
}
export {
  create as default
};
