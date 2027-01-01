// Island mesh maths, no three.js: used by the baker (tools/blender/tex_ground_bake.mjs) and, when the baked
// file is missing, at start-up. A chunk is a right-angled triangle tree (RTIN): triangles split only where the
// surface is rough, so cliffs, ledges and path edges get many and flat ground gets few.
import { groundHeight, coast, beachAt, pathAt, noise, fbm, bareAt } from './ground.js';
import { PLACES } from '../core/map.js';
export const SIZE = 16, SPAN = 130;
const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const n3 = (x, y, z) => { const i = Math.floor(y), f = y - i, k = f * f * (3 - 2 * f); return noise(x + i * 17.3, z - i * 9.7) * (1 - k) + noise(x + (i + 1) * 17.3, z - (i + 1) * 9.7) * k; };
// Where the picture of the ground is: groundHeight, pushed in and out along its own slope on cliff faces.
export function surfacePoint(x, z, out, o = 0) {
  const e = .3, h = groundHeight(x, z), gx = (groundHeight(x - e, z) - groundHeight(x + e, z)) / (2 * e), gz = (groundHeight(x, z - e) - groundHeight(x, z + e)) / (2 * e), l = Math.sqrt(gx * gx + gz * gz + 1), steep = sm(.28, .62, 1 - 1 / l);
  let px = x, py = h, pz = z;
  if (steep > .01) {
    const t = Math.hypot(x - PLACES.throat[0], z - PLACES.throat[1]), k = steep * (t < 6 ? .2 : 1);
    const a = 1 - Math.abs(2 * n3(x * .55, h * 1.1, z * .55) - 1), b = 1 - Math.abs(2 * n3(x * 1.5 + 9, h * 3.1, z * 1.5) - 1), c = n3(x * 4.3, h * 5.2, z * 4.3); // joints and ledges cut deep, backs stand out
    const d = ((.55 - a) * .85 + (.5 - b) * .34 + (c - .5) * .16) * k; px += gx / l * d; py += (1 / l) * d * .5; pz += gz / l * d;
  }
  out[o] = px; out[o + 1] = py; out[o + 2] = pz; return out;
}
export const sandMask = (x, z) => sm(.05, .6, beachAt(x, z));
// How much an error matters here (bigger = more triangles).
function weight(x, z) { const d = coast(x, z); if (d < -2.5) return .12 + .5 * sm(-6, -2.5, d); let w = 1 + .7 * sm(.05, .5, pathAt(x, z)) + .25 * (1 - sm(1, 3, Math.abs(d))); w *= 1 - .85 * sandMask(x, z); return w; }

// eps: wanted error in metres per level of detail, finest first. extra(x,z,h) -> [ao, flow] for vertex colours.
export function buildChunk(x0, z0, N, eps, extra = () => [1, 0]) {
  const M = N + 1, st = SIZE / N, P = new Float32Array(M * M * 3), err = new Float32Array(M * M);
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) surfacePoint(x0 + i * st, z0 + j * st, P, (j * M + i) * 3);
  const midErr = (a, b, m) => { a *= 3; b *= 3; m *= 3; return Math.hypot((P[a] + P[b]) / 2 - P[m], (P[a + 1] + P[b + 1]) / 2 - P[m + 1], (P[a + 2] + P[b + 2]) / 2 - P[m + 2]); };
  const id = (x, y) => y * M + x;
  // errors from the smallest triangles up (after mapbox/martini, ISC)
  const nT = N * N * 2 - 2, nP = nT - N * N;
  for (let i = nT - 1; i >= 0; i--) {
    let k = i + 2, ax = 0, ay = 0, bx = 0, by = 0, cx = 0, cy = 0; if (k & 1) bx = by = cx = N; else ax = ay = cy = N;
    while ((k >>= 1) > 1) { const mx = (ax + bx) >> 1, my = (ay + by) >> 1; if (k & 1) { bx = ax; by = ay; ax = cx; ay = cy; } else { ax = bx; ay = by; bx = cx; by = cy; } cx = mx; cy = my; }
    const mx = (ax + bx) >> 1, my = (ay + by) >> 1, m = id(mx, my); err[m] = Math.max(err[m], midErr(id(ax, ay), id(bx, by), m) * weight(x0 + mx * st, z0 + my * st));
    if (i < nP) { const dx = mx + my - ay, dy = my + ax - mx; err[m] = Math.max(err[m], err[id((ax + cx) >> 1, (ay + cy) >> 1)], err[id((bx + cx) >> 1, (by + cy) >> 1)]); void dx; void dy; }
  }
  const map = new Int32Array(M * M).fill(-1), list = [], use = (v) => { if (map[v] < 0) { map[v] = list.length; list.push(v); } return map[v]; };
  const lods = eps.map(E => {
    const idx = [], edge = [[], [], [], []];
    const tri = (ax, ay, bx, by, cx, cy) => {
      const mx = (ax + bx) >> 1, my = (ay + by) >> 1;
      if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && err[id(mx, my)] > E) { tri(cx, cy, ax, ay, mx, my); tri(bx, by, cx, cy, mx, my); return; }
      for (const [x, y] of [[ax, ay], [bx, by], [cx, cy]]) { if (x === 0) edge[0].push(y); if (x === N) edge[1].push(y); if (y === 0) edge[2].push(x); if (y === N) edge[3].push(x); }
      idx.push(use(id(ax, ay)), use(id(bx, by)), use(id(cx, cy)));
    };
    tri(0, 0, N, N, N, 0); tri(N, N, 0, 0, 0, N); return { idx, edge: edge.map(e => [...new Set(e)].sort((a, b) => a - b)) };
  });
  // a curtain below every border hides cracks between neighbours of different detail
  const nTop = list.length, skirt = new Map(), sk = (v) => { if (!skirt.has(v)) skirt.set(v, nTop + skirt.size); return skirt.get(v); };
  for (const L of lods) L.edge.forEach((e, s) => { for (let k = 0; k < e.length - 1; k++) { const v = (q) => s === 0 ? id(0, q) : s === 1 ? id(N, q) : s === 2 ? id(q, 0) : id(q, N), a = v(e[k]), b = v(e[k + 1]), flip = s === 0 || s === 3, A = map[a], B = map[b], C = sk(a), D = sk(b); flip ? L.idx.push(A, B, C, B, D, C) : L.idx.push(A, C, B, B, C, D); } });
  const n = nTop + skirt.size, pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), col = new Float32Array(n * 4), t = new Float32Array(12);
  const put = (k, v, drop) => {
    const i = v % M, j = (v / M) | 0, x = x0 + i * st, z = z0 + j * st, o = v * 3; pos[k * 3] = P[o]; pos[k * 3 + 1] = P[o + 1] - drop; pos[k * 3 + 2] = P[o + 2];
    surfacePoint(x - st, z, t, 0); surfacePoint(x + st, z, t, 3); surfacePoint(x, z - st, t, 6); surfacePoint(x, z + st, t, 9);
    const ax = t[3] - t[0], ay = t[4] - t[1], az = t[5] - t[2], bx = t[9] - t[6], by = t[10] - t[7], bz = t[11] - t[8]; let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax; const l = Math.hypot(nx, ny, nz) || 1;
    nrm[k * 3] = nx / l; nrm[k * 3 + 1] = ny / l; nrm[k * 3 + 2] = nz / l;
    const avg = (t[1] + t[4] + t[7] + t[10]) / 4, [ao, flow] = extra(x, z, P[o + 1]); col[k * 4] = ao; col[k * 4 + 1] = Math.min(1, Math.max(0, .5 + (P[o + 1] - avg) * 7)); col[k * 4 + 2] = flow; col[k * 4 + 3] = sandMask(x, z);
  };
  list.forEach((v, k) => put(k, v, 0)); for (const [v, k] of skirt) put(k, v, .45);
  return { pos, nrm, col, lods: lods.map(l => l.idx), n };
}
export function chunkList() { // corners of every chunk that holds something above the deep sea floor
  const out = [], h = SPAN / 2 + 7; for (let z = -72; z < h; z += SIZE) for (let x = -72; x < h; x += SIZE) { let m = -99; for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) m = Math.max(m, coast(x + i * 4, z + j * 4)); if (m > -13) out.push([x, z]); } return out;
}
export { fbm, bareAt };
