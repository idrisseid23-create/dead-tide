// Bends a skeleton from world-space wishes: hips here, feet there, wrists there. Works on the keeper model and on the stand-in alike,
// because every bone's own axes line up with the body (x right, y up, -z forward) when the person stands with hanging arms.
// The hinge of elbow and knee is the bone's own x axis: + bends an elbow, - bends a knee. Nothing here allocates after makeRig().
import * as THREE from 'three';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const a1 = V(), a2 = V(), a3 = V(), b1 = V(), b2 = V(), b3 = V(), m = new THREE.Matrix4(), q1 = Q(), q2 = Q(), e1 = new THREE.Euler();

// turn whose x, y axes are as given (y exact, x made square to it)
export function basis(x, y, out) { b2.copy(y).normalize(); b1.copy(x).addScaledVector(b2, -x.dot(b2)); if (b1.lengthSq() < 1e-8) b1.set(b2.y, b2.z, b2.x).addScaledVector(b2, -(b2.y * b2.x + b2.z * b2.y + b2.x * b2.z)); b1.normalize(); b3.crossVectors(b1, b2); return out.setFromRotationMatrix(m.makeBasis(b1, b2, b3)); }
// a hand whose fingers point along f and whose palm faces p
export function handTurn(s, f, p, out) { a1.copy(f).negate(); a2.copy(p).multiplyScalar(s === 'L' ? 1 : -1); return basis(a2, a1, out); }

export function makeRig(human) {
  const B = human.bones, root = human.root, X = new THREE.Vector3(1, 0, 0), fix = {}, FIN = [1, 2, 3, 4, 5]; root.updateMatrixWorld(true);
  for (const [p, c] of [['arm', 'fore'], ['fore', 'hand'], ['thigh', 'shin'], ['shin', 'foot']]) for (const s of ['L', 'R']) { const d = B[c + s].position.clone().negate().normalize(); fix[p + s] = basis(X, d, Q()).invert(); }   // each limb bone's own "straight down" turn
  const y = (n) => { let t = 0, b = B[n]; while (b && b.isBone) { t += b.position.y; b = b.parent; } return t; }, hipY = B.hips.position.y, eye = B.eyeL ? y('eyeL') : y('head') + .05;
  const R = {
    B, root, hipY, la: B.foreL.position.length(), lb: B.handL.position.length(), palm: B.f3L_1 ? -B.f3L_1.position.y * .8 : .08, ankle: y('footL'), eyeUp: eye - hipY, len: { arm: B.foreL.position.length() + B.handL.position.length(), leg: B.shinL.position.length() + B.footL.position.length() }, wq: { chest: Q(), hips: Q() }, side: { L: -1, R: 1 }, shoulder: { L: V(), R: V() }, hip: { L: V(), R: V() }, hand: { L: { pos: V(), quat: Q() }, R: { pos: V(), quat: Q() } },
    // degrees, like humans-pose.js
    turn(n, x, y, z) { B[n].quaternion.setFromEuler(e1.set(x * .017453, y * .017453, z * .017453, 'XZY')); },
    // root and spine are set: note where the limbs hang
    core() { root.updateMatrixWorld(true); B.chest.getWorldQuaternion(R.wq.chest); B.hips.getWorldQuaternion(R.wq.hips); for (const s of ['L', 'R']) { R.shoulder[s].setFromMatrixPosition(B['arm' + s].matrixWorld); R.hip[s].setFromMatrixPosition(B['thigh' + s].matrixWorld); } },
    // two bones to a point. pole: the way elbow or knee should point. Returns how far short it fell.
    limb(s, arm, goal, pole, endQ) {
      const A = B[(arm ? 'arm' : 'thigh') + s], C = B[(arm ? 'fore' : 'shin') + s], E = B[(arm ? 'hand' : 'foot') + s], from = arm ? R.shoulder[s] : R.hip[s], la = C.position.length(), lb = E.position.length(), sign = arm ? 1 : -1;
      a1.copy(goal).sub(from); const want = a1.length(), d = clamp(want, Math.abs(la - lb) + .06, (la + lb) * .995); a1.multiplyScalar(1 / (want || 1)); a2.copy(pole).addScaledVector(a1, -pole.dot(a1)); if (a2.lengthSq() < 1e-6) a2.set(0, 0, 1).addScaledVector(a1, -a1.z); a2.normalize();
      const c = clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1), k = Math.sqrt(1 - c * c); a3.copy(a1).multiplyScalar(la * c).addScaledVector(a2, la * k); // elbow, from the shoulder
      const nx = (a2.y * a1.z - a2.z * a1.y) * sign, ny = (a2.z * a1.x - a2.x * a1.z) * sign, nz = (a2.x * a1.y - a2.y * a1.x) * sign; X1.set(nx, ny, nz); Y1.copy(a3).negate(); basis(X1, Y1, q1).multiply(fix[(arm ? 'arm' : 'thigh') + s]); A.parent.getWorldQuaternion(q2); A.quaternion.copy(q2.invert()).multiply(q1);
      Y1.copy(a1).multiplyScalar(-d).add(a3); basis(X1, Y1, q2).multiply(fix[(arm ? 'fore' : 'shin') + s]); C.quaternion.copy(q1.invert()).multiply(q2); // fore in the arm's space
      if (endQ) { E.quaternion.copy(q2.invert()).multiply(endQ); if (arm && B['twist' + s]) { const q = E.quaternion, t = 2 * Math.atan2(q.y, q.w), w = Math.atan2(Math.sin(t), Math.cos(t)); B['twist' + s].quaternion.setFromAxisAngle(UP, clamp(w, -2.2, 2.2) * .5); } }
      if (arm) { const H = R.hand[s]; H.pos.copy(from).addScaledVector(a1, d); if (endQ) H.quat.copy(endQ); } return want - d;
    },
    gloved(on) { if (on === R.inGlove) return; R.inGlove = on; for (const s of ['L', 'R']) for (const f of FIN) { const b = B[`f${f}${s}_1`]; if (b) b.scale.setScalar(on ? .3 : 1); } }, // fingers vanish inside a boxing glove
    // curl: thumb, index, middle, ring, little, 0 open .. 1 fist, or [first, middle, last joint] for a finger that wraps round a thing. spread in degrees
    fingers(s, c, spread = 0) { const g = s === 'L' ? 1 : -1; for (const f of FIN) { const q = c[f - 1]; for (let j = 1; j < 4; j++) { const k = q.length ? q[j - 1] : q, b = B[`f${f}${s}_${j}`] || NAMES; if (!b.isBone) return; if (f === 1) e1.set((j === 1 ? -6 : 10) * k * .01745, (j === 1 ? 50 : 14) * k * -g * .01745, (j === 1 ? 22 * g : -38 * g) * k * .01745, 'XZY'); // the thumb comes across the palm and closes on the other side
      else e1.set(j === 1 ? (3 - f + .5) * spread * .01745 : 0, 0, (j === 1 ? 72 : j === 2 ? 92 : 58) * k * g * .01745, 'XZY'); b.quaternion.setFromEuler(e1); } } },
  };
  return R;
}
const X1 = V(), Y1 = V(), UP = new THREE.Vector3(0, 1, 0), NAMES = {};
