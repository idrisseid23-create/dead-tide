// Where do the triangles go? Whole game, chosen views, sorted by object and pass (main picture, beam, flashlight, moon shadows).
// node tools/test/feat-looks-tris.mjs [views, or all] [low|medium|high] [lines of detail]      Prints one line a view and the biggest spenders
import { open } from './lib.mjs';
const want = process.argv[2] || 'all', q = process.argv[3] || 'medium', N = +(process.argv[4] || 14);
// name: [night, hour, x, y (null = ground), z, yaw, pitch, options]
export const VIEWS = {
  beachback: [1, .5, 43, null, 16, -72, 12], beachsea: [1, .5, 33.5, null, 14, 85, -5], dock: [1, .5, -6, null, 30, 180, -4], dockback: [1, .5, -6, 1.9, 44, 8, 16], kitchen: [1, .5, 1.9, 7.2, 1.9, -46, -5], door: [1, .5, 1.5, null, 15, -8, 8],
  lamp: [1, .5, 1.9, 28.8, .9, 97, -12], balcony: [1, .5, 3.4, 28.8, 1.2, 75, -24], path: [1, .5, 12, null, 13, 100, -3], far: [1, .5, 24, null, 30, -40, 12], bunk: [1, .5, -1.2, 18, 1, 52, -5], radio: [1, .5, -1.2, 14.4, 1, 52, -5],
  storm: [3, 3, 33.5, null, 16, 40, -6, { storm: 1, bodies: 10 }], stormback: [3, 3, 41, null, 18, -65, 6, { storm: 1, bodies: 10 }], stormlamp: [3, 3, 1.9, 28.8, .9, 97, -20, { storm: 1, bodies: 10 }],
  graves: [2, 2, -16, null, -19, -43, -3], cliffs: [2, 2, -34, null, 8, -20, -3], boathouse: [2, 2, 30, null, -2, 135, 1],
};
const g = await open({ query: `debug&manual&seed=5&q=${q}`, width: 192, height: 108, timeout: 300000 }), names = want === 'all' ? Object.keys(VIEWS) : want.split(',');
await g.page.evaluate(() => { DT.state.perm.seenWarning = true; DT.state.perm.openingDone = true; DT.sys.ui?.close?.();
  const R = DT.renderer, I = R.info.render, f = R.renderBufferDirect.bind(R); window.T = { on: false, m: new Map() };
  const who = (o) => { const a = []; let p = o; while (p && p !== DT.scene && a.length < 5) { if (p.name) a.unshift(p.name); p = p.parent; } return (a.slice(-3).join('/') || o.type) + (o.isInstancedMesh ? ' x' + o.count : ''); };
  R.renderBufferDirect = (cam, scene, geo, mat, obj, grp) => { const t = I.triangles, c = I.calls; f(cam, scene, geo, mat, obj, grp); if (!T.on) return; const L = DT.sys.lights, pass = scene ? 'main' : cam === L.beam.shadow.camera ? 'beam' : cam === L.flash.shadow.camera ? 'flash' : 'moon', k = pass + ' ' + who(obj), e = T.m.get(k) || [0, 0]; e[0] += I.triangles - t; e[1] += I.calls - c; T.m.set(k, e); }; });
await g.page.evaluate(async () => { const t = performance.now(), ok = await DT.sys.render.thin?.idle?.(); console.warn('thin', ok, Math.round(performance.now() - t), JSON.stringify(DT.sys.render.thin?.stats())); });
let night = 0; const bad = [], NO3 = process.env.N1;
for (const n of names) { let [nt, h, x, y, z, yaw, pitch, o = {}] = VIEWS[n]; if (NO3) nt = 1;
  if (nt !== night) { night = nt; await g.page.evaluate(async ([n, h]) => { DT.sys.night.start(n, { at: h }); await DT.advanceA(4); DT.sys.render.fade(0, 0); DT.sys.ui?.close?.(); }, [nt, h]); }
  const r = await g.page.evaluate(async ([x, y, z, yaw, pitch, h, o, N]) => { const P = DT.state.player, S = DT.sys, rad = Math.PI / 180, { groundHeight } = await import('/js/world/ground.js'); DT.state.clock.h = h; y ??= groundHeight(x, z); DT.camHold = null;
    if (o.storm) { S.weather.set('storm', 0); S.ocean.settle?.(); } if (o.bodies && !T.placed) { T.placed = true; for (let i = 0; i < o.bodies; i++) { const bx = 33 + (i % 4) * 1.6, bz = 6 + i * 1.3, hm = S.humans.spawn('sailor' + (1 + i % 6), { pos: new DT.THREE.Vector3(bx, groundHeight(bx, bz), bz), yaw: i, seed: i, skin: 'dead' }); hm?.pose?.('drowned'); } }
    S.player.teleport(x, y, z, yaw * rad, pitch * rad); P.flash = true; DT.state.lamp.level = 1; DT.state.clock.running = false; for (let i = 0; i < 4; i++) { P.yaw = yaw * rad; P.pitch = pitch * rad; DT.advance(1 / 30); await null; DT.draw(1 / 30); }
    let best = null; const I = DT.renderer.info.render, rows = []; for (let i = 0; i < 4; i++) { DT.advance(1 / 30); P.yaw = yaw * rad; P.pitch = pitch * rad; T.m = new Map(); T.on = true; DT.draw(1 / 30); T.on = false; rows.push(I.triangles); if (!best || I.triangles > best.t) best = { t: I.triangles, c: I.calls, m: T.m, sh: S.lights.shadowsDrawn }; }
    DT.state.clock.running = true; const sum = {}; for (const [k, e] of best.m) { const p = k.split(' ')[0]; sum[p] = (sum[p] || 0) + e[0]; }
    return { tris: best.t, calls: best.c, avg: Math.round(rows.reduce((a, b) => a + b) / rows.length), sh: best.sh, room: P.room, sum, top: [...best.m].sort((a, b) => b[1][0] - a[1][0]).slice(0, N).map(([k, e]) => `${String(e[0]).padStart(8)} ${String(e[1]).padStart(3)}  ${k}`) }; }, [x, y, z, yaw, pitch, h, o, N]);
  const L = { low: [200, 350e3], medium: [350, 800e3], high: [600, 1.8e6] }[q], over = r.calls > L[0] || r.tris > L[1]; if (over) bad.push(n);
  console.log(`${over ? 'OVER' : 'ok  '} ${n.padEnd(10)} ${String(r.tris).padStart(8)} tris (average ${r.avg}) ${String(r.calls).padStart(4)} calls, ${r.sh} shadow maps, room ${r.room}  ${JSON.stringify(r.sum)}`); if (N) console.log(r.top.join('\n'));
}
console.log(`\n${q}: ${names.length - bad.length} of ${names.length} views inside the budget`, bad.join(' ')); console.log('errors', JSON.stringify(await g.errors()), g.log.filter(l => /thin/.test(l)).join(' ')); await g.close();
