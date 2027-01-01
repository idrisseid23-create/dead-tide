// The torch on someone very near. A metre away its light would burn a face or a chest to a flat white disc, so he turns the beam down with his
// fingers as they come close: from 2.2 m inwards a person stays about as bright as he was at 2.2 m.
//   makeTorch(ctx) -> { k }   drawing only. It follows lights.sync(), which sets the torch just before a frame is drawn. Kneeling to a body has its own way (bodies-look.js).
const NEAR = 2.2, WIDE = .42, BONES = ['head', 'chest', 'hips', 'shinL', 'handL', 'handR'];
export function makeTorch(ctx) {
  const V = ctx.THREE.Vector3, dir = new V(), p = new V(); const api = { k: 1 }, L0 = ctx.sys.lights, flash = L0?.flash; if (!ctx.renderer || !flash || !L0.sync) return api; const sync = L0.sync; L0.sync = function (dt) { sync.call(L0, dt); if (ctx.camHold) return; if (!ctx.sys.bodies?.look?.torch(flash)) update(dt); };
  function update(dt) {
    let d = NEAR;
    if (ctx.state.player.flash) {
      dir.subVectors(flash.target.position, flash.position).normalize(); const o = flash.position, L = ctx.sys.humans?.live || [];
      for (let i = 0; i < L.length; i++) {
        const h = L[i], r = h.root; if (h.name === 'keeper' || h.dead || !r.visible || Math.abs(r.position.x - o.x) > 3.4 || Math.abs(r.position.z - o.z) > 3.4 || Math.abs(r.position.y - o.y) > 3) continue;
        for (let j = 0; j < BONES.length; j++) { const b = h.bones?.[BONES[j]]; if (!b) continue; const e = b.matrixWorld.elements; p.set(e[12] - o.x, e[13] - o.y, e[14] - o.z); const along = p.dot(dir); if (along < .12 || along > d + .2) continue; p.addScaledVector(dir, -along); if (p.lengthSq() < (WIDE + along * .1) ** 2) d = Math.min(d, Math.max(.3, along - .14)); }
      }
    }
    const want = (d / NEAR) ** 2; api.k += (want - api.k) * (1 - Math.exp(-dt * (want < api.k ? 14 : 5))); if (api.k < .995) flash.intensity *= api.k;
  }
  return api;
}
