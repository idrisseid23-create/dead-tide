import {
  placeRocks,
  rockGeo
} from "../core/part-4G4633GI.js";
import {
  coast,
  groundHeight,
  surfaceAt
} from "../core/part-XLOGB446.js";
import "../core/part-QM752ERP.js";
import "../core/part-2SAEKNQP.js";
import "../core/part-M3WFDSJA.js";

// js/world/terrain.js
import * as THREE from "three";
var clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function create(ctx) {
  const { state, bus } = ctx, P = state.player, set = placeRocks(), chunks = [], group = new THREE.Group(), e = new THREE.Vector3();
  group.name = "ground";
  let U = null, grass = null, rocks = null, ready = false, puddle = 0.2, lodK = 1, tick = 0, px = 1e9, pz = 1e9, arr = null, baked = false;
  const spills = Array.from({ length: 4 }, () => ({ x: 0, z: 0, r: 1, t: -1e9 }));
  let spillI = 0;
  const height = (x, z) => {
    const s = ctx.sys.sand;
    return s?.inSand?.(x, z) ? s.height(x, z) : groundHeight(x, z);
  };
  function addChunk(geos, box) {
    const c = { m: geos, box, lod: -1 };
    for (const m of geos) {
      m.visible = false;
      m.castShadow = m.receiveShadow = true;
      m.userData.castThin = true;
      m.matrixAutoUpdate = false;
      m.updateMatrix();
      m.updateMatrixWorld();
      group.add(m);
    }
    chunks.push(c);
  }
  async function buildMesh(mat) {
    const g = await ctx.assets.model("ground"), by = /* @__PURE__ */ new Map();
    if (g) {
      g.scene.updateMatrixWorld(true);
      g.scene.traverse((o) => {
        if (!o.isMesh) return;
        const [, x, z, l] = (o.parent?.name?.startsWith("c_") ? o.parent.name : o.name).split("_"), k = x + "_" + z;
        if (!by.has(k)) by.set(k, []);
        by.get(k)[+l] = o;
      });
    }
    if (by.size) {
      baked = true;
      for (const L of by.values()) {
        const ms = L.map((o) => {
          const geo = o.geometry;
          if (geo.attributes.color) {
            geo.setAttribute("gc", geo.attributes.color);
            geo.deleteAttribute("color");
          }
          const m = new THREE.Mesh(geo, mat);
          o.matrixWorld.decompose(m.position, m.quaternion, m.scale);
          return m;
        });
        ms[0].updateMatrix();
        ms[0].geometry.computeBoundingBox();
        addChunk(ms, ms[0].geometry.boundingBox.clone().applyMatrix4(ms[0].matrix));
      }
      buildFar(mat);
      check(g);
    } else {
      const T = await import("./terrain-mesh.js");
      console.warn("[ground] no baked mesh: building a rough one");
      for (const [x, z] of T.chunkList()) {
        const c = T.buildChunk(x, z, 16, [0.12]), geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(c.pos, 3));
        geo.setAttribute("normal", new THREE.BufferAttribute(c.nrm, 3));
        geo.setAttribute("gc", new THREE.BufferAttribute(c.col, 4));
        geo.setIndex(c.lods[0]);
        geo.computeBoundingBox();
        addChunk([new THREE.Mesh(geo, mat)], geo.boundingBox.clone());
      }
    }
  }
  let farMesh = null;
  function buildFar(mat) {
    const P2 = [], N = [], C = [], v = new THREE.Vector3();
    let most = 0;
    for (const c of chunks) {
      const m = c.m[2];
      if (!m) return;
      m.userData.shadowOnly = true;
      const g2 = m.geometry, p = g2.attributes.position, n = g2.attributes.normal, k = g2.attributes.gc, map = /* @__PURE__ */ new Map(), ix = [];
      for (let i = 0; i < g2.index.count; i++) {
        const q = g2.index.getX(i);
        let t = map.get(q);
        if (t === void 0) {
          map.set(q, t = P2.length / 3);
          v.fromBufferAttribute(p, q).applyMatrix4(m.matrix);
          P2.push(v.x, v.y, v.z);
          N.push(n.getX(q) * 127, n.getY(q) * 127, n.getZ(q) * 127);
          for (let a = 0; a < 4; a++) C.push(k.getComponent(q, a) * 255);
        }
        ix.push(t);
      }
      c.far = Uint16Array.from(ix);
      most += ix.length;
    }
    if (P2.length / 3 > 65535) return;
    const g = new THREE.BufferGeometry(), index = new THREE.BufferAttribute(new Uint16Array(most), 1), ids = new Int16Array(chunks.length).fill(-1);
    index.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("position", new THREE.Float32BufferAttribute(P2, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(Int8Array.from(N), 3, true));
    g.setAttribute("gc", new THREE.BufferAttribute(Uint8Array.from(C), 4, true));
    g.setIndex(index);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 90);
    farMesh = new THREE.Mesh(g, mat);
    farMesh.name = "ground far";
    farMesh.receiveShadow = true;
    farMesh.matrixAutoUpdate = false;
    group.add(farMesh);
    farMesh.intersectsFrustum = (f) => {
      if (f.cast) return false;
      let n = 0, other = false;
      for (let i = 0; i < chunks.length; i++) {
        const c = chunks[i];
        if (c.lod !== 2 || !f.intersectsBox(c.box)) continue;
        if (ids[n] !== i) {
          ids[n] = i;
          other = true;
        }
        n++;
      }
      if (ids[n] >= 0 && n < ids.length) {
        ids.fill(-1, n);
        other = true;
      }
      if (other) {
        let o = 0;
        for (let k = 0; k < n; k++) {
          const a = chunks[ids[k]].far;
          index.array.set(a, o);
          o += a.length;
        }
        index.needsUpdate = true;
        g.setDrawRange(0, o);
      }
      return n > 0;
    };
  }
  function check(g) {
    let s = 0;
    for (let i = 0; i < 64; i++) s += groundHeight(i * 37 % 97 - 48, i * 53 % 89 - 44);
    const was = g.scene.userData.check ?? g.userData?.check ?? g.scenes?.[0]?.userData?.check;
    if (was !== void 0 && Math.abs(was - s) > 0.05) console.warn("[ground] ground.js changed after the mesh was baked: run tools/blender/tex_ground_bake.mjs", was, s);
  }
  function lods(all) {
    const q = ctx.quality.name, k = (q === "low" ? 0.55 : q === "high" ? 1.5 : 1) * lodK;
    for (const c of chunks) {
      const d = c.box.distanceToPoint(e), n = c.m.length, want = n === 1 ? 0 : d < 11 * k ? 0 : d < 40 * k ? 1 : 2;
      if (want !== c.lod && (all || c.lod < 0 || Math.abs(d - (Math.min(want, c.lod) ? 40 : 11) * k) > 0.8)) {
        if (c.lod >= 0) c.m[c.lod].visible = false;
        c.m[want].visible = true;
        c.lod = want;
      }
    }
  }
  bus.on("step", (d) => {
    if (d?.surface === "grass") {
      const p = d.pos || P;
      grass?.trample(p.x, p.z, 0.3, 120);
    }
  });
  return {
    group,
    boulders: set.boulders,
    stones: set.stones,
    height,
    surface: (x, z) => ctx.sys.sand?.inSand?.(x, z) ? "sand" : surfaceAt(x, z),
    heightAt: height,
    get puddleLevel() {
      return puddle;
    },
    beachAt(d = 2, z = 9) {
      let x = 47;
      while (x > 28 && coast(x, z) < d) x -= 0.1;
      return { x, y: height(x, z), z };
    },
    puddle(x, z, r = 1) {
      const s = spills[spillI = (spillI + 1) % 4];
      s.x = x;
      s.z = z;
      s.r = r;
      s.t = ctx.time.now;
    },
    get baked() {
      return baked;
    },
    trample: (x, z, r) => grass?.trample(x, z, r),
    info: () => ({ chunks: chunks.length, grass: grass?.total, rocks: rocks?.counts, near: grass?.parts.map((p) => p.g.instanceCount) }),
    async init() {
      const ph = ctx.sys.physics;
      if (ph?.addStatic) {
        const geo = [0, 1, 2].map((k) => rockGeo(31 + k * 7, 1)), m4 = new THREE.Matrix4(), v = new THREE.Vector3(), s = new THREE.Vector3();
        for (const b of [...set.boulders, ...set.stones.filter((x) => x.r > 0.3)]) try {
          ph.addStatic({ geometry: geo[b.k], matrixWorld: m4.compose(v.set(b.x, b.y, b.z), b.q, s.fromArray(b.s)).clone() }, { surface: "rock" });
        } catch (x) {
          ctx.errors.push("ground boulder: " + x.message);
          break;
        }
      }
      if (!ctx.renderer) {
        ready = true;
        return;
      }
      const M = await import("./terrain-mat.js"), low = ctx.quality.name === "low";
      U = M.GROUND_U;
      const sp = ctx.assets.texture("ground_splat");
      sp.wrapS = sp.wrapT = THREE.ClampToEdgeWrapping;
      sp.flipY = false;
      U.uSplat.value = sp;
      arr = await M.loadArrays(ctx, low ? 512 : 1024);
      U.uGCol.value = arr[0];
      U.uGNrm.value = arr[1];
      const mat = M.groundMaterial();
      await buildMesh(mat);
      ctx.scene.add(group);
      const { buildRocks } = await import("./terrain-rocks.js");
      rocks = buildRocks(ctx, set, M.groundMaterial({ rock: true }));
      const { createGrass } = await import("./terrain-grass.js");
      grass = createGrass(ctx);
      ready = true;
    },
    reset() {
      puddle = clamp(state.weather.wet * 0.8, 0, 1);
      grass?.reset();
      for (const s of spills) s.t = -1e9;
    },
    fixed(dt) {
      if (tick++ % 30) return;
      const W = state.weather, h = dt * 30;
      puddle = clamp(puddle + h * (W.rain * 0.012 - 9e-4 * (1 - W.wet)), Math.min(0.5, W.wet * 0.6), 1);
      if (grass && P.surface === "grass" && Math.hypot(P.x - px, P.z - pz) > 0.35) {
        px = P.x;
        pz = P.z;
        grass.trample(px, pz, 0.28, 60);
      }
    },
    update() {
      if (!ready || !U) return;
      e.setFromMatrixPosition(ctx.camera.matrixWorld);
      const room = ctx.sys.tower?.roomAt?.(e) ?? "outside", show = room !== "cellar", up = room !== "outside" && room !== "kitchen" && room !== "cellar" && room !== "lamp";
      group.visible = rocks.group.visible = show;
      grass.update(e, show && !up && e.y < 14);
      if (!show) return;
      const W = state.weather;
      U.uGW.value.set(W.wet, W.rain, puddle, ctx.time.now % 1800);
      for (let i = 0; i < 4; i++) {
        const s = spills[i], a = ctx.time.now - s.t;
        U.uSpill.value[i].set(s.x, s.z, s.r * clamp(0.35 + a * 1.2, 0, 1), a < 140 ? clamp(a * 4, 0, 1) * (1 - a / 140) : 0);
      }
      U.uSea.value.set(state.tide.level, W.waveH, 1, 0);
      U.uDrop.value = ctx.sys.sand?.uniforms ? 0.6 : 0;
      lodK = up ? 0 : 1;
      lods(up);
      rocks.update(e, up || e.y > 16);
    }
  };
}
export {
  create as default
};
