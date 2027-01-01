// The endings, one at a time. Usage: node tools/test/endings.mjs keep|dark|letin|rollcall|panic [--shots]
import { open } from './lib.mjs'; import fs from 'node:fs';
const which = process.argv[2] || 'keep', SHOTS = process.argv.includes('--shots'), t0 = Date.now(), secs = () => ((Date.now() - t0) / 1000).toFixed(0);
const g = await open({ query: `debug&manual&seed=5&q=${process.env.Q || 'low'}${SHOTS ? '' : '&nodraw'}`, width: SHOTS ? 960 : 320, height: SHOTS ? 540 : 180, timeout: 200000 });
await g.page.evaluate(async (w) => {
  const S = DT.state, N = DT.sys.night; DT.bot = { choose: () => 0 }; S.perm.seenWarning = S.perm.openingDone = true; window.ev = []; N.newRun(); const r = S.run, set = (n) => { r.laid = Array.from({ length: Math.min(n, 41) }, (_, i) => i + 2).filter(i => i !== 41 && i <= 38); r.named = r.laid.slice(); };
  if (w === 'letin') { set(12); r.clapper = true; } if (w === 'rollcall') { set(37); r.clapper = true; r.named.push(1); S.perm.book = r.named.slice(); } if (w === 'panic') set(3);
  N.start(5, { at: w === 'keep' ? 9.75 : w === 'dark' ? 6.5 : 4.95 }); S.door.barred = true; S.door.open = S.door.want = 0;
  for (const n of ['crowe:guest', 'achievement', 'ending', 'stir:wake', 'crowe:dark', 'night:end']) DT.bus.on(n, (d) => ev.push(`${DT.time.now.toFixed(1)}s ${n} ${d?.id ?? d?.night ?? ''}`));
  const sub = DT.sys.ui.subtitle || DT.sys.ui.say; void sub; DT.bus.on('say', (d) => ev.push(`${DT.time.now.toFixed(1)}s   "${(d.text || d.id || '').slice(0, 90)}"`)); DT.bus.on('voice:start', (d) => ev.push(`${DT.time.now.toFixed(1)}s   [${d.id}]`));
  DT.sys.player.teleport(0, DT.map.TOP + .05, 1.2, Math.PI); window.lifted = false; window.w = w;
}, which);
for (let k = 0; k < 90; k++) {
  const r = await g.page.evaluate(async (shots) => { const S = DT.state, P = S.player, I = DT.sys.interact, t = performance.now(); await DT.advanceA(shots ? 2.5 : 5, () => { P.hp = 100; if (w !== 'dark' && w !== 'panic' && S.mode === 'night') { S.lamp.fuel = 40; S.stir = 0; }
    if (w === 'dark' && !window.lifted) { window.lifted = true; S.lamp.on = false; S.stir = 97; }
    if (['letin', 'rollcall', 'panic'].includes(w) && !window.lifted && S.run.flags.croweAt) { window.lifted = true; S.door.barred = true; DT.sys.tower.bar?.(true); I.get('door.bar').use(); DT.bus.emit('interact:done', { id: 'door.bar' }); ev.push('bar lifted ' + S.door.barred); DT.sys.player.teleport(0, DT.map.TOP + .05, -1, Math.PI); }
    if (S.run.flags.roll && I.can('roll.bell')) { const d = I.get('roll.bell'); d.use(); } else if (S.run.flags.roll && P.y < DT.map.TOP + 20 && !DT.camHold && I.get('roll.bell')) DT.sys.player.teleport(-.9, DT.map.TOP + 21.65, 1.75, 1.2); return false; }); if (shots) DT.draw(1 / 60);
    return { mode: S.mode, h: S.clock.h, t: DT.time.now, ev: ev.splice(0), cam: !!DT.camHold, ui: DT.sys.ui?.openName, err: DT.errors.slice(0, 4), ms: performance.now() - t }; }, SHOTS);
  for (const l of r.ev) console.log('  ' + l); console.log(`[${secs()}s] ${which} ${r.mode} h${r.h.toFixed(2)} t${r.t.toFixed(0)} cam ${r.cam} ui ${r.ui || ''} ${r.ms.toFixed(0)}ms ${r.err.join(' | ').slice(0, 300)}`);
  if (SHOTS && (r.cam || k % 3 === 0)) await g.page.screenshot({ path: `out/end-${which}-${String(k).padStart(2, '0')}.png` });
  if (r.ui === 'ending' || r.ev.some(l => /s ending /.test(l)) && !SHOTS || Date.now() - t0 > (+process.env.MAX || 90) * 1000) { const c = await g.page.evaluate(() => document.querySelector('#ui, .screen')?.innerText?.slice(0, 400) || document.body.innerText.slice(0, 400)); console.log('CARD:', c.replace(/\n+/g, ' / ')); break; }
}
console.log(g.log.filter(l => !/404|no model/.test(l)).slice(0, 8).join('\n').slice(0, 2000)); await g.close();
