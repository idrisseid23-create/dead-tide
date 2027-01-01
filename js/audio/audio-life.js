// Small living sounds that no single system owns: the keeper's own breath and heart, gulls on a still night, a body dragged over sand,
// loose things that knock, a door the wind slams. And the silence that runs ahead of the three loud scares. Made by audio.js: createLife(ctx, audio, rnd) -> {fixed, update, still(), reset, breath 0..1}.
// The breath follows the same rise and fall as his eyes (player_view.js). You hear it only when he is spent, hurt, very cold or afraid.
export function createLife(ctx, audio, rnd) {
  const { state, bus, THREE } = ctx, v = new THREE.Vector3(), play = (n, o) => audio.play(n, o); let was = 0, up = false, beat = 0, gullT = 14, gull = null, drag = null, dragV = 0, quiet = 0, lastKnock = -9;
  const close = (o, d) => Math.hypot(o.x - state.player.x, o.z - state.player.z) < d && Math.abs(o.y - state.player.y) < 4;
  function coming() { // is one of the three loud scares about to happen for the first time this run?
    const done = audio.loudDone; if (!done('sting_grab') && state.bodies) for (const b of state.bodies) if (b.kind === 'grabber' && !b.quiet && !b.held && b.phase !== 'lost' && close(b, 3.2)) return true;
    if (state.enemies) for (const e of state.enemies) if (e.type === 'diver' && !done('sting_diver') && e.state === 'hunt' && close(e, 9) || e.state === 'sill' && !done('glass_break')) return true; return false;
  }
  const api = {
    breath: 0,
    still() { gull?.stop?.(.25); gull = null; gullT = Math.max(gullT, 16 + rnd() * 20); },   // the gulls are always the first to go
    reset() { api.still(); drag?.stop?.(.1); drag = null; dragV = 0; api.breath = 0; beat = 0; },
    fixed(dt) {
      const P = state.player, W = state.weather, night = state.mode === 'night'; quiet = Math.max(0, quiet - dt); if (night && coming()) audio.hush(audio.hushed() ? 2.5 : 9);
      // how hard he is breathing
      const fear = Math.max(0, P.fear - 55) / 90, hurt = P.hp < 45 ? .35 + (45 - P.hp) / 75 : 0, cold = P.cold > 70 ? (P.cold - 70) / 75 : 0, spent = Math.max(0, .62 - P.stamina) * 1.5, want = night && P.hp > 0 && !(P.inWater > 1.3) ? Math.min(1, Math.max(fear, hurt, cold, spent)) : 0;
      api.breath += (want - api.breath) * Math.min(1, dt * (want > api.breath ? 2.5 : .35));
      // his heart, when there is not much left of him, or something has him
      const h = night && P.hp > 0 ? Math.max(P.hp < 35 ? (35 - P.hp) / 40 + .25 : 0, P.caught > 0 ? .7 : 0) : 0; beat -= dt; if (h > 0 && beat <= 0) { beat = .95 - .35 * h; play('heart', { gain: .2 + .45 * h }); }
      // gulls sit in the lee of the tower and say something now and then, until they do not
      gullT -= dt; if (gullT <= 0) { gullT = 24 + rnd() * 46; if ((night || state.mode === 'title') && W.storm < .45 && W.rain < .35 && W.fog < .6 && !audio.hushed()) { const a = rnd() * 6.28, r = 24 + rnd() * 50; gull = play('gull', { pos: v.set(Math.cos(a) * r, 16 + rnd() * 20, Math.sin(a) * r), gain: .5, ref: 12 }); } }
      // the weight behind him on the ground
      const go = night && (P.carry === 'body' || P.carry === 'drum') && P.moving ? Math.min(1, Math.hypot(ctx.sys.player?.vel?.x || 0, ctx.sys.player?.vel?.z || 0) / 1.4) : 0; dragV += (go - dragV) * Math.min(1, dt * 6);
      if (dragV > .05 && !drag) { drag = play('drag_sand', { gain: 0, loop: true }); } if (drag) { drag.gain = dragV * .5; drag.rate = (P.surface === 'sand' || P.surface === 'shell' ? .95 : 1.3) + .1 * dragV; if (dragV < .03) { drag.stop(.2); drag = null; } }
    },
    update() { // in time with his chest
      const b = ctx.sys.player?.view?.breath ?? 0, d = b - was; was = b; if (!d) return; const rising = d > 0; if (rising === up) return; up = rising; const k = api.breath; if (k < .08 || state.mode !== 'night') return;
      play(rising ? 'puff_in' : 'puff_out', { gain: (rising ? .16 : .22) + .62 * k, rate: .9 + .12 * k + rnd() * .06 });
    },
  };
  bus.on('prop:hit', ({ h, speed }) => { const t = ctx.time.now; if (t - lastKnock < .07) return; lastKnock = t; const S = h.opts?.surface || h.opts?.sound || '', metal = /metal|iron|can|tin|brass/.test(S + (h.obj?.name || '')); play(metal ? 'can' : 'wood_knock', { pos: h.pos, gain: Math.min(.8, .12 + speed * .09), rate: h.mass > 20 ? .7 : h.mass < 1.5 ? 1.5 : 1 }); });
  bus.on('door:slam', (r) => { if ((r?.speed ?? r?.hit ?? 1) < .8 || quiet > 0) return; quiet = .6; play('door_close', { pos: v.set(0, ctx.map.TOP + 1, 3.9), gain: Math.min(1, .35 + (r?.speed ?? 1) * .15) }); });
  bus.on('player:land', (e) => { if (e.v > 4.5) play('body_drop', { gain: Math.min(.5, e.v * .05), rate: 1.2 }); });
  bus.on('player:exhausted', () => play('gasp', { gain: .35, rate: .9 }));
  return api;
}
