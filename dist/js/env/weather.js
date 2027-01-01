import "../core/part-M3WFDSJA.js";

// js/env/weather.js
var STATES = {
  //      wind cloud rain fog fogTop temp press storm hail
  calm: [1.2, 0.3, 0, 0.02, 6, 6, 1022, 0, 0],
  clear: [4, 0.12, 0, 0, 6, 3.5, 1027, 0, 0],
  mist: [1.6, 0.5, 0, 0.2, 5, 5, 1018, 0, 0],
  fog: [2.2, 0.8, 0, 1, 48, 5, 1015, 0, 0],
  drizzle: [6, 0.85, 0.18, 0.1, 40, 7, 1006, 0, 0],
  rain: [10, 0.95, 0.5, 0.1, 60, 6.5, 999, 0.05, 0],
  downpour: [11.5, 1, 1, 0.2, 60, 6, 995, 0.15, 0],
  hail: [14, 1, 0.22, 0.1, 60, 2, 993, 0.3, 1],
  gale: [18, 0.75, 0.32, 0.05, 60, 5, 984, 0.15, 0],
  storm: [24, 1, 0.95, 0.13, 80, 4, 971, 1, 0],
  eye: [0.5, 0.06, 0, 0, 6, 7.5, 957, 0, 0]
};
var KEYS = ["wind", "cloud", "rain", "fog", "fogTop", "temp", "pressure", "storm", "hail"];
var NK = KEYS.length;
var RISE = { dir: [0, 0.35], temp: [0.08, 0.45], gust: [0.25, 0.5], wind: [0.25, 0.75], cloud: [0, 0.5], rain: [0.5, 0.85], hail: [0.55, 0.9], storm: [0.6, 1], fog: [0.3, 0.9], fogTop: [0, 0.5], pressure: [0, 1] };
var FALL = { dir: [0.3, 1], temp: [0.4, 1], gust: [0.3, 0.6], wind: [0.25, 0.8], cloud: [0.3, 1], rain: [0, 0.3], hail: [0, 0.2], storm: [0.05, 0.4], fog: [0.3, 0.9], fogTop: [0.9, 1], pressure: [0, 1] };
var NIGHTS = {
  1: [[0, "clear", 0], [2.6, "calm", 60], [4.6, "mist", 50], [6.2, "calm", 50], [8.2, "clear", 60]],
  2: [[0, "fog", 0], [4.2, "mist", 40], [5.1, "fog", 45], [9.55, "mist", 30]],
  3: [[0, "rain", 0], [0.3, "storm", 60], [4, "eye", 16], [6.9, "storm", 20], [9.2, "rain", 40], [9.65, "calm", 30]],
  4: [[0, "clear", 0], [2.3, "calm", 45], [5.2, "drizzle", 60], [7.2, "gale", 70], [9, "mist", 50]],
  5: [[0, "calm", 0], [1.4, "mist", 50], [3, "gale", 80], [5.6, "storm", 70], [8.8, "eye", 15]]
};
var DIRS = { 1: 0.75, 2: 1.2, 3: 0.55, 4: 1.9, 5: 5.9 };
var THICK = [0.45, 0.9];
var TAU = Math.PI * 2;
var clamp = (v, a, b) => Math.min(b, Math.max(a, v));
var ease = (r, p) => {
  const t = clamp((p - r[0]) / (r[1] - r[0]), 0, 1);
  return t * t * (3 - 2 * t);
};
function create(ctx) {
  const W = ctx.state.weather, from = new Float64Array(NK), to = new Float64Array(NK), cur = new Float64Array(NK);
  let p = 1, secs = 1, rising = true, dir0 = 0.75, dir1 = 0.75, auto = true, night = 1, hushT = 0, hushK = 1, lie = 90, front = 0, cell = 0, nextStrike = 5, lastTower = -999, lastStrike = -9, against = false, fx = 0, fz = 0, bear = 4;
  const jit = new Float64Array(16), done = new Uint8Array(16), thunder = Array.from({ length: 12 }, () => ({ at: 0, dist: 0, bearing: 0, on: false }));
  Object.assign(W, { now: W.wind, vx: 0, vz: 0, vis: 4e3, fogX: 0, fogZ: 0 });
  function go(name, seconds) {
    const s = STATES[name];
    if (!s) return console.warn("[weather] no state", name);
    for (let i = 0; i < NK; i++) {
      from[i] = cur[i];
      to[i] = s[i];
    }
    rising = to[7] >= from[7] && to[0] >= from[0] - 0.5;
    W.name = name;
    secs = Math.max(0.01, seconds);
    p = 0;
    dir0 = W.windDir;
    const veer = to[7] > 0.5 ? 0.9 : to[7] < from[7] - 0.4 ? 0.6 : 0.25;
    dir1 = (DIRS[night] ?? 0.75) + (ctx.rng() - 0.5) * veer * 2 + (to[7] > 0.5 ? -0.5 : 0);
    dir1 = dir0 + ((dir1 - dir0 + Math.PI) % TAU + TAU) % TAU - Math.PI;
    if (to[7] > 0.5 && from[7] < 0.3) {
      cell = 0;
      bear = dir1 + Math.PI + (ctx.rng() - 0.5) * 0.8;
    }
    if (seconds <= 0) {
      p = 1;
      for (let i = 0; i < NK; i++) cur[i] = to[i];
      W.windDir = dir1;
      W.wet = Math.max(to[2] * 1.2, to[3] * 0.5, 0.3);
      write(0);
      ctx.bus.emit("weather:jump", { name });
    }
  }
  function write(dt) {
    const t = ctx.time.now;
    W.cloud = cur[1];
    W.rain = cur[2];
    W.fogTop = cur[4];
    W.temp = cur[5];
    W.pressure = cur[6];
    W.storm = cur[7];
    W.hail = cur[8];
    const a = 0.5 + 0.5 * Math.sin(t * 0.23 + 1.3 * Math.sin(t * 0.071)), b = 0.5 + 0.5 * Math.sin(t * 0.71 + 2.1 * Math.sin(t * 0.19)), c = 0.5 + 0.5 * Math.sin(t * 2.3 + 3 * Math.sin(t * 0.37));
    const rough = clamp(cur[0] / 14, 0.15, 1);
    W.gust = clamp((a * 0.5 + b * 0.35 + c * 0.15) ** 1.6 * rough + front, 0, 1);
    hushT = Math.max(0, hushT - dt);
    hushK += ((hushT > 0 ? 0.03 : 1) - hushK) * Math.min(1, dt * (hushT > 0 ? 3.5 : 0.5));
    W.wind = cur[0] * hushK;
    W.now = W.wind * (0.72 + 0.62 * W.gust);
    if (hushT > 0) W.gust *= hushK;
    const d = W.windDir + Math.sin(t * 0.11) * 0.09 + Math.sin(t * 0.47) * 0.05 * W.gust;
    W.vx = Math.sin(d) * W.now;
    W.vz = -Math.cos(d) * W.now;
    const patch = 1 - 0.22 * (0.5 + 0.5 * Math.sin(t * 0.05 + 2 * Math.sin(t * 0.017))) * ease(THICK, cur[3]);
    W.fog = cur[3] * patch;
    W.vis = 1 / (1 / 4500 + W.fog * W.fog / 20 + W.fog / 260 + W.rain / 700);
    const s = against && cur[0] < 5 ? -0.7 : 0.6;
    fx += W.vx * s * dt;
    fz += W.vz * s * dt;
    W.fogX = fx;
    W.fogZ = fz;
    const wet = clamp(W.rain * 1.6 + W.fog * 0.45 + W.hail * 0.3 + 0.22, 0, 1);
    W.wet += (wet - W.wet) * (1 - Math.exp(-dt / (wet > W.wet ? 12 : 140)));
  }
  function strike(dist, bearing, o) {
    if (dist < 7 && Math.abs(bearing) > 7) {
      const d = bearing;
      bearing = dist;
      dist = d;
    }
    const e = { dist, bearing, tower: !!o?.tower, power: !!o?.power };
    lastStrike = ctx.time.now;
    if (e.tower) lastTower = lastStrike;
    for (const h of thunder) if (!h.on) {
      h.on = true;
      h.at = ctx.time.now + dist / 343;
      h.dist = dist;
      h.bearing = bearing;
      break;
    }
    ctx.bus.emit("lightning", e);
  }
  function storm(dt) {
    const s = W.storm;
    for (const h of thunder) if (h.on && ctx.time.now >= h.at) {
      h.on = false;
      ctx.bus.emit("thunder", { dist: h.dist, bearing: h.bearing });
    }
    if (s < 0.1) return;
    cell += dt * TAU / 260;
    const D = 350 + 7500 * (0.5 + 0.5 * Math.cos(cell));
    nextStrike -= dt * (0.3 + s) * (D < 2500 ? 1.7 : 1);
    if (nextStrike > 0 || ctx.time.now - lastStrike < 1.3) return;
    nextStrike = 4 + ctx.rng() * 15;
    const dist = D * (0.35 + ctx.rng() * 1.1), b = bear + Math.sin(cell * 0.5) * 2.4 + (ctx.rng() - 0.5) * 1.1;
    if (D < 1100 && s > 0.7 && ctx.time.now - lastTower > 240 && ctx.rng() < 0.1) strike(0, b, { tower: true, power: true });
    else strike(Math.max(90, dist), b);
  }
  return {
    names: Object.keys(STATES),
    set(name, seconds = 45) {
      auto = false;
      go(name, seconds);
    },
    strike,
    auto(on) {
      auto = on;
    },
    get isAuto() {
      return auto;
    },
    hush(seconds = 7) {
      hushT = seconds;
      ctx.bus.emit("weather:hush", { seconds });
    },
    // all the wind stops at once: something is near
    init() {
      this.reset();
    },
    reset() {
      night = clamp(ctx.state.run.night | 0, 1, 5);
      auto = true;
      done.fill(0);
      hushT = 0;
      hushK = 1;
      front = 0;
      cell = 0;
      lie = 120 + ctx.rng() * 200;
      against = (night === 2 || night === 4 || night === 1) && ctx.rng() < 0.5;
      lastTower = ctx.time.now - 150;
      for (const h of thunder) h.on = false;
      for (let i = 0; i < jit.length; i++) jit[i] = i ? (ctx.rng() - 0.5) * 0.5 : 0;
      W.windDir = DIRS[night];
      const n = NIGHTS[night];
      let k = 0;
      for (let i = 0; i < n.length; i++) if (ctx.state.clock.h >= n[i][0]) {
        k = i;
        done[i] = 1;
      }
      go(n[k][1], 0);
    },
    fixed(dt) {
      if (auto && ctx.state.clock.running) {
        const n = NIGHTS[night], h = ctx.state.clock.h;
        for (let i = 1; i < n.length; i++) if (!done[i] && h >= n[i][0] + (night === 3 ? jit[i] * 0.1 : jit[i])) {
          done[i] = 1;
          go(n[i][1], n[i][2]);
        }
      }
      if (p < 1) {
        p = Math.min(1, p + dt / secs);
        const R = rising ? RISE : FALL;
        for (let i = 0; i < NK; i++) cur[i] = from[i] + (to[i] - from[i]) * ease(R[KEYS[i]], p);
        W.windDir = dir0 + (dir1 - dir0) * ease(R.dir, p);
        front = rising && to[0] > 12 ? Math.max(0, Math.sin(Math.PI * clamp((p - 0.25) / 0.25, 0, 1))) * 0.8 : front * 0.99;
      } else front *= 0.99;
      if (night > 1 && ctx.state.clock.running && W.wind > 4) {
        lie -= dt;
        if (lie <= 0) {
          lie = 200 + ctx.rng() * 260;
          this.hush(5 + ctx.rng() * 5);
        }
      }
      write(dt);
      storm(dt);
    }
  };
}
export {
  STATES,
  create as default
};
