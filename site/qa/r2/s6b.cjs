const L = require('./lib.cjs');
(async () => {
  const PORT = 8825; const BASE = `http://127.0.0.1:${PORT}/index.html`;
  const srv = await L.serve(PORT); const browser = await L.launch();
  try {
    const { page } = await L.newPage(browser, 390, 660);
    for (const [sub, lv] of [['A8.standard-form', 3], ['A8.tolerance', 2], ['A2.divisibility', 3], ['A2.list-factors', 4]]) {
      for (const how of ['right', 'wrong']) {
        await page.goto(`${BASE}#practice?sub=${sub}&level=${lv}`); await page.reload();
        try {
          await L.waitAnswerReady(page);
          const p = await L.current(page);
          const r = await Promise.race([L.answer(page, how), new Promise((_, j) => setTimeout(() => j(new Error('timeout')), 20000))]);
          console.log(sub, how, JSON.stringify(p.value), JSON.stringify(p.spec).slice(0, 200), '->', r.tokens, '|', r.verdict, r.notes);
          await L.shot(page, `s6b-${sub}-${how}`);
        } catch (e) { console.log('ERR', sub, how, e.message.split('\n')[0]); await L.shot(page, `s6b-${sub}-${how}-err`); }
      }
    }
  } finally { await browser.close(); srv.kill(); }
})();
