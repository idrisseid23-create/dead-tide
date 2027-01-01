// Turns the raw parts written by human_person.py into one GLB with three detail levels. Usage: node human_pack.mjs name...
// Level 0 and 1 keep one mesh per material; level 2 is a single mesh with baked point colours.
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'); const require = createRequire(path.join(ROOT, 'tools/package.json')); const { MeshoptSimplifier: S } = await import(require.resolve('meshoptimizer')); await S.ready;
const TARGET = [25000, 6000, 1500];
const ids = process.argv.slice(2);
for (const name of ids) pack(name);
function pack(name) {
  const J = JSON.parse(fs.readFileSync(`${ROOT}/.cache/humans/${name}.json`)), B = fs.readFileSync(`${ROOT}/.cache/humans/${name}.bin`), f32 = (o, n) => new Float32Array(B.buffer, B.byteOffset + o, n);
  const parts = J.parts.map(p => ({ ...p, V: f32(p.v, p.nv * 3), N: f32(p.n, p.nv * 3), U: f32(p.uv, p.nv * 2), U1: p.uv1 !== undefined ? f32(p.uv1, p.nv * 2) : null, C: f32(p.col, p.nv * 4), F: p.far !== undefined ? f32(p.far, p.nv * 3) : null, Jn: new Uint8Array(B.buffer, B.byteOffset + p.j, p.nv * 4), Wt: new Uint8Array(B.buffer, B.byteOffset + p.w, p.nv * 4), T: new Uint32Array(B.buffer, B.byteOffset + p.tri, p.nt * 3), M: p.morph ? Object.fromEntries(Object.entries(p.morph).map(([k, o]) => [k, f32(o, p.nv * 3)])) : null }));
  const g = { asset: { version: '2.0', generator: 'dead tide human_pack' }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name: J.name, children: [], extras: J.meta }], meshes: [], materials: [], skins: [], accessors: [], bufferViews: [], buffers: [] }, chunks = []; let off = 0;
  const view = (a, target, stride) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - b.length % 4) % 4; chunks.push(b, Buffer.alloc(pad)); g.bufferViews.push({ buffer: 0, byteOffset: off, byteLength: b.length, ...(stride && { byteStride: stride }), ...(target && { target }) }); off += b.length + pad; return g.bufferViews.length - 1; };
  const acc = (a, type, comp, count, { norm, mm, target, stride } = {}) => { const o = { bufferView: view(a, target, stride), componentType: comp, count, type, ...(norm && { normalized: true }) }; if (mm) { o.min = [1e9, 1e9, 1e9]; o.max = [-1e9, -1e9, -1e9]; for (let i = 0; i < a.length; i++) { o.min[i % 3] = Math.min(o.min[i % 3], a[i]); o.max[i % 3] = Math.max(o.max[i % 3], a[i]); } } g.accessors.push(o); return g.accessors.length - 1; };
  const mats = {}, mat = (n) => mats[n] ??= g.materials.push({ name: n, pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: .6 } }) - 1;
  // bones
  const bi = {}; J.bones.forEach(b => { bi[b.name] = g.nodes.length; g.nodes.push({ name: b.name, translation: b.t.map(x => +x.toFixed(6)) }); }); J.bones.forEach(b => { const p = b.parent ? g.nodes[bi[b.parent]] : g.nodes[0]; (p.children ??= []).push(bi[b.name]); });
  g.skins.push({ joints: J.bones.map(b => bi[b.name]), skeleton: bi.hips, inverseBindMatrices: acc(new Float32Array(J.bones.flatMap(b => b.ibm)), 'MAT4', 5126, J.bones.length) });
  const counts = [0, 0, 0];
  for (let lod = 0; lod < 3; lod++) {
    const list = parts.filter(p => p.lods.includes(lod)), idx = new Map(); let fixed = 0, flex = 0; const full = (p) => p.nt, want = (p) => p.budget && lod === 0 ? Math.min(p.nt, p.budget) : p.nt;
    // budgets: level 0 uses each part's own; lower levels share the target by size, and by how much it matters
    const weightOf = (p) => want(p) ** .8 * (p.name === 'head' ? 1.5 : 1), tot = list.reduce((s, p) => s + weightOf(p), 0);
    // level 0 never passes 28500: whatever can be simplified gives way
    const sum0 = list.reduce((a, p) => a + want(p), 0), soft = list.reduce((a, p) => a + (p.budget ? want(p) : 0), 0), squeeze = lod === 0 && sum0 > 28500 ? Math.max(.55, (28500 - (sum0 - soft)) / soft) : 1;
    for (const p of list) {
      let t = lod === 0 ? want(p) * (p.budget ? squeeze : 1) : Math.min(p.nt, Math.max(40, TARGET[lod] * weightOf(p) / tot)); let I = p.T;
      if (t < p.nt * .97) I = simplify(p, Math.floor(t) * 3, lod); idx.set(p, I); counts[lod] += I.length / 3;
    }
    const groups = new Map(); for (const p of list) { const k = lod === 2 ? (p.group || '') + '|far' : (p.group || '') + '|' + p.mat + (p.U1 ? '_s' : ''); (groups.get(k) ?? groups.set(k, []).get(k)).push(p); }
    const byGroup = new Map();
    for (const [k, ps] of groups) { const [grp, m] = k.split('|'), prim = primitive(ps, idx, lod, m); (byGroup.get(grp || m) ?? byGroup.set(grp || m, { grp, prims: [] }).get(grp || m)).prims.push(prim); }
    for (const [k, { grp, prims }] of byGroup) { const morphs = prims.some(p => p.targets), names = morphs ? Object.keys(J.parts.find(p => p.morph).morph) : null; if (morphs) for (const p of prims) if (!p.targets) p.targets = names.map(() => ({ POSITION: zero(g.accessors[p.attributes.POSITION].count) }));
      const nm = grp ? grp + (lod || '') : `L${lod}_${k}`; g.meshes.push({ name: nm, primitives: prims, ...(names && { weights: names.map(() => 0), extras: { targetNames: names } }) }); g.nodes[0].children.push(g.nodes.length); g.nodes.push({ name: nm, mesh: g.meshes.length - 1, skin: 0, extras: { lod } }); }
  }
  function zero(n) { g.accessors.push({ componentType: 5126, count: n, type: 'VEC3', min: [0, 0, 0], max: [0, 0, 0] }); return g.accessors.length - 1; }
  function simplify(p, t, lod) {
    const I = new Uint32Array(p.T), A = new Float32Array(p.nv * 7), w = lod === 2 ? [.05, .05, .05, .1, .1, .1, .02] : [.25, .25, .25, .5, .5, .5, .15]; for (let i = 0; i < p.nv; i++) { A.set([p.N[i * 3], p.N[i * 3 + 1], p.N[i * 3 + 2], p.C[i * 4], p.C[i * 4 + 1], p.C[i * 4 + 2], p.C[i * 4 + 3]], i * 7); }
    let [r] = S.simplifyWithAttributes(I, p.V, 3, A, 7, w, null, t, 1, lod ? ['Permissive'] : []); if (r.length > t * 1.35 && lod) [r] = S.simplifySloppy(I, p.V, 3, null, t, 1); return r;
  }
  function primitive(ps, idx, lod, m) {
    let nv = 0, ni = 0; const remap = new Map(); for (const p of ps) { const I = idx.get(p), mp = new Int32Array(p.nv).fill(-1); for (const i of I) if (mp[i] < 0) mp[i] = nv++; ni += I.length; remap.set(p, mp); }
    const V = new Float32Array(nv * 3), N = new Int8Array(nv * 4), U = new Float32Array(nv * 2), C = new Uint8Array(nv * 4), Jn = new Uint8Array(nv * 4), Wt = new Uint8Array(nv * 4), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), U1 = ps.some(p => p.U1) ? new Float32Array(nv * 2) : null, MM = lod === 0 && ps.some(p => p.M) ? Object.fromEntries(Object.keys(ps.find(p => p.M).M).map(k => [k, new Float32Array(nv * 3)])) : null; let o = 0;
    for (const p of ps) { const mp = remap.get(p); for (let i = 0; i < p.nv; i++) { const k = mp[i]; if (k < 0) continue; for (let a = 0; a < 3; a++) { V[k * 3 + a] = p.V[i * 3 + a]; N[k * 4 + a] = Math.round(p.N[i * 3 + a] * 127); C[k * 4 + a] = Math.round(Math.min(1, lod === 2 ? (p.F ? p.F[i * 3 + a] : p.C[i * 4 + a] * .3) : p.C[i * 4 + a]) * 255); } C[k * 4 + 3] = Math.round(p.C[i * 4 + 3] * 255); U[k * 2] = p.U[i * 2]; U[k * 2 + 1] = p.U[i * 2 + 1]; if (U1 && p.U1) { U1[k * 2] = p.U1[i * 2]; U1[k * 2 + 1] = p.U1[i * 2 + 1]; } for (let a = 0; a < 4; a++) { Jn[k * 4 + a] = p.Jn[i * 4 + a]; Wt[k * 4 + a] = p.Wt[i * 4 + a]; } if (MM && p.M) for (const t in MM) for (let a = 0; a < 3; a++) MM[t][k * 3 + a] = p.M[t][i * 3 + a]; } for (const i of idx.get(p)) I[o++] = mp[i]; }
    const at = { POSITION: acc(V, 'VEC3', 5126, nv, { mm: true, target: 34962 }), NORMAL: acc(N, 'VEC3', 5120, nv, { norm: true, target: 34962, stride: 4 }), COLOR_0: acc(C, 'VEC4', 5121, nv, { norm: true, target: 34962 }), JOINTS_0: acc(Jn, 'VEC4', 5121, nv, { target: 34962 }), WEIGHTS_0: acc(Wt, 'VEC4', 5121, nv, { norm: true, target: 34962 }) };
    if (lod < 2) at.TEXCOORD_0 = acc(U, 'VEC2', 5126, nv, { target: 34962 }); if (U1) at.TEXCOORD_1 = acc(U1, 'VEC2', 5126, nv, { target: 34962 });
    const prim = { attributes: at, indices: acc(I, 'SCALAR', I instanceof Uint32Array ? 5125 : 5123, ni, { target: 34963 }), material: mat(lod === 2 ? 'far' : m) }; if (MM) prim.targets = Object.values(MM).map(sparse); return prim;
  }
  function sparse(a) { const ix = []; for (let i = 0; i < a.length / 3; i++) if (Math.abs(a[i * 3]) + Math.abs(a[i * 3 + 1]) + Math.abs(a[i * 3 + 2]) > 2e-5) ix.push(i); if (!ix.length) return { POSITION: zero(a.length / 3) }; const v = new Float32Array(ix.length * 3), mn = [0, 0, 0], mx = [0, 0, 0]; ix.forEach((i, k) => { for (let c = 0; c < 3; c++) { const x = v[k * 3 + c] = a[i * 3 + c]; mn[c] = Math.min(mn[c], x); mx[c] = Math.max(mx[c], x); } }); const I = a.length / 3 > 65535 ? new Uint32Array(ix) : new Uint16Array(ix); g.accessors.push({ componentType: 5126, count: a.length / 3, type: 'VEC3', min: mn, max: mx, sparse: { count: ix.length, indices: { bufferView: view(I), componentType: I instanceof Uint32Array ? 5125 : 5123 }, values: { bufferView: view(v) } } }); return { POSITION: g.accessors.length - 1 }; }
  g.buffers.push({ byteLength: off }); let js = Buffer.from(JSON.stringify(g)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]); const bin = Buffer.concat(chunks), h = Buffer.alloc(12), c1 = Buffer.alloc(8), c2 = Buffer.alloc(8); h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + bin.length, 8); c1.writeUInt32LE(js.length, 0); c1.write('JSON', 4); c2.writeUInt32LE(bin.length, 0); c2.write('BIN\0', 4, 'latin1');
  fs.mkdirSync(`${ROOT}/assets/models`, { recursive: true }); fs.writeFileSync(`${ROOT}/assets/models/${name}.glb`, Buffer.concat([h, c1, js, c2, bin])); console.log(`${name}.glb ${(28 + js.length + bin.length) / 1024 | 0} KB, triangles ${counts.map(Math.round).join(' / ')}, meshes ${g.meshes.length}`);
}
