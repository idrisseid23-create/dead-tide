// Proves the "dead" area (enemies, bodies, ships, the stir, being caught) in the real game with drawing off.
// node tools/test/feat-dead.mjs [group ...]     groups: climb mob lamps crowe caught ships bodies  (none = all)     PATCH=1 also applies the edits this area needs in files it does not own, in this browser only
// Each check lives in feat-dead-page.mjs and returns [id, pass, proof]. Results go to out/dead/feat-<group>.json; tools/test/feat-dead-proof.mjs joins them.
import { open, ROOT } from './lib.mjs'; import fs from 'fs'; import path from 'path';
const ALL = ['climb', 'mob', 'lamps', 'crowe', 'caught', 'ships', 'bodies'], want = process.argv.slice(2).length ? process.argv.slice(2) : ALL; let bad = 0;
for (const name of want) {
  const g = await open({ query: `debug&manual${name === 'lamps' ? '' : '&nodraw'}&skipOpening&seed=${process.env.SEED || 5}&q=low`, width: 320, height: 180 }), t0 = Date.now();
  const r = await g.page.evaluate(async (n) => { const m = await import('/tools/test/feat-dead-page.mjs'); return m.run(n); }, name).catch(e => [['THREW', false, e.message.slice(0, 600)]]);
  const err = await g.errors(); for (const [id, ok, proof] of r) { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', id, '|', proof); } console.log(`-- ${name}: ${((Date.now() - t0) / 1000).toFixed(0)} s, errors ${JSON.stringify(err).slice(0, 600)}`, g.log.filter(l => /PAGEERROR|not defined|TypeError/.test(l)).slice(0, 4).join('\n'));
  fs.mkdirSync(path.join(ROOT, 'out/dead'), { recursive: true }); fs.writeFileSync(path.join(ROOT, `out/dead/feat-${name}.json`), JSON.stringify({ results: r, errors: err }, null, 1)); await g.close();
}
process.exit(bad ? 1 : 0);
