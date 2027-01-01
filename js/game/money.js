// Cash, Pell's shop, and what each thing does. Owns state.run.cash, weapons, ammo, items, upgrades, placed.
//
// API: earn(n, why)  spend(n) -> bool  ledger -> { why: total } for tonight    shop -> list for the UI
//      price(id)  canBuy(id) -> null if yes, else a short reason   buy(id) -> bool    use(item) -> bool (from the hand or the book)
//      place(kind) sets a trap where the keeper stands   trapAt(x,y,z,r) -> trap or null   wearTrap(t, n)   damageOf(weapon)
//      list() -> [{ id, section, name, text, price, owned, ok, why, n }] for the crate   carry() -> [{ id, name, text, n, use }] what is on you
//      applySwap(id)  swaps[]  sellRing()   photo() -> { place, text, url }   traps (money-traps.js)   odd (money-odd.js)
//
// EFFECT KEYS for other builders (all in state.run):
//   upgrades.toughBulbs bulbs burn out half as often (lamp)     upgrades.wax dirt 40% slower (lamp)
//   upgrades.gearing beam turns 90 a second (lamp)              upgrades.wideLens beam 40% wider (lamp; picture: use beam.half and beam.spread)
//   upgrades.bigTank 75 litres (lamp)                           upgrades.rope lamp room to kitchen in 6 s (lamp)
//   upgrades.door 2 | 3 -> front door 700 | 1,100 health (enemies; state.door.max is set here at each night start)
//   upgrades.bigBattery flashlight 10 min, not 6 (player)       upgrades.binoculars ship names early (ships, ui)
//   upgrades.jumper no cold without the coat (player)           upgrades.boots no slipping, no slowing off the path (player)
//   upgrades.oars row in 41 s, not 54 (player)                  upgrades.lantern hands leave the boat alone (enemies)     upgrades.hull row any night (player)
//   items.cans extra 25 l cans (lamp)   items.bulbs bought bulbs (lamp)   items.blanket bulbs last 10% longer (lamp)   items.collar Wick's bell is heard (scares)
//   items.aid first aid tins   items.pilchards   items.barbed wire uses left   items.oil pans   items.boards   items.rattle tin cans on string   items.salt
//   items.wire plain wire for tying a body (bodies)   items.frontKey  items.glassEye  items.photo  items.ring  (odd things)   items.button Annie's (story)
//   flags.photoPlace where the first lost body hides (bodies)   flags.wickFed Wick follows you tonight (scares)
//   placed[] = { kind: 'barbed'|'oil'|'boards'|'rattle'|'salt', x, y, z, room, uses, hp, lit } (enemies read it, or call trapAt)
//   weapons[id] = { lvl: 1..3, name }   ammo = { flare, bolt, shell }   damageOf() already includes the 10% a level
import { makeSpots } from './lamp-spots.js';
import { makeView } from './money-view.js'; import { makeTraps } from './money-traps.js'; import { makeOdd } from './money-odd.js'; import { makeBrass } from './money-brass.js'; import { makeMarks } from './money-mark.js';
export const PAY = { wage: 50, ship: 60, fake: 40, body: 35, brass: 80, count: 20, survivor: 75, ring: 100 };
export const WEAPONS = { // damage, seconds between blows, what it does beyond that (the enemies builder reads these)
  club: { dmg: 20, every: .9, down: 8 }, bat: { dmg: 30, every: 1, push: 3 }, gloves: { dmg: 18, every: .45, breaks: true }, axe: { dmg: 45, every: 1.5, net: 3 },
  flare: { dmg: 60, every: 1.2, ammo: 'flare', light: 6, lasts: 15, fire: true }, harpoon: { dmg: 120, every: 2.2, ammo: 'bolt', pin: 6, helmet: true }, shotgun: { dmg: 240, every: 1.6, ammo: 'shell', range: 7 },
};
const I = (id, group, name, price, text, o = {}) => ({ id, group, name, price, text, ...o });
export const SHOP = [
  I('bat', 'weapons', 'Baseball bat', 150, '30. Pushes them back 3 m. "M. PELL 1959" burned in.'), I('gloves', 'weapons', 'Boxing gloves', 300, '18, twice as fast. Breaks any grab.'),
  I('axe', 'weapons', 'Axe', 350, '45, slow. Three times that on nets.'), I('flare', 'weapons', 'Flare gun', 450, '60. Lights 6 m for 15 seconds. Sets oil alight. Three flares.', { gives: ['flare', 3] }),
  I('harpoon', 'weapons', 'Harpoon gun', 700, '120. Pins one for 6 seconds. Four bolts.', { gives: ['bolt', 4] }), I('shotgun', 'weapons', 'Shotgun', 1000, '240, close up. Four shells. Smells of church.', { gives: ['shell', 4] }),
  I('ammo.flare', 'weapons', 'Flare', 30, 'One flare.', { ammo: 'flare', for: 'flare' }), I('ammo.bolt', 'weapons', 'Bolt', 40, 'One bolt.', { ammo: 'bolt', for: 'harpoon' }), I('ammo.shell', 'weapons', 'Shell', 75, 'One shell. He has two a day.', { ammo: 'shell', for: 'shotgun', perDawn: 2 }),
  I('care', 'weapons', 'Weapon care', 80, '10% harder. Level 3 has a name scratched in.', { care: true }),
  I('barbed', 'traps', 'Barbed wire roll', 40, 'Halves their speed on one window or stair. Five uses.', { item: 'barbed', n: 5 }), I('oil', 'traps', 'Oil pan', 35, 'Slippery. Burns 6 seconds with a flare.', { item: 'oil' }), I('boards', 'traps', 'Window boards', 25, 'A window holds 150 longer.', { item: 'boards' }),
  I('door', 'traps', 'Stronger door', 150, '400 to 700, then 1,100.', { levels: [150, 300], up: 'door', from: 1 }), I('rattle', 'traps', 'Tin cans on string', 20, 'Rattles when crossed.', { item: 'rattle' }), I('salt', 'traps', 'Salt line', 60, 'No Hermit crosses it for a night.', { item: 'salt' }),
  I('bulb', 'lamp', 'Spare bulb', 25, 'For the lamp.', { item: 'bulbs' }), I('toughBulbs', 'lamp', 'Tough bulbs', 180, 'Burn out half as often.', { up: 'toughBulbs' }), I('wax', 'lamp', 'Glass wax', 120, 'Dirt builds 40% slower.', { up: 'wax' }),
  I('gearing', 'lamp', 'Brass gearing', 200, 'The beam turns half as fast again.', { up: 'gearing' }), I('wideLens', 'lamp', 'Wide lens', 260, 'The beam is 40% wider.', { up: 'wideLens' }), I('bigTank', 'lamp', 'Extra tank', 220, 'Holds 75 litres, not 50.', { up: 'bigTank' }),
  I('can', 'lamp', 'Fuel can', 60, '25 litres.', { item: 'cans' }), I('rope', 'lamp', 'Fast rope', 240, 'Lamp room to kitchen in 6 seconds. Down only.', { up: 'rope' }), I('mirrors', 'lamp', 'Shaft mirrors', 150, 'All three, mended.', { mirrors: true }),
  I('bigBattery', 'tools', 'Big flashlight battery', 60, '10 minutes, not 6.', { up: 'bigBattery' }), I('aid', 'tools', 'First aid tin', 40, 'For you.', { item: 'aid' }), I('binoculars', 'tools', 'Brass binoculars', 90, 'Read ship names early.', { up: 'binoculars' }),
  I('jumper', 'tools', 'Wool jumper', 80, 'Warm without the coat.', { up: 'jumper' }), I('boots', 'tools', 'Nailed boots', 110, 'No slipping, no slowing on rock.', { up: 'boots' }), I('oars', 'tools', 'Better oars', 90, 'Row in 41 seconds, not 54.', { up: 'oars' }),
  I('lantern', 'tools', 'Boat lantern', 70, 'Hands will not touch the boat.', { up: 'lantern' }), I('hull', 'tools', 'Hull patch', 120, 'Row on any night.', { up: 'hull' }),
  I('pilchards', 'cat', 'Tin of pilchards', 15, 'Wick follows you for a night.', { item: 'pilchards' }), I('collar', 'cat', 'Collar with a bell', 30, 'You always know where he is.', { item: 'collar', once: true }), I('blanket', 'cat', 'Wool blanket', 25, 'He sleeps by the lamp.', { item: 'blanket', once: true }),
  I('frontKey', 'odd', 'Your own front door key', 5, 'You never lost it.', { item: 'frontKey', once: true }), I('tuesday', 'odd', 'Jar of Tuesday', 90, 'Fuel, full to the brim. The label says 1962.', { item: 'cans', once: true, flag: 'tuesday' }), I('glassEye', 'odd', 'Glass eye', 65, 'Leave it facing a door.', { item: 'glassEye', once: true }),
  I('photo', 'odd', 'A photo of tonight', 50, 'Blurry.', { item: 'photo', perDawn: 1 }), I('ring', 'odd', "Somebody's wedding ring", 40, 'Inside: C.B.', { item: 'ring', once: true }), I('smallCoat', 'odd', 'A small yellow coat', 0, '"That one\'s spoken for."', { never: true }),
];
export const SWAPS = [ // starting swaps, never straight power. One opens after each finished run
  { id: 'bat', text: 'Start with the bat and no cash.', apply(r) { r.weapons.bat = { lvl: 1 }; r.weapon = 'bat'; r.cash = 0; } },
  { id: 'oil', text: 'Start with a can of oil and no club.', apply(r) { delete r.weapons.club; r.weapon = null; r.items.cans = 1; } },
  { id: 'flare', text: 'Start with a flare gun, one flare and no club.', apply(r) { delete r.weapons.club; r.weapons.flare = { lvl: 1 }; r.weapon = 'flare'; r.ammo.flare = 1; } },
  { id: 'wire', text: 'Start with a roll of wire and no spare bulbs.', apply(r) { r.items.barbed = 5; r.flags.noSpares = true; } },
];
export const SCRATCHED = ['HUGH', 'NELL', 'STILL HERE', 'TUESDAY', 'GOOD NIGHT', 'FORTY-ONE'];
export const SECTIONS = { weapons: 'Weapons', traps: 'Traps and doors', lamp: 'Lamp and tower', tools: 'Tools, clothes and boat', cat: 'For the cat', odd: 'Things he should not have' };
// what you can carry, in the keeper's words. use: what the button in the logbook says, null = it works by itself
const CARRY = {
  aid: ['First aid tin', 'Lint, a pin, something brown in a bottle.', 'Use it'], pilchards: ['Tin of pilchards', 'For Wick.', 'Open it for Wick'], barbed: ['Barbed wire', 'Put it across a stair, or on a window sill.', 'Set it down here'], oil: ['Oil pan', 'Slippery. A flare will light it.', 'Set it down here'], boards: ['Window boards', 'Stand at a window.', 'Nail them up'],
  rattle: ['Tin cans on string', 'Shin height.', 'String them here'], salt: ['Salt', 'One line. It lasts till morning.', 'Pour it here'], glassEye: ['Glass eye', 'It wants to face a door.', 'Set it down here'], photo: ['A photo of tonight', 'Blurry.', 'Look at it'], frontKey: ['Your own front door key', 'You never lost it.', null],
  ring: ["Somebody's wedding ring", 'Inside: C.B.', null], button: ['A small yellow button', 'It was in his fist.', null], wire: ['Plain wire', 'For tying one down.', null], bulbs: ['Spare bulbs', 'In the lamp room box.', null], cans: ['Fuel cans', 'In the shed.', null], collar: ['Collar with a bell', 'He is wearing it.', null], blanket: ['Wool blanket', 'By the lamp.', null], brass: ['Brass off the wreck', 'Pell pays eighty dollars for it at dawn.', null],
};
const HIDE = ['cottage', 'graves', 'shed', 'pools', 'dockHead', 'horn'];
const DOOR = [0, 400, 700, 1100], NAMES = { club: 'club', bat: 'bat', gloves: 'gloves', axe: 'axe', flare: 'flare gun', harpoon: 'harpoon gun', shotgun: 'shotgun' };

export default function create(ctx) {
  const S = ctx.state, bus = ctx.bus, byId = new Map(SHOP.map(i => [i.id, i]));
  let ledger = {}, sold = {}, view = null, tr = null, odd = null, marks = null, brass = null;
  const run = () => S.run, traps = () => run().placed || (run().placed = []);
  const api = {
    shop: SHOP, swaps: SWAPS, names: SCRATCHED, sections: SECTIONS, get ledger() { return ledger; }, get traps() { return tr; }, get odd() { return odd; }, get marks() { return marks; }, get brass() { return brass; }, PAY,
    async init() { if (ctx.renderer) { view = makeView(ctx); await view.init(); } makeSpots(ctx).add({ id: 'body.ring', pos: (o) => ctx.sys.bodies?.headOf?.(o) ?? o.set(0, -99, 0), label: 'Give him his ring', hold: 1, when: () => run().items.ring > 0 && ctx.sys.bodies?.current?.who === 6, use: () => api.sellRing() }); odd.init(); marks.init(); brass.init(); },
    reset() { ledger = {}; run().placed = traps().filter(t => t.kind !== 'salt' || t.night === nightId()); tr.reset(); odd.reset(); const lvl = run().upgrades.door || 1; S.door.max = DOOR[lvl]; S.door.hp = S.door.max; run().flags.wickFed = false; },
    earn(n, why = 'other') { if (why === 'wage' && ledger.wage) return; /* once a night, whoever asks */ run().cash += n; ledger[why] = (ledger[why] || 0) + n; bus.emit('money', { n, why, cash: run().cash }); },
    spend(n) { if (run().cash < n) return false; run().cash -= n; bus.emit('money', { n: -n, why: 'spent', cash: run().cash }); return true; },

    // ---- the fish crate
    list: () => SHOP.map(i => { const r = run(), why = api.canBuy(i.id), lv = api.level(i), w = r.weapons[r.weapon], owned = !!(i.group === 'weapons' && r.weapons[i.id]) || why === 'Done already.' || why === 'You have it.' || why === 'As good as it gets.'; let name = i.name, text = i.text; if (i.care) { name = w ? `Weapon care: ${NAMES[r.weapon]}` : i.name; text = w && w.lvl < 3 ? `Level ${w.lvl} to ${w.lvl + 1}. 10% harder.${w.lvl === 2 ? ' He will scratch a name in it.' : ''}` : i.text; } if (i.levels) text = lv < 3 ? `Holds ${DOOR[lv + 1].toLocaleString('en')}, not ${DOOR[lv].toLocaleString('en')}.` : 'Holds 1,100.'; return { id: i.id, section: SECTIONS[i.group], group: i.group, name, text, price: i.never ? null : api.price(i.id) || null, owned, ok: !why, why: owned ? 'yours' : why, n: i.ammo ? r.ammo[i.ammo] : i.item && !i.once ? r.items[i.item] || 0 : 0 }; }),
    carry() { const it = run().items, out = []; for (const id in CARRY) if (it[id] > 0) { const [name, text, use] = CARRY[id]; out.push({ id, name, text, use, n: it[id], unit: id === 'barbed' ? 'uses' : '' }); } return out; },
    photo: () => odd.photo(),
    level: (i) => i.levels ? (run().upgrades[i.up] || i.from) : 0,
    price(id) { // half price the dawn after his brother is logged
      const i = byId.get(id); if (!i) return NaN; let p = i.price;
      if (i.levels) p = i.levels[api.level(i) - i.from] ?? 0;
      if (i.care) p = (run().weapons[run().weapon]?.lvl || 1) < 2 ? 80 : 160;
      return run().flags.halfPrice === run().night ? Math.ceil(p / 2) : p;
    },
    canBuy(id) {
      const i = byId.get(id), r = run(); if (!i) return 'No such thing.'; if (i.never) return "That one's spoken for.";
      if (i.group === 'weapons' && r.weapons[id]) return 'You have one.';
      if (i.for && !r.weapons[i.for]) return 'Nothing to put it in.';
      if (i.perDawn && (sold[id] || 0) >= i.perDawn) return 'No more today.';
      if (i.care) { const w = r.weapons[r.weapon]; if (!w) return 'Nothing to mend.'; if (w.lvl >= 3) return 'As good as it gets.'; }
      if (i.levels ? !(i.levels[api.level(i) - i.from] >= 0) : i.up && r.upgrades[i.up]) return 'Done already.';
      if (i.mirrors && r.mirrors.workshop && r.mirrors.bunk && r.mirrors.service) return 'Done already.';
      if (i.once && (i.flag ? r.flags[i.flag] : r.items[i.item])) return 'You have it.';
      if ((id === 'can' || id === 'tuesday') && r.night === 3) return 'No fuel. Not today.';                       // the dawn before Night 4
      if (r.cash < api.price(id)) return 'Coin first.';
      return null;
    },
    buy(id) {
      const no = api.canBuy(id); if (no) { bus.emit('shop:no', { id, why: no }); return false; } const i = byId.get(id), r = run(); api.spend(api.price(id)); sold[id] = (sold[id] || 0) + 1;
      if (i.ammo) r.ammo[i.ammo]++;
      else if (i.care) r.weapons[r.weapon].lvl++;
      else if (i.group === 'weapons') { r.weapons[id] = { lvl: 1 }; r.weapon = id; if (i.gives) r.ammo[i.gives[0]] += i.gives[1]; }
      else if (i.levels) r.upgrades[i.up] = api.level(i) + 1;
      else if (i.up) r.upgrades[i.up] = true;
      else if (i.mirrors) r.mirrors.workshop = r.mirrors.bunk = r.mirrors.service = true;
      else if (i.item) { r.items[i.item] = (r.items[i.item] || 0) + (i.n || 1); if (i.flag) r.flags[i.flag] = true; }
      if (id === 'photo') r.flags.photoPlace = ctx.rng.pick(HIDE);
      bus.emit('shop:buy', { id }); return true;
    },
    damageOf(w = run().weapon) { const q = WEAPONS[w]; return q ? q.dmg * (1 + .1 * ((run().weapons[w]?.lvl || 1) - 1)) : 5; },
    nameWeapon(name) { const w = run().weapons[run().weapon]; if (w?.lvl >= 3 && SCRATCHED.includes(name)) w.name = name; },

    // ---- using things
    use(item) {
      const it = run().items, P = S.player; if (!(it[item] > 0)) return false;
      if (item === 'aid') { if (P.hp >= 100) return false; it.aid--; if (ctx.sys.player?.heal) ctx.sys.player.heal(50); else P.hp = Math.min(100, P.hp + 50); return true; }
      if (item === 'pilchards') { it.pilchards--; run().flags.wickFed = true; S.perm.pilchards = S.perm.pilchards + 1; bus.emit('cat:fed', { n: S.perm.pilchards }); return true; }
      if (item === 'glassEye') return odd.setEye(); if (['barbed', 'oil', 'boards', 'rattle', 'salt'].includes(item)) return api.place(item);
      return false;
    },
    canPlace(kind) { const P = S.player; if (P.boat || P.caught > 0 || P.inWater > .3) return 'Not here.'; if (kind === 'boards') { const w = tr.near(P.x, P.y + 1.6, P.z, P.room); return !w ? 'Stand at a window.' : tr.boardsOn(w.key) ? 'Boarded already.' : null; } return null; },
    place(kind) { // boards and wire go on a window when you stand at one
      const it = run().items, P = S.player; if (!(it[kind] > 0) || api.canPlace(kind)) return false; const win = kind === 'boards' || kind === 'barbed' && !P.stairs ? tr.near(P.x, P.y + 1.6, P.z, P.room) : null, n = kind === 'barbed' ? Math.min(5, it.barbed) : 1; it[kind] -= n; const f = P.stairs || win ? 0 : .6;
      const t = { kind, x: win ? win.x * .88 : P.x + Math.sin(P.yaw) * f, y: win && kind === 'barbed' ? win.y - .62 : P.y, z: win ? win.z * .88 : P.z - Math.cos(P.yaw) * f, yaw: win ? win.a : P.yaw, room: P.room, stairs: !!P.stairs, uses: kind === 'barbed' ? n : kind === 'boards' ? 0 : 1, hp: kind === 'boards' ? 150 : 0, lit: 0, night: nightId(), win: win?.key, wa: win?.a, wy: win?.y };
      traps().push(t); ctx.sys.audio?.play?.({ barbed: 'chain', oil: 'slosh', boards: 'hammer', rattle: 'can', salt: 'cloth' }[kind], { pos: new ctx.THREE.Vector3(t.x, t.y + .3, t.z), gain: .7 }); bus.emit('trap:placed', { trap: t }); return true;
    },
    trapAt(x, y, z, r = 1.3) { const a = traps(); for (let i = 0; i < a.length; i++) { const t = a[i]; if (Math.abs(t.y - y) < 1.8 && (t.x - x) ** 2 + (t.z - z) ** 2 < r * r) return t; } return null; },
    wearTrap(t, n = 1) { t.uses -= n; if (t.uses <= 0 && t.hp <= 0) { const a = traps(), i = a.indexOf(t); if (i >= 0) a.splice(i, 1); } },
    sellRing() { if (!(run().items.ring > 0)) return; run().items.ring = 0; api.earn(PAY.ring, 'ring'); ctx.sys.bodies?.name?.(6, 'ring'); bus.emit('ring:given'); },
    applySwap(id) { const s = SWAPS.find(q => q.id === id); if (s && S.perm.swaps.includes(id)) s.apply(run()); },
    fixed(dt) { const a = run().placed; if (a) for (let i = a.length - 1; i >= 0; i--) { const t = a[i]; if (t.lit > 0) { t.lit = Math.max(0, t.lit - dt); if (t.lit <= 0) a.splice(i, 1); } } tr.fixed(dt); odd.fixed(dt); brass.fixed(); },   // lit: seconds an oil pan still burns, and then it is an empty pan
    update(dt) { view?.update(dt); odd.update(dt); marks.update(dt); brass.update(dt); },
    snapshot: () => ({ ledger: { ...ledger } }), restore(o) { ledger = { ...(o?.ledger || {}) }; },
  };
  function nightId() { const e = run().endless; return e ? 'e' + e.n : run().night; }
  tr = makeTraps(ctx, api); odd = makeOdd(ctx, api); marks = makeMarks(ctx); brass = makeBrass(ctx, api);
  bus.on('dawn:start', () => { sold = {}; api.earn(PAY.wage, 'wage'); });
  bus.on('night:end', () => { run().flags.noSpares = false; });
  bus.on('ending', () => { const next = SWAPS.find(s => !S.perm.swaps.includes(s.id)); if (next) S.perm.swaps.push(next.id); });
  return api;
}
