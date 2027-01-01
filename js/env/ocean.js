// The sea. Same waves for the picture and the physics. Public API (ctx.sys.ocean):
//   height(x,z) -> y        surface at a world point, sand sheet included       normal(x,z,out) -> Vector3
//   velocity(x,z,out)       how the surface water moves there, m/s              runup(z = 12) -> edge of the water in coast() metres
//   splash(x,z,size)        rings, foam and thrown drops. size 1 = a man falling in
//   ring(x,z,size)          rings only                                         boil(x,z,radius,amount) amount 0 stops it
//   burst(x,z,power)        white water against rock                           settle()  jump to the sea this weather would make
//   swash(z,t), SWASH_GLSL, SWASH_UNIFORMS are exported from this file (see ocean-swash.js) for the sand.
// Writes state.weather.waveH. ctx.cfg.underwater {on 0..1, color THREE.Color, density 1/m} says whether the eye is under (drawn with the fog).
// Extra events: 'wave:burst' {x,z,power} at rocks, 'wave:beach' {size} each time a wave reaches the sand. Objects are reused.
import * as THREE from 'three';
import { bake, textures } from './ocean-bake.js';
import { SEA, NW, SWASH_UNIFORMS, updateSwash, swash, swashDelay, swashBase, dAtHeight } from './ocean-swash.js';
import { waves, seaAt, heightAt, uploadWaves, WAVE_UNIFORMS } from './ocean-waves.js';
import { createSim, SIM_UNIFORMS } from './ocean-sim.js';
import { createSeaMaterial, LOOK_UNIFORMS } from './ocean-material.js';
import { coast, groundHeight } from '../world/ground.js';
import { makeRng } from '../core/rng.js'; import { arcIndex, viewArc, showArc } from '../render/view-arc.js';
export { swash, swashSpeed, swashFilm, SWASH_GLSL, SWASH_UNIFORMS } from './ocean-swash.js';
const R_MAX = 2900, NSITE = 44;

export default function create(ctx) {
  const W = ctx.state.weather, rng = makeRng(311), eBurst = { x: 0, z: 0, power: 0 }, eBeach = { size: 0 }, a0 = { x: 0, y: 0, z: 0 }, v0 = new THREE.Vector3(), pv = new THREE.Vector3(), dv = new THREE.Vector3(), opt = { size: 1, dir: dv, count: 12, speed: 3, spread: .55, alpha: 1 };
  const held = { on: false, fog: 0, top: 30, r: 0, g: 0, b: 0 }, under = ctx.cfg.underwater = { on: 0, color: new THREE.Color(.010, .024, .019), density: .28 }, maps = bake(); waves.maps = maps;
  const sites = []; let sim, mesh, strip, mat, matS, ring = 0, burstI = 0, ripe = 0, wasUnder = false, tick = 0, torn = 0;
  // places on the rock where waves burst
  for (let i = 0; i < NSITE; i++) { const a = i / NSITE * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); let r = 30; while (r < 70 && coast(c * r, s * r) > .4) r += .5; const x = c * r, z = s * r; if (x > 28 && z > -4 && z < 26) continue; const g = Math.hypot(c, s); sites.push({ x, z, nx: c / g, nz: s / g, y: Math.max(0, groundHeight(x, z)), tc: .5, dl: swashDelay(x, z), n: -1 }); }
  const beachN = { n: -1 };

  function grid(M) { // rings round the camera; the vertex shader places them
    const K = Math.round(M * 1.25), pos = new Float32Array((K + 1) * M * 3), idx = []; for (let i = 0; i <= K; i++) for (let j = 0; j < M; j++) { const q = (i * M + j) * 3; pos[q] = i / K; pos[q + 1] = j; pos[q + 2] = 1 / K; }
    for (let i = 0; i < K; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, c = a + M, d = b + M; if (i) idx.push(a, b, c); idx.push(b, d, c); }
    const g = new THREE.BufferGeometry(); const s = arcIndex(pos.length / 3 > 65535 ? Uint32Array.from(idx) : Uint16Array.from(idx), (v) => (v % M) / M * Math.PI * 2, 32); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(s.index, 1)); g.userData.arc = s; return g; // only the slices in view are drawn
  }
  function stripGeo(step) { // the sand, from well below low water up to the back of the beach
    const zs = [], ds = []; for (let z = -5; z <= 27.01; z += step * 1.1) zs.push(z); for (let d = -19; d <= 13; d += step * (d < -9 ? 1.35 : 1)) ds.push(d);
    const pos = [], aD = [], idx = [], nz = zs.length; for (const d of ds) for (const z of zs) { let lo = 20, hi = 75; for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; if (coast(m, z) > d) lo = m; else hi = m; } pos.push(lo, groundHeight(lo, z), z); aD.push(d); }
    for (let i = 0; i < ds.length - 1; i++) for (let j = 0; j < nz - 1; j++) { const a = i * nz + j, b = a + 1, c = a + nz, e = c + 1; idx.push(a, c, b, b, c, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(aD, 1)); g.setIndex(idx); return g;
  }
  function build() {
    const q = ctx.quality, M = q.sea; mesh?.geometry.dispose(); strip?.geometry.dispose(); mat?.dispose(); matS?.dispose(); mat = createSeaMaterial(ctx, false); matS = createSeaMaterial(ctx, true); LOOK_UNIFORMS.uSectors.value = M;
    const gs = stripGeo(q.name === 'low' ? .46 : q.name === 'high' ? .24 : .31);
    if (!mesh) { mesh = new THREE.Mesh(grid(M), mat); strip = new THREE.Mesh(gs, matS); mesh.name = 'sea'; strip.name = 'sea_strip'; for (const o of [mesh, strip]) { o.frustumCulled = false; o.receiveShadow = true; o.matrixAutoUpdate = false; ctx.scene.add(o); } mesh.renderOrder = 5; strip.renderOrder = -5; mesh.frustumCulled = true; mesh.intersectsFrustum = () => showArc(mesh.geometry, viewArc(ctx.camera), .1 + Math.min(.25, waves.hs * .05)); strip.frustumCulled = true; strip.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(46, 0, 11), 34); }
    else { mesh.geometry = grid(M); mesh.material = mat; strip.geometry = gs; strip.material = matS; strip.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(46, 0, 11), 34); }
  }
  const api = {
    height: heightAt, runup: (z = 12) => swash(z), swash, waves, get hs() { return waves.hs; },
    normal(x, z, out) { const e = .35, l = heightAt(x - e, z), r = heightAt(x + e, z), a = heightAt(x, z - e), b = heightAt(x, z + e); return out.set(l - r, 2 * e, a - b).normalize(); },
    velocity(x, z, out) { const t = SEA.now, h = .05; waves.time(t - h); seaAt(x, z, a0); const ax = a0.x, ay = a0.y, az = a0.z; waves.time(t); seaAt(x, z, a0); return out.set((a0.x - ax) / h, (a0.y - ay) / h, (a0.z - az) / h); },
    ring(x, z, size = .4) { LOOK_UNIFORMS.uRings.value[ring++ % 10].set(x, z, ctx.time.now, Math.min(2.5, size)); },
    splash(x, z, size = .5) {
      api.ring(x, z, size); if (size > .45) foamAt(x, z, .5 + size * 1.1, Math.min(1, size * .9)); const p = ctx.sys.particles; if (!p) return;
      pv.set(x, heightAt(x, z) + .05, z); dv.set(0, 1, 0); opt.size = .12 + size * .35; opt.count = Math.round(4 + size * 9); opt.speed = 1.4 + 2.6 * Math.sqrt(size); p.burst('spray', pv, opt); if (size > .8) { opt.size = .5 * size; opt.count = 3; opt.speed = 1.2; p.burst('mist', pv, opt); }
    },
    burst(x, z, power = 1, nx = 0, nz = 0, y = 0) {
      foamAt(x + nx * 1.5, z + nz * 1.5, 2.5 + 3.5 * power, Math.min(1, .5 + .4 * power)); eBurst.x = x; eBurst.z = z; eBurst.power = power; ctx.bus.emit('wave:burst', eBurst);
      const c = ctx.camera.position, d2 = (c.x - x) ** 2 + (c.z - z) ** 2; ctx.sys.audio?.play?.('wave_burst', { pos: pv.set(x, y + 1, z), gain: Math.min(1, .25 + .5 * power) });
      const p = ctx.sys.particles; if (!p || d2 > 160 * 160) return; pv.set(x + nx * .8, Math.max(SEA.level, y * .4) + .3, z + nz * .8); dv.set(nx * .5, 1.5, nz * .5).normalize();
      const bx = pv.x, bz = pv.z, by = pv.y; // a ragged wall of water along the rock: a few jets of different strength, then a slow cloud behind them
      for (let i = 0; i < 4; i++) { const o = (i - 1.5) * (.7 + .8 * power) + (rng() - .5), k = .45 + .75 * rng(); pv.set(bx - nz * o, by, bz + nx * o); dv.set(nx * .35 + (rng() - .5) * .5, 1.3, nz * .35 + (rng() - .5) * .5).normalize(); opt.spread = .28; opt.size = (.35 + .55 * power) * (.7 + .6 * k); opt.count = Math.round(2 + 3 * power); opt.speed = (3 + 5.4 * Math.sqrt(power)) * k; p.burst('spray', pv, opt); if (i % 2) { opt.size *= 1.8; opt.count = 2; opt.speed *= .9; p.burst('sheet', pv, opt); } opt.spread = .8; opt.size = (1 + 1.1 * power) * k; opt.count = Math.round(1 + power); opt.speed = (1.6 + 2.6 * Math.sqrt(power)) * k; p.burst('mist', pv, opt); } opt.spread = .55;
    },
    boil(x, z, radius = 10, amount = 1) { waves.boil.set(x, z, Math.max(.5, radius), Math.max(0, amount)); },
    settle() { waves.wind(W.wind, W.windDir, 0, true); W.waveH = waves.hs; sim?.clear(); },
    init() {
      const [A, B] = textures(maps); WAVE_UNIFORMS.uMapA.value = A; WAVE_UNIFORMS.uMapB.value = B; api.settle(); stamp(); if (!ctx.renderer) return;
      sim = createSim(ctx, makeRng(99)); build(); ctx.bus.on('quality', () => { sim.dispose(); sim = createSim(ctx, makeRng(99)); build(); });
    },
    reset() { waves.boil.w = 0; for (const r of LOOK_UNIFORMS.uRings.value) r.w = 0; for (const b of SIM_UNIFORMS.uBursts.value) b.w = 0; for (const s of sites) s.n = -1; beachN.n = -1; stamp(); api.settle(); },
    fixed(dt) {
      if (held.on) { const h = ctx.state.env.horizon; W.fog = held.fog; W.fogTop = held.top; h[0] = held.r; h[1] = held.g; h[2] = held.b; held.on = false; }
      if (tick++ % 6 === 0) { waves.wind(W.wind, W.windDir, dt * 6); W.waveH = waves.hs; } stamp(); arrivals(dt); for (const b of SIM_UNIFORMS.uBursts.value) if (b.w > 0) b.w = Math.max(0, b.w - dt * .9);
      if (waves.boil.w > .05) { ripe -= dt; if (ripe <= 0) { ripe = .12; const a = rng() * 6.283, r = Math.sqrt(rng()) * waves.boil.z, x = waves.boil.x + Math.sin(a) * r, z = waves.boil.y + Math.cos(a) * r; pv.set(x, heightAt(x, z) + .1, z); opt.size = .4 + waves.boil.z * .03; opt.count = 2; opt.speed = 1.5; dv.set(0, 1, 0); ctx.sys.particles?.burst('mist', pv, opt); } }
    },
    update(dt) {
      const c = ctx.camera, t = ctx.time.now + Math.min(1, ctx.alpha || 0) / 60; if (!mesh) return; c.getWorldPosition(v0); waves.time(t); updateSwash(t); waves.stamp = t; uploadWaves();
      const lvl = heightAt(v0.x, v0.z), below = v0.y < lvl && v0.y < 3 && !(ctx.state.player.room !== 'outside' && v0.y > SEA.level + 1); under.on += ((below ? 1 : 0) - under.on) * (below !== wasUnder ? 1 : Math.min(1, dt * 12)); wasUnder = below; if (below) under.density = .28 + .25 * Math.min(1, waves.hs / 4);
      const g = LOOK_UNIFORMS.uGrid.value, r0 = Math.min(14, Math.max(2.5, Math.abs(v0.y - lvl) * .35)); g.set(v0.x, v0.z, r0, Math.log(R_MAX / r0 + 1)); LOOK_UNIFORMS.uRain.value = W.rain; LOOK_UNIFORMS.uTime.value = t;
      const L = ctx.state.lamp; LOOK_UNIFORMS.uLamp.value.w = L.on ? L.level * 6 : 0; under.color.setRGB(.006 + ctx.state.env.ambientColor[0] * .12, .014 + ctx.state.env.ambientColor[1] * .2, .011 + ctx.state.env.ambientColor[2] * .16);
      if (under.on > .01) { // thick water is drawn as thick fog: borrow the fog for this picture, give it back at the next step
        const h = ctx.state.env.horizon, k = under.on; if (!held.on) { held.on = true; held.fog = W.fog; held.top = W.fogTop; held.r = h[0]; held.g = h[1]; held.b = h[2]; }
        W.fog = held.fog + (Math.min(1, Math.pow(under.density / .2, .588)) - held.fog) * k; W.fogTop = held.top + (Math.max(6, lvl + 6) - held.top) * k; h[0] = held.r + (under.color.r - held.r) * k; h[1] = held.g + (under.color.g - held.g) * k; h[2] = held.b + (under.color.b - held.b) * k; }
      spindrift(dt); sim.run(t, v0.x, v0.z, W.wind, W.windDir); waves.time(ctx.time.now); updateSwash(ctx.time.now); waves.stamp = ctx.time.now;
    },
  };
  // wind tearing the tops off waves near the eye
  function spindrift(dt) {
    const p = ctx.sys.particles; if (!p || W.now < 12 || v0.y > 20) return; torn = Math.min(3, torn + dt * 9 * Math.min(1, (W.now - 11) / 12));
    for (let k = 0; k < 6 && torn >= 1; k++) { const a = rng() * 6.283, r = 12 + 60 * rng(), x = v0.x + Math.sin(a) * r, z = v0.z + Math.cos(a) * r; seaAt(x, z, a0); if (a0.ground > -2.2 || a0.y - SEA.level < waves.hs * .3) continue; torn--; pv.set(a0.x, a0.y + .1, a0.z); dv.set(W.vx, W.now * .12, W.vz).normalize(); opt.size = .8 + 1.4 * rng(); opt.count = 2; opt.speed = W.now * .45; opt.spread = .18; opt.alpha = .55; p.burst('mist', pv, opt); opt.size *= .6; opt.count = 1; p.burst('spray', pv, opt); opt.spread = .55; opt.alpha = 1; }
  }
  function foamAt(x, z, r, k) { SIM_UNIFORMS.uBursts.value[burstI++ % 8].set(x, z, r, k); }
  function stamp() { const t = ctx.time.now; SEA.level = ctx.state.tide.level; SEA.pull = ctx.state.tide.pull; updateSwash(t); waves.time(t); waves.stamp = t; }
  // Which numbered wave has just arrived? Bursts on rock, and a note to everyone when one reaches the sand.
  function arrivals() {
    const S = SWASH_UNIFORMS.uSwW.value, n0 = Math.floor(ctx.time.now / 9) - 2, dx = Math.sin(waves.swellDir), dz = -Math.cos(waves.swellDir);
    for (let i = 0; i < sites.length; i++) { const s = sites[i]; let n = -1, amp = 0; for (let k = 0; k < NW; k++) if (S[k].x - s.dl + s.tc > 0) { n = n0 + k; amp = S[k].y; } if (n === s.n) continue; const first = s.n < 0; s.n = n; if (first) continue;
      const face = .35 + .65 * Math.max(0, -(s.nx * dx + s.nz * dz)), p = waves.near * amp * face * (.7 + .5 * rng()); if (p > .55) api.burst(s.x, s.z, Math.min(2.6, p * .8), s.nx, s.nz, s.y); else if (p > .12) foamAt(s.x + s.nx, s.z + s.nz, 2 + p * 2, p); }
    let n = -1, amp = 0; for (let k = 0; k < NW; k++) if (S[k].x - swashDelay(40, 12) > 0) { n = n0 + k; amp = S[k].y; } if (n !== beachN.n) { if (beachN.n >= 0) { eBeach.size = waves.near * amp; ctx.bus.emit('wave:beach', eBeach); } beachN.n = n; }
  }
  ctx.bus.on('weather:jump', () => api.settle());
  return api;
}
