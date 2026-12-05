// Round 3 · robustness: offline mid-session, slow network, double taps, back/forward + hash changes,
// landscape 844×390, 200% zoom / text size.   node qa/r3/s2-robust.cjs [part...]  → qa/r3/s2-out.json
const L = require('./lib3.cjs');
const fs = require('fs'); const path = require('path');
const KEY = 'math-practice.engine.v1';
const parts = process.argv.slice(2);
const want = (p) => !parts.length || parts.includes(p);
const histCount = (page) => page.evaluate(async () => { const m = await import('/src/ui/ctx.js'); return Object.values(m.ctx.state.skills).reduce((n, s) => n + Object.values(s.hist || {}).reduce((a, b) => a + b.length, 0), 0); });
const hdr = async (page) => (await L.header(page)).hdr || '';
const geo = (page) => page.evaluate(() => {
  const r = (sel) => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height) }; };
  const pad = [...document.querySelectorAll('.mi-pad, .mi-bar')].find((e) => !e.hidden && getComputedStyle(e).display !== 'none');
  const pb = pad ? pad.getBoundingClientRect() : null;
  // round-3 fix: in landscape the keypad sits beside the question column (R3-3); only a keypad over that column hides it
  const col = document.querySelector('.answer-boxes')?.getBoundingClientRect();
  const over = pb && col && pb.left < col.right - 1 && pb.right > col.left + 1;
  return { vh: innerHeight, vw: innerWidth, keypad: pb ? (over ? Math.round(pb.height) : 0) : 0, keypadH: pb ? Math.round(pb.height) : 0, keypadLeft: pb ? Math.round(pb.left) : null, prompt: r('.problem .prompt'), boxes: r('.answer-boxes'), hscroll: document.documentElement.scrollWidth > innerWidth + 1, docH: document.documentElement.scrollHeight, scrollY: Math.round(scrollY) };
});

(async () => {
  const PORT = 8852, BASE = `http://127.0.0.1:${PORT}/index.html`;
  const srv = await L.serve(PORT); const browser = await L.launch();
  const sim = fs.readFileSync(path.join(L.SITE, 'qa/r3/sim60-state.json'), 'utf8');
  try {
    // ---------- offline after first load ----------
    if (want('offline')) {
      const { page, context } = await L.page3(browser);
      await page.goto(BASE + '#home'); await page.waitForSelector('.card.frontier');
      await L.startTrain(page);
      for (let i = 0; i < 2; i++) { await L.answer(page, 'right'); await L.clickPrimary(page); }
      await context.setOffline(true); await context.route('**/*', (r) => r.abort('internetdisconnected'));
      const rs = [];
      for (let i = 0; i < 4; i++) { const r = await L.answer(page, 'right'); rs.push(r.verdict); await L.clickPrimary(page); }
      L.log('offline', 'Train on a loaded topic keeps working offline', rs.every((v) => /Correct/.test(v)), rs.join(' | '));
      await page.goto(BASE + '#practice?sub=A5.percent-of'); await page.waitForTimeout(1500);
      const t1 = await L.mainText(page); await L.shot(page, 's2-offline-practice-A5');
      L.log('offline', 'a topic not yet loaded (A5) → clear message', /Couldn’t|offline|connection/i.test(t1), t1.slice(0, 200));
      for (const r of ['topics', 'settings', 'sprint', 'full?list=1', 'home']) { await page.goto(BASE + '#' + r); await page.waitForTimeout(600); const t = await L.mainText(page); L.log('offline', `#${r} renders offline`, !/went wrong/.test(t), t.slice(0, 110)); if (r === 'full?list=1') await L.shot(page, 's2-offline-full-list'); }
      // back online: does A5 load now?
      await context.unroute('**/*'); await context.setOffline(false);
      await page.goto(BASE + '#practice?sub=A5.reverse'); await page.waitForTimeout(1500);
      const t2 = await L.mainText(page); await L.shot(page, 's2-online-again-practice-A5');
      L.log('offline', 'back online: A5 loads without a reload', /\?|Work out|Find/.test(t2) && !/Couldn’t/.test(t2), t2.slice(0, 160));
      await page.goto(BASE + '#home'); await page.waitForSelector('.card.frontier');
      L.log('offline', 'back online: placement / topics list still shows A5', null, (await L.mainText(page)).slice(0, 120));
      // offline reload
      await context.setOffline(true);
      await page.reload().catch((e) => L.log('offline', 'reload offline', null, e.message.split('\n')[0]));
      await page.waitForTimeout(800); await L.shot(page, 's2-offline-reload');
      L.log('offline', 'reload while offline shows the app', /Math practice/.test(await page.evaluate(() => document.body.innerText).catch(() => '')), (await page.evaluate(() => document.body.innerText.slice(0, 120)).catch(() => '')));
      L.log('offline', 'page errors', null, page.errors.filter((e) => !/ERR_INTERNET|Failed to load resource/.test(e)).slice(0, 6));
      await context.close();
    }
    // ---------- offline mid-session with a learner whose session crosses topics ----------
    if (want('offline2')) {
      const { page, context } = await L.page3(browser);
      await page.goto(BASE + '#nothing'); await page.waitForSelector('main');
      await page.evaluate(([k, s]) => { localStorage.clear(); localStorage.setItem(k, s); localStorage.setItem('mathPractice.placement.v1', '{"done":true}'); }, [KEY, sim]);
      await page.goto(BASE + '#home'); await page.reload(); await page.waitForSelector('.card.frontier');
      await L.startTrain(page);
      const items = await page.evaluate(async () => { const m = await import('/src/ui/ctx.js'); return m.ctx.active.train.items.map((x) => x.subskill.split('.')[0]); });
      const loaded0 = await page.evaluate(async () => { const m = await import('/src/ui/ctx.js'); return [...m.ctx.mods.keys()]; });
      await L.answer(page, 'right'); await L.clickPrimary(page);
      await context.setOffline(true); await context.route('**/*', (r) => r.abort('internetdisconnected'));
      const seen = [];
      for (let n = 0; n < 45; n++) { // round-3: 45 steps, so the offline swaps (R3-6) and the end of the session both fit
        await page.waitForSelector('.problem .prompt, .card.error, h1:text("Session done")', { timeout: 10000 }).catch(() => {});
        if (await page.locator('h1', { hasText: 'Session done' }).count()) { seen.push('DONE'); break; }
        if (await page.locator('.card.error').count() && !(await page.locator('.problem .prompt').count())) {
          const t = (await page.locator('.card.error').innerText()).replace(/\s+/g, ' ');
          seen.push('ERR ' + t.slice(0, 60) + ' @' + await hdr(page));
          if (seen.filter((s) => s.startsWith('ERR')).length === 1) await L.shot(page, 's2-offline2-error');
          const b = page.locator('.card.error button'); if (await b.count()) await b.first().click(); else await page.waitForTimeout(1200);
          continue;
        }
        const h = await hdr(page);
        const r = await L.answer(page, 'right').catch((e) => ({ verdict: 'ERR ' + e.message.split('\n')[0] }));
        seen.push(h + ' ' + r.verdict);
        if (await page.locator('.fb button.btn.primary').count()) await L.clickPrimary(page); else break;
      }
      const sum = await L.mainText(page); await L.shot(page, 's2-offline2-end');
      L.log('offline2', 'session plan topics / loaded before going offline', null, { items: items.join(','), loaded0 });
      L.log('offline2', 'what the learner sees offline', null, seen);
      L.log('offline2', 'end screen', null, sum.slice(0, 260));
      await context.close();
    }
    // ---------- slow network ----------
    if (want('slow')) {
      for (const [name, cond] of [['slow-3g', { latency: 400, downloadThroughput: 50 * 1024, uploadThroughput: 50 * 1024 }], ['fast-3g', { latency: 150, downloadThroughput: 200 * 1024, uploadThroughput: 90 * 1024 }]]) {
        const { page, context } = await L.page3(browser);
        const cdp = await context.newCDPSession(page);
        await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
        await cdp.send('Network.emulateNetworkConditions', { offline: false, ...cond });
        let bytes = 0; cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; });
        const t0 = Date.now(); const snaps = [];
        page.goto(BASE + '#home').catch(() => {});
        for (const at of [1000, 3000, 6000, 10000]) { await page.waitForTimeout(at - (Date.now() - t0)).catch(() => {}); const txt = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 80)).catch(() => ''); snaps.push(`${at / 1000}s: ${txt}`); await L.shot(page, `s2-${name}-${at / 1000}s`); if (await page.locator('.card.frontier').count()) break; }
        await page.waitForSelector('.card.frontier', { timeout: 120000 });
        const tHome = Date.now() - t0; const bHome = bytes;
        const t1 = Date.now();
        await page.locator('a.btn', { hasText: /^Train$/ }).click();
        const snaps2 = [];
        await page.waitForTimeout(500); snaps2.push(await L.mainText(page).then((t) => t.slice(0, 80))); await L.shot(page, `s2-${name}-train-loading`);
        await page.waitForSelector('.problem .prompt', { timeout: 120000 }); await page.waitForSelector('.mi-pad:not([hidden]) button', { timeout: 60000 });
        const tProb = Date.now() - t1;
        L.log('slow:' + name, 'what shows while loading', null, { snaps, train: snaps2 });
        L.log('slow:' + name, 'time to Home / to first problem (cold, no cache)', null, `Home ${(tHome / 1000).toFixed(1)} s (${Math.round(bHome / 1024)} KB), first problem +${(tProb / 1000).toFixed(1)} s (total ${Math.round(bytes / 1024)} KB)`);
        await context.close();
      }
    }
    // ---------- double taps ----------
    if (want('dbl')) {
      const { page, context } = await L.page3(browser);
      await page.goto(BASE + '#home'); await page.waitForSelector('.card.frontier');
      await L.startTrain(page);
      const out = [];
      for (let k = 0; k < 3; k++) {
        await L.waitAnswerReady(page);
        const p = await L.current(page); const h0 = await hdr(page); const c0 = await histCount(page);
        await L.doActions(page, L.plan(p.spec, p.value));
        await page.locator('.mi-pad:not([hidden]) button[data-k="Check"]').first().dblclick();
        await page.waitForSelector('.fb .verdict'); await page.waitForTimeout(300);
        out.push(`${h0}: double-tap Check → first tries recorded +${(await histCount(page)) - c0}, cards ${await page.locator('.fb').count()}`);
        await L.clickPrimary(page);
      }
      L.log('dbl', 'double-tap Check (real taps): one answer recorded', out.every((o) => /\+1,/.test(o)), out);
      { await L.waitAnswerReady(page); const h0 = await hdr(page); await L.answer(page, 'right');
        const nb = await page.locator('.fb button.btn.primary').boundingBox();
        await page.locator('.fb button.btn.primary').first().dblclick(); await page.waitForTimeout(800);
        const t = await L.mainText(page); await L.shot(page, 's2-dbl-next-result');
        L.log('dbl', 'double-tap Next (real taps): moves one problem on', !/Session done/.test(t), `${h0}; Next button at y=${Math.round(nb.y)}–${Math.round(nb.y + nb.height)}; after: ${t.slice(0, 90)}`);
        if (/Session done/.test(t)) { await page.goto(BASE + '#train?new=1'); }
        await L.waitAnswerReady(page); await page.waitForTimeout(300);
        const eb = await page.locator('button', { hasText: 'End session' }).boundingBox();
        await L.shot(page, 's2-dbl-new-problem');
        L.log('dbl', 'where "End session" sits on the next problem', null, `End session at y=${Math.round(eb.y)}–${Math.round(eb.y + eb.height)}`); }
      // wrong → double-tap "Try again"
      { await L.waitAnswerReady(page); const p = await L.current(page); const h0 = await hdr(page);
        await L.doActions(page, L.wrongPlan(p.spec, p.value)); await L.pressCheck(page);
        const tb = await page.locator('.fb button.btn.primary', { hasText: 'Try again' }).boundingBox();
        await page.locator('.fb button.btn.primary', { hasText: 'Try again' }).dblclick(); await page.waitForTimeout(500);
        const t = await L.mainText(page); await L.shot(page, 's2-dbl-tryagain-result');
        L.log('dbl', 'double-tap Try again (real taps): back to the boxes', !/Session done/.test(t), `${h0}; Try again at y=${Math.round(tb.y)}–${Math.round(tb.y + tb.height)}; after: ${t.slice(0, 90)}`);
        if (/Session done/.test(t)) await page.goto(BASE + '#train?new=1'); else await L.clickPrimary(page).catch(() => {}); }
      // synthetic: two clicks on the same Next element in one task (a slow phone queuing taps)
      { await L.waitAnswerReady(page); const h0 = await hdr(page); await L.answer(page, 'right');
        await page.evaluate(() => { const b = document.querySelector('.fb button.btn.primary'); b.click(); b.click(); }); await page.waitForTimeout(600);
        await L.waitAnswerReady(page);
        const h1 = await hdr(page); const sv = await page.evaluate(async () => { const m = await import('/src/ui/ctx.js'); return m.ctx.active.train.served; });
        L.log('dbl', 'same Next element clicked twice in one task', null, `${h0} → ${h1} (served ${sv})`); }
      // round-3 fix: counted by the session's answer count, because a rescue problem (which this one can be now
      // that two queued Next clicks no longer skip a problem) is not written to the level history
      { await L.waitAnswerReady(page); const p = await L.current(page); const answered = () => page.evaluate(async () => (await import('/src/ui/ctx.js')).ctx.active.train.stats.answered);
        const c0 = await answered(); await L.doActions(page, L.plan(p.spec, p.value));
        await page.evaluate(() => { const b = document.querySelector('.mi-pad:not([hidden]) button[data-k="Check"]'); b.click(); b.click(); b.click(); }); await page.waitForSelector('.fb .verdict'); await page.waitForTimeout(400);
        L.log('dbl', 'Check clicked 3× in one task: one answer recorded', (await answered()) - c0 === 1, `${p.kind}: +${(await answered()) - c0}; cards ${await page.locator('.fb').count()}`); }
      // sprint: double-tap Check
      L.log('dbl', 'errors', !page.errors.filter((e) => /pageerror/.test(e)).length, page.errors.slice(0, 4));
      await context.close();
    }
    // ---------- back / forward and hash changes mid-problem ----------
    if (want('nav')) {
      const { page, context } = await L.page3(browser);
      await page.goto(BASE + '#home'); await page.waitForSelector('.card.frontier');
      await L.startTrain(page);
      await L.answer(page, 'right'); await L.clickPrimary(page); await L.waitAnswerReady(page);
      const p0 = await L.current(page); const h0 = await hdr(page);
      await L.doActions(page, L.plan(p0.spec, p0.value).slice(0, 2)); // half-typed
      await page.goBack(); await page.waitForTimeout(500);
      const where1 = await page.evaluate(() => location.hash);
      await page.goForward(); await L.waitAnswerReady(page);
      const p1 = await L.current(page);
      L.log('nav', 'Back mid-problem then Forward: same problem, same count', p1.prompt === p0.prompt && (await hdr(page)) === h0, `back went to ${where1}; ${h0} → ${await hdr(page)}`);
      // one wrong try, then away and back
      const c0 = await histCount(page);
      await L.answer(page, 'wrong');
      await page.goBack(); await page.waitForTimeout(400); await page.goForward(); await L.waitAnswerReady(page);
      const msg = await page.locator('.inline-msg').first().innerText().catch(() => '');
      const p2 = await L.current(page);
      await L.answer(page, 'right');
      const fb = await page.locator('.fb').innerText();
      const c1 = await histCount(page);
      L.log('nav', 'after one wrong try, Back/Forward keeps the try count', p2.prompt === p1.prompt && /one try/.test(msg) && c1 - c0 === 1, { msg, verdict: fb.split('\n')[0], firstTriesRecorded: c1 - c0 });
      // final card shown → Back → Forward → next problem, counted once
      const h2 = await hdr(page);
      await page.goBack(); await page.waitForTimeout(300); await page.goForward(); await L.waitAnswerReady(page);
      L.log('nav', 'Back/Forward on the feedback card moves on once', null, `${h2} → ${await hdr(page)}`);
      // hash jump to practice and Back
      const h3 = await hdr(page); const p3 = await L.current(page);
      await page.evaluate(() => { location.hash = '#practice?sub=A2.hcf&level=2'; }); await L.waitAnswerReady(page);
      const pr = await L.mainText(page);
      await page.goBack(); await L.waitAnswerReady(page);
      const p4 = await L.current(page);
      L.log('nav', 'hash → practice mid-problem, Back → same Train problem', p4.prompt === p3.prompt && (await hdr(page)) === h3, `${pr.slice(0, 50)} | ${h3} → ${await hdr(page)}`);
      // practice answers don't touch state; test-out abandoned mid-way
      await page.goto(BASE + '#placement?testout=A2'); await L.waitAnswerReady(page); await L.answer(page, 'right'); await L.clickPrimary(page); await L.waitAnswerReady(page);
      const toH = await hdr(page);
      await page.goBack(); await page.waitForTimeout(400); await page.goForward(); await page.waitForTimeout(800);
      L.log('nav', 'test-out: Back/Forward mid-test', null, `${toH} → ${await hdr(page)}`);
      // odd hashes
      const odd = {};
      for (const hsh of ['#nonsense', '#practice?sub=Z9.nope', '#practice?sub=A1.add&level=99', '#full?id=A1.nope', '#placement?testout=Z9', '#topics?t=Q1', '#train?new=1&x=%E0%A4', '#sprint?sub=A9.time']) {
        await page.goto(BASE + hsh); await page.waitForTimeout(700); odd[hsh] = (await L.mainText(page)).slice(0, 90);
      }
      L.log('nav', 'odd hashes', !Object.values(odd).some((t) => /went wrong/.test(t)), odd);
      L.log('nav', 'errors', !page.errors.filter((e) => /pageerror/.test(e)).length, page.errors.slice(0, 5));
      await context.close();
    }
    // ---------- landscape, zoom ----------
    if (want('layout')) {
      const confs = [
        ['landscape-844x390', { W: 844, H: 390 }, null],
        ['zoom200-195x330', { W: 195, H: 330, dsf: 4 }, null],
        ['text200-390x660', { W: 390, H: 660 }, 'html{font-size:40px !important}'],
      ];
      for (const [name, o, css] of confs) {
        const { page, context } = await L.page3(browser, o);
        await page.goto(BASE + '#nothing'); await page.waitForSelector('main');
        await page.evaluate(() => { localStorage.clear(); localStorage.setItem('mathPractice.placement.v1', '{"done":true}'); });
        if (css) await context.addInitScript(`addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(css)}; document.head.append(s); });`);
        await page.goto(BASE + '#home'); await page.reload(); await page.waitForSelector('.card.frontier');
        await L.shot(page, `s2-${name}-home`);
        const lh = await L.layout(page, 'home');
        await L.startTrain(page); await L.waitAnswerReady(page); await page.waitForTimeout(300);
        const g1 = await geo(page); await L.shot(page, `s2-${name}-train`);
        const p = await L.current(page);
        let typed = true; try { await L.doActions(page, L.plan(p.spec, p.value)); } catch (e) { typed = e.message; }
        const g2 = await geo(page); await L.shot(page, `s2-${name}-typed`);
        await L.pressCheck(page); await page.waitForTimeout(400); await L.shot(page, `s2-${name}-feedback`);
        const verdict = await page.locator('.fb .verdict').innerText().catch(() => '(none)');
        // a long list answer
        await page.goto(BASE + '#practice?sub=A7.number-line&level=3'); await L.waitAnswerReady(page); await page.waitForTimeout(400);
        const g3 = await geo(page); await L.shot(page, `s2-${name}-list`);
        const lp = await L.layout(page, 'practice');
        const promptVisible = g1.prompt && g1.prompt.bottom > 0 && g1.prompt.top < g1.vh - g1.keypad;
        const boxVisible = g2.boxes && g2.boxes.bottom <= g2.vh - g2.keypad + 1 && g2.boxes.top >= 0;
        L.log('layout:' + name, 'prompt and answer box both visible above the keypad', !!(promptVisible && boxVisible), { g1, g2, list: g3, typed, verdict });
        L.log('layout:' + name, 'no sideways scroll, nothing pinned at top, text ≥ 20px', !lh.hscroll && !lp.hscroll && !lh.bad.length && !lp.bad.length, { home: lh, practice: lp });
        await context.close();
      }
    }
  } catch (e) { console.log('SCRIPT ERROR', e); L.log('script', 'error', false, e.stack); }
  finally { L.save('s2-out' + (parts.length ? '-' + parts.join('-') : '') + '.json'); await browser.close(); srv.kill(); }
})();
