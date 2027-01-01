// A man takes his cap off. hatOff(ctx, human) cuts everything that sits on his head out of his clothes and gives it back as a loose thing you can put anywhere
//   (null when he wears none, or with drawing off). hold(hat, human, 'L'|'R'|'knee') puts it in a hand or on his knees.
const HEADGEAR = /cloth|oilskin|metal/, cut = new WeakMap();
function split(ctx, mesh, head) { // geometry -> [without the hat, only the hat in head space]
  const g = mesh.geometry; let r = cut.get(g); if (r) return r; const T = ctx.THREE, J = g.attributes.skinIndex, W = g.attributes.skinWeight, I = g.index, n = I ? I.count : g.attributes.position.count, on = (i) => { let w = 0, all = 0; for (let k = 0; k < 4; k++) { const q = W.getComponent(i, k); all += q; if (J.getComponent(i, k) === head) w += q; } return w > all * .9; }, keep = [], take = [];
  for (let t = 0; t < n; t += 3) { const a = I ? I.getX(t) : t, b = I ? I.getX(t + 1) : t + 1, c = I ? I.getX(t + 2) : t + 2; (on(a) && on(b) && on(c) ? take : keep).push(a, b, c); }
  if (!take.length) { r = [null, null]; cut.set(g, r); return r; }
  const rest = new T.BufferGeometry(); for (const k in g.attributes) rest.setAttribute(k, g.attributes[k]); rest.morphAttributes = g.morphAttributes; rest.morphTargetsRelative = g.morphTargetsRelative; rest.setIndex(keep); rest.boundingSphere = g.boundingSphere; rest.boundingBox = g.boundingBox;
  const m = new T.Matrix4().multiplyMatrices(mesh.skeleton.boneInverses[head], mesh.bindMatrix), map = new Map(), pos = [], nor = [], uv = [], col = [], ix = [], v = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(m), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color;
  for (const i of take) { let k = map.get(i); if (k === undefined) { k = map.size; map.set(i, k); v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); if (U) uv.push(U.getX(i), U.getY(i)); if (C) for (let k = 0; k < C.itemSize; k++) col.push(C.getComponent(i, k)); } ix.push(k); }
  const hat = new T.BufferGeometry(); /* the colour needs all four numbers: these materials only read it with its shade in the fourth */ hat.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); hat.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); if (U) hat.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); if (C) hat.setAttribute('color', new T.Float32BufferAttribute(col, C.itemSize)); hat.setIndex(ix); r = [rest, hat]; cut.set(g, r); return r;
}
export function hatOff(ctx, h) {
  if (!ctx.renderer || !h?.skinned || h.hatless) return null; const T = ctx.THREE, g = new T.Group(); g.name = 'hat'; let any = false;
  for (const m of h.skinned) { if (!HEADGEAR.test(m.material?.name || m.name) && !HEADGEAR.test(m.name)) continue; const head = m.skeleton.bones.indexOf(h.bones.head); if (head < 0) continue; const [rest, hat] = split(ctx, m, head); if (!hat) continue; m.geometry = rest; if (/L1/.test(m.name + (m.parent?.name || ''))) continue; const q = new T.Mesh(hat, m.material); q.castShadow = true; q.userData.hat = true; g.add(q); any = true; }
  if (!any) return null; h.hatless = true;
  // the middle of it goes to the group's own centre, brim down
  const box = new T.Box3().setFromObject(g), c = box.getCenter(new T.Vector3()); for (const q of g.children) q.position.set(-c.x, -box.min.y, -c.z); return g;
}
export function hold(hat, h, where = 'L') {
  if (!hat) return; h.root.updateWorldMatrix(true, true); if (where === 'knee') { h.root.add(hat); hat.position.set(0, .13 * h.size, -.40 * h.size); hat.rotation.set(-.1, .25, 0); return; }
  const b = h.bones['hand' + where], p = b.getWorldPosition(hat.position.clone()); h.root.worldToLocal(p); h.root.add(hat); hat.position.set(p.x * .7, p.y - .03, p.z - .13); hat.rotation.set(-1.25, where === 'L' ? .4 : -.4, 0); hat.updateWorldMatrix(true, false); b.attach(hat);      // crown outwards, held by the brim against his coat
}
