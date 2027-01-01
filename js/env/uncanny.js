// Small things that are wrong, now and then, and never explained. Nothing here hurts anyone.
//   breathe  the sand ahead of you rises and falls a few times       hand    a hand is pressed into the sand from below, near someone who stands still
//   line     bubbles come up along the shore behind you as you walk   ten     in one flash ten people stand on the beach. In the next there is nobody
//   still    all the wind stops at once because something has come near
// createUncanny(ctx) -> { force(kind) now, done {kind: times tonight}, last {kind,x,z,t}, ten: {on, flash, people [{x,z}]}, chance {kind: 0..1} }   event 'odd' {kind,x,z}
// state.run.odd remembers the ten: they are seen once a run.
import * as THREE from 'three'; import { coast, groundHeight } from '../world/ground.js'; import { makeRng } from '../core/rng.js';
const MEN = ['sailor2', 'sailor4', 'sailor5'];
export function createUncanny(ctx) {
  const S = ctx.state, P = S.player, W = S.weather; let rng = makeRng(31), next = 40, standT = 0, walkT = 0, ask = false, bakeT = 0, bakes = 0; const meshes = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const xOf = (d, z) => { let x = 46.5; while (x > 27 && coast(x, z) < d) x -= .1; return x; }, ten = { on: false, flash: 0, seen: 0, t: 0, people: [] }; for (let i = 0; i < 10; i++) { const z = .6 + i * 2.15 + .5 * Math.sin(i * 4.1); ten.people.push({ x: xOf(2.6 + .5 * Math.sin(i * 2.7), z), z, y: 0, k: i % 3, tall: .95 + .08 * (.5 + .5 * Math.sin(i * 5.3)) }); }
  const sand = () => ctx.sys.sand, done = { breathe: 0, hand: 0, line: 0, ten: 0, still: 0 }, last = { kind: '', x: 0, z: 0, t: -99 };
  function did(kind, x, z) { done[kind]++; last.kind = kind; last.x = x; last.z = z; last.t = ctx.time.now; ctx.bus.emit('odd', { kind, x, z }); return true; }
  const ACT = {
    breathe() { const d = 3.1, x = P.x + Math.sin(P.yaw) * d, z = P.z - Math.cos(P.yaw) * d; if (!sand()?.inSand(x, z) || !sand().effect('breathe', { x, z, r: 1.5, seconds: 18, period: 4.5, amp: .035 })) return false; return did('breathe', x, z); },
    hand() { const d = 1.25, a = P.yaw + .35, x = P.x + Math.sin(a) * d, z = P.z - Math.cos(a) * d; if (!sand()?.inSand(x, z) || !sand().effect('handprint', { x, z, yaw: P.yaw + Math.PI * .9 })) return false; return did('hand', x, z); },
    line() { if (!sand()?.effect('bubbleline', { seconds: 24, behind: 1.6 })) return false; return did('line', P.x, P.z); },
    still() { ctx.sys.weather?.hush?.(7 + 3 * rng()); return did('still', P.x, P.z); },
    ten() { ten.on = true; ten.t = .5; ten.seen++; S.run.odd = { ...(S.run.odd || {}), ten: 1 }; for (const m of meshes) m.count = 0; for (const p of ten.people) { p.y = groundHeight(p.x, p.z); const m = meshes[p.k]; if (!m?.userData.baked) continue; q.setFromAxisAngle(UP, -Math.atan2(P.x - p.x, -(P.z - p.z))); m4.compose(v.set(p.x, p.y - .03, p.z), q, one.setScalar(p.tall)); m.setMatrixAt(m.count++, m4); } for (const m of meshes) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; } return did('ten', 41, 10); }, // they all face you
  };
  function looksAtBeach() { const dx = 41 - P.x, dz = 10 - P.z, d = Math.hypot(dx, dz); return d > 14 && d < 95 && (P.room === 'outside' || P.room === 'balcony' || P.room === 'lamp') && (dx * Math.sin(P.yaw) - dz * Math.cos(P.yaw)) / d > .75 && W.vis > d * 1.3; }
  function bake(i) { // one sailor, standing with his arms down, turned into a plain still shape that can be drawn several times at once
    const h = ctx.sys.humans.spawn(MEN[i], { pos: v.set(0, -60, 0), lod: 2 }); if (!h) return; const P0 = [], K = [], a = new THREE.Vector3(); h.pose?.('stand'); h.update?.(.1, ctx.time.now); h.root.updateMatrixWorld(true);
    for (const s of h.levels[2].length ? h.levels[2] : h.levels[1]) { const g = s.geometry, n = s.material.name || '', c = /skin/.test(n) ? [.30, .29, .28] : /hair/.test(n) ? [.03, .028, .026] : [.05, .055, .062], ix = g.index; if (/eye|jelly/.test(n)) continue; s.skeleton?.update(); for (let k = 0; k < ix.count; k++) { s.getVertexPosition(ix.getX(k), a); a.applyMatrix4(s.matrixWorld); P0.push(a.x, a.y + 60, a.z); K.push(c[0], c[1], c[2]); } }
    h.dispose ? h.dispose() : (h.dead = true, h.root.removeFromParent()); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(41, 2, 10), 14); meshes[i].geometry.dispose(); meshes[i].geometry = g; meshes[i].userData.baked = true;
  }
  const api = {
    done, last, ten, chance: { breathe: .5, hand: .45, line: .6, ten: .4, still: .35 },
    force(kind) { if (kind === 'ten') { ask = true; return true; } return ACT[kind]?.() || false; },          // the ten wait for the next flash
    init() {
      ctx.bus.on('enemy:spawn', ({ e } = {}) => { if (e?.type === 'hermit' || S.mode !== 'night' || W.storm > .3 || W.wind < 1.5 || done.still > 1) return; if (rng() < api.chance.still) ACT.still(); });
      ctx.bus.on('lightning', (e) => { ten.flash++; if (ten.on) hide(); if (e?.tower) return; const may = ask || (S.mode === 'night' && !S.run.odd?.ten && !(S.run.night === 3 && S.clock.h > 3.9 && S.clock.h < 7.2) && looksAtBeach() && rng() < api.chance.ten); if (may) { ask = false; ACT.ten(); } });
      if (!ctx.renderer) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(9, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(9, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); const mat = new THREE.MeshStandardMaterial({ name: 'the ten', vertexColors: true, roughness: .5 });
      for (let i = 0; i < 3; i++) { const m = new THREE.InstancedMesh(g.clone(), mat, 4); m.name = 'the ten'; m.visible = false; m.frustumCulled = false; m.receiveShadow = true; m.userData.thin = false; m.count = 0; ctx.scene.add(m); meshes.push(m); }
    },
    reset() { rng = makeRng(((S.run.seed || 1) ^ (S.run.night * 7919)) >>> 0); next = 30 + rng() * 60; standT = walkT = 0; ask = false; hide(); for (const k in done) done[k] = 0; },
    fixed(dt) {
      if (ten.on && (ten.t -= dt) <= 0) hide(); if (S.mode !== 'night' || P.room !== 'outside' || P.grabbed) return; const on = sand()?.inSand(P.x, P.z); if (!on) return; const mv = Math.hypot(P.vx || 0, P.vz || 0); if (mv < .15) { standT += dt; walkT = 0; } else { walkT += dt; standT = 0; }
      if ((next -= dt) > 0) return; const c = coast(P.x, P.z), kind = standT > 3.5 ? (rng() < .5 ? 'hand' : 'breathe') : walkT > 5 && c < 5 && Math.abs(P.vz || 0) > .5 ? 'line' : walkT > 3 ? 'breathe' : ''; if (!kind) { next = 1; return; } next = 35 + rng() * 50; if (done[kind] > 0 || rng() > api.chance[kind]) return; if (!ACT[kind]()) next = 6;
    },
    update(dt) { if (bakes < 3 && (bakeT += dt) > .6) { bakeT = 0; for (let i = 0; i < 3; i++) if (!meshes[i].userData.baked && ctx.sys.humans?.has?.(MEN[i])) { bake(i); bakes++; break; } } },
  };
  function hide() { ten.on = false; for (const m of meshes) { m.visible = false; m.count = 0; } }
  return api;
}
