// A careful keeper, played by rules. Works on the real systems through their work spots and API, in Node or in the page.
// It walks at real speeds using the distance table in PROMPT.md part C section 3; everything else takes the time the game says it takes.
// brain(g, opt) is a generator: one yield = one 1/60 s step. g needs { ctx, use, can, hold, put, had }.
export const WALK = { mast: 18, derrick: 20, dock: 29, shed: 30, hole: 30, cottage: 38, horn: 40, boathouse: 45, beach: 45, graves: 46 }; // metres from the front door
const SPEED = 3, STAIRS = 26, SPOT = { lamp: [0, 28.8, 2], door: [0, 7.2, 6.4], beach: [37, 1.5, 12], boathouse: [35, 1.8, -6.4], shed: [-24, 6.6, -3], horn: [25, 4.2, 31] };
const BETWEEN = { 'beach boathouse': 21, 'boathouse beach': 21 };
export const TABLE2 = { 'ships': 150, 'bodies': 232, 'fuel on those trips': 40, 'glass': 48, 'pushes': 60, 'passenger': 25 };
// Pushes and the Passenger belong to other systems. The bot plays them as the time they cost: climbers are two points going up the wall at the speed the light allows.
export const PUSH = { 1: [5.5], 2: [2, 5.75, 7.75], 3: [1 + 40 / 60, 3 + 20 / 60, 8 + 20 / 60], 4: [1.5, 7 + 20 / 60, 9] };
export const DOOR = { 2: [5.5] };

export function makeBrain(g, opt = {}) {
  const { ctx } = g, S = ctx.state, L = S.lamp, sys = ctx.sys, night = S.run.night, log = [], busy = {}, light = [], skip = opt.skip ?? 1;
  let place = 'lamp', job = 'idle', leaks = 0, atGlass = 0, broke = 0;
  const ev = [...(sys.ships.plan(night)).map(s => ({ h: s.h, kind: 'ship', s })), ...(sys.bodies.plan(night)).map(b => ({ h: b.h, kind: 'body', b })), ...(PUSH[night] || []).map(h => ({ h, kind: 'push' })), ...(DOOR[night] || []).map(h => ({ h, kind: 'door' }))].sort((a, b) => a.h - b.h);
  let climbers = [], ghosts = 0, bodies = [], missed = 0;
  const say = (t) => log.push(`${hhmm(S.clock.h)} ${t}`), hhmm = (h) => `${Math.floor(h)}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`;
  const ship = () => S.ships.find(s => s.phase === 'near' || s.phase === 'lost' || s.phase === 'drift'), coming = () => S.ships.find(s => s.phase === 'far');
  const start = (n) => { job = n; }, stop = () => { job = 'idle'; };
  function* wait(s) { for (let i = 0, n = Math.round(s * 60); i < n; i++) yield; }
  function* go(to, speed = SPEED) {
    if (to === place) return; let t = 0; const up = (p) => p === 'lamp' ? STAIRS : 0, m = BETWEEN[place + ' ' + to];
    t = m ? m / speed : up(place) + up(to) + ((WALK[place] || 0) + (WALK[to] || 0)) / speed;
    const a = SPOT[place], b = SPOT[to], P = S.player; if (place === 'lamp') sys.lamp.lock(true); const inT = (p) => p === 'lamp' ? 'lamp' : 'outside';
    P.room = 'outside'; for (let i = 0, n = Math.round(t * 60); i < n; i++) { const k = i / n; g.put(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, 0, 0); yield; } g.put(...b); P.room = inT(to); place = to;
  }
  function* act(id) { const t = g.hold(id); if (!g.can(id)) { say(`cannot ${id}`); return false; } yield* wait(t); yield* wait(.15); return g.use(id); }
  function* aim(x, y, z, keep = true) { sys.lamp.aimAt(x, y, z); while (!sys.lamp.settled) yield; if (keep) sys.lamp.lock(true); }
  const park = function* () { yield* aim(-20, 0, -130); };     // left burning over the deep, where it lights no fakes and keeps the stir down

  function* guide(s) {
    start('ships'); let m = -1; yield* wait(2.5);               // read the name, look at her lights
    if (s.fake) { yield* wait(6); yield* aim(-10, 0, -110); while (s.phase !== 'refused' && s.phase !== 'landed') yield; yield* park(); stop(); return say(`refused the ${s.name} (${s.tells.join(', ')})`); }
    while (s.phase !== 'clear' && s.phase !== 'wrecked') { if (s.mark !== m) { m = s.mark; yield* aim(sys.ships.marks[m][0], 0, sys.ships.marks[m][1]); } if (climbers.length && climbers[0].k > .6) { stop(); yield* fight(); start('ships'); m = -1; } yield; }
    stop(); say(s.phase === 'clear' ? `${s.name} is clear` : `lost the ${s.name}`);
  }
  function* body(b) {
    start('bodies'); const t0 = ctx.time.now, mark = { T: 0 }; if (place !== 'lamp') yield* wait(0); yield* go('beach'); const P = S.player; g.put(b.x + .9, b.y, b.z, 0, -.8); yield;
    if (b.phase === 'lost') { stop(); missed++; say(`too late for ${b.name}`); return; }
    const t1 = ctx.time.now; yield* act('body.roll');
    for (const c of ['eyes', 'mirror', 'pulse']) { if (c !== 'eyes' && b.eyes === 'follow' && !b.quiet) { sys.bodies.strike(b); yield* wait(1); say('struck a Grabber on the wrist'); } yield* act('body.' + c); }
    if (b.kind === 'survivor') { yield* act('body.carry'); g.put(0, 7.2, 0); yield* wait(WALK.beach / 1.5); yield* act('stove.lay'); stop(); place = 'door'; say('carried a living man to the stove'); return; }
    if (b.kind === 'hermit') { sys.bodies.strike(b); yield* wait(3); }
    const t2 = ctx.time.now; yield* act('body.tag'); yield* act('body.drag'); const x0 = P.x, z0 = P.z, dx = SPOT.boathouse[0] - x0, dz = SPOT.boathouse[2] - z0, d = Math.hypot(dx, dz), n = Math.round(d / 1.5 * 60);
    for (let i = 0; i < n; i++) { const k = i / n; g.put(x0 + dx * k, 1.5, z0 + dz * k, Math.atan2(dx, -dz), 0); yield; } place = 'boathouse'; g.put(...SPOT.boathouse);
    const t3 = ctx.time.now; yield* act('morgue.slab'); yield* act('morgue.log'); g.put(33, 1.8, -5); yield* act('morgue.lock'); const t4 = ctx.time.now;
    bodies.push({ name: b.name, kind: b.kind, down: t1 - t0, check: t2 - t1, drag: t3 - t2, log: t4 - t3 }); stop(); say(`${b.name} laid to rest`);
  }
  function* fuel(detour) { if (detour) { start('bodies'); yield* go('door'); } start('fuel on those trips'); yield* go('shed'); if (L.fault) { stop(); start('repairs'); yield* mend(); stop(); start('fuel on those trips'); } while (L.fuelMax - L.fuel >= 15 && g.can('shed.pour')) yield* act('shed.pour'); if (!L.gen && L.fuel > 0) for (let i = 0; i < 3; i++) yield* act('gen.start'); if (detour) yield* go('door'); stop(); say(`fuel ${L.fuel.toFixed(0)} l, ${L.cans} cans left`); }
  function* mend() { yield* act('gen.fix'); while (L.fault) { while (Math.min(L.fix.t, .9 - L.fix.t) > .05) yield; g.use('gen.beat'); yield* wait(.3); } say('engine fixed'); }
  function* home() { const was = job; if (place !== 'lamp') { start(was === 'idle' ? 'bodies' : was); yield* go('lamp'); stop(); } }
  function* glass() { start('glass'); for (let i = 0; i < 8; i++) if (L.panes[i] > .05) yield* act('pane.' + i); stop(); say('glass wiped'); }
  function* bulb() { start('repairs'); yield* act('lamp.bulb'); stop(); say('bulb changed'); }
  function* fight() { start('pushes'); while (climbers.length && S.stir < 92 && (L.level >= .6 || (!L.bulbs.includes(0) && !L.fault))) { const c = climbers[0]; sys.lamp.aimAt(c.x, c.y, c.z); yield; } yield* wait(1); yield* park(); stop(); say('wall is clear'); }
  function* door() { start('passenger'); yield* go('door'); yield* wait(25); stop(); say('left him at the door'); yield* home(); }

  const v = new ctx.THREE.Vector3();
  function world(dt) { // what the other systems would do
    if (night === 3) S.weather.storm = S.clock.h > .5 && (S.clock.h < 4 || S.clock.h > 7) ? 1 : 0;
    while (ev.length && ev[0].h <= S.clock.h) { const e = ev.shift(); if (e.kind === 'ship') { const s = sys.ships.spawn({ id: e.s.id, fake: e.s.fake }); say(`ship: ${s.name}${s.fake ? ' (fake)' : ''}`); } else if (e.kind === 'body') { if (e.b.storm) sys.bodies.storm(e.b.storm, e.b.until); else { const b = sys.bodies.spawn(e.b.who ?? null, null, { away: e.b.away, tape: e.b.tape }); say(`bell: ${b.name} (${b.kind})`); } } else if (e.kind === 'push') { for (let i = 0; i < 2; i++) { const a = ctx.rng.range(-3, 3); climbers.push({ a, k: 0, beam: 0, x: 0, y: 0, z: 0, planned: true }); } say('two climbers'); } else if (e.kind === 'door') { tasks.door = true; say('a knock at the door'); } }
    const c = sys.lamp.climb; if (c.every && S.clock.running) { ghosts += dt; if (ghosts > c.every && climbers.length < 5) { ghosts = 0; climbers.push({ a: ctx.rng.range(-3, 3), k: 0, beam: 0, x: 0, y: 0, z: 0 }); leaks++; } }
    for (let i = climbers.length - 1; i >= 0; i--) { const q = climbers[i]; q.k += c.speed * dt / 21.6; if (q.k >= 1) { q.k = 1; if (!q.top) { q.top = true; atGlass++; say('one is at the glass'); } } const y = 7.2 + q.k * 22.3, r = q.k >= 1 ? 3.2 : 3.6 + 1.1 * (1 - q.k) ** 1.7; q.x = Math.sin(q.a) * r; q.z = -Math.cos(q.a) * r; q.y = y; q.beam += sys.lamp.beamHits(v.set(q.x, q.y, q.z), .5) * dt; if (q.beam >= 3) climbers.splice(i, 1); else if (q.top && c.breakGlass && (q.wait = (q.wait || 0) + dt) > 6) { climbers.splice(i, 1); broke++; say('one breaks the glass'); } }
  }
  const tasks = { door: false }; let waiting = 0, seen = new Set();
  function* think() {
    yield* park();
    for (;;) {
      const s = ship() || coming(), nb = S.bodies.find(b => (b.phase === 'ashore' || b.phase === 'washing') && !seen.has(b.id) && !b.extra);
      const late = climbers.length && climbers.some(c => c.k > .25);
      const weak = L.level < .6 && place === 'lamp';                 // mend first: fighting with a weak lamp is slower than mending it
      if (weak && L.bulbs.includes(0) && L.spare > 0) { yield* bulb(); continue; }
      if (weak && (L.fault || L.fuel < 10 || !L.gen) && (L.fault || L.cans > 0)) { start('repairs'); yield* go('shed'); if (L.fault) yield* mend(); stop(); yield* fuel(); start('repairs'); yield* go('lamp'); stop(); continue; }
      if (weak && sys.lamp.dirtLoss > .15) { yield* glass(); continue; }
      if (place === 'lamp' && S.stir > 80) { start('the deep'); yield* aim(-5, 0, -120); while (S.stir > 10 && L.level > 0) yield; stop(); continue; }
      if (place === 'lamp' && late) { yield* fight(); continue; }
      if (place === 'lamp' && L.bulbs.includes(0) && L.spare > 0 && !ship()) { yield* bulb(); continue; }
      if (place === 'lamp' && ship()) { yield* guide(ship()); continue; }
      if (nb) { // one of the night's bodies is left to the sea, as the table says
        const order = S.bodies.indexOf(nb) + 1; if (!nb.until && skip === order) { seen.add(nb.id); missed++; say(`leaving ${nb.name}`); continue; }
        seen.add(nb.id); if (coming() || ship()) { if (place === 'lamp') { while (coming() && !ship()) yield; if (ship()) yield* guide(ship()); } }
        if (nb.phase === 'lost') { say(`missed ${nb.name}`); missed++; continue; }
        yield* body(nb); if (nb.until) for (;;) { const q = S.bodies.find(b => b.until && b.phase === 'ashore'); if (!q || S.clock.h > 6.4) break; yield* body(q); }
        if (L.fuelMax - L.fuel >= 15 || L.fault) { yield* fuel(true); start('bodies'); yield* go('lamp'); stop(); } else yield* home(); continue;
      }
      if (L.fuel < 16 && L.cans > 0 && place === 'lamp' && !coming()) { start('fuel on those trips'); yield* fuel(); start('fuel on those trips'); yield* go('lamp'); stop(); continue; }
      if (L.fault && place === 'lamp' && !coming() && S.clock.h < 9.5) { start('repairs'); yield* go('shed'); yield* mend(); start('repairs'); yield* go('lamp'); stop(); continue; }
      if (tasks.door && !coming()) { tasks.door = false; yield* door(); continue; }
      if (sys.lamp.dirtLoss > .16 && place === 'lamp' && S.clock.h < 9.3) { yield* glass(); continue; }
      if (S.stir > 62 && place === 'lamp') { start('the deep'); yield* aim(-5, 0, -120); while (S.stir > 4) yield; yield* park(); stop(); continue; }
      yield;
    }
  }
  const mind = think(); let lastH = -1;
  return {
    log, busy, light, bodies, get missed() { return missed; }, get leaks() { return leaks; }, get reached() { return atGlass; }, get broke() { return broke; },
    step(dt) { world(dt); mind.next(); if (job !== 'idle') busy[job] = (busy[job] || 0) + dt; const q = Math.floor(S.clock.h * 4); if (q !== lastH) { lastH = q; light.push([S.clock.h, L.level, L.fuel]); } },
  };
}
// Play one night to 8 am. tick() must advance the game by 1/60 s.
export function playNight(g, tick, opt) { const br = makeBrain(g, opt), S = g.ctx.state, c0 = S.run.cash; let low = 1, sum = 0, n = 0; while (S.clock.h < 10) { tick(); br.step(1 / 60); const v = S.lamp.level; if (v < low) low = v; sum += v; n++; if (n > 60 * 900) break; } return { br, low, mean: sum / n, cash0: c0 }; }
