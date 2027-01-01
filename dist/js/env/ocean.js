import {
  arcIndex,
  showArc,
  viewArc
} from "../core/part-3VW7GPAU.js";
import {
  NW,
  SEA,
  SWASH_GLSL,
  SWASH_UNIFORMS,
  T0,
  swash,
  swashBase,
  swashDelay,
  swashFilm,
  swashSpeed,
  updateSwash
} from "../core/part-UD7KPWSJ.js";
import {
  SKY_GLSL,
  SKY_UNIFORMS
} from "../core/part-WS6F7EP6.js";
import {
  beachAt,
  coast,
  groundHeight
} from "../core/part-XLOGB446.js";
import "../core/part-QM752ERP.js";
import {
  makeRng
} from "../core/part-2SAEKNQP.js";
import "../core/part-M3WFDSJA.js";

// js/env/ocean.js
import * as THREE5 from "three";

// js/env/ocean-bake.js
import * as THREE from "three";
var N = 256;
var SPAN = 230;
var HALF = SPAN / 2;
var CELL = SPAN / N;
var G = 9.81;
var W0 = 2 * Math.PI / T0;
function waveNumber(w, h) {
  const k0 = w * w / G;
  let k = Math.max(k0, w / Math.sqrt(G * h));
  for (let i = 0; i < 12; i++) k = k0 / Math.tanh(Math.max(1e-4, k * h)) * 0.5 + k * 0.5;
  return k;
}
var sm = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
var beachWide = (x, z) => sm(24, 30, x) * sm(-4.5 - Math.max(0, x - 44) * 0.25, -0.5, z) * (1 - sm(22, 26.5 + Math.max(0, x - 44) * 0.25, z));
function bake() {
  const A = new Float32Array(N * N * 4), B = new Float32Array(N * N * 4), T = new Float32Array(N * N), C = new Float32Array(N * N);
  const at = (i) => (i + 0.5) * CELL - HALF;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = at(i), z = at(j), q = j * N + i, r = Math.hypot(x, z), d = coast(x, z);
    let h = groundHeight(x, z);
    const deep = sm(74, 112, r);
    h = h * (1 - deep) - 60 * deep;
    A[q * 4] = h;
    A[q * 4 + 1] = d;
    A[q * 4 + 3] = beachWide(x, z);
    const dep = Math.max(0.3, -h), k = waveNumber(W0, dep);
    C[q] = k / W0;
    T[q] = h > -0.02 || d > 0 ? 0 : 1e3;
  }
  const sweep = (i0, i1, di, j0, j1, dj) => {
    for (let j = j0; j !== j1; j += dj) for (let i = i0; i !== i1; i += di) {
      const q = j * N + i;
      if (T[q] === 0) continue;
      const a = Math.min(i > 0 ? T[q - 1] : 1e3, i < N - 1 ? T[q + 1] : 1e3), b = Math.min(j > 0 ? T[q - N] : 1e3, j < N - 1 ? T[q + N] : 1e3), s = C[q] * CELL, m = Math.min(a, b), e = Math.abs(a - b);
      const t = e >= s ? m + s : (a + b + Math.sqrt(2 * s * s - e * e)) / 2;
      if (t < T[q]) T[q] = t;
    }
  };
  for (let r = 0; r < 3; r++) {
    sweep(0, N, 1, 0, N, 1);
    sweep(N - 1, -1, -1, 0, N, 1);
    sweep(N - 1, -1, -1, N - 1, -1, -1);
    sweep(0, N, 1, N - 1, -1, -1);
  }
  let S2 = T, U = new Float32Array(N * N);
  for (let r = 0; r < 3; r++) {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), c = Math.max(0, j - 1), e = Math.min(N - 1, j + 1);
      U[j * N + i] = (S2[j * N + i] * 2 + S2[j * N + a] + S2[j * N + b] + S2[c * N + i] + S2[e * N + i]) / 6;
    }
    [S2, U] = [U, S2];
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const q = j * N + i, a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), c = Math.max(0, j - 1), e = Math.min(N - 1, j + 1);
    A[q * 4 + 2] = S2[q];
    B[q * 4] = (S2[j * N + b] - S2[j * N + a]) / ((b - a) * CELL);
    B[q * 4 + 1] = (S2[e * N + i] - S2[c * N + i]) / ((e - c) * CELL);
    B[q * 4 + 2] = Math.hypot(at(i), at(j)) < 84 ? beachAt(at(i), at(j)) : 0;
  }
  return { A, B };
}
function textures({ A, B }) {
  const mk = (src) => {
    const h = new Uint16Array(src.length);
    for (let i = 0; i < src.length; i++) {
      h[i] = THREE.DataUtils.toHalfFloat(src[i]);
      src[i] = THREE.DataUtils.fromHalfFloat(h[i]);
    }
    const t = new THREE.DataTexture(h, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  };
  return [mk(A), mk(B)];
}
function sample(M, x, z, out) {
  const u = Math.min(N - 1.001, Math.max(0, (x + HALF) / CELL - 0.5)), v = Math.min(N - 1.001, Math.max(0, (z + HALF) / CELL - 0.5)), i = u | 0, j = v | 0, a = u - i, b = v - j, q = (j * N + i) * 4, r = q + N * 4, w0 = (1 - a) * (1 - b), w1 = a * (1 - b), w2 = (1 - a) * b, w3 = a * b, A = M.A, B = M.B;
  out.h = A[q] * w0 + A[q + 4] * w1 + A[r] * w2 + A[r + 4] * w3;
  out.d = A[q + 1] * w0 + A[q + 5] * w1 + A[r + 1] * w2 + A[r + 5] * w3;
  out.tc = A[q + 2] * w0 + A[q + 6] * w1 + A[r + 2] * w2 + A[r + 6] * w3;
  out.b = A[q + 3] * w0 + A[q + 7] * w1 + A[r + 3] * w2 + A[r + 7] * w3;
  out.gx = B[q] * w0 + B[q + 4] * w1 + B[r] * w2 + B[r + 4] * w3;
  out.gz = B[q + 1] * w0 + B[q + 5] * w1 + B[r + 1] * w2 + B[r + 5] * w3;
  return out;
}

// js/env/ocean-waves.js
import * as THREE2 from "three";
var NG = 32;
var NSWELL = 5;
var DEEP = 60;
var TAU = Math.PI * 2;
var clamp = (v, a, b) => Math.min(b, Math.max(a, v));
var sm2 = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
var frac = (v) => v - Math.floor(v);
var hash = (n) => frac(Math.sin(n * 127.1 + 11.7) * 43758.5453);
var om = new Float64Array(NG);
var dw = new Float64Array(NG);
var kn = new Float64Array(NG);
var off = new Float64Array(NG);
var ph0 = new Float64Array(NG);
for (let i = 0; i < NG; i++) {
  om[i] = i < NSWELL ? W0 * (0.8 + 0.1 * i) : 0.94 * Math.pow(5.15 / 0.94, (i - NSWELL) / (NG - 1 - NSWELL)) * (1 + (hash(i) - 0.5) * 0.03);
  ph0[i] = i < NSWELL ? 0 : hash(i + 50) * TAU;
  kn[i] = waveNumber(om[i], DEEP);
}
for (let i = 0; i < NG; i++) dw[i] = i < NSWELL ? 0.1 * W0 : (om[Math.min(NG - 1, i + 1)] - om[i - 1]) / (i === NG - 1 ? 1 : 2);
for (let i = 0; i < NG; i++) {
  const u = i < NSWELL ? [0.3, 0.8, 0.5, 0.2, 0.7][i] : frac(0.5 + (i - NSWELL) * 0.61803), g = Math.sign(u - 0.5) * Math.sqrt(Math.max(0, -1.57 * Math.log(1 - Math.min(0.97, Math.abs(2 * u - 1)) ** 2)));
  off[i] = clamp(g, -1.9, 1.9) * (i < NSWELL ? 0.13 : 0.3 + 0.42 * (i - NSWELL) / (NG - NSWELL));
}
function jonswap(w, U, F) {
  const a = 0.076 * Math.pow(U * U / (F * G), 0.22), wp = 22 * Math.cbrt(G * G / (U * F)), s = w <= wp ? 0.07 : 0.09, r = Math.exp(-((w - wp) ** 2) / (2 * s * s * wp * wp));
  return a * G * G / w ** 5 * Math.exp(-1.25 * (wp / w) ** 4) * Math.pow(3.3, r);
}
var waves = {
  amp: new Float64Array(NG),
  target: new Float64Array(NG),
  kx: new Float64Array(NG),
  kz: new Float64Array(NG),
  ph: new Float64Array(NG),
  seaDir: 4,
  swellDir: 4.3,
  blow: 0,
  hs: 0.3,
  chop: 1,
  mss: 0,
  brk0: 0.5,
  brk1: 0.4,
  maps: null,
  boil: new THREE2.Vector4(0, 0, 1, 0),
  near: 0.5,
  // U wind, dir heading the wind blows TOWARDS. rate 0 = jump there at once
  wind(U, dir, dt, jump = false) {
    const long = clamp((U - 7) * 16, 0, 240);
    this.blow = jump ? long : this.blow < long ? Math.min(long, this.blow + dt) : Math.max(long, this.blow - dt * 0.6);
    const F = (25 + this.blow * 0.5) * 1e3, u = Math.max(0.6, U);
    let e = 0, ka = 0, mss = 0, fold = 0;
    for (let i = 0; i < NG; i++) {
      let E = jonswap(om[i], u, F) * dw[i];
      if (i < NSWELL) {
        const q = 0.049 * [0.45, 0.9, 1, 0.8, 0.4][i];
        E += q * q * 0.5;
      }
      const a = Math.sqrt(2 * E);
      this.target[i] = a;
      const up = a > this.amp[i], big = 1 - i / NG, tau = up ? 8 + 55 * big * big : 10 + 120 * big;
      this.amp[i] += (a - this.amp[i]) * (jump ? 1 : 1 - Math.exp(-dt / tau));
      e += this.amp[i] ** 2 / 2;
      ka += kn[i] * this.amp[i];
      mss += (kn[i] * this.amp[i]) ** 2 / 2;
      if (i < 24) fold += (kn[i] * this.amp[i]) ** 2 / 2;
    }
    const turn = (from, rate) => {
      let d = ((dir - from + Math.PI) % TAU + TAU) % TAU - Math.PI;
      return from + (jump ? d : clamp(d, -rate * dt, rate * dt));
    };
    this.seaDir = turn(this.seaDir, 6e-3);
    this.swellDir = turn(this.swellDir, 12e-4);
    this.hs = 4 * Math.sqrt(e);
    this.chop = Math.min(1 + 0.3 * sm2(8, 20, U), 1.55 / (ka + 0.01));
    this.mss = mss;
    SEA.hs = this.hs;
    this.near = 0.32 + 0.5 * this.hs;
    const sd = this.chop * Math.sqrt(fold), z = 2.3 - 1.3 * sm2(7, 23, U);
    this.brk0 = 1 - z * sd;
    this.brk1 = this.brk0 - 1.7 * sd - 0.01;
    for (let i = 0; i < NG; i++) {
      const mix = i < NSWELL ? 0 : clamp((i - NSWELL) / 8, 0, 1), a = this.swellDir + Math.atan2(Math.sin(this.seaDir - this.swellDir), Math.cos(this.seaDir - this.swellDir)) * mix + off[i];
      this.kx[i] = Math.sin(a) * kn[i];
      this.kz[i] = -Math.cos(a) * kn[i];
    }
  },
  time(t) {
    for (let i = 0; i < NG; i++) this.ph[i] = (om[i] * t + ph0[i]) % TAU;
    SEA.now = t;
  }
};
var S = { h: 0, d: 0, tc: 0, b: 0, gx: 0, gz: 0 };
var edgeBlend = (x, z) => sm2(HALF, HALF - 12, Math.max(Math.abs(x), Math.abs(z)));
function seaAt(x0, z0, o) {
  const inMap = edgeBlend(x0, z0);
  let f = 1, fx = 0, fz = 0, y = SEA.level;
  const W = waves, t = SEA.now;
  if (inMap > 0) {
    sample(W.maps, x0, z0, S);
    const wb = sm2(8, 5.5, S.tc), drop = SEA.pull * 1.95 * sm2(13, 5, S.tc), lift = 0.05 * SEA.hs * sm2(9, 4, S.tc);
    y += (lift - drop) * inMap;
    const dep = Math.max(0, SEA.level + lift - drop - S.h);
    f = 1 - inMap + inMap * sm2(0, 1, dep / (1 + 0.9 * W.hs)) * (1 - 0.9 * wb * S.b);
    if (wb > 0 && dep > 0) {
      const T = W.train, lean = Math.hypot(S.gx, S.gz) + 1e-4;
      trainAt(dep, S.tc, swashDelay(x0, z0), t, T);
      const k = wb * (0.3 + 0.7 * S.b) * inMap;
      y += T.y * k;
      fx -= S.gx / lean * T.y * 0.55 * k;
      fz -= S.gz / lean * T.y * 0.55 * k;
    }
  }
  let ey = 0, ex = 0, ez = 0;
  for (let i = 0; i < NG; i++) {
    const a = W.amp[i];
    if (a < 1e-4) continue;
    const kx = W.kx[i], kz = W.kz[i], th = kx * x0 + kz * z0 - W.ph[i], m = a * W.chop / kn[i] * Math.sin(th);
    ey += a * Math.cos(th);
    ex -= kx * m;
    ez -= kz * m;
  }
  const B = W.boil;
  if (B.w > 0) {
    const r2 = ((x0 - B.x) ** 2 + (z0 - B.y) ** 2) / (B.z * B.z);
    if (r2 < 9) ey += B.w * 0.5 * Math.exp(-r2 * 1.4);
  }
  o.y = y + ey * f;
  o.x = x0 + ex * f + fx;
  o.z = z0 + ez * f + fz;
  o.ground = inMap > 0 ? S.h : -60;
  o.f = f;
  return o;
}
waves.train = { y: 0, brk: 0 };
function trainAt(dep, tc, dl, t, o) {
  const ks = clamp(Math.pow(dep / 5, -0.25), 0.8, 1.5), cap = 0.78 * dep, near = sm2(5.5, 1, tc), tf = 1.5 - 1.04 * near, tb = 1.6 + 0.5 * near;
  let y = 0, br = 0;
  for (let i = 0; i < NW; i++) {
    const w = SWASH_UNIFORMS.uSwW.value[i], a = w.x + (t - waves.stamp) - dl + tc;
    if (a < -5 || a > 7) continue;
    const raw = waves.near * w.y * ks, H = Math.min(raw, cap), q = a < 0 ? a / tf : a / tb, g = Math.exp(-q * q) - 0.14 * Math.exp(-((a - 3.6) ** 2) / 3);
    y += H * g;
    const b = sm2(0.8, 1.25, raw / (cap + 1e-3)) * Math.exp(-q * q);
    if (b > br) br = b;
  }
  o.y = y;
  o.brk = br;
}
waves.stamp = 0;
var P = { x: 0, y: 0, z: 0, ground: 0, f: 1 };
function heightAt(x, z) {
  let x0 = x, z0 = z;
  for (let i = 0; i < 5; i++) {
    seaAt(x0, z0, P);
    const ex = x - P.x, ez = z - P.z;
    x0 += ex;
    z0 += ez;
    if (ex * ex + ez * ez < 1e-5) break;
  }
  seaAt(x0, z0, P);
  let y = P.y;
  if (Math.abs(x) < HALF && Math.abs(z) < HALF) {
    sample(waves.maps, x, z, S);
    if (S.b > 0.5 && S.d > swashBase() - 4) {
      const f = swashFilm(S.d, z, SEA.now);
      if (f > 0) y = Math.max(y, S.h + f);
      else if (S.d > swash(z, SEA.now)) y = Math.min(y, S.h - 0.05);
    }
  }
  return y;
}
var WAVE_UNIFORMS = { uWave: { value: Array.from({ length: NG }, () => new THREE2.Vector4()) }, uSea: { value: new THREE2.Vector4() }, uSea2: { value: new THREE2.Vector4() }, uMapA: { value: null }, uMapB: { value: null }, uBoil: { value: waves.boil }, uBreak: { value: new THREE2.Vector2(0.5, 0.4) }, ...SWASH_UNIFORMS };
function uploadWaves() {
  const a = WAVE_UNIFORMS.uWave.value;
  for (let i = 0; i < NG; i++) a[i].set(waves.kx[i], waves.kz[i], waves.amp[i], waves.ph[i]);
  WAVE_UNIFORMS.uBreak.value.set(waves.brk0, waves.brk1);
  WAVE_UNIFORMS.uSea.value.set(SEA.level, waves.hs, waves.chop, waves.near);
}
var SEA_GLSL = (
  /* glsl */
  `
${SWASH_GLSL}
uniform vec4 uWave[${NG}]; uniform vec4 uSea; uniform vec2 uBreak; uniform sampler2D uMapA, uMapB; uniform vec4 uBoil;
float sst(float a,float b,float v){ float t=clamp((v-a)/(b-a),0.,1.); return t*t*(3.-2.*t); }
float seaMapped(vec2 p){ return sst(${HALF.toFixed(1)},${(HALF - 12).toFixed(1)},max(abs(p.x),abs(p.y))); }
vec2 seaUV(vec2 p){ return (p+${HALF.toFixed(1)})/${(HALF * 2).toFixed(1)}; }
// y: height, z: its slope in time, x: how broken (0..1)
vec3 seaTrain(float dep,float tc,float dl){
  float ks=clamp(pow(dep/5.,-.25),.8,1.5), cap=.78*dep, near=sst(5.5,1.,tc), tf=1.5-1.04*near, tb=1.6+.5*near; vec3 r=vec3(0.);
  for(int i=0;i<${NW};i++){ float a=uSwW[i].x-dl+tc; if(a<-5.||a>7.) continue; float raw=uSea.w*uSwW[i].y*ks, H=min(raw,cap), w=a<0.?tf:tb, q=a/w, e=exp(-q*q), e2=.14*exp(-(a-3.6)*(a-3.6)/3.);
    r.y+=H*(e-e2); r.z+=H*(-2.*q/w*e+e2*(a-3.6)*.6667); r.x=max(r.x,sst(.8,1.25,raw/(cap+.001))*e); }
  return r; }
// Shared first half: water level, strength of the ocean waves here, push and height of the shoreward train.
struct SeaLocal { float lvl, f, ground, d, tc, beach, dep, wb, brk, trainY, trainT; vec2 g; };
SeaLocal seaLocal(vec2 p){
  SeaLocal s; s.lvl=uSea.x; s.f=1.; s.ground=-60.; s.d=-99.; s.tc=30.; s.beach=0.; s.dep=60.; s.wb=0.; s.brk=0.; s.trainY=0.; s.trainT=0.; s.g=vec2(0.);
  float m=seaMapped(p); if(m<=0.) return s;
  vec4 A=texture2D(uMapA,seaUV(p)); vec2 B=texture2D(uMapB,seaUV(p)).xy; s.ground=A.x; s.d=A.y; s.tc=A.z; s.beach=A.w; s.g=B;
  s.wb=sst(8.,5.5,A.z); float drop=uSw.w*1.95*sst(13.,5.,A.z), lift=.05*uSea.y*sst(9.,4.,A.z); s.lvl+=(lift-drop)*m;
  s.dep=max(0.,uSea.x+lift-drop-A.x); s.f=1.-m+m*sst(0.,1.,s.dep/(1.+.9*uSea.y))*(1.-.9*s.wb*A.w);
  if(s.wb>0.&&s.dep>0.){ vec3 t=seaTrain(s.dep,A.z,swDelay(p)); float k=s.wb*(.3+.7*A.w)*m; s.trainY=t.y*k; s.trainT=t.z*k; s.brk=t.x*k; }
  return s; }
float seaBoil(vec2 p){ if(uBoil.w<=0.) return 0.; vec2 q=p-uBoil.xy; float r=dot(q,q)/(uBoil.z*uBoil.z); return r<9.?uBoil.w*.5*exp(-r*1.4):0.; }
// Where the particle resting at p is now. cell = size of the mesh here: waves too small for it fade out.
vec3 seaAt(vec2 p,float cell,SeaLocal s){
  vec3 e=vec3(0.);
  for(int i=0;i<${NG};i++){ vec4 w=uWave[i]; float ik=inversesqrt(dot(w.xy,w.xy)), a=w.z*(1.-sst(.2,.45,cell*.159155/ik)); float th=dot(w.xy,p)-w.w, m=a*uSea.z*ik*sin(th); e.y+=a*cos(th); e.xz-=w.xy*m; }
  e.y+=seaBoil(p); e*=s.f; vec2 lean=s.g/(length(s.g)+1e-4)*s.trainY*.55; return vec3(p.x+e.x-lean.x,s.lvl+e.y+s.trainY,p.y+e.z-lean.y); }
`
);

// js/env/ocean-sim.js
import * as THREE3 from "three";
var RIP = 17.3;
var FW = 150;
var NR = 40;
var TAU2 = Math.PI * 2;
var SIM_UNIFORMS = { uRip: { value: null }, uRipAmt: { value: new THREE3.Vector4(1, 0, 0, 0) }, uFoamMap: { value: null }, uFoamAt: { value: new THREE3.Vector3(0, 0, 1 / FW) }, uBursts: { value: Array.from({ length: 8 }, () => new THREE3.Vector4(0, 0, 1, 0)) }, uWind: { value: new THREE3.Vector4(1, 0, 0, 0) } };
var VS = "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }";
function createSim(ctx, rng) {
  const r = ctx.renderer, high = ctx.quality.name !== "low", rs = high ? 256 : 128, fs = high ? 256 : 192;
  const opt = { type: THREE3.HalfFloatType, format: THREE3.RGBAFormat, depthBuffer: false, stencilBuffer: false, magFilter: THREE3.LinearFilter };
  const rip = new THREE3.WebGLRenderTarget(rs, rs, { ...opt, wrapS: THREE3.RepeatWrapping, wrapT: THREE3.RepeatWrapping, generateMipmaps: true, minFilter: THREE3.LinearMipmapLinearFilter, anisotropy: high ? 8 : 4 });
  let fa = new THREE3.WebGLRenderTarget(fs, fs, { ...opt, minFilter: THREE3.LinearFilter }), fb = fa.clone();
  const rw = Array.from({ length: NR }, () => new THREE3.Vector4()), base = [];
  for (let i = 0; i < NR; i++) {
    const n = (5.3 + rng() * 0.8) * Math.pow(20, i / (NR - 1)), a = (rng() + rng() + rng() - 1.5) * 2.3;
    base.push({ n, a, ph: rng() * TAU2, w: 0, amp: 0, last: -9 });
  }
  const quad = new THREE3.Mesh(new THREE3.PlaneGeometry(2, 2)), cam = new THREE3.Camera();
  quad.frustumCulled = false;
  const ripM = new THREE3.ShaderMaterial({ uniforms: { uR: { value: rw } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: VS, fragmentShader: `uniform vec4 uR[${NR}]; varying vec2 vUv; void main(){ vec4 o=vec4(0.); for(int i=0;i<${NR};i++){ vec4 w=uR[i]; float t=dot(w.xy,vUv)-w.w, s=sin(t), c=cos(t); o.xy-=w.xy*${(1 / RIP).toFixed(5)}*w.z*s; o.w+=w.z*c; } o.z=dot(o.xy,o.xy); gl_FragColor=o; }` });
  const shift = new THREE3.Vector2(), fu = { ...WAVE_UNIFORMS, ...SIM_UNIFORMS, uOld: { value: null }, uShift: { value: shift }, uDt: { value: 0 }, uFoamTex: { value: ctx.assets.texture("foam_msk") }, uKeep: { value: 1 }, uT: { value: 0 } };
  const foamM = new THREE3.ShaderMaterial({ uniforms: fu, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: VS, fragmentShader: `${SEA_GLSL}
uniform sampler2D uOld, uFoamTex; uniform vec2 uShift; uniform vec3 uFoamAt; uniform float uDt, uKeep, uT; uniform vec4 uBursts[8]; uniform vec4 uWind; varying vec2 vUv;
void main(){ vec2 p=(vUv-.5)*${FW.toFixed(1)}+uFoamAt.xy; SeaLocal s=seaLocal(p);
  float cxx=0.,czz=0.,cxz=0.; for(int i=0;i<24;i++){ vec4 w=uWave[i]; float m=uSea.z*inversesqrt(dot(w.xy,w.xy))*w.z*cos(dot(w.xy,p)-w.w); cxx+=w.x*w.x*m; czz+=w.y*w.y*m; cxz+=w.x*w.y*m; }
  cxx*=s.f; czz*=s.f; cxz*=s.f; float J=(1.-cxx)*(1.-czz)-cxz*cxz; vec4 t=texture2D(uFoamTex,p*.043);
  // a crest breaks where it folds; gusty wind tears more of them open
  vec4 t2=texture2D(uFoamTex,p*.171+.3); float nz=.5-(t.b*.45+t2.b*.3+t2.r*.25), br=sst(uBreak.x,uBreak.y,J+nz*(uBreak.x-uBreak.y)*1.1)*sst(.5,1.2,uSea.y)*s.f;
  float shallow=(1.-s.beach)*sst(1.6,.5,s.dep/(.25*uSea.y+.2))*step(.02,s.dep)*sst(.1,.7,uSea.y);               // water torn up against rock
  br=max(br,s.brk*(.38+.62*sst(.25,.75,t2.r*.6+t.b*.4))); br=max(br,shallow*(.25+.55*t.b));
  for(int i=0;i<8;i++){ vec4 b=uBursts[i]; if(b.w>0.){ float q=length(p-b.xy)/b.z; br=max(br,b.w*sst(1.,.35,q+(.5-t.b)*.7)); } }
  if(uBoil.w>0.){ vec2 q=p-uBoil.xy; float r=length(q)/uBoil.z; if(r<1.6){ float a=texture2D(uFoamTex,p*.061+vec2(uT*.013,-uT*.009)).b, c=texture2D(uFoamTex,p*.113-vec2(uT*.017,uT*.021)).b, up=sst(.52,.8,a*.55+c*.55)*sst(1.25,.6,r+(.5-t.b)*.5)*uBoil.w; br=max(br,up*.45); } } // upwellings that open and close
  vec2 drift=uWind.xy*(.012*uWind.z)*uDt, u=vUv+uShift-drift*${(1 / FW).toFixed(6)}; vec4 o=texture2D(uOld,u); float in1=step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.)*uKeep; o*=in1;
  vec2 e=vec2(.35/${FW.toFixed(1)}); vec4 bl=(texture2D(uOld,u+e)+texture2D(uOld,u-e)+texture2D(uOld,u+vec2(e.x,-e.y))+texture2D(uOld,u+vec2(-e.x,e.y)))*.25*in1; o=mix(o,bl,min(1.,uDt*1.3));
  vec4 n; n.r=max(o.r*exp(-uDt*.95),br); n.g=max(o.g*exp(-uDt*.085)-uDt*.006,min(1.,br*1.5)*.9); n.b=max(o.b*exp(-uDt*.28),br*.95); n.a=1.;
  gl_FragColor=vec4(clamp(n.rgb,0.,1.),1.); }` });
  let last = -1, px = 1e9, pz = 1e9;
  const cellF = FW / fs;
  const pass = (mat, target) => {
    quad.material = mat;
    r.setRenderTarget(target);
    r.render(quad, cam);
  };
  SIM_UNIFORMS.uRip.value = rip.texture;
  return {
    dispose() {
      rip.dispose();
      fa.dispose();
      fb.dispose();
      quad.geometry.dispose();
      ripM.dispose();
      foamM.dispose();
    },
    clear() {
      last = -1;
      px = 1e9;
    },
    run(t, x, z, wind, dir) {
      const dt = last < 0 ? 0 : Math.min(0.25, Math.max(0, t - last)), first = last < 0;
      last = t;
      const prev = r.getRenderTarget(), ac = r.autoClear;
      r.autoClear = false;
      const mss = 16e-4 + 34e-4 * wind;
      let sum = 0;
      for (let i = 0; i < NR; i++) {
        const b = base[i], a = dir + b.a * (0.6 + 0.5 * i / NR), nx2 = Math.round(Math.sin(a) * b.n), nz2 = Math.round(-Math.cos(a) * b.n), kx = TAU2 * nx2, kz = TAU2 * nz2, k = Math.hypot(kx, kz) / RIP + 0.01;
        b.w = Math.sqrt(G * k + 74e-6 * k * k * k);
        const s2 = Math.pow(k, -0.12) * (wind < 3 && i > NR * 0.55 ? Math.max(0.25, wind / 3) : 1);
        rw[i].set(kx, kz, s2 / k, (b.w * t + b.ph) % TAU2);
        sum += s2 * s2 / 2;
      }
      const g = Math.sqrt(mss / sum);
      for (let i = 0; i < NR; i++) rw[i].z *= g;
      SIM_UNIFORMS.uRipAmt.value.set(1, mss, 12e-4 + 18e-4 * wind, 0);
      pass(ripM, rip);
      const nx = Math.round(x / cellF) * cellF, nz = Math.round(z / cellF) * cellF;
      shift.set((nx - px) / FW, (nz - pz) / FW);
      fu.uKeep.value = first || Math.abs(nx - px) > FW || Math.abs(nz - pz) > FW ? 0 : 1;
      if (!fu.uKeep.value) shift.set(0, 0);
      px = nx;
      pz = nz;
      SIM_UNIFORMS.uFoamAt.value.set(nx, nz, 1 / FW);
      SIM_UNIFORMS.uWind.value.set(Math.sin(dir), -Math.cos(dir), wind, Math.min(1, Math.max(0, (wind - 6) / 16)));
      fu.uOld.value = fa.texture;
      fu.uDt.value = dt;
      fu.uT.value = t % 3600;
      SIM_UNIFORMS.uFoamMap.value = null;
      pass(foamM, fb);
      const s = fa;
      fa = fb;
      fb = s;
      SIM_UNIFORMS.uFoamMap.value = fa.texture;
      r.setRenderTarget(prev);
      r.autoClear = ac;
    }
  };
}

// js/env/ocean-material.js
import * as THREE4 from "three";
var LOOK_UNIFORMS = { uGrid: { value: new THREE4.Vector4(0, 0, 3, 7) }, uRings: { value: Array.from({ length: 10 }, () => new THREE4.Vector4(0, 0, 0, 0)) }, uRain: { value: 0 }, uTime: { value: 0 }, uLamp: { value: new THREE4.Vector4(0, 30.7, 0, 0) }, uMurk: { value: new THREE4.Vector3(0.01, 0.022, 0.018) }, uSectors: { value: 160 } };
var VERT_PARS = (
  /* glsl */
  `
${SEA_GLSL}
uniform vec4 uGrid; uniform float uSectors; varying vec2 vRest; varying vec3 vSea;
#ifdef STRIP
attribute float aD; varying float vD, vG;
#endif
`
);
var VERT = (
  /* glsl */
  `
#ifdef STRIP
  vec2 p0=position.xz; SeaLocal s=seaLocal(p0); vec3 q=seaAt(p0,.3,s); float up, f=swashFilm(aD,position.z,up);
  q.xz=mix(q.xz,p0,sst(uSw.x-2.5,uSw.x-.5,aD)); q.y=max(q.y+.012,position.y+.012+f); vD=aD; vG=position.y;
#else
  // rings round the camera: fine close by, coarse at the horizon
  float u=position.x, R=uGrid.z*(exp(u*uGrid.w)-1.), a=position.y*6.2831853/uSectors, cell=max((R+uGrid.z)*uGrid.w*position.z,R*6.2831853/uSectors);
  vec2 p0=uGrid.xy+vec2(cos(a),sin(a))*R; SeaLocal s=seaLocal(p0); vec3 q=seaAt(p0,cell,s);
  q.y=mix(q.y,min(q.y,s.ground-.45),sst(.55,.8,s.beach)*sst(uSw.y+.2,uSw.y+1.4,s.d));   // the strip takes over on the sand
#endif
  vRest=p0; vSea=q; vec3 transformed=q;
`
);
var FRAG_PARS = (
  /* glsl */
  `
${SEA_GLSL}
${SKY_GLSL}
uniform sampler2D uRip, uFoamMap, uFoamTex; uniform vec4 uRipAmt, uWind, uRings[10], uLamp; uniform vec3 uFoamAt, uMurk; uniform float uRain, uTime; varying vec2 vRest; varying vec3 vSea;
#ifdef STRIP
varying float vD, vG;
#endif
vec2 rot2(vec2 p,vec2 w){ return vec2(dot(p,w),dot(p,vec2(-w.y,w.x))); }
vec2 dropRings(vec2 p,float cell,float rate,float seed){ // one drop per cell, again and again
  vec2 c=floor(p/cell), f=p/cell-c-.5; float h=fract(sin(dot(c,vec2(127.1,311.7))+seed)*43758.5), t=uTime*rate+h*17., n=floor(t); t-=n; float h2=fract(h*91.3+n*.371), h3=fract(h*37.7+n*.713); if(h2>uRain) return vec2(0.);
  f-=(vec2(h3,fract(h3*57.3))-.5)*.5; float r=length(f), R=t*.42, e=exp(-pow((r-R)/.035,2.))*(1.-t)*(1.-t); return f/(r+.01)*e*sin((r-R)*70.); }
`
);
var FRAG = (WN) => (
  /* glsl */
  `
  SeaLocal s=seaLocal(vRest); vec3 V3=cameraPosition-vSea; float dist=length(V3), under=gl_FrontFacing?0.:1.; V3/=dist;
  vec2 px=dFdx(vRest), py=dFdy(vRest); float sx=0.,sz=0.,cxx=0.,czz=0.,cxz=0.,lost=0.;
  for(int i=0;i<${NG};i++){ vec4 w=uWave[i]; float k=length(w.xy), ka=w.z*k;
    #if ${WN} < ${NG}
    if(i>=${WN}){ lost+=ka*ka*.5; continue; }
    #endif
    float keep=1.-sst(1.1,2.8,abs(dot(w.xy,px))+abs(dot(w.xy,py))); lost+=(1.-keep*keep)*ka*ka*.5; if(keep<.003) continue;
    float th=dot(w.xy,vRest)-w.w, a=w.z*keep, sn=sin(th)*a, m=uSea.z/k*a*cos(th); sx+=w.x*sn; sz+=w.y*sn; cxx+=w.x*w.x*m; czz+=w.y*w.y*m; cxz+=w.x*w.y*m; }
  sx=sx*s.f-s.trainT*s.g.x; sz=sz*s.f-s.trainT*s.g.y; cxx*=s.f; czz*=s.f; cxz*=s.f; lost*=s.f*s.f; float J=(1.-cxx)*(1.-czz)-cxz*cxz;
  vec3 N=vec3(sz*cxz+(1.-czz)*sx,max(J,.12),cxz*sx+sz*(1.-cxx)); N/=N.y;
  // fine ripples, ruffled in patches by the wind
  vec2 wd=uWind.xy; vec4 pt=texture2D(uFoamTex,vRest*.0087+wd*uTime*.006); float ruff=mix(.55,1.35,sst(.2,.8,pt.b));
  vec2 wp=vRest+vec2(sin(vRest.y*.083+1.)+sin(vRest.x*.047+vRest.y*.021),sin(vRest.x*.071)+sin(vRest.y*.039-vRest.x*.027+2.))*1.1; vec4 r1=texture2D(uRip,wp*${(1 / RIP).toFixed(6)}), r2=texture2D(uRip,rot2(wp,vec2(.8,.6))*${(4.3 / RIP).toFixed(6)}+.37); r2.xy=vec2(.8*r2.x-.6*r2.y,.6*r2.x+.8*r2.y);
  vec4 r3=texture2D(uRip,rot2(wp,vec2(.936,-.352))*${(0.73 / RIP).toFixed(6)}+.13); r3.xy=vec2(.936*r3.x+.352*r3.y,-.352*r3.x+.936*r3.y); r1=mix(r1,r3,sst(.25,.75,texture2D(uFoamTex,vRest*.0231).b));
  vec2 rp=(r1.xy*.8+r2.xy*.7)*ruff; float var=lost+ruff*ruff*(.64*max(0.,r1.z-dot(r1.xy,r1.xy))+.49*max(0.,r2.z-dot(r2.xy,r2.xy)))+uRipAmt.z*.5;
#ifdef STRIP
  float up, film=swashFilm(vD,vSea.z,up), edge=swash(vSea.z), back=edge-vD, thin=sst(uSw.x-1.5,uSw.x+.5,vD); rp*=mix(1.,.35+.5*up,thin);
#endif
  if(dist<26.){ float f=1.-dist/26.;
    for(int i=0;i<10;i++){ vec4 r=uRings[i]; float age=uTime-r.z; if(r.w<=0.||age<0.||age>4.5) continue; vec2 q=vSea.xz-r.xy; float l=length(q)+.001, lam=.16+.22*r.w, x=l-age*(.45+.35*r.w), w=.12+.28*r.w+age*.16; if(abs(x)<w*2.5) rp+=q/l*sin(x*6.2832/lam)*exp(-x*x/(w*w)-age*1.1)*(.5+.25*r.w)*min(1.,l*6.); }
    if(uRain>.01&&dist<16.) rp+=(dropRings(vSea.xz,.21,2.3,1.)+dropRings(vSea.xz+.13,.34,1.7,5.))*.55*sst(16.,5.,dist); }
  float boil=uBoil.w>0.?uBoil.w*sst(1.3,.6,length(vRest-uBoil.xy)/uBoil.z):0.; if(boil>0.){ vec4 b1=texture2D(uFoamTex,vRest*.05+vec2(0.,uTime*.05)), b2=texture2D(uFoamTex,vRest*.11-vec2(uTime*.07,0.)); rp+=(vec2(b1.b,b2.b)-.5)*1.3*boil; var+=.05*boil; }
  N=normalize(vec3(N.x-rp.x,1.,N.z-rp.y)); if(under>.5) N=-N; float nv=dot(N,V3); if(nv<.02) N=normalize(N+V3*(.02-nv));
  float sig2=var+.00015, sig=sqrt(sig2);
  // foam: fresh white water, old lace, bubbles beneath
  vec2 fu=(vRest-uFoamAt.xy)*uFoamAt.z; float inF=sst(.5,.44,max(abs(fu.x),abs(fu.y))); vec4 F=texture2D(uFoamMap,fu+.5)*inF;
  float fm=sst(.3,3.2,uSea.y), cl=texture2D(uFoamTex,vRest*vec2(.23,.31)+wd*uTime*.05).r*.5+texture2D(uFoamTex,vRest*.083-wd*uTime*.02).b*.5; // white water is clumps with dark water between, thinner when the sea is small
  s.brk*=mix(.16,.5,fm)+mix(.62,.55,fm)*sst(.38,.66,cl); F.r=max(F.r*mix(.8,1.,cl),s.brk);
  if(inF<1.){ float nz=.5-(pt.b*.3+texture2D(uFoamTex,vRest*.171+.3).r*.4+texture2D(uFoamTex,vRest*.047).r*.3), bw=uBreak.x-uBreak.y, b=sst(uBreak.x+bw*.25,uBreak.y,J+nz*bw*1.5)*sst(.5,1.2,uSea.y); F.rgb=max(F.rgb,vec3(b*.75,b*.8,b*.5)*(1.-inF)); }
  vec2 lw=mix(vec2(.19,.19),vec2(.075,.24),uWind.w)*.8, lq=rot2(vRest,wd)*lw;
#ifdef STRIP
  F.r=max(F.r*(1.-thin),max(s.brk,(exp(-back*back/.012)*.55+exp(-back*3.5)*.8*up)*thin*mix(.55,1.,cl))); F.g=max(F.g*(1.-.6*thin),thin*((.42+.5*up)*exp(-back*mix(.45,.09,fm))*(.75+.35*fm)+.10+.2*fm)); lq=mix(lq,vec2(vSea.z,vD-edge*.8)*.33,thin);
#endif
  vec4 l1=texture2D(uFoamTex,lq), l2=texture2D(uFoamTex,lq*2.9+.31); float lodf=sst(14.,60.,dist), L=mix(l1.r*.62+l2.r*.38,l1.r,lodf*.5), bub=mix(texture2D(uFoamTex,lq*5.3).g,.5,sst(4.,22.,dist));
  float cov=clamp(F.g*.78,0.,.95), lace=sst(1.-cov,1.-cov+.22,L*.93+.03)*mix(1.,.75,lodf), ce=F.r*1.2, white=sst(1.-ce,1.3-ce,L*.74+bub*.26+.04)*min(1.,F.r*3.);
  float foam=clamp(max(white,lace*(.28+.5*F.g)*(.7+.5*bub)),0.,1.)*(1.-under);
  // the body of the water: black, green where a crest is thin, milky where it holds air, sandy in the shallows
  float milk=F.b*.75+boil*.35, rise=clamp((vSea.y-s.lvl)/(uSea.y*.42+.12),0.,1.3), crest=rise*rise*(.35+.65*sst(.95,.45,J))+s.brk*.6+sst(.0,.5,s.trainY/(s.dep+.3))*.6;
  vec3 body=mix(vec3(.0020,.0054,.0046),vec3(.030,.033,.026),exp(-max(vSea.y-s.ground,0.)*1.4)*.8); body=mix(body,vec3(.035,.085,.075),clamp(milk,0.,1.)*.55);
  vec3 glow=vec3(.008,.050,.036)*crest+vec3(.03,.075,.065)*milk*.5;
  diffuseColor.rgb=mix(body,vec3(.58,.61,.59)*(.10+.60*mix(l1.r,l2.r,.55)*mix(l1.b+.35,1.,.5)+.24*bub)*mix(.62,1.22,fm),foam); float seaRough=mix(clamp(pow(2.*sig2,.25),.07,.75),.85,foam);
#ifdef STRIP
  float ragged=(l2.r-.5)*.10+(l1.r-.5)*.16, wet=sst(-.02,.16,back+ragged), col=max(vSea.y-vG,0.), solid=1.-exp(-col*7.); solid=max(solid,foam); float join=sst(uSw.y-1.6,uSw.y-.3,vD)*sst(.35,.6,s.beach); if(wet*join<.01) discard; diffuseColor.rgb=mix(vec3(.030,.028,.021),diffuseColor.rgb,max(foam,sst(.05,.5,col)));
#endif
`
);
var FRAG_END = (
  /* glsl */
  `
  irradiance+=uSkyAmb;
  // light that came through the wave towards the eye
  vec3 thru=uSkyAmb*.35; float vl;
  #if NUM_SPOT_LIGHTS > 0
  for(int i=0;i<NUM_SPOT_LIGHTS;i++){ getSpotLightInfo(spotLights[i],geometryPosition,directLight); vl=max(dot(-directLight.direction,geometryViewDir),0.); thru+=directLight.color*(.10+.9*vl*vl*vl); }
  #endif
  #if NUM_DIR_LIGHTS > 0
  for(int i=0;i<NUM_DIR_LIGHTS;i++){ getDirectionalLightInfo(directionalLights[i],directLight); vl=max(dot(-directLight.direction,geometryViewDir),0.); thru+=directLight.color*(.10+.9*vl*vl*vl); }
  #endif
  reflectedLight.directDiffuse+=glow*thru*(1.-foam);
`
);
var FRAG_ENV = (
  /* glsl */
  `
  { vec3 R=reflect(-V3,N); R.y=abs(R.y)+sig*.5; R=normalize(R); float c=clamp(dot(N,V3),0.,1.), fr=.02+.98*pow(1.-c,5.*exp(-2.69*sig))/(1.+22.7*pow(sig,1.5)); reflectedLight.indirectSpecular=skyBase(R)*fr*(1.-foam); }
`
);
var FRAG_OUT = (
  /* glsl */
  `
#ifdef STRIP
  { float keep=wet*join; gl_FragColor=vec4((totalSpecular*(1.-foam*.5)+totalDiffuse*max(solid,.12))*keep,max(solid,.22)*keep); }
#else
  if(under>.5){ // from below: a round window of sky, dark mirror outside it
    vec3 T=refract(-V3,N,1.333); float see=dot(T,T); vec3 w=uMurk*.5; if(see>.01){ float f=pow(1.-clamp(dot(T,-N),0.,1.),4.); w=mix(skyBase(T)*1.1,w,clamp(f,0.,1.)); vec3 tl=normalize(uLamp.xyz-vSea); float g=max(dot(normalize(T),tl),0.); w+=vec3(1.,.93,.75)*uLamp.w*(pow(g,220.)*3.+pow(g,14.)*.10); } w=mix(w,uSkyAmb*.4+vec3(.01,.02,.018),clamp(max(F.r,F.b),0.,1.)*.7); outgoingLight=w; }
  else outgoingLight=mix(outgoingLight,skyBase(vec3(-V3.x,0.,-V3.z)),sst(1100.,2700.,dist));
  gl_FragColor=vec4(outgoingLight,1.);
#endif
`
);
var FOG_STRIP = `
#ifdef USE_FOG
  vec4 k0=gl_FragColor; gl_FragColor.rgb=vec3(0.);
  {
#include <fog_fragment>
  }
  vec3 fA=gl_FragColor.rgb; gl_FragColor.rgb=vec3(1.);
  {
#include <fog_fragment>
  }
  gl_FragColor=vec4(k0.rgb*(gl_FragColor.rgb-fA)+fA*k0.a,k0.a);
#endif
`;
function createSeaMaterial(ctx, strip) {
  const low = ctx.quality.name === "low", WN = low ? 20 : NG, foamTex = { value: ctx.assets.texture("foam_msk") };
  const m = new THREE4.MeshStandardMaterial({ name: strip ? "sea_strip" : "sea", color: 16777215, roughness: 0.2, metalness: 0, side: strip ? THREE4.FrontSide : THREE4.DoubleSide });
  if (strip) {
    m.transparent = true;
    m.blending = THREE4.CustomBlending;
    m.blendSrc = THREE4.OneFactor;
    m.blendDst = THREE4.OneMinusSrcAlphaFactor;
    m.blendSrcAlpha = THREE4.OneFactor;
    m.blendDstAlpha = THREE4.OneMinusSrcAlphaFactor;
    m.polygonOffset = true;
    m.polygonOffsetFactor = -1;
    m.polygonOffsetUnits = -6;
    m.defines = { ...m.defines, STRIP: 1 };
  }
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, WAVE_UNIFORMS, SIM_UNIFORMS, SKY_UNIFORMS, LOOK_UNIFORMS, { uFoamTex: foamTex });
    const put = (src, name, by) => {
      const k = `#include <${name}>`;
      if (!src.includes(k)) console.warn("[sea] shader chunk gone:", name);
      return src.replace(k, () => by);
    };
    let v = sh.vertexShader;
    v = put(v, "common", "#include <common>\n" + VERT_PARS);
    v = put(v, "beginnormal_vertex", "vec3 objectNormal=vec3(0.,1.,0.);");
    v = put(v, "begin_vertex", VERT);
    sh.vertexShader = v;
    let f = sh.fragmentShader;
    f = put(f, "common", "#include <common>\n" + FRAG_PARS);
    f = put(f, "map_fragment", FRAG(WN));
    f = put(f, "roughnessmap_fragment", "float roughnessFactor=seaRough;");
    f = put(f, "normal_fragment_begin", "float faceDirection=1.; vec3 normal=normalize((viewMatrix*vec4(N,0.)).xyz), nonPerturbedNormal=vec3(0.,0.,1.);");
    f = put(f, "normal_fragment_maps", "");
    f = put(f, "lights_physical_fragment", "#include <lights_physical_fragment>\nmaterial.specularColor=material.specularColorBlended=vec3(.02);");
    f = put(f, "lights_fragment_maps", FRAG_END);
    f = put(f, "lights_fragment_end", "#include <lights_fragment_end>\n" + FRAG_ENV);
    f = put(f, "opaque_fragment", FRAG_OUT);
    if (strip) f = put(f, "fog_fragment", FOG_STRIP);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => `sea${strip ? "s" : ""}${WN}`;
  return m;
}

// js/env/ocean.js
var R_MAX = 2900;
var NSITE = 44;
function create(ctx) {
  const W = ctx.state.weather, rng = makeRng(311), eBurst = { x: 0, z: 0, power: 0 }, eBeach = { size: 0 }, a0 = { x: 0, y: 0, z: 0 }, v0 = new THREE5.Vector3(), pv = new THREE5.Vector3(), dv = new THREE5.Vector3(), opt = { size: 1, dir: dv, count: 12, speed: 3, spread: 0.55, alpha: 1 };
  const held = { on: false, fog: 0, top: 30, r: 0, g: 0, b: 0 }, under = ctx.cfg.underwater = { on: 0, color: new THREE5.Color(0.01, 0.024, 0.019), density: 0.28 }, maps = bake();
  waves.maps = maps;
  const sites = [];
  let sim, mesh, strip, mat, matS, ring = 0, burstI = 0, ripe = 0, wasUnder = false, tick = 0, torn = 0;
  for (let i = 0; i < NSITE; i++) {
    const a = i / NSITE * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    let r = 30;
    while (r < 70 && coast(c * r, s * r) > 0.4) r += 0.5;
    const x = c * r, z = s * r;
    if (x > 28 && z > -4 && z < 26) continue;
    const g = Math.hypot(c, s);
    sites.push({ x, z, nx: c / g, nz: s / g, y: Math.max(0, groundHeight(x, z)), tc: 0.5, dl: swashDelay(x, z), n: -1 });
  }
  const beachN = { n: -1 };
  function grid(M) {
    const K = Math.round(M * 1.25), pos = new Float32Array((K + 1) * M * 3), idx = [];
    for (let i = 0; i <= K; i++) for (let j = 0; j < M; j++) {
      const q = (i * M + j) * 3;
      pos[q] = i / K;
      pos[q + 1] = j;
      pos[q + 2] = 1 / K;
    }
    for (let i = 0; i < K; i++) for (let j = 0; j < M; j++) {
      const a = i * M + j, b = i * M + (j + 1) % M, c = a + M, d = b + M;
      if (i) idx.push(a, b, c);
      idx.push(b, d, c);
    }
    const g = new THREE5.BufferGeometry();
    const s = arcIndex(pos.length / 3 > 65535 ? Uint32Array.from(idx) : Uint16Array.from(idx), (v) => v % M / M * Math.PI * 2, 32);
    g.setAttribute("position", new THREE5.BufferAttribute(pos, 3));
    g.setIndex(new THREE5.BufferAttribute(s.index, 1));
    g.userData.arc = s;
    return g;
  }
  function stripGeo(step) {
    const zs = [], ds = [];
    for (let z = -5; z <= 27.01; z += step * 1.1) zs.push(z);
    for (let d = -19; d <= 13; d += step * (d < -9 ? 1.35 : 1)) ds.push(d);
    const pos = [], aD = [], idx = [], nz = zs.length;
    for (const d of ds) for (const z of zs) {
      let lo = 20, hi = 75;
      for (let k = 0; k < 22; k++) {
        const m = (lo + hi) / 2;
        if (coast(m, z) > d) lo = m;
        else hi = m;
      }
      pos.push(lo, groundHeight(lo, z), z);
      aD.push(d);
    }
    for (let i = 0; i < ds.length - 1; i++) for (let j = 0; j < nz - 1; j++) {
      const a = i * nz + j, b = a + 1, c = a + nz, e = c + 1;
      idx.push(a, c, b, b, c, e);
    }
    const g = new THREE5.BufferGeometry();
    g.setAttribute("position", new THREE5.Float32BufferAttribute(pos, 3));
    g.setAttribute("aD", new THREE5.Float32BufferAttribute(aD, 1));
    g.setIndex(idx);
    return g;
  }
  function build() {
    const q = ctx.quality, M = q.sea;
    mesh?.geometry.dispose();
    strip?.geometry.dispose();
    mat?.dispose();
    matS?.dispose();
    mat = createSeaMaterial(ctx, false);
    matS = createSeaMaterial(ctx, true);
    LOOK_UNIFORMS.uSectors.value = M;
    const gs = stripGeo(q.name === "low" ? 0.46 : q.name === "high" ? 0.24 : 0.31);
    if (!mesh) {
      mesh = new THREE5.Mesh(grid(M), mat);
      strip = new THREE5.Mesh(gs, matS);
      mesh.name = "sea";
      strip.name = "sea_strip";
      for (const o of [mesh, strip]) {
        o.frustumCulled = false;
        o.receiveShadow = true;
        o.matrixAutoUpdate = false;
        ctx.scene.add(o);
      }
      mesh.renderOrder = 5;
      strip.renderOrder = -5;
      mesh.frustumCulled = true;
      mesh.intersectsFrustum = () => showArc(mesh.geometry, viewArc(ctx.camera), 0.1 + Math.min(0.25, waves.hs * 0.05));
      strip.frustumCulled = true;
      strip.geometry.boundingSphere = new THREE5.Sphere(new THREE5.Vector3(46, 0, 11), 34);
    } else {
      mesh.geometry = grid(M);
      mesh.material = mat;
      strip.geometry = gs;
      strip.material = matS;
      strip.geometry.boundingSphere = new THREE5.Sphere(new THREE5.Vector3(46, 0, 11), 34);
    }
  }
  const api = {
    height: heightAt,
    runup: (z = 12) => swash(z),
    swash,
    waves,
    get hs() {
      return waves.hs;
    },
    normal(x, z, out) {
      const e = 0.35, l = heightAt(x - e, z), r = heightAt(x + e, z), a = heightAt(x, z - e), b = heightAt(x, z + e);
      return out.set(l - r, 2 * e, a - b).normalize();
    },
    velocity(x, z, out) {
      const t = SEA.now, h = 0.05;
      waves.time(t - h);
      seaAt(x, z, a0);
      const ax = a0.x, ay = a0.y, az = a0.z;
      waves.time(t);
      seaAt(x, z, a0);
      return out.set((a0.x - ax) / h, (a0.y - ay) / h, (a0.z - az) / h);
    },
    ring(x, z, size = 0.4) {
      LOOK_UNIFORMS.uRings.value[ring++ % 10].set(x, z, ctx.time.now, Math.min(2.5, size));
    },
    splash(x, z, size = 0.5) {
      api.ring(x, z, size);
      if (size > 0.45) foamAt(x, z, 0.5 + size * 1.1, Math.min(1, size * 0.9));
      const p = ctx.sys.particles;
      if (!p) return;
      pv.set(x, heightAt(x, z) + 0.05, z);
      dv.set(0, 1, 0);
      opt.size = 0.12 + size * 0.35;
      opt.count = Math.round(4 + size * 9);
      opt.speed = 1.4 + 2.6 * Math.sqrt(size);
      p.burst("spray", pv, opt);
      if (size > 0.8) {
        opt.size = 0.5 * size;
        opt.count = 3;
        opt.speed = 1.2;
        p.burst("mist", pv, opt);
      }
    },
    burst(x, z, power = 1, nx = 0, nz = 0, y = 0) {
      foamAt(x + nx * 1.5, z + nz * 1.5, 2.5 + 3.5 * power, Math.min(1, 0.5 + 0.4 * power));
      eBurst.x = x;
      eBurst.z = z;
      eBurst.power = power;
      ctx.bus.emit("wave:burst", eBurst);
      const c = ctx.camera.position, d2 = (c.x - x) ** 2 + (c.z - z) ** 2;
      ctx.sys.audio?.play?.("wave_burst", { pos: pv.set(x, y + 1, z), gain: Math.min(1, 0.25 + 0.5 * power) });
      const p = ctx.sys.particles;
      if (!p || d2 > 160 * 160) return;
      pv.set(x + nx * 0.8, Math.max(SEA.level, y * 0.4) + 0.3, z + nz * 0.8);
      dv.set(nx * 0.5, 1.5, nz * 0.5).normalize();
      const bx = pv.x, bz = pv.z, by = pv.y;
      for (let i = 0; i < 4; i++) {
        const o = (i - 1.5) * (0.7 + 0.8 * power) + (rng() - 0.5), k = 0.45 + 0.75 * rng();
        pv.set(bx - nz * o, by, bz + nx * o);
        dv.set(nx * 0.35 + (rng() - 0.5) * 0.5, 1.3, nz * 0.35 + (rng() - 0.5) * 0.5).normalize();
        opt.spread = 0.28;
        opt.size = (0.35 + 0.55 * power) * (0.7 + 0.6 * k);
        opt.count = Math.round(2 + 3 * power);
        opt.speed = (3 + 5.4 * Math.sqrt(power)) * k;
        p.burst("spray", pv, opt);
        if (i % 2) {
          opt.size *= 1.8;
          opt.count = 2;
          opt.speed *= 0.9;
          p.burst("sheet", pv, opt);
        }
        opt.spread = 0.8;
        opt.size = (1 + 1.1 * power) * k;
        opt.count = Math.round(1 + power);
        opt.speed = (1.6 + 2.6 * Math.sqrt(power)) * k;
        p.burst("mist", pv, opt);
      }
      opt.spread = 0.55;
    },
    boil(x, z, radius = 10, amount = 1) {
      waves.boil.set(x, z, Math.max(0.5, radius), Math.max(0, amount));
    },
    settle() {
      waves.wind(W.wind, W.windDir, 0, true);
      W.waveH = waves.hs;
      sim?.clear();
    },
    init() {
      const [A, B] = textures(maps);
      WAVE_UNIFORMS.uMapA.value = A;
      WAVE_UNIFORMS.uMapB.value = B;
      api.settle();
      stamp();
      if (!ctx.renderer) return;
      sim = createSim(ctx, makeRng(99));
      build();
      ctx.bus.on("quality", () => {
        sim.dispose();
        sim = createSim(ctx, makeRng(99));
        build();
      });
    },
    reset() {
      waves.boil.w = 0;
      for (const r of LOOK_UNIFORMS.uRings.value) r.w = 0;
      for (const b of SIM_UNIFORMS.uBursts.value) b.w = 0;
      for (const s of sites) s.n = -1;
      beachN.n = -1;
      stamp();
      api.settle();
    },
    fixed(dt) {
      if (held.on) {
        const h = ctx.state.env.horizon;
        W.fog = held.fog;
        W.fogTop = held.top;
        h[0] = held.r;
        h[1] = held.g;
        h[2] = held.b;
        held.on = false;
      }
      if (tick++ % 6 === 0) {
        waves.wind(W.wind, W.windDir, dt * 6);
        W.waveH = waves.hs;
      }
      stamp();
      arrivals(dt);
      for (const b of SIM_UNIFORMS.uBursts.value) if (b.w > 0) b.w = Math.max(0, b.w - dt * 0.9);
      if (waves.boil.w > 0.05) {
        ripe -= dt;
        if (ripe <= 0) {
          ripe = 0.12;
          const a = rng() * 6.283, r = Math.sqrt(rng()) * waves.boil.z, x = waves.boil.x + Math.sin(a) * r, z = waves.boil.y + Math.cos(a) * r;
          pv.set(x, heightAt(x, z) + 0.1, z);
          opt.size = 0.4 + waves.boil.z * 0.03;
          opt.count = 2;
          opt.speed = 1.5;
          dv.set(0, 1, 0);
          ctx.sys.particles?.burst("mist", pv, opt);
        }
      }
    },
    update(dt) {
      const c = ctx.camera, t = ctx.time.now + Math.min(1, ctx.alpha || 0) / 60;
      if (!mesh) return;
      c.getWorldPosition(v0);
      waves.time(t);
      updateSwash(t);
      waves.stamp = t;
      uploadWaves();
      const lvl = heightAt(v0.x, v0.z), below = v0.y < lvl && v0.y < 3 && !(ctx.state.player.room !== "outside" && v0.y > SEA.level + 1);
      under.on += ((below ? 1 : 0) - under.on) * (below !== wasUnder ? 1 : Math.min(1, dt * 12));
      wasUnder = below;
      if (below) under.density = 0.28 + 0.25 * Math.min(1, waves.hs / 4);
      const g = LOOK_UNIFORMS.uGrid.value, r0 = Math.min(14, Math.max(2.5, Math.abs(v0.y - lvl) * 0.35));
      g.set(v0.x, v0.z, r0, Math.log(R_MAX / r0 + 1));
      LOOK_UNIFORMS.uRain.value = W.rain;
      LOOK_UNIFORMS.uTime.value = t;
      const L = ctx.state.lamp;
      LOOK_UNIFORMS.uLamp.value.w = L.on ? L.level * 6 : 0;
      under.color.setRGB(6e-3 + ctx.state.env.ambientColor[0] * 0.12, 0.014 + ctx.state.env.ambientColor[1] * 0.2, 0.011 + ctx.state.env.ambientColor[2] * 0.16);
      if (under.on > 0.01) {
        const h = ctx.state.env.horizon, k = under.on;
        if (!held.on) {
          held.on = true;
          held.fog = W.fog;
          held.top = W.fogTop;
          held.r = h[0];
          held.g = h[1];
          held.b = h[2];
        }
        W.fog = held.fog + (Math.min(1, Math.pow(under.density / 0.2, 0.588)) - held.fog) * k;
        W.fogTop = held.top + (Math.max(6, lvl + 6) - held.top) * k;
        h[0] = held.r + (under.color.r - held.r) * k;
        h[1] = held.g + (under.color.g - held.g) * k;
        h[2] = held.b + (under.color.b - held.b) * k;
      }
      spindrift(dt);
      sim.run(t, v0.x, v0.z, W.wind, W.windDir);
      waves.time(ctx.time.now);
      updateSwash(ctx.time.now);
      waves.stamp = ctx.time.now;
    }
  };
  function spindrift(dt) {
    const p = ctx.sys.particles;
    if (!p || W.now < 12 || v0.y > 20) return;
    torn = Math.min(3, torn + dt * 9 * Math.min(1, (W.now - 11) / 12));
    for (let k = 0; k < 6 && torn >= 1; k++) {
      const a = rng() * 6.283, r = 12 + 60 * rng(), x = v0.x + Math.sin(a) * r, z = v0.z + Math.cos(a) * r;
      seaAt(x, z, a0);
      if (a0.ground > -2.2 || a0.y - SEA.level < waves.hs * 0.3) continue;
      torn--;
      pv.set(a0.x, a0.y + 0.1, a0.z);
      dv.set(W.vx, W.now * 0.12, W.vz).normalize();
      opt.size = 0.8 + 1.4 * rng();
      opt.count = 2;
      opt.speed = W.now * 0.45;
      opt.spread = 0.18;
      opt.alpha = 0.55;
      p.burst("mist", pv, opt);
      opt.size *= 0.6;
      opt.count = 1;
      p.burst("spray", pv, opt);
      opt.spread = 0.55;
      opt.alpha = 1;
    }
  }
  function foamAt(x, z, r, k) {
    SIM_UNIFORMS.uBursts.value[burstI++ % 8].set(x, z, r, k);
  }
  function stamp() {
    const t = ctx.time.now;
    SEA.level = ctx.state.tide.level;
    SEA.pull = ctx.state.tide.pull;
    updateSwash(t);
    waves.time(t);
    waves.stamp = t;
  }
  function arrivals() {
    const S2 = SWASH_UNIFORMS.uSwW.value, n0 = Math.floor(ctx.time.now / 9) - 2, dx = Math.sin(waves.swellDir), dz = -Math.cos(waves.swellDir);
    for (let i = 0; i < sites.length; i++) {
      const s = sites[i];
      let n2 = -1, amp2 = 0;
      for (let k = 0; k < NW; k++) if (S2[k].x - s.dl + s.tc > 0) {
        n2 = n0 + k;
        amp2 = S2[k].y;
      }
      if (n2 === s.n) continue;
      const first = s.n < 0;
      s.n = n2;
      if (first) continue;
      const face = 0.35 + 0.65 * Math.max(0, -(s.nx * dx + s.nz * dz)), p = waves.near * amp2 * face * (0.7 + 0.5 * rng());
      if (p > 0.55) api.burst(s.x, s.z, Math.min(2.6, p * 0.8), s.nx, s.nz, s.y);
      else if (p > 0.12) foamAt(s.x + s.nx, s.z + s.nz, 2 + p * 2, p);
    }
    let n = -1, amp = 0;
    for (let k = 0; k < NW; k++) if (S2[k].x - swashDelay(40, 12) > 0) {
      n = n0 + k;
      amp = S2[k].y;
    }
    if (n !== beachN.n) {
      if (beachN.n >= 0) {
        eBeach.size = waves.near * amp;
        ctx.bus.emit("wave:beach", eBeach);
      }
      beachN.n = n;
    }
  }
  ctx.bus.on("weather:jump", () => api.settle());
  return api;
}
export {
  SWASH_GLSL,
  SWASH_UNIFORMS,
  create as default,
  swash,
  swashFilm,
  swashSpeed
};
