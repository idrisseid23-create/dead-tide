// Proves the "dead" area (enemies, bodies, ships, the stir, being caught, people) in the real game.
// node tools/test/feat-dead.mjs [group ...]     groups: climb mob lamps crowe caught ships bodies night1..night5 people faces  (none = all)
// PATCH=1 runs it on a copy of the game with the edits this area needs in files it does not own (feat-dead-needs.json: [{file, from, to}]). The repo itself is not touched.
// Groups without drawing run in plain node (looks-node.mjs: the same game files, no browser slot needed). BROWSER=1 runs them in the browser too. 'people' loads the real models there and moves them without a picture. lamps and faces always need the browser: use lock.sh.
// Each check lives in feat-dead-*.mjs and returns [id, pass, proof]. Results go to out/dead/feat-<group>.json.
import * as lib from './lib.mjs'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync, spawnSync } from 'child_process';
if (process.argv[2] === '--node') { const [, , , group, root] = process.argv, m = await import(path.join(root, 'tools/test/looks-node.mjs')), DT = await m.boot({ seed: +(process.env.SEED || 5) }), p = await import(path.join(root, 'tools/test/feat-dead-page.mjs')), r = await p.run(group); fs.writeFileSync(process.env.OUT, JSON.stringify({ r, err: DT.errors.slice(0, 8) })); process.exit(0); }
const { ROOT } = lib, DRAWN = ['lamps', 'faces'], ALL = ['climb', 'mob', 'lamps', 'crowe', 'caught', 'ships', 'bodies', 'night1', 'night2', 'night3', 'night4', 'night5', 'people', 'faces'], want = process.argv.slice(2).length ? process.argv.slice(2) : ALL; let bad = 0, open = lib.open, over = null;
if (process.env.PATCH) {
  over = fs.mkdtempSync(path.join(os.tmpdir(), 'dt-patched-')); for (const f of ['assets', 'css', 'vendor', 'index.html', 'voices.json', 'features.json']) if (fs.existsSync(path.join(ROOT, f))) fs.symlinkSync(path.join(ROOT, f), path.join(over, f)); fs.mkdirSync(path.join(over, 'tools')); execFileSync('cp', ['-r', path.join(ROOT, 'js'), path.join(over, 'js')]); execFileSync('cp', ['-r', path.join(ROOT, 'tools/test'), path.join(over, 'tools/test')]);
  const real = (f, txt) => { const p = path.join(over, f); fs.rmSync(p, { force: true }); fs.writeFileSync(p, txt ?? fs.readFileSync(path.join(ROOT, f))); }; real('tools/serve.mjs'); real('tools/test/lib.mjs');
  const text = {}; for (const { file, from, to } of JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/test/feat-dead-needs.json'), 'utf8'))) { text[file] ??= fs.readFileSync(path.join(ROOT, file), 'utf8'); if (text[file].includes(to)) continue; const n = text[file].split(from).length - 1; if (n !== 1) { console.log(`NEED does not fit: ${file} (${n} places) ${from.slice(0, 80)}`); bad++; continue; } text[file] = text[file].replace(from, () => to); } for (const f in text) real(f, text[f]);
  open = (await import(path.join(over, 'tools/test/lib.mjs'))).open;
}
const inNode = (name) => { const f = path.join(os.tmpdir(), `dt-dead-${process.pid}-${name}.json`), c = spawnSync(process.execPath, [path.join(ROOT, 'tools/test/feat-dead.mjs'), '--node', name, over || ROOT], { env: { ...process.env, OUT: f }, encoding: 'utf8', maxBuffer: 1e8 }); if (!fs.existsSync(f)) return { r: [['THREW', false, (c.stderr || c.stdout || 'no result').slice(-700)]], err: [] }; const o = JSON.parse(fs.readFileSync(f)); fs.rmSync(f); return o; };
for (const name of want) {
  const t0 = Date.now(), node = !DRAWN.includes(name) && !process.env.BROWSER; let r, err, log = [];
  if (node) ({ r, err } = inNode(name)); else {
    const g = await open({ query: `debug&manual${DRAWN.includes(name) ? '' : '&nodraw'}&skipOpening&seed=${process.env.SEED || 5}&q=low`, width: 320, height: 180 });
    r = await g.page.evaluate(async (n) => { const m = await import('/tools/test/feat-dead-page.mjs'); return m.run(n); }, name).catch(e => [['THREW', false, e.message.slice(0, 600)]]); err = await g.errors(); log = g.log; await g.close();
  }
  if (err.length) bad++; for (const [id, ok, proof] of r) { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', id, '|', proof); } console.log(`-- ${name}${over ? ' (patched)' : ''}${node ? ' (node)' : ' (browser)'}: ${((Date.now() - t0) / 1000).toFixed(0)} s, errors ${JSON.stringify(err).slice(0, 600)}`, log.filter(l => /PAGEERROR|not defined|TypeError/.test(l)).slice(0, 4).join('\n'));
  fs.mkdirSync(path.join(ROOT, 'out/dead'), { recursive: true }); fs.writeFileSync(path.join(ROOT, `out/dead/feat-${name}${over ? '-patched' : ''}.json`), JSON.stringify({ where: node ? 'node' : 'browser', results: r, errors: err }, null, 1));
}
if (over) fs.rmSync(over, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
