// Lets node tests import game modules: resolves the bare names of the import map to vendor/.
import { registerHooks } from 'module'; import { pathToFileURL, fileURLToPath } from 'url'; import path from 'path';
const V = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../vendor'), M = { three: 'three.module.js' };
registerHooks({ resolve(s, c, n) { if (M[s]) return { url: pathToFileURL(path.join(V, M[s])).href, format: 'module', shortCircuit: true }; if (s.startsWith('three/addons/')) return { url: pathToFileURL(path.join(V, 'addons', s.slice(13))).href, format: 'module', shortCircuit: true }; return n(s, c); } });
