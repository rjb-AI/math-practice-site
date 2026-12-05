// Template answers: numbers in boxes inside a fixed pattern (Topic Map §2, "How template boxes are compared").
import { digitsPattern } from '../core/spec.js';
import { Fr, Unreadable, readReal, compareNumber, gcdB, squareFree, normWord, rv, parseDecimal } from './num.js';

export const boxesOf = (v) => {
  if (Array.isArray(v)) return v.map((x) => (x === null || x === undefined ? '' : String(x)));
  if (v && Array.isArray(v.boxes)) return boxesOf(v.boxes);
  return null;
};
// Fold box verdicts: any wrong → wrong; else the first right-value; else the first note.
export function fold(results) {
  if (results.some((r) => r.verdict === 'wrong')) {
    const u = results.find((r) => r.unreadable); return u || { verdict: 'wrong' };
  }
  const f = results.find((r) => r.verdict === 'right-value'); if (f) return { verdict: 'right-value', note: f.note };
  const n = results.find((r) => r.verdict === 'correct-note'); if (n) return { verdict: 'correct-note', note: n.note };
  return { verdict: 'correct' };
}
const isNumeric = (s) => { try { readReal(s); return true; } catch (e) { return false; } };
const hasLetters = (s) => /[A-Za-zθπ√]/.test(String(s).replace(/pi|sqrt/g, ''));
const isWord = (s) => /^[A-Za-z' -]*[A-Za-z]{3,}[A-Za-z' -]*$/.test(String(s).trim()) && !/^(pi|sqrt)$/.test(String(s).trim());
export const boxNeedsMath = (s) => !isWord(s) && /[A-Za-zθ]/.test(String(s).replace(/\b(pi|sqrt|inf)\b/g, ''));

// ---------- kind = boxes (and matrix) ----------
function compareBox(ctx, spec, e, t) {
  e = e.trim(); t = t.trim();
  if (e === '' || t === '') return e === t ? { verdict: 'correct' } : { verdict: 'wrong' };
  if (normWord(e) === normWord(t)) return { verdict: 'correct' };
  if (isWord(e)) return { verdict: 'wrong' }; // a choice box such as {clockwise / anticlockwise}
  if (isNumeric(e) && !boxNeedsMath(e)) {
    // Exact expected numbers (integers, decimals, fractions) are compared exactly unless the spec states a
    // rounding (sf/dp). The 3 sf default (Map §2) is only for values that are not exact (√, π).
    const ev = readReal(e);
    const acc = spec.dp !== undefined && spec.dp !== null && spec.dp !== 'asked' ? { dp: Number(spec.dp) } : spec.sf !== undefined && spec.sf !== null && spec.sf !== 'asked' ? { sf: Number(spec.sf) } : {};
    try { return compareNumber(ev, t, { simplest: true, ...acc, defaultSf: ev.q ? undefined : 3, exact: false }); }
    catch (err) { if (err.unreadable) return { verdict: 'wrong', note: err.message, unreadable: true }; throw err; }
  }
  if (boxNeedsMath(e) && ctx.math) return ctx.exprBox(e, t);
  return normWord(e) === normWord(t) ? { verdict: 'correct' } : { verdict: 'wrong' };
}
function boxesKind(ctx, spec, eb, tb) {
  const free = String(spec.unordered || '').split(',').map((x) => parseInt(x, 10) - 1).filter((x) => x >= 0 && x < eb.length);
  const perms = permutations(free);
  let best = null;
  for (const p of perms) {
    const map = eb.map((_, i) => i); free.forEach((pos, k) => { map[pos] = p[k]; });
    const r = fold(eb.map((e, i) => compareBox(ctx, spec, e, tb[map[i]])));
    if (r.verdict === 'correct') return r;
    if (!best || rank(r) > rank(best)) best = r;
  }
  // h and min: the same time with 60 or more minutes is the right value in the wrong form
  if (best.verdict === 'wrong' && typeof spec.pattern === 'string' && /_\s*h\s*_\s*min/.test(spec.pattern) && eb.length === 2) {
    try {
      const tot = (b) => readReal(b[0] || '0').q.mul(60).add(readReal(b[1] || '0').q);
      if (tot(eb).equals(tot(tb)) && readReal(tb[1] || '0').q.compare(60) >= 0) return rv('Right value. Minutes must be less than 60.');
    } catch (e) { /* not numbers */ }
  }
  return best;
}
const rank = (r) => ({ correct: 3, 'correct-note': 2, 'right-value': 1, wrong: 0 }[r.verdict]);
function permutations(a) {
  if (a.length <= 1) return [a];
  const out = [];
  a.forEach((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).forEach((p) => out.push([x, ...p])));
  return out;
}

// ---------- kind = ratio ----------
function ratioKind(eb, tb) {
  const e = eb.map((s) => readReal(s).q), t = tb.map((s) => readReal(s).q);
  if (e.some((x) => !x) || t.some((x) => !x)) return { verdict: 'wrong' };
  for (let i = 0; i < e.length; i++) for (let j = 0; j < e.length; j++) if (!t[i].mul(e[j]).equals(t[j].mul(e[i]))) return { verdict: 'wrong' };
  const k = e.findIndex((x) => x.n !== 0n);
  if (k < 0 || t[k].n === 0n || t[k].s !== e[k].s) return { verdict: 'wrong' };
  if (t.some((x) => x.d !== 1n)) return rv('Right value. Use whole numbers with no common factor.');
  if (t.reduce((g, x) => gcdB(g, x.n), 0n) !== 1n) return rv('Right value. Now simplify the ratio.');
  return { verdict: 'correct' };
}

// ---------- kind = digits ----------
// Canonical encoding (core/spec.js digitsPattern): {boxes: [one digit each]}. The input sends one digit per
// box too, but a box holding several digits (an older one-box value) is read the same way, so the number of
// boxes never decides the verdict: the digit strings are compared, leading zeros aside.
function digitsKind(spec, eb, tb) {
  const dp = digitsPattern(spec) || {};
  const E = eb.join('').replace(/\s+/g, '').toUpperCase(), T = tb.join('').replace(/\s+/g, '').toUpperCase();
  let base = dp.base || Number(spec.base);
  if (!Number.isInteger(base) || base < 2) base = /[A-F]/.test(E) ? 16 : 0;
  if (T === '') return { verdict: 'wrong' };
  const ok = (d) => /^[0-9A-F]$/.test(d) && (!base || parseInt(d, 16) < base);
  if (![...T].every(ok)) return { verdict: 'wrong', note: base ? `Use only base-${base} digits.` : undefined };
  const strip = (x) => x.replace(/^0+/, '') || '0';
  if (strip(E) !== strip(T)) return { verdict: 'wrong' };
  // the question states the number of digits (params.width): leading zeros are part of the answer
  const w = Number(spec.width);
  if (Number.isInteger(w) && w > 0 && T.length !== w) return { verdict: 'right-value', note: `Right value. Write all ${w} digits, leading zeros included.` };
  return { verdict: 'correct' };
}

// ---------- kind = recurring ----------
// Boxes: whole part, digits that don't repeat, repeating block (e.g. 1/6 → 0, 1, 6).
function recurringValue(b) {
  const [w, n = '', r = ''] = b.map((x) => x.trim());
  if (!/^-?\d*$/.test(w) || !/^\d*$/.test(n) || !/^\d*$/.test(r)) throw new Unreadable("Can't read this: use digits only.");
  const neg = w.startsWith('-');
  let q = new Fr(BigInt(w.replace('-', '') || '0'));
  if (n) q = q.add(new Fr(BigInt(n), 10n ** BigInt(n.length)));
  if (r) q = q.add(new Fr(BigInt(r), 10n ** BigInt(n.length) * (10n ** BigInt(r.length) - 1n)));
  return neg ? q.neg() : q;
}
export function canonicalRecurring(q) {
  q = q.abs(); const whole = q.n / q.d; let num = q.n % q.d; const d = q.d;
  let v2 = 0, v5 = 0, m = d; while (m % 2n === 0n) { m /= 2n; v2++; } while (m % 5n === 0n) { m /= 5n; v5++; }
  const a = Math.max(v2, v5);
  let L = 0; if (m > 1n) { let p = 10n % m; L = 1; while (p !== 1n) { p = (p * 10n) % m; L++; } }
  let digits = '';
  for (let i = 0; i < a + L; i++) { num *= 10n; digits += (num / d).toString(); num %= d; }
  return { whole: whole.toString(), nonrep: digits.slice(0, a), rep: digits.slice(a) };
}
function recurringKind(eb, tb) {
  const ev = recurringValue(eb), tv = recurringValue(tb);
  if (!ev.equals(tv)) return { verdict: 'wrong' };
  const c = canonicalRecurring(tv);
  const n = (tb[1] || '').trim(), r = (tb[2] || '').trim();
  if (n === c.nonrep && r === c.rep) return { verdict: 'correct' };
  return rv('Right value. Use the shortest repeating block, starting as early as possible.');
}

// ---------- kind = prefix ----------
const PREFIX = { T: 12, G: 9, M: 6, k: 3, '': 0, m: -3, 'µ': -6, 'μ': -6, u: -6, n: -9, p: -12, h: 2, da: 1, d: -1, c: -2 };
const PREFIX_NAMES = { tera: 'T', giga: 'G', mega: 'M', kilo: 'k', none: '', milli: 'm', micro: 'µ', nano: 'n', pico: 'p', hecto: 'h', deca: 'da', deci: 'd', centi: 'c' };
function prefixExp(s) {
  let t = String(s ?? '').trim(); if (PREFIX_NAMES[t.toLowerCase()] !== undefined) t = PREFIX_NAMES[t.toLowerCase()];
  if (!(t in PREFIX)) throw new Unreadable("Can't read this prefix.");
  return PREFIX[t];
}
function prefixKind(spec, eb, tb) {
  const scale = (x, k) => (k >= 0 ? x.mul(new Fr(10n ** BigInt(k))) : x.div(new Fr(10n ** BigInt(-k))));
  const e = readReal(eb[0]), t = readReal(tb[0]);
  const ek = prefixExp(eb[1]), tk = prefixExp(tb[1]);
  const ev = { ...e, q: scale(e.q, ek), v: scale(e.q, ek).valueOf() };
  const tv = { ...t, q: scale(t.q, tk), v: scale(t.q, tk).valueOf(), dp: Math.max(0, (t.dp || 0) - tk) };
  const r = compareNumber(ev, tv, { sf: spec.sf });
  if (r.verdict === 'wrong') return r;
  if (tk % 3 !== 0) return rv('Right value. Use a power that is a multiple of 3.');
  const a = t.q.abs();
  if (a.compare(1) < 0 || a.compare(1000) >= 0) return rv('Right value. Pick the prefix that makes the number at least 1 and below 1 000.');
  return r;
}

// ---------- kind = expr ----------
// Box roles from the pattern: under √, an exponent, a coefficient (before a letter, √, π or bracket), a denominator.
export function patternBoxes(pattern) {
  const boxes = []; const stack = []; let group = 0;
  const s = pattern;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(') { stack.push(++group); continue; }
    if (c === ')') { stack.pop(); continue; }
    if (c !== '_') continue;
    let p = i - 1; while (p >= 0 && s[p] === ' ') p--;
    let q = i + 1; while (q < s.length && s[q] === ' ') q++;
    const prev = s[p] || '', next = s[q] || '';
    const g = stack[stack.length - 1] || 0;
    const firstInGroup = g !== 0 && prev === '(';
    boxes.push({
      i, group: g, firstInGroup,
      sqrt: prev === '√', exponent: prev === '^', denom: prev === '/',
      coef: /[A-Za-zθπ√(]/.test(next) && prev !== '√',
      overSlash: next === '/',
    });
  }
  return boxes;
}
// Fill the pattern with box texts → math text for the normaliser. Empty boxes: under √, as an exponent,
// as a denominator or as a coefficient mean 1 (√ disappears); anywhere else they mean 0.
export function fillPattern(pattern, boxes) {
  let s = String(pattern);
  const eq = s.indexOf('=');
  const roles = patternBoxes(s);
  if (roles.length !== boxes.length) throw new Error(`template: pattern has ${roles.length} boxes, value has ${boxes.length}`);
  let out = ''; let k = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== '_') { out += s[i]; continue; }
    const r = roles[k]; let v = String(boxes[k] ?? '').trim(); k++;
    if (v === '') v = r.sqrt || r.exponent || r.denom || r.coef ? '1' : '0';
    else if (v === '-' || v === '−') { if (!r.coef) throw new Unreadable("Can't read this: a box has only a minus sign."); v = '-1'; }
    out += `(${v})`;
  }
  // function words written before a box: "sin _x" → "sin(_x)"
  out = out.replace(/\b(sin|cos|tan|ln|log)\s+(\([^()]*\)[A-Za-zθ]*)/g, '$1($2)');
  out = out.replace(/\blog(?!10|2|_)/g, 'log10'); // a pattern's "log" is base 10 for both sides
  if (eq >= 0) out = out.slice(out.indexOf('=') + 1);
  return out;
}
const wholeText = (s) => { const t = String(s ?? '').trim(); if (t === '' || t === '-' || t === '−') return true; const d = parseDecimal(t); return !!d && d.q.d === 1n; };
function exprKindForm(pattern, eb, tb) {
  const roles = patternBoxes(pattern);
  const emptyAs = (r) => (r.sqrt || r.exponent || r.denom || r.coef ? new Fr(1) : new Fr(0));
  const val = (s, i) => { try { return String(s).trim() === '' ? emptyAs(roles[i]) : String(s).trim() === '-' ? new Fr(-1) : readReal(s).q; } catch (e) { return null; } };
  const E = eb.map(val), T = tb.map(val);
  const blank = (s) => String(s ?? '').trim() === '';
  const stdForm = /^\s*_\s*[×x*]\s*10\s*\^\s*_\s*$/.test(pattern);
  // standard form 1 ≤ a < 10
  if (stdForm && E[0] && T[0]) {
    const inRange = (q) => q.abs().compare(1) >= 0 && q.abs().compare(10) < 0;
    if (inRange(E[0]) && !inRange(T[0])) return 'Right value. Write it as a × 10ⁿ with 1 ≤ a < 10.';
  }
  // whole numbers (the standard-form number is exempt)
  for (let i = 0; i < roles.length; i++) {
    if (stdForm && i === 0) continue;
    if (E[i] && E[i].d === 1n && T[i] && (T[i].d !== 1n || !wholeText(tb[i]))) return 'Right value. Use whole numbers in the boxes.';
  }
  // surds simplest: no square factor under the root, and no √1
  for (let i = 0; i < roles.length; i++) {
    if (!roles[i].sqrt || !T[i]) continue;
    const ok = (q) => q && q.d === 1n && q.n > 1n && squareFree(q.n);
    const eOk = blank(eb[i]) || ok(E[i]);
    if (eOk && !blank(tb[i]) && !ok(T[i])) return 'Right value. Now simplify the surd.';
  }
  // a number over a number: no common factor (e.g. _√_/_ or (_/_)π)
  const denIdx = roles.findIndex((r) => r.denom);
  if (denIdx >= 0 && T[denIdx]) {
    const numIdx = roles.map((r, i) => i).filter((i) => i < denIdx && !roles[i].sqrt && !roles[i].exponent);
    const g = (Q) => numIdx.reduce((acc, i) => (Q[i] && Q[i].d === 1n ? gcdB(acc, Q[i].n) : acc), Q[denIdx] && Q[denIdx].d === 1n ? Q[denIdx].n : 0n);
    if (numIdx.length && g(E) === 1n && g(T) > 1n) return 'Right value. Now simplify it.';
    if (E[denIdx] && E[denIdx].s > 0n && T[denIdx].s < 0n) return 'Right value. Make the bottom positive.';
  }
  // brackets that are factors: no common factor inside, first number positive
  const groups = [...new Set(roles.map((r) => r.group).filter((g) => g))];
  for (const g of groups) {
    const idx = roles.map((r, i) => i).filter((i) => roles[i].group === g && !roles[i].sqrt && !roles[i].exponent);
    const after = pattern.slice(pattern.indexOf(')', roles[idx[idx.length - 1]]?.i ?? 0) + 1).trim();
    if (after.startsWith('/')) continue; // a numerator bracket: handled above
    if (idx.length >= 2) {
      const gg = (Q) => idx.reduce((acc, i) => (Q[i] && Q[i].d === 1n ? gcdB(acc, Q[i].n) : acc), 0n);
      if (gg(E) === 1n && gg(T) > 1n) return 'Right value. Take the common factor out of the bracket.';
    }
    const f = idx.find((i) => roles[i].firstInGroup);
    if (f !== undefined && E[f] && T[f] && E[f].s >= 0n && T[f].s < 0n) return 'Right value. Make the first number in each bracket positive.';
  }
  return null;
}

// Factor brackets whose boxes hold letters (_(_ + _) for 3x(2x + 3)): the number check above only sees whole
// numbers, so x(6x + 9) or 3(2x² + 3x) slipped through. A bracket that is a factor (not a numerator, not under
// √, ^ or a function) must keep no common factor when the expected one has none.
function bracketFactorForm(ctx, pattern, eb, tb, fns) {
  const { math, expr } = ctx;
  if (!expr || !expr.bracketCommonFactor) return null;
  const roles = patternBoxes(pattern);
  for (let a = 0; a < pattern.length; a++) {
    if (pattern[a] !== '(') continue;
    let d = 0, b = a;
    for (; b < pattern.length; b++) { if (pattern[b] === '(') d++; else if (pattern[b] === ')' && --d === 0) break; }
    if (b >= pattern.length) continue;
    const before = pattern.slice(0, a).trimEnd();
    if (/(√|\^|[A-Za-z]{2,})$/.test(before) || pattern.slice(b + 1).trim().startsWith('/') || pattern.slice(b + 1).trim().startsWith('^')) continue;
    const idx = roles.map((r, i) => i).filter((i) => roles[i].i > a && roles[i].i < b);
    if (!idx.length) continue;
    const inner = pattern.slice(a + 1, b);
    if (!/[+−-]/.test(inner.replace(/^\s*[−-]/, ''))) continue; // a single term: nothing to take out
    const node = (boxes) => { try { return expr.parseInput(math, fillPattern(inner, idx.map((i) => boxes[i])), fns).node; } catch (err) { return null; } };
    const E = node(eb), T = node(tb);
    if (!E || !T) continue;
    if (!expr.bracketFractional(E) && expr.bracketFractional(T)) return 'Right value. Use whole numbers in the brackets.';
    if (!expr.bracketCommonFactor(E) && expr.bracketCommonFactor(T)) return 'Right value. Take the highest common factor out of the bracket.';
  }
  return null;
}

/**
 * ctx: {math, expr} — math.js and ./expr.js, present when the template needs expressions.
 */
export function checkTemplate(ctx, spec, expected, input) {
  const eb = boxesOf(expected), tb = boxesOf(input);
  if (!eb) throw new Error('template: expected value needs {boxes: [...]}');
  if (!tb) return { verdict: 'wrong', note: "Can't read this.", unreadable: true };
  const kind = spec.kind || (digitsPattern(spec) ? 'digits' : 'boxes');
  if (kind !== 'digits' && tb.length !== eb.length) return { verdict: 'wrong' };
  const pattern = typeof spec.pattern === 'string' ? spec.pattern : null;
  try {
    switch (kind) {
      case 'boxes': case 'matrix': return boxesKind(ctx, spec, eb, tb);
      case 'ratio': return ratioKind(eb, tb);
      case 'digits': return digitsKind(spec, eb, tb);
      case 'recurring': return recurringKind(eb, tb);
      case 'prefix': return prefixKind(spec, eb, tb);
      case 'expr': {
        if (!pattern || pattern === 'shown') throw new Error('template expr: the concrete pattern must come in answer.params.pattern');
        const { math, expr } = ctx;
        const fns = /u\s*\(/.test(pattern) ? ['u'] : [];
        const eNode = expr.parseExpected(math, fillPattern(pattern, eb), fns);
        const tText = fillPattern(pattern, tb);
        let tNode; try { tNode = expr.parseInput(math, tText, fns).node; } catch (err) { if (err.unreadable) return { verdict: 'wrong', note: err.message, unreadable: true }; throw err; }
        const eq = expr.equivalent(math, eNode, tNode);
        if (!eq.equal) return { verdict: 'wrong' };
        const msg = exprKindForm(pattern, eb, tb) || bracketFactorForm(ctx, pattern, eb, tb, fns);
        return msg ? rv(msg) : { verdict: 'correct' };
      }
      default: throw new Error('template: unknown kind ' + kind);
    }
  } catch (err) {
    if (err.unreadable) return { verdict: 'wrong', note: err.message, unreadable: true };
    throw err;
  }
}
export const templateNeedsMath = (spec, expected) => {
  if ((spec.kind || 'boxes') === 'expr') return true;
  const eb = boxesOf(expected) || [];
  return (spec.kind || 'boxes') === 'boxes' && eb.some((b) => boxNeedsMath(b) && hasLetters(b));
};
