// Small changes to the tower's baked meshes, made in place: no new draw calls, and the baked light stays where it was.
//   mendStairs(root)            turns round the side strips of the flights that face the wall (seen from the room they were holes: a black and white checkerboard),
//                               gives them the baked light of the step ends beside them, and takes both down to the tone of the treads.
//   makeTools(root, wall) -> { list, set(bySize) }   the hand tools on the workshop board. set(true) hangs them all in one row, longest first.
//   makeCloth(mesh) -> { shape(fn(p, c)) , back() }  bends a blanket or a pillow: fn moves p (metres, in the mesh's own space) and darkens c (0..1)
import * as THREE from 'three';
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Vector3();
const touch = (at) => { (at.data ?? at).needsUpdate = true; };

export function mendStairs(root) {
  const ends = new Map(), strips = []; let turned = 0; root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || !/^static_stair_/.test(o.name)) return; const mat = o.material?.name; if (mat !== 'plaster' && mat !== 'stone') return;
    const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, L = g.attributes.uv1, I = g.index, M = o.matrixWorld, done = new Set(), flight = /^static_stair_([a-z]+)/.exec(o.name)[1]; let rMax = 0;
    for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i).applyMatrix4(M); rMax = Math.max(rMax, Math.hypot(a.x, a.z)); }
    for (let t = 0; t < I.count; t += 3) {
      const i = I.getX(t), j = I.getX(t + 1), k = I.getX(t + 2); a.fromBufferAttribute(P, i).applyMatrix4(M); b.fromBufferAttribute(P, j).applyMatrix4(M); c.fromBufferAttribute(P, k).applyMatrix4(M);
      m.copy(a).add(b).add(c).divideScalar(3); const r = Math.hypot(m.x, m.z); if (r > rMax - .75) continue; n.subVectors(b, a).cross(c.sub(a)).normalize(); const out = (n.x * m.x + n.z * m.z) / r; if (Math.abs(n.y) > .3) continue;
      if (mat === 'stone') { if (out > -.5) continue; for (const q of [i, j, k]) done.add(q); continue; }             // a step end, facing the room
      if (out > .5) { I.setX(t + 1, k); I.setX(t + 2, j); turned++; for (const q of [i, j, k]) if (!done.has(q)) { done.add(q); N.setXYZ(q, -N.getX(q), -N.getY(q), -N.getZ(q)); } } else if (out < -.5) for (const q of [i, j, k]) done.add(q);      // the strip under them, whichever way it faced
    }
    if (!done.size) return; if (mat === 'stone') { const E = ends.get(flight) || []; ends.set(flight, E); for (const q of done) { a.fromBufferAttribute(P, q).applyMatrix4(M); E.push({ x: a.x, y: a.y, z: a.z, u: L?.getX(q), v: L?.getY(q) }); if (C) C.setXYZ(q, C.getX(q) * END, C.getY(q) * END, C.getZ(q) * END); } if (C) touch(C); return; }
    I.needsUpdate = true; touch(N); strips.push({ P, C, L, M, done, flight });
  });
  for (const s of strips) { const E = ends.get(s.flight); if (!E?.length) continue; for (const q of s.done) { a.fromBufferAttribute(s.P, q).applyMatrix4(s.M); let e = null, bd = 1e9; for (const k of E) { const d = (k.x - a.x) ** 2 + (k.y - a.y) ** 2 * .4 + (k.z - a.z) ** 2; if (d < bd) { bd = d; e = k; } } if (s.L && e.u !== undefined) s.L.setXY(q, e.u, e.v); if (s.C) s.C.setXYZ(q, .5 * END, .5 * END, .5 * END); } if (s.L) touch(s.L); if (s.C) touch(s.C); }
  return turned;
}
const END = .72;

// The tools as tower_props2.py hung them: kind, place on the board, half box [x0, x1, y0, y1], length
const KIT = [['hammer', -.66, .2], ['hammer', -.5, .18], ['saw', -.2, .36], ['saw', -.2, .2], ['spanner', .12, .3, .2], ['spanner', .2, .3, .24], ['spanner', .29, .3, .28], ['spanner', .39, .3, .32], ['driver', -.66, -.16, .2], ['driver', -.58, -.16, .24], ['driver', -.5, -.16, .28], ['pliers', -.36, -.16], ['pliers', -.22, -.16], ['brace', -.02, -.14], ['driver', .14, -.12, .16]];
const BOX = { hammer: () => [-.1, .06, -.155, .155], saw: () => [-.255, .295, -.085, .065], spanner: (L) => [-.03, .03, -L / 2 - .004, L / 2 + .03], driver: (L) => [-.017, .017, -L / 2 - .004, L / 2 + .004], pliers: () => [-.042, .042, -.11, .095], brace: () => [-.034, .084, -.185, .175] };
export function makeTools(root, wall) {
  if (!wall) return null; const W = new THREE.Matrix4().compose(wall.position, wall.quaternion, new THREE.Vector3(1, 1, 1)), Wi = W.clone().invert(), list = KIT.map(([k, x, y, L]) => { const q = BOX[k](L), turn = k === 'saw', w = turn ? q[3] - q[2] : q[1] - q[0], h = turn ? q[1] - q[0] : q[3] - q[2]; return { k, x, y, q, turn, w, h, parts: new Map(), nx: 0, ny: 0 }; }), meshes = []; root.updateMatrixWorld(true);
  root.traverse((o) => { // find each tool's corners in the merged room mesh
    if (!o.isMesh || !/^static_workshop/.test(o.name) && !/^static_workshop/.test(o.parent?.name || '')) return; const g = o.geometry, P = g.attributes.position, I = g.index, name = o.material?.name, L = new THREE.Matrix4().multiplyMatrices(Wi, o.matrixWorld), owner = new Map(); if (!I || !/^(iron|wood|metalpaint|brass)$/.test(name)) return;
    for (let t = 0; t < I.count; t += 3) {
      m.set(0, 0, 0); for (let j = 0; j < 3; j++) m.add(a.fromBufferAttribute(P, I.getX(t + j)).applyMatrix4(L)); m.divideScalar(3); if (Math.abs(m.x) > .86 || Math.abs(m.y) > .52 || m.z < .0035 || m.z > .09) continue;
      let best = null, bd = 1.0001; for (const T of list) { const q = T.q, dx = m.x - T.x, dy = m.y - T.y, d = Math.max(Math.abs(dx - (q[0] + q[1]) / 2) / (q[1] - q[0]) * 2, Math.abs(dy - (q[2] + q[3]) / 2) / (q[3] - q[2]) * 2); if (d < bd) { bd = d; best = T; } }
      if (best) for (let j = 0; j < 3; j++) { const i = I.getX(t + j); if (!owner.has(i)) owner.set(i, best); }
    }
    if (!owner.size) return; const N = g.attributes.normal, back = L.clone().invert(), nm = new THREE.Matrix3().getNormalMatrix(L), nb = nm.clone().invert(), E = []; for (const [i, T] of owner) { a.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); E.push({ i, T, p: a.clone(), n: n.clone() }); T.parts.set(o.uuid, true); } meshes.push({ P, N, E, L, back, nm, nb });
  });
  // the row: longest on the left, every top at the same height
  const row = list.filter(T => T.parts.size).sort((p, q) => q.h - p.h); let total = 0; for (const T of row) total += T.w; const gap = (1.56 - total) / Math.max(1, row.length - 1); let x = -.78; for (const T of row) { T.nx = x + T.w / 2; T.ny = .43; x += T.w + gap; }
  let now = false;
  function set(on) {
    if (on === now || !meshes.length) return now; now = on;
    for (const M of meshes) {
      for (const e of M.E) {
        if (!on) { M.P.setXYZ(e.i, e.p.x, e.p.y, e.p.z); M.N.setXYZ(e.i, e.n.x, e.n.y, e.n.z); continue; }
        const T = e.T, q = T.q; a.copy(e.p).applyMatrix4(M.L); n.copy(e.n).applyMatrix3(M.nm).normalize(); let u = a.x - T.x - (q[0] + q[1]) / 2, v = a.y - T.y - (q[2] + q[3]) / 2; if (T.turn) { const s = u; u = -v; v = s; const r = n.x; n.x = -n.y; n.y = r; }
        a.x = T.nx + u; a.y = T.ny - T.h / 2 + v; a.applyMatrix4(M.back); n.applyMatrix3(M.nb).normalize(); M.P.setXYZ(e.i, a.x, a.y, a.z); M.N.setXYZ(e.i, n.x, n.y, n.z);
      }
      touch(M.P); touch(M.N);
    }
    return now;
  }
  return { list: row, set, get bySize() { return now; } };
}

export function makeCloth(mesh) {
  if (!mesh?.isMesh) return null; const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, M = new THREE.Matrix4().compose(mesh.position, mesh.quaternion, mesh.scale), inv = M.clone().invert(), p0 = [], n0 = [], c0 = []; let bent = false;
  for (let i = 0; i < P.count; i++) { p0.push(P.getX(i), P.getY(i), P.getZ(i)); n0.push(N.getX(i), N.getY(i), N.getZ(i)); if (C) c0.push(C.getX(i), C.getY(i), C.getZ(i)); }
  const tone = { v: 1 };
  return {
    shape(fn) {
      for (let i = 0; i < P.count; i++) { a.set(p0[i * 3], p0[i * 3 + 1], p0[i * 3 + 2]).applyMatrix4(M); tone.v = 1; fn(a, tone); a.applyMatrix4(inv); P.setXYZ(i, Math.max(-1, Math.min(1, a.x)), Math.max(-1, Math.min(1, a.y)), Math.max(-1, Math.min(1, a.z))); if (C) C.setXYZ(i, c0[i * 3] * tone.v, c0[i * 3 + 1] * tone.v, c0[i * 3 + 2] * tone.v); }
      touch(P); if (C) touch(C); bent = true;
      // the stored normals are bytes, too coarse to add up in: sum them here, by place, so that seams stay closed
      const I = g.index, sum = new Map(), key = (i) => Math.round(P.getX(i) * 4096) + ',' + Math.round(P.getY(i) * 4096) + ',' + Math.round(P.getZ(i) * 4096), keys = []; for (let i = 0; i < P.count; i++) keys.push(key(i) + (Math.abs(n0[i * 3 + 1]) > .5 ? 't' : 's'));
      for (let t = 0, T = I ? I.count : P.count; t < T; t += 3) { const q = [0, 1, 2].map(k => I ? I.getX(t + k) : t + k); a.fromBufferAttribute(P, q[0]); b.fromBufferAttribute(P, q[1]).sub(a); c.fromBufferAttribute(P, q[2]).sub(a); b.cross(c); for (const i of q) { const r = sum.get(keys[i]) || [0, 0, 0]; r[0] += b.x; r[1] += b.y; r[2] += b.z; sum.set(keys[i], r); } }
      for (let i = 0; i < P.count; i++) { const r = sum.get(keys[i]); if (!r) continue; const l = Math.hypot(r[0], r[1], r[2]) || 1; N.setXYZ(i, r[0] / l, r[1] / l, r[2] / l); } touch(N);
    },
    back() { if (!bent) return; bent = false; for (let i = 0; i < P.count; i++) { P.setXYZ(i, p0[i * 3], p0[i * 3 + 1], p0[i * 3 + 2]); N.setXYZ(i, n0[i * 3], n0[i * 3 + 1], n0[i * 3 + 2]); if (C) C.setXYZ(i, c0[i * 3], c0[i * 3 + 1], c0[i * 3 + 2]); } touch(P); touch(N); if (C) touch(C); },
    get bent() { return bent; },
  };
}
