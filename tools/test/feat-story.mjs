// Every story feature, proved by playing it. node tools/test/feat-story.mjs <part>[,<part>]   parts: n1 n1b n2 n2b n3 n4 n5 open ... (see feat-story-page*.js)
// What passes or fails goes into out/proof/story.json. Pictures that somebody has looked at are in PICS: id -> what they show.
import fs from 'node:fs'; import { kit } from './story-kit.mjs';
const parts = (process.argv[2] || 'n1').split(','), FILE = 'out/proof/story.json', RAW = 'out/proof/raw-story.json', t0 = Date.now(); fs.mkdirSync('out/proof', { recursive: true });
const g = await kit(process.env.EXTRA || ''); for (const f of fs.readdirSync('tools/test').filter(f => /^feat-story-page.*\.js$/.test(f)).sort()) await g.page.addScriptTag({ path: 'tools/test/' + f });
const raw = fs.existsSync(RAW) ? JSON.parse(fs.readFileSync(RAW)) : {};
for (const p of parts) {
  const t = Date.now(), r = await g.page.evaluate(async (p) => { const out = []; DT.errors.length = 0; try { await F[p]((id, ok, text) => out.push({ id, ok: !!ok, text })); } catch (e) { out.push({ id: '!', ok: false, text: e.stack.slice(0, 500) }); } return { out, err: DT.errors.slice(0, 5), miss: [...(DT.missingLines || [])] }; }, p);
  const one = {}; for (const q of r.out) { (one[q.id] ||= { ok: true, text: [] }).text.push(q.text); if (!q.ok || r.err.length) one[q.id].ok = false; } for (const id in one) { console.log(one[id].ok ? 'PASS' : 'FAIL', p, id, '|', one[id].text.join('. ')); if (id !== '!') (raw[id] ||= {})[p] = { ok: one[id].ok, text: one[id].text.join('. ') }; } console.log(`-- ${p} ${((Date.now() - t) / 1000).toFixed(0)} s, errors ${r.err.length} ${r.err.join(' | ').slice(0, 700)} ${r.miss.length ? 'no line: ' + r.miss : ''}`);
}
console.log(g.log.filter(l => !/404|no model/.test(l)).slice(0, 6).join('\n').slice(0, 900)); await g.close(); const now = fs.existsSync(RAW) ? JSON.parse(fs.readFileSync(RAW)) : {}; for (const id in raw) for (const p of parts) if (raw[id][p]) (now[id] ||= {})[p] = raw[id][p]; fs.writeFileSync(RAW, JSON.stringify(now, null, 1)); console.log('total', ((Date.now() - t0) / 1000).toFixed(0), 's');
