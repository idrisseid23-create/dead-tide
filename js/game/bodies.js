// The drowned of the Marigold: who washes up, what they really are, the checks, the drag, the names. Owns state.bodies.
//
// API: spawn(who, kind, opts) -> body. who: 1..41, 'maud'|'joss', or null to draw one by the rules. opts { z, storm:k, until:h, away, tape, extra, calm }
//      storm(n, until) the Night 3 line        check(b, 'eyes'|'mirror'|'pulse') -> word   roll(b) tag(b) drag(b) letGo() carry(b) strike(b) answer(b)
//      current nearest body in reach           dragged the one in hand (or null)            headOf(out) where its head is
//      sheet('clean'|'dirty'|'reflection')   holdTag()   humanOf(b) -> Human or null (null when nothing is drawn or he is far off)
//      house (see bodies-house.js): count(n), lift, riseAll, dawn                            name(n, how) a person is called in: Book, run list, achievements
//      fillBunks() the six in the wreck (done by itself on Night 4)                          unnamed() how many still climb on Night 5: 38 less those laid to rest
//      plan(night) BODY_PLAN row, line(n) 'Joss Tarrant, deckhand. Yellow button in his fist.'
// Body: { id, who, name, kind, model, x,y,z,yaw (feet to head), phase, bell, until, rolled, touched, eyes, mirror, pulse, tagged, slab, quiet, held, sign, extra, tape }
//      unwear(id, e) a Hermit drops the man it was wearing at e -> body     lost = bodies-lost.js: where the ones you missed are standing
//   phase: washing -> ashore -> open -> drag -> slab -> logged, or lost (then open again if you find him), worn by a Hermit, carried, saved, died, bunk, named
// Extra events: bell{left,first} tolls faster as the 90 s run out   body:roll/tag/drag/drop/stored{body}  body:sign{body,sign}  body:grab{body}  body:quiet{body}
//   body:hermit{body, angry} angry: it got up wearing him, else it dropped him and ran  body:dropped{body}  body:found{body}  survivor:truth{n}  body:answered{body}  body:saved/died{body}  body:lost{body,hide} hide = a PLACES name  name{n,how}  tape:found{n}
// 'late' and 'whisperer' show exactly the same words as a real dead man for eyes, on purpose: a Late One gives no sign, ever.
import { PEOPLE, person, DRAWABLE, TANGLE, KINDS, WORDS, MIX, BODY_PLAN } from './bodies-data.js';
import { makeHouse } from './bodies-house.js';
import { makeJobs } from './bodies-jobs.js';
import { makeView } from './bodies-view.js';
import { makeLook } from './bodies-look.js';
import { makeLost } from './bodies-lost.js';
import { setCarry, note } from './lamp-spots.js';
import { coast, groundHeight } from '../world/ground.js';
import { TOP } from '../core/map.js';
import { PAY } from './money.js';
export const TIMES = { bell: 90, check: 3, wash: 7, reach: 2.3, air: 60, beam: { grabber: 1.5, hermit: 3 }, drag: 1.5 };
const HIDES = ['cottage', 'graves', 'shed', 'dockHead', 'horn', 'mast'];

export default function create(ctx) {
  const S = ctx.state, bus = ctx.bus, P = S.player, v = new ctx.THREE.Vector3(); let nextId = 1, house, view, look = null, lost, cur = null, toll = 0, grooveX = 0, grooveZ = 0;
  const run = () => S.run, used = () => run().used || (run().used = []);
  const say = (id, b) => ctx.sys.voice?.say?.(id, { pos: v.set(b.x, b.y + .3, b.z) }), snd = (n, b, o) => ctx.sys.audio?.play?.(n, { pos: v.set(b.x, b.y + .3, b.z), ...o });
  const ground = (x, z) => house && house.inHouse(x, z, .2) ? 1.82 : ctx.sys.sand?.inSand?.(x, z) ? ctx.sys.sand.height(x, z) : groundHeight(x, z);
  // where on the beach, d metres above the mean water line, at this z
  function shoreX(z, d) { let a = 30, b = 52; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (coast(m, z) > d) a = m; else b = m; } return (a + b) / 2; }

  const api = {
    people: PEOPLE, TIMES, KINDS, plan: (n) => BODY_PLAN[n] || [], get current() { return cur; }, get dragged() { const a = S.bodies; for (let i = 0; i < a.length; i++) if (a[i].phase === 'drag') return a[i]; return null; },
    byId(id) { const a = S.bodies; for (let i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; },
    humanOf: (b) => view?.humanOf(b) ?? null, get look() { return look; },
    sheet(what) { view?.sheets(what); }, holdTag() { view?.holdTag(); },   // small changes in the boathouse while you are away (scares 11, 18, 31)
    line: (n) => { const p = person(n); return p ? `${p.name}, ${p.role}. ${p.detail}` : 'Nobody.'; },
    get house() { return house; }, get lost() { return lost; }, count: (n) => house.count(n),
    headOf(out) { return cur ? out.set(cur.x + Math.sin(cur.yaw) * .72, cur.y + .2, cur.z - Math.cos(cur.yaw) * .72) : null; },
    async init() { house = makeHouse(ctx, api); lost = makeLost(ctx, api); makeJobs(ctx, api, house); if (ctx.renderer) { view = makeView(ctx, api, house); await view.init(); look = makeLook(ctx, view); } api.reset(); },
    reset() { look?.reset(); for (const b of S.bodies) view?.drop(b); S.bodies.length = 0; cur = null; toll = 0; house?.reset(); lost?.reset(); if (!run().hidden.length) api.hide(); if (run().night === 4) api.fillBunks(); if (P.carry === 'body' || P.carry === 'survivor') setCarry(ctx, null); },

    // ---- who is not so dead. Decided once, at the start of a run.
    hide() {
      const r = ctx.rng, h = run().hidden; h.length = 0;
      h.push({ night: 2, i: 1, kind: 'grabber' });                                 // Night 2's second body, always
      h.push({ night: 3, i: r.int(0, 10), kind: r.pick(MIX) });                    // one of the eleven
      h.push({ night: 4, i: r.pick([0, 2, 3]), kind: r.chance(.5) ? 'survivor' : r.pick(MIX) }); // not the one you miss while rowing
    },
    kindFor(i) { for (const h of run().hidden) if (h.night === run().night && h.i === i) return h.kind; return 'dead'; },
    draw() { // 70% of the time someone not in the Book yet
      const free = DRAWABLE.filter(n => !used().includes(n)), fresh = free.filter(n => !S.perm.book.includes(n)), old = free.filter(n => S.perm.book.includes(n));
      const from = fresh.length && (!old.length || ctx.rng.chance(.7)) ? fresh : old.length ? old : free; return from.length ? ctx.rng.pick(from) : 0;
    },

    spawn(who, kind, o = {}) {
      let n = 0; for (const b of S.bodies) if (!b.extra && b.phase !== 'bunk' && b.phase !== 'named') n++;
      if (typeof who === 'string') who = PEOPLE.find(p => p.model === who)?.n; kind = kind || (o.extra ? 'dead' : api.kindFor(n));
      who = kind === 'survivor' ? 0 : who || api.draw(); if (who && !used().includes(who)) used().push(who); // a survivor is not one of the forty-one
      const p = person(who), z = o.z ?? (o.storm !== undefined ? 1.5 + o.storm * 2.1 : 12 + ctx.rng.range(-7, 7)), joss = who === 13;
      const x = shoreX(z, joss ? .9 : o.storm !== undefined ? 2.4 : ctx.rng.range(1.5, 2.9)), b = {
        id: nextId++, who, name: p?.name ?? 'Nobody you know', model: p?.model ?? 'sailor4', kind, x: x + 7, y: 0, z, x1: x, yaw: joss ? -Math.PI / 2 : o.storm !== undefined ? -Math.PI / 2 : ctx.rng.range(-2.4, -.7), phase: 'washing', t: 0, bell: TIMES.bell, until: o.until ?? 0, calm: !!o.calm || o.storm !== undefined,
        rolled: false, touched: false, eyes: null, mirror: null, pulse: null, tagged: false, slab: -1, quiet: false, held: 0, sign: false, signT: 0, beam: 0, air: 0, left: 0, extra: !!o.extra, away: !!o.away, tape: o.tape || 0, face: who === 12 ? 'up' : 'down', looked: 0, ask: 0 };
      if (joss || who === 12) b.rolled = false;
      S.bodies.push(b); view?.add(b); bus.emit('body:spawn', { body: b }); return b;
    },
    storm(n = 10, until = 7) { for (let i = 0; i < n; i++) api.spawn(null, null, { storm: i, until }); },
    fillBunks() { for (let i = 0; i < 6; i++) { const who = api.draw(); if (!who) return; used().push(who); const p = person(who); v.set(99 + (i % 3) * 2.1 - 2, 2.4 + (i > 2 ? 1 : 0), 99); ctx.sys.wreck?.anchor?.('bunk.' + i, v); S.bodies.push({ id: nextId++, who, name: p.name, model: p.model, kind: 'dead', x: v.x, y: v.y, z: v.z, yaw: 0, phase: 'bunk', bunk: i, tagged: false, t: 0, bell: 0 }); } },
    unnamed() { let n = 38; for (const k of run().laid) if (k !== 1 && k !== 4 && k !== 27) n--; return n; },

    // ---- hands on
    touch(b) { if (b.touched) return; b.touched = true; if (b.phase === 'ashore' || b.phase === 'washing') { b.x = b.x1; b.phase = 'open'; } bus.emit('body:touch', { body: b }); },
    roll(b) { api.touch(b); b.rolled = true; b.face = 'up'; snd('body_roll', b); view?.pose(b); bus.emit('body:roll', { body: b }); note(ctx, b.who ? person(b.who).detail : 'Nobody you know. His clothes are new.'); },
    check(b, what) {
      if (!b.rolled || !KINDS[b.kind]) return null; const r = b[what] = KINDS[b.kind][what]; note(ctx, WORDS[what][r]); bus.emit('body:check', { body: b, what, result: r });
      const done = (b.eyes ? 1 : 0) + (b.mirror ? 1 : 0) + (b.pulse ? 1 : 0);
      if (b.kind === 'whisperer' && done === 2 && !b.sign) { sign(b); b.ask = 9; say(b.model === 'maud' ? 'whisperer.keeper.f' : 'whisperer.keeper', b); }
      if (b.kind === 'survivor' && done === 3 && !b.sign) { sign(b); say('survivor.cough', b); }
      if (b.kind === 'grabber' && !b.quiet && done === 3) grab(b);          // the third time you reach for him, he reaches first
      return r;
    },
    tag(b) { if (!b.rolled || b.tagged) return; if (b.kind === 'grabber' && !b.quiet) return grab(b); if (b.kind === 'hermit') return hermit(b, true); b.tagged = true; ctx.sys.audio?.play?.('pen'); note(ctx, 'A blank tag. It wants a name.'); bus.emit('body:tag', { body: b }); },
    drag(b) {
      if (api.dragged || P.carry || b.held) return; if (b.kind === 'grabber' && !b.quiet) return grab(b); if (b.kind === 'hermit') return hermit(b, true);
      b.phase = 'drag'; setCarry(ctx, 'body'); grooveX = b.x; grooveZ = b.z; view?.pose(b); bus.emit('body:drag', { body: b });
    },
    letGo() { const b = api.dragged; if (!b) return; b.phase = 'open'; b.left = 0; setCarry(ctx, null); view?.pose(b); bus.emit('body:drop', { body: b }); },
    carry(b) { if (b.kind !== 'survivor' || P.carry) return; b.phase = 'carried'; b.air = TIMES.air; setCarry(ctx, 'survivor'); say('survivor.carry', b); view?.pose(b); bus.emit('body:carry', { body: b }); },
    toStove() { const b = S.bodies.find(q => q.phase === 'carried'); if (!b) return; b.phase = 'saved'; setCarry(ctx, null); run().flags.survivor = true; earn(PAY.survivor, 'survivor'); b.x = -1.28; b.y = TOP; b.z = -2.2; b.yaw = Math.atan2(-2.4 - b.x, 1.6 + b.z); say('survivor.stove', b); view?.pose(b); bus.emit('body:saved', { body: b }); bus.emit('achievement', { id: 'still_warm' });
      const n = ctx.rng.int(1, 3), night = run().night, still = () => b.phase === 'saved' && run().night === night; ctx.after(14, () => { if (still()) say('survivor.thanks', b); });   // and one true thing about the fifth night, when he has got warm
      ctx.after(32, () => { if (!still()) return; say('survivor.truth.' + n, b); run().flags.truth = n; (run().log ||= []).push(['“She isn’t lost. She knows exactly where you are.”', '“The ones you’ve laid out don’t climb.”', '“He’ll not break your door if you open it. He always asks first.”'][n - 1]); bus.emit('survivor:truth', { n }); }); },
    unwear(id, e) { const b = api.byId(id); if (!b || b.phase !== 'worn') return null; b.phase = 'open'; b.x = e.x; b.z = e.z; b.y = ground(b.x, b.z); b.yaw = e.yaw ?? b.yaw; b.dropped = ctx.time.now; b.left = 0; b.face = 'up'; b.rolled = true; snd('body_drop', b); view?.pose(b); bus.emit('body:dropped', { body: b }); return b; },
    strike(b) { // a blow to the wrist. Right for a Grabber, useless on the dead, and a shame on the living.
      snd('hit_wet', b); bus.emit('body:struck', { body: b });
      if (b.kind === 'grabber') quiet(b); else if (b.kind === 'hermit') hermit(b, true); else if (b.kind === 'survivor' && b.phase !== 'died') { b.phase = 'died'; run().flags.struck = true; run().cash = Math.max(0, run().cash - 100); bus.emit('body:died', { body: b }); }
    },
    answer(b) { if (b.kind !== 'whisperer' || b.ask <= 0) return; b.ask = 0; bus.emit('body:answered', { body: b }); lose(b, 'answered'); },

    // A person is called in, from the boathouse, a bunk, the Tangle, June, Annie, Crowe or the ring.
    name(n, how) {
      const r = run(), book = S.perm.book, p = person(n); if (!p) return false; const first = !book.includes(n);
      if (!r.laid.includes(n)) r.laid.push(n); if (!r.named.includes(n)) r.named.push(n); if (first) { book.push(n); ctx.save?.savePerm?.(); }
      bus.emit('name', { n, how, first }); const a = (id) => bus.emit('achievement', { id });
      if (n === 13) a('he_could_swim'); if (n === 25) { a('brother'); r.flags.hugh = true; r.flags.halfPrice = r.night; } if (n === 41) a('forty_and_one'); if (r.named.includes(35) && r.named.includes(36)) a('wrong_tags');
      if (book.length >= 20) a('halfway_down'); if (book.length >= 41) a('the_whole_ship'); return true;
    },

    fixed(dt) {
      const B = S.bodies, clock = S.clock.running; cur = null; let best = TIMES.reach * TIMES.reach, waiting = Infinity;
      lost.fixed(dt); for (let i = 0; i < B.length; i++) {
        const b = B[i];
        if (b.phase === 'washing') wash(b, dt); else if (b.phase === 'ashore') { if (!b.calm && clock && !(S.input.use && dist(b) < TIMES.reach)) { b.bell -= dt; if (b.bell < waiting) waiting = b.bell; if (b.bell <= 0) lose(b, 'sea'); } }
        else if (b.phase === 'open') open(b, dt); else if (b.phase === 'drag') pull(b, dt);
        else if (b.phase === 'carried') { b.x = P.x; b.y = P.y; b.z = P.z; b.air -= dt; if (b.air <= 0) { b.phase = 'died'; setCarry(ctx, null); note(ctx, 'He has stopped shaking.'); bus.emit('body:died', { body: b }); } }
        if (b.until && clock && S.clock.h >= b.until && (b.phase === 'ashore' || b.phase === 'open')) lose(b, 'storm');
        if (b.phase === 'ashore' || b.phase === 'open' || b.phase === 'bunk') { const d = (b.x - P.x) ** 2 + (b.z - P.z) ** 2; if (d < best && Math.abs(b.y - P.y) < 2.5) { best = d; cur = b; } }
      }
      if (waiting < Infinity) { toll -= dt; if (toll <= 0) { toll = 2.2 + waiting * .075; bus.emit('bell', { left: waiting, first: false }); } }
      if (S.input.firePressed && cur && cur.phase === 'open' && Math.sin(P.yaw) * (cur.x - P.x) - Math.cos(P.yaw) * (cur.z - P.z) > 0 && P.pitch < -.3) api.strike(cur);
      house.fixed(dt);
    },
    update(dt) { view?.update(dt); look?.update(dt); lost?.update(dt); },
    snapshot: () => ({ nextId, bodies: structuredClone(S.bodies), morgue: { ...S.morgue } }),
    restore(o) { if (!o) return; for (const b of S.bodies) view?.drop(b); S.bodies.length = 0; for (const b of structuredClone(o.bodies)) { S.bodies.push(b); if (b.phase !== 'slab' && b.phase !== 'logged' && b.phase !== 'lost') view?.add(b); } nextId = o.nextId; Object.assign(S.morgue, o.morgue); },
  };
  const dist = (b) => Math.hypot(b.x - P.x, b.z - P.z), earn = (n, why) => ctx.sys.money ? ctx.sys.money.earn(n, why) : (run().cash += n);
  function sign(b) { b.sign = true; const s = KINDS[b.kind].sign; note(ctx, WORDS.sign[s]); view?.sign(b, s); bus.emit('body:sign', { body: b, sign: s }); }
  function grab(b) { if (b.held || b.quiet) return; b.held = 8; snd('sting_grab', b, { bus: 'scare' }); ctx.sys.enemies?.spawn?.('grabber', { x: b.x, y: b.y, z: b.z, body: b.id }); bus.emit('body:grab', { body: b }); }
  function quiet(b) { if (b.quiet) return; b.quiet = true; b.held = 0; bus.emit('body:quiet', { body: b }); }        // he lets go and lies still: now he can be laid to rest
  function hermit(b, angry) { // touched, it gets up with him on. In the light it lets him go and runs
    if (b.phase === 'drag') api.letGo(); b.kind = 'dead'; b.quiet = true; snd('body_drop', b); const e = ctx.sys.enemies?.spawn?.('hermit', { x: b.x, y: b.y, z: b.z, yaw: b.yaw, flee: !angry, bare: !angry, body: b.id }); if (angry && e) b.phase = 'worn'; else view?.pose(b); bus.emit('body:hermit', { body: b, angry });
  }
  // The sea brings them in over a few seconds, sliding up with the wash.
  function wash(b, dt) {
    b.t += dt; const k = Math.min(1, b.t / TIMES.wash), e = k * k * (3 - 2 * k), s = Math.sin(k * 9) * .5 * (1 - k); b.x = b.x1 + 7 * (1 - e) + s; b.y = Math.max(ground(b.x, b.z), (ctx.sys.ocean?.height?.(b.x, b.z) ?? 0) - .15);
    if (k >= 1) { b.x = b.x1; b.y = ground(b.x, b.z); b.phase = 'ashore'; ctx.sys.sand?.press?.(b.x, b.z, b.yaw, 'body', .05); snd('body_drop', b, { gain: .5 }); if (!b.calm) { toll = 4; bus.emit('bell', { left: b.bell, first: true }); } }
  }
  function open(b, dt) { // rolled or touched, lying there
    if (b.held > 0) { b.held -= dt; if (b.held <= 0) quiet(b); }
    if ((b.kind === 'grabber' && !b.quiet) || b.kind === 'hermit') { const p = ctx.sys.lamp?.beamHits?.(v.set(b.x, b.y + .3, b.z), .8) ?? 0; b.beam = p > 0 ? b.beam + p * dt : Math.max(0, b.beam - dt * .5); if (b.beam >= TIMES.beam[b.kind]) b.kind === 'hermit' ? hermit(b, false) : quiet(b); }
    if (b.ask > 0) b.ask -= dt;
    const d = dist(b);
    if (b.rolled && !b.sign && d < 4) { // the giveaways you have to watch for
      b.signT += dt; const away = Math.sin(P.yaw) * (b.x - P.x) - Math.cos(P.yaw) * (b.z - P.z) < 0; if (away) b.looked += dt;
      if (b.kind === 'grabber' && !b.quiet && (b.looked > .6 || b.signT > 8)) sign(b); else if (b.kind === 'hermit' && b.signT > 5) sign(b); else if (b.kind === 'survivor' && b.signT > 12) { sign(b); say('survivor.cough', b); }
    }
    if (d > 10 && !b.until) { b.left += dt; if (b.left > TIMES.bell) lose(b, 'left'); } else b.left = 0;  // start it, leave it, lose it
  }
  // A body on a short rope: the collar follows your hand, the heels plough the sand.
  function pull(b, dt) {
    const hx = P.x - Math.sin(P.yaw) * .1, hz = P.z + Math.cos(P.yaw) * .1, dx = hx - b.x, dz = hz - b.z, d = Math.hypot(dx, dz) || 1, L = 1.25;
    if (d > L) { const go = Math.min(d - L, 3 * dt); b.x += dx / d * go; b.z += dz / d * go; if (d - L > 2.5) { b.x += dx / d * (d - L - 2.5); b.z += dz / d * (d - L - 2.5); } }   // never stretches
    b.yaw = Math.atan2(dx, -dz); const y = ground(b.x, b.z); b.y += (y - b.y) * Math.min(1, dt * 12);
    const g = Math.hypot(b.x - grooveX, b.z - grooveZ); if (g > .3) { ctx.sys.sand?.groove?.(grooveX, grooveZ, b.x, b.z, .42, .05); grooveX = b.x; grooveZ = b.z; }
    if (S.morgue.locked && house.inHouse(P.x, P.z, 1.2)) house.unlock();                     // your shoulder opens the door, the key is on your belt
  }
  function lose(b, why) { const was = b.phase; if (was === 'drag') api.letGo(); b.phase = 'lost'; if (b.who && !run().lost.includes(b.who)) run().lost.push(b.who); let hide = ctx.rng.pick(lost.free(HIDES).length ? lost.free(HIDES) : HIDES); if (run().flags.photoPlace) { hide = run().flags.photoPlace; run().flags.photoPlace = null; } if (why === 'storm') hide = null; b.hide = null; if (hide) lost.place(b, hide); view?.lose(b); bus.emit('body:lost', { body: b, why, hide }); }

  bus.on('enemy:gone', ({ e }) => { if (e.type === 'hermit' && e.o.body) api.unwear(e.o.body, e); });
  // one of yours walked out of the boathouse: he has not gone far
  bus.on('body:lost', ({ body, from, hide }) => { if (from === 'boathouse' && body?.phase === 'logged') { body.phase = 'lost'; body.tagged = false; lost.place(body, hide); } });
  // a Late One nobody tied down spends the next night indoors, in a bed
  bus.on('night:start', ({ n }) => { const who = run().flags.lateOut; if (!who) return; ctx.after(3, () => { if (run().night !== n || S.mode !== 'night' || S.clock.h > 3 || !run().flags.lateOut) return; run().flags.lateOut = null; ctx.sys.enemies?.spawn?.('climber', { late: who, model: person(who)?.model ?? 'sailor4', skin: 'dead' }); bus.emit('late:in', { who }); }); });
  // a wrecked ship gives the sea one more
  bus.on('ship:wrecked', () => { ctx.after(70, () => api.spawn(null, ctx.state.run.night > 1 && ctx.rng.chance(.35) ? ctx.rng.pick(MIX) : 'dead', { extra: true })); });
  bus.on('dawn:start', () => { let h = 0; for (const b of S.bodies) if (b.kind === 'hermit' && b.phase === 'lost') h++; for (const b of S.bodies) if (b.phase === 'named') earn(PAY.body, 'bodies'); let six = 0; for (const b of S.bodies) if (b.until && b.phase === 'logged') six++; if (six >= 6) bus.emit('achievement', { id: 'six_of_ten' }); house.dawn(h); });
  return api;
}
export { TANGLE };
