// What of the lighthouse needs drawing. Rooms are closed boxes: you see the one you are in, its flights of stairs, and the
// next room only through an open landing door, the stair hole or the weight shaft.
// makeVis(groups, doors) -> { update(camera, state), roomAt(pos), sees: is any of the outside visible, in: room id of the eye }
import * as THREE from 'three'; import { TOP, ROOMS } from '../core/map.js';
export const UP = ['kitchen', 'workshop', 'radio', 'bunk', 'watch', 'service', 'lamp'], H = 3.6, DECK = TOP + 21.6;
const PLUG = ['', 'plug_1', 'plug_2', 'plug_3', 'plug_4', 'plug_5', 'plug_6'], R = Object.fromEntries(ROOMS.map(r => [r.id, r.r]));
export const theta = (i) => (207 + 180 * (i % 2)) * Math.PI / 180;           // where the flight leaving storey i starts

// Which room a point is in. 'balcony' is the ring outside the lamp room. Feet or eyes both work.
export function roomAt(p) {
  const r = Math.hypot(p.x, p.z), y = p.y - TOP;
  if (y < -.3) return r < 3.85 && y > -9 ? 'cellar' : 'outside';
  if (y > 21.45 && y < 26.5) return r < 2.68 ? 'lamp' : r < 4.15 && y < 24 ? 'balcony' : 'outside';
  if (y > 21.6) return 'outside'; const i = Math.min(5, Math.max(0, Math.floor((y + .02) / H)));
  return r < R[UP[i]] + .12 ? UP[i] : 'outside';
}
export function makeVis(groups, doorOpen) {
  const fr = new THREE.Frustum(), m = new THREE.Matrix4(), e = new THREE.Vector3(), sp = new THREE.Sphere(), c = new THREE.Vector3(), want = new Map(); let sees = true, at = 'outside';
  for (const k of groups.keys()) want.set(k, false);
  const lite = new Map(), on = (id, part) => { if (!want.has(id)) return; if (!want.get(id)) lite.set(id, !!part); else if (!part) lite.set(id, false); want.set(id, true); }, inView = (x, y, z, r) => { sp.center.set(x, y, z); sp.radius = r; return fr.intersectsSphere(sp); };
  // is the eye on the flight that leaves storey i? -> share of it climbed, or -1
  function climb(i) { const r = Math.hypot(e.x, e.z), id = UP[i]; if (i > 5 || r < R[id] - 1.25 || r > R[id] + .2) return -1; let a = Math.atan2(e.x, -e.z) - theta(i); a = ((a % 6.2832) + 6.2832) % 6.2832; const t = a / 2.7576; return t < 1.14 ? t : -1; }
  function update(cam, S, opts) {
    m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(m); e.setFromMatrixPosition(cam.matrixWorld); at = roomAt(e); sees = false;
    for (const k of want.keys()) want.set(k, false); const far = Math.hypot(e.x, e.z), i = UP.indexOf(at);
    if (at === 'outside' || at === 'balcony') {
      sees = true; on('exterior'); on('roof'); on('gallery'); if (far < 400) on('room_lamp'); if (at === 'balcony') on('stair_service');
      if (doorOpen('front') > .02 && e.z > 0) { on('room_kitchen'); on('stair_kitchen'); }
    } else if (at === 'cellar') { on('room_cellar'); if (doorOpen('trapdoor') > .02) { on('room_kitchen'); on('stair_kitchen'); } }
    else {
      on('room_' + at); on('stair_' + at); const fy = TOP + i * H, near = Math.hypot(e.x, e.z);
      if (i > 0) on('stair_' + UP[i - 1]);
      if (at === 'kitchen' && doorOpen('trapdoor') > .02) on('room_cellar');
      // up or down the shaft: only when its mouth is on screen and you stand close enough to look through it
      if (i > 0 && near < 2.4 && inView(0, fy, 0, .55) && e.y - fy > near * .55) { on('room_' + UP[i - 1], 1); if (i > 1 && near < .95) on('room_' + UP[i - 2], 1); }
      if (i < 6 && near < 2.4 && inView(0, fy + 3.45, 0, .55)) { on('room_' + UP[i + 1], 1); if (i < 5 && near < 1.0) on('room_' + UP[i + 2], 1); }
      if (i < 6) { // the flight up: past half way the next landing shows
        const k = climb(i), a = theta(i) + 2.9, r = R[UP[i]] - .55; const a2 = theta(i) + 2.1; if (k > .3 || inView(Math.sin(a) * r, fy + 4.2, -Math.cos(a) * r, 1) || i === 5 && inView(Math.sin(a2) * r, fy + 3.5, -Math.cos(a2) * r, 1.7)) { /* the last hole is open, not boxed */ if (i === 5 || doorOpen(UP[i + 1]) > .02) on('room_' + UP[i + 1], k < .5); if (i < 5) on('stair_' + UP[i + 1]); }
      }
      if (i > 0 && climb(i - 1) > 0) on('room_' + UP[i - 1]);   // still on the flight that comes up here: the room below lies open under you
      if (i > 0 && (i === 6 || doorOpen(at) > .02)) { const a = theta(i) - .19, r = R[at] - .55; const X = Math.sin(a) * r, Z = -Math.cos(a) * r; if (inView(X, fy + 1, Z, 1.3)) on('room_' + UP[i - 1], Math.hypot(e.x - X, e.z - Z) > 1.5); } // back down through the landing door
      if (at === 'lamp') { sees = true; on('gallery'); on('roof'); if (near > 2.1) on('exterior'); }
      else for (let w = 0; w < 2; w++) { const a = theta(i) + (w ? .349 : 3.403), r = R[at] + .2; if (inView(Math.sin(a) * r, fy + 1.7, -Math.cos(a) * r, .85)) sees = true; }
      if (at === 'kitchen' && doorOpen('front') > .02) { sees = true; on('exterior'); }
      if (opts?.ext) on('exterior');
    }
    if (want.get('room_kitchen') || at === 'cellar') on('hatch');
    if (want.get('room_lamp')) on('roof');                     // the iron dome shows through the stair hole
    if (i >= 0 || at === 'cellar' || want.get('room_kitchen')) on('liner'); // black behind every joint
    if (want.get('room_kitchen') || sees && at !== 'lamp' && at !== 'balcony' && e.z > -1) on('front'); // the door leaf shows from both sides
    for (let j = 1; j < 7; j++) if (want.get('room_' + UP[j]) !== want.get('room_' + UP[j - 1])) on(PLUG[j]); // a dark lid where the shaft leads into a room that is not drawn
    for (const [k, v] of want) { const g = groups.get(k); if (!g) continue; if (g.visible !== v) g.visible = v; if (v && g.userData.loose) g.userData.loose.visible = !lite.get(k); }
  }
  return { update, roomAt, get sees() { return sees; }, get at() { return at; }, want };
}
