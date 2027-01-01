// Wreck brass: two porthole rims and a lamp cap on a crate in the Marigold's hold, Night 4. The hold is dry only at low water. Pell pays $80 for it at dawn (spot 'wreck.brass').
// makeBrass(ctx, money) -> { init(), update(dt), mesh }   It rides in state.run.items.brass until the morning.   Event: brass:taken
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeSpots, note } from './lamp-spots.js';
const AT = [-1.9, 1.6, 6.2];      // in the ship's own axes: the top of the crate by the ladder
export function makeBrass(ctx, money) {
  const S = ctx.state, T = ctx.THREE, P = S.player, W = () => ctx.sys.wreck, here = () => S.run.night === 4 && !S.run.endless && !S.run.flags.brass; let mesh = null, slow = 0, tell = false;
  const spot = (o, up = .12) => W()?.world ? W().world(AT[0], AT[1] + up, AT[2], o) : o.set(0, -99, 0);
  function build() {
    const rim = (at, rot, r = .15) => { const g = [new T.TorusGeometry(r, .02, 8, 30), new T.TorusGeometry(r * .8, .009, 6, 26)]; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, b = new T.CylinderGeometry(.009, .009, .05, 6); b.rotateX(Math.PI / 2); b.translate(Math.cos(a) * r, Math.sin(a) * r, 0); g.push(b); } const m = mergeGeometries(g); m.rotateX(rot[0]); m.rotateY(rot[1]); m.rotateZ(rot[2]); m.translate(...at); return m; };
    const cap = new T.LatheGeometry([[0, .15], [.018, .15], [.022, .12], [.05, .1], [.078, .05], [.082, .0], [.074, .0]].map(a => new T.Vector2(...a)), 22); cap.rotateZ(1.15); cap.translate(.2, .075, .12);
    mesh = new T.Mesh(mergeGeometries([rim([-.05, .022, 0], [Math.PI / 2, 0, 0]), rim([.03, .075, -.03], [Math.PI / 2 - .3, .4, .1], .14), cap]), new T.MeshStandardMaterial({ name: 'wreck brass', color: 0x8f7337, roughness: .46, metalness: .75 })); mesh.name = 'wreck brass'; mesh.receiveShadow = true;
    const a = W().world(...AT), x = W().world(AT[0] + 1, AT[1], AT[2]).sub(a), y = W().world(AT[0], AT[1] + 1, AT[2]).sub(a), z = W().world(AT[0], AT[1], AT[2] + 1).sub(a); mesh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x.normalize(), y.normalize(), z.normalize())); mesh.position.copy(a); ctx.scene.add(mesh);
  }
  const api = {
    get mesh() { return mesh; },
    init() { makeSpots(ctx).add({ id: 'wreck.brass', pos: (o) => spot(o), radius: 2, label: 'Take the brass', hold: 1, when: () => here() && !P.carry && S.tide.level < -.6, use() { S.run.flags.brass = true; S.run.items.brass = 1; ctx.sys.audio?.play?.('step_metal', { pos: spot(new T.Vector3()), gain: .7, rate: .8 }); note(ctx, 'Brass off her portholes. Pell buys brass.'); ctx.bus.emit('brass:taken', {}); } }); },
    update(dt) { if (!ctx.renderer || (slow -= dt) > 0) return; slow = .5; if (!mesh) { if (here() && W()?.world && W()?.anchor?.('mirror', new T.Vector3())) build(); } else mesh.visible = here(); },
    fixed() { if (tell && S.mode === 'dawn' && Math.hypot(P.x + 6, P.z - 48) < 7) { tell = false; ctx.sys.audio?.play?.('coin', { gain: .5 }); note(ctx, 'Pell takes the brass. Eighty dollars.'); } },
  };
  ctx.bus.on('dawn:start', () => { const it = S.run.items; tell = it.brass > 0; if (tell) { it.brass = 0; money.earn(money.PAY.brass, 'brass'); } });
  return api;
}
