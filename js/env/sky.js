// The night sky: gradient, moving clouds lit by the moon and by lightning, stars, moon, dawn, and the light it gives.
// Writes state.env every step, also with drawing off:
//   moonDir, sunDir   [x,y,z] towards the light      moon  0..1 moonlight left after clouds (also state.weather.moon)
//   sun 0..1          dawn 0..1 (hour 9 to 10)       ambient  1 on a clear moonlit night, .3 in a storm, about 12 at full dawn
//   ambientColor, zenith, horizon  [r,g,b] linear    flash 0..1 lightning right now, flashDir [x,y,z] towards it
// moonBlink()       night 3 scare: the moon is in the wrong place, and blinks
// Drawing: dome (fog off, no depth write), lightning bolt, and a small environment map in scene.environment (also ctx.cfg.envMap);
// its strength follows the room you are in: .6 outside, .3 in the lamp room, .05 in closed rooms.
import * as THREE from 'three';
import { SKY_UNIFORMS as U, DOME_VERT, DOME_FRAG, cloudNoise } from './sky-glsl.js';
import { createBolt } from './sky-bolt.js';
import { makeRng } from '../core/rng.js';
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, RAD = Math.PI / 180;
// linear colours: [zenith, horizon]
const CLEAR = [.0034, .0072, .0098, .0078, .0150, .0165], MURK = [.0030, .0054, .0060, .0052, .0092, .0096], DAWN = [.115, .150, .185, .33, .315, .285], DAWNMURK = [.16, .175, .185, .25, .25, .245];
export default function create(ctx) {
  const E = ctx.state.env, W = ctx.state.weather, noise = cloudNoise(makeRng(4242)), fl = { t: -9, k: 0, two: .2, x: 0, z: -1, bolt: 0 };
  Object.assign(E, { moon: .5, sun: 0, sunDir: [.8, -.2, .4], ambientColor: [.02, .035, .04], zenith: [0, 0, 0], horizon: [0, 0, 0], flash: 0, flashDir: [0, .2, -1] });
  const cloud = new THREE.Vector4(.5, .3, 0, 1), drift = new THREE.Vector4(), lit = new THREE.Vector3(), dark = new THREE.Vector3(), rot = new THREE.Matrix3(), stars = new THREE.Vector2(1, 0);
  const uniforms = { ...U, uCloudTex: { value: noise.tex }, uCloud: { value: cloud }, uDrift: { value: drift }, uCloudLit: { value: lit }, uCloudDark: { value: dark }, uStarRot: { value: rot }, uStars: { value: stars }, uLid: { value: 0 } }, bk = { on: 0, t: 0, off: 0 }, look = new THREE.Vector3();
  let dome, envScene, pmrem, envRT, bolt, envAge = 99, envDawn = -1, envK = .6, tick = 0, lastStep = -1; const m4 = new THREE.Matrix4(), pole = new THREE.Vector3(0, Math.sin(58.8 * RAD), -Math.cos(58.8 * RAD));
  const put = (v, a) => { v.x = a[0]; v.y = a[1]; v.z = a[2]; };
  const dirOf = (out, az, alt) => { out[0] = Math.sin(az * RAD) * Math.cos(alt * RAD); out[1] = Math.sin(alt * RAD); out[2] = -Math.cos(az * RAD) * Math.cos(alt * RAD); };
  const cloudAt = (x, y, z) => { const k = .17 / (y + .11), u = x * k, v = z * k, n = noise.R(u + drift.x, v + drift.y) * .72 + noise.R(u * 3.37 + drift.z, v * 3.37 + drift.w) * .2 + noise.B(u * 3.37 + drift.z, v * 3.37 + drift.w) * .12 - .02; return sm(cloud.x, cloud.x + cloud.y, n); };

  function solve() {
    const h = ctx.state.clock.h, step = Math.round(h / .04); if (step !== lastStep) { lastStep = step; const q = step * .04; dirOf(E.moonDir, 128 + q * 15.5 + bk.off, 20 + 30 * Math.sin((q + 2.2) / 12.5 * Math.PI)); dirOf(E.sunDir, 116 + Math.max(0, q - 9) * 6, -9 + 15 * sm(8.9, 10.15, q)); }
    const dawn = E.dawn = sm(8.95, 10, h), c = W.cloud, murk = sm(.35, .95, c), st = W.storm, day = dawn * dawn * .55 + dawn * .45;
    cloud.x = 1.02 - c * 1.12; cloud.y = .3 + .75 * c * c; cloud.z = 3.5 * sm(.72, 1, c); cloud.w = 1;
    const occ = cloudAt(E.moonDir[0], E.moonDir[1], E.moonDir[2]), clear = Math.exp(-occ * 3.2 - cloud.z) * (1 - .55 * sm(.1, 1, W.fog)) * (1 - .7 * W.rain); E.moon += (clear - E.moon) * .08; W.moon = E.moon;
    const open = 1 - murk * .75; E.sun = sm(9.25, 9.95, h) * (1 - .8 * murk) * (1 - .6 * W.fog);
    for (let i = 0; i < 3; i++) { const nz = lerp(CLEAR[i], MURK[i], murk) * (1 - .45 * st), nh = lerp(CLEAR[i + 3], MURK[i + 3], murk) * (1 - .4 * st); E.zenith[i] = lerp(nz, lerp(DAWN[i], DAWNMURK[i], murk), day); E.horizon[i] = lerp(nh, lerp(DAWN[i + 3], DAWNMURK[i + 3], murk), day); E.ambientColor[i] = (E.zenith[i] * .6 + E.horizon[i] * .4) * 2.6 + [.006, .0075, .0085][i] * E.moon * (1 - day); }
    E.ambient = E.ambientColor[1] / .037;
    put(U.uSkyZen.value, E.zenith); put(U.uSkyHor.value, E.horizon); put(U.uSkyAmb.value, E.ambientColor); put(U.uMoonDir.value, E.moonDir); put(U.uSunDir.value, E.sunDir);
    const mk = (1 - day) * open * (1 - .6 * W.fog); U.uMoonCol.value.set(.145 * mk, .185 * mk, .2 * mk); const sk = sm(8.9, 9.8, h) * (1 - .55 * murk); U.uSunCol.value.set(.95 * sk, .68 * sk, .42 * sk);   // gold-grey, never plain yellow
    const lk = lerp(1, .22, murk) * (1 - .6 * st) * (1 - day); lit.set(.055 * lk, .078 * lk, .088 * lk); const dk = lerp(.55, .8, murk) * (1 - .35 * st); dark.set(lerp(.0052, .17, day) * dk, lerp(.0088, .175, day) * dk, lerp(.0098, .185, day) * dk);
    stars.x = (1 - sm(.0, .6, day)) * (1 - .5 * murk); stars.y = ctx.time.now;
  }
  ctx.bus.on('lightning', (e) => { // two pulses inside 0.4 s
    const far = Math.max(60, e.dist); fl.t = ctx.time.now; fl.k = e.tower ? 1.6 : clamp(1.35 / (1 + (far / 2600) ** 1.6), .05, 1.3); fl.two = .17 + ctx.time.now * 7.31 % 1 * .1; fl.x = Math.sin(e.bearing); fl.z = -Math.cos(e.bearing); E.flashDir[0] = fl.x * .97; E.flashDir[1] = .24; E.flashDir[2] = fl.z * .97; U.uFlash.value.set(fl.x * .97, .24, fl.z * .97, 0);
    fl.bolt = 0; if (bolt && !e.tower && far < 7000) { const c = ctx.camera.position, r = Math.min(far, 2100), k = r / far; fl.bolt = 1; bolt.strike(c.x + fl.x * r, -2, c.z + fl.z * r, 950 * k + 60, fl.x, fl.z, Math.max(.8, 3.4 * k * (r / 900)), Math.min(1, W.rain * 1.3)); }
  });
  // The moon stands in the wrong place, blinks twice when you look at it, and is back when you look again.
  function blink(dt) {
    ctx.camera.getWorldDirection(look); const M = E.moonDir, seen = look.x * M[0] + look.y * M[1] + look.z * M[2] > .62; bk.t += dt; let lid = 0;
    if (bk.on === 1) { if ((!seen && bk.t > .5) || bk.t > 20) { bk.on = 2; bk.t = 0; bk.off = -64; lastStep = -1; } }
    else if (bk.on === 2) { if (seen || bk.t > 90) { bk.on = 3; bk.t = 0; } }
    else { const t = bk.t, b = (a, w) => sm(a, a + .13, t) * (1 - sm(a + .13 + w, a + .45 + w, t)); lid = Math.max(b(2.2, .05), b(3.3, .5)); if (t > 6 && (!seen || t > 60)) { bk.on = 0; bk.off = 0; lastStep = -1; } }
    uniforms.uLid.value = lid;
  }
  function flash() {
    const t = ctx.time.now - fl.t; if (t > 1.2) { E.flash = 0; U.uFlash.value.w = 0; bolt?.show(0); return; }
    let f; if (ctx.settings?.flashes === false) { f = Math.sin(clamp(t / 1.1, 0, 1) * Math.PI) * .22; bolt?.show(0); }        // comfort option: one soft glow
    else { const p = (a) => t < a ? 0 : Math.min(1, (t - a) / .012) * Math.exp(-(t - a) / .06); f = p(0) * .8 + p(fl.two) + .1 * Math.exp(-t / .22); bolt?.show(fl.bolt * clamp(f * 1.4, 0, 1)); }
    E.flash = f * fl.k; U.uFlash.value.w = E.flash;
  }
  function env() { // small environment map, a few times a minute
    const d = ctx.state.env.dawn; envAge += 1 / 60; if (envRT && envAge < 22 && Math.abs(d - envDawn) < .06) return; envAge = 0; envDawn = d;
    const old = envRT, tgt = ctx.renderer.getRenderTarget(); envRT = pmrem.fromScene(envScene, .02, .1, 20, { size: 64 }); ctx.renderer.setRenderTarget(tgt); ctx.scene.environment = envRT.texture; ctx.cfg.envMap = envRT.texture; old?.dispose();
  }
  return {
    uniforms: U, cloudNoise: noise, moonBlink() { if (!bk.on) { bk.on = 1; bk.t = 0; } }, refreshEnv() { envAge = 99; },
    init() {
      solve(); if (!ctx.renderer) return;
      const mk = (defines) => new THREE.ShaderMaterial({ uniforms, defines, vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false });
      dome = new THREE.Mesh(new THREE.SphereGeometry(2600, 32, 20), mk({})); dome.name = 'sky'; dome.frustumCulled = false; dome.renderOrder = -1000; dome.castShadow = dome.receiveShadow = false; ctx.scene.add(dome);
      envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), mk({ SKY_ENV: 1 }))); pmrem = new THREE.PMREMGenerator(ctx.renderer); bolt = createBolt(ctx.scene); ctx.cfg.sky = { dome };
    },
    reset() { lastStep = -1; fl.t = -9; bk.on = bk.off = 0; uniforms.uLid.value = 0; E.flash = 0; solve(); E.moon = W.moon = Math.exp(-cloudAt(E.moonDir[0], E.moonDir[1], E.moonDir[2]) * 3.2 - cloud.z); envAge = 99; },
    fixed(dt) { // clouds ride a wind faster and steadier than the one on the ground
      const s = (5 + W.wind * .9) * .000045 * dt * 1.6, x = Math.sin(W.windDir) * s, z = -Math.cos(W.windDir) * s; drift.x -= x; drift.y -= z; drift.z -= x * 4.1; drift.w -= z * 4.1; flash(); if (bk.on) blink(dt); if (tick++ % 6 === 0) solve();
    },
    update(dt = 0) {
      if (!dome) return; dome.position.copy(ctx.camera.position); const a = -(ctx.state.clock.h + 3) * 15 * RAD; m4.makeRotationAxis(pole, a); rot.setFromMatrix4(m4); env();
      const room = ctx.state.player.room, want = !room || room === 'outside' || room === 'balcony' ? .6 : room === 'lamp' ? .3 : .05; envK += (want - envK) * Math.min(1, dt * 3); ctx.scene.environmentIntensity = envK; // closed rooms get next to no sky
    },
  };
}
