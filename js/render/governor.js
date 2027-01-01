// GOVERNOR: keeps the frame rate up by giving away picture quality in small, slow steps, in this order:
// render scale, fog steps, shadow size, rain, reflections. It gives them back much more slowly than it takes them.
// It changes the fields of ctx.quality (scale, vol, beamMap, flashMap, moonMap, rain, ssr) in place. Nothing it does
// needs a shader to recompile, so a change is never a stutter. Changing the LEVEL (low, medium, high) does recompile,
// so that only happens at quiet moments or when the player asks.
// PUBLIC API (ctx.sys.governor)
//   benchmark({onDone, seconds = 60}) -> cancel()     onDone({text, scenes[], avg, low1, worst, gpu, quality})
//   gpu            graphics card name (or 'hidden by the browser')
//   step, steps    how much has been given away right now (0 = nothing)
//   times          {avg, p80, cpu, game, gpuMs}   milliseconds; gpuMs is -1 when the browser offers no GPU clock
//   pick()         the level 'auto' would choose
import { createBench } from './governor-bench.js';

const GOOD = 17.7, BAD = 18.8, VERY_BAD = 26; // ms. A 60 Hz screen shows 16.7
export const STEPS = 11;

export default function create(ctx) {
  const { bus, settings, state, renderer, flags } = ctx, gl = renderer?.getContext?.(), N = 90, ring = new Float32Array(N), sorted = new Float32Array(N);
  let gpu = 'hidden by the browser'; if (gl) { const x = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String((x && gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || gpu).replace(/^ANGLE \((.*)\)$/, '$1'); }
  const software = /swiftshader|llvmpipe|software|basic render/i.test(gpu), times = { avg: 0, p80: 0, cpu: 0, game: 0, gpuMs: -1 };

  function pick() {
    if (flags.touch || software) return 'low';
    if (/rtx|radeon rx [5-9]\d{3}|rx [67]\d{3}|arc.{0,6}a[57]\d\d|apple m\d+ (pro|max|ultra)/i.test(gpu)) return 'high';
    if (/uhd|hd graphics|mali|adreno|powervr|vega [3-8]\b/i.test(gpu)) return 'low';
    return 'medium';
  }
  const setLevel = (name) => { if (ctx.quality.name !== name) ctx.setQuality(name); else give(0); };
  const wanted = () => flags.q || (settings.quality === 'auto' || !ctx.levels[settings.quality] ? settings.autoPick && ctx.levels[settings.autoPick] ? settings.autoPick : pick() : settings.quality);

  // ---- the ladder
  let step = 0;
  function give(n) {
    step = Math.min(STEPS, Math.max(0, n)); const q = ctx.quality, b = ctx.levels[q.name]; if (!b) return;
    q.scale = b.scale + (b.minScale - b.scale) * Math.min(1, step / 4);
    q.vol = Math.round(b.vol * (step >= 11 ? .5 : step >= 6 ? .62 : step >= 5 ? .8 : 1));
    const s = step >= 7 ? .5 : 1; q.beamMap = b.beamMap * s; q.flashMap = b.flashMap * s; q.moonMap = b.moonMap * s;
    q.rain = Math.round(b.rain * (step >= 10 ? .4 : step >= 8 ? .65 : 1)); q.ssr = step >= 9 ? false : b.ssr;
  }

  // ---- measuring
  let n = 0, i = 0, badFor = 0, goodFor = 0, calm = 3, wait = 12, sinceUp = 999, bottom = 0, slowRun = 0, t0 = 0, tRender = 0, hooked = false, pendingLevel = null;
  const clear = (s) => { n = i = 0; badFor = goodFor = 0; calm = s; };
  // The browser's GPU clock, where there is one. Results arrive some frames later; we never wait for them.
  const ext = gl?.getExtension?.('EXT_disjoint_timer_query_webgl2') ?? null, qs = []; let qi = 0, open = false;
  if (ext) for (let k = 0; k < 4; k++) qs.push({ q: gl.createQuery(), busy: false });
  const gpuBegin = () => { if (!ext) return; const s = qs[qi]; if (s.busy) { if (!gl.getQueryParameter(s.q, gl.QUERY_RESULT_AVAILABLE)) return; if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) { const ms = gl.getQueryParameter(s.q, gl.QUERY_RESULT) / 1e6; times.gpuMs = times.gpuMs < 0 ? ms : times.gpuMs + (ms - times.gpuMs) * .1; } s.busy = false; } gl.beginQuery(ext.TIME_ELAPSED_EXT, s.q); open = true; };
  const gpuEnd = () => { if (!open) return; gl.endQuery(ext.TIME_ELAPSED_EXT); open = false; qs[qi].busy = true; qi = (qi + 1) % 4; };
  const ease = (k, v) => { times[k] = times[k] ? times[k] + (v - times[k]) * .08 : v; };

  // Runs just before main's own frame, because it is asked for first: marks the start of the frame's work.
  function early() { hooked = false; t0 = performance.now(); }
  function afterRender() { gpuEnd(); if (t0) { const now = performance.now(); ease('game', tRender - t0); ease('cpu', now - t0); } }

  function judge(ms) {
    if (ms <= 0) return; if (ms >= 99) { if (++slowRun < 12) return; } else slowRun = 0; // a hidden tab or a loading hitch is not slowness, a dozen in a row is
    if (calm > 0) { calm -= ms / 1000; return; } ring[i] = ms; i = (i + 1) % N; n = Math.min(N, n + 1); sinceUp += ms / 1000; if (n < 30 || i % 15) return;
    sorted.set(ring); const m = n < N ? sorted.subarray(0, n) : sorted; m.sort(); let s = 0; for (let k = 0; k < m.length; k++) s += m[k]; times.avg = s / m.length; times.p80 = m[Math.floor(m.length * .8)];
    const screen50 = times.p80 > 19.4 && times.p80 < 20.7 && times.p80 - m[Math.floor(m.length * .2)] < .6; // perfectly even 20 ms is a 50 Hz screen, not a slow computer
    const g = times.gpuMs, bad = (times.p80 > BAD && !screen50) || g > 16.2, cpuBound = g >= 0 && g < 8 && times.p80 > BAD, good = (times.p80 < GOOD || screen50) && (g < 0 || g < 11.5), sec = times.avg * 15 / 1000;
    badFor = bad ? badFor + 1 : 0; goodFor = good ? goodFor + sec : 0;
    if (badFor >= 2 && !(cpuBound && step >= 4)) { // smaller pictures do not help a busy processor, so stop early then
      if (step < STEPS) { if (sinceUp < 8) wait = Math.min(240, wait * 2); give(step + (times.p80 > VERY_BAD ? 2 : 1)); clear(.8); } // it fell right after going up: wait twice as long before trying again
      else if (times.p80 > 22) { bottom += sec * 2; if (bottom > 8 && settings.quality === 'auto' && !flags.q && ctx.quality.name !== 'low') pendingLevel = ctx.quality.name === 'high' ? 'medium' : 'low'; clear(.5); }
    } else if (goodFor >= wait && step > 0) { give(step - 1); sinceUp = 0; clear(.8); }
  }
  const quiet = () => state.mode !== 'night' || state.paused || times.p80 > 33; // a level change stutters once: do it where it does not matter, unless it is unbearable already
  const bench = createBench(ctx, { give, pick, gpu, times, hold(v) { held = v; clear(1); }, choose(name) { settings.change('autoPick', name); if (settings.quality === 'auto' && !flags.q) setLevel(name); } }); let held = false, wrapped = false;

  bus.on('quality', () => { give(0); bottom = 0; clear(3); }); bus.on('night:start', () => clear(3)); bus.on('ready', () => clear(3));
  bus.on('settings', ({ key }) => { if (key === 'quality') setLevel(wanted()); });
  if (!flags.q && wanted() !== ctx.quality.name) ctx.setQuality(wanted()); // all systems exist by now but none has built anything yet
  return {
    gpu, times, steps: STEPS, pick, give, judge, get step() { return step; }, get waitNow() { return wait; }, get pendingLevel() { return pendingLevel; }, benchmark: (o) => bench.start(o), get benchmarking() { return bench.running; },
    update(dt) { // last but one before the picture is drawn
      bench.update(dt); if (flags.nodraw || flags.manual) return;
      if (!held && !state.paused && document.visibilityState === 'visible') judge((ctx.rawDt || 0) * 1000);
      if (pendingLevel && !held && quiet()) { const l = pendingLevel; pendingLevel = null; setLevel(l); }
      if (!wrapped && ctx.sys.render?.render) { const r = ctx.sys.render, f = r.render; wrapped = true; r.render = (d) => { tRender = performance.now(); f(d); afterRender(); }; }
      if (!hooked) { hooked = true; requestAnimationFrame(early); } gpuBegin();
    },
  };
}
