// Plays sounds for real in the browser and measures the output.
import { open } from './lib.mjs';
const g = await open({ query: 'debug&only=audio&manual', width: 320, height: 200 });
const r = await g.page.evaluate(async () => {
  const A = DT.sys.audio, ac = A.context; await ac.resume(); const an = ac.createAnalyser(); an.fftSize = 2048; A.buses.fx.connect(an); const b = new Float32Array(2048), out = {};
  const peakOf = async (fn, ms) => { const h = fn(); let p = 0; const t = performance.now(); while (performance.now() - t < ms) { an.getFloatTimeDomainData(b); for (const v of b) p = Math.max(p, Math.abs(v)); await new Promise(r => setTimeout(r, 15)); } h.stop?.(); return +p.toFixed(3); };
  DT.camera.position.set(0, 8.8, 9); DT.draw(.016); const V = (x, y, z) => new DT.THREE.Vector3(x, y, z);
  out.near = await peakOf(() => A.play('knock_cellar', { pos: V(0, 8, 8) }), 500); await new Promise(r => setTimeout(r, 1500));
  out.far = await peakOf(() => A.play('knock_cellar', { pos: V(0, 8, 90) }), 700); out.beds = []; DT.draw(.016);
  out.state = ac.state; out.picks = Array.from({ length: 12 }, () => A.resolve('step_sand')).join(' '); out.alias = ['bell', 'starter_pull', 'hurt', 'nonsense'].map(n => A.resolve(n)); for (let i = 0; i < 120; i++) { DT.step(); DT.draw(.016); } out.errors = DT.errors; out.missing = DT.assets.missing; return out;
});
console.log(JSON.stringify(r, null, 1)); await g.close(); process.exit(r.near > r.far * 2 && r.near > .02 && !r.errors.length ? 0 : 1);
