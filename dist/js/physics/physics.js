import {
  groundHeight,
  surfaceAt
} from "../core/part-XLOGB446.js";
import "../core/part-QM752ERP.js";
import "../core/part-M3WFDSJA.js";

// js/physics/physics.js
import * as THREE4 from "three";

// js/physics/physics_static.js
import * as THREE from "three";
import { MeshBVH } from "three-mesh-bvh";
var STEP_UP = 0.35;
var MAX_SLOPE = 46 * Math.PI / 180;
var MIN_UP = Math.cos(MAX_SLOPE);
var BIG = 1e9;
var LEAF = 65535;
var _v = new THREE.Vector3();
var _m = new THREE.Matrix4();
var _im = new THREE.Matrix4();
var cpx = 0;
var cpy = 0;
var cpz = 0;
var csx = 0;
var csy = 0;
var csz = 0;
function closestOnTri(px, py, pz, P, a, b, c) {
  const ax = P[a], ay = P[a + 1], az = P[a + 2], abx = P[b] - ax, aby = P[b + 1] - ay, abz = P[b + 2] - az, acx = P[c] - ax, acy = P[c + 1] - ay, acz = P[c + 2] - az;
  const apx = px - ax, apy = py - ay, apz = pz - az, d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) {
    cpx = ax;
    cpy = ay;
    cpz = az;
    return;
  }
  const bpx = px - P[b], bpy = py - P[b + 1], bpz = pz - P[b + 2], d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) {
    cpx = P[b];
    cpy = P[b + 1];
    cpz = P[b + 2];
    return;
  }
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v2 = d1 / (d1 - d3);
    cpx = ax + abx * v2;
    cpy = ay + aby * v2;
    cpz = az + abz * v2;
    return;
  }
  const qx = px - P[c], qy = py - P[c + 1], qz = pz - P[c + 2], d5 = abx * qx + aby * qy + abz * qz, d6 = acx * qx + acy * qy + acz * qz;
  if (d6 >= 0 && d5 <= d6) {
    cpx = P[c];
    cpy = P[c + 1];
    cpz = P[c + 2];
    return;
  }
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w2 = d2 / (d2 - d6);
    cpx = ax + acx * w2;
    cpy = ay + acy * w2;
    cpz = az + acz * w2;
    return;
  }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w2 = (d4 - d3) / (d4 - d3 + d5 - d6);
    cpx = P[b] + (P[c] - P[b]) * w2;
    cpy = P[b + 1] + (P[c + 1] - P[b + 1]) * w2;
    cpz = P[b + 2] + (P[c + 2] - P[b + 2]) * w2;
    return;
  }
  const den = 1 / (va + vb + vc), v = vb * den, w = vc * den;
  cpx = ax + abx * v + acx * w;
  cpy = ay + aby * v + acy * w;
  cpz = az + abz * v + acz * w;
}
var ePx = 0;
var ePy = 0;
var ePz = 0;
var eSy = 0;
function upSegToEdge(x, y0, y1, z, P, a, b) {
  const ax = P[a], ay = P[a + 1], az = P[a + 2], dx = P[b] - ax, dy = P[b + 1] - ay, dz = P[b + 2] - az, L = y1 - y0, rx = x - ax, ry = y0 - ay, rz = z - az;
  const e = dx * dx + dy * dy + dz * dz, f = dx * rx + dy * ry + dz * rz;
  let s, t;
  if (e < 1e-12) {
    t = 0;
    s = Math.min(1, Math.max(0, -ry / (L || 1e-9)));
  } else {
    const b2 = L * dy, c = L * ry, A = L * L, den = A * e - b2 * b2;
    s = den > 1e-12 ? Math.min(1, Math.max(0, (b2 * f - c * e) / den)) : 0;
    t = (b2 * s + f) / e;
    if (t < 0) {
      t = 0;
      s = A > 1e-12 ? Math.min(1, Math.max(0, -c / A)) : 0;
    } else if (t > 1) {
      t = 1;
      s = A > 1e-12 ? Math.min(1, Math.max(0, (b2 - c) / A)) : 0;
    }
  }
  ePx = ax + dx * t;
  ePy = ay + dy * t;
  ePz = az + dz * t;
  eSy = y0 + L * s;
  const ux = x - ePx, uy = eSy - ePy, uz = z - ePz;
  return ux * ux + uy * uy + uz * uz;
}
function upSegToTri(x, y0, y1, z, P, a, b, c) {
  const ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, vx = P[c] - ax, vy = P[c + 1] - ay, vz = P[c + 2] - az;
  const det = ux * vz - uz * vx;
  if (Math.abs(det) > 1e-9) {
    const wx = x - ax, wz = z - az, s = (wx * vz - wz * vx) / det, t = (ux * wz - uz * wx) / det;
    if (s >= 0 && t >= 0 && s + t <= 1) {
      const y = ay + uy * s + vy * t;
      if (y >= y0 && y <= y1) {
        cpx = csx = x;
        cpy = csy = y;
        cpz = csz = z;
        return 0;
      }
    }
  }
  closestOnTri(x, y0, z, P, a, b, c);
  let bx = cpx, by = cpy, bz = cpz, sy = y0, best = (x - bx) ** 2 + (y0 - by) ** 2 + (z - bz) ** 2;
  closestOnTri(x, y1, z, P, a, b, c);
  let d = (x - cpx) ** 2 + (y1 - cpy) ** 2 + (z - cpz) ** 2;
  if (d < best) {
    best = d;
    bx = cpx;
    by = cpy;
    bz = cpz;
    sy = y1;
  }
  for (let i = 0; i < 3; i++) {
    d = upSegToEdge(x, y0, y1, z, P, i === 0 ? a : i === 1 ? b : c, i === 0 ? b : i === 1 ? c : a);
    if (d < best) {
      best = d;
      bx = ePx;
      by = ePy;
      bz = ePz;
      sy = eSy;
    }
  }
  cpx = bx;
  cpy = by;
  cpz = bz;
  csx = x;
  csy = sy;
  csz = z;
  return best;
}
var rayHit = { t: 0, nx: 0, ny: 1, nz: 0 };
function rayTri(ox, oy, oz, dx, dy, dz, max, P, a, b, c) {
  const ax = P[a], ay = P[a + 1], az = P[a + 2], e1x = P[b] - ax, e1y = P[b + 1] - ay, e1z = P[b + 2] - az, e2x = P[c] - ax, e2y = P[c + 1] - ay, e2z = P[c + 2] - az;
  const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
  if (Math.abs(det) < 1e-12) return -1;
  const inv = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) * inv;
  if (u < -1e-6 || u > 1.000001) return -1;
  const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv;
  if (v < -1e-6 || u + v > 1.000001) return -1;
  const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
  if (t < 0 || t > max) return -1;
  let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
  const l = Math.hypot(nx, ny, nz) || 1, s = nx * dx + ny * dy + nz * dz > 0 ? -1 / l : 1 / l;
  rayHit.nx = nx * s;
  rayHit.ny = ny * s;
  rayHit.nz = nz * s;
  return t;
}
function raySlab(ox, oy, oz, ix, iy, iz, max, B, i) {
  let a = (B[i] - ox) * ix, b = (B[i + 3] - ox) * ix, t0 = a < b ? a : b, t13 = a < b ? b : a;
  a = (B[i + 1] - oy) * iy;
  b = (B[i + 4] - oy) * iy;
  t0 = Math.max(t0, a < b ? a : b);
  t13 = Math.min(t13, a < b ? b : a);
  a = (B[i + 2] - oz) * iz;
  b = (B[i + 5] - oz) * iz;
  t0 = Math.max(t0, a < b ? a : b);
  t13 = Math.min(t13, a < b ? b : a);
  return t13 >= Math.max(0, t0) && t0 <= max;
}
var stack = new Int32Array(256);
function bake(src) {
  const pos = [], idx = [];
  let n = 0;
  const add = (g, mat) => {
    const p = g.attributes.position;
    if (!p) return;
    const flip = mat.determinant() < 0;
    for (let i = 0; i < p.count; i++) {
      _v.fromBufferAttribute(p, i).applyMatrix4(mat);
      pos.push(_v.x, _v.y, _v.z);
    }
    const ix = g.index, c = ix ? ix.count : p.count;
    for (let i = 0; i + 2 < c; i += 3) {
      const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, d = ix ? ix.getX(i + 2) : i + 2;
      idx.push(n + a, n + (flip ? d : b), n + (flip ? b : d));
    }
    n += p.count;
  };
  if (src.isObject3D) {
    src.updateWorldMatrix(true, true);
    src.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      if (o.isInstancedMesh) {
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, _im);
          add(o.geometry, _m.multiplyMatrices(o.matrixWorld, _im));
        }
      } else add(o.geometry, o.matrixWorld);
    });
  } else add(src.geometry, src.matrixWorld || _m.identity());
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}
function createStaticWorld(ctx) {
  const items = [], holes = [];
  let nextId = 1, lastSteep = false;
  const hit = { t: BIG, nx: 0, ny: 1, nz: 0, surface: "rock", item: null };
  const G3 = { n: 281, cell: 0.5, x0: -70, z0: -70, h: null, max: -BIG };
  function grid() {
    if (G3.h) return G3;
    const h = new Float32Array(G3.n * G3.n);
    for (let j = 0; j < G3.n; j++) for (let i = 0; i < G3.n; i++) {
      const y = groundHeight(G3.x0 + i * G3.cell, G3.z0 + j * G3.cell);
      h[j * G3.n + i] = y;
      if (y > G3.max) G3.max = y;
    }
    G3.h = h;
    return G3;
  }
  function gridAt(x, z) {
    const u = (x - G3.x0) / G3.cell, v = (z - G3.z0) / G3.cell, i = Math.floor(u), j = Math.floor(v);
    if (i < 0 || j < 0 || i >= G3.n - 1 || j >= G3.n - 1) return -20;
    const a = u - i, b = v - j, k = j * G3.n + i, h = G3.h;
    return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + G3.n] * (1 - a) + h[k + G3.n + 1] * a) * b;
  }
  function gridTop(x, z) {
    const i = Math.floor((x - G3.x0) / G3.cell), j = Math.floor((z - G3.z0) / G3.cell);
    if (i < 0 || j < 0 || i >= G3.n - 1 || j >= G3.n - 1) return -20;
    const k = j * G3.n + i, h = G3.h;
    return Math.max(h[k], h[k + 1], h[k + G3.n], h[k + G3.n + 1]);
  }
  function terrain(x, z) {
    const g = groundHeight(x, z), s = ctx.sys.sand;
    if (s?.height && (!s.inSand || s.inSand(x, z))) {
      const h = s.height(x, z);
      if (h > g - 1 && h < g + 1) return h;
    }
    return g;
  }
  function inHole(x, y, z) {
    for (let i = 0; i < holes.length; i++) {
      const o = holes[i];
      if (y > o.top) continue;
      const dx = o.x1 - o.x0, dz = o.z1 - o.z0, l = dx * dx + dz * dz, t = l ? Math.min(1, Math.max(0, ((x - o.x0) * dx + (z - o.z0) * dz) / l)) : 0;
      if (Math.hypot(x - o.x0 - dx * t, z - o.z0 - dz * t) < o.r) return true;
    }
    return false;
  }
  const tn = { x: 0, y: 1, z: 0 };
  function terrainNormal(x, z, e = 0.2) {
    const a = terrain(x - e, z) - terrain(x + e, z), c = terrain(x, z - e) - terrain(x, z + e), l = Math.hypot(a, 2 * e, c);
    tn.x = a / l;
    tn.y = 2 * e / l;
    tn.z = c / l;
    return tn;
  }
  function push(it, o) {
    it.id = nextId++;
    it.surface = o?.surface || "stone";
    it.room = o?.room || null;
    it.on = true;
    it.walk = o?.walk !== false;
    it.sight = o?.sight !== false;
    items.push(it);
    W.version++;
    return it;
  }
  function addMesh(src, o) {
    const b = bake(src);
    if (!b.idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(b.pos, 3));
    g.setIndex(new THREE.BufferAttribute(b.idx, 1));
    const bvh = new MeshBVH(g, { targetLeafSize: 6 }), roots = bvh._roots.map((r) => ({ f: new Float32Array(r), u: new Uint32Array(r), s: new Uint16Array(r) }));
    g.computeBoundingBox();
    const bb = g.boundingBox;
    return push({ kind: "mesh", pos: b.pos, idx: g.index.array, roots, bvh, box: new Float32Array([bb.min.x, bb.min.y, bb.min.z, bb.max.x, bb.max.y, bb.max.z]), tris: b.idx.length / 3 }, o);
  }
  function addBox(cx, cy, cz, hx, hy, hz, yaw = 0, o) {
    const it = push({ kind: "box", h: [hx, hy, hz], p: [cx, cy, cz], m: new Float32Array(9), box: new Float32Array(6) }, o);
    const q = Math.cos(-yaw), s = Math.sin(-yaw);
    it.m.set([q, 0, s, 0, 1, 0, -s, 0, q]);
    it.yaw = yaw;
    fit(it);
    return it;
  }
  function addMoving(hx, hy, hz, o) {
    const it = push({ kind: "box", moving: true, h: [hx, hy, hz], p: [0, -999, 0], m: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), box: new Float32Array(6) }, o);
    fit(it);
    return it;
  }
  function fit(it) {
    const m = it.m, h = it.h, p = it.p;
    for (let i = 0; i < 3; i++) {
      const e = Math.abs(m[i * 3]) * h[0] + Math.abs(m[i * 3 + 1]) * h[1] + Math.abs(m[i * 3 + 2]) * h[2];
      it.box[i] = p[i] - e;
      it.box[i + 3] = p[i] + e;
    }
  }
  function setBox(it, x, y, z, qx2, qy2, qz2, qw) {
    const m = it.m;
    it.p[0] = x;
    it.p[1] = y;
    it.p[2] = z;
    m[0] = 1 - 2 * (qy2 * qy2 + qz2 * qz2);
    m[1] = 2 * (qx2 * qy2 - qz2 * qw);
    m[2] = 2 * (qx2 * qz2 + qy2 * qw);
    m[3] = 2 * (qx2 * qy2 + qz2 * qw);
    m[4] = 1 - 2 * (qx2 * qx2 + qz2 * qz2);
    m[5] = 2 * (qy2 * qz2 - qx2 * qw);
    m[6] = 2 * (qx2 * qz2 - qy2 * qw);
    m[7] = 2 * (qy2 * qz2 + qx2 * qw);
    m[8] = 1 - 2 * (qx2 * qx2 + qy2 * qy2);
    fit(it);
  }
  function remove(h) {
    const i = items.indexOf(h);
    if (i >= 0) {
      items.splice(i, 1);
      h.on = false;
      W.version++;
      return true;
    }
    return false;
  }
  function rayItem(it, ox, oy, oz, dx, dy, dz, ix, iy, iz) {
    if (!raySlab(ox, oy, oz, ix, iy, iz, hit.t, it.box, 0)) return;
    if (it.kind === "box") {
      const m = it.m, p = it.p, h = it.h, rx = ox - p[0], ry = oy - p[1], rz = oz - p[2];
      let t0 = -BIG, t13 = BIG, ax = -1, sg = 1;
      for (let i = 0; i < 3; i++) {
        const o = m[i] * rx + m[i + 3] * ry + m[i + 6] * rz, d = m[i] * dx + m[i + 3] * dy + m[i + 6] * dz;
        if (Math.abs(d) < 1e-9) {
          if (Math.abs(o) > h[i]) return;
          continue;
        }
        const s = d > 0 ? -1 : 1, a = (s * h[i] - o) / d, b = (-s * h[i] - o) / d;
        if (a > t0) {
          t0 = a;
          ax = i;
          sg = s;
        }
        if (b < t13) t13 = b;
      }
      if (t0 > t13 || t0 < 0 || t0 > hit.t || ax < 0) return;
      hit.t = t0;
      hit.nx = m[ax] * sg;
      hit.ny = m[ax + 3] * sg;
      hit.nz = m[ax + 6] * sg;
      hit.surface = it.surface;
      hit.item = it;
      return;
    }
    for (let r = 0; r < it.roots.length; r++) {
      const R = it.roots[r], F = R.f, U = R.u, S = R.s, P = it.pos, I = it.idx;
      let sp = 0;
      stack[sp++] = 0;
      while (sp) {
        const n = stack[--sp];
        if (!raySlab(ox, oy, oz, ix, iy, iz, hit.t, F, n)) continue;
        if (S[n * 2 + 15] === LEAF) {
          const o = U[n + 6], c = S[n * 2 + 14];
          for (let k = o; k < o + c; k++) {
            const t = rayTri(ox, oy, oz, dx, dy, dz, hit.t, P, I[k * 3] * 3, I[k * 3 + 1] * 3, I[k * 3 + 2] * 3);
            if (t >= 0 && t < hit.t) {
              hit.t = t;
              hit.nx = rayHit.nx;
              hit.ny = rayHit.ny;
              hit.nz = rayHit.nz;
              hit.surface = it.surface;
              hit.item = it;
            }
          }
        } else {
          const a = n + 8, b = n + U[n + 6] * 8;
          if (F[a + 0] + F[a + 3] > F[b + 0] + F[b + 3] === dx > 0) {
            stack[sp++] = a;
            stack[sp++] = b;
          } else {
            stack[sp++] = b;
            stack[sp++] = a;
          }
        }
      }
    }
  }
  function rayTerrain(ox, oy, oz, dx, dy, dz) {
    grid();
    let t = 0;
    const top = G3.max + 0.5;
    if (oy > top) {
      if (dy >= -1e-6) return;
      t = (top - oy) / dy;
    }
    const h0 = oy + dy * t - gridAt(ox + dx * t, oz + dz * t);
    if (t === 0 && h0 < -0.3) return;
    const max = hit.t;
    let prev = t, n = 0;
    while (n++ < 900) {
      const last = t >= max;
      if (last) t = max;
      const x = ox + dx * t, z = oz + dz * t, y = oy + dy * t;
      if (y > top && dy >= 0) return;
      if (Math.abs(x) > 69 && x * dx > 0 || Math.abs(z) > 69 && z * dz > 0) return;
      let d = y - gridTop(x, z);
      if (d < 0.8) {
        d = y - terrain(x, z);
        if (d < 0) {
          let a = prev, b = t;
          for (let i = 0; i < 14; i++) {
            const m = (a + b) / 2;
            if (oy + dy * m < terrain(ox + dx * m, oz + dz * m)) b = m;
            else a = m;
          }
          const X = ox + dx * b, Z = oz + dz * b;
          if (inHole(X, oy + dy * b - 0.05, Z)) {
            if (last) return;
            prev = t;
            t += 0.3;
            continue;
          }
          terrainNormal(X, Z);
          hit.t = Math.min(b, max - 1e-6);
          hit.nx = tn.x;
          hit.ny = tn.y;
          hit.nz = tn.z;
          hit.surface = surfaceAt(X, Z);
          hit.item = null;
          return;
        }
      }
      if (last) return;
      prev = t;
      t += Math.min(1, Math.max(0.05, d * 0.4));
    }
  }
  function cast(ox, oy, oz, dx, dy, dz, max, land = true, skip = null, sight = false) {
    hit.t = max;
    hit.item = null;
    hit.surface = "rock";
    const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12);
    let found = false;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it === skip || sight && !it.sight) continue;
      const t = hit.t;
      rayItem(it, ox, oy, oz, dx, dy, dz, ix, iy, iz);
      if (hit.t < t) found = true;
    }
    if (land) {
      const t = hit.t;
      rayTerrain(ox, oy, oz, dx, dy, dz);
      if (hit.t < t) found = true;
    }
    return found;
  }
  function ray(o, d, max, out, skip) {
    const l = Math.hypot(d.x, d.y, d.z) || 1, found = cast(o.x, o.y, o.z, d.x / l, d.y / l, d.z / l, max, true, skip, true);
    out.hit = found;
    out.dist = found ? hit.t : max;
    if (found) {
      const k = hit.t / l;
      out.point?.set(o.x + d.x * k, o.y + d.y * k, o.z + d.z * k);
      out.normal?.set(hit.nx, hit.ny, hit.nz);
    }
    out.surface = found ? hit.surface : null;
    out.item = found ? hit.item : null;
    return found;
  }
  let qx = 0, qy = 0, qz = 0, lo = 0, hi = 0, rad = 0.28, deepest = 0, ceiling = false, bx0 = 0, by0 = 0, bz0 = 0, bx1 = 0, by1 = 0, bz1 = 0, pusher = null, pdx = 0, pdz = 0;
  function pushOut(d2, it) {
    if (d2 >= rad * rad) return;
    let nx = csx - cpx, ny = csy - cpy, nz = csz - cpz, d = Math.sqrt(d2);
    if (d > 1e-6) {
      nx /= d;
      ny /= d;
      nz /= d;
    } else return pushFlat(it);
    const depth = rad - d, h = Math.hypot(nx, nz);
    if (ny < -0.72) {
      ceiling = true;
      if (h < 0.05) return;
    } else if (ny > 0.72 && h < 0.2) return;
    if (h < 1e-3) return;
    const k = Math.min(depth / h, rad * 0.9);
    qx += nx / h * k;
    qz += nz / h * k;
    if (depth > deepest) deepest = depth;
    if (it.moving) {
      pusher = it;
      pdx = -nx / h;
      pdz = -nz / h;
    }
  }
  let triA = 0, triB = 0, triC = 0;
  function pushFlat(it) {
    if (it.kind === "box") return;
    const P = it.pos, a = triA, b = triB, c = triC, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    let nx = uy * vz - uz * vy, nz = ux * vy - uy * vx;
    const h = Math.hypot(nx, nz);
    if (h < 1e-9) return;
    nx /= h;
    nz /= h;
    if ((startX - P[a]) * nx + (startZ - P[a + 2]) * nz < 0) {
      nx = -nx;
      nz = -nz;
    }
    qx += nx * rad * 0.8;
    qz += nz * rad * 0.8;
    deepest = rad;
  }
  let startX = 0, startZ = 0;
  function collideItem(it) {
    const B = it.box;
    if (B[0] > bx1 || B[3] < bx0 || B[1] > by1 || B[4] < by0 || B[2] > bz1 || B[5] < bz0) return;
    if (it.kind === "box") {
      const m = it.m, p = it.p, h = it.h;
      let y = (lo + hi) / 2, d2 = 0, inside = false, lx = 0, ly = 0, lz = 0;
      for (let k = 0; k < 7; k++) {
        const rx = qx - p[0], ry = y - p[1], rz = qz - p[2];
        lx = m[0] * rx + m[3] * ry + m[6] * rz;
        ly = m[1] * rx + m[4] * ry + m[7] * rz;
        lz = m[2] * rx + m[5] * ry + m[8] * rz;
        const ex = Math.min(h[0], Math.max(-h[0], lx)), ey = Math.min(h[1], Math.max(-h[1], ly)), ez = Math.min(h[2], Math.max(-h[2], lz));
        inside = ex === lx && ey === ly && ez === lz;
        cpx = p[0] + m[0] * ex + m[1] * ey + m[2] * ez;
        cpy = p[1] + m[3] * ex + m[4] * ey + m[5] * ez;
        cpz = p[2] + m[6] * ex + m[7] * ey + m[8] * ez;
        if (inside) break;
        const ny = Math.min(hi, Math.max(lo, cpy));
        if (Math.abs(ny - y) < 1e-4) break;
        y = ny;
      }
      csx = qx;
      csy = y;
      csz = qz;
      if (inside) {
        let best = BIG, bx = 0, bz = 0;
        for (let i = 0; i < 3; i++) {
          const wx = m[i], wz = m[i + 6], l = Math.hypot(wx, wz);
          if (l < 0.5) continue;
          const o = i === 0 ? lx : i === 1 ? ly : lz, s = o >= 0 ? 1 : -1, e = h[i] - s * o;
          if (e < best) {
            best = e;
            bx = wx * s / l;
            bz = wz * s / l;
          }
        }
        if (best < BIG) {
          const k = Math.min(best + rad, 0.5);
          qx += bx * k;
          qz += bz * k;
          deepest = Math.max(deepest, k);
          if (it.moving) {
            pusher = it;
            pdx = -bx;
            pdz = -bz;
          }
        }
        return;
      }
      pushOut((csx - cpx) ** 2 + (csy - cpy) ** 2 + (csz - cpz) ** 2, it);
      return;
    }
    const P = it.pos, I = it.idx;
    for (let r = 0; r < it.roots.length; r++) {
      const R = it.roots[r], F = R.f, U = R.u, S = R.s;
      let sp = 0;
      stack[sp++] = 0;
      while (sp) {
        const n = stack[--sp];
        if (F[n] > bx1 || F[n + 3] < bx0 || F[n + 1] > by1 || F[n + 4] < by0 || F[n + 2] > bz1 || F[n + 5] < bz0) continue;
        if (S[n * 2 + 15] === LEAF) {
          const o = U[n + 6], c = S[n * 2 + 14];
          for (let k = o; k < o + c; k++) {
            triA = I[k * 3] * 3;
            triB = I[k * 3 + 1] * 3;
            triC = I[k * 3 + 2] * 3;
            pushOut(upSegToTri(qx, lo, hi, qz, P, triA, triB, triC), it);
          }
        } else {
          stack[sp++] = n + 8;
          stack[sp++] = n + U[n + 6] * 8;
        }
      }
    }
  }
  function collide(rounds) {
    ceiling = false;
    for (let r = 0; r < rounds; r++) {
      deepest = 0;
      bx0 = qx - rad - 0.1;
      bx1 = qx + rad + 0.1;
      bz0 = qz - rad - 0.1;
      bz1 = qz + rad + 0.1;
      by0 = lo - rad;
      by1 = hi + rad;
      for (let i = 0; i < items.length; i++) if (items[i].walk) collideItem(items[i]);
      if (deepest < 1e-3) break;
    }
    return deepest;
  }
  const ground = { y: -BIG, nx: 0, ny: 1, nz: 0, surface: "rock", land: false, item: null };
  function probe(x, z, top, bottom, feet) {
    ground.y = -BIG;
    const found = cast(x, top, z, 0, -1, 0, top - bottom, false);
    if (found && hit.item.walk) {
      ground.y = top - hit.t;
      ground.nx = hit.nx;
      ground.ny = hit.ny;
      ground.nz = hit.nz;
      ground.surface = hit.surface;
      ground.land = false;
      ground.item = hit.item;
    }
    const t = terrain(x, z);
    if (t > ground.y && t >= bottom) {
      if (t <= top + 1e-4 && !(inHole(x, feet, z) && builtBelow(x, feet, z))) {
        terrainNormal(x, z);
        ground.y = t;
        ground.nx = tn.x;
        ground.ny = tn.y;
        ground.nz = tn.z;
        ground.surface = surfaceAt(x, z);
        ground.land = true;
        ground.item = null;
      } else if (t > top && !inHole(x, feet, z) && feet > terrain(startX, startZ) - 0.5) {
        terrainNormal(x, z);
        ground.y = t;
        ground.nx = tn.x;
        ground.ny = Math.min(tn.y, 0.5);
        ground.nz = tn.z;
        ground.surface = surfaceAt(x, z);
        ground.land = true;
        ground.item = null;
      }
    }
    return ground.y > -BIG;
  }
  function builtBelow(x, y, z) {
    const a = hit.t, b = hit.nx, c = hit.ny, d = hit.nz, s = hit.surface, i = hit.item, f = cast(x, y + STEP_UP, z, 0, -1, 0, 6, false);
    hit.t = a;
    hit.nx = b;
    hit.ny = c;
    hit.nz = d;
    hit.surface = s;
    hit.item = i;
    return f;
  }
  const RING = 8, rc = new Float32Array(RING * 2);
  for (let i = 0; i < RING; i++) {
    rc[i * 2] = Math.cos(i * Math.PI / 4);
    rc[i * 2 + 1] = Math.sin(i * Math.PI / 4);
  }
  function footing(x, z, top, bottom, feet, r) {
    if (probe(x, z, top, bottom, feet)) return true;
    let y = -BIG, nx = 0, ny = 1, nz = 0, s = "rock", land = false, it = null;
    for (let i = 0; i < RING; i++) if (probe(x + rc[i * 2] * r, z + rc[i * 2 + 1] * r, top, bottom, feet) && ground.y > y && ground.ny > MIN_UP) {
      y = ground.y;
      nx = ground.nx;
      ny = ground.ny;
      nz = ground.nz;
      s = ground.surface;
      land = ground.land;
      it = ground.item;
    }
    ground.y = y;
    ground.nx = nx;
    ground.ny = ny;
    ground.nz = nz;
    ground.surface = s;
    ground.land = land;
    ground.item = it;
    return y > -BIG;
  }
  function moveCapsule(pos, move, radius, height, out) {
    rad = radius;
    const was = out.grounded === true, up = move.y > 1e-3, len = Math.hypot(move.x, move.y, move.z), n = Math.min(40, Math.max(1, Math.ceil(len / (radius * 0.5)))), sy = move.y / n, x0 = pos.x, z0 = pos.z;
    let sx = move.x / n, sz = move.z / n;
    qx = pos.x;
    qy = pos.y;
    qz = pos.z;
    let grounded = was, hitWall = false;
    out.grounded = false;
    out.steep = false;
    out.ceiling = false;
    out.hitMoving = null;
    pusher = null;
    const minUp = out.scramble > 0 ? 0.12 : MIN_UP;
    let steepHit = false;
    if (out.scramble > 0) {
      sx *= 0.4;
      sz *= 0.4;
    }
    for (let i = 0; i < n; i++) {
      const px = qx, pz = qz, py = qy;
      startX = px;
      startZ = pz;
      qx += sx;
      qz += sz;
      qy += sy;
      const low = Math.min(STEP_UP, height - 2 * rad - 0.02);
      lo = Math.max(py, qy) + Math.max(0.05, low) + rad;
      hi = Math.max(lo, Math.max(py, qy) + height - rad);
      const wantX = qx, wantZ = qz;
      if (collide(5) > 0.03) {
        const fx = qx, fz = qz;
        qx = px;
        qz = pz;
        if (collide(3) > deepest + 0.05) {
          qx = fx;
          qz = fz;
        }
        hitWall = true;
      }
      if (Math.abs(qx - wantX) + Math.abs(qz - wantZ) > 1e-4) hitWall = true;
      if (ceiling && qy > py) {
        qy = py;
        out.ceiling = true;
      }
      for (let tries = 0; ; tries++) {
        const top = Math.max(py, qy) + STEP_UP, bottom = qy - (grounded && !up ? STEP_UP : 0);
        if (!footing(qx, qz, top, bottom, Math.max(py, qy), rad * 0.62)) {
          grounded = false;
          break;
        }
        if (ground.ny >= minUp) {
          if (!up || ground.y > qy) {
            qy = ground.y;
            grounded = true;
            setGround(out);
          }
          break;
        }
        steepHit = true;
        const gh = Math.hypot(ground.nx, ground.nz) || 1, dx = ground.nx / gh, dz = ground.nz / gh, mx = qx - px, mz = qz - pz, into = mx * dx + mz * dz;
        if (tries < 2 && into < -1e-5 && ground.y > py - 0.02) {
          qx -= dx * into * 1.001;
          qz -= dz * into * 1.001;
          hitWall = true;
          continue;
        }
        if (ground.y > py + 0.05 && tries >= 2) {
          qx = px;
          qz = pz;
          hitWall = true;
          if (!footing(qx, qz, py + STEP_UP, qy - 0.02, py, rad * 0.62)) {
            grounded = false;
            break;
          }
          if (ground.ny >= MIN_UP) {
            qy = Math.max(qy, ground.y);
            grounded = true;
            setGround(out);
            break;
          }
        }
        if (ground.y > qy) {
          const s = Math.min(0.12, (ground.y - qy) * ground.ny);
          qx += ground.nx / gh * s * 0.9;
          qz += ground.nz / gh * s * 0.9;
          const t = terrainOr(qx, qz, ground.y);
          qy = Math.max(qy, Math.min(ground.y, t));
        }
        grounded = false;
        out.steep = true;
        setGround(out);
        break;
      }
    }
    if (!grounded && ground.land) {
      const t = terrain(qx, qz);
      if (qy < t && qy > t - 0.5 && !inHole(qx, qy, qz)) qy = t;
    }
    pos.set(qx, qy, qz);
    out.grounded = grounded;
    out.moved = Math.hypot(qx - x0, qz - z0);
    out.wall = hitWall;
    lastSteep = out.steep;
    trap(out, qx, qz, Math.hypot(move.x, move.z), steepHit);
    if (pusher) {
      out.hitMoving = pusher;
      out.pushX = pdx;
      out.pushZ = pdz;
    }
    if (!grounded && !out.steep) {
      out.surface = null;
      out.item = null;
      out.normal?.set(0, 1, 0);
    }
    return out;
  }
  function pit(x, z) {
    const y = terrain(x, z);
    for (let a = 0; a < 16; a++) {
      const c = Math.cos(a * Math.PI / 8), s = Math.sin(a * Math.PI / 8);
      let h = y, free = true;
      for (let k = 1; k <= 4; k++) {
        const g = terrain(x + c * k * 0.25, z + s * k * 0.25);
        if (g - h > 0.25 * 1.0355) {
          free = false;
          break;
        }
        h = g;
      }
      if (free) return false;
    }
    return true;
  }
  function trap(out, x, z, want, blocked) {
    if (out.scramble > 0) {
      out.scramble--;
      return;
    }
    if (out.trapN === void 0) {
      out.trapN = 0;
      out.trapX = x;
      out.trapZ = z;
      out.scramble = 0;
    }
    if (Math.hypot(x - out.trapX, z - out.trapZ) > 0.8) {
      out.trapN = 0;
      out.trapX = x;
      out.trapZ = z;
    } else if (want > 1e-4 && blocked) {
      if (++out.trapN > 50) {
        out.trapN = 20;
        if (pit(x, z)) out.scramble = 60;
      }
    }
  }
  const terrainOr = (x, z, y) => ground.land ? terrain(x, z) : y;
  function setGround(out) {
    out.surface = ground.surface;
    out.item = ground.item;
    out.normal?.set(ground.nx, ground.ny, ground.nz);
    out.groundY = ground.y;
  }
  function overlap(x, y, z, radius, height) {
    rad = radius;
    qx = x;
    qy = y;
    qz = z;
    startX = x;
    startZ = z;
    lo = y + Math.min(STEP_UP, Math.max(0.05, height - 2 * rad - 0.02)) + rad;
    hi = Math.max(lo, y + height - rad);
    return collide(1);
  }
  function groundAt(x, z, y, out) {
    startX = x;
    startZ = z;
    const f = footing(x, z, y + STEP_UP, y - 3, y, 0.15);
    if (out) {
      out.y = ground.y;
      out.surface = ground.surface;
      out.normal?.set(ground.nx, ground.ny, ground.nz);
    }
    return f ? ground.y : NaN;
  }
  const footOut = { y: 0, nx: 0, ny: 1, nz: 0, surface: "rock" };
  function foot(x, z, y) {
    startX = x;
    startZ = z;
    if (!probe(x, z, y + 0.5, y - 0.6, y)) return null;
    footOut.y = ground.y;
    footOut.nx = ground.nx;
    footOut.ny = ground.ny;
    footOut.nz = ground.nz;
    footOut.surface = ground.surface;
    return footOut;
  }
  const W = { version: 0, items, holes, addMesh, addBox, addMoving, setBox, remove, ray, cast, hit, moveCapsule, overlap, groundAt, foot, terrain, terrainNormal, inHole, grid, gridAt, addHole(x0, z0, x1, z1, r, top) {
    const h = { x0, z0, x1, z1, r, top };
    holes.push(h);
    return h;
  }, get steep() {
    return lastSteep;
  } };
  return W;
}

// js/physics/physics_swing.js
import * as THREE2 from "three";
var G = 9.81;
var _q = new THREE2.Quaternion();
var _q2 = new THREE2.Quaternion();
var _v2 = new THREE2.Vector3();
var _w = new THREE2.Vector3();
var _d = new THREE2.Vector3();
var DOWN = new THREE2.Vector3(0, -1, 0);
var UP = new THREE2.Vector3(0, 1, 0);
var _m2 = new THREE2.Matrix4();
var _s = new THREE2.Vector3(1, 1, 1);
function makeDoor(ctx, obj, o = {}) {
  const w = o.width ?? 1.3, h = o.height ?? 2.9, t = o.thick ?? 0.09, m = o.mass ?? 90, I = m * w * w / 3, max = o.max ?? 1.9, sign = o.sign ?? 1, dir = o.dir ?? 1, rest = obj.rotation.y, st = ctx.sys.physics?.world;
  const D = {
    obj,
    signDir: sign * dir,
    angle: 0,
    prev: 0,
    speed: 0,
    latched: o.latch !== false,
    hasLatch: o.latch !== false,
    barred: false,
    target: -1,
    strength: 1,
    box: null,
    kin: null,
    mass: m,
    w,
    h,
    t,
    max,
    onSlam: o.onSlam,
    pos: new THREE2.Vector3(),
    quat: new THREE2.Quaternion(),
    load: 0,
    get open() {
      return this.angle / max;
    },
    set(f, strength = 1) {
      if (D.barred && f > 0) return false;
      D.target = f < 0 ? -1 : Math.min(1, f) * max;
      D.strength = strength;
      if (f > 0) D.latched = false;
      return true;
    },
    // a hand moves it; f < 0 lets go
    release() {
      D.target = -1;
    },
    unlatch() {
      if (!D.barred) D.latched = false;
    },
    kick(j) {
      D.speed += j * w * 0.8 / I * (D.latched ? 0 : 1);
    }
    // impulse in N s at the handle
  };
  const out = new THREE2.Vector3();
  let knows = false;
  D.place = (a) => {
    _q.setFromAxisAngle(UP, rest + sign * a);
    obj.parent ? obj.parent.updateWorldMatrix(true, false) : 0;
    D.pos.copy(obj.position);
    if (obj.parent) {
      D.pos.applyMatrix4(obj.parent.matrixWorld);
      obj.parent.getWorldQuaternion(_q2);
      _q.premultiply(_q2);
    }
    _v2.set(dir * w / 2, h / 2, 0).applyQuaternion(_q);
    D.pos.add(_v2);
    D.quat.copy(_q);
    if (!knows) {
      knows = true;
      out.copy(D.pos);
      const r = Math.hypot(out.x, out.z);
      if (r > 0.5 && r < 6) {
        out.x *= 1 + 1.2 / r;
        out.z *= 1 + 1.2 / r;
      }
    }
  };
  D.fixed = (dt) => {
    D.prev = D.angle;
    let torque = D.load;
    D.load = 0;
    if (!D.latched) {
      if (o.wind !== false && ctx.sys.physics?.windAt) {
        const k = ctx.sys.physics.windAt(out, _w);
        _d.set(0, 0, 1).applyQuaternion(D.quat);
        const n = _w.x * _d.x + _w.z * _d.z, p = 0.6 * n * Math.abs(n) * 1.1 * k * w * h * (o.wind === void 0 ? 0.35 : +o.wind);
        torque += -p * w / 2 * sign * dir;
      }
      if (D.target >= 0) {
        const want = Math.max(-2.2, Math.min(2.2, (D.target - D.angle) * 4)) * D.strength, f = (want - D.speed) * I * 9, lim = 230 * w * 0.9 * D.strength;
        torque += Math.max(-lim, Math.min(lim, f));
        if (Math.abs(D.target - D.angle) < 0.01 && Math.abs(D.speed) < 0.03) D.target = D.target < 0.01 ? 0 : -1;
      }
      D.speed += torque / I * dt;
      const rub = (o.drag ?? 0.35) * dt;
      D.speed = Math.abs(D.speed) < rub * 0.3 ? 0 : D.speed - Math.sign(D.speed) * Math.min(Math.abs(D.speed), rub * 0.3) - D.speed * rub;
      D.speed = Math.max(-5, Math.min(5, D.speed));
      D.angle += D.speed * dt;
      if (D.angle <= 0 && D.speed < 0) {
        const hit = -D.speed;
        D.angle = 0;
        if (hit > 0.15) {
          D.onSlam?.(hit);
          ctx.bus.emit("door:slam", D.report(hit));
        }
        if (D.hasLatch && hit < 3.2) {
          D.latched = true;
          D.speed = 0;
          D.target = -1;
        } else D.speed = hit * 0.25;
      }
      if (D.angle >= max) {
        D.angle = max;
        if (D.speed > 1) D.onSlam?.(D.speed);
        D.speed *= -0.2;
      }
    }
    D.place(D.angle);
  };
  const rep = { door: D, speed: 0 };
  D.report = (s) => {
    rep.speed = s;
    return rep;
  };
  D.update = (a) => {
    obj.rotation.y = rest + sign * (D.prev + (D.angle - D.prev) * a);
  };
  if (o.open) {
    D.angle = D.prev = o.open * max;
    D.latched = false;
  }
  D.place(D.angle);
  D.start = { angle: D.angle, latched: D.latched };
  D.reset = () => {
    D.angle = D.prev = D.start.angle;
    D.latched = D.start.latched;
    D.speed = 0;
    D.target = -1;
    D.barred = false;
    D.place(D.angle);
  };
  return D;
}
function makePendulum(ctx, o) {
  const L = o.length ?? 1, P = { obj: o.obj || null, anchor: o.anchor.clone(), L, mass: o.mass ?? 2, damp: o.damp ?? 0.06, dir: new THREE2.Vector3(0, -1, 0), prev: new THREE2.Vector3(0, -1, 0), vel: new THREE2.Vector3(), asleep: !o.angle, still: 0, pos: new THREE2.Vector3() };
  if (o.angle) {
    P.dir.set(Math.sin(o.angle), -Math.cos(o.angle), 0);
    P.prev.copy(P.dir);
  }
  const a = [0, 0, 0], k1 = [0, 0, 0], k2 = [0, 0, 0], k3 = [0, 0, 0], k4 = [0, 0, 0];
  let fx = 0, fz = 0;
  const acc = (x, y, z, vx, vy, vz, out) => {
    const v2 = vx * vx + vy * vy + vz * vz, gx = fx / L, gy = -G / L, gz = fz / L, n = gx * x + gy * y + gz * z;
    out[0] = gx - (n + v2) * x - P.damp * vx;
    out[1] = gy - (n + v2) * y - P.damp * vy;
    out[2] = gz - (n + v2) * z - P.damp * vz;
  };
  P.knock = (x, y, z) => {
    _v2.set(x, y, z).multiplyScalar(1 / (P.mass * L));
    _v2.addScaledVector(P.dir, -_v2.dot(P.dir));
    P.vel.add(_v2);
    P.asleep = false;
    P.still = 0;
  };
  P.fixed = (dt) => {
    P.prev.copy(P.dir);
    fx = fz = 0;
    if (o.area) {
      const k = ctx.sys.physics?.windAt ? ctx.sys.physics.windAt(P.anchor, _w) : 0, s2 = Math.hypot(_w.x, _w.z);
      if (k * s2 > 0.4) {
        const f = 0.6 * s2 * 1.1 * o.area / P.mass * k;
        fx = _w.x * f;
        fz = _w.z * f;
        if (Math.hypot(fx, fz) > 0.01) P.asleep = false;
      }
    }
    if (P.asleep) return;
    const r = P.dir, v = P.vel, h = dt;
    acc(r.x, r.y, r.z, v.x, v.y, v.z, k1);
    const v1x = v.x + k1[0] * h / 2, v1y = v.y + k1[1] * h / 2, v1z = v.z + k1[2] * h / 2;
    acc(r.x + v.x * h / 2, r.y + v.y * h / 2, r.z + v.z * h / 2, v1x, v1y, v1z, k2);
    const v2x = v.x + k2[0] * h / 2, v2y = v.y + k2[1] * h / 2, v2z = v.z + k2[2] * h / 2;
    acc(r.x + v1x * h / 2, r.y + v1y * h / 2, r.z + v1z * h / 2, v2x, v2y, v2z, k3);
    const v3x = v.x + k3[0] * h, v3y = v.y + k3[1] * h, v3z = v.z + k3[2] * h;
    acc(r.x + v2x * h, r.y + v2y * h, r.z + v2z * h, v3x, v3y, v3z, k4);
    r.x += h / 6 * (v.x + 2 * v1x + 2 * v2x + v3x);
    r.y += h / 6 * (v.y + 2 * v1y + 2 * v2y + v3y);
    r.z += h / 6 * (v.z + 2 * v1z + 2 * v2z + v3z);
    v.x += h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
    v.y += h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    v.z += h / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
    r.normalize();
    v.addScaledVector(r, -v.dot(r));
    const s = v.length();
    if (s > 12) v.multiplyScalar(12 / s);
    if (s < 4e-3 && r.y < -0.99998 && !fx && !fz) {
      if ((P.still += dt) > 1) {
        P.asleep = true;
        r.set(0, -1, 0);
        v.set(0, 0, 0);
      }
    } else P.still = 0;
  };
  P.energy = () => P.mass * (G * L * P.dir.y + 0.5 * L * L * P.vel.lengthSq());
  P.update = (al) => {
    P.pos.copy(P.anchor).addScaledVector(P.dir, L);
    if (!P.obj) return;
    _d.copy(P.prev).lerp(P.dir, al).normalize();
    _q.setFromUnitVectors(DOWN, _d);
    if (P.obj.parent && !P.obj.parent.isScene) {
      P.obj.parent.getWorldQuaternion(_q2);
      _q.premultiply(_q2.invert());
    }
    P.obj.quaternion.copy(_q);
  };
  return P;
}
function makeRope(ctx, o) {
  const n = (o.segs ?? 12) + 1, len = o.length ?? o.a.distanceTo(o.b), seg = len / (n - 1), p = new Float32Array(n * 3), q = new Float32Array(n * 3), R = { n, p, q, seg, len, a: o.a, b: o.b || null, tight: 0, asleep: false, still: 0, mass: (o.mass ?? 1) * len, mesh: null, tied: o.tied || null };
  const fill = () => {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      for (let k = 0; k < 3; k++) {
        const c = "xyz"[k];
        p[i * 3 + k] = R.b ? R.a[c] + (R.b[c] - R.a[c]) * t : R.a[c] - (k === 1 ? len * t : 0);
      }
    }
    q.set(p);
  };
  fill();
  R.reset = () => {
    fill();
    R.asleep = false;
    R.still = 0;
  };
  let lax = o.a.x, lay = o.a.y, laz = o.a.z, lbx = 0, lby = 0, lbz = 0;
  const iters = o.iters ?? 24, last = new Float32Array(p);
  R.knock = (x, y, z, at = 0.5) => {
    const i = Math.min(n - 1, Math.max(1, Math.round(at * (n - 1))));
    for (let k = -1; k <= 1; k++) {
      const j = i + k;
      if (j < 1 || j >= n) continue;
      const f = (k ? 0.5 : 1) / 60 / Math.max(0.05, R.mass / n);
      q[j * 3] -= x * f;
      q[j * 3 + 1] -= y * f;
      q[j * 3 + 2] -= z * f;
    }
    R.asleep = false;
    R.still = 0;
  };
  R.fixed = (dt) => {
    const a = R.a, b = R.b;
    if (Math.abs(a.x - lax) + Math.abs(a.y - lay) + Math.abs(a.z - laz) > 1e-4 || b && Math.abs(b.x - lbx) + Math.abs(b.y - lby) + Math.abs(b.z - lbz) > 1e-4) {
      R.asleep = false;
      R.still = 0;
    }
    lax = a.x;
    lay = a.y;
    laz = a.z;
    if (b) {
      lbx = b.x;
      lby = b.y;
      lbz = b.z;
    }
    let wx = 0, wz = 0;
    if (o.area) {
      _v2.set(p[3], p[4], p[5]);
      const k = ctx.sys.physics?.windAt ? ctx.sys.physics.windAt(_v2, _w) : 0, s = Math.hypot(_w.x, _w.z), f = 0.6 * s * 1.1 * o.area / (o.mass ?? 1) * k;
      wx = _w.x * f;
      wz = _w.z * f;
      if (Math.hypot(wx, wz) > 0.05) R.asleep = false;
    }
    last.set(p);
    if (R.asleep) return;
    const damp = 1 - (o.damp ?? 0.4) * dt;
    let moved = 0;
    for (let i = 1; i < n; i++) {
      if (b && i === n - 1) break;
      const j = i * 3;
      for (let k = 0; k < 3; k++) {
        const c = p[j + k];
        let v = (c - q[j + k]) * damp;
        v = Math.max(-0.35, Math.min(0.35, v));
        moved = Math.max(moved, Math.abs(v));
        q[j + k] = c;
        p[j + k] = c + v + (k === 1 ? -G : k === 0 ? wx : wz) * dt * dt;
      }
      if (o.floor) {
        const g = o.floor(p[j], p[j + 2]) + (o.radius ?? 0.02);
        if (p[j + 1] < g) {
          p[j + 1] = g;
          q[j] += (p[j] - q[j]) * 0.5;
          q[j + 2] += (p[j + 2] - q[j + 2]) * 0.5;
          q[j + 1] = g;
        }
      }
    }
    for (let it = 0; it < iters; it++) {
      p[0] = a.x;
      p[1] = a.y;
      p[2] = a.z;
      if (b) {
        p[n * 3 - 3] = b.x;
        p[n * 3 - 2] = b.y;
        p[n * 3 - 1] = b.z;
      }
      for (let s = 0; s < n - 1; s++) {
        const i = it & 1 ? n - 2 - s : s, j = i * 3, x = p[j + 3] - p[j], y = p[j + 4] - p[j + 1], z = p[j + 5] - p[j + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6;
        if (d <= seg && !o.stiff) continue;
        const e = (d - seg) / d, wa = i === 0 ? 0 : 1, wb = b && i === n - 2 ? 0 : 1, t = wa + wb;
        if (!t) continue;
        const ka = e * wa / t, kb = e * wb / t;
        p[j] += x * ka;
        p[j + 1] += y * ka;
        p[j + 2] += z * ka;
        p[j + 3] -= x * kb;
        p[j + 4] -= y * kb;
        p[j + 5] -= z * kb;
      }
    }
    p[0] = q[0] = a.x;
    p[1] = q[1] = a.y;
    p[2] = q[2] = a.z;
    if (b) {
      const e = n * 3;
      p[e - 3] = q[e - 3] = b.x;
      p[e - 2] = q[e - 2] = b.y;
      p[e - 1] = q[e - 1] = b.z;
      R.tight = Math.max(0, a.distanceTo(b) / len - 1);
    }
    if (moved < 4e-5) {
      if ((R.still += dt) > 1) {
        R.asleep = true;
        q.set(p);
      }
    } else R.still = 0;
  };
  R.energy = () => {
    let e = 0;
    const m = R.mass / n;
    for (let i = 0; i < n; i++) {
      const j = i * 3, x = (p[j] - q[j]) * 60, y = (p[j + 1] - q[j + 1]) * 60, z = (p[j + 2] - q[j + 2]) * 60;
      e += m * (0.5 * (x * x + y * y + z * z) + G * p[j + 1]);
    }
    return e;
  };
  R.show = (scene, kind, mat, r = o.radius ?? 0.02) => {
    if (kind === "chain") {
      const lk = r * 5.2, count = Math.max(2, Math.round(len / lk)), g = new THREE2.TorusGeometry(r * 2, r * 0.62, 5, 10);
      g.scale(0.8, 1.5, 1);
      const m = new THREE2.InstancedMesh(g, mat, count);
      m.frustumCulled = false;
      m.castShadow = true;
      scene.add(m);
      R.mesh = m;
      R.update = (al) => {
        if (!m.visible) return;
        for (let i = 0; i < count; i++) {
          const u = (i + 0.5) / count * (n - 1), s = Math.min(n - 2, Math.floor(u)), f = u - s, j = s * 3;
          for (let k = 0; k < 3; k++) {
            const c = "xyz"[k], A = last[j + k] + (p[j + k] - last[j + k]) * al, B = last[j + 3 + k] + (p[j + 3 + k] - last[j + 3 + k]) * al;
            _v2[c] = A + (B - A) * f;
            _d[c] = B - A;
          }
          _d.normalize();
          _q.setFromUnitVectors(UP, _d);
          _q2.setFromAxisAngle(UP, i & 1 ? Math.PI / 2 : 0);
          _q.multiply(_q2);
          m.setMatrixAt(i, _m2.compose(_v2, _q, _s));
        }
        m.instanceMatrix.needsUpdate = true;
      };
    } else {
      const S = 6, g = new THREE2.BufferGeometry(), P = new Float32Array(n * S * 3), N = new Float32Array(n * S * 3), U = new Float32Array(n * S * 2), ix = [];
      for (let i = 0; i < n; i++) for (let s = 0; s < S; s++) {
        U[(i * S + s) * 2] = s / S * 2;
        U[(i * S + s) * 2 + 1] = i * seg / (r * 12);
        if (i < n - 1) {
          const a = i * S + s, b = i * S + (s + 1) % S;
          ix.push(a, b, a + S, b, b + S, a + S);
        }
      }
      g.setAttribute("position", new THREE2.BufferAttribute(P, 3));
      g.setAttribute("normal", new THREE2.BufferAttribute(N, 3));
      g.setAttribute("uv", new THREE2.BufferAttribute(U, 2));
      g.setIndex(ix);
      const m = new THREE2.Mesh(g, mat);
      m.frustumCulled = false;
      m.castShadow = true;
      scene.add(m);
      R.mesh = m;
      const side = new THREE2.Vector3(), bi = new THREE2.Vector3();
      R.update = (al) => {
        if (!m.visible) return;
        side.set(1, 0, 0);
        for (let i = 0; i < n; i++) {
          const a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3, j = i * 3;
          _d.set(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]).normalize();
          if (Math.abs(_d.dot(side)) > 0.9) side.set(0, 0, 1);
          side.addScaledVector(_d, -_d.dot(side)).normalize();
          bi.crossVectors(_d, side);
          for (let s = 0; s < S; s++) {
            const c = Math.cos(s * Math.PI * 2 / S), e = Math.sin(s * Math.PI * 2 / S), k = (i * S + s) * 3;
            for (let x = 0; x < 3; x++) {
              const y = "xyz"[x], nn = side[y] * c + bi[y] * e;
              N[k + x] = nn;
              P[k + x] = last[j + x] + (p[j + x] - last[j + x]) * al + nn * r;
            }
          }
        }
        g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
      };
    }
    R.update(1);
    return R.mesh;
  };
  R.dispose = () => {
    if (R.mesh) {
      R.mesh.removeFromParent();
      R.mesh.geometry.dispose();
    }
  };
  return R;
}

// js/physics/physics_ragdoll.js
import * as THREE3 from "three";
var V = () => new THREE3.Vector3();
var Q = () => new THREE3.Quaternion();
var PARTS = [
  ["pelvis", "hips", "spine", 0.125, 0.17, null, 0.96],
  ["chest", "chest", "neck", 0.135, 0.31, "pelvis", 0.86],
  ["head", "head", null, 0.095, 0.08, "chest", 1],
  ["armL", "armL", "foreL", 0.05, 0.03, "chest", 1.02],
  ["foreL", "foreL", "handL", 0.042, 0.025, "armL", 1.03],
  ["armR", "armR", "foreR", 0.05, 0.03, "chest", 1.02],
  ["foreR", "foreR", "handR", 0.042, 0.025, "armR", 1.03],
  ["thighL", "thighL", "shinL", 0.08, 0.1, "pelvis", 1.02],
  ["shinL", "shinL", "footL", 0.055, 0.065, "thighL", 1.03],
  ["thighR", "thighR", "shinR", 0.08, 0.1, "pelvis", 1.02],
  ["shinR", "shinR", "footR", 0.055, 0.065, "thighR", 1.03]
];
var t1 = V();
var t2 = V();
var t3 = V();
var t4 = V();
var t5 = V();
var q1 = Q();
var q2 = Q();
var m1 = new THREE3.Matrix4();
var ONE = V().set(1, 1, 1);
function makeRagdoll(ctx, S, human, o = {}) {
  const root = human.root, bones = human.bones;
  root.updateWorldMatrix(true, true);
  const wp = (n) => bones[n] ? V().setFromMatrixPosition(bones[n].matrixWorld) : null;
  const scale = V().setFromMatrixScale(root.matrixWorld).x || 1, mass = o.mass ?? 75, parts = [], by = {}, joints = [];
  const hips = wp("hips"), up = wp("chest")?.sub(hips).normalize(), right = wp("thighR") && wp("thighL") ? wp("thighR").sub(wp("thighL")).normalize() : V().set(1, 0, 0);
  if (!hips || !up) return null;
  const fwd = V().crossVectors(up, right).normalize(), total = PARTS.reduce((s, p) => s + p[4], 0);
  for (const [name, a, b, r, share, parent, dens] of PARTS) {
    const A = wp(a);
    if (!A) continue;
    let B = b && wp(b);
    const H = { name, bone: bones[a], pos: V(), quat: Q(), vel: V(), ang: V(), pPos: V(), pQuat: Q(), off: V(), bq: Q(), m: mass * share / total, len: 0, parent: null, pts: [], chain: [], asleep: false };
    if (name === "pelvis") {
      B = A.clone().addScaledVector(right, 0.07 * scale);
      A.addScaledVector(right, -0.07 * scale);
    } else if (name === "chest") {
      const mid = B.clone().sub(A);
      A.addScaledVector(mid, -0.15);
      B = A.clone().addScaledVector(mid, 0.95);
    } else if (name === "head") B = A.clone().add(t1.copy(A).sub(wp("neck") || hips).normalize().multiplyScalar(0.13 * scale));
    else if (name.startsWith("fore")) B.addScaledVector(t1.copy(B).sub(A).normalize(), 0.1 * scale);
    H.len = A.distanceTo(B);
    H.dir = B.clone().sub(A).normalize();
    const R2 = r * scale, c = A.clone().add(B).multiplyScalar(0.5), hh = Math.max(0.01, H.len / 2 - (name === "head" || name === "pelvis" ? 0 : R2 * 0.6)), shapes = [{ t: "capsule", hh, r: R2, q: Q().setFromUnitVectors(t1.set(0, 1, 0), H.dir), vol: 1 }];
    if (name.startsWith("shin")) {
      const f = wp("foot" + name[4]), toe = wp("toe" + name[4]);
      if (f && toe) {
        t2.copy(f).add(toe).multiplyScalar(0.5).sub(c);
        shapes.push({ t: "ball", r: 0.045 * scale, x: t2.x + 0, y: t2.y, z: t2.z, vol: 0.15 });
      }
    }
    H.b = S.addBody({ x: c.x, y: c.y, z: c.z, q: q1.identity(), shapes, mass: H.m, friction: 0.5, bounce: 0.02, lin: 0.1, ang: 2.2 * (o.damp ?? 1), group: "part", ccd: false, iters: 2 });
    H.pos.copy(c);
    H.pPos.copy(c);
    H.off.copy(t1.setFromMatrixPosition(H.bone.matrixWorld)).sub(c);
    H.bone.matrixWorld.decompose(t1, H.bq, t2);
    H.I = H.m * Math.max(0.01, H.len * H.len / 12 + R2 * R2 * 0.4);
    const back = name === "chest" ? -0.045 : name === "pelvis" ? -0.02 : 0, vol = H.m / (dens * 1e3) / 2;
    for (let i = 0; i < 2; i++) {
      const p = V().copy(H.dir).multiplyScalar((i ? 1 : -1) * H.len * 0.3).addScaledVector(fwd, back);
      H.pts.push({ p, vol, r: R2 });
    }
    parts.push(H);
    by[name] = H;
    if (parent && by[parent]) H.parent = by[parent];
  }
  const conj = (h, v) => v.clone().applyQuaternion(h.quat.clone().invert());
  for (const h of parts) {
    const p = h.parent;
    if (!p) continue;
    const at = t3.copy(h.pos).add(h.off).clone();
    if (h.name === "chest") at.copy(wp("chest"));
    if (/^(fore|shin)/.test(h.name)) {
      const want = h.name[0] === "f" ? fwd : fwd.clone().negate(), cur = Math.acos(Math.max(-1, Math.min(1, p.dir.dot(h.dir)))), ax = V().crossVectors(p.dir, cur > 0.2 ? h.dir : want);
      if (ax.lengthSq() < 0.01) ax.copy(right);
      ax.normalize();
      const min = -cur + (cur > 0.2 ? 0.03 : -0.02), max = 2.35 - cur;
      const j = S.hinge(p.b, h.b, at.x, at.y, at.z, ax.x, ax.y, ax.z, min, max);
      joints.push({ j, h, p, hinge: true, soft: !j.hardLimits, ax, min, max });
    } else {
      const sd = h.name.endsWith("L") ? -1 : 1, c = h.name === "chest" || h.name === "head" ? up.clone() : h.name.startsWith("thigh") ? up.clone().multiplyScalar(-0.85).addScaledVector(fwd, 0.5) : right.clone().multiplyScalar(0.75 * sd).addScaledVector(up, -0.45).addScaledVector(fwd, 0.45);
      c.normalize();
      const max = h.name === "chest" ? 0.5 : h.name === "head" ? 0.7 : h.name.startsWith("thigh") ? 1.15 : 1.6, side = V().crossVectors(h.dir, Math.abs(h.dir.y) < 0.9 ? t1.set(0, 1, 0) : t1.set(1, 0, 0)).normalize();
      const lim = Math.max(max, Math.acos(Math.max(-1, Math.min(1, c.dot(h.dir)))) + 0.03), twist = h.name === "chest" ? 0.45 : h.name === "head" ? 0.9 : 1.1;
      joints.push({ j: S.ball(p.b, h.b, at.x, at.y, at.z), h, p, c: conj(p, c), d: h.dir.clone(), side: side.clone(), sideP: side.clone(), max: lim, goal: max, twist });
    }
  }
  for (const h of parts) {
    let b = h.bone.parent;
    while (b && b !== root && !parts.some((p) => p.bone === b)) {
      b.updateMatrix();
      h.chain.unshift(b.quaternion.clone());
      b = b.parent;
    }
    h.from = parts.find((p) => p.bone === b) || null;
    h.world = Q();
  }
  const hipLocal = V().setFromMatrixPosition(bones.hips.matrixWorld).applyMatrix4(m1.copy(root.matrixWorld).invert()), rootQ = root.getWorldQuaternion(Q()), v0 = o.vel;
  if (v0) for (const h of parts) S.setVel(h.b, v0);
  const R = { kind: "ragdoll", human, parts, by, mass, pos: by.pelvis.pos, vel: by.pelvis.vel, quat: by.pelvis.quat, active: true, still: 0, asleep: false, inWater: 0, float: o.float !== false, groove: o.groove !== false, gx: NaN, gz: 0, surface: null, grip: 0.5, rootBase: root.position.clone(), rootRot: root.rotation.y };
  const spin = (j, h, p, x, y, z, over, k) => {
    const rel = (h.ang.x - p.ang.x) * x + (h.ang.y - p.ang.y) * y + (h.ang.z - p.ang.z) * z, want = Math.min(2.5, over * 5), dv = -want - rel;
    if (dv >= 0) return;
    const I = h.I * p.I / (h.I + p.I), f = Math.max(-6, dv * I * k);
    S.twist(h.b, x * f, y * f, z * f);
    S.twist(p.b, -x * f, -y * f, -z * f);
  };
  R.limits = () => {
    for (let i = 0; i < joints.length; i++) {
      const J = joints[i], h = J.h, p = J.p;
      if (J.hinge) {
        if (!J.soft) continue;
        q1.copy(p.quat).invert().multiply(h.quat);
        const a2 = 2 * Math.atan2(q1.x * J.ax.x + q1.y * J.ax.y + q1.z * J.ax.z, q1.w), ang = a2 > Math.PI ? a2 - 2 * Math.PI : a2 < -Math.PI ? a2 + 2 * Math.PI : a2;
        t1.copy(J.ax).applyQuaternion(p.quat);
        if (ang > J.max) spin(J, h, p, t1.x, t1.y, t1.z, ang - J.max, 0.8);
        else if (ang < J.min) spin(J, h, p, -t1.x, -t1.y, -t1.z, J.min - ang, 0.8);
        continue;
      }
      if (J.max > J.goal) J.max = Math.max(J.goal, J.max - 4e-3);
      t1.copy(J.c).applyQuaternion(p.quat);
      t2.copy(J.d).applyQuaternion(h.quat);
      const c = Math.max(-1, Math.min(1, t1.dot(t2))), a = Math.acos(c);
      if (a > J.max) {
        t3.crossVectors(t1, t2);
        const l2 = t3.length();
        if (l2 > 1e-4) {
          t3.multiplyScalar(1 / l2);
          spin(J, h, p, t3.x, t3.y, t3.z, a - J.max, 0.8);
        }
      }
      t3.copy(J.side).applyQuaternion(h.quat);
      t4.copy(J.sideP).applyQuaternion(p.quat);
      t4.addScaledVector(t2, -t4.dot(t2));
      const l = t4.length();
      if (l > 0.2) {
        t4.multiplyScalar(1 / l);
        t5.crossVectors(t4, t3);
        const tw = Math.atan2(t5.dot(t2), t4.dot(t3));
        if (Math.abs(tw) > J.twist) {
          const s = Math.sign(tw);
          spin(J, h, p, t2.x * s, t2.y * s, t2.z * s, Math.abs(tw) - J.twist, 0.8);
        }
      }
    }
  };
  R.pose = (a) => {
    for (let i = 0; i < parts.length; i++) {
      const h = parts[i];
      q1.slerpQuaternions(h.pQuat, h.quat, a);
      h.world.copy(q1).multiply(h.bq);
      const b = h.bone;
      q2.copy(h.from ? h.from.world : rootQ);
      for (let k = 0; k < h.chain.length; k++) q2.multiply(h.chain[k]);
      b.quaternion.copy(q2.invert()).multiply(h.world);
      if (h.name === "pelvis") {
        t1.copy(h.off).applyQuaternion(q1).add(t2.copy(h.pPos).lerp(h.pos, a));
        t3.copy(hipLocal).multiplyScalar(scale).applyQuaternion(rootQ);
        root.position.copy(t1).sub(t3);
        if (root.parent && !root.parent.isScene) root.parent.worldToLocal(root.position);
      }
    }
  };
  R.part = (n) => by[n] || by.pelvis;
  R.nearest = (pt) => {
    let d = 1e9, r = parts[0];
    for (let i = 0; i < parts.length; i++) {
      const e = parts[i].pos.distanceToSquared(pt);
      if (e < d) {
        d = e;
        r = parts[i];
      }
    }
    return r;
  };
  R.grabPoint = (part, out) => {
    const h = R.part(part);
    return out.copy(h.dir).multiplyScalar(h.len * 0.5).applyQuaternion(h.quat).add(h.pos);
  };
  R.energy = () => {
    let e = 0;
    for (const h of parts) e += h.m * (0.5 * h.vel.lengthSq() + 9.81 * h.pos.y) + 0.5 * h.I * h.ang.lengthSq();
    return e;
  };
  R.dispose = () => {
    for (const J of joints) S.removeJoint(J.j);
    for (const h of parts) S.removeBody(h.b);
    joints.length = 0;
    R.active = false;
  };
  return R;
}
function bareHuman() {
  const B = {}, root = new THREE3.Group(), add = (n, p, x, y, z) => {
    const b = new THREE3.Bone();
    b.name = n;
    b.position.set(x, y, z);
    (p ? B[p] : root).add(b);
    B[n] = b;
  };
  add("hips", null, 0, 0.96, 0);
  add("spine", "hips", 0, 0.12, 0);
  add("chest", "spine", 0, 0.18, 0);
  add("neck", "chest", 0, 0.26, 0);
  add("head", "neck", 0, 0.09, -0.01);
  for (const [s, k] of [["L", -1], ["R", 1]]) {
    add("shoulder" + s, "chest", 0.05 * k, 0.2, 0);
    add("arm" + s, "shoulder" + s, 0.13 * k, 0, 0);
    add("fore" + s, "arm" + s, 0.1 * k, -0.26, 0);
    add("hand" + s, "fore" + s, 0.07 * k, -0.24, -0.02);
    add("thigh" + s, "hips", 0.1 * k, -0.04, 0);
    add("shin" + s, "thigh" + s, 0, -0.43, -0.01);
    add("foot" + s, "shin" + s, 0, -0.42, 0.02);
    add("toe" + s, "foot" + s, 0, -0.05, -0.14);
  }
  return { root, bones: B, skinned: [] };
}

// js/physics/physics.js
var RHO = 1025;
var G2 = 9.81;
var V2 = () => new THREE4.Vector3();
var Q2 = () => new THREE4.Quaternion();
var MAXV = 32;
var MAXW = 22;
var t12 = V2();
var t22 = V2();
var t32 = V2();
var q12 = Q2();
var q22 = Q2();
var box = new THREE4.Box3();
var m12 = new THREE4.Matrix4();
function create(ctx) {
  const world = createStaticWorld(ctx), { PLACES, TOP } = ctx.map, bodies = [], dolls = [], doors = [], swings = [], ropes = [], drags = [];
  let S = null, seen = /* @__PURE__ */ new Map(), ver = -1, ground = null, nearWalker = null, alpha = 1, weak = false;
  world.addHole(0, 0, 0, 0, 3.72, TOP + 0.6);
  world.addHole(PLACES.throat[0], PLACES.throat[1] - 1, -1, -3, 2.1, 4.2);
  world.addHole(PLACES.hole[0], PLACES.hole[1], PLACES.hole[0], PLACES.hole[1], 0.8, TOP);
  const hitEvent = { h: null, speed: 0 }, FR = { sand: 0.75, shell: 0.6, grass: 0.55, rock: 0.45, wood: 0.5, stone: 0.5, metal: 0.35, iron: 0.35, water: 0.2 };
  function syncStatic() {
    if (ver === world.version) return;
    ver = world.version;
    for (const [it, c] of seen) if (!it.on) {
      if (c) S.removeFixed(c);
      seen.delete(it);
    }
    for (const it of world.items) if (!it.moving && !seen.has(it)) seen.set(it, it.solid === false ? null : it.kind === "mesh" ? S.fixedMesh(it.pos, it.idx, it.friction ?? FR[it.surface]) : S.fixedBox(it.p, it.h, it.yaw || 0, it.friction ?? FR[it.surface]));
  }
  function buildGround() {
    const g = world.grid(), cellar = ctx.sys.tower && world.items.some((i) => i.on && !i.moving && i.box[1] < TOP - 3 && Math.hypot(i.box[0] + i.box[3], i.box[2] + i.box[5]) < 8);
    ground = S.terrain(g, (x, z) => cellar && Math.hypot(x, z) < 3.4);
  }
  function sizeOf(obj) {
    obj.updateWorldMatrix(true, true);
    box.setFromObject(obj);
    const s = box.getSize(V2()), c = box.getCenter(V2());
    return { s, c: c.sub(obj.getWorldPosition(t12)).applyQuaternion(obj.getWorldQuaternion(q12).invert()) };
  }
  function shapesOf(obj, o) {
    let size = o.size, c = o.center || [0, 0, 0];
    const kind = o.shape || "box";
    if (typeof size === "number") size = [size];
    if (size?.isVector3) size = [size.x, size.y, size.z];
    if (!size && obj) {
      const b = sizeOf(obj);
      size = kind === "ball" ? [Math.max(b.s.x, b.s.y, b.s.z) / 2] : kind === "box" || kind === "hull" ? [b.s.x, b.s.y, b.s.z] : [Math.max(b.s.x, b.s.z) / 2, b.s.y];
      if (!o.center) c = [b.c.x, b.c.y, b.c.z];
    }
    size = size || [0.2, 0.2, 0.2];
    const at = { x: c[0], y: c[1], z: c[2] };
    if (kind === "ball") return { h: [size[0], size[0], size[0]], list: [{ t: "ball", r: size[0], vol: 4.19 * size[0] ** 3, ...at }], c };
    if (kind === "capsule") return { h: [size[0], size[1] / 2, size[0]], list: [{ t: "capsule", r: size[0], hh: Math.max(0.01, size[1] / 2 - size[0]), vol: 3.14 * size[0] ** 2 * size[1], ...at }], c };
    if (kind === "cylinder") return { h: [size[0], size[1] / 2, size[0]], list: [{ t: "cylinder", r: size[0], hh: size[1] / 2, vol: 3.14 * size[0] ** 2 * size[1], ...at }], c };
    const h = [Math.max(6e-3, size[0] / 2), Math.max(6e-3, size[1] / 2), Math.max(6e-3, size[2] / 2)];
    if (kind === "hull" && obj) {
      const pts = [];
      obj.updateWorldMatrix(true, true);
      const inv = obj.matrixWorld.clone().invert(), ws = obj.getWorldScale(V2());
      obj.traverse((k) => {
        const p = k.geometry?.attributes.position;
        if (!p) return;
        m12.multiplyMatrices(inv, k.matrixWorld);
        const st = Math.max(1, Math.floor(p.count / 120));
        for (let i = 0; i < p.count; i += st) {
          t12.fromBufferAttribute(p, i).applyMatrix4(m12).multiply(ws);
          pts.push(t12.x, t12.y, t12.z);
        }
      });
      if (pts.length >= 12) return { h, list: [{ t: "hull", pts: new Float32Array(pts), ex: h[0], ey: h[1], ez: h[2], vol: h[0] * h[1] * h[2] * 5 }], c };
    }
    return { h, list: [{ t: "box", hx: h[0], hy: h[1], hz: h[2], vol: 8 * h[0] * h[1] * h[2], ...at }], c };
  }
  function addBody(obj, o = {}) {
    const sh = shapesOf(obj, o), mass = o.mass ?? 1, h = { kind: "prop", obj: obj || null, mass, opts: o, pos: V2(), quat: Q2(), vel: V2(), ang: V2(), pPos: V2(), pQuat: Q2(), round: !!o.shape && /ball|caps|cyl/.test(o.shape), active: true, asleep: false, still: 0, inWater: 0, pts: null, vol: 0, moving: null, onHit: o.onHit || null, kin: !!o.kinematic, half: sh.h, c: V2().fromArray(sh.c), lastV: 0 };
    if (obj) {
      obj.updateWorldMatrix(true, false);
      obj.matrixWorld.decompose(h.pos, h.quat, t12);
    }
    if (o.pos) h.pos.copy(o.pos);
    if (o.quat) h.quat.copy(o.quat);
    h.pPos.copy(h.pos);
    h.pQuat.copy(h.quat);
    h.start = { p: h.pos.clone(), q: h.quat.clone() };
    const small = Math.min(...sh.h) < 0.06;
    h.b = S.addBody({ x: h.pos.x, y: h.pos.y, z: h.pos.z, q: h.quat, shapes: sh.list, mass, friction: o.friction ?? 0.55, bounce: o.bounce ?? 0.12, lin: o.linDamp ?? 0.04, ang: o.angDamp ?? 0.3, ccd: small || o.ccd, kin: h.kin, group: h.kin ? "mover" : "prop" });
    if (o.float) {
      h.vol = typeof o.float === "number" ? o.float : sh.list[0].vol;
      h.pts = [];
      for (let i = 0; i < 8; i++) h.pts.push(V2().set((i & 1 ? 1 : -1) * sh.h[0] * 0.6, (i & 2 ? 1 : -1) * sh.h[1] * 0.6, (i & 4 ? 1 : -1) * sh.h[2] * 0.6).add(h.c));
      h.cell = Math.max(0.02, Math.min(...sh.h) * 0.45);
    }
    if (o.block) h.moving = world.addMoving(sh.h[0], sh.h[1], sh.h[2], { surface: o.surface || "wood" });
    if (o.asleep) {
      S.sleep(h.b);
      h.asleep = true;
    }
    place(h);
    bodies.push(h);
    return h;
  }
  function place(h) {
    if (h.moving) {
      t12.copy(h.c).applyQuaternion(h.quat).add(h.pos);
      world.setBox(h.moving, t12.x, t12.y, t12.z, h.quat.x, h.quat.y, h.quat.z, h.quat.w);
    }
  }
  function write(h, p, q) {
    const o = h.obj;
    if (!o) return;
    if (o.parent && !o.parent.isScene) {
      o.position.copy(p);
      o.parent.worldToLocal(o.position);
      o.parent.getWorldQuaternion(q22);
      o.quaternion.copy(q22.invert()).multiply(q);
    } else {
      o.position.copy(p);
      o.quaternion.copy(q);
    }
  }
  function removeBody(h) {
    if (!h) return;
    if (h.kind === "ragdoll") {
      const i2 = dolls.indexOf(h);
      if (i2 >= 0) {
        dolls.splice(i2, 1);
        for (let k = drags.length - 1; k >= 0; k--) if (drags[k].h === h) drags.splice(k, 1);
        h.dispose();
      }
      return;
    }
    const i = bodies.indexOf(h);
    if (i < 0) return;
    bodies.splice(i, 1);
    S.removeBody(h.b);
    if (h.moving) world.remove(h.moving);
    h.active = false;
  }
  function waterAt(x, z, y = 0) {
    if (x * x + z * z < 16 && y > 2) {
      const f = ctx.state.flood;
      return f.on ? TOP + f.y : -99;
    }
    const o = ctx.sys.ocean;
    return o?.height ? o.height(x, z) : ctx.state.tide.level;
  }
  function windAt(p, out) {
    const w = ctx.state.weather;
    if (w.vx !== void 0) {
      out.x = w.vx;
      out.z = w.vz;
    } else {
      const s = w.wind * (1 + w.gust * 0.5);
      out.x = Math.sin(w.windDir) * s;
      out.z = -Math.cos(w.windDir) * s;
    }
    out.y = 0;
    return p.x * p.x + p.z * p.z < (p.y > TOP + 21 ? 7.4 : 13.5) && p.y > 2 && p.y < TOP + 26 ? 0 : 1;
  }
  function floatPoint(h, b, v, w, lx, ly, lz, vol, cell, mass, drag2) {
    t12.set(lx, ly, lz).applyQuaternion(h.quat);
    const px = h.pos.x + t12.x, py = h.pos.y + t12.y, pz = h.pos.z + t12.z, s = waterAt(px, pz, py), sub = Math.min(1, Math.max(0, (s - py) / (2 * cell) + 0.5));
    if (sub <= 0) return 0;
    const vx = v.x + w.y * t12.z - w.z * t12.y, vy = v.y + w.z * t12.x - w.x * t12.z, vz = v.z + w.x * t12.y - w.y * t12.x, sp = Math.sqrt(vx * vx + vy * vy + vz * vz), k = Math.min(0.45 * mass * 60, (drag2 * 14 + drag2 * 420 * sp) * Math.pow(vol, 0.667)) * sub / 60;
    S.impulse(b, -vx * k, RHO * G2 * vol * sub / 60 - vy * k, -vz * k, px, py, pz);
    return sub;
  }
  function drag(h, part = "foreR") {
    const d = { h, part, target: V2(), on: true, stretch: 0, grip: V2(), force: V2(), max: 620, release() {
      const i = drags.indexOf(d);
      if (i >= 0) drags.splice(i, 1);
      d.on = false;
    } };
    if (h.grabPoint) h.grabPoint(part, d.target);
    else d.target.copy(h.pos);
    drags.push(d);
    return d;
  }
  function pull(d) {
    const h = d.h, p = h.kind === "ragdoll" ? h.part(d.part) : h;
    if (h.kind === "ragdoll") h.grabPoint(d.part, d.grip);
    else d.grip.copy(h.pos);
    const m = p.m || p.mass;
    t12.copy(d.target).sub(d.grip);
    d.stretch = t12.length();
    if (d.stretch > 2.2) {
      d.release();
      return;
    }
    t22.copy(t12).multiplyScalar(1500);
    if (t22.length() > d.max) t22.setLength(d.max);
    d.force.copy(t22);
    const c = Math.min(140, m * 26);
    t32.copy(t22).multiplyScalar(h.kind === "ragdoll" ? 0.5 : 1).addScaledVector(p.vel, -c).multiplyScalar(1 / 60);
    S.impulse(p.b, t32.x, t32.y, t32.z, d.grip.x, d.grip.y, d.grip.z);
    if (h.kind === "ragdoll") {
      if (p.parent) S.push(p.parent.b, t22.x * 0.3 / 60, t22.y * 0.3 / 60, t22.z * 0.3 / 60);
      const ch = h.by.chest;
      S.push(ch.b, t22.x * 0.2 / 60, t22.y * 0.1 / 60, t22.z * 0.2 / 60);
      rouse(h);
    }
  }
  function rouse(R) {
    if (R.asleep) for (let i = 0; i < R.parts.length; i++) S.wake(R.parts[i].b);
    R.asleep = false;
    R.still = 0;
  }
  function clampSpeed(h, b) {
    let c = false;
    if (h.vel.lengthSq() > MAXV * MAXV) {
      h.vel.setLength(MAXV);
      c = true;
    }
    if (h.ang.lengthSq() > MAXW * MAXW) {
      h.ang.setLength(MAXW);
      c = true;
    }
    if (!(h.pos.y > -60)) {
      h.vel.set(0, 0, 0);
      h.pos.y = -59;
      S.setPose(b, h.pos);
      c = true;
    }
    if (c) S.setVel(b, h.vel, h.ang);
  }
  function rest(h, v2, w2, dt) {
    if (v2 < 45e-4 && w2 < 0.03) return (h.still += dt) > 1;
    h.still = 0;
    return false;
  }
  function caughtInside(h) {
    t12.copy(h.pos).sub(h.pPos);
    const d = t12.length();
    if (d < 4e-3 || d > 1.5) return;
    t12.multiplyScalar(1 / d);
    let ok = false;
    if (world.cast(h.pPos.x, h.pPos.y, h.pPos.z, t12.x, t12.y, t12.z, d, false, h.moving) && !world.hit.item.moving && world.hit.item.solid !== false) {
      const w = world.hit, r = Math.min(h.half[0], h.half[1], h.half[2]) * 0.8;
      h.pos.copy(h.pPos).addScaledVector(t12, w.t).add(t22.set(w.nx * r, w.ny * r, w.nz * r));
      t22.set(w.nx, w.ny, w.nz);
      ok = true;
    } else if (h.pos.y < 9) {
      const g = world.terrain(h.pos.x, h.pos.z);
      if (h.pos.y < g - 0.05 && h.pPos.y > g - 0.6 && !world.inHole(h.pos.x, h.pos.y, h.pos.z)) {
        h.pos.y = g + Math.min(h.half[0], h.half[1], h.half[2]);
        t22.set(0, 1, 0);
        ok = true;
      }
    }
    if (ok) {
      const n = h.vel.dot(t22);
      if (n < 0) h.vel.addScaledVector(t22, -n);
      h.vel.multiplyScalar(0.8);
      S.setPose(h.b, h.pos);
      S.setVel(h.b, h.vel, h.ang);
      api.saved++;
    }
  }
  function stepProp(h, dt) {
    if (!h.active) return;
    if (h.kin) {
      h.pPos.copy(h.pos);
      h.pQuat.copy(h.quat);
      if (h.obj) {
        h.obj.updateWorldMatrix(true, false);
        h.obj.matrixWorld.decompose(h.pos, h.quat, t12);
        S.kinTo(h.b, h.pos, h.quat);
        place(h);
      }
      return;
    }
    h.pPos.copy(h.pos);
    h.pQuat.copy(h.quat);
    if (h.asleep) {
      if (S.asleep(h.b)) {
        if (!h.pts || h.pos.y > waterAt(h.pos.x, h.pos.z, h.pos.y) + 1) return;
        S.wake(h.b);
      }
      h.asleep = false;
      h.still = 0;
    }
    const v = h.vel.length();
    S.read(h.b, h);
    clampSpeed(h, h.b);
    let now = h.vel.length();
    if (now > v + 3.5 && !h.kicked) {
      h.vel.multiplyScalar((v + 1) / now);
      now = v + 1;
      S.setVel(h.b, h.vel, h.ang);
    }
    h.kicked = false;
    const dv = v - now;
    if (dv > 1.1 && h.inWater < 0.5) {
      h.onHit?.(dv);
      hitEvent.h = h;
      hitEvent.speed = dv;
      ctx.bus.emit("prop:hit", hitEvent);
    }
    if (!h.pts || h.inWater < 0.5) caughtInside(h);
    if (h.pts && h.pos.y < 9) {
      let s = 0;
      for (let i = 0; i < 8; i++) {
        const p = h.pts[i];
        s += floatPoint(h, h.b, h.vel, h.ang, p.x, p.y, p.z, h.vol / 8, h.cell, h.mass / 8, 0.5);
      }
      h.inWater = s / 8;
    }
    if ((h.round || weak) && h.inWater < 0.05 && Math.abs(h.vel.y) < 0.06) {
      const s = h.vel.length(), w = h.ang.length();
      if (s + w > 2e-3) {
        const k = Math.max(0, 1 - (weak && !h.round ? 2.5 : weak ? 1.8 : 0.9) * dt / Math.max(s, w * 0.1, 0.01));
        S.setVel(h.b, h.vel.multiplyScalar(k), h.ang.multiplyScalar(k));
      }
    }
    if (h.inWater < 0.05 && rest(h, h.vel.lengthSq(), h.ang.lengthSq(), dt)) {
      S.sleep(h.b);
      h.asleep = true;
      h.vel.set(0, 0, 0);
      h.ang.set(0, 0, 0);
    }
    place(h);
    write(h, h.pos, h.quat);
  }
  function stepDoll(R, dt) {
    if (!R.active) return;
    const P = R.parts;
    let v2 = 0, w2 = 0, wet = 0;
    if (R.asleep) {
      let up = false;
      for (let i = 0; i < P.length; i++) if (!S.asleep(P[i].b)) {
        up = true;
        break;
      }
      if (!up && R.float && R.pos.y < waterAt(R.pos.x, R.pos.z, R.pos.y) + 0.1) up = true;
      if (!up) {
        for (let i = 0; i < P.length; i++) {
          P[i].pPos.copy(P[i].pos);
          P[i].pQuat.copy(P[i].quat);
        }
        return;
      }
      R.asleep = false;
      R.still = 0;
      for (let i = 0; i < P.length; i++) S.wake(P[i].b);
    }
    for (let i = 0; i < P.length; i++) {
      const h = P[i];
      h.pPos.copy(h.pos);
      h.pQuat.copy(h.quat);
      S.read(h.b, h);
      clampSpeed(h, h.b);
      v2 = Math.max(v2, h.vel.lengthSq());
      w2 = Math.max(w2, h.ang.lengthSq());
      if (R.float && h.pos.y < 9) for (let k = 0; k < 2; k++) {
        const q = h.pts[k];
        wet += floatPoint(h, h.b, h.vel, h.ang, q.p.x, q.p.y, q.p.z, q.vol, q.r, h.m / 2, 0.8);
      }
    }
    R.inWater = wet / (P.length * 2);
    R.limits();
    const pel = R.by.pelvis;
    if (v2 > 0.01) {
      const hit = world.foot(pel.pos.x, pel.pos.z, pel.pos.y - 0.1), s = hit ? hit.surface : null;
      if (s !== R.surface) {
        R.surface = s;
        const f = (FR[s] ?? 0.5) * (s === "rock" || s === "wood" || s === "stone" ? 1 - 0.35 * (ctx.state.weather.wet || 0) : 1);
        R.grip = f;
        for (let i = 0; i < P.length; i++) S.setFriction(P[i].b, f);
      }
      if (R.groove && s === "sand" && pel.pos.y - hit.y < 0.32) {
        if (R.gx !== R.gx) {
          R.gx = pel.pos.x;
          R.gz = pel.pos.z;
        }
        const d = Math.hypot(pel.pos.x - R.gx, pel.pos.z - R.gz);
        if (d > 0.16) {
          if (d < 1) ctx.sys.sand?.groove?.(R.gx, R.gz, pel.pos.x, pel.pos.z, 0.34, 0.045);
          R.gx = pel.pos.x;
          R.gz = pel.pos.z;
        }
      } else R.gx = NaN;
      const w = nearWalker;
      if (w) for (let i = 0; i < P.length; i++) {
        const h = P[i], dx = h.pos.x - w.x, dz = h.pos.z - w.z, d = Math.hypot(dx, dz);
        if (d < 0.36 && d > 0.01 && Math.abs(h.pos.y - w.y - 0.4) < 0.6) {
          const f = (0.36 - d) * 260 / 60;
          S.push(h.b, dx / d * f, 0, dz / d * f);
        }
      }
    }
    if (R.inWater < 0.03 && rest(R, v2 * 0.3, w2 * 0.05, dt)) {
      R.asleep = true;
      for (let i = 0; i < P.length; i++) {
        S.sleep(P[i].b);
        P[i].vel.set(0, 0, 0);
        P[i].ang.set(0, 0, 0);
      }
    }
    if (!ctx.renderer) R.pose(1);
  }
  const walker = { b: null, p: V2(), on: false };
  const api = {
    world,
    STEP_UP,
    MAX_SLOPE,
    saved: 0,
    get engine() {
      return S?.name;
    },
    async init() {
      try {
        if (ctx.flags.nowasm) throw new Error("asked to do without WASM");
        S = await (await import("./physics_rapier.js")).createRapier();
      } catch (e) {
        console.info("[physics] Rapier did not start, using cannon-es:", e?.message || e);
        S = await (await import("./physics_cannon.js")).createCannon();
      }
      weak = S.name === "cannon";
      walker.b = S.addBody({ x: 0, y: -50, z: 0, q: q12.identity(), shapes: [{ t: "capsule", r: 0.26, hh: 0.5, vol: 1 }], mass: 80, kin: true, group: "mover" });
    },
    addStatic(m, o) {
      const it = world.addMesh(m, o);
      if (it && o) {
        it.solid = o.solid;
        it.friction = o.friction;
      }
      return it;
    },
    addStaticBox(cx, cy, cz, hx, hy, hz, yaw = 0, o) {
      if (yaw && typeof yaw === "object") {
        o = yaw;
        yaw = 0;
      }
      const it = world.addBox(cx, cy, cz, hx, hy, hz, yaw, o);
      if (o) {
        it.solid = o.solid;
        it.friction = o.friction;
      }
      return it;
    },
    removeStatic: world.remove,
    moveCapsule: world.moveCapsule,
    ray: world.ray,
    foot: world.foot,
    groundAt: world.groundAt,
    terrain: world.terrain,
    overlap: world.overlap,
    addHole: world.addHole,
    waterAt,
    windAt,
    addBody,
    removeBody,
    drag,
    ragdoll(human, o) {
      const R = makeRagdoll(ctx, S, human, o);
      if (R) {
        R.stop = () => removeBody(R);
        dolls.push(R);
        for (const h of R.parts) S.read(h.b, h);
        if (o?.impulse) api.impulse(R, o.impulse, o.point || R.by.chest.pos);
      }
      return R;
    },
    bareHuman,
    impulse(h, v, pt) {
      if (!h) return;
      if (h.kind === "ragdoll") {
        const p = pt ? h.nearest(pt) : h.by.chest;
        rouse(h);
        const a = pt || p.pos, m = v.length(), k = m > p.m * 9 ? p.m * 9 / m : 1;
        S.impulse(p.b, v.x * k, v.y * k, v.z * k, a.x, a.y, a.z);
        if (k < 1) S.push(h.by.chest.b, v.x * (1 - k), v.y * (1 - k), v.z * (1 - k));
      } else {
        h.asleep = false;
        h.still = 0;
        h.kicked = true;
        const a = pt || h.pos;
        S.impulse(h.b, v.x, v.y, v.z, a.x, a.y, a.z);
      }
    },
    setVelocity(h, v, w) {
      if (h.kind === "ragdoll") {
        rouse(h);
        for (const p of h.parts) S.setVel(p.b, v, w);
      } else {
        S.setVel(h.b, v, w);
        h.vel.copy(v);
        h.asleep = false;
        h.kicked = true;
      }
    },
    setPose(h, p, q) {
      if (h.kind === "ragdoll") {
        t12.copy(p).sub(h.pos);
        for (const k of h.parts) {
          k.pos.add(t12);
          k.pPos.copy(k.pos);
          S.setPose(k.b, k.pos);
        }
        h.gx = NaN;
      } else {
        h.pos.copy(p);
        h.pPos.copy(p);
        if (q) {
          h.quat.copy(q);
          h.pQuat.copy(q);
        }
        S.setPose(h.b, h.pos, h.quat);
        place(h);
        write(h, h.pos, h.quat);
      }
      h.asleep = false;
      h.still = 0;
    },
    setActive(h, on) {
      if (!h || h.active === on) return;
      h.active = on;
      if (h.kind === "ragdoll") for (const p of h.parts) S.enable(p.b, on);
      else {
        S.enable(h.b, on);
        if (h.moving) h.moving.walk = on;
      }
    },
    door(obj, o) {
      const d = makeDoor(ctx, obj, o);
      d.box = world.addMoving(d.w / 2, d.h / 2, d.t / 2, { surface: "wood" });
      d.kin = S.addBody({ x: d.pos.x, y: d.pos.y, z: d.pos.z, q: d.quat, shapes: [{ t: "box", hx: d.w / 2, hy: d.h / 2, hz: d.t / 2, vol: 1 }], mass: d.mass, kin: true, group: "mover" });
      d.box.door = d;
      doors.push(d);
      world.setBox(d.box, d.pos.x, d.pos.y, d.pos.z, d.quat.x, d.quat.y, d.quat.z, d.quat.w);
      return d;
    },
    pendulum(o) {
      const p = makePendulum(ctx, o);
      swings.push(p);
      return p;
    },
    rope(o) {
      const r = makeRope(ctx, o);
      ropes.push(r);
      return r;
    },
    drop(x) {
      let a = swings.indexOf(x);
      if (a >= 0) swings.splice(a, 1);
      a = ropes.indexOf(x);
      if (a >= 0) {
        ropes.splice(a, 1);
        x.dispose();
      }
      a = doors.indexOf(x);
      if (a >= 0) {
        doors.splice(a, 1);
        world.remove(x.box);
        S.removeBody(x.kin);
      }
    },
    setWalker(p) {
      nearWalker = p;
    },
    // the player: props move out of his way
    pushed(out, sx, sz) {
      const d = out.hitMoving?.door;
      if (d && !d.latched && !d.barred) {
        t12.set(0, 0, 1).applyQuaternion(d.quat);
        const n = out.pushX * t12.x + out.pushZ * t12.z, f = Math.max(0, out.pushX * sx + out.pushZ * sz) * 90;
        d.load += -n * f * d.w * 0.8 * d.signDir;
      }
    },
    // leaning on a loose door swings it
    stats: () => ({ engine: S?.name, statics: world.items.length, tris: world.items.reduce((s, i) => s + (i.tris || 12), 0), props: bodies.length, awake: bodies.filter((b) => !b.asleep).length, dolls: dolls.length, dollsAwake: dolls.filter((d) => !d.asleep).length }),
    get bodies() {
      return bodies;
    },
    get dolls() {
      return dolls;
    },
    fixed(dt) {
      if (!S) return;
      syncStatic();
      const moving = bodies.length + dolls.length;
      if (!ground && moving) buildGround();
      for (let i = 0; i < doors.length; i++) {
        const d = doors[i];
        d.fixed(dt);
        world.setBox(d.box, d.pos.x, d.pos.y, d.pos.z, d.quat.x, d.quat.y, d.quat.z, d.quat.w);
        S.kinTo(d.kin, d.pos, d.quat);
      }
      for (let i = 0; i < swings.length; i++) swings[i].fixed(dt);
      for (let i = 0; i < ropes.length; i++) ropes[i].fixed(dt);
      if (!moving) return;
      if (nearWalker) {
        walker.p.copy(nearWalker);
        walker.p.y += 0.95;
        S.kinTo(walker.b, walker.p);
      }
      for (let i = drags.length - 1; i >= 0; i--) pull(drags[i]);
      let awake = false;
      for (let i = 0; i < bodies.length; i++) {
        stepProp(bodies[i], dt);
        if (!bodies[i].asleep) awake = true;
      }
      for (let i = 0; i < dolls.length; i++) {
        stepDoll(dolls[i], dt);
        if (!dolls[i].asleep) awake = true;
      }
      if (awake || nearWalker) S.step();
    },
    update() {
      alpha = ctx.alpha ?? 1;
      if (ctx.flags.manual) alpha = 1;
      for (let i = 0; i < bodies.length; i++) {
        const h = bodies[i];
        if (!h.active || h.asleep || h.kin) continue;
        write(h, t12.copy(h.pPos).lerp(h.pos, alpha), q12.slerpQuaternions(h.pQuat, h.quat, alpha));
      }
      for (let i = 0; i < dolls.length; i++) {
        const R = dolls[i];
        if (!R.active) continue;
        if (R.asleep) {
          if (!R.posed) {
            R.pose(1);
            R.posed = true;
          }
        } else {
          R.pose(alpha);
          R.posed = false;
        }
      }
      for (let i = 0; i < doors.length; i++) doors[i].update(alpha);
      for (let i = 0; i < swings.length; i++) swings[i].update(alpha);
      for (let i = 0; i < ropes.length; i++) ropes[i].update?.(alpha);
    },
    reset() {
      for (const d of doors) d.reset();
      for (const r of ropes) r.reset();
      for (const h of bodies) if (!h.kin) {
        api.setPose(h, h.start.p, h.start.q);
        S.setVel(h.b, t12.set(0, 0, 0), t12);
      }
      for (let i = dolls.length - 1; i >= 0; i--) if (!dolls[i].keep) removeBody(dolls[i]);
      drags.length = 0;
    }
  };
  return api;
}
export {
  create as default
};
