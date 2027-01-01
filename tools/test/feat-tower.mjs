// Proof of the tower, its rooms, the cat and the lamp. node tools/test/feat-tower.mjs <groups,by,comma>   (through tools/test/lock.sh)
//   rules, no drawing:  lamp climb rooms mirrors wick walk lights size redraws      numbers from the drawn game:  measure
//   pictures are looked at by eye: tools/test/look.mjs. Each group leaves out/feat-tower/<group>.json; "prove" gathers them, with the pictures' verdicts, in out/proof/tower.json
import fs from 'fs'; import path from 'path';
const { open, ROOT } = await import(process.env.LIB || './lib.mjs'), here = path.dirname(new URL(import.meta.url).pathname), OUT = path.join(here, '../../out/feat-tower'); fs.mkdirSync(OUT, { recursive: true });
const want = (process.argv[2] || 'lamp').split(',');
if (want[0] === 'prove') { const { prove } = await import('./feat-tower-prove.mjs'); prove(OUT); process.exit(0); }
const drawn = want.includes('measure'), g = await open({ query: `debug&manual&seed=5&q=low${drawn ? '' : '&nodraw'}`, width: 480, height: 270, timeout: 240000 }); let bad = 0;
for (const f of ['feat-tower-rules.js', 'feat-tower-rooms.js', 'feat-tower-size.js']) if (fs.existsSync(path.join(here, f))) await g.page.addScriptTag({ content: fs.readFileSync(path.join(here, f), 'utf8') });
for (const n of want) {
  const t = Date.now(); let r; try { r = await g.page.evaluate(async (k) => { try { return await FT[k](); } catch (e) { return { error: [['ran', false, String(e.stack).slice(0, 600)]] }; } }, n); } catch (e) { r = { error: [['ran', false, e.message.slice(0, 300)]] }; }
  const errs = await g.errors(); fs.writeFileSync(path.join(OUT, n + '.json'), JSON.stringify({ at: new Date().toISOString(), errors: errs, r }, null, 1));
  for (const id in r) for (const [what, ok, seen] of r[id]) { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${id}: ${what}  [${seen ?? ''}]`); } console.log(`-- ${n} ${((Date.now() - t) / 1000).toFixed(0)} s`);
}
const e = await g.errors(); console.log('errors', e.length, JSON.stringify(e).slice(0, 1200)); const l = [...new Set(g.log)].filter(x => !/GL Driver|ReadPix/.test(x)); if (l.length) console.log(l.slice(0, 6).join('\n').slice(0, 1200)); await g.close(); console.log(bad ? bad + ' FAILED' : 'all passed');
