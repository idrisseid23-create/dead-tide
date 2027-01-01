// Pictures of the real game at chosen places. node tools/test/look.mjs <name> '<json list of shots>'
// shot: { n, at:[x,y,z], yaw, pitch, h, night, js }   yaw in degrees (0 north, 90 east), js runs in the page with DT as the game
import { open } from './lib.mjs'; import { execSync } from 'child_process';
const name = process.argv[2], shots = JSON.parse(process.argv[3]), q = process.env.Q || 'medium', W = +(process.env.W || 960), H = Math.round(W * 9 / 16);
const g = await open({ query: `debug&manual&seed=${process.env.SEED || 5}&q=${q}`, width: W, height: H, timeout: 300000 }); const files = [];
await g.page.evaluate(() => { DT.state.perm.seenWarning = true; DT.state.perm.openingDone = true; DT.sys.ui?.close?.(); }); let night = 0;
for (const s of shots) {
  if ((s.night || 1) !== night || s.restart) { night = s.night || 1; await g.page.evaluate(async ([n, h]) => { const D = (DT.sys.debug?.night ? DT.sys.debug : { night(n, h) { DT.sys.night.start(n, { at: h }); } }); D.night(n, h); await DT.advanceA(4); DT.sys.render?.fade?.(0, 0); DT.sys.ui?.close?.(); }, [night, s.h ?? .5]); }
  const info = await g.page.evaluate(async (s) => { const P = DT.state.player; if (s.h !== undefined) DT.state.clock.h = s.h; if (s.at) DT.sys.player.teleport(...s.at, (s.yaw || 0) * Math.PI / 180, (s.pitch || 0) * Math.PI / 180); P.flash = s.flash ?? true; if (s.js) await (0, eval)(`(async () => { ${s.js} })()`); DT.state.clock.running = false; for (let i = 0; i < (s.frames || 14); i++) { if (s.at && !s.free) { P.yaw = (s.yaw || 0) * Math.PI / 180; P.pitch = (s.pitch || 0) * Math.PI / 180; } DT.advance(1 / 30); await null; DT.draw(1 / 30); } DT.state.clock.running = true; const i = DT.renderer.info.render; return { pos: [P.x, P.y, P.z].map(v => +v.toFixed(2)), room: P.room, tris: i.triangles, calls: i.calls }; }, s);
  await g.shot(`lk-${name}-${s.n}`); files.push(`out/lk-${name}-${s.n}.png`); console.log(s.n, JSON.stringify(info));
}
console.log('errors', JSON.stringify(await g.errors()), g.log.filter(l => !/GL Driver|ReadPix/.test(l)).slice(0, 8).join('\n')); await g.close();
const c = Math.min(2, files.length); execSync(`montage ${files.join(' ')} -tile ${c}x -geometry 800x450+3+3 out/lk-${name}.png`);
