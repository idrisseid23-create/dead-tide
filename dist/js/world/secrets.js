import {
  HOUSE,
  inHouse,
  slabAt
} from "../core/part-XTEPFF34.js";
import "../core/part-VIKSDVXI.js";
import {
  DECK,
  LINE
} from "../core/part-M7V3YFPY.js";
import {
  anchorPos,
  makeSpots,
  setCarry
} from "../core/part-KDRHLFE6.js";
import {
  Kit,
  materials
} from "../core/part-6NO47MMP.js";
import {
  beachAt,
  coast,
  groundHeight
} from "../core/part-XLOGB446.js";
import {
  PLACES
} from "../core/part-QM752ERP.js";
import {
  makeRng
} from "../core/part-2SAEKNQP.js";
import "../core/part-M3WFDSJA.js";

// js/world/secrets-cut.js
import * as THREE from "three";
var CUT = {
  mouth: { a: [-12.72, 0.56, -36.25], b: [-11.83, 0.5, -33.38], r: 1.7 },
  // the cliff at the back of the gully, along the axis of the cave
  grave: { x: -19.75, z: -22.85, hx: 0.42, hz: 0.92 },
  pool: { x: 20.4, z: -39.2, r: 0.78 }
};
var U = { uCA: { value: new THREE.Vector4(...CUT.mouth.a, CUT.mouth.r) }, uCB: { value: new THREE.Vector4(...CUT.mouth.b, 0) }, uCG: { value: new THREE.Vector4(CUT.grave.x, CUT.grave.z, CUT.grave.hx, CUT.grave.hz) }, uCP: { value: new THREE.Vector3(CUT.pool.x, CUT.pool.z, CUT.pool.r) } };
var PARS = "uniform vec4 uCA,uCB,uCG; uniform vec3 uCP;\n";
var BODY = (p) => `{ vec3 cab=uCB.xyz-uCA.xyz; float ch=clamp(dot(${p}-uCA.xyz,cab)/dot(cab,cab),0.,1.); vec3 cdv=(${p}-uCA.xyz-cab*ch)*vec3(1.,1.38,1.); if(ch>0.&&length(cdv)<uCA.w) discard; if(abs(${p}.x-uCG.x)<uCG.z&&abs(${p}.z-uCG.y)<uCG.w) discard; if(distance(${p}.xz,uCP.xy)<uCP.z) discard; }`;
function cutGround(ctx) {
  const g = ctx.sys.ground?.group;
  if (!g) return 0;
  const mats = /* @__PURE__ */ new Set();
  let n = 0;
  const box = new THREE.Box3(), areas = [[-13, -35, 4], [CUT.grave.x, CUT.grave.z, 1.4], [CUT.pool.x, CUT.pool.z, 1.2]];
  const depth = new THREE.MeshDepthMaterial();
  depth.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCW;").replace("#include <project_vertex>", "#include <project_vertex>\nvCW=(modelMatrix*vec4(transformed,1.)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vCW;\n" + PARS).replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n" + BODY("vCW"));
  };
  g.updateMatrixWorld(true);
  g.traverse((m) => {
    if (!m.isMesh) return;
    m.geometry.computeBoundingBox();
    box.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
    mats.add(m.material);
    if (areas.some(([x, z, r]) => x + r > box.min.x && x - r < box.max.x && z + r > box.min.z && z - r < box.max.z)) {
      m.customDepthMaterial = depth;
      n++;
    }
  });
  for (const m of mats) {
    const was = m.onBeforeCompile, key2 = m.customProgramCacheKey?.() ?? "";
    m.onBeforeCompile = (s, r) => {
      was?.call(m, s, r);
      Object.assign(s.uniforms, U);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + PARS).replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n" + BODY("vWP"));
    };
    m.customProgramCacheKey = () => key2 + "cut";
    m.needsUpdate = true;
  }
  return n;
}

// js/world/secrets-throat.js
import * as THREE2 from "three";

// js/world/secrets-kit.js
var RUST = 5913132;
var IRON = 3817277;
var BONE = 11122370;
function ladder(k, a, b, yaw = 0) {
  k.frame(0, 0, 0);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L], sx = Math.cos(yaw) * 0.22, sz = Math.sin(yaw) * 0.22, at = (t, s, o = 0) => [a[0] + d[0] * t + sx * s + Math.sin(yaw) * o, a[1] + d[1] * t, a[2] + d[2] * t + sz * s - Math.cos(yaw) * o];
  for (const s of [-1, 1]) {
    k.pipe("iron", [at(0, s), at(L * 0.5, s), at(L, s)], 0.022, { tint: RUST, sides: 7, seg: 4 });
    const h = at(L, s), f = Math.sin(yaw), g = -Math.cos(yaw);
    k.pipe("iron", [h, [h[0], h[1] + 0.55, h[2]], [h[0] + f * 0.18, h[1] + 0.78, h[2] + g * 0.18], [h[0] + f * 0.62, h[1] + 0.74, h[2] + g * 0.62], [h[0] + f * 0.72, h[1] + 0.1, h[2] + g * 0.72]], 0.02, { tint: RUST, sides: 7, seg: 14 });
    for (let t = 0.8; t < L; t += 2.1) k.pipe("iron", [at(t, s), at(t, s, 0.35)], 0.016, { tint: IRON, sides: 5, seg: 1 });
  }
  for (let t = 0.25; t < L; t += 0.29) k.pipe("iron", [at(t, -1), at(t, 1)], 0.012, { tint: t % 0.9 < 0.3 ? RUST : IRON, sides: 6, seg: 1 });
}
var plate = (k, x, y, z, tint = BONE) => k.lathe("metalpaint", [x, y, z], [[0, 0], [0.07, 3e-3], [0.085, 8e-3], [0.125, 0.02], [0.128, 0.024]], { tint, seg: 26 });
function cup(k, x, y, z, { tint = BONE, yaw = 0, rot } = {}) {
  const r = rot ? { rot } : {};
  k.lathe("metalpaint:two", [x, y, z], [[0, 0], [0.024, 0], [0.03, 8e-3], [0.037, 0.035], [0.04, 0.07], [0.041, 0.074]], { tint, seg: 20, ...r });
  if (!rot) {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    k.pipe("metalpaint", [[x + c * 0.038, y + 0.06, z + s * 0.038], [x + c * 0.066, y + 0.058, z + s * 0.066], [x + c * 0.064, y + 0.028, z + s * 0.064], [x + c * 0.035, y + 0.022, z + s * 0.035]], 45e-4, { tint, sides: 6, seg: 9 });
  }
}
function crate(k, x, y, z, [w, h, d], yaw = 0, tint = 7235157) {
  const c = Math.cos(yaw), s = Math.sin(yaw), P = (a, b, e) => [x + a * c - e * s, y + b, z + a * s + e * c], n = Math.max(2, Math.round(h / 0.16));
  for (let i = 0; i < n; i++) for (const q of [-1, 1]) {
    k.box("wood", P(0, (i + 0.5) * h / n, q * d / 2), [w, h / n - 0.012, 0.022], { tint, vary: 0.3, rot: [0, -yaw, 0] });
    k.box("wood", P(q * w / 2, (i + 0.5) * h / n, 0), [0.022, h / n - 0.012, d], { tint, vary: 0.3, rot: [0, -yaw, 0] });
  }
  const m = Math.max(2, Math.round(d / 0.17));
  for (let i = 0; i < m; i++) k.box("wood", P(0, h, (i + 0.5) * d / m - d / 2), [w + 0.03, 0.022, d / m - 0.01], { tint, vary: 0.3, rot: [0, -yaw, 0] });
}

// js/world/secrets-throat.js
var WELL = [-1.15, 1];
var LEN = 36;
var DX = -0.2967;
var DZ = -0.955;
var PORCH = -3.1;
var key = (K) => (s) => {
  let i = 0;
  while (i < K.length - 2 && K[i + 1][0] < s) i++;
  const a = K[i], b = K[i + 1], t = Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0]))), k = t * t * (3 - 2 * t);
  return a[1] + (b[1] - a[1]) * k;
};
var floor = key([[-9, -0.57], [-1, -0.6], [1.5, -0.85], [6, -2.05], [10.5, -2.1], [15, -1.3], [19, -1], [LEN, -0.92]]);
var high = key([[-4, 2.35], [0, 2.5], [6, 2.05], [11, 2.05], [16, 2.2], [20, 2.3], [25, 1.5], [31, 1.3], [33.5, 1.7], [LEN, 1.75]]);
var wide = key([[-4, 1.75], [0, 1.72], [8, 1.8], [20, 1.9], [26, 1.25], [31, 1.05], [33.5, 1.1], [LEN, 0.84]]);
var ax = (s) => WELL[0] + DX * (LEN - s);
var az = (s) => WELL[1] + DZ * (LEN - s);
var sway = (s) => s > 3 && s < 33 ? Math.sin((s - 3) / 30 * Math.PI * 2) * 0.55 : 0;
var PLUG = { 1: 2.2, 2: 19.4, 3: 2.2, 4: null, 5: -0.4 };
function create(h) {
  const { ctx, S, P } = h, V = (x, y, z) => new THREE2.Vector3(x, y, z);
  let root = null, U2 = null, wall = null, plugs = {}, wallH = null, boots = null, mirror = null, water = null, hit = 0, was = false, age = 0, late = 0, told = 0, seenMarks = false, stepOff = 0;
  const pos = (s, side, y, out = V()) => {
    const k = sway(s) + side;
    return out.set(ax(s) - DZ * k * -1, y, az(s) + DX * k * -1);
  };
  const api = {
    LEN,
    floor,
    flinch: 0,
    plug: null,
    get open() {
      return S.tide.level < -0.7;
    },
    axis: (s, out) => pos(s, 0, floor(s), out),
    inside(p) {
      if (p.y > 3.4 || p.y < -4) return -1;
      const rx = p.x - WELL[0], rz = p.z - WELL[1], s = LEN - (rx * DX + rz * DZ), side = Math.abs(rx * -DZ + rz * DX + sway(s));
      return s > -0.5 && s < LEN + 1 && side < wide(s) + 0.5 ? Math.max(0, s) : -1;
    },
    async init() {
      solids();
      const places = ctx.sys.places;
      places?.put?.("boots", pos(17.8, 0.55, floor(17.8) + 0.15));
      places?.put?.("throat.mirror", pos(18.4, -0.95, floor(18.4) + 0.55));
      places?.put?.("throat.end", pos(18.4, 0, floor(18.4) + 0.5));
      const top = [-9.2, groundHeight(-9.2, -39.3), -39.3], foot = [-12, -0.58, -39.3], pts = [foot, [-11.62, -0.3, -39.3], [-9.95, 7.25, -39.3], top];
      api.ladder = { top, foot };
      h.add({ id: "throat.down", pos: h.fix(-10.05, 8.05, -39.3), radius: 2, label: "Climb down", hold: 0.4, when: () => P.y > 5 && !h.climbing && !P.carry, use() {
        h.climb({ pts: pts.slice().reverse(), s: 5, sound: "climb", yaw: 1.57, done() {
          if (S.tide.level > -0.9) h.note("the sea is at the foot of the ladder");
        } });
      } });
      h.add({ id: "throat.up", pos: h.fix(-11.5, 0.7, -39.3), radius: 2, label: "Climb up", hold: 0.2, when: () => P.y < 3 && !h.climbing, use() {
        h.climb({ pts, s: 5, sound: "climb", yaw: 1.57 });
      } });
      const exit = [0.55, 2.72, 0.3], well2 = [[WELL[0] + DX * 0.3, -0.9, WELL[1] + DZ * 0.3], [WELL[0], 0.2, WELL[1]], [WELL[0], 3.1, WELL[1]], [WELL[0] + 0.9, 3.25, WELL[1] - 0.3], exit];
      h.add({ id: "well.up", pos: h.fix(WELL[0], 0.4, WELL[1]), radius: 2.1, label: "Climb the well", hold: 0.6, when: () => h.night === 4 && P.y < 1 && !h.climbing, use() {
        h.f.throughThroat = true;
        h.climb({ pts: well2, s: 6, sound: "climb", every: 0.5, gain: 0.35, done() {
          h.log("Came up the cellar well from the sea cave.");
          h.note("it smells like a coin held in your mouth");
          ctx.bus.emit("throat:through", {});
        } });
        ctx.after(2.4, () => marks());
      } });
      h.add({ id: "well.down", pos: h.fix(WELL[0], 3.3, WELL[1]), radius: 1.7, label: "Climb down the well", hold: 1, when: () => h.night === 4 && S.tide.low && P.y > 2 && P.room === "cellar" && !h.climbing && !P.carry, use() {
        h.climb({ pts: well2.slice().reverse(), s: 6, sound: "climb", every: 0.5, gain: 0.35 });
      } });
      h.add({ id: "well.look", pos: h.fix(WELL[0], 3.2, WELL[1]), radius: 1.8, label: "Look down the well", hold: 0.6, when: () => P.room === "cellar" && P.y > 2 && !h.climbing && !seenMarks, use: () => marks() });
      h.add({ id: "throat.boots", pos: pos.bind(null, 17.8, 0.55, floor(17.8) + 0.2), radius: 1.9, label: "Look at the boots", hold: 0.5, when: () => !!boots?.visible || h.night >= 2 && !h.f.boots, use() {
        h.f.boots = true;
        h.note("his boots. Laces tied, socks folded inside");
        h.log("Elias’s boots are in the sea cave. Laces tied. Socks folded inside.");
        ctx.bus.emit("boots:found", {});
      } });
      if (ctx.renderer) build();
      h.bus.on("tide:whistle", () => {
        if (api.inside(P) >= 0) {
          h.snd("tide_whistle", ax(-3), 1.5, az(-3), { gain: 0.5, ref: 9 });
          h.note("the whistle. Twenty seconds");
        }
      });
      h.bus.on("step", () => {
        if (api.inside(P) > 0) h.snd("mud_suck", P.x, P.y, P.z, { gain: 0.22, rate: 1.2 });
      });
    },
    reset() {
      const n = h.night;
      api.plug = PLUG[n] ?? null;
      late = 0;
      told = 0;
      seenMarks = false;
      if (wallH) ctx.sys.physics?.removeStatic?.(wallH);
      wallH = null;
      if (api.plug != null) {
        const a = pos(api.plug + 0.35, 0, floor(api.plug) + 1.2);
        wallH = ctx.sys.physics?.addStaticBox?.(a.x, a.y, a.z, 2.2, 1.9, 0.3, Math.atan2(-DX, DZ), { surface: "sand", sight: true });
      }
      for (const k in plugs) plugs[k].visible = +k === api.plug;
      if (boots) boots.visible = n >= 2 && n !== 5 && !h.f.bootsGone;
    },
    fixed(dt) {
      const s = api.inside(P);
      api.s = s;
      if (s < 0) {
        late = 0;
        was = false;
        api.flinch = Math.max(0, api.flinch - dt * 2);
        return;
      }
      if (s > 23.5 && s < 33) P.crouch = true;
      const lit = P.flash && P.battery > 0 && Math.abs(P.pitch) < 1.2;
      if (lit && !was) age = 0;
      was = lit;
      age += dt;
      api.flinch = lit ? Math.min(1, age * 7) * (0.55 + 0.45 * Math.exp(-age * 1.5)) * (1 + 0.22 * Math.sin(age * 31) * Math.exp(-age * 3)) : Math.max(0, api.flinch - dt * 1.4);
      if (lit && age < dt * 1.5) {
        h.snd("mud_suck", P.x, P.y + 1, P.z, { gain: 0.5, rate: 0.6 });
        ctx.sys.stir?.add?.(0.4);
      }
      if (!told && s > 3) {
        told = 1;
        h.note("the wall is warm, and it is not stone");
      }
      if (told === 1 && api.plug != null && s > api.plug - 1.6) {
        told = 2;
        h.note(h.night === 1 ? "it is shut, a little way in" : "it is closed from here on");
      }
      if (S.tide.level > -0.62 && !(h.night === 4 && s > 22)) {
        late += dt;
        if (late > 2.5 && P.hp > 0) {
          late = -99;
          h.snd("wave_big", P.x, P.y, P.z, { gain: 1 });
          ctx.sys.render?.fade?.(1, 0.8);
          ctx.sys.player?.damage?.(400, "tide");
        }
      } else late = 0;
    },
    update(dt) {
      if (!root) return;
      const c = ctx.camera.position, near = h.eyeDist(-12.4, -38) < 34 && c.y < 16 && c.z < -31 || api.inside(c) >= 0 || c.y < 6.6 && Math.hypot(c.x, c.z) < 4;
      root.visible = near;
      if (!near) return;
      U2.uT.value = ctx.time.now % 3600;
      U2.uFE.value.copy(c);
      ctx.camera.getWorldDirection(U2.uFD.value);
      U2.uFl.value = api.inside(P) >= 0 ? api.flinch : P.flash && h.dist(-12, -37) < 7 ? 0.5 : 0;
      if (mirror) mirror.visible = h.night >= 2 && !S.run.mirrorParts.throat;
      water.position.y = S.tide.level - 0.01;
      water.visible = S.tide.level < -0.55;
      void dt;
    }
  };
  function marks() {
    seenMarks = true;
    h.note("scratches, thousands, all going up. Near the top somebody has filed them smooth");
    h.log("Scratch marks climb the wall of the well. Near the top they have been filed smooth.");
  }
  function solids() {
    const ph = ctx.sys.physics;
    if (!ph?.addStatic) return;
    const p = [], ix = [], X0 = -15.4, X1 = -10.4, Z02 = -43.4, Z1 = -33.6, c = 0.35, nx = Math.ceil((X1 - X0) / c), nz = Math.ceil((Z1 - Z02) / c), dead = (x, z, y) => {
      const s = LEN - ((x - WELL[0]) * DX + (z - WELL[1]) * DZ), side = Math.abs((x - WELL[0]) * -DZ + (z - WELL[1]) * DX);
      return s > PORCH - 0.2 && side < 1.5 && y > -0.4;
    };
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = X0 + i * c, z = Z02 + j * c;
      p.push(x, groundHeight(x, z), z);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, x = X0 + (i + 0.5) * c, z = Z02 + (j + 0.5) * c, y = Math.max(p[a * 3 + 1], p[(a + nx + 2) * 3 + 1]);
      if (dead(x, z, y)) continue;
      ix.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
    }
    put(p, ix, "rock");
    const q = [], jx = [];
    let n = 0;
    const ring = [[-1, 1.7], [-1, 0.55], [-0.8, 0], [0, 0], [0.8, 0], [1, 0.55], [1, 1.7]];
    for (let s = PORCH - 0.6; s <= LEN + 0.01; s += 0.55) {
      const f = floor(s), w = wide(s) * 0.92;
      for (const [a, b] of ring) {
        const k = pos(s, a * w, f + b);
        q.push(k.x, k.y, k.z);
      }
      if (n++) {
        const o = (n - 2) * 7;
        for (let i = 0; i < 6; i++) jx.push(o + i, o + i + 1, o + i + 7, o + i + 1, o + i + 8, o + i + 7);
      }
    }
    put(q, jx, "rock");
    ph.addStaticBox?.(WELL[0], -1.12, WELL[1], 1.1, 0.2, 1.1, 0, { surface: "rock" });
    for (const a of [0.9, 1.57, 2.25, -2.25, -1.57, -0.9].map((k) => k + Math.atan2(-DX, DZ) + Math.PI)) if (Math.cos(a - Math.atan2(DX, -DZ)) < 0.35) ph.addStaticBox?.(WELL[0] + Math.sin(a) * 0.98, 0.5, WELL[1] - Math.cos(a) * 0.98, 0.5, 1.5, 0.1, a, { surface: "stone", sight: false });
    ph.addStaticBox?.(WELL[0], 2.95, WELL[1], 0.82, 0.24, 0.82, 0, { surface: "stone", sight: false });
    function put(pp, ii, surface) {
      const g = new THREE2.BufferGeometry();
      g.setAttribute("position", new THREE2.Float32BufferAttribute(pp, 3));
      g.setIndex(ii);
      ph.addStatic({ geometry: g, matrixWorld: new THREE2.Matrix4() }, { surface });
      g.dispose();
    }
  }
  function flesh() {
    const m = ctx.assets.material("mud", { side: THREE2.BackSide, vertexColors: true });
    m.name = "throat";
    m.color.set(13280157);
    m.metalness = 0;
    m.metalnessMap = null;
    m.normalScale.set(0.7, 0.7);
    U2 = { uT: { value: 0 }, uFE: { value: V() }, uFD: { value: V(0, 0, -1) }, uFl: { value: 0 } };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U2);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT,uFl; uniform vec3 uFE,uFD; varying float vPull;").replace("#include <begin_vertex>", `vec3 transformed=position; vec3 td=position-uFE; float tl=length(td), tk=smoothstep(.80,.97,dot(td/max(tl,.01),uFD))*smoothstep(13.,2.,tl)*uFl; vPull=tk; transformed+=normal*(tk*(-.11-.05*sin(position.z*7.+uT*3.)) + .022*sin(uT*.571+position.z*.45)*smoothstep(-.4,.6,position.y+1.4));`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vPull;").replace("#include <lights_fragment_begin>", THREE2.ShaderChunk.lights_fragment_begin.replaceAll("NUM_DIR_LIGHTS > 0", "NUM_DIR_LIGHTS > 99")).replace("#include <aomap_fragment>", "#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=.16; reflectedLight.indirectSpecular*=.1; reflectedLight.directDiffuse*=1.-.25*vPull;").replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(.34,.5,texture2D(roughnessMap,vRoughnessMapUv).g);");
    };
    return m;
  }
  function build() {
    root = new THREE2.Group();
    root.name = "throat cave";
    ctx.scene.add(root);
    const mat = flesh(), A = 26, p = [], n = [], uv = [], col = [], ix = [];
    let rows = 0;
    const shape = (s, a, o) => {
      const f = floor(s), H = high(s) / 2, w = wide(s), rib = Math.pow(Math.abs(Math.sin(s * 2.95 + 0.25 * Math.sin(a * 2))), 0.55), c = -Math.cos(a), lump = 0.05 * Math.sin(s * 1.3 + a * 3) + 0.035 * Math.sin(s * 3.7 - a * 5), r = 0.86 + 0.15 * rib + lump;
      let y = f + H + c * H * (c < 0 ? Math.min(1, 1.02) : r) + (c < 0 ? 0.05 * (1 - rib) * (1 + c) : 0);
      if (c < -0.5) y = f + (y - f) * 0.55 + 0.02 * rib;
      if (s < -1.2) s += (-1.2 - s) / 1.9 * Math.max(0, y - f) * 0.44;
      const q = pos(s, Math.sin(a) * w * (c < -0.3 ? 0.6 + 0.4 * r : r), y, o);
      return q;
    };
    const a0 = V(), a1 = V(), a2 = V(), nn = V();
    for (let s = PORCH; s <= LEN - 0.66; s += 0.21, rows++) for (let i = 0; i <= A; i++) {
      const a = i / A * Math.PI * 2;
      shape(s, a, a0);
      shape(s + 0.05, a, a1);
      shape(s, a + 0.05, a2);
      nn.crossVectors(a1.sub(a0), a2.sub(a0)).normalize();
      p.push(a0.x, a0.y, a0.z);
      n.push(nn.x, nn.y, nn.z);
      uv.push(s * 0.5, i / A * 3.2);
      const rib = Math.pow(Math.abs(Math.sin(s * 2.95 + 0.25 * Math.sin(a * 2))), 0.8), low = Math.max(0, -Math.cos(a)), d = (0.5 + 0.5 * rib) * (1 - 0.35 * Math.max(0, Math.cos(a))) * (s < -1 ? 0.55 + 0.45 * (s - PORCH) / 2.1 : 1);
      col.push(d * (0.86 + 0.14 * rib), d * (0.72 + 0.1 * (1 - low)), d * (0.74 + 0.08 * low));
    }
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < A; i++) {
      const k2 = j * (A + 1) + i;
      ix.push(k2, k2 + 1, k2 + A + 1, k2 + 1, k2 + A + 2, k2 + A + 1);
    }
    const g = geo(p, n, uv, col, ix);
    {
      const t = V(), c = V();
      let inward = 0;
      for (let i = 0; i < 40; i++) {
        const k2 = i * 97 % (rows * (A + 1)) * 3, s = PORCH + Math.floor(k2 / 3 / (A + 1)) * 0.21;
        pos(s, 0, floor(s) + high(s) / 2, c);
        t.set(p[k2], p[k2 + 1], p[k2 + 2]).sub(c);
        if (t.dot(nn.set(n[k2], n[k2 + 1], n[k2 + 2])) < 0) inward++;
      }
      if (inward > 20) {
        const q = g.attributes.normal;
        for (let i = 0; i < q.array.length; i++) q.array[i] *= -1;
      }
    }
    wall = new THREE2.Mesh(g, mat);
    wall.name = "throat";
    wall.receiveShadow = true;
    wall.frustumCulled = false;
    root.add(wall);
    mat.side = THREE2.DoubleSide;
    for (const s of new Set(Object.values(PLUG).filter((x) => x != null))) {
      const R = 12, B = 40, pp = [], uu = [], cc = [], jj = [];
      for (let j = 0; j <= R; j++) for (let i = 0; i <= B; i++) {
        const q = j / R, a = i / B * Math.PI * 2, f = Math.pow(Math.abs(Math.sin(a * 6.5 + q)), 0.6), o = shape(s - (1 - q) * 0.5 * (s < 0 ? -0.4 : 1) - f * 0.13 * q * (1 - q) * 3, a, V()), m2 = pos(s, 0, floor(s) + high(s) * 0.46);
        o.x = m2.x + (o.x - m2.x) * (q * 1.06 + 0.012) + DX * ((1 - q) * 0.55 - f * 0.12);
        o.z = m2.z + (o.z - m2.z) * (q * 1.06 + 0.012) + DZ * ((1 - q) * 0.55 - f * 0.12);
        o.y = m2.y + (o.y - m2.y) * (q * 1.06 + 0.012);
        pp.push(o.x, o.y, o.z);
        uu.push(q * 1.5, a);
        const d = 0.3 + 0.7 * f * Math.min(1, q * 2 + 0.15);
        cc.push(d * 0.95, d * 0.74, d * 0.76);
      }
      for (let j = 0; j < R; j++) for (let i = 0; i < B; i++) {
        const k2 = j * (B + 1) + i;
        jj.push(k2, k2 + 1, k2 + B + 1, k2 + 1, k2 + B + 2, k2 + B + 1);
      }
      const pg = geo(pp, null, uu, cc, jj);
      pg.computeVertexNormals();
      const m = new THREE2.Mesh(pg, mat);
      m.receiveShadow = true;
      m.visible = false;
      m.name = "throat shut";
      root.add(m);
      plugs[s] = m;
    }
    {
      const q = [], j = [];
      let k2 = 0;
      for (let s = 1; s < 17; s += 1, k2++) {
        for (const e of [-1, 1]) {
          const o = pos(s, e * (wide(s) + 0.1), 0);
          q.push(o.x, 0, o.z);
        }
        if (k2) j.push(k2 * 2 - 2, k2 * 2, k2 * 2 - 1, k2 * 2 - 1, k2 * 2, k2 * 2 + 1);
      }
      const wg = geo(q, null, null, null, j);
      wg.computeVertexNormals();
      const wm = new THREE2.MeshStandardMaterial({ name: "throat water", color: 659984, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.86, side: THREE2.DoubleSide });
      water = new THREE2.Mesh(wg, wm);
      water.name = "throat water";
      root.add(water);
    }
    well();
    const k = new Kit(ctx, root);
    ladder(k, [-11.62, -0.58, -39.3], [-9.95, 7.25, -39.3], 1.57);
    boots = new THREE2.Group();
    boots.name = "boots";
    const b = new Kit(ctx, boots);
    for (const e of [-1, 1]) {
      const x = e * 0.085, t = e * 0.06;
      b.frame(x, 0, 0, t);
      b.box("oilcloth", [0, 0.03, -0.045], [0.095, 0.035, 0.29], { tint: 1512207, ch: 0.012 });
      b.box("oilcloth", [0, 0.075, -0.085], [0.09, 0.07, 0.19], { tint: 3023900, ch: 0.03 });
      b.cyl("oilcloth", [0, 0.165, 0.045], 0.05, 0.2, { tint: 3023900, r2: 0.056, seg: 16, open: true });
      b.cyl("fabric", [0, 0.235, 0.045], 0.044, 0.05, { tint: 7170658, r2: 0.046 });
      for (let i = 0; i < 4; i++) b.pipe("fabric", [[-0.03, 0.1 + i * 0.035, -0.01 - i * 2e-3], [0, 0.112 + i * 0.035, -0.018 - i * 2e-3], [0.03, 0.1 + i * 0.035, -0.01 - i * 2e-3]], 32e-4, { tint: 9077362, sides: 5, seg: 4 });
      b.pipe("fabric", [[0, 0.215, -0.012], [0.022 * e, 0.235, -0.03], [0.03 * e, 0.19, -0.035], [0, 0.213, -0.014]], 34e-4, { tint: 9077362, sides: 5 });
      b.pipe("fabric", [[0, 0.215, -0.012], [-0.026 * e, 0.225, -0.03], [-0.03 * e, 0.17, -0.03]], 34e-4, { tint: 9077362, sides: 5 });
    }
    b.build("boots");
    pos(17.8, 0.55, floor(17.8) + 0.03, boots.position);
    boots.rotation.y = -2.6;
    boots.visible = false;
    root.add(boots);
    ctx.sys.places?.putObject?.("boots", boots);
    mirror = new THREE2.Mesh(new THREE2.ExtrudeGeometry(new THREE2.Shape([[-0.14, -0.1], [0.05, -0.13], [0.15, 0.02], [0.06, 0.13], [-0.1, 0.11]].map((q) => new THREE2.Vector2(...q))), { depth: 8e-3, bevelEnabled: false }), new THREE2.MeshStandardMaterial({ name: "mirror piece", color: 11451320, metalness: 1, roughness: 0.12, emissive: 3819076, emissiveIntensity: 0.25 }));
    pos(18.4, -0.98, floor(18.4) + 0.52, mirror.position);
    mirror.rotation.set(-0.35, 1.2, 0.3);
    root.add(mirror);
    k.build("throat ladder");
  }
  function well() {
    const R = 0.738, seg = 30, yA = -0.95, yM = 0.72, yB = 2.74, c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const g = c.getContext("2d");
    g.fillStyle = "#6b6a64";
    g.fillRect(0, 0, 1024, 1024);
    let sd = 5;
    const r = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 3800; i++) {
      g.fillStyle = `rgba(${r() > 0.5 ? "30,32,30" : "120,118,108"},${0.03 + r() * 0.06})`;
      g.fillRect(r() * 1024, r() * 1024, 20 + r() * 60, 6 + r() * 22);
    }
    for (let y = 64; y < 1024; y += 78) {
      g.fillStyle = "rgba(14,15,14,.6)";
      g.fillRect(0, y, 1024, 4);
      for (let x = y / 78 % 2 * 60; x < 1024; x += 122) g.fillRect(x, y, 4, 78);
    }
    for (let i = 0; i < 2600; i++) {
      const x = r() * 1024, y = 190 + Math.pow(r(), 0.8) * 834, L = 26 + r() * 90, f = (r() - 0.5) * 8;
      for (let q = 0; q < 4; q++) {
        g.strokeStyle = `rgba(${r() > 0.35 ? "196,190,176" : "18,18,16"},${0.16 + r() * 0.34})`;
        g.lineWidth = 0.8 + r() * 1.4;
        g.beginPath();
        g.moveTo(x + q * 7, y + r() * 10);
        g.lineTo(x + q * 7 + f, Math.max(176 + r() * 14, y - L - r() * 20));
        g.stroke();
      }
    }
    const sm = g.createLinearGradient(0, 60, 0, 200);
    sm.addColorStop(0, "rgba(128,126,118,.9)");
    sm.addColorStop(0.8, "rgba(138,136,128,.92)");
    sm.addColorStop(1, "rgba(128,126,118,0)");
    g.fillStyle = sm;
    g.fillRect(0, 40, 1024, 170);
    const t = new THREE2.CanvasTexture(c);
    t.colorSpace = THREE2.SRGBColorSpace;
    t.anisotropy = 4;
    const m = new THREE2.MeshStandardMaterial({ name: "well wall", map: t, roughness: 0.5, side: THREE2.DoubleSide });
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_begin>", THREE2.ShaderChunk.lights_fragment_begin.replaceAll("NUM_DIR_LIGHTS > 0", "NUM_DIR_LIGHTS > 99")).replace("#include <aomap_fragment>", "#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=.2;");
    };
    const p = [], uv = [], ix = [], open = Math.atan2(DX, -DZ);
    for (const [lo, hi, gap] of [[yA, yM, 0.98], [yM, yB, 0]]) {
      const o = p.length / 3;
      for (let j = 0; j <= 4; j++) for (let i = 0; i <= seg; i++) {
        const a = open + gap + (Math.PI * 2 - gap * 2) * i / seg, y = lo + (hi - lo) * j / 4;
        p.push(WELL[0] + Math.sin(a) * R, y, WELL[1] - Math.cos(a) * R);
        uv.push(a / 6.283 * 2, (y - yA) / (yB - yA));
      }
      for (let j = 0; j < 4; j++) for (let i = 0; i < seg; i++) {
        const k = o + j * (seg + 1) + i;
        ix.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1);
      }
    }
    const wg = geo(p, null, uv, null, ix);
    wg.computeVertexNormals();
    const w = new THREE2.Mesh(wg, m);
    w.receiveShadow = true;
    w.name = "well shaft";
    root.add(w);
    const fl = new THREE2.Mesh(new THREE2.CircleGeometry(0.95, 24), materials(ctx, "mud"));
    fl.rotation.x = -Math.PI / 2;
    fl.position.set(WELL[0], -0.9, WELL[1]);
    fl.receiveShadow = true;
    const wc = new Float32Array(26 * 3).fill(0.5);
    fl.geometry.setAttribute("color", new THREE2.BufferAttribute(wc, 3));
    root.add(fl);
  }
  function geo(p, n, uv, col, ix) {
    const g = new THREE2.BufferGeometry();
    g.setAttribute("position", new THREE2.Float32BufferAttribute(p, 3));
    if (n) g.setAttribute("normal", new THREE2.Float32BufferAttribute(n, 3));
    if (uv) g.setAttribute("uv", new THREE2.Float32BufferAttribute(uv, 2));
    if (col) g.setAttribute("color", new THREE2.Float32BufferAttribute(col, 3));
    g.setIndex(ix);
    return g;
  }
  void hit;
  void stepOff;
  return api;
}

// js/world/secrets-pools.js
import * as THREE3 from "three";
var POOLS = [[5.6, -38.9, 1.25, 0.8, 0.25], [8.2, -39.5, 1.3, 0.9, 0.12], [11, -39.9, 1.35, 0.95, 0.04], [14, -40, 1.35, 0.95, -0.04], [17, -39.7, 1.3, 0.9, -0.14], [CUT.pool.x, CUT.pool.z, 0.82, 0.82, 0], [23.2, -38.3, 1.2, 0.78, -0.34]];
var DEEP = 5;
var THINGS = ["a brass shackle, still bright inside", "the arm of a sextant", "a silver spoon with a ship on it", "a ring of ship’s keys", "a porthole catch, good brass", "a silver cigarette case. Empty", "a ship’s tap, good brass", "a bosun’s whistle. It is full of water", "a dish from a first class table, whole", "half a brass clock. It has no hands"];
var LY = -0.62;
var CRABS = 44;
var LIMPETS = 130;
function create2(h) {
  const { ctx, S, P } = h, V = (x, y, z) => new THREE3.Vector3(x, y, z);
  let root = null, crabM = null, limM = null, water = null, man = null, warm = false, fish = true, hermit = 0, tick = 0, metDeep = false, ready = false;
  const crabs = [], lims = [], M = new THREE3.Matrix4(), q = new THREE3.Quaternion(), e = new THREE3.Euler(), p3 = V(), s3 = V(), n3 = V(), near = (i) => {
    const k = POOLS[i];
    return h.dist(k[0], k[1]);
  };
  const api = {
    finds: [],
    pools: POOLS,
    crabs: { n: CRABS, ran: 0, total: 0, list: crabs },
    limpets: { clamped: 0, list: lims },
    get face() {
      return S.tide.level < -1 && h.night !== 3;
    },
    get open() {
      return S.tide.level < -1;
    },
    async init() {
      place();
      for (const [x, z] of [[20.4, -39.2]]) ctx.sys.physics?.addStaticBox?.(x, -0.5, z, 0.62, 0.5, 0.62, 0, { surface: "rock", sight: false });
      const X2 = 12, top = [X2, groundHeight(X2, -32), -32], foot = [X2, -0.72, -36], pts = [foot, [X2, -0.5, -35.55], [X2, 6.3, -33.05], top];
      api.ladder = { top, foot };
      h.add({ id: "pools.down", pos: h.fix(X2, 7.05, -33.25), radius: 2, label: "Climb down", hold: 0.4, when: () => P.y > 4 && !h.climbing && !P.carry, use() {
        h.climb({ pts: pts.slice().reverse(), s: 4.6, sound: "climb", yaw: Math.PI, done() {
          if (S.tide.level > -0.9) h.note("the pools are under the sea");
        } });
      } });
      h.add({ id: "pools.up", pos: h.fix(X2, 0.6, -35.5), radius: 2, label: "Climb up", hold: 0.2, when: () => P.y < 2 && !h.climbing, use() {
        h.climb({ pts, s: 4.6, sound: "climb", yaw: Math.PI });
      } });
      for (let i = 0; i < 5; i++) h.add({ id: "pool.find." + i, pos: (o) => {
        const k = api.finds[i];
        return k ? o.set(k.x, LY, k.z) : o.set(0, -99, 0);
      }, radius: 2, label: "Feel about in the pool", hold: 1.6, when: () => api.open && !!api.finds[i] && !api.finds[i].taken && !P.carry, use() {
        take(api.finds[i]);
      } });
      h.add({ id: "pool.fish", pos: h.fix(POOLS[3][0], LY, POOLS[3][1]), radius: 2.1, label: "Catch the fish", hold: 2, when: () => api.open && fish && !P.carry && !api.finds.some((k) => !k.taken && Math.hypot(k.x - POOLS[3][0], k.z - POOLS[3][1]) < 1.4), use() {
        fish = false;
        h.snd("splash_small", POOLS[3][0], LY, POOLS[3][1], { gain: 0.8 });
        S.run.items.pilchards = (S.run.items.pilchards || 0) + 1;
        h.note("a small silver fish. Wick will want that");
        h.bus.emit("pool:fish", {});
      } });
      h.add({ id: "pool.deep", pos: h.fix(POOLS[DEEP][0], LY, POOLS[DEEP][1]), radius: 2.2, label: "Look into the deep one", hold: 0.8, when: () => api.open && !metDeep, use() {
        metDeep = true;
        h.note("somebody is standing at the bottom, looking up. He is only waiting");
        h.log("One pool is much deeper than the others. Somebody is standing at the bottom of it.");
        ctx.sys.player?.scare?.(18);
        h.snd("bubbles", POOLS[DEEP][0], LY, POOLS[DEEP][1], { gain: 0.6 });
        h.bus.emit("pool:face", {});
      } });
      if (ctx.renderer) build();
      ready = true;
    },
    reset() {
      const n = h.night;
      fish = true;
      hermit = 0;
      warm = false;
      metDeep = false;
      api.crabs.total = 0;
      api.finds.length = 0;
      const spots = [0, 1, 2, 4, 6].sort(() => ctx.rng() - 0.5), names = THINGS.slice();
      for (let i = 0; i < 4; i++) {
        const k = POOLS[spots[i]], a = ctx.rng() * 6.28;
        api.finds.push({ x: k[0] + Math.cos(a) * k[2] * 0.45, z: k[1] + Math.sin(a) * k[3] * 0.45, taken: false, worth: 10 + ctx.rng.int(0, 15), text: names.splice(ctx.rng.int(0, names.length - 1), 1)[0] });
      }
      if (!S.perm.watch && !h.f.watch && !S.run.items.watch && n >= 2) {
        api.finds[0].watch = true;
        api.finds[0].text = "a pocket watch. Stopped at twenty past four";
      }
      for (const c of crabs) {
        c.x = c.hx;
        c.z = c.hz;
        c.v = 0;
        c.hide = 0;
      }
    },
    fixed(dt) {
      if (++tick % 3) return;
      dt *= 3;
      const open = api.open, d = h.dist(14, -39);
      if (!open || d > 22 || P.y > 9) {
        api.crabs.ran = 0;
        if (man) {
          man.dispose();
          man = null;
        }
        return;
      }
      let ran = 0;
      for (const c of crabs) {
        const lit = h.flash(c.x, c.y, c.z, 9, 0.955);
        if (lit) {
          if (!c.v && !c.hide) {
            api.crabs.total++;
            if (tick % 9 === 0) h.snd("tick", c.x, c.y, c.z, { gain: 0.25, rate: 1.7 });
          }
          c.v = 1.5;
          c.hide = 5 + c.k * 4;
        }
        if (c.v > 0) {
          const a = Math.atan2(c.x - P.x, c.z - P.z) + (c.k - 0.5) * 1.5;
          const nx = c.x + Math.sin(a) * c.v * dt, nz = c.z + Math.cos(a) * c.v * dt;
          if (Math.hypot(nx - c.hx, nz - c.hz) < 2.2 && coast(nx, nz) > -7 && groundHeight(nx, nz) < 0.5) {
            c.x = nx;
            c.z = nz;
            c.y = ground(nx, nz);
            c.yaw = a + Math.PI / 2;
          }
          c.v = Math.max(0, c.v - dt * 0.9);
          ran++;
        } else if (c.hide > 0) {
          c.hide -= dt;
          if (c.hide <= 0) c.back = true;
        } else if (c.back) {
          const ax2 = c.hx - c.x, az2 = c.hz - c.z, L = Math.hypot(ax2, az2);
          if (L < 0.05) {
            c.back = false;
            c.yaw = c.k * 0.3 - 0.15;
          } else {
            c.x += ax2 / L * 0.12 * dt;
            c.z += az2 / L * 0.12 * dt;
            c.y = ground(c.x, c.z);
          }
        }
      }
      api.crabs.ran = ran;
      let cl = 0;
      for (const c of lims) {
        const lit = h.flash(c.x, c.y, c.z, 7, 0.96);
        if (lit && c.down < 0.1) h.snd("click", c.x, c.y, c.z, { gain: 0.08, rate: 2.2 });
        c.t = lit ? 3 : Math.max(0, c.t - dt);
        c.down += ((c.t > 0 ? 1 : 0) - c.down) * Math.min(1, dt * (c.t > 0 ? 16 : 0.8));
        if (c.down > 0.5) cl++;
      }
      api.limpets.clamped = cl;
      if (!warm && P.y < 0.2 && POOLS.some((k, i) => near(i) < k[2] + 0.2)) {
        warm = true;
        h.note("the water is as warm as skin");
        h.snd("splash_small", P.x, P.y, P.z, { gain: 0.5 });
      }
      if (!hermit && h.night >= 2 && P.y < 2 && S.mode === "night") {
        hermit = 1;
        if (ctx.rng() < 0.55) {
          hermit = 2;
          ctx.sys.enemies?.spawn?.("hermit", { x: 24.6, y: -0.7, z: -40.6, yaw: 1, still: true });
        }
      }
      if (ctx.renderer && !man && near(DEEP) < 9) {
        man = ctx.sys.humans?.spawn?.("sailor3", { pos: p3.set(POOLS[DEEP][0], -3.72, POOLS[DEEP][1] + 0.12), yaw: Math.PI, lod: 1 }) || null;
        man?.pose?.("stand");
      }
    },
    update(dt) {
      if (!root) return;
      const c = ctx.camera.position, d = h.eyeDist(14, -38);
      root.visible = d < 46 && (c.y > 12 || d < 30 || c.z < -30);
      if (!root.visible) return;
      const open = S.tide.level < -0.66;
      water.visible = open;
      crabM.visible = limM.visible = open && d < 24;
      if (man?.root) {
        man.root.visible = open;
        man.root.rotation.x = 0;
        try {
          man.A?.set?.("neck", -24, 0, 0);
          man.A?.set?.("head", -38, 0, 0);
          man.dirty = true;
        } catch {
        }
      }
      if (!crabM.visible) return;
      const t = ctx.time.now;
      for (let i = 0; i < crabs.length; i++) {
        const k = crabs[i], run = k.v > 0 ? 1 : 0;
        q.setFromEuler(e.set(Math.sin(t * 31 + i) * 0.05 * run, -k.yaw, Math.cos(t * 27 + i * 2) * 0.06 * run, "YXZ"));
        M.compose(p3.set(k.x, k.y + 0.012 * run * Math.abs(Math.sin(t * 29 + i)), k.z), q, s3.setScalar(k.s * (k.hide > 0 && !k.v ? 0.86 : 1)));
        crabM.setMatrixAt(i, M);
      }
      crabM.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < lims.length; i++) {
        const k = lims[i];
        M.compose(p3.set(k.x, k.y, k.z), k.q, s3.set(k.s * (1 + k.down * 0.12), k.s * (1.15 - k.down * 0.6), k.s * (1 + k.down * 0.12)));
        limM.setMatrixAt(i, M);
      }
      limM.instanceMatrix.needsUpdate = true;
      void dt;
    }
  };
  function ground(x, z) {
    let y = groundHeight(x, z);
    for (const k of POOLS) {
      const c = Math.cos(k[4]), s = Math.sin(k[4]), dx = x - k[0], dz = z - k[1], a = (dx * c + dz * s) / k[2], b = (-dx * s + dz * c) / k[3], r = a * a + b * b;
      if (r < 1) y = Math.min(y, LY - 0.1);
    }
    return y;
  }
  function take(k) {
    k.taken = true;
    h.snd("splash_small", k.x, LY, k.z, { gain: 0.7 });
    ctx.after(0.5, () => h.snd("coin", k.x, LY, k.z, { gain: 0.5 }));
    if (k.watch) {
      h.f.watch = true;
      S.run.items.watch = 1;
      h.note(k.text);
      h.log("A pocket watch out of the tide pools. Stopped at twenty past four.");
    } else {
      ctx.sys.money?.earn?.(k.worth, "salvage");
      h.note(`${k.text}. $${k.worth}`);
    }
    h.bus.emit("pool:find", { worth: k.watch ? 0 : k.worth, text: k.text });
  }
  function place() {
    const r = makeRng(771);
    for (let i = 0; i < CRABS * 4 && crabs.length < CRABS; i++) {
      const k = POOLS[r.int(0, 6)], a = r() * 6.28, d = 0.5 + r() * 1.5, x = k[0] + Math.cos(a) * k[2] * d, z = k[1] + Math.sin(a) * k[3] * d;
      if (groundHeight(x, z) > -0.2 || Math.hypot(x - 20.4, z + 39.2) < 1.1) continue;
      crabs.push({ x, z, hx: x, hz: z, y: ground(x, z), yaw: r.range(-0.15, 0.15), s: r.range(0.7, 1.5), v: 0, hide: 0, k: r(), back: false });
    }
    api.crabs.n = crabs.length;
    const up = V(0, 1, 0);
    for (let i = 0; i < 9e3 && lims.length < LIMPETS; i++) {
      const x = r.range(3, 25), z = r.range(-43, -34.4), y = groundHeight(x, z);
      if (y < -0.9 || y > 2.4 || beachAt(x, z) > 0.05 || y < -0.3 && r() > 0.3) continue;
      const gx = groundHeight(x + 0.12, z) - groundHeight(x - 0.12, z), gz = groundHeight(x, z + 0.12) - groundHeight(x, z - 0.12);
      n3.set(-gx, 0.24, -gz).normalize();
      lims.push({ x, y: y - 4e-3, z, q: new THREE3.Quaternion().setFromUnitVectors(up, n3), s: r.range(0.045, 0.085), down: 0, t: 0 });
    }
  }
  function build() {
    root = new THREE3.Group();
    root.name = "tide pools";
    ctx.scene.add(root);
    const k = new Kit(ctx, root), r = makeRng(5521);
    ladder(k, [12, -0.72, -35.6], [12, 6.3, -33.05], Math.PI);
    POOLS.forEach(([x, z, rx, rz, yw], n) => {
      const N = n === DEEP ? 15 : 21;
      for (let i = 0; i < N; i++) {
        const a = i / N * 6.283 + r.range(-0.1, 0.1), c = Math.cos(yw), s = Math.sin(yw), ex = Math.cos(a) * (rx + 0.12), ez = Math.sin(a) * (rz + 0.12), px = x + ex * c - ez * s, pz = z + ex * s + ez * c, y = Math.min(groundHeight(px, pz), LY + 0.05);
        k.frame(px, y, pz, a + yw);
        k.box("rock", [0, LY - y - 0.05, 0], [r.range(0.24, 0.42), r.range(0.22, 0.36), r.range(0.42, 0.7)], { tint: 4081476, rot: [r.range(-0.3, 0.3), r.range(-0.3, 0.3), r.range(-0.25, 0.25)], ch: 0.08, tile: 0.8 });
        if (i % 2) for (let w = 0; w < 5; w++) {
          const L = r.range(0.16, 0.42), b = r.range(-0.5, 0.5);
          k.pipe("fabric", [[-0.1, LY - y + 0.09, b * 0.5], [-0.1 - L * 0.45, LY - y + 0.07, b * 0.55], [-0.1 - L, LY - y - 0, b * 0.7 + r.range(-0.1, 0.1)]], r.range(6e-3, 0.016), { tint: [9064279, 7618378, 10117734][w % 3], sides: 4, seg: 4, scale: [1, 1, 1] });
        }
      }
    });
    {
      const [x, z, rr] = POOLS[DEEP];
      k.frame(x, 0, z, 0);
      const g = new THREE3.CylinderGeometry(rr + 0.06, rr * 0.8, 3.5, 22, 7, true), a = g.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const t = 1 + 0.09 * Math.sin(a.getY(i) * 3 + Math.atan2(a.getZ(i), a.getX(i)) * 3);
        a.setX(i, a.getX(i) * t);
        a.setZ(i, a.getZ(i) * t);
      }
      g.computeVertexNormals();
      k.geo(g, "rock:two", { at: [0, LY - 1.62, 0], tint: 2304808, uvs: [4, 3], vary: 0 });
      k.geo(new THREE3.CircleGeometry(rr, 18), "rock", { at: [0, LY - 3.35, 0], rot: [-1.57, 0, 0], tint: 724750 });
    }
    k.build("tide pools");
    {
      const p = [], c = [], ix = [];
      POOLS.forEach(([x, z, rx, rz, yw], n) => {
        const o = p.length / 3, N = 22;
        p.push(x, LY, z);
        c.push(n === DEEP ? 0.2 : 0.8, 1, 1);
        for (let i = 0; i < N; i++) {
          const a = i / N * 6.283, ex = Math.cos(a) * (rx + 0.06), ez = Math.sin(a) * (rz + 0.06);
          p.push(x + ex * Math.cos(yw) - ez * Math.sin(yw), LY, z + ex * Math.sin(yw) + ez * Math.cos(yw));
          c.push(1, 1, 1);
          ix.push(o, o + 1 + (i + 1) % N, o + 1 + i);
        }
      });
      const g = new THREE3.BufferGeometry();
      g.setAttribute("position", new THREE3.Float32BufferAttribute(p, 3));
      g.setAttribute("color", new THREE3.Float32BufferAttribute(c, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
      const m = new THREE3.MeshStandardMaterial({ name: "pool water", color: 1919542, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.62, depthWrite: false });
      const U2 = { uT: { value: 0 } };
      m.onBeforeCompile = (s) => {
        s.uniforms.uT = U2.uT;
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWq;").replace("#include <project_vertex>", "#include <project_vertex>\nvWq=(modelMatrix*vec4(transformed,1.)).xyz;");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWq; uniform float uT;").replace("#include <normal_fragment_maps>", "vec2 pw=vec2(sin(vWq.x*11.+uT*1.3)+sin(vWq.z*17.-uT*1.7),sin(vWq.z*13.+uT*1.1)+sin(vWq.x*19.+uT*1.9))*.012; normal=normalize(normal+(viewMatrix*vec4(pw.x,0.,pw.y,0.)).xyz);");
      };
      water = new THREE3.Mesh(g, m);
      water.name = "pool water";
      water.renderOrder = 1;
      water.onBeforeRender = () => {
        U2.uT.value = ctx.time.now % 3600;
      };
      root.add(water);
    }
    crabM = new THREE3.InstancedMesh(crabGeo(), new THREE3.MeshStandardMaterial({ name: "crab", vertexColors: true, roughness: 0.42 }), crabs.length);
    crabM.frustumCulled = false;
    crabM.castShadow = true;
    crabM.name = "crabs";
    root.add(crabM);
    limM = new THREE3.InstancedMesh(limpetGeo(), new THREE3.MeshStandardMaterial({ name: "limpet near", roughness: 0.6, color: 7104346 }), lims.length);
    limM.frustumCulled = false;
    limM.castShadow = true;
    limM.name = "limpets near";
    root.add(limM);
  }
  function crabGeo() {
    const P3 = [], C3 = [], I = [], put = (g2, m, col) => {
      const a = g2.attributes.position, o = P3.length / 3;
      for (let i = 0; i < a.count; i++) {
        p3.fromBufferAttribute(a, i).applyMatrix4(m);
        P3.push(p3.x, p3.y, p3.z);
        const k = 0.75 + 0.4 * Math.sin(p3.x * 190) * Math.sin(p3.z * 210);
        C3.push(col[0] * k, col[1] * k, col[2] * k);
      }
      const ix = g2.index;
      for (let i = 0; i < ix.count; i++) I.push(o + ix.getX(i));
    }, shell = new THREE3.SphereGeometry(1, 12, 7), leg = new THREE3.CylinderGeometry(16e-4, 34e-4, 1, 4, 1, true), one = (x, y, z, sx, sy, sz, rx, ry, rz) => M.compose(p3.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, "YXZ")), s3.set(sx, sy, sz)).clone(), dark = [0.11, 0.085, 0.06], pale = [0.2, 0.13, 0.09];
    {
      const a = shell.attributes.position;
      for (let i = 0; i < a.count; i++) if (a.getZ(i) > 0) a.setX(i, a.getX(i) * (1 - a.getZ(i) * 0.3));
    }
    put(shell, one(0, 0.024, 0, 0.045, 0.017, 0.034, 0.12, 0, 0), dark);
    const link = (ax2, ay, az2, bx, by, bz, r, col) => {
      const d = V(bx - ax2, by - ay, bz - az2), L = d.length();
      M.compose(p3.set((ax2 + bx) / 2, (ay + by) / 2, (az2 + bz) / 2), q.setFromUnitVectors(V(0, 1, 0), d.normalize()), s3.set(r, L, r));
      put(leg, M.clone(), col);
    };
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const z = -0.014 + i * 0.013, f = (i - 1.2) * 0.012;
        link(s * 0.036, 0.022, z, s * 0.066, 0.037, z + f, 1, dark);
        link(s * 0.066, 0.037, z + f, s * 0.088, 2e-3, z + f * 2.1, 0.8, pale);
      }
      link(s * 0.034, 0.02, -0.022, s * 0.055, 0.024, -0.045, 1.6, dark);
      put(shell, one(s * 0.046, 0.022, -0.058, 0.011, 9e-3, 0.02, 0, s * 0.5, 0), pale);
    }
    const g = new THREE3.BufferGeometry();
    g.setAttribute("position", new THREE3.Float32BufferAttribute(P3, 3));
    g.setAttribute("color", new THREE3.Float32BufferAttribute(C3, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    return g;
  }
  function limpetGeo() {
    const P3 = [], I = [], A = 11, R = 3;
    for (let j = 0; j <= R; j++) for (let i = 0; i < A; i++) {
      const t = j / R, a = i / A * 6.283, k = t * (1 + i % 2 * 0.09 * t);
      P3.push(Math.cos(a) * k * 0.5 + (1 - t) * 0.07, (1 - t * t * 0.9 - t * 0.1) * 0.44, Math.sin(a) * k * 0.43);
    }
    for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) {
      const a = j * A + i, b = j * A + (i + 1) % A;
      I.push(a, b, a + A, b, b + A, a + A);
    }
    const g = new THREE3.BufferGeometry();
    g.setAttribute("position", new THREE3.Float32BufferAttribute(P3, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    return g;
  }
  void ready;
  return api;
}

// js/world/secrets-dock.js
import * as THREE4 from "three";
var X = -6;
var Z0 = 31;
var MOTHS = 13;
var NIGHTLY = [0, 120, 120, 120, 120, 120];
var C = (v, a, b) => v < a ? a : v > b ? b : v;
function create3(h) {
  const { ctx, S, P } = h, V = (x, y, z) => new THREE4.Vector3(x, y, z);
  let U2 = null, men = [], spots = [], rest = 0, held = 0, eyeG = null, lidA = null, lidB = null, iris = null, mothM = null, tarpM = null, TU = null, chains = [], lastPlank = -1, scared = 0, gustWas = 0, snapTick = 0, dipV = 0, near = false, tick = 0, slack = [];
  const nine = V(-5.8, DECK, 32.72), lamp = V(-7.45, 4.99, 47.8), hold = { pos: V(0, 0, 0), look: V(0, 0, 0) }, M = new THREE4.Matrix4(), q = new THREE4.Quaternion(), e = new THREE4.Euler(), a3 = V(), s3 = V();
  const onDock = (m = 0) => Math.abs(P.x - X) < 2.45 + m && P.z > Z0 - 0.3 - m && P.z < (api.broken ? 40.2 : 49.1) + m && P.y > DECK - 0.5 && P.y < DECK + 1;
  const api = {
    dark: 0,
    hands: false,
    up: 0,
    grabs: 0,
    eye: -1,
    broken: false,
    dip: 0,
    maxDip: 0,
    moths: MOTHS,
    mothMax: MOTHS,
    snaps: 0,
    creaks: 0,
    get men() {
      return men;
    },
    get spots() {
      return spots;
    },
    onDock,
    async init() {
      ctx.sys.places?.anchor?.("plank9", nine);
      h.add({ id: "dock.plank9", pos: nine, radius: 1.7, label: "Lie flat and look through the gap", hold: 1.4, when: () => onDock() && api.eye < 0 && !P.carry && !h.climbing && !ctx.camHold && !api.hands, use: look });
      const r = ctx.sys.places?.parts;
      if (r?.dockLamp?.at) lamp.copy(r.dockLamp.at);
      if (!ctx.renderer) return;
      boards();
      moths();
      tarp();
      eye();
      const ph = ctx.sys.physics, iron = materials(ctx, "iron");
      const ring = (x, y, z) => V(x, y, z);
      if (ph?.rope) for (const o of [{ a: ring(-4.1, DECK + 0.3, 48), b: ring(-7.9, DECK + 0.3, 48), length: 4.35, segs: 10 }, { a: ring(-3.72, DECK - 0.2, 41.9), b: null, length: 1.5, segs: 6 }]) {
        const c = ph.rope({ ...o, area: 0.05, mass: 3, damp: 0.5, radius: 0.011 });
        const g = c.show?.(ctx.scene, "chain", iron);
        if (g) {
          g.geometry.setAttribute("color", new THREE4.BufferAttribute(new Float32Array(g.geometry.attributes.position.count * 3).fill(0.22), 3));
          g.name = "dock chain";
        }
        chains.push(c);
      }
    },
    reset() {
      const n = h.night;
      api.dark = 0;
      api.up = 0;
      api.hands = false;
      api.grabs = 0;
      held = rest = 0;
      scared = 0;
      api.moths = MOTHS;
      if (api.eye >= 0) end();
      drop();
      const b = n === 3;
      if (b !== api.broken) {
        api.broken = b;
        ctx.sys.places?.parts?.dockSolids?.(!b);
      }
      const pl = ctx.sys.places;
      pl?.show?.("dock.far", !b);
      pl?.show?.("dock.broken", b);
      pl?.show?.("dock.drift", b);
      if (pl?.parts?.dockLamp) {
        pl.parts.dockLamp.off = b;
      }
      for (const c of chains) if (c.mesh) c.mesh.visible = !b;
      if (b) {
        const o = pl?.object?.("rowboat");
        void o;
      }
    },
    fixed(dt) {
      tick++;
      near = h.dist(X, 40) < 26;
      const live = S.mode === "night" && h.on;
      if (tick % 6 === 0) {
        const k = Math.max(h.beam(X, 1.9, 34, 3), h.beam(X, 1.9, 39.5, 3), h.beam(X, 1.9, 45, 3));
        api.lit = k;
        if (k > 0.05) {
          api.dark = 0;
          if (api.hands) {
            api.hands = false;
            h.snd("splash_small", X, 0.2, P.z, { gain: 0.6 });
            h.bus.emit("dock:hands", { on: false });
          }
        } else if (live) api.dark += dt * 6;
      }
      const annie = h.night === 1 && S.clock.h > 3.7 && S.clock.h < 4.8;
      if (live && !api.hands && !annie && rest <= 0 && api.dark >= NIGHTLY[h.night] && onDock(9)) rise();
      if (rest > 0) rest -= dt;
      if (api.hands && annie) {
        api.hands = false;
      }
      api.up += ((api.hands ? 1 : 0) - api.up) * Math.min(1, dt * (api.hands ? 0.55 : 3));
      if (api.up < 0.02 && !api.hands && men.length) drop();
      if (api.hands && api.up > 0.6 && onDock() && P.caught <= 0 && !P.frozen) {
        let on2 = false;
        for (const s of spots) if (Math.hypot(P.x - s.x, P.z - s.z) < 0.62) on2 = true;
        held = on2 ? held + dt : Math.max(0, held - dt);
        if (held > 0.7) {
          held = -5;
          api.grabs++;
          h.note("something has hold of your boot");
          h.snd("sting_grab", P.x, P.y, P.z, { gain: 0.7 });
          ctx.sys.player?.shake?.(0.5);
          ctx.sys.player?.damage?.(8, "hands");
          ctx.sys.player?.freeze?.(true, { look: true });
          ctx.after(1.1, () => {
            if (!h.climbing && api.eye < 0) ctx.sys.player?.freeze?.(false);
          });
          h.bus.emit("dock:grab", {});
        }
      }
      const on = onDock();
      const plank = on ? Math.floor((P.z - Z0) / 0.195) : -1;
      if (plank !== lastPlank) {
        if (plank >= 0 && P.moving) {
          dipV += 0.16 * (P.carry ? 1.6 : 1);
          if (ctx.rng() < 0.16 + (plank % 7 === 3 ? 0.5 : 0)) {
            api.creaks++;
            h.snd(plank % 2 ? "creak" : "boat_creak", P.x, DECK, P.z, { gain: 0.16 + ctx.rng() * 0.16, rate: 1.1 + ctx.rng() * 0.5 });
          }
          for (const c of chains) if (Math.abs(c.a.z - P.z) < 3) c.knock?.(0, 2.2, 0.6);
        }
        lastPlank = plank;
      }
      const to = on ? 9e-3 * (P.carry ? 1.5 : 1) : 0;
      dipV += ((to - api.dip) * 190 - dipV * 15) * dt;
      api.dip += dipV * dt;
      api.maxDip = Math.max(api.maxDip, api.dip);
      if (!on) api.maxDip = api.maxDip;
      const busy = (ctx.sys.enemies?.rush || 0) > 0 || api.hands || P.caught > 0 || S.stir > 82 || S.weather.wind > 15 || S.weather.rain > 0.5 || api.broken;
      if (busy) {
        scared = 14 + 8 * ctx.rng();
        api.moths = 0;
      } else if (scared > 0) scared -= dt;
      else if (api.moths < MOTHS && tick % 50 === 0) api.moths++;
      const g = S.weather.wind * (1 + S.weather.gust);
      if (g > 5 && g > gustWas + 0.9 && tick > snapTick && h.dist(-1.9, 29.6) < 30) {
        api.snaps++;
        snapTick = tick + 45 + (ctx.rng() * 120 | 0);
        h.snd("sheet", -1.9, 2.8, 29.6, { gain: C(g / 26, 0.1, 0.8), rate: 0.8 + ctx.rng() * 0.5 });
      }
      gustWas += (g - gustWas) * Math.min(1, dt * 0.8);
      if (api.eye >= 0) {
        api.eye += dt;
        if (api.eye > 6.4 || P.hp <= 0 || P.caught > 0) end();
      }
    },
    update(dt) {
      if (!U2) return;
      const t = ctx.time.now, c = ctx.camera.position, d = h.eyeDist(X, 40);
      U2.uStep.value.set(P.x, P.z, api.dip, onDock() ? 1 : 0);
      for (const k of chains) {
        if (k.mesh) k.mesh.visible = !api.broken && d < 30;
      }
      TU.uT.value = t;
      const w = S.weather;
      TU.uW.value.set(Math.sin(w.windDir), -Math.cos(w.windDir), C(w.wind * (1 + w.gust) / 22, 0.04, 1));
      tarpM.visible = d < 60;
      if (api.broken) {
        const o = ctx.sys.places?.object?.("dock.drift");
        if (o) {
          const y = ctx.sys.ocean?.height?.(-6.2, 44) ?? S.tide.level;
          o.position.y += (y - o.position.y) * Math.min(1, dt * 3);
          o.rotation.set(Math.sin(t * 0.7) * 0.03, 0.1 * Math.sin(t * 0.11), Math.sin(t * 0.9 + 1) * 0.035);
        }
      }
      mothM.visible = d < 48 && api.moths > 0;
      if (mothM.visible) {
        for (let i = 0; i < MOTHS; i++) {
          const m = slack[i], k = i < api.moths ? 1 : 0, r = m.r * (1 + 0.35 * Math.sin(t * m.w * 0.37 + m.p)), a = t * m.w + m.p, y = Math.sin(t * m.w * 1.63 + m.p * 2) * m.y;
          a3.set(lamp.x + Math.cos(a) * r, lamp.y - 0.05 + y, lamp.z + Math.sin(a) * r);
          q.setFromEuler(e.set(0.5 * Math.sin(t * 7 + i), -a + Math.PI / 2, 0.6 * Math.cos(t * 5 + i), "YXZ"));
          M.compose(a3, q, s3.set(0.2 + Math.abs(Math.sin(t * 52 + i * 2)) * 0.9, 1, 1).multiplyScalar(k * m.s));
          mothM.setMatrixAt(i, M);
        }
        mothM.instanceMatrix.needsUpdate = true;
      }
      for (let i = 0; i < men.length; i++) {
        const m = men[i], s = spots[i];
        if (!m?.root) continue;
        const k = api.up, y = -0.02 - (1 - k) * 0.75 + 0.05 * Math.sin(t * 0.8 + i * 2);
        m.root.position.set(s.x + 0.03 * Math.sin(t * 0.6 + i), y, s.z);
      }
      if (api.eye >= 0 && eyeG) {
        const u = api.eye, seen = api.first, op = !seen ? 0 : C((u - 1.7) * 1.8, 0, 1) * C((5.3 - u) * 3.5, 0, 1) * (u > 3.5 && u < 3.72 ? 0.05 : 1);
        eyeG.visible = seen && u > 1.2 && u < 5.8;
        lidA.rotation.x = -0.15 - op * 0.62;
        lidB.rotation.x = 0.15 + op * 0.5;
        iris.rotation.set(0.05 * Math.sin(u * 2) * (u > 2.6 ? 0.3 : 1), u < 2.5 ? 0.35 : 0.35 * Math.exp(-(u - 2.5) * 9), 0);
      }
      void c;
    }
  };
  function look() {
    api.first = !h.f.eye;
    api.eye = 0;
    ctx.sys.player?.freeze?.(true, { look: false });
    hold.pos.set(nine.x, DECK + 0.15, nine.z - 0.035);
    hold.look.set(nine.x, DECK - 0.5, nine.z + 0.012);
    ctx.camHold = hold;
    h.snd("creak", nine.x, DECK, nine.z, { gain: 0.4 });
    h.snd("slosh", nine.x, 0.3, nine.z, { gain: 0.5 });
    if (api.first) {
      h.f.eye = true;
      ctx.after(1.7, () => {
        if (api.eye < 0) return;
        h.snd("breath_in", nine.x, DECK - 0.2, nine.z, { gain: 0.5 });
        ctx.sys.player?.scare?.(30);
        h.bus.emit("dock:eye", {});
      });
      ctx.after(5.6, () => h.snd("splash_small", nine.x, 0, nine.z, { gain: 0.6 }));
      h.log("Looked under the dock through the gap in plank nine. Something looked back.");
    } else ctx.after(2.5, () => {
      if (api.eye >= 0) h.note("only the water");
    });
  }
  function end() {
    api.eye = -1;
    if (ctx.camHold === hold) ctx.camHold = null;
    if (eyeG) eyeG.visible = false;
    if (!h.climbing) ctx.sys.player?.freeze?.(false);
  }
  function rise() {
    api.hands = true;
    spots = [];
    const zs = C(P.z, 33.4, api.broken ? 38 : 46.4);
    for (const [dx, dz] of [[-0.9, 1.9], [1.1, 0.4], [0.3, 3.1], [-1.3, -1.7]]) {
      const z = zs + dz;
      if (z < 32.4 || z > (api.broken ? 39.4 : 48)) continue;
      spots.push({ x: X + dx, z });
    }
    h.snd("wood_knock", X, 0.8, zs + 1.9, { gain: 0.6, rate: 0.7 });
    h.snd("drip", X, 1.6, zs, { gain: 0.6 });
    h.bus.emit("dock:hands", { on: true });
    ctx.sys.player?.scare?.(14);
    if (ctx.renderer) spots.forEach((s, i) => {
      const m = ctx.sys.humans?.spawn?.(["sailor2", "sailor4", "climber", "sailor5"][i], { pos: a3.set(s.x, -0.8, s.z), yaw: i * 1.9, lod: i ? 1 : 0, breath: 0 });
      if (m) {
        m.pose?.("hang");
        m.A?.hand?.("L", "claw", 1);
        m.A?.hand?.("R", i % 2 ? "press" : "claw", 1);
        m.dirty = true;
      }
      men.push(m);
    });
  }
  function drop() {
    for (const m of men) m?.dispose?.();
    men = [];
    spots = [];
    if (!api.hands) rest = Math.max(rest, 4);
  }
  function boards() {
    const m = materials(ctx, "wood:dock");
    U2 = { uStep: { value: new THREE4.Vector4() } };
    m.onBeforeCompile = (s) => {
      s.uniforms.uStep = U2.uStep;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform vec4 uStep;").replace("#include <begin_vertex>", "vec3 transformed=position; { float pz=floor((position.z-31.)/.195), sz=floor((uStep.y-31.)/.195), k=1.-min(1.,abs(pz-sz)*.45); transformed.y-=uStep.w*uStep.z*max(k,0.)*(1.-smoothstep(.3,2.3,abs(position.x-uStep.x))*.75); }");
    };
    m.customProgramCacheKey = () => "dock boards";
    m.needsUpdate = true;
  }
  function moths() {
    const g = new THREE4.BufferGeometry(), p = [], n = [];
    for (const s of [-1, 1]) {
      p.push(0, 0, -0.5, s * 0.9, 0.25, -0.35, s * 0.55, 0.2, 0.5, 0, 0, -0.5, s * 0.55, 0.2, 0.5, 0, 0, 0.35);
      for (let i = 0; i < 6; i++) n.push(0, 1, 0);
    }
    g.setAttribute("position", new THREE4.Float32BufferAttribute(p, 3));
    g.setAttribute("normal", new THREE4.Float32BufferAttribute(n, 3));
    mothM = new THREE4.InstancedMesh(g, new THREE4.MeshBasicMaterial({ name: "moth", color: 9272156, side: THREE4.DoubleSide }), MOTHS);
    mothM.frustumCulled = false;
    mothM.name = "moths";
    ctx.scene.add(mothM);
    const r = makeRng(77);
    for (let i = 0; i < MOTHS; i++) slack.push({ r: r.range(0.14, 0.62), w: r.range(2.2, 5.2) * (i % 2 ? 1 : -1), p: r() * 6.28, y: r.range(0.08, 0.34), s: r.range(0.014, 0.026) });
  }
  function tarp() {
    const x = -1.9, z = 29.6, y = groundHeight(x, z) - 0.03, g = new THREE4.Group();
    g.name = "dock stores";
    ctx.scene.add(g);
    const k = new Kit(ctx, g);
    k.frame(0, 0, 0);
    crate(k, x - 0.3, y, z, [0.8, 0.62, 0.7], 0.12);
    crate(k, x + 0.52, y, z + 0.06, [0.66, 0.5, 0.62], -0.2, 7827548);
    crate(k, x - 0.22, y + 0.64, z - 0.02, [0.62, 0.42, 0.56], 0.3, 6117964);
    k.build("dock stores");
    ctx.sys.physics?.addStaticBox?.(x, y + 0.5, z, 0.85, 0.55, 0.42, 0, { surface: "wood" });
    const W = 2.15, D = 1.75, nx = 26, nz = 20, pg = new THREE4.PlaneGeometry(W, D, nx, nz);
    pg.rotateX(-Math.PI / 2);
    const a = pg.attributes.position, free = new Float32Array(a.count);
    const top = (u, v) => {
      const hi = Math.min(1, Math.max(0, 1 - Math.max(Math.abs(u + 0.22) - 0.33, 0) * 3)) * Math.min(1, Math.max(0, 1 - Math.max(Math.abs(v) - 0.3, 0) * 4));
      return 0.58 + 0.5 * hi;
    };
    for (let i = 0; i < a.count; i++) {
      let u = a.getX(i), v = a.getZ(i);
      const ou = Math.max(0, Math.abs(u) - 0.78), ov = Math.max(0, Math.abs(v) - 0.42), o = Math.hypot(ou, ov), t = top(C(u, -0.78, 0.78), C(v, -0.42, 0.42)), fold = Math.sin(u * 9 + v * 4) * 0.025 * (o > 0 ? 1.6 : 0.5);
      a.setXYZ(i, C(u, -0.8, 0.8) + Math.sign(u) * ou * 0.25 + (o > 0 ? Math.sign(u) * fold * (ou > 0 ? 1 : 0) : 0), Math.max(0.03, t - o * 0.97) + 0.03 + fold * 0.4, C(v, -0.44, 0.44) + Math.sign(v) * ov * 0.25 + (ov > 0 ? Math.sign(v) * fold : 0));
      free[i] = C(o * 2.2, 0, 1) * (u > 0.5 && v > 0.2 ? 1.7 : 0.55);
    }
    pg.setAttribute("free", new THREE4.BufferAttribute(free, 1));
    pg.computeVertexNormals();
    const m = ctx.assets.material("fabric", { side: THREE4.DoubleSide, tile: 2 });
    m.name = "tarpaulin";
    m.color.set(4937036);
    m.metalness = 0;
    TU = { uT: { value: 0 }, uW: { value: V(0, 0, 0.1) } };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, TU);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float free; uniform float uT; uniform vec3 uW;").replace("#include <begin_vertex>", "vec3 transformed=position; { float f=free*uW.z, p=uT*(9.+uW.z*9.)+position.x*7.+position.z*5.; transformed.y+=f*(.10+.13*sin(p)); transformed.xz+=uW.xy*f*(.16+.12*sin(p*1.31+1.)); }");
    };
    tarpM = new THREE4.Mesh(pg, m);
    tarpM.castShadow = tarpM.receiveShadow = true;
    tarpM.position.set(x, y, z);
    tarpM.name = "tarpaulin";
    ctx.scene.add(tarpM);
  }
  function eye() {
    eyeG = new THREE4.Group();
    eyeG.name = "eye at plank nine";
    eyeG.position.set(nine.x, DECK - 0.085, nine.z + 4e-3);
    eyeG.rotation.set(-Math.PI / 2, 0, 0);
    eyeG.visible = false;
    ctx.scene.add(eyeG);
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#b9b7ab";
    g.fillRect(0, 0, 512, 256);
    const r = makeRng(9);
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = `rgba(110,64,58,${0.08 + r() * 0.14})`;
      g.lineWidth = 0.6 + r();
      g.beginPath();
      let x = r() * 512, y = r() * 256;
      g.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += (128 - x) * 0.12 + (r() - 0.5) * 14;
        y += (128 - y) * 0.12 + (r() - 0.5) * 12;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    const cx = 128, cy = 128, R = 41;
    const gr = g.createRadialGradient(cx, cy, 8, cx, cy, R);
    gr.addColorStop(0, "#4b5a58");
    gr.addColorStop(0.55, "#7f918b");
    gr.addColorStop(0.9, "#3c4746");
    gr.addColorStop(1, "rgba(70,76,72,0)");
    g.fillStyle = gr;
    g.beginPath();
    g.arc(cx, cy, R, 0, 7);
    g.fill();
    for (let i = 0; i < 120; i++) {
      const a2 = r() * 6.28;
      g.strokeStyle = `rgba(${r() > 0.5 ? "190,205,196" : "30,38,38"},.22)`;
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(cx + Math.cos(a2) * 14, cy + Math.sin(a2) * 14);
      g.lineTo(cx + Math.cos(a2) * 36, cy + Math.sin(a2) * 36);
      g.stroke();
    }
    g.fillStyle = "#050606";
    g.beginPath();
    g.arc(cx, cy, 15, 0, 7);
    g.fill();
    const t = new THREE4.CanvasTexture(c);
    t.colorSpace = THREE4.SRGBColorSpace;
    const em = new THREE4.MeshStandardMaterial({ name: "plank eye", map: t, roughness: 0.08, emissive: 16777215, emissiveMap: t, emissiveIntensity: 0.05 });
    iris = new THREE4.Group();
    const b = new THREE4.Mesh(new THREE4.SphereGeometry(0.0165, 36, 24), em);
    b.rotation.y = 0;
    iris.add(b);
    eyeG.add(iris);
    const skin = ctx.assets.material("skin_dead", { roughnessMap: null, metalnessMap: null, aoMap: null });
    skin.name = "plank eye skin";
    skin.metalness = 0;
    skin.roughness = 0.32;
    skin.color.set(9411220);
    skin.side = THREE4.DoubleSide;
    const lid = (up) => {
      const m = new THREE4.Mesh(new THREE4.SphereGeometry(0.0182, 30, 12, 0, Math.PI * 2, 0, Math.PI / 2), skin);
      if (!up) m.scale.y = -1;
      const gk = new THREE4.Group();
      gk.add(m);
      eyeG.add(gk);
      return gk;
    };
    lidA = lid(true);
    lidB = lid(false);
    const f = new THREE4.PlaneGeometry(0.3, 0.2, 46, 32), a = f.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), y = a.getY(i), d = Math.hypot(x / 0.0225, y / 0.0165), hole = Math.exp(-Math.pow(Math.max(0, d - 0.9), 2) * 1.1);
      a.setZ(i, -0.012 + 0.016 * hole * (d > 0.9 ? 1 : 0) - (d <= 0.9 ? 0.02 : 0) + 0.014 * Math.exp(-Math.pow((y - 0.038 + x * x * 2) / 0.014, 2)) - 0.01 * Math.abs(x / 0.15) + 2e-3 * Math.sin(x * 260 + y * 190));
    }
    f.computeVertexNormals();
    eyeG.add(new THREE4.Mesh(f, skin));
  }
  return api;
}

// js/world/secrets-rock.js
import * as THREE5 from "three";
var DEPTH = [0, 0.13, 0.45, 0.9, 1.4, 1.85];
var RIDE = 5;
var MONTH = "NOVEMBER 2022";
var LOOK = ["", "a shallow dent, about as long as a man", "somebody has started to dig", "knee deep. The edges are very straight", "waist deep. Nobody is here", "it is finished. Someone has left a ladder in it, for coming up"];
var HANG = [LINE.tip[1] - LINE.from[1] - 1.54, 0];
var S1 = (LINE.to[0] - LINE.tip[0]) / (LINE.post[0] - LINE.tip[0]);
var wireY = (s) => LINE.tip[1] + (LINE.post[1] - LINE.tip[1]) * s - 0.25 * 4 * s * (1 - s) * 0.5;
HANG[1] = wireY(S1) - LINE.to[1] - 1.54;
function create4(h) {
  const { ctx, S, P } = h, V = (x, y, z) => new THREE5.Vector3(x, y, z), L = S.lamp, axis = V(0, 0, 1), q = new THREE5.Quaternion(), tmp = V(), stand = V(-13, 13.7, 15.8), foot = V(-13, 7.85, 16);
  let top = null, lean = 0, dir = 0, hz = null, block = null, carO = null, rope = null, canO = null, wetO = null, bodyIn = null, canL = 0, pit = null, heap = null, ladderO = null, nameM = null, nameC = null, tick = 0, ghost = false, gifts = null, giftN = 0, beat = 0;
  const B = { t: 0, moving: 0, load: null, wet: false, x: LINE.from[0], y: LINE.from[1], z: LINE.from[2], last: 0, trips: 0 };
  const api = {
    wireOut: false,
    up: false,
    snapped: false,
    lean: 0,
    basket: B,
    depth: 0,
    stone: "",
    send,
    async init() {
      const pl = ctx.sys.places;
      pl?.anchor?.("mast.stand", stand);
      pl?.anchor?.("mast.foot", foot);
      mast();
      derrick();
      graves();
      if (ctx.renderer) build();
    },
    reset() {
      const n = h.night, pl = ctx.sys.places;
      api.up = false;
      ghost = false;
      api.snapped = n === 4;
      api.wireOut = n === 4;
      dir = n === 4 || n === 5 ? 0.36 : 0;
      lean = api.lean = dir;
      const bl = pl?.parts?.blink;
      if (bl) bl.own = n >= 3;
      pl?.show?.("mast.guys", n < 4);
      pose();
      B.t = 0;
      B.moving = 0;
      B.load = null;
      B.wet = false;
      bodyIn = null;
      place(true);
      api.depth = DEPTH[n] || 0;
      const d = S.run.deaths || S.perm.deaths;
      api.stone = d ? `KEEPER ${5 + n} ${MONTH}` : "";
      blocker();
      if (pit) {
        pit.scale.y = api.depth;
        pit.position.y = pit.userData.y - api.depth / 2;
        heap.scale.set(0.55 + n * 0.13, 0.25 + n * 0.17, 0.6 + n * 0.15);
        ladderO.visible = n === 5;
        carve();
      }
      giftN = S.perm.gifts || 0;
      if (gifts) gifts.count = Math.min(8, giftN);
    },
    fixed(dt) {
      tick++;
      const c = S.clock.h, n = h.night;
      if (n === 3 && S.mode === "night") {
        if (!api.wireOut && !h.f.wireMended && c > 2.2) {
          api.wireOut = true;
          h.snd("static", -13, 14, 15, { gain: 0.3 });
        }
        if (!api.snapped && c > 4.6) {
          api.snapped = true;
          dir = 2.18;
          if (c < 4.75) {
            h.snd("tower_groan", -13, 15, 15, { gain: 1, rate: 1.5, ref: 14 });
            ctx.after(1.1, () => {
              h.snd("door_iron", -18, 9, 15, { gain: 1, rate: 0.6, ref: 14 });
              h.snd("chain", -18, 9, 15, { gain: 0.9, rate: 0.7, ref: 12 });
            });
            h.note("something tall comes down in the dark");
            if (api.up) ctx.sys.player?.shake?.(1);
          } else lean = dir;
          ctx.sys.places?.show?.("mast.guys", false);
          h.bus.emit("mast:snap", {});
        }
      }
      if (Math.abs(lean - dir) > 1e-3) {
        lean += (dir - lean) * Math.min(1, dt * (0.4 + Math.abs(lean) * 2.2));
        api.lean = lean;
      }
      if (api.up) {
        ctx.sys.player?.teleport?.(stand.x, stand.y, stand.z);
        if (tick % 45 === 0) {
          ctx.sys.enemies?.distract?.(-13, 16.5, 2);
          if (!ghost) {
            ghost = true;
            h.note("anything that looks up can see you");
          }
        }
        if (P.hp <= 0 || P.caught > 0) {
          api.up = false;
          ctx.sys.player?.freeze?.(false);
        } else if (tick % 400 === 7) h.snd("creak", -13, 13, 15, { gain: 0.3, rate: 0.7 });
      }
      if (B.moving) {
        B.t += B.moving * dt / RIDE;
        B.last += dt;
        if ((beat -= dt) < 0) {
          beat = 1.1;
          h.snd("winch", 7, 7.6, 22, { gain: 0.55, ref: 6 });
          if (B.load === "keeper" || h.dist(B.x, B.z) < 12) h.snd("rope", B.x, B.y + 1.5, B.z, { gain: 0.35 });
        }
        if (B.moving > 0 ? B.t >= 1 : B.t <= 0) arrive();
      }
      place(false);
      if (B.load === "keeper") ctx.sys.player?.teleport?.(B.x, B.y + 0.05, B.z);
      if (bodyIn) {
        if (bodyIn.phase !== "open") {
          bodyIn = null;
          if (B.load === "body") B.load = null;
        } else {
          bodyIn.x = B.x;
          bodyIn.y = B.y + 0.1;
          bodyIn.z = B.z;
        }
      }
    },
    update() {
      const bl = ctx.sys.places?.parts?.blink;
      if (bl?.own) {
        const n = h.night, k = n === 5 ? 0.03 + (ctx.sys.north?.flash01 || 0) : api.snapped && n === 3 ? 0 : ctx.time.now % 2.4 < 1.1 ? 1 : 0.03;
        bl.mat.emissiveIntensity = k * 3;
        if (bl.light) bl.light.intensity = k * bl.base;
      }
      if (top && Math.abs(top.userData.lean - lean) > 1e-4) pose();
      if (carO) {
        const d = h.eyeDist(B.x, B.z), on = d < 70 && ctx.sys.places?.object?.("derrick")?.visible !== false;
        carO.visible = rope.visible = on;
        canO.visible = B.load === "can";
        wetO.visible = B.wet;
      }
      if (pit) {
        const on = h.eyeDist(pit.position.x, pit.position.z) < 40 && ctx.camera.position.y > 5;
        pit.visible = heap.visible = nameM.visible = on;
        if (gifts) gifts.visible = on;
      }
    },
    snapshot: () => ({ t: B.moving ? B.moving > 0 ? 1 : 0 : B.t, load: B.load === "can" ? "can" : null, canL, wireOut: api.wireOut }),
    restore(o) {
      B.t = o.t || 0;
      B.load = o.load || null;
      canL = o.canL || 0;
      api.wireOut = !!o.wireOut;
      place(true);
    }
  };
  function mast() {
    const path = () => [[foot.x, foot.y, foot.z], [foot.x + (stand.x - foot.x) * 0.3, foot.y + 0.4, foot.z + (stand.z - foot.z) * 0.3], [stand.x, stand.y, stand.z]], face = Math.atan2(-13 - stand.x, -(15 - stand.z));
    h.add({ id: "mast.climb", pos: h.at("mast.wire", -13, 9.2, 15.6), radius: 2, label: "Climb the mast", hold: 0.5, when: () => !api.up && !P.carry && !h.climbing && P.y < 10, use() {
      h.climb({ pts: path(), s: 6.5, sound: "climb", every: 0.5, yaw: face, hold: true, done() {
        api.up = true;
      } });
    } });
    h.add({ id: "mast.reset", pos: h.at("mast.top", -13, 14.2, 15.5), radius: 2.2, label: "Set the wire back", hold: 8, when: () => api.up && api.wireOut, use() {
      api.wireOut = false;
      h.f.wireMended = true;
      h.snd("click", -13, 14.2, 15.5, { gain: 0.7 });
      h.note("the wire is back. Far below, June says your name");
      h.log("Climbed the mast and set the wire back.");
      h.bus.emit("mast:wire", {});
    } });
    h.add({ id: "mast.drawing", pos: h.at("mast.drawing", -13, 15.4, 15.4), radius: 1.9, label: "Look at the drawing", hold: 0.5, when: () => api.up, use() {
      h.note("a ship, a tower, and a big smile under both");
      if (!h.f.drawing) {
        h.f.drawing = true;
        h.log("A child’s drawing is tied on at the top of the mast. A ship, a tower, and a big smile under both.");
      }
      h.bus.emit("mast:drawing", {});
    } });
    h.add({ id: "mast.down", pos: (o) => o.set(stand.x, stand.y + 0.3, stand.z).addScaledVector(tmp.set(-13 - stand.x, 0, 15 - stand.z), 0.7), radius: 2.4, label: "Climb down", hold: 0.2, when: () => api.up, use() {
      api.up = false;
      h.climb({ pts: path().reverse(), s: 5, sound: "climb", every: 0.5, yaw: face });
    } });
  }
  function pose() {
    top = ctx.sys.places?.object?.("mast.top");
    const bl = ctx.sys.places?.parts?.blink;
    if (!top) return;
    top.userData.lean = lean;
    top.quaternion.copy(q.setFromAxisAngle(axis, lean));
    const at = ctx.sys.places.parts.mastTop;
    if (bl?.light?.pos) bl.light.pos.set(...bl.at).applyQuaternion(q).add(tmp.set(...at));
  }
  function derrick() {
    const winch = h.at("derrick.winch", 7.5, 7.7, 22), post = h.at("derrick.rope", -7.95, 3, 38.5), near = () => h.dist(-8, 38.5) < 3.5, can62 = () => !P.carry && !L.derrick && h.night !== 4 && S.clock.h >= 7 && S.clock.h < 7.6, idle = () => !B.moving && B.load !== "keeper" && !h.climbing;
    for (const [id, pos] of [["derrick.send", winch], ["derrick.call", post]]) h.add({ id, pos, radius: 2, label: () => B.t < 0.5 ? "Lower the basket" : "Haul the basket up", hold: 0.6, when: () => idle() && !(id === "derrick.send" && can62()) && (id === "derrick.send" || near()), use: () => send(B.t < 0.5 ? 1 : 0) });
    const in_ = (o) => o.set(B.x, B.y + 0.45, B.z), beside = () => idle() && Math.abs(P.y - B.y) < 2;
    h.add({ id: "derrick.load", pos: in_, radius: 2.1, needLook: false, label: "Put the can in the basket", hold: 0.5, when: () => beside() && P.carry === "can" && !B.load, use() {
      B.load = "can";
      canL = L.canL;
      L.canL = 0;
      setCarry(ctx, null);
      B.wet = false;
      h.snd("can", B.x, B.y, B.z);
    } });
    h.add({ id: "derrick.unload", pos: in_, radius: 2, label: "Take the can out", hold: 0.4, when: () => beside() && B.load === "can" && !P.carry, use() {
      B.load = null;
      L.canL = canL;
      setCarry(ctx, "can");
      h.snd("can", B.x, B.y, B.z);
    } });
    h.add({ id: "derrick.body", pos: in_, radius: 2.8, needLook: false, label: "Lay him in the basket", hold: 1, when: () => beside() && !!ctx.sys.bodies?.dragged && !B.load, use() {
      const b = ctx.sys.bodies.dragged;
      ctx.sys.bodies.letGo();
      bodyIn = b;
      B.load = "body";
      h.snd("body_drop", B.x, B.y, B.z);
    } });
    h.add({ id: "derrick.ride", pos: in_, radius: 1.9, label: "Climb into the basket", hold: 0.6, when: () => beside() && !B.load && !P.carry, use() {
      B.load = "keeper";
      B.wet = false;
      ctx.sys.player?.freeze?.(true, { look: true });
      h.snd("creak", B.x, B.y, B.z);
      ctx.after(0.5, () => {
        if (B.load === "keeper") send(B.t < 0.5 ? 1 : 0);
      });
    } });
    h.bus.on("interact:start", (m) => {
      if (m.id === "derrick.can" && !B.load) {
        B.t = 1;
        B.moving = -1;
        B.last = 0;
        beat = 0;
        B.free = true;
      }
    });
    h.bus.on("interact:stop", (m) => {
      if (m.id === "derrick.can") {
        B.free = false;
        B.moving = 1;
      }
    });
    h.bus.on("interact:done", (m) => {
      if (m.id === "derrick.can") {
        B.free = false;
        B.t = 0;
        B.moving = 0;
        h.log("Wound the basket up empty at five and there was a can in it. The label said 1962.");
      }
    });
  }
  function send(to) {
    if (B.moving || to === 1 === B.t > 0.5) return false;
    B.moving = to ? 1 : -1;
    B.last = 0;
    beat = 0;
    blocker();
    return true;
  }
  function arrive() {
    const down = B.moving > 0;
    B.t = down ? 1 : 0;
    B.moving = 0;
    B.trips++;
    place(true);
    h.snd("wood_knock", B.x, B.y, B.z, { gain: 0.8 });
    h.bus.emit("derrick:arrive", { at: down ? "dock" : "yard", s: B.last, load: B.load });
    if (B.load === "keeper") {
      B.load = null;
      const o = down ? [-5.4, 1.8, 34.2] : [4.6, 6.7, 24.1];
      ctx.sys.player?.teleport?.(...o);
      ctx.sys.player?.freeze?.(false);
    }
    if (B.load === "body") {
      const b = bodyIn;
      bodyIn = null;
      B.load = null;
      if (b) {
        b.x = down ? -5.6 : 4.7;
        b.z = down ? 34.1 : 23.9;
        b.y = down ? 1.77 : 6.6;
      }
    } else if (!down && !B.load && !B.free && h.night >= 2 && !h.f.wetBasket) {
      h.f.wetBasket = true;
      B.wet = true;
      h.snd("mud_suck", B.x, B.y, B.z, { gain: 0.7, rate: 0.7 });
      ctx.after(0.9, () => h.snd("drip", B.x, B.y, B.z, { gain: 0.9 }));
      h.note("there is something wet in it");
      h.log("Hauled the basket up empty. Something wet had been sitting in it.");
      ctx.sys.player?.scare?.(12);
    }
    blocker();
  }
  function place(hard) {
    const u = Math.min(1, Math.max(0, B.t)), e = Math.min(1, Math.max(0, (u - 0.12) / 0.76)), s = S1 * e, lift = Math.min(1, u / 0.14, (1 - u) / 0.14), hang = HANG[0] + (HANG[1] - HANG[0]) * e - lift * 1.05;
    B.x = LINE.tip[0] + (LINE.post[0] - LINE.tip[0]) * s;
    B.z = LINE.tip[2] + (LINE.post[2] - LINE.tip[2]) * s;
    const w = e <= 0 ? LINE.tip[1] : wireY(s);
    B.y = w - hang - 1.54;
    if (!carO) return;
    const t = ctx.time.now, sw = B.moving ? 0.035 : 8e-3 * Math.min(3, S.weather.wind / 8);
    carO.position.set(B.x, B.y, B.z);
    carO.rotation.set(Math.sin(t * 1.7) * sw, B.moving ? Math.sin(t * 0.9) * 0.06 : 0, Math.cos(t * 1.9) * sw);
    rope.position.set(B.x, (w + B.y + 1.54) / 2, B.z);
    rope.scale.y = Math.max(0.01, w - B.y - 1.54);
    void hard;
  }
  function blocker() {
    const ph = ctx.sys.physics;
    if (block) {
      ph?.removeStatic?.(block);
      block = null;
    }
    if (!B.moving) block = ph?.addStaticBox?.(B.x, B.y + 0.24, B.z, 0.6, 0.25, 0.5, LINE.yaw, { surface: "wood", sight: false }) || null;
    if (hz) ph?.removeStatic?.(hz);
    hz = api.depth > 0.3 ? ph?.addStaticBox?.(CUT.grave.x, 7.9, CUT.grave.z, CUT.grave.hx - 0.05, 0.5, CUT.grave.hz - 0.05, 0, { surface: "grass", sight: false }) : null;
  }
  function graves() {
    h.add({ id: "grave.ned", pos: h.at("grave.ned", -20.45, 7.9, -25.9), radius: 1.9, label: "Dig where the earth is soft", hold: 4, when: () => !h.f.padKey && !P.carry, use() {
      h.f.padKey = true;
      h.snd("coin", -20.45, 7.8, -25.9, { gain: 0.5 });
      h.note("there is nobody in Ned Farrow’s grave. Only a key, in oilcloth");
      h.log("Ned Farrow’s grave is empty. There was a padlock key in it.");
      h.bus.emit("key:found", {});
    } });
    h.bus.on("interact:start", (m) => {
      if (m.id === "grave.ned") for (let i = 0; i < 4; i++) ctx.after(i * 0.95, () => {
        if (ctx.sys.interact?.holding) h.snd("drag_sand", -20.45, 7.8, -25.9, { gain: 0.6, rate: 1.1 });
      });
    });
    h.add({ id: "cellar.key", pos: h.at(["trapdoor"], -0.7, 7.3, -1.8, "tower"), radius: 1.9, label: "Undo the padlock", hold: 2, when: () => h.night === 4 && !!h.f.padKey && !h.f.cellarOpen && !P.carry, use() {
      h.f.cellarOpen = true;
      h.f.ownKey = true;
      ctx.sys.tower?.openDoor?.("trapdoor", 1);
      ctx.sys.tower?.chainLaid?.(true);
      h.snd("chain", -0.7, 7.3, -1.8, { gain: 0.8 });
      ctx.after(0.8, () => h.snd("door_iron", -0.7, 7.3, -1.8, { gain: 0.6, rate: 0.8 }));
      h.note("Ned’s key turns as if it was oiled this morning");
      h.log("Ned Farrow’s key opened the cellar.");
      h.bus.emit("cellar:key", {});
    } });
    h.add({ id: "grave.new", pos: h.at("grave.new", -19.75, 7.8, -22.85), radius: 2, label: "Look at the new one", hold: 0.3, use() {
      h.note(LOOK[h.night] || LOOK[5]);
      h.bus.emit("grave:look", { depth: api.depth });
    } });
    h.add({ id: "grave.stone", pos: h.at("grave.stone", -19.75, 8.25, -23.83), radius: 1.7, label: () => api.stone ? "Read the new stone" : "Read the blank stone", hold: 0.3, use() {
      if (!api.stone) return h.note("nothing is cut on it yet");
      h.note(`KEEPER. ${5 + h.night} November 2022. That is tomorrow`);
      if (!h.f.keeperStone) {
        h.f.keeperStone = true;
        h.log("There is a word on the new stone now. KEEPER, and tomorrow’s date.");
        h.snd("wind_low", -19.75, 8, -23.9, { gain: 0.4 });
        ctx.sys.player?.scare?.(16);
      }
      h.bus.emit("grave:keeper", {});
    } });
    h.add({ id: "grave.leave", pos: h.at("graves", -22.3, 8.4, -26.6), radius: 2, label: "Leave something on the stone", hold: 1, when: () => (S.run.items.keepsake || 0) > 0 && !h.f.gift, use() {
      S.run.items.keepsake--;
      h.f.gift = true;
      S.perm.gifts = Math.min(8, (S.perm.gifts || 0) + 1);
      giftN = S.perm.gifts;
      if (gifts) gifts.count = giftN;
      ctx.save?.savePerm?.();
      S.stir = Math.max(0, S.stir - 6);
      h.snd("tick", -22.3, 8.4, -26.6, { gain: 0.5 });
      h.note("you leave it there. For a while the wind drops");
      h.bus.emit("grave:gift", {});
    } });
  }
  function carve() {
    const g = nameC.getContext("2d"), W = 384, H = 384;
    g.clearRect(W * 2, H * 2, W, H);
    if (api.stone) {
      const [a, ...b] = api.stone.split(" ");
      cut(g, 2, 2, [[a, 60, 160], [b[0] + " " + b[1], 34, 236], [b[2], 40, 292]], 1);
    }
    nameM.material.map.needsUpdate = true;
  }
  function cut(g, cx, cy, rows, k) {
    const W = 384;
    g.save();
    g.beginPath();
    g.rect(cx * W, cy * W, W, W);
    g.clip();
    g.textAlign = "center";
    for (const [t, s, y] of rows) {
      g.font = `600 ${s}px Georgia, serif`;
      for (const [dx, dy, c] of [[1.6, 2, `rgba(176,186,182,${0.5 * k})`], [0, 0, `rgba(6,8,8,${0.92 * k})`]]) {
        g.fillStyle = c;
        g.fillText(t, cx * W + W / 2 + dx, cy * W + y + dy, W * 0.86);
      }
    }
    g.restore();
  }
  function build() {
    const root = new THREE5.Group();
    root.name = "rock secrets";
    ctx.scene.add(root);
    const r = makeRng(4141), iron = materials(ctx, "iron");
    {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 384;
      const g2 = c.getContext("2d");
      g2.fillStyle = "#cfc8b2";
      g2.fillRect(0, 0, 512, 384);
      for (let i = 0; i < 500; i++) {
        g2.fillStyle = `rgba(${r() > 0.5 ? "120,104,70" : "226,220,200"},${r() * 0.1})`;
        g2.beginPath();
        g2.arc(r() * 512, r() * 384, r() * 26, 0, 7);
        g2.fill();
      }
      const wax = (pts, col, w = 7) => {
        for (let k2 = 0; k2 < 3; k2++) {
          g2.strokeStyle = col;
          g2.globalAlpha = 0.5;
          g2.lineWidth = w * (0.5 + r() * 0.5);
          g2.lineCap = "round";
          g2.beginPath();
          pts.forEach(([x, y], i) => {
            const a2 = x + (r() - 0.5) * 5, b = y + (r() - 0.5) * 5;
            i ? g2.lineTo(a2, b) : g2.moveTo(a2, b);
          });
          g2.stroke();
        }
        g2.globalAlpha = 1;
      };
      wax([[60, 170], [240, 168], [212, 214], [92, 216], [60, 170]], "#3a2c28");
      wax([[112, 168], [112, 128], [188, 128], [188, 168]], "#3a2c28");
      wax([[138, 128], [138, 92], [160, 92], [160, 128]], "#8c3426");
      wax([[150, 84], [168, 66], [190, 62], [206, 48]], "#6b6a68", 5);
      wax([[344, 216], [358, 78], [404, 78], [418, 216]], "#3a2c28");
      wax([[350, 78], [350, 48], [412, 48], [412, 78], [350, 78]], "#3a2c28");
      wax([[358, 62], [404, 62]], "#c79a2c", 16);
      wax([[412, 60], [490, 34]], "#c79a2c", 5);
      wax([[412, 68], [494, 78]], "#c79a2c", 5);
      for (const y of [110, 146, 184]) wax([[354, y], [410, y]], "#8c3426", 6);
      wax([[20, 226], [90, 234], [170, 226], [250, 236], [330, 226], [420, 234], [494, 226]], "#31536b", 6);
      wax([[70, 262], [120, 310], [190, 338], [260, 346], [330, 338], [400, 306], [446, 256]], "#1f1d1f", 10);
      wax([[76, 264], [150, 288], [256, 300], [360, 286], [440, 260]], "#1f1d1f", 6);
      for (let i = 1; i < 9; i++) {
        const x = 76 + i * 41;
        wax([[x, 282 + Math.sin(i / 9 * 3.14) * 14], [x + 2, 302 + Math.sin(i / 9 * 3.14) * 34]], "#1f1d1f", 4);
      }
      const t = new THREE5.CanvasTexture(c);
      t.colorSpace = THREE5.SRGBColorSpace;
      t.anisotropy = 4;
      const pg = new THREE5.PlaneGeometry(0.3, 0.225, 8, 6), a = pg.attributes.position;
      for (let i = 0; i < a.count; i++) a.setZ(i, 0.012 * Math.sin(a.getX(i) * 14) + 0.02 * Math.max(0, -a.getY(i) - 0.06) * 4);
      pg.computeVertexNormals();
      const m = new THREE5.Mesh(pg, new THREE5.MeshStandardMaterial({ name: "drawing", map: t, roughness: 0.9, side: THREE5.DoubleSide }));
      ctx.sys.places.anchor("mast.drawing", m.position);
      m.rotation.y = Math.atan2(stand.x + 13, stand.z - 15);
      m.rotation.z = 0.05;
      m.name = "drawing";
      m.castShadow = true;
      root.add(m);
      const k = new Kit(ctx, root);
      k.frame(m.position.x, m.position.y, m.position.z, -m.rotation.y);
      for (const s of [-1, 1]) k.pipe("fabric", [[s * 0.13, 0.095, 4e-3], [s * 0.15, 0.14, -0.02], [s * 0.12, 0.18, -0.05], [s * 0.1, 0.12, -0.03]], 26e-4, { tint: 9405288, sides: 4 });
      k.build("string");
    }
    carO = ctx.sys.places?.object?.("derrick.car");
    rope = new THREE5.Mesh(new THREE5.CylinderGeometry(9e-3, 9e-3, 1, 5, 1), iron);
    {
      const c = new Float32Array(rope.geometry.attributes.position.count * 3).fill(0.35);
      rope.geometry.setAttribute("color", new THREE5.BufferAttribute(c, 3));
    }
    rope.castShadow = true;
    rope.name = "basket wire";
    root.add(rope);
    canO = new THREE5.Group();
    {
      const k = new Kit(ctx, canO);
      k.frame(0, 0, 0);
      k.box("metalpaint", [0.1, 0.25, 0], [0.17, 0.42, 0.33], { tint: 3819072, ch: 0.03, rot: [0, 0.5, 0] });
      k.pipe("iron", [[0.1, 0.46, -0.1], [0.1, 0.52, -0.07], [0.1, 0.52, 0.07], [0.1, 0.46, 0.1]], 0.01, { tint: 2238506, sides: 5 });
      k.build("basket can");
    }
    carO?.add(canO);
    wetO = new THREE5.Group();
    {
      const k = new Kit(ctx, wetO);
      k.frame(0, 0.05, 0);
      for (let i = 0; i < 46; i++) {
        const a = r() * 6.28, d = r() * 0.3, x = Math.cos(a) * d, z = Math.sin(a) * d, b = a + r.range(-1, 1), l = r.range(0.15, 0.4);
        k.pipe("fabric", [[x, 0.05 + (1 - d / 0.3) * 0.1 + r() * 0.03, z], [x + Math.cos(b) * l * 0.5, 0.05 + r() * 0.05, z + Math.sin(b) * l * 0.5], [x + Math.cos(b) * l, 0.012, z + Math.sin(b) * l * 0.9]], r.range(6e-3, 0.014), { tint: [1186323, 1712920, 856592][i % 3], sides: 4, seg: 5 });
      }
      k.build("basket weed");
      const p = new THREE5.Mesh(new THREE5.CircleGeometry(0.46, 22), new THREE5.MeshStandardMaterial({ name: "wet boards", color: 395528, roughness: 0.05, transparent: true, opacity: 0.6, depthWrite: false }));
      p.rotation.x = -Math.PI / 2;
      p.position.y = 0.045;
      wetO.add(p);
    }
    wetO.visible = false;
    carO?.add(wetO);
    const mud = ctx.assets.material("mud", { side: THREE5.BackSide });
    mud.name = "grave earth";
    mud.color.set(5984583);
    mud.metalness = 0;
    {
      const g2 = new THREE5.BoxGeometry(CUT.grave.hx * 2 + 0.02, 1, CUT.grave.hz * 2 + 0.02, 8, 9, 16), a = g2.attributes.position, ix2 = [], o = g2.index;
      for (let i = 0; i < a.count; i++) {
        const y = a.getY(i), k = y > 0.45 ? 0 : 1;
        a.setX(i, a.getX(i) + k * (r() - 0.5) * 0.035);
        a.setZ(i, a.getZ(i) + k * (r() - 0.5) * 0.035);
      }
      for (let i = 0; i < o.count; i += 3) {
        const u = [o.getX(i), o.getX(i + 1), o.getX(i + 2)];
        if (u.every((j) => a.getY(j) > 0.49)) continue;
        ix2.push(...u);
      }
      g2.setIndex(ix2);
      g2.computeVertexNormals();
      pit = new THREE5.Mesh(g2, mud);
      pit.receiveShadow = true;
      pit.name = "the new grave";
      pit.position.set(CUT.grave.x, 0, CUT.grave.z);
      pit.userData.y = 7.745;
      root.add(pit);
    }
    {
      const g2 = new THREE5.SphereGeometry(1, 30, 12, 0, 6.2832, 0, 1.5708), a = g2.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const k = 1 + 0.13 * Math.sin(a.getX(i) * 7 + a.getZ(i) * 5) + 0.09 * (r() - 0.5);
        a.setXYZ(i, a.getX(i) * k * 0.62, a.getY(i) * k * 0.62, a.getZ(i) * k);
      }
      g2.computeVertexNormals();
      const m = mud.clone();
      m.side = THREE5.FrontSide;
      m.color.set(6970960);
      heap = new THREE5.Mesh(g2, m);
      heap.castShadow = heap.receiveShadow = true;
      heap.name = "grave spoil";
      heap.position.set(CUT.grave.x + 1.05, 7.7, CUT.grave.z + 0.1);
      root.add(heap);
    }
    ladderO = new THREE5.Group();
    ladderO.name = "grave ladder";
    root.add(ladderO);
    {
      const k = new Kit(ctx, ladderO);
      k.frame(CUT.grave.x, 0, CUT.grave.z);
      const A = [5.92, -0.55], Bq = [8.95, 0.62];
      for (const s of [-0.19, 0.19]) k.pipe("wood", [[s, A[0], A[1]], [s, Bq[0], Bq[1]]], 0.026, { tint: 11049596, sides: 7, seg: 1 });
      for (let i = 1; i < 11; i++) {
        const t = i / 11;
        k.cyl("wood", [0, A[0] + (Bq[0] - A[0]) * t, A[1] + (Bq[1] - A[1]) * t], 0.017, 0.4, { tint: 11773318, rot: [0, 0, 1.57], seg: 7 });
      }
      k.build("grave ladder");
    }
    nameC = document.createElement("canvas");
    nameC.width = nameC.height = 1152;
    const g = nameC.getContext("2d"), rows = [[["SILAS WARD", 44, 150], ["1962", 50, 220]], [["R. DUNMORE", 44, 150], ["1971", 50, 220]], [["A. VOLL", 50, 150], ["1988", 50, 220]], [["NED FARROW", 44, 150], ["1959", 50, 220]], [["J. ··RR", 46, 150], ["18·7", 46, 220]], [["KEEP·· OF", 34, 140], ["THIS LI···", 34, 190]], [["·LEN M··", 44, 150], ["1903", 46, 220]], [["HIS WIFE", 32, 210]]];
    rows.forEach((q2, i) => cut(g, i % 3, Math.floor(i / 3), q2, [0.95, 0.9, 0.95, 0.85, 0.45, 0.4, 0.5, 0.3][i]));
    const tx = new THREE5.CanvasTexture(nameC);
    tx.colorSpace = THREE5.SRGBColorSpace;
    tx.anisotropy = 8;
    const pos = [], uv = [], ix = [], M = new THREE5.Matrix4(), v = V(), sl = ctx.sys.places?.parts?.slates || [];
    sl.forEach((s, i) => {
      M.compose(v.set(...s.at), q.setFromEuler(new THREE5.Euler(...s.rot)), V(1, 1, 1));
      const o = pos.length / 3, y0 = s.h * 0.74 - 0.43, c = i % 3 / 3, d = 1 - Math.floor(i / 3) / 3;
      for (const [x, y, a, b] of [[-0.235, 0, 0, 0], [0.235, 0, 1, 0], [0.235, 0.47, 1, 1], [-0.235, 0.47, 0, 1]]) {
        v.set(x, y0 + y, 0.0745).applyMatrix4(M);
        pos.push(v.x, v.y, v.z);
        uv.push(c + a / 3, d - (1 - b) / 3);
      }
      ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
    });
    const ng = new THREE5.BufferGeometry();
    ng.setAttribute("position", new THREE5.Float32BufferAttribute(pos, 3));
    ng.setAttribute("uv", new THREE5.Float32BufferAttribute(uv, 2));
    ng.setIndex(ix);
    ng.computeVertexNormals();
    nameM = new THREE5.Mesh(ng, new THREE5.MeshStandardMaterial({ name: "cut letters", map: tx, transparent: true, depthWrite: false, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }));
    nameM.name = "grave names";
    nameM.receiveShadow = true;
    root.add(nameM);
    const s0 = sl[1];
    if (s0) {
      gifts = new THREE5.InstancedMesh(new THREE5.SphereGeometry(0.03, 9, 6), new THREE5.MeshStandardMaterial({ name: "left thing", color: 8092268, roughness: 0.35, metalness: 0.4 }), 8);
      for (let i = 0; i < 8; i++) {
        const a = i * 2.4;
        M.compose(v.set(s0.at[0] + Math.cos(a) * 0.05 * i * 0.5, 7.8, s0.at[2] + 0.35 + Math.sin(a) * 0.09), q.identity(), V(1 + i % 3 * 0.3, 0.45, 1));
        gifts.setMatrixAt(i, M);
      }
      gifts.count = 0;
      gifts.castShadow = true;
      gifts.name = "left things";
      root.add(gifts);
    }
    place(true);
    pose();
  }
  return api;
}

// js/world/secrets-home.js
import * as THREE6 from "three";
var CX = 18;
var CY = 6;
var CZ = -21;
var HX = -7;
var HZ = -18;
var HY = 7.5;
var BLUE = 3890566;
var CUP = [CX - 1.1, CY + 0.035, CZ + 1.75];
var SEATS = [[-0.42, -0.24, 0], [0.42, 0.24, Math.PI], [0.42, -0.24, 0], [-0.42, 0.24, Math.PI], [0.66, 0, Math.PI / 2]];
function create5(h) {
  const { ctx, S, P } = h;
  let root = null, lastSat = -99, setsO = [], cupO = null, hungO = null, lampO = null, pane = null, light = null, watchO = null, next = 3, tick = 0, toldTable = false, near = false, sitT = 0;
  const seat = new THREE6.Vector3(CX + 0.2, CY + 0.3, CZ - 1.7), hook = new THREE6.Vector3(CX - 2.9, CY + 1.7, CZ - 2.4), v = new THREE6.Vector3();
  const api = {
    sitting: false,
    company: 0,
    lit: false,
    places: 1,
    breaths: [],
    gap: 11,
    watchBack: false,
    async init() {
      const pl = ctx.sys.places;
      pl?.anchor?.("cottage.seat", seat);
      pl?.anchor?.("cottage.hook", hook);
      if (ctx.renderer) build();
      light = ctx.sys.lights?.practical?.({ pos: new THREE6.Vector3(CX - 3.35, CY + 1.25, CZ + 0.6), color: "#ffb668", intensity: 0, flicker: "fire", range: 9 }) || null;
      h.add({ id: "cottage.sit", pos: (o) => o.copy(seat), radius: 2, label: () => P.flash ? "Put the light out and sit" : "Sit by the cold fireplace", hold: 0.4, when: () => !api.sitting && !P.carry && !h.climbing, use() {
        api.sitting = true;
        sitT = 0;
        P.flash = false;
        ctx.sys.player?.freeze?.(true, { look: true });
        h.snd("cloth", seat.x, seat.y, seat.z, { gain: 0.5 });
      } });
      h.add({ id: "cottage.stand", pos: (o) => o.set(P.x + Math.sin(P.yaw) * 0.6, P.y + 0.8, P.z - Math.cos(P.yaw) * 0.6), radius: 2, needLook: false, label: "Get up", when: () => api.sitting && sitT > 0.6, use: up });
      h.add({ id: "cup.take", pos: h.fix(...CUP), radius: 1.9, label: "Pick up the cup", hold: 0.4, when: () => !h.f.cup && !api.lit && !P.carry, use() {
        h.f.cup = true;
        h.snd("tick", ...CUP, { gain: 0.5 });
        h.note("a cup with a blue bird on it. Not a chip");
        h.bus.emit("cup:take", {});
      } });
      h.add({ id: "cup.hang", pos: (o) => o.copy(hook), radius: 1.9, label: "Hang the cup on its hook", hold: 0.7, when: () => !!h.f.cup && !api.lit, use() {
        h.f.cup = false;
        api.lit = true;
        h.f.cupNight = h.night;
        h.snd("tick", hook.x, hook.y, hook.z, { gain: 0.7 });
        ctx.after(1.4, () => {
          h.snd("fire", CX - 3.4, CY + 1.2, CZ + 0.6, { gain: 0.25, loop: false });
          h.note("there is a light in the window");
        });
        h.log("Hung the blue-bird cup back on its hook. There is a light in the cottage window.");
        h.bus.emit("cup:hung", {});
      } });
      h.add({ id: "nell", pos: h.at("nell", CX - 2.5, CY + 0.98, CZ - 2.2), radius: 1.9, label: "Read the letter", hold: 0.5, when: () => !P.carry, use() {
        const t = ctx.sys.voice?.line?.("page.nell")?.text ?? "";
        if (!S.run.pages.includes("page.nell")) S.run.pages.push("page.nell");
        if (!S.perm.pages.includes("page.nell")) {
          S.perm.pages.push("page.nell");
          ctx.save?.savePerm?.();
        }
        h.page(t);
        h.bus.emit("page:found", { id: "page.nell" });
      } });
      h.add({ id: "cottage.table", pos: h.at("cottage.table", CX + 1.3, CY + 0.77, CZ + 0.3), radius: 1.9, label: "Look at the table", hold: 0.3, use() {
        h.note(["", "laid for one", "laid for two. It was one, last night", "laid for three", "laid for four. The soup plates are warm", "laid for five. One of the chairs is pulled out for you"][api.places]);
      } });
      h.bus.on("cottage:company", () => {
        if (ctx.time.now - lastSat < 5) return;
        lastSat = ctx.time.now;
        api.company++;
        h.snd("cloth", seat.x + 0.7, seat.y + 0.2, seat.z + 0.05, { gain: 0.9, rate: 0.8 });
        ctx.after(0.5, () => h.snd("creak", seat.x + 0.7, seat.y, seat.z + 0.05, { gain: 0.45, rate: 0.8 }));
        ctx.after(1.5, () => h.snd("breath_out", seat.x + 0.7, seat.y + 0.5, seat.z + 0.05, { gain: 0.7, rate: 0.8 }));
        h.note("someone sits down beside you");
        ctx.sys.player?.scare?.(35);
        if (!h.f.company) {
          h.f.company = true;
          h.log("Sat by the cold fireplace in the cottage. After a while somebody sat down beside me.");
        }
      });
      const hole = h.at("hole", HX, HY + 0.2, HZ), stone = (o) => o.set(HX + 0.75, HY + 0.25, HZ + 0.7);
      h.add({ id: "hole.drop", pos: stone, radius: 2, label: () => S.run.items.watch > 0 ? "Drop the watch in" : "Drop a stone in", hold: 0.5, when: () => !P.carry, use() {
        const w = S.run.items.watch > 0;
        if (w) {
          S.run.items.watch = 0;
          h.f.watchGone = true;
          S.perm.watch = true;
          ctx.save?.savePerm?.();
          h.log("Dropped the pocket watch into the Breathing Hole.");
        }
        for (let i = 0; i < 6; i++) ctx.after(0.25 + i * i * 0.17 + i * 0.2, () => h.snd(w ? "coin" : "tick", HX, HY - 1 - i * 2.5, HZ, { gain: 0.7 / (1 + i * 0.55), rate: 1 - i * 0.07 }));
        ctx.after(6.5, () => h.note(w ? "you can hear it ticking. It had stopped" : "you never hear it land"));
        h.bus.emit("hole:drop", { watch: w });
      } });
      h.add({ id: "hole.back", pos: h.fix(HX - 0.85, HY + 0.22, HZ + 0.8), radius: 2, label: "Pick up the watch", hold: 0.4, when: () => api.watchBack, use() {
        api.watchBack = false;
        S.perm.watch = "back";
        h.f.watch = true;
        ctx.save?.savePerm?.();
        h.snd("click", HX - 0.85, HY + 0.2, HZ + 0.8, { gain: 0.6 });
        h.note("it is the same watch. Somebody has wound it, and set it right");
        h.log("The watch I dropped in the Breathing Hole was lying beside it. Wound, and right to the minute.");
        h.bus.emit("watch:back", {});
      } });
      h.add({ id: "hole.line", pos: h.fix(HX + 1.25, HY + 0.2, HZ - 0.75), radius: 2, label: "Look at the hose", hold: 0.4, use() {
        h.note("a diver’s air line. It was cut, and very cleanly");
        if (!h.f.airline) {
          h.f.airline = true;
          h.log("A diver’s air line comes up out of the Breathing Hole. It was cut clean.");
        }
      } });
      void hole;
    },
    reset() {
      lastSat = -99;
      api.sitting = false;
      api.company = 0;
      api.lit = false;
      api.places = Math.min(5, Math.max(1, h.night));
      api.breaths.length = 0;
      next = ctx.time.now + 3;
      api.watchBack = S.perm.watch === true && !h.f.watchGone;
      toldTable = false;
      for (let i = 0; i < setsO.length; i++) setsO[i].visible = i < api.places;
    },
    fixed(dt) {
      tick++;
      const now = ctx.time.now;
      near = h.dist(CX, CZ) < 9;
      if (api.sitting) {
        sitT += dt;
        P.crouch = true;
        const I = S.input;
        if (P.flash || P.hp <= 0 || P.caught > 0 || sitT > 0.6 && Math.hypot(I.mx, I.mz) > 0.3) up();
      }
      if (near && !toldTable && P.y > 5 && h.dist(CX + 1.3, CZ + 0.3) < 3) {
        toldTable = true;
        if (h.night > 1) h.note("the table has been laid");
      }
      const g = api.gap = ctx.sys.stir?.breath?.() ?? 11;
      if (g === 0) next = Math.max(next, now + 0.5);
      else {
        if (next > now + g) next = now + g;
        if (now >= next) {
          next += g;
          if (next < now) next = now + g;
          api.breaths.push(now);
          if (api.breaths.length > 12) api.breaths.shift();
          breathe(g);
        }
      }
      if (puff > 0) {
        puff -= dt;
        if (tick % 4 === 0 && h.draw && h.eyeDist(HX, HZ) < 75) {
          const a = ctx.rng() * 6.28;
          v.set(HX + Math.cos(a) * 0.5, HY + 0.1, HZ + Math.sin(a) * 0.2);
          ctx.sys.particles?.burst?.("steam", v, puffO);
        }
        if (h.dist(HX, HZ) < 3) P.cold = Math.max(0, (P.cold || 0) - dt * 9);
      }
      if (api.watchBack && tick % 60 === 0 && h.dist(HX, HZ) < 7) h.snd("tick", HX - 0.85, HY + 0.2, HZ + 0.8, { gain: 0.22, rate: 1.5 });
    },
    update(dt) {
      if (!root) return;
      const d = h.eyeDist(CX, CZ);
      if (light) {
        const to = api.lit ? 7 : 0;
        light.intensity += (to - light.intensity) * Math.min(1, dt * 0.9);
      }
      const k = light ? light.intensity / 7 : api.lit ? 1 : 0;
      pane.material.emissiveIntensity = k * 1.5;
      root.visible = d < 60 || h.eyeDist(HX, HZ) < 40;
      if (!root.visible) return;
      lampO.visible = k > 0.02;
      cupO.visible = !h.f.cup && !api.lit;
      hungO.visible = api.lit;
      watchO.visible = api.watchBack;
    }
  };
  let puff = 0;
  const puffO = { count: 3, size: 0.55, speed: 1.9, dir: { x: 0, y: 1, z: 0 }, spread: 0.25, life: 3.4, alpha: 0.5 };
  function breathe(g) {
    puff = Math.min(2.6, g * 0.4);
    h.snd("deep_breath", HX, HY - 0.3, HZ, { gain: 0.55, rate: g > 15 ? 0.7 : g < 6 ? 1.35 : 1, loop: false, ref: 3.5 });
    h.bus.emit("hole:breath", { gap: g });
  }
  function up() {
    if (!api.sitting) return;
    api.sitting = false;
    P.crouch = false;
    ctx.sys.player?.freeze?.(false);
    h.snd("cloth", P.x, P.y, P.z, { gain: 0.4 });
  }
  function build() {
    root = new THREE6.Group();
    root.name = "cottage secrets";
    ctx.scene.add(root);
    const r = makeRng(1962), k = new Kit(ctx, root);
    {
      const c = document.createElement("canvas");
      c.width = 1024;
      c.height = 768;
      const g = c.getContext("2d");
      g.fillStyle = "#b5ab8d";
      g.fillRect(0, 0, 1024, 768);
      const bird = (x, y, s, f) => {
        g.save();
        g.translate(x, y);
        g.scale(s * f, s);
        g.fillStyle = "#35567c";
        g.beginPath();
        g.ellipse(0, 0, 21, 12, -0.35, 0, 7);
        g.fill();
        g.beginPath();
        g.arc(18, -12, 9, 0, 7);
        g.fill();
        g.beginPath();
        g.moveTo(26, -13);
        g.lineTo(36, -10);
        g.lineTo(26, -8);
        g.fill();
        g.beginPath();
        g.moveTo(-15, 5);
        g.lineTo(-46, 20);
        g.lineTo(-40, 9);
        g.lineTo(-18, -4);
        g.fill();
        g.fillStyle = "#26415f";
        g.beginPath();
        g.ellipse(-5, -1, 15, 7, 0.25, 0, 7);
        g.fill();
        g.fillStyle = "#b9ab88";
        g.beginPath();
        g.arc(21, -14, 1.9, 0, 7);
        g.fill();
        g.strokeStyle = "#5d6a4c";
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(-34, 28);
        g.quadraticCurveTo(4, 8, 42, 24);
        g.stroke();
        for (let i = 0; i < 5; i++) {
          g.fillStyle = "#62704f";
          g.beginPath();
          g.ellipse(-26 + i * 15, 19 + i % 2 * 9 - 3, 6.5, 3, i, 0, 7);
          g.fill();
        }
        g.restore();
      };
      for (let y = 0, j = 0; y < 800; y += 86, j++) for (let x = j % 2 * 64; x < 1080; x += 128) bird(x, y + 10, 0.86, j % 2 ? 1 : -1);
      for (let i = 0; i < 90; i++) {
        const x = r() * 1024, w = r.range(8, 90), y = r() * 400;
        const q = g.createLinearGradient(0, y, 0, y + 420);
        q.addColorStop(0, "rgba(62,54,36,0)");
        q.addColorStop(0.5, `rgba(62,54,36,${r() * 0.22})`);
        q.addColorStop(1, "rgba(62,54,36,0)");
        g.fillStyle = q;
        g.fillRect(x, y, w, 420);
      }
      for (let i = 0; i < 700; i++) {
        g.fillStyle = `rgba(28,32,24,${r() * 0.14})`;
        g.beginPath();
        g.arc(r() * 1024, 768 - Math.pow(r(), 2) * 500, r() * 18, 0, 7);
        g.fill();
      }
      g.globalCompositeOperation = "destination-out";
      g.fillStyle = "#000";
      const tear = (fx, fy) => {
        g.beginPath();
        for (let i = 0; i <= 60; i++) {
          const t2 = i / 60, a = fx(t2), b = fy(t2);
          i ? g.lineTo(a, b) : g.moveTo(a, b);
        }
        g.closePath();
        g.fill();
      };
      const top = Array.from({ length: 61 }, (_, i) => 30 + 90 * Math.abs(Math.sin(i * 0.33)) * r() + 26 * r()), bot = Array.from({ length: 61 }, (_, i) => 620 + 90 * Math.sin(i * 0.2) + 46 * r());
      g.beginPath();
      g.moveTo(0, 0);
      top.forEach((y, i) => g.lineTo(i * 17.1, y));
      g.lineTo(1024, 0);
      g.fill();
      g.beginPath();
      g.moveTo(0, 768);
      bot.forEach((y, i) => g.lineTo(i * 17.1, y));
      g.lineTo(1024, 768);
      g.fill();
      for (const [x, y, a, b] of [[240, 330, 60, 120], [760, 210, 90, 46], [600, 560, 120, 60]]) tear((t2) => x + Math.cos(t2 * 6.283) * a * (0.7 + 0.5 * r()), (t2) => y + Math.sin(t2 * 6.283) * b * (0.7 + 0.5 * r()));
      g.beginPath();
      g.moveTo(1024, 0);
      for (let i = 0; i <= 20; i++) g.lineTo(980 - r() * 40, i * 40);
      g.lineTo(1024, 768);
      g.fill();
      const t = new THREE6.CanvasTexture(c);
      t.colorSpace = THREE6.SRGBColorSpace;
      t.anisotropy = 4;
      const m = new THREE6.MeshStandardMaterial({ name: "blue birds", map: t, roughness: 0.9, alphaTest: 0.5, side: THREE6.DoubleSide });
      const sheet = (w, hh, x, y, z, yaw) => {
        const g2 = new THREE6.PlaneGeometry(w, hh, 24, 16), a = g2.attributes.position;
        for (let i = 0; i < a.count; i++) {
          const u = a.getX(i) / w, q = a.getY(i) / hh;
          a.setZ(i, 0.012 * Math.sin(u * 17 + q * 6) + (q > 0.3 ? (q - 0.3) * (q - 0.3) * 2.2 * Math.max(0, Math.sin(u * 9 + 1)) : 0) + 0.01);
        }
        g2.computeVertexNormals();
        const s = new THREE6.Mesh(g2, m);
        s.position.set(x, y, z);
        s.rotation.y = yaw;
        s.receiveShadow = true;
        s.name = "wallpaper";
        root.add(s);
      };
      sheet(2.55, 1.75, CX + 2.28, CY + 1.22, CZ - 2.7, 0);
      sheet(2.1, 1.5, CX - 3.62, CY + 1.15, CZ - 1.35, Math.PI / 2);
    }
    {
      const x = CX - 3.9, y = CY + 1.3, z = CZ + 0.6;
      k.frame(x, y, z, 0);
      for (const s of [-1, 0, 1]) {
        k.box("wood", [0, 0, s * 0.43], [0.07, 1, 0.05], { tint: 8356468 });
        k.box("wood", [0, s * 0.48, 0], [0.07, 0.05, 0.9], { tint: 8356468 });
      }
      k.box("wood", [0.26, -0.52, 0], [0.36, 0.04, 1], { tint: 8356468 });
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const g = c.getContext("2d"), q = g.createRadialGradient(64, 92, 4, 64, 74, 92);
      q.addColorStop(0, "#ffdf9e");
      q.addColorStop(0.4, "#e49a48");
      q.addColorStop(1, "#5a2f12");
      g.fillStyle = q;
      g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 60; i++) {
        g.fillStyle = `rgba(30,18,8,${r() * 0.18})`;
        g.beginPath();
        g.arc(r() * 128, r() * 128, r() * 16, 0, 7);
        g.fill();
      }
      const t = new THREE6.CanvasTexture(c);
      t.colorSpace = THREE6.SRGBColorSpace;
      pane = new THREE6.Mesh(new THREE6.PlaneGeometry(0.86, 0.94), new THREE6.MeshStandardMaterial({ name: "cottage window", color: 856593, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.84, emissive: 16777215, emissiveMap: t, emissiveIntensity: 0, side: THREE6.DoubleSide }));
      pane.position.set(x, y, z);
      pane.rotation.y = -Math.PI / 2;
      pane.name = "cottage window";
      root.add(pane);
    }
    lampO = new THREE6.Group();
    {
      const q = new Kit(ctx, lampO);
      q.frame(CX - 3.6, CY + 0.8, CZ + 0.6, 0);
      q.lathe("iron", [0, 0, 0], [[0, 0], [0.055, 0], [0.06, 0.012], [0.05, 0.06], [0.02, 0.075], [0.022, 0.09]], { tint: 9271876, seg: 20 });
      q.build("window lamp");
      const f = new THREE6.Mesh(new THREE6.SphereGeometry(0.012, 10, 8), new THREE6.MeshBasicMaterial({ name: "window flame", color: new THREE6.Color(5, 2.9, 1.1) }));
      f.scale.y = 2.1;
      f.position.set(CX - 3.6, CY + 0.92, CZ + 0.6);
      lampO.add(f);
      const gl = new THREE6.Mesh(new THREE6.CylinderGeometry(0.026, 0.034, 0.16, 16, 1, true), new THREE6.MeshStandardMaterial({ name: "lamp glass", color: 14275780, transparent: true, opacity: 0.2, roughness: 0.08, side: THREE6.DoubleSide, depthWrite: false }));
      gl.position.set(CX - 3.6, CY + 0.97, CZ + 0.6);
      lampO.add(gl);
    }
    lampO.visible = false;
    root.add(lampO);
    for (const [x, z, a] of SEATS) {
      const g = new THREE6.Group(), q = new Kit(ctx, g), C3 = Math.cos(a), N = Math.sin(a), at = (dx, dz) => [CX + 1.3 + x + dx * C3 - dz * N, CZ + 0.3 + z + dx * N + dz * C3];
      q.frame(0, 0, 0);
      const Y = CY + 0.765, p = at(0, 0), d = at(0.19, 0.02), e = at(-0.17, 0), f = at(-0.17, -0.07), o = at(0.15, 0.1);
      plate(q, p[0], Y, p[1]);
      q.cyl("iron", [d[0], Y + 5e-3, d[1]], 42e-4, 0.15, { tint: 11119266, rot: [1.57, 0, a], seg: 6 });
      q.cyl("iron", [e[0], Y + 5e-3, e[1]], 42e-4, 0.13, { tint: 11119266, rot: [1.57, 0, a], seg: 6 });
      q.geo(new THREE6.SphereGeometry(0.016, 10, 6), "iron", { at: [f[0], Y + 6e-3, f[1]], scale: [1, 0.3, 1.5], tint: 11119266 });
      cup(q, o[0], Y, o[1], { tint: 10987157, yaw: a + 0.6 });
      q.build("place laid");
      g.name = "place laid";
      root.add(g);
      setsO.push(g);
    }
    {
      k.frame(CX - 2.5, CY + 0.94, CZ - 2.42, 0.3);
      k.box("fabric", [0, 3e-3, 0], [0.15, 3e-3, 0.21], { tint: 13880240, ch: 8e-4, rot: [0, 0.2, 0] });
      k.box("fabric", [0.03, 6e-3, 0.01], [0.15, 3e-3, 0.21], { tint: 13090206, ch: 8e-4, rot: [0.01, -0.1, 0.015] });
      k.geo(new THREE6.SphereGeometry(0.035, 12, 8), "rock", { at: [-0.02, 0.025, 0.05], scale: [1.2, 0.6, 0.9], tint: 6054494 });
      k.pipe("iron", [[CX - 2.9 - CX + 2.5, 0.85, 0], [CX - 2.9 - CX + 2.5, 0.8, 0.04], [CX - 2.9 - CX + 2.5, 0.77, 0.03]], 4e-3, { tint: 6969914, sides: 5 });
    }
    const mk = () => {
      const g = new THREE6.Group(), q = new Kit(ctx, g);
      q.frame(0, 0, 0);
      cup(q, 0, 0, 0, { tint: 13816002 });
      q.geo(new THREE6.SphereGeometry(0.0105, 12, 8), "metalpaint", { at: [0.012, 0.043, -0.0375], scale: [1.5, 0.8, 0.3], rot: [0, -0.3, 0.4], tint: BLUE });
      q.geo(new THREE6.SphereGeometry(58e-4, 10, 7), "metalpaint", { at: [0.0262, 0.0525, -0.0305], scale: [1, 1, 0.5], tint: BLUE });
      q.geo(new THREE6.ConeGeometry(45e-4, 0.022, 4), "metalpaint", { at: [-8e-3, 0.038, -0.0395], rot: [0, 0, 1.9], tint: BLUE, scale: [1, 1, 0.4] });
      q.build("blue bird cup");
      g.name = "blue bird cup";
      root.add(g);
      return g;
    };
    cupO = mk();
    cupO.position.set(CUP[0], CUP[1] - 0.02, CUP[2]);
    cupO.rotation.set(1.25, 0.5, 0);
    cupO.position.y += 0.022;
    hungO = mk();
    hungO.position.set(hook.x, hook.y - 0.085, hook.z + 0.02);
    hungO.rotation.set(0, -1.57, 1.35);
    hungO.visible = false;
    {
      k.frame(HX, HY, HZ, 0);
      const pts = [];
      for (let i = 0; i < 24; i++) {
        const a = i * 0.52, q = 0.2 + i * 6e-3;
        pts.push([1.35 + Math.cos(a) * q, 0.09 + i * 35e-4, -0.75 + Math.sin(a) * q]);
      }
      k.pipe("oilcloth", [[0.1, -1.6, 0], [0.3, -0.1, -0.1], [0.6, 0.2, -0.35], [0.95, 0.12, -0.6], ...pts], 0.019, { tint: 3813158, sides: 9, seg: 150 });
      k.cyl("oilcloth", [pts[23][0], pts[23][1], pts[23][2]], 0.0125, 0.03, { tint: 328965, rot: [1.57, 0, 0.3], seg: 10 });
      k.build("cottage things");
    }
    watchO = new THREE6.Group();
    {
      const q = new Kit(ctx, watchO);
      q.frame(0, 0, 0);
      q.cyl("iron", [0, 8e-3, 0], 0.026, 0.014, { tint: 12166762, seg: 24 });
      q.cyl("metalpaint", [0, 0.0162, 0], 0.0215, 2e-3, { tint: 14867915, seg: 24 });
      q.box("iron", [0, 0.018, -7e-3], [16e-4, 1e-3, 0.015], { tint: 657930, ch: 0 });
      q.box("iron", [5e-3, 0.018, 0], [0.011, 1e-3, 18e-4], { tint: 657930, ch: 0 });
      q.cyl("iron", [0, 8e-3, -0.031], 5e-3, 9e-3, { tint: 12166762, rot: [1.57, 0, 0] });
      q.pipe("iron", [[0, 8e-3, -0.036], [0.03, 6e-3, -0.07], [0.01, 6e-3, -0.11], [0.05, 6e-3, -0.14]], 2e-3, { tint: 12166762, sides: 5 });
      q.build("watch");
    }
    watchO.position.set(HX - 0.85, HY + 0.12, HZ + 0.8);
    watchO.name = "the watch";
    root.add(watchO);
    void materials;
  }
  return api;
}

// js/world/secrets-yard.js
import * as THREE7 from "three";
var [SX, SZ, SY] = PLACES.shed;
var [HX2, HZ2, HY2] = PLACES.horn;
var MASK = 0.12;
var TRAIL = [[-15.2, -0.5], [-19, -1.7], [-20.7, -2.9], [-21.8, -4.25], [-23.4, -4.55], [-25.3, -4.35]];
function create6(h) {
  const { ctx, S, P } = h, V = (x, y, z) => new THREE7.Vector3(x, y, z), list = [];
  let leaf = null, horn = null, chainH = null, want = 1, since = 0, shutAt = 8, was = false, printM = null, tick = 0, cry = 20, pulls = [], toldPrints = false, toldFull = false, toldCry = false, breathT = -1, hornA = 1;
  const running = () => S.lamp.gen && S.lamp.fuel > 0, mouth = V(HX2 + 2.6, HY2 + 2.1, HZ2 + 2.6);
  const api = {
    door: 1,
    shuts: 0,
    loud: false,
    breathing: 0,
    prints: 0,
    trail: list,
    horn: { open: true, pulls: 0, answered: false, cries: 0, gargles: 0, cleared: 0 },
    async init() {
      const pr = ctx.sys.places?.parts;
      leaf = pr?.shedDoor || null;
      horn = pr?.hornDoor || null;
      mask();
      h.add({ id: "shed.initials", pos: h.fix(SX - 1.55, SY + 0.95, SZ + 1.02), radius: 1.9, label: "Look at the old tank", hold: 0.4, when: () => !P.carry, use() {
        h.note("H.P. and M.P., 1962, cut with a knife. The tap at the bottom does not belong");
        if (!h.f.initials) {
          h.f.initials = true;
          h.log("There are initials cut in the old oil tank in the shed. H.P. and M.P., 1962. Somebody has let a tap into the bottom of it, low down, where the keeper would not look.");
        }
        h.bus.emit("shed:initials", {});
      } });
      h.add({ id: "shed.case", pos: h.at("shed.case", SX - 2.6, SY + 1.5, SZ + 0.4), radius: 1.9, label: "Open the cassette case", hold: 0.4, when: () => !P.carry, use() {
        h.snd("click", SX - 2.6, SY + 1.5, SZ + 0.4, { gain: 0.5 });
        h.note("7, in Elias’s hand. It is empty");
        if (!h.f.case7) {
          h.f.case7 = true;
          h.log("The case for tape seven is on the shelf in the shed. There is no tape in it.");
        }
        h.bus.emit("shed:case", {});
      } });
      h.add({ id: "horn.locked", pos: h.fix(HX2 + 0.457, HY2 + 1.05, HZ2 - 2.55), radius: 2, label: "Try the door", hold: 0.3, when: () => h.night === 1, use() {
        h.snd("chain", HX2 + 0.4, HY2 + 1, HZ2 - 2.5, { gain: 0.7 });
        h.note("chained. Somebody does not want it heard");
      } });
      const HD = horn?.at || [HX2 + 0.457, HY2, HZ2 - 2.51];
      api.block = (on) => {
        const ph = ctx.sys.physics;
        if (chainH) {
          ph?.removeStatic?.(chainH);
          chainH = null;
        }
        if (on) chainH = ph?.addStaticBox?.(HD[0], HD[1] + 1.1, HD[2], 1.07, 1.1, 0.06, -2.961, { surface: "wood" }) || null;
      };
      h.bus.on("horn", blown);
      lay();
      if (ctx.renderer) build();
    },
    reset() {
      const n = h.night;
      want = 1;
      api.door = 1;
      api.shuts = 0;
      since = 0;
      shutAt = 6 + ctx.rng() * 6;
      was = running();
      api.breathing = 0;
      breathT = -1;
      toldPrints = toldFull = toldCry = false;
      api.prints = 0;
      if (printM) printM.visible = false;
      pulls.length = 0;
      cry = 12;
      Object.assign(api.horn, { open: n !== 1, pulls: 0, answered: false, cries: 0, gargles: 0, cleared: 0 });
      api.block?.(n === 1);
      ctx.sys.places?.show?.("horn.chain", n === 1);
      hornA = n === 1 ? 0 : 1;
      swing();
    },
    fixed(dt) {
      tick++;
      const n = h.night, inside = P.room === "shed", on = running();
      api.loud = inside && on;
      if (S.mode === "night") {
        if (inside && want && h.dist(SX + 3, SZ) > 1.7) {
          since += dt;
          if (!api.shuts && since > shutAt) {
            want = 0;
            api.shuts++;
            ctx.after(0.3, () => {
              h.snd("door_close", SX + 3, SY + 1, SZ, { gain: 1, rate: 0.85 });
              h.snd("door_iron", SX + 3, SY + 1, SZ, { gain: 0.5, rate: 1.3 });
            });
            h.note("the door swings shut behind you");
            ctx.sys.player?.scare?.(8);
            h.bus.emit("shed:shut", {});
          }
        }
        if (!want && h.dist(SX + 3, SZ) < 1.35) {
          want = 1;
          h.snd("creak", SX + 3, SY + 1, SZ, { gain: 0.7, rate: 0.8 });
        }
      }
      if (api.door !== want) api.door += Math.sign(want - api.door) * Math.min(Math.abs(want - api.door), dt * (want ? 1.9 : 3.2));
      if (was && !on && S.mode === "night" && h.dist(SX, SZ) < 9) breathT = 1.3;
      was = on;
      if (breathT > 0) {
        breathT -= dt;
        if (breathT <= 0) {
          if (on) breathT = -1;
          else {
            h.snd("deep_breath", SX, SY - 0.4, SZ, { gain: 0.95, rate: 0.9, loop: false, ref: 4 });
            if (!api.breathing++) {
              h.note("the engine has stopped. The breathing has not");
              ctx.sys.player?.scare?.(20);
              h.bus.emit("shed:breath", {});
            }
            breathT = h.dist(SX, SZ) < 9 && api.breathing < 7 ? 5.5 : -1;
          }
        }
      }
      if (n === 2 && !api.prints && S.clock.h > 1.15) {
        api.prints = list.length;
        if (printM) printM.visible = true;
        h.snd("drip", -21, 7, -3, { gain: 0.4 });
      }
      if (api.prints && !toldPrints && h.dist(-20.7, -2.9) < 3.2) {
        toldPrints = true;
        h.note("wet footprints go in. None come out");
        h.log("Wet footprints went into the generator shed. None came out. I looked behind the engine.");
        h.snd("drip", SX - 2, SY + 0.5, SZ - 1.4, { gain: 0.8 });
        ctx.sys.player?.scare?.(14);
      }
      if (n === 5 && inside && !toldFull && S.mode === "night") {
        toldFull = true;
        h.note("somebody has filled it for you");
        h.log("The tank in the shed was full to the cap. I did not fill it. The cap was wet.");
        h.snd("drip", SX - 1.3, SY + 1.2, SZ + 1.3, { gain: 0.6 });
        h.bus.emit("shed:filled", {});
      }
      if (n === 5 && S.mode === "night" && (cry -= dt) < 0) {
        cry = 19 + ctx.rng() * 17;
        api.horn.cries++;
        h.snd("horn_fog", mouth.x, mouth.y, mouth.z, { gain: 0.34, rate: 0.7 + ctx.rng() * 0.12, ref: 14 });
        if (!toldCry && h.dist(HX2, HZ2) < 45) {
          toldCry = true;
          h.note("the fog horn is crying by itself");
        }
      }
      if (pulls.length && ctx.time.now - pulls[0] > 150) pulls.shift();
    },
    update(dt) {
      if (printM?.visible) printM.visible = h.eyeDist(SX, SZ) < 45;
      else if (printM && api.prints) printM.visible = h.eyeDist(SX, SZ) < 45;
      const to = api.horn.open ? 1 : 0;
      if (hornA !== to) hornA = to;
      swing();
      void dt;
    },
    snapshot: () => ({ prints: api.prints, told: toldPrints }),
    restore(o) {
      api.prints = o.prints || 0;
      toldPrints = !!o.told;
    }
  };
  function swing() {
    if (leaf) {
      const a = api.door, t = S.weather.wind * 12e-4 * Math.sin(ctx.time.now * 1.7);
      leaf.rotation.y = a * 1.9 + (a > 0.9 ? t * 3 : t);
    }
    if (horn) for (const l of horn.leaves) l.g.rotation.y = l.shut + (l.open - l.shut) * hornA;
  }
  function mask() {
    const A = ctx.sys.audio;
    if (!A?.play || A.play.shed) return;
    const play = A.play;
    A.play = (n, o) => api.loud && o?.pos && o.bus !== "voice" && Math.hypot(o.pos.x - SX, o.pos.z - SZ) > 4.2 ? play.call(A, n, { ...o, gain: (o.gain ?? 1) * MASK }) : play.call(A, n, o);
    A.play.shed = true;
  }
  function blown() {
    const n = h.night, H = api.horn;
    H.pulls++;
    if (n === 3) {
      H.gargles++;
      for (let i = 0; i < 4; i++) ctx.after(0.3 + i * 0.55, () => h.snd(i % 2 ? "slosh" : "bubbles", mouth.x, mouth.y, mouth.z, { gain: 0.95, rate: 0.6 + i * 0.08, ref: 12 }));
      h.note("it gargles. There is sea in it");
      ctx.sys.particles?.burst?.("drip", mouth, { count: 40, size: 0.05, speed: 1.4, spread: 0.5, life: 1.4 });
    }
    if (n === 4) {
      const E = ctx.sys.enemies;
      let k = 0;
      for (const e of S.enemies) if (e.type === "climber" && !e.inside && !e.gone && (e.state === "swim" || e.state === "walk") && Math.hypot(e.x, e.z) > 9) {
        E?.go?.(e, "leave");
        k++;
      }
      H.cleared += k;
      if (k) h.note("on the beach they turn round, and go back in");
    }
    if (S.tide.low) {
      pulls.push(ctx.time.now);
      if (pulls.length > 3) pulls.shift();
      if (pulls.length === 3 && pulls[2] - pulls[0] < 120 && !H.answered) {
        H.answered = true;
        pulls.length = 0;
        ctx.after(8, answer);
      }
    }
  }
  function answer() {
    h.snd("horn_fog", -60, 4, -420, { gain: 1.9, rate: 0.33, ref: 150 });
    ctx.sys.audio?.hush?.(7);
    ctx.after(1.6, () => {
      ctx.sys.player?.shake?.(0.5);
      h.snd("tower_groan", 0, 7, 0, { gain: 0.5, rate: 0.5, ref: 20 });
    });
    ctx.after(2, () => h.note("something answers. It is three times deeper"));
    ctx.sys.player?.scare?.(30);
    h.log("Three long pulls on the fog horn at low water. Something answered, three times deeper.");
    h.bus.emit("horn:answer", {});
  }
  function lay() {
    let d = 0, k = 0;
    for (let i = 1; i < TRAIL.length; i++) {
      const a = TRAIL[i - 1], b = TRAIL[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
      for (; d < L; d += 0.6, k++) {
        const s = k % 2 ? 1 : -1, x = a[0] + ux * d - uz * 0.095 * s, z = a[1] + uz * d + ux * 0.095 * s, inS = x < SX + 3.1;
        list.push({ x, z, y: inS ? SY + 0.044 : groundHeight(x, z) + 0.012, yaw: Math.atan2(ux, -uz) + s * 0.1, s, in: inS });
      }
      d -= L;
    }
  }
  function build() {
    const root = new THREE7.Group();
    root.name = "yard secrets";
    ctx.scene.add(root);
    const r = makeRng(62);
    {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 256;
      const g = c.getContext("2d");
      g.lineCap = "round";
      const cut = (pts) => {
        for (const [o, w, col] of [[1.8, 7, "rgba(150,92,58,.55)"], [0, 6, "rgba(18,10,7,.95)"], [-1.2, 1.6, "rgba(196,186,170,.5)"]]) {
          g.strokeStyle = col;
          g.lineWidth = w;
          g.beginPath();
          pts.forEach(([x, y], i) => i ? g.lineTo(x + o, y + o) : g.moveTo(x + o, y + o));
          g.stroke();
        }
      }, L = (ch, x, y, s) => {
        const j = () => (r() - 0.5) * 3;
        const D = { H: [[[0, 0], [1, 60]], [[36, -1], [35, 61]], [[1, 31], [36, 28]]], M: [[[0, 61], [2, 0], [20, 34], [39, 1], [41, 60]]], P: [[[0, 0], [1, 61]], [[1, 1], [25, 3], [31, 15], [24, 29], [1, 31]]], 1: [[[4, 9], [14, 0], [14, 60]]], 9: [[[26, 22], [13, 28], [2, 18], [8, 3], [22, 2], [27, 18], [20, 60]]], 6: [[[22, 1], [6, 24], [2, 46], [12, 59], [25, 50], [22, 34], [5, 36]]], 2: [[[2, 13], [12, 0], [25, 9], [21, 27], [1, 59], [28, 58]]] };
        for (const p of D[ch]) cut(p.map(([a2, b]) => [x + a2 * s + j(), y + b * s + j()]));
      };
      L("H", 58, 40, 1.15);
      L("P", 122, 42, 1.15);
      L("M", 282, 36, 1.15);
      L("P", 356, 40, 1.15);
      for (const [x, y] of [[108, 112], [166, 110], [338, 108], [404, 110]]) cut([[x, y], [x + 2, y + 2]]);
      ["1", "9", "6", "2"].forEach((q, i) => L(q, 176 + i * 42, 158, 0.95));
      for (let i = 0; i < 26; i++) {
        const x = 60 + r() * 380, y = 100 + r() * 30, q = g.createLinearGradient(0, y, 0, y + 90);
        q.addColorStop(0, "rgba(74,36,20,.34)");
        q.addColorStop(1, "rgba(74,36,20,0)");
        g.fillStyle = q;
        g.fillRect(x, y, 2 + r() * 4, 90);
      }
      const t = new THREE7.CanvasTexture(c);
      t.colorSpace = THREE7.SRGBColorSpace;
      t.anisotropy = 4;
      const pg = new THREE7.PlaneGeometry(0.62, 0.34, 1, 10), a = pg.attributes.position, R = 0.484;
      for (let i = 0; i < a.count; i++) {
        const q = a.getY(i) / R + 0.1;
        a.setXYZ(i, -a.getX(i), Math.sin(q) * R, -Math.cos(q) * R);
      }
      pg.computeVertexNormals();
      const m = new THREE7.Mesh(pg, new THREE7.MeshStandardMaterial({ name: "initials", map: t, transparent: true, depthWrite: false, roughness: 0.8, side: THREE7.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.position.set(SX - 1.55, SY + 0.95, SZ + 1.55);
      m.name = "initials";
      m.receiveShadow = true;
      root.add(m);
    }
    const k = new Kit(ctx, root);
    k.frame(SX, SY, SZ);
    k.cyl("brass", [-2.02, 0.42, 1.1], 0.021, 0.1, { tint: 11571018, rot: [1.57, 0, 0] });
    k.pipe("brass", [[-2.02, 0.42, 1.06], [-2.02, 0.41, 1.01], [-2.02, 0.345, 1]], 0.015, { tint: 11571018, sides: 8 });
    k.box("brass", [-2.02, 0.465, 1.05], [0.085, 0.012, 0.018], { tint: 11571018, rot: [0, 0.5, 0] });
    k.cyl("brass", [-2.02, 0.445, 1.05], 7e-3, 0.04, { tint: 11571018 });
    k.box("metalpaint", [-2.58, 1.482, 0.42], [0.07, 0.016, 0.109], { tint: 9278351, ch: 2e-3, rot: [0, 0.35, 0] });
    k.box("metalpaint", [-2.625, 1.52, 0.435], [0.012, 0.075, 0.109], { tint: 10133659, ch: 2e-3, rot: [0, 0.35, 0.35] });
    k.box("fabric", [-2.578, 1.4915, 0.42], [0.058, 2e-3, 0.092], { tint: 13024671, ch: 5e-4, rot: [0, 0.35, 0] });
    k.build("yard things");
    {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 128;
      const g = c.getContext("2d"), e = (x, y, a, b, q3 = 0) => {
        g.beginPath();
        g.ellipse(x, y, a, b, q3, 0, 7);
        g.fill();
      };
      g.filter = "blur(2px)";
      g.fillStyle = "#fff";
      e(32, 103, 13, 17);
      e(27, 78, 9, 22, 0.1);
      e(33, 46, 17, 20, -0.2);
      e(42, 25, 6.5, 8);
      e(31, 21, 4.6, 6);
      e(23, 24, 4, 5.2);
      e(16, 29, 3.5, 4.6);
      g.filter = "none";
      const t = new THREE7.CanvasTexture(c), pg = new THREE7.PlaneGeometry(0.125, 0.27);
      pg.rotateX(-Math.PI / 2);
      printM = new THREE7.InstancedMesh(pg, new THREE7.MeshStandardMaterial({ name: "wet prints", color: 329994, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.78, alphaMap: null, map: t, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), list.length);
      const M = new THREE7.Matrix4(), q = new THREE7.Quaternion(), q2 = new THREE7.Quaternion(), up = V(0, 1, 0), nn = V();
      list.forEach((p, i) => {
        const e1 = 0.12;
        nn.set(p.in ? 0 : groundHeight(p.x - e1, p.z) - groundHeight(p.x + e1, p.z), 2 * e1, p.in ? 0 : groundHeight(p.x, p.z - e1) - groundHeight(p.x, p.z + e1)).normalize();
        q.setFromUnitVectors(up, nn).multiply(q2.setFromAxisAngle(up, -p.yaw));
        printM.setMatrixAt(i, M.compose(V(p.x, p.y, p.z), q, V(p.s, 1, 1)));
      });
      printM.material.side = THREE7.DoubleSide;
      printM.frustumCulled = false;
      printM.visible = false;
      printM.receiveShadow = true;
      printM.name = "wet prints";
      root.add(printM);
    }
  }
  return api;
}

// js/world/secrets-land.js
import * as THREE8 from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
var SCUFFS = 90;
var CROWD = 23;
var KINDS = ["tin", "wire", "coins"];
var shore = (z, d) => {
  let a = 28, b = 54;
  for (let i = 0; i < 18; i++) {
    const m = (a + b) / 2;
    if (coast(m, z) > d) a = m;
    else b = m;
  }
  return (a + b) / 2;
};
function create7(h) {
  const { ctx, S, P } = h, V = (x, y2, z) => new THREE8.Vector3(x, y2, z), M = new THREE8.Matrix4(), q = new THREE8.Quaternion(), q2 = new THREE8.Quaternion(), e = new THREE8.Euler(0, 0, 0, "YXZ"), p3 = V(), n3 = V(), up = V(0, 1, 0), one = V(1, 1, 1);
  let root = null, things = {}, scuffM = null, si = 0, crowd = null, tick = 0, walk = -1, second = false, told = false, lastX = 0, lastZ = 0, wreckD = 0;
  const y = (x, z) => ctx.sys.sand?.inSand?.(x, z) ? ctx.sys.sand.height(x, z) : groundHeight(x, z);
  const api = {
    finds: [],
    prints: [],
    scuffs: 0,
    deck: { n: CROWD, seen: 0, on: false },
    shore,
    async init() {
      for (let i = 0; i < 3; i++) h.add({ id: "beach.find." + i, pos: (o) => {
        const k = api.finds[i];
        return k ? o.set(k.x, y(k.x, k.z) + 0.06, k.z) : o.set(0, -99, 0);
      }, radius: 1.9, label: () => ["Pick up the tin", "Pick up the wire", "Pick up the coins"][KINDS.indexOf(api.finds[i]?.kind)] || "Pick it up", hold: 0.4, when: () => !!api.finds[i] && !api.finds[i].taken && !P.carry && S.mode !== "opening", use: () => take(api.finds[i]) });
      h.bus.on("step", (d) => {
        if (d?.surface === "shell" && P.room === "outside") scuff(d);
      });
      h.bus.on("lightning", (d) => {
        if (h.night !== 3 || S.mode !== "night" || (d?.dist ?? 0) > 3200) return;
        api.deck.seen++;
        api.deck.on = true;
        ctx.after(1.3, () => {
          api.deck.on = false;
        });
        if (!h.f.sawDeck && ["outside", "balcony", "lamp"].includes(P.room)) {
          const dx = ctx.map.PLACES.wreck[0] - P.x, dz = ctx.map.PLACES.wreck[1] - P.z, L = Math.hypot(dx, dz);
          if ((dx * Math.sin(P.yaw) - dz * Math.cos(P.yaw)) / L > 0.86) {
            h.f.sawDeck = true;
            h.log("The lightning showed me the wreck. There were people standing all along her deck. Then it was dark, and the next flash there was nobody, and the next there was.");
            h.bus.emit("wreck:people", {});
          }
        }
      });
      if (ctx.renderer) build();
    },
    reset() {
      const n = h.night, r = ctx.rng;
      api.finds.length = 0;
      if (n < 5) {
        const at = [2.5 + r() * 5, 10 + r() * 4, 17 + r() * 5];
        for (let i = 0; i < 3; i++) {
          const z = at[i], x = shore(z, 4.1 + r() * 1.5);
          api.finds.push({ kind: KINDS[(i + n) % 3], x, z, taken: false, worth: 2 + r.int(0, 6) });
        }
      }
      for (const k of KINDS) {
        const t = things[k], f = api.finds.find((q0) => q0.kind === k);
        if (t && f) {
          t.position.set(f.x, y(f.x, f.z), f.z);
          t.rotation.y = f.z * 3;
        }
      }
      api.prints.length = 0;
      walk = n < 5 ? 2.5 : -1;
      second = false;
      told = false;
      api.deck.seen = 0;
      api.deck.on = false;
      si = 0;
      api.scuffs = 0;
      if (scuffM) scuffM.count = 0;
    },
    fixed(dt) {
      tick++;
      if (walk > 0 && (S.mode === "night" || S.mode === "opening") && (walk -= dt) <= 0) child(19.5 + ctx.rng() * 2);
      if (!second && h.night < 5 && S.mode === "night" && S.clock.h > 5) {
        second = true;
        child(4.2 + ctx.rng() * 2);
      }
      if (!told && tick % 12 === 0 && api.prints.length && S.mode === "night") {
        for (let i = 0; i < api.prints.length; i += 4) if (h.dist(api.prints[i][0], api.prints[i][1]) < 1.7) {
          told = true;
          h.note("small bare feet, going into the sea");
          if (!h.f.smallFeet) {
            h.f.smallFeet = true;
            h.log("Small bare footprints on the beach. They go into the sea. I looked for where they come out.");
          }
          h.bus.emit("beach:prints", {});
          break;
        }
      }
    },
    update() {
      if (!root) return;
      const d = h.eyeDist(40, 12);
      for (const k2 of KINDS) {
        let f = null;
        for (let i = 0; i < api.finds.length; i++) if (api.finds[i].kind === k2) f = api.finds[i];
        if (things[k2]) things[k2].visible = d < 34 && !!f && !f.taken;
      }
      scuffM.visible = api.scuffs > 0 && P.room !== "boathouse";
      const k = ctx.sys.lights?.flash01 || 0;
      crowd.visible = h.night === 3 && api.deck.on && k > 0.035 && P.room !== "wreck";
      void wreckD;
    },
    snapshot: () => ({ taken: api.finds.map((k) => k.taken), second }),
    restore(o) {
      (o.taken || []).forEach((t, i) => {
        if (api.finds[i]) api.finds[i].taken = t;
      });
      second = !!o.second;
    }
  };
  function take(k) {
    k.taken = true;
    const it = S.run.items;
    h.snd(k.kind === "coins" ? "coin" : k.kind === "tin" ? "can" : "chain", k.x, y(k.x, k.z), k.z, { gain: 0.5 });
    if (k.kind === "tin") {
      it.pilchards = (it.pilchards || 0) + 1;
      h.note("a tin with no label. It smells of fish. Wick will know");
    } else if (k.kind === "wire") {
      it.wire = (it.wire || 0) + 1;
      h.note("a length of wire. Enough for one");
    } else {
      ctx.sys.money?.earn?.(k.worth, "salvage");
      h.note(`coins. Half of them are older than you. $${k.worth}`);
    }
    h.bus.emit("beach:find", { kind: k.kind });
  }
  function child(z) {
    const x0 = shore(z, 10.2), x1 = shore(z + 1.5, 2.1), z1 = z + 1.5, L = Math.hypot(x1 - x0, z1 - z), yaw = Math.atan2(x1 - x0, -(z1 - z));
    for (let d = 0, i = 0; d < L; d += 0.4, i++) {
      const s = i % 2 ? 1 : -1, x = x0 + (x1 - x0) * d / L + Math.cos(yaw) * 0.05 * s, zz = z + (z1 - z) * d / L + Math.sin(yaw) * 0.05 * s;
      api.prints.push([x, zz]);
      ctx.sys.sand?.press?.(x, zz, yaw + s * 0.1, "small" + (s > 0 ? "R" : "L"));
    }
  }
  function scuff(d) {
    const x = d.pos.x, z = d.pos.z;
    if (Math.hypot(x - lastX, z - lastZ) < 0.2) return;
    lastX = x;
    lastZ = z;
    api.scuffs = Math.min(SCUFFS, api.scuffs + 1);
    if (!scuffM) return;
    const E = 0.15;
    n3.set(groundHeight(x - E, z) - groundHeight(x + E, z), 2 * E, groundHeight(x, z - E) - groundHeight(x, z + E)).normalize();
    q.setFromUnitVectors(up, n3).multiply(q2.setFromAxisAngle(up, -(d.yaw ?? P.yaw) - (d.side || 1) * 0.1));
    M.compose(p3.set(x, groundHeight(x, z) + 0.012, z), q, one);
    scuffM.setMatrixAt(si, M);
    si = (si + 1) % SCUFFS;
    scuffM.count = api.scuffs;
    scuffM.instanceMatrix.needsUpdate = true;
  }
  function build() {
    root = new THREE8.Group();
    root.name = "shore secrets";
    ctx.scene.add(root);
    const r = makeRng(3107), mk = (name, f) => {
      const g = new THREE8.Group(), k = new Kit(ctx, g);
      k.frame(0, 0, 0);
      f(k);
      k.build("beach " + name);
      g.name = "beach " + name;
      g.visible = false;
      root.add(g);
      things[name] = g;
    };
    mk("tin", (k) => {
      k.lathe("metalpaint", [0, 0.034, 0], [[0, -0.045], [0.034, -0.045], [0.036, -0.041], [0.0345, -0.036], [0.0345, 0.036], [0.036, 0.041], [0.034, 0.045], [0, 0.044]], { tint: 9146248, rot: [1.5, 0, 0.3], seg: 22 });
      k.lathe("iron", [0, 0.034, 0], [[0.035, -0.02], [0.0353, -0.012], [0.035, 4e-3], [0.0352, 0.02]], { tint: 7031346, rot: [1.5, 0, 0.3], seg: 22 });
    });
    mk("wire", (k) => {
      for (let i = 0; i < 4; i++) {
        const pts = [];
        for (let j = 0; j < 20; j++) {
          const a = j / 19 * 6.1 + i, R = 0.11 + i * 4e-3;
          pts.push([Math.cos(a) * R + i * 6e-3, 0.012 + i * 8e-3 + 4e-3 * Math.sin(a * 3 + i), Math.sin(a) * R]);
        }
        k.pipe("iron", pts, 32e-4, { tint: 9080198, sides: 5, seg: 44 });
      }
      k.pipe("iron", [[0.1, 0.03, 0.02], [0.17, 0.02, 0.06], [0.22, 0.04, 0.02], [0.25, 0.01, 0.07]], 32e-4, { tint: 9080198, sides: 5 });
    });
    mk("coins", (k) => {
      for (let i = 0; i < 6; i++) {
        const a = i * 2.3, R = 0.02 + i * 0.018;
        k.cyl("brass", [Math.cos(a) * R, 5e-3 + i % 2 * 3e-3, Math.sin(a) * R], 0.0135 + i % 3 * 25e-4, 24e-4, { tint: i % 2 ? 12170916 : 11043914, rot: [(r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5], seg: 18 });
      }
    });
    {
      const c = document.createElement("canvas");
      c.width = 96;
      c.height = 192;
      const g = c.getContext("2d");
      for (let i = 0; i < 620; i++) {
        const v = r() * 2 - 1, w = v < -0.1 ? 0.3 : v < 0.12 ? 0.2 : 0.36, u = (r() * 2 - 1) * w, d = 1 - Math.max(Math.abs(u) / w, Math.abs(v)) * 0.6;
        g.fillStyle = `rgba(${r() > 0.22 ? "18,20,18" : "196,196,182"},${(0.1 + r() * 0.34) * d})`;
        g.beginPath();
        g.ellipse(48 + u * 92, 96 - v * 82, 1.5 + r() * 4.5, 1 + r() * 3, r() * 3, 0, 7);
        g.fill();
      }
      const t = new THREE8.CanvasTexture(c);
      t.colorSpace = THREE8.SRGBColorSpace;
      const pg = new THREE8.PlaneGeometry(0.17, 0.34);
      pg.rotateX(-Math.PI / 2);
      scuffM = new THREE8.InstancedMesh(pg, new THREE8.MeshStandardMaterial({ name: "scuffed shell", map: t, transparent: true, depthWrite: false, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -3 }), SCUFFS);
      scuffM.count = 0;
      scuffM.frustumCulled = false;
      scuffM.receiveShadow = true;
      scuffM.name = "scuffed shell";
      root.add(scuffM);
    }
    {
      const parts = [], put = (g, m) => {
        const k = g.clone();
        k.applyMatrix4(m);
        k.deleteAttribute("uv");
        parts.push(k);
      }, coat = new THREE8.LatheGeometry([[0, 0.5], [0.25, 0.5], [0.215, 0.8], [0.175, 1.05], [0.195, 1.26], [0.19, 1.4], [0.12, 1.47], [0.055, 1.5], [0.05, 1.56]].map((k) => new THREE8.Vector2(...k)), 11), head = new THREE8.SphereGeometry(0.1, 9, 7), limb = new THREE8.CylinderGeometry(0.045, 0.034, 0.62, 6, 1), leg = new THREE8.CylinderGeometry(0.075, 0.05, 0.62, 6, 1), W = ctx.sys.wreck, B = new THREE8.Matrix4(), L = new THREE8.Matrix4(), T = (x, yy, z, sx = 1, sy = 1, sz = 1, rz = 0) => L.compose(p3.set(x, yy, z), q2.setFromEuler(e.set(0, 0, rz)), n3.set(sx, sy, sz));
      for (let i = 0; i < CROWD && W?.world; i++) {
        const z = 10.6 - i * 0.84 + (r() - 0.5) * 0.4, port = i % 3 !== 2, w = W.world((port ? 1 : -1) * (Math.max(0.5, 2.9 - Math.max(0, -z - 4) * 0.32) - r() * 0.5), 5.95, z), s = 0.9 + r() * 0.16, child2 = i === 11 ? 0.64 : 1;
        B.compose(w, q.setFromAxisAngle(up, Math.atan2(-w.x, -w.z) + Math.PI + (r() - 0.5) * 0.5), V(s * child2, s * child2, s * child2));
        const at = (g, m) => put(g, m.clone().premultiply(B));
        at(coat, T(0, 0, 0, 1, 1, 0.66));
        at(head, T(0, 1.66, 0, 0.92, 1.24, 1.02));
        for (const k of [-1, 1]) {
          at(leg, T(k * 0.09, 0.31, 0));
          at(limb, T(k * 0.225, 1.1, 0, 1, 1, 1, k * 0.07));
        }
      }
      crowd = new THREE8.Mesh(parts.length ? mergeGeometries(parts) : new THREE8.BufferGeometry(), new THREE8.MeshStandardMaterial({ name: "people on deck", color: 3817022, roughness: 0.55 }));
      crowd.visible = false;
      crowd.frustumCulled = false;
      crowd.userData.thin = false;
      crowd.name = "people on deck";
      root.add(crowd);
    }
  }
  return api;
}

// js/world/secrets-morgue.js
import * as THREE9 from "three";
var [BX, BZ, BY] = PLACES.boathouse;
var DOOR = [33, -5.4];
var DEEP2 = 0.56;
var KINDS2 = ["a", "b", "tie", "label"];
var NAME = { a: "sheet_a", b: "sheet_b", tie: "sheet_tie", label: "sheet_label", folded: "sheet_folded" };
var TAGS = ["Man, about thirty. Tattoo of a swallow. 1911", "Two boys, one tag. 1926", "Woman. Nobody came. 1938", "No name. No shoes. 1958", "Keeper. The rest has run. 1971"];
var wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
var C2 = (v, a, b) => v < a ? a : v > b ? b : v;
function create8(h) {
  const { ctx, S, P } = h, V = (x, y, z) => new THREE9.Vector3(x, y, z), t = { x: 0, y: 0, z: 0, yaw: 0 }, E = new THREE9.Matrix4(), B = new THREE9.Matrix4(), A = new THREE9.Matrix4(), q = new THREE9.Quaternion(), e = new THREE9.Euler(0, 0, 0, "YXZ"), p = V(), s1 = V(1, 1, 1), n = { a: 0, b: 0, tie: 0, label: 0 };
  let M = null, base = {}, ver = {}, sea = null, mineM = null, foldM = null, next = 20, tag = 0, tick = 0, told = false, toldF = false, toldT = false, look = 0;
  const stored = () => S.run.stored || [], rose = () => h.f.rose || [], lies = (s) => !s.gone;
  const api = {
    state: "lie",
    count: 0,
    water: 0,
    places: 24,
    mine: false,
    slides: 0,
    slabAt,
    async init() {
      const m24 = slabAt(23, {});
      h.add({ id: "morgue.24", pos: h.fix(m24.x, m24.y + 0.25, m24.z), radius: 1.9, label: () => api.mine ? "Lift the sheet on 24" : "Look at 24", hold: 0.8, when: () => !P.carry && inHouse(P.x, P.z), use() {
        h.snd("sheet", m24.x, m24.y + 0.3, m24.z, { gain: 0.6 });
        if (!api.mine) h.note(S.run.deaths ? "24. Nobody, now" : "24. Nobody. The sheet is laid ready");
        else {
          h.note("boots your size, and the hem of a yellow coat. You put it back");
          if (!h.f.saw24) {
            h.f.saw24 = true;
            h.log("There is somebody on 24 now. My size of boot. I did not lift the sheet any further.");
          }
          ctx.sys.player?.scare?.(30);
        }
        h.bus.emit("morgue:24", { mine: api.mine });
      } });
      h.add({ id: "morgue.tags", pos: h.fix(HOUSE.x0 + 0.9 + 3, BY + 0.74, HOUSE.z0 + 2), radius: 1.9, label: "Read an old tag", hold: 0.3, when: () => !P.carry && inHouse(P.x, P.z), use() {
        h.snd("tick", P.x, BY + 0.8, P.z, { gain: 0.3 });
        h.note(TAGS[tag++ % TAGS.length]);
      } });
      h.bus.on("step", () => {
        if (api.water > 0.2 && inHouse(P.x, P.z)) h.snd("step_water", P.x, P.y, P.z, { gain: 0.5 });
      });
      if (ctx.renderer) {
        sea = new THREE9.Mesh(new THREE9.PlaneGeometry(9.5, 6.75, 20, 14), new THREE9.MeshStandardMaterial({ name: "boathouse water", color: 659984, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.84 }));
        sea.geometry.rotateX(-Math.PI / 2);
        sea.position.set(BX, BY, BZ);
        sea.visible = false;
        sea.receiveShadow = true;
        sea.name = "boathouse water";
        ctx.scene.add(sea);
      }
    },
    reset() {
      const k = h.night;
      api.state = "lie";
      api.count = 0;
      api.water = k === 3 && S.clock.h > 3 ? 1 : 0;
      api.slides = 0;
      next = 14 + ctx.rng() * 20;
      told = toldF = toldT = false;
      look = 0;
      ver = {};
      judge();
    },
    fixed(dt) {
      if (++tick % 6) return;
      dt *= 6;
      const k = h.night, c = S.clock.h, night = S.mode === "night";
      const up = k === 3 && night && c > 2.3 ? 1 : 0;
      if (api.water !== up) api.water += C2(up - api.water, -dt / 30, dt / 40);
      judge();
      const inside = inHouse(P.x, P.z);
      if (night && k > 1 && !inside && h.dist(BX, BZ) < 10 && stored().some(lies) && (next -= dt) < 0) {
        next = 24 + ctx.rng() * 34;
        api.slides++;
        h.snd("sheet", BX + ctx.rng() * 3 - 1.5, BY + 0.8, BZ - 1, { gain: 0.8, rate: 0.7, ref: 4 });
        if (api.slides < 3) h.note("cloth, sliding, in the boathouse");
        ctx.sys.player?.scare?.(7);
      }
      if (!inside || !night) return;
      if (api.state === "breathe" && !told && stored()[0]) {
        slabAt(stored()[0].slab, t);
        if (Math.hypot(P.x - t.x, P.z - t.z) < 2.4 && (look += dt) > 2.2) {
          told = true;
          h.snd("wind_gap", t.x, t.y + 0.5, t.z - 0.9, { gain: 0.5, loop: false });
          h.note("it is only the draught");
          h.bus.emit("morgue:draught", {});
        }
      }
      if (api.state === "float" && api.water > 0.5 && !toldF) {
        toldF = true;
        h.note("the sea has been in. It has put them together in the corner");
        h.log("The sea got into the boathouse. It floated the first ones off their boards and put them together in one corner, like people round a fire.");
      }
      if (api.state === "turned" && !toldT) {
        toldT = true;
        h.note("you did not leave them like that");
        h.log("I lay them with their feet to the room. Tonight every one of them had turned to face the door.");
        ctx.sys.player?.scare?.(18);
        h.bus.emit("morgue:turned", {});
      }
    },
    update(dt) {
      if (!ctx.renderer) return;
      const near = h.eyeDist(BX, BZ) < 42;
      if (sea) {
        sea.visible = near && api.water > 0.02;
        if (sea.visible) sea.position.y = level(ctx.time.now);
      }
      if (!M) find();
      if (mineM) mineM.visible = near && api.mine;
      if (foldM) {
        foldM.visible = near && api.state === "gone";
        if (foldM.visible && foldM.count !== Math.min(24, rose().length)) folds();
      }
      if (M && near && api.state !== "lie" && api.state !== "gone") pose(ctx.time.now);
      void dt;
    },
    snapshot: () => ({ water: api.water }),
    restore(o) {
      api.water = o.water || 0;
      judge();
    }
  };
  const level = (now) => BY + 0.06 + api.water * (DEEP2 + 0.012 * Math.sin(now * 1.1));
  const floats = (s) => (s.slab < 6 || s.slab > 11) && s.night < 3;
  function judge() {
    const k = h.night, a = stored(), lie = a.filter(lies).length, day = S.morgue?.dawn || S.mode === "dawn";
    api.mine = S.run.deaths > 0 && !a.some((s) => s.slab === 23 && !s.gone) && !(k === 5 && rose().length);
    api.state = day ? "lie" : k === 5 ? rose().length ? "gone" : lie ? "stand" : "lie" : k === 4 && lie ? "turned" : k === 3 && api.water > 0 && a.some((s) => lies(s) && floats(s)) ? "float" : k === 2 && a[0] && !a[0].gone ? "breathe" : "lie";
    api.count = api.state === "breathe" ? 1 : api.state === "float" ? a.filter((s) => lies(s) && floats(s)).length : api.state === "gone" ? rose().length : api.state === "lie" ? 0 : lie;
  }
  function find() {
    const o = {};
    for (const c of ctx.scene.children) if (c.isInstancedMesh) {
      for (const k in NAME) if (c.name === NAME[k]) o[k] = c;
    }
    if (!o.a) return;
    M = o;
    const g = o.a, m24 = slabAt(23, {});
    mineM = new THREE9.Mesh(g.geometry, g.material);
    mineM.position.set(m24.x, m24.y, m24.z);
    mineM.rotation.y = -m24.yaw;
    mineM.castShadow = mineM.receiveShadow = true;
    mineM.visible = false;
    mineM.name = "place 24";
    ctx.scene.add(mineM);
    if (o.folded) {
      foldM = new THREE9.InstancedMesh(o.folded.geometry, o.folded.material, 24);
      foldM.count = 0;
      foldM.castShadow = foldM.receiveShadow = true;
      foldM.frustumCulled = false;
      foldM.visible = false;
      foldM.name = "sheets left folded";
      ctx.scene.add(foldM);
    }
  }
  function folds() {
    const r = rose();
    let i = 0;
    for (const k of r) {
      if (i >= 24) break;
      slabAt(k.slab, t);
      foldM.setMatrixAt(i++, B.compose(p.set(t.x + 0.02, t.y, t.z), q.setFromEuler(e.set(0, -t.yaw + Math.sin(k.slab * 7) * 0.1, 0)), s1));
    }
    foldM.count = i;
    foldM.instanceMatrix.needsUpdate = true;
  }
  function pose(now) {
    for (const k of KINDS2) {
      const m = M[k];
      if (m && ver[k] !== m.instanceMatrix.version) {
        base[k] = base[k] || new Float32Array(m.instanceMatrix.array.length);
        base[k].set(m.instanceMatrix.array);
      }
      n[k] = 0;
    }
    let f = 0;
    const a = stored();
    for (let i = 0; i < a.length; i++) {
      const s = a[i];
      if (s.gone) continue;
      slabAt(s.slab, t);
      const k = (s.n + s.slab) % 2 ? "a" : "b";
      effect(s, i, now, floats(s) ? f++ : 0);
      put(k);
      if (s.tied) put("tie");
      if (s.logged && s.n) put("label");
    }
    for (const k of KINDS2) if (M[k]) {
      M[k].instanceMatrix.needsUpdate = true;
      ver[k] = M[k].instanceMatrix.version;
    }
  }
  function put(k) {
    const m = M[k], i = n[k]++;
    if (!m || i >= 24 || !base[k]) return;
    B.fromArray(base[k], i * 16).premultiply(E);
    B.toArray(m.instanceMatrix.array, i * 16);
  }
  function about(dx, dy, dz, rx, ry, rz, sy = 1) {
    E.compose(p.set(t.x + dx, t.y + dy, t.z + dz), q.setFromEuler(e.set(rx, ry, rz)), s1.set(1, sy, 1));
    s1.set(1, 1, 1);
    E.multiply(A.makeTranslation(-t.x, -t.y, -t.z));
  }
  function effect(s, i, now, f) {
    E.identity();
    const st = api.state;
    if (st === "breathe") {
      if (i === 0) about(0, 0, 0, 0, 0, 0, 1 + 0.1 * Math.pow(0.5 + 0.5 * Math.sin(now * 1.35), 1.5));
    } else if (st === "float") {
      if (!floats(s)) return;
      const w = api.water, k = w * w * (3 - 2 * w), x = HOUSE.x1 - 0.62 - f % 4 * 0.66 + 0.05 * Math.sin(now * 0.31 + f), z = HOUSE.z1 - 1.25 - Math.floor(f / 4) * 1.55 + 0.05 * Math.cos(now * 0.27 + f * 2), y = Math.max(t.y, level(now) - 0.1);
      about((x - t.x) * k, (y - t.y) * k + 0.018 * Math.sin(now * 1.1 + f * 1.7) * k, (z - t.z) * k, 0.02 * Math.sin(now * 0.9 + f) * k, (Math.sin(f * 5.1) * 0.28 + 0.04 * Math.sin(now * 0.2 + f)) * k, 0.03 * Math.sin(now * 0.8 + f * 2) * k);
    } else if (st === "turned") {
      const to = Math.atan2(DOOR[0] - t.x, -(DOOR[1] - t.z)), mid = s.slab < 18 ? Math.PI : t.yaw, room = s.slab < 12 ? 0.4 : s.slab < 18 ? 0.85 : 0.35, yaw = mid + C2(wrap(to - mid), -room, room);
      about(0, 0, s.slab < 12 ? 0.05 : 0, 0, -(yaw - t.yaw), 0);
    } else if (st === "stand") {
      const row = s.slab < 12, x = row ? s.slab > 5 ? 0.74 : 0 : 0, z = row ? 1.5 : 0;
      about(x, BY - t.y + 0.99, z, Math.PI / 2 - 0.03 + 0.02 * Math.sin(now * 0.5 + i * 2), Math.sin(i * 3.7) * 0.18, 0.012 * Math.sin(now * 0.37 + i));
    }
  }
  return api;
}

// js/world/secrets.js
var MAKE = { throat: create, pools: create2, dock: create3, rock: create4, home: create5, yard: create6, land: create7, morgue: create8 };
function create9(ctx) {
  const S = ctx.state, P = S.player, T = ctx.THREE, v = new T.Vector3(), parts = {}, list = [];
  let ride = null;
  const h = {
    ctx,
    S,
    P,
    T,
    bus: ctx.bus,
    draw: !!ctx.renderer,
    add: makeSpots(ctx).add,
    get night() {
      return S.run.night;
    },
    get f() {
      return S.run.flags;
    },
    get on() {
      return S.mode === "night" || S.mode === "opening" || S.mode === "dawn";
    },
    at: (names, x, y, z, sys = "places") => anchorPos(ctx, sys, names, x, y, z),
    fix: (x, y, z) => (o) => o.set(x, y, z),
    snd(n, x, y, z, o) {
      return ctx.sys.audio?.play?.(n, { ...x === void 0 ? {} : { pos: new T.Vector3(x, y, z) }, ...o });
    },
    note: (text) => ctx.bus.emit("sound:key", { text }),
    log: (t) => {
      (S.run.log ||= []).push(t);
    },
    page: (text) => ctx.sys.ui?.open?.("page", { text }),
    dist: (x, z) => Math.hypot(P.x - x, P.z - z),
    eyeDist: (x, z) => Math.hypot(ctx.camera.position.x - x, ctx.camera.position.z - z),
    beam: (x, y, z, r = 1) => ctx.sys.lamp?.beamHits?.(v.set(x, y, z), r) ?? 0,
    // does the flashlight fall on this spot? cos = how wide a cone counts
    flash(x, y, z, range = 9, cos = 0.93) {
      if (!P.flash || P.battery <= 0) return false;
      const dx = x - P.x, dy = y - P.y - (P.crouch ? 1 : 1.55), dz = z - P.z, d = Math.hypot(dx, dy, dz);
      if (d > range) return false;
      const c = Math.cos(P.pitch);
      return dx * Math.sin(P.yaw) * c + dy * Math.sin(P.pitch) - dz * Math.cos(P.yaw) * c > d * cos;
    },
    climb(o) {
      let L = 0;
      const a = o.pts, len = [0];
      for (let i = 1; i < a.length; i++) len.push(L += Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1], a[i][2] - a[i - 1][2]));
      ride = { ...o, len, L, t: 0, beat: 0 };
      ctx.sys.player?.freeze?.(true, { look: true });
      if (o.yaw !== void 0) {
        P.yaw = o.yaw;
      }
    },
    get climbing() {
      return !!ride;
    },
    mesh(geo, mat, parent) {
      const m = new T.Mesh(geo, mat);
      m.castShadow = m.receiveShadow = true;
      (parent || ctx.scene).add(m);
      return m;
    }
  };
  const api = {
    h,
    climb: h.climb,
    get climbing() {
      return !!ride;
    },
    get ride() {
      return ride;
    },
    async init() {
      if (ctx.renderer) try {
        cutGround(ctx);
      } catch (e) {
        ctx.errors.push("secrets cut: " + e.message);
      }
      for (const k in MAKE) {
        const p = MAKE[k](h);
        parts[k] = api[k] = p;
        list.push(p);
        try {
          await p.init?.();
        } catch (e) {
          ctx.errors.push("secrets " + k + ": " + (e.stack || e));
        }
      }
    },
    reset() {
      ride = null;
      for (const p of list) p.reset?.();
    },
    fixed(dt) {
      if (ride) {
        const r = ride;
        r.t += dt;
        const u = Math.min(1, r.t / r.s), d = u * r.L;
        let i = 1;
        while (i < r.len.length - 1 && r.len[i] < d) i++;
        const a = r.pts[i - 1], b = r.pts[i], k = (d - r.len[i - 1]) / Math.max(1e-6, r.len[i] - r.len[i - 1]);
        ctx.sys.player?.teleport?.(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
        if (r.sound && (r.beat -= dt) <= 0) {
          r.beat = r.every || 0.55;
          h.snd(r.sound, P.x, P.y + 1, P.z, { gain: r.gain ?? 0.5 });
        }
        r.tick?.(u);
        if (P.hp <= 0 || P.caught > 0) {
          ride = null;
          ctx.sys.player?.freeze?.(false);
        } else if (u >= 1) {
          ride = null;
          if (!r.hold) ctx.sys.player?.freeze?.(false);
          r.done?.();
        }
      }
      for (let i = 0; i < list.length; i++) list[i].fixed?.(dt);
    },
    update(dt) {
      for (let i = 0; i < list.length; i++) list[i].update?.(dt);
    },
    snapshot() {
      const o = {};
      for (const k in parts) {
        const s = parts[k].snapshot?.();
        if (s !== void 0) o[k] = s;
      }
      return o;
    },
    restore(o) {
      if (o) {
        for (const k in parts) if (o[k] !== void 0) parts[k].restore?.(o[k]);
      }
    }
  };
  return api;
}
export {
  create9 as default
};
