import {
  LAMP_Y,
  ROOMS,
  TOP
} from "../core/part-QM752ERP.js";
import "../core/part-M3WFDSJA.js";

// js/world/tower.js
import * as THREE5 from "three";

// js/world/tower-mats.js
import * as THREE from "three";
var TILE_OF = { cellar: 0, kitchen: 1, workshop: 2, radio: 3, bunk: 4, watch: 5, service: 6, lamp: 7 };
var V = THREE.Vector3;
var arr = (n, f) => Array.from({ length: n }, f);
var VERT_PARS = (
  /* glsl */
  `
#ifdef DT_LM
  attribute vec2 uv1; varying vec2 vLm;
#endif
#ifdef DT_MACRO
  attribute vec2 uv1; varying vec2 vLm;
#endif
varying vec3 vWp;`
);
var VERT = (
  /* glsl */
  `
#if defined(DT_LM) || defined(DT_MACRO)
  vLm = uv1;
#endif
vWp = (modelMatrix * vec4(transformed, 1.)).xyz;`
);
var PARS = (
  /* glsl */
  `
varying vec3 vWp;
uniform vec3 uL[8], uAvgL[8], uDk[8], uAvgD[8]; uniform vec3 uStove, uSky; uniform vec4 uRest[4]; uniform float uFlood, uWet;
vec3 dtE, dtAvg; float dtNum, dtDen; int dtT;
#ifdef DT_LM
  varying vec2 vLm; uniform sampler2D tLit, tDark;
#endif
#ifdef DT_MACRO
  varying vec2 vLm; uniform sampler2D tMacro, tUnder;
#endif
void dtRoom() {
  #ifdef DT_LM
    dtT = clamp(int(floor(vLm.x * 4.)) + 4 * int(floor(vLm.y * 2.)), 0, 7);
    vec3 a = texture2D(tLit, vLm).rgb, d = texture2D(tDark, vLm).rgb; dtE = a * a * uL[dtT];
    if (dtT == 1) { vec3 s = texture2D(tLit, vLm - vec2(.25, 0.)).rgb; dtE += s * s * uStove; }
    dtE += d * d * uDk[dtT] * uSky; dtAvg = uAvgL[dtT] + uAvgD[dtT] * uSky;
  #else
    float y = vWp.y - ${TOP.toFixed(2)}; dtT = y < -.35 ? 0 : clamp(int(floor(y / 3.6)) + 1, 1, 7); dtAvg = uAvgL[dtT] + uAvgD[dtT] * uSky; dtE = dtAvg;
  #endif
  dtE += .0035; dtAvg += .0035; dtNum = dtDen = 0.;
}`
);
function pointLoop(src) {
  const a = src.indexOf("#if ( NUM_POINT_LIGHTS > 0 )"), b = src.indexOf("#if ( NUM_SPOT_LIGHTS > 0 )");
  if (a < 0 || b < 0) {
    console.warn("[tower] light chunk changed, baked lamps will be doubled");
    return src;
  }
  let p = src.slice(a, b);
  p = p.replace(/RE_Direct\( directLight[^;]*;/, (call) => `{
    #if UNROLLED_LOOP_INDEX < 4
      float mine = uRest[ i ].w; vec3 dd = reflectedLight.directDiffuse, ds = reflectedLight.directSpecular;
      if (mine > .5) {
        bool here = int(mine + .5) - 1 == dtT; vec3 lr = uRest[ i ].xyz - geometryPosition, ln = pointLight.position - geometryPosition; float r2 = max(dot(lr, lr), .02), n2 = max(dot(ln, ln), .02), I = dot(pointLight.color, vec3(.333));
        float flat0 = max(dot(nonPerturbedNormal, lr) / sqrt(r2), 0.) / r2 * I, now = max(dot(geometryNormal, ln) / sqrt(n2), 0.) / n2 * I, k = .22 / r2 * I;
        if (here) { dtNum += now + k; dtDen += flat0 + k; ${call}
          float seen = clamp(dot(dtE, vec3(.333)) / (flat0 * .9 + .002), 0., 1.); reflectedLight.directDiffuse = dd; reflectedLight.directSpecular = ds + (reflectedLight.directSpecular - ds) * seen * seen; }
      } else
    #endif
    { ${call} }
    }`);
  return src.slice(0, a) + p + src.slice(b);
}
function outLoop(src) {
  const a = src.indexOf("#if ( NUM_POINT_LIGHTS > 0 )"), b = src.indexOf("#if ( NUM_SPOT_LIGHTS > 0 )");
  if (a < 0 || b < 0) return src;
  return src.slice(0, a) + src.slice(a, b).replace(/RE_Direct\( directLight[^;]*;/, (call) => `{
    #if UNROLLED_LOOP_INDEX < 4
      if (uRest[ i ].w < .5 || uRest[ i ].w > 7.5)
    #endif
    { ${call} }
    }`) + src.slice(b);
}
var WINDOW_GLOW = (
  /* glsl */
  `
float roomBehind(float id) {
  vec3 rd = normalize(vWq - cameraPosition), n = normalize(vec3(vWq.x, 0., vWq.z)), t = vec3(n.z, 0., -n.x); float d = max(.06, -dot(rd, n)); vec2 k = vec2(dot(rd, t), rd.y) / d, p = (vWu - .5) * vec2(.9, 1.3), q = p + k * .5; float I;
  vec2 e = min(vWu, 1. - vWu) * vec2(.9, 1.3); float bar = smoothstep(.024, .032, min(min(e.x, e.y), min(abs(p.x), abs(p.y)) + .010));
  if (abs(q.x) > .56 || abs(q.y + .01) > .74) I = .30 * smoothstep(.9, .0, abs(abs(p.x) - .45) / max(abs(k.x), .2));   // the side of the deep niche
  else {
    float far = 5.6, up = k.y > .001 ? (1.58 - p.y) / k.y : 99.; vec3 h; 
    if (up < far) { h = vec3(p.x + k.x * up, 1.58, up); float b = abs(fract(h.z * 1.55 + id * .3) - .5); I = mix(.30, .85, smoothstep(.13, .19, b)); }
    else { h = vec3(p.x + k.x * far, p.y + k.y * far, far); I = h.y < -.3 ? .55 : .9; I *= .75 + .25 * sin(h.x * 2.3 + id * 4.); if (h.y < -1.7) I = .35; }
    vec3 l = h - vec3(.25 * sin(id * 5.), .62, 2.9); I *= .12 + 1.5 / (1. + dot(l, l) * .8); vec2 b = p + k * 2.9 - vec2(.25 * sin(id * 5.), .55); I += 7. * exp(-dot(b, b) / .0035) + .25 * exp(-dot(b, b) / .06);
  }
  vec4 g = texture2D(tGlass, vWu * vec2(1., 1.4) + id * .37); float dirt = clamp(g.r * .5 + g.g * .45 + g.b * .25 + .25 * smoothstep(.2, .0, min(e.x, e.y)), 0., 1.);
  return (I * (1. - .62 * dirt) + .20 * dirt) * bar * 1.25;
}`
);
var IN_MAPS = (
  /* glsl */
  `
#if defined( RE_IndirectDiffuse )
  float dtRel = dtDen > 0. ? clamp((dtNum + .0001) / (dtDen + .0001), .25, 2.4) : 1.;
  irradiance = dtE * dtRel * dtAo;
  vec3 dtR = (inverse(viewMatrix) * vec4(reflect(-geometryViewDir, geometryNormal), 0.)).xyz;
  radiance += (dtE * .45 * dtAo + dtAvg * (.5 + .38 * dtR.y + .25 * sin(dtR.x * 5. + 1.) * sin(dtR.z * 4.))) * RECIPROCAL_PI;
#endif`
);
function makeMats(ctx) {
  const tx = (n, srgb, o) => ctx.assets.texture(n, { srgb, ...o }), cache = /* @__PURE__ */ new Map(), all = [];
  const lit = tx("tower_lm_lit", false, { repeat: false }), dark = tx("tower_lm_dark", false, { repeat: false }), macro = tx("tower_macro", true);
  for (const t of [lit, dark]) {
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    t.anisotropy = 1;
  }
  macro.anisotropy = 2;
  const dirt = tx("glass_dirt", false), atlas = tx("tower_atlas", true, { repeat: false });
  atlas.anisotropy = 8;
  const U = {
    uL: { value: arr(8, () => new V()) },
    uAvgL: { value: arr(8, () => new V(0.02, 0.02, 0.02)) },
    uDk: { value: arr(8, () => new V()) },
    uAvgD: { value: arr(8, () => new V(0.2, 0.2, 0.2)) },
    uStove: { value: new V() },
    uSky: { value: new V(4e-3, 6e-3, 7e-3) },
    uRest: { value: arr(4, () => new THREE.Vector4()) },
    uFlood: { value: -99 },
    uWet: { value: 0 },
    tLit: { value: lit },
    tDark: { value: dark },
    tMacro: { value: macro },
    tUnder: { value: tx("stone_col", true) },
    tGlass: { value: dirt },
    uPanes: { value: new Float32Array(8) },
    uRain: { value: 0 },
    uBroken: { value: new Float32Array(8) },
    uLamp: { value: 0 },
    uBeam: { value: new V(0, 0, -1) },
    uTime: { value: 0 },
    uWin: { value: new Float32Array(8).fill(1) },
    uSoak: { value: 0 },
    uVeil: { value: 0 },
    uMirK: { value: new THREE.Vector2(-1, -1) },
    uMirP: { value: new THREE.Matrix4() },
    tMirA: { value: null },
    tMirB: { value: null }
  };
  const glow = { glow_bulb: new THREE.Color(), glow_coal: new THREE.Color(), glow_radio: new THREE.Color(), glow_night: new THREE.Color(), glow_lamp: new THREE.Color(), glow_window: new THREE.Color() };
  function patch(m, kind, extra = {}) {
    m.defines = { ...m.defines, ...kind === "lm" ? { DT_LM: 1 } : {}, ...extra.macro ? { DT_MACRO: 1 } : {}, ...kind === "out" ? { DT_OUT: 1 } : {}, ...extra.defines };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + VERT_PARS).replace("#include <project_vertex>", "#include <project_vertex>\n" + VERT);
      let f = s.fragmentShader.replace("#include <common>", "#include <common>\n" + PARS + (extra.pars || ""));
      f = f.replace("#include <metalnessmap_fragment>", `float metalnessFactor = metalness, dtAo = 1.;
        #ifdef USE_ROUGHNESSMAP
          metalnessFactor *= texelRoughness.b; dtAo = mix(1., texelRoughness.r, .8);
        #endif
        { float w = smoothstep(uFlood + .14, uFlood - .02, vWp.y); ${kind === "out" ? "w = max(w, uWet * (.55 + .45 * smoothstep(.2, .8, normalize(cross(dFdx(vWp), dFdy(vWp))).y + .5)));" : ""} diffuseColor.rgb *= 1. - .42 * w * (1. - metalnessFactor); roughnessFactor = mix(roughnessFactor, roughnessFactor * .34 + .03, w); }
        ${extra.surface || ""}`);
      if (kind !== "out") {
        f = f.replace("#include <lights_fragment_begin>", "dtRoom();\n" + pointLoop(THREE.ShaderChunk.lights_fragment_begin).replace("getDirectionalLightInfo( directionalLight, directLight );", "getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= dtT == 7 ? 1. : 0.;"));
        f = f.replace("#include <lights_fragment_maps>", IN_MAPS);
      } else f = f.replace("#include <lights_fragment_begin>", outLoop(THREE.ShaderChunk.lights_fragment_begin)).replace("#include <lights_fragment_maps>", "#if defined( RE_IndirectDiffuse )\n irradiance *= dtAo; radiance += irradiance * .5 * RECIPROCAL_PI;\n#endif");
      if (extra.end) f = f.replace("#include <opaque_fragment>", extra.end + "\n#include <opaque_fragment>");
      s.fragmentShader = f;
    };
    m.customProgramCacheKey = () => "tower" + kind + (extra.key || "");
    all.push(m);
    return m;
  }
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, ...o });
  const set = (n, c = n) => ({ map: tx(c + "_col", true), normalMap: tx(n + "_nrm"), roughnessMap: tx(n + "_orm") });
  const plain = /* @__PURE__ */ new Set(["plaster", "stone", "flag", "brick", "tower_dirt", "iron", "metalpaint", "brass", "wood", "planks", "fabric", "oilcloth", "towerwall", "oilskin"]);
  const GLASS_PARS = "uniform sampler2D tGlass; uniform float uPanes[8], uBroken[8], uRain, uLamp, uTime; uniform vec3 uBeam;", PANE_PARS = "\nuniform sampler2D tMirA, tMirB; uniform float uVeil; uniform vec2 uMirK; uniform mat4 uMirP;";
  const MIRRORED = `{ vec3 ro = vWp, rd = normalize(vWp - cameraPosition), wn = normalize((inverse(viewMatrix) * vec4(normal, 0.)).xyz); rd = reflect(rd, wn); float a = dot(rd.xz, rd.xz), b = dot(ro.xz, rd.xz), cc = dot(ro.xz, ro.xz) - .7, d2 = b * b - a * cc;
    if (d2 > 0. && length(cameraPosition.xz) < 2.7) { float th = (-b - sqrt(d2)) / a, y = ro.y + rd.y * th - ${(TOP + 23.5).toFixed(2)}; vec2 q = (ro.xz + rd.xz * th) / .84; if (th > 0. && abs(y) < .93) { float core = d2 / (a * .7), bn = .55 + .45 * sin(y * 88.); vec3 g = vec3(1., .86, .58) * uLamp * (3. * bn * core + 26. * pow(core, 12.) * smoothstep(.5, 0., abs(y)) + 1.) + dtAvg * .2 * bn; outgoingLight += g * (.06 + .5 * fr); diffuseColor.a = clamp(diffuseColor.a + dot(g, vec3(.05)), 0., .98); } } }`;
  const ROOM_BACK = `{ float veil = uVeil * smoothstep(.3, 1.25, distance(cameraPosition, vWp)); vec4 q = uMirP * (viewMatrix * vec4(vWp, 1.)), mr = vec4(0.); vec2 mu = vec2(.5 - .5 * q.x / q.w, .5 + .5 * q.y / q.w); if (float(pk) == uMirK.x) mr = texture2D(tMirA, mu); else if (float(pk) == uMirK.y) mr = texture2D(tMirB, mu);
    float clean = 1. - .6 * clamp(haze, 0., 1.); outgoingLight = mix(outgoingLight, outgoingLight * .55, veil) + mr.rgb * clean * .62 * uVeil; diffuseColor.a = max(diffuseColor.a, max(veil * .955, mr.a * .93 * uVeil)); }`;
  function glass(kind, name) {
    const m = std({ color: 725009, roughness: 0.05, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    m.name = name;
    m.forceSinglePass = true;
    const body = name === "winglass" ? "vec4 g = texture2D(tGlass, vGuv * vec2(1., 1.)); float haze = .10 + g.r * .5, wipe = 0.; float corner = length(max(abs(vGuv * 2. - 1.) - .55, 0.)); haze += corner * .9;" : "\n#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)\n int pk = int(vColor.r * 8. + .5);\n#else\n int pk = 6;\n#endif\n vec4 g = texture2D(tGlass, vGuv * vec2(1., 1.5) + vec2(float(pk) * .37, 0.)); float dirtK = uPanes[pk]; float haze = .015 + g.r * .05 + dirtK * (.18 + g.r * .5 + g.g * .45 + g.b * .2); if (uBroken[pk] > .5) { float h = length((vGuv - vec2(.5, .45)) * vec2(1., 1.7)) + .07 * sin(atan(vGuv.y - .45, vGuv.x - .5) * 9.) + .05 * sin(atan(vGuv.y - .45, vGuv.x - .5) * 23.); if (h < .42) discard; haze += .5 * smoothstep(.5, .42, h); }";
    return patch(m, kind, {
      key: name,
      pars: GLASS_PARS + (name === "paneglass" ? PANE_PARS : "") + "\nvarying vec2 vGuv;",
      surface: body + "\n diffuseColor.rgb = mix(vec3(.012, .015, .015), vec3(.30, .32, .29), clamp(haze * 1.1, 0., 1.)); roughnessFactor = .04 + haze * .5;",
      end: "float fr = pow(1. - saturate(abs(dot(normalize(vViewPosition), normal))), 4.); float spec = dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular, vec3(.34)); diffuseColor.a = clamp(haze + .05 + .55 * fr + spec * .6, 0., .97);" + (name === "paneglass" ? MIRRORED + ROOM_BACK : "")
    });
  }
  function withUv(m) {
    const was = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      was(s, r);
      s.vertexShader = s.vertexShader.replace("varying vec3 vWp;", "varying vec3 vWp; varying vec2 vGuv;").replace("vWp = (modelMatrix", "vGuv = uv; vWp = (modelMatrix");
    };
    return m;
  }
  function build(name, kind, vc) {
    const c = { vertexColors: vc };
    if (name.startsWith("paint_")) return patch(std({ ...c, ...set("paint", name), normalScale: new THREE.Vector2(0.9, 0.9) }), kind);
    if (name === "towerwall" && kind === "macro") return patch(std({ ...c, ...set("towerwall") }), "out", { macro: true, key: "macro", surface: "vec4 mac = texture2D(tMacro, vLm); vec3 under = texture2D(tUnder, vMapUv * 2.3).rgb; diffuseColor.rgb = mix(diffuseColor.rgb * mac.rgb * 1.12, under * (.45 + .5 * mac.rgb), smoothstep(.35, .75, mac.a) * .85); roughnessFactor *= mix(1., .9, mac.a);" });
    if (name === "fabric") {
      const m = patch(std({ ...c, ...set(name) }), kind, { key: "cloth", pars: "uniform float uSoak;", surface: `{ float w = uSoak * step(${(TOP + 10.8).toFixed(2)}, vWp.y) * step(vWp.y, ${(TOP + 14).toFixed(2)}); diffuseColor.rgb *= 1. - .62 * w; roughnessFactor = mix(roughnessFactor, .24, w * .9); }` });
      m.metalness = 0;
      return m;
    }
    if (plain.has(name)) {
      const m = patch(std({ ...c, ...set(name) }), kind);
      if (name === "brass") {
        m.roughness = 0.85;
        m.color.set(13219515);
      }
      if (name === "oilskin") {
        m.metalness = 0;
        m.side = THREE.DoubleSide;
      }
      return m;
    }
    if (name === "atlas") return patch(std({ ...c, map: atlas, roughness: 0.72, metalness: 0 }), kind);
    if (name === "atlas_decal") {
      const m = patch(std({ ...c, map: atlas, roughness: 0.85, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), kind);
      return m;
    }
    if (name === "glasswet") return patch(std({ ...c, color: 16777215, roughness: 0.04, metalness: 0 }), kind);
    if (name === "wellwater") return patch(std({ ...c, color: 131843, roughness: 0.02, metalness: 0 }), kind);
    if (name === "mirror") return patch(std({ ...c, color: 12171956, roughness: 0.09, metalness: 1 }), kind);
    if (name === "glassjar") {
      const m = patch(std({ ...c, color: 6122086, roughness: 0.07, metalness: 0, transparent: true, depthWrite: false }), kind, { key: "jar", end: "float fr = pow(1. - saturate(abs(dot(normalize(vViewPosition), normal))), 2.); diffuseColor.a = clamp(.16 + .6 * fr + dot(reflectedLight.directSpecular, vec3(.34)) * .5, 0., .95);" });
      return m;
    }
    if (name === "lensglass") return patch(std({ ...c, color: 1844516, roughness: 0.045, metalness: 0, transparent: true, depthWrite: false }), kind, {
      key: "lens",
      pars: GLASS_PARS,
      end: `vec3 vd = normalize(vViewPosition); float nv = saturate(abs(dot(vd, normal))), fr = pow(1. - nv, 3.); vec3 wn = (inverse(viewMatrix) * vec4(normal, 0.)).xyz; float bands = .5 + .5 * sin(wn.y * 9. + dot(vd, normal) * 7.);
        vec3 toC = normalize((viewMatrix * vec4(0., vWp.y, 0., 1.)).xyz + vViewPosition); float through = pow(saturate(dot(-vd, toC) * .5 + .5), 3.);
        vec3 wv = (inverse(viewMatrix) * vec4(vd, 0.)).xyz; float face = pow(saturate(dot(wv, uBeam)), 60.);
        outgoingLight += vec3(1., .86, .58) * uLamp * (7. * bands * bands * through + 34. * pow(through, 9.) * nv + .9 + 420. * face * through) + dtAvg * bands * .10; diffuseColor.a = clamp(.20 + .5 * fr + .22 * bands + uLamp * .45 * through, 0., .97);`
    });
    if (name === "winglass" || name === "paneglass") return withUv(glass(kind, name));
    if (name.startsWith("glow_")) {
      const m = new THREE.MeshBasicMaterial({ ...c, color: glow[name] || new THREE.Color(1, 0.7, 0.4) });
      if (name === "glow_radio") m.map = atlas;
      m.color = glow[name] || m.color;
      if (name === "glow_window") {
        m.transparent = true;
        m.blending = THREE.AdditiveBlending;
        m.depthWrite = false;
        m.defines = { DT_FOG_ADD: 1 };
        m.onBeforeCompile = (s) => {
          s.uniforms.uWin = U.uWin;
          s.uniforms.tGlass = U.tGlass;
          s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vWu; varying vec3 vWq;").replace("#include <project_vertex>", "#include <project_vertex>\nvWu = uv; vWq = (modelMatrix * vec4(transformed, 1.)).xyz;");
          s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uWin[8]; uniform sampler2D tGlass; varying vec2 vWu; varying vec3 vWq;\n" + WINDOW_GLOW).replace("#include <color_fragment>", "diffuseColor.rgb *= uWin[int(vColor.r * 8. + .5)] * roomBehind(vColor.r * 8.);");
        };
      }
      return m;
    }
    console.warn("[tower] no material for", name);
    return patch(std({ ...c, color: 5592405, roughness: 0.8, metalness: 0 }), kind);
  }
  return { U, glow, all, get(raw, { vc = false, out = false, uv1 = false } = {}) {
    const name = raw.replace("__free", ""), kind = out ? name === "towerwall" && uv1 ? "macro" : "out" : raw.endsWith("__free") || !uv1 ? "free" : "lm", key = name + kind + vc;
    let m = cache.get(key);
    if (!m) {
      m = build(name, kind, vc);
      m.name = name;
      m.userData.kind = kind;
      cache.set(key, m);
    }
    return m;
  } };
}

// js/world/tower-vis.js
import * as THREE2 from "three";
var UP = ["kitchen", "workshop", "radio", "bunk", "watch", "service", "lamp"];
var H = 3.6;
var DECK = TOP + 21.6;
var PLUG = ["", "plug_1", "plug_2", "plug_3", "plug_4", "plug_5", "plug_6"];
var R = Object.fromEntries(ROOMS.map((r) => [r.id, r.r]));
var theta = (i) => (207 + 180 * (i % 2)) * Math.PI / 180;
function roomAt(p) {
  const r = Math.hypot(p.x, p.z), y = p.y - TOP;
  if (y < -0.3) return r < 3.85 && y > -9 ? "cellar" : "outside";
  if (y > 21.45 && y < 26.5) return r < 2.68 ? "lamp" : r < 4.15 && y < 24 ? "balcony" : "outside";
  if (y > 21.6) return "outside";
  const i = Math.min(5, Math.max(0, Math.floor((y + 0.02) / H)));
  return r < R[UP[i]] + 0.12 ? UP[i] : "outside";
}
function makeVis(groups, doorOpen) {
  const fr = new THREE2.Frustum(), m = new THREE2.Matrix4(), e = new THREE2.Vector3(), sp = new THREE2.Sphere(), c = new THREE2.Vector3(), want = /* @__PURE__ */ new Map();
  let sees = true, at = "outside";
  for (const k of groups.keys()) want.set(k, false);
  const lite = /* @__PURE__ */ new Map(), on = (id, part) => {
    if (!want.has(id)) return;
    if (!want.get(id)) lite.set(id, !!part);
    else if (!part) lite.set(id, false);
    want.set(id, true);
  }, inView = (x, y, z, r) => {
    sp.center.set(x, y, z);
    sp.radius = r;
    return fr.intersectsSphere(sp);
  };
  function climb(i) {
    const r = Math.hypot(e.x, e.z), id = UP[i];
    if (i > 5 || r < R[id] - 1.25 || r > R[id] + 0.2) return -1;
    let a = Math.atan2(e.x, -e.z) - theta(i);
    a = (a % 6.2832 + 6.2832) % 6.2832;
    const t = a / 2.7576;
    return t < 1.14 ? t : -1;
  }
  function update(cam, S, opts) {
    m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    fr.setFromProjectionMatrix(m);
    e.setFromMatrixPosition(cam.matrixWorld);
    at = roomAt(e);
    sees = false;
    for (const k of want.keys()) want.set(k, false);
    const far = Math.hypot(e.x, e.z), i = UP.indexOf(at);
    if (at === "outside" || at === "balcony") {
      sees = true;
      on("exterior");
      on("roof");
      on("gallery");
      if (far < 400) on("room_lamp");
      if (at === "balcony") on("stair_service");
      if (doorOpen("front") > 0.02 && e.z > 0) {
        on("room_kitchen");
        on("stair_kitchen");
      }
    } else if (at === "cellar") {
      on("room_cellar");
      if (doorOpen("trapdoor") > 0.02) {
        on("room_kitchen");
        on("stair_kitchen");
      }
    } else {
      on("room_" + at);
      on("stair_" + at);
      const fy = TOP + i * H, near = Math.hypot(e.x, e.z);
      if (i > 0) on("stair_" + UP[i - 1]);
      if (at === "kitchen" && doorOpen("trapdoor") > 0.02) on("room_cellar");
      if (i > 0 && near < 2.4 && inView(0, fy, 0, 0.55) && e.y - fy > near * 0.55) {
        on("room_" + UP[i - 1], 1);
        if (i > 1 && near < 0.95) on("room_" + UP[i - 2], 1);
      }
      if (i < 6 && near < 2.4 && inView(0, fy + 3.45, 0, 0.55)) {
        on("room_" + UP[i + 1], 1);
        if (i < 5 && near < 1) on("room_" + UP[i + 2], 1);
      }
      if (i < 6) {
        const k = climb(i), a = theta(i) + 2.9, r = R[UP[i]] - 0.55;
        const a2 = theta(i) + 2.1;
        if (k > 0.3 || inView(Math.sin(a) * r, fy + 4.2, -Math.cos(a) * r, 1) || i === 5 && inView(Math.sin(a2) * r, fy + 3.5, -Math.cos(a2) * r, 1.7)) {
          if (i === 5 || doorOpen(UP[i + 1]) > 0.02) on("room_" + UP[i + 1], k < 0.5);
          if (i < 5) on("stair_" + UP[i + 1]);
        }
      }
      if (i > 0 && climb(i - 1) > 0) on("room_" + UP[i - 1]);
      if (i > 0 && (i === 6 || doorOpen(at) > 0.02)) {
        const a = theta(i) - 0.19, r = R[at] - 0.55;
        const X = Math.sin(a) * r, Z = -Math.cos(a) * r;
        if (inView(X, fy + 1, Z, 1.3)) on("room_" + UP[i - 1], Math.hypot(e.x - X, e.z - Z) > 1.5);
      }
      if (at === "lamp") {
        sees = true;
        on("gallery");
        on("roof");
        if (near > 2.1) on("exterior");
      } else for (let w = 0; w < 2; w++) {
        const a = theta(i) + (w ? 0.349 : 3.403), r = R[at] + 0.2;
        if (inView(Math.sin(a) * r, fy + 1.7, -Math.cos(a) * r, 0.85)) sees = true;
      }
      if (at === "kitchen" && doorOpen("front") > 0.02) {
        sees = true;
        on("exterior");
      }
      if (opts?.ext) on("exterior");
    }
    if (want.get("room_kitchen") || at === "cellar") on("hatch");
    if (want.get("room_lamp")) on("roof");
    if (i >= 0 || at === "cellar" || want.get("room_kitchen")) on("liner");
    if (want.get("room_kitchen") || sees && at !== "lamp" && at !== "balcony" && e.z > -1) on("front");
    for (let j = 1; j < 7; j++) if (want.get("room_" + UP[j]) !== want.get("room_" + UP[j - 1])) on(PLUG[j]);
    for (const [k, v] of want) {
      const g = groups.get(k);
      if (!g) continue;
      if (g.visible !== v) g.visible = v;
      if (v && g.userData.loose) g.userData.loose.visible = !lite.get(k);
    }
  }
  return { update, roomAt, get sees() {
    return sees;
  }, get at() {
    return at;
  }, want };
}

// js/world/tower-parts.js
var clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
var D2R = Math.PI / 180;
function makeParts(ctx, obj, anchorV) {
  const S = ctx.state, T = ctx.THREE, v = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler();
  const rest = /* @__PURE__ */ new Map();
  const o = (n) => {
    const x = obj(n);
    if (x && !rest.has(n)) rest.set(n, { p: x.position.clone(), r: x.rotation.clone() });
    return x;
  };
  const open = { front: 0, trapdoor: 0, balcony: 0, workshop: 1, radio: 1, bunk: 1, watch: 1, service: 1 }, now = { ...open }, blocks = {}, doors = {};
  let barOn = false, barT = 0, slotOn = false, slotT = 0, handle = 0, sash = 0, sashT = 0, headPhoto = false, hookY = null, drumA = 0, stare = 0, skip = 0, fault = 0, laid = false;
  const wins = [], mirrors = [], locks = [], bulbs = [], photos = [], floaters = [], fuses = [], spare = [];
  function init() {
    for (const n of ["kitchen", "workshop", "radio", "bunk", "watch_hang", "service"]) {
      const b = o("bulb_" + n);
      if (b) bulbs.push({ n, b, L: b.userData.L || 1, x: 0, z: 0, vx: 0, vz: 0, room: n.split("_")[0], light: new T.Vector3(), home: b.getWorldPosition(new T.Vector3()) });
    }
    for (let k = 1; k <= 20; k++) {
      const f = o("photo_" + k);
      if (f) photos.push({ f, r: f.rotation.y, a: 0, w: f.getWorldPosition(new T.Vector3()) });
    }
    for (const n of ["chair_1", "chair_2", "chair_3", "chair_4", "stool_workshop", "mug", "kettle", "pot"]) {
      const f = o(n);
      if (f) floaters.push({ f, n, p: f.position.clone(), r: f.rotation.clone(), up: 0, s: floaters.length * 1.7, h: f.userData.size?.[1] || 0.3 });
    }
    for (let k = 1; k <= 4; k++) fuses.push(o("fuse_" + k));
    for (let k = 1; k <= 6; k++) spare.push(o("spare_bulb_" + k));
    for (const n of ["front_door", "door_bar", "door_slot", "door_ring", "trapdoor_n", "trapdoor_s", "trapdoor_chain", "padlock", "balcony_door", "lens", "wheel", "big_switch", "lamp_dial_needle", "clock_hour", "clock_minute", "winch_hook", "winch_rope", "winch_drum", "winch_can", "breaker", "fusebox_door", "handtank_cock", "handtank_level", "balcony_mirror", "balcony_mirror_flap", "weather_vane", "stove_door", "radio_needle", "drawer", "blanket_rope"]) o(n);
    for (const id of UP.slice(1, 6)) {
      const d = o("door_" + id);
      if (d) doors[id] = d;
    }
    const sd = o("stove_door");
    if (sd) sd.rotation.y = rest.get("stove_door").r.y - 0.5;
    const fd = o("fusebox_door");
    if (fd) fd.rotation.y = rest.get("fusebox_door").r.y;
    for (const id of UP.slice(0, 6)) for (const w of ["a", "b"]) {
      const g = o(`win_${id}_${w}`);
      if (g) wins.push({ g, y: g.position.y });
    }
    for (const id of ["workshop", "bunk", "service"]) {
      const g = o("mirror_" + id);
      if (g) mirrors.push({ id, g });
    }
    for (const c of ["trapdoor_chain", "padlock"]) {
      const g = o(c);
      if (g) locks.push(g);
    }
    for (const id in open) pose(id);
  }
  function block(id, on) {
    const P = ctx.sys.physics;
    if (!P?.addStaticBox) return;
    if (!on) {
      if (blocks[id]) {
        P.removeStatic?.(blocks[id]);
        blocks[id] = null;
      }
      return;
    }
    if (blocks[id]) return;
    if (id === "front") blocks[id] = P.addStaticBox(0, TOP + 1.45, 3.74, 0.66, 1.46, 0.06, 0, { surface: "wood", room: "kitchen" });
    else if (id === "trapdoor") blocks[id] = P.addStaticBox(-0.675, TOP - 0.035, -2.3, 1.14, 0.04, 0.51, 0, { surface: "wood", room: "kitchen" });
    else if (id === "balcony") blocks[id] = P.addStaticBox(-2.57, DECK + 1.12, 0, 0.04, 1.1, 0.5, 0, { surface: "iron", room: "lamp" });
    else {
      const d = doors[id];
      if (!d) return;
      const i = UP.indexOf(id), a = d.userData.heading ?? 0;
      v.copy(d.userData.mid || d.position);
      blocks[id] = P.addStaticBox(v.x, TOP + i * H + 1.02, v.z, d.userData.half ?? 0.48, 1.02, 0.05, a, { surface: "wood", room: id });
    }
  }
  function pose(id) {
    const k = now[id], r = (n) => rest.get(n);
    if (id === "front") {
      const d = o("front_door");
      if (d) d.rotation.y = -1.85 * k;
      block(id, k < 0.3);
    } else if (id === "trapdoor") {
      const a = o("trapdoor_n"), b = o("trapdoor_s");
      if (a) a.rotation.x = -1.92 * k;
      if (b) b.rotation.x = 1.92 * k;
      block(id, k < 0.3);
    } else if (id === "balcony") {
      const d = o("balcony_door");
      if (d) d.rotation.y = r("balcony_door").r.y + (d.userData.open ?? 95) * D2R * k;
      block(id, k < 0.3);
    } else {
      const d = doors[id];
      if (d) d.rotation.y = rest.get("door_" + id).r.y + (d.userData.open ?? -100) * D2R * k;
      block(id, k < 0.3);
    }
  }
  const openDoor = (id, k = 1, now_ = false) => {
    if (id === "cellar" || id === "hatch") id = "trapdoor";
    if (!(id in open)) return false;
    open[id] = clamp(+k || 0);
    if (id === "front" || now_ || ctx.flags.nodraw) {
      now[id] = open[id];
      pose(id);
    }
    return true;
  };
  const kick = (room, x, z) => {
    for (const b of bulbs) if (!room || b.room === room) {
      b.vx += x;
      b.vz += z;
    }
  };
  function fixed(dt) {
    const W = S.weather, t = ctx.time.now;
    fault = S.lamp.fault ? 1 : 0;
    for (const b of bulbs) {
      const g = 9.81 / b.L, draught = 0.05 + 0.5 * clamp((W.wind || 0) / 30) ** 2 + (now.front > 0.1 && b.room === "kitchen" ? 0.5 : 0), s = b.L * 3 + b.room.length;
      b.vx += (-g * b.x - 0.16 * b.vx + draught * 0.35 * (Math.sin(t * 1.31 + s) + 0.6 * Math.sin(t * 3.17 + s * 2))) * dt;
      b.vz += (-g * b.z - 0.16 * b.vz + draught * 0.35 * (Math.sin(t * 1.07 + s * 3) + 0.6 * Math.sin(t * 2.71 + s))) * dt;
      b.x = clamp(b.x + b.vx * dt, -0.7, 0.7);
      b.z = clamp(b.z + b.vz * dt, -0.7, 0.7);
    }
    let wall = 0;
    for (let i = 0; i < S.enemies.length; i++) {
      const E = S.enemies[i];
      if (!E.gone && !E.inside && E.y > TOP + 0.8 && E.y < DECK && Math.hypot(E.x, E.z) < 6) wall++;
    }
    if (wall) {
      for (const b of bulbs) if (b.room === "workshop") {
        b.vx += Math.sin(t * 2.9) * 0.5 * Math.min(3, wall) * dt;
        b.vz += Math.cos(t * 2.3) * 0.42 * Math.min(3, wall) * dt;
      }
    }
    for (const id in open) if (now[id] !== open[id]) {
      const d = open[id] - now[id], st = dt / (id === "trapdoor" ? 2.2 : 1.1);
      now[id] = Math.abs(d) <= st ? open[id] : now[id] + Math.sign(d) * st;
      pose(id);
    }
  }
  function update(dt) {
    const L = S.lamp, t = ctx.time.now, k = 1 - Math.exp(-dt * 9), n = S.run.night || 1, P = S.player;
    let x;
    for (const b of bulbs) {
      b.b.rotation.set(Math.atan(b.z), 0, -Math.atan(b.x));
      v.set(0, -b.L - 0.03, 0).applyEuler(b.b.rotation);
      b.light.copy(b.home).add(v);
    }
    const beam = L.beam, yaw = beam.yaw || 0;
    if (x = o("lens")) {
      x.rotation.y = -yaw;
      x.rotation.x = 0;
    }
    if (x = o("wheel")) x.rotation.z = yaw * 5.5;
    if (x = o("big_switch")) x.rotation.x += ((L.on ? 0.06 : 1.95) - x.rotation.x) * Math.min(1, dt * 14);
    if (x = o("lamp_dial_needle")) {
      const w = (L.shown ?? L.level) + 6e-3 * Math.sin(t * 31) * (L.level > 0 ? 1 : 0);
      x.rotation.z += ((135 - 270 * clamp(w, -0.02, 1.02)) * D2R - x.rotation.z) * Math.min(1, dt * 6);
    }
    if (x = o("balcony_mirror")) {
      x.rotation.y = -yaw;
      const f = o("balcony_mirror_flap");
      if (f) f.rotation.x += ((beam.mirror ? -0.72 : 1.45) - f.rotation.x) * Math.min(1, dt * 4);
    }
    if (x = o("weather_vane")) x.rotation.y = -(S.weather.windDir || 0) + 0.12 * Math.sin(t * 1.7) * (S.weather.gust || 0.2);
    for (let i = 0; i < 4; i++) if (fuses[i]) {
      const on = i < (L.fuses ?? 4) && !L.breaker, r = fuses[i].userData.rx ??= fuses[i].rotation.x;
      fuses[i].visible = i < (L.fuses ?? 4);
      fuses[i].rotation.x = r + (on ? 0 : 0.22);
    }
    for (let i = 0; i < 6; i++) if (spare[i]) spare[i].visible = i < (L.spare ?? 2);
    if (x = o("breaker")) {
      const r = rest.get("breaker").r;
      x.rotation.x = r.x + (L.breaker ? 1.35 : 0);
    }
    if (x = o("fusebox_door")) x.rotation.y = rest.get("fusebox_door").r.y + (L.breaker ? -0.1 : 0);
    if (x = o("handtank_level")) x.scale.y = 4e-3 + 0.26 * clamp((L.hand ?? 10) / 10);
    if (x = o("handtank_cock")) x.rotation.z += ((L.handOn ? -1.45 : 0) - x.rotation.z) * k;
    winch(dt);
    barT += ((barOn ? 1 : 0) - barT) * Math.min(1, dt * 7);
    if (x = o("door_bar")) {
      const r = rest.get("door_bar"), b = clamp(barT);
      x.position.set(r.p.x + (1 - b) * -1.12, r.p.y + (1 - b) * -0.52, r.p.z + (1 - b) * -0.16 + Math.sin(b * Math.PI) * -0.16);
      x.rotation.set(-0.12 * (1 - b), 0.28 * (1 - b), 1.48 * (1 - b));
    }
    slotT += ((slotOn ? 1 : 0) - slotT) * Math.min(1, dt * 12);
    if (x = o("door_slot")) x.position.x = rest.get("door_slot").p.x + 0.235 * slotT;
    if (x = o("door_ring")) {
      if (handle > 0) handle -= dt;
      x.rotation.z = handle > 0 ? 0.9 * Math.sin(Math.min(1, handle / 0.8) * Math.PI / 2) * (0.9 + 0.1 * Math.sin(t * 9)) : x.rotation.z * (1 - k);
    }
    const chained = now.trapdoor < 0.01;
    for (let i = 0; i < locks.length; i++) {
      const r = rest.get(i ? "padlock" : "trapdoor_chain").p;
      locks[i].visible = laid || chained && !S.run.flags.cellarOpen;
      locks[i].position.set(r.x + (laid ? i ? 0.55 : 0.1 : 0), r.y - (laid ? 0.012 : 0), r.z + (laid ? 0.82 : 0));
    }
    sashT += (sash - sashT) * k;
    if (Math.abs(sashT - sash) > 5e-4 || sashT > 5e-4) for (let i = 0; i < wins.length; i++) wins[i].g.position.y = wins[i].y + sashT;
    if (x = o("blanket_rope")) x.visible = n === 4;
    if (x = o("coat_keeper")) x.visible = !P.coat;
    if (P.room === "radio" && (x = o("radio_needle"))) {
      const r = rest.get("radio_needle").p, s = 0.12 * Math.sin(t * 0.11) + 4e-3 * Math.sin(t * 2.3), ry = x.rotation.y;
      x.position.set(r.x + Math.cos(ry) * s, r.y, r.z - Math.sin(ry) * s);
    }
    for (let i = 0; i < mirrors.length; i++) {
      const m = mirrors[i];
      m.g.visible = !!S.run.mirrors?.[m.id];
      if (beam.shaft === m.id) m.g.rotation.y = -yaw;
    }
    clock(dt);
    photosTurn(dt, n);
    flood(dt);
  }
  function winch(dt) {
    const h = o("winch_hook"), r = o("winch_rope"), c = o("winch_can");
    if (!h || !r) return;
    const at = S.lamp.winch?.at, goal = at === "service" ? TOP + 18.75 : TOP + 1.25, py = rest.get("winch_rope").p.y + TOP;
    if (hookY === null) hookY = goal;
    const d = goal - hookY, st = dt * 3.1;
    const mv = Math.abs(d) < st ? d : Math.sign(d) * st;
    hookY += mv;
    drumA += mv / 0.08;
    h.position.y = hookY - TOP;
    h.rotation.y += mv * 0.3;
    r.scale.y = Math.max(0.1, py - hookY - 0.1);
    const dr = o("winch_drum");
    if (dr) {
      dr.rotation.order = "YXZ";
      dr.rotation.x = drumA;
    }
    if (c) {
      c.visible = (at === "kitchen" || at === "service") && (S.lamp.winch.L || 0) > 0;
      c.position.set(h.position.x, h.position.y - 0.6, h.position.z);
      c.rotation.y = h.rotation.y;
    }
  }
  function clock(dt) {
    const m = o("clock_minute"), h = o("clock_hour");
    if (!m || !h) return;
    if (S.player.room === "watch" && ctx.camera) {
      m.getWorldPosition(v);
      v.sub(ctx.camera.position).normalize();
      q.copy(ctx.camera.quaternion);
      const c = ctx.camera.matrixWorld.elements, dot = -(v.x * c[8] + v.y * c[9] + v.z * c[10]);
      stare = dot > 0.985 ? stare + dt : 0;
      if (stare > 5) {
        stare = 0;
        skip = Math.min(3, skip + 1);
      }
    } else skip = 0;
    const mins = Math.floor(S.clock.h * 60) - skip;
    m.rotation.z = -(mins % 60 / 60) * Math.PI * 2;
    h.rotation.z = -((mins / 60 + 21) % 12 / 12) * Math.PI * 2;
  }
  function photosTurn(dt, n) {
    const c = ctx.camera?.position;
    for (let i = 0; i < photos.length; i++) {
      const p = photos[i];
      let a = 0;
      if (n >= 5 && c) {
        const w = Math.atan2(c.x - p.w.x, c.z - p.w.z) - p.r;
        a = clamp(Math.atan2(Math.sin(w), Math.cos(w)), -0.75, 0.75);
      } else if (i * 7 % 20 < n) a = (i % 10 < 5 ? 1 : -1) * 0.62;
      p.a += (a - p.a) * Math.min(1, dt * (n >= 5 ? 1.1 : 3));
      p.f.rotation.y = p.r + p.a;
    }
  }
  function flood(dt) {
    const f = S.flood;
    for (const q_ of floaters) {
      const w = f.on ? f.y - q_.p.y : -1, draft = q_.h * 0.45, up = Math.max(0, w - draft);
      if (up < 1e-3 && q_.up < 1e-3) continue;
      q_.up += (Math.min(up, 2.2) - q_.up) * Math.min(1, dt * 2);
      const k = clamp(q_.up * 4), t = ctx.time.now;
      q_.f.position.set(q_.p.x + k * 0.25 * Math.sin(t * 0.13 + q_.s), q_.p.y + q_.up + k * 0.02 * Math.sin(t * 1.3 + q_.s), q_.p.z + k * 0.25 * Math.cos(t * 0.11 + q_.s * 2));
      q_.f.rotation.set(q_.r.x + k * (0.5 + 0.1 * Math.sin(t * 0.9 + q_.s)), q_.r.y + k * 0.5 * Math.sin(t * 0.07 + q_.s), q_.r.z + k * (0.3 * Math.sin(q_.s * 9) + 0.08 * Math.sin(t * 1.1 + q_.s)));
    }
  }
  function reset() {
    for (const id in open) {
      open[id] = id === "front" || id === "trapdoor" || id === "balcony" ? 0 : 1;
      now[id] = open[id];
      pose(id);
    }
    barOn = false;
    barT = 0;
    slotOn = laid = false;
    slotT = handle = sash = 0;
    stare = skip = 0;
    hookY = null;
    for (const b of bulbs) b.x = b.z = b.vx = b.vz = 0;
    for (const f of floaters) {
      f.f.position.copy(f.p);
      f.f.rotation.copy(f.r);
      f.up = 0;
    }
  }
  function place(n, dx, dz, turn) {
    const f = floaters.find((q_) => q_.n === n), r = rest.get(n);
    if (!f || !r) return false;
    f.p.set(r.p.x + dx, r.p.y, r.p.z + dz);
    f.r.set(r.r.x, r.r.y + turn, r.r.z);
    f.up = 0;
    f.f.position.copy(f.p);
    f.f.rotation.copy(f.r);
    return true;
  }
  return { init, fixed, update, reset, openDoor, kick, place, bulbs, photos, doorNow: (id) => now[id] ?? 0, bar(v_) {
    barOn = !!v_;
    if (ctx.flags.nodraw) barT = +barOn;
  }, slot(v_) {
    slotOn = !!v_;
  }, turnHandle(s = 1.6) {
    handle = s;
  }, chainLaid(v_ = true) {
    laid = !!v_;
  }, openWindows(m = 0) {
    sash = +m || 0;
  }, rest, o };
}

// js/world/tower-extras.js
import * as THREE3 from "three";

// js/world/tower-atlas.js
var AT = { portraits: [0, 0, 1280, 1024], hand: [1536, 1920, 128, 128], scratch: [1536, 1792, 512, 128], tally: [0, 1792, 1024, 256] };
function rect(n, inset = 0) {
  let [x, y, w, h] = AT[n];
  x += w * inset;
  y += h * inset;
  w *= 1 - 2 * inset;
  h *= 1 - 2 * inset;
  return [x / 2048, 1 - (y + h) / 2048, (x + w) / 2048, 1 - y / 2048];
}

// js/world/tower-extras.js
var R2 = [3.7, 3.5, 3.35, 3.15, 2.95, 2.8, 2.6];
function footTexture(n = 64) {
  const d = new Uint8Array(n * n * 2 * 4), E = [[0.5, 0.87, 0.17, 0.11], [0.46, 0.68, 0.12, 0.16], [0.47, 0.42, 0.23, 0.15], [0.36, 0.2, 0.065, 0.075], [0.49, 0.155, 0.055, 0.07], [0.6, 0.17, 0.05, 0.062], [0.7, 0.21, 0.045, 0.055], [0.79, 0.27, 0.04, 0.05]];
  for (let y = 0; y < n * 2; y++) for (let x = 0; x < n; x++) {
    const u = (x + 0.5) / n, w = (y + 0.5) / n / 2;
    let a = 0;
    for (const [cx, cy, rx, ry] of E) {
      const q = Math.hypot((u - cx) / rx, (w - cy) / ry);
      a = Math.max(a, Math.min(1, Math.max(0, (1.12 - q) * 4)));
    }
    a *= 0.82 + 0.18 * Math.sin(u * 40 + Math.sin(w * 31) * 2);
    const i = (y * n + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = 255;
    d[i + 3] = a * 255;
  }
  const t = new THREE3.DataTexture(d, n, n * 2);
  t.flipY = false;
  t.minFilter = t.magFilter = THREE3.LinearFilter;
  t.needsUpdate = true;
  return t;
}
function makeExtras(ctx, { mats, root, groups, objects, anchors, parts, api }) {
  const S = ctx.state, draw = !!mats, v = new THREE3.Vector3(), m4 = new THREE3.Matrix4(), q = new THREE3.Quaternion(), e = new THREE3.Euler(), one = new THREE3.Vector3();
  let hand = null, feet = null, water = null, puddles = null, pud = 0, steam = 0, shut = null, shutOn = false, headOn = false, fishOn = false, cold = false;
  const boarded = /* @__PURE__ */ new Set();
  const group = (n) => groups.get(n) || root;
  function handprint(on = true) {
    if (draw && !hand && on) {
      const g = new THREE3.PlaneGeometry(0.17, 0.2), [u0, v0, u1, v1] = rect("hand", 0.08), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
      hand = new THREE3.Mesh(g, new THREE3.MeshStandardMaterial({ map: ctx.assets.texture("tower_atlas", { srgb: true }), color: 5857373, roughness: 0.5, transparent: true, opacity: 0.55, depthWrite: false, side: THREE3.DoubleSide }));
      const a = 1.47;
      hand.position.set(Math.sin(a) * 2.655, DECK - TOP + 1.62, -Math.cos(a) * 2.655);
      hand.rotation.set(0, -a, -0.16, "YXZ");
      hand.renderOrder = 4;
      hand.name = "handprint";
      group("room_lamp").add(hand);
    }
    if (hand) hand.visible = !!on;
    anchors.set("handprint", { p: v.set(Math.sin(1.47) * 2.6, DECK + 1.62, -Math.cos(1.47) * 2.6).clone(), obj: null, up: 0 });
  }
  function footprints(on = true) {
    if (!draw) return;
    if (!feet && on) {
      const g = new THREE3.PlaneGeometry(0.13, 0.29);
      g.rotateX(-Math.PI / 2);
      feet = new THREE3.InstancedMesh(g, new THREE3.MeshStandardMaterial({ color: 658444, roughness: 0.05, metalness: 0, map: footTexture(), transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 24);
      const at = (t) => {
        const a = (222 - 202 * t) * Math.PI / 180, r = 3.05 - 1.85 * Math.sqrt(Math.sin(Math.PI * Math.min(1, Math.max(0, t))));
        return [Math.sin(a) * r, -Math.cos(a) * r];
      };
      let n = 0, run = 0.3, p = at(4e-3);
      for (let k = 2; k <= 500 && n < 24; k++) {
        const c = at(k / 500), dx = c[0] - p[0], dz = c[1] - p[1], d = Math.hypot(dx, dz);
        run += d;
        p = c;
        if (run < 0.37) continue;
        run = 0;
        const h = Math.atan2(dx, -dz), s = n % 2 ? 1 : -1;
        e.set(0, -h, 0);
        q.setFromEuler(e);
        v.set(c[0] + Math.cos(h) * s * 0.09, H + 0.012, c[1] + Math.sin(h) * s * 0.09);
        m4.compose(v, q, one.set(s, 1, 1));
        feet.setMatrixAt(n++, m4);
      }
      feet.count = n;
      feet.frustumCulled = false;
      feet.name = "wet footprints";
      feet.material.side = THREE3.DoubleSide;
      group("room_workshop").add(feet);
    }
    if (feet) feet.visible = !!on;
  }
  function puddle(x, y, z) {
    if (!draw) return;
    if (!puddles) {
      const g = new THREE3.CircleGeometry(1, 28), p = g.attributes.position;
      g.rotateX(-Math.PI / 2);
      for (let i = 1; i < p.count; i++) {
        const a = Math.atan2(p.getZ(i), p.getX(i)), k = 0.72 + 0.16 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 5);
        p.setX(i, p.getX(i) * k);
        p.setZ(i, p.getZ(i) * k);
      }
      puddles = [];
      const mt = new THREE3.MeshStandardMaterial({ color: 329479, roughness: 0.03, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
      for (let i = 0; i < 8; i++) {
        const m2 = new THREE3.Mesh(g, mt);
        m2.visible = false;
        root.add(m2);
        puddles.push(m2);
      }
    }
    const m = puddles[pud++ % 8];
    m.position.set(x, y - TOP + 5e-3, z);
    m.rotation.y = x * 9;
    m.scale.setScalar(0.34);
    m.visible = true;
  }
  function swap() {
    if (!draw) return;
    if (!shut && (shutOn || headOn)) {
      shut = mats.get("atlas", { vc: true, uv1: true }).clone();
      const p = mats.get("atlas", { vc: true, uv1: true });
      shut.onBeforeCompile = p.onBeforeCompile;
      shut.customProgramCacheKey = p.customProgramCacheKey;
      shut.map = ctx.assets.texture("tower_atlas_shut", { srgb: true, repeat: false });
    }
    for (let i = 0; i < parts.photos.length; i++) {
      const on = i === 19 ? headOn : shutOn;
      parts.photos[i].f.traverse((o) => {
        if (o.userData.portrait) o.visible = !headOn;
        else if (o.isMesh) {
          o.userData.mat ??= o.material;
          o.material = on && shut ? shut : o.userData.mat;
        }
      });
    }
  }
  function fish(on) {
    const f = objects.get("stair_fish");
    if (!f) return;
    fishOn = on;
    f.visible = on;
    if (!on) return;
    const i = Math.min(5, Math.max(0, Math.floor((S.player.y - TOP - 0.3) / H))), k = (R2[i] - 0.55) / (R2[0] - 0.55);
    root.attach(f);
    f.position.set(0, i * H, 0);
    f.rotation.y = i % 2 ? Math.PI : 0;
    f.scale.set(k, 1, k);
  }
  const ex = {
    handprint,
    footprints,
    puddle,
    decal(n, room, on = true) {
      if (n === "footprints") footprints(on);
      else if (n === "eyes_shut") {
        shutOn = on;
        swap();
      } else if (n === "fish") fish(on);
      else if (n === "handprint") handprint(on);
      else return false;
      return true;
    },
    headPhoto(on = true) {
      headOn = on;
      swap();
    },
    breakPane(i) {
      if (mats) mats.U.uBroken.value[((i | 0) % 8 + 8) % 8] = 1;
      (ex.broken ||= new Array(8).fill(false))[((i | 0) % 8 + 8) % 8] = true;
      parts.kick("service", 0.1, 0.1);
    },
    mendPanes() {
      mats?.U.uBroken.value.fill(0);
      ex.broken?.fill?.(false);
    },
    broken: new Array(8).fill(false),
    board(room, side = "a", on = true) {
      const b = objects.get(`boards_${room}_${side}`);
      if (!b) return false;
      b.visible = !!on;
      const k = room + side;
      if (on) boarded.add(k);
      else boarded.delete(k);
      return true;
    },
    boarded: (room, side = "a") => boarded.has(room + side),
    breakWindow(room, side = "a") {
      const g = objects.get(`win_${room}_${side}`);
      if (g) g.visible = false;
      return !!g;
    },
    steam(on) {
      cold = !on;
      return true;
    },
    // Elias's mug: it never goes cold, until it does
    show(n, on) {
      const o = objects.get(n);
      if (o) o.visible = !!on;
      return !!o;
    }
  };
  function update(dt) {
    const f = S.flood;
    if (draw) {
      if (f.on && !water && !ctx.sys.flood) {
        water = new THREE3.Mesh(new THREE3.CircleGeometry(3.72, 56).rotateX(-Math.PI / 2), new THREE3.MeshStandardMaterial({ color: 395786, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.84, side: THREE3.DoubleSide }));
        const mt = water.material;
        mt.onBeforeCompile = (s) => {
          s.uniforms.uT = water.userData.t;
          s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vQ;").replace("#include <project_vertex>", "#include <project_vertex>\nvQ = (modelMatrix * vec4(transformed, 1.)).xyz;");
          s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vQ; uniform float uT;").replace("#include <normal_fragment_maps>", "vec2 wq = vQ.xz; vec2 wg = vec2(cos(wq.x * 3.1 + uT * .9 + sin(wq.y * 2.) ) + .6 * cos(wq.x * 8.3 - uT * 1.7 + wq.y * 5.), cos(wq.y * 3.7 - uT * .8 + sin(wq.x * 2.3)) + .6 * cos(wq.y * 9.1 + uT * 1.9 - wq.x * 4.)) * .035; normal = normalize(normal + (viewMatrix * vec4(wg.x, 0., wg.y, 0.)).xyz);");
        };
        water.userData.t = { value: 0 };
        water.renderOrder = 5;
        water.name = "flood";
        root.add(water);
      }
      if (water) {
        water.visible = f.on && f.y > 0.01;
        if (water.visible) {
          water.userData.t.value = ctx.time.now;
          const k = f.y > H ? R2[Math.min(6, Math.floor(f.y / H))] / 3.7 : 1;
          water.scale.set(k, 1, k);
          water.position.y = f.y + 0.01 * Math.sin(ctx.time.now * 0.7);
        }
      }
    }
    const mug = objects.get("mug");
    if (mug && !cold && S.player.room === "kitchen" && (S.run.night || 1) < 5) {
      steam += dt;
      if (steam > 0.7) {
        steam = 0;
        mug.getWorldPosition(v);
        v.y += 0.1;
        ctx.sys.particles?.burst?.("steam", v, STEAM);
      }
    } else if (mug && (S.run.night || 1) === 5) steam = 0;
  }
  function reset() {
    cold = false;
    if (hand) hand.visible = false;
    if (feet) feet.visible = false;
    puddles?.forEach((p) => {
      p.visible = false;
    });
    shutOn = headOn = false;
    if (shut) swap();
    if (fishOn) fish(false);
    ex.mendPanes();
    for (const k of [...boarded]) {
      const s = k.slice(-1), r = k.slice(0, -1);
      ex.board(r, s, false);
    }
    for (const id of UP.slice(0, 6)) for (const s of ["a", "b"]) {
      const g = objects.get(`win_${id}_${s}`);
      if (g) g.visible = true;
    }
    ex.show("mug", true);
    for (const n of ["coat_extra", "sink_hair"]) ex.show(n, false);
  }
  return { api: ex, update, reset };
}
var STEAM = { size: 0.05, n: 1, count: 1, soft: true };

// js/world/tower-light.js
import * as THREE4 from "three";
var clamp2 = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
var FALL = { kitchen: [["light_kitchen", "#FFC58C", 11, "bulb", 0.6]], workshop: [["light_workshop", "#FFC58C", 12, "bulb", 0.6]], radio: [["light_radio", "#FFC58C", 6, "bulb", 0.5]], bunk: [["light_night", "#6C93E8", 4.2, 0, 0.3]], watch: [["light_watch", "#FFC58C", 5.5, "bulb", 0.5]], service: [["light_service", "#FFC58C", 9, "gen", 0.6]], lamp: [] };
function makeLight(ctx, { mats, info, anchors, parts, objects, api }) {
  const S = ctx.state, set = {}, cur = {}, lamps = [], U = mats?.U, inv = new THREE4.Matrix4(), v = new THREE4.Vector3(), L8 = ["cellar", "kitchen", "workshop", "radio", "bunk", "watch", "service", "lamp"], maxL = new Array(8).fill(1.5), maxD = new Array(8).fill(0.3), avgL = L8.map(() => new THREE4.Vector3(0.2, 0.14, 0.09)), avgD = L8.map(() => new THREE4.Vector3(0.1, 0.1, 0.1)), stoveAvg = new THREE4.Vector3();
  let dimTo = 1, dimLeft = 0, dimNow = 1, power = 1, stove = null, seen = false;
  const src = {};
  if (info?.lamps) for (const r in info.lamps) src[r] = info.lamps[r].map((l) => [l.at, l.color, l.cd, l.flicker, l.halo]);
  else Object.assign(src, FALL);
  if (info) {
    info.max_lit?.forEach((m, i) => {
      maxL[i] = m;
    });
    info.max_dark?.forEach((m, i) => {
      maxD[i] = m;
    });
    for (const r in info.rooms) {
      const i = TILE_OF[r], q = info.rooms[r];
      if (q.lit) (r === "cellar" ? stoveAvg : avgL[i]).fromArray(q.lit);
      if (q.dark) avgD[i].fromArray(q.dark);
    }
    avgL[0].set(0, 0, 0);
  }
  for (const r of L8) cur[r] = 0;
  function lampsIn() {
    seen = true;
    const mk = ctx.sys.lights?.practical;
    for (const r in src) for (const [at, color, cd, flicker, halo] of src[r]) {
      if (r === "lamp") continue;
      const a2 = anchors.get(at);
      if (!a2) continue;
      const b = parts.bulbs.find((q) => "light_" + q.n === at), pos = b ? b.light : a2.p;
      lamps.push({ r, t: TILE_OF[r], cd, rest: a2.p.clone(), h: mk ? mk({ pos, color, intensity: 0, flicker, room: r, range: 7, halo }) : null });
    }
    const st = info?.stove?.[0] || { at: "stove_light", color: "#FF7A30", cd: 5.5 }, a = anchors.get(st.at);
    if (a) stove = { r: "kitchen", t: 1, cd: st.cd, rest: a.p.clone(), h: mk ? mk({ pos: a.p, color: st.color, intensity: 0, flicker: "fire", room: "kitchen", range: 6, halo: 0.35 }) : null };
    if (ctx.sys.lights?.lens) lamps.push({ r: "lamp", t: 7, cd: 26, rest: new THREE4.Vector3(0, ctx.map.LAMP_Y, 0), h: ctx.sys.lights.lens, own: false });
  }
  const wanted = (r) => {
    if (api.lightOff[r]) return 0;
    if (r in set) return set[r];
    if (r === "cellar" || r === "lamp") return 0;
    return power;
  };
  function fixed(dt) {
    const L = S.lamp, run = L.gen !== false && L.fuel > 0 ? 1 : 0, t = ctx.time.now, bad = L.fault ? 0.55 + 0.45 * Math.sin(t * 9) * Math.sin(t * 2.3) : 1;
    power += (run * clamp2(bad, 0.12, 1) - power) * Math.min(1, dt * (run ? 5 : 1.6));
    if (dimLeft > 0) {
      dimLeft -= dt;
      if (dimLeft <= 0) dimTo = 1;
    }
    dimNow += (dimTo - dimNow) * Math.min(1, dt * 12);
    for (let i = 0; i < 8; i++) {
      const r = L8[i];
      cur[r] += (wanted(r) * dimNow - cur[r]) * Math.min(1, dt * 9);
    }
  }
  function update() {
    if (!seen) lampsIn();
    const E = S.env, n = S.run.night || 1, fire = n === 5 || S.flood.on && S.flood.y > 0.5 ? 0 : set.stove ?? 1;
    for (let i = 0; i < lamps.length; i++) {
      const l = lamps[i];
      if (l.own !== false && l.h) l.h.intensity = l.cd * cur[l.r];
    }
    if (stove?.h) stove.h.intensity = stove.cd * fire;
    if (!mats) return;
    const t = ctx.time.now, flick = (l) => !l.h ? 1 : l.h.intensity > 3e-3 && l.h.now !== void 0 ? l.h.now / Math.max(0.01, l.cd) : 0;
    for (let i = 0; i < 8; i++) {
      U.uL.value[i].set(0, 0, 0);
      U.uAvgL.value[i].set(0, 0, 0);
      U.uDk.value[i].setScalar(maxD[i]);
      U.uAvgD.value[i].copy(avgD[i]);
    }
    for (let i = 0; i < lamps.length; i++) {
      const l = lamps[i];
      let k = ctx.sys.lights ? flick(l) : cur[l.r];
      if (i && lamps[i - 1].t === l.t) continue;
      U.uL.value[l.t].setScalar(maxL[l.t] * k);
      U.uAvgL.value[l.t].copy(avgL[l.t]).multiplyScalar(k);
    }
    const f = stove ? (ctx.sys.lights ? flick(stove) : fire) * (stove.h ? 1 : 0.9) : 0;
    U.uStove.value.setScalar(maxL[0] * f);
    U.uAvgL.value[1].addScaledVector(stoveAvg, f);
    const he = ctx.sys.lights?.hemi;
    if (he) U.uSky.value.set(he.color.r, he.color.g, he.color.b).multiplyScalar(he.intensity * 0.5);
    else U.uSky.value.set(0.15, 0.3, 0.33).multiplyScalar(0.05);
    U.uSky.value.multiplyScalar(S.player.room && S.player.room !== "outside" ? 1.9 : 1);
    inv.copy(ctx.camera.matrixWorld).invert();
    for (let i = 0; i < 4; i++) U.uRest.value[i].w = 0;
    for (let i = 0; i <= lamps.length; i++) {
      const l = i < lamps.length ? lamps[i] : stove, s = l?.h?.slot;
      if (s === void 0 || s < 0 || s > 3) continue;
      v.copy(l.rest).applyMatrix4(inv);
      U.uRest.value[s].set(v.x, v.y, v.z, l.t + 1);
    }
    const G = mats.glow, me = UPof(S.player.room), b = me && me in cur ? cur[me] : 0.9;
    G.glow_bulb.setRGB(34, 20, 9).multiplyScalar(6e-4 + Math.pow(b, 1.6));
    G.glow_coal.setRGB(7.5, 1.7, 0.22).multiplyScalar(fire * (0.8 + 0.25 * Math.sin(t * 2.1) * Math.sin(t * 3.7) + 0.12 * Math.sin(t * 11)) + 4e-3);
    G.glow_radio.setRGB(2.6, 1.7, 0.8).multiplyScalar(1e-3 + cur.radio * (S.run.night === 4 ? 0.3 : 1));
    G.glow_night.setRGB(3.2, 6.2, 16).multiplyScalar(4e-4 + cur.bunk);
    const lv = S.lamp.shown ?? S.lamp.level;
    G.glow_lamp.setRGB(90, 76, 50).multiplyScalar(lv * lv);
    U.uLamp.value = Math.pow(clamp2(lv), 1.2);
    {
      const b2 = S.lamp.beam, c = Math.cos(b2.pitch || 0);
      U.uBeam.value.set(Math.sin(b2.yaw || 0) * c, Math.sin(b2.pitch || 0), -Math.cos(b2.yaw || 0) * c);
    }
    G.glow_window.setRGB(0.62, 0.36, 0.17);
    for (let i = 1; i < 7; i++) U.uWin.value[i - 1] = cur[L8[i]] * (i === 4 ? 0.12 : 1) + (i === 1 ? 0.22 * fire : 0);
    U.uFlood.value = S.flood.on ? ctx.map.TOP + S.flood.y : -99;
    U.uWet.value = S.weather.wet || 0;
    U.uTime.value = t;
    U.uRain.value = S.weather.rain || 0;
    const p = S.lamp.panes;
    if (p) for (let i = 0; i < 8; i++) U.uPanes.value[i] = clamp2(p[i] + (S.lamp.dirt || 0) * 0.3);
  }
  const UPof = (r) => r;
  return { fixed, update, set(id, k) {
    if (k == null) delete set[id];
    else set[id] = clamp2(+k);
  }, level: (id) => id === "lamp" ? S.lamp.level : cur[id] ?? 0, dim(to = 0.5, s = 1) {
    dimTo = clamp2(to);
    dimLeft = s;
  }, reset() {
    for (const k in set) delete set[k];
    dimTo = dimNow = 1;
    dimLeft = 0;
  }, lamps, cur };
}

// js/world/tower.js
var ALIAS = {
  "lamp.switch": "big_switch",
  switch: "big_switch",
  bigSwitch: "big_switch",
  "lamp.bulb": "bulb_change",
  bulb: "bulb_change",
  "lamp.shaft": "shaft_lamp",
  "shaft.lamp": "shaft_lamp",
  "lamp.wheel": "wheel",
  lampwheel: "wheel",
  lens: "lens_centre",
  "service.fusebox": "fusebox",
  fuses: "fusebox",
  "service.handtank": "hand_tank",
  handtank: "hand_tank",
  handTank: "hand_tank",
  "kitchen.winch": "kitchen_winch",
  "winch.kitchen": "kitchen_winch",
  "service.winch": "winch_crank",
  "winch.service": "winch_crank",
  "workshop.vice": "vice",
  "workshop.bench": "workbench",
  bench: "workbench",
  "workshop.wire": "wire",
  "workshop.tin": "paint_tin",
  tin: "paint_tin",
  "kitchen.stove": "stove",
  soup: "pot",
  "kitchen.drawer": "drawer",
  "door.handle": "door_handle",
  door: "door_handle",
  "door.bar": "door_bar",
  bar: "door_bar",
  "radio.set": "radio",
  "radio.tape": "passenger_list",
  "bunk.pillow": "pillow",
  "bunk.hook": "coat_hook",
  hook: "coat_hook",
  bookstand: "book",
  "watch.desk": "desk",
  bunk_5: "bed_5",
  chair_cellar: "silas_chair",
  chair_table: "chair_3",
  chair_radio: "radio_chair",
  handprint: "handprint",
  cradle: "cradle_kitchen",
  "lamp.cradle": "cradle_lamp",
  "kitchen.cradle": "cradle_kitchen",
  stairs: "landing_workshop"
};
var LIFT = { workbench: 1, stove: 0.85, desk: 0.85, sink: 0.9, radio: 1.1, bed_5: 0.5, fusebox: 0, hand_tank: 0.15, book: 0.05, wheel: 0, table: 0.8 };
function create(ctx) {
  const anchors = /* @__PURE__ */ new Map(), objects = /* @__PURE__ */ new Map(), groups = /* @__PURE__ */ new Map(), root = new THREE5.Group();
  root.name = "tower";
  const S = ctx.state, v = new THREE5.Vector3(), box = new THREE5.Box3();
  const api = { rooms: ROOMS.map(({ id, y, r }) => ({ id, y, r })), roomAt, ready: false, seesOutside: true, lightOff: {}, root };
  let mats = null, vis = null, parts = null, extras = null, light = null, cols = 0;
  api.object = (n) => objects.get(n) || objects.get(ALIAS[n]) || null;
  api.anchor = (name, out) => {
    const pn = PANE.exec(name), n = pn ? "pane_" + (pn[1] & 7) : anchors.has(name) ? name : ALIAS[name] ?? (name.includes(".") ? name.slice(name.indexOf(".") + 1) : name), a = anchors.get(n) ?? anchors.get(ALIAS[n]);
    if (!a) return null;
    out ??= new THREE5.Vector3();
    if (a.obj && a.obj.parent) {
      a.obj.updateWorldMatrix(true, false);
      out.setFromMatrixPosition(a.obj.matrixWorld);
    } else out.copy(a.p);
    out.y += a.up;
    return out;
  };
  const PANE = /^(?:lamp\.)?pane[._](\d)$/;
  api.names = () => [...anchors.keys()];
  function take(gltf, out) {
    const top = gltf.scene.getObjectByName("tower") || gltf.scene;
    gltf.scene.updateMatrixWorld(true);
    root.position.y = TOP;
    const drop = [], P = ctx.sys.physics, phys = [];
    for (const g of [...top.children]) {
      groups.set(g.name, g);
      root.add(g);
    }
    root.updateMatrixWorld(true);
    for (const [, g] of groups) g.traverse((o) => {
      if (o.userData.seen) return;
      const u = o.userData;
      if (o.isMesh || o.isGroup && o.name.startsWith("col_")) {
        if (o.name.startsWith("col_") || o.parent?.name.startsWith?.("col_")) {
          if (o.isMesh) {
            phys.push(o);
          }
          drop.push(o);
          return;
        }
      }
      if (o.isMesh) {
        u.seen = true;
        const at = o.geometry.attributes, old = o.material.name;
        if (mats) {
          o.material = mats.get(old, { vc: !!at.color, uv1: !!at.uv1, out });
          const clear = o.material.transparent;
          o.castShadow = !clear && !old.startsWith("glow");
          o.receiveShadow = !clear;
          if (clear) o.renderOrder = old.startsWith("atlas_decal") ? 1 : old.startsWith("lensglass") ? 2 : 3;
        }
        return;
      }
      if (u.anchor || u.static) {
        anchors.set(o.name, { p: o.getWorldPosition(new THREE5.Vector3()), obj: null, up: LIFT[o.name] || 0 });
        if (u.static) objects.set(o.name, o);
        drop.push(o);
      } else if (u.size && !groups.has(o.name)) {
        objects.set(o.name, o);
        anchors.set(o.name, { p: o.getWorldPosition(new THREE5.Vector3()), obj: o, up: LIFT[o.name] || 0 });
        if (u.hide) o.visible = false;
      }
    });
    for (const o of phys) {
      o.updateWorldMatrix(true, false);
      const src = o.userData.surface ? o.userData : o.parent.userData, s = src.surface;
      P?.addStatic?.({ geometry: o.geometry, matrixWorld: o.matrixWorld.clone() }, { surface: s, room: src.room, sight: s !== "glass" });
      cols++;
    }
    for (const o of drop) {
      const keep = objects.get(o.name) === o;
      if (keep) {
        o.getWorldPosition(v);
        o.removeFromParent();
        o.position.copy(v);
      } else o.removeFromParent();
    }
  }
  api.init = async () => {
    const [a, b, info] = await Promise.all([ctx.assets.model("tower"), ctx.assets.model("tower_ext"), ctx.assets.json("assets/models/tower_light.json")]);
    ctx.scene.add(root);
    if (ctx.renderer) mats = makeMats(ctx);
    if (a) take(a, false);
    if (b) take(b, true);
    for (const [n, o] of objects) {
      const p = o.userData.parent && objects.get(o.userData.parent);
      if (p && p !== o && o.parent) {
        o.updateWorldMatrix(true, false);
        p.attach(o);
      }
      if (o.userData.shaft && o.parent) root.attach(o);
    }
    for (const id of UP.slice(1, 6)) {
      const d = objects.get("door_" + id);
      if (!d) continue;
      d.updateWorldMatrix(true, true);
      box.makeEmpty();
      const inv = d.matrixWorld.clone().invert();
      d.traverse((m) => {
        if (m.isMesh) {
          m.geometry.computeBoundingBox();
          box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld.clone().premultiply(inv)));
        }
      });
      d.userData.mid = box.getCenter(new THREE5.Vector3()).applyMatrix4(d.matrixWorld);
      const s = box.getSize(new THREE5.Vector3()), wide = s.x > s.z;
      d.userData.half = (wide ? s.x : s.z) / 2;
      d.userData.heading = -d.rotation.y + (wide ? 0 : Math.PI / 2);
    }
    sort();
    root.traverse((o) => {
      o.updateMatrix();
      if (o.isMesh) o.matrixAutoUpdate = false;
    });
    parts = makeParts(ctx, (n) => objects.get(n) || null, null);
    parts.init();
    vis = makeVis(groups, parts.doorNow);
    light = makeLight(ctx, { mats, info, anchors, parts, objects, api });
    extras = makeExtras(ctx, { mats, root, groups, objects, anchors, parts, api });
    if (ctx.renderer) hull();
    for (let k = 0; k < 8; k++) anchors.set("pane_" + k, { p: new THREE5.Vector3(Math.sin(k * Math.PI / 4) * 2.55, DECK + 1.5, -Math.cos(k * Math.PI / 4) * 2.55), obj: null, up: 0 });
    for (const [a_, b_] of [["rope", "winch_pulley"], ["lamp.rope", "winch_pulley"]]) if (anchors.has(b_)) anchors.set(a_, anchors.get(b_));
    anchors.set("bulb_change", anchors.get("bulb_change") || { p: new THREE5.Vector3(0.67, DECK + 1.75, -0.67), obj: null, up: 0 });
    Object.assign(api, { openDoor: parts.openDoor, doorOpen: parts.doorNow, bar: parts.bar, slot: parts.slot, turnHandle: parts.turnHandle, openWindows: parts.openWindows, chainLaid: parts.chainLaid, mug: (on = true) => extras.api.steam(on), kick: parts.kick, setRoomLight: light.set, roomLight: light.level, dim: light.dim }, extras.api);
    api.vis = vis;
    api.parts = parts;
    api.mats = mats;
    api.light = light;
    api.colliders = cols;
    api.ready = !!a;
    if (!a) console.warn("[tower] no model: the tower is not there");
    ctx.sys.interact?.add?.({ id: "door.balcony", pos: (o) => o.set(-2.5, DECK + 1.1, 0), radius: 1.5, label: () => parts.doorNow("balcony") > 0.5 ? "Close the balcony door" : "Open the balcony door", when: () => Math.abs(S.player.y - DECK) < 1, use() {
      parts.openDoor("balcony", parts.doorNow("balcony") > 0.5 ? 0 : 1);
      ctx.sys.audio?.play?.("door_iron", { pos: v.set(-2.5, DECK + 1, 0), gain: 0.6 });
    } });
  };
  function sort() {
    const f = new THREE5.Group();
    f.name = "front";
    root.add(f);
    groups.set("front", f);
    for (const n of ["front_door", "door_frame"]) {
      const d = objects.get(n);
      if (d) f.attach(d);
    }
    const leaf = objects.get("front_door");
    if (leaf && ctx.renderer) {
      const Q = [[-1.295, 0, 0, 1.6], [-1.295, 1.68, 0, 2.9], [-1.295, 1.6, -0.78, 1.68], [-0.52, 1.6, 0, 1.68]], P = [], I = [];
      for (const [x0, y0, x1, y1] of Q) {
        const n = P.length / 3;
        P.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0);
        I.push(n, n + 1, n + 2, n, n + 2, n + 3);
      }
      const g = new THREE5.BufferGeometry();
      g.setAttribute("position", new THREE5.Float32BufferAttribute(P, 3));
      g.setIndex(I);
      const m = new THREE5.Mesh(g, new THREE5.MeshBasicMaterial({ color: 65793, side: THREE5.DoubleSide }));
      m.name = "door core";
      leaf.add(m);
    }
    const ha = new THREE5.Group();
    ha.name = "hatch";
    root.add(ha);
    groups.set("hatch", ha);
    for (const n of ["trapdoor_n", "trapdoor_s", "trapdoor_chain", "padlock"]) {
      const t = objects.get(n);
      if (t) ha.attach(t);
    }
    for (const [id, g] of groups) {
      if (!id.startsWith("room_")) continue;
      const m = new THREE5.Group();
      m.name = "loose_" + id.slice(5);
      for (const c of [...g.children]) if (!c.name.startsWith("static_") && !/^(win|pane|lens|door|balcony)_?/.test(c.name)) m.add(c);
      g.add(m);
      g.userData.loose = m;
    }
    if (ctx.renderer) {
      liner();
      const mt = new THREE5.MeshBasicMaterial({ color: 65793, side: THREE5.DoubleSide }), ge = new THREE5.CircleGeometry(0.56, 24).rotateX(Math.PI / 2);
      for (let i = 1; i < 7; i++) {
        const p = new THREE5.Mesh(ge, mt);
        p.position.y = i * 3.6 - 0.17;
        p.name = "plug_" + i;
        root.add(p);
        groups.set(p.name, p);
      }
    }
  }
  function liner() {
    const P = [], I = [], V2 = (a, r, y) => {
      P.push(Math.sin(a) * r, y, -Math.cos(a) * r);
      return P.length / 3 - 1;
    }, quad = (a0, a1, r0, y0, r1, y1) => {
      const a = V2(a0, r0, y0), b = V2(a1, r0, y0), c = V2(a1, r1, y1), d = V2(a0, r1, y1);
      I.push(a, b, c, a, c, d);
    };
    for (let i = -1; i < 6; i++) {
      const r = (i < 0 ? ROOMS.find((q) => q.id === "cellar").r : ROOMS.find((q) => q.id === UP[i]).r) + 0.12, y0 = i < 0 ? -4.75 : i * 3.6 - (i ? 0.02 : 0.5), y1 = i < 0 ? -0.5 : i * 3.6 + 3.58, cut = /* @__PURE__ */ new Set([0, Math.PI * 2]), holes = i < 0 ? [] : [[theta(i) + 0.349, 0.68 / r, i * 3.6 + 0.88, i * 3.6 + 2.72], [theta(i) + 3.403, 0.68 / r, i * 3.6 + 0.88, i * 3.6 + 2.72]];
      if (i === 0) holes.push([Math.PI, 0.9 / r, -0.2, 3.12]);
      const TAU = Math.PI * 2, W = (a) => (a % TAU + TAU) % TAU;
      for (const h of holes) {
        cut.add(W(h[0] - h[1]));
        cut.add(W(h[0] + h[1]));
      }
      for (let k = 1; k < 36; k++) cut.add(k * TAU / 36);
      const A = [...cut].sort((a, b) => a - b);
      for (let k = 0; k + 1 < A.length; k++) {
        const m2 = (A[k] + A[k + 1]) / 2, h = holes.find((h2) => Math.abs(W(m2 - h2[0] + Math.PI) - Math.PI) < h2[1]);
        if (h) {
          quad(A[k], A[k + 1], r, y0, r, h[2]);
          quad(A[k], A[k + 1], r, h[3], r, y1);
        } else quad(A[k], A[k + 1], r, y0, r, y1);
        quad(A[k], A[k + 1], r, y1, i < 5 ? ROOMS.find((q) => q.id === UP[i + 1]).r + 0.12 : r - 0.2, y1);
        if (i < 0) quad(A[k], A[k + 1], 0.01, y0, r, y0);
      }
    }
    const g = new THREE5.BufferGeometry();
    g.setAttribute("position", new THREE5.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    const m = new THREE5.Mesh(g, new THREE5.MeshBasicMaterial({ color: 65793, side: THREE5.DoubleSide, fog: false }));
    m.name = "liner";
    root.add(m);
    groups.set("liner", m);
  }
  function hull() {
    const m = new THREE5.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, shadowSide: THREE5.FrontSide }), pts = [];
    for (let i = 0; i <= 8; i++) {
      const y = i * 2.7;
      pts.push(new THREE5.Vector2(3.35 + 1.1 * (1 - y / 21.6) ** 1.7, y));
    }
    pts.push(new THREE5.Vector2(0.01, 21.6));
    const h = new THREE5.Mesh(new THREE5.LatheGeometry(pts, 40), m);
    h.castShadow = true;
    h.name = "tower shadow";
    h.renderOrder = -99;
    h.matrixAutoUpdate = false;
    h.updateMatrix();
    root.add(h);
  }
  api.reset = () => {
    parts?.reset();
    light?.reset();
    extras?.reset();
  };
  api.fixed = (dt) => {
    parts?.fixed(dt);
    light?.fixed(dt);
  };
  api.update = (dt) => {
    if (!parts) return;
    parts.update(dt);
    light.update(dt);
    extras.update(dt);
    if (ctx.camera) {
      ctx.camera.updateMatrixWorld();
      vis.update(ctx.camera, S);
      api.seesOutside = vis.sees;
    }
  };
  ctx.bus.on("stir:lurch", () => parts?.kick(null, 0.5, 0.35));
  ctx.bus.on("lightning", (e) => {
    if (e?.tower) parts?.kick(null, 0.35, -0.3);
  });
  ctx.bus.on("enemy:spawn", () => parts?.kick("workshop", 0.12, 0.1));
  ctx.bus.on("enemy:glass", () => parts?.kick(null, 0.2, 0.1));
  ctx.bus.on("door:slam", () => parts?.kick("kitchen", 0.2, 0.25));
  return api;
}
export {
  LAMP_Y,
  TILE_OF,
  create as default
};
