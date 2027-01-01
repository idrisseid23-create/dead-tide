// The rowing boat. W pulls both oars, A or D one oar, S backs water. Each stroke is a push and a glide; the boat drifts, turns and rides the real waves.
// 116 m from the dock to the wreck takes about 54 s (41 with better oars). Places may own a boat model named 'rowboat'; it is moved here while you row.
// Spots: 'boat.take' (Night 4, or any night with the hull patch), 'boat.leave' near a landing. Events: 'boat:take' 'boat:leave'{at} 'boat:stroke'{side,k} 'boat:bump'.
import * as THREE from 'three';
import { coast, groundHeight } from '../world/ground.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, PERIOD = 2.1, PTS = [[0, -1.7], [0, 1.6], [.55, 0], [-.55, 0], [.4, -.9], [-.4, -.9], [.45, .9], [-.45, .9]];
export function createBoat({ ctx, api, P, pos, view }) {
  const B = { on: false, x: ctx.map.PLACES.boat[0], y: 0, z: ctx.map.PLACES.boat[1], yaw: Math.PI, pitch: 0, roll: 0, vx: 0, vz: 0, w: 0, vy: 0, wp: 0, wr: 0, speed: 0, stroke: 0, sideL: 0, sideR: 0, sx: 0, sy: 0, sz: 0, drums: 0 }, I = ctx.state.input, S = ctx.state, bus = ctx.bus, msg = { side: 0, k: 0 }, o = new THREE.Vector3(), landings = [{ id: 'dock', r: 5, out: null }, { id: 'wreck', r: 9, out: null }];
  let home = null, pullL = 0, pullR = 0, began = false, obj = null, bumpT = 0; const water = (x, z) => ctx.sys.ocean?.height?.(x, z) ?? S.tide.level;
  function landing() { const D = ctx.map.PLACES.boat, W = ctx.map.PLACES.wreck; if (Math.hypot(B.x - D[0], B.z - D[1]) < 5.5) return 'dock'; if (ctx.sys.wreck?.landing ? ctx.sys.wreck.landing(B.x, B.z) : Math.hypot(B.x - W[0], B.z - W[1]) < 15) return 'wreck'; return coast(B.x, B.z) > -3.4 ? 'shore' : null; }
  const A = {
    B, landing,
    init() {
      const it = ctx.sys.interact; if (!it) return; it.add({ id: 'boat.take', pos: (v) => v.set(B.x, B.y + .5, B.z), radius: 5.2, label: 'Take the oars', hold: .6, when: () => !P.boat && !P.carry && !P.frozen && (S.run.night === 4 || !!S.run.upgrades.hull || S.run.flags.boat === true), use: () => A.take() });
      it.add({ id: 'boat.leave', pos: (v) => v.set(pos.x, pos.y + .6, pos.z), radius: 9, needLook: false, label: () => landing() === 'wreck' ? 'Climb aboard' : 'Climb out', hold: .5, when: () => P.boat && B.speed < 1.1 && !!landing(), use: () => A.step() });
    },
    take(x, z, yaw) { if (x !== undefined) { B.x = x; B.z = z; B.yaw = yaw ?? B.yaw; } B.on = P.boat = true; P.crouch = false; B.vx = B.vz = B.w = 0; B.y = water(B.x, B.z); P.yaw = B.yaw; began = false; seat(); pos.set(B.sx, B.sy, B.sz); view.cut(); obj = ctx.sys.places?.object?.('rowboat') || ctx.sys.places?.object?.('boat') || null; bus.emit('boat:take', {}); },
    step() { const at = landing(); let x, y, z; if (at === 'dock') { x = -6 + 1.4 * Math.sign(-6 - B.x || 1) * 0; z = 46.6; y = ctx.sys.physics?.groundAt?.(x, z, 2.4); if (!(y > 0)) y = 1.9; } else if (at === 'wreck') { if (ctx.sys.wreck?.anchor?.('board', o)) { x = o.x; y = o.y; z = o.z; } else return bus.emit('boat:leave', { at }); } else { const a = Math.atan2(-B.z, -B.x); for (let r = 1; r < 9; r += .5) { x = B.x + Math.cos(a) * r; z = B.z + Math.sin(a) * r; if (coast(x, z) > 1) break; } y = groundHeight(x, z); } A.leave(x, y, z); bus.emit('boat:leave', { at }); },
    leave(x, y, z, yaw) { B.on = P.boat = false; if (x !== undefined) api.teleport(x, y, z, yaw); },
    reset() { B.on = false; const o2 = ctx.sys.places?.object?.('rowboat'); B.x = -9.45; B.z = 44; if (o2 && !home) home = { x: o2.position.x, z: o2.position.z }; if (home) { B.x = home.x; B.z = home.z; } B.yaw = Math.PI; B.y = water(B.x, B.z); /* tied up on the west side of the dock (places-build.js) */ B.vx = B.vz = B.w = 0; B.drums = 0; },
    fixed(dt) {
      const better = S.run.upgrades.oars ? 1.74 : 1, go = I.mz > .2, back = I.mz < -.2, wantL = go ? (I.mx < -.3 ? .2 : 1) : I.mx > .3 ? 1 : back ? -.6 : I.mx < -.3 ? -.35 : 0, wantR = go ? (I.mx > .3 ? .2 : 1) : I.mx < -.3 ? 1 : back ? -.6 : I.mx > .3 ? -.35 : 0, rowing = wantL || wantR;   // D turns right: the left oar pulls
      if (rowing || B.stroke > .02) { const was = B.stroke; B.stroke += dt / PERIOD; if (was === 0 || !began) { pullL = wantL; pullR = wantR; began = true; } if (B.stroke >= 1) { B.stroke = rowing ? B.stroke - 1 : 0; pullL = wantL; pullR = wantR; } if (was < .12 && B.stroke >= .12) { msg.side = pullL && pullR ? 0 : pullL ? -1 : 1; msg.k = 1; bus.emit('boat:stroke', msg); ctx.sys.audio?.play?.('oar', { gain: .7 }); const s = Math.sin(B.yaw), c = Math.cos(B.yaw); if (pullL) ctx.sys.ocean?.splash?.(B.x - c * 1.5, B.z - s * 1.5, .25); if (pullR) ctx.sys.ocean?.splash?.(B.x + c * 1.5, B.z + s * 1.5, .25); } } else began = false;
      const s = Math.sin(B.yaw), c = -Math.cos(B.yaw), drive = B.stroke > .12 && B.stroke < .55 ? Math.sin((B.stroke - .12) / .43 * Math.PI) : 0, mass = 265 + B.drums * 170, F = 300 * better * drive * (P.stamina < .1 ? .85 : 1), fl = F * pullL, fr = F * pullR, fwd = B.vx * s + B.vz * c, side = B.vx * -c + B.vz * s; B.sideL = pullL * drive; B.sideR = pullR * drive;
      // thrust, water drag (slim ahead, wide sideways), the sea's own drift and the wind on the boat
      let ax = (fl + fr) * s / mass, az = (fl + fr) * c / mass; const dF = (fwd * 9 + fwd * Math.abs(fwd) * 27) / mass, dS = (side * 130 + side * Math.abs(side) * 240) / mass; ax -= dF * s + dS * -c; az -= dF * c + dS * s; const W = S.weather, wx = Math.sin(W.windDir) * W.wind, wz = -Math.cos(W.windDir) * W.wind; ax += (wx * .55 + Math.sin(ctx.time.now * .07) * 1.5) / mass * 2; az += (wz * .55 + Math.cos(ctx.time.now * .053) * 1.5) / mass * 2; B.vx += ax * dt; B.vz += az * dt;
      B.w += ((fl - fr) * .78 / 210 - B.w * (1.15 + Math.abs(B.w) * 1.2)) * dt; B.yaw += B.w * dt; let nx = B.x + B.vx * dt, nz = B.z + B.vz * dt; if (coast(nx, nz) > -1.6 || ctx.sys.wreck?.blocks?.(nx, nz)) { B.vx *= -.25; B.vz *= -.25; if (bumpT <= 0) { bumpT = 1; view.land(3); bus.emit('boat:bump', {}); ctx.sys.audio?.play?.('wood_knock', {}); } } else { B.x = nx; B.z = nz; } bumpT -= dt;
      if (Math.hypot(B.x, B.z) > 175) { B.vx -= B.x * .002 * dt * 60 * .01; B.vz -= B.z * .002 * dt * 60 * .01; B.x *= .9995; B.z *= .9995; }
      // ride: eight points of the hull on the real waves
      let y = 0, px = 0, pr = 0; const cs = Math.cos(B.yaw), sn = Math.sin(B.yaw); for (let i = 0; i < 8; i++) { const a = PTS[i][0], b = PTS[i][1], h = water(B.x + a * cs - b * sn, B.z + a * sn + b * cs); y += h / 8; px -= h * b; pr += h * a; } const tp = clamp(px / 14, -.35, .35) * .9 + drive * .012, tr = -clamp(pr / 1.7, -.4, .4) * .8 - I.mx * .03;
      B.vy += ((y - B.y) * 26 - B.vy * 5) * dt; B.y += B.vy * dt; B.wp += ((tp - B.pitch) * 20 - B.wp * 3.4) * dt; B.pitch += B.wp * dt; B.wr += ((tr - B.roll) * 24 - B.wr * 2.6) * dt; B.roll += B.wr * dt; B.speed = Math.hypot(B.vx, B.vz); P.yaw += B.w * dt; P.moving = rowing ? 1 : 0; seat();
    },
    frame() { const b = ctx.sys.places?.object?.('rowboat'); if (b && (P.boat || b.visible)) { b.position.set(B.x, B.y, B.z); b.rotation.set(B.pitch, -B.yaw, B.roll, 'YXZ'); } },
  };
  function seat() { B.sx = B.x - Math.sin(B.yaw) * .25; B.sz = B.z + Math.cos(B.yaw) * .25; B.sy = B.y - .46 + Math.sin(B.pitch) * .2; } // the eye ends 1.16 m over the water: sitting on the thwart
  A.reset(); return A;
}
