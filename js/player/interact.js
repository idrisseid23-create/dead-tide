// Things you can use. add({id, pos, radius, label, hold, when, use, needLook, hand, cone}) -> remove(). See INTERFACES.md.
//   scene: true (the opening's own things, the tapes) wins over the everyday thing in the same place.
//   pos: Vector3 or fn(out) -> out. label: text or fn. hold: seconds, or fn. hand: 'L' | 'R' | 'both' | null which hand reaches (default left).
// near -> the current thing {id, label, hold, progress, pos} or null. progress 0..1. use(id) uses it at once (bots, tests); use(id, {check:false}) ignores when().
// tryUse(id) is a fair try for bots: it must be in reach, and holding takes its real time. Events: 'interact:start/stop/done'{id}.
import * as THREE from 'three';
export default function create(ctx) {
  const list = [], map = new Map(), S = ctx.state, P = S.player, I = S.input, v = new THREE.Vector3(), eye = new THREE.Vector3(), d = new THREE.Vector3(), fwd = new THREE.Vector3(), rayOut = { hit: false, dist: 0 }, msg = { id: '' }; let cur = null, prog = 0, tick = 0, held = null, done = false, forced = null, seenT = 0, armed = false;
  const view = { id: '', label: '', hold: 0, progress: 0, pos: new THREE.Vector3(), hand: 'L', item: null }, where = (it, o) => { const p = typeof it.pos === 'function' ? it.pos(o) : o.copy(it.pos); if (p && p !== o) o.copy(p); return o; }, sec = (it) => typeof it.hold === 'function' ? it.hold() : it.hold || 0;
  const ok = (it) => { try { return !it.when || !!it.when(); } catch (e) { if (!it.bad) { it.bad = true; console.warn('[interact] ' + it.id, e); } return false; } }, say = (n, it) => { msg.id = it.id; ctx.bus.emit('interact:' + n, msg); };
  function score(it, slack) { // smaller is better, -1 is out of reach
    where(it, v); d.copy(v).sub(eye); const l = d.length(), r = (it.radius ?? 1.6) + slack; if (Math.hypot(v.x - P.x, v.z - P.z) > r + .35 || l > r + 1.1) return -1; if (it.needLook === false) return 30 + l; const c = l > .01 ? d.dot(fwd) / l : 1, need = it.cone ?? Math.cos(Math.atan2(.34 + slack, Math.max(.35, l)) + .1); if (c < need) return -1; return (1 - c) * 24 + l * .6;
  }
  function clear(it) { where(it, v); d.copy(v).sub(eye); const l = d.length(); if (l < .5 || !ctx.sys.physics?.ray) return true; ctx.sys.physics.ray(eye, d, l, rayOut); return !rayOut.hit || rayOut.dist > l - (it.behind ?? .42); }
  const A = {
    list, get near() { return cur ? view : null; }, get progress() { return prog; }, get holding() { return !!held; },
    add(o) { const old = map.get(o.id); if (old) drop(old); const it = { ...o, off: false, scene: o.scene ?? /^(open\.|tape\d)/.test(o.id) }; list.push(it); map.set(o.id, it); return () => drop(it); }, has: (id) => map.has(id), can: (id) => { const it = map.get(id); return !!it && ok(it); }, get: (id) => map.get(id),
    use(id, o = {}) { const it = map.get(id); if (!it || o.check !== false && !ok(it)) return false; fire(it); return true; }, tryUse(id) { forced = id; return map.has(id); }, stop() { forced = null; },
    fixed(dt) {
      if (S.mode === 'title' || S.menu || P.caught > 0) { cur = null; prog = 0; held = null; return; } tick++; if (!I.use) { done = false; armed = true; } const tap = ctx.settings.hold === false; eye.set(P.x, P.y + P.eye, P.z); fwd.set(Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch));
      if (held) { // keep going while held, in reach and still wanted
        const it = held, go = forced === it.id || (tap ? !(I.usePressed && prog > 0) : I.use); if (!go || it.off || !ok(it) || score(it, .5) < 0) { held = null; prog = 0; say('stop', it); ctx.sys.body?.reach?.(null); } else { const n = sec(it); prog = Math.min(1, prog + dt / Math.max(.01, n)); view.progress = prog; where(it, view.pos); if (prog >= 1) { held = null; prog = 0; done = true; if (forced === it.id) forced = null; fire(it); } return; }
      }
      if (tick % 3 === 0 || !cur || cur.off) { // look for the best thing, ten times or more a second
        let best = null, bs = 1e9; for (let i = 0; i < list.length; i++) { const it = list[i]; if (forced && it.id !== forced) continue; let s = score(it, it === cur ? .12 : 0); if (s >= 0 && it.scene) s = Math.max(0, s - .02); if (s < 0 || s >= bs || !ok(it)) continue; if (it.needLook !== false && !forced && !clear(it)) continue; bs = s; best = it; } cur = best;
      } else if (cur && (!ok(cur) || score(cur, .15) < 0)) cur = null;
      if (!cur) { view.item = null; return; } const it = cur; view.id = it.id; view.label = typeof it.label === 'function' ? it.label() : it.label || ''; view.hold = sec(it); view.progress = 0; view.hand = it.hand === undefined ? 'L' : it.hand; view.item = it; where(it, view.pos);
      if ((I.usePressed || I.use && armed && !done && view.hold > 0 || forced === it.id) && !(done && I.use && !I.usePressed)) { armed = false; if (view.hold > 0) { held = it; prog = 0; say('start', it); if (view.hand) ctx.sys.body?.reach?.(view.pos, view.hand, view.hold); } else { done = true; if (forced === it.id) forced = null; fire(it); } }
    },
    reset() { cur = held = null; prog = 0; forced = null; },
  };
  function fire(it) { if (it.hand !== null && P.caught <= 0) ctx.sys.body?.reach?.(where(it, view.pos), it.hand || 'L', .35); try { it.use(); } catch (e) { console.error('[interact] use ' + it.id, e); ctx.errors?.push('interact ' + it.id + ': ' + (e.stack || e)); } say('done', it); }
  function drop(it) { const i = list.indexOf(it); if (i >= 0) list.splice(i, 1); if (map.get(it.id) === it) map.delete(it.id); it.off = true; if (held === it) { held = null; prog = 0; } if (cur === it) cur = null; }
  // anything that was added before this system existed
  if (ctx.workSpots) for (const q of ctx.workSpots.values?.() || []) A.add(q);
  return A;
}
