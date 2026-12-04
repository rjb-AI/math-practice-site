// Browser check of src/input/demo.html with Playwright + system Chrome.
// Run: node tests/input/render.e2e.cjs   (from site/). Screenshots go to tests/input/shots/.
const { chromium } = require('/opt/npm-tools/node_modules/playwright-core');
const http = require('http');
const fs = require('fs');
const path = require('path');

const SITE = path.resolve(__dirname, '../..');
const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(SITE, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(SITE) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

const IDS = ['integer', 'decimal', 'fraction', 'mixed', 'choice', 'choice-multi', 'list', 'list-labels', 'expression', 'expression-vir', 'angle', 'angle-rad',
  'complex-rect', 'complex-polar', 'complex-any', 'interval', 'point', 'vector', 'tpl-factor', 'tpl-sci', 'tpl-forms', 'tpl-prefix', 'tpl-log', 'tpl-hex', 'tpl-matrix', 'parts', 'graph-fallback'];
const SIZES = [[390, 660], [375, 550]];

// keys pressed on the on-screen keypad, then the expected getValue()
const TYPING = {
  integer: [['−', '4'], '"-4"'],
  fraction: [['5', '↓', '6'], '"5/6"'],
  mixed: [['4', '→', '7', '↓', '1', '2', '±'], '"-4 7/12"'],
  expression: [['2', 'x', '^', '2', '→', '+', '5', 'x', '−', '3'], '"2*x^2+5*x-3"'],
  'expression-vir': [['a/b', 'V', '→', 'xy', 'I'], '"(V)/(I)"'],
  angle: [['3', '5', '.', '5', '°'], '"35.5"'],
  'complex-rect': [['5', '→', '1'], '"5+1j"'],
  interval: [['7', '→', '∞'], '"(7, inf)"'],
  point: [['3', '→', '−', '1'], '["3","-1"]'],
  'tpl-factor': [['2', '→', '1', '→', '1', '→', '3'], '{"boxes":["2","1","1","3"]}'],
  'tpl-hex': [['1', '2', 'C'], '{"boxes":["12C"]}'],
  list: [['a/b', '2', '→', '3'], '["2/3"]'],
};

(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}/src/input/demo.html`;
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const fails = [];
  let checks = 0;
  for (const [vw, vh] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    for (const id of IDS) {
      const page = await ctx.newPage();
      const errs = [];
      page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
      page.on('pageerror', (e) => errs.push(String(e)));
      await page.goto(`${base}?only=${id}`);
      await page.waitForFunction(() => window.__mounts);
      await page.evaluate(() => document.fonts.ready);
      // typing
      if (TYPING[id]) {
        for (const k of TYPING[id][0]) await page.click(`.mi-pad:not([hidden]) button[data-k="${k}"]`);
        const v = await page.evaluate((i) => JSON.stringify(window.__mounts[i].getValue()), id);
        checks++;
        if (v !== TYPING[id][1]) fails.push(`${id} ${vw}x${vh}: typed value ${v}, expected ${TYPING[id][1]}`);
      }
      if (id === 'choice') { await page.click('.mi-choice >> text="<"'); }
      const m = await page.evaluate(() => {
        const pad = document.querySelector('.mi-pad:not([hidden])');
        const padTop = pad ? pad.getBoundingClientRect().top : innerHeight;
        const area = document.querySelector('.mi-area').getBoundingClientRect();
        const act = document.querySelector('.mi-box.mi-active');
        const strip = pad && pad.querySelector('.mi-strip');
        const keys = pad ? [...pad.querySelectorAll('.mi-key')].map((k) => k.getBoundingClientRect().height) : [];
        const sk = pad ? [...pad.querySelectorAll('.mi-skey')].map((k) => k.getBoundingClientRect().height) : [];
        const boxes = [...document.querySelectorAll('.mi-box, .mi-choice, .mi-brk, .mi-toggle, .mi-word')].map((b) => b.getBoundingClientRect());
        return {
          padH: pad ? Math.round(pad.getBoundingClientRect().height) : 0, padTop,
          areaH: Math.round(area.height), freeAbove: Math.round(padTop), areaTop: area.top, areaBottom: area.bottom,
          active: act ? { top: act.getBoundingClientRect().top, bottom: act.getBoundingClientRect().bottom } : null,
          stripOverflow: strip ? strip.scrollWidth > strip.clientWidth : false,
          minKey: Math.min(...keys, 99), minStrip: Math.min(...sk, 99),
          wide: boxes.filter((r) => r.right > innerWidth + 0.5 || r.left < -0.5).length,
          minTarget: Math.min(...boxes.map((r) => r.height), 99),
          docW: document.documentElement.scrollWidth,
          fixedTop: [...document.querySelectorAll('*')].filter((e) => { const s = getComputedStyle(e); return (s.position === 'fixed' || s.position === 'sticky') && !e.classList.contains('mi-pad') && !e.classList.contains('mi-bar'); }).length,
        };
      });
      checks++;
      const tag = `${id} ${vw}x${vh}`;
      if (errs.length) fails.push(`${tag}: console errors ${errs.join(' | ')}`);
      if (m.padH > 301) fails.push(`${tag}: keypad ${m.padH}px > 301`);
      if (m.stripOverflow) fails.push(`${tag}: strip overflows`);
      if (m.padH && m.minKey < 48) fails.push(`${tag}: key < 48px`);
      if (m.padH && m.minStrip < 44) fails.push(`${tag}: strip key < 44px`);
      if (m.minTarget < 44) fails.push(`${tag}: a target < 44px (${m.minTarget})`);
      if (m.wide) fails.push(`${tag}: ${m.wide} boxes/buttons off the side`);
      if (m.docW > vw) fails.push(`${tag}: page scrolls sideways (${m.docW})`);
      if (m.fixedTop) fails.push(`${tag}: other fixed/sticky elements`);
      if (m.active && (m.active.bottom > m.padTop - 4 || m.active.top < 0)) fails.push(`${tag}: active box hidden (${JSON.stringify(m.active)}, padTop ${m.padTop})`);
      // whole answer area vs free space (informational for tall multi-part answers)
      const fit = m.areaH <= m.freeAbove - 8;
      if (fit && m.padH && (m.areaBottom > m.padTop - 4 || m.areaTop < 0)) fails.push(`${tag}: answer area not fully above the keypad`);
      console.log(`${tag.padEnd(26)} pad ${m.padH} area ${m.areaH}/${m.freeAbove - 8} ${fit ? 'fits' : 'SCROLLS'}`);
      await page.screenshot({ path: path.join(SHOTS, `${id}_${vw}x${vh}.png`) });
      await page.close();
    }
    // the full demo page, and the hidden-keypad bar
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto(base);
    await page.waitForFunction(() => window.__mounts);
    await page.screenshot({ path: path.join(SHOTS, `all_${vw}x${vh}.png`), fullPage: false });
    await page.click('#s-expression .mi-box');
    await page.click('.mi-pad:not([hidden]) button[data-k="xy"]');
    await page.screenshot({ path: path.join(SHOTS, `all-xy_${vw}x${vh}.png`) });
    await page.click('.mi-pad:not([hidden]) button[data-k="▾"]');
    const barH = await page.evaluate(() => { const b = [...document.querySelectorAll('.mi-bar')].find((x) => !x.hidden); return b ? b.getBoundingClientRect().height : 0; });
    if (barH < 48 || barH > 60) fails.push(`bar ${vw}x${vh}: height ${barH}`);
    await page.screenshot({ path: path.join(SHOTS, `all-hidden_${vw}x${vh}.png`) });
    const visiblePads = await page.evaluate(() => [...document.querySelectorAll('.mi-pad')].filter((p) => !p.hidden).length);
    if (visiblePads !== 0) fails.push(`all ${vw}x${vh}: ${visiblePads} keypads visible after hide`);
    if (errs.length) fails.push(`all ${vw}x${vh}: ${errs.join(' | ')}`);
    checks += 2;
    await ctx.close();
  }
  await browser.close();
  server.close();
  console.log(fails.length ? `FAIL (${fails.length})\n` + fails.join('\n') : `ALL ${checks} BROWSER CHECKS PASS`);
  process.exit(fails.length ? 1 : 0);
})();
