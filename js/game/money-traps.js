// What the things you set down do to whatever walks into them. Called by money.js once a step, before the enemies move.
// It works on where a thing is, not on how it walks, so every kind of enemy obeys it and nobody else has to know.
//   barbed  half speed within reach of it, one use each time something goes in (5). On a window sill it also holds the ones climbing past outside
//   oil     he goes down the first time he steps in it. Lit by a flare it burns 6 s: 10 health a second
//   boards  150 more on one window        rattle  tins sound when anything crosses. Now and then they sound anyway
//   salt    no Hermit gets over it, tonight only
// Under 30% light a Climber may stop at a window and break it: 100 health, 30 a blow (state 'sill').
// Also here: a harpoon bolt holds him where he is for 6 s, and the bat sends him 3 m.
// API: fixed(dt)  reset()  near(x,y,z,room) -> window or null  winHp(key)  log[] (tests)
// Events: trap:hit{trap,e}  trap:rattle{trap,e|null}  window:hit{key,hp}  window:broken{key,e}
import { TOP, ROOMS, outerRadius } from '../core/map.js';
import { note } from './lamp-spots.js';
const Y = Object.fromEntries(ROOMS.map(r => [r.id, r.y])), WIN_Y = 1.7, SILL = 100, BLOW = 30, EVERY = 1.5;
// angle of each room's two windows, from the tower model (window_<room>_a and _b)
const WIN = { kitchen: [[2.31, -2.56], [-2.52, 2.35]], workshop: [[-2.17, 2.42], [2.38, -2.22]], radio: [[2.07, -2.3], [-2.27, 2.11]], bunk: [[-1.94, 2.16], [2.12, -1.98]], watch: [[1.81, -2.01], [-1.97, 1.84]], service: [[-1.71, 1.9], [1.86, -1.74]] };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), R2 = { barbed: 1.15, oil: .8, rattle: .9, salt: 1.2 };
export function makeTraps(ctx, money) {
  const S = ctx.state, bus = ctx.bus, P = S.player, v = new ctx.THREE.Vector3(), E = () => ctx.sys.enemies, last = new Map(), pins = new Map(), shove = []; let broken = {}, hp = {}, loose = 50; const windows = [];
  for (const room in WIN) WIN[room].forEach(([x, z], i) => windows.push({ key: room + '|' + 'ab'[i], room, side: 'ab'[i], x, z, y: Y[room] + WIN_Y, a: Math.atan2(x, -z) }));
  const snd = (n, x, y, z, o) => ctx.sys.audio?.play?.(n, { pos: v.set(x, y, z), ...o }), placed = () => S.run.placed || [];
  const api = {
    windows, log: [], winHp: (key) => hp[key] ?? SILL, get broken() { return broken; },
    near(x, y, z, room) { let b = null, d = 2.3; for (const w of windows) { if (w.room !== room || Math.abs(w.y - y) > 3) continue; const q = Math.hypot(w.x - x, w.z - z); if (q < d) { d = q; b = w; } } return b; },
    boardsOn: (key) => placed().find(t => t.kind === 'boards' && t.win === key) || null,
    reset() { last.clear(); pins.clear(); shove.length = 0; broken = {}; hp = {}; loose = 40 + ctx.rng() * 50; api.log.length = 0; },
    fixed(dt) {
      const A = S.enemies, T = placed(); if (!A.length && !T.length) return;   // T can get shorter while we look: a roll wears out
      for (let i = 0; i < A.length; i++) {
        const e = A[i]; if (e.gone) { last.delete(e.id); pins.delete(e.id); continue; }
        let q = last.get(e.id); if (!q) last.set(e.id, q = { x: e.x, y: e.y, z: e.z, a: e.a, inT: null, oiled: null, sill: false, tried: '' });
        const pin = pins.get(e.id); if (pin) { pin.t -= dt; if (pin.t <= 0) pins.delete(e.id); else { e.x = pin.x; e.z = pin.z; if (e.state !== 'fall' && e.state !== 'down') e.y = pin.y; if (e.state === 'hold') { e.state = 'chase'; e.t = -.2; } } }
        if (e.type !== 'crowe') { // he does not notice wire
          let hit = null; for (let k = 0; k < T.length; k++) { const t = T[k]; if (t.kind === 'boards' || t.kind === 'eye') continue; if (!touches(t, e)) continue; hit = t;
            if (t.kind === 'barbed') { if (e.state !== 'fall' && e.state !== 'down') { const o = .5; e.x = q.x + (e.x - q.x) * o; e.y = q.y + (e.y - q.y) * o; e.z = q.z + (e.z - q.z) * o; if (e.a !== undefined && q.a !== undefined) e.a = q.a + (e.a - q.a) * o; } if (q.inT !== t) { money.wearTrap(t, 1); snd('chain', t.x, t.y + .2, t.z, { gain: .35, rate: 1.5 }); bus.emit('trap:hit', { trap: t, e }); } }
            else if (t.kind === 'oil') oil(t, e, q, dt);
            else if (t.kind === 'rattle') { if (q.inT !== t) rattle(t, e); }
            else if (t.kind === 'salt' && e.type === 'hermit') { const d0 = Math.hypot(q.x - t.x, q.z - t.z), d1 = Math.hypot(e.x - t.x, e.z - t.z); if (d1 < d0) { e.x = q.x; e.z = q.z; if (e.state === 'leap') { e.state = 'circle'; e.t = 0; } } if (q.inT !== t) bus.emit('trap:hit', { trap: t, e }); }
            break; }
          q.inT = hit;
        }
        if (e.type === 'climber') window_(e, q, dt); q.x = e.x; q.y = e.y; q.z = e.z; q.a = e.a;
      }
      for (let i = shove.length - 1; i >= 0; i--) { const s = shove[i], e = s.e; shove.splice(i, 1); if (e.gone || ['fall', 'climb', 'cling', 'over'].includes(e.state)) continue; const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1, more = s.to - d; if (more <= 0) continue; let x = e.x + dx / d * more, z = e.z + dz / d * more; const r = Math.hypot(x, z), in_ = e.inside || P.room !== 'outside' && P.room !== 'balcony' && r < 6; if (in_ && r > 2.8) { x *= 2.8 / r; z *= 2.8 / r; } e.x = x; e.z = z; const q = last.get(e.id); if (q) { q.x = x; q.z = z; } }
      // nothing is there. They rattle anyway
      if (S.clock.running) { loose -= dt; if (loose <= 0) { loose = 70 + ctx.rng() * 110; const t = T.filter(t => t.kind === 'rattle'); if (t.length && !E()?.rush) rattle(ctx.rng.pick(t), null); } }
    },
  };
  function touches(t, e) {
    const r = R2[t.kind] || 1, out = !e.inside && ['climb', 'cling', 'sill'].includes(e.state);
    if (out) return t.win && t.kind === 'barbed' ? Math.abs(e.y + 1 - t.wy) < 1.6 && Math.abs(wrap(Math.atan2(e.x, -e.z) - t.wa)) < .42 : false;
    return Math.abs(t.y - e.y) < (t.stairs ? 1.1 : 1.4) && (t.x - e.x) ** 2 + (t.z - e.z) ** 2 < r * r;
  }
  function oil(t, e, q, dt) {
    if (t.lit > 0) { if (e.type === 'tangle' || e.state === 'down') return; e.hp -= 10 * dt; q.burn = (q.burn || 0) + 10 * dt; if (e.hp <= 0) { const T = E()?.TYPES?.[e.type]; T?.hit?.(e, 1, E(), ctx, 'fire'); } return; }
    if (q.oiled === t || e.state === 'fall' || e.state === 'down') return; q.oiled = t; if (e.type !== 'climber' && e.type !== 'hermit') return;
    snd('slosh', e.x, e.y + .2, e.z, { gain: .6 }); snd('body_drop', e.x, e.y + .2, e.z, { gain: .8 }); bus.emit('trap:hit', { trap: t, e }); e.downFor = 3; E()?.go?.(e, 'down'); if (e.type === 'hermit') e.t = 5;
  }
  function rattle(t, e) { for (let i = 0; i < (e ? 4 : 2); i++) ctx.after(i * .16, () => snd('can', t.x, t.y + .3, t.z, { gain: e ? .9 : .5, rate: 1.15 + .1 * (i % 3) })); note(ctx, `tins rattling, ${where(t)}`); api.log.push({ h: S.clock.h, by: e?.type ?? null }); bus.emit('trap:rattle', { trap: t, e: e || null }); }
  const where = (t) => t.stairs ? 'on the stair' : t.room && Y[t.room] !== undefined ? `in the ${t.room === 'lamp' || t.room === 'radio' || t.room === 'watch' || t.room === 'bunk' || t.room === 'service' ? t.room + ' room' : t.room}` : 'outside';
  // ---- windows. The wall he climbs has two to a floor, and in the dark he does not need to go all the way up
  function window_(e, q, dt) {
    const c = ctx.sys.lamp?.climb;
    if (e.state === 'climb' && c?.breakGlass && e.y > TOP + 1) {
      if (!q.win) { const room = ROOMS.find(r => r.y > TOP && r.id !== 'lamp' && r.y + .3 > e.y && r.y - e.y < 3.3); if (room && q.tried !== room.id) { q.tried = room.id; let b = null, d = 1.25; for (const w of windows) if (w.room === room.id) { const k = Math.abs(wrap(w.a - e.a)); if (k < d) { d = k; b = w; } } if (b && ctx.rng.chance(room.id === 'workshop' ? .7 : .3)) q.win = b; } }
      const w = q.win; if (w) { const d = wrap(w.a - e.a); e.a += Math.sign(d) * Math.min(Math.abs(d), dt * .55); if (e.y > w.y - 1.25) { if (Math.abs(d) < .12) { e.state = 'sill'; e.t = 0; e.y = w.y - 1.2; e.blow = .9; e.human?.play?.('hands_up', { loop: true, fade: .25 }); note(ctx, `somebody is at the ${w.room === 'workshop' ? 'workshop' : w.room + ' room'} window`); } else q.win = null; } }
    } else if (e.state === 'sill') {
      const w = q.win; if (!w) return E()?.fall?.(e); q.sill = true; const r = outerRadius(e.y) + .28; e.a = w.a; e.x = Math.sin(w.a) * r; e.z = -Math.cos(w.a) * r; e.yaw = w.a + Math.PI; e.blow -= dt; if (e.blow > 0) return; e.blow = EVERY;
      const b = api.boardsOn(w.key); if (b) { b.hp -= BLOW; if (b.hp <= 0) { const over = -b.hp; money.wearTrap(b, 1); hp[w.key] = (hp[w.key] ?? SILL) - over; } snd('wood_knock', w.x, w.y, w.z, { gain: 1 }); } else { hp[w.key] = (hp[w.key] ?? SILL) - BLOW; snd('tick', w.x, w.y, w.z, { gain: 1, rate: .7 }); }
      bus.emit('window:hit', { key: w.key, hp: hp[w.key] ?? SILL, boards: b ? Math.max(0, b.hp) : 0 }); ctx.sys.tower?.kick?.(w.room, .15, .1); if ((hp[w.key] ?? SILL) > 0 || api.boardsOn(w.key)) return;
      broken[w.key] = true; snd('glass_break', w.x, w.y, w.z, { gain: 1.1 }); if (!S.run.flags.glassSting) { S.run.flags.glassSting = true; snd('sting_glass', w.x, w.y, w.z, { bus: 'scare' }); } note(ctx, 'a window has gone in'); bus.emit('window:broken', { key: w.key, e });
      e.inside = true; e.y = Y[w.room]; e.x = Math.sin(w.a) * 2.3; e.z = -Math.cos(w.a) * 2.3; e.to = ctx.rng.chance(.4) ? 'you' : 'stove'; q.win = null; q.sill = false; E()?.go?.(e, 'inside');
    } else if (q.sill) { q.sill = false; q.win = null; if (!e.inside && e.y > TOP + 2 && ['chase', 'down', 'walk'].includes(e.state)) E()?.fall?.(e); }   // knocked off the sill
  }
  bus.on('player:hit', ({ weapon, e }) => {
    if (!e || e.gone) return; if (weapon === 'harpoon' && e.type !== 'crowe') pins.set(e.id, { t: 6, x: e.x, y: e.y, z: e.z });
    if (weapon === 'bat' && e.type !== 'crowe' && e.type !== 'tangle' && e.type !== 'diver') { const q = last.get(e.id) || e; shove.push({ e, to: Math.hypot(q.x - P.x, q.z - P.z) + 3 }); }   // from where he stood when it landed
  });
  return api;
}
