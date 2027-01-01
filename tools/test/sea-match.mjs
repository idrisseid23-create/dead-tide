// Is the sea in the picture the same sea the physics uses? Draws the GLSL wave sum into a small float target and compares with JS.
import { sea } from './sea-lib.mjs';
const g = await sea({ only: 'weather,tide,sky,ocean', width: 64, height: 64 });
const r = await g.page.evaluate(async () => {
  const T = DT.THREE, W = await import('./js/env/ocean-waves.js'), S = await import('./js/env/ocean-swash.js'), R = DT.renderer, out = [];
  const pts = []; for (let i = 0; i < 20; i++) pts.push(new T.Vector2(i < 8 ? 120 + i * 41 : i < 14 ? 46 + (i - 8) * 4.1 : -60 + (i - 14) * 19, i < 8 ? -200 + i * 57 : i < 14 ? 3 + (i - 8) * 3 : i % 2 ? -52 : 50));
  const rt = new T.WebGLRenderTarget(20, 1, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false }), sc = new T.Scene(), cam = new T.Camera();
  const mk = (main, extra) => new T.ShaderMaterial({ uniforms: { ...W.WAVE_UNIFORMS, uP: { value: pts }, ...extra }, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `${W.SEA_GLSL}\nuniform vec2 uP[20]; void main(){ vec2 p=uP[int(gl_FragCoord.x)]; ${main} }` });
  const m = mk('SeaLocal s=seaLocal(p); gl_FragColor=vec4(seaAt(p,0.,s),s.f);'), sw = mk('float up; float d=-4.+gl_FragCoord.x*.5; gl_FragColor=vec4(swash(p.y),swashFilm(d,p.y,up),d,1.);'); const q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; sc.add(q);
  for (const [name, adv] of [['calm', 31], ['gale', 47], ['storm', 300]]) {
    DT.sys.weather.set(name, 0); DT.advance(adv); W.uploadWaves(); const a = new Float32Array(80), b = new Float32Array(80); q.material = m; R.setRenderTarget(rt); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, 20, 1, a); q.material = sw; R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, 20, 1, b); R.setRenderTarget(null);
    let e = 0, ex = 0, es = 0, ef = 0, inv = 0; const o = {}; pts.forEach((p, i) => { W.seaAt(p.x, p.y, o); e = Math.max(e, Math.abs(o.y - a[i * 4 + 1])); ex = Math.max(ex, Math.abs(o.x - a[i * 4]), Math.abs(o.z - a[i * 4 + 2])); es = Math.max(es, Math.abs(S.swash(p.y) - b[i * 4])); ef = Math.max(ef, Math.abs(S.swashFilm(-4 + (i + .5) * .5, p.y) - b[i * 4 + 1])); if (o.ground < -1.5) inv = Math.max(inv, Math.abs(DT.sys.ocean.height(a[i * 4], a[i * 4 + 2]) - a[i * 4 + 1])); });
    out.push({ name, t: +DT.time.now.toFixed(1), waveH: +DT.state.weather.waveH.toFixed(2), worstHeight_m: +e.toFixed(5), worstSideways_m: +ex.toFixed(5), worstHeightAtWorldPoint_m: +inv.toFixed(5), worstSwash_m: +es.toFixed(5), worstFilm_m: +ef.toFixed(5), someHeights: [...pts.keys()].filter(i => i % 4 === 0).map(i => +a[i * 4 + 1].toFixed(3)) });
  }
  return { out, err: DT.errors };
});
console.log(JSON.stringify(r, null, 1)); console.log(g.log.slice(0, 12).join('\n')); await g.close(); const bad = r.out.some(o => !(o.worstHeight_m < .02 && o.worstHeightAtWorldPoint_m < .03 && o.worstSwash_m < .02)); console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0);
