// B16 Expanding and dividing polynomials (Topic Map v5.1 B16). Contract §3. No calculator.
// Also exports the small exact polynomial toolkit (terms {c: Fraction, x, y}) used by B17 and B18.
import { F, key, texQ, gcd } from '../core/num.js';
import { int, choose, pick } from '../core/rng.js';

// ------------------------------------------------------------------ polynomial toolkit
// A polynomial is an array of terms {c: Fraction, x: power of x, y: power of y}. Generation is exact.
export const T = (c, x = 0, y = 0) => ({ c: F(c), x, y });
export function norm(p) {
  const m = new Map();
  for (const t of p) { const k = `${t.x},${t.y}`; m.set(k, m.has(k) ? { ...m.get(k), c: m.get(k).c.add(t.c) } : { ...t, c: F(t.c) }); }
  return [...m.values()].filter((t) => !t.c.equals(0)).sort((a, b) => (b.x + b.y) - (a.x + a.y) || b.x - a.x);
}
export const padd = (p, q) => norm([...p, ...q]);
export const pneg = (p) => p.map((t) => ({ ...t, c: t.c.neg() }));
export const psub = (p, q) => padd(p, pneg(q));
export const pmul = (p, q) => norm(p.flatMap((a) => q.map((b) => ({ c: a.c.mul(b.c), x: a.x + b.x, y: a.y + b.y }))));
export const pscale = (p, k) => norm(p.map((t) => ({ ...t, c: t.c.mul(F(k)) })));
export const pprod = (ps) => ps.reduce((a, b) => pmul(a, b), [T(1)]);
export const peq = (p, q) => psub(p, q).length === 0;
// coefficients high → low in x, e.g. [1, 0, -7, 6] → x³ − 7x + 6
export const fromCoeffs = (cs) => norm(cs.map((c, i) => T(c, cs.length - 1 - i)));
export const coeffOf = (p, x, y = 0) => { const t = p.find((u) => u.x === x && u.y === y); return t ? t.c : F(0); };
export const deg = (p) => (p.length ? Math.max(...p.map((t) => t.x)) : -1);
// linear factor a·x + b (or a·x + b·y when two letters)
export const lin = (a, b, two = false) => norm([T(a, 1, 0), T(b, 0, two ? 1 : 0)]);

const monoMath = (t) => [t.x ? (t.x === 1 ? 'x' : `x^${t.x}`) : '', t.y ? (t.y === 1 ? 'y' : `y^${t.y}`) : ''].filter(Boolean).join('*');
const monoTex = (t) => (t.x ? (t.x === 1 ? 'x' : `x^{${t.x}}`) : '') + (t.y ? (t.y === 1 ? 'y' : `y^{${t.y}}`) : '');
// math.js text in the order given (call norm first for standard order). ASCII minus.
export function pMath(p) {
  if (!p.length) return '0';
  return p.map((t, i) => {
    const neg = t.c.s < 0n; const a = t.c.abs(); const m = monoMath(t);
    let body;
    if (!m) body = a.toFraction();
    else if (a.equals(1)) body = m;
    else body = (a.d === 1n ? a.toFraction() : `(${a.toFraction()})`) + '*' + m;
    return i === 0 ? (neg ? '-' : '') + body : (neg ? ' - ' : ' + ') + body;
  }).join('');
}
// LaTeX in the order given
export function pTex(p) {
  if (!p.length) return '0';
  return p.map((t, i) => {
    const neg = t.c.s < 0n; const a = t.c.abs(); const m = monoTex(t);
    const body = !m ? texQ(a) : a.equals(1) ? m : texQ(a) + m;
    return i === 0 ? (neg ? '-' : '') + body : (neg ? ' - ' : ' + ') + body;
  }).join('');
}
export const br = (p) => `(${pTex(p)})`;
export const brM = (p) => `(${pMath(p)})`;
// a single term as LaTeX, e.g. 3x, -2y, 5
export const tTex = (t) => pTex([t]);
// signed number for LaTeX after an operator: (−3)
export const sg = (n) => (F(n).s < 0n ? `(${texQ(F(n))})` : texQ(F(n)));
// a box value for a letter term: 3, -2y, y, -y, 4y^2
export function boxTerm(c, ypow = 0) {
  c = F(c); if (!ypow) return key(c);
  const v = ypow === 1 ? 'y' : `y^${ypow}`;
  if (c.equals(1)) return v; if (c.equals(-1)) return '-' + v;
  return key(c) + v;
}
export const nz = (r, lo, hi) => pick(r, (q) => int(q, lo, hi), (v) => v !== 0);
export const ans = (value, display, params) => (params ? { value, display, params } : { value, display });
export const fin = (lines, display) => [...lines, `Answer: \\(${display}\\)`];
export function shuffle(r, arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = int(r, 0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// terms given as [c, x, y] arrays (plain JSON inputs) → polynomial in the order given (no merging)
export const fromArr = (arr) => arr.map(([c, x, y]) => T(c, x || 0, y || 0));
export const toArr = (p) => p.map((t) => [Number(t.c.s * t.c.n) / Number(t.c.d), t.x, t.y]);

// ------------------------------------------------------------------ B16.add-sub
const randPoly = (r, monos, lo, hi, nTerms, posOnly) => {
  const ms = shuffle(r, monos).slice(0, nTerms).sort((a, b) => (b[0] + b[1]) - (a[0] + a[1]) || b[0] - a[0]);
  return ms.map(([x, y]) => [posOnly ? int(r, lo, hi) : nz(r, lo, hi), x, y]);
};
const gAddSub = {
  version: 1,
  inputs: '{p: [c, xPow, yPow][], q: [c, xPow, yPow][], op: "+"|"-"} — the expression (p) op (q), terms in display order',
  draw(L, r) {
    return pick(r, (q) => {
      let p, s, op;
      if (L === 1) {
        const monos = choose(q, [[[1, 0], [0, 0]], [[2, 0], [1, 0], [0, 0]]]);
        p = randPoly(q, monos, 1, 9, 2, true); s = randPoly(q, monos, 1, 9, 2, true); op = '+';
      } else if (L === 2) {
        const monos = [[2, 0], [1, 0], [0, 0]];
        p = randPoly(q, monos, -9, 9, int(q, 2, 3)); s = randPoly(q, monos, -9, 9, int(q, 2, 3)); op = choose(q, ['+', '-', '-']);
      } else if (L === 3) {
        const monos = [[2, 0], [1, 1], [0, 2], [1, 0], [0, 1], [0, 0]];
        p = randPoly(q, monos, -9, 9, 3); s = randPoly(q, monos, -9, 9, 3); op = choose(q, ['+', '-', '-']);
        if (Math.abs(p[0][0]) === 1) p[0][0] = p[0][0] * int(q, 2, 6);
      } else {
        const monos = [[3, 0], [2, 0], [1, 0], [0, 0]];
        p = randPoly(q, monos, -9, 9, 3); s = randPoly(q, monos, -9, 9, 3); op = '-';
        if (p[0][1] !== 3) p[0] = [p[0][0], 3, 0];
      }
      return { p, q: s, op };
    }, (x) => {
      const P = norm(fromArr(x.p)), Q = norm(fromArr(x.q));
      const res = x.op === '+' ? padd(P, Q) : psub(P, Q);
      const shared = P.filter((t) => Q.some((u) => u.x === t.x && u.y === t.y)).length;
      return P.length === x.p.length && Q.length === x.q.length && res.length >= 2 && shared >= 1;
    });
  },
  build(L, x) {
    const P = fromArr(x.p), Q = fromArr(x.q);
    const R = x.op === '+' ? padd(P, Q) : psub(P, Q);
    const Qs = x.op === '+' ? Q : pneg(Q);
    const expr = `${br(P)} ${x.op === '+' ? '+' : '-'} ${br(Q)}`;
    const lines = [];
    lines.push(x.op === '+' ? `Remove the brackets: \\(${pTex([...P, ...Qs])}\\)`
      : `The minus changes the sign of every term in the second bracket: \\(${pTex([...P, ...Qs])}\\)`);
    const coll = norm([...P, ...Qs]).map((t) => {
      const like = [...P, ...Qs].filter((u) => u.x === t.x && u.y === t.y);
      return like.length > 1 ? `\\(${pTex(like)} = ${tTex(t)}\\)` : null;
    }).filter(Boolean);
    const cancelled = [...P, ...Qs].filter((t) => !R.some((u) => u.x === t.x && u.y === t.y));
    const zeroMs = [...new Set(cancelled.map((t) => `${t.x},${t.y}`))].map((k) => [...P, ...Qs].filter((u) => `${u.x},${u.y}` === k));
    const zl = zeroMs.map((like) => `\\(${pTex(like)} = 0\\)`);
    lines.push(`Collect like terms: ${[...coll, ...zl].join(', ')}`);
    return { prompt: `Simplify \\(${expr}\\).`, answer: ans(pMath(R), pTex(R)), solution: fin(lines, pTex(R)) };
  },
};

// ------------------------------------------------------------------ B16.double-brackets
const gDouble = {
  version: 1,
  inputs: '{f: [a, b, c, d], two: bool, rev: bool} — (a·x + b·u)(c·x + d·u) with u = y when two, else u = 1; rev writes the first bracket as (b·u + a·x)',
  draw(L, r) {
    if (L === 1) return { f: [1, int(r, 1, 9), 1, int(r, 1, 9)], two: false, rev: false };
    if (L === 2) return pick(r, (q) => ({ f: [1, nz(q, -9, 9), 1, nz(q, -9, 9)], two: false, rev: false }), (x) => x.f[1] < 0 || x.f[3] < 0);
    if (L === 3) {
      if (r() < 0.5) return pick(r, (q) => ({ f: [int(q, 1, 5), nz(q, -9, 9), int(q, 1, 5), nz(q, -9, 9)], two: false, rev: false }), (x) => x.f[0] * x.f[2] > 1);
      return { f: [1, nz(r, -6, 6), 1, nz(r, -6, 6)], two: true, rev: false };
    }
    const two = r() < 0.5;
    return pick(r, (q) => ({ f: [nz(q, -5, 5), nz(q, -9, 9), int(q, 1, 5), nz(q, -9, 9)], two, rev: !two }), (x) => Math.abs(x.f[0] * x.f[2]) > 1 && (x.rev ? x.f[0] < 0 && x.f[1] > 0 : x.f[0] > 0));
  },
  build(L, x) {
    const [a, b, c, d] = x.f; const u = x.two ? 1 : 0;
    const A = T(a, 1), B = T(b, 0, u), C = T(c, 1), D = T(d, 0, u);
    const P1 = x.rev ? [B, A] : [A, B], P2 = [C, D];
    const R = pmul(P1, P2);
    const prods = [[A, C], [A, D], [B, C], [B, D]].map(([s, t]) => ({ s, t, p: pmul([s], [t])[0] }));
    const four = prods.map((z) => z.p);
    const lines = [
      `Multiply each term in the first bracket by each term in the second: ${prods.map((z) => `\\(${sg1(z.s)} \\times ${sg1(z.t)} = ${tTex(z.p)}\\)`).join(', ')}`,
      `Add the four products: \\(${pTex(four)}\\)`,
    ];
    const mid = [four[1], four[2]];
    const midSum = norm(mid);
    lines.push(`Collect the middle terms: \\(${pTex(mid)} = ${midSum.length ? pTex(midSum) : '0'}\\)`);
    return { prompt: `Expand and simplify \\(${br(P1)}${br(P2)}\\).`, answer: ans(pMath(R), pTex(R)), solution: fin(lines, pTex(R)) };
  },
};
// a term inside a product line: negative terms in brackets
function sg1(t) { const s = tTex(t); return t.c.s < 0n ? `(${s})` : s; }

// ------------------------------------------------------------------ B16.special-products
const gSpecial = {
  version: 1,
  inputs: '{kind: "sq+"|"sq-"|"diff", a: int > 0, b: int > 0, two: bool} — sq+: (a·x + b·u)², sq-: (a·x − b·u)², diff: (a·x + b·u)(a·x − b·u); u = y when two, else 1',
  draw(L, r) {
    if (L === 1) return { kind: 'sq+', a: 1, b: int(r, 1, 12), two: false };
    if (L === 2) return { kind: choose(r, ['sq-', 'sq-', 'diff']), a: 1, b: int(r, 1, 12), two: false };
    if (L === 3) return pick(r, (q) => ({ kind: choose(q, ['sq+', 'sq-', 'diff']), a: int(q, 2, 5), b: int(q, 1, 9), two: false }), (x) => gcd(x.a, x.b) === 1);
    return pick(r, (q) => ({ kind: choose(q, ['sq+', 'sq-', 'diff']), a: int(q, 1, 6), b: int(q, 1, 6), two: true }), (x) => x.a * x.b > 1 && gcd(x.a, x.b) === 1);
  },
  build(L, x) {
    const u = x.two ? 1 : 0;
    const p = T(x.a, 1), qq = T(x.b, 0, u), qm = T(-x.b, 0, u);
    const P1 = [p, x.kind === 'sq-' ? qm : qq];
    const P2 = x.kind === 'diff' ? [p, qm] : P1;
    const R = pmul(P1, P2);
    const shown = x.kind === 'diff' ? `${br(P1)}${br(P2)}` : `${br(P1)}^2`;
    const pT = tTex(p), qT = tTex(qq), p2 = tTex(pmul([p], [p])[0]), q2 = tTex(pmul([qq], [qq])[0]);
    let lines;
    if (x.kind === 'diff') {
      lines = [`Use \\((p + q)(p - q) = p^2 - q^2\\) with \\(p = ${pT}\\) and \\(q = ${qT}\\)`,
        `\\(p^2 = ${p2}\\) and \\(q^2 = ${q2}\\); the middle terms \\(${tTex(pmul([p], [qm])[0])}\\) and \\(+${tTex(pmul([qq], [p])[0])}\\) cancel`];
    } else {
      const twoPQ = pmul([T(2)], pmul([p], [qq]))[0];
      const plus = x.kind === 'sq+';
      lines = [`Use \\((p ${plus ? '+' : '-'} q)^2 = p^2 ${plus ? '+' : '-'} 2pq + q^2\\) with \\(p = ${pT}\\) and \\(q = ${qT}\\)`,
        `\\(p^2 = ${p2}\\), \\(2pq = 2 \\times ${pT} \\times ${qT} = ${tTex(twoPQ)}\\), \\(q^2 = ${q2}\\)`];
    }
    return { prompt: `Expand and simplify \\(${shown}\\).`, answer: ans(pMath(R), pTex(R)), solution: fin(lines, pTex(R)) };
  },
};

// ------------------------------------------------------------------ B16.triple-brackets
const gTriple = {
  version: 1,
  inputs: '{f: [[a, b], [c, d], [e, g]], form: "plain"|"sq"|"cube"} — (a·x + b)(c·x + d)(e·x + g); form sq shows (a·x + b)²(e·x + g) (needs f[0] = f[1]), cube shows (a·x + b)³ (all three equal)',
  draw(L, r) {
    if (L === 1) return { f: [[1, int(r, 1, 5)], [1, int(r, 1, 5)], [1, int(r, 1, 5)]], form: 'plain' };
    if (L === 2) return pick(r, (q) => ({ f: [[1, nz(q, -6, 6)], [1, nz(q, -6, 6)], [1, nz(q, -6, 6)]], form: 'plain' }), (x) => x.f.some((t) => t[1] < 0));
    if (L === 3) { const f = [[1, nz(r, -6, 6)], [1, nz(r, -6, 6)], [1, nz(r, -6, 6)]]; f[int(r, 0, 2)][0] = int(r, 2, 3); return { f, form: 'plain' }; }
    const k = int(r, 0, 2);
    if (k === 0) { const b = nz(r, -4, 4); return { f: [[1, b], [1, b], [1, b]], form: 'cube' }; }
    if (k === 1) { const b = nz(r, -5, 5); return { f: [[1, b], [1, b], [1, nz(r, -6, 6)]], form: 'sq' }; }
    return pick(r, (q) => ({ f: [[int(q, 2, 3), nz(q, -5, 5)], [int(q, 2, 3), nz(q, -5, 5)], [1, nz(q, -6, 6)]], form: 'plain' }), () => true);
  },
  build(L, x) {
    const Fs = x.f.map(([a, b]) => lin(a, b));
    const AB = pmul(Fs[0], Fs[1]); const R = pmul(AB, Fs[2]);
    const shown = x.form === 'cube' ? `${br(Fs[0])}^3` : x.form === 'sq' ? `${br(Fs[0])}^2${br(Fs[2])}` : Fs.map(br).join('');
    const C = Fs[2];
    const partX = pmul(AB, [C[0]]), partC = pmul(AB, C.slice(1));
    const lines = [
      `${x.form === 'plain' ? 'Expand the first two brackets' : `Write it as \\(${br(Fs[0])}${br(Fs[0])}\\) first and expand`}: \\(${br(Fs[0])}${br(Fs[1])} = ${pTex(AB)}\\)`,
      `Multiply every term by \\(${tTex(C[0])}\\): \\(${pTex(partX)}\\); and by \\(${tTex(C[1])}\\): \\(${pTex(partC)}\\)`,
      `Collect like terms: \\(${pTex([...partX, ...partC])} = ${pTex(R)}\\)`,
    ];
    return { prompt: `Expand and simplify \\(${shown}\\).`, answer: ans(pMath(R), pTex(R)), solution: fin(lines, pTex(R)) };
  },
};

// ------------------------------------------------------------------ B16.long-division
const supN = (n) => (n === 1 ? 'x' : n === 2 ? 'x²' : n === 3 ? 'x³' : `x^${n}`);
const coeffPattern = (n) => Array.from({ length: n + 1 }, (_, i) => (n - i ? `_${supN(n - i)}` : '_')).join(' + ');
export function polyDivide(N, D) { // exact long division of polynomials in x → {q, r, steps}
  let rem = norm(N); const q = []; const steps = []; const dd = deg(D), lc = coeffOf(D, dd);
  while (rem.length && deg(rem) >= dd) {
    const k = deg(rem) - dd; const c = coeffOf(rem, deg(rem)).div(lc);
    const t = T(c, k); q.push(t);
    const sub = pmul([t], D); const before = rem; rem = psub(rem, sub);
    steps.push({ lead: coeffOf(before, deg(before)), ldeg: deg(before), t, sub, rem });
  }
  return { q: norm(q), r: rem, steps };
}
const gLongDiv = {
  version: 1,
  inputs: '{num: int[] (dividend coefficients, highest power of x first, zeros for missing powers), den: int[] (divisor coefficients, highest first)}',
  draw(L, r) {
    let den, qc, rc;
    if (L === 1) { den = [1, int(r, 1, 6)]; qc = Array.from({ length: int(r, 2, 3) }, () => int(r, 1, 6)); qc[0] = 1; rc = [choose(r, [0, 0, int(r, 1, 9)])]; }
    else if (L === 2) { den = [1, nz(r, -7, 7)]; qc = Array.from({ length: int(r, 2, 3) }, () => int(r, -6, 6)); qc[0] = int(r, 1, 3); rc = [int(r, -9, 9)]; }
    else if (L === 3) { den = [int(r, 2, 3), nz(r, -5, 5)]; if (gcd(den[0], den[1]) !== 1) den[1] = den[1] > 0 ? 1 : -1; qc = Array.from({ length: int(r, 2, 3) }, () => int(r, -5, 5)); qc[0] = int(r, 1, 3); rc = [int(r, -9, 9)]; }
    else if (r() < 0.5) { // missing terms, linear divisor
      return pick(r, (q) => { const d = [1, nz(q, -5, 5)]; const qq = [1, int(q, -6, 6), int(q, -9, 9)]; const R0 = int(q, -9, 9);
        const N = padd(pmul(fromCoeffs(qq), fromCoeffs(d)), [T(R0)]); return { num: [3, 2, 1, 0].map((k) => Number(coeffOf(N, k).n) * Number(coeffOf(N, k).s)), den: d }; },
      (x) => x.num.slice(1).some((v) => v === 0));
    } else { den = [1, int(r, -4, 4), nz(r, -5, 5)]; qc = [int(r, 1, 2), int(r, -5, 5), int(r, -6, 6)]; rc = [nz(r, -6, 6), int(r, -9, 9)]; }
    const N = padd(pmul(fromCoeffs(qc), fromCoeffs(den)), fromCoeffs(rc));
    const dg = deg(N);
    return { num: Array.from({ length: dg + 1 }, (_, i) => { const c = coeffOf(N, dg - i); return Number(c.s * c.n); }), den };
  },
  build(L, x) {
    const N = fromCoeffs(x.num), D = fromCoeffs(x.den);
    const { q, r: R, steps } = polyDivide(N, D);
    const qd = deg(N) - deg(D), rd = deg(D) - 1;
    const qCo = Array.from({ length: qd + 1 }, (_, i) => coeffOf(q, qd - i));
    const rCo = Array.from({ length: rd + 1 }, (_, i) => coeffOf(R, rd - i));
    const pattern = `quotient ${coeffPattern(qd)}, remainder ${coeffPattern(rd)}`;
    const value = { boxes: [...qCo, ...rCo].map(key) };
    const missing = x.num.some((c) => c === 0);
    const lines = [];
    if (missing) lines.push(`Write the missing powers with 0: \\(${zeroTex(x.num)}\\)`);
    for (const s of steps) lines.push(`\\(${tTex(T(s.lead, s.ldeg))} \\div ${tTex(D[0])} = ${tTex(s.t)}\\); subtract \\(${tTex(s.t)}${br(D)} = ${pTex(s.sub)}\\), leaving \\(${pTex(s.rem)}\\)`);
    const disp = `\\text{quotient } ${pTex(q)},\\ \\text{remainder } ${pTex(R)}`;
    while (lines.length > 4) lines.splice(lines.length - 2, 1); // keep at most 5 lines before the answer (quartic cases)
    return {
      prompt: `Divide \\(${pTex(N)}\\) by \\(${pTex(D)}\\). Give the quotient and the remainder. Fill every box: type 0 for a power that is missing and 1 for a coefficient of 1.`,
      answer: ans(value, disp, { pattern }), solution: fin(lines, disp),
    };
  },
};
// dividend with its zero coefficients shown: x^3 + 0x^2 - 7x + 6
function zeroTex(cs) {
  const n = cs.length - 1;
  return cs.map((c, i) => {
    const k = n - i; const m = k ? (k === 1 ? 'x' : `x^{${k}}`) : '';
    const a = Math.abs(c); const body = c === 0 ? `0${m}` : a === 1 && m ? m : `${a}${m}`;
    return i === 0 ? (c < 0 ? '-' : '') + body : (c < 0 ? ' - ' : ' + ') + body;
  }).join('');
}

export const gens = {
  'B16.add-sub': gAddSub, 'B16.double-brackets': gDouble, 'B16.special-products': gSpecial,
  'B16.triple-brackets': gTriple, 'B16.long-division': gLongDiv,
};

// ------------------------------------------------------------------ B16.fp-expand
const fpExpand = {
  version: 1,
  inputs: '{f: [a, b, c, d], g: [p, e], kind: "sq"|"diff"} — (a·x + b)(c·x + d) − S, where S = (p·x + e)² (kind sq) or (p·x + e)(p·x − e) (kind diff)',
  draw(L, r) {
    return pick(r, (q) => {
      if (L === 1) return { f: [1, int(q, 1, 9), 1, int(q, 1, 9)], g: [1, int(q, 1, 6)], kind: 'sq' };
      if (L === 2) return { f: [1, nz(q, -9, 9), 1, nz(q, -9, 9)], g: [1, nz(q, -6, 6)], kind: 'sq' };
      if (L === 3) return { f: [int(q, 1, 3), nz(q, -9, 9), int(q, 1, 3), nz(q, -9, 9)], g: [1, nz(q, -6, 6)], kind: 'sq' };
      return { f: [int(q, 1, 4), nz(q, -9, 9), int(q, 1, 4), nz(q, -9, 9)], g: [int(q, 1, 3), nz(q, -6, 6)], kind: choose(q, ['sq', 'sq', 'diff']) };
    }, (x) => {
      const A = pmul(lin(x.f[0], x.f[1]), lin(x.f[2], x.f[3]));
      const S = x.kind === 'sq' ? pmul(lin(...x.g), lin(...x.g)) : pmul(lin(x.g[0], Math.abs(x.g[1])), lin(x.g[0], -Math.abs(x.g[1])));
      const R = psub(A, S); return deg(R) >= 1 && R.length >= 2 && (L < 3 || x.f[0] * x.f[2] > 1);
    });
  },
  build(L, x) {
    const P1 = lin(x.f[0], x.f[1]), P2 = lin(x.f[2], x.f[3]);
    const e = x.kind === 'diff' ? Math.abs(x.g[1]) : x.g[1];
    const G1 = lin(x.g[0], e), G2 = x.kind === 'diff' ? lin(x.g[0], -e) : G1;
    const A = pmul(P1, P2), S = pmul(G1, G2), R = psub(A, S);
    const sTex = x.kind === 'diff' ? `${br(G1)}${br(G2)}` : `${br(G1)}^2`;
    const steps = [
      { prompt: `Expand \\(${br(P1)}${br(P2)}\\).`, subskill: 'B16.double-brackets', answer: ans(pMath(A), pTex(A)) },
      { prompt: `Expand \\(${sTex}\\).`, subskill: 'B16.special-products', answer: ans(pMath(S), pTex(S)) },
      { prompt: `Work out \\(${br(A)} - ${br(S)}\\) and simplify.`, subskill: 'B16.add-sub', answer: ans(pMath(R), pTex(R)) },
    ];
    return {
      prompt: `Expand and simplify \\(${br(P1)}${br(P2)} - ${sTex}\\).`, steps, answer: ans(pMath(R), pTex(R)),
      solution: [`\\(${br(P1)}${br(P2)} = ${pTex(A)}\\)`, `\\(${sTex} = ${pTex(S)}\\)`,
        `Subtract, changing every sign of the second: \\(${pTex([...A, ...pneg(S)])}\\)`, `Answer: \\(${pTex(R)}\\)`],
    };
  },
};
export const fullProblems = { 'B16.fp-expand': fpExpand };
