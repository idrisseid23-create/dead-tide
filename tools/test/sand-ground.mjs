// Pictures of the island. node tools/test/sand-ground.mjs <case,case> [quality] [only]
// cases: beachback cliff path grass tower pools shore rain
import { open } from './lib.mjs';
const cases = (process.argv[2] || 'path').split(','), q = process.argv[3] || 'medium', only = process.argv[4] || 'weather,sky,ocean,ground,sand,lights,render';
let t0 = Date.now(); const g = await open({ query: `debug&manual&seed=5&q=${q}&only=${only}`, width: 640, height: 360 }); console.log('loaded', ((Date.now() - t0) / 1000).toFixed(1) + 's');
await g.page.evaluate(async () => { const G = await import('/js/world/ground.js'); window.gh = G.groundHeight;
  window.cam = (x, y, z, tx, ty, tz, fov = 75) => { const c = DT.camera; c.fov = fov; c.updateProjectionMatrix(); c.position.set(x, y, z); c.lookAt(tx, ty, tz); c.updateMatrixWorld(true); const P = DT.state.player; P.x = x; P.z = z; P.y = y - 1.6; const d = new DT.THREE.Vector3(tx - x, ty - y, tz - z).normalize(); P.yaw = Math.atan2(d.x, -d.z); P.pitch = Math.asin(d.y); P.flash = true; P.battery = 1; };
  window.eye = (x, z, tx, tz, dy = 0, fov) => cam(x, gh(x, z) + 1.62, z, tx, gh(tx, tz) + dy, tz, fov); window.snap = (n = 3) => { for (let i = 0; i < n; i++) { DT.step(); DT.draw(.4); } }; DT.reset(); DT.advance(.2); window.day = (k) => { let h = window.DAY; if (!h) { h = window.DAY = new DT.THREE.HemisphereLight('#c8d2d8', '#50504a', 0); DT.scene.add(h); const d = window.DAYD = new DT.THREE.DirectionalLight('#e8ecf0', 0); d.position.set(30, 40, 20); DT.scene.add(d); } h.intensity = k; window.DAYD.intensity = k * 1.4; }; });
const shot = async (n, k = 3) => { await g.page.evaluate((k) => snap(k), k); const f = await g.shot('ground-' + n); console.log(f, ((Date.now() - t0) / 1000).toFixed(1) + 's', JSON.stringify(await g.page.evaluate(() => [DT.renderer.info.render.calls, DT.renderer.info.render.triangles]))); };
const C = {
  path: async () => { await g.page.evaluate(() => eye(-3.6, 19.5, -5, 24, -.2)); await shot('path'); },
  grass: async () => { await g.page.evaluate(() => eye(3, -28, 1, -31, .1)); await shot('grass'); },
  rock: async () => { await g.page.evaluate(() => eye(-33, 3, -36, 1, 0)); await shot('rock'); },
  cliff: async () => { await g.page.evaluate(() => { day(.5); cam(-60, 3.4, -6, -44, 3, -2, 60); }); await shot('cliff-day'); await g.page.evaluate(() => { cam(30, 4, 52, 14, 2, 36, 60); }); await shot('cliff-south'); await g.page.evaluate(() => { cam(-52, 2.4, -8, -45, 2.2, -5, 60); day(0); }); await shot('cliff-night'); },
  tower: async () => { await g.page.evaluate(() => { day(.35); cam(2, 31, 3, 30, 0, 18, 75); }); await shot('tower-day'); await g.page.evaluate(() => day(0)); await shot('tower-night'); },
  air: async () => { await g.page.evaluate(() => { day(.6); cam(70, 42, 60, 0, 2, 0, 60); }); await shot('air'); await g.page.evaluate(() => { cam(-20, 38, -75, -8, 2, -25, 60); }); await shot('air-north'); await g.page.evaluate(() => day(0)); },
  shore: async () => { await g.page.evaluate(() => eye(33, 27, 38, 30, 0)); await shot('shore'); },
  back: async () => { await g.page.evaluate(() => eye(36, 16, 29, 20, .4)); await shot('beach-back'); },
  ramp: async () => { await g.page.evaluate(() => eye(21, 10.2, 33, 12, .3)); await shot('ramp'); },
  cost: async () => { const r = await g.page.evaluate(() => { eye(-3.6, 19.5, -5, 24, -.2); snap(2); const I = DT.renderer.info.render, out = {}; const all = () => { DT.step(); DT.draw(.016); return [I.calls, I.triangles]; }; const base = all(); out.base = base; const list = []; DT.scene.traverse(o => { if (['ground', 'rocks', 'grass', 'sand'].includes(o.name)) list.push(o); }); const seen = {}; for (const o of list) { const was = o.visible, L = o.layers.mask; o.layers.mask = 0; o.traverse(c => c.layers.mask = 0); const a = all(); o.traverse(c => c.layers.mask = L); o.visible = was; const k = o.name + (seen[o.name] = (seen[o.name] || 0) + 1); out[k] = [base[0] - a[0], base[1] - a[1]]; } return out; }); console.log('cost (calls, triangles):', JSON.stringify(r)); },
  rain: async () => { await g.page.evaluate(() => { DT.sys.weather.set('storm', 0); DT.state.weather.rain = .9; DT.state.weather.wet = 1; DT.sys.ground.reset(); eye(-2.2, 15, -5, 23, -.2); }); await shot('rain'); },
};
for (const c of cases) await C[c]();
console.log(JSON.stringify(await g.page.evaluate(() => ({ err: DT.errors.slice(0, 3), miss: DT.missing, files: DT.assets.missing, info: DT.sys.ground?.info(), baked: DT.sys.ground?.baked }))).slice(0, 1800)); console.log([...new Set(g.log)].filter(l => !l.includes('ReadPixels')).slice(0, 10).join('\n').slice(0, 4000)); await g.close();
