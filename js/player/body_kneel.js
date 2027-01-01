// A man on the sand lies lower than a hand can reach from standing: to roll him over, tie a tag on, lift or drag him, he goes down on his heels and bends over.
// createKneel(ctx) -> k 0..1 how far down he is (body.js folds the trunk and legs by it), at Vector3 the place his hand goes to, working true while the hand belongs there
//   step(dt, view, rig, reachTo)   once a frame, before the body is hung under the eyes: moves view.eye and the camera down and forward, and turns the camera so that what he looked at stays where it was in the picture
// For the roll and the drag his hand goes to the nearer shoulder of the drawn person, not to the middle of the chest. Drawing only: the rules, the bots and P.eye know nothing of it. bodies-look.js may take the camera at
// the same time (eyes, mirror, pulse): that is one move on top of another, so neither jumps. Nothing here allocates after the start.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), LOW = /^body\.(roll|tag|drag|carry)$/, ease = (x) => x * x * (3 - 2 * x), DOWN = 1.25, RISE = 1.15, OVER = .54, BACK = .27, FAR = .80;   // per second; metres: eyes over the thing, short of it, and at most ahead of his feet
export function createKneel(ctx) {
  const P = ctx.state.player, a = V(), b = V(), to = V(), eye1 = V(), base = V(), put = V(), q = new THREE.Quaternion(), baseQ = new THREE.Quaternion(), hit = { hit: false, dist: 0 }; let id = '', x = 0, fresh = true;
  ctx.bus.on('interact:start', (e) => { if (LOW.test(e.id)) { id = e.id; if (x <= 0) fresh = true; } else id = ''; }); ctx.bus.on('interact:stop', () => { id = ''; });
  function shoulder(rig, out) { // the top of the shoulder that is nearer to his left hand
    const B = ctx.sys.bodies, h = B?.current && B.humanOf?.(B.current), L = h?.bones?.armL, R = h?.bones?.armR; if (!L || !R || !h.root.visible) return false; a.setFromMatrixPosition(L.matrixWorld); b.setFromMatrixPosition(R.matrixWorld); if (Math.hypot(a.x - P.x, a.z - P.z) > Math.hypot(b.x - P.x, b.z - P.z)) a.copy(b); out.copy(a); out.y += .055; return true;
  }
  const K = {
    k: 0, at: V(), working: false,
    step(dt, vw, rig, reach) {
      const eye = vw.eye, cam = ctx.camera; if (x > 0 && eye.equals(put)) { eye.copy(base); cam.position.copy(base); cam.quaternion.copy(baseQ); } // the view was not worked out anew since the last frame
      const on = !!id && reach.on && P.caught <= 0 && !P.boat && !ctx.camHold && P.carry !== 'can'; K.working = on; if (!reach.on) id = '';
      if (on) { if (!/roll|drag/.test(id) || !shoulder(rig, to)) to.copy(reach.p); if (fresh) { K.at.copy(to); fresh = false; } else K.at.lerp(to, 1 - Math.exp(-dt * 9)); }
      x = Math.min(1, Math.max(0, x + dt * (on ? DOWN : -RISE))); K.k = ease(x); if (x <= 0) return;
      a.set(K.at.x - P.x, 0, K.at.z - P.z); const d = a.length() || 1, f = Math.min(FAR, Math.max(.11, d - BACK)); a.multiplyScalar(1 / d); eye1.set(P.x + a.x * f - a.z * .10, Math.max(P.y + .50, Math.min(eye.y, K.at.y + OVER)), P.z + a.z * f + a.x * .10);   // a little to the right, so that the left arm is over it
      b.subVectors(eye1, eye); const l = b.length(); let free = 1; if (l > .05 && ctx.sys.physics?.ray?.(eye, b.multiplyScalar(1 / l), l + .2, hit)) free = Math.max(0, hit.dist - .2) / l;
      base.copy(eye); baseQ.copy(cam.quaternion); a.subVectors(K.at, eye).normalize(); eye.lerp(eye1, K.k * Math.min(1, free)); b.subVectors(K.at, eye).normalize(); cam.quaternion.premultiply(q.setFromUnitVectors(a, b)); cam.position.copy(eye); put.copy(eye);
    },
    reset() { x = 0; K.k = 0; id = ''; K.working = false; fresh = true; },
  };
  return K;
}
