// Two small things about weapons. The old axe on its peg in the workshop, free from Night 3 (spot 'work.axe'), and the name Pell scratches into a weapon at care level 3.
// makeMarks(ctx) -> { init(), update(dt), axe (the thing on the wall), cut (the scratched name on the held weapon), brand (M. PELL 1959, burned into the bat) }   Event: weapon:found{id}
import { ROOMS, TOP } from '../core/map.js'; import { makeSpots, anchorPos } from './lamp-spots.js';
const Y = ROOMS.find(r => r.id === 'workshop').y, AT = { club: [.27, .1], bat: [.36, .16], gloves: [.05, .06], axe: [.36, .11], flare: [.1, .07], harpoon: [.2, .13], shotgun: [.2, .13] };      // how far up the weapon, and how long the writing is
export function makeMarks(ctx) {
  const S = ctx.state, T = ctx.THREE, peg = anchorPos(ctx, 'tower', ['axe_peg'], .5, Y + 1.8, 3.35), here = () => S.run.night >= 3 && !S.run.endless && !S.run.weapons.axe; let axe = null, cut = null, brand = null, slow = 0, key = '', busy = false;
  const api = {
    get axe() { return axe; }, get cut() { return cut; }, get brand() { return brand; },
    init() { makeSpots(ctx).add({ id: 'work.axe', pos: (o) => { peg(o); o.y -= .35; return o; }, radius: 2.1, label: 'Take the old axe', hold: .5, when: () => here() && !S.player.carry, use() { S.run.weapons.axe = { lvl: 1 }; S.run.weapon = 'axe'; ctx.sys.body?.draw?.('axe'); ctx.sys.audio?.play?.('wood_knock', { gain: .6 }); ctx.bus.emit('weapon:found', { id: 'axe' }); } }); },
    update(dt) { if (!ctx.renderer || (slow -= dt) > 0) return; slow = .3; hang(); scratch(); },
  };
  async function hang() {
    if (axe) { axe.visible = here(); return; } if (!here() || busy) return; busy = true; const g = await ctx.assets.model('held'); let src = null; g?.scene.traverse(n => { if (!src && n.name === 'axe') src = n; }); if (!src) return;
    axe = new T.Group(); axe.name = 'the old axe'; const c = src.clone(true); c.position.set(0, 0, 0); c.rotation.set(0, Math.PI / 2, 0); c.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.multiplyScalar(.62); o.castShadow = o.receiveShadow = true; } }); axe.add(c);      // the same axe, older
    const box = new T.Box3().setFromObject(c), p = peg(new T.Vector3()), a = Math.atan2(p.x, -p.z), r = Math.hypot(p.x, p.z) - .02, up = ctx.sys.tower?.object?.('paint_tin')?.parent; axe.position.set(Math.sin(a) * r, p.y - box.max.y + .07, -Math.cos(a) * r); axe.rotation.set(0, -a, .05); if (up) { axe.position.y -= TOP; up.add(axe); } else ctx.scene.add(axe);
  }
  // The letters follow the curve of whatever part of the weapon faces him. scored: with a nail, a dark line with a bright edge. burned: a hot iron, black in a brown scorch
  function write(root, g, words, y, len, burned) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    if (burned) { x.font = '66px Fell, serif'; x.filter = 'blur(7px)'; x.fillStyle = '#4a2410'; x.fillText(words, 256, 50, 470); x.fillText(words, 256, 50, 470); x.filter = 'blur(.8px)'; x.fillStyle = '#140a05'; x.fillText(words, 256, 50, 470); x.filter = 'none'; }
    else { x.font = '70px Hand, cursive'; for (const [dx, dy, col, w] of [[2.6, 3, '#cfc3a8', 3.4], [0, 0, '#120d0a', 5]]) { x.strokeStyle = col; x.lineWidth = w; x.strokeText(words, 256 + dx, 50 + dy, 476); } }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const q = new T.PlaneGeometry(len, len * .1875, 14, 4), P = q.attributes.position, ray = new T.Raycaster(), o = new T.Vector3(), d = new T.Vector3(), parts = [], keep = g.visible; g.visible = true; root.updateMatrixWorld(true); g.traverse(m => { if (m.isMesh && m.name !== 'writing') parts.push(m); });
    let last = .03; const at = (u, v) => { o.set(u, v, .4).applyMatrix4(g.matrixWorld); d.set(0, 0, -1).transformDirection(g.matrixWorld); ray.set(o, d); const h = ray.intersectObjects(parts, false)[0]; return h ? g.worldToLocal(h.point).z : null; };
    last = at(0, y) ?? last; for (let n = 0; n < P.count; n++) { const u = -P.getY(n), v = y + P.getX(n), z = at(u, v) ?? last - .006; P.setXYZ(n, u, v, z + .0012); } q.computeVertexNormals(); g.visible = keep;
    const m = new T.Mesh(q, new T.MeshStandardMaterial({ name: 'writing', map: t, transparent: true, roughness: burned ? .9 : .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, side: T.DoubleSide })); m.name = 'writing'; g.add(m); return m;
  }
  const held = () => ctx.scene.getObjectByName('held'), part = (root, k) => root?.children.find(o => o.name === k || k === 'gloves' && /glove/.test(o.name));
  function scratch() {
    const k = S.run.weapon, root = held(); if (k === 'bat' && !brand) { const g = part(root, 'bat'); if (g?.children.length) brand = write(root, g, 'M. PELL 1959', .56, .19, true); }
    const n = S.run.weapons[k]?.name, g = n && part(root, k); if (!g || !g.children.length) { if (cut) cut.visible = false; return; } const id = k + n; if (key === id) { if (cut) cut.visible = true; return; } key = id; cut?.removeFromParent(); cut?.material.map.dispose(); cut?.geometry.dispose(); const [y, len] = AT[k] || [.15, .1]; cut = write(root, g, n, y, len);
  }
  return api;
}
