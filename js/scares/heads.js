// Heads in the water. Still, low, all facing the lamp.
// show({n, near, far, angle, spread}) puts out a crowd: one cheap head cut from a real drowned sailor, drawn many times.   at(x, z, yaw) puts out one: a whole man, standing in the sea up to his chin.
// Round the one man the water makes slow rings, so he can be found from the top of the tower.
// light(k) 0..1: how much of the passing beam is on him (he is too far out for a real lamp)   hide()   update(dt)   on   list [{x, z, yaw}]
import * as THREE from 'three'; import { coast } from '../world/ground.js';
const MEN = ['sailor2', 'sailor4', 'sailor1', 'climber', 'keeper'];
export function makeHeads(ctx) {
  let mesh = null, man = null, ring = null, lift = null, tall = 1.55, list = [], on = false, t = 0; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), s = new THREE.Vector3(), MAX = 64, step = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function finish(pos, col, idx) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  function cut() { // the skin of the head and neck of a standing man, seams closed, wet hair painted on where the hair is
    for (const name of MEN) {
      const h = ctx.sys.humans?.spawn?.(name, { lod: 1 }); if (!h) continue; h.play?.('stand', { fade: 0 }); h.update?.(0, 0); h.root.updateWorldMatrix(true, true); const inv = h.root.matrixWorld.clone().invert(), hp = new THREE.Vector3(0, 1.5, 0), v = new THREE.Vector3(), pos = [], col = [], idx = [], seen = new Map(); if (h.bones?.head) h.bones.head.getWorldPosition(hp); hp.applyMatrix4(inv);
      h.root.traverse(o => { if (!o.isSkinnedMesh || o.name !== 'L1_skin') return; const I = o.geometry.index, tri = []; for (let i = 0; i < I.count; i++) { const k = I.getX(i); o.getVertexPosition(k, v); v.applyMatrix4(o.matrixWorld).applyMatrix4(inv); tri.push(v.x - hp.x, v.y - hp.y, v.z - hp.z); if (i % 3 < 2) continue; if (Math.min(tri[1], tri[4], tri[7]) > -.2 && Math.max(Math.abs(tri[0]), Math.abs(tri[3]), Math.abs(tri[6])) < .2) for (let c = 0; c < 9; c += 3) { const x = tri[c], y = tri[c + 1], z = tri[c + 2], key = Math.round(x * 2e3) + ',' + Math.round(y * 2e3) + ',' + Math.round(z * 2e3); let n = seen.get(key); if (n === undefined) { seen.set(key, n = pos.length / 3); pos.push(x, y, z); const w = .36 * (1 - .93 * step(-.02, .03, y - .135 + Math.max(0, z + .02) * 1.1)); col.push(w * .86, w, w * .96); } idx.push(n); } tri.length = 0; } });
      h.dispose?.(); if (idx.length > 300) return finish(pos, col, idx);
    }
    const g = new THREE.SphereGeometry(.1, 20, 16), a = g.attributes.position, col = []; for (let i = 0; i < a.count; i++) { let x = a.getX(i) / .1, y = a.getY(i) / .1, z = a.getZ(i) / .1; const jaw = Math.max(0, -y); x *= .78 - jaw * .22; y *= 1.28; a.setXYZ(i, x * .1, y * .1 + .06, z * .1); const c = y > .55 || z > .3 ? .03 : .36; col.push(c * .86, c, c * .96); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  }
  function rings() { // a soft disc that lies on the waves, with three broken rings of foam
    const n = 128, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x + .5) / n * 2 - 1, v = (y + .5) / n * 2 - 1, r = Math.hypot(u, v), a = Math.atan2(v, u), w = r + .02 * Math.sin(a * 5 + r * 9) + .012 * Math.sin(a * 13 + 2), b = .55 + .45 * Math.sin(a * 7 + w * 20) * Math.sin(a * 3 + 1), k = (Math.exp(-(((w - .2) / .05) ** 2)) + .75 * Math.exp(-(((w - .47) / .04) ** 2)) * b + .5 * Math.exp(-(((w - .76) / .045) ** 2)) * b) * step(1, .8, r), i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = 255 * Math.min(1, k); }
    const tx = new THREE.DataTexture(d, n, n); tx.minFilter = tx.magFilter = THREE.LinearFilter; tx.needsUpdate = true; const g = new THREE.PlaneGeometry(4.4, 4.4, 7, 7).rotateX(-Math.PI / 2), o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tx, color: 0xc2cdc8, roughness: .9, metalness: 0, transparent: true, depthWrite: false, opacity: .7, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); o.frustumCulled = false; o.name = 'rings in the water'; o.renderOrder = 3; ctx.scene.add(o); return o;
  }
  const gone = () => { man?.dispose?.(); man = null; lift?.end(); lift = null; if (ring) ring.visible = false; };
  return {
    get on() { return on; }, get man() { return man; }, list,
    show({ n = 46, near = 9, far = 62, angle = null, spread = Math.PI } = {}) {
      on = true; t = 0; gone(); list.length = 0; for (let i = 0, k = 0; i < n && k < 900; k++) { const a = (angle ?? 0) + (angle == null ? ctx.rng() * 6.283 : (ctx.rng() - .5) * 2 * spread); let r = 30; while (r < 120 && coast(Math.sin(a) * r, -Math.cos(a) * r) > 0) r += 1; r += near + (far - near) * Math.sqrt(ctx.rng()); const x = Math.sin(a) * r, z = -Math.cos(a) * r; if (list.some(h => (h.x - x) ** 2 + (h.z - z) ** 2 < 4)) continue; list.push({ x, z, yaw: Math.atan2(-x, z) + (ctx.rng() - .5) * .12, k: ctx.rng(), dip: 0 }); i++; }
      if (ctx.renderer && !mesh) { mesh = new THREE.InstancedMesh(cut(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: 0 }), MAX); mesh.frustumCulled = false; mesh.name = 'heads'; ctx.scene.add(mesh); } if (mesh) { mesh.visible = true; mesh.count = Math.min(MAX, list.length); } return list;
    },
    at(x, z, yaw) { // he is the same man every time, and he does not swim
      on = true; list.length = 0; list.push({ x, z, yaw: yaw ?? Math.atan2(-x, z), k: .5, dip: 0 }); if (mesh) mesh.visible = false;
      if (ctx.renderer && !man) { const n = MEN.find(k => ctx.sys.humans?.has?.(k)); man = n ? ctx.sys.humans.spawn(n, { lod: 0, skin: 'dead', breath: 0, sway: .1, blinks: 0 }) : null; if (man) { lift = ctx.sys.scares?.kit?.lift?.(man, 5) || null; man.play?.('stand', { fade: 0 }); man.update?.(0, 0); man.root.updateWorldMatrix(true, true); tall = man.bones?.head ? man.bones.head.getWorldPosition(p).y - man.root.position.y : 1.55; } }
      if (man) { man.yaw = list[0].yaw; man.root.rotation.y = -man.yaw; man.root.position.set(x, -tall, z); man.was?.copy?.(man.root.position); man.root.visible = true; ring ||= rings(); ring.position.set(x, 0, z); ring.visible = true; } return list[0];
    },
    light(k) { lift?.(k); if (ring) ring.material.color.setRGB(.54, .61, .58).multiplyScalar(1 + 7 * k); },
    hide() { on = false; list.length = 0; gone(); if (mesh) mesh.visible = false; },
    update(dt) {
      if (!on) return; t += dt; if (man) { const h = list[0], y = ctx.sys.ocean?.height?.(h.x, h.z) ?? 0; man.root.position.set(h.x, y - tall + .075 + Math.sin(t * .7) * .012, h.z); const a = ring.geometry.attributes.position, k = .86 + .14 * Math.sin(t * .55); ring.scale.set(k, 1, k); ring.material.opacity = .62 + .14 * Math.sin(t * .55 + 2); for (let i = 0; i < a.count; i++) a.setY(i, (ctx.sys.ocean?.height?.(h.x + a.getX(i) * k, h.z + a.getZ(i) * k) ?? 0) + .035); a.needsUpdate = true; return; } if (!mesh?.visible) return;
      for (let i = 0; i < mesh.count; i++) { const h = list[i]; if (!h) continue; const y = ctx.sys.ocean?.height?.(h.x, h.z) ?? 0; p.set(h.x, y + .05 - h.dip + Math.sin(t * .7 + h.k * 9) * .015, h.z); e.set(.04 + h.k * .05, -h.yaw, (h.k - .5) * .14); q.setFromEuler(e); s.setScalar(.95 + h.k * .12); m.compose(p, q, s); mesh.setMatrixAt(i, m); } mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
