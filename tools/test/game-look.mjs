// Pictures of what the game systems draw: ships, buoys, bodies, sheets. Time is frozen for each picture.
//   bash tools/test/lock.sh node tools/test/game-look.mjs ships|bodies|slabs [name,name]      -> out/game-<name>.png
import { open } from './lib.mjs';
const set = process.argv[2] || 'ships', want = process.argv[3]?.split(',');
const ONLY = { ships: 'weather,tide,sky,ocean,lights,lamp,ships,render,debug', bodies: 'weather,tide,sky,ocean,ground,sand,lights,humans,lamp,bodies,render,debug', slabs: 'weather,tide,sky,ground,places,lights,humans,bodies,render,debug', traps: 'weather,tide,sky,places,lights,lamp,money,render,debug' }[set];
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
  // bodies: who, kind, phase to reach; the camera looks at the body from `from` metres (x, z) and height up
  bodies: {
    joss: { who: 13, from: [-1.5, 1.6, 1.5] }, front: { who: 3, from: [-.9, 1.1, 1.0] }, back: { who: 3, rolled: true, from: [-.8, 1.05, 1.0] }, maud: { who: 12, from: [-1.3, 1.7, 1.5] }, grabber: { who: 5, kind: 'grabber', rolled: true, held: true, from: [-.9, 1.1, 1.5] },
    drag: { who: 3, rolled: true, drag: true, from: [-1.1, 1.3, 1.3] }, survivor: { who: 0, kind: 'survivor', rolled: true, from: [-1.2, 1.7, 1.4] }, storm: { storm: true, from: [-7, -2, 2.4] }, gallery: { storm: true, beam: true, from: [-38, -2, 26] },
  },
  // things set down, on the boathouse floor
  traps: { set: { traps: true, cam: [32.6, 3.1, -7.3, 1.25, -.62] }, fire: { traps: true, lit: true, cam: [32.6, 3.1, -7.3, 1.25, -.5] } },
  slabs: { boards: { cam: [33.4, 3.45, -6.6, -.15, -.32] }, floor: { cam: [31.2, 3.4, -9.4, 1.9, -.5] }, one: { cam: [32.1, 3, -9.6, -.25, -.45] } },
};
const g = await open({ query: `debug&manual&seed=7&only=${ONLY}&q=low`, width: 640, height: 360 });
await g.page.evaluate(() => { document.getElementById('boot')?.remove(); document.getElementById('ui')?.remove(); DT.state.run.night = 2; });
await g.page.evaluate(async () => { DT.draw(0); await new Promise(r => setTimeout(r, 1500)); });
for (const [name, s] of Object.entries(SCENES[set] || {})) {
  if (want && !want.includes(name)) continue;
  const r = await g.page.evaluate((s) => {
    const c = DT, d = c.dbg; c.sys.ships?.reset?.(); d.weather(s.fog ? 'fog' : 'calm'); d.lamp(s.lamp ? 1 : 0, s.lamp ? { at: s.lamp } : {}); d.camera(...(s.cam || [44, 6, 20, -.8, -.2]));
    if (s.ship) { const o = c.sys.ships.spawn(s.ship); [o.x, o.z, o.yaw] = s.at; o.phase = 'near'; o.v = 0; o.talk = o.horn = 99; window.SHIP = o; }
    c.state.player.room = s.room || 'outside'; if (s.wreck) { SHIP.phase = 'wrecked'; c.advance(11); } 
    if (s.who !== undefined || s.storm) {
      const B = c.sys.bodies; B.reset(); c.state.run.deaths = 1; let b; if (s.storm) { B.storm(10, 99); b = c.state.bodies[5]; } else b = B.spawn(s.who, s.kind || 'dead', { calm: true, z: 12 }); c.advance(8.5); const P = c.state.player; if (s.rolled) B.roll(b); P.x = b.x + s.from[0] * .6; P.z = b.z + s.from[1] * .6; P.y = b.y; if (s.held) b.held = 6; if (s.drag) { B.drag(b); for (let i = 0; i < 90; i++) { P.x -= .02; P.z -= .012; c.step(); if (i % 6 === 0) c.draw(.1); } }
      const cx = b.x + s.from[0], cz = b.z + s.from[1], cy = b.y + s.from[2], dx = b.x - cx, dz = b.z - cz, yaw = Math.atan2(dx, -dz), pit = Math.atan2(b.y + .15 - cy, Math.hypot(dx, dz)); d.camera(cx, cy, cz, yaw, pit); d.lamp(s.beam ? 1 : 0, s.beam ? { at: [b.x, b.y, b.z] } : {}); d.flash(!s.beam); for (let i = 0; i < 7; i++) c.draw(.1);
    }
    if (s.traps) { const P = c.state.player, it = c.state.run.items; P.room = 'boathouse'; if (!c.state.run.placed?.length) { Object.assign(it, { barbed: 5, oil: 1, rattle: 1, salt: 1 }); P.y = 1.86; P.yaw = 1.2; [['barbed', 33.9, -7.1], ['oil', 33.3, -8], ['rattle', 34.6, -8.3], ['salt', 33.2, -7.2]].forEach(([k, x, z]) => { P.x = x; P.z = z; c.sys.money.place(k); }); c.state.lamp.loose.push({ x: 34.2, y: 1.86, z: -8.9, l: 20 }, { x: 34.65, y: 1.86, z: -9.1, l: 20 }); } for (const t of c.state.run.placed) if (t.kind === 'oil') t.lit = s.lit ? 99 : 0; d.flash(!s.lit); for (let i = 0; i < 6; i++) c.draw(.1); }
    if (c.sys.bodies && s.cam) { const R = c.state.run; if (!R.stored.length) { for (let i = 0; i < 15; i++) R.stored.push({ n: i + 3, slab: i, night: 1, kind: 'dead', tied: i % 4 === 1, gone: i === 3, logged: true }); R.deaths = 0; } d.flash(true); c.state.player.room = 'boathouse'; c.draw(.1); }
    c.advance(s.who !== undefined ? .05 : 1.2); if (s.ship) { [SHIP.x, SHIP.z, SHIP.yaw] = s.at; } c.advance(.05); d.settle(14); return { info: d.budgets(), ex: d.exposure(), err: c.errors, miss: c.assets.missing };
  }, s);
  await g.shot('game-' + name); console.log(name, JSON.stringify({ calls: r.info.calls, tris: r.info.tris, ex: r.ex, err: r.err, miss: r.miss }).slice(0, 600));
}
console.log(g.log.slice(0, 10).join('\n').slice(0, 1800)); await g.close();
