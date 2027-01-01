// The waves. 32 trochoidal (Gerstner) waves whose sizes come from a JONSWAP wind-sea spectrum plus an old ocean swell,
// and the numbered wave train that bends in towards the island. seaAt() here and seaAt() in SEA_GLSL are the same sum.
import * as THREE from 'three';
import { sample, waveNumber, G, W0, HALF } from './ocean-bake.js';
import { SEA, SWASH_UNIFORMS, SWASH_GLSL, NW, swashDelay, swash, swashFilm, swashBase } from './ocean-swash.js';
export const NG = 32, NSWELL = 5, DEEP = 60;
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const frac = (v) => v - Math.floor(v), hash = (n) => frac(Math.sin(n * 127.1 + 11.7) * 43758.5453);

// Fixed frequencies. The first five sit close together round the 9 s swell: their beat makes the sets
// (about ten waves from one big group to the next). The rest climb to 2.3 m ripples.
const om = new Float64Array(NG), dw = new Float64Array(NG), kn = new Float64Array(NG), off = new Float64Array(NG), ph0 = new Float64Array(NG);
for (let i = 0; i < NG; i++) {
  om[i] = i < NSWELL ? W0 * (.8 + .1 * i) : .94 * Math.pow(5.15 / .94, (i - NSWELL) / (NG - 1 - NSWELL)) * (1 + (hash(i) - .5) * .03);
  ph0[i] = i < NSWELL ? 0 : hash(i + 50) * TAU; kn[i] = waveNumber(om[i], DEEP);
}
for (let i = 0; i < NG; i++) dw[i] = i < NSWELL ? .1 * W0 : (om[Math.min(NG - 1, i + 1)] - om[i - 1]) / (i === NG - 1 ? 1 : 2);
// Directions fan out: narrow for the swell, wide for the chop. Golden-ratio order so neighbours differ.
for (let i = 0; i < NG; i++) { const u = i < NSWELL ? [.3, .8, .5, .2, .7][i] : frac(.5 + (i - NSWELL) * .61803), g = Math.sign(u - .5) * Math.sqrt(Math.max(0, -1.57 * Math.log(1 - Math.min(.97, Math.abs(2 * u - 1)) ** 2))); off[i] = clamp(g, -1.9, 1.9) * (i < NSWELL ? .13 : .3 + .42 * (i - NSWELL) / (NG - NSWELL)); }

// JONSWAP: energy per frequency for wind U (m/s at 10 m) over fetch F (m).
export function jonswap(w, U, F) {
  const a = .076 * Math.pow(U * U / (F * G), .22), wp = 22 * Math.cbrt(G * G / (U * F)), s = w <= wp ? .07 : .09, r = Math.exp(-((w - wp) ** 2) / (2 * s * s * wp * wp));
  return a * G * G / w ** 5 * Math.exp(-1.25 * (wp / w) ** 4) * Math.pow(3.3, r);
}
export const waves = {
  amp: new Float64Array(NG), target: new Float64Array(NG), kx: new Float64Array(NG), kz: new Float64Array(NG), ph: new Float64Array(NG),
  seaDir: 4, swellDir: 4.3, blow: 0, hs: .3, chop: 1, mss: 0, brk0: .5, brk1: .4, maps: null, boil: new THREE.Vector4(0, 0, 1, 0), near: .5,
  // U wind, dir heading the wind blows TOWARDS. rate 0 = jump there at once
  wind(U, dir, dt, jump = false) {
    const long = clamp((U - 7) * 16, 0, 240); this.blow = jump ? long : this.blow < long ? Math.min(long, this.blow + dt) : Math.max(long, this.blow - dt * .6);
    const F = (25 + this.blow * .5) * 1e3, u = Math.max(.6, U); let e = 0, ka = 0, mss = 0, fold = 0;
    for (let i = 0; i < NG; i++) {
      let E = jonswap(om[i], u, F) * dw[i]; if (i < NSWELL) { const q = .049 * [.45, .9, 1, .8, .4][i]; E += q * q * .5; }   // the swell that never stops
      const a = Math.sqrt(2 * E); this.target[i] = a;
      const up = a > this.amp[i], big = 1 - i / NG, tau = up ? 8 + 55 * big * big : 10 + 120 * big;                        // long waves build and die slowly
      this.amp[i] += (a - this.amp[i]) * (jump ? 1 : 1 - Math.exp(-dt / tau));
      e += this.amp[i] ** 2 / 2; ka += kn[i] * this.amp[i]; mss += (kn[i] * this.amp[i]) ** 2 / 2; if (i < 24) fold += (kn[i] * this.amp[i]) ** 2 / 2;
    }
    const turn = (from, rate) => { let d = ((dir - from + Math.PI) % TAU + TAU) % TAU - Math.PI; return from + (jump ? d : clamp(d, -rate * dt, rate * dt)); };
    this.seaDir = turn(this.seaDir, .006); this.swellDir = turn(this.swellDir, .0012);
    this.hs = 4 * Math.sqrt(e); this.chop = Math.min(1 + .3 * sm(8, 20, U), 1.55 / (ka + .01)); this.mss = mss; SEA.hs = this.hs;
    this.near = .32 + .5 * this.hs;                                          // height of an average wave as it reaches the shallows
    // a crest breaks when it is squeezed more than z times the usual amount; more of them in more wind (about 1% at 10 m/s, 5% in a storm)
    const sd = this.chop * Math.sqrt(fold), z = 2.3 - 1.3 * sm(7, 23, U); this.brk0 = 1 - z * sd; this.brk1 = this.brk0 - 1.7 * sd - .01;
    for (let i = 0; i < NG; i++) { const mix = i < NSWELL ? 0 : clamp((i - NSWELL) / 8, 0, 1), a = this.swellDir + Math.atan2(Math.sin(this.seaDir - this.swellDir), Math.cos(this.seaDir - this.swellDir)) * mix + off[i]; this.kx[i] = Math.sin(a) * kn[i]; this.kz[i] = -Math.cos(a) * kn[i]; }
  },
  time(t) { for (let i = 0; i < NG; i++) this.ph[i] = (om[i] * t + ph0[i]) % TAU; SEA.now = t; },
};

const S = { h: 0, d: 0, tc: 0, b: 0, gx: 0, gz: 0 }, J = { y: 0, dx: 0, dz: 0 };
const edgeBlend = (x, z) => sm(HALF, HALF - 12, Math.max(Math.abs(x), Math.abs(z)));
// The water particle that rests at (x0,z0): where it is now.
export function seaAt(x0, z0, o) {
  const inMap = edgeBlend(x0, z0); let f = 1, fx = 0, fz = 0, y = SEA.level; const W = waves, t = SEA.now;
  if (inMap > 0) {
    sample(W.maps, x0, z0, S);
    const wb = sm(8, 5.5, S.tc), drop = SEA.pull * 1.95 * sm(13, 5, S.tc), lift = .05 * SEA.hs * sm(9, 4, S.tc); y += (lift - drop) * inMap;
    const dep = Math.max(0, SEA.level + lift - drop - S.h); f = 1 - inMap + inMap * sm(0, 1, dep / (1 + .9 * W.hs)) * (1 - .9 * wb * S.b);
    if (wb > 0 && dep > 0) { // the train that turns in to the shore
      const T = W.train, lean = Math.hypot(S.gx, S.gz) + 1e-4; trainAt(dep, S.tc, swashDelay(x0, z0), t, T); const k = wb * (.3 + .7 * S.b) * inMap; y += T.y * k; fx -= S.gx / lean * T.y * .55 * k; fz -= S.gz / lean * T.y * .55 * k;
    }
  }
  let ey = 0, ex = 0, ez = 0;
  for (let i = 0; i < NG; i++) { const a = W.amp[i]; if (a < 1e-4) continue; const kx = W.kx[i], kz = W.kz[i], th = kx * x0 + kz * z0 - W.ph[i], m = a * W.chop / kn[i] * Math.sin(th); ey += a * Math.cos(th); ex -= kx * m; ez -= kz * m; }
  const B = W.boil; if (B.w > 0) { const r2 = ((x0 - B.x) ** 2 + (z0 - B.y) ** 2) / (B.z * B.z); if (r2 < 9) ey += B.w * .5 * Math.exp(-r2 * 1.4); }
  o.y = y + ey * f; o.x = x0 + ex * f + fx; o.z = z0 + ez * f + fz; o.ground = inMap > 0 ? S.h : -60; o.f = f; return o;
}
waves.train = { y: 0, brk: 0 };
// Shape of the shoreward waves at one spot, by depth and seconds to the waterline.
function trainAt(dep, tc, dl, t, o) {
  const ks = clamp(Math.pow(dep / 5, -.25), .8, 1.5), cap = .78 * dep, near = sm(5.5, 1, tc), tf = 1.5 - 1.04 * near, tb = 1.6 + .5 * near; let y = 0, br = 0;
  for (let i = 0; i < NW; i++) { const w = SWASH_UNIFORMS.uSwW.value[i], a = w.x + (t - waves.stamp) - dl + tc; if (a < -5 || a > 7) continue; const raw = waves.near * w.y * ks, H = Math.min(raw, cap), q = a < 0 ? a / tf : a / tb, g = Math.exp(-q * q) - .14 * Math.exp(-((a - 3.6) ** 2) / 3); y += H * g; const b = sm(.8, 1.25, raw / (cap + .001)) * Math.exp(-q * q); if (b > br) br = b; }
  o.y = y; o.brk = br;
}
waves.stamp = 0;   // game time at which the swash uniforms were written
const P = { x: 0, y: 0, z: 0, ground: 0, f: 1 };
// Height of the picture's surface above world (x,z): undo the sideways swing of the waves first.
export function heightAt(x, z) {
  let x0 = x, z0 = z; for (let i = 0; i < 5; i++) { seaAt(x0, z0, P); const ex = x - P.x, ez = z - P.z; x0 += ex; z0 += ez; if (ex * ex + ez * ez < 1e-5) break; }
  seaAt(x0, z0, P); let y = P.y;
  if (Math.abs(x) < HALF && Math.abs(z) < HALF) { sample(waves.maps, x, z, S); if (S.b > .5 && S.d > swashBase() - 4) { const f = swashFilm(S.d, z, SEA.now); if (f > 0) y = Math.max(y, S.h + f); else if (S.d > swash(z, SEA.now)) y = Math.min(y, S.h - .05); } }
  return y;
}

export const WAVE_UNIFORMS = { uWave: { value: Array.from({ length: NG }, () => new THREE.Vector4()) }, uSea: { value: new THREE.Vector4() }, uSea2: { value: new THREE.Vector4() }, uMapA: { value: null }, uMapB: { value: null }, uBoil: { value: waves.boil }, uBreak: { value: new THREE.Vector2(.5, .4) }, ...SWASH_UNIFORMS };
export function uploadWaves() {
  const a = WAVE_UNIFORMS.uWave.value; for (let i = 0; i < NG; i++) a[i].set(waves.kx[i], waves.kz[i], waves.amp[i], waves.ph[i]);
  WAVE_UNIFORMS.uBreak.value.set(waves.brk0, waves.brk1); WAVE_UNIFORMS.uSea.value.set(SEA.level, waves.hs, waves.chop, waves.near);
}
export const SEA_GLSL = /* glsl */`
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
`;
