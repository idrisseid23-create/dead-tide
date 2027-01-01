// The 36 small events, as one list. Nothing here hurts him, and most of it can be missed.
// An event: { n, from: first night, chance a night, once: a run, big: one a night, at() -> where it is, can() -> may it start now, *run(forced), off() puts everything back,
//   bg: it waits somewhere and does not hold up the others, open: may start in front of his eyes, live(dt): waits for its own moment, rare: key in run.seedRoll, max: seconds it may hold the floor }
// 1-5 8 10 12 13 16 17 20-23 29 33 in events-house.js, 6 7 9 14 15 19 24 26 27 30 in events-out.js, 11 18 25 28 31 32 34-36 in events-body.js
import { makeKit } from './kit.js'; import { makeProps } from './props.js'; import { houseEvents } from './events-house.js'; import { outEvents } from './events-out.js'; import { bodyEvents } from './events-body.js';
export function makeEvents(ctx, D) {
  const E = [], K = D.kit = makeKit(ctx, D), X = D.props = makeProps(ctx), add = (n, from, chance, e) => { E.push({ n, from, chance, once: false, big: false, ...e }); };
  houseEvents(ctx, D, K, X, add); outEvents(ctx, D, K, X, add); bodyEvents(ctx, D, K, X, add); E.sort((a, b) => a.n - b.n); E.tick = () => X.tape.door(ctx.state.door.open); return E;
}
