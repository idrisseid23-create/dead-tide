// The things Pell should not have, and the two tools nobody else reads. Called by money.js.
//   frontKey   your own key fits the lighthouse door: you can lock it behind you from outside
//   glassEye   set it down and it looks at the nearest door. It clouds over while something dead stands there. Never for the living
//   photo      a blurred picture of the place where the first body you lose will turn up: photo() -> { place, text, url }
//   binoculars hold still and look at a ship from the lamp room, the balcony or the rock: her name, long before she hails
//   lantern    in the boat, hands come over the side every so often and pull her round. Not while the lantern burns
// Pell says his line for each. Events: eye:cloud{on}  boat:hands{side}  ship:read{ship}  shop:no{id}
import { TOP, ROOMS, PLACES } from '../core/map.js';
import { makeSpots, note } from './lamp-spots.js';
const Y = Object.fromEntries(ROOMS.map(r => [r.id, r.y])), SAY = { frontKey: 'pell.dawn.key', tuesday: 'pell.dawn.tuesday', smallCoat: 'pell.dawn.coat', glassEye: 'pell.dawn.works', photo: 'pell.dawn.damp', ring: 'pell.dawn.damp', shotgun: 'pell.dawn.works' };
const WHERE = { cottage: 'The cottage. The far wall, and something against it.', graves: 'The nine stones. There are ten shapes.', shed: 'The fuel shed. The door is a little open.', pools: 'The pools, from above. One of the crabs is not a crab.', dockHead: 'The head of the dock. It was taken from the water.', horn: 'The fog horn. Somebody is sitting under it.', mast: 'The foot of the mast. The wire is down.' };
export function makeOdd(ctx, money) {
  const S = ctx.state, P = S.player, bus = ctx.bus, T = ctx.THREE, v = new T.Vector3(), f = new T.Vector3(); let eye = null, cloud = 0, clouded = false, still = 0, aim = null, hands = 14, held = null, slow = 0, shot = null, grip = null, gripT = 0, pal = null;
  const it = () => S.run.items, snd = (n, p, o) => ctx.sys.audio?.play?.(n, { pos: p, ...o }), say = (id) => ctx.sys.voice?.say?.(id, { pos: pell(new T.Vector3()) });
  const pell = (o) => ctx.sys.places?.anchor?.('patience.seat', o)?.add?.(v.set(0, 1.1, 0)) || o.set(-6, 1.9, 50.5);
  const look = () => f.set(Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch));
  // the door an eye set down here would watch: the front door from the kitchen or the yard, else the landing of its room
  const doorFor = (room) => room === 'kitchen' || room === 'outside' ? { x: 0, y: TOP, z: 5.7, r: 2.1 } : { x: 0, y: Y[room] ?? TOP, z: 0, r: 3.4, stair: true };
  const api = {
    get eye() { return eye; }, get clouded() { return clouded; }, get grip() { return gripT; },
    init() {
      const add = makeSpots(ctx).add, D = S.door, out = () => P.room === 'outside' && it().frontKey > 0 && D.open < .1 && D.hp > 0 && P.z > 4.6;
      add({ id: 'door.key', pos: (o) => o.set(.45, TOP + 1.1, 4.75), radius: 2, label: () => D.barred ? 'Unlock it with your own key' : 'Lock it with your own key', hold: .8, when: out, use() { D.barred = !D.barred; ctx.sys.tower?.bar?.(D.barred); snd('switch', v.set(.45, TOP + 1.1, 4.5).clone(), { gain: .8 }); if (!S.run.flags.keyFits) { S.run.flags.keyFits = true; note(ctx, 'it fits. It has always fitted'); } bus.emit('door:key', { on: D.barred }); } });
      add({ id: 'odd.eye', pos: (o) => { const t = eyeTrap(); return t ? o.set(t.x, t.y + .12, t.z) : o.set(0, -99, 0); }, radius: 1.9, label: 'Pick up the glass eye', hold: .4, when: () => !!eyeTrap() && !P.carry, use() { const a = S.run.placed, t = eyeTrap(); a.splice(a.indexOf(t), 1); it().glassEye = 1; clouded = false; } });
    },
    reset() { clouded = false; cloud = 0; still = 0; aim = null; hands = 12 + ctx.rng() * 10; gripT = 0; if (grip) grip.visible = false; },
    setEye() { if (!(it().glassEye > 0)) return false; it().glassEye = 0; const a = S.run.placed || (S.run.placed = []), d = doorFor(P.room); a.push({ kind: 'eye', x: P.x + Math.sin(P.yaw) * .55, y: P.y, z: P.z - Math.cos(P.yaw) * .55, room: P.room, uses: 1, hp: 0, lit: 0, door: d }); note(ctx, P.room === 'outside' || P.room === 'kitchen' ? 'it looks at the front door' : 'it looks at the stair'); bus.emit('trap:placed', { trap: a[a.length - 1] }); return true; },
    photo() { const p = S.run.flags.photoPlace; if (!p || !(it().photo > 0)) return null; if (!shot || shot.place !== p) shot = { place: p, text: WHERE[p] || '', url: ctx.renderer ? snap(p) : '' }; return shot; },
    fixed(dt) {
      // ---- the eye
      const t = eyeTrap(); eye = t; if (t) { const d = t.door, A = S.enemies; let on = false; for (let i = 0; i < A.length && !on; i++) { const e = A[i]; if (!e.gone && e.state !== 'down' && Math.abs(e.y - d.y) < (d.stair ? 2.2 : 1.6) && (e.x - d.x) ** 2 + (e.z - d.z) ** 2 < d.r * d.r) on = true; }
        if (on !== clouded) { clouded = on; bus.emit('eye:cloud', { on }); if (Math.hypot(P.x - t.x, P.z - t.z) < 4 && Math.abs(P.y - t.y) < 2) note(ctx, on ? 'the glass eye has clouded over' : 'the glass eye is clear'); } cloud += ((on ? 1 : 0) - cloud) * Math.min(1, dt * 1.6); }
      // ---- the glasses: a name, if you can keep still
      if (S.run.upgrades.binoculars && S.ships.length && ['lamp', 'balcony', 'outside'].includes(P.room) && !P.boat && !P.carry) {
        slow -= dt; if (slow <= 0) { slow = .1; look(); let best = null, bc = .9975; for (const s of S.ships) { if (s.gone || s.read || s.phase === 'refused') continue; v.set(s.x - P.x, 4 - P.y - 1.6, s.z - P.z).normalize(); const c = v.dot(f); if (c > bc) { bc = c; best = s; } } still = best && best === aim && P.speed < .4 && S.weather.fog < .6 ? still + .1 : 0; aim = best; if (still > 1.3) { aim.read = true; still = 0; note(ctx, `through the glasses: ${aim.name}`); (S.run.log ||= []).push(`Read through the glasses: ${aim.name}.`); bus.emit('ship:read', { ship: aim }); } }
      }
      // ---- hands on the side of the boat
      if (P.boat) { const B = ctx.sys.player?.rowing; if (gripT > 0) { gripT -= dt; if (B) { B.wr += held * 2.6 * dt; B.w += held * .16 * dt; } } if (!S.run.upgrades.lantern && S.clock.running) { hands -= dt; if (hands <= 0 && B && B.speed > .3) { hands = 17 + ctx.rng() * 14; gripT = 3.4; held = ctx.rng.chance(.5) ? 1 : -1; P.cold = Math.min(100, (P.cold || 0) + 6); snd('slosh', v.set(B.x + Math.cos(B.yaw) * .7 * held, B.y + .2, B.z + Math.sin(B.yaw) * .7 * held).clone(), { gain: .9 }); snd('wood_knock', v.clone(), { gain: .6 }); note(ctx, 'hands on the side of the boat'); bus.emit('boat:hands', { side: held }); } } } else { gripT = 0; if (hands < 8) hands = 8; }
    },
    update(dt) { if (!ctx.renderer) return; drawEye(); drawHands(dt); },
  };
  const eyeTrap = () => { const a = S.run.placed; if (a) for (let i = 0; i < a.length; i++) if (a[i].kind === 'eye') return a[i]; return null; };
  // a glass eye the size of a plum stone, in a saucer, turned to the door
  let em = null, iris = null; function drawEye() {
    if (!eye) { if (em) em.visible = false; return; } if (!em) { em = new T.Group(); em.name = 'glass eye'; const white = new T.MeshPhysicalMaterial({ name: 'eye', color: 0xd8d6cc, roughness: .08, clearcoat: 1 }), b = new T.Mesh(new T.SphereGeometry(.021, 24, 18), white); iris = new T.Mesh(new T.SphereGeometry(.0214, 20, 8, 0, 6.3, 0, .55).rotateX(-Math.PI / 2), new T.MeshPhysicalMaterial({ name: 'iris', color: 0x31444a, roughness: .05, clearcoat: 1 })); const dish = new T.Mesh(new T.LatheGeometry([[0, .004], [.03, .004], [.046, .014], [.049, .017], [.044, .012], [.03, 0], [0, 0]].map(p => new T.Vector2(...p)), 28), new T.MeshStandardMaterial({ name: 'saucer', color: 0xa9aaa0, roughness: .35, side: T.DoubleSide })); b.position.y = iris.position.y = .025; em.add(dish, b, iris); ctx.scene.add(em); pal = [new T.Color(0x31444a), new T.Color(0xb9bdb6)]; }
    em.visible = true; em.position.set(eye.x, eye.y + .004, eye.z); em.rotation.y = -Math.atan2(eye.door.x - eye.x, -(eye.door.z - eye.z)); iris.material.color.lerpColors(pal[0], pal[1], cloud); iris.material.roughness = .05 + cloud * .5;
  }
  // eight pale fingers over the gunwale, and no more of them than that
  function drawHands() {
    if (gripT <= 0) { if (grip) grip.visible = false; return; } const B = ctx.sys.player?.rowing; if (!B) return; if (!grip) { const skin = new T.MeshPhysicalMaterial({ name: 'drowned hand', color: 0x7c8781, roughness: .32, clearcoat: .7, clearcoatRoughness: .3 }), g = new T.Group(); for (let h = 0; h < 2; h++) for (let i = 0; i < 4; i++) { const c = new T.CatmullRomCurve3([[.05, -.12, 0], [.035, -.01, 0], [.0, .022, 0], [-.045, .012, 0], [-.062, -.032, 0]].map(p => new T.Vector3(p[0], p[1] + (i === 0 || i === 3 ? -.006 : 0), p[2]))), m = new T.Mesh(new T.TubeGeometry(c, 14, .0095 - .0008 * (i === 3), 8), skin), tip = new T.Mesh(new T.SphereGeometry(.0096, 8, 6), skin); tip.position.copy(c.getPoint(1)); m.position.z = tip.position.z = h * .42 + i * .023 - .24; g.add(m, tip); } g.name = 'hands on the boat'; grip = g; ctx.scene.add(g); }
    const k = Math.min(1, (3.4 - gripT) * 2.2, gripT * 2); grip.visible = true; grip.rotation.set(B.pitch, -B.yaw + (held > 0 ? 0 : Math.PI), B.roll * held, 'YXZ'); const c = Math.cos(B.yaw), s = Math.sin(B.yaw), x = .66 * held, z = -.55; grip.position.set(B.x + c * x - s * z, B.y + .34 - (1 - k) * .16, B.z + s * x + c * z);
  }
  // one frame of the real place, small, out of focus and gone brown
  function snap(place) {
    const q = PLACES[place]; if (!q) return ''; const W = 300, H = 220, rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType }), cam = new T.PerspectiveCamera(46, W / H, .1, 400), a = place === 'dockHead' ? 1.2 : Math.atan2(q[0], -q[1]) + 2.6, r = 9; cam.position.set(q[0] + Math.sin(a) * r, q[2] + 2.3, q[1] - Math.cos(a) * r); cam.lookAt(q[0], q[2] + .9, q[1]); cam.updateMatrixWorld();
    try {
      const R = ctx.renderer, keep = R.getRenderTarget(), auto = R.autoClear; R.setRenderTarget(rt); R.autoClear = true; R.render(ctx.scene, cam); const px = new Uint16Array(W * H * 4); R.readRenderTargetPixels(rt, 0, 0, W, H, px); R.setRenderTarget(keep); R.autoClear = auto; rt.dispose();
      const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H), h = T.DataUtils.fromHalfFloat; let mean = 0; for (let i = 0; i < W * H; i++) mean += h(px[i * 4]) * .3 + h(px[i * 4 + 1]) * .6 + h(px[i * 4 + 2]) * .1; mean = mean / (W * H) || .01; const ex = .2 / Math.max(mean, 1e-4); let s = 7;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((H - 1 - y) * W + x) * 4, o = (y * W + x) * 4; let l = (h(px[i]) * .3 + h(px[i + 1]) * .6 + h(px[i + 2]) * .1) * ex; l = Math.pow(l / (1 + l), .62); s = (s * 16807) % 2147483647; l = Math.min(1, Math.max(0, l + (s / 2147483647 - .5) * .1)); im.data[o] = 30 + l * 205; im.data[o + 1] = 27 + l * 192; im.data[o + 2] = 22 + l * 160; im.data[o + 3] = 255; }
      g.putImageData(im, 0, 0); const d = document.createElement('canvas'); d.width = W; d.height = H; const e = d.getContext('2d'); e.filter = 'blur(2.6px)'; e.drawImage(c, 0, 0); e.filter = 'blur(5px)'; e.fillStyle = '#17130fb0'; e.beginPath(); e.ellipse(W * .56, H * .6, 11, 30, .1, 0, 7); e.fill(); e.beginPath(); e.arc(W * .565, H * .455, 8, 0, 7); e.fill(); return d.toDataURL('image/jpeg', .8);
    } catch (e) { console.warn('[money] photo', e); rt.dispose(); return ''; }
  }
  bus.on('shop:buy', ({ id }) => { if (SAY[id]) say(SAY[id]); }); bus.on('shop:no', ({ id, why }) => { if (id === 'smallCoat') say(SAY.smallCoat); else if (why === 'Coin first.') say('pell.dawn.short'); });
  return api;
}
