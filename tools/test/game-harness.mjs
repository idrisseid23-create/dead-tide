// Runs the five game systems (lamp, stir, ships, bodies, money) in plain Node: no browser, no drawing, as fast as it goes.
// const g = await makeGame({ seed, night }); g.run(seconds); g.use('spot.id'); g.ctx.sys.lamp ...
import * as THREE from 'three';
import { createBus } from '../../js/core/bus.js'; import { createState } from '../../js/core/state.js'; import { makeRng } from '../../js/core/rng.js'; import * as MAP from '../../js/core/map.js';
import { useSpot, canUse, holdOf } from '../../js/game/lamp-spots.js';
const LIST = ['lamp', 'stir', 'ships', 'bodies', 'money'];
export async function makeGame({ seed = 1, night = 1, perm = {} } = {}) {
  const bus = createBus(), state = createState(), timers = [], errors = [], events = [];
  const ctx = { THREE, bus, state, map: MAP, cfg: {}, rng: makeRng(seed), time: { now: 0, dt: 0, frame: 0 }, sys: {}, flags: { nodraw: true }, errors, settings: {}, save: {}, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera() };
  ctx.after = (s, fn) => { const t = { at: ctx.time.now + s, fn, dead: false }; timers.push(t); return () => { t.dead = true; }; };
  const emit = bus.emit; bus.emit = (n, d) => { if (n !== 'lamp:level' && n !== 'bell' && n !== 'gen:beat') events.push([ctx.state.clock.h, n, d]); emit(n, d); };
  Object.assign(state.perm, perm); state.run.seed = seed;
  for (const k of LIST) ctx.sys[k] = (await import(`../../js/game/${k}.js`)).default(ctx);
  for (const k of LIST) await ctx.sys[k].init?.();
  const g = {
    ctx, state, bus, events, errors, sys: ctx.sys,
    start(n, h = 0) { for (const t of timers) t.dead = true; timers.length = 0; state.run.night = n; state.mode = 'night'; state.clock.h = h; state.clock.running = true; for (const k of LIST) ctx.sys[k].reset?.(); bus.emit('night:start', { n }); },
    step(dt = 1 / 60) {
      ctx.time.now += dt; if (state.clock.running) state.clock.h += dt * state.clock.rate;
      for (let i = timers.length - 1; i >= 0; i--) { const t = timers[i]; if (t.dead) timers.splice(i, 1); else if (t.at <= ctx.time.now) { timers.splice(i, 1); t.fn(); } }
      for (const k of LIST) ctx.sys[k].fixed?.(dt);
    },
    run(sec) { for (let i = 0, n = Math.round(sec * 60); i < n; i++) g.step(); },
    until(fn, max = 600) { let t = 0; while (!fn() && t < max) { g.step(); t += 1 / 60; } return t; },
    dawn() { state.clock.running = false; state.mode = 'dawn'; bus.emit('dawn:start'); },
    use: (id) => useSpot(ctx, id), can: (id) => canUse(ctx, id), hold: (id) => holdOf(ctx, id),
    put(x, y, z, yaw = 0, pitch = 0) { Object.assign(state.player, { x, y, z, yaw, pitch }); }, lamp: () => g.put(0, 28.8, 2),
    had: (n) => events.filter(e => e[1] === n),
  };
  g.start(night); return g;
}
