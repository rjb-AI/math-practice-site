// Answer checker (CONTRACT §4). check(spec, expectedValue, input) → {verdict, note?}
//   verdict: 'correct' | 'correct-note' | 'right-value' | 'wrong'
//   Extra fields: unreadable: true when the input can't be read (the UI should say "Can't read this"
//   and not count it as wrong); parts: {a: {...}, b: {...}} for parts answers.
// check() is synchronous except for expression answers the first time: then it returns a Promise
// while math.js loads. `await check(...)` is always safe; or call `await prepare(spec, value)` first.
import { Fr, Unreadable, readReal, compareNumber, sameValue, gcdB, normWord, rv, parseDecimal } from './num.js';
import { checkTemplate, templateNeedsMath, fold } from './template.js';

// Marking flags (skills.json markingFlags; Topic Map §5): where rounding / the range is the skill.
const ROUNDING_IS_SKILL = new Set(['A1.round-whole', 'A4.round-dp', 'A8.sig-figs', 'A8.estimate']);
const RANGE_IS_SKILL_TOPICS = ['E48.', 'E52.', 'E55.'];
const RANGE_IS_SKILL = new Set(['E46.bearings']);
const roundingSkill = (spec) => spec.roundingIsSkill ?? ROUNDING_IS_SKILL.has(spec.subskill);
const rangeSkill = (spec) => spec.rangeIsSkill ?? (RANGE_IS_SKILL.has(spec.subskill) || RANGE_IS_SKILL_TOPICS.some((p) => String(spec.subskill || '').startsWith(p)));

// ---------- lazy math.js ----------
let MATH = null, EXPR = null;
export async function loadMath() {
  if (!MATH) {
    const [m, e] = await Promise.all([import('../../vendor/mathjs/mathjs.js'), import('./expr.js')]);
    MATH = m.math; EXPR = e;
  }
  return MATH;
}
export function needsMath(spec, expected) {
  if (!spec) return false;
  if (spec.typeByLevel) return spec.level ? needsMath(resolve(spec), expected) : Object.values(spec.typeByLevel).some((s) => needsMath(s, expected));
  if (spec.level && (spec.items || spec.parts)) spec = deepResolve(spec, spec.level);
  if (spec.parts) return spec.parts.some((p, i) => needsMath(p.spec, expected && expected[letter(i)]));
  if (spec.type === 'expression') return true;
  if (spec.type === 'template') return templateNeedsMath(spec, expected);
  if (spec.type === 'list') return Array.isArray(expected) && expected.some((x) => needsMath(spec.items || {}, x));
  if (spec.type === 'graph-input') return needsMath(spec.fallback, expected);
  return false;
}
export const mathLoaded = () => !!MATH;
export async function prepare(spec, expected) { if (needsMath(spec, expected)) { await loadMath(); return true; } return false; }

export function check(spec, expected, input) {
  if (spec && spec.level) spec = deepResolve(spec, spec.level);
  if (!MATH && needsMath(spec, expected)) return loadMath().then(() => checkSync(spec, expected, input));
  return checkSync(spec, expected, input);
}
// Resolve typeByLevel everywhere (core/spec.js resolves only the top level; lists and parts nest it).
export function deepResolve(spec, level) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) return spec;
  if (spec.typeByLevel) {
    if (!level) return spec;
    return deepResolve(resolve({ ...spec, level }), level);
  }
  const out = { ...spec };
  if (spec.parts) out.parts = spec.parts.map((p) => ({ ...p, spec: deepResolve(p.spec, level) }));
  if (spec.items) out.items = deepResolve(spec.items, level);
  if (spec.fallback) out.fallback = deepResolve(spec.fallback, level);
  return out;
}
export function checkSync(spec, expected, input) {
  if (spec && spec.level) spec = deepResolve(spec, spec.level);
  try {
    let r = dispatch(spec, expected, input);
    const alts = spec.alt || spec.altValues; // altStep / altFinal values (step mode "value as shown", rounded intermediates)
    if (r.verdict === 'wrong' && !r.unreadable && Array.isArray(alts)) {
      for (const a of alts) { const r2 = dispatch(spec, a, input); if (r2.verdict !== 'wrong') return r2; }
    }
    return r;
  } catch (err) {
    if (err && err.unreadable) return { verdict: 'wrong', note: err.message, unreadable: true };
    if (err && err.message === 'NEED_MATH') throw new Error('check: math.js not loaded; use `await check(...)` or `await prepare(spec, value)`');
    throw err;
  }
}

const letter = (i) => String.fromCharCode(97 + i);
function resolve(spec) {
  if (!spec.typeByLevel) return spec;
  const { typeByLevel, level, ...rest } = spec;
  for (const [range, s] of Object.entries(typeByLevel)) {
    const [a, b] = range.split('-').map(Number);
    if (level >= a && level <= (b || a)) return { ...s, ...rest };
  }
  throw new Error('check: no spec for level ' + level);
}
const one = (s) => (Array.isArray(s) && s.length === 1 && typeof s[0] === 'string' ? s[0] : s);
const isSpecial = (spec, s) => Array.isArray(spec.special) && typeof one(s) === 'string' && spec.special.some((x) => normWord(x) === normWord(one(s)));

function dispatch(spec, e, t) {
  if (!spec) throw new Error('check: no spec');
  if (spec.typeByLevel) {
    if (!spec.level) throw new Error('check: typeByLevel must be resolved: pass spec.level (nested typeByLevel in items/parts needs it too)');
    return dispatch(resolve(spec), e, t);
  }
  if (spec.parts) return parts(spec, e, t);
  if (t === null || t === undefined || (typeof t === 'string' && t.trim() === '')) return { verdict: 'wrong', note: "Can't read this: it's empty.", unreadable: true };
  // special answers (no solution, undefined, doesn't exist, none …)
  if (isSpecial(spec, t) || isSpecial(spec, e)) {
    return typeof one(t) === 'string' && typeof one(e) === 'string' && normWord(one(t)) === normWord(one(e)) ? { verdict: 'correct' } : { verdict: 'wrong' };
  }
  switch (spec.type) {
    case 'integer': return integer(spec, e, t);
    case 'decimal': return decimal(spec, e, t);
    case 'fraction': return fraction(spec, e, t);
    case 'mixed-number': return mixed(spec, e, t);
    case 'choice': return choice(spec, e, t);
    case 'list': return list(spec, e, t);
    case 'expression': if (!MATH) throw new Error('NEED_MATH'); return EXPR.checkExpression(MATH, spec, e, t);
    case 'angle': return angle(spec, e, t);
    case 'complex': return complex(spec, e, t);
    case 'interval': return interval(spec, e, t);
    case 'point': case 'vector': return pointVector(spec, e, t);
    case 'template': {
      if (templateNeedsMath(spec, e) && !MATH) throw new Error('NEED_MATH');
      const ctx = MATH ? { math: MATH, expr: EXPR, exprBox: (a, b) => exprBox(a, b) } : {};
      return checkTemplate(ctx, spec, e, t);
    }
    case 'graph-input': return dispatch(spec.fallback, e, t);
    default: throw new Error('check: unknown answer type ' + spec.type);
  }
}
// An expression inside a template box (e.g. "mirror line y = −x"): equations compare side by side.
function exprBox(e, t) {
  const sides = (s) => { const k = s.indexOf('='); return k < 0 ? [null, s] : [s.slice(0, k), s.slice(k + 1)]; };
  const [el, er] = sides(e), [tl, tr] = sides(t);
  const eq = (a, b) => EXPR.equivalent(MATH, EXPR.parseExpected(MATH, a), EXPR.parseInput(MATH, b).node).equal;
  if (el === null || tl === null) return (el === null && tl === null && eq(er, tr)) ? { verdict: 'correct' } : { verdict: 'wrong' };
  if ((eq(el, tl) && eq(er, tr)) || (eq(el, tr) && eq(er, tl))) return { verdict: 'correct' };
  return { verdict: 'wrong' };
}

// ---------- integer ----------
function integer(spec, e, t) {
  const ev = readReal(e), tv = readReal(t);
  if (!sameValue(ev, tv)) return { verdict: 'wrong' };
  if (tv.form === 'frac' || tv.form === 'mixed' || tv.form === 'expr') return rv('Right value. Give it as a whole number.');
  return { verdict: 'correct' };
}

// ---------- decimal ----------
function statedAccuracy(spec, e) {
  const ed = parseDecimal(e);
  let dp = spec.dp, sf = spec.sf;
  if (dp === 'asked') dp = ed ? ed.dp : undefined;
  if (sf === 'asked') sf = ed ? ed.sf : undefined;
  if (spec.money && (dp === undefined || dp === null)) dp = 2;
  return { dp: typeof dp === 'number' ? dp : dp !== undefined && dp !== null ? Number(dp) : undefined, sf: typeof sf === 'number' ? sf : sf !== undefined && sf !== null ? Number(sf) : undefined };
}
// params.exact: the unrounded value of a rounded answer (a string; `exact: true` is the older "exact only" flag)
const exactParam = (spec) => (typeof spec.exact === 'string' || typeof spec.exact === 'number' ? String(spec.exact) : undefined);
function decimal(spec, e, t) {
  const acc = statedAccuracy(spec, e);
  let tol = 0;
  if (spec.read) tol = spec.tol ?? (spec.step ? Number(spec.step) / 2 : typeof spec.read === 'number' ? spec.read / 2 : 0);
  if (spec.normal) tol = 0.0001;
  if (spec.tol !== undefined) tol = Number(spec.tol);
  const opts = { ...acc, money: !!spec.money, roundingSkill: roundingSkill(spec), tol, decimalOnly: true, exactValue: exactParam(spec) };
  return compareNumber(e, t, opts);
}

// ---------- fraction ----------
function fraction(spec, e, t) {
  const ev = readReal(e), tv = readReal(t);
  if (!sameValue(ev, tv)) return { verdict: 'wrong' };
  const any = spec.any && !spec.simplest;
  if (tv.form === 'dec') return Number.isInteger(tv.v) ? { verdict: 'correct' } : rv('Right value. Give it as a fraction.');
  if (tv.form === 'expr') return rv('Right value. Give it as a fraction.');
  if (tv.form === 'frac') {
    // Topic Map §5: negative fractions are written −3/4 (input accepts −3/4 or (−3)/4); a minus on the bottom is
    // the right value in the wrong form, even where any equivalent fraction is accepted (algebra release, item 2)
    if (tv.botNeg) return rv('Right value. Put the minus sign at the front.');
    if (!any && (gcdB(tv.num, tv.den) !== 1n || (tv.den === 1n && !tv.emptyBottom))) return rv('Right value. Now simplify it.');
    return { verdict: 'correct' };
  }
  if (tv.form === 'mixed') {
    if (any) return { verdict: 'correct' };
    return rv('Right value. Give it as an improper fraction.');
  }
  return { verdict: 'correct' }; // a whole number with the bottom left empty
}

// ---------- mixed number ----------
function mixed(spec, e, t) {
  const ev = readReal(e), tv = readReal(t);
  if (!sameValue(ev, tv)) return { verdict: 'wrong' };
  const whole = tv.q.d === 1n;
  if (tv.form === 'int') return { verdict: 'correct' };
  if (tv.form === 'dec' || tv.form === 'expr') return whole && tv.form === 'dec' ? { verdict: 'correct' } : rv('Right value. Give it as a mixed number.');
  if (tv.form === 'mixed') {
    if (tv.num === 0n) return rv('Right value. Now simplify it.');
    if (tv.num >= tv.den) return rv('Right value. Write the fraction part as a proper fraction.');
    if (gcdB(tv.num, tv.den) !== 1n) return rv('Right value. Now simplify it.');
    return { verdict: 'correct' };
  }
  // a fraction typed with no whole part
  if (tv.q.abs().compare(1) >= 0 && !whole) return rv('Right value. Give it as a mixed number.');
  if (gcdB(tv.num, tv.den) !== 1n || (tv.den === 1n && !tv.emptyBottom)) return rv('Right value. Now simplify it.');
  if (tv.botNeg) return rv('Right value. Put the minus sign at the front.');
  return { verdict: 'correct' };
}

// ---------- choice ----------
function choice(spec, e, t) {
  const arr = (x) => (Array.isArray(x) ? x : [x]).map(normWord);
  if (spec.multi || Array.isArray(e)) {
    const E = new Set(arr(e)), T = new Set(arr(t));
    return E.size === T.size && [...E].every((x) => T.has(x)) ? { verdict: 'correct' } : { verdict: 'wrong' };
  }
  const tt = Array.isArray(t) ? (t.length === 1 ? t[0] : null) : t;
  return tt !== null && normWord(tt) === normWord(e) ? { verdict: 'correct' } : { verdict: 'wrong' };
}

// ---------- list ----------
const asList = (x) => (Array.isArray(x) ? x : typeof x === 'string' ? splitTop(x) : [x]);
function splitTop(s) { // "1, 2, (3, 4)" → ["1", "2", "(3, 4)"]
  const out = []; let depth = 0, cur = '';
  for (const c of s) { if ('([{'.includes(c)) depth++; if (')]}'.includes(c)) depth--; if ((c === ',' || c === ';') && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += c; }
  if (cur.trim() !== '') out.push(cur.trim());
  return out;
}
function list(spec, e, t) {
  const item = spec.items || { type: 'decimal', exact: true };
  const cmp = (a, b) => { try { return dispatch(item, a, b); } catch (err) { if (err.unreadable) return { verdict: 'wrong', note: err.message, unreadable: true }; throw err; } };
  let E = asList(e), T = asList(t);
  if (T.some((x) => x === '' || x === null || x === undefined)) return { verdict: 'wrong', note: "Can't read this: a box is empty.", unreadable: true };
  if (spec.ordered && !spec.unordered) {
    if (E.length !== T.length) return { verdict: 'wrong' };
    const r = fold(E.map((x, i) => cmp(x, T[i])));
    if (r.verdict === 'wrong' && !r.unreadable && matchUnordered(E, T, cmp).verdict !== 'wrong') return { verdict: 'wrong', note: 'Right answers, wrong order.' };
    return r;
  }
  // unordered: a repeated item (a double root) counts once
  const dedupe = (L) => L.filter((x, i) => !L.slice(0, i).some((y) => { try { return dispatch(item, y, x).verdict === 'correct'; } catch (err) { return false; } }));
  E = dedupe(E); T = dedupe(T);
  if (E.length !== T.length) return { verdict: 'wrong' };
  return matchUnordered(E, T, cmp);
}
function matchUnordered(E, T, cmp) {
  if (E.length !== T.length) return { verdict: 'wrong' };
  const M = E.map((x) => T.map((y) => cmp(x, y)));
  const rank = (r) => ({ correct: 3, 'correct-note': 2, 'right-value': 1, wrong: 0 }[r.verdict]);
  let best = null;
  const used = new Array(T.length).fill(false);
  const pick = [];
  (function go(i) {
    if (best && best.score === 3 * E.length) return;
    if (i === E.length) {
      const res = pick.map((j, k) => M[k][j]);
      const score = res.reduce((s, r) => s + rank(r), 0);
      if (!best || score > best.score) best = { score, res };
      return;
    }
    for (let j = 0; j < T.length; j++) if (!used[j] && M[i][j].verdict !== 'wrong') { used[j] = true; pick.push(j); go(i + 1); pick.pop(); used[j] = false; }
  })(0);
  if (!best) { const u = M.flat().find((r) => r.unreadable); return u || { verdict: 'wrong' }; }
  return fold(best.res);
}

// ---------- angle ----------
const DEG_STRIP = (s) => String(s).replace(/°|º|deg(rees)?|rad(ians)?/gi, '').trim();
function parseRange(r, rad) {
  if (!r || r === 'principal') return null;
  const m = String(r).replace(/[−–]/g, '-').replace(/°/g, '').match(/^\s*([[(])\s*([^,]+),\s*([^\])]+)\s*([\])])\s*$/);
  if (!m) return null;
  const lo = readReal(m[2]).v, hi = readReal(m[3]).v;
  return { lo, hi, loC: m[1] === '[', hiC: m[4] === ']', text: String(r).replace(/-/g, '−') };
}
const inRange = (v, R) => (R.loC ? v >= R.lo - 1e-12 : v > R.lo + 1e-12) && (R.hiC ? v <= R.hi + 1e-12 : v < R.hi - 1e-12);
function angleOpts(spec, e) {
  const rad = !!spec.rad;
  const o = { dp: spec.dp !== undefined ? Number(spec.dp) : undefined, sf: spec.sf !== undefined ? Number(spec.sf) : undefined };
  if (o.dp === undefined && o.sf === undefined) {
    let exactInt = false; try { const ev = readReal(e); exactInt = !rad && ev.q && ev.q.d === 1n; } catch (err) { /* */ }
    if (!exactInt) { if (rad) o.defaultSf = 3; else o.defaultDp = 1; }
  }
  return o;
}
// Compare angles; out-of-range equivalents get the range ruling (Map §5).
function angleCompare(spec, e, t, opts, { range, rangeText, period, skill }) {
  const ev = readReal(DEG_STRIP(e)), tv = readReal(DEG_STRIP(t));
  const r = compareNumber(ev, tv, opts);
  if (r.verdict !== 'wrong' || !range) return r;
  const k = Math.round((tv.v - ev.v) / period);
  if (k === 0) return r;
  const shifted = period === 360
    ? (tv.q ? { ...tv, q: tv.q.sub(new Fr(360 * k)), v: tv.v - 360 * k } : { ...tv, v: tv.v - 360 * k })
    : { ...tv, q: null, v: tv.v - period * k };
  if (shifted.form === 'dec' || shifted.form === 'int') { const d = parseDecimal(shifted.q ? toDecText(shifted.q, tv.dp || 0) : String(shifted.v)); if (d) { shifted.sf = d.sf; } }
  const r2 = compareNumber(ev, shifted, opts);
  if (r2.verdict === 'wrong') return r;
  if (skill) return { verdict: 'wrong', note: `That angle is outside the range ${rangeText}.` };
  return { verdict: 'correct-note', note: `Correct. Next time use the range ${rangeText}.` };
}
function toDecText(q, dp) { // exact decimal text of q with dp places (q terminates at dp)
  const neg = q.s < 0n; const a = q.abs(); const k = 10n ** BigInt(dp); const n = (a.n * k) / a.d;
  let s = n.toString().padStart(dp + 1, '0'); if (dp) s = s.slice(0, -dp) + '.' + s.slice(-dp);
  return (neg ? '-' : '') + s;
}
function angle(spec, e, t) {
  const rad = !!spec.rad;
  const opts = angleOpts(spec, e);
  let range = parseRange(spec.range, rad), rangeText = range ? range.text : spec.range === 'principal' ? 'the principal range' : null;
  if (spec.bearing) { range = { lo: 0, hi: 360, loC: true, hiC: false }; rangeText = '000° to 359°'; }
  const period = rad ? 2 * Math.PI : 360;
  const r = angleCompare(spec, e, t, opts, { range: range || (spec.range ? true : null), rangeText, period, skill: rangeSkill(spec) });
  if (r.verdict !== 'wrong' && spec.bearing) {
    const txt = DEG_STRIP(t).replace(/[−–]/g, '-');
    const m = txt.match(/^(\d+)(\.\d*)?$/);
    if (m && m[1].length < 3) return rv('Right value. Give a bearing as three figures, like 045°.');
  }
  return r;
}

// ---------- complex ----------
function parseComplexText(s) {
  if (s && typeof s === 'object') {
    if ('mod' in s) return { polar: true, mod: String(s.mod), arg: String(s.arg) };
    if ('re' in s) return { polar: false, re: readReal(String(s.re)), im: readReal(String(s.im)) };
  }
  let x = String(s).normalize('NFC').replace(/[−–—]/g, '-').replace(/\s+/g, '').replace(/\*/g, '');
  if (x.includes('∠')) { const [m, a] = x.split('∠'); return { polar: true, mod: m, arg: a }; }
  const eul = x.match(/^(.*?)e\^\(?([ij])?\(?([^)ij]*)\)?([ij])?\)?$/);
  if (eul && (eul[2] || eul[4])) return { polar: true, mod: eul[1] || '1', arg: eul[3], rad: true };
  x = x.replace(/i/g, 'j');
  const terms = []; let cur = ''; let depth = 0;
  for (let k = 0; k < x.length; k++) {
    const c = x[k];
    if (c === '(') depth++; if (c === ')') depth--;
    if ((c === '+' || c === '-') && depth === 0 && cur !== '' && !/[\^/(]$/.test(cur)) { terms.push(cur); cur = ''; }
    cur += c;
  }
  if (cur) terms.push(cur);
  let re = null, im = null;
  const addTo = (acc, v) => (acc === null ? v : (acc.q && v.q ? { q: acc.q.add(v.q), v: acc.q.add(v.q).valueOf(), form: 'expr' } : { q: null, v: acc.v + v.v, form: 'expr' }));
  for (const term of terms) {
    if (term.includes('j')) {
      let c = term.replace('j', '');
      if (c === '' || c === '+') c = '1'; else if (c === '-') c = '-1';
      im = addTo(im, readReal(c));
    } else re = addTo(re, readReal(term));
  }
  const zero = { q: new Fr(0), v: 0, form: 'int', dp: 0, sf: 1 };
  if (!re && !im) throw new Unreadable("Can't read this complex number.");
  return { polar: false, re: re || zero, im: im || zero };
}
const toRad = (deg) => (deg * Math.PI) / 180;
function polarToRect(p, rad) {
  const m = readReal(p.mod).v; const a = readReal(DEG_STRIP(p.arg)).v; const th = rad || p.rad ? a : toRad(a);
  return { re: m * Math.cos(th), im: m * Math.sin(th) };
}
function complex(spec, e, t) {
  const E = parseComplexText(e), T = parseComplexText(t);
  const rad = !!spec.rad;
  if (E.polar) {
    if (!T.polar) { // rectangular typed where polar asked
      const er = polarToRect(E, rad); const close = (a, b) => Math.abs(a - b) <= 0.005 * Math.max(1, Math.abs(a), Math.abs(b));
      return close(er.re, T.re.v) && close(er.im, T.im.v) ? rv('Right value. Give it in polar form, r∠θ.') : { verdict: 'wrong' };
    }
    const modR = compareNumber(E.mod, T.mod, { sf: spec.sf, defaultSf: spec.sf ? undefined : 3 });
    const aopts = rad ? { sf: spec.sf ?? undefined, defaultSf: spec.sf ? undefined : 3 } : { defaultDp: 1 };
    const range = rad ? { lo: -Math.PI, hi: Math.PI, loC: false, hiC: true } : { lo: -180, hi: 180, loC: false, hiC: true };
    const rangeText = rad ? '(−π, π]' : '(−180°, 180°]';
    let argR = angleCompare(spec, E.arg, T.arg, aopts, { range, rangeText, period: rad ? 2 * Math.PI : 360, skill: rangeSkill(spec) });
    if (argR.verdict === 'wrong' && spec.sf && !rad) { // "sf=3" may also be read as 3 sf for the angle
      const a2 = angleCompare(spec, E.arg, T.arg, { sf: spec.sf }, { range, rangeText, period: 360, skill: rangeSkill(spec) });
      if (a2.verdict !== 'wrong') argR = a2;
    }
    return fold([modR, argR]);
  }
  if (T.polar) {
    const tr = polarToRect(T, rad); const close = (a, b) => Math.abs(a - b) <= 0.005 * Math.max(1, Math.abs(a), Math.abs(b));
    return close(E.re.v, tr.re) && close(E.im.v, tr.im) ? rv('Right value. Give it in the form a + bj.') : { verdict: 'wrong' };
  }
  const opts = spec.exact === true ? { exact: true, exactFractions: true, simplest: true } : { sf: spec.sf, defaultSf: spec.sf ? undefined : 3, simplest: true };
  const res = [compareNumber(E.re, T.re, opts), compareNumber(E.im, T.im, opts)];
  if (spec.exact === true) for (const [x, y] of [[E.re, T.re], [E.im, T.im]]) if (y.form === 'dec' && x.q && x.q.d !== 1n && sameValue(x, y)) return rv('Right value. Give exact fractions, not decimals.');
  return fold(res);
}

// ---------- interval ----------
function parseIntervals(s) {
  let x = String(s).normalize('NFC').replace(/[−–—]/g, '-').trim();
  const w = normWord(x);
  if (['∅', '{}', 'no solution', 'empty', 'none'].includes(w)) return [];
  if (['r', 'ℝ', 'all real numbers', 'all reals'].includes(w)) return [{ lo: -Infinity, hi: Infinity, loC: false, hiC: false }];
  x = x.replace(/infinity|inf/gi, '∞').replace(/\s+/g, '');
  const pieces = x.split(/∪|U|\bu\b|or/);
  return pieces.map((p) => {
    const m = p.match(/^([[(])(.+?),(.+?)([\])])$/);
    if (!m) throw new Unreadable("Can't read this interval.");
    const end = (z) => (z === '∞' || z === '+∞' ? Infinity : z === '-∞' ? -Infinity : readReal(z));
    const lo = end(m[2]), hi = end(m[3]);
    return { lo, hi, loC: m[1] === '[', hiC: m[4] === ']' };
  });
}
const val = (z) => (typeof z === 'number' ? z : z.v);
function mergeIntervals(L) {
  const s = L.slice().sort((a, b) => val(a.lo) - val(b.lo));
  const out = [];
  for (const iv of s) {
    const last = out[out.length - 1];
    if (last && (val(iv.lo) < val(last.hi) - 1e-12 || (Math.abs(val(iv.lo) - val(last.hi)) <= 1e-12 && (iv.loC || last.hiC)))) {
      if (val(iv.hi) > val(last.hi) + 1e-12) { last.hi = iv.hi; last.hiC = iv.hiC; } else if (Math.abs(val(iv.hi) - val(last.hi)) <= 1e-12) last.hiC = last.hiC || iv.hiC;
    } else out.push({ ...iv });
  }
  return out;
}
function interval(spec, e, t) {
  const E = mergeIntervals(parseIntervals(e)), Traw = parseIntervals(t), T = mergeIntervals(Traw);
  if (Traw.some((iv) => val(iv.lo) > val(iv.hi))) return { verdict: 'wrong' };
  if (E.length !== T.length) return { verdict: 'wrong' };
  // Exact endpoints (integers, fractions, terminating decimals) are compared exactly unless the spec states a
  // rounding (dp/sf), like template boxes; the 3 sf default is only for endpoints that are not exact (surds).
  const stated = spec.dp !== undefined && spec.dp !== null ? { dp: spec.dp } : spec.sf !== undefined && spec.sf !== null ? { sf: spec.sf } : {};
  const res = [];
  for (let i = 0; i < E.length; i++) {
    for (const [a, b] of [[E[i].lo, T[i].lo], [E[i].hi, T[i].hi]]) {
      if (typeof a === 'number' || typeof b === 'number') { res.push(a === b ? { verdict: 'correct' } : { verdict: 'wrong' }); continue; }
      res.push(compareNumber(a, b, { ...stated, defaultSf: stated.dp !== undefined || stated.sf !== undefined || a.q ? undefined : 3 }));
    }
    const finite = (z) => typeof z !== 'number';
    if ((finite(E[i].lo) && E[i].loC !== T[i].loC) || (finite(E[i].hi) && E[i].hiC !== T[i].hiC)) res.push({ verdict: 'wrong' });
  }
  const r = fold(res);
  if (r.verdict !== 'wrong' && Traw.some((iv) => (iv.lo === -Infinity && iv.loC) || (iv.hi === Infinity && iv.hiC))) return rv('Right value. Use a round bracket next to ∞.');
  return r;
}

// ---------- point / vector ----------
function pointVector(spec, e, t) {
  const arr = (x) => (Array.isArray(x) ? x.map(String) : splitTop(String(x).trim().replace(/^[(<[]|[)>\]]$/g, '')));
  const E = arr(e), T = arr(t);
  if (E.length !== T.length) return { verdict: 'wrong' };
  if (T.some((x) => x.trim() === '')) return { verdict: 'wrong', note: "Can't read this: a box is empty.", unreadable: true };
  const opts = { dp: spec.dp, sf: spec.sf, defaultSf: spec.dp || spec.sf ? undefined : 3 };
  return fold(E.map((x, i) => compareNumber(x, T[i], opts)));
}

// ---------- parts ----------
function parts(spec, e, t) {
  const out = {};
  const res = [];
  spec.parts.forEach((p, i) => {
    const k = letter(i);
    if (!t || t[k] === undefined) return;
    let r;
    try { r = dispatch(p.spec, e[k], t[k]); } catch (err) { if (!err.unreadable) throw err; r = { verdict: 'wrong', note: err.message, unreadable: true }; }
    out[k] = r; res.push(r);
  });
  if (!res.length) return { verdict: 'wrong', note: "Can't read this: no parts answered.", unreadable: true, parts: out };
  return { ...fold(res), parts: out };
}

export { Unreadable };
