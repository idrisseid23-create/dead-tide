// A bot plays a plain night with the game systems only and compares it with the Night 2 table (PROMPT.md part C section 8).
//   node tools/test/bot.mjs [night=2] [seed=1] [-v]     plain Node, a night in about a second
//   node tools/test/bot.mjs 2 1 --page                  the same bot inside the real page with ?nodraw (needs the browser lock)
//   node tools/test/bot.mjs 2 --many 40                 forty seeds, averages only
import { makeGame } from './game-harness.mjs'; import { playNight, TABLE2 } from './bot-brain.mjs';
const arg = process.argv.slice(2), nums = arg.filter(a => /^\d+$/.test(a)).map(Number), night = nums[0] || 2, many = arg.includes('--many') ? nums.at(-1) : 0, seed = many ? 1 : nums[1] || 1, V = arg.includes('-v');
const pad = (s, n) => String(s).padEnd(n), num = (v, n = 6) => v.toFixed(0).padStart(n);
async function one(s) {
  const g = await makeGame({ seed: s, night }), r = playNight(g, () => g.step(), { skip: night === 2 ? 3 : 0 }); g.dawn(); const c = g.sys.bodies.count(g.state.morgue.actual); return { g, r, c };
}
function report({ busy, light, low, mean, log, bodies, missed, leaks, reached, broke, cash, fuel, cans, guided, refused, laid, errors }) {
  if (V) console.log(log.join('\n') + '\n');
  const total = Object.values(busy).reduce((a, b) => a + b, 0);
  console.log(`Night ${night}, seed ${seed}\n${pad('job', 24)}${pad('bot s', 8)}table`);
  const keys = [...new Set([...Object.keys(TABLE2), ...Object.keys(busy)])]; for (const k of keys) console.log(pad(k, 22) + num(busy[k] || 0) + '  ' + (night === 2 && TABLE2[k] ? num(TABLE2[k]) : '     -'));
  console.log(pad('BUSY', 22) + num(total) + '  ' + (night === 2 ? '   555' : '     -') + `   of 720. Free: ${num(720 - total, 0)}${night === 2 ? ' (table 165)' : ''}`);
  for (const b of bodies) console.log(`  ${pad(b.name + ' (' + b.kind + ')', 32)} down ${b.down.toFixed(0)}  check ${b.check.toFixed(0)}  drag ${b.drag.toFixed(0)}  log ${b.log.toFixed(0)}`);
  console.log('light by game hour: ' + light.filter((_, i) => i % 4 === 0).map(l => `${(l[1] * 100).toFixed(0)}%`).join(' ') + `   lowest ${(low * 100).toFixed(0)}%, mean ${(mean * 100).toFixed(0)}%`);
  console.log('fuel by game hour:  ' + light.filter((_, i) => i % 4 === 0).map(l => l[2].toFixed(0)).join(' ') + `   left ${fuel.toFixed(0)} l and ${cans} cans`);
  console.log(`ships guided ${guided}, fakes refused ${refused}, bodies laid ${laid}, missed ${missed}, climbers on their own ${leaks}, at the glass ${reached}, glass broken ${broke}`);
  console.log(`money at dawn: $${cash}` + (errors.length ? '\nERRORS ' + errors.join('\n') : ''));
}
if (many) {
  const acc = {}; let n = 0; const add = (k, v) => { (acc[k] ||= []).push(v); };
  for (let s = 1; s <= many; s++) { const { g, r } = await one(s); let t = 0; if (r.low < .3 && V) console.log(`seed ${s} fell to ${(r.low * 100).toFixed(0)}%`); for (const k in r.br.busy) { add(k, r.br.busy[k]); t += r.br.busy[k]; } add('BUSY', t); add('lowest light', r.low * 100); add('mean light', r.mean * 100); add('cash', g.state.run.cash); add('fuel left', g.state.lamp.fuel + g.state.lamp.cans * 25); add('climbers alone', r.br.leaks); add('at the glass', r.br.reached); add('glass broken', r.br.broke); add('missed', r.br.missed); n++; }
  console.log(`night ${night}, ${n} seeds\n${pad('', 22)}   mean    min    max`); for (const k in acc) { const a = acc[k]; console.log(pad(k, 22) + num(a.reduce((x, y) => x + y, 0) / n, 7) + num(Math.min(...a), 7) + num(Math.max(...a), 7)); }
} else if (!arg.includes('--page')) {
  const { g, r } = await one(seed), st = g.state; report({ ...r, busy: r.br.busy, light: r.br.light, log: r.br.log, bodies: r.br.bodies, missed: r.br.missed, leaks: r.br.leaks, reached: r.br.reached, broke: r.br.broke, cash: st.run.cash, fuel: st.lamp.fuel, cans: st.lamp.cans, guided: st.run.shipsGuided, refused: st.run.fakesRefused, laid: st.run.laid.length, errors: g.errors });
} else {
  const { open } = await import('./lib.mjs'), { readFileSync } = await import('fs'), src = readFileSync(new URL('./bot-brain.mjs', import.meta.url), 'utf8');   // sent as a blob: the local server has no type for .mjs
  const p = await open({ query: `debug&nodraw&manual&seed=${seed}&only=lamp,stir,ships,bodies,money`, width: 320, height: 180 });
  const out = await p.page.evaluate(async ({ night, src }) => {
    const { playNight } = await import(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))), { useSpot, canUse, holdOf } = await import('/js/game/lamp-spots.js'), c = window.DT, S = c.state;
    S.run.night = night; c.reset(); S.clock.h = 0; S.clock.running = true; S.mode = 'night'; c.bus.emit('night:start', { n: night });
    const g = { ctx: c, use: id => useSpot(c, id), can: id => canUse(c, id), hold: id => holdOf(c, id), put: (x, y, z, yaw = 0, pitch = 0) => Object.assign(S.player, { x, y, z, yaw, pitch }) }, t0 = performance.now();
    const r = playNight(g, () => { S.clock.h += S.clock.rate / 60; c.step(); }, { skip: night === 2 ? 3 : 0 }); S.clock.running = false; c.bus.emit('dawn:start');
    return { busy: r.br.busy, light: r.br.light, low: r.low, mean: r.mean, log: r.br.log, bodies: r.br.bodies, missed: r.br.missed, leaks: r.br.leaks, reached: r.br.reached, broke: r.br.broke, cash: S.run.cash, fuel: S.lamp.fuel, cans: S.lamp.cans, guided: S.run.shipsGuided, refused: S.run.fakesRefused, laid: S.run.laid.length, errors: c.errors, ms: performance.now() - t0, missing: c.missing };
  }, { night, src });
  report(out); console.log(`in the page: ${(out.ms / 1000).toFixed(1)} s for a night, missing systems: ${out.missing.join(', ') || 'none'}`); console.log(p.log.slice(0, 5).join('\n')); await p.close();
}
