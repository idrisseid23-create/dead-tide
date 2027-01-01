// A limp human: twelve weights joined at the real joints, each bone follows its weight. Limits at neck, back, shoulders and hips are done
// here (they only ever take movement out, apart from a gentle push back); elbows and knees are hinges that bend one way.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), RHO = 1025;
//  part: [first bone, end bone, radius, share of weight, parent part, density]. Chest light (air), limbs heavy: so it floats face down, arms trailing.
const PARTS = [
  ['pelvis', 'hips', 'spine', .125, .17, null, .96], ['chest', 'chest', 'neck', .135, .31, 'pelvis', .86], ['head', 'head', null, .095, .08, 'chest', 1.0],
  ['armL', 'armL', 'foreL', .05, .03, 'chest', 1.02], ['foreL', 'foreL', 'handL', .042, .025, 'armL', 1.03], ['armR', 'armR', 'foreR', .05, .03, 'chest', 1.02], ['foreR', 'foreR', 'handR', .042, .025, 'armR', 1.03],
  ['thighL', 'thighL', 'shinL', .08, .1, 'pelvis', 1.02], ['shinL', 'shinL', 'footL', .055, .065, 'thighL', 1.03], ['thighR', 'thighR', 'shinR', .08, .1, 'pelvis', 1.02], ['shinR', 'shinR', 'footR', .055, .065, 'thighR', 1.03],
];
const t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V(), q1 = Q(), q2 = Q(), m1 = new THREE.Matrix4(), ONE = V().set(1, 1, 1);

// opts: mass 75 (soaked 85), vel Vector3, impulse, float true, groove true, limp damping 1
export function makeRagdoll(ctx, S, human, o = {}) {
  const root = human.root, bones = human.bones; root.updateWorldMatrix(true, true); const wp = (n) => bones[n] ? V().setFromMatrixPosition(bones[n].matrixWorld) : null;
  const scale = V().setFromMatrixScale(root.matrixWorld).x || 1, mass = o.mass ?? 75, parts = [], by = {}, joints = [];
  const hips = wp('hips'), up = wp('chest')?.sub(hips).normalize(), right = (wp('thighR') && wp('thighL')) ? wp('thighR').sub(wp('thighL')).normalize() : V().set(1, 0, 0); if (!hips || !up) return null;
  const fwd = V().crossVectors(up, right).normalize(), total = PARTS.reduce((s, p) => s + p[4], 0);
  for (const [name, a, b, r, share, parent, dens] of PARTS) {
    const A = wp(a); if (!A) continue; let B = b && wp(b); const H = { name, bone: bones[a], pos: V(), quat: Q(), vel: V(), ang: V(), pPos: V(), pQuat: Q(), off: V(), bq: Q(), m: mass * share / total, len: 0, parent: null, pts: [], chain: [], asleep: false };
    if (name === 'pelvis') { B = A.clone().addScaledVector(right, .07 * scale); A.addScaledVector(right, -.07 * scale); } else if (name === 'chest') { const mid = B.clone().sub(A); A.addScaledVector(mid, -.15); B = A.clone().addScaledVector(mid, .95); }
    else if (name === 'head') B = A.clone().add(t1.copy(A).sub(wp('neck') || hips).normalize().multiplyScalar(.13 * scale)); else if (name.startsWith('fore')) B.addScaledVector(t1.copy(B).sub(A).normalize(), .1 * scale);
    H.len = A.distanceTo(B); H.dir = B.clone().sub(A).normalize(); const R = r * scale, c = A.clone().add(B).multiplyScalar(.5), hh = Math.max(.01, H.len / 2 - (name === 'head' || name === 'pelvis' ? 0 : R * .6)), shapes = [{ t: 'capsule', hh, r: R, q: Q().setFromUnitVectors(t1.set(0, 1, 0), H.dir), vol: 1 }];
    if (name.startsWith('shin')) { const f = wp('foot' + name[4]), toe = wp('toe' + name[4]); if (f && toe) { t2.copy(f).add(toe).multiplyScalar(.5).sub(c); shapes.push({ t: 'ball', r: .045 * scale, x: t2.x + 0, y: t2.y, z: t2.z, vol: .15 }); } }
    H.b = S.addBody({ x: c.x, y: c.y, z: c.z, q: q1.identity(), shapes, mass: H.m, friction: .5, bounce: .02, lin: .1, ang: 2.2 * (o.damp ?? 1), group: 'part', ccd: false, iters: 2 }); // every weight starts unturned, so hinges read zero in this pose
    H.pos.copy(c); H.pPos.copy(c); H.off.copy(t1.setFromMatrixPosition(H.bone.matrixWorld)).sub(c); H.bone.matrixWorld.decompose(t1, H.bq, t2); H.I = H.m * Math.max(.01, H.len * H.len / 12 + R * R * .4);
    const back = name === 'chest' ? -.045 : name === 'pelvis' ? -.02 : 0, vol = H.m / (dens * 1000) / 2; for (let i = 0; i < 2; i++) { const p = V().copy(H.dir).multiplyScalar((i ? 1 : -1) * H.len * .3).addScaledVector(fwd, back); H.pts.push({ p, vol, r: R }); }
    parts.push(H); by[name] = H; if (parent && by[parent]) H.parent = by[parent];
  }
  const conj = (h, v) => v.clone().applyQuaternion(h.quat.clone().invert());
  for (const h of parts) { // joints
    const p = h.parent; if (!p) continue; const at = t3.copy(h.pos).add(h.off).clone(); if (h.name === 'chest') at.copy(wp('chest'));
    if (/^(fore|shin)/.test(h.name)) {
      const want = h.name[0] === 'f' ? fwd : fwd.clone().negate(), cur = Math.acos(Math.max(-1, Math.min(1, p.dir.dot(h.dir)))), ax = V().crossVectors(p.dir, cur > .2 ? h.dir : want); if (ax.lengthSq() < .01) ax.copy(right); ax.normalize(); const min = -cur + (cur > .2 ? .03 : -.02), max = 2.35 - cur;
      const j = S.hinge(p.b, h.b, at.x, at.y, at.z, ax.x, ax.y, ax.z, min, max); joints.push({ j, h, p, hinge: true, soft: !j.hardLimits, ax, min, max });
    } else {
      const sd = h.name.endsWith('L') ? -1 : 1, c = h.name === 'chest' || h.name === 'head' ? up.clone() : h.name.startsWith('thigh') ? up.clone().multiplyScalar(-.85).addScaledVector(fwd, .5) : right.clone().multiplyScalar(.75 * sd).addScaledVector(up, -.45).addScaledVector(fwd, .45); c.normalize();
      const max = h.name === 'chest' ? .5 : h.name === 'head' ? .7 : h.name.startsWith('thigh') ? 1.15 : 1.6, side = V().crossVectors(h.dir, Math.abs(h.dir.y) < .9 ? t1.set(0, 1, 0) : t1.set(1, 0, 0)).normalize();
      const lim = Math.max(max, Math.acos(Math.max(-1, Math.min(1, c.dot(h.dir)))) + .03), twist = h.name === 'chest' ? .45 : h.name === 'head' ? .9 : 1.1;
      joints.push({ j: S.ball(p.b, h.b, at.x, at.y, at.z), h, p, c: conj(p, c), d: h.dir.clone(), side: side.clone(), sideP: side.clone(), max: lim, goal: max, twist });
    }
  }
  // bones between two weights keep the pose they had
  for (const h of parts) { let b = h.bone.parent; while (b && b !== root && !parts.some(p => p.bone === b)) { b.updateMatrix(); h.chain.unshift(b.quaternion.clone()); b = b.parent; } h.from = parts.find(p => p.bone === b) || null; h.world = Q(); }
  const hipLocal = V().setFromMatrixPosition(bones.hips.matrixWorld).applyMatrix4(m1.copy(root.matrixWorld).invert()), rootQ = root.getWorldQuaternion(Q()), v0 = o.vel; if (v0) for (const h of parts) S.setVel(h.b, v0);
  const R = { kind: 'ragdoll', human, parts, by, mass, pos: by.pelvis.pos, vel: by.pelvis.vel, quat: by.pelvis.quat, active: true, still: 0, asleep: false, inWater: 0, float: o.float !== false, groove: o.groove !== false, gx: NaN, gz: 0, surface: null, grip: .5, rootBase: root.position.clone(), rootRot: root.rotation.y };
  const spin = (j, h, p, x, y, z, over, k) => { // stop turning past the limit on axis (x,y,z), and ease back
    const rel = (h.ang.x - p.ang.x) * x + (h.ang.y - p.ang.y) * y + (h.ang.z - p.ang.z) * z, want = Math.min(2.5, over * 5), dv = -want - rel; if (dv >= 0) return; const I = h.I * p.I / (h.I + p.I), f = Math.max(-6, dv * I * k); S.twist(h.b, x * f, y * f, z * f); S.twist(p.b, -x * f, -y * f, -z * f);
  };
  R.limits = () => {
    for (let i = 0; i < joints.length; i++) {
      const J = joints[i], h = J.h, p = J.p; if (J.hinge) { if (!J.soft) continue; q1.copy(p.quat).invert().multiply(h.quat); const a = 2 * Math.atan2(q1.x * J.ax.x + q1.y * J.ax.y + q1.z * J.ax.z, q1.w), ang = a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; t1.copy(J.ax).applyQuaternion(p.quat); if (ang > J.max) spin(J, h, p, t1.x, t1.y, t1.z, ang - J.max, .8); else if (ang < J.min) spin(J, h, p, -t1.x, -t1.y, -t1.z, J.min - ang, .8); continue; }
      if (J.max > J.goal) J.max = Math.max(J.goal, J.max - .004); t1.copy(J.c).applyQuaternion(p.quat); t2.copy(J.d).applyQuaternion(h.quat); const c = Math.max(-1, Math.min(1, t1.dot(t2))), a = Math.acos(c); if (a > J.max) { t3.crossVectors(t1, t2); const l = t3.length(); if (l > 1e-4) { t3.multiplyScalar(1 / l); spin(J, h, p, t3.x, t3.y, t3.z, a - J.max, .8); } }
      t3.copy(J.side).applyQuaternion(h.quat); t4.copy(J.sideP).applyQuaternion(p.quat); t4.addScaledVector(t2, -t4.dot(t2)); const l = t4.length(); if (l > .2) { t4.multiplyScalar(1 / l); t5.crossVectors(t4, t3); const tw = Math.atan2(t5.dot(t2), t4.dot(t3)); if (Math.abs(tw) > J.twist) { const s = Math.sign(tw); spin(J, h, p, t2.x * s, t2.y * s, t2.z * s, Math.abs(tw) - J.twist, .8); } }
    }
  };
  // write the bones. a = how far between the last two steps
  R.pose = (a) => {
    for (let i = 0; i < parts.length; i++) {
      const h = parts[i]; q1.slerpQuaternions(h.pQuat, h.quat, a); h.world.copy(q1).multiply(h.bq); const b = h.bone; q2.copy(h.from ? h.from.world : rootQ); for (let k = 0; k < h.chain.length; k++) q2.multiply(h.chain[k]); b.quaternion.copy(q2.invert()).multiply(h.world);
      if (h.name === 'pelvis') { t1.copy(h.off).applyQuaternion(q1).add(t2.copy(h.pPos).lerp(h.pos, a)); t3.copy(hipLocal).multiplyScalar(scale).applyQuaternion(rootQ); root.position.copy(t1).sub(t3); if (root.parent && !root.parent.isScene) root.parent.worldToLocal(root.position); }
    }
  };
  R.part = (n) => by[n] || by.pelvis; R.nearest = (pt) => { let d = 1e9, r = parts[0]; for (let i = 0; i < parts.length; i++) { const e = parts[i].pos.distanceToSquared(pt); if (e < d) { d = e; r = parts[i]; } } return r; };
  R.grabPoint = (part, out) => { const h = R.part(part); return out.copy(h.dir).multiplyScalar(h.len * .5).applyQuaternion(h.quat).add(h.pos); };
  R.energy = () => { let e = 0; for (const h of parts) e += h.m * (.5 * h.vel.lengthSq() + 9.81 * h.pos.y) + .5 * h.I * h.ang.lengthSq(); return e; };
  R.dispose = () => { for (const J of joints) S.removeJoint(J.j); for (const h of parts) S.removeBody(h.b); joints.length = 0; R.active = false; };
  return R;
}

// A stand-in person made of bare bones, for tests and for when no model has loaded: same bone names, 1.78 m, arms a little out.
export function bareHuman() {
  const B = {}, root = new THREE.Group(), add = (n, p, x, y, z) => { const b = new THREE.Bone(); b.name = n; b.position.set(x, y, z); (p ? B[p] : root).add(b); B[n] = b; };
  add('hips', null, 0, .96, 0); add('spine', 'hips', 0, .12, 0); add('chest', 'spine', 0, .18, 0); add('neck', 'chest', 0, .26, 0); add('head', 'neck', 0, .09, -.01);
  for (const [s, k] of [['L', -1], ['R', 1]]) { add('shoulder' + s, 'chest', .05 * k, .2, 0); add('arm' + s, 'shoulder' + s, .13 * k, 0, 0); add('fore' + s, 'arm' + s, .1 * k, -.26, 0); add('hand' + s, 'fore' + s, .07 * k, -.24, -.02); add('thigh' + s, 'hips', .1 * k, -.04, 0); add('shin' + s, 'thigh' + s, 0, -.43, -.01); add('foot' + s, 'shin' + s, 0, -.42, .02); add('toe' + s, 'foot' + s, 0, -.05, -.14); }
  return { root, bones: B, skinned: [] };
}
