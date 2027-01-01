// Pictures of the lighthouse. node tools/test/tower_view.mjs kitchen,workshop,... [--q=medium] [--lamp=1] [--gen=0] [--flash] [--night=1] [--out=prefix]
// An extra view: name:storey;ex;ey;ez;lx;ly;lz;fov (storey -1 is the cellar)
// Views are in tower space (y = 0 at the kitchen floor): eye, look-at, field of view.
import { open } from './lib.mjs';
const F = (i) => i * 3.6, E = 1.62;
export const VIEWS = {
  kitchen: [[-2.1, E, 1.9], [1.6, 1.05, -1.1], 75], kitchen2: [[1.9, E, -2.2], [-.6, 1.1, 2.6], 75], stove: [[1.4, E, .9], [3.3, .7, .05], 60], door: [[0, E, .2], [0, 1.5, 3.7], 70], sink: [[.2, E, .6], [2.3, .9, -2.2], 60], hatch: [[-2.9, E, -.9], [-.7, 0, -2.3], 65], table: [[-.5, 1.5, 1.1], [.7, .75, -.05], 55],
  workshop: [[.2, E, -2.0], [1.3, 1.2, 2.5], 80], workshop2: [[1.6, E, 1.0], [-1.2, 1.1, -1.5], 80], bench: [[.2, E, 1.35], [.9, 1.0, 3.0], 72], tools: [[.5, E, 1.3], [1.0, 1.75, 3.2], 60], rack: [[-.5, E, 1.2], [-1.1, 1.4, 3.2], 70], tin: [[-1.7, E, .5], [-3.1, 1.3, 1.3], 62],
  radio: [[-.4, E, .9], [-.2, 1.2, -3], 80], set: [[-.3, E, -1.2], [-.55, 1.05, -2.6], 65], map: [[.5, E, -1.2], [1.1, 1.6, -3.0], 65], radio2: [[-1.0, E, -1.4], [1.5, 1.2, 1.6], 80], bunk: [[-.1, E, -1.6], [.5, .8, 2.2], 85], nightlamp: [[-1.6, E, 1.1], [-2.5, 1.45, .1], 70], bunk2: [[1.5, E, 1.2], [-1.3, .9, -1.2], 80],
  watch: [[.5, E, 1.0], [-.3, 1.2, -2.6], 82], frames: [[-.3, E, -.78], [1.3, 1.45, 1.0], 80], frames2: [[.72, 1.6, .5], [1.5, 1.55, 1.15], 75], book: [[.45, E, -1.0], [1.0, 1.0, -2.2], 62], desk: [[-.1, E, -.7], [-.2, 1.0, -2.6], 60], service: [[-.9, E, -.3], [1.2, 1.1, 1.8], 85], fuse: [[.62, E, 1.25], [1.44, 1.25, 2.29], 62], service2: [[1.5, E, 1.0], [-1.0, 1.0, -1.0], 85],
  lamp: [[-1.9, E, 1.0], [.6, 1.6, -.5], 85], lamp2: [[1.1, E, -2.0], [-.8, 1.3, 1.0], 85], lampwheel: [[-1.6, E, -1.7], [-.5, 1.1, -.5], 70], lampboard: [[-1.5, E, .2], [-2.3, 1.35, 1.0], 62], cellar: [[1.9, E, 2.6], [-1.1, .6, .3], 82], cellar2: [[-2.7, E, .6], [1.6, 1.6, -1.6], 82],
  stair: [[-1.9, 2.8, 2.5], [-3.0, 3.1, .2], 80], balcony: [[-3.0, E, -2.0], [-.4, 1.3, -3.9], 80],
  outwin: [[-9, 2, 9], [0, 9, 0], 62], outnear: [[-6.5, 4, 6.2], [-2.6, 5, 2.5], 60],
  outside: [[9, 1.2, 22], [0, 11, 0], 65], outfront: [[2.5, .9, 11], [0, 3.2, 4], 60], outlamp: [[10, 15, 12], [0, 23.5, 0], 38], outfar: [[36, -4.5, 20], [0, 12, 0], 50], outtop: [[4.9, 22.5, 4.4], [0, 23.4, 0], 60], outlens: [[7, 16, 8.4], [0, 24.2, 0], 18],
};
const AD = {}; const ROOM = (n) => n in AD ? AD[n] : n.startsWith('out') ? null : ['kitchen', 'stove', 'door', 'sink', 'hatch', 'table', 'stair'].some(k => n.startsWith(k)) ? 0 : /^(workshop|bench|tools|rack|tin)/.test(n) ? 1 : /^(radio|set|map)/.test(n) ? 2 : /^(bunk|nightlamp)/.test(n) ? 3 : /^(watch|frames|desk|book)/.test(n) ? 4 : /^(service|fuse)/.test(n) ? 5 : /^(lamp|balcony)/.test(n) ? 6 : -1;
export async function shoot(names, o = {}) {
  const g = await open({ query: `debug&manual&q=${o.q || 'medium'}&only=${o.only || 'tower,lights,render,weather,sky'}`, width: o.w || 640, height: o.h || 360 }), out = [];
  await g.page.evaluate((o) => { const c = window.DT, S = c.state; S.mode = 'night'; S.run.night = +o.night || 1; S.lamp.on = o.lamp !== '0'; S.lamp.level = o.lamp === undefined ? .9 : +o.lamp; S.lamp.gen = o.gen !== '0'; S.player.flash = !!o.flash; if (o.wet) S.weather.wet = +o.wet; if (o.js) (0, eval)(o.js); c.sys.tower.fixed(1); for (let i = 0; i < 40; i++) c.sys.tower.fixed(1 / 20); }, o);
  await g.page.waitForFunction(() => { let ok = true; window.DT.sys.tower.root.traverse(m => { const t = m.material; if (t) for (const k of ['map', 'normalMap', 'roughnessMap']) if (t[k] && !t[k].image) ok = false; }); return ok; }, null, { timeout: 30000 }).catch(() => console.log('some textures never came'));
  for (const n of names) {
    const V = VIEWS[n], i = ROOM(n), y0 = i === null ? 0 : i < 0 ? -4.5 : F(i);
    const r = await g.page.evaluate(({ V, y0, i, n }) => { const c = window.DT, T = c.map.TOP, S = c.state, cam = c.camera; cam.fov = V[2]; cam.aspect = innerWidth / innerHeight; cam.near = .05; cam.updateProjectionMatrix(); cam.position.set(V[0][0], V[0][1] + y0 + T, V[0][2]); cam.lookAt(V[1][0], V[1][1] + y0 + T, V[1][2]); cam.updateMatrixWorld(true);
      S.player.x = V[0][0]; S.player.y = y0 + T; S.player.z = V[0][2]; S.player.room = c.sys.tower.roomAt(cam.position); const info = c.renderer.info; for (let k = 0; k < 3; k++) { info.reset(); c.draw(0); c.sys.render?.snapExposure?.(); } const t0 = performance.now(); c.draw(1 / 60); c.sys.render?.snapExposure?.(); c.draw(0); let tri = 0, dc = 0; for (const [k, v] of c.sys.tower.vis.want) if (v) { const gr = c.sys.tower.root.getObjectByName(k); gr?.traverseVisible(m => { if (m.isMesh) { dc++; tri += (m.geometry.index?.count || m.geometry.attributes.position.count) / 3; } }); }
      return { n, room: S.player.room, tri: Math.round(tri), draws: dc, vis: [...c.sys.tower.vis.want].filter(([, v]) => v).map(([k]) => k).join(' '), ms: Math.round(performance.now() - t0) }; }, { V, y0, i, n });
    const f = await g.shot(`tower/${o.out || ''}${n}`); out.push({ ...r, f }); console.log(JSON.stringify(r));
  }
  const errs = await g.errors(); console.log('errors', JSON.stringify(errs).slice(0, 1500)); console.log('log', [...new Set(g.log)].slice(0, 8).join('\n').slice(0, 2500)); await g.close(); return out;
}
if (import.meta.url === `file://${process.argv[1]}`) { const a = process.argv.slice(2), o = Object.fromEntries(a.filter(s => s.startsWith('--')).map(s => { const [k, v] = s.slice(2).split(/=(.*)/s); return [k, v ?? true]; })), n = (a.find(s => !s.startsWith('--')) || 'kitchen').split(',').map(k => { const m = /^(\w+):(-?\d)((?:;-?[\d.]+){7})$/.exec(k); if (!m) return k; const q = m[3].slice(1).split(';').map(Number); VIEWS[m[1]] = [q.slice(0, 3), q.slice(3, 6), q[6]]; AD[m[1]] = +m[2]; return m[1]; }).filter(k => VIEWS[k]); await shoot(n, o); }
