// Heads in the water. Still, low, all facing the lamp. Cut from the real drowned model when there is one, so they match what comes ashore.
import * as THREE from 'three'; import { coast } from '../world/ground.js';
export function makeHeads(ctx) {
  let mesh = null, list = [], on = false, t = 0; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), s = new THREE.Vector3(), MAX = 64;
  function cut() { // take everything above the collar bones off a standing model
    for (const name of ['drowned_a', 'climber', 'sato', 'joss']) {
      const h = ctx.sys.humans?.spawn?.(name, { lod: 1 }); if (!h) continue; h.play?.('stand', { fade: 0 }); h.update?.(0, 0); h.root.updateWorldMatrix(true, true); const pos = [], nor = [], uv = [], mats = []; let head = h.bones?.head; const hp = new THREE.Vector3(); if (head) head.getWorldPosition(hp); else hp.set(0, 1.5, 0); const v = new THREE.Vector3(), inv = new THREE.Matrix4().copy(h.root.matrixWorld).invert(); hp.applyMatrix4(inv); const low = hp.y - .2; let mat = null;
      h.root.traverse(o => { if (!o.isSkinnedMesh || !/L1|L0/.test(o.name) || /L0/.test(o.name) === !!h.root.getObjectByName?.('L1_skin')) return; if (/skin/.test(o.name)) mat = o.material; const g = o.geometry, I = g.index, a = []; for (let i = 0; i < I.count; i++) { const k = I.getX(i); o.getVertexPosition(k, v); v.applyMatrix4(o.matrixWorld).applyMatrix4(inv); a.push(v.clone()); if (i % 3 === 2) { const [A, B, C] = a; if (Math.min(A.y, B.y, C.y) > low) { const dark = /hair/.test(o.name) ? .06 : /cloth/.test(o.name) ? .12 : .55; for (const w of a) { pos.push(w.x, w.y - hp.y, w.z); mats.push(dark * .8, dark * .9, dark * .86); } } a.length = 0; } } });
      h.dispose?.(); if (pos.length < 300) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(mats, 3)); g.computeVertexNormals(); return g;
    }
    const g = new THREE.SphereGeometry(.1, 20, 16), a = g.attributes.position, col = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { let x = a.getX(i) / .1, y = a.getY(i) / .1, z = a.getZ(i) / .1; const jaw = Math.max(0, -y); x *= .78 - jaw * .22; z *= z < 0 ? .95 : 1.02; y *= 1.28; const face = z < -.2 ? 1 : 0, sock = face * (Math.exp(-((Math.abs(x) - .34) ** 2 + (y - .12) ** 2) * 26)); z += sock * .22 - face * Math.exp(-(x * x * 40 + (y + .12) ** 2 * 12)) * .16; a.setXYZ(i, x * .1, y * .1 + .06, z * .1); const hair = y > .55 || z > .3, c = hair ? .03 : .42 * (1 - sock * .85); col.set([c, c * 1.05, c], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  }
  return {
    get on() { return on; }, list,
    show({ n = 46, near = 9, far = 62, angle = null, spread = Math.PI } = {}) {
      on = true; t = 0; list.length = 0; for (let i = 0, k = 0; i < n && k < 900; k++) { const a = (angle ?? 0) + (angle == null ? ctx.rng() * 6.283 : (ctx.rng() - .5) * 2 * spread); let r = 30; while (r < 120 && coast(Math.sin(a) * r, -Math.cos(a) * r) > 0) r += 1; r += near + (far - near) * Math.sqrt(ctx.rng()); const x = Math.sin(a) * r, z = -Math.cos(a) * r; if (list.some(h => (h.x - x) ** 2 + (h.z - z) ** 2 < 4)) continue; list.push({ x, z, yaw: Math.atan2(-x, z) + (ctx.rng() - .5) * .12, k: ctx.rng(), dip: 0 }); i++; }
      if (ctx.renderer && !mesh) { mesh = new THREE.InstancedMesh(cut(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: 0 }), MAX); mesh.frustumCulled = false; mesh.name = 'heads'; ctx.scene.add(mesh); } if (mesh) { mesh.visible = true; mesh.count = Math.min(MAX, list.length); } return list;
    },
    at(x, z, yaw) { const r = this.show({ n: 0 }); list.push({ x, z, yaw: yaw ?? Math.atan2(-x, z), k: .5, dip: 0 }); if (mesh) { mesh.count = 1; } return list[0]; },
    hide() { on = false; list.length = 0; if (mesh) mesh.visible = false; },
    update(dt) { if (!on || !mesh) return; t += dt; for (let i = 0; i < mesh.count; i++) { const h = list[i]; if (!h) continue; const y = ctx.sys.ocean?.height?.(h.x, h.z) ?? 0; p.set(h.x, y + .05 - h.dip + Math.sin(t * .7 + h.k * 9) * .015, h.z); e.set(.04 + h.k * .05, -h.yaw, (h.k - .5) * .14); q.setFromEuler(e); s.setScalar(.95 + h.k * .12); m.compose(p, q, s); mesh.setMatrixAt(i, m); } mesh.instanceMatrix.needsUpdate = true; },
  };
}
