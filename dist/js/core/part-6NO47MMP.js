// js/world/places-kit.js
import * as THREE from "three";
var M = new THREE.Matrix4();
var N = new THREE.Matrix3();
var Q = new THREE.Quaternion();
var E = new THREE.Euler();
var P = new THREE.Vector3();
var S = new THREE.Vector3(1, 1, 1);
var v = new THREE.Vector3();
var n = new THREE.Vector3();
var C = new THREE.Color();
var seed = 11;
var rnd = (a = 0, b = 1) => {
  seed = seed * 16807 % 2147483647;
  return a + (b - a) * seed / 2147483647;
};
var Kit = class {
  constructor(ctx, group) {
    this.ctx = ctx;
    this.g = group;
    this.parts = /* @__PURE__ */ new Map();
    this.base = new THREE.Matrix4();
    this.yaw = 0;
    this.o = new THREE.Vector3();
    this.solids = [];
  }
  frame(x, y, z, yaw = 0) {
    this.o.set(x, y, z);
    this.yaw = yaw;
    this.base.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, -yaw, 0)), S.set(1, 1, 1));
    return this;
  }
  world(x, y, z, out = new THREE.Vector3()) {
    return out.set(x, y, z).applyMatrix4(this.base);
  }
  part(mat) {
    let p = this.parts.get(mat);
    if (!p) this.parts.set(mat, p = { pos: [], nor: [], uv: [], col: [], idx: [] });
    return p;
  }
  // put any geometry in, moved, turned, tinted. wear darkens low parts; uv scale in repeats per metre
  geo(geo, mat, { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], tint = 16777215, vary = 0.12, uvs = null, dark = 0 } = {}) {
    if (!this.ctx.renderer) return this;
    const p = this.part(mat), b = p.pos.length / 3, a = geo.attributes, k = rnd(1 - vary, 1 + vary * 0.4);
    M.compose(P.set(...at), Q.setFromEuler(E.set(...rot)), S.set(...scale)).premultiply(this.base);
    N.getNormalMatrix(M);
    C.set(tint);
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i);
      const ly = v.y;
      v.applyMatrix4(M);
      n.fromBufferAttribute(a.normal, i).applyMatrix3(N).normalize();
      p.pos.push(v.x, v.y, v.z);
      p.nor.push(n.x, n.y, n.z);
      p.uv.push(a.uv ? a.uv.getX(i) * (uvs?.[0] ?? 1) : 0, a.uv ? a.uv.getY(i) * (uvs?.[1] ?? 1) : 0);
      const c = a.color, d = k * (1 - dark * Math.max(0, Math.min(1, 0.5 - ly)));
      c ? p.col.push(C.r * d * c.getX(i), C.g * d * c.getY(i), C.b * d * c.getZ(i)) : p.col.push(C.r * d, C.g * d, C.b * d);
    }
    const I = geo.index;
    if (I) for (let i = 0; i < I.count; i++) p.idx.push(b + I.getX(i));
    else for (let i = 0; i < a.position.count; i++) p.idx.push(b + i);
    return this;
  }
  // a piece of timber or iron with worn edges. size in metres, grain along the longest side
  box(mat, at, size, o = {}) {
    return this.ctx.renderer ? this.geo(chamfer(size[0], size[1], size[2], o.ch ?? Math.min(0.012, Math.min(...size) * 0.22), o.tile ?? 1), mat, { at, ...o }) : this;
  }
  cyl(mat, at, r, h, o = {}) {
    if (!this.ctx.renderer) return this;
    const g = new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg ?? 14, o.rings ?? 1, !!o.open);
    return this.geo(g, mat, { at, uvs: [Math.max(1, Math.round(6.28 * r * (o.tile ?? 1))), h * (o.tile ?? 1)], ...o });
  }
  pipe(mat, pts, r, o = {}) {
    if (!this.ctx.renderer) return this;
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), !!o.closed, "catmullrom", o.tension ?? 0.2), L = c.getLength();
    return this.geo(new THREE.TubeGeometry(c, o.seg ?? Math.max(4, Math.ceil(L / (o.step ?? 0.12))), r, o.sides ?? 8, !!o.closed), mat, { uvs: [L * (o.tile ?? 2), 1], ...o });
  }
  lathe(mat, at, prof, o = {}) {
    if (!this.ctx.renderer) return this;
    return this.geo(new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(...p)), o.seg ?? 20), mat, { at, uvs: [2, 1], ...o });
  }
  // corrugated iron, w along x, h up, with dents. Stands at z = 0 facing +z
  sheet(mat, at, w, h, o = {}) {
    if (!this.ctx.renderer) return this;
    const pitch = 0.085, nx = Math.ceil(w / pitch * 4), ny = Math.max(2, Math.ceil(h / 0.5)), g = new THREE.PlaneGeometry(w, h, nx, ny), a = g.attributes.position, d = rnd(0, 9);
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), y = a.getY(i);
      a.setZ(i, Math.sin(x / pitch * 6.283) * 0.011 + Math.sin(x * 1.3 + d) * Math.sin(y * 1.7 + d * 2) * 0.018);
    }
    g.computeVertexNormals();
    const col = new Float32Array(a.count * 3), R = o.rust ?? 0.55;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), y = a.getY(i) / h + 0.5, n1 = Math.sin(x * 2.1 + d) * Math.sin(y * 3.1 + d * 1.7) + 0.6 * Math.sin(x * 5.3 + d * 3 + y * 2) + 0.4 * Math.sin(x * 13 + Math.sin(y * 9 + d)), streak = Math.pow(Math.max(0, Math.sin(x * 9.7 + d * 2) * Math.sin(x * 4.1 + d)), 2) * (1.1 - y * 0.5), q = Math.max(0, Math.min(1, R + n1 * 0.34 + streak * 0.7 + Math.max(0, 0.28 - y) * 2.2 - 0.22)), k = 0.72 + 0.28 * Math.min(1, y * 2.4);
      col[i * 3] = k * (1 + (0.72 - 1) * q);
      col[i * 3 + 1] = k * (1 + (0.36 - 1) * q);
      col[i * 3 + 2] = k * (1 + (0.24 - 1) * q);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return this.geo(g, mat, { at, uvs: [w, h], ...o });
  }
  // rubble or brick walling: a run of uneven stones, each its own block. Along x, h high, t thick
  wall(mat, at, w, h, t, o = {}) {
    if (!this.ctx.renderer) return this;
    const course = o.course ?? 0.24;
    for (let y = 0, r = 0; y < h - 0.02; r++) {
      const ch = Math.min(h - y, course * rnd(0.8, 1.2));
      for (let x = -w / 2 - (r % 2 ? 0.18 : 0); x < w / 2 - 0.02; ) {
        const sw = Math.min(w / 2 - x, rnd(0.24, 0.58));
        if (sw > 0.07 && x + sw > -w / 2 + 0.03 && !(o.hole && o.hole(x + sw / 2, y + ch / 2))) this.box(mat, [at[0] + x + sw / 2, at[1] + y + ch / 2, at[2] + rnd(-0.02, 0.02)], [sw - 0.014, ch - 0.012, t * rnd(0.9, 1.06)], { tint: o.tint, vary: 0.3, ch: 0.03, rot: [0, rnd(-0.03, 0.03), rnd(-0.012, 0.012)], tile: 0.7 });
        x += sw;
      }
      y += ch;
    }
    return this;
  }
  // a clinker boat, bow at -z. Returns nothing; overlapping strakes inside and out
  hull(mat, L, B, D, o = {}) {
    if (!this.ctx.renderer) return this;
    const NS = 22, NK = o.strakes ?? 7, sec = (t) => {
      const f = Math.pow(Math.sin(Math.min(1, (1 - t) * 1.25 + 0.02) * Math.PI / 2), 0.8) * (t < 0.12 ? 0.78 + t * 1.8 : 1);
      return { b: B / 2 * f + 0.01, k: -D * (1 - 0.25 * Math.pow(Math.max(0, t - 0.7) / 0.3, 2)) + 0, s: 0.1 + 0.32 * t * t, z: L / 2 - t * L - 0.25 * Math.pow(Math.max(0, t - 0.85) / 0.15, 2) * 0 };
    };
    const pt = (t, u, off) => {
      const q2 = sec(t), a2 = u * Math.PI / 2, c = Math.pow(Math.sin(a2), 0.72), y = q2.k + (q2.s - q2.k) * (1 - Math.pow(Math.cos(a2), 1.15));
      return [q2.b * c + off * c, y, q2.z];
    };
    for (const sd of [1, -1]) for (const inn of [0, 1]) for (let i = 0; i < NK; i++) {
      const g = new THREE.BufferGeometry(), p = [], uv = [], ix = [];
      for (let j = 0; j <= NS; j++) {
        const t = j / NS;
        for (const [u, off] of [[i / NK, inn ? -6e-3 : 0.016], [(i + 1) / NK + 0.02, inn ? -0.02 : 2e-3]]) {
          const q2 = pt(t, Math.min(1, u), off);
          p.push(q2[0] * sd, q2[1], q2[2]);
          uv.push(t * L, u * 0.6);
        }
      }
      for (let j = 0; j < NS; j++) {
        const a2 = j * 2;
        sd > 0 !== !!inn ? ix.push(a2, a2 + 2, a2 + 1, a2 + 1, a2 + 2, a2 + 3) : ix.push(a2, a2 + 1, a2 + 2, a2 + 1, a2 + 3, a2 + 2);
      }
      g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(ix);
      g.computeVertexNormals();
      this.geo(g, mat, { tint: inn ? o.inside ?? o.tint : o.tint, vary: 0.16 });
    }
    for (const sd of [1, -1]) this.pipe(mat, Array.from({ length: 12 }, (_, j) => {
      const q2 = pt(j / 11, 1, 0);
      return [q2[0] * sd, q2[1] + 0.01, q2[2]];
    }), 0.028, { tint: o.rail ?? o.tint, sides: 6 });
    const ribs = Math.round(L / 0.42);
    for (let r = 1; r < ribs; r++) {
      const t = r / ribs * 0.9;
      for (const sd of [1, -1]) this.pipe(mat, [0, 0.25, 0.5, 0.75, 0.97].map((u) => {
        const q2 = pt(t, u, -0.03);
        return [q2[0] * sd, q2[1] + 0.012, q2[2]];
      }), 0.014, { sides: 5, tint: o.inside ?? o.tint });
    }
    const q = sec(0), a = [];
    for (let i = 0; i <= 8; i++) {
      const w = pt(0, i / 8, 0);
      a.push([w[0], w[1]]);
    }
    const sh = new THREE.Shape();
    sh.moveTo(0, a[0][1]);
    for (const [x, y] of a) sh.lineTo(x, y);
    for (const [x, y] of a.reverse()) sh.lineTo(-x, y);
    this.geo(new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: false }), mat, { at: [0, 0, q.z - 0.03], tint: o.tint });
    this.pipe(mat, [[0, sec(1).s + 0.1, sec(1).z - 0.03], [0, sec(1).k * 0.4, sec(1).z - 0.05], [0, sec(0.9).k, sec(0.9).z]], 0.035, { tint: o.rail ?? o.tint, sides: 6 });
    return this;
  }
  solid(x, y, z, hx, hy, hz, surface = "rock", yaw = 0, room) {
    const w = this.world(x, y, z), h = this.ctx.sys.physics?.addStaticBox?.(w.x, w.y, w.z, hx, hy, hz, this.yaw + yaw, { surface, room });
    this.solids.push(h);
    return h;
  }
  build(name) {
    const out = [];
    for (const [mat, p] of this.parts) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(p.pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(p.nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(p.uv, 2));
      g.setAttribute("color", new THREE.Float32BufferAttribute(p.col, 3));
      g.setIndex(p.idx);
      const m = new THREE.Mesh(g, this.mat(mat));
      m.name = name + "." + mat;
      m.castShadow = m.receiveShadow = true;
      this.g.add(m);
      out.push(m);
    }
    this.parts.clear();
    return out;
  }
  mat(k) {
    return materials(this.ctx, k);
  }
};
var cache = /* @__PURE__ */ new Map();
function materials(ctx, k) {
  if (cache.has(k)) return cache.get(k);
  let m;
  const [tex, flag] = k.split(":");
  if (tex === "glow") m = new THREE.MeshStandardMaterial({ color: 790800, emissive: new THREE.Color(flag), emissiveIntensity: 1, roughness: 0.4 });
  else {
    m = ctx.assets.material(tex, { vertexColors: true, side: flag === "two" ? THREE.DoubleSide : THREE.FrontSide });
  }
  m.name = k;
  m.userData.rough = m.roughness;
  cache.set(k, m);
  return m;
}
var wetMaterials = (wet) => {
  for (const [k, m] of cache) if (!k.startsWith("glow")) {
    m.roughness = 1 - 0.5 * wet;
    m.color.setScalar(1 - 0.34 * wet);
  }
};
function chamfer(w, h, d, c, tile) {
  const x = w / 2, y = h / 2, z = d / 2, p = [], uv = [], nor = [], col = [], ix = [], ou = rnd(0, 7), ov = rnd(0, 7);
  const long = w >= h && w >= d ? 0 : h >= d ? 1 : 2;
  const quad = (a, b, e, f, nn, edge) => {
    const i = p.length / 3;
    for (const q of [a, b, e, f]) {
      p.push(...q);
      nor.push(...nn);
      let U = q[long], V = long === 0 ? Math.abs(nn[1]) > 0.7 ? q[2] : q[1] : long === 1 ? Math.abs(nn[0]) > 0.7 ? q[2] : q[0] : Math.abs(nn[1]) > 0.7 ? q[0] : q[1];
      uv.push(U * tile + ou, V * tile + ov);
      col.push(...edge ? [1.18, 1.18, 1.18] : [1, 1, 1]);
    }
    ix.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  const r = Math.SQRT1_2, X = x - c, Y = y - c, Z = z - c;
  quad([x, -Y, Z], [x, -Y, -Z], [x, Y, -Z], [x, Y, Z], [1, 0, 0]);
  quad([-x, -Y, -Z], [-x, -Y, Z], [-x, Y, Z], [-x, Y, -Z], [-1, 0, 0]);
  quad([-X, y, Z], [X, y, Z], [X, y, -Z], [-X, y, -Z], [0, 1, 0]);
  quad([-X, -y, -Z], [X, -y, -Z], [X, -y, Z], [-X, -y, Z], [0, -1, 0]);
  quad([-X, -Y, z], [X, -Y, z], [X, Y, z], [-X, Y, z], [0, 0, 1]);
  quad([X, -Y, -z], [-X, -Y, -z], [-X, Y, -z], [X, Y, -z], [0, 0, -1]);
  for (const a of [1, -1]) for (const b of [1, -1]) {
    quad([a * x, -Y, b * Z], [a * x, Y, b * Z], [a * X, Y, b * z], [a * X, -Y, b * z], [a * r, 0, b * r], 1);
    quad([-X, a * y, b * Z], [X, a * y, b * Z], [X, a * Y, b * z], [-X, a * Y, b * z], [0, a * r, b * r], 1);
    quad([a * x, b * Y, -Z], [a * x, b * Y, Z], [a * X, b * y, Z], [a * X, b * y, -Z], [a * r, b * r, 0], 1);
  }
  const g = new THREE.BufferGeometry();
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, e] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[e] - p[a], vy = p[e + 1] - p[a + 1], vz = p[e + 2] - p[a + 2];
    if ((uy * vz - uz * vy) * nor[a] + (uz * vx - ux * vz) * nor[a + 1] + (ux * vy - uy * vx) * nor[a + 2] < 0) {
      const t = ix[i + 1];
      ix[i + 1] = ix[i + 2];
      ix[i + 2] = t;
    }
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(ix);
  return g;
}

export {
  rnd,
  Kit,
  materials,
  wetMaterials
};
