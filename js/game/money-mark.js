// Two small things about weapons. The old axe on its peg in the workshop, free from Night 3 (spot 'work.axe'), and the name Pell scratches into a weapon at care level 3.
// makeMarks(ctx) -> { init(), update(dt), axe (the thing on the wall), cut (the scratched name, a decal on the held weapon) }   Event: weapon:found{id}
import { ROOMS, TOP } from '../core/map.js'; import { makeSpots, anchorPos } from './lamp-spots.js';
const Y = ROOMS.find(r => r.id === 'workshop').y, AT = { club: [.27, .1], bat: [.36, .15], gloves: [.05, .06], axe: [.16, .12], flare: [.1, .07], harpoon: [.2, .13], shotgun: [.2, .13] };      // how far up the weapon, and how long the writing is
export function makeMarks(ctx) {
  const S = ctx.state, T = ctx.THREE, peg = anchorPos(ctx, 'tower', ['axe_peg'], .5, Y + 1.8, 3.35), here = () => S.run.night >= 3 && !S.run.endless && !S.run.weapons.axe; let axe = null, cut = null, slow = 0, key = '', busy = false;
  const api = {
    get axe() { return axe; }, get cut() { return cut; },
    init() { makeSpots(ctx).add({ id: 'work.axe', pos: (o) => { peg(o); o.y -= .35; return o; }, radius: 2.1, label: 'Take the old axe', hold: .5, when: () => here() && !S.player.carry, use() { S.run.weapons.axe = { lvl: 1 }; S.run.weapon = 'axe'; ctx.sys.body?.draw?.('axe'); ctx.sys.audio?.play?.('wood_knock', { gain: .6 }); ctx.bus.emit('weapon:found', { id: 'axe' }); } }); },
    update(dt) { if (!ctx.renderer || (slow -= dt) > 0) return; slow = .3; hang(); scratch(); },
  };
  async function hang() {
    if (axe) { axe.visible = here(); return; } if (!here() || busy) return; busy = true; const g = await ctx.assets.model('held'); let src = null; g?.scene.traverse(n => { if (!src && n.name === 'axe') src = n; }); if (!src) return;
    axe = new T.Group(); axe.name = 'the old axe'; const c = src.clone(true); c.position.set(0, 0, 0); c.rotation.set(0, Math.PI / 2, 0); c.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.multiplyScalar(.62); o.castShadow = o.receiveShadow = true; } }); axe.add(c);      // the same axe, older
    const box = new T.Box3().setFromObject(c), p = peg(new T.Vector3()), a = Math.atan2(p.x, -p.z), r = Math.hypot(p.x, p.z) - .02, up = ctx.sys.tower?.object?.('paint_tin')?.parent; axe.position.set(Math.sin(a) * r, p.y - box.max.y + .07, -Math.cos(a) * r); axe.rotation.set(0, -a, .05); if (up) { axe.position.y -= TOP; up.add(axe); } else ctx.scene.add(axe);
  }
  // the letters are scored with a nail: a dark line with a bright edge, laid on whatever part of the weapon faces him
  function scratch() {
    const k = S.run.weapon, n = S.run.weapons[k]?.name, root = n && ctx.scene.getObjectByName('held'), g = root?.children.find(o => o.name === k || k === 'gloves' && /glove/.test(o.name)); if (!g || !g.children.length) { if (cut) cut.visible = false; return; } const id = k + n; if (key === id) { if (cut) cut.visible = true; return; } key = id; cut?.removeFromParent();
    const c = document.createElement('canvas'); c.width = 256; c.height = 48; const x = c.getContext('2d'); x.font = '34px Hand, cursive'; x.textAlign = 'center'; x.lineJoin = 'round'; for (const [dx, dy, col, w] of [[1.6, 1.8, '#cfc3a8', 2.2], [0, 0, '#120d0a', 3]]) { x.strokeStyle = col; x.lineWidth = w; x.strokeText(n, 128 + dx, 36 + dy, 246); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    const [y, len] = AT[k] || [.15, .1], keep = g.visible, ray = new T.Raycaster(), o = new T.Vector3(0, y, .4), d = new T.Vector3(0, 0, -1); g.visible = true; root.updateMatrixWorld(true); o.applyMatrix4(g.matrixWorld); d.transformDirection(g.matrixWorld); ray.set(o, d); const hit = ray.intersectObject(g, true)[0]; g.visible = keep; const z = hit ? g.worldToLocal(hit.point.clone()).z : .03;
    cut = new T.Mesh(new T.PlaneGeometry(len, len * .19), new T.MeshStandardMaterial({ name: 'scratched name', map: t, transparent: true, roughness: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, side: T.DoubleSide })); cut.rotation.set(0, 0, Math.PI / 2); cut.position.set(0, y, z + .0016); g.add(cut);
  }
  return api;
}
