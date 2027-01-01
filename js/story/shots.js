// Small helpers the ending scenes share: a held camera that moves, and the last card.
import { TOP } from '../core/map.js';
export const V = (api, x, y, z) => new api.ctx.THREE.Vector3(x, y, z), ease = (k) => k * k * (3 - 2 * k), LAMPF = TOP + 21.6;
export function* move(api, a, b, la, lb, s, each) { const h = api.ctx.camHold ||= { pos: a.clone(), look: la.clone() }, t0 = api.ctx.time.now; for (;;) { const k = Math.min(1, (api.ctx.time.now - t0) / s), e = ease(k); h.pos.lerpVectors(a, b, e); h.look.lerpVectors(la, lb, e); each?.(k); if (k >= 1) return; yield 0; } }
export const card = (api, id, title, text) => { api.end(id, { title, text: text.map(t => `<p>${t}</p>`).join('') }); };
