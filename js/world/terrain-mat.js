// The island's one material: rock, turf, crushed shell, mud and blown sand, chosen by a splat map and by height.
// Rock is mapped from three sides, so cliffs do not smear. Five tiling sets live in two texture arrays (two samplers).
// Patched MeshStandardMaterial: every light, shadow and the shared fog work on it. Boulders use it too ({rock:true}).
import * as THREE from 'three';
import { SPAN } from './terrain-mesh.js';
const LAYERS = [['rock', 3.0, [76, 77, 74]], ['grass', 2.0, [48, 48, 36]], ['shell', 1.5, [112, 107, 100]], ['mud', 2.0, [59, 51, 43]], ['sand', .7, [103, 94, 82]]];

export async function loadArrays(ctx, size) {
  const n = LAYERS.length, col = new Uint8Array(size * size * 4 * n), nrm = new Uint8Array(size * size * 4 * n), L = new THREE.ImageLoader(), cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d', { willReadFrequently: true });
  const get = (f) => ctx.assets.track(L.loadAsync(`assets/tex/${f}.webp`).catch(() => { ctx.assets.missing.push('texture ' + f); return null; })), imgs = await Promise.all(LAYERS.flatMap(([m]) => [get(m + '_col'), get(m + '_nrm'), get(m + '_orm')]));
  const read = (im) => { if (!im) return null; g.drawImage(im, 0, 0, size, size); return g.getImageData(0, 0, size, size).data; };
  for (let l = 0; l < n; l++) {
    const c = read(imgs[l * 3]), m = read(imgs[l * 3 + 1]), o = read(imgs[l * 3 + 2]), b = l * size * size * 4, f = LAYERS[l][2];
    for (let i = 0; i < size * size * 4; i += 4) { const q = b + i; if (c) { col[q] = c[i]; col[q + 1] = c[i + 1]; col[q + 2] = c[i + 2]; } else { col[q] = f[0]; col[q + 1] = f[1]; col[q + 2] = f[2]; } col[q + 3] = 255; nrm[q] = m ? m[i] : 128; nrm[q + 1] = m ? 255 - m[i + 1] : 128; nrm[q + 2] = o ? o[i + 1] : 210; nrm[q + 3] = o ? o[i] : 255; } // green is turned over: rows run down the picture
    await 0;
  }
  const mk = (d, srgb) => { const t = new THREE.DataArrayTexture(d, size, size, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; };
  return [mk(col, true), mk(nrm, false)];
}
export const GROUND_U = { uGCol: { value: null }, uGNrm: { value: null }, uSplat: { value: null }, uGW: { value: new THREE.Vector4(.3, 0, .2, 0) }, uSea: { value: new THREE.Vector4(0, .3, 0, 0) }, uDrop: { value: 0 }, uSpill: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) } };
// uGW: wetness, rain, puddle level, time.   uSea: tide level, wave height, 1 = splash, -

export const GROUND_GLSL = /* glsl */`
uniform sampler2DArray uGCol,uGNrm; uniform sampler2D uSplat; uniform vec4 uGW,uSea,uSpill[4]; varying vec3 vWP,vWN; varying vec4 vGC;
float gH(vec2 p){ p=fract(p*vec2(127.1,311.7)+.13); p+=dot(p,p+34.5); return fract(p.x*p.y*7.7); }
float gN(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(gH(i),gH(i+vec2(1,0)),f.x),mix(gH(i+vec2(0,1)),gH(i+vec2(1,1)),f.x),f.y); }
float gF(vec2 p){ return gN(p)*.55+gN(p*2.13+7.)*.3+gN(p*4.7-3.)*.15; }
float gRough,gAO; vec3 gNrm;
// one flat layer seen from above: colour, normal offset (world x,z), roughness, height
void gFlat(float l,vec2 uv,out vec3 c,out vec2 n,out float r,out float h){ c=texture(uGCol,vec3(uv,l)).rgb; vec4 t=texture(uGNrm,vec3(uv,l)); n=t.xy*2.-1.; r=t.z; h=t.w; }
// Rock from three sides; sides that hardly show are skipped. The turn of each side hides the repeat.
void gRock(vec3 p,vec3 n,float sc,out vec3 c,out vec3 dn,out float r,out float h){
  vec3 w=abs(n); w=max(w-.18,0.); w*=w*w; w/=w.x+w.y+w.z+1e-5; c=vec3(0.); dn=vec3(0.); r=0.; h=0.; vec3 px=dFdx(p)*sc,py=dFdy(p)*sc; p*=sc; vec4 t;
  if(w.y>.01){ vec2 u=p.xz, a=px.xz,b=py.xz; c+=w.y*textureGrad(uGCol,vec3(u,0.),a,b).rgb; t=textureGrad(uGNrm,vec3(u,0.),a,b); dn+=w.y*vec3(t.x*2.-1.,0.,t.y*2.-1.); r+=w.y*t.z; h+=w.y*t.w; }
  if(w.x>.01){ vec2 u=vec2(p.z,-p.y)+.37, a=vec2(px.z,-px.y),b=vec2(py.z,-py.y); c+=w.x*textureGrad(uGCol,vec3(u,0.),a,b).rgb; t=textureGrad(uGNrm,vec3(u,0.),a,b); dn+=w.x*vec3(0.,-(t.y*2.-1.),t.x*2.-1.); r+=w.x*t.z; h+=w.x*t.w; }
  if(w.z>.01){ vec2 u=vec2(p.x,-p.y)+.71, a=vec2(px.x,-px.y),b=vec2(py.x,-py.y); c+=w.z*textureGrad(uGCol,vec3(u,0.),a,b).rgb; t=textureGrad(uGNrm,vec3(u,0.),a,b); dn+=w.z*vec3(t.x*2.-1.,-(t.y*2.-1.),0.); r+=w.z*t.z; h+=w.z*t.w; } }
vec2 gDrops(vec2 p,float t){ vec2 g=vec2(0.); float aa=smoothstep(.06,.02,max(fwidth(p.x),fwidth(p.y))*.9); if(aa<=0.) return g;   // rings finer than the screen can show are left out
  for(int k=0;k<2;k++){ vec2 q=p*(k==0?5.5:8.3)+float(k)*3.7, ci=floor(q), cf=fract(q)-.5; float h=gH(ci), a=fract(t*(1.1+h*.7)+h*9.), d=length(cf-(vec2(h,fract(h*17.))-.5)*.5); float rr=a*.55, w=sin((d-rr)*46.)*smoothstep(.07,0.,abs(d-rr))*(1.-a); g+=normalize(cf+1e-4)*w; } return g*aa; }
`;
const MAIN = /* glsl */`
  vec3 p=vWP, n0=normalize(vWN); float dist=length(vViewPosition), steep=1.-n0.y; 
  #ifdef GROUND_ROCK
  vec4 sp=vec4(0.); float ao0=vGC.x, cav=.5;
  #else
  vec4 sp=texture2D(uSplat,p.xz/${SPAN.toFixed(1)}+.5); float ao0=vGC.x, cav=vGC.y; if(abs(p.x)>${(SPAN / 2 - .5).toFixed(1)}||abs(p.z)>${(SPAN / 2 - .5).toFixed(1)}) sp=vec4(0.);
  sp.b=max(sp.b,smoothstep(.52,.72,gN(p.xz*.62+3.))*smoothstep(.45,.6,sp.g)*.55);   // hollows worn into the paths
  #endif
  float big=gF(p.xz*.13+p.y*.21), mid=gF(p.xz*.71+p.y*1.3), fine=gF(p.xz*5.3+p.y*6.1);
  // ---- rock
  vec3 c,dn; float r,h; gRock(p,n0,1./3.,c,dn,r,h); vec3 c2,d2; float r2,h2; gRock(p.zyx+11.,n0.zyx,1./11.3,c2,d2,r2,h2); d2=d2.zyx; 
  c*=.50+.62*c2/vec3(.075,.077,.071); dn=dn*1.15+d2*.55; c*=.72+.62*big; c=mix(c,c*vec3(1.16,.98,.84),smoothstep(.5,.72,mid)*.55); h*=mix(1.,h2,.5);
  if(dist<7.){ vec3 c3,d3; float r3,h3; gRock(p.yzx*1.31+5.,n0.yzx,1.45,c3,d3,r3,h3); float k=1.-dist/7.; dn+=d3.zxy*.55*k; c*=mix(1.,.55+c3.g*6.2,k*.55); }
  float soil=0., por=.62, film=0.;
  // ---- what grows and dries on it, by height above the sea
  float y=p.y-uSea.x+(mid-.5)*1.1+(fine-.5)*.35, splash=uSea.y*1.5;
  float low=1.-smoothstep(.1,.7,y), barn=smoothstep(-.3,.15,y)*(1.-smoothstep(.75,1.25,y)), blk=smoothstep(.5,.95,y)*(1.-smoothstep(1.7,2.7,y)), salt=smoothstep(1.7,2.5,y)*(1.-smoothstep(3.3,5.2,y));
  c=mix(c,vec3(.016,.021,.013)*(.6+.9*fine),low*.72*smoothstep(.2,.6,mid+n0.y*.25)); 
  if(barn>.01&&dist<16.){ vec3 q3=p*34.; vec2 q=abs(n0.y)>.5?q3.xz:abs(n0.x)>abs(n0.z)?q3.zy:q3.xy, ci=floor(q), cf=fract(q)-.5; float bh=gH(ci), rr=length(cf-(vec2(bh,fract(bh*13.))-.5)*.4)/(.28+.2*fract(bh*7.)), m=(1.-smoothstep(.75,1.,rr))*step(.38,bh)*smoothstep(.45,.62,mid+(fine-.5)*.6)*barn*smoothstep(16.,9.,dist); c=mix(c,vec3(.21,.205,.185)*(.55+.45*smoothstep(.1,.45,rr)),m*.8); h*=1.-.4*m*(1.-smoothstep(.1,.4,rr)); }
  c*=1.-blk*.55*smoothstep(.25,.6,mid+.1); c=mix(c,vec3(.27,.27,.255)*(.7+.5*fine),salt*smoothstep(.48,.78,fine*.6+(1.-h)*.5+(big-.5)*.5)*.50);
  // ---- soil, turf, shell, mud, blown sand
  #ifndef GROUND_ROCK
  vec3 cc; vec2 nn; float rr,hh; float e=(fine-.5)*.38+(h-.8)*.35;
  float mud=smoothstep(.16,.34,sp.g+e*.5)*(1.-smoothstep(.45,.9,steep*2.)); if(mud>.01){ gFlat(3.,p.xz*.5,cc,nn,rr,hh); cc*=.7+.6*big; c=mix(c,cc,mud); dn=mix(dn,vec3(nn.x,0.,nn.y)*1.1,mud); r=mix(r,rr,mud); por=mix(por,.8,mud); h=mix(h,hh,mud); }
  float grs=smoothstep(.34,.62,sp.r+e)*(1.-smoothstep(.5,1.1,steep*2.)); if(grs>.01){ gFlat(1.,p.xz*.5,cc,nn,rr,hh); vec3 g2; vec2 n2; float r3,h3; gFlat(1.,p.zx*.137+.3,g2,n2,r3,h3); cc*=.5+.5*g2/vec3(.030,.030,.018); cc*=.66+.68*mid; cc=mix(cc,vec3(dot(cc,vec3(.3,.6,.1)))*vec3(.97,1.,.92),.45); cc=mix(cc,cc*vec3(1.16,.97,.88),smoothstep(.52,.75,big)*.7); c=mix(c,cc,grs); dn=mix(dn,vec3(nn.x,0.,nn.y)*1.3,grs); r=mix(r,rr,grs); por=mix(por,.85,grs); h=mix(h,hh,grs); soil=grs; }
  float shl=smoothstep(.50,.68,sp.g+e*.45); if(shl>.01){ gFlat(2.,p.xz/1.5,cc,nn,rr,hh); cc*=.50+.42*smoothstep(.25,.7,mid)+.16*(big-.5); c=mix(c,cc,shl); dn=mix(dn,vec3(nn.x,0.,nn.y)*1.25,shl); r=mix(r,rr,shl); por=mix(por,.72,shl); h=mix(h,hh,shl); }
  float snd=smoothstep(.10,.42,vGC.a+(fine-.5)*.22+(.75-h)*.5-steep*.55); if(snd>.01){ gFlat(4.,p.xz/.7,cc,nn,rr,hh); c=mix(c,cc*.82,snd); dn=mix(dn,vec3(nn.x,0.,nn.y),snd); r=mix(r,.93,snd); por=mix(por,.9,snd); }
  #else
  float shl=0., snd=0., mud=0., grs=0.;
  #endif
  // ---- water: rain, spray, threads running down the rock, puddles with rings
  float wet=max(uGW.x*(.75+.5*mid),1.-smoothstep(splash*.5+.15,splash*1.3+.75,y)); 
  float th=0.; if(steep>.25&&wet>.25){ vec2 q=abs(n0.x)>abs(n0.z)?p.zy:p.xy; float a=gN(vec2(q.x*3.1+gN(q*vec2(1.3,.6))*1.6,q.y*.22)), b=gN(vec2(q.x*9.+2.,q.y*.5+uGW.w*.9)); th=smoothstep(.60,.80,a)*smoothstep(.25,.45,steep)*smoothstep(.25,.6,wet); film=th*(.55+.45*b); }
  wet=clamp(wet+(1.-h)*.35*uGW.x+th*.5,0.,1.); float pud=0.;
  #ifndef GROUND_ROCK
  pud=smoothstep(0.,.10,sp.b*(1.-snd)+(.80-h)*.35-(1.-uGW.z)*.82)*(1.-smoothstep(.02,.09,steep))*step(.02,sp.b);
  #endif
  for(int k=0;k<4;k++) if(uSpill[k].w>0.){ float s=uSpill[k].w*(1.-smoothstep(.62,1.,(length(p.xz-uSpill[k].xy)+(mid-.5)*.9)/uSpill[k].z)); wet=max(wet,s); pud=max(pud,smoothstep(.55,.9,s+(.8-h)*.6)*(1.-smoothstep(.05,.14,steep))*.9); }
  c*=mix(1.,mix(.72,.34,por),wet); r=mix(r,mix(.34,.20,1.-por),wet*.88); r=mix(r,.14,film); dn*=1.-.45*film; c*=1.-.25*film;
  c=mix(c,c*vec3(.46,.48,.47),pud); r=mix(r,.035,pud); vec3 dp=vec3(0.); if(pud>.01){ vec2 w=vec2(gN(p.xz*7.+uGW.w*.8)-gN(p.xz*7.+.15+uGW.w*.8),gN(p.xz*7.3-uGW.w*.7)-gN(p.xz*7.3+.15-uGW.w*.7))*.05; if(uGW.y>.02&&dist<22.) w+=gDrops(p.xz,uGW.w)*.28*min(1.,uGW.y*2.); dp=vec3(w.x,0.,w.y); } dn=mix(dn,dp-vec3(n0.x,0.,n0.z),pud);
  gAO=ao0*mix(mix(1.,h,.8),1.,pud); gRough=clamp(r,.03,1.); c*=mix(1.,smoothstep(.05,.62,cav+.12),.55*(1.-pud)); c+=c*smoothstep(.62,.95,cav)*.35*(1.-grs)*(1.-pud);
  float nk=1./(1.+dist*.012); gNrm=normalize(n0+(dn-n0*dot(dn,n0)*(1.-pud))*nk); diffuseColor.rgb=max(c,vec3(.006));
`;
export function groundMaterial({ rock = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ name: rock ? 'boulder' : 'ground', color: 0xffffff }); if (rock) m.defines = { ...m.defines, GROUND_ROCK: 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, GROUND_U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP,vWN; varying vec4 vGC; uniform float uDrop; ${rock ? '' : 'attribute vec4 gc;'}`)
      .replace('#include <project_vertex>', rock ? `vec4 wp0=modelMatrix*instanceMatrix*vec4(transformed,1.); vWP=wp0.xyz; vWN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal); vGC=vec4(mix(.35,1.,smoothstep(-.6,.5,position.y)),.5,0.,0.);\n#include <project_vertex>`
        : `vec4 wp0=modelMatrix*vec4(transformed,1.); vGC=gc; wp0.y-=uDrop*smoothstep(.35,1.,gc.a)*(1.-smoothstep(54.,54.8,wp0.x)); vWP=wp0.xyz; vWN=normalize(mat3(modelMatrix)*objectNormal); transformed.y-=uDrop*smoothstep(.35,1.,gc.a)*(1.-smoothstep(54.,54.8,wp0.x))/length(modelMatrix[1].xyz);\n#include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GROUND_GLSL).replace('#include <map_fragment>', MAIN)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=0.;').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gNrm,0.)).xyz);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=gAO; reflectedLight.indirectSpecular*=gAO*gAO; reflectedLight.directDiffuse*=mix(1.,gAO,.45); reflectedLight.directSpecular*=mix(1.,gAO,.6);');
  };
  m.customProgramCacheKey = () => 'ground7' + rock; return m;
}
