// Things that swing: doors on hinges, hanging lamps (true pendulums), ropes and chains (own verlet code). No solver needed, so they
// behave the same with or without WASM and can never explode.
import * as THREE from 'three';
const G = 9.81, _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0), _m = new THREE.Matrix4(), _s = new THREE.Vector3(1, 1, 1);

// ---- doors: one turning weight on a hinge. It has inertia, rubbing, a latch, end stops, wind and hands -------------------------------
// opts: width 1.3, height 2.9, thick .09, mass 90, dir 1 or -1 (leaf runs along the object's +x or -x from the hinge), sign 1 or -1 (which way it
// opens), max 1.9 radians, wind true (outside door), latch true, drag (hinge rubbing). object3d's origin is the hinge at the sill.
export function makeDoor(ctx, obj, o = {}) {
  const w = o.width ?? 1.3, h = o.height ?? 2.9, t = o.thick ?? .09, m = o.mass ?? 90, I = m * w * w / 3, max = o.max ?? 1.9, sign = o.sign ?? 1, dir = o.dir ?? 1, rest = obj.rotation.y, st = ctx.sys.physics?.world;
  const D = {
    obj, signDir: sign * dir, angle: 0, prev: 0, speed: 0, latched: o.latch !== false, hasLatch: o.latch !== false, barred: false, target: -1, strength: 1, box: null, kin: null, mass: m, w, h, t, max, onSlam: o.onSlam, pos: new THREE.Vector3(), quat: new THREE.Quaternion(), load: 0,
    get open() { return this.angle / max; },
    set(f, strength = 1) { if (D.barred && f > 0) return false; D.target = f < 0 ? -1 : Math.min(1, f) * max; D.strength = strength; if (f > 0) D.latched = false; return true; },     // a hand moves it; f < 0 lets go
    release() { D.target = -1; }, unlatch() { if (!D.barred) D.latched = false; }, kick(j) { D.speed += j * w * .8 / I * (D.latched ? 0 : 1); },           // impulse in N s at the handle
  };
  const out = new THREE.Vector3(); let knows = false; // a point just outside the door: that is where the wind is felt, not behind the leaf in the tower's shelter
  D.place = (a) => { _q.setFromAxisAngle(UP, rest + sign * a); obj.parent ? obj.parent.updateWorldMatrix(true, false) : 0; D.pos.copy(obj.position); if (obj.parent) { D.pos.applyMatrix4(obj.parent.matrixWorld); obj.parent.getWorldQuaternion(_q2); _q.premultiply(_q2); } _v.set(dir * w / 2, h / 2, 0).applyQuaternion(_q); D.pos.add(_v); D.quat.copy(_q); if (!knows) { knows = true; out.copy(D.pos); const r = Math.hypot(out.x, out.z); if (r > .5 && r < 6) { out.x *= 1 + 1.2 / r; out.z *= 1 + 1.2 / r; } } };
  D.fixed = (dt) => {
    D.prev = D.angle; let torque = D.load; D.load = 0;
    if (!D.latched) {
      if (o.wind !== false && ctx.sys.physics?.windAt) { const k = ctx.sys.physics.windAt(out, _w); _d.set(0, 0, 1).applyQuaternion(D.quat); const n = (_w.x * _d.x + _w.z * _d.z), p = .6 * n * Math.abs(n) * 1.1 * k * w * h * (o.wind === undefined ? .35 : +o.wind); torque += -p * w / 2 * sign * dir; }
      if (D.target >= 0) { const want = Math.max(-2.2, Math.min(2.2, (D.target - D.angle) * 4)) * D.strength, f = (want - D.speed) * I * 9, lim = 230 * w * .9 * D.strength; torque += Math.max(-lim, Math.min(lim, f)); if (Math.abs(D.target - D.angle) < .01 && Math.abs(D.speed) < .03) D.target = D.target < .01 ? 0 : -1; }
      D.speed += torque / I * dt; const rub = (o.drag ?? .35) * dt; D.speed = Math.abs(D.speed) < rub * .3 ? 0 : D.speed - Math.sign(D.speed) * Math.min(Math.abs(D.speed), rub * .3) - D.speed * rub; D.speed = Math.max(-5, Math.min(5, D.speed)); D.angle += D.speed * dt;
      if (D.angle <= 0 && D.speed < 0) { const hit = -D.speed; D.angle = 0; if (hit > .15) { D.onSlam?.(hit); ctx.bus.emit('door:slam', D.report(hit)); } if (D.hasLatch && hit < 3.2) { D.latched = true; D.speed = 0; D.target = -1; } else D.speed = hit * .25; }
      if (D.angle >= max) { D.angle = max; if (D.speed > 1) D.onSlam?.(D.speed); D.speed *= -.2; }
    }
    D.place(D.angle);
  };
  const rep = { door: D, speed: 0 }; D.report = (s) => { rep.speed = s; return rep; };
  D.update = (a) => { obj.rotation.y = rest + sign * (D.prev + (D.angle - D.prev) * a); };
  if (o.open) { D.angle = D.prev = o.open * max; D.latched = false; } D.place(D.angle); D.start = { angle: D.angle, latched: D.latched };
  D.reset = () => { D.angle = D.prev = D.start.angle; D.latched = D.start.latched; D.speed = 0; D.target = -1; D.barred = false; D.place(D.angle); };
  return D;
}

// ---- pendulum: a weight on a rod, solved on the sphere with RK4, so a 1 m one takes 2.0 s and keeps its energy except for the rubbing ------------
// opts: anchor Vector3 (world), length 1, mass 2, damp .06 (1/s), area .05 m2 for the wind, obj (its -y points along the rod, its origin at the anchor)
export function makePendulum(ctx, o) {
  const L = o.length ?? 1, P = { obj: o.obj || null, anchor: o.anchor.clone(), L, mass: o.mass ?? 2, damp: o.damp ?? .06, dir: new THREE.Vector3(0, -1, 0), prev: new THREE.Vector3(0, -1, 0), vel: new THREE.Vector3(), asleep: !o.angle, still: 0, pos: new THREE.Vector3() };
  if (o.angle) { P.dir.set(Math.sin(o.angle), -Math.cos(o.angle), 0); P.prev.copy(P.dir); }
  const a = [0, 0, 0], k1 = [0, 0, 0], k2 = [0, 0, 0], k3 = [0, 0, 0], k4 = [0, 0, 0]; let fx = 0, fz = 0;
  const acc = (x, y, z, vx, vy, vz, out) => { const v2 = vx * vx + vy * vy + vz * vz, gx = fx / L, gy = -G / L, gz = fz / L, n = gx * x + gy * y + gz * z; out[0] = gx - (n + v2) * x - P.damp * vx; out[1] = gy - (n + v2) * y - P.damp * vy; out[2] = gz - (n + v2) * z - P.damp * vz; };
  P.knock = (x, y, z) => { _v.set(x, y, z).multiplyScalar(1 / (P.mass * L)); _v.addScaledVector(P.dir, -_v.dot(P.dir)); P.vel.add(_v); P.asleep = false; P.still = 0; };      // impulse in N s
  P.fixed = (dt) => {
    P.prev.copy(P.dir); fx = fz = 0; if (o.area) { const k = ctx.sys.physics?.windAt ? ctx.sys.physics.windAt(P.anchor, _w) : 0, s = Math.hypot(_w.x, _w.z); if (k * s > .4) { const f = .6 * s * 1.1 * o.area / P.mass * k; fx = _w.x * f; fz = _w.z * f; if (Math.hypot(fx, fz) > .01) P.asleep = false; } }
    if (P.asleep) return; const r = P.dir, v = P.vel, h = dt;
    acc(r.x, r.y, r.z, v.x, v.y, v.z, k1); const v1x = v.x + k1[0] * h / 2, v1y = v.y + k1[1] * h / 2, v1z = v.z + k1[2] * h / 2;
    acc(r.x + v.x * h / 2, r.y + v.y * h / 2, r.z + v.z * h / 2, v1x, v1y, v1z, k2); const v2x = v.x + k2[0] * h / 2, v2y = v.y + k2[1] * h / 2, v2z = v.z + k2[2] * h / 2;
    acc(r.x + v1x * h / 2, r.y + v1y * h / 2, r.z + v1z * h / 2, v2x, v2y, v2z, k3); const v3x = v.x + k3[0] * h, v3y = v.y + k3[1] * h, v3z = v.z + k3[2] * h;
    acc(r.x + v2x * h, r.y + v2y * h, r.z + v2z * h, v3x, v3y, v3z, k4);
    r.x += h / 6 * (v.x + 2 * v1x + 2 * v2x + v3x); r.y += h / 6 * (v.y + 2 * v1y + 2 * v2y + v3y); r.z += h / 6 * (v.z + 2 * v1z + 2 * v2z + v3z); v.x += h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); v.y += h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); v.z += h / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
    r.normalize(); v.addScaledVector(r, -v.dot(r)); const s = v.length(); if (s > 12) v.multiplyScalar(12 / s); if (s < .004 && r.y < -.99998 && !fx && !fz) { if ((P.still += dt) > 1) { P.asleep = true; r.set(0, -1, 0); v.set(0, 0, 0); } } else P.still = 0;
  };
  P.energy = () => P.mass * (G * L * P.dir.y + .5 * L * L * P.vel.lengthSq());
  P.update = (al) => { P.pos.copy(P.anchor).addScaledVector(P.dir, L); if (!P.obj) return; _d.copy(P.prev).lerp(P.dir, al).normalize(); _q.setFromUnitVectors(DOWN, _d); if (P.obj.parent && !P.obj.parent.isScene) { P.obj.parent.getWorldQuaternion(_q2); _q.premultiply(_q2.invert()); } P.obj.quaternion.copy(_q); };
  return P;
}

// ---- rope and chain -----------------------------------------------------------------------------------------------------------------
// opts: a Vector3, b Vector3 or null (loose end), length, segs, mass per metre 1, damp .4, area per metre for the wind, floor(x,z) height or null, iters.
// a and b are read every step, so move them to move the ends. tied: {h: handle, off: Vector3} pulls a loose thing on the b end.
export function makeRope(ctx, o) {
  const n = (o.segs ?? 12) + 1, len = o.length ?? o.a.distanceTo(o.b), seg = len / (n - 1), p = new Float32Array(n * 3), q = new Float32Array(n * 3), R = { n, p, q, seg, len, a: o.a, b: o.b || null, tight: 0, asleep: false, still: 0, mass: (o.mass ?? 1) * len, mesh: null, tied: o.tied || null };
  const fill = () => { for (let i = 0; i < n; i++) { const t = i / (n - 1); for (let k = 0; k < 3; k++) { const c = 'xyz'[k]; p[i * 3 + k] = R.b ? R.a[c] + (R.b[c] - R.a[c]) * t : R.a[c] - (k === 1 ? len * t : 0); } } q.set(p); }; fill(); R.reset = () => { fill(); R.asleep = false; R.still = 0; };
  let lax = o.a.x, lay = o.a.y, laz = o.a.z, lbx = 0, lby = 0, lbz = 0; const iters = o.iters ?? 24, last = new Float32Array(p);
  R.knock = (x, y, z, at = .5) => { const i = Math.min(n - 1, Math.max(1, Math.round(at * (n - 1)))); for (let k = -1; k <= 1; k++) { const j = i + k; if (j < 1 || j >= n) continue; const f = (k ? .5 : 1) / 60 / Math.max(.05, R.mass / n); q[j * 3] -= x * f; q[j * 3 + 1] -= y * f; q[j * 3 + 2] -= z * f; } R.asleep = false; R.still = 0; };
  R.fixed = (dt) => {
    const a = R.a, b = R.b; if (Math.abs(a.x - lax) + Math.abs(a.y - lay) + Math.abs(a.z - laz) > 1e-4 || b && Math.abs(b.x - lbx) + Math.abs(b.y - lby) + Math.abs(b.z - lbz) > 1e-4) { R.asleep = false; R.still = 0; } lax = a.x; lay = a.y; laz = a.z; if (b) { lbx = b.x; lby = b.y; lbz = b.z; }
    let wx = 0, wz = 0; if (o.area) { _v.set(p[3], p[4], p[5]); const k = ctx.sys.physics?.windAt ? ctx.sys.physics.windAt(_v, _w) : 0, s = Math.hypot(_w.x, _w.z), f = .6 * s * 1.1 * o.area / (o.mass ?? 1) * k; wx = _w.x * f; wz = _w.z * f; if (Math.hypot(wx, wz) > .05) R.asleep = false; }
    last.set(p); if (R.asleep) return; const damp = 1 - (o.damp ?? .4) * dt; let moved = 0;
    for (let i = 1; i < n; i++) { if (b && i === n - 1) break; const j = i * 3; for (let k = 0; k < 3; k++) { const c = p[j + k]; let v = (c - q[j + k]) * damp; v = Math.max(-.35, Math.min(.35, v)); moved = Math.max(moved, Math.abs(v)); q[j + k] = c; p[j + k] = c + v + (k === 1 ? -G : k === 0 ? wx : wz) * dt * dt; } if (o.floor) { const g = o.floor(p[j], p[j + 2]) + (o.radius ?? .02); if (p[j + 1] < g) { p[j + 1] = g; q[j] += (p[j] - q[j]) * .5; q[j + 2] += (p[j + 2] - q[j + 2]) * .5; q[j + 1] = g; } } }
    for (let it = 0; it < iters; it++) { p[0] = a.x; p[1] = a.y; p[2] = a.z; if (b) { p[n * 3 - 3] = b.x; p[n * 3 - 2] = b.y; p[n * 3 - 1] = b.z; } for (let s = 0; s < n - 1; s++) { const i = it & 1 ? n - 2 - s : s, j = i * 3, x = p[j + 3] - p[j], y = p[j + 4] - p[j + 1], z = p[j + 5] - p[j + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6; if (d <= seg && !o.stiff) continue; const e = (d - seg) / d, wa = i === 0 ? 0 : 1, wb = b && i === n - 2 ? 0 : 1, t = wa + wb; if (!t) continue; const ka = e * wa / t, kb = e * wb / t; p[j] += x * ka; p[j + 1] += y * ka; p[j + 2] += z * ka; p[j + 3] -= x * kb; p[j + 4] -= y * kb; p[j + 5] -= z * kb; } }
    p[0] = q[0] = a.x; p[1] = q[1] = a.y; p[2] = q[2] = a.z; if (b) { const e = n * 3; p[e - 3] = q[e - 3] = b.x; p[e - 2] = q[e - 2] = b.y; p[e - 1] = q[e - 1] = b.z; R.tight = Math.max(0, a.distanceTo(b) / len - 1); }
    if (moved < 4e-5) { if ((R.still += dt) > 1) { R.asleep = true; q.set(p); } } else R.still = 0;
  };
  R.energy = () => { let e = 0; const m = R.mass / n; for (let i = 0; i < n; i++) { const j = i * 3, x = (p[j] - q[j]) * 60, y = (p[j + 1] - q[j + 1]) * 60, z = (p[j + 2] - q[j + 2]) * 60; e += m * (.5 * (x * x + y * y + z * z) + G * p[j + 1]); } return e; };
  // visible: kind 'rope' (a tube) or 'chain' (linked rings)
  R.show = (scene, kind, mat, r = o.radius ?? .02) => {
    if (kind === 'chain') {
      const lk = r * 5.2, count = Math.max(2, Math.round(len / lk)), g = new THREE.TorusGeometry(r * 2, r * .62, 5, 10); g.scale(.8, 1.5, 1); const m = new THREE.InstancedMesh(g, mat, count); m.frustumCulled = false; m.castShadow = true; scene.add(m); R.mesh = m;
      R.update = (al) => { if (!m.visible) return; for (let i = 0; i < count; i++) { const u = (i + .5) / count * (n - 1), s = Math.min(n - 2, Math.floor(u)), f = u - s, j = s * 3; for (let k = 0; k < 3; k++) { const c = 'xyz'[k], A = last[j + k] + (p[j + k] - last[j + k]) * al, B = last[j + 3 + k] + (p[j + 3 + k] - last[j + 3 + k]) * al; _v[c] = A + (B - A) * f; _d[c] = B - A; } _d.normalize(); _q.setFromUnitVectors(UP, _d); _q2.setFromAxisAngle(UP, i & 1 ? Math.PI / 2 : 0); _q.multiply(_q2); m.setMatrixAt(i, _m.compose(_v, _q, _s)); } m.instanceMatrix.needsUpdate = true; };
    } else {
      const S = 6, g = new THREE.BufferGeometry(), P = new Float32Array(n * S * 3), N = new Float32Array(n * S * 3), U = new Float32Array(n * S * 2), ix = []; for (let i = 0; i < n; i++) for (let s = 0; s < S; s++) { U[(i * S + s) * 2] = s / S * 2; U[(i * S + s) * 2 + 1] = i * seg / (r * 12); if (i < n - 1) { const a = i * S + s, b = i * S + (s + 1) % S; ix.push(a, b, a + S, b, b + S, a + S); } }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.castShadow = true; scene.add(m); R.mesh = m;
      const side = new THREE.Vector3(), bi = new THREE.Vector3(); R.update = (al) => { if (!m.visible) return; side.set(1, 0, 0); for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3, j = i * 3; _d.set(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]).normalize(); if (Math.abs(_d.dot(side)) > .9) side.set(0, 0, 1); side.addScaledVector(_d, -_d.dot(side)).normalize(); bi.crossVectors(_d, side); for (let s = 0; s < S; s++) { const c = Math.cos(s * Math.PI * 2 / S), e = Math.sin(s * Math.PI * 2 / S), k = (i * S + s) * 3; for (let x = 0; x < 3; x++) { const y = 'xyz'[x], nn = side[y] * c + bi[y] * e; N[k + x] = nn; P[k + x] = last[j + x] + (p[j + x] - last[j + x]) * al + nn * r; } } } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; };
    }
    R.update(1); return R.mesh;
  };
  R.dispose = () => { if (R.mesh) { R.mesh.removeFromParent(); R.mesh.geometry.dispose(); } };
  return R;
}
