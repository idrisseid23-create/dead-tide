// What you see of a weapon: muzzle flash and smoke, a shell of sparks, a bolt that flies and stays in him, a flare that burns where it falls,
// and sea water (never blood) where a blow lands. Listens to combat.js; makes nothing under ?nodraw.
//   makeCombatFx(ctx) -> { shot(w, ray, e), blow(w, e), flare(f) a mesh follows f.x,y,z while f.t > 0, update(dt), reset() }
// The flash is a lamp handle that is always there at 0, so firing never makes a new light and never rebuilds a shader.
export function makeCombatFx(ctx) {
  const T = ctx.THREE, V = T.Vector3, v = new V(), w = new V(), dir = new V(), UP = new V(0, 1, 0), q = new T.Quaternion(), P = ctx.state.player, burst = (n, p, o) => ctx.sys.particles?.burst?.(n, p, o);
  const S1 = { n: 9, speed: 7, spread: .22, dir, size: .018, life: .28, color: new T.Color(3, 1.7, .6) }, S2 = { n: 7, speed: 1.7, spread: .5, dir, size: .34, life: 1.5, alpha: .55 }, WET = { n: 16, speed: 2.4, spread: .9, dir, size: .03 }, MIST = { n: 4, speed: .8, spread: .8, dir, size: .3, alpha: .5 };
  const EMBER = { n: 2, speed: 1.3, spread: 1, dir: UP, size: .02, life: .7, color: new T.Color(4, .9, .5) }, SMOKE = { n: 1, speed: .7, spread: .35, dir: UP, size: .5, life: 2.4, alpha: .5, color: new T.Color(.9, .42, .34) };
  let root = null, flashH = null, flash = null, t = 9, len = .07, power = 1, bolts = [], flares = [], late = [];
  function build() {
    root = new T.Group(); root.name = 'shots'; ctx.scene.add(root); flashH = ctx.sys.lights?.practical?.({ pos: new V(), color: '#ffc98a', intensity: 0, range: 14, halo: 1.4 });
    const g = new T.BufferGeometry(), p = [], c = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI, r = .09 + .05 * ((i * 7) % 3), x = Math.cos(a) * r, y = Math.sin(a) * r, l = .24 + .12 * ((i * 5) % 3); p.push(-x, -y, 0, x, y, 0, x * .1, y * .1, -l); c.push(.5, .2, .05, .5, .2, .05, 1, .5, .15); p.push(-x * .5, -y * .5, 0, x * .5, y * .5, 0, 0, 0, l * .25); c.push(1, .8, .5, 1, .8, .5, .6, .3, .1); }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); flash = new T.Mesh(g, new T.MeshBasicMaterial({ name: 'muzzle', vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: true })); flash.material.color.setScalar(9); flash.visible = false; flash.frustumCulled = false; root.add(flash);
    const iron = new T.MeshStandardMaterial({ name: 'bolt', color: 0x33302b, roughness: .45, metalness: .85 }), shaft = new T.CylinderGeometry(.007, .007, .62, 7).rotateX(Math.PI / 2), head = new T.ConeGeometry(.02, .09, 6).rotateX(-Math.PI / 2).translate(0, 0, -.35);
    for (let i = 0; i < 3; i++) { const b = new T.Group(); b.add(new T.Mesh(shaft, iron), new T.Mesh(head, iron)); b.visible = false; root.add(b); bolts.push({ o: b, fly: 0, t: 0, to: new V(), from: new V(), e: null, off: new V(), yaw: 0 }); }
    const hot = new T.MeshBasicMaterial({ name: 'flare', color: new T.Color(7, 1.5, 1) }), stick = new T.CylinderGeometry(.013, .013, .09, 8), ball = new T.SphereGeometry(.028, 10, 8); for (let i = 0; i < 3; i++) { const b = new T.Group(), a = new T.Mesh(stick, iron), c2 = new T.Mesh(ball, hot); c2.position.y = .055; b.add(a, c2); b.visible = false; root.add(b); flares.push({ o: b, c: c2, f: null, s: 0 }); }
  }
  // where the barrel ends: the model in his hands when it is there, else a little right of and under the eye
  function muzzle(name, ray, out) { const it = ctx.sys.body?.items?.get?.(name); dir.copy(ray.dir); if (it?.visible && ctx.sys.body.human?.root.visible) { it.updateWorldMatrix(true, false); return out.set(0, name === 'flare' ? .17 : .62, 0).applyMatrix4(it.matrixWorld); } w.crossVectors(ray.dir, UP).normalize(); return out.copy(ray.origin).addScaledVector(ray.dir, .8).addScaledVector(w, .13).addScaledVector(UP, -.14); }
  const api = {
    shot(name, ray, e) {
      if (!ctx.renderer) return; if (!root) build(); const m = muzzle(name, ray, new V()); t = 0; len = name === 'shotgun' ? .085 : .06; power = name === 'shotgun' ? 1 : name === 'flare' ? .55 : .16; flashH.pos.copy(m).addScaledVector(ray.dir, .25); flashH.color.set(name === 'flare' ? '#ff8a66' : '#ffc98a');
      flash.visible = name !== 'harpoon'; flash.position.copy(m); flash.quaternion.setFromUnitVectors(w.set(0, 0, -1), ray.dir); flash.scale.setScalar(name === 'shotgun' ? 1.5 : .7); flash.rotateZ(P.yaw * 7.3 % 6); S1.n = name === 'shotgun' ? 14 : name === 'flare' ? 7 : 0; if (S1.n) burst('sparks', m, S1); S2.n = name === 'shotgun' ? 9 : 4; S2.alpha = name === 'harpoon' ? .25 : .55; burst('steam', m, S2);
      if (name === 'harpoon') { const b = bolts.sort((a, c) => c.t - a.t)[0], d = e ? Math.hypot(e.x - m.x, e.y + 1.2 - m.y, e.z - m.z) : reach(ray, 22); b.from.copy(m); b.e = e || null; b.to.copy(ray.origin).addScaledVector(ray.dir, d); if (e) { b.to.y = Math.min(e.y + 1.5, Math.max(e.y + .7, b.to.y)); b.off.set(b.to.x - e.x, b.to.y - e.y, b.to.z - e.z); b.off.x *= .35; b.off.z *= .35; b.to.set(e.x + b.off.x, e.y + b.off.y, e.z + b.off.z); } b.yaw = e ? e.yaw : 0; b.fly = Math.max(.05, d / 60); b.t = 0; b.o.visible = true; b.o.quaternion.copy(flash.quaternion); }
      if (e && name !== 'harpoon') late.push({ t: name === 'flare' ? .12 : .03, e, big: name === 'shotgun' }); if (!e && name === 'shotgun') { const d = reach(ray, 16); if (d < 15.5) { v.copy(ray.origin).addScaledVector(ray.dir, d - .05); dir.copy(ray.dir).negate(); S1.n = 8; burst('sparks', v, S1); burst('dust', v, MIST); } }
    },
    blow(name, e) { if (!ctx.renderer) return; if (!root) build(); wet(e, name === 'bat' || name === 'axe'); },
    flare(f) { if (!ctx.renderer) return; if (!root) build(); const s = flares.find(q => !q.f) || flares[0]; s.f = f; s.s = 0; s.o.visible = true; },
    update(dt) {
      if (!root) return; t += dt; const k = t < len ? 1 - t / len : 0; flashH.intensity = 620 * power * k * k; flash.visible = flash.visible && t < .05;
      for (let i = late.length - 1; i >= 0; i--) { const q = late[i]; if ((q.t -= dt) <= 0) { late.splice(i, 1); if (!q.e.gone) wet(q.e, q.big); } }
      for (const b of bolts) { if (!b.o.visible) continue; b.t += dt; if (b.t < b.fly) { b.o.position.lerpVectors(b.from, b.to, b.t / b.fly); continue; } if (b.e) { if (b.e.gone || b.t > 40) { b.o.visible = false; b.e = null; continue; } if (!b.hit) { b.hit = true; wet(b.e, true); } const a = b.e.yaw - b.yaw, c = Math.cos(a), s = Math.sin(a), lie = b.e.state === 'down' ? .25 : 1; b.o.position.set(b.e.x + b.off.x * c - b.off.z * s, b.e.y + b.off.y * lie, b.e.z + b.off.x * s + b.off.z * c); } else { b.o.position.copy(b.to); if (!b.hit) { b.hit = true; v.copy(b.to); burst('sparks', v, EMBER); } if (b.t > 90) b.o.visible = false; } }
      for (const b of bolts) if (b.t < b.fly) b.hit = false;
      for (const s of flares) { const f = s.f; if (!f) continue; if (f.t <= 0) { s.f = null; s.o.visible = false; continue; } s.o.position.set(f.x, f.y, f.z); if (f.fly) { s.o.rotation.x += dt * 9; } const dim = Math.min(1, f.t / 2); s.c.scale.setScalar((1.1 + .5 * Math.sin(f.t * 41) * Math.sin(f.t * 17)) * (.3 + .7 * dim) * Math.max(1, Math.min(3, s.o.position.distanceTo(ctx.camera.position) / 9))); if ((s.s -= dt) <= 0) { s.s = f.fly ? .02 : .07; v.set(f.x, f.y + .06, f.z); EMBER.n = f.fly ? 2 : 1; burst('sparks', v, EMBER); if ((s.n = (s.n || 0) + 1) % 2) burst('steam', v, SMOKE); } }
    },
    reset() { if (!root) return; flash.visible = false; flashH.intensity = 0; late.length = 0; for (const b of bolts) { b.o.visible = false; b.e = null; b.t = 99; } for (const s of flares) { s.f = null; s.o.visible = false; } },
  };
  // A blow knocks the sea out of their clothes: a slap of water and a little mist, thrown away from you.
  function wet(e, big) { const d = Math.hypot(e.x - P.x, e.z - P.z) || 1; dir.set((e.x - P.x) / d, .35, (e.z - P.z) / d); v.set(e.x - dir.x * .2, e.y + (e.state === 'down' ? .35 : 1.2), e.z - dir.z * .2); WET.n = big ? 26 : 14; burst('drip', v, WET); MIST.n = big ? 5 : 3; burst('mist', v, MIST); }
  const ro = { hit: false, dist: 0 }; function reach(ray, far) { const ph = ctx.sys.physics; if (!ph?.ray) return far; ph.ray(ray.origin, ray.dir, far, ro); return ro.hit ? ro.dist : far; }
  return api;
}
