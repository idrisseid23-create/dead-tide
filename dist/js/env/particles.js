import {
  beachAt,
  coast,
  groundHeight,
  noise
} from "../core/part-XLOGB446.js";
import {
  PLACES,
  TOP,
  outerRadius
} from "../core/part-QM752ERP.js";
import {
  makeRng
} from "../core/part-2SAEKNQP.js";
import "../core/part-M3WFDSJA.js";

// js/env/particles.js
import * as THREE11 from "three";

// js/env/particles-glsl.js
import * as THREE from "three";
var AIR_LIGHT = (
  /* glsl */
  `
#include <common>
#define dFdx(v) ((v)*0.)
#define dFdy(v) ((v)*0.)
#include <lights_pars_begin>
#include <fog_pars_vertex>
uniform vec4 uRoofs[9];
float airGlint(float c){ return .30+.45*pow(max(c,0.),3.)+2.4*pow(max(c,0.),14.)+.35*pow(max(-c,0.),8.); }
vec3 airLight(vec3 mv){ vec3 V=normalize(-mv), c=ambientLightColor*.32; IncidentLight l;
  #if NUM_HEMI_LIGHTS > 0
  for(int i=0;i<NUM_HEMI_LIGHTS;i++) c+=(hemisphereLights[i].skyColor*.6+hemisphereLights[i].groundColor*.4)*.3;
  #endif
  #if NUM_DIR_LIGHTS > 0
  for(int i=0;i<NUM_DIR_LIGHTS;i++){ getDirectionalLightInfo(directionalLights[i],l); c+=l.color*airGlint(-dot(l.direction,V))*.5; }
  #endif
  #if NUM_POINT_LIGHTS > 0
  for(int i=0;i<NUM_POINT_LIGHTS;i++){ getPointLightInfo(pointLights[i],mv,l); c+=l.color*airGlint(-dot(l.direction,V)); }
  #endif
  #if NUM_SPOT_LIGHTS > 0
  for(int i=0;i<NUM_SPOT_LIGHTS;i++){ getSpotLightInfo(spotLights[i],mv,l); c+=min(l.color,vec3(14.))*airGlint(-dot(l.direction,V)); }
  #endif
  return c; }
// 0 under a roof. uRoofs: x, z, radius, top. The first one is the tower.
float openSky(vec3 p){ float o=1.; for(int i=0;i<9;i++){ vec4 r=uRoofs[i]; if(r.z>0.&&p.y<r.w&&distance(p.xz,r.xy)<r.z) o=0.; } return o; }
`
);
var ROOFS = { value: Array.from({ length: 9 }, () => new THREE.Vector4(0, 0, 0, 0)) };
ROOFS.value[0].set(0, 0, outerRadius(TOP + 12) + 0.25, TOP + 25.6);
var lit = (extra) => {
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog]);
  return Object.assign(u, extra, { uRoofs: ROOFS });
};

// js/env/particles-rain.js
import * as THREE2 from "three";
var BX = 15;
var BY = 11;
function quads(n, attrs, copies = 1) {
  const g = new THREE2.InstancedBufferGeometry(), v = [], x = [];
  for (let i = 0; i < copies; i++) {
    v.push(-1, 0, i, 1, 0, i, 1, 1, i, -1, 1, i);
    x.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  }
  g.setAttribute("position", new THREE2.Float32BufferAttribute(v, 3));
  g.setIndex(x);
  g.instanceCount = n;
  for (const k in attrs) g.setAttribute(k, attrs[k]);
  return g;
}
function createRain(ctx, rng) {
  const W = ctx.state.weather, group = new THREE2.Group(), fall = new THREE2.Vector3(), vel = new THREE2.Vector3(0, -8.5, 0), cam = new THREE2.Vector3(), o = new THREE2.Vector3(), down = new THREE2.Vector3(0, -1, 0), hit = { hit: false, dist: 0, point: new THREE2.Vector3(), normal: new THREE2.Vector3(), surface: "" };
  let rain, splash, sheets, nSplash = 0, at = 0, owed = 0, n = 0;
  group.name = "weather_fx";
  ctx.scene.add(group);
  const U = { uCam: { value: cam }, uFall: { value: fall }, uVel: { value: vel }, uAmt: { value: new THREE2.Vector4() }, uPx: { value: 2e-3 }, uT: { value: 0 }, uFog: { value: new THREE2.Vector4() } };
  const sprite = { value: ctx.assets.texture("spray_msk") }, foam = { value: ctx.assets.texture("foam_msk") };
  function build() {
    for (const m2 of [rain, splash, sheets]) if (m2) {
      group.remove(m2);
      m2.geometry.dispose();
      m2.material.dispose();
    }
    const q = ctx.quality;
    n = q.rain;
    const s = new Float32Array(n * 4);
    for (let i = 0; i < s.length; i++) s[i] = i % 4 === 3 ? (i >> 2) / n : rng();
    rain = new THREE2.Mesh(quads(n, { aQ: new THREE2.InstancedBufferAttribute(s, 4) }, 3), new THREE2.ShaderMaterial({
      uniforms: lit(U),
      lights: true,
      fog: true,
      transparent: true,
      depthWrite: false,
      blending: THREE2.CustomBlending,
      blendSrc: THREE2.OneFactor,
      blendDst: THREE2.OneMinusSrcAlphaFactor,
      side: THREE2.DoubleSide,
      vertexShader: `${AIR_LIGHT} attribute vec4 aQ; uniform vec3 uCam,uFall,uVel; uniform vec4 uAmt; uniform float uPx,uT; varying vec4 vC; varying vec3 vQ;
void main(){ vec4 aS=fract(aQ+position.z*vec4(.373,.617,.239,0.)); const vec3 B=vec3(${BX}.,${BY}.,${BX}.); bool wet=uAmt.z>.5; bool hail=!wet&&aS.z<uAmt.y*.5; float on=wet?step(aS.w,.3):hail?1.:step(aS.w,uAmt.x);
  vec3 f=uFall*(hail?1.45:.85+.3*aS.z); if(wet) f=uFall*.0+vec3(sin(uT*.13+aS.x*40.),sin(uT*.11+aS.y*30.)-uT*.02,cos(uT*.09+aS.z*50.))*.8;
  vec3 r=mod(aS.xyz*B+f-uCam,B)-B*vec3(.5,.42,.5), p=uCam+r; vec3 v=hail?uVel*1.45:uVel*(.85+.3*aS.z); float d=length(r), len=wet?.004+.008*aS.y:hail?.03:(.12+.14*uAmt.x)*(.6+.8*aS.y), w=wet?len*.5:hail?.005:.0009+.0009*aS.y;
  float want=max(w,uPx*d*.62), a=w/want; w=want; vec3 dir=wet?vec3(0.,1.,0.):normalize(v), side=normalize(cross(dir,normalize(r)+1e-4)); p+=side*w*position.x-dir*len*(position.y-.5);
  on*=(wet?1.:openSky(p))*smoothstep(${(BX / 2).toFixed(1)},${(BX / 2 - 3).toFixed(1)},length(r.xz))*smoothstep(.5,2.2,d); vec4 mvPosition=viewMatrix*vec4(p,1.); gl_Position=on<.01?vec4(2.,2.,2.,1.):projectionMatrix*mvPosition;
  float al=sqrt(a)*on*(wet?.5:hail?.9:.8); vec3 L=airLight(mvPosition.xyz); L/=1.+2.4*max(L.r,max(L.g,L.b)); vC=vec4(L*(hail?.5:wet?.5:.09+.26*aS.y*aS.y*aS.y),al); /* near drops in the torch must not burn white */ vQ=vec3(position.x,position.y*2.-1.,wet||hail?1.:0.);
  #include <fog_vertex>
}`,
      fragmentShader: `#include <common>
#include <fog_pars_fragment>
varying vec4 vC; varying vec3 vQ; void main(){ float e=vQ.z>.5?smoothstep(1.,.3,length(vQ.xy)):(1.-vQ.x*vQ.x)*pow(1.-vQ.y*vQ.y,1.6)*(.75+.25*vQ.y); gl_FragColor=vec4(vC.rgb,1.); float a=vC.a*e; 
#include <fog_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*a,a*.35); }`
    }));
    rain.frustumCulled = false;
    rain.renderOrder = 20;
    rain.name = "rain";
    nSplash = q.name === "low" ? 70 : q.name === "high" ? 220 : 140;
    const P = new THREE2.InstancedBufferAttribute(new Float32Array(nSplash * 4).fill(-99), 4).setUsage(THREE2.DynamicDrawUsage);
    splash = new THREE2.Mesh(quads(nSplash, { aP: P }), new THREE2.ShaderMaterial({
      uniforms: lit({ ...U, tS: sprite }),
      lights: true,
      fog: true,
      transparent: true,
      depthWrite: false,
      side: THREE2.DoubleSide,
      blending: THREE2.CustomBlending,
      blendSrc: THREE2.OneFactor,
      blendDst: THREE2.OneMinusSrcAlphaFactor,
      vertexShader: `${AIR_LIGHT} attribute vec4 aP; uniform float uT,uPx; uniform vec3 uCam; uniform vec4 uAmt; varying vec4 vC; varying vec3 vQ; void main(){ float h=fract(aP.x*7.31+aP.z*3.17), g=fract(aP.x*3.73+aP.z*9.1), up=step(h,.45); bool ice=g<uAmt.y*.8; float life=ice?.62:up>.5?.13:.34, t=(uT-aP.w)/life; vec3 p=aP.xyz; vec2 c=vec2(position.x,position.y*2.-1.);
  if(ice){ float q=t<.62?t/.62:(t-.62)/.38; p.y+=(t<.62?.07+.24*h:.02+.05*h)*4.*q*(1.-q)+.004; p.xz+=vec2(cos(g*90.),sin(g*90.))*.16*t; up=2.; } // a stone bounces twice and lies still
  else if(up>.5){ vec3 s=normalize(vec3(uCam.z-p.z,0.,p.x-uCam.x)+1e-4); p+=s*c.x*(.022+.03*t)+vec3(0.,1.,0.)*(.5+.5*c.y)*(.03+.05*h)*sin(clamp(t,0.,1.)*2.6+.4); } else p.xz+=c*(.012+.05*t); vec4 mvPosition=viewMatrix*vec4(p,1.); if(ice) mvPosition.xy+=c*max(.0045+.004*h,uPx*-mvPosition.z*.7); gl_Position=t<0.||t>1.?vec4(2.,2.,2.,1.):projectionMatrix*mvPosition; gl_Position.z-=.0004*gl_Position.w*(up>.5?0.:1.); vC=vec4(airLight(mvPosition.xyz)*.75,(ice?smoothstep(1.,.8,t):(1.-t)*(1.-t))*smoothstep(8.,5.,length(mvPosition.xyz))); vQ=vec3(c,up);
  #include <fog_vertex>
}`,
      fragmentShader: `#include <common>
#include <fog_pars_fragment>
uniform sampler2D tS; varying vec4 vC; varying vec3 vQ; void main(){ float r=length(vQ.xy), a=vQ.z>1.5?smoothstep(1.,.5,r):vQ.z>.5?texture2D(tS,vec2(.75,.75)+vQ.xy*.24).r*1.2:smoothstep(.22,.0,abs(r-.74))*.55; a*=vC.a; gl_FragColor=vec4(vC.rgb,1.);
#include <fog_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*a,a*(vQ.z>1.5?.8:.4)); }`
    }));
    splash.frustumCulled = false;
    splash.renderOrder = 19;
    splash.name = "rain_splash";
    const m = q.name === "low" ? 3 : q.name === "high" ? 7 : 5, a = new Float32Array(m * 4);
    for (let i = 0; i < m; i++) {
      const g = (i + rng() * 0.6) / m * 6.283;
      a[i * 4] = Math.sin(g) * (9 + 9 * rng());
      a[i * 4 + 1] = Math.cos(g) * (9 + 9 * rng());
      a[i * 4 + 2] = rng();
      a[i * 4 + 3] = 9 + rng() * 7;
    }
    sheets = new THREE2.Mesh(quads(m, { aM: new THREE2.InstancedBufferAttribute(a, 4) }), new THREE2.ShaderMaterial({
      uniforms: lit({ ...U, tF: foam }),
      lights: true,
      fog: true,
      transparent: true,
      depthWrite: false,
      side: THREE2.DoubleSide,
      blending: THREE2.CustomBlending,
      blendSrc: THREE2.OneFactor,
      blendDst: THREE2.OneMinusSrcAlphaFactor,
      vertexShader: `${AIR_LIGHT} attribute vec4 aM; uniform vec3 uCam; uniform vec4 uFog; uniform float uT; varying vec3 vC; varying vec4 vQ; void main(){ vec2 c=mod(aM.xy*2.3+uFog.xy*(.7+.5*aM.z)-uCam.xz+22.,44.)-22.; float d=length(c)+.01; vec2 s=vec2(c.y,-c.x)/d; vec3 p=vec3(uCam.x+c.x+s.x*position.x*aM.w,uFog.w+position.y*(1.6+1.6*aM.z)-.25,uCam.z+c.y+s.y*position.x*aM.w); vec4 mvPosition=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mvPosition; vC=airLight(mvPosition.xyz)*.5; vQ=vec4(position.x,position.y,aM.z*9.+position.x*aM.w*.03,uFog.z*openSky(p)*smoothstep(4.,10.,d)*smoothstep(22.,16.,d));
  #include <fog_vertex>
}`,
      fragmentShader: `#include <common>
#include <fog_pars_fragment>
uniform sampler2D tF; uniform float uT; varying vec3 vC; varying vec4 vQ; void main(){ vec2 u=vec2(vQ.z,vQ.y*.16); float n=texture2D(tF,u*.5+vec2(uT*.004,0.)).b*.6+texture2D(tF,u*1.3-vec2(uT*.006,.3)).b*.4; float y=vQ.y, a=smoothstep(.25,.85,n)*(1.-vQ.x*vQ.x)*smoothstep(0.,.25,y)*(1.-y)*(1.-y)*.5*vQ.w; gl_FragColor=vec4(vC,1.);
#include <fog_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*a,a); }`
    }));
    sheets.frustumCulled = false;
    sheets.renderOrder = 18;
    sheets.name = "mist_sheets";
    group.add(rain, splash, sheets);
  }
  build();
  ctx.bus.on("quality", build);
  const inside = (x, y, z) => {
    for (const r of rain.material.uniforms.uRoofs.value) if (r.z > 0 && y < r.w && Math.hypot(x - r.x, z - r.y) < r.z) return true;
    return false;
  };
  return {
    get count() {
      return n;
    },
    update(dt, t) {
      ctx.camera.getWorldPosition(cam);
      const wet = (ctx.cfg.underwater?.on || 0) > 0.5, amt = W.rain;
      vel.set(W.vx * 0.8, -(6.2 + 3 * amt), W.vz * 0.8);
      fall.addScaledVector(vel, dt);
      for (const k of ["x", "y", "z"]) fall[k] %= (k === "y" ? BY : BX) * 2e3;
      U.uAmt.value.set(amt > 0.01 ? 0.12 + 0.88 * amt : 0, W.hail, wet ? 1 : 0, 0);
      U.uT.value = t;
      const h = ctx.sys.render?.size?.sh || ctx.renderer.domElement.height || 720;
      U.uPx.value = 2 * Math.tan(ctx.camera.fov * Math.PI / 360) / h;
      rain.visible = wet || amt > 0.01 || W.hail > 0.02;
      rain.geometry.instanceCount = wet ? Math.min(n, 170) : W.hail > 0.02 ? n : Math.max(1, Math.ceil(n * U.uAmt.value.x));
      splash.visible = !wet && (amt > 0.02 || W.hail > 0.05);
      const low = Math.max(0, W.fog * (W.fogTop < 14 ? 1.6 : 0.5));
      U.uFog.value.set(W.fogX, W.fogZ, Math.min(0.75, low), Math.max(0.1, groundHeight(cam.x, cam.z)));
      sheets.visible = !wet && low > 0.03 && cam.y < 14;
      if (!splash.visible) return;
      owed = Math.min(12, owed + dt * nSplash / 0.34 * Math.min(1, amt * 1.3 + W.hail));
      const P = splash.geometry.attributes.aP, ph = ctx.sys.physics;
      let did = false;
      while (owed >= 1) {
        owed--;
        const a = rng() * 6.283, r = 0.6 + 6.5 * Math.pow(rng(), 0.7), x = cam.x + Math.sin(a) * r, z = cam.z + Math.cos(a) * r;
        if (inside(x, cam.y, z)) continue;
        let y = groundHeight(x, z);
        const sea = ctx.sys.ocean?.height?.(x, z) ?? -9;
        if (sea > y) {
          y = sea;
          if (rng() < 0.5) continue;
        }
        if (ph?.ray && rng() < 0.6) {
          o.set(x, Math.max(cam.y + 5, y + 1), z);
          hit.hit = false;
          ph.ray(o, down, 14, hit);
          if (hit.hit && hit.point.y > y) y = hit.point.y;
          else if (cam.y - y > 6) continue;
        }
        P.setXYZW(at, x, y + 0.012, z, t);
        at = (at + 1) % nSplash;
        did = true;
      }
      if (did) P.needsUpdate = true;
    }
  };
}

// js/env/wet-prints.js
import * as THREE3 from "three";
var MAX = 48;
var DRY = 40;
var GOOD = /stone|wood|floor|metal|grating|stair|dirt/;
function createWetPrints(ctx) {
  const list = Array.from({ length: MAX }, () => ({ x: 0, y: -99, z: 0, yaw: 0, side: 1, k: 0, t: -1e9 })), P = ctx.state.player;
  let at = 0, sole = 0, mesh = null, data = null, dirty = false;
  const uT = { value: 0 }, m4 = new THREE3.Matrix4(), q = new THREE3.Quaternion(), up = new THREE3.Vector3(0, 1, 0), v = new THREE3.Vector3(), one = new THREE3.Vector3(1, 1, 1);
  const api = {
    list,
    get sole() {
      return sole;
    },
    set sole(v2) {
      sole = v2;
    },
    wet: (p) => Math.max(0, 1 - (ctx.time.now - p.t) / (DRY * (0.55 + 0.45 * p.k))) * p.k,
    get count() {
      let n = 0;
      for (const p of list) if (api.wet(p) > 0.01) n++;
      return n;
    },
    add(x, y, z, yaw, side, k) {
      const i = at, p = list[i];
      at = (at + 1) % MAX;
      p.x = x;
      p.y = y;
      p.z = z;
      p.yaw = yaw;
      p.side = side;
      p.k = Math.min(1, k);
      p.t = ctx.time.now;
      if (mesh) {
        mesh.setMatrixAt(i, m4.compose(v.set(x, y + 6e-3, z), q.setFromAxisAngle(up, -yaw), one));
        data.setXYZW(i, p.t % 3600, DRY * (0.55 + 0.45 * p.k), p.k, side * (1 + i * 0.37 % 1));
        dirty = true;
      }
      return p;
    },
    init() {
      if (!ctx.renderer) return;
      const g = new THREE3.PlaneGeometry(0.125, 0.31);
      g.rotateX(-Math.PI / 2);
      data = new THREE3.InstancedBufferAttribute(new Float32Array(MAX * 4).fill(-99), 4);
      data.setUsage(THREE3.DynamicDrawUsage);
      g.setAttribute("iW", data);
      const m = new THREE3.MeshStandardMaterial({ name: "boot print", color: 790031, roughness: 0.09, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
      m.onBeforeCompile = (s) => {
        s.uniforms.uWT = uT;
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 iW; varying vec2 vF; varying vec4 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvF=vec2(position.x/.0625*sign(iW.w),position.z/.155); vW=iW;");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uWT; varying vec2 vF; varying vec4 vW; float wH(vec2 p){ return fract(sin(dot(floor(p),vec2(12.9,78.2)))*43758.5); } float wN(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(wH(i),wH(i+vec2(1.,0.)),f.x),mix(wH(i+vec2(0.,1.)),wH(i+1.),f.x),f.y); }").replace("#include <map_fragment>", `{ vec2 p=vF; float age=mod(uWT-vW.x+3600.,3600.)/vW.y, bow=p.x-.10*(1.-p.y*p.y); // toes at -1, heel at +1
  float ball=1.-length(vec2(bow/.86,(p.y+.42)/.56)), heel=1.-length(vec2((p.x-.02)/.66,(p.y-.70)/.30)), mid=1.-length(vec2((p.x+.06)/.46,(p.y-.22)/.46)); float d=max(max(ball,heel),mid*.55);
  float tread=smoothstep(.10,.30,abs(fract(p.y*7.5+.15*abs(p.x))-.5)); if(p.y>.12&&p.y<.44) tread=.35; d+=(wN(p*vec2(5.,11.)+vW.w*9.)-.5)*.34; float edge=.05+age*age*.62; // the edge creeps in as it dries
  float a=smoothstep(edge,edge+.13,d)*mix(.55,1.,tread)*clamp(vW.z*1.3,0.,1.)*(1.-smoothstep(.55,1.,age)); if(age>1.||a<.01) discard; diffuseColor.a=a*.80; }`);
      };
      m.customProgramCacheKey = () => "bootprint1";
      mesh = new THREE3.InstancedMesh(g, m, MAX);
      mesh.frustumCulled = false;
      mesh.receiveShadow = true;
      mesh.renderOrder = 2;
      mesh.name = "wet prints";
      mesh.visible = false;
      for (let i = 0; i < MAX; i++) mesh.setMatrixAt(i, m4.makeTranslation(0, -99, 0));
      ctx.scene.add(mesh);
    },
    reset() {
      sole = 0;
      for (const p of list) {
        p.t = -1e9;
        p.k = 0;
      }
      if (data) {
        data.array.fill(-99);
        dirty = true;
      }
    },
    fixed(dt) {
      if (sole > 0) sole = Math.max(0, sole - dt * (P.room === "outside" ? 0 : 4e-3));
    },
    update() {
      if (!mesh) return;
      uT.value = ctx.time.now % 3600;
      mesh.visible = api.count > 0 && P.room !== "outside";
      if (dirty && mesh.visible) {
        data.needsUpdate = mesh.instanceMatrix.needsUpdate = true;
        dirty = false;
      }
    }
  };
  ctx.bus.on("step", (d) => {
    if (!d) return;
    const pos = d.pos || P, out = P.room === "outside" || P.room === "balcony";
    if (out) {
      const w = d.surface === "water" ? 1 : d.surface === "sand" ? Math.max(d.wet || 0, 0.3) : Math.max(0, (d.wet ?? ctx.state.weather.wet) - 0.12);
      sole += (Math.min(1, w * 1.15) - sole) * (w > sole ? 0.45 : 0.12);
      return;
    }
    if (d.surface === "water") {
      sole = 1;
      return;
    }
    if (sole < 0.1 || !GOOD.test(d.surface || "")) return;
    const s = d.foot === "L" || d.foot === -1 ? -1 : 1, yaw = d.yaw ?? P.yaw;
    api.add(pos.x + Math.cos(yaw) * 0.085 * s, pos.y ?? P.y, pos.z + Math.sin(yaw) * 0.085 * s, yaw + s * 0.1, s, sole);
    sole *= P.coat ? 0.9 : 0.84;
  });
  return api;
}

// js/env/breath-glass.js
import * as THREE4 from "three";
var ROOMS_ = ["kitchen", "workshop", "radio", "bunk", "watch", "service"];
var MW = 24;
var MH = 40;
var clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
function createBreathGlass(ctx) {
  const S = ctx.state, P = S.player, W = S.weather, panes = [];
  let meshes = null, shown = "", acc = 0, run = 0;
  const uT = { value: 0 }, v = new THREE4.Vector3();
  const want = () => clamp((10.5 - W.temp) / 7) * (0.72 + 0.28 * W.wet);
  const near = (p) => Math.hypot(P.x - p.at.x, P.z - p.at.z);
  function wipe(p) {
    const M = p.mask, hit = (u, w, r) => {
      for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
        const d = Math.hypot((i + 0.5) / MW - u, ((j + 0.5) / MH - w) * 1.45);
        if (d < r) M[j * MW + i] = Math.max(M[j * MW + i], 1 - Math.max(0, d / r - 0.72) / 0.28);
      }
    };
    for (let k = 0; k <= 22; k++) {
      const a = k / 22, u = 0.16 + 0.68 * a, w = 0.6 + 0.13 * Math.sin(a * 3.1) + 0.03 * Math.sin(a * 17);
      hit(u, w, 0.15);
      if (k > 3 && k < 20) hit(u + 0.02, w - 0.2 + 0.02 * Math.sin(a * 9), 0.13);
    }
    p.dirty = true;
    p.wiped = ctx.time.now;
    ctx.sys.audio?.play?.("wipe", { pos: p.at, gain: 0.5, rate: 0.85 });
    ctx.bus.emit("glass:wipe", { room: p.room, side: p.side });
  }
  const api = {
    panes,
    want,
    wipe,
    of: (room, side) => panes.find((p) => p.room === room && p.side === side) || null,
    clear(p) {
      let s = 0;
      for (const m of p.mask) s += m;
      return s / p.mask.length;
    },
    init() {
      const T = ctx.sys.tower;
      for (let r = 0; r < ROOMS_.length; r++) for (const side of ["a", "b"]) {
        const a = T?.anchor?.(`window_${ROOMS_[r]}_${side}`, new THREE4.Vector3()), o = T?.object?.(`win_${ROOMS_[r]}_${side}`);
        if (!a) continue;
        const at = a.clone(), g2 = o ? o.getWorldPosition(new THREE4.Vector3()) : at.clone().multiplyScalar(1.2);
        g2.y = at.y;
        const n = Math.hypot(g2.x, g2.z), q = { room: ROOMS_[r], side, at, x: g2.x * (1 - 0.035 / n), y: at.y, z: g2.z * (1 - 0.035 / n), yaw: Math.atan2(-g2.x, -g2.z), fog: 0, mask: new Float32Array(MW * MH), dirty: true, wiped: -99 };
        panes.push(q);
        ctx.sys.interact?.add?.({ id: `glass.wipe.${q.room}.${side}`, pos: at, radius: 1.15, label: "Wipe the glass", hold: 0.9, hand: "R", behind: 1.1, when: () => P.room === q.room && q.fog > 0.3 && ctx.time.now - q.wiped > 20 && !P.carry, use() {
          wipe(q);
        } });
      }
      if (!ctx.renderer || !panes.length) return;
      const g = new THREE4.PlaneGeometry(0.8, 1.2), tex = [];
      meshes = [0, 1].map((i) => {
        const d = new THREE4.DataTexture(new Uint8Array(MW * MH), MW, MH, THREE4.RedFormat);
        d.magFilter = d.minFilter = THREE4.LinearFilter;
        tex.push(d);
        const m = new THREE4.MeshStandardMaterial({ name: "breath on glass", color: 10463656, roughness: 1, metalness: 0, transparent: true, depthWrite: false });
        const u = { uMask: { value: d }, uFogG: { value: 0 }, uSeed: { value: 0 } };
        m.onBeforeCompile = (s) => {
          Object.assign(s.uniforms, u, { uGT: uT });
          s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vQ;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvQ=uv;");
          s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
varying vec2 vQ; uniform sampler2D uMask; uniform float uFogG,uSeed,uGT; float gH(vec2 p){ return fract(sin(dot(floor(p),vec2(12.9,78.2)))*43758.5); } float gN(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gH(i),gH(i+vec2(1.,0.)),f.x),mix(gH(i+vec2(0.,1.)),gH(i+1.),f.x),f.y); }
float runs(vec2 q,float n){ float c=floor(q.x*n), h=gH(vec2(c,uSeed+3.)); if(h<.62) return 0.; float x=(fract(q.x*n)-.5)*2.+.35*sin(q.y*21.+h*40.), head=fract(h*7.-uGT*(.006+.010*fract(h*31.))); float y=q.y-head; return smoothstep(.34,.12,abs(x))*step(0.,y)*smoothstep(.75,.0,y); }`).replace("#include <map_fragment>", `{ vec2 q=vQ; float cor=length(max(abs(q*2.-1.)-.35,0.)), n=gN(q*vec2(7.,10.)+uSeed)*.5+gN(q*vec2(19.,27.)+uSeed*3.)*.3+gN(q*vec2(90.,130.))*.2; float a=smoothstep(0.,1.,uFogG*1.35-(1.-cor)*.35*(1.-uFogG)+(n-.5)*.35); float w=texture2D(uMask,q).r; w=smoothstep(.35,.62,w+(gN(q*vec2(60.,9.))-.5)*.3);
  float r=max(runs(q,23.),runs(q+.37,37.))*smoothstep(.35,.8,uFogG); a*=1.-.94*w; a*=1.-.78*r; float rim=w*(1.-w)*4.; a+=rim*.12*uFogG; diffuseColor.a=clamp(a*.62,0.,.62); if(diffuseColor.a<.004) discard; }`);
        };
        m.customProgramCacheKey = () => "breathglass1";
        const o = new THREE4.Mesh(g, m);
        o.name = "glass fog";
        o.visible = false;
        o.renderOrder = 4;
        o.receiveShadow = true;
        o.userData.thin = false;
        o.userData.u = u;
        ctx.scene.add(o);
        return o;
      });
    },
    reset() {
      const k = want();
      for (const p of panes) {
        p.fog = k * 0.8;
        p.mask.fill(0);
        p.dirty = true;
        p.wiped = -99;
      }
    },
    fixed(dt) {
      acc += dt;
      if (acc < 0.2) return;
      const h = acc;
      acc = 0;
      const k = want();
      for (let i = 0; i < panes.length; i++) {
        const p = panes[i];
        if (p.room !== P.room) {
          p.fog += (k * 0.85 - p.fog) * h / 70;
          continue;
        }
        const d = near(p), face = Math.sin(P.yaw) * (p.x - P.x) - Math.cos(P.yaw) * (p.z - P.z), breath = d < 1 && face > 0 ? 1 - d : 0;
        const goal = Math.min(1, k * (1 + breath * 0.9) + (k > 0.05 ? breath * 0.25 : 0));
        p.fog += (goal - p.fog) * h / (goal < p.fog ? 60 : breath > 0.1 ? 9 : 45);
        const back = h / 75 * (0.3 + k) * (1 + breath * 1.5);
        const M = p.mask;
        for (let n = 0; n < M.length; n++) if (M[n] > 0) {
          M[n] = Math.max(0, M[n] - back);
          p.dirty = true;
        }
      }
    },
    update() {
      if (!meshes) return;
      const room = P.room, on = ROOMS_.includes(room);
      uT.value = ctx.time.now % 2e3;
      if (!on) {
        if (shown) {
          meshes[0].visible = meshes[1].visible = false;
          shown = "";
        }
        return;
      }
      for (let i = 0, n = 0; i < panes.length && n < 2; i++) {
        const p = panes[i];
        if (p.room !== room) continue;
        const o = meshes[n++], u = o.userData.u;
        if (shown !== room) {
          o.position.set(p.x, p.y, p.z);
          o.rotation.set(0, p.yaw, 0);
          o.updateMatrixWorld();
          u.uSeed.value = i * 3.7;
          p.dirty = true;
        }
        u.uFogG.value = p.fog;
        o.visible = p.fog > 0.03;
        if (p.dirty) {
          const d = u.uMask.value, a = d.image.data;
          for (let k = 0; k < a.length; k++) a[k] = p.mask[k] * 255;
          d.needsUpdate = true;
          p.dirty = false;
        }
      }
      shown = room;
    }
  };
  return api;
}

// js/env/rain-glass.js
import * as THREE5 from "three";
var clamp2 = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
function createRainGlass(ctx, glass) {
  const S = ctx.state, W = S.weather, P = S.player, U = { uGW: { value: 0 }, uGR: { value: 0 }, uGT: { value: 0 }, uWind: { value: 0 } }, m4 = new THREE5.Matrix4(), q = new THREE5.Quaternion(), UP = new THREE5.Vector3(0, 1, 0), p = new THREE5.Vector3(), s = new THREE5.Vector3();
  let mesh = null, size = null, shown = "", t = 0;
  const put = (i, x, y, z, yaw, w, h, k) => {
    mesh.setMatrixAt(i, m4.compose(p.set(x, y, z), q.setFromAxisAngle(UP, yaw), s.set(w, h, 1)));
    size.setXYZ(i, w, h, k);
  };
  const api = {
    wet: 0,
    run: 0,
    get count() {
      return mesh?.visible ? mesh.count : 0;
    },
    get mesh() {
      return mesh;
    },
    init() {
      if (!ctx.renderer) return;
      const g = new THREE5.PlaneGeometry(1, 1);
      size = new THREE5.InstancedBufferAttribute(new Float32Array(24), 3);
      g.setAttribute("iS", size);
      const m = new THREE5.MeshStandardMaterial({ name: "drops on glass", color: 1712162, roughness: 0.07, metalness: 0, transparent: true, depthWrite: false, side: THREE5.DoubleSide, envMapIntensity: 1.6 });
      m.onBeforeCompile = (o) => {
        Object.assign(o.uniforms, U);
        o.vertexShader = o.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 iS; varying vec3 vG; varying float vGd;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvG=vec3(uv*iS.xy,iS.z); vGd=-(modelViewMatrix*instanceMatrix*vec4(position,1.)).z;");
        o.fragmentShader = o.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vG; varying float vGd; uniform float uGW,uGR,uGT,uWind; vec2 gDrop; float gAl;
vec3 gH3(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
// round beads on a grid of n to the metre: xy slope, z cover
vec3 gBead(vec2 u,float n,float amt){ vec2 c=floor(u*n), f=fract(u*n)-.5; vec3 h=gH3(c+vG.z*17.); if(h.z>amt) return vec3(0.); vec2 o=(h.xy-.5)*.5; float r=.10+.26*h.x*h.y+.10*h.z; vec2 d=(f-o)/r; d.y*=.86; float q=dot(d,d); return q>1.?vec3(0.):vec3(d*(.35+.65*q),smoothstep(1.,.72,q)); }
// drops that run: one to a column, with a thin wet line and small beads left above it
vec3 gRun(vec2 u,float n,float amt){ float c=floor(u.x*n); vec3 h=gH3(vec2(c,vG.z*31.+n)); if(h.x>amt) return vec3(0.); float T=uGT*(.05+.10*h.y)+h.z*9., cyc=floor(T), a=fract(T); a=a*.55+.45*smoothstep(.25,.6,a)*a; h=gH3(vec2(c+cyc*7.,vG.z*31.+n)); float y=vG.z>7.5?1.3:3.; float head=y*(1.05-1.15*a*a*(3.-2.*a)); float w=.010+.008*h.y, x0=(c+.5+(h.z-.5)*.5)/n+.007*sin(u.y*23.+h.x*40.)+.004*sin(u.y*61.+h.y*40.)+uWind*.03*(head-u.y); vec2 d=vec2((u.x-x0)/w,(u.y-head)/(w*1.5)); float q=dot(d,d); if(q<1.) return vec3(d*(.35+.65*q),smoothstep(1.,.7,q)); float up=u.y-head; if(up>0.){ float tw=w*.42*(1.-up/(.35+.9*h.x)); float e=abs(u.x-x0)/max(tw,1e-4); if(tw>0.&&e<1.) return vec3((u.x-x0)/tw*.6,0.,(1.-e*e)*.55); } return vec3(0.); }`).replace("#include <map_fragment>", `{ float far=smoothstep(1.,4.5,vGd); vec3 a=gBead(vG.xy,46.,uGW*.62)*(1.-far), b=gBead(vG.xy+.31,17.,uGW*.34), c=gRun(vG.xy,8.,uGR*.62), d=gRun(vG.xy+.037,13.,uGR*.34); vec3 k=c.z>b.z?c:b; k=d.z>k.z?d:k; k=a.z>k.z?a:k; gDrop=k.xy; gAl=k.z; if(gAl<.02) discard; float rim=dot(k.xy,k.xy); diffuseColor.a=gAl*(.16+.42*rim); diffuseColor.rgb*=.5+.8*max(0.,-k.y); }`).replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal=normalize(normal+faceDirection*(mat3(viewMatrix)*vec3(0.,1.,0.)*gDrop.y+normalize(cross(mat3(viewMatrix)*vec3(0.,1.,0.),normal))*gDrop.x)*.9);").replace("#include <opaque_fragment>", "diffuseColor.a=max(diffuseColor.a,min(.9,gAl*dot(reflectedLight.directSpecular+reflectedLight.indirectSpecular,vec3(.5))));\n#include <opaque_fragment>");
      };
      m.customProgramCacheKey = () => "rainglass1";
      mesh = new THREE5.InstancedMesh(g, m, 8);
      mesh.name = "drops on glass";
      mesh.visible = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 6;
      mesh.userData.thin = false;
      ctx.scene.add(mesh);
    },
    reset() {
      api.wet = clamp2(W.rain * 2 + (W.fog > 0.15 ? 0.5 : 0));
      api.run = clamp2(W.rain * 1.5);
      shown = "";
    },
    fixed(dt) {
      if ((t += dt) < 0.25) return;
      const goal = clamp2(W.rain * 2.4 + (W.fog > 0.12 ? 0.25 + 0.45 * W.fog : 0)), run = clamp2(W.rain * 1.7 + (W.fog > 0.7 ? 0.12 : 0));
      api.wet += (goal - api.wet) * t / (goal > api.wet ? 9 : 110);
      api.run += (run - api.run) * t / (run > api.run ? 7 : 25);
      t = 0;
    },
    update() {
      if (!mesh) return;
      const up = P.room === "lamp" || P.room === "balcony", B = ctx.sys.tower?.mats?.U?.uBroken?.value, key = up ? "lamp" + (B ? B[0] + B[1] * 2 + B[2] * 4 + B[3] * 8 + B[4] * 16 + B[5] * 32 + B[6] * 64 + B[7] * 128 : "") : P.room;
      const on = api.wet > 0.03 && (up || glass.panes.some((q2) => q2.room === key));
      if (!on) {
        mesh.visible = false;
        return;
      }
      U.uGW.value = api.wet;
      U.uGR.value = api.run;
      U.uGT.value = ctx.time.now % 3600;
      U.uWind.value = clamp2(W.now / 22) * 0.6;
      mesh.visible = true;
      if (shown === key) return;
      shown = key;
      let n = 0;
      if (up) for (let k = 0; k < 8; k++) {
        if (B?.[k]) continue;
        const a = k * Math.PI / 4;
        put(n++, Math.sin(a) * 2.6, TOP + 23.73, -Math.cos(a) * 2.6, Math.PI - a + Math.PI, 1.92, 2.94, k);
      }
      else for (let i = 0; i < glass.panes.length && n < 8; i++) {
        const w = glass.panes[i];
        if (w.room !== key) continue;
        const r = Math.hypot(w.x, w.z), e = 0.05 / r;
        put(n++, w.x * (1 + e), w.y, w.z * (1 + e), w.yaw, 0.8, 1.2, 8 + i);
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = size.needsUpdate = true;
    }
  };
  return api;
}

// js/env/sea-life.js
import * as THREE6 from "three";
var N = 40;
var clamp3 = (v, a, b) => Math.min(b, Math.max(a, v));
function createSeaLife(ctx) {
  const rng = makeRng(977), P = ctx.state.player, v = new THREE6.Vector3(), up = { x: 0, y: 1, z: 0 }, drip = { count: 5, size: 0.012, speed: 0.4, dir: { x: 0, y: -1, z: 0 }, spread: 0.5 }, one = { count: 1, size: 0.02, speed: 0, life: 3 }, dome = { count: 3, size: 0.05, speed: 0.05, dir: up, spread: 1, life: 0.45 }, bubbles = Array.from({ length: N }, () => ({ on: false, x: 0, y: 0, z: 0, r: 6e-3, v: 0.25, a: 0, top: 0, near: false }));
  let at = 0, next = 2, wreckT = 3, popT = 0;
  const ocean = () => ctx.sys.ocean, level = (x, z) => x * x + z * z < 16 ? -99 : ocean()?.height?.(x, z) ?? -99;
  const api = {
    last: { x: 0, z: 0, size: 0, speed: 0, what: "" },
    splashes: 0,
    popped: 0,
    bubbles,
    rate: (half, speed) => clamp3(0.06 + half * 2.1 * (0.35 + 0.22 * speed), 0.05, 2.2),
    // half: half the thickness of the thing, m. 1 = a man falling in
    enter(x, z, half, speed, what) {
      const s = api.rate(half, speed), L = api.last;
      L.x = x;
      L.z = z;
      L.size = s;
      L.speed = speed;
      L.what = what;
      api.splashes++;
      ocean()?.splash?.(x, z, s);
      v.set(x, level(x, z), z);
      ctx.sys.audio?.play?.(s > 0.75 ? "splash_big" : "splash_small", { pos: v, gain: clamp3(0.2 + s * 0.7, 0.2, 1), rate: clamp3(1.45 - s * 0.6, 0.7, 1.4) });
      if (s > 0.25) api.rise(x, z, 0.5 + half * 2, Math.round(2 + s * 5), half);
    },
    rise(x, z, depth = 1, n = 4, wide = 0.2) {
      for (let i = 0; i < n; i++) {
        const b = bubbles[at];
        at = (at + 1) % N;
        const q = rng();
        b.on = true;
        b.x = x + (rng() - 0.5) * wide * 2;
        b.z = z + (rng() - 0.5) * wide * 2;
        b.top = level(b.x, b.z);
        b.y = b.top - depth * (0.6 + 0.7 * rng());
        b.r = 4e-3 + 0.011 * q * q;
        b.v = 0.2 + 0.1 * q;
        b.a = rng() * 6.28;
        if (ctx.renderer) {
          v.set(b.x, b.y, b.z);
          one.size = b.r * 2;
          one.life = (b.top - b.y) / 0.25;
          ctx.sys.particles?.burst?.("bubbles", v, one);
        }
      }
    },
    reset() {
      for (const b of bubbles) b.on = false;
      next = 2;
      wreckT = 3;
    },
    fixed(dt) {
      const ph = ctx.sys.physics, B = ph?.bodies, D = ph?.dolls;
      popT -= dt;
      if (B) for (let i = 0; i < B.length; i++) {
        const h = B[i];
        if (!h.active || h.asleep || h.kin || h.pos.y > 7) continue;
        const fast = h.fell || 0;
        h.fell = Math.hypot(h.vel.x * 0.4, h.vel.y, h.vel.z * 0.4);
        const s = level(h.pos.x, h.pos.z), t = Math.min(h.half[0], h.half[1], h.half[2]), under = h.pos.y - t * 0.6 < s;
        if (h.sea === void 0) {
          h.sea = under;
          continue;
        }
        if (under && !h.sea) {
          h.sea = true;
          const sp = Math.max(fast, h.fell);
          if (sp > 0.35) api.enter(h.pos.x, h.pos.z, Math.cbrt(h.half[0] * h.half[1] * h.half[2]), sp, h.obj?.name || "thing");
        } else if (!under && h.sea && h.pos.y - t > s + 0.06) {
          h.sea = false;
          if (ctx.renderer) ctx.sys.particles?.burst?.("drip", h.pos, drip);
        }
      }
      if (D) for (let i = 0; i < D.length; i++) {
        const R = D[i];
        if (!R.active || R.asleep) continue;
        const under = R.inWater > 0.12;
        if (R.sea === void 0) {
          R.sea = under;
          continue;
        }
        if (under && !R.sea) {
          R.sea = true;
          api.enter(R.pos.x, R.pos.z, 0.27, Math.max(1, R.vel?.length?.() ?? 1.5), "man");
        } else if (R.inWater < 0.02) R.sea = false;
      }
      for (let i = 0; i < N; i++) {
        const b = bubbles[i];
        if (!b.on) continue;
        b.y += b.v * dt;
        b.a += dt * 7;
        b.x += Math.sin(b.a) * 0.02 * dt * 6;
        b.z += Math.cos(b.a * 0.87) * 0.018 * dt * 6;
        b.r *= 1 + 0.05 * dt;
        if (b.y < b.top) continue;
        b.on = false;
        api.popped++;
        const d = Math.hypot(b.x - P.x, b.z - P.z);
        if (d > 30) continue;
        ocean()?.ring?.(b.x, b.z, 0.05 + b.r * 9);
        if (popT <= 0 && d < 9) {
          popT = 0.09 + rng() * 0.2;
          v.set(b.x, b.top, b.z);
          ctx.sys.audio?.play?.("bubble_pop", { pos: v, gain: 0.12 + b.r * 9, rate: 1.5 - b.r * 30 });
          if (ctx.renderer) ctx.sys.particles?.burst?.("bubbles", v, dome);
        }
      }
      if ((next -= dt) <= 0) {
        next = 0.35 + rng() * 1.1;
        const L = ctx.state.bodies;
        for (let i = 0; i < L.length; i++) {
          const b = L[i];
          if (b.phase !== "washing" || Math.hypot(b.x - P.x, b.z - P.z) > 40) continue;
          const deep = level(b.x, b.z) - (ctx.sys.ground?.height?.(b.x, b.z) ?? -2);
          if (deep > 0.25) api.rise(b.x + Math.sin(b.yaw) * 0.6, b.z - Math.cos(b.yaw) * 0.6, Math.min(1.2, deep), rng.int(2, 5), 0.16);
        }
      }
      if ((wreckT -= dt) <= 0) {
        wreckT = 0.6 + rng() * 2.4;
        const W = PLACES.wreck, d = Math.hypot(W[0] - P.x, W[1] - P.z);
        if (d < 48 && ctx.state.run.night < 5) {
          const a = rng() * 6.28, r = 7 + 9 * rng(), x = W[0] + Math.sin(a) * r, z = W[1] - Math.cos(a) * r;
          if (!ctx.sys.wreck?.inside?.(v.set(x, 1, z))) api.rise(x, z, 2.2, rng.int(3, 8), 0.45);
        }
      }
    }
  };
  return api;
}

// js/env/gusts.js
import * as THREE7 from "three";
var HOUSES = [["boathouse", 7.2], ["shed", 4.6], ["horn", 4.2], ["cottage", 6.2]];
var LAND = ["workshop", "radio", "bunk", "watch", "service"];
var DOORS = { workshop: [0.3, 3.6, -3.45], radio: [-0.29, 7.2, 3.3], bunk: [0.27, 10.8, -3.1], watch: [-0.25, 14.4, 2.9], service: [0.24, 18, -2.75] };
var FLUE = [4.55, TOP + 2.75, 0.12];
function createGusts(ctx) {
  const S = ctx.state, W = S.weather, P = S.player, rng = makeRng(5511), v = new THREE7.Vector3(), o = new THREE7.Vector3(), down = new THREE7.Vector3(0, -1, 0), hit = { hit: false, dist: 0, point: new THREE7.Vector3(), normal: new THREE7.Vector3(), surface: "" }, eaves = [];
  let scan = 0, hailT = 0, slamT = 20, was = 0, dropT = 0, smokeT = 0, near = -1, slow = 0, runT = 0;
  const dr = { count: 1, size: 0.013, speed: 0.25, dir: { x: 0, y: -1, z: 0 }, spread: 0.2, life: 1 }, st = { count: 2, size: 0.02, speed: 0.7, dir: { x: 0, y: -1, z: 0 }, spread: 0.12, life: 1 }, sm = { count: 1, size: 0.22, speed: 0.35, dir: { x: 0, y: 1, z: 0 }, spread: 0.35, color: { r: 0.34, g: 0.35, b: 0.36 } };
  function findEave() {
    const A = 40, k = scan++;
    const H = HOUSES[Math.floor(k / A)];
    if (!H) return;
    const ph = ctx.sys.physics, p = PLACES[H[0]], a = k % A / A * 6.283, sx = Math.sin(a), sz = -Math.cos(a);
    if (!ph?.ray) return;
    for (let r = H[1]; r > 1.6; r -= 0.22) {
      const x = p[0] + sx * r, z = p[1] + sz * r, g = groundHeight(x, z);
      o.set(x, p[2] + 7, z);
      hit.hit = false;
      ph.ray(o, down, 9, hit);
      if (hit.hit && hit.point.y > g + 1.9) {
        eaves.push({ x: x + sx * 0.16, y: hit.point.y - 0.12, z: z + sz * 0.16, house: Math.floor(k / A), run: k % 20 === 5 });
        return;
      }
    }
  }
  const api = {
    struck: 0,
    slams: 0,
    lastSlam: { id: "", wind: 0 },
    drops: 0,
    rattles: 0,
    smoke: 0,
    eaves,
    slam(id) {
      const T = ctx.sys.tower, d = DOORS[id];
      if (!T?.openDoor || !d) return false;
      if (Math.hypot(P.x - d[0], P.z - d[2]) < 1.9 && Math.abs(P.y - TOP - d[1]) < 2.4) return false;
      T.openDoor(id, 0);
      api.slams++;
      api.lastSlam.id = id;
      api.lastSlam.wind = W.now;
      const p = new THREE7.Vector3(d[0], TOP + d[1] + 1.2, d[2]);
      ctx.after(1.05, () => {
        ctx.sys.audio?.play?.("door_close", { pos: p, gain: 1, rate: 0.74, ref: 5 });
        ctx.sys.audio?.play?.("door_hit", { pos: p, gain: 0.5, rate: 0.8, ref: 4 });
        T.kick?.(id, 0.3, 0.22);
        ctx.bus.emit("door:wind", { id });
      });
      ctx.after(2.6, () => T.openDoor(id, 1));
      return true;
    },
    // it swings open again: nobody is ever shut in
    init() {
      ctx.bus.on("lightning", (e) => {
        const L = S.lamp;
        if (!e?.tower || !e.power || S.mode !== "night" || api.struck) return;
        api.struck++;
        ctx.sys.audio?.hush?.(6);
        ctx.after(0.3, () => {
          if (!L.gen) return;
          L.gen = false;
          L.tugs = 0;
          L.fault = false;
          ctx.bus.emit("gen:stop", { struck: true });
          ctx.bus.emit("sound:key", { text: "one crack over your head, and then nothing. The engine has stopped" });
        });
      });
    },
    reset() {
      slamT = 20;
      api.struck = 0;
      hailT = 0;
      was = 0;
      for (const id of LAND) ctx.sys.tower?.openDoor?.(id, 1);
    },
    fixed(dt) {
      if (scan < HOUSES.length * 40 && ctx.time.now > 1) findEave();
      const play = S.mode !== "title", A = ctx.sys.audio, out = P.room === "outside";
      if (W.hail > 0.2 && play) {
        hailT -= dt;
        if (hailT <= 0) {
          hailT = (0.07 + rng() * 0.11) / W.hail;
          api.rattles++;
          const a = rng() * 6.28, up = P.room === "lamp" || P.room === "balcony", r = up ? 2.6 : out ? 2 + rng() * 3 : 3;
          v.set(up || !out ? Math.sin(a) * r : P.x + Math.sin(a) * r, P.y + (up ? 1 + rng() * 2 : out ? 0.1 : 1.7), up || !out ? -Math.cos(a) * r : P.z - Math.cos(a) * r);
          A?.play?.(rng() < 0.7 ? "tick" : "click", { pos: v, gain: (up ? 0.5 : out ? 0.28 : 0.2) * (0.5 + 0.5 * rng()), rate: 1.25 + rng() * 0.9, ref: 2.5 });
        }
      }
      slamT -= dt;
      if (play && W.now > 15 && W.gust > was + 2e-3 && W.gust > 0.62 && slamT <= 0) {
        const i = rng.int(0, 4);
        if (api.slam(LAND[i])) slamT = 38 + rng() * 60;
        else slamT = 3;
      }
      was = W.gust;
      if (!ctx.renderer) return;
      if ((slow -= dt) <= 0) {
        slow = 0.5;
        near = -1;
        for (let i = 0; i < 4; i++) {
          const p = PLACES[HOUSES[i][0]];
          if (Math.hypot(P.x - p[0], P.z - p[1]) < HOUSES[i][1] + 11) near = i;
        }
      }
      const wetRoof = Math.max(W.rain, (W.wet - 0.55) * 0.25);
      if (near >= 0 && wetRoof > 0.08 && eaves.length) {
        dropT += dt * 26 * wetRoof;
        for (let n = 0; n < 3 && dropT > 1; n++) {
          dropT--;
          const e = eaves[Math.floor(rng() * eaves.length)];
          if (e.house !== near) continue;
          v.set(e.x, e.y, e.z);
          ctx.sys.particles.burst("drip", v, dr);
          api.drops++;
        }
        dropT = Math.min(dropT, 2);
        if (W.rain > 0.3 && (runT -= dt) <= 0) {
          runT = 0.07;
          for (let i = 0; i < eaves.length; i++) {
            const e = eaves[i];
            if (e.house !== near || !e.run) continue;
            v.set(e.x, e.y, e.z);
            ctx.sys.particles.burst("drip", v, st);
            if (rng() < 0.05) {
              v.y = groundHeight(e.x, e.z) + 0.05;
              A?.play?.("drip", { pos: v, gain: 0.35 * W.rain, rate: 0.8 + rng() * 0.4 });
            }
          }
        }
      }
      if (out && !S.flood.on && Math.hypot(P.x - FLUE[0], P.z - FLUE[2]) < 34 && (smokeT -= dt) <= 0) {
        smokeT = 0.42 + 0.3 * rng();
        v.set(FLUE[0], FLUE[1], FLUE[2]);
        ctx.sys.particles.burst("smoke", v, sm);
        api.smoke++;
      }
    }
  };
  return api;
}

// js/env/wrack.js
import * as THREE8 from "three";
var KIND = ["plank", "rope", "plank", "float", "spar", "weed", "plank", "crate", "float", "plank", "rope", "plank", "float", "plank"];
var C = { wood: [0.19, 0.175, 0.155], rope: [0.17, 0.15, 0.115], float: [0.2, 0.075, 0.05], cork: [0.16, 0.12, 0.085] };
function shape(kind, r) {
  const P = [], K = [], T = [], add = (g, c, m, su = 1, sv = 1) => {
    g = g.index ? g.toNonIndexed() : g;
    if (m) g.applyMatrix4(m);
    const p = g.attributes.position, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      P.push(p.getX(i), p.getY(i), p.getZ(i));
      const k = 0.8 + 0.4 * noise(p.getX(i) * 3 + r() * 0.2 + 9, p.getZ(i) * 3);
      K.push(c[0] * k, c[1] * k, c[2] * k);
      T.push(u.getX(i) * su, u.getY(i) * sv);
    }
  }, M = new THREE8.Matrix4(), E = new THREE8.Euler(), Q = new THREE8.Quaternion(), at = (x, y, z, rx, ry, rz) => M.compose(new THREE8.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), new THREE8.Vector3(1, 1, 1));
  const board = (L, w, t) => {
    const g = new THREE8.BoxGeometry(L, t, w, 7, 1, 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), e = Math.max(0, Math.abs(x) / (L / 2) - 0.74) * 4, z = p.getZ(i);
      p.setX(i, x - Math.sign(x) * e * (noise(z * 31 + L * 7, x > 0 ? 3 : 8) * 0.3));
      p.setY(i, p.getY(i) * (1 - e * 0.35) + 0.018 * Math.sin(x * 1.7));
      p.setZ(i, z * (1 - 0.1 * e) + 0.012 * Math.sin(x * 2.3 + L));
    }
    return g;
  };
  if (kind === "plank") {
    const L = r.range(0.9, 2.1), w = r.range(0.13, 0.2);
    add(board(L, w, 0.032), C.wood, null, L, w * 2);
  }
  if (kind === "spar") {
    const g = new THREE8.CylinderGeometry(0.035, 0.055, 2.7, 8, 5);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + 0.05 * Math.sin(p.getY(i) * 1.3));
    add(g, C.wood, at(0, 0.03, 0, 0, 0, Math.PI / 2), 0.4, 2.7);
  }
  if (kind === "crate") {
    for (let i = 0; i < 4; i++) if (i !== 2) add(board(0.86 - (i === 3 ? 0.3 : 0), 0.13, 0.018), C.wood, at(i === 3 ? -0.14 : 0, 0.03, i * 0.165 - 0.25, 0, r.range(-0.02, 0.02), 0), 0.9, 0.3);
    for (const x of [-0.36, 0.36]) add(board(0.66, 0.06, 0.026), C.wood, at(x, 0.01, 0, 0, Math.PI / 2, 0), 0.7, 0.12);
  }
  if (kind === "float") {
    const g = new THREE8.SphereGeometry(0.115, 12, 8);
    add(g, r() < 0.6 ? C.float : C.cork, at(0, 0.075, 0, 0.3, r() * 6, 0.4), 0.4, 0.4);
    const c = new THREE8.CatmullRomCurve3(Array.from({ length: 6 }, (_, i) => new THREE8.Vector3(0.1 + i * 0.09, Math.max(8e-3, 0.06 - i * 0.03), 0.07 * Math.sin(i * 1.7))));
    add(new THREE8.TubeGeometry(c, 14, 7e-3, 4), C.rope, null, 0.1, 2);
  }
  if (kind === "rope") {
    const pts = [];
    for (let i = 0; i < 34; i++) {
      const a = i * 0.93 + r() * 0.25, q = 0.16 + 0.17 * noise(i * 0.7, 4) + 0.05 * Math.sin(i * 0.5);
      pts.push(new THREE8.Vector3(Math.cos(a) * q * 1.25, 0.016 + 0.05 * noise(i * 0.9, 7) * (1 - q), Math.sin(a) * q));
    }
    for (let i = 0; i < 5; i++) pts.push(new THREE8.Vector3(0.35 + i * 0.17, 0.014, 0.1 + 0.09 * Math.sin(i * 1.9)));
    add(new THREE8.TubeGeometry(new THREE8.CatmullRomCurve3(pts), 190, 0.014, 5), C.rope, null, 0.1, 24);
  }
  return [P, K, T];
}
function createWrack(ctx) {
  const S = ctx.state, P = S.player, rng = makeRng(8123), items = [], v = new THREE8.Vector3(), f = new THREE8.Vector3();
  let mesh = null, raw = null, tick = 0, blow = 0;
  const xOf = (d, z) => {
    let x = 46.5;
    while (x > 27 && coast(x, z) < d) x -= 0.1;
    return x;
  };
  for (let i = 0; i < KIND.length; i++) {
    const z = -2 + 26 * (i * 5 % KIND.length + 0.2 + 0.6 * rng()) / KIND.length, x = xOf(3.1 + 1.2 * rng(), z);
    if (beachAt(x, z) < 0.6) continue;
    items.push({ x, z, kind: KIND[i], yaw: 1.5708 + (rng() - 0.5) * 1.5, start: 0, n: 0 });
  }
  const ground = (x, z) => ctx.sys.sand?.inSand?.(x, z) ? ctx.sys.sand.height(x, z) : ctx.sys.ground?.height?.(x, z) ?? 0;
  const api = {
    items,
    shown: 0,
    due: false,
    get mesh() {
      return mesh;
    },
    init() {
      ctx.bus.on("dawn:start", () => {
        if (blow > 20) api.land(1);
      });
      if (!ctx.renderer) return;
      const PP = [], K = [], T = [];
      for (const it of items) {
        it.start = PP.length / 3;
        if (it.kind !== "weed") {
          const [p, k, t] = shape(it.kind, rng);
          for (const q of p) PP.push(q);
          for (const q of k) K.push(q);
          for (const q of t) T.push(q);
        }
        it.n = PP.length / 3 - it.start;
      }
      raw = new Float32Array(PP);
      const g = new THREE8.BufferGeometry();
      g.setAttribute("position", new THREE8.BufferAttribute(new Float32Array(PP), 3));
      g.setAttribute("color", new THREE8.BufferAttribute(new Float32Array(K), 3));
      g.setAttribute("uv", new THREE8.BufferAttribute(new Float32Array(T), 2));
      g.computeVertexNormals();
      g.attributes.position.array.fill(-80);
      const m = new THREE8.MeshStandardMaterial({ name: "wrack", vertexColors: true, roughness: 0.62, map: ctx.assets.texture("planks_col", { srgb: true }), normalMap: ctx.assets.texture("planks_nrm") });
      m.color.setScalar(2.4);
      mesh = new THREE8.Mesh(g, m);
      mesh.name = "wrack";
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.thin = false;
      mesh.visible = false;
      g.boundingSphere = new THREE8.Sphere(new THREE8.Vector3(37, 1, 11), 17);
      ctx.scene.add(mesh);
    },
    land(k) {
      S.run.wrack = Math.max(S.run.wrack || 0, k);
      api.due = true;
    },
    hidden(it) {
      const c = ctx.renderer ? ctx.camera : null, dx = it.x - P.x, dz = it.z - P.z, d = Math.hypot(dx, dz);
      if (P.room !== "outside" && P.room !== "balcony" && P.room !== "lamp") return true;
      if (d > 95) return true;
      if (d < 3) return false;
      const dot = c ? (c.getWorldDirection(f), v.set(dx, 0, dz).normalize(), f.x * v.x + f.z * v.z) : (dx * Math.sin(P.yaw) - dz * Math.cos(P.yaw)) / d;
      return dot < 0.15;
    },
    place(it) {
      it.y = ground(it.x, it.z);
      if (!mesh || !it.n) return;
      const a = mesh.geometry.attributes, p = a.position, n = a.normal, e = 0.3, c = Math.cos(-it.yaw), s = Math.sin(-it.yaw);
      const sx = (ground(it.x + e, it.z) - ground(it.x - e, it.z)) / (2 * e), sz = (ground(it.x, it.z + e) - ground(it.x, it.z - e)) / (2 * e), sink = it.kind === "float" ? 0.03 : 8e-3;
      for (let i = it.start; i < it.start + it.n; i++) {
        const x = raw[i * 3], y = raw[i * 3 + 1], z = raw[i * 3 + 2], X = x * c + z * s, Z = -x * s + z * c;
        p.setXYZ(i, it.x + X, it.y + y - sink + X * sx + Z * sz, it.z + Z);
      }
      p.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
      n.needsUpdate = true;
    },
    reset() {
      tick = 0;
      blow = 0;
      api.due = false;
      api.shown = 0;
      for (const it of items) it.on = false;
      if (mesh) {
        mesh.visible = false;
        mesh.geometry.attributes.position.array.fill(-80);
      }
      const D = ctx.sys.sand?.debris?.();
      if (D) D.storm = false;
      if (S.run.wrack > 0) api.due = true;
    },
    fixed(dt) {
      const W = S.weather;
      if (W.storm > 0.6) blow += dt;
      else if (blow > 20 && W.storm < 0.25 && W.wind < 15) {
        api.land(1);
        blow = 0;
      }
      if (!api.due || (tick -= dt) > 0) return;
      tick = 0.5;
      let left = 0;
      for (const q of items) {
        if (q.on) continue;
        left++;
        if (!api.hidden(q)) continue;
        q.on = true;
        api.place(q);
        api.shown++;
        if (mesh) mesh.visible = true;
        if (q.kind === "weed") {
          const D = ctx.sys.sand?.debris?.();
          if (D) D.storm = true;
        }
      }
      if (!left) api.due = false;
    }
  };
  return api;
}

// js/env/uncanny.js
import * as THREE9 from "three";
var MEN = ["sailor2", "sailor4", "sailor5"];
function createUncanny(ctx) {
  const S = ctx.state, P = S.player, W = S.weather;
  let rng = makeRng(31), next = 40, standT = 0, walkT = 0, ask = false, bakeT = 0, bakes = 0;
  const meshes = [], m4 = new THREE9.Matrix4(), q = new THREE9.Quaternion(), UP = new THREE9.Vector3(0, 1, 0), v = new THREE9.Vector3(), one = new THREE9.Vector3(1, 1, 1);
  const xOf = (d, z) => {
    let x = 46.5;
    while (x > 27 && coast(x, z) < d) x -= 0.1;
    return x;
  }, ten = { on: false, flash: 0, seen: 0, t: 0, people: [] };
  for (let i = 0; i < 10; i++) {
    const z = 0.6 + i * 2.15 + 0.5 * Math.sin(i * 4.1);
    ten.people.push({ x: xOf(2.6 + 0.5 * Math.sin(i * 2.7), z), z, y: 0, k: i % 3, tall: 0.95 + 0.08 * (0.5 + 0.5 * Math.sin(i * 5.3)) });
  }
  const sand = () => ctx.sys.sand, done = { breathe: 0, hand: 0, line: 0, ten: 0, still: 0 }, last = { kind: "", x: 0, z: 0, t: -99 };
  function did(kind, x, z) {
    done[kind]++;
    last.kind = kind;
    last.x = x;
    last.z = z;
    last.t = ctx.time.now;
    ctx.bus.emit("odd", { kind, x, z });
    return true;
  }
  const ACT = {
    breathe() {
      const d = 3.1, x = P.x + Math.sin(P.yaw) * d, z = P.z - Math.cos(P.yaw) * d;
      if (!sand()?.inSand(x, z) || !sand().effect("breathe", { x, z, r: 1.5, seconds: 18, period: 4.5, amp: 0.035 })) return false;
      return did("breathe", x, z);
    },
    hand() {
      const d = 1.25, a = P.yaw + 0.35, x = P.x + Math.sin(a) * d, z = P.z - Math.cos(a) * d;
      if (!sand()?.inSand(x, z) || !sand().effect("handprint", { x, z, yaw: P.yaw + Math.PI * 0.9 })) return false;
      return did("hand", x, z);
    },
    line() {
      if (!sand()?.effect("bubbleline", { seconds: 24, behind: 1.6 })) return false;
      return did("line", P.x, P.z);
    },
    still() {
      ctx.sys.weather?.hush?.(7 + 3 * rng());
      return did("still", P.x, P.z);
    },
    ten() {
      ten.on = true;
      ten.t = 0.5;
      ten.seen++;
      S.run.odd = { ...S.run.odd || {}, ten: 1 };
      for (const m of meshes) m.count = 0;
      for (const p of ten.people) {
        p.y = groundHeight(p.x, p.z);
        const m = meshes[p.k];
        if (!m?.userData.baked) continue;
        q.setFromAxisAngle(UP, -Math.atan2(P.x - p.x, -(P.z - p.z)));
        m4.compose(v.set(p.x, p.y - 0.03, p.z), q, one.setScalar(p.tall));
        m.setMatrixAt(m.count++, m4);
      }
      for (const m of meshes) {
        m.visible = m.count > 0;
        m.instanceMatrix.needsUpdate = true;
      }
      return did("ten", 41, 10);
    }
    // they all face you
  };
  function looksAtBeach() {
    const dx = 41 - P.x, dz = 10 - P.z, d = Math.hypot(dx, dz);
    return d > 14 && d < 95 && (P.room === "outside" || P.room === "balcony" || P.room === "lamp") && (dx * Math.sin(P.yaw) - dz * Math.cos(P.yaw)) / d > 0.75 && W.vis > d * 1.3;
  }
  function bake(i) {
    const h = ctx.sys.humans.spawn(MEN[i], { pos: v.set(0, -60, 0), lod: 2 });
    if (!h) return;
    const P0 = [], K = [], a = new THREE9.Vector3();
    h.pose?.("stand");
    h.update?.(0.1, ctx.time.now);
    h.root.updateMatrixWorld(true);
    for (const s of h.levels[2].length ? h.levels[2] : h.levels[1]) {
      const g2 = s.geometry, n = s.material.name || "", c = /skin/.test(n) ? [0.3, 0.29, 0.28] : /hair/.test(n) ? [0.03, 0.028, 0.026] : [0.05, 0.055, 0.062], ix = g2.index;
      if (/eye|jelly/.test(n)) continue;
      s.skeleton?.update();
      for (let k = 0; k < ix.count; k++) {
        s.getVertexPosition(ix.getX(k), a);
        a.applyMatrix4(s.matrixWorld);
        P0.push(a.x, a.y + 60, a.z);
        K.push(c[0], c[1], c[2]);
      }
    }
    h.dispose ? h.dispose() : (h.dead = true, h.root.removeFromParent());
    const g = new THREE9.BufferGeometry();
    g.setAttribute("position", new THREE9.Float32BufferAttribute(P0, 3));
    g.setAttribute("color", new THREE9.Float32BufferAttribute(K, 3));
    g.computeVertexNormals();
    g.boundingSphere = new THREE9.Sphere(new THREE9.Vector3(41, 2, 10), 14);
    meshes[i].geometry.dispose();
    meshes[i].geometry = g;
    meshes[i].userData.baked = true;
  }
  const api = {
    done,
    last,
    ten,
    chance: { breathe: 0.5, hand: 0.45, line: 0.6, ten: 0.4, still: 0.35 },
    force(kind) {
      if (kind === "ten") {
        ask = true;
        return true;
      }
      return ACT[kind]?.() || false;
    },
    // the ten wait for the next flash
    init() {
      ctx.bus.on("enemy:spawn", ({ e } = {}) => {
        if (e?.type === "hermit" || S.mode !== "night" || W.storm > 0.3 || W.wind < 1.5 || done.still > 1) return;
        if (rng() < api.chance.still) ACT.still();
      });
      ctx.bus.on("lightning", (e) => {
        ten.flash++;
        if (ten.on) hide();
        if (e?.tower) return;
        const may = ask || S.mode === "night" && !S.run.odd?.ten && !(S.run.night === 3 && S.clock.h > 3.9 && S.clock.h < 7.2) && looksAtBeach() && rng() < api.chance.ten;
        if (may) {
          ask = false;
          ACT.ten();
        }
      });
      if (!ctx.renderer) return;
      const g = new THREE9.BufferGeometry();
      g.setAttribute("position", new THREE9.Float32BufferAttribute(9, 3));
      g.setAttribute("color", new THREE9.Float32BufferAttribute(9, 3));
      g.setAttribute("normal", new THREE9.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
      const mat = new THREE9.MeshStandardMaterial({ name: "the ten", vertexColors: true, roughness: 0.5 });
      for (let i = 0; i < 3; i++) {
        const m = new THREE9.InstancedMesh(g.clone(), mat, 4);
        m.name = "the ten";
        m.visible = false;
        m.frustumCulled = false;
        m.receiveShadow = true;
        m.userData.thin = false;
        m.count = 0;
        ctx.scene.add(m);
        meshes.push(m);
      }
    },
    reset() {
      rng = makeRng(((S.run.seed || 1) ^ S.run.night * 7919) >>> 0);
      next = 30 + rng() * 60;
      standT = walkT = 0;
      ask = false;
      hide();
      for (const k in done) done[k] = 0;
    },
    fixed(dt) {
      if (ten.on && (ten.t -= dt) <= 0) hide();
      if (S.mode !== "night" || P.room !== "outside" || P.grabbed) return;
      const on = sand()?.inSand(P.x, P.z);
      if (!on) return;
      const mv = Math.hypot(P.vx || 0, P.vz || 0);
      if (mv < 0.15) {
        standT += dt;
        walkT = 0;
      } else {
        walkT += dt;
        standT = 0;
      }
      if ((next -= dt) > 0) return;
      const c = coast(P.x, P.z), kind = standT > 3.5 ? rng() < 0.5 ? "hand" : "breathe" : walkT > 5 && c < 5 && Math.abs(P.vz || 0) > 0.5 ? "line" : walkT > 3 ? "breathe" : "";
      if (!kind) {
        next = 1;
        return;
      }
      next = 35 + rng() * 50;
      if (done[kind] > 0 || rng() > api.chance[kind]) return;
      if (!ACT[kind]()) next = 6;
    },
    update(dt) {
      if (bakes < 3 && (bakeT += dt) > 0.6) {
        bakeT = 0;
        for (let i = 0; i < 3; i++) if (!meshes[i].userData.baked && ctx.sys.humans?.has?.(MEN[i])) {
          bake(i);
          bakes++;
          break;
        }
      }
    }
  };
  function hide() {
    ten.on = false;
    for (const m of meshes) {
      m.visible = false;
      m.count = 0;
    }
  }
  return api;
}

// js/env/soft-bodies.js
import * as THREE10 from "three";
var SECONDS = 55;
var DEEP = 0.46;
function createSoftBodies(ctx) {
  const S = ctx.state, seen = /* @__PURE__ */ new WeakMap(), a = new THREE10.Vector3(), b2 = new THREE10.Vector3(), q = new THREE10.Quaternion(), qp = new THREE10.Quaternion(), qw = new THREE10.Quaternion(), UP = new THREE10.Vector3(0, 1, 0);
  let pressT = 0;
  function aim(bone, child, dir, k) {
    if (!bone || !child) return;
    bone.updateWorldMatrix(true, false);
    child.updateWorldMatrix(false, false);
    a.setFromMatrixPosition(bone.matrixWorld);
    b2.setFromMatrixPosition(child.matrixWorld).sub(a).normalize();
    q.setFromUnitVectors(b2, dir);
    bone.getWorldQuaternion(qw);
    bone.parent.getWorldQuaternion(qp);
    q.multiply(qw);
    q.premultiply(qp.invert());
    bone.quaternion.slerp(q, k);
    bone.updateWorldMatrix(false, true);
  }
  const lean = new THREE10.Vector3();
  return {
    count: 0,
    sunk: (b) => b.soak || 0,
    fixed(dt) {
      const sand = ctx.sys.sand, L = S.bodies;
      pressT -= dt;
      const press = pressT <= 0;
      if (press) pressT = 2.5;
      this.count = 0;
      for (let i = 0; i < L.length; i++) {
        const b = L[i];
        if (b.phase !== "open" && b.phase !== "ashore") {
          if (b.soak) b.soak = b.phase === "drag" ? Math.max(0, b.soak - dt * 0.7) : 0;
          continue;
        }
        const k = sand?.softAt?.(b.x, b.z) || 0;
        if (k < 0.35) continue;
        b.soak = Math.min(1, (b.soak || 0) + dt / SECONDS * Math.min(1, k * 1.3));
        this.count++;
        if (press && b.soak < 1) sand.press(b.x, b.z, b.yaw, "body", 0.03 + 0.05 * b.soak);
      }
    },
    update() {
      const B = ctx.sys.bodies, L = S.bodies;
      if (!B?.humanOf) return;
      for (let i = 0; i < L.length; i++) {
        const b = L[i];
        if (!b.soak && !seen.has(b)) continue;
        const h = B.humanOf(b);
        if (!h) {
          seen.delete(b);
          continue;
        }
        let m = seen.get(b);
        if (!m) {
          m = { set: NaN, y: 0, arm: 0 };
          seen.set(b, m);
        }
        const r = h.root;
        if (b.phase === "drag" || b.phase === "slab" || b.phase === "logged") {
          m.set = NaN;
          m.arm = 0;
          continue;
        }
        if (r.position.y !== m.set) {
          m.y = r.position.y;
          m.arm = 0;
        }
        const e = b.soak * b.soak * (3 - 2 * b.soak);
        r.position.y = m.set = m.y - DEEP * e;
        if (b.soak > 0.3 && m.arm < 0.999) {
          const k = Math.min(1, (b.soak - 0.3) / 0.5);
          if (k > m.arm + 0.02 || k >= 1) {
            m.arm = k;
            r.updateMatrixWorld(true);
            const s = h.bones.armR ? "R" : "L";
            lean.set(Math.sin(b.id * 2.3) * 0.22, 1, Math.cos(b.id * 1.7) * 0.2).normalize();
            aim(h.bones["arm" + s], h.bones["fore" + s], lean, k);
            aim(h.bones["fore" + s], h.bones["hand" + s], UP, k);
          }
        }
      }
    }
  };
}

// js/env/outdoors.js
function createOutdoors(ctx) {
  const glass = createBreathGlass(ctx), out = { prints: createWetPrints(ctx), glass, drops: createRainGlass(ctx, glass), water: createSeaLife(ctx), gusts: createGusts(ctx), wrack: createWrack(ctx), odd: createUncanny(ctx), soft: createSoftBodies(ctx) }, all = Object.values(out), bad = /* @__PURE__ */ new Set();
  const run = (what, dt) => {
    for (let i = 0; i < all.length; i++) {
      const s = all[i];
      if (!s[what] || bad.has(s)) continue;
      try {
        s[what](dt);
      } catch (e) {
        bad.add(s);
        ctx.errors.push("outdoors " + Object.keys(out)[i] + "." + what + ": " + (e.stack || e));
        console.error(e);
      }
    }
  };
  out.init = () => run("init");
  out.fixed = (dt) => run("fixed", dt);
  out.update = (dt) => run("update", dt);
  out.reset = () => {
    bad.clear();
    run("reset");
  };
  return out;
}

// js/env/particles.js
var TYPE = {
  spray: [9.3, 0.5, 0.35, 0.9, 1, 0.85, 0.05, 1.1, 0],
  drip: [9.8, 0.05, 0.02, 0, 0, 0.8, 0.02, 0.9, 0],
  breath: [-0.12, 2.2, 0.45, 2.2, 0, 0.16, 0, 1.7, 0],
  dust: [0.12, 1.6, 0.5, 0.9, 0, 0.22, 0, 2.4, 0],
  bubbles: [-0.62, 2.5, 0, 0.25, 2, 0.6, 0, 3.2, 0],
  sparks: [7.5, 0.7, 0.2, -0.4, 0, 1, 0.035, 0.8, 1],
  mist: [1.1, 1.1, 0.8, 1.5, 0, 0.3, 0, 2.1, 0],
  steam: [-0.7, 1.1, 0.5, 1.6, 0, 0.15, 0, 2.6, 0],
  sheet: [9.3, 0.3, 0.2, 0.5, 3, 0.8, 0, 1, 0],
  drip_up: [-2.2, 0.6, 0, 0, 0, 0.8, 0.03, 1.6, 0],
  fish: [9.8, 0.1, 0.02, 0, 0, 1, 0.012, 1.1, 0],
  smoke: [-0.55, 0.9, 0.95, 4.2, 0, 0.17, 0, 5.5, 0]
};
var SIZE = { drip: 0.012, drip_up: 0.012, fish: 0.035, bubbles: 0.012, spray: 0.35, mist: 0.8, steam: 0.4, sheet: 0.6, dust: 0.1, breath: 0.08, sparks: 0.012, smoke: 0.22 };
var NAMES = Object.keys(TYPE);
function create(ctx) {
  const rng = makeRng(2024), W = ctx.state.weather;
  let N2 = 0, mesh, rain, at = 0, dirty = false, breath = true, nextB = 2, out = 0, aP, aV, aS, aC;
  const U = { uT: { value: 0 }, uWindV: { value: new THREE11.Vector3() }, uK: { value: NAMES.map((n) => new THREE11.Vector4(TYPE[n][0], TYPE[n][1], TYPE[n][2], TYPE[n][3])) }, uL: { value: NAMES.map((n) => new THREE11.Vector4(TYPE[n][4], TYPE[n][5], TYPE[n][6], TYPE[n][8])) } };
  const none = {}, wo = { size: 0.4, count: 8, speed: 3 }, f = new THREE11.Vector3(), p = new THREE11.Vector3(), bo = { size: 0.07, count: 3, speed: 0.7, dir: f, spread: 0.25 };
  function build() {
    if (mesh) {
      ctx.scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    N2 = { low: 240, medium: 460, high: 800 }[ctx.quality.name] || 460;
    at = 0;
    const g = new THREE11.InstancedBufferGeometry(), mk = (v) => new THREE11.InstancedBufferAttribute(new Float32Array(N2 * 4).fill(v), 4).setUsage(THREE11.DynamicDrawUsage);
    g.setAttribute("position", new THREE11.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.instanceCount = N2;
    g.setAttribute("aP", aP = mk(-99));
    g.setAttribute("aV", aV = mk(0));
    g.setAttribute("aS", aS = mk(0));
    g.setAttribute("aC", aC = mk(1));
    mesh = new THREE11.Mesh(g, new THREE11.ShaderMaterial({
      uniforms: lit({ ...U, tS: { value: ctx.assets.texture("spray_msk") } }),
      lights: true,
      fog: true,
      transparent: true,
      depthWrite: false,
      side: THREE11.DoubleSide,
      blending: THREE11.CustomBlending,
      blendSrc: THREE11.OneFactor,
      blendDst: THREE11.OneMinusSrcAlphaFactor,
      vertexShader: `${AIR_LIGHT} attribute vec4 aP,aV,aS,aC; uniform float uT; uniform vec3 uWindV; uniform vec4 uK[${NAMES.length}],uL[${NAMES.length}]; varying vec4 vC; varying vec2 vU; varying float vGl;
void main(){ int k=int(aS.z+.5); vec4 K=uK[k], L=uL[k]; float t=uT-aP.w, life=aV.w, u=t/life, e=(1.-exp(-K.y*t))/K.y; vec3 w=uWindV*K.z; vec3 v=aV.xyz-w, p=aP.xyz+v*e+w*t; p.y-=K.x*(t-e)/K.y; // drag towards the wind, gravity with drag
  if(k==4) p.xz+=vec2(sin(t*7.+aS.w*40.),cos(t*6.+aS.w*25.))*.02*min(1.,t*2.); vec3 vel=v*exp(-K.y*t)+w; vel.y-=K.x*e; float s=max(.0005,aS.x*(1.+K.w*u)); vec4 mvPosition=viewMatrix*vec4(p,1.); float d=-mvPosition.z; vec2 c=position.xy; float a=aS.w*6.283+(k==2||k==6||k==7||k==11?t*.3*(aS.w-.5):0.); vec2 off=vec2(c.x*cos(a)-c.y*sin(a),c.x*sin(a)+c.y*cos(a))*s;
  if(L.z>0.&&(k==1||k==5||k==9||k==10)){ vec3 vv=(viewMatrix*vec4(vel,0.)).xyz; vec2 n=normalize(vv.xy+1e-4); off=n*c.y*(s+length(vv.xy)*L.z)+vec2(-n.y,n.x)*c.x*s; } if(k==8) off=c*s;
  mvPosition.xy+=off; bool soft=k==2||k==3||k==6||k==7||k==11; float al=aC.a*L.y*(soft?smoothstep(0.,.18,u)*(1.-u)*(1.-u):smoothstep(1.,.55,u)); al*=soft?smoothstep(1.3,.35,s/max(d,.05)):smoothstep(.1,.35,d); // big soft sprites never fill the view
  gl_Position=u<0.||u>1.||al<.003?vec4(2.,2.,2.,1.):projectionMatrix*mvPosition; vC=vec4((L.w>.5?vec3(1.):airLight(mvPosition.xyz))*aC.rgb,al); vGl=L.w; vU=vec2(mod(L.x,2.)*.5+.25,L.x<1.5?.75:.25)+c*.245;
  #include <fog_vertex>
}`,
      fragmentShader: `#include <common>
#include <fog_pars_fragment>
uniform sampler2D tS; varying vec4 vC; varying vec2 vU; varying float vGl; void main(){ vec2 q=(fract(vU*2.)-.5)*2.; float a=vGl>.5?pow(max(0.,1.-dot(q,q)),2.):texture2D(tS,vU).r; a*=vC.a; if(a<.002) discard; gl_FragColor=vec4(vC.rgb,1.);
#include <fog_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-vGl)); }`
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 22;
    mesh.name = "particles";
    ctx.scene.add(mesh);
  }
  const api = {
    out: createOutdoors(ctx),
    get count() {
      return N2;
    },
    breathe(on) {
      breath = on;
    },
    burst(type, pos, o = none) {
      if (!mesh) return;
      if (type === "burst") {
        const n = Math.min(60, o.n ?? o.count ?? 40), sp2 = o.speed ?? 3;
        wo.speed = sp2;
        wo.size = 0.45;
        wo.count = n * 0.22 | 0;
        api.burst("spray", pos, wo);
        wo.size = 0.8;
        wo.speed = sp2 * 0.5;
        wo.count = 5;
        api.burst("mist", pos, wo);
        wo.size = 0.02;
        wo.speed = sp2 * 1.2;
        wo.count = n * 0.6 | 0;
        api.burst("drip", pos, wo);
        return;
      }
      const k = NAMES.indexOf(type);
      if (k < 0) return;
      const T = TYPE[type], c = Math.min(o.count ?? o.n ?? 6, 40), s = o.size ?? SIZE[type], oy = o.y || 0, sp = o.speed ?? 1.5, D = o.dir, sd = o.spread ?? 0.55, life = o.life ?? T[7], C2 = o.color, al = o.alpha ?? 1, big = type === "spray" || type === "sheet" ? 0.6 : 0.3;
      for (let i = 0; i < c; i++) {
        let x = rng() * 2 - 1, y = rng() * 2 - 1, z = rng() * 2 - 1;
        const v = sp * (0.45 + 0.75 * rng());
        if (D) {
          x = D.x + x * sd;
          y = D.y + y * sd;
          z = D.z + z * sd;
        }
        const q = v / (Math.hypot(x, y, z) + 1e-3), j = at;
        at = (at + 1) % N2;
        aP.setXYZW(j, pos.x + (rng() - 0.5) * s * big, pos.y + oy + (rng() - 0.5) * s * big, pos.z + (rng() - 0.5) * s * big, ctx.time.now + rng() * 0.05);
        aV.setXYZW(j, x * q, y * q, z * q, life * (0.7 + 0.6 * rng()));
        aS.setXYZW(j, s * (0.55 + 0.9 * rng()) * 0.5, 0, k, rng());
        if (C2) aC.setXYZW(j, C2.r, C2.g, C2.b, al);
        else if (type === "dust") aC.setXYZW(j, 0.55, 0.5, 0.42, al);
        else aC.setXYZW(j, 0.85, 0.92, 0.92, al);
      }
      dirty = true;
    },
    init() {
      const house = [["boathouse", 4.6, 4], ["shed", 2.9, 3.4], ["horn", 2.8, 4], ["cottage", 3.6, 3.6]];
      house.forEach(([n, r, h], i) => ROOFS.value[i + 1].set(PLACES[n][0], PLACES[n][1], r, PLACES[n][2] + h));
      if (ctx.renderer) {
        build();
        rain = createRain(ctx, rng);
        ctx.bus.on("quality", build);
      }
      api.out.init();
    },
    fixed(dt) {
      api.out.fixed(dt);
    },
    reset() {
      api.out.reset();
      if (!mesh) return;
      aP.array.fill(-99);
      aP.needsUpdate = true;
      nextB = 2;
    },
    update(dt) {
      if (!mesh) return;
      const t = ctx.time.now + Math.min(1, ctx.alpha || 0) / 60;
      U.uT.value = t;
      U.uWindV.value.set(W.vx * 0.9, 0, W.vz * 0.9);
      const R = ctx.cfg.roofs;
      if (R) for (let i = 0; i < Math.min(4, R.length); i++) ROOFS.value[i + 5].set(R[i].x, R[i].z, R[i].r, R[i].y);
      const P = ctx.state.player, mode = ctx.state.mode, cold = W.temp < 9 && P.room !== "kitchen";
      if (breath && cold && mode !== "title" && mode !== "boot" && !(ctx.cfg.underwater?.on > 0.5)) {
        nextB -= dt * (1 + 1.3 * Math.min(1, P.moving || 0));
        if (nextB <= 0) {
          nextB = 3.4 + rng() * 0.7;
          out = 0.7;
        }
        if (out > 0) {
          out -= dt;
          if (rng() < dt * 11) {
            ctx.camera.getWorldDirection(f);
            ctx.camera.getWorldPosition(p).addScaledVector(f, 0.22);
            p.y -= 0.13;
            f.y -= 0.25;
            bo.size = 0.09 + 0.05 * rng();
            bo.count = 1;
            api.burst("breath", p, bo);
          }
        }
      }
      if (dirty) {
        aP.needsUpdate = aV.needsUpdate = aS.needsUpdate = aC.needsUpdate = true;
        dirty = false;
      }
      rain.update(dt, t);
      api.out.update(dt);
    }
  };
  return api;
}
export {
  create as default
};
