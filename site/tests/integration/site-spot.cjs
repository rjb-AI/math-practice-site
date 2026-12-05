// Spot-check of the integrated site: open free practice for a sub-skill, read the live problem's answer,
// enter it by clicking the on-screen keypad, press Check and read the verdict. Screenshots in
// tests/integration/shots/. Usage: node tests/integration/site-spot.cjs
const { chromium } = require('/opt/npm-tools/node_modules/playwright-core');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const SITE = path.resolve(__dirname, '../..');
const SHOTS = path.join(__dirname, 'shots');
const PORT = 8793;
const BASE = `http://127.0.0.1:${PORT}/index.html`;
fs.mkdirSync(SHOTS, { recursive: true });

const TARGETS = [
  ['A10.hex-dec', 1, 'integer'], ['A10.dec-to-bin', 1, 'digits template (object pattern)'], ['A10.bin-hex', 2, 'digits template (string pattern)'],
  ['A4.frac-to-recurring', 1, 'recurring template'], ['A6.unit-rate', 1, 'decimal 2 dp, money context'], ['A6.share', 1, 'list of 2 (money)'],
  ['A5.simple-interest', 2, 'decimal money:true'], ['A8.standard-form', 1, 'standard-form template (alg boxes)'],
  ['A3.improper-to-mixed', 1, 'mixed number'], ['A7.signed-fractions', 4, 'signed mixed number'], ['A3.compare', 1, 'choice'],
  ['A2.divisibility', 2, 'multi choice'], ['A2.list-factors', 1, 'unordered list (+ add another)'], ['A3.order', 1, 'ordered list count shown'],
  ['A1.long-div', 2, 'boxes template'], ['A9.eng-notation', 1, 'prefix template'], ['A8.surd-simplify', 1, 'surd template'],
  ['A4.round-dp', 2, 'decimal dp asked'],
  // algebra release: typed with real keypad clicks (^, √ and a/b slots left with →; interval brackets, ∪ pieces, ±∞)
  ['B16.double-brackets', 2, 'expanded expression'], ['B17.fully', 2, 'factorised expression'],
  ['B19.quad-ineq', 1, 'interval (quadratic inequality)'], ['B15.elimination', 2, 'simultaneous-equation point'],
  ['B21.surd-mult', 2, 'surd template _ + _√_'], ['B22.mod-greater', 2, 'modulus inequality (union of intervals)'],
  ['B12.rearrange', 4, 'formula with √ and a/b'],
];
let K = null; // tests/integration/keys.mjs (the same key sequences as roundtrip.mjs)

// Turn (spec, value) into UI actions, following the widget order of src/input/index.js.
function plan(spec, value) {
  const A = []; let box = 0;
  const typeStr = (s, alg) => (alg ? K.keysForExpr(s) : K.keysForNumber(s)); // keys for one num/alg box
  const one = (s, alg) => { A.push({ box: box++ }); for (const k of typeStr(String(s), alg)) A.push({ key: k }); };
  const stacked = (s, mixed) => {
    let t = String(s); const neg = t.startsWith('-'); if (neg) t = t.slice(1);
    const mm = /^(\d+) (\d+)\/(\d+)$/.exec(t); let w = null, a, b;
    if (mm) [w, a, b] = [mm[1], mm[2], mm[3]]; else [a, b] = t.split('/');
    if (mixed) { const i = box++; if (w) { A.push({ box: i }); for (const c of w) A.push({ key: c }); } }
    const ti = box++; A.push({ box: ti }); for (const c of a) A.push({ key: c });
    const bi = box++; if (b) { A.push({ box: bi }); for (const c of b) A.push({ key: c }); }
    if (neg) { A.push({ box: ti }); A.push({ key: '±' }); }
  };
  const t = spec.type;
  if (t === 'integer' || t === 'decimal' || t === 'angle') one(value);
  else if (t === 'expression') one(value, true);
  else if (t === 'point' || t === 'vector') for (const v of value) one(v);
  else if (t === 'interval') {
    const ps = String(value).split(/\s*U\s*/).map((q) => /^([[(])\s*(.*?)\s*,\s*(.*?)\s*([\])])$/.exec(q.trim()));
    for (let i = 1; i < ps.length; i++) A.push({ add: true }); // "+ ∪ another piece"
    ps.forEach((m, i) => {
      if (m[1] === '[') A.push({ brk: 2 * i, text: '[' }); // the toggles start as ( and )
      if (m[4] === ']') A.push({ brk: 2 * i + 1, text: ']' });
      one(m[2]); one(m[3]);
    });
  }
  else if (t === 'fraction') stacked(value, false);
  else if (t === 'mixed-number') stacked(value, true);
  else if (t === 'choice') for (const v of [].concat(value)) A.push({ choice: (spec.options || []).indexOf(v), text: v });
  else if (t === 'list') {
    const fixed = spec.labels ? spec.labels.length : spec.count === 'shown' || typeof spec.count === 'number' ? Number(typeof spec.count === 'number' ? spec.count : spec.n || 2) : null;
    if (fixed === null) for (let i = 1; i < value.length; i++) A.push({ add: true });
    for (const v of value) { if (spec.items.type === 'fraction' || spec.items.type === 'mixed-number') one(v); else one(v); }
  } else if (t === 'template') {
    const b = value.boxes;
    if (spec.kind === 'digits') { one(b.join('')); }
    else if (spec.kind === 'prefix') { one(b[0], false); A.push({ chip: b[1] === '' ? 'no prefix' : b[1] }); }
    else for (const v of b) { if (v === '') { box++; continue; } one(v, spec.kind === 'expr'); }
  }
  return A;
}

async function main() {
  K = await import(path.join(SITE, 'tests/integration/keys.mjs'));
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: SITE, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 900));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const results = [];
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, hasTouch: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(BASE + '#home');
    await page.evaluate(() => localStorage.clear());
    for (const [sub, level, what] of TARGETS) {
      const errs0 = errors.length;
      const r = { sub, level, what };
      try {
        await page.goto(`${BASE}#practice?sub=${encodeURIComponent(sub)}&level=${level}`);
        await page.reload();
        await page.waitForSelector('.problem .prompt', { timeout: 8000 });
        await page.waitForSelector('.mi-pad:not([hidden]) button, .mi-inline-check', { timeout: 8000 });
        const p = await page.evaluate(async () => { const m = await import('/src/ui/ctx.js'); const s = m.ctx.active.practice; const p = s.cur.problem; return { pid: p.pid, value: p.answer.value, spec: p.spec, prompt: p.prompt }; });
        Object.assign(r, { pid: p.pid, value: p.value, prompt: p.prompt.slice(0, 110) });
        r.boxes = await page.locator('.answer-boxes .mi-box').count();
        const acts = plan(p.spec, p.value);
        const log = [];
        for (const a of acts) {
          if (a.box !== undefined) { const n = await page.locator('.answer-boxes .mi-box').count(); if (a.box >= n) throw new Error(`needs box ${a.box + 1} but the page shows ${n}`); await page.locator('.answer-boxes .mi-box').nth(a.box).click(); log.push(`[box${a.box + 1}]`); }
          else if (a.brk !== undefined) { await page.locator('.answer-boxes .mi-brk').nth(a.brk).click(); log.push(`[${a.text}]`); }
          else if (a.add) { await page.locator('.answer-boxes .mi-add').click(); log.push('[+add]'); }
          else if (a.choice !== undefined) { if (a.choice < 0) throw new Error(`no option ${a.text}`); await page.locator('.answer-boxes .mi-choice').nth(a.choice).click(); log.push(`[opt ${a.text}]`); }
          else if (a.chip) { await page.locator(`.answer-boxes .mi-toggle[aria-label="${a.chip}"]`).click(); log.push(`[chip ${a.chip}]`); }
          else if (a.key) {
            let btn = page.locator(`.mi-pad:not([hidden]) button[data-k="${a.key}"]`);
            if (!(await btn.count())) { // algebra pad: switch layer
              const lay = page.locator('.mi-pad:not([hidden]) button[data-k="xy"], .mi-pad:not([hidden]) button[data-k="123"]');
              if (await lay.count()) { await lay.first().click(); log.push('[layer]'); btn = page.locator(`.mi-pad:not([hidden]) button[data-k="${a.key}"]`); }
            }
            if (!(await btn.count())) throw new Error(`key "${a.key}" is not on the keypad`);
            await btn.first().click(); log.push(a.key);
          }
        }
        r.tokens = log.join(' ');
        await page.screenshot({ path: path.join(SHOTS, `${sub}-L${level}-entered.png`) });
        const chk = page.locator('.mi-pad:not([hidden]) button[data-k="Check"], .mi-inline-check, .mi-bar:not([hidden]) .mi-check');
        await chk.first().click();
        await Promise.race([page.waitForSelector('.fb .verdict', { timeout: 6000 }), page.waitForFunction(() => (document.querySelector('.inline-msg') || {}).textContent, null, { timeout: 6000 })]).catch(() => {});
        r.verdict = (await page.locator('.fb .verdict').count()) ? (await page.textContent('.fb .verdict')).replace(/\s+/g, ' ').trim() : `(no card) ${await page.textContent('.inline-msg').catch(() => '')}`;
        r.note = (await page.locator('.fb p:not(.verdict)').count()) ? (await page.locator('.fb p:not(.verdict)').first().textContent()) : '';
        await page.screenshot({ path: path.join(SHOTS, `${sub}-L${level}-verdict.png`), fullPage: false });
      } catch (e) {
        r.verdict = 'ERROR'; r.error = e.message.split('\n')[0];
        await page.screenshot({ path: path.join(SHOTS, `${sub}-L${level}-error.png`) }).catch(() => {});
      }
      r.pageErrors = errors.slice(errs0);
      r.pass = /Correct/.test(r.verdict || '');
      results.push(r);
      console.log(`${r.pass ? 'PASS' : 'FAIL'} ${sub} L${level} (${what}) value=${JSON.stringify(r.value)} boxes=${r.boxes} tokens="${r.tokens || ''}" → ${r.verdict}${r.error ? ' :: ' + r.error : ''}${r.note ? ' :: ' + r.note : ''}${r.pageErrors.length ? ' :: errors ' + r.pageErrors.join(' | ') : ''}`);
    }
  } finally { await browser.close(); srv.kill(); }
  fs.writeFileSync(path.join(SHOTS, 'results.json'), JSON.stringify(results, null, 1));
  const n = results.filter((r) => r.pass).length;
  console.log(`\n${n}/${results.length} spot checks Correct`);
}
main().catch((e) => { console.error(e); process.exit(2); });
