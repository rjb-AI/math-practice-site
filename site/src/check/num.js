// Number reading, exact rounding and the number marking rules (Topic Map §5) shared by every checker.
// Exact values use fraction.js (BigInt inside). Floats appear only for irrational values (√, π, trig),
// which are compared to 1 part in 10^9 or after rounding at the stated accuracy.
import Fr from '../../vendor/fraction.js';
export { Fr };

export class Unreadable extends Error {
  constructor(msg) { super(msg || "Can't read this."); this.unreadable = true; }
}

// ---------- text clean-up ----------
const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '+' };
export const supDigits = SUP;
// Unicode minus/dashes → '-', strip spaces and thousands separators, drop a leading '+'.
export function cleanNum(s) {
  if (s === null || s === undefined) return '';
  let t = String(s).replace(/[−–—‒]/g, '-').trim();
  t = t.replace(/(\d),(?=\d)/g, '$1'); // commas inside numbers are ignored (Map §5): 1,200 → 1200
  t = t.replace(/\s+/g, '');
  if (t.startsWith('+')) t = t.slice(1);
  return t;
}
// NFKC turns ² into 2 and ½ into 1⁄2, so callers that care about superscripts clean them first.
export function cleanText(s) {
  return String(s ?? '').replace(/[−–—‒]/g, '-').replace(/[×·⋅∗]/g, '*').replace(/÷/g, '/').replace(/\s+/g, ' ').trim();
}

// ---------- exact decimals ----------
const P10 = (n) => 10n ** BigInt(n);
// "−12.50" → {q: Fraction, dp: 2, sf: 4, neg} or null when it isn't a plain decimal.
export function parseDecimal(s) {
  const t = cleanNum(s);
  const m = t.match(/^(-?)(\d*)(?:\.(\d*))?$/);
  if (!m || (m[2] === '' && (m[3] === undefined || m[3] === ''))) return null;
  const int = m[2] || '0', frac = m[3] || '';
  const q = new Fr(BigInt(int + frac) * (m[1] ? -1n : 1n), P10(frac.length));
  return { q, dp: frac.length, sf: countSf(int, frac), hasPoint: m[3] !== undefined, text: t };
}
// Significant figures of a typed decimal. Leading zeros never count; trailing zeros after the point do;
// a whole number counts all its digits ("1300" is 4 sf), so it never fails a "give it to n sf" rule.
function countSf(int, frac) {
  const digits = (int.replace(/^0+/, '') + frac);
  if (int.replace(/^0+/, '') === '') return frac.replace(/^0+/, '').length;
  return digits.length;
}
// Round half up (a 5 rounds away from zero), exactly.
export function roundDp(q, dp) {
  const k = P10(Math.abs(dp));
  const scaled = dp >= 0 ? q.mul(new Fr(k)) : q.div(new Fr(k));
  const a = scaled.abs();
  const r = (a.n * 2n + a.d) / (a.d * 2n); // floor(a + 1/2)
  const signed = scaled.s < 0n ? -r : r;
  return dp >= 0 ? new Fr(signed, k) : new Fr(signed * k);
}
// Exponent of the leading digit: floor(log10 |q|) for q ≠ 0, exactly.
export function lead10(q) {
  const a = q.abs(); if (a.n === 0n) return 0;
  let e = a.n.toString().length - a.d.toString().length;
  const cmp = (k) => (k >= 0 ? a.n >= a.d * P10(k) : a.n * P10(-k) >= a.d);
  while (!cmp(e)) e--;
  while (cmp(e + 1)) e++;
  return e;
}
export function roundSf(q, sf) {
  if (q.n === 0n) return q;
  let r = roundDp(q, sf - 1 - lead10(q));
  return r;
}
// A float as an exact fraction good to ~15 significant figures (for rounding irrational values).
export function floatToFr(x) {
  if (!Number.isFinite(x)) throw new Unreadable('not finite');
  const s = x.toExponential(15); const [m, e] = s.split('e');
  const d = parseDecimal(m); const ex = Number(e);
  return ex >= 0 ? d.q.mul(new Fr(P10(ex))) : d.q.div(new Fr(P10(-ex)));
}
export const gcdB = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };

// ---------- reading a number box ----------
// A real value read from a box: {q: exact Fraction | null, v: float, form}
// form: 'int' | 'dec' | 'frac' | 'mixed' | 'expr'; frac/mixed carry their parts for form checks.
export function readReal(s) {
  const t0 = String(s ?? '').trim();
  if (t0 === '') throw new Unreadable('empty');
  const t = cleanNum(t0);
  const d = parseDecimal(t);
  if (d) return { q: d.q, v: d.q.valueOf(), form: d.hasPoint ? 'dec' : 'int', dp: d.dp, sf: d.sf, text: t };
  const fm = parseFracText(t0);
  if (fm) return fm;
  const r = evalReal(t0);
  return { q: r.q, v: r.v, form: 'expr', text: t };
}
// "a/b", "-a/b", "(-a)/b", "a/(-b)", "a/" (empty bottom = whole), "2 3/4", "-2 3/4"
export function parseFracText(s) {
  const t = String(s).replace(/[−–—‒]/g, '-').replace(/,(?=\d{3}(\D|$))/g, '').trim();
  let m = t.match(/^([+-]?)\s*(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (m) {
    const w = BigInt(m[2]), n = BigInt(m[3]), d = BigInt(m[4]);
    if (d === 0n) throw new Unreadable("A bottom can't be 0.");
    let q = new Fr(w).add(new Fr(n, d)); if (m[1] === '-') q = q.neg();
    return { q, v: q.valueOf(), form: 'mixed', whole: w, num: n, den: d, neg: m[1] === '-', text: t };
  }
  m = t.match(/^([+-]?)\s*\(?\s*([+-]?)\s*(\d+)\s*\)?\s*\/\s*(?:\(\s*([+-]?)\s*(\d+)\s*\)|([+-]?)\s*(\d*))$/);
  if (m && (t.includes('/'))) {
    const sTop = (m[1] === '-' ? -1 : 1) * (m[2] === '-' ? -1 : 1);
    const botNeg = (m[4] || m[6]) === '-';
    const botTxt = m[5] ?? m[7] ?? '';
    const n = BigInt(m[3]);
    const d = botTxt === '' ? 1n : BigInt(botTxt);
    if (d === 0n) throw new Unreadable("A bottom can't be 0.");
    let q = new Fr(n, d); if (sTop * (botNeg ? -1 : 1) < 0) q = q.neg();
    return { q, v: q.valueOf(), form: 'frac', num: n, den: d, emptyBottom: botTxt === '', botNeg, neg: q.s < 0n, text: t };
  }
  return null;
}

// ---------- a tiny exact/real evaluator (numbers, + − × ÷ / ^, brackets, √, π, e) ----------
// Used for box values like "2√3", "-π/4", "1-√5", "3/2". Returns {q: Fraction|null, v: float}.
export function evalReal(src) {
  let s = String(src).normalize('NFC').replace(/[−–—‒]/g, '-').replace(/[×·⋅∗]/g, '*').replace(/÷/g, '/')
    .replace(/°/g, '').replace(/(\d),(?=\d{3}(\D|$))/g, '$1').replace(/\s+/g, '');
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, (m) => '^(' + [...m].map((c) => SUP[c]).join('') + ')');
  s = s.replace(/sqrt/g, '√').replace(/pi/g, 'π').replace(/inf(inity)?/gi, '∞');
  let i = 0;
  const peek = () => s[i];
  const fail = () => { throw new Unreadable("Can't read this."); };
  const num = (q, v) => ({ q, v: q ? q.valueOf() : v });
  const add = (a, b, sg) => (a.q && b.q ? num(sg > 0 ? a.q.add(b.q) : a.q.sub(b.q)) : num(null, a.v + sg * b.v));
  const mul = (a, b) => (a.q && b.q ? num(a.q.mul(b.q)) : num(null, a.v * b.v));
  const div = (a, b) => { if (b.v === 0) throw new Unreadable("A bottom can't be 0."); return a.q && b.q ? num(a.q.div(b.q)) : num(null, a.v / b.v); };
  const pow = (a, b) => {
    if (a.q && b.q && b.q.d === 1n && b.q.abs().valueOf() <= 64) {
      if (a.q.n === 0n && b.q.s < 0n) fail();
      return num(a.q.pow(b.q));
    }
    const v = Math.pow(a.v, b.v); if (!Number.isFinite(v)) fail(); return num(null, v);
  };
  const sqrt = (a) => {
    if (a.v < 0) fail();
    if (a.q) { const r = exactSqrt(a.q); if (r) return num(r); }
    return num(null, Math.sqrt(a.v));
  };
  function expr() {
    let sg = 1;
    let a;
    if (peek() === '-' || peek() === '+') { sg = peek() === '-' ? -1 : 1; i++; a = term(); if (sg < 0) a = a.q ? num(a.q.neg()) : num(null, -a.v); }
    else a = term();
    while (peek() === '+' || peek() === '-') { const op = s[i++]; a = add(a, term(), op === '+' ? 1 : -1); }
    return a;
  }
  function term() {
    let a = factor();
    for (;;) {
      const c = peek();
      if (c === '*') { i++; a = mul(a, factor()); }
      else if (c === '/') { i++; a = div(a, factor()); }
      else if (c !== undefined && /[\d.(√πe∞]/.test(c)) a = mul(a, factor()); // implicit ×
      else return a;
    }
  }
  function factor() {
    let a = atom();
    if (peek() === '^') { i++; let neg = false; if (peek() === '-') { neg = true; i++; } let b = factor(); if (neg) b = b.q ? num(b.q.neg()) : num(null, -b.v); a = pow(a, b); }
    return a;
  }
  function atom() {
    const c = peek();
    if (c === undefined) fail();
    if (c === '(') { i++; const a = expr(); if (peek() !== ')') fail(); i++; return a; }
    if (c === '√') { i++; return sqrt(peek() === '(' ? atom() : atom()); }
    if (c === 'π') { i++; return num(null, Math.PI); }
    if (c === 'e') { i++; return num(null, Math.E); }
    if (c === '∞') { i++; return num(null, Infinity); }
    if (c === '-') { i++; const a = factor(); return a.q ? num(a.q.neg()) : num(null, -a.v); }
    const m = s.slice(i).match(/^(\d+\.?\d*|\.\d+)/);
    if (!m) fail();
    i += m[0].length;
    return num(parseDecimal(m[0]).q);
  }
  if (s === '') fail();
  const r = expr();
  if (i !== s.length) fail();
  return r;
}
// √q exactly when q is a perfect square of a rational, else null.
export function exactSqrt(q) {
  if (q.s < 0n) return null;
  const a = isqrt(q.n), b = isqrt(q.d);
  return a * a === q.n && b * b === q.d ? new Fr(a, b) : null;
}
export function isqrt(n) {
  if (n < 0n) return -1n; if (n < 2n) return n;
  let x = BigInt(Math.floor(Math.sqrt(Number(n)))); // refine
  while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++;
  return x;
}
export function squareFree(n) { // n > 0 BigInt
  for (let k = 2n; k * k <= n; k++) if (n % (k * k) === 0n) return false;
  return true;
}

// ---------- the number marking rule ----------
const close = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
export const sameValue = (a, b) => (a.q && b.q ? a.q.equals(b.q) : close(a.v, b.v));
const exactOf = (r) => (r.q ? r.q : floatToFr(r.v));
const accText = (o) => (o.dp !== undefined && o.dp !== null ? (o.dp === 0 ? 'the nearest whole number' : `${o.dp} dp`) : `${o.sf} sf`);
const roundAt = (q, o) => (o.dp !== undefined && o.dp !== null ? roundDp(q, o.dp) : roundSf(q, o.sf));

// Compare a typed number with the expected one.
// opts: {dp, sf}          stated rounding (expected is already rounded, or exact and gets rounded)
//       exact             only the exact value counts (decimals that only approximate are "right value, wrong form")
//       defaultSf/defaultDp  accuracy used when nothing is stated and the value isn't exact (Map §2)
//       roundingSkill     rounding is the skill: extra digits / missing trailing zeros are a form error
//       money             trailing zeros required (2 dp)
//       tol               accept |typed − expected| ≤ tol (graph readings, normal tables)
//       noteless          extra digits under a default accuracy pass without a note
// Returns {verdict, note?}
export function compareNumber(expected, typed, opts = {}) {
  const e = typeof expected === 'object' && expected && 'v' in expected ? expected : readReal(expected);
  const t = typeof typed === 'object' && typed && 'v' in typed ? typed : readReal(typed);
  if (!Number.isFinite(t.v)) return { verdict: 'wrong' };
  const stated = (opts.dp !== undefined && opts.dp !== null) || (opts.sf !== undefined && opts.sf !== null);
  const isDec = t.form === 'dec' || t.form === 'int';
  // 1. exactly equal
  if (sameValue(e, t)) {
    const f = formOfNumber(t, opts, e);
    if (f) return f;
    // a trailing zero past the accuracy asked is a digit too: it must match the unrounded value (params.exact)
    if (stated && isDec && opts.exactValue && moreDigits(t, opts, exactOf(e)) && !matchesExact(exactOf(t), t, opts.exactValue)) return { verdict: 'wrong', note: `Round to ${accText(opts)} as asked.` };
    if (stated && isDec && (opts.roundingSkill || opts.money) && !digitsOk(t, opts, e)) {
      return rv(`Right value. Give it to ${accText(opts)}.`);
    }
    return { verdict: 'correct' };
  }
  // 2. tolerance (graph reading ± half a division; normal tables ± 0.0001)
  if (opts.tol && Math.abs(t.v - e.v) <= opts.tol + 1e-12) return { verdict: 'correct' };
  // 3. stated rounding
  if (stated) {
    const eq = roundAt(exactOf(e), opts);
    const tq = exactOf(t);
    if (tq.equals(eq)) { // typed is the rounded value with fewer digits, e.g. 2.1 for 2.10
      if (opts.roundingSkill || opts.money) return rv(`Right value. Give it to ${accText(opts)}.`);
      return { verdict: 'correct' };
    }
    if (isDec && roundAt(tq, opts).equals(eq)) {
      if (!moreDigits(t, opts, eq)) return { verdict: 'wrong' };
      // the unrounded value is known (params.exact): the extra digits must match it, within one unit of the last typed digit
      if (opts.exactValue && !matchesExact(tq, t, opts.exactValue)) return { verdict: 'wrong', note: `Round to ${accText(opts)} as asked.` };
      if (opts.roundingSkill) return rv(`Right value. Give it to ${accText(opts)}.`);
      return { verdict: 'correct-note', note: `Round to ${accText(opts)} next time.` };
    }
    // an exact form (π/3, 7/3) where a rounded decimal was asked: right, with a note (not in decimal boxes)
    if (!isDec && !opts.decimalOnly && roundAt(tq, opts).equals(eq)) return { verdict: 'correct-note', note: `Give it as a decimal to ${accText(opts)} next time.` };
    return { verdict: 'wrong' };
  }
  // 4. exact answers: a decimal that only approximates is the right value in the wrong form
  if (opts.exact) {
    if (isDec && roundSf(exactOf(t), 3).equals(roundSf(exactOf(e), 3)) && t.sf >= 3) return rv('Right value. Give the exact value.');
    return { verdict: 'wrong' };
  }
  // 5. default accuracy for values that aren't exact (3 sf; angles 1 dp in degrees)
  const d = opts.defaultDp !== undefined ? { dp: opts.defaultDp } : opts.defaultSf ? { sf: opts.defaultSf } : null;
  if (d && isDec) {
    const eq = roundAt(exactOf(e), d), tq = exactOf(t);
    const enough = d.dp !== undefined ? t.dp >= d.dp || tq.equals(eq) : t.sf >= d.sf || tq.equals(eq);
    if (enough && roundAt(tq, d).equals(eq)) return { verdict: 'correct' };
  }
  return { verdict: 'wrong' };
}
// Extra typed digits agree with the unrounded value: |typed − exact| < one unit in the last typed place.
function matchesExact(tq, t, X) {
  const x = X instanceof Fr ? X : readReal(String(X)).q;
  if (!x) return true;
  const unit = new Fr(1, P10(Math.max(0, t.dp || 0)));
  return tq.sub(x).abs().compare(unit) < 0;
}
// Where rounding is the skill (or money), the typed digits must match the accuracy asked.
function digitsOk(t, o, e) {
  if (o.dp !== undefined && o.dp !== null) return t.dp === o.dp;
  if (t.form === 'int') return !(e.form === 'dec' && e.dp > 0);
  return t.sf === o.sf;
}
// More digits than asked (so the typed value rounds to the expected one, not the other way round).
function moreDigits(t, o, eq) {
  if (o.dp !== undefined && o.dp !== null) return t.dp > o.dp;
  if (t.form === 'int') return t.sf > o.sf && !exactOf(t).equals(eq);
  return t.sf > o.sf;
}
function formOfNumber(t, opts, e) {
  if (t.form === 'frac') {
    if (opts.decimalOnly) return rv('Right value. Give it as a decimal.');
    if (opts.simplest && (gcdB(t.num, t.den) !== 1n || (t.den === 1n && !t.emptyBottom))) return rv('Right value. Now simplify it.');
  }
  if (t.form === 'mixed' && opts.decimalOnly) return rv('Right value. Give it as a decimal.');
  if (opts.exact && t.form === 'dec' && e.form !== 'dec' && e.form !== 'int' && !Number.isInteger(t.v) && opts.exactFractions) return rv('Right value. Give it as an exact fraction.');
  return null;
}
export const rv = (note) => ({ verdict: 'right-value', note });

// Normalise a word answer (choice labels, special buttons): case, quotes, dashes, spaces.
export function normWord(s) {
  return String(s ?? '').normalize('NFKC').toLowerCase().replace(/[’‘`]/g, "'").replace(/[−–—]/g, '-').replace(/\s+/g, ' ').trim();
}
