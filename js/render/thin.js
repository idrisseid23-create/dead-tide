// THIN: keeps the number of triangles down without anybody seeing it.
//   1. Every heavy still mesh and every person gets a few cheaper versions (same corners, fewer of them, made in a worker
//      while the title is up). The picture uses the one whose error is smaller than about a pixel or two at that distance.
//   2. Things smaller than a pixel, and things lost in thick fog, are not drawn.
//   3. Shadow maps get cheaper versions still, and only what can throw a shadow you would notice: nothing of the tower
//      into the sea beam (it starts outside the glass), nothing past the flashlight's useful reach.
//   4. When a view is still over the budget of the level (quality.js: calls, tris), the smallest things in it go first, a
//      little more each frame until it fits. They come back only while you move, so nothing blinks.
// It works by answering three.js's own question "is this in view?" for each mesh (Mesh.intersectsFrustum). Geometry is put
// back after every picture, so nobody else ever sees a cheap version.
// makeThin(ctx) -> { begin(camera), end(), scan(), wrap(light, kind), idle() -> Promise, stats(), on }
//   mesh.userData.shadowOnly = true  never in the picture (so are materials that write neither colour nor depth).
//   mesh.userData.thin = false  leaves a mesh alone.   mesh.userData.castThin = true  only its shadows get cheaper.
import * as THREE from 'three';
import { fogBetween } from './render-fog.js';
const E = Symbol('thin'), G = Symbol('levels'), ERR = [.006, .02, .06, .18, .5], MIN = 260;
// tol: error allowed per metre of distance (a pixel is about .0014 at 1080p). man: error people may always have. tiny: size per metre under which a thing is not drawn.
const LOOK = { low: { tol: .0042, tiny: .0024, reach: 17, man: .004 }, medium: { tol: .0021, tiny: .0013, reach: 22, man: 0 }, high: { tol: .0011, tiny: .0007, reach: 28, man: 0 } };
const OWN = /^(sea|sea_strip|sand|grass|flood|sky|glow|rain|liner)/;

export function makeThin(ctx) {
  const eye = new THREE.Vector3(), sph = new THREE.Sphere(), v = new THREE.Vector3(), used = [], jobs = []; let nUsed = 0, L = LOOK.medium, fogCut = 1e9, worker = null, waiting = new Map(), seq = 0, count = 0, tick = 0, noWorker = false, meshes = 0;
  const api = { on: true, hidden: 0, cheap: 0, squeeze: 1, coarse: 1 }, was = new THREE.Vector3(), dir = new THREE.Vector3(), dir0 = new THREE.Vector3();

  // ---- making the cheap versions
  function scaleOf(m) { const e = m.matrixWorld.elements; return Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10])); }
  function wants(m, g) { const p = g.attributes.position; return g.index && p && g.index.count / 3 >= MIN && !(g.groups?.length > 1) && g.drawRange.count === Infinity && g.drawRange.start === 0 && !g.isInstancedBufferGeometry && p.usage !== THREE.DynamicDrawUsage && p.array; }
  function ask(m, g) {
    m.updateWorldMatrix(true, false); const s = m.isSkinnedMesh ? 1 : scaleOf(m), p = g.attributes.position, n = p.count, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = p.getX(i) * s; pos[i * 3 + 1] = p.getY(i) * s; pos[i * 3 + 2] = p.getZ(i) * s; }
    const r = g[G] = { g, levels: null, src: g.index.count / 3 }, d = { id: ++seq, pos, idx: Uint32Array.from(g.index.array), errs: m.isSkinnedMesh ? [.003, .008, .02, .06, .18] : m.userData.castThin ? [.07, .2] : ERR }; r.errs = d.errs; waiting.set(d.id, r);
    if (!noWorker && !worker) try { worker = new Worker(new URL('./thin-work.js', import.meta.url), { type: 'module' }); worker.onmessage = (e) => { const q = waiting.get(e.data.id); waiting.delete(e.data.id); if (q) take(q, e.data.levels); }; worker.onerror = () => { noWorker = true; worker = null; for (const [id, q] of waiting) jobs.push({ id, q }); waiting.clear(); }; } catch { noWorker = true; }
    if (worker) worker.postMessage(d, [d.pos.buffer, d.idx.buffer]); else { waiting.delete(d.id); jobs.push({ q: r, m, d }); }
  }
  function slice() { const j = jobs.shift(); if (!j) return; const q = j.q; if (!j.d) { q.g[G] = undefined; return; } api.busy = true; import('./thin-work.js').then(w => w.thinOut(j.d)).then(l => { take(q, l); api.busy = false; }, () => { q.levels = []; api.busy = false; }); } // workers are blocked: one mesh at a time, here
  function take(q, lists) { const g = q.g; q.levels = lists.map(a => { if (!a) return null; const c = new THREE.BufferGeometry(); for (const k in g.attributes) c.setAttribute(k, g.attributes[k]); c.morphAttributes = g.morphAttributes; c.morphTargetsRelative = g.morphTargetsRelative; c.setIndex(new THREE.BufferAttribute(a, 1)); c.boundingSphere = g.boundingSphere; c.boundingBox = g.boundingBox; c.name = g.name; return c; }); count++; g.addEventListener('dispose', () => { for (const c of q.levels) if (c) { c.attributes = {}; c.dispose(); } }); }
  const pick = (q, err) => { let best = q.g; if (q.levels) for (let i = 0; i < q.levels.length && q.errs[i] <= err; i++) if (q.levels[i]) best = q.levels[i]; return best; };

  // ---- who takes part
  const ghost = (t) => t.colorWrite === false && t.depthWrite === false; // there only to throw a shadow
  const gate = function (f) { return f.cast ? f.intersectsObject(this) : see(this, f); };
  const wide = function (f) { return f.cast ? f.intersectsObject(this) : !ghost(this.material); }; // meshes that asked never to be culled: only their shadows are
  function visit(m) {
    if (!m.isMesh || m.isInstancedMesh || m.isBatchedMesh) return; let e = m[E]; const g = m.geometry; if (e) { if (e.g !== g && !e.off) { e.g = g; enlist(m, e); } return; }
    const t = Array.isArray(m.material) ? m.material[0] : m.material; if (!t) return; if (!m.frustumCulled && !m.isSkinnedMesh) return; if (OWN.test(m.name) || m.userData.thin === false || Object.hasOwn(m, 'intersectsFrustum')) { m[E] = { off: true }; return; }
    let top = m; while (top.parent && top.parent !== ctx.scene) top = top.parent; if (top === ctx.camera) { m[E] = { off: true }; return; }
    e = m[E] = { g, box: new THREE.Box3(), x: NaN, y: 0, z: 0, k: 0, tower: top.name === 'tower', shine: !!t.transparent || t.isShaderMaterial || t.isMeshBasicMaterial || (t.emissive && t.emissiveIntensity > 0 && t.emissive.r + t.emissive.g + t.emissive.b > 0) || /glow/.test(t.name), castOnly: !!m.userData.castThin, fix: !m.frustumCulled, eye: m.isSkinnedMesh && /eye/.test(t.name) }; meshes++;
    if (e.fix) { m.frustumCulled = true; m.intersectsFrustum = wide; } else m.intersectsFrustum = gate; enlist(m, e);
  }
  function enlist(m, e) { const g = m.geometry; if (!g[G]) { if (wants(m, g)) ask(m, g); else if (!Object.hasOwn(g, G)) g[G] = { g, levels: [], errs: ERR, src: (g.index?.count ?? 0) / 3 }; } e.q = g[G]; e.x = NaN; }
  function place(m, e) { // world box, kept while the thing stays where it is
    const t = m.matrixWorld.elements, k = t[0] + t[5] * 1.7 + t[8] * 2.3 + t[10] * 3.1; if (t[12] === e.x && t[13] === e.y && t[14] === e.z && k === e.k) return; e.x = t[12]; e.y = t[13]; e.z = t[14]; e.k = k;
    const g = e.g; if (!m.isSkinnedMesh) { if (!g.boundingBox) g.computeBoundingBox(); e.box.copy(g.boundingBox).applyMatrix4(m.matrixWorld); } if (!g.boundingSphere) g.computeBoundingSphere();
  }
  function size(m, e) { const b = m.boundingSphere ?? e.g.boundingSphere; sph.copy(b).applyMatrix4(m.matrixWorld); return sph; }
  const swap = (m, e, g) => { if (m.geometry !== g) { if (!e.used) { e.used = true; used[nUsed++] = m; } m.geometry = g; } };

  // ---- the picture
  function see(m, f) {
    const e = m[E]; if (m.userData.shadowOnly || ghost(m.material)) return false; if (!api.on) return f.intersectsObject(m); place(m, e); const s = size(m, e); if (!f.intersectsSphere(s)) return false; const box = !m.isSkinnedMesh; if (box && !f.intersectsBox(e.box)) return false;
    const d = box ? e.box.distanceToPoint(eye) : Math.max(0, s.center.distanceTo(eye) - s.radius); if (!e.shine) { if ((e.eye ? .02 : s.radius) < d * L.tiny * api.squeeze) { api.hidden++; return false; } if (d > fogCut && fogBetween(eye.y, s.center.y, d) < .0015) { api.hidden++; return false; } }
    if (!e.castOnly && e.q.levels?.length) { const g = pick(e.q, (m.isSkinnedMesh ? Math.max(L.man, d * L.tol * .55) : d * L.tol) * api.coarse); if (!g.index.count) { api.hidden++; return false; } /* nothing of it is left at this distance: not even a call */ if (g !== e.g) api.cheap++; swap(m, e, g); } return true;
  }
  // ---- shadow maps
  class CastFrustum extends THREE.Frustum {
    constructor(light, kind) { super(); this.cast = true; this.light = light; this.kind = kind; }
    intersectsObject(m) {
      const e = m[E]; if (!api.on || !e || e.off) return super.intersectsObject(m); const kind = this.kind, sea = kind === 'beam' && ctx.sys.lights.beamInfo.mode === 'sea'; if (sea && e.tower) return false;
      place(m, e); const s = size(m, e); if (!this.intersectsSphere(s)) return false; const box = !m.isSkinnedMesh; if (box && !this.intersectsBox(e.box)) return false; let err = .05;
      if (kind === 'flash') { v.setFromMatrixPosition(this.light.matrixWorld); const d = box ? e.box.distanceToPoint(v) : Math.max(0, v.distanceTo(s.center) - s.radius); if (d > L.reach / Math.min(1.7, Math.sqrt(api.squeeze)) || e.eye || s.radius < d * .012 * Math.min(2.5, api.squeeze)) return false; err = m.isSkinnedMesh && !e.fix ? .008 + d * .005 : .003 + d * .0035; }
      else if (kind === 'moon') { if (s.radius < .14) return false; err = .07; } else { if (s.radius < .05) return false; err = sea ? .035 : .02; }
      if (e.q.levels?.length) { const g = pick(e.q, e.castOnly ? Math.max(.07, err) : err); if (!g.index.count) return false; swap(m, e, g); } return true;
    }
  }
  const visitAll = () => ctx.scene.traverse(visit);
  return Object.assign(api, {
    wrap(light, kind) { const f = new CastFrustum(light, kind); f.copy(light.shadow._frustum); light.shadow._frustum = f; },
    scan: visitAll,
    begin(cam) {
      L = LOOK[ctx.quality.name] ?? LOOK.medium; if (tick++ % 24 === 0) visitAll(); if (jobs.length && !api.busy) slice(); eye.setFromMatrixPosition(cam.matrixWorld); nUsed = 0; api.hidden = api.cheap = 0;
      const W = ctx.state.weather; fogCut = (W.fog || 0) > .25 ? 12 : 1e9;
    },
    // after the scene is drawn: did it fit? The four full-screen passes still come
    fit(calls, tris) {
      const q = ctx.quality, over = calls + 4 > q.calls * .97, heavy = tris > q.tris * .95; eye.setFromMatrixPosition(ctx.camera.matrixWorld); ctx.camera.getWorldDirection(dir); const moved = was.distanceToSquared(eye) > .04 || dir.dot(dir0) < .999; if (moved) { was.copy(eye); dir0.copy(dir); }
      if (over) api.squeeze = Math.min(9, api.squeeze * (1 + Math.min(.5, (calls + 4) / q.calls - .9))); else if (moved && api.squeeze > 1 && calls < q.calls * .86) api.squeeze = Math.max(1, api.squeeze * .985);
      if (heavy) api.coarse = Math.min(4, api.coarse * 1.15); else if (moved && api.coarse > 1 && tris < q.tris * .8) api.coarse = Math.max(1, api.coarse * .985);
    },
    end() { for (let i = 0; i < nUsed; i++) { const m = used[i], e = m[E]; m.geometry = e.g; e.used = false; used[i] = null; } nUsed = 0; },
    async idle(ms = 60000) { visitAll(); const t = performance.now(); while ((waiting.size || jobs.length || api.busy) && performance.now() - t < ms) { if (jobs.length && !api.busy) slice(); await new Promise(r => setTimeout(r, 20)); } return !waiting.size && !jobs.length; },
    stats: () => ({ meshes, made: count, waiting: waiting.size + jobs.length, worker: !!worker, hidden: api.hidden, cheap: api.cheap }),
  });
}
