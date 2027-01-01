// How close the Sleeper is to waking. Owns state.stir, 0 to 100. Never shown as a bar.
// API: add(n)   rate() points a second right now   breath() seconds between breaths at the Breathing Hole, 0 = it has stopped
//      left() seconds until 100 at this rate (Infinity if falling)
// Events: stir:lurch (100 with the lamp lit: the tower lurches, a bulb breaks, back to 50)
//         stir:wake { night, ending } (100 in the dark. ending 3 on Night 5, otherwise a blow, blackness and the last save: story/night.js acts on it)
//         stir:high { on } over 75 and back under 60
import { BREATH, LOW_TIDE } from '../core/map.js';
export const STIR = { n3: .7, n5: 1.5, dark: 1.6, deadLow: .35, aboard: .25, beam: 10 };

export default function create(ctx) {
  const S = ctx.state; let high = false, done = false;
  function rate() {
    const n = S.run.night, dark = S.lamp.level <= .0005, w = LOW_TIDE[n];
    let r = n === 3 ? STIR.n3 : n === 5 ? STIR.n5 : 0;
    if (dark) r = n === 4 && !S.lamp.on && w && S.clock.h >= w[0] && S.clock.h < w[1] + .75 ? (S.player.room === 'wreck' ? STIR.aboard : STIR.deadLow) : STIR.dark;   // at dead low water it lies heavy, and for a little while after
    return r - STIR.beam * (ctx.sys.lamp?.beamOnDeep?.() ?? 0);
  }
  return {
    reset() { S.stir = 0; high = false; done = false; },
    add(n) { S.stir = Math.min(100, Math.max(0, S.stir + n)); },
    rate, left() { const r = rate(); return r > 0 ? (100 - S.stir) / r : Infinity; },
    breath() { const b = BREATH[S.run.night] || 11; if (S.stir >= 85) return 0; return b + (Math.min(b, 4) - b) * Math.min(1, S.stir / 80); },
    fixed(dt) {
      if (!S.clock.running || done) return;
      S.stir = Math.min(100, Math.max(0, S.stir + rate() * dt));
      if (!high && S.stir > 75) { high = true; ctx.bus.emit('stir:high', { on: true }); } else if (high && S.stir < 60) { high = false; ctx.bus.emit('stir:high', { on: false }); }
      if (S.stir < 100) return;
      if (S.lamp.level > 0) { S.stir = 50; ctx.sys.lamp?.breakBulb?.(); ctx.sys.player?.shake?.(1); ctx.sys.audio?.play?.('tower_groan'); ctx.bus.emit('stir:lurch'); }
      else { done = true; ctx.sys.audio?.play?.('deep_breath'); ctx.bus.emit('stir:wake', { night: S.run.night, ending: S.run.night === 5 ? 3 : null }); }
    },
    snapshot: () => S.stir, restore(v) { S.stir = v || 0; done = false; },
  };
}
