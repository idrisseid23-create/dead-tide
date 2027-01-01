// The beam: where it points, how fast it turns, what it touches. Reads and writes state.lamp.beam only.
//
// beam = { yaw, pitch, locked, held, mirror, mirrorK 0..1, shaft, shaftT, half (metres wide /2 at the lens), spread (half width gained per metre),
//          dx,dy,dz (unit direction), ox,oy,oz (where the light leaves the tower: the lens, or the rail mirror), gx,gz (where it meets the sea, y = 0), strip, target }
//   plain     straight from the lens, a round spot.
//   mirror    under -30 the brass mirror on the rail swings in and the light leaves from there. The beach lies 33 to 39 degrees down, so down to -40 it still
//             throws the round spot, out to the sand. strip: under -40 it lays a band about 5 m wide down the wall on that side and over the ground out to 35 m.
//   shaft     'down' = aimed down the weight shaft, or a floor id while that floor's mirror throws it.
import { LAMP_Y, TOP, ROOMS, outerRadius, MIRROR_FLOORS } from '../core/map.js';
import { LAMP } from './lamp-rules.js';
const D = Math.PI / 180, LAMP_FLOOR = TOP + 21.6;
export const MIRROR_AT = -30 * D, STRIP_AT = -40 * D, STRIP_OUT = 35; const RAIL = 3.9, WALL_R = 4.6;   // the mirror's place out on the gallery rail
const W0 = .7, SPREAD = .036, STRIP_HALF = 2.5;   // 0.7 m at the lens, 2.5 m (5 m across) at the beach, 50 m away
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrap = (a) => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };

export function makeBeam(ctx) {
  const S = ctx.state, L = S.lamp, B = L.beam;
  const cmd = { on: false, yaw: 0, pitch: 0 }; let idle = 0, him = null;
  const wide = () => S.run.upgrades.wideLens ? 1.4 : 1;
  Object.assign(B, { held: false, strip: false, mirrorK: 0, shaftT: 0, half: W0, spread: SPREAD, dx: 1, dy: 0, dz: 0, ox: 0, oy: LAMP_Y, oz: 0, gx: 0, gz: 0 });

  function setMirror() {
    const was = B.mirror; B.mirror = B.pitch < MIRROR_AT - (was ? -.4 * D : 0);
    B.strip = B.pitch < STRIP_AT - (B.strip ? -.4 * D : 0); if (B.mirror !== was) ctx.bus.emit('beam:mirror', { on: B.mirror });
  }
  function derive() { // everything other systems draw or test with
    const cy = Math.cos(B.yaw), sy = Math.sin(B.yaw), cp = Math.cos(B.pitch), sp = Math.sin(B.pitch);
    B.dx = sy * cp; B.dy = sp; B.dz = -cy * cp; B.half = W0 * wide(); B.spread = SPREAD * wide();
    if (B.strip) { B.ox = sy * WALL_R; B.oy = LAMP_Y - .9; B.oz = -cy * WALL_R; } else { const k = B.mirror ? RAIL / cp : 0; B.ox = B.dx * k; B.oy = LAMP_Y + B.dy * k; B.oz = B.dz * k; }   // off the mirror, but on the same line: the light lands where the lens would have put it
    const far = B.pitch < -.6 * D ? Math.min(3000, LAMP_Y / -Math.tan(B.pitch)) : 3000;
    B.gx = sy * far; B.gz = -cy * far; B.target = classify(far);
  }
  function classify(far) {
    if (B.shaft) return 'inside';
    if (B.strip) return 'wall';
    if (onDeep() > .3) return 'deep';
    if (Math.hypot(B.gx - 39, B.gz - 12) < 16) return 'beach';
    if (Math.hypot(B.gx + 6, B.gz - 42) < 12) return 'dock';
    for (let i = 0; i < S.ships.length; i++) { const s = S.ships[i]; if (!s.gone && (s.lit > .2 || s.markLit > .2)) return 'ship'; }
    return far < 52 ? 'rock' : 'sea';
  }
  // The deep: the sea over the animal's neck, north of the cliffs, 55 to 260 m out.
  function onDeep() {
    if (B.shaft || B.pitch > -6.4 * D || B.pitch < -30 * D) return 0;
    const far = LAMP_Y / -Math.tan(B.pitch), a = Math.abs(wrap(B.yaw));
    return (1 - sm(38 * D, 46 * D, a)) * sm(48, 58, far) * (1 - sm(240, 275, far));
  }
  return {
    reset() { cmd.on = false; idle = 0; him = null; Object.assign(B, { yaw: 1.57, pitch: -6 * D, locked: false, held: false, mirror: false, strip: false, mirrorK: 0, shaft: null, shaftT: 0 }); derive(); },
    cmd, derive,
    get turn() { return (S.run.upgrades.gearing ? LAMP.turnGeared : LAMP.turn) * D; },
    aim(yaw, pitch) { cmd.on = true; cmd.yaw = yaw; cmd.pitch = clamp(pitch, -88 * D, 12 * D); B.locked = false; },
    // Point at a place in the world. Near ground and the walls are reached by the mirror strip.
    aimAt(x, y, z) {
      const h = Math.hypot(x, z), yaw = Math.atan2(x, -z); let p = Math.atan2(y - LAMP_Y, h);
      if (y < LAMP_Y - 2 && h < STRIP_OUT && p < -30 * D) p = Math.min(p, -45 * D);
      this.aim(yaw, p); return p;
    },
    get settled() { return !cmd.on; },
    step(dt) {
      if (B.shaftT > 0) { if (him && !him.gone) B.yaw = Math.atan2(him.x, -him.z); B.shaftT -= dt; if (B.shaftT <= 0) B.shaft = B.shaft && 'down'; }
      let ty = B.yaw, tp = B.pitch, move = false;
      if (B.shaft) { idle = 0; }
      else if (cmd.on) { ty = cmd.yaw; tp = cmd.pitch; move = true; idle = 0; }
      else if (B.held && !B.locked) { ty = S.player.yaw; tp = clamp(S.player.pitch, -88 * D, 12 * D); move = true; idle = 0; }
      else if (!B.locked) { // nobody at the wheel: after a moment the clockwork carries it slowly round, just under the horizon
        idle += dt; if (idle > 3) { const k = Math.min(1, (idle - 3) / 3); B.yaw = wrap(B.yaw + 6 * D * k * dt); B.pitch += clamp(-5 * D - B.pitch, -8 * D * dt, 8 * D * dt); }
      } else idle = 0;
      if (move) { // one speed for the whole turn, easing in at the end
        const a = wrap(ty - B.yaw), b = tp - B.pitch, d = Math.hypot(a, b), max = this.turn * dt, go = Math.min(d, max, d * 9 * dt + .0006);
        if (d > 1e-5) { B.yaw = wrap(B.yaw + a / d * go); B.pitch += b / d * go; }
        if (cmd.on && d < .004) cmd.on = false;
      }
      setMirror(); B.mirrorK = clamp(B.mirrorK + (B.strip ? dt : -dt) / .4, 0, 1); derive();
    },
    onDeep: () => L.level > 0 ? onDeep() : 0,
    // 0..1: how much full-strength light falls on a ball at pos. Includes the lamp's level, so 1 means "one second of beam time per second".
    hits(pos, r = .4) {
      if (L.level <= 0) return 0;
      const x = pos.x, y = pos.y, z = pos.z, h = Math.hypot(x, z), inside = y > TOP - 5 && y < LAMP_FLOOR && h < outerRadius(Math.max(TOP, y)) - .35;
      if (B.shaft) { // indoors only
        if (!inside) return 0;
        if (B.shaft === 'down') return h < .5 + r ? L.level : 0;
        for (let i = 0; i < ROOMS.length; i++) { const q = ROOMS[i]; if (q.id === B.shaft) return y > q.y - .6 && y < q.y + q.h ? L.level : 0; }
        return 0;
      }
      if (inside) return 0;                                   // stone stops it
      const sy = Math.sin(B.yaw), cy = Math.cos(B.yaw);
      if (B.strip) {
        if (B.mirrorK < .6 || y > LAMP_Y - 1.2) return 0;
        const f = x * sy - z * cy, w = STRIP_HALF * wide(); if (f <= 0) return 0;
        return L.level * (1 - sm(w * .9, w * 1.1 + r, Math.abs(x * cy + z * sy))) * (1 - sm(STRIP_OUT, STRIP_OUT + 2 + r, f));
      }
      const dy = y - LAMP_Y, t = x * B.dx + dy * B.dy + z * B.dz;
      if (t <= 0) return 0;
      if (dy < -1.9 && dy / h < -.9) return 0;                // the gallery floor and the tower's own shoulder hide what is close below
      const px = x - t * B.dx, py = dy - t * B.dy, pz = z - t * B.dz, w = B.half + t * B.spread;
      return L.level * (1 - sm(w * .9, w * 1.1 + r, Math.sqrt(px * px + py * py + pz * pz)));
    },
    // In the lamp room itself: the lens burns whoever it faces, whatever the height of the beam. Full within 25 degrees, nothing past 40.
    lens(x, z) { if (B.shaft || L.level <= 0) return 0; return L.level * (1 - sm(25 * D, 40 * D, Math.abs(wrap(Math.atan2(x, -z) - B.yaw)))); },
    // ---- the weight shaft (Night 5)
    shaftReady() { const m = S.run.mirrors; return m.workshop || m.bunk || m.service; },
    shaft(on) { if (on && !this.shaftReady()) return false; B.shaft = on ? 'down' : null; B.shaftT = 0; if (on) { B.locked = false; cmd.on = false; } ctx.bus.emit('beam:shaft', { on, floor: null }); return true; },
    // Throw it at him. Works only while he stands on a floor with a mended, unused mirror. Each mirror works once, for 4 s.
    fire(floor) {
      if (B.shaft !== 'down' || L.level <= 0) return false;
      let he = null; for (const e of S.enemies) if (e.type === 'crowe' && !e.gone) he = e;
      if (!floor && he) floor = he.state === 'climb' ? ROOMS[(he.floor ?? 0) + 1]?.id : null;       // the floor he last reached: on the stairs above it the mirror still finds his back
      if (!MIRROR_FLOORS.includes(floor) || !S.run.mirrors[floor] || L.mirrorUsed[floor]) { ctx.bus.emit('beam:shaft', { on: true, floor: null, miss: true }); return false; }
      L.mirrorUsed[floor] = true; B.shaft = floor; B.shaftT = 4; him = he; if (he) B.yaw = Math.atan2(he.x, -he.z); derive(); ctx.bus.emit('beam:shaft', { on: true, floor });
      const en = ctx.sys.enemies; if (he) en?.TYPES?.crowe?.mirror?.(he, floor, 4, en, ctx);      // 4 s of light, and he stands still for 8
      return true;
    },
  };
}
