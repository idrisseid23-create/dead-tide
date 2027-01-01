// Dawn: 90 seconds. Count the bodies, buy from Pell, go to bed. The clock stops while you count, search the boathouse or stand at the crate.
import { PLACES } from '../core/map.js';
export const DAWN_S = 90; const LINES = { 1: ['pell.dawn.face'], 2: ['pell.dawn2.fog'], 3: ['pell.dawn3.june', 'pell.dawn4.can'], 4: ['pell.dawn.still'] };
const WORDS = ['no one', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export function* dawn(api) {
  const { ctx, state, bus } = { ctx: api.ctx, state: api.state, bus: api.ctx.bus }, n = state.run.night, P = state.player, V = ctx.THREE.Vector3, S = ctx.sys, f = state.run.flags; let t = 0, over = false, counted = false, pellSaid = false, tried = 0; const off = [];
  bus.emit('dawn:start', { n }); const hermits = state.enemies.filter(e => e.type === 'hermit' && !e.gone).length; S.enemies?.clear?.(true); S.weather?.set?.('clear', 30); const M = S.bodies?.house?.dawn?.(hermits); S.money?.earn?.(50, 'wage'); S.ui?.card?.('8 am', 'You kept the light.', 4); api.sound('gull', { gain: .4, pos: new V(20, 30, 20), ref: 20 });
  // Pell, standing off the end of the dock. He will not get off the boat.
  const boat = new V(-6, .7, 50.6); S.places?.show?.('patience', true); S.places?.place?.('patience', -6, 0, 50.4, 0, 0); S.places?.anchor?.('patience.seat', boat); const pell = S.humans?.spawn?.('pell', { pos: boat, yaw: 0, lod: 0 }); pell?.pose?.('sit'); const head = new V(boat.x, boat.y + 1.15, boat.z); api.onEnd(() => { pell?.dispose?.(); S.places?.show?.('patience', false); for (const o of off) o?.(); });
  const near = (x, z, r) => Math.hypot(P.x - x, P.z - z) < r, add = (d) => off.push((S.interact?.add ?? ((q) => { ctx.workSpots?.set(q.id, q); return () => ctx.workSpots?.delete(q.id); }))(d)), crate = new V(boat.x, boat.y + .6, boat.z - 1.2); S.places?.anchor?.('patience.crate', crate);
  add({ id: 'dawn.shop', pos: crate, radius: 4, label: 'See what Pell has', needLook: true, when: () => !over, use() { if (!f.coinSaid) { f.coinSaid = true; api.say('pell.dawn.coin', { pos: head }); } S.ui?.open?.('shop', {}); } });
  const logAt = new V(PLACES.boathouse[0] - 4.2, PLACES.boathouse[2] + 1.2, PLACES.boathouse[1] + 2.7); S.places?.anchor?.('morgue.log', logAt);
  add({ id: 'dawn.count', pos: logAt, radius: 2.4, label: 'Count them and write it down', when: () => !over && !counted, use() {
    Promise.resolve(S.ui?.open?.('number', { title: 'How many are in the boathouse?', text: M ? `You logged ${WORDS[M.logged] ?? M.logged}.` : '', start: M?.logged ?? 0 })).then(v => { if (v == null || v < 0) return; tried++; const r = S.bodies.house.count ? S.bodies.count(v) : { right: true }; if (r.right) { counted = true; api.caption('you write it down. It is right'); api.sound('pen', {}); } else { api.caption(tried > 1 ? 'that is not what is lying there' : 'you look again'); if (tried === 2) api.say('pell.dawn.miscount'); } });
  } });
  const bed = new V(1.8, ctx.map.TOP + 10.8 + .6, -1.2); S.tower?.anchor?.('bed', bed); add({ id: 'dawn.sleep', pos: bed, radius: 2.4, label: 'Sleep', hold: 1, when: () => !over && t > 8, use() { over = true; } });
  if (S.voice?.line?.(`june.n${n}.signoff`) !== undefined || !S.voice) api.run((function* () { yield 4; yield api.say(`june.n${n}.signoff`); })(), 'signoff');
  const point = api.run((function* () { yield () => near(boat.x, boat.z, 11); yield .6; pell?.look?.(new V(P.x, P.y + 1.5, P.z)); pell?.play?.('point', { loop: false }); yield 1; if (n !== 3) yield api.say(n === 4 ? 'pell.dawn.onetwo' : 'pell.dawn.one', { pos: head }); pellSaid = true; yield 2; for (const id of LINES[n] || []) { yield api.say(id, { pos: head }); yield 1.4; }
    if (f.hugh && !f.hughSaid) { f.hughSaid = n; yield api.say('pell.hugh', { pos: head }); } else if (f.hughSaid && f.hughSaid < n) { pell?.play?.('step_dock', { loop: false }); yield api.say('pell.hugh.dock', { pos: head }); } })(), 'pell');
  const busy = () => state.menu === 'shop' || state.menu === 'number' || (S.bodies?.house?.inHouse?.(P.x, P.z, .5) ?? false);
  let left = false; while (!over) {
    yield .1; if (!busy()) t += .1; state.clock.h = 10 + t / 900; state.env.dawn = Math.min(1, .35 + t / DAWN_S * .65);
    if (t >= DAWN_S - 7 && !left) { left = true; if (near(boat.x, boat.z, 30)) api.say('pell.dawn.leave', { pos: head }); api.run((function* () { yield 3; api.sound('rope', { pos: head }); for (let i = 0; i < 240; i++) { S.places?.move?.('patience', 0, 0, .045); if (pell?.root) pell.root.position.z += .045; yield 1 / 30; } })(), 'pell leaves'); }
    if (t >= DAWN_S) over = true;
  }
  ctx.sys.player?.freeze?.(true); S.ui?.close?.(); api.fade(1, 2.5); bus.emit('dawn:end', { n }); yield 3; api.finishNight();
}
