// THE CASTAWAY (from Night 3). A living man off a small boat, knocking at the same door as the Passenger. He is wet and it runs off him.
// door -> in -> warm (by the stove till dawn) | away. Hit him: struck -> away, $100 gone, and June says nothing for a night.
//   juneQuiet(state) -> true while she is silent. Events: castaway:in{e} castaway:hit{e} june:quiet{on}
import { TOP } from '../core/map.js'; import { coast } from '../world/ground.js'; import { note } from '../game/lamp-spots.js';
const COST = 100, anim = (e, c, o) => e.human?.play?.(c, { loop: true, fade: .35, ...o });
export function juneQuiet(S) { const q = S.run.flags.juneQuiet; if (!q) return false; const n = S.run.night, h = S.clock.h; return n === q.night && h >= q.h || n === q.night + 1 && h < q.h; }
export default {
  hp: 100, model: 'sailor4', skin: 'live',
  start(e, api) { e.x = 0; e.z = 5.7; e.y = TOP; e.yaw = 0; e.calm = true; e.drips = 0; e.wetT = 0; api.go(e, 'door'); },
  pose(e, api, ctx, s) { anim(e, { door: 'stand', in: 'walk_slow', warm: 'hands_out', away: 'walk_slow', struck: 'cover_face' }[s ?? e.state]); if (e.human) { e.human.breath = 1.1; e.human.sway = 1; } },
  step(e, dt, api, ctx) {
    const D = ctx.state.door; e.sound -= dt; if (e.sound <= 0 && (e.state === 'in' || e.state === 'away')) { e.sound = .62; api.sound(e, 'step_stone', { gain: .4 }); }
    if ((e.wetT -= dt) <= 0) { e.wetT = .28; e.drips++; const p = api.v.set(e.x + Math.sin(e.drips * 2.4) * .2, e.y + .9 + .5 * Math.abs(Math.sin(e.drips)), e.z + Math.cos(e.drips * 2.4) * .16); ctx.sys.particles?.burst?.('drip', p, DRIP); if (e.drips % 4 === 0) api.sound(e, 'drip', { gain: .45 }); if (e.drips % 9 === 1) ctx.sys.tower?.puddle?.(e.x, e.y, e.z); }
    switch (e.state) {
      case 'in': { e.inside = true; const s = e.leg || 0; if (D.open < .5 && e.z > 3.4) break; if (s === 0 ? api.to(e, -.1, 2.6, 1.1, dt) : api.to(e, -1.35, -.55, 1, dt)) { e.leg = s + 1; if (s) { api.go(e, 'warm'); ctx.bus.emit('castaway:in', { e }); } } break; }
      case 'warm': { const a = Math.atan2(-2.4 - e.x, 1.6 + e.z) - e.yaw; e.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 3); break; }
      case 'struck': if (e.t > 3.4) { e.leg = 0; api.go(e, 'away'); } break;
      case 'away': if (e.inside) { if (D.open < .5) { D.barred = false; D.want = 1; ctx.sys.tower?.openDoor?.('front', 1); } if (!e.leg ? api.to(e, -.1, 2.6, 1.3, dt) : api.to(e, 0, 5.8, 1.3, dt)) { if (e.leg) { e.inside = false; e.t = 0; } else e.leg = 1; } break; } { const a = Math.atan2(e.x, -e.z); api.walk(e, Math.sin(a) * 90, -Math.cos(a) * 90, 1.3, dt); if (coast(e.x, e.z) < -.5 || e.t > 60) api.remove(e); } break;   // back the way he came
    }
  },
  hit(e, dmg, api, ctx) {
    if (e.state === 'struck' || e.struck) return; e.struck = true; const S = ctx.state, n = Math.min(COST, S.run.cash); S.run.cash -= n; ctx.bus.emit('money', { n: -n, why: 'castaway', cash: S.run.cash }); S.run.flags.juneQuiet = { night: S.run.night, h: S.clock.h }; S.run.flags.hitCastaway = true;
    api.sound(e, 'dead_gasp', { gain: .8 }); note(ctx, 'He was warm. He was breathing.'); ctx.after(5, () => note(ctx, 'The radio has gone quiet.')); ctx.bus.emit('castaway:hit', { e }); ctx.bus.emit('june:quiet', { on: true }); api.go(e, 'struck');
  },
};
const DRIP = { n: 2, spread: .2, speed: .25 };
