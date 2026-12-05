// B21 Surds and fractional indices (Topic Map v5.1 B21). Contract §3. No calculator.
// Simplifying a single surd is A8.surd-simplify; here surds are combined, multiplied and rationalised.
import { F, key, texQ, gcd } from '../core/num.js';
import { int, choose, pick } from '../core/rng.js';
import { P, ptex } from './B20.js';

const ans = (value, display, params) => (params ? { value, display, params } : { value, display });
const fin = (lines, display) => [...lines, `Answer: \\(${display}\\)`];
const nz = (r, lo, hi) => pick(r, () => int(r, lo, hi), (x) => x !== 0);
// n = k²·m with m square-free
export function sqf(n) { let k = 1, m = n; for (let d = 2; d * d <= m; d++) while (m % (d * d) === 0) { m /= d * d; k *= d; } return [k, m]; }
const isSq = (n) => sqf(n)[1] === 1;
// LaTeX c√m with c an integer: "3\sqrt{2}", "-\sqrt{5}", "4" (m = 1)
export function surdTex(c, m) {
  if (m === 1) return String(c);
  const s = `\\sqrt{${m}}`; return c === 1 ? s : c === -1 ? `-${s}` : `${c}${s}`;
}
// a + b√m as LaTeX
export function abTex(a, b, m) { if (b === 0) return String(a); if (a === 0) return surdTex(b, m); return `${a} ${b < 0 ? '-' : '+'} ${surdTex(Math.abs(b), m)}`; }
const pm = (n) => (n < 0 ? `(${n})` : String(n));

// ------------------------------------------------------------------ B21.frac-index
const rootInt = (n, d) => { const r = Math.round(n ** (1 / d)); for (const t of [r - 1, r, r + 1]) if (t >= 0 && t ** d === n) return t; return null; };
const baseTex = (b) => (b.includes('/') ? `\\left(${texQ(F(b))}\\right)` : b);
const idxTex = (n, d) => `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`;
function fiTerm(t) { // value and working for b^(n/d)
  const B = F(t.b); const rn = rootInt(Number(B.n), t.d), rd = rootInt(Number(B.d), t.d);
  const root = F(rn, rd); const v = root.pow(Math.abs(t.n)); const val = t.n < 0 ? v.inverse() : v;
  const T = `${baseTex(t.b)}^{${idxTex(t.n, t.d)}}`;
  const rt = t.d === 2 ? `\\sqrt{${texQ(B)}}` : `\\sqrt[${t.d}]{${texQ(B)}}`;
  const rootT = root.d === 1n ? key(root) : `\\left(${texQ(root)}\\right)`;
  let line = `\\(${rt} = ${texQ(root)}\\)`;
  if (Math.abs(t.n) !== 1) line += `, so \\(${baseTex(t.b)}^{\\frac{${Math.abs(t.n)}}{${t.d}}} = ${rootT}^{${Math.abs(t.n)}} = ${texQ(v)}\\)`;
  if (t.n < 0) line += `; the minus sign flips it: \\(${T} = ${texQ(val)}\\)`;
  return { val, T, line };
}
const gFracIndex = {
  version: 1,
  inputs: '{terms: {b: string (base, whole "16" or fraction "8/27"), n: int (index top, may be negative), d: int (index bottom ≥ 2)}[], ops: ("*"|"/"|"+")[]}; b is an exact d-th power; value = terms combined left to right (b^(n/d))',
  draw(L, r) {
    const one = (neg, frac) => pick(r, () => {
      const d = choose(r, [2, 2, 3, 3, 4, 5]);
      // L1 roots widened in the algebra release (item 8): ≤ 15 (d = 2), ≤ 6 (3), ≤ 4 (4), ≤ 3 (5); bases stay ≤ 256
      const top = L === 1 ? (d === 2 ? int(r, 2, 15) : d === 3 ? int(r, 2, 6) : d === 4 ? int(r, 2, 4) : int(r, 2, 3))
        : d === 2 ? int(r, 2, 12) : d === 3 ? int(r, 2, 5) : d === 4 ? int(r, 2, 3) : 2;
      const bot = frac ? (d === 2 ? int(r, 2, 10) : d === 3 ? int(r, 2, 4) : int(r, 2, 3)) : 1;
      const n0 = L === 1 ? 1 : choose(r, [1, 2, 3, 4, 5]);
      const n = neg ? -n0 : n0;
      return { b: key(F(top ** d, bot ** d)), n, d, _v: (Math.max(top, bot)) ** Math.abs(n) };
    }, (t) => gcd(Math.abs(t.n), t.d) === 1 && t._v <= (L <= 2 ? 1000 : 250) && !(F(t.b).equals(1)) && (L === 1 || Math.abs(t.n) > 1 || frac || neg));
    const clean = (t) => ({ b: t.b, n: t.n, d: t.d });
    if (L === 1) return { terms: [clean(one(false, false))], ops: [] };
    if (L === 2) return { terms: [clean(one(false, int(r, 0, 3) === 0))], ops: [] };
    if (L === 3) return { terms: [clean(one(true, int(r, 0, 2) === 0))], ops: [] };
    return pick(r, () => ({ terms: [clean(one(int(r, 0, 1) === 1, false)), clean(one(int(r, 0, 1) === 1, false))], ops: [choose(r, ['*', '/', '+'])] }),
      (x) => x.terms[0].b !== x.terms[1].b && fiVal(x).abs().compare(10000) <= 0 && fiVal(x).d <= 1000n);
  },
  build(L, x) {
    const ts = x.terms.map(fiTerm); const v = fiVal(x);
    const O = { '*': '\\times', '/': '\\div', '+': '+' };
    const expr = ts.map((t, i) => (i ? ` ${O[x.ops[i - 1]]} ` : '') + t.T).join('');
    const lines = ts.map((t) => t.line);
    if (ts.length > 1) lines.push(`\\(${texQ(ts[0].val)} ${O[x.ops[0]]} ${ts[1].val.s < 0n ? `(${texQ(ts[1].val)})` : texQ(ts[1].val)} = ${texQ(v)}\\)`);
    return { prompt: `Work out \\(${expr}\\). Give your answer as a whole number or a fraction in its simplest form.`, answer: ans(key(v), texQ(v)), solution: fin(lines, texQ(v)) };
  },
};
function fiVal(x) { const ts = x.terms.map(fiTerm); let v = ts[0].val; x.ops.forEach((o, i) => { const w = ts[i + 1].val; v = o === '*' ? v.mul(w) : o === '/' ? v.div(w) : v.add(w); }); return v; }

// ------------------------------------------------------------------ B21.surd-add
// term {c, k, kind}: "r" shows c√(k²m); "f" shows (c·k·m)/√m; both equal c·k·√m
const saTermTex = (t, m) => (t.kind === 'f' ? `\\frac{${t.c * t.k * m}}{\\sqrt{${m}}}` : t.c === 1 ? `\\sqrt{${t.k * t.k * m}}` : `${t.c}\\sqrt{${t.k * t.k * m}}`);
const gSurdAdd = {
  version: 1,
  inputs: '{m: int (square-free ≥ 2), terms: {c: int ≥ 1, k: int ≥ 1, kind: "r"|"f"}[], ops: ("+"|"-")[]}; term "r" is c√(k²m), term "f" is (c·k·m)/√m; each equals c·k·√m; value = Σ (with ops) of c·k, answer {boxes: [String(Σ), String(m)]} for (Σ)√m',
  draw(L, r) {
    const ms = L === 1 ? [2, 3, 5] : [2, 3, 5, 6, 7, 10, 11];
    const op = () => choose(r, ['+', '-']);
    const tot = (x) => x.terms.reduce((s, t, i) => s + (i && x.ops[i - 1] === '-' ? -1 : 1) * t.c * t.k, 0);
    const good = (x) => tot(x) !== 0 && x.terms.some((t) => t.k > 1 || t.kind === 'f') && new Set(x.terms.map((t) => saTermTex(t, x.m))).size === x.terms.length;
    if (L === 1) return pick(r, () => { const m = choose(r, ms);
      if (int(r, 0, 2) === 0) return { m, terms: [{ c: int(r, 2, 9), k: 1, kind: 'r' }, { c: int(r, 1, 9), k: 1, kind: 'r' }], ops: [op()] };
      const ts = [{ c: 1, k: int(r, 2, 3), kind: 'r' }, { c: int(r, 1, 3), k: 1, kind: 'r' }]; if (int(r, 0, 1)) ts.reverse(); return { m, terms: ts, ops: [op()] };
    }, (x) => tot(x) !== 0 && new Set(x.terms.map((t) => saTermTex(t, x.m))).size === 2);
    if (L === 2) return pick(r, () => ({ m: choose(r, ms), terms: [{ c: choose(r, [1, 1, 2]), k: int(r, 2, 5), kind: 'r' }, { c: choose(r, [1, 1, 2, 3]), k: int(r, 2, 5), kind: 'r' }], ops: [op()] }),
      (x) => good(x) && x.terms.every((t) => t.k * t.k * x.m <= 200));
    if (L === 3) return pick(r, () => ({ m: choose(r, ms), terms: [0, 1, 2].map(() => ({ c: int(r, 1, 5), k: int(r, 1, 6), kind: 'r' })), ops: [op(), op()] }),
      (x) => good(x) && x.terms.filter((t) => t.k > 1).length >= 2 && x.terms.every((t) => t.k * t.k * x.m <= 300));
    return pick(r, () => { const m = choose(r, ms); const n = int(r, 2, 3);
      const ts = Array.from({ length: n }, () => ({ c: int(r, 1, 4), k: int(r, 1, 5), kind: 'r' }));
      ts[int(r, 0, n - 1)] = { c: int(r, 1, 6), k: 1, kind: 'f' };
      return { m, terms: ts, ops: Array.from({ length: n - 1 }, op) }; },
    (x) => good(x) && x.terms.every((t) => t.k * t.k * x.m <= 300));
  },
  build(L, x) {
    const sgn = (i) => (i && x.ops[i - 1] === '-' ? -1 : 1);
    const expr = x.terms.map((t, i) => (i ? ` ${x.ops[i - 1]} ` : '') + saTermTex(t, x.m)).join('');
    const tot = x.terms.reduce((s, t, i) => s + sgn(i) * t.c * t.k, 0);
    const lines = [];
    x.terms.forEach((t) => {
      if (t.kind === 'f') lines.push(`Rationalise: \\(${saTermTex(t, x.m)} = \\frac{${t.c * t.k * x.m}\\sqrt{${x.m}}}{${x.m}} = ${surdTex(t.c * t.k, x.m)}\\)`);
      else if (t.k > 1) lines.push(`\\(${saTermTex(t, x.m)} = ${t.c === 1 ? '' : t.c}\\sqrt{${t.k * t.k}}\\sqrt{${x.m}} = ${surdTex(t.c * t.k, x.m)}\\)`);
    });
    const parts = x.terms.map((t, i) => (i ? ` ${x.ops[i - 1]} ` : '') + surdTex(t.c * t.k, x.m)).join('');
    lines.push(`Collect the multiples of \\(\\sqrt{${x.m}}\\): \\(${parts} = ${surdTex(tot, x.m)}\\)`);
    const disp = surdTex(tot, x.m);
    return { prompt: `Simplify \\(${expr}\\). Give your answer in the form \\(a\\sqrt{b}\\).`, answer: ans({ boxes: [String(tot), String(x.m)] }, disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B21.surd-mult
// result [A, B, n] meaning A + B√n
function smVal(x) {
  if (x.kind === 'single') return [x.c * x.b * x.m, x.c * x.a, x.m];
  if (x.kind === 'pair') return [x.a * x.c + x.b * x.d * x.m, x.a * x.d + x.b * x.c, x.m];
  if (x.kind === 'square') return [x.a * x.a + x.b * x.b * x.m, 2 * x.a * x.b, x.m];
  const [k, n] = sqf(x.p * x.q); return [x.p + x.q, 2 * x.s * k, n];
}
const smTex = (x) => {
  if (x.kind === 'single') return `${surdTex(x.c, x.m)}(${abTex(x.a, x.b, x.m)})`;
  if (x.kind === 'pair') return `(${abTex(x.a, x.b, x.m)})(${abTex(x.c, x.d, x.m)})`;
  if (x.kind === 'square') return `(${abTex(x.a, x.b, x.m)})^{2}`;
  return `(\\sqrt{${x.p}} ${x.s < 0 ? '-' : '+'} \\sqrt{${x.q}})^{2}`;
};
const gSurdMult = {
  version: 1,
  inputs: '{kind: "single", c, m, a, b} (c√m(a + b√m)) | {kind: "pair", m, a, b, c, d} ((a + b√m)(c + d√m)) | {kind: "square", m, a, b} ((a + b√m)²) | {kind: "roots", p, q, s: 1|-1} ((√p + s√q)²); m square-free; answer {boxes: [A, B, n]} for A + B√n, n square-free',
  draw(L, r) {
    const ms = [2, 3, 5, 6, 7, 10, 11];
    const ok = (x) => { const [A, B, n] = smVal(x); return A !== 0 && B !== 0 && n > 1; };
    if (L === 1) return pick(r, () => ({ kind: 'single', c: choose(r, [1, 1, 2, 3]), m: choose(r, [2, 3, 5, 7]), a: int(r, 1, 6), b: choose(r, [1, 1, 2]) }), ok);
    if (L === 2) {
      if (int(r, 0, 3) === 0) return pick(r, () => ({ kind: 'single', c: choose(r, [1, 2, 3, -1]), m: choose(r, ms), a: nz(r, -6, 6), b: nz(r, -3, 3) }), ok);
      return pick(r, () => ({ kind: 'pair', m: choose(r, ms), a: int(r, 1, 6), b: choose(r, [1, 1, 2, -1]), c: int(r, 1, 6), d: choose(r, [1, 1, 2, -1]) }), ok);
    }
    if (L === 3) {
      if (int(r, 0, 1)) return pick(r, () => ({ kind: 'square', m: choose(r, ms), a: nz(r, -6, 6), b: nz(r, -3, 3) }), ok);
      return pick(r, () => ({ kind: 'pair', m: choose(r, ms), a: nz(r, -7, 7), b: nz(r, -3, 3), c: nz(r, -7, 7), d: nz(r, -3, 3) }), ok);
    }
    if (int(r, 0, 1)) return pick(r, () => ({ kind: 'roots', p: int(r, 2, 15), q: int(r, 2, 15), s: choose(r, [1, -1]) }), (x) => x.p < x.q && !isSq(x.p) && !isSq(x.q) && !isSq(x.p * x.q) && sqf(x.p * x.q)[0] > 1 && ok(x));
    if (int(r, 0, 1)) return pick(r, () => ({ kind: 'square', m: choose(r, ms), a: nz(r, -9, 9), b: nz(r, -4, 4) }), ok);
    return pick(r, () => ({ kind: 'pair', m: choose(r, ms), a: nz(r, -9, 9), b: nz(r, -4, 4), c: nz(r, -9, 9), d: nz(r, -4, 4) }), ok);
  },
  build(L, x) {
    const [A, B, n] = smVal(x); const disp = abTex(A, B, n); const lines = [];
    if (x.kind === 'single') {
      lines.push(`Multiply each term in the bracket by \\(${surdTex(x.c, x.m)}\\): \\(${surdTex(x.c, x.m)} \\times ${pm(x.a)} + ${surdTex(x.c, x.m)} \\times ${surdTex(x.b, x.m).replace(/^-/, '(-') + (x.b < 0 ? ')' : '')}\\)`);
      lines.push(`\\(\\sqrt{${x.m}} \\times \\sqrt{${x.m}} = ${x.m}\\), so this is \\(${surdTex(x.c * x.a, x.m)} ${A < 0 ? '-' : '+'} ${Math.abs(A)}\\)`);
    } else if (x.kind === 'pair' || x.kind === 'square') {
      const c = x.kind === 'pair' ? x.c : x.a, d = x.kind === 'pair' ? x.d : x.b;
      if (x.kind === 'square') lines.push(`Write it as \\((${abTex(x.a, x.b, x.m)})(${abTex(x.a, x.b, x.m)})\\)`);
      lines.push(`Four products: \\(${x.a * c}\\), \\(${surdTex(x.a * d, x.m)}\\), \\(${surdTex(x.b * c, x.m)}\\) and \\(${surdTex(x.b * d, x.m)} \\times \\sqrt{${x.m}} = ${x.b * d * x.m}\\)`);
      lines.push(`Collect: \\(${x.a * c} ${x.b * d * x.m < 0 ? '-' : '+'} ${Math.abs(x.b * d * x.m)} = ${A}\\) and \\(${x.a * d} ${x.b * c < 0 ? '-' : '+'} ${Math.abs(x.b * c)} = ${B}\\) lots of \\(\\sqrt{${x.m}}\\)`);
    } else {
      const [k] = sqf(x.p * x.q);
      lines.push(`\\((\\sqrt{${x.p}} ${x.s < 0 ? '-' : '+'} \\sqrt{${x.q}})^{2} = ${x.p} ${x.s < 0 ? '-' : '+'} 2\\sqrt{${x.p}}\\sqrt{${x.q}} + ${x.q}\\)`);
      lines.push(`\\(\\sqrt{${x.p}}\\sqrt{${x.q}} = \\sqrt{${x.p * x.q}} = ${surdTex(k, n)}\\), so the middle term is \\(${surdTex(2 * x.s * k, n)}\\)`);
    }
    return { prompt: `Expand and simplify \\(${smTex(x)}\\). Give your answer in the form \\(a + b\\sqrt{${n}}\\).`, answer: ans({ boxes: [String(A), String(B), String(n)] }, disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B21.rationalise
// k√b / (c√a), b = 1 means no surd on top → N√t / D
function ratVal(x) { const [s, t] = sqf(x.a * x.b); const N = x.k * s, D = x.c * x.a; const g = gcd(N, D); return [N / g, t, D / g]; }
const ratTex = (x) => `\\frac{${x.b === 1 ? x.k : `${x.k === 1 ? '' : x.k}\\sqrt{${x.b}}`}}{${x.c === 1 ? '' : x.c}\\sqrt{${x.a}}}`;
const ratOutTex = ([N, t, D]) => (D === 1 ? surdTex(N, t) : `\\frac{${surdTex(N, t)}}{${D}}`);
const gRationalise = {
  version: 1,
  inputs: '{k: int ≥ 1, b: int ≥ 1, c: int ≥ 1, a: int ≥ 2} meaning k√b ÷ (c√a) (b = 1: no surd on top); value k√(ab)/(c·a) simplified, answer {boxes: [N, t, D]} for N√t / D (t square-free ≥ 2, gcd(N, D) = 1)',
  draw(L, r) {
    const ok = (x) => ratVal(x)[1] > 1;
    if (L === 1) return pick(r, () => ({ k: int(r, 1, 12), b: 1, c: 1, a: choose(r, [2, 3, 5, 7]) }), ok);
    if (L === 2) return pick(r, () => (int(r, 0, 1) ? { k: int(r, 1, 12), b: 1, c: int(r, 2, 5), a: choose(r, [2, 3, 5, 6, 7]) } : { k: int(r, 1, 12), b: 1, c: 1, a: choose(r, [8, 12, 18, 20, 27, 32, 45, 50]) }), ok);
    if (L === 3) return pick(r, () => ({ k: choose(r, [1, 1, 2, 3, 4, 5, 6]), b: choose(r, [2, 3, 5, 6, 7, 10]), c: choose(r, [1, 1, 2, 3]), a: choose(r, [2, 3, 5, 6, 7, 8, 12]) }), (x) => ok(x) && x.a !== x.b);
    return pick(r, () => ({ k: int(r, 1, 20), b: choose(r, [1, 2, 3, 5, 6]), c: int(r, 1, 6), a: choose(r, [2, 3, 5, 6, 7, 8, 10, 12, 18, 24, 27, 50]) }), (x) => ok(x) && x.a !== x.b);
  },
  build(L, x) {
    const v = ratVal(x); const disp = ratOutTex(v); const lines = [];
    const top = x.b === 1 ? `${x.k}\\sqrt{${x.a}}` : `${x.k === 1 ? '' : x.k}\\sqrt{${x.a * x.b}}`;
    lines.push(`Multiply the top and the bottom by \\(\\sqrt{${x.a}}\\): \\(\\frac{${top}}{${x.c === 1 ? '' : x.c + ' \\times '}${x.a}}\\)`);
    const [s, t] = sqf(x.a * x.b);
    if (s > 1) lines.push(`Simplify the surd: \\(\\sqrt{${x.a * x.b}} = ${surdTex(s, t)}\\), so the top is \\(${surdTex(x.k * s, t)}\\)`);
    const g = gcd(x.k * s, x.c * x.a);
    if (g > 1) lines.push(`Cancel \\(${g}\\): \\(\\frac{${surdTex(x.k * s, t)}}{${x.c * x.a}} = ${disp}\\)`);
    return { prompt: `Rationalise the denominator of \\(${ratTex(x)}\\). Simplify your answer fully.`, answer: ans({ boxes: [String(v[0]), String(v[1]), String(v[2])] }, disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B21.rationalise-conj
// (p + q√b) / (a + s√b) → (N1 + N2√b) / D, D > 0, gcd(N1, N2, D) = 1
export function conjParts(x) {
  const n1 = x.p * x.a - x.q * x.s * x.b, n2 = x.q * x.a - x.p * x.s, d = x.a * x.a - x.s * x.s * x.b;
  return { n1, n2, d };
}
function conjVal(x) {
  let { n1, n2, d } = conjParts(x); if (d < 0) { n1 = -n1; n2 = -n2; d = -d; }
  const g = gcd(gcd(n1, n2), d); return [n1 / g, n2 / g, x.b, d / g];
}
const conjOutTex = ([a, b, m, d]) => (d === 1 ? abTex(a, b, m) : `\\frac{${abTex(a, b, m)}}{${d}}`);
const conjInTex = (x) => `\\frac{${abTex(x.p, x.q, x.b)}}{${abTex(x.a, x.s, x.b)}}`;
const gConj = {
  version: 1,
  inputs: '{p: int, q: int, a: int ≥ 1, s: int ≠ 0, b: int (square-free ≥ 2)} meaning (p + q√b) ÷ (a + s√b); answer {boxes: [N1, N2, b, D]} for (N1 + N2√b)/D with D > 0 and gcd(N1, N2, D) = 1',
  draw(L, r) {
    const ok = (x) => { const v = conjVal(x); return v[0] !== 0 && v[1] !== 0 && x.a * x.a !== x.s * x.s * x.b; };
    if (L === 1) return pick(r, () => ({ p: int(r, 1, 6), q: 0, a: int(r, 1, 5), s: choose(r, [1, -1]), b: choose(r, [2, 3, 5, 7]) }), ok);
    if (L === 2) return pick(r, () => ({ p: int(r, 1, 12), q: 0, a: int(r, 1, 6), s: choose(r, [1, -1]), b: choose(r, [2, 3, 5, 6, 7, 10, 11]) }), ok);
    if (L === 3) return pick(r, () => ({ p: nz(r, -8, 8), q: int(r, 0, 2) ? 0 : nz(r, -3, 3), a: int(r, 1, 6), s: choose(r, [1, -1, 2, -2, 3]), b: choose(r, [2, 3, 5, 6, 7]) }), ok);
    return pick(r, () => ({ p: nz(r, -9, 9), q: nz(r, -4, 4), a: int(r, 1, 7), s: choose(r, [1, -1, 2, -2, 3, -3]), b: choose(r, [2, 3, 5, 6, 7, 10, 11]) }), ok);
  },
  build(L, x) {
    const v = conjVal(x); const disp = conjOutTex(v); const { n1, n2, d } = conjParts(x);
    const cj = abTex(x.a, -x.s, x.b);
    const lines = [`Multiply the top and the bottom by the conjugate \\(${cj}\\)`,
      `Bottom: \\(${x.a}^{2} - ${x.s * x.s === 1 ? '' : x.s * x.s + ' \\times '}${x.b} = ${d}\\)`,
      `Top: \\((${abTex(x.p, x.q, x.b)})(${cj}) = ${abTex(n1, n2, x.b)}\\)`];
    if (d !== v[3] || d < 0) lines.push(`So \\(\\frac{${abTex(n1, n2, x.b)}}{${d}} = ${disp}\\)`);
    return { prompt: `Rationalise the denominator of \\(${conjInTex(x)}\\). Simplify your answer fully.`, answer: ans({ boxes: v.map(String) }, disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B21.radical-eq
// all candidate roots (after squaring) and the valid ones
export function radRoots(x) {
  if (x.form === 'lin' || x.form === 'iso') { const R = x.form === 'lin' ? x.c : x.c - x.d; if (R < 0) return { cand: [], ok: [], neg: R };
    const v = F(R * R - x.b, x.a); return { cand: [v], ok: [v] }; }
  if (x.form === 'two') { const v = F(x.e - x.b, x.a - x.c); const ok = F(x.a).mul(v).add(x.b).s >= 0n; return { cand: [v], ok: ok ? [v] : [] }; }
  if (x.form === 'quad') { // √(p x + q) = x − b → x² − (2b + p) x + b² − q = 0, keep x ≥ b
    const B = -(2 * x.b + x.p), C = x.b * x.b - x.q; const D = B * B - 4 * C; const s = Math.round(Math.sqrt(D));
    if (D < 0) return { cand: [], ok: [] }; if (s * s !== D) throw new Error('radical-eq: irrational roots');
    const cand = [F(-B - s, 2), F(-B + s, 2)].filter((v, i, a) => i === 0 || !v.equals(a[0]));
    return { cand, ok: cand.filter((v) => v.compare(x.b) >= 0) };
  }
  // sum: √(x + a) = √x + 1 → √x = (a − 1)/2
  const h = F(x.a - 1, 2); if (h.s < 0n) return { cand: [h.mul(h)], ok: [] }; return { cand: [h.mul(h)], ok: [h.mul(h)] };
}
const lin = (a, b) => { const s = `${a === 1 ? '' : a === -1 ? '-' : a}x`; return b === 0 ? s : `${s} ${b < 0 ? '-' : '+'} ${Math.abs(b)}`; };
function radTex(x) {
  if (x.form === 'lin') return `\\sqrt{${lin(x.a, x.b)}} = ${x.c}`;
  if (x.form === 'iso') return `\\sqrt{${lin(x.a, x.b)}} ${x.d < 0 ? '-' : '+'} ${Math.abs(x.d)} = ${x.c}`;
  if (x.form === 'two') return `\\sqrt{${lin(x.a, x.b)}} = \\sqrt{${lin(x.c, x.e)}}`;
  if (x.form === 'quad') return `\\sqrt{${lin(x.p, x.q)}} = ${x.b === 0 ? 'x' : lin(1, -x.b)}`;
  return `\\sqrt{x + ${x.a}} = \\sqrt{x} + 1`;
}
const gRadical = {
  version: 1,
  inputs: '{form: "lin", a, b, c} (√(ax + b) = c) | {form: "iso", a, b, d, c} (√(ax + b) + d = c) | {form: "two", a, b, c, e} (√(ax + b) = √(cx + e)) | {form: "quad", p, q, b} (√(px + q) = x − b, roots must satisfy x ≥ b) | {form: "sum", a} (√(x + a) = √x + 1); answer the valid roots as fractions, or "no solution"',
  draw(L, r) {
    if (L === 1) return pick(r, () => ({ form: 'lin', a: int(r, 1, 5), b: int(r, -9, 9), c: int(r, 1, 7) }), (x) => (x.c * x.c - x.b) % x.a === 0 && x.c * x.c !== x.b);
    if (L === 2) {
      if (int(r, 0, 1)) return pick(r, () => ({ form: 'iso', a: int(r, 1, 5), b: int(r, -9, 9), d: nz(r, -6, 6), c: int(r, -3, 9) }), (x) => x.c - x.d > 0 && ((x.c - x.d) ** 2 - x.b) % x.a === 0);
      return pick(r, () => ({ form: 'two', a: int(r, 1, 6), b: int(r, -9, 9), c: int(r, 1, 6), e: int(r, -9, 9) }), (x) => x.a !== x.c && x.b !== x.e && radRoots(x).ok.length === 1);
    }
    const quad = (pMax) => pick(r, () => { const b = int(r, -3, 5), r1 = b + int(r, 0, 6), r2 = int(r, -6, 8), p = r1 + r2 - 2 * b; return { form: 'quad', p, q: b * b - r1 * r2, b }; },
      (x) => x.p >= 1 && x.p <= pMax && radRoots(x).cand.length === 2 && Math.abs(x.q) <= 40);
    if (L === 3) {
      const t = int(r, 0, 5);
      if (t === 0) return { form: 'lin', a: int(r, 1, 5), b: int(r, -9, 9), c: -int(r, 1, 6) };
      return quad(2);
    }
    const t = int(r, 0, 3);
    if (t === 0) return { form: 'sum', a: int(r, 2, 15) };
    if (t === 1) return pick(r, () => ({ form: 'iso', a: int(r, 1, 5), b: int(r, -9, 9), d: int(r, 1, 9), c: int(r, -3, 9) }), (x) => x.c - x.d < 0 || ((x.c - x.d) ** 2 - x.b) % x.a === 0);
    return quad(6);
  },
  build(L, x) {
    const R = radRoots(x); const lines = [];
    if (x.form === 'lin' || x.form === 'iso') {
      const rhs = x.form === 'lin' ? x.c : x.c - x.d;
      if (x.form === 'iso') lines.push(`Get the root on its own: \\(\\sqrt{${lin(x.a, x.b)}} = ${rhs}\\)`);
      if (rhs < 0) lines.push(`A square root is never negative, so \\(\\sqrt{${lin(x.a, x.b)}} = ${rhs}\\) has no solution`);
      else { lines.push(`Square both sides: \\(${lin(x.a, x.b)} = ${rhs * rhs}\\)`); lines.push(`So \\(x = ${texQ(R.ok[0])}\\); check: \\(\\sqrt{${texQ(F(x.a).mul(R.ok[0]).add(x.b))}} = ${rhs}\\) ✓`); }
    } else if (x.form === 'two') {
      lines.push(`Square both sides: \\(${lin(x.a, x.b)} = ${lin(x.c, x.e)}\\)`, `So \\(${x.a - x.c}x = ${x.e - x.b}\\), \\(x = ${texQ(R.cand[0])}\\)`);
      lines.push(R.ok.length ? `Check: both roots are of \\(${texQ(F(x.a).mul(R.cand[0]).add(x.b))}\\), which is not negative ✓` : `Check: inside the roots is negative, so there is no solution`);
    } else if (x.form === 'quad') {
      const B = -(2 * x.b + x.p), C = x.b * x.b - x.q;
      lines.push(`Square both sides: \\(${lin(x.p, x.q)} = (${x.b === 0 ? 'x' : lin(1, -x.b)})^{2}\\)`);
      lines.push(`Rearrange: \\(${ptex(P.of([C, B, 1]))} = 0\\), so \\(${R.cand.map((v) => `x = ${texQ(v)}`).join('\\text{ or }')}\\)`);
      const chk = R.cand.map((v) => { const rhs = v.sub(x.b); return `\\(x = ${texQ(v)}\\): right side \\(${texQ(rhs)}\\)${rhs.s < 0n ? ' is negative, so reject it' : ' ✓'}`; });
      lines.push('Check: ' + chk.join('; '));
    } else {
      lines.push(`Square both sides: \\(x + ${x.a} = x + 2\\sqrt{x} + 1\\)`, `So \\(2\\sqrt{x} = ${x.a - 1}\\), \\(\\sqrt{x} = ${texQ(F(x.a - 1, 2))}\\), \\(x = ${texQ(R.cand[0])}\\)`);
    }
    const none = R.ok.length === 0;
    const disp = none ? '\\text{no solution}' : R.ok.map((v) => `x = ${texQ(v)}`).join('\\text{ or }');
    return { prompt: `Solve \\(${radTex(x)}\\).`, answer: ans(none ? 'no solution' : R.ok.map(key), disp), solution: fin(lines, disp) };
  },
};

export const gens = { 'B21.frac-index': gFracIndex, 'B21.surd-add': gSurdAdd, 'B21.surd-mult': gSurdMult, 'B21.rationalise': gRationalise, 'B21.rationalise-conj': gConj, 'B21.radical-eq': gRadical };

// ------------------------------------------------------------------ B21.fp-rationalise
// (p + q√b)/(a + s√b) in the form A + B√b: bottom D = a² − s²b divides both parts of the new top
const fpRat = {
  version: 1,
  inputs: '{p, q, a, s, b} meaning (p + q√b) ÷ (a + s√b), with a² − s²b dividing both parts of (p + q√b)(a − s√b); answer {boxes: [A, B, b]} for A + B√b',
  draw(L, r) {
    const bs = L <= 2 ? [2, 3, 5] : [2, 3, 5, 6, 7, 10, 11];
    return pick(r, () => ({ p: nz(r, -9, 9), q: nz(r, -3, 3), a: int(r, 1, L <= 2 ? 4 : 7), s: L <= 2 ? choose(r, [1, -1]) : choose(r, [1, -1, 2, -2]), b: choose(r, bs) }),
      (x) => { const { n1, n2, d } = conjParts(x); return d !== 0 && n1 !== 0 && n2 !== 0 && n1 % d === 0 && n2 % d === 0 && (L >= 3 || Math.abs(d) === 1); });
  },
  build(L, x) {
    const { n1, n2, d } = conjParts(x); const A = n1 / d, B = n2 / d;
    const cj = abTex(x.a, -x.s, x.b); const disp = abTex(A, B, x.b);
    const steps = [
      { prompt: `Multiply the top and the bottom by the conjugate \\(${cj}\\). Work out the new bottom.`, subskill: 'B21.rationalise-conj', answer: ans(String(d), String(d), { type: 'integer' }) },
      { prompt: `Expand the new top \\((${abTex(x.p, x.q, x.b)})(${cj})\\). Give it in the form \\(a + b\\sqrt{${x.b}}\\).`, subskill: 'B21.surd-mult', answer: ans({ boxes: [String(n1), String(n2), String(x.b)] }, abTex(n1, n2, x.b)) },
      { prompt: `Divide the top by \\(${d}\\). Give the answer in the form \\(a + b\\sqrt{${x.b}}\\).`, subskill: 'B21.rationalise-conj', answer: ans({ boxes: [String(A), String(B), String(x.b)] }, disp, { type: 'template', kind: 'expr', pattern: '_ + _√_' }) },
    ];
    return { prompt: `Write \\(${conjInTex(x)}\\) in the form \\(a + b\\sqrt{${x.b}}\\), where \\(a\\) and \\(b\\) are integers.`, steps, answer: ans({ boxes: [String(A), String(B), String(x.b)] }, disp, { type: 'template', kind: 'expr', pattern: '_ + _√_' }),
      solution: [`Multiply the top and the bottom by \\(${cj}\\)`, `Bottom: \\(${x.a}^{2} - ${x.s * x.s === 1 ? '' : x.s * x.s + ' \\times '}${x.b} = ${d}\\)`,
        `Top: \\((${abTex(x.p, x.q, x.b)})(${cj}) = ${abTex(n1, n2, x.b)}\\)`, `Divide by \\(${d}\\): \\(${disp}\\)`, `Answer: \\(${disp}\\)`] };
  },
};
export const fullProblems = { 'B21.fp-rationalise': fpRat };
