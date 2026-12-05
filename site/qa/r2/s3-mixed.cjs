// Session 3: continue from s1's progress; ~80% right; reload mid-session right after a rescue is triggered.
const L = require('./lib.cjs'); const fs = require('fs'); const path = require('path');
(async () => {
  const PORT = 8821; const BASE = `http://127.0.0.1:${PORT}/index.html`;
  const srv = await L.serve(PORT); const browser = await L.launch();
  try {
    const { context, page } = await L.newPage(browser, 390, 660, path.join(__dirname, 's1-storage.json'));
    await page.goto(BASE + '#home'); await page.waitForSelector('.card.frontier');
    await page.locator('a.btn.primary.big').click(); await page.waitForSelector('.problem .prompt');
    const decide = (info) => (/Fresh one|Detour/.test(info.tag) ? 'right' : info.n % 5 === 2 ? 'wrong' : 'right');
    const t1 = await L.sessionLoop(page, decide, 's3a', { stopAfter: 8 });
    // now at problem #8 (after the rescue was triggered at #7). Reload.
    const before = await L.header(page);
    await L.shot(page, 's3-before-reload');
    await page.reload(); await page.waitForTimeout(1500);
    const after = await L.header(page); const afterText = await page.locator('main').innerText();
    await L.shot(page, 's3-after-reload');
    console.log('BEFORE RELOAD', before, '\nAFTER RELOAD', after, '\n', afterText.slice(0, 300));
    // home after reload: does it offer Continue?
    await page.goto(BASE + '#home'); await page.waitForSelector('.card.frontier');
    const homeText = await page.locator('main').innerText(); console.log('HOME AFTER RELOAD\n', homeText);
    await L.shot(page, 's3-home-after-reload');
    await page.locator('a.btn.primary.big').click(); await page.waitForSelector('.problem .prompt');
    const t2 = await L.sessionLoop(page, decide, 's3b', { max: 40, shotOn: (t) => t.tries.some((x) => x.events.length) });
    await page.waitForTimeout(300); await L.shot(page, 's3-summary', true);
    const summary = await page.locator('main').innerText();
    await context.storageState({ path: path.join(__dirname, 's3-storage.json') });
    fs.writeFileSync(path.join(__dirname, 's3-trace.json'), JSON.stringify({ t1, t2, before, after, afterText, homeText, summary, errors: page.errors }, null, 1));
    console.log('SUMMARY\n' + summary + '\nERRORS', page.errors);
  } finally { await browser.close(); srv.kill(); }
})().catch((e) => { console.error(e); process.exit(1); });
