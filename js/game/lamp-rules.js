// The numbers of the light, straight from PROMPT.md part C section 8. Pure functions, no state.
export const LAMP = {
  panes: 8, paneTime: 3, dirtPerHour: .04, dirtStorm: .08, dirtMax: .4, wax: .6,
  bulbs: 3, bulbCost: .2, bulbTime: 5, bulbEvery: [2.8, 5.2],       // game hours of light between burnt bulbs, about 4 on average
  faultCost: .3, faultHold: 5, faultBeats: 4, beat: .9, beatSlack: .2, // hold 5 s, then 4 taps on the beat: about 10 s in all
  fuelPerHour: 10, fuelLow: 10, fuelLowCost: .06, tank: 50, bigTank: 75, can: 25, pourTime: 6,
  tugs: 3, tugTime: 1.33, hand: 10, fuses: 4, fuseCost: .25, fuseTime: 3,
  turn: 60, turnGeared: 90,                                         // degrees a second
};
// Light lost to each problem, 0..1. Level is 1 minus the lot, never under 0.
export function dirtLoss(panes) { let s = 0; for (let i = 0; i < 8; i++) s += panes[i]; return s / 8 * LAMP.dirtMax; }
export function lightLevel(L) {
  const hand = L.handOn && L.hand > 0;
  if (!L.on || L.breaker || (!hand && (!L.gen || L.fuel <= 0))) return 0;
  let v = 1 - dirtLoss(L.panes);
  for (let i = 0; i < 3; i++) if (!L.bulbs[i]) v -= LAMP.bulbCost;
  if (!hand) { if (L.fault) v -= LAMP.faultCost; if (L.fuel < LAMP.fuelLow) v -= (LAMP.fuelLow - L.fuel) * LAMP.fuelLowCost; }
  v -= (LAMP.fuses - L.fuses) * LAMP.fuseCost;
  return Math.min(L.cap, Math.max(0, v));
}
// What the dead do at each level. Frozen objects: read them every frame, never write.
const rule = (o) => Object.freeze(o);
export const CLIMB = {
  safe: rule({ mode: 'safe', speed: .8, every: 0, breakGlass: false }),    // 60% and up: planned pushes only
  free: rule({ mode: 'free', speed: 1.2, every: 25, breakGlass: false }),  // 30 to 60%
  fast: rule({ mode: 'fast', speed: 1.8, every: 12, breakGlass: true }),   // under 30%
  dark: rule({ mode: 'dark', speed: 1.8, every: 12, breakGlass: true }),   // no light: the Sleeper swims at you
  peace: rule({ mode: 'peace', speed: .8, every: 0, breakGlass: false }),  // Night 4, lamp switched off by hand: they come in and stand by the stove
};
export function climbRule(level, night, on) {
  if (night === 4 && !on) return CLIMB.peace;
  return level <= .0005 ? CLIMB.dark : level < .3 ? CLIMB.fast : level < .6 ? CLIMB.free : CLIMB.safe;
}
// What each night starts with.
export function nightFuel(night, big) {
  const max = big ? LAMP.bigTank : LAMP.tank;
  if (night === 4) return { max, fuel: 20, cans: 1, hand: 0, bought: false };
  return { max, fuel: max, cans: night === 5 ? 2 : 3, hand: LAMP.hand, bought: true };
}
