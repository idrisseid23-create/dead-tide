// Reads the files that tools/pack_assets.mjs makes smaller. Files that were never packed still load, so the same game runs from both.
//   unpack(buffer) -> ArrayBuffer      a packed .glb back to the exact bytes it was. Anything else comes back as it is
//   loadGlb(loader, url) -> gltf       picture(name) -> Promise<HTMLImageElement>: from assets/tex/pack.json and its .bin files when they exist, else the .webp itself
// Packed model: gzip of [u32 'DTZ1'][u32 length of JSON][JSON {n: size, ops: [[start, count, parts, bytes]..]}][bytes]. Every op is a list of numbers in the model that was
// stored as steps from one to the next, the steps folded to small positive numbers, and the low, middle and high bytes put in separate rows.
const MAGIC = 0x315A5444, packs = new Map(); let index = null;
async function gunzip(b) { return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }
export function undo(D, ops) {
  let tmp = new Uint8Array(0); for (const [at, n, parts, size] of ops) {
    const L = n * parts * size; if (tmp.length < L) tmp = new Uint8Array(L); tmp.set(D.subarray(at, at + L)); let r = 0;
    for (let c = 0; c < parts; c++) { let last = 0, o = at + c * size; const step = parts * size;
      if (size === 1) for (let i = 0; i < n; i++, o += step) { const z = tmp[r++]; last = (last + ((z >>> 1) ^ -(z & 1))) & 255; D[o] = last; }
      else if (size === 2) { const h = r + n; for (let i = 0; i < n; i++, o += step) { const z = tmp[r + i] | tmp[h + i] << 8; last = (last + ((z >>> 1) ^ -(z & 1))) & 65535; D[o] = last; D[o + 1] = last >>> 8; } r += 2 * n; }
      else { const b = r + n, d = b + n, e = d + n; for (let i = 0; i < n; i++, o += step) { const z = tmp[r + i] | tmp[b + i] << 8 | tmp[d + i] << 16 | tmp[e + i] << 24; last = (last + ((z >>> 1) ^ -(z & 1))) | 0; D[o] = last; D[o + 1] = last >>> 8; D[o + 2] = last >>> 16; D[o + 3] = last >>> 24; } r += 4 * n; } }
  }
}
export async function unpack(buf) {
  const u = new Uint8Array(buf); if (u[0] !== 31 || u[1] !== 139) return buf; const d = await gunzip(buf), v = new DataView(d.buffer, d.byteOffset); if (v.getUint32(0, true) !== MAGIC) return d.buffer;
  const n = v.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(d.subarray(8, 8 + n))), out = d.slice(8 + n, 8 + n + head.n); undo(out, head.ops); return out.buffer;
}
export async function loadGlb(loader, url) { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); return loader.parseAsync(await unpack(await r.arrayBuffer()), url.slice(0, url.lastIndexOf('/') + 1)); }
const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('no picture')); i.src = src; });
export async function picture(name) {
  index ||= fetch('assets/tex/pack.json').then(r => r.ok ? r.json() : {}).catch(() => ({})); const e = (await index)[name]; if (!e) return img(`assets/tex/${name}.webp`); const [file, at, len] = e;
  if (!packs.has(file)) packs.set(file, fetch('assets/tex/' + file).then(r => { if (!r.ok) throw new Error(file); return r.arrayBuffer(); })); const b = new Blob([new Uint8Array(await packs.get(file), at, len)], { type: 'image/webp' }), u = URL.createObjectURL(b);
  try { return await img(u); } catch { const a = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return img('data:image/webp;base64,' + btoa(s)); } finally { URL.revokeObjectURL(u); }   // a page that forbids blob: pictures still gets them
}
