import {
  buildDock,
  buildLand
} from "../core/part-M7V3YFPY.js";
import {
  Kit,
  materials,
  rnd,
  wetMaterials
} from "../core/part-6NO47MMP.js";
import "../core/part-XLOGB446.js";
import {
  PLACES
} from "../core/part-QM752ERP.js";
import "../core/part-M3WFDSJA.js";

// js/world/places.js
import * as THREE2 from "three";

// js/world/places-build.js
import * as THREE from "three";
var TAR = 4012596;
var GREY = 9409676;
var RUST = 7031354;
var IRON = 9147791;
var DRUST = 4925980;
var GREEN = 3953734;
var WHITE = 12173496;
var RED = 8204066;
var DARK = 2238506;
var ROPE = 9076584;
var YEL = 8808735;
var glow = (ctx, k, color) => {
  const m = materials(ctx, "glow:" + color).clone();
  m.name = k;
  return m;
};
function buildAll(ctx, { mk, an, objects, light }) {
  const out = {}, D = ctx.renderer;
  const lampMesh = (g, geo, color, at, rot = [0, 0, 0]) => {
    const mat = glow(ctx, "lamp", color);
    if (D) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(...at);
      m.rotation.set(...rot);
      g.add(m);
    }
    return mat;
  };
  const V = (k, x, y, z) => k.world(x, y, z);
  buildDock(ctx, { mk, an, objects, light, lampMesh, V, out, hangCoat });
  {
    const k = mk("patience");
    k.frame(0, 0, 0);
    k.hull("wood", 6.2, 2, 0.62, { tint: 2898492, inside: 7236188, rail: 3814443, strakes: 8 });
    for (let z = -2; z < 2.5; z += 0.16) k.box("wood", [0, -0.42, z], [1.1 - Math.abs(z) * 0.12 - (z < -1.2 ? 0.25 : 0), 0.025, 0.15], { tint: 7236188, vary: 0.3 });
    for (const z of [-1.5, 0.1, 1.5]) k.box("wood", [0, 0.02, z], [1.8 - (z < -1 ? 0.35 : 0), 0.045, 0.27], { tint: 8024930 });
    k.box("wood", [0, -0.12, 0.85], [0.62, 0.56, 0.6], { tint: 5853247 });
    k.cyl("iron", [0.2, 0.25, 0.85], 0.035, 0.3, { tint: DRUST });
    for (let i = 0; i < 4; i++) {
      k.box("wood", [0, -0.34 + i * 0.12, -1.02], [0.84, 0.1, 0.02], { tint: 8878946 });
      k.box("wood", [0, -0.34 + i * 0.12, -0.5], [0.84, 0.1, 0.02], { tint: 8878946 });
      for (const x of [-0.42, 0.42]) k.box("wood", [x, -0.34 + i * 0.12, -0.76], [0.02, 0.1, 0.54], { tint: 8878946 });
    }
    k.box("fabric", [0, 0.1, -0.76], [0.9, 0.012, 0.6], { tint: 13159618, vary: 0.02 });
    for (const x of [-0.45, 0.45]) k.box("fabric", [x, 0.01, -0.76], [0.012, 0.2, 0.58], { tint: 13159618, vary: 0.05, rot: [0, 0, x > 0 ? 0.08 : -0.08] });
    for (const s of [-1, 1]) {
      k.cyl("wood", [s * 1.35, 0.28, 1.05], 0.027, 2.9, { tint: 9076584, rot: [0, 0, s * 1.3], seg: 9 });
      k.box("wood", [s * 2.95, -0.13, 1.05], [0.62, 0.018, 0.14], { tint: 9076584, rot: [0, 0, s * -0.27] });
      k.cyl("iron", [s * 0.98, 0.36, 1.05], 0.02, 0.12, { tint: DRUST });
    }
    k.build("patience");
    const o = objects.get("patience");
    o.position.set(-6, 0, 50.6);
    an("patience.seat", k, 0, -0.38, 1.35, o);
    an("patience.crate", k, 0, 0.15, -0.76, o);
  }
  {
    const k = mk("rowboat", -9, 45);
    k.hull("wood", 3.9, 1.4, 0.46, { tint: 5989984, inside: 8551016, rail: 3814443 });
    for (const z of [-0.9, 0.25, 1.3]) k.box("wood", [0, 0, z], [1.22 - (z < 0 ? 0.22 : 0), 0.035, 0.24], { tint: 8024930 });
    for (let z = -1.2; z < 1.5; z += 0.15) k.box("wood", [0, -0.3, z], [0.7, 0.02, 0.14], { tint: 7236188, vary: 0.3 });
    k.build("rowboat");
    const o = objects.get("rowboat");
    o.position.set(-9.45, 0, 44);
    an("rowboat.seat", k, 0, 0, 0.3, o);
  }
  {
    const [x, z, y] = PLACES.shed, k = mk("shed", x, z);
    k.frame(x, y, z);
    const W = 6, L = 4.8, H = 2.55;
    k.box("stone", [0, -0.16, 0], [W + 0.3, 0.4, L + 0.3], { tint: 8159612, tile: 0.5 });
    k.solid(0, -0.16, 0, W / 2 + 0.15, 0.21, L / 2 + 0.15, "stone");
    for (const s of [-1, 1]) {
      k.sheet("metalpaint:two", [0, H / 2, s * L / 2], W, H, { tint: IRON });
      k.solid(0, H / 2, s * L / 2, W / 2, H / 2, 0.06, "metal");
    }
    k.sheet("metalpaint:two", [-W / 2, H / 2, 0], L, H, { tint: IRON, rot: [0, 1.57, 0] });
    k.solid(-W / 2, H / 2, 0, 0.06, H / 2, L / 2, "metal");
    for (const s of [-1, 1]) {
      k.sheet("metalpaint:two", [W / 2, H / 2, s * 1.5], 1.8, H, { tint: IRON, rot: [0, 1.57, 0] });
      k.solid(W / 2, H / 2, s * 1.5, 0.06, H / 2, 0.9, "metal");
    }
    k.sheet("metalpaint:two", [W / 2, 2.3, 0], 1.2, 0.5, { tint: IRON, rot: [0, 1.57, 0] });
    for (const s of [-1, 1]) k.sheet("metalpaint:two", [0, H + 0.36, s * L * 0.26], W + 0.5, L * 0.56 + 0.1, { tint: IRON, rot: [-1.57 + s * 0.28, 0, 0] });
    for (const s of [-1, 1]) k.geo(tri(L, 0.72), "metalpaint:two", { at: [s * W / 2, H, 0], rot: [0, 1.57, 0], tint: 7035469 });
    k.solid(0, H + 0.5, 0, W / 2, 0.1, L / 2, "metal");
    for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) k.box("wood", [sx * (W / 2 - 0.07), H / 2, sz * (L / 2 - 0.07)], [0.09, H, 0.09], { tint: TAR });
    for (const sx of [-1, 0, 1]) k.box("wood", [sx * (W / 2 - 0.07), H - 0.05, 0], [0.09, 0.14, L], { tint: TAR });
    {
      const g2 = new THREE.Group();
      g2.position.set(x + W / 2 + 0.04, y, z - 0.6);
      objects.get("shed").add(g2);
      const d = mk("shed.leaf", void 0, void 0, g2);
      d.frame(0, 0, 0);
      for (let i = 0; i < 5; i++) d.box("wood", [0, 1.02, 0.12 + i * 0.228], [0.04, 2, 0.22], { tint: RED, vary: 0.25 });
      for (const yy of [0.45, 1.6]) d.box("iron", [0.03, yy, 0.54], [0.03, 0.07, 1.04], { tint: DRUST });
      d.build("shed.leaf");
      g2.rotation.y = 1.9;
      out.shedDoor = g2;
    }
    const e = mk("engine", x, z);
    e.frame(x + 0.6, y, z);
    e.box("stone", [0, 0.12, 0], [2.3, 0.22, 1], { tint: 7106667 });
    e.box("metalpaint", [0, 0.62, 0], [1.25, 0.72, 0.56], { tint: GREEN, ch: 0.04 });
    e.box("metalpaint", [0, 1.07, 0], [1.1, 0.24, 0.42], { tint: GREEN, ch: 0.05 });
    for (let i = -1; i < 3; i++) {
      e.cyl("iron", [i * 0.28 - 0.14, 1.26, 0], 0.07, 0.16, { tint: 3752510 });
      e.pipe("iron", [[i * 0.28 - 0.14, 1.3, 0], [i * 0.28 - 0.14, 1.42, 0.12], [i * 0.28 - 0.14, 1.1, 0.3], [i * 0.28 - 0.14, 0.8, 0.31]], 0.011, { tint: 10123850, sides: 6 });
    }
    for (let i = 0; i < 9; i++) e.box("metalpaint", [-0.5 + i * 0.12, 0.66, 0.3], [0.03, 0.5, 0.05], { tint: GREEN });
    e.cyl("metalpaint", [0.95, 0.62, 0], 0.33, 0.7, { tint: GREEN, rot: [0, 0, 1.57], seg: 22 });
    for (let i = 0; i < 7; i++) e.box("iron", [0.68 + i * 0.09, 0.62 + 0.33, 0], [0.02, 0.02, 0.3], { tint: DARK });
    e.pipe("iron", [[-0.4, 1.2, -0.2], [-0.4, 1.7, -0.3], [-0.4, 2.3, -0.5], [-0.4, 3.5, -0.55]], 0.055, { tint: RUST });
    e.box("iron", [-0.2, 1.35, -0.36], [0.3, 0.22, 0.24], { tint: 2896688 });
    e.build("engine");
    out.engine = objects.get("engine");
    const fw = new THREE.Group();
    fw.position.set(x + 0.6 - 0.78, y + 0.62, z);
    objects.get("engine").add(fw);
    if (D) {
      const f = mk("flywheel", void 0, void 0, fw);
      f.frame(0, 0, 0);
      f.cyl("iron", [0, 0, 0], 0.36, 0.09, { tint: RED, rot: [0, 0, 1.57], seg: 28, open: false });
      for (let i = 0; i < 6; i++) f.box("iron", [-0.055, Math.cos(i * 1.047) * 0.2, Math.sin(i * 1.047) * 0.2], [0.02, 0.05, 0.3], { tint: DARK, rot: [-i * 1.047 + 1.57, 0, 0] });
      f.build("flywheel");
    }
    out.flywheel = fw;
    k.solid(0.6, 0.7, 0, 1.2, 0.7, 0.5, "metal");
    k.cyl("metalpaint", [-1.5, 0.95, 1.55], 0.48, 1.7, { tint: RUST, rot: [0, 0, 1.57], seg: 24 });
    for (const sx of [-0.6, 0.6]) {
      k.box("wood", [-1.5 + sx, 0.28, 1.55], [0.12, 0.56, 0.9], { tint: TAR });
    }
    k.cyl("iron", [-1.3, 1.5, 1.55], 0.09, 0.14, { tint: DRUST });
    k.lathe("iron", [-1.3, 1.55, 1.55], [[0.03, 0], [0.05, 0.06], [0.15, 0.22]], { tint: 8160384 });
    k.pipe("iron", [[-0.72, 0.6, 1.5], [-0.5, 0.45, 1.2], [-0.2, 0.35, 0.6]], 0.022, { tint: 7034424 });
    k.cyl("iron", [-2, 0.42, 1.55], 0.03, 0.14, { tint: 10521168 });
    k.solid(-1.5, 0.8, 1.55, 1, 0.8, 0.5, "metal");
    for (let i = 0; i < 3; i++) can(k, -2.35 + i * 0.32, 0.02, -1.75 + rnd(-0.04, 0.04), rnd(-0.2, 0.2));
    k.box("wood", [-2.6, 1.45, -0.2], [0.28, 0.04, 2.2], { tint: GREY });
    for (let i = 0; i < 6; i++) k.cyl("iron", [-2.6, 1.56, -1.1 + i * 0.36], rnd(0.04, 0.07), rnd(0.12, 0.2), { tint: [5595228, DRUST, 3953734, 7037266][i % 4] });
    k.pipe("fabric", [[2.6, 1.6, -2.3], [2.5, 1.2, -2.3], [2.7, 0.9, -2.28], [2.55, 1.3, -2.3], [2.6, 1.6, -2.3]], 0.016, { tint: ROPE });
    an("shed.tank", k, -1.3, 1.35, 1.35);
    an("shed.cans", k, -2.1, 0.5, -1.6);
    an("shed.engine", k, 0.6, 1, 0.4);
    an("shed.starter", k, -0.2, 0.75, 0.35);
    an("shed.case", k, -2.6, 1.5, 0.4);
    const g = objects.get("shed"), m = lampMesh(g, D && new THREE.SphereGeometry(0.05, 10, 8), "#eaf2ff", [x + 0.2, y + 2.15, z]);
    k.pipe("iron", [[0.2, 2.5, 0], [0.2, 2.22, 0]], 8e-3, { tint: DARK });
    k.lathe("iron", [0.2, 2.12, 0], [[0.03, 0.1], [0.16, 0.02], [0.17, 0]], { tint: 2896688 });
    out.shedLamp = { mat: m, base: 16, light: light({ pos: V(k, 0.2, 2.05, 0), color: "#e6efff", intensity: 16, room: "shed", flicker: 0.06 }) };
    k.build("shed");
  }
  {
    const [x, z, y] = PLACES.boathouse, k = mk("boathouse", x, z);
    k.frame(x, y, z);
    const X = 4.9, Z = 3.5, H = 2.7, RIDGE = 1.5;
    k.box("planks", [0, 0, 0], [X * 2, 0.12, Z * 2], { tint: 7170654, tile: 0.5 });
    k.solid(0, -0.24, 0, X, 0.3, Z, "wood");
    k.box("stone", [0, -0.5, 0], [X * 2 + 0.2, 0.9, Z * 2 + 0.2], { tint: 5988444, tile: 0.5 });
    const boards = (ax, x0, x1, at, hole) => {
      for (let u = x0; u < x1; ) {
        const w = rnd(0.16, 0.23), c = u + w / 2, gap = 8e-3;
        if (!hole || !hole(c)) k.box("wood", ax === "x" ? [c, H / 2, at + rnd(-6e-3, 6e-3)] : [at + rnd(-6e-3, 6e-3), H / 2, c], ax === "x" ? [w - gap, H + rnd(0, 0.03), 0.028] : [0.028, H + rnd(0, 0.03), w - gap], { tint: TAR, vary: 0.3 });
        else k.box("wood", ax === "x" ? [c, H - 0.24, at] : [at, H - 0.2, c], ax === "x" ? [w - gap, 0.48, 0.028] : [0.028, 0.4, w - gap], { tint: TAR, vary: 0.3 });
        u += w;
      }
    };
    const dx = -2;
    boards("x", -X, X, -Z);
    boards("x", -X, X, Z, (c) => Math.abs(c - dx) < 0.68);
    boards("z", -Z, Z, -X);
    boards("z", -Z, Z, X, (c) => Math.abs(c) < 1.35);
    k.solid(0, H / 2, -Z, X, H / 2, 0.08, "wood");
    k.solid(-X, H / 2, 0, 0.08, H / 2, Z, "wood");
    k.solid((-X + dx - 0.68) / 2, H / 2, Z, (X + dx - 0.68) / 2, H / 2, 0.08, "wood");
    k.solid((X + dx + 0.68) / 2, H / 2, Z, (X - dx - 0.68) / 2, H / 2, 0.08, "wood");
    for (const s of [-1, 1]) k.solid(X, H / 2, s * 2.42, 0.08, H / 2, 1.08, "wood");
    for (const sx of [-X + 0.1, -1.18, 1.75, X - 0.1]) {
      for (const sz of [-1, 1]) k.box("wood", [sx, H / 2, sz * (Z - 0.1)], [0.15, H, 0.15], { tint: 4867644 });
      k.box("wood", [sx, H, 0], [0.14, 0.18, Z * 2], { tint: 4867644 });
      k.box("wood", [sx, H + RIDGE / 2, 0], [0.1, RIDGE, 0.1], { tint: 4867644 });
      for (const s of [-1, 1]) k.box("wood", [sx, H + RIDGE / 2, s * Z / 2], [0.08, 0.12, Math.hypot(Z, RIDGE)], { tint: 4867644, rot: [s * Math.atan2(RIDGE, Z), 0, 0] });
    }
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
      const q = (i + 0.5) / 9;
      k.box("wood", [0, H + RIDGE * (1 - q) + 0.1, s * Z * 1.06 * q], [X * 2 + 0.5, 0.024, 0.47], { tint: 2895145, vary: 0.25, rot: [s * Math.atan2(RIDGE, Z), 0, 0] });
    }
    for (const s of [-1, 1]) k.geo(tri(Z * 2, RIDGE), "wood:two", { at: [s * X, H, 0], rot: [0, 1.57, 0], tint: TAR });
    k.solid(0, H + 0.35, 0, X, 0.12, Z, "wood");
    const hx0 = -4.7, hz0 = -3.3;
    for (let c = 0; c < 6; c++) for (const yy of [0.5, 1.4]) {
      const cx = hx0 + 0.9 + c * 1.5;
      for (let b = 0; b < 4; b++) k.box("wood", [cx - 0.33 + b * 0.22, yy - 0.03, hz0 + 1.02], [0.2, 0.045, 1.96], { tint: 9144181, vary: 0.25 });
    }
    for (let c = 0; c <= 6; c++) for (const zz of [0.12, 1.9]) k.box("wood", [hx0 + 0.15 + c * 1.5, 0.9, hz0 + zz], [0.09, 1.8, 0.09], { tint: 4867644 });
    for (const yy of [0.43, 1.33]) for (const zz of [0.12, 1.9]) k.box("wood", [-0.05, yy, hz0 + zz], [9.1, 0.09, 0.07], { tint: 4867644 });
    k.solid(-0.05, 0.75, hz0 + 1, 4.55, 0.75, 0.95, "wood");
    for (let c = 0; c < 6; c++) for (let n = 0; n < 1; n++) {
      k.box("fabric", [hx0 + 0.9 + c * 1.5, 0.72, hz0 + 1.98], [0.1, 0.14, 6e-3], { tint: 11906452, rot: [0, 0, rnd(-0.2, 0.2)] });
      k.cyl("iron", [hx0 + 0.9 + c * 1.5, 0.8, hz0 + 1.97], 6e-3, 0.05, { tint: DRUST, rot: [1.57, 0, 0] });
    }
    k.box("wood", [-4.2, 1.12, 2.75], [0.62, 0.035, 0.46], { tint: 8024930, rot: [-0.22, 0, 0] });
    k.box("wood", [-4.2, 0.55, 2.75], [0.1, 1.1, 0.1], { tint: TAR });
    k.box("fabric", [-4.2, 1.165, 2.74], [0.44, 0.03, 0.32], { tint: 11117967, rot: [-0.22, 0, 0], vary: 0.03 });
    an("morgue.log", k, -4.2, 1.2, 2.72);
    an("boathouse.door", k, dx, 1.1, Z + 0.1);
    an("boathouse.inside", k, dx, 0.1, Z - 1);
    k.box("iron", [3.2, H - 0.1, 0], [0.16, 0.2, 5], { tint: DRUST });
    k.cyl("iron", [3.2, H - 0.35, 0], 0.11, 0.12, { tint: DRUST, rot: [1.57, 0, 0] });
    for (let i = 0; i < 26; i++) if (D) k.geo(new THREE.TorusGeometry(0.019, 55e-4, 5, 9), "iron", { at: [3.2, H - 0.45 - i * 0.032, 0], rot: [0, i % 2 ? 1.57 : 0, 0], scale: [1, 1.35, 1], tint: 4935500 });
    k.pipe("iron", [[3.2, H - 1.28, 0], [3.25, H - 1.36, 0], [3.2, H - 1.46, 0], [3.13, H - 1.4, 0]], 0.014, { tint: DRUST });
    for (let i = 0; i < 17; i++) k.box("wood", [X + 0.35 + i * 0.42, -0.13 - i * 0.105, 0], [0.36, 0.06, 2.7], { tint: 4605500, rot: [0, 0, -0.245], vary: 0.4 });
    for (const s of [-1, 1]) k.box("wood", [X + 3.5, -1.05, s * 1.05], [7.4, 0.16, 0.2], { tint: TAR, rot: [0, 0, -0.245] });
    const g = objects.get("boathouse"), m = lampMesh(g, D && new THREE.CylinderGeometry(0.018, 0.018, 1.35, 10), "#bfd8d2", [x - 0.3, y + H - 0.24, z + 0.4], [0, 0, 1.57]);
    k.box("metalpaint", [-0.3, H - 0.17, 0.4], [1.45, 0.05, 0.11], { tint: WHITE });
    out.tube = { t: 0, mat: m, base: 9, light: light({ pos: V(k, -0.3, H - 0.45, 0.4), color: "#bfd8d2", intensity: 9, room: "boathouse" }) };
    k.build("boathouse");
    const dg = new THREE.Group();
    dg.position.set(x + dx - 0.66, y, z + Z + 0.02);
    objects.get("boathouse").add(dg);
    const d = mk("boathouse.leaf", void 0, void 0, dg);
    d.frame(0, 0, 0);
    for (let i = 0; i < 6; i++) d.box("wood", [0.11 + i * 0.22, 1.1, 0], [0.212, 2.16, 0.034], { tint: 5921356, vary: 0.25 });
    for (const yy of [0.35, 1.1, 1.85]) d.box("wood", [0.66, yy, 0.035], [1.28, 0.13, 0.03], { tint: 4867644 });
    d.box("iron", [1.16, 1.1, 0.05], [0.13, 0.16, 0.05], { tint: DRUST });
    d.build("boathouse.leaf");
    out.door = dg;
    out.doorBox = [x + dx, y + 1.1, z + Z, 0.68, 1.1, 0.06, 0];
  }
  {
    const [x, z, y] = PLACES.horn, k = mk("horn", x, z);
    k.frame(x, y, z, 0);
    const R = 2.55, H = 2.5;
    k.cyl("stone", [0, -0.2, 0], R + 0.25, 0.5, { tint: 7106667, seg: 28, tile: 0.5 });
    k.solid(0, -0.2, 0, R, 0.25, R, "stone");
    const gap = Math.PI * 0.5;
    if (D) {
      k.geo(new THREE.CylinderGeometry(R, R, H, 30, 3, true, gap * 0.5 + 2.6, 6.283 - gap * 0.55), "plaster:two", { at: [0, H / 2 + 0.05, 0], tint: 11844274, uvs: [8, 1.3], dark: 0.3 });
      k.geo(new THREE.ConeGeometry(R + 0.35, 1.25, 30, 1, true), "metalpaint:two", { at: [0, H + 0.66, 0], tint: RED, uvs: [8, 1] });
    }
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * 6.283;
      const open = Math.abs(Math.atan2(Math.sin(a - (gap * 0.5 + 2.6 - gap * 0.27)), Math.cos(a - (gap * 0.5 + 2.6 - gap * 0.27)))) < 0.36;
      if (!open) k.solid(Math.sin(a) * R, H / 2, Math.cos(a) * R, 0.7, H / 2, 0.1, "stone", -a);
    }
    k.cyl("metalpaint", [-0.9, 0.75, 0.9], 0.42, 1.5, { tint: 5464154, seg: 20 });
    k.cyl("metalpaint", [-0.9, 1.56, 0.9], 0.3, 0.14, { tint: 5464154 });
    k.solid(-0.9, 0.75, 0.9, 0.4, 0.75, 0.4, "metal");
    k.cyl("iron", [-0.3, 0.5, 1.1], 0.09, 0.9, { tint: DRUST });
    k.pipe("iron", [[-0.3, 0.95, 1.1], [-0.3, 1.3, 1.1], [0.1, 1.3, 1.1]], 0.022, { tint: 5922651 });
    k.box("iron", [0.55, 0.9, 0.6], [0.09, 1.5, 0.09], { tint: RED, rot: [0.3, 0, 0] });
    k.cyl("iron", [0.55, 1.62, 0.84], 0.035, 0.2, { tint: DARK, rot: [0, 0, 1.57] });
    k.box("iron", [0.55, 0.15, 0.4], [0.4, 0.3, 0.5], { tint: DARK });
    k.pipe("iron", [[-0.9, 1.6, 0.9], [-0.6, 1.9, 1.1], [0.3, 1.95, 1.3], [1, 1.9, 1.7]], 0.05, { tint: RED });
    k.frame(x, y, z, 2.35);
    const prof = [[0.09, 0], [0.1, 0.7], [0.14, 1.5], [0.22, 2.3], [0.36, 3], [0.6, 3.5], [0.66, 3.58], [0.62, 3.6]];
    k.lathe("metalpaint:two", [0, 1.95, -1.4], prof, { tint: RED, rot: [-1.5, 0, 0], seg: 26 });
    k.box("iron", [0, 1.2, -3.1], [0.08, 2.4, 0.08], { tint: DRUST });
    k.frame(x, y, z);
    {
      const A = [-0.634, -2.47], B = [1.465, -2.088];
      out.hornDoor = { at: [x + 0.457, y, z - 2.51], yaw: -2.961, leaves: [[A, B, 1.75], [B, A, -1.75]].map(([a, b, o], n) => {
        const g = new THREE.Group(), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
        g.position.set(x + a[0], y + 0.06, z + a[1]);
        objects.get("horn").add(g);
        const d = mk("horn.leaf" + n, void 0, void 0, g);
        d.frame(0, 0, 0);
        for (let i = 0; i < 5; i++) d.box("wood", [0, 1.05, 0.11 + i * 0.208], [0.036, 2.08, 0.2], { tint: 6251352, vary: 0.25 });
        for (const yy of [0.4, 1.7]) d.box("wood", [0.03, yy, 0.52], [0.03, 0.13, 1], { tint: 5001030 });
        d.build("horn.leaf");
        return { g, shut: yaw, open: yaw + o };
      }) };
      const c = mk("horn.chain", x, z);
      c.frame(x, y, z);
      for (const q of [-0.03, 0.03]) c.pipe("iron", [[-0.1, 1.12 + q, -2.46], [0.2, 1.02 + q, -2.56], [0.46, 1 - q, -2.6], [0.7, 1.03 + q, -2.47], [0.95, 1.13 - q, -2.3]], 0.016, { tint: 2830126, sides: 6, seg: 26 });
      c.box("iron", [0.46, 0.9, -2.63], [0.11, 0.13, 0.045], { tint: 6969908, rot: [0, 0.18, 0.06] });
      c.pipe("iron", [[0.42, 0.95, -2.62], [0.42, 1.03, -2.62], [0.5, 1.03, -2.61], [0.5, 0.95, -2.61]], 9e-3, { tint: 8422526, sides: 6 });
      c.build("horn.chain");
    }
    an("horn.pump", k, -0.3, 1.2, 1.1);
    an("horn.lever", k, 0.55, 1.5, 0.8);
    k.build("horn");
  }
  buildLand(ctx, { mk, an, objects, light, lampMesh, V, out, bar, slate });
  return out;
  function tri(w, h) {
    if (!D) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([-w / 2, 0, 0, w / 2, 0, 0, 0, h, 0], 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, w, 0, w / 2, h], 2));
    g.computeVertexNormals();
    return g;
  }
  function slate(w, h) {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, -0.2);
    s.lineTo(w / 2, -0.2);
    s.lineTo(w / 2, h * 0.78);
    s.quadraticCurveTo(w * 0.45, h, 0, h);
    s.quadraticCurveTo(-w * 0.45, h * 0.98, -w / 2, h * 0.76);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 });
  }
  function bar(k, a, b, r, tint, mat = "iron") {
    k.pipe(mat, [a, b], r, { tint, sides: r < 0.02 ? 4 : 6, seg: 1 });
  }
  function can(k, x, y, z, yw) {
    k.box("metalpaint", [x, y + 0.22, z], [0.17, 0.42, 0.33], { tint: 3819072, ch: 0.03, rot: [0, yw, 0] });
    k.box("metalpaint", [x + 0.088, y + 0.22, z], [8e-3, 0.3, 0.2], { tint: 3095093, rot: [0, yw, 0] });
    k.pipe("iron", [[x, y + 0.43, z - 0.1], [x, y + 0.49, z - 0.08], [x, y + 0.49, z + 0.06], [x, y + 0.43, z + 0.08]], 0.01, { tint: DARK, sides: 5 });
    k.cyl("iron", [x, y + 0.45, z + 0.13], 0.03, 0.05, { tint: DRUST });
  }
  function hangCoat(k, x, y, z, s, color) {
    if (!D) return;
    const g = new THREE.CylinderGeometry(0.1, 0.27, 1.02, 40, 18, true), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const q2 = 0.5 - a.getY(i) / 1.02, th = Math.atan2(a.getZ(i), a.getX(i)), f = 1 + (0.06 + q2 * 0.2) * Math.sin(th * 7 + Math.sin(q2 * 4) * 0.8) + 0.08 * Math.sin(th * 3 + 1);
      a.setX(i, a.getX(i) * f * 1.05);
      a.setZ(i, a.getZ(i) * f * 0.48);
    }
    g.computeVertexNormals();
    k.geo(g, "oilskin:two", { at: [x, y - 0.55 * s, z], scale: [s, s, s], tint: YEL, vary: 0.05, uvs: [2, 2] });
    for (const sd of [-1, 1]) k.pipe("oilskin:two", [[x + sd * 0.09 * s, y - 0.07 * s, z], [x + sd * 0.17 * s, y - 0.2 * s, z + 0.02], [x + sd * 0.205 * s, y - 0.46 * s, z + 0.035], [x + sd * 0.2 * s, y - 0.74 * s, z + 0.05]], 0.056 * s, { tint: YEL, sides: 10, vary: 0.08, scale: [1, 1, 1] });
    const hd = new THREE.SphereGeometry(0.15, 22, 14, 0.25, 5.8, 0, 2.2), q = hd.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const yy = q.getY(i), th = Math.atan2(q.getZ(i), q.getX(i));
      q.setXYZ(i, q.getX(i) * (1.05 + 0.12 * Math.sin(th * 5)), yy * 0.95 - 0.05 * Math.abs(Math.sin(th * 2)), q.getZ(i) * 0.55 * (1 + 0.2 * Math.sin(th * 4 + yy * 9)));
    }
    hd.computeVertexNormals();
    k.geo(hd, "oilskin:two", { at: [x, y - 0.13 * s, z + 0.06 * s], rot: [2.5, 0, 0], scale: [s, s, s], tint: YEL, vary: 0.05 });
    for (let i = 0; i < 4; i++) k.cyl("iron", [x + 0.01, y - (0.28 + i * 0.17) * s, z + (0.085 + i * 0.016) * s], 0.011 * s, 0.012, { tint: 2105887, rot: [1.57, 0, 0] });
  }
}

// js/world/places.js
var SHUT = /* @__PURE__ */ new Set(["cellar", "kitchen", "workshop", "radio", "bunk", "watch", "service"]);
function create(ctx) {
  const anchors = /* @__PURE__ */ new Map(), objects = /* @__PURE__ */ new Map(), groups = [], S = ctx.state;
  let wetNow = -1, door = { a: 0, want: 0, h: null }, puddles = [], tube = null, blink = null, hornAir = 0;
  const api = {
    anchor(n, out) {
      const a = anchors.get(n);
      if (!a) return null;
      if (a.obj) {
        out.copy(a.p).applyMatrix4((a.obj.updateWorldMatrix(true, false), a.obj.matrixWorld));
      } else out.copy(a.p);
      return out;
    },
    put(n, p) {
      anchors.set(n, { p: p.clone(), obj: null });
    },
    putObject(n, o) {
      objects.set(n, o);
    },
    // places built by other files (secrets-*.js)
    object: (n) => objects.get(n) || null,
    names: () => [...anchors.keys()],
    show(n, on) {
      const o = objects.get(n);
      if (o) {
        o.visible = on;
        o.userData.off = !on;
      }
    },
    place(n, x, y, z, yaw = 0, roll = 0) {
      const o = objects.get(n);
      if (o) {
        o.position.set(x, y, z);
        o.rotation.set(0, -yaw, roll);
      }
    },
    move(n, x, y, z) {
      const o = objects.get(n);
      if (o) {
        o.position.x += x;
        o.position.y += y;
        o.position.z += z;
      }
    },
    roomAt(p) {
      if (p.x > 74 && ctx.sys.wreck?.inside?.(p)) return "wreck";
      const B = PLACES.boathouse, H = PLACES.shed;
      if (Math.abs(p.x - B[0]) < 4.7 && Math.abs(p.z - B[1]) < 3.35 && p.y < 5.5) return "boathouse";
      if (Math.abs(p.x - H[0]) < 2.95 && Math.abs(p.z - H[1]) < 2.35 && p.y > 6) return "shed";
      if (Math.hypot(p.x - PLACES.horn[0], p.z - PLACES.horn[1]) < 2.4 && p.y > 3.8) return "horn";
      if (p.y < 3.4 && p.z < 3 && ctx.sys.secrets?.throat?.inside(p) >= 0) return "throat";
      return null;
    },
    wet(x, z, r) {
      if (!ctx.renderer) return;
      let m = puddles.find((q) => !q.visible);
      if (!m) {
        if (puddles.length > 11) return;
        m = new THREE2.Mesh(new THREE2.CircleGeometry(1, 20), new THREE2.MeshStandardMaterial({ color: 658958, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
        m.rotation.x = -Math.PI / 2;
        puddles.push(m);
        ctx.scene.add(m);
      }
      m.visible = true;
      m.position.set(x, 1.765, z);
      m.scale.set(r, r * 0.7, 1);
    },
    async init() {
      const mk = (name, x, z, parent = ctx.scene) => {
        const g = new THREE2.Group();
        g.name = name;
        parent.add(g);
        objects.set(name, g);
        const k = new Kit(ctx, g);
        if (x !== void 0) groups.push({ g, x, z });
        return k;
      };
      const an = (n, k, x, y, z, obj) => anchors.set(n, obj ? { p: new THREE2.Vector3(x, y, z), obj } : { p: k.world(x, y, z) });
      const r = buildAll(ctx, { mk, an, objects, light: (o) => ctx.sys.lights?.practical?.(o) || null });
      tube = r.tube;
      blink = r.blink;
      api.parts = r;
      if (r.door) {
        door.o = r.door;
        door.box = r.doorBox;
      }
      setDoor(0);
      for (const n of ["patience", "coat", "torch"]) api.show(n, false);
    },
    reset() {
      setDoor(0);
      door.a = 0;
      for (const p of puddles) p.visible = false;
    },
    fixed(dt) {
      const open = S.morgue ? !S.morgue.locked : false;
      if ((open ? 1 : 0) !== door.want) setDoor(open ? 1 : 0);
      door.a += (door.want - door.a) * Math.min(1, dt * 3);
    },
    update(dt) {
      const P = ctx.camera.position, t = ctx.time.now, w = S.weather.wet;
      if (Math.abs(w - wetNow) > 0.01) {
        wetNow = w;
        wetMaterials(w);
      }
      const inT = SHUT.has(S.player.room) && ctx.sys.tower?.seesOutside === false;
      const far = ctx.quality?.far ?? 400;
      for (const q of groups) {
        const d = Math.hypot(P.x - q.x, P.z - q.z);
        q.g.visible = !inT && d < far && !q.g.userData.off;
        const dt2 = q.g.userData.detail;
        if (dt2) dt2.visible = d < 38;
      }
      if (door.o) door.o.rotation.y = -door.a * 1.9;
      if (tube) {
        const near = Math.hypot(S.player.x - PLACES.boathouse[0], S.player.z - PLACES.boathouse[1]) < 9, want = near && !S.morgue?.locked ? 1 : 0;
        tube.t = want ? tube.t + dt : 0;
        const k = !want ? 0 : tube.t < 1.1 ? Math.sin(tube.t * 47) * Math.sin(tube.t * 13) > 0.35 ? 0.7 : 0.02 : 0.96 + Math.sin(t * 100) * 0.02;
        tube.mat.emissiveIntensity = k * 2.6;
        if (tube.light) tube.light.intensity = k * tube.base;
      }
      if (blink && !blink.own) {
        const on = t % 2.4 < 1.1 ? 1 : 0.03;
        blink.mat.emissiveIntensity = on * 3;
        if (blink.light) blink.light.intensity = on * blink.base;
      }
      const r = api.parts;
      if (r?.dockLamp) {
        const k = r.dockLamp.off ? 0 : 0.82 + 0.1 * Math.sin(t * 9.3) * Math.sin(t * 2.1);
        r.dockLamp.mat.emissiveIntensity = k * 2.2;
        if (r.dockLamp.light) r.dockLamp.light.intensity = k * r.dockLamp.base;
      }
      if (r?.shedLamp) {
        const on = S.lamp.gen && S.lamp.fuel > 0 ? 1 : 0;
        r.shedLamp.mat.emissiveIntensity = on * 3;
        if (r.shedLamp.light) r.shedLamp.light.intensity = on * r.shedLamp.base;
        if (r.flywheel && on) r.flywheel.rotation.x = -t * 69;
        if (r.engine) r.engine.position.y = on ? Math.sin(t * 138) * 16e-4 : 0;
      }
      if (r?.bell) {
        bellA += bellV * dt;
        bellV += (-bellA * 22 - bellV * 0.8) * dt;
        r.bell.rotation.x = bellA;
      }
    }
  };
  let bellA = 0, bellV = 0;
  ctx.bus.on("bell", () => {
    bellV += 2.2;
  });
  function setDoor(v) {
    door.want = v;
    const B = door.box;
    if (!B) return;
    if (door.h != null) {
      ctx.sys.physics?.removeStatic?.(door.h);
      door.h = null;
    }
    if (!v) door.h = ctx.sys.physics?.addStaticBox?.(...B, { surface: "wood" });
  }
  return api;
}
export {
  create as default
};
