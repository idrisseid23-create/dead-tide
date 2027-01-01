// The camera: at the eyes, 1.62 m up, softly tied to the body. Sway, breathing, lean, landing, shake, lids. Everything scales with settings.sway.
// settings.sway 0 leaves only the smoothing on stairs and the fall of the eye when he crouches.
import * as THREE from 'three';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2;
export function createView(ctx, { pos, prev, vel, gait, out, nerves }) {
  const S = ctx.state, P = S.player, cam = ctx.camera, e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), eye = new THREE.Vector3(pos.x, pos.y + 1.62, pos.z), at = new THREE.Vector3(), right = new THREE.Vector3(), ahead = new THREE.Vector3();
  let feetY = pos.y, feetV = 0, h = 1.62, dip = 0, dipV = 0, roll = 0, leanF = 0, breath = 0, bob = 0, amt = 0, t = 0, yaw0 = 0, turn = 0, jp = 0, jpV = 0, jr = 0, jrV = 0, bend = 0, lids = 0, blinkT = 3, blinkK = 0, cutNow = true, lowK = 0;
  const V = {
    eye, lids: 0, offset: new THREE.Vector3(), roll: 0, effort: 0, breath: 0, get eyeHeight() { return h; }, hold: null, tiltP: 0, tiltR: 0, // tilt: the boat under him. hold: {pos, quat, k} another piece of code may take the camera (being dragged, rowing)
    cut() { cutNow = true; dip = dipV = jp = jpV = jr = jrV = 0; }, land(v) { dipV -= Math.min(2.6, v * .33); nerves.shake = Math.min(1, nerves.shake + clamp((v - 4) * .07, 0, .5)); }, step(side, running) { dipV -= running ? .16 : .05; jrV += side * (running ? .09 : .02); },
    jolt(dx, dz, n) { const s = Math.sin(P.yaw), c = Math.cos(P.yaw), f = dx * s - dz * c, r = dx * c + dz * s, k = .35 + n * .05; jpV += f * k; jrV -= r * k; }, blink() { blinkK = 1; },
    update(dt) {
      t += dt; const a = ctx.flags.manual || ctx.alpha === undefined ? 1 : ctx.alpha, sway = ctx.settings.sway ?? 1, k = (r) => 1 - Math.exp(-r * dt); at.copy(prev).lerp(pos, a);
      // stairs are felt in the legs, not in the picture: the eye follows the feet through a spring
      if (cutNow || Math.abs(at.y - feetY) > 1.2) { feetY = at.y; feetV = 0; } else if (out.grounded) { const w = P.stairs ? 11 : 15, acc = (at.y - feetY) * w * w - 2 * w * feetV; const n = Math.max(1, Math.ceil(dt / .012)), s = dt / n; for (let i = 0; i < n; i++) { const ac = i ? (at.y - feetY) * w * w - 2 * w * feetV : acc; feetV += ac * s; feetY += feetV * s; } } else { feetY = at.y; feetV = 0; }
      const tall = (P.crouch ? 1.02 : 1.62) - P.sink * .9 - (P.carry === 'body' ? .22 : P.carry === 'can' ? .05 : 0) - (P.tired > .3 ? (P.tired - .3) * .09 : 0); h += (tall - h) * (cutNow ? 1 : k(P.crouch ? 9 : 7));
      const sp = gait.speed, want = out.grounded ? clamp(sp / 3, 0, 1.7) : 0; amt += (want - amt) * k(7); const ph = gait.phase * TAU;
      const effort = V.effort += ((1 - P.stamina) * .9 + (P.hp < 40 ? (40 - P.hp) / 60 : 0) + P.fear * .005 - V.effort) * k(1.2); breath += dt * (.22 + .34 * clamp(effort, 0, 1)) * TAU; V.breath = Math.sin(breath);
      const run = gait.running ? 1.35 : 1, by = (-Math.cos(ph * 2) * .5 - .1) * .03 * amt * run * sway, bx = Math.sin(ph) * .017 * amt * run * sway, br = (Math.sin(breath) * (.0032 + .009 * effort)) * sway; bob = by;
      dipV += (-dip * 130 - dipV * 15) * dt; dip = clamp(dip + dipV * dt, -.34, .08); jpV += (-jp * 90 - jpV * 13) * dt; jp += jpV * dt; jrV += (-jr * 90 - jrV * 13) * dt; jr += jrV * dt;
      let dy = P.yaw - yaw0; yaw0 = P.yaw; if (dy > 3) dy -= TAU; else if (dy < -3) dy += TAU; turn += ((dt ? clamp(dy / dt, -5, 5) : 0) - turn) * k(6);
      const sn = Math.sin(P.yaw), cs = Math.cos(P.yaw), side = vel.x * cs + vel.z * sn, fwd = vel.x * sn - vel.z * cs, wl = (P.windPush || 0) * (1 - P.lee); roll += ((side * -.0052 - turn * .0042 * clamp(sp, 0, 3) * .4) * sway - roll) * k(6); leanF += (clamp(fwd, -2, 5) * .0024 * sway - leanF) * k(4);
      const sh = nerves.shake * nerves.shake * (.3 + .7 * sway), cold = clamp(P.cold / 100 - .45, 0, .55) * .0045 * sway + clamp(P.fear / 100 - .5, 0, .5) * .004 * sway, n1 = Math.sin(t * 31.3) * .6 + Math.sin(t * 53.7 + 1) * .4, n2 = Math.sin(t * 37.1 + 2) * .6 + Math.sin(t * 61.9) * .4, slow1 = Math.sin(t * .61) * .6 + Math.sin(t * 1.37 + .7) * .4, slow2 = Math.sin(t * .47 + 2) * .6 + Math.sin(t * 1.13) * .4;
      right.set(cs, 0, sn); ahead.set(sn, 0, -cs); const low = clamp(-P.pitch - .5, 0, 1); lowK += (low - lowK) * k(12); // looking down, the neck bends forward and the eyes move over the chest
      eye.set(at.x, feetY + h, at.z).addScaledVector(right, bx + sh * n1 * .02).addScaledVector(ahead, .11 + (bend += ((S.lamp.beam.held ? .14 : 0) - bend) * k(4)) + lowK * .08 + leanF * .6); eye.y += by + br + dip + sh * n2 * .015 - lowK * .03;
      const wob = (.0016 + .004 * effort) * sway; e.set(P.pitch + slow1 * wob + br * .35 + jp + sh * n2 * .05 + cold * n1 - leanF + dip * .12 + (P.boat ? 0 : wl * .01 * slow1) + V.tiltP, -P.yaw + slow2 * wob + sh * n1 * .04 + cold * n2, roll + jr + sh * n2 * .05 + Math.sin(ph) * .0042 * amt * run * sway + wl * .016 * slow2 * sway + V.tiltR, 'YXZ');
      q.setFromEuler(e); const H = V.hold; if (H && H.k > 0) { eye.lerp(H.pos, H.k); q.slerp(H.quat, H.k); } cam.position.copy(eye); cam.quaternion.copy(q); V.roll = e.z;
      // lids: sleep coming, and an ordinary blink now and then
      blinkT -= dt; if (blinkT < 0) { blinkT = 3.5 + 4 * Math.abs(Math.sin(t * 7.7)); if (P.tired > .12) blinkK = .8; } blinkK = Math.max(0, blinkK - dt * 5.5); const tz = clamp((P.tired - .05) / .95, 0, 1), flut = tz > .2 && tz < .9 ? Math.max(0, Math.sin(t * 1.9) * .18 + Math.sin(t * .7) * .12) : 0; lids += (clamp(tz * 1.04 - flut, 0, 1) - lids) * k(5); V.lids = Math.max(lids, blinkK > 0 ? Math.sin(Math.min(1, blinkK) * Math.PI) * .9 : 0); cutNow = false;
    },
  };
  return V;
}
