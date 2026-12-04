// A8 Powers, roots, standard form and accuracy (Topic Map v5.1 A8). Contract §3.
// Calculator: no-calc, except A8.bounds L3+ and A8.tolerance (calc).
// This file also exports the shared exact-decimal helpers (round half up, sf, standard form) used by A9.
import { F, key, texQ } from '../core/num.js';
import { int, choose, pick } from '../core/rng.js';

// ------------------------------------------------------------------ shared exact helpers
export const B10 = (k) => 10n ** BigInt(k);
const fixed = (q, k) => { let s = q.toString(); if (k <= 0) return s; s = s.padStart(k + 1, '0'); return s.slice(0, -k) + '.' + s.slice(-k); };
// exact decimal string of a terminating fraction ("0.0025", "-12.5", "300")
export function decStr(f) {
  const n = f.n, d = f.d; let dd = d;
  while (dd % 2n === 0n) dd /= 2n; while (dd % 5n === 0n) dd /= 5n;
  if (dd !== 1n) throw new Error('decStr: not a terminating decimal ' + f.toFraction());
  let k = 0; while (B10(k) % d !== 0n) k++;
  return (f.s < 0n && n !== 0n ? '-' : '') + fixed(n * (B10(k) / d), k);
}
export const terminates = (f) => { let d = f.d; while (d % 2n === 0n) d /= 2n; while (d % 5n === 0n) d /= 5n; return d === 1n; };
// round half up (a 5 rounds away from zero) to dp decimal places; dp < 0 rounds to tens, hundreds, ...
export function roundDp(f, dp) {
  const neg = f.s < 0n, n = f.n, d = f.d;
  let q, out;
  if (dp >= 0) { const num = n * B10(dp); q = num / d; if (2n * (num % d) >= d) q++; out = fixed(q, dp); }
  else { const den = d * B10(-dp); q = n / den; if (2n * (n % den) >= den) q++; out = (q * B10(-dp)).toString(); }
  return (neg && q !== 0n ? '-' : '') + out;
}
// floor(log10 |f|), f != 0
export function exp10(f) {
  const n = f.n, d = f.d; let e = n.toString().length - d.toString().length;
  const le = (k) => (k >= 0 ? B10(k) * d <= n : d <= n * B10(-k));
  while (!le(e)) e--; while (le(e + 1)) e++; return e;
}
// round half up to sf significant figures; keeps significant trailing zeros ("2.10", "10.0", "45600")
export function roundSf(f, sf) {
  if (f.n === 0n) return '0';
  const e = exp10(f); let s = roundDp(f, sf - 1 - e);
  if (exp10(F(s)) > e) s = roundDp(f, sf - 2 - e);
  return s;
}
export const pow10 = (e) => F(10).pow(e);
export function sform(f) { const e = exp10(f); return { m: f.div(pow10(e)), e }; }
// LaTeX for an ASCII decimal string; integer parts of 5+ digits grouped with thin spaces
export function numTex(s) {
  s = String(s); const neg = s.startsWith('-'); if (neg) s = s.slice(1);
  let [i, d] = s.split('.'); if (i.length >= 5) i = i.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,');
  return (neg ? '-' : '') + i + (d !== undefined ? '.' + d : '');
}
export const dtex = (f) => numTex(decStr(f));
export const sfTex = (m, e) => `${numTex(m)} \\times 10^{${e}}`;
export function sfAnswer(f) { const { m, e } = sform(f); const ms = decStr(m); return { value: { boxes: [ms, String(e)] }, display: sfTex(ms, e) }; }
export const dstr = (i, dp) => decStr(F(i, 10 ** dp)); // integer i scaled by 10^-dp, as a decimal string
export function shuffle(r, arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = int(r, 0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export const ans = (value, display, params) => (params ? { value, display, params } : { value, display });
export const fin = (lines, display) => [...lines, `Answer: \\(${display}\\)`];
const pm = (n) => (n < 0 ? `(${n})` : `${n}`);

// ------------------------------------------------------------------ A8.powers
const powersCtx = {
  cube: (s) => `A cube has edges of length \\(${s}\\) cm. Work out its volume in cm³.`,
  cells: (n) => `A single cell splits into 2 every hour. Starting from 1 cell, how many cells are there after \\(${n}\\) hours?`,
  bits: (n) => `Each bit in an \\(${n}\\)-bit register is 0 or 1. How many different values can the register hold? Give the number as a whole number.`,
};
const gPowers = {
  version: 1,
  inputs: '{kind: "single"|"product"|"cube"|"cells"|"bits", a: int, m: int, b?: int, n?: int}',
  draw(L, r) {
    if (L === 1) return int(r, 0, 3) === 0 ? { kind: 'single', a: 10, m: int(r, 2, 4) }
      : pick(r, (q) => ({ kind: 'single', a: int(q, 2, 5), m: int(q, 2, 4) }), (x) => x.a ** x.m <= 625);
    if (L === 2) {
      const t = int(r, 0, 3);
      if (t === 0) return { kind: 'single', a: 2, m: int(r, 5, 10) };
      if (t === 1) return { kind: 'single', a: 10, m: int(r, 5, 6) };
      if (t === 2) return { kind: 'single', a: int(r, 2, 10), m: 3 };
      return { kind: 'single', a: int(r, 6, 12), m: 2 };
    }
    if (L === 3) {
      const t = int(r, 0, 4);
      if (t === 0) return { kind: 'single', a: 2, m: int(r, 11, 16) };
      if (t === 1) return choose(r, [{ kind: 'single', a: 3, m: int(r, 5, 7) }, { kind: 'single', a: 5, m: int(r, 4, 6) }]);
      if (t === 2) return { kind: 'single', a: int(r, 13, 25), m: 2 };
      return pick(r, (q) => ({ kind: 'product', a: int(q, 2, 5), m: int(q, 2, 4), b: int(q, 2, 5), n: int(q, 2, 4) }),
        (x) => x.a !== x.b && x.a ** x.m <= 125 && x.b ** x.n <= 81);
    }
    const k = choose(r, ['cube', 'cells', 'bits']);
    if (k === 'cube') return { kind: 'cube', a: int(r, 3, 12), m: 3 };
    if (k === 'cells') return { kind: 'cells', a: 2, m: int(r, 5, 12) };
    return { kind: 'bits', a: 2, m: int(r, 4, 16) };
  },
  build(L, x) {
    const v = x.a ** x.m; const p = `${x.a}^{${x.m}}`;
    const expand = (a, m) => (m <= 6 ? Array(m).fill(a).join(' \\times ') : `${a} \\times ${a} \\times \\dots \\times ${a}\\ (${m}\\text{ times})`);
    if (x.kind === 'product') {
      const w = x.b ** x.n; const res = v * w; const q = `${x.b}^{${x.n}}`;
      return { prompt: `Work out \\(${p} \\times ${q}\\).`, answer: ans(String(res), String(res)),
        solution: fin([`\\(${p} = ${expand(x.a, x.m)} = ${v}\\)`, `\\(${q} = ${expand(x.b, x.n)} = ${w}\\)`, `\\(${v} \\times ${w} = ${res}\\)`], String(res)) };
    }
    const prompt = x.kind === 'single' ? `Work out \\(${p}\\).` : powersCtx[x.kind](x.kind === 'cube' ? x.a : x.m);
    const lines = [];
    if (x.kind !== 'single') lines.push(x.kind === 'cube' ? `Volume of a cube = edge³, so work out \\(${p}\\)` : `Each step multiplies by 2, so work out \\(${p}\\)`);
    lines.push(`\\(${p}\\) means ${x.m} lots of ${x.a} multiplied: \\(${expand(x.a, x.m)}\\)`);
    lines.push(`\\(${p} = ${numTex(String(v))}\\)`);
    return { prompt, answer: ans(String(v), numTex(String(v))), solution: fin(lines, numTex(String(v))) };
  },
};

// ------------------------------------------------------------------ A8.neg-base
const nbTex = (t) => (t.par ? `(-${t.a})^{${t.n}}` : `-${t.a}^{${t.n}}`);
const nbVal = (t) => (t.par ? (-t.a) ** t.n : -(t.a ** t.n));
const OPTEX = { '+': '+', '-': '-', '*': '\\times' };
const apply = (u, op, w) => (op === '+' ? u + w : op === '-' ? u - w : u * w);
const subTex = (c, n) => `${c === 1 ? '' : c === -1 ? '-' : c}x^{${n}}`;
const gNegBase = {
  version: 1,
  inputs: 'L1–3 {terms: {a: int ≥1, n: int, par: bool}[], ops: ("+"|"-"|"*")[]}  (par true: (−a)^n; false: −a^n = −(a^n)); L4 {x: int < 0, terms: {c: int, n: int}[], ops: ("+"|"-")[]} (value of Σ c·x^n)',
  draw(L, r) {
    if (L === 1) return { terms: [{ a: int(r, 2, 6), n: 2, par: int(r, 0, 1) === 1 }], ops: [] };
    if (L === 2) {
      if (int(r, 0, 4) === 0) return { terms: [{ a: 1, n: int(r, 3, 12), par: int(r, 0, 2) > 0 }], ops: [] };
      return { terms: [{ a: int(r, 2, 5), n: int(r, 2, 3), par: int(r, 0, 1) === 1 }], ops: [] };
    }
    if (L === 3) {
      const t = () => pick(r, (q) => ({ a: int(q, 1, 4), n: int(q, 2, 4), par: int(q, 0, 1) === 1 }), (u) => u.a ** u.n <= 81 && (u.a > 1 || u.n > 2));
      return { terms: [t(), t()], ops: [choose(r, ['+', '-', '*'])] };
    }
    const xv = -int(r, 1, 5);
    const term = () => ({ c: choose(r, [1, -1, 2, -2, 3]), n: int(r, 2, 3) });
    if (int(r, 0, 1) === 0) return { x: xv === -1 ? -2 : xv, terms: [term()], ops: [] };
    return pick(r, () => ({ x: xv, terms: [term(), term()], ops: [choose(r, ['+', '-'])] }), (u) => u.terms[0].n !== u.terms[1].n);
  },
  build(L, x) {
    if (L <= 3) {
      const vals = x.terms.map(nbVal);
      const texs = x.terms.map((t, i) => (i > 0 && !t.par ? `(${nbTex(t)})` : nbTex(t)));
      const expr = texs.map((t, i) => (i ? ` ${OPTEX[x.ops[i - 1]]} ` : '') + t).join('');
      const res = vals.length === 1 ? vals[0] : apply(vals[0], x.ops[0], vals[1]);
      const lines = x.terms.map((t, i) => (t.par
        ? `\\(${nbTex(t)}\\): the bracket makes the base \\(-${t.a}\\); ${t.n % 2 ? 'an odd' : 'an even'} power gives \\(${vals[i]}\\)`
        : `\\(${nbTex(t)} = -(${t.a}^{${t.n}})\\): the power is worked out first, then the minus, giving \\(${vals[i]}\\)`));
      if (vals.length > 1) lines.push(`\\(${pm(vals[0])} ${OPTEX[x.ops[0]]} ${pm(vals[1])} = ${res}\\)`);
      return { prompt: `Work out \\(${expr}\\).`, answer: ans(String(res), String(res)), solution: fin(lines, String(res)) };
    }
    const vals = x.terms.map((t) => t.c * x.x ** t.n);
    const expr = x.terms.map((t, i) => (i ? ` ${x.ops[i - 1]} ` : '') + subTex(t.c, t.n)).join('');
    const res = vals.length === 1 ? vals[0] : apply(vals[0], x.ops[0], vals[1]);
    const lines = [`Put \\(x = ${x.x}\\) in brackets: \\(${x.terms.map((t, i) => (i ? ` ${x.ops[i - 1]} ` : '') + (t.c === 1 ? '' : t.c === -1 ? '-' : t.c + ' \\times ') + `(${x.x})^{${t.n}}`).join('')}\\)`];
    x.terms.forEach((t, i) => lines.push(`\\((${x.x})^{${t.n}} = ${x.x ** t.n}\\), so the term is \\(${vals[i]}\\)`));
    if (vals.length > 1) lines.push(`\\(${pm(vals[0])} ${x.ops[0]} ${pm(vals[1])} = ${res}\\)`);
    return { prompt: `Work out the value of \\(${expr}\\) when \\(x = ${x.x}\\).`, answer: ans(String(res), String(res)), solution: fin(lines, String(res)) };
  },
};

// ------------------------------------------------------------------ A8.index-laws
const pw = (v, e) => (e === 1 ? `${v}` : `${v}^{${e}}`);
const ilForms = {
  mul: { tex: (v, e) => `${pw(v, e[0])} \\times ${pw(v, e[1])}`, res: (e) => e[0] + e[1], why: (e) => `Multiplying: add the powers, \\(${e[0]} + ${pm(e[1])} = ${e[0] + e[1]}\\)` },
  div: { tex: (v, e) => `${pw(v, e[0])} \\div ${pw(v, e[1])}`, res: (e) => e[0] - e[1], why: (e) => `Dividing: subtract the powers, \\(${e[0]} - ${pm(e[1])} = ${e[0] - e[1]}\\)` },
  pow: { tex: (v, e) => `(${pw(v, e[0])})^{${e[1]}}`, res: (e) => e[0] * e[1], why: (e) => `Power of a power: multiply the powers, \\(${e[0]} \\times ${pm(e[1])} = ${e[0] * e[1]}\\)` },
  muldiv: { tex: (v, e) => `${pw(v, e[0])} \\times ${pw(v, e[1])} \\div ${pw(v, e[2])}`, res: (e) => e[0] + e[1] - e[2],
    why: (e) => `Add the powers when multiplying, subtract when dividing: \\(${e[0]} + ${pm(e[1])} - ${pm(e[2])} = ${e[0] + e[1] - e[2]}\\)` },
  powmul: { tex: (v, e) => `(${pw(v, e[0])})^{${e[1]}} \\times ${pw(v, e[2])}`, res: (e) => e[0] * e[1] + e[2],
    why: (e) => `Bracket first: \\(${e[0]} \\times ${pm(e[1])} = ${e[0] * e[1]}\\); then add \\(${pm(e[2])}\\): \\(${e[0] * e[1] + e[2]}\\)` },
  powdiv: { tex: (v, e) => `(${pw(v, e[0])})^{${e[1]}} \\div ${pw(v, e[2])}`, res: (e) => e[0] * e[1] - e[2],
    why: (e) => `Bracket first: \\(${e[0]} \\times ${pm(e[1])} = ${e[0] * e[1]}\\); then subtract \\(${pm(e[2])}\\): \\(${e[0] * e[1] - e[2]}\\)` },
  divpow: { tex: (v, e) => `(${pw(v, e[0])} \\div ${pw(v, e[1])})^{${e[2]}}`, res: (e) => (e[0] - e[1]) * e[2],
    why: (e) => `Inside the bracket: \\(${e[0]} - ${pm(e[1])} = ${e[0] - e[1]}\\); then multiply by \\(${e[2]}\\): \\(${(e[0] - e[1]) * e[2]}\\)` },
};
const gIndexLaws = {
  version: 1,
  inputs: '{v: string (a letter, or at L4 a base "2"|"3"|"5"), form: "mul"|"div"|"pow"|"muldiv"|"powmul"|"powdiv"|"divpow"|"nmul"|"ndiv"|"npow"|"nrecip", e: int[], k?: int (L4 numeric forms: the number c = v^k)}',
  draw(L, r) {
    const v = choose(r, ['a', 'x', 'y', 'p', 'm', 'n']);
    if (L === 1) {
      const form = choose(r, ['mul', 'div', 'pow']);
      if (form === 'mul') return { v, form, e: [int(r, 2, 9), int(r, 2, 9)] };
      if (form === 'div') return pick(r, () => ({ v, form, e: [int(r, 3, 12), int(r, 1, 9)] }), (x) => x.e[0] > x.e[1]);
      return { v, form, e: [int(r, 2, 5), int(r, 2, 5)] };
    }
    if (L === 2) {
      const form = choose(r, ['mul', 'div', 'pow']);
      return pick(r, () => ({ v, form, e: [int(r, -6, 9), form === 'pow' ? choose(r, [-3, -2, -1, 2, 3, 4]) : int(r, -6, 9)] }),
        (x) => x.e.some((t) => t <= 0) && x.e[0] !== 0 && x.e[1] !== 0 && x.e[0] !== 1);
    }
    const combo = () => {
      const form = choose(r, ['muldiv', 'powmul', 'powdiv', 'divpow']);
      return pick(r, () => ({ v, form, e: [int(r, -5, 9), form.startsWith('pow') ? choose(r, [-3, -2, 2, 3, 4]) : int(r, -5, 9), form === 'divpow' ? choose(r, [-2, 2, 3]) : int(r, -5, 9)] }),
        (x) => x.e.every((t) => t !== 0 && t !== 1) && x.e.some((t) => t < 0));
    };
    if (L === 3) return combo();
    if (int(r, 0, 2) === 0) return combo();
    const b = choose(r, [2, 3, 5]); const k = b === 2 ? int(r, 2, 6) : int(r, 2, 3);
    const form = choose(r, ['nmul', 'ndiv', 'npow', 'nrecip']);
    return { v: String(b), form, k, e: [form === 'npow' ? int(r, 2, 4) : int(r, 2, 9)] };
  },
  build(L, x) {
    const params = { pattern: `${x.v}^_` };
    if (x.form.startsWith('n')) {
      const b = +x.v, c = b ** x.k, e = x.e[0];
      const T = { nmul: [`${c} \\times ${b}^{${e}}`, x.k + e, `\\(${b}^{${x.k}} \\times ${b}^{${e}} = ${b}^{${x.k} + ${e}}\\)`],
        ndiv: [`${b}^{${e}} \\div ${c}`, e - x.k, `\\(${b}^{${e}} \\div ${b}^{${x.k}} = ${b}^{${e} - ${x.k}}\\)`],
        npow: [`${c}^{${e}}`, x.k * e, `\\((${b}^{${x.k}})^{${e}} = ${b}^{${x.k} \\times ${e}}\\)`],
        nrecip: [`\\frac{1}{${c}} \\times ${b}^{${e}}`, e - x.k, `\\(\\frac{1}{${c}} = ${b}^{-${x.k}}\\), so \\(${b}^{-${x.k}} \\times ${b}^{${e}} = ${b}^{${e} - ${x.k}}\\)`] }[x.form];
      const res = T[1];
      return { prompt: `Write \\(${T[0]}\\) as a single power of ${b}.`, answer: ans({ boxes: [String(res)] }, `${b}^{${res}}`, params),
        solution: fin([`Write \\(${c}\\) as a power of ${b}: \\(${c} = ${b}^{${x.k}}\\)`, T[2], `\\(= ${b}^{${res}}\\)`], `${b}^{${res}}`) };
    }
    const F_ = ilForms[x.form]; const res = F_.res(x.e);
    return { prompt: `Simplify \\(${F_.tex(x.v, x.e)}\\). Write your answer as a single power of \\(${x.v}\\).`,
      answer: ans({ boxes: [String(res)] }, `${x.v}^{${res}}`, params),
      solution: fin([`\\(${F_.tex(x.v, x.e)}\\)`, F_.why(x.e)], `${x.v}^{${res}}`) };
  },
};

// ------------------------------------------------------------------ A8.zero-neg-index
const baseTex = (b) => (/^\d+$/.test(b) ? b : `\\left(${texQ(F(b))}\\right)`);
const zniVal = (t) => F(t.b).pow(t.e);
function zniLine(t) {
  const B = baseTex(t.b), v = zniVal(t);
  if (t.e === 0) return `Anything (except 0) to the power 0 is 1: \\(${B}^{0} = 1\\)`;
  const inv = F(t.b).inverse(); const n = -t.e;
  const invTex = /^-?\d+$/.test(key(inv)) ? (inv.s < 0n ? `(${key(inv)})` : key(inv)) : `\\left(${texQ(inv)}\\right)`;
  return `A negative power means flip the base: \\(${B}^{${t.e}} = ${n === 1 ? invTex.replace(/^\\left\(|\\right\)$/g, '') : `${invTex}^{${n}}`} = ${texQ(v)}\\)`;
}
const gZeroNeg = {
  version: 1,
  inputs: '{terms: {b: string (base: whole "5", negative "-3" or fraction "2/3"), e: int}[], ops: ("*"|"/"|"+")[]} (value = terms combined left to right)',
  draw(L, r) {
    if (L === 1) return { terms: [int(r, 0, 1) ? { b: String(int(r, 2, 20)), e: 0 } : { b: String(int(r, 2, 10)), e: -1 }], ops: [] };
    if (L === 2) {
      const t = int(r, 0, 5);
      if (t <= 3) return { terms: [pick(r, () => ({ b: String(int(r, 2, 10)), e: -int(r, 1, 3) }), (u) => (+u.b) ** -u.e <= 1000 && u.e !== -1)], ops: [] };
      if (t === 4) return { terms: [pick(r, () => ({ b: `1/${int(r, 2, 6)}`, e: -int(r, 1, 3) }), (u) => (+u.b.split('/')[1]) ** -u.e <= 216)], ops: [] };
      return { terms: [{ b: choose(r, [`-${int(r, 2, 9)}`, `${int(r, 1, 4)}/${int(r, 5, 9)}`]), e: 0 }], ops: [] };
    }
    const one = (q, maxN) => (int(q, 0, 2) === 0
      ? pick(q, () => ({ b: `-${int(q, 2, 5)}`, e: -int(q, 1, maxN) }), () => true)
      : pick(q, () => ({ b: `${int(q, 2, 5)}/${int(q, 1, 5)}`, e: -int(q, 1, maxN) }), (u) => { const f = F(u.b); return f.d !== 1n && !f.n.toString().startsWith('1') || f.n > 1n; }));
    if (L === 3) return { terms: [one(r, 3)], ops: [] };
    const simple = () => (int(r, 0, 2) === 0 ? one(r, 2) : { b: String(int(r, 2, 5)), e: -int(r, 0, 3) });
    return pick(r, () => ({ terms: [simple(), simple()], ops: [choose(r, ['*', '/', '+'])] }), (u) => u.terms.some((t) => t.e < 0) && u.terms.some((t) => t.e !== 0) && !zniVal(u.terms[1]).equals(0));
  },
  build(L, x) {
    const vals = x.terms.map(zniVal); const OP = { '*': '\\times', '/': '\\div', '+': '+' };
    const expr = x.terms.map((t, i) => (i ? ` ${OP[x.ops[i - 1]]} ` : '') + `${baseTex(t.b)}^{${t.e}}`).join('');
    let res = vals[0];
    if (vals.length > 1) res = x.ops[0] === '*' ? vals[0].mul(vals[1]) : x.ops[0] === '/' ? vals[0].div(vals[1]) : vals[0].add(vals[1]);
    const lines = x.terms.map(zniLine);
    if (vals.length > 1) lines.push(`\\(${texQ(vals[0])} ${OP[x.ops[0]]} ${vals[1].s < 0n ? `\\left(${texQ(vals[1])}\\right)` : texQ(vals[1])} = ${texQ(res)}\\)`);
    return { prompt: `Work out \\(${expr}\\). Give your answer as a fraction in its simplest form or a whole number.`,
      answer: ans(key(res), texQ(res)), solution: fin(lines, texQ(res)) };
  },
};

// ------------------------------------------------------------------ A8.roots
const gRoots = {
  version: 1,
  inputs: '{kind: "sq"|"cb", k: int (the root; the number shown is k² or k³), ctx: "none"|"area"|"volume"}',
  draw(L, r) {
    const sq = int(r, 0, 2) > 0;
    if (L === 1) return sq ? { kind: 'sq', k: int(r, 1, 10), ctx: 'none' } : { kind: 'cb', k: int(r, 1, 5), ctx: 'none' };
    if (L === 2) return sq ? { kind: 'sq', k: int(r, 6, 15), ctx: 'none' } : { kind: 'cb', k: int(r, 0, 2) === 0 ? -int(r, 2, 5) : int(r, 2, 10), ctx: 'none' };
    if (L === 3) return sq ? { kind: 'sq', k: choose(r, [16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120]), ctx: 'none' }
      : { kind: 'cb', k: choose(r, [1, -1]) * choose(r, [10, 11, 12, 20, 30, 40, 50, 100]), ctx: 'none' };
    return sq ? { kind: 'sq', k: int(r, 4, 20), ctx: 'area' } : { kind: 'cb', k: int(r, 2, 12), ctx: 'volume' };
  },
  build(L, x) {
    const n = x.kind === 'sq' ? x.k * x.k : x.k ** 3; const N = numTex(String(n));
    const sym = x.kind === 'sq' ? `\\sqrt{${N}}` : `\\sqrt[3]{${N}}`;
    const prompt = x.ctx === 'area' ? `A square tile has an area of \\(${N}\\) cm². How long is one side, in cm?`
      : x.ctx === 'volume' ? `A cube-shaped box has a volume of \\(${N}\\) cm³. How long is one edge, in cm?`
        : `Work out \\(${sym}\\).`;
    const lines = [];
    if (x.ctx === 'area') lines.push(`Area of a square = side², so the side is \\(${sym}\\)`);
    if (x.ctx === 'volume') lines.push(`Volume of a cube = edge³, so the edge is \\(${sym}\\)`);
    lines.push(x.kind === 'sq' ? `Find the number that times itself gives ${N}: \\(${x.k} \\times ${x.k} = ${N}\\)`
      : `Find the number used three times: \\(${pm(x.k)} \\times ${pm(x.k)} \\times ${pm(x.k)} = ${N}\\)`);
    return { prompt, answer: ans(String(x.k), String(x.k)), solution: fin(lines, String(x.k)) };
  },
};

// ------------------------------------------------------------------ A8.surd-simplify
export function sqf(N) { let k = 1, m = N; for (let p = 2; p * p <= m; p++) while (m % (p * p) === 0) { m /= p * p; k *= p; } return [k, m]; }
const isSq = (n) => Number.isInteger(Math.sqrt(n)) && Math.sqrt(n) ** 2 === n;
const gSurd = {
  version: 1,
  inputs: '{kind: "root", n: int} (√n) | {kind: "coef", c: int, n: int} (c√n) | {kind: "prod", a: int, b: int} (√a × √b)',
  draw(L, r) {
    const mk = (ks, ms) => { const k = choose(r, ks), m = choose(r, ms); return { kind: 'root', n: k * k * m }; };
    if (L === 1) return mk([2, 3], [2, 3, 5, 6, 7]);
    if (L === 2) return mk([2, 3, 4, 5, 6], [2, 3, 5, 6, 7, 10, 11]);
    if (L === 3) return mk([2, 3, 4, 5, 6, 7, 8, 9, 10], [2, 3, 5, 6, 7, 10, 11, 13, 14, 15]);
    if (int(r, 0, 1) === 0) { const s = mk([2, 3, 4, 5], [2, 3, 5, 6, 7, 10]); return { kind: 'coef', c: int(r, 2, 5), n: s.n }; }
    return pick(r, () => ({ kind: 'prod', a: int(r, 2, 20), b: int(r, 2, 20) }),
      (u) => u.a < u.b && !isSq(u.a) && !isSq(u.b) && sqf(u.a * u.b)[0] > 1 && sqf(u.a * u.b)[1] > 1);
  },
  build(L, x) {
    let N, c = 1, head;
    if (x.kind === 'root') { N = x.n; head = `\\sqrt{${N}}`; }
    else if (x.kind === 'coef') { N = x.n; c = x.c; head = `${c}\\sqrt{${N}}`; }
    else { N = x.a * x.b; head = `\\sqrt{${x.a}} \\times \\sqrt{${x.b}}`; }
    const [k, m] = sqf(N); const K = c * k; const disp = `${K}\\sqrt{${m}}`;
    const lines = [];
    if (x.kind === 'prod') lines.push(`Multiply under one root: \\(\\sqrt{${x.a}} \\times \\sqrt{${x.b}} = \\sqrt{${N}}\\)`);
    lines.push(`The largest square factor of ${N} is ${k * k}: \\(${N} = ${k * k} \\times ${m}\\)`);
    lines.push(`\\(\\sqrt{${N}} = \\sqrt{${k * k}} \\times \\sqrt{${m}} = ${k}\\sqrt{${m}}\\)`);
    if (c > 1) lines.push(`\\(${c} \\times ${k}\\sqrt{${m}} = ${disp}\\)`);
    return { prompt: `Simplify \\(${head}\\). Write it as \\(k\\sqrt{m}\\) with \\(m\\) as small as possible.`,
      answer: ans({ boxes: [String(K), String(m)] }, disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ A8.standard-form
const sfCtx = [
  { t: 'A city has a population of', u: '', big: true },
  { t: 'A hard drive holds', u: ' bytes', big: true },
  { t: 'The distance from the Earth to the Moon is about', u: ' m', big: true },
  { t: 'A power station produces', u: ' W', big: true },
  { t: 'A red blood cell is about', u: ' m across', big: false },
  { t: 'The current in a sensor is', u: ' A', big: false },
  { t: 'A capacitor has a capacitance of', u: ' F', big: false },
  { t: 'A dust particle has a mass of', u: ' kg', big: false },
];
const sigInt = (r, digits) => pick(r, () => int(r, 10 ** (digits - 1), 10 ** digits - 1), (d) => d % 10 !== 0);
const gStdForm = {
  version: 1,
  inputs: '{x: string (ordinary decimal number to write in standard form)} | {m: string, e: int} (non-standard m × 10^e, L3) | {x: string, ctx: int (index into the context list in the spec)}',
  draw(L, r) {
    if (L === 1) return { x: decStr(F(sigInt(r, int(r, 1, 2))).mul(pow10(int(r, 2, 5)))) };
    if (L === 2) {
      if (int(r, 0, 1)) return { x: decStr(F(sigInt(r, int(r, 1, 2))).mul(pow10(-int(r, 2, 6)))) };
      const d = sigInt(r, 3); return { x: decStr(F(d).mul(pow10(int(r, 1, 6)))) };
    }
    if (L === 3) {
      if (int(r, 0, 1)) {
        const d = sigInt(r, int(r, 1, 3)); const big = int(r, 0, 1);
        const m = big ? F(d).mul(pow10(int(r, 1, 3) - String(d).length + 1)) : F(d).div(pow10(String(d).length + int(r, 0, 1)));
        return { m: decStr(m), e: pick(r, () => int(r, -8, 9), (e) => e !== 0 && e !== 1) };
      }
      const d = sigInt(r, int(r, 3, 4)); return { x: decStr(F(d).mul(pow10(choose(r, [-1, 1]) * int(r, 5, 9) - (String(d).length - 1)))) };
    }
    const ctx = int(r, 0, sfCtx.length - 1); const d = sigInt(r, int(r, 2, 3));
    const e = sfCtx[ctx].big ? int(r, 4, 11) : -int(r, 3, 9);
    return { x: decStr(F(d).mul(pow10(e - (String(d).length - 1)))), ctx };
  },
  build(L, x) {
    const val = x.x !== undefined ? F(x.x) : F(x.m).mul(pow10(x.e));
    const { m, e } = sform(val); const ms = decStr(m); const disp = sfTex(ms, e);
    let prompt, lines;
    if (x.x !== undefined) {
      const X = numTex(x.x);
      prompt = x.ctx !== undefined ? `${sfCtx[x.ctx].t} \\(${X}\\)${sfCtx[x.ctx].u}. Write this number in standard form.` : `Write \\(${X}\\) in standard form.`;
      lines = [`Put the point after the first non-zero digit: \\(${numTex(ms)}\\)`,
        e >= 0 ? `The point moves ${e} place${e === 1 ? '' : 's'} left, so the power is \\(${e}\\)` : `The point moves ${-e} places right (a small number), so the power is \\(${e}\\)`];
    } else {
      const fm = sform(F(x.m));
      prompt = `Write \\(${sfTex(x.m, x.e)}\\) in standard form.`;
      lines = [`First write \\(${numTex(x.m)} = ${sfTex(decStr(fm.m), fm.e)}\\)`, `Add the powers: \\(10^{${fm.e}} \\times 10^{${x.e}} = 10^{${e}}\\)`];
    }
    return { prompt, answer: ans({ boxes: [ms, String(e)] }, disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ A8.standard-form-calc
// L4 contexts: op, exponent ranges for a and b, and the sentence
const sfcCtx = [
  { op: '*', ea: [5, 8], eb: [1, 4], t: (a, b) => `A radio signal travels at \\(${a}\\) m/s. How far does it travel in \\(${b}\\) s, in metres?` },
  { op: '/', ea: [9, 12], eb: [3, 6], t: (a, b) => `A disk holds \\(${a}\\) bytes. Each file uses \\(${b}\\) bytes. How many files fit on the disk?` },
  { op: '*', ea: [3, 9], eb: [-9, -4], t: (a, b) => `A grain of dust has a mass of \\(${b}\\) kg. What is the mass of \\(${a}\\) grains, in kg?` },
  { op: '+', ea: [-6, -2], eb: [-6, -2], t: (a, b) => `Two parts of a circuit carry \\(${a}\\) A and \\(${b}\\) A. What is the total current, in A?` },
];
const sfVal = (p) => F(p.m).mul(pow10(p.e));
const sfcDraw = (r, L, op, ctx) => {
  let k = 0; const e = () => (ctx ? int(r, ...(k++ % 2 === 0 ? ctx.ea : ctx.eb)) : int(r, L === 1 ? 1 : -6, 9));
  if (L === 1) {
    if (op === '*') return pick(r, () => ({ a: { m: String(int(r, 1, 9)), e: e() }, b: { m: String(int(r, 2, 9)), e: e() }, op }), (u) => +u.a.m * +u.b.m <= 9);
    return pick(r, () => { const b = int(r, 2, 4), q = int(r, 1, 4); return { a: { m: String(b * q), e: e() }, b: { m: String(b), e: int(r, 1, 6) }, op }; }, (u) => +u.a.m <= 9);
  }
  if (L === 2) {
    if (op === '*') return pick(r, () => ({ a: { m: String(int(r, 2, 9)), e: e() }, b: { m: String(int(r, 2, 9)), e: e() }, op }), (u) => +u.a.m * +u.b.m >= 10);
    if (op === '/') return pick(r, () => ({ a: { m: String(int(r, 1, 9)), e: e() }, b: { m: String(choose(r, [2, 4, 5, 8])), e: e() }, op }), (u) => +u.a.m < +u.b.m);
    const ee = e();
    return pick(r, () => ({ a: { m: dstr(int(r, 11, 99), 1), e: ee }, b: { m: dstr(int(r, 11, 99), 1), e: ee }, op }), (u) => op === '+' || F(u.a.m).compare(F(u.b.m)) > 0);
  }
  if (op === '*') return { a: { m: dstr(int(r, 11, 99), 1), e: e() }, b: { m: dstr(int(r, 11, 99), 1), e: e() }, op };
  if (op === '/') return pick(r, () => { const q = F(int(r, 11, 99), 10), b = F(int(r, 11, 99), 10); return { a: { m: decStr(q.mul(b)), e: e() }, b: { m: decStr(b), e: e() }, op }; },
    (u) => F(u.a.m).compare(10) < 0);
  const ea = e(); const eb = ctx ? int(r, Math.max(ctx.eb[0], ea - 3), ea - 1) : ea - int(r, 1, 3);
  const [hi, lo] = [{ m: dstr(int(r, 11, 99), 1), e: ea }, { m: dstr(int(r, 11, 99), 1), e: eb }];
  return op === '-' || int(r, 0, 1) ? { a: hi, b: lo, op } : { a: lo, b: hi, op };
};
const gSfCalc = {
  version: 1,
  inputs: '{a: {m: string, e: int}, b: {m: string, e: int}, op: "*"|"/"|"+"|"-", ctx?: int} (works out (a.m × 10^a.e) op (b.m × 10^b.e))',
  draw(L, r) {
    if (L === 4) { const ctx = int(r, 0, sfcCtx.length - 1); return { ...sfcDraw(r, int(r, 2, 3), sfcCtx[ctx].op, sfcCtx[ctx]), ctx }; }
    const op = L === 1 ? choose(r, ['*', '/']) : choose(r, ['*', '/', '+', '-']);
    return sfcDraw(r, L, op);
  },
  build(L, x) {
    const A = sfVal(x.a), Bv = sfVal(x.b);
    const res = x.op === '*' ? A.mul(Bv) : x.op === '/' ? A.div(Bv) : x.op === '+' ? A.add(Bv) : A.sub(Bv);
    const at = sfTex(x.a.m, x.a.e), bt = sfTex(x.b.m, x.b.e);
    const OP = { '*': '\\times', '/': '\\div', '+': '+', '-': '-' };
    const { m, e } = sform(res); const ms = decStr(m); const disp = sfTex(ms, e);
    let lines;
    if (x.op === '*' || x.op === '/') {
      const mm = x.op === '*' ? F(x.a.m).mul(F(x.b.m)) : F(x.a.m).div(F(x.b.m)); const ee = x.op === '*' ? x.a.e + x.b.e : x.a.e - x.b.e;
      lines = [`${x.op === '*' ? 'Multiply' : 'Divide'} the numbers: \\(${numTex(x.a.m)} ${OP[x.op]} ${numTex(x.b.m)} = ${dtex(mm)}\\)`,
        `${x.op === '*' ? 'Add' : 'Subtract'} the powers of 10: \\(${x.a.e} ${x.op === '*' ? '+' : '-'} ${pm(x.b.e)} = ${ee}\\), giving \\(${sfTex(decStr(mm), ee)}\\)`];
      if (!mm.equals(m)) lines.push(`Adjust so the first number is between 1 and 10: \\(${disp}\\)`);
    } else {
      const ce = Math.min(x.a.e, x.b.e);
      const ma = F(x.a.m).mul(pow10(x.a.e - ce)), mb = F(x.b.m).mul(pow10(x.b.e - ce)), mm = x.op === '+' ? ma.add(mb) : ma.sub(mb);
      lines = [`Use the same power of 10: \\(${sfTex(decStr(ma), ce)} ${OP[x.op]} ${sfTex(decStr(mb), ce)}\\)`,
        `\\(${dtex(ma)} ${OP[x.op]} ${dtex(mb)} = ${dtex(mm)}\\), giving \\(${sfTex(decStr(mm), ce)}\\)`];
      if (!mm.equals(m)) lines.push(`Adjust so the first number is between 1 and 10: \\(${disp}\\)`);
    }
    const prompt = x.ctx !== undefined ? sfcCtx[x.ctx].t(at, bt) + ' Give your answer in standard form.'
      : `Work out \\((${at}) ${OP[x.op]} (${bt})\\). Give your answer in standard form.`;
    return { prompt, answer: ans({ boxes: [ms, String(e)] }, disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ A8.sig-figs
const sigCtx = [
  { t: 'A resistor measures', u: 'Ω' }, { t: 'A current is measured as', u: 'A' },
  { t: 'A voltmeter reads', u: 'V' }, { t: 'A parcel has a mass of', u: 'kg' }, { t: 'A cable is', u: 'm long' },
];
const nSig = (s) => s.replace('-', '').replace('.', '').replace(/^0+/, '').length; // sig digits written (no trailing-zero integers here)
const gSigFigs = {
  version: 1,
  inputs: '{x: string (decimal number as shown), sf: int, ctx?: int (index into the context list in the spec)}',
  draw(L, r) {
    const mk = (digits, p) => decStr(F(digits).mul(pow10(p)));
    const ok = (u) => roundSf(F(u.x), u.sf) !== u.x && nSig(u.x.replace(/0+$/, '')) > u.sf;
    if (L === 1) return pick(r, () => { const n = int(r, 101, 9999); return { x: String(n), sf: n >= 1000 ? int(r, 1, 2) : 1 }; }, ok);
    if (L === 2) return pick(r, () => { const k = int(r, 3, 5); const d = sigInt(r, k); return { x: mk(d, int(r, -k, 5 - k)), sf: int(r, 1, Math.min(3, k - 1)) }; }, ok);
    if (L === 3) {
      if (int(r, 0, 1)) return pick(r, () => { const k = int(r, 3, 5); const d = sigInt(r, k); return { x: mk(d, -k - int(r, 1, 4)), sf: int(r, 2, Math.min(3, k - 1)) }; }, ok);
      // carry case: the digits after the kept ones are 9 then 5–9, so rounding carries (9.97 → 10.0)
      return pick(r, () => { const sf = int(r, 2, 3); const head = String(int(r, 10 ** (sf - 2), 10 ** (sf - 1) - 1));
        const digits = Number(head + '9' + String(int(r, 5, 9)) + String(int(r, 1, 9)));
        const len = String(digits).length; return { x: mk(digits, int(r, -len - 2, 4 - len)), sf }; }, ok);
    }
    const ctx = int(r, 0, sigCtx.length - 1);
    return pick(r, () => { const k = int(r, 4, 6); const d = sigInt(r, k); return { x: mk(d, int(r, -k - 1, 4 - k)), sf: int(r, 2, 3), ctx }; }, ok);
  },
  build(L, x) {
    const v = roundSf(F(x.x), x.sf); const e = exp10(F(x.x)); const place = e - x.sf + 1;
    const placeName = place >= 0 ? `the ${['ones', 'tens', 'hundreds', 'thousands', 'ten-thousands', 'hundred-thousands'][place] || '10^' + place} place` : `${-place} decimal place${place === -1 ? '' : 's'}`;
    const X = numTex(x.x);
    const prompt = x.ctx !== undefined ? `${sigCtx[x.ctx].t} \\(${X}\\) ${sigCtx[x.ctx].u}. Round this to ${x.sf} significant figure${x.sf > 1 ? 's' : ''}.`
      : `Round \\(${X}\\) to ${x.sf} significant figure${x.sf > 1 ? 's' : ''}.`;
    const lines = [`The first significant figure is the first non-zero digit; ${x.sf} sf ends at ${placeName}`,
      `Look at the next digit: 5 or more rounds up, less than 5 rounds down${place > 0 ? '; fill the places up to the point with zeros' : ''}`,
      `\\(${X} \\approx ${numTex(v)}\\)`];
    return { prompt, answer: ans(v, numTex(v), { sf: x.sf }), solution: fin(lines, numTex(v)) };
  },
};

// ------------------------------------------------------------------ A8.estimate
const estCtx = [
  { form: 'mul', t: (a, b) => `A cable costs £\\(${a}\\) per metre. Estimate the cost, in £, of \\(${b}\\) metres.` },
  { form: 'mul', t: (a, b) => `A heater runs on \\(${a}\\) V and draws \\(${b}\\) A. Estimate its power \\(P = V \\times I\\), in watts.` },
  { form: 'div', t: (a, b) => `A train travels \\(${a}\\) km in \\(${b}\\) hours. Estimate its average speed, in km/h.` },
  { form: 'div', t: (a, b) => `A roll of \\(${a}\\) m of wire is cut into pieces of \\(${b}\\) m. Estimate the number of pieces.` },
];
const near = (r, pLo, pHi) => { const d = int(r, 1, 9); const o = d === 1 ? int(r, 1, 44) : pick(r, () => int(r, -44, 44), (z) => z !== 0); return decStr(F(d * 100 + o).mul(pow10(int(r, pLo, pHi) - 2))); };
const nearInt = (r, digits) => { const d = int(r, 1, 9); const u = 10 ** (digits - 1); const o = d === 1 ? int(r, 1, Math.floor(0.44 * u)) : pick(r, () => int(r, -Math.floor(0.44 * u), Math.floor(0.44 * u)), (z) => z !== 0); return String(d * u + o); };
const r1 = (s) => F(roundSf(F(s), 1));
function estVal(form, nums) {
  const v = nums.map(r1);
  if (form === 'mul') return v[0].mul(v[1]);
  if (form === 'div') return v[0].div(v[1]);
  if (form === 'muldiv') return v[0].mul(v[1]).div(v[2]);
  return v[0].add(v[1]).div(v[2]);
}
const estOk = (u) => { const v = estVal(u.form, u.nums); return terminates(v) && decStr(v).replace(/^\d*\.?/, '').length <= 4; };
const gEstimate = {
  version: 1,
  inputs: '{form: "mul"|"div"|"muldiv"|"addiv", nums: string[] (decimals as shown), ctx?: int} (mul a×b, div a÷b, muldiv (a×b)÷c, addiv (a+b)÷c; each number rounded to 1 sf first)',
  draw(L, r) {
    if (L === 1) return { form: 'mul', nums: [nearInt(r, 2), nearInt(r, int(r, 2, 3))] };
    if (L === 2) {
      const form = choose(r, ['mul', 'div']);
      return pick(r, () => ({ form, nums: [near(r, -1, 2), near(r, -1, 1)] }), estOk);
    }
    if (L === 3) { const form = choose(r, ['muldiv', 'addiv']); return pick(r, () => ({ form, nums: form === 'addiv' ? (() => { const p = int(r, 0, 2); return [near(r, p, p), near(r, p, p), near(r, -2, 1)]; })() : [near(r, -2, 2), near(r, -1, 2), near(r, -2, 1)] }), estOk); }
    const ctx = int(r, 0, estCtx.length - 1);
    return pick(r, () => ({ form: estCtx[ctx].form, nums: [near(r, 0, 2), near(r, -1, 2)], ctx }), estOk);
  },
  build(L, x) {
    const N = x.nums.map(numTex), R = x.nums.map((s) => dtex(r1(s)));
    const res = estVal(x.form, x.nums); const disp = dtex(res);
    const T = { mul: (a) => `${a[0]} \\times ${a[1]}`, div: (a) => `${a[0]} \\div ${a[1]}`, muldiv: (a) => `\\frac{${a[0]} \\times ${a[1]}}{${a[2]}}`, addiv: (a) => `\\frac{${a[0]} + ${a[1]}}{${a[2]}}` }[x.form];
    const prompt = x.ctx !== undefined ? `${estCtx[x.ctx].t(N[0], N[1])} Round each number to 1 significant figure first.`
      : `Estimate the value of \\(${T(N)}\\) by rounding each number to 1 significant figure.`;
    const lines = [`Round each number to 1 sf: ${x.nums.map((s, i) => `\\(${N[i]} \\approx ${R[i]}\\)`).join(', ')}`, `\\(${T(R)} = ${disp}\\)`];
    return { prompt, answer: ans(decStr(res), disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ A8.bounds
export function halfUnit(q) {
  if (q.acc.k === 'nearest') return F(q.acc.u).div(2);
  if (q.acc.k === 'dp') return F(5).mul(pow10(-(q.acc.n + 1)));
  return pow10(exp10(F(q.x)) - q.acc.n + 1).div(2);
}
export const accText = (acc) => (acc.k === 'nearest' ? (acc.u === '1' ? 'to the nearest whole number' : `to the nearest \\(${numTex(acc.u)}\\)`)
  : acc.k === 'dp' ? `to ${acc.n} decimal place${acc.n > 1 ? 's' : ''}` : `to ${acc.n} significant figure${acc.n > 1 ? 's' : ''}`);
export const boundsOf = (q) => { const h = halfUnit(q); return [F(q.x).sub(h), F(q.x).add(h)]; };
const bndCtx = {
  perim: (a, b) => `A rectangular panel is \\(${a.x}\\) cm long, ${accText(a.acc)}, and \\(${b.x}\\) cm wide, ${accText(b.acc)}. Its perimeter is \\(x\\) cm. Write the error interval for \\(x\\).`,
  area: (a, b) => `A rectangular plate is \\(${a.x}\\) cm long, ${accText(a.acc)}, and \\(${b.x}\\) cm wide, ${accText(b.acc)}. Its area is \\(x\\) cm². Write the error interval for \\(x\\).`,
  total: (a, b) => `Cable A is \\(${a.x}\\) m long, ${accText(a.acc)}. Cable B is \\(${b.x}\\) m long, ${accText(b.acc)}. Joined end to end their length is \\(x\\) m. Write the error interval for \\(x\\).`,
};
const bq = (r, L) => {
  if (L === 1) { const u = choose(r, [1, 10, 100]); return { x: String(u * int(r, u === 1 ? 2 : 2, u === 1 ? 99 : 99)), acc: { k: 'nearest', u: String(u) } }; }
  const t = int(r, 0, 3);
  if (t === 0) return { x: dstr(int(r, 11, 999), 1), acc: { k: 'dp', n: 1 } };
  if (t === 1) return { x: dstr(int(r, 101, 999), 2), acc: { k: 'dp', n: 2 } };
  if (t === 2) { const u = choose(r, ['0.5', '5', '0.1']); return { x: decStr(F(u).mul(int(r, 3, 99))), acc: { k: 'nearest', u } }; }
  const n = int(r, 2, 3); const d = sigInt(r, n); return { x: decStr(F(d).mul(pow10(int(r, -2, 2)))), acc: { k: 'sf', n } };
};
const gBounds = {
  version: 1,
  inputs: 'L1–2 {x: string, acc: {k: "nearest", u: string} | {k: "dp", n: int} | {k: "sf", n: int}}; L3 {a: <q>, b: <q>, op: "+"|"*"} (x = a op b); L4 {ctx: "perim"|"area"|"total", a: <q>, b: <q>} (perim x = 2(a+b), area x = a×b, total x = a+b); <q> = {x, acc} as in L1–2',
  draw(L, r) {
    if (L <= 2) return bq(r, L);
    const q = () => (int(r, 0, 1) ? { x: String(int(r, 3, 60)), acc: { k: 'nearest', u: '1' } } : { x: dstr(int(r, 11, 199), 1), acc: { k: 'dp', n: 1 } });
    if (L === 3) return { a: q(), b: q(), op: choose(r, ['+', '*']) };
    return { ctx: choose(r, ['perim', 'area', 'total']), a: q(), b: q() };
  },
  build(L, x) {
    let lo, hi, prompt; const lines = [];
    if (L <= 2) {
      [lo, hi] = boundsOf(x); const h = halfUnit(x);
      prompt = `A number \\(x\\) is \\(${numTex(x.x)}\\) ${accText(x.acc)}. Write the error interval for \\(x\\).`;
      lines.push(`Half of the rounding unit is \\(${dtex(h)}\\)`, `Lower bound \\(${numTex(x.x)} - ${dtex(h)} = ${dtex(lo)}\\); upper bound \\(${numTex(x.x)} + ${dtex(h)} = ${dtex(hi)}\\)`,
        'The upper bound itself would round up, so use \\(<\\) at the top');
    } else {
      const [al, ah] = boundsOf(x.a), [bl, bh] = boundsOf(x.b);
      const op = L === 3 ? x.op : x.ctx === 'area' ? '*' : '+'; const two = L === 4 && x.ctx === 'perim';
      const f = (u, w) => { const t = op === '*' ? u.mul(w) : u.add(w); return two ? t.mul(2) : t; };
      lo = f(al, bl); hi = f(ah, bh);
      prompt = L === 3 ? `\\(a = ${numTex(x.a.x)}\\) ${accText(x.a.acc)} and \\(b = ${numTex(x.b.x)}\\) ${accText(x.b.acc)}. Given \\(x = a ${op === '*' ? '\\times' : '+'} b\\), write the error interval for \\(x\\).`
        : bndCtx[x.ctx](x.a, x.b);
      const O = op === '*' ? '\\times' : '+'; const w = (s) => (two ? `2(${s})` : s);
      lines.push(`Bounds: \\(${dtex(al)} \\le a < ${dtex(ah)}\\) and \\(${dtex(bl)} \\le b < ${dtex(bh)}\\)`,
        `Lower bound: \\(${w(`${dtex(al)} ${O} ${dtex(bl)}`)} = ${dtex(lo)}\\)`, `Upper bound: \\(${w(`${dtex(ah)} ${O} ${dtex(bh)}`)} = ${dtex(hi)}\\)`);
    }
    const disp = `${dtex(lo)} \\le x < ${dtex(hi)}`;
    return { prompt, answer: ans({ boxes: [decStr(lo), decStr(hi)] }, disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ A8.tolerance
const E12 = ['1', '1.2', '1.5', '2.2', '3.3', '4.7', '6.8'];
const E24x = ['1.8', '2.7', '3.9', '5.6', '8.2', '12', '15', '18', '27', '39', '56', '82', '120', '330', '470', '680'];
const tolOf = (v, t) => [F(v).mul(F(100 - t, 100)), F(v).mul(F(100 + t, 100))];
const gTolerance = {
  version: 1,
  inputs: 'L1–3 {v: string, unit: string, t: int (percent)}; L4 {kind: "series", parts: {v: string, t: int}[], unit: string} (two resistors in series: min = Σ v(1 − t/100), max = Σ v(1 + t/100)) | {kind: "supply", v: string, t: int, unit: "V"}',
  draw(L, r) {
    if (L === 1) return { v: String(10 * int(r, 1, 100)), unit: choose(r, ['Ω', 'V']), t: choose(r, [10, 20]) };
    if (L === 2) return { v: decStr(F(choose(r, E12)).mul(choose(r, [1, 10, 100]))), unit: choose(r, ['Ω', 'kΩ', 'µF', 'nF']), t: choose(r, [1, 2, 5, 10, 20]) };
    if (L === 3) return int(r, 0, 3) === 0 ? { v: dstr(int(r, 50, 250), 1), unit: 'V', t: choose(r, [3, 4, 6, 8]) }
      : { v: choose(r, E24x), unit: choose(r, ['Ω', 'kΩ', 'µF', 'nF', 'mH']), t: choose(r, [1, 2, 3, 5, 10, 15, 20]) };
    if (int(r, 0, 2) === 0) return { kind: 'supply', v: choose(r, ['230', '110', '400', '12', '24', '48']), t: choose(r, [5, 6, 10]), unit: 'V' };
    return { kind: 'series', parts: [{ v: choose(r, E24x), t: choose(r, [1, 2, 5, 10]) }, { v: choose(r, E24x), t: choose(r, [1, 2, 5, 10]) }], unit: choose(r, ['Ω', 'kΩ']) };
  },
  build(L, x) {
    let lo, hi, prompt; const lines = [];
    if (x.kind === 'series') {
      const b = x.parts.map((p) => tolOf(p.v, p.t)); lo = b[0][0].add(b[1][0]); hi = b[0][1].add(b[1][1]);
      prompt = `Two resistors, \\(${numTex(x.parts[0].v)}\\) ${x.unit} ± ${x.parts[0].t}% and \\(${numTex(x.parts[1].v)}\\) ${x.unit} ± ${x.parts[1].t}%, are joined in series (their resistances add). Work out the minimum and maximum total resistance in ${x.unit}.`;
      x.parts.forEach((p, i) => lines.push(`\\(${numTex(p.v)}\\): ${p.t}% of it is \\(${dtex(F(p.v).mul(F(p.t, 100)))}\\), so it is from \\(${dtex(b[i][0])}\\) to \\(${dtex(b[i][1])}\\)`));
      lines.push(`Minimum \\(${dtex(b[0][0])} + ${dtex(b[1][0])} = ${dtex(lo)}\\); maximum \\(${dtex(b[0][1])} + ${dtex(b[1][1])} = ${dtex(hi)}\\)`);
    } else {
      [lo, hi] = tolOf(x.v, x.t); const d = F(x.v).mul(F(x.t, 100));
      prompt = x.kind === 'supply' ? `A supply is rated \\(${numTex(x.v)}\\) V ± ${x.t}%. Work out the minimum and maximum voltage in V.`
        : `A component is marked \\(${numTex(x.v)}\\) ${x.unit} ± ${x.t}%. Work out its minimum and maximum values in ${x.unit}.`;
      lines.push(`${x.t}% of \\(${numTex(x.v)}\\) is \\(${dtex(d)}\\)`, `Minimum \\(${numTex(x.v)} - ${dtex(d)} = ${dtex(lo)}\\); maximum \\(${numTex(x.v)} + ${dtex(d)} = ${dtex(hi)}\\)`);
    }
    const disp = `${dtex(lo)},\\ ${dtex(hi)}`;
    return { prompt, answer: ans([decStr(lo), decStr(hi)], disp), solution: fin(lines, disp) };
  },
};

export const gens = {
  'A8.powers': gPowers, 'A8.neg-base': gNegBase, 'A8.index-laws': gIndexLaws, 'A8.zero-neg-index': gZeroNeg,
  'A8.roots': gRoots, 'A8.surd-simplify': gSurd, 'A8.standard-form': gStdForm, 'A8.standard-form-calc': gSfCalc,
  'A8.sig-figs': gSigFigs, 'A8.estimate': gEstimate, 'A8.bounds': gBounds, 'A8.tolerance': gTolerance,
};

// ------------------------------------------------------------------ A8.fp-cable-bound
const fpCable = {
  version: 1,
  inputs: '{len: int (metres, to the nearest metre), r: string (ohms per metre, given to 3 sf), which: "upper"|"lower"}',
  draw(L, r) {
    const len = L === 1 ? int(r, 10, 60) : L === 2 ? int(r, 50, 250) : int(r, 100, 999);
    const rr = decStr(F(int(r, 100, 999)).mul(pow10(L === 1 ? -3 : -int(r, 3, 4))));
    return { len, r: rr, which: L <= 2 ? 'upper' : choose(r, ['upper', 'lower']) };
  },
  build(L, x) {
    const qa = { x: String(x.len), acc: { k: 'nearest', u: '1' } }, qb = { x: x.r, acc: { k: 'sf', n: 3 } };
    const [al, ah] = boundsOf(qa), [bl, bh] = boundsOf(qb);
    const up = x.which === 'upper'; const p = up ? ah.mul(bh) : al.mul(bl); const v = roundSf(p, 3);
    const ctx = L === 4 ? 'A control cable in a substation' : 'A cable';
    const prompt = `${ctx} is \\(${x.len}\\) m long to the nearest metre, and its resistance per metre is \\(${numTex(x.r)}\\) Ω to 3 significant figures. Find the ${x.which} bound of its resistance, in Ω, to 3 significant figures.`;
    const b = (lo, hi) => ans({ boxes: [decStr(lo), decStr(hi)] }, `${dtex(lo)} \\le x < ${dtex(hi)}`);
    const steps = [
      { prompt: `Write the error interval for the length \\(x\\) m.`, subskill: 'A8.bounds', answer: b(al, ah) },
      { prompt: `Write the error interval for the resistance per metre \\(x\\) Ω.`, subskill: 'A8.bounds', answer: b(bl, bh) },
      { prompt: `Multiply the two ${x.which} bounds.`, subskill: 'A4.multiply', answer: ans(decStr(p), dtex(p)) },
      { prompt: `Round your answer to 3 significant figures.`, subskill: 'A8.sig-figs', answer: ans(v, numTex(v), { sf: 3 }) },
    ];
    return { prompt, steps, answer: ans(v, numTex(v), { sf: 3 }),
      solution: [`Length: \\(${dtex(al)} \\le x < ${dtex(ah)}\\)`, `Resistance per metre: \\(${dtex(bl)} \\le x < ${dtex(bh)}\\)`,
        `${up ? 'Upper' : 'Lower'} bound of the resistance: \\(${up ? dtex(ah) : dtex(al)} \\times ${up ? dtex(bh) : dtex(bl)} = ${dtex(p)}\\)`, `Answer: \\(${numTex(v)}\\) Ω`] };
  },
};
export const fullProblems = { 'A8.fp-cable-bound': fpCable };
