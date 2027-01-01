// What the sand looks like: shape from the height maps, colour and shine from wetness. A patched MeshStandardMaterial,
// so every light, shadow and the shared fog work on it. Also builds the mesh: rings of squares, finest at your feet.
import * as THREE from 'three';
import { X0, Z0, CELL, NX, NZ, BX, BZ, BCELL } from './sand-field.js'; import { arcIndex } from '../render/view-arc.js';

// One mesh of nested rings. Each ring has squares twice the size of the one inside. Odd border points sit on their
// neighbours, so there are no cracks. Moves in steps of its biggest square, so points never slide over the sand.
// from, to: only these rings. With from > 0 the triangles are also sorted by direction, so what lies behind the eye is not drawn.
export function ringGeometry(cell, N, levels, from = 0, to = levels) {
  const P = [], I = [], map = new Map(); let n = 0;
  const vert = (L, i, j) => { const h = N / 2, c = cell * 2 ** L; if (L < levels - 1) { if ((Math.abs(i) === h) && (j & 1)) j -= 1; if ((Math.abs(j) === h) && (i & 1)) i -= 1; } const k = Math.round(i * 2 ** L) + ',' + Math.round(j * 2 ** L); if (!map.has(k)) { map.set(k, n++); P.push(i * c, 0, j * c); } return map.get(k); };
  for (let L = from; L < to; L++) for (let j = -N / 2; j < N / 2; j++) for (let i = -N / 2; i < N / 2; i++) { if (L && i >= -N / 4 && i < N / 4 && j >= -N / 4 && j < N / 4) continue; const a = vert(L, i, j), b = vert(L, i + 1, j), c = vert(L, i, j + 1), d = vert(L, i + 1, j + 1), t = (x, y, z) => { if (x !== y && y !== z && x !== z) I.push(x, y, z); }; if ((i + j) & 1) { t(a, c, b); t(b, c, d); } else { t(a, c, d); t(a, d, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const big = P.length / 3 > 65535, ix = big ? Uint32Array.from(I) : Uint16Array.from(I); if (from) { const s = g.userData.arc = arcIndex(ix, (v) => Math.atan2(P[v * 3 + 2], P[v * 3]), 24); g.setIndex(new THREE.BufferAttribute(s.index, 1)); } else g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); g.userData.step = cell * 2 ** (levels - 1); return g;
}
export function makeUniforms(field) {
  const half = (data, w, h, name) => { const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType); t.internalFormat = 'RGBA16F'; t.minFilter = t.magFilter = THREE.LinearFilter; t.name = name; t.needsUpdate = true; return t; };
  const b = new Float32Array(BX * BZ * 4), m = new Uint8Array(BX * BZ), H = (i, j) => field.base[(Math.min(BZ - 1, Math.max(0, j)) * BX + Math.min(BX - 1, Math.max(0, i))) * 4];
  for (let j = 0; j < BZ; j++) for (let i = 0; i < BX; i++) { const k = (j * BX + i) * 4; b[k] = field.base[k] - (44.5 - X0 - i * BCELL) * .115; b[k + 1] = field.base[k + 1]; b[k + 2] = (H(i + 1, j) - H(i - 1, j)) / (2 * BCELL); b[k + 3] = (H(i, j + 1) - H(i, j - 1)) / (2 * BCELL); m[j * BX + i] = field.base[k + 2] * 255; }
  const mask = new THREE.DataTexture(m, BX, BZ, THREE.RedFormat); mask.minFilter = mask.magFilter = THREE.LinearFilter; mask.needsUpdate = true; mask.unpackAlignment = 1;
  const src = new THREE.DataTexture(field.data, NX, NZ, THREE.RGBAFormat, THREE.FloatType);      // never drawn: only the source of part uploads
  const v4 = (n) => ({ value: Array.from({ length: n }, () => new THREE.Vector4()) });
  return { src, U: { uBase: { value: half(b, BX, BZ, 'sand base') }, uMask: { value: mask }, uCoarse: { value: half(field.data, NX, NZ, 'sand coarse') }, uFine: { value: null }, uF: { value: new THREE.Vector4(0, 0, 1, 1) }, uFineOn: { value: 0 },
    uO: { value: new THREE.Vector4(X0, Z0, CELL, 0) }, uC: { value: new THREE.Vector2() }, uRest: { value: -.6 }, uRainW: { value: 0 }, uT: { value: 0 }, uRing: v4(6), uSoft: v4(3), uBreath: { value: new THREE.Vector4(0, 0, 1, 0) }, uWind: { value: new THREE.Vector4(1, 0, 0, 0) }, uRip: { value: .35 }, uRill: { value: 0 }, uSandC: { value: null }, uSandN: { value: null } } };
}
// Shared by the sand, its weed and its pebbles: where the surface is.
export const SAND_GLSL = /* glsl */`
#ifndef SAND_DEF
#define SAND_DEF
uniform sampler2D uBase,uCoarse,uFine,uMask; uniform vec4 uO,uF,uBreath; uniform float uFineOn;
vec2 sbUV(vec2 p){ return (p-uO.xy)/(${BCELL.toFixed(2)}*vec2(${BX}.,${BZ}.))+.5/vec2(${BX}.,${BZ}.); }
vec4 sBase(vec2 p){ vec4 b=texture2D(uBase,sbUV(p)); b.x+=(44.5-p.x)*.115; return b; }
float sMask(vec2 p){ return texture2D(uMask,sbUV(p)).r*step(uO.x+.1,p.x)*step(p.x,${(X0 + (NX - 2) * CELL).toFixed(2)})*step(uO.y+.1,p.y)*step(p.y,${(Z0 + (NZ - 2) * CELL).toFixed(2)}); }
vec4 sCoarse(vec2 p){ vec2 u=(p-uO.xy)/uO.z, f=fract(u); return texture2D(uCoarse,(floor(u)+f*f*(3.-2.*f)+.5)/vec2(${NX}.,${NZ}.)); }
float sFw(vec2 p){ vec2 a=abs(p-uF.xy)/uF.z; return uFineOn*(1.-smoothstep(.40,.48,max(a.x,a.y))); }
vec4 sAt(vec2 p){ float w=sFw(p); vec4 c=w<1.?sCoarse(p):vec4(0.); return w>0.?mix(c,texture2D(uFine,p/uF.z),w):c; }
float sBre(vec2 p){ vec2 d=(p-uBreath.xy)/uBreath.z; return uBreath.w*exp(-dot(d,d)*2.); }
#endif
`;
export function sandMaterial(ctx, U, sw, low) {
  const m = new THREE.MeshStandardMaterial({ name: 'sand', color: 0xffffff, roughness: 1, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, sw.SWASH_UNIFORMS);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
${sw.SWASH_GLSL}${SAND_GLSL}
uniform vec2 uC; varying vec3 vSW; varying vec4 vEd;`)
      .replace('#include <beginnormal_vertex>', 'vec2 sp=position.xz+uC; vec4 sb=sBase(sp); vec3 objectNormal=normalize(vec3(-sb.z,1.,-sb.w));')
      .replace('#include <begin_vertex>', `vec4 st=sAt(sp); float mk=sMask(sp); vec3 transformed=vec3(sp.x,sb.x+st.x+st.w+sBre(sp)-(1.-smoothstep(.02,.3,mk))*.45,sp.y); vSW=vec3(sp.x,transformed.y,sp.y);
  vEd=vec4(swashAt(sp.y,0.),swashAt(sp.y,-.9),swashAt(sp.y,-2.1),swashAt(sp.y,-4.));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
${SAND_GLSL}
uniform sampler2D uSandC,uSandN; uniform vec4 uRing[6],uSoft[3],uWind; uniform float uRest,uRainW,uT,uRip,uRill; varying vec3 vSW; varying vec4 vEd;
float gH(vec2 p){ p=fract(p*vec2(127.1,311.7)+.13); p+=dot(p,p+34.5); return fract(p.x*p.y*7.7); }
float gN(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(gH(i),gH(i+vec2(1,0)),f.x),mix(gH(i+vec2(0,1)),gH(i+vec2(1,1)),f.x),f.y); }
vec3 gP(vec2 p){ uvec3 v=uvec3(ivec3(ivec2(p),7)+1048576)*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return vec3(v&65535u)/65535.; }
float sRough,sSh=1.,sAO=1.,sFilm; vec3 sN;
vec2 dSt(vec2 p,float e,bool fine,vec4 c,out float av){ float x1,x0,z1,z0; vec4 a;
  if(fine){ a=texture2D(uFine,(p+vec2(e,0))/uF.z); x1=a.x+a.w; av=a.x; a=texture2D(uFine,(p-vec2(e,0))/uF.z); x0=a.x+a.w; av+=a.x; a=texture2D(uFine,(p+vec2(0,e))/uF.z); z1=a.x+a.w; av+=a.x; a=texture2D(uFine,(p-vec2(0,e))/uF.z); z0=a.x+a.w; av+=a.x; }
  else { a=sCoarse(p+vec2(e,0)); x1=a.x+a.w; av=a.x; a=sCoarse(p-vec2(e,0)); x0=a.x+a.w; av+=a.x; a=sCoarse(p+vec2(0,e)); z1=a.x+a.w; av+=a.x; a=sCoarse(p-vec2(0,e)); z0=a.x+a.w; av+=a.x; }
  av*=.25; return vec2(x1-x0,z1-z0)/(2.*e); }`)
      .replace('#include <map_fragment>', /* glsl */`
  vec2 p=vSW.xz; if(sMask(p)<.03) discard; vec4 b=sBase(p); float fw=sFw(p), av=0., a2=0., dist=length(vViewPosition), up=b.y-uRest;
  vec4 s=vec4(0.); vec2 g=vec2(0.);
  if(fw<1.){ vec4 c=sCoarse(p); g=dSt(p,.045,false,c,a2)*(1.-fw); s=c*(1.-fw); av=a2*(1.-fw); }
  if(fw>0.){ vec4 c=texture2D(uFine,p/uF.z); g+=dSt(p,uF.z/uF.w*1.2,true,c,a2)*fw; s+=c*fw; av+=a2*fw; }
  // ---- how wet
  float nz=(gN(p*3.1)-.5)*.10+(gN(p*11.)-.5)*.04, d=b.y+nz+s.x*4., w=max(s.y,uRainW), on=smoothstep(-.02,.06,vEd.x-d);
  float fresh=max(max(on,.93*smoothstep(-.05,.12,vEd.y-d)),max(.80*smoothstep(-.06,.2,vEd.z-d),.45*smoothstep(-.1,.3,vEd.w-d)));
  w=mix(max(w,.70+.18*fresh),max(w,.86+.14*fresh),step(.01,fresh))*step(.01,fresh)+w*(1.-step(.01,fresh));
  float soft=0.; for(int i=0;i<3;i++){ float q=length(p-uSoft[i].xy)+(gN(p*1.7)-.5)*.7+(gN(p*6.)-.5)*.25; soft=max(soft,uSoft[i].w*(1.-smoothstep(uSoft[i].z*.35,uSoft[i].z*1.05,q))); } w=max(w,mix(w,.95,soft));
  float ring=0.; for(int i=0;i<6;i++) if(uRing[i].w>0.){ float q=length(p-uRing[i].xy)+(gN(p*26.)-.5)*.03; ring=max(ring,uRing[i].w*(1.-smoothstep(uRing[i].z*.55,uRing[i].z,q))); }
  float pale=ring*smoothstep(.45,.7,w); w=mix(w,.34,pale*.85); w+=(gN(p*7.)-.5)*.14*(1.-smoothstep(.8,.95,w)); w=clamp(w-clamp(s.x,0.,.03)*9.,0.,1.);      // raised edges drain first
  float pool=smoothstep(.0012,.006,s.w); sFilm=max(pool,smoothstep(.88,1.,w)); float dry=1.-smoothstep(.26,.5,w);
  // ---- grain, ripples, little streams
  float nf=1./(1.+dist*.22); vec2 uv=vec2(p.x,-p.y)/.7; vec3 tx=texture2D(uSandC,uv).rgb, t2=texture2D(uSandC,mat2(.83,.56,-.56,.83)*uv*.19+.37).rgb; vec2 tn=texture2D(uSandN,uv).xy*2.-1.; float mess=s.z;
  tx*=.62+.38*t2/vec3(.136,.112,.084); tx=mix(tx,tx*(.72+.56*gN(p*.55+3.)),.6);
  float fl=max(0.,1.-dist/9.); g+=vec2(-tn.x,tn.y)*mix(1.25,.55,smoothstep(.3,.8,w))*(1.-.92*sFilm)*nf*(1.+mess*.5);
  float lump=(1.-.8*smoothstep(.4,.9,w)); if(dist<14.){ float e=.012; vec2 q=p*21.; float l0=gN(q)+gN(q*2.7)*.5; g+=vec2(gN(q+vec2(.4,0))+gN(q*2.7+vec2(.9,0))*.5-l0,gN(q+vec2(0,.4))+gN(q*2.7+vec2(0,.9))*.5-l0)*(.10+.30*mess)*lump*(1.-dist/14.)*(1.-sFilm); }
  float rp=uRip*dry*(1.-smoothstep(.15,.6,mess))*smoothstep(.15,.5,gN(p*.7+9.)+uRip*.4); if(rp>.01){ float ph=dot(p,uWind.xy)*78.+gN(p*1.9)*9.+gN(p*6.)*2.2; g+=uWind.xy*(cos(ph)+.45*cos(2.*ph+.8))*.30*rp/(1.+dist*.12); tx*=1.+.10*sin(ph+.6)*rp; }
  if(uRill>.01){ float y=p.y+(gN(vec2(p.x*.8,p.y*.6))-.5)*1.5, r1=abs(gN(vec2(y*1.9,p.x*.12+4.))-.5), rl=(1.-smoothstep(.0,.05,r1))*uRill*smoothstep(8.,3.,up)*smoothstep(-.5,.8,up); w=max(w,rl*.95); g.y+=(gN(vec2(y*1.9+.1,p.x*.12+4.))-gN(vec2(y*1.9-.1,p.x*.12+4.)))*rl*1.2; }
  // single grains that catch the light: wet skin on grains, quartz in dry sand. Cells grow with distance so they stay about a pixel.
  float fp=max(length(dFdx(p)),length(dFdy(p))), cl=.0013*exp2(max(0.,ceil(log2(fp/.0013+1e-6)))); vec3 gr=gP(floor(p/cl)); vec2 vv=normalize(cameraPosition.xz-p); float gs=step(mix(.90,.988,smoothstep(.75,.3,w)),gr.z)*(1.-sFilm*.75)*smoothstep(26.,6.,dist); g+=(gr.xy-.5)*.16*nf*(1.-pool)-gs*(vv*(.10+gr.x*.75)+vec2(-vv.y,vv.x)*(gr.y-.5)*.7)*(1.-pool);
  // ---- colour
  for(int i=0;i<3;i++){ float q=float(i)*1.15+2.3+(gN(vec2(p.y*.9+float(i)*9.,2.))-.5)*1.3+(gN(vec2(p.y*4.,float(i)))-.5)*.25, k=exp(-pow((up-q)*9.,2.)); tx=mix(tx,vec3(.016,.014,.012),k*.55*smoothstep(.45,.7,gN(p*17.)*.6+gN(p*41.)*.5)); }          // thin dark lines of weed crumbs left by older waves
  if(uWind.w>.01){ vec2 q=vec2(dot(p,uWind.xy),dot(p,vec2(-uWind.y,uWind.x))); float k=gN(vec2(q.x*.55-uT*uWind.z*.55,q.y*3.2+gN(vec2(q.x*.3-uT*uWind.z*.25,q.y))*3.)); k*=gN(vec2(q.x*.14-uT*uWind.z*.3,q.y*.5)); tx=mix(tx,vec3(.20,.175,.14),smoothstep(.30,.62,k)*uWind.w*dry*.75); }   // thin snakes of blown sand
  float wd=smoothstep(.14,.86,w); vec3 col=tx*mix(vec3(.86,.84,.82),vec3(.36,.345,.33),wd); col=mix(col,col*vec3(.55,.56,.55),pool); sAO=clamp(1.+(s.x-av)*mix(38.,34.,fw)+min(0.,s.x)*5.,.45,1.)*(1.-.12*mess*dry);
  col*=1.-.30*smoothstep(.3,1.,mess)*smoothstep(-.0015,-.006,s.x)*(1.-pool);      // pressed sand is darker: water comes up between the grains
  float hol=0.; if(dist<6.){ vec2 q=p*13., ci=floor(q), cf=fract(q)-.5; float r=gH(ci), r2=gH(ci+7.7); vec2 o2=vec2(r2,fract(r2*7.3))-.5; float q2=length(cf-o2*.6)/mix(.05,.13,fract(r*17.)); float live=step(.80,r)*smoothstep(.05,.3,fresh)*(1.-on)*step(.2,fract(r*5.+uT*.21)); hol=live*(1.-smoothstep(.75,1.,q2)); col*=1.-.55*hol*(1.-smoothstep(.5,.8,q2)); g+=(cf-o2*.6)*hol*3.; }      // small holes that spit after a wave
  sRough=mix(.95,.60,smoothstep(.25,.75,w)); sRough=mix(sRough,.27,smoothstep(.80,.93,w)); sRough=mix(sRough,.075,smoothstep(.93,1.,w)); sRough=mix(sRough,min(sRough,.26),gs); sRough=mix(sRough,.04,pool); sRough=clamp(sRough+(tx.g-.1)*.25*(1.-sFilm),.035,1.);
  vec2 bg=b.zw; if(uBreath.w!=0.){ vec2 q=(p-uBreath.xy)/uBreath.z; bg-=uBreath.w*exp(-dot(q,q)*2.)*4.*q/uBreath.z; }
  sN=normalize(vec3(-g.x-bg.x,1.,-g.y-bg.y)); diffuseColor.rgb=col;
  #if NUM_SPOT_LIGHTS > 0
  if(fw>.02){ vec3 L=vec3(0.); float bd=1e6; for(int i=0;i<NUM_SPOT_LIGHTS;i++) if(dot(spotLights[i].color,vec3(1.))>.001){ vec3 l=(spotLights[i].position+vViewPosition)*mat3(viewMatrix); float q=dot(l,l); if(q<bd){ bd=q; L=l; } }
    if(bd<400.){ L=normalize(L); float h0=s.x+s.w+.0015, k=0., jt=gH(gl_FragCoord.xy*.37); for(int i=0;i<7;i++){ float t=(float(i)+jt+.25); t=t*t*.0052+.004; float h=texture2D(uFine,(p+L.xz*t)/uF.z).x+dot(bg,L.xz)*t; k=max(k,(h-h0-L.y*t)/(.0022+t*.16)); } sSh=mix(1.,1.-clamp(k,0.,1.)*.92,fw); } }      // prints shade themselves from the flashlight
  #endif
`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=sRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=0.;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(sN,0.)).xyz);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=sAO; reflectedLight.indirectSpecular*=sAO; reflectedLight.directDiffuse*=sSh*mix(1.,sAO,.5); reflectedLight.directSpecular*=sSh;');
  };
  m.customProgramCacheKey = () => 'sand3' + (low ? 'l' : ''); return m;
}
