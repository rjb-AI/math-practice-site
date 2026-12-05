// Free practice, fluency sprint, full problem with a wrong step -> drill -> back, settings export/reset/import.
const L = require('./lib.cjs'); const fs = require('fs'); const path = require('path');
(async () => {
  const PORT = 8821; const BASE = `http://127.0.0.1:${PORT}/index.html`;
  const srv = await L.serve(PORT); const browser = await L.launch();
  const out = {};
  const log = (...a) => console.log(...a);
  try {
    const { context, page } = await L.newPage(browser, 390, 660, path.join(__dirname, 's3-storage.json'));
    await page.goto(BASE + '#home'); await page.waitForSelector('.card.frontier');
    const stateBefore = await page.evaluate(() => localStorage.getItem(Object.keys(localStorage).find((k) => k !== '__qa_off')));
    // ---- free practice from Topics
    await page.locator('a.btn', { hasText: 'Topics' }).click(); await page.waitForSelector('details.topic');
    await page.locator('#topic-A3 > summary').click(); await page.waitForTimeout(300);
    await page.locator('#topic-A3 .subrow', { hasText: 'Add or subtract mixed' }).locator('a.btn.small').click();
    await L.waitAnswerReady(page); await L.shot(page, 's5-practice-keypad');
    out.practiceLayout = await L.layout(page, 'practice-keypad'); log('practice layout', JSON.stringify(out.practiceLayout));
    log('practice header', await L.header(page));
    const pr = await L.sessionLoop(page, (i, a) => (i.n === 1 ? 'wrong' : 'right'), 's5-practice', { stopAfter: 3, shotOn: (t) => t.n === 1 });
    // level chip L4
    await page.locator('.chips .chip', { hasText: 'L4' }).click(); await L.waitAnswerReady(page); await L.shot(page, 's5-practice-L4');
    log('after chip', await L.header(page));
    const stateAfter = await page.evaluate(() => localStorage.getItem(Object.keys(localStorage).find((k) => k !== '__qa_off')));
    out.practiceChangedState = stateBefore !== stateAfter; log('practice changed state?', out.practiceChangedState);
    // ---- sprint
    await page.goto(BASE + '#sprint'); await page.waitForSelector('main h1');
    await L.shot(page, 's5-sprint-list'); out.sprintList = await page.locator('main').innerText(); log('SPRINT LIST', out.sprintList.replace(/\n+/g, ' | '));
    await page.locator('a.row').first().click(); await L.waitAnswerReady(page); await L.shot(page, 's5-sprint-running');
    let k = 0; const t0 = Date.now();
    while (Date.now() - t0 < 75000) {
      if (await page.evaluate(() => /Sprint done/.test(document.querySelector('main h1')?.textContent || ''))) break;
      try {
        await L.waitAnswerReady(page);
        const r = await L.answer(page, k % 6 === 5 ? 'wrong' : 'right'); k++;
        if (k === 6) await L.shot(page, 's5-sprint-wrong');
        if (await page.locator('.fb button.btn.primary').count()) await page.locator('.fb button.btn.primary').first().click();
      } catch (e) { if (await page.evaluate(() => /Sprint done/.test(document.querySelector('main h1')?.textContent || ''))) break; log('sprint err', e.message.split('\n')[0]); await page.waitForTimeout(500); }
    }
    await page.waitForSelector('text=Sprint done', { timeout: 20000 }).catch(() => {});
    await L.shot(page, 's5-sprint-done'); out.sprintDone = await page.locator('main').innerText(); log('SPRINT DONE after', k, 'answers:', out.sprintDone.replace(/\n+/g, ' | '));
    // ---- full problem
    await page.goto(BASE + '#full?list=1'); await page.waitForSelector('main h1'); await L.shot(page, 's5-full-list');
    out.fullList = await page.locator('main').innerText(); log('FULL LIST', out.fullList.replace(/\n+/g, ' | ').slice(0, 600));
    await page.goto(BASE + '#full?fp=A3.fp-add-mixed&new=1'); await L.waitAnswerReady(page); await L.shot(page, 's5-full-step1');
    out.fullLayout = await L.layout(page, 'full-step1'); log('full layout', JSON.stringify(out.fullLayout));
    const s1 = await L.answer(page, 'wrong'); await L.clickPrimary(page); const s1b = await L.answer(page, 'wrong');
    log('step1', s1.verdict, s1b.verdict, s1b.events); await L.shot(page, 's5-full-step1-wrong');
    const drill = page.locator('.fb a.btn', { hasText: 'Drill this step' }); log('drill btn', await drill.count(), await drill.textContent().catch(() => ''));
    await drill.click(); await L.waitAnswerReady(page); await L.shot(page, 's5-full-drill'); log('drill header', await L.header(page));
    const dr = await L.sessionLoop(page, () => 'right', 's5-drill', { stopAfter: 2 });
    await page.locator('a.btn.primary', { hasText: 'Back to your problem' }).click(); await page.waitForTimeout(500);
    await L.shot(page, 's5-full-back'); out.fullBack = await page.locator('main').innerText(); log('BACK', out.fullBack.replace(/\n+/g, ' | ').slice(0, 400));
    // after "back": the step-1 card was answered; press Next step if present
    if (await page.locator('.fb button.btn.primary').count()) await page.locator('.fb button.btn.primary').first().click();
    for (let i = 0; i < 6; i++) {
      if (!(await page.locator('.step-prompt').count())) break;
      await L.waitAnswerReady(page); const r = await L.answer(page, 'right'); log('step', i + 2, r.verdict);
      await page.locator('.fb button.btn.primary').first().click(); await page.waitForTimeout(300);
    }
    await L.shot(page, 's5-full-done', true); out.fullDone = await page.locator('main').innerText(); log('FULL DONE', out.fullDone.replace(/\n+/g, ' | '));
    // ---- settings
    await page.goto(BASE + '#settings'); await page.waitForSelector('textarea.io'); await L.shot(page, 's5-settings', true);
    out.settingsLayout = await L.layout(page, 'settings'); log('settings layout', JSON.stringify(out.settingsLayout));
    const exportText = await page.locator('textarea.io').first().inputValue(); log('export length', exportText.length);
    await page.locator('button.btn.primary', { hasText: 'Copy export' }).click(); await page.waitForTimeout(300); log('copy msg', await page.locator('#set-export .inline-msg').textContent());
    await page.locator('button.btn.danger', { hasText: 'Erase all progress' }).click(); await L.shot(page, 's5-reset-confirm');
    await page.locator('button.btn.danger', { hasText: 'Yes, erase' }).click();
    await page.goto(BASE + '#home'); await page.waitForSelector('.card.frontier'); out.homeAfterReset = await page.locator('main').innerText(); log('HOME AFTER RESET', out.homeAfterReset.replace(/\n+/g, ' | '));
    await page.goto(BASE + '#settings'); await page.waitForSelector('textarea.io');
    await page.locator('textarea.io').nth(1).fill('not json'); await page.locator('button.btn.primary', { hasText: 'Import' }).click(); log('bad import msg', await page.locator('#set-import .inline-msg').textContent());
    await page.locator('textarea.io').nth(1).fill(exportText); await page.locator('button.btn.primary', { hasText: 'Import' }).click(); log('import msg', await page.locator('#set-import .inline-msg').textContent());
    await L.shot(page, 's5-import-done');
    await page.goto(BASE + '#home'); await page.waitForSelector('.card.frontier'); out.homeAfterImport = await page.locator('main').innerText(); log('HOME AFTER IMPORT', out.homeAfterImport.replace(/\n+/g, ' | '));
    await page.reload(); await page.waitForSelector('.card.frontier'); log('HOME AFTER IMPORT+RELOAD', (await page.locator('main').innerText()).replace(/\n+/g, ' | '));
    out.errors = page.errors; log('ERRORS', page.errors);
  } finally { await browser.close(); srv.kill(); fs.writeFileSync(path.join(__dirname, 's5-out.json'), JSON.stringify(out, null, 1)); }
})().catch((e) => { console.error(e); process.exit(1); });
