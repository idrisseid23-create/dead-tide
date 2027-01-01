import {
  bareAt,
  beachAt,
  coast,
  groundHeight,
  groundNormal,
  noise,
  pathDist
} from "./part-XLOGB446.js";
import {
  PLACES
} from "./part-QM752ERP.js";
import {
  makeRng
} from "./part-2SAEKNQP.js";

// js/world/terrain-rocks.js
import * as THREE from "three";
function rockGeo(seed, detail) {
  const r = makeRng(seed), g0 = new THREE.IcosahedronGeometry(1, detail), p = g0.attributes.position, cuts = [];
  for (let i = 0; i < 11; i++) {
    const a = r() * 6.283, y = r.range(-0.5, 1), l = Math.sqrt(Math.max(0, 1 - y * y));
    cuts.push([Math.cos(a) * l, y, Math.sin(a) * l, r.range(0.52, 0.88)]);
  }
  const sx = r.range(0.85, 1.25), sy = r.range(0.55, 0.85), sz = r.range(0.7, 1.05), m = /* @__PURE__ */ new Map(), P = [], I = [];
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = `${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)}`;
    if (!m.has(k)) {
      m.set(k, P.length / 3);
      let d = 1;
      for (const c of cuts) {
        const q = x * c[0] + y * c[1] + z * c[2];
        if (q > 0) d = Math.min(d, c[3] / q);
      }
      const u = x * 2.1 + seed, v = z * 2.1 + y * 1.7;
      d *= 1 + (noise(u, v) - 0.5) * 0.2 + (noise(u * 2.7, v * 2.7 + y * 4) - 0.5) * 0.1;
      const st = y * 5 + x * 1.3 + noise(u, v) * 1.5;
      d *= 1 - 0.05 * Math.max(0, Math.sin(st * 2.2)) ** 3;
      P.push(x * d * sx, y * d * sy, z * d * sz);
    }
    I.push(m.get(k));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
var clearOf = (x, z, r) => {
  if (x > -11.5 && x < -0.5 && z > 27) return false;
  if (x > 36 && z > -15 && z < -3.5) return false;
  if (Math.hypot((x - PLACES.pools[0]) / 11, (z - PLACES.pools[1]) / 5.6) < 1) return false;
  if (Math.hypot(x - PLACES.throat[0], (z - PLACES.throat[1]) * 0.55) < 4.2) return false;
  for (const k in PLACES) {
    const p = PLACES[k];
    if (p[3] && Math.hypot(x - p[0], z - p[1]) < p[3] + r + 0.3) return false;
  }
  return pathDist(x, z) > 1.5 + r;
};
function placeRocks() {
  const r = makeRng(881), boulders = [], stones = [], n = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), add = (L, x, z, s, sink) => {
    const y = groundHeight(x, z);
    groundNormal(x, z, n, 0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(up, n.lerp(up, 0.45).normalize()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(r.range(-0.35, 0.35), r() * 6.283, r.range(-0.35, 0.35))));
    L.push({ x, y: y - s * sink, z, r: s, q, s: [s * r.range(0.85, 1.2), s * r.range(0.75, 1.15), s * r.range(0.85, 1.2)], k: r.int(0, 2) });
  };
  for (let i = 0; i < 6e3 && boulders.length < 96; i++) {
    const a = r() * 6.283, R = r.range(36, 58), x = Math.cos(a) * R, z = Math.sin(a) * R, d = coast(x, z), q = r(), y = groundHeight(x, z), s = Math.max(0.4 + q * q * 1.6, -y * 0.62 + 0.2);
    if (d < -5 || d > -0.9 || s > 2.3 || beachAt(x, z) > 0.02 || !clearOf(x, z, s)) continue;
    if (boulders.some((b) => Math.hypot(b.x - x, b.z - z) < (b.r + s) * 0.58)) continue;
    add(boulders, x, z, s, -0.05);
  }
  for (let i = 0; i < 26; i++) {
    const e = i % 2 ? 24.2 : -3.4, x = r.range(30, 46), z = e + r.range(-1.7, 1.7), s = r.range(0.25, 0.95);
    if (clearOf(x, z, s)) add(boulders, x, z, s, 0.2);
  }
  for (let i = 0; i < 9e3 && stones.length < 620; i++) {
    const x = r.range(-50, 46), z = r.range(-45, 42), d = coast(x, z);
    if (d < 0.3) continue;
    const bare = bareAt(x, z, d), b = beachAt(x, z);
    if (b > 0.3 && !(d > 10 && r() < 0.5) || b <= 0.3 && r() > 0.15 + bare * 0.8 * noise(x * 0.4, z * 0.4 + 8) * 1.4) continue;
    const q = r(), s = 0.05 + q * q * q * 0.42;
    if (!clearOf(x, z, s) || Math.abs(groundHeight(x + 0.4, z) - groundHeight(x - 0.4, z)) + Math.abs(groundHeight(x, z + 0.4) - groundHeight(x, z - 0.4)) > 0.8) continue;
    add(stones, x, z, s, 0.3);
  }
  return { boulders, stones };
}
function weedGeo(far) {
  const r = makeRng(61), P = [], N = [], I = [];
  const H = far ? 8 : 15;
  for (let s = 0; s < H; s++) {
    const a = s / H * 6.283 + r.range(-0.3, 0.3), L = r.range(0.35, 1), w0 = r.range(0.022, 0.05) * (far ? 1.7 : 1), S = far ? 3 : 5, o = P.length / 3;
    let x = 0, z = 0, y = 0.05 + r() * 0.05, b = a;
    for (let k = 0; k <= S; k++) {
      const t = k / S, w = w0 * (0.5 + 1.1 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1))), hx = Math.cos(b), hz = Math.sin(b);
      P.push(x - hz * w, y, z + hx * w, x, y + w * 0.35, z, x + hz * w, y, z - hx * w);
      N.push(-hz * 0.5, 0.8, hx * 0.5, 0, 1, 0, hz * 0.5, 0.8, -hx * 0.5);
      x += hx * L / S;
      z += hz * L / S;
      y = Math.max(8e-3, y + 0.03 * Math.sin(t * 5 + s) - 0.018);
      b += r.range(-0.5, 0.5);
    }
    for (let k = 0; k < S; k++) for (let c = 0; c < 2; c++) {
      const q = o + k * 3 + c;
      I.push(q, q + 1, q + 3, q + 3, q + 1, q + 4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setIndex(I);
  return g;
}
function limpetGeo() {
  const P = [], I = [], A = 9, R = 3;
  for (let j = 0; j <= R; j++) for (let i = 0; i < A; i++) {
    const t = j / R, a = i / A * 6.283, q = t * (1 + i % 2 * 0.07 * t);
    P.push(Math.cos(a) * q * 0.5 + (1 - t) * 0.08, (1 - t) * 0.46 * (1 + 0.12 * Math.sin(a)), Math.sin(a) * q * 0.42);
  }
  for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) {
    const a = j * A + i, b = j * A + (i + 1) % A;
    I.push(a, b, a + A, b, b + A, a + A);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
function buildRocks(ctx, set, material) {
  const group = new THREE.Group(), m4 = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), n = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  group.name = "rocks";
  const q0 = ctx.quality.name, [BIG, MID] = q0 === "low" ? [6, 26] : q0 === "high" ? [20, 90] : [12, 48], fields = [], eye = new THREE.Vector3(), ball = new THREE.Sphere();
  function field(geo, L, mat, shade, r0, r1, cap, small = false, all = false) {
    cap = Math.min(cap, L.length) || 1;
    const m = new THREE.InstancedMesh(geo, mat, cap), M = new Float32Array(L.length * 16);
    L.forEach((b, i) => m4.compose(v.set(b.x, b.y, b.z), b.q, s3.fromArray(b.s)).toArray(M, i * 16));
    m.count = 0;
    m.name = small ? "small" : "boulder";
    m.castShadow = !!shade;
    m.receiveShadow = true;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(m);
    const f = { m, M, L, r0, r1, cap, small, ids: new Int16Array(cap).fill(-1) };
    fields.push(f);
    m.intersectsFrustum = (fr) => {
      if (fr.cast) {
        if (!m.count) return false;
        if (shade) m.geometry = shade;
        return true;
      }
      m.geometry = geo;
      fill(f, all ? null : fr);
      return m.count > 0;
    };
    return m;
  }
  function fill(f, fr) {
    let c = 0, other = false;
    const { L, r0, r1, cap, ids } = f;
    for (let i = 0; i < L.length && c < cap; i++) {
      const b = L[i], dx = b.x - eye.x, dz = b.z - eye.z, d = dx * dx + dz * dz;
      if (d < r0 * r0 || d >= r1 * r1) continue;
      if (fr) {
        ball.center.set(b.x, b.y, b.z);
        ball.radius = (b.s[0] + b.s[2]) * 0.8;
        if (!fr.intersectsSphere(ball)) continue;
      }
      if (ids[c] !== i) {
        ids[c] = i;
        other = true;
      }
      c++;
    }
    f.m.count = c;
    if (!other) return;
    const A = f.m.instanceMatrix.array, M = f.M;
    for (let n2 = 0; n2 < c; n2++) {
      const o = n2 * 16, s = ids[n2] * 16;
      for (let k = 0; k < 16; k++) A[o + k] = M[s + k];
    }
    f.m.instanceMatrix.needsUpdate = true;
  }
  for (let k = 0; k < 3; k++) {
    const L = set.boulders.filter((b) => b.k === k), mid = rockGeo(31 + k * 7, 3);
    field(rockGeo(31 + k * 7, q0 === "low" ? 4 : 6), L, material, mid, 0, BIG, 30, false, true);
    field(mid, L, material, null, BIG, MID, L.length);
    field(rockGeo(31 + k * 7, 1), L, material, null, MID, 400, L.length);
  }
  {
    const near = q0 === "low" ? 3 : 5, pebble = rockGeo(90, 1);
    for (let k = 0; k < 2; k++) field(rockGeo(90 + k * 5, 2), set.stones.filter((b) => (b.k & 1) === k), material, pebble, 0, near, 60, true, true);
    field(pebble, set.stones, material, pebble, near, q0 === "low" ? 11 : 16, 200, true);
  }
  const r = makeRng(417), W = [], Lm = [];
  for (let i = 0; i < 16e3 && (W.length < 420 || Lm.length < 520); i++) {
    const a = r() * 6.283, R = r.range(34, 54), x = Math.cos(a) * R, z = Math.sin(a) * R, d = coast(x, z);
    if (d < -1.6 || d > 3 || beachAt(x, z) > 0.05) continue;
    const y = groundHeight(x, z);
    groundNormal(x, z, n, 0.2);
    if (n.y < 0.6) continue;
    if (y > -0.9 && y < 0.55 && W.length < 420 && noise(x * 0.9, z * 0.9) > 0.42) {
      W.push({ x, y: y + 0.01, z, q: new THREE.Quaternion().setFromUnitVectors(up, n).multiply(q.setFromAxisAngle(up, r() * 6.283)).clone(), s: [1, 1, 1].map(() => r.range(0.35, 0.95)) });
    } else if (y > 0.1 && y < 1.3 && n.y > 0.35 && Lm.length < 520) {
      const c = r.int(2, 6);
      for (let k = 0; k < c; k++) {
        const xx = x + r.range(-0.28, 0.28), zz = z + r.range(-0.28, 0.28), s = r.range(0.022, 0.05);
        groundNormal(xx, zz, n, 0.12);
        Lm.push({ x: xx, y: groundHeight(xx, zz) - 4e-3, z: zz, q: new THREE.Quaternion().setFromUnitVectors(up, n), s: [s, s * r.range(0.8, 1.2), s] });
      }
    }
  }
  for (const b of set.boulders) {
    if (b.r < 0.7 || W.length > 620) continue;
    for (let k = 0; k < 2; k++) {
      const a = r() * 6.283;
      W.push({ x: b.x + Math.cos(a) * b.r * 0.5, y: b.y + b.r * 0.52, z: b.z + Math.sin(a) * b.r * 0.5, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(a) * 0.6, a, -Math.cos(a) * 0.6)), s: [0.8, 0.8, 0.8].map((k2) => k2 * b.r * r.range(0.5, 0.9)) });
    }
  }
  const weedMat = new THREE.MeshStandardMaterial({ name: "weed", side: THREE.DoubleSide, roughness: 0.28, color: 16777215 }), uT = { value: 0 }, uSea = { value: new THREE.Vector4() };
  weedMat.onBeforeCompile = (s) => {
    s.uniforms.uT = uT;
    s.uniforms.uSea2 = uSea;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT; uniform vec4 uSea2; varying vec3 vO; varying float vS;").replace("#include <begin_vertex>", `vec3 transformed=position; vec3 wo=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float rr=length(position.xz), ph=uT*.7+wo.x*.5+wo.z*.4, lift=smoothstep(.15,-.5,wo.y-uSea2.x-sin(ph)*uSea2.y*.5); transformed.y+=lift*rr*(.45+.25*sin(ph*1.7+rr*3.)); transformed.xz+=vec2(sin(ph),cos(ph*.8))*lift*rr*.35; vO=position; vS=fract(sin(dot(wo.xz,vec2(12.9,78.2)))*4375.5);`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vO; varying float vS;").replace("#include <map_fragment>", "vec3 c=mix(vec3(.030,.033,.015),vec3(.055,.036,.018),vS); c=mix(c,vec3(.026,.040,.022),step(.75,vS)); c*=.55+.75*fract(sin(dot(floor(vO*41.),vec3(12.9,78.2,37.7)))*43758.5); c*=.6+.6*smoothstep(0.,.5,length(vO.xz)); diffuseColor.rgb=c;").replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal*=faceDirection;");
  };
  field(weedGeo(), W, weedMat, null, 0, q0 === "low" ? 3 : 5.5, 60, true);
  field(weedGeo(true), W, weedMat, null, q0 === "low" ? 3 : 5.5, 16, 160, true);
  const limpetMat = new THREE.MeshStandardMaterial({ name: "limpet", roughness: 0.62, color: "#5b574d" });
  field(limpetGeo(), Lm, limpetMat, null, 0, q0 === "low" ? 4 : 7, 160, true);
  ctx.scene.add(group);
  return { group, fields, counts: { boulders: set.boulders.length, stones: set.stones.length, weed: W.length, limpets: Lm.length }, update(e, far) {
    uT.value = ctx.time.now % 3600;
    uSea.value.set(ctx.state.tide.level, ctx.state.weather.waveH, 0, 0);
    for (const f of fields) f.m.visible = !(far && f.small);
    eye.copy(e);
  } };
}

export {
  rockGeo,
  placeRocks,
  buildRocks
};
