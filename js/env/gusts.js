// What the wind and the rain do to the buildings. All of it reads state.weather.
//   hail rattles on whatever glass or roof is nearest      a gale slams a door somewhere else in the tower
//   lightning in the tower: one crack, then nothing at all, and the engine has stopped. Pull the starter again (once a night at most)
//   rain runs off the eaves in drops and, at two corners, in a stream     smoke from the kitchen stove leans with the wind
// createGusts(ctx) -> { slams, lastSlam {id, wind}, drops, eaves [{x,y,z,house}], rattles, smoke (puffs so far), slam(id), struck (times tonight) }
import * as THREE from 'three'; import { PLACES, TOP } from '../core/map.js'; import { groundHeight } from '../world/ground.js'; import { makeRng } from '../core/rng.js';
const HOUSES = [['boathouse', 7.2], ['shed', 4.6], ['horn', 4.2], ['cottage', 6.2]], LAND = ['workshop', 'radio', 'bunk', 'watch', 'service'], DOORS = { workshop: [.3, 3.6, -3.45], radio: [-.29, 7.2, 3.3], bunk: [.27, 10.8, -3.1], watch: [-.25, 14.4, 2.9], service: [.24, 18, -2.75] }, FLUE = [4.55, TOP + 2.75, .12];
export function createGusts(ctx) {
  const S = ctx.state, W = S.weather, P = S.player, rng = makeRng(5511), v = new THREE.Vector3(), o = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0), hit = { hit: false, dist: 0, point: new THREE.Vector3(), normal: new THREE.Vector3(), surface: '' }, eaves = []; let scan = 0, hailT = 0, slamT = 20, was = 0, dropT = 0, smokeT = 0, near = -1, slow = 0, runT = 0;
  const dr = { count: 1, size: .013, speed: .25, dir: { x: 0, y: -1, z: 0 }, spread: .2, life: 1 }, st = { count: 2, size: .02, speed: .7, dir: { x: 0, y: -1, z: 0 }, spread: .12, life: 1 }, sm = { count: 1, size: .22, speed: .35, dir: { x: 0, y: 1, z: 0 }, spread: .35, color: { r: .34, g: .35, b: .36 } };
  // The edge of each roof, found by letting a line fall outside the walls and walking it in. One direction a step, so it costs nothing you could feel
  function findEave() {
    const A = 40, k = scan++; const H = HOUSES[Math.floor(k / A)]; if (!H) return; const ph = ctx.sys.physics, p = PLACES[H[0]], a = (k % A) / A * 6.283, sx = Math.sin(a), sz = -Math.cos(a); if (!ph?.ray) return;
    for (let r = H[1]; r > 1.6; r -= .22) { const x = p[0] + sx * r, z = p[1] + sz * r, g = groundHeight(x, z); o.set(x, p[2] + 7, z); hit.hit = false; ph.ray(o, down, 9, hit); if (hit.hit && hit.point.y > g + 1.9) { eaves.push({ x: x + sx * .16, y: hit.point.y - .12, z: z + sz * .16, house: Math.floor(k / A), run: k % 20 === 5 }); return; } }
  }
  const api = {
    struck: 0, slams: 0, lastSlam: { id: '', wind: 0 }, drops: 0, rattles: 0, smoke: 0, eaves,
    slam(id) { const T = ctx.sys.tower, d = DOORS[id]; if (!T?.openDoor || !d) return false; if (Math.hypot(P.x - d[0], P.z - d[2]) < 1.9 && Math.abs(P.y - TOP - d[1]) < 2.4) return false; T.openDoor(id, 0); api.slams++; api.lastSlam.id = id; api.lastSlam.wind = W.now; const p = new THREE.Vector3(d[0], TOP + d[1] + 1.2, d[2]); ctx.after(1.05, () => { ctx.sys.audio?.play?.('door_close', { pos: p, gain: 1, rate: .74, ref: 5 }); ctx.sys.audio?.play?.('door_hit', { pos: p, gain: .5, rate: .8, ref: 4 }); T.kick?.(id, .3, .22); ctx.bus.emit('door:wind', { id }); }); ctx.after(2.6, () => T.openDoor(id, 1)); return true; }, // it swings open again: nobody is ever shut in
    init() { ctx.bus.on('lightning', (e) => { const L = S.lamp; if (!e?.tower || !e.power || S.mode !== 'night' || api.struck) return; if (S.flood.on || S.enemies.some(q => q.type === 'crowe' && !q.gone && q.state !== 'leave')) return;      // never while the water or the Captain is between you and the engine: you could not mend it
       api.struck++; ctx.sys.audio?.hush?.(6); ctx.after(.3, () => { if (!L.gen) return; L.gen = false; L.tugs = 0; L.fault = false; ctx.bus.emit('gen:stop', { struck: true }); ctx.bus.emit('sound:key', { text: 'one crack over your head, and then nothing. The engine has stopped' }); }); }); },
    reset() { slamT = 20; api.struck = 0; hailT = 0; was = 0; for (const id of LAND) ctx.sys.tower?.openDoor?.(id, 1); },
    fixed(dt) {
      if (scan < HOUSES.length * 40 && ctx.time.now > 1) findEave(); const play = S.mode !== 'title', A = ctx.sys.audio, out = P.room === 'outside';
      if (W.hail > .2 && play) { hailT -= dt; if (hailT <= 0) { hailT = (.07 + rng() * .11) / W.hail; api.rattles++; const a = rng() * 6.28, up = P.room === 'lamp' || P.room === 'balcony', r = up ? 2.6 : out ? 2 + rng() * 3 : 3; v.set(up || !out ? Math.sin(a) * r : P.x + Math.sin(a) * r, P.y + (up ? 1 + rng() * 2 : out ? .1 : 1.7), up || !out ? -Math.cos(a) * r : P.z - Math.cos(a) * r); A?.play?.(rng() < .7 ? 'tick' : 'click', { pos: v, gain: (up ? .5 : out ? .28 : .2) * (.5 + .5 * rng()), rate: 1.25 + rng() * .9, ref: 2.5 }); } }
      // the front of a strong gust finds a door that nobody latched
      slamT -= dt; if (play && W.now > 15 && W.gust > was + .002 && W.gust > .62 && slamT <= 0) { const i = rng.int(0, 4); if (api.slam(LAND[i])) slamT = 38 + rng() * 60; else slamT = 3; } was = W.gust;
      if (!ctx.renderer) return;
      if ((slow -= dt) <= 0) { slow = .5; near = -1; for (let i = 0; i < 4; i++) { const p = PLACES[HOUSES[i][0]]; if (Math.hypot(P.x - p[0], P.z - p[1]) < HOUSES[i][1] + 11) near = i; } }
      const wetRoof = Math.max(W.rain, (W.wet - .55) * .25); if (near >= 0 && wetRoof > .08 && eaves.length) { dropT += dt * 26 * wetRoof; for (let n = 0; n < 3 && dropT > 1; n++) { dropT--; const e = eaves[Math.floor(rng() * eaves.length)]; if (e.house !== near) continue; v.set(e.x, e.y, e.z); ctx.sys.particles.burst('drip', v, dr); api.drops++; } dropT = Math.min(dropT, 2);
        if (W.rain > .3 && (runT -= dt) <= 0) { runT = .07; for (let i = 0; i < eaves.length; i++) { const e = eaves[i]; if (e.house !== near || !e.run) continue; v.set(e.x, e.y, e.z); ctx.sys.particles.burst('drip', v, st); if (rng() < .05) { v.y = groundHeight(e.x, e.z) + .05; A?.play?.('drip', { pos: v, gain: .35 * W.rain, rate: .8 + rng() * .4 }); } } } }
      if (out && !S.flood.on && Math.hypot(P.x - FLUE[0], P.z - FLUE[2]) < 34 && (smokeT -= dt) <= 0) { smokeT = .42 + .3 * rng(); v.set(FLUE[0], FLUE[1], FLUE[2]); ctx.sys.particles.burst('smoke', v, sm); api.smoke++; }
    },
  };
  return api;
}
