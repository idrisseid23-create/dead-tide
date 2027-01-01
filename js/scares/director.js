// The hidden director. Every 50 to 90 seconds, when it is quiet, it may let one small thing happen. At most one big thing a night.
// A quarter of the time it plays only the lead-up. It likes the place you have just stopped looking at.
// API: heads {show(opts), hide()}   force(n) plays event n now   tonight [n]   block(seconds)   log [{t, n}]   seen(pos) is it on screen   cool(pos) 0..1 how recently you looked away
// Saved: state.run.scares (this run) and state.perm.scareRuns (last three runs), so what you have seen comes back half as often.
import { createRunner } from '../story/script.js'; import { makeEvents } from './events.js'; import { makeHeads } from './heads.js';
export default function create(ctx) {
  const S = ctx.state, bus = ctx.bus, P = S.player, V = ctx.THREE.Vector3, d = new V(), f = new V(), R = createRunner(ctx), heads = makeHeads(ctx), looked = []; let next = 60, blocked = 0, played = new Set(), bigDone = false, tick = 0, busy = null;
  const api = {
    heads, tonight: [], log: [], events: null, block(s) { blocked = Math.max(blocked, s); },
    seen(p, r = 40) { const c = ctx.camera; c.getWorldDirection(f); d.copy(p).sub(c.position); const l = d.length(); return l < r && d.dot(f) / (l || 1) > .72; },
    cool(p) { let k = 0; for (const q of looked) { const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z; if (dx * dx + dy * dy + dz * dz < 9) k = Math.max(k, 1 - q.age / 12); } return k; },
    force(n) { const e = api.events.find(x => x.n === n); if (!e) return false; play(e); return true; },
    roll() { // which things may happen tonight
      const night = S.run.night, old = (S.perm.scareRuns || []).flat(); api.tonight = []; if (S.run.seedRoll == null) S.run.seedRoll = { body35: ctx.rng.chance(1 / 200), four: ctx.rng.chance(1 / 50) };
      for (const e of api.events) { if (night < e.from || (e.once && S.run.scares.includes(e.n))) continue; if (e.n === 35) { if (S.run.seedRoll.body35 && !S.run.scares.includes(35) && ctx.rng.chance(.5)) api.tonight.push(35); continue; } if (e.n === 36) { if (S.run.seedRoll.four) api.tonight.push(36); continue; } if (ctx.rng.chance(e.chance * (old.includes(e.n) ? .5 : 1))) api.tonight.push(e.n); }
      return api.tonight;
    },
    reset() { R.stopAll(); heads.hide(); next = 55 + ctx.rng() * 30; blocked = 25; played = new Set(); bigDone = false; busy = null; looked.length = 0; for (const e of api.events || []) e.off?.(); api.roll(); },
    init() { api.events = makeEvents(ctx, api); },
    snapshot: () => ({ tonight: api.tonight, played: [...played], bigDone }), restore(o) { if (!o) return; api.tonight = o.tonight; played = new Set(o.played); bigDone = o.bigDone; },
    fixed(dt) {
      R.step(dt); if (S.mode !== 'night') return; for (const q of looked) q.age += dt; if ((tick += dt) > .5) { tick = 0; ctx.camera.getWorldDirection(f); d.copy(ctx.camera.position).addScaledVector(f, 3); looked.push({ x: d.x, y: d.y, z: d.z, age: 0 }); if (looked.length > 30) looked.shift(); }
      for (const e of api.events) if (e.live && api.tonight.includes(e.n) && !played.has(e.n)) e.live(dt);
      if (blocked > 0) blocked -= dt; next -= dt; if (next > 0) return; if (!quiet()) { next = 6; return; } next = 50 + ctx.rng() * 40; if (ctx.rng.chance(.25)) return lead();
      let best = null, bs = 0; for (const n of api.tonight) { if (played.has(n)) continue; const e = api.events.find(x => x.n === n); if (e.live || (e.big && bigDone) || (e.can && !e.can())) continue; const w = .5 + ctx.rng() + (e.at ? api.cool(e.at()) * 2 : 0); if (w > bs) { bs = w; best = e; } } best ? play(best) : ctx.rng.chance(.4) && lead();
    },
    update(dt) { heads.update(dt); for (const e of api.events || []) e.draw?.(dt); },
  };
  const quiet = () => blocked <= 0 && !busy && S.clock.running && !S.flood?.on && P.caught <= 0 && !P.dragged && (ctx.sys.enemies?.quietFor ?? 99) > 15 && !ctx.sys.voice?.busy && !S.ships.some(s => !s.gone && s.phase === 'lost');
  function play(e) { if (played.has(e.n) && !ctx.flags.debug) return; played.add(e.n); if (e.big) bigDone = true; S.run.scares.push(e.n); const all = S.perm.scareRuns ||= [[]]; all[all.length - 1].push(e.n); api.log.push({ t: S.clock.h, n: e.n }); bus.emit('scare', { n: e.n }); if (e.run) { busy = e.n; R.run((function* () { try { yield* e.run(); } finally { busy = null; } })(), 'scare ' + e.n); } }
  // Nothing happens. But something nearly did: one sound goes away, or the cat looks up
  function lead() { const k = ctx.rng.int(0, 3); api.log.push({ t: S.clock.h, n: 0, k }); bus.emit('scare:lead', { k }); if (k === 0) ctx.sys.audio?.hush?.(6); else if (k === 1) bus.emit('wick:stare', { s: 8 }); else if (k === 2) ctx.sys.audio?.play?.(ctx.rng.pick(['creak', 'drip', 'tick']), { pos: d.set(P.x + (ctx.rng() - .5) * 6, P.y + 2.6, P.z + (ctx.rng() - .5) * 6), gain: .5 }); else { ctx.sys.tower?.dim?.(.5, 1.2); } }
  bus.on('run:new', () => { const a = S.perm.scareRuns ||= []; a.push([]); while (a.length > 4) a.shift(); });
  bus.on('player:hurt', () => { blocked = Math.max(blocked, 20); }); bus.on('enemy:spawn', ({ e }) => { if (e.type !== 'hermit') blocked = Math.max(blocked, 10); });
  return api;
}
