// Pictures of what the game systems draw: ships, buoys, bodies, sheets. Time is frozen for each picture.
//   bash tools/test/lock.sh node tools/test/game-look.mjs ships|bodies|slabs [name,name]      -> out/game-<name>.png
import { open } from './lib.mjs';
const set = process.argv[2] || 'ships', want = process.argv[3]?.split(',');
const ONLY = { ships: 'weather,tide,sky,ocean,lights,lamp,ships,render,debug', bodies: 'weather,tide,sky,ocean,ground,sand,lights,humans,lamp,bodies,render,debug', slabs: 'weather,tide,sky,ground,places,lights,humans,bodies,render,debug' }[set];
// each: put things in place, then the camera [x, y, z, yaw, pitch]
const SCENES = {
  ships: {
    close: { ship: { id: 'provider' }, at: [60, 90, 4.8], lamp: [60, 3, 90], cam: [43, 6, 64, 2.55, -.04] },
    coaster: { ship: { id: 'ardent' }, at: [86, 110, 4.7], lamp: [86, 4, 110], cam: [50, 9, 68, 2.43, -.02] },
    ghost: { ship: { id: 'isobel', fake: true, tells: ['lights', 'echo'] }, at: [86, 110, 4.7], lamp: [86, 4, 110], cam: [50, 9, 68, 2.43, -.02] },
    dark: { ship: { id: 'ardent' }, at: [150, 60, 4.9], lamp: null, cam: [0, 31, 0, 1.95, -.16] },
    tower: { ship: { id: 'ardent' }, at: [165, 50, 2.9], lamp: [186, .5, 42], cam: [1, 30.6, .5, 1.85, -.13] },
    fog: { ship: { id: 'isobel', fake: true, tells: ['lights', 'echo'] }, at: [165, 50, 4.6], lamp: [186, .5, 42], fog: true, room: 'lamp', cam: [-1.3, 30.5, .9, 1.85, -.13] },
    fogdark: { ship: { id: 'isobel', fake: true, tells: ['lights', 'echo'] }, at: [165, 50, 4.6], lamp: null, fog: true, room: 'lamp', cam: [-1.3, 30.5, .9, 1.85, -.13] },
    fognear: { ship: { id: 'isobel', fake: true, tells: ['lights', 'echo'] }, at: [60, 90, 4.7], lamp: [60, 3, 90], fog: true, cam: [36, 4, 58, 2.55, .02] },
    struck: { ship: { id: 'provider' }, at: [90, 95, 3.6], lamp: [90, 3, 95], cam: [66, 5, 70, 2.5, .0], wreck: true },
    buoy: { lamp: [186, .5, 42], cam: [176, 3.5, 34, 2.2, -.05] },
  },
};
const g = await open({ query: `debug&manual&seed=7&only=${ONLY}&q=low`, width: 640, height: 360 });
await g.page.evaluate(() => { document.getElementById('boot')?.remove(); document.getElementById('ui')?.remove(); DT.state.run.night = 2; });
for (const [name, s] of Object.entries(SCENES[set] || {})) {
  if (want && !want.includes(name)) continue;
  const r = await g.page.evaluate((s) => {
    const c = DT, d = c.dbg; c.sys.ships?.reset?.(); d.weather(s.fog ? 'fog' : 'calm'); d.lamp(s.lamp ? 1 : 0, s.lamp ? { at: s.lamp } : {}); d.camera(...s.cam);
    if (s.ship) { const o = c.sys.ships.spawn(s.ship); [o.x, o.z, o.yaw] = s.at; o.phase = 'near'; o.v = 0; o.talk = o.horn = 99; window.SHIP = o; }
    c.state.player.room = s.room || 'outside'; if (s.wreck) { SHIP.phase = 'wrecked'; c.advance(11); } c.advance(1.2); if (s.ship) { [SHIP.x, SHIP.z, SHIP.yaw] = s.at; } c.advance(.05); d.settle(14); return { info: d.budgets(), ex: d.exposure(), err: c.errors, miss: c.assets.missing };
  }, s);
  await g.shot('game-' + name); console.log(name, JSON.stringify({ calls: r.info.calls, tris: r.info.tris, ex: r.ex, err: r.err, miss: r.miss }).slice(0, 600));
}
console.log(g.log.slice(0, 10).join('\n').slice(0, 1800)); await g.close();
