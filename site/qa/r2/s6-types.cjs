// Problem screens for many answer types at 390x660 and 375x550: before answering (keypad up) and after two wrong tries.
const L = require('./lib.cjs'); const fs = require('fs'); const path = require('path');
const T = [['A3.add-mixed', 3], ['A3.order', 2], ['A6.share', 2], ['A8.standard-form', 3], ['A10.dec-to-bin', 3], ['A4.frac-to-recurring', 3], ['A2.prime-factorise', 3],
  ['A2.divisibility', 3], ['A9.eng-notation', 3], ['A7.number-line', 3], ['A2.list-factors', 4], ['A9.unit-analysis', 4], ['A8.bounds', 3], ['A5.repeated-change', 4], ['A1.long-div', 3], ['A8.tolerance', 2], ['A9.time', 3], ['A6.simplify-ratio', 4]];
(async () => {
  const PORT = 8824; const BASE = `http://127.0.0.1:${PORT}/index.html`;
  const srv = await L.serve(PORT); const browser = await L.launch();
  const out = [];
  try {
    for (const [W, H] of [[390, 660], [375, 550]]) {
      const { context, page } = await L.newPage(browser, W, H);
      const r404 = []; page.on('response', (r) => { if (r.status() >= 400) r404.push(r.status() + ' ' + r.url()); });
      for (const [sub, lv] of T) {
        await page.goto(`${BASE}#practice?sub=${sub}&level=${lv}`); await page.reload();
        try {
          await L.waitAnswerReady(page); await page.waitForTimeout(250);
          const geo = await page.evaluate(() => {
            const pad = document.querySelector('.mi-pad:not([hidden])'); const prompt = document.querySelector('.problem .prompt');
            const boxes = [...document.querySelectorAll('.answer-boxes .mi-box, .answer-boxes .mi-choice, .answer-boxes .mi-toggle, .answer-boxes .mi-add')];
            const padTop = pad ? pad.getBoundingClientRect().top : innerHeight;
            const pr = prompt.getBoundingClientRect();
            const hidden = boxes.filter((b) => { const r = b.getBoundingClientRect(); return r.bottom > padTop + 1 || r.top < 0; }).length;
            const small = boxes.filter((b) => { const r = b.getBoundingClientRect(); return r.height < 47.5 || r.width < 44; }).map((b) => `${b.className} ${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)}`);
            const labels = [...document.querySelectorAll('.answer-boxes label, .answer-boxes .mi-label, .answer-boxes .mi-text')].map((e) => e.textContent.trim()).filter(Boolean).slice(0, 6);
            return { padTop: Math.round(padTop), promptTop: Math.round(pr.top), promptBottom: Math.round(pr.bottom), promptVisible: pr.bottom > 0 && pr.top < padTop, boxes: boxes.length, boxesHidden: hidden, small: [...new Set(small)], labels, scrollY: Math.round(scrollY), hscroll: document.documentElement.scrollWidth > innerWidth + 1, answerArea: document.querySelector('.answer-boxes')?.innerText.replace(/\s+/g, ' ').slice(0, 120) };
          });
          await L.shot(page, `s6-${W}-${sub}-L${lv}-ask`);
          const r1 = await L.answer(page, 'wrong'); await L.clickPrimary(page); const r2 = await L.answer(page, 'wrong');
          await page.waitForTimeout(400);
          const fbGeo = await page.evaluate(() => { const c = document.querySelector('.fb'); const b = c.querySelector('button'); const s = c.querySelector('.solution'); return { cardTop: Math.round(c.getBoundingClientRect().top), btnBottom: Math.round(b.getBoundingClientRect().bottom), solTop: s ? Math.round(s.getBoundingClientRect().top) : null, solOverflow: s ? s.scrollWidth > s.clientWidth + 1 : null, sideOverflow: [...document.querySelectorAll('.side > div')].some((d) => d.scrollWidth > d.clientWidth + 1), focus: document.activeElement?.textContent?.trim().slice(0, 20) }; });
          await L.shot(page, `s6-${W}-${sub}-L${lv}-wrong`, true);
          const rec = { W, sub, lv, prompt: r1.prompt, value: r1.value, geo, fbGeo, v1: r1.verdict, v2: r2.verdict, tokens: r1.tokens, notes: r2.notes };
          out.push(rec); console.log(JSON.stringify(rec));
        } catch (e) { console.log('ERR', W, sub, lv, e.message.split('\n')[0]); await L.shot(page, `s6-${W}-${sub}-L${lv}-err`); }
      }
      console.log('4xx', [...new Set(r404)], 'errors', page.errors.filter((e) => !/404/.test(e)));
      await context.close();
    }
  } finally { await browser.close(); srv.kill(); fs.writeFileSync(path.join(__dirname, 's6-out.json'), JSON.stringify(out, null, 1)); }
})().catch((e) => { console.error(e); process.exit(1); });
