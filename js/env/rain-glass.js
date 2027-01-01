// Water on the glass: beads that mist and rain leave, and drops that gather, run down in crooked lines and stop again.
// One draw call: the eight panes of the lamp room when he is up there, else the two windows of the room he is in.
// createRainGlass(ctx, glass) -> { wet 0..1 beads, run 0..1 how many run, count planes drawn, mesh }      glass: breath-glass.js, for the places of the windows
import * as THREE from 'three'; import { TOP } from '../core/map.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export function createRainGlass(ctx, glass) {
  const S = ctx.state, W = S.weather, P = S.player, U = { uGW: { value: 0 }, uGR: { value: 0 }, uGT: { value: 0 }, uWind: { value: 0 } }, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(); let mesh = null, size = null, shown = '', t = 0;
  const put = (i, x, y, z, yaw, w, h, k) => { mesh.setMatrixAt(i, m4.compose(p.set(x, y, z), q.setFromAxisAngle(UP, yaw), s.set(w, h, 1))); size.setXYZ(i, w, h, k); };
  const api = {
    wet: 0, run: 0, get count() { return mesh?.visible ? mesh.count : 0; }, get mesh() { return mesh; },
    init() {
      if (!ctx.renderer) return; const g = new THREE.PlaneGeometry(1, 1); size = new THREE.InstancedBufferAttribute(new Float32Array(24), 3); g.setAttribute('iS', size);
      const m = new THREE.MeshStandardMaterial({ name: 'drops on glass', color: 0x1a2022, roughness: .07, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 }); m.onBeforeCompile = (o) => { Object.assign(o.uniforms, U);
        o.vertexShader = o.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 iS; varying vec3 vG; varying float vGd;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=vec3(uv*iS.xy,iS.z); vGd=-(modelViewMatrix*instanceMatrix*vec4(position,1.)).z;');
        o.fragmentShader = o.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vG; varying float vGd; uniform float uGW,uGR,uGT,uWind; vec2 gDrop; float gAl;
vec3 gH3(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
// round beads on a grid of n to the metre: xy slope, z cover
vec3 gBead(vec2 u,float n,float amt){ vec2 c=floor(u*n), f=fract(u*n)-.5; vec3 h=gH3(c+vG.z*17.); if(h.z>amt) return vec3(0.); vec2 o=(h.xy-.5)*.5; float r=.10+.26*h.x*h.y+.10*h.z; vec2 d=(f-o)/r; d.y*=.86; float q=dot(d,d); return q>1.?vec3(0.):vec3(d*(.35+.65*q),smoothstep(1.,.72,q)); }
// drops that run: one to a column, with a thin wet line and small beads left above it
vec3 gRun(vec2 u,float n,float amt){ float c=floor(u.x*n); vec3 h=gH3(vec2(c,vG.z*31.+n)); if(h.x>amt) return vec3(0.); float T=uGT*(.05+.10*h.y)+h.z*9., cyc=floor(T), a=fract(T); a=a*.55+.45*smoothstep(.25,.6,a)*a; h=gH3(vec2(c+cyc*7.,vG.z*31.+n)); float y=vG.z>7.5?1.3:3.; float head=y*(1.05-1.15*a*a*(3.-2.*a)); float w=.010+.008*h.y, x0=(c+.5+(h.z-.5)*.5)/n+.007*sin(u.y*23.+h.x*40.)+.004*sin(u.y*61.+h.y*40.)+uWind*.03*(head-u.y); vec2 d=vec2((u.x-x0)/w,(u.y-head)/(w*1.5)); float q=dot(d,d); if(q<1.) return vec3(d*(.35+.65*q),smoothstep(1.,.7,q)); float up=u.y-head; if(up>0.){ float tw=w*.42*(1.-up/(.35+.9*h.x)); float e=abs(u.x-x0)/max(tw,1e-4); if(tw>0.&&e<1.) return vec3((u.x-x0)/tw*.6,0.,(1.-e*e)*.55); } return vec3(0.); }`)
          .replace('#include <map_fragment>', `{ float far=smoothstep(1.,4.5,vGd); vec3 a=gBead(vG.xy,46.,uGW*.62)*(1.-far), b=gBead(vG.xy+.31,17.,uGW*.34), c=gRun(vG.xy,8.,uGR*.62), d=gRun(vG.xy+.037,13.,uGR*.34); vec3 k=c.z>b.z?c:b; k=d.z>k.z?d:k; k=a.z>k.z?a:k; gDrop=k.xy; gAl=k.z; if(gAl<.02) discard; float rim=dot(k.xy,k.xy); diffuseColor.a=gAl*(.16+.42*rim); diffuseColor.rgb*=.5+.8*max(0.,-k.y); }`)
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+faceDirection*(mat3(viewMatrix)*vec3(0.,1.,0.)*gDrop.y+normalize(cross(mat3(viewMatrix)*vec3(0.,1.,0.),normal))*gDrop.x)*.9);')
          .replace('#include <opaque_fragment>', 'diffuseColor.a=max(diffuseColor.a,min(.9,gAl*dot(reflectedLight.directSpecular+reflectedLight.indirectSpecular,vec3(.5))));\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'rainglass1';
      mesh = new THREE.InstancedMesh(g, m, 8); mesh.name = 'drops on glass'; mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.userData.thin = false; ctx.scene.add(mesh);
    },
    reset() { api.wet = clamp(W.rain * 2 + (W.fog > .15 ? .5 : 0)); api.run = clamp(W.rain * 1.5); shown = ''; },
    fixed(dt) { if ((t += dt) < .25) return; const goal = clamp(W.rain * 2.4 + (W.fog > .12 ? .25 + .45 * W.fog : 0)), run = clamp(W.rain * 1.7 + (W.fog > .7 ? .12 : 0)); api.wet += (goal - api.wet) * t / (goal > api.wet ? 9 : 110); api.run += (run - api.run) * t / (run > api.run ? 7 : 25); t = 0; },
    update() {
      if (!mesh) return; const up = P.room === 'lamp' || P.room === 'balcony', B = ctx.sys.tower?.mats?.U?.uBroken?.value, key = up ? 'lamp' + (B ? B[0] + B[1] * 2 + B[2] * 4 + B[3] * 8 + B[4] * 16 + B[5] * 32 + B[6] * 64 + B[7] * 128 : '') : P.room; const on = api.wet > .03 && (up || glass.panes.some(q => q.room === key)); if (!on) { mesh.visible = false; return; }
      U.uGW.value = api.wet; U.uGR.value = api.run; U.uGT.value = ctx.time.now % 3600; U.uWind.value = clamp(W.now / 22) * .6; mesh.visible = true; if (shown === key) return; shown = key; let n = 0;
      if (up) for (let k = 0; k < 8; k++) { if (B?.[k]) continue; const a = k * Math.PI / 4; put(n++, Math.sin(a) * 2.60, TOP + 23.73, -Math.cos(a) * 2.60, Math.PI - a + Math.PI, 1.92, 2.94, k); } else for (let i = 0; i < glass.panes.length && n < 8; i++) { const w = glass.panes[i]; if (w.room !== key) continue; const r = Math.hypot(w.x, w.z), e = .05 / r; put(n++, w.x * (1 + e), w.y, w.z * (1 + e), w.yaw, .80, 1.20, 8 + i); }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = size.needsUpdate = true;
    },
  };
  return api;
}
