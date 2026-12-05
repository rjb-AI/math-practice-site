// B11 Expressions (Topic Map v5.1 B11). Contract §3. No calculator.
// Also exports the small polynomial helpers used by B12–B14 (terms with exact coefficients).
//
// Expression answers (math.js text) use natural term order, the same order as the display (the keypad's → leaves
// an exponent or √ slot, so no reordering is needed; algebra release, item 5). A one-term fraction answer is
// "top/bottom"; a root is "sqrt(…)".
import { F, key, texQ, decStr, MINUS, gcd } from '../core/num.js';
import { int, choose, pick } from '../core/rng.js';
import { shuffle, ans, fin } from './A8.js';

// ------------------------------------------------------------------ term helpers
// A term is {c: string (exact rational "3", "-1/2"), m: string monomial key: "" | "x" | "x^2" | "x*y" | "a*b^2"}.
// Monomial keys are canonical: letters in alphabetical order, power written ^p (p > 1).
const parseMono = (m) => { const o = {}; if (!m) return o; for (const f of m.split('*')) { const [l, p] = f.split('^'); o[l] = (o[l] || 0) + (p ? +p : 1); } return o; };
const monoKeyOf = (o) => Object.keys(o).filter((l) => o[l]).sort().map((l) => (o[l] > 1 ? `${l}^${o[l]}` : l)).join('*');
export const monoMul = (a, b) => { const o = parseMono(a); const p = parseMono(b); for (const l in p) o[l] = (o[l] || 0) + p[l]; return monoKeyOf(o); };
export const monoTex = (m) => { const o = parseMono(m); return Object.keys(o).sort().map((l) => (o[l] > 1 ? `${l}^{${o[l]}}` : l)).join(''); };
// math.js text of a monomial: letters in alphabetical order, as displayed (a^2*b)
const monoJs = (m) => { const o = parseMono(m); return Object.keys(o).sort().map((l) => (o[l] > 1 ? `${l}^${o[l]}` : l)).join('*'); };
const hasPow = (m) => /\^/.test(m);
export const T = (c, m = '') => ({ c: key(F(c)), m });
// LaTeX of a list of terms in the given order: 3x^{2} - x + \frac{1}{2}
export function termsTex(ts) {
  if (!ts.length) return '0';
  return ts.map((t, i) => {
    const c = F(t.c); const neg = c.s < 0n; const a = c.abs(); const mt = monoTex(t.m);
    const body = mt ? (a.equals(1) ? mt : `${texQ(a)}${mt}`) : texQ(a);
    return (i === 0 ? (neg ? '-' : '') : neg ? ' - ' : ' + ') + body;
  }).join('');
}
// Unicode plain text of a term list for prompts outside \( \) is never needed; everything goes in LaTeX.
// math.js text of the terms in the order given (callers pass the display order). Non-integer coefficients only in a
// one-term answer.
export function termsJs(ts) {
  if (!ts.length) return '0';
  const ord = ts;
  if (ord.some((t) => F(t.c).d !== 1n)) {
    if (ord.length !== 1) throw new Error('termsJs: fraction coefficients only in a one-term answer');
    const c = F(ord[0].c); const s = c.s < 0n ? '-' : ''; const n = c.abs().n.toString(), d = c.d.toString();
    return ord[0].m ? `${s}${n === '1' ? '' : n + '*'}${monoJs(ord[0].m)}/${d}` : `${s}${n}/${d}`;
  }
  return ord.map((t, i) => {
    const c = F(t.c); const neg = c.s < 0n; const a = c.abs().n.toString(); const mj = monoJs(t.m);
    const body = mj ? (a === '1' ? mj : `${a}*${mj}`) : a;
    return (i === 0 ? (neg ? '-' : '') : neg ? ' - ' : ' + ') + body;
  }).join('');
}
// collect like terms, keeping the order of first appearance; zero terms dropped
export function collect(ts) {
  const order = []; const sum = new Map();
  for (const t of ts) { if (!sum.has(t.m)) { sum.set(t.m, F(0)); order.push(t.m); } sum.set(t.m, sum.get(t.m).add(F(t.c))); }
  return order.filter((m) => !sum.get(m).equals(0)).map((m) => ({ c: key(sum.get(m)), m }));
}
export const scaleTerms = (k, mono, ts) => ts.map((t) => ({ c: key(F(k).mul(F(t.c))), m: monoMul(mono, t.m) }));
// a single coefficient-monomial in LaTeX, sign included ("-3x", "x", "-\frac{1}{2}")
export const termTex = (c, m = '') => termsTex([{ c: key(F(c)), m }]);
// a number for LaTeX in brackets when negative: (−3)
export const pm = (n) => (F(n).s < 0n ? `(${texQ(F(n))})` : texQ(F(n)));
const capital = (s) => s[0].toUpperCase() + s.slice(1);
export const decTex = (s) => String(s);
// letters used in an expression answer (math.js text or template boxes), for the keypad (params.vars)
export function lettersOf(v) {
  const txt = typeof v === 'string' ? v : (v.boxes || []).join(' ');
  return [...new Set((txt.replace(/sqrt|pi/g, '').match(/[A-Za-z]/g) || []))];
}
// an expression answer with params.vars set from its letters
export const eans = (value, display, params) => { const vars = lettersOf(value); return ans(value, display, vars.length ? { ...(params || {}), vars } : params); };
const ordinal = ['', '', 'twice', 'three times', 'four times', 'five times', 'six times'];

// ------------------------------------------------------------------ B11.notation
// Options are LaTeX strings; the right option is opts[0] before shuffling by `order`.
function notationOptions(x) {
  const { kind, c, a, b } = x;
  switch (kind) {
    case 'coef': return { q: `What is the value of \\(${c}${x.v}\\) when \\(${x.v} = ${a}\\)?`, o: a > 0 ? [c * a, Number(`${c}${a}`), c + a] : [c * a, c + a, c * -a], why: `\\(${c}${x.v}\\) means \\(${c} \\times ${x.v}\\): \\(${c} \\times ${pm(a)} = ${c * a}\\)` };
    case 'sq': return { q: `What is the value of \\(${x.v}^{2}\\) when \\(${x.v} = ${a}\\)?`, o: [a * a, 2 * a, a + 2], why: `\\(${x.v}^{2}\\) means \\(${x.v} \\times ${x.v}\\): \\(${pm(a)} \\times ${pm(a)} = ${a * a}\\)` };
    case 'means': {
      const n = a; const prod = Array(n).fill(x.v).join(' \\times ');
      return { q: `Which expression means \\(${prod}\\)?`, o: [`${x.v}^{${n}}`, `${n}${x.v}`, `${x.v} + ${n}`], tex: true, why: `${capital(['', '', 'two', 'three', 'four', 'five'][n])} \\(${x.v}\\)s multiplied together is written as a power: \\(${prod} = ${x.v}^{${n}}\\)` };
    }
    case 'means2': return { q: `Which expression means \\(${c} \\times ${x.v} \\times ${x.w}\\)?`, o: [`${c}${x.v}${x.w}`, `${c}${x.v} + ${x.w}`, `${c} + ${x.v}${x.w}`], tex: true, why: `Letters and numbers written next to each other are multiplied: \\(${c} \\times ${x.v} \\times ${x.w} = ${c}${x.v}${x.w}\\)` };
    case 'power': return { q: `What is the value of \\(${c}${x.v}^{2}\\) when \\(${x.v} = ${a}\\)?`, o: [c * a * a, (c * a) ** 2, 2 * c * a], why: `Square first, then multiply: \\(${pm(a)}^{2} = ${a * a}\\), and \\(${c} \\times ${a * a} = ${c * a * a}\\)` };
    case 'negsq': return { q: `What is the value of \\(-${x.v}^{2}\\) when \\(${x.v} = ${a}\\)?`, o: [-a * a, a * a, -2 * a], why: `\\(-${x.v}^{2}\\) means \\(-(${x.v}^{2})\\): square first, \\((${a})^{2} = ${a * a}\\), then the minus gives \\(${-a * a}\\)` };
    case 'mix': return { q: `What is the value of \\(${x.v}${x.w}^{2}\\) when \\(${x.v} = ${a}\\) and \\(${x.w} = ${b}\\)?`, o: [a * b * b, (a * b) ** 2, 2 * a * b], why: `Only \\(${x.w}\\) is squared: \\(${pm(b)}^{2} = ${b * b}\\), then \\(${a} \\times ${b * b} = ${a * b * b}\\)` };
    case 'sqsum': return { q: `What is the value of \\((${x.v} + ${x.w})^{2}\\) when \\(${x.v} = ${a}\\) and \\(${x.w} = ${b}\\)?`, o: [(a + b) ** 2, a * a + b * b, 2 * (a + b)], why: `Work out the bracket first: \\(${a} + ${pm(b)} = ${a + b}\\), then square it: \\(${pm(a + b)}^{2} = ${(a + b) ** 2}\\)` };
    default: throw new Error('notation kind ' + kind);
  }
}
const gNotation = {
  version: 1,
  inputs: '{kind: "coef"|"sq"|"means"|"means2"|"power"|"negsq"|"mix"|"sqsum", v: letter, w?: letter, c?: int, a?: int, b?: int, order: int[3] (permutation; option i shown in position j where order[j] = i, option 0 is right)}',
  draw(L, r) {
    const v = choose(r, ['a', 'x', 'n', 'p', 'y', 't']);
    const w = choose(r, ['b', 'q', 'k'].filter((u) => u !== v));
    const order = shuffle(r, [0, 1, 2]);
    const ok = (x) => { const o = notationOptions(x).o; return new Set(o.map(String)).size === 3; };
    const kinds = { 1: ['coef', 'sq', 'means'], 2: ['coef', 'sq', 'means2', 'means'], 3: ['power', 'negsq', 'sq'], 4: ['mix', 'sqsum', 'power', 'negsq'] }[L];
    const kind = choose(r, kinds);
    return pick(r, () => {
      const base = { kind, v, order };
      if (kind === 'coef') return { ...base, c: int(r, 2, 9), a: L === 1 ? int(r, 2, 9) : -int(r, 2, 9) };
      if (kind === 'sq') return { ...base, a: L === 1 ? int(r, 3, 9) : L === 2 ? -int(r, 2, 9) : -int(r, 4, 12) };
      if (kind === 'means') return { ...base, a: L === 1 ? int(r, 2, 3) : int(r, 3, 5) };
      if (kind === 'means2') return { ...base, w, c: int(r, 2, 9) };
      if (kind === 'power') return { ...base, c: int(r, 2, 5), a: choose(r, [-1, 1]) * int(r, 2, 6) };
      if (kind === 'negsq') return { ...base, a: -int(r, 2, 9) };
      if (kind === 'mix') return { ...base, w, a: int(r, 2, 6), b: -int(r, 2, 6) };
      return { ...base, w, a: int(r, 2, 8), b: -int(r, 1, 9) };
    }, (x) => ok(x) && (x.kind !== 'sqsum' || x.a + x.b !== 0));
  },
  build(L, x) {
    const N = notationOptions(x);
    const opts = N.o.map((o) => `\\(${N.tex ? o : String(o)}\\)`);
    const shown = x.order.map((i) => opts[i]);
    const right = opts[0]; const disp = N.tex ? N.o[0] : String(N.o[0]);
    return { prompt: N.q, answer: ans(right, disp, { options: shown }), solution: fin([N.why], disp) };
  },
};

// ------------------------------------------------------------------ B11.write-expr
// Each template: words(p) → prompt phrase; js(p) → value; tex(p) → display; lines(p) → solution lines; vars(p)
const WE = {
  plus: { L: 1, words: (p) => `\\(${p.k}\\) more than \\(${p.v}\\)`, tex: (p) => `${p.v} + ${p.k}`, js: (p) => `${p.v} + ${p.k}`, why: (p) => `"More than" adds on to \\(${p.v}\\)` },
  less: { L: 1, words: (p) => `\\(${p.k}\\) less than \\(${p.v}\\)`, tex: (p) => `${p.v} - ${p.k}`, js: (p) => `${p.v} - ${p.k}`, why: (p) => `"\\(${p.k}\\) less than \\(${p.v}\\)" starts at \\(${p.v}\\) and takes \\(${p.k}\\) away (not \\(${p.k} - ${p.v}\\))` },
  times: { L: 1, words: (p) => `\\(${p.v}\\) multiplied by \\(${p.k}\\)`, tex: (p) => `${p.k}${p.v}`, js: (p) => `${p.k}*${p.v}`, why: (p) => `Write the number in front of the letter: \\(${p.v} \\times ${p.k} = ${p.k}${p.v}\\)` },
  div: { L: 1, words: (p) => `\\(${p.v}\\) divided by \\(${p.k}\\)`, tex: (p) => `\\frac{${p.v}}{${p.k}}`, js: (p) => `${p.v}/${p.k}`, why: (p) => `Division is written as a fraction: \\(${p.v} \\div ${p.k} = \\frac{${p.v}}{${p.k}}\\)` },
  subfrom: { L: 1, words: (p) => `\\(${p.v}\\) subtracted from \\(${p.k}\\)`, tex: (p) => `${p.k} - ${p.v}`, js: (p) => `${p.k} - ${p.v}`, why: (p) => `"Subtracted from \\(${p.k}\\)" starts at \\(${p.k}\\) and takes \\(${p.v}\\) away` },
  kSum: { L: 2, words: (p) => `${ordinal[p.k]} the sum of \\(${p.v}\\) and \\(${p.m}\\)`, tex: (p) => `${p.k}(${p.v} + ${p.m})`, js: (p) => `${p.k}*(${p.v} + ${p.m})`, why: (p) => `The sum \\(${p.v} + ${p.m}\\) is worked out first, so it goes in a bracket: \\(${p.k}(${p.v} + ${p.m})\\)` },
  timesLess: { L: 2, words: (p) => `\\(${p.k}\\) less than \\(${p.m}\\) times \\(${p.v}\\)`, tex: (p) => `${p.m}${p.v} - ${p.k}`, js: (p) => `${p.m}*${p.v} - ${p.k}`, why: (p) => `Start with \\(${p.m}\\) times \\(${p.v}\\), which is \\(${p.m}${p.v}\\), then take \\(${p.k}\\) away` },
  prodMinus: { L: 2, words: (p) => `the product of \\(${p.v}\\) and \\(${p.w}\\), minus \\(${p.k}\\)`, tex: (p) => `${p.v}${p.w} - ${p.k}`, js: (p) => `${p.v}*${p.w} - ${p.k}`, why: (p) => `The product of \\(${p.v}\\) and \\(${p.w}\\) is \\(${p.v}${p.w}\\); then subtract \\(${p.k}\\)` },
  diffTimes: { L: 2, words: (p) => `\\(${p.v}\\) minus \\(${p.w}\\), all multiplied by \\(${p.k}\\)`, tex: (p) => `${p.k}(${p.v} - ${p.w})`, js: (p) => `${p.k}*(${p.v} - ${p.w})`, why: (p) => `"All multiplied" means the whole difference: \\(${p.k}(${p.v} - ${p.w})\\)` },
  lots: { L: 2, words: (p) => `\\(${p.k}\\) lots of \\(${p.v}\\) added to \\(${p.m}\\) lots of \\(${p.w}\\)`, tex: (p) => `${p.k}${p.v} + ${p.m}${p.w}`, js: (p) => `${p.k}*${p.v} + ${p.m}*${p.w}`, why: (p) => `\\(${p.k}\\) lots of \\(${p.v}\\) is \\(${p.k}${p.v}\\) and \\(${p.m}\\) lots of \\(${p.w}\\) is \\(${p.m}${p.w}\\)` },
  sqPlus: { L: 3, words: (p) => `the square of \\(${p.v}\\), plus \\(${p.k}\\)`, tex: (p) => `${p.v}^{2} + ${p.k}`, js: (p) => `${p.k} + ${p.v}^2`, why: (p) => `The square of \\(${p.v}\\) is \\(${p.v}^{2}\\) (not \\(2${p.v}\\)); then add \\(${p.k}\\)` },
  sumOver: { L: 3, words: (p) => `the sum of \\(${p.v}\\) and \\(${p.k}\\), divided by \\(${p.m}\\)`, tex: (p) => `\\frac{${p.v} + ${p.k}}{${p.m}}`, js: (p) => `(${p.v} + ${p.k})/${p.m}`, why: (p) => `The whole sum \\(${p.v} + ${p.k}\\) is divided, so it all goes on top of the fraction` },
  sqSum: { L: 3, words: (p) => `the square of the sum of \\(${p.v}\\) and \\(${p.w}\\)`, tex: (p) => `(${p.v} + ${p.w})^{2}`, js: (p) => `(${p.v} + ${p.w})^2`, why: (p) => `Add first, so the sum goes in a bracket, then square the bracket: \\((${p.v} + ${p.w})^{2}\\)` },
  cubeLess: { L: 3, words: (p) => `\\(${p.k}\\) less than the cube of \\(${p.v}\\)`, tex: (p) => `${p.v}^{3} - ${p.k}`, js: (p) => `-${p.k} + ${p.v}^3`, why: (p) => `The cube of \\(${p.v}\\) is \\(${p.v}^{3}\\); "\\(${p.k}\\) less" takes \\(${p.k}\\) away from it` },
  fracLess: { L: 3, words: (p) => `\\(${p.k}\\) less than \\(${p.v}\\) divided by \\(${p.m}\\)`, tex: (p) => `\\frac{${p.v}}{${p.m}} - ${p.k}`, js: (p) => `(${p.v} - ${p.k * p.m})/${p.m}`, why: (p) => `\\(${p.v}\\) divided by \\(${p.m}\\) is \\(\\frac{${p.v}}{${p.m}}\\); then take \\(${p.k}\\) away` },
  taxi: { L: 4, ctx: (p) => `A taxi charges £\\(${p.k}\\) plus £\\(${p.m}\\) for every mile. Write an expression for the cost, in pounds, of a journey of \\(${p.v}\\) miles.`, tex: (p) => `${p.k} + ${p.m}${p.v}`, js: (p) => `${p.k} + ${p.m}*${p.v}`, why: (p) => `\\(${p.v}\\) miles at £\\(${p.m}\\) each cost \\(${p.m}${p.v}\\); add the fixed £\\(${p.k}\\)` },
  tickets: { L: 4, ctx: (p) => `Adult tickets cost £\\(${p.v}\\) each and child tickets cost £\\(${p.w}\\) each. Write an expression for the cost, in pounds, of \\(${p.k}\\) adult and \\(${p.m}\\) child tickets.`, tex: (p) => `${p.k}${p.v} + ${p.m}${p.w}`, js: (p) => `${p.k}*${p.v} + ${p.m}*${p.w}`, why: (p) => `\\(${p.k}\\) adults cost \\(${p.k}${p.v}\\) and \\(${p.m}\\) children cost \\(${p.m}${p.w}\\); add them` },
  rect: { L: 4, ctx: (p) => `A rectangle is \\((${p.v} + ${p.k})\\) cm long and \\(${p.v}\\) cm wide. Write an expression for its perimeter in cm.`, tex: (p) => `4${p.v} + ${2 * p.k}`, js: (p) => `4*${p.v} + ${2 * p.k}`, why: (p) => `Perimeter = two lengths + two widths: \\(2(${p.v} + ${p.k}) + 2${p.v} = 2${p.v} + ${2 * p.k} + 2${p.v} = 4${p.v} + ${2 * p.k}\\)` },
  reel: { L: 4, ctx: (p) => `A reel holds \\(${p.k}\\) m of cable. \\(${p.v}\\) pieces, each \\(${p.w}\\) m long, are cut off. Write an expression for the length of cable left, in m.`, tex: (p) => `${p.k} - ${p.v}${p.w}`, js: (p) => `${p.k} - ${p.v}*${p.w}`, why: (p) => `\\(${p.v}\\) pieces of \\(${p.w}\\) m use \\(${p.v} \\times ${p.w} = ${p.v}${p.w}\\) m; take that from \\(${p.k}\\)` },
};
const gWriteExpr = {
  version: 1,
  inputs: '{t: template id, p: {v: letter, w?: letter, k: int, m?: int}} — template table in data/specs/B11.md',
  draw(L, r) {
    const ids = Object.keys(WE).filter((k) => WE[k].L === L);
    const t = choose(r, ids);
    const v = choose(r, ['x', 'n', 'y', 'a', 'p', 't']);
    const w = choose(r, ['b', 'q', 'k', 'y'].filter((u) => u !== v));
    let p;
    if (t === 'taxi') p = { v: choose(r, ['m', 'd', 'x']), k: int(r, 2, 6), m: int(r, 2, 4) };
    else if (t === 'tickets') p = { v: 'a', w: 'c', k: int(r, 2, 6), m: int(r, 2, 6) };
    else if (t === 'rect') p = { v: choose(r, ['x', 'w']), k: int(r, 2, 9) };
    else if (t === 'reel') p = { v: 'n', w: choose(r, ['p', 'L']), k: choose(r, [50, 100, 200, 250]) };
    else if (t === 'kSum') p = { v, k: int(r, 2, 6), m: int(r, 2, 9) };
    else if (t === 'fracLess' || t === 'sumOver') p = { v, k: int(r, 1, 9), m: int(r, 2, 5) };
    else if (['timesLess', 'lots'].includes(t)) p = { v, w, k: int(r, 2, 9), m: int(r, 2, 9) };
    else p = { v, w, k: int(r, 2, 12) };
    if (!['prodMinus', 'diffTimes', 'lots', 'sqSum', 'tickets', 'reel'].includes(t)) delete p.w;
    return { t, p };
  },
  build(L, x) {
    const W = WE[x.t]; const p = x.p;
    const prompt = W.ctx ? W.ctx(p) : `Write an expression for ${W.words(p)}.`;
    const disp = W.tex(p);
    return { prompt, answer: eans(W.js(p), disp), solution: fin([W.why(p)], disp) };
  },
};

// ------------------------------------------------------------------ B11.collect
// inputs: {terms: term[] (shown in this order), ctx?: "tri"|"rect", sides?: term[][] (L4 shape sides)}
// display order: higher powers first, number last
export const tidy = (ts) => [...ts.filter((t) => hasPow(t.m)), ...ts.filter((t) => t.m && !hasPow(t.m)), ...ts.filter((t) => !t.m)];
const groupLine = (ts) => {
  const res = collect(ts); const ms = [...new Set(ts.map((t) => t.m))];
  return ms.map((m) => {
    const g = ts.filter((t) => t.m === m); const sum = res.find((t) => t.m === m);
    const what = m ? `\\(${monoTex(m)}\\) terms` : 'Numbers';
    if (g.length === 1) return `${what}: just \\(${termsTex(g)}\\)`;
    return `${what}: \\(${termsTex(g)} = ${sum ? termsTex([sum]) : '0'}\\)`;
  });
};
const gCollect = {
  version: 1,
  inputs: '{terms: {c: string, m: string}[], ctx?: "tri"|"rect", sides?: {c, m}[][]} (value = like terms of `terms` collected; for ctx the perimeter of the sides)',
  draw(L, r) {
    const nzI = (lo, hi) => pick(r, () => int(r, lo, hi), (v) => v !== 0);
    const ok = (ts) => { const c = collect(ts); return c.length >= 1 && c.filter((t) => hasPow(t.m)).length <= 1 && c.every((t) => F(t.c).d === 1n) && new Set(ts.map((t) => t.m)).size === c.length; };
    if (L === 1) {
      const v = choose(r, ['x', 'a', 'y', 'n']);
      return pick(r, () => {
        const shape = int(r, 0, 2);
        if (shape === 0) return { terms: [T(int(r, 2, 9), v), T(int(r, 1, 9), v)] };
        if (shape === 1) { const a = int(r, 2, 9); return { terms: [T(a, v), T(-int(r, 1, a - 1), v), T(int(r, 1, 9))] }; }
        return { terms: [T(int(r, 1, 9), v), T(int(r, 1, 9)), T(int(r, 1, 9), v), T(int(r, 1, 9))] };
      }, (x) => ok(x.terms));
    }
    if (L === 2) {
      const [v, w] = choose(r, [['x', 'y'], ['a', 'b'], ['p', 'q'], ['m', 'n']]);
      return pick(r, () => {
        const ms = shuffle(r, [v, v, w, w, choose(r, [v, w, ''])]);
        return { terms: ms.map((m) => T(nzI(-9, 9), m)) };
      }, (x) => ok(x.terms) && collect(x.terms).filter((t) => t.m).length === 2 && x.terms.filter((t) => F(t.c).s < 0n).length >= 2);
    }
    if (L === 3) {
      const kind = choose(r, ['pow', 'pow', 'frac', 'xy']);
      if (kind === 'frac') {
        const v = choose(r, ['x', 'y', 'a']);
        return pick(r, () => { const d1 = int(r, 2, 6), d2 = int(r, 2, 6); return { terms: [T(`${int(r, 1, d1 - 1) || 1}/${d1}`, v), T(`${choose(r, [1, -1]) * int(r, 1, d2)}/${d2}`, v)] }; },
          (x) => { const c = collect(x.terms); return c.length === 1 && F(c[0].c).d !== 1n && F(x.terms[0].c).d !== F(x.terms[1].c).d; });
      }
      if (kind === 'xy') {
        return pick(r, () => ({ terms: shuffle(r, [T(nzI(-9, 9), 'x*y'), T(nzI(-9, 9), 'x*y'), T(nzI(-9, 9), 'x'), T(nzI(-9, 9), 'y'), T(nzI(-9, 9), 'x')]) }),
          (x) => ok(x.terms) && collect(x.terms).length === 3);
      }
      const v = choose(r, ['x', 'a', 'y']);
      return pick(r, () => ({ terms: shuffle(r, [T(nzI(-9, 9), `${v}^2`), T(nzI(-9, 9), v), T(nzI(-9, 9), `${v}^2`), T(nzI(-9, 9), v), T(nzI(-9, 9))]) }),
        (x) => ok(x.terms) && collect(x.terms).length === 3);
    }
    const ctx = choose(r, ['tri', 'rect', 'mix']);
    if (ctx === 'mix') {
      return pick(r, () => ({ terms: shuffle(r, [T(nzI(-9, 9), 'x^2'), T(nzI(-9, 9), 'x*y'), T(nzI(-9, 9), 'x'), T(nzI(-9, 9), 'x^2'), T(nzI(-9, 9), 'x*y'), T(nzI(-9, 9), 'x'), T(nzI(-9, 9))]) }),
        (x) => ok(x.terms) && collect(x.terms).length >= 3);
    }
    const v = choose(r, ['x', 'a', 'y']);
    const side = () => [T(int(r, 1, 6), v), T(nzI(-5, 9))];
    if (ctx === 'tri') return pick(r, () => ({ ctx, sides: [side(), side(), side()] }), (x) => x.sides.every((s) => F(s[1].c).s > 0n || F(s[0].c).compare(2) >= 0) && collect(x.sides.flat()).length === 2);
    return pick(r, () => ({ ctx, sides: [side(), side()] }), (x) => collect(x.sides.flat()).length === 2);
  },
  build(L, x) {
    if (x.ctx) {
      const unit = 'cm';
      const sideTex = x.sides.map((s) => `(${termsTex(s)})`);
      const all = x.ctx === 'tri' ? x.sides.flat() : [...x.sides[0], ...x.sides[0], ...x.sides[1], ...x.sides[1]];
      const res = collect(all); const disp = termsTex(tidy(res));
      const prompt = x.ctx === 'tri'
        ? `A triangle has sides \\(${sideTex.join(',\\ ')}\\) ${unit}. Write a simplified expression for its perimeter in ${unit}.`
        : `A rectangle is \\(${sideTex[0]}\\) ${unit} long and \\(${sideTex[1]}\\) ${unit} wide. Write a simplified expression for its perimeter in ${unit}.`;
      const first = x.ctx === 'tri' ? `Add the three sides: \\(${termsTex(all)}\\)` : `Perimeter = 2 lengths + 2 widths: \\(${termsTex(all)}\\)`;
      return { prompt, answer: eans(termsJs(tidy(res)), disp), solution: fin([first, ...groupLine(all)], disp) };
    }
    const res = collect(x.terms); const disp = termsTex(tidy(res));
    const lines = groupLine(x.terms);
    return { prompt: `Simplify \\(${termsTex(x.terms)}\\).`, answer: eans(termsJs(tidy(res)), disp), solution: fin(lines.slice(0, 5), disp) };
  },
};

// ------------------------------------------------------------------ B11.substitute
// Expression forms (value with exact arithmetic):
//   lin: a·v + b ; lin2: a·v + b·w ; kminus: k − a·v ; sq: a·v² + b·v + c ; negsq: −v² + k ; frac: (v + w)/k
//   formula (L4): see FORMULAS
const FORMULAS = {
  v: { f: 'v = u + at', ask: 'v', vars: ['u', 'a', 't'], val: (q) => q.u.add(q.a.mul(q.t)), what: 'the final speed \\(v\\) in m/s',
    work: (q) => { const at = q.a.mul(q.t); return [`\\(v = ${dq(q.u)} + ${dqp(q.a)} \\times ${dqp(q.t)}\\)`, `Multiply first: \\(${dqp(q.a)} \\times ${dqp(q.t)} = ${dq(at)}\\)`, `\\(v = ${dq(q.u)} + ${dqp(at)} = ${dq(q.u.add(at))}\\)`]; } },
  s: { f: 's = ut + \\frac{1}{2}at^{2}', ask: 's', vars: ['u', 't', 'a'], val: (q) => q.u.mul(q.t).add(F(1, 2).mul(q.a).mul(q.t).mul(q.t)), what: 'the distance \\(s\\) in m',
    work: (q) => { const ut = q.u.mul(q.t), h = F(1, 2).mul(q.a).mul(q.t).mul(q.t); return [`\\(s = ${dq(q.u)} \\times ${dqp(q.t)} + \\frac{1}{2} \\times ${dqp(q.a)} \\times ${dqp(q.t)}^{2}\\)`, `\\(${dq(q.u)} \\times ${dqp(q.t)} = ${dq(ut)}\\); \\(${dqp(q.t)}^{2} = ${dq(q.t.mul(q.t))}\\), and \\(\\frac{1}{2} \\times ${dqp(q.a)} \\times ${dq(q.t.mul(q.t))} = ${dq(h)}\\)`, `\\(s = ${dq(ut)} + ${dqp(h)} = ${dq(ut.add(h))}\\)`]; } },
  P: { f: 'P = I^{2}R', ask: 'P', vars: ['I', 'R'], val: (q) => q.I.mul(q.I).mul(q.R), what: 'the power \\(P\\) in watts',
    work: (q) => [`\\(P = ${dqp(q.I)}^{2} \\times ${dq(q.R)}\\)`, `Square first: \\(${dqp(q.I)}^{2} = ${dq(q.I.mul(q.I))}\\)`, `\\(P = ${dq(q.I.mul(q.I))} \\times ${dq(q.R)} = ${dq(q.I.mul(q.I).mul(q.R))}\\)`] },
  F: { f: 'F = 1.8C + 32', ask: 'F', vars: ['C'], val: (q) => F(9, 5).mul(q.C).add(32), what: 'the temperature \\(F\\) in °F',
    work: (q) => { const m = F(9, 5).mul(q.C); return [`\\(F = 1.8 \\times ${dqp(q.C)} + 32\\)`, `Multiply first: \\(1.8 \\times ${dqp(q.C)} = ${dq(m)}\\)`, `\\(F = ${dq(m)} + 32 = ${dq(m.add(32))}\\)`]; } },
  E: { f: 'E = \\frac{1}{2}mv^{2}', ask: 'E', vars: ['m', 'v'], val: (q) => F(1, 2).mul(q.m).mul(q.v).mul(q.v), what: 'the kinetic energy \\(E\\) in joules',
    work: (q) => [`\\(E = \\frac{1}{2} \\times ${dq(q.m)} \\times ${dq(q.v)}^{2}\\)`, `Square first: \\(${dq(q.v)}^{2} = ${dq(q.v.mul(q.v))}\\)`, `\\(E = \\frac{1}{2} \\times ${dq(q.m)} \\times ${dq(q.v.mul(q.v))} = ${dq(F(1, 2).mul(q.m).mul(q.v).mul(q.v))}\\)`] },
};
const dq = (f) => decStr(F(f)); // exact decimal text of a terminating rational
const dqp = (f) => (F(f).s < 0n ? `(${dq(f)})` : dq(f));
function subVal(x) {
  const g = (k) => F(x.vals[k]);
  switch (x.form) {
    case 'lin': return F(x.a).mul(g('v')).add(F(x.b));
    case 'lin2': return F(x.a).mul(g('v')).add(F(x.b).mul(g('w')));
    case 'kminus': return F(x.k).sub(F(x.a).mul(g('v')));
    case 'sq': return F(x.a).mul(g('v')).mul(g('v')).add(F(x.b).mul(g('v'))).add(F(x.c));
    case 'negsq': return g('v').mul(g('v')).neg().add(F(x.k));
    case 'frac': return g('v').add(g('w')).div(F(x.k));
    default: { const q = {}; for (const k of FORMULAS[x.form].vars) q[k] = g(k); return FORMULAS[x.form].val(q); }
  }
}
const gSubstitute = {
  version: 1,
  inputs: '{form: "lin"|"lin2"|"kminus"|"sq"|"negsq"|"frac"|"v"|"s"|"P"|"F"|"E", names?: {v, w}, a?, b?, c?, k?: int, vals: {name: decimal string}} — forms in data/specs/B11.md',
  draw(L, r) {
    const nz = (lo, hi) => pick(r, () => int(r, lo, hi), (v) => v !== 0);
    const [v, w] = choose(r, [['x', 'y'], ['a', 'b'], ['p', 'q'], ['m', 'n']]);
    if (L === 1) {
      const form = choose(r, ['lin', 'lin']);
      return { form, names: { v }, a: int(r, 2, 9), b: choose(r, [1, -1]) * int(r, 1, 9), vals: { v: String(int(r, 1, 10)) } };
    }
    if (L === 2) {
      const form = choose(r, ['lin', 'lin2', 'kminus']);
      if (form === 'lin') return { form, names: { v }, a: nz(-9, 9), b: nz(-12, 12), vals: { v: String(-int(r, 1, 9)) } };
      if (form === 'kminus') return { form, names: { v }, k: int(r, 1, 12), a: int(r, 2, 9), vals: { v: String(-int(r, 1, 9)) } };
      return pick(r, () => ({ form, names: { v, w }, a: nz(-9, 9), b: nz(-9, 9), vals: { v: String(nz(-9, 9)), w: String(nz(-9, 9)) } }), (x) => +x.vals.v < 0 || +x.vals.w < 0);
    }
    if (L === 3) {
      const form = choose(r, ['sq', 'negsq', 'frac', 'sq']);
      const half = () => dq(F(choose(r, [-1, 1]) * (2 * int(r, 0, 4) + 1), 2));
      if (form === 'sq') return pick(r, () => ({ form, names: { v }, a: nz(-4, 4), b: nz(-9, 9), c: int(r, -9, 9), vals: { v: int(r, 0, 1) ? String(-int(r, 1, 6)) : half() } }), (x) => !subVal(x).equals(0));
      if (form === 'negsq') return { form, names: { v }, k: int(r, 1, 20), vals: { v: String(-int(r, 2, 9)) } };
      return pick(r, () => ({ form, names: { v, w }, k: choose(r, [2, 4, 5, 8]), vals: { v: String(nz(-15, 15)), w: dq(F(nz(-30, 30), 2)) } }), (x) => !subVal(x).equals(0) && (+x.vals.v < 0 || +x.vals.w < 0));
    }
    const form = choose(r, Object.keys(FORMULAS));
    const d1 = (lo, hi) => dq(F(int(r, lo, hi), 10));
    if (form === 'v') return { form, vals: { u: String(int(r, 0, 30)), a: choose(r, ['-9.8', '-2.5', '1.5', '2.5', '4']), t: String(int(r, 1, 6)) } };
    if (form === 's') return { form, vals: { u: String(int(r, 0, 20)), t: String(int(r, 1, 6)), a: choose(r, ['-4', '-2', '1.5', '2', '3', '9.8']) } };
    if (form === 'P') return { form, vals: { I: choose(r, ['0.5', '1.5', '2.5', '0.2', '3', '1.2']), R: String(int(r, 2, 50)) } };
    if (form === 'F') return { form, vals: { C: choose(r, [String(-int(r, 1, 40)), dq(F(-(2 * int(r, 1, 20) + 1), 2))]) } };
    return { form, vals: { m: String(int(r, 2, 20)), v: choose(r, [String(int(r, 2, 12)), d1(5, 95)]) } };
  },
  build(L, x) {
    const val = subVal(x); const vs = L <= 2 ? val.toFraction() : dq(val);
    if (L <= 2 && val.d !== 1n) throw new Error('substitute L1–2 must be whole');
    const n = x.names || {}; const V = n.v, W = n.w; const g = (k) => x.vals[k];
    const sub = (k) => dqp(g(k));
    let exprTex, subTex, prompt, lines = [];
    switch (x.form) {
      case 'lin': exprTex = termsTex([T(x.a, V), T(x.b)]); subTex = `${x.a === 1 ? '' : x.a === -1 ? '-' : x.a + ' \\times '}${sub('v')} ${x.b < 0 ? '-' : '+'} ${Math.abs(x.b)}`;
        lines = [`Replace \\(${V}\\) with \\(${g('v')}\\): \\(${subTex}\\)`, `\\(${x.a} \\times ${sub('v')} = ${dq(F(x.a).mul(F(g('v'))))}\\), then \\(${dq(F(x.a).mul(F(g('v'))))} ${x.b < 0 ? '-' : '+'} ${Math.abs(x.b)} = ${vs}\\)`]; break;
      case 'lin2': { exprTex = termsTex([T(x.a, V), T(x.b, W)]); const p1 = F(x.a).mul(F(g('v'))), p2 = F(x.b).mul(F(g('w')));
        lines = [`Replace \\(${V}\\) with \\(${g('v')}\\) and \\(${W}\\) with \\(${g('w')}\\): \\(${x.a} \\times ${sub('v')} + ${pm(x.b)} \\times ${sub('w')}\\)`, `\\(${x.a} \\times ${sub('v')} = ${dq(p1)}\\) and \\(${pm(x.b)} \\times ${sub('w')} = ${dq(p2)}\\)`, `\\(${dq(p1)} + ${dqp(p2)} = ${vs}\\)`]; break; }
      case 'kminus': { exprTex = `${x.k} - ${x.a}${V}`; const p = F(x.a).mul(F(g('v')));
        lines = [`Replace \\(${V}\\) with \\(${g('v')}\\): \\(${x.k} - ${x.a} \\times ${sub('v')}\\)`, `Multiply first: \\(${x.a} \\times ${sub('v')} = ${dq(p)}\\)`, `\\(${x.k} - ${dqp(p)} = ${vs}\\)`]; break; }
      case 'sq': { exprTex = termsTex([T(x.a, `${V}^2`), T(x.b, V), ...(x.c ? [T(x.c)] : [])]); const s = F(g('v')).mul(F(g('v'))); const p1 = F(x.a).mul(s), p2 = F(x.b).mul(F(g('v')));
        lines = [`Replace \\(${V}\\) with \\(${g('v')}\\), in a bracket: \\(${x.a} \\times ${sub('v')}^{2} + ${pm(x.b)} \\times ${sub('v')}${x.c ? ` + ${pm(x.c)}` : ''}\\)`, `Square first: \\(${sub('v')}^{2} = ${dq(s)}\\), so \\(${x.a} \\times ${dq(s)} = ${dq(p1)}\\)`, `\\(${pm(x.b)} \\times ${sub('v')} = ${dq(p2)}\\)`, `\\(${dq(p1)} + ${dqp(p2)}${x.c ? ` + ${pm(x.c)}` : ''} = ${vs}\\)`]; break; }
      case 'negsq': { exprTex = `-${V}^{2} + ${x.k}`; const s = F(g('v')).mul(F(g('v')));
        lines = [`\\(-${V}^{2}\\) means \\(-(${V}^{2})\\): square first, \\(${sub('v')}^{2} = ${dq(s)}\\)`, `Then the minus: \\(-${dq(s)} + ${x.k} = ${vs}\\)`]; break; }
      case 'frac': { exprTex = `\\frac{${V} + ${W}}{${x.k}}`; const s = F(g('v')).add(F(g('w')));
        lines = [`Top: \\(${g('v')} + ${sub('w')} = ${dq(s)}\\)`, `Divide by \\(${x.k}\\): \\(${dq(s)} \\div ${x.k} = ${vs}\\)`]; break; }
      default: {
        const Fm = FORMULAS[x.form]; const q = {}; for (const k of Fm.vars) q[k] = F(g(k));
        const given = Fm.vars.map((k) => `\\(${k} = ${g(k)}\\)`).join(', ');
        prompt = `Use the formula \\(${Fm.f}\\) to find ${Fm.what} when ${given}.`;
        lines = Fm.work(q);
        const disp = `${vs}`;
        return { prompt, answer: ans(vs, disp), solution: fin(lines, disp) };
      }
    }
    const given = W ? `\\(${V} = ${g('v')}\\) and \\(${W} = ${g('w')}\\)` : `\\(${V} = ${g('v')}\\)`;
    prompt = `Work out the value of \\(${exprTex}\\) when ${given}.`;
    return { prompt, answer: ans(vs, vs), solution: fin(lines, vs) };
  },
};

// ------------------------------------------------------------------ B11.expand-single
// inputs: {parts: [{k: term (outside), in: term[] (inside)}], ...}; value = Σ k × each inside term, collected
const bracketTex = (p, i) => {
  const k = p.k; const c = F(k.c); const mt = monoTex(k.m);
  let out;
  if (!mt && c.equals(1)) out = ''; else if (!mt && c.equals(-1)) out = '-';
  else out = termsTex([k]);
  if (i > 0) out = c.s < 0n ? ` - ${out.slice(1)}` : ` + ${out}`;
  return `${out}(${termsTex(p.in)})`;
};
const gExpand = {
  version: 1,
  inputs: '{parts: {k: {c, m}, in: {c, m}[]}[]} (value = Σ over parts of k × each term of in, like terms collected)',
  draw(L, r) {
    const nz = (lo, hi) => pick(r, () => int(r, lo, hi), (v) => v !== 0);
    const v = choose(r, ['x', 'a', 'y', 'n', 'p']);
    if (L === 1) return { parts: [{ k: T(int(r, 2, 9)), in: [T(int(r, 1, 6), v), T(int(r, 1, 9))] }] };
    if (L === 2) {
      const kind = choose(r, ['neg', 'neg', 'two', 'minus1']);
      if (kind === 'minus1') return { parts: [{ k: T(-1), in: [T(int(r, 1, 6), v), T(-int(r, 1, 9))] }] };
      const k2 = () => choose(r, [1, -1]) * int(r, 2, 9);
      if (kind === 'two') { const [a, b] = choose(r, [['x', 'y'], ['a', 'b'], ['p', 'q']]); return { parts: [{ k: T(k2()), in: [T(nz(-6, 6), a), T(nz(-9, 9), b)] }] }; }
      return pick(r, () => ({ parts: [{ k: T(k2()), in: [T(nz(-6, 6), v), T(nz(-9, 9))] }] }), (x) => F(x.parts[0].k.c).s < 0n || x.parts[0].in.some((t) => F(t.c).s < 0n));
    }
    if (L === 3) {
      const kind = choose(r, ['mono', 'mono', 'half']);
      if (kind === 'half') { const d = choose(r, [2, 3, 4]); return { parts: [{ k: T(`${choose(r, [1, -1])}/${d}`), in: [T(d * nz(-4, 4), v), T(d * nz(-5, 5))] }] }; }
      return { parts: [{ k: T(nz(-5, 5), v), in: shuffle(r, [T(nz(-6, 6), v), T(nz(-9, 9))]) }] };
    }
    return pick(r, () => {
      if (int(r, 0, 2) === 0) return { parts: [{ k: T(1, v), in: [T(1, v), T(nz(-9, 9))] }, { k: T(choose(r, [-6, -5, -4, -3, -2, -1, 2, 3, 4, 5, 6])), in: [T(nz(-5, 5), v), T(nz(-9, 9))] }] };
      return { parts: [{ k: T(int(r, 2, 6)), in: [T(int(r, 1, 5), v), T(nz(-9, 9))] }, { k: T(-int(r, 2, 6)), in: [T(int(r, 1, 5), v), T(nz(-9, 9))] }] };
    }, (x) => { const c = collect(x.parts.flatMap((p) => scaleTerms(p.k.c, p.k.m, p.in))); return c.length >= 2 && c.some((t) => t.m === v); });
  },
  build(L, x) {
    const expr = x.parts.map(bracketTex).join('');
    const each = x.parts.map((p) => scaleTerms(p.k.c, p.k.m, p.in));
    const res = collect(each.flat()); const disp = termsTex(res);
    const lines = x.parts.map((p, i) => {
      const k = termsTex([p.k]); const kb = k.startsWith('-') || k.includes('frac') ? `(${k})` : k;
      const prods = p.in.map((t, j) => `${kb} \\times ${termTex(t.c, t.m).startsWith('-') ? `(${termTex(t.c, t.m)})` : termTex(t.c, t.m)} = ${termsTex([each[i][j]])}`);
      return `Multiply each term inside the bracket by \\(${k === '-' ? '-1' : k}\\): \\(${prods.join('\\), \\(')}\\)`;
    });
    if (x.parts.length > 1) lines.push(`Collect like terms: \\(${termsTex(each.flat())} = ${disp}\\)`);
    return { prompt: `Expand${x.parts.length > 1 ? ' and simplify' : ''} \\(${expr}\\).`, answer: eans(termsJs(res), disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B11.common-factor
// inputs: {g: term (the HCF), in: [term, term]}; the expression shown is g·in[0] + g·in[1]; value boxes [g, in0, in1]
const gCommonFactor = {
  version: 1,
  inputs: '{g: {c: int string > 0, m}, in: [{c, m}, {c, m}]} (expression = g×in0 + g×in1; answer boxes [g, in0, in1] in math.js text)',
  draw(L, r) {
    const nz = (lo, hi) => pick(r, () => int(r, lo, hi), (v) => v !== 0);
    const cop = (a, b) => gcd(a, b) === 1;
    const v = choose(r, ['x', 'a', 'y', 'n']);
    if (L === 1) return pick(r, () => ({ g: T(int(r, 2, 9)), in: [T(int(r, 1, 7), v), T(int(r, 0, 3) === 0 ? 1 : int(r, 1, 9))] }), (x) => cop(+x.in[0].c, +x.in[1].c));
    if (L === 2) {
      const [a, b] = choose(r, [['x', 'y'], ['a', 'b'], ['p', 'q']]);
      const kind = choose(r, ['num', 'two', 'letter']);
      if (kind === 'num') return pick(r, () => ({ g: T(int(r, 2, 9)), in: [T(int(r, 1, 7), v), T(-int(r, 1, 9))] }), (x) => cop(+x.in[0].c, +x.in[1].c));
      if (kind === 'two') return pick(r, () => ({ g: T(int(r, 2, 9)), in: [T(int(r, 1, 7), a), T(nz(-9, 9), b)] }), (x) => cop(+x.in[0].c, +x.in[1].c));
      return pick(r, () => ({ g: T(int(r, 1, 6), a), in: [T(int(r, 1, 7), b), T(nz(-9, 9))] }), (x) => cop(+x.in[0].c, +x.in[1].c));
    }
    if (L === 3) return pick(r, () => ({ g: T(int(r, 1, 6), v), in: [T(int(r, 1, 6), v), T(nz(-9, 9))] }), (x) => cop(+x.in[0].c, +x.in[1].c) && (+x.g.c > 1 || +x.in[0].c > 1));
    const [a, b] = choose(r, [['x', 'y'], ['a', 'b'], ['p', 'q']]);
    return pick(r, () => {
      if (int(r, 0, 1)) return { g: T(int(r, 2, 6), `${a}*${b}`), in: [T(int(r, 1, 5), a), T(nz(-7, 7), b)] };
      return { g: T(int(r, 2, 6), `${a}*${b}`), in: [T(int(r, 1, 5), a), T(nz(-7, 7))] };
    }, (x) => cop(+x.in[0].c, +x.in[1].c));
  },
  build(L, x) {
    const ex = scaleTerms(x.g.c, x.g.m, x.in);
    const gT = termsTex([x.g]); const inT = termsTex(x.in);
    const boxes = [termsJs([x.g]), termsJs([x.in[0]]), termsJs([x.in[1]])];
    const disp = `${gT}(${inT})`;
    const nums = ex.map((t) => Math.abs(+t.c)); const hcfN = gcd(nums[0], nums[1]);
    const letters = monoTex(x.g.m);
    const lines = [`Highest common factor of the numbers \\(${nums[0]}\\) and \\(${nums[1]}\\): \\(${hcfN}\\)${letters ? `; both terms also contain \\(${letters}\\)` : ''}, so take out \\(${gT}\\)`,
      `Divide each term by \\(${gT}\\): \\(${termsTex([ex[0]])} \\div ${gT} = ${termsTex([x.in[0]])}\\) and \\(${termsTex([ex[1]]).replace(/^-/, '-')} \\div ${gT} = ${termsTex([x.in[1]])}\\)`,
      `Check: \\(${gT}(${inT}) = ${termsTex(ex)}\\)`];
    return { prompt: `Factorise fully \\(${termsTex(ex)}\\).`, answer: eans({ boxes }, disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B11.show-that
// kinds: mult (k·n + k·m = k(n + _)), multMinus (k·n − k·m = k(n − _)), consec (j consecutive numbers = j(n + _)),
// oddPair ((2n + 1) + (2n + 2s + 1) = 4(n + _)), nsq (n² + p·n = n(n + _)), nsqMinus (n² − n = n(n − _)),
// twoN (2p·n² + 2n = 2n(_n + _)), sqdiff ((n + a)² − (n + b)² = _n + _), oddsq ((2n + 1)² − (2n − 1)² = _n), oddsq1 ((2n + 1)² − 1 = 4n(n + _))
function showThat(x) {
  const { kind, k, m, j, a, b, p } = x;
  switch (kind) {
    case 'mult': return { lhs: `${k}n + ${k * m}`, pat: `${k}n + ${k * m} = ${k}(n + _)`, boxes: [m], claim: `is always a multiple of ${k}`, so: `which is ${k} times a whole number, so a multiple of ${k}`, work: [`Both terms divide by \\(${k}\\): \\(${k * m} \\div ${k} = ${m}\\)`] };
    case 'multMinus': return { lhs: `${k}n - ${k * m}`, pat: `${k}n − ${k * m} = ${k}(n − _)`, boxes: [m], claim: `is always a multiple of ${k}`, so: `which is ${k} times a whole number, so a multiple of ${k}`, work: [`Take out \\(${k}\\): \\(${k * m} \\div ${k} = ${m}\\), and the minus sign is already in the pattern`] };
    case 'consec': { const terms = Array.from({ length: j }, (_, i) => (i ? `(n + ${i})` : 'n')); const s = (j * (j - 1)) / 2;
      return { lhs: terms.join(' + '), pat: `${terms.join(' + ')} = ${j}(n + _)`, boxes: [s / j], claim: `(the sum of ${j} consecutive whole numbers) is always a multiple of ${j}`, so: `which is ${j} times a whole number`, work: [`Collect: \\(${j}n + ${s}\\)`, `Take out \\(${j}\\): \\(${s} \\div ${j} = ${s / j}\\)`] }; }
    case 'oddPair': return { lhs: `(2n + 1) + (2n + ${2 * m + 1})`, pat: `(2n + 1) + (2n + ${2 * m + 1}) = 4(n + _)`, boxes: [(m + 1) / 2], claim: `(the sum of two odd numbers ${2 * m} apart) is always a multiple of 4`, so: 'which is 4 times a whole number', work: [`Collect: \\(4n + ${2 * m + 2}\\)`, `Take out \\(4\\): \\(${2 * m + 2} \\div 4 = ${(m + 1) / 2}\\)`] };
    case 'nsq': return { lhs: `n^{2} + ${p === 1 ? '' : p}n`, pat: `n² + ${p === 1 ? '' : p}n = n(n + _)`, boxes: [p], claim: 'is always even', so: p === 1 ? 'and \\(n\\) and \\(n + 1\\) are consecutive whole numbers, so one of them is even' : `and \\(n\\) and \\(n + ${p}\\) differ by an odd number, so one of them is even`, work: [`Both terms contain \\(n\\): \\(n^{2} \\div n = n\\) and \\(${p === 1 ? '' : p}n \\div n = ${p}\\)`] };
    case 'nsqMinus': return { lhs: 'n^{2} - n', pat: 'n² − n = n(n − _)', boxes: [1], claim: 'is always even', so: 'and \\(n - 1\\) and \\(n\\) are consecutive whole numbers, so one of them is even', work: ['Both terms contain \\(n\\): \\(n^{2} \\div n = n\\) and \\(n \\div n = 1\\)'] };
    case 'twoN': return { lhs: `${2 * p}n^{2} + 2n`, pat: `${2 * p}n² + 2n = 2n(_n + _)`, boxes: [p, 1], claim: 'is always even', so: 'which is 2 times a whole number', work: [`The highest common factor is \\(2n\\): \\(${2 * p}n^{2} \\div 2n = ${p}n\\) and \\(2n \\div 2n = 1\\)`] };
    case 'sqdiff': { const d = a - b, c1 = 2 * d, c0 = a * a - b * b;
      return { lhs: `(n + ${a})^{2} - (n + ${b})^{2}`, pat: `(n + ${a})² − (n + ${b})² = _n + _`, boxes: [c1, c0], claim: `is always a multiple of ${c1}`, so: `and \\(${c1}n + ${c0} = ${c1}(n + ${c0 / c1})\\), a multiple of ${c1}`, work: [`Expand: \\(n^{2} + ${2 * a}n + ${a * a} - (n^{2} + ${2 * b}n + ${b * b})\\)`, `The \\(n^{2}\\) terms cancel: \\(${2 * a - 2 * b}n + ${a * a - b * b}\\)`] }; }
    case 'oddsq': return { lhs: '(2n + 1)^{2} - (2n - 1)^{2}', pat: '(2n + 1)² − (2n − 1)² = _n', boxes: [8], claim: 'is always a multiple of 8', so: 'which is 8 times a whole number', work: ['Expand: \\(4n^{2} + 4n + 1 - (4n^{2} - 4n + 1)\\)', 'The \\(4n^{2}\\) and the \\(1\\) cancel: \\(4n + 4n = 8n\\)'] };
    case 'oddsq1': return { lhs: '(2n + 1)^{2} - 1', pat: '(2n + 1)² − 1 = 4n(n + _)', boxes: [1], claim: 'is always a multiple of 8', so: 'and \\(n(n + 1)\\) is a product of consecutive numbers, so it is even; 4 times an even number is a multiple of 8', work: ['Expand: \\(4n^{2} + 4n + 1 - 1 = 4n^{2} + 4n\\)', 'Take out \\(4n\\): \\(4n^{2} \\div 4n = n\\) and \\(4n \\div 4n = 1\\)'] };
    default: throw new Error('show-that kind ' + kind);
  }
}
const gShowThat = {
  version: 1,
  inputs: '{kind, k?, m?, j?, a?, b?, p?: int} — kinds and patterns in data/specs/B11.md',
  draw(L, r) {
    if (L === 1) return { kind: 'mult', k: choose(r, [2, 2, 3, 4, 5, 6, 7]), m: int(r, 1, 12) };
    if (L === 2) {
      const kind = choose(r, ['multMinus', 'consec', 'oddPair']);
      if (kind === 'multMinus') return { kind, k: choose(r, [2, 3, 5, 6, 7]), m: int(r, 1, 9) };
      if (kind === 'consec') return { kind, j: choose(r, [3, 5]) };
      return { kind, m: choose(r, [1, 3, 5, 7]) };
    }
    // L3–L4 ranges widened in the algebra release (item 8): nsq p any odd 1..19, twoN p 2..15, sqdiff a 2..12, b 0..10
    if (L === 3) {
      const kind = choose(r, ['nsq', 'nsq', 'nsqMinus', 'twoN', 'twoN']);
      if (kind === 'nsq') return { kind, p: choose(r, [1, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19]) };
      if (kind === 'twoN') return { kind, p: int(r, 2, 15) };
      return { kind };
    }
    const kind = choose(r, ['sqdiff', 'sqdiff', 'sqdiff', 'oddsq', 'oddsq1']);
    if (kind === 'sqdiff') return pick(r, () => ({ kind, a: int(r, 2, 12), b: int(r, 0, 10) }), (x) => x.a > x.b && (x.a + x.b) % 2 === 0);
    return { kind };
  },
  build(L, x) {
    const S = showThat(x);
    const vals = S.boxes.map(String);
    const right = S.pat.slice(S.pat.indexOf('=') + 1).trim();
    const fill = (f) => { let i = 0; return right.replace(/_/g, () => f(vals[i++])).replace(/²/g, '^{2}').replace(/−/g, '-'); };
    const disp = fill((b) => `\\boxed{${b}}`);
    const prompt = `Show that \\(${S.lhs}\\) ${S.claim}, for every whole number \\(n\\). Fill in the box${vals.length > 1 ? 'es' : ''}.`;
    const lines = [...S.work, `So \\(${S.lhs} = ${fill((b) => b)}\\), ${S.so}`];
    return { prompt, answer: ans({ boxes: vals }, disp, { pattern: S.pat }), solution: fin(lines, disp) };
  },
};

export const gens = {
  'B11.notation': gNotation, 'B11.write-expr': gWriteExpr, 'B11.collect': gCollect, 'B11.substitute': gSubstitute,
  'B11.expand-single': gExpand, 'B11.common-factor': gCommonFactor, 'B11.show-that': gShowThat,
};

// ------------------------------------------------------------------ B11.fp-simplify-sub
// a(b·v + c) − d(e·v + f), then its value at v = x
const fpSimplifySub = {
  version: 1,
  inputs: '{v: letter, a: int > 0, b: int > 0, c: int, d: int > 0, e: int > 0, f: int, x: decimal string} (expression a(bv + c) − d(ev + f))',
  draw(L, r) {
    const nz = (lo, hi) => pick(r, () => int(r, lo, hi), (v) => v !== 0);
    const v = choose(r, ['x', 'a', 'y', 'n']);
    return pick(r, () => {
      if (L === 1) return { v, a: int(r, 2, 5), b: int(r, 2, 4), c: int(r, 1, 6), d: int(r, 2, 3), e: 1, f: int(r, 1, 5), x: String(int(r, 1, 6)) };
      if (L === 2) return { v, a: int(r, 2, 6), b: int(r, 1, 5), c: nz(-9, 9), d: int(r, 2, 6), e: int(r, 1, 5), f: nz(-9, 9), x: String(-int(r, 1, 6)) };
      if (L === 3) return { v, a: int(r, 2, 9), b: int(r, 1, 6), c: nz(-9, 9), d: int(r, 2, 9), e: int(r, 1, 6), f: nz(-9, 9), x: dq(F(choose(r, [-1, 1]) * (2 * int(r, 0, 5) + 1), 2)) };
      return { v, a: int(r, 3, 12), b: int(r, 1, 8), c: nz(-12, 12), d: int(r, 2, 12), e: int(r, 1, 8), f: nz(-12, 12), x: dq(F(-int(r, 1, 19), 4)) };
    }, (u) => { const p = u.a * u.b - u.d * u.e, q = u.a * u.c - u.d * u.f; return p !== 0 && q !== 0 && (L > 1 || p > 0) && !F(p).mul(F(u.x)).add(q).equals(0); });
  },
  build(L, u) {
    const v = u.v;
    const e1 = [T(u.a * u.b, v), T(u.a * u.c)], e2 = [T(-u.d * u.e, v), T(-u.d * u.f)];
    const res = collect([...e1, ...e2]); const p = u.a * u.b - u.d * u.e, q = u.a * u.c - u.d * u.f;
    const val = F(p).mul(F(u.x)).add(q); const vs = L <= 2 ? val.toFraction() : dq(val);
    const expr = `${u.a}(${termsTex([T(u.b, v), T(u.c)])}) - ${u.d}(${termsTex([T(u.e, v), T(u.f)])})`;
    const prompt = `Simplify \\(${expr}\\), then find its value when \\(${v} = ${u.x}\\).`;
    const steps = [
      { prompt: `Expand \\(${u.a}(${termsTex([T(u.b, v), T(u.c)])})\\).`, subskill: 'B11.expand-single', answer: eans(termsJs(e1), termsTex(e1)) },
      { prompt: `Expand \\(-${u.d}(${termsTex([T(u.e, v), T(u.f)])})\\).`, subskill: 'B11.expand-single', answer: eans(termsJs(e2), termsTex(e2)) },
      { prompt: `Simplify \\(${termsTex([...e1, ...e2])}\\).`, subskill: 'B11.collect', answer: eans(termsJs(res), termsTex(res)) },
      { prompt: `Work out the value of \\(${termsTex(res)}\\) when \\(${v} = ${u.x}\\).`, subskill: 'B11.substitute', answer: ans(vs, vs) },
    ];
    const solution = [`\\(${u.a}(${termsTex([T(u.b, v), T(u.c)])}) = ${termsTex(e1)}\\) and \\(-${u.d}(${termsTex([T(u.e, v), T(u.f)])}) = ${termsTex(e2)}\\)`,
      `Collect: \\(${termsTex([...e1, ...e2])} = ${termsTex(res)}\\)`,
      `Put \\(${v} = ${u.x}\\): \\(${p} \\times ${dqp(u.x)} ${q < 0 ? '-' : '+'} ${Math.abs(q)} = ${vs}\\)`, `Answer: \\(${termsTex(res)}\\); \\(${vs}\\)`];
    return { prompt, steps, answer: ans(vs, vs), solution };
  },
};
export const fullProblems = { 'B11.fp-simplify-sub': fpSimplifySub };
export { dq, dqp, capital };
