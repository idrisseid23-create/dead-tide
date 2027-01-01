import {
  SEA,
  T0,
  waveTime
} from "../core/part-UD7KPWSJ.js";
import {
  LOW_TIDE
} from "../core/part-QM752ERP.js";
import "../core/part-M3WFDSJA.js";

// js/game/tide.js
var LOW = -1.7;
var HOUR = 72;
var FALL_S = 42;
var RISE_S = 26;
var DRAW = 15;
var sm = (v) => {
  v = Math.min(1, Math.max(0, v));
  return v * v * (3 - 2 * v);
};
function create(ctx) {
  const T = ctx.state.tide;
  let phase = "high", wait = 60, told = false;
  const api = {
    get nextBig() {
      return SEA.bigN > 0 ? waveTime(SEA.bigN) : Infinity;
    },
    big(seconds = 20, size = 2.1) {
      SEA.bigN = Math.max(2, Math.round((ctx.time.now + Math.max(seconds, 10)) / T0));
      SEA.bigAmp = size;
      told = false;
      return waveTime(SEA.bigN) - ctx.time.now;
    },
    reset() {
      phase = "high";
      T.level = 0;
      T.low = T.whistle = false;
      T.pull = 0;
      SEA.bigN = -99;
      wait = 60 + ctx.rng() * 80;
      SEA.pull = 0;
      SEA.level = 0;
    },
    fixed(dt) {
      const now = ctx.time.now, h = ctx.state.clock.h, w = LOW_TIDE[ctx.state.run.night], surge = Math.max(0, ctx.state.weather.storm - 0.2) * 0.25;
      let low = 0, ph = "high";
      if (w && ctx.state.clock.running) {
        const a = (h - w[0]) * HOUR, b = (w[1] - h) * HOUR;
        low = w[0] === 0 ? 1 : sm((a + FALL_S) / FALL_S);
        if (b < 0) low = Math.min(low, 1 - sm(-b / RISE_S));
        ph = b < -RISE_S || a < -FALL_S ? "high" : b < 0 ? "rising" : a < -4 && w[0] > 0 ? "falling" : b < 20 ? "whistle" : "low";
      }
      if (ph !== phase) {
        if (ph === "low") ctx.bus.emit("tide:low");
        else if (ph === "whistle") {
          ctx.bus.emit("tide:whistle");
          ctx.sys.audio?.play?.("tide_whistle", { pos: PIPE, gain: 1 });
        } else if (ph === "high" && phase !== "falling") ctx.bus.emit("tide:high");
        phase = ph;
        T.low = ph === "low" || ph === "whistle";
        T.whistle = ph === "whistle" || ph === "rising";
      }
      T.level += (low * LOW + (1 - low) * surge - T.level) * Math.min(1, dt * 1.5);
      SEA.level = T.level;
      if (ctx.state.clock.running && SEA.bigN < 0) {
        wait -= dt * (ctx.state.weather.waveH > 1.4 ? 1 : 0.35);
        if (wait <= 0) {
          wait = 110 + ctx.rng() * 130;
          api.big(22, 1.9 + ctx.rng() * 0.3);
        }
      }
      if (SEA.bigN > 0) {
        const left = waveTime(SEA.bigN) - now;
        if (left < DRAW && !told) {
          told = true;
          ctx.bus.emit("sea:big", { in: left });
        }
        T.pull = left > 0 ? sm((DRAW - left) / (DRAW - 3)) * (1 - sm((1.2 - left) / 1.6)) : T.pull * Math.exp(-dt * 4);
        if (left < -16) {
          SEA.bigN = -99;
          T.pull = 0;
        }
      } else T.pull = 0;
      if (T.level < -0.8) T.pull *= 0.35;
      SEA.pull = T.pull;
    }
  };
  return api;
}
var PIPE = { x: -6, y: 1.6, z: 33 };
export {
  LOW,
  create as default
};
