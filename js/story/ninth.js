// The ninth of November, any year. At a quarter past one the Marigold goes by, a long way out, every light on. Nothing attacks while she passes.
// makeCrossing(ctx, day) -> { on, init(), reset(), fixed(dt), update(dt), start() }   Event: marigold:crossing{on}
const AT = 3.25, LAST = 95, FAR = 330, SPAN = 420;
export function makeCrossing(ctx, day) {
  const S = ctx.state; let t = -1, done = false, moved = false; const due = () => day.ninth && S.mode === 'night' && S.run.night !== 5;
  const api = {
    get on() { return t >= 0; }, get k() { return t < 0 ? 0 : t / LAST; },
    init() { const E = ctx.sys.enemies; if (!E?.spawn) return; const { spawn, push } = E; E.spawn = (...a) => t >= 0 ? null : spawn.apply(E, a); if (push) E.push = (...a) => t >= 0 ? null : push.apply(E, a); },
    start() { if (t >= 0) return; t = 0; done = true; ctx.bus.emit('marigold:crossing', { on: true }); ctx.sys.audio?.hush?.(5); ctx.after(4, () => { ctx.sys.audio?.play?.('horn_ship', { pos: new ctx.THREE.Vector3(300, 8, -120), gain: .7, ref: 60, rate: .8 }); ctx.bus.emit('sound:key', { text: 'a ship, far out. Every window lit. She does not call' }); }); (S.run.log ||= []).push('9 November. A passenger ship went by to the east, all lit up. I did not see her on any list.'); },
    reset() { t = -1; done = false; if (moved) { moved = false; const r = ctx.sys.marigold?.root?.(); if (r) { r.visible = false; r.scale.setScalar(1); } } },
    fixed(dt) {
      if (t < 0) { if (!done && due() && S.clock.running && S.clock.h >= AT && S.clock.h < AT + 1) api.start(); return; }
      t += dt; const E = ctx.sys.enemies; for (let i = 0; i < S.enemies.length; i++) { const e = S.enemies[i]; if (e.gone || e.type === 'diver') continue; if (e.type === 'climber' && !['leave', 'swim', 'fall'].includes(e.state)) E?.go?.(e, 'leave'); else if (e.type !== 'climber') e.t = Math.min(e.t, 0); } if (S.player.caught > 0) ctx.sys.player?.release?.();
      if (t >= LAST || S.mode !== 'night') { t = -1; ctx.bus.emit('marigold:crossing', { on: false }); }
    },
    update() { // she is further out than she ever comes on Night 5, and she does not turn
      const r = ctx.sys.marigold?.root?.(); if (!r) return; if (t < 0) { if (moved) { moved = false; r.visible = false; } return; } moved = true; const k = t / LAST, z = -SPAN + k * SPAN * 2; r.visible = true; r.position.set(FAR + Math.sin(k * Math.PI) * 30, (ctx.sys.ocean?.height?.(FAR, z) ?? 0) * .4, z); r.rotation.set(0, Math.PI, Math.sin(ctx.time.now * .4) * .012); r.updateMatrixWorld();
    },
  };
  return api;
}
