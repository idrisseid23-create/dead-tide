// Render tests with stand-in geometry. node tools/test/render.mjs [names...]   Pictures go to out/render-<name>.png
import { open } from './lib.mjs'; import fs from 'fs';
const want = process.argv.slice(2), W = +process.env.W || 640, H = +process.env.H || 360, Q = process.env.Q || 'medium';
const g = await open({ query: `debug&manual&seed=5&q=${Q}&only=lights,render`, width: W, height: H });
await g.page.evaluate(async () => { const m = await import('/tools/test/render-scene.js'); window.T = { ...m, w: m.build(DT) };
  T.set = (o) => { const S = DT.state; Object.assign(S.weather, { fog: 0, fogTop: 30, rain: 0, cloud: .5, moon: .5, storm: 0, wind: 2 }, o.weather); Object.assign(S.player, { flash: false, battery: 1, hp: 100, room: 'outside' }, o.player); Object.assign(S.lamp, { level: 0 }, o.lamp); Object.assign(S.lamp.beam, { yaw: 1.57, pitch: -.1, mirror: false, shaft: null }, o.beam); T.w.lens.material.emissiveIntensity = S.lamp.level * 260; T.look(DT, ...o.cam); DT.sys.render.snapExposure(); };
  T.aimBeam = (x, y, z) => ({ yaw: Math.atan2(x, -z), pitch: Math.atan2(y - DT.map.LAMP_Y, Math.hypot(x, z)) });
  T.stats = () => { const c = document.getElementById('game'), a = document.createElement('canvas'); a.width = c.width; a.height = c.height; DT.draw(0); const x = a.getContext('2d'); x.drawImage(c, 0, 0); const d = x.getImageData(0, 0, a.width, a.height).data; let s = 0, black = 0, white = 0, r = 0, gg = 0, b = 0; const n = d.length / 4; for (let i = 0; i < d.length; i += 4) { const l = .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; s += l; r += d[i]; gg += d[i + 1]; b += d[i + 2]; if (l < 3) black++; if (l > 250) white++; } return { mean: +(s / n).toFixed(1), rgb: [r / n, gg / n, b / n].map(v => +v.toFixed(1)), black: +(black / n * 100).toFixed(2), white: +(white / n * 100).toFixed(2) }; }; });
const eye = (x, z) => `T.w.ground(${x},${z})+1.62`;
const V = {
  dark:    `({cam:[33,${eye(33, 16)},16, 1.2,-.08], weather:{cloud:.95,moon:.2}})`,
  moon:    `({cam:[33,${eye(33, 16)},16, 1.2,-.08], weather:{cloud:.05,moon:1}})`,
  flash:   `({cam:[36,${eye(36, 12)},12, 1.0,-.12], weather:{cloud:.9}, player:{flash:true}})`,
  flashfog:`({cam:[36,${eye(36, 12)},12, 1.0,-.06], weather:{cloud:.9,fog:.45}, player:{flash:true}})`,
  beam:    `({cam:[33,${eye(33, 22)},22, .35,.03], weather:{cloud:.7,fog:.25}, lamp:{level:1}, beam:T.aimBeam(40,1,9)})`,
  tower:   `({cam:[30,${eye(30, 30)},30, -.75,.42], weather:{cloud:.7,fog:.3}, lamp:{level:1}, beam:T.aimBeam(40,3,-6)})`,
  behind:  `({cam:[14,${eye(14, 12)},12, .9,.12], weather:{cloud:.8,fog:.4}, lamp:{level:1}, beam:T.aimBeam(40,1.5,9)})`,
  mirror:  `({cam:[26,${eye(26, 14)},14, -1.1,.2], weather:{cloud:.8,fog:.2}, lamp:{level:1}, beam:{yaw:1.9,pitch:-.7,mirror:true}})`,
  lamp:    `({cam:[3.9,DT.map.LAMP_Y-.2,1, 1.75,-.35], weather:{cloud:.6,fog:.2}, lamp:{level:1}, beam:T.aimBeam(40,1,9)})`,
  rain:    `({cam:[33,${eye(33, 20)},20, .5,.05], weather:{cloud:1,rain:.8,storm:.6,wind:12}, lamp:{level:.8}, beam:T.aimBeam(41,1,9)})`,
  fogbank: `({cam:[10,${eye(10, 14)},14, -.6,.25], weather:{cloud:.8,fog:.8,fogTop:22}, lamp:{level:1}, beam:{yaw:.8,pitch:-.03}})`,
  close:   `({cam:[38.3,${eye(38.3, 10.2)},10.2, .95,-.12], weather:{cloud:.9}, player:{flash:true}})`,
  hurt:    `({cam:[36,${eye(36, 12)},12, 1.0,-.12], weather:{cloud:.9}, player:{flash:true,hp:25}})`,
};
const out = {};
for (const n of want.length ? want : Object.keys(V)) { const t = Date.now(); const r = await g.page.evaluate((src) => { T.set(eval(src)); for (let i = 0; i < 8; i++) DT.draw(0); DT.sys.render.snapExposure(); DT.draw(0); return { ...DT.sys.render.read(), ...T.stats(), calls: DT.renderer.info.render.calls, tris: DT.renderer.info.render.triangles, maps: DT.sys.lights.shadowsDrawn }; }, V[n]); const f = await g.shot('render-' + n); out[n] = r; console.log(n, JSON.stringify(r), (Date.now() - t) + 'ms', f); }
console.log('errors', JSON.stringify(await g.errors()), g.log.slice(0, 12).join('\n').slice(0, 5000)); await g.close();
