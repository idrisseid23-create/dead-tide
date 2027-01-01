// Ending 2, morning. Wet footprints out of the front door and down the shell path. They stop a few steps short of the water.
//   makePrints(ctx) -> { count, last: {x,y,z}, dispose() }      count and last are true with drawing off too
import { PATHS, TOP } from '../core/map.js'; import { groundHeight, coast } from '../world/ground.js'; import { makeRng } from '../core/rng.js';
function sole() { // one bare left foot, heel at the bottom
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), e = (x, y, a, b, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); }; g.fillStyle = '#000'; g.fillRect(0, 0, 64, 128); g.filter = 'blur(1.6px)'; g.fillStyle = '#fff'; e(31, 104, 13, 17); e(25, 78, 8, 22, .12); e(31, 47, 18, 15, -.25); e(44, 24, 7.5, 9); e(32, 21, 4.6, 6); e(23.5, 24, 4, 5.4); e(16.5, 29, 3.6, 4.8); e(11, 36, 3.2, 4.2); return c;
}
export function makePrints(ctx) {
  const T = ctx.THREE, rng = makeRng(41), pts = [[0, 4.6], ...PATHS[0]], seg = []; let len = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push([len, l, pts[i - 1], pts[i]]); len += l; }
  const out = { count: 0, last: { x: 0, y: TOP, z: 4.6 }, dispose() {} }, end = len - 4.5, list = [], at = (s) => { const q = seg.find(k => s <= k[0] + k[1]) || seg[seg.length - 1], k = (s - q[0]) / q[1], dx = (q[3][0] - q[2][0]) / q[1], dz = (q[3][1] - q[2][1]) / q[1]; return [q[2][0] + (q[3][0] - q[2][0]) * k, q[2][1] + (q[3][1] - q[2][1]) * k, dx, dz]; };
  for (let who = 0; who < 9; who++) { const off = (rng() - .5) * 1.7, size = who === 4 ? .66 : .9 + rng() * .2, step = .66 * size, stop = end - rng() * 2.2; for (let s = rng() * .6, n = 0; s < stop; s += step * (.94 + rng() * .12), n++) { const [x, z, dx, dz] = at(s), side = n % 2 ? 1 : -1, w = off * Math.min(1, s / 3) + side * .1 * size, px = x - dz * w, pz = z + dx * w; if (coast(px, pz) < 2) break; list.push([px, pz, Math.atan2(dx, -dz) + side * .09 + (rng() - .5) * .1, size, side]); if (pz > out.last.z) { out.last.x = px; out.last.z = pz; } } }
  out.count = list.length; out.last.y = groundHeight(out.last.x, out.last.z); if (!ctx.renderer) return out;
  const tex = new T.CanvasTexture(sole()), m = new T.MeshStandardMaterial({ name: 'wet print', color: 0x07090a, roughness: .07, metalness: 0, transparent: true, opacity: .82, alphaMap: tex, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), g = new T.PlaneGeometry(.125, .28); g.rotateX(-Math.PI / 2);
  const M = new T.Matrix4(), q = new T.Quaternion(), y = new T.Quaternion(), up = new T.Vector3(0, 1, 0), nrm = new T.Vector3(), p = new T.Vector3(), s = new T.Vector3(), group = new T.Group(), D = .18; group.name = 'prints in the morning';
  for (const foot of [1, -1]) { // left feet, then right ones with the picture turned over
    const mine = list.filter(l => l[4] === foot), geo = g.clone(); if (foot > 0) { const u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); } const mesh = new T.InstancedMesh(geo, m, mine.length); mesh.receiveShadow = true; mesh.renderOrder = 3; mesh.frustumCulled = false; group.add(mesh);
    mine.forEach(([x, z, yaw, k], i) => { nrm.set(groundHeight(x - D, z) - groundHeight(x + D, z), 2 * D, groundHeight(x, z - D) - groundHeight(x, z + D)).normalize(); q.setFromUnitVectors(up, nrm).multiply(y.setFromAxisAngle(up, -yaw)); mesh.setMatrixAt(i, M.compose(p.set(x, groundHeight(x, z) + .022, z), q, s.set(k, 1, k))); });
  }
  ctx.scene.add(group); out.mesh = group; out.dispose = () => { ctx.scene.remove(group); for (const c of group.children) { c.geometry.dispose(); c.dispose(); } g.dispose(); m.dispose(); tex.dispose(); }; return out;
}
