// Pictures of the sea: node tools/test/sea-shots.mjs [name,name] [--real] . Saved to out/sea-<name>.png
import { sea, ONLY } from './sea-lib.mjs';
const want = process.argv[2]?.split(',').filter(s => s && !s.startsWith('-')), real = process.argv.includes('--real');
// name: [weather, game hour, settle seconds, camera x y z yaw pitch, light]
const S = {
  calm: ['clear', 2, 20, [44, 2.6, 30, 1.9, -.06], {}], calmmoon: ['clear', 2, 20, [0, 31, 9, 2.75, -.16], {}], gale: ['gale', 2, 200, [70, 5, 60, 2.2, -.04], {}], storm: ['storm', 2, 300, [60, 8, 70, 2.0, -.06], {}], stormtop: ['storm', 2, 300, [0, 31.5, 9, 2.4, -.2], { beam: [90, 0, 90] }],
  beach: ['clear', 2, 24, [33, 2.5, 20, 1.15, -.16], { flash: 1 }], beachstorm: ['storm', 2, 300, [32, 2.9, 22, 1.1, -.12], { flash: 1 }], beam: ['clear', 2, 20, [0, 31.5, 9, 2.3, -.22], { beam: [80, 0, 70] }], dawn: ['clear', 9.9, 20, [44, 3, 2, 1.9, .02], {}], rocks: ['gale', 2, 200, [46, 7, 40, 3.6, -.25], {}],
  edge: ['clear', 2, 24, [37.5, 2.0, 14, 1.2, -.55], { flash: 1 }], under: ['clear', 2, 20, [66, -1.6, 20, -1.1, .5], {}], fog: ['fog', 2, 20, [44, 2.6, 30, 1.9, -.06], {}], sky: ['clear', 2, 20, [44, 3, 30, 2.6, .5], {}], flash: ['storm', 2, 300, [44, 4, 30, 1.6, .12], { strike: 1 }], dawngrey: ['gale', 9.9, 120, [44, 3, 2, 1.9, .02], {}], far: ['gale', 2, 200, [0, 31, -12, 0, -.05], {}],
};
const names = want?.length ? want : Object.keys(S), g = await sea({ only: real ? ONLY + ',ground,lights,render' : ONLY, extra: '' });
for (const n of names) { const s = S[n]; const ms = await g.page.evaluate(([s, real]) => {
  const t0 = performance.now(), L = s[4]; DT.state.clock.h = s[1]; DT.sys.weather.set(s[0], 0); DT.sys.ocean.settle(); DT.sys.sky.reset?.(); DT.advance(.1); for (let i = 0; i < s[2] * 2 && i < 12; i++) DT.advance(s[2] / Math.min(12, s[2] * 2)); look(...s[3]); window.LIT && Object.assign(LIT, { beam: 0, flash: 0, exp: s[1] > 9 ? 1 : 9 }, L);
  if (real) { DT.state.player.flash = !!L.flash; const b = DT.state.lamp; b.on = !!L.beam; b.level = L.beam ? 1 : 0; if (L.beam) { const d = L.beam; b.beam.yaw = Math.atan2(d[0], -d[2]); b.beam.pitch = -Math.atan2(30.7 - d[1], Math.hypot(d[0], d[2])); b.beam.locked = true; } DT.sys.render.snapExposure?.(); }
  for (let i = 0; i < 26; i++) { DT.advance(.15); DT.sys.ocean.update(.15); DT.sys.particles?.update?.(.15); } if (L.strike) { DT.sys.weather.strike(1900, 1.75); DT.advance(.034); } DT.draw(1 / 60); if (real) { for (let i = 0; i < 4; i++) DT.draw(1 / 60); } DT.renderer.getContext().finish(); return performance.now() - t0; }, [s, real]); await g.shot('sea-' + n); console.log(n, Math.round(ms) + 'ms'); }
const e = await g.errors(); if (e.length) console.log(e.slice(0, 4).join('\n')); console.log([...new Set(g.log)].filter(l => !/GPU stall/.test(l)).slice(0, 8).join('\n').slice(0, 3000)); await g.close();
