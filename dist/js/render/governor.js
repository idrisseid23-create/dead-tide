import {
  groundHeight
} from "../core/part-XLOGB446.js";
import {
  LAMP_Y,
  TOP
} from "../core/part-QM752ERP.js";
import "../core/part-M3WFDSJA.js";

// js/render/governor-bench.js
var g = (x, z, up = 1.62) => groundHeight(x, z) + up;
var SCENES = [
  { name: "Beach in a full storm", weather: "storm", bodies: true, flash: true, from: [29.5, 16], to: [30, 6], up: 1.62, a: [36, 0.9, 9], b: [37, 1, 11], beam: [35, 10] },
  { name: "Beam overhead in fog", weather: "mist", fog: 0.32, fogTop: 30, flash: true, from: [30, 28], to: [20, 27], up: 1.7, a: [6, 26, 2], b: [2, 24, 0], sweep: 1.05 },
  { name: "Lamp room over the island", weather: "rain", from3: [1.9, TOP + 23.2, 0.6], to3: [1.4, TOP + 23.2, 1.9], a: [40, 2, 10], b: [10, 2, 40], sweep: 0.7, at: [1.6, TOP + 21.6, 1.2] },
  { name: "Inside the tower", weather: "gale", flash: true, from3: [-1.6, TOP + 1.62, 1.8], to3: [1.5, TOP + 1.62, 1.6], a: [1.2, TOP + 1.1, -2], b: [-2, TOP + 2.2, -1], at: [0, TOP, 1.8] },
  { name: "Open sea from the dock", weather: "storm", from: [-6, 35], to: [-6, 46], up: 2.3, a: [60, 3, 84], b: [-40, 4, 120], sweep: 0.9 }
];
var SAILORS = [1, 2, 3, 4, 5, 6].map((n) => "sailor" + n);
var POSES = ["drowned", "face_down", "back", "side", "curled"];
var ease = (t) => t * t * (3 - 2 * t);
var mix = (a, b, t) => a + (b - a) * t;
function createBench(ctx, gov) {
  const { state, THREE } = ctx, pos = new THREE.Vector3(), look = new THREE.Vector3(), p0 = new THREE.Vector3(), p1 = new THREE.Vector3();
  let run = null;
  const api = { get running() {
    return !!run;
  }, start, update, SCENES };
  const scenePos = (s, k, out) => {
    const a = k ? s.to3 : s.from3, b = k ? s.to : s.from;
    return a ? out.set(a[0], a[1], a[2]) : out.set(b[0], Math.max(g(b[0], b[1], s.up), 1.9), b[1]);
  };
  function start({ onDone, seconds = 60 } = {}) {
    if (run) return () => {
    };
    const S = state, L = S.lamp;
    run = { onDone, each: seconds / SCENES.length, k: -1, t: 0, shown: 0, ready: false, times: SCENES.map(() => []), bodies: [], yaw: 1, keep: { weather: S.weather.name, auto: ctx.sys.weather?.isAuto ?? true, flash: S.player.flash, level: L.level, yaw: L.beam.yaw, pitch: L.beam.pitch, at: [S.player.x, S.player.y, S.player.z, S.player.yaw], scale: 0, body: true, hour: S.clock.h } };
    gov.hold(true);
    gov.give(0);
    ctx.sys.body?.show?.(false);
    const me = run, H = ctx.sys.humans, go = () => {
      me.ready = true;
    };
    run.ready = !H?.load;
    if (H?.load) Promise.resolve(H.load(SAILORS)).then(go, go);
    return () => {
      if (run === me) finish(true);
    };
  }
  function next() {
    run.k++;
    run.t = 0;
    for (const h of run.bodies) h.dispose?.();
    run.bodies.length = 0;
    const s = SCENES[run.k];
    if (!s) return finish(false);
    ctx.sys.weather?.set?.(s.weather, 0);
    scenePos(s, 0, p0);
    scenePos(s, 1, p1);
    const at = s.at || [p0.x, p0.y - 1.62, p0.z];
    ctx.sys.player?.teleport?.(at[0], at[1], at[2], 0);
    if (s.bodies) {
      const H = ctx.sys.humans, who = SAILORS.filter((n) => H?.has?.(n));
      for (let i = 0; i < 10 && who.length; i++) {
        const x = 32.8 + i % 4 * 0.9 + i % 3 * 0.3, z = 5.5 + i * 0.95, h = H.spawn(who[i % who.length], { pos: new THREE.Vector3(x, groundHeight(x, z), z), yaw: i * 1.7, seed: i * 31, skin: "dead" });
        if (!h) continue;
        h.pose?.(POSES[i % 5]);
        try {
          h.settle?.(groundHeight);
        } catch {
        }
        run.bodies.push(h);
      }
      run.shown = run.bodies.length;
    }
    ctx.sys.render?.snapExposure?.();
  }
  function update() {
    if (!run || !run.ready) return;
    if (run.k < 0 || run.t >= run.each) next();
    if (!run) return;
    const s = SCENES[run.k], ms = (ctx.rawDt ?? 1 / 60) * 1e3, t = Math.min(1, run.t / run.each), e = ease(t), S = state, b = S.lamp.beam;
    if (run.t > 1.2 && ms > 0) run.times[run.k].push(ms);
    run.t += ms / 1e3;
    pos.lerpVectors(p0, p1, e);
    look.set(mix(s.a[0], s.b[0], e), mix(s.a[1], s.b[1], e), mix(s.a[2], s.b[2], e));
    ctx.camera.position.copy(pos);
    ctx.camera.up.set(0, 1, 0);
    ctx.camera.lookAt(look);
    S.lamp.level = 1;
    S.player.flash = !!s.flash;
    b.mirror = false;
    b.strip = false;
    b.shaft = null;
    if (s.fog) {
      S.weather.fog = s.fog;
      S.weather.fogTop = s.fogTop;
    }
    if (s.beam) {
      b.yaw = Math.atan2(s.beam[0], -s.beam[1]) + Math.sin(run.t) * 0.05;
      b.pitch = Math.atan2(1 - LAMP_Y, Math.hypot(s.beam[0], s.beam[1]));
    } else {
      run.yaw += (s.sweep || 0) * ms / 1e3;
      b.yaw = run.yaw;
      b.pitch = -0.2;
    }
    b.dx = void 0;
  }
  function stats(a) {
    if (!a.length) return { avg: 0, low1: 0, worst: 0, p95: 0, frames: 0 };
    const s = [...a].sort((x, y) => x - y), sum = s.reduce((p, c) => p + c, 0), n1 = Math.max(1, Math.round(s.length * 0.01)), slow = s.slice(-n1).reduce((p, c) => p + c, 0) / n1;
    return { avg: 1e3 * s.length / sum, low1: 1e3 / slow, worst: s[s.length - 1], p95: s[Math.floor(s.length * 0.95)], frames: s.length };
  }
  function finish(stopped) {
    const r = run, S = state, K = r.keep;
    run = null;
    for (const h of r.bodies) h.dispose?.();
    gov.hold(false);
    ctx.sys.weather?.set?.(K.weather, 0);
    if (K.auto) ctx.sys.weather?.auto?.(true);
    S.player.flash = K.flash;
    S.lamp.level = K.level;
    S.lamp.beam.yaw = K.yaw;
    S.lamp.beam.pitch = K.pitch;
    ctx.sys.player?.teleport?.(...K.at);
    ctx.sys.body?.show?.(state.mode !== "title");
    ctx.sys.render?.snapExposure?.();
    if (stopped) return r.onDone?.({ text: "Stopped.", stopped: true });
    const scenes = SCENES.map((s, i) => ({ name: s.bodies ? `${s.name}, ${r.shown} bodies` : s.name, ...stats(r.times[i]) })), all = stats(r.times.flat()), was = ctx.quality.name, order = ["low", "medium", "high"], at = order.indexOf(was), gpuMs = gov.times.gpuMs;
    let to = at;
    if (all.avg < 50 || scenes.some((s) => s.low1 < 28)) to = Math.max(0, at - 1);
    else if (all.avg > 58 && all.p95 < 18.5 && (gpuMs < 0 ? /rtx|rx \d{4}|apple m/i.test(gov.gpu) : gpuMs < 7.5)) to = Math.min(2, at + 1);
    if (all.avg < 24) to = 0;
    const quality = order[to];
    gov.choose(quality);
    const f = (n, d = 0) => n.toFixed(d), z = ctx.sys.render?.size;
    const text = ["DEAD TIDE benchmark", `Graphics card: ${gov.gpu}`, `Measured at: ${was}, ${z ? `${z.w} x ${z.h}` : "unknown size"}${gpuMs >= 0 ? `, graphics card busy ${f(gpuMs, 1)} ms a frame` : ""}`, "", ...scenes.map((s) => `${s.name}: average ${f(s.avg)} FPS, lowest 1% ${f(s.low1)} FPS, worst frame ${f(s.worst, 1)} ms`), "", `Overall: average ${f(all.avg)} FPS, lowest 1% ${f(all.low1)} FPS, worst frame ${f(all.worst, 1)} ms`, `Best quality for this computer: ${quality}${S && ctx.settings.quality !== "auto" ? " (you have chosen " + ctx.settings.quality + " yourself, so that stays)" : ""}`].join("\n");
    r.onDone?.({ text, scenes, avg: all.avg, low1: all.low1, worst: all.worst, gpu: gov.gpu, quality });
  }
  return api;
}

// js/render/governor.js
var GOOD = 17.7;
var BAD = 18.8;
var VERY_BAD = 26;
var STEPS = 11;
function create(ctx) {
  const { bus, settings, state, renderer, flags } = ctx, gl = renderer?.getContext?.(), N = 90, ring = new Float32Array(N), sorted = new Float32Array(N);
  let gpu = "hidden by the browser";
  if (gl) {
    const x = gl.getExtension("WEBGL_debug_renderer_info");
    gpu = String(x && gl.getParameter(x.UNMASKED_RENDERER_WEBGL) || gl.getParameter(gl.RENDERER) || gpu).replace(/^ANGLE \((.*)\)$/, "$1");
  }
  const software = /swiftshader|llvmpipe|software|basic render/i.test(gpu), times = { avg: 0, p80: 0, cpu: 0, game: 0, gpuMs: -1 };
  function pick() {
    if (flags.touch || software) return "low";
    if (/rtx|radeon rx [5-9]\d{3}|rx [67]\d{3}|arc.{0,6}a[57]\d\d|apple m\d+ (pro|max|ultra)/i.test(gpu)) return "high";
    if (/uhd|hd graphics|mali|adreno|powervr|vega [3-8]\b/i.test(gpu)) return "low";
    return "medium";
  }
  const setLevel = (name) => {
    if (ctx.quality.name !== name) ctx.setQuality(name);
    else give(0);
  };
  const wanted = () => flags.q || (settings.quality === "auto" || !ctx.levels[settings.quality] ? settings.autoPick && ctx.levels[settings.autoPick] ? settings.autoPick : pick() : settings.quality);
  let step = 0;
  function give(n2) {
    step = Math.min(STEPS, Math.max(0, n2));
    const q = ctx.quality, b = ctx.levels[q.name];
    if (!b) return;
    q.scale = b.scale + (b.minScale - b.scale) * Math.min(1, step / 4);
    q.vol = Math.round(b.vol * (step >= 11 ? 0.5 : step >= 6 ? 0.62 : step >= 5 ? 0.8 : 1));
    const s = step >= 7 ? 0.5 : 1;
    q.beamMap = b.beamMap * s;
    q.flashMap = b.flashMap * s;
    q.moonMap = b.moonMap * s;
    q.rain = Math.round(b.rain * (step >= 10 ? 0.4 : step >= 8 ? 0.65 : 1));
    q.ssr = step >= 9 ? false : b.ssr;
  }
  let n = 0, i = 0, badFor = 0, goodFor = 0, calm = 3, wait = 12, sinceUp = 999, bottom = 0, slowRun = 0, t0 = 0, tRender = 0, hooked = false, pendingLevel = null;
  const clear = (s) => {
    n = i = 0;
    badFor = goodFor = 0;
    calm = s;
  };
  const ext = gl?.getExtension?.("EXT_disjoint_timer_query_webgl2") ?? null, qs = [];
  let qi = 0, open = false;
  if (ext) for (let k = 0; k < 4; k++) qs.push({ q: gl.createQuery(), busy: false });
  const gpuBegin = () => {
    if (!ext) return;
    const s = qs[qi];
    if (s.busy) {
      if (!gl.getQueryParameter(s.q, gl.QUERY_RESULT_AVAILABLE)) return;
      if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) {
        const ms = gl.getQueryParameter(s.q, gl.QUERY_RESULT) / 1e6;
        times.gpuMs = times.gpuMs < 0 ? ms : times.gpuMs + (ms - times.gpuMs) * 0.1;
      }
      s.busy = false;
    }
    gl.beginQuery(ext.TIME_ELAPSED_EXT, s.q);
    open = true;
  };
  const gpuEnd = () => {
    if (!open) return;
    gl.endQuery(ext.TIME_ELAPSED_EXT);
    open = false;
    qs[qi].busy = true;
    qi = (qi + 1) % 4;
  };
  const ease2 = (k, v) => {
    times[k] = times[k] ? times[k] + (v - times[k]) * 0.08 : v;
  };
  function early() {
    hooked = false;
    t0 = performance.now();
  }
  function afterRender() {
    gpuEnd();
    if (t0) {
      const now = performance.now();
      ease2("game", tRender - t0);
      ease2("cpu", now - t0);
    }
  }
  function judge(ms) {
    if (ms <= 0) return;
    if (ms >= 99) {
      if (++slowRun < 12) return;
    } else slowRun = 0;
    if (calm > 0) {
      calm -= ms / 1e3;
      return;
    }
    ring[i] = ms;
    i = (i + 1) % N;
    n = Math.min(N, n + 1);
    sinceUp += ms / 1e3;
    if (n < 30 || i % 15) return;
    sorted.set(ring);
    const m = n < N ? sorted.subarray(0, n) : sorted;
    m.sort();
    let s = 0;
    for (let k = 0; k < m.length; k++) s += m[k];
    times.avg = s / m.length;
    times.p80 = m[Math.floor(m.length * 0.8)];
    const screen50 = times.p80 > 19.4 && times.p80 < 20.7 && times.p80 - m[Math.floor(m.length * 0.2)] < 0.6;
    const g2 = times.gpuMs, bad = times.p80 > BAD && !screen50 || g2 > 16.2, cpuBound = g2 >= 0 && g2 < 8 && times.p80 > BAD, good = (times.p80 < GOOD || screen50) && (g2 < 0 || g2 < 11.5), sec = times.avg * 15 / 1e3;
    badFor = bad ? badFor + 1 : 0;
    goodFor = good ? goodFor + sec : 0;
    if (badFor >= 2 && !(cpuBound && step >= 4)) {
      if (step < STEPS) {
        if (sinceUp < 8) wait = Math.min(240, wait * 2);
        give(step + (times.p80 > VERY_BAD ? 2 : 1));
        clear(0.8);
      } else if (times.p80 > 22) {
        bottom += sec * 2;
        if (bottom > 8 && settings.quality === "auto" && !flags.q && ctx.quality.name !== "low") pendingLevel = ctx.quality.name === "high" ? "medium" : "low";
        clear(0.5);
      }
    } else if (goodFor >= wait && step > 0) {
      give(step - 1);
      sinceUp = 0;
      clear(0.8);
    }
  }
  const quiet = () => state.mode !== "night" || state.paused || times.p80 > 33;
  const bench = createBench(ctx, { give, pick, gpu, times, hold(v) {
    held = v;
    clear(1);
  }, choose(name) {
    settings.change("autoPick", name);
    if (settings.quality === "auto" && !flags.q) setLevel(name);
  } });
  let held = false, wrapped = false;
  bus.on("quality", () => {
    give(0);
    bottom = 0;
    clear(3);
  });
  bus.on("night:start", () => clear(3));
  bus.on("ready", () => clear(3));
  bus.on("settings", ({ key }) => {
    if (key === "quality") setLevel(wanted());
  });
  if (!flags.q && wanted() !== ctx.quality.name) ctx.setQuality(wanted());
  return {
    gpu,
    times,
    steps: STEPS,
    pick,
    give,
    judge,
    get step() {
      return step;
    },
    get waitNow() {
      return wait;
    },
    get pendingLevel() {
      return pendingLevel;
    },
    benchmark: (o) => bench.start(o),
    get benchmarking() {
      return bench.running;
    },
    update(dt) {
      bench.update(dt);
      if (flags.nodraw || flags.manual) return;
      if (!held && !state.paused && document.visibilityState === "visible") judge((ctx.rawDt || 0) * 1e3);
      if (pendingLevel && !held && quiet()) {
        const l = pendingLevel;
        pendingLevel = null;
        setLevel(l);
      }
      if (!wrapped && ctx.sys.render?.render) {
        const r = ctx.sys.render, f = r.render;
        wrapped = true;
        r.render = (d) => {
          tRender = performance.now();
          f(d);
          afterRender();
        };
      }
      if (!hooked) {
        hooked = true;
        requestAnimationFrame(early);
      }
      gpuBegin();
    }
  };
}
export {
  STEPS,
  create as default
};
