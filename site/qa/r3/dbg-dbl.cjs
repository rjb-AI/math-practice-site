const L = require('./lib3.cjs');
(async () => {
  const PORT = 8853, BASE = `http://127.0.0.1:${PORT}/index.html`;
  const srv = await L.serve(PORT); const browser = await L.launch();
  const { page } = await L.page3(browser);
  await page.goto(BASE + '#home'); await page.waitForSelector('.card.frontier');
  await L.startTrain(page);
  for (let k = 0; k < 3; k++) {
    await L.waitAnswerReady(page);
    const p = await L.current(page);
    console.log('before', (await L.header(page)).hdr);
    await L.doActions(page, L.plan(p.spec, p.value));
    await page.locator('.mi-pad:not([hidden]) button[data-k="Check"]').first().dblclick();
    await page.waitForSelector('.fb .verdict'); await page.waitForTimeout(300);
    console.log('after check', (await page.locator('.fb').innerText()).replace(/\s+/g,' '), 'hash', await page.evaluate(()=>location.hash));
    await L.shot(page, 'dbg-dbl-'+k+'-a');
    await page.locator('.fb button.btn.primary').first().dblclick(); await page.waitForTimeout(800);
    console.log('after next', (await L.mainText(page)).slice(0,200), 'hash', await page.evaluate(()=>location.hash));
    await L.shot(page, 'dbg-dbl-'+k+'-b');
  }
  console.log(page.errors);
  await browser.close(); srv.kill();
})();
