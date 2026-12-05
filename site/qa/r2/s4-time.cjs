// Clock travel from s3's progress: +1 day, +2 days (Monday), +10 days. Home, session plan, and play the +1/+10 day sessions.
const L = require('./lib.cjs'); const fs = require('fs'); const path = require('path');
const DAY = 86400000;
(async () => {
  const PORT = 8821; const BASE = `http://127.0.0.1:${PORT}/index.html`;
  const srv = await L.serve(PORT); const browser = await L.launch();
  const out = {};
  try {
    for (const [label, days, play] of [['d1', 1, true], ['d2-monday', 2, false], ['d10', 10, true]]) {
      const { context, page } = await L.newPage(browser, 390, 660, path.join(__dirname, 's3-storage.json'));
      await page.goto(BASE + '#home'); await page.evaluate((o) => localStorage.setItem('__qa_off', String(o)), days * DAY + 3 * 3600000); await page.reload();
      await page.waitForSelector('.card.frontier');
      const now = await page.evaluate(() => new Date().toString());
      const home = await page.locator('main').innerText();
      await L.shot(page, `s4-${label}-home`);
      const st = await page.evaluate(async () => { const m = await import('/src/ui/ctx.js'); const E = m.ctx.engine; const now = Date.now();
        return { due: E.dueReviews(m.ctx.state, now), weekly: E.weekly(m.ctx.state, now), front: E.frontier(m.ctx.state, m.ctx.catalog).slice(0, 4), skills: Object.fromEntries(Object.entries(m.ctx.state.skills).map(([k, v]) => [k, { m: v.mastered, review: v.review }])) }; });
      await page.locator('a.btn.primary.big').click(); await page.waitForSelector('.problem .prompt');
      const plan = await page.evaluate(async () => { const m = await import('/src/ui/ctx.js'); return m.ctx.active.train.items.map((x) => `${x.subskill}@L${x.level}:${x.kind}`); });
      console.log(`\n== ${label} now=${now}\nHOME: ${home.replace(/\n+/g, ' | ')}\nSTATE: ${JSON.stringify(st)}\nPLAN: ${plan.join(', ')}`);
      let trace = null;
      if (play) trace = await L.sessionLoop(page, () => 'right', `s4-${label}`, { max: 40, shotOn: (t) => /Review/.test(t.tag) && t.n < 6 });
      if (play) { await page.waitForTimeout(300); out[label + 'summary'] = await page.locator('main').innerText(); console.log(out[label + 'summary']); }
      out[label] = { now, home, st, plan, trace, errors: page.errors };
      await context.close();
    }
  } finally { await browser.close(); srv.kill(); fs.writeFileSync(path.join(__dirname, 's4-trace.json'), JSON.stringify(out, null, 1)); }
})().catch((e) => { console.error(e); process.exit(1); });
