// Test helper. open({query}) starts its own server and a browser page with the game loaded in manual mode.
// Use: const g = await open({query:'debug&only=physics,player'}); await g.page.evaluate(...); await g.shot('name'); await g.close();
import { createRequire } from 'module'; import { spawn } from 'child_process'; import net from 'net'; import path from 'path'; import fs from 'fs'; import { fileURLToPath } from 'url';
const require = createRequire('/opt/node22/lib/node_modules/'); const { chromium } = require('playwright');
export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const freePort = () => new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
export async function open({ query = 'debug&manual', width = 960, height = 540, file = 'index.html', timeout = 120000, env = {} } = {}) {
  const port = await freePort(), srv = spawn('node', [path.join(ROOT, 'tools/serve.mjs'), port], { stdio: 'pipe', env: { ...process.env, ...env } }); await new Promise(r => srv.stdout.once('data', r));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width, height } }), log = []; page.on('console', m => { if (['error', 'warning'].includes(m.type())) log.push(m.type() + ': ' + m.text()); }); page.on('pageerror', e => log.push('PAGEERROR ' + e.stack));
  await page.goto(`http://127.0.0.1:${port}/${file}?${query}`);
  if (file === 'index.html') await page.waitForFunction(() => window.DT?.booted, null, { timeout });
  return { page, log, port, browser, async shot(name) { const f = path.join(ROOT, 'out', name + '.png'); fs.mkdirSync(path.dirname(f), { recursive: true }); await page.screenshot({ path: f, timeout }); return f; },
    errors: () => page.evaluate(() => window.DT?.errors ?? []), async close() { await browser.close(); srv.kill(); } };
}
