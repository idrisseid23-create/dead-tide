// Limp. While one of them lies knocked down, or falls off the wall, what you see is a real ragdoll: heavy, with joint limits, until it settles and sleeps.
// Drawn only: the rules never look at where it ends, so a night runs the same with no picture.
//   limp(ctx, e, vx, vy, vz) -> true if he is limp now       stand(e, clip, opts) he gets his joints back from just the way he lies, and plays clip
//   away(e, P, v) -> [x, z] a push of v m/s away from you    While he is limp e.human.driven is set and show() in enemies.js keeps its hands off him
const OUT = [0, 0];
export function limp(ctx, e, vx = 0, vy = 0, vz = 0) {
  const h = e.human; if (!h?.ragdoll || !h.bones?.hips || !ctx.sys.physics?.ragdoll) return false; if (h.driven) return true;
  h.reach?.('L', null); h.reach?.('R', null); h.look?.(null); return !!h.ragdoll(true, { mass: 84, damp: 1.15, groove: e.y < 4, vel: { x: vx, y: vy, z: vz } });
}
export function stand(e, clip, o) { const h = e.human; if (!h) return; if (h.driven) { h.ragdoll(false, { y: e.y }); const d = e.d; if (d) { d.ox = h.root.position.x - e.x; d.oz = h.root.position.z - e.z; d.oy = 0; d.yaw = h.yaw; d.slow = 2.6; } } if (clip) h.play?.(clip, o); }
export function away(e, P, v = 1) { const x = e.x - P.x, z = e.z - P.z, l = Math.hypot(x, z) || 1; OUT[0] = x / l * v; OUT[1] = z / l * v; return OUT; }
