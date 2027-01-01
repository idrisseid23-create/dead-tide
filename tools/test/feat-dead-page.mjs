// The checks of feat-dead.mjs. Runs inside the page. Everything goes through the game's own rules: spawn, step, hit, hold, and read what came out.
import * as crowd from './feat-dead-enemies.mjs'; import * as rest from './feat-dead-rules.mjs'; import * as ppl from './feat-dead-people.mjs';
const D = window.DT, S = D.state, P = S.player;
export const LOG = [], SND = [], SAID = [];
const emit = D.bus.emit; D.bus.emit = function (n, d) { LOG.push({ t: D.time.now, n, d: d && typeof d === 'object' ? { ...d } : d }); return emit.call(D.bus, n, d); };
const A = D.sys.audio, play = A?.play; if (play) A.play = function (n, o) { SND.push({ t: D.time.now, n, p: o?.pos ? { x: o.pos.x, y: o.pos.y, z: o.pos.z } : null }); return play.call(A, n, o); };
const W = D.sys.voice, say = W?.say; if (say) W.say = function (id, o) { SAID.push({ t: D.time.now, id }); return say.call(W, id, o); };
export const T = {
  D, S, P, E: D.sys.enemies, B: D.sys.bodies, L: D.sys.lamp, N: D.sys.ships, LOG, SND, SAID,
  clear() { LOG.length = SND.length = SAID.length = 0; }, ev: (n) => LOG.filter(x => x.n === n), now: () => D.time.now,
  keys(o) { D.sys.input.drive(o ? { mx: 0, mz: 0, sprint: false, crouch: false, walk: false, use: false, ...o } : null); },
  async arena(n = 1, h = .5) { D.sys.input.drive(null); D.dbg.night(n, h); await D.advanceA(1); S.clock.running = false; T.E.clear(true); P.hp = 100; P.frozen = false; S.lamp.cap = 1; if (D.renderer && !D.renderer.stub) { D.draw(1 / 60); D.draw(1 / 60); } T.god = true; T.clear(); },
  // run s seconds, or until f() is true. Gives back the seconds that passed
  async run(s, f) { const n = Math.round(s * 60); for (let i = 0; i < n; i++) { D.advance(1 / 60); if (T.god && P.caught <= 0) P.hp = 100; if (i % 8 === 0) { await null; await null; } if (f?.()) return (i + 1) / 60; } return f ? Infinity : s; },
  put(x, z, yaw = 0, y) { D.sys.player.teleport(x, y ?? D.sys.physics.terrain(x, z), z, yaw, 0); }, far() { T.put(-20, 12); },
  beam(x, y, z) { T.L.aimAt(x, y, z); }, away() { T.L.aim(0, -.2); },
  r: (x, d = 2) => +(+x).toFixed(d), dist: (a, b = P) => Math.hypot(a.x - b.x, a.z - b.z),
};
export async function run(group) { if (group === 'people' && !D.renderer) D.renderer = { stub: true };      // plain node: people are made and moved as if they were drawn
  const out = [], list = { ...crowd, ...rest, ...ppl }[group]; if (!list) return [['THREW', false, 'no group ' + group]]; for (const [id, f] of Object.entries(list)) { try { const [ok, proof] = await f(T); out.push([id, !!ok, proof]); } catch (e) { out.push([id, false, 'THREW ' + (e.stack || e).slice(0, 400)]); } } return out; }
