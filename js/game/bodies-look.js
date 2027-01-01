// Kneeling to a body: while E is held on the eyes, the mouth or the wrist, the camera goes down to it and stays a moment after the answer, so that
// the eyes, the glass and the wrist can be seen and not only read. He shades the torch with his fingers, or the light would burn the face white.
//   makeLook(ctx, view) -> { update(dt), reset(), spot(b, 'head'|'mouth'|'wrist', out) -> true when the drawn body says where that is,
//      light (Vector3 or null), torch(spotlight) -> true while it has the torch (called from enemies-torch.js, when lights.js is done with it) }
// His body kneels where his hands can reach; the camera alone leans in over them, so his own coat is not in the way.
// Drawing only: the rules, the bots and ?nodraw never see it. It borrows player.view.hold, like being caught does, and gives it back when you move.
import { KINDS } from './bodies-data.js';
const UPV = [0, 1, 0], FAR = { eyes: .46, mirror: .60, pulse: .56 }, KNEEL = { eyes: 1.05, mirror: .86, pulse: .86 }, LIT = 6.5, CORE = 66;   // metres from the thing to the camera, and to his own eyes; how bright it should be; the torch's candela in its middle
export function makeLook(ctx, view) {
  const T = ctx.THREE, V = T.Vector3, P = ctx.state.player, UP = new V(...UPV), hold = { pos: new V(), quat: new T.Quaternion(), k: 0 }, aim = new V(), to = new V(), dir = new V(), w = new V(), eye = new V(), side = new V(), lamp = new V(), near = new V(), m = new T.Matrix4();
  let b = null, what = '', k = 0, stay = 0, t = 0, lids = false, hand = '', handOf = 0, fog = null, wetGlass = 0, beat = 0;
  const human = (q) => view.humanOf(q), ease = (x) => x * x * (3 - 2 * x), at = (h, n, out) => { const o = h?.bones?.[n]; if (!o) return false; o.getWorldPosition(out); return true; };
  function spot(q, n, out) {
    const h = q && human(q); if (!h || !h.root.visible) return false;
    if (n === 'mouth') { if (!spot(q, 'head', out)) return false; out.x -= Math.sin(q.yaw) * .15; out.z += Math.cos(q.yaw) * .15; out.y += .06; return true; }
    if (n === 'head') { if (!at(h, 'eyeL', out) || !at(h, 'eyeR', w)) return at(h, 'head', out); out.add(w).multiplyScalar(.5); return true; }
    if (!at(h, 'handL', out) || !at(h, 'handR', w)) return false; const l = Math.hypot(out.x - P.x, out.z - P.z), r = Math.hypot(w.x - P.x, w.z - P.z); if (handOf !== q.id) { handOf = q.id; hand = ''; }
    if (!hand || Math.abs(l - r) > .3) hand = l <= r ? 'L' : 'R'; if (hand === 'R') out.copy(w); return true;        // the nearer one, and not the other at every step
  }
  function makeFog() { // breath on a cold glass: grey, thicker in the middle, with a ragged edge
    const n = 64, d = new Uint8Array(n * n * 4); for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { const u = x / 31.5 - 1, v = y / 31.5 - 1, r = Math.hypot(u, v) + .10 * Math.sin(u * 7 + v * 3) * Math.cos(v * 6 - u * 2) + .03 * Math.sin(u * 23) * Math.sin(v * 19); d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = 255 * ease(Math.min(1, Math.max(0, (.98 - r) / .62))); }
    const map = new T.DataTexture(d, n, n); map.minFilter = map.magFilter = T.LinearFilter; map.needsUpdate = true; fog = new T.Mesh(new T.PlaneGeometry(.19, .24), new T.MeshStandardMaterial({ name: 'breath', map, color: 0xaeb9ba, roughness: 1, metalness: 0, transparent: true, depthWrite: false, opacity: 0, side: T.DoubleSide })); fog.position.set(0, .15, -.0102); fog.rotation.y = Math.PI; fog.visible = false;
  }
  const off = () => { if (lids) { lids = false; human(b)?.lids?.(null); } };
  ctx.bus.on('body:check', (e) => { if (e.body === b && e.what === what) stay = 2; });
  const api = {
    light: null, spot,
    get on() { return k > .5 ? what : ''; },
    torch(f) { if (k <= 0 || !b || P.caught > 0) return false; const s = hold.k, full = Math.min(1, LIT * lamp.distanceToSquared(aim) / CORE); f.intensity *= 1 + (full - 1) * s; f.position.lerp(lamp, s); f.target.position.lerp(aim, s); f.target.updateMatrixWorld(); f.updateMatrixWorld(); return true; },      // shaded by his fingers
    reset() { off(); b = null; what = ''; k = stay = wetGlass = 0; hold.k = 0; api.light = null; if (fog) fog.visible = false; const s = ctx.sys.player?.view; if (s?.hold === hold) s.hold = null; },
    update(dt) {
      const vw = ctx.sys.player?.view, use = ctx.sys.interact?.near, id = use && use.progress > 0 ? use.id : '', n = id === 'body.eyes' ? 'eyes' : id === 'body.mirror' ? 'mirror' : id === 'body.pulse' ? 'pulse' : '', cur = ctx.sys.bodies.current; if (!vw) return;
      if (n && cur && human(cur) && P.caught <= 0) { if (cur !== b || n !== what) { if (cur !== b || k <= 0) aim.set(0, -99, 0); off(); b = cur; what = n; t = 0; beat = .4; } stay = Math.max(stay, .15); }
      const I = ctx.state.input; if (stay > 0) { stay -= dt; if (!n && (Math.abs(I.mx) + Math.abs(I.mz) > .2 || I.firePressed)) stay = 0; }
      const gone = !b || b.held > 0 || P.caught > 0 || !human(b) || ctx.camHold, want = stay > 0 && !gone; k = Math.min(1, Math.max(0, k + dt * (want ? 1.7 : gone ? -6 : -1.9)));
      if (k <= 0) { if (vw.hold === hold) vw.hold = null; if (b) { off(); b = null; what = ''; hold.k = 0; api.light = null; if (fog) fog.visible = false; } wetGlass = 0; return; }
      if (P.caught > 0) { api.light = null; return; } t += dt; if (!spot(b, what === 'pulse' ? 'wrist' : 'head', to)) return; const fx = Math.sin(b.yaw), fz = -Math.cos(b.yaw); if (what === 'mirror') { to.x -= fx * .06; to.z -= fz * .06; to.y += .03; } else if (what === 'pulse') to.y += .02;
      if (aim.y < -50) aim.copy(to); else aim.lerp(to, 1 - Math.exp(-dt * 5)); eye.set(P.x, P.y + P.eye, P.z); dir.subVectors(aim, eye).normalize(); dir.y -= .15; dir.normalize(); hold.pos.copy(aim).addScaledVector(dir, -KNEEL[what]); hold.pos.y = Math.max(hold.pos.y, P.y + .62);
      dir.y -= what === 'pulse' ? .55 : .7; dir.normalize(); near.copy(aim).addScaledVector(dir, -FAR[what]); near.y += Math.sin(t * 1.5) * .004; m.lookAt(near, aim, UP); hold.quat.setFromRotationMatrix(m); hold.k = ease(k); if (!vw.hold || vw.hold === hold) vw.hold = hold;
      const lean = ease(Math.max(0, k * 1.25 - .25)); ctx.camera.position.lerp(near, lean); ctx.camera.quaternion.slerp(hold.quat, lean); lights(); face(b, human(b), dt); glass(dt);
    },
  };
  // What the three checks show. A dead man does nothing at all, and neither does a Late One: that is the point of him.
  function face(q, h, dt) {
    if (what === 'eyes' && h.lids) { lids = true; const s = q.kind === 'survivor' ? ease(Math.min(1, Math.max(0, (t - 1.3) / .3))) : 0; h.lids(ease(Math.min(1, t / .8)) * -.02 + .14 * (1 - Math.min(1, t / .8)) + s * (.62 + .05 * Math.sin(t * 9))); }     // his thumb lifts the lid. A living eye shuts against the light
    if (what === 'pulse' && t > .8 && (beat -= dt) <= 0) { const live = q.kind === 'survivor'; if (live || q.kind === 'hermit') { beat = live ? 1.25 : .16 + .2 * Math.abs(Math.sin(t * 13.7)); ctx.sys.audio?.play?.(live ? 'heart' : 'click', { gain: live ? .22 : .07, rate: live ? .8 : 1.9 }); } else beat = 9; }
  }
  function lights() { // moved slowly from side to side, which is how you see whether anything follows it
    side.set(1, 0, 0).applyQuaternion(hold.quat); dir.set(0, 1, 0).applyQuaternion(hold.quat); lamp.copy(near).addScaledVector(side, what === 'eyes' ? Math.sin(t * 1.9) * .15 : -.09).addScaledVector(dir, .07); api.light = what === 'eyes' ? lamp : null;
  }
  function glass(dt) {
    const g = ctx.sys.body?.items?.get?.('mirror'), on = what === 'mirror' && KINDS[b.kind]?.mirror === 'fogs' && t > .8; wetGlass += ((on ? .62 + .38 * Math.sin(t * 2.4) : 0) - wetGlass) * (1 - Math.exp(-dt * (on ? 1.6 : .8))); if (wetGlass < .01) { if (fog) fog.visible = false; return; }
    if (!g) return; if (!fog) makeFog(); if (fog.parent !== g) g.add(fog); fog.visible = true; fog.material.opacity = .9 * wetGlass;
  }
  return api;
}
