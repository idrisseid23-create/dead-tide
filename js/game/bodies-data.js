// The forty-one of the Marigold, 9 November 1962. Number, name, role, the one detail you find on them.
// model: which human model to lay on the sand. special: does not wash up ('june' 'annie' 'crowe' 'tangle').
const P = (n, name, role, detail, model, special = null) => Object.freeze({ n, name, role, detail, model, special });
export const PEOPLE = Object.freeze([
  P(1, 'Edmund Crowe', 'captain', 'Never learned to swim.', 'crowe', 'crowe'),
  P(2, 'Harold Finch', 'first mate', 'Watch stopped at 2:11.', 'sailor3'),
  P(3, 'Owen Pugh', 'second mate', 'Pockets full of sugar lumps.', 'sailor1'),
  P(4, 'June Hallam', 'radio operator', 'Pencil still behind her ear.', 'june', 'june'),
  P(5, 'Magnus Reid', 'chief engineer', 'Burned hands. He stayed at the valves.', 'sailor5'),
  P(6, 'Colin Baptiste', 'second engineer', 'Wedding ring on a string round his neck.', 'sailor4'),
  P(7, 'Wat Skerry', 'bosun', 'Whistle in his teeth.', 'sailor2'),
  P(8, 'Amos Lyle', 'carpenter', 'Splinters under every nail, from the inside of a door.', 'sailor6'),
  P(9, 'Teddy Marsh', 'cook', 'Still holding a ladle.', 'sailor5'),
  P(10, 'Peter Voss', 'galley hand, 18', 'Apron strings tied by someone else.', 'sailor1'),
  P(11, 'Leonard Quill', 'steward', 'White gloves, spotless.', 'sailor3'),
  P(12, 'Maud Ellery', 'stewardess', 'Six life jackets looped over one arm, none on her.', 'maud'),
  P(13, 'Joss Tarrant', 'deckhand', 'Yellow button in his fist.', 'joss'),
  P(14, 'Billy Orme', 'deckhand', 'Laughing in every photo.', 'sailor1', 'tangle'),
  P(15, 'Frank Deeley', 'deckhand', 'Net-maker.', 'sailor2', 'tangle'),
  P(16, 'Ivo Kessel', 'deckhand', 'Could not read, hid it well.', 'sailor4', 'tangle'),
  P(17, 'Sid Garrow', 'deckhand', 'Swallow tattoo on each hand.', 'sailor6', 'tangle'),
  P(18, 'Noel Achter', 'deckhand', 'First night at sea.', 'sailor3', 'tangle'),
  P(19, 'Arthur Penhale', 'helmsman', 'Fingers set in the shape of the wheel.', 'sailor6'),
  P(20, 'Davy Croft', 'lookout', 'Saw it. Eyes will not close.', 'sailor1'),
  P(21, 'Bernard Moyle', 'stoker', 'Coal in the lines of his face.', 'sailor5'),
  P(22, 'Patrick Tully', 'stoker', 'Half a letter in his boot.', 'sailor2'),
  P(23, 'Gus Lind', 'stoker', 'Three playing cards, all queens.', 'sailor4'),
  P(24, 'Raymond Sato', 'oiler', 'Spectacles unbroken.', 'sailor3'),
  P(25, 'Hugh Pell', 'greaser', "The boatman's brother. Same missing fingers, other hand.", 'sailor2'),
  P(26, 'Clement Rudd', 'night watchman', 'Every key on his ring is bent.', 'sailor6'),
  P(27, 'Annie Crowe', 'passenger, 8', 'Looking for her dad.', 'annie', 'annie'),
  P(28, 'Dr. Evelyn Sarn', 'physician', 'Small mirror in her bag, like yours.', 'maud'),
  P(29, 'Bridget Lowe', 'nurse', 'Her own pulse written on her wrist, stopping mid-number.', 'maud'),
  P(30, 'Rev. Thomas Ainslie', 'minister', 'Book swollen shut.', 'sailor3'),
  P(31, 'Constance Vane', 'widow', 'Fur coat that weighs more than she does.', 'maud'),
  P(32, 'Dorothy Vane', 'her sister', 'Holding a matching glove.', 'maud'),
  P(33, 'Cyril Botham', 'glass-eye salesman', 'His case is open. Some are missing.', 'sailor5'),
  P(34, 'Anton Weiss', 'violinist', 'Fingertips worn smooth by something rougher than strings.', 'sailor4'),
  P(35, 'Lewis Holt', 'twin', 'Tag says Martin.', 'sailor1'),
  P(36, 'Martin Holt', 'twin', 'Tag says Lewis.', 'sailor1'),
  P(37, 'Prof. Alaric Stroud', 'geologist', 'Jar of warm gravel.', 'sailor5'),
  P(38, 'Gilbert Nash', 'Lights Board inspector', 'Coming to sack Silas for missing oil.', 'sailor3'),
  P(39, 'Ned Farrow', 'retired keeper', 'A cellar key, polished by years of worry.', 'sailor6'),
  P(40, 'Ida Brandt', 'seamstress', 'Has sewn her own pockets closed.', 'maud'),
  P(41, 'Callum Reeve', 'stowaway, 19', 'Not on the passenger list, which stops at 40. His tag is a luggage label saying "FRAGILE".', 'sailor1'),
]);
export const person = (n) => PEOPLE[n - 1] || null;
// Maud and Joss always wash up on Night 1, so nobody draws them by chance.
export const DRAWABLE = PEOPLE.filter(p => !p.special && p.n !== 12 && p.n !== 13).map(p => p.n);
export const TANGLE = [14, 15, 16, 17, 18];

// What the four checks find. Words on screen stay short and flat.
export const KINDS = Object.freeze({
  dead: { eyes: 'cloudy', mirror: 'clear', pulse: 'none', sign: null },
  grabber: { eyes: 'follow', mirror: 'clear', pulse: 'none', sign: 'fingers' },
  hermit: { eyes: 'flat', mirror: 'clear', pulse: 'clicking', sign: 'chest' },
  whisperer: { eyes: 'normal', mirror: 'clear', pulse: 'none', sign: 'keeper' },
  late: { eyes: 'normal', mirror: 'clear', pulse: 'none', sign: null },
  survivor: { eyes: 'shrink', mirror: 'fogs', pulse: 'weak', sign: 'cough' },
});
export const WORDS = Object.freeze({
  eyes: { cloudy: 'Cloudy. Still.', follow: 'They follow the light. Late.', flat: 'Flat. Like paint.', normal: 'Cloudy. Still.', shrink: 'They shrink from the light.' },
  mirror: { clear: 'The mirror stays clear.', fogs: 'The mirror fogs.' },
  pulse: { none: 'Nothing.', clicking: 'Not a beat. A clicking.', weak: 'Weak. But there.' },
  sign: { fingers: 'The fingers have moved.', chest: 'The chest moves.', keeper: '"Keeper."', cough: 'A cough.' },
});
export const MIX = ['grabber', 'whisperer', 'late', 'hermit'];

// What washes up each night, in game hours. night.js can walk this list, the bots do.
// who: a fixed person. storm: ten at once in a line, gone at `until`. away: washes up while you are at the wreck.
export const BODY_PLAN = Object.freeze({
  1: [{ h: 2, who: 12 }, { h: 4.75 }, { h: 7.25, who: 13 }],
  2: [{ h: 1 + 40 / 60 }, { h: 5 }, { h: 8 + 20 / 60 }],
  3: [{ h: 2 }, { h: 4, storm: 10, until: 7 }],
  4: [{ h: 1 }, { h: 5, away: true }, { h: 7.75 }, { h: 8.75, tape: 7 }],
  5: [],
});
