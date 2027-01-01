import {
  SAND_GLSL
} from "../core/part-SVML4JG4.js";
import {
  X0,
  Z0
} from "../core/part-AVXQ7LEO.js";
import "../core/part-AQ43Q4D7.js";
import "../core/part-3VW7GPAU.js";
import {
  beachAt,
  coast,
  noise
} from "../core/part-XLOGB446.js";
import "../core/part-QM752ERP.js";
import {
  makeRng
} from "../core/part-2SAEKNQP.js";
import "../core/part-M3WFDSJA.js";

// js/env/sand-debris.js
import * as THREE from "three";
var CS = 2;
var CX = 15;
var CZ = 17;
function pebbleGeo(far) {
  const g = new THREE.OctahedronGeometry(1, far ? 0 : 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (noise(x * 1.3 + 5 + y, z * 1.3 - y) - 0.5) * 0.5;
    p.setXYZ(i, x * k, y * k * 0.58, z * k * 0.8);
  }
  return smooth(g);
}
function smooth(g) {
  const p = g.attributes.position, m = /* @__PURE__ */ new Map(), idx = [], P = [];
  for (let i = 0; i < p.count; i++) {
    const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(4)).join();
    if (!m.has(k)) {
      m.set(k, P.length / 3);
      P.push(p.getX(i), p.getY(i), p.getZ(i));
    }
    idx.push(m.get(k));
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  o.setIndex(idx);
  o.computeVertexNormals();
  return o;
}
function shellGeo(far) {
  const P = [], I = [], A = far ? 6 : 9, R = far ? 2 : 4;
  for (let j = 0; j <= R; j++) for (let i = 0; i <= A; i++) {
    const a = i / A * Math.PI * 2, r = j / R, t = Math.cos(a) * 0.5 + 0.5, w = 0.24 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.62))), 0.7);
    P.push(Math.sign(Math.sin(a)) * Math.min(w, Math.abs(Math.sin(a)) * 0.3 + w * 0.5) * r, Math.sqrt(Math.max(0, 1 - r * r)) * 0.17 + 4e-3, (t - 0.5) * r + (1 - r) * 0.05);
  }
  for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) {
    const a = j * (A + 1) + i, b = a + A + 1;
    I.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
function weedGeo(far) {
  const r = makeRng(91), P = [], N = [], I = [], flow = (x, z) => 1.5 * Math.sin(x * 3.1 + 1.1 * Math.sin(z * 5)) + 0.9 * Math.sin(x * 7.3 + z * 4.1 + 1) - 0.5;
  for (let s = 0; s < (far ? 15 : 36); s++) {
    const over = s % 9 === 4;
    let x = -0.45 + r() * r() * 0.55, z = r.range(-0.09, 0.09), y = 2e-3 + s * 9e-4;
    if (far) y *= 2.4;
    const L = over ? r.range(0.2, 0.5) : r.range(0.35, 1), wide = r.chance(0.34), w0 = (wide ? r.range(0.013, 0.021) : r.range(35e-4, 7e-3)) * (far ? 2 : 1), S = far ? 4 : wide ? 7 : 8, of = r.range(-0.24, 0.24) + (over ? r.range(-1, 1) : 0), ph = r() * 6, curl = r.chance(0.12) ? r.range(-3, 3) : 0;
    const o = P.length / 3;
    for (let k = 0; k <= S; k++) {
      const t = k / S, a = flow(x, z) * (0.35 + 0.8 * t) + of + curl * t * t, w = w0 * (1 - t * t * 0.75) * (wide ? 0.75 + 0.35 * Math.sin(t * 15 + ph) : 1), hx = Math.cos(a), hz = Math.sin(a), up = y + Math.max(0, Math.sin(t * 6 + ph)) * 5e-3;
      P.push(x - hz * w, up, z + hx * w, x + hz * w, up + w * 0.3, z - hx * w);
      N.push(-hz * 0.5, 0.85, hx * 0.5, hz * 0.6, 0.8, -hx * 0.6);
      x += hx * L / S;
      z += hz * L / S;
    }
    for (let k = 0; k < S; k++) {
      const q = o + k * 2;
      I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setIndex(I);
  return g;
}
var wrack = (z, i) => 1.15 * i + 1.7 + (noise(z * 0.9 + i * 9, 2) - 0.5) * 1.3;
function createDebris(ctx, U, sw) {
  const rng = makeRng(4107), kinds = [], spots = { pebble: [], shell: [], weed: [] };
  let late = 0;
  const xOf = (d, z) => {
    let x = 46.5;
    while (x > X0 + 1 && coast(x, z) < d) x -= 0.12;
    return x;
  };
  const put = (k, x, z, size, loose) => {
    if (x > X0 + 0.5 && beachAt(x, z) > 0.75) spots[k].push([x, z, size, k === "weed" ? rng.chance(0.7) ? 1.5708 + (rng() - 0.5) * 1.3 : rng() * 6.283 : rng() * 6.283, rng(), rng(), loose, rng(), late]);
  };
  for (let n = 0; n < 420; n++) {
    const z = rng.range(-3, 25), line = rng.chance(0.62), d = line ? wrack(z, rng.int(0, 2)) - 0.6 + rng.range(-0.25, 0.25) : rng.range(-2.2, 12.5), x = xOf(d, z), m = rng.int(3, 15), sp = rng.range(0.1, 0.55);
    for (let i = 0; i < m; i++) {
      const q = rng();
      put("pebble", x + (rng() - 0.5) * sp, z + (rng() - 0.5) * sp * 2.4, 4e-3 + q * q * q * 0.03, d < 3.4 && q < 0.8 ? rng() : 0);
    }
  }
  for (let n = 0; n < 520; n++) {
    const z = rng.range(-3, 25), d = rng.chance(0.7) ? wrack(z, rng.int(0, 2)) - 0.6 + rng.range(-0.12, 0.12) : rng.range(-1, 11);
    put("shell", xOf(d, z), z, rng.range(0.022, 0.062), d < 2.6 ? rng() * 0.8 : 0);
  }
  for (let n = 0; n < 250; n++) {
    const z = rng.range(-3, 25), d = rng.chance(0.8) ? wrack(z, rng.int(0, 2)) - 0.6 + rng.range(-0.15, 0.15) : rng.range(-1.5, 6);
    put("weed", xOf(d, z), z, rng.range(0.28, 0.8), d < 2.4 ? rng() * 0.5 : 0);
  }
  late = 1;
  for (let n = 0; n < 230; n++) {
    const z = rng.range(-3, 25), heap = 0.5 + 0.5 * Math.sin(z * 0.9 + 2 * Math.sin(z * 0.37));
    if (rng() > 0.25 + heap) continue;
    put("weed", xOf(3.5 + rng.range(-0.35, 0.35) + 0.5 * heap, z), z, rng.range(0.45, 1.15), 0);
    if (rng.chance(0.5)) put("shell", xOf(3.6 + rng.range(-0.3, 0.3), z), z, rng.range(0.03, 0.07), 0);
  }
  late = 0;
  const mat = (kind) => {
    const m = new THREE.MeshStandardMaterial({ name: "sand " + kind, side: kind === "pebble" ? THREE.FrontSide : THREE.DoubleSide, roughness: 0.6 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U, sw.SWASH_UNIFORMS);
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
${sw.SWASH_GLSL}${SAND_GLSL}
attribute vec4 iA,iB; uniform float uRainW; varying vec3 vL; varying vec4 vI;`).replace("#include <beginnormal_vertex>", `float cy=cos(iA.w),sy=sin(iA.w); mat3 R=mat3(cy,0.,sy,0.,1.,0.,-sy,0.,cy); vec2 c0=iA.xy; float cd=sBase(c0).y, e=swash(c0.y), cv=smoothstep(0.,1.3,e-cd), sh=iB.z*cv*.5; c0.x-=sh; c0.y+=sin(iB.w*40.)*sh*.3;
${kind === "pebble" ? "float ra=sh/iA.z; mat3 Q=mat3(cos(ra),sin(ra),0.,-sin(ra),cos(ra),0.,0.,0.,1.); R=Q*R;" : kind === "shell" ? "float tl=(iB.y-.5)*.7; if(iB.w>.72) tl+=3.0; R=R*mat3(cos(tl),sin(tl),0.,-sin(tl),cos(tl),0.,0.,0.,1.);" : ""}
  vec3 objectNormal=R*normal; vL=position; vI=vec4(iB.xy,max(step(cd,e),max(uRainW,sCoarse(c0).y)),iB.w);`).replace("#include <begin_vertex>", `vec3 lp=R*position*iA.z; vec2 wp=c0+lp.xz; ${kind === "weed" ? "wp+=vec2(-1.,0.)*cv*length(position.xz)*.16*sin(swash(c0.y+.3)*6.); float gy=sBase(wp).x+sAt(wp).x; lp.y=position.y*.7+cv*.012;" : `float gy=sBase(c0).x+sAt(c0).x; lp.y+=iA.z*${kind === "pebble" ? "(.22-iB.y*.35)" : ".02"};`} vec3 transformed=vec3(wp.x,gy+lp.y,wp.y);`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vL; varying vec4 vI; float gR=.6; float pN(vec3 p){ return fract(sin(dot(floor(p),vec3(12.9,78.2,37.7)))*43758.5); }").replace("#include <map_fragment>", kind === "pebble" ? "vec3 c=vI.x<.5?mix(vec3(.055,.058,.06),vec3(.13,.125,.118),vI.y):vI.x<.72?mix(vec3(.10,.065,.045),vec3(.15,.11,.085),vI.y):vI.x<.9?vec3(.035,.037,.042):vec3(.30,.29,.27); c*=.82+.3*pN(vL*19.)*(.4+.6*pN(vL*7.)); c*=mix(1.15,.5,vI.z); gR=mix(.8,.24,vI.z); diffuseColor.rgb=c;" : kind === "shell" ? "vec3 c=gl_FrontFacing?mix(vec3(.016,.019,.028),vec3(.05,.05,.062),vI.y*.6+.3*sin(length(vL.xz)*46.)*.5+.15):vec3(.24,.25,.27); if(vI.x>.68) c=mix(vec3(.24,.22,.19),vec3(.34,.32,.29),vI.y)*(.8+.2*sin(vL.x*90.)); gR=mix(.5,.2,vI.z); diffuseColor.rgb=c*mix(1.,.72,vI.z);" : "vec3 c=mix(vec3(.034,.035,.019),vec3(.062,.038,.021),vI.x); c*=.6+.8*pN(vL*vec3(33.,9.,33.)); c=mix(c,vec3(.029,.034,.024),step(.7,vI.y)); gR=mix(.42,.16,vI.z); diffuseColor.rgb=c*mix(.55,.34,vI.z);").replace("#include <roughnessmap_fragment>", "float roughnessFactor=gR;");
      if (kind === "weed") s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal*=faceDirection;");
    };
    m.customProgramCacheKey = () => "sanddebris4" + kind;
    return m;
  };
  for (const [kind, geos, caps] of [["pebble", [pebbleGeo(), pebbleGeo(true)], [240, 760]], ["shell", [shellGeo(), shellGeo(true)], [50, 230]], ["weed", [weedGeo(), weedGeo(true)], [18, 150]]]) {
    const L = spots[kind], cell = (s) => Math.min(CZ - 1, Math.max(0, Math.floor((s[1] - Z0) / CS))) * CX + Math.min(CX - 1, Math.max(0, Math.floor((s[0] - X0) / CS)));
    L.sort((a, b) => cell(a) - cell(b));
    const A = new Float32Array(L.length * 8), storm = new Uint8Array(L.length), start = new Int32Array(CX * CZ + 1);
    L.forEach((s, i) => {
      storm[i] = s.pop();
      A.set(s, i * 8);
      start[cell(s) + 1]++;
    });
    for (let i = 1; i < start.length; i++) start[i] += start[i - 1];
    const parts = [], ma = mat(kind);
    for (let f = 0; f < 2; f++) {
      const geo = geos[f], cap = caps[f], g = new THREE.InstancedBufferGeometry();
      g.index = geo.index;
      g.setAttribute("position", geo.attributes.position);
      g.setAttribute("normal", geo.attributes.normal);
      const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
      a.setUsage(THREE.DynamicDrawUsage);
      b.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute("iA", a);
      g.setAttribute("iB", b);
      g.instanceCount = 0;
      const mesh = new THREE.Mesh(g, ma);
      mesh.frustumCulled = false;
      mesh.receiveShadow = true;
      mesh.name = "sand " + kind;
      mesh.visible = false;
      ctx.scene.add(mesh);
      parts.push({ mesh, a, b, cap, g, n: 0 });
    }
    kinds.push({ kind, A, start, parts, storm });
  }
  let last = -1, after = false;
  return {
    get storm() {
      return after;
    },
    set storm(on) {
      if (on !== after) {
        after = on;
        last = -1;
      }
    },
    kinds,
    counts: () => kinds.map((k) => k.parts.map((p) => p.n)),
    update(x, z, r) {
      const cx = Math.floor((x - X0) / CS), cz = Math.floor((z - Z0) / CS), key = cx * 1e3 + cz + r * 1e6;
      if (key === last) return;
      last = key;
      const q = Math.ceil(r / CS), few = ctx.quality.name === "low" ? 0.4 : 1;
      for (const k of kinds) {
        const [p0, p1] = k.parts, far = p1.cap * few | 0, near = p0.cap * (few < 1 ? 0.6 : 1) | 0;
        p0.n = p1.n = 0;
        for (let rr = 0; rr <= q && p1.n < far; rr++) for (let j = -rr; j <= rr; j++) for (let i = -rr; i <= rr; i++) {
          if (Math.max(Math.abs(i), Math.abs(j)) !== rr) continue;
          const a = cx + i, b = cz + j;
          if (a < 0 || b < 0 || a >= CX || b >= CZ) continue;
          const c = b * CX + a;
          for (let s = k.start[c]; s < k.start[c + 1] && p1.n < far; s++) {
            if (k.storm[s] && !after) continue;
            const p = rr < 2 && p0.n < near ? p0 : p1, n = p.n++;
            for (let e = 0; e < 4; e++) {
              p.a.array[n * 4 + e] = k.A[s * 8 + e];
              p.b.array[n * 4 + e] = k.A[s * 8 + 4 + e];
            }
          }
        }
        for (const p of k.parts) {
          p.g.instanceCount = p.n;
          p.mesh.visible = p.n > 0;
          p.a.needsUpdate = p.b.needsUpdate = true;
        }
      }
    },
    hide() {
      for (const k of kinds) for (const p of k.parts) p.mesh.visible = false;
      last = -1;
    }
  };
}
export {
  createDebris
};
