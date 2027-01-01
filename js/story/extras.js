// Small story things that belong to no single hour: what can be found and read, what the tape does after the voice stops, and knocks that no longer keep the time.
//   const x = createExtras(ctx, api); x.start(night, at) when a night begins.
import { PLACES, TOP, ROOMS } from '../core/map.js'; import { addSpot } from './beats.js'; import { knocks } from './night1.js';
const Y = Object.fromEntries(ROOMS.map(r => [r.id, r.y]));
export function createExtras(ctx, api) {
  const { state, bus } = ctx, V = ctx.THREE.Vector3, S = ctx.sys, P = state.player, tmp = new V();
  const at = (sys, n, x, y, z) => { const v = new V(x, y, z); S[sys]?.anchor?.(n, v); return v; };
  function page(id, title) { // found once, kept in the Book of every later run
    for (const l of [state.run.pages, state.perm.pages]) if (!l.includes(id)) l.push(id); ctx.save.savePerm(); S.ui?.open?.('page', { title, text: S.voice?.line?.(id)?.text ?? id }); bus.emit('page:found', { id });
  }
  const taken = (d) => { for (const o of S.interact?.list || ctx.workSpots?.values?.() || []) { if (o.id === d.id) return true; if (!/nell|scratch|tally|frame|logbook/.test(o.id)) continue; const q = typeof o.pos === 'function' ? o.pos(tmp) || tmp : o.pos; if (q && Math.hypot(q.x - d.pos.x, q.y - d.pos.y, q.z - d.pos.z) < .7) return true; } return false; };      // another file already tells this one
  const hint = (id, text) => { state.run.hints ||= []; if (!state.run.hints.includes(id)) state.run.hints.push(id); api.caption(text); bus.emit('hint', { id }); };
  // What the lamp is doing wrong, said once as it happens. Without this the light only gets weaker and nobody can tell why
  const lampSays = (k, text) => { const t = ctx.time.now; if (state.mode !== 'night' || t < (told[k] ?? -1)) return; told[k] = t + 20; ctx.after(.9, () => { if (state.mode === 'night') { api.caption(text); bus.emit('lamp:said', { k }); } }); }, told = {};
  bus.on('gen:fault', () => lampSays('fault', 'the engine is missing beats, down in the shed')); bus.on('gen:stop', () => lampSays('stop', 'the engine has stopped')); bus.on('fuel:low', () => lampSays('fuel', 'the engine is running thin')); bus.on('bulb:out', () => lampSays('bulb', 'one of the bulbs has gone'));
  let fuses = 4; bus.on('lamp:fuse', ({ left }) => { if (left < fuses) lampSays('fuse', left ? 'a fuse goes, in the room under the lamp' : 'the last fuse goes'); fuses = left; });
  function finds() {
    const f = state.run.flags, list = [
      { id: 'nell', pos: at('places', 'nell', PLACES.cottage[0] + .9, PLACES.cottage[2] + .85, PLACES.cottage[1] + .3), radius: 2.4, label: 'Read the letter', hold: .6, use() { page('page.nell', 'A letter'); } },
      { id: 'logbook', pos: at('tower', 'logbook', .6, TOP + .85, -.4), radius: 1.9, label: 'Read the open page', use() { page('page.elias', 'The logbook'); } },
      { id: 'scratch', pos: at('tower', 'bed_5_scratch', -1.9, Y.bunk + .3, -1.2), radius: 2.2, label: 'Look under the fifth bed', hold: .8, use() { hint('scratch', 'scratched in the iron: ONE OF US HAS TO BE AWAKE'); api.sound('cloth', { gain: .3 }); } },
      { id: 'frame', pos: at('tower', 'photo_20', 1.5, Y.watch + 1.6, -1.9), radius: 2, label: 'Look at the last frame', hold: .4, use() { hint('frame', state.run.night < 2 ? 'nineteen keepers. The twentieth frame is empty' : state.run.night < 4 ? 'there is something in the twentieth frame now. Somebody in a yellow coat' : 'the twentieth frame has you in it'); } },
      { id: 'tally', pos: at('tower', 'tally', -3, Y.cellar + 1.5, 0), radius: 2.6, label: 'Count the marks', hold: 1.2, when: () => !!f.cellarOpen || state.run.night > 4, use() { hint('tally', 'in fives, floor to ceiling. Twenty-one thousand nine hundred. One for every day'); } },
    ]; for (const d of list) if (!taken(d)) addSpot(api, { when: () => true, ...d });
  }
  // You knocked back. After that he does not keep to ten past one
  function* restless(n) {
    const f = state.run.flags; yield () => f.knockedBack; while (state.clock.h < 9.3) {
      const wait = 55 + ctx.rng() * 130, end = ctx.time.now + wait; yield () => ctx.time.now > end || f.atDoor && !f.cellarSaid; if (f.atDoor) yield 9; yield () => !(S.enemies?.rush > 1) && !S.voice?.busy || ctx.time.now > end + 40; if (state.clock.h > 9.5) return;
      yield* knocks(api, 3, { quiet: true }); (f.oddKnocks ||= []).push(+(state.clock.h + (n - 1) * 10).toFixed(2)); if (f.atDoor && !f.cellarSaid) { f.cellarSaid = true; yield 1; yield api.say('passenger.n2.cellar', { pos: new V(0, TOP + 1.6, 5.4) }); }
    }
  }
  // Tape 7 goes on after he stops talking: a brass helmet, screwed shut, and then eleven seconds of breathing. And then nothing
  function* helmet() {
    yield .9; api.caption('brass, being screwed shut'); for (let i = 0; i < 3; i++) { api.sound('bulb_screw', { gain: .9, rate: .55 - i * .03 }); yield 1.25; } api.sound('step_metal', { gain: .5, rate: .6 }); yield .8; const t0 = ctx.time.now; api.caption('breathing, inside the helmet'); bus.emit('tape:helmet', {});
    for (let i = 0; ctx.time.now - t0 < 10.9; i++) { api.sound(i % 2 ? 'breath_out' : 'breath_in', { gain: .9, rate: .7 }); yield Math.min(1.84, Math.max(.05, 11 - (ctx.time.now - t0))); } api.sound('click', { gain: .6 }); bus.emit('tape:end', { n: 7, breath: ctx.time.now - t0 });
  }
  bus.on('tape:found', ({ n }) => { if (!state.perm.tapes.includes(n)) { state.perm.tapes.push(n); ctx.save.savePerm(); } });
  bus.on('voice:end', ({ line, done }) => { if (line === 'elias.tape7' && done) api.run(helmet(), 'helmet'); });
  return { start(n) { finds(); if (n < 3) api.run(restless(n), 'restless knocks'); } };
}
