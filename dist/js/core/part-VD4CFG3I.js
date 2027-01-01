// js/render/render-fog.js
import { ShaderChunk, ShaderLib, UniformsLib } from "three";
var FOG = new Float32Array(24);
FOG[0] = 0;
FOG[1] = 6e-4;
FOG[2] = 30;
FOG[3] = 8;
FOG[10] = 1;
var FOG_GLSL = (
  /* glsl */
  `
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
`
);
var SPOT = (
  /* glsl */
  `
float dtWorldY(const in vec3 v) { return cameraPosition.y + dot(viewMatrix[1].xyz, v); }
float dtSpot(const in vec3 lightPos, const in vec3 p, const in vec3 toLight, const in float d, const in float range) {
  float beam = step(100., range), start = beam * dtFog[4].x; // only the lighthouse beam reaches further than 100 m
  float k = exp(-.55 * dtFogDepth(dtWorldY(lightPos), dtWorldY(p), max(d - start, 0.)));
  k *= mix(1., step(start, d), beam);
  if (beam * dtFog[4].y > 0.) k *= 1. - smoothstep(dtFog[4].y - dtFog[4].z, dtFog[4].y, abs(dot(toLight, mat3(viewMatrix) * dtFog[5].xyz)));
  return k;
}
`
);
var patched = false;
function patchChunks() {
  if (patched) return;
  patched = true;
  ShaderChunk.fog_pars_fragment = /* glsl */
  `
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
  ShaderChunk.fog_fragment = /* glsl */
  `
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
  const src = ShaderChunk.lights_pars_begin, call = "light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );";
  if (!src.includes(call) || !src.includes("struct SpotLight {")) console.warn("[render] spot light chunk has changed: fog on spot lights is off");
  else ShaderChunk.lights_pars_begin = src.replace("#if NUM_SPOT_LIGHTS > 0", "#if NUM_SPOT_LIGHTS > 0\n" + FOG_GLSL + SPOT).replace(call, call + "\n			light.color *= dtSpot( spotLight.position, geometryPosition, lVector, lightDistance, spotLight.distance );");
  UniformsLib.fog.dtFog = { value: FOG };
  UniformsLib.lights.dtFog = { value: FOG };
  for (const k in ShaderLib) {
    const u = ShaderLib[k].uniforms;
    if (u && (u.fogColor || u.spotLights)) u.dtFog = { value: FOG };
  }
}
patchChunks();
function adoptMaterials(scene) {
  let n = 0;
  scene.traverse((o) => {
    const m = o.material;
    if (!m) return;
    for (const x of Array.isArray(m) ? m : [m]) if (x.isShaderMaterial && (x.fog || x.lights) && !x.uniforms.dtFog) {
      x.uniforms.dtFog = { value: FOG };
      x.needsUpdate = true;
      n++;
    }
  });
  return n;
}
var layer = (y) => {
  const s = Math.max(FOG[3], 0.01), b = FOG[2] - s, u = Math.min(1, Math.max(0, (y - b) / s));
  return Math.min(y, b) + s * (u - 0.5 * u * u);
};
function fogBetween(ya, yb, d) {
  const dy = yb - ya, h = Math.abs(dy) > 0.05 ? (layer(yb) - layer(ya)) / dy : Math.min(1, Math.max(0, (FOG[2] - ya) / Math.max(FOG[3], 0.01)));
  return Math.exp(-d * (FOG[1] + FOG[0] * h));
}

export {
  FOG,
  FOG_GLSL,
  patchChunks,
  adoptMaterials,
  fogBetween
};
