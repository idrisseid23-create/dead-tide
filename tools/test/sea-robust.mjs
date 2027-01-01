// Sea, sky, weather, particles in the real page: every quality level, reset, cost in JS, leftovers on the card, and a run with drawing off.
import { open } from './lib.mjs';
const only = 'weather,tide,sky,ocean,particles,lights,render', part = process.argv[2] || 'all'; let bad = 0; const check = (ok, what, v = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, v); };
if (part !== 'nodraw') {
  const g = await open({ query: 'debug&manual&q=medium&only=' + only, width: 480, height: 270 });
  const r = await g.page.evaluate(() => {
    const S = DT.sys, out = { mem: [], set: 0 }; DT.state.mode = 'night'; DT.state.clock.h = 2; S.weather.set('storm', 0); S.ocean.settle(); const look = () => { DT.camera.position.set(44, 4, 30); DT.camera.rotation.set(-.1, -1.6, 0, 'YXZ'); DT.camera.updateMatrixWorld(); };
    for (const q of ['low', 'high', 'medium', 'low', 'high', 'medium']) { DT.setQuality(q); DT.advance(.1); look(); DT.draw(1 / 60); const i = DT.renderer.info; out.mem.push([q, i.memory.textures, i.memory.geometries, i.programs.length]); }
    DT.sys.weather.set('calm', 0); for (const k in S) S[k].reset?.(); DT.advance(.1); look(); DT.draw(1 / 60); out.reset = [DT.state.weather.name, S.ocean.height(60, 30)];
    S.weather.set('storm', 0); S.ocean.settle(); DT.advance(1); const mine = ['weather', 'tide', 'sky', 'ocean', 'particles'], t = {}; for (const k of mine) { const n = 1200, a = performance.now(); for (let i = 0; i < n; i++) { DT.time.now += 1 / 60; S[k].fixed?.(1 / 60); } t[k] = +((performance.now() - a) / n * 1000).toFixed(1); } out.fixedMicroseconds = t;
    return out; });
  console.log(JSON.stringify(r)); const m = r.mem; check(m[2][1] === m[5][1] && m[1][1] === m[4][1], 'switching quality leaves no textures behind', m.map(x => x[1]).join(' ')); check(m[2][2] === m[5][2], 'nor shapes', m.map(x => x[2]).join(' ')); check(Number.isFinite(r.reset[1]), 'reset keeps a good sea');
  const e = (g.log || []).filter(l => /error|THREE|shader/i.test(String(l.text ?? l))); check(!e.length, 'no errors', JSON.stringify(e).slice(0, 900)); await g.close();
}
if (part !== 'draw') {
  const g = await open({ query: 'debug&manual&nodraw&only=' + only.replace(',render', ''), width: 320, height: 180 });
  const r = await g.page.evaluate(() => { DT.state.mode = 'night'; DT.sys.weather.set('storm', 0); DT.sys.ocean.settle(); DT.sys.ocean.burst?.(30, 50, 1, 1, 0, 1); DT.sys.ocean.splash(50, 0, 1); DT.sys.sky.moonBlink(); DT.sys.weather.strike(900, 1); DT.sys.particles.burst('burst', { x: 1, y: 1, z: 1 }, { n: 90, speed: 5 }); DT.advance(20); return [!!DT.renderer, DT.sys.ocean.height(70, 20), DT.sys.ocean.runup(), DT.state.weather.waveH]; });
  check(!r[0] && r.slice(1).every(Number.isFinite), 'runs with drawing off', JSON.stringify(r)); const e = (g.log || []).filter(l => /error/i.test(String(l.text ?? l))); check(!e.length, 'no errors', JSON.stringify(e).slice(0, 500)); await g.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
