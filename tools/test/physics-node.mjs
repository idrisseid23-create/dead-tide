// Runs the game's logic in plain Node (no browser), for fast physics and player tests. Bare imports go to vendor/ like the page's import map.
import { register } from 'module'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const V = (f) => pathToFileURL(path.join(ROOT, 'vendor', f)).href;
const hooks = `const M=${JSON.stringify({ three: V('three.module.js'), rapier: V('rapier.js'), 'three-mesh-bvh': V('three-mesh-bvh.js'), 'cannon-es': V('cannon-es.js') })};
export async function resolve(s,c,n){ if(M[s]) return {url:M[s],shortCircuit:true}; if(s.startsWith('three/addons/')) return {url:${JSON.stringify(V('addons/'))}+s.slice(13),shortCircuit:true}; return n(s,c); }
export async function load(u,c,n){ return u.startsWith(${JSON.stringify(pathToFileURL(ROOT).href)}) && u.endsWith('.js') ? n(u,{...c,format:'module'}) : n(u,c); }`;
register('data:text/javascript,' + encodeURIComponent(hooks));
globalThis.addEventListener ??= () => {}; globalThis.removeEventListener ??= () => {};
const url = (p) => pathToFileURL(path.join(ROOT, p)).href;
// A small ctx with only the systems asked for. extra: { name: object } adds fake systems.
export async function make({ systems = ['physics'], extra = {}, seed = 7, nowasm = false, flags = {} } = {}) {
  const THREE = await import('three'), { createBus } = await import(url('js/core/bus.js')), { createState } = await import(url('js/core/state.js')), { makeRng } = await import(url('js/core/rng.js')), MAP = await import(url('js/core/map.js')), { DEFAULTS } = await import(url('js/core/settings.js')), { LEVELS } = await import(url('js/core/quality.js')), { SYSTEMS } = await import(url('js/core/systems.js'));
  const bus = createBus(), state = createState(), timers = [], ctx = { THREE, bus, state, settings: { ...DEFAULTS, change(k, v) { this[k] = v; } }, save: {}, assets: { missing: [], model: async () => null, texture: () => new THREE.Texture(), track: p => p }, flags: { debug: true, nodraw: true, speed: 1, nowasm, ...flags }, map: MAP, cfg: {}, rng: makeRng(seed), time: { now: 0, dt: 0, frame: 0 }, sys: { ...extra }, errors: [], missing: [], quality: { ...LEVELS.medium } };
  ctx.scene = new THREE.Scene(); ctx.camera = new THREE.PerspectiveCamera(75, 16 / 9, .05, 3000); ctx.scene.add(ctx.camera);
  ctx.after = (s, fn) => { const t = { at: ctx.time.now + s, fn }; timers.push(t); return () => { const i = timers.indexOf(t); if (i >= 0) timers.splice(i, 1); }; }; ctx.clearTimers = () => { timers.length = 0; };
  const live = []; for (const [k, p] of SYSTEMS) if (systems.includes(k)) { const s = (await import(url('js/' + p.slice(2)))).default(ctx); s.key = k; ctx.sys[k] = s; live.push(s); } for (const s of live) await s.init?.();
  ctx.step = () => { ctx.time.now += 1 / 60; ctx.time.dt = 1 / 60; for (let i = timers.length - 1; i >= 0; i--) if (timers[i]?.at <= ctx.time.now) { const t = timers[i]; timers.splice(i, 1); t.fn(); } for (const s of live) s.fixed?.(1 / 60); };
  ctx.advance = (sec, each) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { ctx.step(); if (each?.(i) === false) return i; } return n; };
  ctx.draw = (dt = 1 / 60) => { ctx.time.frame++; for (const s of live) s.update?.(dt); };
  state.mode = 'night'; return ctx;
}
let fails = 0; export const check = (name, ok, info = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}  ${info}`); }; export const done = () => { console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0); };
