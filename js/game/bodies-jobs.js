// E on a body: what you can do depends on where you look. Head: eyes, then mirror. Wrist: pulse. Foot: tag. Chest: roll, later drag.
import { makeSpots, anchorPos, note } from './lamp-spots.js';
import { TOP } from '../core/map.js';
export function makeJobs(ctx, api, house) {
  const S = ctx.state, add = makeSpots(ctx).add, P = S.player;
  const c = () => { const b = api.current; return b && b.phase !== 'bunk' && !b.held && !api.dragged ? b : null; };
  const open = () => { const b = c(); return b && b.rolled ? b : null; };
  // a point along the body (f: + to the head) and to its side
  const on = (f, s, h) => (out) => { const b = api.current; if (!b) return out.set(0, -99, 0); const a = Math.sin(b.yaw), k = -Math.cos(b.yaw); return out.set(b.x + a * f - k * s, b.y + h, b.z + k * f + a * s); };
  const seen = (n, f) => (out) => { const b = api.current; return b && b.rolled && api.look?.spot(b, n, out) ? out : f(out); };   // where the drawn head and hand really are
  const chest = on(.3, 0, .2), head = seen('head', on(.72, 0, .18)), mouth = seen('mouth', on(.62, 0, .22)), wrist = seen('wrist', on(-.05, .42, .1)), foot = on(-.85, 0, .12), R = 2.2;
  add({ id: 'body.roll', pos: chest, radius: R, label: 'Roll the body over', hold: 3, when: () => { const b = c(); return !!b && !b.rolled && !P.carry; }, use: () => api.roll(c()) });
  add({ id: 'body.eyes', pos: head, radius: R, label: 'Look at the eyes', hold: 3, hand: null, when: () => { const b = open(); return !!b && !b.eyes; }, use: () => api.check(c(), 'eyes') });
  add({ id: 'body.mirror', pos: mouth, radius: R, label: 'Hold the mirror to the mouth', hold: 3, when: () => { const b = open(); return !!b && !!b.eyes && !b.mirror; }, use: () => api.check(c(), 'mirror') });
  add({ id: 'body.pulse', pos: wrist, radius: R, label: 'Feel for a pulse', hold: 3, when: () => { const b = open(); return !!b && !b.pulse; }, use: () => api.check(c(), 'pulse') });
  const alive = (b) => b.kind === 'survivor' && (b.mirror || b.pulse || b.sign);
  add({ id: 'body.tag', pos: foot, radius: R, label: 'Tie a tag on', hold: .6, when: () => { const b = open(); return !!b && !b.tagged && b.who > 0 && !alive(b); }, use: () => api.tag(c()) });
  add({ id: 'body.drag', pos: chest, radius: R, label: 'Drag to the boathouse', hold: .4, when: () => { const b = open(); return !!b && b.tagged && !P.carry; }, use: () => api.drag(c()) });
  add({ id: 'body.carry', pos: chest, radius: R, label: 'Carry him to the stove', hold: 1, when: () => { const b = open(); return !!b && alive(b) && b.phase === 'open' && !P.carry; }, use: () => api.carry(c()) });
  add({ id: 'body.answer', pos: head, radius: R, label: 'Answer: "Yes?"', when: () => { const b = open(); return !!b && b.ask > 0; }, use: () => api.answer(c()) });
  add({ id: 'body.button', pos: wrist, radius: R, label: 'Open his fist', hold: 1, when: () => { const b = open(); return !!b && b.who === 13 && !!b.pulse && !S.run.items.button; }, use: () => { S.run.items.button = 1; note(ctx, 'A yellow coat button. Small.'); ctx.bus.emit('button:found'); } });
  add({ id: 'body.tape', pos: wrist, radius: R, label: 'Take the tape', hold: 1, when: () => { const b = open(); return !!b && b.tape > 0 && !!b.pulse; }, use: () => { const b = c(), n = b.tape; b.tape = 0; if (!S.run.tapes.includes(n)) S.run.tapes.push(n); ctx.bus.emit('tape:found', { n }); } });
  add({ id: 'body.drop', pos: (o) => { const b = api.dragged; return b ? o.set(b.x, b.y + .2, b.z) : o.set(0, -99, 0); }, radius: 3, needLook: false, label: 'Let go', when: () => !!api.dragged && !house.inHouse(P.x, P.z, .6), use: () => api.letGo() });
  add({ id: 'stove.lay', pos: anchorPos(ctx, 'tower', ['kitchen.stove', 'stove'], -2.4, TOP + .6, -1.6), radius: 2.6, label: 'Set him by the stove', hold: 1.5, when: () => P.carry === 'survivor', use: () => api.toStove() });
  // the six in their bunks: a name each, and they stay where they are
  const bunk = () => { const b = api.current; return b && b.phase === 'bunk' ? b : null; };
  add({ id: 'bunk.tag', pos: (o) => { const b = bunk(); return b ? o.set(b.x, b.y + .3, b.z) : o.set(0, -99, 0); }, radius: R, label: 'Read the tag', hold: 3, when: () => !!bunk(), use: () => { const b = bunk(); b.phase = 'named'; b.tagged = true; note(ctx, api.line(b.who)); api.name(b.who, 'wreck'); } });
}
