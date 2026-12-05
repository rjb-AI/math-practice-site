// B20 Algebraic fractions (Topic Map v5.1 B20). Contract §3.
// Calculator: no-calc, except B20.parallel-resistors (calc).
// This file also exports small exact polynomial helpers (one letter) used by B19, B21 and B22.
import { F, key, texQ, gcd, lcm, roundSf, exactKey, terminates, decStr } from '../core/num.js';
import { int, choose, pick } from '../core/rng.js';
import { numTex } from './A8.js';

// ------------------------------------------------------------------ exact polynomials in one letter
// A polynomial is an array of fractions, index = power: [c0, c1, c2, ...].
const Z = F(0);
export const P = {
  trim(a) { const b = a.slice(); while (b.length > 1 && b[b.length - 1].equals(0)) b.pop(); return b.length ? b : [Z]; },
  of(arr) { return P.trim(arr.map((c) => F(c))); },
  lin(p, q) { return P.of([q, p]); }, // p·x + q
  add(a, b) { const n = Math.max(a.length, b.length); const o = []; for (let i = 0; i < n; i++) o.push((a[i] || Z).add(b[i] || Z)); return P.trim(o); },
  sub(a, b) { return P.add(a, P.scale(b, -1)); },
  scale(a, k) { return P.trim(a.map((c) => c.mul(k))); },
  mul(a, b) { const o = Array(a.length + b.length - 1).fill(Z); a.forEach((x, i) => b.forEach((y, j) => { o[i + j] = o[i + j].add(x.mul(y)); })); return P.trim(o); },
  prod(list) { return list.reduce((s, f) => P.mul(s, f), [F(1)]); },
  at(a, x) { let s = Z; for (let i = a.length - 1; i >= 0; i--) s = s.mul(x).add(a[i]); return s; },
  isZero(a) { return a.length === 1 && a[0].equals(0); },
  deg(a) { return P.isZero(a) ? -1 : a.length - 1; },
  // exact division by (p x + q); throws if it does not divide
  divLin(a, p, q) {
    const n = a.length - 1; if (n < 1) throw new Error('divLin: degree');
    const out = Array(n).fill(Z); let rem = a.slice();
    for (let k = n; k >= 1; k--) { const c = rem[k].div(p); out[k - 1] = c; rem[k] = Z; rem[k - 1] = rem[k - 1].sub(c.mul(q)); }
    if (!rem[0].equals(0)) throw new Error('divLin: remainder');
    return P.trim(out);
  },
  // text: mode 'tex' (LaTeX) or 'math' (math.js); descending powers
  str(a, v = 'x', mode = 'tex') {
    const terms = [];
    for (let i = a.length - 1; i >= 0; i--) {
      const c = a[i]; if (c.equals(0)) continue;
      const neg = c.s < 0n; const m = c.abs();
      const vp = i === 0 ? '' : i === 1 ? v : mode === 'tex' ? `${v}^{${i}}` : `${v}^${i}`;
      let body;
      if (!vp) body = mode === 'tex' ? texQ(m) : key(m);
      else if (m.equals(1)) body = vp;
      else if (m.d === 1n) body = mode === 'tex' ? `${key(m)}${vp}` : `${key(m)}*${vp}`;
      else body = mode === 'tex' ? `${texQ(m)}${vp}` : `${key(m)}*${vp}`;
      terms.push({ neg, body });
    }
    if (!terms.length) return '0';
    return terms.map((t, i) => (i === 0 ? (t.neg ? '-' : '') + t.body : (t.neg ? ' - ' : ' + ') + t.body)).join('');
  },
  // integer content (gcd of numerators / lcm of denominators) with the sign of the leading coefficient
  content(a) {
    const nz = a.filter((c) => !c.equals(0)); if (!nz.length) return F(1);
    let g = 0, l = 1; for (const c of nz) { g = gcd(g, Number(c.n)); l = lcm(l, Number(c.d)); }
    const lead = a[a.length - 1]; return F(g, l).mul(lead.s < 0n ? -1 : 1);
  },
};
export const ptex = (a, v = 'x') => P.str(a, v, 'tex');
export const pmath = (a, v = 'x') => P.str(a, v, 'math');
// linear factor text p·x + q (p > 0)
export const linTex = (p, q, v = 'x') => ptex(P.lin(p, q), v);
// "(x − 3)" style LaTeX for a factor, "x" alone without brackets
const facTex = (f, v, alone) => { const t = linTex(f[0], f[1], v); return f[1] === 0 || alone ? t : `(${t})`; };
const facMath = (f, v) => { const t = pmath(P.lin(f[0], f[1]), v); return f[1] === 0 ? t : `(${t})`; };
// sign-aware joining: "a + b" / "a − b" for a LaTeX term that may start with "-"
export const joinTex = (a, b) => (b.startsWith('-') ? `${a} - ${b.slice(1)}` : `${a} + ${b}`);

// ------------------------------------------------------------------ factored rational expressions
// {K: Fraction, top: [[p,q],...], bot: [[p,q],...]}: K · Π(p x + q) / Π(p x + q), factors primitive with p > 0.
function normFac(p, q) { const g = gcd(p, q); let s = 1; p /= g; q /= g; if (p < 0) { p = -p; q = -q; s = -1; } return { f: [p, q], k: g * s }; }
// an operand {kt, top, kb, bot} (integers, factors [p,q] any) → normalised rational
export function rat(o) {
  let K = F(o.kt, o.kb); const top = [], bot = [];
  for (const [p, q] of o.top) { const n = normFac(p, q); K = K.mul(n.k); top.push(n.f); }
  for (const [p, q] of o.bot) { const n = normFac(p, q); K = K.div(n.k); bot.push(n.f); }
  return cancel({ K, top, bot }).r;
}
const fEq = (a, b) => a[0] === b[0] && a[1] === b[1];
const fCmp = (a, b) => (a[1] === 0 ? -1 : b[1] === 0 ? 1 : a[0] - b[0] || a[1] - b[1]);
export function cancel(r) {
  const top = r.top.slice(), bot = []; const gone = [];
  for (const f of r.bot) { const i = top.findIndex((g) => fEq(g, f)); if (i >= 0) { top.splice(i, 1); gone.push(f); } else bot.push(f); }
  return { r: { K: r.K, top: top.sort(fCmp), bot: bot.sort(fCmp) }, gone };
}
export const rmul = (a, b) => ({ K: a.K.mul(b.K), top: [...a.top, ...b.top], bot: [...a.bot, ...b.bot] });
export const rinv = (a) => ({ K: a.K.inverse(), top: a.bot, bot: a.top });
// group repeated factors: [[f, n], ...]
function groups(fs) { const out = []; for (const f of fs) { const g = out.find((x) => fEq(x[0], f)); if (g) g[1]++; else out.push([f, 1]); } return out; }
function prodTex(c, fs, v) { // c integer (as Fraction), factors → "3x(x + 1)^{2}"
  const gs = groups(fs);
  const body = gs.map(([f, n]) => (n === 1 ? facTex(f, v, gs.length === 1 && c.equals(1)) : `${f[1] === 0 ? linTex(f[0], f[1], v) : `(${linTex(f[0], f[1], v)})`}^{${n}}`)).join('');
  if (!gs.length) return texQ(c);
  if (c.equals(1)) return body; if (c.equals(-1)) return '-' + body;
  return texQ(c) + body;
}
function prodMath(c, fs, v) {
  const gs = groups(fs);
  const parts = gs.map(([f, n]) => (n === 1 ? facMath(f, v) : `${facMath(f, v)}^${n}`));
  if (!c.equals(1) || !parts.length) parts.unshift(key(c));
  return parts.join('*');
}
// final text of a rational in simplest form: top expanded (with K's numerator), bottom factored (with K's denominator)
export function ratOut(r, v = 'x') {
  const a = F(r.K.n * (r.K.s < 0n ? -1n : 1n)), b = F(r.K.d);
  const N = P.scale(P.prod(r.top.map((f) => P.lin(f[0], f[1]))), a);
  return ratOutPoly(N, b, r.bot, v);
}
// N integer polynomial, b positive integer, bottom factors
export function ratOutPoly(N, b, bot, v = 'x') {
  const nt = ptex(N, v), nm = pmath(N, v);
  if (!bot.length && b.equals(1)) return { value: nm, display: nt };
  const dt = prodTex(b, bot, v), dm = prodMath(b, bot, v);
  const terms = N.filter((c) => !c.equals(0)).length;
  const numM = terms > 1 ? `(${nm})` : nm;
  const denM = /[*^]/.test(dm) || bot.length > 1 ? `(${dm})` : dm;
  return { value: `${numM}/${denM}`, display: `\\frac{${nt}}{${dt}}` };
}
// LaTeX of an operand as shown in a question: top and bottom expanded
export function opTex(o, v = 'x') {
  const top = P.scale(P.prod(o.top.map(([p, q]) => P.lin(p, q))), o.kt);
  const bot = P.scale(P.prod(o.bot.map(([p, q]) => P.lin(p, q))), o.kb);
  if (P.deg(bot) === 0 && bot[0].equals(1)) return ptex(top, v);
  return `\\frac{${ptex(top, v)}}{${ptex(bot, v)}}`;
}
// LaTeX of an operand factorised: \frac{3(x + 2)}{x(x - 1)}
function facConsts(o) {
  let kt = F(o.kt), kb = F(o.kb); const top = [], bot = [];
  for (const [p, q] of o.top) { const n = normFac(p, q); kt = kt.mul(n.k); top.push(n.f); }
  for (const [p, q] of o.bot) { const n = normFac(p, q); kb = kb.mul(n.k); bot.push(n.f); }
  if (kb.s < 0n) { kt = kt.neg(); kb = kb.neg(); }
  return { kt, kb, top, bot };
}
function opFacTex(o, v = 'x') {
  const c = facConsts(o);
  const t = prodTex(c.kt, c.top, v), b = prodTex(c.kb, c.bot, v);
  return c.bot.length === 0 && c.kb.equals(1) ? t : `\\frac{${t}}{${b}}`;
}
const goneTex = (gone, v) => groups(gone).map(([f, n]) => (n === 1 ? facTex(f, v, true) : `${facTex(f, v, false)}^{${n}}`)).join(', ');
const ans = (value, display, params) => (params ? { value, display, params } : { value, display });
const fin = (lines, display) => [...lines, `Answer: \\(${display}\\)`];
const nz = (r, lo, hi) => pick(r, () => int(r, lo, hi), (x) => x !== 0);
const V = 'x';

// ------------------------------------------------------------------ B20.simplify
const opsInputs = 'operand = {kt: int, top: [p,q][], kb: int, bot: [p,q][]} meaning kt·Π(p·x + q) ÷ (kb·Π(p·x + q)), shown expanded';
const gSimplify = {
  version: 1,
  inputs: `{o: operand}; ${opsInputs}`,
  draw(L, r) {
    if (L === 1) {
      if (int(r, 0, 3) === 0) return { o: pick(r, () => ({ kt: int(r, 2, 12), top: Array(int(r, 1, 2)).fill([1, 0]), kb: int(r, 2, 12), bot: [] }), (o) => gcd(o.kt, o.kb) > 1 && o.kt % o.kb !== 0) };
      return { o: pick(r, () => { const g = int(r, 2, 6), a = int(r, 1, 6), b = nz(r, -9, 9), d = int(r, 1, 5); return { kt: g, top: [[a, b]], kb: g * d, bot: [] }; }, (o) => gcd(gcd(o.top[0][0], o.top[0][1]), o.kb / o.kt) === 1) };
    }
    if (L === 2) {
      const t = int(r, 0, 2);
      if (t === 0) return { o: pick(r, () => ({ kt: int(r, 2, 12), top: Array(int(r, 1, 3)).fill([1, 0]), kb: int(r, 2, 12), bot: Array(int(r, 1, 2)).fill([1, 0]) }), (o) => gcd(o.kt, o.kb) > 1 && o.top.length !== o.bot.length) };
      return { o: pick(r, () => ({ kt: 1, top: [[1, 0], [int(r, 1, 9), nz(r, -9, 9)]], kb: int(r, 1, 6), bot: [[1, 0]] }), (o) => o.kb > 1 || o.top[1][0] > 1) };
    }
    const fac = (a1) => [a1 ? choose(r, [1, 1, 2, 3]) : 1, nz(r, -7, 7)];
    return { o: pick(r, () => {
      const c = fac(false), u = fac(L === 4), w = fac(L === 4);
      const kt = choose(r, [1, 1, 1, 2, 3]), kb = choose(r, [1, 1, 1, 2]);
      const lin = int(r, 0, 3) === 0; // bottom is just the common factor
      const flip = L === 4 && int(r, 0, 1) === 1; // top written (q − x): a factor of −1
      const cc = flip ? [-c[0], -c[1]] : c;
      return { kt, top: [cc, u], kb, bot: lin ? [c] : [c, w] };
    }, (o) => !(o.bot.length === 2 && fEq(normFac(...o.top[1]).f, normFac(...o.bot[1]).f)) && rat(o).top.length + rat(o).bot.length >= 1) };
  },
  build(L, x) {
    const o = x.o; const raw = { K: F(o.kt, o.kb), top: [], bot: [] };
    let K = F(o.kt, o.kb);
    for (const [p, q] of o.top) { const n = normFac(p, q); K = K.mul(n.k); raw.top.push(n.f); }
    for (const [p, q] of o.bot) { const n = normFac(p, q); K = K.div(n.k); raw.bot.push(n.f); }
    raw.K = K;
    const { r: R, gone } = cancel(raw);
    const out = ratOut(R, V);
    const lines = [`Factorise the top and the bottom: \\(${opFacTex(o, V)}\\)`];
    const c = facConsts(o); const g = gcd(Number(c.kt.n), Number(c.kb.n));
    if (gone.length) lines.push(`Cancel the common factor${gone.length > 1 ? 's' : ''} \\(${goneTex(gone, V)}\\)${g > 1 ? ` and divide top and bottom by \\(${g}\\)` : ''}`);
    else if (g > 1) lines.push(`Divide the top and the bottom by \\(${g}\\)`);
    return { prompt: `Simplify \\(${opTex(o, V)}\\) fully.`, answer: ans(out.value, out.display), solution: fin(lines, out.display) };
  },
};

// ------------------------------------------------------------------ B20.mult-div
const gMultDiv = {
  version: 1,
  inputs: `{a: operand, b: operand, op: "*"|"/"}; value = a × b or a ÷ b, simplified; ${opsInputs}`,
  draw(L, r) {
    const op = choose(r, ['*', '/']);
    const simplest = (o) => { const c = facConsts(o); return gcd(Number(c.kt.n), Number(c.kb.n)) === 1 && cancel({ K: F(1), top: c.top, bot: c.bot }).gone.length === 0 && !(c.kt.abs().equals(1) && c.kb.equals(1) && !c.top.length && !c.bot.length); };
    const ok = (x) => { const R = value(x); return R.top.length + R.bot.length >= 1 && simplest(x.a) && simplest(x.b); };
    if (L === 1) return pick(r, () => ({ op, a: { kt: int(r, 1, 9), top: int(r, 0, 2) ? [[1, 0]] : [[1, nz(r, -6, 6)]], kb: int(r, 2, 9), bot: [] },
      b: { kt: int(r, 1, 9), top: int(r, 0, 2) ? [] : [[1, 0]], kb: int(r, 2, 9), bot: [] } }), (x) => ok(x) && gcd(x.a.kt * x.b.kt, x.a.kb * x.b.kb) > 1);
    if (L === 2) {
      const xs = (n) => Array(n).fill([1, 0]);
      return pick(r, () => ({ op, a: { kt: int(r, 1, 9), top: xs(int(r, 0, 2)), kb: int(r, 1, 6), bot: xs(int(r, 0, 2)) }, b: { kt: int(r, 1, 9), top: xs(int(r, 0, 3)), kb: int(r, 1, 6), bot: xs(int(r, 0, 2)) } }),
        (x) => ok(x) && (x.a.bot.length + x.b.bot.length > 0) && x.a.top.length + x.a.bot.length > 0 && x.b.top.length + x.b.bot.length > 0 && !(x.a.top.length && x.a.bot.length) && !(x.b.top.length && x.b.bot.length));
    }
    const fac = () => [L === 4 ? choose(r, [1, 1, 2, 3]) : 1, nz(r, -6, 6)];
    return pick(r, () => {
      const f1 = fac(), f2 = fac(), f3 = fac(), f4 = fac();
      const a = { kt: L === 4 ? choose(r, [1, 2, 3]) : 1, top: [f1, f2], kb: 1, bot: [f3] };
      let b = { kt: 1, top: [f3], kb: L === 4 ? choose(r, [1, 2, 4]) : 1, bot: int(r, 0, 1) ? [f1, f4] : [f1] };
      if (op === '/') b = { kt: b.kb, top: b.bot, kb: b.kt, bot: b.top }; // shown as the flip of the multiplier
      return { op, a, b };
    }, (x) => { const all = [...x.a.top, ...x.a.bot, ...x.b.top, ...x.b.bot].map((f) => normFac(...f).f); const R = value(x);
      return ok(x) && new Set(all.map(String)).size >= 3 && R.top.length + R.bot.length <= 3; });
  },
  build(L, x) {
    const R = value(x); const out = ratOut(R, V);
    const A = opTex(x.a, V), B = opTex(x.b, V);
    const flipped = { kt: x.b.kb, top: x.b.bot, kb: x.b.kt, bot: x.b.top };
    const m = x.op === '*' ? x.b : flipped;
    const lines = [];
    if (x.op === '/') lines.push(`Dividing: multiply by the flip, \\(${A} \\times ${opTex(flipped, V)}\\)`);
    lines.push(`${x.op === '/' ? 'Factorise' : 'Factorise everything'}: \\(${opFacTex(x.a, V)} \\times ${opFacTex(m, V)}\\)`);
    const raw = rmul(ratRaw(x.a), ratRaw(m)); const { gone } = cancel(raw);
    lines.push(gone.length ? `Cancel the common factor${gone.length > 1 ? 's' : ''} \\(${goneTex(gone, V)}\\) and multiply what is left` : 'Multiply the tops and the bottoms, then cancel any common number');
    return { prompt: `Simplify \\(${A} ${x.op === '*' ? '\\times' : '\\div'} ${B}\\) fully.`, answer: ans(out.value, out.display), solution: fin(lines, out.display) };
  },
};
function ratRaw(o) {
  let K = F(o.kt, o.kb); const top = [], bot = [];
  for (const [p, q] of o.top) { const n = normFac(p, q); K = K.mul(n.k); top.push(n.f); }
  for (const [p, q] of o.bot) { const n = normFac(p, q); K = K.div(n.k); bot.push(n.f); }
  return { K, top, bot };
}
function value(x) { const a = ratRaw(x.a), b = ratRaw(x.b); return cancel(rmul(a, x.op === '*' ? b : rinv(b))).r; }

// ------------------------------------------------------------------ B20.add-sub
// sum of operands with ops → {N: integer poly, b: Fraction (positive int), bot: factors, steps info}
export function addRats(ops, signs) {
  const raws = ops.map(ratRaw);
  // lowest common bottom: each factor to its highest power, times lcm of the number parts
  const lcd = [];
  for (const R of raws) for (const [f, n] of groups(R.bot)) { const g = lcd.find((y) => fEq(y[0], f)); if (g) g[1] = Math.max(g[1], n); else lcd.push([f, n]); }
  const D = lcd.flatMap(([f, n]) => Array(n).fill(f));
  let N = [Z]; const tops = [];
  raws.forEach((R, i) => {
    const miss = D.slice(); for (const f of R.bot) miss.splice(miss.findIndex((g) => fEq(g, f)), 1);
    const t = P.scale(P.mul(P.prod(R.top.map((f) => P.lin(f[0], f[1]))), P.prod(miss.map((f) => P.lin(f[0], f[1])))), R.K.mul(signs[i]));
    tops.push({ miss, t }); N = P.add(N, t);
  });
  // cancel factors of the bottom that divide the top
  const bot = D.slice(); const gone = [];
  if (!P.isZero(N)) for (let i = 0; i < bot.length;) { const f = bot[i]; if (P.deg(N) >= 1 && P.at(N, F(-f[1], f[0])).equals(0)) { N = P.divLin(N, F(f[0]), F(f[1])); gone.push(f); bot.splice(i, 1); } else i++; }
  // pull out the content: N = c·prim
  const c = P.content(N); const prim = P.scale(N, c.inverse());
  const k = c; const a = F(k.n * (k.s < 0n ? -1n : 1n)), b = F(k.d);
  return { Nfull: N, num: P.scale(prim, a), b, bot: bot.sort(fCmp), D, tops, gone };
}
const gAddSub = {
  version: 1,
  inputs: `{terms: operand[], ops: ("+"|"-")[]}; value = terms[0] ops[0] terms[1] …, as one simplified fraction; ${opsInputs}`,
  draw(L, r) {
    const op = () => choose(r, ['+', '-']);
    const simplest = (o) => { const c = facConsts(o); return gcd(Number(c.kt.n), Number(c.kb.n)) === 1; };
    const ok = (x) => x.terms.every(simplest) && (() => { const s = addRats(x.terms, [1, ...x.ops.map((o) => (o === '+' ? 1 : -1))]); return !P.isZero(s.num) && (s.bot.length > 0 || !s.b.equals(1)); })();
    if (L === 1) return pick(r, () => { const m = int(r, 2, 7), n = int(r, 2, 7);
      const t = () => (int(r, 0, 2) ? { kt: 1, top: [[int(r, 1, 5), nz(r, -6, 6)]], kb: 0, bot: [] } : { kt: int(r, 1, 5), top: [[1, 0]], kb: 0, bot: [] });
      const a = t(), b = t(); a.kb = m; b.kb = n; return { terms: [a, b], ops: [op()] }; },
      (x) => x.terms[0].kb !== x.terms[1].kb && x.terms.every((t) => gcd(gcd(t.kt * t.top[0][0], t.kt * t.top[0][1]), t.kb) === 1) && ok(x));
    if (L === 2) return pick(r, () => {
      const k = int(r, 0, 3);
      if (k === 0) return { terms: [{ kt: int(r, 1, 9), top: [], kb: 1, bot: [[1, 0]] }, { kt: int(r, 1, 9), top: [], kb: 1, bot: [] }], ops: [op()] };
      const pw = () => Array(int(r, 1, 2)).fill([1, 0]);
      return { terms: [{ kt: int(r, 1, 9), top: [], kb: int(r, 1, 5), bot: pw() }, { kt: int(r, 1, 9), top: [], kb: int(r, 1, 5), bot: pw() }], ops: [op()] };
    }, (x) => ok(x) && !(x.terms[0].kb === x.terms[1].kb && x.terms[0].bot.length === x.terms[1].bot.length));
    if (L === 3) return pick(r, () => {
      const p = nz(r, -6, 6), q = nz(r, -6, 6); const k = int(r, 0, 3);
      if (k === 0) return { terms: [{ kt: 1, top: [[1, 0]], kb: 1, bot: [[1, p]] }, { kt: int(r, 1, 6), top: [], kb: 1, bot: [[1, q]] }], ops: [op()] };
      if (k === 1) return { terms: [{ kt: int(r, 1, 6), top: [], kb: 1, bot: [[1, p]] }, { kt: int(r, 1, 6), top: [], kb: 1, bot: [[1, p], [1, q]] }], ops: [op()] };
      return { terms: [{ kt: int(r, 1, 6), top: [], kb: 1, bot: [[1, p]] }, { kt: int(r, 1, 6), top: [], kb: 1, bot: [[1, q]] }], ops: [op()] };
    }, (x) => ok(x) && x.terms.every((t) => t.bot.length !== 2 || t.bot[0][1] !== t.bot[1][1]) && (x.terms[0].bot[0][1] !== x.terms[1].bot[0][1] || x.terms[1].bot.length === 2));
    // L4: a quadratic bottom; about half the seeds cancel at the end
    return pick(r, () => {
      const p = nz(r, -6, 6), q = nz(r, -6, 6), a = nz(r, -6, 6); const o = op(); const s = o === '+' ? 1 : -1;
      const want = int(r, 0, 1) === 1;
      const c = want ? -s * (a - p) * (q - p) : nz(r, -12, 12);
      const o2 = c < 0 ? (o === '+' ? '-' : '+') : o; // keep the shown top positive: −c with the other sign
      return { terms: [{ kt: 1, top: [[1, a]], kb: 1, bot: [[1, p]] }, { kt: Math.abs(c), top: [], kb: 1, bot: [[1, p], [1, q]] }], ops: [o2] };
    }, (x) => { const t = x.terms; return t[1].kt !== 0 && t[0].top[0][1] !== t[0].bot[0][1] && t[1].bot[0][1] !== t[1].bot[1][1] && ok(x); });
  },
  build(L, x) {
    const signs = [1, ...x.ops.map((o) => (o === '+' ? 1 : -1))];
    const s = addRats(x.terms, signs);
    const out = ratOutPoly(s.num, s.b, s.bot, V);
    const shown = x.terms.map((t) => opTex(t, V)).reduce((acc, t, i) => (i ? `${acc} ${x.ops[i - 1]} ${t}` : t), '');
    const Dt = s.D.length ? prodTex(F(lcmAll(x.terms)), s.D, V) : String(lcmAll(x.terms));
    const lines = [];
    lines.push(`Common bottom: \\(${Dt}\\)`);
    const parts = x.terms.map((t, i) => { const R = ratRaw(t);
      const top = P.mul(P.prod(R.top.map((f) => P.lin(f[0], f[1]))), P.prod(s.tops[i].miss.map((f) => P.lin(f[0], f[1]))));
      const k = F(lcmAll(x.terms)).mul(R.K); return { tex: P.isZero(top) ? '0' : ptex(P.scale(top, k), V), k }; });
    const topsTex = parts.map((p, i) => (i ? ` ${x.ops[i - 1]} ${/^[^-]*[+-]/.test(p.tex.slice(1)) || p.tex.startsWith('-') ? `(${p.tex})` : p.tex}` : p.tex)).join('');
    const fullN = P.scale(s.Nfull, F(lcmAll(x.terms)));
    const gonePoly = P.prod(s.gone.map((f) => P.lin(f[0], f[1])));
    const Nbefore = P.mul(fullN, gonePoly);
    lines.push(`Write each top over it and combine: \\(\\frac{${topsTex}}{${Dt}}\\)`);
    lines.push(`Simplify the top: \\(\\frac{${ptex(Nbefore, V)}}{${Dt}}\\)`);
    if (s.gone.length) lines.push(`The top factorises: \\(${ptex(Nbefore, V)} = ${s.gone.map((f) => facTex(f, V, false)).join('')}${P.deg(fullN) >= 1 && fullN.filter((c) => !c.equals(0)).length > 1 ? `(${ptex(fullN, V)})` : `\\times ${ptex(fullN, V)}`}\\), so cancel \\(${goneTex(s.gone, V)}\\)`);
    return { prompt: `Write \\(${shown}\\) as a single fraction in its simplest form.`, answer: ans(out.value, out.display), solution: fin(lines, out.display) };
  },
};
function lcmAll(terms) { return terms.reduce((l, t) => lcm(l, Math.abs(ratRaw(t).K.d === 1n ? 1 : Number(ratRaw(t).K.d))), 1); }

// ------------------------------------------------------------------ B20.solve
const rootsOf = (a, b, c) => { // a x² + b x + c = 0 with rational roots, else null
  const A = F(a), B = F(b), C = F(c); const disc = B.mul(B).sub(A.mul(C).mul(4));
  if (disc.s < 0n) return null; const n = disc.n, d = disc.d; const sn = isq(n), sd = isq(d);
  if (sn === null || sd === null) return null; const s = F(sn, sd);
  return [B.neg().sub(s).div(A.mul(2)), B.neg().add(s).div(A.mul(2))];
};
function isq(n) { if (n < 0n) return null; let x = BigInt(Math.floor(Math.sqrt(Number(n)))); while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++; return x * x === n ? x : null; }
const fracTex = (top, bot) => `\\frac{${top}}{${bot}}`;
const termFrac = (k, botTex) => fracTex(String(Math.abs(k)), botTex);
const solInputs = '{form: "num", t: [{a, b, m}, {a, b, m}], op: "+"|"-", k} ((a0·x + b0)/m0 op (a1·x + b1)/m1 = k) | {form: "letter", a, b, c, k} (a/x + b/(c·x) = k) | {form: "recip", a, b} (a/x = x − b) | {form: "two", A, B, C, p, q} (A/(x − p) + B/(x − q) = C) | {form: "false", B, C, p, q} (x/(x − p) + B/(x − q) = C/((x − p)(x − q)))';
export function solveRoots(x) { // all roots of the cleared equation, before rejecting
  if (x.form === 'num') { const [u, w] = x.t; const sg = x.op === '+' ? 1 : -1;
    return [F(x.k * u.m * w.m - w.m * u.b - sg * u.m * w.b, w.m * u.a + sg * u.m * w.a)]; }
  if (x.form === 'letter') return [F(x.a * x.c + x.b, x.c * x.k)];
  if (x.form === 'recip') return rootsOf(1, -x.b, -x.a);
  if (x.form === 'two') return rootsOf(x.C, -x.C * (x.p + x.q) - x.A - x.B, x.C * x.p * x.q + x.A * x.q + x.B * x.p);
  return rootsOf(1, x.B - x.q, -x.B * x.p - x.C);
}
const badOf = (x) => (x.form === 'two' || x.form === 'false' ? [x.p, x.q] : x.form === 'num' ? [] : [0]);
export function solveValid(x) {
  const rs = solveRoots(x); const bad = badOf(x).map((v) => F(v));
  const out = []; for (const v of rs) if (!bad.some((b) => b.equals(v)) && !out.some((o) => o.equals(v))) out.push(v);
  return out;
}
export function solvePrompt(x) {
  const lin = (p) => linTex(1, -p);
  if (x.form === 'num') { const [u, w] = x.t; return `${fracTex(linTex(u.a, u.b), u.m)} ${x.op} ${fracTex(linTex(w.a, w.b), w.m)} = ${x.k}`; }
  if (x.form === 'letter') return `${fracTex(x.a, 'x')} ${x.b < 0 ? '-' : '+'} ${fracTex(Math.abs(x.b), `${x.c}x`)} = ${x.k}`;
  if (x.form === 'recip') return `${fracTex(x.a, 'x')} = ${x.b === 0 ? 'x' : linTex(1, -x.b)}`;
  if (x.form === 'two') return `${x.A < 0 ? '-' : ''}${termFrac(x.A, lin(x.p))} ${x.B < 0 ? '-' : '+'} ${termFrac(x.B, lin(x.q))} = ${x.C}`;
  return `${fracTex('x', lin(x.p))} ${x.B < 0 ? '-' : '+'} ${termFrac(x.B, lin(x.q))} = ${fracTex(x.C, `(${lin(x.p)})(${lin(x.q)})`)}`;
}
const xList = (vs) => vs.map((v) => `x = ${texQ(v)}`).join('\\text{ or }');
function solveLines(x) {
  const lin = (p) => linTex(1, -p); const lines = [];
  if (x.form === 'num') {
    const [u, w] = x.t; const M = u.m * w.m; const sg = x.op === '+' ? 1 : -1;
    const lhs = P.add(P.scale(P.lin(u.a, u.b), w.m), P.scale(P.lin(w.a, w.b), sg * u.m));
    lines.push(`Multiply every term by \\(${M}\\): \\(${w.m}(${linTex(u.a, u.b)}) ${x.op} ${u.m}(${linTex(w.a, w.b)}) = ${x.k * M}\\)`);
    lines.push(`Expand and collect: \\(${ptex(lhs)} = ${x.k * M}\\)`);
  } else if (x.form === 'letter') {
    lines.push(`Multiply every term by \\(${x.c}x\\): \\(${x.a * x.c} ${x.b < 0 ? '-' : '+'} ${Math.abs(x.b)} = ${x.k * x.c}x\\)`);
    lines.push(`So \\(${x.k * x.c}x = ${x.a * x.c + x.b}\\)`);
  } else if (x.form === 'recip') {
    lines.push(`Multiply both sides by \\(x\\): \\(${x.a} = ${ptex(P.of([0, -x.b, 1]))}\\)`);
    lines.push(`Rearrange: \\(${ptex(P.of([-x.a, -x.b, 1]))} = 0\\)`);
  } else if (x.form === 'two') {
    const q2 = P.of([x.C * x.p * x.q + x.A * x.q + x.B * x.p, -x.C * (x.p + x.q) - x.A - x.B, x.C]);
    lines.push(`Multiply every term by \\((${lin(x.p)})(${lin(x.q)})\\): \\(${x.A}(${lin(x.q)}) ${x.B < 0 ? '-' : '+'} ${Math.abs(x.B)}(${lin(x.p)}) = ${x.C === 1 ? '' : x.C}(${lin(x.p)})(${lin(x.q)})\\)`);
    lines.push(`Expand and collect on one side: \\(${ptex(q2)} = 0\\)`);
  } else {
    const q2 = P.of([-x.B * x.p - x.C, x.B - x.q, 1]);
    lines.push(`Multiply every term by \\((${lin(x.p)})(${lin(x.q)})\\): \\(x(${lin(x.q)}) ${x.B < 0 ? '-' : '+'} ${Math.abs(x.B)}(${lin(x.p)}) = ${x.C}\\)`);
    lines.push(`Expand and collect on one side: \\(${ptex(q2)} = 0\\)`);
  }
  const rs = solveRoots(x); const ok = solveValid(x); const bad = badOf(x).map((v) => F(v));
  if (rs.length === 2 && !rs[0].equals(rs[1])) lines.push(`Solve: \\(${xList(rs)}\\)`); else if (x.form === 'num' || x.form === 'letter') lines.push(`Divide: \\(x = ${texQ(rs[0])}\\)`);
  const rej = rs.filter((v) => bad.some((b) => b.equals(v)));
  if (rej.length) lines.push(`\\(x = ${texQ(rej[0])}\\) makes a bottom zero, so reject it`);
  else if (bad.length) lines.push(`No root makes a bottom zero, so ${ok.length > 1 ? 'both roots stand' : 'the root stands'}`);
  return { lines, ok };
}
const gSolve = {
  version: 1,
  inputs: solInputs,
  draw(L, r) {
    const good = (x) => { const rs = solveRoots(x); if (!rs) return false; const ok = solveValid(x); return ok.length >= 1 && ok.every((v) => v.abs().compare(30) <= 0); };
    if (L === 1) return pick(r, () => ({ form: 'num', t: [{ a: int(r, 1, 4), b: nz(r, -6, 6), m: int(r, 2, 6) }, { a: int(r, 1, 4), b: nz(r, -6, 6), m: int(r, 2, 6) }], op: choose(r, ['+', '+', '-']), k: int(r, 1, 6) }),
      (x) => x.t[0].m !== x.t[1].m && x.t.every((u) => gcd(gcd(u.a, u.b), u.m) === 1) && x.t[1].m * x.t[0].a + (x.op === '+' ? 1 : -1) * x.t[0].m * x.t[1].a !== 0 && good(x) && solveValid(x)[0].d === 1n);
    if (L === 2) {
      if (int(r, 0, 1)) return pick(r, () => ({ form: 'letter', a: int(r, 1, 9), b: nz(r, -9, 9), c: int(r, 2, 5), k: int(r, 1, 6) }), (x) => x.a * x.c + x.b !== 0 && good(x));
      return pick(r, () => { const r1 = nz(r, -6, 8), r2 = nz(r, -6, 8); return { form: 'recip', a: -r1 * r2, b: r1 + r2 }; }, (x) => x.a !== 0 && good(x) && solveRoots(x)[0].compare(solveRoots(x)[1]) !== 0);
    }
    const two = () => pick(r, () => {
      const C = choose(r, [1, 1, 2, 2, 3]), p = nz(r, -5, 5), q = pick(r, () => nz(r, -5, 5), (v) => v !== p), r1 = nz(r, -6, 6);
      const r2 = C > 1 && int(r, 0, 1) ? F(nz(r, -12, 12), C) : F(nz(r, -6, 6));
      const S = F(C).mul(F(r1).add(r2).sub(p + q));
      const A = F(C).mul(F(p * q).sub(r2.mul(r1))).add(S.mul(p)).div(p - q);
      const B = S.sub(A);
      return { form: 'two', A: Number(A.n) * (A.s < 0n ? -1 : 1), B: Number(B.n) * (B.s < 0n ? -1 : 1), C, p, q, _i: A.d === 1n && B.d === 1n };
    }, (x) => x._i && x.p !== x.q && x.A !== 0 && x.B !== 0 && Math.abs(x.A) <= 12 && Math.abs(x.B) <= 12 && good(x) && solveValid(x).length === 2);
    const strip = (x) => { const { _i, ...y } = x; void _i; return y; };
    if (L === 3) return strip(two());
    if (int(r, 0, 1)) return strip(two());
    return pick(r, () => { const p = nz(r, -5, 5), q = nz(r, -5, 5), rr = nz(r, -6, 6); const B = q - p - rr; return { form: 'false', B, C: -B * p - p * rr, p, q }; },
      (x) => x.p !== x.q && x.B !== 0 && x.C !== 0 && good(x) && solveValid(x).length === 1);
  },
  build(L, x) {
    const { lines, ok } = solveLines(x);
    const disp = xList(ok);
    return { prompt: `Solve \\(${solvePrompt(x)}\\).`, answer: ans(ok.map(key), disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B20.parallel-resistors (calc)
const E = [10, 15, 22, 33, 47, 68, 100, 120, 150, 180, 220, 270, 330, 390, 470, 560, 680, 820, 1000, 1200, 1500, 2200, 3300, 4700];
const par = (rs) => rs.reduce((s, v) => s.add(F(1, v)), Z).inverse();
const om = (v) => `${v}\\,\\Omega`;
const gParallel = {
  version: 1,
  inputs: '{kind: "two", r: [R1, R2]} (R1 ∥ R2) | {kind: "find", R: int, r1: int} (total R with R1 known: find R2 = R·R1/(R1 − R)) | {kind: "three", r: [R1, R2, R3]} (all in parallel) | {kind: "sp", r: [R1, R2, R3]} (R1 in series with R2 ∥ R3) | {kind: "ps", r: [R1, R2, R3]} ((R1 + R2) in series, all ∥ R3); ints in Ω; answer to 3 sf',
  draw(L, r) {
    if (L === 1) return pick(r, () => ({ kind: 'two', r: [int(r, 2, 60), int(r, 2, 60)] }), (x) => (x.r[0] * x.r[1]) % (x.r[0] + x.r[1]) === 0 && x.r[0] !== x.r[1]);
    if (L === 2) return pick(r, () => ({ kind: 'two', r: [choose(r, E), choose(r, E)] }), (x) => x.r[0] !== x.r[1] && Math.max(...x.r) / Math.min(...x.r) <= 10);
    if (L === 3) {
      if (int(r, 0, 1)) return pick(r, () => ({ kind: 'two', r: [int(r, 11, 999), int(r, 11, 999)] }), (x) => x.r[0] !== x.r[1]);
      return pick(r, () => ({ kind: 'find', R: int(r, 5, 400), r1: choose(r, E) }), (x) => x.r1 > x.R * 1.2);
    }
    const kind = choose(r, ['three', 'sp', 'ps']);
    return pick(r, () => ({ kind, r: [choose(r, E), choose(r, E), choose(r, E)] }), (x) => new Set(x.r).size >= 2 && Math.max(...x.r) / Math.min(...x.r) <= 20);
  },
  build(L, x) {
    let v, prompt; const lines = [];
    if (x.kind === 'two') {
      const [a, b] = x.r; v = par(x.r);
      prompt = `Resistors of \\(${om(a)}\\) and \\(${om(b)}\\) are connected in parallel. Work out the total resistance \\(R\\), in Ω, to 3 significant figures.`;
      lines.push(`\\(R = \\frac{R_1 R_2}{R_1 + R_2} = \\frac{${a} \\times ${b}}{${a} + ${b}}\\)`, `\\(= \\frac{${numTex(a * b)}}{${numTex(a + b)}} = ${num3(v)}\\)`);
    } else if (x.kind === 'find') {
      v = F(x.R * x.r1, x.r1 - x.R);
      prompt = `A \\(${om(x.r1)}\\) resistor is connected in parallel with an unknown resistor \\(R_2\\). The total resistance is \\(${om(x.R)}\\). Work out \\(R_2\\), in Ω, to 3 significant figures.`;
      lines.push(`\\(\\frac{1}{R_2} = \\frac{1}{${x.R}} - \\frac{1}{${x.r1}} = \\frac{${x.r1} - ${x.R}}{${numTex(x.R * x.r1)}}\\)`, `Flip it: \\(R_2 = \\frac{${numTex(x.R * x.r1)}}{${x.r1 - x.R}} = ${num3(v)}\\)`);
    } else if (x.kind === 'three') {
      v = par(x.r); const s = x.r.reduce((t, w) => t.add(F(1, w)), Z);
      prompt = `Resistors of \\(${om(x.r[0])}\\), \\(${om(x.r[1])}\\) and \\(${om(x.r[2])}\\) are all connected in parallel. Work out the total resistance, in Ω, to 3 significant figures.`;
      lines.push(`\\(\\frac{1}{R} = \\frac{1}{${x.r[0]}} + \\frac{1}{${x.r[1]}} + \\frac{1}{${x.r[2]}} = ${texQ(s)}\\)`, `Flip it: \\(R = ${texQ(v)} = ${num3(v)}\\)`);
    } else if (x.kind === 'sp') {
      const p = par([x.r[1], x.r[2]]); v = p.add(x.r[0]);
      prompt = `A \\(${om(x.r[0])}\\) resistor is connected in series with a parallel pair of \\(${om(x.r[1])}\\) and \\(${om(x.r[2])}\\). Work out the total resistance, in Ω, to 3 significant figures.`;
      lines.push(`Parallel pair: \\(\\frac{${x.r[1]} \\times ${x.r[2]}}{${x.r[1]} + ${x.r[2]}} = ${texQ(p)}\\)`, `Add the series resistor: \\(${texQ(p)} + ${x.r[0]} = ${texQ(v)} = ${num3(v)}\\)`);
    } else {
      const s = x.r[0] + x.r[1]; v = par([s, x.r[2]]);
      prompt = `Resistors of \\(${om(x.r[0])}\\) and \\(${om(x.r[1])}\\) are connected in series, and this pair is connected in parallel with a \\(${om(x.r[2])}\\) resistor. Work out the total resistance, in Ω, to 3 significant figures.`;
      lines.push(`Series pair: \\(${x.r[0]} + ${x.r[1]} = ${s}\\)`, `In parallel with \\(${x.r[2]}\\): \\(\\frac{${s} \\times ${x.r[2]}}{${s} + ${x.r[2]}} = ${texQ(v)} = ${num3(v)}\\)`);
    }
    const s3 = roundSf(v, 3);
    return { prompt, answer: ans(s3, om(s3), { sf: 3, exact: exactKey(v) }), solution: [...lines, `Answer: \\(${om(s3)}\\)`] };
  },
};
const num3 = (v) => (v.d === 1n ? key(v) : terminates(v) && decStr(v).replace(/[-.]/g, '').replace(/^0+/, '').length <= 6 ? decStr(v) : `${roundSf(v, 5)}\\ldots`);

export const gens = { 'B20.simplify': gSimplify, 'B20.mult-div': gMultDiv, 'B20.add-sub': gAddSub, 'B20.solve': gSolve, 'B20.parallel-resistors': gParallel };

// ------------------------------------------------------------------ B20.fp-solve
// A/(x − p) + B/(x − q) = C with C ≥ 2 and a primitive quadratic that factorises over the integers
const fpSolve = {
  version: 1,
  inputs: '{A, B, C, p, q} (A/(x − p) + B/(x − q) = C), as B20.solve form "two"',
  draw(L, r) {
    return pick(r, () => {
      const C = L === 1 ? 2 : choose(r, [2, 2, 3]); const R = L <= 2 ? 4 : 6;
      const p = nz(r, -R, R), q = pick(r, () => nz(r, -R, R), (v) => v !== p), r1 = nz(r, -R, R), r2 = F(nz(r, -2 * R, 2 * R), C);
      const S = F(C).mul(F(r1).add(r2).sub(p + q));
      const A = F(C).mul(F(p * q).sub(r2.mul(r1))).add(S.mul(p)).div(p - q); const B = S.sub(A);
      const ok = A.d === 1n && B.d === 1n;
      return { A: ok ? Number(A.n) * (A.s < 0n ? -1 : 1) : 0, B: ok ? Number(B.n) * (B.s < 0n ? -1 : 1) : 0, C, p, q };
    }, (x) => { if (x.p === x.q || x.A === 0 || x.B === 0 || Math.abs(x.A) > 12 || Math.abs(x.B) > 12) return false;
      const y = { form: 'two', ...x };
      const rs = solveRoots(y); if (!rs || rs[0].equals(rs[1]) || solveValid(y).length !== 2) return false;
      const qd = quadOf(y); return P.content(qd).abs().equals(1) && rs.some((v) => v.d !== 1n); });
  },
  build(L, x0) {
    const x = { form: 'two', ...x0 };
    const lin = (p) => linTex(1, -p);
    const add = addRats([{ kt: x.A, top: [], kb: 1, bot: [[1, -x.p]] }, { kt: x.B, top: [], kb: 1, bot: [[1, -x.q]] }], [1, 1]);
    const st1 = ratOutPoly(add.num, add.b, add.bot, V);
    const qd = quadOf(x); const rs = solveRoots(x).slice().sort((a, b) => a.compare(b));
    // factor pairs (d x − n) for each root n/d
    const facs = rs.map((v) => [Number(v.d), -Number(v.n) * (v.s < 0n ? -1 : 1)]);
    const boxes = { boxes: [String(facs[0][0]), String(facs[0][1]), String(facs[1][0]), String(facs[1][1])] };
    const facDisp = `(${linTex(facs[0][0], facs[0][1])})(${linTex(facs[1][0], facs[1][1])})`;
    const list = rs.map(key); const disp = xList(rs);
    const steps = [
      { prompt: `Write the left side, \\(${x.A < 0 ? '-' : ''}${termFrac(x.A, lin(x.p))} ${x.B < 0 ? '-' : '+'} ${termFrac(x.B, lin(x.q))}\\), as a single fraction.`, subskill: 'B20.add-sub', answer: ans(st1.value, st1.display) },
      { prompt: `Multiply both sides by \\((${lin(x.p)})(${lin(x.q)})\\) and collect the terms on one side to get \\(${ptex(qd)} = 0\\). Factorise \\(${ptex(qd)}\\).`, subskill: 'B17.quad-a', answer: ans(boxes, facDisp) },
      { prompt: `Solve \\(${facDisp} = 0\\).`, subskill: 'B18.factor-solve', answer: ans(list, disp) },
      { prompt: `Check that neither root makes a bottom zero. Write the solutions of the equation.`, subskill: 'B20.solve', answer: ans(list, disp) },
    ];
    return { prompt: `Solve \\(${solvePrompt(x)}\\).`, steps, answer: ans(list, disp),
      solution: [`Single fraction: \\(${st1.display} = ${x.C}\\)`, `Multiply out and collect: \\(${ptex(qd)} = 0\\)`, `Factorise: \\(${facDisp} = 0\\), so \\(${disp}\\)`,
        `Neither \\(x = ${x.p}\\) nor \\(x = ${x.q}\\) is a root, so both stand`, `Answer: \\(${disp}\\)`] };
  },
};
function quadOf(x) { return P.of([x.C * x.p * x.q + x.A * x.q + x.B * x.p, -x.C * (x.p + x.q) - x.A - x.B, x.C].map(Number)); }
export const fullProblems = { 'B20.fp-solve': fpSolve };
