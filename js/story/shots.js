// Small helpers the ending scenes share: a held camera that moves, and the last card.
import { TOP } from '../core/map.js';
export const V = (api, x, y, z) => new api.ctx.THREE.Vector3(x, y, z), ease = (k) => k * k * (3 - 2 * k), LAMPF = TOP + 21.6;
// Where Pell sits in his boat once it is placed: on top of the engine box, facing the bow. ('patience.seat' is where his feet go when he stands.)
export function pellSeat(api, out) { const o = api.ctx.sys.places?.object?.('patience'); if (!o) return out; o.updateWorldMatrix(true, false); return out.set(-.05, .165, .72).applyMatrix4(o.matrixWorld); }
export function* move(api, a, b, la, lb, s, each) { const h = api.ctx.camHold ||= { pos: a.clone(), look: la.clone() }, t0 = api.ctx.time.now; for (;;) { const k = Math.min(1, (api.ctx.time.now - t0) / s), e = ease(k); h.pos.lerpVectors(a, b, e); h.look.lerpVectors(la, lb, e); each?.(k); if (k >= 1) return; yield 0; } }
export const card = (api, id, title, text) => { api.end(id, { title, text: text.map(t => `<p>${t}</p>`).join('') }); };
// A sheet of paper in a person's open hand, tilted so that whoever stands above him could read it. Gone with him. Call it once his pose has settled
export function paper(ctx, h) {
  const b = h?.bones?.handR; if (!ctx.renderer || !b) return; const T = ctx.THREE, c = document.createElement('canvas'); c.width = 128; c.height = 180; const g = c.getContext('2d'); g.fillStyle = '#b4b09f'; g.fillRect(0, 0, 128, 180); g.fillStyle = '#4b4a45'; g.fillRect(34, 16, 60, 3); for (let i = 0; i < 13; i++) g.fillRect(14, 34 + i * 8, 100 - (i % 4 === 3 ? 46 : (i * 7) % 11), 1.6); g.fillRect(14, 158, 42, 1); g.fillRect(72, 158, 42, 1);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(.21, .295), new T.MeshStandardMaterial({ name: 'paper', map: t, roughness: .9, side: T.DoubleSide })); h.root.updateWorldMatrix(true, true); const p = h.root.worldToLocal(b.getWorldPosition(new T.Vector3())); h.root.add(m); m.position.set(p.x, p.y + .035, p.z - .13); m.rotation.set(-2.05, 0, .08); m.updateWorldMatrix(true, false); b.attach(m);
}
