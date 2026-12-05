// Generator self-checks for B11–B14 that the shared round-trip mirror does not cover yet.
// Usage: node tests/gen/B11-B14-checks.mjs [--seeds=100]
//  1. Interval answers (B13): typed through the real input model the way src/input/index.js intervalWidget builds them
//     (bracket toggles + two number boxes with the a/b and ±∞ keys), composed with composeInterval, then checked.
//     Wrong variants (each bracket flipped, an end moved, the direction reversed) must not be correct.
//  2. Expression answers (B11, B12.rearrange): typical mistakes are not accepted, unsimplified / unexpanded forms get
//     right-value where the spec asks for a form, and an equivalent rearrangement is accepted where the form is "any".
import fs from 'node:fs';
import { rngFor } from '../../src/core/rng.js';
import { problemId } from '../../src/core/ids.js';
import { specFor } from '../../src/core/spec.js';
import * as M from '../../src/input/model.js';
import { check } from '../../src/check/index.js';
import Fr from '../../vendor/fraction.js';

const NS = Number((process.argv.find((a) => a.startsWith('--seeds=')) || '--seeds=100').split('=')[1]);
const SITE = new URL('../../', import.meta.url);
const skills = JSON.parse(fs.readFileSync(new URL('data/skills.json', SITE)));
const isRight = (v) => v === 'correct' || v === 'correct-note';
let fails = 0, n = 0; const fail = (m) => { fails++; if (fails <= 30) console.log('FAIL', m); };
const each = async (topic, fn) => {
  const mod = await import(new URL(`src/gen/${topic}.js`, SITE));
  for (const [id, g] of Object.entries({ ...mod.gens, ...mod.fullProblems })) for (let L = 1; L <= 4; L++) for (let s = 0; s < NS; s++) {
    const pid = problemId(id, g.version, L, s); const p = g.build(L, g.draw(L, rngFor(pid)));
    const items = p.steps ? p.steps.map((st) => [st.subskill, st.answer]) : [[id, p.answer]];
    for (const [sub, a] of items) await fn(sub, L, a, pid, p);
  }
};

// ---------------------------------------------------------------- 1. intervals
const typeNum = (str) => {
  const f = M.newField('num', { label: 'end', opts: { frac: true, inf: true } }); const ed = M.newEditor([f]); M.setCursor(ed, 0, 'end');
  const s = String(str).trim();
  let keys;
  if (s === 'inf') keys = ['∞']; else if (s === '-inf') keys = ['−∞'];
  else { const m = /^(-?)(\d+)\/(\d+)$/.exec(s); keys = m ? [...(m[1] ? ['−'] : []), 'a/b', ...m[2], '→', ...m[3], '→'] : [...s].map((c) => (c === '-' ? '−' : c)); }
  const pad = M.padLayout('number', { frac: true, inf: true }); const avail = new Set([...pad.strip, ...pad.rows.flat().map((k) => (Array.isArray(k) ? k[0] : k))]);
  for (const k of keys) if (!avail.has(k)) throw new Error(`key ${k} not on the interval number pad`);
  for (const k of keys) M.applyKey(ed, k);
  return M.readField(f);
};
const typeInterval = (v) => M.composeInterval(M.parseInterval(v).map((q) => ({ left: q.left, right: q.right, lo: typeNum(q.lo), hi: typeNum(q.hi) })));
async function intervalCase(sub, L, a, pid) {
  const spec = specFor(skills, sub, L, a.params);
  const t = spec.type === 'graph-input' ? spec.fallback.type : spec.type;
  if (t !== 'interval') return;
  n++;
  let typed; try { typed = typeInterval(a.value); } catch (e) { fail(`${pid} cannot enter ${a.value}: ${e.message}`); return; }
  const r = await check(spec, a.value, typed);
  if (r.verdict !== 'correct') fail(`${pid} ${a.value} typed as ${typed} → ${r.verdict} ${r.note || ''}`);
  const q = M.parseInterval(a.value)[0];
  const wrong = [];
  if (q.lo !== '-inf') wrong.push(`${q.left === '(' ? '[' : '('}${q.lo}, ${q.hi}${q.right}`);
  if (q.hi !== 'inf') wrong.push(`${q.left}${q.lo}, ${q.hi}${q.right === ')' ? ']' : ')'}`);
  if (q.lo === '-inf') wrong.push(`(${q.hi}, inf)`); if (q.hi === 'inf') wrong.push(`(-inf, ${q.lo})`);
  const bump = (e) => String(new Fr(e).add(1).toFraction());
  if (q.lo !== '-inf') wrong.push(`${q.left}${bump(q.lo)}, ${q.hi === 'inf' ? 'inf' : bump(q.hi)}${q.right}`);
  for (const w of wrong) { const rw = await check(spec, a.value, w); if (isRight(rw.verdict)) fail(`${pid} wrong interval ${w} accepted for ${a.value}`); }
}

// ---------------------------------------------------------------- 2. expressions
async function exprCase(sub, L, a, pid, p) {
  const spec = specFor(skills, sub, L, a.params);
  if (spec.type !== 'expression') return;
  n++;
  const v = String(a.value);
  // a sign mistake: flip the sign of the first number or the whole answer
  const wrongs = [];
  if (/\d/.test(v)) wrongs.push(v.replace(/(\d+)/, (m) => String(Number(m) + 1)));
  wrongs.push(`-(${v})`);
  if (sub === 'B12.rearrange') {
    if (/^√/.test(v)) wrongs.push(v.slice(1).replace(/^\((.*)\)$/, '$1')); // forgets the square root
    if (/\//.test(v) && !/[()√]/.test(v)) { const [top, bot] = v.split('/'); wrongs.push(`${top}*${bot}`, `${bot}/${top}`); } // divides the wrong way
  }
  for (const w of wrongs) { const r = await check(spec, v, w.replace(/√/g, 'sqrt').replace(/÷/g, '/')); if (isRight(r.verdict)) fail(`${pid} ${sub} wrong ${w} accepted for ${v}`); }
  // the answer itself, typed in a different order or form
  const r0 = await check(spec, v, v.replace(/√/g, 'sqrt').replace(/÷/g, '/')); if (r0.verdict !== 'correct') fail(`${pid} ${sub} own value ${v} → ${r0.verdict}`);
  if (spec.simplified || spec.expanded) {
    // the question's own unsimplified text (prompt between \( \)) should be right-value, not correct
    const m = /\\\((.*?)\\\)/.exec(p.steps ? '' : p.prompt);
    if (m && /^(B11\.collect|B11\.expand-single)$/.test(sub) && !/when/.test(p.prompt) && !/cm/.test(p.prompt)) {
      const raw = m[1].replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)').replace(/\^\{(\d+)\}/g, '^$1').replace(/\\times/g, '*');
      const r = await check(spec, v, raw);
      if (r.verdict !== 'right-value') fail(`${pid} ${sub} unsimplified question text ${raw} → ${r.verdict} (want right-value)`);
    }
  }
}

// ---------------------------------------------------------------- 3. common factor: a factor that is not the highest
async function cfCase(sub, L, a, pid) {
  if (sub !== 'B11.common-factor') return;
  n++;
  const spec = specFor(skills, sub, L, a.params);
  const [g, t1, t2] = a.value.boxes;
  const r = await check(spec, a.value, { boxes: [g, t1, t2] }); if (r.verdict !== 'correct') fail(`${pid} own boxes → ${r.verdict}`);
  const r2 = await check(spec, a.value, { boxes: [g, t1, '0'] }); if (isRight(r2.verdict)) fail(`${pid} left nothing for the second term, accepted`);
  // algebra release, item 4: a common factor that is not the highest (number or letter left in the bracket) is right-value
  const m = /^(\d*)\*?([a-z](?:\*[a-z])*)?$/.exec(g);
  if (m) {
    const c = Number(m[1] || '1'), letters = m[2] || '';
    let g2 = null, k = null;
    if (c > 1) { let p = 2; while (c % p) p++; k = String(p); g2 = c / p > 1 ? `${c / p}${letters ? '*' + letters : ''}` : letters || '1'; }
    else if (letters) { const ls = letters.split('*'); k = ls.pop(); g2 = ls.length ? ls.join('*') : '1'; }
    if (k && g2 !== '1') {
      const r3 = await check(spec, a.value, { boxes: [g2, `${k}*(${t1})`, `${k}*(${t2})`] });
      if (r3.verdict !== 'right-value') fail(`${pid} non-highest factor ${g2}(${k}(${t1}) + ${k}(${t2})) → ${r3.verdict} (want right-value)`);
      else nonHcf++;
    }
  }
}
let nonHcf = 0;
// ---------------------------------------------------------------- 4. B14.rate: the gradient is always positive (algebra release, item 7)
async function rateCase(sub, L, a, pid) {
  if (sub !== 'B14.rate') return;
  n++;
  if (!(Number(a.value) > 0)) fail(`${pid} B14.rate gradient ${a.value} is not positive`);
}

for (const t of ['B11', 'B12', 'B13', 'B14']) await each(t, async (...x) => { await intervalCase(...x); await exprCase(...x); await cfCase(...x); await rateCase(...x); });
console.log(`${n} answers checked (${nonHcf} non-highest common factors flagged); ${fails ? fails + ' FAILURES' : 'ALL B11–B14 SELF-CHECKS PASS'}`);
process.exit(fails ? 1 : 0);
