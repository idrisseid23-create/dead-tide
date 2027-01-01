// Ending 2. Long pale feelers come out of the sea, arch over the rock and feel along the walls for a way in. Light on the tip and it draws back.
//   const f = makeFeelers(ctx, n); f.rise(); f.step(dt) from a scene; f.fall(); f.dispose(); f.tip(i, out); f.up how many are out of the water
// One draw call. Each one is a bent tube: the bend is worked out in the vertex shader, and again in tip() for sound and light.
import { TOP } from '../core/map.js'; import { coast } from '../world/ground.js';
const SEG = 46, RAD = 11, WALL = 5.2;
export function makeFeelers(ctx, n = 6) {
  const T = ctx.THREE, list = [], v = new T.Vector3(), uT = { value: 0 }; let mesh = null, att = null, want = 0;
  for (let i = 0; i < n; i++) { // where the sea is nearest, spread round the tower
    const a = .55 + i * Math.PI * 2 / n + Math.sin(i * 7.3) * .25, dx = Math.sin(a), dz = -Math.cos(a); let r = 64; while (r > 24 && coast(dx * r, dz * r) < -2.5) r -= .5; r += 1.5; const b = 2.08 + Math.sin(i * 3.1) * .3, R = (r - WALL - Math.max(0, Math.sin(i * 5.3)) * 5) / (1 - Math.cos(b)); list.push({ a, r, b, L: R * b, R, ph: i * 2.4, k: 0, pull: 0, lit: 0, next: 3 + i * 2.1, late: i * 1.3 });
  }
  if (ctx.renderer) {
    const g = new T.CylinderGeometry(1, 1, 1, RAD, SEG, true); g.translate(0, .5, 0); const P = g.attributes.position, c = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const s = P.getY(i), under = P.getX(i) > .2 ? 1 : 0, m = .5 + .5 * Math.sin(s * 210) * Math.sin(s * 31 + P.getZ(i) * 2.2), k = .62 + .2 * m + .16 * under; c[i * 3] = k * 1.02; c[i * 3 + 1] = k * .96; c[i * 3 + 2] = k * .9; } g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('aF', att = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)); att.setUsage(T.DynamicDrawUsage);
    const m = new T.MeshStandardMaterial({ name: 'feeler', color: 0x9b948b, roughness: .34, metalness: 0, vertexColors: true }); m.customProgramCacheKey = () => 'feeler';
    m.onBeforeCompile = (sh) => { sh.uniforms.uT = uT; sh.vertexShader = 'attribute vec4 aF; uniform float uT;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', 'float fs = position.y, fb = aF.x, fa = fb * fs; vec3 n1 = vec3(cos(fa), -sin(fa), 0.); vec3 objectNormal = normalize(n1 * normal.x + vec3(0., 0., 1.) * normal.z);')
      .replace('#include <begin_vertex>', `float fR = aF.y / fb, fr = mix(.62, .05, pow(fs, .72)) * (1. + .07 * sin(fs * 190.)); float fw = fs * (1. - fs) * 4., fo = sin(fs * 5.2 - uT * .47 + aF.z * 1.7) * 2.1 * fw + sin(fs * 11. - uT * .9 + aF.z) * .55 * fs; vec3 transformed = n1 * fo + vec3(fR * (1. - cos(fa)), fR * sin(fa), sin(fs * 3.4 - uT * .31 + aF.z) * 5. * fs * (1. - fs * .55) + sin(fs * 10. + uT * 1.15 + aF.z * 2.) * .4 * fs * fs) + (n1 * position.x + vec3(0., 0., 1.) * position.z) * fr; transformed.y -= (1. - aF.w) * (fR + 4.);`); };
    mesh = new T.InstancedMesh(g, m, n); mesh.name = 'feelers'; mesh.frustumCulled = false; mesh.castShadow = false; const q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), M = new T.Matrix4(), one = new T.Vector3(1, 1, 1);
    list.forEach((f, i) => { const x = Math.sin(f.a) * f.r, z = -Math.cos(f.a) * f.r; q.setFromAxisAngle(up, Math.atan2(z, -x)); mesh.setMatrixAt(i, M.compose(v.set(x, -1.5, z), q, one)); }); ctx.scene.add(mesh);
  }
  const bend = (f) => f.b * (.96 + .04 * Math.sin(ctx.time.now * .41 + f.ph)) * (1 - f.pull * .42);
  const api = {
    list, get up() { let c = 0; for (const f of list) if (f.k > .6) c++; return c; }, get pulled() { let c = 0; for (const f of list) if (f.pull > .5) c++; return c; },
    tip(i, o) { const f = list[i], b = bend(f), R = f.L / b, d = f.r - R * (1 - Math.cos(b)); return o.set(Math.sin(f.a) * d, -1.5 + R * Math.sin(b) - (1 - f.k) * (R + 4), -Math.cos(f.a) * d); },
    rise() { want = 1; }, fall() { want = 0; },
    step(dt) {
      uT.value = ctx.time.now; for (let i = 0; i < n; i++) {
        const f = list[i]; if (want && f.late > 0) { f.late -= dt; } else f.k += Math.sign(want - f.k) * Math.min(Math.abs(want - f.k), dt / (want ? 9 : 5)); api.tip(i, v); const k = ctx.sys.lamp?.beamHits?.(v, 1.2) ?? 0; f.lit = k > .06 ? Math.min(1.2, f.lit + dt * 2) : Math.max(0, f.lit - dt * .12); const p = f.lit > .5 ? 1 : 0; f.pull += Math.sign(p - f.pull) * Math.min(Math.abs(p - f.pull), dt * (p ? 1.2 : .12));
        if (f.k > .9 && f.pull < .2 && (f.next -= dt) <= 0) { f.next = 7 + ctx.rng() * 9; ctx.sys.audio?.play?.(ctx.rng.chance(.5) ? 'wipe' : 'slosh', { pos: v, gain: .6, rate: .6, ref: 5 }); }
        if (att) att.setXYZW(i, bend(f), f.L, f.ph, f.k * f.k * (3 - 2 * f.k));
      } if (att) att.needsUpdate = true;
    },
    dispose() { if (!mesh) return; ctx.scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose(); mesh = null; att = null; },
  };
  void TOP; return api;
}
