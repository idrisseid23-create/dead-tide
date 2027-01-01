import {
  FOG,
  FOG_GLSL,
  adoptMaterials,
  fogBetween,
  patchChunks
} from "../core/part-VD4CFG3I.js";
import "../core/part-M3WFDSJA.js";

// js/render/renderer.js
import * as THREE3 from "three";

// js/render/thin.js
import * as THREE from "three";
var E = /* @__PURE__ */ Symbol("thin");
var G = /* @__PURE__ */ Symbol("levels");
var ERR = [6e-3, 0.02, 0.06, 0.18, 0.5];
var MIN = 260;
var LOOK = { low: { tol: 42e-4, tiny: 24e-4, reach: 17, man: 4e-3 }, medium: { tol: 21e-4, tiny: 13e-4, reach: 22, man: 0 }, high: { tol: 11e-4, tiny: 7e-4, reach: 28, man: 0 } };
var OWN = /^(sea|sea_strip|sand|grass|flood|sky|glow|rain|liner)/;
function makeThin(ctx) {
  const eye = new THREE.Vector3(), sph = new THREE.Sphere(), v = new THREE.Vector3(), used = [], jobs = [];
  let nUsed = 0, L = LOOK.medium, fogCut = 1e9, worker = null, waiting = /* @__PURE__ */ new Map(), seq = 0, count = 0, tick = 0, noWorker = false, meshes = 0;
  const api = { on: true, hidden: 0, cheap: 0, squeeze: 1, coarse: 1 }, was = new THREE.Vector3(), dir = new THREE.Vector3(), dir0 = new THREE.Vector3();
  function scaleOf(m) {
    const e = m.matrixWorld.elements;
    return Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10]));
  }
  function wants(m, g) {
    const p = g.attributes.position;
    return g.index && p && g.index.count / 3 >= MIN && !(g.groups?.length > 1) && g.drawRange.count === Infinity && g.drawRange.start === 0 && !g.isInstancedBufferGeometry && p.usage !== THREE.DynamicDrawUsage && p.array;
  }
  function ask(m, g) {
    m.updateWorldMatrix(true, false);
    const s = m.isSkinnedMesh ? 1 : scaleOf(m), p = g.attributes.position, n = p.count, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = p.getX(i) * s;
      pos[i * 3 + 1] = p.getY(i) * s;
      pos[i * 3 + 2] = p.getZ(i) * s;
    }
    const r = g[G] = { g, levels: null, src: g.index.count / 3 }, d = { id: ++seq, pos, idx: Uint32Array.from(g.index.array), errs: m.isSkinnedMesh ? [3e-3, 8e-3, 0.02, 0.06, 0.18] : m.userData.castThin ? [0.07, 0.2] : ERR };
    r.errs = d.errs;
    waiting.set(d.id, r);
    if (!noWorker && !worker) try {
      worker = new Worker(new URL("./thin-work.js", import.meta.url), { type: "module" });
      worker.onmessage = (e) => {
        const q = waiting.get(e.data.id);
        waiting.delete(e.data.id);
        if (q) take(q, e.data.levels);
      };
      worker.onerror = () => {
        noWorker = true;
        worker = null;
        for (const [id, q] of waiting) jobs.push({ id, q });
        waiting.clear();
      };
    } catch {
      noWorker = true;
    }
    if (worker) worker.postMessage(d, [d.pos.buffer, d.idx.buffer]);
    else {
      waiting.delete(d.id);
      jobs.push({ q: r, m, d });
    }
  }
  function slice() {
    const j = jobs.shift();
    if (!j) return;
    const q = j.q;
    if (!j.d) {
      q.g[G] = void 0;
      return;
    }
    api.busy = true;
    import("./thin-work.js").then((w) => w.thinOut(j.d)).then((l) => {
      take(q, l);
      api.busy = false;
    }, () => {
      q.levels = [];
      api.busy = false;
    });
  }
  function take(q, lists) {
    const g = q.g;
    q.levels = lists.map((a) => {
      if (!a) return null;
      const c = new THREE.BufferGeometry();
      for (const k in g.attributes) c.setAttribute(k, g.attributes[k]);
      c.morphAttributes = g.morphAttributes;
      c.morphTargetsRelative = g.morphTargetsRelative;
      c.setIndex(new THREE.BufferAttribute(a, 1));
      c.boundingSphere = g.boundingSphere;
      c.boundingBox = g.boundingBox;
      c.name = g.name;
      return c;
    });
    count++;
    g.addEventListener("dispose", () => {
      for (const c of q.levels) if (c) {
        c.attributes = {};
        c.dispose();
      }
    });
  }
  const pick = (q, err) => {
    let best = q.g;
    if (q.levels) {
      for (let i = 0; i < q.levels.length && q.errs[i] <= err; i++) if (q.levels[i]) best = q.levels[i];
    }
    return best;
  };
  const ghost = (t) => t.colorWrite === false && t.depthWrite === false;
  const gate = function(f) {
    return f.cast ? f.intersectsObject(this) : see(this, f);
  };
  const wide = function(f) {
    return f.cast ? f.intersectsObject(this) : !ghost(this.material);
  };
  function visit(m) {
    if (!m.isMesh || m.isInstancedMesh || m.isBatchedMesh) return;
    let e = m[E];
    const g = m.geometry;
    if (e) {
      if (e.g !== g && !e.off) {
        e.g = g;
        enlist(m, e);
      }
      return;
    }
    const t = Array.isArray(m.material) ? m.material[0] : m.material;
    if (!t) return;
    if (!m.frustumCulled && !m.isSkinnedMesh) return;
    if (OWN.test(m.name) || m.userData.thin === false || Object.hasOwn(m, "intersectsFrustum")) {
      m[E] = { off: true };
      return;
    }
    let top = m;
    while (top.parent && top.parent !== ctx.scene) top = top.parent;
    if (top === ctx.camera) {
      m[E] = { off: true };
      return;
    }
    e = m[E] = { g, box: new THREE.Box3(), x: NaN, y: 0, z: 0, k: 0, tower: top.name === "tower", shine: !!t.transparent || t.isShaderMaterial || t.isMeshBasicMaterial || t.emissive && t.emissiveIntensity > 0 && t.emissive.r + t.emissive.g + t.emissive.b > 0 || /glow/.test(t.name), castOnly: !!m.userData.castThin, fix: !m.frustumCulled, eye: m.isSkinnedMesh && /eye/.test(t.name) };
    meshes++;
    if (e.fix) {
      m.frustumCulled = true;
      m.intersectsFrustum = wide;
    } else m.intersectsFrustum = gate;
    enlist(m, e);
  }
  function enlist(m, e) {
    const g = m.geometry;
    if (!g[G]) {
      if (wants(m, g)) ask(m, g);
      else if (!Object.hasOwn(g, G)) g[G] = { g, levels: [], errs: ERR, src: (g.index?.count ?? 0) / 3 };
    }
    e.q = g[G];
    e.x = NaN;
  }
  function place(m, e) {
    const t = m.matrixWorld.elements, k = t[0] + t[5] * 1.7 + t[8] * 2.3 + t[10] * 3.1;
    if (t[12] === e.x && t[13] === e.y && t[14] === e.z && k === e.k) return;
    e.x = t[12];
    e.y = t[13];
    e.z = t[14];
    e.k = k;
    const g = e.g;
    if (!m.isSkinnedMesh) {
      if (!g.boundingBox) g.computeBoundingBox();
      e.box.copy(g.boundingBox).applyMatrix4(m.matrixWorld);
    }
    if (!g.boundingSphere) g.computeBoundingSphere();
  }
  function size(m, e) {
    const b = m.boundingSphere ?? e.g.boundingSphere;
    sph.copy(b).applyMatrix4(m.matrixWorld);
    return sph;
  }
  const swap = (m, e, g) => {
    if (m.geometry !== g) {
      if (!e.used) {
        e.used = true;
        used[nUsed++] = m;
      }
      m.geometry = g;
    }
  };
  function see(m, f) {
    const e = m[E];
    if (m.userData.shadowOnly || ghost(m.material)) return false;
    if (!api.on) return f.intersectsObject(m);
    place(m, e);
    const s = size(m, e);
    if (!f.intersectsSphere(s)) return false;
    const box = !m.isSkinnedMesh;
    if (box && !f.intersectsBox(e.box)) return false;
    const d = box ? e.box.distanceToPoint(eye) : Math.max(0, s.center.distanceTo(eye) - s.radius);
    if (!e.shine) {
      if ((e.eye ? 0.02 : s.radius) < d * L.tiny * api.squeeze) {
        api.hidden++;
        return false;
      }
      if (d > fogCut && fogBetween(eye.y, s.center.y, d) < 15e-4) {
        api.hidden++;
        return false;
      }
    }
    if (!e.castOnly && e.q.levels?.length) {
      const g = pick(e.q, (m.isSkinnedMesh ? Math.max(L.man, d * L.tol * 0.55) : d * L.tol) * api.coarse);
      if (!g.index.count) {
        api.hidden++;
        return false;
      }
      if (g !== e.g) api.cheap++;
      swap(m, e, g);
    }
    return true;
  }
  class CastFrustum extends THREE.Frustum {
    constructor(light, kind) {
      super();
      this.cast = true;
      this.light = light;
      this.kind = kind;
    }
    intersectsObject(m) {
      const e = m[E];
      if (!api.on || !e || e.off) return super.intersectsObject(m);
      const kind = this.kind, sea = kind === "beam" && ctx.sys.lights.beamInfo.mode === "sea";
      if (sea && e.tower) return false;
      place(m, e);
      const s = size(m, e);
      if (!this.intersectsSphere(s)) return false;
      const box = !m.isSkinnedMesh;
      if (box && !this.intersectsBox(e.box)) return false;
      let err = 0.05;
      if (kind === "flash") {
        v.setFromMatrixPosition(this.light.matrixWorld);
        const d = box ? e.box.distanceToPoint(v) : Math.max(0, v.distanceTo(s.center) - s.radius);
        if (d > L.reach / Math.min(1.7, Math.sqrt(api.squeeze)) || e.eye || s.radius < d * 0.012 * Math.min(2.5, api.squeeze)) return false;
        err = m.isSkinnedMesh && !e.fix ? 8e-3 + d * 5e-3 : 3e-3 + d * 35e-4;
      } else if (kind === "moon") {
        if (s.radius < 0.14) return false;
        err = 0.07;
      } else {
        if (s.radius < 0.05) return false;
        err = sea ? 0.035 : 0.02;
      }
      if (e.q.levels?.length) {
        const g = pick(e.q, e.castOnly ? Math.max(0.07, err) : err);
        if (!g.index.count) return false;
        swap(m, e, g);
      }
      return true;
    }
  }
  const visitAll = () => ctx.scene.traverse(visit);
  return Object.assign(api, {
    wrap(light, kind) {
      const f = new CastFrustum(light, kind);
      f.copy(light.shadow._frustum);
      light.shadow._frustum = f;
    },
    scan: visitAll,
    begin(cam) {
      L = LOOK[ctx.quality.name] ?? LOOK.medium;
      if (tick++ % 24 === 0) visitAll();
      if (jobs.length && !api.busy) slice();
      eye.setFromMatrixPosition(cam.matrixWorld);
      nUsed = 0;
      api.hidden = api.cheap = 0;
      const W = ctx.state.weather;
      fogCut = (W.fog || 0) > 0.25 ? 12 : 1e9;
    },
    // after the scene is drawn: did it fit? The four full-screen passes still come
    fit(calls, tris) {
      const q = ctx.quality, over = calls + 4 > q.calls * 0.97, heavy = tris > q.tris * 0.9;
      eye.setFromMatrixPosition(ctx.camera.matrixWorld);
      ctx.camera.getWorldDirection(dir);
      const moved = was.distanceToSquared(eye) > 0.04 || dir.dot(dir0) < 0.999;
      if (moved) {
        was.copy(eye);
        dir0.copy(dir);
      }
      if (over) api.squeeze = Math.min(9, api.squeeze * (1 + Math.min(0.5, (calls + 4) / q.calls - 0.9)));
      else if (moved && api.squeeze > 1 && calls < q.calls * 0.86) api.squeeze = Math.max(1, api.squeeze * 0.985);
      if (heavy) api.coarse = Math.min(4, api.coarse * 1.15);
      else if (moved && api.coarse > 1 && tris < q.tris * 0.8) api.coarse = Math.max(1, api.coarse * 0.985);
    },
    end() {
      for (let i = 0; i < nUsed; i++) {
        const m = used[i], e = m[E];
        m.geometry = e.g;
        e.used = false;
        used[i] = null;
      }
      nUsed = 0;
    },
    async idle(ms = 6e4) {
      visitAll();
      const t = performance.now();
      while ((waiting.size || jobs.length || api.busy) && performance.now() - t < ms) {
        if (jobs.length && !api.busy) slice();
        await new Promise((r) => setTimeout(r, 20));
      }
      return !waiting.size && !jobs.length;
    },
    stats: () => ({ meshes, made: count, waiting: waiting.size + jobs.length, worker: !!worker, hidden: api.hidden, cheap: api.cheap })
  });
}

// js/render/tex-fit.js
var SOFT = /^(cloth|fabric|oilcloth|brass|mud|ship|skin_glove|oilskin|wood|stripe)_nrm$/;
function createTexFit(ctx) {
  const all = /* @__PURE__ */ new Map(), wait = /* @__PURE__ */ new Set(), seen = /* @__PURE__ */ new WeakSet(), cache = /* @__PURE__ */ new Map();
  const side = (e) => {
    const q = ctx.quality.name, m = Math.max(e.w, e.h), n = e.name;
    if (q === "high" || m <= 512) return m;
    if (q === "medium") return /_orm$/.test(n) || SOFT.test(n) ? 512 : /^(skin_|tower_macro)/.test(n) ? 1024 : m;
    return /^(tower_lm|tower_atlas$|held_col)/.test(n) ? m / 2 : /^(skin_\w+_col|tower_macro)/.test(n) ? 1024 : m / 2 > 1024 ? 1024 : m / 2;
  };
  async function half(im, w, h, flip) {
    return createImageBitmap(im, { resizeWidth: w, resizeHeight: h, resizeQuality: "high", premultiplyAlpha: "none", colorSpaceConversion: "none", imageOrientation: flip ? "flipY" : "none" });
  }
  function put(e, im, s) {
    if (e.now === s && e.source.data === im) return;
    const old = e.source.data;
    for (const t of e.texs) t.dispose();
    e.source.data = im;
    for (const t of e.texs) t.needsUpdate = true;
    e.now = s;
    if (old !== e.full && old !== im) old?.close?.();
  }
  async function fit(e) {
    const m = Math.max(e.w, e.h), s = Math.min(m, side(e));
    if (s === e.want) return;
    e.want = s;
    if (s === m) return put(e, e.full, m);
    try {
      const k = s / m, im = await half(e.full, Math.round(e.w * k), Math.round(e.h * k), [...e.texs][0].flipY);
      if (e.want === s) put(e, im, s);
      else im.close?.();
    } catch {
      if (e.want === s) e.want = e.now;
    }
  }
  function take(t) {
    const im = t.image;
    if (!im) {
      wait.add(t);
      return;
    }
    wait.delete(t);
    let e = all.get(t.source);
    if (!e) {
      if (t.userData.shrunk || !(im instanceof HTMLImageElement || im instanceof ImageBitmap)) return;
      const m = Math.max(im.width, im.height);
      all.set(t.source, e = { source: t.source, full: im, w: im.width, h: im.height, name: t.name || "", now: m, want: m, texs: /* @__PURE__ */ new Set() });
    }
    e.texs.add(t);
    fit(e);
  }
  function meet(t) {
    if (!t?.isTexture || t.isRenderTargetTexture || t.isDataTexture || t.isCubeTexture || t.isDataArrayTexture || seen.has(t)) return;
    seen.add(t);
    take(t);
  }
  const mats = /* @__PURE__ */ new WeakSet(), look = (m) => {
    if (!m || mats.has(m)) return;
    mats.add(m);
    for (const k in m) if (m[k]?.isTexture) meet(m[k]);
    if (m.uniforms) for (const k in m.uniforms) {
      const v = m.uniforms[k]?.value;
      if (v?.isTexture) meet(v);
      else if (Array.isArray(v)) {
        for (const x of v) if (x?.isTexture) meet(x);
      }
    }
  };
  const early = () => {
    for (const t of wait) if (t.image) take(t);
  };
  ctx.bus.on("load", () => {
    if (ctx.ready) api.scan();
    else early();
  });
  ctx.bus.on("night:start", () => api.scan());
  const api = {
    scan() {
      ctx.scene.traverse((o) => {
        const m = o.material;
        if (m) {
          if (Array.isArray(m)) for (const x of m) look(x);
          else look(m);
        }
      });
      early();
    },
    refit() {
      for (const e of all.values()) fit(e);
    },
    stats() {
      let n = 0, s = 0;
      for (const e of all.values()) {
        const k = e.now / Math.max(e.w, e.h);
        if (k < 1) {
          n++;
          s += e.w * e.h * (1 - k * k) * 4 * 4 / 3 / 1048576;
        }
      }
      return { pictures: all.size, smaller: n, savedMB: Math.round(s) };
    }
  };
  return api;
}

// js/render/render-shaders.js
import * as THREE2 from "three";
var VERT = (
  /* glsl */
  `out vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`
);
var pass = (fragmentShader, uniforms, defines = {}) => new THREE2.ShaderMaterial({ glslVersion: THREE2.GLSL3, vertexShader: VERT, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
var V2 = () => new THREE2.Vector2();
var V3 = () => new THREE2.Vector3();
var V4 = () => new THREE2.Vector4();
var M4 = () => new THREE2.Matrix4();
var u = (value) => ({ value });
var RAY = (
  /* glsl */
  `
uniform vec3 camPos, camF, camR, camU; uniform vec2 tanFov, nearFar, uvScale, uvMax; uniform sampler2D tDepth;
vec3 rayOf(vec2 uv) { vec2 n = uv * 2. - 1.; return camF + camR * (n.x * tanFov.x) + camU * (n.y * tanFov.y); }
float rawDepth(vec2 uv) { return texture(tDepth, min(uv * uvScale, uvMax)).r; }
float viewZ(float d) { return nearFar.x * nearFar.y / (nearFar.y - d * (nearFar.y - nearFar.x)); }
`
);
var camUniforms = () => ({ camPos: u(V3()), camF: u(V3()), camR: u(V3()), camU: u(V3()), tanFov: u(V2()), nearFar: u(V2()), uvScale: u(V2()), uvMax: u(V2()), tDepth: u(null) });
var makeVolume = (cam, { ao = 6, wisps = 5 } = {}) => pass(
  /* glsl */
  `
precision highp sampler3D; precision highp sampler2DShadow;
in vec2 vUv; out vec4 outColor;
${RAY}
${FOG_GLSL}
uniform sampler2D tHist; uniform sampler3D tNoise; uniform sampler2DShadow beamMap, flashMap;
uniform mat4 beamMatrix, flashMatrix, prevVP;
uniform vec4 beamPos, beamDir, flashPos, flashDir;   // w: cos of the outer edge (pos), cos of the inner edge (dir)
uniform vec3 beamCol, flashCol, fogCol, wind; uniform vec4 beamShape; // start, strip half width, soft edge, near plane
uniform vec3 beamRight; uniform vec4 haloPos[4]; uniform vec3 haloCol[4];
uniform vec4 opts;      // steps, blend with the past, rain, frame jitter
uniform vec2 texel; uniform float fall, clearAir;       // rain scroll; metres around the eye that are indoors, so nearly free of fog

float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
// Mostly forwards, a little to every side: what sea fog does.
float phase(float c) { const float g = .62; return mix(.0796, (1. - g * g) * .0796 / pow(1. + g * g - 2. * g * c, 1.5), .72); }
// Drifting thick and thin patches, plus falling streaks when it rains.
float density(vec3 p, float t) {
  float n = texture(tNoise, p * .035 + wind).r * .62 + texture(tNoise, p * .13 + wind * 2.7).r * .38;
  float d = dtFogAt(p.y) * clamp(n * 4.4 - 1.25, .12, 3.);
  if (opts.z > .01) { float s = texture(tNoise, vec3(p.x * 2.3 + p.y * .11, p.y * .07 + fall, p.z * 2.3)).r * .6 + .4 * texture(tNoise, vec3(p.z * .9, p.y * .05 + fall * .8, p.x * .9)).r; d += opts.z * .016 * smoothstep(.42, .8, s); }
  return t < clearAir ? min(d, .0035) : d;
}
// Where a ray is inside a cone. Returns (from, to); nothing when from >= to.
vec2 coneHit(vec3 o, vec3 v, vec3 a, vec3 d, float c2) {
  vec3 co = o - a; float dv = dot(d, v), dc = dot(d, co), A = dv * dv - c2, B = dv * dc - dot(co, v) * c2, C = dc * dc - dot(co, co) * c2, D = B * B - A * C;
  if (D < 0.) return vec2(1., 0.);
  if (abs(A) < 1e-6) A = A < 0. ? -1e-6 : 1e-6;
  float q = sqrt(D), r0 = (-B - q) / A, r1 = (-B + q) / A; if (r0 > r1) { float t = r0; r0 = r1; r1 = t; }
  if (A < 0.) return dc + dv * (.5 * (r0 + r1)) > 0. ? vec2(r0, r1) : vec2(1., 0.);
  return dv > 0. ? vec2(r1, 1e5) : vec2(-1e5, r0);
}
float lit(sampler2DShadow map, mat4 m, vec3 p) {
  vec4 c = m * vec4(p, 1.); c.xyz /= c.w;
  if (c.z > 1. || c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1.) return 1.;
  return texture(map, c.xyz);
}
// Ambient shade from depth alone: darkens where things touch, so nothing floats.
float shade(vec3 ray, float z, float j) {
#if AO > 0
  if (z > 45.) return 1.;
  vec3 p = ray * z;
  vec2 e = 1.5 * texel;
  float zl = viewZ(rawDepth(vUv - vec2(e.x, 0.))), zr = viewZ(rawDepth(vUv + vec2(e.x, 0.))), zd = viewZ(rawDepth(vUv - vec2(0., e.y))), zu = viewZ(rawDepth(vUv + vec2(0., e.y)));
  vec3 dx = abs(zr - z) < abs(z - zl) ? rayOf(vUv + vec2(e.x, 0.)) * zr - p : p - rayOf(vUv - vec2(e.x, 0.)) * zl;
  vec3 dy = abs(zu - z) < abs(z - zd) ? rayOf(vUv + vec2(0., e.y)) * zu - p : p - rayOf(vUv - vec2(0., e.y)) * zd;
  vec3 n = normalize(cross(dx, dy));
  float R = .42, occ = 0., px = R / (z * tanFov.y * 2.); px = min(px, .22);
  for (int i = 0; i < AO; i++) {
    float f = (float(i) + j) / float(AO), a = (float(i) + j) * 2.39996 + j * 6.283, r = px * sqrt(f);
    vec2 uv = vUv + vec2(cos(a) * tanFov.y / tanFov.x, sin(a)) * r; if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) continue;
    vec3 q = rayOf(uv) * viewZ(rawDepth(uv)) - p; float l2 = dot(q, q);
    occ += max(dot(q, n) - .012 * z * .2 - .008, 0.) / (l2 + .004) * sqrt(l2) * smoothstep(R * R * 1.6, 0., l2);
  }
  return mix(clamp(1. - 2.1 * occ / float(AO), .18, 1.), 1., smoothstep(18., 45., z));
#else
  return 1.;
#endif
}
void main() {
  vec3 ray = rayOf(vUv); float k = length(ray); vec3 v = ray / k;
  float d = rawDepth(vUv), z = d >= 1. ? nearFar.y : viewZ(d), far = z * k;
  float j = fract(ign(gl_FragCoord.xy) + opts.w * .61803399);
  vec3 sum = vec3(0.); float wT = 0., w = 1e-5;
  bool beamOn = dot(beamCol, vec3(1.)) > 0., flashOn = dot(flashCol, vec3(1.)) > 0.;
  float nb = flashOn ? ceil(opts.x * .6) : opts.x, nf = beamOn ? ceil(opts.x * .4) : ceil(opts.x * .7);

  if (beamOn) {
    vec2 h = coneHit(camPos, v, beamPos.xyz, beamDir.xyz, beamPos.w * beamPos.w);
    if (beamShape.y > 0.) { // the mirror's strip: also between two upright planes
      float a = dot(v, beamRight), b = dot(camPos - beamPos.xyz, beamRight); if (abs(a) < 1e-5) a = 1e-5;
      float s0 = (-beamShape.y - b) / a, s1 = (beamShape.y - b) / a; h = vec2(max(h.x, min(s0, s1)), min(h.y, max(s0, s1)));
    }
    float t0 = max(h.x, 0.), t1 = min(min(h.y, far), 900.); // the square root below evens the shaft out a little: pure 1/d2 leaves its far end too faint to read
    if (t1 > t0) {
      float len = t1 - t0, bend = clamp((len - 20.) / 80., 0., 1.);  // look along the beam: more steps close by
      for (int i = 0; i < 32; i++) {
        if (float(i) >= nb) break;
        float f = (float(i) + j) / nb, t = t0 + len * mix(f, f * f, bend), dt = len / nb * mix(1., 2. * f, bend);
        vec3 p = camPos + v * t, q = p - beamPos.xyz; float l = length(q), c = dot(q, beamDir.xyz) / l; if (l < beamShape.x) continue;
        float edge = smoothstep(beamPos.w, mix(beamDir.w, 1., .6), c); edge *= .55 + .45 * edge; // softer than on the ground: air at the rim is lit by less of the lens
        if (beamShape.y > 0.) edge *= 1. - smoothstep(beamShape.y - beamShape.z, beamShape.y, abs(dot(q, beamRight)));
        float s = edge / (l * l) * clamp(sqrt(l * .024), .45, 1.3) * phase(-dot(v, beamDir.xyz)) * density(p, t) * lit(beamMap, beamMatrix, p);
        s *= exp(-dtFogDepth(camPos.y, p.y, max(t - clearAir, 0.)) - .55 * dtFogDepth(beamPos.y, p.y, l - beamShape.x)) * dt;
        sum += beamCol * s; float g = s * beamCol.g; wT += t * g; w += g;
      }
    }
  }
  if (flashOn) {
    vec2 h = coneHit(camPos, v, flashPos.xyz, flashDir.xyz, flashPos.w * flashPos.w); float t0 = max(h.x, .25), t1 = min(min(h.y, far), 32.);
    if (t1 > t0) {
      float len = t1 - t0;
      for (int i = 0; i < 24; i++) {
        if (float(i) >= nf) break;
        float f = (float(i) + j) / nf, t = t0 + len * f * f, dt = len / nf * 2. * f;
        vec3 p = camPos + v * t, q = p - flashPos.xyz; float l = length(q), c = dot(q, flashDir.xyz) / l;
        float edge = smoothstep(flashPos.w, 1., c); edge = edge * .25 + .75 * smoothstep(flashDir.w, 1., c);
        float s = .5 * edge / (l * l + 1.6) * phase(-dot(v, flashDir.xyz)) * density(p, t) * lit(flashMap, flashMatrix, p) * exp(-1.5 * dtFogDepth(camPos.y, p.y, max(t - clearAir, 0.))) * dt;
        sum += flashCol * s; float g = s * flashCol.g; wT += t * g; w += g;
      }
    }
  }
  // Glow around bare lamps in thick air: exact integral of 1/d2 along the ray, no steps needed.
  for (int i = 0; i < 4; i++) {
    float I = haloPos[i].w; if (I <= 0.) continue;
    vec3 q = haloPos[i].xyz - camPos; float tc = dot(q, v), h = sqrt(max(dot(q, q) - tc * tc, .0036));
    float g = (atan((far - tc) / h) + atan(tc / h)) / h, m = clamp(tc, 0., far);
    sum += haloCol[i] * (I * g * .0796 * dtFogAt(haloPos[i].y) * dtFogT(camPos.y, haloPos[i].y, m));
  }
#if WISPS > 0
  // Uneven fog: adds and removes a little of the fog's own colour, so a bank looks like drifting banks.
  if (dtFog[0].x > .004 && clearAir < .5) for (int i = 0; i < WISPS; i++) {
    float f = (float(i) + j) / float(WISPS), t = 46. * f * f, dt = 92. * f / float(WISPS); if (t > far) break;
    vec3 p = camPos + v * t; float n = texture(tNoise, p * vec3(.021, .05, .021) + wind * .8).r - .5;
    sum += fogCol * n * 2.6 * dtFogAt(p.y) * dtFogT(camPos.y, p.y, t) * dt;
  }
#endif
  float ao = d >= 1. ? 1. : shade(ray, z, j);

  // Blend with the last frames. Light is looked up at its own average distance, shade at the surface.
  float keep = opts.y;
  if (keep > 0.) {
    vec3 mid = camPos + v * (w > 2e-5 ? clamp(wT / w, .3, far) : min(far, 20.)); vec4 c = prevVP * vec4(mid, 1.); vec2 h = c.xy / c.w * .5 + .5;
    vec4 c2 = prevVP * vec4(camPos + v * far, 1.); vec2 h2 = c2.xy / c2.w * .5 + .5;
    if (c.w > 0. && h.x > 0. && h.y > 0. && h.x < 1. && h.y < 1.) {
      vec3 old = texture(tHist, h).rgb; float a = dot(old, vec3(.33)), b = dot(sum, vec3(.33)), jump = abs(a - b) / (max(a, b) + .002);
      sum = mix(sum, old, keep * (1. - .55 * smoothstep(.55, 1., jump)));
    }
    if (c2.w > 0. && h2.x > 0. && h2.y > 0. && h2.x < 1. && h2.y < 1.) { float o = texture(tHist, h2).a; ao = mix(ao, o, min(keep, .9) * (1. - smoothstep(.25, .6, abs(o - ao)))); }
  }
  if (!(dot(sum, vec3(1.)) > -1e4)) sum = vec3(0.); // a broken number would spread through the history
  outColor = vec4(min(sum, vec3(2000.)), ao);
}`,
  {
    ...cam,
    dtFog: u(FOG),
    tHist: u(null),
    tNoise: u(null),
    beamMap: u(null),
    flashMap: u(null),
    beamMatrix: u(M4()),
    flashMatrix: u(M4()),
    prevVP: u(M4()),
    beamPos: u(V4()),
    beamDir: u(V4()),
    flashPos: u(V4()),
    flashDir: u(V4()),
    beamCol: u(V3()),
    flashCol: u(V3()),
    fogCol: u(V3()),
    wind: u(V3()),
    beamShape: u(V4()),
    beamRight: u(V3()),
    haloPos: u([V4(), V4(), V4(), V4()]),
    haloCol: u([V3(), V3(), V3(), V3()]),
    opts: u(V4()),
    texel: u(V2()),
    fall: u(0),
    clearAir: u(0)
  },
  { AO: ao, WISPS: wisps }
);
var makeSkyHaze = (fogColor) => new THREE2.ShaderMaterial({
  glslVersion: THREE2.GLSL3,
  transparent: true,
  depthWrite: false,
  fog: false,
  toneMapped: false,
  uniforms: { dtFog: u(FOG), fogCol: u(fogColor) },
  vertexShader: (
    /* glsl */
    `out vec3 vRay; void main() { vRay = transpose(mat3(viewMatrix)) * vec3(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1.); gl_Position = vec4(position.xy, 1., 1.); }`
  ),
  fragmentShader: (
    /* glsl */
    `in vec3 vRay; out vec4 outColor; uniform vec3 fogCol; ${FOG_GLSL}
void main() { vec3 v = normalize(vRay); float up = max(v.y, .012), g = max(dot(v, dtFog[2].xyz), 0.); g *= g; g *= g;
  float t = exp(-dtFog[0].y * min(3000., 90. / up) * 1.6 - dtFog[0].x * max(dtLayer(dtFog[0].z) - dtLayer(cameraPosition.y), 0.) / up); outColor = vec4(fogCol + dtFog[3].rgb * g, 1. - t); }`
  )
});
var makeBloom = (cam) => pass(
  /* glsl */
  `
in vec2 vUv; out vec4 outColor; ${RAY}
uniform sampler2D tScene, tVol; uniform vec2 texel; uniform sampler2D tExp;
vec3 get(vec2 uv) { vec4 v = texture(tVol, uv); vec3 c = texture(tScene, min(uv * uvScale, uvMax)).rgb * mix(1., v.a, .7) + v.rgb; return clamp(c, vec3(0.), vec3(600.)); }
void main() {
  vec3 a = get(vUv + texel * vec2(-.75, -.75)), b = get(vUv + texel * vec2(.75, -.75)), c = get(vUv + texel * vec2(-.75, .75)), d = get(vUv + texel * vec2(.75, .75));
  // Weigh by 1 / (1 + brightness) so that one glittering wet pixel cannot flash the whole bloom.
  float e = texture(tExp, vec2(.5)).r; vec4 w = 1. / (1. + e * vec4(max(a.r, max(a.g, a.b)), max(b.r, max(b.g, b.b)), max(c.r, max(c.g, c.b)), max(d.r, max(d.g, d.b))));
  vec3 s = (a * w.x + b * w.y + c * w.z + d * w.w) / dot(w, vec4(1.));
  float l = dot(s, vec3(.2126, .7152, .0722));
  outColor = vec4(s, log2(max(l, 2e-5)));
}`,
  { ...cam, tScene: u(null), tVol: u(null), texel: u(V2()), tExp: u(null) }
);
var makeEye = () => pass(
  /* glsl */
  `
in vec2 vUv; out vec4 outColor; uniform sampler2D tBloom, tPrev; uniform vec4 opts; // dt, bias, lowest, highest; dt < 0 = jump there now
uniform vec2 rates;
void main() {
  // 15 patches in the middle of the view. Their log average says how dark the place is; their cubic mean says how
  // bright the brightest part is (a face in the flashlight, the lamp). The eye follows both.
  float all = textureLod(tBloom, vec2(.5), 20.).a, lod = max(log2(float(textureSize(tBloom, 0).x)) - 3.2, 0.), mid = 0., top = 0.;
  for (int i = 0; i < 15; i++) { vec2 g = vec2(float(i % 5) - 2., float(i / 5) - 1.); vec4 s = textureLod(tBloom, vec2(.5) + g * vec2(.15, .22), lod); float w = exp(-.22 * dot(g, g)), L = dot(s.rgb, vec3(.2126, .7152, .0722)); mid += s.a / 15.; top += w * L * L * L; }
  float l = mix(mix(all, mid, .6), log2(max(pow(top / 7.4, 1. / 3.), 2e-5)), .5);
  // The eye only makes up for part of the darkness, so a dark place still looks dark.
  float want = clamp(opts.y * exp2(-.7 * (l + 2.6)) * .6, opts.z, opts.w), old = texture(tPrev, vec2(.5)).r, e = want;
  if (opts.x >= 0. && old > 0.) { float r = want > old ? rates.x : rates.y; e = exp2(mix(log2(want), log2(old), exp(-opts.x * r))); }
  outColor = vec4(e, want, l, 1.);
}`,
  { tBloom: u(null), tPrev: u(null), opts: u(V4()), rates: u(V2()) }
);
var makeFinal = (cam) => pass(
  /* glsl */
  `
in vec2 vUv; out vec4 outColor;
${RAY}
${FOG_GLSL}
uniform sampler2D tScene, tVol, tBloom, tExp; uniform sampler3D tNoise;
uniform vec2 sceneTexel, volSize, outSize; uniform vec4 look; // brightness, grain, hurt, time
uniform vec4 fade; uniform float flash, aa, clearAir;

vec3 scn(vec2 uv) { return texture(tScene, clamp(uv * uvScale, vec2(0.), uvMax)).rgb; }
float luma(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
// AgX (Troy Sobotka) in the short polynomial form by Benjamin Wrensch, with a little extra contrast and colour.
vec3 agx(vec3 c) {
  const mat3 inM = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104);
  const mat3 outM = mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116);
  c = inM * c; c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0., 1.);
  vec3 x2 = c * c, x4 = x2 * x2; c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + .4298 * x2 + .1191 * c - .00232;
  float l = dot(c, vec3(.2126, .7152, .0722)); c = pow(max(c, 0.), vec3(1.18)); c = l + 1.22 * (c - l);
  return pow(clamp(outM * c, 0., 1.), vec3(2.2));
}
// Smooth lookup in a small bloom level (4 taps, cubic B-spline), so wide glow has no squares in it.
vec3 soft(float lod) {
  vec2 s = vec2(textureSize(tBloom, int(lod))), p = vUv * s - .5, f = fract(p), i = floor(p), n = 1. - f;
  vec2 w0 = n * n * n / 6., w1 = (3. * f * f * f - 6. * f * f + 4.) / 6., w3 = f * f * f / 6., g0 = w0 + w1, g1 = 1. - g0, a = (i - .5 + w1 / g0) / s, b = (i + 1.5 + w3 / g1) / s;
  return g0.y * (g0.x * textureLod(tBloom, a, lod).rgb + g1.x * textureLod(tBloom, vec2(b.x, a.y), lod).rgb) + g1.y * (g0.x * textureLod(tBloom, vec2(a.x, b.y), lod).rgb + g1.x * textureLod(tBloom, b, lod).rgb);
}
void main() {
  vec2 uv = vUv, c = uv - .5; float r2 = dot(c, c) * 2.; // 0 in the middle, 1 in the corners
  float hurt = look.z, wetEdge = 0., run = 0.;
  if (hurt > 0.) { // badly hurt: cold water at the edges of sight, grey and running down. Never blood.
    vec2 q = vec2(uv.x * outSize.x / outSize.y, uv.y); float m = texture(tNoise, vec3(q * .9, .7 + look.w * .02)).r;
    run = texture(tNoise, vec3(q.x * 1.3 + m * .5, q.y * .33 + look.w * .045, .3)).r; float run2 = texture(tNoise, vec3(q.x * 1.3 + m * .5 + .03, q.y * .33 + look.w * .045, .3)).r;
    wetEdge = smoothstep(1.1 - hurt * 1.05, 1.5 - hurt * .7, r2 + (m - .5) * .8); uv += vec2((run - run2) * .16, (m - .5) * .04) * wetEdge; run = smoothstep(.45, .9, run) * smoothstep(.35, .7, m);
  }
  float d = rawDepth(uv), e = texture(tExp, vec2(.5)).r, z = d >= 1. ? nearFar.y : viewZ(d);
  // Scene colour: a slight colour split towards the corners, then edge smoothing (FXAA's idea, measured after exposure).
  vec2 ca = c * r2 * .0016; vec3 m = scn(uv), col = vec3(scn(uv + ca).r, m.g, scn(uv - ca).b);
  if (aa > 0.) {
    vec2 t = sceneTexel; vec3 a = scn(uv + t * vec2(-.5, -.5)), b = scn(uv + t * vec2(.5, -.5)), g = scn(uv + t * vec2(-.5, .5)), h = scn(uv + t * vec2(.5, .5));
    vec4 l = vec4(luma(a), luma(b), luma(g), luma(h)) * e; l = l / (1. + l); float lm = luma(m) * e; lm /= 1. + lm;
    float lo = min(lm, min(min(l.x, l.y), min(l.z, l.w))), hi = max(lm, max(max(l.x, l.y), max(l.z, l.w)));
    if (hi - lo > max(.012, hi * .11)) {
      vec2 dir = vec2(-((l.x + l.y) - (l.z + l.w)), (l.x + l.z) - (l.y + l.w)); dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((l.x + l.y + l.z + l.w) * .03, .008)), -6., 6.) * t;
      vec3 p = .5 * (scn(uv + dir * (1. / 3. - .5)) + scn(uv + dir * (2. / 3. - .5))), q = p * .5 + .25 * (scn(uv - dir * .5) + scn(uv + dir * .5)); float lq = luma(q) * e; lq /= 1. + lq;
      vec3 s = lq < lo || lq > hi ? p : q; col = max(col + s - m, min(col, s)); // the max keeps small bright points (stars) from turning black
    }
  }
  col = clamp(col, vec3(0.), vec3(2000.));
  vec3 ray = rayOf(uv);
  // Volumetrics were drawn small: take the four nearest and trust those at the same depth as this pixel.
  vec2 vp = uv * volSize - .5, vi = floor(vp), vf = vp - vi; vec4 vol = vec4(0.); float ws = 0.;
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(float(i & 1), float(i >> 1)), at = (vi + o + .5) / volSize; float zz = rawDepth(at); zz = zz >= 1. ? nearFar.y : viewZ(zz);
    float w = mix(1. - vf.x, vf.x, o.x) * mix(1. - vf.y, vf.y, o.y) / (.02 + abs(zz - z) / (.05 * z + .05)) + 1e-5; vol += texture(tVol, at) * w; ws += w;
  }
  vol /= ws;
  float lit = luma(col) * e, seen = d >= 1. ? 0. : dtFogT(camPos.y, camPos.y + ray.y * z, max(length(ray) * z - clearAir, 0.)); col *= mix(1., vol.a, seen * (.85 - .35 * smoothstep(.3, 2., lit))); // contact shade: weaker in full light, gone in fog
  col = max(col + vol.rgb, 0.);
  // Glow: a real eye and a wet lens both spread a few per cent of the light.
  vec3 bl = textureLod(tBloom, uv, 1.).rgb * .34 + soft(2.) * .28 + soft(3.) * .2 + soft(4.) * .12 + soft(5.) * .06; col = mix(col, bl, .085);
  // The eye also adapts piece by piece: ground far from the beam's bright pool is seen better than one exposure could show it.
  float round1 = dot(soft(max(floor(log2(float(textureSize(tBloom, 0).x)) - 3.3), 0.)), vec3(.2126, .7152, .0722)) * e; e *= clamp(pow(.07 / (round1 + .006), .32), .88, 1.9);
  col *= e;
  // Rod vision: in very low light colour goes and everything leans blue-green.
  float l = dot(col, vec3(.2126, .7152, .0722)), rod = 1. - smoothstep(.0, .16, l); col = mix(col, l * vec3(.80, 1.03, 1.06), rod * .6);
  if (wetEdge > 0.) { float g = dot(col, vec3(.3, .5, .2)); col = mix(col, vec3(.78, .93, .94) * (g * .6 + .02 + .05 * m + .025 * run), wetEdge * .85); }
  col *= 1. - .34 * smoothstep(.25, 1.25, r2); // vignette
  col += vec3(.0014, .0023, .0024);           // never pure black
  col = agx(col);
  col = pow(col, vec3(1. / look.x));           // the player's brightness setting
  col = mix(col, fade.rgb, fade.a); col = mix(col, vec3(.93, .97, 1.), flash);
  col = mix(col * 12.92, 1.055 * pow(max(col, 0.), vec3(1. / 2.4)) - .055, step(.0031308, col));
  // Film grain, strongest in the dark greys, and a dither that hides banding.
  uvec3 gs = uvec3(gl_FragCoord.xy, uint(look.w * 48.)) * 1664525u + 1013904223u; gs.x += gs.y * gs.z; gs.y += gs.z * gs.x; gs.z += gs.x * gs.y; gs ^= gs >> 16u; gs.x += gs.y * gs.z; gs.y += gs.z * gs.x; gs.z += gs.x * gs.y; // pcg3d: no patterns
  vec3 g3 = vec3(gs & 0xffffu) / 65535.; float gr = g3.x + g3.y - 1., y = luma(col);
  col += gr * look.y * .027 * smoothstep(0., .08, y) * (1. - .75 * y) * (1. - fade.a) + (g3.z + g3.x - 1.) / 255.;
  outColor = vec4(col, 1.);
}`,
  { ...cam, dtFog: u(FOG), tScene: u(null), tVol: u(null), tBloom: u(null), tExp: u(null), tNoise: u(null), sceneTexel: u(V2()), volSize: u(V2()), outSize: u(V2()), look: u(V4()), fade: u(V4()), flash: u(0), aa: u(1), clearAir: u(0) }
);
function makeNoise3D(n = 32) {
  const grid = (g, seed) => {
    const a = new Float32Array(g * g * g);
    let s = seed;
    for (let i = 0; i < a.length; i++) {
      s = Math.imul(s ^ s >>> 15, 2246822519) + 1831565813 | 0;
      a[i] = ((s ^ s >>> 13) >>> 0) / 4294967296;
    }
    return a;
  };
  const oct = [[4, 0.5], [8, 0.3], [16, 0.2]].map(([g, w], i) => ({ g, w, a: grid(g, 9173 + i * 77) })), data = new Uint8Array(n * n * n), raw = new Float32Array(n * n * n);
  const sm = (t2) => t2 * t2 * (3 - 2 * t2);
  let lo = 9, hi = -9;
  for (let z = 0, k = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, k++) {
    let v = 0;
    for (const { g, w, a } of oct) {
      const fx = x / n * g, fy = y / n * g, fz = z / n * g, i = fx | 0, j = fy | 0, l = fz | 0, tx = sm(fx - i), ty = sm(fy - j), tz = sm(fz - l), I = (i + 1) % g, J = (j + 1) % g, L = (l + 1) % g, at = (p, q, r) => a[p + g * (q + g * r)];
      const mix = (p, q, t2) => p + (q - p) * t2;
      v += w * mix(mix(mix(at(i, j, l), at(I, j, l), tx), mix(at(i, J, l), at(I, J, l), tx), ty), mix(mix(at(i, j, L), at(I, j, L), tx), mix(at(i, J, L), at(I, J, L), tx), ty), tz);
    }
    raw[k] = v;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  for (let i = 0; i < raw.length; i++) data[i] = Math.round((raw[i] - lo) / (hi - lo) * 255);
  const t = new THREE2.Data3DTexture(data, n, n, n);
  t.format = THREE2.RedFormat;
  t.type = THREE2.UnsignedByteType;
  t.minFilter = t.magFilter = THREE2.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE2.RepeatWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

// js/render/renderer.js
var OPEN = 1.5;
var CLOSE = 0.4;
function create(ctx) {
  const { state, settings, bus, scene, camera, renderer } = ctx, size = { w: 0, h: 0, sw: 0, sh: 0 }, fogColor = new THREE3.Color(4e-3, 66e-4, 66e-4);
  const fadeS = { a: 0, from: 0, to: 0, t: 1, len: 1, col: new THREE3.Color(0) }, tmpC = new THREE3.Color();
  let flashV = 0, flashRate = 4;
  const stepFade = (dt) => {
    if (fadeS.t < fadeS.len) {
      fadeS.t = Math.min(fadeS.len, fadeS.t + dt);
      const k = fadeS.t / fadeS.len;
      fadeS.a = fadeS.from + (fadeS.to - fadeS.from) * k * k * (3 - 2 * k);
    }
    if (flashV > 0) flashV = Math.max(0, flashV - dt * flashRate * (0.25 + flashV));
  };
  const api = {
    size,
    fogColor,
    fade(to, seconds = 1, color = 0) {
      fadeS.col.set(color);
      fadeS.from = fadeS.a;
      fadeS.to = to;
      fadeS.len = Math.max(1e-3, seconds);
      fadeS.t = 0;
      if (seconds <= 0) {
        fadeS.a = to;
        fadeS.t = fadeS.len;
      }
    },
    flash(n = 1) {
      const soft = settings.flashes === false;
      flashV = Math.max(flashV, soft ? n * 0.22 : n);
      flashRate = soft ? 1.2 : 4;
    },
    get fadeAmount() {
      return fadeS.a;
    },
    snapExposure() {
      snap = true;
    },
    fixed: stepFade,
    render() {
    },
    read: () => null,
    targets: () => [],
    reset() {
      snap = true;
    }
  };
  let snap = true;
  if (!renderer) return api;
  patchChunks();
  renderer.outputColorSpace = THREE3.LinearSRGBColorSpace;
  renderer.toneMapping = THREE3.NoToneMapping;
  renderer.autoClear = false;
  renderer.info.autoReset = false;
  renderer.setPixelRatio(1);
  scene.fog = new THREE3.FogExp2(0, 2e-3);
  scene.fog.color = fogColor;
  const thin = api.thin = makeThin(ctx), texFit = api.texFit = createTexFit(ctx);
  const cam = camUniforms(), noise = makeNoise3D(), tri = new THREE3.BufferGeometry();
  tri.setAttribute("position", new THREE3.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new THREE3.Mesh(tri, void 0);
  quad.frustumCulled = false;
  const qScene = new THREE3.Scene();
  qScene.add(quad);
  qScene.matrixWorldAutoUpdate = false;
  const qCam = new THREE3.Camera();
  const haze = new THREE3.Mesh(tri, makeSkyHaze(fogColor));
  haze.name = "sky haze";
  haze.frustumCulled = false;
  haze.renderOrder = -1;
  scene.add(haze);
  const draw = (mat, target) => {
    quad.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(qScene, qCam);
  };
  let vol = null, bloomM = makeBloom(cam), eyeM = makeEye(), finalM = makeFinal(cam);
  let rtScene, rtVol = [], rtBloom, rtEye = [], volI = 0, eyeI = 0, allocScale = 1, dirty = true, fresh = true, frameN = 0;
  const half = (w, h, o) => new THREE3.WebGLRenderTarget(w, h, { type: THREE3.HalfFloatType, format: THREE3.RGBAFormat, depthBuffer: false, minFilter: THREE3.LinearFilter, magFilter: THREE3.LinearFilter, generateMipmaps: false, ...o });
  for (let i = 0; i < 2; i++) {
    const t = half(1, 1, { minFilter: THREE3.NearestFilter, magFilter: THREE3.NearestFilter });
    t.texture.name = "eye";
    rtEye.push(t);
  }
  function build() {
    const q = ctx.quality, c = renderer.domElement, dpr = Math.min(window.devicePixelRatio || 1, q.maxDpr || 1), w = Math.max(2, Math.round((c.clientWidth || 640) * dpr)), h = Math.max(2, Math.round((c.clientHeight || 360) * dpr));
    if (!dirty && w === size.w && h === size.h) return;
    dirty = false;
    renderer.setSize(w, h, false);
    size.w = w;
    size.h = h;
    allocScale = ctx.levels?.[q.name]?.scale ?? q.scale;
    rtScene?.depthTexture?.dispose();
    rtScene?.dispose();
    rtBloom?.dispose();
    rtVol.forEach((t) => t.dispose());
    const sw = Math.ceil(w * allocScale), sh = Math.ceil(h * allocScale), depth = new THREE3.DepthTexture(sw, sh, THREE3.UnsignedIntType);
    depth.format = THREE3.DepthFormat;
    depth.minFilter = depth.magFilter = THREE3.NearestFilter;
    rtScene = half(sw, sh, { depthBuffer: true, depthTexture: depth, samples: q.name === "high" ? 4 : 0 });
    rtScene.texture.name = "scene";
    const vw = Math.max(2, Math.ceil(w * q.volScale)), vh = Math.max(2, Math.ceil(h * q.volScale));
    rtVol = [half(vw, vh), half(vw, vh)];
    rtBloom = half(Math.max(8, w >> 2), Math.max(8, h >> 2), { generateMipmaps: true, minFilter: THREE3.LinearMipmapLinearFilter });
    rtBloom.texture.name = "bloom";
    if (!vol || vol.userData.level !== q.name) {
      vol?.dispose();
      vol = makeVolume(cam, { ao: q.name === "low" ? 0 : q.name === "high" ? 8 : 5, wisps: q.name === "low" ? 3 : 5 });
      vol.userData.level = q.name;
    }
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    fresh = true;
    snap = true;
  }
  const wind = new THREE3.Vector3(0.13, 0.41, 0.77), prevVP = new THREE3.Matrix4(), VP = new THREE3.Matrix4(), v = new THREE3.Vector3(), moon = new THREE3.Vector3(), lastPos = new THREE3.Vector3(1e6, 0, 0), lastF = new THREE3.Vector3(0, 0, -1);
  let fall = 0, clearAir = 0;
  function updateFog(dt) {
    const W = state.weather, E2 = state.env, L = ctx.sys.lights, f = Math.min(1, Math.max(0, W.fog || 0)), rain = Math.min(1, W.rain || 0);
    FOG[0] = 0.2 * Math.pow(f, 1.7);
    FOG[1] = 6e-4 + rain * 7e-3 + f * 12e-4;
    FOG[2] = W.fogTop ?? 30;
    FOG[3] = Math.max(2.5, FOG[2] * 0.35);
    const inside = state.player.room && state.player.room !== "outside" || state.player.sheltered;
    clearAir += ((inside ? 4 : 0) - clearAir) * (dt > 0 ? 1 - Math.exp(-dt * 4) : 1);
    if (!inside && clearAir < 0.01) clearAir = 0;
    FOG[4] = 2 / size.sw;
    FOG[5] = 2 / size.sh;
    FOG[6] = 1 / camera.projectionMatrix.elements[0];
    FOG[7] = 1 / camera.projectionMatrix.elements[5];
    FOG[11] = clearAir;
    FOG[15] = 1;
    if (E2.horizon) fogColor.setRGB(E2.horizon[0], E2.horizon[1], E2.horizon[2]);
    else if (L?.hemi) {
      fogColor.copy(L.hemi.color).multiplyScalar(0.36).add(tmpC.copy(L.hemi.groundColor).multiplyScalar(0.2)).multiplyScalar(L.hemi.intensity / Math.PI * (0.8 + 0.25 * f));
    }
    if (L?.beam) {
      tmpC.copy(L.beam.color).multiplyScalar(L.beamNear(camera.position) * f * 0.05);
      fogColor.add(tmpC);
      tmpC.copy(L.moon.color).multiplyScalar(L.flash01 * 0.22 * (0.25 + 0.75 * Math.max(f, rain, W.cloud || 0)));
      fogColor.add(tmpC);
    }
    const gl = L?.moonGlow ?? 0;
    if (L) moon.copy(L.moonDir);
    FOG[8] = moon.x;
    FOG[9] = moon.y;
    FOG[10] = moon.z;
    FOG[12] = 0.55 * gl;
    FOG[13] = 0.8 * gl;
    FOG[14] = 0.95 * gl;
    if (W.fogX !== void 0) {
      wind.x = 0.13 - W.fogX * 0.035;
      wind.z = 0.77 - W.fogZ * 0.035;
    } else {
      const wd = W.windDir || 0, sp = (W.wind || 0) * 0.5 + 0.25;
      wind.x -= Math.sin(wd) * sp * dt * 0.035;
      wind.z += Math.cos(wd) * sp * dt * 0.035;
    }
    wind.y += dt * 4e-3;
    fall = (fall + dt * 0.47) % 32;
    renderer.setClearColor(tmpC.copy(fogColor).multiplyScalar(0.4), 1);
  }
  function setCamera() {
    const e = camera.matrixWorld.elements;
    cam.camPos.value.setFromMatrixPosition(camera.matrixWorld);
    cam.camR.value.set(e[0], e[1], e[2]);
    cam.camU.value.set(e[4], e[5], e[6]);
    cam.camF.value.set(-e[8], -e[9], -e[10]);
    cam.tanFov.value.set(1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5]);
    cam.nearFar.value.set(camera.near, camera.far);
    cam.uvScale.value.set(size.sw / rtScene.width, size.sh / rtScene.height);
    cam.uvMax.value.set((size.sw - 0.5) / rtScene.width, (size.sh - 0.5) / rtScene.height);
    cam.tDepth.value = rtScene.depthTexture;
  }
  api.render = (dt = 0) => {
    build();
    const q = ctx.quality, r = renderer, L = ctx.sys.lights;
    if (state.paused && ctx.rawDt) stepFade(ctx.rawDt);
    r.info.reset();
    frameN++;
    const sc = Math.min(1, q.scale / allocScale);
    size.sw = Math.max(2, Math.round(rtScene.width * sc));
    size.sh = Math.max(2, Math.round(rtScene.height * sc));
    rtScene.viewport.set(0, 0, size.sw, size.sh);
    camera.updateMatrixWorld();
    L?.sync?.(dt);
    updateFog(dt);
    r.setRenderTarget(rtScene);
    r.clear(true, true, false);
    thin.begin(camera);
    r.render(scene, camera);
    thin.end();
    thin.fit(r.info.render.calls, r.info.render.triangles);
    setCamera();
    if (snap || lastPos.distanceToSquared(cam.camPos.value) > 4 || lastF.dot(cam.camF.value) < 0.8) fresh = true;
    lastPos.copy(cam.camPos.value);
    lastF.copy(cam.camF.value);
    VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (fresh) prevVP.copy(VP);
    const a = rtVol[volI], b = rtVol[volI ^= 1], U = vol.uniforms;
    U.tHist.value = a.texture;
    U.tNoise.value = noise;
    U.prevVP.value.copy(prevVP);
    U.texel.value.set(1 / b.width, 1 / b.height);
    U.wind.value.copy(wind);
    U.fall.value = fall;
    U.clearAir.value = clearAir;
    U.fogCol.value.set(fogColor.r, fogColor.g, fogColor.b);
    U.opts.value.set(q.vol, fresh ? 0 : L ? L.keep : 0.85, Math.min(1, state.weather.rain || 0), frameN % 1024);
    L?.fillVolume?.(U);
    draw(vol, b);
    const B = bloomM.uniforms, eo = rtEye[eyeI], en = rtEye[eyeI ^= 1];
    B.tScene.value = rtScene.texture;
    B.tVol.value = b.texture;
    B.texel.value.set(1 / rtBloom.width, 1 / rtBloom.height);
    B.tExp.value = eo.texture;
    draw(bloomM, rtBloom);
    const Y = eyeM.uniforms;
    Y.tBloom.value = rtBloom.texture;
    Y.tPrev.value = eo.texture;
    Y.opts.value.set(snap ? -1 : dt, state.env.exposure || 1, 0.12, 7);
    Y.rates.value.set(3 / OPEN, 3 / CLOSE);
    draw(eyeM, en);
    snap = false;
    const F = finalM.uniforms, P = state.player;
    F.tScene.value = rtScene.texture;
    F.tVol.value = b.texture;
    F.tBloom.value = rtBloom.texture;
    F.tExp.value = en.texture;
    F.tNoise.value = noise;
    F.sceneTexel.value.set(1 / size.sw, 1 / size.sh);
    F.volSize.value.set(b.width, b.height);
    F.outSize.value.set(size.w, size.h);
    F.clearAir.value = clearAir;
    F.look.value.set(Math.min(1.8, Math.max(0.6, settings.bright || 1)), settings.grain ?? 1, Math.min(1, Math.max(0, 1 - (P.hp ?? 100) / 100)), ctx.time.now % 1e3);
    F.fade.value.set(fadeS.col.r, fadeS.col.g, fadeS.col.b, fadeS.a);
    F.flash.value = flashV;
    F.aa.value = rtScene.samples ? 0 : 1;
    draw(finalM, null);
    prevVP.copy(VP);
    fresh = false;
  };
  const px = new Uint16Array(4), h2f = THREE3.DataUtils.fromHalfFloat;
  api.read = () => {
    renderer.readRenderTargetPixels(rtEye[eyeI], 0, 0, 1, 1, px);
    return { exposure: h2f(px[0]), want: h2f(px[1]), meter: h2f(px[2]) };
  };
  api.targets = () => [rtScene, ...rtVol, rtBloom, ...rtEye].filter(Boolean);
  api.init = () => {
    const L = ctx.sys.lights;
    if (L) {
      thin.wrap(L.beam, "beam");
      thin.wrap(L.flash, "flash");
      thin.wrap(L.moon, "moon");
    }
    build();
    adoptMaterials(scene);
    for (const m of [vol, bloomM, eyeM, finalM]) {
      quad.material = m;
      renderer.compile(qScene, qCam);
    }
  };
  bus.on("ready", () => {
    adoptMaterials(scene);
    thin.scan();
    texFit.scan();
    scene.traverse((o) => {
      const m = o.material;
      if (m) for (const x of Array.isArray(m) ? m : [m]) for (const k in x) {
        const t = x[k];
        if (t?.isTexture && t.image && !t.isRenderTargetTexture) try {
          renderer.initTexture(t);
        } catch {
        }
      }
    });
  });
  bus.on("night:start", () => {
    snap = true;
  });
  bus.on("quality", () => {
    dirty = true;
    texFit.refit();
  });
  bus.on("player:rescued", () => {
    snap = true;
  });
  bus.on("settings", ({ key: k, value }) => {
    if (k === "fov") {
      camera.fov = value;
      camera.updateProjectionMatrix();
    }
  });
  return api;
}
export {
  create as default
};
