// The lighthouse. Loads tower.glb (rooms, stairs, lamp room) and tower_ext.glb (outside), gives them materials and baked light,
// shows only what can be seen, answers for names and rooms, and runs its moving parts.
// API (INTERFACES.md): rooms[] {id,y,r}, roomAt(pos) -> id | 'balcony' | 'outside', anchor(name,out) -> out or null, object(name) -> Object3D or null,
//   setRoomLight(id, 0..1 | null = automatic), openDoor(id, 0..1): 'front' 'trapdoor' 'balcony' and the landing doors 'workshop'..'service'
// Extra, for the story, the scares and the enemies:
//   bar(on) slot(on) turnHandle(s) openWindows(metres) handprint(on) footprints(on) decal('footprints'|'eyes_shut'|'fish', room, on) headPhoto(on)
//   puddle(x,y,z) dim(to, seconds) breakPane(0..7) mendPanes() board(room,'a'|'b',on) kick(room|null, vx, vz) swings the lamps
//   chainLaid(on) chain and padlock put down beside the hatch  mug(on) false: cold, it stands there and no longer steams   names: window_<room>_a|b and ..._out.  doorOpen(id) -> 0..1.  seesOutside: false when nothing outdoors is on screen
//   roomLight(id) -> how bright a room's lamps burn now.  lightOff[id] = true keeps a room's lamps off.
import * as THREE from 'three'; import { TOP, ROOMS, LAMP_Y } from '../core/map.js';
import { makeMats, TILE_OF } from './tower-mats.js'; import { makeVis, roomAt, UP, DECK, theta } from './tower-vis.js'; import { makeParts } from './tower-parts.js'; import { makeExtras } from './tower-extras.js'; import { makeLight } from './tower-light.js';

// Names other systems ask for -> names in the model.
const ALIAS = {
  'lamp.switch': 'big_switch', switch: 'big_switch', bigSwitch: 'big_switch', 'lamp.bulb': 'bulb_change', bulb: 'bulb_change', 'lamp.shaft': 'shaft_lamp', 'shaft.lamp': 'shaft_lamp', 'lamp.wheel': 'wheel', lampwheel: 'wheel', lens: 'lens_centre',
  'service.fusebox': 'fusebox', fuses: 'fusebox', 'service.handtank': 'hand_tank', handtank: 'hand_tank', handTank: 'hand_tank', 'kitchen.winch': 'kitchen_winch', 'winch.kitchen': 'kitchen_winch', 'service.winch': 'winch_crank', 'winch.service': 'winch_crank',
  'workshop.vice': 'vice', 'workshop.bench': 'workbench', bench: 'workbench', 'workshop.wire': 'wire', 'workshop.tin': 'paint_tin', tin: 'paint_tin', 'kitchen.stove': 'stove', soup: 'pot', 'kitchen.drawer': 'drawer', 'door.handle': 'door_handle', door: 'door_handle', 'door.bar': 'door_bar', bar: 'door_bar',
  'radio.set': 'radio', 'radio.tape': 'passenger_list', 'bunk.pillow': 'pillow', 'bunk.hook': 'coat_hook', hook: 'coat_hook', bookstand: 'book', 'watch.desk': 'desk', bunk_5: 'bed_5', chair_cellar: 'silas_chair', chair_table: 'chair_3', chair_radio: 'radio_chair', handprint: 'handprint', cradle: 'cradle_kitchen', 'lamp.cradle': 'cradle_lamp', 'kitchen.cradle': 'cradle_kitchen', stairs: 'landing_workshop',
};
const LIFT = { workbench: 1, stove: .85, desk: .85, sink: .9, radio: 1.1, bed_5: .5, fusebox: 0, hand_tank: .15, book: .05, wheel: 0, table: .8 }; // static names stand on the floor: lift the mark to where the hand goes

export default function create(ctx) {
  const anchors = new Map(), objects = new Map(), groups = new Map(), root = new THREE.Group(); root.name = 'tower'; const S = ctx.state, v = new THREE.Vector3(), box = new THREE.Box3();
  const api = { rooms: ROOMS.map(({ id, y, r }) => ({ id, y, r })), roomAt, ready: false, seesOutside: true, lightOff: {}, root };
  let mats = null, vis = null, parts = null, extras = null, light = null, cols = 0;
  api.object = (n) => objects.get(n) || objects.get(ALIAS[n]) || null;
  api.anchor = (name, out) => { // exact name, alias, or 'room.name'. null when there is no such thing
    const pn = PANE.exec(name), n = pn ? 'pane_' + (pn[1] & 7) : anchors.has(name) ? name : ALIAS[name] ?? (name.includes('.') ? name.slice(name.indexOf('.') + 1) : name), a = anchors.get(n) ?? anchors.get(ALIAS[n]); if (!a) return null;
    out ??= new THREE.Vector3(); if (a.obj && a.obj.parent) { a.obj.updateWorldMatrix(true, false); out.setFromMatrixPosition(a.obj.matrixWorld); } else out.copy(a.p); out.y += a.up; return out;
  };
  const PANE = /^(?:lamp\.)?pane[._](\d)$/;
  api.names = () => [...anchors.keys()];

  function take(gltf, out) {
    const top = gltf.scene.getObjectByName('tower') || gltf.scene; gltf.scene.updateMatrixWorld(true); root.position.y = TOP; const drop = [], P = ctx.sys.physics, phys = [];
    for (const g of [...top.children]) { groups.set(g.name, g); root.add(g); }
    root.updateMatrixWorld(true);
    for (const [, g] of groups) g.traverse((o) => {
      if (o.userData.seen) return; const u = o.userData;
      if (o.isMesh || o.isGroup && o.name.startsWith('col_')) {
        if (o.name.startsWith('col_') || o.parent?.name.startsWith?.('col_')) { if (o.isMesh) { phys.push(o); } drop.push(o); return; }
      }
      if (o.isMesh) { u.seen = true; const at = o.geometry.attributes, old = o.material.name; if (mats) { o.material = mats.get(old, { vc: !!at.color, uv1: !!at.uv1, out }); const clear = o.material.transparent; o.castShadow = !clear && !old.startsWith('glow'); o.receiveShadow = !clear; if (clear) o.renderOrder = old.startsWith('atlas_decal') ? 1 : old.startsWith('lensglass') ? 2 : 3; } return; }
      if (u.anchor || u.static) { anchors.set(o.name, { p: o.getWorldPosition(new THREE.Vector3()), obj: null, up: LIFT[o.name] || 0 }); if (u.static) objects.set(o.name, o); drop.push(o); }
      else if (u.size && !groups.has(o.name)) { objects.set(o.name, o); anchors.set(o.name, { p: o.getWorldPosition(new THREE.Vector3()), obj: o, up: LIFT[o.name] || 0 }); if (u.hide) o.visible = false; }
    });
    for (const o of phys) { o.updateWorldMatrix(true, false); const src = o.userData.surface ? o.userData : o.parent.userData, s = src.surface; P?.addStatic?.({ geometry: o.geometry, matrixWorld: o.matrixWorld.clone() }, { surface: s, room: src.room, sight: s !== 'glass' }); cols++; }
    for (const o of drop) { const keep = objects.get(o.name) === o; if (keep) { o.getWorldPosition(v); o.removeFromParent(); o.position.copy(v); } else o.removeFromParent(); }
  }

  api.init = async () => {
    const [a, b, info] = await Promise.all([ctx.assets.model('tower'), ctx.assets.model('tower_ext'), ctx.assets.json('assets/models/tower_light.json')]); ctx.scene.add(root);
    if (ctx.renderer) mats = makeMats(ctx); if (a) take(a, false); if (b) take(b, true);
    for (const [n, o] of objects) { const p = o.userData.parent && objects.get(o.userData.parent); if (p && p !== o && o.parent) { o.updateWorldMatrix(true, false); p.attach(o); } if (o.userData.shaft && o.parent) root.attach(o); }
    for (const id of UP.slice(1, 6)) { const d = objects.get('door_' + id); if (!d) continue; d.updateWorldMatrix(true, true); box.makeEmpty(); const inv = d.matrixWorld.clone().invert(); d.traverse(m => { if (m.isMesh) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld.clone().premultiply(inv))); } }); d.userData.mid = box.getCenter(new THREE.Vector3()).applyMatrix4(d.matrixWorld); const s = box.getSize(new THREE.Vector3()), wide = s.x > s.z; d.userData.half = (wide ? s.x : s.z) / 2; d.userData.heading = -d.rotation.y + (wide ? 0 : Math.PI / 2); }
    sort();
    root.traverse(o => { o.updateMatrix(); if (o.isMesh) o.matrixAutoUpdate = false; });
    parts = makeParts(ctx, (n) => objects.get(n) || null, null); parts.init(); vis = makeVis(groups, parts.doorNow); light = makeLight(ctx, { mats, info, anchors, parts, objects, api }); extras = makeExtras(ctx, { mats, root, groups, objects, anchors, parts, api });
    if (ctx.renderer) hull(); for (let k = 0; k < 8; k++) anchors.set('pane_' + k, { p: new THREE.Vector3(Math.sin(k * Math.PI / 4) * 2.55, DECK + 1.5, -Math.cos(k * Math.PI / 4) * 2.55), obj: null, up: 0 }); for (const [a_, b_] of [['rope', 'winch_pulley'], ['lamp.rope', 'winch_pulley']]) if (anchors.has(b_)) anchors.set(a_, anchors.get(b_)); anchors.set('bulb_change', anchors.get('bulb_change') || { p: new THREE.Vector3(.67, DECK + 1.75, -.67), obj: null, up: 0 });
    Object.assign(api, { openDoor: parts.openDoor, doorOpen: parts.doorNow, bar: parts.bar, slot: parts.slot, turnHandle: parts.turnHandle, openWindows: parts.openWindows, chainLaid: parts.chainLaid, mug: (on = true) => extras.api.steam(on), kick: parts.kick, setRoomLight: light.set, roomLight: light.level, dim: light.dim }, extras.api);
    api.vis = vis; api.parts = parts; api.mats = mats; api.light = light; api.colliders = cols; api.ready = !!a; if (!a) console.warn('[tower] no model: the tower is not there');
    ctx.sys.interact?.add?.({ id: 'door.balcony', pos: (o) => o.set(-2.5, DECK + 1.1, 0), radius: 1.5, label: () => parts.doorNow('balcony') > .5 ? 'Close the balcony door' : 'Open the balcony door', when: () => Math.abs(S.player.y - DECK) < 1, use() { parts.openDoor('balcony', parts.doorNow('balcony') > .5 ? 0 : 1); ctx.sys.audio?.play?.('door_iron', { pos: v.set(-2.5, DECK + 1, 0), gain: .6 }); } });
  };
  // The front door belongs to inside and outside alike; loose things go in a group of their own so a room seen only through the shaft can leave them out.
  function sort() {
    const f = new THREE.Group(); f.name = 'front'; root.add(f); groups.set('front', f); for (const n of ['front_door', 'door_frame']) { const d = objects.get(n); if (d) f.attach(d); }
    const leaf = objects.get('front_door'); if (leaf && ctx.renderer) { // dark core of the door, so no sky shows between its planks. Open at the slot
      const Q = [[-1.295, 0, 0, 1.6], [-1.295, 1.68, 0, 2.9], [-1.295, 1.6, -.78, 1.68], [-.52, 1.6, 0, 1.68]], P = [], I = []; for (const [x0, y0, x1, y1] of Q) { const n = P.length / 3; P.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0); I.push(n, n + 1, n + 2, n, n + 2, n + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x010101, side: THREE.DoubleSide })); m.name = 'door core'; leaf.add(m); }
    const ha = new THREE.Group(); ha.name = 'hatch'; root.add(ha); groups.set('hatch', ha); for (const n of ['trapdoor_n', 'trapdoor_s', 'trapdoor_chain', 'padlock']) { const t = objects.get(n); if (t) ha.attach(t); } // and the hatch to kitchen and cellar
    for (const [id, g] of groups) { if (!id.startsWith('room_')) continue; const m = new THREE.Group(); m.name = 'loose_' + id.slice(5); for (const c of [...g.children]) if (!c.name.startsWith('static_') && !/^(win|pane|lens|door|balcony)_?/.test(c.name)) m.add(c); g.add(m); g.userData.loose = m; }
    if (ctx.renderer) { liner(); const mt = new THREE.MeshBasicMaterial({ color: 0x010101, side: THREE.DoubleSide }), ge = new THREE.CircleGeometry(.56, 24).rotateX(Math.PI / 2); for (let i = 1; i < 7; i++) { const p = new THREE.Mesh(ge, mt); p.position.y = i * 3.6 - .17; p.name = 'plug_' + i; root.add(p); groups.set(p.name, p); } }
  }
  // A black lining between the inner and the outer wall, open only at the windows and the front door: a hairline joint between two pieces shows dark, never sky.
  function liner() {
    const P = [], I = [], V = (a, r, y) => { P.push(Math.sin(a) * r, y, -Math.cos(a) * r); return P.length / 3 - 1; }, quad = (a0, a1, r0, y0, r1, y1) => { const a = V(a0, r0, y0), b = V(a1, r0, y0), c = V(a1, r1, y1), d = V(a0, r1, y1); I.push(a, b, c, a, c, d); };
    for (let i = -1; i < 6; i++) {
      const r = (i < 0 ? ROOMS.find(q => q.id === 'cellar').r : ROOMS.find(q => q.id === UP[i]).r) + .12, y0 = i < 0 ? -4.75 : i * 3.6 - (i ? .02 : .5), y1 = i < 0 ? -.5 : i * 3.6 + 3.58, cut = new Set([0, Math.PI * 2]), holes = i < 0 ? [] : [[theta(i) + .349, .68 / r, i * 3.6 + .88, i * 3.6 + 2.72], [theta(i) + 3.403, .68 / r, i * 3.6 + .88, i * 3.6 + 2.72]];
      if (i === 0) holes.push([Math.PI, .9 / r, -.2, 3.12]); const TAU = Math.PI * 2, W = (a) => ((a % TAU) + TAU) % TAU; for (const h of holes) { cut.add(W(h[0] - h[1])); cut.add(W(h[0] + h[1])); } for (let k = 1; k < 36; k++) cut.add(k * TAU / 36); const A = [...cut].sort((a, b) => a - b);
      for (let k = 0; k + 1 < A.length; k++) { const m = (A[k] + A[k + 1]) / 2, h = holes.find(h => Math.abs(W(m - h[0] + Math.PI) - Math.PI) < h[1]); if (h) { quad(A[k], A[k + 1], r, y0, r, h[2]); quad(A[k], A[k + 1], r, h[3], r, y1); } else quad(A[k], A[k + 1], r, y0, r, y1); quad(A[k], A[k + 1], r, y1, i < 5 ? ROOMS.find(q => q.id === UP[i + 1]).r + .12 : r - .2, y1); if (i < 0) quad(A[k], A[k + 1], .01, y0, r, y0); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x010101, side: THREE.DoubleSide, fog: false })); m.name = 'liner'; root.add(m); groups.set('liner', m);
  }
  // An unseen barrel that throws the tower's moon shadow even while the outside is not drawn. It casts only from its outer side, so lights within pass.
  function hull() { const m = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, shadowSide: THREE.FrontSide }), pts = []; for (let i = 0; i <= 8; i++) { const y = i * 2.7; pts.push(new THREE.Vector2(3.35 + 1.1 * (1 - y / 21.6) ** 1.7, y)); } pts.push(new THREE.Vector2(.01, 21.6)); const h = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), m); h.castShadow = true; h.name = 'tower shadow'; h.renderOrder = -99; h.matrixAutoUpdate = false; h.updateMatrix(); root.add(h); }

  api.reset = () => { parts?.reset(); light?.reset(); extras?.reset(); };
  api.fixed = (dt) => { parts?.fixed(dt); light?.fixed(dt); };
  api.update = (dt) => { if (!parts) return; parts.update(dt); light.update(dt); extras.update(dt); if (ctx.camera) { ctx.camera.updateMatrixWorld(); vis.update(ctx.camera, S); api.seesOutside = vis.sees; } };
  ctx.bus.on('stir:lurch', () => parts?.kick(null, .5, .35)); ctx.bus.on('lightning', (e) => { if (e?.tower) parts?.kick(null, .35, -.3); }); ctx.bus.on('enemy:spawn', () => parts?.kick('workshop', .12, .1)); ctx.bus.on('enemy:glass', () => parts?.kick(null, .2, .1)); ctx.bus.on('door:slam', () => parts?.kick('kitchen', .2, .25));
  return api;
}
export { TILE_OF, LAMP_Y };
