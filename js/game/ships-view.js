// What you see of the ships and the three buoys. Only made when something is drawn.
//   makeView(ctx, api) -> { init(), add(ship), drop(ship), update(dt), lights() }
// Hulls: assets/models/ship_trawler|ship_coaster|ship_ghost|ship_buoy.glb (tools/blender/ships.py), all on the one sheet assets/tex/ship_*.
// Lights are points of glow with the real arcs: red to port, green to starboard, each from dead ahead to just behind the beam; white masthead the same
// both sides; white stern light behind. So which ones you can see tells you which way she points. A fake with the 'lights' tell has red and green swapped.
import { ROAD } from './ships-data.js';
import { coast } from '../world/ground.js';

const MAX = 72, SLOTS = 3, D = Math.PI / 180;
const ARC = { port: [-112.5, 0], star: [0, 112.5], mast: [-112.5, 112.5], mast2: [-112.5, 112.5], stern: [112.5, 247.5] };
const RED = [1, .085, .055], GREEN = [.05, .78, .3], WHITE = [.86, .95, .92], DECK = [.62, .84, .88];   // linear
const KIND = { port: { c: RED, k: 5, m: 1.5 }, star: { c: GREEN, k: 5, m: 1.5 }, mast: { c: WHITE, k: 7, m: 1.7 }, mast2: { c: WHITE, k: 7, m: 1.7 }, stern: { c: WHITE, k: 4.5, m: 1.4 }, deck1: { c: DECK, k: 5.5, m: 2.3 }, deck2: { c: DECK, k: 5.5, m: 2.3 } };

export function makeView(ctx, api) {
  const T = ctx.THREE, S = ctx.state, v = new T.Vector3(), w = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), m4 = new T.Matrix4(), one = new T.Vector3(1, 1, 1), models = {}, slots = []; let tex, buoys, buoyLamp = new T.Vector3(0, 4.45, 0), pts, pos, tint, form, n = 0, fog = null, time = 0;
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // R of the vertex colour is shade, G is how much of her own deck light falls there.
  function steel() {
    const glow = { value: new T.Color(0, 0, 0) }, m = new T.MeshStandardMaterial({ name: 'ship', map: tex.col, normalMap: tex.nrm, roughnessMap: tex.orm, metalnessMap: tex.orm, metalness: 1, roughness: 1, vertexColors: true, alphaHash: true, normalScale: new T.Vector2(1, -1) });
    m.userData.glow = glow; m.customProgramCacheKey = () => 'dt-ship';
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uGlow = glow; sh.fragmentShader = 'uniform vec3 uGlow;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.r;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vColor.g * uGlow;');
    };
    return m;
  }
  function pointsMesh() {
    const g = new T.BufferGeometry(), dyn = (k, s) => { const a = new T.BufferAttribute(new Float32Array(MAX * s), s); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); return a; }; pos = dyn('position', 3); tint = dyn('tint', 3); form = dyn('form', 2); g.setDrawRange(0, 0);
    const mat = new T.ShaderMaterial({
      uniforms: { uScale: { value: 300 }, uTime: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
      // form: x = width in metres, y = 0 a lamp, 1 a streak on the water. Points are drawn a little nearer than they are, so their own lamp box does not cut them.
      vertexShader: `attribute vec3 tint; attribute vec2 form; uniform float uScale; varying vec3 vT; varying vec2 vF;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); float d = max(-mv.z, .5), px = form.x * uScale / d; vT = tint; vF = vec2(form.y, position.x + position.z); gl_PointSize = clamp(px, 10., 200.); mv.xyz *= max(.5, 1. - (form.y > .5 ? 4. : .7) / d); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uTime; varying vec3 vT; varying vec2 vF;
        float h(float n){ return fract(sin(n * 78.233) * 43758.5453); } float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h(i), h(i + 1.), f); }
        void main(){ vec2 p = gl_PointCoord * 2. - 1.; float a;
          if (vF.x < .5) { float r2 = dot(p, p); a = exp(-r2 * 24.) + .1 * exp(-r2 * 6.) + .018 * max(0., 1. - r2); a *= max(0., 1. - r2); }
          else { float y = p.y, wob = (n1(y * 9. + uTime * 1.3 + vF.y) - .5) * .22, x = (p.x - wob) / (.05 + .09 * (y * .5 + .5)); float gaps = smoothstep(.3, .75, n1(y * 17. - uTime * 2.1 + vF.y * 3.)); a = exp(-x * x) * gaps * (1. - abs(y)) * (1. - abs(y)); }
          gl_FragColor = vec4(vT * a, 1.); }`,
    });
    pts = new T.Points(g, mat); pts.name = 'ship lights'; pts.frustumCulled = false; pts.renderOrder = 6; ctx.scene.add(pts);
  }
  const clearTo = (y, d) => fog ? fog.fogBetween(ctx.camera.position.y, y, d) : 1;
  // One lamp: world place, colour, strength, width of its glow. In the thickest fog a little is always left, far more than is true, or Night 2 could not be played by eye at all. Fog dims it far less than it dims a hull, and spreads it: a smudge is what you steer by.
  function put(x, y, z, c, k, size) {
    if (n + 2 > MAX || k <= .003) return; const C = ctx.camera.position, d = Math.hypot(x - C.x, y - C.y, z - C.z), t = clearTo(y, d), lost = 1 - Math.min(1, t * 12), a = k * Math.max(Math.pow(t, .42) / (1 + d * d / 90000), lost * .016 * Math.max(0, 1 - d / 300)), spread = size * (1 + (1 - t) * 2.2 + lost * 3.5) * (1 + d / 260);
    pos.setXYZ(n, x, y, z); tint.setXYZ(n, c[0] * a, c[1] * a, c[2] * a); form.setXY(n, spread, 0); n++;
    const f = C.y / (C.y + y), rx = C.x + (x - C.x) * f, rz = C.z + (z - C.z) * f; if (C.y < 1 || coast(rx, rz) > -3) return;       // where the sea throws it back, unless that is dry land
    const r = a * .3 * Math.pow(t, .3) / (1 + (S.weather.waveH || 0) * .5), l = Math.min(46, Math.hypot(rx - C.x, rz - C.z) * .13 + 2); pos.setXYZ(n, rx, .5 + (S.weather.waveH || 0) * .5, rz); tint.setXYZ(n, c[0] * r, c[1] * r, c[2] * r); form.setXY(n, l, 1); n++;
  }

  return {
    get count() { return n; },
    async init() {
      try { fog = await import('../render/render-fog.js'); } catch { fog = null; }
      const get = (k, srgb) => { const t = ctx.assets.texture('ship_' + k, { srgb }); t.flipY = false; return t; }; tex = { col: get('col', true), nrm: get('nrm'), orm: get('orm') };
      const names = ['trawler', 'coaster', 'ghost', 'buoy'], got = await Promise.all(names.map(k => ctx.assets.model('ship_' + k)));
      names.forEach((k, i) => { if (!got[i]) return; const M = models[k] = { lamps: {}, hull: null, glass: null, len: 1 }; got[i].scene.updateMatrixWorld(true); got[i].scene.traverse(o => {
        if (o.isMesh) { const g = o.geometry; if (/lit/.test(o.material.name)) M.glass = g; else { M.hull = g; g.computeBoundingBox(); M.len = g.boundingBox.max.z - g.boundingBox.min.z; } } else if (o.name.startsWith('L_')) M.lamps[o.name.slice(2)] = o.getWorldPosition(new T.Vector3());
      }); });
      for (let i = 0; i < SLOTS; i++) {
        const mat = steel(), glass = new T.MeshStandardMaterial({ name: 'ship window', color: 0x0b1010, roughness: .1, emissive: 0xC4D2C8, emissiveIntensity: 1, alphaHash: true }), root = new T.Group(), hull = new T.Mesh(new T.BufferGeometry(), mat), win = new T.Mesh(new T.BufferGeometry(), glass);
        hull.castShadow = hull.receiveShadow = true; root.add(hull, win); root.visible = false; root.name = 'ship ' + i; ctx.scene.add(root); slots.push({ root, hull, win, mat, glass, ship: null, M: null, swap: false, power: 1 });
      }
      if (models.buoy) { buoys = new T.InstancedMesh(models.buoy.hull, steel(), ROAD.marks.length); buoys.name = 'buoys'; buoys.castShadow = buoys.receiveShadow = true; buoys.frustumCulled = false; ctx.scene.add(buoys); if (models.buoy.lamps.lamp) buoyLamp = models.buoy.lamps.lamp; }
      // give the slots a shape now, so that their shaders are built while loading and not when a ship appears
      const any = models.trawler || models.coaster || models.ghost; if (any) for (const s of slots) { s.hull.geometry = any.hull; if (any.glass) s.win.geometry = any.glass; s.root.position.set(0, -400, 0); s.root.visible = true; }
      pointsMesh();
    },
    add(ship) {
      const M = models[ship.model] || models.coaster || models.trawler, s = slots.find(o => !o.ship); if (!M || !s) return; s.ship = ship; s.M = M; s.hull.geometry = M.hull; s.win.visible = !!M.glass; if (M.glass) s.win.geometry = M.glass;
      s.root.scale.setScalar(ship.len / M.len); s.root.visible = true; s.swap = ship.tells.includes('lights'); s.power = 1;
    },
    drop(ship) { for (const s of slots) if (s.ship === ship) { s.ship = null; s.root.visible = false; s.root.position.y = -400; } },
    update(dt) {
      if (!pts) return; time += dt; n = 0; const C = ctx.camera.position;
      for (const s of slots) {
        const o = s.ship; if (!o) { if (time > 1) s.root.visible = false; continue; }
        e.set(o.pitch, -o.yaw, -o.roll); s.root.position.set(o.x, o.y - o.sink, o.z); s.root.quaternion.setFromEuler(e); s.root.updateMatrixWorld();
        // her lights go before she does: a struck ship loses them in flickers, a refused one just thins out
        let p = o.phase === 'wrecked' ? (o.sink > 1.6 ? 0 : Math.sin(time * 31) * Math.sin(time * 13.7) > o.sink * .9 - .9 ? 1 : .15) : o.phase === 'refused' || o.phase === 'landed' ? smooth(.3, .8, o.fade) : 1; s.power += (p - s.power) * Math.min(1, dt * 14);
        s.mat.opacity = s.glass.opacity = o.phase === 'wrecked' ? 1 : o.fade; s.glass.emissiveIntensity = (o.fake ? .5 : 1.1) * s.power; s.mat.userData.glow.value.setRGB(DECK[0], DECK[1], DECK[2]).multiplyScalar((o.fake ? .1 : .55) * s.power);
        const see = Math.atan2(C.x - o.x, -(C.z - o.z)) - o.yaw;
        for (const k in s.M.lamps) {
          const K = KIND[k]; if (!K) continue; v.copy(s.M.lamps[k]).applyMatrix4(s.root.matrixWorld); let on = 1; const A = ARC[k];
          if (A) { let b = (see - (A[0] + A[1]) * .5 * D) / D; b = Math.abs(((b % 360) + 540) % 360 - 180); on = 1 - smooth(-1.5, 2.5, b - (A[1] - A[0]) * .5); }
          const c = s.swap && k === 'port' ? GREEN : s.swap && k === 'star' ? RED : K.c; put(v.x, v.y, v.z, c, K.k * on * s.power * (o.fake && k.startsWith('deck') ? .3 : 1), K.m);
        }
      }
      const next = api.target(), h = ctx.sys.ocean;
      for (let i = 0; i < ROAD.marks.length; i++) { // each buoy has its own count of flashes: one, two, three, every six seconds
        const [x, z] = ROAD.marks[i], y = h?.height?.(x, z) ?? 0, sx = (h?.height?.(x + 1.3, z) ?? y) - y, sz = (h?.height?.(x, z + 1.3) ?? y) - y; e.set(-sz * .4 + Math.sin(time * 1.1 + i) * .05, 0, sx * .4 + Math.cos(time * .9 + i * 2) * .05); q.setFromEuler(e); v.set(x, y - .15, z); m4.compose(v, q, one); buoys?.setMatrixAt(i, m4);
        const c = (time + i * 1.3) % 6, f = Math.floor(c / .8), on = f <= i ? smooth(.0, .08, c - f * .8) * (1 - smooth(.28, .42, c - f * .8)) : 0; w.copy(buoyLamp).applyMatrix4(m4); put(w.x, w.y, w.z, WHITE, 2.6 * on * (next === ROAD.marks[i] ? 1.5 : 1), 1.3);
      }
      if (buoys) buoys.instanceMatrix.needsUpdate = true;
      const r = ctx.sys.render?.size, U = pts.material.uniforms; U.uScale.value = (r?.sh || ctx.renderer.domElement.height) * .5 * ctx.camera.projectionMatrix.elements[5]; U.uTime.value = time;
      pos.needsUpdate = tint.needsUpdate = form.needsUpdate = true; pts.geometry.setDrawRange(0, n);
    },
  };
}
