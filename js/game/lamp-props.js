// Loose fuel cans you can see lying where they were put down. The cans in the shed belong to the shed.
import { MAX_LOOSE } from './lamp-jobs.js';
export function makeProps(ctx) {
  const T = ctx.THREE, L = ctx.state.lamp, m = new T.Object3D(); let inst = null;
  return {
    async init() {
      const g = await ctx.assets.model('can'); let mesh = null; g?.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
      let geo, mat;
      if (mesh) { mesh.updateWorldMatrix(true, false); geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld); const o = ctx.assets.material('metalpaint', { vertexColors: true, metalness: 0 }); o.map = o.metalnessMap = null; o.color.setRGB(.2, .2, .2); o.name = 'can'; mat = o; }
      else { geo = new T.BoxGeometry(.34, .44, .16); geo.translate(0, .22, 0); mat = new T.MeshStandardMaterial({ color: 0x2a3330, roughness: .55, metalness: .6 }); }
      inst = new T.InstancedMesh(geo, mat, MAX_LOOSE); inst.castShadow = inst.receiveShadow = true; inst.frustumCulled = false; inst.count = 0; inst.name = 'loose cans'; ctx.scene.add(inst);
    },
    update() {
      if (!inst) return; if (inst.count !== L.loose.length || inst.count) { inst.count = L.loose.length; for (let i = 0; i < inst.count; i++) { const c = L.loose[i]; m.position.set(c.x, c.y, c.z); m.rotation.y = c.x * 7 + c.z * 3; m.updateMatrix(); inst.setMatrixAt(i, m.matrix); } inst.instanceMatrix.needsUpdate = true; }
    },
  };
}
