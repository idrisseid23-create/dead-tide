// Two things you only see when they have had you: the lamp wobbling far above through black water, and, when you wake, the wet rope round your left wrist.
// Water as thick as this hides the real lamp, so its light is drawn here: three soft discs near the eye, in the lamp's direction, sliding over each other.
// API: createUnder({ ctx, P, info }) -> { update(dt), rope, glim }     P.rescued shows the rope until the night is over. info.under 0..1 shows the lamp.
import * as THREE from 'three';
const TURNS = 2.6, SEG = 120, SIDES = 6, NEAR = 5;
export function createUnder({ ctx, P, info }) {
  if (!ctx.renderer) return { update() {}, rope: null, glim: null };
  const rope = makeRope(), glim = new THREE.Group(), discs = [], tex = disc(), v = new THREE.Vector3(), eye = new THREE.Vector3(); let hung = null, t = 0;
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false })); m.renderOrder = 50; m.frustumCulled = false; discs.push(m); glim.add(m); } glim.name = 'lamp through water'; glim.visible = false; ctx.scene.add(glim);
  return {
    rope, glim,
    update(dt) {
      t += dt; const hand = P.rescued ? ctx.sys.body?.human?.bones?.handL : null;
      if (hand !== hung) { rope.removeFromParent(); hung = hand; if (hand) { const fore = hand.parent; rope.position.copy(hand.position).multiplyScalar(.93); rope.quaternion.setFromUnitVectors(v.set(0, 1, 0), eye.copy(hand.position).normalize()); fore.add(rope); } }
      const k = info.on ? Math.min(1, Math.max(0, (info.under - .5) * 2)) * Math.min(1, .15 + (ctx.state.lamp.level || 0)) * (ctx.state.lamp.on === false ? 0 : 1) : 0; glim.visible = k > .01; if (!glim.visible) return;
      const c = ctx.camera; c.getWorldPosition(eye); v.set(0, ctx.map.LAMP_Y, 0).sub(eye).normalize(); glim.position.copy(eye).addScaledVector(v, NEAR); glim.quaternion.copy(c.quaternion); const far = 1 - .55 * Math.min(1, Math.max(0, (info.t - 19) / 11));
      for (let i = 0; i < 3; i++) { const m = discs[i], a = t * (1.1 + i * .43) + i * 2.1; m.position.set(Math.sin(a) * .16 + Math.sin(a * 2.3) * .06, Math.cos(a * .8) * .09, 0); m.scale.set((.55 + .5 * i) * (1 + .22 * Math.sin(a * 1.7)) * far, (.4 + .42 * i) * (1 + .26 * Math.cos(a * 1.3)) * far, 1); m.material.color.setRGB(.95, 1.1, .78).multiplyScalar(k * [1.1, .42, .16][i] * (.85 + .15 * Math.sin(t * 5 + i))); }
    },
  };
}
function disc() { const n = 64, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - n / 2 + .5, y - n / 2 + .5) / (n / 2), a = Math.max(0, 1 - r), i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255 * a * a * (3 - 2 * a); d[i + 3] = 255; } const t = new THREE.DataTexture(d, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
// three strands laid round each other, two and a half turns of it, and an end that hangs
function makeRope() {
  const pos = [], col = [], idx = [], c = new THREE.Vector3(), c2 = new THREE.Vector3(), d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), at = (u, o) => { const th = u * TURNS * Math.PI * 2, R = .047 + .003 * Math.sin(th * 1.7); if (u <= 1) return o.set(Math.cos(th) * R, -.016 + u * .034 + .003 * Math.sin(th * 2.3), Math.sin(th) * R * .88); const e = TURNS * Math.PI * 2, w = u - 1; return o.set(Math.cos(e) * R + w * .05 * Math.cos(e), .018 + w * .30, Math.sin(e) * R * .88 + w * .09 * Math.sin(e) + Math.sin(w * 9) * .006); };
  for (let i = 0; i <= SEG; i++) { const u = i / SEG * 1.35; at(u, c); at(u + .004, c2); d.copy(c2).sub(c).normalize(); a.crossVectors(d, up).normalize(); b.crossVectors(a, d); for (let s = 0; s < SIDES * 2; s++) { const q = s / (SIDES * 2) * Math.PI * 2, lay = Math.cos(q * 3 + u * 190), r = .0062 * (1 + .2 * lay); pos.push(c.x + (a.x * Math.cos(q) + b.x * Math.sin(q)) * r, c.y + (a.y * Math.cos(q) + b.y * Math.sin(q)) * r, c.z + (a.z * Math.cos(q) + b.z * Math.sin(q)) * r); const k = .55 + .45 * lay; col.push(.17 * k + .03, .135 * k + .03, .085 * k + .025); } }
  const n = SIDES * 2; for (let i = 0; i < SEG; i++) for (let s = 0; s < n; s++) { const p = i * n + s, q = i * n + (s + 1) % n; idx.push(p, q, p + n, q, q + n, p + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: 0, side: THREE.DoubleSide })); m.name = 'wet rope'; m.frustumCulled = false; m.castShadow = true; return m;
}
