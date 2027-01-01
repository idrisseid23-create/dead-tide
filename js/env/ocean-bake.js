// Baked maps of the sea floor around the island, made once at start from ground.js.
// map A: ground height, coast distance, seconds a wave needs from here to the waterline, beach 0..1
// map B: gradient of that travel time (points out to sea), sand 0..1, spare
// JS reads the very same numbers as the shader, with the same bilinear blend.
import * as THREE from 'three';
import { groundHeight, coast, beachAt } from '../world/ground.js';
import { T0 } from './ocean-swash.js';
export const N = 256, SPAN = 230, HALF = SPAN / 2, CELL = SPAN / N, G = 9.81, W0 = 2 * Math.PI / T0;
export const FAR = { h: -60, d: -99, tc: 30, b: 0, gx: 0, gz: 0 };
// Real dispersion: w^2 = g k tanh(k h)
export function waveNumber(w, h) { const k0 = w * w / G; let k = Math.max(k0, w / Math.sqrt(G * h)); for (let i = 0; i < 12; i++) k = k0 / Math.tanh(Math.max(1e-4, k * h)) * .5 + k * .5; return k; }

const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// How much a stretch of coast is the sandy side, reaching out to sea as well (ground.js beachAt stops at the sand).
const beachWide = (x, z) => sm(24, 30, x) * sm(-4.5 - Math.max(0, x - 44) * .25, -.5, z) * (1 - sm(22, 26.5 + Math.max(0, x - 44) * .25, z));

export function bake() {
  const A = new Float32Array(N * N * 4), B = new Float32Array(N * N * 4), T = new Float32Array(N * N), C = new Float32Array(N * N);
  const at = (i) => (i + .5) * CELL - HALF;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = at(i), z = at(j), q = j * N + i, r = Math.hypot(x, z), d = coast(x, z); let h = groundHeight(x, z);
    const deep = sm(74, 112, r); h = h * (1 - deep) - 60 * deep;                 // past the shelf it falls away to deep water
    A[q * 4] = h; A[q * 4 + 1] = d; A[q * 4 + 3] = beachWide(x, z);
    const dep = Math.max(.3, -h), k = waveNumber(W0, dep); C[q] = k / W0; T[q] = h > -.02 || d > 0 ? 0 : 1e3;      // C = slowness 1/c
  }
  // Travel time to the shore: |grad T| = 1/c, solved by sweeping in four directions (fast sweeping).
  const sweep = (i0, i1, di, j0, j1, dj) => { for (let j = j0; j !== j1; j += dj) for (let i = i0; i !== i1; i += di) {
    const q = j * N + i; if (T[q] === 0) continue; const a = Math.min(i > 0 ? T[q - 1] : 1e3, i < N - 1 ? T[q + 1] : 1e3), b = Math.min(j > 0 ? T[q - N] : 1e3, j < N - 1 ? T[q + N] : 1e3), s = C[q] * CELL, m = Math.min(a, b), e = Math.abs(a - b);
    const t = e >= s ? m + s : (a + b + Math.sqrt(2 * s * s - e * e)) / 2; if (t < T[q]) T[q] = t; } };
  for (let r = 0; r < 3; r++) { sweep(0, N, 1, 0, N, 1); sweep(N - 1, -1, -1, 0, N, 1); sweep(N - 1, -1, -1, N - 1, -1, -1); sweep(0, N, 1, N - 1, -1, -1); }
  let S = T, U = new Float32Array(N * N);                                        // soften the creases where two fronts meet
  for (let r = 0; r < 3; r++) { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), c = Math.max(0, j - 1), e = Math.min(N - 1, j + 1); U[j * N + i] = (S[j * N + i] * 2 + S[j * N + a] + S[j * N + b] + S[c * N + i] + S[e * N + i]) / 6; } [S, U] = [U, S]; }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = j * N + i, a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), c = Math.max(0, j - 1), e = Math.min(N - 1, j + 1);
    A[q * 4 + 2] = S[q]; B[q * 4] = (S[j * N + b] - S[j * N + a]) / ((b - a) * CELL); B[q * 4 + 1] = (S[e * N + i] - S[c * N + i]) / ((e - c) * CELL); B[q * 4 + 2] = Math.hypot(at(i), at(j)) < 84 ? beachAt(at(i), at(j)) : 0; }
  return { A, B };
}
export function textures({ A, B }) {
  const mk = (src) => { const h = new Uint16Array(src.length); for (let i = 0; i < src.length; i++) { h[i] = THREE.DataUtils.toHalfFloat(src[i]); src[i] = THREE.DataUtils.fromHalfFloat(h[i]); } const t = new THREE.DataTexture(h, N, N, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  return [mk(A), mk(B)];
}
// Bilinear read, same as the graphics card does it.
export function sample(M, x, z, out) {
  const u = Math.min(N - 1.001, Math.max(0, (x + HALF) / CELL - .5)), v = Math.min(N - 1.001, Math.max(0, (z + HALF) / CELL - .5)), i = u | 0, j = v | 0, a = u - i, b = v - j, q = (j * N + i) * 4, r = q + N * 4, w0 = (1 - a) * (1 - b), w1 = a * (1 - b), w2 = (1 - a) * b, w3 = a * b, A = M.A, B = M.B;
  out.h = A[q] * w0 + A[q + 4] * w1 + A[r] * w2 + A[r + 4] * w3; out.d = A[q + 1] * w0 + A[q + 5] * w1 + A[r + 1] * w2 + A[r + 5] * w3;
  out.tc = A[q + 2] * w0 + A[q + 6] * w1 + A[r + 2] * w2 + A[r + 6] * w3; out.b = A[q + 3] * w0 + A[q + 7] * w1 + A[r + 3] * w2 + A[r + 7] * w3;
  out.gx = B[q] * w0 + B[q + 4] * w1 + B[r] * w2 + B[r + 4] * w3; out.gz = B[q + 1] * w0 + B[q + 5] * w1 + B[r + 1] * w2 + B[r + 5] * w3; return out;
}
