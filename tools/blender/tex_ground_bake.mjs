// Bakes the island: assets/models/ground.glb (chunks, three levels of detail each, with baked sky shade) and
// assets/tex/ground_splat.webp (R grass, G worn ground then shell path, B puddle depth). Run again after any change to js/world/ground.js:
//   node tools/blender/tex_ground_bake.mjs
import { createRequire } from 'module'; import path from 'path'; import fs from 'fs'; import { fileURLToPath } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), require = createRequire(path.join(ROOT, 'tools/package.json'));
const { Document, NodeIO, Accessor } = require('@gltf-transform/core'), { KHRMeshQuantization } = require('@gltf-transform/extensions'), sharp = require('sharp');
const G = await import('../../js/world/ground.js'), T = await import('../../js/world/terrain-mesh.js'), { PLACES } = await import('../../js/core/map.js');
const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, t0 = Date.now(), S = T.SPAN, W = 1024, px = S / W;
// ---- height grid, filled hollows (puddles), flow, sky shade
const H = new Float32Array(W * W); for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) H[j * W + i] = G.groundHeight((i + .5) * px - S / 2, (j + .5) * px - S / 2);
const fill = new Float32Array(H), done = new Uint8Array(W * W), order = []; { // priority flood from the edge of the map
  const heap = []; const push = (h, k) => { let i = heap.push([h, k]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break;[heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break;[heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return r; };
  for (let i = 0; i < W; i++) for (const k of [i, (W - 1) * W + i, i * W, i * W + W - 1]) if (!done[k]) { done[k] = 1; push(H[k], k); }
  while (heap.length) { const [h, k] = pop(); order.push(k); const x = k % W, y = (k / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= W || b >= W) continue; const q = b * W + a; if (done[q]) continue; done[q] = 1; fill[q] = Math.max(H[q], h); push(fill[q], q); } }
}
const flow = new Float32Array(W * W).fill(1); for (let n = order.length - 1; n >= 0; n--) { const k = order[n], x = k % W, y = (k / W) | 0; if (!x || !y || x === W - 1 || y === W - 1) continue; let b = -1, bh = 1e9; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { if (!dx && !dy) continue; const q = k + dy * W + dx, h = fill[q]; if (h < bh) { bh = h; b = q; } } if (bh <= fill[k]) flow[b] += Math.min(flow[k], 4000); }
const ao = new Float32Array(W * W), DIR = 12; for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const k = y * W + x, h = H[k] + .03; if (h < -9) { ao[k] = .5; continue; } let s = 0; for (let a = 0; a < DIR; a++) { const c = Math.cos(a / DIR * 6.2832), d = Math.sin(a / DIR * 6.2832); let t = 0; for (let r = 1.5; r < 46; r *= 1.5) { const u = Math.round(x + c * r), v = Math.round(y + d * r); if (u < 0 || v < 0 || u >= W || v >= W) break; const q = (H[v * W + u] - h) / (r * px); if (q > t) t = q; } s += 1 - t * t / (1 + t * t); } ao[k] = s / DIR; }
const at = (A, x, z) => { const u = Math.min(W - 1.001, Math.max(0, (x + S / 2) / px - .5)), v = Math.min(W - 1.001, Math.max(0, (z + S / 2) / px - .5)), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * W + i; return (A[k] * (1 - f) + A[k + 1] * f) * (1 - g) + (A[k + W] * (1 - f) + A[k + W + 1] * f) * g; };
// ---- splat map
const rgb = Buffer.alloc(W * W * 3); for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
  const x = (i + .5) * px - S / 2, z = (j + .5) * px - S / 2, k = j * W + i, d = G.coast(x, z), pd = G.pathDist(x, z) + (G.noise(x * 1.7, z * 1.7) - .5) * .35, slope = Math.hypot(H[k + 1] - H[k - 1] || 0, H[k + W] - H[k - W] || 0) / (2 * px);
  let pad = 0; for (const n of ['tower', 'door', 'dockHead', 'boathouse', 'shed', 'horn', 'mast', 'graves', 'cottage', 'derrick']) { const p = PLACES[n]; pad = Math.max(pad, 1 - sm(p[3] * .7, p[3] + (n === 'graves' ? .2 : 1.6), Math.hypot(x - p[0], z - p[1]))); } if (Math.hypot(x - PLACES.graves[0], z - PLACES.graves[1]) < 6) pad *= .3;
  const n = G.fbm(x * .9 + 4, z * .9), grass = (1 - G.bareAt(x, z, d)) * (1 - sm(.55, 1.1, slope)) * sm(.95, 1.9, pd + (n - .5) * .9) * (1 - pad * sm(.3, .5, n + pad * .2)), shell = 1 - sm(.95, 1.45, pd), worn = Math.max((1 - sm(1.2, 2.3, pd + (n - .5) * .8)), pad * sm(.25, .5, n + pad * .2)) * (1 - sm(.7, 1.2, slope)) * (d > 2 ? 1 : 0);
  let pud = d > 2.5 && G.beachAt(x, z) < .3 ? Math.min(1, (fill[k] - H[k]) / .10) : 0; if (slope < .12 && d > 5) pud = Math.max(pud, sm(.50, .68, G.fbm(x * .45 + 31, z * .45)) * .75 * (1 - slope / .12) * Math.max(shell, worn, .3));
  rgb[k * 3] = grass * 255; rgb[k * 3 + 1] = Math.max(worn * .5, shell * (.55 + .45 * shell)) * 255; rgb[k * 3 + 2] = pud * 255;
}
await sharp(rgb, { raw: { width: W, height: W, channels: 3 } }).webp({ quality: 90 }).toFile(path.join(ROOT, 'assets/tex/ground_splat.webp'));
// ---- mesh
const doc = new Document(), buf = doc.createBuffer(), q = doc.createExtension(KHRMeshQuantization).setRequired(true), scene = doc.createScene('ground'); void q; let tri = [0, 0, 0], verts = 0;
const extra = (x, z) => [Math.max(.06, at(ao, x, z)), Math.min(1, Math.log2(at(flow, x, z)) / 11)];
for (const [x0, z0] of T.chunkList()) {
  let edge = false; for (let j = 0; j <= 8 && !edge; j++) for (let i = 0; i <= 8; i++) { const d = G.coast(x0 + i * 2, z0 + j * 2); if (d > -1.5 && d < 4) edge = true; }
  const c = T.buildChunk(x0, z0, edge ? 256 : 128, [.072, .18, .42], extra), C = [x0 + 8, 0, z0 + 8]; let lo = 1e9, hi = -1e9; for (let i = 1; i < c.pos.length; i += 3) { lo = Math.min(lo, c.pos[i]); hi = Math.max(hi, c.pos[i]); } C[1] = (lo + hi) / 2; let s = 0; for (let i = 0; i < c.pos.length; i++) s = Math.max(s, Math.abs(c.pos[i] - C[i % 3])); s *= 1.0001;
  const p = new Int16Array(c.pos.length), n = new Int8Array(c.n * 3), col = new Uint8Array(c.n * 4); for (let i = 0; i < p.length; i++) { p[i] = Math.round((c.pos[i] - C[i % 3]) / s * 32767); n[i] = Math.round(c.nrm[i] * 127); } for (let i = 0; i < col.length; i++) col[i] = Math.round(c.col[i] * 255);
  const A = (t, a) => doc.createAccessor().setType(t).setArray(a).setNormalized(true).setBuffer(buf), pa = A(Accessor.Type.VEC3, p), na = A(Accessor.Type.VEC3, n), ca = A(Accessor.Type.VEC4, col); verts += c.n;
  c.lods.forEach((ix, l) => { tri[l] += ix.length / 3; const pr = doc.createPrimitive().setAttribute('POSITION', pa).setAttribute('NORMAL', na).setAttribute('COLOR_0', ca).setIndices(doc.createAccessor().setType(Accessor.Type.SCALAR).setArray(new Uint16Array(ix)).setBuffer(buf)); const name = `c_${x0}_${z0}_${l}`; scene.addChild(doc.createNode(name).setTranslation(C).setScale([s, s, s]).setMesh(doc.createMesh(name).addPrimitive(pr))); });
}
let sum = 0; for (let i = 0; i < 64; i++) sum += G.groundHeight((i * 37 % 97) - 48, (i * 53 % 89) - 44); scene.setExtras({ check: +sum.toFixed(3) });
const f = path.join(ROOT, 'assets/models/ground.glb'); await new NodeIO().registerExtensions([KHRMeshQuantization]).write(f, doc);
console.log('chunks', T.chunkList().length, 'vertices', verts, 'triangles per level', tri.join(' / '), 'glb KB', fs.statSync(f).size >> 10, 'splat KB', fs.statSync(path.join(ROOT, 'assets/tex/ground_splat.webp')).size >> 10, 'check', sum.toFixed(3), ((Date.now() - t0) / 1000).toFixed(1) + ' s');
