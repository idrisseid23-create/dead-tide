// OUTSIDE: does every place on the rock do what PROMPT.md says? Runs in the real page, walking and using things like a player (nobody is given anything he could not reach).
// node tools/test/feat-outside.mjs <group...|all>   groups: map dock yard shore morgue horn rock home throat pools wreck north land door   -> out/proof/outside.json (merged by id)
// Pictures are separate: node tools/test/feat-outside-look.mjs. What was seen in them is written in LOOKED below, by whoever looked.
import { open, ROOT } from './lib.mjs'; import fs from 'fs'; import path from 'path'; import { GROUPS } from './feat-outside-groups.mjs';
const want = process.argv.slice(2).filter(a => !a.startsWith('--')), names = !want.length || want[0] === 'all' ? Object.keys(GROUPS) : want, out = path.join(ROOT, 'out/proof/outside.json'); let all = []; try { all = JSON.parse(fs.readFileSync(out)); } catch { /* first time */ }
const LOOKED = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/test/outside/looked.json'))); } catch { return {}; } })();
const pre = fs.readFileSync(path.join(ROOT, 'tools/test/feat-outside-page.js'), 'utf8'); let bad = 0;
for (const n of names) {
  const G = GROUPS[n], t0 = Date.now(), g = await open({ query: G.query || 'debug&manual&nodraw&seed=5&q=low', width: 320, height: 180 });
  await g.page.evaluate((p) => { DT.state.perm.seenWarning = true; DT.state.perm.openingDone = true; (0, eval)(p); }, pre);
  const r = await g.page.evaluate(async (c) => { try { return await (0, eval)(`(async()=>{${c}})()`); } catch (e) { return { threw: String(e.stack || e).slice(0, 600) }; } }, G.js); const errs = await g.errors(); await g.close();
  console.log(`== ${n} ${((Date.now() - t0) / 1000).toFixed(1)} s  errors ${errs.length}`); if (r.threw || process.argv.includes('--raw')) console.log(JSON.stringify(r)); if (errs.length) console.log(errs.slice(0, 3));
  for (const [id, f] of Object.entries(G.check)) {
    let ok = false, text = ''; try { const q = f(r); ok = !!q[0] && !errs.length && !r.threw; text = q[1]; } catch (e) { text = 'the check itself failed: ' + e.message; } const L = LOOKED[id]; if (L) { ok = ok && L.ok; text += ` Pictures: ${L.text}`; } else if (G.pictures?.includes(id)) { ok = false; text += ' The pictures have not been looked at yet.'; }
    console.log(ok ? 'PASS' : 'FAIL', id, '|', text); if (!ok) bad++; all = all.filter(x => x.id !== id); all.push({ id, pass: ok, proof: text });
  }
}
fs.mkdirSync(path.dirname(out), { recursive: true }); all.sort((a, b) => a.id < b.id ? -1 : 1); fs.writeFileSync(out, JSON.stringify(all, null, 1)); console.log(`${all.filter(x => x.pass).length} of ${all.length} in out/proof/outside.json`); process.exit(bad ? 1 : 0);
