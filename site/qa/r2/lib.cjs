// QA round 2 helpers: serve the site, open a phone-sized page with a shiftable clock, answer by keypad taps.
const { chromium } = require('/opt/npm-tools/node_modules/playwright-core');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const SITE = path.resolve(__dirname, '../..');
const SHOTS = path.join(SITE, 'qa/shots-r2');
fs.mkdirSync(SHOTS, { recursive: true });

async function serve(port) {
  const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: SITE, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 900));
  return srv;
}
async function launch() { return chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); }

// clock offset (ms) read from localStorage at page start
const CLOCK = `(() => { const off = +localStorage.getItem('__qa_off') || 0; if (!off) return; const D = Date;
  class FD extends D { constructor(...a) { if (a.length === 0) super(D.now() + off); else super(...a); } static now() { return D.now() + off; } }
  window.Date = FD; })();
  (() => { const R = Math.random; window.__rand = []; Math.random = function () { const v = R(); window.__rand.push(v); if (window.__rand.length > 50) window.__rand.shift(); return v; }; })();`;

async function newPage(ctxOrBrowser, W = 390, H = 660, storage) {
  const context = await ctxOrBrowser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, storageState: storage });
  await context.addInitScript(CLOCK);
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') page.errors.push(m.type() + ': ' + m.text()); });
  page.on('dialog', (d) => { page.errors.push('dialog ' + d.type()); d.dismiss(); });
  return { context, page };
}

function plan(spec, value) {
  const A = []; let box = 0;
  const typeStr = (s) => {
    const m = /^(-?)([^/]+)\/([^/]+)$/.exec(s);
    const ks = (t) => [...t].map((c) => (c === '-' ? '−' : c));
    if (m) return [...(m[1] ? ['−'] : []), 'a/b', ...ks(m[2]), '→', ...ks(m[3]), '→'];
    return ks(s);
  };
  const one = (s) => { A.push({ box: box++ }); for (const k of typeStr(String(s))) A.push({ key: k }); };
  const stacked = (s, mixed) => {
    let t = String(s); const neg = t.startsWith('-'); if (neg) t = t.slice(1);
    const mm = /^(\d+) (\d+)\/(\d+)$/.exec(t); let w = null, a, b;
    if (mm) [w, a, b] = [mm[1], mm[2], mm[3]]; else if (/^\d+$/.test(t) && mixed) { w = t; a = ''; b = ''; } else [a, b] = t.split('/');
    if (mixed) { const i = box++; if (w) { A.push({ box: i }); for (const c of w) A.push({ key: c }); } }
    const ti = box++; if (a) { A.push({ box: ti }); for (const c of a) A.push({ key: c }); }
    const bi = box++; if (b) { A.push({ box: bi }); for (const c of b) A.push({ key: c }); }
    if (neg) { A.push({ box: mixed && w ? ti - 1 : ti }); A.push({ key: '±' }); }
  };
  const t = spec.type;
  if (t === 'integer' || t === 'decimal' || t === 'angle') one(value);
  else if (t === 'fraction') stacked(value, false);
  else if (t === 'mixed-number') stacked(value, true);
  else if (t === 'choice') for (const v of [].concat(value)) A.push({ choice: (spec.options || []).indexOf(v), text: v });
  else if (t === 'list') {
    const fixed = spec.labels ? spec.labels.length : spec.count === 'shown' || typeof spec.count === 'number' ? Number(typeof spec.count === 'number' ? spec.count : spec.n || 2) : null;
    if (fixed === null || (spec.count === 'shown' && !spec.n)) for (let i = 1; i < value.length; i++) A.push({ add: true });
    for (const v of value) one(v);
  } else if (t === 'template') {
    const b = value.boxes;
    if (spec.kind === 'digits') one(b.join(''));
    else if (spec.kind === 'prefix') { one(b[0]); A.push({ chip: b[1] === '' ? 'no prefix' : b[1] }); }
    else for (const v of b) { if (v === '') { box++; continue; } one(v); }
  } else if (t === 'expression') one(value);
  else throw new Error('no plan for type ' + t);
  return A;
}

function wrongPlan(spec, value) {
  if (spec.type === 'choice') {
    const opts = spec.options || []; const right = [].concat(value);
    const other = opts.findIndex((o) => !right.includes(o));
    if (Array.isArray(value)) return [...right.map((v) => ({ choice: opts.indexOf(v), text: v })), { choice: other, text: opts[other] }];
    return [{ choice: other, text: opts[other] }];
  }
  const A = plan(spec, value);
  for (let i = A.length - 1; i >= 0; i--) if (A[i].key && /^[0-9]$/.test(A[i].key)) { A[i] = { key: String((+A[i].key + 1) % 10) }; return A; }
  for (let i = A.length - 1; i >= 0; i--) if (A[i].key && /^[A-F]$/.test(A[i].key)) { A[i] = { key: A[i].key === 'A' ? 'B' : 'A' }; return A; }
  return A;
}

// current problem {value, spec, sub, level, where}
async function current(page) {
  return page.evaluate(async () => {
    const m = await import('/src/ui/ctx.js'); const c = m.ctx;
    const r = location.hash.replace('#', '').split('?')[0];
    if (r === 'full' && c.active.full) { const s = c.active.full; const st = s.fp.steps[s.step]; return st ? { value: st.answer.value, spec: st.spec, sub: st.subskill, where: 'full' } : null; }
    for (const k of ['train', 'practice', 'testout']) {
      const s = c.active[k]; if (s && s.cur && s.cur.problem && (r === k || (k === 'testout' && (r === 'topics' || r === 'placement')))) { const p = s.cur.problem; return { value: p.answer.value, spec: p.spec, sub: p.sub, level: p.level, kind: s.cur.item.kind, where: k, prompt: p.prompt, solution: p.solution, display: p.answer.display }; }
    }
    if (r === 'sprint') { // replay the recorded random seeds to find the shown problem
      const promptEl = document.querySelector('.problem .prompt'); if (!promptEl) return null;
      const { mathHTML } = await import('/src/ui/math.js'); const { problemId } = await import('/src/core/ids.js'); const { rngFor } = await import('/src/core/rng.js'); const { specFor } = await import('/src/core/spec.js');
      const sub = document.querySelector('.sub').textContent; // "<name> · Level n"
      const [name, lv] = sub.split(' · Level '); const level = +lv;
      const sk = c.skills.subskills.find((s) => s.name === name.trim());
      const mod = await m.topicModule(sk.topic); const g = mod.gens[sk.id];
      for (const r0 of window.__rand.slice().reverse()) {
        const seed = Math.floor(r0 * 2147483647); const pid = problemId(sk.id, g.version, level, seed);
        try { const p = g.build(level, g.draw(level, rngFor(pid))); if (mathHTML(p.prompt) === promptEl.innerHTML) return { value: p.answer.value, spec: specFor(c.skills, sk.id, level, p.answer.params), sub: sk.id, where: 'sprint' }; } catch {}
      }
      return null;
    }
    return null;
  });
}

async function doActions(page, acts) {
  const log = [];
  for (const a of acts) {
    if (a.box !== undefined) { const n = await page.locator('.answer-boxes .mi-box').count(); if (a.box >= n) throw new Error(`needs box ${a.box + 1}, page shows ${n}`); await page.locator('.answer-boxes .mi-box').nth(a.box).click(); log.push(`[box${a.box + 1}]`); }
    else if (a.add) { await page.locator('.answer-boxes .mi-add').click(); log.push('[+]'); }
    else if (a.choice !== undefined) { if (a.choice < 0) throw new Error('no option ' + a.text); await page.locator('.answer-boxes .mi-choice').nth(a.choice).click(); log.push(`[opt ${a.text}]`); }
    else if (a.chip) { await page.locator(`.answer-boxes .mi-toggle[aria-label="${a.chip}"]`).click(); log.push(`[chip ${a.chip}]`); }
    else if (a.key) {
      let btn = page.locator(`.mi-pad:not([hidden]) button[data-k="${a.key}"]`);
      if (!(await btn.count())) { const lay = page.locator('.mi-pad:not([hidden]) button[data-k="xy"], .mi-pad:not([hidden]) button[data-k="123"]'); if (await lay.count()) { await lay.first().click(); log.push('[layer]'); btn = page.locator(`.mi-pad:not([hidden]) button[data-k="${a.key}"]`); } }
      if (!(await btn.count())) throw new Error(`key "${a.key}" not on keypad`);
      await btn.first().click(); log.push(a.key);
    }
  }
  return log.join(' ');
}

async function clearBoxes(page) {
  const n = await page.locator('.answer-boxes .mi-box').count();
  for (let i = n - 1; i >= 0; i--) {
    await page.locator('.answer-boxes .mi-box').nth(i).click();
    for (let k = 0; k < 14; k++) { const del = page.locator('.mi-pad:not([hidden]) button[data-k="⌫"]'); if (!(await del.count())) break; await del.first().click(); }
  }
}

async function waitAnswerReady(page) {
  await page.waitForSelector('.problem .prompt, .step-prompt', { timeout: 10000 });
  await page.waitForSelector('.mi-pad:not([hidden]) button, .mi-inline-check, .answer-boxes .mi-choice', { timeout: 10000 });
}

async function pressCheck(page) {
  const chk = page.locator('.mi-pad:not([hidden]) button[data-k="Check"], .mi-inline-check, .mi-bar:not([hidden]) .mi-check');
  await chk.first().click();
  await Promise.race([page.waitForSelector('.fb .verdict', { timeout: 8000 }), page.waitForFunction(() => (document.querySelector('.inline-msg') || {}).textContent, null, { timeout: 8000 })]).catch(() => {});
}

// Answer the current problem. how: 'right' | 'wrong'. second: for a 2nd try ('right'|'wrong'|null)
async function answer(page, how, { clearFirst = false } = {}) {
  await waitAnswerReady(page);
  const p = await current(page);
  if (!p) throw new Error('no current problem');
  if (clearFirst) await clearBoxes(page);
  const acts = how === 'right' ? plan(p.spec, p.value) : wrongPlan(p.spec, p.value);
  const tokens = await doActions(page, acts);
  await pressCheck(page);
  const verdict = await page.evaluate(() => { const v = document.querySelector('.fb .verdict'); return v ? v.textContent.replace(/\s+/g, ' ').trim() : '(no card) ' + (document.querySelector('.inline-msg')?.textContent || ''); });
  const events = await page.locator('.fb p.event').allTextContents();
  const notes = await page.locator('.fb > p:not(.verdict):not(.event)').allTextContents();
  return { ...p, how, tokens, verdict, events, notes };
}

async function header(page) {
  return page.evaluate(() => ({
    hdr: document.querySelector('.hdr')?.textContent.replace(/\s+/g, ' ').trim(),
    sub: document.querySelector('.sub')?.textContent.trim(),
    tag: [...document.querySelectorAll('.tagline')].map((e) => e.textContent.trim()).join(' | '),
  }));
}

async function clickPrimary(page) { await page.locator('.fb button.btn.primary').first().click(); }

async function layout(page, where) {
  return page.evaluate((where) => {
    const bad = [];
    for (const el of document.querySelectorAll('*')) {
      const cs = getComputedStyle(el);
      if (cs.position === 'sticky') bad.push('sticky ' + el.className);
      if (cs.position === 'fixed') { const b = el.getBoundingClientRect(); if (b.height && Math.abs(b.bottom - innerHeight) > 1) bad.push('fixed not at bottom ' + el.className); }
    }
    const small = [...document.querySelectorAll('button, a, summary, .chip, input, textarea')].filter((b) => b.offsetParent && (b.getBoundingClientRect().height < 47.5 || b.getBoundingClientRect().width < 44)).map((b) => `${b.tagName}.${b.className}"${b.textContent.trim().slice(0, 16)}" ${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)}`);
    const over = [...document.querySelectorAll('main *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && getComputedStyle(e).overflowX === 'visible' && !e.closest('.solution,.side>div'); }).map((e) => `${e.tagName}.${e.className} right=${Math.round(e.getBoundingClientRect().right)}`).slice(0, 8);
    const hscroll = document.documentElement.scrollWidth > innerWidth + 1;
    const fsz = [...document.querySelectorAll('main p, main span, main a, main button, main summary, main li')].filter((e) => e.offsetParent && e.textContent.trim() && !e.closest('.katex')).map((e) => parseFloat(getComputedStyle(e).fontSize)).filter((x) => x < 20);
    return { where, bad, small: [...new Set(small)].slice(0, 12), over, hscroll, smallFont: fsz.length, scrollY: scrollY, docH: document.documentElement.scrollHeight };
  }, where);
}

async function shot(page, name, full = false) { await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: full }); return name + '.png'; }

module.exports = { serve, launch, newPage, plan, wrongPlan, current, doActions, answer, header, clickPrimary, layout, shot, SHOTS, SITE, waitAnswerReady, pressCheck, clearBoxes };

// Run a Train (or any) session to its end. decide({hdr, sub, tag, kind, n}, attempt) -> 'right'|'wrong'
async function sessionLoop(page, decide, label, { max = 60, shotOn = () => false, stopAfter = Infinity } = {}) {
  const trace = [];
  for (let n = 0; n < max && n < stopAfter; n++) {
    await page.waitForSelector('.problem .prompt, h1', { timeout: 10000 });
    const h1 = await page.evaluate(() => document.querySelector('main h1')?.textContent || '');
    if (/done|Test-out/.test(h1 || '') && !(await page.locator('.problem .prompt').count())) break;
    // error card w/o problem
    if (await page.locator('.card.error').count() && !(await page.locator('.problem .prompt').count())) {
      trace.push({ n, error: await page.locator('.card.error').textContent() });
      await shot(page, `${label}-${n}-error`);
      const skip = page.locator('.card.error button'); if (await skip.count()) { await skip.first().click(); continue; }
      await page.waitForTimeout(1500); continue;
    }
    await waitAnswerReady(page);
    const hd = await header(page);
    const info = { ...hd, n };
    const t = { n, ...hd, tries: [] };
    let att = 1;
    const how1 = decide(info, 1, await current(page));
    const r1 = await answer(page, how1);
    t.sub_id = r1.sub; t.level = r1.level; t.kind = r1.kind; t.prompt = r1.prompt; t.value = r1.value;
    t.tries.push({ how: how1, verdict: r1.verdict, events: r1.events, notes: r1.notes, tokens: r1.tokens });
    if (/no card/.test(r1.verdict)) { t.stuckInput = true; trace.push(t); await shot(page, `${label}-${n}-noinput`); break; }
    if (await page.locator('.fb button.btn.primary', { hasText: 'Try again' }).count()) {
      await clickPrimary(page);
      const how2 = decide(info, 2, null);
      const r2 = await answer(page, how2, { clearFirst: how2 === 'right' });
      t.tries.push({ how: how2, verdict: r2.verdict, events: r2.events, notes: r2.notes, tokens: r2.tokens });
    }
    t.solutionShown = await page.locator('.fb .solution').count() > 0;
    t.lay = await layout(page, 'feedback');
    if (shotOn(t)) t.shot = await shot(page, `${label}-${String(n).padStart(2, '0')}`);
    trace.push(t);
    console.log(`${label} #${n} ${t.hdr} | ${t.sub} | ${t.tag || '-'} | ${t.tries.map((x) => x.how[0] + ':' + x.verdict + (x.events.length ? ' {' + x.events.join(' / ') + '}' : '')).join(' ; ')}`);
    const nextBtn = page.locator('.fb button.btn.primary');
    if (!(await nextBtn.count())) { t.noNext = true; break; }
    await nextBtn.first().click();
  }
  return trace;
}
module.exports.sessionLoop = sessionLoop;
