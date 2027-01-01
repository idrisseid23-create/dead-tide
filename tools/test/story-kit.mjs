// Shared by the story tests: boots without drawing and puts window.T in the page: a stand-in player who keeps the log of what the story did and when.
import { open } from './lib.mjs';
export async function kit(extra = '') {
  const g = await open({ query: 'debug&manual&nodraw&seed=5&q=low' + extra, width: 320, height: 180 }); await g.page.evaluate(setup); return g;
}
// the same in plain node (looks-node.mjs): needs no browser and no slot
export async function nodeKit() { const { boot } = await import('./looks-node.mjs'), DT = await boot({ seed: 5 }); setup(); return DT; }
export const setup = () => {
    const S = DT.state, N = DT.sys.night, E = DT.sys.enemies, P = S.player, log = []; S.perm.seenWarning = S.perm.openingDone = true; DT.bot = { choose: () => 0 };
    const H = () => +S.clock.h.toFixed(3), add = (k, v, x) => log.push({ k, v, h: H(), t: +DT.time.now.toFixed(1), n: S.run.night, ...x });
    const on = (n, f) => DT.bus.on(n, f); on('voice:start', d => add('line', d.line)); on('sound:key', d => d?.text && add('cap', d.text)); on('big', d => add('big', d.id)); on('body:spawn', d => add('body', d.body.name, { kind: d.body.kind, who: d.body.who, b: d.body })); on('ship:spawn', d => add('ship', (d.ship || d).id ?? (d.ship || d).name, { fake: !!(d.ship || d).fake }));
    on('enemy:spawn', d => add('enemy', (d.e || d).type, { planned: !!(d.e || d).o?.planned })); for (const n of ['knock', 'annie', 'crowe:guest', 'crowe:hat', 'crowe:floor', 'crowe:lamp', 'crowe:beaten', 'crowe:gone', 'crowe:dark', 'ending', 'achievement', 'dawn:start', 'dawn:end', 'night:end', 'north:seen', 'body:placed', 'walker:there', 'morgue:rise', 'joss:held', 'pell:count', 'pell:away', 'pell:wreck', 'pell:cap', 'pell:dock', 'roll:name', 'roll:ring', 'feelers', 'window:held', 'carried', 'prints', 'june:in', 'silas:asleep', 'tape:helmet', 'tape:end', 'page:found', 'hint', 'saved', 'lost', 'stir:wake', 'name', 'horn:echo', 'horn:none', 'thunder', 'run:new', 'open:shape', 'bell', 'fuel:low', 'scare', 'tape:found', 'button:found', 'player:draw', 'ship:guided', 'boots:found']) on(n, d => add('ev', n, { d: d && typeof d === 'object' ? Object.fromEntries(Object.entries(d).filter(([, v]) => typeof v !== 'object')) : d }));
    const T = window.T = {
      log, H, of: (k, v) => log.filter(q => q.k === k && (v === undefined || (v instanceof RegExp ? v.test(q.v) : q.v === v))), at: (k, v) => T.of(k, v)[0]?.h ?? null, clear() { log.length = 0; },
      fresh(seed = 5) { DT.flags.seed = seed; S.perm.openingDone = true; N.newRun(); DT.flags.seed = 5; log.length = 0; return S.run; },
      // god: nothing kills him and the lamp stays lit. kill: climbers are gone after this many seconds
      god: true, fuel: true, kill: 9, tick: null, _t() { if (T.god) { P.hp = 100; P.caught = 0; } if (T.fuel && S.mode === 'night') { S.lamp.fuel = Math.max(S.lamp.fuel, 30); S.lamp.on = S.lamp.gen = true; S.lamp.fault = false; S.stir = 0; if (S.lamp.breaker) DT.sys.lamp.resetFuses?.(); for (let i = 0; i < S.lamp.bulbs.length; i++) if (!S.lamp.bulbs[i]) S.lamp.bulbs[i] = 1; } if (T.kill) for (const e of [...S.enemies]) if (!e.gone && e.type !== 'crowe' && e.type !== 'passenger' && (e.age_ = (e.age_ || 0) + 1) > T.kill * 60) E.remove(e); T.tick?.(); },
      async go(sec, until) { await DT.advanceA(sec, () => { T._t(); return until?.() || false; }); return H(); }, async to(h, max = 900) { return T.go(max, () => S.clock.h >= h || S.mode !== 'night'); },
      tp(x, y, z, yaw = 0, pitch = 0) { DT.sys.player.teleport(x, y, z, yaw, pitch); }, face(x, z) { P.yaw = Math.atan2(x - P.x, -(z - P.z)); }, use(id) { const I = DT.sys.interact, d = I.get(id); if (!d) return 'none'; if (d.when && !d.when()) return 'no'; d.use(); return 'ok'; }, text: (id) => DT.sys.voice.line(id)?.text,
      lay(...n) { for (const q of n) DT.sys.bodies.name(q, 'laid'); },
    };
  };
