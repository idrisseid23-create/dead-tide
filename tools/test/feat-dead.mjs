// Proves the "dead" area (enemies, bodies, ships, the stir, being caught, people) in the real game.
// node tools/test/feat-dead.mjs [group ...]     groups: climb mob lamps crowe caught ships bodies nights nights45 people faces  (none = all)
// PATCH=1 runs it on a copy of the game with the edits this area needs in files it does not own (feat-dead-needs.json: [{file, from, to}]). The repo itself is not touched.
// Each check lives in feat-dead-*.mjs and returns [id, pass, proof]. Results go to out/dead/feat-<group>.json.
import * as lib from './lib.mjs'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process';
const { ROOT } = lib, DRAWN = ['lamps', 'people', 'faces'], ALL = ['climb', 'mob', 'lamps', 'crowe', 'caught', 'ships', 'bodies', 'nights', 'nights45', 'people', 'faces'], want = process.argv.slice(2).length ? process.argv.slice(2) : ALL; let bad = 0, open = lib.open, over = null;
if (process.env.PATCH) {
  over = fs.mkdtempSync(path.join(os.tmpdir(), 'dt-patched-')); for (const f of ['assets', 'css', 'vendor', 'index.html', 'voices.json', 'features.json']) if (fs.existsSync(path.join(ROOT, f))) fs.symlinkSync(path.join(ROOT, f), path.join(over, f)); fs.mkdirSync(path.join(over, 'tools')); execFileSync('cp', ['-rs', path.join(ROOT, 'js'), path.join(over, 'js')]); execFileSync('cp', ['-rs', path.join(ROOT, 'tools/test'), path.join(over, 'tools/test')]);
  const real = (f, txt) => { const p = path.join(over, f); fs.rmSync(p, { force: true }); fs.writeFileSync(p, txt ?? fs.readFileSync(path.join(ROOT, f))); }; real('tools/serve.mjs'); real('tools/test/lib.mjs');
  const text = {}; for (const { file, from, to } of JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/test/feat-dead-needs.json'), 'utf8'))) { text[file] ??= fs.readFileSync(path.join(ROOT, file), 'utf8'); if (text[file].includes(to)) continue; const n = text[file].split(from).length - 1; if (n !== 1) { console.log(`NEED does not fit: ${file} (${n} places) ${from.slice(0, 80)}`); bad++; continue; } text[file] = text[file].replace(from, () => to); } for (const f in text) real(f, text[f]);
  open = (await import(path.join(over, 'tools/test/lib.mjs'))).open;
}
for (const name of want) {
  const g = await open({ query: `debug&manual${DRAWN.includes(name) ? '' : '&nodraw'}&skipOpening&seed=${process.env.SEED || 5}&q=low`, width: 320, height: 180 }), t0 = Date.now();
  const r = await g.page.evaluate(async (n) => { const m = await import('/tools/test/feat-dead-page.mjs'); return m.run(n); }, name).catch(e => [['THREW', false, e.message.slice(0, 600)]]);
  const err = await g.errors(); for (const [id, ok, proof] of r) { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', id, '|', proof); } console.log(`-- ${name}${over ? ' (patched)' : ''}: ${((Date.now() - t0) / 1000).toFixed(0)} s, errors ${JSON.stringify(err).slice(0, 600)}`, g.log.filter(l => /PAGEERROR|not defined|TypeError/.test(l)).slice(0, 4).join('\n'));
  fs.mkdirSync(path.join(ROOT, 'out/dead'), { recursive: true }); fs.writeFileSync(path.join(ROOT, `out/dead/feat-${name}${over ? '-patched' : ''}.json`), JSON.stringify({ results: r, errors: err }, null, 1)); await g.close();
}
if (over) fs.rmSync(over, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
