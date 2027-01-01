// The unmoving world: rays against the library's own answer, stairs, slopes, steps, walls, falling, random walks on the island.
import { ROOT, check, done } from './physics-node.mjs'; import { pathToFileURL } from 'url';
const THREE = await import('three'), u = f => pathToFileURL(`${ROOT}/js/${f}`).href, { createStaticWorld } = await import(u('physics/physics_static.js')), { groundHeight, coast } = await import(u('world/ground.js')), { makeRng } = await import(u('core/rng.js'));
const rng = makeRng(5), mesh = (g, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g); m.position.set(x, y, z); m.updateMatrixWorld(); return m; };
const out = () => ({ grounded: false, surface: null, normal: new THREE.Vector3() }), V = (x, y, z) => new THREE.Vector3(x, y, z);
{ // 1 rays equal the library's
  const w = createStaticWorld({ sys: {} }), g = new THREE.TorusKnotGeometry(3, .8, 200, 24), m = mesh(g, 500, 50, 500), it = w.addMesh(m, { surface: 'metal' }); let bad = 0, hits = 0; const r = { point: V(), normal: V() };
  for (let i = 0; i < 2000; i++) { const o = V(500 + rng.range(-8, 8), 50 + rng.range(-8, 8), 500 + rng.range(-8, 8)), d = V(rng.range(-1, 1), rng.range(-1, 1), rng.range(-1, 1)).normalize(), a = it.bvh.raycastFirst(new THREE.Ray(o, d), THREE.DoubleSide, 0, 50), b = w.ray(o, d, 50, r); if (a) hits++; if (!!a !== b || a && Math.abs(a.distance - r.dist) > 1e-3) bad++; }
  check('rays match three-mesh-bvh', bad === 0, `${hits} hits of 2000, ${bad} differ`);
}
const far = (x, z) => [x + 400, z + 400]; // a flat-free test yard far out at sea (terrain is deep below)
function walk(w, p, dx, dz, steps, o = out(), speed = 3, h = 1.75) { let vy = 0; const mv = V(); let maxY = p.y; for (let i = 0; i < steps; i++) { vy = o.grounded ? 0 : Math.max(-30, vy - 9.81 / 60); mv.set(dx * speed / 60, vy / 60 - (o.grounded ? .01 : 0), dz * speed / 60); w.moveCapsule(p, mv, .28, h, o); maxY = Math.max(maxY, p.y); } return { o, maxY }; }
{
  const w = createStaticWorld({ sys: {} }), F = (x, y, z, sx, sy, sz) => w.addMesh(mesh(new THREE.BoxGeometry(sx, sy, sz), x, y, z), { surface: 'wood' });
  F(400, -.5, 400, 60, 1, 60); // floor top y=0
  F(404, .175, 400, 2, .35, 4); let p = V(400, 0, 400), r = walk(w, p, 1, 0, 80); check('0.35 m step is climbed', p.x > 403.5 && Math.abs(p.y - .35) < .01, `x=${(p.x - 400).toFixed(2)} y=${p.y.toFixed(3)}`);
  F(404, .2, 410, 2, .4, 4); p = V(400, 0, 410); walk(w, p, 1, 0, 80); check('0.40 m step is a wall', p.x < 402.95 && p.y < .01, `stops at ${(p.x - 400).toFixed(2)}, wall at 3.00`);
  for (const [deg, go] of [[30, true], [45, true], [48, false], [60, false]]) { const L = 6, g = new THREE.BoxGeometry(L, .2, 3), m = mesh(g, 410, 0, 380 + deg / 2); m.rotation.z = deg * Math.PI / 180; m.updateMatrixWorld(); w.addMesh(m, {}); p = V(405, 0, 380 + deg / 2); const q = walk(w, p, 1, 0, 200); check(`${deg} degree slope ${go ? 'walks' : 'stops'}`, go ? q.maxY > 1.2 : q.maxY < .35, `highest ${q.maxY.toFixed(2)}`); }
  // stairs 0.18 x 0.26
  for (let i = 0; i < 20; i++) F(392 - i * .26, .09 + i * .18, 390, .26, .18 + .001, 1.1); p = V(394, 0, 390); walk(w, p, -1, 0, 125, out(), 2.4); { const want = Math.ceil((392.13 - p.x) / .26) * .18; check('stairs', Math.abs(p.y - want) < .02 && p.x < 389.1, `y=${p.y.toFixed(2)} (want ${want.toFixed(2)}), 5 m in ${(125 / 60).toFixed(2)} s`); };
  // corner: no way through two thin walls, at walking and silly speed
  w.addMesh(mesh(new THREE.PlaneGeometry(8, 3), 400, 1.5, 420), {}); const side = mesh(new THREE.PlaneGeometry(8, 3), 404, 1.5, 416); side.rotation.y = Math.PI / 2; side.updateMatrixWorld(); w.addMesh(side, {}); let leaks = 0;
  for (let i = 0; i < 300; i++) { p = V(403, 0, 418.5); const a = rng.range(0, Math.PI / 2), sp = i < 150 ? 5 : 50; walk(w, p, Math.cos(a), Math.sin(a), 60, out(), sp); if (p.x > 404 || p.z > 420) leaks++; } check('thin wall corner holds', leaks === 0, `${leaks} leaks of 300, half at 50 m/s`);
  // box walls, turned
  w.addBox(390, 1.5, 420, 2, 1.5, .05, .6, { surface: 'iron' }); leaks = 0; for (let i = 0; i < 200; i++) { const a = .6 + rng.range(-1, 1); const nx = Math.sin(.6), nz = -Math.cos(.6); p = V(390 - nx, 0, 420 - nz); walk(w, p, nx, nz, 40, out(), 4); if ((p.x - 390) * nx + (p.z - 420) * nz > 0) leaks++; } check('turned box wall holds', leaks === 0, `${leaks} leaks of 200`);
  // fall 21.6 m
  p = V(380, 21.6, 380); const o = out(); let n = 0, vy = 0; const mv = V(); while (!o.grounded && n < 400) { vy -= 9.81 / 60; mv.set(0, vy / 60, 0); w.moveCapsule(p, mv, .28, 1.75, o); n++; } check('capsule fall 21.6 m', Math.abs(n / 60 - 2.098) < .05 && Math.abs(p.y) < .01, `${(n / 60).toFixed(3)} s, y=${p.y.toFixed(3)}`);
  p = V(380, 1000, 380); o.grounded = false; n = 0; while (!o.grounded && n < 3000) { mv.set(0, -3, 0); w.moveCapsule(p, mv, .28, 1.75, o); n++; } check('no fall through at 180 m/s', o.grounded && Math.abs(p.y) < .01, `y=${p.y.toFixed(3)}`);
}
{ // random walkers on the real island: 10 game minutes each, must never sink, leave the world or get stuck
  const w = createStaticWorld({ sys: {} }); let worst = 0, stuckN = 0, t0 = performance.now(), steps = 0, sunk = 0; const mv = V();
  for (let k = 0; k < 40; k++) {
    let x, z; do { x = rng.range(-45, 45); z = rng.range(-40, 40); } while (coast(x, z) < 3); const p = V(x, groundHeight(x, z), z), o = out(); let yaw = rng() * 6.28, vy = 0, still = 0, lx = x, lz = z;
    for (let i = 0; i < 60 * 100; i++) { if (i % 90 === 0) yaw = p.y < -.6 && rng() < .5 ? Math.atan2(-p.z, -p.x) : rng() * 6.28; vy = o.grounded ? 0 : Math.max(-20, vy - 9.81 / 60); mv.set(Math.cos(yaw) * .05, vy / 60 - (o.grounded ? .01 : 0), Math.sin(yaw) * .05); w.moveCapsule(p, mv, .28, 1.75, o); steps++; const g = groundHeight(p.x, p.z); if (p.y < g - .06) { sunk++; worst = Math.max(worst, g - p.y); }
      if (i % 1500 === 1499) { if (Math.hypot(p.x - lx, p.z - lz) < .25) { if (p.y > -1.3) stuckN++; console.log('     stuck near', p.x.toFixed(2), p.y.toFixed(2), p.z.toFixed(2), 'steep', o.steep); } lx = p.x; lz = p.z; } }
  }
  const ms = (performance.now() - t0) / steps; check('island walk never sinks', sunk === 0, `${steps} steps, ${sunk} below ground, worst ${worst.toFixed(3)} m, ${(ms * 1000).toFixed(0)} us a step`); check('island walk never stuck', stuckN === 0, `${stuckN} times`);
}
{ const w = createStaticWorld({ sys: {} }); const t = performance.now(); w.grid(); console.log('     terrain grid', (performance.now() - t).toFixed(0), 'ms'); let bad = 0; const r = { point: V(), normal: V() }; let worst = 0; const t1 = performance.now();
  for (let i = 0; i < 400; i++) { const a = rng() * 6.28, o = V(Math.cos(a) * 3, 30, Math.sin(a) * 3), tx = rng.range(-50, 50), tz = rng.range(-45, 45), d = V(tx, groundHeight(tx, tz), tz).sub(o), L = d.length(); w.ray(o, d, L + 5, r); if (!r.hit) bad++; else { let lo = 1e9, hi = -1e9; for (let u = -2; u < 3; u++) for (let v = -2; v < 3; v++) { const h = groundHeight(r.point.x + u * .02, r.point.z + v * .02); lo = Math.min(lo, h); hi = Math.max(hi, h); } worst = Math.max(worst, lo - r.point.y, r.point.y - hi); } // a hit on a cliff face lies between the ground just before and just behind it
  } check('rays meet the terrain (misses under 1%)', bad < 4 && worst < .05, `${bad} missed, worst error ${worst.toFixed(3)} m, ${((performance.now() - t1) / 400 * 1000).toFixed(0)} us each`); }
done();
