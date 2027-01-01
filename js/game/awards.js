// The thirty achievements. Kept for ever in state.perm.achievements = { id: { n: night, run } }. Each shows once, as a line of ink at the edge of the screen.
// Other files call bus.emit('achievement', { id }). The ones nobody can see from one place are worked out here, from what happened:
//   nights 1 to 4 (night:end)   two_lights (gannet:copy)   silas (you knocked back)   under (player:rescued, then the dawn)
//   count_is_wrong (the extra one found before Pell says so)   elias (diver:face with his face)   pilchards (cat:fed five nights running)   tomorrows_date (scare 35)
// API: list -> AWARDS with { id, name, how, got }   has(id)   give(id)   count   Events: award{id,name,how}
import { makeThings } from './forty-things.js';
export const AWARDS = Object.freeze([
  ['first_watch', 'First Watch', 'Finish Night One.'], ['trust_your_ears', 'Trust Your Ears', 'Finish Night Two.'], ['high_water', 'High Water', 'Finish Night Three.'], ['dead_low', 'Dead Low', 'Finish Night Four.'], ['sixty_years', 'Sixty Years to the Night', 'Finish Night Five.'],
  ['new_silas', 'The New Silas', 'Ending One.'], ['called_in', 'Called In', 'Ending Two.'], ['island_stands', 'The Island Stands', 'Ending Three.'], ['roll_call', 'Roll Call', 'Every name, read out.'],
  ['he_could_swim', 'He Could Swim', 'Lay Joss to rest.'], ['hold_on', 'Hold On', 'Give Annie back the button.'], ['what_year_is_it', 'What Year Is It', 'Tell June the truth.'], ['brother', 'Brother', 'Log Hugh Pell.'], ['forty_and_one', 'Forty and One', 'Log the stowaway.'], ['wrong_tags', 'Wrong Tags', 'Log both Holt twins in one run.'],
  ['six_of_ten', 'Six of Ten', 'Lay six of the storm’s ten to rest.'], ['halfway_down', 'Halfway Down', 'Twenty names in your Book.'], ['the_whole_ship', 'The Whole Ship', 'Forty-one names.'], ['still_warm', 'Still Warm', 'Save a survivor.'], ['we_dont_want_any', 'We Don’t Want Any', 'Turn away the man at the door.'], ['good_evening', 'Good Evening', 'Let him in.'],
  ['no_echo', 'No Echo', 'Refuse five ships that were not ships.'], ['under', 'Under', 'Be dragged down, and still see the dawn.'], ['count_is_wrong', 'The Count Is Wrong', 'Find the extra one before Pell does.'], ['silas', 'Good Night, Silas', 'Knock back.'], ['two_lights', 'Two Lights', 'Signal Gannet Light.'], ['elias', 'Elias', 'See the right face in the helmet.'],
  ['pilchards', 'Pilchards', 'Feed Wick five nights in a row.'], ['tomorrows_date', 'Tomorrow’s Date', 'Find yourself.'], ['long_watch', 'The Long Watch', 'Ten nights.'],
].map(([id, name, how]) => Object.freeze({ id, name, how })));
const BY = new Map(AWARDS.map(a => [a.id, a])), NIGHT = ['', 'first_watch', 'trust_your_ears', 'high_water', 'dead_low', 'sixty_years'];
export default function create(ctx) {
  const S = ctx.state, bus = ctx.bus, things = ctx.flags?.nodraw || typeof document === 'undefined' ? null : makeThings(ctx); let tick = 0;
  const got = () => S.perm.achievements ||= {}, flags = () => S.run.flags, id_ = () => S.run.endless ? 'e' + S.run.endless.n : S.run.night;
  const api = {
    get list() { return AWARDS.map(a => ({ ...a, got: got()[a.id] || null })); }, get count() { return AWARDS.filter(a => got()[a.id]).length; }, has: (id) => !!got()[id],
    give(id) { const a = BY.get(id); if (!a || got()[id]) return false; got()[id] = { n: S.run.night, run: S.perm.runs + 1, long: !!S.run.endless || undefined }; ctx.save?.savePerm?.(); bus.emit('award', { id, name: a.name, how: a.how }); ctx.sys.ui?.award?.(a); return true; },
    things, update(dt) { things?.update(dt); },      // what each of the forty-one has on them (forty-things.js)
    fixed(dt) { if ((tick += dt) < .5) return; tick = 0; if (flags().knockedBack) api.give('silas'); },
  };
  // five nights in a row. A night with no tin breaks it
  const fed = () => S.perm.fed ||= { row: 0, last: null };
  bus.on('achievement', ({ id }) => { if (id === 'silas') return; /* meeting him is not the same as answering him */ api.give(id); });
  bus.on('night:end', () => { if (!S.run.endless) api.give(NIGHT[S.run.night]); if (flags().wasUnder === id_()) api.give('under'); const f = fed(); if (f.last !== key()) { f.row = 0; } });
  bus.on('player:rescued', () => { flags().wasUnder = id_(); });
  const key = () => `${S.run.seed}:${id_()}`;
  bus.on('cat:fed', () => { const f = fed(); if (f.last === key()) return; f.last = key(); f.row++; ctx.save?.savePerm?.(); if (f.row >= 5) api.give('pilchards'); });
  let pellSaid = false; bus.on('dawn:start', () => { pellSaid = false; }); bus.on('voice:start', ({ line }) => { if (line === 'pell.dawn.miscount') pellSaid = true; if (line === 'silas.goodnight') api.give('silas'); });
  bus.on('morgue:lift', ({ what }) => { if (what === 'hermit' && !pellSaid) api.give('count_is_wrong'); });
  bus.on('gannet:copy', () => api.give('two_lights')); bus.on('diver:face', (d) => { const e = d?.e; if ([d?.who, d?.face, e?.face, e?.who, e?.o?.face, e?.o?.who].includes('elias')) api.give('elias'); });
  bus.on('scare', (d) => { if (d?.n === 35) flags().selfBody = true; }); bus.on('body:self', () => api.give('tomorrows_date')); bus.on('body:roll', ({ body }) => { if (body?.self || body?.who === 'self' || body?.model === 'self') api.give('tomorrows_date'); });
  return api;
}
