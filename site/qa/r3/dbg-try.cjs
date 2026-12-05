const L = require('./lib3.cjs');
(async () => {
  const PORT = 8854, BASE = `http://127.0.0.1:${PORT}/index.html`;
  const srv = await L.serve(PORT); const browser = await L.launch();
  for (let run = 0; run < 3; run++) {
  const { page, context } = await L.page3(browser);
  await page.goto(BASE + '#home'); await page.waitForSelector('.card.frontier');
  await L.startTrain(page);
  for (let i = 0; i < run; i++) { await L.answer(page, 'right'); await L.clickPrimary(page); }
  await L.waitAnswerReady(page);
  const p = await L.current(page);
  await L.doActions(page, L.wrongPlan(p.spec, p.value)); await L.pressCheck(page);
  const tb = await page.locator('.fb button.btn.primary', { hasText: 'Try again' }).boundingBox();
  await page.locator('.fb button.btn.primary', { hasText: 'Try again' }).dblclick(); await page.waitForTimeout(500);
  const t = await L.mainText(page);
  console.log(run, p.sub, 'TryAgain y', Math.round(tb.y), Math.round(tb.y+tb.height), '→', t.slice(0, 160), '| boxes', await page.locator('.answer-boxes .mi-box').count(), 'hist', JSON.stringify(await page.evaluate(async (s) => { const m = await import('/src/ui/ctx.js'); return [m.ctx.state.skills[s]?.hist, m.ctx.active.train?.cur?.tried, m.ctx.active.train?.served]; }, p.sub)));
  await L.shot(page, 's2-dbl-tryagain-' + run);
  await context.close();
  }
  await browser.close(); srv.kill();
})();
