// What a person is made of beyond the usual bones, and the skin points used to rest him on the ground. Used by humans-human.js.
// API: findExtras(human, V, Q), makeSamples(human) -> {bone: [points]}, CORE, DEFAULT_LIMBS
// bones beyond the usual ones, by name: e0_1.. eels, hr0_1.. floating hair, fish_1.., ch_1.. loose chain, lj1 pile of life jackets
export function findExtras(h, V, Q) {
  const x = { eels: [], hair: [], fish: [], chain: null }, B = h.bones; let any = false; const chainOf = (p, out) => { for (let i = 0; i < 20; i++) { const c = []; for (let j = 1; j < 6 && B[`${p}${i}_${j}`]; j++) c.push(h.index[`${p}${i}_${j}`]); if (!c.length) break; out.push(c); any = true; } };
  chainOf('e', x.eels); chainOf('hr', x.hair); for (let i = 1; B['fish_' + i]; i++) { x.fish.push(h.index['fish_' + i]); any = true; } if (B.ch_1) { const b = []; for (let i = 1; B['ch_' + i]; i++) b.push(B['ch_' + i]); x.chain = { b, last: V(), v: V(), acc: V(), tilt: V(), rate: V(), on: false }; any = true; } if (B.lj1) { x.heap = B.lj1; any = true; } return any ? x : null;
}
export const CORE = ['hips', 'spine', 'chest'];
const fing = (s) => [1, 2, 3, 4, 5].flatMap(f => [`f${f}${s}_1`, `f${f}${s}_2`, `f${f}${s}_3`]);
export const DEFAULT_LIMBS = [['chest', ['head', 'jaw'], 9], ['neck', ['head', 'jaw'], 9], ['armL', ['foreL', 'twistL', 'handL']], ['armR', ['foreR', 'twistR', 'handR']], ['foreL', ['handL', 'twistL']], ['foreR', ['handR', 'twistR']], ['handL', fing('L')], ['handR', fing('R')], ['thighL', ['shinL', 'footL']], ['thighR', ['shinR', 'footR']], ['shinL', ['footL', 'toeL']], ['shinR', ['footR', 'toeR']]];
// a few hundred skin points, each tied to its strongest bone, in that bone's space
export function makeSamples(h) {
  const out = {}, m = h.levels[2][0] || h.levels[0][0], g = m.geometry, p = g.attributes.position, j = g.attributes.skinIndex, w = g.attributes.skinWeight, V = h.bones.hips.position.constructor, v = new V(), step = Math.max(1, Math.floor(p.count / 1400));
  for (let i = 0; i < p.count; i += step) { let b = 0, bw = 0; for (let k = 0; k < 4; k++) { const x = w.getComponent(i, k); if (x > bw) { bw = x; b = j.getComponent(i, k); } } const bone = m.skeleton.bones[b]; v.fromBufferAttribute(p, i).applyMatrix4(m.skeleton.boneInverses[b]); (out[bone.name] ??= []).push(v.clone()); } return out;
}
