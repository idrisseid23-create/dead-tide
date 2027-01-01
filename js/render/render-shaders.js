// The full-screen passes: 1 volumetrics + ambient shade, 2 bloom source + light meter, 3 eye adaption (one pixel), 4 final picture.
// (Bloom's wide levels are the hardware mipmaps of pass 2, so they cost no pass of their own.)
import * as THREE from 'three';
import { FOG, FOG_GLSL } from './render-fog.js';

const VERT = /* glsl */`out vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;
const pass = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
const V2 = () => new THREE.Vector2(), V3 = () => new THREE.Vector3(), V4 = () => new THREE.Vector4(), M4 = () => new THREE.Matrix4(), u = (value) => ({ value });

// Camera ray without a matrix inverse: forward + x * right + y * up, with view depth as the length along forward.
const RAY = /* glsl */`
uniform vec3 camPos, camF, camR, camU; uniform vec2 tanFov, nearFar, uvScale, uvMax; uniform sampler2D tDepth;
vec3 rayOf(vec2 uv) { vec2 n = uv * 2. - 1.; return camF + camR * (n.x * tanFov.x) + camU * (n.y * tanFov.y); }
float rawDepth(vec2 uv) { return texture(tDepth, min(uv * uvScale, uvMax)).r; }
float viewZ(float d) { return nearFar.x * nearFar.y / (nearFar.y - d * (nearFar.y - nearFar.x)); }
`;
export const camUniforms = () => ({ camPos: u(V3()), camF: u(V3()), camR: u(V3()), camU: u(V3()), tanFov: u(V2()), nearFar: u(V2()), uvScale: u(V2()), uvMax: u(V2()), tDepth: u(null) });

// ---------------------------------------------------------------- 1. volumetrics
export const makeVolume = (cam, { ao = 6, wisps = 5 } = {}) => pass(/* glsl */`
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
  if (flashOn) {   // in thick fog the shaft is held back: it must not hide what the flashlight is pointed at
    vec2 h = coneHit(camPos, v, flashPos.xyz, flashDir.xyz, flashPos.w * flashPos.w); float t0 = max(h.x, .25), t1 = min(min(h.y, far), 32.);
    if (t1 > t0) {
      float len = t1 - t0;
      for (int i = 0; i < 24; i++) {
        if (float(i) >= nf) break;
        float f = (float(i) + j) / nf, t = t0 + len * f * f, dt = len / nf * 2. * f;
        vec3 p = camPos + v * t, q = p - flashPos.xyz; float l = length(q), c = dot(q, flashDir.xyz) / l;
        float edge = smoothstep(flashPos.w, 1., c); edge = edge * .25 + .75 * smoothstep(flashDir.w, 1., c);
        float s = .5 / (1. + 7. * dtFog[0].x) * edge / (l * l + 1.6) * phase(-dot(v, flashDir.xyz)) * density(p, t) * lit(flashMap, flashMatrix, p) * exp(-1.5 * dtFogDepth(camPos.y, p.y, max(t - clearAir, 0.))) * dt;
        sum += flashCol * s; float g = s * flashCol.g; wT += t * g; w += g;
      }
    }
  }
  // Glow around bare lamps in thick air: exact integral of 1/d2 along the ray, no steps needed.
  for (int i = 0; i < 4; i++) {
    float I = haloPos[i].w; if (I <= 0.) continue;
    vec3 q = haloPos[i].xyz - camPos; float tc = dot(q, v), h = sqrt(max(dot(q, q) - tc * tc, .0036));
    float g = (atan((far - tc) / h) + atan(tc / h)) / h, m = clamp(tc, 0., far);
    float air = length(q) < clearAir ? min(dtFogAt(haloPos[i].y), .007) : dtFogAt(haloPos[i].y); // a lamp in the same room hangs in room air, not in the fog outside
    sum += haloCol[i] * (I * g * .0796 * air * dtFogT(camPos.y, haloPos[i].y, max(m - clearAir, 0.)));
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
}`, { ...cam, dtFog: u(FOG), tHist: u(null), tNoise: u(null), beamMap: u(null), flashMap: u(null), beamMatrix: u(M4()), flashMatrix: u(M4()), prevVP: u(M4()),
  beamPos: u(V4()), beamDir: u(V4()), flashPos: u(V4()), flashDir: u(V4()), beamCol: u(V3()), flashCol: u(V3()), fogCol: u(V3()), wind: u(V3()), beamShape: u(V4()), beamRight: u(V3()),
  haloPos: u([V4(), V4(), V4(), V4()]), haloCol: u([V3(), V3(), V3(), V3()]), opts: u(V4()), texel: u(V2()), fall: u(0), clearAir: u(0) }, { AO: ao, WISPS: wisps });

// ---------------------------------------------------------------- the sky's haze: one triangle at the far plane, inside the scene
// Haze thickens towards the horizon and a fog bank covers the sky. It is drawn after the sky and before anything see-through,
// so a raindrop close by is not swallowed by the fog behind it. It uses the camera it is drawn with, so cube captures work too.
export const makeSkyHaze = (fogColor) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { dtFog: u(FOG), fogCol: u(fogColor) },
  vertexShader: /* glsl */`out vec3 vRay; void main() { vRay = transpose(mat3(viewMatrix)) * vec3(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1.); gl_Position = vec4(position.xy, 1., 1.); }`,
  fragmentShader: /* glsl */`in vec3 vRay; out vec4 outColor; uniform vec3 fogCol; ${FOG_GLSL}
void main() { vec3 v = normalize(vRay); float up = max(v.y, .012), g = max(dot(v, dtFog[2].xyz), 0.); g *= g; g *= g;
  float t = exp(-dtFog[0].y * min(3000., 90. / up) * 1.6 - dtFog[0].x * max(dtLayer(dtFog[0].z) - dtLayer(cameraPosition.y), 0.) / up); outColor = vec4(fogCol + dtFog[3].rgb * g, 1. - t); }` });

// ---------------------------------------------------------------- 2. bloom source, with log brightness in alpha for the meter
export const makeBloom = (cam) => pass(/* glsl */`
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
}`, { ...cam, tScene: u(null), tVol: u(null), texel: u(V2()), tExp: u(null) });

// ---------------------------------------------------------------- 3. the eye: one pixel, kept on the graphics card
export const makeEye = () => pass(/* glsl */`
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
}`, { tBloom: u(null), tPrev: u(null), opts: u(V4()), rates: u(V2()) });

// ---------------------------------------------------------------- 4. the final picture, everything in one pass
export const makeFinal = (cam) => pass(/* glsl */`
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
  float hot = dot(col, vec3(.2126, .7152, .0722)); if (hot > 1.) col *= (1. + (hot - 1.) / (1. + (hot - 1.) / 4.5)) / hot; // the eye shields itself from a near bright spot: what is lit there keeps its grain
  col = agx(col);
  col = pow(col, vec3(1. / look.x));           // the player's brightness setting
  col = mix(col, fade.rgb, fade.a); col = mix(col, vec3(.93, .97, 1.), flash);
  col = mix(col * 12.92, 1.055 * pow(max(col, 0.), vec3(1. / 2.4)) - .055, step(.0031308, col));
  // Film grain, strongest in the dark greys, and a dither that hides banding.
  uvec3 gs = uvec3(gl_FragCoord.xy, uint(look.w * 48.)) * 1664525u + 1013904223u; gs.x += gs.y * gs.z; gs.y += gs.z * gs.x; gs.z += gs.x * gs.y; gs ^= gs >> 16u; gs.x += gs.y * gs.z; gs.y += gs.z * gs.x; gs.z += gs.x * gs.y; // pcg3d: no patterns
  vec3 g3 = vec3(gs & 0xffffu) / 65535.; float gr = g3.x + g3.y - 1., y = luma(col);
  col += gr * look.y * .027 * smoothstep(0., .08, y) * (1. - .75 * y) * (1. - fade.a) + (g3.z + g3.x - 1.) / 255.;
  outColor = vec4(col, 1.);
}`, { ...cam, dtFog: u(FOG), tScene: u(null), tVol: u(null), tBloom: u(null), tExp: u(null), tNoise: u(null), sceneTexel: u(V2()), volSize: u(V2()), outSize: u(V2()), look: u(V4()), fade: u(V4()), flash: u(0), aa: u(1), clearAir: u(0) });

// A small 3D noise that tiles, for fog patches and rain streaks. 32 cubed, one byte each, made from a fixed seed.
export function makeNoise3D(n = 32) {
  const grid = (g, seed) => { const a = new Float32Array(g * g * g); let s = seed; for (let i = 0; i < a.length; i++) { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6D2B79F5 | 0; a[i] = ((s ^ (s >>> 13)) >>> 0) / 4294967296; } return a; };
  const oct = [[4, .5], [8, .3], [16, .2]].map(([g, w], i) => ({ g, w, a: grid(g, 9173 + i * 77) })), data = new Uint8Array(n * n * n), raw = new Float32Array(n * n * n);
  const sm = (t) => t * t * (3 - 2 * t); let lo = 9, hi = -9;
  for (let z = 0, k = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, k++) {
    let v = 0; for (const { g, w, a } of oct) {
      const fx = x / n * g, fy = y / n * g, fz = z / n * g, i = fx | 0, j = fy | 0, l = fz | 0, tx = sm(fx - i), ty = sm(fy - j), tz = sm(fz - l), I = (i + 1) % g, J = (j + 1) % g, L = (l + 1) % g, at = (p, q, r) => a[p + g * (q + g * r)];
      const mix = (p, q, t) => p + (q - p) * t; v += w * mix(mix(mix(at(i, j, l), at(I, j, l), tx), mix(at(i, J, l), at(I, J, l), tx), ty), mix(mix(at(i, j, L), at(I, j, L), tx), mix(at(i, J, L), at(I, J, L), tx), ty), tz);
    } raw[k] = v; if (v < lo) lo = v; if (v > hi) hi = v;
  }
  for (let i = 0; i < raw.length; i++) data[i] = Math.round((raw[i] - lo) / (hi - lo) * 255);
  const t = new THREE.Data3DTexture(data, n, n, n); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
