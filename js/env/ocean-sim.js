// Two small passes on the graphics card, run once per drawn frame:
//  ripple  a tiling patch (RIP metres) of fine waves, each moving at its true speed: slope x, slope z, slope squared, height
//  foam    a map around the camera that remembers where waves broke: fresh white, old lace, bubbles under water
// Foam is stored by resting position, so it rides, bunches and stretches with the surface.
import * as THREE from 'three';
import { WAVE_UNIFORMS, SEA_GLSL, waves } from './ocean-waves.js';
import { waveNumber, G } from './ocean-bake.js';
export const RIP = 17.3, FW = 150;           // metres covered by the ripple tile and by the foam map
const NR = 40, TAU = Math.PI * 2;
export const SIM_UNIFORMS = { uRip: { value: null }, uRipAmt: { value: new THREE.Vector4(1, 0, 0, 0) }, uFoamMap: { value: null }, uFoamAt: { value: new THREE.Vector3(0, 0, 1 / FW) }, uBursts: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 1, 0)) }, uWind: { value: new THREE.Vector4(1, 0, 0, 0) } };
const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

export function createSim(ctx, rng) {
  const r = ctx.renderer, high = ctx.quality.name !== 'low', rs = high ? 256 : 128, fs = high ? 256 : 192;
  const opt = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false, magFilter: THREE.LinearFilter };
  const rip = new THREE.WebGLRenderTarget(rs, rs, { ...opt, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: high ? 8 : 4 });
  let fa = new THREE.WebGLRenderTarget(fs, fs, { ...opt, minFilter: THREE.LinearFilter }), fb = fa.clone();
  // ripple waves: whole numbers of waves per tile so it repeats without a seam. 0.13 m to 2.5 m long.
  const rw = Array.from({ length: NR }, () => new THREE.Vector4()), base = []; for (let i = 0; i < NR; i++) { const n = (5.3 + rng() * .8) * Math.pow(20, i / (NR - 1)), a = (rng() + rng() + rng() - 1.5) * 2.3; base.push({ n, a, ph: rng() * TAU, w: 0, amp: 0, last: -9 }); }
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), cam = new THREE.Camera(); quad.frustumCulled = false;
  const ripM = new THREE.ShaderMaterial({ uniforms: { uR: { value: rw } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: VS, fragmentShader: `uniform vec4 uR[${NR}]; varying vec2 vUv; void main(){ vec4 o=vec4(0.); for(int i=0;i<${NR};i++){ vec4 w=uR[i]; float t=dot(w.xy,vUv)-w.w, s=sin(t), c=cos(t); o.xy-=w.xy*${(1 / RIP).toFixed(5)}*w.z*s; o.w+=w.z*c; } o.z=dot(o.xy,o.xy); gl_FragColor=o; }` });
  const shift = new THREE.Vector2(), fu = { ...WAVE_UNIFORMS, ...SIM_UNIFORMS, uOld: { value: null }, uShift: { value: shift }, uDt: { value: 0 }, uFoamTex: { value: ctx.assets.texture('foam_msk') }, uKeep: { value: 1 }, uT: { value: 0 } };
  const foamM = new THREE.ShaderMaterial({ uniforms: fu, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: VS, fragmentShader: `${SEA_GLSL}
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
  let last = -1, px = 1e9, pz = 1e9; const cellF = FW / fs;
  const pass = (mat, target) => { quad.material = mat; r.setRenderTarget(target); r.render(quad, cam); };
  SIM_UNIFORMS.uRip.value = rip.texture;
  return {
    dispose() { rip.dispose(); fa.dispose(); fb.dispose(); quad.geometry.dispose(); ripM.dispose(); foamM.dispose(); },
    clear() { last = -1; px = 1e9; },
    run(t, x, z, wind, dir) {
      const dt = last < 0 ? 0 : Math.min(.25, Math.max(0, t - last)), first = last < 0; last = t; const prev = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false;
      // Cox and Munk: how steep the sea's small slopes are for a given wind. The tile carries its share of it.
      const mss = .0016 + .0034 * wind; let sum = 0;
      for (let i = 0; i < NR; i++) { const b = base[i], a = dir + b.a * (.6 + .5 * i / NR), nx = Math.round(Math.sin(a) * b.n), nz = Math.round(-Math.cos(a) * b.n), kx = TAU * nx, kz = TAU * nz, k = Math.hypot(kx, kz) / RIP + .01; b.w = Math.sqrt(G * k + .000074 * k * k * k); const s = Math.pow(k, -.12) * (wind < 3 && i > NR * .55 ? Math.max(.25, wind / 3) : 1); rw[i].set(kx, kz, s / k, (b.w * t + b.ph) % TAU); sum += s * s / 2; }
      const g = Math.sqrt(mss / sum); for (let i = 0; i < NR; i++) rw[i].z *= g;
      SIM_UNIFORMS.uRipAmt.value.set(1, mss, .0012 + .0018 * wind, 0); pass(ripM, rip);
      const nx = Math.round(x / cellF) * cellF, nz = Math.round(z / cellF) * cellF; shift.set((nx - px) / FW, (nz - pz) / FW); fu.uKeep.value = first || Math.abs(nx - px) > FW || Math.abs(nz - pz) > FW ? 0 : 1; if (!fu.uKeep.value) shift.set(0, 0);
      px = nx; pz = nz; SIM_UNIFORMS.uFoamAt.value.set(nx, nz, 1 / FW); SIM_UNIFORMS.uWind.value.set(Math.sin(dir), -Math.cos(dir), wind, Math.min(1, Math.max(0, (wind - 6) / 16)));
      fu.uOld.value = fa.texture; fu.uDt.value = dt; fu.uT.value = t % 3600; SIM_UNIFORMS.uFoamMap.value = null; pass(foamM, fb); const s = fa; fa = fb; fb = s; SIM_UNIFORMS.uFoamMap.value = fa.texture;
      r.setRenderTarget(prev); r.autoClear = ac;
    },
  };
}
