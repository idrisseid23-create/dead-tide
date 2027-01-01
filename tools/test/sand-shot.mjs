// Pictures of the sand. flock a browser lock first. node tools/test/sand-shot.mjs <case> [quality]
// cases: prints (before, prints, groove, three washes) | look | wide | soft | effects
import { open } from './lib.mjs';
const what = process.argv[2] || 'look', q = process.argv[3] || 'medium', only = process.argv[4] || 'weather,sky,ocean,sand,lights,render';
const g = await open({ query: `debug&manual&seed=5&q=${q}&only=${only}`, width: 640, height: 360 }); let t0 = Date.now();
await g.page.evaluate(() => {
  window.cam = (x, y, z, tx, ty, tz) => { const c = DT.camera; c.position.set(x, y, z); c.lookAt(tx, ty, tz); c.updateMatrixWorld(true); const P = DT.state.player; P.x = x; P.z = z; P.y = y - 1.6; const d = new DT.THREE.Vector3(tx - x, ty - y, tz - z).normalize(); P.yaw = Math.atan2(d.x, -d.z); P.pitch = Math.asin(d.y); P.flash = true; P.battery = 1; P.surface = 'sand'; };
  window.snap = (n = 3) => { for (let i = 0; i < n; i++) { DT.step(); DT.draw(i ? .5 : .5); } DT.renderer.getContext().finish(); };
  window.xAt = (d, z) => { let x = 48; const F = DT.sys.sand.field; while (x > 28 && F.baseVal(x, z, 1) < d) x -= .02; return x; };
  window.h = (x, z) => DT.sys.sand.height(x, z);
  window.walk = (x, z, yaw, n, step = .68) => { for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, px = x + Math.sin(yaw) * i * step + Math.cos(yaw) * .085 * s, pz = z - Math.cos(yaw) * i * step + Math.sin(yaw) * .085 * s; DT.sys.sand.press(px, pz, yaw + s * .1, s > 0 ? 'bootR' : 'bootL'); } };
  DT.reset(); DT.state.night = 1; DT.advance(.2);
});
const info = () => g.page.evaluate(() => ({ err: DT.errors, miss: DT.missing, files: DT.assets.missing, calls: DT.renderer.info.render.calls, tris: DT.renderer.info.render.triangles, now: DT.time.now.toFixed(1) }));
const shot = async (n, k = 3) => { await g.page.evaluate((k) => snap(k), k); const f = await g.shot('sand-' + n); console.log(f, ((Date.now() - t0) / 1000).toFixed(1) + 's'); };
if (what === 'look') { // dry sand, damp sand and the wash line, by flashlight
  await g.page.evaluate(() => { const z = 9, x = xAt(3.2, z); walk(x + 1.4, z + .9, -Math.PI / 2 + .15, 6); cam(x - 1.2, h(x - 1.2, z) + 1.62, z, x + 1.6, h(x, z) - .1, z + .5); }); await shot('look-damp');
  await g.page.evaluate(() => { const z = 9, x = xAt(8.5, z); walk(x + 1.6, z + 1, -Math.PI / 2, 6); cam(x - 1, h(x - 1, z) + 1.62, z, x + 1.3, h(x, z) - .1, z + .7); }); await shot('look-dry');
  await g.page.evaluate(() => { const z = 9, x = xAt(1.2, z); walk(x + .2, z + .8, -Math.PI / 2, 5); cam(x - 1.6, h(x - 1.6, z) + 1.62, z, x + 1.8, h(x, z), z + .6); }); await shot('look-wet');
}
if (what === 'tread') { await g.page.evaluate(() => { const z = 9, x = xAt(3.0, z); DT.camera.fov = 34; DT.camera.updateProjectionMatrix(); DT.sys.sand.press(x + .02, z - .12, -1.45, 'bootR'); DT.sys.sand.press(x + .1, z + .16, -1.65, 'bootL'); DT.sys.sand.press(x + .42, z + .02, -1.5, 'small'); cam(x - .75, h(x - .75, z) + .85, z + .02, x + .12, h(x, z), z + .02); }); await shot('tread'); }
if (what === 'close') { // near the lens: grain, tread, shine
  const view = (d, n, dx = .9) => g.page.evaluate(([d, dx]) => { const z = 9, x = xAt(d, z); DT.camera.fov = 40; DT.camera.updateProjectionMatrix(); walk(x + .9, z + .1, -Math.PI / 2 + .25, 3, .6); cam(x - .9, h(x - .9, z) + 1.05, z, x + dx - .3, h(x, z), z + .1); }, [d, dx]).then(() => shot('close-' + n));
  await view(8.5, 'dry'); await view(3.4, 'damp'); await view(.9, 'soaked');
}
if (what === 'prints') { // one spot: before, footprints, groove, then after one and after three washes
  const z = 9; await g.page.evaluate((z) => { DT.camera.fov = 52; DT.camera.updateProjectionMatrix(); window.X = xAt(1.7, z); cam(X - 1.25, h(X - 1.25, z) + 1.25, z + .1, X + .25, h(X, z), z - .05); DT.sys.sand.fine.oneStep = true; window.hold = (s) => { const n = Math.max(1, Math.round(s * 5)); for (let i = 0; i < n; i++) { DT.advance(12 / 60); DT.sys.sand.update(.2); } }; hold(.5); }, z); await shot('1-before');
  await g.page.evaluate((z) => { walk(X - .18, z + 1.0, .06, 4, .6); hold(.6); }, z); await shot('2-prints');
  await g.page.evaluate((z) => { for (let i = 0; i < 16; i++) DT.sys.sand.groove(X + .42 + Math.sin(i * .3) * .05, z + 1.2 - i * .15, X + .42 + Math.sin(i * .3 + .3) * .05, z + 1.05 - i * .15, .42, .06); hold(1); }, z); await shot('3-groove');
  const wash = () => g.page.evaluate((z) => { const S = DT.sys.sand, F = S.field; let on = false; for (let i = 0; i < 5 * 30; i++) { hold(.2); const c = S.swash.swash(z, DT.time.now) > F.baseVal(X + .1, z, 1); if (on && !c) break; on = c; } hold(1.5); return DT.time.now.toFixed(1); }, z);
  for (let n = 1; n <= 3; n++) { console.log('wash', n, 'over at', await wash(), 's', ((Date.now() - t0) / 1000).toFixed(0)); if (n !== 2) await shot('4-after-wash-' + n); }
}
if (what === 'wide') { await g.page.evaluate(() => { const z = 18; cam(33, h(33, z) + 1.62, z, 43, .6, 6); walk(35, 17, 1.2, 12); }); await shot('wide'); await g.page.evaluate(() => { cam(6, 26, 4, 40, 0, 12); }); await shot('from-tower'); }
if (what === 'effects') {
  await g.page.evaluate(() => { const z = 9, x = xAt(3.6, z); DT.sys.sand.press(x + .3, z + .3, .6, 'body'); cam(x - 1.7, h(x - 1.7, z) + 1.5, z, x + .5, h(x, z), z + .2); DT.advance(2); }); await shot('body-dent');
  await g.page.evaluate(() => { const z = 14, x = xAt(3.3, z); cam(x - .8, h(x - .8, z) + 1.2, z, x + .2, h(x, z), z + .1); DT.sys.sand.effect('handprint', { x: x + .15, z: z - .05, yaw: -1.3 }); DT.sys.sand.effect('handprint', { x: x + .2, z: z + .25, yaw: -1.5, side: -1 }); DT.draw(0); for (let i = 0; i < 20; i++) { DT.advance(.1); DT.draw(0); } }); await shot('hand-rising'); await g.page.evaluate(() => { for (let i = 0; i < 20; i++) { DT.advance(.1); DT.draw(0); } }); await shot('hand-dent');
  await g.page.evaluate(() => { const s = DT.sys.sand.soft()[0]; cam(s.x - 2, h(s.x - 2, s.z) + 1.6, s.z - .6, s.x + .4, h(s.x, s.z), s.z); }); await shot('soft-patch');
}
console.log(JSON.stringify(await info())); console.log([...new Set(g.log)].slice(0, 12).join('\n').slice(0, 3500)); await g.close();
