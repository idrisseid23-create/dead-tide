// Everything small in the air and water. One pool, one draw call; the graphics card moves the sprites.
//   burst(type, pos, {count, size, speed, dir, spread, life, color, alpha})    pos, dir: {x,y,z}. size in metres
//     types: spray drip breath dust bubbles sparks mist steam sheet drip_up fish smoke burst (a body of water going all at once)
//     n = count and y = height offset also work
//   breathe(on)      the keeper's own breath in the cold (on by itself during play)
//   out              the small living things of outdoors.js: wet prints, window fog, splashes, gusts, storm wreckage, odd moments
//   ctx.cfg.roofs    optional [{x,z,r,y}]: rain does not fall inside these upright cylinders (y = height of the roof)
// Hard limits: pool of 240 / 460 / 800 sprites, big soft ones fade out close to the eye so layers never pile up.
import * as THREE from 'three';
import { AIR_LIGHT, lit, ROOFS } from './particles-glsl.js';
import { createRain } from './particles-rain.js';
import { makeRng } from '../core/rng.js';
import { PLACES } from '../core/map.js';
import { createOutdoors } from './outdoors.js';
//            gravity drag wind  grow cell  alpha stretch life  glow
const TYPE = { spray: [9.3, .5, .35, .9, 1, .85, .05, 1.1, 0], drip: [9.8, .05, .02, 0, 0, .8, .02, .9, 0], breath: [-.12, 2.2, .45, 2.2, 0, .26, 0, 1.7, 0], dust: [.12, 1.6, .5, .9, 0, .22, 0, 2.4, 0], bubbles: [-.62, 2.5, 0, .25, 2, .6, 0, 3.2, 0],
  sparks: [7.5, .7, .2, -.4, 0, 1, .035, .8, 1], mist: [1.1, 1.1, .8, 1.5, 0, .30, 0, 2.1, 0], steam: [-.7, 1.1, .5, 1.6, 0, .15, 0, 2.6, 0], sheet: [9.3, .3, .2, .5, 3, .8, 0, 1, 0], drip_up: [-2.2, .6, 0, 0, 0, .8, .03, 1.6, 0], fish: [9.8, .1, .02, 0, 0, 1, .012, 1.1, 0], smoke: [-.55, .9, .95, 4.2, 0, .17, 0, 5.5, 0] };
const SIZE = { drip: .012, drip_up: .012, fish: .035, bubbles: .012, spray: .35, mist: .8, steam: .4, sheet: .6, dust: .1, breath: .08, sparks: .012, smoke: .22 };
const NAMES = Object.keys(TYPE);
export default function create(ctx) {
  const rng = makeRng(2024), W = ctx.state.weather; let N = 0, mesh, rain, at = 0, dirty = false, breath = true, nextB = 2, out = 0, aP, aV, aS, aC; const U = { uT: { value: 0 }, uWindV: { value: new THREE.Vector3() }, uK: { value: NAMES.map(n => new THREE.Vector4(TYPE[n][0], TYPE[n][1], TYPE[n][2], TYPE[n][3])) }, uL: { value: NAMES.map(n => new THREE.Vector4(TYPE[n][4], TYPE[n][5], TYPE[n][6], TYPE[n][8])) } };
  const none = {}, wo = { size: .4, count: 8, speed: 3 }, f = new THREE.Vector3(), p = new THREE.Vector3(), bo = { size: .07, count: 3, speed: .7, dir: f, spread: .25 };
  function build() {
    if (mesh) { ctx.scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); } N = { low: 240, medium: 460, high: 800 }[ctx.quality.name] || 460; at = 0; const g = new THREE.InstancedBufferGeometry(), mk = (v) => new THREE.InstancedBufferAttribute(new Float32Array(N * 4).fill(v), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = N; g.setAttribute('aP', aP = mk(-99)); g.setAttribute('aV', aV = mk(0)); g.setAttribute('aS', aS = mk(0)); g.setAttribute('aC', aC = mk(1));
    mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: lit({ ...U, tS: { value: ctx.assets.texture('spray_msk') } }), lights: true, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `${AIR_LIGHT} attribute vec4 aP,aV,aS,aC; uniform float uT; uniform vec3 uWindV; uniform vec4 uK[${NAMES.length}],uL[${NAMES.length}]; varying vec4 vC; varying vec2 vU; varying float vGl;
void main(){ int k=int(aS.z+.5); vec4 K=uK[k], L=uL[k]; float t=uT-aP.w, life=aV.w, u=t/life, e=(1.-exp(-K.y*t))/K.y; vec3 w=uWindV*K.z; vec3 v=aV.xyz-w, p=aP.xyz+v*e+w*t; p.y-=K.x*(t-e)/K.y; // drag towards the wind, gravity with drag
  if(k==4) p.xz+=vec2(sin(t*7.+aS.w*40.),cos(t*6.+aS.w*25.))*.02*min(1.,t*2.); vec3 vel=v*exp(-K.y*t)+w; vel.y-=K.x*e; float s=max(.0005,aS.x*(1.+K.w*u)); vec4 mvPosition=viewMatrix*vec4(p,1.); float d=-mvPosition.z; vec2 c=position.xy; float a=aS.w*6.283+(k==2||k==6||k==7||k==11?t*.3*(aS.w-.5):0.); vec2 off=vec2(c.x*cos(a)-c.y*sin(a),c.x*sin(a)+c.y*cos(a))*s;
  if(L.z>0.&&(k==1||k==5||k==9||k==10)){ vec3 vv=(viewMatrix*vec4(vel,0.)).xyz; vec2 n=normalize(vv.xy+1e-4); off=n*c.y*(s+length(vv.xy)*L.z)+vec2(-n.y,n.x)*c.x*s; } if(k==8) off=c*s;
  mvPosition.xy+=off; bool soft=k==2||k==3||k==6||k==7||k==11; float al=aC.a*L.y*(soft?smoothstep(0.,.18,u)*(1.-u)*(1.-u):smoothstep(1.,.55,u)); al*=soft?smoothstep(1.3,.35,s/max(d,.05)):smoothstep(.1,.35,d); // big soft sprites never fill the view
  gl_Position=u<0.||u>1.||al<.003?vec4(2.,2.,2.,1.):projectionMatrix*mvPosition; vC=vec4((L.w>.5?vec3(1.):airLight(mvPosition.xyz))*aC.rgb,al); vGl=L.w; vU=vec2(mod(L.x,2.)*.5+.25,L.x<1.5?.75:.25)+c*.245;
  #include <fog_vertex>
}`, fragmentShader: `#include <common>
#include <fog_pars_fragment>
uniform sampler2D tS; varying vec4 vC; varying vec2 vU; varying float vGl; void main(){ vec2 q=(fract(vU*2.)-.5)*2.; float a=vGl>.5?pow(max(0.,1.-dot(q,q)),2.):texture2D(tS,vU).r; a*=vC.a; if(a<.002) discard; gl_FragColor=vec4(vC.rgb,1.);
#include <fog_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-vGl)); }` })); mesh.frustumCulled = false; mesh.renderOrder = 22; mesh.name = 'particles'; ctx.scene.add(mesh);
  }
  const api = {
    out: createOutdoors(ctx), get count() { return N; }, breathe(on) { breath = on; },
    burst(type, pos, o = none) {
      if (!mesh) return; if (type === 'burst') { const n = Math.min(60, o.n ?? o.count ?? 40), sp = o.speed ?? 3; wo.speed = sp; wo.size = .45; wo.count = n * .22 | 0; api.burst('spray', pos, wo); wo.size = .8; wo.speed = sp * .5; wo.count = 5; api.burst('mist', pos, wo); wo.size = .02; wo.speed = sp * 1.2; wo.count = n * .6 | 0; api.burst('drip', pos, wo); return; } const k = NAMES.indexOf(type); if (k < 0) return; const T = TYPE[type], c = Math.min(o.count ?? o.n ?? 6, 40), s = o.size ?? SIZE[type], oy = o.y || 0, sp = o.speed ?? 1.5, D = o.dir, sd = o.spread ?? .55, life = o.life ?? T[7], C = o.color, al = o.alpha ?? 1, big = type === 'spray' || type === 'sheet' ? .6 : .3;
      for (let i = 0; i < c; i++) { let x = rng() * 2 - 1, y = rng() * 2 - 1, z = rng() * 2 - 1; const v = sp * (.45 + .75 * rng()); if (D) { x = D.x + x * sd; y = D.y + y * sd; z = D.z + z * sd; } const q = v / (Math.hypot(x, y, z) + .001), j = at; at = (at + 1) % N;
        aP.setXYZW(j, pos.x + (rng() - .5) * s * big, pos.y + oy + (rng() - .5) * s * big, pos.z + (rng() - .5) * s * big, ctx.time.now + rng() * .05); aV.setXYZW(j, x * q, y * q, z * q, life * (.7 + .6 * rng())); aS.setXYZW(j, s * (.55 + .9 * rng()) * .5, 0, k, rng()); if (C) aC.setXYZW(j, C.r, C.g, C.b, al); else if (type === 'dust') aC.setXYZW(j, .55, .5, .42, al); else aC.setXYZW(j, .85, .92, .92, al); } dirty = true;
    },
    init() {
      const house = [['boathouse', 4.6, 4], ['shed', 2.9, 3.4], ['horn', 2.8, 4], ['cottage', 3.6, 3.6]]; house.forEach(([n, r, h], i) => ROOFS.value[i + 1].set(PLACES[n][0], PLACES[n][1], r, PLACES[n][2] + h)); if (ctx.renderer) { build(); rain = createRain(ctx, rng); ctx.bus.on('quality', build); } api.out.init();
    },
    fixed(dt) { api.out.fixed(dt); },
    reset() { api.out.reset(); if (!mesh) return; aP.array.fill(-99); aP.needsUpdate = true; nextB = 2; },
    update(dt) {
      if (!mesh) return; const t = ctx.time.now + Math.min(1, ctx.alpha || 0) / 60; U.uT.value = t; U.uWindV.value.set(W.vx * .9, 0, W.vz * .9); const R = ctx.cfg.roofs; if (R) for (let i = 0; i < Math.min(4, R.length); i++) ROOFS.value[i + 5].set(R[i].x, R[i].z, R[i].r, R[i].y);
      const P = ctx.state.player, mode = ctx.state.mode, cold = W.temp < 9 && P.room !== 'kitchen';                    // breath: out every few seconds, faster when you run
      if (breath && cold && mode !== 'title' && mode !== 'boot' && !(ctx.cfg.underwater?.on > .5)) { nextB -= dt * (1 + 1.3 * Math.min(1, (P.moving || 0))); if (nextB <= 0) { nextB = 3.4 + rng() * .7; out = .7; } if (out > 0) { out -= dt; if (rng() < dt * 11) { ctx.camera.getWorldDirection(f); ctx.camera.getWorldPosition(p).addScaledVector(f, .22); p.y -= .13; f.y -= .25; bo.size = .09 + .05 * rng(); bo.count = 1; api.burst('breath', p, bo); } } }
      if (dirty) { aP.needsUpdate = aV.needsUpdate = aS.needsUpdate = aC.needsUpdate = true; dirty = false; } rain.update(dt, t); api.out.update(dt);
    },
  };
  return api;
}
