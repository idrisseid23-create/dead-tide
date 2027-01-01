// What each card of the Long Watch does to the night. makeCards(ctx, plan()) -> { init, on(plan), off(), reset(), fixed(dt), blindSide }
// Weather: fog and storm are only weather. ice: every pane freezes over, 30 s to lose a tenth of the light, and the cold bites. calm: no wind, ships at half speed. dark: no moon at all.
// Trouble: double (endless.js sends two). radio: June's list is wrong. blind: three panes are painted over. doors: no bar, no lock holds. diver: he walks the tower, floor by floor.
// Day rules: shift, dry, hands, oil, list, old. They wrap other systems' calls once, and do nothing unless the card is on the table.
import { ROOMS } from '../core/map.js';
const WATER = /^(sea_|rain_|underwater|wash|splash|bubble|drip|oar|slosh|burst|wave|step_(water|wetsand)|fall_sea|hit_wet|mud_suck|pour|pump)/, ORDER = ['kitchen', 'workshop', 'radio', 'bunk', 'watch', 'service'], Y = Object.fromEntries(ROOMS.map(r => [r.id, r.y]));
export function makeCards(ctx, plan) {
  const S = ctx.state, L = S.lamp, D = S.door, sys = ctx.sys, dead = { stop() {}, gain: 0, rate: 1, pos: null, dead: true }; let p = null, has = {}, diver = null, leg = 0, stay = 0, note = 0, silent = 0;
  const on = (k) => !!p && !!has[k], ships = new Map();
  const api = {
    get blindSide() { return p ? p.blind : -1; }, get diver() { return diver; }, get silenced() { return silent; }, has: on,
    init() {
      const A = sys.audio; if (A?.play) { const { play, amb } = A; A.play = (n, o) => on('dry') && WATER.test(n) ? (silent++, dead) : play.call(A, n, o); if (amb) A.amb = (n, g) => amb.call(A, n, on('dry') && WATER.test(n) ? 0 : g); }
      const H = sys.ships; if (H?.list) { const list = H.list; H.list = () => plan() ? plan().list : list(); }
      const M = sys.money; if (M?.canBuy) { const can = M.canBuy; M.canBuy = (id) => on('hands') && M.shop.find(i => i.id === id)?.group === 'weapons' ? 'Not today.' : can(id); }
    },
    on(q) {
      p = q; has = Object.fromEntries([...q.weather, q.trouble, q.rule].filter(Boolean).map(k => [k, true])); ships.clear(); diver = null; leg = 0; stay = 0; L.cap = on('shift') ? .7 : 1;
      if (on('hands')) { const r = S.run; r.weapons = {}; r.weapon = null; r.ammo = { flare: 0, bolt: 0, shell: 0 }; } if (on('oil')) { L.fuel = L.fuelMax * .5; L.cans = 1; }
      if (on('blind')) paint(); if (on('diver')) ctx.after(40, board);
    },
    off() { p = null; has = {}; L.cap = 1; diver = null; }, reset() { ships.clear(); diver = null; if (!plan()) api.off(); },
    fixed(dt) {
      if (!p || !S.clock.running) return; const P = S.player, h = dt * S.clock.rate; if (note > 0) note -= dt;
      if (on('ice') || on('old')) { const r = (on('ice') ? .22 : 0) + (on('old') ? .04 : 0); for (let i = 0; i < 8; i++) L.panes[i] = Math.min(1, L.panes[i] + r * h); if (on('ice') && P.room === 'outside' && P.cold < 96) P.cold += .18 * dt; }
      if (on('blind')) paint();
      if (on('calm')) for (const s of S.ships) { const q = ships.get(s.id ?? s); if (q && Math.hypot(s.x - q[0], s.z - q[1]) < 3) { s.x = q[0] + (s.x - q[0]) * .5; s.z = q[1] + (s.z - q[1]) * .5; q[0] = s.x; q[1] = s.z; } else ships.set(s.id ?? s, [s.x, s.z]); }
      if (on('dark')) { S.env.moon = 0; S.weather.moon = 0; if (S.env.moonDir[1] > -.3) S.env.moonDir[1] = -.35; }
      if (on('doors')) { if (D.barred) { D.barred = false; sys.tower?.bar?.(false); slip(); } const G = S.morgue; if (G?.locked) { G.locked = false; slip(); } }
      if (on('diver') && diver) walk(dt);
    },
  };
  function slip() { sys.audio?.play?.('handle', { gain: .7 }); if (note <= 0) { note = 12; ctx.bus.emit('sound:key', { text: 'the latch lifts itself again' }); } }
  function paint() { for (let i = -1; i < 2; i++) L.panes[(p.blind + i + 8) % 8] = 1; }      // somebody has been out on the balcony with a pot of tar
  const clear = () => !S.enemies.some(e => e.type === 'crowe' && !e.gone);
  function board() { if (!on('diver') || diver || !clear()) return; const P = S.player, at = P.room === 'kitchen' ? 'radio' : 'kitchen'; diver = sys.enemies?.spawn?.('diver', { x: 1.1, y: Y[at], z: 1.1, path: [[1.1, 1.1]] }) || null; if (!diver) return; diver.inside = true; diver.y = Y[at]; leg = ORDER.indexOf(at); stay = 22; ring(); ctx.bus.emit('sound:key', { text: 'lead boots, on the stairs inside' }); ctx.bus.emit('diver:inside', { floor: at }); }
  function ring() { diver.path = [0, 1, 2, 3, 4].map(i => { const a = i * 1.256 + leg; return [Math.sin(a) * 1.35, -Math.cos(a) * 1.35]; }); diver.k = 0; }
  // He searches a floor, and then the next. He only leaves one when he has lost you
  function walk(dt) {
    const e = diver, E = sys.enemies; if (e.gone || e.state === 'open') { if (e.gone) diver = null; return; } if (e.state !== 'patrol') { stay = Math.max(stay, 8); return; } const to = Y[ORDER[leg]];
    if (Math.abs(e.y - to) > .04) { if (e.sx !== undefined) { e.x = e.sx; e.z = e.sz; } const y = e.yaw; if (E.stairs) E.stairs(e, to, .55, dt); if (e.sx === undefined) e.yaw = y; e.path = [[e.sx = e.x, e.sz = e.z]]; e.k = 0; if (!E.stairs) e.y += Math.sign(to - e.y) * Math.min(Math.abs(to - e.y), .5 * dt); if (Math.abs(e.y - to) <= .04) { e.y = to; e.sx = undefined; stay = 24; ring(); ctx.bus.emit('diver:inside', { floor: ORDER[leg] }); } return; }
    if ((stay -= dt) > 0) return; leg = leg === 0 ? 1 : leg === 5 ? 4 : leg + (ctx.rng.chance(.5) ? 1 : -1);
  }
  return api;
}
