// Round 3 · the 60-day learner in the browser, and performance (transfer, time to first problem, memory).
// Needs qa/r3/sim60-state.json (node qa/r3/sim60.mjs).   node qa/r3/s3-perf.cjs [learner] [perf]
const L = require('./lib3.cjs');
const fs = require('fs'); const path = require('path');
const KEY = 'math-practice.engine.v1';
const parts = process.argv.slice(2); const want = (p) => !parts.length || parts.includes(p);
const clockAt = (t) => `(() => { const off = ${t} - Date.now(); const D = Date; class FD extends D { constructor(...a) { if (a.length === 0) super(D.now() + off); else super(...a); } static now() { return D.now() + off; } } window.Date = FD; })();`;

(async () => {
  const PORT = 8855, BASE = `http://127.0.0.1:${PORT}/index.html`;
  const srv = await L.serve(PORT); const browser = await L.launch();
  const sim = fs.readFileSync(path.join(L.SITE, 'qa/r3/sim60-state.json'), 'utf8');
  try {
    if (want('learner')) {
      const day60 = new Date(2027, 0, 4 + 60, 19, 0, 0).getTime();
      // a "two years" variant: the log repeated to 12× its size
      const big = JSON.parse(sim); const lg = big.log; for (let i = 0; i < 11; i++) big.log = big.log.concat(lg.map((e) => ({ ...e, at: e.at - (i + 1) * 60 * 86400e3 })));
      for (const [name, state] of [['empty', null], ['60-days', sim], ['2-years-log', JSON.stringify(big)]]) {
        const { page, context } = await L.page3(browser, { init: [clockAt(day60)] });
        await page.goto(BASE + '#nothing'); await page.waitForSelector('main');
        await page.evaluate(([k, s]) => { localStorage.clear(); if (s) { localStorage.setItem(k, s); localStorage.setItem('mathPractice.placement.v1', '{"done":true}'); } }, [KEY, state]);
        const times = [];
        for (let i = 0; i < 3; i++) {
          await page.goto(BASE + '#home'); await page.reload(); await page.waitForSelector('.card.frontier');
          times.push(await page.evaluate(() => Math.round(performance.now())));
        }
        const home = await L.mainText(page);
        await L.shot(page, `s3-${name}-home`);
        L.log('learner:' + name, 'Home load (ms to Home rendered, 3 reloads) and text', null, { stateChars: state ? state.length : 0, times, home: home.slice(0, 260) });
        if (name !== 'empty') {
          await L.startTrain(page);
          let rnd = 12345; const rand = () => { rnd = (rnd * 1103515245 + 12345) % 2147483648; return rnd / 2147483648; };
          const tr = await L.sessionLoop(page, (info, att) => (rand() < (att === 1 ? 0.8 : 0.5) ? 'right' : 'wrong'), `s3-${name}`, { max: 25, shotOn: (t) => t.n === 0 });
          const kinds = {}; for (const t of tr) { const k = (t.tag || '').split(' ')[0] || 'frontier'; kinds[k] = (kinds[k] || 0) + 1; }
          const sum = await L.mainText(page);
          const fr = await page.evaluate(async () => { const m = await import('/src/ui/ctx.js'); return m.frontierList().slice(0, 4).map((f) => `${f.subskill}@${f.level}`); });
          const size = await page.evaluate((k) => localStorage.getItem(k).length, KEY);
          L.log('learner:' + name, 'one more Train session', tr.length === 20 && /Session done/.test(sum) && !page.errors.some((e) => /pageerror/.test(e)), { served: tr.length, kinds, topics: [...new Set(tr.map((t) => (t.sub_id || '').split('.')[0]))], summary: sum.slice(0, 200), frontier: fr, stateChars: size, errors: page.errors.slice(0, 4) });
          await L.shot(page, `s3-${name}-summary`);
        }
        await context.close();
      }
    }
    if (want('perf')) {
      // transfer on first load and per topic (no throttling, cache off)
      {
        const { page, context } = await L.page3(browser);
        const cdp = await context.newCDPSession(page); await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
        const files = new Map(); let bytes = 0;
        cdp.on('Network.responseReceived', (e) => files.set(e.requestId, { url: e.response.url.replace(/^https?:\/\/[^/]+\//, ''), size: 0 }));
        cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; const f = files.get(e.requestId); if (f) f.size = e.encodedDataLength; });
        await page.goto(BASE + '#home'); await page.waitForSelector('.card.frontier'); await page.waitForTimeout(500);
        const first = bytes; const firstN = files.size;
        const per = {};
        const skills = JSON.parse(fs.readFileSync(path.join(L.SITE, 'data/skills.json')));
        for (const t of ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10', 'F56']) {
          const subs = skills.subskills.filter((s) => s.topic === t);
          const b0 = bytes;
          await page.goto(BASE + `#practice?sub=${subs[0].id}&level=2`); await L.waitAnswerReady(page); await page.waitForTimeout(300);
          per[t] = Math.round((bytes - b0) / 1024 * 10) / 10;
        }
        const top = [...files.values()].sort((a, b) => b.size - a.size).slice(0, 12).map((f) => `${f.url} ${Math.round(f.size / 1024)} KB`);
        L.log('perf', 'first load transfer (to Home, uncompressed python server)', null, `${Math.round(first / 1024)} KB in ${firstN} requests`);
        L.log('perf', 'extra transfer for each topic’s first problem (KB)', null, per);
        L.log('perf', 'largest responses this visit', null, top);
        await context.close();
      }
      // time to first problem, cold and warm, unthrottled and Fast 3G
      for (const [name, cond] of [['local', null], ['fast-3g', { latency: 150, downloadThroughput: 200 * 1024, uploadThroughput: 90 * 1024 }]]) {
        const { page, context } = await L.page3(browser);
        const cdp = await context.newCDPSession(page); await cdp.send('Network.enable');
        if (cond) await cdp.send('Network.emulateNetworkConditions', { offline: false, ...cond });
        const r = [];
        for (const run of ['cold', 'warm', 'warm2']) {
          const t0 = Date.now();
          await page.goto(BASE + '#train?new=1'); await page.waitForSelector('.problem .prompt', { timeout: 120000 }); await page.waitForSelector('.mi-pad:not([hidden]) button', { timeout: 60000 });
          r.push(`${run} ${Date.now() - t0} ms`);
          await page.goto('about:blank');
        }
        L.log('perf', `time to first problem (${name})`, null, r.join(', '));
        await context.close();
      }
      // memory after a 20-problem session
      {
        const { page, context } = await L.page3(browser);
        const cdp = await context.newCDPSession(page); await cdp.send('Performance.enable');
        await page.goto(BASE + '#nothing'); await page.waitForSelector('main');
        await page.evaluate(() => { localStorage.clear(); localStorage.setItem('mathPractice.placement.v1', '{"done":true}'); });
        await page.goto(BASE + '#home'); await page.reload(); await page.waitForSelector('.card.frontier');
        const m = async () => { await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); const { metrics } = await cdp.send('Performance.getMetrics'); const g = (n) => metrics.find((x) => x.name === n)?.value; return { heapMB: +(g('JSHeapUsedSize') / 1048576).toFixed(1), nodes: g('Nodes'), listeners: g('JSEventListeners') }; };
        const m0 = await m();
        await L.startTrain(page);
        let k = 0; const tr = await L.sessionLoop(page, () => (k++ % 5 === 4 ? 'wrong' : 'right'), 's3-mem', { max: 25 });
        const m1 = await m();
        await page.goto(BASE + '#practice?sub=A7.number-line&level=3'); await L.waitAnswerReady(page);
        for (let i = 0; i < 20; i++) { await L.answer(page, 'right'); await L.clickPrimary(page); }
        const m2 = await m();
        L.log('perf', 'memory: Home → after a 20-problem Train → after 20 more in practice', null, { home: m0, afterTrain: m1, afterPractice: m2, served: tr.length });
        await context.close();
      }
    }
  } catch (e) { console.log('SCRIPT ERROR', e); L.log('script', 'error', false, e.stack); }
  finally { L.save('s3-out' + (parts.length ? '-' + parts.join('-') : '') + '.json'); await browser.close(); srv.kill(); }
})();
