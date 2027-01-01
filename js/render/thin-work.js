// The maths behind thin.js: makes cheap versions of a mesh by taking corners away until the shape is wrong by at most
// so many metres. Runs in a worker; where workers are blocked thin.js calls it directly. meshoptimizer (MIT) does the
// work; where WASM is blocked too, corners that are close together are simply merged.
// thinOut({pos: Float32Array xyz in metres, idx: Uint32Array, errs: [metres]}) -> Promise [index array or null per error]
import { MeshoptSimplifier as M } from './meshopt_simplifier.js';
let good; const ready = () => good ??= (M.supported ? M.ready.then(() => true, () => false) : Promise.resolve(false));

function merge(pos, idx, cell) { // the plain way: one corner for each little cube of space
  const map = new Map(), to = new Uint32Array(pos.length / 3), out = []; for (let i = 0; i < to.length; i++) { const k = Math.round(pos[i * 3] / cell) + ',' + Math.round(pos[i * 3 + 1] / cell) + ',' + Math.round(pos[i * 3 + 2] / cell), h = map.get(k); if (h === undefined) map.set(k, to[i] = i); else to[i] = h; }
  for (let i = 0; i < idx.length; i += 3) { const a = to[idx[i]], b = to[idx[i + 1]], c = to[idx[i + 2]]; if (a !== b && b !== c && a !== c) out.push(a, b, c); } return Uint32Array.from(out);
}
export async function thinOut({ pos, idx, errs }) {
  const wasm = await ready(), out = [], big = pos.length / 3 > 65535; let last = idx.length, from = idx;
  for (const e of errs) { let r; if (wasm) { try { [r] = M.simplify(from, pos, 3, 0, e, e < .015 ? ['ErrorAbsolute'] : ['ErrorAbsolute', 'Prune', 'Permissive']); } catch { r = merge(pos, idx, e * 1.6); } } else r = merge(pos, idx, e * 1.6);
    if (r.length > last * .84) { out.push(null); continue; } last = r.length; from = r; out.push(big ? Uint32Array.from(r) : Uint16Array.from(r)); }
  return out;
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = async (m) => { let levels = []; try { levels = await thinOut(m.data); } catch (e) { levels = []; } self.postMessage({ id: m.data.id, levels }, levels.filter(Boolean).map(l => l.buffer)); };
