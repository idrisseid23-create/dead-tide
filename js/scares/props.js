// Small things only the scares own: bare wet feet up a wall, a tooth, a fingerprint, a hand cut from a real model, a covered mirror, a written tag, a bloom of breath.
// makeProps(ctx) -> functions; each makes its thing once, on first use, and gives back an Object3D (null when nothing is drawn). Who asks for it shows, moves and hides it.
import * as THREE from 'three';
const noise = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function soft(n, m, f) { const d = new Uint8Array(n * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.max(0, Math.min(1, f((x + .5) / n, (y + .5) / m))) * 255; } const t = new THREE.DataTexture(d, n, m); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
// heel, outer edge, ball, five toes. v runs from heel (0) to toes (1). The wet has started to run back down.
const TOES = [[.5, .13, .17, .11], [.46, .32, .11, .17], [.47, .58, .23, .15], [.35, .8, .07, .08], [.49, .85, .055, .07], [.6, .83, .05, .06], [.7, .79, .045, .055], [.79, .73, .04, .05]];
const foot = () => soft(64, 128, (u, v) => { let a = 0; for (const [x, y, rx, ry] of TOES) a = Math.max(a, (1.12 - Math.hypot((u - x) / rx, (v - y) / ry)) * 4); a = Math.min(1, a) * (.74 + .26 * noise(Math.floor(u * 24), Math.floor(v * 40))); const run = v < .1 && Math.abs(u - .52) < .035 ? .7 : 0; return Math.max(a, run); });
const whorl = () => soft(64, 80, (u, v) => { const x = (u - .5) * 2, y = (v - .5) * 2, r = Math.hypot(x, y * .86); if (r > 1) return 0; const k = Math.hypot(x * 1.15, (y + .12) * .8), g = .5 + .5 * Math.sin(k * 46 + Math.sin(Math.atan2(y, x) * 2) * 1.4); return (g > .45 ? .9 : .12) * Math.min(1, (1 - r) * 5); });
const bloom = () => soft(48, 64, (u, v) => { const r = Math.hypot((u - .5) * 2.1, (v - .46) * 2.3); return Math.min(1, Math.max(0, 1.05 - r) * 1.6) * (.86 + .14 * noise(Math.floor(u * 48), Math.floor(v * 64))); });

export function makeProps(ctx) {
  const draw = !!ctx.renderer, made = {}, m4 = new THREE.Matrix4(), x = new THREE.Vector3(), once = (k, f) => draw ? made[k] ??= f() : null, V = (...a) => new THREE.Vector3(...a);
  const wet = (o) => new THREE.MeshStandardMaterial({ color: 0x07090a, roughness: .1, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, ...o });
  const cloth = () => { const m = ctx.assets.material('cloth', { side: THREE.DoubleSide, metalness: 0, color: 0x8b908b }); m.metalnessMap = null; return m; };
  return {
    // list: [{p, n: out of the wall, t: the way the toes point}]. Salt water and silt: pale on the dark walls, or nobody would see them
    feet(list) {
      const f = once('feet', () => { const i = new THREE.InstancedMesh(new THREE.PlaneGeometry(.122, .285), wet({ map: foot(), opacity: .62, color: 0x9aa197, roughness: .55 }), 40); i.frustumCulled = false; i.name = 'bare feet'; i.renderOrder = 2; ctx.scene.add(i); return i; }); if (!f) return null;
      list.slice(0, 40).forEach((s, k) => { x.crossVectors(s.t, s.n).normalize(); m4.makeBasis(x.multiplyScalar(k % 2 ? 1 : -1), s.t, s.n).setPosition(s.p.x + s.n.x * .006, s.p.y + s.n.y * .006, s.p.z + s.n.z * .006); f.setMatrixAt(k, m4); }); f.count = Math.min(40, list.length); f.material.side = THREE.DoubleSide; f.instanceMatrix.needsUpdate = true; f.visible = true; return f;
    },
    // a back tooth, clean and dry, five centimetres from root to crown
    tooth: () => once('tooth', () => {
      const g = new THREE.SphereGeometry(1, 40, 30), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let a = p.getX(i), b = p.getY(i), c = p.getZ(i); const ang = Math.atan2(c, a), sq = 1 / Math.max(Math.abs(Math.cos(ang)), Math.abs(Math.sin(ang))) ** .55, top = b > 0;
        if (top) { a *= .0155 * sq; c *= .0135 * sq; const cusp = .0026 * Math.cos(a / .0155 * 2.9) * Math.cos(c / .0135 * 2.9); b = Math.min(b * .021, .0145) - (b > .55 ? cusp + .0012 : 0); } else { const k = -b, two = Math.sign(a || 1), w = 1 - .55 * k; a = a * .0148 * sq * (1 - k * .5) + two * .0052 * k * k; c *= .0125 * sq * (w); b = -.032 * k ** .8; const split = Math.exp(-((a / .0035) ** 2)) * Math.max(0, k - .45); b += split * .024; } p.setXYZ(i, a, b, c); }
      g.computeVertexNormals(); const col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, .5 - p.getY(i) / .03)); col.set([.80 - k * .16, .75 - k * .24, .62 - k * .30], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: 0 })); m.castShadow = m.receiveShadow = true; m.name = 'tooth'; ctx.scene.add(m); return m;
    }),
    // one fingerprint, bent to the inside of a bulb of radius r
    print: (r = .07) => once('print', () => { const g = new THREE.SphereGeometry(r, 12, 12, Math.PI / 2 - .19, .38, Math.PI / 2 - .24, .48), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: whorl(), color: 0x0c0905, transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.renderOrder = 6; m.name = 'fingerprint'; return m; }),
    // somebody's breath on glass, w by h metres
    fog: (w, h) => once('fog', () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: bloom(), color: 0xaeb8b8, roughness: .95, metalness: 0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 })); m.renderOrder = 7; m.name = 'breath'; return m; }),
    // the end of a flashlight seen from in front: a small hard disc of light
    torch: () => once('torch', () => { const m = new THREE.Mesh(new THREE.CircleGeometry(.026, 20), new THREE.MeshBasicMaterial({ color: 0xf4f8ff, side: THREE.DoubleSide, transparent: true })); m.name = 'other flashlight'; m.visible = false; ctx.scene.add(m); return m; }),
    // a card of stiff paper with two lines in his own hand
    tag(lines) {
      const o = once('tag', () => { const c = document.createElement('canvas'); c.width = 256; c.height = 144; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const g = new THREE.PlaneGeometry(.11, .062, 6, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .006 * Math.cos(p.getX(i) * 40)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: .9, side: THREE.DoubleSide })); m.userData = { c, t }; m.name = 'tag'; m.castShadow = true; return m; }); if (!o) return null;
      const { c, t } = o.userData, k = c.getContext('2d'); k.fillStyle = '#b9b19c'; k.fillRect(0, 0, 256, 144); k.fillStyle = 'rgba(70,60,40,.25)'; for (let i = 0; i < 40; i++) k.fillRect(noise(i, 1) * 256, noise(i, 2) * 144, 1 + noise(i, 3) * 9, 1); k.fillStyle = '#8d8573'; k.beginPath(); k.arc(20, 72, 9, 0, 7); k.fill(); k.fillStyle = '#15171c'; k.textBaseline = 'middle'; k.font = '600 44px "Special Elite", "Courier New", monospace'; k.fillText(lines[0], 42, 50, 204); k.font = '24px "Special Elite", "Courier New", monospace'; k.fillText(lines[1], 42, 102, 204); t.needsUpdate = true; return o;
    },
    // Part of a person, cut by bone and set hard in a pose. Its origin is the wrist; fingers point down -y, the palm of a right hand faces -x.
    hand(model = 'sailor2', s = 'R') {
      return once('hand', () => {
        const h = ctx.sys.humans?.spawn?.(model, { lod: 0, skin: 'dead' }); if (!h) return null; h.pose('stand'); h.A.copy?.(h.now); h.A.hand(s, 'grip', .62); h.dirty = true; h.update(0, 0); h.root.updateMatrixWorld(true); const inv = h.bones['hand' + s].matrixWorld.clone().invert(), v = V(), want = new RegExp(`^(fore|twist|hand)${s}$|^f\\d${s}_`), out = new THREE.Group(); out.name = 'hand';
        h.root.traverse(o => { if (!o.isSkinnedMesh || !o.visible || !/skin/.test(o.material.name + o.name) || /head/.test(o.name + o.parent?.name)) return; const g = o.geometry, j = g.attributes.skinIndex, w = g.attributes.skinWeight, I = g.index, ok = (k) => { let b = 0, bw = 0; for (let c = 0; c < 4; c++) { const q = w.getComponent(k, c); if (q > bw) { bw = q; b = j.getComponent(k, c); } } return want.test(o.skeleton.bones[b].name); }, map = new Map(), idx = [], pos = [], uv = [], col = [], C = g.attributes.color, U = g.attributes.uv; o.skeleton.update();
          for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (!t.every(ok)) continue; for (const k of t) { let n = map.get(k); if (n === undefined) { map.set(k, n = map.size); o.getVertexPosition(k, v); v.applyMatrix4(o.matrixWorld).applyMatrix4(inv); pos.push(v.x, v.y, v.z); uv.push(U.getX(k), U.getY(k)); if (C) col.push(C.getX(k), C.getY(k), C.getZ(k), C.itemSize > 3 ? C.getW(k) : 1); } idx.push(n); } }
          if (!idx.length) return; const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); n.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (C) n.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); n.setIndex(idx); n.computeVertexNormals(); const m = new THREE.Mesh(n, o.material); m.castShadow = m.receiveShadow = true; out.add(m); });
        h.dispose(); if (!out.children.length) return null; ctx.scene.add(out); return out;
      });
    },
    // the wash mirror in the boathouse, always there, and the sheet that one night hangs over it. Hung at p, facing +n
    mirror(p, n) {
      return once('mirror', () => {
        const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x2b231b, roughness: .7 }), gl = new THREE.MeshStandardMaterial({ color: 0x8f9a9c, metalness: 1, roughness: .12 }); g.name = 'wash mirror'; const bar = (w, h, a, b) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .03), wood); m.position.set(a, b, .015); m.castShadow = true; g.add(m); }; bar(.5, .05, 0, .375); bar(.5, .05, 0, -.375); bar(.05, .8, -.225, 0); bar(.05, .8, .225, 0); const q = new THREE.Mesh(new THREE.PlaneGeometry(.42, .72), gl); q.position.z = .012; g.add(q);
        const c = new THREE.PlaneGeometry(.66, 1.24, 44, 60), a = c.attributes.position; for (let i = 0; i < a.count; i++) { const X = a.getX(i), v = .62 - a.getY(i), d = Math.max(0, v - .07), fold = (.010 + .03 * Math.min(1, d * 1.1)) * (Math.sin(X * 31 + Math.sin(d * 3) * .7) + .5 * Math.sin(X * 57 + 1.3 + d * 2)), pull = 1 - .10 * Math.exp(-(((d - .2) / .25) ** 2)); let y = .415 - d, z = .046 + fold * .55 + .012; if (v < .07) { const k = v / .07; z = -.012 + .062 * k + fold * .2 * k; y = .405 + .02 * Math.sin(k * 3.14); } y -= .035 * (X / .33) ** 2 * (1 - Math.min(1, d)) + .02 * Math.sin(X * 9 + 2) * d; a.setXYZ(i, X * pull, y, Math.max(z, d > .82 ? .02 : .036)); } c.computeVertexNormals();
        const s = new THREE.Mesh(c, cloth()); s.castShadow = s.receiveShadow = true; s.visible = false; s.name = 'sheet over the mirror'; g.add(s); g.userData.sheet = s; g.position.copy(p); g.rotation.y = Math.atan2(n.x, n.z); ctx.scene.add(g); return g;
      });
    },
    made,
  };
}
