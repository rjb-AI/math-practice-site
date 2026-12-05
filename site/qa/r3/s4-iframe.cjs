// Round 3 · the site inside a sandboxed iframe (like the Claude artifact viewer).
// Host page on one origin, site on another. Sandbox "allow-scripts allow-same-origin" and "allow-scripts" only,
// the site served plain (python http.server) and with Access-Control-Allow-Origin: * .   → qa/r3/s4-out.json
const L = require('./lib3.cjs');
const { spawn } = require('child_process');
const http = require('http');
(async () => {
  const PLAIN = 8858, CORS = 8859, HOST = 8860;
  const srv1 = await L.serve(PLAIN);
  const srv2 = spawn('python3', [require('path').join(__dirname, 'cors_server.py'), String(CORS), L.SITE], { stdio: 'ignore' });
  const host = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'); const src = u.searchParams.get('src'); const sb = u.searchParams.get('sb');
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(`<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;background:#000}iframe{border:0;width:100vw;height:100vh;display:block}</style></head><body><iframe ${sb === 'none' ? '' : `sandbox="${sb}"`} src="${src}"></iframe></body></html>`);
  }).listen(HOST, '127.0.0.1');
  await new Promise((r) => setTimeout(r, 900));
  const browser = await L.launch();
  try {
    for (const [name, port, sb] of [
      ['same-origin+scripts, plain server', PLAIN, 'allow-scripts allow-same-origin'],
      ['scripts only, plain server', PLAIN, 'allow-scripts'],
      ['scripts only, CORS server', CORS, 'allow-scripts'],
      ['same-origin+scripts+downloads+modals absent, CORS', CORS, 'allow-scripts allow-same-origin'],
    ]) {
      const { page, context } = await L.page3(browser);
      const all = []; page.on('console', (m) => all.push(m.type() + ': ' + m.text().slice(0, 160)));
      await page.goto(`http://127.0.0.1:${HOST}/?sb=${encodeURIComponent(sb)}&src=${encodeURIComponent(`http://127.0.0.1:${port}/index.html#home`)}`);
      await page.waitForTimeout(500);
      const fr = page.frames().find((f) => f !== page.mainFrame());
      const ok = await fr.waitForSelector('.card.frontier, .card.error', { timeout: 10000 }).then(() => true).catch(() => false);
      const txt = (await fr.evaluate(() => document.body.innerText).catch((e) => 'ERR ' + e.message)).replace(/\s+/g, ' ');
      const tag = name.replace(/[^a-z]+/gi, '-').toLowerCase();
      await L.shot(page, `s4-${tag}-home`);
      let train = '';
      // round-3 fix (R3-8): module scripts can't load here at all; the page must say so with a Try again button
      if (name === 'scripts only, plain server') {
        const t0 = Date.now(); await fr.waitForSelector('.card.error', { timeout: 10000 }).catch(() => {});
        L.log('iframe:' + name, 'shows "couldn’t start here" with Try again instead of an endless Loading', /couldn’t start here/.test(txt) && /Try again/.test(txt), { home: txt.slice(0, 200), storage: 'n/a', ms: Date.now() - t0 });
        await context.close(); continue;
      }
      if (ok) {
        try {
          await fr.locator('a.btn', { hasText: /^Train$/ }).click();
          const vs = [];
          for (let i = 0; i < 3; i++) { const r = await L.answer(fr, i === 1 ? 'wrong' : 'right'); vs.push(r.verdict); if (/Try again/.test(await fr.locator('.fb').innerText())) { await fr.locator('.fb button.btn.primary').first().click(); await L.answer(fr, 'right', { clearFirst: true }); } await fr.locator('.fb button.btn.primary').first().click(); }
          train = vs.join(' | ');
          await L.shot(page, `s4-${tag}-train`);
          await fr.evaluate(() => { location.hash = '#settings'; }); await fr.waitForSelector('textarea');
          await fr.locator('button', { hasText: 'Copy export' }).click(); await page.waitForTimeout(400);
          train += ' || export ' + (await fr.locator('textarea[readonly]').inputValue()).length + ' chars, msg: ' + (await fr.locator('#set-export .inline-msg').innerText());
          await fr.locator('button', { hasText: 'Erase all progress' }).click(); await fr.locator('button', { hasText: 'Yes, erase everything' }).click();
          train += ' || reset: ' + (await fr.locator('#set-reset').innerText()).replace(/\s+/g, ' ');
          await L.shot(page, `s4-${tag}-settings`, true);
        } catch (e) { train += ' FAILED ' + e.message.split('\n')[0]; }
      }
      const storage = await fr.evaluate(() => { try { return 'localStorage ok, keys=' + localStorage.length; } catch (e) { return 'localStorage throws ' + e.name; } }).catch((e) => 'eval failed ' + e.message.split('\n')[0]);
      const bad = all.filter((m) => /^error|alert|confirm|prompt|download|sandbox|Blocked/i.test(m));
      L.log('iframe:' + name, 'loads and trains', ok && /Correct/.test(train), { home: txt.slice(0, 120), train, storage, consoleErrors: bad.slice(0, 8), dialogs: page.dialogs, downloads: page.downloads });
      await context.close();
    }
  } catch (e) { console.log('SCRIPT ERROR', e); L.log('script', 'error', false, e.stack); }
  finally { L.save('s4-out.json'); await browser.close(); srv1.kill(); srv2.kill(); host.close(); }
})();
