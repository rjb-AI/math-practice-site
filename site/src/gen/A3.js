// A3 Fractions — generators (Contract §3). Number ranges per level from the A3 level table (Topic Map v5.1).
// The core draw/build below is the tested dry-run generator (plan/work/a3gen.mjs); its internal `mistakes` lists are
// used only by draw filters (traps, carry/borrow quotas) and are never emitted (the MVP has no mistake messages).
import { int, choose, pick } from '../core/rng.js';
import { F, gcd, lcm, lcmA, key, ftxt, mtxt, mixedKey, parseQ, texQ, texMixed, MINUS } from '../core/num.js';
const gcdA = (xs) => xs.reduce(gcd, 0);
const N = (f) => Number(f.s * f.n); const D = (f) => Number(f.d);
const OPT = { '+': '+', '-': MINUS, '*': '×', '/': '÷' };
export const show = (s) => String(s).replace(/^-/, MINUS);
const isMixed = (s) => /^-?\d+ \d+\/\d+$/.test(s);
const isWhole = (s) => /^-?\d+$/.test(s);
// parts of an input as written: sign, whole, top, bottom (whole number: top 0, bottom 1)
function parts(s) {
  const neg = s.startsWith('-'); const t = neg ? s.slice(1) : s;
  let m = t.match(/^(\d+) (\d+)\/(\d+)$/); if (m) return { neg, w: +m[1], n: +m[2], d: +m[3], kind: 'mixed' };
  m = t.match(/^(\d+)\/(\d+)$/); if (m) return { neg, w: 0, n: +m[1], d: +m[2], kind: 'frac' };
  return { neg, w: +t, n: 0, d: 1, kind: 'whole' };
}
const simplestTop = (r, b) => pick(r, (q) => int(q, 1, b - 1), (a) => gcd(a, b) === 1);
const fracS = (a, b, neg = false) => `${neg ? '-' : ''}${a}/${b}`;
// Map 3.3: a negative number after an operator is bracketed: 3 × (−2/5)
export const br = (txt, i) => (i > 0 && String(txt).startsWith(MINUS) ? `(${txt})` : `${txt}`);
const xjoin = (xs) => xs.map(br).join(' × ');
const exprText = (terms, ops) => terms.map((t, i) => (i ? ` ${OPT[ops[i - 1]]} ` : '') + br(show(t), i)).join('');
const overL = (f, L) => { const t = N(f) * (L / D(f)); return (t < 0 ? MINUS : '') + `${Math.abs(t)}/${L}`; };
const applyOp = (x, op, y) => (op === '+' ? x.add(y) : op === '-' ? x.sub(y) : op === '*' ? x.mul(y) : x.div(y));
const evalLR = (vals, ops) => vals.slice(1).reduce((acc, v, i) => applyOp(acc, ops[i], v), vals[0]);
const signed = (n, first) => (first ? (n < 0 ? MINUS + Math.abs(n) : `${n}`) : '');
const sumText = (nums, ops) => nums.map((n, i) => (i === 0 ? signed(n, true) : ` ${OPT[ops[i - 1]]} ${n}`)).join('');
const join = (xs) => (xs.length <= 1 ? xs.join('') : xs.length === 2 ? `${xs[0]} and ${xs[1]}` : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

const B = {};

// ---------------------------------------------------------------- A3.equivalent
B['A3.equivalent'] = {
  draw(L, r) {
    if (L === 1) { const b = int(r, 2, 10), a = simplestTop(r, b), k = int(r, 2, 5); return { chain: [`${a}/${b}`, `_/${k * b}`] }; }
    if (L === 2) {
      const b = int(r, 2, 12), a = simplestTop(r, b), k = int(r, 2, 12), kind = int(r, 0, 3);
      return { chain: [[`${a}/${b}`, `_/${k * b}`], [`${a}/${b}`, `${k * a}/_`], [`${k * a}/${k * b}`, `_/${b}`], [`${k * a}/${k * b}`, `${a}/_`]][kind] };
    }
    if (L === 3) { const b = int(r, 2, 10), a = simplestTop(r, b); const [k1, k2] = pick(r, (q) => [int(q, 2, 6), int(q, 2, 6)], ([x, y]) => x !== y);
      return { chain: [`${a}/${b}`, `_/${k1 * b}`, `${k2 * a}/_`] }; }
    const b = int(r, 2, 6), a = simplestTop(r, b), g = int(r, 2, 4);
    const [k1, k2] = pick(r, (q) => [int(q, 2, 12), int(q, 2, 12)], ([x, y]) => x !== y && x !== g && y !== g);
    return { chain: [`${g * a}/${g * b}`, `_/${k1 * b}`, `_/${k2 * b}`] };
  },
  build(L, inp) {
    const [gt, gb] = inp.chain[0].split('/').map(Number); const s = F(gt, gb); const sa = N(s), sb = D(s);
    const blanks = [], m0 = [], m1 = [], scale = [], filled = [inp.chain[0]];
    let pre = '';
    for (const it of inp.chain.slice(1)) {
      const [x, y] = it.split('/');
      const knownIsBottom = x === '_'; const known = +(knownIsBottom ? y : x);
      const blank = knownIsBottom ? (known / sb) * sa : (known / sa) * sb; blanks.push(blank);
      m0.push(knownIsBottom ? gt + (known - gb) : gb + (known - gt));
      m1.push(knownIsBottom ? gt : gb);
      filled.push(knownIsBottom ? `${blank}/${known}` : `${known}/${blank}`);
      const from = knownIsBottom ? gb : gt;
      if (known % from === 0) scale.push(`${from} × ${known / from} = ${known}`);
      else if (from % known === 0) scale.push(`${from} ÷ ${from / known} = ${known}`);
      else { pre = `${inp.chain[0]} = ${sa}/${sb}; `; const f2 = knownIsBottom ? sb : sa; scale.push(`${f2} × ${known / f2} = ${known}`); }
    }
    const tmpl = L >= 3; const full = filled.join(' = ');
    const right = tmpl ? blanks.join(',') : `${blanks[0]}`;
    const mistakes = [];
    if (m0.every((v) => v > 0)) mistakes.push({ index: 0, key: tmpl ? m0.join(',') : `${m0[0]}` });
    mistakes.push({ index: 1, key: tmpl ? m1.join(',') : `${m1[0]}` });
    return { right, rightText: tmpl ? full : right, mistakes, slots: { q: inp.chain.join(' = '), scale: pre + scale.join('; '), full } };
  },
};

// ---------------------------------------------------------------- A3.simplify
B['A3.simplify'] = {};
B['A3.simplify'].draw = (L, r) => {
  const mk = (a, b, h, neg) => ({ f: `${neg ? '-' : ''}${a * h}/${b * h}` });
  if (L === 1) { const x = pick(r, (q) => [choose(q, [2, 3, 5]), int(q, 2, 15)], ([h, b]) => b * h <= 30); const a = simplestTop(r, x[1]); return mk(a, x[1], x[0]); }
  if (L === 2) { const x = pick(r, (q) => [int(q, 4, 12), int(q, 2, 25)], ([h, b]) => b * h <= 100); const a = simplestTop(r, x[1]); return mk(a, x[1], x[0]); }
  if (L === 3) {
    const x = pick(r, (q) => { const h = int(q, 12, 60), b = int(q, 2, 40), imp = q() < 0.3; const a = imp ? int(q, b + 1, 2 * b) : int(q, 1, b - 1); return [h, b, a]; },
      ([h, b, a]) => ![13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59].includes(h) && gcd(a, b) === 1 && Math.max(a, b) * h <= 500);
    return mk(x[2], x[1], x[0]);
  }
  const kind = choose(r, ['neg', 'imp', 'whole']);
  const x = pick(r, (q) => { const h = int(q, 2, 20); if (kind === 'whole') return [h, 1, int(q, 2, 9)];
    const b = int(q, 2, 15); return [h, b, kind === 'imp' ? int(q, b + 1, 3 * b) : int(q, 1, b - 1)]; },
  ([h, b, a]) => gcd(a, b) === 1 && Math.max(a, b) * h <= 200 && !(kind !== 'whole' && b === 1) && !(b === 1 && a === h));
  return mk(x[2], x[1], x[0], kind === 'neg' || (kind !== 'neg' && r() < 0.3));
};
B['A3.simplify'].build = (L, inp) => {
  const p = parts(inp.f); const a = p.n, b = p.d, h = gcd(a, b); const v = parseQ(inp.f);
  const mistakes = [{ index: 1, key: key(F((p.neg ? -1 : 1) * (a / h), b)) }];
  const stepwise = h > 1 && [...Array(h).keys()].some((c) => c > 1 && c < h && h % c === 0);
  const form = L >= 2 && stepwise ? [{ index: 0 }] : [];
  return { right: key(v), rightText: ftxt(v), mistakes, form,
    slots: { f: show(inp.f), a, b, h, divd: `${a} ÷ ${h} = ${a / h} and ${b} ÷ ${h} = ${b / h}` } };
};

// ---------------------------------------------------------------- A3.improper-to-mixed
B['A3.improper-to-mixed'] = {
  draw(L, r) {
    if (L === 1) return pick(r, (q) => { const b = int(q, 2, 5), a = int(q, b + 1, 5 * b - 1); return { f: `${a}/${b}` }; },
      (x) => { const [a, b] = x.f.split('/').map(Number); return gcd(a, b) === 1; });
    if (L === 2 || L === 4) {
      const simp = r() < 0.5;
      return pick(r, (q) => { const b = int(q, 2, 12), a = int(q, b + 1, 100); return { f: `${L === 4 ? '-' : ''}${a}/${b}` }; },
        (x) => { const p = parts(x.f); const rr = p.n % p.d; return rr !== 0 && (simp ? gcd(rr, p.d) > 1 : true); });
    }
    return pick(r, (q) => { const b = int(q, 13, 144), w = int(q, 1, 9), rr = int(q, 1, b - 1); return { f: `${w * b + rr}/${b}` }; }, () => true);
  },
  build(L, inp) {
    const p = parts(inp.f); const a = p.n, b = p.d, w = Math.floor(a / b), r = a % b, sg = p.neg ? -1 : 1, v = parseQ(inp.f);
    const mistakes = [];
    if (w < b) mistakes.push({ index: 0, key: key(F(r).add(F(w, b)).mul(sg)) });
    mistakes.push({ index: 1, key: key(F(w).add(F(r, a)).mul(sg)) });
    const g = gcd(r, b); const form = L >= 2 && g > 1 ? [{ index: 2 }] : [];
    return { right: key(v), rightText: mtxt(v), mistakes, form,
      slots: { f: show(inp.f), a, b, w, r, rf: g > 1 ? `${r}/${b}` : '', rs: g > 1 ? `${r / g}/${b / g}` : '' } };
  },
};

// ---------------------------------------------------------------- A3.mixed-to-improper
B['A3.mixed-to-improper'] = {
  draw(L, r) {
    const [dmax, wlo, whi] = [[5, 1, 4], [12, 1, 10], [12, 11, 25], [12, 1, 10]][L - 1];
    const d = int(r, 2, dmax), n = simplestTop(r, d), w = int(r, wlo, whi);
    return { x: `${L === 4 ? '-' : ''}${w} ${n}/${d}` };
  },
  build(L, inp) {
    const p = parts(inp.x); const { w, n, d } = p, sg = p.neg ? -1 : 1, v = parseQ(inp.x);
    const mistakes = [{ index: 0, key: key(F(w + n, d).mul(sg)) }, { index: 1, key: key(F(w).mul(sg)) }];
    if (p.neg && L === 4) mistakes.push({ index: 2, key: key(F(-w).add(F(n, d))) });
    const size = `${w} ${n}/${d}`;
    return { right: key(v), rightText: ftxt(v), mistakes,
      slots: { x: show(inp.x), size, w, n, d, t: w * d, tn: w * d + n, neg: p.neg ? `Work with the size: ${size}` : '' } };
  },
};

// ---------------------------------------------------------------- A3.reciprocal
B['A3.reciprocal'] = {
  draw(L, r) {
    if (L === 1) return r() < 0.5 ? { x: `1/${int(r, 2, 12)}` } : { x: `${int(r, 2, 12)}` };
    if (L === 2) { const b = int(r, 3, 12); const a = pick(r, (q) => int(q, 2, b - 1), (t) => gcd(t, b) === 1); return { x: `${a}/${b}` }; }
    const mixed = L === 3 || r() < 0.5; const neg = L === 4 ? '-' : '';
    if (mixed) { const d = int(r, 2, 9); return { x: `${neg}${int(r, 1, 5)} ${simplestTop(r, d)}/${d}` }; }
    const b = int(r, 2, 12); return { x: `${neg}${simplestTop(r, b)}/${b}` };
  },
  build(L, inp) {
    const p = parts(inp.x); const v = parseQ(inp.x); const right = v.inverse(); const sg = p.neg ? -1 : 1;
    const ftext = ftxt(v.d === 1n ? v : v) + (v.d === 1n ? '/1' : '');
    const mistakes = [];
    if (p.kind === 'mixed' && L >= 3) mistakes.push({ index: 0, key: key(F(p.w).add(F(p.d, p.n)).mul(sg)) });
    mistakes.push({ index: 1, key: key(v.neg()) });
    const differs = ftext !== show(inp.x);
    return { right: key(right), rightText: ftxt(right), mistakes,
      slots: { x: show(inp.x), f: ftext, one: differs ? `${show(inp.x)} = ${ftext}` : `${show(inp.x)} is already one fraction`, fopt: differs ? ftext : '' } };
  },
};

// ---------------------------------------------------------------- A3.common-denom
B['A3.common-denom'] = {
  draw(L, r) {
    let bs;
    if (L === 1) bs = pick(r, (q) => { const b = int(q, 2, 6), k = int(q, 2, 4); return q() < 0.5 ? [b, k * b] : [k * b, b]; }, (x) => Math.max(...x) <= 24);
    else if (L === 2) { const cop = r() < 0.5; bs = pick(r, (q) => [int(q, 2, 10), int(q, 2, 10)], ([x, y]) => x !== y && x % y && y % x && (cop ? gcd(x, y) === 1 : gcd(x, y) > 1)); }
    else if (L === 3) bs = pick(r, (q) => [int(q, 6, 20), int(q, 6, 20)], ([x, y]) => x !== y && x % y && y % x && gcd(x, y) > 1);
    else bs = pick(r, (q) => [int(q, 2, 15), int(q, 2, 15), int(q, 2, 15)],
      (x) => new Set(x).size === 3 && lcmA(x) <= 120 && lcmA(x) < x[0] * x[1] * x[2] && lcmA(x) > Math.max(...x));
    return { fractions: bs.map((b) => `${simplestTop(r, b)}/${b}`) };
  },
  build(L, inp) {
    const bs = inp.fractions.map((f) => +f.split('/')[1]); const l = lcmA(bs), big = Math.max(...bs);
    const prod = bs.reduce((a, b) => a * b, 1), h = gcdA(bs);
    const mult = []; for (let m = big; m <= l; m += big) mult.push(m);
    const others = bs.filter((b) => b !== big);
    return { right: `${l}`, rightText: `${l}`, mistakes: [{ index: 0, key: `${prod}` }, { index: 1, key: `${h}` }],
      slots: { list: join(inp.fractions.map(show)), bottoms: join(bs.map(String)), big, multiples: mult.join(', '),
        check: `${join(others.map(String))} ${others.length > 1 ? 'divide' : 'divides'} ${l}` } };
  },
};

// ---------------------------------------------------------------- A3.compare
const cmp = (x, y) => { const c = x.compare(y); return c < 0 ? '<' : c > 0 ? '>' : '='; };
B['A3.compare'] = {
  draw(L, r) {
    if (L === 1) {
      if (r() < 0.5) { const b = int(r, 3, 12); const [a1, a2] = pick(r, (q) => [int(q, 1, b - 1), int(q, 1, b - 1)], ([x, y]) => x !== y); return { f1: `${a1}/${b}`, f2: `${a2}/${b}` }; }
      const a = int(r, 1, 6); const [b1, b2] = pick(r, (q) => [int(q, a + 1, 12), int(q, a + 1, 12)], ([x, y]) => x !== y); return { f1: `${a}/${b1}`, f2: `${a}/${b2}` };
    }
    if (L === 2) {
      if (r() < 0.1) { const b = int(r, 2, 4), a = simplestTop(r, b); const [k1, k2] = pick(r, (q) => [int(q, 2, 4), int(q, 2, 4)], ([x, y]) => x !== y && x * b <= 12 && y * b <= 12);
        return { f1: `${k1 * a}/${k1 * b}`, f2: `${k2 * a}/${k2 * b}` }; }
      return pick(r, (q) => { const b1 = int(q, 2, 12), b2 = int(q, 2, 12); return { f1: `${simplestTop(q, b1)}/${b1}`, f2: `${simplestTop(q, b2)}/${b2}` }; },
        (x) => x.f1.split('/')[1] !== x.f2.split('/')[1] && !parseQ(x.f1).equals(parseQ(x.f2)));
    }
    if (L === 3) return pick(r, (q) => { const b1 = int(q, 5, 12), b2 = int(q, 5, 12); return { f1: `${simplestTop(q, b1)}/${b1}`, f2: `${simplestTop(q, b2)}/${b2}` }; },
      (x) => { const d = parseQ(x.f1).sub(parseQ(x.f2)).abs(); return x.f1.split('/')[1] !== x.f2.split('/')[1] && !d.equals(0) && d.compare(F(1, 20)) < 0; });
    const one = (q) => { const d = int(q, 2, 12), n = simplestTop(q, d); return q() < 0.4 ? `-${int(q, 1, 3)} ${n}/${d}` : `-${n}/${d}`; };
    return pick(r, (q) => ({ f1: one(q), f2: one(q) }), (x) => !parseQ(x.f1).equals(parseQ(x.f2)));
  },
  build(L, inp) {
    const x = parseQ(inp.f1), y = parseQ(inp.f2), p1 = parts(inp.f1), p2 = parts(inp.f2);
    const n = lcm(p1.d, p2.d); const right = cmp(x, y); const mistakes = [];
    if (L <= 3) {
      if (p1.d !== p2.d) mistakes.push({ index: 0, key: p1.d > p2.d ? '>' : '<' });
      mistakes.push({ index: 1, key: p1.n > p2.n ? '>' : p1.n < p2.n ? '<' : '=' });
    } else mistakes.push({ index: 2, key: cmp(x.abs(), y.abs()) });
    const conv = [...new Set([[inp.f1, x], [inp.f2, y]].filter(([s, v]) => overL(v, n) !== show(s)).map(([s, v]) => `${show(s)} = ${overL(v, n)}`))];
    return { right, rightText: right, mistakes,
      slots: { f1: show(inp.f1), f2: show(inp.f2), n, conv: join(conv), over: `${overL(x, n)} and ${overL(y, n)}`, s1: mtxt(x.abs()), s2: mtxt(y.abs()) } };
  },
};

// ---------------------------------------------------------------- A3.order
B['A3.order'] = {
  draw(L, r) {
    const distinct = (fs) => new Set(fs.map((f) => key(parseQ(f)))).size === fs.length;
    if (L === 1) { const b = int(r, 4, 12); const t = pick(r, (q) => [int(q, 1, b - 1), int(q, 1, b - 1), int(q, 1, b - 1)], (x) => new Set(x).size === 3); return { fractions: t.map((a) => `${a}/${b}`) }; }
    if (L === 2) return pick(r, (q) => ({ fractions: [0, 1, 2].map(() => { const b = int(q, 2, 12); return `${simplestTop(q, b)}/${b}`; }) }),
      (x) => distinct(x.fractions) && new Set(x.fractions.map((f) => f.split('/')[1])).size === 3);
    if (L === 3) return pick(r, (q) => ({ fractions: [0, 1, 2, 3].map((i) => { const b = int(q, 2, 12); const a = pick(q, (z) => int(z, 1, i === 0 ? 2 * b : b - 1), (t) => gcd(t, b) === 1 && t !== b); return `${a}/${b}`; }) }),
      (x) => distinct(x.fractions) && x.fractions.some((f) => parseQ(f).compare(1) > 0));
    return pick(r, (q) => ({ fractions: [0, 1, 2, 3, 4].map(() => { const d = int(q, 2, 12), n = simplestTop(q, d), neg = q() < 0.4 ? '-' : '';
      return q() < 0.35 ? `${neg}${int(q, 1, 3)} ${n}/${d}` : `${neg}${n}/${d}`; }) }),
    (x) => distinct(x.fractions) && x.fractions.some((f) => f.startsWith('-')) && x.fractions.some(isMixed));
  },
  build(L, inp) {
    const fs = inp.fractions, v = fs.map(parseQ), ps = fs.map(parts); const idx = fs.map((_, i) => i);
    const asc = [...idx].sort((i, j) => v[i].compare(v[j]));
    const k = (ord) => ord.map((i) => key(v[i])).join('|');
    const n = lcmA(ps.map((p) => p.d)); const mistakes = [];
    if (L === 2 || L === 3) {
      if (new Set(ps.map((p) => p.d)).size === fs.length) mistakes.push({ index: 0, key: k([...idx].sort((i, j) => ps[i].d - ps[j].d)) });
      if (new Set(ps.map((p) => p.n)).size === fs.length) mistakes.push({ index: 1, key: k([...idx].sort((i, j) => ps[i].n - ps[j].n)) });
    }
    mistakes.push({ index: 2, key: k([...asc].reverse()) });
    return { right: k(asc), rightText: asc.map((i) => show(fs[i])).join(', '), mistakes,
      slots: { given: fs.map(show).join(', '), n, rewritten: v.map((x) => overL(x, n)).join(', ') } };
  },
};

// ---------------------------------------------------------------- A3.add-like
B['A3.add-like'] = {
  draw(L, r) {
    if (L === 1) return pick(r, (q) => { const b = int(q, 3, 12); return { terms: [`${int(q, 1, b - 1)}/${b}`, `${int(q, 1, b - 1)}/${b}`], ops: ['+'] }; },
      (x) => { const b = +x.terms[0].split('/')[1];
        const t = x.terms.reduce((a, f) => a + +f.split('/')[0], 0); return t < b && gcd(t, b) === 1; });
    if (L === 2) return pick(r, (q) => { const b = int(q, 3, 12); return { terms: [`${int(q, 1, b - 1)}/${b}`, `${int(q, 1, b - 1)}/${b}`], ops: [q() < 0.5 ? '+' : '-'] }; },
      (x) => { const v = evalLR(x.terms.map(parseQ), x.ops); return v.compare(0) > 0 && v.d !== 1n; });
    if (L === 3) return pick(r, (q) => { const b = int(q, 12, 144); return { terms: [`${int(q, 1, b - 1)}/${b}`, `${int(q, 1, b - 1)}/${b}`], ops: ['+'] }; },
      (x) => { const v = evalLR(x.terms.map(parseQ), x.ops); return v.compare(1) > 0 && v.d !== 1n; });
    const wantNeg = r() < 0.7;
    return pick(r, (q) => { const b = int(q, 3, 12); return { terms: [0, 1, 2].map(() => `${int(q, 1, b - 1)}/${b}`), ops: [choose(q, ['+', '-']), choose(q, ['+', '-'])] }; },
      (x) => { const v = evalLR(x.terms.map(parseQ), x.ops); return x.ops.includes('-') && !v.equals(0) && (v.compare(0) < 0) === wantNeg; });
  },
  build(L, inp) {
    const b = +inp.terms[0].split('/')[1]; const tops = inp.terms.map((t) => +t.split('/')[0]);
    const s = tops.slice(1).reduce((a, t, i) => (inp.ops[i] === '+' ? a + t : a - t), tops[0]); const v = F(s, b);
    const mistakes = [];
    if (inp.ops.every((o) => o === '+')) mistakes.push({ index: 0, key: key(F(s, b * tops.length)) });
    if (L === 4) { let run = tops[0], hit = false; inp.ops.forEach((o, i) => { run = o === '+' ? run + tops[i + 1] : run - tops[i + 1]; if (run < 0) { run = -run; hit = true; } });
      if (hit) mistakes.push({ index: 1, key: key(F(run, b)) }); }
    if (L >= 2 && inp.ops.includes('-')) mistakes.push({ index: 2, key: key(F(tops.reduce((a, t) => a + t, 0), b)) });
    const raw = `${s < 0 ? MINUS : ''}${Math.abs(s)}/${b}`;
    return { right: key(v), rightText: ftxt(v), mistakes,
      slots: { expr: exprText(inp.terms, inp.ops), n: b, tops: sumText(tops, inp.ops), s: signed(s, true), raw, simp: raw !== ftxt(v) ? `${raw} = ${ftxt(v)}` : '' } };
  },
};

// ---------------------------------------------------------------- A3.add-unlike
B['A3.add-unlike'] = {
  draw(L, r) {
    const fr = (q, b, neg = false) => `${neg ? '-' : ''}${simplestTop(q, b)}/${b}`;
    if (L === 1) return pick(r, (q) => { const b = int(q, 2, 6), k = int(q, 2, 4); const bs = q() < 0.5 ? [b, k * b] : [k * b, b]; return { terms: bs.map((x) => fr(q, x)), ops: ['+'] }; },
      (x) => Math.max(...x.terms.map((t) => +t.split('/')[1])) <= 12 && evalLR(x.terms.map(parseQ), x.ops).compare(1) < 0);
    if (L === 2) return pick(r, (q) => { const b1 = int(q, 2, 10), b2 = int(q, 2, 10); return { terms: [fr(q, b1), fr(q, b2)], ops: [q() < 0.4 ? '-' : '+'] }; },
      (x) => { const [b1, b2] = x.terms.map((t) => +t.split('/')[1]); const v = evalLR(x.terms.map(parseQ), x.ops);
        return b1 !== b2 && gcd(b1, b2) === 1 && v.compare(0) > 0 && v.d !== 1n; });
    if (L === 3) return pick(r, (q) => { const b1 = int(q, 4, 15), b2 = int(q, 4, 15); return { terms: [fr(q, b1), fr(q, b2)], ops: [q() < 0.4 ? '-' : '+'] }; },
      (x) => { const [b1, b2] = x.terms.map((t) => +t.split('/')[1]); const v = evalLR(x.terms.map(parseQ), x.ops);
        return b1 !== b2 && gcd(b1, b2) > 1 && b1 % b2 && b2 % b1 && v.compare(0) > 0 && v.d !== 1n; });
    return pick(r, (q) => ({ terms: [fr(q, int(q, 2, 12), q() < 0.4), fr(q, int(q, 2, 12)), fr(q, int(q, 2, 12))], ops: [choose(q, ['+', '-']), choose(q, ['+', '-'])] }),
      (x) => { const bs = x.terms.map((t) => +t.replace('-', '').split('/')[1]); const v = evalLR(x.terms.map(parseQ), x.ops);
        return new Set(bs).size >= 2 && (x.ops.includes('-') || x.terms[0].startsWith('-')) && !v.equals(0) && v.d !== 1n; });
  },
  build(L, inp) {
    const vs = inp.terms.map(parseQ); const v = evalLR(vs, inp.ops); const l = lcmA(vs.map(D));
    const tops = vs.map(N), bots = vs.map(D);
    const comb = (xs) => xs.slice(1).reduce((a, t, i) => (inp.ops[i] === '+' ? a + t : a - t), xs[0]);
    const mistakes = [];
    const bt = comb(bots); if (bt > 0) mistakes.push({ index: 0, key: key(F(comb(tops), bt)) });
    mistakes.push({ index: 1, key: key(F(comb(tops), l)) });
    const raw = overL(v, l);
    const conv = [...new Set(inp.terms.filter((t, i) => D(vs[i]) !== l).map((t) => `${show(t)} = ${overL(parseQ(t), l)}`))];
    return { right: key(v), rightText: ftxt(v), mistakes,
      slots: { expr: exprText(inp.terms, inp.ops), L: l, conv: join(conv), over: vs.map((x, i) => (i ? ` ${OPT[inp.ops[i - 1]]} ` : '') + br(overL(x, l), i)).join(''),
        raw, simp: raw !== ftxt(v) ? `${raw} = ${ftxt(v)}` : '' } };
  },
};

// ---------------------------------------------------------------- A3.add-mixed
B['A3.add-mixed'] = {
  draw(L, r) {
    const mx = (q, w, d) => `${w} ${simplestTop(q, d)}/${d}`;
    const info = (x) => { const ps = x.terms.map(parts); const l = lcmA(ps.map((p) => p.d));
      const fr = ps.map((p) => F(p.n, p.d)); const Fv = evalLR(fr, x.ops); const W = evalLR(ps.map((p) => F(p.w)), x.ops);
      return { ps, l, Fv, W, v: W.add(Fv) }; };
    if (L <= 3) {
      const add = L === 1 ? r() < 0.6 : r() < 0.5;
      return pick(r, (q) => {
        let d1, d2;
        if (L === 1) { const b = int(q, 2, 6), k = int(q, 1, 3); [d1, d2] = q() < 0.5 ? [b, b * k] : [b * k, b]; }
        else if (L === 2) { d1 = int(q, 2, 6); d2 = int(q, 2, 6); }
        else { d1 = int(q, 2, 12); d2 = int(q, 2, 12); }
        const wmax = [5, 10, 20][L - 1];
        return { terms: [mx(q, int(q, 1, wmax), d1), mx(q, int(q, 1, wmax), d2)], ops: [add ? '+' : '-'] };
      }, (x) => { const i = info(x); const [p1, p2] = i.ps;
        if (L === 1 && Math.max(p1.d, p2.d) > 6) return false;
        if (L === 3 && (p1.d === p2.d || gcd(p1.d, p2.d) !== 1)) return false;
        if (i.v.compare(0) <= 0 || i.v.d === 1n) return false;
        if (add) return L === 1 ? i.Fv.compare(1) < 0 : i.Fv.compare(1) > 0;
        if (p1.w <= p2.w) return false;
        return L === 1 ? i.Fv.compare(0) > 0 : i.Fv.compare(0) < 0; });
    }
    return pick(r, (q) => ({ terms: [0, 1, 2].map(() => mx(q, int(q, 1, 9), int(q, 2, 12))), ops: [choose(q, ['+', '-']), choose(q, ['+', '-'])] }),
      (x) => { const i = info(x); return x.ops.includes('-') && !i.Fv.equals(0) && i.v.compare(0) > 0 && i.v.d !== 1n && i.Fv.compare(-1) > 0 && i.Fv.compare(2) < 0 && i.W.compare(1) >= 0; });
  },
  build(L, inp) {
    const ps = inp.terms.map(parts); const l = lcmA(ps.map((p) => p.d));
    const fr = ps.map((p) => F(p.n, p.d)); const Fv = evalLR(fr, inp.ops); const W = evalLR(ps.map((p) => F(p.w)), inp.ops); const v = W.add(Fv);
    const mistakes = [];
    if (L >= 2 && Fv.compare(1) >= 0) mistakes.push({ index: 0, key: key(W.add(Fv.sub(Fv.floor()))) });
    if (L >= 2 && Fv.compare(0) < 0 && Fv.compare(-1) > 0 && W.compare(1) >= 0) mistakes.push({ index: 1, key: key(W.add(Fv.abs())) });
    if (inp.ops.every((o) => o === '+')) mistakes.push({ index: 2, key: key(W.add(F(ps.reduce((a, p) => a + p.n, 0), ps.reduce((a, p) => a + p.d, 0)))) });
    const fover = fr.map((x, i) => (i ? ` ${OPT[inp.ops[i - 1]]} ` : '') + overL(x, l)).join('');
    const Ft = overL(Fv, l); const simpF = (f) => (overL(f, l) !== ftxt(f) ? ` = ${ftxt(f)}` : '');
    const fdiff = fover;
    const two = inp.terms.length === 2; const borrowNeeded = two && inp.ops[0] === '-' && Fv.compare(0) < 0;
    let wl, fl, bw = '', carry = '', borrow, combine = '';
    if (L <= 3 && borrowNeeded) {
      const [p1, p2] = ps; const f1b = F(p1.n, p1.d).add(1); bw = `${show(inp.terms[0])} = ${p1.w - 1} ${overL(f1b, l)}`;
      wl = `${p1.w - 1} ${MINUS} ${p2.w} = ${p1.w - 1 - p2.w}`; const fd = f1b.sub(F(p2.n, p2.d));
      fl = `${overL(f1b, l)} ${MINUS} ${overL(F(p2.n, p2.d), l)} = ${overL(fd, l)}${simpF(fd)}`;
    } else {
      wl = `${sumText(ps.map((p) => p.w), inp.ops)} = ${ftxt(W)}`;
      fl = `${fover} = ${Ft}${Fv.compare(1) < 0 && Fv.compare(0) >= 0 ? simpF(Fv) : ''}`;
      if (L <= 3 && Fv.compare(1) >= 0) carry = `${Ft} = ${mtxt(Fv)}, and ${ftxt(W)} + ${mtxt(Fv)} = ${mtxt(v)}`;
    }
    borrow = two && inp.ops[0] === '-' ? bw || `${show(inp.terms[0])} = ${ps[0].w - 1} ${overL(F(ps[0].n, ps[0].d).add(1), l)}` : `1 = ${l}/${l}`;
    if (L === 4) { combine = Fv.compare(0) < 0 ? `borrow 1 whole: ${ftxt(W.sub(F(1)))} + ${l}/${l} ${MINUS} ${overL(Fv.abs(), l)} = ${mtxt(v)}`
        : Fv.compare(1) >= 0 ? `carry 1: ${Ft} = ${mtxt(Fv)}, and ${ftxt(W)} + ${mtxt(Fv)} = ${mtxt(v)}` : `${ftxt(W)} + ${Ft} = ${mtxt(v)}`;
      wl = `${sumText(ps.map((p) => p.w), inp.ops)} = ${ftxt(W)}`; fl = `${fover} = ${Ft}`; }
    return { right: key(v), rightText: mtxt(v), mistakes,
      slots: { expr: exprText(inp.terms, inp.ops), wl, fl, fover, F: Ft, W: ftxt(W), Fm: mtxt(Fv), borrow, carry, bw, fdiff, combine } };
  },
};

// ---------------------------------------------------------------- A3.multiply
B['A3.multiply'] = {
  draw(L, r) {
    const pf = (q, bmax, neg = false) => { const b = int(q, 2, bmax); return `${neg ? '-' : ''}${simplestTop(q, b)}/${b}`; };
    const mx = (q, wmax, dmax, neg = false) => { const d = int(q, 2, dmax); return `${neg ? '-' : ''}${int(q, 1, wmax)} ${simplestTop(q, d)}/${d}`; };
    if (L === 1) { if (r() < 0.5) { const b = int(r, 3, 6); return { terms: [`${simplestTop(r, b)}/${b}`, `${simplestTop(r, b)}/${b}`] }; } return { terms: [pf(r, 6), pf(r, 6)] }; }
    if (L === 2) { const t = r() < 0.5 ? [`${int(r, 2, 9)}`, pf(r, 6)] : [mx(r, 3, 6), pf(r, 6)]; return { terms: r() < 0.5 ? t : t.reverse() }; }
    if (L === 3) { const canc = r() < 0.7; return pick(r, (q) => ({ terms: [mx(q, 5, 12), mx(q, 5, 12)] }), (x) => { const v = x.terms.map(parseQ);
      return !canc || gcd(N(v[0]), D(v[1])) > 1 || gcd(N(v[1]), D(v[0])) > 1; }); }
    return pick(r, (q) => ({ terms: [0, 1, 2].map(() => { const k = q(); const neg = q() < 0.4; return k < 0.4 ? mx(q, 3, 9, neg) : k < 0.85 ? pf(q, 9, neg) : `${neg ? '-' : ''}${int(q, 2, 6)}`; }) }),
      (x) => x.terms.some((t) => t.startsWith('-')) && x.terms.some(isMixed) && x.terms.filter(isWhole).length <= 1);
  },
  build(L, inp) {
    const vs = inp.terms.map(parseQ), ps = inp.terms.map(parts); const v = vs.reduce((a, x) => a.mul(x)); const mistakes = [];
    const wholeI = inp.terms.findIndex(isWhole); const anyMixed = inp.terms.some(isMixed);
    if (L >= 2 && wholeI >= 0) mistakes.push({ index: 0, key: key(vs.filter((_, i) => i !== wholeI).reduce((a, x) => a.mul(x), F(1)).mul(vs[wholeI].s < 0n ? -1 : 1)) });
    if (L >= 2 && anyMixed && wholeI < 0) { const sg = vs.reduce((a, x) => a * (x.s < 0n ? -1 : 1), 1);
      const pw = ps.filter((p) => p.kind === 'mixed').reduce((a, p) => a * p.w, 1); const pfp = ps.reduce((a, p) => a.mul(F(p.n, p.d)), F(1));
      mistakes.push({ index: 1, key: key(F(pw).add(pfp).mul(sg)) }); }
    if (!anyMixed && wholeI < 0 && new Set(vs.map(D)).size === 1) mistakes.push({ index: 2, key: key(F(vs.reduce((a, x) => a * N(x), 1), D(vs[0]))) });
    const asF = (x) => `${N(x) < 0 ? MINUS : ''}${Math.abs(N(x))}/${D(x)}`;
    const imp = xjoin(vs.map(asF)); const expr = xjoin(inp.terms.map(show));
    const tp = vs.map((x) => N(x)), bt = vs.map(D); const rawT = tp.reduce((a, b) => a * b, 1), rawB = bt.reduce((a, b) => a * b, 1);
    const raw = `${rawT < 0 ? MINUS : ''}${Math.abs(rawT)}/${rawB}`;
    return { right: key(v), rightText: ftxt(v), mistakes,
      slots: { expr, w: wholeI >= 0 ? show(inp.terms[wholeI]) : '', imp, impopt: imp !== expr ? imp : '', tops: xjoin(tp.map((t) => signed(t, true))), bots: bt.join(' × '),
        raw, simp: raw !== ftxt(v) ? `${raw} = ${ftxt(v)}` : '',
        give: anyMixed ? 'Give your answer as an improper fraction in its simplest form.' : 'Give your answer in its simplest form.' } };
  },
};

// ---------------------------------------------------------------- A3.divide
B['A3.divide'] = {
  draw(L, r) {
    const pf = (q, bmax, neg = false, imp = false) => { const b = int(q, 2, bmax); const a = pick(q, (z) => int(z, 1, imp ? 2 * b : b - 1), (t) => gcd(t, b) === 1 && t !== b); return `${neg ? '-' : ''}${a}/${b}`; };
    const mx = (q, wmax, dmax, neg = false) => { const d = int(q, 2, dmax); return `${neg ? '-' : ''}${int(q, 1, wmax)} ${simplestTop(q, d)}/${d}`; };
    if (L === 1) return { terms: [pf(r, 9), r() < 0.5 ? `${int(r, 2, 9)}` : `1/${int(r, 2, 9)}`], ops: ['/'] };
    if (L === 2) return r() < 0.75 ? { terms: [pf(r, 10, false, true), pf(r, 10, false, true)], ops: ['/'] } : { terms: [mx(r, 3, 6), pf(r, 6)], ops: ['/'] };
    if (L === 3) return { terms: [mx(r, 5, 12), mx(r, 5, 12)], ops: ['/'] };
    return pick(r, (q) => { const one = () => (q() < 0.3 ? mx(q, 3, 9, q() < 0.5) : pf(q, 9, q() < 0.5)); return q() < 0.5 ? { terms: [one(), one()], ops: ['/'] } : { terms: [one(), one(), one()], ops: ['/', '*'] }; },
      (x) => x.terms.some((t) => t.startsWith('-')));
  },
  build(L, inp) {
    const vs = inp.terms.map(parseQ); const v = evalLR(vs, inp.ops); const rest = (x) => (vs.length === 3 ? x.mul(vs[2]) : x);
    const mistakes = [{ index: 0, key: key(rest(vs[0].inverse().mul(vs[1]))) }, { index: 1, key: key(rest(vs[0].mul(vs[1]))) },
      { index: 2, key: key(rest(vs[0].inverse().mul(vs[1].inverse()))) }];
    const asF = (x) => `${N(x) < 0 ? MINUS : ''}${Math.abs(N(x))}/${D(x)}`;
    const expr = exprText(inp.terms, inp.ops); const imp = exprText(vs.map((x) => asF(x).replace(MINUS, '-')), inp.ops);
    const fl = [vs[0], vs[1].inverse(), ...vs.slice(2)];
    const flip = xjoin(fl.map(asF)); const rawT = fl.reduce((a, x) => a * N(x), 1), rawB = fl.reduce((a, x) => a * D(x), 1);
    const raw = `${rawT < 0 ? MINUS : ''}${Math.abs(rawT)}/${rawB}`;
    return { right: key(v), rightText: ftxt(v), mistakes,
      slots: { expr, imp, impopt: imp !== expr ? imp : '', flip, raw, simp: raw !== ftxt(v) ? `${raw} = ${ftxt(v)}` : '' } };
  },
};

// ---------------------------------------------------------------- A3.of-amount
B['A3.of-amount'] = {
  draw(L, r) {
    if (L === 1) { const d = int(r, 2, 10); return { frac: `1/${d}`, amount: d * int(r, 2, 10), reverse: false }; }
    const nonUnit = (q, dmax) => { const d = int(q, 3, dmax); const n = pick(q, (z) => int(z, 2, d - 1), (t) => gcd(t, d) === 1); return [n, d]; };
    if (L === 2) { const whole = r() < 0.5; return pick(r, (q) => { const [n, d] = nonUnit(q, 10); return { frac: `${n}/${d}`, amount: int(q, 2, 100), reverse: false }; },
      (x) => { const d = +x.frac.split('/')[1]; return (x.amount % d === 0) === whole; }); }
    if (L === 3) { const whole = r() < 0.3; return pick(r, (q) => { const [n, d] = nonUnit(q, 12); return { frac: `${n}/${d}`, amount: int(q, 20, 1000), reverse: false }; },
      (x) => { const d = +x.frac.split('/')[1]; return (x.amount % d === 0) === whole; }); }
    const [n, d] = nonUnit(r, 12); const m = int(r, 2, 12); return { frac: `${n}/${d}`, amount: n * m, reverse: true };
  },
  build(L, inp) {
    const [n, d] = inp.frac.split('/').map(Number); const a = F(inp.amount);
    if (inp.reverse) { const v = a.mul(F(d, n)); const one = a.div(n);
      return { right: key(v), rightText: ftxt(v), mistakes: [{ index: 2, key: key(a.mul(F(n, d))) }],
        slots: { frac: inp.frac, amt: inp.amount, n, d, one: ftxt(one), times: '' } }; }
    const v = a.mul(F(n, d)); const one = a.div(d);
    return { right: key(v), rightText: ftxt(v), mistakes: [{ index: 0, key: key(a.div(n).mul(d)) }, ...(L >= 2 ? [{ index: 1, key: key(one) }] : [])],
      slots: { frac: inp.frac, amt: inp.amount, n, d, one: ftxt(one), times: n !== 1 ? `${ftxt(one)} × ${n} = ${ftxt(v)}` : '' } };
  },
};

// ---------------------------------------------------------------- A3.express-as-fraction
const UNITS = [['min', 'h', 60], ['cm', 'm', 100], ['g', 'kg', 1000], ['m', 'km', 1000], ['s', 'min', 60], ['mm', 'cm', 10]];
B['A3.express-as-fraction'] = {
  draw(L, r) {
    if (L === 1) { const u = choose(r, ['cm', 'm', 'min', 'kg', 'h', 'g']); const w = int(r, 3, 50), p = int(r, 1, w - 1); return { part: `${p} ${u}`, whole: `${w} ${u}`, fact: '' }; }
    if (L === 2) { const [s, b, k] = choose(r, UNITS.slice(0, 3)); return { part: `${int(r, 1, k - 1)} ${s}`, whole: `1 ${b}`, fact: `1 ${b} = ${k} ${s}` }; }
    if (L === 3) return pick(r, (q) => { const [s, b, k] = choose(q, UNITS); return { part: `${int(q, 1, k - 1)} ${s}`, whole: `1 ${b}`, fact: `1 ${b} = ${k} ${s}` }; },
      (x) => { const k = +x.fact.split(' = ')[1].split(' ')[0]; return k > 10 && gcd(+x.part.split(' ')[0], k) > 1; });
    return pick(r, (q) => { const [s, b, k] = choose(q, UNITS); const m = int(q, 2, 5); return { part: `${int(q, 1, m * k - 1)} ${s}`, whole: `${m} ${b}`, fact: `1 ${b} = ${k} ${s}` }; },
      (x) => +x.part.split(' ')[0] <= 1000);
  },
  build(L, inp) {
    const p = +inp.part.split(' ')[0], wq = +inp.whole.split(' ')[0];
    const k = inp.fact ? +inp.fact.split(' = ')[1].split(' ')[0] : 1; const wu = wq * k; const v = F(p, wu);
    const mistakes = []; if (inp.fact) mistakes.push({ index: 0, key: key(F(p, wq)) }); mistakes.push({ index: 1, key: key(F(wu, p)) });
    const simp = `${p}/${wu}` !== ftxt(v) ? `${p}/${wu} = ${ftxt(v)}` : '';
    return { right: key(v), rightText: ftxt(v), mistakes,
      slots: { pq: inp.part, wq: inp.whole, fact: inp.fact, pu: p, wu, frac: simp || `${p}/${wu}`, simp } };
  },
};

// Map A3 edge cases: the answer is never equal to one of the numbers in the question
for (const id of ['A3.add-like', 'A3.add-unlike', 'A3.add-mixed', 'A3.multiply', 'A3.divide']) {
  const d0 = B[id].draw;
  B[id].draw = (L, r) => pick(r, (q) => d0(L, q), (inp) => { const b = B[id].build(L, inp); return !inp.terms.some((t) => key(parseQ(t)) === b.right || key(parseQ(t).inverse()) === b.right) && !(L <= 2 && !b.right.includes('/')); });
}
// A3.compare L2-3: 8 in 10 (of the unequal pairs) chosen so the bigger-bottom or tops-only rule gives the wrong sign
{ const d0 = B['A3.compare'].draw; B['A3.compare'].draw = (L, r) => { if (L < 2 || L > 3) return d0(L, r); const trap = r() < 0.8;
  return pick(r, (q) => d0(L, q), (inp) => { const b = B['A3.compare'].build(L, inp); return b.right === '=' || !trap || b.mistakes.some((m) => m.key !== b.right); }); }; }
// A3.add-mixed L4: 8 in 10 need a carry (fraction parts make 1 or more) or a borrow (they go below zero with wholes left)
{ const d0 = B['A3.add-mixed'].draw; B['A3.add-mixed'].draw = (L, r) => { if (L !== 4) return d0(L, r); const need = r() < 0.8;
  return pick(r, (q) => d0(L, q), (inp) => !need || B['A3.add-mixed'].build(L, inp).mistakes.some((m) => m.index < 2)); }; }

// ================================================================ MVP wrapper: prompt / answer / solution
// Plain-text maths (the slot style of teaching/A3.json: 3/4, 2 1/4, −, ×, ÷, _) → LaTeX.
export function lx(s) {
  return String(s)
    .replace(/(^|[^\d/])(\d+) (\d+)\/(\d+)/g, (_, p, w, n, d) => `${p}${w}\\tfrac{${n}}{${d}}`)
    .replace(/(^|[^\d/])(\d+) _\/(\d+)/g, (_, p, w, d) => `${p}${w}\\tfrac{\\square}{${d}}`)
    .replace(/(\d+|_)\/(\d+|_)/g, (_, a, b) => `\\frac{${a === '_' ? '\\square' : a}}{${b === '_' ? '\\square' : b}}`)
    .replace(/_/g, '\\square ').replace(/×/g, '\\times ').replace(/÷/g, '\\div ').replace(/−/g, '-').replace(/\s+/g, ' ').trim();
}
// wrap every maths run of a plain-text line in \( \)
export function T(line) {
  return String(line).replace(/(?:−|\()*(?:\d|_)[\d\s/+−×÷=()_,<>]*/g, (run) => {
    let core = run, tail = '', lead = '';
    const mt = core.match(/[\s,]+$/); if (mt) { tail = mt[0]; core = core.slice(0, -tail.length); }
    while (core.endsWith(')') && (core.match(/\(/g) || []).length < (core.match(/\)/g) || []).length) { tail = ')' + tail; core = core.slice(0, -1); }
    while (core.startsWith('(') && (core.match(/\(/g) || []).length > (core.match(/\)/g) || []).length) { lead += '('; core = core.slice(1); }
    const mt2 = core.match(/[\s,=+−×÷]+$/); if (mt2) { tail = mt2[0] + tail; core = core.slice(0, -mt2[0].length); }
    return core ? `${lead}\\(${lx(core)}\\)${tail}` : run;
  });
}
const byL = (o, L) => { if (typeof o === 'string' || Array.isArray(o)) return o; for (const [k, v] of Object.entries(o)) { const [a, b] = k.split('-').map(Number); if (L >= a && L <= (b || a)) return v; } };
const fill = (t, s) => t.replace(/\{(\w+)\}/g, (_, k) => (s[k] === undefined ? '' : String(s[k])));
// Solution lines from a teaching template: drop "?" lines with an empty slot, strip bold, last line "Answer: …".
function sol(tpl, slots, ansTex) {
  const out = [];
  tpl.forEach((t) => {
    if (t.startsWith('?')) { const ks = [...t.matchAll(/\{(\w+)\}/g)].map((x) => x[1]); if (ks.some((k) => !slots[k] && slots[k] !== 0)) return; t = t.slice(1); }
    if (/^Answer: \*\*\{right\}\*\*$/.test(t)) return;
    out.push(T(fill(t.replace(/\*\*/g, ''), slots)));
  });
  out.push(`Answer: \\(${ansTex}\\)`);
  return out;
}
const Q = {
  'A3.equivalent': { q: { '1-2': 'Find the missing number: {q}', '3-4': 'Find the missing numbers: {q}' }, s: ['{q}', '{scale}', '{full}'] },
  'A3.simplify': { q: 'Simplify {f}.', s: ['{f}', 'The HCF of {a} and {b} is {h}', '{divd}', 'Answer: **{right}**'] },
  'A3.improper-to-mixed': { q: 'Write {f} as a mixed number.', s: ['{f}', '?{neg}', '{a} ÷ {b} = {w} remainder {r}', '?Simplify: {rf} = {rs}', 'Answer: **{right}**'] },
  'A3.mixed-to-improper': { q: 'Write {x} as an improper fraction.', s: ['{x}', '?{neg}', '{w} × {d} = {t}', '{t} + {n} = {tn}', 'Answer: **{right}**'] },
  'A3.reciprocal': { q: 'Find the reciprocal of {x}.', s: ['{x}', '?As one fraction: {fopt}', 'Swap top and bottom: {right}'] },
  'A3.common-denom': { q: 'Find the lowest common denominator of {list}.', s: ['Bottoms {bottoms}', 'Multiples of {big}: {multiples}', '{check}, so the LCD is {right}'] },
  'A3.compare': { q: 'Choose <, = or >: {f1} ? {f2}', s: ['{f1} and {f2}', 'Over {n}: {over}', '{f1} {right} {f2}'] },
  'A3.order': { q: 'Put these in order, smallest first: {given}', s: ['{given}', 'Over {n}: {rewritten}', 'Smallest first: {right}'] },
  'A3.add-like': { q: 'Work out {expr}. Give your answer in its simplest form.', s: ['{expr}', 'Tops: {tops} = {s}; keep the {n}: {raw}', '?Simplify: {simp}', 'Answer: **{right}**'] },
  'A3.add-unlike': { q: 'Work out {expr}. Give your answer in its simplest form.', s: ['{expr}', 'The LCD is {L}: {over} = {raw}', '?Simplify: {simp}', 'Answer: **{right}**'] },
  'A3.add-mixed': { q: 'Work out {expr}. Give your answer as a mixed number.', s: { 4: ['{expr}', 'Wholes: {wl}; fractions: {fl}', 'Together: {combine}', 'Answer: **{right}**'],
    '1-3': ['{expr}', '?Borrow 1 whole: {bw}', 'Wholes: {wl}; fractions: {fl}', '?Carry 1: {carry}', 'Answer: **{right}**'] } },
  'A3.multiply': { q: 'Work out {expr}. {give}', s: ['{expr}', '?As fractions: {impopt}', '@mult', '?Simplify: {simp}', 'Answer: **{right}**'] },
  'A3.divide': { q: 'Work out {expr}. Give your answer in its simplest form.', s: ['{expr}', '?As fractions: {impopt}', 'Flip and multiply: {flip} = {raw}', '?Simplify: {simp}', 'Answer: **{right}**'] },
  'A3.of-amount': { q: { 4: '{frac} of a number is {amt}. Find the number.', '1-3': 'Work out {frac} of {amt}.' },
    s: { 4: ['{frac} of the number is {amt}', 'One part: {amt} ÷ {n} = {one}', '{one} × {d} = {right}'], '1-3': ['{frac} of {amt}', 'One part: {amt} ÷ {d} = {one}', '?{times}', 'Answer: **{right}**'] } },
};
const INPUTS = {
  'A3.equivalent': '{chain: string[]} — fractions "a/b" joined by "=", blanks written "_" (e.g. ["3/4","_/20"], ["3/4","_/12","15/_"]); chain[0] is fully known; every item is equal to chain[0]; answer = the blanks left to right',
  'A3.simplify': '{f: string} fraction "a/b" or "-a/b" → f in simplest form',
  'A3.improper-to-mixed': '{f: string} improper fraction "a/b" or "-a/b" → f as a mixed number',
  'A3.mixed-to-improper': '{x: string} mixed number "w n/d" or "-w n/d" (the sign applies to the whole number) → improper fraction',
  'A3.reciprocal': '{x: string} "a/b", "-a/b", whole "n", or mixed "w n/d" / "-w n/d" → 1 ÷ x',
  'A3.common-denom': '{fractions: string[]} "a/b" → LCM of the bottoms',
  'A3.compare': '{f1: string, f2: string} fraction or mixed (may be negative) → "<", "=" or ">" for f1 ? f2',
  'A3.order': '{fractions: string[]} fraction or mixed (may be negative) → the values sorted ascending',
  'A3.add-like': '{terms: string[] "a/b" (same bottom), ops: ("+"|"-")[]} → terms[0] ops[0] terms[1] …, left to right',
  'A3.add-unlike': '{terms: string[] "a/b" or "-a/b", ops: ("+"|"-")[]} → left to right',
  'A3.add-mixed': '{terms: string[] mixed "w n/d", ops: ("+"|"-")[]} → left to right',
  'A3.multiply': '{terms: string[] fraction / mixed / whole, any may be negative} → product of all terms',
  'A3.divide': '{terms: string[] fraction / mixed / whole, any may be negative, ops: ("/"|"*")[]} → left to right (a ÷ b, or a ÷ b × c)',
  'A3.of-amount': '{frac: "n/d", amount: int, reverse: bool} → amount × n/d; reverse: the number whose n/d is amount (amount × d/n)',
  'A3.express-as-fraction': '{part: "p unit", whole: "w unit", fact: "" | "1 BIG = k SMALL"} → p ÷ (w × k) (k = 1 when fact is ""), simplest',
};
const fracAns = (v) => ({ value: key(v), display: texQ(v) });
const mixAns = (v) => ({ value: mixedKey(v), display: texMixed(v) });

export const gens = {};
for (const id of Object.keys(B)) {
  gens[id] = {
    version: 1,
    inputs: INPUTS[id],
    draw: (L, r) => B[id].draw(L, r),
    build(L, inp) {
      const c = B[id].build(L, inp); const s = { ...c.slots, right: c.rightText };
      if (id === 'A3.equivalent') {
        const tmpl = L >= 3; const blanks = c.right.split(',');
        return { prompt: T(fill(byL(Q[id].q, L), s)),
          answer: tmpl ? { value: { boxes: blanks }, display: lx(c.slots.full), params: { pattern: inp.chain.join(' = ') } } : { value: blanks[0], display: blanks[0] },
          solution: sol(Q[id].s, s, tmpl ? lx(c.slots.full) : blanks[0]) };
      }
      if (id === 'A3.express-as-fraction') {
        const [p, pu] = inp.part.split(' '), [w, wu] = inp.whole.split(' '); const v = parseQ(c.right);
        const q = (n, u) => `\\(${n}\\) ${u}`; const factTex = inp.fact ? (([a, b]) => `\\(${a.replace(/ (\S+)$/, '\\text{ $1}')} = ${b.replace(/ (\S+)$/, '\\text{ $1}')}\\)`)(inp.fact.split(' = ')) : '';
        const lines = [`${q(p, pu)} as a fraction of ${q(w, wu)}`];
        if (inp.fact) lines.push(+w === 1 ? factTex : `${factTex}, so ${q(w, wu)} = ${q(s.wu, pu)}`);
        lines.push(`Part over whole: \\(\\frac{${s.pu}}{${s.wu}}\\)`);
        if (s.simp) lines.push(`Simplify: ${T(s.simp)}`);
        lines.push(`Answer: \\(${texQ(v)}\\)`);
        return { prompt: `Write ${q(p, pu)} as a fraction of ${q(w, wu)}.${inp.fact ? ` Use ${factTex}.` : ''} Give your answer in its simplest form.`, answer: fracAns(v), solution: lines };
      }
      let answer;
      if (id === 'A3.improper-to-mixed' || id === 'A3.add-mixed') answer = mixAns(parseQ(c.right));
      else if (id === 'A3.common-denom') answer = { value: c.right, display: c.right };
      else if (id === 'A3.compare') answer = { value: c.right, display: c.right };
      else if (id === 'A3.order') { const v = c.right.split('|'); answer = { value: v, display: lx(c.rightText), params: { n: v.length } }; }
      else if (id === 'A3.of-amount') answer = L === 1 ? { value: c.right, display: c.right } : fracAns(parseQ(c.right));
      else answer = fracAns(parseQ(c.right));
      if (id === 'A3.improper-to-mixed') s.neg = inp.f.startsWith('-') ? `Work with the size ${inp.f.slice(1)}, then put the minus sign back` : '';
      let tpl = byL(Q[id].s, L);
      if (id === 'A3.multiply') tpl = tpl.map((t) => (t === '@mult' ? '' : t));
      let lines = sol(tpl.filter((t) => t !== ''), s, answer.display);
      if (id === 'A3.multiply') lines.splice(lines.length - (s.simp ? 2 : 1), 0, `Multiply tops and bottoms: \\(\\frac{${lx(s.tops)}}{${lx(s.bots)}} = ${lx(s.raw)}\\)`);
      return { prompt: T(fill(byL(Q[id].q, L), s)), answer, solution: lines };
    },
  };
}

// ================================================================ full problems (own solver logic, Topic Map A3 step tables)
const TPL = (pattern) => ({ type: 'template', kind: 'boxes', pattern });
const ANYF = { type: 'fraction', any: true, simplest: false };
const mt = (s) => `\\(${lx(s)}\\)`;
const mixParts = (s) => { const p = parts(s); return { ...p, f: F(p.n, p.d) }; };
const mkMixed = (q, wlo, whi, dmax, dmin = 2) => { const d = int(q, dmin, dmax); return `${int(q, wlo, whi)} ${simplestTop(q, d)}/${d}`; };
const overTxt = (f, l) => overL(f, l);
// steps 1–2 shared by the add/sub chains: LCD, then the fractions whose bottom changes
function lcdSteps(ps) {
  const ds = ps.map((p) => p.d); const l = lcmA(ds); const uniq = [...new Set(ds)];
  const steps = [{ prompt: `Lowest common denominator of ${T(join(uniq.map(String)))}`, subskill: 'A3.common-denom', answer: { value: String(l), display: String(l) } }];
  const ch = []; const seen = new Set();
  for (const p of ps) { const k = `${p.n}/${p.d}`; if (p.d !== l && !seen.has(k)) { seen.add(k); ch.push(p); } }
  if (ch.length) { const pattern = ch.map((p) => `${p.n}/${p.d} = _/${l}`).join(', ');
    steps.push({ prompt: `Fill in: ${T(pattern)}`, subskill: 'A3.equivalent',
      answer: { value: { boxes: ch.map((p) => String(p.n * (l / p.d))) }, display: lx(ch.map((p) => `${p.n}/${p.d} = ${p.n * (l / p.d)}/${l}`).join(', ')), params: TPL(pattern) } }); }
  return { l, steps };
}
const ADD_CTX = ['', 'A fitter cuts three lengths of pipe: {0} m, {1} m and {2} m. What is the total length?', 'A tank is filled with {0} litres, then {1} litres, then {2} litres. How many litres is that in total?', 'A job takes {0} hours, {1} hours and {2} hours on three days. How many hours in total?'];
const SUB_CTX = ['', 'A reel holds {0} m of cable. {1} m is cut off. How many metres are left?', 'A drum holds {0} m of wire. A {1} m length is used. How many metres remain?'];
const ctxFill = (t, terms) => t.replace(/\{(\d)\}/g, (_, i) => mt(terms[+i]));

export const fullProblems = {
  'A3.fp-add-mixed': {
    version: 1,
    inputs: '{terms: string[] mixed "w n/d" (2 at L1–3, 3 at L4), ctx: int (0 bare; ≥1 context, L4)} → sum of the terms, as a mixed number',
    draw(L, r) {
      const ok = (x) => { const ps = x.terms.map(mixParts); const Fs = ps.reduce((a, p) => a.add(p.f), F(0)); const ds = ps.map((p) => p.d);
        if (Fs.d === 1n || new Set(ds).size < 2) return false;
        if (L === 1) return Fs.compare(1) < 0 && ds.some((d) => ds.every((e) => e % d === 0));
        if (L === 2) return Fs.compare(1) > 0;
        if (L === 3) return gcd(ds[0], ds[1]) === 1;
        return true; };
      if (L === 4) return pick(r, (q) => ({ terms: [0, 1, 2].map(() => mkMixed(q, 1, 9, 12)), ctx: int(q, 1, 3) }), ok);
      const [wmax, dmax] = [[5, 6], [10, 6], [20, 12]][L - 1];
      return pick(r, (q) => ({ terms: [mkMixed(q, 1, wmax, dmax), mkMixed(q, 1, wmax, dmax)], ctx: 0 }), ok);
    },
    build(L, { terms, ctx }) {
      const ps = terms.map(mixParts); const { l, steps } = lcdSteps(ps);
      const Fs = ps.reduce((a, p) => a.add(p.f), F(0)); const W = ps.reduce((a, p) => a + p.w, 0); const v = Fs.add(W);
      const sumTxt = ps.map((p) => overTxt(p.f, l)).join(' + ');
      steps.push({ prompt: `${T(sumTxt)} = ?`, subskill: 'A3.add-like', answer: { value: key(Fs), display: lx(overTxt(Fs, l)), params: ANYF } });
      if (Fs.compare(1) >= 0) steps.push({ prompt: `${T(overTxt(Fs, l))} as a mixed number`, subskill: 'A3.improper-to-mixed', answer: { value: mixedKey(Fs), display: texMixed(Fs) } });
      const last = `${ps.map((p) => p.w).join(' + ')} + ${mtxt(Fs)}`;
      steps.push({ prompt: `${T(last)} = ?`, subskill: 'A3.add-mixed', answer: { value: mixedKey(v), display: texMixed(v) } });
      const tail = ' Give your answer as a mixed number in simplest form.';
      const prompt = ctx ? ctxFill(ADD_CTX[ctx], terms) + tail : `Work out ${mt(terms.join(' + '))}.${tail}`;
      return { prompt, steps, answer: { value: mixedKey(v), display: texMixed(v) },
        solution: [mt(terms.join(' + ')), `The LCD is ${l}: fractions ${T(`${sumTxt} = ${overTxt(Fs, l)}`)}`,
          ...(Fs.compare(1) >= 0 ? [`${T(`${overTxt(Fs, l)} = ${mtxt(Fs)}`)}`] : []), `Wholes and fractions: ${T(`${last} = ${mtxt(v)}`)}`, `Answer: \\(${texMixed(v)}\\)`] };
    },
  },
  'A3.fp-sub-mixed': {
    version: 1,
    inputs: '{terms: [a, b] mixed "w n/d", ctx: int (0 bare; ≥1 cable context, L4)} → a − b, as a mixed number',
    draw(L, r) {
      const wantBorrow = L === 2 ? true : L === 1 ? false : r() < 0.7;
      const [wmax, dmax] = [[5, 6], [10, 6], [20, 12], [20, 12]][L - 1];
      return pick(r, (q) => ({ terms: [mkMixed(q, 2, wmax, dmax), mkMixed(q, 1, wmax, dmax)], ctx: L === 4 ? int(q, 1, 2) : 0 }), (x) => {
        const [a, b] = x.terms.map(mixParts); const v = a.f.add(a.w).sub(b.f.add(b.w)); const borrow = a.f.compare(b.f) < 0;
        if (a.d === b.d || v.compare(1) < 0 || v.d === 1n || borrow !== wantBorrow) return false;
        if (L === 1) return a.d % b.d === 0 || b.d % a.d === 0;
        if (L === 3) return gcd(a.d, b.d) === 1;
        return true; });
    },
    build(L, { terms, ctx }) {
      const [a, b] = terms.map(mixParts); const { l, steps } = lcdSteps([a, b]); const v = a.f.add(a.w).sub(b.f.add(b.w));
      const borrow = a.f.compare(b.f) < 0; const t1 = a.n * (l / a.d), t2 = b.n * (l / b.d); const top1 = borrow ? t1 + l : t1; const w1 = borrow ? a.w - 1 : a.w;
      if (borrow) { const pattern = `${a.w} ${t1}/${l} = ${w1} _/${l}`;
        steps.push({ prompt: `Borrow 1 whole: ${T(pattern)}`, subskill: 'A3.add-mixed', answer: { value: { boxes: [String(top1)] }, display: lx(`${a.w} ${t1}/${l} = ${w1} ${top1}/${l}`), params: TPL(pattern) } }); }
      const fd = F(top1 - t2, l);
      steps.push({ prompt: `${T(`${top1}/${l} − ${t2}/${l}`)} = ?`, subskill: 'A3.add-like', answer: { value: key(fd), display: lx(`${top1 - t2}/${l}`), params: ANYF } });
      const last = `${w1} − ${b.w} + ${mtxt(fd)}`;
      steps.push({ prompt: `${T(last)} = ?`, subskill: 'A3.add-mixed', answer: { value: mixedKey(v), display: texMixed(v) } });
      const tail = ' Give your answer as a mixed number in simplest form.';
      return { prompt: ctx ? ctxFill(SUB_CTX[ctx], terms) + tail : `Work out ${mt(`${terms[0]} − ${terms[1]}`)}.${tail}`, steps, answer: { value: mixedKey(v), display: texMixed(v) },
        solution: [mt(`${terms[0]} − ${terms[1]}`), `The LCD is ${l}: ${T(`${a.w} ${t1}/${l} − ${b.w} ${t2}/${l}`)}`,
          ...(borrow ? [`Borrow 1 whole: ${T(`${a.w} ${t1}/${l} = ${w1} ${top1}/${l}`)}`] : []),
          `Fractions: ${T(`${top1}/${l} − ${t2}/${l} = ${top1 - t2}/${l}`)}; wholes and fractions: ${T(`${last} = ${mtxt(v)}`)}`, `Answer: \\(${texMixed(v)}\\)`] };
    },
  },
  'A3.fp-mult-div-mixed': {
    version: 1,
    inputs: '{terms: string[] mixed "w n/d" / "-w n/d" or whole "k", ops: ("/"|"*")[]} → worked left to right (a ÷ b, or a ÷ b × c at L4), as a mixed number',
    draw(L, r) {
      const gen = (q) => {
        if (L === 1) return { terms: [mkMixed(q, 1, 3, 6), `${int(q, 2, 9)}`], ops: ['/'] };
        if (L === 2) return { terms: [mkMixed(q, 1, 3, 8), mkMixed(q, 1, 3, 8)], ops: ['/'] };
        if (L === 3) return { terms: [mkMixed(q, 1, 5, 12), mkMixed(q, 1, 5, 12)], ops: ['/'] };
        return { terms: [0, 1, 2].map(() => (q() < 0.35 ? '-' : '') + mkMixed(q, 1, 3, 9)), ops: ['/', '*'] };
      };
      return pick(r, gen, (x) => { const vs = x.terms.map(parseQ); const v = evalLR(vs, x.ops);
        return v.d !== 1n && !vs.some((t) => t.equals(v) || t.inverse().equals(v)) && (L !== 2 || v.compare(1) > 0); });
    },
    build(L, { terms, ops }) {
      const vs = terms.map(parseQ); const v = evalLR(vs, ops); const steps = [];
      const mixedI = terms.map((t, i) => i).filter((i) => isMixed(terms[i]));
      const pattern = mixedI.map((i) => `${show(terms[i])} = _`).join(', ');
      steps.push({ prompt: `As improper fractions: ${T(pattern)}`, subskill: 'A3.mixed-to-improper',
        answer: { value: { boxes: mixedI.map((i) => key(vs[i])) }, display: lx(mixedI.map((i) => `${show(terms[i])} = ${ftxt(vs[i])}`).join(', ')), params: TPL(pattern) } });
      const impTxt = exprText(vs.map((x) => key(x)), ops);
      steps.push({ prompt: `${T(impTxt)} = ?`, subskill: 'A3.divide', answer: { value: key(v), display: texQ(v) } });
      if (v.abs().compare(1) > 0) steps.push({ prompt: `${T(ftxt(v))} as a mixed number`, subskill: 'A3.improper-to-mixed', answer: { value: mixedKey(v), display: texMixed(v) } });
      const flip = [vs[0], vs[1].inverse(), ...vs.slice(2)].map(ftxt).map(br).join(' × ');
      return { prompt: `Work out ${T(exprText(terms, ops))}. Give your answer as a mixed number in simplest form.`, steps, answer: { value: mixedKey(v), display: texMixed(v) },
        solution: [T(exprText(terms, ops)), `As improper fractions: ${T(impTxt)}`, `Flip the divisor and multiply: ${T(`${flip} = ${ftxt(v)}`)}`,
          ...(v.abs().compare(1) > 0 ? [`As a mixed number: ${T(mtxt(v))}`] : []), `Answer: \\(${texMixed(v)}\\)`] };
    },
  },
  'A3.fp-of-amount-word': {
    version: 1,
    inputs: '{amount: int, fracs: string[] "n/d" (2 stages at L1–3, 3 at L4), ctx: int} → left = amount; for each frac: used = frac × left, left = left − used; answer = final left',
    draw(L, r) {
      const n = L === 4 ? 3 : 2;
      return pick(r, (q) => {
        const fracs = []; for (let i = 0; i < n; i++) { const d = int(q, 2, L <= 2 ? 10 : 12); const t = L === 1 ? 1 : pick(q, (z) => int(z, 1, d - 1), (x) => gcd(x, d) === 1); fracs.push(`${t}/${d}`); }
        return { amount: int(q, L === 1 ? 20 : 30, L <= 2 ? 200 : 1000), fracs, ctx: int(q, 0, 2) };
      }, (x) => { let left = x.amount; for (const f of x.fracs) { const u = F(f).mul(left); if (u.d !== 1n) return false; const nx = left - Number(u.n);
          if (L === 1 && String(left).padStart(4, '0').split('').some((dg, i) => +dg < +String(Number(u.n)).padStart(4, '0')[i])) return false; left = nx; }
        return left > 0 && (L === 1 || x.fracs.some((f) => !f.startsWith('1/'))); });
    },
    build(L, { amount, fracs, ctx }) {
      const [thing, unit, unitWord] = [['A reel holds {a} m of cable.', 'm', 'metres'], ['A tank holds {a} litres of water.', 'litres', 'litres'], ['A store has {a} bolts.', 'bolts', 'bolts']][ctx];
      const days = ['Monday', 'Tuesday', 'Wednesday']; const verb = ctx === 2 ? 'sold' : 'used';
      const parts2 = fracs.map((f, i) => (i === 0 ? `${mt(f)} is ${verb} on ${days[i]}` : `${mt(f)} of what is left on ${days[i]}`));
      const prompt = `${thing.replace('{a}', `\\(${amount}\\)`)} ${parts2.slice(0, -1).join(', ')} and ${parts2[parts2.length - 1]}. How many ${unitWord} are left?`;
      const steps = []; const sol = []; let left = amount;
      fracs.forEach((f, i) => { const u = Number(F(f).mul(left).n); const nx = left - u;
        steps.push({ prompt: `${verb[0].toUpperCase() + verb.slice(1)} on ${days[i]}: ${mt(f)} of \\(${left}\\)`, subskill: 'A3.of-amount', answer: { value: String(u), display: String(u) } });
        steps.push({ prompt: `Left after ${days[i]}: \\(${left} - ${u}\\)`, subskill: 'A1.subtract', answer: { value: String(nx), display: String(nx) } });
        sol.push(`${days[i]}: ${mt(f)} of \\(${left}\\) is \\(${u}\\), leaving \\(${left} - ${u} = ${nx}\\)`); left = nx; });
      const disp = `${left}\\text{ ${unit}}`;
      return { prompt, steps, answer: { value: String(left), display: disp }, solution: [`Start with \\(${amount}\\)`, ...sol, `Answer: \\(${disp}\\)`] };
    },
  },
};
