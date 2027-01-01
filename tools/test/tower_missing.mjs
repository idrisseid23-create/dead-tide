// The game must come up without the tower's files, and without only its light or its textures. node tools/test/tower_missing.mjs
import { open } from './lib.mjs';
const g = await open({ query: 'debug&manual&q=low&only=tower,lights,render', width: 320, height: 180 });
for (const [name, re] of [['no models', /tower.*\.glb/], ['no light maps or json', /tower_(lm_|light)/], ['no textures at all', /assets\/tex\//]]) {
  await g.page.unroute('**/*').catch(() => {}); await g.page.route('**/*', r => re.test(r.request().url()) ? r.fulfill({ status: 404, body: '' }) : r.continue()); g.log.length = 0; await g.page.reload(); let ok = true; try { await g.page.waitForFunction(() => window.DT?.ready, null, { timeout: 40000 }); } catch { ok = false; }
  const r = ok && await g.page.evaluate(() => { const c = window.DT, t = c.sys.tower; try { c.camera.position.set(0, c.map.TOP + 1.6, 1); for (let i = 0; i < 10; i++) { t.fixed(1 / 60); c.draw(1 / 60); } t.reset(); return { ready: t.ready, room: t.roomAt(c.camera.position), anchor: !!t.anchor('pane.1'), names: t.names?.().length, threw: '' }; } catch (e) { return { threw: e.stack.slice(0, 200) }; } });
  console.log(name, ok ? 'starts' : 'DOES NOT START', JSON.stringify(r), 'errors', JSON.stringify(ok ? await g.errors() : []).slice(0, 300), g.log.filter(l => /PAGEERROR/.test(l)).slice(0, 2).join(' ')); }
await g.close();
