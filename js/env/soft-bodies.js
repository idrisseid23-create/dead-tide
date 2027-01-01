// A body left on a soft patch of sand goes under in about a minute, and only a hand stays out. Lift or drag it and it comes up again.
// createSoftBodies(ctx) -> { sunk(b) 0..1, count }      body.soak is saved with the body
import * as THREE from 'three';
const SECONDS = 55, DEEP = .46;
export function createSoftBodies(ctx) {
  const S = ctx.state, seen = new WeakMap(), a = new THREE.Vector3(), b2 = new THREE.Vector3(), q = new THREE.Quaternion(), qp = new THREE.Quaternion(), qw = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0); let pressT = 0;
  function aim(bone, child, dir, k) { // turn a bone so that its child lies towards dir
    if (!bone || !child) return; bone.updateWorldMatrix(true, false); child.updateWorldMatrix(false, false); a.setFromMatrixPosition(bone.matrixWorld); b2.setFromMatrixPosition(child.matrixWorld).sub(a).normalize(); q.setFromUnitVectors(b2, dir); bone.getWorldQuaternion(qw); bone.parent.getWorldQuaternion(qp); q.multiply(qw); q.premultiply(qp.invert()); bone.quaternion.slerp(q, k); bone.updateWorldMatrix(false, true);
  }
  const lean = new THREE.Vector3();
  return {
    count: 0, sunk: (b) => b.soak || 0,
    fixed(dt) {
      const sand = ctx.sys.sand, L = S.bodies; pressT -= dt; const press = pressT <= 0; if (press) pressT = 2.5; this.count = 0;
      for (let i = 0; i < L.length; i++) { const b = L[i]; if (b.phase !== 'open' && b.phase !== 'ashore') { if (b.soak) b.soak = b.phase === 'drag' ? Math.max(0, b.soak - dt * .7) : 0; continue; } const k = sand?.softAt?.(b.x, b.z) || 0; if (k < .35) continue; b.soak = Math.min(1, (b.soak || 0) + dt / SECONDS * Math.min(1, k * 1.3)); this.count++; if (press && b.soak < 1) sand.press(b.x, b.z, b.yaw, 'body', .03 + .05 * b.soak); }
    },
    update() {
      const B = ctx.sys.bodies, L = S.bodies; if (!B?.humanOf) return; for (let i = 0; i < L.length; i++) { const b = L[i]; if (!b.soak && !seen.has(b)) continue; const h = B.humanOf(b); if (!h) { seen.delete(b); continue; } let m = seen.get(b); if (!m) { m = { set: NaN, y: 0, arm: 0 }; seen.set(b, m); } const r = h.root; if (b.phase === 'drag' || b.phase === 'slab' || b.phase === 'logged') { m.set = NaN; m.arm = 0; continue; }
        if (r.position.y !== m.set) { m.y = r.position.y; m.arm = 0; } const e = b.soak * b.soak * (3 - 2 * b.soak); r.position.y = m.set = m.y - DEEP * e;
        if (b.soak > .3 && m.arm < .999) { const k = Math.min(1, (b.soak - .3) / .5); if (k > m.arm + .02 || k >= 1) { m.arm = k; r.updateMatrixWorld(true); const s = h.bones.armR ? 'R' : 'L'; lean.set(Math.sin(b.id * 2.3) * .22, 1, Math.cos(b.id * 1.7) * .2).normalize(); aim(h.bones['arm' + s], h.bones['fore' + s], lean, k); aim(h.bones['fore' + s], h.bones['hand' + s], UP, k); } } }
    },
  };
}
