// The shape of Black Rock. Pure functions of (x, z): the picture, the physics and the feet all use these.
import { PLACES, PATHS, BEACH } from '../core/map.js';
// Coast as radius by angle (0 = east, turning towards south), before noise. 16 even steps.
//              E    ESE   SE   SSE   S    SSW   SW   WSW   W    WNW   NW   NNW   N    NNE   NE   ENE
const R = [45.5, 45.5, 49, 44, 39, 38.5, 42, 46, 49, 50, 49, 44.5, 42.5, 43, 46, 46.5];
const TAU = Math.PI * 2;
const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function hash(x, z) { let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
export function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), u = x - xi, v = z - zi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const p = hash(xi, zi), q = hash(xi + 1, zi), r = hash(xi, zi + 1), s = hash(xi + 1, zi + 1);
  return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b;
}
export const fbm = (x, z) => noise(x, z) * .5 + noise(x * 2.03 + 7.1, z * 2.03 - 3.3) * .25 + noise(x * 4.1 - 2.7, z * 4.1 + 9.2) * .15 + noise(x * 8.3, z * 8.3) * .1;
// How much a compass direction is beach (east side only).
const beachSide = (x, z) => {
  if (x < 20) return 0;
  const off = Math.max(0, x - 44), w = 4.5 + off * .9, k = (noise(x * .35, z * .35 + 60) - .5) * 3; // ragged ends, melting into the seabed offshore
  return sm(-1 - w, -1, z + k) * (1 - sm(22.5, 22.5 + w, z + k));
};
function radius(a) {
  let t = ((a / TAU) % 1 + 1) % 1 * 16; const i = Math.floor(t), f = t - i, k = (1 - Math.cos(f * Math.PI)) / 2;
  return R[i % 16] * (1 - k) + R[(i + 1) % 16] * k;
}
// Metres inside the coast at mean sea level; negative out at sea.
export function coast(x, z) {
  const a = Math.atan2(z, x), b = beachSide(x, z), wob = (fbm(x * .11 + 40, z * .11) - .5) * 9 + (fbm(x * .4, z * .4 + 20) - .5) * 2.2;
  return radius(a) - Math.hypot(x, z) + wob * (1 - b * .93);
}
function segD(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}
export function pathDist(x, z) {
  let d = 99; for (let i = 0; i < PATHS.length; i++) { const p = PATHS[i]; for (let k = 0; k < p.length - 1; k++) { const s = segD(x, z, p[k], p[k + 1]); if (s < d) d = s; } }
  return d;
}
export const pathAt = (x, z) => 1 - sm(.95, 1.45, pathDist(x, z) + (noise(x * 1.7, z * 1.7) - .5) * .35);
export const beachAt = (x, z) => beachSide(x, z) * sm(-16, -12, coast(x, z)) * (1 - sm(12.2, 14, coast(x, z)));
const ANCH = Object.keys(PLACES).filter(k => PLACES[k][2] > 1.5 && k !== 'bell').map(k => PLACES[k]);
function plateau(x, z) { // smooth blend of every place's height
  let s = 0, w = 0; for (let i = 0; i < ANCH.length; i++) { const p = ANCH[i], d = Math.max(0, Math.hypot(x - p[0], z - p[1]) - p[3] * .9), k = 1 / (d * d * d * .02 + d * d * .1 + .05); s += p[2] * k; w += k; }
  return s / w;
}
function pad(x, z) { // 1 on building pads
  let m = 0; for (let i = 0; i < ANCH.length; i++) { const p = ANCH[i]; const v = 1 - sm(p[3], p[3] + 2.2, Math.hypot(x - p[0], z - p[1])); if (v > m) m = v; } return m;
}
// Broken stone: every cell is a flat tilted face, so edges are sharp where faces meet. About -.5..+.5.
function facet(x, z, salt) {
  const xi = Math.floor(x), zi = Math.floor(z); let best = 9, v = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
    const cx = xi + i, cz = zi + j, r = hash(cx + salt, cz - salt), q = hash(cx * 3 + 7 + salt, cz * 3 - 5), dx = cx + .1 + r * .8 - x, dz = cz + .1 + q * .8 - z, d = dx * dx + dz * dz;
    if (d < best) { best = d; v = (r * 7.31 % 1 - .5) * .7 + dx * (q * 5.17 % 1 - .5) * 1.1 + dz * (r * 3.77 % 1 - .5) * 1.1; }
  }
  return v;
}
// 1 on bare rock, 0 where soil and grass lie on top. Same noise as surfaceAt.
export function bareAt(x, z, d = coast(x, z)) { return 1 - sm(5.5, 9, d) * sm(.44, .53, fbm(x * .16 + 11, z * .16 - 4)); }
// Ramps: paths run at an even grade between the places they join, instead of over the cliff edges.
const KEY = (p) => p[0] + ',' + p[1], PH = new Map(), nearSeg = { d: 99, h: 0 };
{
  const fixed = [['0,7', 7.2], ['-6,31', 1.9], ['-21,-2', 6.6], ['33,12', 1.3], ['33,-3.5', 1.8], ['22.5,29', 4.2], ['6.5,20', 6.6], ['-12,15', 7.8], ['-8.5,-16', 7.5], ['-20,-21', 7.8], ['16,-17', 6]], F = new Map(fixed), links = [];
  for (const p of PATHS) for (let k = 0; k < p.length; k++) { PH.set(KEY(p[k]), F.get(KEY(p[k])) ?? 6); if (k) links.push([KEY(p[k - 1]), KEY(p[k]), Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1])]); }
  for (let n = 0; n < 400; n++) for (const k of PH.keys()) { if (F.has(k)) continue; let s = 0, w = 0; for (const [a, b, l] of links) if (a === k || b === k) { s += PH.get(a === k ? b : a) / l; w += 1 / l; } PH.set(k, s / w); }
}
const SEGS = PATHS.flatMap(p => p.slice(1).map((b, k) => ({ a: p[k], b, ha: PH.get(KEY(p[k])), hb: PH.get(KEY(b)), l2: (b[0] - p[k][0]) ** 2 + (b[1] - p[k][1]) ** 2 })));
for (const g of SEGS) { // the slope starts at the rim of a building pad, not in its middle
  const on = (t) => { const x = g.a[0] + (g.b[0] - g.a[0]) * t, z = g.a[1] + (g.b[1] - g.a[1]) * t; return ANCH.some(p => Math.hypot(x - p[0], z - p[1]) < p[3]); };
  g.t0 = 0; g.t1 = 1; while (g.t0 < .7 && on(g.t0)) g.t0 += .02; while (g.t1 > g.t0 + .2 && on(g.t1)) g.t1 -= .02;
}
function ramp(x, z) { // nearest path: distance and the ramp height there (blended where paths meet)
  let dm = 99, s = 0, w = 0;
  for (let i = 0; i < SEGS.length; i++) {
    const g = SEGS[i], dx = g.b[0] - g.a[0], dz = g.b[1] - g.a[1], t = Math.min(1, Math.max(0, ((x - g.a[0]) * dx + (z - g.a[1]) * dz) / g.l2)), d = Math.hypot(x - g.a[0] - dx * t, z - g.a[1] - dz * t);
    if (d > 5) continue; const k = 1 / (d * d * d * d + .02); s += (g.ha + (g.hb - g.ha) * Math.min(1, Math.max(0, (t - g.t0) / (g.t1 - g.t0)))) * k; w += k; if (d < dm) dm = d;
  }
  nearSeg.d = dm; nearSeg.h = w ? s / w : 0; return nearSeg;
}
// smooth = true leaves out the small ledges and broken faces (the mesh baker builds its own on cliff walls).
export function groundHeight(x, z, smooth = false) {
  const d = coast(x, z), b = beachSide(x, z);
  let h = plateau(x, z);
  // rock: cliff face then plateau. North and west are sheer, the south is broken and lower.
  const sheer = z < -20 || x < -30 ? 2.2 : 5.5;
  const pd = pad(x, z), inland = sm(-.6, sheer, d), rough = (1 - pd) * (1 - pathAt(x, z) * .85);
  const sea = d < 0 ? -Math.min(14, .5 + -d * .55 + d * d * .012) : 0;
  let rock = d > -.6 ? h * inland - .5 * (1 - inland) : sea - .1;
  if (!smooth) rock += ((fbm(x * .22, z * .22) - .5) * 2.2 + (fbm(x * .9 + 5, z * .9) - .5) * .7) * rough * sm(-6, 3, d);
  if (!smooth && rough > .02 && d > -7) { // ledges along tilted layers and broken faces: strong on the cliffs, low on the walkable top
    const bare = bareAt(x, z, d), cliff = 1 - sm(3, 8, d), T = .52, q = (rock + x * .17 - z * .11 + (noise(x * .5, z * .5) - .5) * .5) / T, f = q - Math.floor(q);
    rock += ((sm(.62, 1, f) - f) * T * (.3 + .5 * cliff) + facet(x * .62 + z * .2, z * .62 - x * .2, 11) * (.16 + .42 * cliff) + facet(x * 1.7, z * 1.7, 37) * (.07 + .12 * cliff)) * bare * rough * sm(-7, -2, d);
  }
  // the low shelf of tide pools and the floor in front of the Throat
  const px = (x - PLACES.pools[0]) / 11.5, pz = (z - PLACES.pools[1]) / 5.4, ps = 1 - sm(.75, 1.1, Math.hypot(px, pz));
  if (ps > 0) rock = rock * (1 - ps) + (-.75 + (fbm(x * .55 + 3, z * .55) - .5) * 1.1) * ps;
  const th = 1 - sm(1.6, 3.2, Math.hypot(x - PLACES.throat[0], (z - PLACES.throat[1] - 1) * .6));
  if (th > 0) rock = rock * (1 - th) + -.55 * th;
  // paths cut ramps with worn shoulders
  const rp = ramp(x, z); if (rp.d < 3.4 && d > 1) { const w = (1 - sm(1.15, 3.3, rp.d)) * (1 - sm(.9, 1, pd)) * (b > 0 ? sm(11, 14, d) * b + 1 - b : 1); rock += (rp.h + (noise(x * 1.1, z * 1.1) - .5) * .09 - rock) * w; }
  if (b <= 0) return rock;
  // beach: 1 in 9 near the water, steeper at the back, then a low rock step up to the grass
  const s = d <= 9 ? d * .115 : 9 * .115 + (d - 9) * .22;
  const cusps = Math.sin(z * .62 + fbm(z * .2, 3) * 4) * .05 * sm(-3, 3, d);
  let sand = d < -10 ? -1.15 + (d + 10) * .16 : s + cusps;
  sand = Math.max(-14, sand);
  const back = sm(12.2, 17.5, d);
  const hs = sand * (1 - back) + (rock + Math.max(0, sand - rock) * (1 - sm(13, 18, d))) * back;
  return rock * (1 - b) + hs * b;
}
export function groundNormal(x, z, out, e = .25) {
  const a = groundHeight(x - e, z) - groundHeight(x + e, z), c = groundHeight(x, z - e) - groundHeight(x, z + e), l = Math.hypot(a, 2 * e, c);
  return out.set(a / l, 2 * e / l, c / l);
}
export function surfaceAt(x, z) {
  if (beachAt(x, z) > .5) return 'sand';
  if (pathAt(x, z) > .5) return 'shell';
  const g = fbm(x * .16 + 11, z * .16 - 4); return coast(x, z) > 7 && g > .5 ? 'grass' : 'rock';
}
