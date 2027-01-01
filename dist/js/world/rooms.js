import {
  anchorPos,
  makeSpots,
  note
} from "../core/part-KDRHLFE6.js";
import {
  TOP
} from "../core/part-QM752ERP.js";
import "../core/part-M3WFDSJA.js";

// js/world/tower-nights.js
import * as THREE2 from "three";

// js/world/tower-mend.js
import * as THREE from "three";
var a = new THREE.Vector3();
var b = new THREE.Vector3();
var c = new THREE.Vector3();
var n = new THREE.Vector3();
var m = new THREE.Vector3();
var touch = (at) => {
  (at.data ?? at).needsUpdate = true;
};
function mendStairs(root) {
  const ends = /* @__PURE__ */ new Map(), strips = [];
  let turned = 0;
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || !/^static_stair_/.test(o.name)) return;
    const mat = o.material?.name;
    if (mat !== "plaster" && mat !== "stone") return;
    const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, L = g.attributes.uv1, I = g.index, M = o.matrixWorld, done = /* @__PURE__ */ new Set(), flight = /^static_stair_([a-z]+)/.exec(o.name)[1];
    let rMax = 0;
    for (let i = 0; i < P.count; i++) {
      a.fromBufferAttribute(P, i).applyMatrix4(M);
      rMax = Math.max(rMax, Math.hypot(a.x, a.z));
    }
    for (let t = 0; t < I.count; t += 3) {
      const i = I.getX(t), j = I.getX(t + 1), k = I.getX(t + 2);
      a.fromBufferAttribute(P, i).applyMatrix4(M);
      b.fromBufferAttribute(P, j).applyMatrix4(M);
      c.fromBufferAttribute(P, k).applyMatrix4(M);
      m.copy(a).add(b).add(c).divideScalar(3);
      const r = Math.hypot(m.x, m.z);
      if (r > rMax - 0.75) continue;
      n.subVectors(b, a).cross(c.sub(a)).normalize();
      const out = (n.x * m.x + n.z * m.z) / r;
      if (Math.abs(n.y) > 0.3) continue;
      if (mat === "stone") {
        if (out > -0.5) continue;
        for (const q of [i, j, k]) done.add(q);
        continue;
      }
      if (out > 0.5) {
        I.setX(t + 1, k);
        I.setX(t + 2, j);
        turned++;
        for (const q of [i, j, k]) if (!done.has(q)) {
          done.add(q);
          N.setXYZ(q, -N.getX(q), -N.getY(q), -N.getZ(q));
        }
      } else if (out < -0.5) for (const q of [i, j, k]) done.add(q);
    }
    if (!done.size) return;
    if (mat === "stone") {
      const E = ends.get(flight) || [];
      ends.set(flight, E);
      for (const q of done) {
        a.fromBufferAttribute(P, q).applyMatrix4(M);
        E.push({ x: a.x, y: a.y, z: a.z, u: L?.getX(q), v: L?.getY(q) });
        if (C) C.setXYZ(q, C.getX(q) * END, C.getY(q) * END, C.getZ(q) * END);
      }
      if (C) touch(C);
      return;
    }
    I.needsUpdate = true;
    touch(N);
    strips.push({ P, C, L, M, done, flight });
  });
  for (const s of strips) {
    const E = ends.get(s.flight);
    if (!E?.length) continue;
    for (const q of s.done) {
      a.fromBufferAttribute(s.P, q).applyMatrix4(s.M);
      let e = null, bd = 1e9;
      for (const k of E) {
        const d = (k.x - a.x) ** 2 + (k.y - a.y) ** 2 * 0.4 + (k.z - a.z) ** 2;
        if (d < bd) {
          bd = d;
          e = k;
        }
      }
      if (s.L && e.u !== void 0) s.L.setXY(q, e.u, e.v);
      if (s.C) s.C.setXYZ(q, 0.5 * END, 0.5 * END, 0.5 * END);
    }
    if (s.L) touch(s.L);
    if (s.C) touch(s.C);
  }
  return turned;
}
var END = 0.72;
var KIT = [["hammer", -0.66, 0.2], ["hammer", -0.5, 0.18], ["saw", -0.2, 0.36], ["saw", -0.2, 0.2], ["spanner", 0.12, 0.3, 0.2], ["spanner", 0.2, 0.3, 0.24], ["spanner", 0.29, 0.3, 0.28], ["spanner", 0.39, 0.3, 0.32], ["driver", -0.66, -0.16, 0.2], ["driver", -0.58, -0.16, 0.24], ["driver", -0.5, -0.16, 0.28], ["pliers", -0.36, -0.16], ["pliers", -0.22, -0.16], ["brace", -0.02, -0.14], ["driver", 0.14, -0.12, 0.16]];
var BOX = { hammer: () => [-0.1, 0.06, -0.155, 0.155], saw: () => [-0.255, 0.295, -0.085, 0.065], spanner: (L) => [-0.03, 0.03, -L / 2 - 4e-3, L / 2 + 0.03], driver: (L) => [-0.017, 0.017, -L / 2 - 4e-3, L / 2 + 4e-3], pliers: () => [-0.042, 0.042, -0.11, 0.095], brace: () => [-0.034, 0.084, -0.185, 0.175] };
function makeTools(root, wall) {
  if (!wall) return null;
  const W = new THREE.Matrix4().compose(wall.position, wall.quaternion, new THREE.Vector3(1, 1, 1)), Wi = W.clone().invert(), list = KIT.map(([k, x2, y, L]) => {
    const q = BOX[k](L), turn = k === "saw", w = turn ? q[3] - q[2] : q[1] - q[0], h = turn ? q[1] - q[0] : q[3] - q[2];
    return { k, x: x2, y, q, turn, w, h, parts: /* @__PURE__ */ new Map(), nx: 0, ny: 0 };
  }), meshes = [];
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || !/^static_workshop/.test(o.name) && !/^static_workshop/.test(o.parent?.name || "")) return;
    const g = o.geometry, P = g.attributes.position, I = g.index, name = o.material?.name, L = new THREE.Matrix4().multiplyMatrices(Wi, o.matrixWorld), owner = /* @__PURE__ */ new Map();
    if (!I || !/^(iron|wood|metalpaint|brass)$/.test(name)) return;
    for (let t = 0; t < I.count; t += 3) {
      m.set(0, 0, 0);
      for (let j = 0; j < 3; j++) m.add(a.fromBufferAttribute(P, I.getX(t + j)).applyMatrix4(L));
      m.divideScalar(3);
      if (Math.abs(m.x) > 0.86 || Math.abs(m.y) > 0.52 || m.z < 35e-4 || m.z > 0.09) continue;
      let best = null, bd = 1.0001;
      for (const T of list) {
        const q = T.q, dx = m.x - T.x, dy = m.y - T.y, d = Math.max(Math.abs(dx - (q[0] + q[1]) / 2) / (q[1] - q[0]) * 2, Math.abs(dy - (q[2] + q[3]) / 2) / (q[3] - q[2]) * 2);
        if (d < bd) {
          bd = d;
          best = T;
        }
      }
      if (best) for (let j = 0; j < 3; j++) {
        const i = I.getX(t + j);
        if (!owner.has(i)) owner.set(i, best);
      }
    }
    if (!owner.size) return;
    const N = g.attributes.normal, back = L.clone().invert(), nm = new THREE.Matrix3().getNormalMatrix(L), nb = nm.clone().invert(), E = [];
    for (const [i, T] of owner) {
      a.fromBufferAttribute(P, i);
      n.fromBufferAttribute(N, i);
      E.push({ i, T, p: a.clone(), n: n.clone() });
      T.parts.set(o.uuid, true);
    }
    meshes.push({ P, N, E, L, back, nm, nb });
  });
  const row = list.filter((T) => T.parts.size).sort((p, q) => q.h - p.h);
  let total = 0;
  for (const T of row) total += T.w;
  const gap = (1.56 - total) / Math.max(1, row.length - 1);
  let x = -0.78;
  for (const T of row) {
    T.nx = x + T.w / 2;
    T.ny = 0.43;
    x += T.w + gap;
  }
  let now = false;
  function set(on) {
    if (on === now || !meshes.length) return now;
    now = on;
    for (const M of meshes) {
      for (const e of M.E) {
        if (!on) {
          M.P.setXYZ(e.i, e.p.x, e.p.y, e.p.z);
          M.N.setXYZ(e.i, e.n.x, e.n.y, e.n.z);
          continue;
        }
        const T = e.T, q = T.q;
        a.copy(e.p).applyMatrix4(M.L);
        n.copy(e.n).applyMatrix3(M.nm).normalize();
        let u = a.x - T.x - (q[0] + q[1]) / 2, v = a.y - T.y - (q[2] + q[3]) / 2;
        if (T.turn) {
          const s = u;
          u = -v;
          v = s;
          const r = n.x;
          n.x = -n.y;
          n.y = r;
        }
        a.x = T.nx + u;
        a.y = T.ny - T.h / 2 + v;
        a.applyMatrix4(M.back);
        n.applyMatrix3(M.nb).normalize();
        M.P.setXYZ(e.i, a.x, a.y, a.z);
        M.N.setXYZ(e.i, n.x, n.y, n.z);
      }
      touch(M.P);
      touch(M.N);
    }
    return now;
  }
  return { list: row, set, get bySize() {
    return now;
  } };
}
function makeCloth(mesh) {
  if (!mesh?.isMesh) return null;
  const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, M = new THREE.Matrix4().compose(mesh.position, mesh.quaternion, mesh.scale), inv = M.clone().invert(), p0 = [], n0 = [], c0 = [];
  let bent = false;
  for (let i = 0; i < P.count; i++) {
    p0.push(P.getX(i), P.getY(i), P.getZ(i));
    n0.push(N.getX(i), N.getY(i), N.getZ(i));
    if (C) c0.push(C.getX(i), C.getY(i), C.getZ(i));
  }
  const tone = { v: 1 };
  return {
    shape(fn) {
      for (let i = 0; i < P.count; i++) {
        a.set(p0[i * 3], p0[i * 3 + 1], p0[i * 3 + 2]).applyMatrix4(M);
        tone.v = 1;
        fn(a, tone);
        a.applyMatrix4(inv);
        P.setXYZ(i, Math.max(-1, Math.min(1, a.x)), Math.max(-1, Math.min(1, a.y)), Math.max(-1, Math.min(1, a.z)));
        if (C) C.setXYZ(i, c0[i * 3] * tone.v, c0[i * 3 + 1] * tone.v, c0[i * 3 + 2] * tone.v);
      }
      touch(P);
      if (C) touch(C);
      bent = true;
      const I = g.index, sum = /* @__PURE__ */ new Map(), key = (i) => Math.round(P.getX(i) * 4096) + "," + Math.round(P.getY(i) * 4096) + "," + Math.round(P.getZ(i) * 4096), keys = [];
      for (let i = 0; i < P.count; i++) keys.push(key(i) + (Math.abs(n0[i * 3 + 1]) > 0.5 ? "t" : "s"));
      for (let t = 0, T = I ? I.count : P.count; t < T; t += 3) {
        const q = [0, 1, 2].map((k) => I ? I.getX(t + k) : t + k);
        a.fromBufferAttribute(P, q[0]);
        b.fromBufferAttribute(P, q[1]).sub(a);
        c.fromBufferAttribute(P, q[2]).sub(a);
        b.cross(c);
        for (const i of q) {
          const r = sum.get(keys[i]) || [0, 0, 0];
          r[0] += b.x;
          r[1] += b.y;
          r[2] += b.z;
          sum.set(keys[i], r);
        }
      }
      for (let i = 0; i < P.count; i++) {
        const r = sum.get(keys[i]);
        if (!r) continue;
        const l = Math.hypot(r[0], r[1], r[2]) || 1;
        N.setXYZ(i, r[0] / l, r[1] / l, r[2] / l);
      }
      touch(N);
    },
    back() {
      if (!bent) return;
      bent = false;
      for (let i = 0; i < P.count; i++) {
        P.setXYZ(i, p0[i * 3], p0[i * 3 + 1], p0[i * 3 + 2]);
        N.setXYZ(i, n0[i * 3], n0[i * 3 + 1], n0[i * 3 + 2]);
        if (C) C.setXYZ(i, c0[i * 3], c0[i * 3 + 1], c0[i * 3 + 2]);
      }
      touch(P);
      touch(N);
      if (C) touch(C);
    },
    get bent() {
      return bent;
    }
  };
}

// js/world/tower-nights.js
var clamp = (x, a2 = 0, b2 = 1) => Math.min(b2, Math.max(a2, x));
var sm = (a2, b2, x) => {
  const t = clamp((x - a2) / (b2 - a2));
  return t * t * (3 - 2 * t);
};
var BODY = [[0.12, 0, 0.42, 0, 0.17], [0.38, -0.13, 0.38, 0.13, 0.11], [-0.02, 0, 0.1, 0, 0.165], [0, -0.085, -0.44, -0.1, 0.085], [0, 0.085, -0.44, 0.1, 0.085], [-0.44, -0.1, -0.82, -0.1, 0.062], [-0.44, 0.1, -0.82, 0.1, 0.062], [0.38, -0.2, 0.02, -0.25, 0.052], [0.38, 0.2, 0.02, 0.25, 0.052]];
var press = (x, z) => {
  let k = 0;
  for (const [a2, b2, c2, d, r] of BODY) {
    const u = c2 - a2, w = d - b2, t = clamp(((x - a2) * u + (z - b2) * w) / (u * u + w * w)), q = Math.hypot(x - a2 - u * t, z - b2 - w * t) / r;
    k = Math.max(k, 1 - sm(0.62, 1.2, q));
  }
  return k;
};
function makeNights(ctx, tower) {
  const draw = !!ctx.renderer && !!tower?.mats, obj = (n2) => tower?.object?.(n2) || null, mesh = (n2) => {
    let m2 = null;
    obj(n2)?.traverse((o) => {
      if (o.isMesh && !m2) m2 = o;
    });
    return m2;
  };
  if (!draw || !tower.ready) return { set() {
  }, torch() {
  }, him() {
  }, tools: null, beds: null };
  mendStairs(tower.root);
  const tools = makeTools(tower.root, obj("tool_wall")), cloth = {}, rest = {}, U = tower.mats.U;
  for (const n2 of ["blanket_1", "blanket_2", "blanket_3", "blanket_4", "pillow_1", "pillow_2", "pillow_3", "pillow_4"]) {
    const o = obj(n2);
    if (!o) continue;
    cloth[n2] = makeCloth(mesh(n2));
    rest[n2] = { p: o.position.clone(), r: o.rotation.clone() };
  }
  let fifth = null, torch = null, scratch = null, him = null;
  const dented = (p, c2) => {
    if (p.y < 0.1) return;
    const k = press(p.x, p.z), edge = 1 - sm(0.27, 0.36, Math.abs(p.z));
    p.y += 0.062 * (1 - k) * edge;
    c2.v = 1 - 0.42 * k * edge;
  }, headIn = (d) => (p, c2) => {
    const g = Math.exp(-(p.x * p.x + p.z * p.z) / 0.013);
    if (p.y > 0.05) p.y = 0.05 + (p.y - 0.05) * (1 - d * g);
    c2.v = 1 - 0.34 * g;
  };
  function thrown(p, c2) {
    const s = clamp((p.x + 0.9) / 1.38), top = p.y > 0.1, side = clamp(0.5 + p.z * 0.9), pull = s * (0.34 + 0.3 * side);
    p.x = p.x - pull * (p.x + 0.9);
    const r = sm(0.3, 0.95, s);
    if (top) {
      const w = Math.abs(Math.sin(s * 17 + p.z * 5)) * 0.05 + Math.abs(Math.sin(s * 31 - p.z * 11)) * 0.022;
      p.y += r * (w + 0.035 * sm(0.8, 1, s));
      c2.v = 1 - 0.3 * r * (1 - w / 0.072);
    } else p.z += Math.sign(p.z) * r * 0.03 * Math.sin(s * 23);
  }
  const limp = (p, c2) => {
    c2.v = 0.8;
    if (p.y < 0.1) {
      p.z *= 0.97;
      p.y -= 0.015 * Math.abs(Math.sin(p.x * 14));
    } else p.y -= 6e-3;
  };
  function bedFive(on) {
    if (!fifth && on) {
      const b2 = obj("bed_5"), q = mesh("blanket_4"), w = mesh("pillow_4");
      if (!b2 || !q || !w) return;
      fifth = new THREE2.Group();
      fifth.name = "bed five, made";
      fifth.position.copy(b2.position);
      fifth.position.y -= TOP;
      fifth.quaternion.copy(b2.quaternion);
      for (const [m2, x, y, fn, yaw] of [[q, 0.03, 0.3, dented, 0], [w, 0.66, 0.405, headIn(0.85), 0.05]]) {
        const g = m2.geometry.clone(), k = new THREE2.Mesh(g, m2.material);
        k.position.copy(m2.position);
        k.quaternion.copy(m2.quaternion);
        k.scale.copy(m2.scale);
        k.castShadow = k.receiveShadow = true;
        makeCloth(k)?.shape(fn);
        const h = new THREE2.Group();
        h.position.set(x, y, 0);
        h.rotation.y = yaw;
        h.add(k);
        fifth.add(h);
      }
      (obj("blanket_4").parent || tower.root).add(fifth);
    }
    if (fifth) fifth.visible = on;
  }
  function beds(kind) {
    for (const n2 in cloth) {
      cloth[n2]?.back();
      const o = obj(n2);
      o.position.copy(rest[n2].p);
      o.rotation.copy(rest[n2].r);
      o.visible = true;
    }
    bedFive(false);
    U.uSoak.value = kind === "wet" ? 1 : 0;
    const sash = obj("win_bunk_a");
    if (sash) {
      sash.userData.y0 ??= sash.position.y;
      sash.position.y = sash.userData.y0 + (kind === "rope" ? 0.36 : 0);
    }
    if (kind === "slept") {
      cloth.blanket_3?.shape(thrown);
      cloth.pillow_3?.shape(headIn(0.8));
      const p = obj("pillow_3");
      if (p) {
        p.rotation.y += 0.2;
        p.position.y -= 4e-3;
      }
    } else if (kind === "wet") for (const n2 in cloth) cloth[n2]?.shape(limp);
    else if (kind === "rope") for (let i = 1; i <= 4; i++) {
      const o = obj("blanket_" + i);
      if (o) o.visible = false;
    }
    else if (kind === "dents") {
      for (let i = 1; i <= 4; i++) {
        cloth["blanket_" + i]?.shape(dented);
        cloth["pillow_" + i]?.shape(headIn(0.85));
      }
      bedFive(true);
    }
  }
  function marks() {
    const p = tower.anchor("axe_peg", new THREE2.Vector3());
    if (!p || scratch) return;
    const W = 64, H = 128, d = new Uint8Array(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let a3 = 0;
      for (let f = 0; f < 4; f++) for (let s = 0; s < 2; s++) {
        const t2 = y / H, x0 = 10 + f * 13 + s * 4 + 5 * Math.sin(t2 * 2.2 + f) - t2 * 6, top = 0.1 + 0.07 * Math.abs(f - 1.4) + s * 0.12, end = 0.86 - 0.1 * f * (1 - s) - s * 0.2;
        if (t2 > top && t2 < end) a3 = Math.max(a3, clamp(1.25 - Math.abs(x - x0) / (1.1 - 0.6 * (t2 - top))) * sm(top, top + 0.04, t2) * (1 - sm(end - 0.25, end, t2)));
      }
      const i = (y * W + x) * 4, g = 0.8 + 0.2 * Math.sin(x * 9 + y * 3);
      d[i] = 190 * g;
      d[i + 1] = 176 * g;
      d[i + 2] = 150 * g;
      d[i + 3] = a3 * 235;
    }
    const t = new THREE2.DataTexture(d, W, H);
    t.colorSpace = THREE2.SRGBColorSpace;
    t.minFilter = t.magFilter = THREE2.LinearFilter;
    t.flipY = true;
    t.needsUpdate = true;
    scratch = new THREE2.Mesh(new THREE2.PlaneGeometry(0.085, 0.17), new THREE2.MeshStandardMaterial({ map: t, roughness: 0.9, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, side: THREE2.DoubleSide }));
    const a2 = Math.atan2(p.x, -p.z), r = 3.478;
    scratch.position.set(Math.sin(a2) * r, p.y - TOP - 0.17, -Math.cos(a2) * r);
    scratch.rotation.y = -a2;
    scratch.name = "behind the axe";
    (obj("paint_tin")?.parent || tower.root).add(scratch);
  }
  marks();
  const CHAIRS = { 2: [["chair_3", -0.05, -0.22, 0.5]], 4: [["chair_2", 0.1, 0.1, Math.PI * 0.93], ["chair_3", 0.3, 0.1, 2.3], ["chair_4", -0.1, 0.15, 2.9]] };
  const chairs = (n2) => {
    for (let i = 1; i <= 4; i++) tower.parts.place("chair_" + i, 0, 0, 0);
    for (const c2 of CHAIRS[n2] || []) tower.parts.place(...c2);
  };
  return {
    tools,
    beds,
    cloth,
    set(night, look) {
      tools?.set(look.tools === "size");
      beds(look.beds);
      chairs(night);
      if (look.beds === "wet") for (const [n2, dx] of [["bed_1_lie", -0.3], ["bed_3_lie", 0.25], ["bed_3_lie", -0.5]]) {
        const p = tower.anchor(n2, new THREE2.Vector3());
        if (p) tower.puddle(p.x * 0.78 + dx * 0.3, TOP + 10.8, p.z * 0.78);
      }
    },
    // the flashlight standing in its cradle, or not there
    torch(at) {
      if (!torch && at) {
        const g = new THREE2.LatheGeometry([[0, 0], [0.018, 0], [0.02, 0.01], [0.018, 0.02], [0.018, 0.125], [0.03, 0.15], [0.032, 0.158], [0.032, 0.185], [0.027, 0.187], [0.024, 0.178], [0, 0.176]].map(([x, y]) => new THREE2.Vector2(x, y)), 20);
        torch = new THREE2.Mesh(g, new THREE2.MeshStandardMaterial({ color: 1381914, roughness: 0.42, metalness: 0.35 }));
        torch.castShadow = true;
        torch.name = "flashlight in its cradle";
        tower.root.add(torch);
      }
      if (!torch) return;
      torch.visible = !!at;
      if (at) {
        torch.position.set(at.x, at.y - TOP, at.z);
        const a2 = Math.atan2(at.x, -at.z);
        torch.position.x -= Math.sin(a2) * 0.05;
        torch.position.z += Math.cos(a2) * 0.05;
        torch.position.y -= 0.06;
      }
    },
    // the fuse marked HIM, in your fingers or in its place. It is part of the merged room mesh, so it is drawn back a finger's length
    him(out) {
      if (him === null) {
        him = false;
        const f = obj("fuse_8");
        if (f) {
          const c2 = new THREE2.Vector3().copy(f.position), a3 = new THREE2.Vector3(), E = [];
          tower.root.traverse((o) => {
            if (!o.isMesh || !/^static_service/.test(o.name)) return;
            const P = o.geometry.attributes.position;
            for (let i = 0; i < P.count; i++) {
              a3.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
              if (Math.hypot(a3.x - c2.x, a3.y - c2.y, a3.z - c2.z) < 0.062 && Math.abs(a3.y - c2.y) < 0.025) {
                const r = Math.hypot(a3.x, a3.z), depth = (a3.x - c2.x) * -c2.x / Math.hypot(c2.x, c2.z) + (a3.z - c2.z) * -c2.z / Math.hypot(c2.x, c2.z);
                if (depth > 35e-4 && r) E.push({ P, i, p: new THREE2.Vector3().fromBufferAttribute(P, i), m: o.matrixWorld });
              }
            }
          });
          him = { E, on: false, c: c2 };
        }
      }
      if (!him || him.on === !!out) return;
      him.on = !!out;
      const a2 = new THREE2.Vector3(), inv = new THREE2.Matrix4();
      for (const e of him.E) {
        if (!out) e.P.setXYZ(e.i, e.p.x, e.p.y, e.p.z);
        else {
          a2.copy(e.p).applyMatrix4(e.m);
          a2.lerp(him.c, 1);
          a2.applyMatrix4(inv.copy(e.m).invert());
          e.P.setXYZ(e.i, a2.x, a2.y, a2.z);
        }
        (e.P.data ?? e.P).needsUpdate = true;
      }
    }
  };
}

// js/world/tower-frame.js
import * as THREE3 from "three";
function makeFrame(ctx, tower) {
  const f = tower.object("photo_20");
  if (!f || !tower.mats) return null;
  const src = tower.mats.get("atlas", { vc: false, uv1: false }), m2 = src.clone();
  m2.name = "keeper portrait";
  m2.onBeforeCompile = src.onBeforeCompile;
  m2.customProgramCacheKey = src.customProgramCacheKey;
  m2.map = ctx.assets.texture("keeper_portrait", { srgb: true, repeat: false });
  m2.map.anisotropy = 8;
  const g = new THREE3.PlaneGeometry(0.131, 0.181), uv = g.attributes.uv, u0 = [0, 1, 2, 3].map((i) => uv.getX(i)), p = new THREE3.Mesh(g, m2);
  p.position.z = -12e-4;
  p.receiveShadow = true;
  p.userData.portrait = true;
  p.name = "twentieth picture";
  f.add(p);
  const api = { stage: -1, mesh: p, set(k) {
    if (k === api.stage) return;
    api.stage = k;
    for (let i = 0; i < 4; i++) uv.setX(i, (k + 0.012 + u0[i] * 0.976) / 5);
    uv.needsUpdate = true;
  }, update() {
  } };
  api.set(0);
  return api;
}

// js/world/tower-glass.js
import * as THREE4 from "three";
var LAYER = 5;
var D = 2.57;
var DECK = TOP + 21.6;
var clamp2 = (x, a2 = 0, b2 = 1) => Math.min(b2, Math.max(a2, x));
var sm2 = (a2, b2, x) => {
  const t = clamp2((x - a2) / (b2 - a2));
  return t * t * (3 - 2 * t);
};
var NX = [];
var NZ = [];
for (let k = 0; k < 8; k++) {
  NX.push(Math.sin(k * Math.PI / 4));
  NZ.push(-Math.cos(k * Math.PI / 4));
}
function makeGlass(ctx, tower) {
  const S = ctx.state, P = S.player, R = ctx.renderer, U = tower?.mats?.U, api = { update() {
  }, reset() {
  }, others: 0, panes: [-1, -1], on: false, drawn: 0, people: [] };
  if (!R || !U) return api;
  const cam = new THREE4.PerspectiveCamera(), M = new THREE4.Matrix4(), look = new THREE4.Vector3(), eye = new THREE4.Vector3(), head = new THREE4.Vector3(), old = new THREE4.Color(), rt = [null, null], people = api.people;
  cam.matrixAutoUpdate = cam.matrixWorldAutoUpdate = false;
  cam.layers.set(LAYER);
  let lit = false, gone = 0, lastX = 0, lastZ = 0, speed = 0, turn = 0;
  const low = () => ctx.quality?.name === "low";
  function person(i) {
    if (people[i]) return people[i];
    const h = ctx.sys.humans?.spawn?.("keeper", { pos: eye.set(0, DECK, 0), yaw: 0, lod: i || low() ? 1 : 0, seed: 11 + i * 7 });
    if (!h) return null;
    h.root.traverse((o) => {
      o.layers.set(LAYER);
      if (o.isMesh) o.castShadow = false;
    });
    h.play?.("stand", { loop: true, fade: 0 });
    h.root.visible = false;
    h.at = null;
    people[i] = h;
    return h;
  }
  function lights() {
    lit = true;
    ctx.scene.traverse((o) => {
      if (o.isLight) o.layers.enable(LAYER);
    });
  }
  function target(i) {
    const w = low() ? 256 : 448, h = Math.round(w * 9 / 16);
    if (!rt[i]) {
      rt[i] = new THREE4.WebGLRenderTarget(w, h, { type: THREE4.HalfFloatType, samples: 0 });
      rt[i].texture.name = "pane " + i;
      U[i ? "tMirB" : "tMirA"].value = rt[i].texture;
    }
    return rt[i];
  }
  function mirror(i, k) {
    const c2 = ctx.camera, x = NX[k], z = NZ[k], t = target(i);
    M.set(1 - 2 * x * x, 0, -2 * x * z, 2 * D * x, 0, 1, 0, 0, -2 * x * z, 0, 1 - 2 * z * z, 2 * D * z, 0, 0, 0, 1);
    cam.matrixWorld.multiplyMatrices(M, c2.matrixWorld);
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    cam.projectionMatrix.copy(c2.projectionMatrix);
    const e = cam.projectionMatrix.elements;
    e[0] = -e[0];
    e[4] = -e[4];
    e[8] = -e[8];
    e[12] = -e[12];
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const was = R.getRenderTarget(), sh = R.shadowMap, a2 = sh.autoUpdate, n2 = sh.needsUpdate, auto = ctx.scene.matrixWorldAutoUpdate, bg = ctx.scene.background, al = R.getClearAlpha();
    R.getClearColor(old);
    sh.autoUpdate = false;
    sh.needsUpdate = false;
    ctx.scene.matrixWorldAutoUpdate = false;
    ctx.scene.background = null;
    R.setClearColor(0, 0);
    R.setRenderTarget(t);
    R.clear(true, true, false);
    R.render(ctx.scene, cam);
    R.setRenderTarget(was);
    R.setClearColor(old, al);
    ctx.scene.background = bg;
    ctx.scene.matrixWorldAutoUpdate = auto;
    sh.autoUpdate = a2;
    sh.needsUpdate = n2;
    api.drawn++;
  }
  function hide() {
    for (const h of people) if (h) h.root.visible = false;
    U.uMirK.value.set(-1, -1);
    api.panes[0] = api.panes[1] = -1;
    api.others = 0;
  }
  api.update = (dt, others = 0) => {
    const c2 = ctx.camera, L = S.lamp, inside = P.room === "lamp" && Math.abs(P.y - DECK) < 0.6 && Math.hypot(c2.position.x, c2.position.z) < 2.5 && !L.beam.shaft, want = inside ? sm2(0.3, 0.8, L.shown ?? L.level) * (L.beam.held ? 0.22 : 1) * (1 - sm2(0, 0.6, S.env?.dawn ?? 0)) : 0;
    U.uVeil.value += (want - U.uVeil.value) * Math.min(1, dt * 5);
    if (!inside) U.uVeil.value = 0;
    api.on = U.uVeil.value > 0.04;
    if (!api.on) {
      gone += dt;
      if (api.panes[0] >= 0 || people[0]?.root.visible) hide();
      return;
    }
    gone = 0;
    if (!lit) lights();
    const me = person(0);
    if (!me) return;
    c2.updateMatrixWorld();
    eye.setFromMatrixPosition(c2.matrixWorld);
    c2.getWorldDirection(look);
    const mv = Math.hypot(P.x - lastX, P.z - lastZ) / Math.max(dt, 1e-3);
    lastX = P.x;
    lastZ = P.z;
    speed += ((mv < 6 ? mv : 0) - speed) * Math.min(1, dt * 8);
    me.root.position.set(P.x, P.y, P.z);
    let d = P.yaw - turn;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    turn += d * Math.min(1, dt * 9);
    me.root.rotation.y = -turn;
    me.root.visible = true;
    const pn = speed > 0.25 ? "walk" : "stand";
    if (me.pn !== pn) {
      me.pn = pn;
      me.play?.(pn, { loop: true, fade: 0.3 });
    }
    head.copy(look).multiplyScalar(4).add(eye);
    me.look?.(head);
    let a2 = -1, b2 = -1, da = 0.25, db = 0.25;
    for (let k = 0; k < 8; k++) {
      const f = (look.x * NX[k] + look.z * NZ[k]) / (Math.hypot(look.x, look.z) || 1);
      if (f > da) {
        b2 = a2;
        db = da;
        a2 = k;
        da = f;
      } else if (f > db) {
        b2 = k;
        db = f;
      }
    }
    if (low()) b2 = -1;
    for (let i = 1; i < 6; i++) {
      const on = i <= others, h = on ? person(i) : people[i];
      if (!h) continue;
      if (on && !h.at) {
        const at = Math.atan2(P.x, -P.z), s = i % 2 ? 1 : -1, w = at + s * (0.42 + 0.36 * (i - 1 >> 1)) + 0.05 * Math.sin(i * 7), r = 1.42 + 0.16 * (i % 3);
        h.at = { x: Math.sin(w) * r, z: -Math.cos(w) * r };
        h.root.position.set(h.at.x, DECK, h.at.z);
        h.root.rotation.y = -(a2 >= 0 ? Math.atan2(NX[a2], -NZ[a2]) : at);
        h.play?.("stand", { loop: true, fade: 0 });
      } else if (!on) h.at = null;
      h.root.visible = on;
      if (on) {
        head.set(P.x, P.y + 1.6, P.z);
        const k = a2 < 0 ? 0 : a2, q = 2 * (D - head.x * NX[k] - head.z * NZ[k]);
        head.x += q * NX[k];
        head.z += q * NZ[k];
        h.look?.(head);
      }
    }
    api.others = Math.min(5, others);
    api.panes[0] = a2;
    api.panes[1] = b2;
    U.uMirK.value.set(a2, b2);
    U.uMirP.value.copy(c2.projectionMatrix);
    for (const h of people) if (h?.root.visible) h.root.updateMatrixWorld(true);
    if (a2 >= 0) mirror(0, a2);
    if (b2 >= 0) mirror(1, b2);
  };
  api.reset = () => {
    hide();
    for (const h of people) if (h) h.at = null;
    U.uVeil.value = 0;
  };
  return api;
}

// js/world/rooms.js
var DECK2 = TOP + 21.6;
var BEDS = [null, "made", "slept", "wet", "rope", "dents"];
var THREE_AM = [4.9, 5.3];
function create(ctx) {
  const S = ctx.state, P = S.player, bus = ctx.bus, V = ctx.THREE.Vector3, v = new V(), w = new V();
  let nights = null, frame = null, glass = null, air = null, tick = 0, slow = 0, cam = null;
  const look = { beds: "made", tools: "outlines", mug: "steam", photos: 1, frame: 0 }, radio = { on: false, heard: [], t: 0, next: 0, n: 0 }, figure = { on: false, seen: false, t: 0, away: 0, h: null }, panes = { others: 0, t: 0, away: 9, round: 0 };
  const api = { look, radio, figure, glass: panes, dock: null, him: false, warm: 1, get nights() {
    return nights;
  }, get drawn() {
    return glass;
  }, get frame() {
    return frame;
  } };
  const snd = (n2, p, o) => ctx.sys.audio?.play?.(n2, { pos: p, ...o }), at = (n2, x, y, z) => ctx.sys.tower?.anchor?.(n2, new V()) || new V(x, y, z), night = () => S.run.night || 1, saw = (k) => {
    const f = S.run.flags;
    (f.saw ||= {})[k] = (f.saw[k] || 0) + 1;
  }, inT = () => P.room !== "outside" && P.room !== "wreck";
  const dice = (k) => {
    let h = (S.run.seed ^ Math.imul(night() * 73 + k, 2654435761)) >>> 0;
    h ^= h >>> 15;
    h = Math.imul(h, 2246822519) >>> 0;
    h ^= h >>> 13;
    return (h >>> 0) / 4294967296;
  };
  api.init = async () => {
    const T = ctx.sys.tower;
    if (ctx.renderer && T?.ready) {
      nights = makeNights(ctx, T);
      frame = makeFrame(ctx, T);
      glass = makeGlass(ctx, T);
    }
    const { add } = makeSpots(ctx), an = (n2, x, y, z) => anchorPos(ctx, "tower", n2, x, y, z);
    add({ id: "mug", pos: an(["mug"], 1.02, TOP + 0.8, 0.09), radius: 1.5, label: "Touch the mug", when: () => P.room === "kitchen" && !P.carry, use() {
      saw("mug");
      note(ctx, look.mug === "cold" ? "It is cold." : "It is still hot.");
      snd("click", v.set(1.02, TOP + 0.8, 0.09), { gain: 0.12, rate: 0.6 });
    } });
    const hole = new V(0, TOP + 1.55, 3.9);
    add({ id: "slot.look", pos: hole, radius: 1.7, cone: 0.965, label: "Look through the slot", hold: 0.3, when: () => P.room === "kitchen" && S.door.open < 0.1 && S.door.hp > 0 && !P.carry && !ctx.sys.interact?.has?.("door.slot"), use() {
      const T2 = ctx.sys.tower;
      T2?.slot?.(true);
      snd("click", hole, { gain: 0.5, rate: 0.7 });
      let near = false;
      for (const e of S.enemies) if (!e.gone && !e.inside && Math.hypot(e.x, e.z - 5.3) < 3.2 && e.y < TOP + 3) near = true;
      saw("slot");
      note(ctx, near ? "Something wet is leaning on the other side." : night() === 2 ? "White. Nothing else." : "Nobody. The path, and then the dark.");
      ctx.after(5, () => {
        if (!ctx.sys.interact?.has?.("door.slot")) {
          T2?.slot?.(false);
          snd("click", hole, { gain: 0.35, rate: 0.6 });
        }
      });
    } });
    for (let i = 1; i <= 4; i++) {
      const b2 = at(`bed_${i}_lie`, [0, 1.39, 1.39, -0.52, -0.52][i], TOP + (i % 2 ? 4.12 : 4.96) + 7.2, i < 3 ? 2.23 : 2.58);
      add({ id: "bed." + i, pos: b2, radius: 1.5, label: "Lay a hand on the bed", hold: 0.6, when: () => P.room === "bunk" && !P.carry && S.mode === "night", use() {
        const warm = i === api.warm;
        saw(warm ? "warmBed" : "coldBed");
        snd("cloth", b2, { gain: 0.35 });
        note(ctx, warm ? "This one is warm." : look.beds === "wet" ? "Cold, and wet through." : "Cold.");
        if (warm) snd("creak", v.copy(b2).setY(b2.y + 3.2), { gain: 0.3, delay: 1.4 });
      } });
    }
    add({ id: "radio.power", pos: an(["radio_knob_1", "radio"], -0.9, TOP + 8.4, -2.49), radius: 1.5, label: () => radio.on ? "Turn the radio off" : "Turn the radio on", when: () => P.room === "radio" && night() !== 4, use() {
      power(!radio.on);
    } });
    add({ id: "radio.plug", pos: an(["radio_plug", "radio_back"], -0.17, TOP + 8.3, -3), radius: 1.3, label: "Look behind the radio", hold: 0.5, when: () => P.room === "radio", use() {
      saw("plug");
      note(ctx, 'The plug is taped to the back. The tape says "don’t".');
    } });
    const fz = at("fuse_8", 0.96, TOP + 19.6, 2.55);
    add({ id: "fuse.him", pos: fz, radius: 1.25, label: () => api.him ? "Put it back" : "Pull the fuse marked HIM", hold: 0.5, when: () => P.room === "service" && S.lamp.fuses === 4 && !S.lamp.breaker && !P.carry, use() {
      set(!api.him);
      saw("him");
      snd(api.him ? "click" : "switch", fz, { gain: 0.5 });
      if (api.him) ctx.after(1.2, () => note(ctx, "Nothing goes out."));
    } });
    const set = (out) => {
      api.him = out;
      nights?.him(out);
      bus.emit("rooms:him", { out });
    };
    api.pullHim = set;
    for (const [id, n2, x, y, z] of [["kitchen", "cradle_kitchen", 3.38, TOP + 1.4, 1.43], ["lamp", "cradle_lamp", -2.36, TOP + 22.75, -0.98]]) {
      const p = at(n2, x, y, z);
      add({ id: "cradle." + id, pos: p, radius: 1.7, label: () => api.dock === id ? "Take the flashlight" : "Put the flashlight in its cradle", when: () => S.mode === "night" && (api.dock === id || !api.dock && !P.noLight && P.battery < 0.97), use() {
        api.dock === id ? undock() : dock(id, p);
      } });
    }
  };
  function power(on) {
    if (radio.on === on) return;
    radio.on = on;
    radio.t = 0;
    radio.next = 24 + 14 * dice(500 + radio.n);
    const p = at("radio_front", -0.4, TOP + 8.3, -1.9);
    p.y = TOP + 8.3;
    snd("click", p, { gain: 0.6 });
    if (air) {
      air.stop?.(0.3);
      air = null;
    }
    if (on) air = ctx.sys.audio?.play?.("static", { pos: p, gain: 0.1, loop: true, ref: 1.6 }) || null;
    bus.emit(on ? "radio:on" : "radio:off", {});
  }
  function answer() {
    const V_ = ctx.sys.voice, said = (S.run.flags.said || []).map((i) => i.length < 3 ? "reply.n1." + i : i).filter((i) => V_?.line?.(i)), id = radio.n === 0 || !said.length ? said.length ? said[Math.floor(dice(90 + radio.n) * said.length)] : "copy.radio" : radio.n % 3 === 2 ? "copy.radio" : said[Math.floor(dice(90 + radio.n) * said.length)];
    if (!V_?.line?.(id)) return false;
    radio.n++;
    radio.heard.push(id);
    const p = at("radio_front", -0.4, TOP + 8.3, -1.9).clone();
    p.y = TOP + 8.3;
    snd("static", p, { gain: 0.5, ref: 5, loop: false });
    ctx.after(0.7, () => {
      if (radio.on) V_.say(id, { pos: p, gain: 1.6, wait: false });
    });
    if (radio.n === 1) note(ctx, "someone is talking on the radio, in your voice");
    saw("copy");
    bus.emit("radio:answer", { id });
    return true;
  }
  bus.on("interact:done", (m2) => {
    if (m2.id === "radio.ask" && night() !== 4) power(true);
  });
  function dock(id, p) {
    api.dock = id;
    P.flash = false;
    P.noLight = true;
    nights?.torch(p);
    snd("click", p, { gain: 0.6, rate: 0.8 });
    bus.emit("torch:dock", { at: id });
  }
  function undock(quiet) {
    if (!api.dock) return;
    api.dock = null;
    P.noLight = false;
    if (!quiet) {
      P.flash = true;
      ctx.sys.audio?.play?.("click", { gain: 0.5 });
    }
    nights?.torch(null);
    bus.emit("torch:dock", { at: null });
  }
  function door(dt) {
    const h = S.clock.h, high = Math.abs(P.y - DECK2) < 0.8 && Math.hypot(P.x, P.z) > 2.6 && Math.hypot(P.x, P.z) < 4.3, due = S.mode === "night" && high && h >= THREE_AM[0] && h <= THREE_AM[1] && !figure.gone;
    if (!figure.on) {
      if (!due) return;
      for (const e of S.enemies) if (!e.gone && Math.hypot(e.x, e.z - 5.3) < 3.5 && e.y < TOP + 3) return;
      figure.on = true;
      figure.t = figure.away = 0;
      figure.x = 0.15;
      figure.z = 5.75;
      bus.emit("rooms:figure", { on: true });
      return;
    }
    figure.t += dt;
    const dx = figure.x - P.x, dy = TOP + 1.6 - P.y - P.eye, dz = figure.z - P.z, l = Math.hypot(dx, dy, dz), cp = Math.cos(P.pitch), see = (Math.sin(P.yaw) * cp * dx + Math.sin(P.pitch) * dy - Math.cos(P.yaw) * cp * dz) / l;
    if (see > 0.86) {
      figure.away = 0;
      if (!figure.seen && see > 0.93) {
        figure.seen = true;
        saw("coat");
      }
    } else figure.away += dt;
    if (!high || figure.seen && figure.away > 1.6 || !due && figure.away > 0.4) {
      figure.on = false;
      figure.gone = figure.seen;
      bus.emit("rooms:figure", { on: false });
      figure.h?.dispose?.();
      figure.h = null;
    }
  }
  function drawDoor() {
    if (!figure.on || figure.h || !ctx.renderer) {
      if (figure.h) {
        w.set(P.x, P.y + P.eye, P.z);
        figure.h.look?.(w);
      }
      return;
    }
    const y = ctx.sys.physics?.groundAt?.(figure.x, figure.z, TOP + 0.6) ?? TOP;
    figure.h = ctx.sys.humans?.spawn?.("keeper", { pos: v.set(figure.x, y, figure.z), yaw: Math.PI * 0.02, lod: 1, seed: 41 }) || null;
    figure.h?.play?.("stand", { loop: true, fade: 0 });
    figure.h?.look?.(w.set(P.x, P.y + P.eye, P.z));
  }
  function count(dt) {
    const on = P.room === "lamp" && S.lamp.level > 0.3, c2 = -Math.sin(P.yaw) * P.x + Math.cos(P.yaw) * P.z < -0.35 * Math.hypot(P.x, P.z) || Math.hypot(P.x, P.z) < 1.2;
    if (!on) {
      panes.away = 9;
      if (panes.others) {
        panes.others = 0;
      }
      return;
    }
    if (!c2) {
      panes.away += dt;
      return;
    }
    if (panes.away > 4) {
      const n2 = night(), r = dice(200 + panes.round++), late = S.clock.h > 4;
      let k = 0;
      if (n2 === 2) k = r < 0.3 ? 1 : 0;
      else if (n2 === 3) k = r < 0.3 ? 0 : late && r > 0.7 ? 2 : 1;
      else if (n2 === 4) k = r < 0.25 ? 0 : 2;
      else if (n2 >= 5) k = 2 + Math.floor(r * 4);
      if (n2 === 2 && !late && panes.round < 3) k = 0;
      panes.others = k;
      if (k) {
        saw("glass");
        bus.emit("rooms:glass", { others: k });
      }
    }
    panes.away = 0;
  }
  api.fixed = (dt) => {
    if (S.mode !== "night") {
      if (figure.on) {
        figure.on = false;
        figure.h?.dispose?.();
        figure.h = null;
      }
      return;
    }
    door(dt);
    count(dt);
    if (api.dock) {
      const was = P.battery;
      ctx.sys.player?.charge?.(dt);
      P.flash = false;
      if (was < 1 && P.battery >= 1) {
        ctx.sys.audio?.play?.("click", { gain: 0.35, pos: at(api.dock === "lamp" ? "cradle_lamp" : "cradle_kitchen", 0, TOP, 0) });
        bus.emit("torch:full", {});
      }
    }
    if ((slow += dt) < 0.25) return;
    const d = slow;
    slow = 0;
    if (radio.on) {
      if (P.room === "radio") radio.t = Math.min(radio.t, 6);
      else {
        radio.t += d;
        if (radio.t > radio.next && !ctx.sys.voice?.busy && S.clock.running) {
          if (answer()) {
            radio.t = 0;
            radio.next = 45 + 50 * dice(40 + radio.n);
          } else radio.t = radio.next - 5;
        }
      }
    }
    if (api.him && P.room !== "service") {
      api.pullHim(false);
    }
    if (inT() && (tick -= d) < 0) {
      const n2 = night(), y = Math.round((P.y - TOP) / 3.6);
      tick = 1.3 + 2.2 * dice(Math.floor(ctx.time.now * 3));
      if (n2 === 4 && P.room === "service") {
        tick = 0.6 + S.clock.h * 0.5 + tick * 0.4;
        snd("tick", at("fusebox_front", 0.87, TOP + 19.4, 2.3).setY(TOP + 19.4), { gain: 0.3, rate: 0.8 + 0.3 * dice(7 + Math.floor(ctx.time.now)) });
      } else if (P.room === "workshop") {
        tick += 2.5;
        snd("tick", at("vice", 0.58, TOP + 4.5, 2.9), { gain: 0.13, rate: 0.6 + 0.5 * dice(3 + Math.floor(ctx.time.now)) });
      } else if (n2 === 3 && look.beds === "wet" && Math.abs(y - 3) <= 1) {
        const b2 = 1 + Math.floor(dice(5 + Math.floor(ctx.time.now)) * 4);
        snd("drip", at(`bed_${b2}_lie`, 0, TOP + 11, 2.4), { gain: P.room === "bunk" ? 0.4 : 0.2, ref: 2 });
        tick *= 0.7;
      } else if (P.room === "bunk") {
        tick += 7;
        if (dice(9 + Math.floor(ctx.time.now)) < 0.5) snd("creak", at(`bed_${api.warm}_lie`, 0, TOP + 11, 2.4), { gain: 0.12, rate: 1.5 });
      }
    }
  };
  api.update = (dt) => {
    drawDoor();
    frame?.update(dt);
    glass?.update(dt, panes.others);
  };
  api.reset = () => {
    const n2 = night();
    undock(true);
    power(false);
    Object.assign(radio, { heard: [], t: 0, n: 0 });
    if (figure.h) figure.h.dispose?.();
    Object.assign(figure, { on: false, seen: false, gone: false, t: 0, away: 0, h: null });
    Object.assign(panes, { others: 0, away: 9, round: 0 });
    tick = 2;
    slow = 0;
    Object.assign(look, { beds: BEDS[Math.min(5, n2)], tools: n2 === 2 ? "size" : "outlines", mug: n2 >= 5 ? "cold" : "steam", photos: n2 >= 5 ? 20 : n2, frame: Math.min(4, n2 - 1) });
    api.warm = n2 === 2 ? 3 : 1 + Math.floor(dice(1) * 4);
    if (api.him) api.pullHim(false);
    nights?.set(n2, look);
    frame?.set(look.frame);
    glass?.reset();
    if (n2 === 4) ctx.sys.tower?.setRoomLight?.("kitchen", 0);
    bus.emit("rooms:night", { look });
  };
  return api;
}
export {
  create as default
};
