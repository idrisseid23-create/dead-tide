// Scenes used on more than one night: a bell and a body, Annie standing somewhere, somebody at the front door.
import { TOP } from '../core/map.js';
// One thing you can use, for as long as the scene lasts. Returns remove()
export function addSpot(api, d) { const { ctx } = api, off = ctx.sys.interact?.add?.(d) ?? (ctx.workSpots?.set(d.id, d), () => ctx.workSpots?.delete(d.id)); api.onEnd(() => off?.()); return off; }
// The bell rings, a body comes in. line: what June says. Returns the body when it has been dealt with (phase logged or lost).
export function* bell(api, who, kind, { line = null, wait = 2, opts = {}, log = true } = {}) { const b = api.ctx.sys.bodies?.spawn?.(who, kind, opts); yield () => !b || b.phase !== 'washing'; yield wait; if (line) yield api.say(line); if (!b) return null; yield () => b.phase === 'logged' || b.phase === 'lost' || b.phase === 'saved' || b.phase === 'died'; if (log && b.phase === 'logged') api.log(`${b.name}. Logged and locked.`); return b; }
// Annie at a spot, back to you or facing you, water running from her sleeves. Goes when you come close, look away after she has spoken, or time runs out.
// She does not speak to a keeper without the coat. With Joss's button in your pocket she waits for you to give it to her. more: a second line, if you stay.
export function* annie(api, { x, y, z, yaw = 0, pose = 'stand', line = null, more = null, near = 4.5, until = 60, hum = false, coat = true, give = true }) {
  const { ctx, state } = api, V = ctx.THREE.Vector3, P = state.player, f = state.run.flags, at = new V(x, y, z), head = new V(x, y + (pose === 'sit_edge' ? .75 : 1.05), z), a = ctx.sys.humans?.spawn?.('annie', { pos: at, yaw, lod: 0 }); a?.pose?.(pose); api.onEnd(() => a?.dispose?.()); ctx.bus.emit('annie', { x, y, z, night: state.run.night });
  const dist = () => Math.hypot(P.x - x, (P.y - y) * 1.4, P.z - z), facing = () => { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz) || 1; return (Math.sin(P.yaw) * dx - Math.cos(P.yaw) * dz) / d; };
  const water = api.run((function* () { for (;;) { ctx.sys.particles?.burst?.('drip', head, { n: 2, spread: .22 }); if (dist() < 12) api.sound('drip', { pos: head, gain: .5 }); yield .4 + ctx.rng() * .3; } })(), 'annie water'), end = ctx.time.now + until; if (hum) api.sound('tune', { pos: head, gain: .22, rate: 1.5 });
  let spoke = false, given = false; const has = () => give && !!state.run.items.button && !f.buttonGiven && P.coat, off = give ? addSpot(api, { id: 'annie.button', pos: new V(x, head.y - .25, z), radius: 2.6, label: 'Give her the button', hold: .8, when: () => spoke && !given && has(), use() { given = true; } }) : null;
  yield () => dist() < near && facing() > .5 || ctx.time.now > end;
  if (ctx.time.now <= end && line) {
    if (coat && !P.coat) { api.caption('she looks at your sleeves, and does not say anything'); f.annieSilent = state.run.night; yield 5; }
    else {
      yield .9; a?.look?.(ctx.camera.position); yield api.say(line, { pos: head }); spoke = true; let said = false, t = ctx.time.now + 2.2;
      yield () => { if (more && !said && !has() && ctx.time.now > t) { said = true; t = 1e9; if (dist() < near * 1.6) api.say(more, { pos: head }); } return given || (has() ? dist() > near * 2.4 || ctx.time.now > end + 40 : facing() < .1 || dist() < 1.4 || dist() > near * 2.2 || ctx.time.now > end + 15); };
      if (given) { yield* button(api, pose === 'stand' ? a : null, head); yield () => facing() < .1 || dist() > near * 2.2 || ctx.time.now > end + 60; }
    }
  }
  off?.(); water.stop(); a?.dispose?.(); api.sound('splash_small', { pos: at, gain: .2 }); ctx.sys.tower?.puddle?.(x, y, z); return spoke;
}
// Joss held on to it for sixty years. So did she.
function* button(api, a, head) {
  const { ctx, state } = api; state.run.flags.buttonGiven = true; delete state.run.items.button; a?.play?.('offer', { loop: false }); api.sound('click', { pos: head, gain: .3 }); yield 1.4; yield api.say('annie.button', { pos: head });
  ctx.sys.bodies?.name?.(27, 'button'); ctx.bus.emit('achievement', { id: 'hold_on' }); api.log('I gave her the button. She shut her hand on it. Annie Crowe. I wrote her down.'); yield 1.2; a?.pose?.('stand', .6);
}
// Somebody comes up from the dock on foot and in at the front door, like a person who lives here. Barred: he goes up the wall like the others.
// stop: nobody else sets out once this is true. Returns the one who came.
export function walksIn(api, i = 0, { stop = null, at = null } = {}) {
  const { ctx, state } = api, E = ctx.sys.enemies, D = state.door, e = E?.spawn?.('climber', { angle: Math.PI + Math.sin(i * 2.3) * .22, planned: true, walks: true }); if (!e) return null; if (at) { e.x = at[0]; e.z = at[1]; e.y = TOP; E.go(e, 'walk'); }
  api.run((function* () {
    const off = () => e.gone || stop?.() || !['swim', 'walk'].includes(e.state); yield () => off() || e.state === 'walk' && Math.hypot(e.x, e.z - 7) < 9; if (off() || D.barred && D.hp > 0) return; E.go(e, 'door');
    yield () => e.gone || e.state !== 'door' || Math.hypot(e.x, e.z - 5.1) < 2.6; if (e.gone || e.state !== 'door' || D.open > .5) return; if (D.barred) return; ctx.sys.spots?.door?.(1); yield 7; if (!stop?.()) ctx.sys.spots?.door?.(0);
  })(), 'comes in'); return e;
}
// Three knocks at the front door and someone outside. who: 'passenger' | 'castaway' | 'crowe'. Resolves to 'in' | 'away' | 'none' | 'self' (he let himself in)
export function* caller(api, { who, lines, wait = 40, model = who, onSpawn = null }) {
  const { ctx, state } = api, P = state.player, V = ctx.THREE.Vector3, door = new V(0, TOP + 1.2, 4.2), mouth = new V(0, TOP + 1.62, 5.4), D = state.door, off = []; let asked = 0, out = null, talking = false, e = null, h = null;
  for (let i = 0; i < 3; i++) { api.sound('knock_door', { pos: door, gain: 1 }); if (!i) api.caption('somebody is knocking at the front door'); yield 1.3; }
  if (who === 'passenger' || who === 'castaway') { e = ctx.sys.enemies?.spawn?.(who, who === 'castaway' ? { model } : {}); onSpawn?.(e); } else h = ctx.sys.humans?.spawn?.(model, { pos: new V(0, TOP, 5.7), yaw: 0, lod: 0 }); h?.pose?.('stand'); api.onEnd(() => h?.dispose?.());
  yield 1; api.run((function* () { yield api.say(lines.knock, { pos: mouth }); })(), 'caller');
  const add = (d) => off.push(addSpot(api, d)); add({ id: 'door.slot', pos: new V(0, TOP + 1.55, 3.9), radius: 2.1, label: 'Look through the slot', hold: .3, when: () => !out && !talking && P.room === 'kitchen', use() { talking = true; } });
  let left = wait, said = false; while (!out) {
    yield .1; left -= .1; if (e?.gone || (e && e.state !== 'door')) { out = 'hit'; break; } if (D.open > .6 && P.room === 'kitchen') { out = 'in'; break; }
    if (talking) {
      ctx.sys.tower?.slot?.(true); ctx.sys.player?.freeze?.(true, { look: true }); api.sound('click', { pos: door }); yield .5; while (!out) {
        const list = [...(asked < 2 ? [asked ? ['b', 'Why aren’t you wet?'] : ['a', 'Which ship are you from?']] : []), ['c', 'Go away.'], ['d', 'Come in.']];      // never more than three to pick from
        const i = yield api.choice(list.map(q => q[1]), { timeout: 14 }), k = i >= 0 ? list[i][0] : 'x'; if (k !== 'x') (state.run.flags.said ||= []).push('reply.door.' + k); yield .5;
        if (k === 'a') { asked++; yield api.say(lines.ship, { pos: mouth }); } else if (k === 'b') { asked++; yield api.say(lines.wet, { pos: mouth }); } else if (k === 'c') { out = 'away'; if (lines.away) yield api.say(lines.away, { pos: mouth }); } else if (k === 'd') out = 'in'; else break;
      } ctx.sys.player?.freeze?.(false); ctx.sys.tower?.slot?.(false); talking = false;
    }
    if (left < 18 && !said && !out) { said = true; if (lines.wait) yield api.say(lines.wait, { pos: mouth }); } if (left <= 0 && !out) out = D.barred || who !== 'passenger' ? 'none' : 'self';
  }
  for (const o of off) o?.(); if (out === 'in' || out === 'self') { D.barred = false; ctx.sys.spots?.door?.(1); ctx.sys.tower?.bar?.(false); if (out === 'self') api.caption('the front door opens. You had not barred it'); yield 1.1; if (lines.in) yield api.say(lines.in, { pos: mouth }); if (e && !e.gone) { ctx.sys.enemies.go(e, 'in'); } api.run((function* () { yield 7; ctx.sys.spots?.door?.(0); })(), 'door shuts'); } else if (e && !e.gone && e.state === 'door') ctx.sys.enemies.go(e, 'away');
  return { out, e, h, asked };
}
export const PASSENGER = (wet) => ({ knock: wet ? 'passenger.n2.wet' : 'passenger.n2.knock', ship: 'passenger.ship', wet: 'passenger.dry', away: 'passenger.away', wait: 'passenger.wait', in: 'passenger.thanks' });
export const CASTAWAY = (n) => ({ knock: 'castaway.' + n, ship: `castaway.${n}.ship`, wet: `castaway.${n}.ship`, away: null, wait: null, in: `castaway.${n}.in` });
