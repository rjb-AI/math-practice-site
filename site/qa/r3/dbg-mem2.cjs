const L = require('./lib3.cjs');
(async () => {
  const PORT = 8857, BASE = `http://127.0.0.1:${PORT}/index.html`;
  const srv = await L.serve(PORT); const browser = await L.launch();
  const { page, context } = await L.page3(browser);
  const cdp = await context.newCDPSession(page); await cdp.send('Performance.enable');
  const m = async () => { await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(200); await cdp.send('HeapProfiler.collectGarbage'); const { metrics } = await cdp.send('Performance.getMetrics'); const g = (n) => metrics.find((x) => x.name === n)?.value; return { heapMB: +(g('JSHeapUsedSize') / 1048576).toFixed(2), nodes: g('Nodes'), listeners: g('JSEventListeners') }; };
  await page.goto(BASE + '#practice?sub=A1.add&level=2'); await L.waitAnswerReady(page);
  console.log('start', JSON.stringify(await m()));
  for (let r = 1; r <= 4; r++) {
    await page.evaluate(async () => {
      const c = (await import('/src/ui/ctx.js')).ctx; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      for (let i = 0; i < 20; i++) {
        for (let k = 0; k < 50 && !(document.querySelector('.mi-pad:not([hidden]) button[data-k="Check"]') && c.active.practice?.cur?.problem); k++) await wait(20);
        const v = String(c.active.practice.cur.problem.answer.value);
        document.querySelector('.answer-boxes .mi-box').click();
        for (const ch of v) document.querySelector(`.mi-pad:not([hidden]) button[data-k="${ch === '-' ? '−' : ch}"]`).click();
        document.querySelector('.mi-pad:not([hidden]) button[data-k="Check"]').click();
        for (let k = 0; k < 50 && !document.querySelector('.fb button.btn.primary'); k++) await wait(20);
        document.querySelector('.fb button.btn.primary').click();
        await wait(60);
      }
    });
    console.log('after', r * 20, JSON.stringify(await m()), await page.evaluate(() => document.querySelector('.hdr').textContent));
  }
  await browser.close(); srv.kill();
})();
