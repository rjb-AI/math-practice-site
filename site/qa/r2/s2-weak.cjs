// Session 2: test-out A1 (all right), then a weak learner (~50% wrong, two wrong tries each time) in Train.
const L = require('./lib.cjs'); const fs = require('fs'); const path = require('path');
(async () => {
  const PORT = 8822; const BASE = `http://127.0.0.1:${PORT}/index.html`;
  const srv = await L.serve(PORT); const browser = await L.launch();
  try {
    const { context, page } = await L.newPage(browser, 390, 660);
    await page.goto(BASE + '#home'); await page.evaluate(() => localStorage.clear()); await page.reload();
    await page.waitForSelector('.card.frontier');
    // Topics -> A1 test-out
    await page.locator('a.btn', { hasText: 'Topics' }).click();
    await page.waitForSelector('details.topic');
    await L.shot(page, 's2-topics');
    console.log('topics layout', JSON.stringify(await L.layout(page, 'topics')));
    const to = page.locator('a.btn.small', { hasText: 'Test out of A1' });
    await to.click();
    const tt = await L.sessionLoop(page, () => 'right', 's2-testout', { shotOn: (t) => t.n === 0 });
    await page.waitForTimeout(300); await L.shot(page, 's2-testout-result');
    console.log('TESTOUT RESULT', await page.locator('main').innerText());
    await page.locator('a.btn.primary', { hasText: 'Train' }).click(); await page.waitForSelector('.problem .prompt');
    let chainFails = 0, chains = 0, inChain = false;
    const decide = (info, attempt) => {
      if (/Detour/.test(info.tag)) return 'right';
      if (/Fresh one/.test(info.tag)) { if (attempt === 1 && !inChain) { inChain = true; chains++; } return chains <= 1 ? 'wrong' : 'right'; }
      inChain = false;
      return info.n % 2 === 0 ? 'wrong' : 'right';
    };
    const trace = await L.sessionLoop(page, decide, 's2', { max: 45, shotOn: (t) => t.tries.some((x) => x.events.length) || /Fresh|Detour|Stretch/.test(t.tag) || t.solutionShown });
    await page.waitForTimeout(300); await L.shot(page, 's2-summary', true);
    const summary = await page.locator('main').innerText();
    await context.storageState({ path: path.join(__dirname, 's2-storage.json') });
    fs.writeFileSync(path.join(__dirname, 's2-trace.json'), JSON.stringify({ tt, trace, summary, errors: page.errors }, null, 1));
    console.log('SUMMARY\n' + summary + '\nERRORS', page.errors);
  } finally { await browser.close(); srv.kill(); }
})().catch((e) => { console.error(e); process.exit(1); });
