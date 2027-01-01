// The checklist. Counts by phase, and refuses items that were deleted, reworded, or passed without a proof file.
//   node tools/test/features.mjs                       counts, then OK or the list of problems (exit 1)
//   node tools/test/features.mjs --open 4 [area]       what is still open in phase 4
//   node tools/test/features.mjs --pass <id> <proof>   mark one item passed. The proof file must exist
//   node tools/test/features.mjs --fail <id>           mark it open again
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), FILE = path.join(ROOT, 'features.json'), FIXED = ['area', 'phase', 'desc', 'test'];
const read = (s) => JSON.parse(s), list = read(fs.readFileSync(FILE, 'utf8')), args = process.argv.slice(2), bad = [];
const write = () => { fs.writeFileSync(FILE + '.tmp', '[\n' + list.map(o => JSON.stringify(o)).join(',\n') + '\n]\n'); fs.renameSync(FILE + '.tmp', FILE); };
const proofOk = (p) => typeof p === 'string' && p && p.split(/[\s,]+/).every(f => fs.existsSync(path.join(ROOT, f)));
if (args[0] === '--pass' || args[0] === '--fail') {
  const it = list.find(o => o.id === args[1]); if (!it) { console.error('no such item: ' + args[1]); process.exit(1); }
  if (args[0] === '--pass') { if (!proofOk(args[2])) { console.error('no proof file: ' + args[2]); process.exit(1); } it.passes = true; it.proof = args[2]; } else { it.passes = false; it.proof = null; }
  write(); console.log(it.id, it.passes ? 'passed' : 'open'); process.exit(0);
}
if (args[0] === '--open') { for (const o of list) if (!o.passes && (!args[1] || o.phase == args[1]) && (!args[2] || o.area.toLowerCase().includes(args[2].toLowerCase()))) console.log(`${o.id}  ${o.desc}\n    test: ${o.test}`); process.exit(0); }
const seen = new Set();
for (const o of list) {
  if (seen.has(o.id)) bad.push('twice: ' + o.id); seen.add(o.id);
  for (const k of ['id', ...FIXED]) if (!o[k]) bad.push(`${o.id} has no ${k}`);
  if (o.passes && !proofOk(o.proof)) bad.push(`${o.id} passes without a proof file (${o.proof})`);
}
let old = null, from = 'no earlier version saved yet';
try { old = read(execFileSync('git', ['show', 'HEAD:features.json'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }).toString()); from = 'compared with the last save'; } catch {}
if (old) { const now = new Map(list.map(o => [o.id, o])); for (const o of old) { const n = now.get(o.id); if (!n) bad.push('deleted: ' + o.id); else for (const k of FIXED) if (n[k] !== o[k]) bad.push(`reworded: ${o.id}.${k}`); } }
const by = {}; for (const o of list) { const p = by[o.phase] ??= [0, 0]; p[1]++; if (o.passes) p[0]++; }
for (const p of Object.keys(by).sort()) console.log(`phase ${p}: ${by[p][0]} of ${by[p][1]}`);
console.log(`all: ${list.filter(o => o.passes).length} of ${list.length} (${from})`);
if (bad.length) { console.error('\nPROBLEMS\n' + bad.join('\n')); process.exit(1); } console.log('checklist OK');
