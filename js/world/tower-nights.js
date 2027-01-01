// How the rooms look on each night. Drawing only: rooms.js decides, this file moves cloth, tools and chairs.
//   makeNights(ctx, tower) -> { set(night, look), torch(where|null), him(out), tools, beds }
//   look.beds: 'made' | 'slept' (bed 3) | 'wet' | 'rope' (blankets gone out of the window) | 'dents' (all five)
import * as THREE from 'three'; import { TOP } from '../core/map.js'; import { mendStairs, makeTools, makeCloth } from './tower-mend.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// a man on his back, seen from above: capsules [x0, z0, x1, z1, r], feet at -x, head at +x
const BODY = [[.12, 0, .42, 0, .17], [.38, -.13, .38, .13, .11], [-.02, 0, .1, 0, .165], [0, -.085, -.44, -.1, .085], [0, .085, -.44, .1, .085], [-.44, -.1, -.82, -.1, .062], [-.44, .1, -.82, .1, .062], [.38, -.2, .02, -.25, .052], [.38, .2, .02, .25, .052]];
const press = (x, z) => { let k = 0; for (const [a, b, c, d, r] of BODY) { const u = c - a, w = d - b, t = clamp(((x - a) * u + (z - b) * w) / (u * u + w * w)), q = Math.hypot(x - a - u * t, z - b - w * t) / r; k = Math.max(k, 1 - sm(.62, 1.2, q)); } return k; };

export function makeNights(ctx, tower) {
  const draw = !!ctx.renderer && !!tower?.mats, obj = (n) => tower?.object?.(n) || null, mesh = (n) => { let m = null; obj(n)?.traverse(o => { if (o.isMesh && !m) m = o; }); return m; }; if (!draw || !tower.ready) return { set() {}, torch() {}, him() {}, tools: null, beds: null };
  mendStairs(tower.root); const tools = makeTools(tower.root, obj('tool_wall')), cloth = {}, rest = {}, U = tower.mats.U; for (const n of ['blanket_1', 'blanket_2', 'blanket_3', 'blanket_4', 'pillow_1', 'pillow_2', 'pillow_3', 'pillow_4']) { const o = obj(n); if (!o) continue; cloth[n] = makeCloth(mesh(n)); rest[n] = { p: o.position.clone(), r: o.rotation.clone() }; }
  let fifth = null, torch = null, scratch = null, him = null;

  // ---- cloth
  const dented = (p, c) => { if (p.y < .1) return; const k = press(p.x, p.z), edge = 1 - sm(.27, .36, Math.abs(p.z)); p.y += .062 * (1 - k) * edge; c.v = 1 - .42 * k * edge; }, headIn = (d) => (p, c) => { const g = Math.exp(-(p.x * p.x + p.z * p.z) / .013); if (p.y > .05) p.y = .05 + (p.y - .05) * (1 - d * g); c.v = 1 - .34 * g; };
  function thrown(p, c) { // pulled back in one go, by someone who got up in the dark
    const s = clamp((p.x + .9) / 1.38), top = p.y > .1, side = clamp(.5 + p.z * .9), pull = s * (.34 + .3 * side); p.x = p.x - pull * (p.x + .9); const r = sm(.3, .95, s); if (top) { const w = Math.abs(Math.sin(s * 17 + p.z * 5)) * .05 + Math.abs(Math.sin(s * 31 - p.z * 11)) * .022; p.y += r * (w + .035 * sm(.8, 1, s)); c.v = 1 - .3 * r * (1 - w / .072); } else p.z += Math.sign(p.z) * r * .03 * Math.sin(s * 23);
  }
  const limp = (p, c) => { c.v = .8; if (p.y < .1) { p.z *= .97; p.y -= .015 * Math.abs(Math.sin(p.x * 14)); } else p.y -= .006; };
  function bedFive(on) { // somebody has made it up. There was never a mattress
    if (!fifth && on) { const b = obj('bed_5'), q = mesh('blanket_4'), w = mesh('pillow_4'); if (!b || !q || !w) return; fifth = new THREE.Group(); fifth.name = 'bed five, made'; fifth.position.copy(b.position); fifth.position.y -= TOP; fifth.quaternion.copy(b.quaternion);
      for (const [m, x, y, fn, yaw] of [[q, .03, .30, dented, 0], [w, .66, .405, headIn(.85), .05]]) { const g = m.geometry.clone(), k = new THREE.Mesh(g, m.material); k.position.copy(m.position); k.quaternion.copy(m.quaternion); k.scale.copy(m.scale); k.castShadow = k.receiveShadow = true; makeCloth(k)?.shape(fn); const h = new THREE.Group(); h.position.set(x, y, 0); h.rotation.y = yaw; h.add(k); fifth.add(h); }
      (obj('blanket_4').parent || tower.root).add(fifth); }
    if (fifth) fifth.visible = on;
  }
  function beds(kind) {
    for (const n in cloth) { cloth[n]?.back(); const o = obj(n); o.position.copy(rest[n].p); o.rotation.copy(rest[n].r); o.visible = true; } bedFive(false); U.uSoak.value = kind === 'wet' ? 1 : 0; const sash = obj('win_bunk_a'); if (sash) { sash.userData.y0 ??= sash.position.y; sash.position.y = sash.userData.y0 + (kind === 'rope' ? .36 : 0); }
    if (kind === 'slept') { cloth.blanket_3?.shape(thrown); cloth.pillow_3?.shape(headIn(.8)); const p = obj('pillow_3'); if (p) { p.rotation.y += .2; p.position.y -= .004; } }
    else if (kind === 'wet') for (const n in cloth) cloth[n]?.shape(limp);
    else if (kind === 'rope') for (let i = 1; i <= 4; i++) { const o = obj('blanket_' + i); if (o) o.visible = false; }
    else if (kind === 'dents') { for (let i = 1; i <= 4; i++) { cloth['blanket_' + i]?.shape(dented); cloth['pillow_' + i]?.shape(headIn(.85)); } bedFive(true); }
  }
  // ---- what is behind the axe: four short rows, pale where the paint is gone
  function marks() {
    const p = tower.anchor('axe_peg', new THREE.Vector3()); if (!p || scratch) return; const W = 64, H = 128, d = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let a = 0; for (let f = 0; f < 4; f++) for (let s = 0; s < 2; s++) { const t = y / H, x0 = 10 + f * 13 + s * 4 + 5 * Math.sin(t * 2.2 + f) - t * 6, top = .1 + .07 * Math.abs(f - 1.4) + s * .12, end = .86 - .1 * f * (1 - s) - s * .2; if (t > top && t < end) a = Math.max(a, clamp(1.25 - Math.abs(x - x0) / (1.1 - .6 * (t - top))) * sm(top, top + .04, t) * (1 - sm(end - .25, end, t))); } const i = (y * W + x) * 4, g = .8 + .2 * Math.sin(x * 9 + y * 3); d[i] = 190 * g; d[i + 1] = 176 * g; d[i + 2] = 150 * g; d[i + 3] = a * 235; }
    const t = new THREE.DataTexture(d, W, H); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.flipY = true; t.needsUpdate = true; scratch = new THREE.Mesh(new THREE.PlaneGeometry(.085, .17), new THREE.MeshStandardMaterial({ map: t, roughness: .9, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, side: THREE.DoubleSide })); const a = Math.atan2(p.x, -p.z), r = 3.478; scratch.position.set(Math.sin(a) * r, p.y - TOP - .17, -Math.cos(a) * r); scratch.rotation.y = -a; scratch.name = 'behind the axe'; (obj('paint_tin')?.parent || tower.root).add(scratch);
  }
  marks();
  // ---- chairs: [name, dx, dz, turn] from where they stand in the model
  const CHAIRS = { 2: [['chair_3', -.05, -.22, .5]], 4: [['chair_2', .1, .1, Math.PI * .93], ['chair_3', .3, .1, 2.3], ['chair_4', -.1, .15, 2.9]] };
  const chairs = (n) => { for (let i = 1; i <= 4; i++) tower.parts.place('chair_' + i, 0, 0, 0); for (const c of CHAIRS[n] || []) tower.parts.place(...c); };

  return {
    tools, beds, cloth,
    set(night, look) { tools?.set(look.tools === 'size'); beds(look.beds); chairs(night); if (look.beds === 'wet') for (const [n, dx] of [['bed_1_lie', -.3], ['bed_3_lie', .25], ['bed_3_lie', -.5]]) { const p = tower.anchor(n, new THREE.Vector3()); if (p) tower.puddle(p.x * .78 + dx * .3, TOP + 10.8, p.z * .78); } },
    // the flashlight standing in its cradle, or not there
    torch(at) {
      if (!torch && at) { const g = new THREE.LatheGeometry([[0, 0], [.018, 0], [.02, .01], [.018, .02], [.018, .125], [.03, .15], [.032, .158], [.032, .185], [.027, .187], [.024, .178], [0, .176]].map(([x, y]) => new THREE.Vector2(x, y)), 20); torch = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: .42, metalness: .35 })); torch.castShadow = true; torch.name = 'flashlight in its cradle'; tower.root.add(torch); }
      if (!torch) return; torch.visible = !!at; if (at) { torch.position.set(at.x, at.y - TOP, at.z); const a = Math.atan2(at.x, -at.z); torch.position.x -= Math.sin(a) * .05; torch.position.z += Math.cos(a) * .05; torch.position.y -= .06; }
    },
    // the fuse marked HIM, in your fingers or in its place. It is part of the merged room mesh, so it is drawn back a finger's length
    him(out) {
      if (him === null) { him = false; const f = obj('fuse_8'); if (f) { const c = new THREE.Vector3().copy(f.position), a = new THREE.Vector3(), E = []; tower.root.traverse((o) => { if (!o.isMesh || !/^static_service/.test(o.name)) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (Math.hypot(a.x - c.x, a.y - c.y, a.z - c.z) < .062 && Math.abs(a.y - c.y) < .025) { const r = Math.hypot(a.x, a.z), depth = (a.x - c.x) * -c.x / Math.hypot(c.x, c.z) + (a.z - c.z) * -c.z / Math.hypot(c.x, c.z); if (depth > .0035 && r) E.push({ P, i, p: new THREE.Vector3().fromBufferAttribute(P, i), m: o.matrixWorld }); } } }); him = { E, on: false, c }; } }
      if (!him || him.on === !!out) return; him.on = !!out; const a = new THREE.Vector3(), inv = new THREE.Matrix4(); for (const e of him.E) { if (!out) e.P.setXYZ(e.i, e.p.x, e.p.y, e.p.z); else { a.copy(e.p).applyMatrix4(e.m); a.lerp(him.c, 1); a.applyMatrix4(inv.copy(e.m).invert()); e.P.setXYZ(e.i, a.x, a.y, a.z); } (e.P.data ?? e.P).needsUpdate = true; }   // pulled: it is gone from the board
    },
  };
}
