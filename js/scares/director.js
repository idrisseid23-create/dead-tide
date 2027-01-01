// The hidden director. Every 50 to 90 seconds of quiet it lets one small thing happen, at most one big thing a night. Seven seconds before, a lead-up:
// a sound goes away, the cat looks up, the lamp dips. A quarter of the time the lead-up is all there is. It likes the place he has just stopped looking at.
// API: heads {show(opts), hide()}   force(n) plays event n now (false: nothing to play it on)   tonight [n]   block(seconds)   sweep() puts everything back
//   seen(pos, r) is it in front of his eyes now   cool(pos) 0..1: 0 in view or not looked at lately, 1 he looked away this moment   events: [{n, from, chance, once, big}]
//   why: what keeps it waiting now ('' = nothing)
//   since: seconds since the last one
//   log [{t hour, s seconds, n, pos, cool, seen (it began in front of his eyes), face, k}]   n: 1..36, 0 = only the lead-up (k why), -1 = a touch: something small and unnumbered (k which)
// Saved: run.scares (this run), perm.scareRuns [{id, list}] (this run and the three before it: what was in those comes half as often).
import { createRunner } from '../story/script.js'; import { makeEvents } from './events.js'; import { makeHeads } from './heads.js'; import { makeDread } from './dread.js';
const LEAD = 7, N = 24;
export default function create(ctx) {
  const S = ctx.state, bus = ctx.bus, P = S.player, V = ctx.THREE.Vector3, R = createRunner(ctx), heads = makeHeads(ctx), place = new V();
  const look = Array.from({ length: N }, () => ({ x: 0, y: -99, z: 0, dx: 0, dy: 0, dz: 0, t: -99 }));   // where he looked, twice a second, the last twelve seconds
  let next = 60, blocked = 0, played = new Set(), bigDone = false, tick = 0, li = 0, clock = 0, busy = 0, busyT = 0, pending = null, mode = '', lastAt = -99;
  const api = {
    heads, tonight: [], log: [], events: [], runner: R, get played() { return played; }, get next() { return next; }, get bigDone() { return bigDone; }, block(s) { blocked = Math.max(blocked, s); },
    say(text) { bus.emit('sound:key', { text }); }, noticed: null, get clock() { return clock; }, get quiet() { return quiet(); }, get calm() { return calm(); }, get since() { return clock - lastAt; }, get why() { return why() || (busy ? 'busy ' + busy : ctx.sys.voice?.busy ? 'voice' : ''); },
    seen(p, r = 40) { const y = P.y + (P.eye || 1.62), c = Math.cos(P.pitch); return sees(P.x, y, P.z, Math.sin(P.yaw) * c, Math.sin(P.pitch), -Math.cos(P.yaw) * c, p, r); },
    cool(p) { if (api.seen(p, 40)) return 0; let k = 0; for (const q of look) { const a = clock - q.t; if (a > 12 || !sees(q.x, q.y, q.z, q.dx, q.dy, q.dz, p, 40)) continue; k = Math.max(k, 1 - a / 12); } return k; },
    event: (n) => api.events.find(x => x.n === n), force(n) { const e = api.event(n); return e ? play(e, true) : false; },
    roll() { // which things may happen tonight
      const night = S.run.night || 1, had = before(), r = ctx.rng; api.tonight = []; S.run.seedRoll ||= { body35: r.chance(1 / 200) ? r.int(2, 4) : 0, four: r.chance(1 / 50) };
      for (const e of api.events) { if (night < e.from || e.once && S.run.scares.includes(e.n)) continue; if (e.rare) { const q = S.run.seedRoll[e.rare]; if (e.n === 36 ? q : q === night) api.tonight.push(e.n); } else if (r.chance(e.chance * (had.has(e.n) ? .5 : 1))) api.tonight.push(e.n); }
      return api.tonight;
    },
    sweep() { R.stopAll(); heads.hide(); pending = null; busy = 0; for (const e of api.events) e.off?.(); },
    reset() { api.sweep(); next = 50 + ctx.rng() * 40; blocked = 25; played = new Set(); bigDone = false; for (const q of look) q.t = -99; dread.reset(); api.roll(); },
    init() { api.events = makeEvents(ctx, api); },
    snapshot: () => ({ tonight: api.tonight.slice(), played: [...played], bigDone }), restore(o) { if (!o) return; api.tonight = o.tonight.slice(); played = new Set(o.played); bigDone = o.bigDone; },
    fixed(dt) {
      clock += dt; R.step(dt); if (mode !== S.mode) { if (mode === 'night') { api.sweep(); dread.end(); } mode = S.mode; } if (S.mode !== 'night') return;
      if ((tick += dt) > .5) { tick = 0; const q = look[li++ % N], c = Math.cos(P.pitch); q.x = P.x; q.y = P.y + (P.eye || 1.62); q.z = P.z; q.dx = Math.sin(P.yaw) * c; q.dy = Math.sin(P.pitch); q.dz = -Math.cos(P.yaw) * c; q.t = clock; }
      dread.fixed(dt); api.events.tick?.(); for (let i = 0; i < api.events.length; i++) { const e = api.events[i]; if (e.live && !played.has(e.n) && (e.armed || api.tonight.includes(e.n))) e.live(dt); }
      if (blocked > 0) blocked -= dt; if (busy && (busyT -= dt) < 0) busy = 0; next -= dt;
      if (pending) { if (!calm()) { note(0, null, 'rush'); pending = null; } else if (next <= 0) { const p = pending; pending = null; next = 50 - LEAD + ctx.rng() * 40; p(); } return; }
      if (next > 0) return; if (!quiet()) { next = 3; return; } next = LEAD; pending = decide; lead();
    },
    update(dt) { heads.update(dt); for (let i = 0; i < api.events.length; i++) api.events[i].draw?.(dt); dread.update?.(dt); },
  };
  const dread = api.dread = makeDread(ctx, api);
  // Could he have seen p from there? Floors stop the eye: inside, only the same room counts.
  function sees(x, y, z, dx, dy, dz, p, r) { const a = p.x - x, b = p.y - y, c = p.z - z, l = Math.hypot(a, b, c) || 1; if (l > r || (a * dx + b * dy + c * dz) / l < .7) return false; const inT = x * x + z * z < 15 && y > 2, pT = p.x * p.x + p.z * p.z < 14 && p.y > 2; return inT && pT ? Math.abs(b) < 2.9 && Math.floor((p.y - 7.15) / 3.6) === Math.floor((y - 7.2) / 3.6) : inT && !pT ? l > 2.4 || y > 28 : true; }
  // no one is in a hurry: nothing climbs, nothing holds him, no water in the house, nobody drowning on the rocks
  const why = () => blocked > 0 ? 'blocked' : !S.clock.running ? 'clock' : S.flood?.on ? 'flood' : P.caught > 0 || P.dragged ? 'held' : P.hp <= 0 ? 'down' : (ctx.sys.enemies?.quietFor ?? 99) <= 15 ? 'rush' : S.ships.some(s => !s.gone && s.phase === 'lost') ? 'wreck' : '';
  const calm = () => !why(), quiet = () => calm() && !busy && !ctx.sys.voice?.busy;
  const before = () => { const s = new Set(); for (const r of S.perm.scareRuns || []) if (Array.isArray(r)) r.forEach(n => s.add(n)); else if (r.id !== S.run.scareId) r.list.forEach(n => s.add(n)); return s; };
  function remember(n) { if (!S.run.scares.includes(n)) S.run.scares.push(n); S.run.scareId ||= S.perm.scareN = (S.perm.scareN || 0) + 1; const a = S.perm.scareRuns = (S.perm.scareRuns || []).filter(r => r && !Array.isArray(r)); let r = a.find(x => x.id === S.run.scareId); if (!r) { a.push(r = { id: S.run.scareId, list: [] }); while (a.length > 4) a.shift(); } if (!r.list.includes(n)) r.list.push(n); ctx.save?.savePerm?.(); }
  function note(n, pos, k) { const o = { t: +S.clock.h.toFixed(3), s: +clock.toFixed(2), night: S.run.night, n, face: +P.yaw.toFixed(2), room: P.room }; if (k) o.k = k; if (pos) { o.pos = [+pos.x.toFixed(2), +pos.y.toFixed(2), +pos.z.toFixed(2)]; o.cool = +api.cool(pos).toFixed(2); if (api.seen(pos, 14)) o.seen = true; } if (k !== 'rush') lastAt = clock; api.log.push(o); if (api.log.length > 400) api.log.shift(); return o; }
  // may it start here and now? An event that is put somewhere (at) is never put in front of his eyes, unless it says so (open)
  const ready = (e) => { if (e.can && !e.can()) return false; if (!e.at || e.open) return true; const p = e.at(); return !!p && !api.seen(p, 14); };
  function play(e, forced) {
    if (!forced && (played.has(e.n) || e.big && bigDone)) return false; const p = e.at?.(); if (p) place.copy(p); const o = note(e.n, p ? place : null); if (forced) o.forced = true;
    if (!forced && next < 50 - LEAD) { next = 50 - LEAD + ctx.rng() * 40; pending = null; } played.add(e.n); if (e.big) bigDone = true; remember(e.n); bus.emit('scare:small', { n: e.n }); if (!e.run) return true; if (!e.bg) { busy = e.n; busyT = e.max || 40; }
    R.run((function* () { try { yield* e.run(forced); } finally { if (busy === e.n) busy = 0; o.end = +clock.toFixed(2); } })(), 'scare ' + e.n); return true;
  }
  const decide = () => { if (ctx.rng.chance(.25)) { note(0, null, 'lead'); return 'lead'; } return choose(); };   // a quarter of the time the lead-up was all
  Object.assign(api, { play, decide, pick: choose });
  function choose() { // the best thing for this moment. Nothing that fits: one touch of the other kind
    let best = null, bs = -1; for (const n of api.tonight) { const e = api.event(n); if (!e || e.live || played.has(n) || e.big && bigDone || !ready(e)) continue; const p = e.at?.(), s = (.5 + ctx.rng()) * (p ? .4 + 1.6 * api.cool(p) : .6); if (s > bs) { bs = s; best = e; } }
    if (best) { play(best); return best.n; } const t = dread.touch(); note(-1, t?.pos || null, t?.k || 'still'); return -1;
  }
  // Something nearly happens. One sound goes away, or the cat looks up, or the lamp forgets itself
  function lead() {
    let k = ctx.rng.int(0, 3); if (k === 3 && !ctx.sys.tower?.dim) k = 0; if (k === 1 && !ctx.sys.wick?.stare && !ctx.sys.wick?.pos) k = 2; api.lastLead = k; bus.emit('scare:lead', { k });
    if (k === 0) ctx.sys.audio?.hush?.(LEAD + 1.5); else if (k === 1) bus.emit('wick:stare', { s: 9 }); else if (k === 2) { const up = P.room !== 'outside', a = ctx.rng() * 6.28; ctx.sys.audio?.play?.(ctx.rng.pick(up ? ['creak', 'drip', 'tick'] : ['drip', 'creak']), { pos: new V(P.x + Math.sin(a) * 2.6, P.y + (up ? 3.4 : 1), P.z + Math.cos(a) * 2.6), gain: .5 }); } else ctx.sys.tower.dim(.55, 1.4);
  }
  // the story itself makes the fourth knock when the run was born for it (night1.js knocks)
  bus.on('scare', (d) => { if (d?.n !== 36 || played.has(36)) return; const p = ctx.sys.tower?.anchor?.('trapdoor', place); note(36, p || null).story = true; played.add(36); remember(36); });
  bus.on('player:hurt', (e) => { if (e?.from || e?.n > 3) blocked = Math.max(blocked, 20); }); bus.on('enemy:spawn', ({ e } = {}) => { if (e?.type !== 'hermit') blocked = Math.max(blocked, 10); });
  return api;
}
