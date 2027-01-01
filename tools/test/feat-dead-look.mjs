// Pictures for the "dead" area: people, enemies, ships, hits, in the real game with the real light.
// node tools/test/feat-dead-look.mjs <name> '<json list>' | @file.json     Q=low|medium|high W=640 C=columns
// shot: { n, night, h, restart, js (async page code, runs once; set window.T = things to keep), cam:[x,y,z] or js expression string, look:[..] or expression, fov, t: seconds to run first, flash, at:[x,y,z,yawDeg] player, ui: true shows the words and the gauge }
import { open } from './lib.mjs'; import { execSync } from 'child_process'; import fs from 'fs';
const name = process.argv[2], arg = process.argv[3], shots = JSON.parse(arg[0] === '@' ? fs.readFileSync(arg.slice(1), 'utf8') : arg), W = +(process.env.W || 640), H = Math.round(W * 9 / 16);
const g = await open({ query: `debug&manual&seed=${process.env.SEED || 5}&q=${process.env.Q || 'low'}`, width: W, height: H, timeout: 300000 }); const files = []; const t0 = Date.now();
const ALL = ['pell', 'maud', 'annie', 'sailor1', 'sailor2', 'sailor3', 'sailor4', 'sailor5', 'sailor6', 'climber', 'silas', 'june', 'passenger', 'bloated', 'hermit', 'crowe', 'diver', 'joss'], txt = JSON.stringify(shots), need = process.env.LOAD === 'all' ? ALL : ALL.filter(n => txt.includes(n) || /tangle|B\.spawn/.test(txt) && /sailor|maud|joss/.test(n));
await g.page.evaluate(async (need) => { DT.state.perm.seenWarning = true; DT.state.perm.openingDone = true; DT.sys.ui?.close?.(); await DT.sys.humans.load(need); }, need); let night = 0;
for (const s of shots) {
  if ((s.night || night || 1) !== night || s.restart) { night = s.night || night || 1; await g.page.evaluate(async ([n, h]) => { DT.dbg.night(n, h); await DT.advanceA(2); DT.sys.render?.fade?.(0, 0); DT.sys.ui?.close?.(); }, [night, s.h ?? .5]); }
  const D0 = 'const D=DT,S=DT.state,T=window.T,P=S.player,H=DT.sys.humans,E=DT.sys.enemies,B=DT.sys.bodies,V=(x,y,z)=>new DT.THREE.Vector3(x,y,z),G=(x,z)=>DT.sys.physics.terrain(x,z);', fn = (x) => x === undefined ? 'null' : typeof x === 'string' ? `()=>{${D0}return ${x}}` : `()=>(${JSON.stringify(x)})`;      // sent as a script: the page's own policy forbids eval
  await g.page.evaluate(`window.SHOT={js:async()=>{${s.js ? D0 + s.js : ''}},cam:${fn(s.cam)},look:${fn(s.look)}};0`).catch(e => console.log('BAD SHOT', s.n, e.message.slice(0, 200)));
  const info = await g.page.evaluate(async (s) => {
    const D = DT, P = D.state.player, T3 = D.THREE, V = (a) => new T3.Vector3(...a);
    if (s.h !== undefined) D.state.clock.h = s.h; D.state.clock.running = !!s.run; P.hp = 100; if (s.at) D.sys.player.teleport(s.at[0], s.at[1] ?? D.sys.physics.terrain(s.at[0], s.at[2]), s.at[2], (s.at[3] || 0) * Math.PI / 180, (s.at[4] || 0) * Math.PI / 180); P.flash = s.flash ?? false;
    let out = null; if (s.js) out = await SHOT.js();
    const c = D.camera, step = (n, draw) => { for (let i = 0; i < n; i++) { D.advance(1 / 30); if (draw) D.draw(1 / 30); else { D.sys.enemies.update(1 / 30); D.sys.bodies.update(1 / 30); D.sys.humans.update(1 / 30); } } };
    if (s.t) step(Math.round(s.t * 30)); const place = () => { if (!s.cam) return; const p = V(SHOT.cam()), l = V(SHOT.look()), dx = l.x - p.x, dy = l.y - p.y, dz = l.z - p.z; D.dbg.camera(p.x, p.y, p.z, Math.atan2(dx, -dz), Math.atan2(dy, Math.hypot(dx, dz))); c.fov = s.fov || 50; c.updateProjectionMatrix(); }; if (s.cam) place(); else { D.dbg.camera(); }
    for (let i = 0; i < (s.settle ?? 6); i++) { place(); if (s.still) D.draw(0); else step(1, true); } if (s.snap !== false) D.sys.render?.snapExposure?.(); D.draw(s.still ? 0 : 1 / 60); const i = D.renderer.info.render; return { out, tris: i.triangles, calls: i.calls, en: D.state.enemies.map(e => e.type + ':' + e.state) };
  }, s).catch(e => ({ threw: e.message.slice(0, 500) }));
  await g.page.evaluate((on) => { const u = document.getElementById('ui'); if (u) u.style.visibility = on ? '' : 'hidden'; }, !!s.ui); const f = await g.shot(`dead/${name}-${s.n}`); files.push(f); console.log(s.n, ((Date.now() - t0) / 1000).toFixed(0) + 's', JSON.stringify(info));
}
console.log('errors', JSON.stringify(await g.errors()).slice(0, 1500), g.log.filter(l => !/GL Driver|ReadPix|swiftshader/i.test(l)).slice(0, 8).join('\n').slice(0, 1500)); await g.close();
const c = +(process.env.C || Math.min(3, files.length)); execSync(`montage ${files.join(' ')} -tile ${c}x -geometry ${W}x${H}+3+3 out/dead/${name}.png`);
