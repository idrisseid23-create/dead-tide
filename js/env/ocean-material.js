// What the water looks like. One patched MeshStandardMaterial, so the beam, the flashlight, the moon and their shadows
// fall on it like on everything else. STRIP = the thin moving sheet on the beach, laid exactly on the sand.
import * as THREE from 'three';
import { WAVE_UNIFORMS, SEA_GLSL, NG } from './ocean-waves.js';
import { SIM_UNIFORMS, RIP, FW } from './ocean-sim.js';
import { SKY_UNIFORMS, SKY_GLSL } from './sky-glsl.js';
export const LOOK_UNIFORMS = { uGrid: { value: new THREE.Vector4(0, 0, 3, 7) }, uRings: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uRain: { value: 0 }, uTime: { value: 0 }, uLamp: { value: new THREE.Vector4(0, 30.7, 0, 0) }, uMurk: { value: new THREE.Vector3(.010, .022, .018) }, uSectors: { value: 160 } };

const VERT_PARS = /* glsl */`
${SEA_GLSL}
uniform vec4 uGrid; uniform float uSectors; varying vec2 vRest; varying vec3 vSea;
#ifdef STRIP
attribute float aD; varying float vD, vG;
#endif
`;
const VERT = /* glsl */`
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
`;
const FRAG_PARS = /* glsl */`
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
`;
const FRAG = (WN) => /* glsl */`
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
  vec4 r3=texture2D(uRip,rot2(wp,vec2(.936,-.352))*${(.73 / RIP).toFixed(6)}+.13); r3.xy=vec2(.936*r3.x+.352*r3.y,-.352*r3.x+.936*r3.y); r1=mix(r1,r3,sst(.25,.75,texture2D(uFoamTex,vRest*.0231).b));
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
`;
const FRAG_END = /* glsl */`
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
`;
const FRAG_ENV = /* glsl */`
  { vec3 R=reflect(-V3,N); R.y=abs(R.y)+sig*.5; R=normalize(R); float c=clamp(dot(N,V3),0.,1.), fr=.02+.98*pow(1.-c,5.*exp(-2.69*sig))/(1.+22.7*pow(sig,1.5)); reflectedLight.indirectSpecular=skyBase(R)*fr*(1.-foam); }
`;
const FRAG_OUT = /* glsl */`
#ifdef STRIP
  { float keep=wet*join; gl_FragColor=vec4((totalSpecular*(1.-foam*.5)+totalDiffuse*max(solid,.12))*keep,max(solid,.22)*keep); }
#else
  if(under>.5){ // from below: a round window of sky, dark mirror outside it
    vec3 T=refract(-V3,N,1.333); float see=dot(T,T); vec3 w=uMurk*.5; if(see>.01){ float f=pow(1.-clamp(dot(T,-N),0.,1.),4.); w=mix(skyBase(T)*1.1,w,clamp(f,0.,1.)); vec3 tl=normalize(uLamp.xyz-vSea); float g=max(dot(normalize(T),tl),0.); w+=vec3(1.,.93,.75)*uLamp.w*(pow(g,220.)*3.+pow(g,14.)*.10); } w=mix(w,uSkyAmb*.4+vec3(.01,.02,.018),clamp(max(F.r,F.b),0.,1.)*.7); outgoingLight=w; }
  else outgoingLight=mix(outgoingLight,skyBase(vec3(-V3.x,0.,-V3.z)),sst(1100.,2700.,dist));
  gl_FragColor=vec4(outgoingLight,1.);
#endif
`;
const FOG_STRIP = `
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
export function createSeaMaterial(ctx, strip) {
  const low = ctx.quality.name === 'low', WN = low ? 20 : NG, foamTex = { value: ctx.assets.texture('foam_msk') };
  const m = new THREE.MeshStandardMaterial({ name: strip ? 'sea_strip' : 'sea', color: 0xffffff, roughness: .2, metalness: 0, side: strip ? THREE.FrontSide : THREE.DoubleSide });
  if (strip) { m.transparent = true; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -6; m.defines = { ...m.defines, STRIP: 1 }; }
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, WAVE_UNIFORMS, SIM_UNIFORMS, SKY_UNIFORMS, LOOK_UNIFORMS, { uFoamTex: foamTex });
    const put = (src, name, by) => { const k = `#include <${name}>`; if (!src.includes(k)) console.warn('[sea] shader chunk gone:', name); return src.replace(k, () => by); };
    let v = sh.vertexShader; v = put(v, 'common', '#include <common>\n' + VERT_PARS); v = put(v, 'beginnormal_vertex', 'vec3 objectNormal=vec3(0.,1.,0.);'); v = put(v, 'begin_vertex', VERT); sh.vertexShader = v;
    let f = sh.fragmentShader; f = put(f, 'common', '#include <common>\n' + FRAG_PARS); f = put(f, 'map_fragment', FRAG(WN)); f = put(f, 'roughnessmap_fragment', 'float roughnessFactor=seaRough;');
    f = put(f, 'normal_fragment_begin', 'float faceDirection=1.; vec3 normal=normalize((viewMatrix*vec4(N,0.)).xyz), nonPerturbedNormal=vec3(0.,0.,1.);'); f = put(f, 'normal_fragment_maps', '');
    f = put(f, 'lights_physical_fragment', '#define DT_SEA\n#include <lights_physical_fragment>\nmaterial.specularColor=material.specularColorBlended=vec3(.02);'); f = put(f, 'lights_fragment_maps', FRAG_END); f = put(f, 'lights_fragment_end', '#include <lights_fragment_end>\n' + FRAG_ENV);
    f = put(f, 'opaque_fragment', FRAG_OUT); if (strip) f = put(f, 'fog_fragment', FOG_STRIP); sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => `sea${strip ? 's' : ''}${WN}`; return m;
}
