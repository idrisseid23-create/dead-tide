// Ships of the run: the twelve real ones, June's list, the fakes, and when they call. Same names and ids as js/audio/voice-ships.js,
// which holds their recorded lines (ship.<id>.hail, captain.<captain>.*, fake.hail.<id>, fake.1 to 6).
const R = (id, name, captain, model, len) => Object.freeze({ id, name, captain, model, len });
export const REAL = Object.freeze([
  R('provider', 'Provider', 'a', 'trawler', 26), R('ardent', 'Ardent Star', 'b', 'coaster', 58), R('kittiwake', 'Kittiwake', 'c', 'trawler', 22), R('margaret', 'Margaret Ross', 'a', 'coaster', 64),
  R('solan', 'Solan', 'b', 'trawler', 27), R('corran', 'Corran', 'c', 'coaster', 50), R('dunlin', 'Dunlin', 'a', 'coaster', 54), R('hester', 'Hester Grey', 'b', 'coaster', 70),
  R('venture', 'Northern Venture', 'a', 'coaster', 60), R('sula', 'Sula Bay', 'c', 'trawler', 30), R('jeannie', 'Jeannie Muir', 'b', 'trawler', 24), R('wilhelmina', 'Wilhelmina', 'a', 'coaster', 66),
]);
export const FAKE = Object.freeze([R('isobel', 'Fair Isobel', null, 'ghost', 52), R('dunlin', 'Dunlin', null, 'ghost', 54), R('return', 'Good Return', null, 'ghost', 48), R('marygold', 'Mary Gold', null, 'ghost', 60)]);
export const ON_LIST = { 0: ['provider'], 1: ['ardent', 'kittiwake'], 2: ['margaret', 'solan'], 3: ['corran', 'dunlin'], 4: ['hester'], 5: [] };
// Game hours since 10 pm. Night 2's first ship comes at 1:00 so she is off the Teeth when June gives the horn lesson at 1:15.
export const SHIP_PLAN = Object.freeze({
  1: [{ h: 1, id: 'ardent' }, { h: 6.25, id: 'kittiwake' }],
  2: [{ h: 1, id: 'margaret' }, { h: 2.5, id: 'isobel', fake: true }, { h: 7, id: 'solan' }],
  3: [{ h: 1.25, id: 'corran' }, { h: 8, id: 'dunlin', fake: true }],
  4: [{ h: 7.75, id: 'hester' }], 5: [],
});
// What is wrong with a fake. On Night 2 at least two things, one of them always the echo. Later exactly one, and a quiet one.
//   name: not on June's list   lights: red and green the wrong way round   echo: nothing comes back   talk: asks about your light
export const TELLS = ['name', 'lights', 'echo', 'talk'];
export function tellsFor(night, id, rng) {
  const listed = (ON_LIST[night] || []).includes(id);
  if (night <= 2) { const t = ['echo', 'talk']; if (!listed) t.push('name'); if (rng.chance(.5)) t.push('lights'); return t; }
  return [rng.pick(listed || rng.chance(.5) ? ['lights', 'echo'] : ['name'])];
}
// The safe road round the Teeth. Ships come in from the east, pass three buoys, and leave to the south-west.
export const ROAD = { from: [440, -70], marks: [[186, 42], [172, 124], [104, 182]], out: [-150, 420], teeth: [99, 99] };
export const RULES = { mark: 10, refuse: 20, near: 185, speed: 7.5, slow: .7, lost: 40, drift: 4.5, markR: 11, shipR: 12, pump: 5, sound: 343 };
