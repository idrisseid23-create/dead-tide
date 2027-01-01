// Wick, the cat. Same calls as a Human where they make sense: play, pose, look, eyes, lids, setLOD, dispose, update.
// Poses and clips: stand, sit, loaf, arch, sleep, walk, run, groom. Root on the floor, nose along the yaw direction. hiss() opens the mouth and arches.
const D = Math.PI / 180, { sin, cos, max, min, sqrt, acos, atan2, hypot, PI } = Math, TAU = PI * 2, clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, LR = ['L', 'R'], TAIL = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => 'tail' + i);
const LEGS = [['shL', 'elL', 'wrL', 'paL', -1, .25], ['shR', 'elR', 'wrR', 'paR', -1, .75], ['hiL', 'knL', 'hoL', 'foL', 1, 0], ['hiR', 'knR', 'hoR', 'foR', 1, .5]];

export function createCatClass(ctx, mats) {
  const { THREE } = ctx, e1 = new THREE.Euler(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion();
  return class Cat {
    constructor(name, gltf, o = {}) {
      this.name = name; this.opts = o; this.root = ctx.assets.clone(gltf.scene.children.length === 1 ? gltf.scene.children[0] : gltf.scene); this.root.name = name; this.root.userData.human = this; this.bones = {}; this.list = []; this.index = {}; this.skinned = []; this.levels = [[], [], []]; this.size = 1; this.seed = o.seed ?? 5;
      this.root.traverse(n => { if (n.isBone) { this.bones[n.name] = n; this.index[n.name] = this.list.length; this.list.push(n); } if (n.isSkinnedMesh) { n.material = mats.get(n.material.name); this.levels[n.userData.lod ?? 0].push(n); this.skinned.push(n); n.castShadow = n.material.name !== 'eye'; n.receiveShadow = true; n.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .2, 0), .7); n.boundingBox = new THREE.Box3(new THREE.Vector3(-.7, -.1, -.7), new THREE.Vector3(.7, .8, .7)); } });
      const n = this.list.length; this.rest = this.list.map(b => b.position.clone()); this.par = this.list.map(b => b.parent.isBone ? this.index[b.parent.name] : -1); this.a = new Float32Array(n * 3 + 2); this.b = new Float32Array(n * 3 + 2); this.pitch = new Float32Array(n); this.W = this.rest.map(p => p.clone()); for (let i = 0; i < n; i++) if (this.par[i] >= 0) this.W[i].add(this.W[this.par[i]]); this.legs = LEGS.map(l => ({ i: l.slice(0, 4).map(k => this.index[k]), s: l[4], ph: l[5] }));
      this.t = 0; this.was = new THREE.Vector3(); this.fade = 1; this.fadeT = 1; this.clip = 'sit'; this.target = null; this.lookYaw = this.lookPitch = 0; this.blink = 0; this.next = 4; this.shut = 0; this.mouth = 0; this.flick = 0; this.rate = 0; this.extra = null; this.ready = true; this.setLOD(o.lod ?? 0); this.play('sit', { fade: 0 }); this.update(0, 0);
    }
    play(c, { fade = .4, rate = 0 } = {}) { this.rate = rate; if (c === this.clip && fade) return this; this.b.set(this.a); this.clip = c; this.fade = fade; this.fadeT = 0; return this; }
    pose(c, fade = 0) { return this.play(c, { fade }); }
    look(p) { this.target = p ? (this._t ??= new THREE.Vector3()).copy(p) : null; return this; } eyes(p) { return this.look(p); } lids(v) { this.shut = v ?? 0; return this; } jaw(v) { this.mouth = v || 0; return this; } hiss() { this.play('arch', { fade: .12 }); this.mouth = 1; return this; }
    face() { return this; } reach() { return this; } plant() { return this; } ragdoll() { return null; } hideHead() { return this; } ground(f) { if (typeof f === 'number') this.root.position.y = f; return this; }
    setLOD(n) { this.lod = clamp(n | 0, 0, 2); for (let i = 0; i < 3; i++) for (const m of this.levels[i]) m.visible = i === this.lod; }
    dispose() { this.root.removeFromParent(); for (const m of this.skinned) m.skeleton?.dispose?.(); this.dead = true; }
    bonePos(n, out) { const b = this.bones[n]; b.updateWorldMatrix(true, false); return out.setFromMatrixPosition(b.matrixWorld); }
    // turns in degrees. pitch keeps the running total down the chain, so legs can be aimed at real directions
    set(n, x, y = 0, z = 0) { const i = typeof n === 'number' ? n : this.index[n], a = this.a; a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z; this.pitch[i] = x + (this.par[i] >= 0 ? this.pitch[this.par[i]] : 0); }
    aim(i, to, rest) { const p = this.par[i]; this.set(i, to - rest - (p >= 0 ? this.pitch[p] : 0)); }
    angle(i, j) { const a = this.W[i], b = this.W[j]; return atan2(-(b.z - a.z), -(b.y - a.y)) / D; }
    leg(l, dz, dy, toe = 0) { // paw moved dz forward and dy up from where it stands at rest, whatever the body does
      const [A, B, C, E] = l.i, W = this.W, n = this.list.length * 3, hp = this.hipAt(A), a = hypot(W[B].y - W[A].y, W[B].z - W[A].z), b = hypot(W[C].y - W[B].y, W[C].z - W[B].z), y = W[C].y + dy - hp.y, z = W[C].z - dz - hp.z, d = clamp(hypot(y, z), Math.abs(a - b) + .004, (a + b) * .998), th = atan2(-z, -y), k1 = acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), k2 = acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1)), f = th + l.s * k1;
      this.aim(A, f / D, this.angle(A, B)); this.aim(B, (f - l.s * (PI - k2)) / D, this.angle(B, C)); this.aim(C, this.angle(C, E) + toe, this.angle(C, E));
    }
    hipAt(i) { // where a leg joins the body now, in the side view
      const p = this.par[i], o = v1.set(0, 0, 0), chain = this._c ??= []; chain.length = 0; for (let k = i; k >= 0; k = this.par[k]) chain.push(k); for (let j = chain.length - 1; j >= 0; j--) { const k = chain[j], r = this.rest[k], t = (this.par[k] >= 0 ? this.pitch[this.par[k]] : 0) * D; o.y += r.y * cos(t) - r.z * sin(t); o.z += r.y * sin(t) + r.z * cos(t); if (j === chain.length - 1) o.y += this.a[this.list.length * 3]; } return o;
    }
    tail(t, amp, up, curl) { for (let j = 1; j < 9; j++) this.set(TAIL[j], (j === 1 ? up : curl), sin(t * 1.1 - j * .7) * amp, 0); }
    write(t, now) {
      const L = this.list.length * 3, c = this.clip, A = this.a; A.fill(0); this.pitch.fill(0); const br = sin(now * 2.1) * .8;
      if (c === 'sit' || c === 'groom') { A[L] = -.157; this.set('hips', 43); this.set('spine', 6 + br * .4); this.set('chest', -9); this.set('neck', -8); this.set('head', -33); for (const l of this.legs) if (l.s < 0) this.leg(l, -.022, 0); else { const [h, k, o, f] = l.i; this.aim(h, 74, this.angle(h, k)); this.aim(k, -66, this.angle(k, o)); this.aim(o, 84, this.angle(o, f)); } this.tail(now * .6, 9, -62, 5); if (c === 'groom') { this.leg(this.legs[0], .07, .15 + sin(now * 5) * .008, 50); this.set('head', -50 + sin(now * 5) * 6, 10, 0); } }
      else if (c === 'loaf' || c === 'sleep') { A[L] = -.145; this.set('hips', 3 + br * .5); this.set('spine', -2); for (const l of this.legs) { const [h, k, o, f] = l.i; if (l.s < 0) { this.aim(h, 40, this.angle(h, k)); this.aim(k, 82, this.angle(k, o)); this.aim(o, 88, this.angle(o, f)); } else { this.aim(h, 80, this.angle(h, k)); this.aim(k, -80, this.angle(k, o)); this.aim(o, 86, this.angle(o, f)); } } this.set('neck', c === 'sleep' ? -40 : -4); this.set('head', c === 'sleep' ? 6 : 0); this.tail(now * .3, 4, 12, 4); for (let j = 1; j < 9; j++) A[this.index[TAIL[j]] * 3 + 1] = 17; }
      else if (c === 'arch') { A[L] = .012; this.set('hips', -20); this.set('spine', 30); this.set('chest', -34); this.set('neck', -6); this.set('head', 22); for (const l of this.legs) this.leg(l, l.s < 0 ? -.03 : .035, 0); this.tail(now * 4, 3, 74, 7); this.set('earL', -50); this.set('earR', -50); }
      else if (c === 'walk' || c === 'run') {
        const run = c === 'run', half = run ? .12 : .068, duty = run ? .45 : .66, lift = run ? .05 : .026; A[L] = -.006 + sin(t * TAU * 2) * .003; this.set('hips', run ? sin(t * TAU) * 7 : 0, cos(t * TAU) * 4, sin(t * TAU) * 2); this.set('spine', run ? -sin(t * TAU) * 9 : 0, -cos(t * TAU) * 4); this.set('chest', 0, -cos(t * TAU) * 2); this.set('neck', -10, 0); this.set('head', 9 + sin(t * TAU * 2 + 1) * 1.5);
        for (const l of this.legs) { let u = t + (run ? (l.s > 0 ? 0 : .5) + l.ph * .2 : l.ph); u -= Math.floor(u); if (u < duty) this.leg(l, mix(half, -half, u / duty), 0, -14 * max(0, u / duty - .7) / .3); else { const q = (u - duty) / (1 - duty), e = q * q * (3 - 2 * q); this.leg(l, mix(-half, half, e), sin(q * PI) * lift, mix(-40, 10, e)); } } this.tail(t * TAU * .5, 7, 28, -6);
      } else { for (const l of this.legs) this.leg(l, 0, 0); this.set('chest', br * .3); this.tail(now * .7, 8, 30, -7); }
    }
    update(dt, now) {
      const d = this.was.distanceTo(this.root.position); this.was.copy(this.root.position); this.t += ((d < 1 ? d : 0) + this.rate * dt) / (this.clip === 'run' ? .53 : .206); this.write(this.t, now); const n = this.list.length, A = this.a, k = this.fadeT < this.fade ? (this.fadeT += dt, clamp(this.fadeT / this.fade, 0, 1)) : 1;
      if (this.target) { const b = this.bones.head; b.updateWorldMatrix(true, false); v1.setFromMatrixPosition(b.matrixWorld); v2.copy(this.target).sub(v1); this.root.getWorldQuaternion(q1).invert(); v2.applyQuaternion(q1); const y = clamp(atan2(-v2.x, -v2.z) / D, -85, 85), p = clamp(atan2(v2.y, hypot(v2.x, v2.z)) / D, -40, 45), r = min(1, dt * 7); this.lookYaw += (y - this.lookYaw) * r; this.lookPitch += (p - this.lookPitch) * r; } else { this.lookYaw *= 1 - min(1, dt * 3); this.lookPitch *= 1 - min(1, dt * 3); }
      const h = this.index.head * 3, m = this.index.neck * 3; A[h] += this.lookPitch * .6; A[m] += this.lookPitch * .4; A[h + 1] += this.lookYaw * .6; A[m + 1] += this.lookYaw * .4; A[this.index.jaw * 3] = -this.mouth * 26; this.flick = sin(now * .9 + this.seed) * sin(now * 7.1) > .86 ? 1 : this.flick * .8; A[this.index.earR * 3 + 1] += this.flick * 24;
      this.next -= dt; if (this.next < 0) { this.blink = 1; this.next = 3.5 + 3 * Math.abs(sin(now * 3.3)); } this.blink = max(0, this.blink - dt / .3); const open = clamp(1 - max(this.shut, this.clip === 'sleep' ? 1 : 0, sin(this.blink * PI)), .06, 1); for (const s of LR) { const b = this.bones[s === 'L' ? 'eyeL' : 'eyeR'], i = this.index[b.name]; b.scale.set(.92, .60 * open, .92); A[i * 3 + 2] = s === 'L' ? -14 : 14; } // narrowed, slanting up and out
      if (k < 1) { const e = k * k * (3 - 2 * k), B = this.b; for (let i = 0; i < A.length; i++) A[i] = B[i] + (A[i] - B[i]) * e; } for (let i = 0; i < n; i++) this.list[i].quaternion.setFromEuler(e1.set(A[i * 3] * D, A[i * 3 + 1] * D, A[i * 3 + 2] * D, 'YXZ')); this.list[this.index.hips].position.y = this.rest[this.index.hips].y + A[n * 3];
    }
  };
}
