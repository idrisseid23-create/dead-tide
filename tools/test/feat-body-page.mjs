// The same test code for two kinds of page: a real browser (lib.mjs) or the whole game in plain node (looks-node.mjs: no drawing, no waiting for a browser slot).
// const g = await nodePage({ seed: 5 }); await g.page.evaluate(fn, arg)   One game a process.
import path from 'path'; import { pathToFileURL } from 'url'; import { ROOT } from './lib.mjs'; import { boot } from './looks-node.mjs';
export async function nodePage({ seed = 5, q = 'low' } = {}) {
  const log = [], warn = console.warn, err = console.error; console.warn = (...a) => log.push('warning: ' + a.map(String).join(' ')); console.error = (...a) => log.push('error: ' + a.map(x => x?.stack || String(x)).join(' ')); void warn; void err;
  process.on('unhandledRejection', (e) => { globalThis.DT?.errors.push('promise: ' + (e?.stack || e)); }); globalThis.PILOT = pathToFileURL(path.join(ROOT, 'js/debug/pilot.js')).href; await boot({ seed, q }); document.hasFocus ??= () => true; if (!('hasFocus' in document) || typeof document.hasFocus !== 'function') document.hasFocus = () => true;
  return { node: true, log, port: 0, urls: [], page: { evaluate: async (f, a) => f(a), on() {} }, errors: async () => DT.errors, async shot() {}, async close() {} };
}
