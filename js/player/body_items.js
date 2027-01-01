// The things he holds: assets/models/held.glb (tools/blender/held.py), how each is gripped, and how it moves in a blow.
// Item axes: +Y business end, -Z striking face (or the underside of a gun), origin where the main hand closes.
// g = where the grip is, in the hands' frame (x right, y up, z back, metres from the eye); r = where +Y points; e = where -Z points.
import * as THREE from 'three'; import { makeBell } from './body_more.js';
const H = (at, rod, palm, beta, curl, o) => ({ at, rod, palm, beta, curl, ...o }), G1 = [.8, .86, .9, .92, .94], GUN = [.6, .42, .84, .88, .9];
export const ITEMS = {
  flashlight: { two: false, main: H([0, -.005, 0], [0, 1, 0], [-1, 0, 0], 1.45, [.6, [.45, .1, 1.22], [.59, .31, .87], [.66, .17, .73], [.45, .1, .59]], { off: .047 }) },   // measured: every finger lies on the tube and none goes through it
  club: { two: false, main: H([0, .01, 0], [0, 1, 0], [-1, 0, 0], 1.15, G1), rest: { g: [.21, -.31, -.42], r: [-.2, .86, -.42], e: [-.1, -.45, -.9] }, blow: [
    [.0, null], [.20, { g: [.34, -.02, -.20], r: [.45, .62, .62], e: [-.5, .5, -.7] }], [.32, { g: [.02, -.17, -.60], r: [-.55, .05, -.83], e: [-.75, -.35, .5] }], [.44, { g: [-.24, -.40, -.42], r: [-.86, -.5, -.05], e: [-.3, -.6, .7] }], [1, null]] },
  bat: { two: true, main: H([0, .055, 0], [0, 1, 0], [-1, 0, 0], 1.25, G1), off: H([0, -.045, 0], [0, 1, 0], [1, 0, 0], 1.25, G1), rest: { g: [.13, -.30, -.40], r: [.12, .9, -.36], e: [-.1, -.35, -.9] }, blow: [
    [0, null], [.19, { g: [.25, -.08, -.26], r: [.62, .52, .58], e: [-.5, .3, -.8] }], [.31, { g: [-.02, -.20, -.54], r: [-.25, -.02, -.97], e: [-.95, -.1, .2] }], [.43, { g: [-.22, -.22, -.38], r: [-.93, .1, .2], e: [.1, -.2, .9] }], [1, null]] },
  axe: { two: true, main: H([0, .17, 0], [0, 1, 0], [-1, 0, 0], 1.3, G1), off: H([0, -.11, 0], [0, 1, 0], [1, 0, 0], 1.3, G1), rest: { g: [.10, -.44, -.38], r: [.22, .9, -.34], e: [-.25, -.3, -.9] }, blow: [
    [0, null], [.22, { g: [.12, -.02, -.28], r: [.22, .72, .62], e: [0, .5, -.85] }], [.31, { g: [.02, -.24, -.50], r: [-.03, .05, -1], e: [0, -1, -.05] }], [.5, { g: [-.02, -.42, -.40], r: [-.08, -.5, -.86], e: [0, -.86, .5] }], [1, null]] },
  flare: { two: false, main: H([0, -.012, -.030], [0, -.12, 1], [-1, 0, 0], 1.45, GUN), rest: { g: [.15, -.205, -.44], r: [-.03, .03, -1], e: [0, -1, 0] }, kick: [.05, .07, .5] },
  harpoon: { two: true, main: H([0, -.014, -.030], [0, -.2, 1], [-1, 0, 0], 1.4, GUN), off: { at: [0, .27, -.004], f: [.86, .5, -.02], palm: [.12, 0, 1], depth: .05, curl: [.3, .62, .66, .68, .7] }, rest: { g: [.125, -.215, -.34], r: [-.05, .025, -1], e: [0, -1, 0] }, kick: [.06, .03, .12] },
  shotgun: { two: true, main: H([0, -.075, -.002], [0, -.75, .66], [-1, 0, 0], 1.3, GUN), off: { at: [0, .15, .004], f: [.86, .5, -.02], palm: [.12, 0, 1], depth: .05, curl: [.3, .62, .66, .68, .7] }, rest: { g: [.12, -.225, -.36], r: [-.05, .04, -1], e: [0, -1, 0] }, kick: [.10, .08, .32] },
  can: { two: true, body: true, main: { at: [.035, -.002, 0], f: [0, -1, .12], palm: [0, 0, 1], curl: [.5, .82, .85, .85, .82] }, off: { at: [-.038, -.002, 0], f: [0, -1, .12], palm: [0, 0, 1], curl: [.5, .82, .85, .85, .82] }, rest: { g: [0, -.55, -.42], r: [0, 1, .03], e: [0, .03, -1] } },
  bulb: { left: true, main: { at: [0, .0, 0], f: [.25, .9, -.35], palm: [1, .0, 0], curl: [.42, .44, .46, .48, .5] }, rest: { g: [-.13, -.24, -.42], r: [.08, 1, -.12], e: [0, 0, -1] } },
  rag: { left: true, main: { at: [0, .015, 0], f: [0, .35, -.94], palm: [0, -1, 0], curl: [.2, .25, .26, .28, .3] }, rest: { g: [-.15, -.27, -.42], r: [0, 1, .2], e: [0, .2, -1] } },
  mirror: { left: true, main: { at: [-.113, .10, 0], rod: [0, 1, 0], palm: [1, 0, 0], beta: 1.5, curl: [.35, .6, .62, .64, .66] }, rest: { g: [-.05, -.30, -.42], r: [.05, .98, -.2], e: [0, .2, .98] } },
  pen: penGrip([-.34, -.72, -.60], [.1, -.62, .78], [-.52, -.36, -.77], [-.50, -.80, .32], { at: [0, -.008, 0], depth: .152, off: .052, curl: [.72, .36, .5, .75, .85] }, [.10, -.25, -.42]),
  bell: { left: false, main: H([0, -.012, 0], [0, -1, 0], [-1, 0, 0], 1.3, G1), rest: { g: [.085, .035, -.54], r: [-.12, -.97, -.20], e: [0, -.20, .97] } },   // held mouth down
  gloves: { two: true, fists: true },
};
// A pen is easier to think of the other way round: where its point goes, and how the hand lies, both as he sees them (x right, y up, z back). r point, e underside, f fingers, p palm
export function penGrip(r, e, f, p, main, g) { const V = (x) => new THREE.Vector3(...x).normalize(), y = V(r), x = y.clone().cross(V(e).negate()).normalize(), z = x.clone().cross(y), to = (q) => { const v = V(q); return [v.dot(x), v.dot(y), v.dot(z)]; }; return { left: false, main: { ...main, f: to(f), palm: to(p) }, rest: { g, r, e } }; }
export const SLOTS = ['club', 'bat', 'gloves', 'axe', 'flare', 'harpoon', 'shotgun'];
// Loads the models. get(name) gives one shared Group (hidden until shown). Without the file a plain rod stands in and the log says so.
export function createItems(ctx) {
  const out = new Map(), spans = new Map(), root = new THREE.Group(); root.name = 'held'; let src = null, lens = null;
  return {
    root, get lens() { return lens; }, found: false,
    async load() {
      const g = await ctx.assets.model('held'); this.found = !!g; if (!g) { console.warn('[body] held.glb is missing: plain rods stand in for what he carries'); return; } src = g.scene;
      src.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const m = o.material; if (m.name === 'held') { m.envMapIntensity = 1; if (m.map) m.map.anisotropy = 4; } else if (m.name === 'glass') { m.transparent = true; m.depthWrite = false; m.opacity = .2; o.castShadow = false; } else if (m.name === 'lens') { lens = m; m.emissive = new THREE.Color('#EFF6FF'); m.emissiveIntensity = 0; o.castShadow = false; } });
    },
    get(name) {
      if (out.has(name)) return out.get(name); if (name === 'bell') { const g = makeBell(); g.name = name; g.visible = false; root.add(g); out.set(name, g); return g; } let o = null; src?.traverse(n => { if (!o && n.name === name.replace('.R', '')) o = n; }); const g = new THREE.Group(); g.name = name; if (o) { const c = o.clone(true); c.position.set(0, 0, 0); g.add(c); } else if (!/glove/.test(name)) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.016, .018, .4, 10).translate(0, .1, 0), new THREE.MeshStandardMaterial({ color: 0x17191a, roughness: .7 })); m.castShadow = true; g.add(m); }
      g.visible = false; root.add(g); out.set(name, g); return g;
    },
    // how far a thing goes past the grip, in its own axes: hi and lo along Y, and its edges. Measured once
    span(name) { let b = spans.get(name); if (b) return b; const g = this.get(name), p = g.position.clone(), q = g.quaternion.clone(), up = g.parent; up?.remove(g); g.position.set(0, 0, 0); g.quaternion.identity(); g.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(g); up?.add(g); g.position.copy(p); g.quaternion.copy(q); spans.set(name, b); return b; },
    hideAll() { for (const g of out.values()) g.visible = false; },
  };
}
