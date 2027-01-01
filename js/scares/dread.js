// What builds up in between. Sounds are taken away, not added: audio.hush takes the gulls first, then the wind, then the hum of the lamp. Here is the rest:
//   on a still evening the mist stands one storey higher up the tower each night   the cellar knocks on Night 4 as well, the very same three
//   things are left tidy: Night 1 a folded blanket, Night 2 a stacked chair, Night 3 a chain laid in order, Night 5 all of them
// makeDread(ctx, D) -> { fixed(dt), touch() one small unnumbered thing -> {k, pos}, reset(), end(), mist {k, top, still}, tidy(name) puts it out now, out: Set }
import * as THREE from 'three'; import { TOP, ROOMS } from '../core/map.js'; import { knocks } from '../story/night1.js'; import { createRunner } from '../story/script.js';
const STOREY = 3.6, Y = Object.fromEntries(ROOMS.map(r => [r.id, r.y])), PLAN = { 1: ['blanket'], 2: ['chair'], 3: ['chain'], 5: ['blanket', 'chair', 'chain'] };
export function makeDread(ctx, D) {
  const S = ctx.state, W = S.weather, P = S.player, V = THREE.Vector3, R = createRunner(ctx), mist = { k: 0, top: 0, still: false }, out = new Set(), made = {}, where = {}, v = new V(); let knockAt = 0, when = [], t = 0, chairs = null;
  const obj = (n) => ctx.sys.tower?.object?.(n), draw = !!ctx.renderer, level = (y) => Math.abs(P.y - y) < 2, say = (x) => D.say(x);
  // ---- three tidy things
  const THINGS = {
    blanket: { text: 'the blanket has been folded', y: Y.bunk, pos: () => { const b = obj('blanket_1'); return b ? ctx.sys.tower.anchor('blanket_1', new V()) : new V(1.4, Y.bunk + .4, 2.2); }, put(p) { const b = obj('blanket_1'); if (b) b.visible = false; const m = made.blanket; if (m) { m.position.copy(p); m.rotation.y = b ? b.rotation.y : 0; m.visible = true; } }, back() { const b = obj('blanket_1'); if (b) b.visible = true; if (made.blanket) made.blanket.visible = false; } },
    chair: { text: 'one chair, stacked on another', y: TOP, pos: () => ctx.sys.tower?.anchor?.('chair_2', new V()) || new V(.9, TOP + .5, -.8), ok: () => !D.played.has(3) || D.events[2].off, put() { const a = obj('chair_2'), b = obj('chair_4'); if (!a || !b) return; chairs = { o: b, p: b.position.clone(), r: b.rotation.clone() }; b.position.set(a.position.x, a.position.y + .925, a.position.z); b.rotation.set(0, a.rotation.y, 0); b.rotateX(Math.PI); }, back() { if (chairs) { chairs.o.position.copy(chairs.p); chairs.o.rotation.copy(chairs.r); chairs = null; } } },
    chain: { text: 'a chain, laid in order', y: Y.workshop, pos: () => new V(.35, Y.workshop, 1.55), put(p) { if (made.chain) { made.chain.position.copy(p); made.chain.visible = true; } }, back() { if (made.chain) made.chain.visible = false; } },
  };
  async function build() {
    if (!draw) return; const g = await ctx.assets.model('sheets'); let geo = null; g?.scene.traverse(o => { if (o.isMesh && o.name === 'sheet_folded') { o.updateWorldMatrix(true, false); geo = o.geometry; } }); if (geo) { const m = ctx.assets.material('fabric', { vertexColors: true, metalness: 0, color: 0x6e6a5c, name: 'blanket' }); m.metalnessMap = null; const b = made.blanket = new THREE.Mesh(geo, m); b.castShadow = b.receiveShadow = true; b.visible = false; b.name = 'folded blanket'; ctx.scene.add(b); }
    const L = new THREE.TorusGeometry(.021, .0062, 6, 12).scale(1, 1.45, 1), m = new THREE.MeshStandardMaterial({ color: 0x3b3a38, metalness: .85, roughness: .48 }), rows = 7, per = 15, c = made.chain = new THREE.InstancedMesh(L, m, rows * per), q = new THREE.Object3D(); let n = 0;
    for (let r = 0; r < rows; r++) for (let k = 0; k < per; k++) { q.position.set((r - 3) * .062 + .0015 * Math.sin(k * 5 + r), k % 2 ? .0215 : .0085, (k - 7) * .0435); q.rotation.set(Math.PI / 2, k % 2 ? Math.PI / 2 : 0, 0); if (!(k % 2)) q.rotation.y = .05 * Math.sin(k + r * 3); q.updateMatrix(); c.setMatrixAt(n++, q.matrix); } c.castShadow = c.receiveShadow = true; c.visible = false; c.frustumCulled = false; c.name = 'chain in order'; ctx.scene.add(c);
  }
  let asked = false;
  const api = {
    mist, out, made, things: THINGS,
    tidy(n) { const T = THINGS[n]; if (!T || out.has(n)) return false; const p = T.pos(); T.put(p); out.add(n); where[n] = { p: p.clone(), t: 0, seen: false }; (S.run.flags.tidy ||= []).includes(n) || S.run.flags.tidy.push(n); ctx.bus.emit('scare:tidy', { n }); return true; },
    // Nothing numbered fits just now. One small thing all the same, and most of them take something away
    touch() {
      for (const n of when) if (!out.has(n.n) && unseen(n.n)) { api.tidy(n.n); return { k: n.n, pos: where[n.n].p }; }
      const a = ctx.rng() * 6.28, up = P.room !== 'outside', k = ctx.rng.pick(up ? ['still', 'settle', 'tap', 'sigh', 'still'] : ['still', 'pebble', 'still']), p = new V(P.x + Math.sin(a) * 2.4, P.y + (k === 'settle' ? 3.3 : k === 'sigh' ? 1.5 : .3), P.z + Math.cos(a) * 2.4), A = ctx.sys.audio;
      if (k === 'still') A?.hush?.(7); else if (k === 'settle') A?.play?.('wood_knock', { pos: p, gain: .3, rate: .55, ref: 2 }); else if (k === 'tap') A?.play?.('drip', { pos: p, gain: .5 }); else if (k === 'sigh') A?.play?.('tube_breath', { pos: ctx.sys.tower?.anchor?.('tube_' + P.room, p) || p, gain: .25, rate: .8, ref: 1.6 }); else A?.play?.('step_shell', { pos: p.setY(P.y).addScaledVector(v.set(Math.sin(a), 0, Math.cos(a)), 5), gain: .5, ref: 2 }); return { k, pos: k === 'still' ? null : p };
    },
    reset() {
      if (!asked) { asked = true; build(); } R.stopAll(); for (const n of out) THINGS[n].back(); out.clear(); mist.k = 0; mist.top = 0; t = 0; const n = S.run.night || 1, r = ctx.rng; when = (PLAN[n] || []).map((k, i) => ({ n: k, h: .9 + i * .7 + r() * 2.2 })); knockAt = n === 4 ? 1.7 + r() * .8 : 0;
      if (S.run.flags?.cleanSheets && S.run.flags.cleanSheets !== n || !S.run.flags?.cleanSheets) ctx.sys.bodies?.sheet?.('dirty'); D.hangMirror?.();
    },
    end() { R.stopAll(); },
    fixed(dt) {
      R.step(dt); const n = S.run.night || 1; fog(n, dt); if (!S.clock.running) return; if ((t += dt) < .5) return; t = 0; const h = S.clock.h;
      if (knockAt && h >= knockAt && h < 6 && D.calm && !ctx.sys.voice?.busy) { knockAt = 0; R.run(knocks({ ctx, state: S, sound: (k, o) => ctx.sys.audio?.play?.(k, o), caption: say }, 3, {}), 'knocks'); }
      for (const w of when) if (h >= w.h && !out.has(w.n) && D.calm && unseen(w.n)) api.tidy(w.n);
      for (const k of out) { const w = where[k]; if (!w.seen && level(THINGS[k].y) && D.seen(w.p, 4)) { w.t += .5; if (w.t >= 1) { w.seen = true; (S.run.flags.tidyFound ||= []).push(k); say(THINGS[k].text); } } }
    },
  };
  const unseen = (n) => { const T = THINGS[n]; return !level(T.y) && (!T.ok || T.ok()); };
  // The weather writes fog afresh every step; this only lifts it. Still: hardly any wind, no rain. It takes a minute and a half to climb, and half of that to go
  function fog(n, dt) {
    mist.still = W.wind < 3 && W.rain < .05 && W.storm < .25 && W.fog < .6; mist.k = Math.max(0, Math.min(1, mist.k + (mist.still ? dt / 90 : -dt / 45))); const e = mist.k * mist.k * (3 - 2 * mist.k), top = TOP + STOREY * n; mist.top = TOP - 3 + (top - TOP + 3) * e; if (e <= 0) return;
    W.fogTop += (mist.top - W.fogTop) * Math.min(1, e * 6); W.fog = Math.max(W.fog, (.15 + .015 * n) * e);
  }
  return api;
}
