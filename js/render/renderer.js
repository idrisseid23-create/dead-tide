// RENDER: turns the scene into the picture. Linear HDR all the way, four small full-screen passes after the scene:
//   scene (half float + depth) -> volumetrics and contact shade (half or quarter size, blended over frames)
//   -> bloom source + light meter (quarter size, hardware mipmaps) -> eye adaption (1 pixel) -> final picture (AgX).
//   Inside the scene pass, one far-plane triangle lays haze over the sky (see makeSkyHaze). Sky parts that are see-through must use
//   renderOrder -2 or lower; a sky dome must use fog:false and depthWrite:false.
// PUBLIC API (ctx.sys.render)
//   render(dt)                 called by main after every update
//   fade(to, seconds, color)   to: 1 = screen fully covered by `color` (default black), 0 = clear picture. Runs on game time.
//   flash(n)                   white-out 0..1 that dies away; softened when settings.flashes is off
//   snapExposure()             the eye adapts at once on the next frame (after a cut or a teleport)
//   fogColor                   THREE.Color, linear: what far things fade into. Skies should use it at the horizon
//   size {w,h,sw,sh}           canvas and scene size in pixels
//   thin                       cheap far versions and shadow rules, see thin.js
//   read() -> {exposure,want,meter}   slow, stalls: tests and debug only
// Optional inputs from other systems: state.env.horizon [r,g,b] linear (replaces my own fog colour), state.env.exposure
// (multiplier, 1 = normal), state.weather {fog, fogTop, rain, wind, windDir, fogX, fogZ}.
import * as THREE from 'three';
import { FOG, patchChunks, adoptMaterials } from './render-fog.js'; import { makeThin } from './thin.js'; import { createTexFit } from './tex-fit.js'; import { ROOMS } from '../core/map.js';
import { camUniforms, makeVolume, makeBloom, makeEye, makeFinal, makeNoise3D, makeSkyHaze } from './render-shaders.js';

const OPEN = 1.5, CLOSE = .4; // seconds for the eye to get 95 % used to dark and to light

export default function create(ctx) {
  const { state, settings, bus, scene, camera, renderer } = ctx, size = { w: 0, h: 0, sw: 0, sh: 0 }, fogColor = new THREE.Color(.004, .0066, .0066);
  // fade and flash keep working as numbers when nothing is drawn
  const fadeS = { a: 0, from: 0, to: 0, t: 1, len: 1, col: new THREE.Color(0) }, tmpC = new THREE.Color(); let flashV = 0, flashRate = 4;
  const stepFade = (dt) => {
    if (fadeS.t < fadeS.len) { fadeS.t = Math.min(fadeS.len, fadeS.t + dt); const k = fadeS.t / fadeS.len; fadeS.a = fadeS.from + (fadeS.to - fadeS.from) * k * k * (3 - 2 * k); }
    if (flashV > 0) flashV = Math.max(0, flashV - dt * flashRate * (.25 + flashV));
  };
  const api = {
    size, fogColor,
    fade(to, seconds = 1, color = 0x000000) { fadeS.col.set(color); fadeS.from = fadeS.a; fadeS.to = to; fadeS.len = Math.max(.001, seconds); fadeS.t = 0; if (seconds <= 0) { fadeS.a = to; fadeS.t = fadeS.len; } },
    flash(n = 1) { const soft = settings.flashes === false; flashV = Math.max(flashV, soft ? n * .22 : n); flashRate = soft ? 1.2 : 4; },
    get fadeAmount() { return fadeS.a; },
    snapExposure() { snap = true; },
    fixed: stepFade, render() {}, read: () => null, targets: () => [], reset() { snap = true; },
  };
  let snap = true;
  if (!renderer) return api;

  patchChunks();
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the last pass writes sRGB itself; this also keeps compileAsync's programs valid for our float target
  renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = false; renderer.info.autoReset = false; renderer.setPixelRatio(1);
  scene.fog = new THREE.FogExp2(0x000000, .002); scene.fog.color = fogColor;

  const thin = api.thin = makeThin(ctx), texFit = api.texFit = createTexFit(ctx);
  const cam = camUniforms(), noise = makeNoise3D(), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new THREE.Mesh(tri, undefined); quad.frustumCulled = false; const qScene = new THREE.Scene(); qScene.add(quad); qScene.matrixWorldAutoUpdate = false; const qCam = new THREE.Camera();
  const haze = new THREE.Mesh(tri, makeSkyHaze(fogColor)); haze.name = 'sky haze'; haze.frustumCulled = false; haze.renderOrder = -1; scene.add(haze); // see-through sky parts (stars, clouds) need renderOrder -2 or lower
  const draw = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qScene, qCam); };
  let vol = null, bloomM = makeBloom(cam), eyeM = makeEye(), finalM = makeFinal(cam);
  let rtScene, rtVol = [], rtBloom, rtEye = [], volI = 0, eyeI = 0, allocScale = 1, dirty = true, fresh = true, frameN = 0;
  const half = (w, h, o) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, ...o });
  for (let i = 0; i < 2; i++) { const t = half(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); t.texture.name = 'eye'; rtEye.push(t); }

  function build() { // everything that depends on the window size or the quality level
    const q = ctx.quality, c = renderer.domElement, dpr = Math.min(window.devicePixelRatio || 1, q.maxDpr || 1), w = Math.max(2, Math.round((c.clientWidth || 640) * dpr)), h = Math.max(2, Math.round((c.clientHeight || 360) * dpr));
    if (!dirty && w === size.w && h === size.h) return; dirty = false; renderer.setSize(w, h, false); size.w = w; size.h = h; allocScale = ctx.levels?.[q.name]?.scale ?? q.scale;
    rtScene?.depthTexture?.dispose(); rtScene?.dispose(); rtBloom?.dispose(); rtVol.forEach(t => t.dispose());
    const sw = Math.ceil(w * allocScale), sh = Math.ceil(h * allocScale), depth = new THREE.DepthTexture(sw, sh, THREE.UnsignedIntType); depth.format = THREE.DepthFormat; depth.minFilter = depth.magFilter = THREE.NearestFilter;
    rtScene = half(sw, sh, { depthBuffer: true, depthTexture: depth, samples: q.name === 'high' ? 4 : 0 }); rtScene.texture.name = 'scene';
    const vw = Math.max(2, Math.ceil(w * q.volScale)), vh = Math.max(2, Math.ceil(h * q.volScale)); rtVol = [half(vw, vh), half(vw, vh)];
    rtBloom = half(Math.max(8, w >> 2), Math.max(8, h >> 2), { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); rtBloom.texture.name = 'bloom';
    if (!vol || vol.userData.level !== q.name) { vol?.dispose(); vol = makeVolume(cam, { ao: q.name === 'low' ? 0 : q.name === 'high' ? 8 : 5, wisps: q.name === 'low' ? 3 : 5 }); vol.userData.level = q.name; }
    camera.aspect = w / h; camera.updateProjectionMatrix(); fresh = true; snap = true;
  }

  const wind = new THREE.Vector3(.13, .41, .77), prevVP = new THREE.Matrix4(), VP = new THREE.Matrix4(), v = new THREE.Vector3(), moon = new THREE.Vector3(), lastPos = new THREE.Vector3(1e6, 0, 0), lastF = new THREE.Vector3(0, 0, -1); let fall = 0, clearAir = 0; const TOWER = new Set(ROOMS.map(r => r.id)); // a tower room is clear from wall to wall: the fog is outside its windows
  function updateFog(dt) {
    const W = state.weather, E = state.env, L = ctx.sys.lights, f = Math.min(1, Math.max(0, W.fog || 0)), rain = Math.min(1, W.rain || 0);
    FOG[0] = .2 * Math.pow(f, 1.7); FOG[1] = .0006 + rain * .007 + f * .0012; FOG[2] = W.fogTop ?? 30; FOG[3] = Math.max(2.5, FOG[2] * .35);
    const inside = (state.player.room && state.player.room !== 'outside') || state.player.sheltered; clearAir += ((inside ? (TOWER.has(state.player.room) ? 7.6 : 4) : 0) - clearAir) * (dt > 0 && v.setFromMatrixPosition(camera.matrixWorld).distanceToSquared(lastPos) < 4 ? 1 - Math.exp(-dt * 4) : 1); if (!inside && clearAir < .01) clearAir = 0;
    FOG[4] = 2 / size.sw; FOG[5] = 2 / size.sh; FOG[6] = 1 / camera.projectionMatrix.elements[0]; FOG[7] = 1 / camera.projectionMatrix.elements[5]; FOG[11] = clearAir; FOG[15] = 1;
    // Colour of unlit fog: what the night sky throws into it, plus lightning, plus the beam when it passes close by.
    if (E.horizon) fogColor.setRGB(E.horizon[0], E.horizon[1], E.horizon[2]); else if (L?.hemi) { fogColor.copy(L.hemi.color).multiplyScalar(.36).add(tmpC.copy(L.hemi.groundColor).multiplyScalar(.2)).multiplyScalar(L.hemi.intensity / Math.PI * (.8 + .25 * f)); }
    if (L?.beam) { tmpC.copy(L.beam.color).multiplyScalar(L.beamNear(camera.position) * f * .05); fogColor.add(tmpC); tmpC.copy(L.moon.color).multiplyScalar(L.flash01 * .22 * (.25 + .75 * Math.max(f, rain, W.cloud || 0))); fogColor.add(tmpC); }
    const gl = L?.moonGlow ?? 0; if (L) moon.copy(L.moonDir); FOG[8] = moon.x; FOG[9] = moon.y; FOG[10] = moon.z;
    FOG[12] = .55 * gl; FOG[13] = .8 * gl; FOG[14] = .95 * gl;
    if (W.fogX !== undefined) { wind.x = .13 - W.fogX * .035; wind.z = .77 - W.fogZ * .035; } else { const wd = W.windDir || 0, sp = (W.wind || 0) * .5 + .25; wind.x -= Math.sin(wd) * sp * dt * .035; wind.z += Math.cos(wd) * sp * dt * .035; } wind.y += dt * .004; /* windDir is where the wind blows to */ fall = (fall + dt * .47) % 32;
    renderer.setClearColor(tmpC.copy(fogColor).multiplyScalar(.4), 1);
  }

  function setCamera() {
    const e = camera.matrixWorld.elements; cam.camPos.value.setFromMatrixPosition(camera.matrixWorld); cam.camR.value.set(e[0], e[1], e[2]); cam.camU.value.set(e[4], e[5], e[6]); cam.camF.value.set(-e[8], -e[9], -e[10]);
    cam.tanFov.value.set(1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5]); cam.nearFar.value.set(camera.near, camera.far);
    cam.uvScale.value.set(size.sw / rtScene.width, size.sh / rtScene.height); cam.uvMax.value.set((size.sw - .5) / rtScene.width, (size.sh - .5) / rtScene.height); cam.tDepth.value = rtScene.depthTexture;
  }

  api.render = (dt = 0) => {
    build(); const q = ctx.quality, r = renderer, L = ctx.sys.lights; if (state.paused && ctx.rawDt) stepFade(ctx.rawDt);
    r.info.reset(); frameN++;
    const sc = Math.min(1, q.scale / allocScale); size.sw = Math.max(2, Math.round(rtScene.width * sc)); size.sh = Math.max(2, Math.round(rtScene.height * sc)); rtScene.viewport.set(0, 0, size.sw, size.sh);
    camera.updateMatrixWorld(); L?.sync?.(dt); updateFog(dt);
    r.setRenderTarget(rtScene); r.clear(true, true, false); thin.begin(camera); r.render(scene, camera); thin.end(); thin.fit(r.info.render.calls, r.info.render.triangles);
    setCamera(); if (snap || lastPos.distanceToSquared(cam.camPos.value) > 4 || lastF.dot(cam.camF.value) < .8) fresh = true; lastPos.copy(cam.camPos.value); lastF.copy(cam.camF.value); // a cut or a teleport: the old frames belong to another place
    VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); if (fresh) prevVP.copy(VP);
    // 1 volumetrics
    const a = rtVol[volI], b = rtVol[volI ^= 1], U = vol.uniforms; U.tHist.value = a.texture; U.tNoise.value = noise; U.prevVP.value.copy(prevVP); U.texel.value.set(1 / b.width, 1 / b.height); U.wind.value.copy(wind); U.fall.value = fall; U.clearAir.value = clearAir; U.fogCol.value.set(fogColor.r, fogColor.g, fogColor.b);
    U.opts.value.set(q.vol, fresh ? 0 : L ? L.keep : .85, Math.min(1, state.weather.rain || 0), frameN % 1024); L?.fillVolume?.(U);
    draw(vol, b);
    // 2 bloom and meter
    const B = bloomM.uniforms, eo = rtEye[eyeI], en = rtEye[eyeI ^= 1]; B.tScene.value = rtScene.texture; B.tVol.value = b.texture; B.texel.value.set(1 / rtBloom.width, 1 / rtBloom.height); B.tExp.value = eo.texture; draw(bloomM, rtBloom);
    // 3 the eye
    const Y = eyeM.uniforms; Y.tBloom.value = rtBloom.texture; Y.tPrev.value = eo.texture; Y.opts.value.set(snap ? -1 : dt, state.env.exposure || 1, .12, 7); Y.rates.value.set(3 / OPEN, 3 / CLOSE); draw(eyeM, en); snap = false;
    // 4 the picture
    const F = finalM.uniforms, P = state.player; F.tScene.value = rtScene.texture; F.tVol.value = b.texture; F.tBloom.value = rtBloom.texture; F.tExp.value = en.texture; F.tNoise.value = noise; F.sceneTexel.value.set(1 / size.sw, 1 / size.sh); F.volSize.value.set(b.width, b.height); F.outSize.value.set(size.w, size.h);
    F.clearAir.value = clearAir;
    F.look.value.set(Math.min(1.8, Math.max(.6, settings.bright || 1)), settings.grain ?? 1, Math.min(1, Math.max(0, 1 - (P.hp ?? 100) / 100)), ctx.time.now % 1000);
    F.fade.value.set(fadeS.col.r, fadeS.col.g, fadeS.col.b, fadeS.a); F.flash.value = flashV; F.aa.value = rtScene.samples ? 0 : 1; draw(finalM, null);
    prevVP.copy(VP); fresh = false;
  };
  // Tests and debug only: these wait for the graphics card.
  const px = new Uint16Array(4), h2f = THREE.DataUtils.fromHalfFloat;
  api.read = () => { renderer.readRenderTargetPixels(rtEye[eyeI], 0, 0, 1, 1, px); return { exposure: h2f(px[0]), want: h2f(px[1]), meter: h2f(px[2]) }; };
  api.targets = () => [rtScene, ...rtVol, rtBloom, ...rtEye].filter(Boolean);
  api.init = () => { const L = ctx.sys.lights; if (L) { thin.wrap(L.beam, 'beam'); thin.wrap(L.flash, 'flash'); thin.wrap(L.moon, 'moon'); } build(); adoptMaterials(scene); for (const m of [vol, bloomM, eyeM, finalM]) { quad.material = m; renderer.compile(qScene, qCam); } };
  bus.on('ready', () => { adoptMaterials(scene); thin.scan(); texFit.scan(); scene.traverse(o => { const m = o.material; if (m) for (const x of Array.isArray(m) ? m : [m]) for (const k in x) { const t = x[k]; if (t?.isTexture && t.image && !t.isRenderTargetTexture) try { renderer.initTexture(t); } catch {} } }); });
  bus.on('night:start', () => { snap = true; }); bus.on('quality', () => { dirty = true; texFit.refit(); }); bus.on('player:rescued', () => { snap = true; });
  bus.on('settings', ({ key: k, value }) => { if (k === 'fov') { camera.fov = value; camera.updateProjectionMatrix(); } });
  return api;
}
