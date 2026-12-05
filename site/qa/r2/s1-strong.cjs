// Session 1: fresh learner answers everything right. Then summary, home.
const L = require('./lib.cjs'); const fs = require('fs'); const path = require('path');
(async () => {
  const PORT = 8821; const BASE = `http://127.0.0.1:${PORT}/index.html`;
  const srv = await L.serve(PORT); const browser = await L.launch();
  try {
    const { context, page } = await L.newPage(browser, 390, 660);
    await page.goto(BASE + '#home'); await page.evaluate(() => localStorage.clear()); await page.reload();
    await page.waitForSelector('.card.frontier');
    await L.shot(page, 's1-home-fresh'); console.log('home layout', JSON.stringify(await L.layout(page, 'home')));
    await page.locator('a.btn.big', { hasText: /^Train$/ }).click(); // round 2 fix: Home now leads with the placement card
    const trace = await L.sessionLoop(page, () => 'right', 's1', { shotOn: (t) => t.tries.some((x) => x.events.length) || /Stretch|Jump/.test(t.tag) });
    await page.waitForTimeout(500); await L.shot(page, 's1-summary', true);
    const summary = await page.locator('main').innerText();
    await page.goto(BASE + '#home'); await page.waitForSelector('.card.frontier'); await L.shot(page, 's1-home-after');
    const home = await page.locator('main').innerText();
    const state = await page.evaluate(() => localStorage);
    await context.storageState({ path: path.join(__dirname, 's1-storage.json') });
    fs.writeFileSync(path.join(__dirname, 's1-trace.json'), JSON.stringify({ trace, summary, home, errors: page.errors }, null, 1));
    console.log('SUMMARY\n' + summary + '\nHOME\n' + home + '\nERRORS', page.errors);
  } finally { await browser.close(); srv.kill(); }
})().catch((e) => { console.error(e); process.exit(1); });
