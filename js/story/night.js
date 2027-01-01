// The night clock and everything that hangs on it: start, script, checkpoint, dying, dawn, title, endings.
// Each night is a file (night1.js ...) exporting { title, sub, weather:[[h,name,seconds]...], events:[{h,id,run(api)*}] , before(api, at), setup(api, at), low, checkpoint }.
// yield* api.push(n, opts) in a night file sends climbers, but never in the 20 quiet seconds after the last rush.
import { createRunner } from './script.js'; import { createSay } from './say.js'; import { freshRun } from '../core/state.js';
import { opening } from './opening.js'; import { dawn } from './dawn.js'; import { createTitle } from './title.js';
import { endingThree } from './endings.js'; import { createExtras } from './extras.js';
import night1 from './night1.js'; import night2 from './night2.js'; import night3 from './night3.js'; import night4 from './night4.js'; import night5 from './night5.js';
const NIGHTS = [null, night1, night2, night3, night4, night5], WORD = ['', 'One', 'Two', 'Three', 'Four', 'Five'];
const KEEP = ['tide', 'lamp', 'stir', 'ships', 'bodies', 'money', 'enemies', 'spots', 'flood', 'scares', 'wreck', 'marigold']; // systems that can be saved half way through a night
export default function create(ctx) {
  const { state, bus, save } = ctx, R = createRunner(ctx), C = state.clock; let def = null, done = new Set(), lastHour = -1, over = false, title = null, cleanups = [], extras = null, held = false; const QUIET = 20;
  const api = {
    ctx, state, run: (g, n) => R.run(g, n), say: createSay(ctx), word: WORD, get def() { return def; }, get scenes() { return R.active; },
    onEnd: (f) => cleanups.push(f),                      // tidy-up when this night or scene ends
    choice: (list, o) => ctx.sys.ui?.choice ? ctx.sys.ui.choice(list, o) : Promise.resolve(0),
    sound: (n, o) => ctx.sys.audio?.play?.(n, { loop: false, ...o }),      // once, unless the scene asks for a loop
    caption: (text) => bus.emit('sound:key', { text }), fade: (to, s, col) => { ctx.sys.render?.fade?.(to, s, col); },
    log: (text) => { (state.run.log ||= []).push(text); },
    // after every rush the sea gives you at least 20 seconds. wait: the longest the story will stand back for it
    *push(n = 2, o = {}, wait = 45) { const E = ctx.sys.enemies, end = ctx.time.now + wait; yield () => !E || (!E.rush && E.quietFor >= QUIET) || E.rush > 0 && ctx.time.now > end; E?.push?.(n, o); },
    async init() {
      title = createTitle(ctx, api); extras = createExtras(ctx, api); bus.on('ready', () => api.toTitle());
      // the strays a weak light draws (enemies.js fixed) keep the quiet too, and on Night 5 each of the dead climbs once and no more: the script sends them
      const E = ctx.sys.enemies; if (E) { const { spawn, fixed } = E; let own = false; E.fixed = (dt) => { own = true; try { fixed(dt); } finally { own = false; } }; E.spawn = (type, o = {}) => own && type === 'climber' && !o.planned && (state.run.night === 5 || (!E.rush && E.quietFor < QUIET)) ? null : spawn(type, o); }
    },
    newRun(swap) { const seed = (ctx.flags.seed || (ctx.rng() * 4294967295)) >>> 0; state.run = freshRun(seed); ctx.rng.seed(seed); bus.emit('run:new', { seed }); if (swap) ctx.sys.money?.applySwap?.(swap); if (!state.perm.openingDone && !ctx.flags.skipOpening) api.opening(); else { save.saveRun({ night: 1, h: 0 }); api.start(1); } },
    continueRun() { const at = save.loadRun(); if (!at) return api.newRun(); api.start(at.night, { at: at.h, cp: state.run.cp }); },
    clear() { over = false; R.stopAll(); ctx.sys.voice?.stop?.(); for (const f of cleanups.splice(0)) try { f(); } catch (e) { console.warn(e); } title?.hide(); done = new Set(); lastHour = -1; C.running = false; state.player.frozen = false; ctx.camHold = null; ctx.reset(); },
    opening() { api.clear(); state.mode = 'opening'; state.run.night = 1; state.clock.h = 0; R.run(opening(api), 'opening'); },
    start(n, { at = 0, cp = null } = {}) {
      def = NIGHTS[n]; if (!def) return api.toTitle(); state.run.night = n; held = false; ctx.rng.seed((state.run.seed ^ (n * 7919) ^ Math.round(at * 100)) >>> 0); C.h = at; def.before?.(api, at); api.clear(); def = NIGHTS[n]; C.h = at; C.checkpoint = at > 0; state.mode = 'night';
      if (at > 0 && cp) for (const k of KEEP) if (cp[k] !== undefined) try { ctx.sys[k]?.restore?.(structuredClone(cp[k])); } catch (e) { console.warn('restore', k, e); }
      for (const e of def.events) if (e.h < at) { done.add(e.id); e.skip?.(api); }
      if (def.weather) { const w = def.weather.filter(x => x[0] <= at).pop(); ctx.sys.weather?.set?.(w ? w[1] : 'calm', 0); } // normally env/weather.js runs each night's own plan
      const s = def.spawn?.(at) || [0, ctx.map.TOP, 5.9, 0]; ctx.sys.player?.teleport?.(s[0], s[1], s[2], s[3]); ctx.sys.player?.freeze?.(false); state.player.coat = state.run.coat !== false; if (!ctx.sys.player) Object.assign(state.player, { x: s[0], y: s[1], z: s[2] });
      if (!at) { state.player.hp = 100; state.player.battery = 1; }      // you slept, and the torch was on charge
      if (at > 0) { const P = state.player; P.hp = Math.max(P.hp, 70); P.cold = Math.min(P.cold, 30); P.stamina = 1; P.battery = Math.max(P.battery ?? 1, .5); const L = state.lamp, D = state.door; L.spare = Math.max(L.spare, 2); if (L.bulbs.indexOf(0) !== L.bulbs.lastIndexOf(0)) L.bulbs[L.bulbs.indexOf(0)] = 1; if (n !== 4) L.fuel = Math.max(L.fuel, 20); D.hp = Math.max(D.hp, D.max * .5); }      // a save you can play from
      def.setup?.(api, at); extras?.start(n, at); C.running = true; api.fade(1, 0); api.fade(0, 2.5); ctx.sys.ui?.card?.(at ? ctx.sys.ui.screens.clock(at) : 'Night ' + WORD[n], at ? '' : def.title, 4); bus.emit('night:start', { n, at });
    },
    skipTo(h) { C.h = h; },                              // debug: everything before h still plays, close together
    fixed(dt) {
      title?.fixed(dt); R.step(dt); if (state.mode !== 'night' || !C.running || over) return;
      const a = C.h; C.h += dt * C.rate; if (Math.floor(C.h) !== lastHour) { lastHour = Math.floor(C.h); bus.emit('night:hour', { h: lastHour }); }
      for (const w of def.weather || []) if (w[0] > a && w[0] <= C.h) ctx.sys.weather?.set?.(w[1], w[2] ?? 60);
      const cp = def.checkpoint ?? 5; if (!C.checkpoint && C.h >= cp) { C.checkpoint = true; api.checkpoint(cp); }      // before the events of that hour: they play again when you come back to it
      for (const e of def.events) if (e.h <= C.h && !done.has(e.id)) { done.add(e.id); bus.emit('big', { id: `n${state.run.night}.${e.id}` }); R.run(e.run(api), e.id); }
      if (C.h >= 10 && state.lamp.level <= 0 && state.stir < 99) { C.h = 9.999; if (!held) { held = true; api.caption('it will not get light until the lamp is lit'); } return; }      // you win at 8 am with the light on
      if (C.h >= 10) { C.h = 10; C.running = false; if (state.player.caught > 0) revive(); bus.emit('night:end', { n: state.run.night }); state.mode = 'dawn'; R.run(def.dawn ? def.dawn(api) : dawn(api), 'dawn'); }
    },
    checkpoint(h = C.h) { const cp = {}; for (const k of KEEP) { const v = ctx.sys[k]?.snapshot?.(); if (v !== undefined) cp[k] = v; } state.run.cp = structuredClone(cp); save.saveRun({ night: state.run.night, h }); bus.emit('saved', {}); },
    finishNight() { const n = state.run.night + 1; delete state.run.cp; state.run.night = n; save.saveRun({ night: n, h: 0 }); api.start(n); },   // dawn is over
    lost(text) { if (over) return; over = true; C.running = false; state.run.deaths++; state.perm.deaths = (state.perm.deaths || 0) + 1; save.savePerm(); R.stopAll(); ctx.camHold = null; const at = save.peekRun()?.at; const now = state.run, v = save.peekRun(); if (v?.run) { state.run = v.run; v.run.deaths = now.deaths; save.saveRun(v.at); state.run = now; }   /* the save remembers how often, and nothing else of this try */ api.fade(1, 1.2); bus.emit('lost', {}); R.run((function* () { yield 2.4; state.mode = 'dead'; ctx.sys.ui?.open?.('dead', { text, at }); })(), 'lost'); },
    finale(gen, name) { if (state.mode === 'ending') return; over = true; C.running = false; R.stopAll(); ctx.sys.voice?.stop?.(); R.run(gen, name); },
    endingThree: () => api.finale(endingThree(api), 'ending three'),
    toTitle() { api.clear(); state.mode = 'title'; state.paused = false; title?.show(); ctx.sys.ui?.open?.(state.perm.seenWarning ? 'title' : 'warning', { then: () => ctx.sys.ui.open('title') }); },
    end(id, o) { over = true; C.running = false; state.run.ending = id; state.mode = 'ending'; state.perm.endings[id] = (state.perm.endings[id] || 0) + 1; state.perm.runs++; state.perm.service++; for (const n of state.run.named) if (!state.perm.book.includes(n)) state.perm.book.push(n); save.savePerm(); save.clearRun(); bus.emit('ending', { id }); const u = ctx.sys.ui; u?.open?.('ending', o); const b = u?.el?.querySelector?.('.list button'); if (b && !b.onclick) b.onclick = () => { u.leave(); api.toTitle(); }; },     // the card's one button must always lead back to the title
    update(dt) { title?.update(dt); const h = ctx.camHold; if (h) { ctx.camera.position.copy(h.pos); ctx.camera.up.set(0, 1, 0); ctx.camera.lookAt(h.look); if (h.roll) ctx.camera.rotateZ(h.roll); } },   // a scene can hold the camera
  };
  bus.on('player:dead', () => { if (state.mode === 'night') return api.lost('The sea kept you.'); revive(); });     // nobody dies in the first five minutes, or after 8 am
  function revive() { const P = state.player; ctx.sys.player?.reset?.(); P.hp = Math.max(P.hp, 45); ctx.sys.player?.teleport?.(0, ctx.map.TOP + .05, 6.4, 0); ctx.sys.player?.freeze?.(false); ctx.sys.render?.fade?.(0, 2); }
  bus.on('stir:wake', (d) => { if (d.ending) { api.endingThree?.() ?? api.lost('The light went out.'); } else api.lost('The light went out. Something moved underneath you.'); });
  return api;
}
