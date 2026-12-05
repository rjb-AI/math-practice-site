// Round 3 · storage edge states: localStorage that throws, localStorage full, corrupted / older saved state.
// node qa/r3/s1-storage.cjs   → qa/r3/s1-out.json, shots qa/shots-r3/s1-*.png
const L = require('./lib3.cjs');
const KEY = 'math-practice.engine.v1', TKEY = 'mathPractice.trainSession.v1', PKEY = 'mathPractice.placement.v1';
const BLOCK_PROP = `(() => { Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('Access is denied for this document.', 'SecurityError'); } }); })();`;
const BLOCK_METHODS = `(() => { for (const m of ['getItem', 'setItem', 'removeItem', 'clear', 'key']) Storage.prototype[m] = function () { throw new DOMException('The operation is insecure.', 'SecurityError'); }; })();`;
const QUOTA = `(() => { const real = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (this === window.localStorage) throw new DOMException("Failed to execute 'setItem' on 'Storage': Setting the value exceeded the quota.", 'QuotaExceededError'); return real.call(this, k, v); }; })();`;

(async () => {
  const PORT = 8851, BASE = `http://127.0.0.1:${PORT}/index.html`;
  const srv = await L.serve(PORT); const browser = await L.launch();
  const saveMsg = /can.t be saved|cannot be saved|not (be )?saved|won.t be saved|isn.t (being )?saved|can.t save|couldn.t save|storage/i; // round-3 fix: + "isn’t being saved" (the wording now used)
  try {
    // ---------- 1. storage that throws on every call (two flavours) ----------
    for (const [name, init] of [['blocked-prop', BLOCK_PROP], ['blocked-methods', BLOCK_METHODS], ['quota-every-set', QUOTA]]) {
      const { page, context } = await L.page3(browser, { init: [init] });
      await page.goto(BASE + '#home');
      const ok = await page.waitForSelector('.card.frontier, .card.error', { timeout: 15000 }).then(() => true).catch(() => false);
      const home = await L.mainText(page);
      L.log(name, 'Home renders', ok && !/Couldn’t start/.test(home), home.slice(0, 160));
      L.log(name, 'Home says progress can’t be saved', saveMsg.test(home), home.slice(0, 200));
      await L.shot(page, `s1-${name}-home`);
      await L.startTrain(page);
      const rs = [];
      for (let i = 0; i < 3; i++) { const r = await L.answer(page, i === 1 ? 'wrong' : 'right'); rs.push(r.verdict); if (/Try again/.test(await page.locator('.fb').innerText())) { await L.clickPrimary(page); await L.answer(page, 'right', { clearFirst: true }); } await L.clickPrimary(page); }
      const tr = await L.mainText(page);
      L.log(name, 'Train runs and marks answers', rs.every((v) => /Correct|Not quite|✓|✗/.test(v)), rs.join(' | '));
      L.log(name, 'session screen says progress can’t be saved', saveMsg.test(tr), tr.slice(0, 160));
      await L.shot(page, `s1-${name}-train`);
      await page.goto(BASE + '#settings'); await page.waitForSelector('textarea');
      const exp = await page.locator('textarea[readonly]').inputValue();
      let parsed = null; try { parsed = JSON.parse(exp); } catch { /* */ }
      const answered = parsed ? Object.values(parsed.skills || {}).reduce((n, s) => n + Object.values(s.hist || {}).reduce((m, a) => m + a.length, 0), 0) : -1;
      L.log(name, 'Settings export holds this visit’s answers', !!parsed && answered >= 3, `export ${exp.length} chars, ${answered} first tries in hist`);
      await page.locator('button', { hasText: 'Copy export' }).click(); await page.waitForTimeout(400);
      L.log(name, 'Copy export gives a message', true, await page.locator('#set-export .inline-msg').innerText());
      const st = await L.mainText(page);
      L.log(name, 'Settings says progress can’t be saved', saveMsg.test(st), '');
      await L.shot(page, `s1-${name}-settings`, true);
      // import works in memory?
      await page.locator('textarea:not([readonly])').fill(exp); await page.locator('button', { hasText: /^Import$/ }).click(); await page.waitForTimeout(200);
      L.log(name, 'Import (in memory) message', null, await page.locator('#set-import .inline-msg').innerText());
      await page.goto(BASE + '#home'); await page.waitForSelector('.card.frontier');
      const h2 = await L.mainText(page);
      L.log(name, 'Home after a session: placement offer gone / Continue shown', null, h2.slice(0, 220));
      await page.reload(); await page.waitForSelector('.card.frontier, .card.error', { timeout: 15000 });
      L.log(name, 'after reload (progress lost, as expected) — any notice?', saveMsg.test(await L.mainText(page)), (await L.mainText(page)).slice(0, 120));
      L.log(name, 'no page errors / dialogs / downloads', !page.errors.filter((e) => /pageerror/.test(e)).length && !page.dialogs.length && !page.downloads.length, { errors: page.errors.slice(0, 6), dialogs: page.dialogs, downloads: page.downloads });
      await context.close();
    }

    // ---------- 2. localStorage really full (filled before the app writes) ----------
    {
      const { page, context } = await L.page3(browser);
      await page.goto(BASE + '#home'); await page.waitForSelector('.card.frontier');
      // a learner with some progress already saved
      await L.startTrain(page);
      for (let i = 0; i < 2; i++) { await L.answer(page, 'right'); await L.clickPrimary(page); }
      const before = await page.evaluate((k) => localStorage.getItem(k).length, KEY);
      const filled = await page.evaluate(() => {
        let n = 0, size = 1 << 20;
        while (size >= 1) { try { localStorage.setItem('__fill' + n, 'x'.repeat(size)); n++; } catch { size = Math.floor(size / 2); } }
        let total = 0; for (let i = 0; i < localStorage.length; i++) total += (localStorage.getItem(localStorage.key(i)) || '').length; return { n, total };
      });
      L.log('quota-real', 'filled localStorage', null, filled);
      const snap = await page.evaluate((k) => localStorage.getItem(k), KEY);
      const rs = [];
      for (let i = 0; i < 4; i++) { const r = await L.answer(page, 'right'); rs.push(r.verdict + (r.events.length ? ' {' + r.events.join('/') + '}' : '')); await L.clickPrimary(page); }
      const after = await page.evaluate((k) => localStorage.getItem(k), KEY);
      L.log('quota-real', 'answers still marked while storage is full', rs.every((v) => /Correct/.test(v)), rs.join(' | '));
      L.log('quota-real', 'state NOT saved while full (unchanged in storage)', after === snap, `state ${before}→${after ? after.length : null} chars`);
      const tx = await L.mainText(page);
      L.log('quota-real', 'learner is told progress isn’t being saved', saveMsg.test(tx), tx.slice(0, 160));
      await L.shot(page, 's1-quota-real-train');
      await page.goto(BASE + '#settings'); await page.waitForSelector('textarea');
      const exp = await page.locator('textarea[readonly]').inputValue();
      L.log('quota-real', 'export still works and is newer than storage', exp.length > 0 && JSON.stringify(JSON.parse(exp)) !== JSON.stringify(JSON.parse(snap)), `export ${exp.length} chars`);
      L.log('quota-real', 'Settings warns', saveMsg.test(await L.mainText(page)), '');
      await page.reload(); await page.waitForSelector('.card.frontier, .problem .prompt, h1');
      const hist = await page.evaluate(async () => { const m = await import('/src/ui/ctx.js'); return Object.values(m.ctx.state.skills).reduce((n, s) => n + Object.values(s.hist || {}).reduce((a, b) => a + b.length, 0), 0); });
      L.log('quota-real', 'after reload: answers given while full are lost', null, `first tries in state after reload: ${hist} (6 given)`);
      L.log('quota-real', 'no page errors', !page.errors.filter((e) => /pageerror/.test(e)).length, page.errors.slice(0, 5));
      await context.close();
    }

    // ---------- 3. corrupted and older saved state ----------
    const now = Date.now();
    const cases = {
      'not-json': { [KEY]: '{not json' },
      'json-null': { [KEY]: 'null' },
      'json-array': { [KEY]: '[]' },
      'newer-version': { [KEY]: JSON.stringify({ v: 2, skills: { 'A1.add': { mastered: 4 } } }) },
      'wrong-types': { [KEY]: JSON.stringify({ v: 1, skills: 'x', log: 5, pending: null, coast: 7, settings: { weeklyTarget: 'abc' }, session: 'x', stats: [] }) },
      'bad-skill-records': { [KEY]: JSON.stringify({ v: 1, skills: { 'A1.place-value': { mastered: 'two', hist: null, review: 5 }, 'A1.add': { mastered: 9, placed: -1, hist: { 1: 'yes' }, review: { level: 3 } }, 'Z9.ghost': { mastered: 3, placed: 0, hist: {}, review: { level: 3, stage: 0, dueDay: 1 } } } }) },
      'pending-ghost': { [KEY]: JSON.stringify({ v: 1, skills: {}, pending: { rescue: { subskill: 'Z9.ghost', level: 2 }, detour: null, jump: null } }) },
      'pending-level-9': { [KEY]: JSON.stringify({ v: 1, skills: {}, pending: { rescue: null, detour: null, jump: { subskill: 'A1.add', level: 9, asked: 0, right: 0, at: now } } }) },
      'older-shape': { [KEY]: JSON.stringify({ v: 1, skills: { 'A1.place-value': { mastered: 2 }, 'A1.round-whole': { mastered: 1, hist: { 1: [true, true, true, true, true] } } } }) },
      'older-shape-v0': { [KEY]: JSON.stringify({ v: 0, settings: { weeklyTarget: 5 }, skills: { 'A1.place-value': { mastered: 4, placed: 3, hist: {}, review: null } }, log: [{ at: now - 3600e3, subskill: 'A1.place-value', level: 4, how: 'level' }] }) },
      'train-session-corrupt': { [TKEY]: JSON.stringify({ savedAt: now, sess: { items: [{ subskill: 'A1.add', level: 1, kind: 'frontier' }], i: 0, served: 0, total: 20 } }) },
      'train-session-ghost': { [TKEY]: JSON.stringify({ savedAt: now, sess: { id: 'x', key: 'train', mode: 'train', title: 'Train', items: [{ subskill: 'Z9.ghost', level: 1, kind: 'frontier' }, { subskill: 'A1.add', level: 1, kind: 'frontier' }], i: 0, served: 3, total: 20, stats: { answered: 3, firstRight: 3, levelUps: [], results: [] }, tries: 2, cur: { item: { subskill: 'A1.add', level: 1, kind: 'frontier' }, pending: false, problem: { pid: 'p', sub: 'A1.add', level: 1, prompt: 'Work out 2 + 2', answer: { value: '4' }, solution: [] }, tried: null } } }) },
      'train-session-not-json': { [TKEY]: '{{{' },
      'placement-junk': { [PKEY]: '"done"' },
    };
    for (const [name, store] of Object.entries(cases)) {
      const { page, context } = await L.page3(browser);
      await page.goto(BASE + '#nothing'); await page.waitForSelector('main h1, .card', { timeout: 15000 });
      await page.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, store);
      await page.goto(BASE + '#home'); await page.reload();
      const ok = await page.waitForSelector('.card.frontier, .card.error', { timeout: 15000 }).then(() => true).catch(() => false);
      const home = await L.mainText(page);
      const loaded = await page.evaluate(async () => { const m = await import('/src/ui/ctx.js'); const s = m.ctx.state; return { skills: Object.keys(s.skills || {}).length, wk: s.settings?.weeklyTarget, pending: s.pending }; });
      let train = '', trainErr = '';
      try {
        await L.startTrain(page);
        if (await page.locator('.card.error').count()) { trainErr = await page.locator('.card.error').innerText(); await L.shot(page, `s1-corrupt-${name}-train-error`); const b = page.locator('.card.error button'); if (await b.count()) { await b.first().click(); await page.waitForSelector('.problem .prompt', { timeout: 8000 }).catch(() => {}); } }
        const r = await L.answer(page, 'right'); train = r.verdict + ' ' + (await L.header(page)).hdr;
      } catch (e) { trainErr += ' ' + e.message.split('\n')[0]; await L.shot(page, `s1-corrupt-${name}-train-fail`); }
      let screens = [];
      for (const r of ['topics', 'settings', 'sprint', 'full?list=1', 'placement']) { await page.goto(BASE + '#' + r); await page.waitForTimeout(500); const t = await L.mainText(page); if (/went wrong|Couldn’t/.test(t)) screens.push(r + ': ' + t.slice(0, 80)); }
      const stored = await page.evaluate((k) => (localStorage.getItem(k) || '').slice(0, 90), KEY);
      const pe = page.errors.filter((e) => /pageerror/.test(e));
      const pass = ok && !/Couldn’t start/.test(home) && /Correct/.test(train) && !screens.length && !pe.length;
      L.log('corrupt:' + name, 'app starts, trains, other screens render', pass, { home: home.slice(0, 90), loaded, train, trainErr: trainErr.trim().slice(0, 160), screens, stored, warnings: page.errors.slice(0, 3) });
      if (!pass || /newer|older|not-json|ghost/.test(name)) await L.shot(page, `s1-corrupt-${name}`);
      await context.close();
    }
  } catch (e) { console.log('SCRIPT ERROR', e); L.log('script', 'error', false, e.stack); }
  finally { L.save('s1-out.json'); await browser.close(); srv.kill(); }
})();
