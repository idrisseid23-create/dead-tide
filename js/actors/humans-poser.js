// One full pose of a person: a turn for every bone, where the hips are, jaw, lids and eyes. Angles in degrees, signs as in humans-pose.js.
// API: makePoser(THREE) -> class Poser(human) { clear copy set add turn limb hand pose write mix }   SIDE, LR, FNG: bone names by side
import { POSES, HANDS } from './humans-pose.js';
const D = Math.PI / 180; export const LR = ['L', 'R'];
// Bone names are looked up, never glued together, so a frame makes no garbage
export const SIDE = { L: {}, R: {} }, FNG = { L: [], R: [] }; for (const S of LR) { for (const b of ['shoulder', 'arm', 'fore', 'twist', 'hand', 'thigh', 'shin', 'foot', 'toe', 'lid', 'eye']) SIDE[S][b] = b + S; for (let f = 1; f < 6; f++) FNG[S].push([1, 2, 3].map(j => `f${f}${S}_${j}`)); }
export function makePoser(THREE) {
  const V = () => new THREE.Vector3(), e1 = new THREE.Euler(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  class Poser { // one full pose: a turn for every bone and where the hips are
    constructor(h) { this.h = h; this.q = new Float32Array(h.list.length * 4); this.p = V(); this.clear(); }
    clear() { const q = this.q; q.fill(0); for (let i = 3; i < q.length; i += 4) q[i] = 1; this.p.set(0, 0, 0); this.jaw = 0; this.lift = 0; this.lids = this.h.lidBase; this.eyeX = this.eyeY = 0; return this; }
    copy(o) { this.q.set(o.q); this.p.copy(o.p); this.jaw = o.jaw; this.lift = o.lift; this.lids = o.lids; this.eyeX = o.eyeX; this.eyeY = o.eyeY; return this; }
    // limbs turn x (forward), then z (out from the body), then y (about their own length)
    set(bone, x = 0, y = 0, z = 0) { const i = this.h.index[bone]; if (i === undefined) return this; e1.set(x * D, y * D, z * D, 'XZY'); q1.setFromEuler(e1); q1.toArray(this.q, i * 4); return this; }
    add(bone, x = 0, y = 0, z = 0) { const i = this.h.index[bone]; if (i === undefined) return this; e1.set(x * D, y * D, z * D, 'XZY'); q1.setFromEuler(e1); q2.fromArray(this.q, i * 4).multiply(q1).toArray(this.q, i * 4); return this; }
    turn(i, x, y, z) { e1.set(x * D, y * D, z * D, 'XZY'); q1.setFromEuler(e1).toArray(this.q, i * 4); } // the same by number
    lift = 0; // metres the crab's body sinks
    // mirrored limb: +y turns outward, +z lifts away from the body, on both sides
    limb(b, s, x = 0, y = 0, z = 0) { if (b === 'hand') this.set(SIDE[s].twist, 0, (s === 'L' ? y : -y) * .5, 0); return s === 'L' ? this.set(SIDE.L[b], x, y, -z) : this.set(SIDE.R[b], x, -y, z); }
    hand(s, name, k = 1) { const H = HANDS[name] || HANDS.rest, g = s === 'L' ? 1 : -1; for (let f = 0; f < 5; f++) for (let j = 0; j < 3; j++) { const c = H.curl[f][j] * k, sp = j === 0 ? (H.spread?.[f] || 0) * k : 0; if (f) this.set(FNG[s][f][j], sp, 0, c * g); else this.set(FNG[s][0][j], c * .55 + (j ? 0 : sp), 0, c * g * .62); } return this; }
    pose(name) { const c = this.h.compiled(name); return c ? this.copy(c) : this; }
    write(name) { // a named pose as written in humans-pose.js
      const P = POSES[name]; if (!P) return this; if (P.base) this.write(P.base); else this.clear();
      for (const k in P) { const v = P[k]; if (k === 'base' || k === 'meta') continue; if (k === 'jaw') this.jaw = v; else if (k === 'lids') this.lids = v; else if (k === 'eyes') { this.eyeX = v[0]; this.eyeY = v[1]; } else if (k === 'up') this.p.set(v[0] * this.h.size, v[1] * this.h.size, v[2] * this.h.size); else if (k === 'hand' && typeof v === 'string') { this.hand('L', v); this.hand('R', v); } else if (k === 'handPoseL') this.hand('L', v); else if (k === 'handPoseR') this.hand('R', v); else if (this.h.index[k] !== undefined) { if (/[LR]$/.test(k)) this.limb(k.slice(0, -1), k.slice(-1), v[0], v[1], v[2]); else this.set(k, v[0], v[1], v[2]); } else { this.limb(k, 'L', v[0], v[1], v[2]); this.limb(k, 'R', v[0], v[1], v[2]); } }
      return this;
    }
    mix(o, t) { const a = this.q, b = o.q; for (let i = 0; i < a.length; i += 4) { let d = a[i] * b[i] + a[i + 1] * b[i + 1] + a[i + 2] * b[i + 2] + a[i + 3] * b[i + 3], s = d < 0 ? -t : t, r = 1 - t, x = a[i] * r + b[i] * s, y = a[i + 1] * r + b[i + 1] * s, z = a[i + 2] * r + b[i + 2] * s, w = a[i + 3] * r + b[i + 3] * s, l = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1); a[i] = x * l; a[i + 1] = y * l; a[i + 2] = z * l; a[i + 3] = w * l; } this.p.lerp(o.p, t); this.jaw += (o.jaw - this.jaw) * t; this.lift += (o.lift - this.lift) * t; this.lids += (o.lids - this.lids) * t; this.eyeX += (o.eyeX - this.eyeX) * t; this.eyeY += (o.eyeY - this.eyeY) * t; return this; }
  }
  return Poser;
}
