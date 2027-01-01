import {
  rnd
} from "./part-6NO47MMP.js";
import {
  groundHeight
} from "./part-XLOGB446.js";
import {
  PLACES
} from "./part-QM752ERP.js";

// js/world/places-dock.js
import * as THREE from "three";
var TAR = 4012596;
var GREY = 9409676;
var RUST = 7031354;
var DRUST = 4925980;
var DARK = 2238506;
var ROPE = 9076584;
var WEED = 1845790;
var HALF = 9;
var DECK = 1.75;
function buildDock(ctx, { mk, an, objects, light, lampMesh, V, out, hangCoat }) {
  const D = ctx.renderer, top = DECK, L = 18, W = 4.8, ph = () => ctx.sys.physics, kn = mk("dock", -6, 36), kf = mk("dock.far", -6, 44), kb = mk("dock.broken", -6, 42), farS = [], brokeS = [];
  for (const k2 of [kn, kf, kb]) k2.frame(-6, 0, 31);
  const K = (z) => z < HALF ? kn : kf, solid = (k2, x, y, z, hx, hy, hz, s) => {
    if (k2 === kn) return k2.solid(x, y, z, hx, hy, hz, s);
    const w = k2.world(x, y, z);
    (k2 === kf ? farS : brokeS).push([w.x, w.y, w.z, hx, hy, hz, 0, { surface: s }]);
  };
  let nine = 0;
  for (let z = 0.1, i = 0; z < L; i++) {
    const w = rnd(0.17, 0.22), lift = rnd(-6e-3, 8e-3), off = rnd(-0.06, 0.06), k2 = K(z + w / 2);
    if (i !== 46) k2.box("wood:dock", [off, top - 0.025 + lift, z + w / 2], [W + rnd(-0.05, 0.12), 0.05, w - 0.016], { tint: GREY, vary: 0.34, rot: [rnd(-0.012, 0.012), rnd(-6e-3, 6e-3), rnd(-3e-3, 3e-3)] });
    z += w;
    if (i === 8) {
      nine = z + 0.016;
      an("plank9", k2, 0.2, top, nine);
      z += 0.034;
    }
  }
  for (const [k2, a, b] of [[kn, 0, HALF], [kf, HALF, L]]) {
    const m2 = (a + b) / 2, h = b - a;
    for (const x of [-2.05, -0.7, 0.7, 2.05]) k2.box("wood", [x, top - 0.15, m2], [0.14, 0.2, h], { tint: TAR });
    for (const x of [-2.42, 2.42]) k2.box("wood", [x, top + 0.06, m2], [0.12, 0.1, h - 0.02], { tint: TAR });
    solid(k2, 0, top - 0.1, m2, W / 2 + 0.05, 0.1, h / 2, "wood");
    for (const x of [-2.42, 2.42]) solid(k2, x, top + 0.06, m2, 0.06, 0.06, h / 2 - 0.05, "wood");
  }
  for (let z = 0.6; z <= L; z += 2.9) {
    const k2 = K(z);
    k2.box("wood", [0, top - 0.35, z], [W + 0.3, 0.22, 0.2], { tint: TAR });
    for (const x of [-2.2, 2.2]) {
      const deep = Math.min(-1.2, groundHeight(-6 + x, 31 + z)) - 0.5, h = top - deep + (rnd() > 0.5 ? 0.55 : 0.05), y = deep + h / 2;
      k2.cyl("wood", [x, y, z], 0.15, h, { tint: TAR, r2: 0.135, rot: [rnd(-0.02, 0.02), rnd(0, 3), rnd(-0.02, 0.02)], seg: 11 });
      for (let n = 0; n < 9; n++) {
        const a = rnd(0, 6.3), wy = rnd(-0.8, 0.35);
        k2.box("fabric", [x + Math.cos(a) * 0.15, wy, z + Math.sin(a) * 0.15], [0.05, rnd(0.2, 0.6), 0.012], { tint: WEED, rot: [0, -a + 1.57, rnd(-0.2, 0.2)], ch: 3e-3 });
      }
      solid(k2, x, 1.9, z, 0.16, 0.5, 0.16, "wood");
    }
    if (z < L - 2) for (const sx of [-1, 1]) k2.box("wood", [sx * 2.2, 0.7, z + 1.45], [0.1, 0.13, 3.3], { tint: TAR, rot: [sx * 0.55, 0, 0] });
  }
  kn.solid(0, top - 0.16, -0.2, W / 2, 0.1, 0.5, "wood");
  for (const [x, z] of [[-1.9, 17], [1.9, 17], [1.9, 8]]) {
    const k2 = K(z);
    k2.cyl("iron", [x, top + 0.18, z], 0.09, 0.36, { tint: DRUST });
    k2.cyl("iron", [x, top + 0.38, z], 0.14, 0.07, { tint: DRUST });
    solid(k2, x, top + 0.2, z, 0.13, 0.24, 0.13, "metal");
    k2.pipe("fabric", Array.from({ length: 26 }, (_, i) => [x + Math.cos(i * 0.8) * (0.14 + i * 2e-3), top + 0.04 + i * 9e-3, z + Math.sin(i * 0.8) * (0.14 + i * 2e-3)]), 0.017, { tint: ROPE, sides: 6 });
  }
  for (const x of [-0.24, 0.24]) kf.cyl("iron", [x - 1, 0.5, L + 0.09], 0.022, 2.9, { tint: RUST });
  for (let y = -0.7; y < 1.9; y += 0.3) kf.cyl("iron", [-1, y, L + 0.09], 0.016, 0.48, { tint: RUST, rot: [0, 0, 1.57] });
  for (const z of [5, 11, 15.4]) K(z).geo(D ? new THREE.TorusGeometry(0.3, 0.11, 9, 22) : null, "iron", { at: [2.62, 0.95, z], rot: [0, 1.57, 0], tint: 1382423, vary: 0.05 });
  for (let i = 1; i < 34; i++) {
    const a = i * 0.55, r = 0.2 + i * 6e-3;
    kf.pipe("fabric", [[-1.5 + Math.cos(a - 0.55) * (r - 6e-3), top + 0.03, 14 + Math.sin(a - 0.55) * (r - 6e-3)], [-1.5 + Math.cos(a) * r, top + 0.03, 14 + Math.sin(a) * r]], 0.019, { tint: ROPE, sides: 6, seg: 2 });
  }
  kf.cyl("iron", [-2.1, top + 1.7, 17.4], 0.045, 3.4, { tint: DARK });
  kf.pipe("iron", [[-2.1, top + 3.35, 17.4], [-2.05, top + 3.6, 17.3], [-1.7, top + 3.66, 17], [-1.45, top + 3.5, 16.8]], 0.028, { tint: DARK });
  kf.lathe("iron", [-1.45, top + 3.24, 16.8], [[0.03, 0.26], [0.07, 0.24], [0.2, 0.06], [0.21, 0.04]], { tint: 2831666 });
  solid(kf, -2.1, top + 1.7, 17.4, 0.06, 1.7, 0.06, "metal");
  const m = lampMesh(objects.get("dock.far"), D && new THREE.SphereGeometry(0.065, 12, 8), "#ffd9a0", [-6 - 1.45, top + 3.24, 31 + 16.8]);
  out.dockLamp = { mat: m, base: 7, at: V(kf, -1.45, top + 3.24, 16.8), off: false, light: light({ pos: V(kf, -1.45, top + 3.15, 16.8), color: "#ffc98a", intensity: 7, flicker: 0.1 }) };
  an("dock.end", kf, 0, top, 16.3);
  an("dock.head", kn, 0, top, 0.5);
  const k = kn;
  k.frame(-4.1, PLACES.dockHead[2], 31.2, -0.5);
  k.box("wood", [-0.6, 1, 0], [0.12, 2, 0.12], { tint: TAR });
  k.box("wood", [0.6, 1, 0], [0.12, 2, 0.12], { tint: TAR });
  k.box("wood", [0, 1.72, 0.07], [1.5, 0.2, 0.035], { tint: GREY });
  k.box("wood", [0, 2.05, 0.02], [1.7, 0.04, 0.5], { tint: TAR, rot: [0.22, 0, 0] });
  for (const x of [-0.32, 0.34]) k.pipe("iron", [[x, 1.72, 0.08], [x, 1.7, 0.16], [x, 1.62, 0.2], [x, 1.63, 0.25], [x, 1.69, 0.26]], 9e-3, { tint: DRUST });
  k.solid(0, 1, 0, 0.7, 1, 0.08, "wood");
  an("dock.hook", k, -0.32, 1.45, 0.2);
  const coat = mk("coat");
  coat.frame(-4.1, PLACES.dockHead[2], 31.2, -0.5);
  hangCoat(coat, -0.32, 1.62, 0.2, 1, 0);
  coat.build("coat");
  const torch = mk("torch");
  torch.frame(-4.1, PLACES.dockHead[2], 31.2, -0.5);
  torch.cyl("iron", [0.1, 1.86, 0.12], 0.022, 0.2, { tint: 1382426, rot: [0, 0, 1.57] });
  torch.cyl("iron", [0.215, 1.86, 0.12], 0.033, 0.05, { tint: 1382426, r2: 0.024, rot: [0, 0, 1.57] });
  torch.build("torch");
  const small = mk("smallcoat", -4, 31);
  small.frame(-4.1, PLACES.dockHead[2], 31.2, -0.5);
  hangCoat(small, 0.34, 1.62, 0.2, 0.6, 0);
  small.build("smallcoat");
  k.frame(-8.4, 1.9, 31);
  k.pipe("iron", [[0, -1.5, 1.4], [0, -0.2, 0.9], [0, 0.9, 0.6], [0, 1.25, 0.45]], 0.06, { tint: RUST });
  k.lathe("iron", [0, 1.25, 0.42], [[0.06, 0], [0.1, 0.18], [0.13, 0.22]], { tint: RUST });
  k.frame(-6, 0, 31);
  kn.build("dock");
  kf.build("dock.far");
  {
    const b = kb;
    for (let i = 0; i < 9; i++) {
      const x = -2.1 + i * 0.53 + rnd(-0.1, 0.1), L2 = rnd(0.3, 1.5), d2 = rnd(0.02, 0.28);
      b.box("wood", [x, top - 0.05 - d2 * 0.5, HALF + L2 / 2 - 0.1], [rnd(0.13, 0.2), 0.05, L2], { tint: 10852992, vary: 0.3, rot: [d2, rnd(-0.25, 0.25), rnd(-0.2, 0.2)] });
      if (i % 2) b.box("wood", [x + 0.1, top - 0.1 - d2, HALF + L2 * 0.8], [0.05, 0.035, rnd(0.3, 0.6)], { tint: 12627590, vary: 0.2, rot: [d2 * 1.4, rnd(-0.5, 0.5), 0] });
    }
    for (const x of [-2.05, -0.7, 0.7, 2.05]) b.box("wood", [x, top - 0.2, HALF + 0.4], [0.13, 0.19, rnd(0.9, 1.7)], { tint: TAR, rot: [rnd(0.05, 0.3), rnd(-0.1, 0.1), 0] });
    for (const [x, z, rx, rz, h] of [[-2.2, 12.2, 0.3, 0.12, 2.6], [2.25, 12.1, -0.14, -0.34, 1.7], [-2.1, 15.2, 0.5, -0.1, 1.3], [2.1, 18, 0.2, 0.42, 2.2]]) {
      b.cyl("wood", [x, h / 2 - 0.9, z], 0.15, h + 1.4, { tint: TAR, r2: 0.12, rot: [rx, 0, rz], seg: 10 });
      b.cyl("wood", [x - Math.sin(rz) * h * 0.56, h - 0.24, z + Math.sin(rx) * h * 0.56], 0.11, 0.24, { tint: 11575162, r2: 0.02, rot: [rx, 1, rz], seg: 6 });
    }
    b.box("wood", [-0.4, 0.5, 11.6], [3.6, 0.17, 0.2], { tint: TAR, rot: [0.1, 0.5, 0.42] });
    b.box("wood", [1.2, 0.2, 13.1], [0.2, 0.05, 2.6], { tint: GREY, rot: [0.4, 0.7, 0.2] });
    b.pipe("fabric", [[2.2, 1.6, HALF - 0.6], [2.3, 0.7, HALF + 0.5], [2, -0.1, HALF + 1.5], [1.6, -0.6, HALF + 2.4]], 0.018, { tint: ROPE, sides: 6 });
    solid(b, 0, top + 0.35, HALF + 0.12, W / 2, 0.35, 0.1, "wood");
    b.build("dock.broken");
    const d = mk("dock.drift", -6, 43);
    d.frame(0, 0, 0);
    for (let i = 0; i < 9; i++) d.box("wood", [rnd(-2.6, 2.6), rnd(-0.03, 0.05), rnd(-3.6, 3.6)], [0.19, 0.05, rnd(1.4, 4.4)], { tint: GREY, vary: 0.35, rot: [rnd(-0.05, 0.05), rnd(-1.5, 1.5), rnd(-0.08, 0.08)] });
    d.box("wood", [-0.6, 0.02, 1.5], [1.1, 0.09, 0.8], { tint: TAR, rot: [0.06, 0.7, 0] });
    d.build("dock.drift");
    objects.get("dock.drift").position.set(-6.2, 0, 44);
  }
  let hs = [];
  out.dockSolids = (far) => {
    for (const h of hs) ph()?.removeStatic?.(h);
    hs = (far ? farS : brokeS).map((a) => ph()?.addStaticBox?.(...a));
  };
  out.dockSolids(true);
}

// js/world/places-land.js
import * as THREE2 from "three";
var TAR2 = 4012596;
var GREY2 = 9409676;
var DRUST2 = 4925980;
var GREEN = 3953734;
var WHITE = 12173496;
var RED = 8204066;
var DARK2 = 2238506;
var ROPE2 = 9076584;
var RUST2 = 7031354;
var LINE = { yaw: -2.28, tip: [3.51, 13.5, 24.99], post: [-8.08, 5.9, 38.5], from: [3.51, 6.42, 24.99], to: [-5.6, 1.8, 35.61] };
function buildLand(ctx, { mk, an, objects, light, lampMesh, V, out, bar, slate }) {
  const D = ctx.renderer;
  {
    const [x, z, y] = PLACES.mast, k = mk("mast", x, z);
    k.frame(x, y, z, 0.4);
    k.box("stone", [0, 0.1, 0], [1.7, 0.5, 1.7], { tint: 7106667 });
    const H = 21, CUT = 5, PY = 0.3 + CUT / 14 * H, w = (q) => 0.55 * (1 - q * 0.62), top = mk("mast.top", x, z);
    objects.get("mast.top").position.set(x, y + PY, z);
    top.frame(0, -PY, 0, 0.4);
    for (let i = 0; i < 14; i++) {
      const K = i < CUT ? k : top, q0 = i / 14, q1 = (i + 1) / 14, t = i % 4 < 2 ? RED : WHITE;
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) bar(K, [sx * w(q0), 0.3 + q0 * H, sz * w(q0)], [sx * w(q1), 0.3 + q1 * H, sz * w(q1)], 0.026, t);
      for (const [a, b] of [[[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]], [[-1, 1], [1, 1]]]) {
        bar(K, [a[0] * w(q0), 0.3 + q0 * H, a[1] * w(q0)], [b[0] * w(q1), 0.3 + q1 * H, b[1] * w(q1)], 0.011, t);
        bar(K, [a[0] * w(q0), 0.3 + q0 * H, a[1] * w(q0)], [b[0] * w(q0), 0.3 + q0 * H, b[1] * w(q0)], 0.011, t);
      }
    }
    for (let y2 = 0.8; y2 < 7.5; y2 += 0.3) bar(k, [-0.2, y2, 0.56 * (1 - y2 / H * 0.62)], [0.2, y2, 0.56 * (1 - y2 / H * 0.62)], 0.011, DRUST2);
    k.solid(0, 3, 0, 0.5, 3, 0.5, "metal");
    k.box("metalpaint", [0.3, 6.55, 0.3], [0.22, 0.3, 0.14], { tint: 5660763, ch: 0.02 });
    k.pipe("iron", [[0.3, 6.4, 0.34], [0.34, 5, 0.46], [0.4, 2, 0.52], [0.5, 0.3, 0.6]], 0.012, { tint: 1513754, sides: 5 });
    const gy = mk("mast.guys", x, z);
    gy.frame(x, y, z, 0.4);
    for (const a of [0, 2.09, 4.19]) gy.pipe("iron", [[0, 15, 0], [Math.sin(a) * 4.5, 7.2, Math.cos(a) * 4.5], [Math.sin(a) * 8, groundHeight(x + Math.sin(a) * 8, z + Math.cos(a) * 8) - y, Math.cos(a) * 8]], 8e-3, { tint: 4935500, sides: 4, seg: 10 });
    gy.build("mast.guys");
    const m = lampMesh(objects.get("mast.top"), D && new THREE2.SphereGeometry(0.13, 12, 9), "#ff3a28", [0, H + 0.45 - PY, 0]);
    out.blink = { mat: m, base: 22, at: [0, H + 0.5 - PY, 0], pos: V(k, 0, H + 0.5, 0), light: null };
    out.blink.light = light({ pos: out.blink.pos, color: "#ff3020", intensity: 22 });
    an("mast.foot", k, 0, 0.05, 1.05);
    an("mast.wire", k, 0, 1.4, 0.7);
    an("mast.top", k, 0, 6.4, 0.6);
    an("mast.stand", k, 0, 5.9, 0.86);
    out.mastTop = [x, y + PY, z];
    an("mast.drawing", k, -0.02, 7.62, 0.47);
    k.build("mast");
    top.build("mast.top");
  }
  {
    const [x, z, y] = PLACES.graves, k = mk("graves", x, z);
    k.frame(x, y - 0.06, z);
    for (const [cx, cz, w, yw] of [[0, -3.6, 9, 0], [-4.5, 0, 7.2, 1.57], [4.5, 1.1, 5, 1.57], [-2.6, 3.6, 3.8, 0], [3, 3.6, 3, 0]]) {
      const s = new THREE2.Vector3();
      k.frame(x + cx, y - 0.1 + 0 * s.x, z + cz, yw);
      k.wall("stone", [0, 0, 0], w, 0.52, 0.42, { tint: 7765110, course: 0.17 });
      k.solid(0, 0.25, 0, w / 2, 0.3, 0.22, "stone");
    }
    k.frame(x, y - 0.06, z);
    for (let i = 0; i < 9; i++) {
      const cx = -3.1 + i % 5 * 1.55 + (i > 4 ? 0.7 : 0), cz = i > 4 ? 1.1 : -1.9, lean = rnd(-0.13, 0.13), h = rnd(0.8, 1.15);
      const rot = [rnd(-0.14, 0.05), rnd(-0.12, 0.12), lean];
      (out.slates ||= []).push({ at: [x + cx, y - 0.06, z + cz], rot, h });
      if (D) k.geo(slate(0.52, h), "flag", { at: [cx, 0, cz], rot, tint: 3883845, vary: 0.2, uvs: [0.8, 0.8] });
      k.solid(cx, 0.4, cz, 0.25, 0.4, 0.07, "stone");
      if (i !== 8) k.box("flag", [cx, 0.02, cz + 0.95], [0.62, 0.05, 1.7], { tint: 2765356, rot: [0, 0, 0] });
    }
    an("graves", k, -0.3, 0.7, -1.6);
    an("grave.ned", k, 1.55, 0.2, -0.9);
    an("grave.new", k, 2.25, 0.1, 2.15);
    an("grave.stone", k, 2.25, 0.55, 1.17);
    k.build("graves");
  }
  {
    const [x, z, y] = PLACES.cottage, k = mk("cottage", x, z);
    const W = 7.8, L = 6;
    for (const [cx, cz, w, yw, h, hole] of [[0, -L / 2, W, 0, 2.5, (u, v) => false], [-W / 2, 0, L, 1.57, 2.3, (u, v) => Math.abs(u - 0.6) < 0.45 && v > 0.9 && v < 1.9], [W / 2, 0, L, 1.57, 1.7, (u, v) => v > 1.2 + Math.sin(u * 2) * 0.4], [0, L / 2, W, 0, 2.2, (u, v) => Math.abs(u + 0.9) < 0.55 || u > 1.6 && v > 1.1 || Math.abs(u - 2) < 0.5 && v > 0.9]]) {
      k.frame(x + cx, y - 0.1, z + cz, yw);
      k.wall("stone", [0, 0, 0], w, h, 0.5, { tint: 8817797, course: 0.26, hole });
    }
    k.frame(x, y, z);
    k.solid(0, 1, -L / 2, W / 2, 1.2, 0.25, "stone");
    k.solid(-W / 2, 1, 0, 0.25, 1.2, L / 2, "stone");
    k.solid(W / 2, 0.7, 0, 0.25, 0.9, L / 2, "stone");
    k.solid(-W / 2 + 0.85 + 0.35, 1, L / 2, 1.2, 1.1, 0.25, "stone");
    k.solid(1.75, 0.6, L / 2, 2.1, 0.7, 0.25, "stone");
    k.box("flag", [0, -0.07, 0], [W - 0.4, 0.14, L - 0.4], { tint: 7304560, tile: 0.6 });
    k.solid(0, -0.1, 0, W / 2, 0.12, L / 2, "stone");
    k.box("brick", [0, 1.1, -L / 2 + 0.42], [1.7, 2.3, 0.55], { tint: 7035472, tile: 0.9 });
    k.box("iron", [0, 0.45, -L / 2 + 0.71], [0.9, 0.85, 0.03], { tint: 724237, vary: 0 });
    k.solid(0, 1.1, -L / 2 + 0.42, 0.85, 1.1, 0.3, "stone");
    k.box("wood", [0, 1.28, -L / 2 + 0.74], [1.9, 0.07, 0.22], { tint: 5919557 });
    k.box("wood", [-2.7, 0.48, -L / 2 + 0.55], [1.3, 0.9, 0.46], { tint: 6580831 });
    for (const yy of [1.2, 1.55, 1.9]) k.box("wood", [-2.7, yy, -L / 2 + 0.42], [1.3, 0.03, 0.2], { tint: 6580831 });
    for (const s of [-0.64, 0.64]) k.box("wood", [-2.7 + s, 1.45, -L / 2 + 0.42], [0.03, 1.1, 0.2], { tint: 6580831 });
    k.solid(-2.7, 0.9, -L / 2 + 0.5, 0.65, 0.9, 0.25, "wood");
    k.lathe("metalpaint", [-2.5, 1.32, -L / 2 + 0.44], [[0, 0], [0.07, 6e-3], [0.115, 0.022]], { tint: 11122370, rot: [1.35, 0, 0] });
    k.box("wood", [1.3, 0.74, 0.3], [1.5, 0.045, 0.85], { tint: 7235671 });
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.box("wood", [1.3 + a * 0.68, 0.36, 0.3 + b * 0.36], [0.06, 0.72, 0.06], { tint: 7235671 });
    k.solid(1.3, 0.4, 0.3, 0.75, 0.4, 0.42, "wood");
    an("cottage.table", k, 1.3, 0.765, 0.3);
    an("cottage.window", k, -W / 2, 1.3, 0.6);
    an("cottage.seat", k, 0.2, 0.3, -1.7);
    an("cottage.hook", k, -2.9, 1.7, -L / 2 + 0.6);
    an("nell", k, -2.5, 0.98, -L / 2 + 0.8);
    k.build("cottage");
  }
  {
    const [x, z, y] = PLACES.derrick, k = mk("derrick", x, z);
    k.frame(x, y, z, LINE.yaw);
    k.box("stone", [0, 0.05, 0], [1.9, 0.4, 1.9], { tint: 7106667 });
    k.box("iron", [0, 2.6, 0], [0.26, 5.2, 0.26], { tint: RED });
    k.solid(0, 2, 0, 0.2, 2, 0.2, "metal");
    bar(k, [0, 0.7, 0.1], [0, 6.9, -4.6], 0.075, RED);
    bar(k, [0, 5.1, 0], [0, 6.9, -4.6], 0.018, 4935500);
    bar(k, [0, 5.1, 0], [0, 0.3, 1.5], 0.02, 4935500);
    k.box("iron", [0, 0.9, 0.45], [0.7, 0.7, 0.6], { tint: GREEN });
    k.cyl("iron", [0, 1, 0.45], 0.17, 0.5, { tint: DRUST2, rot: [0, 0, 1.57] });
    k.cyl("iron", [0.48, 1, 0.45], 0.02, 0.4, { tint: DARK2 });
    k.solid(0, 0.8, 0.45, 0.36, 0.6, 0.32, "metal");
    k.cyl("iron", [0, 6.9, -4.6], 0.12, 0.06, { tint: DRUST2, rot: [0, 0, 1.57] });
    an("derrick.winch", k, 0.5, 1.1, 0.5);
    an("derrick.basket", k, 0, 0.6, -4.3);
    k.frame(0, 0, 0);
    const T = LINE.tip, E = LINE.post;
    k.pipe("iron", [T, [(T[0] + E[0]) / 2, (T[1] + E[1]) / 2 - 0.25, (T[2] + E[2]) / 2], E], 0.011, { tint: 4935500, sides: 5, seg: 12 });
    k.build("derrick");
    const p = mk("derrick.post", E[0], E[2]);
    p.frame(E[0], 1.75, E[2], 0);
    p.cyl("wood", [0, 1.9, 0], 0.1, 4.6, { tint: TAR2, r2: 0.085, seg: 11 });
    p.cyl("iron", [0, E[1] - 1.75, 0], 0.1, 0.07, { tint: DRUST2, rot: [0, 0, 1.57] });
    bar(p, [0, 3.9, 0], [-1.1, -0.1, 0.5], 0.012, 4935500);
    p.pipe("fabric", [[0.08, 3.2, 0], [0.13, 2.2, 0.03], [0.12, 1.1, 0.02]], 0.011, { tint: ROPE2, sides: 6 });
    p.solid(0, 1.6, 0, 0.1, 1.6, 0.1, "wood");
    p.build("derrick.post");
    an("derrick.rope", p, 0.14, 1.25, 0.02);
    const b = mk("derrick.car", LINE.from[0], LINE.from[2]);
    objects.get("derrick.car").position.set(...LINE.from);
    b.frame(0, 0, 0, LINE.yaw);
    for (let i = 0; i < 5; i++) b.box("wood", [-0.5 + i * 0.25, 0.02, 0], [0.2, 0.03, 1], { tint: GREY2 });
    for (const s of [-1, 1]) {
      for (const h of [0.15, 0.4]) {
        b.box("wood", [s * 0.62, h, 0], [0.03, 0.12, 1.04], { tint: GREY2 });
        b.box("wood", [0, h, s * 0.52], [1.24, 0.12, 0.03], { tint: GREY2 });
      }
      for (const q of [-1, 1]) {
        b.box("wood", [s * 0.61, 0.24, q * 0.5], [0.05, 0.5, 0.05], { tint: TAR2 });
        bar(b, [s * 0.6, 0.48, q * 0.5], [0, 1.5, 0], 8e-3, ROPE2, "fabric");
      }
    }
    b.cyl("iron", [0, 1.54, 0], 0.045, 0.09, { tint: DRUST2 });
    b.build("derrick.car");
  }
  {
    const [x, z] = PLACES.bell, y = groundHeight(x, z), k = mk("bellpost", x, z);
    k.frame(x, y, z, 0.5);
    k.box("wood", [0, 1.1, 0], [0.17, 2.8, 0.17], { tint: TAR2, rot: [0.08, 0, 0.13] });
    k.box("wood", [0.2, 2.38, 0.1], [0.95, 0.13, 0.13], { tint: TAR2, rot: [0, 0, 0.13] });
    bar(k, [-0.1, 1.8, 0.07], [0.38, 2.4, 0.1], 0.035, TAR2, "wood");
    k.solid(0, 1, 0, 0.12, 1.3, 0.12, "wood");
    k.build("bellpost");
    const g = new THREE2.Group();
    g.position.copy(k.world(0.48, 2.3, 0.1));
    g.rotation.y = -0.5;
    objects.get("bellpost").add(g);
    const b = mk("bell", void 0, void 0, g);
    b.frame(0, 0, 0);
    b.lathe("iron:two", [0, -0.36, 0], [[0.2, 0], [0.165, 0.04], [0.135, 0.14], [0.12, 0.24], [0.085, 0.3], [0.02, 0.33]], { tint: RUST2, seg: 24 });
    b.cyl("iron", [0, -0.33, 0], 0.025, 0.12, { tint: DRUST2 });
    b.cyl("iron", [0, -0.03, 0], 0.02, 0.1, { tint: DRUST2 });
    b.build("bell");
    out.bell = g;
    an("bell", k, 0.45, 2, 0.1);
  }
  {
    const [x, z, y] = PLACES.hole, k = mk("hole", x, z);
    k.frame(x, y, z, 0.6);
    if (D) {
      const s = new THREE2.CircleGeometry(1, 24);
      k.geo(s, "iron", { at: [0, 0.03, 0], rot: [-1.57, 0, 0], scale: [0.95, 0.32, 1], tint: 66050, vary: 0 });
    }
    for (let i = 0; i < 22; i++) {
      const a = i / 22 * 6.283, r = rnd(0.95, 1.25);
      k.box("rock", [Math.cos(a) * r, rnd(-0.12, 0.06), Math.sin(a) * r * 0.5], [rnd(0.3, 0.55), rnd(0.24, 0.5), rnd(0.25, 0.5)], { tint: 5858143, rot: [rnd(-0.5, 0.5), rnd(0, 3), rnd(-0.5, 0.5)], ch: 0.07, tile: 0.8 });
    }
    an("hole", k, 0, 0.2, 0);
    k.build("hole");
  }
  {
    const [x, z] = PLACES.throat;
    an("throat", { world: (a, b, c) => new THREE2.Vector3(x + a, -0.6 + b, z + 2.2 + c) }, 0, 1, 0);
  }
}

export {
  DECK,
  buildDock,
  LINE,
  buildLand
};
