// Round 2 fixes: checks each fixed UI finding in the browser (390×660 and 375×550). Screenshots: qa/shots-r2/fix-*.png
const L = require('./lib.cjs'); const fs = require('fs'); const path = require('path');
const out = []; const ok = (c, m) => { out.push((c ? 'PASS ' : 'FAIL ') + m); console.log((c ? 'PASS ' : 'FAIL ') + m); };
(async () => {
  const PORT = 8832; const BASE = `http://127.0.0.1:${PORT}/index.html`;
  const srv = await L.serve(PORT); const browser = await L.launch();
  try {
    // ---------- R2-1 placement walk, R2-19 no 404 ----------
    {
      const { page } = await L.newPage(browser, 390, 660);
      const e404 = []; page.on('response', (r) => { if (r.status() === 404) e404.push(r.url()); });
      await page.goto(BASE + '#home'); await page.evaluate(() => localStorage.clear()); await page.reload();
      await page.waitForSelector('.card.frontier');
      const home = await page.locator('main').innerText();
      ok(/Start with a quick placement/.test(home) && home.indexOf('placement') < home.indexOf('Next'), 'R2-1 fresh Home leads with "Start with a quick placement"');
      await L.shot(page, 'fix-r2-1-home-fresh');
      await page.locator('a.btn', { hasText: 'Start the placement' }).click(); await page.waitForSelector('h1');
      const pl = await page.locator('main').innerText();
      ok(/Know this already\? Test out of A1/.test(pl) && /Start here/.test(pl), 'R2-1 placement offers "Know this already? Test out of A1" / "Start here"');
      await L.shot(page, 'fix-r2-1-placement-A1');
      await page.locator('a.btn', { hasText: 'Test out of A1' }).click();
      const tt = await L.sessionLoop(page, () => 'right', 'fix-to', {});
      await page.waitForTimeout(300);
      const res = await page.locator('main').innerText();
      ok(/Passed/.test(res) && /Next: test out of A2/.test(res), 'R2-1 a passed placement test-out moves on to the next topic (A2)');
      await L.shot(page, 'fix-r2-1-testout-passed');
      await page.goto(BASE + '#home'); await page.waitForSelector('.card.frontier');
      ok(/Continue placement \(A2\)/.test(await page.locator('main').innerText()), 'R2-1 Home offers "Continue placement (A2)"');
      await page.goto(BASE + '#placement'); await page.waitForSelector('h1');
      await page.locator('a.btn', { hasText: /^Start here/ }).click(); await page.waitForSelector('.problem .prompt');
      ok(/1 of 20/.test(await page.locator('.hdr').innerText()), 'R2-1 "Start here" starts Train (1 of 20)');
      await page.goto(BASE + '#home'); await page.waitForSelector('.card.frontier');
      ok(!/placement/i.test(await page.locator('main').innerText()), 'R2-1 once training starts, Home no longer offers the placement');
      ok(!e404.length, `R2-19 no 404s (${e404.join(', ')})`);
    }
    // ---------- R2-11 "Not now", coasting topic offer (R2-1), R2-13 ----------
    {
      const { page } = await L.newPage(browser, 390, 660);
      await page.goto(BASE + '#home'); await page.evaluate(() => { localStorage.clear(); localStorage.setItem('mathPractice.placement.v1', '{"done":true}'); }); await page.reload();
      await page.waitForSelector('.card.frontier');
      await page.locator('a.btn.big', { hasText: /^Train$/ }).click(); await page.waitForSelector('.problem .prompt');
      let offered = false, n = 0;
      while (!offered && n++ < 20) {
        await L.waitAnswerReady(page); await L.answer(page, 'right');
        offered = await page.locator('.fb button', { hasText: 'Not now' }).count() > 0;
        if (!offered) await L.clickPrimary(page);
      }
      ok(offered, `R2-11 the jump-test offer card has "Not now" (after ${n} problems)`);
      const offer = await page.locator('.fb a.btn', { hasText: /Test out of all of A1/ }).count();
      ok(offer > 0, 'R2-1 coasting on A1\'s first sub-skills offers "Test out of all of A1 instead"');
      await L.shot(page, 'fix-r2-11-offer');
      await page.locator('.fb button', { hasText: 'Not now' }).click();
      ok(await page.locator('.fb', { hasText: 'Jump test skipped' }).count() > 0, 'R2-11 "Not now" confirms the skip');
      const pend = await page.evaluate(async () => { const m = await import('/src/ui/ctx.js'); return m.ctx.state.pending.jump; });
      ok(!pend, 'R2-11 the pending jump test is cleared in the saved state');
      await L.clickPrimary(page); await L.waitAnswerReady(page);
      ok(!/Jump test/.test(await page.locator('main').innerText()), 'R2-11 the next problem is not a jump test');
    }
    // ---------- R2-4 / R2-16 / R2-15 long answers on small screens ----------
    for (const [W, H] of [[390, 660], [375, 550]]) {
      const { page } = await L.newPage(browser, W, H);
      for (const [sub, lv] of [['A7.number-line', 3], ['A4.order', 4], ['A6.share', 3], ['A2.list-factors', 4], ['A3.add-mixed', 3], ['A2.prime-factorise', 3]]) {
        await page.goto(BASE + `#practice?sub=${sub}&level=${lv}`); await L.waitAnswerReady(page); await page.waitForTimeout(400);
        const p = await L.current(page);
        if (p.spec.type === 'list' && (!p.spec.n && p.spec.count !== 'shown' || !p.spec.n)) { // "+ add another" lists: add boxes for every item
          for (let i = 1; i < p.value.length; i++) await page.locator('.answer-boxes .mi-add').click();
        }
        await page.waitForTimeout(200);
        const g = await page.evaluate(() => {
          const pad = document.querySelector('.mi-pad:not([hidden])'); const padTop = pad ? pad.getBoundingClientRect().top : innerHeight;
          const pr = document.querySelector('.problem .prompt').getBoundingClientRect();
          const sum = document.querySelector('.qsum'); const sr = sum && !sum.hidden ? sum.getBoundingClientRect() : null;
          const boxes = [...document.querySelectorAll('.answer-boxes .mi-box')].map((b) => b.getBoundingClientRect());
          const small = [...document.querySelectorAll('.mi-root button, .mi-box, .mi-skey, .mi-key')].filter((b) => b.offsetParent && (b.getBoundingClientRect().height < 47.5 || b.getBoundingClientRect().width < 47.5)).map((b) => (b.dataset.k || b.className).slice(0, 20));
          return { padTop, promptVisible: pr.top >= 0 && pr.bottom <= padTop, sumVisible: !!sr && sr.top >= 0 && sr.bottom <= padTop, boxes: boxes.length, rows: new Set(boxes.map((b) => Math.round(b.top))).size, boxesShown: boxes.filter((b) => b.top >= 0 && b.bottom <= padTop).length, small: [...new Set(small)] };
        });
        ok(g.promptVisible || g.sumVisible, `R2-4 ${W}x${H} ${sub} L${lv}: question in view (${g.promptVisible ? 'prompt' : 'summary row'}), ${g.boxes} boxes in ${g.rows} row(s)`);
        ok(g.boxesShown === g.boxes || g.boxesShown >= 3, `R2-4 ${W}x${H} ${sub} L${lv}: boxes above the keypad with the question (${g.boxesShown} of ${g.boxes}; the rest scroll into view when tapped)`);
        ok(!g.small.length, `R2-15 ${W}x${H} ${sub} L${lv}: every key and box ≥ 48 px ${g.small.join(' ')}`);
        await L.shot(page, `fix-r2-4-${W}-${sub}-L${lv}`);
        // R2-16: tapping each box doesn't move the page when the boxes are in view
        if (g.sumVisible) { // tap to read it all
          await page.locator('.qsum').click({ force: true });
          ok(await page.locator('.qsum.open').count() > 0, `R2-4 ${W}x${H} ${sub}: the summary row expands on tap`);
          await L.shot(page, `fix-r2-4-${W}-${sub}-L${lv}-expanded`);
          await page.locator('.qsum').click({ force: true });
        }
        // R2-16: tapping a box that is already fully above the keypad never moves the page; every tapped box ends up in view
        const nb = await page.locator('.answer-boxes .mi-box').count(); const jumps = []; const hidden = [];
        for (let i = 0; i < nb; i++) {
          const pre = await page.evaluate((i) => { const b = document.querySelectorAll('.answer-boxes .mi-box')[i].getBoundingClientRect(); const pad = document.querySelector('.mi-pad:not([hidden])'); const pt = pad ? pad.getBoundingClientRect().top : innerHeight; const sc = document.querySelectorAll('.answer-boxes .mi-box')[i].closest('.mi-items'); const cr = sc && sc.scrollHeight > sc.clientHeight + 1 ? sc.getBoundingClientRect() : { top: 0, bottom: 1e9 }; return { y: Math.round(b.top), inView: b.top >= Math.max(0, cr.top) && b.bottom <= Math.min(pt, cr.bottom) }; }, i);
          if (!pre.inView) await page.evaluate((i) => document.querySelectorAll('.answer-boxes .mi-box')[i].scrollIntoView({ block: 'center' }), i);
          const y0 = await page.evaluate((i) => Math.round(document.querySelectorAll('.answer-boxes .mi-box')[i].getBoundingClientRect().top), i);
          await page.locator('.answer-boxes .mi-box').nth(i).click();
          const post = await page.evaluate((i) => { const b = document.querySelectorAll('.answer-boxes .mi-box')[i].getBoundingClientRect(); const pad = document.querySelector('.mi-pad:not([hidden])'); const pt = pad ? pad.getBoundingClientRect().top : innerHeight; return { y: Math.round(b.top), inView: b.top >= 0 && b.bottom <= pt + 1 }; }, i);
          if (pre.inView && post.y !== y0) jumps.push(`box ${i + 1}: ${y0}→${post.y}`);
          if (!post.inView) hidden.push(i + 1);
        }
        ok(!jumps.length, `R2-16 ${W}x${H} ${sub}: tapping a box already in view never moves it under the finger (${nb} boxes) ${jumps.join('; ')}`);
        ok(!hidden.length, `R2-4 ${W}x${H} ${sub}: the active box is above the keypad after each tap ${hidden.join(',')}`);
      }
    }
    // ---------- R2-8 / R2-9 feedback card ----------
    for (const [W, H] of [[390, 660], [375, 550]]) {
      const { page } = await L.newPage(browser, W, H);
      for (const [sub, lv] of [['A6.share', 2], ['A10.dec-to-bin', 3], ['A7.number-line', 3]]) {
        await page.goto(BASE + `#practice?sub=${sub}&level=${lv}`); await L.waitAnswerReady(page);
        await L.answer(page, 'wrong'); await L.clickPrimary(page); await L.answer(page, 'wrong', { clearFirst: true }); await page.waitForTimeout(500);
        const f = await page.evaluate(() => {
          const c = document.querySelector('.fb'); if (!c) return null;
          const sol = c.querySelector('.solution'); const next = [...c.querySelectorAll('button')].find((b) => /Next/.test(b.textContent));
          const side = c.querySelector('.side');
          return { solTop: sol ? Math.round(sol.getBoundingClientRect().top) : null, nextTop: Math.round(next.getBoundingClientRect().top), cardTop: Math.round(c.getBoundingClientRect().top),
            stacked: side ? getComputedStyle(side).flexDirection === 'column' : null, overflow: [...document.querySelectorAll('.side > div')].some((d) => d.scrollWidth > d.clientWidth + 1), focus: document.activeElement?.textContent };
        });
        if (!f) { ok(false, `R2-9 ${W}x${H} ${sub}: no final card`); continue; }
        ok(f.solTop !== null && f.solTop < f.nextTop, `R2-9 ${W}x${H} ${sub}: worked solution (${f.solTop}) comes before Next (${f.nextTop})`);
        ok(f.cardTop >= 0 && f.cardTop < H * 0.5, `R2-9 ${W}x${H} ${sub}: card top in view (${f.cardTop}); focus on "${(f.focus || '').trim()}"`);
        ok(f.stacked && !f.overflow, `R2-8 ${W}x${H} ${sub}: You/Answer stacked, nothing clipped`);
        await L.shot(page, `fix-r2-8-${W}-${sub}-wrong`, true);
      }
    }
  } finally { await browser.close(); srv.kill(); fs.writeFileSync(path.join(__dirname, 'fix-verify.txt'), out.join('\n') + '\n'); }
  const f = out.filter((x) => x.startsWith('FAIL')).length; console.log(f ? `${f} FAILED` : 'ALL ROUND-2 FIX CHECKS PASS'); process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
