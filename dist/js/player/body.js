import {
  basis,
  handTurn,
  makeRig
} from "../core/part-UVDHH6Z3.js";
import "../core/part-M3WFDSJA.js";

// js/player/body.js
import * as THREE5 from "three";

// js/player/body_items.js
import * as THREE2 from "three";

// js/player/body_more.js
import * as THREE from "three";
function createMore(ctx) {
  const P = ctx.state.player, wet = { value: 0.3 }, worn = { value: 1 }, swing = { value: new THREE.Vector3() }, v = new THREE.Vector3(), own = [], skin = [];
  let bones = null, dripT = 1, seed = 9, rail = null, aged = null, n = 0;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const M = {
    wet,
    get aged() {
      return aged;
    },
    dress(human) {
      const made = /* @__PURE__ */ new Map();
      bones = human.bones;
      for (const o of own) o.dispose();
      own.length = skin.length = 0;
      for (const m of human.skinned || []) {
        const a = m.material;
        if (!a || !/^(oilskin|cloth|skin)$/.test(a.name)) continue;
        let b = made.get(a);
        if (a.name === "oilskin") cuffs(m);
        if (!b) {
          b = a.clone();
          const coat = a.name === "oilskin", was = a.onBeforeCompile, key = a.customProgramCacheKey();
          b.onBeforeCompile = (s, r) => {
            was.call(a, s, r);
            s.uniforms.uWet = wet;
            if (a.name === "cloth") s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed -= normalize( normal ) * .034 * smoothstep( .16, .02, position.y );");
            if (!coat) return;
            s.uniforms.uSwing = swing;
            s.uniforms.uWorn = worn;
            s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uWorn; varying float vCoat;").replace("#include <roughnessmap_fragment>", "float cOff = ( 1. - uWorn ) * vCoat; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .030, .035, .044 ) * ( .35 + 2. * dot( diffuseColor.rgb, vec3( .333 ) ) ), cOff );\n#include <roughnessmap_fragment>").replace("#include <metalnessmap_fragment>", "roughnessFactor = mix( mix( min( 1., roughnessFactor * 1.5 + .15 ), roughnessFactor * .82, uWet ), 1., cOff ); hFilm *= 1. - .8 * cOff;\n#include <metalnessmap_fragment>");
            s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform vec3 uSwing; varying float vCoat;").replace("#include <begin_vertex>", `#include <begin_vertex>
              vCoat = step( -.42, position.y ); { float k = smoothstep( .0, -.39, position.y ) * vCoat; transformed.xz += uSwing.xy * k + normalize( position.xz + 1e-4 ) * .014 * smoothstep( .05, -.12, position.y ) * vCoat; transformed.z += uSwing.z * k * sin( position.x * 17. + uSwing.x * 40. ); }`);
          };
          b.customProgramCacheKey = () => key + (coat ? "-swing" : "-own");
          made.set(a, b);
          own.push(b);
          if (a.name === "skin") skin.push([b, b.color.clone()]);
        }
        m.material = b;
      }
    },
    sway(x, z, ripple) {
      swing.value.set(x, z, ripple);
    },
    frame(dt, yaw) {
      worn.value += ((P.coat ? 1 : 0) - worn.value) * (dt > 0 ? Math.min(1, dt * 9) : 1);
      wet.value += (0.12 + 0.88 * Math.min(1, P.wet * 1.15) - wet.value) * Math.min(1, dt * 1.5);
      if (aged !== null) {
        if (!ctx.camHold) M.age(null);
        else {
          const b = ctx.state.lamp.beam;
          b.locked = true;
          b.yaw = yaw + 1.4 + ctx.time.now * 0.45 % 3.5;
        }
      }
      if (!P.coat || P.wet < 0.22 || P.inWater > 0.5 || P.caught > 0) return;
      dripT -= dt;
      if (dripT > 0) return;
      dripT = (0.16 + 0.9 * (1 - P.wet)) * (0.5 + rnd());
      const a = rnd() * 6.283, c = Math.cos(yaw), s = Math.sin(yaw), x = Math.cos(a) * 0.21, z = Math.sin(a) * 0.17;
      v.set(P.x + x * c - z * s, P.y + 0.57, P.z + x * s + z * c);
      ctx.sys.particles?.burst?.("drip", v, { n: 1, spread: 0.02, y: -0.2 });
      if (P.room !== "outside" && ++n % 3 === 0) ctx.sys.audio?.play?.("drip", { pos: v.setY(P.y), gain: 0.16, ref: 1.2 });
    },
    age(k) {
      if (aged === null && k !== null) P.flash = false;
      aged = k;
      const q = k ?? 0;
      if (!bones) return;
      for (const s of ["L", "R"]) {
        const t = 1 - 0.24 * q;
        bones["hand" + s]?.scale.set(t, 1 - 0.03 * q, t);
        bones["fore" + s] && bones["twist" + s]?.scale.set(1 - 0.2 * q, 1, 1 - 0.2 * q);
      }
      for (const [m, c] of skin) m.color.copy(c).lerp(PALE, q * 0.6);
      if (k === null && rail) {
        rail.removeFromParent();
        rail = null;
      }
    },
    rail(eye, yaw) {
      if (!rail) {
        rail = new THREE.Group();
        const m = new THREE.MeshStandardMaterial({ color: 2894373, metalness: 0.75, roughness: 0.5 }), bar = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 2.6, 14).rotateZ(Math.PI / 2), m);
        rail.add(bar);
        for (const x of [-0.95, 0.95]) {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 1.1, 8).translate(x, -0.55, 0), m);
          rail.add(p);
        }
        rail.traverse((o) => {
          o.castShadow = o.receiveShadow = true;
        });
        ctx.scene.add(rail);
      }
      rail.position.set(eye.x + Math.sin(yaw) * 0.5, eye.y - 0.4, eye.z - Math.cos(yaw) * 0.5);
      rail.rotation.y = -yaw;
      return rail.position;
    }
  };
  return M;
}
function cuffs(m) {
  const g = m.geometry, p = g.attributes.position, si = g.attributes.skinIndex, v = new THREE.Vector3(), q = new THREE.Matrix4();
  if (g.userData.cuffs || !p || !si) return;
  g.userData.cuffs = true;
  for (const s of ["L", "R"]) {
    const B = m.skeleton.bones, i = B.findIndex((b) => b.name === "fore" + s), h = B.find((b) => b.name === "hand" + s);
    if (i < 0 || !h) continue;
    const M = q.copy(m.skeleton.boneInverses[i]).multiply(m.bindMatrix), back = M.clone().invert(), ys = [];
    for (let n = 0; n < p.count; n++) if (new RegExp("^(fore|twist|hand)" + s + "$").test(B[si.getX(n)].name)) ys.push([n, v.fromBufferAttribute(p, n).applyMatrix4(M).y]);
    ys.sort((a, b) => a[1] - b[1]);
    const hem = ys[Math.min(12, ys.length - 1)]?.[1];
    for (const [n, y] of ys) {
      if (y > hem - 6e-3) break;
      v.fromBufferAttribute(p, n).applyMatrix4(M);
      v.y = hem;
      v.applyMatrix4(back);
      p.setXYZ(n, v.x, v.y, v.z);
    }
  }
  p.needsUpdate = true;
}
var PALE = new THREE.Color(0.95, 0.98, 1.02);
function makeBell() {
  const g = new THREE.Group(), pts = [[6e-3, 0], [0.02, 2e-3], [0.031, 0.01], [0.036, 0.024], [0.039, 0.045], [0.045, 0.064], [0.056, 0.08], [0.066, 0.088], [0.067, 0.092], [0.058, 0.09], [0.04, 0.066], [0.033, 0.04], [0.028, 0.02], [4e-3, 0.01]].map((p) => new THREE.Vector2(p[0], p[1] + 0.062));
  const brass = new THREE.MeshStandardMaterial({ color: 9071148, metalness: 0.92, roughness: 0.38, side: THREE.DoubleSide }), wood = new THREE.MeshStandardMaterial({ color: 2168077, roughness: 0.6 });
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 28), brass), new THREE.Mesh(new THREE.LatheGeometry([[1e-3, -0.066], [0.013, -0.062], [0.017, -0.048], [0.013, -0.024], [0.016, 0.01], [0.014, 0.04], [9e-3, 0.058], [8e-3, 0.066]].map((p) => new THREE.Vector2(...p)), 16), wood), new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8).translate(0, 0.146, 0), brass));
  g.traverse((o) => {
    o.castShadow = true;
  });
  return g;
}

// js/player/body_items.js
var H = (at, rod, palm, beta, curl, o) => ({ at, rod, palm, beta, curl, ...o });
var G1 = [0.8, 0.86, 0.9, 0.92, 0.94];
var GUN = [0.6, 0.42, 0.84, 0.88, 0.9];
var ITEMS = {
  flashlight: { two: false, main: H([0, -5e-3, 0], [0, 1, 0], [-1, 0, 0], 1.45, [0.6, [0.45, 0.1, 1.22], [0.59, 0.31, 0.87], [0.66, 0.17, 0.73], [0.45, 0.1, 0.59]], { off: 0.047 }) },
  // measured: every finger lies on the tube and none goes through it
  club: { two: false, main: H([0, 0.01, 0], [0, 1, 0], [-1, 0, 0], 1.15, G1), rest: { g: [0.21, -0.31, -0.42], r: [-0.2, 0.86, -0.42], e: [-0.1, -0.45, -0.9] }, blow: [
    [0, null],
    [0.2, { g: [0.34, -0.02, -0.2], r: [0.45, 0.62, 0.62], e: [-0.5, 0.5, -0.7] }],
    [0.32, { g: [0.02, -0.17, -0.6], r: [-0.55, 0.05, -0.83], e: [-0.75, -0.35, 0.5] }],
    [0.44, { g: [-0.24, -0.4, -0.42], r: [-0.86, -0.5, -0.05], e: [-0.3, -0.6, 0.7] }],
    [1, null]
  ] },
  bat: { two: true, main: H([0, 0.055, 0], [0, 1, 0], [-1, 0, 0], 1.25, G1), off: H([0, -0.045, 0], [0, 1, 0], [1, 0, 0], 1.25, G1), rest: { g: [0.13, -0.3, -0.4], r: [0.12, 0.9, -0.36], e: [-0.1, -0.35, -0.9] }, blow: [
    [0, null],
    [0.19, { g: [0.25, -0.08, -0.26], r: [0.62, 0.52, 0.58], e: [-0.5, 0.3, -0.8] }],
    [0.31, { g: [-0.02, -0.2, -0.54], r: [-0.25, -0.02, -0.97], e: [-0.95, -0.1, 0.2] }],
    [0.43, { g: [-0.22, -0.22, -0.38], r: [-0.93, 0.1, 0.2], e: [0.1, -0.2, 0.9] }],
    [1, null]
  ] },
  axe: { two: true, main: H([0, 0.17, 0], [0, 1, 0], [-1, 0, 0], 1.3, G1), off: H([0, -0.11, 0], [0, 1, 0], [1, 0, 0], 1.3, G1), rest: { g: [0.1, -0.44, -0.38], r: [0.22, 0.9, -0.34], e: [-0.25, -0.3, -0.9] }, blow: [
    [0, null],
    [0.22, { g: [0.12, -0.02, -0.28], r: [0.22, 0.72, 0.62], e: [0, 0.5, -0.85] }],
    [0.31, { g: [0.02, -0.24, -0.5], r: [-0.03, 0.05, -1], e: [0, -1, -0.05] }],
    [0.5, { g: [-0.02, -0.42, -0.4], r: [-0.08, -0.5, -0.86], e: [0, -0.86, 0.5] }],
    [1, null]
  ] },
  flare: { two: false, main: H([0, -0.012, -0.03], [0, -0.12, 1], [-1, 0, 0], 1.45, GUN), rest: { g: [0.15, -0.205, -0.44], r: [-0.03, 0.03, -1], e: [0, -1, 0] }, kick: [0.05, 0.07, 0.5] },
  harpoon: { two: true, main: H([0, -0.014, -0.03], [0, -0.2, 1], [-1, 0, 0], 1.4, GUN), off: { at: [0, 0.27, -4e-3], f: [0.86, 0.5, -0.02], palm: [0.12, 0, 1], depth: 0.05, curl: [0.3, 0.62, 0.66, 0.68, 0.7] }, rest: { g: [0.125, -0.215, -0.34], r: [-0.05, 0.025, -1], e: [0, -1, 0] }, kick: [0.06, 0.03, 0.12] },
  shotgun: { two: true, main: H([0, -0.075, -2e-3], [0, -0.75, 0.66], [-1, 0, 0], 1.3, GUN), off: { at: [0, 0.15, 4e-3], f: [0.86, 0.5, -0.02], palm: [0.12, 0, 1], depth: 0.05, curl: [0.3, 0.62, 0.66, 0.68, 0.7] }, rest: { g: [0.12, -0.225, -0.36], r: [-0.05, 0.04, -1], e: [0, -1, 0] }, kick: [0.1, 0.08, 0.32] },
  can: { two: true, body: true, main: { at: [0.035, -2e-3, 0], f: [0, -1, 0.12], palm: [0, 0, 1], curl: [0.5, 0.82, 0.85, 0.85, 0.82] }, off: { at: [-0.038, -2e-3, 0], f: [0, -1, 0.12], palm: [0, 0, 1], curl: [0.5, 0.82, 0.85, 0.85, 0.82] }, rest: { g: [0, -0.55, -0.42], r: [0, 1, 0.03], e: [0, 0.03, -1] } },
  bulb: { left: true, main: { at: [0, 0, 0], f: [0.25, 0.9, -0.35], palm: [1, 0, 0], curl: [0.42, 0.44, 0.46, 0.48, 0.5] }, rest: { g: [-0.13, -0.24, -0.42], r: [0.08, 1, -0.12], e: [0, 0, -1] } },
  rag: { left: true, main: { at: [0, 0.015, 0], f: [0, 0.35, -0.94], palm: [0, -1, 0], curl: [0.2, 0.25, 0.26, 0.28, 0.3] }, rest: { g: [-0.15, -0.27, -0.42], r: [0, 1, 0.2], e: [0, 0.2, -1] } },
  mirror: { left: true, main: { at: [-0.113, 0.1, 0], rod: [0, 1, 0], palm: [1, 0, 0], beta: 1.5, curl: [0.35, 0.6, 0.62, 0.64, 0.66] }, rest: { g: [-0.05, -0.3, -0.42], r: [0.05, 0.98, -0.2], e: [0, 0.2, 0.98] } },
  pen: penGrip([-0.34, -0.72, -0.6], [0.1, -0.62, 0.78], [-0.52, -0.36, -0.77], [-0.5, -0.8, 0.32], { at: [0, -8e-3, 0], depth: 0.152, off: 0.052, curl: [0.72, 0.36, 0.5, 0.75, 0.85] }, [0.1, -0.25, -0.42]),
  bell: { left: false, main: H([0, -0.012, 0], [0, -1, 0], [-1, 0, 0], 1.3, G1), rest: { g: [0.085, 0.035, -0.54], r: [-0.12, -0.97, -0.2], e: [0, -0.2, 0.97] } },
  // held mouth down
  gloves: { two: true, fists: true }
};
function penGrip(r, e, f, p, main, g) {
  const V3 = (x2) => new THREE2.Vector3(...x2).normalize(), y = V3(r), x = y.clone().cross(V3(e).negate()).normalize(), z = x.clone().cross(y), to = (q) => {
    const v = V3(q);
    return [v.dot(x), v.dot(y), v.dot(z)];
  };
  return { left: false, main: { ...main, f: to(f), palm: to(p) }, rest: { g, r, e } };
}
var SLOTS = ["club", "bat", "gloves", "axe", "flare", "harpoon", "shotgun"];
function createItems(ctx) {
  const out = /* @__PURE__ */ new Map(), root = new THREE2.Group();
  root.name = "held";
  let src = null, lens = null;
  return {
    root,
    get lens() {
      return lens;
    },
    found: false,
    async load() {
      const g = await ctx.assets.model("held");
      this.found = !!g;
      if (!g) {
        console.warn("[body] held.glb is missing: plain rods stand in for what he carries");
        return;
      }
      src = g.scene;
      src.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = o.receiveShadow = true;
        const m = o.material;
        if (m.name === "held") {
          m.envMapIntensity = 1;
          if (m.map) m.map.anisotropy = 4;
        } else if (m.name === "glass") {
          m.transparent = true;
          m.depthWrite = false;
          m.opacity = 0.2;
          o.castShadow = false;
        } else if (m.name === "lens") {
          lens = m;
          m.emissive = new THREE2.Color("#EFF6FF");
          m.emissiveIntensity = 0;
          o.castShadow = false;
        }
      });
    },
    get(name) {
      if (out.has(name)) return out.get(name);
      if (name === "bell") {
        const g2 = makeBell();
        g2.name = name;
        g2.visible = false;
        root.add(g2);
        out.set(name, g2);
        return g2;
      }
      let o = null;
      src?.traverse((n) => {
        if (!o && n.name === name.replace(".R", "")) o = n;
      });
      const g = new THREE2.Group();
      g.name = name;
      if (o) {
        const c = o.clone(true);
        c.position.set(0, 0, 0);
        g.add(c);
      } else if (!/glove/.test(name)) {
        const m = new THREE2.Mesh(new THREE2.CylinderGeometry(0.016, 0.018, 0.4, 10).translate(0, 0.1, 0), new THREE2.MeshStandardMaterial({ color: 1513754, roughness: 0.7 }));
        m.castShadow = true;
        g.add(m);
      }
      g.visible = false;
      root.add(g);
      out.set(name, g);
      return g;
    },
    hideAll() {
      for (const g of out.values()) g.visible = false;
    }
  };
}

// js/player/body_stand.js
import * as THREE3 from "three";
function makeStandIn(ctx) {
  const h = ctx.sys.physics?.bareHuman?.() || null;
  if (!h) return null;
  const B = h.bones, add = (n, p, x, y, z) => {
    const b = new THREE3.Bone();
    b.name = n;
    b.position.set(x, y, z);
    B[p].add(b);
    B[n] = b;
    return b;
  };
  B.armL.position.set(-0.13, 0, 0);
  B.armR.position.set(0.13, 0, 0);
  for (const s of ["L", "R"]) {
    B["fore" + s].position.set(0, -0.275, 0);
    B["hand" + s].position.set(0, -0.262, 0);
    B["shin" + s].position.set(0, -0.43, 0);
    B["foot" + s].position.set(0, -0.43, 0);
  }
  const tex = (n, o) => ctx.assets?.material ? ctx.assets.material(n, o) : new THREE3.MeshStandardMaterial(o), coat = tex("oilskin", { color: 14923036, tile: 2, metalness: 0, side: THREE3.DoubleSide }), dark = tex("fabric", { color: 2830388, tile: 3, metalness: 0 }), boot = new THREE3.MeshStandardMaterial({ color: 1316634, roughness: 0.38 }), skin = new THREE3.MeshStandardMaterial({ color: 11569782, roughness: 0.62 }), ghost = new THREE3.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const put = (b, g, m, n) => {
    const o = new THREE3.Mesh(g, m);
    o.castShadow = true;
    o.receiveShadow = true;
    o.name = n || b;
    B[b].add(o);
    return o;
  };
  const cloth = (rings, seg = 26, fold = 0.03, f2 = 5) => {
    const p = [], uv = [], ix = [], n = rings.length;
    for (let j = 0; j < n; j++) {
      const [y, a, b, x = 0, z = 0] = rings[j];
      for (let i = 0; i <= seg; i++) {
        const t = i / seg * Math.PI * 2, k = 1 + fold * (Math.sin(t * f2 + y * 23) * 0.6 + Math.sin(t * 3 - y * 41) * 0.4);
        p.push(x + Math.sin(t) * a * k, y, z + Math.cos(t) * b * k);
        uv.push(i / seg * 2, y * 2);
        if (j && i < seg) {
          const o = j * (seg + 1) + i, q = o - seg - 1;
          ix.push(q, o, q + 1, q + 1, o, o + 1);
        }
      }
    }
    const g = new THREE3.BufferGeometry();
    g.setAttribute("position", new THREE3.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new THREE3.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  };
  put("chest", cloth([[0.3, 0.045, 0.05, 0, 0.01], [0.285, 0.085, 0.075, 0, 0.01], [0.255, 0.15, 0.1, 0, 5e-3], [0.21, 0.195, 0.125], [0.12, 0.205, 0.145], [0, 0.195, 0.14], [-0.1, 0.19, 0.135], [-0.2, 0.195, 0.14]], 36, 0.022), coat);
  put("chest", cloth([[0.34, 0.078, 0.085, 0, 0.012], [0.3, 0.088, 0.095, 0, 8e-3], [0.255, 0.11, 0.1, 0, 5e-3]], 28, 0.012), coat, "collar");
  const skirt = put("hips", cloth([[0.16, 0.19, 0.135], [0.05, 0.2, 0.145], [-0.08, 0.215, 0.165], [-0.22, 0.235, 0.19], [-0.36, 0.255, 0.215], [-0.37, 0.25, 0.21]], 40, 0.05, 7), coat, "skirt");
  for (let i = 0; i < 4; i++) {
    const c = put("chest", new THREE3.CylinderGeometry(9e-3, 9e-3, 6e-3, 14).rotateX(Math.PI / 2), boot, "snap");
    c.position.set(0.012, 0.17 - i * 0.11, -0.142 - (i < 2 ? 4e-3 : 0));
  }
  for (const [s, k] of [["L", -1], ["R", 1]]) {
    put("arm" + s, cloth([[0.045, 0.035, 0.045, -0.03 * k], [0.03, 0.062, 0.068, -0.012 * k], [-0.02, 0.072, 0.074], [-0.12, 0.066, 0.068], [-0.22, 0.062, 0.064], [-0.29, 0.062, 0.064]], 22, 0.035), coat);
    put("fore" + s, cloth([[0.03, 0.06, 0.062], [-0.06, 0.059, 0.061], [-0.16, 0.054, 0.056], [-0.235, 0.057, 0.059], [-0.262, 0.06, 0.062], [-0.264, 0.052, 0.054], [-0.2, 0.042, 0.044]], 22, 0.035), coat);
    put("thigh" + s, cloth([[0.06, 0.085, 0.09], [-0.1, 0.092, 0.095], [-0.26, 0.08, 0.082], [-0.45, 0.066, 0.07]], 20, 0.03), dark);
    put("shin" + s, cloth([[0.04, 0.066, 0.07], [-0.08, 0.064, 0.068], [-0.14, 0.062, 0.066]], 20, 0.03), dark);
    put("shin" + s, cloth([[-0.1, 0.07, 0.074], [-0.105, 0.074, 0.078], [-0.13, 0.072, 0.076], [-0.25, 0.066, 0.074], [-0.36, 0.054, 0.064], [-0.43, 0.052, 0.066]], 20, 0.012), boot);
    const sole = new THREE3.Shape();
    sole.moveTo(-0.036, 0.075);
    sole.quadraticCurveTo(0, 0.095, 0.036, 0.075);
    sole.bezierCurveTo(0.045, 0.02, 0.038, -0.03, 0.05, -0.11);
    sole.bezierCurveTo(0.052, -0.19, 0.02, -0.205, 0, -0.205);
    sole.bezierCurveTo(-0.03, -0.205, -0.052, -0.17, -0.05, -0.11);
    sole.bezierCurveTo(-0.04, -0.03, -0.045, 0.02, -0.036, 0.075);
    const sg = new THREE3.ExtrudeGeometry(sole, { depth: 0.018, bevelEnabled: true, bevelSize: 4e-3, bevelThickness: 3e-3, bevelSegments: 2, curveSegments: 8 }).rotateX(Math.PI / 2);
    put("foot" + s, sg.translate(0, -0.062, 0), boot, "sole" + s);
    const up = new THREE3.SphereGeometry(1, 20, 14), a = up.attributes.position;
    for (let i = 0; i < a.count; i++) {
      let x = a.getX(i), y = a.getY(i), z = a.getZ(i);
      y = y < 0 ? y * 0.3 : y * (0.62 + 0.5 * Math.max(0, z));
      a.setXYZ(i, x * 0.047 * (1 + 0.08 * Math.max(0, -z)), y * 0.075 - 0.055, z * 0.132 - 0.065);
    }
    up.computeVertexNormals();
    put("foot" + s, up, boot, "upper" + s);
    const pm = new THREE3.SphereGeometry(1, 18, 14), q = pm.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const x = q.getX(i), y = q.getY(i), z = q.getZ(i);
      q.setXYZ(i, Math.sign(x) * Math.pow(Math.abs(x), 0.8) * 0.0155, y * 0.056 - 0.046, Math.sign(z) * Math.pow(Math.abs(z), 0.75) * (0.04 - 6e-3 * Math.max(0, y)) + 1e-3);
    }
    pm.computeVertexNormals();
    put("hand" + s, pm, skin, "palm" + s);
    put("hand" + s, new THREE3.CapsuleGeometry(0.0235, 0.05, 6, 14).scale(0.72, 0.9, 0.98).translate(0, 0.012, 0), skin, "wrist" + s);
    const F = [[-8e-3 * k, -0.022, -0.026, 0.036, 0.03, 0.024, 0.0108], [0, -0.092, -0.029, 0.042, 0.026, 0.021, 92e-4], [0, -0.097, -9e-3, 0.046, 0.029, 0.022, 95e-4], [0, -0.093, 0.011, 0.043, 0.027, 0.021, 9e-3], [0, -0.084, 0.029, 0.034, 0.021, 0.019, 8e-3]];
    const thumb = new THREE3.Vector3(-0.34 * k, -0.8, -0.46).normalize(), down = new THREE3.Vector3(0, -1, 0), lean = new THREE3.Quaternion(), nailMat = new THREE3.MeshStandardMaterial({ color: 12886676, roughness: 0.35 });
    F.forEach((f, i) => {
      const d = i ? down : thumb;
      lean.setFromUnitVectors(down, d);
      let p = "hand" + s;
      for (let j = 1; j < 4; j++) {
        const n = `f${i + 1}${s}_${j}`, L = f[2 + j], r = f[6] * (1 - 0.07 * j), L0 = f[1 + j];
        j === 1 ? add(n, p, f[0], f[1], f[2]) : add(n, p, d.x * L0, d.y * L0, d.z * L0);
        const g = new THREE3.CapsuleGeometry(r, L - r * 0.6, 5, 10).translate(0, -L / 2, 0);
        if (i === 0 && j === 1) g.scale(1.15, 1, 1.3);
        g.applyQuaternion(lean);
        put(n, g, skin);
        if (j === 3) put(n, new THREE3.SphereGeometry(r * 0.8, 8, 6).scale(0.35, 1, 0.85).translate((i ? k : 0) * r * 0.74, -L + r * 0.7, i ? 0 : -r * 0.74).applyQuaternion(lean), nailMat, "nail");
        p = n;
      }
    });
  }
  const head = put("head", new THREE3.SphereGeometry(0.1, 20, 16).scale(0.8, 1.18, 1).translate(0, 0.07, -0.01), ghost, "body_head");
  head.receiveShadow = false;
  const hat = put("head", cloth([[0.2, 0.03, 0.03], [0.19, 0.08, 0.09], [0.13, 0.105, 0.12], [0.09, 0.11, 0.125], [0.075, 0.17, 0.19, 0, 0.02]], 24, 0.01), ghost, "body_head_hat");
  hat.receiveShadow = false;
  h.root.name = "keeper (stand-in)";
  h.standIn = true;
  h.skirt = skirt;
  h.coat = coat;
  return h;
}

// js/player/body_legs.js
import * as THREE4 from "three";
var V = () => new THREE4.Vector3();
var clamp = (v, a, b) => v < a ? a : v > b ? b : v;
var ease = (t) => t * t * (3 - 2 * t);
var wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
var OFF = { L: 0, R: 0.5 };
var SIDE = { L: -1, R: 1 };
function createLegs(ctx, rig) {
  const P = ctx.state.player, mk = () => ({ p: V(), n: new THREE4.Vector3(0, 1, 0), yaw: 0, from: V(), fromYaw: 0, fromN: V(), to: V(), toN: V(), down: true, lift: 0, pitch: 0, s: 0, step: -1, at: V(), ank: V(), q: new THREE4.Quaternion(), pole: V(), use: false }), F = { L: mk(), R: mk() }, a = V(), b = V(), c = V(), pole = V(), q = new THREE4.Quaternion(), q2 = new THREE4.Quaternion(), X = new THREE4.Vector3(1, 0, 0), feet = { y: 0, nx: 0, ny: 1, nz: 0 };
  let fresh = true, slide = 0, drop = 0;
  const ground = (x, z, y, out, n) => {
    const g = ctx.sys.physics?.foot?.(x, z, y + 0.05);
    if (g && Math.abs(g.y - y) < 0.55) {
      out.set(x, g.y, z);
      n.set(g.nx, g.ny, g.nz);
      if (n.y < 0.6) n.set(0, 1, 0);
    } else {
      out.set(x, y, z);
      n.set(0, 1, 0);
    }
    out.y -= P.surface === "sand" ? Math.min(0.012, P.sink) + P.sink * 0.9 : 0;
    return out;
  };
  return {
    F,
    cut() {
      fresh = true;
    },
    get slide() {
      return slide;
    },
    get drop() {
      return drop;
    },
    update(dt, o) {
      const pl = ctx.sys.player, g = pl.gait, pos = pl.pos, v = pl.vel, sp = g.speed, sn = Math.sin(o.yaw), cs = Math.cos(o.yaw), moving = sp > 0.12 && pl.out.grounded && !P.swim, duty = g.running ? 0.34 : 0.56, T = sp > 0.05 ? 2 * g.stride / sp : 1;
      slide = 0;
      for (const s of ["L", "R"]) {
        const f = F[s];
        f.use = false;
        const k = SIDE[s], wide = (0.095 + o.low * 0.05) * k, rx = pos.x + cs * wide, rz = pos.z + sn * wide, yaw = o.yaw + k * 0.12;
        if (fresh) {
          ground(rx, rz, pos.y, f.p, f.n);
          f.yaw = yaw;
          f.down = true;
          f.step = -1;
          f.pitch = 0;
        }
        if (o.caught) {
          const kick = Math.max(0, Math.sin(ctx.time.now * (2.1 + pl.caughtInfo.struggle * 4) + k * 1.5));
          a.copy(o.feet);
          b.copy(rig.hip[s]).addScaledVector(a, rig.len.leg * (0.97 - 0.22 * kick));
          b.y = Math.max(ctx.sys.physics?.terrain?.(b.x, b.z) ?? -9, rig.hip[s].y - 0.35) + 0.07 + kick * 0.1;
          b.x += -a.z * k * 0.06;
          b.z += a.x * k * 0.06;
          pole.set(0, 1, 0);
          c.copy(a).negate();
          basis(X.set(-a.z, 0, a.x).multiplyScalar(-1), c, q);
          rig.limb(s, false, b, pole, q);
          X.set(1, 0, 0);
          fresh = true;
          continue;
        }
        if (P.boat || P.swim || !pl.out.grounded && pl.view) {
          const t = ctx.time.now, y = P.boat ? -0.5 : P.swim ? -0.72 + 0.1 * Math.sin(t * 3 + k * 1.57) : -0.8, z = P.boat ? 0.52 : P.swim ? 0.18 * Math.sin(t * 3 + k * 1.57) : 0.12 * k + 0.1;
          b.copy(rig.hip[s]);
          b.x += sn * z + cs * k * 0.05;
          b.z += -cs * z + sn * k * 0.05;
          b.y += y;
          pole.set(sn, 0.5, -cs);
          q.setFromEuler(E.set(P.boat ? 0.15 : -0.5, -yaw, 0, "YXZ"));
          rig.limb(s, false, b, pole, q);
          f.p.copy(b);
          f.p.y -= rig.ankle;
          f.n.set(0, 1, 0);
          f.yaw = yaw;
          f.down = false;
          f.step = -1;
          f.s = 1;
          f.from.copy(f.p);
          f.fromYaw = yaw;
          f.fromN.copy(f.n);
          f.lift = 0;
          continue;
        }
        if (moving) {
          f.step = -1;
          const u = (g.phase - OFF[s] + 1) % 1, yw = sp > 0.6 && v.x * sn - v.z * cs > 0 ? yaw : yaw;
          if (u < duty && f.down) {
            const late = (u - duty * 0.45) / (duty * 0.55);
            f.lift = 0;
            f.pitch = late > 0 ? -ease(late) * (0.82 + 0.1 * (g.running ? 1 : 0)) : Math.max(0, 0.22 * (1 - u / 0.08));
            a.set(pos.x - f.p.x, 0, pos.z - f.p.z);
            if (a.length() > g.stride * 0.95 + 0.12) {
              f.down = false;
              f.from.copy(f.p);
              f.fromYaw = f.yaw;
              f.fromN.copy(f.n);
              f.s0 = u;
            }
          } else {
            if (f.down) {
              f.down = false;
              f.from.copy(f.p);
              f.fromYaw = f.yaw;
              f.fromN.copy(f.n);
              f.s0 = Math.max(duty, 0);
            }
            const s0 = duty, x = u >= duty ? clamp((u - s0) / (1 - s0), 0, 1) : 1, left = u >= duty ? (1 - u) * T : 0, ahead = left + duty * T * 0.36;
            if (u < duty && !f.down) {
              f.down = true;
              if (!f.to.lengthSq()) ground(rx, rz, pos.y, f.to, f.toN);
              f.p.copy(f.to);
              f.n.copy(f.toN);
              f.yaw = f.toYaw ?? yw;
              f.lift = 0;
              f.pitch = 0.2;
            } else {
              ground(rx + v.x * ahead, rz + v.z * ahead, pos.y + (x > 0.5 ? 0 : 0), f.to, f.toN);
              f.toYaw = yw;
              const e = ease(x);
              f.p.lerpVectors(f.from, f.to, e);
              f.n.lerpVectors(f.fromN, f.toN, e).normalize();
              f.yaw = f.fromYaw + wrap(yw - f.fromYaw) * e;
              f.lift = Math.sin(Math.PI * Math.pow(x, 0.8)) * ((g.running ? 0.17 : 0.075) + Math.max(0, Math.abs(f.to.y - f.from.y)) * 0.55 + Math.min(0.1, P.sink * 0.6));
              f.pitch = x < 0.5 ? -0.86 * (1 - x * 1.8) : 0.28 * (x - 0.5) * 2;
            }
          }
        } else if (f.step >= 0) {
          f.step += dt / 0.34;
          const e = ease(Math.min(1, f.step));
          f.p.lerpVectors(f.from, f.to, e);
          f.n.lerpVectors(f.fromN, f.toN, e).normalize();
          f.yaw = f.fromYaw + wrap(f.toYaw - f.fromYaw) * e;
          f.lift = Math.sin(Math.PI * Math.min(1, f.step)) * 0.05;
          f.pitch = -0.2 * Math.sin(Math.PI * Math.min(1, f.step));
          if (f.step >= 1) {
            f.step = -1;
            f.down = true;
            f.lift = f.pitch = 0;
          }
        } else {
          f.pitch *= Math.exp(-dt * 12);
          const other = F[s === "L" ? "R" : "L"];
          f.lift *= Math.exp(-dt * 14);
          a.set(f.p.x - rx, 0, f.p.z - rz);
          if ((a.length() > 0.13 || Math.abs(wrap(f.yaw - yaw)) > 0.5 || !f.down) && other.step < 0) {
            f.from.copy(f.p);
            f.fromYaw = f.yaw;
            f.fromN.copy(f.n);
            ground(rx, rz, pos.y, f.to, f.toN);
            f.toYaw = yaw;
            f.step = 0;
            f.down = false;
          } else if (f.down) ground(f.p.x, f.p.z, f.p.y + 0, f.p, f.n);
        }
        if (f.down && f.was && !fresh) slide = Math.max(slide, Math.hypot(f.p.x - f.at.x, f.p.z - f.at.z));
        f.was = f.down;
        f.at.copy(f.p);
        q.setFromUnitVectors(UP, f.n);
        q2.setFromEuler(E.set(f.pitch, -f.yaw, 0, "YXZ"));
        q.multiply(q2);
        b.set(0, rig.ankle, f.pitch < 0 ? 0 : 0);
        c.set(0, 0, f.pitch < 0 ? -0.13 : 0.07);
        a.copy(b).sub(c).applyQuaternion(q);
        q2.setFromEuler(E.set(0, -f.yaw, 0, "YXZ"));
        c.applyQuaternion(q2);
        b.copy(f.p).add(c).add(a);
        b.y += f.lift;
        f.pole.set(sn + cs * k * 0.12, 0.12, -cs + sn * k * 0.12);
        f.ank.copy(b);
        f.q.copy(q);
        f.use = true;
      }
      let need = 0;
      const reach = rig.len.leg * 0.99;
      for (const s of ["L", "R"]) {
        const f = F[s], h = rig.hip[s];
        if (!f.use) continue;
        const d2 = (f.ank.x - h.x) ** 2 + (f.ank.z - h.z) ** 2, n = h.y - f.ank.y - Math.sqrt(Math.max(0.16, reach * reach - d2));
        if (n > 0) need = Math.max(need, n * (f.down ? 1 : clamp(1 - f.lift * 9, 0, 1)));
      }
      need = Math.min(0.3, need);
      drop = fresh ? need : need > drop ? Math.min(need, drop + dt * 5) : Math.max(need, drop - dt * 0.9);
      if (drop > 1e-3) {
        rig.root.position.y -= drop;
        rig.core();
      }
      for (const s of ["L", "R"]) {
        const f = F[s];
        if (!f.use) continue;
        rig.limb(s, false, f.ank, f.pole, f.q);
        const toe = rig.B["toe" + s];
        if (toe) toe.quaternion.setFromAxisAngle(X, f.pitch < -0.05 && f.lift < 0.03 ? -f.pitch * 0.8 : 0);
      }
      fresh = false;
    }
  };
}
var E = new THREE4.Euler();
var UP = new THREE4.Vector3(0, 1, 0);

// js/player/body.js
var V2 = () => new THREE5.Vector3();
var Q = () => new THREE5.Quaternion();
var clamp2 = (v, a, b) => v < a ? a : v > b ? b : v;
var ease2 = (t) => t * t * (3 - 2 * t);
var wrap2 = (a) => Math.atan2(Math.sin(a), Math.cos(a));
var REST_L = [0.18, 0.24, 0.28, 0.32, 0.36];
var OPEN = [0.1, 0.1, 0.12, 0.14, 0.18];
var HOOK = [0.3, 0.5, 0.52, 0.54, 0.56];
var RAIL = [0.35, 0.44, 0.46, 0.48, 0.5];
function create(ctx) {
  const S = ctx.state, P = S.player, I = S.input, bus = ctx.bus, items = createItems(ctx), more = createMore(ctx), anchor = new THREE5.Object3D();
  let human = null, rig = null, legs = null, shown = true, holdName = null, drawn = null, yaw = 0, ready = false, t = 0, pull = 0, lag = 0, lagP = 0, lastYaw = 0, blowT = -1, blowLen = 1, kickT = 9, ringT = 9, punch = 1, work = null, hh = 0, shakeA = 0, run = 0, low = 0, spineK = 0, scared = 0;
  const frame = { o: V2(), q: Q(), by: Q() }, Hn = { L: { p: V2(), q: Q(), on: 0 }, R: { p: V2(), q: Q(), on: 0 } }, want = { p: V2(), q: Q() }, cur = { g: V2().set(0.2, -0.3, -0.4), q: Q(), name: "" }, goal = { g: V2(), q: Q() }, key = { g: V2(), q: Q() }, reachTo = { on: false, p: V2(), hand: "L", t: 0, len: 0, k: 0 }, fl = { g: V2(), q: Q(), k: 1 }, rayOut = { hit: false, dist: 0 };
  const a = V2(), b = V2(), c = V2(), d = V2(), pole = V2(), f = V2(), p = V2(), q1 = Q(), q2 = Q(), q3 = Q(), e1 = new THREE5.Euler(), side = { L: -1, R: 1 }, miss = V2(), heldObj = { name: "", o: null };
  const view = () => ctx.sys.player?.view, turnOf = (r, e, out) => {
    a.copy(r);
    b.copy(e).negate();
    c.crossVectors(a, b);
    return basis(c, a, out);
  }, arr = (v, x) => v.set(x[0], x[1], x[2]);
  const api = {
    standIn: true,
    items,
    get rig() {
      return rig;
    },
    get human() {
      return human;
    },
    get slide() {
      return legs?.slide || 0;
    },
    get legs() {
      return legs;
    },
    get drawn() {
      return drawn;
    },
    async init() {
      P.torch = { on: P.flash };
      await items.load();
      ctx.scene.add(items.root);
      anchor.name = "flashlight lens";
      items.get("flashlight").add(anchor);
      anchor.position.set(0, 0.15, 0);
      await dress();
      bus.on("player:swing", ({ weapon, time }) => {
        api.draw(weapon);
        blowT = 0;
        blowLen = time || 1;
        punch = -punch;
      });
      bus.on("player:shot", ({ weapon }) => {
        api.draw(weapon);
        kickT = 0;
      });
      bus.on("player:empty", ({ weapon }) => {
        api.draw(weapon);
        kickT = 0.6;
      });
      bus.on("interact:start", ({ id }) => {
        work = /glass|pane|wipe|clean|salt/.test(id) ? "rag" : /bulb/.test(id) ? "bulb" : /mirror/.test(id) ? "mirror" : /morgue\.log|\.tag$|logbook|sign|write|tally/.test(id) ? "pen" : null;
      });
      bus.on("interact:stop", () => {
        work = null;
        reachTo.on = false;
      });
      bus.on("interact:done", ({ id }) => {
        work = null;
        if (id === "roll.bell") ringT = 0;
      });
      if (ctx.sys.lights) ctx.sys.lights.flashAnchor = anchor;
    },
    reach(pos, hand = "L", sec = 0.4) {
      if (!pos) {
        reachTo.on = false;
        return;
      }
      reachTo.p.copy(pos);
      reachTo.hand = hand;
      reachTo.t = 0;
      reachTo.len = sec + 0.15;
      reachTo.on = true;
      reachTo.working = sec > 0.6;
    },
    hold(n) {
      holdName = n || null;
      if (n && ITEMS[n] && SLOTS.includes(n)) {
        api.draw(n);
        holdName = null;
      }
    },
    draw(w) {
      if (w && !S.run.weapons[w]) w = null;
      if (w) S.run.weapon = w;
      if (drawn !== w) {
        drawn = w;
        bus.emit("player:draw", { weapon: w });
      }
      return drawn;
    },
    swing() {
      const w = S.run.weapon || "club";
      if (!ITEMS[w]?.blow && w !== "gloves") {
        kickT = 0;
        return;
      }
      blowT = 0;
      blowLen = EVERY[w] || 0.9;
      punch = -punch;
      api.draw(w);
    },
    show(on) {
      shown = on;
    },
    heldHand(on) {
      hh = on ? 1 : 0;
    },
    age(k) {
      more.age(k);
    },
    more,
    fixed(dt) {
      P.torch.on = P.flash;
      if (I.slot && !P.carry && !S.menu && P.caught <= 0) {
        const own = owned(), w = own[I.slot - 1];
        if (w) {
          api.draw(drawn === w ? null : w);
          ctx.sys.audio?.play?.("cloth", { gain: 0.4 });
        }
      }
      if ((P.carry || holdName === "wheel" || P.boat || P.caught > 0) && drawn) api.draw(null);
      P.held = P.carry || holdName || drawn || (P.noLight ? null : "flashlight");
      if (reachTo.on && (reachTo.t += dt) > reachTo.len) reachTo.on = false;
      if (blowT >= 0 && (blowT += dt) > blowLen) blowT = -1;
      kickT += dt;
      ringT += dt;
    },
    update(dt) {
      if (!ctx.renderer && !ctx.flags.bodytest) return;
      draw(dt);
    },
    async redress(name) {
      ctx.flags.bodyModel = name;
      ready = false;
      human?.root.removeFromParent();
      await dress();
      return api.standIn;
    },
    // tests: borrow another person's model
    reset() {
      drawn = null;
      holdName = null;
      reachTo.on = false;
      blowT = -1;
      work = null;
      hh = 0;
      ringT = 9;
      more.age(null);
      legs?.cut();
      yaw = P.yaw;
    }
  };
  const wheelAt = { r: 1.02, y: 0, t: 0 };
  function rim() {
    if (wheelAt.t) return wheelAt;
    const o = ctx.sys.tower?.object?.("lens");
    if (!o) return wheelAt;
    wheelAt.t = 1;
    const B = new THREE5.Box3().setFromObject(o), w = Math.max(B.max.x - B.min.x, B.max.z - B.min.z) / 2;
    if (w > 0.4 && w < 1.6) {
      wheelAt.r = w + 0.01;
      wheelAt.y = B.min.y + 0.2;
    }
    return wheelAt;
  }
  const feet = V2(), ownList = [];
  function owned() {
    ownList.length = 0;
    for (const w of SLOTS) if (S.run.weapons[w]) ownList.push(w);
    return ownList;
  }
  async function dress() {
    const H2 = ctx.sys.humans, name = ctx.flags.bodyModel || "keeper";
    await H2?.load?.([name]);
    const h = H2?.has?.(name) ? H2.spawn(name, { pos: new THREE5.Vector3(), yaw: 0, lod: 0 }) : null;
    human = h || makeStandIn(ctx);
    if (!human) {
      console.warn("[body] no skeleton at all: nothing is drawn");
      return;
    }
    api.standIn = !h;
    if (!h) {
      console.warn("[body] assets/models/keeper.glb is missing: the code-made STAND-IN body is used");
      ctx.scene.add(human.root);
    } else {
      const ghost = new THREE5.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
      h.hideHead?.(false);
      for (const m of h.skinned) {
        const n = m.name + (m.parent?.name || "");
        m.frustumCulled = false;
        if (/_head|hair|eye/i.test(n)) {
          m.material = ghost;
          m.receiveShadow = false;
          m.castShadow = true;
        }
      }
      h.setLOD?.(0);
      more.dress(h);
    }
    human.root.traverse((o) => {
      o.frustumCulled = false;
    });
    rig = makeRig(human);
    legs = createLegs(ctx, rig);
    yaw = P.yaw;
    ready = true;
  }
  function grip(s, G2, p0, q0, out) {
    if (G2.f) {
      arr(f, G2.f).normalize();
      arr(p, G2.palm).normalize();
    } else {
      arr(a, G2.rod).normalize();
      arr(p, G2.palm).normalize();
      s === "R" ? b.crossVectors(a, p) : b.crossVectors(p, a);
      f.copy(a).multiplyScalar(Math.cos(G2.beta)).addScaledVector(b, -Math.sin(G2.beta));
    }
    f.applyQuaternion(q0);
    p.applyQuaternion(q0);
    handTurn(s, f, p, out.q);
    arr(d, G2.at).applyQuaternion(q0).add(p0);
    out.p.copy(d).addScaledVector(f, -(G2.depth ?? rig.palm)).addScaledVector(p, -(G2.off ?? 0.026));
  }
  function arm(s, tp, tq, curl, k, spread = 0, out = 0.5) {
    const h = Hn[s];
    if (!h.on) {
      h.p.copy(tp);
      h.q.copy(tq);
      h.on = 1;
    } else {
      h.p.lerp(tp, k);
      h.q.slerp(tq, k);
    }
    pole.set(side[s] * out, -1, 0.55).applyQuaternion(frame.by);
    miss.copy(h.p);
    rig.limb(s, true, h.p, pole, h.q);
    miss.subVectors(rig.hand[s].pos, h.p);
    rig.fingers(s, curl, spread);
    return miss;
  }
  const toWorld = (v) => v.applyQuaternion(frame.q).add(frame.o);
  function draw(dt) {
    if (!ready) return;
    const vw = view(), on = shown && (S.mode !== "title" || ctx.titleShot) && S.mode !== "boot" && (!ctx.camHold || more.aged !== null);
    human.root.visible = items.root.visible = on;
    if (ctx.sys.lights) ctx.sys.lights.flashAnchor = on && !P.noLight ? anchor : null;
    if (!on || !vw) {
      legs.cut();
      return;
    }
    t += dt;
    const k = (r) => 1 - Math.exp(-r * dt), eye = more.aged !== null && ctx.camHold ? ctx.camHold.pos : vw.eye, sp = ctx.sys.player.gait.speed, moving = sp > 0.3, still = dt <= 0;
    let dy = wrap2(P.yaw - yaw);
    const lim = moving || P.boat ? 0 : 0.6;
    if (P.boat) yaw = ctx.sys.player.rowing.yaw;
    else if (more.aged !== null) yaw = P.yaw;
    else if (Math.abs(dy) > lim) yaw += (dy - Math.sign(dy) * lim) * k(moving ? 9 : 7);
    if (Math.abs(wrap2(P.yaw - yaw)) > 1.5) yaw = P.yaw - Math.sign(dy) * 1.5;
    yaw = wrap2(yaw);
    dy = wrap2(P.yaw - yaw);
    const caught = P.caught > 0, crouch = clamp2((1.62 - vw.eyeHeight) / 0.6, 0, 1);
    low += (crouch - low) * k(14);
    run += ((ctx.sys.player.gait.running ? 1 : 0) - run) * k(6);
    const look = clamp2(-P.pitch, -0.6, 1.3);
    const lean = 0.02 + clamp2(sp / 3, 0, 1) * 0.05 + run * 0.14 + low * 0.62 + (P.carry === "body" ? 0.35 : 0) + (holdName === "wheel" ? 0.3 : 0) + Math.max(0, look) * 0.1, sn = Math.sin(yaw), cs = Math.cos(yaw), trunk = 1.632 - rig.hipY, back = (more.aged !== null ? 0.06 : 0.125) + Math.max(0, look) * 0.05 + Math.sin(lean) * trunk * 0.62, drop = trunk * (0.38 + 0.62 * Math.cos(lean)) - 5e-3;
    frame.by.setFromAxisAngle(UP2, -yaw);
    if (!caught) {
      rig.root.quaternion.copy(frame.by);
      a.set(eye.x - sn * back, eye.y - drop, eye.z + cs * back);
      if (P.boat) a.y = eye.y - trunk * 0.95;
      b.set(0, rig.hipY, 0);
      rig.root.position.copy(a).sub(b);
      rig.B.hips.position.y = rig.hipY;
      const ph2 = ctx.sys.player.gait.phase * Math.PI * 2, w2 = clamp2(sp / 3, 0, 1.3);
      rig.turn("hips", -lean * 12, Math.sin(ph2) * 5 * w2, Math.cos(ph2) * 2 * w2);
      rig.turn("spine", -lean * 22, dy * 16 - Math.sin(ph2) * 4 * w2, 0);
      rig.turn("chest", -lean * 20 + vw.breath * 0.9, dy * 22 - Math.sin(ph2) * 5 * w2, 0);
      rig.turn("neck", lean * 20, dy * 10, 0);
      rig.turn("head", lean * 25 + P.pitch * 40, dy * 14, 0);
    } else {
      feet.copy(ctx.sys.player.caughtInfo.dir).negate();
      c.copy(feet).negate();
      c.y = 0.2;
      c.normalize();
      a.set(0, -1, 0);
      d.crossVectors(c, a);
      basis(d, c, rig.root.quaternion);
      frame.by.copy(rig.root.quaternion);
      rig.root.position.copy(eye).addScaledVector(c, -1.6);
      rig.root.position.y -= 0.15;
      for (const n of ["hips", "spine", "neck", "head"]) rig.turn(n, 0, 0, 0);
      rig.turn("chest", -8, Math.sin(t * 2.3) * 9, 0);
    }
    rig.core();
    legs.update(dt, { yaw, low, caught, lean, feet });
    const vy = wrap2(P.yaw - lastYaw) / Math.max(dt, 4e-3);
    lastYaw = P.yaw;
    lag += (clamp2(vy, -4, 4) * 0.035 - lag) * k(9);
    lagP += (P.pitch - lagP) * k(16);
    if (still) lagP = P.pitch;
    const ph = ctx.sys.player.gait.phase * Math.PI * 2, w = clamp2(sp / 3, 0, 1.5), pit = clamp2(lagP, -1.15, 1.2) * (P.pitch < 0 ? 0.72 : 0.92);
    frame.q.setFromEuler(e1.set(pit, -P.yaw + lag, 0, "YXZ"));
    frame.o.copy(eye);
    frame.o.y += -Math.abs(Math.cos(ph)) * 0.012 * w + 6e-3 * w + vw.breath * 25e-4;
    a.set(Math.cos(ph) * 0.011 * w, 0, 0).applyQuaternion(frame.q);
    frame.o.add(a);
    scared += (clamp2(P.cold / 100 - 0.35, 0, 0.65) + clamp2(P.fear / 100 - 0.45, 0, 0.55) + (P.hp < 45 ? 0.32 + (45 - P.hp) / 55 : 0) - scared) * k(2);
    shakeA = scared * 62e-4;
    a.set(Math.sin(P.yaw), 0, -Math.cos(P.yaw));
    b.copy(eye);
    b.y -= 0.2;
    const hit = ctx.sys.physics?.ray?.(b, a, 1, rayOut) ? rayOut.dist : 1;
    pull += (clamp2((0.82 - hit) / 0.5, 0, 1) - pull) * k(10);
    more.aged !== null ? oldHands(eye) : hands(dt, k, { ph, w, look });
    if (ctx.sys.lights && items.lens) items.lens.emissiveIntensity = P.flash && P.battery > 0 ? 9 : 0;
    sway(dt);
    more.frame(dt, yaw);
  }
  const tremor = (v, s) => {
    if (shakeA < 1e-4) return;
    v.x += Math.sin(t * 47 + s) * shakeA * 0.7;
    v.y += (Math.sin(t * 61 + s * 2) * 0.6 + Math.sin(t * 38) * 0.4) * shakeA;
    v.z += Math.sin(t * 53 + s * 3) * shakeA * 0.5;
  };
  const place = (o, pos, q) => {
    o.visible = true;
    o.position.copy(pos);
    o.quaternion.copy(q);
  };
  function pose(src, out) {
    arr(out.g, src.g);
    arr(a, src.r).normalize();
    arr(d, src.e).normalize();
    const r = pole.copy(a);
    turnOf(r, d, out.q);
    return out;
  }
  function hands(dt, k, m) {
    items.hideAll();
    const caught = P.caught > 0, carry = P.carry, wheel = holdName === "wheel" || S.lamp.beam.held, thing = carry === "can" ? "can" : holdName && ITEMS[holdName] ? holdName : work && reachTo.on ? work : null, arms = !caught && !carry && !wheel && !P.boat ? drawn : null, I2 = arms ? ITEMS[arms] : null;
    let L = false, R = false;
    rig.gloved(!!I2?.fists);
    if (I2?.fists) {
      const u = blowT >= 0 ? blowT / blowLen : -1, out = u < 0 ? 0 : u < 0.3 ? ease2(u / 0.3) : ease2(1 - (u - 0.3) / 0.7);
      for (const s of ["L", "R"]) {
        const go = punch > 0 === (s === "R") ? out : -out * 0.25;
        a.set(side[s] * (0.17 - 0.13 * Math.max(0, go)), (s === "L" ? -0.17 : -0.2) + 0.09 * Math.max(0, go), (s === "L" ? -0.44 : -0.38) - 0.3 * go + pull * 0.12);
        tremor(a, side[s]);
        toWorld(a);
        want.p.copy(a);
        f.set(-side[s] * 0.12, 0.22 - go * 0.3, -1).normalize().applyQuaternion(frame.q);
        p.set(-side[s], -0.25 - Math.max(0, go) * 0.8, 0).normalize().applyQuaternion(frame.q);
        handTurn(s, f, p, want.q);
        arm(s, want.p, want.q, G, k(u >= 0 ? 40 : 15), 0, 0.75);
        place(items.get("glove" + s), rig.hand[s].pos, rig.hand[s].quat);
      }
      L = R = true;
    } else if (I2) {
      pose(I2.rest, goal);
      let rate = 13;
      const keys = I2.blow;
      if (blowT >= 0 && keys) {
        const u = blowT / blowLen;
        let i = 0;
        while (i < keys.length - 2 && u >= keys[i + 1][0]) i++;
        const A = keys[i], B2 = keys[i + 1], x = clamp2((u - A[0]) / (B2[0] - A[0]), 0, 1), e = i === 1 ? x * x : ease2(x);
        pose(A[1] || I2.rest, key);
        q3.copy(key.q);
        fl.g.copy(key.g);
        pose(B2[1] || I2.rest, goal);
        goal.g.lerpVectors(fl.g, goal.g, e);
        q3.slerp(goal.q, e);
        goal.q.copy(q3);
        rate = 60;
      }
      if (I2.kick && kickT < 0.7) {
        const x = kickT / 0.7, z = x < 0.08 ? x / 0.08 : Math.pow(1 - (x - 0.08) / 0.92, 2.2);
        goal.g.z += I2.kick[0] * z;
        goal.g.y += I2.kick[1] * z;
        goal.q.premultiply(q1.setFromAxisAngle(a.set(1, 0, 0), I2.kick[2] * z));
        rate = 40;
      }
      if (blowT < 0) {
        goal.g.z += pull * 0.16;
        goal.g.y -= pull * 0.06;
        goal.q.premultiply(q1.setFromAxisAngle(a.set(1, 0, 0), pull * 0.7));
      }
      const r = run * (1 - clamp2(blowT, 0, 1));
      goal.g.y -= r * 0.05 + Math.sin(m.ph) * 0.02 * r;
      goal.g.x -= Math.cos(m.ph) * 0.02 * r;
      if (cur.name !== arms) {
        cur.name = arms;
        cur.g.copy(goal.g).add(a.set(0.05, -0.45, 0.12));
        cur.q.copy(goal.q);
      }
      cur.g.lerp(goal.g, k(rate));
      cur.q.slerp(goal.q, k(rate));
      b.copy(cur.g);
      tremor(b, 1);
      key.g.copy(toWorld(b));
      key.q.copy(frame.q).multiply(cur.q);
      const o = items.get(arms);
      grip("R", I2.main, key.g, key.q, want);
      const ms = arm("R", want.p, want.q, I2.main.curl, 1, 0, 0.7);
      key.g.add(ms);
      place(o, key.g, key.q);
      R = true;
      if (I2.two) {
        grip("L", I2.off, key.g, key.q, want);
        arm("L", want.p, want.q, I2.off.curl, k(30), 0, 0.8);
        L = true;
      }
    } else cur.name = "";
    if (carry === "can") {
      const o = items.get("can"), C = ITEMS.can;
      arr(a, C.rest.g);
      a.y += Math.sin(m.ph * 2) * 0.012 * m.w;
      a.z += pull * 0.08;
      a.x += Math.sin(m.ph) * 0.018 * m.w;
      a.applyQuaternion(frame.by);
      key.g.copy(ctx.sys.player.view.eye).add(a);
      pose(C.rest, goal);
      key.q.copy(frame.by).multiply(goal.q).multiply(q1.setFromEuler(e1.set(Math.sin(m.ph * 2) * 0.05 * m.w, 0, Math.sin(m.ph) * 0.05 * m.w, "XYZ")));
      grip("R", C.main, key.g, key.q, want);
      const ms = arm("R", want.p, want.q, C.main.curl, 1);
      key.g.add(ms);
      grip("L", C.off, key.g, key.q, want);
      arm("L", want.p, want.q, C.off.curl, 1);
      place(o, key.g, key.q);
      L = R = true;
    } else if (carry === "body" || carry === "survivor" || carry === "drum") {
      const up = carry === "drum" ? -0.66 : carry === "body" ? -0.84 : -0.5;
      for (const s of ["L", "R"]) {
        a.set(side[s] * (carry === "drum" ? 0.26 : 0.085), up + Math.sin(m.ph * 2) * 0.01, -0.4);
        tremor(a, side[s]);
        a.applyQuaternion(frame.by).add(ctx.sys.player.view.eye);
        want.p.copy(a);
        f.set(-side[s] * 0.2, carry === "drum" ? -0.2 : -0.9, -0.55).normalize().applyQuaternion(frame.by);
        p.set(-side[s], 0, 0.15).normalize().applyQuaternion(frame.by);
        handTurn(s, f, p, want.q);
        arm(s, want.p, want.q, carry === "drum" ? OPEN : HOOK, k(12));
      }
      L = R = true;
    } else if (wheel) {
      for (const s of ["L", "R"]) {
        const r = Math.hypot(P.x, P.z) || 1, W2 = rim(), an = Math.atan2(-P.x, P.z) + side[s] * -0.24, R0 = Math.min(W2.r, r - 0.2);
        c.set(-Math.sin(an) * R0, 0, Math.cos(an) * R0);
        want.p.set(c.x, W2.y || P.y + 1.1, c.z);
        const turn = Math.sin(t * 1.7) * 0.02 * (I.mx || I.lookX ? 1 : 0.2);
        want.p.y += turn * side[s];
        f.copy(c).setY(0.35 * r).negate().setY(0.25).normalize();
        p.set(0, -1, 0).addScaledVector(f, 0.2).normalize();
        handTurn(s, f, p, want.q);
        want.p.addScaledVector(f, -0.085).addScaledVector(p, -0.03);
        arm(s, want.p, want.q, HOOK, k(12), 0, 0.9);
      }
      L = R = true;
    } else if (P.boat) {
      const B = ctx.sys.player.rowing, st = B.stroke, d2 = st < 0.55 ? st / 0.55 : 1 - (st - 0.55) / 0.45, z = -0.62 + 0.34 * ease2(clamp2(d2, 0, 1)), dip = st > 0.1 && st < 0.55 ? 1 : 0;
      fl.dip = (fl.dip ?? 0) + (dip - (fl.dip ?? 0)) * k(9);
      for (const s of ["L", "R"]) {
        const own = s === "L" ? B.sideL : B.sideR, use = own || st < 0.02 ? 1 : 0.6;
        a.set(side[s] * 0.17, -0.5 + 0.05 * (1 - fl.dip), -0.34 + (z + 0.34) * use);
        q1.setFromEuler(e1.set(B.pitch, -B.yaw, B.roll, "YXZ"));
        a.applyQuaternion(q1).add(ctx.sys.player.view.eye);
        key.g.copy(a);
        b.set(side[s] * 0.7, 0.36, -0.3).applyQuaternion(q1);
        b.x += B.x;
        b.y += B.y;
        b.z += B.z;
        c.subVectors(b, a).normalize();
        d.set(0, 1, 0);
        turnOf(pole.copy(c), d.set(0, -1, 0), q2);
        const o = items.get(s === "L" ? "oar" : "oar.R");
        place(o, key.g, q2);
        want.p.copy(key.g);
        f.set(0, 0.1, -1).applyQuaternion(q1);
        p.set(0, -1, 0).applyQuaternion(q1);
        handTurn(s, f, p, want.q);
        want.p.addScaledVector(f, -0.08).addScaledVector(p, -0.032);
        arm(s, want.p, want.q, G, k(20), 0, 0.8);
      }
      L = R = true;
    } else if (caught) {
      const g = ctx.sys.player.caughtInfo;
      for (const s of ["L", "R"]) {
        const w = Math.sin(t * (2.2 + g.struggle * 6) + side[s]), D = feet;
        a.set(0, 0, 0).addScaledVector(D, 0.3 + 0.12 * w - g.grip * 0.9).add(ctx.sys.player.view.eye);
        a.y += 0.18 + 0.16 * g.struggle + 0.08 * Math.sin(t * 3.1 + side[s] * 2) - g.grip * 0.3;
        a.x += -D.z * side[s] * 0.3;
        a.z += D.x * side[s] * 0.3;
        f.copy(D).multiplyScalar(0.5).setY(0.8).normalize();
        p.set(D.z * side[s], 0.2, -D.x * side[s]).normalize();
        handTurn(s, f, p, want.q);
        arm(s, a, want.q, [0.15, 0.3, 0.34, 0.38, 0.42], k(7), 6, 1);
      }
      L = R = true;
    }
    if (thing && thing !== "can" && ITEMS[thing]?.rest && !drawn) {
      const C = ITEMS[thing], s = C.left ? "L" : "R", o = items.get(thing);
      pose(C.rest, goal);
      b.copy(goal.g);
      b.z += pull * 0.1;
      tremor(b, 2);
      key.g.copy(toWorld(b));
      key.q.copy(frame.q).multiply(goal.q);
      if (work && reachTo.on) {
        near(s, key.g);
        const r = thing === "rag" ? 0.09 : 8e-3;
        key.g.addScaledVector(a.set(1, 0, 0).applyQuaternion(frame.q), Math.cos(t * 5.2) * r);
        key.g.y += Math.sin(t * 5.2) * r * 0.8;
        if (thing === "bulb") key.q.multiply(q1.setFromAxisAngle(UP2, t * 2.4 % 1.2));
      }
      if (thing === "bell" && ringT < 1.2) {
        const q = Math.sin(ringT * 15) * Math.exp(-ringT * 2.4);
        key.q.premultiply(q1.setFromAxisAngle(a.set(1, 0, 0).applyQuaternion(frame.q), q * 0.7));
        key.g.y += q * 0.02;
      }
      grip(s, C.main, key.g, key.q, want);
      const ms = arm(s, want.p, want.q, C.main.curl, k(14));
      key.g.copy(Hn[s].p).sub(want.p).add(ms).add(d);
      arr(a, C.main.at).applyQuaternion(key.q);
      key.g.sub(a);
      place(o, key.g, key.q);
      if (s === "L") L = true;
      else R = true;
    }
    const torch = items.get("flashlight");
    anchor.position.y = 0.15;
    if (!P.noLight) {
      if (!R) {
        fl.k += ((P.flash ? 1 : 0) - fl.k) * k(7);
        const u = fl.k, r = run;
        a.set(0.205 - 0.01 * u, -0.4 + 0.155 * u - pull * 0.05 - r * 0.03 + Math.sin(m.ph) * 0.022 * r, -0.35 - 0.07 * u + pull * 0.15 + Math.cos(m.ph) * 0.03 * r);
        tremor(a, 4);
        toWorld(a);
        key.g.copy(a);
        c.set(-0.205 / 9 + 0.02, 0.012, -1).applyQuaternion(q1.setFromEuler(e1.set(P.pitch, -P.yaw, 0, "YXZ")));
        if (u < 0.98) {
          b.set(-0.25, -0.55, -0.8).applyQuaternion(frame.q);
          c.lerp(b, 1 - u);
        }
        c.normalize();
        pole.copy(c);
        turnOf(pole, d.set(-0.25, -1, 0).applyQuaternion(frame.q), key.q);
        fl.q.slerp(key.q, fl.was ? k(22) : 1);
        fl.was = true;
        grip("R", ITEMS.flashlight.main, key.g, fl.q, want);
        const ms = arm("R", want.p, want.q, ITEMS.flashlight.main.curl, k(26), 0, 0.62);
        key.g.add(Hn.R.p).sub(want.p).add(ms);
        place(torch, key.g, fl.q);
        R = true;
      } else {
        fl.was = false;
        a.set(-0.085, 0.13, -0.185);
        a.applyQuaternion(rig.wq.chest).add(c.setFromMatrixPosition(rig.B.chest.matrixWorld));
        key.g.copy(a);
        b.set(0.06, -0.02, -1).applyQuaternion(q1.setFromEuler(e1.set(P.pitch * 0.8, -P.yaw, 0, "YXZ"))).normalize();
        pole.copy(b);
        turnOf(pole, d.set(0, -1, 0), key.q);
        if (!caught) place(torch, key.g, key.q);
        anchor.position.y = 0.5;
      }
    }
    for (const s of ["L", "R"]) {
      if (s === "L" ? L : R) continue;
      const use = reachTo.on && (reachTo.hand === s || reachTo.hand === "both" || s === "L" && reachTo.hand !== "R"), sh = rig.shoulder[s], sw = Math.sin(m.ph) * side[s] * m.w;
      a.set(side[s] * (0.075 + low * 0.05), -rig.len.arm * (0.95 - 0.12 * run - low * 0.12), -0.05 - sw * 0.2 - run * 0.16 - low * 0.16).applyQuaternion(frame.by).add(sh);
      if (run > 0.01) a.y += run * (0.1 - sw * 0.12);
      b.set(0, -1, -0.12 - sw * 0.4 - run * 0.9).applyQuaternion(frame.by).normalize();
      p.set(-side[s], 0, 0.1).applyQuaternion(frame.by).normalize();
      f.copy(b);
      handTurn(s, f, p, want.q);
      want.p.copy(a);
      let rate = 11, curl = REST_L, spread = 0;
      if (use) {
        near(s, want.p);
        f.subVectors(want.p, sh).normalize();
        p.set(-side[s] * 0.75, -0.6, 0).applyQuaternion(frame.q);
        if (work === "pen") {
          a.set(-0.17, 0.015, 0.03).applyQuaternion(frame.q);
          want.p.add(a);
        }
        if (reachTo.working) {
          a.set(1, 0, 0).applyQuaternion(frame.q);
          want.p.addScaledVector(a, Math.sin(t * 3.1) * 0.018);
          p.applyAxisAngle(f, Math.sin(t * 3.1) * 0.5);
        }
        want.p.addScaledVector(f, -0.15);
        handTurn(s, f, p.normalize(), want.q);
        curl = HOOK;
        rate = 13;
        spread = 4;
      } else if (hh && s === "L") {
        a.set(-0.2, -0.52, -0.12).applyQuaternion(frame.by).add(ctx.sys.player.view.eye);
        want.p.copy(a);
        curl = HOOK;
      }
      tremor(want.p, side[s] * 5);
      arm(s, want.p, want.q, curl, k(rate), spread);
    }
  }
  function oldHands(eye) {
    items.hideAll();
    const r = more.rail(eye, P.yaw);
    for (const s of ["L", "R"]) {
      f.set(-side[s] * 0.16, -0.16, -1).normalize().applyQuaternion(frame.by);
      p.set(-side[s] * 0.1, -1, 0.15).normalize().applyQuaternion(frame.by);
      handTurn(s, f, p, want.q);
      want.p.set(side[s] * 0.19, 0.03, 0).applyQuaternion(frame.by).add(r).addScaledVector(f, -0.082);
      arm(s, want.p, want.q, RAIL, 1, 2, 0.8);
    }
  }
  const G = ITEMS.club.main.curl;
  function near(s, out) {
    out.copy(reachTo.p);
    a.subVectors(out, rig.shoulder[s]);
    const l = a.length(), m = rig.len.arm + 0.1;
    if (l > m) out.copy(rig.shoulder[s]).addScaledVector(a, m / l);
    return out;
  }
  let sx = 0, sz = 0, vx = 0, vz = 0;
  function sway(dt) {
    const v = ctx.sys.player.vel, cs = Math.cos(yaw), sn = Math.sin(yaw), fw = v.x * sn - v.z * cs, sd = v.x * cs + v.z * sn, W = S.weather, out = P.room === "outside" || P.room === "balcony", wf = out ? ((W.vx || 0) * sn - (W.vz || 0) * cs) * 0.012 * (1 - P.lee) : 0, ws = out ? ((W.vx || 0) * cs + (W.vz || 0) * sn) * 0.012 * (1 - P.lee) : 0, st = Math.min(dt, 0.033), flap = out ? Math.sin(t * 9) * W.wind * 16e-4 : 0;
    vx += ((-fw * 0.045 + wf + flap - sx) * 60 - vx * 7) * st;
    sx += vx * st;
    vz += ((-sd * 0.045 + ws - sz) * 60 - vz * 7) * st;
    sz += vz * st;
    const ph = ctx.sys.player.gait.phase * Math.PI * 2, w = clamp2(Math.hypot(v.x, v.z) / 3, 0, 1.3);
    more.sway(clamp2(sz * 0.6 + Math.sin(ph) * 0.022 * w, -0.13, 0.13), clamp2(-sx * 0.62, -0.13, 0.15), (out ? W.wind * 11e-4 : 0) + 6e-3 * w);
    const o = human.skirt;
    if (o) o.rotation.set(clamp2(-sx, -0.35, 0.35), 0, clamp2(sz, -0.3, 0.3));
  }
  return api;
}
var UP2 = new THREE5.Vector3(0, 1, 0);
var EVERY = { club: 0.9, bat: 1, gloves: 0.45, axe: 1.5 };
export {
  create as default
};
