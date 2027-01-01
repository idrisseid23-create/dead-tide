// Area "body": Night 1 with real key presses and a real mouse, from the title screen. node tools/test/feat-body-keys.mjs [opening|night]
// The pilot (js/debug/pilot.js) only thinks here. It gets a pretend set of controls: what it wants is written down, and this script presses the
// real keys and moves the real mouse (Playwright, pointer lock) until the game has done it. Nothing in the game is called to move, look, use or aim.
// Page at 640x360. Pictures of the first minutes: out/keys-<name>.png. Result: out/proof/body-keys-<what>.json. Env: MAX seconds, PICS=0
import { open, ROOT } from './lib.mjs'; import fs from 'fs'; import path from 'path';
const what = process.argv[2] || 'night', MAX = +process.env.MAX || 230, PICS = process.env.PICS !== '0', T0 = Date.now(), secs = () => (Date.now() - T0) / 1000, R = { what, keys: 0, mouse: 0, clicks: 0, by: {}, pics: [], log: [] };
const g = await open({ query: 'debug&manual&seed=5&q=low', width: 640, height: 360 }), p = g.page, note = (t) => { R.log.push(`${secs().toFixed(0)}s ${t}`); console.log(`[${secs().toFixed(0)}s] ${t}`); };
const save = () => { fs.mkdirSync(path.join(ROOT, 'out/proof'), { recursive: true }); fs.writeFileSync(path.join(ROOT, `out/proof/body-keys-${what}.json`), JSON.stringify(R, null, 1)); };
const pic = async (n) => { if (!PICS || R.pics.includes(n)) return; R.pics.push(n); await p.evaluate(() => { for (let i = 0; i < 5; i++) DT.draw(1 / 30); DT.sys.render?.snapExposure?.(); DT.draw(1 / 60); }); await g.shot('keys-' + n); note('picture ' + n); };
const ui = () => p.evaluate(() => ({ open: DT.sys.ui.openName, mode: DT.state.mode, text: DT.sys.ui.el?.innerText?.slice(0, 160) }));
const button = async (words) => { const b = p.locator('.screen button', { hasText: words }).first(), q = await b.boundingBox(); await p.mouse.click(q.x + q.width / 2, q.y + q.height / 2); R.clicks++; note(`clicked "${words}"`); };
await p.evaluate(async () => { await DT.advanceA(1.5); DT.draw(1 / 60); }); await pic('1title'); R.glType = await p.evaluate(() => DT.renderer.getContext() instanceof WebGL2RenderingContext);
await p.evaluate(() => performance.setResourceTimingBufferSize(4000)); let u = await ui(); note(`first screen: ${u.open}`); if (u.open === 'warning') { await button('I understand'); await p.evaluate(() => DT.advanceA(.3)); u = await ui(); note(`then: ${u.open}`); } await button('Begin'); await p.evaluate(() => DT.advanceA(.5)); u = await ui(); note(`mode ${u.mode}, screen ${u.open}`);

await p.evaluate(async () => {
  const D = DT, S = D.state, P = S.player, M = await import('/js/debug/pilot.js'), LOOK = .0021, B = S.lamp.beam, sys = D.sys, LY = D.map.LAMP_Y, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const K = window.K = { o: {}, id: null, aim: null, aimT: -9, lock: false, pick: null, close: false, look: null, letGo: false, held: {}, deaths: 0, wrong: 0, moved: 0, done: '', pics: [], lastUse: 0, steps: 0 };
  const wrapSys = (real, over) => new Proxy(real, { get: (t, k) => { if (k in over) { const d = Object.getOwnPropertyDescriptor(over, k); return d.get ? d.get() : over[k]; } const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } });
  const aimFor = (x, y, z) => { const h = Math.hypot(x, z); let q = Math.atan2(y - LY, h); if (y < LY - 2 && h < 35 && q < -.5236) q = Math.min(q, -.7854); return [Math.atan2(x, -z), Math.max(-1.45, Math.min(.2, q))]; };
  const fake = Object.create(D); fake.sys = Object.create(sys, {
    input: { value: wrapSys(sys.input, { drive: (o) => { const u = K.o.usePressed || o.usePressed, f = K.o.firePressed || o.firePressed; K.o = { ...o, usePressed: u, firePressed: f }; } }) },
    lamp: { value: wrapSys(sys.lamp, { aimAt: (x, y, z) => { K.aim = aimFor(x, y, z); K.aimT = D.time.now; }, aim: () => {}, lock: (on) => { K.lock = !!on; }, get settled() { return !K.aim || B.held && Math.abs(wrap(B.yaw - K.aim[0])) < .05 && Math.abs(B.pitch - K.aim[1]) < .05; } }) },
    interact: { value: wrapSys(sys.interact, { tryUse: (id) => { K.id = id; K.idT = D.time.now; return sys.interact.has(id); }, stop: () => { K.id = null; }, can: (id) => { const h = B.held; B.held = false; const r = sys.interact.can(id); B.held = h; return r; } }) },
    ui: { value: wrapSys(sys.ui, { pick: (n) => { K.pick = n; }, close: () => { K.close = true; } }) },
    money: { value: wrapSys(sys.money, { use: () => { K.item = true; }, buy: () => false }) } });
  const pi = window.p = M.makePilot(fake), pressed = (o) => o.mz || o.mx || o.use || o.usePressed;
  let mode = ''; const v = new D.THREE.Vector3();
  const think = () => { // one step of wanting. Returns what should be pressed now
    if (S.mode !== mode) { mode = S.mode; K.o = {}; K.id = null; K.aim = null; if (mode === 'opening') pi.run(pi.opening()); else if (mode === 'night') pi.run(pi.keeper()); }
    const leaving = B.held && (K.letGo || pressed(K.o) || K.id && K.id !== 'lamp.wheel'); K.letGo = leaving;
    if (!leaving) { const y = P.yaw, q = P.pitch; K.o.usePressed = K.o.firePressed = false; pi.step(); if (P.yaw !== y || P.pitch !== q) K.look = [P.yaw, P.pitch]; P.yaw = y; P.pitch = q; }
    const o = K.o, w = { keys: { KeyW: o.mz > .3, KeyS: o.mz < -.3, KeyD: o.mx > .3, KeyA: o.mx < -.3, ShiftLeft: !!o.sprint, KeyC: !!o.crouch, KeyX: !!o.walk, KeyE: false }, tap: [], look: K.look, fire: !!o.firePressed, tol: .035 }, near = sys.interact.near?.id, t = D.time.now;
    if (leaving) { for (const k in w.keys) w.keys[k] = false; w.look = null; if (K.lock && !B.locked) w.tap.push('Space'); else if (near === 'lamp.release' || t - K.lastUse > 1) w.tap.push('KeyE'); return w; }
    if (P.caught > 0) { if (o.usePressed) w.tap.push('KeyE'); return w; }
    if (K.aim && t - K.aimT < 1.2 && P.room === 'lamp' && !P.carry && !pressed(o) && !K.id) { // he wants to point the beam: take the wheel, then the mouse moves it
      if (!B.held) { const it = sys.interact.get('lamp.wheel'), q = typeof it.pos === 'function' ? it.pos(v) || v : it.pos, dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz); w.look = [Math.atan2(dx, -dz), Math.atan2(q.y - P.y - P.eye, d)]; w.tol = .05; if (near === 'lamp.wheel') w.tap.push('KeyE'); else if (d > 1.1) w.keys.KeyW = true; } else { w.look = K.aim; w.tol = .012; if (B.locked) w.tap.push('Space'); } return w; }
    if (K.id) { const on = !K.look || Math.abs(wrap(K.look[0] - P.yaw)) < .12 && Math.abs(K.look[1] - P.pitch) < .12 || sys.interact.get(K.id)?.needLook === false; w.tol = .025; if (o.use && on && (near === K.id || sys.interact.holding)) w.keys.KeyE = true; else if (o.use && on && near !== K.id && t - K.idT > 2.5) { K.wrong++; w.keys.KeyE = true; } }
    else if (o.usePressed) w.tap.push('KeyE'); return w;
  };
  K.run = async (max) => { // plays on until the hands have something new to do
    const out = { down: [], up: [], tap: [], mx: 0, my: 0, fire: false, n: 0 };
    for (let i = 0; i < max; i++) {
      const w = think(), t = D.time.now; K.steps++; let any = false;
      if (S.mode === 'dead' || sys.ui.openName === 'dead') { out.dead = true; break; } if (S.mode === 'dawn' || S.mode === 'title' || S.mode === 'ending') { out.end = S.mode; break; }
      if (K.close || sys.ui.openName && sys.ui.openName !== 'dead') { if (sys.ui.openName) out.tap.push('Escape'); K.close = false; if (out.tap.length) break; } if (K.pick !== null) { if (sys.ui.choosing) out.tap.push('Digit' + (K.pick + 1)); K.pick = null; if (out.tap.length) break; }
      if (S.paused) { out.paused = true; break; } if (!sys.input.locked && !sys.ui.openName && !P.frozen) { out.capture = true; break; }
      for (const k in w.keys) if (w.keys[k] !== !!K.held[k]) { (w.keys[k] ? out.down : out.up).push(k); any = true; } if (w.tap.length && t - K.lastUse > .2) { out.tap.push(...w.tap); K.lastUse = t; any = true; } if (w.fire) { out.fire = true; any = true; }
      if (w.look && i >= 3 | any) { const dy = wrap(w.look[0] - P.yaw), dp = w.look[1] - P.pitch; if (Math.abs(dy) > w.tol || Math.abs(dp) > w.tol) { const c = (q) => Math.max(-180, Math.min(180, q / LOOK / (D.settings.sens || 1))); out.mx = c(dy); out.my = -c(dp); any = true; } }
      if (any) break; const y0 = P.yaw; D.step(); K.moved = Math.max(K.moved, 0 * y0); await null; await null; await null; out.n++; const at = milestone(); if (at) { out.pic = at; break; }
    }
    for (const k of out.down) K.held[k] = true; for (const k of out.up) K.held[k] = false; if (!out.n && !out.dead && !out.end) { /* the press itself is seen in the next step */ } out.h = S.clock.h; out.mode = S.mode; out.room = P.room; out.errs = D.errors.length; out.says = pi.log.splice(0); out.job = pi.job; return out;
  };
  K.after = async () => { D.step(); await null; await null; await null; };
  const seen = {}, once = (n, c) => { if (!c || seen[n]) return null; seen[n] = true; return n; };
  const milestone = () => S.mode === 'opening' ? once('2boat', P.boat || D.time.now > 9 && P.room === 'outside' && P.frozen) || once('3dock', sys.interact.near?.id === 'open.coat') || once('4coat', P.coat && P.flash) || once('5door', P.coat && P.z < 7.4 && P.room === 'outside' && Math.abs(P.x) < 1.2) || once('6stairs', P.y > D.map.TOP + 5 && P.y < D.map.TOP + 9 && P.stairs) || once('7lamproom', P.room === 'lamp' && !S.lamp.on) || once('8lamp', S.lamp.on && B.held) : S.mode === 'night' ? once('9night', B.held && S.clock.h > .3) || once('10ship', S.ships.some(s => !s.gone && s.phase === 'near') && B.held) || once('11beach', P.room === 'outside' && P.x > 25) : null;
});

let mx = 320, my = 180, last = '', idle = 0, t1 = 0; const count = (k) => { R.keys++; R.by[k] = (R.by[k] || 0) + 1; };
while (secs() < MAX) {
  const r = await p.evaluate(() => K.run(60)); for (const s of r.says) note('pilot: ' + s); const s = `${r.mode} ${r.room}`; if (s !== last) { note(`${s} at ${r.h.toFixed(2)} h`); last = s; } if (secs() - t1 > 20) { t1 = secs(); note(`${r.mode} ${r.h.toFixed(2)} h, ${r.job}, ${R.keys} keys, ${R.mouse} mouse moves, errors ${r.errs}`); save(); }
  for (const k of r.up) await p.keyboard.up(k); if (r.mx || r.my) { mx += r.mx; my += r.my; await p.mouse.move(mx, my); R.mouse++; } for (const k of r.down) { await p.keyboard.down(k); count(k); } for (const k of r.tap) { await p.keyboard.press(k); count(k); } if (r.fire) { await p.mouse.down(); await p.mouse.up(); R.clicks++; }
  if (r.capture) { mx = 320; my = 180; await p.mouse.click(mx, my); R.clicks++; await p.waitForTimeout(120); if (++idle > 12) { note('the page will not hold the mouse'); break; } } else idle = 0;
  if (r.paused) { await p.keyboard.press('Escape'); count('Escape'); } if (r.pic) await pic(r.pic); if (r.dead) { R.deaths = (R.deaths || 0) + 1; note('died'); await p.evaluate(() => DT.advanceA(4)); const q = await ui(); note(JSON.stringify(q)); if (R.deaths > 3) break; await p.evaluate(() => { K.held = {}; }); const b = p.locator('.screen button').first(), c = await b.boundingBox(); if (c) { await p.mouse.click(c.x + c.width / 2, c.y + c.height / 2); R.clicks++; } await p.evaluate(() => DT.advanceA(1)); continue; }
  if (r.end) { R.end = r.end; break; } if (what === 'opening' && r.mode === 'night') { R.end = 'night'; break; } if (!r.n) await p.evaluate(() => K.after());
}
Object.assign(R, await p.evaluate(() => ({ mode: DT.state.mode, night: DT.state.run.night, h: DT.state.clock.h, hp: DT.state.player.hp, gameSeconds: DT.time.now, wrongPrompt: K.wrong, errors: DT.errors.slice(0, 6), missing: DT.assets.missing, stuck: window.p.stuck, engine: DT.sys.physics.engine, locked: DT.sys.input.locked }))); Object.assign(R, await p.evaluate(() => { const n = performance.getEntriesByType('resource').map(e => e.name).filter(u => !/^(blob|data):/.test(u)); return { requests: n.length, own: n.every(u => new URL(u).origin === location.origin), hosts: [...new Set(n.map(u => new URL(u).host))] }; })); R.secs = secs(); if (R.end === 'dawn') await pic('12dawn'); save();
console.log(JSON.stringify({ ...R, log: undefined }, null, 1)); console.log(g.log.filter(l => !/404|ReadPixels/.test(l)).slice(0, 8).join('\n').slice(0, 1500)); await g.close();
