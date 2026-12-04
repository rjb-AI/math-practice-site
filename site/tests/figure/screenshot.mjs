// Render dev/figures.html in system Chrome at 390 px width and save one screenshot per figure type.
// Usage: node tests/figure/screenshot.mjs [outDir]   (default tests/figure/shots)
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('/opt/npm-tools/node_modules/playwright-core');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const outDir = path.resolve(process.argv[2] || path.join(root, 'tests/figure/shots'));
fs.mkdirSync(outDir, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(`http://localhost:${port}/dev/figures.html`);
await page.waitForSelector('body[data-ready="1"]', { timeout: 10000 });
const fails = await page.$$eval('.err', (els) => els.map((e) => e.textContent));
// measured check: real text boxes must lie inside the svg and not overlap each other
const measured = await page.$$eval('.card svg', (svgs) => svgs.map((svg) => {
  const card = svg.closest('.card'); const sr = svg.getBoundingClientRect(); const boxes = [...svg.querySelectorAll('text')].map((t) => ({ t: t.textContent, r: t.getBoundingClientRect() }));
  const issues = []; const scale = sr.width / 340;
  for (const b of boxes) {
    if (b.r.left < sr.left - 0.5 || b.r.right > sr.right + 0.5 || b.r.top < sr.top - 0.5 || b.r.bottom > sr.bottom + 0.5) issues.push(`outside: ${b.t}`);
    if (b.r.height / scale < 15) issues.push(`small: ${b.t}`);
  }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const a = boxes[i].r, b = boxes[j].r; const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (ox > 1 && oy > 3) issues.push(`overlap: "${boxes[i].t}" / "${boxes[j].t}"`); }
  return { id: `${card.dataset.type}#${card.dataset.index}`, issues };
}).filter((x) => x.issues.length));
for (const card of await page.$$('.card')) {
  const t = await card.getAttribute('data-type'), i = await card.getAttribute('data-index');
  const svg = await card.$('svg'); if (svg) await svg.screenshot({ path: path.join(outDir, `${t}-${i}.png`) });
}
await page.screenshot({ path: path.join(outDir, '_top.png') });
await browser.close(); server.close();
console.log(JSON.stringify({ outDir, errors, fails, measured }, null, 1));
