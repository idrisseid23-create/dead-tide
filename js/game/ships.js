// Ships, real and not. Owns state.ships. Also the three buoys and the fog horn's lever (its echo is the surest check).
//
// API: spawn({ id, name, fake, tells }) -> ship. With no id it takes the next one planned for tonight.   plan(night) -> SHIP_PLAN row
//      list() -> names on June's list tonight (juneList() for the book)    onList(name)    ask(ship) -> 'yes' | 'no' | 'unsure' (June, one question a night)
//      horn(from) pull the fog horn -> how many echoes will come back    marks [[x,z] x3]    target() the mark to light now, or null
//      checks(ship) -> { name, lights, echo, talk } true = it passes
// Ship: { id, name, fake, tells[], model, len, x,y,z,yaw,roll,pitch, v, phase, mark 0..3, hold 0..10, dark 0..20, lost, lit 0..1, markLit 0..1, gone, fade 1..0 }
//   phase: far -> near -> (lost) -> drift -> clear | wrecked | refused | landed
//   Real:  hold the beam on the mark ahead of her, 10 s at each of three. Arrive at an unlit mark and she gropes; 40 s of that and she drifts on to the Teeth.
//   Fake:  keep the beam off it for 20 s and it goes. Guide it past all three marks and it lands (ship:guided with ship.fake true): the Passenger follows.
// Extra events: ship:hail{ship} ship:mark{ship,i} ship:lost{ship} ship:horn{ship} buoy:bell{ship,i} ship:found{ship,i} (fog only)  horn{night} horn:echo{ship,delay,bearing} horn:none
import { REAL, FAKE, ON_LIST, SHIP_PLAN, tellsFor, ROAD, RULES } from './ships-data.js';
import { makeSpots, anchorPos } from './lamp-spots.js';
import { makeView } from './ships-view.js';
import { PLACES, LAMP_Y } from '../core/map.js';
import { PAY } from './money.js';

export default function create(ctx) {
  const S = ctx.state, bus = ctx.bus, V = ctx.THREE.Vector3, p = new V(), q = new V(); let view, next = 0, asked = false, pumped = 0;
  const lamp = () => ctx.sys.lamp, audio = () => ctx.sys.audio, earn = (n, why) => ctx.sys.money ? ctx.sys.money.earn(n, why) : (S.run.cash += n);
  const sea = (x, z) => ctx.sys.ocean?.height?.(x, z) ?? 0;
  const byId = (id, fake) => (fake ? FAKE : REAL).find(s => s.id === id) || REAL.find(s => s.id === id);
  const api = {
    RULES, marks: ROAD.marks, plan: (n) => SHIP_PLAN[n] || [], get pumped() { return pumped > 0; },
    async init() {
      const add = makeSpots(ctx).add, pump = anchorPos(ctx, 'places', ['horn.pump', 'pump'], PLACES.horn[0] - 1, PLACES.horn[2] + 1, PLACES.horn[1] - .8), lever = anchorPos(ctx, 'places', ['horn.lever', 'lever'], PLACES.horn[0] + .6, PLACES.horn[2] + 1.4, PLACES.horn[1] + .8);
      add({ id: 'horn.pump', pos: pump, label: 'Pump the air tank', hold: RULES.pump, when: () => S.run.night > 1 && pumped <= 0, use: () => { pumped = 60; audio()?.play?.('pump', { pos: pump(p) }); } });
      add({ id: 'horn.pull', pos: lever, label: 'Pull the lever', when: () => pumped > 0, use: () => { pumped = 0; api.horn(lever(p)); } });
      if (ctx.renderer) { view = makeView(ctx, api); await view.init(); }
    },
    reset() { for (const s of S.ships) view?.drop(s); S.ships.length = 0; next = 0; asked = false; pumped = 0; },
    spawn(o = {}) {
      if (!o.id && !o.name) { o = { ...(api.plan(S.run.night)[next] || { id: 'provider' }), ...o }; next++; }
      const d = byId(o.id, o.fake) || REAL[0], rng = ctx.rng, [x, z] = ROAD.from, s = {
        id: d.id, name: o.name || d.name, fake: !!o.fake, practice: !!o.practice, captain: d.captain, model: o.fake ? 'ghost' : d.model, len: d.len, tells: o.fake ? o.tells || tellsFor(S.run.night, d.id, rng) : [],
        x: x + rng.range(-20, 20), y: 0, z: z + rng.range(-25, 25), yaw: 0, roll: 0, pitch: 0, v: RULES.speed, phase: 'far', mark: 0, hold: 0, dark: 0, lost: 0, lit: 0, markLit: 0, gone: false, fade: 1, t: 0, horn: 6, talk: 12, sink: 0, bell: 3, found: -1,
      };
      s.yaw = Math.atan2(-s.x, s.z); S.ships.push(s); view?.add(s); bus.emit('ship:spawn', { ship: s }); return s;
    },
    list: () => (ON_LIST[S.run.night] || []).map(id => byId(id).name), juneList: () => api.list(), onList: (name) => api.list().includes(name),
    checks: (s) => ({ name: !s.tells.includes('name'), lights: !s.tells.includes('lights'), echo: !s.tells.includes('echo'), talk: !s.tells.includes('talk') }),
    ask(s) { if (asked) return null; asked = true; const r = !api.onList(s.name) ? 'no' : s.fake ? 'unsure' : 'yes'; ctx.sys.voice?.say?.('june.ship.' + r); return r; },
    target() { for (const s of S.ships) if ((s.phase === 'near' || s.phase === 'lost' || s.phase === 'drift') && s.mark < 3) return ROAD.marks[s.mark]; return null; },
    // Long low note. Anything solid sends it back; the delay tells you how far.
    horn(from = null) {
      const x = from?.x ?? PLACES.horn[0], z = from?.z ?? PLACES.horn[1]; let n = 0; audio()?.play?.('horn_fog', { pos: q.set(x, PLACES.horn[2] + 2, z), ref: 20 }); bus.emit('horn', { night: S.run.night });
      for (const s of S.ships) { if (s.gone) continue; const d = Math.hypot(s.x - x, s.z - z); if (d > 520) continue; if (s.tells.includes('echo')) { bus.emit('horn:none', { ship: s }); continue; } n++; echo(s, d); }
      return n;
    },
    fixed(dt) {
      if (pumped > 0) pumped -= dt;
      for (let i = S.ships.length - 1; i >= 0; i--) { const s = S.ships[i]; s.t += dt; if (s.gone) { S.ships.splice(i, 1); view?.drop(s); continue; } move(s, dt); light(s, dt); ride(s, dt); chatter(s, dt); }
    },
    update(dt) { view?.update(dt); },
    snapshot: () => ({ ships: structuredClone(S.ships), next, asked }), restore(o) { if (!o) return; api.reset(); for (const s of structuredClone(o.ships)) { S.ships.push(s); view?.add(s); } next = o.next; asked = o.asked; },
  };
  function echo(s, d) { const delay = 2 * d / RULES.sound; bus.emit('horn:echo', { ship: s, delay, bearing: Math.atan2(s.x, -s.z) }); ctx.after(delay, () => audio()?.play?.('horn_echo', { pos: q.set(s.x, 6, s.z), ref: 30 })); }

  // ---- steering: a big slow thing. Turns at 6 degrees a second, never on the spot.
  function steer(s, tx, tz, dt) { let a = Math.atan2(tx - s.x, -(tz - s.z)) - s.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); const w = .11 * dt * Math.min(1, .35 + s.v / 6); s.yaw += Math.min(w, Math.max(-w, a)); s.x += Math.sin(s.yaw) * s.v * dt; s.z -= Math.cos(s.yaw) * s.v * dt; }
  function move(s, dt) {
    let want = RULES.speed, tx, tz;
    if (s.phase === 'refused') { s.fade -= dt / 9; s.v += (1.2 - s.v) * dt * .5; s.sink += dt * .12; if (s.fade <= 0) s.gone = true; steer(s, s.x + Math.sin(s.yaw) * 50, s.z - Math.cos(s.yaw) * 50, dt); return; }
    if (s.phase === 'wrecked') { s.v = 0; s.roll += (-.42 - s.roll) * dt * .25; s.sink += dt * .09; s.fade = Math.max(0, s.fade - dt / 45); if (s.fade <= 0) s.gone = true; return; }
    if (s.phase === 'clear' || s.phase === 'landed') { tx = ROAD.out[0]; tz = ROAD.out[1]; if (Math.hypot(tx - s.x, tz - s.z) < 40 || (s.phase === 'landed' && (s.fade -= dt / 25) <= 0)) s.gone = true; }
    else if (s.phase === 'drift') { [tx, tz] = ROAD.teeth; want = RULES.drift; if (Math.hypot(tx - s.x, tz - s.z) < 14) return wreck(s); }
    else { // on the road: heading for the next mark, offset a little to seaward so she passes it
      const m = ROAD.marks[s.mark]; tx = m[0] * 1.07; tz = m[1] * 1.07; const d = Math.hypot(tx - s.x, tz - s.z);
      if (s.phase === 'far') { if (d < RULES.near) s.phase = 'near'; else tx = tz = 0; }   // out there she still points straight at the lamp: that is when you see both her side lights
      if (d < 26) want = RULES.slow;
      s.v += (want - s.v) * Math.min(1, dt * .8); if (d < 9) { s.v = Math.min(s.v, .3); bobInPlace(s, dt); grope(s, dt); return; }
    }
    s.v += (want - s.v) * Math.min(1, dt * .5); steer(s, tx, tz, dt);
  }
  const bobInPlace = (s, dt) => { const m = ROAD.marks[Math.min(2, s.mark + 1)]; let a = Math.atan2(m[0] - s.x, -(m[1] - s.z)) - s.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); s.yaw += Math.min(.03 * dt, Math.max(-.03 * dt, a)); };
  function grope(s, dt) { // at a mark nobody has lit for her
    if (s.fake) return; if (s.markLit > .2) { s.lost = Math.max(0, s.lost - dt); return; }
    if (s.lost === 0) { bus.emit('ship:lost', { ship: s }); ctx.sys.voice?.say?.(`captain.${s.captain}.lost`); } s.lost += dt; if (s.lost >= RULES.lost) s.phase = 'drift';
  }
  function light(s, dt) {
    const L = lamp(); if (!L?.beamHits || s.phase === 'clear' || s.phase === 'landed' || s.phase === 'refused' || s.phase === 'wrecked') { s.lit = s.markLit = 0; return; }
    s.lit = L.beamHits(p.set(s.x, 4, s.z), RULES.shipR); const m = ROAD.marks[s.mark]; s.markLit = L.beamHits(p.set(m[0], .5, m[1]), RULES.markR);
    if (s.phase === 'far') return;
    if (s.markLit > .2) {
      if (s.phase === 'drift') { s.phase = 'near'; s.lost = RULES.lost - 12; }   // just in time
      s.hold += dt; if (s.hold >= RULES.mark) { s.hold = 0; s.mark++; bus.emit('ship:mark', { ship: s, i: s.mark }); if (s.mark >= 3) { s.mark = 2; guided(s); return; } }
    }
    if (s.fake) { if (s.lit > .15 || s.markLit > .15) s.dark = Math.max(0, s.dark - dt * 2); else { s.dark += dt; if (s.dark >= RULES.refuse) refused(s); } }
  }
  function guided(s) {
    s.phase = s.fake ? 'landed' : 'clear';
    if (s.fake) S.run.flags.fakeHome = true; else { if (!s.practice) { S.run.shipsGuided++; earn(PAY.ship, 'ships'); } ctx.sys.voice?.say?.(`captain.${s.captain}.clear`); }
    bus.emit('ship:guided', { ship: s });
  }
  function refused(s) { s.phase = 'refused'; S.run.fakesRefused++; S.perm.fakesRefused++; earn(PAY.fake, 'fakes'); bus.emit('ship:refused', { ship: s }); if (S.perm.fakesRefused >= 5) bus.emit('achievement', { id: 'no_echo' }); }
  function wreck(s) { s.phase = 'wrecked'; audio()?.play?.('tower_groan', { pos: p.set(s.x, 3, s.z), ref: 40 }); if (!s.practice) bus.emit('ship:wrecked', { ship: s }); ctx.sys.voice?.say?.(`captain.${s.captain}.struck`); }

  // ---- riding the sea: bow, stern and sides sample the same waves as the picture
  function ride(s, dt) {
    const h = s.len * .32, w = s.len * .09, a = Math.sin(s.yaw), c = -Math.cos(s.yaw), f = sea(s.x + a * h, s.z + c * h), b = sea(s.x - a * h, s.z - c * h), l = sea(s.x + c * w, s.z - a * w), r = sea(s.x - c * w, s.z + a * w), k = Math.min(1, dt * .9);
    s.y += ((f + b) * .5 - s.y) * k; s.pitch += (Math.atan2(f - b, h * 2) - s.pitch) * k; if (s.phase !== 'wrecked') s.roll += (Math.atan2(l - r, w * 2) * .7 + Math.sin(s.t * .7 + s.len) * .02 - s.roll) * k;
  }
  // ---- what you hear of them
  function chatter(s, dt) {
    if (s.phase !== 'near' && s.phase !== 'lost') return;
    if (!s.hailed) { s.hailed = true; bus.emit('ship:hail', { ship: s }); ctx.sys.voice?.say?.(s.fake ? 'fake.hail.' + s.id : `ship.${s.id}.hail`); }
    s.horn -= dt; if (s.horn <= 0) { // her own horn. A real hull answers itself off the rock, a second later
      s.horn = 26 + ctx.rng() * 8; const dull = s.tells.includes('echo'); audio()?.play?.(dull ? 'horn_wrong' : 'horn_ship', { pos: p.set(s.x, 8, s.z), ref: 26 }); bus.emit('ship:horn', { ship: s });
      if (!dull) { const d = Math.hypot(s.x, s.z); ctx.after(d / RULES.sound * 2, () => audio()?.play?.('horn_echo', { pos: q.set(0, LAMP_Y * .5, 0), gain: .35, ref: 20 })); }
    }
    // in fog the mark ahead of her tolls, so it can be found by ear; when the beam lands on it she answers, once a mark
    if (S.weather.fog > .3) {
      const m = ROAD.marks[s.mark]; s.bell -= dt; if (s.bell <= 0) { s.bell = 4.4 + Math.sin(s.t * 1.7) * 1.5; audio()?.play?.('bell_far', { pos: p.set(m[0], 3, m[1]), gain: .8, rate: .84, ref: 34 }); bus.emit('buoy:bell', { ship: s, i: s.mark }); }
      if (s.markLit > .2 && s.found !== s.mark) { s.found = s.mark; audio()?.play?.(s.tells.includes('echo') ? 'horn_wrong' : 'horn_ship', { pos: p.set(s.x, 8, s.z), gain: .6, rate: 1.06, ref: 26 }); bus.emit('ship:found', { ship: s, i: s.mark }); }
    }
    s.talk -= dt; if (s.talk <= 0) { s.talk = 24 + ctx.rng() * 10; const odd = s.fake && s.tells.includes('talk'); ctx.sys.voice?.say?.(s.fake ? (odd ? (S.run.night === 2 && s.mark === 0 && s.dark < 6 ? 'fake.n2.off' : 'fake.' + ctx.rng.int(1, 6)) : `captain.b.grumpy${ctx.rng.int(1, 6)}`) : `captain.${s.captain}.grumpy${ctx.rng.int(1, 6)}`); bus.emit('ship:talk', { ship: s, odd }); }
  }
  return api;
}
