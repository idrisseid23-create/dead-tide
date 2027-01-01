// What comes on each night of the Long Watch, and what today's date does. Pure rules: the same seed and night always give the same plan, on every machine.
//   plan(seed, n, rule) -> { n, base, weather:[id,id], trouble, rule, list:[names], sky:[[h,name,s]], ships, bells, pushes, visitor, annie, crowe, eye, blind, links }
//   dayOf(date) -> { key, seed, rule, weekly, ninth }      today() -> a Date, or ?date=2026-11-09
import { makeRng } from '../core/rng.js'; import { REAL, FAKE } from '../game/ships-data.js'; import { MIX, DRAWABLE } from '../game/bodies-data.js'; import { PAGE } from './weekly-pages.js';
const C = (id, name, text) => Object.freeze({ id, name, text });
export const WEATHER = Object.freeze([C('fog', 'Fog', 'You will hear them first.'), C('storm', 'Storm', 'It does not let up.'), C('ice', 'Ice on the glass', 'Wipe it. It grows back.'), C('calm', 'Dead calm', 'Ships hardly move.'), C('dark', 'No moon', 'Nothing to see by but yours.')]);
export const TROUBLE = Object.freeze([C('double', 'Two to a bell', 'It rings once. There are two.'), C('radio', 'The radio is lying', 'The list is wrong tonight.'), C('blind', 'Blind on one side', 'The lamp does not reach the'), C('doors', 'Every door unlocked', 'The bar will not stay down.'), C('diver', 'The Diver is inside', 'Put your light out. Stand still.')]);
export const RULES = Object.freeze([
  C('shift', 'Silas’s Shift', 'The light will not go over seventy.'), C('dry', 'Dry Night', 'You cannot hear water. Any water.'), C('hands', 'Quiet Hands', 'No weapons.'),
  C('oil', 'Short Oil', 'Half a tank, and one can.'), C('list', 'Nobody on the List', 'June has no ships tonight.'), C('old', 'Old Glass', 'The glass dirties twice as fast.'),
]);
export const CARD = Object.freeze(Object.fromEntries([...WEATHER, ...TROUBLE, ...RULES].map(c => [c.id, c])));
const SIDES = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], LINKS = 28;
const mix = (a, b) => { let h = (a ^ Math.imul(b + 1, 0x9E3779B1)) >>> 0; h = Math.imul(h ^ h >>> 16, 0x85EBCA6B); return (h ^ h >>> 13) >>> 0; };
function shuffled(list, r) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const k = r.int(0, i); [a[i], a[k]] = [a[k], a[i]]; } return a; }
// every pair of weathers comes up before one comes twice, and every trouble. Nobody draws a storm and a dead calm together
const PAIRS = []; for (let i = 0; i < 5; i++) for (let k = i + 1; k < 5; k++) if (!(WEATHER[i].id === 'storm' && WEATHER[k].id === 'calm')) PAIRS.push([WEATHER[i].id, WEATHER[k].id]);
const deal = (seed, n, list, salt) => { const k = list.length, b = Math.floor((n - 1) / k), now = shuffled(list, makeRng(mix(seed ^ salt, b))), before = b ? shuffled(list, makeRng(mix(seed ^ salt, b - 1))) : null; if (before && String(before.at(-1)) === String(now[0])) now.push(now.shift()); return now[(n - 1) % k]; };
export function plan(seed, n, rule = null) {
  const r = makeRng(mix(seed, n * 31 + 7)), j = (h, w = .3) => +(h + r.range(-w, w)).toFixed(3), crowe = n % 5 === 0, eye = n % 10 === 0, weather = deal(seed, n, PAIRS, 0x51F1), trouble = deal(seed, n, TROUBLE.map(t => t.id), 0xA117), has = (k) => weather.includes(k);
  const names = { fog: 'fog', storm: 'storm', calm: 'eye' }, sky = weather.filter(k => names[k]).map(k => names[k]); const line = !sky.length ? [[0, has('dark') ? 'clear' : 'calm', 0]] : sky.length === 1 ? [[0, sky[0], 0]] : has('calm') ? [[0, 'fog', 0]] : [[0, sky[0], 0], [j(4.6), sky[1], 60]];
  const real = shuffled(REAL, r), fakes = shuffled(FAKE, r), times = crowe ? [j(.9), j(3)] : n < 3 ? [j(1), j(6.6)] : [j(.9), j(3.7), j(7.1)], ships = []; let f = 0;
  times.forEach((h, i) => { const fake = f < 2 && (i > 0 || n > 3) && r.chance(.5), s = fake ? fakes[f++] : real[i]; ships.push({ h, id: s.id, name: s.name, fake }); }); if (!ships.some(s => s.fake) && r.chance(.6)) { const s = ships.at(-1), q = fakes[0]; Object.assign(s, { id: q.id, name: q.name, fake: true }); }
  if (ships.every(s => s.fake)) Object.assign(ships[0], { id: real[0].id, name: real[0].name, fake: false });
  const due = ships.filter(s => !s.fake).map(s => s.name), list = trouble === 'radio' ? [...ships.filter(s => s.fake).map(s => s.name), ...due.slice(1), real[4].name] : rule === 'list' ? [] : due.slice();
  for (const s of ships) s.tells = !s.fake ? [] : trouble === 'radio' || n < 3 ? ['echo', r.chance(.5) ? 'lights' : 'talk'] : [r.chance(.5) ? 'echo' : 'lights', ...(list.includes(s.name) ? [] : ['name'])];
  const bells = (crowe ? [j(1.6), j(4, .2)] : [j(1.7), j(4.4), j(7.9)]).map((h, i) => ({ h, who: null, kind: r.chance(Math.min(.55, .2 + n * .03)) ? r.pick(MIX) : 'dead', two: trouble === 'double', line: i }));
  if (rule) { const who = shuffled(DRAWABLE, r); for (const b of bells) { b.who = who.pop(); b.and = who.pop(); b.z = j(12, 7); } }      // the daily tide: the same people in the same places, whatever is in your Book
  const size = Math.min(5, 2 + Math.floor((n - 1) / 3)), pushes = (crowe ? [j(2.3), j(9, .1)] : [j(2.3), j(5.5), j(8.6, .2)]).map((h, i, a) => ({ h, n: size + (i === a.length - 1 && n > 2 ? 1 : 0), bloated: i === a.length - 1 }));
  return { n, rule, base: eye ? 5 : 2, weather, trouble, list: shuffled(list, r), sky: line, ships, bells, pushes, visitor: !crowe && r.chance(.34) ? j(3.1, .2) : 0, annie: !crowe && r.chance(.3) ? j(6, .5) : 0, crowe: crowe ? 5 : 0, eye: eye ? 7.3 : 0, blind: trouble === 'blind' ? r.int(0, 7) : -1, links: Math.max(1, LINKS - n + 1) };
}
export const sideName = (i) => SIDES[i] || '';
export const cardText = (id, p) => { const c = CARD[id]; return c ? id === 'blind' ? `${c.text} ${sideName(p?.blind)}.` : c.text : ''; };
// ---- the date
export function today() { try { const q = new URLSearchParams(globalThis.location?.search || '').get('date'); if (q && /^\d{4}-\d\d-\d\d$/.test(q)) { const [y, m, d] = q.split('-').map(Number); return new Date(y, m - 1, d, 12); } } catch {} return new Date(); }
const days = (d) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
export function dayOf(d = today()) {
  const n = days(d), week = Math.floor((n + 3) / 7), seed = mix(0x0DEAD71D, n), who = Object.keys(PAGE).map(Number), round = Math.floor(week / who.length);      // weeks begin on a Monday, and everybody has had one before anybody has two
  return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, seed, rule: shuffled(RULES, makeRng(mix(0x7D1, Math.floor(n / RULES.length))))[n % RULES.length].id, week, weekly: shuffled(who, makeRng(mix(0x41, round)))[week % who.length], ninth: d.getMonth() === 10 && d.getDate() === 9 };
}
