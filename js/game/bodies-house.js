// The boathouse: 24 places, who lies where, the log, the lock, and the count at dawn.
// Stored bodies live in state.run.stored: { n (1..41, 0 = nobody), slab 0..23, night, kind, tied, gone, logged, wrong: the name you wrote if it was not his }.
// write() asks which of three names is his; names(n) the three; log(n) writes it (no n = the right one).
import { makeSpots, anchorPos, note } from './lamp-spots.js';
import { PLACES } from '../core/map.js';
import { PAY } from './money.js';
import { PEOPLE, person } from './bodies-data.js';
const [BX, BZ, BY] = PLACES.boathouse;
export const HOUSE = { x0: BX - 4.7, x1: BX + 4.7, z0: BZ - 3.3, z1: BZ + 3.3, y: BY };
export const inHouse = (x, z, m = 0) => x > HOUSE.x0 - m && x < HOUSE.x1 + m && z > HOUSE.z0 - m && z < HOUSE.z1 + m;
// Places 0-5 lower wooden slabs, 6-11 upper ones (north wall, heads to the wall), 12-17 and 18-23 on the floor.
export function slabAt(i, out) {
  const c = i % 6;
  if (i < 12) { out.x = HOUSE.x0 + .9 + c * 1.5; out.z = HOUSE.z0 + 1.02; out.y = BY + (i < 6 ? .5 : 1.4); out.yaw = 0; }
  else if (i < 18) { out.x = HOUSE.x0 + 1.1 + c * 1.45; out.z = BZ - .1; out.y = BY + .02; out.yaw = 0; }
  else { out.x = BX - .1 + c * .84; out.z = HOUSE.z1 - 1; out.y = BY + .02; out.yaw = Math.PI; }
  return out;
}

export function makeHouse(ctx, api) {
  const S = ctx.state, bus = ctx.bus, add = makeSpots(ctx).add, tmpl = { x: 0, y: 0, z: 0, yaw: 0 }, v = new ctx.THREE.Vector3();
  const M = S.morgue = { locked: true, away: 0, counted: false, actual: 0, logged: 0, dawn: false, extra: -1, missing: -1 };
  const stored = () => S.run.stored; let writing = false;
  // the boathouse model may name its places slab.0 to slab.23; asked once, then kept
  let spots = null; const find = () => { const a = ctx.sys.places?.anchor; spots = []; for (let i = 0; i < 24; i++) { const s = slabAt(i, {}); let r = null; try { r = a?.('slab.' + i, v) || a?.('slab' + i, v); } catch { r = null; } if (r) { s.x = v.x; s.y = v.y; s.z = v.z; } spots.push(s); } };
  const at = (i, out) => { if (!spots) find(); const s = spots[i]; out.x = s.x; out.y = s.y; out.z = s.z; out.yaw = s.yaw; return out; };
  const used = (i) => { const s = stored(); for (let k = 0; k < s.length; k++) if (s[k].slab === i && !s[k].gone) return true; return i === 23 && S.run.deaths === 0; };
  const freeSlab = () => { for (let i = 0; i < 24; i++) if (!used(i)) return i; return -1; };
  const pending = () => { const s = stored(); for (let k = 0; k < s.length; k++) if (!s[k].logged && !s[k].gone && s[k].n) return s[k]; return null; };
  const nearest = (r, ok) => { const s = stored(), P = S.player; let b = null, d = r * r; for (let k = 0; k < s.length; k++) { if (!ok(s[k])) continue; at(s[k].slab, tmpl); const q = (tmpl.x - P.x) ** 2 + (tmpl.z - P.z) ** 2; if (q < d) { d = q; b = s[k]; } } return b; };
  const notTied = (s) => !s.tied && !s.gone && s.n > 0, any = (s) => !s.lifted;
  const posOf = (s, out) => { if (!s) return out.set(0, -99, 0); at(s.slab, tmpl); return out.set(tmpl.x, tmpl.y + .3, tmpl.z); };

  const slabPos = (out) => { const i = freeSlab(); if (i < 0) return out.set(0, -99, 0); at(i, tmpl); return out.set(tmpl.x, tmpl.y + .2, tmpl.z); };
  add({ id: 'morgue.slab', pos: slabPos, radius: 6.6, needLook: false, label: 'Lay the body down', hold: 2, when: () => !!api.dragged && inHouse(S.player.x, S.player.z, -.1) && freeSlab() >= 0, use: () => { const b = api.dragged, i = freeSlab(); api.letGo(); house.store(b, i); } });
  const logPos = anchorPos(ctx, 'places', ['morgue.log', 'boathouse.log', 'log'], HOUSE.x0 + .5, BY + 1.2, HOUSE.z1 - .6);
  add({ id: 'morgue.log', pos: logPos, radius: 2.2, label: 'Write the name in the log', hold: 2, when: () => !!pending() && !writing, use: () => house.write() });
  const doorPos = anchorPos(ctx, 'places', ['boathouse.door', 'morgue.door'], 33, BY + 1.1, HOUSE.z1 + .35);
  add({ id: 'morgue.lock', pos: doorPos, radius: 2, label: 'Lock the boathouse', hold: 2, when: () => !M.locked && !api.dragged, use: () => { M.locked = true; M.away = 0; ctx.sys.audio?.play?.('chain', { pos: doorPos(v) }); bus.emit('morgue:lock', { on: true }); } });
  add({ id: 'morgue.open', pos: doorPos, radius: 2.4, label: 'Unlock the boathouse', hold: .5, when: () => M.locked, use: () => house.unlock() });
  add({ id: 'morgue.tie', pos: (o) => posOf(nearest(1.9, notTied), o), radius: 2, label: 'Tie him down with wire', hold: 3, when: () => !M.dawn && !api.dragged && (S.run.items.wire > 0 || S.run.items.barbed > 0) && !!nearest(1.9, notTied), use: () => { const s = nearest(1.9, notTied); s.tied = true; if (S.run.items.wire > 0) S.run.items.wire--; else S.run.items.barbed--; } });
  add({ id: 'morgue.lift', pos: (o) => posOf(nearest(1.9, any), o), radius: 2, label: 'Lift the sheet', hold: 2, when: () => M.dawn && !!nearest(1.9, any), use: () => house.lift(nearest(1.9, any)) });
  // plain wire: a coil on the workshop wall, one each run
  add({ id: 'work.wire', pos: anchorPos(ctx, 'tower', ['workshop.wire', 'wire'], 2.2, PLACES.tower[2] + 3.6 + 1.3, 2), label: 'Take the wire', hold: .5, when: () => !S.run.flags.gotWire, use: () => { S.run.flags.gotWire = true; S.run.items.wire = (S.run.items.wire || 0) + 2; note(ctx, 'Wire. Enough for two.'); } });

  const house = {
    M, at, used, freeSlab, inHouse,
    reset() { writing = false; M.locked = true; M.away = 0; M.dawn = false; M.counted = false; M.extra = -1; M.missing = -1; },
    unlock() { M.locked = false; M.away = 0; ctx.sys.audio?.play?.('door_open', { pos: doorPos(v) }); bus.emit('morgue:lock', { on: false }); },
    store(b, i) { b.phase = 'slab'; b.slab = i; at(i, tmpl); b.x = tmpl.x; b.y = tmpl.y; b.z = tmpl.z; b.yaw = tmpl.yaw; stored().push({ n: b.who, slab: i, night: S.run.night, kind: b.kind, tied: false, gone: false, logged: false, body: b.id }); if (!S.run.laid.includes(b.who) && b.tagged) S.run.laid.push(b.who); ctx.sys.audio?.play?.('sheet'); bus.emit('body:stored', { body: b, slab: i }); },
    // The tag is blank. What you noticed when you rolled him over is all you have, and three names from the passenger list. Wrong, and he is laid to rest all the same,
    // but under somebody else's name: nothing goes in the Book. A bot with no choose() of its own reads the clue right.
    names(n) { // three of them, one is his. The Holt twins are always offered together: each wears the other's tag
      const p = person(n), twin = n === 35 ? 36 : n === 36 ? 35 : 0, from = PEOPLE.filter(q => q.n !== n && q.n !== twin && !q.special && (q.model === 'maud') === (p.model === 'maud') && !S.run.laid.includes(q.n)), list = [n]; if (twin) list.push(twin);
      while (list.length < 3 && from.length) list.push(from.splice(ctx.rng.int(0, from.length - 1), 1)[0].n); for (let i = list.length - 1; i > 0; i--) { const k = ctx.rng.int(0, i); [list[i], list[k]] = [list[k], list[i]]; } return list;
    },
    async write() {
      const s = pending(), p = s && person(s.n); if (!p || writing) return null; const L = house.names(s.n), right = L.indexOf(s.n), list = L.map(n => ({ label: `${person(n).name}, ${person(n).role}`, n })); writing = true; note(ctx, p.detail); const again = ctx.after(5, () => note(ctx, p.detail));
      let i = right; try { if (!ctx.flags.nodraw || ctx.bot?.choose) i = await (ctx.sys.ui?.choice?.(list, { timeout: 16, title: p.detail }) ?? right); } finally { writing = false; again(); } if (i < 0 || s.logged || s.gone) return null; return house.log(L[i]);
    },
    log(n) { const s = pending(); if (!s) return; if (n && n !== s.n) { s.logged = true; s.wrong = n; ctx.sys.audio?.play?.('pen'); const q = api.byId(s.body); if (q) { q.phase = 'logged'; q.tagged = true; } note(ctx, 'You write it down. The ink runs.'); bus.emit('body:laid', { body: q, who: s.n, slab: s.slab, wrong: n }); return false; } s.logged = true; ctx.sys.audio?.play?.('pen'); const b = api.byId(s.body); if (b) { b.phase = 'logged'; b.tagged = true; } api.name(s.n, 'boathouse'); bus.emit('body:laid', { body: b, who: s.n, slab: s.slab }); return true; },
    fixed(dt) { // left open and left alone, somebody gets up. Never on Night 1.
      if (M.locked || M.dawn || S.run.night < 2 || Math.hypot(S.player.x - BX, S.player.z - BZ) < 14) { M.away = 0; return; }
      M.away += dt; if (M.away < 60) return; M.away = -120; const s = stored().filter(q => q.night === S.run.night && !q.gone && !q.tied && q.n); if (!s.length) return;
      const out = s[s.length - 1]; out.gone = true; unlay(out.n); ctx.sys.audio?.play?.('sheet', { pos: v.set(BX, BY + 1, BZ) }); bus.emit('body:lost', { body: api.byId(out.body) || { who: out.n, kind: out.kind }, from: 'boathouse', hide: 'dockHead' });
    },
    // ---- dawn. A Late One has walked out and folded his sheet. A Hermit left alive has crept in under one.
    dawn(hermits) { // safe to call twice
      if (M.dawn) return M; M.dawn = true; M.counted = false; M.locked = false; let pay = 0;
      for (const s of stored()) if (s.kind === 'late' && s.night === S.run.night && !s.tied && !s.gone) { s.gone = true; M.missing = s.slab; S.run.flags.lateOut = s.n; unlay(s.n); }
      if (hermits > 0 && !(S.run.placed || []).some(t => t.kind === 'salt')) { const i = freeSlab(); if (i >= 0) { stored().push({ n: 0, slab: i, night: S.run.night, kind: 'hermit', tied: false, gone: false, logged: true }); M.extra = i; } }
      M.actual = 0; M.logged = 0; for (const s of stored()) { if (!s.gone) M.actual++; if (s.n && s.logged) M.logged++; if (s.night === S.run.night && !s.gone && s.n && s.logged) pay++; }
      if (pay) ctx.sys.money ? ctx.sys.money.earn(PAY.body * pay, 'bodies') : (S.run.cash += PAY.body * pay);
      bus.emit('morgue:dawn', { actual: M.actual, logged: M.logged }); return M;
    },
    count(n) { // the number the keeper writes in the book
      const right = n === M.actual; if (right && !M.counted) { M.counted = true; ctx.sys.money ? ctx.sys.money.earn(PAY.count, 'count') : (S.run.cash += PAY.count); }
      const diff = M.actual - M.logged; bus.emit('morgue:count', { n, right, diff }); return { right, actual: M.actual, logged: M.logged, diff };
    },
    lift(s) { // dawn: which one is it
      if (!s) return null; ctx.sys.audio?.play?.('sheet');
      const r = s.gone ? 'empty' : s.kind === 'hermit' && !s.n ? 'hermit' : 'dead';
      if (r === 'empty') { s.lifted = true; S.run.flags.lateKnown = s.n; note(ctx, 'Nobody. The sheet is folded.'); }
      else if (r === 'hermit') { stored().splice(stored().indexOf(s), 1); M.extra = -1; M.actual--; note(ctx, 'The shoes do not reach the board.'); ctx.sys.enemies?.spawn?.('hermit', { x: HOUSE.x1 - 1, y: BY, z: BZ, flee: true }); }
      else note(ctx, api.line(s.n));
      bus.emit('morgue:lift', { slab: s.slab, what: r, who: s.n }); return r;
    },
    // Night 5: everyone stands. Returns the numbers that were laid to rest, and clears the boards.
    riseAll() { const names = stored().filter(s => s.n && !s.gone).map(s => s.n); S.run.stored = []; bus.emit('morgue:rise', { names }); return names; },
  };
  function unlay(n) { const a = S.run.laid, i = a.indexOf(n); if (i >= 0) a.splice(i, 1); if (!S.run.lost.includes(n)) S.run.lost.push(n); }
  return house;
}
