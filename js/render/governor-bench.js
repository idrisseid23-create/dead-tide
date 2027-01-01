// The one-button benchmark: five heavy scenes, 60 seconds, real frame times from the player's own machine.
// It borrows the title screen's world and puts everything back when it is done or stopped.
import { groundHeight } from '../world/ground.js';
import { TOP, LAMP_Y } from '../core/map.js';
const g = (x, z, up = 1.62) => groundHeight(x, z) + up;
// from / to: [x, y, z]; look from / to. room: where the player is put, so that the right rooms are shown.
const SCENES = [
  { name: 'Beach in a full storm', weather: 'storm', bodies: true, flash: true, from: [29.5, 16], to: [30, 6], up: 1.62, a: [36, .9, 9], b: [37, 1, 11], beam: [35, 10] },
  { name: 'Beam overhead in fog', weather: 'mist', fog: .32, fogTop: 30, flash: true, from: [30, 28], to: [20, 27], up: 1.7, a: [6, 26, 2], b: [2, 24, 0], sweep: 1.05 },
  { name: 'Lamp room over the island', weather: 'rain', from3: [1.9, TOP + 23.2, .6], to3: [1.4, TOP + 23.2, 1.9], a: [40, 2, 10], b: [10, 2, 40], sweep: .7, at: [1.6, TOP + 21.6, 1.2] },
  { name: 'Inside the tower', weather: 'gale', flash: true, from3: [-1.6, TOP + 1.62, 1.8], to3: [1.5, TOP + 1.62, 1.6], a: [1.2, TOP + 1.1, -2], b: [-2, TOP + 2.2, -1], at: [0, TOP, 1.8] },
  { name: 'Open sea from the dock', weather: 'storm', from: [-6, 35], to: [-6, 46], up: 2.3, a: [60, 3, 84], b: [-40, 4, 120], sweep: .9 },
];
const SAILORS = [1, 2, 3, 4, 5, 6].map(n => 'sailor' + n), POSES = ['drowned', 'face_down', 'back', 'side', 'curled'];
const ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;

export function createBench(ctx, gov) {
  const { state, THREE } = ctx, pos = new THREE.Vector3(), look = new THREE.Vector3(), p0 = new THREE.Vector3(), p1 = new THREE.Vector3(); let run = null;
  const api = { get running() { return !!run; }, start, update, SCENES };
  const scenePos = (s, k, out) => { const a = k ? s.to3 : s.from3, b = k ? s.to : s.from; return a ? out.set(a[0], a[1], a[2]) : out.set(b[0], Math.max(g(b[0], b[1], s.up), 1.9), b[1]); };

  function start({ onDone, seconds = 60 } = {}) {
    if (run) return () => {}; const S = state, L = S.lamp;
    run = { onDone, each: seconds / SCENES.length, k: -1, t: 0, shown: 0, ready: false, times: SCENES.map(() => []), bodies: [], yaw: 1, keep: { weather: S.weather.name, auto: ctx.sys.weather?.isAuto ?? true, flash: S.player.flash, level: L.level, yaw: L.beam.yaw, pitch: L.beam.pitch, at: [S.player.x, S.player.y, S.player.z, S.player.yaw], scale: 0, body: true, hour: S.clock.h } };
    gov.hold(true); gov.give(0); ctx.sys.body?.show?.(false); 
    const me = run, H = ctx.sys.humans, go = () => { me.ready = true; }; run.ready = !H?.load; if (H?.load) Promise.resolve(H.load(SAILORS)).then(go, go); // people have to be loaded before they can be placed
    return () => { if (run === me) finish(true); };
  }
  function next() {
    run.k++; run.t = 0; for (const h of run.bodies) h.dispose?.(); run.bodies.length = 0; const s = SCENES[run.k]; if (!s) return finish(false);
    ctx.sys.weather?.set?.(s.weather, 0); scenePos(s, 0, p0); scenePos(s, 1, p1); const at = s.at || [p0.x, p0.y - 1.62, p0.z]; ctx.sys.player?.teleport?.(at[0], at[1], at[2], 0);
    if (s.bodies) { const H = ctx.sys.humans, who = SAILORS.filter(n => H?.has?.(n)); for (let i = 0; i < 10 && who.length; i++) { const x = 32.8 + (i % 4) * .9 + (i % 3) * .3, z = 5.5 + i * .95, h = H.spawn(who[i % who.length], { pos: new THREE.Vector3(x, groundHeight(x, z), z), yaw: i * 1.7, seed: i * 31, skin: 'dead' }); if (!h) continue; h.pose?.(POSES[i % 5]); try { h.settle?.(groundHeight); } catch { /* it then lies where it is */ } run.bodies.push(h); } run.shown = run.bodies.length; }
    ctx.sys.render?.snapExposure?.();
  }
  // Called after every other system, so these values win for this frame.
  function update() {
    if (!run || !run.ready) return; if (run.k < 0 || run.t >= run.each) next(); if (!run) return;
    const s = SCENES[run.k], ms = (ctx.rawDt ?? 1 / 60) * 1000, t = Math.min(1, run.t / run.each), e = ease(t), S = state, b = S.lamp.beam; if (run.t > 1.2 && ms > 0) run.times[run.k].push(ms); run.t += ms / 1000; // the first moments of a scene load things and are left out
    pos.lerpVectors(p0, p1, e); look.set(mix(s.a[0], s.b[0], e), mix(s.a[1], s.b[1], e), mix(s.a[2], s.b[2], e)); ctx.camera.position.copy(pos); ctx.camera.up.set(0, 1, 0); ctx.camera.lookAt(look);
    S.lamp.level = 1; S.player.flash = !!s.flash; b.mirror = false; b.strip = false; b.shaft = null; if (s.fog) { S.weather.fog = s.fog; S.weather.fogTop = s.fogTop; } if (s.beam) { b.yaw = Math.atan2(s.beam[0], -s.beam[1]) + Math.sin(run.t) * .05; b.pitch = Math.atan2(1 - LAMP_Y, Math.hypot(s.beam[0], s.beam[1])); } else { run.yaw += (s.sweep || 0) * ms / 1000; b.yaw = run.yaw; b.pitch = -.2; } b.dx = undefined; // my own aim: lights.js then works from yaw and pitch
  }
  function stats(a) { if (!a.length) return { avg: 0, low1: 0, worst: 0, p95: 0, frames: 0 }; const s = [...a].sort((x, y) => x - y), sum = s.reduce((p, c) => p + c, 0), n1 = Math.max(1, Math.round(s.length * .01)), slow = s.slice(-n1).reduce((p, c) => p + c, 0) / n1; return { avg: 1000 * s.length / sum, low1: 1000 / slow, worst: s[s.length - 1], p95: s[Math.floor(s.length * .95)], frames: s.length }; }
  function finish(stopped) {
    const r = run, S = state, K = r.keep; run = null; for (const h of r.bodies) h.dispose?.(); gov.hold(false);
    ctx.sys.weather?.set?.(K.weather, 0); if (K.auto) ctx.sys.weather?.auto?.(true); /* the night's own weather goes on */ S.player.flash = K.flash; S.lamp.level = K.level; S.lamp.beam.yaw = K.yaw; S.lamp.beam.pitch = K.pitch; ctx.sys.player?.teleport?.(...K.at); ctx.sys.body?.show?.(state.mode !== 'title'); ctx.sys.render?.snapExposure?.();
    if (stopped) return r.onDone?.({ text: 'Stopped.', stopped: true });
    const scenes = SCENES.map((s, i) => ({ name: s.bodies ? `${s.name}, ${r.shown} bodies` : s.name, ...stats(r.times[i]) })), all = stats(r.times.flat()), was = ctx.quality.name, order = ['low', 'medium', 'high'], at = order.indexOf(was), gpuMs = gov.times.gpuMs; let to = at;
    if (all.avg < 50 || scenes.some(s => s.low1 < 28)) to = Math.max(0, at - 1); else if (all.avg > 58 && all.p95 < 18.5 && (gpuMs < 0 ? /rtx|rx \d{4}|apple m/i.test(gov.gpu) : gpuMs < 7.5)) to = Math.min(2, at + 1);
    if (all.avg < 24) to = 0; const quality = order[to]; gov.choose(quality); const f = (n, d = 0) => n.toFixed(d), z = ctx.sys.render?.size;
    const text = ['DEAD TIDE benchmark', `Graphics card: ${gov.gpu}`, `Measured at: ${was}, ${z ? `${z.w} x ${z.h}` : 'unknown size'}${gpuMs >= 0 ? `, graphics card busy ${f(gpuMs, 1)} ms a frame` : ''}`, '', ...scenes.map(s => `${s.name}: average ${f(s.avg)} FPS, lowest 1% ${f(s.low1)} FPS, worst frame ${f(s.worst, 1)} ms`), '', `Overall: average ${f(all.avg)} FPS, lowest 1% ${f(all.low1)} FPS, worst frame ${f(all.worst, 1)} ms`, `Best quality for this computer: ${quality}${S && ctx.settings.quality !== 'auto' ? ' (you have chosen ' + ctx.settings.quality + ' yourself, so that stays)' : ''}`].join('\n');
    r.onDone?.({ text, scenes, avg: all.avg, low1: all.low1, worst: all.worst, gpu: gov.gpu, quality });
  }
  return api;
}
