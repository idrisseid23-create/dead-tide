// Where the ones you were too slow for have gone. They got up, and they are standing somewhere on the island with their backs to you.
// They do nothing. Put a hand on a shoulder, or hold the beam on one, and he lies down where he is; then he is an ordinary body again.
//   makeLost(ctx, api) -> { place(b) gives b.hide and b.stand, fixed(dt), update(dt), reset(), at(b) human or null, near() }
// A lost body keeps phase 'lost', with b.hide (a PLACES name), b.stand (seconds until he is there) and b.x y z yaw where he stands.
// The ten in the storm are not here: the sea takes those back. Event: body:found{body}
import { PLACES } from '../core/map.js';
import { groundHeight } from '../world/ground.js';
import { makeSpots, note } from './lamp-spots.js';
// metres east and south of the place's middle, and the way he faces (degrees): walls, water, stones
const WHERE = { cottage: [-4.9, 2.2, 75], graves: [1.4, .8, 300], shed: [-4.2, 2.4, 80], dockHead: [.9, 1.9, 178], horn: [-3.1, 1.2, 165], mast: [1.2, -1.1, 20], pools: [-2, 3, 10] };
const LATER = 40, BEAM = 1.5, FALL = 1.5;
export function makeLost(ctx, api) {
  const S = ctx.state, P = S.player, T = ctx.THREE, v = new T.Vector3(), people = new Map(); let slow = 0;
  const near = () => { let b = null, d = 3.2; for (const q of S.bodies) { if (q.phase !== 'lost' || !(q.stand <= 0) || q.lying) continue; const k = (q.x - P.x) ** 2 + (q.z - P.z) ** 2; if (k < d && Math.abs(q.y - P.y) < 2) { d = k; b = q; } } return b; };
  const down = (b) => { if (b.lying) return; b.lying = .001; const h = people.get(b.id); if (h) { h.lyingPose = 'face_down'; h.play('fall', { loop: false, fade: .3 }); } ctx.sys.audio?.play?.('body_drop', { pos: v.set(b.x, b.y + .3, b.z), gain: .6 }); note(ctx, b.model === 'maud' ? 'She lies down. She was only waiting.' : 'He lies down. He was only waiting.'); ctx.bus.emit('body:found', { body: b }); };
  makeSpots(ctx).add({ id: 'body.lost', pos: (o) => { const b = near(); return b ? o.set(b.x, b.y + 1.38, b.z) : o.set(0, -99, 0); }, radius: 1.9, label: () => near()?.model === 'maud' ? 'Touch her shoulder' : 'Touch his shoulder', hold: 1, when: () => !P.carry && !!near(), use: () => { const b = near(); if (b) down(b); } });
  const lost = {
    near, at: (b) => people.get(b.id) || null,
    free(hides) { return hides.filter(h => !S.bodies.some(b => b.phase === 'lost' && b.hide === h)); },
    place(b, hide) {
      b.hide = WHERE[hide] && PLACES[hide] ? hide : null; if (!b.hide) return; const w = WHERE[hide], p = PLACES[hide]; b.stand = LATER; b.lying = 0; b.lit = 0; b.at = { x: p[0] + w[0], z: p[1] + w[1], yaw: w[2] * Math.PI / 180 };
    },
    fixed(dt) {
      for (const b of S.bodies) {
        if (b.phase !== 'lost' || !b.hide) continue;
        if (b.stand > 0) { b.stand -= dt; if (b.stand <= 0) { if (Math.hypot(b.at.x - P.x, b.at.z - P.z) < 16) { b.stand = 4; continue; } b.x = b.at.x; b.z = b.at.z; b.yaw = b.at.yaw; b.y = Math.max(groundHeight(b.x, b.z), ctx.sys.physics?.groundAt?.(b.x, b.z, groundHeight(b.x, b.z) + 2) ?? -9); } continue; }      // never in front of you
        if (b.lying) { b.lying += dt; if (b.lying > FALL) { b.lying = 0; b.hide = null; b.phase = 'open'; b.touched = true; b.face = 'down'; b.rolled = false; b.left = 0; b.until = 0; const a = S.run.lost, i = a.indexOf(b.who); if (i >= 0) a.splice(i, 1); people.get(b.id)?.dispose(); people.delete(b.id); } continue; }
        const k = ctx.sys.lamp?.beamHits?.(v.set(b.x, b.y + 1, b.z), .7) ?? 0; b.lit = k > .04 ? (b.lit || 0) + dt * k : 0; if (b.lit > BEAM) down(b);
      }
    },
    update(dt) {
      if ((slow -= dt) > 0) return; slow = .3; const C = ctx.camera.position;
      for (const [id, h] of people) { const b = api.byId(id); if (!b || b.phase !== 'lost') { h.dispose(); people.delete(id); } else h.root.visible = Math.hypot(b.x - C.x, b.z - C.z) < 75; }
      for (const b of S.bodies) if (b.phase === 'lost' && b.hide && b.stand <= 0 && !b.lying && !people.has(b.id) && Math.hypot(b.x - C.x, b.z - C.z) < 70) { const h = ctx.sys.humans?.spawn?.(b.model, { pos: v.set(b.x, b.y, b.z), yaw: b.yaw, seed: b.id * 97 + b.who, skin: 'dead', idle: 'limp', sway: .25 }); if (h) { h.play('stand', { fade: 0 }); h.root.name = 'lost ' + b.id; people.set(b.id, h); } }
    },
    reset() { for (const h of people.values()) h.dispose(); people.clear(); },
  };
  return lost;
}
