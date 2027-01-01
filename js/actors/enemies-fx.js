// What the dead do to the place around them: lamps that dip and go out, drops that fall upward past a window, bubbles in your flashlight,
// men cut out of the net lying on the stairs, the Diver's broken helmet.
//   makeFx(ctx, api) -> { fixed(dt), update(dt), reset(), warn(x,y,z,e), passing(e, speed, left), zones[], freed[], dark(x,y,z), has(h) }
// Owns state.player.light (0..1, is his flashlight burning: the Bloated and the Diver look for it) and counts state.player.lightOut down.
// Events in: lights:flicker{x,y,z,n}  lights:out{x,y,z,r,s}  tangle:free{who,e}  diver:open{e}  diver:face{e}.   Out: enemy:warn{x,y,z,e,in}  light:lost{on}
import { TOP, ROOMS, outerRadius } from '../core/map.js';
import { note } from '../game/lamp-spots.js';
const DECK = TOP + 21.6, EARLY = 5, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const DIP = (t) => t < .16 || t > .55 && t < .78;      // twice, then back
export function makeFx(ctx, api) {
  const S = ctx.state, P = S.player, bus = ctx.bus, T = ctx.THREE, V = T.Vector3, v = new V(), w = new V(), zones = [], drops = [], freed = [], off = new Map(), rooms = new Map(); let was = false, dipped = false, wins = null, bub = 0, helm = null;
  const DROP = { n: 2, spread: .25, speed: .5 }, BUB = { n: 1, speed: .18, spread: 1, size: .035, life: 2.6, alpha: .8 }, UPD = new V(0, 1, 0);
  const near = (z, p, y) => (p.x - z.x) ** 2 + (p.z - z.z) ** 2 + ((y ?? p.y) - z.y) ** 2 < z.r * z.r;
  bus.on('lights:flicker', ({ x, y = TOP + 1, z }) => zones.push({ x, y, z, r: 6.5, t: 0, end: .8, dip: true }));
  bus.on('lights:out', ({ x, y, z, r = 6, s = 8 }) => { zones.push({ x, y, z, r, t: 0, end: s, dip: false }); });
  bus.on('tangle:free', ({ who, e }) => free(who, e));
  bus.on('diver:open', ({ e }) => { if (e) e.pour = 7; });
  bus.on('diver:face', ({ e }) => { if (e) e.seenFace = true; });
  // the windows a climber can pass on the outside: asked once, when the tower is there
  function windows() { if (wins?.length) return wins; wins = []; for (const r of ROOMS) for (const k of ['a', 'b']) { const p = ctx.sys.tower?.anchor?.(`window_${r.id}_${k}_out`, w); if (p) wins.push({ a: Math.atan2(p.x, -p.z), x: p.x, y: p.y, z: p.z }); } return wins; }
  const fx = {
    zones, freed, drops, has: (h) => off.has(h), dark(x, y, z) { for (const q of zones) if (!q.dip && near(q, v.set(x, y, z))) return true; return false; },
    warn(x, y, z, e) { drops.push({ x, y, z, t: 0, s: 0 }); ctx.sys.audio?.play?.('drip', { pos: v.set(x, y, z), gain: .55 }); bus.emit('enemy:warn', { x, y, z, e, in: EARLY }); },
    // called every step for somebody on the wall, or walking up to it. left: seconds before he even starts to climb
    passing(e, speed, left = 0) {
      const rise = speed * 1.28 * .85, a = e.a, W = windows(), wide = ctx.sys.lamp?.climb?.breakGlass ? 1.25 : .5; e.told ??= 0;      // under 30% light he may edge sideways to a window to break it
      for (let i = 0; i < W.length; i++) { const q = W[i]; if (e.told & 1 << i || q.y < e.y || Math.abs(wrap(q.a - a)) > wide) continue; if (left + (q.y - e.y) / rise <= EARLY + .2) { e.told |= 1 << i; fx.warn(q.x, q.y + .2, q.z, e); } }
      if (!(e.told & 1 << 30) && left + (DECK - .55 - e.y) / rise + 1.7 <= EARLY + .2) { e.told |= 1 << 30; fx.warn(Math.sin(a) * 3.05, DECK + .9, -Math.cos(a) * 3.05, e); }
    },
    fixed(dt) {
      P.light = P.flash && P.battery > 0 && !P.noLight && P.caught <= 0 ? 1 : 0;
      if (P.lightOut > 0) { if (!was) { was = true; fx.on = P.flash; bus.emit('light:lost', { on: false }); } P.lightOut -= dt; P.flash = P.lightOut > .35 ? false : fx.on && Math.sin(P.lightOut * 60) > 0; if (P.lightOut <= 0) { P.lightOut = 0; was = false; P.flash = !!fx.on && P.caught <= 0; bus.emit('light:lost', { on: true }); } }
      let low = false; for (const q of zones) if (q.dip && DIP(q.t) && near(q, v.set(P.x, P.y + 1, P.z))) low = true; if (low && P.flash) { dipped = true; P.flash = false; } else if (!low && dipped) { dipped = false; if (!(P.lightOut > 0) && P.caught <= 0) P.flash = true; else fx.on = true; }
      for (let i = zones.length - 1; i >= 0; i--) if ((zones[i].t += dt) >= zones[i].end) zones.splice(i, 1);
      if (!zones.length && !off.size && !rooms.size) return;
      const H = ctx.sys.lights?.handles, tw = ctx.sys.tower; if (H) for (const h of H) { let dead = false; if (!h.pos) continue; for (const q of zones) if ((!q.dip || DIP(q.t)) && near(q, h.pos)) { dead = true; break; } if (dead) { if (!off.has(h)) off.set(h, h.on); h.on = false; } else if (off.has(h)) { h.on = off.get(h); off.delete(h); } }
      if (tw?.lightOff) for (const r of ROOMS) { let dead = false; if (r.id === 'lamp' || r.id === 'cellar') continue; for (const q of zones) if ((!q.dip || DIP(q.t)) && near(q, v.set(0, r.y + 2.2, 0))) { dead = true; break; } if (dead && !rooms.has(r.id)) { rooms.set(r.id, tw.lightOff[r.id]); tw.lightOff[r.id] = true; } else if (!dead && rooms.has(r.id)) { const o = rooms.get(r.id); rooms.delete(r.id); if (o) tw.lightOff[r.id] = o; else delete tw.lightOff[r.id]; } }
    },
    update(dt) {
      if (!ctx.renderer) return; const B = ctx.sys.particles; // the glass of a dead lamp goes dark with it
      if (off.size) { const R = ctx.sys.places?.parts; if (R) for (const k in R) { const m = R[k]; if (m?.mat?.emissiveIntensity !== undefined && m.light && off.has(m.light)) m.mat.emissiveIntensity = .02; } }
      for (let i = drops.length - 1; i >= 0; i--) { const q = drops[i]; q.t += dt; if (q.t > 4.2) { drops.splice(i, 1); continue; } if ((q.s -= dt) <= 0) { q.s = .09 + .12 * Math.abs(Math.sin(q.t * 13)); v.set(q.x + Math.sin(q.t * 31) * .22, q.y - .7 + Math.sin(q.t * 47) * .2, q.z + Math.cos(q.t * 27) * .22); B?.burst?.('drip_up', v, DROP); } }
      // the Diver is near: the beam in your hand fills with slow bubbles
      const k = P.bubbles || 0; if (k > .01 && P.flash) { bub += dt * (5 + 26 * k); ctx.camera.getWorldDirection(w); while (bub > 1) { bub -= 1; const r = 1 + 3.4 * Math.abs(Math.sin(bub * 91 + ctx.time.now * 13)), a = ctx.time.now * 37 + bub * 9; v.copy(ctx.camera.position).addScaledVector(w, r); v.x += Math.cos(a) * r * .2; v.z += Math.sin(a) * r * .2; v.y += Math.sin(a * 1.7) * r * .2 - .15; BUB.dir = UPD; BUB.size = .012 + .03 * Math.abs(Math.sin(a)); B?.burst?.('bubbles', v, BUB); } }
      for (const e of S.enemies) if (e.pour > 0 && !e.gone) { e.pour -= dt; if ((e.pourS = (e.pourS || 0) - dt) <= 0) { e.pourS = .05; w.set(Math.sin(e.yaw), -.15, -Math.cos(e.yaw)); v.set(e.x + w.x * .2, e.y + Math.max(.35, 1.66 - Math.max(0, 5.4 - e.pour) * .32), e.z + w.z * .2); B?.burst?.('drip', v, { n: Math.ceil(5 * Math.min(1, e.pour / 3)), dir: w, speed: 1.5, spread: .3, size: .035 }); } }
      for (const f of freed) { f.t += dt; if (!f.h) continue; if (f.t < 1.3) { const q = f.t / 1.3, s = q * q * (3 - 2 * q); f.h.root.position.set(f.x0 + (f.x - f.x0) * s, f.y0 + (f.y - f.y0) * s, f.z0 + (f.z - f.z0) * s); } else if (!f.laid) { f.laid = true; f.h.lyingPose = f.pose; f.h.play('fall', { loop: false, fade: .5 }); } else if (!f.set && f.t > 3.2) { f.set = true; f.h.pose(f.pose, .5); } }
    },
    reset() { for (const [h, o] of off) h.on = o; off.clear(); const tw = ctx.sys.tower; for (const [r, o] of rooms) if (tw?.lightOff) { if (o) tw.lightOff[r] = o; else delete tw.lightOff[r]; } rooms.clear(); zones.length = 0; drops.length = 0; P.lightOut = 0; P.bubbles = 0; was = dipped = false; for (const f of freed) f.h?.dispose?.(); freed.length = 0; },
  };
  // One man is out of the net. He steps clear, lies down on the floor below, and the tag in your hand is his.
  function free(who, e) {
    const B = ctx.sys.bodies, i = freed.length, p = B?.people?.[who - 1]; let fl = TOP; for (const r of ROOMS) if (r.id !== 'cellar' && r.y <= e.y + .4) fl = r.y; const a = Math.atan2(e.x, -e.z) + Math.PI * .8 + i * .62, r = 1.55 + (i % 2) * .35, f = { who, x: Math.sin(a) * r, y: fl, z: -Math.cos(a) * r, x0: e.x, y0: e.y, z0: e.z, t: 0, h: null, pose: i % 2 ? 'lie_line' : 'hands_folded' }; freed.push(f);
    ctx.after(1.6, () => note(ctx, B?.line?.(who) ?? '')); const men = e.human?.men; if (men) { const k = Math.max(0, Math.min(men.length - 1, 5 - e.men.length - 1)), m = men[k]; if (m) { m.root.visible = false; } }
    if (ctx.renderer && p) { const h = ctx.sys.humans?.spawn?.(p.model, { pos: v.set(e.x, e.y, e.z), yaw: a + Math.PI / 2, seed: who * 31 }); if (h) { h.play('walk_slow', { loop: true, fade: 0 }); h.root.name = 'freed ' + who; f.h = h; } }
  }
  return fx;
}
