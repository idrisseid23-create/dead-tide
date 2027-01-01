// Rain, hail and, under water, drifting specks. All drops live in a box that moves with the eye; the graphics card does the falling.
// Also the little rings and crowns where drops land near you, hailstones that bounce where they land, and a few sheets of low mist.
import * as THREE from 'three';
import { AIR_LIGHT, lit } from './particles-glsl.js';
import { groundHeight } from '../world/ground.js';
const BX = 15, BY = 11;
function quads(n, attrs, copies = 1) { const g = new THREE.InstancedBufferGeometry(), v = [], x = []; for (let i = 0; i < copies; i++) { v.push(-1, 0, i, 1, 0, i, 1, 1, i, -1, 1, i); x.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(x); g.instanceCount = n; for (const k in attrs) g.setAttribute(k, attrs[k]); return g; }

export function createRain(ctx, rng) {
  const W = ctx.state.weather, group = new THREE.Group(), fall = new THREE.Vector3(), vel = new THREE.Vector3(0, -8.5, 0), cam = new THREE.Vector3(), o = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0), hit = { hit: false, dist: 0, point: new THREE.Vector3(), normal: new THREE.Vector3(), surface: '' };
  let rain, splash, sheets, nSplash = 0, at = 0, owed = 0, n = 0; group.name = 'weather_fx'; ctx.scene.add(group);
  const U = { uCam: { value: cam }, uFall: { value: fall }, uVel: { value: vel }, uAmt: { value: new THREE.Vector4() }, uPx: { value: .002 }, uT: { value: 0 }, uFog: { value: new THREE.Vector4() } };
  const sprite = { value: ctx.assets.texture('spray_msk') }, foam = { value: ctx.assets.texture('foam_msk') };

  function build() {
    for (const m of [rain, splash, sheets]) if (m) { group.remove(m); m.geometry.dispose(); m.material.dispose(); }
    const q = ctx.quality; n = q.rain; const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = i % 4 === 3 ? (i >> 2) / n : rng();     // sorted by w: light rain is the first part of the list
    rain = new THREE.Mesh(quads(n, { aQ: new THREE.InstancedBufferAttribute(s, 4) }, 3), new THREE.ShaderMaterial({ uniforms: lit(U), lights: true, fog: true, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide,
      vertexShader: `${AIR_LIGHT} attribute vec4 aQ; uniform vec3 uCam,uFall,uVel; uniform vec4 uAmt; uniform float uPx,uT; varying vec4 vC; varying vec3 vQ;
void main(){ vec4 aS=fract(aQ+position.z*vec4(.373,.617,.239,0.)); const vec3 B=vec3(${BX}.,${BY}.,${BX}.); bool wet=uAmt.z>.5; bool hail=!wet&&aS.z<uAmt.y*.5; float on=wet?step(aS.w,.3):hail?1.:step(aS.w,uAmt.x);
  vec3 f=uFall*(hail?1.45:.85+.3*aS.z); if(wet) f=uFall*.0+vec3(sin(uT*.13+aS.x*40.),sin(uT*.11+aS.y*30.)-uT*.02,cos(uT*.09+aS.z*50.))*.8;
  vec3 r=mod(aS.xyz*B+f-uCam,B)-B*vec3(.5,.42,.5), p=uCam+r; vec3 v=hail?uVel*1.45:uVel*(.85+.3*aS.z); float d=length(r), len=wet?.004+.008*aS.y:hail?.045:(.12+.14*uAmt.x)*(.6+.8*aS.y), w=wet?len*.5:hail?.009:.0009+.0009*aS.y;
  float want=max(w,uPx*d*.62), a=w/want; w=want; vec3 dir=wet?vec3(0.,1.,0.):normalize(v), side=normalize(cross(dir,normalize(r)+1e-4)); p+=side*w*position.x-dir*len*(position.y-.5);
  on*=(wet?1.:openSky(p))*smoothstep(${(BX / 2).toFixed(1)},${(BX / 2 - 3).toFixed(1)},length(r.xz))*smoothstep(.5,2.2,d); vec4 mvPosition=viewMatrix*vec4(p,1.); gl_Position=on<.01?vec4(2.,2.,2.,1.):projectionMatrix*mvPosition;
  float al=sqrt(a)*on*(wet?.5:hail?.9:.8); vec3 L=airLight(mvPosition.xyz); L/=1.+(hail?.6:2.4)*max(L.r,max(L.g,L.b)); vC=vec4(L*(hail?.8:wet?.5:.09+.26*aS.y*aS.y*aS.y),al); /* near drops in the torch must not burn white */ vQ=vec3(position.x,position.y*2.-1.,wet||hail?1.:0.);
  #include <fog_vertex>
}`, fragmentShader: `#include <common>
#include <fog_pars_fragment>
varying vec4 vC; varying vec3 vQ; void main(){ float e=vQ.z>.5?smoothstep(1.,.3,length(vQ.xy)):(1.-vQ.x*vQ.x)*pow(1.-vQ.y*vQ.y,1.6)*(.75+.25*vQ.y); gl_FragColor=vec4(vC.rgb,1.); float a=vC.a*e; 
#include <fog_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*a,a*.35); }` })); rain.frustumCulled = false; rain.renderOrder = 20; rain.name = 'rain';
    nSplash = q.name === 'low' ? 70 : q.name === 'high' ? 220 : 140; const P = new THREE.InstancedBufferAttribute(new Float32Array(nSplash * 4).fill(-99), 4).setUsage(THREE.DynamicDrawUsage);
    splash = new THREE.Mesh(quads(nSplash, { aP: P }), new THREE.ShaderMaterial({ uniforms: lit({ ...U, tS: sprite }), lights: true, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `${AIR_LIGHT} attribute vec4 aP; uniform float uT,uPx; uniform vec3 uCam; uniform vec4 uAmt; varying vec4 vC; varying vec3 vQ; void main(){ float h=fract(aP.x*7.31+aP.z*3.17), g=fract(aP.x*3.73+aP.z*9.1), up=step(h,.45); bool ice=g<uAmt.y*.8; float life=ice?.62:up>.5?.13:.34, t=(uT-aP.w)/life; vec3 p=aP.xyz; vec2 c=vec2(position.x,position.y*2.-1.);
  if(ice){ float q=t<.62?t/.62:(t-.62)/.38; p.y+=(t<.62?.07+.24*h:.02+.05*h)*4.*q*(1.-q)+.004; p.xz+=vec2(cos(g*90.),sin(g*90.))*.16*t; up=2.; } // a stone bounces twice and lies still
  else if(up>.5){ vec3 s=normalize(vec3(uCam.z-p.z,0.,p.x-uCam.x)+1e-4); p+=s*c.x*(.022+.03*t)+vec3(0.,1.,0.)*(.5+.5*c.y)*(.03+.05*h)*sin(clamp(t,0.,1.)*2.6+.4); } else p.xz+=c*(.012+.05*t); vec4 mvPosition=viewMatrix*vec4(p,1.); if(ice) mvPosition.xy+=c*max(.0045+.004*h,uPx*-mvPosition.z*.7); gl_Position=t<0.||t>1.?vec4(2.,2.,2.,1.):projectionMatrix*mvPosition; gl_Position.z-=.0004*gl_Position.w*(up>.5?0.:1.); vC=vec4(airLight(mvPosition.xyz)*.75,(ice?smoothstep(1.,.8,t):(1.-t)*(1.-t))*smoothstep(8.,5.,length(mvPosition.xyz))); vQ=vec3(c,up);
  #include <fog_vertex>
}`, fragmentShader: `#include <common>
#include <fog_pars_fragment>
uniform sampler2D tS; varying vec4 vC; varying vec3 vQ; void main(){ float r=length(vQ.xy), a=vQ.z>1.5?smoothstep(1.,.5,r):vQ.z>.5?texture2D(tS,vec2(.75,.75)+vQ.xy*.24).r*1.2:smoothstep(.22,.0,abs(r-.74))*.55; a*=vC.a; gl_FragColor=vec4(vC.rgb,1.);
#include <fog_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*a,a*(vQ.z>1.5?.8:.4)); }` })); splash.frustumCulled = false; splash.renderOrder = 19; splash.name = 'rain_splash';
    // Mist: a handful of wide soft sheets standing in the low air, never more than `m` of them
    const m = q.name === 'low' ? 3 : q.name === 'high' ? 7 : 5, a = new Float32Array(m * 4); for (let i = 0; i < m; i++) { const g = (i + rng() * .6) / m * 6.283; a[i * 4] = Math.sin(g) * (9 + 9 * rng()); a[i * 4 + 1] = Math.cos(g) * (9 + 9 * rng()); a[i * 4 + 2] = rng(); a[i * 4 + 3] = 9 + rng() * 7; }
    sheets = new THREE.Mesh(quads(m, { aM: new THREE.InstancedBufferAttribute(a, 4) }), new THREE.ShaderMaterial({ uniforms: lit({ ...U, tF: foam }), lights: true, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `${AIR_LIGHT} attribute vec4 aM; uniform vec3 uCam; uniform vec4 uFog; uniform float uT; varying vec3 vC; varying vec4 vQ; void main(){ vec2 c=mod(aM.xy*2.3+uFog.xy*(.7+.5*aM.z)-uCam.xz+22.,44.)-22.; float d=length(c)+.01; vec2 s=vec2(c.y,-c.x)/d; vec3 p=vec3(uCam.x+c.x+s.x*position.x*aM.w,uFog.w+position.y*(1.6+1.6*aM.z)-.25,uCam.z+c.y+s.y*position.x*aM.w); vec4 mvPosition=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mvPosition; vC=airLight(mvPosition.xyz)*.5; vQ=vec4(position.x,position.y,aM.z*9.+position.x*aM.w*.03,uFog.z*openSky(p)*smoothstep(4.,10.,d)*smoothstep(22.,16.,d));
  #include <fog_vertex>
}`, fragmentShader: `#include <common>
#include <fog_pars_fragment>
uniform sampler2D tF; uniform float uT; varying vec3 vC; varying vec4 vQ; void main(){ vec2 u=vec2(vQ.z,vQ.y*.16); float n=texture2D(tF,u*.5+vec2(uT*.004,0.)).b*.6+texture2D(tF,u*1.3-vec2(uT*.006,.3)).b*.4; float y=vQ.y, a=smoothstep(.25,.85,n)*(1.-vQ.x*vQ.x)*smoothstep(0.,.25,y)*(1.-y)*(1.-y)*.5*vQ.w; gl_FragColor=vec4(vC,1.);
#include <fog_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*a,a); }` })); sheets.frustumCulled = false; sheets.renderOrder = 18; sheets.name = 'mist_sheets'; group.add(rain, splash, sheets);
  }
  build(); ctx.bus.on('quality', build);
  const inside = (x, y, z) => { for (const r of rain.material.uniforms.uRoofs.value) if (r.z > 0 && y < r.w && Math.hypot(x - r.x, z - r.y) < r.z) return true; return false; };
  return {
    get count() { return n; },
    update(dt, t) {
      ctx.camera.getWorldPosition(cam); const wet = (ctx.cfg.underwater?.on || 0) > .5, amt = W.rain; vel.set(W.vx * .8, -(6.2 + 3 * amt), W.vz * .8); fall.addScaledVector(vel, dt); for (const k of ['x', 'y', 'z']) fall[k] %= (k === 'y' ? BY : BX) * 2000;
      U.uAmt.value.set(amt > .01 ? .12 + .88 * amt : 0, W.hail, wet ? 1 : 0, 0); U.uT.value = t; const h = ctx.sys.render?.size?.sh || ctx.renderer.domElement.height || 720; U.uPx.value = 2 * Math.tan(ctx.camera.fov * Math.PI / 360) / h;
      rain.visible = wet || amt > .01 || W.hail > .02; rain.geometry.instanceCount = wet ? Math.min(n, 170) : W.hail > .02 ? n : Math.max(1, Math.ceil(n * U.uAmt.value.x)); splash.visible = !wet && (amt > .02 || W.hail > .05);
      const low = Math.max(0, W.fog * (W.fogTop < 14 ? 1.6 : .5)); U.uFog.value.set(W.fogX, W.fogZ, Math.min(.75, low), Math.max(.1, groundHeight(cam.x, cam.z))); sheets.visible = !wet && low > .03 && cam.y < 14;
      if (!splash.visible) return; owed = Math.min(12, owed + dt * nSplash / .34 * Math.min(1, amt * 1.3 + W.hail)); const P = splash.geometry.attributes.aP, ph = ctx.sys.physics; let did = false, rays = cam.y - groundHeight(cam.x, cam.z) > 3.5 ? 5 : 2; /* looking for a roof or a grating costs time: a few drops a frame are enough */
      while (owed >= 1) { owed--; const a = rng() * 6.283, r = .6 + 6.5 * Math.pow(rng(), .7), x = cam.x + Math.sin(a) * r, z = cam.z + Math.cos(a) * r; if (inside(x, cam.y, z)) continue; let y = groundHeight(x, z); const sea = ctx.sys.ocean?.height?.(x, z) ?? -9; if (sea > y) { y = sea; if (rng() < .5) continue; }
        if (ph?.ray && rays > 0) { rays--; o.set(x, Math.max(cam.y + 5, y + 1), z); hit.hit = false; ph.ray(o, down, 14, hit); if (hit.hit && hit.point.y > y) y = hit.point.y; else if (cam.y - y > 6) continue; } P.setXYZW(at, x, y + .012, z, t); at = (at + 1) % nSplash; did = true; }
      if (did) P.needsUpdate = true;
    },
  };
}
