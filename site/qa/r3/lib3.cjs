// QA round 3 helpers: own browser contexts (storage may be blocked), result log, screenshots in qa/shots-r3.
const L = require('../r2/lib.cjs');
const path = require('path');
const fs = require('fs');
const SHOTS = path.join(L.SITE, 'qa/shots-r3');
fs.mkdirSync(SHOTS, { recursive: true });

async function page3(browser, { W = 390, H = 660, init = [], dsf = 2, context: ctxOpts = {} } = {}) {
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: dsf, hasTouch: true, acceptDownloads: true, ...ctxOpts });
  for (const s of init) await context.addInitScript(s);
  const page = await context.newPage();
  page.errors = []; page.dialogs = []; page.downloads = []; page.failed = [];
  page.on('pageerror', (e) => page.errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') page.errors.push(m.type() + ': ' + m.text().slice(0, 200)); });
  page.on('dialog', (d) => { page.dialogs.push(d.type() + ': ' + d.message()); d.dismiss().catch(() => {}); });
  page.on('download', (d) => page.downloads.push(d.suggestedFilename()));
  page.on('requestfailed', (r) => page.failed.push(r.url().replace(/^https?:\/\/[^/]+/, '') + ' ' + (r.failure()?.errorText || '')));
  return { context, page };
}

async function shot(page, name, full = false) { await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: full }); return name + '.png'; }
const mainText = (page) => page.evaluate(() => (document.querySelector('main')?.innerText || '').replace(/\s+/g, ' ').trim());

const results = [];
function log(scn, check, pass, detail = '') {
  const r = { scn, check, pass, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) };
  results.push(r);
  console.log(`${pass === true ? 'PASS' : pass === false ? 'FAIL' : 'NOTE'} [${scn}] ${check}${r.detail ? ' :: ' + r.detail.slice(0, 400) : ''}`);
}
function save(file) { fs.writeFileSync(path.join(L.SITE, 'qa/r3', file), JSON.stringify(results, null, 1)); }

// Click the Train entry on Home whatever its label.
async function startTrain(page) {
  const a = page.locator('a.btn', { hasText: /^(Train|Continue training.*)$/ });
  await a.first().click();
  await page.waitForSelector('.problem .prompt, .card.error', { timeout: 15000 });
}

module.exports = { ...L, page3, shot, mainText, log, save, results, SHOTS, startTrain };
