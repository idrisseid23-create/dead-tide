// The rooms of the tower through the five nights: what has moved since yesterday, and the small things he can lay a hand on.
// Rules run with drawing off. Pictures are made by tower-nights.js (cloth, tools, chairs), tower-frame.js (the twentieth frame) and tower-glass.js (the panes).
// API: look { beds, tools, mug, photos, frame } for tonight   radio { on, heard[] }   figure { on, seen } the coat at the door   glass { others }   dock null | 'kitchen' | 'lamp'
//      him  true while the fuse marked HIM is out of its place      warm  which bed is warm tonight (1..4)
// Events: rooms:night{look}  radio:on/off  radio:answer{id}  rooms:figure{on}  rooms:glass{others}  torch:dock{at}  torch:full  rooms:him{out}
// Kept: run.flags.saw  which of these he has met. Everything else follows from the night and the hour, so a checkpoint needs nothing.
import { TOP } from '../core/map.js'; import { makeSpots, anchorPos, note } from '../game/lamp-spots.js';
import { makeNights } from './tower-nights.js'; import { makeFrame } from './tower-frame.js'; import { makeGlass } from './tower-glass.js';
const DECK = TOP + 21.6, BEDS = [null, 'made', 'slept', 'wet', 'rope', 'dents'], THREE_AM = [4.9, 5.3];

export default function create(ctx) {
  const S = ctx.state, P = S.player, bus = ctx.bus, V = ctx.THREE.Vector3, v = new V(), w = new V(); let nights = null, frame = null, glass = null, air = null, tick = 0, slow = 0, cam = null;
  const look = { beds: 'made', tools: 'outlines', mug: 'steam', photos: 1, frame: 0 }, radio = { on: false, heard: [], t: 0, next: 0, n: 0 }, figure = { on: false, seen: false, t: 0, away: 0, h: null }, panes = { others: 0, t: 0, away: 9, round: 0 };
  const api = { look, radio, figure, glass: panes, dock: null, him: false, warm: 1, get nights() { return nights; }, get drawn() { return glass; }, get frame() { return frame; } };
  const snd = (n, p, o) => ctx.sys.audio?.play?.(n, { pos: p, ...o }), at = (n, x, y, z) => ctx.sys.tower?.anchor?.(n, new V()) || new V(x, y, z), night = () => S.run.night || 1, saw = (k) => { const f = S.run.flags; (f.saw ||= {})[k] = (f.saw[k] || 0) + 1; }, inT = () => P.room !== 'outside' && P.room !== 'wreck';
  // a small number that is the same for the same run, night and count, and takes nothing from ctx.rng
  const dice = (k) => { let h = (S.run.seed ^ Math.imul(night() * 73 + k, 2654435761)) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };

  api.init = async () => {
    const T = ctx.sys.tower; if (ctx.renderer && T?.ready) { nights = makeNights(ctx, T); frame = makeFrame(ctx, T); glass = makeGlass(ctx, T); }
    const { add } = makeSpots(ctx), an = (n, x, y, z) => anchorPos(ctx, 'tower', n, x, y, z);
    // ---- kitchen: Elias's mug
    add({ id: 'mug', pos: an(['mug'], 1.02, TOP + .8, .09), radius: 1.5, label: 'Touch the mug', when: () => P.room === 'kitchen' && !P.carry, use() { saw('mug'); note(ctx, look.mug === 'cold' ? 'It is cold.' : 'It is still hot.'); snd('click', v.set(1.02, TOP + .8, .09), { gain: .12, rate: .6 }); } });
    // ---- the slot in the front door, when nobody has knocked (story/beats.js has its own for a caller)
    const hole = new V(0, TOP + 1.55, 3.9); add({ id: 'slot.look', pos: hole, radius: 1.7, cone: .965, label: 'Look through the slot', hold: .3, when: () => P.room === 'kitchen' && S.door.open < .1 && S.door.hp > 0 && !P.carry && !ctx.sys.interact?.has?.('door.slot'), use() {
      const T = ctx.sys.tower; T?.slot?.(true); snd('click', hole, { gain: .5, rate: .7 }); let near = false; for (const e of S.enemies) if (!e.gone && !e.inside && Math.hypot(e.x, e.z - 5.3) < 3.2 && e.y < TOP + 3) near = true; saw('slot');
      note(ctx, near ? 'Something wet is leaning on the other side.' : night() === 2 ? 'White. Nothing else.' : 'Nobody. The path, and then the dark.'); ctx.after(5, () => { if (!ctx.sys.interact?.has?.('door.slot')) { T?.slot?.(false); snd('click', hole, { gain: .35, rate: .6 }); } }); } });
    // ---- bunk room: one of the beds is warm. Which one is never said
    for (let i = 1; i <= 4; i++) { const b = at(`bed_${i}_lie`, [0, 1.39, 1.39, -.52, -.52][i], TOP + (i % 2 ? 4.12 : 4.96) + 7.2, i < 3 ? 2.23 : 2.58); add({ id: 'bed.' + i, pos: b, radius: 1.5, label: 'Lay a hand on the bed', hold: .6, when: () => P.room === 'bunk' && !P.carry && S.mode === 'night', use() { const warm = i === api.warm; saw(warm ? 'warmBed' : 'coldBed'); snd('cloth', b, { gain: .35 }); note(ctx, warm ? 'This one is warm.' : look.beds === 'wet' ? 'Cold, and wet through.' : 'Cold.'); if (warm) snd('creak', v.copy(b).setY(b.y + 3.2), { gain: .3, delay: 1.4 }); } }); }
    // ---- radio: on or off. Leave it on and go away, and something answers in his voice
    add({ id: 'radio.power', pos: an(['radio_knob_1', 'radio'], -.9, TOP + 8.4, -2.49), radius: 1.5, label: () => radio.on ? 'Turn the radio off' : 'Turn the radio on', when: () => P.room === 'radio' && night() !== 4, use() { power(!radio.on); } });
    add({ id: 'radio.plug', pos: an(['radio_plug', 'radio_back'], -.17, TOP + 8.3, -3.0), radius: 1.3, label: 'Look behind the radio', hold: .5, when: () => P.room === 'radio', use() { saw('plug'); note(ctx, 'The plug is taped to the back. The tape says "don’t".'); } });
    // ---- service: the fuse that controls nothing
    const fz = at('fuse_8', .96, TOP + 19.6, 2.55); add({ id: 'fuse.him', pos: fz, radius: 1.25, label: () => api.him ? 'Put it back' : 'Pull the fuse marked HIM', hold: .5, when: () => P.room === 'service' && S.lamp.fuses === 4 && !S.lamp.breaker && !P.carry, use() { set(!api.him); saw('him'); snd(api.him ? 'click' : 'switch', fz, { gain: .5 }); if (api.him) ctx.after(1.2, () => note(ctx, 'Nothing goes out.')); } });
    const set = (out) => { api.him = out; nights?.him(out); bus.emit('rooms:him', { out }); }; api.pullHim = set;
    // ---- the flashlight's cradles
    for (const [id, n, x, y, z] of [['kitchen', 'cradle_kitchen', 3.38, TOP + 1.4, 1.43], ['lamp', 'cradle_lamp', -2.36, TOP + 22.75, -.98]]) { const p = at(n, x, y, z); add({ id: 'cradle.' + id, pos: p, radius: 1.7, label: () => api.dock === id ? 'Take the flashlight' : 'Put the flashlight in its cradle', when: () => S.mode === 'night' && (api.dock === id || !api.dock && !P.noLight && P.battery < .97), use() { api.dock === id ? undock() : dock(id, p); } }); }
  };

  function power(on) { if (radio.on === on) return; radio.on = on; radio.t = 0; radio.next = 24 + 14 * dice(500 + radio.n); const p = at('radio_front', -.4, TOP + 8.3, -1.9); p.y = TOP + 8.3; snd('click', p, { gain: .6 }); if (air) { air.stop?.(.3); air = null; } if (on) air = ctx.sys.audio?.play?.('static', { pos: p, gain: .1, loop: true, ref: 1.6 }) || null; bus.emit(on ? 'radio:on' : 'radio:off', {}); }
  function answer() { // his own words, back at him, from a room he has left
    const V_ = ctx.sys.voice, said = (S.run.flags.said || []).map(i => i.length < 3 ? 'reply.n1.' + i : i).filter(i => V_?.line?.(i)), id = radio.n === 0 || !said.length ? said.length ? said[Math.floor(dice(90 + radio.n) * said.length)] : 'copy.radio' : radio.n % 3 === 2 ? 'copy.radio' : said[Math.floor(dice(90 + radio.n) * said.length)]; if (!V_?.line?.(id)) return false;
    radio.n++; radio.heard.push(id); const p = at('radio_front', -.4, TOP + 8.3, -1.9).clone(); p.y = TOP + 8.3; snd('static', p, { gain: .5, ref: 5, loop: false }); ctx.after(.7, () => { if (radio.on) V_.say(id, { pos: p, gain: 1.6, wait: false }); }); if (radio.n === 1) note(ctx, 'someone is talking on the radio, in your voice'); saw('copy'); bus.emit('radio:answer', { id }); return true;
  }
  bus.on('interact:done', (m) => { if (m.id === 'radio.ask' && night() !== 4) power(true); });       // asking June leaves it on

  // ---- cradle
  function dock(id, p) { api.dock = id; P.flash = false; P.noLight = true; nights?.torch(p); snd('click', p, { gain: .6, rate: .8 }); bus.emit('torch:dock', { at: id }); }
  function undock(quiet) { if (!api.dock) return; api.dock = null; P.noLight = false; if (!quiet) { P.flash = true; ctx.sys.audio?.play?.('click', { gain: .5 }); } nights?.torch(null); bus.emit('torch:dock', { at: null }); }

  // ---- 3 am, straight down from the balcony: a yellow coat at the door, looking up
  function door(dt) {
    const h = S.clock.h, high = Math.abs(P.y - DECK) < .8 && Math.hypot(P.x, P.z) > 2.6 && Math.hypot(P.x, P.z) < 4.3, due = S.mode === 'night' && high && h >= THREE_AM[0] && h <= THREE_AM[1] && !figure.gone;
    if (!figure.on) { if (!due) return; for (const e of S.enemies) if (!e.gone && Math.hypot(e.x, e.z - 5.3) < 3.5 && e.y < TOP + 3) return; figure.on = true; figure.t = figure.away = 0; figure.x = .15; figure.z = 5.75; bus.emit('rooms:figure', { on: true }); return; }
    figure.t += dt; const dx = figure.x - P.x, dy = TOP + 1.6 - P.y - P.eye, dz = figure.z - P.z, l = Math.hypot(dx, dy, dz), cp = Math.cos(P.pitch), see = (Math.sin(P.yaw) * cp * dx + Math.sin(P.pitch) * dy - Math.cos(P.yaw) * cp * dz) / l; if (see > .86) { figure.away = 0; if (!figure.seen && see > .93) { figure.seen = true; saw('coat'); } } else figure.away += dt;
    if (!high || figure.seen && figure.away > 1.6 || !due && figure.away > .4) { figure.on = false; figure.gone = figure.seen; bus.emit('rooms:figure', { on: false }); figure.h?.dispose?.(); figure.h = null; }
  }
  function drawDoor() { if (!figure.on || figure.h || !ctx.renderer) { if (figure.h) { w.set(P.x, P.y + P.eye, P.z); figure.h.look?.(w); } return; } const y = ctx.sys.physics?.groundAt?.(figure.x, figure.z, TOP + .6) ?? TOP; figure.h = ctx.sys.humans?.spawn?.('keeper', { pos: v.set(figure.x, y, figure.z), yaw: Math.PI * .02, lod: 1, seed: 41 }) || null; figure.h?.play?.('stand', { loop: true, fade: 0 }); figure.h?.look?.(w.set(P.x, P.y + P.eye, P.z)); }

  // ---- how many of you are in the glass. Only ever counted again while you look somewhere else
  function count(dt) {
    const on = P.room === 'lamp' && S.lamp.level > .3, c = -Math.sin(P.yaw) * P.x + Math.cos(P.yaw) * P.z < -.35 * Math.hypot(P.x, P.z) || Math.hypot(P.x, P.z) < 1.2; // he faces outward
    if (!on) { panes.away = 9; if (panes.others) { panes.others = 0; } return; } if (!c) { panes.away += dt; return; }
    if (panes.away > 4) { const n = night(), r = dice(200 + panes.round++), late = S.clock.h > 4; let k = 0; if (n === 2) k = r < .3 ? 1 : 0; else if (n === 3) k = r < .3 ? 0 : late && r > .7 ? 2 : 1; else if (n === 4) k = r < .25 ? 0 : 2; else if (n >= 5) k = 2 + Math.floor(r * 4); if (n === 2 && !late && panes.round < 3) k = 0; panes.others = k; if (k) { saw('glass'); bus.emit('rooms:glass', { others: k }); } } panes.away = 0;
  }

  api.fixed = (dt) => {
    if (S.mode !== 'night') { if (figure.on) { figure.on = false; figure.h?.dispose?.(); figure.h = null; } return; }
    door(dt); count(dt); if (api.dock) { const was = P.battery; ctx.sys.player?.charge?.(dt); P.flash = false; if (was < 1 && P.battery >= 1) { ctx.sys.audio?.play?.('click', { gain: .35, pos: at(api.dock === 'lamp' ? 'cradle_lamp' : 'cradle_kitchen', 0, TOP, 0) }); bus.emit('torch:full', {}); } }
    if ((slow += dt) < .25) return; const d = slow; slow = 0;
    if (radio.on) { if (P.room === 'radio') radio.t = Math.min(radio.t, 6); else { radio.t += d; if (radio.t > radio.next && !ctx.sys.voice?.busy && S.clock.running) { if (answer()) { radio.t = 0; radio.next = 45 + 50 * dice(40 + radio.n); } else radio.t = radio.next - 5; } } }
    if (api.him && P.room !== 'service') { api.pullHim(false); }      // it is back in its place when he comes up again. He did not put it there
    if (inT() && (tick -= d) < 0) { // what a room says to itself
      const n = night(), y = Math.round((P.y - TOP) / 3.6); tick = 1.3 + 2.2 * dice(Math.floor(ctx.time.now * 3));
      if (n === 4 && P.room === 'service') { tick = .6 + S.clock.h * .5 + tick * .4; snd('tick', at('fusebox_front', .87, TOP + 19.4, 2.3).setY(TOP + 19.4), { gain: .3, rate: .8 + .3 * dice(7 + Math.floor(ctx.time.now)) }); }
      else if (P.room === 'workshop') { tick += 2.5; snd('tick', at('vice', .58, TOP + 4.5, 2.9), { gain: .13, rate: .6 + .5 * dice(3 + Math.floor(ctx.time.now)) }); }
      else if (n === 3 && look.beds === 'wet' && Math.abs(y - 3) <= 1) { const b = 1 + Math.floor(dice(5 + Math.floor(ctx.time.now)) * 4); snd('drip', at(`bed_${b}_lie`, 0, TOP + 11, 2.4), { gain: P.room === 'bunk' ? .4 : .2, ref: 2 }); tick *= .7; }
      else if (P.room === 'bunk') { tick += 7; if (dice(9 + Math.floor(ctx.time.now)) < .5) snd('creak', at(`bed_${api.warm}_lie`, 0, TOP + 11, 2.4), { gain: .12, rate: 1.5 }); }
    }
  };
  api.update = (dt) => { drawDoor(); frame?.update(dt); glass?.update(dt, panes.others); };
  api.reset = () => {
    const n = night(); undock(true); power(false); Object.assign(radio, { heard: [], t: 0, n: 0 }); if (figure.h) figure.h.dispose?.(); Object.assign(figure, { on: false, seen: false, gone: false, t: 0, away: 0, h: null }); Object.assign(panes, { others: 0, away: 9, round: 0 }); tick = 2; slow = 0;
    Object.assign(look, { beds: BEDS[Math.min(5, n)], tools: n === 2 ? 'size' : 'outlines', mug: n >= 5 ? 'cold' : 'steam', photos: n >= 5 ? 20 : n, frame: Math.min(4, n - 1) }); api.warm = n === 2 ? 3 : 1 + Math.floor(dice(1) * 4);
    if (api.him) api.pullHim(false); nights?.set(n, look); frame?.set(look.frame); glass?.reset(); if (n === 4) ctx.sys.tower?.setRoomLight?.('kitchen', 0);      // lit only by the stove
    bus.emit('rooms:night', { look });
  };
  return api;
}
