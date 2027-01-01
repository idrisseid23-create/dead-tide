// Pictures of the small events, as he sees them. node tools/test/feat-scares-look.mjs <sheet name> 1,2,3b,...      Q=medium W=960   -> out/scares/<sheet>.png
import { open } from './lib.mjs'; import { execSync } from 'child_process'; import { mkdirSync, readFileSync, existsSync, writeFileSync } from 'fs';
// each: night, h, js(H, D, V) run before the picture. look: a point, or from+look. The last frames are drawn with him standing still.
const S = {
  1: [2, 2.35, `await H.both('kitchen', .5); await H.f(1); await H.adv(1); const c = H.at('coat_extra'); H.tp(c.x + .3, 18, c.z + 2); H.look(c.clone().setY(19.1));`],
  2: [1, 2.35, `H.go('bunk'); DT.state.player.flash = true; const q = D.kit.nearWindow(); H.near(q.p, 1.7); await H.f(2); for (let i = 0; i < 400 && !(D.props.made.torch?.visible && D.props.made.torch.scale.x > 1.42); i++) await H.adv(1 / 60);`],
  3: [1, 2.35, `await H.both('radio', .5); await H.f(3); await H.adv(.2); H.tp(.2, 7.2, 2.3); H.look(new V(-.6, 7.5, -1.6));`],
  '3b': [1, 2.35, `await H.both('radio', .5); await H.f(3); await H.adv(.2); H.tp(-2.2, 7.2, .4); H.look(new V(-.5, 7.5, -1.7));`],
  5: [2, 2.35, `await H.both('kitchen', .5); await H.f(5); const p = D.lastPath; H.tp(-Math.sin(p.a) * 1.5, H.Y[p.room], Math.cos(p.a) * 1.5); if (!(DT.sys.physics.groundAt(DT.state.player.x, DT.state.player.z, H.Y[p.room] + .3) > H.Y[p.room] - .05)) H.go(p.room); H.look(p.mid.clone().setY(p.mid.y + .55));`],
  6: [2, 2.35, `await H.f(6); await H.adv(3); const s = D.lastShape; H.tp(s.x - 1.9, s.y + .1, s.z + .5); H.look(new V(s.x, s.y, s.z)); await H.adv(1);`],
  7: [1, 2.35, `const L = DT.state.lamp; L.bulbs[0] = 0; L.spare = 3; H.tp(.95, 28.8, -.95); const p = H.at('bulb_change'); H.look(p); D.event(7).armed = true; await H.adv(.5); DT.sys.interact.tryUse('lamp.bulb'); await H.stare(p, 2, () => DT.sys.input.drive?.({ use: true })); H.hold = true;`],
  '7b': [1, 2.35, `H.tp(.95, 28.8, -.95); const p = H.at('lamp_bulb_1'); p.y += .2; H.look(p); await H.f(7); await H.adv(3);`],
  9: [1, 2.35, `H.tp(3.3, 28.9, 0, 90, -25); await H.adv(.5); DT.state.lamp.beam.locked = true; DT.state.lamp.beam.yaw = 1.0; await H.f(9); await H.adv(1); H.sweep(1.57);`],
  '9b': [1, 2.35, `H.shore(); await H.f(9); await H.adv(.3); H.sweepTo(() => D.heads.list[0]); await H.adv(.2);`],
  '9c': [1, 2.35, `H.shore(); await H.f(9); for (let k = 0; k < 3; k++) { H.sweepTo(() => D.heads.list[0]); await H.adv(.5); DT.state.lamp.beam.yaw += 1.5; await H.adv(2.2); } H.sweepTo(() => D.heads.list[0]); await H.adv(.1); H.look(new V(D.heads.list[0].x, .2, D.heads.list[0].z));`],
  11: [2, 2.35, `H.store(4); await H.both('kitchen', .5); await H.f(11); await H.adv(.5); const p = D.lastPlace; H.tp(p.x, 1.85, p.z + 1.55); H.look(p); await H.adv(1);`],
  '11b': [2, 2.35, `H.store(4); await H.both('kitchen', .5); await H.f(11); await H.adv(.5); const p = D.lastPlace; H.tp(p.x + .95, 1.85, p.z + .45); H.look(p); await H.adv(1);`],
  '11c': [2, 2.35, `H.store(4); await H.both('kitchen', .5); await H.f(11); await H.adv(.5); const p = D.lastPlace; H.tp(p.x + .6, 1.85, p.z + 1); H.look(p); await H.adv(1);`],
  13: [2, 2.35, `await H.both('kitchen', .5); await H.f(13); H.go('watch'); H.near(H.at('photo_7'), 1.1);`],
  '13b': [2, 2.35, `H.go('watch'); H.near(H.at('photo_7'), 1.1);`],
  14: [2, 5.1, `await H.f(14); await H.adv(.5); H.tp(-6.6, 1.95, 48.2); H.look(new V(-6, .3, 51)); await H.adv(1);`, 'clear'],
  '26d': [3, 2.35, `await H.both('radio', .5); await H.f(26); const sp = (i, f, up = .1) => { const a = Math.PI * 1.15 + (i + f) * Math.PI, r = 2.95; return new V(Math.sin(a) * r, 7.2 + 3.6 * (i + f) + up, -Math.cos(a) * r); }; const i = D.lastFish?.i ?? 1; H.onStair(i, .72); await H.adv(.4); H.look(sp(i, .42)); DT.state.player.flash = true; await H.adv(.4); H.look(sp(i, .42));`],
  '26e': [3, 2.35, `await H.both('radio', .5); await H.f(26); const sp = (i, f, up = .1) => { const a = Math.PI * 1.15 + (i + f) * Math.PI, r = 2.95; return new V(Math.sin(a) * r, 7.2 + 3.6 * (i + f) + up, -Math.cos(a) * r); }; const i = D.lastFish?.i ?? 1; H.onStair(i, .5); await H.adv(.4); H.look(sp(i, .36)); DT.state.player.flash = true; await H.adv(.4); H.look(sp(i, .36));`],
  '15y': [2, 2.35, `H.tp(36, DT.sys.physics.terrain(36, 12) + .1, 12); await H.f(15); await H.adv(1); H.look(D.lastPlace.clone().setY(30.4)); H.zoom(7);`, 'clear'],
  '19t': [2, 2.35, `await H.f(19); H.tp(-24.75, 6.65, -2.0); H.look(new V(-25.3, 8.33, -1.45)); await H.adv(.5); DT.dbg.camera(-25.12, 8.72, -1.62, -.8, -1.1); DT.state.player.flash = false;`],
  '20c': [2, 2.35, `H.go('kitchen'); await H.f(20); await H.adv(.2); const c = DT.sys.humans.live.find(h => h.name === 'wick'), q = c.root.position; H.tp(q.x * .35, 7.25, q.z * .35); H.look(q.clone().setY(q.y + .15)); await H.adv(.4); const p = DT.camera.position; H.look(q.clone().setY(q.y + .15)); H.zoom(28);`],
  '5b': [2, 2.35, `await H.both('kitchen', .5); await H.f(5); const p = D.lastPath; H.tp(p.mid.x * .25, H.Y[p.room], p.mid.z * .25); H.look(p.mid); DT.state.player.flash = true; await H.adv(.4); H.look(p.mid);`],
  '26b': [3, 2.35, `await H.both('radio', .5); await H.f(26); H.onStair(1, .6); await H.adv(.5); DT.state.player.pitch = -.7; DT.state.player.flash = true;`],
  '26c': [3, 2.35, `await H.both('radio', .5); await H.f(26); H.onStair(1, .9); H.back(); await H.adv(.5); DT.state.player.pitch = -.75; DT.state.player.flash = true;`],
  '15z': [2, 2.35, `H.tp(14, DT.sys.physics.terrain(14, 16) + .1, 16); await H.f(15); H.look(D.lastPlace.clone().setY(30.2)); await H.adv(1); H.look(D.lastPlace.clone().setY(30.2)); H.zoom(12);`, 'clear'],
  '27z': [1, 2.35, `H.tp(3.3, 28.9, 0, 90, -12); DT.state.lamp.beam.locked = true; DT.state.lamp.beam.yaw = .5; await H.adv(1); await H.f(27); await H.adv(.5); const p = D.lastPlace; if (p) { H.look(p.clone().setY(1)); H.sweepTo(() => p); await H.adv(.2); H.look(p.clone().setY(1)); H.zoom(10); }`],
  15: [2, 2.35, `H.tp(36, DT.sys.physics.terrain(36, 12) + .1, 12); await H.f(15); H.look(D.lastPlace.clone().setY(30.2)); await H.adv(1);`, 'clear'],
  '15b': [2, 2.35, `H.tp(14, DT.sys.physics.terrain(14, 16) + .1, 16); await H.f(15); H.look(D.lastPlace.clone().setY(30.2)); await H.adv(1);`, 'clear'],
  17: [2, 2.35, `H.go('kitchen'); H.near(H.at('sink_hair'), 1.15, .35); await H.f(17); await H.adv(6.5);`],
  18: [2, 2.35, `await H.f(18); H.tp(32.3, 1.85, -7.9); H.look(D.lastPlace); await H.adv(1);`],
  '18b': [2, 2.35, `H.tp(32.3, 1.85, -7.9); H.look(new V(30.3, 3.4, -8.1)); await H.adv(1);`],
  19: [2, 2.35, `await H.f(19); H.tp(-24.75, 6.65, -2.0); H.look(new V(-25.3, 8.33, -1.45)); await H.adv(.5); H.zoom(36);`],
  20: [2, 2.35, `H.go('kitchen'); await H.f(20); await H.adv(.2); const c = DT.sys.humans.live.find(h => h.name === 'wick'); if (c) H.look(c.root.position.clone().setY(c.root.position.y + .2)); await H.adv(1);`],
  '20b': [2, 2.35, `H.go('kitchen'); await H.f(20); await H.adv(.2); const c = DT.sys.humans.live.find(h => h.name === 'wick'); if (c) H.look(c.root.position.clone().setY(c.root.position.y + .2)); await H.adv(5.4);`],
  21: [2, 2.35, `H.go('radio'); const q = D.kit.nearWindow(); H.near(q.p, 1.2); await H.f(21); await H.adv(2);`],
  22: [2, 2.35, `H.go('workshop'); const q = D.kit.nearWindow(); H.near(q.p, 1.8); await H.f(22); await H.adv(4.6);`],
  '22b': [2, 2.35, `H.go('bunk'); const q = D.kit.nearWindow(); H.near(q.p, 1.6); await H.f(22); await H.adv(5);`],
  23: [3, 2.35, `await H.both('kitchen', .5); await H.f(23); H.tp(-.6, 18, .9); const b = H.at('bed_5'); b.y += .5; H.look(b); await H.adv(.5);`],
  26: [3, 2.35, `await H.both('radio', .5); await H.f(26); H.onStair(1, .75); H.back(); await H.adv(.5);`],
  '26b': [3, 2.35, `await H.both('radio', .5); await H.f(26); H.onStair(1, .02); DT.state.player.pitch = .1; await H.adv(.5);`],
  27: [1, 2.35, `H.tp(3.3, 28.9, 0, 90, -12); DT.state.lamp.beam.locked = true; DT.state.lamp.beam.yaw = .5; await H.adv(1); await H.f(27); await H.adv(.5); const p = D.lastPlace; if (p) { H.look(p.clone().setY(1)); H.sweepTo(() => p); await H.adv(.2); }`],
  '27c': [1, 2.35, `H.go('watch'); const q = D.kit.nearWindow(); H.near(q.p, .8); await H.adv(1); DT.state.lamp.beam.locked = true; await H.f(27); await H.adv(.5); const p = D.lastPlace; if (p) { H.look(p.clone().setY(1)); H.sweepTo(() => p); await H.adv(.2); }`],
  '27w': [1, 2.35, `H.tp(3.3, 28.9, 0, 90, -12); DT.state.lamp.beam.locked = true; DT.state.lamp.beam.yaw = .5; await H.adv(1); await H.f(27); await H.adv(.5); const p = D.lastPlace; if (p) { H.look(p.clone().setY(1)); H.sweepTo(() => p); await H.adv(.2); }`],
  30: [3, 2.35, `DT.dbg.weather('calm'); H.tp(24, DT.sys.physics.terrain(24, 20) + .1, 20, 120, 18); await H.adv(1); await H.f(30); await H.frames(20); let u = null; DT.scene.traverse(o => { u ||= o.material?.uniforms?.uLid && o.material.uniforms; }); H.back(); await H.frames(20); const m = DT.state.env.moonDir; DT.state.player.yaw = Math.atan2(m[0], -m[2]); DT.state.player.pitch = Math.asin(m[1]) ; for (let i = 0; i < 140 && u.uLid.value < .6; i++) await H.frames(1);`],
  '30b': [3, 2.35, `DT.dbg.weather('calm'); H.tp(24, DT.sys.physics.terrain(24, 20) + .1, 20, 120, 18); await H.adv(1); await H.frames(20); const m = DT.state.env.moonDir; DT.state.player.yaw = Math.atan2(m[0], -m[2]); DT.state.player.pitch = Math.asin(m[1]);`],
  31: [3, 2.35, `H.store(4); await H.f(31); H.tp(34, 1.85, -7.4); H.look(new V(36.5, 2.2, -11.5)); await H.adv(1);`],
  '31b': [3, 2.35, `H.store(4); H.tp(34, 1.85, -7.4); H.look(new V(36.5, 2.2, -11.5)); await H.adv(1);`],
  32: [2, 2.35, `H.onStair(1, .3); DT.state.player.flash = true; await H.adv(.5); await H.f(32); await H.adv(2.6); DT.state.player.pitch = -.55;`],
  33: [4, 2.35, `await H.both('kitchen', .5); await H.f(33); H.go('watch'); H.near(H.at('photo_20'), .7); await H.adv(.5);`],
  '33b': [4, 2.35, `H.go('watch'); H.near(H.at('photo_20'), .7); await H.adv(.5);`],
  34: [2, 2.35, `await H.scenes[34].set(); D.event(34).armed = true; const hd = DT.sys.bodies.headOf(new V()); H.look(hd); DT.sys.interact.tryUse('body.mirror'); await H.stare(hd, 1.2, () => DT.sys.input.drive?.({ use: true }));`],
  '35a': [2, 2.35, `await H.scenes[35].set(); await H.f(35); await H.adv(8); const b = D.lastBody; H.tp(b.x - 2.1, b.y + .1, b.z + .8); H.look(new V(b.x, b.y + .2, b.z)); await H.adv(1);`],
  '35b': [2, 2.35, `await H.scenes[35].set(); await H.f(35); await H.adv(8); const b = D.lastBody; H.tp(b.x - 1.5, b.y + .1, b.z + .6); H.look(new V(b.x, b.y + .2, b.z)); await H.adv(.5); await H.frames(4); DT.sys.bodies.roll(b); await H.adv(3); await H.frames(6); H.tp(b.x - 1.3, b.y + .1, b.z + .9); H.look(new V(b.x, b.y + .15, b.z)); await H.adv(1); H.look(new V(b.x, b.y + .15, b.z)); H.zoom(52);`],
  40: [1, 3.35, `D.dread.tidy('blanket'); H.go('bunk'); H.near(D.dread.things.blanket.pos(), 1.1);`, 'clear'],
  '40b': [1, 3.35, `H.go('bunk'); H.near(D.dread.things.blanket.pos(), 1.4);`],
  41: [2, 3.35, `D.dread.tidy('chair'); H.go('kitchen'); H.near(D.dread.things.chair.pos(), 1.9);`],
  42: [3, 3.35, `D.dread.tidy('chain'); H.go('workshop'); H.near(D.dread.things.chain.pos(), 1.5);`],
  ...Object.fromEntries([1, 2, 3, 4, 5].map(n => ['m' + n, [n, 2, `DT.dbg.weather('calm'); await H.adv(1); D.dread.mist.k = .999; H.tp(-30, DT.sys.physics.terrain(-30, 14) + .1, 14); H.look(new V(0, 19, 0)); await H.adv(3); H.zoom(62);`]])),
};
if (process.env.MORE && existsSync(process.env.MORE)) Object.assign(S, JSON.parse(readFileSync(process.env.MORE, 'utf8')));   // extra shots: {name: [night, h, js, weather, dark]}
// TODO=<file>: takes one shot name after another off that list for five minutes, so that several waiting runs can share it
const TODO = process.env.TODO, t0 = Date.now(), pop = () => { if (Date.now() - t0 > 285000) return null; const L = readFileSync(TODO, 'utf8').split(/\s+/).filter(Boolean), n = L.shift(); writeFileSync(TODO, L.join('\n')); return n; };
if (TODO && !readFileSync(TODO, 'utf8').trim()) process.exit(0);
const sheet = process.argv[2], list = TODO ? { *[Symbol.iterator]() { for (let n; n = pop();) yield n; } } : process.argv[3].split(','), W = +(process.env.W || 960), g = await open({ query: `debug&manual&seed=5&q=${process.env.Q || 'medium'}`, width: W, height: Math.round(W * 9 / 16), timeout: 300000 }), files = []; mkdirSync('out/scares', { recursive: true });
await g.page.evaluate(async () => {
  const M = await import('/tools/test/feat-scares-page.js'), S = DT.state, P = S.player, V = DT.THREE.Vector3; S.perm.seenWarning = S.perm.openingDone = true; DT.bot = { choose: () => 0 }; const H = window.H = M.makeStage(DT); window.D = DT.sys.scares; window.V = V; H.both = async (r, s) => { H.go(r); await H.adv(s); }; let fov = null; const names = ['sailor1', 'sailor2', 'sailor3', 'sailor4', 'sailor5', 'sailor6', 'keeper', 'climber', 'silas', 'wick', 'maud', 'joss']; await DT.sys.humans.load(names);
  H.near = (p, d, side = 0) => { const a = Math.atan2(p.x, -p.z) + side, y = H.Y[Object.keys(H.Y).filter(k => H.Y[k] <= p.y + .1).pop()], r = Math.hypot(p.x, p.z); let best = null, bs = 9; for (let k = 0; k < 24; k++) { const x = p.x + Math.sin(k * .2618) * d, z = p.z - Math.cos(k * .2618) * d, gy = DT.sys.physics.groundAt(x, z, y + .3); if (!(Math.abs(gy - y) < .05) || Math.hypot(x, z) < .85) continue; const h = { hit: false, dist: 0 }, e = new V(x, y + 1.62, z), dd = p.clone().sub(e); const l = dd.length(); DT.sys.physics.ray(e, dd.divideScalar(l), l - .15, h); const s = Math.hypot(x, z) + (h.hit ? 5 : 0) + Math.abs(side) * 0; if (s < bs) { bs = s; best = [x, y, z]; } } if (best) H.tp(...best); H.look(p); };
  H.f = async (n) => { D.force(n); await H.adv(.1); }; H.face = (n) => H.look(H.at(n)); H.back = () => { P.yaw += Math.PI; P.pitch = -.35; }; H.frames = async (n) => { for (let i = 0; i < n; i++) { DT.advance(1 / 30); await null; DT.draw(1 / 30); } };
  H.sweep = (y) => { S.lamp.beam.locked = true; S.lamp.beam.yaw = y; }; H.sweepTo = (f) => { const p = f(); if (p) H.sweep(Math.atan2(p.x, -p.z)); }; H.shore = () => { H.tp(41, DT.sys.physics.terrain(41, 12) + .1, 12, 100, -2); S.lamp.beam.locked = true; S.lamp.beam.yaw = 0; }; H.zoom = (f) => { H.fov = f; };
});
for (const n of list) {
  const s = S[n]; if (!s) { console.log('no shot', n); continue; }
  const r = await g.page.evaluate(async ([n, night, h, js, wx, dark]) => {
    const P = DT.state.player; H.fov = 0; H.hold = false; DT.sys.scares.sweep(); D.played.clear(); await H.night(night, h); DT.sys.render?.fade?.(0, 0); H.caps.length = 0; DT.state.lamp.beam.locked = false; P.flash = !dark; if (wx ?? (night === 2)) DT.dbg?.weather?.(wx || 'mist');   // Night 2 is thick fog until two: the pictures are taken in the thin hour
 await H.adv(4); H.caps.length = 0; try { await (0, eval)(`(async () => { ${js} })()`); } catch (e) { return { threw: e.stack }; }
    await new Promise(r => setTimeout(r, 1500)); DT.state.clock.running = false; const y = P.yaw, q = P.pitch, c = DT.camera; for (let i = 0; i < 10; i++) { P.yaw = y; P.pitch = q; if (H.hold) DT.sys.input.drive?.({ use: true }); if (i < 9) DT.advance(1 / 60); await null; if (H.fov) { c.fov = H.fov; c.updateProjectionMatrix(); } if (i === 7) for (let j = 0; j < 4; j++) DT.sys.render.render(.5); DT.draw(1 / 60); } DT.state.clock.running = true; for (const e of document.querySelectorAll('div,span')) if (!e.children.length && /^Click to look|^\d+(:\d+)? [ap]m$/.test(e.textContent)) e.style.visibility = 'hidden'; const k = DT.renderer.info.render; return { at: [P.x, P.y, P.z].map(v => +v.toFixed(2)), room: P.room, caps: H.caps.map(c => c.x), tris: k.triangles, calls: k.calls };
  }, [n, ...s]); console.log(n, Math.round((Date.now() - t0) / 1000) + 's', JSON.stringify(r).slice(0, 500)); await g.shot(`scares/s-${n}`); files.push(`out/scares/s-${n}.png`);
}
console.log('errors', JSON.stringify(await g.errors()).slice(0, 1500), g.log.filter(l => !/GL Driver|ReadPix|404/.test(l)).slice(0, 6).join('\n').slice(0, 900)); await g.close(); const c = files.length > 4 ? 3 : Math.min(2, files.length); execSync(`montage -label '%t' ${files.join(' ')} -tile ${c}x -geometry 640x360+3+3 out/scares/${sheet}.png`);
