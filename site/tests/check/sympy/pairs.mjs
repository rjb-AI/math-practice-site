// Builds expression pairs (expected value, learner input, form), runs this checker on each and writes
// pairs.json for crosscheck.py, which recomputes value-equality and form with SymPy.
// Run: node tests/check/sympy/pairs.mjs && python3 tests/check/sympy/crosscheck.py
import { writeFileSync } from 'node:fs';
import { check, loadMath } from '../../../src/check/index.js';
import { normalise } from '../../../src/check/normalise.js';

await loadMath();
let seed = 12345;
const R = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
const nz = (a, b) => { let v = 0; while (v === 0) v = ri(a, b); return v; };
const sg = (n) => (n < 0 ? `- ${-n}` : `+ ${n}`);
const lin = (a, b, v = 'x') => `(${a === 1 ? '' : a === -1 ? '-' : a}${v} ${sg(b)})`;
const poly = (cs, v = 'x') => { // cs[i] = coefficient of x^i, highest first in text
  const t = []; for (let i = cs.length - 1; i >= 0; i--) { const c = cs[i]; if (!c) continue;
    const m = i === 0 ? '' : i === 1 ? v : `${v}^${i}`; const cc = i === 0 ? `${Math.abs(c)}` : Math.abs(c) === 1 ? '' : `${Math.abs(c)}*`;
    t.push((t.length ? (c < 0 ? ' - ' : ' + ') : c < 0 ? '-' : '') + cc + m); }
  return t.join('') || '0'; };
const mulP = (a, b) => { const r = Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { r[i + j] += x * y; })); return r; };
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const shuffleTerms = (cs, v = 'x') => { const t = []; cs.forEach((c, i) => { if (c) t.push(i === 0 ? `${c}` : `${c === 1 ? '' : c === -1 ? '-' : c + '*'}${i === 1 ? v : v + '^' + i}`); }); t.sort(() => R() - 0.5); return t.join(' + ').replace(/\+ -/g, '- '); };

const pairs = [];
const add = (form, expected, input, tag) => pairs.push({ form, expected, input, tag });

// A. expanded (B16): (ax+b)(cx+d) and three brackets
for (let k = 0; k < 16; k++) {
  const a = nz(-3, 4), b = nz(-6, 6), c = nz(-3, 4), d = nz(-6, 6);
  const P = mulP([b, a], [d, c]);
  const exp = poly(P);
  add('expanded', exp, exp.replace(/\*/g, ''), 'same');
  add('expanded', exp, shuffleTerms(P), 'reordered');
  add('expanded', exp, `${lin(a, b)}${lin(c, d)}`, 'factored');
  add('expanded', exp, poly(P) + ` + ${a}*x - ${a}*x`, 'uncollected');
  const Q = P.slice(); Q[1] += 1; add('expanded', exp, poly(Q), 'coef+1');
  if (k % 2) { const e2 = nz(-4, 4); const T = mulP(P, [e2, 1]); add('expanded', poly(T), `${lin(a, b)}${lin(c, d)}${lin(1, e2)}`, 'triple-factored'); add('expanded', poly(T), poly(T), 'triple-same'); }
}
// B. factored (B17.fully): k(ax+b)(cx+d), with primitive brackets
for (let k = 0; k < 16; k++) {
  let a = ri(1, 3), b = nz(-7, 7), c = ri(1, 3), d = nz(-7, 7);
  if (gcd(a, b) !== 1) b += b > 0 ? 1 : -1; if (gcd(a, b) !== 1) { a = 1; }
  if (gcd(c, d) !== 1) d += d > 0 ? 1 : -1; if (gcd(c, d) !== 1) { c = 1; }
  const m = [1, 2, 3, 5][k % 4];
  const fac = `${m === 1 ? '' : m + '*'}${lin(a, b)}*${lin(c, d)}`;
  const P = mulP([b, a], [d, c]).map((x) => x * m);
  add('factored', fac, fac, 'same');
  add('factored', fac, `${m === 1 ? '' : m}${lin(c, d)}${lin(a, b)}`, 'swapped');
  add('factored', fac, poly(P), 'expanded');
  if (m > 1) add('factored', fac, `${lin(a * m, b * m)}${lin(c, d)}`, 'factor-inside');
  if (m > 1) add('factored', fac, `${m}(${poly(mulP([b, a], [d, c]))})`, 'common-only');
  add('factored', fac, `${m === 1 ? '' : m}${lin(a, b)}${lin(c, d + 1)}`, 'wrong');
}
for (let k = 0; k < 8; k++) { // difference of two squares, sum of squares, x(x+a)
  const p = ri(1, 9), m = [1, 2, 3][k % 3];
  const fac = `${m === 1 ? '' : m + '*'}(x - ${p})*(x + ${p})`;
  add('factored', fac, `${m === 1 ? '' : m}(x^2 - ${p * p})`, 'dots-left');
  add('factored', fac, `${m === 1 ? '' : m}(x+${p})(x-${p})`, 'dots-done');
  add('factored', `x*(x + ${p})`, `x(x+${p})`, 'x-out');
  add('factored', `x*(x + ${p})`, `x^2+${p}x`, 'x-not-out');
  add('factored', `x^2 + ${p * p}`, `x^2+${p * p}`, 'irreducible');
}
// C. simplified algebraic fractions (B20)
for (let k = 0; k < 14; k++) {
  const a = nz(-6, 6), b = nz(-6, 6); let c = nz(-6, 6); if (c === b) c = c === 6 ? -6 : c + 1; if (c === 0) c = 7;
  const ex = `(x ${sg(b)})/(x ${sg(c)})`;
  const N = mulP([a, 1], [b, 1]), D = mulP([a, 1], [c, 1]);
  add('simplified', ex, `(x${sg(b)})/(x${sg(c)})`, 'cancelled');
  add('simplified', ex, `(${poly(N)})/(${poly(D)})`, 'uncancelled-expanded');
  add('simplified', ex, `((x${sg(a)})(x${sg(b)}))/((x${sg(a)})(x${sg(c)}))`, 'uncancelled-factored');
  add('simplified', ex, `(x${sg(b)})/(x${sg(c + 1)})`, 'wrong');
  add('simplified', ex, `1 + ${b - c}/(x${sg(c)})`, 'not-single');
}
for (let k = 0; k < 10; k++) { // collect like terms (B11.collect, B16.add-sub)
  const a = nz(-5, 5), b = nz(-5, 5), c = nz(-9, 9);
  const ex = poly([c, a + b]);
  add('simplified', ex, `${a}x + ${b}x + ${c}`.replace(/\+ -/g, '- '), 'uncollected');
  add('simplified', ex, ex, 'collected');
  add('simplified', ex, poly([c + 1, a + b]), 'wrong');
}
// D. any-equivalent: identities and near misses, including √, π, logs and trig (float mode)
const D = [
  ['sin(2*x)', '2sin(x)cos(x)'], ['sin(2*x)', '2sin(x)'], ['cos(2*x)', '1 - 2sin(x)^2'], ['cos(2*x)', 'cos(x)^2 + sin(x)^2'],
  ['tan(x)', 'sin(x)/cos(x)'], ['sin(x)^2 + cos(x)^2', '1'], ['log(x^2)', '2ln(x)'], ['log(x*y)', 'ln x + ln y'],
  ['log10(x)', 'ln(x)/ln(10)'], ['log10(100*x)', '2 + log(x)'], ['exp(2*x)', 'e^(2x)'], ['exp(x + 1)', 'e*e^x'],
  ['sqrt(x^2)', '|x|'], ['sqrt(4*x^2)', '2x'], ['sqrt(8)', '2√2'], ['sqrt(12)', '3√2'], ['pi*r^2', 'πr²'],
  ['2*pi*r', 'π2r'], ['(x^2 - 1)/(x - 1)', 'x + 1'], ['x + 1', '(x^2-1)/(x-1)'], ['1/(1/x)', 'x'],
  ['abs(x - 3)', '|3 - x|'], ['abs(x) * abs(y)', '|xy|'], ['abs(x + y)', '|x| + |y|'], ['V/I', 'R = V/I'],
  ['sqrt(P/R)', '√P/√R'], ['sqrt(P/R)', '√(P/R)'], ['(a + b)^3', 'a³ + 3a²b + 3ab² + b³'], ['(a + b)^3', 'a³ + b³'], ['x^(1/2)', '√x'],
  ['x^(-1)', '1/x'], ['2^(x + 1)', '2·2^x'], ['2^(x + 1)', '2^x + 2'], ['10^(log10(x))', 'x'],
  ['atan(1)', 'π/4'], ['asin(x)', 'acos(x)'], ['(1 + x)^(1/2)', 'sqrt(1+x)'], ['x/(x + 1)', '1 - 1/(x+1)'],
  ['1/(x - 1) - 1/(x + 1)', '2/(x²-1)'], ['1/(x - 1) + 1/(x + 1)', '2/(x²-1)'], ['3*x^2*y', '3yx²'],
];
for (const [e, i] of D) add('any', e, i, 'identity');

const out = [];
for (const p of pairs) {
  const spec = { type: 'expression', [p.form]: true };
  const r = await check(spec, p.expected, p.input);
  let inputText = null;
  try { inputText = normalise(p.input).text; } catch (e) { inputText = null; }
  out.push({ ...p, expectedText: normalise(p.expected, { logIsLn: true }).text, inputText, verdict: r.verdict, note: r.note || null });
}
writeFileSync(new URL('./pairs.json', import.meta.url), JSON.stringify(out, null, 1));
console.log(`wrote ${out.length} pairs`);
