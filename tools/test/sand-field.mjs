// Numbers for the sand, no browser: node tools/test/sand-field.mjs
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ return n(s==='three' ? ${JSON.stringify(new URL('../../vendor/three.module.js', import.meta.url).href)} : s, c); }`)); // the browser's import map, for Node
const { SandField, CELL, NX, NZ, X0, Z0 } = await import('../../js/env/sand-field.js'), { sinkDepth, TAN34 } = await import('../../js/env/sand-shapes.js'), { makeRng } = await import('../../js/core/rng.js'), SW = await import('../../js/env/ocean-swash.js');
let bad = 0; const ok = (n, v, a, b, u = '') => { const g = v >= a && v <= b; if (!g) bad++; console.log((g ? 'PASS ' : 'FAIL ') + n + ': ' + (+v).toFixed(3) + u + '  (want ' + a + ' to ' + b + ')'); };
let t0 = performance.now(); const F = new SandField(); console.log('build', (performance.now() - t0).toFixed(0), 'ms');
t0 = performance.now(); F.reset(-.6, makeRng(5)); console.log('reset', (performance.now() - t0).toFixed(0), 'ms', 'soft patches', F.soft.map(s => `${s.x.toFixed(1)},${s.z.toFixed(1)} r${s.r.toFixed(2)}`).join(' | '));
const env = { t: 1000, rest: -.6, rain: 0, px: 36, pz: 8 }, run = (s) => { for (let i = 0; i < s * 30; i++) { env.t += 1 / 30; F.step(1 / 30, env); } };
// steepest slope in a square, degrees, measured over one cell in 8 directions
const steep = (x, z, r, base = true) => { let m = 0; for (let j = -r; j <= r; j += CELL) for (let i = -r; i <= r; i += CELL) { const a = Math.round((x + i - X0) / CELL), b = Math.round((z + j - Z0) / CELL), q = b * NX + a; for (const [dx, dz] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) { const p = (b + dz) * NX + a + dx, s = Math.abs(F.B[q] * base + F.data[q * 4] - F.B[p] * base - F.data[p * 4]) / (CELL * Math.hypot(dx, dz)); if (s > m) m = s; } } return Math.atan(m) * 180 / Math.PI; };
const vol = () => { let s = 0; for (let q = 0; q < NX * NZ; q++) s += F.data[q * 4]; return s * CELL * CELL * 1000; };
// 1. pile and pit in dry sand
const put = (x, z, h, r, wet) => { for (let j = -r; j <= r; j += CELL) for (let i = -r; i <= r; i += CELL) if (Math.hypot(i, j) < r) { const c = (Math.round((z + j - Z0) / CELL) * NX + Math.round((x + i - X0) / CELL)) * 4; F.data[c] = h; if (wet !== undefined) F.data[c + 1] = wet; } F.touch(Math.round((x - r - X0) / CELL) - 2, Math.round((x + r - X0) / CELL) + 2, Math.round((z - r - Z0) / CELL) - 2, Math.round((z + r - Z0) / CELL) + 2, 60); };
env.rest = -40; // ground water far below for the dry tests
put(33, 9, .35, .22, .1); put(33, 15, -.25, .22, .1); const v0 = vol(); console.log('dry pile starts at', steep(33, 9, .5).toFixed(0), 'deg'); run(20);
ok('dry pile comes to rest (deg)', steep(33, 9, .9), 28, 35.5); ok('dry pit comes to rest (deg)', steep(33, 15, .9), 28, 35.5); ok('sand lost (litres)', Math.abs(vol() - v0), 0, .05); ok('tiles still working', F.live.reduce((a, b) => a + (b > 0), 0), 0, 4);
put(33, 19, .12, .12, .6); run(5); ok('damp lump still stands steep (deg)', steep(33, 19, .4), 50, 85);
// 2. how deep a boot sinks
for (const [n, w, a, b] of [['dry', .15, .03, .05], ['damp', .6, .008, .012], ['soaked', 1, .06, .10]]) for (const v of [0, 1]) ok(`sink ${n}`, sinkDepth(w, v) * 100, a * 100 - .001, b * 100 + .001, ' cm');
for (const [n, w, z, a, b] of [['dry', .15, 4, 2.2, 5], ['damp', .6, 6, .6, 1.3]]) { const x = 34; for (let j = -.4; j <= .4; j += CELL) for (let i = -.4; i <= .4; i += CELL) F.data[(Math.round((z + j - Z0) / CELL) * NX + Math.round((x + i - X0) / CELL)) * 4 + 1] = w; F.press(x, z, 1, 'boot', sinkDepth(w, .5), 1, 1, w); let m = 0; const look = () => { m = 0; for (let j = -.2; j <= .2; j += .02) for (let i = -.2; i <= .2; i += .02) m = Math.min(m, F.cell(x + i, z + j, 0)); return -m * 100; }; const d0 = look(); run(3); console.log(`boot in ${n} sand: ${d0.toFixed(1)} cm at once, ${look().toFixed(1)} cm after it settles`); ok(`map depth ${n}`, look(), a, b, ' cm'); }
env.rest = -.6;
// 3. hole near the water fills from below
{ let x = 46; while (F.baseVal(x, 10, 1) < .6) x -= .02; F.press(x, 10, 0, 'boot', .08, 1, 1, 1); let w0 = F.waterDepth(x, 10); run(6); ok('water in a boot hole 1.2 m above the edge after 6 s (cm)', F.waterDepth(x, 10) * 100, 1, 8); console.log('at first', (w0 * 100).toFixed(2), 'cm'); }
// 4. waves rub prints out one wash at a time; prints above the line stay
F.reset(-.6, makeRng(5)); SW.SEA.hs = .3; F.swash = SW.swash; F.swashSpeed = SW.swashSpeed; env.t = 2000; SW.SEA.now = env.t; const xAt = (z, d) => { let x = 47; while (F.baseVal(x, z, 1) < d) x -= .02; return x; }, lowX = xAt(8, .3), highX = xAt(8, 5.5), rel = (x) => { let m = 0; for (let j = -.16; j <= .16; j += .02) for (let i = -.16; i <= .16; i += .02) m = Math.min(m, F.cell(x + i, 8 + j, 0)); return -m; };
F.press(lowX, 8, 0, 'boot', .012, 1, 1, .6); F.press(highX, 8, 0, 'boot', .04, 1, 1, .2); run(1); const lo0 = rel(lowX), hi0 = rel(highX); let cov = false, n = 0; const log = []; for (let i = 0; i < 30 * 120 && n < 4; i++) { env.t += 1 / 30; F.step(1 / 30, env); const c = SW.swash(8, env.t) > .3; if (cov && !c) { n++; log.push((rel(lowX) / lo0 * 100).toFixed(0) + '%'); } cov = c; } console.log('print left after wash 1,2,3,4:', log.join(' ')); ok('left after one wash (%)', parseFloat(log[0]), 25, 85); ok('left after three washes (%)', parseFloat(log[2]), 0, 25);
run(540); ok('print above the tide line after 9 more minutes (% left)', rel(highX) / hi0 * 100, 97, 101);
// 5. cost
F.groove(33, 2, 38, 14, .42, .07); for (let i = 0; i < 10; i++) F.press(35 + i * .6, 5 + i, 0, 'body', .09); t0 = performance.now(); const N = 600; let w = 0; for (let i = 0; i < N; i++) { env.t += 1 / 30; F.step(1 / 30, env); w = Math.max(w, F.worked); } console.log('step with ten bodies and a groove:', ((performance.now() - t0) / N).toFixed(3), 'ms mean, most tiles at once', w);
console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
