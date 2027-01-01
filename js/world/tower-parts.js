// Everything in the lighthouse that moves: doors, hatch, bar, lens, wheel, switch, needle, hanging lamps, photos, clock,
// winch, fuses, tank. Pure transforms: no drawing calls, so it also runs with drawing off.
import { TOP } from '../core/map.js'; import { UP, H, DECK, theta } from './tower-vis.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), D2R = Math.PI / 180;
export function makeParts(ctx, obj, anchorV) {
  const S = ctx.state, T = ctx.THREE, v = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler();
  const rest = new Map(); // first pose of every mover
  const o = (n) => { const x = obj(n); if (x && !rest.has(n)) rest.set(n, { p: x.position.clone(), r: x.rotation.clone() }); return x; };
  const open = { front: 0, trapdoor: 0, balcony: 0, workshop: 1, radio: 1, bunk: 1, watch: 1, service: 1 }, now = { ...open }, blocks = {}, doors = {};
  let barOn = false, barT = 0, slotOn = false, slotT = 0, handle = 0, sash = 0, sashT = 0, headPhoto = false, hookY = null, drumA = 0, stare = 0, skip = 0, away = 0, fault = 0, laid = false;
  const wins = [], mirrors = [], locks = [], bulbs = [], photos = [], floaters = [], fuses = [], spare = [];

  function init() {
    for (const n of ['kitchen', 'workshop', 'radio', 'bunk', 'watch_hang', 'service']) { const b = o('bulb_' + n); if (b) bulbs.push({ n, b, L: b.userData.L || 1, x: 0, z: 0, vx: 0, vz: 0, room: n.split('_')[0], light: new T.Vector3(), home: b.getWorldPosition(new T.Vector3()) }); }
    for (let k = 1; k <= 20; k++) { const f = o('photo_' + k); if (f) photos.push({ f, r: f.rotation.y, a: 0, w: f.getWorldPosition(new T.Vector3()) }); }
    for (const n of ['chair_1', 'chair_2', 'chair_3', 'chair_4', 'stool_workshop', 'mug', 'kettle', 'pot']) { const f = o(n); if (f) floaters.push({ f, n, p: f.position.clone(), r: f.rotation.clone(), up: 0, s: floaters.length * 1.7, h: f.userData.size?.[1] || .3 }); }
    for (let k = 1; k <= 4; k++) fuses.push(o('fuse_' + k)); for (let k = 1; k <= 6; k++) spare.push(o('spare_bulb_' + k));
    for (const n of ['front_door', 'door_bar', 'door_slot', 'door_ring', 'trapdoor_n', 'trapdoor_s', 'trapdoor_chain', 'padlock', 'balcony_door', 'lens', 'wheel', 'big_switch', 'lamp_dial_needle', 'clock_hour', 'clock_minute', 'winch_hook', 'winch_rope', 'winch_drum', 'winch_can', 'breaker', 'fusebox_door', 'handtank_cock', 'handtank_level', 'balcony_mirror', 'balcony_mirror_flap', 'weather_vane', 'stove_door', 'radio_needle', 'drawer', 'blanket_rope']) o(n);
    for (const id of UP.slice(1, 6)) { const d = o('door_' + id); if (d) doors[id] = d; } const sd = o('stove_door'); if (sd) sd.rotation.y = rest.get('stove_door').r.y - .5; const fd = o('fusebox_door'); if (fd) fd.rotation.y = rest.get('fusebox_door').r.y;
    for (const id of UP.slice(0, 6)) for (const w of ['a', 'b']) { const g = o(`win_${id}_${w}`); if (g) wins.push({ g, y: g.position.y }); }
    for (const id of ['workshop', 'bunk', 'service']) { const g = o('mirror_' + id); if (g) mirrors.push({ id, g }); } for (const c of ['trapdoor_chain', 'padlock']) { const g = o(c); if (g) locks.push(g); }
    for (const id in open) pose(id);
  }

  // ---- doors: a pose each, and a box in the way while shut
  function block(id, on) {
    const P = ctx.sys.physics; if (!P?.addStaticBox) return; if (!on) { if (blocks[id]) { P.removeStatic?.(blocks[id]); blocks[id] = null; } return; } if (blocks[id]) return;
    if (id === 'front') blocks[id] = P.addStaticBox(0, TOP + 1.45, 3.74, .66, 1.46, .06, 0, { surface: 'wood', room: 'kitchen' });
    else if (id === 'trapdoor') blocks[id] = P.addStaticBox(-.675, TOP - .035, -2.3, 1.14, .04, .51, 0, { surface: 'wood', room: 'kitchen' });
    else if (id === 'balcony') blocks[id] = P.addStaticBox(-2.57, DECK + 1.12, 0, .04, 1.1, .5, 0, { surface: 'iron', room: 'lamp' });
    else { const d = doors[id]; if (!d) return; const i = UP.indexOf(id), a = d.userData.heading ?? 0; v.copy(d.userData.mid || d.position); blocks[id] = P.addStaticBox(v.x, TOP + i * H + 1.02, v.z, d.userData.half ?? .48, 1.02, .05, a, { surface: 'wood', room: id }); }
  }
  function pose(id) {
    const k = now[id], r = (n) => rest.get(n);
    if (id === 'front') { const d = o('front_door'); if (d) d.rotation.y = -1.85 * k; block(id, k < .3); }
    else if (id === 'trapdoor') { const a = o('trapdoor_n'), b = o('trapdoor_s'); if (a) a.rotation.x = -1.92 * k; if (b) b.rotation.x = 1.92 * k; block(id, k < .3); }
    else if (id === 'balcony') { const d = o('balcony_door'); if (d) d.rotation.y = r('balcony_door').r.y + (d.userData.open ?? 95) * D2R * k; block(id, k < .3); }
    else { const d = doors[id]; if (d) d.rotation.y = rest.get('door_' + id).r.y + (d.userData.open ?? -100) * D2R * k; block(id, k < .3); }
  }
  const openDoor = (id, k = 1, now_ = false) => { if (id === 'cellar' || id === 'hatch') id = 'trapdoor'; if (!(id in open)) return false; open[id] = clamp(+k || 0); if (id === 'front' || now_ || ctx.flags.nodraw) { now[id] = open[id]; pose(id); } return true; };

  // ---- hanging lamps: a real pendulum, 2.0 s for one metre
  const kick = (room, x, z) => { for (const b of bulbs) if (!room || b.room === room) { b.vx += x; b.vz += z; } };
  function fixed(dt) {
    const W = S.weather, t = ctx.time.now; fault = S.lamp.fault ? 1 : 0;
    for (const b of bulbs) { // wind leaks in, the tower itself trembles in a storm
      const g = 9.81 / b.L, draught = .05 + .5 * clamp((W.wind || 0) / 30) ** 2 + (now.front > .1 && b.room === 'kitchen' ? .5 : 0), s = b.L * 3 + b.room.length;
      b.vx += (-g * b.x - .16 * b.vx + draught * .35 * (Math.sin(t * 1.31 + s) + .6 * Math.sin(t * 3.17 + s * 2))) * dt; b.vz += (-g * b.z - .16 * b.vz + draught * .35 * (Math.sin(t * 1.07 + s * 3) + .6 * Math.sin(t * 2.71 + s))) * dt;
      b.x = clamp(b.x + b.vx * dt, -.7, .7); b.z = clamp(b.z + b.vz * dt, -.7, .7);
    }
    let wall = 0; for (let i = 0; i < S.enemies.length; i++) { const E = S.enemies[i]; if (!E.gone && !E.inside && E.y > TOP + .8 && E.y < DECK && Math.hypot(E.x, E.z) < 6) wall++; }
    if (wall) for (const b of bulbs) if (b.room === 'workshop') { b.vx += Math.sin(t * 2.9) * .09 * Math.min(3, wall) * dt; b.vz += Math.cos(t * 2.3) * .1 * Math.min(3, wall) * dt; }      // weight on the wall outside: the bare bulb feels it
    for (const id in open) if (now[id] !== open[id]) { const d = open[id] - now[id], st = dt / (id === 'trapdoor' ? 2.2 : 1.1); now[id] = Math.abs(d) <= st ? open[id] : now[id] + Math.sign(d) * st; pose(id); }
  }

  function update(dt) {
    const L = S.lamp, t = ctx.time.now, k = 1 - Math.exp(-dt * 9), n = S.run.night || 1, P = S.player; let x;
    for (const b of bulbs) { b.b.rotation.set(Math.atan(b.z), 0, -Math.atan(b.x)); v.set(0, -b.L - .03, 0).applyEuler(b.b.rotation); b.light.copy(b.home).add(v); }
    // lamp room
    const beam = L.beam, yaw = beam.yaw || 0; if ((x = o('lens'))) { x.rotation.y = -yaw; x.rotation.x = 0; } if ((x = o('wheel'))) x.rotation.z = yaw * 5.5;
    if ((x = o('big_switch'))) x.rotation.x += ((L.on ? .06 : 1.95) - x.rotation.x) * Math.min(1, dt * 14);
    if ((x = o('lamp_dial_needle'))) { const w = (L.shown ?? L.level) + .006 * Math.sin(t * 31) * (L.level > 0 ? 1 : 0); x.rotation.z += ((135 - 270 * clamp(w, -.02, 1.02)) * D2R - x.rotation.z) * Math.min(1, dt * 6); }
    if ((x = o('balcony_mirror'))) { x.rotation.y = -yaw; const f = o('balcony_mirror_flap'); if (f) f.rotation.x += ((beam.mirror ? -.72 : 1.45) - f.rotation.x) * Math.min(1, dt * 4); }
    if ((x = o('weather_vane'))) x.rotation.y = -(S.weather.windDir || 0) + .12 * Math.sin(t * 1.7) * (S.weather.gust || .2);
    // service room
    for (let i = 0; i < 4; i++) if (fuses[i]) { const on = i < (L.fuses ?? 4) && !L.breaker, r = fuses[i].userData.rx ??= fuses[i].rotation.x; fuses[i].visible = i < (L.fuses ?? 4); fuses[i].rotation.x = r + (on ? 0 : .22); }
    for (let i = 0; i < 6; i++) if (spare[i]) spare[i].visible = i < (L.spare ?? 2);
    if ((x = o('breaker'))) { const r = rest.get('breaker').r; x.rotation.x = r.x + (L.breaker ? 1.35 : 0); } if ((x = o('fusebox_door'))) x.rotation.y = rest.get('fusebox_door').r.y + (L.breaker ? -.1 : 0);
    if ((x = o('handtank_level'))) x.scale.y = .004 + .26 * clamp((L.hand ?? 10) / 10); if ((x = o('handtank_cock'))) x.rotation.z += ((L.handOn ? -1.45 : 0) - x.rotation.z) * k;
    winch(dt);
    // door furniture
    barT += ((barOn ? 1 : 0) - barT) * Math.min(1, dt * 7); if ((x = o('door_bar'))) { const r = rest.get('door_bar'), b = clamp(barT); x.position.set(r.p.x + (1 - b) * -1.12, r.p.y + (1 - b) * -.52, r.p.z + (1 - b) * -.16 + Math.sin(b * Math.PI) * -.16); x.rotation.set(-.12 * (1 - b), .28 * (1 - b), 1.48 * (1 - b)); }
    slotT += ((slotOn ? 1 : 0) - slotT) * Math.min(1, dt * 12); if ((x = o('door_slot'))) x.position.x = rest.get('door_slot').p.x + .235 * slotT;
    if ((x = o('door_ring'))) { if (handle > 0) handle -= dt; x.rotation.z = handle > 0 ? .9 * Math.sin(Math.min(1, handle / .8) * Math.PI / 2) * (.9 + .1 * Math.sin(t * 9)) : x.rotation.z * (1 - k); }
    const chained = now.trapdoor < .01; for (let i = 0; i < locks.length; i++) { const r = rest.get(i ? 'padlock' : 'trapdoor_chain').p; locks[i].visible = laid || chained && !S.run.flags.cellarOpen; locks[i].position.set(r.x + (laid ? i ? .55 : .1 : 0), r.y - (laid ? .012 : 0), r.z + (laid ? .82 : 0)); } // laid: someone has put chain and padlock down beside the hatch
    sashT += (sash - sashT) * k; if (Math.abs(sashT - sash) > .0005 || sashT > .0005) for (let i = 0; i < wins.length; i++) wins[i].g.position.y = wins[i].y + sashT;
    if ((x = o('blanket_rope'))) x.visible = n === 4; if ((x = o('coat_keeper'))) x.visible = !P.coat; if (P.room === 'radio' && (x = o('radio_needle'))) { const r = rest.get('radio_needle').p, s = .12 * Math.sin(t * .11) + .004 * Math.sin(t * 2.3), ry = x.rotation.y; x.position.set(r.x + Math.cos(ry) * s, r.y, r.z - Math.sin(ry) * s); }
    for (let i = 0; i < mirrors.length; i++) { const m = mirrors[i]; m.g.visible = !!S.run.mirrors?.[m.id]; if (beam.shaft === m.id) m.g.rotation.y = -yaw; }
    clock(dt); photosTurn(dt, n); flood(dt);
  }
  function winch(dt) {
    const h = o('winch_hook'), r = o('winch_rope'), c = o('winch_can'); if (!h || !r) return; const at = S.lamp.winch?.at, goal = (at === 'service' ? TOP + 18.75 : TOP + 1.25), py = rest.get('winch_rope').p.y + TOP; if (hookY === null) hookY = goal;
    const d = goal - hookY, st = dt * 3.1; const mv = Math.abs(d) < st ? d : Math.sign(d) * st; hookY += mv; drumA += mv / .08; h.position.y = hookY - TOP; h.rotation.y += mv * .3; r.scale.y = Math.max(.1, py - hookY - .1); const dr = o('winch_drum'); if (dr) { dr.rotation.order = 'YXZ'; dr.rotation.x = drumA; }
    if (c) { c.visible = (at === 'kitchen' || at === 'service') && (S.lamp.winch.L || 0) > 0; c.position.set(h.position.x, h.position.y - .6, h.position.z); c.rotation.y = h.rotation.y; }
  }
  function clock(dt) { // real night time, 9 pm to 7 am. Stare at it and it slips back a minute; the night does not
    const m = o('clock_minute'), h = o('clock_hour'); if (!m || !h) return; if (S.player.room === 'watch' && ctx.camera) { m.getWorldPosition(v); v.sub(ctx.camera.position).normalize(); q.copy(ctx.camera.quaternion); const c = ctx.camera.matrixWorld.elements, dot = -(v.x * c[8] + v.y * c[9] + v.z * c[10]); stare = dot > .985 ? stare + dt : 0; away = dot > .9 ? 0 : away + dt; if (away > .8) skip = 0; if (stare > 5) { stare = 0; skip = Math.min(3, skip + 1); } } else skip = 0;
    const mins = Math.floor((S.clock.h * 60)) - skip; m.rotation.z = -((mins % 60) / 60) * Math.PI * 2; h.rotation.z = -(((mins / 60 + 21) % 12) / 12) * Math.PI * 2;
  }
  function photosTurn(dt, n) { // one on the first night, one more each night: they look out to sea. On the fifth they look at you. Never the empty frame
    const c = ctx.camera?.position; for (let i = 0; i < photos.length; i++) { const p = photos[i]; let a = 0; if (n >= 5 && c) { const w = Math.atan2(c.x - p.w.x, c.z - p.w.z) - p.r; a = clamp(Math.atan2(Math.sin(w), Math.cos(w)), -.75, .75); } else if (((i * 7) % 20) < n) a = (i % 10 < 5 ? 1 : -1) * .62; p.a += (a - p.a) * Math.min(1, dt * (n >= 5 ? 1.1 : 3)); p.f.rotation.y = p.r + p.a; }
  }
  function flood(dt) { // loose furniture floats once the water can carry it
    const f = S.flood; for (const q_ of floaters) { const w = f.on ? f.y - q_.p.y : -1, draft = q_.h * .45, up = Math.max(0, w - draft); if (up < .001 && q_.up < .001) continue; q_.up += (Math.min(up, 2.2) - q_.up) * Math.min(1, dt * 2); const k = clamp(q_.up * 4), t = ctx.time.now; q_.f.position.set(q_.p.x + k * .25 * Math.sin(t * .13 + q_.s), q_.p.y + q_.up + k * .02 * Math.sin(t * 1.3 + q_.s), q_.p.z + k * .25 * Math.cos(t * .11 + q_.s * 2)); q_.f.rotation.set(q_.r.x + k * (.5 + .1 * Math.sin(t * .9 + q_.s)), q_.r.y + k * .5 * Math.sin(t * .07 + q_.s), q_.r.z + k * (.3 * Math.sin(q_.s * 9) + .08 * Math.sin(t * 1.1 + q_.s))); }
  }
  function reset() {
    for (const id in open) { open[id] = id === 'front' || id === 'trapdoor' || id === 'balcony' ? 0 : 1; now[id] = open[id]; pose(id); } barOn = false; barT = 0; slotOn = laid = false; slotT = handle = sash = 0; stare = skip = 0; hookY = null; for (const b of bulbs) b.x = b.z = b.vx = b.vz = 0;
    for (const f of floaters) { f.f.position.copy(f.p); f.f.rotation.copy(f.r); f.up = 0; }
  }
  // a loose thing set down somewhere else for the night: x, z and turn from where the model has it. Floods and resets start from there
  function place(n, dx, dz, turn) { const f = floaters.find(q_ => q_.n === n), r = rest.get(n); if (!f || !r) return false; f.p.set(r.p.x + dx, r.p.y, r.p.z + dz); f.r.set(r.r.x, r.r.y + turn, r.r.z); f.up = 0; f.f.position.copy(f.p); f.f.rotation.copy(f.r); return true; }
  return { init, fixed, update, reset, openDoor, kick, place, bulbs, photos, doorNow: (id) => now[id] ?? 0, bar(v_) { barOn = !!v_; if (ctx.flags.nodraw) barT = +barOn; }, slot(v_) { slotOn = !!v_; }, turnHandle(s = 1.6) { handle = s; }, chainLaid(v_ = true) { laid = !!v_; }, openWindows(m = 0) { sash = +m || 0; }, rest, o };
}
