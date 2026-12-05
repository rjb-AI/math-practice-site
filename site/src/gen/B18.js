// B18 Quadratic equations (Topic Map v5.1 B18). Contract §3.
// No calculator, except B18.formula and B18.form-solve (calc). Rounded roots are worked exactly: √D is bracketed
// with BigInt integer square roots to 25+ digits, and both ends must round to the same 3 sf value.
import { F, key, texQ, gcd, roundSf } from '../core/num.js';
import { int, choose, pick } from '../core/rng.js';
import { T, norm, pmul, psub, pTex, br, nz, ans, fin, fromCoeffs, coeffOf } from './B16.js';

// ------------------------------------------------------------------ helpers
export function isqrt(n) { n = BigInt(n); if (n < 2n) return n; let x = n, y = (x + 1n) / 2n; while (y < x) { x = y; y = (x + n / x) / 2n; } return x; }
export const isSquare = (n) => n >= 0 && isqrt(n) ** 2n === BigInt(n);
// n = k²·m with m square-free (n > 0)
export function sqf(n) { let k = 1, m = n; for (let d = 2; d * d <= m; d++) while (m % (d * d) === 0) { m /= d * d; k *= d; } return [k, m]; }
// (−b + s·√D)/(2a) rounded to sf significant figures, exactly (D > 0 not a perfect square)
export function rootSf(a, b, c, s, sf = 3) {
  const D = BigInt(b * b - 4 * a * c);
  for (let P = 25; P < 200; P += 25) {
    const S = isqrt(D * 10n ** BigInt(2 * P)); const den = BigInt(2 * a) * 10n ** BigInt(P); const nb = BigInt(-b) * 10n ** BigInt(P);
    const r1 = roundSf(F(nb + BigInt(s) * S, den), sf), r2 = roundSf(F(nb + BigInt(s) * (S + 1n), den), sf);
    if (r1 === r2) return r1;
  }
  throw new Error('rootSf: could not settle the rounding');
}
const quadTex = (a, b, c, v = 'x') => pTex(norm([T(a, 2), T(b, 1), T(c, 0)])).replace(/x/g, v);
const sideTex = (cs) => { const p = fromCoeffs(cs); return p.length ? pTex(p) : '0'; };
const par = (n) => (n < 0 ? `(${n})` : `${n}`);
const qtex = (f) => texQ(F(f));
const ptTex = (x, y) => `(${texQ(x)}, ${texQ(y)})`;
// bracket factor for a root n/m (m > 0): (mx − n); root 0 → x
function rootFactor(rt) { const m = Number(rt.d), n = Number(rt.s * rt.n); if (n === 0) return 'x'; return br(norm([T(m, 1), T(-n)])); }
// "x = 3 or x = −2" (LaTeX)
const orList = (vals, v = 'x') => vals.map((t) => `${v} = ${t}`).join(' \\text{ or } ');
const uniq = (fs) => fs.filter((f, i) => fs.findIndex((g) => g.equals(f)) === i);

// ------------------------------------------------------------------ B18.factor-solve
const gFactorSolve = {
  version: 1,
  inputs: '{form: "std", q: [a, b, c]} (a·x² + b·x + c = 0) | {form: "rearr", l: [a, b, c], r: [d, e, f]} (l = r, coefficients of x², x, 1 on each side) | {form: "brk", u: [p, q], v: [s, t], r: [e, f]} ((p·x + q)(s·x + t) = e·x + f)',
  draw(L, r) {
    const fromRoots = (k, m1, n1, m2, n2) => { const P = pmul(pmul([T(k)], norm([T(m1, 1), T(-n1)])), norm([T(m2, 1), T(-n2)])); return [2, 1, 0].map((e) => Number(coeffOf(P, e).n * coeffOf(P, e).s)); };
    if (L === 1) { const [u, v] = pick(r, (z) => [int(z, 1, 12), int(z, 1, 12)], ([u, v]) => u !== v); return { form: 'std', q: fromRoots(1, 1, u, 1, v) }; }
    if (L === 2) {
      const kind = int(r, 0, 2);
      if (kind === 0) { const [u, v] = pick(r, (z) => [nz(z, -9, 9), nz(z, -9, 9)], ([u, v]) => (u < 0 || v < 0) && u + v !== 0); return { form: 'std', q: fromRoots(1, 1, u, 1, v) }; }
      if (kind === 1) return { form: 'std', q: fromRoots(1, 1, 0, 1, nz(r, -12, 12)) };
      const m = choose(r, [2, 3]); const n = pick(r, (z) => nz(z, -7, 7), (v) => gcd(m, Math.abs(v)) === 1);
      return { form: 'std', q: fromRoots(1, m, n, 1, nz(r, -6, 6)) };
    }
    if (L === 3) {
      const m = choose(r, [1, 1, 2, 3]); const n = pick(r, (z) => nz(z, -9, 9), (v) => gcd(m, Math.abs(v)) === 1);
      const rep = r() < 0.2; const k = choose(r, [1, 1, 1, 2]);
      const Q = rep ? fromRoots(k, m, n, m, n) : fromRoots(k, m, n, 1, int(r, -9, 9));
      const mode = choose(r, ['C', 'BC', 'B']);
      const rr = mode === 'C' ? [0, 0, -Q[2]] : mode === 'B' ? [0, -Q[1], 0] : [0, -Q[1], -Q[2]];
      const extra = int(r, -5, 5); rr[2] += extra; // add the same number to both sides
      const l = [Q[0], Q[1] + rr[1], Q[2] + rr[2]];
      if (l.every((v, i) => v === Q[i]) && rr.every((v) => v === 0)) rr[2] = 1, l[2] = Q[2] + 1;
      return { form: 'rearr', l, r: rr };
    }
    return pick(r, (z) => {
      const p = choose(z, [1, 1, 2]), s = 1, q = int(z, -6, 6), t = nz(z, -6, 6);
      const Q = fromRoots(p * s, 1, nz(z, -8, 8), 1, int(z, -8, 8));
      const lhs = [p * s, p * t + q * s, q * t];
      return { form: 'brk', u: [p, q], v: [s, t], r: [lhs[1] - Q[1], lhs[2] - Q[2]] };
    }, (x) => x.r[0] !== 0 || x.r[1] !== 0);
  },
  build(L, x) {
    let Q, shown, pre = [];
    if (x.form === 'std') { Q = x.q; shown = `${quadTex(...Q)} = 0`; }
    else if (x.form === 'rearr') { Q = x.l.map((v, i) => v - x.r[i]); shown = `${sideTex(x.l)} = ${sideTex(x.r)}`; pre.push(`Rearrange so one side is 0: \\(${quadTex(...Q)} = 0\\)`); }
    else {
      const [p, q] = x.u, [s, t] = x.v; const f1 = q === 0 ? pTex([T(p, 1)]) : br(norm([T(p, 1), T(q)]));
      const E = [p * s, p * t + q * s, q * t]; Q = [E[0], E[1] - x.r[0], E[2] - x.r[1]];
      shown = `${f1}${br(norm([T(s, 1), T(t)]))} = ${sideTex([x.r[0], x.r[1]])}`;
      pre.push(`Expand the left side: \\(${quadTex(...E)} = ${sideTex([x.r[0], x.r[1]])}\\)`, `Rearrange so one side is 0: \\(${quadTex(...Q)} = 0\\)`);
    }
    const [a, b, c] = Q; const D = b * b - 4 * a * c; const sd = Math.round(Math.sqrt(D));
    const roots = uniq([F(-b + sd, 2 * a), F(-b - sd, 2 * a)]).sort((u, v) => (u.equals(0) ? -1 : v.equals(0) ? 1 : 0));
    // leading number left after the brackets
    const lead = roots.length === 1 ? F(a).div(F(Number(roots[0].d) ** 2)) : F(a).div(F(Number(roots[0].d) * Number(roots[1].d)));
    const lt = lead.equals(1) ? '' : lead.equals(-1) ? '-' : texQ(lead);
    const fac = roots.length === 1 ? `${lt}${rootFactor(roots[0])}^2` : `${lt}${rootFactor(roots[0])}${rootFactor(roots[1])}`;
    const lines = [...pre, `Factorise: \\(${fac} = 0\\)`];
    const each = roots.map((rt) => (rt.equals(0) ? 'x = 0' : `${rootFactor(rt).replace(/^\(|\)$/g, '')} = 0`));
    lines.push(roots.length === 1 ? `The bracket is 0 once: \\(${each[0]}\\)` : `One of the factors is 0: \\(${each[0]}\\) or \\(${each[1]}\\)`);
    const disp = orList(roots.map(texQ));
    return { prompt: `Solve \\(${shown}\\) by factorising.`, answer: ans(roots.map(key), disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B18.sqrt-method
const gSqrt = {
  version: 1,
  inputs: '{k: int > 0, m: int > 0, p: int, q: int, r: int} — the equation k(m·x + p)² + q = r; S = (r − q)/k > 0 is a whole number; roots (−p ± √S)/m',
  draw(L, r) {
    if (L === 1) { const s = int(r, 1, 10); return { k: 1, m: 1, p: int(r, -9, 9), q: 0, r: s * s }; }
    if (L === 2) {
      const kind = int(r, 0, 2); const s = int(r, 1, 9);
      if (kind === 0) return pick(r, (z) => ({ k: 1, m: int(z, 2, 3), p: nz(z, -7, 7), q: 0, r: s * s }), (x) => (s - x.p) % x.m !== 0 || (-s - x.p) % x.m !== 0);
      if (kind === 1) { const k = int(r, 2, 4); return { k, m: 1, p: nz(r, -9, 9), q: 0, r: k * s * s }; }
      const q = nz(r, -20, 20); return { k: 1, m: 1, p: nz(r, -9, 9), q, r: s * s + q };
    }
    const S = pick(r, (z) => int(z, 2, L === 3 ? 75 : 50), (v) => !isSquare(v));
    if (L === 3) { const q = r() < 0.5 ? 0 : nz(r, -15, 15); return { k: 1, m: 1, p: int(r, -9, 9), q, r: S + q }; }
    const k = int(r, 2, 5), p = nz(r, -9, 9);
    if (r() < 0.6) return { k, m: 1, p, q: -k * S, r: 0 };
    const q = nz(r, -30, 30); return { k, m: 1, p, q, r: q + k * S };
  },
  build(L, x) {
    const { k, m, p, q } = x; const S = (x.r - q) / k;
    const inner = norm([T(m, 1), T(p)]);
    const sqT = inner.length === 1 && m === 1 ? 'x^2' : `${br(inner)}^2`;
    const lhs = `${k === 1 ? '' : k}${sqT}${q ? (q < 0 ? ` - ${-q}` : ` + ${q}`) : ''}`;
    const lines = [];
    if (q) lines.push(`${q < 0 ? 'Add' : 'Subtract'} \\(${Math.abs(q)}\\): \\(${k === 1 ? '' : k}${sqT} = ${x.r - q}\\)`);
    if (k !== 1) lines.push(`Divide by \\(${k}\\): \\(${sqT} = ${S}\\)`);
    const surd = L >= 3;
    if (!surd) {
      const s = Math.round(Math.sqrt(S));
      lines.push(`Square root both sides, remembering \\(\\pm\\): \\(${pTex(inner)} = \\pm ${s}\\)`);
      const roots = uniq([F(s - p, m), F(-s - p, m)]);
      lines.push(`\\(${pTex(inner)} = ${s}\\) gives \\(x = ${texQ(roots[0])}\\); \\(${pTex(inner)} = -${s}\\) gives \\(x = ${texQ(roots[1] || roots[0])}\\)`);
      const disp = orList(roots.map(texQ));
      return { prompt: `Solve \\(${lhs} = ${x.r}\\).`, answer: ans(roots.map(key), disp), solution: fin(lines, disp) };
    }
    const [c, d] = sqf(S);
    lines.push(`Square root both sides, remembering \\(\\pm\\): \\(${pTex(inner)} = \\pm\\sqrt{${S}}\\)`);
    if (c > 1) lines.push(`Simplify the surd: \\(\\sqrt{${S}} = ${c}\\sqrt{${d}}\\)`);
    const cs = c === 1 ? '' : c;
    const disp = `x = ${p === 0 ? '' : -p} \\pm ${cs}\\sqrt{${d}}`.replace('=  \\pm', '= \\pm');
    lines.push(`${p === 0 ? 'So' : `${p < 0 ? 'Add' : 'Subtract'} \\(${Math.abs(p)}\\)`}: \\(${disp}\\)`);
    const value = [{ boxes: [String(-p), String(c), String(d)] }, { boxes: [String(-p), String(-c), String(d)] }];
    return { prompt: `Solve \\(${lhs} = ${x.r}\\). Give your answers in exact form, with surds as simple as possible.`, answer: ans(value, disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B18.complete-square
const csParts = (a, b, c) => { const A = F(a), p = F(b).div(A.mul(2)), q = F(c).sub(F(b).mul(b).div(A.mul(4))); return { A, p, q }; };
export function csTex(A, p, q) {
  const at = A.equals(1) ? '' : A.equals(-1) ? '-' : texQ(A);
  const pt = p.equals(0) ? 'x' : `x ${p.s < 0n ? '-' : '+'} ${texQ(p.abs())}`;
  const qt = q.equals(0) ? '' : ` ${q.s < 0n ? '-' : '+'} ${texQ(q.abs())}`;
  return `${at}(${pt})^2${qt}`;
}
const gCompSq = {
  version: 1,
  inputs: '{a: int ≠ 0, b: int ≠ 0, c: int} — write a·x² + b·x + c as a(x + p)² + q; p = b/(2a), q = c − b²/(4a)',
  draw(L, r) {
    if (L === 1) return { a: 1, b: 2 * int(r, 1, 6), c: int(r, 1, 20) };
    if (L === 2) return { a: 1, b: 2 * nz(r, -6, 6), c: nz(r, -20, 20) };
    if (L === 3) {
      if (r() < 0.5) return { a: 1, b: 2 * int(r, -5, 4) + 1, c: int(r, -10, 10) };
      const a = int(r, 2, 3); return { a, b: 2 * a * nz(r, -5, 5), c: int(r, -15, 15) };
    }
    const a = choose(r, [2, 3, 4, -1, -2, -3]); return { a, b: nz(r, -12, 12), c: int(r, -15, 15) };
  },
  build(L, x) {
    const { a, b, c } = x; const { A, p, q } = csParts(a, b, c);
    const ba = F(b).div(A);
    const inside = `x^2 ${ba.s < 0n ? '-' : '+'} ${ba.abs().equals(1) ? '' : texQ(ba.abs())}x`;
    const lines = [];
    if (a !== 1) lines.push(`Take out \\(${a}\\) from the \\(x\\) terms: \\(${a === -1 ? '-' : a}(${inside})${c ? (c < 0 ? ` - ${-c}` : ` + ${c}`) : ''}\\)`);
    lines.push(`Half of \\(${texQ(ba)}\\) is \\(${texQ(p)}\\): \\(${inside} = (x ${p.s < 0n ? '-' : '+'} ${texQ(p.abs())})^2 - ${texQ(p.mul(p))}\\)`);
    const p2 = texQ(p.mul(p));
    if (a === 1 && c === 0) lines.push(`There is no number term to add, so \\(q = ${texQ(q)}\\)`);
    else lines.push(`So the number left over is \\(${a === 1 ? `-${p2}` : `${par(a)} \\times (-${p2})`}${c ? ` ${c < 0 ? '-' : '+'} ${Math.abs(c)}` : ''} = ${texQ(q)}\\)`);
    const disp = csTex(A, p, q);
    return { prompt: `Write \\(${quadTex(a, b, c)}\\) in the form \\(a(x + p)^2 + q\\).`, answer: ans({ boxes: [key(A), key(p), key(q)] }, disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B18.formula
const shownEq = (a, b, c, form, v = 'x') => (form === 'moveC' ? `${quadTex(a, b, 0, v)} = ${-c}` : form === 'moveBC' ? `${quadTex(a, 0, 0, v)} = ${sideTex([0, -b, -c]).replace(/x/g, v)}` : `${quadTex(a, b, c, v)} = 0`);
function formulaL4(a, b, c) { // exact roots (−b ± k√m)/(2a), reduced, denominator positive
  const D = b * b - 4 * a * c; const [k, m] = sqf(D);
  let n0 = -b, kk = k, den = 2 * a;
  const g = gcd(gcd(Math.abs(n0), kk), Math.abs(den)); n0 /= g; kk /= g; den /= g;
  if (den < 0) { n0 = -n0; den = -den; }
  return { D, k, m, n0, kk, den, g };
}
const gFormula = {
  version: 1,
  inputs: '{a: int ≠ 0, b: int, c: int, form: "std"|"moveC"|"moveBC"} — the equation a·x² + b·x + c = 0, shown as is (std), as a·x² + b·x = −c (moveC) or a·x² = −b·x − c (moveBC); b² − 4ac > 0 and not a square',
  draw(L, r) {
    const ok = (x) => { const D = x.b * x.b - 4 * x.a * x.c; return D > 0 && !isSquare(D); };
    if (L === 1) return pick(r, (z) => ({ a: 1, b: nz(z, -9, 9), c: nz(z, -9, 9), form: 'std' }), ok);
    if (L === 2) return pick(r, (z) => ({ a: choose(z, [2, 3, 4, 5, -1, -2, -3]), b: nz(z, -9, 9), c: nz(z, -9, 9), form: 'std' }), ok);
    if (L === 3) return pick(r, (z) => ({ a: int(z, 1, 5), b: nz(z, -12, 12), c: nz(z, -12, 12), form: choose(z, ['moveC', 'moveBC']) }), ok);
    return pick(r, (z) => ({ a: int(z, 1, 4), b: nz(z, -10, 10), c: nz(z, -10, 10), form: 'std' }), (x) => ok(x) && formulaL4(x.a, x.b, x.c).den >= 2);
  },
  build(L, x) {
    const { a, b, c } = x; const D = b * b - 4 * a * c;
    const lines = [];
    if (x.form !== 'std') lines.push(`Rearrange so one side is 0: \\(${quadTex(a, b, c)} = 0\\)`);
    lines.push(`\\(a = ${a}\\), \\(b = ${b}\\), \\(c = ${c}\\); \\(b^2 - 4ac = ${par(b)}^2 - 4 \\times ${par(a)} \\times ${par(c)} = ${D}\\)`);
    lines.push(`\\(x = \\dfrac{${-b} \\pm \\sqrt{${D}}}{${2 * a}}\\)`);
    if (L <= 3) {
      const r1 = rootSf(a, b, c, 1), r2 = rootSf(a, b, c, -1);
      const disp = orList([r1, r2]);
      return { prompt: `Solve \\(${shownEq(a, b, c, x.form)}\\) using the quadratic formula. Give your answers to 3 significant figures.`, answer: ans([r1, r2], disp), solution: fin(lines, disp) };
    }
    const f = formulaL4(a, b, c);
    if (f.k > 1) lines.push(`\\(\\sqrt{${D}} = ${f.k}\\sqrt{${f.m}}\\)${f.g > 1 || 2 * a < 0 ? `; divide the top and bottom by \\(${2 * a < 0 ? -f.g : f.g}\\)` : ''}`);
    else if (2 * a < 0) lines.push(`Multiply the top and bottom by \\(-1\\)`);
    const kt = f.kk === 1 ? '' : f.kk;
    const disp = `x = \\dfrac{${f.n0} \\pm ${kt}\\sqrt{${f.m}}}{${f.den}}`;
    const value = [{ boxes: [String(f.n0), String(f.kk), String(f.m), String(f.den)] }, { boxes: [String(f.n0), String(-f.kk), String(f.m), String(f.den)] }];
    return { prompt: `Solve \\(${shownEq(a, b, c, x.form)}\\) using the quadratic formula. Give your answers in exact form, as simple as possible.`, answer: ans(value, disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B18.discriminant
const OPTS = ['2 real roots', '1 repeated root', 'no real roots'];
const gDisc = {
  version: 1,
  inputs: '{a: int ≠ 0, b: int, c: int, form: "std"|"moveC"|"moveBC", ctx: bool} — the equation a·x² + b·x + c = 0 (shown as in B18.formula; ctx: a circuit characteristic equation in s)',
  draw(L, r) {
    const want = choose(r, ['two', 'one', 'none']);
    const fits = (x) => { const D = x.b * x.b - 4 * x.a * x.c; return want === 'two' ? D > 0 : want === 'none' ? D < 0 : D === 0; };
    const one = (a, rt) => ({ a, b: -2 * a * rt, c: a * rt * rt });
    if (L === 1) return want === 'one' ? { ...one(1, nz(r, -6, 6)), form: 'std', ctx: false } : pick(r, (z) => ({ a: 1, b: int(z, -10, 10), c: nz(z, -20, 20), form: 'std', ctx: false }), fits);
    if (L === 2) return want === 'one' ? { ...one(choose(r, [-2, -1, 2, 3, 4]), nz(r, -4, 4)), form: 'std', ctx: false } : pick(r, (z) => ({ a: nz(z, -5, 5), b: int(z, -12, 12), c: nz(z, -12, 12), form: 'std', ctx: false }), (x) => fits(x) && x.a !== 1);
    if (L === 3) { const form = choose(r, ['moveC', 'moveBC']); return want === 'one' ? { ...one(choose(r, [1, 2, 3, 4]), nz(r, -5, 5)), form, ctx: false } : pick(r, (z) => ({ a: int(z, 1, 6), b: nz(z, -12, 12), c: nz(z, -12, 12), form, ctx: false }), fits); }
    return want === 'one' ? { ...one(choose(r, [1, 1, 2, 4]), -int(r, 1, 6)), form: 'std', ctx: true } : pick(r, (z) => ({ a: choose(z, [1, 1, 2, 4, 5]), b: int(z, 1, 20), c: int(z, 1, 50), form: 'std', ctx: true }), fits);
  },
  build(L, x) {
    const { a, b, c } = x; const D = b * b - 4 * a * c; const v = x.ctx ? 's' : 'x';
    const opt = D > 0 ? OPTS[0] : D === 0 ? OPTS[1] : OPTS[2];
    const lines = [];
    if (x.form !== 'std') lines.push(`Rearrange so one side is 0: \\(${quadTex(a, b, c)} = 0\\)`);
    lines.push(`\\(a = ${a}\\), \\(b = ${b}\\), \\(c = ${c}\\)`);
    lines.push(`\\(b^2 - 4ac = ${par(b)}^2 - 4 \\times ${par(a)} \\times ${par(c)} = ${b * b} ${4 * a * c < 0 ? '+' : '-'} ${Math.abs(4 * a * c)} = ${D}\\)`);
    lines.push(`The discriminant is ${D > 0 ? 'positive' : D === 0 ? 'zero' : 'negative'}, so ${opt}${x.ctx ? (D > 0 ? ' (overdamped)' : D === 0 ? ' (critically damped)' : ' (underdamped)') : ''}`);
    const disp = `${D};\\ \\text{${opt}}`;
    const eq = shownEq(a, b, c, x.form, v);
    const prompt = x.ctx
      ? `A series circuit has the characteristic equation \\(${eq}\\). Its damping depends on the roots. (a) Work out \\(b^2 - 4ac\\). (b) How many real roots does it have?`
      : `For \\(${eq}\\): (a) work out the discriminant \\(b^2 - 4ac\\); (b) how many real roots does the equation have?`;
    return { prompt, answer: ans({ a: String(D), b: opt }, disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B18.turning-point
const gTurning = {
  version: 1,
  inputs: '{kind: "std", a, b, c} (y = a·x² + b·x + c) | {kind: "fact", a, r1, r2} (y = a(x − r1)(x − r2)) | {kind: "ball", u, h0} (h = h0 + u·t − 5t², answer (t, h))',
  draw(L, r) {
    if (L === 1) return { kind: 'std', a: 1, b: 2 * nz(r, -5, 5), c: int(r, -10, 10) };
    if (L === 2) return { kind: 'std', a: choose(r, [1, -1]), b: 2 * nz(r, -6, 6), c: int(r, -15, 15) };
    if (L === 3) return { kind: 'std', a: choose(r, [2, 3, -2, -3]), b: nz(r, -12, 12), c: int(r, -12, 12) };
    if (r() < 0.5) return { kind: 'ball', u: 2 * int(r, 5, 20), h0: int(r, 0, 30) };
    return pick(r, (z) => ({ kind: 'fact', a: choose(z, [1, -1, 2, -2]), r1: int(z, -7, 7), r2: int(z, -7, 7) }), (x) => x.r1 !== x.r2);
  },
  build(L, x) {
    let a, b, c, v = 'x', w = 'y', eq;
    if (x.kind === 'ball') { a = -5; b = x.u; c = x.h0; v = 't'; w = 'h'; eq = `h = ${x.h0 ? `${x.h0} + ` : ''}${x.u}t - 5t^2`; }
    else if (x.kind === 'fact') { a = x.a; b = -a * (x.r1 + x.r2); c = a * x.r1 * x.r2; eq = `y = ${a === 1 ? '' : a === -1 ? '-' : a}${x.r1 === 0 ? 'x' : br(norm([T(1, 1), T(-x.r1)]))}${x.r2 === 0 ? 'x' : br(norm([T(1, 1), T(-x.r2)]))}`; }
    else { ({ a, b, c } = x); eq = `y = ${quadTex(a, b, c)}`; }
    const xv = F(-b, 2 * a); const yv = F(a).mul(xv).mul(xv).add(F(b).mul(xv)).add(c);
    const lines = [];
    if (x.kind === 'fact') lines.push(`The graph crosses the \\(x\\)-axis at \\(x = ${x.r1}\\) and \\(x = ${x.r2}\\); the turning point is halfway: \\(x = \\frac{${x.r1} + ${par(x.r2)}}{2} = ${texQ(xv)}\\)`);
    else lines.push(`\\(${v} = -\\frac{b}{2a} = -\\frac{${b}}{2 \\times ${par(a)}} = ${texQ(xv)}\\)`);
    const sub = x.kind === 'fact'
      ? `${a === 1 ? '' : `${par(a)} \\times `}(${texQ(xv)} - ${par(x.r1)})(${texQ(xv)} - ${par(x.r2)})`
      : `${a === 1 ? '' : a === -1 ? '-' : a}(${texQ(xv)})^2 ${b < 0 ? '-' : '+'} ${Math.abs(b)} \\times ${xv.s < 0n ? `(${texQ(xv)})` : texQ(xv)}${c ? ` ${c < 0 ? '-' : '+'} ${Math.abs(c)}` : ''}`;
    lines.push(`Substitute: \\(${w} = ${sub} = ${texQ(yv)}\\)`);
    lines.push(`The line of symmetry is \\(${v} = ${texQ(xv)}\\); \\(a ${a > 0 ? '> 0' : '< 0'}\\), so this is a ${a > 0 ? 'minimum' : 'maximum'}`);
    const disp = ptTex(xv, yv);
    const prompt = x.kind === 'ball'
      ? `A ball is thrown upwards. Its height \\(h\\) metres after \\(t\\) seconds is \\(${eq}\\). Find the turning point \\((t, h)\\) of the graph (the highest point).`
      : `Find the coordinates of the turning point of \\(${eq}\\).`;
    return { prompt, answer: ans([key(xv), key(yv)], disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B18.sketch (graph-input; MVP answers with the fallback parts)
const gSketch = {
  version: 1,
  inputs: '{form: "vertex", a, p, q} (y = a(x − p)² + q) | {form: "std", a, b, c} (y = a·x² + b·x + c, b even, a = 1) | {form: "fact", a, r1, r2} (y = a(x − r1)(x − r2), r1 + r2 even); x0: 0 or 2 — part (b) asks for the point on the curve where x = x0 (x0 = 0 is the y-axis crossing; x0 = 2 is used when the vertex is on the y-axis)',
  draw(L, r) {
    let o;
    if (L === 1) o = { form: 'vertex', a: 1, p: int(r, -6, 6), q: int(r, -9, 9) };
    else if (L === 2) o = { form: 'std', a: 1, b: 2 * nz(r, -5, 5), c: int(r, -9, 9) };
    else if (L === 3) o = { form: 'vertex', a: choose(r, [2, 3, -1, -2]), p: int(r, -5, 5), q: int(r, -9, 9) };
    else o = pick(r, (z) => ({ form: 'fact', a: choose(z, [1, -1, 2]), r1: int(z, -6, 6), r2: int(z, -6, 6) }), (x) => x.r1 !== x.r2 && (x.r1 + x.r2) % 2 === 0);
    const coef = sketchCoef(o); const px = F(-coef[1], 2 * coef[0]);
    return { ...o, x0: px.equals(0) ? 2 : 0 };
  },
  build(L, x) {
    const [a, b, c] = sketchCoef(x);
    const xv = F(-b, 2 * a); const f = (t) => F(a).mul(t).mul(t).add(F(b).mul(t)).add(c); const yv = f(xv);
    const y0 = f(F(x.x0));
    let eq; const lines = [];
    if (x.form === 'vertex') {
      eq = `y = ${a === 1 ? '' : a === -1 ? '-' : a}${x.p === 0 ? 'x^2' : `${br(norm([T(1, 1), T(-x.p)]))}^2`}${x.q ? (x.q < 0 ? ` - ${-x.q}` : ` + ${x.q}`) : ''}`;
      lines.push(`In the form \\(y = a(x - p)^2 + q\\) the vertex is \\((p, q) = ${ptTex(xv, yv)}\\)`);
    } else if (x.form === 'std') {
      eq = `y = ${quadTex(a, b, c)}`;
      lines.push(`Complete the square: \\(y = ${csTex(F(1), F(b, 2), yv)}\\), so the vertex is \\(${ptTex(xv, yv)}\\)`);
    } else {
      eq = `y = ${a === 1 ? '' : a === -1 ? '-' : a}${x.r1 === 0 ? 'x' : br(norm([T(1, 1), T(-x.r1)]))}${x.r2 === 0 ? 'x' : br(norm([T(1, 1), T(-x.r2)]))}`;
      lines.push(`It crosses the \\(x\\)-axis at \\(x = ${x.r1}\\) and \\(x = ${x.r2}\\); the vertex is halfway, at \\(x = ${texQ(xv)}\\), and \\(y = ${texQ(yv)}\\) there`);
    }
    lines[0] += `; \\(a = ${a}\\) is ${a > 0 ? 'positive, so it is a minimum (∪ shape)' : 'negative, so it is a maximum (∩ shape)'}`;
    lines.push(`When \\(x = ${x.x0}\\): \\(y = ${texQ(y0)}\\), so the curve passes through \\((${x.x0}, ${texQ(y0)})\\)`);
    const disp = `\\text{(a) } ${ptTex(xv, yv)},\\ \\text{(b) } (${x.x0}, ${texQ(y0)})`;
    const bq = x.x0 === 0 ? 'the point where it crosses the \\(y\\)-axis' : `the point on the curve where \\(x = ${x.x0}\\)`;
    return { prompt: `To sketch \\(${eq}\\), find (a) its vertex and (b) ${bq}.`,
      answer: ans({ a: [key(xv), key(yv)], b: [String(x.x0), key(y0)] }, disp), solution: fin(lines, disp) };
  },
};
function sketchCoef(x) {
  if (x.form === 'vertex') return [x.a, -2 * x.a * x.p, x.a * x.p * x.p + x.q];
  if (x.form === 'std') return [x.a, x.b, x.c];
  return [x.a, -x.a * (x.r1 + x.r2), x.a * x.r1 * x.r2];
}

// ------------------------------------------------------------------ B18.form-solve
const gFormSolve = {
  version: 1,
  inputs: '{kind: "rect", k, A} (width x, length x + k, area A cm²) | {kind: "rect2", m, p, q, A} (sides m·x + p and x + q cm, area A cm²) | {kind: "ball", u, h0} (h = h0 + u·t − 5t², time to reach the ground) | {kind: "path", L, W, T} (an L m by W m garden with a path x m wide all round; total area T m²). Answer: the positive root to 3 sf',
  draw(L, r) {
    const irr = (a, b, c) => { const D = b * b - 4 * a * c; return D > 0 && !isSquare(D); };
    if (L === 1) return pick(r, (z) => ({ kind: 'rect', k: int(z, 1, 9), A: int(z, 10, 99) }), (x) => irr(1, x.k, -x.A));
    if (L === 2) return pick(r, (z) => ({ kind: 'rect2', m: 2, p: int(z, 1, 7), q: int(z, 1, 7), A: int(z, 30, 150) }), (x) => { const c = qfs(x); return irr(...c) && c[2] < 0; });
    if (L === 3) return pick(r, (z) => (z() < 0.5 ? { kind: 'ball', u: int(z, 5, 30), h0: int(z, 2, 60) } : { kind: 'rect2', m: int(z, 2, 3), p: nz(z, -5, 7), q: int(z, 1, 9), A: int(z, 40, 200) }), (x) => { const c = qfs(x); return irr(...c) && c[2] < 0 && sidesOk(x); });
    if (r() < 0.6) return pick(r, (z) => { const Lg = int(z, 6, 20), W = int(z, 3, 12); return { kind: 'path', L: Lg, W, T: Lg * W + int(z, 20, 120) }; }, (x) => irr(...qfs(x)));
    return pick(r, (z) => ({ kind: 'ball', u: int(z, 5, 30), h0: int(z, 2, 60) }), (x) => irr(...qfs(x)));
  },
  build(L, x) {
    const [a, b, c] = qfs(x); const v = x.kind === 'ball' ? 't' : 'x';
    const sp = rootSf(a, b, c, 1), sm = rootSf(a, b, c, -1);
    const pos = Number(sp) > 0 ? sp : sm; const neg = pos === sp ? sm : sp;
    const unit = x.kind === 'ball' ? 's' : x.kind === 'path' ? 'm' : 'cm';
    let prompt, form;
    if (x.kind === 'rect') { prompt = `A rectangle is \\(x\\) cm wide and \\(${x.k}\\) cm longer than it is wide. Its area is \\(${x.A}\\) cm². Find \\(x\\), to 3 significant figures.`; form = `x(x + ${x.k}) = ${x.A}`; }
    else if (x.kind === 'rect2') { const s1 = pTex(norm([T(x.m, 1), T(x.p)])), s2 = pTex(norm([T(1, 1), T(x.q)])); prompt = `A rectangle has sides \\(${s1}\\) cm and \\(${s2}\\) cm. Its area is \\(${x.A}\\) cm². Find \\(x\\), to 3 significant figures.`; form = `(${s1})(${s2}) = ${x.A}`; }
    else if (x.kind === 'ball') { prompt = `A ball is thrown upwards from \\(${x.h0}\\) m above the ground. Its height after \\(t\\) seconds is \\(h = ${x.h0} + ${x.u}t - 5t^2\\) metres. Find when it hits the ground, in seconds to 3 significant figures.`; form = `${x.h0} + ${x.u}t - 5t^2 = 0`; }
    else { prompt = `A garden is \\(${x.L}\\) m by \\(${x.W}\\) m. A path \\(x\\) m wide goes all the way round it. The garden and path together cover \\(${x.T}\\) m². Find \\(x\\), to 3 significant figures.`; form = `(${x.L} + 2x)(${x.W} + 2x) = ${x.T}`; }
    const D = b * b - 4 * a * c;
    const lines = [
      `Form the equation: \\(${form}\\)`,
      `Rearrange: \\(${quadTex(a, b, c, v)} = 0\\)`,
      `Quadratic formula: \\(${v} = \\dfrac{${-b} \\pm \\sqrt{${D}}}{${2 * a}}\\), so \\(${v} = ${pos}\\) or \\(${v} = ${neg}\\)`,
      `A ${x.kind === 'ball' ? 'time' : 'length'} can't be negative, so \\(${v} = ${pos}\\)`,
    ];
    const disp = `${v} = ${pos}\\text{ ${unit}}`;
    return { prompt, answer: ans(pos, disp), solution: fin(lines, disp) };
  },
};
// rect2: both sides positive at the positive root (a check only; the answer itself is exact)
function sidesOk(x) { if (x.kind !== 'rect2') return true; const [a, b, c] = qfs(x); const t = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a); return x.m * t + x.p > 0.5 && t + x.q > 0.5; }
// standard-form coefficients [a, b, c] (a > 0 where possible) of each context
function qfs(x) {
  if (x.kind === 'rect') return [1, x.k, -x.A];
  if (x.kind === 'rect2') return [x.m, x.m * x.q + x.p, x.p * x.q - x.A];
  if (x.kind === 'ball') return [5, -x.u, -x.h0];
  return [4, 2 * (x.L + x.W), x.L * x.W - x.T];
}

export const gens = {
  'B18.factor-solve': gFactorSolve, 'B18.sqrt-method': gSqrt, 'B18.complete-square': gCompSq, 'B18.formula': gFormula,
  'B18.discriminant': gDisc, 'B18.turning-point': gTurning, 'B18.sketch': gSketch, 'B18.form-solve': gFormSolve,
};

// ------------------------------------------------------------------ B18.fp-complete-square
const fpCS = {
  version: 1,
  inputs: '{a: int ≥ 2, p: int, S: int > 0} — the equation a·x² − 2a·p·x + a(p² − S) = 0, i.e. a((x − p)² − S) = 0; roots p ± √S. S ≠ p²',
  draw(L, r) {
    if (L === 1) return pick(r, (z) => ({ a: int(z, 2, 3), p: int(z, 1, 5), S: choose(z, [1, 4, 9, 16, 25]) }), (x) => x.S !== x.p * x.p);
    if (L === 2) return pick(r, (z) => ({ a: int(z, 2, 4), p: nz(z, -6, 6), S: int(z, 1, 9) ** 2 }), (x) => x.S !== x.p * x.p);
    const sur = [8, 12, 18, 20, 24, 27, 28, 32, 40, 44, 45, 48, 50, 52, 54, 60, 63, 72, 75];
    if (L === 3) return { a: int(r, 2, 3), p: nz(r, -5, 5), S: choose(r, sur.slice(0, 10)) };
    return pick(r, (z) => ({ a: int(z, 2, 5), p: nz(z, -8, 8), S: choose(z, sur) }), (x) => x.S !== x.p * x.p);
  },
  build(L, x) {
    const { a, p, S } = x; const b = -2 * a * p, c = a * (p * p - S);
    const inner = norm([T(1, 2), T(-2 * p, 1), T(p * p - S)]);
    const sq = isSquare(S); const s = Math.round(Math.sqrt(S)); const [k, m] = sqf(S);
    const bt = br(norm([T(1, 1), T(-p)]));
    const steps = [
      { prompt: `Take out the common factor of \\(${quadTex(a, b, c)}\\).`, subskill: 'B11.common-factor',
        answer: ans({ boxes: [String(a), `x^2 ${p > 0 ? '-' : '+'} ${2 * Math.abs(p)}*x`, String(p * p - S)] }, `${a}(${pTex(inner)})`) },
      { prompt: `Write \\(${pTex(inner)}\\) in the form \\(a(x + p)^2 + q\\).`, subskill: 'B18.complete-square',
        answer: ans({ boxes: ['1', String(-p), String(-S)] }, `${bt}^2 - ${S}`) },
    ];
    let value, disp;
    if (sq) {
      const roots = uniq([F(p + s), F(p - s)]);
      disp = orList(roots.map(texQ));
      value = roots.map(key);
      steps.push({ prompt: `Solve \\(${bt}^2 = ${S}\\).`, subskill: 'B18.sqrt-method', answer: ans(value, disp) });
    } else {
      steps.push({ prompt: `Solve \\(${bt}^2 = ${S}\\). Give exact answers.`, subskill: 'B18.sqrt-method',
        answer: ans([{ boxes: [String(p), '1', String(S)] }, { boxes: [String(p), '-1', String(S)] }], `x = ${p} \\pm \\sqrt{${S}}`) });
      steps.push({ prompt: `Simplify \\(\\sqrt{${S}}\\).`, subskill: 'A8.surd-simplify', answer: ans({ boxes: [String(k), String(m)] }, `${k}\\sqrt{${m}}`) });
      value = [{ boxes: [String(p), String(k), String(m)] }, { boxes: [String(p), String(-k), String(m)] }];
      disp = `x = ${p} \\pm ${k}\\sqrt{${m}}`;
    }
    const solution = [
      `Take out \\(${a}\\): \\(${a}(${pTex(inner)}) = 0\\), so \\(${pTex(inner)} = 0\\)`,
      `Complete the square: \\(${bt}^2 - ${S} = 0\\), so \\(${bt}^2 = ${S}\\)`,
      sq ? `Square root, remembering \\(\\pm\\): \\(${pTex(norm([T(1, 1), T(-p)]))} = \\pm ${s}\\)` : `Square root, remembering \\(\\pm\\): \\(${pTex(norm([T(1, 1), T(-p)]))} = \\pm\\sqrt{${S}} = \\pm ${k}\\sqrt{${m}}\\)`,
      `Answer: \\(${disp}\\)`,
    ];
    return { prompt: `Solve \\(${quadTex(a, b, c)} = 0\\) by completing the square. Give exact answers.`, steps, answer: ans(value, disp), solution };
  },
};
export const fullProblems = { 'B18.fp-complete-square': fpCS };
