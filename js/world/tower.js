// The lighthouse. Loads tower.glb (rooms, stairs, lamp room) and tower_ext.glb (outside), gives them materials and baked light,
// shows only what can be seen, answers for names and rooms, and runs its moving parts.
// API (INTERFACES.md): rooms[] {id,y,r}, roomAt(pos) -> id | 'balcony' | 'outside', anchor(name,out) -> out or null, object(name) -> Object3D or null,
//   setRoomLight(id, 0..1 | null = automatic), openDoor(id, 0..1): 'front' 'trapdoor' 'balcony' and the landing doors 'workshop'..'service'
// Extra, for the story, the scares and the enemies:
//   bar(on) slot(on) turnHandle(s) openWindows(metres) handprint(on) footprints(on) decal('footprints'|'eyes_shut'|'fish', room, on) headPhoto(on)
//   puddle(x,y,z) dim(to, seconds) breakPane(0..7) mendPanes() board(room,'a'|'b',on) kick(room|null, vx, vz) swings the lamps
//   windowAt(room) names: window_<room>_a|b and ..._out.  doorOpen(id) -> 0..1.  seesOutside: false when nothing outdoors is on screen
//   roomLight(id) -> how bright a room's lamps burn now.  lightOff[id] = true keeps a room's lamps off.
import * as THREE from 'three'; import { TOP, ROOMS, LAMP_Y } from '../core/map.js';
import { makeMats, TILE_OF } from './tower-mats.js'; import { makeVis, roomAt, UP, DECK } from './tower-vis.js'; import { makeParts } from './tower-parts.js'; import { makeExtras } from './tower-extras.js'; import { makeLight } from './tower-light.js';

// Names other systems ask for -> names in the model.
const ALIAS = {
  'lamp.switch': 'big_switch', switch: 'big_switch', bigSwitch: 'big_switch', 'lamp.bulb': 'bulb_change', bulb: 'bulb_change', 'lamp.shaft': 'shaft_lamp', 'shaft.lamp': 'shaft_lamp', 'lamp.wheel': 'wheel', lampwheel: 'wheel', lens: 'lens_centre',
  'service.fusebox': 'fusebox', fuses: 'fusebox', 'service.handtank': 'hand_tank', handtank: 'hand_tank', handTank: 'hand_tank', 'kitchen.winch': 'kitchen_winch', 'winch.kitchen': 'kitchen_winch', 'service.winch': 'winch_crank', 'winch.service': 'winch_crank',
  'workshop.vice': 'vice', 'workshop.bench': 'workbench', bench: 'workbench', 'workshop.wire': 'wire', 'workshop.tin': 'paint_tin', tin: 'paint_tin', 'kitchen.stove': 'stove', soup: 'pot', 'kitchen.drawer': 'drawer', 'door.handle': 'door_handle', door: 'door_handle', 'door.bar': 'door_bar', bar: 'door_bar',
  'radio.set': 'radio', 'radio.tape': 'passenger_list', 'bunk.pillow': 'pillow', 'bunk.hook': 'coat_hook', hook: 'coat_hook', bookstand: 'book', 'watch.desk': 'desk', bunk_5: 'bed_5', handprint: 'handprint', cradle: 'cradle_kitchen', 'lamp.cradle': 'cradle_lamp', 'kitchen.cradle': 'cradle_kitchen', stairs: 'landing_workshop',
};
const LIFT = { workbench: 1, stove: .85, desk: .85, sink: .9, radio: 1.1, bed_5: .5, fusebox: 0, hand_tank: .15, book: .05, wheel: 0, table: .8 }; // static names stand on the floor: lift the mark to where the hand goes

export default function create(ctx) {
  const anchors = new Map(), objects = new Map(), groups = new Map(), root = new THREE.Group(); root.name = 'tower'; const S = ctx.state, v = new THREE.Vector3(), box = new THREE.Box3();
  const api = { rooms: ROOMS.map(({ id, y, r }) => ({ id, y, r })), roomAt, ready: false, seesOutside: true, lightOff: {}, root };
  let mats = null, vis = null, parts = null, extras = null, light = null, cols = 0;
  api.object = (n) => objects.get(n) || objects.get(ALIAS[n]) || null;
  api.anchor = (name, out) => { // exact name, alias, or 'room.name'. null when there is no such thing
    const n = anchors.has(name) ? name : ALIAS[name] ?? (name.includes('.') ? name.slice(name.indexOf('.') + 1) : name), a = anchors.get(n) ?? anchors.get(ALIAS[n]); if (!a) return null;
    out ??= new THREE.Vector3(); if (a.obj && a.obj.parent) { a.obj.updateWorldMatrix(true, false); out.setFromMatrixPosition(a.obj.matrixWorld); } else out.copy(a.p); out.y += a.up; return out;
  };
  api.names = () => [...anchors.keys()];

  function take(gltf, out) {
    const top = gltf.scene.getObjectByName('tower') || gltf.scene; gltf.scene.updateMatrixWorld(true); const drop = [], P = ctx.sys.physics, phys = [];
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
    root.traverse(o => { o.updateMatrix(); if (o.isMesh) o.matrixAutoUpdate = false; });
    parts = makeParts(ctx, (n) => objects.get(n) || null, null); parts.init(); vis = makeVis(groups, parts.doorNow); light = makeLight(ctx, { mats, info, anchors, parts, objects, api }); extras = makeExtras(ctx, { mats, root, groups, objects, anchors, parts, api });
    if (ctx.renderer) hull(); anchors.set('bulb_change', anchors.get('bulb_change') || { p: new THREE.Vector3(.67, DECK + 1.75, -.67), obj: null, up: 0 });
    Object.assign(api, { openDoor: parts.openDoor, doorOpen: parts.doorNow, bar: parts.bar, slot: parts.slot, turnHandle: parts.turnHandle, openWindows: parts.openWindows, kick: parts.kick, setRoomLight: light.set, roomLight: light.level, dim: light.dim }, extras.api);
    api.vis = vis; api.parts = parts; api.mats = mats; api.light = light; api.colliders = cols; api.ready = !!a; if (!a) console.warn('[tower] no model: the tower is not there');
    ctx.sys.interact?.add?.({ id: 'door.balcony', pos: (o) => o.set(-2.5, DECK + 1.1, 0), radius: 1.5, label: () => parts.doorNow('balcony') > .5 ? 'Close the balcony door' : 'Open the balcony door', when: () => Math.abs(S.player.y - DECK) < 1, use() { parts.openDoor('balcony', parts.doorNow('balcony') > .5 ? 0 : 1); ctx.sys.audio?.play?.('door_iron', { pos: v.set(-2.5, DECK + 1, 0), gain: .6 }); } });
  };
  // An unseen barrel that throws the tower's moon shadow even while the outside is not drawn. It casts only from its outer side, so lights within pass.
  function hull() { const m = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, shadowSide: THREE.FrontSide }), pts = []; for (let i = 0; i <= 8; i++) { const y = i * 2.7; pts.push(new THREE.Vector2(3.35 + 1.1 * (1 - y / 21.6) ** 1.7, y)); } pts.push(new THREE.Vector2(.01, 21.6)); const h = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), m); h.position.y = TOP; h.castShadow = true; h.name = 'tower shadow'; h.renderOrder = -99; h.matrixAutoUpdate = false; h.updateMatrix(); root.add(h); }

  api.reset = () => { parts?.reset(); light?.reset(); extras?.reset(); };
  api.fixed = (dt) => { parts?.fixed(dt); light?.fixed(dt); };
  api.update = (dt) => { if (!parts) return; parts.update(dt); light.update(dt); extras.update(dt); if (ctx.camera) { ctx.camera.updateMatrixWorld(); vis.update(ctx.camera, S); api.seesOutside = vis.sees; } };
  ctx.bus.on('stir:lurch', () => parts?.kick(null, .5, .35)); ctx.bus.on('lightning', (e) => { if (e?.tower) parts?.kick(null, .35, -.3); }); ctx.bus.on('enemy:spawn', () => parts?.kick('workshop', .12, .1)); ctx.bus.on('enemy:glass', () => parts?.kick(null, .2, .1)); ctx.bus.on('door:slam', () => parts?.kick('kitchen', .2, .25));
  return api;
}
export { TILE_OF, LAMP_Y };
