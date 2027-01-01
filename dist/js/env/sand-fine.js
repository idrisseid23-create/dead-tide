import {
  HOLD_GLSL,
  SHAPES,
  SHAPES_GLSL,
  SHAPE_ID
} from "../core/part-AQ43Q4D7.js";
import "../core/part-M3WFDSJA.js";

// js/env/sand-fine.js
import * as THREE from "three";
var MAXS = 12;
var KEEP = 1400;
var ST = 13;
var names = Object.keys(SHAPE_ID);
function createFine(ctx, field, U, sw, n, size) {
  const r = ctx.renderer, mk = () => {
    const t = new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, generateMipmaps: false });
    t.texture.name = "sand fine";
    return t;
  };
  let A = mk(), B = mk(), valid = false, lastT = -1, cx = 1e9, cz = 1e9;
  const tx = size / n;
  const sA = Array.from({ length: MAXS }, () => new THREE.Vector4()), sB = sA.map(() => new THREE.Vector4()), sC = sA.map(() => new THREE.Vector4());
  const queue = new Float32Array(600 * ST), list = new Float32Array(KEEP * ST);
  let qn = 0, ln = 0, lw = 0;
  const mat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    depthTest: false,
    depthWrite: false,
    name: "sand fine",
    uniforms: { ...sw.SWASH_UNIFORMS, tPrev: { value: null }, uCoarse: U.uCoarse, uBase: U.uBase, uO: U.uO, uRest: U.uRest, uRainW: U.uRainW, uNew: { value: new THREE.Vector4() }, uOld: { value: new THREE.Vector4() }, uDt: { value: 1 / 30 }, uFresh: { value: 1 }, uSA: { value: sA }, uSB: { value: sB }, uSC: { value: sC }, uSN: { value: 0 } },
    vertexShader: "void main(){ gl_Position=vec4(position.xy,0.,1.); }",
    fragmentShader: (
      /* glsl */
      `precision highp float; out vec4 o;
uniform sampler2D tPrev,uCoarse,uBase; uniform vec4 uO,uNew,uOld,uSA[${MAXS}],uSB[${MAXS}],uSC[${MAXS}]; uniform float uDt,uFresh,uRest,uRainW; uniform int uSN;
${sw.SWASH_GLSL}${SHAPES_GLSL}${HOLD_GLSL}
float h21(vec2 p){ p=fract(p*vec2(127.1,311.7)+.13); p+=dot(p,p+34.5); return fract(p.x*p.y*7.7); }
float vn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
vec4 coarse(vec2 p){ vec2 u=(p-uO.xy)/uO.z, f=fract(u); return texture(uCoarse,(floor(u)+f*f*(3.-2.*f)+.5)/vec2(textureSize(uCoarse,0))); }
bool had(vec2 w){ return uFresh<.5 && all(greaterThanEqual(w,uOld.xy)) && all(lessThan(w,uOld.xy+uOld.z)); }
void main(){
  int N=int(uNew.w); float tx=uNew.z/uNew.w; ivec2 q=ivec2(gl_FragCoord.xy); vec2 wc=(vec2(q)+.5)*tx, w=wc+uNew.z*ceil((uNew.xy-wc)/uNew.z);
  vec4 b=texture(uBase,(w-uO.xy)/(.16*vec2(textureSize(uBase,0)))+.5/vec2(textureSize(uBase,0)));
  vec4 v; 
  if(!had(w)) v=coarse(w);
  else {
    v=texelFetch(tPrev,q,0); vec2 g=b.zw; float d=b.y, fl=0., wf=0., av=0.; float hw=v.w>.002?.98:max(v.y,uRainW), lim=holdTan(hw); float S=v.x+v.w, tab=-(.004+.013*max(0.,d-uRest)); 
    for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ if(i==0&&j==0) continue; vec2 of=vec2(i,j)*tx, wn=w+of; if(!had(wn)) { av+=v.x*.125; continue; } vec4 e=texelFetch(tPrev,(q+ivec2(i,j)+N)%N,0); av+=e.x*.125;
      float db=dot(g,of), len=length(of), df=v.x-(e.x+db); float le=holdTan(e.w>.002?.98:max(e.y,uRainW));
      if(df>lim*len) fl-=(df-lim*len)*.10; else if(-df>le*len) fl+=(-df-le*len)*.10;
      if(i*j==0){ float ds=S-(e.x+e.w+db); if(ds>0.) wf-=min(v.w*.24,ds*.22); else wf+=min(e.w*.24,-ds*.22); } }
    v.x+=fl; if(abs(fl)>2e-5) v.z=max(v.z,.6);
    float s=v.x+v.w; if(tab>s) v.w+=min(tab-s,.016*uDt); else v.w-=min(v.w,min(s-tab,.003*uDt)); v.w=max(0.,v.w+wf);
    float e=swash(w.y); if(d<e){ float sp=min(1.,abs(swashAt(w.y,.05)-swashAt(w.y,-.05))*10./1.6), k=1.-exp(-(.10+.34*sp)*uDt), kb=1.-exp(-(2.5+6.*sp)*uDt);
      v.x=mix(v.x,av,kb*.8)*(1.-k); v.y=max(v.y,.9); v.z*=1.-min(.9,k*1.6); v.w=max(v.w,-v.x-.004); if(v.x>-.006) v.w=0.; }
  }
  for(int i=0;i<uSN;i++){ vec4 a=uSA[i], c=uSB[i], f=uSC[i]; int id=int(c.x+.5);
    if(id==6){ vec2 p=w-a.xy, ed=a.zw-a.xy; float l=dot(ed,ed), t=l>0.?clamp(dot(p,ed)/l,0.,1.):0., q2=length(p-ed*t), r0=c.y*.5; if(q2>r0*1.9+.05) continue; vec2 al=l>0.?ed/sqrt(l):vec2(1,0); float ac=dot(w,vec2(-al.y,al.x)), lo=dot(w,al);
      float str=(vn(vec2(ac*55.,lo*2.5))-.5)*.25+(vn(vec2(ac*22.,lo*1.3))-.5)*.3, lump=vn(w*16.)*.7+vn(w*43.)*.5;
      if(q2<r0){ float s=q2/r0, want=-c.z*(1.-s*s*s*s)*(1.+str*.5); v.x=mix(v.x,min(v.x,want),f.y); v.z=max(v.z,f.y); }
      else { float e=(q2-r0*1.26)/(r0*.34), h=c.z*.68*exp(-e*e)*(.45+.75*lump); if(v.x>-c.z*.25) v.x=mix(v.x,max(v.x,h),f.y); v.z=max(v.z,f.y*exp(-e*e*.5)); } continue; }
    vec2 rl=w-a.xy; float R=(id==2?1.1:.26)*max(1.,c.z); if(dot(rl,rl)>R*R) continue;
    float sy=sin(a.z), cy=cos(a.z), dep=a.w, wet=f.x; vec2 p=vec2((rl.x*cy+rl.y*sy)*c.y,rl.x*sy-rl.y*cy)/c.z;
    float firm=smoothstep(.3,.42,wet)*(1.-smoothstep(.86,.95,wet)), jit=(vn(w*60.)-.5)*.006*(1.-firm); float soft=id==2?.085:id==4?.03:id==5?.05:.0045+(1.-firm)*.012; vec2 s=shEval(id,p,soft); s.x=s.x*c.z+jit;
    float ins=smoothstep(.002,-.002,s.x), want=c.w-dep*s.y; if(id==0) want+=(1.-shTread(p))*min(.0042,dep*.4)*(.35+.65*firm)*smoothstep(.0,-.006,s.x);
    want+=(vn(w*90.)-.5)*.0022*(1.-firm*.7);
    float cv=ins*f.y*(dep>0.&&want>v.x?.35:1.); v.x=mix(v.x,want,cv); v.z=max(v.z,ins*f.y);
    float rw=.016+(1.-firm)*.012, e=(s.x-rw*.55)/rw, rim=dep*(.34-.17*firm)*exp(-e*e)*(.55+.9*vn(w*34.)*(1.-firm*.5)); if(dep>0.&&s.x>0.&&v.x>c.w-dep*.3) v.x=mix(v.x,max(v.x,min(v.x+rim,c.w+dep*.4)),f.y); v.z=max(v.z,.6*f.y*exp(-e*e)*step(0.,s.x));
  }
  o=v; }`
    )
  });
  const scene = new THREE.Scene(), cam = new THREE.Camera(), geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const tri = new THREE.Mesh(geo, mat);
  tri.frustumCulled = false;
  scene.add(tri);
  const u = mat.uniforms;
  U.uF.value.set(0, 0, size, n);
  function push(buf, k, x, z, yaw, dep, id, side, sz, ref, wet, str, seed, c0) {
    const o = k * ST;
    buf[o] = x;
    buf[o + 1] = z;
    buf[o + 2] = yaw;
    buf[o + 3] = dep;
    buf[o + 4] = id;
    buf[o + 5] = side;
    buf[o + 6] = sz;
    buf[o + 7] = ref;
    buf[o + 8] = wet;
    buf[o + 9] = str;
    buf[o + 10] = seed;
    buf[o + 11] = c0;
  }
  const mid = (L, o) => L[o + 4] === 6 ? field.cell((L[o] + L[o + 2]) / 2, (L[o + 1] + L[o + 3]) / 2, 0) : (field.cell(L[o], L[o + 1], 0) + field.cell(L[o] - Math.sin(L[o + 2]) * 0.09 * L[o + 6], L[o + 1] + Math.cos(L[o + 2]) * 0.09 * L[o + 6], 0)) / 2;
  function pass(dt, stamps) {
    for (let i = 0; i < stamps; i++) {
      const o = i * ST;
      sA[i].set(queue[o], queue[o + 1], queue[o + 2], queue[o + 3]);
      sB[i].set(queue[o + 4], queue[o + 5], queue[o + 6], queue[o + 7]);
      sC[i].set(queue[o + 8], queue[o + 9], queue[o + 10], 0);
    }
    if (stamps) {
      queue.copyWithin(0, stamps * ST, qn * ST);
      qn -= stamps;
    }
    u.uSN.value = stamps;
    u.uDt.value = dt;
    u.tPrev.value = A.texture;
    r.setRenderTarget(B);
    r.render(scene, cam);
    const t = A;
    A = B;
    B = t;
    u.uOld.value.copy(u.uNew.value);
    u.uFresh.value = 0;
  }
  return {
    oneStep: false,
    // tests only: one pass per call however much time went by
    get texture() {
      return A.texture;
    },
    get queued() {
      return qn;
    },
    // called by sand.js for everything that is pressed: it is remembered, and stamped now if the patch covers it
    add(x, z, yaw, dep, name, side, sz, ref, wet, keep = true) {
      const id = SHAPE_ID[name], o = lw * ST;
      if (keep) {
        push(list, lw, x, z, yaw, dep, id, side, sz, ref, wet, 1, lw, 0);
        list[o + 11] = mid(list, o);
        lw = (lw + 1) % KEEP;
        ln = Math.min(KEEP, ln + 1);
      }
      if (qn < 600) push(queue, qn++, x, z, yaw, dep, id, side, sz, ref, wet, 1, 0, 0);
    },
    groove(x0, z0, x1, z1, w, d) {
      const o = lw * ST;
      push(list, lw, x0, z0, x1, z1, 6, w, d, 0, 0, 1, 0, 0);
      list[o + 11] = mid(list, o);
      lw = (lw + 1) % KEEP;
      ln = Math.min(KEEP, ln + 1);
      if (qn < 600) push(queue, qn++, x0, z0, x1, z1, 6, w, d, 0, 0, 1, 0, 0);
    },
    clear() {
      ln = lw = qn = 0;
      valid = false;
    },
    update(t, x, z) {
      let ticks = Math.round((t - lastT) * 30);
      if (lastT < 0 || ticks > 14 || ticks < 0) {
        valid = false;
        ticks = 1;
      }
      if (ticks <= 0 && valid && !qn) return;
      lastT += valid ? ticks / 30 : 0;
      if (!valid) lastT = t;
      const old = r.getRenderTarget(), nx = Math.round(x / 0.16) * 0.16, nz = Math.round(z / 0.16) * 0.16, moved = Math.abs(nx - cx) > 0.3 || Math.abs(nz - cz) > 0.3 || !valid;
      if (moved) {
        const ox0 = cx - size / 2, oz0 = cz - size / 2;
        cx = Math.round(nx / tx) * tx;
        cz = Math.round(nz / tx) * tx;
        const x0 = cx - size / 2, z0 = cz - size / 2;
        if (!valid) {
          u.uFresh.value = 1;
          qn = 0;
        }
        u.uNew.value.set(x0, z0, size, n);
        U.uF.value.set(cx, cz, size, n);
        for (let k = 0; k < ln; k++) {
          const i = (lw - ln + k + KEEP) % KEEP, o = i * ST, px = list[o], pz = list[o + 1], m = list[o + 4] === 2 ? 1.1 : 0.25;
          if (px < x0 - m || pz < z0 - m || px > x0 + size + m || pz > z0 + size + m) continue;
          if (valid && px > ox0 + m && pz > oz0 + m && px < ox0 + size - m && pz < oz0 + size - m) continue;
          const c0 = list[o + 11], s = Math.abs(c0) < 8e-4 ? 1 : Math.min(1, Math.max(0, mid(list, o) / c0));
          if (s < 0.2 || qn >= 600) continue;
          queue.copyWithin(qn * ST, o, o + ST);
          const q = qn++ * ST;
          if (list[o + 4] === 6) queue[q + 6] *= s;
          else {
            queue[q + 3] *= s;
            queue[q + 7] *= s;
          }
          queue[q + 9] = Math.min(1, s * 1.4);
        }
      }
      valid = true;
      const passes = Math.min(8, Math.max(this.oneStep ? 1 : ticks, Math.ceil(qn / MAXS), moved ? 1 : 0)), dt = Math.max(ticks, 0) / 30 / Math.max(1, passes);
      for (let i = 0; i < passes; i++) pass(dt, Math.min(MAXS, qn));
      r.setRenderTarget(old);
      U.uFine.value = A.texture;
    },
    list: () => ln,
    names,
    dispose() {
      A.dispose();
      B.dispose();
      mat.dispose();
    }
  };
}
export {
  SHAPES,
  createFine
};
