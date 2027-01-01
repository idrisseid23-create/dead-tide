// The Tangle: five drowned men rolled up in one fishing net. Looks like a single Human to everyone else: play, look, jaw, setLOD, dispose, update.
// The men are the sailor models. They share one ball that turns as it travels; each man does his own version of the same move.
export const TANGLE_MEN = ['sailor1', 'sailor2', 'sailor4', 'sailor6', 'sailor3'];
export function createTangle(ctx, mats, make) {
  const { THREE } = ctx, R = .82; let net = null; // the net is made once and shared
  // where each man's hips sit in the ball, and which way he is turned (degrees)
  const PLACE = [[[-.26, -.12, -.16], [18, 24, 62]], [[.27, .10, -.10], [-14, -58, -76]], [[-.05, .24, .14], [64, 168, 20]], [[.08, -.26, .18], [-52, 118, -24]], [[.02, .02, -.30], [30, -12, 176]]];
  function makeNet() {
    const pos = [], nor = [], col = [], idx = [], rnd = ctx.rng.fork?.('net') ?? ctx.rng, V = THREE.Vector3, p = [], sides = 4, base = new THREE.Color(.085, .095, .075), at = (u, v, out) => { const y = Math.cos(v), r = Math.sin(v), b = 1 + .09 * Math.sin(u * 3 + v * 2.3) + .08 * Math.sin(u * 5 - v * 4.1 + 1) + .05 * Math.sin(u * 2 + v * 7); return out.set(Math.cos(u) * r * 1.02, y * .96, Math.sin(u) * r * 1.02).multiplyScalar(R * 1.13 * b); };
    const t = new V(), a = new V(), b = new V(), rope = (pts, rad) => { const o = pos.length / 3; for (let i = 0; i < pts.length; i++) { t.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize(); a.copy(pts[i]).normalize(); b.crossVectors(t, a).normalize(); a.crossVectors(b, t); const c = .55 + .75 * Math.abs(Math.sin(i * 1.7 + o)); for (let k = 0; k < sides; k++) { const f = k / sides * 6.283, x = Math.cos(f), y = Math.sin(f); pos.push(pts[i].x + (b.x * x + a.x * y) * rad, pts[i].y + (b.y * x + a.y * y) * rad, pts[i].z + (b.z * x + a.z * y) * rad); nor.push(b.x * x + a.x * y, b.y * x + a.y * y, b.z * x + a.z * y); col.push(base.r * c, base.g * c, base.b * c, .8); if (i) { const q = o + i * sides + k, n = o + i * sides + (k + 1) % sides; idx.push(q - sides, n - sides, n, q - sides, n, q); } } } };
    for (const dir of [-1, 1]) for (let i = 0; i < 17; i++) { const pts = []; for (let j = 0; j <= 30; j++) { const v = .16 + j / 30 * (Math.PI - .32); pts.push(at(i / 17 * 6.2832 + dir * v * 1.25, v, new V())); } rope(pts, .0042); }
    for (let i = 0; i < 2; i++) { const pts = []; for (let j = 0; j <= 48; j++) { const u = j / 48 * 6.2832; pts.push(at(u, 1.15 + i * .9 + Math.sin(u * 2 + i) * .35, new V()).multiplyScalar(1.01)); } rope(pts, .010); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); return g;
  }
  return class Tangle {
    constructor(o = {}) {
      this.name = 'tangle'; this.root = new THREE.Group(); this.root.name = 'tangle'; this.root.userData.human = this; this.ball = new THREE.Group(); this.ball.position.y = R * .97; this.root.add(this.ball); this.size = 1; this.men = []; this.skinned = []; this.seed = o.seed ?? 3; this.ready = true; this.angle = 0; this.was = new THREE.Vector3(); this.extra = null; this.q = new THREE.Quaternion(); this.ax = new THREE.Vector3(1, 0, 0); this.opts = o;
      const e = new THREE.Euler(), up = new THREE.Vector3(); TANGLE_MEN.forEach((n, i) => { const h = make(n, { lod: 1, seed: this.seed * 13 + i * 7.31, lids: .02, twitch: .5 }); if (!h) return; const [c, a] = PLACE[i]; h.root.quaternion.setFromEuler(e.set(a[0] * Math.PI / 180, a[1] * Math.PI / 180, a[2] * Math.PI / 180, 'YXZ')); up.set(0, h.hipY, 0).applyQuaternion(h.root.quaternion); h.root.position.set(c[0], c[1], c[2]).sub(up); this.ball.add(h.root); this.men.push(h); this.skinned.push(...h.skinned); });
      net ??= makeNet(); this.net = new THREE.Mesh(net, mats.get('cloth')); this.net.name = 'net'; this.net.castShadow = this.net.receiveShadow = true; this.ball.add(this.net); this.bones = this.men[0]?.bones ?? {}; this.play('tangle_reach', { fade: 0 }); this.setLOD(o.lod ?? 1);
    }
    play(c, o) { this.clipName = c; for (const h of this.men) h.play(c, o); return this; } pose() { return this; }
    look(p) { this.men[0]?.look(p); return this; } eyes(p) { for (const h of this.men) h.eyes(p); return this; } jaw(v) { for (const h of this.men) h.jaw(v); return this; } lids() { return this; } face() { return this; } reach() { return this; } plant() { return this; } ragdoll() { return null; } hideHead() { return this; } ground() { return this; }
    setLOD(n) { this.lod = n; for (const h of this.men) h.setLOD(Math.max(1, n)); }
    bonePos(n, out) { return this.men[0].bonePos(n, out); }
    dispose() { for (const h of this.men) h.dispose(); this.root.removeFromParent(); this.dead = true; }
    update(dt, now) {
      const d = this.was.distanceTo(this.root.position); this.was.copy(this.root.position); if (d < 1.5 && this.clipName === 'tangle_roll') this.angle -= d / R; this.q.setFromAxisAngle(this.ax, this.angle); this.ball.quaternion.slerp(this.q, Math.min(1, dt * 9)); const b = Math.sin(now * 2.3 + this.seed) * .5 + Math.sin(now * 3.9) * .5; this.ball.position.y = R * (.97 + b * .012); this.net.scale.set(1 - b * .012, 1 + b * .016, 1 - b * .010);
      for (const h of this.men) { h.rate = this.clipName === 'tangle_roll' ? d / Math.max(dt, 1e-4) + .4 : 0; h.update(dt, now); }
    }
  };
}
