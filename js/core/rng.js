// Seeded random numbers (mulberry32). Same seed, same night.
export function makeRng(seed = 1) {
  let s = seed >>> 0;
  const r = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.int = (a, b) => a + Math.floor(r() * (b - a + 1)); r.range = (a, b) => a + r() * (b - a);
  r.pick = (a) => a[Math.floor(r() * a.length)]; r.chance = (p) => r() < p;
  r.seed = (v) => { s = v >>> 0; }; r.get = () => s;
  return r;
}
