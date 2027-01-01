// Legs and boots: a boot that is down stays exactly where it landed until it lifts; the other swings to where the next step will fall.
// Ground height and slope under each boot come from physics.foot, so knees bend for stairs, rock and sand. Standing still, the feet shuffle round after the body.
import * as THREE from 'three';
import { basis } from './body_rig.js';
const V = () => new THREE.Vector3(), clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (t) => t * t * (3 - 2 * t), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), OFF = { L: 0, R: .5 }, SIDE = { L: -1, R: 1 };
export function createLegs(ctx, rig) {
  const P = ctx.state.player, mk = () => ({ p: V(), n: new THREE.Vector3(0, 1, 0), yaw: 0, from: V(), fromYaw: 0, fromN: V(), to: V(), toN: V(), down: true, lift: 0, pitch: 0, s: 0, step: -1, at: V(), ank: V(), q: new THREE.Quaternion(), pole: V(), use: false }), F = { L: mk(), R: mk() }, a = V(), b = V(), c = V(), pole = V(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), feet = { y: 0, nx: 0, ny: 1, nz: 0 }; let fresh = true, slide = 0, drop = 0;
  const ground = (x, z, y, out, n) => { const g = ctx.sys.physics?.foot?.(x, z, y + .05); if (g && Math.abs(g.y - y) < .55) { out.set(x, g.y, z); n.set(g.nx, g.ny, g.nz); if (n.y < .6) n.set(0, 1, 0); } else { out.set(x, y, z); n.set(0, 1, 0); } out.y -= P.surface === 'sand' ? Math.min(.012, P.sink) + P.sink * .9 : 0; return out; };
  return {
    F, cut() { fresh = true; }, get slide() { return slide; }, get drop() { return drop; },
    update(dt, o) {
      const pl = ctx.sys.player, g = pl.gait, pos = pl.pos, v = pl.vel, sp = g.speed, sn = Math.sin(o.yaw), cs = Math.cos(o.yaw), moving = sp > .12 && pl.out.grounded && !P.swim, duty = g.running ? .34 : .56, T = sp > .05 ? 2 * g.stride / sp : 1; slide = 0;
      for (const s of ['L', 'R']) {
        const f = F[s]; f.use = false; const k = SIDE[s], wide = (.095 + o.low * .05) * k, rx = pos.x + cs * wide, rz = pos.z + sn * wide, yaw = o.yaw + k * .12;
        if (fresh) { ground(rx, rz, pos.y, f.p, f.n); f.yaw = yaw; f.down = true; f.step = -1; f.pitch = 0; }
        if (o.caught) { const kick = Math.max(0, Math.sin(ctx.time.now * (2.1 + pl.caughtInfo.struggle * 4) + k * 1.5)); a.copy(o.feet); b.copy(rig.hip[s]).addScaledVector(a, rig.len.leg * (.97 - .22 * kick)); b.y = Math.max(ctx.sys.physics?.terrain?.(b.x, b.z) ?? -9, rig.hip[s].y - .35) + .07 + kick * .10; b.x += -a.z * k * .06; b.z += a.x * k * .06; pole.set(0, 1, 0); c.copy(a).negate(); basis(X.set(-a.z, 0, a.x).multiplyScalar(-1), c, q); rig.limb(s, false, b, pole, q); X.set(1, 0, 0); fresh = true; continue; }
        if (P.boat || P.swim || !pl.out.grounded && pl.view) { // sitting, treading water or falling
          const t = ctx.time.now, y = P.boat ? -.50 : P.swim ? -.72 + .10 * Math.sin(t * 3 + k * 1.57) : -.80, z = P.boat ? .52 : P.swim ? .18 * Math.sin(t * 3 + k * 1.57) : .12 * k + .1; b.copy(rig.hip[s]); b.x += sn * z + cs * k * .05; b.z += -cs * z + sn * k * .05; b.y += y; pole.set(sn, .5, -cs); q.setFromEuler(E.set(P.boat ? .15 : -.5, -yaw, 0, 'YXZ')); rig.limb(s, false, b, pole, q); f.p.copy(b); f.p.y -= rig.ankle; f.n.set(0, 1, 0); f.yaw = yaw; f.down = false; f.step = -1; f.s = 1; f.from.copy(f.p); f.fromYaw = yaw; f.fromN.copy(f.n); f.lift = 0; continue;
        }
        if (moving) {
          f.step = -1; const u = (g.phase - OFF[s] + 1) % 1, yw = sp > .6 && v.x * sn - v.z * cs > 0 ? yaw : yaw;
          if (u < duty && f.down) { const late = (u - duty * .45) / (duty * .55); f.lift = 0; f.pitch = late > 0 ? -ease(late) * (.82 + .1 * (g.running ? 1 : 0)) : Math.max(0, .22 * (1 - u / .08)); a.set(pos.x - f.p.x, 0, pos.z - f.p.z); if (a.length() > g.stride * .95 + .12) { f.down = false; f.from.copy(f.p); f.fromYaw = f.yaw; f.fromN.copy(f.n); f.s0 = u; } }
          else { if (f.down) { f.down = false; f.from.copy(f.p); f.fromYaw = f.yaw; f.fromN.copy(f.n); f.s0 = Math.max(duty, 0); } const s0 = duty, x = u >= duty ? clamp((u - s0) / (1 - s0), 0, 1) : 1, left = u >= duty ? (1 - u) * T : 0, ahead = left + duty * T * .36; if (u < duty && !f.down) { /* just landed */ f.down = true; if (!f.to.lengthSq()) ground(rx, rz, pos.y, f.to, f.toN); f.p.copy(f.to); f.n.copy(f.toN); f.yaw = f.toYaw ?? yw; f.lift = 0; f.pitch = .2; }
            else { ground(rx + v.x * ahead, rz + v.z * ahead, pos.y + (x > .5 ? 0 : 0), f.to, f.toN); f.toYaw = yw; const e = ease(x); f.p.lerpVectors(f.from, f.to, e); f.n.lerpVectors(f.fromN, f.toN, e).normalize(); f.yaw = f.fromYaw + wrap(yw - f.fromYaw) * e; f.lift = Math.sin(Math.PI * Math.pow(x, .8)) * ((g.running ? .17 : .075) + Math.max(0, Math.abs(f.to.y - f.from.y)) * .55 + Math.min(.1, P.sink * .6)); f.pitch = x < .5 ? -.86 * (1 - x * 1.8) : .28 * (x - .5) * 2; } }
        } else if (f.step >= 0) { f.step += dt / .34; const e = ease(Math.min(1, f.step)); f.p.lerpVectors(f.from, f.to, e); f.n.lerpVectors(f.fromN, f.toN, e).normalize(); f.yaw = f.fromYaw + wrap(f.toYaw - f.fromYaw) * e; f.lift = Math.sin(Math.PI * Math.min(1, f.step)) * .05; f.pitch = -.2 * Math.sin(Math.PI * Math.min(1, f.step)); if (f.step >= 1) { f.step = -1; f.down = true; f.lift = f.pitch = 0; } }
        else { f.pitch *= Math.exp(-dt * 12); const other = F[s === 'L' ? 'R' : 'L']; f.lift *= Math.exp(-dt * 14); a.set(f.p.x - rx, 0, f.p.z - rz); if ((a.length() > .13 || Math.abs(wrap(f.yaw - yaw)) > .5 || !f.down) && other.step < 0) { f.from.copy(f.p); f.fromYaw = f.yaw; f.fromN.copy(f.n); ground(rx, rz, pos.y, f.to, f.toN); f.toYaw = yaw; f.step = 0; f.down = false; } else if (f.down) ground(f.p.x, f.p.z, f.p.y + .0, f.p, f.n); }
        if (f.down && f.was && !fresh) slide = Math.max(slide, Math.hypot(f.p.x - f.at.x, f.p.z - f.at.z)); f.was = f.down; f.at.copy(f.p);
        // boot to ankle: tilt with the ground, roll over heel and toe
        q.setFromUnitVectors(UP, f.n); q2.setFromEuler(E.set(f.pitch, -f.yaw, 0, 'YXZ')); q.multiply(q2); b.set(0, rig.ankle, f.pitch < 0 ? .0 : 0); c.set(0, 0, f.pitch < 0 ? -.13 : .07); a.copy(b).sub(c).applyQuaternion(q); q2.setFromEuler(E.set(0, -f.yaw, 0, 'YXZ')); c.applyQuaternion(q2); b.copy(f.p).add(c).add(a); b.y += f.lift; // turns about the ball of the foot, or the heel
        f.pole.set(sn + cs * k * .12, .12, -cs + sn * k * .12); f.ank.copy(b); f.q.copy(q); f.use = true;
      }
      // the hips come down as far as the longer leg needs, as they do in a real stride. The eyes keep their own height
      let need = 0; const reach = rig.len.leg * .99; for (const s of ['L', 'R']) { const f = F[s], h = rig.hip[s]; if (!f.use) continue; const d2 = (f.ank.x - h.x) ** 2 + (f.ank.z - h.z) ** 2, n = h.y - f.ank.y - Math.sqrt(Math.max(.16, reach * reach - d2)); if (n > 0) need = Math.max(need, n * (f.down ? 1 : clamp(1 - f.lift * 9, 0, 1))); }
      need = Math.min(.30, need); drop = fresh ? need : need > drop ? Math.min(need, drop + dt * 5) : Math.max(need, drop - dt * .9); if (drop > .001) { rig.root.position.y -= drop; rig.core(); }
      for (const s of ['L', 'R']) { const f = F[s]; if (!f.use) continue; rig.limb(s, false, f.ank, f.pole, f.q); const toe = rig.B['toe' + s]; if (toe) toe.quaternion.setFromAxisAngle(X, f.pitch < -.05 && f.lift < .03 ? -f.pitch * .8 : 0); }
      fresh = false;
    },
  };
}
const E = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0);
