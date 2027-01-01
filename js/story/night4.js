// Night 4: No Fuel. One can. You put the light out yourself, and row.
import { TOP, PLACES } from '../core/map.js'; import { bell, annie } from './beats.js'; import { stairs, inCellar } from './silas.js';
const atWreck = (S) => Math.hypot(S.player.x - PLACES.wreck[0], S.player.z - PLACES.wreck[1]) < 24;
function* trip(api) { // from the switch to the switch
  const { ctx, state } = api, L = state.lamp, P = state.player, f = state.run.flags, V = ctx.THREE.Vector3; yield () => !L.on || state.clock.h > 6.9; if (L.on) return; f.dark = true; ctx.sys.audio?.hush?.(4); yield 3.5; api.caption('the hum stops. Everything it was covering is still there');
  api.run((function* () { yield 16; if (!atWreck(state)) yield api.say('dead.warm', { pos: new V(0, TOP + 1.5, 9) }); })(), 'warm'); let d = null;
  api.run((function* () { yield () => P.boat || state.clock.h > 7; if (!P.boat) return; yield 7; yield api.say('june.n4.rowing'); f.rowed = true; })(), 'rowing');
  api.run((function* () { yield () => atWreck(state) && !P.boat || state.clock.h > 7; if (!atWreck(state)) return; f.boarded = true; api.log('Aboard her. The table is laid. Somebody is winning at cards below.'); const p = ctx.sys.wreck?.patrol?.() || [[PLACES.wreck[0], PLACES.wreck[1]]]; d = ctx.sys.enemies?.spawn?.('diver', { x: p[2]?.[0] ?? p[0][0], z: p[2]?.[1] ?? p[0][1], y: p[0][2], path: p, face: ctx.rng.chance(.25) ? 'elias' : null }); yield () => !atWreck(state) || P.boat; if (d && !d.gone) ctx.sys.enemies?.remove?.(d); })(), 'diver');
  api.run((function* () { const A = ctx.sys.wreck?.anchor?.('annie', new V()); if (!A) return; yield () => atWreck(state) && P.y > A.y - 2 && Math.hypot(P.x - A.x, P.z - A.z) < 7.5 && !P.boat || state.clock.h > 7.2; if (!atWreck(state)) return; const s = yield* annie(api, { x: A.x, y: A.y, z: A.z, yaw: Math.atan2(P.x - A.x, -(P.z - A.z)), line: 'annie.n4.bed', near: 3.6, until: 70 }); if (s) f.annieBed = true; })(), 'annie aboard');
  yield () => L.on || state.clock.h >= 10; if (!L.on) return; yield 1.6; yield api.say('june.n4.relit'); f.relit = state.clock.h;
}
export default {
  title: 'No Fuel', checkpoint: 2.75,
  setup(api, at) { const f = api.state.run.flags; f.soup = false; f.asked = false; if (!at) { f.dark = f.rowed = f.boarded = f.relit = false; } if (at) api.run(trip(api), 'trip'); if (at >= 6) inCellar(api); },
  events: [
    { h: .05, id: 'quiet', *run(api) { yield 4; api.caption('the radio is silent'); } },
    { h: .5, id: 'sum', *run(api) { const L = api.state.lamp; api.log(`${Math.round(L.fuel + L.cans * 25)} litres. The lamp drinks ten an hour. I have done the sum three times.`); } },
    { h: 1, id: 'bell1', *run(api) { yield* bell(api, null, null, {}); } },
    { h: 1.5, id: 'push1', *run(api) { api.ctx.sys.enemies?.push?.(2); } },
    { h: 2.77, id: 'low', *run(api) { const S = api.state; api.run(trip(api), 'trip'); yield api.say('june.n4.low'); const i = yield api.choice(['I’m going out for the fuel.', 'What happens at five minutes?'], { timeout: 10 }); if (i >= 0) { (S.run.flags.said ||= []).push(['reply.n4.a', 'reply.n4.b'][i]); yield .5; yield api.say(['june.n4.re.a', 'june.n4.re.b'][i]); } api.log('Dead low water at one. Put the lamp out. Four minutes, not five.'); } },
    { h: 5, id: 'bell2', *run(api) { api.ctx.sys.bodies?.spawn?.(null, null, { away: true }); yield 2; yield api.say('june.n4.bell'); } },
    { h: 6, id: 'chain', *run(api) { const { ctx, state } = api; ctx.sys.tower?.openDoor?.('trapdoor', 1); ctx.sys.tower?.chainLaid?.(true); state.run.flags.cellarOpen = true; const s = inCellar(api), V = ctx.THREE.Vector3, t = new V(1.6, TOP, 1.4); ctx.sys.tower?.anchor?.('trapdoor', t); yield () => state.player.room === 'kitchen' && Math.hypot(state.player.x - t.x, state.player.z - t.z) < 2.6 || state.clock.h > 9; if (state.clock.h > 9) return; api.log('The cellar is open. The chain is undone link by link and laid out on the floor, very neat.'); yield 1; yield s.say('silas.n4.chain'); } },
    { h: 6.2, id: 'silas', *run(api) { yield () => api.state.lamp.on || api.state.clock.h > 9; if (api.state.clock.h > 9) return; yield 3; yield* stairs(api); } },
    { h: 7.1, id: 'list', *run(api) { yield api.say('june.n4.list'); } },
    { h: 7.33, id: 'push2', *run(api) { const S = api.state, f = S.run.flags; yield () => f.relit && S.clock.h > f.relit + 1.2 || S.clock.h > 8.4; api.ctx.sys.enemies?.push?.(2, { bloated: true }); } },   // never while you are still carrying the first drum
    { h: 7.75, id: 'bell3', *run(api) { api.ctx.sys.ships?.spawn?.({ id: 'hester' }); yield* bell(api, null, null, { line: 'june.sys.bell2' }); } },
    { h: 8.75, id: 'bell4', *run(api) { const b = yield* bell(api, null, null, { opts: { tape: 7 }, line: 'june.sys.bell3' }); if (b?.phase === 'logged') api.state.run.flags.tape7 = true; } },
    { h: 9, id: 'push3', *run(api) { api.ctx.sys.enemies?.push?.(2); } },
    { h: 9.5, id: 'roll', *run(api) { const P = api.state.player, V = api.ctx.THREE.Vector3; yield api.say('silas.n4.roll', { pos: new V(P.x * .2, Math.max(TOP, P.y - 3), P.z * .2) }); api.log('“Ring her bell and call the roll. They only ever wanted calling in.”'); } },
  ],
};
