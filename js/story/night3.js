// Night 3: Storm. Water comes up the well. Then it all stops, and there are ten of them on the sand.
import { TOP, PLACES } from '../core/map.js'; import { knocks } from './night1.js'; import { bell, annie, caller, CASTAWAY } from './beats.js';
// From this night a real castaway sometimes knocks. Turn him away and you hear about it. Hit him and June goes quiet.
function* castaway(api) {
  const { ctx, state } = api, f = state.run.flags; if (f.castaway || ctx.rng.chance(.35)) return; f.castaway = true; const n = ctx.rng.pick([1, 2]), r = yield* caller(api, { who: 'castaway', model: n === 1 ? 'sailor4' : 'sailor1', lines: CASTAWAY(n), wait: 45 });
  if (r.out === 'in') { f.savedCastaway = true; ctx.sys.money?.earn?.(25, 'castaway'); api.log('Somebody real came to the door. Dripping. I nearly did not open it.'); const h = r.h; if (h?.root) { h.play?.('walk_slow', { loop: true }); for (let t = 0; t < 4; t += 1 / 30) { const k = t / 4; h.root.position.set(-1.6 * k, TOP, 5.7 - 5.6 * k); h.root.rotation.y = .3 * k; yield 1 / 30; } h.play?.('sit', { loop: true }); h.root.rotation.y = 1.2; } yield () => state.mode === 'dawn'; }
  else { r.h?.dispose?.(); if (r.out === 'away' || r.out === 'none') { api.caption('wet footsteps, going back the way they came'); f.turnedAway = true; } }
}
function* ten(api) { // the eye of the storm: 216 seconds, ten people in a straight line
  const { ctx, state } = api; ctx.sys.bodies?.storm?.(10, 7); const bellRun = api.run((function* () { let i = 0; while (state.clock.h < 7) { ctx.bus.emit('bell', { left: (7 - state.clock.h) * 72, first: i++ === 0, storm: true }); yield 2.9; } })(), 'storm bell');
  yield 3; yield api.say('june.n3.eye'); yield 9; yield api.say('june.n3.ten'); yield () => state.clock.h >= 6.72; yield api.say('june.n3.wind'); yield () => state.clock.h >= 7; bellRun.stop(); const got = state.bodies.filter(b => b.until && b.phase === 'logged').length; api.log(got ? `Ten on the sand. I brought in ${['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'all ten'][got]}.` : 'Ten on the sand. I did not get to any of them.');
}
function* marigold(api) { // the truth, if you choose to tell it
  const { ctx, state } = api, f = state.run.flags; ctx.sys.audio?.duck?.(20); yield api.say('june.n3.marigold'); const i = yield api.choice(['It’s 2022, June.', 'I can hear you. Hold on.'], { timeout: 18 }); yield .6;
  if (i === 0) { (f.said ||= []).push('reply.n3.a'); ctx.sys.audio?.hush?.(7); yield 5.5; yield api.say('june.n3.truth'); f.toldJune = true; ctx.sys.bodies?.name?.(4, 'june'); ctx.bus.emit('achievement', { id: 'what_year_is_it' }); api.log('I told June what year it is. She stayed on the line. I wrote her name in the Book.'); yield 4; yield api.say('june.n3.stay'); }
  else if (i === 1) { (f.said ||= []).push('reply.n3.b'); yield api.say('june.n3.coming'); } else yield api.say('june.n3.silence');
}
export default {
  title: 'Storm',
  setup(api, at) { const f = api.state.run.flags; f.soup = false; f.asked = false; if (!at) { f.castaway = false; } },
  events: [
    { h: .03, id: 'greeting', *run(api) { yield 3; yield api.say('june.n3.greeting'); yield 1.5; yield api.say('june.n3.list'); api.log('June’s list: Corran at quarter past eleven. Dunlin at six, if she is still coming.'); yield 3; yield api.say('june.n3.forecast'); } },
    { h: .6, id: 'nearer', *run(api) { const { ctx, state } = api; yield () => state.player.y > TOP + 14 || state.player.room === 'outside' || state.clock.h > 1; ctx.sys.sky?.strike?.({ bearing: .05, dist: 2600 }); ctx.sys.weather?.strike?.(.05, 2600); api.state.run.flags.nearer = true; } },
    { h: 1, id: 'flood', *run(api) { const S = api.ctx.sys; S.player?.shake?.(.4); api.sound('tower_groan', {}); api.caption('water, coming up the well'); yield 2; S.flood?.start?.(); yield 5; yield api.say('june.n3.flood'); } },
    { h: 1.25, id: 'ship1', *run(api) { api.ctx.sys.ships?.spawn?.({ id: 'corran' }); } },
    { h: 1.67, id: 'push1', *run(api) { api.ctx.sys.enemies?.push?.(2); } },
    { h: 2, id: 'bell1', *run(api) { yield* bell(api, null, null, { line: 'june.sys.bell1' }); } },
    { h: 2.5, id: 'feet', *run(api) { yield api.say('june.n3.feet'); } },
    { h: 3, id: 'knocks', *run(api) { yield* knocks(api); api.log('The knocks came up through the water.'); } },
    { h: 3.33, id: 'push2', *run(api) { api.ctx.sys.enemies?.push?.(2, { bloated: true }); } },
    { h: 4, id: 'eye', *run(api) { yield* ten(api); } },
    { h: 5.6, id: 'annie', *run(api) { const w = api.ctx.sys.tower?.anchor?.('window_kitchen_b_out', new api.ctx.THREE.Vector3()); if (!w) return; yield () => api.state.player.room === 'kitchen' || api.state.clock.h > 7; if (api.state.player.room !== 'kitchen') return; yield* annie(api, { x: w.x, y: w.y - 1.1, z: w.z, yaw: Math.atan2(-w.x, w.z), line: 'annie.n3.window', near: 4, until: 30 }); } },
    { h: 7.2, id: 'tangle', *run(api) { const E = api.ctx.sys.enemies, e = E?.spawn?.('tangle', {}); api.ctx.sys.flood?.stop?.(); api.sound('rope', { gain: 1 }); api.caption('rope, creaking, inside the walls'); yield 5; yield api.say('june.n3.stairs'); yield () => !e || e.gone; if (e?.freed) api.log(`Five men in one net. I cut ${['none', 'one', 'two', 'three', 'four', 'all five'][e.freed]} of them out.`); } },
    { h: 7.6, id: 'castaway', *run(api) { yield* castaway(api); } },
    { h: 8, id: 'fake', *run(api) { const s = api.ctx.sys.ships?.spawn?.({ id: 'dunlin', fake: true }); yield 4; yield api.say('june.n3.dunlin'); if (!s) return; yield () => s.gone || s.phase === 'landed' || s.phase === 'refused'; yield 2; yield api.say(s.phase === 'landed' ? 'june.sys.fakein' : 'june.sys.refused'); } },
    { h: 8.33, id: 'push3', *run(api) { api.ctx.sys.enemies?.push?.(2); } },
    { h: 9, id: 'marigold', *run(api) { yield* marigold(api); } },
    { h: 9.5, id: 'calm', *run(api) { api.ctx.sys.flood?.stop?.(); } },
  ],
};
