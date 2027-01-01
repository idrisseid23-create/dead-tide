// Materials of the lighthouse. Standard PBR materials with one shared patch:
//  - rooms: bounce light, lamp light and its shadows come from two baked atlases (tower_lm_lit, tower_lm_dark), one tile per room,
//    each scaled by how brightly that room's lamps burn now. The real point light of a baked lamp then only adds shine and relief,
//    so a lamp never shines through a floor and every table keeps its shadow.
//  - things with no lightmap (glass, hanging and loose parts) use the average light of the room they are in.
//  - outside: a large map for stains, bands and worn paint, rain darkening.
// makeMats(ctx) -> { get(name, {vc, kind}), U (uniforms to write), glow{} (HDR colours to write), all[] }
import * as THREE from 'three'; import { TOP } from '../core/map.js';
export const TILE_OF = { cellar: 0, kitchen: 1, workshop: 2, radio: 3, bunk: 4, watch: 5, service: 6, lamp: 7 };
const V = THREE.Vector3, arr = (n, f) => Array.from({ length: n }, f);

const VERT_PARS = /* glsl */`
#ifdef DT_LM
  attribute vec2 uv1; varying vec2 vLm;
#endif
#ifdef DT_MACRO
  attribute vec2 uv1; varying vec2 vLm;
#endif
varying vec3 vWp;`;
const VERT = /* glsl */`
#if defined(DT_LM) || defined(DT_MACRO)
  vLm = uv1;
#endif
vWp = (modelMatrix * vec4(transformed, 1.)).xyz;`;

const PARS = /* glsl */`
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
}`;

// The point light loop: a baked lamp keeps its highlight, loses its diffuse light, and leaves a measure of relief.
function pointLoop(src) {
  const a = src.indexOf('#if ( NUM_POINT_LIGHTS > 0 )'), b = src.indexOf('#if ( NUM_SPOT_LIGHTS > 0 )'); if (a < 0 || b < 0) { console.warn('[tower] light chunk changed, baked lamps will be doubled'); return src; }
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
// Outside, a room's own lamp stays behind its walls. Only the great lens (tile 7) reaches the balcony.
function outLoop(src) {
  const a = src.indexOf('#if ( NUM_POINT_LIGHTS > 0 )'), b = src.indexOf('#if ( NUM_SPOT_LIGHTS > 0 )'); if (a < 0 || b < 0) return src;
  return src.slice(0, a) + src.slice(a, b).replace(/RE_Direct\( directLight[^;]*;/, (call) => `{
    #if UNROLLED_LOOP_INDEX < 4
      if (uRest[ i ].w < .5 || uRest[ i ].w > 7.5)
    #endif
    { ${call} }
    }`) + src.slice(b);
}
// A lit window from outside: the sight line is followed into a plain room with a lamp, past the sash bars and dirty glass. No room is drawn.
const WINDOW_GLOW = /* glsl */`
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
}`;
const IN_MAPS = /* glsl */`
#if defined( RE_IndirectDiffuse )
  float dtRel = dtDen > 0. ? clamp((dtNum + .0001) / (dtDen + .0001), .25, 2.4) : 1.;
  irradiance = dtE * dtRel * dtAo;
  vec3 dtR = (inverse(viewMatrix) * vec4(reflect(-geometryViewDir, geometryNormal), 0.)).xyz;
  radiance += (dtE * .45 * dtAo + dtAvg * (.5 + .38 * dtR.y + .25 * sin(dtR.x * 5. + 1.) * sin(dtR.z * 4.))) * RECIPROCAL_PI;
#endif`;

export function makeMats(ctx) {
  const tx = (n, srgb, o) => ctx.assets.texture(n, { srgb, ...o }), cache = new Map(), all = [];
  const lit = tx('tower_lm_lit', false, { repeat: false }), dark = tx('tower_lm_dark', false, { repeat: false }), macro = tx('tower_macro', true);
  for (const t of [lit, dark]) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.anisotropy = 1; }
  macro.anisotropy = 2; const dirt = tx('glass_dirt', false), atlas = tx('tower_atlas', true, { repeat: false }); atlas.anisotropy = 8;
  const U = { uL: { value: arr(8, () => new V()) }, uAvgL: { value: arr(8, () => new V(.02, .02, .02)) }, uDk: { value: arr(8, () => new V()) }, uAvgD: { value: arr(8, () => new V(.2, .2, .2)) }, uStove: { value: new V() }, uSky: { value: new V(.004, .006, .007) },
    uRest: { value: arr(4, () => new THREE.Vector4()) }, uFlood: { value: -99 }, uWet: { value: 0 }, tLit: { value: lit }, tDark: { value: dark }, tMacro: { value: macro }, tUnder: { value: tx('stone_col', true) }, tGlass: { value: dirt },
    uPanes: { value: new Float32Array(8) }, uRain: { value: 0 }, uBroken: { value: new Float32Array(8) }, uLamp: { value: 0 }, uBeam: { value: new V(0, 0, -1) }, uTime: { value: 0 }, uWin: { value: new Float32Array(8).fill(1) },
    uSoak: { value: 0 }, uVeil: { value: 0 }, uMirK: { value: new THREE.Vector2(-1, -1) }, uMirP: { value: new THREE.Matrix4() }, tMirA: { value: null }, tMirB: { value: null } };   // the last five: tower-glass.js
  const glow = { glow_bulb: new THREE.Color(), glow_coal: new THREE.Color(), glow_radio: new THREE.Color(), glow_night: new THREE.Color(), glow_lamp: new THREE.Color(), glow_window: new THREE.Color() };

  function patch(m, kind, extra = {}) { // kind: 'lm' | 'free' | 'out'
    m.defines = { ...m.defines, ...(kind === 'lm' ? { DT_LM: 1 } : {}), ...(extra.macro ? { DT_MACRO: 1 } : {}), ...(kind === 'out' ? { DT_OUT: 1 } : {}), ...extra.defines };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS).replace('#include <project_vertex>', '#include <project_vertex>\n' + VERT);
      let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS + (extra.pars || ''));
      // one occlusion-roughness-metal texture, read once
      f = f.replace('#include <metalnessmap_fragment>', `float metalnessFactor = metalness, dtAo = 1.;
        #ifdef USE_ROUGHNESSMAP
          metalnessFactor *= texelRoughness.b; dtAo = mix(1., texelRoughness.r, .8);
        #endif
        { float w = smoothstep(uFlood + .14, uFlood - .02, vWp.y); ${kind === 'out' ? 'w = max(w, uWet * (.55 + .45 * smoothstep(.2, .8, normalize(cross(dFdx(vWp), dFdy(vWp))).y + .5)));' : ''} diffuseColor.rgb *= 1. - .42 * w * (1. - metalnessFactor); roughnessFactor = mix(roughnessFactor, roughnessFactor * .34 + .03, w); }
        ${extra.surface || ''}`);
      if (kind !== 'out') {
        f = f.replace('#include <lights_fragment_begin>', 'dtRoom();\n' + pointLoop(THREE.ShaderChunk.lights_fragment_begin).replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= dtT == 7 ? 1. : 0.;'));
        f = f.replace('#include <lights_fragment_maps>', IN_MAPS);
      } else f = f.replace('#include <lights_fragment_begin>', outLoop(THREE.ShaderChunk.lights_fragment_begin)).replace('#include <lights_fragment_maps>', '#if defined( RE_IndirectDiffuse )\n irradiance *= dtAo; radiance += irradiance * .5 * RECIPROCAL_PI;\n#endif');
      if (extra.end) f = f.replace('#include <opaque_fragment>', extra.end + '\n#include <opaque_fragment>');
      s.fragmentShader = f;
    };
    m.customProgramCacheKey = () => 'tower' + kind + (extra.key || ''); all.push(m); return m;
  }
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, ...o });
  const set = (n, c = n) => ({ map: tx(c + '_col', true), normalMap: tx(n + '_nrm'), roughnessMap: tx(n + '_orm') });
  const plain = new Set(['plaster', 'stone', 'flag', 'brick', 'tower_dirt', 'iron', 'metalpaint', 'brass', 'wood', 'planks', 'fabric', 'oilcloth', 'towerwall', 'oilskin']);

  // ---- glass ----
  const GLASS_PARS = 'uniform sampler2D tGlass; uniform float uPanes[8], uBroken[8], uRain, uLamp, uTime; uniform vec3 uBeam;', PANE_PARS = '\nuniform sampler2D tMirA, tMirB; uniform float uVeil; uniform vec2 uMirK; uniform mat4 uMirP;';
  // The lit lens seen in the panes: the view ray is bounced and met with the barrel of the lens. Close and bright, it is all you see.
  const MIRRORED = `{ vec3 ro = vWp, rd = normalize(vWp - cameraPosition), wn = normalize((inverse(viewMatrix) * vec4(normal, 0.)).xyz); rd = reflect(rd, wn); float a = dot(rd.xz, rd.xz), b = dot(ro.xz, rd.xz), cc = dot(ro.xz, ro.xz) - .7, d2 = b * b - a * cc;
    if (d2 > 0. && length(cameraPosition.xz) < 2.7) { float th = (-b - sqrt(d2)) / a, y = ro.y + rd.y * th - ${(TOP + 23.5).toFixed(2)}; vec2 q = (ro.xz + rd.xz * th) / .84; if (th > 0. && abs(y) < .93) { float core = d2 / (a * .7), bn = .55 + .45 * sin(y * 88.); vec3 g = vec3(1., .86, .58) * uLamp * (3. * bn * core + 26. * pow(core, 12.) * smoothstep(.5, 0., abs(y)) + 1.) + dtAvg * .2 * bn; outgoingLight += g * (.06 + .5 * fr); diffuseColor.a = clamp(diffuseColor.a + dot(g, vec3(.05)), 0., .98); } } }`;
  // Bright and close, the glass shows you nothing of the night: only the lamp, and whoever stands in its light (tower-glass.js draws them)
  const ROOM_BACK = `{ float veil = uVeil * smoothstep(.3, 1.25, distance(cameraPosition, vWp)); vec4 q = uMirP * (viewMatrix * vec4(vWp, 1.)), mr = vec4(0.); vec2 mu = vec2(.5 - .5 * q.x / q.w, .5 + .5 * q.y / q.w); if (float(pk) == uMirK.x) mr = texture2D(tMirA, mu); else if (float(pk) == uMirK.y) mr = texture2D(tMirB, mu);
    float clean = 1. - .6 * clamp(haze, 0., 1.); outgoingLight = mix(outgoingLight, outgoingLight * .55, veil) * (1. - mr.a * .97 * uVeil) + mr.rgb * clean * .8 * uVeil; diffuseColor.a = max(diffuseColor.a, max(veil * .955, mr.a * .93 * uVeil)); }`;
  function glass(kind, name, vc) { // the pane's number is in its vertex colour: without vertexColors every pane would show the dirt, the cracks and the reflections of pane 6
    const m = std({ vertexColors: vc && name === 'paneglass', color: 0x0b1011, roughness: .05, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide }); m.name = name; m.forceSinglePass = true;
    // alpha carries the haze; the reflection is added on top of it by raising alpha with the Fresnel term
    const body = name === 'winglass' ? 'vec4 g = texture2D(tGlass, vGuv * vec2(1., 1.)); float haze = .10 + g.r * .5, wipe = 0.; float corner = length(max(abs(vGuv * 2. - 1.) - .55, 0.)); haze += corner * .9;'
      : '\n#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)\n int pk = int(vColor.r * 8. + .5);\n#else\n int pk = 6;\n#endif\n vec4 g = texture2D(tGlass, vGuv * vec2(1., 1.5) + vec2(float(pk) * .37, 0.)); float dirtK = uPanes[pk]; float haze = .015 + g.r * .05 + dirtK * (.18 + g.r * .5 + g.g * .45 + g.b * .2); if (uBroken[pk] > .5) { float th = atan(vGuv.y - .45, vGuv.x - .5), h = length((vGuv - vec2(.5, .45)) * vec2(1., 1.7)) + .17 * (abs(fract(th * 1.1141 + .2) - .5) * 2. - .5) + .09 * (abs(fract(th * 3.0239) - .5) * 2. - .5); if (h < .42) discard; haze += .35 * smoothstep(.445, .42, h); }';
    return patch(m, kind, { key: name, pars: GLASS_PARS + (name === 'paneglass' ? PANE_PARS : '') + '\nvarying vec2 vGuv;', surface: body + '\n diffuseColor.rgb = mix(vec3(.012, .015, .015), vec3(.30, .32, .29), clamp(haze * 1.1, 0., 1.)); roughnessFactor = .04 + haze * .5;',
      end: 'float fr = pow(1. - saturate(abs(dot(normalize(vViewPosition), normal))), 4.); float spec = dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular, vec3(.34)); diffuseColor.a = clamp(haze + .05 + .55 * fr + spec * .6, 0., .97);' + (name === 'paneglass' ? MIRRORED + ROOM_BACK : '') });
  }
  function withUv(m) { const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was(s, r); s.vertexShader = s.vertexShader.replace('varying vec3 vWp;', 'varying vec3 vWp; varying vec2 vGuv;').replace('vWp = (modelMatrix', 'vGuv = uv; vWp = (modelMatrix'); }; return m; }

  function build(name, kind, vc) {
    const c = { vertexColors: vc };
    if (name.startsWith('paint_')) return patch(std({ ...c, ...set('paint', name), normalScale: new THREE.Vector2(.9, .9) }), kind);
    if (name === 'towerwall' && kind === 'macro') return patch(std({ ...c, ...set('towerwall') }), 'out', { macro: true, key: 'macro', surface: 'vec4 mac = texture2D(tMacro, vLm); vec3 under = texture2D(tUnder, vMapUv * 2.3).rgb; diffuseColor.rgb = mix(diffuseColor.rgb * mac.rgb * 1.12, under * (.45 + .5 * mac.rgb), smoothstep(.35, .75, mac.a) * .85); roughnessFactor *= mix(1., .9, mac.a);' });
    if (name === 'fabric') { const m = patch(std({ ...c, ...set(name) }), kind, { key: 'cloth', pars: 'uniform float uSoak;', surface: `{ float w = uSoak * step(${(TOP + 10.8).toFixed(2)}, vWp.y) * step(vWp.y, ${(TOP + 14).toFixed(2)}); diffuseColor.rgb *= 1. - .62 * w; roughnessFactor = mix(roughnessFactor, .24, w * .9); }` }); m.metalness = 0; return m; }   // soaked bunks on Night 3
    if (plain.has(name)) { const m = patch(std({ ...c, ...set(name) }), kind); if (name === 'brass') { m.roughness = .85; m.color.set(0xc9b6bb); } /* old bronze, never yellow */ if (name === 'oilskin') { m.metalness = 0; m.side = THREE.DoubleSide; } return m; }
    if (name === 'atlas') return patch(std({ ...c, map: atlas, roughness: .72, metalness: 0 }), kind);
    if (name === 'atlas_decal') { const m = patch(std({ ...c, map: atlas, roughness: .85, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), kind); return m; }
    if (name === 'glasswet') return patch(std({ ...c, color: 0xffffff, roughness: .04, metalness: 0 }), kind);
    if (name === 'wellwater') return patch(std({ ...c, color: 0x020303, roughness: .02, metalness: 0 }), kind);
    if (name === 'mirror') return patch(std({ ...c, color: 0xb9bab4, roughness: .09, metalness: 1 }), kind);
    if (name === 'glassjar') { const m = patch(std({ ...c, color: 0x5d6a66, roughness: .07, metalness: 0, transparent: true, depthWrite: false }), kind, { key: 'jar', end: 'float fr = pow(1. - saturate(abs(dot(normalize(vViewPosition), normal))), 2.); diffuseColor.a = clamp(.16 + .6 * fr + dot(reflectedLight.directSpecular, vec3(.34)) * .5, 0., .95);' }); return m; }
    if (name === 'lensglass') return patch(std({ ...c, color: 0x1c2524, roughness: .045, metalness: 0, transparent: true, depthWrite: false }), kind, { key: 'lens', pars: GLASS_PARS,
      end: `vec3 vd = normalize(vViewPosition); float nv = saturate(abs(dot(vd, normal))), fr = pow(1. - nv, 3.); vec3 wn = (inverse(viewMatrix) * vec4(normal, 0.)).xyz; float bands = .5 + .5 * sin(wn.y * 9. + dot(vd, normal) * 7.);
        vec3 toC = normalize((viewMatrix * vec4(0., vWp.y, 0., 1.)).xyz + vViewPosition); float through = pow(saturate(dot(-vd, toC) * .5 + .5), 3.);
        vec3 wv = (inverse(viewMatrix) * vec4(vd, 0.)).xyz; float face = pow(saturate(dot(wv, uBeam)), 60.);
        outgoingLight += vec3(1., .86, .58) * uLamp * (7. * bands * bands * through + 34. * pow(through, 9.) * nv + .9 + 420. * face * through) + dtAvg * bands * .10; diffuseColor.a = clamp(.20 + .5 * fr + .22 * bands + uLamp * .45 * through, 0., .97);` });
    if (name === 'winglass' || name === 'paneglass') return withUv(glass(kind, name, vc));
    if (name.startsWith('glow_')) {
      const m = new THREE.MeshBasicMaterial({ ...c, color: glow[name] || new THREE.Color(1, .7, .4) }); if (name === 'glow_radio') m.map = atlas; m.color = glow[name] || m.color;
      if (name === 'glow_window') { m.transparent = true; m.blending = THREE.AdditiveBlending; m.depthWrite = false; m.defines = { DT_FOG_ADD: 1 }; m.onBeforeCompile = (s) => { s.uniforms.uWin = U.uWin; s.uniforms.tGlass = U.tGlass;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWu; varying vec3 vWq;').replace('#include <project_vertex>', '#include <project_vertex>\nvWu = uv; vWq = (modelMatrix * vec4(transformed, 1.)).xyz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWin[8]; uniform sampler2D tGlass; varying vec2 vWu; varying vec3 vWq;\n' + WINDOW_GLOW).replace('#include <color_fragment>', 'diffuseColor.rgb *= uWin[int(vColor.r * 8. + .5)] * roomBehind(vColor.r * 8.);'); }; } return m;
    }
    console.warn('[tower] no material for', name); return patch(std({ ...c, color: 0x555555, roughness: .8, metalness: 0 }), kind);
  }
  return { U, glow, all, get(raw, { vc = false, out = false, uv1 = false } = {}) {
    const name = raw.replace('__free', ''), kind = out ? (name === 'towerwall' && uv1 ? 'macro' : 'out') : raw.endsWith('__free') || !uv1 ? 'free' : 'lm', key = name + kind + vc;
    let m = cache.get(key); if (!m) { m = build(name, kind, vc); m.name = name; m.userData.kind = kind; cache.set(key, m); } return m;
  } };
}
