// Looks for holes in the lighthouse: everything is painted black, behind it is magenta, and from many spots in every room we look all round.
// Window glass is painted too, so any magenta is a real gap (or a room the visibility code wrongly left out). node tools/test/tower_leaks.mjs [room,...] [--show]
import { open } from './lib.mjs';
const a = process.argv.slice(2), only = a.find(s => !s.startsWith('--'))?.split(','), show = a.includes('--show');
const g = await open({ query: 'debug&manual&q=low&only=tower', width: 320, height: 240 });
const r = await g.page.evaluate(({ only }) => {
  const c = window.DT, T = c.THREE, tw = c.sys.tower, R = c.renderer, S = c.state, rt = new T.WebGLRenderTarget(160, 160), cam = new T.PerspectiveCamera(92, 1, .04, 200), px = new Uint8Array(160 * 160 * 4), out = [], black = [T.FrontSide, T.BackSide, T.DoubleSide].map(side => new T.MeshBasicMaterial({ color: 0, side, fog: false }));
  for (let i = 0; i < 4; i++) { tw.fixed(.05); tw.update(.05); } tw.root.traverse(m => { if (m.isMesh && m.name !== 'tower shadow') m.material = black[m.material.side]; else if (m.isMesh) m.visible = false; }); c.scene.background = null; c.scene.fog = null; const DIR = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, .001], [0, -1, .001]];
  const UP = ['kitchen', 'workshop', 'radio', 'bunk', 'watch', 'service', 'lamp']; const spots = []; const H = 3.6, RAMP = 158 * Math.PI / 180;
  for (const q of tw.rooms) { if (only && !only.includes(q.id)) continue; for (const rr of [.75, .5]) for (let k = 0; k < 6; k++) { const an = k * Math.PI / 3 + (rr < .6 ? .5 : 0); spots.push([q.id, Math.sin(an) * q.r * rr, q.y + 1.62, -Math.cos(an) * q.r * rr, q.id === 'lamp' && rr < .6]); }
    const i = UP.indexOf(q.id); if (i >= 0 && i < 6) for (const t of [.1, .3, .5, .7, .9, 1.05]) { const an = (207 + 180 * (i % 2)) * Math.PI / 180 + RAMP * t, r2 = q.r - .55; spots.push(['stair ' + q.id + ' ' + t, Math.sin(an) * r2, q.y + Math.min(1, t) * H + 1.65, -Math.cos(an) * r2]); } }
  for (const [id, x, y, z, skip] of spots) { if (skip) continue; cam.position.set(x, y, z); let bad = 0; const per = []; for (const d of DIR) { cam.up.set(0, d[1] ? 0 : 1, d[1] ? 1 : 0); cam.lookAt(x + d[0], y + d[1], z + d[2]); cam.updateMatrixWorld(true); cam.updateProjectionMatrix(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); tw.vis.update(cam, S); R.setRenderTarget(rt); R.setClearColor(0xff00ff, 1); R.clear(); R.render(c.scene, cam); R.readRenderTargetPixels(rt, 0, 0, 160, 160, px); let n = 0, sx = 0, sy = 0; for (let i = 0; i < 25600; i++) if (px[i * 4] > 128) { n++; sx += i % 160; sy += i / 160 | 0; } if (n > 3) per.push(`${d.map(Math.round)}:${n}@${Math.round(sx / n)},${Math.round(sy / n)}`); bad += n; }
    if (bad > 3) out.push(`${id} (${[x, y - c.map.TOP, z].map(v => v.toFixed(2))}) at=${tw.vis.at} ${per.join(' ')}`); }
  R.setRenderTarget(null); return { spots: spots.length, out };
}, { only });
console.log('spots', r.spots, 'with holes', r.out.length); for (const l of r.out) console.log(l); const e = await g.errors(); if (e.length) console.log('errors', JSON.stringify(e).slice(0, 600)); await g.close();
