// The unmoving world as triangle trees and boxes, plus the terrain. Used for the player, other walkers and all rays.
// Trees are built by three-mesh-bvh. The walking of the trees is done here on its raw node buffers, because the
// library's own queries make garbage on every call and this runs many times per step. (Node layout: version 0.10.1.)
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { groundHeight, surfaceAt } from '../world/ground.js';

export const STEP_UP = 0.35, MAX_SLOPE = 46 * Math.PI / 180, MIN_UP = Math.cos(MAX_SLOPE);
const BIG = 1e9, LEAF = 0xFFFF;
const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _im = new THREE.Matrix4();

// ---- small maths on module numbers, so nothing is allocated ----------------------------------------------------
let cpx = 0, cpy = 0, cpz = 0;            // closest point on the thing
let csx = 0, csy = 0, csz = 0;            // closest point on the upright segment
function closestOnTri(px, py, pz, P, a, b, c) { // closest point of triangle to a point (Ericson)
  const ax = P[a], ay = P[a + 1], az = P[a + 2], abx = P[b] - ax, aby = P[b + 1] - ay, abz = P[b + 2] - az, acx = P[c] - ax, acy = P[c + 1] - ay, acz = P[c + 2] - az;
  const apx = px - ax, apy = py - ay, apz = pz - az, d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) { cpx = ax; cpy = ay; cpz = az; return; }
  const bpx = px - P[b], bpy = py - P[b + 1], bpz = pz - P[b + 2], d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) { cpx = P[b]; cpy = P[b + 1]; cpz = P[b + 2]; return; }
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); cpx = ax + abx * v; cpy = ay + aby * v; cpz = az + abz * v; return; }
  const qx = px - P[c], qy = py - P[c + 1], qz = pz - P[c + 2], d5 = abx * qx + aby * qy + abz * qz, d6 = acx * qx + acy * qy + acz * qz;
  if (d6 >= 0 && d5 <= d6) { cpx = P[c]; cpy = P[c + 1]; cpz = P[c + 2]; return; }
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); cpx = ax + acx * w; cpy = ay + acy * w; cpz = az + acz * w; return; }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); cpx = P[b] + (P[c] - P[b]) * w; cpy = P[b + 1] + (P[c + 1] - P[b + 1]) * w; cpz = P[b + 2] + (P[c + 2] - P[b + 2]) * w; return; }
  const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; cpx = ax + abx * v + acx * w; cpy = ay + aby * v + acy * w; cpz = az + abz * v + acz * w;
}
let ePx = 0, ePy = 0, ePz = 0, eSy = 0;
function upSegToEdge(x, y0, y1, z, P, a, b) { // closest points between the upright segment (x, y0..y1, z) and edge ab; returns squared distance
  const ax = P[a], ay = P[a + 1], az = P[a + 2], dx = P[b] - ax, dy = P[b + 1] - ay, dz = P[b + 2] - az, L = y1 - y0, rx = x - ax, ry = y0 - ay, rz = z - az;
  const e = dx * dx + dy * dy + dz * dz, f = dx * rx + dy * ry + dz * rz; let s, t;
  if (e < 1e-12) { t = 0; s = Math.min(1, Math.max(0, -ry / (L || 1e-9))); } else {
    const b2 = L * dy, c = L * ry, A = L * L, den = A * e - b2 * b2;
    s = den > 1e-12 ? Math.min(1, Math.max(0, (b2 * f - c * e) / den)) : 0; t = (b2 * s + f) / e;
    if (t < 0) { t = 0; s = A > 1e-12 ? Math.min(1, Math.max(0, -c / A)) : 0; } else if (t > 1) { t = 1; s = A > 1e-12 ? Math.min(1, Math.max(0, (b2 - c) / A)) : 0; }
  }
  ePx = ax + dx * t; ePy = ay + dy * t; ePz = az + dz * t; eSy = y0 + L * s; const ux = x - ePx, uy = eSy - ePy, uz = z - ePz; return ux * ux + uy * uy + uz * uz;
}
function upSegToTri(x, y0, y1, z, P, a, b, c) { // squared distance; sets cp* (on triangle) and cs* (on segment)
  // through the face?
  const ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, vx = P[c] - ax, vy = P[c + 1] - ay, vz = P[c + 2] - az;
  const det = ux * vz - uz * vx; // upright line against the triangle seen from above
  if (Math.abs(det) > 1e-9) { const wx = x - ax, wz = z - az, s = (wx * vz - wz * vx) / det, t = (ux * wz - uz * wx) / det; if (s >= 0 && t >= 0 && s + t <= 1) { const y = ay + uy * s + vy * t; if (y >= y0 && y <= y1) { cpx = csx = x; cpy = csy = y; cpz = csz = z; return 0; } } }
  closestOnTri(x, y0, z, P, a, b, c); let bx = cpx, by = cpy, bz = cpz, sy = y0, best = (x - bx) ** 2 + (y0 - by) ** 2 + (z - bz) ** 2;
  closestOnTri(x, y1, z, P, a, b, c); let d = (x - cpx) ** 2 + (y1 - cpy) ** 2 + (z - cpz) ** 2; if (d < best) { best = d; bx = cpx; by = cpy; bz = cpz; sy = y1; }
  for (let i = 0; i < 3; i++) { d = upSegToEdge(x, y0, y1, z, P, i === 0 ? a : i === 1 ? b : c, i === 0 ? b : i === 1 ? c : a); if (d < best) { best = d; bx = ePx; by = ePy; bz = ePz; sy = eSy; } }
  cpx = bx; cpy = by; cpz = bz; csx = x; csy = sy; csz = z; return best;
}
const rayHit = { t: 0, nx: 0, ny: 1, nz: 0 };
function rayTri(ox, oy, oz, dx, dy, dz, max, P, a, b, c) { // both sides count; returns distance or -1
  const ax = P[a], ay = P[a + 1], az = P[a + 2], e1x = P[b] - ax, e1y = P[b + 1] - ay, e1z = P[b + 2] - az, e2x = P[c] - ax, e2y = P[c + 1] - ay, e2z = P[c + 2] - az;
  const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) return -1;
  const inv = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) * inv; if (u < -1e-6 || u > 1.000001) return -1;
  const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < -1e-6 || u + v > 1.000001) return -1;
  const t = (e2x * qx + e2y * qy + e2z * qz) * inv; if (t < 0 || t > max) return -1;
  let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x; const l = Math.hypot(nx, ny, nz) || 1, s = (nx * dx + ny * dy + nz * dz) > 0 ? -1 / l : 1 / l;
  rayHit.nx = nx * s; rayHit.ny = ny * s; rayHit.nz = nz * s; return t;
}
function raySlab(ox, oy, oz, ix, iy, iz, max, B, i) { // ray against a tree node's box
  let a = (B[i] - ox) * ix, b = (B[i + 3] - ox) * ix, t0 = a < b ? a : b, t1 = a < b ? b : a;
  a = (B[i + 1] - oy) * iy; b = (B[i + 4] - oy) * iy; t0 = Math.max(t0, a < b ? a : b); t1 = Math.min(t1, a < b ? b : a);
  a = (B[i + 2] - oz) * iz; b = (B[i + 5] - oz) * iz; t0 = Math.max(t0, a < b ? a : b); t1 = Math.min(t1, a < b ? b : a);
  return t1 >= Math.max(0, t0) && t0 <= max;
}
const stack = new Int32Array(256);

// ---- geometry in, world-space triangle soup out -----------------------------------------------------------------
function bake(src) { // mesh, group, instanced mesh or {geometry, matrixWorld}
  const pos = [], idx = []; let n = 0;
  const add = (g, mat) => {
    const p = g.attributes.position; if (!p) return; const flip = mat.determinant() < 0;
    for (let i = 0; i < p.count; i++) { _v.fromBufferAttribute(p, i).applyMatrix4(mat); pos.push(_v.x, _v.y, _v.z); }
    const ix = g.index, c = ix ? ix.count : p.count;
    for (let i = 0; i + 2 < c; i += 3) { const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, d = ix ? ix.getX(i + 2) : i + 2; idx.push(n + a, n + (flip ? d : b), n + (flip ? b : d)); }
    n += p.count;
  };
  if (src.isObject3D) {
    src.updateWorldMatrix(true, true);
    src.traverse(o => { if (!o.isMesh || !o.geometry) return; if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, _im); add(o.geometry, _m.multiplyMatrices(o.matrixWorld, _im)); } } else add(o.geometry, o.matrixWorld); });
  } else add(src.geometry, src.matrixWorld || _m.identity());
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}

export function createStaticWorld(ctx) {
  const items = [], holes = []; let nextId = 1, lastSteep = false;
  const hit = { t: BIG, nx: 0, ny: 1, nz: 0, surface: 'rock', item: null };

  // ---- terrain ---------------------------------------------------------------------------------------------------
  const G = { n: 281, cell: .5, x0: -70, z0: -70, h: null, max: -BIG }; // 0.5 m grid: quick first look for long rays, and the terrain for props
  function grid() {
    if (G.h) return G; const h = new Float32Array(G.n * G.n);
    for (let j = 0; j < G.n; j++) for (let i = 0; i < G.n; i++) { const y = groundHeight(G.x0 + i * G.cell, G.z0 + j * G.cell); h[j * G.n + i] = y; if (y > G.max) G.max = y; }
    G.h = h; return G;
  }
  function gridAt(x, z) { const u = (x - G.x0) / G.cell, v = (z - G.z0) / G.cell, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= G.n - 1 || j >= G.n - 1) return -20; const a = u - i, b = v - j, k = j * G.n + i, h = G.h; return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + G.n] * (1 - a) + h[k + G.n + 1] * a) * b; }
  function gridTop(x, z) { const i = Math.floor((x - G.x0) / G.cell), j = Math.floor((z - G.z0) / G.cell); if (i < 0 || j < 0 || i >= G.n - 1 || j >= G.n - 1) return -20; const k = j * G.n + i, h = G.h; return Math.max(h[k], h[k + 1], h[k + G.n], h[k + G.n + 1]); }
  function terrain(x, z) { // the rock, or the moving sand when that system is there
    const g = groundHeight(x, z), s = ctx.sys.sand; if (s?.height && (!s.inSand || s.inSand(x, z))) { const h = s.height(x, z); if (h > g - 1 && h < g + 1) return h; } return g;
  }
  function inHole(x, y, z) { // places where built things go below the terrain: cellar, sea cave, wells
    for (let i = 0; i < holes.length; i++) { const o = holes[i]; if (y > o.top) continue; const dx = o.x1 - o.x0, dz = o.z1 - o.z0, l = dx * dx + dz * dz, t = l ? Math.min(1, Math.max(0, ((x - o.x0) * dx + (z - o.z0) * dz) / l)) : 0; if (Math.hypot(x - o.x0 - dx * t, z - o.z0 - dz * t) < o.r) return true; } return false;
  }
  const tn = { x: 0, y: 1, z: 0 };
  function terrainNormal(x, z, e = .2) { const a = terrain(x - e, z) - terrain(x + e, z), c = terrain(x, z - e) - terrain(x, z + e), l = Math.hypot(a, 2 * e, c); tn.x = a / l; tn.y = 2 * e / l; tn.z = c / l; return tn; }

  // ---- adding and removing ----------------------------------------------------------------------------------------
  function push(it, o) { it.id = nextId++; it.surface = o?.surface || 'stone'; it.room = o?.room || null; it.on = true; it.walk = o?.walk !== false; it.sight = o?.sight !== false; items.push(it); W.version++; return it; }
  function addMesh(src, o) {
    const b = bake(src); if (!b.idx.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b.pos, 3)); g.setIndex(new THREE.BufferAttribute(b.idx, 1));
    const bvh = new MeshBVH(g, { targetLeafSize: 6 }), roots = bvh._roots.map(r => ({ f: new Float32Array(r), u: new Uint32Array(r), s: new Uint16Array(r) })); g.computeBoundingBox();
    const bb = g.boundingBox; return push({ kind: 'mesh', pos: b.pos, idx: g.index.array, roots, bvh, box: new Float32Array([bb.min.x, bb.min.y, bb.min.z, bb.max.x, bb.max.y, bb.max.z]), tris: b.idx.length / 3 }, o);
  }
  function addBox(cx, cy, cz, hx, hy, hz, yaw = 0, o) { const it = push({ kind: 'box', h: [hx, hy, hz], p: [cx, cy, cz], m: new Float32Array(9), box: new Float32Array(6) }, o); const q = Math.cos(-yaw), s = Math.sin(-yaw); it.m.set([q, 0, s, 0, 1, 0, -s, 0, q]); it.yaw = yaw; fit(it); return it; }
  function addMoving(hx, hy, hz, o) { const it = push({ kind: 'box', moving: true, h: [hx, hy, hz], p: [0, -999, 0], m: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), box: new Float32Array(6) }, o); fit(it); return it; } // a door or big prop: moved by setBox
  function fit(it) { const m = it.m, h = it.h, p = it.p; for (let i = 0; i < 3; i++) { const e = Math.abs(m[i * 3]) * h[0] + Math.abs(m[i * 3 + 1]) * h[1] + Math.abs(m[i * 3 + 2]) * h[2]; it.box[i] = p[i] - e; it.box[i + 3] = p[i] + e; } }
  function setBox(it, x, y, z, qx, qy, qz, qw) { // rows of m turn local into world
    const m = it.m; it.p[0] = x; it.p[1] = y; it.p[2] = z;
    m[0] = 1 - 2 * (qy * qy + qz * qz); m[1] = 2 * (qx * qy - qz * qw); m[2] = 2 * (qx * qz + qy * qw); m[3] = 2 * (qx * qy + qz * qw); m[4] = 1 - 2 * (qx * qx + qz * qz); m[5] = 2 * (qy * qz - qx * qw); m[6] = 2 * (qx * qz - qy * qw); m[7] = 2 * (qy * qz + qx * qw); m[8] = 1 - 2 * (qx * qx + qy * qy); fit(it);
  }
  function remove(h) { const i = items.indexOf(h); if (i >= 0) { items.splice(i, 1); h.on = false; W.version++; return true; } return false; }

  // ---- rays -------------------------------------------------------------------------------------------------------
  function rayItem(it, ox, oy, oz, dx, dy, dz, ix, iy, iz) { // shortens hit.t
    if (!raySlab(ox, oy, oz, ix, iy, iz, hit.t, it.box, 0)) return;
    if (it.kind === 'box') {
      const m = it.m, p = it.p, h = it.h, rx = ox - p[0], ry = oy - p[1], rz = oz - p[2]; let t0 = -BIG, t1 = BIG, ax = -1, sg = 1;
      for (let i = 0; i < 3; i++) { const o = m[i] * rx + m[i + 3] * ry + m[i + 6] * rz, d = m[i] * dx + m[i + 3] * dy + m[i + 6] * dz; if (Math.abs(d) < 1e-9) { if (Math.abs(o) > h[i]) return; continue; } const s = d > 0 ? -1 : 1, a = (s * h[i] - o) / d, b = (-s * h[i] - o) / d; if (a > t0) { t0 = a; ax = i; sg = s; } if (b < t1) t1 = b; }
      if (t0 > t1 || t0 < 0 || t0 > hit.t || ax < 0) return; // a ray that starts inside sees out
      hit.t = t0; hit.nx = m[ax] * sg; hit.ny = m[ax + 3] * sg; hit.nz = m[ax + 6] * sg; hit.surface = it.surface; hit.item = it; return;
    }
    for (let r = 0; r < it.roots.length; r++) {
      const R = it.roots[r], F = R.f, U = R.u, S = R.s, P = it.pos, I = it.idx; let sp = 0; stack[sp++] = 0;
      while (sp) {
        const n = stack[--sp]; if (!raySlab(ox, oy, oz, ix, iy, iz, hit.t, F, n)) continue;
        if (S[n * 2 + 15] === LEAF) { const o = U[n + 6], c = S[n * 2 + 14]; for (let k = o; k < o + c; k++) { const t = rayTri(ox, oy, oz, dx, dy, dz, hit.t, P, I[k * 3] * 3, I[k * 3 + 1] * 3, I[k * 3 + 2] * 3); if (t >= 0 && t < hit.t) { hit.t = t; hit.nx = rayHit.nx; hit.ny = rayHit.ny; hit.nz = rayHit.nz; hit.surface = it.surface; hit.item = it; } } }
        else { const a = n + 8, b = n + U[n + 6] * 8; if (F[a + 0] + F[a + 3] > F[b + 0] + F[b + 3] === dx > 0) { stack[sp++] = a; stack[sp++] = b; } else { stack[sp++] = b; stack[sp++] = a; } }
      }
    }
  }
  function rayTerrain(ox, oy, oz, dx, dy, dz) { // step over the grid, then close in on the exact height
    grid(); let t = 0; const top = G.max + .5; if (oy > top) { if (dy >= -1e-6) return; t = (top - oy) / dy; }
    const h0 = oy + dy * t - gridAt(ox + dx * t, oz + dz * t); if (t === 0 && h0 < -.3) return; // started below ground: look from inside
    const max = hit.t; let prev = t, n = 0;
    while (n++ < 900) {
      const last = t >= max; if (last) t = max;
      const x = ox + dx * t, z = oz + dz * t, y = oy + dy * t; if (y > top && dy >= 0) return; if (Math.abs(x) > 69 && x * dx > 0 || Math.abs(z) > 69 && z * dz > 0) return;
      let d = y - gridTop(x, z);
      if (d < .8) { // near: exact
        d = y - terrain(x, z);
        if (d < 0) {
          let a = prev, b = t; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (oy + dy * m < terrain(ox + dx * m, oz + dz * m)) b = m; else a = m; }
          const X = ox + dx * b, Z = oz + dz * b; if (inHole(X, oy + dy * b - .05, Z)) { if (last) return; prev = t; t += .3; continue; }
          terrainNormal(X, Z); hit.t = Math.min(b, max - 1e-6); hit.nx = tn.x; hit.ny = tn.y; hit.nz = tn.z; hit.surface = surfaceAt(X, Z); hit.item = null; return;
        }
      }
      if (last) return; prev = t; t += Math.min(1, Math.max(.05, d * .4));
    }
  }
  function cast(ox, oy, oz, dx, dy, dz, max, land = true, skip = null, sight = false) {
    hit.t = max; hit.item = null; hit.surface = 'rock'; const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let found = false;
    for (let i = 0; i < items.length; i++) { const it = items[i]; if (it === skip || sight && !it.sight) continue; const t = hit.t; rayItem(it, ox, oy, oz, dx, dy, dz, ix, iy, iz); if (hit.t < t) found = true; }
    if (land) { const t = hit.t; rayTerrain(ox, oy, oz, dx, dy, dz); if (hit.t < t) found = true; }
    return found;
  }
  function ray(o, d, max, out, skip) {
    const l = Math.hypot(d.x, d.y, d.z) || 1, found = cast(o.x, o.y, o.z, d.x / l, d.y / l, d.z / l, max, true, skip, true);
    out.hit = found; out.dist = found ? hit.t : max; if (found) { const k = hit.t / l; out.point?.set(o.x + d.x * k, o.y + d.y * k, o.z + d.z * k); out.normal?.set(hit.nx, hit.ny, hit.nz); } out.surface = found ? hit.surface : null; out.item = found ? hit.item : null; return found;
  }

  // ---- the walking capsule -----------------------------------------------------------------------------------------
  // The solid part starts one step height above the feet and hangs over the ground found by rays below it. So stairs, kerbs and
  // stones up to 0.35 m never catch, and walls always do.
  let qx = 0, qy = 0, qz = 0, lo = 0, hi = 0, rad = .28, deepest = 0, ceiling = false, bx0 = 0, by0 = 0, bz0 = 0, bx1 = 0, by1 = 0, bz1 = 0, pusher = null, pdx = 0, pdz = 0;
  function pushOut(d2, it) { // uses cp* and cs*
    if (d2 >= rad * rad) return; let nx = csx - cpx, ny = csy - cpy, nz = csz - cpz, d = Math.sqrt(d2);
    if (d > 1e-6) { nx /= d; ny /= d; nz /= d; } else return pushFlat(it);
    const depth = rad - d, h = Math.hypot(nx, nz);
    if (ny < -.72) { ceiling = true; if (h < .05) return; } else if (ny > .72 && h < .2) return; // the rays below deal with floors
    if (h < 1e-3) return; const k = Math.min(depth / h, rad * .9); qx += nx / h * k; qz += nz / h * k; if (depth > deepest) deepest = depth; if (it.moving) { pusher = it; pdx = -nx / h; pdz = -nz / h; }
  }
  let triA = 0, triB = 0, triC = 0;
  function pushFlat(it) { // the axis went through a face: leave by the face's own side, the way we came from
    if (it.kind === 'box') return; const P = it.pos, a = triA, b = triB, c = triC, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; let nx = uy * vz - uz * vy, nz = ux * vy - uy * vx; const h = Math.hypot(nx, nz); if (h < 1e-9) return; nx /= h; nz /= h;
    if ((startX - P[a]) * nx + (startZ - P[a + 2]) * nz < 0) { nx = -nx; nz = -nz; } qx += nx * rad * .8; qz += nz * rad * .8; deepest = rad;
  }
  let startX = 0, startZ = 0;
  function collideItem(it) {
    const B = it.box; if (B[0] > bx1 || B[3] < bx0 || B[1] > by1 || B[4] < by0 || B[2] > bz1 || B[5] < bz0) return;
    if (it.kind === 'box') { // closest points between an upright segment and a turned box: slide back and forth, it settles fast
      const m = it.m, p = it.p, h = it.h; let y = (lo + hi) / 2, d2 = 0, inside = false, lx = 0, ly = 0, lz = 0;
      for (let k = 0; k < 7; k++) { const rx = qx - p[0], ry = y - p[1], rz = qz - p[2]; lx = m[0] * rx + m[3] * ry + m[6] * rz; ly = m[1] * rx + m[4] * ry + m[7] * rz; lz = m[2] * rx + m[5] * ry + m[8] * rz; const ex = Math.min(h[0], Math.max(-h[0], lx)), ey = Math.min(h[1], Math.max(-h[1], ly)), ez = Math.min(h[2], Math.max(-h[2], lz)); inside = ex === lx && ey === ly && ez === lz; cpx = p[0] + m[0] * ex + m[1] * ey + m[2] * ez; cpy = p[1] + m[3] * ex + m[4] * ey + m[5] * ez; cpz = p[2] + m[6] * ex + m[7] * ey + m[8] * ez; if (inside) break; const ny = Math.min(hi, Math.max(lo, cpy)); if (Math.abs(ny - y) < 1e-4) break; y = ny; }
      csx = qx; csy = y; csz = qz;
      if (inside) { // out through the nearest upright side
        let best = BIG, bx = 0, bz = 0; for (let i = 0; i < 3; i++) { const wx = m[i], wz = m[i + 6], l = Math.hypot(wx, wz); if (l < .5) continue; const o = i === 0 ? lx : i === 1 ? ly : lz, s = o >= 0 ? 1 : -1, e = h[i] - s * o; if (e < best) { best = e; bx = wx * s / l; bz = wz * s / l; } }
        if (best < BIG) { const k = Math.min(best + rad, .5); qx += bx * k; qz += bz * k; deepest = Math.max(deepest, k); if (it.moving) { pusher = it; pdx = -bx; pdz = -bz; } } return;
      }
      pushOut((csx - cpx) ** 2 + (csy - cpy) ** 2 + (csz - cpz) ** 2, it); return;
    }
    const P = it.pos, I = it.idx;
    for (let r = 0; r < it.roots.length; r++) {
      const R = it.roots[r], F = R.f, U = R.u, S = R.s; let sp = 0; stack[sp++] = 0;
      while (sp) {
        const n = stack[--sp]; if (F[n] > bx1 || F[n + 3] < bx0 || F[n + 1] > by1 || F[n + 4] < by0 || F[n + 2] > bz1 || F[n + 5] < bz0) continue;
        if (S[n * 2 + 15] === LEAF) { const o = U[n + 6], c = S[n * 2 + 14]; for (let k = o; k < o + c; k++) { triA = I[k * 3] * 3; triB = I[k * 3 + 1] * 3; triC = I[k * 3 + 2] * 3; pushOut(upSegToTri(qx, lo, hi, qz, P, triA, triB, triC), it); } }
        else { stack[sp++] = n + 8; stack[sp++] = n + U[n + 6] * 8; }
      }
    }
  }
  function collide(rounds) { // returns what is still left inside something
    ceiling = false; for (let r = 0; r < rounds; r++) { deepest = 0; bx0 = qx - rad - .1; bx1 = qx + rad + .1; bz0 = qz - rad - .1; bz1 = qz + rad + .1; by0 = lo - rad; by1 = hi + rad; for (let i = 0; i < items.length; i++) if (items[i].walk) collideItem(items[i]); if (deepest < 1e-3) break; } return deepest;
  }
  const ground = { y: -BIG, nx: 0, ny: 1, nz: 0, surface: 'rock', land: false, item: null };
  function probe(x, z, top, bottom, feet) { // highest thing between top and bottom at (x, z)
    ground.y = -BIG; const found = cast(x, top, z, 0, -1, 0, top - bottom, false); if (found && hit.item.walk) { ground.y = top - hit.t; ground.nx = hit.nx; ground.ny = hit.ny; ground.nz = hit.nz; ground.surface = hit.surface; ground.land = false; ground.item = hit.item; }
    const t = terrain(x, z); if (t > ground.y && t >= bottom) {
      if (t <= top + 1e-4 && !(inHole(x, feet, z) && builtBelow(x, feet, z))) { terrainNormal(x, z); ground.y = t; ground.nx = tn.x; ground.ny = tn.y; ground.nz = tn.z; ground.surface = surfaceAt(x, z); ground.land = true; ground.item = null; }
      else if (t > top && !inHole(x, feet, z) && feet > terrain(startX, startZ) - .5) { terrainNormal(x, z); ground.y = t; ground.nx = tn.x; ground.ny = Math.min(tn.y, .5); ground.nz = tn.z; ground.surface = surfaceAt(x, z); ground.land = true; ground.item = null; } // a bank higher than a step: a wall
    }
    return ground.y > -BIG;
  }
  function builtBelow(x, y, z) { const a = hit.t, b = hit.nx, c = hit.ny, d = hit.nz, s = hit.surface, i = hit.item, f = cast(x, y + STEP_UP, z, 0, -1, 0, 6, false); hit.t = a; hit.nx = b; hit.ny = c; hit.nz = d; hit.surface = s; hit.item = i; return f; }
  const RING = 8, rc = new Float32Array(RING * 2); for (let i = 0; i < RING; i++) { rc[i * 2] = Math.cos(i * Math.PI / 4); rc[i * 2 + 1] = Math.sin(i * Math.PI / 4); }
  function footing(x, z, top, bottom, feet, r) { // centre first; the rim only when the centre hangs over a gap or an edge
    if (probe(x, z, top, bottom, feet)) return true; let y = -BIG, nx = 0, ny = 1, nz = 0, s = 'rock', land = false, it = null;
    for (let i = 0; i < RING; i++) if (probe(x + rc[i * 2] * r, z + rc[i * 2 + 1] * r, top, bottom, feet) && ground.y > y && ground.ny > MIN_UP) { y = ground.y; nx = ground.nx; ny = ground.ny; nz = ground.nz; s = ground.surface; land = ground.land; it = ground.item; }
    ground.y = y; ground.nx = nx; ground.ny = ny; ground.nz = nz; ground.surface = s; ground.land = land; ground.item = it; return y > -BIG;
  }
  // pos: feet, changed in place. move: wanted change this step. out.grounded may be passed in from last step: it allows snapping down.
  function moveCapsule(pos, move, radius, height, out) {
    rad = radius; const was = out.grounded === true, up = move.y > .001, len = Math.hypot(move.x, move.y, move.z), n = Math.min(40, Math.max(1, Math.ceil(len / (radius * .5)))), sy = move.y / n, x0 = pos.x, z0 = pos.z; let sx = move.x / n, sz = move.z / n;
    qx = pos.x; qy = pos.y; qz = pos.z; let grounded = was, hitWall = false; out.grounded = false; out.steep = false; out.ceiling = false; out.hitMoving = null; pusher = null;
    const minUp = out.scramble > 0 ? .12 : MIN_UP; let steepHit = false; if (out.scramble > 0) { sx *= .4; sz *= .4; }
    for (let i = 0; i < n; i++) {
      const px = qx, pz = qz, py = qy; startX = px; startZ = pz; qx += sx; qz += sz; qy += sy;
      const low = Math.min(STEP_UP, height - 2 * rad - .02); lo = Math.max(py, qy) + Math.max(.05, low) + rad; hi = Math.max(lo, Math.max(py, qy) + height - rad);
      const wantX = qx, wantZ = qz; if (collide(5) > .03) { const fx = qx, fz = qz; qx = px; qz = pz; if (collide(3) > deepest + .05) { qx = fx; qz = fz; } hitWall = true; } if (Math.abs(qx - wantX) + Math.abs(qz - wantZ) > 1e-4) hitWall = true;
      if (ceiling && qy > py) { qy = py; out.ceiling = true; }
      // ground
      for (let tries = 0; ; tries++) {
        const top = Math.max(py, qy) + STEP_UP, bottom = qy - (grounded && !up ? STEP_UP : 0);
        if (!footing(qx, qz, top, bottom, Math.max(py, qy), rad * .62)) { grounded = false; break; }
        if (ground.ny >= minUp) { if (!up || ground.y > qy) { qy = ground.y; grounded = true; setGround(out); } break; }
        // too steep: never uphill, slide down
        steepHit = true; const gh = Math.hypot(ground.nx, ground.nz) || 1, dx = ground.nx / gh, dz = ground.nz / gh, mx = qx - px, mz = qz - pz, into = mx * dx + mz * dz;
        if (tries < 2 && into < -1e-5 && ground.y > py - .02) { qx -= dx * into * 1.001; qz -= dz * into * 1.001; hitWall = true; continue; }
        if (ground.y > py + .05 && tries >= 2) { qx = px; qz = pz; hitWall = true; if (!footing(qx, qz, py + STEP_UP, qy - .02, py, rad * .62)) { grounded = false; break; } if (ground.ny >= MIN_UP) { qy = Math.max(qy, ground.y); grounded = true; setGround(out); break; } }
        if (ground.y > qy) { const s = Math.min(.12, (ground.y - qy) * ground.ny); qx += ground.nx / gh * s * .9; qz += ground.nz / gh * s * .9; const t = terrainOr(qx, qz, ground.y); qy = Math.max(qy, Math.min(ground.y, t)); }
        grounded = false; out.steep = true; setGround(out); break;
      }
    }
    if (!grounded && ground.land) { const t = terrain(qx, qz); if (qy < t && qy > t - .5 && !inHole(qx, qy, qz)) qy = t; } // never left a little under a steep bank
    pos.set(qx, qy, qz); out.grounded = grounded; out.moved = Math.hypot(qx - x0, qz - z0); out.wall = hitWall; lastSteep = out.steep;
    trap(out, qx, qz, Math.hypot(move.x, move.z), steepHit); if (pusher) { out.hitMoving = pusher; out.pushX = pdx; out.pushZ = pdz; } if (!grounded && !out.steep) { out.surface = null; out.item = null; out.normal?.set(0, 1, 0); } return out;
  }
  // A pit between steep rocks: every way out rises past the limit. Then, and only then, hands are allowed (a slow scramble).
  function pit(x, z) { const y = terrain(x, z); for (let a = 0; a < 16; a++) { const c = Math.cos(a * Math.PI / 8), s = Math.sin(a * Math.PI / 8); let h = y, free = true; for (let k = 1; k <= 4; k++) { const g = terrain(x + c * k * .25, z + s * k * .25); if (g - h > .25 * 1.0355) { free = false; break; } h = g; } if (free) return false; } return true; }
  function trap(out, x, z, want, blocked) {
    if (out.scramble > 0) { out.scramble--; return; } if (out.trapN === undefined) { out.trapN = 0; out.trapX = x; out.trapZ = z; out.scramble = 0; }
    if (Math.hypot(x - out.trapX, z - out.trapZ) > .8) { out.trapN = 0; out.trapX = x; out.trapZ = z; } else if (want > 1e-4 && blocked) { if (++out.trapN > 50) { out.trapN = 20; if (pit(x, z)) out.scramble = 60; } }
  }
  const terrainOr = (x, z, y) => ground.land ? terrain(x, z) : y;
  function setGround(out) { out.surface = ground.surface; out.item = ground.item; out.normal?.set(ground.nx, ground.ny, ground.nz); out.groundY = ground.y; }
  function overlap(x, y, z, radius, height) { rad = radius; qx = x; qy = y; qz = z; startX = x; startZ = z; lo = y + Math.min(STEP_UP, Math.max(.05, height - 2 * rad - .02)) + rad; hi = Math.max(lo, y + height - rad); return collide(1); } // 0 = free
  function groundAt(x, z, y, out) { startX = x; startZ = z; const f = footing(x, z, y + STEP_UP, y - 3, y, .15); if (out) { out.y = ground.y; out.surface = ground.surface; out.normal?.set(ground.nx, ground.ny, ground.nz); } return f ? ground.y : NaN; }   // what a foot near height y would stand on
  const footOut = { y: 0, nx: 0, ny: 1, nz: 0, surface: 'rock' };
  function foot(x, z, y) { startX = x; startZ = z; if (!probe(x, z, y + .5, y - .6, y)) return null; footOut.y = ground.y; footOut.nx = ground.nx; footOut.ny = ground.ny; footOut.nz = ground.nz; footOut.surface = ground.surface; return footOut; }

  const W = { version: 0, items, holes, addMesh, addBox, addMoving, setBox, remove, ray, cast, hit, moveCapsule, overlap, groundAt, foot, terrain, terrainNormal, inHole, grid, gridAt, addHole(x0, z0, x1, z1, r, top) { const h = { x0, z0, x1, z1, r, top }; holes.push(h); return h; }, get steep() { return lastSteep; } };
  return W;
}
