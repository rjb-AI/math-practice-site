// UI walk-through with Playwright + system Chrome, against tests/ui/harness.html (check/figure stubbed).
// Run from anywhere: node site/tests/ui/walk.cjs   -> screenshots in site/tests/ui/shots-real/
const { chromium } = require('/opt/npm-tools/node_modules/playwright-core');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const SITE = path.resolve(__dirname, '../..');
const SHOTS = path.join(__dirname, 'shots');
const PORT = 8790;
const BASE = `http://127.0.0.1:${PORT}/index.html`;
fs.mkdirSync(SHOTS, { recursive: true });

const fails = [];
const ok = (cond, msg) => { if (!cond) { fails.push(msg); console.log('FAIL', msg); } else console.log('ok  ', msg); };

async function main() {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: SITE, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  try {
    for (const [w, hgt] of [[390, 660], [375, 550]]) await run(browser, w, hgt);
  } finally { await browser.close(); srv.kill(); }
  console.log(fails.length ? `\n${fails.length} FAILURE(S)` : '\nALL UI CHECKS PASS');
  process.exit(fails.length ? 1 : 0);
}

async function run(browser, W, H) {
  const tag = `${W}x${H}`;
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true });
  const errors = [];
  const expected404 = [];
  page.on('response', (r) => { if (r.status() === 404) { const u = r.url(); if (/\/src\/gen\/[A-Z]\d+\.js$|\/data\/hints\/[A-Z]\d+\.json$/.test(u)) expected404.push(u); else errors.push('404 ' + u); } });
  page.on('console', (m) => { if (m.type() === 'error' && !/status of 404/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('dialog', (d) => { errors.push('dialog used: ' + d.type()); d.dismiss(); });
  await page.route('**/data/hints/A1.json', (r) => r.fulfill({ contentType: 'application/json',
    body: JSON.stringify({ 'A1.place-value': 'Find the digit, then times it by its column value.', 'A1.round-whole': 'Look one place right: 5 or more rounds up.', 'A1.add': 'Line up the columns; add right to left, carrying tens.' }) }));
  const shot = (name) => page.screenshot({ path: path.join(SHOTS, `${tag}-${name}.png`) });
  const cur = () => page.evaluate(async () => { const m = await import('/src/ui/ctx.js'); const s = m.ctx.active.train || m.ctx.active.practice; const p = s?.cur?.problem; return p ? { value: p.answer.value, spec: p.spec, sub: p.sub, kind: s.cur.item.kind } : null; });

  async function waitProblem() { await page.waitForSelector('.problem .prompt'); await page.waitForSelector('.mi-pad:not([hidden]) button, .mi-inline-check'); }
  async function type(value) {
    const chars = String(value).replace(/-/g, '−').split('');
    for (const c of chars) await page.locator('.mi-pad:not([hidden]) button', { hasText: new RegExp(`^${c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).first().click();
    await page.locator('.mi-pad:not([hidden]) button', { hasText: /^Check$/ }).first().click();
  }
  async function answer(right) {
    const p = await cur();
    if (typeof p.value !== 'string' || !/^-?\d+$/.test(p.value)) return false; // only integer answers are typed in this walk
    await type(right ? p.value : String(Number(p.value) + 1));
    await page.waitForSelector('.fb .verdict');
    return true;
  }
  async function layoutChecks(where) {
    const r = await page.evaluate(() => {
      const bad = [];
      for (const el of document.querySelectorAll('*')) {
        const cs = getComputedStyle(el);
        if (cs.position === 'sticky') bad.push('sticky: ' + el.className);
        if (cs.position === 'fixed') { const b = el.getBoundingClientRect(); if (b.height && Math.abs(b.bottom - innerHeight) > 1) bad.push('fixed, not at bottom: ' + el.className); }
      }
      const bg = [getComputedStyle(document.documentElement).backgroundColor, getComputedStyle(document.body).backgroundColor];
      const small = [...document.querySelectorAll('button, a.btn, summary, .chip, .jump a')].filter((b) => !b.closest('.mi-root') && b.offsetParent && b.getBoundingClientRect().height < 47.5).map((b) => b.textContent.trim().slice(0, 20));
      const fs = getComputedStyle(document.documentElement).fontSize;
      const hscroll = document.documentElement.scrollWidth > innerWidth + 1;
      return { bad, bg, small, fs, hscroll };
    });
    ok(!r.bad.length, `${tag} ${where}: nothing sticky/fixed at top ${r.bad.join(', ')}`);
    ok(r.bg.every((c) => c === 'rgb(18, 18, 18)'), `${tag} ${where}: #121212 on html+body (${r.bg})`);
    ok(r.fs === '20px', `${tag} ${where}: root 20px`);
    ok(!r.small.length, `${tag} ${where}: targets >= 48px ${r.small.join(' | ')}`);
    ok(!r.hscroll, `${tag} ${where}: no sideways scroll`);
  }
  async function boxAboveKeypad(where) {
    const r = await page.evaluate(() => {
      const pad = document.querySelector('.mi-pad:not([hidden])'); const box = document.querySelector('.mi-box');
      if (!pad || !box) return null;
      return { padTop: pad.getBoundingClientRect().top, boxBottom: box.getBoundingClientRect().bottom };
    });
    if (r) ok(r.boxBottom <= r.padTop, `${tag} ${where}: answer box above keypad (${Math.round(r.boxBottom)} <= ${Math.round(r.padTop)})`);
  }

  // ---- Home
  await page.goto(BASE + '#home');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('.frontier');
  const homeText = await page.textContent('main');
  ok(/Next/.test(homeText) && /Level \d/.test(homeText), `${tag} home shows frontier: ${(await page.textContent('.frontier')).replace(/\s+/g, ' ')}`);
  ok(/\d+ of \d+\s*levels this week/.test(homeText), `${tag} home shows weekly target`);
  await layoutChecks('home'); await shot('01-home');

  // ---- Train: right, wrong twice -> solution -> rescue (fresh one) -> right
  ok(await page.isVisible('text=Start with a quick placement'), `${tag} fresh home leads with the placement (R2-1)`);
  await page.click('a.btn:text-is("Train")');
  await waitProblem(); await shot('02-train-problem'); await layoutChecks('train'); await boxAboveKeypad('train');
  ok(/1 of \d+/.test(await page.textContent('.hdr')), `${tag} train shows progress "1 of N"`);
  const hasHint = await page.locator('button', { hasText: /^Hint$/ }).count();
  if (hasHint) { await page.click('button:text-is("Hint")'); await shot('03-hint'); ok(await page.isVisible('.hint'), `${tag} hint opens`); }
  let typed = await answer(true);
  while (!typed) { // skip non-integer problems by ending them as wrong via the stub (shouldn't happen on A1 frontier)
    console.log('non-integer problem, skipping'); break;
  }
  ok(/Correct/.test(await page.textContent('.fb .verdict')), `${tag} right answer -> ✓ Correct`);
  await shot('04-correct');
  await page.click('.fb button:text-is("Next")');
  await waitProblem();
  // find a frontier (not stretch) item for the double-wrong walk
  for (let k = 0; k < 6 && (await cur()).kind === 'stretch'; k++) { await answer(true); await page.click('.fb button:text-is("Next")'); await waitProblem(); }
  const before = await cur();
  await answer(false);
  ok(/Not quite/.test(await page.textContent('.fb .verdict')), `${tag} first wrong -> ✗ Not quite + Try again`);
  await shot('05-wrong1');
  await page.click('.fb button:text-is("Try again")');
  await waitProblem(); await boxAboveKeypad('retry');
  await answer(false);
  const fb2 = await page.textContent('.fb');
  ok(/Worked solution/.test(fb2) && /Answer/.test(fb2), `${tag} second wrong -> worked solution + answer`);
  ok(/fresh one/i.test(fb2), `${tag} second wrong -> rescue line from engine event`);
  await shot('06-wrong2-solution');
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await shot('07-solution-bottom');
  await page.click('.fb button:text-is("Next")');
  await waitProblem();
  const resc = await cur();
  ok(resc.kind === 'rescue' && resc.sub === before.sub, `${tag} rescue problem served (same kind: ${resc.sub})`);
  ok(/Fresh one/.test(await page.textContent('main')), `${tag} rescue label shown`);
  await shot('08-rescue');
  await answer(true);
  ok(/Back on track/.test(await page.textContent('.fb')), `${tag} rescue cleared`);
  await page.click('.fb button:text-is("Next")');

  // answer the rest right until the summary
  let levelUpSeen = false, stretchSeen = false;
  for (let k = 0; k < 40; k++) {
    if (await page.locator('h1', { hasText: 'Session done' }).count()) break;
    await waitProblem();
    const c = await cur();
    if (c.kind === 'stretch' && !stretchSeen) { stretchSeen = true; await shot('09-stretch'); }
    if (!(await answer(true))) { await page.click('button:text-is("End session")'); break; }
    const t = await page.textContent('.fb');
    if (/learned|Jump test passed/.test(t) && !levelUpSeen) { levelUpSeen = true; await shot('10-level-up'); }
    await page.click('.fb button:text-is("Next")');
  }
  await page.waitForSelector('h1:text("Session done")');
  const sum = await page.textContent('main');
  ok(/levels? gained/.test(sum) && /Accuracy/.test(sum) && /levels this week/.test(sum) && /Next:/.test(sum), `${tag} summary: levels, accuracy, weekly, next frontier`);
  ok(levelUpSeen, `${tag} level-up line shown during session`);
  ok(stretchSeen, `${tag} stretch label seen`);
  await layoutChecks('summary'); await shot('11-summary');
  const saved = await page.evaluate(() => !!localStorage.getItem('math-practice.engine.v1'));
  ok(saved, `${tag} progress saved to localStorage`);

  // ---- Home after progress
  await page.click('text=Home'); await page.waitForSelector('.frontier'); await shot('12-home-after');

  // ---- Topics
  await page.goto(BASE + '#topics'); await page.waitForSelector('details.strand');
  await layoutChecks('topics'); await shot('13-topics');
  ok(await page.locator('#topic-A1 .subrow').count() > 0, `${tag} topics: A1 sub-skill rows`);
  ok(/of 4 levels gained/.test(await page.textContent('#topic-A1')), `${tag} topics: levels gained text`);

  // ---- Free practice from a row, level chips
  await page.locator('#topic-A1 a', { hasText: 'Free practice' }).nth(2).click();
  await waitProblem(); await shot('14-practice');
  ok(/doesn’t count as progress/.test(await page.textContent('main')), `${tag} practice labelled`);
  await page.click('.chip:text-is("L3")'); await waitProblem();
  ok(/Level 3/.test(await page.textContent('.sub')), `${tag} practice level chip switches level`);
  await layoutChecks('practice');

  // ---- Full problem: wrong step twice -> Drill this step -> back
  await page.goto(BASE + '#full?list=1'); await page.waitForSelector('a.row'); await shot('15-full-list');
  await page.locator('a.row').first().click();
  await page.waitForSelector('.step-prompt'); await page.waitForSelector('.mi-pad:not([hidden])');
  await shot('16-full-step');
  const step = await page.evaluate(async () => { const m = await import('/src/ui/ctx.js'); const s = m.ctx.active.full; return s.fp.steps[s.step].answer.value; });
  if (/^-?\d+$/.test(step)) {
    await type(String(Number(step) + 1)); await page.waitForSelector('.fb'); await page.click('.fb button:text-is("Try again")');
    await page.waitForSelector('.mi-pad:not([hidden])'); await type(String(Number(step) + 2)); await page.waitForSelector('.fb a.btn');
    await shot('17-full-step-wrong');
    await page.locator('.fb a.btn', { hasText: 'Drill this step' }).click();
    await waitProblem(); await shot('18-drill-step');
    await page.click('a:text("Back to your problem")'); await page.waitForSelector('.fb, .step-prompt');
    ok(await page.locator('.step-prompt, .fb').count() > 0, `${tag} back to the full problem`);
  } else console.log('full step not integer; skipped wrong-step walk:', step);

  // ---- Sprint (needs learned levels: we gained some above)
  await page.goto(BASE + '#sprint'); await page.waitForSelector('h1'); await shot('19-sprint');
  // ---- Settings: export, bad import, reset (inline confirm)
  await page.goto(BASE + '#settings'); await page.waitForSelector('#set-export');
  await layoutChecks('settings'); await shot('20-settings');
  ok((await page.inputValue('textarea[readonly]')).includes('"v": 1'), `${tag} export text present`);
  await page.fill('textarea:not([readonly])', 'hello'); await page.click('button:text-is("Import")');
  ok(/isn’t a progress export/.test(await page.textContent('#set-import')), `${tag} bad import message`);
  await page.click('button:text-is("Erase all progress")'); await shot('21-reset-confirm');
  await page.click('button:text-is("Keep my progress")');

  // ---- Test-out flow start
  await page.goto(BASE + '#topics?testout=A2'); await waitProblem(); await shot('22-testout');
  ok(/Test out of A2/.test(await page.textContent('.hdr')), `${tag} test-out starts`);

  ok(!errors.length, `${tag} no console errors ${errors.join(' | ')}`);
  console.log(`     (expected 404s while topics/hints are unbuilt: ${[...new Set(expected404.map((u) => u.split('/').slice(-2).join('/')))].join(', ')})`);
  await page.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
