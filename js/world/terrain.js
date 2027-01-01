// GROUND: the island. The shape comes from ground.js; the mesh is baked into assets/models/ground.glb by
// tools/blender/tex_ground_bake.mjs (58 pieces, three levels of detail). Without that file a rough mesh is built here.
// Public API (ctx.sys.ground)
//   height(x,z)   picture and feet height: rock, or sand where the sand system covers it     surface(x,z)
//   trample(x,z,r)  flatten grass for the night (the player's own steps do it by themselves)
//   boulders [{x,y,z,r}]   big rocks in the surf, the same every game (the sea may make foam round them)
//   heightAt = height     beachAt(d, z) -> {x,y,z} a point on the beach d metres above the mean waterline
//   puddle(x,z,r)  spilled sea water soaks the ground there and dries in about 2 minutes     puddleLevel 0..1  how full the low spots are     group   the Object3D (hidden in the cellar)
import * as THREE from 'three';
import { groundHeight, surfaceAt, coast } from './ground.js'; import { placeRocks, rockGeo } from './terrain-rocks.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export default function create(ctx) {
  const { state, bus } = ctx, P = state.player, set = placeRocks(), chunks = [], group = new THREE.Group(), e = new THREE.Vector3(); group.name = 'ground'; let U = null, grass = null, rocks = null, ready = false, puddle = .2, lodK = 1, tick = 0, px = 1e9, pz = 1e9, arr = null, baked = false;
  const spills = Array.from({ length: 4 }, () => ({ x: 0, z: 0, r: 1, t: -1e9 })); let spillI = 0;
  const height = (x, z) => { const s = ctx.sys.sand; return s?.inSand?.(x, z) ? s.height(x, z) : groundHeight(x, z); };

  function addChunk(geos, box) { const c = { m: geos, box, lod: -1 }; for (const m of geos) { m.visible = false; m.castShadow = m.receiveShadow = true; m.userData.castThin = true; m.matrixAutoUpdate = false; m.updateMatrix(); m.updateMatrixWorld(); group.add(m); } chunks.push(c); }
  async function buildMesh(mat) {
    const g = await ctx.assets.model('ground'), by = new Map(); if (g) { g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (!o.isMesh) return; const [, x, z, l] = (o.parent?.name?.startsWith('c_') ? o.parent.name : o.name).split('_'), k = x + '_' + z; if (!by.has(k)) by.set(k, []); by.get(k)[+l] = o; }); }
    if (by.size) { baked = true; for (const L of by.values()) { const ms = L.map(o => { const geo = o.geometry; if (geo.attributes.color) { geo.setAttribute('gc', geo.attributes.color); geo.deleteAttribute('color'); } const m = new THREE.Mesh(geo, mat); o.matrixWorld.decompose(m.position, m.quaternion, m.scale); return m; }); ms[0].updateMatrix(); ms[0].geometry.computeBoundingBox(); addChunk(ms, ms[0].geometry.boundingBox.clone().applyMatrix4(ms[0].matrix)); } check(g); }
    else { const T = await import('./terrain-mesh.js'); console.warn('[ground] no baked mesh: building a rough one'); for (const [x, z] of T.chunkList()) { const c = T.buildChunk(x, z, 16, [.12]), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(c.pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(c.nrm, 3)); geo.setAttribute('gc', new THREE.BufferAttribute(c.col, 4)); geo.setIndex(c.lods[0]); geo.computeBoundingBox(); addChunk([new THREE.Mesh(geo, mat)], geo.boundingBox.clone()); } }
  }
  function check(g) { let s = 0; for (let i = 0; i < 64; i++) s += groundHeight((i * 37 % 97) - 48, (i * 53 % 89) - 44); const was = g.scene.userData.check ?? g.userData?.check ?? g.scenes?.[0]?.userData?.check; if (was !== undefined && Math.abs(was - s) > .05) console.warn('[ground] ground.js changed after the mesh was baked: run tools/blender/tex_ground_bake.mjs', was, s); }
  function lods(all) { // nearest pieces finest; a little slack so they do not flip back and forth
    const q = ctx.quality.name, k = (q === 'low' ? .55 : q === 'high' ? 1.5 : 1) * lodK; for (const c of chunks) { const d = c.box.distanceToPoint(e), n = c.m.length, want = n === 1 ? 0 : d < 11 * k ? 0 : d < 40 * k ? 1 : 2; if (want !== c.lod && (all || c.lod < 0 || Math.abs(d - (Math.min(want, c.lod) ? 40 : 11) * k) > .8)) { if (c.lod >= 0) c.m[c.lod].visible = false; c.m[want].visible = true; c.lod = want; } }
  }
  bus.on('step', (d) => { if (d?.surface === 'grass') { const p = d.pos || P; grass?.trample(p.x, p.z, .3, 120); } });

  return {
    group, boulders: set.boulders, stones: set.stones, height, surface: (x, z) => ctx.sys.sand?.inSand?.(x, z) ? 'sand' : surfaceAt(x, z), heightAt: height, get puddleLevel() { return puddle; },
    beachAt(d = 2, z = 9) { let x = 47; while (x > 28 && coast(x, z) < d) x -= .1; return { x, y: height(x, z), z }; },
    puddle(x, z, r = 1) { const s = spills[spillI = (spillI + 1) % 4]; s.x = x; s.z = z; s.r = r; s.t = ctx.time.now; },
    get baked() { return baked; }, trample: (x, z, r) => grass?.trample(x, z, r), info: () => ({ chunks: chunks.length, grass: grass?.total, rocks: rocks?.counts, near: grass?.parts.map(p => p.g.instanceCount) }),
    async init() {
      const ph = ctx.sys.physics; if (ph?.addStatic) { const geo = [0, 1, 2].map(k => rockGeo(31 + k * 7, 1)), m4 = new THREE.Matrix4(), v = new THREE.Vector3(), s = new THREE.Vector3(); for (const b of [...set.boulders, ...set.stones.filter(x => x.r > .3)]) try { ph.addStatic({ geometry: geo[b.k], matrixWorld: m4.compose(v.set(b.x, b.y, b.z), b.q, s.fromArray(b.s)).clone() }, { surface: 'rock' }); } catch (x) { ctx.errors.push('ground boulder: ' + x.message); break; } }
      if (!ctx.renderer) { ready = true; return; }
      const M = await import('./terrain-mat.js'), low = ctx.quality.name === 'low'; U = M.GROUND_U; const sp = ctx.assets.texture('ground_splat'); sp.wrapS = sp.wrapT = THREE.ClampToEdgeWrapping; sp.flipY = false; U.uSplat.value = sp; arr = await M.loadArrays(ctx, low ? 512 : 1024); U.uGCol.value = arr[0]; U.uGNrm.value = arr[1];
      const mat = M.groundMaterial(); await buildMesh(mat); ctx.scene.add(group); const { buildRocks } = await import('./terrain-rocks.js'); rocks = buildRocks(ctx, set, M.groundMaterial({ rock: true })); const { createGrass } = await import('./terrain-grass.js'); grass = createGrass(ctx); ready = true;
    },
    reset() { puddle = clamp(state.weather.wet * .8, 0, 1); grass?.reset(); for (const s of spills) s.t = -1e9; },
    fixed(dt) {
      if (tick++ % 30) return; const W = state.weather, h = dt * 30; puddle = clamp(puddle + h * (W.rain * .012 - .0009 * (1 - W.wet)), Math.min(.5, W.wet * .6), 1);      // low spots fill in rain and empty slowly
      if (grass && P.surface === 'grass' && Math.hypot(P.x - px, P.z - pz) > .35) { px = P.x; pz = P.z; grass.trample(px, pz, .28, 60); }
    },
    update() {
      if (!ready || !U) return; e.setFromMatrixPosition(ctx.camera.matrixWorld); const room = ctx.sys.tower?.roomAt?.(e) ?? 'outside', show = room !== 'cellar', up = room !== 'outside' && room !== 'kitchen' && room !== 'cellar' && room !== 'lamp'; group.visible = rocks.group.visible = show; grass.update(e, show && !up && e.y < 14); if (!show) return;
      const W = state.weather; U.uGW.value.set(W.wet, W.rain, puddle, ctx.time.now % 1800); for (let i = 0; i < 4; i++) { const s = spills[i], a = ctx.time.now - s.t; U.uSpill.value[i].set(s.x, s.z, s.r * clamp(.35 + a * 1.2, 0, 1), a < 140 ? clamp(a * 4, 0, 1) * (1 - a / 140) : 0); } U.uSea.value.set(state.tide.level, W.waveH, 1, 0); U.uDrop.value = ctx.sys.sand?.uniforms ? .6 : 0; lodK = up ? .0 : 1; lods(up); rocks.update(e, up || e.y > 16);
    },
  };
}
