// Boot and main loop. Logic runs at a fixed 60 Hz; drawing runs as fast as the screen.
import * as THREE from 'three';
import { createBus } from './core/bus.js'; import { createState } from './core/state.js'; import { makeRng } from './core/rng.js'; import { createSettings } from './core/settings.js';
import { createSave } from './core/save.js'; import { createAssets } from './core/assets.js'; import { LEVELS } from './core/quality.js'; import { SYSTEMS } from './core/systems.js'; import * as MAP from './core/map.js';
const q = new URLSearchParams(location.search), flags = { debug: q.has('debug'), nodraw: q.has('nodraw'), hear: q.has('hear'), speed: +q.get('speed') || 1, seed: +q.get('seed') || 0, only: q.get('only')?.split(','), touch: matchMedia('(pointer: coarse)').matches, manual: q.has('manual'), q: q.get('q') };
let noWasm = false; try { new WebAssembly.Module(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0])); } catch { noWasm = true; }   // the page may not allow WebAssembly: cannon-es and plain code take over, and what the libraries then say about it is no error
const errors = []; addEventListener('error', e => errors.push(String(e.message))); addEventListener('unhandledrejection', e => { if (noWasm && /WebAssembly|CompileError/.test(String(e.reason))) { e.preventDefault(); return; } errors.push('promise: ' + (e.reason?.stack || e.reason)); });
const canvas = document.getElementById('game'), bus = createBus(), state = createState(), settings = createSettings(bus), save = createSave(state), assets = createAssets(bus);
save.loadPerm();
const seed = flags.seed || (crypto.getRandomValues(new Uint32Array(1))[0] >>> 0) || 1;
const ctx = { THREE, bus, state, settings, save, assets, flags, map: MAP, cfg: {}, rng: makeRng(seed), time: { now: 0, dt: 0, frame: 0, real: 0 }, sys: {}, errors, missing: [], levels: LEVELS, noWasm };
const autoLevel = () => flags.touch ? 'low' : 'medium';
ctx.setQuality = (name) => { ctx.quality = { ...(LEVELS[name] || LEVELS[autoLevel()]) }; bus.emit('quality', { name: ctx.quality.name }); };
ctx.setQuality(flags.q || settings.quality);
const timers = [];
ctx.after = (s, fn) => { const t = { at: ctx.time.now + s, fn, dead: false }; timers.push(t); return () => { t.dead = true; }; };
ctx.clearTimers = () => { for (const t of timers) t.dead = true; };
ctx.scene = new THREE.Scene(); ctx.camera = new THREE.PerspectiveCamera(settings.fov, 1, .05, 3000); ctx.scene.add(ctx.camera);
if (!flags.nodraw) {
  try { ctx.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false }); }
  catch (e) { document.getElementById('boot-text').textContent = 'This browser could not start 3D graphics (WebGL2).'; throw e; }
  ctx.renderer.info.autoReset = false;
}
const live = [], bar = document.querySelector('#boot-bar i');
bus.on('load', ({ done, total }) => { bar.style.width = (done / Math.max(total, 1) * 100).toFixed(0) + '%'; });
ctx.reset = () => { ctx.clearTimers(); for (const s of live) try { s.reset?.(); } catch (e) { report(s, 'reset', e); } };
function report(s, what, e) { s.fails = (s.fails || 0) + 1; if (s.fails < 4) { console.error(`[${s.key}] ${what}`, e); errors.push(`${s.key}.${what}: ${e?.stack || e}`); } }
async function boot() {
  const list = SYSTEMS.filter(([k]) => !flags.only || flags.only.includes(k));
  const mods = await Promise.all(list.map(([k, p]) => import(p).catch(e => { ctx.missing.push(k); console.warn('[boot] no system', k, e.message); return null; })));
  for (let i = 0; i < list.length; i++) if (mods[i]) try { const s = mods[i].default(ctx); s.key = list[i][0]; ctx.sys[s.key] = s; live.push(s); } catch (e) { errors.push(`${list[i][0]} create: ${e.stack}`); console.error(e); }
  for (const s of live) { try { await s.init?.(); } catch (e) { report(s, 'init', e); } }
  state.mode = 'title'; ctx.ready = true; bus.emit('ready');
  if (ctx.renderer) { await assets.settled(); if (!flags.manual) { step(); draw(STEP); try { await ctx.renderer.compileAsync(ctx.scene, ctx.camera); } catch (e) { console.warn(e); } draw(STEP); } }      // the title is complete before the curtain lifts
  document.getElementById('boot').classList.add('done'); ctx.booted = true;
  last = performance.now(); if (!flags.manual) (flags.nodraw ? idle : requestAnimationFrame)(frame);
}
const STEP = 1 / 60; let acc = 0, last = 0;
const idle = (f) => { const c = new MessageChannel(); c.port1.onmessage = () => f(performance.now()); c.port2.postMessage(0); };
function step() {
  ctx.time.now += STEP; ctx.time.dt = STEP;
  for (let i = timers.length - 1; i >= 0; i--) { const t = timers[i]; if (t.dead) timers.splice(i, 1); else if (t.at <= ctx.time.now) { timers.splice(i, 1); try { t.fn(); } catch (e) { errors.push('timer: ' + (e.stack || e)); console.error(e); } } }
  for (let i = 0; i < live.length; i++) { const s = live[i]; if (s.fixed) try { s.fixed(STEP); } catch (e) { report(s, 'fixed', e); } }
}
function draw(dt) { ctx.time.frame++; for (let i = 0; i < live.length; i++) { const s = live[i]; if (s.update) try { s.update(dt); } catch (e) { report(s, 'update', e); } } ctx.sys.render?.render?.(dt); }
ctx.advance = (sec, drawToo = false) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) step(); if (drawToo) draw(STEP); };   // tests: run game time at once
ctx.advanceA = async (sec, until) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { step(); await null; await null; await null; if (until?.()) return i / 60; if (i % 1200 === 1199) await new Promise(r => setTimeout(r)); } return sec; };   // same, but lets story promises settle
ctx.draw = draw; ctx.step = step;
function frame(now) {
  const raw = Math.min(.1, Math.max(0, (now - last) / 1000)); last = now; ctx.time.real += raw; ctx.rawDt = raw;
  if (!state.paused) { acc += raw * flags.speed; let n = 0; const max = flags.speed > 1 ? 60 : 6; while (acc >= STEP && n++ < max) { step(); acc -= STEP; } if (n > max) acc = 0; }
  else ctx.sys.input?.paused?.();
  ctx.alpha = acc / STEP; if (!flags.nodraw) draw(state.paused ? 0 : raw);
  (flags.nodraw ? idle : requestAnimationFrame)(frame);
}
window.DT = ctx; boot();
