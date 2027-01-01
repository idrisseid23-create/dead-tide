// One person in the world: bones, pose buffers, blending, look-at, breathing, feet and hands on things, jaw, lids, eyes.
// Angles are in degrees from standing with arms hanging. See humans-pose.js for the signs.
import { POSES, CLIPS, HANDS } from './humans-pose.js';
import { groundHeight } from '../world/ground.js';
const D = Math.PI / 180, clamp = (x, a, b) => x < a ? a : x > b ? b : x, LR = ['L', 'R'];
// Bone names are looked up, never glued together, so a frame makes no garbage
const SIDE = { L: {}, R: {} }, FNG = { L: [], R: [] }; for (const S of LR) { for (const b of ['shoulder', 'arm', 'fore', 'twist', 'hand', 'thigh', 'shin', 'foot', 'toe', 'lid', 'eye']) SIDE[S][b] = b + S; for (let f = 1; f < 6; f++) FNG[S].push([1, 2, 3].map(j => `f${f}${S}_${j}`)); }

export function createHumanClass(ctx, mats) {
  const { THREE } = ctx, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
  const e1 = new THREE.Euler(), q1 = Q(), q2 = Q(), q3 = Q(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), v6 = V(), m1 = new THREE.Matrix4(), X = V().set(1, 0, 0), Y = V().set(0, 1, 0);

  class Poser { // one full pose: a turn for every bone and where the hips are
    constructor(h) { this.h = h; this.q = new Float32Array(h.list.length * 4); this.p = V(); this.clear(); }
    clear() { const q = this.q; q.fill(0); for (let i = 3; i < q.length; i += 4) q[i] = 1; this.p.set(0, 0, 0); this.jaw = 0; this.lift = 0; this.lids = this.h.lidBase; this.eyeX = this.eyeY = 0; return this; }
    copy(o) { this.q.set(o.q); this.p.copy(o.p); this.jaw = o.jaw; this.lift = o.lift; this.lids = o.lids; this.eyeX = o.eyeX; this.eyeY = o.eyeY; return this; }
    // limbs turn x (forward), then z (out from the body), then y (about their own length)
    set(bone, x = 0, y = 0, z = 0) { const i = this.h.index[bone]; if (i === undefined) return this; e1.set(x * D, y * D, z * D, 'XZY'); q1.setFromEuler(e1); q1.toArray(this.q, i * 4); return this; }
    add(bone, x = 0, y = 0, z = 0) { const i = this.h.index[bone]; if (i === undefined) return this; e1.set(x * D, y * D, z * D, 'XZY'); q1.setFromEuler(e1); q2.fromArray(this.q, i * 4).multiply(q1).toArray(this.q, i * 4); return this; }
    turn(i, x, y, z) { e1.set(x * D, y * D, z * D, 'XZY'); q1.setFromEuler(e1).toArray(this.q, i * 4); } // the same by number
    lift = 0; // metres the crab's body sinks
    // mirrored limb: +y turns outward, +z lifts away from the body, on both sides
    limb(b, s, x = 0, y = 0, z = 0) { if (b === 'hand') this.set(SIDE[s].twist, 0, (s === 'L' ? y : -y) * .5, 0); return s === 'L' ? this.set(SIDE.L[b], x, y, -z) : this.set(SIDE.R[b], x, -y, z); }
    hand(s, name, k = 1) { const H = HANDS[name] || HANDS.rest, g = s === 'L' ? 1 : -1; for (let f = 0; f < 5; f++) for (let j = 0; j < 3; j++) { const c = H.curl[f][j] * k, sp = j === 0 ? (H.spread?.[f] || 0) * k : 0; if (f) this.set(FNG[s][f][j], sp, 0, c * g); else this.set(FNG[s][0][j], c * .55 + (j ? 0 : sp), 0, c * g * .62); } return this; }
    pose(name) { const c = this.h.compiled(name); return c ? this.copy(c) : this; }
    write(name) { // a named pose as written in humans-pose.js
      const P = POSES[name]; if (!P) return this; if (P.base) this.write(P.base); else this.clear();
      for (const k in P) { const v = P[k]; if (k === 'base' || k === 'meta') continue; if (k === 'jaw') this.jaw = v; else if (k === 'lids') this.lids = v; else if (k === 'eyes') { this.eyeX = v[0]; this.eyeY = v[1]; } else if (k === 'up') this.p.set(v[0] * this.h.size, v[1] * this.h.size, v[2] * this.h.size); else if (k === 'hand' && typeof v === 'string') { this.hand('L', v); this.hand('R', v); } else if (k === 'handPoseL') this.hand('L', v); else if (k === 'handPoseR') this.hand('R', v); else if (this.h.index[k] !== undefined) { if (/[LR]$/.test(k)) this.limb(k.slice(0, -1), k.slice(-1), v[0], v[1], v[2]); else this.set(k, v[0], v[1], v[2]); } else { this.limb(k, 'L', v[0], v[1], v[2]); this.limb(k, 'R', v[0], v[1], v[2]); } }
      return this;
    }
    mix(o, t) { const a = this.q, b = o.q; for (let i = 0; i < a.length; i += 4) { let d = a[i] * b[i] + a[i + 1] * b[i + 1] + a[i + 2] * b[i + 2] + a[i + 3] * b[i + 3], s = d < 0 ? -t : t, r = 1 - t, x = a[i] * r + b[i] * s, y = a[i + 1] * r + b[i + 1] * s, z = a[i + 2] * r + b[i + 2] * s, w = a[i + 3] * r + b[i + 3] * s, l = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1); a[i] = x * l; a[i + 1] = y * l; a[i + 2] = z * l; a[i + 3] = w * l; } this.p.lerp(o.p, t); this.jaw += (o.jaw - this.jaw) * t; this.lift += (o.lift - this.lift) * t; this.lids += (o.lids - this.lids) * t; this.eyeX += (o.eyeX - this.eyeX) * t; this.eyeY += (o.eyeY - this.eyeY) * t; return this; }
  }

  return class Human {
    constructor(name, gltf, o = {}) {
      this.name = name; this.opts = o; this.seed = o.seed ?? ctx.rng.int?.(0, 9999) ?? 1; const root = this.root = ctx.assets.clone(gltf.scene.children.length === 1 && gltf.scene.children[0].name === name ? gltf.scene.children[0] : gltf.scene); this.meta = { ...root.userData }; root.name = name; root.userData.human = this;
      this.bones = {}; this.list = []; this.index = {}; this.skinned = []; this.levels = [[], [], []]; const kind = o.skin || this.meta.skin || 'dead';
      const clear = []; root.traverse(n => {
        if (n.isBone) { this.bones[n.name] = n; this.index[n.name] = this.list.length; this.list.push(n); }
        if (n.isSkinnedMesh) { const g = n.parent !== root && n.parent.userData.lod !== undefined ? n.parent : n, l = g.userData.lod ?? n.userData.lod ?? 0, mn = n.material.name; n.material = mn === 'skin' ? mats.get(kind) : mats.get(mn === 'cloth' && n.geometry.attributes.uv1 ? 'cloth_s' : o.dry && (mn === 'cloth' || mn === 'hair') ? mn + '_dry' : mn); this.levels[l].push(n); this.skinned.push(n); n.receiveShadow = true; if (mn === 'jelly') clear.push([n, l]); n.castShadow = mn !== 'hair' && mn !== 'eye'; n.boundingSphere = new THREE.Sphere(V(), 1.35 * (this.meta.height || 1.75) / 1.75); n.boundingBox = new THREE.Box3(v1.set(-1.4, -.2, -1.4), v2.set(1.4, 2.4, 1.4)); }
      });
      for (const [n, l] of clear) { const d = new THREE.SkinnedMesh(n.geometry, mats.get('jelly_depth')); d.bind(n.skeleton, n.bindMatrix); d.boundingSphere = n.boundingSphere; d.boundingBox = n.boundingBox; d.frustumCulled = n.frustumCulled; n.parent.add(d); d.position.copy(n.position); d.quaternion.copy(n.quaternion); d.scale.copy(n.scale); n.renderOrder = 1; this.levels[l].push(d); }
      this.rest = this.list.map(b => b.position.clone()); this.size = (this.meta.height || 1.75) / 1.75; this.hipY = this.bones.hips.position.y; this.lidBase = o.lids ?? .12; const d = (a, b) => this.bones[a] && this.bones[b] ? this.bones[b].position.length() : .4; this.len = { arm: d('armL', 'foreL'), fore: d('foreL', 'handL'), thigh: d('thighL', 'shinL'), shin: d('shinL', 'footL'), drop: -this.bones.thighL.position.y, ankle: this.hipY + this.bones.thighL.position.y + this.bones.shinL.position.y + this.bones.footL.position.y };
      this.cache = new Map(); this.A = new Poser(this); this.B = new Poser(this); this.now = new Poser(this); this.old = new Poser(this); this.clip = null; this.t = 0; this.speed = 1; this.fade = 1; this.fadeT = 0; this.static = true; this.dirty = true; this.still = false; this.was = V(); this.rate = 0; this.extra = findExtras(this, V, Q); this.morphs = this.skinned.filter(m => m.morphTargetInfluences?.length);
      this.lookAt = null; this.lookK = 0; this.lookYaw = this.lookPitch = 0; this.eyeAt = null; this.jawT = null; this.jawV = 0; this.speaker = null; this.lidT = null; this.blink = 0; this.nextBlink = 2; this.breath = o.breath ?? 0; this.sway = o.sway ?? 0; this.twitch = 0; this.ik = { footL: null, footR: null, handL: null, handR: null }; this.wet = 1; this.driven = null; this.lod = -1; this.ready = true; this.pose('stand'); this.now.copy(this.A); this.setLOD(o.lod ?? 0); this.apply();
    }
    // Poses are worked out once per person. Lying ones are lifted or dropped so that chest and hips rest on the root's own level.
    compiled(name) {
      let c = this.cache.get(name); if (c) return c; const P = POSES[name]; if (!P) return null; c = new Poser(this).write(name); this.cache.set(name, c); let hip = P.hips, up = P.up; for (let b = P.base; b && POSES[b]; b = POSES[b].base) { hip ??= POSES[b].hips; up ??= POSES[b].up; }
      c.lying = !!hip && Math.abs(hip[0]) > 55; if (c.lying && !up) { const keep = this.now; this.now = c; this.apply(true); const S = this.samples ??= makeSamples(this); this.root.updateWorldMatrix(true, true); m1.copy(this.root.matrixWorld).invert(); let low = 9; for (const n of CORE) for (const p of S[n] || []) { v1.copy(p).applyMatrix4(this.bones[n].matrixWorld).applyMatrix4(m1); if (v1.y < low) low = v1.y; } c.p.y = -low - .012; this.now = keep; this.apply(true); }
      return c;
    }
    // ---- public ----
    // stride clips (walks, crawls, climbs) move on by the distance the root really travels. rate: metres a second, to run one on the spot.
    play(clip, { fade = .35, loop = true, speed = 1, then = null, at = 0, rate = 0 } = {}) { const c = CLIPS[clip]; if (!c) { if (POSES[clip]) return this.pose(clip, fade); return this; } this.rate = rate; if (c === this.clip && loop && c.loop !== false && fade > 0) { this.speed = speed; return this; } this.was.copy(this.root.position); this.old.copy(this.now); this.clip = c; this.clipName = clip; this.loop = loop && c.loop !== false; this.speed = speed; this.t = at; this.fade = fade; this.fadeT = 0; this.static = false; this.then = then; this.ended = false; this.dirty = true; return this; }
    pose(name, fade = 0) { if (!POSES[name]) return CLIPS[name] ? this.play(name, { fade, loop: CLIPS[name].loop }) : this; this.old.copy(this.now); this.A.pose(name); this.poseName = name; this.clip = null; this.clipName = null; this.static = true; this.fade = fade; this.fadeT = 0; this.dirty = true; if (!fade) { this.now.copy(this.A); this.apply(); } return this; }
    look(p) { this.lookAt = p ? (this._look ??= V()).copy(p) : null; this.dirty = true; return this; }
    eyes(p) { this.eyeAt = p ? (this._eye ??= V()).copy(p) : null; this.dirty = true; return this; }
    jaw(v) { this.jawT = v; this.dirty = true; return this; }
    lids(v) { this.lidT = v; this.dirty = true; return this; }
    face(name, v) { for (const m of this.morphs) { const i = m.morphTargetDictionary?.[name]; if (i !== undefined) m.morphTargetInfluences[i] = v; } return this; }
    reach(s, p, k = 1) { const n = 'hand' + s; this.ik[n] = p ? Object.assign(this.ik[n] || { p: V() }, { k }) : null; if (p) this.ik[n].p.copy(p); this.dirty = true; return this; }
    plant(s, p, k = 1) { const n = 'foot' + s; this.ik[n] = p ? Object.assign(this.ik[n] || { p: V() }, { k }) : null; if (p) this.ik[n].p.copy(p); this.dirty = true; return this; }
    ragdoll(on, o) { if (on) { this.driven = ctx.sys.physics?.ragdoll?.(this, o || {}) || null; return this.driven; } if (this.driven) { this.driven.stop?.(); this.driven = null; if (!this.dead) this.caught(o?.y); } this.dirty = true; return null; }
    // after a ragdoll: the same bones in the same place, but the root back on the ground under him and the head along his yaw, so a clip can take over without a jump
    caught(y) {
      const H = this.bones.hips, r = this.root, N = this.now, L = this.list, i = this.index.hips; r.updateWorldMatrix(true, true); v1.setFromMatrixPosition(H.matrixWorld); H.getWorldQuaternion(q1); v2.setFromMatrixPosition(this.bones.head.matrixWorld).sub(v1); if (Math.hypot(v2.x, v2.z) > .2) this.yaw = Math.atan2(v2.x, -v2.z);
      for (let k = 0; k < L.length; k++) L[k].quaternion.toArray(N.q, k * 4); r.position.set(v1.x, y ?? v1.y - .17, v1.z); r.quaternion.setFromAxisAngle(Y, -(this.yaw ?? 0)); r.updateWorldMatrix(true, true); H.parent.getWorldQuaternion(q2).invert().multiply(q1).toArray(N.q, i * 4); N.p.copy(H.parent.worldToLocal(v1)).sub(this.rest[i]); this.was.copy(r.position); this.A.copy(N); this.static = true; this.clip = null; this.clipName = null; this.poseName = null;
    }
    setLOD(n) { n = clamp(n | 0, 0, 2); if (n === this.lod) return; this.lod = n; for (let i = 0; i < 3; i++) for (const m of this.levels[i]) m.visible = i === n && !m.userData.hide; }
    hideHead(on = true) { for (const m of this.skinned) { const g = m.name + (m.parent?.name || ''); if (g.includes('_head')) { m.userData.hide = on; m.visible = !on && this.levels[this.lod].includes(m); } } return this; }
    dispose() { this.ragdoll(false); this.root.removeFromParent(); for (const m of this.skinned) m.skeleton?.dispose?.(); this.dead = true; }
    bonePos(n, out) { const b = this.bones[n]; b.updateWorldMatrix(true, false); return out.setFromMatrixPosition(b.matrixWorld); }
    // ---- every drawn frame ----
    update(dt, now) {
      if (this.driven?.active || this.dead) return; this.life(dt, now); if (!this.dirty && this.static && this.fadeT >= this.fade && !this.breath && !this.sway && !this.lookAt && !this.eyeAt && !this.speaker && !this.twitch && !this.extra && !this.hasIK()) return;
      const N = this.now;
      if (this.clip) { if (this.clip.stride) { let d = this.was.distanceTo(this.root.position); this.was.copy(this.root.position); if (d > 1.5) d = 0; this.t += (d + this.rate * dt) * this.speed / (this.clip.stride * this.size); } else this.t += dt * this.speed; const L = this.clip.len || 1; if (!this.loop && this.t >= L) { this.t = L; if (!this.ended) { this.ended = true; const f = this.then || this.clip.then; this.then = null; if (typeof f === 'string') { this.clip.fn(this, L, this.A); this.now.copy(this.A); this.play(f); } else f?.(); } } this.A.clear(); this.clip.fn(this, this.loop ? this.t : Math.min(this.t, L), this.A); }
      if (this.fadeT < this.fade) { this.fadeT += dt; const k = clamp(this.fadeT / this.fade, 0, 1); N.copy(this.old).mix(this.A, k * k * (3 - 2 * k)); } else N.copy(this.A);
      this.layers(dt, now, N); this.apply(); if (this.extra?.chain) this.hang(dt); if (this.extra?.heap) this.heap(); this.dirty = false;
    }
    hasIK() { const k = this.ik; return k.footL || k.footR || k.handL || k.handR; }
    life(dt, now) { // blinking and speech
      const sp = this.speaker && ctx.sys.voice?.level?.(this.speaker), t = sp != null && this.speaker ? sp : this.jawT; if (t != null) { this.jawV += (t - this.jawV) * Math.min(1, dt * 18); this.dirty = true; }
      if (this.opts.blinks) { this.nextBlink -= dt; if (this.nextBlink < 0) { this.blink = 1; this.nextBlink = this.opts.blinks * (.6 + .8 * Math.abs(Math.sin(now * 7.3 + this.seed))); } if (this.blink > 0) { this.blink = Math.max(0, this.blink - dt / .16); this.dirty = true; } }
    }
    layers(dt, now, N) {
      const s = this.seed; if (this.breath) { const b = Math.sin(now * 1.55 + s) * this.breath; N.add('chest', b * 1.3, 0, 0); N.add('spine', -b * .5, 0, 0); N.add('shoulderL', 0, 0, b * 1.2); N.add('shoulderR', 0, 0, -b * 1.2); N.add('neck', -b * .7, 0, 0); }
      if (this.sway) { const a = Math.sin(now * .61 + s) * this.sway, b = Math.sin(now * .43 + s * 2.1) * this.sway; N.add('spine', b * .7, a * .6, a); N.add('chest', -b * .4, 0, -a * .7); N.add('head', b * .5, 0, -a * .5); }
      if (this.twitch) { const n = Math.sin(now * 31 + s) * Math.sin(now * 17.3) * Math.sin(now * 2.1 + s) * this.twitch; N.add('head', n * 4, n * 7, n * 3); N.add('shoulderR', 0, 0, n * 4); }
      if (this.extra) this.alive(dt, now, N);
      const want = this.lookAt ? 1 : 0; this.lookK += (want - this.lookK) * Math.min(1, dt * 4); if (this.lookK > .01 && this._look) this.turnHead(this._look, this.lookK, dt, N);
    }
    alive(dt, now, N) { // what moves by itself: his beard, her hair, the fish in his belly
      const X = this.extra, s = this.seed; for (let i = 0; i < X.eels.length; i++) { const e = X.eels[i], w = 1.1 + (i * 37 % 10) * .13, f = i * 2.4 + s, burst = Math.max(0, Math.sin(now * .47 + i * 1.9 + s)) ** 3, a = 7 + burst * 20; for (let j = 0; j < e.length; j++) N.turn(e[j], Math.sin(now * w * 2 + f - j * 1.1) * a * .7 - (j ? 0 : 3), Math.sin(now * w + f * 1.7 - j) * a * .6, Math.sin(now * w * 1.6 + f - j * 1.3) * a); }
      for (let i = 0; i < X.hair.length; i++) { const e = X.hair[i]; for (let j = 0; j < e.length; j++) N.turn(e[j], Math.sin(now * .52 + i * 1.3 - j * .8) * (5 + j * 4), Math.sin(now * .31 + i * 2.1 - j * .6) * 6, Math.sin(now * .43 + i * 1.7 - j * .9) * (6 + j * 4)); }
      for (let i = 0; i < X.fish.length; i++) { const t = now * (.35 + i * .06) + i * 2.1, dart = Math.sin(t * .6 + i) ** 9 * 60; N.turn(X.fish[i], Math.sin(t * 1.3) * 7, (t * 22 * (i % 2 ? -1 : 1) + dart) % 360, Math.sin(t * 9) * 3); }
    }
    hang(dt) { // the loose chain hangs straight down and lags behind the fist
      const C = this.extra.chain, b = C.b[0]; b.parent.updateWorldMatrix(true, false); v1.copy(b.position).applyMatrix4(b.parent.matrixWorld); if (!C.on) { C.last.copy(v1); C.on = true; } v2.copy(v1).sub(C.last); C.last.copy(v1); if (dt > 1e-5) { v2.multiplyScalar(1 / dt); if (v2.lengthSq() > 400) v2.set(0, 0, 0); C.acc.copy(v2).sub(C.v).multiplyScalar(Math.min(1, dt * 6)); C.v.add(C.acc); const k = 46, c = 3.2; v3.copy(C.v).multiplyScalar(-.16).sub(C.tilt).multiplyScalar(k * dt); C.rate.add(v3).multiplyScalar(Math.max(0, 1 - c * dt)); C.tilt.addScaledVector(C.rate, dt); if (C.tilt.lengthSq() > 9) C.tilt.setLength(3); }
      v4.set(C.tilt.x, -1, C.tilt.z).normalize(); v4.y = Math.min(v4.y, .6); q1.setFromUnitVectors(v5.set(0, -1, 0), v4); this.root.getWorldQuaternion(q2); q1.multiply(q2); b.parent.getWorldQuaternion(q3).invert(); b.quaternion.copy(q3.multiply(q1)); for (let i = 1; i < C.b.length; i++) { e1.set(C.rate.z * 1.6 * D * i, 0, -C.rate.x * 1.6 * D * i); C.b[i].quaternion.setFromEuler(e1); }
    }
    heap() { // Maud's life jackets: a pile on the ground at her left side
      const B = this.bones, b = this.extra.heap; if (this.heapP === this.poseName && this.heapC === this.clipName) return; this.heapP = this.poseName; this.heapC = this.clipName; const sd = this.opts.seed; if (this.opts.jackets === false || this.opts.jackets == null && sd != null && (sd - 12) % 97) { b.scale.setScalar(1e-4); return; } // bodies-view seeds with id*97+who: only number 12 carries them, not number 28 who shares her shape
      this.root.updateWorldMatrix(true, true); v1.setFromMatrixPosition(B.thighL.matrixWorld); v2.setFromMatrixPosition(B.thighR.matrixWorld); this.root.worldToLocal(v1); this.root.worldToLocal(v2); v3.copy(v1).sub(v2).setY(0); if (v3.length() < .06) v3.set(-1, 0, 0); v3.normalize(); v4.copy(v1).add(v2).multiplyScalar(.5); b.position.set(v4.x + v3.x * .50, 0, v4.z + v3.z * .50); b.rotation.set(0, Math.atan2(-v3.x, -v3.z) + .3, 0);
    }
    turnHead(p, k, dt, N) { // neck and head share the turn, within what a neck can do
      this.writeChain(N, 'chest'); const b = this.bones.neck; b.parent.updateWorldMatrix(true, false); v1.copy(b.position).applyMatrix4(b.parent.matrixWorld); v2.copy(p).sub(v1); b.parent.getWorldQuaternion(q1).invert(); v2.applyQuaternion(q1); const yaw = clamp(Math.atan2(-v2.x, -v2.z) / D, -78, 78), pit = clamp(Math.atan2(v2.y, Math.hypot(v2.x, v2.z)) / D, -45, 50), r = Math.min(1, dt * 5) || 1; this.lookYaw += (yaw - this.lookYaw) * r; this.lookPitch += (pit - this.lookPitch) * r; const a = this.lookYaw * k, c = this.lookPitch * k; N.add('neck', c * .4, a * .45, 0); N.add('head', c * .6, a * .55, 0);
    }
    writeChain(N, upto) { let b = this.bones[upto]; while (b && b.isBone) { const i = this.index[b.name]; b.quaternion.fromArray(N.q, i * 4); b = b.parent; } this.bones.hips.position.copy(this.rest[this.index.hips]).add(N.p); }
    apply(raw = false) { // buffer -> bones. raw: no reaching
      const N = this.now, L = this.list; for (let i = 0; i < L.length; i++) L[i].quaternion.fromArray(N.q, i * 4); this.bones.hips.position.copy(this.rest[this.index.hips]).add(N.p);
      if (!raw) for (const s of LR) { const a = s === 'L' ? this.ik.footL : this.ik.footR, h = s === 'L' ? this.ik.handL : this.ik.handR; if (a) this.solve(s, 'thigh', 'shin', 'foot', a.p, a.k, -1); if (h) this.solve(s, 'arm', 'fore', 'hand', h.p, h.k, 1); }
      if (this.bones.c0_1) this.bones.c0_1.position.y = this.rest[this.index.c0_1].y - N.lift * this.size;
      const jw = Math.max(N.jaw, this.jawT != null || this.speaker ? this.jawV : 0); if (this.bones.jaw) this.bones.jaw.quaternion.setFromAxisAngle(X, -jw * 24 * D); if (this.speaker || this.jawT != null) { this.face('open', clamp(this.jawV * .8, 0, 1)); this.face('wide', clamp(this.jawV * 1.6 - .9, 0, .6)); }
      const shut = Math.max(clamp(this.lidT ?? N.lids, -.3, 1), this.blink > 0 ? Math.sin(this.blink * Math.PI) : 0); for (const s of LR) { const l = this.bones[SIDE[s].lid]; if (l) l.quaternion.setFromAxisAngle(X, -shut * 38 * D); }
      let ex = N.eyeX, ey = N.eyeY; for (const s of LR) { const b = this.bones[SIDE[s].eye]; if (!b) continue; if (this.eyeAt) { b.parent.updateWorldMatrix(true, false); v1.copy(b.position).applyMatrix4(b.parent.matrixWorld); v2.copy(this._eye).sub(v1); b.parent.getWorldQuaternion(q1).invert(); v2.applyQuaternion(q1); ey = clamp(Math.atan2(-v2.x, -v2.z) / D, -32, 32); ex = clamp(Math.atan2(v2.y, Math.hypot(v2.x, v2.z)) / D, -22, 20); } e1.set(ex * D, ey * D, 0, 'YXZ'); b.quaternion.setFromEuler(e1); }
      for (const m of this.skinned) if (m.visible) m.boundingSphere.center.copy(this.bones.hips.position);
    }
    // two-bone reach: puts the wrist or ankle at a world point, bending the elbow or knee the way it bends now
    solve(s, a, b, c, goal, k, dir) {
      const A = this.bones[SIDE[s][a]], B = this.bones[SIDE[s][b]], C = this.bones[SIDE[s][c]]; A.parent.updateWorldMatrix(true, false); A.updateMatrixWorld(true); const la = B.position.length(), lb = C.position.length();
      v1.setFromMatrixPosition(A.matrixWorld); v2.setFromMatrixPosition(B.matrixWorld); v3.setFromMatrixPosition(C.matrixWorld); v4.copy(goal); if (k < 1) v4.lerpVectors(v3, goal, k); v4.sub(v1); const d = clamp(v4.length(), Math.abs(la - lb) + .03, (la + lb) * .998); v4.normalize();
      C.getWorldQuaternion(q3); // keep the hand's or foot's own turn
      // bend: the hinge is the bone's own x axis
      const cosB = clamp((la * la + lb * lb - d * d) / (2 * la * lb), -1, 1); B.quaternion.setFromAxisAngle(X, dir * (Math.PI - Math.acos(cosB))); A.updateMatrixWorld(true); v3.setFromMatrixPosition(C.matrixWorld).sub(v1).normalize(); q1.setFromUnitVectors(v3, v4); A.getWorldQuaternion(q2).premultiply(q1); A.parent.getWorldQuaternion(q1).invert(); A.quaternion.copy(q1.multiply(q2)); A.updateMatrixWorld(true); B.getWorldQuaternion(q1).invert(); C.quaternion.copy(q1.multiply(q3)); C.updateMatrixWorld(true);
    }
    // ---- lying on real ground ----
    // ground() rests the body on sand, rock or a floor. Pass a height, or a function (x, z) -> height, for anything else. Standing people get their feet put on it.
    ground(f) {
      const T = ctx.sys.terrain, r = this.root.position, h = T?.height ? (x, z) => T.height(x, z) : ctx.sys.sand?.inSand ? (x, z) => ctx.sys.sand.inSand(x, z) ? ctx.sys.sand.height(x, z) : groundHeight(x, z) : groundHeight; let g = typeof f === 'function' ? f : typeof f === 'number' ? () => f : h; if (f === undefined && r.y - h(r.x, r.z) > .6) { const y = r.y; g = () => y; }
      if (this.cache.get(this.poseName)?.lying && this.static) return this.settle(g); r.y = g(r.x, r.z); this.dirty = true; return this;
    }
    // Moves and bends the body until chest, hips, head and limbs rest on ground(x, z). Call once after setting root position and yaw.
    settle(ground, { sink = .012, tilt = true } = {}) {
      const root = this.root; root.updateMatrixWorld(true); const S = this.samples ??= makeSamples(this); if (tilt) { const e = .55; v1.set(0, 0, 0).applyMatrix4(root.matrixWorld); const nx = ground(v1.x - e, v1.z) - ground(v1.x + e, v1.z), nz = ground(v1.x, v1.z - e) - ground(v1.x, v1.z + e); v2.set(nx, 2 * e, nz).normalize(); const yaw = this.yaw ?? 0; q1.setFromUnitVectors(Y, v2); root.quaternion.setFromAxisAngle(Y, -yaw).premultiply(q1); }
      const A = this.A, low = (names) => { root.updateMatrixWorld(true); let m = 9; for (const n of names) for (const p of S[n] || []) { v1.copy(p).applyMatrix4(this.bones[n].matrixWorld); const c = v1.y - ground(v1.x, v1.z); if (c < m) m = c; } return m; };
      const put = () => { this.now.copy(A); this.apply(); }; put(); const core = CORE; for (let it = 0; it < 3; it++) { const c = low(core); root.position.y -= c + sink; put(); }
      const limb = (joint, names, max = 60) => { let used = 0; for (let it = 0; it < 5; it++) { const c = low(names); if (Math.abs(c + sink * .5) < .006) break; const b = this.bones[joint], i = this.index[joint]; root.updateMatrixWorld(true); v1.setFromMatrixPosition(b.matrixWorld); v2.set(0, 0, 0); let n = 0; for (const nm of names) for (const p of S[nm] || []) { v3.copy(p).applyMatrix4(this.bones[nm].matrixWorld); v2.add(v3); n++; } if (!n) return; v2.multiplyScalar(1 / n).sub(v1); const len = Math.hypot(v2.x, v2.z); if (len < .03) return; let ang = clamp(-(c + sink * .5) / (len * 1.5), -.5, .5); ang = clamp(used + ang, -max * D, max * D) - used; if (Math.abs(ang) < .002) return; used += ang; v3.set(-v2.z, 0, v2.x).normalize(); // axis level with the ground, across the limb
        q1.setFromAxisAngle(v3, ang); b.getWorldQuaternion(q2).premultiply(q1); b.parent.getWorldQuaternion(q3).invert(); q3.multiply(q2).toArray(A.q, i * 4); put(); } };
      const L = this.settleMap || DEFAULT_LIMBS; for (const [j, n, max] of L) limb(j, n, max); if (this.extra?.heap) this.heap(); this.dirty = true; return this;
    }
  };
}
// bones beyond the usual ones, by name: e0_1.. eels, hr0_1.. floating hair, fish_1.., ch_1.. loose chain, lj1 pile of life jackets
function findExtras(h, V, Q) {
  const x = { eels: [], hair: [], fish: [], chain: null }, B = h.bones; let any = false; const chainOf = (p, out) => { for (let i = 0; i < 20; i++) { const c = []; for (let j = 1; j < 6 && B[`${p}${i}_${j}`]; j++) c.push(h.index[`${p}${i}_${j}`]); if (!c.length) break; out.push(c); any = true; } };
  chainOf('e', x.eels); chainOf('hr', x.hair); for (let i = 1; B['fish_' + i]; i++) { x.fish.push(h.index['fish_' + i]); any = true; } if (B.ch_1) { const b = []; for (let i = 1; B['ch_' + i]; i++) b.push(B['ch_' + i]); x.chain = { b, last: V(), v: V(), acc: V(), tilt: V(), rate: V(), on: false }; any = true; } if (B.lj1) { x.heap = B.lj1; any = true; } return any ? x : null;
}
const CORE = ['hips', 'spine', 'chest'];
const fing = (s) => [1, 2, 3, 4, 5].flatMap(f => [`f${f}${s}_1`, `f${f}${s}_2`, `f${f}${s}_3`]);
const DEFAULT_LIMBS = [['chest', ['head', 'jaw'], 9], ['neck', ['head', 'jaw'], 9], ['armL', ['foreL', 'twistL', 'handL']], ['armR', ['foreR', 'twistR', 'handR']], ['foreL', ['handL', 'twistL']], ['foreR', ['handR', 'twistR']], ['handL', fing('L')], ['handR', fing('R')], ['thighL', ['shinL', 'footL']], ['thighR', ['shinR', 'footR']], ['shinL', ['footL', 'toeL']], ['shinR', ['footR', 'toeR']]];
// a few hundred skin points, each tied to its strongest bone, in that bone's space
function makeSamples(h) {
  const out = {}, m = h.levels[2][0] || h.levels[0][0], g = m.geometry, p = g.attributes.position, j = g.attributes.skinIndex, w = g.attributes.skinWeight, V = h.bones.hips.position.constructor, v = new V(), step = Math.max(1, Math.floor(p.count / 1400));
  for (let i = 0; i < p.count; i += step) { let b = 0, bw = 0; for (let k = 0; k < 4; k++) { const x = w.getComponent(i, k); if (x > bw) { bw = x; b = j.getComponent(i, k); } } const bone = m.skeleton.bones[b]; v.fromBufferAttribute(p, i).applyMatrix4(m.skeleton.boneInverses[b]); (out[bone.name] ??= []).push(v.clone()); } return out;
}
