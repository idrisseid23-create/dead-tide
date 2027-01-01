// The wave train that reaches the island, and the thin sheet that runs up the beach.
// One numbered wave every T0 seconds: several small, then three large. Pure functions of time, so the
// picture, the sand and the physics always agree. All distances are metres of ground.js coast(): 0 = mean
// waterline, positive = up the beach.
//
//   swash(z, t)        -> where the water's edge is now, in coast() metres (JS, t in game seconds)
//   SWASH_GLSL         -> the same in GLSL: float swash(float z); float swashFilm(float d, float z, out float up)
//   SWASH_UNIFORMS     -> share these with your material: Object.assign(shader.uniforms, SWASH_UNIFORMS)
import * as THREE from 'three';
export const T0 = 9, NW = 6;                 // wave period, waves looked at at once (2 past, 3 to come)
const SET = [.5, .42, .55, .46, .6, .5, .58, 1, 1.3, 1.1];
const hash = (n) => { let h = Math.imul((n | 0) ^ 0x5bd1e995, 374761393); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };

// Live settings, written by ocean.js and tide.js. hs = wave height offshore, level = tide, pull = 0..1 sea drawn out.
export const SEA = { now: 0, hs: .3, level: 0, pull: 0, bigN: -99, bigAmp: 1 };

export const waveAmp = (n) => {
  if (n === SEA.bigN) return SEA.bigAmp;
  const k = ((n % 10) + 10) % 10, a = SET[k] * (.88 + .24 * hash(n)) * (1 + .15 * Math.sin(n * .21)), b = SEA.bigN - n;
  return b === 1 || b === 2 ? a * .45 : a;   // the sea goes quiet before the biggest one
};
export const waveTime = (n) => (n + (hash(n + 7919) - .5) * .14) * T0;               // when wave n reaches the waterline
export const waveDur = (a) => T0 * Math.min(1.5, .72 + .36 * a);                     // how long its sheet lives
export const waveRun = (a) => a > 1.6 ? Math.min(9.8, (1.9 + 1.9 * Math.sqrt(SEA.hs)) * a) : Math.min(6.8, (1.2 + 1.7 * Math.sqrt(SEA.hs)) * a);
export const dAtHeight = (y) => y > -1.15 ? y / .115 : -10 + (y + 1.15) / .16;       // beach profile of ground.js, backwards
export const swashBase = () => dAtHeight(SEA.level + .05 * SEA.hs) - .6 - SEA.pull * 14;
// Waves do not land everywhere at once.
export const swashDelay = (x, z) => .9 * Math.sin(z * .13 + 1.7) + .45 * Math.sin(z * .31) + 1.2 * Math.sin(Math.min(x, 30) * .11);
const shape = (u) => { if (u <= 0 || u >= 1) return 0; if (u < .36) { const v = 1 - u / .36; return 1 - v * v; } const v = (u - .36) / .64; return 1 - v * v; };
const lobes = (z, p) => 1 + .17 * Math.sin(z * .36 + p) + .09 * Math.sin(z * .93 + p * 2.3) + .035 * Math.sin(z * 2.7 + p * 3.1);

export function swash(z, t = SEA.now) {
  const n0 = Math.floor(t / T0) - 2, dl = swashDelay(40, z); let e = 0;
  for (let i = 0; i < NW; i++) { const n = n0 + i, a = waveAmp(n), v = waveRun(a) * lobes(z, phaseOf(n)) * shape((t - waveTime(n) - dl) / waveDur(a)); if (v > e) e = v; }
  return swashBase() + e;
}
export const swashSpeed = (z, t = SEA.now) => (swash(z, t + .05) - swash(z, t - .05)) * 10;   // m/s, + = rushing up
const phaseOf = (n) => (((n * 2.399963) % 6.2831853) + 6.2831853) % 6.2831853;
// Thickness of the sheet at d. Thick nose going up, thin skin coming back.
export function swashFilm(d, z, t = SEA.now) {
  const e = swash(z, t); if (d >= e) return 0;
  const up = Math.min(1, Math.max(0, swashSpeed(z, t) * .5)), b = e - d, s = Math.min(1, b / .3);
  return (.014 + .012 * Math.min(1, b * .3) + up * (.075 * Math.exp(-b * .9) + .02)) * s * s * (3 - 2 * s);
}

export const SWASH_UNIFORMS = { uSwW: { value: Array.from({ length: NW }, () => new THREE.Vector4()) }, uSwP: { value: new Float32Array(NW) }, uSw: { value: new THREE.Vector4() } };
// uSwW: age at the waterline, size, life, run. uSwP: lobe phase. uSw: resting edge d, join d, tide level, pull.
export function updateSwash(t) {
  SEA.now = t; const n0 = Math.floor(t / T0) - 2, W = SWASH_UNIFORMS.uSwW.value, P = SWASH_UNIFORMS.uSwP.value;
  for (let i = 0; i < NW; i++) { const n = n0 + i, a = waveAmp(n); W[i].set(t - waveTime(n), a, waveDur(a), waveRun(a)); P[i] = phaseOf(n); }
  const b = swashBase(); SWASH_UNIFORMS.uSw.value.set(b, Math.max(-17.5, Math.min(-5, b - 4)), SEA.level, SEA.pull);
}
export const SWASH_GLSL = /* glsl */`
#ifndef SWASH_DEF
#define SWASH_DEF
uniform vec4 uSwW[${NW}]; uniform float uSwP[${NW}]; uniform vec4 uSw;
float swDelay(vec2 p){ return .9*sin(p.y*.13+1.7)+.45*sin(p.y*.31)+1.2*sin(min(p.x,30.)*.11); }
float swShape(float u){ if(u<=0.||u>=1.) return 0.; float v=u<.36?1.-u/.36:(u-.36)/.64; return 1.-v*v; }
float swLobes(float z,float p){ return 1.+.17*sin(z*.36+p)+.09*sin(z*.93+p*2.3)+.035*sin(z*2.7+p*3.1); }
float swashAt(float z,float dt){ float dl=swDelay(vec2(40.,z))-dt, e=0.; for(int i=0;i<${NW};i++) e=max(e,uSwW[i].w*swLobes(z,uSwP[i])*swShape((uSwW[i].x-dl)/uSwW[i].z)); return uSw.x+e; }
float swash(float z){ return swashAt(z,0.); }
float swashFilm(float d,float z,out float up){ float e=swash(z); up=clamp((swashAt(z,.05)-swashAt(z,-.05))*5.,0.,1.); float b=e-d; if(b<=0.) return 0.; float s=min(1.,b/.3);
  return (.014+.012*min(1.,b*.3)+up*(.075*exp(-b*.9)+.02))*s*s*(3.-2.*s); }
#endif
`;
