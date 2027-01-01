import {
  createState,
  freshPerm,
  freshRun
} from "./core/part-LPT7VQXK.js";
import {
  map_exports
} from "./core/part-QM752ERP.js";
import {
  makeRng
} from "./core/part-2SAEKNQP.js";
import "./core/part-M3WFDSJA.js";

// js/main.js
import * as THREE2 from "three";

// js/core/bus.js
function createBus() {
  const m = /* @__PURE__ */ new Map();
  return {
    on(n, f) {
      let a = m.get(n);
      if (!a) m.set(n, a = []);
      a.push(f);
      return () => {
        const i = a.indexOf(f);
        if (i >= 0) a.splice(i, 1);
      };
    },
    emit(n, d) {
      const a = m.get(n);
      if (a) for (let i = a.length - 1; i >= 0; i--) try {
        a[i](d);
      } catch (e) {
        console.error("[bus] " + n, e);
      }
    }
  };
}

// js/core/settings.js
var KEY = "deadtide.settings.v1";
var DEFAULTS = { quality: "auto", subs: true, textSize: 1, sway: 1, flashes: true, scareVol: 1, master: 0.9, voice: 1, grain: 1, fov: 75, bright: 1, hold: true, sens: 1, invert: false, benched: false };
var store = {
  ok: true,
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      this.ok = false;
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
      return true;
    } catch {
      this.ok = false;
      return false;
    }
  },
  del(k) {
    try {
      localStorage.removeItem(k);
    } catch {
      this.ok = false;
    }
  }
};
function createSettings(bus2) {
  let s = { ...DEFAULTS };
  try {
    s = { ...s, ...JSON.parse(store.get(KEY) || "{}") };
  } catch {
  }
  s.change = (k, v) => {
    s[k] = v;
    store.set(KEY, JSON.stringify(s));
    bus2.emit("settings", { key: k, value: v });
  };
  return s;
}

// js/core/save.js
var P = "deadtide.perm.v1";
var KEYS = { run: "deadtide.run.v1", long: "deadtide.long.v1", daily: null };
function createSave(state2) {
  const mem = {};
  let slot = "run";
  const text = (k) => mem[k] || (KEYS[k] ? store.get(KEYS[k]) : null);
  return {
    get blocked() {
      return !store.ok;
    },
    get slot() {
      return slot;
    },
    use(k) {
      slot = k in KEYS ? k : "run";
    },
    loadPerm() {
      try {
        const v = JSON.parse(store.get(P) || "null");
        if (v) state2.perm = { ...freshPerm(), ...v };
      } catch {
      }
    },
    savePerm() {
      return store.set(P, JSON.stringify(state2.perm));
    },
    onSaved: null,
    saveRun(at) {
      mem[slot] = JSON.stringify({ v: 1, at, run: state2.run });
      const kept = KEYS[slot] ? store.set(KEYS[slot], mem[slot]) : true;
      this.savePerm();
      if (KEYS[slot]) this.onSaved?.(at, kept);
    },
    // at: {night, h}
    peekRun(k = slot) {
      try {
        return JSON.parse(text(k) || "null");
      } catch {
        return null;
      }
    },
    loadRun() {
      const v = this.peekRun();
      if (!v?.run || !v.at) return null;
      state2.run = { ...freshRun(1), ...structuredClone(v.run) };
      return v.at;
    },
    clearRun() {
      mem[slot] = null;
      if (KEYS[slot]) store.del(KEYS[slot]);
    }
  };
}

// js/core/assets.js
import * as THREE from "three";

// js/core/unpack.js
var MAGIC = 828003396;
var packs = /* @__PURE__ */ new Map();
var index = null;
async function gunzip(b) {
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
}
function undo(D, ops) {
  let tmp = new Uint8Array(0);
  for (const [at, n, parts, size] of ops) {
    const L = n * parts * size;
    if (tmp.length < L) tmp = new Uint8Array(L);
    tmp.set(D.subarray(at, at + L));
    let r = 0;
    for (let c = 0; c < parts; c++) {
      let last2 = 0, o = at + c * size;
      const step2 = parts * size;
      if (size === 1) for (let i = 0; i < n; i++, o += step2) {
        const z = tmp[r++];
        last2 = last2 + (z >>> 1 ^ -(z & 1)) & 255;
        D[o] = last2;
      }
      else if (size === 2) {
        const h = r + n;
        for (let i = 0; i < n; i++, o += step2) {
          const z = tmp[r + i] | tmp[h + i] << 8;
          last2 = last2 + (z >>> 1 ^ -(z & 1)) & 65535;
          D[o] = last2;
          D[o + 1] = last2 >>> 8;
        }
        r += 2 * n;
      } else {
        const b = r + n, d = b + n, e = d + n;
        for (let i = 0; i < n; i++, o += step2) {
          const z = tmp[r + i] | tmp[b + i] << 8 | tmp[d + i] << 16 | tmp[e + i] << 24;
          last2 = last2 + (z >>> 1 ^ -(z & 1)) | 0;
          D[o] = last2;
          D[o + 1] = last2 >>> 8;
          D[o + 2] = last2 >>> 16;
          D[o + 3] = last2 >>> 24;
        }
        r += 4 * n;
      }
    }
  }
}
async function unpack(buf) {
  const u = new Uint8Array(buf);
  if (u[0] !== 31 || u[1] !== 139) return buf;
  const d = await gunzip(buf), v = new DataView(d.buffer, d.byteOffset);
  if (v.getUint32(0, true) !== MAGIC) return d.buffer;
  const n = v.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(d.subarray(8, 8 + n))), out = d.slice(8 + n, 8 + n + head.n);
  undo(out, head.ops);
  return out.buffer;
}
async function loadGlb(loader, url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + " " + r.status);
  return loader.parseAsync(await unpack(await r.arrayBuffer()), url.slice(0, url.lastIndexOf("/") + 1));
}
var img = (src) => new Promise((ok, no) => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = () => no(new Error("no picture"));
  i.src = src;
});
async function picture(name) {
  index ||= fetch("assets/tex/pack.json").then((r) => r.ok ? r.json() : {}).catch(() => ({}));
  const e = (await index)[name];
  if (!e) return img(`assets/tex/${name}.webp`);
  const [file, at, len] = e;
  if (!packs.has(file)) packs.set(file, fetch("assets/tex/" + file).then((r) => {
    if (!r.ok) throw new Error(file);
    return r.arrayBuffer();
  }));
  const b = new Blob([new Uint8Array(await packs.get(file), at, len)], { type: "image/webp" }), u = URL.createObjectURL(b);
  try {
    return await img(u);
  } catch {
    const a = new Uint8Array(await b.arrayBuffer());
    let s = "";
    for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192));
    return img("data:image/webp;base64," + btoa(s));
  } finally {
    URL.revokeObjectURL(u);
  }
}

// js/core/assets.js
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
function createAssets(bus2) {
  const gl = new GLTFLoader();
  gl.register((p) => {
    p.textureLoader = new THREE.TextureLoader(gl.manager);
    return { name: "img_textures" };
  });
  const tl = new THREE.TextureLoader();
  const models = /* @__PURE__ */ new Map(), tex = /* @__PURE__ */ new Map();
  let total = 0, done = 0, busy = 0;
  const A = {
    missing: [],
    clone,
    track(p) {
      total++;
      const f = () => {
        done++;
        bus2.emit("load", { done, total });
      };
      p.then(f, f);
      return p;
    },
    model(name) {
      if (!models.has(name)) models.set(name, A.track(loadGlb(gl, `assets/models/${name}.glb`).catch((e) => {
        A.missing.push("model " + name);
        console.warn("[assets] no model", name, e?.message);
        return null;
      })));
      return models.get(name);
    },
    texture(name, { srgb = false, repeat = true } = {}) {
      if (tex.has(name)) return tex.get(name);
      const t = new THREE.Texture();
      t.name = name;
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 4;
      tex.set(name, t);
      busy++;
      A.track(picture(name).then((s) => {
        t.image = s;
        t.needsUpdate = true;
      }).catch(() => {
        A.missing.push("texture " + name);
        console.warn("[assets] no texture", name);
      }).finally(() => {
        busy--;
      }));
      return t;
    },
    material(name, opts = {}) {
      const { tile = 1, ...o } = opts, g = (s, srgb) => {
        let t = A.texture(`${name}_${s}`, { srgb });
        if (tile !== 1) {
          const c = t.clone();
          c.repeat.set(tile, tile);
          const w = () => {
            if (t.image) {
              c.image = t.image;
              c.needsUpdate = true;
            } else setTimeout(w, 200);
          };
          w();
          t = c;
        }
        return t;
      };
      const orm = ["roughnessMap", "metalnessMap", "aoMap"].every((k) => k in o) ? null : g("orm");
      return new THREE.MeshStandardMaterial({ name, map: g("col", true), normalMap: g("nrm"), roughnessMap: orm, metalnessMap: orm, aoMap: orm, metalness: 1, roughness: 1, ...o });
    },
    async settled(ms = 2e4) {
      const t0 = performance.now();
      while (busy > 0 && performance.now() - t0 < ms) await new Promise((r) => setTimeout(r, 60));
      return busy === 0;
    },
    // every picture asked for so far is in
    async json(path) {
      try {
        return await (await fetch(path)).json();
      } catch {
        A.missing.push("json " + path);
        return null;
      }
    }
  };
  return A;
}

// js/core/quality.js
var LEVELS = {
  low: { name: "low", scale: 0.7, minScale: 0.6, maxDpr: 1, vol: 16, volScale: 0.25, shadows: 1, beamMap: 1024, flashMap: 512, moonMap: 0, rain: 1500, sand: 1, sea: 96, ssr: false, bloom: true, cloth: false, skinned: 4, grass: 0.25, far: 260, calls: 200, tris: 35e4 },
  medium: { name: "medium", scale: 0.9, minScale: 0.75, maxDpr: 1.25, vol: 22, volScale: 0.5, shadows: 2, beamMap: 2048, flashMap: 1024, moonMap: 1024, rain: 3500, sand: 2, sea: 160, ssr: false, bloom: true, cloth: true, skinned: 6, grass: 0.6, far: 400, calls: 350, tris: 8e5 },
  high: { name: "high", scale: 1, minScale: 0.8, maxDpr: 1.5, vol: 32, volScale: 0.5, shadows: 3, beamMap: 2048, flashMap: 1024, moonMap: 2048, rain: 6e3, sand: 2, sea: 224, ssr: true, bloom: true, cloth: true, skinned: 10, grass: 1, far: 600, calls: 600, tris: 18e5 }
};

// js/core/systems.js
var SYSTEMS = [
  ["input", "./player/input.js"],
  ["physics", "./physics/physics.js"],
  ["weather", "./env/weather.js"],
  ["tide", "./game/tide.js"],
  ["sky", "./env/sky.js"],
  ["ocean", "./env/ocean.js"],
  ["ground", "./world/terrain.js"],
  ["sand", "./env/sand.js"],
  ["tower", "./world/tower.js"],
  ["places", "./world/places.js"],
  ["flood", "./world/flood.js"],
  ["north", "./world/north.js"],
  ["marigold", "./world/marigold.js"],
  ["wreck", "./world/wreck.js"],
  ["lights", "./render/lights.js"],
  ["particles", "./env/particles.js"],
  ["humans", "./actors/humans.js"],
  ["interact", "./player/interact.js"],
  ["player", "./player/player.js"],
  ["body", "./player/body.js"],
  ["audio", "./audio/audio.js"],
  ["voice", "./audio/voice.js"],
  ["lamp", "./game/lamp.js"],
  ["stir", "./game/stir.js"],
  ["ships", "./game/ships.js"],
  ["bodies", "./game/bodies.js"],
  ["money", "./game/money.js"],
  ["combat", "./game/combat.js"],
  ["enemies", "./actors/enemies.js"],
  ["spots", "./story/spots.js"],
  ["secrets", "./world/secrets.js"],
  ["rooms", "./world/rooms.js"],
  ["wick", "./actors/wick.js"],
  ["awards", "./game/awards.js"],
  ["endless", "./story/endless.js"],
  ["night", "./story/night.js"],
  ["scares", "./scares/director.js"],
  ["ui", "./ui/ui.js"],
  ["debug", "./debug/debug.js"],
  ["governor", "./render/governor.js"],
  ["render", "./render/renderer.js"]
];

// js/main.js
var q = new URLSearchParams(location.search);
var flags = { debug: q.has("debug"), nodraw: q.has("nodraw"), hear: q.has("hear"), speed: +q.get("speed") || 1, seed: +q.get("seed") || 0, only: q.get("only")?.split(","), touch: matchMedia("(pointer: coarse)").matches, manual: q.has("manual"), q: q.get("q") };
var noWasm = false;
try {
  new WebAssembly.Module(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]));
} catch {
  noWasm = true;
}
var errors = [];
addEventListener("error", (e) => errors.push(String(e.message)));
addEventListener("unhandledrejection", (e) => {
  if (noWasm && /WebAssembly|CompileError/.test(String(e.reason))) {
    e.preventDefault();
    return;
  }
  errors.push("promise: " + (e.reason?.stack || e.reason));
});
var canvas = document.getElementById("game");
var bus = createBus();
var state = createState();
var settings = createSettings(bus);
var save = createSave(state);
var assets = createAssets(bus);
save.loadPerm();
var seed = flags.seed || crypto.getRandomValues(new Uint32Array(1))[0] >>> 0 || 1;
var ctx = { THREE: THREE2, bus, state, settings, save, assets, flags, map: map_exports, cfg: {}, rng: makeRng(seed), time: { now: 0, dt: 0, frame: 0, real: 0 }, sys: {}, errors, missing: [], levels: LEVELS, noWasm };
var autoLevel = () => flags.touch ? "low" : "medium";
ctx.setQuality = (name) => {
  ctx.quality = { ...LEVELS[name] || LEVELS[autoLevel()] };
  bus.emit("quality", { name: ctx.quality.name });
};
ctx.setQuality(flags.q || settings.quality);
var timers = [];
ctx.after = (s, fn) => {
  const t = { at: ctx.time.now + s, fn, dead: false };
  timers.push(t);
  return () => {
    t.dead = true;
  };
};
ctx.clearTimers = () => {
  for (const t of timers) t.dead = true;
};
ctx.scene = new THREE2.Scene();
ctx.camera = new THREE2.PerspectiveCamera(settings.fov, 1, 0.05, 3e3);
ctx.scene.add(ctx.camera);
if (!flags.nodraw) {
  try {
    ctx.renderer = new THREE2.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false, depth: false });
  } catch (e) {
    document.getElementById("boot-text").textContent = "This browser could not start 3D graphics (WebGL2).";
    throw e;
  }
  ctx.renderer.info.autoReset = false;
}
var live = [];
var bar = document.querySelector("#boot-bar i");
bus.on("load", ({ done, total }) => {
  bar.style.width = (done / Math.max(total, 1) * 100).toFixed(0) + "%";
});
ctx.reset = () => {
  ctx.clearTimers();
  for (const s of live) try {
    s.reset?.();
  } catch (e) {
    report(s, "reset", e);
  }
};
function report(s, what, e) {
  s.fails = (s.fails || 0) + 1;
  if (s.fails < 4) {
    console.error(`[${s.key}] ${what}`, e);
    errors.push(`${s.key}.${what}: ${e?.stack || e}`);
  }
}
async function boot() {
  const list = SYSTEMS.filter(([k]) => !flags.only || flags.only.includes(k));
  const mods = await Promise.all(list.map(([k, p]) => import(p).catch((e) => {
    ctx.missing.push(k);
    console.warn("[boot] no system", k, e.message);
    return null;
  })));
  for (let i = 0; i < list.length; i++) if (mods[i]) try {
    const s = mods[i].default(ctx);
    s.key = list[i][0];
    ctx.sys[s.key] = s;
    live.push(s);
  } catch (e) {
    errors.push(`${list[i][0]} create: ${e.stack}`);
    console.error(e);
  }
  for (const s of live) {
    try {
      await s.init?.();
    } catch (e) {
      report(s, "init", e);
    }
  }
  state.mode = "title";
  ctx.ready = true;
  bus.emit("ready");
  if (ctx.renderer) {
    await assets.settled();
    if (!flags.manual) {
      step();
      draw(STEP);
      try {
        await ctx.renderer.compileAsync(ctx.scene, ctx.camera);
      } catch (e) {
        console.warn(e);
      }
      draw(STEP);
    }
  }
  document.getElementById("boot").classList.add("done");
  ctx.booted = true;
  last = performance.now();
  if (!flags.manual) (flags.nodraw ? idle : requestAnimationFrame)(frame);
}
var STEP = 1 / 60;
var acc = 0;
var last = 0;
var idle = (f) => {
  const c = new MessageChannel();
  c.port1.onmessage = () => f(performance.now());
  c.port2.postMessage(0);
};
function step() {
  ctx.time.now += STEP;
  ctx.time.dt = STEP;
  for (let i = timers.length - 1; i >= 0; i--) {
    const t = timers[i];
    if (t.dead) timers.splice(i, 1);
    else if (t.at <= ctx.time.now) {
      timers.splice(i, 1);
      try {
        t.fn();
      } catch (e) {
        errors.push("timer: " + (e.stack || e));
        console.error(e);
      }
    }
  }
  for (let i = 0; i < live.length; i++) {
    const s = live[i];
    if (s.fixed) try {
      s.fixed(STEP);
    } catch (e) {
      report(s, "fixed", e);
    }
  }
}
function draw(dt) {
  ctx.time.frame++;
  for (let i = 0; i < live.length; i++) {
    const s = live[i];
    if (s.update) try {
      s.update(dt);
    } catch (e) {
      report(s, "update", e);
    }
  }
  ctx.sys.render?.render?.(dt);
}
ctx.advance = (sec, drawToo = false) => {
  const n = Math.round(sec * 60);
  for (let i = 0; i < n; i++) step();
  if (drawToo) draw(STEP);
};
ctx.advanceA = async (sec, until) => {
  const n = Math.round(sec * 60);
  for (let i = 0; i < n; i++) {
    step();
    await null;
    await null;
    await null;
    if (until?.()) return i / 60;
    if (i % 1200 === 1199) await new Promise((r) => setTimeout(r));
  }
  return sec;
};
ctx.draw = draw;
ctx.step = step;
function frame(now) {
  const raw = Math.min(0.1, Math.max(0, (now - last) / 1e3));
  last = now;
  ctx.time.real += raw;
  ctx.rawDt = raw;
  if (!state.paused) {
    acc += raw * flags.speed;
    let n = 0;
    const max = flags.speed > 1 ? 60 : 6;
    while (acc >= STEP && n++ < max) {
      step();
      acc -= STEP;
    }
    if (n > max) acc = 0;
  } else ctx.sys.input?.paused?.();
  ctx.alpha = acc / STEP;
  if (!flags.nodraw) draw(state.paused ? 0 : raw);
  (flags.nodraw ? idle : requestAnimationFrame)(frame);
}
window.DT = ctx;
boot();
