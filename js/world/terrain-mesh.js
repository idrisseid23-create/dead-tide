// Island mesh maths, no three.js: used by the baker (tools/blender/tex_ground_bake.mjs) and, when the baked
// file is missing, at start-up. A chunk is a right-angled triangle tree (RTIN): triangles split only where the
// surface is rough, so cliffs, ledges and path edges get many and flat ground gets few.
import { groundHeight, coast, beachAt, pathAt, noise, fbm, bareAt } from './ground.js';
import { PLACES } from '../core/map.js';
export const SIZE = 16, SPAN = 130;
const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const n3 = (x, y, z) => { const i = Math.floor(y), f = y - i, k = f * f * (3 - 2 * f); return noise(x + i * 17.3, z - i * 9.7) * (1 - k) + noise(x + (i + 1) * 17.3, z - (i + 1) * 9.7) * k; };
const h1 = (n) => { let h = Math.imul(n | 0, 374761393) ^ 0x5bd1e995; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
// How far a cliff wall stands out (+) or is cut back (-) at a point: tilted layers, each broken into blocks by upright joints.
function wall(x, y, z) {
  const s = Math.atan2(z, x) * 45, w1 = n3(x * .5, y * .7, z * .5) - .5, w2 = n3(x * 1.9 + 5, y * 2.3, z * 1.9) - .5, butt = (noise(s * .16 + 40, 3) - .5) * 1.5 + (noise(s * .45, 9) - .5) * .7;
  const q = (y + x * .13 - z * .09 + w1 * 1.1 + w2 * .22) / .62, L = Math.floor(q), f = q - L, step = h1(L) * (1 - sm(.80, 1, f)) + h1(L + 1) * sm(.80, 1, f);   // layers of hard and soft rock
  const jw = 1.1 + h1(L >> 1) * 1.6, u = (s + h1(L * 7 + 3) * 9 + w1 * 1.3 + w2 * .5) / jw, J = Math.floor(u), g = u - J, block = h1(J * 31 + L * 17) * (1 - sm(.86, 1, g)) + h1((J + 1) * 31 + L * 17) * sm(.86, 1, g), crack = Math.max(1 - Math.min(g, 1 - g) / .07, 0);
  const nick = h1(Math.floor(s * .37 + w1 * 2)) > .7 ? .35 * sm(.4, .1, Math.abs((s * .37 + w1 * 2) % 1 - .5)) : 0;      // a few deep gullies from top to bottom
  return butt + (step - .5) * .52 + (block - .5) * .46 - crack * crack * .16 + w2 * .22 + (n3(x * 5.1, y * 6.3, z * 5.1) - .5) * .11 - nick;
}
// Where the picture of the ground is: groundHeight on ground you can stand on; on walls, the plain slope pushed in and out.
export function surfacePoint(x, z, out, o = 0) {
  const e = .3, gs = groundHeight(x, z, true), gx = (groundHeight(x - e, z, true) - groundHeight(x + e, z, true)) / (2 * e), gz = (groundHeight(x, z - e, true) - groundHeight(x, z + e, true)) / (2 * e), l = Math.sqrt(gx * gx + gz * gz + 1), steep = sm(.24, .5, 1 - 1 / l);
  let px = x, py = steep >= 1 ? gs : groundHeight(x, z), pz = z;
  if (steep > .01) { py += (gs - py) * steep; const t = Math.hypot(x - PLACES.throat[0], z - PLACES.throat[1]), k = steep * (t < 7 ? .15 + .85 * sm(4, 7, t) : 1), d = wall(x, py, z) * .8 * k, lh = Math.hypot(gx, gz) || 1; px += gx / lh * d; pz += gz / lh * d; }
  out[o] = px; out[o + 1] = py; out[o + 2] = pz; return out;
}
export const sandMask = (x, z) => sm(.05, .6, beachAt(x, z));
// How much an error matters here (bigger = more triangles).
function weight(x, z) { const d = coast(x, z); if (d < -2.5) return .12 + .5 * sm(-6, -2.5, d); let w = 1 + .7 * sm(.05, .5, pathAt(x, z)) + .25 * (1 - sm(1, 3, Math.abs(d))); w *= 1 - .85 * sandMask(x, z); if (d < 4) w *= .8; return w; }

// eps: wanted error in metres per level of detail, finest first. extra(x,z,h) -> [ao, flow] for vertex colours.
export function buildChunk(x0, z0, N, eps, extra = () => [1, 0]) {
  const M = N + 1, st = SIZE / N, P = new Float32Array(M * M * 3), err = new Float32Array(M * M), E1 = N + 3, Q = new Float32Array(E1 * E1 * 3);   // Q has one extra row all round, for normals
  for (let j = 0; j < E1; j++) for (let i = 0; i < E1; i++) surfacePoint(x0 + (i - 1) * st, z0 + (j - 1) * st, Q, (j * E1 + i) * 3);
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) for (let c = 0; c < 3; c++) P[(j * M + i) * 3 + c] = Q[((j + 1) * E1 + i + 1) * 3 + c];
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
    const w = ((j + 1) * E1 + i + 1) * 3; for (let c = 0; c < 3; c++) { t[c] = Q[w - 3 + c]; t[3 + c] = Q[w + 3 + c]; t[6 + c] = Q[w - E1 * 3 + c]; t[9 + c] = Q[w + E1 * 3 + c]; }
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
