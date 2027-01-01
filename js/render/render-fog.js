// One fog for everything. This file patches three.js shader chunks ONCE, when it is first imported, so that every
// built-in material (and every ShaderMaterial that includes the fog and light chunks) gets the same height fog,
// and so that both spot lights fade through that fog and the lighthouse beam gets its real shape.
//
// Why patch: the volumetric pass (render-shaders.js) marches the same fog. If materials used another formula, a rock
// and the air in front of it would not match.
//
// For other builders:
// - Built-in materials need nothing. `material.fog = false` switches fog off for one material.
// - ShaderMaterial: uniforms: UniformsUtils.merge([UniformsLib.fog, UniformsLib.lights, {...yours}]), fog: true, and the
//   usual #include <fog_pars_fragment> / <fog_fragment> (vertex: <fog_pars_vertex>, <fog_vertex>).
// - Additive materials: add `defines: { DT_FOG_ADD: 1 }`. They are then only dimmed by fog, never tinted.
// - Glow that the fog should swallow less: defines: { DT_FOG_K: '0.5' }.
// - In your own shader code you may call dtFogT(ya, yb, dist): how much light survives `dist` metres between two heights.
// - The sky is fogged by one far-plane triangle (makeSkyHaze). A sky dome must use fog:false and depthWrite:false.
//
// The uniform is one shared Float32Array: three's cloneUniforms copies typed arrays by reference, so one write here
// reaches every material.
import { ShaderChunk, ShaderLib, UniformsLib } from 'three';

// [0] layer density, haze density, layer top, soft edge     [1] 2/width, 2/height, 1/P00, 1/P11 of the scene view
// [2] direction to the glow (moon), metres of clear air round the eye (indoors)                     [3] glow colour, 1 = on
// [4] beam: start distance, strip half width (0 = cone), soft edge, -   [5] beam's right-hand direction, -
export const FOG = new Float32Array(24);
FOG[0] = 0; FOG[1] = .0006; FOG[2] = 30; FOG[3] = 8; FOG[10] = 1;

export const FOG_GLSL = /* glsl */`
#ifndef DT_FOG_PARS
#define DT_FOG_PARS
uniform vec4 dtFog[6];
// Integral of the layer's profile up to height y: full density low down, fading to nothing at the top.
float dtLayer(float y) { float s = max(dtFog[0].w, .01), b = dtFog[0].z - s, u = clamp((y - b) / s, 0., 1.); return min(y, b) + s * (u - .5 * u * u); }
float dtFogAt(float y) { return dtFog[0].y + dtFog[0].x * clamp((dtFog[0].z - y) / max(dtFog[0].w, .01), 0., 1.); }
float dtFogDepth(float ya, float yb, float d) {
  float dy = yb - ya;
  return abs(dy) > .05 ? d * (dtFog[0].y + dtFog[0].x * (dtLayer(yb) - dtLayer(ya)) / dy) : d * dtFogAt(.5 * (ya + yb));
}
float dtFogT(float ya, float yb, float d) { return exp(-dtFogDepth(ya, yb, d)); }
#endif
`;

// Light on its way through fog: most of it is scattered forwards, so it dies more slowly than the picture does.
const SPOT = /* glsl */`
float dtWorldY(const in vec3 v) { return cameraPosition.y + dot(viewMatrix[1].xyz, v); }
float dtSpot(const in vec3 lightPos, const in vec3 p, const in vec3 toLight, const in float d, const in float range) {
  float beam = step(100., range), start = beam * dtFog[4].x; // only the lighthouse beam reaches further than 100 m
  float k = exp(-.55 * dtFogDepth(dtWorldY(lightPos), dtWorldY(p), max(d - start, 0.)));
  k *= mix(1., step(start, d), beam);
  k *= mix(d * d / (d * d + .9), 1., beam); // a torch is a dish, not a point: close to it the light stops growing
  if (beam * dtFog[4].y > 0.) k *= 1. - smoothstep(dtFog[4].y - dtFog[4].z, dtFog[4].y, abs(dot(toLight, mat3(viewMatrix) * dtFog[5].xyz)));
  return k;
}
`;

let patched = false;
export function patchChunks() {
  if (patched) return; patched = true;
  ShaderChunk.fog_pars_fragment = /* glsl */`
#ifdef USE_FOG
  uniform vec3 fogColor; varying float vFogDepth;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear; uniform float fogFar;
  #endif
  ${FOG_GLSL}
  #ifndef DT_FOG_K
    #define DT_FOG_K 1.
  #endif
#endif`;
  // The view position comes back from gl_FragCoord, so no extra varying is needed and old vertex shaders still fit.
  ShaderChunk.fog_fragment = /* glsl */`
#ifdef USE_FOG
  if (dtFog[3].w > .5) {
    vec3 dtV = vec3((gl_FragCoord.xy * dtFog[1].xy - 1.) * dtFog[1].zw * vFogDepth, -vFogDepth);
    float dtD = max(length(dtV), 1e-3), dtT = pow(dtFogT(cameraPosition.y, cameraPosition.y + dot(viewMatrix[1].xyz, dtV), max(dtD - dtFog[2].w, 0.)), DT_FOG_K);
    #ifdef DT_FOG_ADD
      gl_FragColor.rgb *= dtT;
    #else
      float dtG = max(dot(dtV / dtD, mat3(viewMatrix) * dtFog[2].xyz), 0.); dtG *= dtG; dtG *= dtG;
      gl_FragColor.rgb = mix(fogColor + dtFog[3].rgb * dtG, gl_FragColor.rgb, dtT);
    #endif
  } else {
    #ifdef FOG_EXP2
      float fogFactor = 1. - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    #else
      float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
    #endif
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
  }
#endif`;
  // Spot lights. If a later three.js words this differently, nothing is replaced and a warning says so.
  const src = ShaderChunk.lights_pars_begin, call = 'light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );';
  if (!src.includes(call) || !src.includes('struct SpotLight {')) console.warn('[render] spot light chunk has changed: fog on spot lights is off');
  else ShaderChunk.lights_pars_begin = src
    .replace('#if NUM_SPOT_LIGHTS > 0', '#if NUM_SPOT_LIGHTS > 0\n' + FOG_GLSL + SPOT)
    .replace(call, call + '\n\t\t\tlight.color *= dtSpot( spotLight.position, geometryPosition, lVector, lightDistance, spotLight.distance );');
  // No surface is darker than 0.02 or brighter than 0.8 of the light that falls on it, whatever its picture, tint, dirt and wetness make of it: nothing real is. The sea (DT_SEA) has its own colour of depth.
  for (const k of ['lights_physical_fragment', 'lights_lambert_fragment', 'lights_phong_fragment']) if (ShaderChunk[k] && !ShaderChunk[k].includes('dtAlb')) ShaderChunk[k] = `#ifndef DT_SEA
  { float dtAlb = dot( diffuseColor.rgb, vec3( .2126, .7152, .0722 ) ); diffuseColor.rgb = ( diffuseColor.rgb + max( 0., .02 - dtAlb ) ) * min( 1., .8 / max( dtAlb, .02 ) ); }
#endif
` + ShaderChunk[k];
  // ShaderLib took copies of the chunk text when three.js loaded only through #include, so the chunks above are enough;
  // the uniforms, though, were merged already and must be added to each.
  UniformsLib.fog.dtFog = { value: FOG }; UniformsLib.lights.dtFog = { value: FOG };
  for (const k in ShaderLib) { const u = ShaderLib[k].uniforms; if (u && (u.fogColor || u.spotLights)) u.dtFog = { value: FOG }; }
}
patchChunks();

// ShaderMaterials that list three's fog uniforms by hand miss ours: add them before their first compile.
export function adoptMaterials(scene) {
  let n = 0;
  scene.traverse(o => { const m = o.material; if (!m) return; for (const x of Array.isArray(m) ? m : [m]) if (x.isShaderMaterial && (x.fog || x.lights) && !x.uniforms.dtFog) { x.uniforms.dtFog = { value: FOG }; x.needsUpdate = true; n++; } });
  return n;
}

// The same numbers on the processor, for game code and for the fog colour.
const layer = (y) => { const s = Math.max(FOG[3], .01), b = FOG[2] - s, u = Math.min(1, Math.max(0, (y - b) / s)); return Math.min(y, b) + s * (u - .5 * u * u); };
export function fogBetween(ya, yb, d) { const dy = yb - ya, h = Math.abs(dy) > .05 ? (layer(yb) - layer(ya)) / dy : Math.min(1, Math.max(0, (FOG[2] - ya) / Math.max(FOG[3], .01))); return Math.exp(-d * (FOG[1] + FOG[0] * h)); }
