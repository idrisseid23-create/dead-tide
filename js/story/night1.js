// Night 1: First Watch. Almost peaceful. Every body tonight really is dead.
import { PLACES, TOP } from '../core/map.js';
export const say2 = function* (api, ids, gap = .8) { for (const id of ids) { yield api.say(id); yield gap; } };
// June speaks, you pick an answer, she answers that.
export function* talk(api, line, options, replies) { yield api.say(line); const i = yield api.choice(options.map(o => o[1]), { timeout: 10 }); if (i >= 0) { (api.state.run.flags.said ||= []).push(options[i][0]); yield .4; yield api.say(replies[i]); } return i; }
// the cellar: three knocks, slow and polite
export function* knocks(api, n = 3) {
  const p = new api.ctx.THREE.Vector3(1.6, TOP - .4, 1.4); api.ctx.sys.tower?.anchor?.('trapdoor', p); api.ctx.sys.audio?.duck?.(8); yield 1.5; api.bus = api.ctx.bus;
  for (let i = 0; i < n; i++) { api.sound('knock_cellar', { pos: p, gain: 1.1, ref: 6 }); api.ctx.bus.emit('knock', { n: i + 1, of: n }); if (!i) api.caption(n === 4 ? 'four knocks, below' : 'three knocks, below'); yield 1.7; }
  api.state.run.flags.knocking = api.ctx.time.now + 75;
}
// Annie, sitting at the end of the dock with her back to you.
function* annieOnDock(api) {
  const { ctx, state } = api, V = ctx.THREE.Vector3, at = new V(-6, 1.65, 47.4); ctx.sys.places?.anchor?.('dock.end', at); const a = ctx.sys.humans?.spawn?.('annie', { pos: at, yaw: Math.PI, lod: 0 }); a?.pose?.('sit_edge'); let drip = 0, t = 0, near = 0, gone = false; const head = new V(at.x, at.y + .75, at.z), P = state.player; api.onEnd(() => a?.dispose?.());
  const dist = () => Math.hypot(P.x - at.x, P.z - at.z), facing = () => { const dx = at.x - P.x, dz = at.z - P.z, d = Math.hypot(dx, dz) || 1; return (Math.sin(P.yaw) * dx - Math.cos(P.yaw) * dz) / d; };
  const water = api.run((function* () { for (;;) { ctx.sys.particles?.burst?.('drip', head, { n: 2, spread: .25, y: -.3 }); if (dist() < 14) api.sound('drip', { pos: head, gain: .5 }); yield .35 + ctx.rng() * .3; } })(), 'annie water');
  const hum = api.run((function* () { for (;;) { if (dist() > 9) { api.sound('tune', { pos: head, gain: .22, rate: 1.5, ref: 8 }); if (t++ === 0) api.caption('a child humming, outside'); } yield 16; } })(), 'annie hum');
  const limit = ctx.time.now + 95; yield () => dist() < 5 || ctx.time.now > limit; hum.stop();
  if (dist() < 5) {
    state.run.flags.metAnnie = true; if (!P.coat) { api.caption('she does not turn round'); yield 6; } else {
      yield 1.2; yield api.say('annie.n1.dad', { pos: head }); const i = yield api.choice(['What does he look like?', 'You shouldn’t be out here.'], { timeout: 9 }); yield .6; yield api.say(i === 1 ? 'annie.n1.re.b' : 'annie.n1.re.a', { pos: head }); api.log('A girl on the dock. She wanted her dad. The water never stops running out of her sleeves.');
    }
    yield () => facing() < -.1 || dist() > 16;
  }
  water.stop(); a?.dispose?.(); ctx.sys.audio?.play?.('splash_small', { pos: at, gain: .25 }); ctx.sys.places?.wet?.(at.x, at.z, 1.2);
}
function* jossFinger(api) { // one finger curls at the edge of your eye. Turn back and he is still.
  const { ctx, state } = api, P = state.player; let b = null; yield () => (b = state.bodies.find(q => q.who === 13)) && (b.phase === 'logged' || b.phase === 'slab') || state.clock.h > 9.6; if (!b) return;
  const ang = () => { const dx = b.x - P.x, dz = b.z - P.z; let a = Math.atan2(dx, -dz) - P.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(a); };
  yield () => { const d = Math.hypot(b.x - P.x, b.z - P.z); return d > 1.6 && d < 7 && ang() > .5 && ang() < 1.05; }; const h = ctx.sys.bodies?.humanOf?.(b) ?? b.human; ctx.sys.audio?.hush?.(3); h?.play?.('finger_curl', { loop: false }); api.sound('cloth', { pos: new ctx.THREE.Vector3(b.x, b.y + .2, b.z), gain: .25 }); ctx.bus.emit('scare', { id: 'joss_finger' }); yield () => ang() < .45 || ang() > 2; h?.pose?.('hands_folded');
}
export default {
  title: 'First Watch',
  weather: [[0, 'calm', 0], [6.5, 'mist', 120], [8.8, 'calm', 60]],
  setup(api) { const f = api.state.run.flags; f.soup = false; f.asked = false; },
  events: [
    { h: .03, id: 'greeting', *run(api) { yield 3; yield* talk(api, 'june.n1.greeting', [['a', 'Good evening, June.'], ['b', 'Who is this?'], ['c', 'Where’s Elias?']], ['june.n1.re.a', 'june.n1.re.b', 'june.n1.re.c']); yield 2; yield api.say('june.n1.list'); api.log('June’s list: Ardent Star about eleven. Kittiwake after four.'); yield 6; yield api.say('june.n1.forecast'); } },
    { h: 1, id: 'ship1', *run(api) { api.ctx.sys.ships?.spawn?.({ id: 'ardent' }); yield 2; yield api.say('june.n1.ship1'); yield 1; yield api.say('june.n1.checks'); } },
    { h: 2, id: 'bell1', *run(api) { const b = api.ctx.sys.bodies?.spawn?.('maud', 'dead'); yield () => !b || b.phase !== 'washing'; yield 3; yield api.say('june.n1.bell1'); if (!b) return; yield () => b.touched || b.phase === 'lost'; if (b.touched) { yield .8; yield api.say('june.n1.body'); } yield () => b.phase === 'logged' || b.phase === 'lost'; if (b.phase === 'logged') api.log('Maud Ellery, stewardess. Six life jackets over one arm. None on her.'); } },
    { h: 3.17, id: 'knocks', *run(api) { yield* knocks(api); yield 6; yield api.say('june.n1.cellar'); api.log('Three knocks from the cellar at ten past one. June says it is vacant.'); } },
    { h: 3.75, id: 'lull', *run(api) { yield api.say('june.n1.lull'); } },
    { h: 4, id: 'annie', *run(api) { yield* annieOnDock(api); } },
    { h: 4.75, id: 'bell2', *run(api) { const b = api.ctx.sys.bodies?.spawn?.(null, 'dead'); yield () => !b || b.phase !== 'washing'; yield 2; yield api.say('june.sys.bell2'); } },
    { h: 5.5, id: 'push', *run(api) { api.ctx.sys.enemies?.push?.(2); yield 9; yield api.say('june.n1.push'); } },
    { h: 6.25, id: 'ship2', *run(api) { api.ctx.sys.ships?.spawn?.({ id: 'kittiwake' }); yield 4; yield api.say('june.n1.ship2'); } },
    { h: 6.8, id: 'island', *run(api) { yield () => { const P = api.state.player; return P.room === 'lamp' || P.room === 'outside' || api.state.clock.h > 7.2; }; yield api.say('june.n1.island'); } },
    { h: 7.25, id: 'joss', *run(api) { const b = api.ctx.sys.bodies?.spawn?.('joss', 'dead'); yield () => !b || b.phase !== 'washing'; yield 2; yield api.say('june.sys.bell3'); if (!b) return; yield () => b.phase === 'logged' || b.phase === 'lost'; if (b.phase === 'logged') api.log('Joss Tarrant, deckhand. He was pointing at the lamp.'); } },
    { h: 7.5, id: 'finger', *run(api) { yield* jossFinger(api); } },
    { h: 9.55, id: 'handprint', *run(api) { api.ctx.sys.tower?.handprint?.(true); api.state.run.flags.handprint = true; } },
  ],
};
