const L = require('./lib.cjs');
(async () => {
  const PORT = 8826; const BASE = `http://127.0.0.1:${PORT}/index.html`;
  const srv = await L.serve(PORT); const browser = await L.launch();
  try {
    const { page } = await L.newPage(browser, 390, 660);
    await page.goto(`${BASE}#practice?sub=A2.list-factors&level=4`); await page.reload(); await L.waitAnswerReady(page);
    const p = await L.current(page); console.log(p.value);
    const acts = L.plan(p.spec, p.value);
    const snap = () => page.evaluate(() => [...document.querySelectorAll('.answer-boxes .mi-box')].map((b) => b.textContent + (b.classList.contains('mi-active') ? '*' : '')).join('|') + ` sy=${Math.round(scrollY)}`);
    for (const a of acts) { await L.doActions(page, [a]); console.log(JSON.stringify(a), await snap()); }
    await L.shot(page, 's6c-listfactors-typed');
  } finally { await browser.close(); srv.kill(); }
})();
