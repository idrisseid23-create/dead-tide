import { open } from './lib.mjs';
for (const env of [{}, { NOWASM: '1' }]) { const g = await open({ file: 'tools/test/smoke/index.html', env }); await g.page.waitForFunction(() => window.R?.done, null, { timeout: 60000 }); await g.page.click('#c'); await g.page.waitForTimeout(500); console.log(JSON.stringify(env), JSON.stringify(await g.page.evaluate(() => R))); await g.close(); }
