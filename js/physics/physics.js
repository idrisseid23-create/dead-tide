// PHYSICS. The world that does not move is in physics_static.js (player, walkers, rays). Loose things run on Rapier, or on cannon-es when
// WASM is blocked; both behind the same small set of calls. Doors, lamps and ropes are in physics_swing.js, limp people in physics_ragdoll.js.
//
// As INTERFACES.md: addStatic, addStaticBox, removeStatic, moveCapsule, ray, addBody, ragdoll, impulse, setActive, waterAt.
//   * addStaticBox's yaw is a heading (clockwise from above), so a mesh with rotation.y = r is the box with yaw = -r. Half sizes, in metres.
//   * addStatic/addStaticBox options: surface, room, walk:false (rays only), sight:false (walls for feet that rays and eyes ignore), solid:false
//     (not for loose things), friction.
//   * moveCapsule: keep the same `out` object for the same walker, `out.grounded` is read as last step's answer. Also filled: steep, wall, moved, item.
// Added to the contract (all optional for others):
//   addHole(x0,z0,x1,z1,r,top)  below `top` along this line the terrain gives way to built floors (the cellar and the Throat are set already)
//   door(object3d,{width,height,thick,mass,max,sign,dir,wind,latch}) -> {set(0..1,strength), release(), kick(j), angle, open, latched, barred}; emits 'door:slam'
//   pendulum({anchor,length,mass,obj,area}) -> {knock(x,y,z)}      rope({a,b,length,segs,...}) -> {knock, show(scene,'rope'|'chain',material)}
//   drag(ragdoll, part) -> {target:Vector3, on, stretch, release()}  the soft pull on a wrist
//   foot(x,z,y) -> {y,nx,ny,nz,surface}   windAt(pos,out) -> 0..1 shelter     removeBody(h)   setPose(h,pos,quat)   setVelocity(h,v)
//   addBody options: shape 'box' (size [w,h,d] full), 'ball' ([r]), 'capsule' ([r, total height]), 'cylinder' ([r, height]), 'hull'; mass, friction, bounce,
//     float (true, or the volume in m3), block:true (the player bumps into it), center [x,y,z], kinematic, onHit(speed), asleep. handle: {pos,quat,vel,mass,inWater,asleep}
//   Events: 'prop:hit' {h, speed} when something lands hard.
import * as THREE from 'three';
import { createStaticWorld, STEP_UP, MAX_SLOPE } from './physics_static.js';
import { makeDoor, makePendulum, makeRope } from './physics_swing.js';
import { makeRagdoll, bareHuman } from './physics_ragdoll.js';
const RHO = 1025, G = 9.81, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), MAXV = 32, MAXW = 22;
const t1 = V(), t2 = V(), t3 = V(), q1 = Q(), q2 = Q(), box = new THREE.Box3(), m1 = new THREE.Matrix4();

export default function create(ctx) {
  const world = createStaticWorld(ctx), { PLACES, TOP } = ctx.map, bodies = [], dolls = [], doors = [], swings = [], ropes = [], drags = []; let S = null, seen = new Map(), ver = -1, ground = null, nearWalker = null, alpha = 1, weak = false;
  // below the tower floor and along the sea cave the terrain gives way to what was built there
  world.addHole(0, 0, 0, 0, 3.72, TOP + .6); world.addHole(PLACES.throat[0], PLACES.throat[1] - 1, -1, -3, 2.1, 4.2); world.addHole(PLACES.hole[0], PLACES.hole[1], PLACES.hole[0], PLACES.hole[1], .8, TOP);
  const hitEvent = { h: null, speed: 0 }, FR = { sand: .75, shell: .6, grass: .55, rock: .45, wood: .5, stone: .5, metal: .35, iron: .35, water: .2 };

  function syncStatic() { // tell the solver about walls that came or went
    if (ver === world.version) return; ver = world.version;
    for (const [it, c] of seen) if (!it.on) { if (c) S.removeFixed(c); seen.delete(it); }
    for (const it of world.items) if (!it.moving && !seen.has(it)) seen.set(it, it.solid === false ? null : it.kind === 'mesh' ? S.fixedMesh(it.pos, it.idx, it.friction ?? FR[it.surface]) : S.fixedBox(it.p, it.h, it.yaw || 0, it.friction ?? FR[it.surface]));
  }
  function buildGround() { const g = world.grid(), cellar = ctx.sys.tower && world.items.some(i => i.on && !i.moving && i.box[1] < TOP - 3 && Math.hypot(i.box[0] + i.box[3], i.box[2] + i.box[5]) < 8); ground = S.terrain(g, (x, z) => cellar && Math.hypot(x, z) < 3.4); }

  // ---- loose things ----------------------------------------------------------------------------------------------------------------
  function sizeOf(obj) { obj.updateWorldMatrix(true, true); box.setFromObject(obj); const s = box.getSize(V()), c = box.getCenter(V()); return { s, c: c.sub(obj.getWorldPosition(t1)).applyQuaternion(obj.getWorldQuaternion(q1).invert()) }; }
  function shapesOf(obj, o) {
    let size = o.size, c = o.center || [0, 0, 0]; const kind = o.shape || 'box'; if (typeof size === 'number') size = [size]; if (size?.isVector3) size = [size.x, size.y, size.z];
    if (!size && obj) { const b = sizeOf(obj); size = kind === 'ball' ? [Math.max(b.s.x, b.s.y, b.s.z) / 2] : kind === 'box' || kind === 'hull' ? [b.s.x, b.s.y, b.s.z] : [Math.max(b.s.x, b.s.z) / 2, b.s.y]; if (!o.center) c = [b.c.x, b.c.y, b.c.z]; } size = size || [.2, .2, .2];
    const at = { x: c[0], y: c[1], z: c[2] };
    if (kind === 'ball') return { h: [size[0], size[0], size[0]], list: [{ t: 'ball', r: size[0], vol: 4.19 * size[0] ** 3, ...at }], c };
    if (kind === 'capsule') return { h: [size[0], size[1] / 2, size[0]], list: [{ t: 'capsule', r: size[0], hh: Math.max(.01, size[1] / 2 - size[0]), vol: 3.14 * size[0] ** 2 * size[1], ...at }], c };
    if (kind === 'cylinder') return { h: [size[0], size[1] / 2, size[0]], list: [{ t: 'cylinder', r: size[0], hh: size[1] / 2, vol: 3.14 * size[0] ** 2 * size[1], ...at }], c };
    const h = [Math.max(.006, size[0] / 2), Math.max(.006, size[1] / 2), Math.max(.006, size[2] / 2)];
    if (kind === 'hull' && obj) { const pts = []; obj.updateWorldMatrix(true, true); const inv = obj.matrixWorld.clone().invert(), ws = obj.getWorldScale(V()); obj.traverse(k => { const p = k.geometry?.attributes.position; if (!p) return; m1.multiplyMatrices(inv, k.matrixWorld); const st = Math.max(1, Math.floor(p.count / 120)); for (let i = 0; i < p.count; i += st) { t1.fromBufferAttribute(p, i).applyMatrix4(m1).multiply(ws); pts.push(t1.x, t1.y, t1.z); } }); if (pts.length >= 12) return { h, list: [{ t: 'hull', pts: new Float32Array(pts), ex: h[0], ey: h[1], ez: h[2], vol: h[0] * h[1] * h[2] * 5 }], c }; }
    return { h, list: [{ t: 'box', hx: h[0], hy: h[1], hz: h[2], vol: 8 * h[0] * h[1] * h[2], ...at }], c };
  }
  function addBody(obj, o = {}) {
    const sh = shapesOf(obj, o), mass = o.mass ?? 1, h = { kind: 'prop', obj: obj || null, mass, opts: o, pos: V(), quat: Q(), vel: V(), ang: V(), pPos: V(), pQuat: Q(), round: !!o.shape && /ball|caps|cyl/.test(o.shape), active: true, asleep: false, still: 0, inWater: 0, pts: null, vol: 0, moving: null, onHit: o.onHit || null, kin: !!o.kinematic, half: sh.h, c: V().fromArray(sh.c), lastV: 0 };
    if (obj) { obj.updateWorldMatrix(true, false); obj.matrixWorld.decompose(h.pos, h.quat, t1); } if (o.pos) h.pos.copy(o.pos); if (o.quat) h.quat.copy(o.quat); h.pPos.copy(h.pos); h.pQuat.copy(h.quat); h.start = { p: h.pos.clone(), q: h.quat.clone() };
    const small = Math.min(...sh.h) < .06; h.b = S.addBody({ x: h.pos.x, y: h.pos.y, z: h.pos.z, q: h.quat, shapes: sh.list, mass, friction: o.friction ?? .55, bounce: o.bounce ?? .12, lin: o.linDamp ?? .04, ang: o.angDamp ?? .3, ccd: small || o.ccd, kin: h.kin, group: h.kin ? 'mover' : 'prop' });
    if (o.float) { h.vol = typeof o.float === 'number' ? o.float : sh.list[0].vol; h.pts = []; for (let i = 0; i < 8; i++) h.pts.push(V().set((i & 1 ? 1 : -1) * sh.h[0] * .6, (i & 2 ? 1 : -1) * sh.h[1] * .6, (i & 4 ? 1 : -1) * sh.h[2] * .6).add(h.c)); h.cell = Math.max(.02, Math.min(...sh.h) * .45); }
    if (o.block) h.moving = world.addMoving(sh.h[0], sh.h[1], sh.h[2], { surface: o.surface || 'wood' }); if (o.asleep) { S.sleep(h.b); h.asleep = true; } place(h); bodies.push(h); return h;
  }
  function place(h) { if (h.moving) { t1.copy(h.c).applyQuaternion(h.quat).add(h.pos); world.setBox(h.moving, t1.x, t1.y, t1.z, h.quat.x, h.quat.y, h.quat.z, h.quat.w); } }
  function write(h, p, q) { const o = h.obj; if (!o) return; if (o.parent && !o.parent.isScene) { o.position.copy(p); o.parent.worldToLocal(o.position); o.parent.getWorldQuaternion(q2); o.quaternion.copy(q2.invert()).multiply(q); } else { o.position.copy(p); o.quaternion.copy(q); } }
  function removeBody(h) { if (!h) return; if (h.kind === 'ragdoll') { const i = dolls.indexOf(h); if (i >= 0) { dolls.splice(i, 1); for (let k = drags.length - 1; k >= 0; k--) if (drags[k].h === h) drags.splice(k, 1); h.dispose(); } return; } const i = bodies.indexOf(h); if (i < 0) return; bodies.splice(i, 1); S.removeBody(h.b); if (h.moving) world.remove(h.moving); h.active = false; }

  // ---- water and wind ----------------------------------------------------------------------------------------------------------------
  function waterAt(x, z, y = 0) { // height of the water surface here. Inside the tower only the flood counts
    if (x * x + z * z < 16 && y > 2) { const f = ctx.state.flood; return f.on ? TOP + f.y : -99; } const o = ctx.sys.ocean; return o?.height ? o.height(x, z) : ctx.state.tide.level;
  }
  function windAt(p, out) { const w = ctx.state.weather; if (w.vx !== undefined) { out.x = w.vx; out.z = w.vz; } else { const s = w.wind * (1 + w.gust * .5); out.x = Math.sin(w.windDir) * s; out.z = -Math.cos(w.windDir) * s; } out.y = 0; return p.x * p.x + p.z * p.z < (p.y > TOP + 21 ? 7.4 : 13.5) && p.y > 2 && p.y < TOP + 26 ? 0 : 1; } /* up at the lamp the wall is thinner: 2.7 m out is the balcony */
  function floatPoint(h, b, v, w, lx, ly, lz, vol, cell, mass, drag) { // push up by the water moved, and drag, at one point. Returns how far under (0..1)
    t1.set(lx, ly, lz).applyQuaternion(h.quat); const px = h.pos.x + t1.x, py = h.pos.y + t1.y, pz = h.pos.z + t1.z, s = waterAt(px, pz, py), sub = Math.min(1, Math.max(0, (s - py) / (2 * cell) + .5)); if (sub <= 0) return 0;
    const vx = v.x + w.y * t1.z - w.z * t1.y, vy = v.y + w.z * t1.x - w.x * t1.z, vz = v.z + w.x * t1.y - w.y * t1.x, sp = Math.sqrt(vx * vx + vy * vy + vz * vz), k = Math.min(.45 * mass * 60, (drag * 14 + drag * 420 * sp) * Math.pow(vol, .667)) * sub / 60;
    S.impulse(b, -vx * k, RHO * G * vol * sub / 60 - vy * k, -vz * k, px, py, pz); return sub;
  }

  // ---- pulling a body along --------------------------------------------------------------------------------------------------------------
  function drag(h, part = 'foreR') { const d = { h, part, target: V(), on: true, stretch: 0, grip: V(), force: V(), max: 620, release() { const i = drags.indexOf(d); if (i >= 0) drags.splice(i, 1); d.on = false; } }; if (h.grabPoint) h.grabPoint(part, d.target); else d.target.copy(h.pos); drags.push(d); return d; }
  function pull(d) {
    const h = d.h, p = h.kind === 'ragdoll' ? h.part(d.part) : h; if (h.kind === 'ragdoll') h.grabPoint(d.part, d.grip); else d.grip.copy(h.pos); const m = p.m || p.mass; t1.copy(d.target).sub(d.grip); d.stretch = t1.length(); if (d.stretch > 2.2) { d.release(); return; }
    t2.copy(t1).multiplyScalar(1500); if (t2.length() > d.max) t2.setLength(d.max); d.force.copy(t2); const c = Math.min(140, m * 26); t3.copy(t2).multiplyScalar(h.kind === 'ragdoll' ? .5 : 1).addScaledVector(p.vel, -c).multiplyScalar(1 / 60); S.impulse(p.b, t3.x, t3.y, t3.z, d.grip.x, d.grip.y, d.grip.z);
    if (h.kind === 'ragdoll') { if (p.parent) S.push(p.parent.b, t2.x * .3 / 60, t2.y * .3 / 60, t2.z * .3 / 60); const ch = h.by.chest; S.push(ch.b, t2.x * .2 / 60, t2.y * .1 / 60, t2.z * .2 / 60); rouse(h); }
  }
  function rouse(R) { if (R.asleep) for (let i = 0; i < R.parts.length; i++) S.wake(R.parts[i].b); R.asleep = false; R.still = 0; }

  function clampSpeed(h, b) { let c = false; if (h.vel.lengthSq() > MAXV * MAXV) { h.vel.setLength(MAXV); c = true; } if (h.ang.lengthSq() > MAXW * MAXW) { h.ang.setLength(MAXW); c = true; } if (!(h.pos.y > -60)) { h.vel.set(0, 0, 0); h.pos.y = -59; S.setPose(b, h.pos); c = true; } if (c) S.setVel(b, h.vel, h.ang); }
  function rest(h, v2, w2, dt) { if (v2 < .0045 && w2 < .03) return (h.still += dt) > 1; h.still = 0; return false; }
  function caughtInside(h) { // safety net: something heavy can squeeze a small thing through a floor in one step. Its middle may never cross a wall
    t1.copy(h.pos).sub(h.pPos); const d = t1.length(); if (d < .004 || d > 1.5) return; t1.multiplyScalar(1 / d); let ok = false;
    if (world.cast(h.pPos.x, h.pPos.y, h.pPos.z, t1.x, t1.y, t1.z, d, false, h.moving) && !world.hit.item.moving && world.hit.item.solid !== false) { const w = world.hit, r = Math.min(h.half[0], h.half[1], h.half[2]) * .8; h.pos.copy(h.pPos).addScaledVector(t1, w.t).add(t2.set(w.nx * r, w.ny * r, w.nz * r)); t2.set(w.nx, w.ny, w.nz); ok = true; }
    else if (h.pos.y < 9) { const g = world.terrain(h.pos.x, h.pos.z); if (h.pos.y < g - .05 && h.pPos.y > g - .6 && !world.inHole(h.pos.x, h.pos.y, h.pos.z)) { h.pos.y = g + Math.min(h.half[0], h.half[1], h.half[2]); t2.set(0, 1, 0); ok = true; } }
    if (ok) { const n = h.vel.dot(t2); if (n < 0) h.vel.addScaledVector(t2, -n); h.vel.multiplyScalar(.8); S.setPose(h.b, h.pos); S.setVel(h.b, h.vel, h.ang); api.saved++; }
  }
  function stepProp(h, dt) {
    if (!h.active) return; if (h.kin) { h.pPos.copy(h.pos); h.pQuat.copy(h.quat); if (h.obj) { h.obj.updateWorldMatrix(true, false); h.obj.matrixWorld.decompose(h.pos, h.quat, t1); S.kinTo(h.b, h.pos, h.quat); place(h); } return; }
    h.pPos.copy(h.pos); h.pQuat.copy(h.quat); if (h.asleep) { if (S.asleep(h.b)) { if (!h.pts || h.pos.y > waterAt(h.pos.x, h.pos.z, h.pos.y) + 1) return; S.wake(h.b); } h.asleep = false; h.still = 0; }
    const v = h.vel.length(); S.read(h.b, h); clampSpeed(h, h.b); let now = h.vel.length(); if (now > v + 3.5 && !h.kicked) { h.vel.multiplyScalar((v + 1) / now); now = v + 1; S.setVel(h.b, h.vel, h.ang); } h.kicked = false; const dv = v - now;   // squeezed things may not shoot away
    if (dv > 1.1 && h.inWater < .5) { h.onHit?.(dv); hitEvent.h = h; hitEvent.speed = dv; ctx.bus.emit('prop:hit', hitEvent); }
    if (!h.pts || h.inWater < .5) caughtInside(h);
    if (h.pts && h.pos.y < 9) { let s = 0; for (let i = 0; i < 8; i++) { const p = h.pts[i]; s += floatPoint(h, h.b, h.vel, h.ang, p.x, p.y, p.z, h.vol / 8, h.cell, h.mass / 8, .5); } h.inWater = s / 8; }
    if ((h.round || weak) && h.inWater < .05 && Math.abs(h.vel.y) < .06) { const s = h.vel.length(), w = h.ang.length(); if (s + w > .002) { const k = Math.max(0, 1 - (weak && !h.round ? 2.5 : weak ? 1.8 : .9) * dt / Math.max(s, w * .1, .01)); S.setVel(h.b, h.vel.multiplyScalar(k), h.ang.multiplyScalar(k)); } }   // rolling rubs: a drum stops. cannon-es also loses sliding friction on light things, so it gets help
    if (h.inWater < .05 && rest(h, h.vel.lengthSq(), h.ang.lengthSq(), dt)) { S.sleep(h.b); h.asleep = true; h.vel.set(0, 0, 0); h.ang.set(0, 0, 0); } place(h); write(h, h.pos, h.quat);
  }
  function stepDoll(R, dt) {
    if (!R.active) return; const P = R.parts; let v2 = 0, w2 = 0, wet = 0;
    if (R.asleep) { let up = false; for (let i = 0; i < P.length; i++) if (!S.asleep(P[i].b)) { up = true; break; } if (!up && R.float && R.pos.y < waterAt(R.pos.x, R.pos.z, R.pos.y) + .1) up = true; if (!up) { for (let i = 0; i < P.length; i++) { P[i].pPos.copy(P[i].pos); P[i].pQuat.copy(P[i].quat); } return; } R.asleep = false; R.still = 0; for (let i = 0; i < P.length; i++) S.wake(P[i].b); }
    for (let i = 0; i < P.length; i++) { const h = P[i]; h.pPos.copy(h.pos); h.pQuat.copy(h.quat); S.read(h.b, h); clampSpeed(h, h.b); v2 = Math.max(v2, h.vel.lengthSq()); w2 = Math.max(w2, h.ang.lengthSq()); if (R.float && h.pos.y < 9) for (let k = 0; k < 2; k++) { const q = h.pts[k]; wet += floatPoint(h, h.b, h.vel, h.ang, q.p.x, q.p.y, q.p.z, q.vol, q.r, h.m / 2, .8); } }
    R.inWater = wet / (P.length * 2); R.limits(); const pel = R.by.pelvis;
    if (v2 > .01) { // how well it slides, and the mark it leaves
      const hit = world.foot(pel.pos.x, pel.pos.z, pel.pos.y - .1), s = hit ? hit.surface : null; if (s !== R.surface) { R.surface = s; const f = (FR[s] ?? .5) * (s === 'rock' || s === 'wood' || s === 'stone' ? 1 - .35 * (ctx.state.weather.wet || 0) : 1); R.grip = f; for (let i = 0; i < P.length; i++) S.setFriction(P[i].b, f); }
      if (R.groove && s === 'sand' && pel.pos.y - hit.y < .32) { if (R.gx !== R.gx) { R.gx = pel.pos.x; R.gz = pel.pos.z; } const d = Math.hypot(pel.pos.x - R.gx, pel.pos.z - R.gz); if (d > .16) { if (d < 1) ctx.sys.sand?.groove?.(R.gx, R.gz, pel.pos.x, pel.pos.z, .34, .045); R.gx = pel.pos.x; R.gz = pel.pos.z; } } else R.gx = NaN;
      const w = nearWalker; if (w) for (let i = 0; i < P.length; i++) { const h = P[i], dx = h.pos.x - w.x, dz = h.pos.z - w.z, d = Math.hypot(dx, dz); if (d < .36 && d > .01 && Math.abs(h.pos.y - w.y - .4) < .6) { const f = (.36 - d) * 260 / 60; S.push(h.b, dx / d * f, 0, dz / d * f); } }   // a leg nudges, it does not kick
    }
    if (R.inWater < .03 && rest(R, v2 * .3, w2 * .05, dt)) { R.asleep = true; for (let i = 0; i < P.length; i++) { S.sleep(P[i].b); P[i].vel.set(0, 0, 0); P[i].ang.set(0, 0, 0); } }
    if (!ctx.renderer) R.pose(1);
  }
  const walker = { b: null, p: V(), on: false };

  const api = {
    world, STEP_UP, MAX_SLOPE, saved: 0, get engine() { return S?.name; },
    async init() {
      try { if (ctx.flags.nowasm) throw new Error('asked to do without WASM'); S = await (await import('./physics_rapier.js')).createRapier(); }
      catch (e) { console.info('[physics] Rapier did not start, using cannon-es:', e?.message || e); S = await (await import('./physics_cannon.js')).createCannon(); }
      weak = S.name === 'cannon'; walker.b = S.addBody({ x: 0, y: -50, z: 0, q: q1.identity(), shapes: [{ t: 'capsule', r: .26, hh: .5, vol: 1 }], mass: 80, kin: true, group: 'mover' });
    },
    addStatic(m, o) { const it = world.addMesh(m, o); if (it && o) { it.solid = o.solid; it.friction = o.friction; } return it; }, addStaticBox(cx, cy, cz, hx, hy, hz, yaw = 0, o) { if (yaw && typeof yaw === 'object') { o = yaw; yaw = 0; } const it = world.addBox(cx, cy, cz, hx, hy, hz, yaw, o); if (o) { it.solid = o.solid; it.friction = o.friction; } return it; }, removeStatic: world.remove,
    moveCapsule: world.moveCapsule, ray: world.ray, foot: world.foot, groundAt: world.groundAt, terrain: world.terrain, overlap: world.overlap, addHole: world.addHole, waterAt, windAt,
    addBody, removeBody, drag,
    ragdoll(human, o) { const R = makeRagdoll(ctx, S, human, o); if (R) { R.stop = () => removeBody(R); dolls.push(R); for (const h of R.parts) S.read(h.b, h); if (o?.impulse) api.impulse(R, o.impulse, o.point || R.by.chest.pos); } return R; }, bareHuman,
    impulse(h, v, pt) { if (!h) return; if (h.kind === 'ragdoll') { const p = pt ? h.nearest(pt) : h.by.chest; rouse(h); const a = pt || p.pos, m = v.length(), k = m > p.m * 9 ? p.m * 9 / m : 1; S.impulse(p.b, v.x * k, v.y * k, v.z * k, a.x, a.y, a.z); if (k < 1) S.push(h.by.chest.b, v.x * (1 - k), v.y * (1 - k), v.z * (1 - k)); } else { h.asleep = false; h.still = 0; h.kicked = true; const a = pt || h.pos; S.impulse(h.b, v.x, v.y, v.z, a.x, a.y, a.z); } },
    setVelocity(h, v, w) { if (h.kind === 'ragdoll') { rouse(h); for (const p of h.parts) S.setVel(p.b, v, w); } else { S.setVel(h.b, v, w); h.vel.copy(v); h.asleep = false; h.kicked = true; } },
    setPose(h, p, q) { if (h.kind === 'ragdoll') { t1.copy(p).sub(h.pos); for (const k of h.parts) { k.pos.add(t1); k.pPos.copy(k.pos); S.setPose(k.b, k.pos); } h.gx = NaN; } else { h.pos.copy(p); h.pPos.copy(p); if (q) { h.quat.copy(q); h.pQuat.copy(q); } S.setPose(h.b, h.pos, h.quat); place(h); write(h, h.pos, h.quat); } h.asleep = false; h.still = 0; },
    setActive(h, on) { if (!h || h.active === on) return; h.active = on; if (h.kind === 'ragdoll') for (const p of h.parts) S.enable(p.b, on); else { S.enable(h.b, on); if (h.moving) h.moving.walk = on; } },
    door(obj, o) { const d = makeDoor(ctx, obj, o); d.box = world.addMoving(d.w / 2, d.h / 2, d.t / 2, { surface: 'wood' }); d.kin = S.addBody({ x: d.pos.x, y: d.pos.y, z: d.pos.z, q: d.quat, shapes: [{ t: 'box', hx: d.w / 2, hy: d.h / 2, hz: d.t / 2, vol: 1 }], mass: d.mass, kin: true, group: 'mover' }); d.box.door = d; doors.push(d); world.setBox(d.box, d.pos.x, d.pos.y, d.pos.z, d.quat.x, d.quat.y, d.quat.z, d.quat.w); return d; },
    pendulum(o) { const p = makePendulum(ctx, o); swings.push(p); return p; }, rope(o) { const r = makeRope(ctx, o); ropes.push(r); return r; },
    drop(x) { let a = swings.indexOf(x); if (a >= 0) swings.splice(a, 1); a = ropes.indexOf(x); if (a >= 0) { ropes.splice(a, 1); x.dispose(); } a = doors.indexOf(x); if (a >= 0) { doors.splice(a, 1); world.remove(x.box); S.removeBody(x.kin); } },
    setWalker(p) { nearWalker = p; },    // the player: props move out of his way
    pushed(out, sx, sz) { const d = out.hitMoving?.door; if (d && !d.latched && !d.barred) { t1.set(0, 0, 1).applyQuaternion(d.quat); const n = (out.pushX * t1.x + out.pushZ * t1.z), f = Math.max(0, out.pushX * sx + out.pushZ * sz) * 90; d.load += -n * f * d.w * .8 * d.signDir; } }, // leaning on a loose door swings it
    stats: () => ({ engine: S?.name, statics: world.items.length, tris: world.items.reduce((s, i) => s + (i.tris || 12), 0), props: bodies.length, awake: bodies.filter(b => !b.asleep).length, dolls: dolls.length, dollsAwake: dolls.filter(d => !d.asleep).length }),
    get bodies() { return bodies; }, get dolls() { return dolls; },
    fixed(dt) {
      if (!S) return; syncStatic(); const moving = bodies.length + dolls.length; if (!ground && moving) buildGround();
      for (let i = 0; i < doors.length; i++) { const d = doors[i]; d.fixed(dt); world.setBox(d.box, d.pos.x, d.pos.y, d.pos.z, d.quat.x, d.quat.y, d.quat.z, d.quat.w); S.kinTo(d.kin, d.pos, d.quat); } for (let i = 0; i < swings.length; i++) swings[i].fixed(dt); for (let i = 0; i < ropes.length; i++) ropes[i].fixed(dt);
      if (!moving) return; if (nearWalker) { walker.p.copy(nearWalker); walker.p.y += .95; S.kinTo(walker.b, walker.p); }
      for (let i = drags.length - 1; i >= 0; i--) pull(drags[i]); let awake = false; for (let i = 0; i < bodies.length; i++) { stepProp(bodies[i], dt); if (!bodies[i].asleep) awake = true; } for (let i = 0; i < dolls.length; i++) { stepDoll(dolls[i], dt); if (!dolls[i].asleep) awake = true; }
      if (awake || nearWalker) S.step();
    },
    update() {
      alpha = ctx.alpha ?? 1; if (ctx.flags.manual) alpha = 1;
      for (let i = 0; i < bodies.length; i++) { const h = bodies[i]; if (!h.active || h.asleep || h.kin) continue; write(h, t1.copy(h.pPos).lerp(h.pos, alpha), q1.slerpQuaternions(h.pQuat, h.quat, alpha)); }
      for (let i = 0; i < dolls.length; i++) { const R = dolls[i]; if (!R.active) continue; if (R.asleep) { if (!R.posed) { R.pose(1); R.posed = true; } } else { R.pose(alpha); R.posed = false; } }
      for (let i = 0; i < doors.length; i++) doors[i].update(alpha); for (let i = 0; i < swings.length; i++) swings[i].update(alpha); for (let i = 0; i < ropes.length; i++) ropes[i].update?.(alpha);
    },
    reset() { for (const d of doors) d.reset(); for (const r of ropes) r.reset(); for (const h of bodies) if (!h.kin) { api.setPose(h, h.start.p, h.start.q); S.setVel(h.b, t1.set(0, 0, 0), t1); } for (let i = dolls.length - 1; i >= 0; i--) if (!dolls[i].keep) removeBody(dolls[i]); drags.length = 0; },
  };
  return api;
}
