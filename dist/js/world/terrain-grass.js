import {
  sandMask
} from "../core/part-6NEKUZHE.js";
import {
  bareAt,
  coast,
  fbm,
  groundHeight,
  noise,
  pathDist
} from "../core/part-XLOGB446.js";
import {
  PLACES
} from "../core/part-QM752ERP.js";
import {
  makeRng
} from "../core/part-2SAEKNQP.js";
import "../core/part-M3WFDSJA.js";

// js/world/terrain-grass.js
import * as THREE from "three";
var CS = 3;
var SP = 102.4;
var CN = Math.ceil(SP / CS);
var TR = 256;
function tuft(blades, seg, seed) {
  const r = makeRng(seed), P = [], T = [], N = [], I = [];
  for (let b = 0; b < blades; b++) {
    const a = r() * 6.283, rad = Math.sqrt(r()) * 0.42, bx = Math.cos(a) * rad, bz = Math.sin(a) * rad, f = a + r.range(-0.9, 0.9), h = r.range(0.45, 1), lean = r.range(0.15, 0.75), w = r.range(0.011, 0.019) * (seg < 3 ? 1.9 : 1), fx = Math.cos(f), fz = Math.sin(f), o = P.length / 3;
    for (let k = 0; k <= seg; k++) {
      const t = k / seg, out = lean * t * t * h, y = h * (t - lean * 0.32 * t * t * t), ww = w * (1 - Math.pow(t, 1.6));
      const x = bx + fx * out, z = bz + fz * out;
      if (k < seg) {
        P.push(x - fz * ww, y, z + fx * ww, x + fz * ww, y, z - fx * ww);
        T.push(t, b / blades, t, b / blades);
        N.push(-fz * 0.55 - fx * 0.35 * t, 0.75, fx * 0.55 - fz * 0.35 * t, fz * 0.55 - fx * 0.35 * t, 0.75, -fx * 0.55 - fz * 0.35 * t);
      } else {
        P.push(x, y, z);
        T.push(1, b / blades);
        N.push(-fx * 0.4, 0.8, -fz * 0.4);
      }
    }
    for (let k = 0; k < seg - 1; k++) {
      const q2 = o + k * 2;
      I.push(q2, q2 + 1, q2 + 2, q2 + 2, q2 + 1, q2 + 3);
    }
    const q = o + (seg - 1) * 2;
    I.push(q, q + 1, q + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("tb", new THREE.Float32BufferAttribute(T, 2));
  g.setIndex(I);
  return g;
}
function createGrass(ctx) {
  const q = ctx.quality.grass ?? 0.6, rng = makeRng(2203), pts = [], st = 0.3;
  for (let z = -46; z < 42; z += st) for (let x = -50; x < 44; x += st) {
    const px = x + rng() * st, pz = z + rng() * st, k = rng(), s1 = rng(), s2 = rng(), d = coast(px, pz);
    if (d < 5.5) continue;
    const bare = bareAt(px, pz, d);
    if (bare > 0.62 || sandMask(px, pz) > 0.12) continue;
    const pd = pathDist(px, pz);
    if (pd < 1.15 + k * 0.7) continue;
    let near = 9;
    for (const n in PLACES) {
      const p = PLACES[n];
      if (p[3] && n !== "graves") near = Math.min(near, Math.hypot(px - p[0], pz - p[1]) - p[3]);
    }
    if (near < 0.2 + k * 1.1) continue;
    const thick = fbm(px * 0.35 + 9, pz * 0.35) + (1 - bare) * 0.25 - 0.22;
    if (k > thick * 1.5) continue;
    const h = groundHeight(px, pz), e = 0.25, sl = Math.hypot(groundHeight(px + e, pz) - h, groundHeight(px, pz + e) - h) / e;
    if (sl > 1) continue;
    const grave = Math.hypot(px - PLACES.graves[0], pz - PLACES.graves[1]) < 6.5;
    pts.push([px, h - 0.012, pz, s1 * 6.283, (0.1 + 0.26 * s2 * s2 + 0.12 * noise(px * 0.8, pz * 0.8)) * (grave ? 1.45 : 1) * (pd < 2.2 ? 0.7 : 1), rng(), fbm(px * 0.5, pz * 0.5 + 30), k]);
  }
  const cell = (p) => Math.floor((p[2] + SP / 2) / CS) * CN + Math.floor((p[0] + SP / 2) / CS);
  pts.sort((a, b) => cell(a) - cell(b) || a[7] - b[7]);
  const A = new Float32Array(pts.length * 8), start = new Int32Array(CN * CN + 1);
  pts.forEach((p, i) => {
    A.set(p, i * 8);
    start[cell(p) + 1]++;
  });
  for (let i = 1; i < start.length; i++) start[i] += start[i - 1];
  const tread = new Uint8Array(TR * TR), tTex = new THREE.DataTexture(tread, TR, TR, THREE.RedFormat);
  tTex.minFilter = tTex.magFilter = THREE.LinearFilter;
  tTex.unpackAlignment = 1;
  tTex.needsUpdate = true;
  const U = { uTread: { value: tTex }, uWv: { value: new THREE.Vector4() }, uGWet: { value: 0.3 }, uGT: { value: 0 }, uEye: { value: new THREE.Vector3() } }, parts = [];
  const mat = (far) => {
    const m = new THREE.MeshStandardMaterial({ name: "grass", side: THREE.DoubleSide, roughness: 0.6 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U, { uR: far ? { get value() {
        return rFar;
      } } : { get value() {
        return rNear;
      } } });
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
attribute vec2 tb; attribute vec4 iA,iB; uniform sampler2D uTread; uniform vec4 uWv; uniform float uGT,uR; uniform vec3 uEye; varying vec4 vG; float gn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(12.9,78.2)),dot(i+vec2(1,0),vec2(12.9,78.2)),dot(i+vec2(0,1),vec2(12.9,78.2)),dot(i+1.,vec2(12.9,78.2))))*4375.5); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }`).replace("#include <beginnormal_vertex>", `float gc0=cos(iA.w),gs0=sin(iA.w); mat3 GR=mat3(gc0,0.,gs0,0.,1.,0.,-gs0,0.,gc0); float q0=length(iA.xz-uEye.xz), fade=${far ? "smoothstep(uR,uR*.72,q0)*smoothstep(3.6,5.2,q0+iB.w)" : "1.-smoothstep(uR-1.6,uR,q0+iB.w)"}; float tr=texture2D(uTread,iA.xz/${SP.toFixed(1)}+.5).r; vec3 objectNormal=normalize(GR*normal+vec3(0.,.5,0.)); float hh=iB.x*mix(1.,.8+.2*iB.y,1.)*fade;`).replace("#include <begin_vertex>", `vec3 gp=GR*position; gp.y*=hh; gp.xz*=mix(.16,.30,iB.y)*(.4+.6*fade)+hh*.35; float t2=tb.x*tb.x; vec2 wd=uWv.xy; float g0=gn(iA.xz*.16-wd*uGT*.16*(3.+uWv.z)), g1=gn(iA.xz*.9-wd*uGT*2.2+tb.y*3.), fl=sin(uGT*(7.+iB.w*5.)+iB.w*40.+tb.y*9.); float push=uWv.z*(.25+.95*g0*uWv.w+.35*g1)*.052; push*=1.7*(1.+.14*fl); float bs=push/sqrt(1.+push*push); gp.xz+=wd*bs*mix(tb.x,t2,.6)*hh; gp.y*=mix(1.,max(.22,sqrt(1.-bs*bs*.95)),tb.x); vec2 td=vec2(cos(iB.w*6.28+tb.y*2.),sin(iB.w*6.28+tb.y*2.)); gp.xz+=td*tr*tb.x*hh*1.1; gp.y*=1.-.90*tr; vec3 transformed=iA.xyz+gp; vG=vec4(tb.x,iB.yz,iB.w);`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vG; uniform float uGWet; float gRr;").replace("#include <map_fragment>", `vec3 c=mix(vec3(.016,.022,.014),vec3(.034,.046,.030),vG.x); c=mix(c,mix(vec3(.036,.032,.026),vec3(.080,.073,.062),vG.x),smoothstep(.50,.72,vG.z+(vG.w-.5)*.45)); c*=.65+.7*vG.y; c*=mix(.45,1.,smoothstep(0.,.5,vG.x)); gRr=mix(.72,.30,uGWet); c=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*vec3(.97,1.,.93),.45); diffuseColor.rgb=c*mix(1.,.72,uGWet);`).replace("#include <roughnessmap_fragment>", "float roughnessFactor=gRr;").replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal*=faceDirection;").replace("#include <aomap_fragment>", "reflectedLight.indirectDiffuse*=.35+.65*vG.x; reflectedLight.directSpecular*=.55*vG.x;");
    };
    m.customProgramCacheKey = () => "grass4" + far;
    return m;
  };
  let rNear = 6, rFar = 14, capN = 900, capF = 2600;
  if (q < 0.4) {
    rNear = 4.5;
    rFar = 9;
    capN = 420;
    capF = 900;
  } else if (q > 0.8) {
    rNear = 7.5;
    rFar = 21;
    capN = 1400;
    capF = 5200;
  }
  for (const [far, geo, cap] of [[false, tuft(q < 0.4 ? 7 : 11, 4, 5), capN], [true, tuft(7, 2, 6), capF]]) {
    const g = new THREE.InstancedBufferGeometry();
    g.index = geo.index;
    for (const n of ["position", "normal", "tb"]) g.setAttribute(n, geo.attributes[n]);
    const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    a.setUsage(THREE.DynamicDrawUsage);
    b.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("iA", a);
    g.setAttribute("iB", b);
    g.instanceCount = 0;
    const m = new THREE.Mesh(g, mat(far));
    m.receiveShadow = true;
    m.name = "grass";
    m.visible = false;
    m.userData.tread = tread;
    ctx.scene.add(m);
    parts.push({ far, m, g, a, b, cap, key: 0, n: 0 });
  }
  let dirty = false, lastUp = 0;
  const list = new Int32Array(1200), ball = new THREE.Sphere(new THREE.Vector3(), 3.1), mid = new Float32Array(CN * CN);
  for (let c = 0; c < CN * CN; c++) {
    const n = start[c + 1] - start[c];
    if (n) mid[c] = A[(start[c] + (n >> 1)) * 8 + 1];
  }
  function fill(p, x, z, r0, r1, skip, fr) {
    let m = 0, h = 7;
    const cx = Math.floor((x + SP / 2) / CS), cz = Math.floor((z + SP / 2) / CS), R = Math.ceil(r1 / CS) + 1;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const u = cx + i, v = cz + j;
      if (u < 0 || v < 0 || u >= CN || v >= CN) continue;
      const c = v * CN + u;
      if (start[c + 1] === start[c]) continue;
      const px = (u + 0.5) * CS - SP / 2, pz = (v + 0.5) * CS - SP / 2, d = Math.hypot(px - x, pz - z);
      if (d > r1 + 2.2 || d < r0 - 3.5) continue;
      ball.center.set(px, mid[c] + 0.2, pz);
      if (!fr.intersectsSphere(ball)) continue;
      const q2 = c * 2 + (skip && d > r1 * 0.55 ? 1 : 0);
      list[m++] = q2;
      h = Math.imul(h, 31) + q2 | 0;
    }
    if (h === p.key) return p.n;
    p.key = h;
    let n = 0;
    const a = p.a.array, b = p.b.array;
    for (let k = 0; k < m; k++) {
      const c = list[k] >> 1, s0 = start[c], e1 = s0 + Math.ceil((start[c + 1] - s0) * (list[k] & 1 ? 0.5 : 1));
      for (let s = s0; s < e1 && n < p.cap; s++, n++) {
        const o = s * 8, w = n * 4;
        a[w] = A[o];
        a[w + 1] = A[o + 1];
        a[w + 2] = A[o + 2];
        a[w + 3] = A[o + 3];
        b[w] = A[o + 4];
        b[w + 1] = A[o + 5];
        b[w + 2] = A[o + 6];
        b[w + 3] = A[o + 7];
      }
    }
    p.g.instanceCount = p.n = n;
    p.a.needsUpdate = p.b.needsUpdate = true;
    return n;
  }
  for (const p of parts) p.m.intersectsFrustum = (f) => !f.cast && fill(p, kx, kz, p.far ? rNear - 2 : 0, p.far ? rFar : rNear, p.far, f) > 0;
  let kx = 1e9, kz = 1e9;
  return {
    total: pts.length,
    parts,
    tread,
    trample(x, z, r = 0.32, k = 150) {
      const s = SP / TR, i0 = Math.floor((x - r + SP / 2) / s - 0.5), i1 = Math.ceil((x + r + SP / 2) / s), j0 = Math.floor((z - r + SP / 2) / s - 0.5), j1 = Math.ceil((z + r + SP / 2) / s);
      for (let j = Math.max(0, j0); j <= Math.min(TR - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(TR - 1, i1); i++) {
        const d = Math.hypot((i + 0.5) * s - SP / 2 - x, (j + 0.5) * s - SP / 2 - z), v = k * Math.max(0, 1 - d / (r + s * 0.7)), o = j * TR + i;
        if (v > 2) {
          tread[o] = Math.min(255, tread[o] + v);
          dirty = true;
        }
      }
    },
    reset() {
      tread.fill(0);
      dirty = true;
    },
    update(e, show) {
      for (const p of parts) p.m.visible = show;
      if (!show) return;
      U.uEye.value.copy(e);
      const W = ctx.state.weather, t = ctx.time.now;
      U.uWv.value.set(Math.sin(W.windDir), -Math.cos(W.windDir), W.wind, 1 + (W.gust || 0));
      U.uGT.value = t % 3600;
      U.uGWet.value = W.wet;
      if (dirty && t - lastUp > 0.2 || t < lastUp) {
        lastUp = t;
        dirty = false;
        tTex.needsUpdate = true;
      }
      if (Math.abs(e.x - kx) > 1 || Math.abs(e.z - kz) > 1) {
        kx = e.x;
        kz = e.z;
      }
    }
  };
}
export {
  createGrass
};
