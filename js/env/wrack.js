// What a storm leaves behind: broken planks, a spar, the side of a crate, net floats, a heap of rope, and about three times as much weed.
// A storm that lasted is remembered in state.run.wrack (0 none, 1 a full storm). Once it has passed, or at dawn, things lie along the top wash line.
// Each thing comes only while nobody is looking at its place. It stays for the rest of the run.
// createWrack(ctx) -> { items [{x,z,kind}], shown (how many lie there now), due }      weed: sand.debris().storm = true
import * as THREE from 'three'; import { coast, beachAt, noise } from '../world/ground.js'; import { makeRng } from '../core/rng.js';
const KIND = ['plank', 'rope', 'plank', 'float', 'spar', 'weed', 'plank', 'crate', 'float', 'plank', 'rope', 'plank', 'float', 'plank'];
const C = { wood: [.19, .175, .155], rope: [.17, .15, .115], float: [.20, .075, .05], cork: [.16, .12, .085] };
function shape(kind, r) { // one thing, lying flat, about the origin: [positions, colours, uvs], three corners a triangle
  const P = [], K = [], T = [], add = (g, c, m, su = 1, sv = 1) => { g = g.index ? g.toNonIndexed() : g; if (m) g.applyMatrix4(m); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); const k = .8 + .4 * noise(p.getX(i) * 3 + r() * .2 + 9, p.getZ(i) * 3); K.push(c[0] * k, c[1] * k, c[2] * k); T.push(u.getX(i) * su, u.getY(i) * sv); } }, M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), at = (x, y, z, rx, ry, rz) => M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
  const board = (L, w, t) => { const g = new THREE.BoxGeometry(L, t, w, 7, 1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), e = Math.max(0, Math.abs(x) / (L / 2) - .74) * 4, z = p.getZ(i); p.setX(i, x - Math.sign(x) * e * (noise(z * 31 + L * 7, x > 0 ? 3 : 8) * .3)); p.setY(i, p.getY(i) * (1 - e * .35) + .018 * Math.sin(x * 1.7)); p.setZ(i, z * (1 - .1 * e) + .012 * Math.sin(x * 2.3 + L)); } return g; }; // ends broken off, slightly bent
  if (kind === 'plank') { const L = r.range(.9, 2.1), w = r.range(.13, .2); add(board(L, w, .032), C.wood, null, L, w * 2); }
  if (kind === 'spar') { const g = new THREE.CylinderGeometry(.035, .055, 2.7, 8, 5); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + .05 * Math.sin(p.getY(i) * 1.3)); add(g, C.wood, at(0, .03, 0, 0, 0, Math.PI / 2), .4, 2.7); }
  if (kind === 'crate') { for (let i = 0; i < 4; i++) if (i !== 2) add(board(.86 - (i === 3 ? .3 : 0), .13, .018), C.wood, at(i === 3 ? -.14 : 0, .03, i * .165 - .25, 0, r.range(-.02, .02), 0), .9, .3); for (const x of [-.36, .36]) add(board(.66, .06, .026), C.wood, at(x, .01, 0, 0, Math.PI / 2, 0), .7, .12); }
  if (kind === 'float') { const g = new THREE.SphereGeometry(.115, 12, 8); add(g, r() < .6 ? C.float : C.cork, at(0, .075, 0, .3, r() * 6, .4), .4, .4); const c = new THREE.CatmullRomCurve3(Array.from({ length: 6 }, (_, i) => new THREE.Vector3(.1 + i * .09, Math.max(.008, .06 - i * .03), .07 * Math.sin(i * 1.7)))); add(new THREE.TubeGeometry(c, 14, .007, 4), C.rope, null, .1, 2); }
  if (kind === 'rope') { const pts = []; for (let i = 0; i < 34; i++) { const a = i * .93 + r() * .25, q = .16 + .17 * noise(i * .7, 4) + .05 * Math.sin(i * .5); pts.push(new THREE.Vector3(Math.cos(a) * q * 1.25, .016 + .05 * noise(i * .9, 7) * (1 - q), Math.sin(a) * q)); } for (let i = 0; i < 5; i++) pts.push(new THREE.Vector3(.35 + i * .17, .014, .1 + .09 * Math.sin(i * 1.9))); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 190, .014, 5), C.rope, null, .1, 24); }
  return [P, K, T];
}
export function createWrack(ctx) {
  const S = ctx.state, P = S.player, rng = makeRng(8123), items = [], v = new THREE.Vector3(), f = new THREE.Vector3(); let mesh = null, raw = null, tick = 0, blow = 0;
  const xOf = (d, z) => { let x = 46.5; while (x > 27 && coast(x, z) < d) x -= .1; return x; };
  for (let i = 0; i < KIND.length; i++) { const z = -2 + 26 * ((i * 5) % KIND.length + .2 + .6 * rng()) / KIND.length, x = xOf(3.1 + 1.2 * rng(), z); if (beachAt(x, z) < .6) continue; items.push({ x, z, kind: KIND[i], yaw: 1.5708 + (rng() - .5) * 1.5, start: 0, n: 0 }); }
  const ground = (x, z) => ctx.sys.sand?.inSand?.(x, z) ? ctx.sys.sand.height(x, z) : ctx.sys.ground?.height?.(x, z) ?? 0;
  const api = {
    items, shown: 0, due: false, get mesh() { return mesh; },
    init() {
      ctx.bus.on('dawn:start', () => { if (blow > 20) api.land(1); });
      if (!ctx.renderer) return; const PP = [], K = [], T = []; for (const it of items) { it.start = PP.length / 3; if (it.kind !== 'weed') { const [p, k, t] = shape(it.kind, rng); for (const q of p) PP.push(q); for (const q of k) K.push(q); for (const q of t) T.push(q); } it.n = PP.length / 3 - it.start; }
      raw = new Float32Array(PP); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PP), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(K), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(T), 2)); g.computeVertexNormals(); g.attributes.position.array.fill(-80);
      const m = new THREE.MeshStandardMaterial({ name: 'wrack', vertexColors: true, roughness: .62, map: ctx.assets.texture('planks_col', { srgb: true }), normalMap: ctx.assets.texture('planks_nrm') }); m.color.setScalar(2.4); mesh = new THREE.Mesh(g, m); mesh.name = 'wrack'; mesh.castShadow = mesh.receiveShadow = true; mesh.userData.thin = false; mesh.visible = false; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(37, 1, 11), 17); ctx.scene.add(mesh);
    },
    land(k) { S.run.wrack = Math.max(S.run.wrack || 0, k); api.due = true; },
    hidden(it) { // is nobody looking at this place?
      const c = ctx.renderer ? ctx.camera : null, dx = it.x - P.x, dz = it.z - P.z, d = Math.hypot(dx, dz); if (P.room !== 'outside' && P.room !== 'balcony' && P.room !== 'lamp') return true; if (d > 95) return true; if (d < 3) return false; const dot = c ? (c.getWorldDirection(f), v.set(dx, 0, dz).normalize(), f.x * v.x + f.z * v.z) : (dx * Math.sin(P.yaw) - dz * Math.cos(P.yaw)) / d; return dot < .15;
    },
    place(it) { it.y = ground(it.x, it.z); if (!mesh || !it.n) return; const a = mesh.geometry.attributes, p = a.position, n = a.normal, e = .3, c = Math.cos(-it.yaw), s = Math.sin(-it.yaw); const sx = (ground(it.x + e, it.z) - ground(it.x - e, it.z)) / (2 * e), sz = (ground(it.x, it.z + e) - ground(it.x, it.z - e)) / (2 * e), sink = it.kind === 'float' ? .03 : .008;
      for (let i = it.start; i < it.start + it.n; i++) { const x = raw[i * 3], y = raw[i * 3 + 1], z = raw[i * 3 + 2], X = x * c + z * s, Z = -x * s + z * c; p.setXYZ(i, it.x + X, it.y + y - sink + X * sx + Z * sz, it.z + Z); } p.needsUpdate = true; mesh.geometry.computeVertexNormals(); n.needsUpdate = true; },
    reset() { tick = 0; blow = 0; api.due = false; api.shown = 0; for (const it of items) it.on = false; if (mesh) { mesh.visible = false; mesh.geometry.attributes.position.array.fill(-80); } const D = ctx.sys.sand?.debris?.(); if (D) D.storm = false; if (S.run.wrack > 0) api.due = true; },
    fixed(dt) {
      const W = S.weather; if (W.storm > .6) blow += dt; else if (blow > 20 && W.storm < .25 && W.wind < 15) { api.land(1); blow = 0; }   // a real storm came over, and now it has gone
      if (!api.due || (tick -= dt) > 0) return; tick = .5; let left = 0;
      for (const q of items) { if (q.on) continue; left++; if (!api.hidden(q)) continue; q.on = true; api.place(q); api.shown++; if (mesh) mesh.visible = true; if (q.kind === 'weed') { const D = ctx.sys.sand?.debris?.(); if (D) D.storm = true; } } if (!left) api.due = false;
    },
  };
  return api;
}
