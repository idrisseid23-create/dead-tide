import "../core/part-M3WFDSJA.js";

// js/player/interact.js
import * as THREE from "three";
function create(ctx) {
  const list = [], map = /* @__PURE__ */ new Map(), S = ctx.state, P = S.player, I = S.input, v = new THREE.Vector3(), eye = new THREE.Vector3(), d = new THREE.Vector3(), fwd = new THREE.Vector3(), rayOut = { hit: false, dist: 0 }, msg = { id: "" };
  let cur = null, prog = 0, tick = 0, held = null, done = false, forced = null, seenT = 0, armed = false;
  const view = { id: "", label: "", hold: 0, progress: 0, pos: new THREE.Vector3(), hand: "L", item: null }, where = (it, o) => {
    const p = typeof it.pos === "function" ? it.pos(o) : o.copy(it.pos);
    if (p && p !== o) o.copy(p);
    return o;
  }, sec = (it) => typeof it.hold === "function" ? it.hold() : it.hold || 0;
  const ok = (it) => {
    try {
      return !it.when || !!it.when();
    } catch (e) {
      if (!it.bad) {
        it.bad = true;
        console.warn("[interact] " + it.id, e);
      }
      return false;
    }
  }, say = (n, it) => {
    msg.id = it.id;
    ctx.bus.emit("interact:" + n, msg);
  };
  function score(it, slack) {
    where(it, v);
    d.copy(v).sub(eye);
    const l = d.length(), r = (it.radius ?? 1.6) + slack;
    if (Math.hypot(v.x - P.x, v.z - P.z) > r + 0.35 || l > r + 1.1) return -1;
    if (it.needLook === false) return 30 + l;
    const c = l > 0.01 ? d.dot(fwd) / l : 1, need = it.cone ?? Math.cos(Math.atan2(0.34 + slack, Math.max(0.35, l)) + 0.1);
    if (c < need) return -1;
    return (1 - c) * 24 + l * 0.6;
  }
  function clear(it) {
    where(it, v);
    d.copy(v).sub(eye);
    const l = d.length();
    if (l < 0.5 || !ctx.sys.physics?.ray) return true;
    ctx.sys.physics.ray(eye, d, l, rayOut);
    return !rayOut.hit || rayOut.dist > l - (it.behind ?? 0.42);
  }
  const A = {
    list,
    get near() {
      return cur ? view : null;
    },
    get progress() {
      return prog;
    },
    get holding() {
      return !!held;
    },
    add(o) {
      const old = map.get(o.id);
      if (old) drop(old);
      const it = { ...o, off: false, scene: o.scene ?? o.id.startsWith("open.") };
      list.push(it);
      map.set(o.id, it);
      return () => drop(it);
    },
    has: (id) => map.has(id),
    can: (id) => {
      const it = map.get(id);
      return !!it && ok(it);
    },
    get: (id) => map.get(id),
    use(id, o = {}) {
      const it = map.get(id);
      if (!it || o.check !== false && !ok(it)) return false;
      fire(it);
      return true;
    },
    tryUse(id) {
      forced = id;
      return map.has(id);
    },
    stop() {
      forced = null;
    },
    fixed(dt) {
      if (S.mode === "title" || S.menu || P.caught > 0) {
        cur = null;
        prog = 0;
        held = null;
        return;
      }
      tick++;
      if (!I.use) {
        done = false;
        armed = true;
      }
      const tap = ctx.settings.hold === false;
      eye.set(P.x, P.y + P.eye, P.z);
      fwd.set(Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch));
      if (held) {
        const it2 = held, go = forced === it2.id || (tap ? !(I.usePressed && prog > 0) : I.use);
        if (!go || it2.off || !ok(it2) || score(it2, 0.5) < 0) {
          held = null;
          prog = 0;
          say("stop", it2);
          ctx.sys.body?.reach?.(null);
        } else {
          const n = sec(it2);
          prog = Math.min(1, prog + dt / Math.max(0.01, n));
          view.progress = prog;
          where(it2, view.pos);
          if (prog >= 1) {
            held = null;
            prog = 0;
            done = true;
            if (forced === it2.id) forced = null;
            fire(it2);
          }
          return;
        }
      }
      if (tick % 3 === 0 || !cur || cur.off) {
        let best = null, bs = 1e9;
        for (let i = 0; i < list.length; i++) {
          const it2 = list[i];
          if (forced && it2.id !== forced) continue;
          let s = score(it2, it2 === cur ? 0.12 : 0);
          if (s >= 0 && it2.scene) s = Math.max(0, s - 0.02);
          if (s < 0 || s >= bs || !ok(it2)) continue;
          if (it2.needLook !== false && !forced && !clear(it2)) continue;
          bs = s;
          best = it2;
        }
        cur = best;
      } else if (cur && (!ok(cur) || score(cur, 0.15) < 0)) cur = null;
      if (!cur) {
        view.item = null;
        return;
      }
      const it = cur;
      view.id = it.id;
      view.label = typeof it.label === "function" ? it.label() : it.label || "";
      view.hold = sec(it);
      view.progress = 0;
      view.hand = it.hand === void 0 ? "L" : it.hand;
      view.item = it;
      where(it, view.pos);
      if ((I.usePressed || I.use && armed && !done && view.hold > 0 || forced === it.id) && !(done && I.use && !I.usePressed)) {
        armed = false;
        if (view.hold > 0) {
          held = it;
          prog = 0;
          say("start", it);
          if (view.hand) ctx.sys.body?.reach?.(view.pos, view.hand, view.hold);
        } else {
          done = true;
          if (forced === it.id) forced = null;
          fire(it);
        }
      }
    },
    reset() {
      cur = held = null;
      prog = 0;
      forced = null;
    }
  };
  function fire(it) {
    if (it.hand !== null && P.caught <= 0) ctx.sys.body?.reach?.(where(it, view.pos), it.hand || "L", 0.35);
    try {
      it.use();
    } catch (e) {
      console.error("[interact] use " + it.id, e);
      ctx.errors?.push("interact " + it.id + ": " + (e.stack || e));
    }
    say("done", it);
  }
  function drop(it) {
    const i = list.indexOf(it);
    if (i >= 0) list.splice(i, 1);
    if (map.get(it.id) === it) map.delete(it.id);
    it.off = true;
    if (held === it) {
      held = null;
      prog = 0;
    }
    if (cur === it) cur = null;
  }
  if (ctx.workSpots) for (const q of ctx.workSpots.values?.() || []) A.add(q);
  return A;
}
export {
  create as default
};
