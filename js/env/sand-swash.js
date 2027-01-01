// Gets the wave sheet from the sea builder's ocean-swash.js. If that file is missing, a small stand-in with the same
// names takes its place, so the sand still works alone. Everything is in metres of ground.js coast().
export async function loadSwash() {
  for (const p of ['./ocean-swash.js', './ocean.js']) try { const m = await import(p); if (m.swash && m.SWASH_GLSL && m.updateSwash) return { ...m, standIn: false }; } catch { }
  console.warn('[sand] no ocean-swash.js: using the stand-in waves'); return standIn();
}
export function standIn() {
  const SEA = { now: 0, hs: .3, level: 0, pull: 0 }, U = { uSw: { value: { x: 0, y: 0, z: 0, w: 0, isVector4: true } } }, T0 = 9;
  const edge = (z, t) => { const q = t / T0 + .1 * Math.sin(z * .13), n = Math.floor(q), u = q - n, a = (1.2 + 1.7 * Math.sqrt(SEA.hs)) * (.55 + .45 * Math.sin(n * 1.7) ** 2), v = u < .36 ? 1 - u / .36 : (u - .36) / .64; return SEA.level / .115 - .6 - SEA.pull * 14 + a * (1 + .15 * Math.sin(z * .4)) * (1 - v * v); };
  return {
    standIn: true, SEA, swash: (z, t = SEA.now) => edge(z, t), swashSpeed: (z, t = SEA.now) => (edge(z, t + .05) - edge(z, t - .05)) * 10, swashBase: () => SEA.level / .115 - .6 - SEA.pull * 14,
    SWASH_UNIFORMS: U, updateSwash(t) { SEA.now = t; const v = U.uSw.value; v.x = t; v.y = SEA.hs; v.z = SEA.level; v.w = SEA.pull; },
    SWASH_GLSL: `
#ifndef SWASH_DEF
#define SWASH_DEF
uniform vec4 uSw;
float swashAt(float z,float dt){ float q=(uSw.x+dt)/9.+.1*sin(z*.13),n=floor(q),u=q-n,s=sin(n*1.7),a=(1.2+1.7*sqrt(uSw.y))*(.55+.45*s*s),v=u<.36?1.-u/.36:(u-.36)/.64; return uSw.z/.115-.6-uSw.w*14.+a*(1.+.15*sin(z*.4))*(1.-v*v); }
float swash(float z){ return swashAt(z,0.); }
#endif
`};
}
