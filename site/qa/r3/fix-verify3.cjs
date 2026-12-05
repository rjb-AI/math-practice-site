// Round 3 fixes: R3-1 (double taps, End session in a menu with an inline "Yes, end it"), R3-2 (storage blocked:
// notices and export at the end), R3-3 (keypad vs question at 390×660, 844×390 and 200% zoom 195×330),
// R3-4/R3-5 (repaired data notice), R3-10 (test-out kept on Back/Forward), R3-13 (queued Next clicks).
// node qa/r3/fix-verify3.cjs  → qa/r3/fix-verify3.json, shots qa/shots-r3/fix3-*.png
const L = require('./lib3.cjs');
const BLOCK = `(() => { Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('Access is denied for this document.', 'SecurityError'); } }); })();`;
const SIZES = [['390x660', { W: 390, H: 660 }], ['844x390', { W: 844, H: 390 }], ['zoom200-195x330', { W: 195, H: 330, dsf: 4 }]];
const served = (page) => page.evaluate(async () => (await import('/src/ui/ctx.js')).ctx.active.train?.served ?? null);
const hdr = async (page) => (await L.header(page)).hdr || '';
// geometry of the question (or its summary row), the boxes and the keypad over the page column
const geo = (page) => page.evaluate(() => {
  const r = (sel) => { const e = [...document.querySelectorAll(sel)].find((x) => !x.hidden && x.getClientRects().length); if (!e) return null; const b = e.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom) }; };
  const pad = [...document.querySelectorAll('.mi-pad, .mi-bar')].find((e) => !e.hidden && getComputedStyle(e).display !== 'none');
  const pb = pad && pad.getBoundingClientRect();
  const col = document.querySelector('.answer-boxes')?.getBoundingClientRect();
  const over = pb && col && pb.left < col.right - 1 && pb.right > col.left + 1;
  return { vh: innerHeight, vw: innerWidth, padH: pb ? Math.round(pb.height) : 0, padTop: over ? Math.round(pb.top) : innerHeight, prompt: r('.problem .prompt'), sum: r('.qsum'), boxes: r('.answer-boxes'), hscroll: document.documentElement.scrollWidth > innerWidth + 1 };
});

(async () => {
  const PORT = 8861, BASE = `http://127.0.0.1:${PORT}/index.html`;
  const srv = await L.serve(PORT); const browser = await L.launch();
  try {
    // ---------- R3-1: double taps never end the session; ending needs "Yes, end it" ----------
    {
      const { page, context } = await L.page3(browser);
      await page.goto(BASE + '#home'); await page.waitForSelector('.card.frontier');
      await L.startTrain(page);
      const out = [];
      for (let k = 0; k < 4; k++) {
        await L.answer(page, 'right');
        const s0 = await served(page);
        const b = await page.locator('.fb button.btn.primary').first().boundingBox();
        const x = b.x + b.width / 2, y = b.y + b.height / 2;
        if (k % 2 === 0) { await page.touchscreen.tap(x, y); await page.waitForTimeout(60); await page.touchscreen.tap(x, y); }
        else await page.locator('.fb button.btn.primary').first().dblclick();
        await page.waitForTimeout(500);
        const t = await L.mainText(page);
        const menuOpen = await page.locator('details.menu[open]').count();
        out.push({ how: k % 2 === 0 ? 'touch double tap' : 'mouse double-click', served: `${s0}→${await served(page)}`, ended: /Session done/.test(t), menuOpen });
        if (k === 0) await L.shot(page, 'fix3-r3-1-after-double-tap-next');
      }
      L.log('R3-1', 'double tap on Next moves on exactly one problem, session not ended, menu stays shut', out.every((o) => !o.ended && !o.menuOpen && /^(\d+)→(\d+)$/.test(o.served) && +o.served.split('→')[1] === +o.served.split('→')[0] + 1), out);
      // Try again, touch and mouse
      const out2 = [];
      for (let k = 0; k < 2; k++) {
        await L.waitAnswerReady(page);
        const p = await L.current(page);
        await L.doActions(page, L.wrongPlan(p.spec, p.value)); await L.pressCheck(page);
        const loc = page.locator('.fb button.btn.primary', { hasText: 'Try again' });
        if (!(await loc.count())) { out2.push('no Try again (choice?)'); await L.clickPrimary(page); continue; }
        const b = await loc.boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2;
        if (k === 0) { await page.touchscreen.tap(x, y); await page.waitForTimeout(60); await page.touchscreen.tap(x, y); } else await loc.dblclick();
        await page.waitForTimeout(500);
        const t = await L.mainText(page);
        out2.push({ how: k === 0 ? 'touch' : 'mouse', ended: /Session done/.test(t), boxes: await page.locator('.answer-boxes .mi-box, .answer-boxes .mi-choice').count(), menuOpen: await page.locator('details.menu[open]').count() });
        if (k === 0) await L.shot(page, 'fix3-r3-1-after-double-tap-try-again');
        await L.answer(page, 'right', { clearFirst: true }); await L.clickPrimary(page);
      }
      L.log('R3-1', 'double tap on Try again goes back to the boxes, session not ended', out2.every((o) => typeof o === 'string' || (!o.ended && o.boxes > 0 && !o.menuOpen)), out2);
      // End session lives in the menu and needs "Yes, end it"
      await L.waitAnswerReady(page);
      const visibleEnd = await page.locator('button:text-is("End session")').isVisible();
      await L.shot(page, 'fix3-r3-1-menu-closed', true);
      await page.locator('details.menu > summary').click();
      const visibleEnd2 = await page.locator('button:text-is("End session")').isVisible();
      await page.locator('button:text-is("End session")').click();
      const ask = await page.locator('details.menu .menu-confirm').innerText();
      await page.waitForTimeout(200);
      const yesBox = await page.locator('button:text-is("Yes, end it")').boundingBox();
      const padTop = await page.evaluate(() => document.querySelector('.mi-pad:not([hidden])')?.getBoundingClientRect().top ?? innerHeight);
      await L.shot(page, 'fix3-r3-1-confirm');
      L.log('R3-1', 'the confirm card is scrolled into view above the keypad', yesBox && yesBox.y >= 0 && yesBox.y + yesBox.height <= padTop + 1, { yes: yesBox && [Math.round(yesBox.y), Math.round(yesBox.y + yesBox.height)], padTop });
      await page.locator('button:text-is("Keep going")').click();
      const stillHere = /Train ·/.test(await L.mainText(page)) && !(await page.locator('.menu-confirm .card').count());
      await page.locator('button:text-is("End session")').click();
      await page.locator('button:text-is("Yes, end it")').click();
      await page.waitForSelector('h1:text("Session done")');
      L.log('R3-1', '"End session" hidden until the menu opens; asks inline; "Keep going" stays; "Yes, end it" ends', !visibleEnd && visibleEnd2 && /End this session\?/.test(ask) && /Yes, end it/.test(ask) && stillHere,
        { visibleBeforeMenu: visibleEnd, visibleInMenu: visibleEnd2, ask: ask.replace(/\s+/g, ' '), keepGoingStays: stillHere });
      // R3-13: two clicks queued on one Next element move on once
      await page.goto(BASE + '#train?new=1'); await L.answer(page, 'right');
      const s0 = await served(page);
      await page.evaluate(() => { const b = document.querySelector('.fb button.btn.primary'); b.click(); b.click(); }); await page.waitForTimeout(600);
      L.log('R3-13', 'two clicks queued on one Next move on once', (await served(page)) === s0 + 1, `served ${s0} → ${await served(page)}`);
      L.log('R3-1', 'no dialogs, no page errors', !page.dialogs.length && !page.errors.filter((e) => /pageerror/.test(e)).length, { dialogs: page.dialogs, errors: page.errors.slice(0, 4) });
      await context.close();
    }

    // ---------- R3-10: test-out kept on Back / Forward ----------
    {
      const { page, context } = await L.page3(browser);
      await page.goto(BASE + '#home'); await page.waitForSelector('.card.frontier');
      await page.evaluate(() => { location.hash = '#placement?testout=A2'; }); await L.waitAnswerReady(page); await L.answer(page, 'right'); await L.clickPrimary(page); await L.waitAnswerReady(page);
      const h0 = await hdr(page); const p0 = await L.current(page);
      await page.goBack(); await page.waitForTimeout(400); await page.goForward(); await L.waitAnswerReady(page);
      const p1 = await L.current(page);
      L.log('R3-10', 'Back then Forward keeps the test-out where it was', (await hdr(page)) === h0 && p1.prompt === p0.prompt, `${h0} → ${await hdr(page)}`);
      await context.close();
    }

    // ---------- R3-3: keypad vs question at three sizes; R3-2 notices at the same sizes ----------
    for (const [name, o] of SIZES) {
      // normal storage: train screen geometry
      {
        const { page, context } = await L.page3(browser, o);
        await page.goto(BASE + '#nothing'); await page.waitForSelector('main');
        await page.evaluate(() => { localStorage.clear(); localStorage.setItem('mathPractice.placement.v1', '{"done":true}'); });
        await page.goto(BASE + '#train?new=1'); await page.reload(); await L.waitAnswerReady(page); await page.waitForTimeout(300);
        const g1 = await geo(page); await L.shot(page, `fix3-r3-3-${name}-train`);
        const p = await L.current(page); await L.doActions(page, L.plan(p.spec, p.value));
        const g2 = await geo(page); await L.shot(page, `fix3-r3-3-${name}-typed`);
        await L.pressCheck(page); await page.waitForTimeout(300); await L.shot(page, `fix3-r3-3-${name}-feedback`);
        const verdict = await page.locator('.fb .verdict').innerText().catch(() => '(none)');
        const q = (g) => (g.prompt && g.prompt.bottom > 0 && g.prompt.top < g.padTop) || (g.sum && g.sum.top >= 0 && g.sum.bottom <= g.padTop);
        const bx = (g) => g.boxes && g.boxes.top >= 0 && g.boxes.bottom <= g.padTop + 1;
        L.log('R3-3', `${name}: question (or its summary row) and boxes visible above/beside the keypad, before and after typing`, q(g1) && bx(g1) && q(g2) && bx(g2) && !g1.hscroll && /Correct/.test(verdict), { g1, g2, verdict });
        L.log('R3-3', `${name}: keypad height share`, o.H > 560 || g1.padH <= o.H * 0.55 || g1.padTop === g1.vh, `${g1.padH} px of ${g1.vh} (${Math.round((100 * g1.padH) / g1.vh)}%)${g1.padTop === g1.vh ? ', beside the question' : ''}`);
        // long list answer
        await page.goto(BASE + '#practice?sub=A7.number-line&level=3'); await L.waitAnswerReady(page); await page.waitForTimeout(400);
        const g3 = await geo(page); await L.shot(page, `fix3-r3-3-${name}-list`);
        const lay = await L.layout(page, 'practice');
        L.log('R3-3', `${name}: long list: summary row or question and boxes in view; no sideways scroll; nothing pinned at top`, (q(g3)) && g3.boxes.bottom > 0 && g3.boxes.top < g3.padTop && !lay.hscroll && !lay.bad.length, { g3, hscroll: lay.hscroll, bad: lay.bad });
        await context.close();
      }
      // storage blocked: Home notice, session-end notice with export
      {
        const { page, context } = await L.page3(browser, { ...o, init: [BLOCK] });
        await page.goto(BASE + '#home'); await page.waitForSelector('.card.frontier');
        const home = await L.mainText(page);
        await L.shot(page, `fix3-r3-2-${name}-home`);
        await L.startTrain(page);
        for (let i = 0; i < 2; i++) { await L.answer(page, 'right'); await L.clickPrimary(page); }
        await L.waitAnswerReady(page);
        const tr = await L.mainText(page);
        await L.shot(page, `fix3-r3-2-${name}-train`);
        await page.locator('details.menu > summary').click(); await page.locator('button:text-is("End session")').click(); await page.locator('button:text-is("Yes, end it")').click();
        await page.waitForSelector('h1:text("Session done")');
        const end = await L.mainText(page);
        await page.locator('.card.warn button', { hasText: 'Copy export' }).click(); await page.waitForTimeout(300);
        const expText = await page.locator('.card.warn textarea').inputValue();
        let parsed = null; try { parsed = JSON.parse(expText); } catch { /* */ }
        await L.shot(page, `fix3-r3-2-${name}-session-end`, true);
        const msg = 'Progress isn’t being saved on this device. Use Settings → Export to keep a copy.';
        L.log('R3-2', `${name}: storage blocked → notice on Home, in the session, and at the end with a working export`,
          home.includes(msg) && /isn’t being saved/.test(tr) && end.includes(msg) && !!parsed && Object.keys(parsed.skills || {}).length > 0,
          { home: home.includes(msg), train: /isn’t being saved/.test(tr), end: end.includes(msg), exportSkills: parsed ? Object.keys(parsed.skills) : null });
        L.log('R3-2', `${name}: nothing pinned at top, no dialogs`, !(await L.layout(page, 'end')).bad.length && !page.dialogs.length, page.dialogs);
        await context.close();
      }
    }

    // ---------- R3-4 / R3-5: damaged saved data is repaired, with a notice ----------
    {
      const { page, context } = await L.page3(browser);
      await page.goto(BASE + '#nothing'); await page.waitForSelector('.card.frontier'); // first start-up finished before the data is planted
      await page.evaluate(() => {
        localStorage.clear();
        localStorage.setItem('math-practice.engine.v1', JSON.stringify({ v: 1, settings: { weeklyTarget: 'abc' }, skills: { 'A1.place-value': { mastered: 'two', hist: null, review: 5 }, 'A1.add': { mastered: 9, placed: -1, hist: { 1: 'yes' }, review: { level: 3 } }, 'A1.round-whole': { mastered: 1 } } }));
        localStorage.setItem('mathPractice.trainSession.v1', JSON.stringify({ savedAt: Date.now(), sess: { items: [{ subskill: 'A1.add', level: 1, kind: 'frontier' }], i: 0, served: 0, total: 20 } }));
      });
      await page.reload(); await page.waitForSelector('.card.frontier'); // one start-up on the damaged data (#nothing shows Home)
      const home = await L.mainText(page); await L.shot(page, 'fix3-r3-4-notice');
      const st = await page.evaluate(async () => { const m = await import('/src/ui/ctx.js'); const s = m.ctx.state; return { wk: s.settings.weeklyTarget, add: s.skills['A1.add'], pv: s.skills['A1.place-value'], rw: s.skills['A1.round-whole'], stored: JSON.parse(localStorage.getItem('math-practice.engine.v1')).skills['A1.add'] }; });
      await page.goto(BASE + '#topics'); await page.waitForTimeout(500); const topics = await L.mainText(page);
      await page.goto(BASE + '#home'); await L.startTrain(page);
      const rs = []; for (let i = 0; i < 4; i++) { const r = await L.answer(page, 'right'); rs.push(r.verdict + (r.notes.length ? ' ' + r.notes.join(' ') : '')); await L.clickPrimary(page); }
      L.log('R3-4', 'damaged records repaired on load (clamped, hist rebuilt), saved back, notice on Home; Topics and Train work',
        /was damaged/.test(home) && /couldn’t be restored/.test(home) && st.wk === 8 && st.add.mastered === 4 && st.add.placed === 0 && Array.isArray(st.rw.hist[1] || []) && st.stored.placed === 0 && !/went wrong/.test(topics) && rs.every((v) => /Correct/.test(v) && !/Couldn’t save/.test(v)),
        { home: home.slice(0, 260), st, train: rs });
      L.log('R3-4', 'no page errors', !page.errors.filter((e) => /pageerror/.test(e)).length, page.errors.slice(0, 3));
      await context.close();
    }
  } catch (e) { console.log('SCRIPT ERROR', e); L.log('script', 'error', false, e.stack); }
  finally {
    L.save('fix-verify3.json');
    const fails = L.results.filter((r) => r.pass === false);
    console.log(fails.length ? `${fails.length} ROUND-3 FIX CHECK(S) FAILED` : `ALL ROUND-3 FIX CHECKS PASS (${L.results.filter((r) => r.pass === true).length} checks)`);
    await browser.close(); srv.kill();
  }
})();
