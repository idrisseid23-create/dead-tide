import {
  note,
  setCarry
} from "../core/part-KDRHLFE6.js";
import {
  Kit,
  rnd
} from "../core/part-6NO47MMP.js";
import {
  PLACES
} from "../core/part-QM752ERP.js";
import "../core/part-M3WFDSJA.js";

// js/world/wreck.js
import * as THREE2 from "three";

// js/world/wreck-build.js
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
var PITCH = 0.26;
var LIST = 0.07;
var YAW = 1.2;
var KEEL = -0.3;
var SHIFT = 3.2;
var DECK = 3.5;
var CEIL = 5.72;
var MAIN = 5.86;
var HOLD = 0.9;
var END = 13.5;
var TILT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -YAW, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(PITCH, 0, LIST)));
var clamp = (v, a, b) => v < a ? a : v > b ? b : v;
var BLACK = 2828326;
var RUST = 5912099;
var DRUST = 4532251;
var CREAM = 9143920;
var GREEN = 5069388;
var BROWN = 4863784;
var BRASS = 9073728;
var CLOTH = 7304296;
var FUR = 11120802;
var top = (z) => MAIN + 0.95 + 1.1 * Math.pow(clamp((-5 - z) / 8.5, 0, 1), 1.6);
function half(y, z) {
  const zs = -13.5 + (1 - clamp(y / 7.8, 0, 1)) * 3.4, t = clamp((z - zs) / 10.5, 0, 1);
  if (t <= 0) return 0;
  const B = 4.6 * (1 - Math.pow(1 - t, 2.3)), mid = Math.pow(clamp(y / 2.5, 0, 1), 0.42), bow = Math.pow(clamp(y / 7.8, 0, 1), 0.85);
  return B * (bow + (mid - bow) * Math.pow(t, 0.7));
}
function buildWreck(ctx, root, { an, objects }) {
  const D = ctx.renderer, k = new Kit(ctx, root), cols = [], out = {}, c = new THREE.Vector3(PLACES.wreck[0], KEEL, PLACES.wreck[1]).add(new THREE.Vector3(0, 0, -SHIFT).applyAxisAngle(new THREE.Vector3(0, 1, 0), -YAW));
  k.base.compose(c, TILT, new THREE.Vector3(1, 1, 1));
  out.base = k.base.clone();
  out.inv = k.base.clone().invert();
  out.centre = c;
  const sol = (x, y, z, hx, hy, hz, rx = 0, ry = 0) => {
    const g = new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2);
    g.rotateX(rx);
    g.rotateY(ry);
    g.translate(x, y, z);
    cols.push(g);
  };
  const V = (x, y, z) => k.world(x, y, z);
  const box = (m, at, s, o) => k.box(m, at, s, o);
  if (D) for (const sd of [1, -1]) for (let r = 0; r < 10; r++) for (let z = END; z > -13.6; ) {
    const L = rnd(1.5, 2.3), z1 = z - L, torn = z > 11, lost = r > 1 && r < 5 && z < 9 && z > -6 && rnd() < 0.07 || torn && rnd() < 0.42 || r > 7 && rnd() < 0.12, y0 = r / 10, y1 = (r + 1) / 10 + 0.012;
    if (!lost) {
      const p = [], uv = [], ix = [], n2 = 5, off = 0.012 + r % 2 * 0.014 + rnd(0, 8e-3), bend = torn ? rnd(0.05, 0.5) : 0;
      for (let j = 0; j <= n2; j++) for (const u of [y0, (y0 + y1) / 2, y1]) {
        const q = j / n2, zz = z - L * q + (torn && j === 0 ? rnd(-0.5, 0.7) : 0), y = u * top(zz), w = half(y, zz), fl = torn ? bend * Math.pow(1 - q, 2) * (r % 3 - 1) : 0;
        p.push(sd * (w + off + fl), y + fl * 0.2, Math.max(zz, -13.5 + (1 - clamp(y / 7.8, 0, 1)) * 3.4));
        uv.push(zz * 0.5, y * 0.5);
      }
      for (let j = 0; j < n2; j++) for (let i = 0; i < 2; i++) {
        const a = j * 3 + i;
        sd > 0 ? ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4) : ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(ix);
      g.computeVertexNormals();
      k.geo(g, "iron:two", { tint: r < 4 || rnd() < 0.3 ? rnd() < 0.5 ? RUST : DRUST : BLACK, vary: 0.35 });
    }
    z = z1;
  }
  for (let z = 12.6; z > -11; z -= 1.05) for (const sd of [1, -1]) k.pipe("iron", [0.03, 0.15, 0.3, 0.5, 0.75, 0.98].map((u) => {
    const y = 0.1 + u * 5.6;
    return [sd * Math.max(0.02, half(y, z) - 0.07), y, z];
  }), 0.045, { tint: DRUST, sides: 4, seg: 9 });
  k.pipe("iron", [[0, 0.02, 13.2], [0, 0.02, -9.6], [0, 2.6, -11.6], [0, 5.5, -13], [0, 7.9, -13.62]], 0.11, { tint: DRUST, sides: 6, seg: 40 });
  for (const sd of [1, -1]) k.pipe("iron", Array.from({ length: 16 }, (_, i) => {
    const z = 12.4 - i * 1.72;
    return [sd * (half(top(z), z) + 0.02), top(z) + 0.03, z];
  }), 0.055, { tint: RUST, sides: 6 });
  const well = (x, z) => x > 0.66 && x < 1.9 && z < 2.5 && z > -1.35;
  const deck = (y, z0, z1, mat, tint, skip) => {
    for (let z = z0; z > z1; z -= 0.62) {
      const zz = z - 0.31, w = Math.min(half(y, z), half(y, z - 0.62)) - 0.05;
      if (w < 0.2) continue;
      for (let x = -w; x < w - 0.02; ) {
        let L = Math.min(w - x, rnd(1, 2.2));
        if (skip && zz < 2.5 && zz > -1.35) {
          if (x < 0.66 && x + L > 0.66) L = 0.66 - x;
          else if (x >= 0.66 && x < 1.9) {
            x = 1.9;
            continue;
          }
        }
        if (L > 0.03 && rnd() > (z > 11.6 ? 0.3 : 0.012)) for (let s = 0; s < 3; s++) box(mat, [x + L / 2, y - 0.03, z - 0.104 - s * 0.207], [L - 6e-3, 0.05, 0.2], { tint, ch: 4e-3, vary: 0.2 });
        x += Math.max(L, 0.05);
      }
    }
  };
  if (D) {
    deck(DECK, 13.1, -11, "wood", BROWN, true);
    deck(MAIN + 0.05, 13, -12.6, "wood", 5722175, false);
    for (let z = 12.4; z > -11; z -= 1.05) for (const y of [DECK - 0.13, CEIL + 0.03]) {
      const w = half(y, z) - 0.1;
      if (y < 5 && z < 2.6 && z > -1.4) {
        box("iron", [(-w + 0.66) / 2, y, z], [w + 0.66, 0.14, 0.07], { tint: DRUST });
        box("iron", [(1.9 + w) / 2, y, z], [w - 1.9, 0.14, 0.07], { tint: DRUST });
      } else box("iron", [0, y, z], [w * 2, 0.14, 0.07], { tint: DRUST });
    }
    for (let z = 10; z > -7; z -= 0.62) {
      const w = half(HOLD, z) - 0.05;
      box("iron", [0, HOLD - 0.03, z - 0.31], [w * 2, 0.05, 0.61], { tint: DRUST, vary: 0.3 });
    }
  }
  const slab = (y, z0, z1, x0, x1) => sol((x0 + x1) / 2, y - 0.1, (z0 + z1) / 2, (x1 - x0) / 2, 0.1, Math.abs(z0 - z1) / 2);
  slab(DECK, 13.6, 2.5, -4.6, 4.6);
  slab(DECK, 2.5, -1.35, -4.6, 0.66);
  slab(DECK, 2.5, -1.35, 1.9, 4.6);
  slab(DECK, -1.35, -11.5, -4.6, 4.6);
  slab(MAIN + 0.05, 13.2, -13, -4.6, 4.6);
  slab(HOLD, 11, -8, -4.6, 4.6);
  for (const sd of [1, -1]) for (let z = 12.5; z > -12; z -= 1.5) {
    sol(sd * (half(4.6, z - 0.75) + 0.05), 4.6, z - 0.75, 0.12, 1.3, 0.78);
    if (z > -7) sol(sd * (half(2, z - 0.75) + 0.02), 2.1, z - 0.75, 0.12, 1.3, 0.78);
  }
  sol(0, 2.1, -7.3, 4.6, 1.3, 0.12);
  sol(0, 1.9, 10.3, 4.6, 1, 0.12);
  for (const sd of [1, -1]) for (let z = 12; z > -13; z -= 2) sol(sd * half(top(z), z - 1), MAIN + 0.6, z - 1, 0.08, 0.6, 1.02);
  const wall = (x0, z0, x1, z1, doors = [], tint = CREAM) => {
    const along = x0 === x1, a0 = along ? Math.min(z0, z1) : Math.min(x0, x1), a1 = along ? Math.max(z0, z1) : Math.max(x0, x1), H = CEIL - DECK, put = (a, b, y0, y1) => {
      if (b - a < 0.02) return;
      const m = (a + b) / 2, y = DECK + (y0 + y1) / 2;
      sol(along ? x0 : m, y, along ? m : z0, along ? 0.035 : (b - a) / 2, (y1 - y0) / 2, along ? (b - a) / 2 : 0.035);
      if (!D) return;
      for (let q2 = a; q2 < b - 0.01; q2 += 0.46) {
        const w = Math.min(0.46, b - q2), at = along ? [x0, y, q2 + w / 2] : [q2 + w / 2, y, z0];
        box("metalpaint", at, along ? [0.045, y1 - y0, w - 8e-3] : [w - 8e-3, y1 - y0, 0.045], { tint: rnd() < 0.16 ? 6970694 : tint, vary: 0.22, ch: 8e-3, dark: 0.3 });
      }
    };
    let q = a0;
    for (const [dc, dw] of [...doors].sort((m, n2) => m[0] - n2[0])) {
      put(q, dc - dw / 2, 0, H);
      put(dc - dw / 2, dc + dw / 2, 1.95, H);
      if (D) for (const e of [-1, 1]) box("wood", along ? [x0, DECK + 0.98, dc + e * (dw / 2 - 0.02)] : [dc + e * (dw / 2 - 0.02), DECK + 0.98, z0], along ? [0.1, 1.96, 0.05] : [0.05, 1.96, 0.1], { tint: BROWN });
      q = dc + dw / 2;
    }
    put(q, a1, 0, H);
    if (D) {
      const L = a1 - a0, m = (a0 + a1) / 2;
      for (const y of [DECK + 0.05]) {
        let p = a0;
        for (const [dc, dw] of [...doors, [a1 + 9, 0]].sort((u, v) => u[0] - v[0])) {
          const e = Math.min(a1, dc - dw / 2);
          if (e - p > 0.03) box("wood", along ? [x0, y, (p + e) / 2] : [(p + e) / 2, y, z0], along ? [0.075, 0.12, e - p] : [e - p, 0.12, 0.075], { tint: BROWN });
          p = dc + dw / 2;
        }
      }
    }
  };
  const edge = (z) => half(4.6, z) - 0.05, door = (x, z, side, ang, tint = GREEN) => {
    if (!D) return;
    const g = new Kit(ctx, k.g);
    g.base.copy(k.base).multiply(new THREE.Matrix4().makeTranslation(x, DECK, z)).multiply(new THREE.Matrix4().makeRotationY(ang));
    g.parts = k.parts;
    g.box("wood", [side * 0.4, 0.98, 0], [0.8, 1.9, 0.04], { tint });
    for (const y of [0.5, 1.4]) g.box("wood", [side * 0.4, y, 0.022], [0.56, 0.62, 0.012], { tint: BROWN });
    g.cyl("brass", [side * 0.72, 0.95, 0.045], 0.026, 0.04, { tint: BRASS, rot: [1.57, 0, 0] });
  };
  wall(-0.66, 12, -0.66, -7.8, [[8, 0.95], [1, 0.95], [-5, 0.9]]);
  wall(0.66, 12, 0.66, -7.8, [[9, 0.95], [3, 0.95]]);
  wall(-0.66, -7.8, 0.66, -7.8, [[0, 0.9]]);
  wall(-edge(-7.8), -7.8, -0.66, -7.8);
  wall(0.66, -7.8, edge(-7.8), -7.8);
  for (const z of [11.6, 4.8, -2.8]) wall(-edge(z), z, -0.66, z);
  for (const z of [11.6, 6.3, -1.45]) wall(0.66, z, edge(z), z);
  wall(0.66, 3.55, edge(3.55), 3.55);
  wall(1.96, 3.55, 1.96, -1.45);
  door(-0.66, 8.45, -1, 0.35);
  door(-0.66, 1.45, -1, 1.2);
  door(-0.66, -4.58, -1, 0.5);
  door(0.66, 9.45, 1, -0.4);
  door(0.45, -7.84, -1, -1.45, 6978160);
  const SX = 1.3, n = 13;
  for (let i = 0; i < n; i++) {
    const z = 2.4 - (i + 0.5) * 0.254, y = DECK - (i + 1) * 0.2;
    box("iron", [SX, y - 0.015, z], [1.1, 0.03, 0.25], { tint: DRUST });
  }
  for (const s of [-1, 1]) {
    k.pipe("iron", [[SX + s * 0.58, DECK - 0.1, 2.5], [SX + s * 0.58, HOLD, -0.95]], 0.05, { tint: DRUST, sides: 4 });
    k.pipe("iron", [[SX + s * 0.56, DECK + 0.85, 2.5], [SX + s * 0.56, HOLD + 0.95, -0.8], [SX + s * 0.56, HOLD, -0.95]], 0.018, { tint: RUST, sides: 6 });
  }
  sol(SX, (DECK + HOLD) / 2 - 0.09, 0.75, 0.58, 0.06, 2.16, -Math.atan2(2.6, 3.3));
  {
    const x = -2.5, z = 8.1, y = DECK;
    box("wood", [x, y + 0.74, z], [1, 0.05, 3.6], { tint: BROWN });
    for (const s of [-1, 1]) {
      box("wood", [x + s * 0.5, y + 0.79, z], [0.02, 0.06, 3.6], { tint: 3812127 });
      box("wood", [x + s * 0.82, y + 0.44, z], [0.3, 0.045, 3.5], { tint: BROWN });
      for (const e of [-1.5, 1.5]) {
        box("wood", [x + s * 0.82, y + 0.22, z + e], [0.26, 0.44, 0.05], { tint: BROWN });
        box("wood", [x + s * 0.36, y + 0.37, z + e], [0.07, 0.74, 0.07], { tint: BROWN });
      }
      sol(x + s * 0.82, y + 0.22, z, 0.15, 0.22, 1.75);
    }
    sol(x, y + 0.4, z, 0.5, 0.4, 1.8);
    if (D) for (let i = 0; i < 8; i++) {
      const s = i % 2 ? 1 : -1, zz = z - 1.35 + (i >> 1) * 0.9, px = x + s * 0.28;
      k.lathe("metalpaint", [px, y + 0.768, zz], [[0, 4e-3], [0.07, 4e-3], [0.085, 0.012], [0.12, 0.02], [0.121, 0.024], [0.085, 0.017], [0, 9e-3]], { tint: 11973798, seg: 22 });
      k.lathe("metalpaint", [px - s * 0.02, y + 0.768, zz - 0.2], [[0, 3e-3], [0.034, 3e-3], [0.038, 0.085], [0.041, 0.088], [0.035, 0.086], [0.031, 0.01], [0, 8e-3]], { tint: 11118485, seg: 14 });
      box("brass", [px, y + 0.772, zz + 0.155], [0.19, 3e-3, 0.014], { tint: 7828582, ch: 1e-3 });
      box("brass", [px, y + 0.772, zz + 0.185], [0.18, 3e-3, 0.018], { tint: 7828582, ch: 1e-3 });
    }
    if (D) for (let i = 0; i < 20; i++) box("fabric", [x - 0.1 + i % 4 * 0.09 + rnd(-0.01, 0.01), y + 0.772 + (i >> 2) * 12e-4, z + 1.5 + rnd(-0.02, 0.02) - (i >> 3) * 0.14], [0.058, 12e-4, 0.088], { tint: 9274994, rot: [0, rnd(-0.4, 0.4), 0], ch: 4e-4, vary: 0.05 });
    box("iron", [-0.95, y + 1.5, 6.3], [0.1, 0.5, 0.7], { tint: RUST });
    for (let i = 0; i < 5; i++) k.cyl("metalpaint", [-0.9, y + 1.44, 6.05 + i * 0.13], 0.04, 0.08, { tint: 11118485 });
    box("wood", [-3.5, y + 0.9, 5.3], [1.2, 1.8, 0.5], { tint: BROWN });
    sol(-3.5, y + 0.9, 5.3, 0.6, 0.9, 0.25);
  }
  {
    const y = DECK, z = 11.15;
    box("wood", [2.35, y + 0.73, z], [2.5, 0.05, 0.75], { tint: BROWN });
    for (const a of [1.2, 3.5]) box("wood", [a, y + 0.36, z], [0.06, 0.72, 0.7], { tint: BROWN });
    sol(2.35, y + 0.38, z, 1.25, 0.4, 0.38);
    box("metalpaint", [2.9, y + 1.14, z + 0.1], [1, 0.74, 0.42], { tint: 4148293, ch: 0.02 });
    box("metalpaint", [1.95, y + 1, z + 0.12], [0.72, 0.48, 0.36], { tint: 3489595, ch: 0.02 });
    for (let i = 0; i < 9; i++) k.cyl(i % 3 ? "iron" : "brass", [2.5 + i % 3 * 0.3, y + 0.95 + Math.floor(i / 3) * 0.2, z - 0.125], 0.035, 0.04, { tint: i % 3 ? 1974818 : BRASS, rot: [1.57, 0, 0], seg: 12 });
    for (let i = 0; i < 3; i++) k.cyl("metalpaint", [1.72 + i * 0.22, y + 1.06, z - 0.07], 0.075, 0.02, { tint: 12170394, rot: [1.57, 0, 0], seg: 20 });
    box("wood", [1.55, y + 0.775, z - 0.2], [0.15, 0.03, 0.22], { tint: 3812127 });
    k.cyl("brass", [1.55, y + 0.81, z - 0.27], 0.018, 0.02, { tint: BRASS });
    box("brass", [1.55, y + 0.8, z - 0.19], [0.018, 8e-3, 0.17], { tint: BRASS });
    k.pipe("iron", Array.from({ length: 11 }, (_, i) => {
      const a = Math.PI * i / 10;
      return [2.15 + Math.cos(a) * 0.1, y + 0.77 + 0.015, z - 0.2 + Math.sin(a) * 0.11];
    }), 7e-3, { tint: 2236962 });
    for (const s of [-1, 1]) k.cyl("iron", [2.15 + s * 0.1, y + 0.79, z - 0.2], 0.036, 0.03, { tint: 1776411 });
    const cz = 10.15, cx = 1.95;
    k.cyl("wood", [cx, y + 0.46, cz], 0.21, 0.045, { tint: BROWN, seg: 20 });
    k.cyl("iron", [cx, y + 0.25, cz], 0.03, 0.4, { tint: DRUST });
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + 0.5;
      k.pipe("wood", [[cx, y + 0.12, cz], [cx + Math.cos(a) * 0.26, y + 0.03, cz + Math.sin(a) * 0.26]], 0.022, { tint: BROWN });
    }
    for (let i = -2; i <= 2; i++) k.pipe("wood", [[cx + i * 0.075, y + 0.48, cz - 0.18], [cx + i * 0.09, y + 0.88, cz - 0.26]], 0.011, { tint: BROWN });
    k.pipe("wood", [-0.24, -0.12, 0, 0.12, 0.24].map((q) => [cx + q, y + 0.89, cz - 0.27 + q * q * 0.6]), 0.026, { tint: BROWN });
    sol(cx, y + 0.4, cz, 0.2, 0.4, 0.2);
    if (D) {
      const g = new THREE.PlaneGeometry(0.5, 0.62, 16, 14), a = g.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const u = a.getX(i), v0 = a.getY(i) + 0.31;
        a.setZ(i, Math.sin(u * 19) * 0.018 * (1 - v0) + (v0 > 0.5 ? -(v0 - 0.5) * 0.7 : 0));
      }
      g.computeVertexNormals();
      k.geo(g, "fabric:two", { at: [cx, y + 0.62, cz - 0.31], tint: 7167842, uvs: [1, 1.2] });
    }
    for (let i = 0; i < 4; i++) box("fabric", [3.3 - i * 0.02, y + 0.775 + i * 0.012, z - 0.25], [0.22, 0.012, 0.3], { tint: 10130558, rot: [0, 0.2 - i * 0.12, 0], ch: 3e-3 });
    an("june", V(1.95, y + 1.1, 10.2));
  }
  for (let i = 0; i < 6; i++) {
    const col = i % 3, up = i > 2, z = [3.9, 1.1 - 0.9, -2][col] - (col === 0 ? 0.2 : 0), x = -edge(z) + 0.52, y = DECK + (up ? 1.3 : 0.4);
    box("wood", [x, y - 0.06, z], [0.84, 0.05, 1.95], { tint: BROWN });
    box("fabric", [x, y + 0.02, z], [0.78, 0.12, 1.88], { tint: CLOTH, ch: 0.05 });
    box("wood", [x + 0.42, y + 0.05, z], [0.03, 0.22, 1.95], { tint: BROWN });
    for (const e of [-0.97, 0.97]) if (!up) box("wood", [x + 0.4, DECK + 0.95, z + e], [0.06, 1.9, 0.06], { tint: BROWN });
    box("fabric", [x, y + 0.1, z + 0.78], [0.5, 0.1, 0.28], { tint: 9407612, ch: 0.045 });
    an("bunk." + i, V(x, y + 0.1, z));
    if (!up) sol(x, y - 0.1, z, 0.42, 0.28, 0.98);
  }
  {
    const y = DECK;
    box("wood", [-2.1, y + 0.74, -6.9], [1.4, 0.05, 0.7], { tint: BROWN });
    for (const a of [-2.7, -1.5]) box("wood", [a, y + 0.37, -6.9], [0.4, 0.72, 0.62], { tint: 4206623 });
    sol(-2.1, y + 0.38, -6.9, 0.7, 0.4, 0.35);
    box("fabric", [-2.1, y + 0.772, -6.85], [0.9, 4e-3, 0.55], { tint: 10327672, rot: [0, 0.12, 0], ch: 1e-3 });
    box("wood", [-1, y + 1.6, -7.74], [0.5, 0.08, 0.02], { tint: BROWN });
    for (let i = 0; i < 3; i++) k.cyl("brass", [-1.18 + i * 0.18, y + 1.6, -7.69], 0.012, 0.08, { tint: BRASS, rot: [1.57, 0, 0] });
    an("captain", V(-2.1, y + 0.85, -6.6));
  }
  {
    const y = DECK, z = -9.3;
    box("wood", [-0.95, y + 0.2, z], [0.74, 0.4, 1.5], { tint: 7629397 });
    box("fabric", [-0.95, y + 0.45, z], [0.7, 0.13, 1.44], { tint: 11117967, ch: 0.05 });
    for (let i = 0; i < 24; i++) box("fabric", [-1.2 + i % 4 * 0.17, y + 0.523, z + 0.58 - Math.floor(i / 4) * 0.17 - 0.12], [0.166, 0.012, 0.166], { tint: [8084048, 6254200, 9077864, 7042400, 9007450][i * 7 % 5], ch: 4e-3, vary: 0.05 });
    box("fabric", [-0.95, y + 0.56, z - 0.56], [0.48, 0.11, 0.28], { tint: 12170916, ch: 0.05 });
    box("wood", [-0.95, y + 0.45, z - 0.76], [0.74, 0.9, 0.04], { tint: 7629397 });
    sol(-0.95, y + 0.25, z, 0.37, 0.28, 0.75);
    box("wood", [0.75, y + 0.28, -10.1], [0.42, 0.55, 0.36], { tint: 7629397 });
    sol(0.75, y + 0.28, -10.1, 0.21, 0.28, 0.18);
    for (const s of [0, 0.11]) {
      box("oilskin", [-0.35 + s, y + 0.035, z + 0.4], [0.07, 0.05, 0.17], { tint: 2827298, ch: 0.018 });
    }
    box("fabric", [0.1, y + 8e-3, z + 0.1], [0.9, 0.012, 1.3], { tint: 6115144, ch: 4e-3 });
    k.cyl("brass", [0.75, y + 0.58, -10.1], 0.06, 0.05, { tint: BRASS });
    k.cyl("brass", [0.75, y + 0.82, -10.1], 0.035, 0.03, { tint: BRASS });
    for (let i = 0; i < 3; i++) k.cyl("brass", [0.75 + Math.cos(i * 2.1) * 0.05, y + 0.7, -10.1 + Math.sin(i * 2.1) * 0.05], 4e-3, 0.22, { tint: BRASS });
    out.lampAt = V(0.75, y + 0.69, -10.1);
    an("bed", V(-0.6, y + 0.6, z));
    an("annie", V(0.1, y, -9.9));
  }
  {
    const y = DECK + 1.75, z = -7.2, x = 0.42;
    k.pipe("iron", [[0.62, y + 0.2, z], [x, y + 0.24, z], [x, y + 0.12, z]], 0.016, { tint: DRUST });
    k.lathe("brass", [x, y - 0.16, z], [[0.02, 0.27], [0.06, 0.265], [0.085, 0.22], [0.095, 0.12], [0.115, 0.04], [0.145, 0], [0.135, 0], [0.1, 0.05], [0.08, 0.13], [0.06, 0.24]], { tint: BRASS, seg: 24 });
    an("clapper", V(x, y - 0.12, z));
  }
  const crate = (x, z, s, a) => {
    const y = HOLD + s / 2;
    box("wood", [x, y, z], [s, s, s], { tint: BROWN, rot: [0, a, 0] });
    if (D) for (const e of [-1, 1]) for (const f of [-1, 1]) {
      const q = new THREE.Vector3(e * s * 0.5, 0, f * (s * 0.5 - 0.05)).applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
      box("wood", [x + q.x, y, z + q.z], [0.025, s, 0.1], { tint: 5981746, rot: [0, a, 0] });
    }
    sol(x, y, z, s / 2, s / 2, s / 2, 0, a);
  };
  crate(-2, 7.3, 0.9, 0.2);
  crate(-1.9, 6.2, 0.7, 0.6);
  crate(2.3, 3.6, 0.8, -0.2);
  crate(-2.2, -3.1, 0.75, 0.3);
  crate(-1.5, -2.5, 0.5, 1);
  crate(0.3, 9.2, 0.8, 0.4);
  box("iron", [-0.1, HOLD + 0.42, -6.5], [0.72, 0.84, 0.66], { tint: 3751996, ch: 0.03 });
  k.cyl("brass", [-0.1, HOLD + 0.5, -6.14], 0.075, 0.04, { tint: BRASS, rot: [1.57, 0, 0], seg: 20 });
  sol(-0.1, HOLD + 0.42, -6.5, 0.36, 0.42, 0.33);
  k.pipe("oilskin", [[-0.4, HOLD + 0.03, -6], [0.3, HOLD + 0.04, -5.2], [-0.3, HOLD + 0.04, -4.3], [0.5, HOLD + 0.04, -3.6], [0.2, HOLD + 0.05, -2.9], [0.62, HOLD + 0.04, -2.6]], 0.02, { tint: 5978672 });
  for (let i = 0; i < 2; i++) {
    const g = new THREE.Group();
    g.name = "drum" + i;
    root.add(g);
    const d = new Kit(ctx, g);
    d.base.identity();
    d.cyl("metalpaint", [0, 0.31, 0], 0.2, 0.62, { tint: 5975845, seg: 22 });
    for (const y of [0.01, 0.22, 0.42, 0.61]) if (D) d.geo(new THREE.TorusGeometry(0.203, 0.011, 6, 26), "metalpaint", { at: [0, y, 0], rot: [1.57, 0, 0], tint: 7027244 });
    d.cyl("brass", [0.1, 0.635, 0.05], 0.03, 0.02, { tint: BRASS });
    d.build("drum" + i);
    const at = V(i ? 1.9 : 1.2, HOLD, i ? 5.3 : 7.6);
    g.position.copy(at);
    g.quaternion.copy(TILT);
    objects.set("drum" + i, g);
    an("drum." + i, at.clone().add(new THREE.Vector3(0, 0.5, 0)));
  }
  {
    const g = new THREE.Group();
    root.add(g);
    const d = new Kit(ctx, g);
    d.base.identity();
    d.cyl("brass", [0, 0, 0], 0.17, 0.018, { tint: 11901530, rot: [1.2, 0, 0], seg: 26 });
    d.pipe("brass", [[0, -0.05, 0.05], [0, -0.2, 0.1], [0.02, -0.3, 0.1]], 0.014, { tint: BRASS });
    d.build("mirror part");
    const at = V(1.35, HOLD + 0.36, -6.1);
    g.position.copy(at);
    objects.set("mirror", g);
    an("mirror", at);
    crateSmall();
  }
  function crateSmall() {
    box("wood", [1.35, HOLD + 0.05, -6.1], [0.5, 0.1, 0.4], { tint: BROWN });
  }
  {
    const y = MAIN + 0.08;
    box("wood", [0, y + 0.3, 4], [3.2, 0.6, 4.2], { tint: 4866871 });
    sol(0, y + 0.3, 4, 1.6, 0.3, 2.1);
    for (let i = 0; i < 7; i++) if (i !== 4) box("wood", [0, y + 0.63, 2.2 + i * 0.6], [3.1, 0.06, 0.57], { tint: 6116160 });
    k.cyl("iron", [0, y + 2.1, -3.2], 0.17, 4.4, { r2: 0.13, tint: DRUST, rot: [0.05, 0, 0.1], seg: 12 });
    k.pipe("iron", [[0.4, y + 4.1, -3.1], [2.4, y + 2.2, 1], [4.1, y + 0.2, 4]], 0.07, { tint: RUST });
    for (const s of [-1, 1]) {
      k.cyl("iron", [s * 0.55, y + 0.4, -8], 0.28, 0.5, { tint: DRUST, rot: [0, 0, 1.57], seg: 16 });
      box("iron", [s * 0.95, y + 0.35, -8], [0.1, 0.7, 0.5], { tint: RUST });
      k.pipe("iron", [[s * 0.5, y + 0.5, -8.3], [s * 0.9, y + 0.15, -10], [s * 1.25, y - 0.1, -11.2], [s * 1.55, y - 0.9, -11.35]], 0.035, { tint: DRUST });
    }
    sol(0, y + 0.4, -8, 1, 0.4, 0.35);
    const ax = half(4.6, -10.8) + 0.1;
    for (const s of [1]) {
      k.cyl("iron", [s * ax, 4.3, -10.9], 0.06, 1.5, { tint: DRUST });
      k.pipe("iron", [[s * ax, 3.9, -11.45], [s * ax, 3.52, -11.2], [s * ax, 3.45, -10.9], [s * ax, 3.52, -10.6], [s * ax, 3.9, -10.35]], 0.07, { tint: DRUST });
    }
    for (let z = 10; z > -10; z -= 1.3) for (const s of [-1, 1]) if (rnd() > 0.35) k.cyl("iron", [s * (half(top(z), z) - 0.05), top(z) + 0.4, z], 0.018, 0.8, { tint: RUST, rot: [rnd(-0.2, 0.2), 0, rnd(-0.2, 0.2)], seg: 6 });
  }
  const solids = mergeGeometries(cols.map((g) => g.toNonIndexed()));
  ctx.sys.physics?.addStatic?.({ geometry: solids, matrixWorld: k.base }, { surface: "wood", room: "wreck" });
  const reef = [];
  for (const [x, z, s, h] of [[99 + 8, 99 + 9, 3.2, 1.6], [99 - 1, 99 + 10, 2.4, 0.9], [99 + 14, 99 - 2, 3.6, 1.3], [99 + 2, 99 - 8, 2.6, 0.7], [99 + 19, 99 + 7, 2.2, 2.1], [99 - 7, 99 + 15, 1.9, 0.5], [99 + 12, 99 - 11, 2, 1]]) {
    if (!D) continue;
    const g = new THREE.SphereGeometry(1, 44, 30), a = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i);
      const q = 1 + 0.24 * Math.sin(v.x * 3.1 + x) * Math.sin(v.z * 2.7 + z) + 0.13 * Math.sin(v.y * 7 + x * 2 + v.x * 5) + 0.05 * Math.sin(v.z * 17 + v.x * 13) + 0.035 * Math.sin(v.y * 31 + v.x * 9);
      v.multiplyScalar(q);
      a.setXYZ(i, v.x, v.y * (v.y > 0 ? 1.15 : 1), v.z);
    }
    g.computeVertexNormals();
    reef.push([g, x, z, s, h]);
  }
  if (D) {
    const r = new Kit(ctx, root);
    r.base.identity();
    for (const [g, x, z, s, h] of reef) r.geo(g, "rock", { at: [x, h - s * 0.95, z], scale: [s, s, s * 0.8], rot: [0, x, 0], tint: 5001294, uvs: [5, 3] });
    r.build("teeth");
    k.build("marigold");
  }
  if (D) {
    const g = new THREE.BufferGeometry(), p = [], ix = [], c2 = [];
    for (let j = 0; j <= 5; j++) {
      const q2 = j / 5, w2 = 6e-3 * (1 - q2 * 0.8);
      p.push(-w2, -q2, Math.sin(q2 * 2.4) * 0.12, w2, -q2, Math.sin(q2 * 2.4) * 0.12);
      c2.push(0.55 + 0.45 * q2, 0.55 + 0.45 * q2, 0.55 + 0.45 * q2, 0.55 + 0.45 * q2, 0.55 + 0.45 * q2, 0.55 + 0.45 * q2);
      if (j < 5) {
        const b = j * 2;
        ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(c2, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const spots = [], add = (x2, y, z, L) => spots.push([x2, y, z, L]);
    for (let i = 0; i < 520; i++) add(rnd(-0.62, 0.62), CEIL - 0.02, rnd(-6.6, 12.2), rnd(0.05, 0.34));
    for (let i = 0; i < 300; i++) {
      const z = rnd(-7, 11);
      add((rnd() < 0.5 ? -1 : 1) * rnd(0.3, half(2.9, z) - 0.2), DECK - 0.18, z, rnd(0.1, 0.6));
    }
    for (let i = 0; i < 260; i++) {
      const z = rnd(5, 11.4);
      add(rnd() < 0.6 ? -rnd(0.8, edge(z)) : rnd(0.8, edge(z)), CEIL - 0.02, z, rnd(0.08, 0.4));
    }
    for (let i = 0; i < 460; i++) {
      const z = rnd(-9, 13), y = rnd(0.6, 3.2), s2 = rnd() < 0.5 ? -1 : 1;
      add(s2 * (half(y, z) + 0.04), y, z, rnd(0.15, 0.7));
    }
    for (let i = 0; i < 150; i++) add(-2.5 + (rnd() < 0.5 ? -0.51 : 0.51), DECK + 0.76, rnd(6.4, 9.8), rnd(0.05, 0.22));
    for (let i = 0; i < 160; i++) add(rnd(-3, 3), rnd(3.6, 5.6), 11.62 + rnd(0, 0.05), rnd(0.1, 0.4));
    const U = { value: 0 }, m = new THREE.MeshStandardMaterial({ color: FUR, roughness: 0.75, metalness: 0, side: THREE.DoubleSide, vertexColors: true });
    m.onBeforeCompile = (s2) => {
      s2.uniforms.wT = U;
      s2.vertexShader = "uniform float wT;\n" + s2.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position; { float ph = instanceMatrix[3].x * 3.1 + instanceMatrix[3].z * 2.3; transformed.x += sin(wT * .9 + ph) * .07 * transformed.y; transformed.z += cos(wT * .7 + ph * 1.3) * .09 * transformed.y; }");
    };
    const im = new THREE.InstancedMesh(g, m, spots.length), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), w = new THREE.Vector3();
    spots.forEach(([x2, y, z, L], i) => {
      q.setFromEuler(new THREE.Euler(rnd(-0.12, 0.12), rnd(0, 6.28), rnd(-0.12, 0.12)));
      M4.compose(k.world(x2, y, z, w), q, s.set(rnd(0.8, 1.8), L, rnd(0.6, 1.4)));
      im.setMatrixAt(i, M4);
    });
    im.computeBoundingSphere();
    im.name = "weed";
    root.add(im);
    out.weed = U;
    const cv = document.createElement("canvas");
    cv.width = 1024;
    cv.height = 160;
    const x = cv.getContext("2d");
    x.font = "600 122px Georgia, serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillStyle = "#b9b39b";
    x.save();
    x.scale(1, 1);
    x.fillText("MARIGOLD", 512, 84);
    x.restore();
    x.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 900; i++) {
      x.globalAlpha = rnd(0.2, 1);
      x.beginPath();
      x.ellipse(rnd(0, 1024), rnd(0, 160), rnd(1, 9), rnd(1, 15), 0, 0, 7);
      x.fill();
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    const nm = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.8, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
    for (const sd of [1, -1]) {
      const pg = new THREE.PlaneGeometry(3.6, 0.56, 18, 3), a = pg.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const u = a.getX(i), vv = a.getY(i), z = -7.4 + sd * -u * -1 * 1, yy = 5.55 + vv;
        a.setXYZ(i, sd * (half(yy, z) + 0.055), yy, z);
      }
      pg.computeVertexNormals();
      const mm = new THREE.Mesh(pg, nm);
      mm.applyMatrix4(k.base);
      mm.name = "her name";
      root.add(mm);
    }
  }
  an("board", V(0, DECK, 12.1));
  an("load", V(0, DECK + 0.5, 12.6));
  an("stairs", V(0.3, DECK, 3));
  an("knocking", V(-2.5, DECK + 0.8, 8));
  an("deck", V(0, MAIN + 0.1, -5));
  an("wreck.mirror", V(1.35, HOLD + 0.36, -6.1));
  out.patrol = [[-1, -4.8], [-0.6, 0], [-1, 4.6], [0.6, 6.6], [1.1, 3], [0.2, -1.6], [1.2, -4.6]].map(([x, z]) => {
    const q = V(x, HOLD, z);
    return [q.x, q.z, q.y];
  });
  out.floor = (x, z, y) => {
    const q = new THREE.Vector3(x, y, z).applyMatrix4(out.inv), L = q.y < DECK - 0.9 ? HOLD : DECK;
    return new THREE.Vector3(q.x, L, q.z).applyMatrix4(k.base).y;
  };
  return out;
}

// js/world/wreck.js
function create(ctx) {
  const S = ctx.state, P = S.player, anchors = /* @__PURE__ */ new Map(), objects = /* @__PURE__ */ new Map(), v = new THREE2.Vector3(), q = new THREE2.Vector3();
  let root = null, W = null, lamp = null, glow = null, knock = 20;
  const D = { taken: [false, false], boat: 0, loose: [] };
  const boat = () => ctx.sys.player?.rowing || ctx.sys.player?.boat?.B || ctx.sys.player?.boatState || null, local = (x, y, z) => W ? q.set(x, y, z).applyMatrix4(W.inv) : q.set(0, 0, 99);
  const api = {
    drums: D,
    anchor(n, out) {
      const a = anchors.get(n);
      return a ? out.copy(a) : null;
    },
    object: (n) => objects.get(n) || null,
    blocks(x, z) {
      if (S.run.night === 5) return false;
      const l = local(x, 0, z);
      return l.z < END + 0.9 && l.z > -14 && Math.abs(l.x) < Math.max(0.6, half(3, l.z)) + 1.1;
    },
    landing(x, z) {
      if (S.run.night === 5) return false;
      const l = local(x, 0, z);
      return l.z > END - 1 && l.z < END + 5.5 && Math.abs(l.x) < 5.5;
    },
    inside(p) {
      if (!W || Math.hypot(p.x - PLACES.wreck[0], p.z - PLACES.wreck[1]) > 22) return false;
      const l = local(p.x, p.y + 0.5, p.z);
      return l.z < END && l.z > -12 && l.y > 0.3 && l.y < 5.9 && Math.abs(l.x) < half(Math.max(1, l.y), l.z) + 0.2;
    },
    world: (x, y, z, o = new THREE2.Vector3()) => o.set(x, y, z).applyMatrix4(W.base),
    floorY: (x, z, y) => W ? W.floor(x, z, y) : 0,
    patrol: () => W?.patrol || [[PLACES.wreck[0], PLACES.wreck[1], 1]],
    dryRoom: () => {
      const l = local(P.x, P.y + 0.5, P.z);
      return l.z < -7.9 && l.z > -11.5 && l.y > 3;
    },
    async init() {
      root = new THREE2.Group();
      root.name = "wreck";
      ctx.scene.add(root);
      W = buildWreck(ctx, root, { an: (n, p) => anchors.set(n, p), objects });
      if (ctx.renderer) {
        glow = new THREE2.MeshStandardMaterial({ color: 1708552, emissive: 16761466, emissiveIntensity: 2.4, roughness: 0.5 });
        const g = new THREE2.Mesh(new THREE2.SphereGeometry(0.034, 14, 10), glow);
        g.scale.y = 1.5;
        g.position.copy(W.lampAt);
        root.add(g);
        lamp = ctx.sys.lights?.practical?.({ pos: W.lampAt.clone(), color: "#ffbe7a", intensity: 9, flicker: 0.08, room: "wreck", range: 6 });
      }
      const I = ctx.sys.interact, add = (d) => I?.add?.(d) ?? ctx.workSpots?.set(d.id, d), at = (n) => (o) => {
        const a = anchors.get(n);
        return a ? o.copy(a) : o.set(0, -99, 0);
      }, snd = (n, p) => ctx.sys.audio?.play?.(n, { pos: p });
      for (const i of [0, 1]) add({ id: "drum.take." + i, pos: at("drum." + i), radius: 2, label: "Lift the drum", hold: 1.2, when: () => !D.taken[i] && !P.carry && S.run.night >= 4, use() {
        D.taken[i] = true;
        setCarry(ctx, "drum");
        snd("can", anchors.get("drum." + i));
        ctx.bus.emit("drum:taken", { i });
      } });
      add({ id: "drum.load", pos: (o) => {
        const b = boat();
        return b ? o.set(b.x, b.y + 0.6, b.z) : at("load")(o);
      }, radius: 5.4, needLook: false, label: "Lower it into the boat", hold: 1.5, when: () => P.carry === "drum" && !P.boat && Math.hypot(P.x - PLACES.wreck[0], P.z - PLACES.wreck[1]) < 22, use() {
        setCarry(ctx, null);
        D.boat++;
        const b = boat();
        if (b) b.drums = D.boat;
        snd("boat_creak", v.set(P.x, P.y, P.z));
        ctx.bus.emit("drum:loaded", { n: D.boat });
      } });
      add({ id: "drum.unload", pos: (o) => {
        const b = boat();
        return b ? o.set(b.x, b.y + 0.6, b.z) : o.set(PLACES.boat[0], 1, PLACES.boat[1]);
      }, radius: 6.4, needLook: false, label: "Lift a drum out", hold: 1.5, when: () => D.boat > 0 && !P.carry && !P.boat && Math.hypot(P.x - PLACES.wreck[0], P.z - PLACES.wreck[1]) > 40, use() {
        D.boat--;
        const b = boat();
        if (b) b.drums = D.boat;
        setCarry(ctx, "drum");
        snd("can", v.set(P.x, P.y, P.z));
        ctx.bus.emit("drum:landed", { left: D.boat });
      } });
      const feet = (o) => o.set(P.x + Math.sin(P.yaw) * 0.8, P.y + 0.15, P.z - Math.cos(P.yaw) * 0.8), near = () => {
        let b = -1, d = 4.4;
        D.loose.forEach((c, i) => {
          const r = (c.x - P.x) ** 2 + (c.z - P.z) ** 2 + (c.y - P.y) ** 2;
          if (r < d) {
            d = r;
            b = i;
          }
        });
        return b;
      };
      add({ id: "drum.drop", pos: feet, radius: 1.5, label: "Put the drum down", when: () => P.carry === "drum", use() {
        feet(v);
        const y = ctx.sys.physics?.groundAt?.(v.x, v.z, P.y + 0.4);
        D.loose.push({ x: v.x, y: y ?? P.y, z: v.z });
        setCarry(ctx, null);
        snd("can", v);
        sync();
      } });
      add({ id: "drum.pick", pos: (o) => {
        const c = D.loose[near()];
        return c ? o.set(c.x, c.y + 0.5, c.z) : o.set(0, -99, 0);
      }, radius: 2, label: "Lift the drum", hold: 0.8, when: () => !P.carry && near() >= 0, use() {
        D.loose.splice(near(), 1);
        setCarry(ctx, "drum");
        snd("can", v.set(P.x, P.y, P.z));
        sync();
      } });
      const tank = (o) => ctx.sys.places?.anchor?.("shed.tank", o) || o.set(PLACES.shed[0], PLACES.shed[2] + 1, PLACES.shed[1]);
      add({ id: "drum.pour", pos: tank, radius: 2.3, label: "Pour the drum in", hold: 6, when: () => P.carry === "drum", use() {
        S.lamp.fuel = Math.min(S.lamp.fuelMax || 100, S.lamp.fuel + 25);
        setCarry(ctx, null);
        snd("pour", tank(v));
        ctx.bus.emit("drum:poured", {});
      } });
      add({ id: "wreck.clapper", pos: at("clapper"), radius: 2, label: "Unhook the clapper", hold: 2, when: () => !S.run.clapper && S.run.night >= 4, use() {
        S.run.clapper = true;
        snd("bell_hand", anchors.get("clapper"));
        note(ctx, "The clapper from her bell. It is warm from somebody’s hand.");
        ctx.bus.emit("clapper", {});
      } });
      let desk = false;
      add({ id: "wreck.june", pos: at("june"), radius: 2, label: "Put the headphones to your ear", hold: 1, when: () => !desk && S.run.night === 4, use() {
        desk = true;
        note(ctx, "Her chair is still warm, and there is water on the desk in the shape of two elbows.");
        ctx.bus.emit("june:desk", {});
      } });
      api.resetDesk = () => {
        desk = false;
      };
    },
    reset() {
      D.taken[0] = D.taken[1] = false;
      D.boat = 0;
      D.loose.length = 0;
      knock = 20;
      api.resetDesk?.();
      sync();
      if (root) root.visible = S.run.night !== 5;
    },
    fixed(dt) {
      const d = Math.hypot(P.x - PLACES.wreck[0], P.z - PLACES.wreck[1]);
      if (d > 45 || S.run.night === 5 || !anchors.size) return;
      knock -= dt;
      if (knock <= 0) {
        knock = 9 + ctx.rng() * 9;
        const a = anchors.get("knocking"), n = 2 + ctx.rng.int(0, 2);
        for (let i = 0; i < n; i++) ctx.after(i * (0.34 + ctx.rng() * 0.2), () => ctx.sys.audio?.play?.("wood_knock", { pos: a, gain: 0.5 }));
      }
    },
    update(dt) {
      if (!root) return;
      const C = ctx.camera.position, d = Math.hypot(C.x - PLACES.wreck[0], C.z - PLACES.wreck[1]);
      root.visible = S.run.night !== 5 && d < 260;
      if (!root.visible) return;
      if (W.weed) W.weed.value = ctx.time.now;
      const near = d < 34;
      for (const c of root.children) if (c.name === "weed" || c.name.startsWith("drum")) c.visible = near && !(c.name.startsWith("drum") && hidden(c));
      for (const i of [0, 1]) {
        const o = objects.get("drum" + i);
        if (o) o.visible = near && !D.taken[i];
      }
      const m = objects.get("mirror");
      if (m) m.visible = near && !S.run.mirrorParts.wreck;
      if (lamp) lamp.on = near;
    },
    snapshot: () => structuredClone(D),
    restore(o) {
      if (o) {
        Object.assign(D, structuredClone(o));
        const b = boat();
        if (b) b.drums = D.boat;
        sync();
      }
    }
  };
  const hidden = () => false;
  let meshes = [];
  function sync() {
    if (!ctx.renderer || !root) return;
    for (const m of meshes) ctx.scene.remove(m);
    meshes = D.loose.map((c) => {
      const o = objects.get("drum0")?.clone();
      if (!o) return null;
      o.visible = true;
      o.position.set(c.x, c.y, c.z);
      o.quaternion.identity();
      ctx.scene.add(o);
      return o;
    }).filter(Boolean);
  }
  return api;
}
export {
  create as default
};
