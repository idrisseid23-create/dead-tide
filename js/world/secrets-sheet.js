// A sheet with somebody standing under it, for the boathouse on Night 5. One shape, drawn once for all of them.
// standing() -> BufferGeometry: feet at y 0, face towards -z (north, like everybody at yaw 0), 1.74 m high, with uv, colour (darker in the folds) and normals. About 2,000 triangles.
import * as THREE from 'three';
// height, half width, half depth, how far forward the middle is, how deep the folds are
const ROWS = [[1.74, .004, .004, -.03, 0], [1.732, .038, .044, -.03, 0], [1.71, .066, .08, -.03, 0], [1.67, .083, .104, -.032, .001], [1.62, .09, .113, -.036, .002], [1.57, .088, .112, -.04, .002], [1.525, .084, .1, -.04, .003], [1.48, .092, .094, -.03, .004], [1.445, .122, .1, -.02, .005], [1.415, .168, .108, -.012, .006], [1.385, .204, .114, -.008, .007], [1.34, .226, .122, -.006, .008], [1.26, .238, .132, -.006, .011], [1.15, .24, .138, -.006, .014], [1.02, .24, .142, -.008, .017], [.88, .243, .148, -.01, .02], [.74, .246, .154, -.014, .023], [.6, .248, .16, -.016, .026], [.46, .252, .168, -.016, .03], [.32, .258, .178, -.016, .034], [.19, .266, .19, -.016, .038], [.08, .276, .203, -.016, .043], [.012, .292, .222, -.016, .05]];
const N = 44, bump = (v, c, w) => { const k = (v - c) / w; return Math.exp(-k * k); };
// long folds that hang from the head and shoulders: sharp outside, round inside, and they wander a little on the way down
const fold = (a, y) => { const w = .5 * Math.sin(y * 2.1 + a * 2) + .25 * Math.sin(y * 5.3 + a * 3), f = (n, p, k) => Math.pow(.5 + .5 * Math.sin(a * n + p + w * k), 1.8) - .36; return .6 * f(7, .4, 1) + .34 * f(11, 2.1, 1.4) + .2 * f(17, 4, .8); };
export function standing() {
  const pos = [], uv = [], col = [], idx = [];
  for (let j = 0; j < ROWS.length; j++) {
    const [y, hw, hd, fz, k] = ROWS[j], lo = 1 - y / 1.74; for (let i = 0; i <= N; i++) {
      const a = i / N * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), F = fold(a, y); let r = 1 + F * k / .2, px = s * hw * r, pz = -c * hd * r + fz; // a 0 is the front
      if (c > 0) { const m = c * c * c; pz -= m * (.013 * bump(y, 1.58, .04) * bump(s, 0, .3) + .008 * bump(y, 1.625, .018) * bump(s, 0, .7) + .009 * bump(y, 1.5, .022) * bump(s, 0, .3)) - m * (.007 * bump(y, 1.6, .02) * bump(Math.abs(s), .42, .2) + .006 * bump(y, 1.535, .012) * bump(s, 0, .35)); pz -= m * .02 * bump(y, 1.0, .09) * bump(s, 0, .55); } // brow, nose, chin, the hollows of the eyes and mouth, hands folded
      px += .022 * Math.sign(s) * bump(y, 1.05, .22) * Math.abs(s); const yy = y < .1 ? Math.max(.004, y + .02 * Math.sin(a * 5 + 1) * (1 - y * 8)) : y - .004 * F * lo;
      pos.push(px, yy, pz); uv.push(i / N * 1.5, (1.74 - y) * .9); const d = .9 + Math.max(-.34, Math.min(.1, F * (.15 + .75 * lo))) - .2 * bump(y, 1.47, .035) * (c > 0 ? 1 : .6) - .22 * bump(y, 0, .07); col.push(d, d, d * .985);
      if (j && i) { const q = j * (N + 1) + i, u = q - N - 1; idx.push(u - 1, u, q - 1, u, q, q - 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j < ROWS.length; j++) { const a = j * (N + 1), b = a + N, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } // no seam down the front
  return g;
}
