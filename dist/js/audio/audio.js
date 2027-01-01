import "../core/part-M3WFDSJA.js";

// js/audio/audio-life.js
function createLife(ctx, audio, rnd) {
  const { state, bus, THREE } = ctx, v = new THREE.Vector3(), play = (n, o) => audio.play(n, o);
  let was = 0, up = false, beat = 0, gullT = 14, gull = null, drag = null, dragV = 0, quiet = 0, lastKnock = -9;
  const close = (o, d) => Math.hypot(o.x - state.player.x, o.z - state.player.z) < d && Math.abs(o.y - state.player.y) < 4;
  function coming() {
    const done = audio.loudDone;
    if (!done("sting_grab") && state.bodies) {
      for (const b of state.bodies) if (b.kind === "grabber" && !b.quiet && !b.held && b.phase !== "lost" && close(b, 3.2)) return true;
    }
    if (state.enemies) {
      for (const e of state.enemies) if (e.type === "diver" && !done("sting_diver") && e.state === "hunt" && close(e, 9) || e.state === "sill" && !done("glass_break")) return true;
    }
    return false;
  }
  const api = {
    breath: 0,
    still() {
      gull?.stop?.(0.25);
      gull = null;
      gullT = Math.max(gullT, 16 + rnd() * 20);
    },
    // the gulls are always the first to go
    reset() {
      api.still();
      drag?.stop?.(0.1);
      drag = null;
      dragV = 0;
      api.breath = 0;
      beat = 0;
    },
    fixed(dt) {
      const P = state.player, W = state.weather, night = state.mode === "night";
      quiet = Math.max(0, quiet - dt);
      if (night && coming()) audio.hush(audio.hushed() ? 2.5 : 9);
      const fear = Math.max(0, P.fear - 55) / 90, hurt = P.hp < 45 ? 0.35 + (45 - P.hp) / 75 : 0, cold = P.cold > 70 ? (P.cold - 70) / 75 : 0, spent = Math.max(0, 0.62 - P.stamina) * 1.5, want = night && P.hp > 0 && !(P.inWater > 1.3) ? Math.min(1, Math.max(fear, hurt, cold, spent)) : 0;
      api.breath += (want - api.breath) * Math.min(1, dt * (want > api.breath ? 2.5 : 0.35));
      const h = night && P.hp > 0 ? Math.max(P.hp < 35 ? (35 - P.hp) / 40 + 0.25 : 0, P.caught > 0 ? 0.7 : 0) : 0;
      beat -= dt;
      if (h > 0 && beat <= 0) {
        beat = 0.95 - 0.35 * h;
        play("heart", { gain: 0.2 + 0.45 * h });
      }
      gullT -= dt;
      if (gullT <= 0) {
        gullT = 24 + rnd() * 46;
        if ((night || state.mode === "title") && W.storm < 0.45 && W.rain < 0.35 && W.fog < 0.6 && !audio.hushed()) {
          const a = rnd() * 6.28, r = 24 + rnd() * 50;
          gull = play("gull", { pos: v.set(Math.cos(a) * r, 16 + rnd() * 20, Math.sin(a) * r), gain: 0.5, ref: 12 });
        }
      }
      const go = night && (P.carry === "body" || P.carry === "drum") && P.moving ? Math.min(1, Math.hypot(ctx.sys.player?.vel?.x || 0, ctx.sys.player?.vel?.z || 0) / 1.4) : 0;
      dragV += (go - dragV) * Math.min(1, dt * 6);
      if (dragV > 0.05 && !drag) {
        drag = play("drag_sand", { gain: 0, loop: true });
      }
      if (drag) {
        drag.gain = dragV * 0.5;
        drag.rate = (P.surface === "sand" || P.surface === "shell" ? 0.95 : 1.3) + 0.1 * dragV;
        if (dragV < 0.03) {
          drag.stop(0.2);
          drag = null;
        }
      }
    },
    update() {
      const b = ctx.sys.player?.view?.breath ?? 0, d = b - was;
      was = b;
      if (!d) return;
      const rising = d > 0;
      if (rising === up) return;
      up = rising;
      const k = api.breath;
      if (k < 0.08 || state.mode !== "night") return;
      play(rising ? "puff_in" : "puff_out", { gain: (rising ? 0.16 : 0.22) + 0.62 * k, rate: 0.9 + 0.12 * k + rnd() * 0.06 });
    }
  };
  bus.on("prop:hit", ({ h, speed }) => {
    const t = ctx.time.now;
    if (t - lastKnock < 0.07) return;
    lastKnock = t;
    const S = h.opts?.surface || h.opts?.sound || "", metal = /metal|iron|can|tin|brass/.test(S + (h.obj?.name || ""));
    play(metal ? "can" : "wood_knock", { pos: h.pos, gain: Math.min(0.8, 0.12 + speed * 0.09), rate: h.mass > 20 ? 0.7 : h.mass < 1.5 ? 1.5 : 1 });
  });
  bus.on("door:slam", (r) => {
    if ((r?.speed ?? r?.hit ?? 1) < 0.8 || quiet > 0) return;
    quiet = 0.6;
    play("door_close", { pos: v.set(0, ctx.map.TOP + 1, 3.9), gain: Math.min(1, 0.35 + (r?.speed ?? 1) * 0.15) });
  });
  bus.on("player:land", (e) => {
    if (e.v > 4.5) play("body_drop", { gain: Math.min(0.5, e.v * 0.05), rate: 1.2 });
  });
  bus.on("player:exhausted", () => play("gasp", { gain: 0.35, rate: 0.9 }));
  return api;
}

// js/audio/music.js
function createMusic(ctx, audio) {
  const { state, bus } = ctx;
  let wait = 7, playing = null, guest = false, full = false, tangleT = 16;
  const at = new ctx.THREE.Vector3();
  const stop = (f = 2) => {
    playing?.stop?.(f);
    playing = null;
  }, say = (id, o) => ctx.sys.voice?.say?.(id, o);
  bus.on("crowe:guest", () => {
    guest = true;
  });
  bus.on("run:new", () => {
    guest = full = false;
  });
  return {
    reset() {
      stop(1.2);
      wait = 7;
      tangleT = 16;
      full = false;
      guest = false;
    },
    fixed(dt) {
      const M = state.mode;
      if (M === "title") {
        wait -= dt;
        if (wait <= 0) {
          wait = 70;
          playing = audio.play("tune", { gain: 0.3 });
        }
        return;
      }
      if (playing && !full && M !== "title") {
        stop(2.5);
        wait = 7;
      }
      if (M === "ending") {
        if (guest && !full) {
          full = true;
          playing = audio.play("tune_full", { gain: 0.7 });
        }
        return;
      }
      if (M !== "night") return;
      const f = state.run.flags, V = ctx.sys.voice, E = state.enemies;
      if (state.run.night === 3) {
        if (!f.hummed && state.clock.h > 2.3 && state.clock.h < 6.6 && !V?.busy && !state.paused && state.player.caught <= 0 && !E.some(quietly)) {
          f.hummed = true;
          say("june.hum", { wait: 2 });
        }
        let t = null;
        for (let i = 0; i < E.length; i++) if (E[i].type === "tangle" && !E[i].gone && E[i].state !== "over") t = E[i];
        if (t && (tangleT -= dt) <= 0) {
          tangleT = 26;
          say("tangle.hum", { over: true, pos: at.set(t.x, t.y + 1, t.z), gain: 0.8 });
        }
      }
    },
    update() {
    }
  };
  function quietly(e) {
    return !e.gone && e.type !== "hermit" && e.state !== "hide";
  }
}

// js/audio/audio.js
var BUSES = ["fx", "amb", "voice", "scare", "ui"];
var ALIAS = { footstep: "step_rock", door_knock: "knock_door", knock: "knock_door", knock_floor: "knock_cellar", cellar_knock: "knock_cellar", bell: "bell_beach", beach_bell: "bell_beach", splash: "splash_small", fuel_pour: "pour", pour_fuel: "pour", starter: "starter", starter_pull: "starter", generator_start: "gen_start", gen_stop: "gen_die", generator_die: "gen_die", foghorn: "horn_fog", fog_horn: "horn_fog", ship_horn: "horn_ship", echo: "horn_echo", horn_fake: "horn_wrong", thunder: "thunder_far", bulb_pop: "bulb_break", bulb_burst: "bulb_break", bulb_change: "bulb_screw", glass_clean: "wipe", clean_glass: "wipe", write: "pen", page: "page", shop_buy: "coin", cash: "coin", money: "coin", hit: "hit_wet", body_hit: "hit_wet", swing: "swing", gun: "shotgun", drag: "drag_sand", body_drag: "drag_sand", climber_click: "climb", climb_click: "climb", climber: "dead_moan", gull: "gull", flashlight: "click", lever: "switch", lock: "switch", unlock: "switch", wheel: "winch", padlock: "chain", sheets: "sheet", eat: "can", heartbeat: "heart", whale: "deep_breath", oars: "oar", hurt: "gasp", lamp_switch: "lamp_on", tide_whistle: "whistle", water_under: "bubbles", hit_body: "body_drop", drag_start: "cloth", door_front: "door_open", sheets_up: "sheet" };
var REF = { whistle: 14, wave_burst: 12, wave_big: 24, bell_hand: 5, fall_sea: 8, bell_beach: 9, horn_ship: 26, tower_groan: 20, crowd_panic: 5, door_iron: 4, hammer: 3.5, splash_big: 5 };
var LOUD = { sting_grab: 1, sting_diver: 1, glass_break: 1 };
function create(ctx) {
  const { state, bus, settings, THREE } = ctx, off = !!ctx.flags.nodraw && !ctx.flags.hear;
  let ac = null, master, lim, ambLP, idx = {}, count = {}, bufs = {}, bus_ = {}, irs = {}, curIR = null, hushT = 0, hushAge = 0, hushLen = 0, duckT = 0, ready = false, life = null, music = null;
  const H = { gull: 1, wind: 1, hum: 1 }, log = [];
  const last = {}, live = [], ambs = /* @__PURE__ */ new Map(), unknown = /* @__PURE__ */ new Set(), heard = {}, L = { p: new THREE.Vector3(), f: new THREE.Vector3(), u: new THREE.Vector3() }, tmp = new THREE.Vector3();
  const dummy = () => ({ stop() {
  }, set gain(v) {
  }, get gain() {
    return 0;
  }, set rate(v) {
  }, set pos(v) {
  }, dead: true });
  const mulberry = ctx.rng;
  let soundSeed = 7;
  const rnd = () => (soundSeed = soundSeed * 16807 % 2147483647) / 2147483647;
  function start() {
    if (ac || off) return;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
    } catch {
      ac = null;
      return;
    }
    master = ac.createGain();
    lim = ac.createDynamicsCompressor();
    lim.threshold.value = -8;
    lim.ratio.value = 12;
    lim.attack.value = 2e-3;
    lim.release.value = 0.18;
    lim.knee.value = 6;
    master.connect(lim).connect(ac.destination);
    ambLP = ac.createBiquadFilter();
    ambLP.type = "lowpass";
    ambLP.frequency.value = 18e3;
    ambLP.connect(master);
    for (const b of BUSES) {
      bus_[b] = ac.createGain();
      bus_[b].connect(b === "amb" ? ambLP : master);
    }
    for (const [k, d, cut, g] of [["stone", 1.5, 2600, 0.32], ["cellar", 2.6, 1100, 0.5], ["wood", 0.5, 4200, 0.2], ["small", 0.7, 3200, 0.24], ["outside", 0.9, 900, 0.05]]) {
      const n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(2, n, ac.sampleRate);
      for (let c = 0; c < 2; c++) {
        const a = b.getChannelData(c);
        let y = 0;
        const k1 = 1 - Math.exp(-6.283 * cut / ac.sampleRate);
        for (let i = 0; i < n; i++) {
          y += (rnd() * 2 - 1 - y) * k1;
          a[i] = y * Math.exp(-6.9 * i / n) * (i < 200 ? i / 200 : 1);
        }
      }
      const cv = ac.createConvolver();
      cv.buffer = b;
      const o = ac.createGain();
      o.gain.value = g;
      cv.connect(o);
      irs[k] = { cv, o, on: false };
    }
    volumes();
  }
  const volumes = () => {
    if (!ac) return;
    master.gain.value = settings.master;
    bus_.voice.gain.value = settings.voice * 1.05;
    bus_.scare.gain.value = settings.scareVol;
    bus_.fx.gain.value = 0.9;
    bus_.ui.gain.value = 0.5;
  };
  function room(k) {
    if (!ac || curIR === k) return;
    const a = irs[curIR], b = irs[k];
    if (a) {
      bus_.fx.disconnect(a.cv);
      bus_.voice.disconnect(a.cv);
      const o = a.o;
      setTimeout(() => {
        if (curIR !== a.k) try {
          o.disconnect();
        } catch {
        }
      }, 3e3);
    }
    bus_.fx.connect(b.cv);
    bus_.voice.connect(b.cv);
    b.o.connect(master);
    b.k = k;
    curIR = k;
  }
  const resolve = (n) => {
    if (idx[n]) return n;
    let c = count[n];
    if (!c && ALIAS[n]) {
      n = ALIAS[n];
      if (idx[n]) return n;
      c = count[n];
    }
    if (!c) {
      const b = n.replace(/\d+$/, "");
      if (idx[b]) return b;
      if (count[b]) {
        n = b;
        c = count[b];
      } else return null;
    }
    let k = 1 + Math.floor(rnd() * c);
    if (k === last[n] && c > 1) k = k % c + 1;
    last[n] = k;
    return n + k;
  };
  const IN = (r) => r && r !== "outside";
  function muffle(pos) {
    const here = state.player.room, there = ctx.sys.tower?.roomAt?.(pos) ?? "outside";
    if (here === there) return 2e4;
    if (IN(here) && IN(there)) {
      const dy = Math.abs(pos.y - L.p.y);
      return dy < 5.5 ? 2600 : dy < 9 ? 1100 : 500;
    }
    if (here === "lamp" || there === "lamp") return 2600;
    return state.door.open > 0.3 && (here === "kitchen" || there === "kitchen") ? 5e3 : 650;
  }
  function spawn(buffer, off_, dur, loop, o) {
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const g = ac.createGain(), v = { src, g, want: o.gain ?? 1, p: null, pn: null, lp: null, until: 0, dead: false };
    src.playbackRate.value = o.rate ?? 1;
    if (loop) {
      src.loop = true;
      src.loopStart = off_;
      src.loopEnd = off_ + dur;
    }
    src.connect(g);
    g.gain.value = v.want;
    let out = g, delay = o.delay || 0;
    const b = bus_[o.bus || "fx"] || bus_.fx;
    if (o.pos) {
      v.p = new THREE.Vector3().copy(o.pos);
      const pn = v.pn = ac.createPanner();
      pn.panningModel = "HRTF";
      pn.distanceModel = "inverse";
      pn.refDistance = o.ref ?? 3;
      pn.rolloffFactor = o.roll ?? 1.1;
      pn.maxDistance = 4e3;
      pn.positionX.value = v.p.x;
      pn.positionY.value = v.p.y;
      pn.positionZ.value = v.p.z;
      const lp = v.lp = ac.createBiquadFilter();
      lp.type = "lowpass";
      const d = v.p.distanceTo(L.p);
      lp.frequency.value = Math.min(muffle(v.p), 22e3 / (1 + d / 90));
      g.connect(lp);
      lp.connect(pn);
      out = pn;
      if (!loop && d > 15) delay += d / 343;
    }
    out.connect(b);
    const t = ac.currentTime + delay;
    if (loop) src.start(t, off_ + rnd() * dur * 0.9);
    else {
      src.start(t, off_, dur);
    }
    v.end = loop ? 1e9 : t + dur / (o.rate ?? 1) + 0.05;
    src.onended = () => {
      v.dead = true;
      try {
        out.disconnect();
        g.disconnect();
      } catch {
      }
    };
    live.push(v);
    if (live.length > 48) {
      const k = live.findIndex((x) => !x.src.loop);
      if (k >= 0) {
        try {
          live[k].src.stop();
        } catch {
        }
        live.splice(k, 1);
      }
    }
    return {
      stop(f = 0.08) {
        if (v.dead) return;
        v.dead = true;
        const n = ac.currentTime;
        g.gain.cancelScheduledValues(n);
        g.gain.setValueAtTime(g.gain.value, n);
        g.gain.linearRampToValueAtTime(0, n + f);
        try {
          src.stop(n + f + 0.02);
        } catch {
        }
      },
      get gain() {
        return v.want;
      },
      set gain(x) {
        v.want = x;
        g.gain.setTargetAtTime(x, ac.currentTime, 0.05);
      },
      set rate(x) {
        src.playbackRate.setTargetAtTime(x, ac.currentTime, 0.05);
      },
      set pos(p) {
        v.p?.copy(p);
      },
      get dead() {
        return v.dead;
      }
    };
  }
  const api = {
    loudDone: (b) => !!(heard[b] || state.run.loud?.[b]),
    unknown,
    beds: H,
    log,
    get layers() {
      const o = {};
      for (const [k, h] of ambs) o[k] = h.gain;
      for (const k in loops) o[k] = loops[k].gain;
      return o;
    },
    get context() {
      return ac;
    },
    get buses() {
      return bus_;
    },
    resolve,
    async init() {
      idx = await ctx.assets.json("assets/audio/fx/fx.json") || {};
      const files = /* @__PURE__ */ new Set();
      for (const k in idx) {
        files.add(idx[k][0]);
        const m = k.match(/^(.*?)(\d+)$/);
        if (m) count[m[1]] = Math.max(count[m[1]] || 0, +m[2]);
      }
      start();
      if (!ac) return;
      const load = (g) => ctx.assets.track(fetch(`assets/audio/fx/${g}.mp3`).then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b)).then((b) => {
        bufs[g] = b;
      }).catch((e) => {
        ctx.assets.missing.push("sound " + g);
      }));
      await Promise.all([...files].map(load));
      ready = true;
      const wake = () => {
        if (ac.state !== "running") ac.resume().catch(() => {
        });
      };
      for (const e of ["pointerdown", "keydown", "touchend"]) addEventListener(e, wake, { passive: true });
      wake();
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) ac.suspend().catch(() => {
        });
        else wake();
      });
    },
    play(name, o = {}) {
      const n = resolve(name);
      if (!n) {
        if (!unknown.has(name)) {
          unknown.add(name);
          console.warn("[audio] no sound called", name);
        }
        return dummy();
      }
      if (o.bus === "scare") {
        const b = n.replace(/\d+$/, "");
        if (LOUD[b] && !api.loudDone(b)) (state.run.loud ||= {})[b] = heard[b] = 1;
        else o = { ...o, bus: "fx", gain: (o.gain ?? 1) * 0.4 };
      }
      if (ctx.flags.debug && log.length < 2e4) log.push({ t: +ctx.time.now.toFixed(2), n, g: o.gain ?? 1, b: o.bus || "fx" });
      const [f, s, d, lo] = idx[n];
      if (!ready || !bufs[f]) return dummy();
      if (o.pos && o.ref === void 0) {
        const q = REF[n.replace(/\d+$/, "")];
        if (q) o = { ...o, ref: q };
      }
      const vary = o.rate ?? (/^(step|climb|drip|hit|splash|knock_door|cloth|creak)/.test(n) ? 0.94 + rnd() * 0.12 : 1);
      return spawn(bufs[f], s, d, o.loop ?? !!lo, { ...o, rate: vary });
    },
    playBuffer(buffer, o = {}) {
      if (!ac || !buffer) return dummy();
      const q = o.offset || 0;
      return spawn(buffer, q, o.duration ?? buffer.duration - q, !!o.loop, o);
    },
    amb(name, gain) {
      let h = ambs.get(name);
      if (!h) {
        if (gain <= 2e-3 || !ready) return;
        h = api.play(name, { bus: "amb", gain: 0, loop: true });
        if (h.dead) return;
        ambs.set(name, h);
      }
      if (Math.abs(h.gain - gain) > 4e-3) h.gain = gain;
    },
    duck(s = 2) {
      duckT = Math.max(duckT, s);
    },
    hush(s = 3) {
      if (hushT <= 0) {
        hushAge = 0;
        hushLen = s;
      }
      hushT = Math.max(hushT, s);
      life?.still();
    },
    hushed: () => hushT > 0,
    update(dt) {
      if (!ready) return;
      const cam = ctx.camera, l = ac.listener, t = ac.currentTime;
      cam.getWorldPosition(L.p);
      L.f.set(0, 0, -1).applyQuaternion(cam.quaternion);
      L.u.set(0, 1, 0).applyQuaternion(cam.quaternion);
      if (l.positionX) {
        l.positionX.value = L.p.x;
        l.positionY.value = L.p.y;
        l.positionZ.value = L.p.z;
        l.forwardX.value = L.f.x;
        l.forwardY.value = L.f.y;
        l.forwardZ.value = L.f.z;
        l.upX.value = L.u.x;
        l.upY.value = L.u.y;
        l.upZ.value = L.u.z;
      } else {
        l.setPosition(L.p.x, L.p.y, L.p.z);
        l.setOrientation(L.f.x, L.f.y, L.f.z, L.u.x, L.u.y, L.u.z);
      }
      for (let i = live.length - 1; i >= 0; i--) {
        const v = live[i];
        if (v.dead || t > v.end) {
          live.splice(i, 1);
          continue;
        }
        if (v.pn && (i + ctx.time.frame) % 6 === 0) {
          v.pn.positionX.value = v.p.x;
          v.pn.positionY.value = v.p.y;
          v.pn.positionZ.value = v.p.z;
          v.lp.frequency.setTargetAtTime(Math.min(muffle(v.p), 22e3 / (1 + v.p.distanceTo(L.p) / 90)), t, 0.12);
        }
      }
      const w = state.weather, P = state.player, r = P.room, inT = IN(r), lampR = r === "lamp", under = P.inWater > 0.9 || P.caught > 0, quiet = duckT > 0 ? 0.45 : 1, paused = state.paused ? 0.25 : 1;
      room(under ? "cellar" : r === "cellar" ? "cellar" : r === "boathouse" || r === "shed" || r === "cottage" ? "wood" : lampR || r === "radio" ? "small" : inT ? "stone" : "outside");
      ambLP.frequency.setTargetAtTime(under ? 240 : lampR ? 2600 : inT ? 750 : r === "boathouse" || r === "shed" ? 1500 : 18e3, t, 0.15);
      bus_.fx.gain.setTargetAtTime((under ? 0.35 : 0.9) * paused, t, 0.1);
      const h = Math.max(0, L.p.y), near = 1 / (1 + Math.max(0, h - 4) / 22), st = w.storm, q = quiet * paused * H.wind, sea = quiet * paused * (0.06 + 0.94 * (0.3 * H.hum + 0.7 * H.wind)), A = api.amb, wd = Math.min(1, (w.wind + (w.gust || 0)) / 26);
      A("sea_calm", (1 - st) * 0.75 * near * sea);
      A("sea_storm", st * 0.95 * near * sea);
      A("wind_low", (0.12 + wd * 0.8) * q);
      A("wind_howl", Math.max(0, wd - 0.25) * 1.1 * (h > 12 ? 1.2 : 0.8) * q);
      A("wind_gap", inT && !lampR ? wd * 0.5 * q : 0);
      A("rain_light", Math.min(1, w.rain * 2) * (1 - w.rain * 0.6) * (inT ? 0.3 : 0.7) * q);
      A("rain_heavy", w.rain ** 1.5 * (inT ? 0.3 : 0.9) * q);
      A("rain_glass", inT ? w.rain * (lampR ? 1 : 0.5) * q : 0);
      A("room_tone", inT ? 0.6 * quiet * paused * H.hum : 0);
      A("underwater", under ? 0.9 : 0);
      A("tower_groan", inT ? (0.1 + st * 0.7) * q : 0);
      loopAt("hum", "lamp_hum", lampPos, state.lamp.level > 0.01 ? 0.12 + 0.42 * state.lamp.level : 0, 0.62 + 0.38 * state.lamp.level, 2.2);
      loopAt("gen", "generator", shedPos, state.lamp.gen !== false && state.lamp.fuel > 0 && state.lamp.on ? 1 : 0, 1, 4);
      loopAt("fire", "fire", firePos, state.flood.on ? 0 : 0.8, 1, 1.5);
      life.update(dt);
      music.update(dt);
    },
    reset() {
      hushT = duckT = 0;
      H.gull = H.wind = H.hum = 1;
      log.length = 0;
      life.reset();
      music.reset();
    }
  };
  const M = ctx.map, lampPos = new THREE.Vector3(0, M.LAMP_Y, 0), shedPos = new THREE.Vector3(M.PLACES.shed[0], 7.4, M.PLACES.shed[1]), firePos = new THREE.Vector3(-2.4, M.TOP + 0.8, -1.6), loops = {};
  function loopAt(k, name, pos, gain, rate, ref) {
    let h = loops[k];
    gain *= 0.03 + 0.97 * H.hum;
    if (!h || h.dead) {
      if (gain <= 0) return;
      h = loops[k] = api.play(name, { pos, gain: 0, loop: true, ref, rate });
      if (h.dead) return;
    }
    if (Math.abs(h.gain - gain) > 5e-3) h.gain = gain;
    if (Math.abs((h._r || 0) - rate) > 4e-3) {
      h.rate = rate;
      h._r = rate;
    }
  }
  bus.on("step", (d) => {
    const s = d.surface, k = d.wet > 0.6 && s === "sand" ? "wetsand" : { sand: "sand", shell: "shell", rock: "rock", grass: "grass", wood: "wood", metal: "metal", grating: "metal", stone: "stone", water: "water", floor: "stone", stair: "stone", dirt: "grass" }[s] || "rock";
    api.play("step_" + k, { pos: d.pos, gain: d.run ? 0.75 : 0.45, ref: 1.6 });
  });
  bus.on("run:new", () => {
    for (const k in heard) delete heard[k];
  });
  bus.on("bell", (d) => api.play("bell_beach", { pos: tmp.set(M.PLACES.bell[0], 3.4, M.PLACES.bell[1]), gain: 1, ref: 9 }));
  bus.on("thunder", (d) => {
    const n = (d?.dist ?? 2e3) < 900;
    api.play(n ? "thunder_near" : "thunder_far", { gain: n ? 0.9 : Math.min(0.8, 2500 / (d?.dist ?? 2500) * 0.6), bus: "fx" });
  });
  bus.on("lamp:on", () => api.play("lamp_on", { pos: lampPos, ref: 5 }));
  bus.on("lamp:off", () => api.play("lamp_off", { pos: lampPos, ref: 5 }));
  bus.on("bulb:out", () => api.play("bulb_break", { pos: lampPos, ref: 4 }));
  bus.on("enemy:glass", () => api.play("glass_break", { pos: lampPos, ref: 4, bus: "scare" }));
  bus.on("shop:buy", () => api.play("coin", { bus: "ui" }));
  bus.on("gen:fault", () => api.play("gen_die", { pos: shedPos, ref: 6 }));
  let shore = 0;
  const wp = new THREE.Vector3();
  const away = (k, on, dt) => {
    H[k] += Math.max(-dt / 0.5, Math.min(dt / 2.5, (on ? 0 : 1) - H[k]));
  };
  api.fixed = (dt) => {
    duckT = Math.max(0, duckT - dt);
    if (hushT > 0) {
      hushT = Math.max(0, hushT - dt);
      hushAge += dt;
    }
    const on = hushT > 0, gap = Math.min(1.8, hushLen * 0.2);
    away("gull", on, dt);
    away("wind", on && hushAge > gap, dt);
    away("hum", on && hushAge > gap * 2, dt);
    life.fixed(dt);
    music.fixed(dt);
    if (!ready) return;
    shore -= dt;
    if (shore <= 0) {
      shore = 2.6 + rnd() * 2.6 - state.weather.storm * 1.2;
      const B = M.PLACES.beach;
      wp.set(B[0] + 4, 0.2, B[1] + (rnd() - 0.5) * 26);
      if (wp.distanceTo(L.p) < 70 && hushT <= 0) api.play("wash", { pos: wp, gain: 0.5 + state.weather.storm * 0.4, ref: 6, bus: "amb" });
    }
  };
  life = createLife(ctx, api, rnd);
  music = createMusic(ctx, api);
  bus.on("settings", volumes);
  start();
  return api;
}
export {
  create as default
};
