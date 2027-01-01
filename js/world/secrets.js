// SECRETS: what happens at the places outside. Each place has a small file of its own (secrets-*.js); this one starts them, hands out shared helpers
// and keeps what must be remembered. Run things live in state.run.flags, permanent ones in state.perm, tonight's in the files themselves.
// API (ctx.sys.secrets): dock, rock, home, throat, pools, yard, land, morgue   the parts, each with what tests need to read
//      climb({pts:[[x,y,z]..], s, sound, done, yaw})  carries the keeper along a ladder or a rope in s seconds; climbing -> bool
//      snapshot() / restore(o) for the half-night save (also carried by spots.snapshot, see js/story/spots.js)
import { makeSpots, anchorPos } from '../game/lamp-spots.js';
import { cutGround } from './secrets-cut.js';
import throat from './secrets-throat.js'; import pools from './secrets-pools.js'; import dock from './secrets-dock.js'; import rock from './secrets-rock.js'; import home from './secrets-home.js'; import yard from './secrets-yard.js'; import land from './secrets-land.js'; import morgue from './secrets-morgue.js';
const MAKE = { throat, pools, dock, rock, home, yard, land, morgue };

export default function create(ctx) {
  const S = ctx.state, P = S.player, T = ctx.THREE, v = new T.Vector3(), parts = {}, list = []; let ride = null;
  const h = {
    ctx, S, P, T, bus: ctx.bus, draw: !!ctx.renderer, add: makeSpots(ctx).add, get night() { return S.run.night; }, get f() { return S.run.flags; }, get on() { return S.mode === 'night' || S.mode === 'opening' || S.mode === 'dawn'; },
    at: (names, x, y, z, sys = 'places') => anchorPos(ctx, sys, names, x, y, z), fix: (x, y, z) => (o) => o.set(x, y, z),
    snd(n, x, y, z, o) { return ctx.sys.audio?.play?.(n, { ...(x === undefined ? {} : { pos: new T.Vector3(x, y, z) }), ...o }); },
    note: (text) => ctx.bus.emit('sound:key', { text }), log: (t) => { (S.run.log ||= []).push(t); }, page: (text) => ctx.sys.ui?.open?.('page', { text }),
    dist: (x, z) => Math.hypot(P.x - x, P.z - z), eyeDist: (x, z) => Math.hypot(ctx.camera.position.x - x, ctx.camera.position.z - z),
    beam: (x, y, z, r = 1) => ctx.sys.lamp?.beamHits?.(v.set(x, y, z), r) ?? 0,
    // does the flashlight fall on this spot? cos = how wide a cone counts
    flash(x, y, z, range = 9, cos = .93) { if (!P.flash || P.battery <= 0) return false; const dx = x - P.x, dy = y - P.y - (P.crouch ? 1 : 1.55), dz = z - P.z, d = Math.hypot(dx, dy, dz); if (d > range) return false; const c = Math.cos(P.pitch); return dx * Math.sin(P.yaw) * c + dy * Math.sin(P.pitch) - dz * Math.cos(P.yaw) * c > d * cos; },
    climb(o) { let L = 0; const a = o.pts, len = [0]; for (let i = 1; i < a.length; i++) len.push(L += Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1], a[i][2] - a[i - 1][2])); ride = { ...o, len, L, t: 0, beat: 0 }; ctx.sys.player?.freeze?.(true, { look: true }); if (o.yaw !== undefined) { P.yaw = o.yaw; } },
    get climbing() { return !!ride; },
    mesh(geo, mat, parent) { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; (parent || ctx.scene).add(m); return m; },
  };
  const api = {
    h, climb: h.climb, get climbing() { return !!ride; }, get ride() { return ride; },
    async init() {
      if (ctx.renderer) try { cutGround(ctx); } catch (e) { ctx.errors.push('secrets cut: ' + e.message); }
      for (const k in MAKE) { const p = MAKE[k](h); parts[k] = api[k] = p; list.push(p); try { await p.init?.(); } catch (e) { ctx.errors.push('secrets ' + k + ': ' + (e.stack || e)); } }
    },
    reset() { ride = null; for (const p of list) p.reset?.(); },
    fixed(dt) {
      if (ride) { // hand over hand
        const r = ride; r.t += dt; const u = Math.min(1, r.t / r.s), d = u * r.L; let i = 1; while (i < r.len.length - 1 && r.len[i] < d) i++; const a = r.pts[i - 1], b = r.pts[i], k = (d - r.len[i - 1]) / Math.max(1e-6, r.len[i] - r.len[i - 1]); ctx.sys.player?.teleport?.(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
        if (r.sound && (r.beat -= dt) <= 0) { r.beat = r.every || .55; h.snd(r.sound, P.x, P.y + 1, P.z, { gain: r.gain ?? .5 }); } r.tick?.(u); if (P.hp <= 0 || P.caught > 0) { ride = null; ctx.sys.player?.freeze?.(false); } else if (u >= 1) { ride = null; if (!r.hold) ctx.sys.player?.freeze?.(false); r.done?.(); }
      }
      for (let i = 0; i < list.length; i++) list[i].fixed?.(dt);
    },
    update(dt) { for (let i = 0; i < list.length; i++) list[i].update?.(dt); },
    snapshot() { const o = {}; for (const k in parts) { const s = parts[k].snapshot?.(); if (s !== undefined) o[k] = s; } return o; },
    restore(o) { if (o) for (const k in parts) if (o[k] !== undefined) parts[k].restore?.(o[k]); },
  };
  return api;
}
