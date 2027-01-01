// SAND: the living beach. The 4 cm map is in sand-field.js, the fine patch in sand-fine.js, the look in sand-mat.js.
// Public API (ctx.sys.sand)
//   height(x,z)  surface height, with every print and dent        inSand(x,z)   wetness(x,z) 0 dry..1 soaked   waterDepth(x,z)
//   softAt(x,z)  0..1 inside a soft patch. Stand still there and player.sink should reach knee depth (.5 m) in 8 s: softSink(seconds) gives the depth
//   sinkFor(x,z) how deep a boot goes here (m)
//   press(x,z,yaw,shape,depth)   shape: boot bootL bootR | bare bareL bareR | small (a child's bare foot) | body | hand | knee | round | leg.
//        Left and right alternate by themselves. depth may be left out. yaw = where the toes (or the head of a body) point.
//   groove(x0,z0,x1,z1,w,d)      a dragged thing
//   effect('breathe', {x,z,r,seconds,period,amp})  effect('handprint', {x,z,yaw})  effect('bubbleline', {seconds,behind})
//   effect('bodyprint', {x,z,yaw})   the dent of a body that is not there
//   effect('trail', {x0,z0,x1,z1,shape,step})      effect('dents', {points:[[x,z,yaw]..]})      each returns {stop()}
//   The player's own steps are pressed here from the bus event `step`; nobody else should press them (a double is ignored).
//   heel {x,z,tilt}: how far waves have dug under the heels of someone standing at the water's edge (tilt in radians)
import * as THREE from 'three';
import { SandField, CELL, X0, Z0, NX, NZ, TZ, TILE, sinkDepth } from './sand-field.js';
import { SHAPES } from './sand-shapes.js'; import { loadSwash } from './sand-swash.js'; import { makeRng } from '../core/rng.js'; import { surfaceAt } from '../world/ground.js'; import { viewArc, showArc } from '../render/view-arc.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const KNEE = .5, FAR = 22;

export default function create(ctx) {
  const { state, bus } = ctx, P = state.player; let F = null, sw = null, acc = 0, ready = false, fine = null, U = null, src = null, near = null, near2 = null, far = null, debris = null, mats = [], side = 1, ringI = 0, rip = .35, rill = 0, lastStepT = -9, lastX = 0, lastZ = 0, still = 0, wasWet = false, dig = 0;
  const env = { t: 0, rest: -.6, rain: 0, px: 0, pz: 0 }, effects = [], rings = Array.from({ length: 6 }, () => ({ x: 0, z: 0, t: -99, k: 0 })), heel = { x: 0, z: 0, tilt: 0 }, breath = { x: 0, z: 0, r: 1, a: 0 }, v3 = new THREE.Vector3(), box = new THREE.Box2(), at = new THREE.Vector2();

  const wet = (x, z) => F ? F.wetness(x, z) : .5, inSand = (x, z) => F ? F.inside(x, z) : false;
  function stamp(x, z, yaw, name, depth, sd, size, w, keep = true) { // everything that is pressed goes through here
    const ref = F.ringLevel(x, z, (name === 'body' ? .55 : SHAPES[name].len * 1.05) * size), d = F.press(x, z, yaw, name, depth, sd, size, w, ref); if (d) fine?.add(x, z, yaw, depth, name, sd, size, ref, w, keep); return d;
  }
  function press(x, z, yaw = 0, shape = 'boot', depth) {
    if (!F || !F.inside(x, z)) return 0; const w = F.wetness(x, z), v = (Math.sin(x * 91.7 + z * 37.3) * 43758.5) % 1, vary = Math.abs(v);
    let name = shape, size = 1, sd = 0; const last = shape[shape.length - 1]; if (last === 'L' || last === 'R') { name = shape.slice(0, -1); sd = last === 'L' ? -1 : 1; } if (name === 'small') { name = 'bare'; size = .62; } if (name === 'knee') { name = 'round'; size = .8; } if (!SHAPES[name]) name = 'round'; if (!sd) { sd = side; side = -side; }
    if (name === 'boot' && ctx.time.now - lastStepT < .15 && Math.hypot(x - lastX, z - lastZ) < .3) return 0;
    if (depth === undefined) depth = name === 'body' ? .045 + .05 * sm(.7, .95, w) : name === 'hand' ? .012 + .02 * sm(.8, .95, w) : sinkDepth(w, vary) * (size < 1 ? .55 : 1);
    if (name === 'boot' || name === 'bare') ring(x, z, w); return stamp(x, z, yaw, name, depth, sd, size, w);
  }
  function ring(x, z, w) { if (w < .5) return; const r = rings[ringI = (ringI + 1) % 6]; r.x = x; r.z = z; r.t = ctx.time.now; r.k = sm(.5, .75, w); }
  function groove(x0, z0, x1, z1, w = .4, d = .05) { if (!F || !(F.inside(x0, z0) || F.inside(x1, z1))) return; if (Math.hypot(x1 - x0, z1 - z0) > 6) return; F.groove(x0, z0, x1, z1, w, d); fine?.groove(x0, z0, x1, z1, w, d); }
  const softSink = (s) => KNEE * (1 - Math.exp(-s * .21)) / (1 - Math.exp(-8 * .21));   // fast at first, knee deep at 8 s

  // ---- events that are not footsteps
  const KINDS = {
    breathe: (e, t) => { const u = t / e.seconds; if (u >= 1) { breath.a = 0; return true; } breath.x = e.x; breath.z = e.z; breath.r = e.r; breath.a = e.amp * Math.sin(t / e.period * 6.2832) * sm(0, .15, u) * (1 - sm(.85, 1, u)); return false; },
    handprint: (e, t) => { const d = t < 2.4 ? -.026 * sm(0, 2.4, t) : t < 3.4 ? -.026 * (1 - sm(2.4, 2.9, t)) + .020 * sm(2.6, 3.4, t) : .020; if (t - e.last > .1 || t >= 3.4) { e.last = t; stamp(e.x, e.z, e.yaw, 'hand', d, e.side, 1.06, .6, t >= 3.4); if (t > .2 && t < .35) bus.emit('sand:hand', e); } return t >= 3.4; },
    bubbleline: (e, t) => { if (t >= e.seconds) return true; if (t - e.last > .38) { e.last = t; e.n++; const z = P.z + (e.n % 2 ? .08 : -.08) + Math.sin(e.n * 2.1) * .2 - Math.sign(P.vz || 1) * e.behind, d = env.rest + .9 + .35 * Math.sin(e.n * .7); let x = 47; while (x > X0 + 1 && F.baseVal(x, z, 1) < d) x -= .08; if (F.inside(x, z)) { stamp(x, z, 0, 'round', .010, 1, .16, .7); stamp(x + .05, z + .04, 0, 'round', .008, 1, .09, .7); v3.set(x, F.height(x, z) + .01, z); ctx.sys.particles?.burst?.('bubbles', v3, { size: .02, n: 5 }); ctx.sys.audio?.play?.('bubble_pop', { pos: v3, gain: .25, rate: 1 + Math.sin(e.n) * .2 }); } } return false; },
    trail: (e, t) => { const L = Math.hypot(e.x1 - e.x0, e.z1 - e.z0), yaw = Math.atan2(e.x1 - e.x0, -(e.z1 - e.z0)); while (e.n * e.step <= L && (!e.pace || e.n * e.step <= t * e.pace)) { const k = e.n * e.step / L, s = e.n % 2 ? 1 : -1, o = e.shape === 'small' ? .045 : .08; press(e.x0 + (e.x1 - e.x0) * k + Math.cos(yaw) * o * s, e.z0 + (e.z1 - e.z0) * k + Math.sin(yaw) * o * s, yaw + s * .09, e.shape + (s > 0 ? 'R' : 'L')); e.n++; } return e.n * e.step > L; },
    bodyprint: (e) => { press(e.x, e.z, e.yaw || .9, 'body', e.depth); return true; },      // where a body lay, and no body
    dents: (e) => { for (const p of e.points) press(p[0], p[1], p[2] || 0, 'body', e.depth); return true; },
  };
  function effect(kind, o = {}) {
    if (!F || !KINDS[kind]) return null; const e = { kind, x: P.x, z: P.z, yaw: 0, r: 1.5, seconds: kind === 'breathe' ? 16 : 12, period: 4.4, amp: .035, side: 1, behind: 1.4, step: e0(o), shape: 'small', pace: 0, ...o, t0: ctx.time.now, last: -9, n: 0, dead: false };
    effects.push(e); return { stop() { e.dead = true; if (kind === 'breathe') breath.a = 0; } };
  }
  const e0 = (o) => o.shape && o.shape !== 'small' ? .68 : .42;

  bus.on('step', (d) => { // the player's own boots
    if (!F || !d || d.surface !== 'sand') return; const pos = d.pos || P, s = d.foot === 'L' || d.foot === -1 ? -1 : d.foot === 'R' || d.foot === 1 ? 1 : (side = -side), yaw = d.yaw ?? P.yaw, o = d.foot === undefined ? .085 : 0, x = pos.x + Math.cos(yaw) * o * s, z = pos.z + Math.sin(yaw) * o * s; if (!F.inside(x, z)) return;
    const w = F.wetness(x, z), vary = Math.abs(Math.sin(x * 91.7 + z * 37.3) * 43758.5 % 1); lastStepT = ctx.time.now; lastX = x; lastZ = z; ring(x, z, w); stamp(x, z, yaw + s * .11, F.softAt(x, z) > .5 ? 'leg' : 'boot', Math.min(.11, sinkDepth(w, vary) * (d.run ? 1.25 : 1)), s, 1, w);
  });

  // Standing at the water's edge: every wave takes sand from under the heels.
  function heels(dt) {
    const move = Math.hypot(P.vx || 0, P.vz || 0); if (move > .15 || !F.inside(P.x, P.z)) { still = 0; dig = Math.max(0, dig - dt * .1); heel.tilt = dig * 1.6; return; }
    still += dt; const cover = sw.swash(P.z, env.t) - F.baseVal(P.x, P.z, 1), wetNow = cover > 0, sp = sw.swashSpeed ? sw.swashSpeed(P.z, env.t) : 0;
    if (wetNow && still > .6 && sp < 0 && dig < .075) { const a = Math.min(.0022, -sp * .0016) * dt * 30 * .5, fx = -Math.sin(P.yaw) * .1, fz = Math.cos(P.yaw) * .1, rx = Math.cos(P.yaw) * .1, rz = Math.sin(P.yaw) * .1; for (let s = -1; s < 2; s += 2) { const x = P.x + rx * s + fx, z = P.z + rz * s + fz; F.scour(x, z, .11, a); F.scour(x + .05, z, .15, a * .5); } dig += a; fine?.add(P.x + rx + fx, P.z + rz + fz, 0, dig, 'round', 1, .9, 0, 1, false); fine?.add(P.x - rx + fx, P.z - rz + fz, 0, dig, 'round', 1, .9, 0, 1, false); }
    wasWet = wetNow; heel.x = P.x; heel.z = P.z; heel.tilt = dig * 1.6;
  }

  function buildPicture() {
    const q = ctx.quality, low = (q.sand ?? 2) < 2; if (near) { ctx.scene.remove(near, near2, far); near.geometry.dispose(); near2.geometry.dispose(); } fine?.dispose(); fine = null; U.uFineOn.value = 0;
    if (!low) { const hi = q.name === 'high'; fine = createFineRef(ctx, F, U, sw, hi ? 1024 : 640, 5.12); U.uFineOn.value = 1; U.uFine.value = fine.texture; }
    if (!mats.length) mats.push(makeMat(ctx, U, sw, low)); const cell = low ? .06 : q.name === 'high' ? .022 : .03, N = low ? 44 : q.name === 'high' ? 96 : 72, lv = low ? 5 : 6; near = new THREE.Mesh(makeRings(cell, N, lv, 0, 2), mats[0]); near2 = new THREE.Mesh(makeRings(cell, N, lv, 2), mats[0]); far ||= new THREE.Mesh(makeRings(.44, 44, 2), mats[0]);
    for (const m of [near, near2, far]) { m.frustumCulled = m === near2; m.receiveShadow = true; m.castShadow = false; m.name = 'sand'; m.matrixAutoUpdate = false; ctx.scene.add(m); }
    const all = new THREE.Sphere(new THREE.Vector3(41.5, 1, 11.3), 30); far.frustumCulled = true; far.intersectsFrustum = (f) => f.intersectsSphere(all);
    near2.intersectsFrustum = () => showArc(near2.geometry, viewArc(ctx.camera), .36);      // the ring's middle is up to .7 m from the eye
  }
  let createFineRef, makeMat, makeRings;
  function flush() { // send changed rows of the 4 cm map
    if (!F.anyDirty) return; const D = F.dirty, R = ctx.renderer; for (let b = 0; b < TZ; b++) { if (D[b * 2 + 1] < 0) continue; const a = clamp(D[b * 2], 0, NX - 1), e = clamp(D[b * 2 + 1] + 1, 1, NX); let c = b; while (c + 1 < TZ && D[c * 2 + 2] === D[b * 2] && D[c * 2 + 3] === D[b * 2 + 1]) { c++; D[c * 2 + 1] = -1; D[c * 2] = NX; } D[b * 2] = NX; D[b * 2 + 1] = -1; box.min.set(a, b * TILE); box.max.set(e, (c + 1) * TILE); at.set(a, b * TILE); R.copyTextureToTexture(src, U.uCoarse.value, box, at); } F.anyDirty = false;
  }

  return {
    get field() { return F; }, get fine() { return fine; }, get uniforms() { return U; }, get swash() { return sw; }, heel, soft: () => F?.soft, sinkDepth, softSink, debris: () => debris,
    height: (x, z) => F ? F.height(x, z) + (breath.a ? breath.a * Math.exp(-2 * ((x - breath.x) ** 2 + (z - breath.z) ** 2) / (breath.r * breath.r)) : 0) : 0,
    inSand, wetness: wet, waterDepth: (x, z) => F ? F.waterDepth(x, z) : 0, softAt: (x, z) => F ? F.softAt(x, z) : 0, sinkFor: (x, z) => sinkDepth(wet(x, z)), press, groove, effect,
    surface: (x, z) => inSand(x, z) ? 'sand' : surfaceAt(x, z),
    async init() {
      sw = await loadSwash(); F = new SandField(); F.swash = sw.swash; F.swashSpeed = sw.swashSpeed; env.rest = sw.swashBase(); F.reset(env.rest, makeRng(7), 3);
      if (ctx.renderer) {
        const [m, f, d] = await Promise.all([import('./sand-mat.js'), import('./sand-fine.js'), import('./sand-debris.js')]); createFineRef = f.createFine; makeMat = m.sandMaterial; makeRings = m.ringGeometry; ({ U, src } = m.makeUniforms(F));
        U.uSandC.value = ctx.assets.texture('sand_col', { srgb: true }); U.uSandN.value = ctx.assets.texture('sand_nrm'); U.uSandC.value.anisotropy = U.uSandN.value.anisotropy = 8; buildPicture(); debris = d.createDebris(ctx, U, sw); let lvl = ctx.quality.name; bus.on('quality', ({ name }) => { if (ready && name !== lvl) { lvl = name; buildPicture(); } }); F.anyDirty = true;
      } ready = true;
    },
    reset() { if (!F) return; effects.length = 0; breath.a = 0; still = dig = 0; heel.tilt = 0; for (const r of rings) r.k = 0; env.t = ctx.time.now; if (!ctx.sys.ocean) sw.updateSwash(env.t); env.rest = sw.swashBase(); F.reset(env.rest, makeRng((state.run.seed || 1) * 31 + state.run.night * 7 + 3), 2 + ((state.run.seed + state.run.night) % 2)); fine?.clear(); rip = .35; rill = 0; },
    fixed(dt) {
      if (!ready) return; acc += dt; if (acc < 1 / 30 - 1e-6) return; const h = acc; acc = 0; env.t = ctx.time.now; if (!ctx.sys.ocean) sw.updateSwash(env.t);
      const W = state.weather; env.rest = sw.swashBase(); env.rain = .8 * sm(.35, .8, W.wet); env.px = P.x; env.pz = P.z; heels(h);
      for (let i = effects.length - 1; i >= 0; i--) { const e = effects[i]; if (e.dead || KINDS[e.kind](e, env.t - e.t0)) effects.splice(i, 1); }
      const s = P.grounded && P.sink > .06 && F.softAt(P.x, P.z) > .3 ? P.sink : 0; if (s && Math.hypot(P.vx || 0, P.vz || 0) < .3 && ((env.t * 30) | 0) % 8 === 0) for (let k = -1; k < 2; k += 2) stamp(P.x + Math.cos(P.yaw) * .1 * k, P.z + Math.sin(P.yaw) * .1 * k, P.yaw, 'leg', Math.min(.14, s * .4), 1, 1, .97, false);   // the sand closes round the legs
      F.step(h, env); rip = clamp(rip + h * ((W.wind > 7 && env.rain < .2 ? .0025 * (W.wind - 6) : 0) - (env.rain > .3 ? .02 : 0)), .12, 1); rill = clamp(rill + h * (W.rain > .3 ? .006 * W.rain : -.0012), 0, 1);
    },
    update() {
      if (!ready || !U) return; const c = ctx.camera; v3.setFromMatrixPosition(c.matrixWorld); const room = ctx.sys.tower?.roomAt?.(v3) ?? 'outside', d = Math.hypot(Math.max(X0 - v3.x, 0, v3.x - 56), Math.max(Z0 - v3.z, 0, v3.z - 28.3), Math.max(0, v3.y - 3)), show = room !== 'cellar', isNear = show && d < FAR && room === 'outside';
      near.visible = near2.visible = isNear; far.visible = show && !isNear; sw.updateSwash(ctx.time.now); flush(); const W = state.weather; U.uT.value = ctx.time.now % 1000; U.uRest.value = env.rest; U.uRainW.value = env.rain; U.uRip.value = rip; U.uRill.value = rill; U.uBreath.value.set(breath.x, breath.z, breath.r, breath.a); U.uWind.value.set(Math.sin(W.windDir), -Math.cos(W.windDir), W.wind, sm(7, 14, W.wind) * (1 - env.rain) * ((ctx.quality.sand ?? 2) > 1 ? 1 : 0));
      for (let i = 0; i < 6; i++) { const r = rings[i], a = ctx.time.now - r.t; U.uRing.value[i].set(r.x, r.z, .13 + .12 * sm(0, .25, a), a < 1.5 ? r.k * sm(0, .06, a) * (1 - sm(.35, 1.5, a)) : 0); } for (let i = 0; i < 3; i++) { const s = F.soft[i]; U.uSoft.value[i].set(s.x, s.z, s.r || 1, s.k); }
      if (isNear) { const st = near.geometry.userData.step; U.uC.value.set(Math.round(v3.x / st) * st, Math.round(v3.z / st) * st); if (fine) { const pd = Math.hypot(P.x - v3.x, P.z - v3.z) < 6; let fx = pd ? P.x : v3.x, fz = pd ? P.z : v3.z; c.getWorldDirection(v3); const l = Math.hypot(v3.x, v3.z) || 1; fx += v3.x / l * .9; fz += v3.z / l * .9; fine.update(ctx.time.now, clamp(fx, X0 - 1, 55), clamp(fz, Z0 - 1, 28)); v3.setFromMatrixPosition(c.matrixWorld); } debris?.update(v3.x, v3.z, ctx.quality.name === 'low' ? 6 : 10); }
      else { U.uC.value.set(41.5, 11.3); debris?.hide(); if (fine) U.uF.value.x = 1e6; }
    },
  };
}
