// Loads models, textures and JSON with progress. Missing files never stop the game: they are listed in assets.missing.
import * as THREE from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'; import { clone } from 'three/addons/utils/SkeletonUtils.js';
export function createAssets(bus) {
  const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder); gl.register(p => { p.textureLoader = new THREE.TextureLoader(gl.manager); return { name: 'img_textures' }; });   /* pictures inside models load as <img>: the published page may not fetch blob: links */ const tl = new THREE.TextureLoader();
  const models = new Map(), tex = new Map(); let total = 0, done = 0, busy = 0;
  const A = {
    missing: [], clone,
    track(p) { total++; const f = () => { done++; bus.emit('load', { done, total }); }; p.then(f, f); return p; },
    model(name) { // -> gltf {scene, animations} or null
      if (!models.has(name)) models.set(name, A.track(gl.loadAsync(`assets/models/${name}.glb`).catch(e => { A.missing.push('model ' + name); console.warn('[assets] no model', name, e?.message); return null; })));
      return models.get(name);
    },
    texture(name, { srgb = false, repeat = true } = {}) { // file stem, e.g. 'sand_col'. Returns a texture at once, filled in later
      if (tex.has(name)) return tex.get(name);
      const t = new THREE.Texture(); t.name = name; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; tex.set(name, t);
      busy++; A.track(tl.loadAsync(`assets/tex/${name}.webp`).then(s => { t.image = s.image; t.needsUpdate = true; }).catch(() => { A.missing.push('texture ' + name); console.warn('[assets] no texture', name); }).finally(() => { busy--; })); return t;
    },
    material(name, opts = {}) { // standard PBR set <name>_col/_nrm/_orm
      const { tile = 1, ...o } = opts, g = (s, srgb) => { let t = A.texture(`${name}_${s}`, { srgb }); if (tile !== 1) { const c = t.clone(); c.repeat.set(tile, tile); const w = () => { if (t.image) { c.image = t.image; c.needsUpdate = true; } else setTimeout(w, 200); }; w(); t = c; } return t; };
      const orm = g('orm'); return new THREE.MeshStandardMaterial({ name, map: g('col', true), normalMap: g('nrm'), roughnessMap: orm, metalnessMap: orm, aoMap: orm, metalness: 1, roughness: 1, ...o });
    },
    async settled(ms = 20000) { const t0 = performance.now(); while (busy > 0 && performance.now() - t0 < ms) await new Promise(r => setTimeout(r, 60)); return busy === 0; },   // every picture asked for so far is in
    async json(path) { try { return await (await fetch(path)).json(); } catch { A.missing.push('json ' + path); return null; } },
  };
  return A;
}
