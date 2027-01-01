// Runs a whole night with no drawing and no player, at top speed, and prints what happened when. node tools/test/night-sim.mjs [night] [lamp 0..1 handling]
import { open } from './lib.mjs';
const n = +process.argv[2] || 1, g = await open({ query: `debug&manual&nodraw&seed=7&night=${n}`, width: 200, height: 120 });
const r = await g.page.evaluate(async (n) => {
  const log = [], S = DT.state, t = () => `${Math.floor(S.clock.h)}:${String(Math.floor(S.clock.h % 1 * 60)).padStart(2, '0')}`; for (const e of ['big', 'night:start', 'night:end', 'dawn:start', 'dawn:end', 'body:spawn', 'body:lost', 'ship:spawn', 'ship:guided', 'ship:wrecked', 'enemy:spawn', 'enemy:glass', 'enemy:letgo', 'knock', 'voice:start', 'saved', 'lost', 'player:hurt', 'player:caught', 'bulb:out', 'fuel:low', 'lamp:off', 'lamp:on']) DT.bus.on(e, d => log.push(`${S.mode} ${t()} ${e} ${d?.id ?? d?.line ?? d?.body?.name ?? d?.ship?.name ?? d?.e?.type ?? d?.n ?? ''}`));
  S.perm.openingDone = true; S.run.night = n; DT.sys.night.start(n); const keep = setInterval(() => {}, 1e9); const t0 = performance.now();
  for (let i = 0; i < 140 && S.mode !== 'title' && S.run.night === n; i++) { S.lamp.fuel = Math.max(S.lamp.fuel, 20); await DT.advanceA(10); if (performance.now() - t0 > 50000) { log.push('STOPPED: out of time'); break; } }
  clearInterval(keep); return { log, errors: DT.errors, missing: DT.missing, mode: S.mode, night: S.run.night, h: S.clock.h, cash: S.run.cash, real: Math.round(performance.now() - t0) };
}, n);
console.log(r.log.join('\n')); console.log(JSON.stringify({ ...r, log: undefined }, null, 1)); console.log(g.log.filter(x => !/404|GL Driver|no system/.test(x)).slice(0, 12).join('\n')); await g.close();
