// js/env/ocean-swash.js
import * as THREE from "three";
var T0 = 9;
var NW = 6;
var SET = [0.5, 0.42, 0.55, 0.46, 0.6, 0.5, 0.58, 1, 1.3, 1.1];
var hash = (n) => {
  let h = Math.imul((n | 0) ^ 1540483477, 374761393);
  h = Math.imul(h ^ h >>> 13, 1274126177);
  return ((h ^ h >>> 16) >>> 0) / 4294967295;
};
var SEA = { now: 0, hs: 0.3, level: 0, pull: 0, bigN: -99, bigAmp: 1 };
var waveAmp = (n) => {
  if (n === SEA.bigN) return SEA.bigAmp;
  const k = (n % 10 + 10) % 10, a = SET[k] * (0.88 + 0.24 * hash(n)) * (1 + 0.15 * Math.sin(n * 0.21)), b = SEA.bigN - n;
  return b === 1 || b === 2 ? a * 0.45 : a;
};
var waveTime = (n) => (n + (hash(n + 7919) - 0.5) * 0.14) * T0;
var waveDur = (a) => T0 * Math.min(1.5, 0.72 + 0.36 * a);
var waveRun = (a) => a > 1.6 ? Math.min(9.8, (1.9 + 1.9 * Math.sqrt(SEA.hs)) * a) : Math.min(6.8, (1.2 + 1.7 * Math.sqrt(SEA.hs)) * a);
var dAtHeight = (y) => y > -1.15 ? y / 0.115 : -10 + (y + 1.15) / 0.16;
var swashBase = () => dAtHeight(SEA.level + 0.05 * SEA.hs) - 0.6 - SEA.pull * 14;
var swashDelay = (x, z) => 0.9 * Math.sin(z * 0.13 + 1.7) + 0.45 * Math.sin(z * 0.31) + 1.2 * Math.sin(Math.min(x, 30) * 0.11);
var shape = (u) => {
  if (u <= 0 || u >= 1) return 0;
  if (u < 0.36) {
    const v2 = 1 - u / 0.36;
    return 1 - v2 * v2;
  }
  const v = (u - 0.36) / 0.64;
  return 1 - v * v;
};
var lobes = (z, p) => 1 + 0.17 * Math.sin(z * 0.36 + p) + 0.09 * Math.sin(z * 0.93 + p * 2.3) + 0.035 * Math.sin(z * 2.7 + p * 3.1);
function swash(z, t = SEA.now) {
  const n0 = Math.floor(t / T0) - 2, dl = swashDelay(40, z);
  let e = 0;
  for (let i = 0; i < NW; i++) {
    const n = n0 + i, a = waveAmp(n), v = waveRun(a) * lobes(z, phaseOf(n)) * shape((t - waveTime(n) - dl) / waveDur(a));
    if (v > e) e = v;
  }
  return swashBase() + e;
}
var swashSpeed = (z, t = SEA.now) => (swash(z, t + 0.05) - swash(z, t - 0.05)) * 10;
var phaseOf = (n) => (n * 2.399963 % 6.2831853 + 6.2831853) % 6.2831853;
function swashFilm(d, z, t = SEA.now) {
  const e = swash(z, t);
  if (d >= e) return 0;
  const up = Math.min(1, Math.max(0, swashSpeed(z, t) * 0.5)), b = e - d, s = Math.min(1, b / 0.3);
  return (0.014 + 0.012 * Math.min(1, b * 0.3) + up * (0.075 * Math.exp(-b * 0.9) + 0.02)) * s * s * (3 - 2 * s);
}
var SWASH_UNIFORMS = { uSwW: { value: Array.from({ length: NW }, () => new THREE.Vector4()) }, uSwP: { value: new Float32Array(NW) }, uSw: { value: new THREE.Vector4() } };
function updateSwash(t) {
  SEA.now = t;
  const n0 = Math.floor(t / T0) - 2, W = SWASH_UNIFORMS.uSwW.value, P = SWASH_UNIFORMS.uSwP.value;
  for (let i = 0; i < NW; i++) {
    const n = n0 + i, a = waveAmp(n);
    W[i].set(t - waveTime(n), a, waveDur(a), waveRun(a));
    P[i] = phaseOf(n);
  }
  const b = swashBase();
  SWASH_UNIFORMS.uSw.value.set(b, Math.max(-17.5, Math.min(-5, b - 4)), SEA.level, SEA.pull);
}
var SWASH_GLSL = (
  /* glsl */
  `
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
`
);

export {
  T0,
  NW,
  SEA,
  waveAmp,
  waveTime,
  waveDur,
  waveRun,
  dAtHeight,
  swashBase,
  swashDelay,
  swash,
  swashSpeed,
  swashFilm,
  SWASH_UNIFORMS,
  updateSwash,
  SWASH_GLSL
};
