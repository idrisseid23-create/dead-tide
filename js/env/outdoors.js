// Small living things that other files would have no room for. particles.js makes this and calls it; tests reach it as ctx.sys.particles.out.
//   prints  wet-prints.js    boots leave wet marks on the floors indoors, dry in 40 s
//   glass   breath-glass.js  windows fog from inside in the cold, and can be wiped with a sleeve
//   drops   rain-glass.js    beads and running drops on the lamp-room panes and the windows
//   water   sea-life.js      things that fall in splash by size and speed; bubbles from the drowned and from the wreck
//   gusts   gusts.js         hail on glass, doors that slam, water off the roofs, smoke from the stove
//   wrack   wrack.js         what a storm leaves on the beach
//   odd     uncanny.js       sand that breathes, a hand from below, ten people in one flash
//   soft    soft-bodies.js   a body left on a soft patch goes under, all but the hand
// Each is { init?, fixed?(dt), update?(dt), reset?() } and works with drawing off.
import { createWetPrints } from './wet-prints.js'; import { createBreathGlass } from './breath-glass.js'; import { createRainGlass } from './rain-glass.js'; import { createSeaLife } from './sea-life.js'; import { createGusts } from './gusts.js'; import { createWrack } from './wrack.js'; import { createUncanny } from './uncanny.js'; import { createSoftBodies } from './soft-bodies.js';
export function createOutdoors(ctx) {
  const glass = createBreathGlass(ctx), out = { prints: createWetPrints(ctx), glass, drops: createRainGlass(ctx, glass), water: createSeaLife(ctx), gusts: createGusts(ctx), wrack: createWrack(ctx), odd: createUncanny(ctx), soft: createSoftBodies(ctx) }, all = Object.values(out), bad = new Set();
  const run = (what, dt) => { for (let i = 0; i < all.length; i++) { const s = all[i]; if (!s[what] || bad.has(s)) continue; try { s[what](dt); } catch (e) { bad.add(s); ctx.errors.push('outdoors ' + Object.keys(out)[i] + '.' + what + ': ' + (e.stack || e)); console.error(e); } } };
  out.init = () => run('init'); out.fixed = (dt) => run('fixed', dt); out.update = (dt) => run('update', dt); out.reset = () => { bad.clear(); run('reset'); }; return out;
}
