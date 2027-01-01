// Draws the island height map to out/ground.ppm and prints checks.
import fs from 'fs'; import * as G from '../js/world/ground.js'; import { PLACES, PATHS } from '../js/core/map.js';
const N = 520, S = 130, b = Buffer.alloc(N * N * 3);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const x = (i / N - .5) * S, z = (j / N - .5) * S, h = G.groundHeight(x, z), hx = G.groundHeight(x + .3, z + .3), sh = Math.max(.35, Math.min(1.3, .85 + (h - hx) * 1.5)), s = G.surfaceAt(x, z);
  let c = h < 0 ? [20, 50 + h * 2, 70 + h * 3] : s === 'sand' ? [190, 170, 130] : s === 'shell' ? [230, 230, 215] : s === 'grass' ? [90, 130, 70] : [110, 115, 115];
  for (let k = 0; k < 3; k++) b[(j * N + i) * 3 + k] = Math.max(0, Math.min(255, c[k] * sh));
}
for (const k in PLACES) { const [x, z] = PLACES[k], i = Math.round((x / S + .5) * N), j = Math.round((z / S + .5) * N); for (let a = -2; a < 3; a++) for (let c = -2; c < 3; c++) { const q = ((j + a) * N + i + c) * 3; if (q >= 0 && q < b.length) { b[q] = 255; b[q + 1] = 40; b[q + 2] = 40; } } }
fs.mkdirSync('out', { recursive: true }); fs.writeFileSync('out/ground.ppm', Buffer.concat([Buffer.from(`P6 ${N} ${N} 255\n`), b]));
for (const k in PLACES) { const p = PLACES[k]; console.log(k.padEnd(10), 'want', p[2], 'got', G.groundHeight(p[0], p[1]).toFixed(2), 'coast', G.coast(p[0], p[1]).toFixed(1), G.surfaceAt(p[0], p[1])); }
let worst = 0, at; for (const p of PATHS) for (let k = 0; k < p.length - 1; k++) for (let t = 0; t < 1; t += .02) { const x = p[k][0] + (p[k + 1][0] - p[k][0]) * t, z = p[k][1] + (p[k + 1][1] - p[k][1]) * t, e = .3, l = Math.hypot(p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1]), g = Math.abs(G.groundHeight(x + e * (p[k + 1][0] - p[k][0]) / l, z + e * (p[k + 1][1] - p[k][1]) / l) - G.groundHeight(x, z)) / e; if (g > worst) { worst = g; at = [x, z]; } }
console.log('steepest path grade', worst.toFixed(2), at);
console.log('beach line z=12:', [30, 32, 34, 36, 38, 40, 42, 44, 46, 50].map(x => x + ':' + G.groundHeight(x, 12).toFixed(2)).join(' '));
