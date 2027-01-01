// Night 2: Fog. You can hear ships. You cannot see them.
import { TOP, PLACES } from '../core/map.js'; import { talk, knocks } from './night1.js'; import { bell, annie, caller, PASSENGER } from './beats.js';
// The Passenger comes once: early if you lit the fake home, later and wetter if you did not.
function* passenger(api, wet) {
  const f = api.state.run.flags; if (f.passenger) return; f.passenger = true; const S = api.ctx.sys; api.run((function* () { yield 5; yield api.say('june.n2.door'); })(), 'june door');
  const r = yield* caller(api, { who: 'passenger', lines: PASSENGER(wet), onSpawn: (e) => { f.atDoor = true; } }); f.atDoor = false; const A = (id) => api.ctx.bus.emit('achievement', { id });
  if (r.out === 'away') { A('we_dont_want_any'); api.log('A man at the door in a good coat. It was raining on him. He was dry.'); } if (r.out !== 'in' && r.out !== 'self') return; A('good_evening'); api.log('I let him in. He said thank you. I did not hear him on the stairs.');
  yield () => !r.e || r.e.gone || r.e.state === 'fuses'; if (r.e && !r.e.gone) { yield 5; yield api.say('june.n2.fuses'); }
}
function* lowTide(api) { // Elias's boots, half way into the Throat
  const { ctx, state } = api, V = ctx.THREE.Vector3, at = new V(PLACES.throat[0] + .9, .3, PLACES.throat[1] + 4.5); ctx.sys.places?.anchor?.('boots', at); ctx.sys.places?.show?.('boots', true); let seen = false; const q = { id: 'boots', pos: at, radius: 2.4, label: 'A pair of boots', hold: .6, when: () => !seen && state.tide.low, use() { seen = true; api.caption('laces tied. Socks folded inside. E.T. inked on the tongue'); api.log('Elias’s boots, in the cave under the north side. Tied, side by side. He took them off himself.'); state.run.flags.boots = true; } };
  const off = ctx.sys.interact?.add?.(q) ?? (ctx.workSpots?.set(q.id, q), () => ctx.workSpots?.delete(q.id)); api.onEnd(() => off?.()); yield () => state.clock.h > 7.6; off?.();
}
export default {
  title: 'Fog', weather: [[0, 'fog', 0], [9.6, 'mist', 30]],      // all night, until it lifts
  setup(api, at) { const f = api.state.run.flags; f.soup = false; f.asked = false; f.atDoor = f.fakeOut = false; if (!at) { f.passenger = f.fakeHome = f.cellarSaid = false; } },
  events: [
    { h: .03, id: 'greeting', *run(api) { yield 3; yield* talk(api, 'june.n2.greeting', [['reply.n2.a', 'How many more?'], ['reply.n2.b', 'I’m listening.']], ['june.n2.re.a', 'june.n2.re.b']); yield 2; yield api.say('june.n2.list'); api.log('June’s list: Margaret Ross about eleven. Solan about five. Nobody else.'); yield 5; yield api.say('june.n2.forecast'); } },
    { h: 1, id: 'ship1', *run(api) { api.ctx.sys.ships?.spawn?.({ id: 'margaret' }); yield 3; yield api.say('june.n2.ship1'); } },
    { h: 1.25, id: 'horn', *run(api) { yield api.say('june.n2.horn'); } },
    { h: 1.67, id: 'bell1', *run(api) { yield* bell(api, null, null, { line: 'june.sys.bell1' }); } },
    { h: 2, id: 'push1', *run(api) { yield* api.push(2); } },
    { h: 2.5, id: 'fake', *run(api) { // close already when you first hear her: the fog has had her for a while. Lit home she is in by about ten past three
      const { ctx, state } = api, f = state.run.flags, N = ctx.sys.ships, s = N?.spawn?.({ id: 'isobel', fake: true }); if (!s) return; f.fakeOut = true; if (N.marks) { const m = N.marks[0], k = (N.RULES?.near ?? 185) * .45, d = Math.hypot(s.x - m[0], s.z - m[1]) || 1; s.x = m[0] + (s.x - m[0]) / d * k; s.z = m[1] + (s.z - m[1]) / d * k; s.phase = 'near'; } s.talk = 40; const end = () => s.gone || s.phase === 'landed' || s.phase === 'refused';
      const ask = api.run((function* () { yield 9; if (!end()) yield api.say('fake.n2.off'); })(), 'is your light off yet'); yield end; yield 2; ask.stop(); f.fakeOut = false;
      if (!f.fakeHome) return void (yield api.say('june.n2.fakeout')); yield api.say('june.n2.fakein'); yield 2; yield () => state.clock.h >= 3.17; yield* passenger(api, false); } },
    { h: 3.5, id: 'knocks', *run(api) { // he may be at the front door by now, and he hears it as well
      const { state, ctx } = api, f = state.run.flags; if (f.knockedBack) return; yield () => f.atDoor || !f.fakeOut && !(f.fakeHome && !f.passenger) || state.clock.h > 4.1; if (f.atDoor) yield 2.5; yield* knocks(api); if (f.atDoor && !f.cellarSaid) { f.cellarSaid = true; yield 1; yield api.say('passenger.n2.cellar', { pos: new ctx.THREE.Vector3(0, TOP + 1.6, 5.4) }); } } },
    { h: 4, id: 'annie', *run(api) { // on the stairs, below you
      const P = api.state.player; yield () => P.stairs || api.state.clock.h > 5.5; if (!P.stairs) return; const a = Math.atan2(P.x, -P.z) - 1.25, y = P.y - 1.25 / Math.PI * 3.6; if (y < TOP - .1) return; yield* annie(api, { x: Math.sin(a) * 2.3, y, z: -Math.cos(a) * 2.3, yaw: a + Math.PI / 2, line: 'annie.n2.coat', near: 5, until: 25 }); } },
    { h: 4.6, id: 'voice', *run(api) { yield api.say('june.n2.voice'); } },
    { h: 5, id: 'bell2', *run(api) { yield* bell(api, null, 'grabber', { line: 'june.sys.bell2' }); } },
    { h: 5.5, id: 'caller', *run(api) { if (!api.state.run.flags.passenger) yield* passenger(api, true); } },
    { h: 5.75, id: 'push2', *run(api) { yield* api.push(2); } },
    { h: 6, id: 'boots', *run(api) { yield* lowTide(api); } },
    { h: 7, id: 'ship2', *run(api) { api.ctx.sys.ships?.spawn?.({ id: 'solan' }); yield 4; yield api.say('june.n2.ship2'); } },
    { h: 7.75, id: 'push3', *run(api) { yield* api.push(3, { bloated: true }); } },
    { h: 8.33, id: 'bell3', *run(api) { api.run(bell(api, null, null, { line: null }), 'bell3'); yield 12; const A = api.ctx.sys.audio; A?.hush?.(13); yield 7; const o = api.ctx.THREE.Vector3; api.say('dead.breath', { pos: new o(0, 2, 90) }); api.caption('out in the fog, hundreds of voices breathe in'); yield 7; yield api.say('june.n2.breath'); } },
    { h: 9.5, id: 'footprints', *run(api) { api.ctx.sys.tower?.footprints?.(true); api.state.run.flags.footprints = true; yield () => api.state.mode === 'dawn'; } },
  ],
};
