// js/env/sky-glsl.js
import * as THREE from "three";
var v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) });
var SKY_UNIFORMS = {
  uSkyZen: v3(45e-4, 95e-4, 0.0125),
  uSkyHor: v3(0.01, 0.0185, 0.02),
  uSkyAmb: v3(0.02, 0.035, 0.04),
  uMoonDir: v3(0.3, 0.7, -0.5),
  uMoonCol: v3(0.2, 0.25, 0.28),
  uSunDir: v3(0.8, -0.1, 0.4),
  uSunCol: v3(),
  uFlash: { value: new THREE.Vector4(0, 0.2, -1, 0) }
};
var SKY_GLSL = (
  /* glsl */
  `
#ifndef SKY_DEF
#define SKY_DEF
uniform vec3 uSkyZen, uSkyHor, uSkyAmb, uMoonDir, uMoonCol, uSunDir, uSunCol; uniform vec4 uFlash;
// Clear air, moon haze, dawn and the sheet of a lightning flash. No clouds, no stars.
vec3 skyBase(vec3 d){
  float y=max(d.y,0.); vec3 c=mix(uSkyHor,uSkyZen,pow(y,.45));
  float m=max(dot(d,uMoonDir),0.); c+=uMoonCol*(.012*pow(m,5.)+.03*pow(m,40.));
  vec3 f=normalize(vec3(d.x,y*.5,d.z)), s=normalize(vec3(uSunDir.x,max(uSunDir.y,0.)*.5,uSunDir.z)); float g=max(dot(f,s),0.);
  c+=uSunCol*(.55*pow(g,4.)*exp(-y*3.2)+.9*pow(g,26.)*exp(-y*5.)+.10*exp(-y*6.));
  c+=vec3(.62,.72,.9)*uFlash.w*(.10+.9*pow(max(dot(d,uFlash.xyz),0.),3.));
  return c; }
#endif
`
);
var DOME_VERT = (
  /* glsl */
  `varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`
);
var DOME_FRAG = (
  /* glsl */
  `
${SKY_GLSL}
varying vec3 vDir; uniform sampler2D uCloudTex; uniform vec4 uCloud, uDrift; uniform vec3 uCloudLit, uCloudDark; uniform mat3 uStarRot; uniform vec2 uStars; uniform float uLid;
vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
// Stars sit in the cells of a grid on the six faces of a cube. px = one pixel, in radians.
float stars(vec3 d,float S,float px,float alt){
  vec3 a=abs(d); vec2 u; float f; if(a.x>=a.y&&a.x>=a.z){ u=d.yz/a.x; f=d.x>0.?1.:2.; } else if(a.y>=a.z){ u=d.xz/a.y; f=d.y>0.?3.:4.; } else { u=d.xy/a.z; f=d.z>0.?5.:6.; }
  vec2 g=u*S, c=floor(g); vec3 h=h3(vec3(c,f*17.3)); if(h.x>.3) return 0.; vec3 k=h3(vec3(c+91.7,f)); vec2 q=(g-c-.2-.6*k.xy)/S; float mag=pow(h.y,9.), r=max(.0005,px*.5); // few bright, many faint
  return exp(-dot(q,q)/(r*r))*(.03+mag)*min(1.,.0014*.0014/(r*r)+.08)*(1.-.45*exp(-alt*3.)*(.5+.5*sin(uStars.y*(5.+h.z*9.)+k.z*40.))); }
// n: cloud thickness 0..1 at a direction
float cloudAt(vec2 u){ vec2 a=texture2D(uCloudTex,u+uDrift.xy).xy, b=texture2D(uCloudTex,u*3.37+uDrift.zw).xy; float n=a.x*.72+b.x*.2+b.y*.12-.02; return smoothstep(uCloud.x,uCloud.x+uCloud.y,n); }
void main(){
  vec3 d=normalize(vDir); float px=length(fwidth(d)); vec3 c=skyBase(d); float up=max(d.y,0.), sun=max(dot(d,uSunDir),0.);
  float cl=0.; vec3 cc=vec3(0.);
  if(d.y>.004){
    vec2 u=d.xz/(d.y+.11)*.17; float n=cloudAt(u), m=max(dot(d,uMoonDir),0.);
    vec2 t=(uMoonDir.xz/(uMoonDir.y+.11)*.17-u); t*=.03/(length(t)+.05); float n2=cloudAt(u+t);
    vec2 ts=normalize(uSunDir.xz+1e-4)*.03; float ns=cloudAt(u+ts);
    float thin=exp(-n*2.4), lit=exp(-n2*2.1)*(.35+.9*pow(m,6.)+3.*pow(m,90.))*(.35+thin);
    cc=uCloudDark*(1.15-.6*n)+uCloudLit*lit*.5;
    cc+=uSunCol*(exp(-ns*1.8)*(.35+1.1*pow(sun,5.))*(1.-.5*n))*(.25+.75*exp(-up*2.2));
    float in1=.35+.9*texture2D(uCloudTex,u*1.7+uDrift.wz*1.3).x; in1*=in1;
    cc+=vec3(.66,.74,.95)*uFlash.w*in1*(.14+1.5*pow(max(dot(d,uFlash.xyz),0.),5.));
    cl=(1.-exp(-n*3.6-uCloud.z))*smoothstep(.004,.12,d.y)*uCloud.w; }
#ifndef SKY_ENV
  if(d.y>0.){
    float open=(1.-cl)*(1.-cl), ext=exp(-.16/(d.y+.05));
    if(uStars.x*open>.01){ vec3 s=uStarRot*d; float v=stars(s,34.,px,d.y)*1.6+.5*stars(s.yzx,83.,px,d.y); c+=vec3(.78,.9,1.)*v*uStars.x*ext*.34;
      float b0=dot(s,vec3(.36,.48,.8))*3.2, band=exp(-b0*b0); c+=vec3(.0016,.0023,.0026)*band*uStars.x*ext*texture2D(uCloudTex,s.xy*.9).x; }
    float a=length(cross(d,uMoonDir)), R=.0066; if(dot(d,uMoonDir)>0.&&a<R*1.6){
      vec3 rt=normalize(cross(vec3(0.,1.,0.),uMoonDir)), uu=cross(uMoonDir,rt); vec2 q=vec2(dot(d,rt),dot(d,uu))/R; float e=smoothstep(1.,1.-max(px/R,.03)*1.5,length(q)); if(uLid>0.) e*=smoothstep(0.,.12,sqrt(max(0.,1.-q.x*q.x))*(1.-uLid)*1.15-abs(q.y+.25*uLid)); // night 3: it has a lid
      float mar=texture2D(uCloudTex,q*.085+vec2(.31,.62)).x*.7+texture2D(uCloudTex,q*.21+.17).y*.3, term=smoothstep(-1.02,-.72,q.x+q.y*.3+sqrt(max(0.,1.-q.y*q.y))*.05);
      c=mix(c,c*.3+vec3(.86,.94,1.)*(.3+.75*smoothstep(.75,.25,mar))*ext*term*uMoonCol.g*9.,e); } }
#endif
  c=mix(c,cc,cl);
#ifdef SKY_ENV
  if(d.y<0.) c=mix(c*.55,uSkyHor*.22,smoothstep(0.,-.25,d.y));
#endif
  gl_FragColor=vec4(max(c,0.),1.);
}`
);
var CN = 256;
function cloudNoise(rng) {
  const R = new Float32Array(CN * CN), B = new Float32Array(CN * CN), g = (n) => {
    const a = new Float32Array(n * n);
    for (let i = 0; i < a.length; i++) a[i] = rng();
    return a;
  };
  const add = (D, n, amp, ridge) => {
    const a = g(n), s = n / CN;
    for (let y = 0; y < CN; y++) {
      const v = y * s, j = v | 0, f = v - j, fv = f * f * f * (f * (f * 6 - 15) + 10), r0 = j % n * n, r1 = (j + 1) % n * n;
      for (let x = 0; x < CN; x++) {
        const u = x * s, i = u | 0, e = u - i, fu = e * e * e * (e * (e * 6 - 15) + 10), i1 = (i + 1) % n;
        let q = (a[r0 + i] * (1 - fu) + a[r0 + i1] * fu) * (1 - fv) + (a[r1 + i] * (1 - fu) + a[r1 + i1] * fu) * fv;
        if (ridge) q = 1 - Math.abs(q * 2 - 1);
        D[y * CN + x] += q * amp;
      }
    }
  };
  for (const [n, a] of [[4, 1], [8, 0.55], [16, 0.3], [32, 0.17], [64, 0.09], [128, 0.045]]) add(R, n, a, false);
  for (const [n, a] of [[8, 1], [16, 0.6], [32, 0.36], [64, 0.2], [128, 0.12]]) add(B, n, a, true);
  const even = (D) => {
    const o = Array.from(D.keys()).sort((a, b) => D[a] - D[b]);
    for (let i = 0; i < o.length; i++) D[o[i]] = i / (o.length - 1);
  };
  even(R);
  even(B);
  const h = new Uint16Array(CN * CN * 2);
  for (let i = 0; i < R.length; i++) {
    h[i * 2] = THREE.DataUtils.toHalfFloat(R[i]);
    h[i * 2 + 1] = THREE.DataUtils.toHalfFloat(B[i]);
  }
  const t = new THREE.DataTexture(h, CN, CN, THREE.RGFormat, THREE.HalfFloatType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  const at = (D, u, v) => {
    u = (u - Math.floor(u)) * CN - 0.5;
    v = (v - Math.floor(v)) * CN - 0.5;
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, w = CN - 1, i0 = i & w, i1 = i + 1 & w, j0 = (j & w) * CN, j1 = (j + 1 & w) * CN;
    return (D[j0 + i0] * (1 - a) + D[j0 + i1] * a) * (1 - b) + (D[j1 + i0] * (1 - a) + D[j1 + i1] * a) * b;
  };
  return { tex: t, R: (u, v) => at(R, u, v), B: (u, v) => at(B, u, v) };
}

export {
  SKY_UNIFORMS,
  SKY_GLSL,
  DOME_VERT,
  DOME_FRAG,
  cloudNoise
};
