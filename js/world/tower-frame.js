// The twentieth frame in the watch room. It is empty, and every night it is a little less empty: him, in the yellow coat.
//   makeFrame(ctx, tower) -> { set(stage 0..4), update(), stage }   pictures: assets/tex/keeper_portrait.webp, five in a row (tools/blender/keeper_portrait.py)
import * as THREE from 'three';
export function makeFrame(ctx, tower) {
  const f = tower.object('photo_20'); if (!f || !tower.mats) return null; const src = tower.mats.get('atlas', { vc: false, uv1: false }), m = src.clone(); m.name = 'keeper portrait'; m.onBeforeCompile = src.onBeforeCompile; m.customProgramCacheKey = src.customProgramCacheKey; m.map = ctx.assets.texture('keeper_portrait', { srgb: true, repeat: false }); m.map.anisotropy = 8;
  const g = new THREE.PlaneGeometry(.131, .181), uv = g.attributes.uv, u0 = [0, 1, 2, 3].map(i => uv.getX(i)), p = new THREE.Mesh(g, m); p.position.z = -.0012; p.receiveShadow = true; p.userData.portrait = true; p.name = 'twentieth picture'; f.add(p);
  const api = { stage: -1, mesh: p, set(k) { if (k === api.stage) return; api.stage = k; for (let i = 0; i < 4; i++) uv.setX(i, (k + .012 + u0[i] * .976) / 5); uv.needsUpdate = true; }, update() {} };
  api.set(0); return api;
}
