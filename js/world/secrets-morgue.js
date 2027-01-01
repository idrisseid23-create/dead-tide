// THE BOATHOUSE, after dark. Who lies where is js/game/bodies-house.js and the sheets are drawn by bodies-view.js; this file moves those sheets about and keeps place 24.
// Night 2 one sheet breathes, and it is only the draught. 3 the sea gets in and floats the first ones together in a corner. 4 they have all turned to face the door. 5 they stand
// up, and when they have gone their sheets are folded. From outside you hear cloth sliding. Place 24 has its sheet laid ready; once you have died somebody is under it.
// API: state 'lie'|'breathe'|'float'|'turned'|'stand'|'gone'   count (how many it is true of)   water 0..1   places (24)   mine (bool: somebody is under 24)   slides (times cloth was heard)
import * as THREE from 'three'; import { PLACES } from '../core/map.js'; import { slabAt, inHouse, HOUSE } from '../game/bodies-house.js'; import { standing } from './secrets-sheet.js';
const [BX, BZ, BY] = PLACES.boathouse, DOOR = [33, -5.4], DEEP = .56, KINDS = ['a', 'b', 'tie', 'label'], NAME = { a: 'sheet_a', b: 'sheet_b', tie: 'sheet_tie', label: 'sheet_label', folded: 'sheet_folded' };
const TAGS = ['Man, about thirty. Tattoo of a swallow. 1911', 'Two boys, one tag. 1926', 'Woman. Nobody came. 1938', 'No name. No shoes. 1958', 'Keeper. The rest has run. 1971'];
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), C = (v, a, b) => v < a ? a : v > b ? b : v;

export default function create(h) {
  const { ctx, S, P } = h, V = (x, y, z) => new THREE.Vector3(x, y, z), t = { x: 0, y: 0, z: 0, yaw: 0 }, E = new THREE.Matrix4(), B = new THREE.Matrix4(), A = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = V(), s1 = V(1, 1, 1), n = { a: 0, b: 0, tie: 0, label: 0 };
  let M = null, base = {}, ver = {}, sea = null, mineM = null, foldM = null, upM = null, next = 20, tag = 0, tick = 0, told = false, toldF = false, toldT = false, look = 0;
  const stored = () => S.run.stored || [], rose = () => h.f.rose || [], lies = (s) => !s.gone;
  const api = {
    state: 'lie', count: 0, water: 0, places: 24, mine: false, slides: 0, slabAt,
    async init() {
      const m24 = slabAt(23, {}); h.add({ id: 'morgue.24', pos: h.fix(m24.x, m24.y + .25, m24.z), radius: 1.9, label: () => api.mine ? 'Lift the sheet on 24' : 'Look at 24', hold: .8, when: () => !P.carry && inHouse(P.x, P.z), use() { h.snd('sheet', m24.x, m24.y + .3, m24.z, { gain: .6 }); if (!api.mine) h.note(S.run.deaths ? '24. Nobody, now' : '24. Nobody. The sheet is laid ready'); else { h.note('boots your size, and the hem of a yellow coat. You put it back'); if (!h.f.saw24) { h.f.saw24 = true; h.log('There is somebody on 24 now. My size of boot. I did not lift the sheet any further.'); } ctx.sys.player?.scare?.(30); } h.bus.emit('morgue:24', { mine: api.mine }); } });
      h.add({ id: 'morgue.tags', pos: h.fix(HOUSE.x0 + .9 + 3, BY + .74, HOUSE.z0 + 2), radius: 1.9, label: 'Read an old tag', hold: .3, when: () => !P.carry && inHouse(P.x, P.z), use() { h.snd('tick', P.x, BY + .8, P.z, { gain: .3 }); h.note(TAGS[tag++ % TAGS.length]); } });
      h.bus.on('step', () => { if (api.water > .2 && inHouse(P.x, P.z)) h.snd('step_water', P.x, P.y, P.z, { gain: .5 }); });
      if (ctx.renderer) { sea = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 6.75, 20, 14), new THREE.MeshStandardMaterial({ name: 'boathouse water', color: 0x0a1210, roughness: .05, metalness: 0, transparent: true, opacity: .84 })); sea.geometry.rotateX(-Math.PI / 2); sea.position.set(BX, BY, BZ); sea.visible = false; sea.receiveShadow = true; sea.name = 'boathouse water'; ctx.scene.add(sea); }
    },
    reset() { const k = h.night; api.state = 'lie'; api.count = 0; api.water = k === 3 && S.clock.h > 3 ? 1 : 0; api.slides = 0; next = 14 + ctx.rng() * 20; told = toldF = toldT = false; look = 0; ver = {}; judge(); },
    fixed(dt) {
      if (++tick % 6) return; dt *= 6; const k = h.night, c = S.clock.h, night = S.mode === 'night'; const up = k === 3 && night && c > 2.3 ? 1 : 0; if (api.water !== up) api.water += C(up - api.water, -dt / 30, dt / 40); judge(); const inside = inHouse(P.x, P.z);
      if (night && k > 1 && !inside && h.dist(BX, BZ) < 10 && stored().some(lies) && (next -= dt) < 0) { next = 24 + ctx.rng() * 34; api.slides++; h.snd('sheet', BX + ctx.rng() * 3 - 1.5, BY + .8, BZ - 1, { gain: .8, rate: .7, ref: 4 }); if (api.slides < 3) h.note('cloth, sliding, in the boathouse'); ctx.sys.player?.scare?.(7); }
      if (!inside || !night) return;
      if (api.state === 'breathe' && !told && stored()[0]) { slabAt(stored()[0].slab, t); if (Math.hypot(P.x - t.x, P.z - t.z) < 2.4 && (look += dt) > 2.2) { told = true; h.snd('wind_gap', t.x, t.y + .5, t.z - .9, { gain: .5, loop: false }); h.note('it is only the draught'); h.bus.emit('morgue:draught', {}); } }
      if (api.state === 'float' && api.water > .5 && !toldF) { toldF = true; h.note('the sea has been in. It has put them together in the corner'); h.log('The sea got into the boathouse. It floated the first ones off their boards and put them together in one corner, like people round a fire.'); }
      if (api.state === 'turned' && !toldT) { toldT = true; h.note('you did not leave them like that'); h.log('I lay them with their feet to the room. Tonight every one of them had turned to face the door.'); ctx.sys.player?.scare?.(18); h.bus.emit('morgue:turned', {}); }
    },
    update(dt) {
      if (!ctx.renderer) return; const near = h.eyeDist(BX, BZ) < 42; if (sea) { sea.visible = near && api.water > .02; if (sea.visible) sea.position.y = level(ctx.time.now); } if (!M) find(); if (mineM) mineM.visible = near && api.mine; if (foldM) { foldM.visible = near && api.state === 'gone'; if (foldM.visible && foldM.count !== Math.min(24, rose().length)) folds(); } if (upM) upM.visible = near && api.state === 'stand'; if (M && near && api.state !== 'lie' && api.state !== 'gone') pose(ctx.time.now); void dt;
    },
    snapshot: () => ({ water: api.water }), restore(o) { api.water = o.water || 0; judge(); },
  };
  const level = (now) => BY + .06 + api.water * (DEEP + .012 * Math.sin(now * 1.1));
  const floats = (s) => (s.slab < 6 || s.slab > 11) && s.night < 3;
  function judge() {
    const k = h.night, a = stored(), lie = a.filter(lies).length, day = S.morgue?.dawn || S.mode === 'dawn'; api.mine = S.run.deaths > 0 && !a.some(s => s.slab === 23 && !s.gone) && !(k === 5 && rose().length);
    api.state = day ? 'lie' : k === 5 ? (rose().length ? 'gone' : lie ? 'stand' : 'lie') : k === 4 && lie ? 'turned' : k === 3 && api.water > 0 && a.some(s => lies(s) && floats(s)) ? 'float' : k === 2 && a[0] && !a[0].gone ? 'breathe' : 'lie';
    api.count = api.state === 'breathe' ? 1 : api.state === 'float' ? a.filter(s => lies(s) && floats(s)).length : api.state === 'gone' ? rose().length : api.state === 'lie' ? 0 : lie;
  }
  // ---- the picture
  function find() { const o = {}; for (const c of ctx.scene.children) if (c.isInstancedMesh) for (const k in NAME) if (c.name === NAME[k]) o[k] = c; if (!o.a) return; M = o; const g = o.a, m24 = slabAt(23, {}); mineM = new THREE.Mesh(g.geometry, g.material); mineM.position.set(m24.x, m24.y, m24.z); mineM.rotation.y = -m24.yaw; mineM.castShadow = mineM.receiveShadow = true; mineM.visible = false; mineM.name = 'place 24'; ctx.scene.add(mineM); if (h.night === 5) makeUp(); if (o.folded) { foldM = new THREE.InstancedMesh(o.folded.geometry, o.folded.material, 24); foldM.count = 0; foldM.castShadow = foldM.receiveShadow = true; foldM.frustumCulled = false; foldM.visible = false; foldM.name = 'sheets left folded'; ctx.scene.add(foldM); } }
  function makeUp() { upM = new THREE.InstancedMesh(standing(), M.a.material, 24); upM.count = 0; upM.castShadow = upM.receiveShadow = true; upM.frustumCulled = false; upM.visible = false; upM.name = 'sheets standing'; upM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ctx.scene.add(upM); }
  function folds() { const r = rose(); let i = 0; for (const k of r) { if (i >= 24) break; slabAt(k.slab, t); foldM.setMatrixAt(i++, B.compose(p.set(t.x + .02, t.y, t.z), q.setFromEuler(e.set(0, -t.yaw + Math.sin(k.slab * 7) * .1, 0)), s1)); } foldM.count = i; foldM.instanceMatrix.needsUpdate = true; }
  function pose(now) { // the sheets were written by bodies-view. Keep what it wrote and move each one from there
    for (const k of KINDS) { const m = M[k]; if (m && ver[k] !== m.instanceMatrix.version) { base[k] = base[k] || new Float32Array(m.instanceMatrix.array.length); base[k].set(m.instanceMatrix.array); } n[k] = 0; } let f = 0; const a = stored();
    for (let i = 0; i < a.length; i++) { const s = a[i]; if (s.gone) continue; slabAt(s.slab, t); const k = (s.n + s.slab) % 2 ? 'a' : 'b'; effect(s, i, now, floats(s) ? f++ : 0); put(k); if (s.tied) put('tie'); if (s.logged && s.n) put('label'); }
    if (api.state === 'stand') { if (!upM) { makeUp(); upM.visible = true; } let c = 0; for (let i = 0; i < a.length && c < 24; i++) if (!a[i].gone) upM.setMatrixAt(c++, onFeet(a[i], i, now)); upM.count = c; upM.instanceMatrix.needsUpdate = true; }
    for (const k of KINDS) if (M[k]) { M[k].instanceMatrix.needsUpdate = true; ver[k] = M[k].instanceMatrix.version; }
  }
  function put(k) { const m = M[k], i = n[k]++; if (!m || i >= 24 || !base[k]) return; B.fromArray(base[k], i * 16).premultiply(E); B.toArray(m.instanceMatrix.array, i * 16); }
  function about(dx, dy, dz, rx, ry, rz, sy = 1) { E.compose(p.set(t.x + dx, t.y + dy, t.z + dz), q.setFromEuler(e.set(rx, ry, rz)), s1.set(1, sy, 1)); s1.set(1, 1, 1); E.multiply(A.makeTranslation(-t.x, -t.y, -t.z)); }
  function effect(s, i, now, f) {
    E.identity(); const st = api.state;
    if (st === 'breathe') { if (i === 0) about(0, 0, 0, 0, 0, 0, 1 + .1 * Math.pow(.5 + .5 * Math.sin(now * 1.35), 1.5)); }
    else if (st === 'float') { if (!floats(s)) return; const w = api.water, k = w * w * (3 - 2 * w), x = HOUSE.x1 - .62 - (f % 4) * .66 + .05 * Math.sin(now * .31 + f), z = HOUSE.z1 - 1.25 - Math.floor(f / 4) * 1.55 + .05 * Math.cos(now * .27 + f * 2), y = Math.max(t.y, level(now) - .1); about((x - t.x) * k, (y - t.y) * k + .018 * Math.sin(now * 1.1 + f * 1.7) * k, (z - t.z) * k, .02 * Math.sin(now * .9 + f) * k, (Math.sin(f * 5.1) * .28 + .04 * Math.sin(now * .2 + f)) * k, .03 * Math.sin(now * .8 + f * 2) * k); }
    else if (st === 'turned') { const to = Math.atan2(DOOR[0] - t.x, -(DOOR[1] - t.z)), mid = s.slab < 18 ? Math.PI : t.yaw, room = s.slab < 12 ? .4 : s.slab < 18 ? .85 : .35, yaw = mid + C(wrap(to - mid), -room, room); about(0, 0, s.slab < 12 ? .05 : 0, 0, -(yaw - t.yaw), 0); }
    else if (st === 'stand') E.makeScale(0, 0, 0);       // the flat sheets are put away: see onFeet
  }
  function onFeet(s, i, now) { // off the boards and on to the floor, each facing the door, and not quite still
    slabAt(s.slab, t); const row = s.slab < 12, x = t.x + (row && s.slab > 5 ? .74 : 0), z = t.z + (row ? 1.5 : 0), yaw = Math.atan2(DOOR[0] - x, -(DOOR[1] - z)) + .16 * Math.sin(i * 3.7) + .02 * Math.sin(now * .23 + i), w = .9 + .07 * Math.sin(i * 2.3);
    B.compose(p.set(x, BY + .01, z), q.setFromEuler(e.set(.012 * Math.sin(now * .41 + i * 2), -yaw, .01 * Math.sin(now * .37 + i))), s1.set(w + .06 * Math.sin(i * 5.9), .97 + .055 * Math.sin(i * 4.1), w + .08)); s1.set(1, 1, 1); return B;
  }
  return api;
}
