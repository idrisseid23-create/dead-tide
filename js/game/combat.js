// Swinging, shooting and throwing. Owns no state but the cooldown. Hands and model are drawn by player/body.js, which listens to player:swing.
// Flash, smoke, bolt, burning flare and water are drawn by combat-fx.js. The bat's 3 m and the bolt's 6 s are worked by money-traps.js from player:hit.
// Events: player:swing{weapon, time} when a blow starts, player:hit{weapon, e} when it lands, player:shot{weapon}, player:empty{weapon}
import { WEAPONS } from './money.js';
import { makeCombatFx } from './combat-fx.js';
export default function create(ctx) {
  const S = ctx.state, P = S.player, bus = ctx.bus, V = ctx.THREE.Vector3, ray = { origin: new V(), dir: new V() }, v = new V(); let cool = 0, pend = 0, blow = null, flares = []; const fx = makeCombatFx(ctx);
  const aim = () => { ray.origin.set(P.x, P.y + (P.crouch ? 1 : 1.62), P.z); const c = Math.cos(P.pitch || 0); ray.dir.set(Math.sin(P.yaw) * c, Math.sin(P.pitch || 0), -Math.cos(P.yaw) * c); };
  const api = {
    get busy() { return cool > 0; }, flares, fx,
    canSwing: () => cool <= 0 && !P.frozen && !P.carry && P.caught <= 0 && !S.menu && !S.choosing && !S.lamp.beam.held && ['night', 'opening'].includes(S.mode),
    swing() {
      const w = S.run.weapon; if (!w || !api.canSwing()) return false; const q = WEAPONS[w]; if (!q) return false;
      if (q.ammo) { if (!(S.run.ammo[q.ammo] > 0)) { cool = .5; bus.emit('player:empty', { weapon: w }); ctx.sys.audio?.play?.('click'); return false; } S.run.ammo[q.ammo]--; cool = q.every; bus.emit('player:shot', { weapon: w }); ctx.sys.audio?.play?.(w === 'shotgun' ? 'shotgun' : w === 'flare' ? 'flare' : 'harpoon'); ctx.sys.player?.shake?.(w === 'shotgun' ? .5 : .2); shoot(w, q); return true; }
      cool = q.every; pend = q.every * .3; blow = w; bus.emit('player:swing', { weapon: w, time: q.every }); ctx.sys.audio?.play?.('swing', { gain: .6 }); return true;
    },
    reset() { cool = pend = 0; blow = null; for (const f of flares) f.h?.remove?.(); flares.length = 0; fx.reset(); },
    update(dt) { fx.update(dt); },
    fixed(dt) {
      if (cool > 0) cool -= dt; if (S.input.firePressed && !aimingAtBody()) api.swing();
      if (pend > 0 && (pend -= dt) <= 0 && blow) { aim(); const q = WEAPONS[blow], e = ctx.sys.enemies?.hit?.(ray, ctx.sys.money?.damageOf?.(blow) ?? q.dmg, { reach: blow === 'axe' ? 2.1 : 1.9, arc: .6, weapon: blow }); if (e) { fx.blow(blow, e); bus.emit('player:hit', { weapon: blow, e }); ctx.sys.player?.shake?.(.12); if (q.breaks) for (const o of S.enemies) if (o.state === 'hold') { o.state = 'chase'; o.t = -1; } } blow = null; }
      for (let i = flares.length - 1; i >= 0; i--) { const f = flares[i]; f.t -= dt; if (f.fly) { f.vy -= 9.81 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; const g = ctx.sys.ground?.heightAt?.(f.x, f.z) ?? -1; if (f.y < Math.max(g, 0) + .05) { f.y = Math.max(g, 0) + .05; f.fly = false; light(f); } else stop(f, g, dt); } if (f.h) f.h.pos.set(f.x, f.y + .3, f.z); if (f.t <= 0) { f.h?.remove?.(); flares.splice(i, 1); } }
    },
  };
  const aimingAtBody = () => { const b = ctx.sys.bodies?.current; return !!b && b.phase === 'open' && P.pitch < -.3; };   // that blow belongs to the body system
  function light(f) { for (const t of S.run.placed || []) if (t.kind === 'oil' && Math.hypot(t.x - f.x, t.z - f.z) < 2.5 && Math.abs(t.y - f.y) < 2) { t.lit = 6; bus.emit('trap:lit', { trap: t }); } }
  function shoot(w, q) {
    aim(); const reach = w === 'shotgun' ? q.range : w === 'flare' ? 14 : 22, e = ctx.sys.enemies?.hit?.(ray, ctx.sys.money?.damageOf?.(w) ?? q.dmg, { reach, arc: w === 'shotgun' ? 2.5 : .5, weapon: w }); fx.shot(w, ray, e); if (e) { bus.emit('player:hit', { weapon: w, e }); if (q.pin && !e.gone && !['fall', 'down'].includes(e.state) && e.type !== 'crowe' && !e.pin) ctx.sys.enemies.pin(e, q.pin); }
    if (w === 'flare') { const f = { x: ray.origin.x + ray.dir.x * .5, y: ray.origin.y, z: ray.origin.z + ray.dir.z * .5, vx: ray.dir.x * 15, vy: ray.dir.y * 15 + 2, vz: ray.dir.z * 15, t: q.lasts, fly: true, h: null }; if (e) { f.x = e.x; f.y = e.y + .2; f.z = e.z; f.fly = false; light(f); } f.h = ctx.renderer && ctx.sys.lights?.practical?.({ pos: v.set(f.x, f.y, f.z).clone(), color: '#ff6a4a', intensity: 40, flicker: .35, range: 12, halo: 2 }); flares.push(f); fx.flare(f); }
  }
  // a wall, a floor, a stair: the flare drops where it meets one
  const ro = { hit: false, dist: 0 }, d2 = new V(); function stop(f, g, dt) { const ph = ctx.sys.physics; if (!ph?.ray) return; const l = Math.hypot(f.vx, f.vy, f.vz) || 1; d2.set(f.vx / l, f.vy / l, f.vz / l); v.set(f.x, f.y, f.z); ph.ray(v, d2, l * dt + .06, ro); if (!ro.hit) return; f.vx *= -.12; f.vz *= -.12; if (f.vy < 0 && d2.y < -.6) { f.y -= Math.max(0, ro.dist - .05); f.fly = false; light(f); } else f.vy = Math.min(f.vy, 0) * .3; }
  return api;
}
