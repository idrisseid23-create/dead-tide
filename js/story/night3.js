// Night 3: Storm. Water comes up the well. Then it all stops, and there are ten of them on the sand.
import { TOP, PLACES } from '../core/map.js'; import { DIST } from '../world/north.js'; import { knocks } from './night1.js'; import { bell, annie, caller, walksIn, CASTAWAY } from './beats.js';
// From this night a real castaway sometimes knocks. Turn him away and you hear about it. Hit him and June goes quiet.
function* castaway(api) {
  const { ctx, state } = api, f = state.run.flags; if (f.castaway || ctx.rng.chance(.35)) return; f.castaway = true; const n = ctx.rng.pick([1, 2]), r = yield* caller(api, { who: 'castaway', model: n === 1 ? 'sailor4' : 'sailor1', lines: CASTAWAY(n), wait: 45 });
  if (r.out === 'in') { f.savedCastaway = true; ctx.sys.money?.earn?.(25, 'castaway'); api.log('Somebody real came to the door. Dripping. I nearly did not open it.'); const h = r.h; if (h?.root) { h.play?.('walk_slow', { loop: true }); for (let t = 0; t < 4; t += 1 / 30) { const k = t / 4; h.root.position.set(-1.6 * k, TOP, 5.7 - 5.6 * k); h.root.rotation.y = .3 * k; yield 1 / 30; } h.play?.('sit', { loop: true }); h.root.rotation.y = 1.2; } yield () => state.mode === 'dawn'; }
  else { r.h?.dispose?.(); if (r.out === 'away' || r.out === 'none') { api.caption('wet footsteps, going back the way they came'); f.turnedAway = true; } }
}
// the shore is a curve and they lie in a straight line, as if somebody had put them there: none of them nearer the water than the shore allows
function straight(list) { const a = list[0], z = list.at(-1); if (!z || a === z) return; const at = (b) => a.x1 + (z.x1 - a.x1) * (b.z - a.z) / (z.z - a.z), k = Math.max(...list.map(b => at(b) - b.x1)); for (const b of list) { const x = at(b) - k; b.x += x - b.x1; b.x1 = x; } }
function* ten(api, again = false) { // the eye of the storm: 216 seconds, ten people in a straight line
  const { ctx, state } = api; if (!again) { ctx.sys.bodies?.storm?.(10, 7); straight(state.bodies.filter(b => b.until)); } const bellRun = api.run((function* () { let i = 0; while (state.clock.h < 7) { ctx.bus.emit('bell', { left: (7 - state.clock.h) * 72, first: i++ === 0, storm: true }); yield 2.9; } })(), 'storm bell');
  if (!again) { yield 3; yield api.say('june.n3.eye'); yield 9; yield api.say('june.n3.ten'); } yield () => state.clock.h >= 6.72; yield api.say('june.n3.wind'); yield () => state.clock.h >= 7; bellRun.stop(); const got = state.bodies.filter(b => b.until && ['slab', 'logged'].includes(b.phase)).length; api.log(got ? `Ten on the sand. I brought in ${['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'all ten'][got]}.` : 'Ten on the sand. I did not get to any of them.');
}
function* marigold(api) { // the truth, if you choose to tell it
  const { ctx, state } = api, f = state.run.flags; ctx.sys.audio?.duck?.(20); yield api.say('june.n3.marigold'); const open = api.sound('static', { gain: .1, loop: true }); api.onEnd(() => open?.stop?.()); api.caption('the line stays open'); yield () => state.clock.h >= 9.33; open?.stop?.(2); const i = yield api.choice(['It’s 2022, June.', 'I can hear you. Hold on.'], { timeout: 18 }); yield .6;
  if (i === 0) { (f.said ||= []).push('reply.n3.a'); ctx.sys.audio?.hush?.(7); yield 5.5; yield api.say('june.n3.truth'); f.toldJune = true; ctx.sys.bodies?.name?.(4, 'june'); ctx.bus.emit('achievement', { id: 'what_year_is_it' }); api.log('I told June what year it is. She stayed on the line. I wrote her name in the Book.'); yield 4; yield api.say('june.n3.stay'); }
  else if (i === 1) { (f.said ||= []).push('reply.n3.b'); yield api.say('june.n3.coming'); } else yield api.say('june.n3.silence');
}
const FAR = 1600, NEAR = 900;       // where the other island lies, metres north
export default {
  title: 'Storm',
  before(api, at) { DIST[3] = at > .5 ? NEAR : FAR; },
  setup(api, at) { api.onEnd(() => { DIST[3] = NEAR; }); let n = 0; const out = api.ctx.bus.on('flood:drain', () => { const two = !n++; api.caption('the water goes out. Somebody was waiting for the door'); walksIn(api, 0, { at: [2.3, 7.4] }); if (two || api.ctx.rng.chance(.4)) walksIn(api, 1, { at: [-2.6, 8.1] }); }); api.onEnd(() => out?.()); const f = api.state.run.flags; f.soup = false; f.asked = false; if (!at) { f.castaway = false; } },
  events: [
    { h: .03, id: 'greeting', *run(api) { yield 3; yield api.say('june.n3.greeting'); yield 1.5; yield api.say('june.n3.list'); api.log('June’s list: Corran at quarter past eleven. Dunlin at six, if she is still coming.'); yield 3; yield api.say('june.n3.forecast'); } },
    { h: .5, id: 'nearer', *run(api) { // one flash shows it where it was last night. In the dark after that it comes on, and the next flash shows it again
      const { ctx, state } = api, P = state.player, W = ctx.sys.weather; W?.strike?.(2600, .05); ctx.bus.emit('north:seen', { dist: DIST[3] }); yield 3; DIST[3] = NEAR; yield 17; yield () => P.y > TOP + 9 || P.room === 'outside' || state.clock.h > .95; W?.strike?.(1100, .04); yield .5; state.run.flags.nearer = true; ctx.bus.emit('north:seen', { dist: DIST[3] }); } },
    { h: 1, id: 'flood', *run(api) { const S = api.ctx.sys; S.player?.shake?.(.4); api.sound('tower_groan', {}); api.caption('water, coming up the well'); yield 2; S.flood?.start?.(); yield 5; yield api.say('june.n3.flood'); } },
    { h: 1.25, id: 'ship1', *run(api) { api.ctx.sys.ships?.spawn?.({ id: 'corran' }); } },
    { h: 1.67, id: 'push1', *run(api) { yield* api.push(2); } },
    { h: 2, id: 'bell1', *run(api) { yield* bell(api, null, null, { line: 'june.sys.bell1' }); } },
    { h: 2.5, id: 'feet', *run(api) { yield api.say('june.n3.feet'); } },
    { h: 3, id: 'knocks', *run(api) { yield* knocks(api, 3, { under: true }); api.log('The knocks came up through the water.'); } },
    { h: 3.33, id: 'push2', *run(api) { yield* api.push(2, { bloated: true }, 25); } },
    { h: 4, id: 'eye', *run(api) { yield* ten(api); }, skip(api) { if (api.state.clock.h < 7) api.run(ten(api, true), 'eye'); } },
    { h: 5.6, id: 'annie', *run(api) { const w = api.ctx.sys.tower?.anchor?.('window_kitchen_b_out', new api.ctx.THREE.Vector3()); if (!w) return; yield () => api.state.player.room === 'kitchen' || api.state.clock.h > 7; if (api.state.player.room !== 'kitchen') return; yield* annie(api, { x: w.x, y: w.y - 1.1, z: w.z, yaw: Math.atan2(-w.x, w.z), line: 'annie.n3.window', near: 4, until: 30 }); } },
    { h: 7.25, id: 'tangle', *run(api) { const E = api.ctx.sys.enemies; yield () => (E?.quietFor ?? 99) >= 20 || api.state.clock.h > 7.75; const e = E?.spawn?.('tangle', {}); api.ctx.sys.flood?.stop?.(); api.sound('rope', { gain: 1 }); api.caption('rope, creaking, inside the walls'); yield 5; yield api.say('june.n3.stairs'); yield () => !e || e.gone; if (e?.freed) api.log(`Five men in one net. I cut ${['none', 'one', 'two', 'three', 'four', 'all five'][e.freed]} of them out.`); } },
    { h: 7.6, id: 'castaway', *run(api) { yield* castaway(api); } },
    { h: 8, id: 'fake', *run(api) { const s = api.ctx.sys.ships?.spawn?.({ id: 'dunlin', fake: true }); yield 4; yield api.say('june.n3.dunlin'); if (!s) return; yield () => s.gone || s.phase === 'landed' || s.phase === 'refused'; yield 2; yield api.say(s.phase === 'landed' ? 'june.sys.fakein' : 'june.sys.refused'); } },
    { h: 8.33, id: 'push3', *run(api) { yield* api.push(2); } },
    { h: 9, id: 'marigold', *run(api) { yield* marigold(api); } },
    { h: 9.5, id: 'calm', *run(api) { api.ctx.sys.flood?.stop?.(); } },
  ],
};
