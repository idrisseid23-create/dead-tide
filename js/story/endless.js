// Endless Mode, the Long Watch, and everything that hangs on the date: the daily tide, the weekly name, the ninth of November.
// Nights of nine minutes that do not stop. Two weather cards and one trouble card a night, Crowe every fifth, the eye every tenth, one link less on the cellar chain each time.
// It plays through story/night.js: while the Long Watch is on, the script of Night 2 (or Night 5 for the eye) is lent this file's events, and given back after.
// API: open -> bool (an ending has been seen)   start({ seed })   resume()   startDaily()   leave()   best {nights,names}   saved -> {n,names}|null
//      on, n, tonight (the plan, see endless-plan.js), links, hand() -> [{id,name,text}], score()   day -> dayOf(today)   weekly -> number, weeklyPage(n) -> {name,text}|null
// Events: endless:night{n,plan} endless:over{nights,names,best,daily} weekly:page{n} marigold:crossing{on}
import night2 from './night2.js'; import night5 from './night5.js'; import { dawn } from './dawn.js'; import { bell, annie, caller, PASSENGER } from './beats.js';
import { freshRun } from '../core/state.js'; import { TOP, ROOMS } from '../core/map.js'; import { plan, dayOf, today, CARD, cardText } from './endless-plan.js'; import { PAGE } from './weekly-pages.js'; import { makeCards } from './endless-cards.js'; import { makeCrossing } from './ninth.js';
const WORDS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'];
export const NIGHT_S = 540, wordFor = (n) => WORDS[n] || String(n); const RATE = 1 / 72, LAMP_Y = ROOMS.find(r => r.id === 'lamp').y;
const lent = new Map();      // what was borrowed: kept with the module, as the scripts are
export default function create(ctx) {
  const S = ctx.state, bus = ctx.bus; let N = null, tonight = null, wrapped = false; const D = dayOf(today()), cards = makeCards(ctx, () => api.on ? tonight : null), crossing = makeCrossing(ctx, D);
  const run = () => S.run, E = () => S.run.endless;
  const api = {
    get on() { return !!E() && !E().over && (S.mode === 'night' || S.mode === 'dawn'); }, get open() { return Object.keys(S.perm.endings || {}).length > 0; }, get n() { return E()?.n || 0; }, get tonight() { return tonight; }, get links() { return E() ? tonight?.links ?? 28 : 28; }, day: D, get weekly() { return D.weekly; },
    get best() { return S.perm.endless || null; }, get saved() { const v = ctx.save.peekRun?.('long'); return v?.run?.endless ? { n: v.run.endless.n, names: v.run.named?.length || 0 } : null; },
    hand: (p = tonight) => p ? [...p.weather, p.trouble, ...(p.rule ? [p.rule] : [])].map(id => ({ id, name: CARD[id].name, text: cardText(id, p), kind: p.rule === id ? 'rule' : p.trouble === id ? 'trouble' : 'weather' })) : [],
    word: wordFor, ruleName: (id) => CARD[id]?.name || '', dayHand: () => api.hand(plan(D.seed, 1, D.rule)),
    weeklyPage: (n) => PAGE[n] && (S.perm.weekly || []).includes(n) ? { name: PAGE[n][0], text: PAGE[n][1] } : null, score: () => ({ nights: E()?.done || 0, names: run().named.length }),
    start({ seed } = {}) { if (!api.open) return false; api.leave(); ctx.save.use?.('long'); fresh(seed ?? (ctx.flags.seed || ctx.rng() * 4294967295), null); ctx.save.saveRun({ night: 2, h: 0 }); night(1); return true; },
    resume() { api.leave(); ctx.save.use?.('long'); if (!ctx.save.loadRun() || !E()) { ctx.save.use?.('run'); return false; } ctx.rng.seed(run().seed); night(E().n); return true; },
    startDaily() { api.leave(); ctx.save.use?.('daily'); fresh(D.seed, D); night(1); return true; },
    leave() { give(); tonight = null; S.clock.rate = RATE; ctx.save.use?.('run'); cards.off(); },
    init() {
      N = ctx.sys.night; if (!N) return; for (const k of ['toTitle', 'newRun', 'continueRun']) { const f = N[k]; if (f) N[k] = (...a) => { api.leave(); return f.apply(N, a); }; } const begin = N.start; N.start = (...a) => { if (!E()) give(); return begin.apply(N, a); };      // a night of the main run always has its own script
      const three = N.endingThree; N.endingThree = () => api.on ? N.lost('') : three?.();
      const B = ctx.sys.bodies; if (B?.draw && !wrapped) { wrapped = true; const draw = B.draw; B.draw = () => { const w = run().weekly; if (w && !(run().used || used()).includes(w)) return w; return draw(); }; }
      cards.init(); crossing.init();
    },
    reset() { chain(); cards.reset(); crossing.reset(); }, fixed(dt) { crossing.fixed(dt); if (api.on) cards.fixed(dt); }, update(dt) { crossing.update(dt); },
  };
  const used = () => S.bodies.map(b => b.who).concat(run().stored.map(q => q.n), run().lost.map(q => q?.n ?? q), run().named);
  function fresh(seed, day) { seed = seed >>> 0 || 1; S.run = freshRun(seed); run().endless = { n: 1, done: 0, cards: [], daily: day ? day.key : null, rule: day ? day.rule : null }; ctx.rng.seed(seed); bus.emit('run:new', { seed }); }
  function give() { for (const [o, was] of lent) { for (const k in o) delete o[k]; Object.assign(o, was); } lent.clear(); }
  function lend(o, def) { give(); lent.set(o, { ...o }); for (const k in o) delete o[k]; Object.assign(o, def); }
  // ---- one night
  function night(n) {
    const e = E(); e.n = n; tonight = plan(run().seed, n, e.rule); const p = tonight; e.cards[n - 1] = [...p.weather, p.trouble]; lend(p.base === 5 ? night5 : night2, script(p));
    N.start(p.base); S.clock.rate = 10 / NIGHT_S; ctx.sys.ui?.card?.(e.daily ? 'The Daily Tide' : 'Night ' + wordFor(n), e.daily ? CARD[e.rule].name : n % 10 === 0 ? 'The eye opens' : n % 5 === 0 ? 'Crowe comes for the door' : 'The Long Watch', 5); bus.emit('endless:night', { n, plan: p });
  }
  const V3 = (x, y, z) => new ctx.THREE.Vector3(x, y, z);
  function script(p) {
    const ev = [], add = (h, id, run) => ev.push({ h, id, run }), sh = () => ctx.sys.ships;
    p.ships.forEach((s, i) => add(s.h, 'ship' + i, function* () { const q = sh()?.spawn?.({ id: s.id, name: s.name, fake: s.fake, tells: s.fake ? s.tells : undefined }); if (!q || !s.fake) return; yield () => q.gone || q.phase === 'landed' || q.phase === 'refused'; yield 2; yield api_.say(q.phase === 'landed' ? 'june.sys.fakein' : 'june.sys.refused'); if (q.phase === 'landed') yield* api_.push(3); }));
    p.bells.forEach((b, i) => add(b.h, 'bell' + i, function* () { if (b.two) ctx.after(1.2, () => ctx.sys.bodies?.spawn?.(b.and || null, 'dead', b.z ? { z: b.z + 3 } : {})); yield* bell(api_, b.who, b.kind, { opts: b.z ? { z: b.z } : {}, line: 'june.sys.bell' + (1 + (i + p.n) % 3) }); }));
    p.pushes.forEach((q, i) => add(q.h, 'push' + i, function* () { yield* api_.push(q.n, { bloated: q.bloated }); }));
    if (p.visitor) add(p.visitor, 'visitor', function* () { const r = yield* caller(api_, { who: 'passenger', lines: PASSENGER(p.weather.includes('storm') || p.n % 2 > 0) }); bus.emit('achievement', { id: r.out === 'away' ? 'we_dont_want_any' : r.out === 'in' ? 'good_evening' : '' }); });
    if (p.annie) add(p.annie, 'annie', function* () { const P = S.player; yield () => P.room === 'outside' || S.clock.h > p.annie + 1.4; if (P.room === 'outside') yield* annie(api_, { x: .9, y: TOP, z: 7.4, yaw: Math.PI, pose: 'sit_edge', line: null, near: 5, until: 40, hum: true }); });
    if (p.crowe) add(p.crowe, 'crowe', () => captain()); if (p.eye) add(p.eye, 'eye', () => eye());
    return { title: api.hand(p).map(c => c.name).join('. ') + '.', weather: p.sky, checkpoint: 99, events: ev.sort((a, b) => a.h - b.h), before(a) { api_ = a; ctx.rng.seed((run().seed ^ p.n * 7919) >>> 0); }, setup() { const f = run().flags; f.soup = f.asked = f.atDoor = false; f.passenger = true; cards.on(p); chain(); if (p.links < 28) run().log = [...(run().log || []), `Counted the chain on the cellar door. ${p.links} links.`]; }, dawn: () => over_(p) };
  }
  let api_ = null;
  // He asks once. Then he comes up. What he wants is the lamp, and the lamp is what stops him
  function* captain() {
    const D_ = S.door, mouth = V3(0, TOP + 2.35, 5.6), X = ctx.sys.enemies, was = D_.barred, e = X?.spawn?.('crowe', {}); for (let i = 0; i < 3; i++) { api_.sound('knock_door', { pos: V3(0, TOP + 1.8, 4.2), gain: 1.3, rate: .72 }); if (!i) api_.caption('three knocks at the front door. Slow. Polite'); yield 2.1; } yield 6;
    if (D_.open > .5 || was && !D_.barred && tonight.trouble !== 'doors') return N.lost('');      // you lifted the bar for him, without the names
    yield api_.say('crowe.break', { pos: mouth }); if (e) X.go(e, 'break'); yield () => !e || e.gone || e.state === 'lamp' || e.beaten; if (e && e.state === 'lamp') yield api_.say('crowe.lamp', { pos: V3(e.x, e.y + 2, e.z) });
  }
  // The tenth. It opens, to the north, and it looks at the only light there is
  function* eye() {
    const W = ctx.sys.north; ctx.sys.audio?.hush?.(4); api_.sound('tower_groan', { gain: 1.2, rate: .5 }); api_.caption('the horizon opens, to the north'); bus.emit('endless:eye', { n: tonight.n }); for (let t = 0; t < 14; t += 1 / 30) { if (W) { W.open = .42 * Math.min(1, t / 9); W.bend = Math.min(.55, t / 20); } yield 1 / 30; }
    while (S.clock.h < 9.6) { if (S.lamp.level > 0 && (ctx.sys.lamp?.beamOnDeep?.() ?? 0) < .2) ctx.sys.stir?.add?.(.5); yield 1; } for (let t = 0; t < 6; t += 1 / 30) { if (W) W.open = .42 * (1 - t / 6); yield 1 / 30; } if (W) W.open = 0;
  }
  // Morning. The same ninety seconds on the dock, and then the next night. June and Pell have nothing of Night 2 left to say
  function* over_(p) {
    const e = E(); e.done = p.n; keep(); bus.emit('endless:dawn', { n: p.n }); if (e.done >= 10 && !e.daily) ctx.sys.awards?.give?.('long_watch') ?? bus.emit('achievement', { id: 'long_watch' });
    if (e.daily) { ctx.sys.ui?.card?.('8 am', 'You kept the light.', 4); ctx.sys.weather?.set?.('clear', 30); yield 5; api_.fade(1, 2.5); yield 3; finish(true); S.mode = 'dead'; ctx.sys.ui?.open?.('dead', { text: '' }); return; }
    const a = Object.create(api_, { finishNight: { value: () => { delete run().cp; e.n = p.n + 1; ctx.save.saveRun({ night: 2, h: 0 }); night(p.n + 1); } }, say: { value: (id, o) => /^june\.n\d|^pell\.(dawn[234]|hugh|oil|dawn\.(face|onetwo|still))/.test(id) ? Promise.resolve() : api_.say(id, o) } }); yield* dawn(a);
  }
  const better = (a, b) => !b || a.nights > b.nights || a.nights === b.nights && a.names > b.names;
  function keep() { const e = E(), q = api.score(), P = S.perm; for (const n of run().named) if (!P.book.includes(n)) P.book.push(n); if (e.daily) { const d = P.daily ||= {}; if (better(q, d[e.daily])) d[e.daily] = q; for (const k of Object.keys(d).sort().slice(0, -14)) delete d[k]; } else if (better(q, P.endless)) { P.endless = { ...q, plays: P.endless?.plays || 0 }; e.record = true; } ctx.save.savePerm(); }
  // What ends it is always the same. You sleep.
  function finish(won = false) { const e = E(); if (!e || e.over) return; keep(); e.over = true; e.won = won; if (!e.daily) { (S.perm.endless ||= { nights: 0, names: 0, plays: 0 }).plays++; } ctx.save.savePerm(); ctx.save.clearRun(); bus.emit('endless:over', { ...api.score(), best: api.best, daily: e.daily, won, record: !!e.record }); }
  bus.on('lost', () => { if (E()) finish(); }); bus.on('crowe:dark', () => { if (api.on) ctx.after(3, () => { if (api.on) N.lost(''); }); });
  // ---- the cellar chain: one link less each night
  let mesh = null, per = 0; function chain() {
    if (!ctx.scene || S.mode === 'title' && !mesh) return; if (!mesh) { ctx.scene.traverse(o => { if (!mesh && o.name === 'trapdoor_chain') o.traverse(q => { if (!mesh && q.isMesh && q.geometry.index) mesh = q; }); }); if (!mesh) return; const L = [504, 540, 576, 480, 600].find(k => mesh.geometry.index.count % k === 0); per = L || 0; api.chainMesh = mesh; api.chainLinks = per ? mesh.geometry.index.count / per : 0; }
    if (!per) return; const all = api.chainLinks, k = E() ? Math.max(1, all - (E().n - 1)) : all; mesh.geometry.setDrawRange(0, k * per); api.chainShown = k;
  }
  // ---- the weekly name
  bus.on('run:new', () => { run().weekly = E()?.daily ? 0 : D.weekly; run().ninth = D.ninth; });
  bus.on('name', ({ n }) => page(n));
  function page(n) { if (!n || n !== run().weekly || !run().named.includes(n)) return; const l = S.perm.weekly ||= []; if (run().flags.weeklyPage) return; run().flags.weeklyPage = true; if (!l.includes(n)) l.push(n); ctx.save.savePerm?.(); bus.emit('weekly:page', { n }); bus.emit('sound:key', { text: 'there is a folded page in the coat' }); ctx.after(2.5, () => { if (S.mode === 'night') ctx.sys.ui?.open?.('page', { title: PAGE[n][0], text: PAGE[n][1], note: 'Kept in the Book' }); }); }
  return api;
}
