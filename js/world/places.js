// Everything built on Black Rock that is not the tower. Geometry is in places-build.js; this file places it, lights it, moves the moving parts and answers for names.
// API: anchor(name,out) object(name) show(name,on) place(name,x,y,z,yaw,roll) move(name,dx,dy,dz) wet(x,z,r) roomAt(pos) -> 'boathouse'|'shed'|'horn'|'throat'|'wreck'|null
import * as THREE from 'three'; import { Kit, wetMaterials, rnd } from './places-kit.js'; import { buildAll } from './places-build.js'; import { PLACES } from '../core/map.js';
const SHUT = new Set(['cellar', 'kitchen', 'workshop', 'radio', 'bunk', 'watch', 'service']);       // rooms of the tower: nothing outside is drawn while no window or open door shows it
export default function create(ctx) {
  const anchors = new Map(), objects = new Map(), groups = [], S = ctx.state; let wetNow = -1, door = { a: 0, want: 0, h: null }, puddles = [], tube = null, blink = null, hornAir = 0;
  const api = {
    anchor(n, out) { const a = anchors.get(n); if (!a) return null; if (a.obj) { out.copy(a.p).applyMatrix4((a.obj.updateWorldMatrix(true, false), a.obj.matrixWorld)); } else out.copy(a.p); return out; },
    put(n, p) { anchors.set(n, { p: p.clone(), obj: null }); }, putObject(n, o) { objects.set(n, o); },          // places built by other files (secrets-*.js)
    object: (n) => objects.get(n) || null, names: () => [...anchors.keys()],
    show(n, on) { const o = objects.get(n); if (o) { o.visible = on; o.userData.off = !on; } }, place(n, x, y, z, yaw = 0, roll = 0) { const o = objects.get(n); if (o) { o.position.set(x, y, z); o.rotation.set(0, -yaw, roll); } }, move(n, x, y, z) { const o = objects.get(n); if (o) { o.position.x += x; o.position.y += y; o.position.z += z; } },
    roomAt(p) { if (p.x > 74 && ctx.sys.wreck?.inside?.(p)) return 'wreck'; const B = PLACES.boathouse, H = PLACES.shed; if (Math.abs(p.x - B[0]) < 4.7 && Math.abs(p.z - B[1]) < 3.35 && p.y < 5.5) return 'boathouse'; if (Math.abs(p.x - H[0]) < 2.95 && Math.abs(p.z - H[1]) < 2.35 && p.y > 6) return 'shed'; if (Math.hypot(p.x - PLACES.horn[0], p.z - PLACES.horn[1]) < 2.4 && p.y > 3.8) return 'horn'; if (p.y < 3.4 && p.z < 3 && ctx.sys.secrets?.throat?.inside(p) >= 0) return 'throat'; return null; },
    wet(x, z, r) { if (!ctx.renderer) return; let m = puddles.find(q => !q.visible); if (!m) { if (puddles.length > 11) return; m = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshStandardMaterial({ color: 0x0a0e0e, roughness: .06, metalness: 0, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; puddles.push(m); ctx.scene.add(m); } m.visible = true; m.position.set(x, 1.765, z); m.scale.set(r, r * .7, 1); },
    async init() {
      const mk = (name, x, z, parent = ctx.scene) => { const g = new THREE.Group(); g.name = name; parent.add(g); objects.set(name, g); const k = new Kit(ctx, g); if (x !== undefined) groups.push({ g, x, z }); return k; };
      const an = (n, k, x, y, z, obj) => anchors.set(n, obj ? { p: new THREE.Vector3(x, y, z), obj } : { p: k.world(x, y, z) });
      const r = buildAll(ctx, { mk, an, objects, light: (o) => ctx.sys.lights?.practical?.(o) || null }); tube = r.tube; blink = r.blink; api.parts = r; if (r.door) { door.o = r.door; door.box = r.doorBox; } setDoor(0);
      for (const n of ['patience', 'coat', 'torch']) api.show(n, false);
    },
    reset() { setDoor(0); door.a = 0; for (const p of puddles) p.visible = false; },
    fixed(dt) { const open = S.morgue ? !S.morgue.locked : false; if ((open ? 1 : 0) !== door.want) setDoor(open ? 1 : 0); door.a += (door.want - door.a) * Math.min(1, dt * 3); },
    update(dt) {
      const P = ctx.camera.position, t = ctx.time.now, w = S.weather.wet; if (Math.abs(w - wetNow) > .01) { wetNow = w; wetMaterials(w); } const inT = SHUT.has(S.player.room) && ctx.sys.tower?.seesOutside === false; const far = ctx.quality?.far ?? 400;
      for (const q of groups) { const d = Math.hypot(P.x - q.x, P.z - q.z); q.g.visible = !inT && d < far && !q.g.userData.off; const dt2 = q.g.userData.detail; if (dt2) dt2.visible = d < 38; } if (door.o) door.o.rotation.y = -door.a * 1.9;
      if (tube) { const near = Math.hypot(S.player.x - PLACES.boathouse[0], S.player.z - PLACES.boathouse[1]) < 9, want = near && !S.morgue?.locked ? 1 : 0; tube.t = want ? tube.t + dt : 0; const k = !want ? 0 : tube.t < 1.1 ? (Math.sin(tube.t * 47) * Math.sin(tube.t * 13) > .35 ? .7 : .02) : .96 + Math.sin(t * 100) * .02; tube.mat.emissiveIntensity = k * 2.6; if (tube.light) tube.light.intensity = k * tube.base; }
      if (blink && !blink.own) { const on = (t % 2.4) < 1.1 ? 1 : .03; blink.mat.emissiveIntensity = on * 3; if (blink.light) blink.light.intensity = on * blink.base; }
      const r = api.parts; if (r?.dockLamp) { const k = r.dockLamp.off ? 0 : .82 + .1 * Math.sin(t * 9.3) * Math.sin(t * 2.1); r.dockLamp.mat.emissiveIntensity = k * 2.2; if (r.dockLamp.light) r.dockLamp.light.intensity = k * r.dockLamp.base; } if (r?.shedLamp) { const on = S.lamp.gen && S.lamp.fuel > 0 ? 1 : 0; r.shedLamp.mat.emissiveIntensity = on * 3; if (r.shedLamp.light) r.shedLamp.light.intensity = on * r.shedLamp.base; if (r.flywheel && on) r.flywheel.rotation.x = -t * 69; if (r.engine) r.engine.position.y = on ? Math.sin(t * 138) * .0016 : 0; }
      if (r?.bell) { bellA += bellV * dt; bellV += (-bellA * 22 - bellV * .8) * dt; r.bell.rotation.x = bellA; }
    },
  };
  let bellA = 0, bellV = 0; ctx.bus.on('bell', () => { bellV += 2.2; });
  function setDoor(v) { door.want = v; const B = door.box; if (!B) return; if (door.h != null) { ctx.sys.physics?.removeStatic?.(door.h); door.h = null; } if (!v) door.h = ctx.sys.physics?.addStaticBox?.(...B, { surface: 'wood' }); }
  return api;
}
