import { open } from './lib.mjs';
const g = await open({ query: 'debug&manual' }); const r = await g.page.evaluate(() => { DT.advance(1); return { missing: DT.missing, files: DT.assets.missing, errors: DT.errors, now: DT.time.now }; });
console.log(JSON.stringify(r, null, 1)); console.log(g.log.slice(0, 20).join('\n')); await g.close(); process.exit(r.errors.length ? 1 : 0);
