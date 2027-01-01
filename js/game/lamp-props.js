// Loose fuel cans you can see lying where they were put down, and the fast rope once it is bought. The cans in the shed belong to the shed.
import { MAX_LOOSE, ROPE } from './lamp-jobs.js';
export function makeProps(ctx) {
  const T = ctx.THREE, L = ctx.state.lamp, m = new T.Object3D(); let inst = null, rope = null;
  function coil() { // four loose turns on the boards, then up and over the edge of the shaft
    const p = [], r = (i) => { const q = Math.sin(i * 12.9) * 43758.5; return q - Math.floor(q); }; for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 8, k = .15 + .03 * r(i >> 3) + .012 * Math.sin(a * 1.7); p.push(new T.Vector3(Math.sin(a) * k, .016 + i / 96 * .062 + .006 * r(i), Math.cos(a) * k)); }
    for (const q of [[.16, .1, .02], [.25, .13, -.09], [.36, .1, -.22], [.46, .02, -.34], [.5, -.16, -.4], [.5, -.6, -.41]]) p.push(new T.Vector3(...q)); const g = new T.TubeGeometry(new T.CatmullRomCurve3(p), 420, .0125, 7, false), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * .35, u.getX(i) * 42);
    const mat = ctx.assets.material('cloth', { metalness: 0, color: 0x8a7a5c, roughness: .95 }); mat.metalnessMap = null; rope = new T.Mesh(g, mat); rope.name = 'fast rope'; rope.position.set(ROPE[0], ROPE[1] - .12, ROPE[2]); rope.castShadow = rope.receiveShadow = true; ctx.scene.add(rope);
  }
  return {
    async init() {
      const g = await ctx.assets.model('can'); let mesh = null; g?.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
      let geo, mat;
      if (mesh) { mesh.updateWorldMatrix(true, false); geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld); const o = ctx.assets.material('metalpaint', { vertexColors: true, metalness: 0 }); o.map = o.metalnessMap = null; o.color.setRGB(.2, .2, .2); o.name = 'can'; mat = o; }
      else { geo = new T.BoxGeometry(.34, .44, .16); geo.translate(0, .22, 0); mat = new T.MeshStandardMaterial({ color: 0x2a3330, roughness: .55, metalness: .6 }); }
      inst = new T.InstancedMesh(geo, mat, MAX_LOOSE); inst.castShadow = inst.receiveShadow = true; inst.frustumCulled = false; inst.count = 0; inst.name = 'loose cans'; ctx.scene.add(inst);
    },
    update() {
      const own = !!ctx.state.run.upgrades.rope; if (own && !rope && ctx.renderer) coil(); if (rope) rope.visible = own && ctx.state.player.room === 'lamp';
      if (!inst) return; if (inst.count !== L.loose.length || inst.count) { inst.count = L.loose.length; for (let i = 0; i < inst.count; i++) { const c = L.loose[i]; m.position.set(c.x, c.y, c.z); m.rotation.y = c.x * 7 + c.z * 3; m.updateMatrix(); inst.setMatrixAt(i, m.matrix); } inst.instanceMatrix.needsUpdate = true; }
    },
  };
}
