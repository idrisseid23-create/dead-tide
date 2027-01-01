// What you see of the things you set down: barbed wire, the oil pan (and its fire), tins on a cord, a line of salt, and boards over a window.
// Reads state.run.placed every quarter second. Small shapes made in code, one mesh per kind and place (at most MAX of each).
const MAX = 6;
export function makeView(ctx) {
  const T = ctx.THREE, S = ctx.state, V = (x, y, z) => new T.Vector3(x, y, z), pool = {}, count = {}, boarded = new Map(); let slow = 0, sig = 0, fire = null, time = 0, mats = null; const lamps = []; let mergeGeometries;
  const rnd = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const clean = (g) => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; }, rod = (a, b, r, n = 4) => { const d = b.clone().sub(a), g = new T.CylinderGeometry(r, r, d.length(), n, 1); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return clean(g); };
  const shapes = {
    barbed() { // a loose coil pulled out along the floor, a barb every hand's width
      const pts = [], parts = []; for (let i = 0; i <= 110; i++) { const a = i / 110 * Math.PI * 2 * 7.3, k = i / 110, r = .17 + .035 * rnd(Math.floor(a / 6.283)) + .012 * Math.sin(a * 2.3); pts.push(V((k - .5) * 1.5 + .03 * Math.sin(a * .7), .175 + Math.sin(a) * r * .92, Math.cos(a) * r)); }
      parts.push(clean(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 330, .0042, 4, false))); for (let i = 1; i < 110; i += 2) { const p = pts[i], d = pts[i + 1].clone().sub(p).normalize(), u = V(rnd(i) - .5, rnd(i + 50) - .5, rnd(i + 90) - .5).cross(d).normalize(), w = d.clone().cross(u); for (const q of [u, w]) parts.push(rod(p.clone().addScaledVector(q, -.016), p.clone().addScaledVector(q, .016),   .0026, 3)); } return mergeGeometries(parts);
    },
    oil() { return clean(new T.LatheGeometry([[0, .004], [.235, .004], [.25, .012], [.272, .075], [.28, .078], [.277, .07], [.255, .012], [.24, 0], [0, 0]].map(p => new T.Vector2(p[0], p[1])), 36)); },
    rattle() { // six tins on a cord at shin height between two nails
      const parts = [], at = (k) => V((k - .5) * 1.6, .3 - .1 * Math.sin(k * Math.PI), .015 * Math.sin(k * 9)); for (let i = 0; i < 16; i++) parts.push(rod(at(i / 16), at((i + 1) / 16), .002, 3)); for (let i = 0; i < 6; i++) { const p = at((i + .7) / 6.5), h = .085 + .03 * rnd(i), r = .033 + .008 * rnd(i + 9), g = clean(new T.LatheGeometry([[0, 0], [r, 0], [r, h * .96], [r * 1.05, h], [r * .92, h * .97], [r * .9, .004], [0, .004]].map(q => new T.Vector2(q[0], q[1])), 16)); g.rotateX(.25 * (rnd(i + 3) - .5)); g.rotateZ(.5 * (rnd(i + 7) - .5) + Math.PI); g.translate(p.x, p.y - .03, p.z); parts.push(g); parts.push(rod(p, V(p.x, p.y - .035, p.z), .0015, 3)); } for (const s of [0, 1]) parts.push(rod(V((s - .5) * 1.6, 0, 0), V((s - .5) * 1.6, .32, 0), .006, 5)); return mergeGeometries(parts);
    },
    salt() { // poured by hand: a low broken ridge, thicker where the hand slowed
      const n = 70, pos = [], row = (k) => { const x = (k - .5) * 1.5, w = Math.max(.003, .004 + .02 * rnd(Math.floor(k * 23)) * rnd(Math.floor(k * 9) + 2) + .007 * rnd(Math.floor(k * 70))), z = .03 * Math.sin(k * 5.1) + .006 * rnd(Math.floor(k * 70) + 5), h = .004 + .009 * rnd(Math.floor(k * 31) + 3); return [V(x, .001, z - w), V(x, h, z - w * .25), V(x, h * .8, z + w * .3), V(x, .001, z + w)]; };
      for (let i = 0; i < n; i++) { const a = row(i / n), b = row((i + 1) / n); for (let j = 0; j < 3; j++) for (const p of [a[j], a[j + 1], b[j + 1], a[j], b[j + 1], b[j]]) pos.push(p.x, p.y, p.z); } for (let i = 0; i < 220; i++) { const x = (rnd(i) - .5) * 1.55, z = (rnd(i + 200) - .5) * (rnd(i + 400) - .5) * .5, s = .0025 + .003 * rnd(i + 300); pos.push(x - s, .002, z, x, .002 + s, z + s, x + s, .002, z - s); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
    },
  };
  function flames() { // three crossed cards of fire over a pan, orange going to dull red, never yellow
    const g = mergeGeometries([0, 1, 2].map(i => { const p = new T.PlaneGeometry(.62, .8, 1, 1); p.translate(0, .42, 0); p.rotateY(i * Math.PI / 3); return p; }));
    const m = new T.ShaderMaterial({ uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying vec2 v; varying float s; void main(){ v = uv; mat4 M = modelMatrix * instanceMatrix; vec4 w = M * vec4(position, 1.); s = M[3].x + M[3].z + normal.x * 3.; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec2 v; varying float s; uniform float uT; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main(){ float y = v.y, t = uT * 1.5 + s; vec2 p = vec2((v.x - .5) * 2., y); p.x += (n(vec2(p.x * 2. + s, y * 3. - t * 2.)) - .5) * y * 1.1; float w = .78 * (1. - y) * (.55 + .6 * n(vec2(s, t * 1.7))), b = smoothstep(w, w * .2, abs(p.x)) * (.35 + .9 * n(vec2(p.x * 5. + s, y * 5. - t * 3.4))) * smoothstep(0., .06, y) * (1. - y); gl_FragColor = vec4(mix(vec3(1.1, .16, .03), vec3(3.2, .95, .28), b) * b * 2.2, 1.); }` });
    return { g, m };
  }
  return {
    async init() {
      ({ mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js'));
      const std = (o) => new T.MeshStandardMaterial(o); mats = { barbed: std({ name: 'barbed', color: 0x5b5450, roughness: .5, metalness: .85 }), oil: std({ name: 'pan', color: 0x3c3f3e, roughness: .55, metalness: .8, side: T.DoubleSide }), rattle: std({ name: 'tins', color: 0x494b47, roughness: .5, metalness: .75, side: T.DoubleSide }), salt: std({ name: 'salt', color: 0x8d938f, roughness: .95, side: T.DoubleSide }) };
      for (const k in shapes) { const m = pool[k] = new T.InstancedMesh(shapes[k](), mats[k], MAX); m.name = 'trap ' + k; m.count = 0; m.castShadow = k !== 'salt'; m.receiveShadow = true; m.frustumCulled = false; ctx.scene.add(m); }
      const pool2 = new T.InstancedMesh(new T.CircleGeometry(.262, 36).rotateX(-Math.PI / 2).translate(0, .042, 0), std({ name: 'oil', color: 0x0b0d0c, roughness: .06, metalness: 0 }), MAX); pool2.name = 'trap oil top'; pool2.count = 0; pool2.frustumCulled = false; pool2.receiveShadow = true; ctx.scene.add(pool2); pool.top = pool2;
      const f = flames(); fire = new T.InstancedMesh(f.g, f.m, MAX); fire.name = 'trap fire'; fire.count = 0; fire.frustumCulled = false; ctx.scene.add(fire);
    },
    update(dt) {
      if (!mats) return; time += dt; fire.material.uniforms.uT.value = time; slow -= dt; const a = S.run.placed || [];
      if (slow <= 0) {
        slow = .25; let s = a.length; for (let i = 0; i < a.length; i++) { const t = a[i]; s += (i + 1) * (t.x * 31.7 + t.z * 17.3 + t.y + t.uses * .37 + t.kind.length * 5.1 + (t.lit > 0 ? 911 : 0)); }
        if (s !== sig) { sig = s; write(a); }
      }
      for (let i = 0; i < lamps.length; i++) { const L = lamps[i]; L.h.intensity = L.t.lit > 0 ? 11 + 4 * Math.sin(time * 17 + i * 3) * Math.sin(time * 7.3) + 2 * Math.sin(time * 29) : 0; }
    },
    clear() { sig = NaN; },
  };
  function write(a) {
    const o = new T.Object3D(); for (const k in pool) count[k] = 0; let f = 0; for (const L of lamps) L.h.remove?.(); lamps.length = 0;
    for (const t of a) {
      if (t.kind === 'boards') { boards(t); continue; } const m = pool[t.kind]; if (!m || count[t.kind] >= MAX) continue; o.position.set(t.x, t.y + .004, t.z); o.rotation.set(0, -(t.yaw || 0), 0); o.scale.setScalar(1); o.updateMatrix(); m.setMatrixAt(count[t.kind]++, o.matrix);
      if (t.kind === 'oil') { pool.top.setMatrixAt(count.top++, o.matrix); if (t.lit > 0) { fire.setMatrixAt(f++, o.matrix); const h = ctx.sys.lights?.practical?.({ pos: V(t.x, t.y + .45, t.z), color: '#FF8A48', intensity: 11, room: t.room && t.room !== 'outside' ? t.room : null, range: 7, halo: .6 }); if (h) lamps.push({ h, t }); } }
    }
    for (const k in pool) { pool[k].count = count[k]; pool[k].instanceMatrix.needsUpdate = true; } fire.count = f; fire.instanceMatrix.needsUpdate = true;
    for (const [k, t] of boarded) if (!a.includes(t)) { const [room, side] = k.split('|'); ctx.sys.tower?.board?.(room, side, false); boarded.delete(k); }
  }
  function boards(t) { // the tower has them ready for both windows of a room: take the nearer
    const w = ctx.sys.tower; if (!w?.board || [...boarded.values()].includes(t)) return; let best = 'a', d = 1e9; for (const s of ['a', 'b']) { const p = w.anchor?.(`window_${t.room}_${s}`, V(0, 0, 0)); if (p) { const q = Math.hypot(p.x - t.x, p.z - t.z); if (q < d) { d = q; best = s; } } } if (w.board(t.room, best, true)) boarded.set(t.room + '|' + best, t);
  }
}
