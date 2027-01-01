// The twelve real ships, June's list for each night, and the fakes. Made by tools/voice/lines.py: edit it there.
// captain 'a' | 'b' | 'c' picks that ship's voice: say(`captain.${captain}.grumpy3`), .clear, .lost, .struck. Hail: say(`ship.${id}.hail`).
// night 0 = the practice ship in the opening, 6 = spare, for Endless Mode. h = game hours since 10 pm.
export const SHIPS = [
  {"id": "provider", "name": "Provider", "captain": "a", "kind": "trawler", "night": 0, "h": null},
  {"id": "ardent", "name": "Ardent Star", "captain": "b", "kind": "coaster", "night": 1, "h": 1.0},
  {"id": "kittiwake", "name": "Kittiwake", "captain": "c", "kind": "fishing boat", "night": 1, "h": 6.25},
  {"id": "margaret", "name": "Margaret Ross", "captain": "a", "kind": "freighter", "night": 2, "h": 1.0},
  {"id": "solan", "name": "Solan", "captain": "b", "kind": "trawler", "night": 2, "h": 7.0},
  {"id": "corran", "name": "Corran", "captain": "c", "kind": "ferry", "night": 3, "h": 1.25},
  {"id": "dunlin", "name": "Dunlin", "captain": "a", "kind": "coaster", "night": 6, "h": null},
  {"id": "hester", "name": "Hester Grey", "captain": "b", "kind": "tanker", "night": 4, "h": 7.75},
  {"id": "venture", "name": "Northern Venture", "captain": "a", "kind": "supply ship", "night": 6, "h": null},
  {"id": "sula", "name": "Sula Bay", "captain": "c", "kind": "survey ship", "night": 6, "h": null},
  {"id": "jeannie", "name": "Jeannie Muir", "captain": "b", "kind": "trawler", "night": 6, "h": null},
  {"id": "wilhelmina", "name": "Wilhelmina", "captain": "a", "kind": "freighter", "night": 6, "h": null},
];
export const LIST_LINE = { 1: 'june.n1.list', 2: 'june.n2.list', 3: 'june.n3.list', 4: 'june.n4.list', 5: 'june.n5.greeting' };
export const ON_LIST = { 0: ['provider'], 1: ['ardent', 'kittiwake'], 2: ['margaret', 'solan'], 3: ['corran', 'dunlin'], 4: ['hester'], 5: [] };
// The Night 3 fake uses a name that IS on the list. Only a subtle check gives it away.
export const FAKES = [{ id: 'isobel', name: 'Fair Isobel', night: 2 }, { id: 'dunlin', name: 'Dunlin', night: 3, listed: true }, { id: 'return', name: 'Good Return', night: 6 }, { id: 'marygold', name: 'Mary Gold', night: 6 }];
// The five-note tune: [semitones above the first note, seconds]. June hums it in this key (first note 196 Hz). Everyone who plays it uses this.
export const TUNE = [[0, 1.2], [3, .9], [7, 1.2], [5, .9], [2, 2.3]], TUNE_HZ = 196;
