// Pictures that fit the graphics card. The files are made for the High level. On Medium the maps that hold no fine detail (roughness, metal, soft cloth) go to the card at half
// their size, and on Low nearly everything does. A quarter of the memory each, and at those levels' resolutions the eye cannot tell.
// createTexFit(ctx) -> { scan() finds new pictures in the scene and fits them, refit() after the level changed, stats() {pictures, smaller, savedMB} }
// The full picture is kept, so going back up to High brings it back. People shrink their own pictures on Low (humans-mat.js, userData.shrunk): those are left alone.
const SOFT = /^(cloth|fabric|oilcloth|brass|mud|ship|skin_glove|oilskin|wood|stripe)_nrm$/;
export function createTexFit(ctx) {
  const all = new Map(), wait = new Set(), seen = new WeakSet(), cache = new Map(); // all: source -> {full, w, h, name, now, texs:Set}
  const side = (e) => { const q = ctx.quality.name, m = Math.max(e.w, e.h), n = e.name; if (q === 'high' || m <= 512) return m; if (q === 'medium') return /_orm$/.test(n) || SOFT.test(n) ? 512 : /^(skin_|tower_macro)/.test(n) ? 1024 : m; return /^(tower_lm|tower_atlas$|held_col)/.test(n) ? m / 2 : /^(skin_\w+_col|tower_macro)/.test(n) ? 1024 : m / 2 > 1024 ? 1024 : m / 2; };
  // Made off the main thread. premultiplyAlpha none: some pictures keep numbers in their see-through part. Bitmaps are turned over here, because the card ignores flipY for them.
  async function half(im, w, h, flip) { return createImageBitmap(im, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: flip ? 'flipY' : 'none' }); }
  function put(e, im, s) { if (e.now === s && e.source.data === im) return; const old = e.source.data; for (const t of e.texs) t.dispose(); e.source.data = im; for (const t of e.texs) t.needsUpdate = true; e.now = s; if (old !== e.full && old !== im) old?.close?.(); }   // the card makes room again for another size
  async function fit(e) {
    const m = Math.max(e.w, e.h), s = Math.min(m, side(e)); if (s === e.want) return; e.want = s; if (s === m) return put(e, e.full, m);
    try { const k = s / m, im = await half(e.full, Math.round(e.w * k), Math.round(e.h * k), [...e.texs][0].flipY); if (e.want === s) put(e, im, s); else im.close?.(); } catch { if (e.want === s) e.want = e.now; }   // an old browser keeps the full picture
  }
  function take(t) {
    const im = t.image; if (!im) { wait.add(t); return; } wait.delete(t); let e = all.get(t.source); if (!e) { if (t.userData.shrunk || !(im instanceof HTMLImageElement || im instanceof ImageBitmap)) return;
      const m = Math.max(im.width, im.height); all.set(t.source, e = { source: t.source, full: im, w: im.width, h: im.height, name: t.name || '', now: m, want: m, texs: new Set() }); } e.texs.add(t); fit(e);
  }
  function meet(t) { if (!t?.isTexture || t.isRenderTargetTexture || t.isDataTexture || t.isCubeTexture || t.isDataArrayTexture || seen.has(t)) return; seen.add(t); take(t); }
  const mats = new WeakSet(), look = (m) => { if (!m || mats.has(m)) return; mats.add(m); for (const k in m) if (m[k]?.isTexture) meet(m[k]); if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k]?.value; if (v?.isTexture) meet(v); else if (Array.isArray(v)) for (const x of v) if (x?.isTexture) meet(x); } };
  const early = () => { for (const t of wait) if (t.image) take(t); }; ctx.bus.on('load', () => { if (ctx.ready) api.scan(); else early(); }); ctx.bus.on('night:start', () => api.scan());
  const api = {
    scan() { ctx.scene.traverse(o => { const m = o.material; if (m) { if (Array.isArray(m)) for (const x of m) look(x); else look(m); } }); early(); },
    refit() { for (const e of all.values()) fit(e); },
    stats() { let n = 0, s = 0; for (const e of all.values()) { const k = e.now / Math.max(e.w, e.h); if (k < 1) { n++; s += e.w * e.h * (1 - k * k) * 4 * 4 / 3 / 1048576; } } return { pictures: all.size, smaller: n, savedMB: Math.round(s) }; },
  };
  return api;
}
