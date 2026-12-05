// B17 Factorising (Topic Map v5.1 B17). Contract §3. No calculator.
// Template answers (kind=expr): box values are math.js text; a letter box holds e.g. "3y", "-y", "4y^2", "x^2".
import { F, key, gcd } from '../core/num.js';
import { int, choose, pick } from '../core/rng.js';
import { T, norm, pmul, pprod, pscale, pTex, pMath, br, brM, tTex, boxTerm, nz, ans, fin, lin, fromArr, shuffle } from './B16.js';

const sgn = (n) => (n < 0 ? `- ${-n}` : `+ ${n}`);
// LaTeX for c·y^k as a term inside a bracket (used when a box holds a letter term)
const yT = (c, k) => tTex(T(c, 0, k));

// ------------------------------------------------------------------ B17.quad-a1
const gQuadA1 = {
  version: 1,
  inputs: '{p: int, q: int, two: bool} — the expression is x² + (p + q)·x·u + p·q·u², u = y when two, else 1; answer (x + p·u)(x + q·u)',
  draw(L, r) {
    if (L === 1) return { p: int(r, 1, 9), q: int(r, 1, 9), two: false };
    if (L === 2) return pick(r, (z) => ({ p: nz(z, -12, 12), q: nz(z, -12, 12), two: false }), (x) => (x.p < 0 || x.q < 0) && x.p + x.q !== 0);
    if (L === 3) return pick(r, (z) => ({ p: nz(z, -20, 20), q: nz(z, -20, 20), two: false }), (x) => Math.abs(x.p * x.q) <= 240 && Math.abs(x.p * x.q) >= 24 && x.p + x.q !== 0);
    return pick(r, (z) => ({ p: nz(z, -9, 9), q: nz(z, -9, 9), two: true }), (x) => x.p + x.q !== 0);
  },
  build(L, x) {
    const u = x.two ? 1 : 0;
    const E = norm([T(1, 2), T(x.p + x.q, 1, u), T(x.p * x.q, 0, 2 * u)]);
    const f1 = lin(1, x.p, x.two), f2 = lin(1, x.q, x.two);
    const disp = `${br(f1)}${br(f2)}`;
    const lines = [
      `Find two numbers that multiply to \\(${x.p * x.q}\\) and add to \\(${x.p + x.q}\\)${x.two ? ' (the coefficients of \\(y^2\\) and \\(xy\\))' : ''}`,
      `\\(${x.p} \\times ${x.q < 0 ? `(${x.q})` : x.q} = ${x.p * x.q}\\) and \\(${x.p} ${sgn(x.q)} = ${x.p + x.q}\\)`,
      `So \\(${pTex(E)} = ${disp}\\)`,
    ];
    return { prompt: `Factorise \\(${x.rev ? pTex([E[1], E[0]]) : pTex(E)}\\).`, answer: ans({ boxes: [boxTerm(x.p, u), boxTerm(x.q, u)] }, disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B17.quad-a
const gQuadA = {
  version: 1,
  inputs: '{a, b, c, d: int, two: bool} — the expression is the expansion of (a·x + b·u)(c·x + d·u), u = y when two, else 1; a, c > 0, a·c > 1, gcd(a, b) = gcd(c, d) = 1',
  draw(L, r) {
    const ok = (x) => x.a * x.c > 1 && gcd(x.a, Math.abs(x.b)) === 1 && gcd(x.c, Math.abs(x.d)) === 1 && x.a * x.d + x.b * x.c !== 0;
    if (L === 1) return pick(r, (z) => ({ a: choose(z, [2, 3]), b: int(z, 1, 7), c: 1, d: int(z, 1, 7), two: false }), ok);
    if (L === 2) return pick(r, (z) => ({ a: choose(z, [2, 3, 5]), b: nz(z, -7, 7), c: 1, d: nz(z, -7, 7), two: false }), (x) => ok(x) && (x.b < 0 || x.d < 0));
    if (L === 3) return pick(r, (z) => ({ a: int(z, 2, 4), b: nz(z, -9, 9), c: int(z, 1, 3), d: nz(z, -9, 9), two: false }), (x) => ok(x) && [4, 6, 8, 9, 10, 12].includes(x.a * x.c));
    return pick(r, (z) => ({ a: int(z, 1, 4), b: nz(z, -6, 6), c: int(z, 1, 3), d: nz(z, -6, 6), two: true }), ok);
  },
  build(L, x) {
    const u = x.two ? 1 : 0;
    const f1 = lin(x.a, x.b, x.two), f2 = lin(x.c, x.d, x.two);
    const E = pmul(f1, f2);
    const A = x.a * x.c, B = x.a * x.d + x.b * x.c, C = x.b * x.d;
    const m1 = x.a * x.d, m2 = x.b * x.c;
    const split = [T(A, 2), T(m1, 1, u), T(m2, 1, u), T(C, 0, 2 * u)];
    const g1 = pTex([T(x.a, 1)]);
    const disp = `${br(f1)}${br(f2)}`;
    const lines = [
      `Multiply the first and last coefficients: \\(${A} \\times ${C < 0 ? `(${C})` : C} = ${A * C}\\). Find two numbers that multiply to \\(${A * C}\\) and add to \\(${B}\\): \\(${m1}\\) and \\(${m2}\\)`,
      `Split the middle term: \\(${pTex(split)}\\)`,
      `Factorise in pairs: \\(${g1}${br(f2)} ${x.b < 0 ? '-' : '+'} ${tTex(T(Math.abs(x.b), 0, u))}${br(f2)}\\)`.replace(/\+ 1\(/, '+ (').replace(/- 1\(/, '- ('),
      `Take out the shared bracket: \\(${disp}\\)`,
    ];
    return { prompt: `Factorise \\(${x.rev ? pTex([E[1], E[0]]) : pTex(E)}\\).`, answer: ans({ boxes: [String(x.a), boxTerm(x.b, u), String(x.c), boxTerm(x.d, u)] }, disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B17.dots
const gDots = {
  version: 1,
  inputs: '{a: int > 0, b: int > 0, two: bool} — the expression is a²x² − b²u², u = y when two, else 1; gcd(a, b) = 1; answer (a·x + b·u)(a·x − b·u)',
  draw(L, r) {
    if (L === 1) return { a: 1, b: int(r, 1, 15), two: false };
    if (L === 2) return r() < 0.6 ? { a: 1, b: int(r, 2, 12), two: false } : pick(r, (z) => ({ a: int(z, 2, 3), b: int(z, 1, 7), two: false }), (x) => gcd(x.a, x.b) === 1);
    if (L === 3) return pick(r, (z) => ({ a: int(z, 2, 9), b: int(z, 1, 12), two: false }), (x) => gcd(x.a, x.b) === 1 && x.a * x.a * 1 >= 4);
    return pick(r, (z) => ({ a: int(z, 1, 9), b: int(z, 1, 9), two: true }), (x) => gcd(x.a, x.b) === 1 && x.a * x.b > 1);
  },
  build(L, x) {
    const u = x.two ? 1 : 0;
    const E = [T(x.a * x.a, 2), T(-x.b * x.b, 0, 2 * u)];
    const p = tTex(T(x.a, 1)), q = yT(x.b, u);
    const disp = `(${p} + ${q})(${p} - ${q})`;
    const lines = [
      `Both terms are squares: \\(${tTex(E[0])} = (${p})^2\\) and \\(${yT(x.b * x.b, 2 * u)} = ${u ? `(${q})^2` : `${q}^2`}\\)`,
      `Use \\(p^2 - q^2 = (p + q)(p - q)\\) with \\(p = ${p}\\) and \\(q = ${q}\\)`,
    ];
    const bt = boxTerm(x.b, u);
    return { prompt: `Factorise \\(${x.rev ? pTex([E[1], E[0]]) : pTex(E)}\\).`, answer: ans({ boxes: [String(x.a), bt, String(x.a), bt] }, disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B17.perfect-square
const gPerfect = {
  version: 1,
  inputs: '{a: int > 0, b: int ≠ 0, two: bool} — the expression is the expansion of (a·x + b·u)², u = y when two, else 1; gcd(a, |b|) = 1',
  draw(L, r) {
    if (L === 1) return { a: 1, b: int(r, 1, 15), two: false };
    if (L === 2) return { a: 1, b: -int(r, 1, 15), two: false };
    if (L === 3) return pick(r, (z) => ({ a: int(z, 2, 6), b: nz(z, -9, 9), two: false }), (x) => gcd(x.a, Math.abs(x.b)) === 1);
    return pick(r, (z) => ({ a: int(z, 1, 6), b: nz(z, -9, 9), two: true }), (x) => gcd(x.a, Math.abs(x.b)) === 1 && x.a * Math.abs(x.b) > 1);
  },
  build(L, x) {
    const u = x.two ? 1 : 0;
    const f = lin(x.a, x.b, x.two); const E = pmul(f, f);
    const p = tTex(T(x.a, 1)), q = yT(Math.abs(x.b), u);
    const mid = 2 * x.a * x.b;
    const disp = `${br(f)}^2`;
    const lines = [
      `First and last terms are squares: \\(${tTex(E[0])} = (${p})^2\\) and \\(${tTex(E[2])} = ${u ? `(${q})^2` : `${q}^2`}\\)`,
      `Check the middle term: \\(2 \\times ${p} \\times ${q} = ${tTex(T(Math.abs(mid), 1, u))}\\), and it is ${mid < 0 ? 'negative, so use \\(-\\)' : 'positive, so use \\(+\\)'} in the bracket`,
    ];
    return { prompt: `Factorise \\(${x.rev ? pTex([E[1], E[0]]) : pTex(E)}\\).`, answer: ans({ boxes: [String(x.a), boxTerm(x.b, u)] }, disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B17.cubes
const gCubes = {
  version: 1,
  inputs: '{a: int > 0, b: int ≠ 0, two: bool, rev?: bool} — the expression is a³x³ + b³u³ (b < 0 gives a difference), u = y when two, else 1; gcd(a, |b|) = 1; rev shows the number term first (b³ + x³, −b³ + x³); answer (a·x + b·u)(a²x² − a·b·x·u + b²u²)',
  draw(L, r) {
    // L1–L2 (a = 1, one letter: Topic Map) widened in the algebra release (item 8): the number term may come first
    if (L === 1) return { a: 1, b: int(r, 1, 10), two: false, rev: r() < 0.5 };
    if (L === 2) return { a: 1, b: -int(r, 1, 10), two: false, rev: r() < 0.5 };
    if (L === 3) return pick(r, (z) => ({ a: int(z, 2, 5), b: nz(z, -7, 7), two: false }), (x) => gcd(x.a, Math.abs(x.b)) === 1);
    return pick(r, (z) => ({ a: int(z, 1, 4), b: nz(z, -5, 5), two: true }), (x) => gcd(x.a, Math.abs(x.b)) === 1 && x.a * Math.abs(x.b) > 1);
  },
  build(L, x) {
    const u = x.two ? 1 : 0; const { a, b } = x;
    const E = [T(a ** 3, 3), T(b ** 3, 0, 3 * u)];
    const f1 = lin(a, b, x.two), f2 = norm([T(a * a, 2), T(-a * b, 1, u), T(b * b, 0, 2 * u)]);
    const plus = b > 0; const p = tTex(T(a, 1)), q = yT(Math.abs(b), u);
    const disp = `${br(f1)}${br(f2)}`;
    const lines = [
      `Write as cubes: \\(${tTex(E[0])} = (${p})^3\\) and \\(${yT(Math.abs(b) ** 3, 3 * u)} = ${u ? `(${q})^3` : `${q}^3`}\\)`,
      `Use \\(p^3 ${plus ? '+' : '-'} q^3 = (p ${plus ? '+' : '-'} q)(p^2 ${plus ? '-' : '+'} pq + q^2)\\) with \\(p = ${p}\\) and \\(q = ${q}\\)`,
      `\\(p^2 = ${tTex(T(a * a, 2))}\\), \\(pq = ${tTex(T(a * Math.abs(b), 1, u))}\\), \\(q^2 = ${yT(b * b, 2 * u)}\\)`,
    ];
    return { prompt: `Factorise \\(${x.rev ? pTex([E[1], E[0]]) : pTex(E)}\\).`, answer: ans({ boxes: [String(a), boxTerm(b, u), String(a * a), boxTerm(-a * b, u), boxTerm(b * b, 2 * u)] }, disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B17.grouping
// (a·U + b)(c·V + d): kind "xy": U = x, V = y; kind "x2": U = x², V = x.
const gGrouping = {
  version: 1,
  inputs: '{kind: "xy"|"x2", a: int > 0, b: int ≠ 0, c: int > 0, d: int ≠ 0, order: int[4]} — factors (a·U + b)(c·V + d) with U = x, V = y (xy) or U = x², V = x (x2); the expression shows the four expanded terms [ac·UV, ad·U, bc·V, bd] in the order given by order (indexes into that list); gcd(a, |b|) = gcd(c, |d|) = 1',
  draw(L, r) {
    const ok = (x) => gcd(x.a, Math.abs(x.b)) === 1 && gcd(x.c, Math.abs(x.d)) === 1;
    if (L === 1) return { kind: 'xy', a: 1, b: int(r, 1, 9), c: 1, d: int(r, 1, 9), order: [0, 1, 2, 3] };
    if (L === 2) return pick(r, (z) => ({ kind: 'xy', a: 1, b: nz(z, -9, 9), c: 1, d: nz(z, -9, 9), order: [0, 1, 2, 3] }), (x) => x.b < 0 || x.d < 0);
    if (L === 3) return pick(r, (z) => ({ kind: 'xy', a: int(z, 1, 4), b: nz(z, -9, 9), c: int(z, 1, 4), d: nz(z, -9, 9), order: choose(z, [[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]]) }), (x) => ok(x) && x.a * x.c > 1);
    return pick(r, (z) => ({ kind: 'x2', a: int(z, 1, 3), b: nz(z, -9, 9), c: int(z, 1, 3), d: nz(z, -9, 9), order: choose(z, [[0, 1, 2, 3], [0, 2, 1, 3]]) }), ok);
  },
  build(L, x) {
    const { a, b, c, d } = x; const xy = x.kind === 'xy';
    const U = xy ? [1, 0] : [2, 0], V = xy ? [0, 1] : [1, 0];
    const t = (k, m) => ({ c: F(k), x: m[0], y: m[1] });
    const terms = [t(a * c, [U[0] + V[0], U[1] + V[1]]), t(a * d, U), t(b * c, V), t(b * d, [0, 0])];
    const shown = x.order.map((i) => terms[i]);
    const f1 = [t(a, U), t(b, [0, 0])], f2 = [t(c, V), t(d, [0, 0])];
    const disp = `${br(f1)}${br(f2)}`;
    const lines = [];
    if (x.order.join() !== '0,1,2,3') lines.push(`Reorder so each pair shares a factor: \\(${pTex(terms)}\\)`);
    lines.push(`Group in pairs: \\((${pTex(terms.slice(0, 2))}) ${b * c < 0 ? '-' : '+'} (${pTex([t(Math.abs(b * c), V), t(b * c < 0 ? -b * d : b * d, [0, 0])])})\\)`);
    const bAbs = Math.abs(b);
    lines.push(`Take out a factor from each pair: \\(${tTex(t(a, U))}${br(f2)} ${b < 0 ? '-' : '+'} ${bAbs === 1 ? '' : bAbs}${br(f2)}\\)`);
    lines.push(`Take out the shared bracket \\(${br(f2)}\\): \\(${disp}\\)`);
    const box = (k, m) => pMath([t(k, m)]);
    return { prompt: `Factorise \\(${pTex(shown)}\\).`, answer: ans({ boxes: [box(a, U), String(b), box(c, V), String(d)] }, disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B17.fully
// value = k · x^xp · y^yp · Π factors; each factor is a list of terms [c, xPow, yPow] with no common number
const gFully = {
  version: 1,
  inputs: '{k: int > 0, xp: 0|1, yp: 0|1, fs: [c, xPow, yPow][][]} — the expression is the expansion of k·x^xp·y^yp·(product of the factors fs); each factor has integer terms with no common factor and a positive first term',
  draw(L, r) {
    if (L === 1) { const p = int(r, 1, 7), q = int(r, 1, 7); return { k: int(r, 2, 5), xp: 0, yp: 0, fs: [[[1, 1, 0], [p, 0, 0]], [[1, 1, 0], [q, 0, 0]]] }; }
    if (L === 2) {
      if (r() < 0.5) { const b = int(r, 1, 9); return { k: int(r, 2, 6), xp: 0, yp: 0, fs: [[[1, 1, 0], [b, 0, 0]], [[1, 1, 0], [-b, 0, 0]]] }; }
      return pick(r, (z) => ({ k: int(z, 2, 5), xp: 0, yp: 0, fs: [[[1, 1, 0], [nz(z, -7, 7), 0, 0]], [[1, 1, 0], [nz(z, -7, 7), 0, 0]]] }),
        (x) => (x.fs[0][1][0] < 0 || x.fs[1][1][0] < 0) && x.fs[0][1][0] + x.fs[1][1][0] !== 0);
    }
    if (L === 3) {
      const kind = int(r, 0, 2);
      if (kind === 0) { const b = int(r, 1, 6); return { k: int(r, 1, 5), xp: 1, yp: 0, fs: [[[1, 1, 0], [b, 0, 0]], [[1, 1, 0], [-b, 0, 0]]] }; }
      if (kind === 1) return pick(r, (z) => ({ k: int(z, 1, 4), xp: 1, yp: 0, fs: [[[1, 1, 0], [nz(z, -6, 6), 0, 0]], [[1, 1, 0], [nz(z, -6, 6), 0, 0]]] }), (x) => x.fs[0][1][0] + x.fs[1][1][0] !== 0);
      return pick(r, (z) => ({ k: int(z, 2, 4), xp: 0, yp: 0, fs: [[[int(z, 2, 3), 1, 0], [nz(z, -5, 5), 0, 0]], [[1, 1, 0], [nz(z, -6, 6), 0, 0]]] }),
        (x) => gcd(x.fs[0][0][0], Math.abs(x.fs[0][1][0])) === 1 && x.fs[0][0][0] * x.fs[1][1][0] + x.fs[0][1][0] !== 0);
    }
    const kind = int(r, 0, 2);
    if (kind === 0) { const b = int(r, 1, 7); return { k: int(r, 1, 5), xp: 0, yp: 1, fs: [[[1, 1, 0], [b, 0, 0]], [[1, 1, 0], [-b, 0, 0]]] }; }
    if (kind === 1) { const b = int(r, 1, 3); return { k: int(r, 1, 3), xp: 0, yp: 0, fs: [[[1, 2, 0], [b * b, 0, 0]], [[1, 1, 0], [b, 0, 0]], [[1, 1, 0], [-b, 0, 0]]] }; }
    const b = int(r, 1, 6); return { k: int(r, 2, 5), xp: 1, yp: 0, fs: [[[1, 1, 0], [b, 0, 1]], [[1, 1, 0], [-b, 0, 1]]] };
  },
  build(L, x) {
    const facs = x.fs.map((f) => fromArr(f));
    const inner = pprod(facs);
    const hcf = [T(x.k, x.xp, x.yp)];
    const E = pmul(hcf, inner);
    const hcfTex = x.k === 1 && !x.xp && !x.yp ? '' : tTex(hcf[0]);
    // merge equal factors into a square for display/value
    const keyOf = (f) => pMath(f);
    const groups = [];
    for (const f of facs) { const g = groups.find((z) => keyOf(z.f) === keyOf(f)); if (g) g.n++; else groups.push({ f, n: 1 }); }
    const disp = hcfTex + groups.map((g) => br(g.f) + (g.n > 1 ? `^${g.n}` : '')).join('');
    const value = [x.k === 1 ? null : String(x.k), x.xp ? 'x' : null, x.yp ? 'y' : null, ...groups.map((g) => brM(g.f) + (g.n > 1 ? `^${g.n}` : ''))].filter(Boolean).join('*');
    const lines = [];
    if (hcfTex) lines.push(`Take out the highest common factor \\(${hcfTex}\\): \\(${hcfTex}(${pTex(inner)})\\)`);
    if (facs.length === 3) {
      const q = pmul(facs[1], facs[2]);
      lines.push(`\\(${pTex(inner)}\\) is a difference of two squares: \\(${br(facs[0])}${br(q)}\\)`);
      lines.push(`\\(${pTex(q)}\\) is another difference of two squares: \\(${br(facs[1])}${br(facs[2])}\\)`);
    } else {
      const isDots = inner.length === 2;
      lines.push(`Factorise the bracket${isDots ? ' (a difference of two squares)' : ''}: \\(${pTex(inner)} = ${groups.map((g) => br(g.f) + (g.n > 1 ? `^${g.n}` : '')).join('')}\\)`);
    }
    return { prompt: `Factorise fully \\(${pTex(E)}\\).`, answer: ans(value, disp), solution: fin(lines, disp) };
  },
};

export const gens = {
  'B17.quad-a1': gQuadA1, 'B17.quad-a': gQuadA, 'B17.dots': gDots, 'B17.perfect-square': gPerfect,
  'B17.cubes': gCubes, 'B17.grouping': gGrouping, 'B17.fully': gFully,
};

// ------------------------------------------------------------------ B17.fp-fully
const fpFully = {
  version: 1,
  inputs: '{k: int > 0, a: int > 0, b: int > 0, v: "x"|"y"} — v = "x": the expression is k·x·(a²x² − b²) expanded = k·a²·x³ − k·b²·x; v = "y": k·y·(a²x² − b²) = k·a²·x²·y − k·b²·y. gcd(a, b) = 1',
  draw(L, r) {
    if (L === 1) return { k: int(r, 2, 5), a: 1, b: int(r, 1, 5), v: 'x' };
    if (L === 2) return { k: int(r, 2, 9), a: 1, b: int(r, 2, 9), v: 'x' };
    if (L === 3) return pick(r, (z) => ({ k: int(z, 1, 5), a: int(z, 2, 5), b: int(z, 1, 7), v: 'x' }), (x) => gcd(x.a, x.b) === 1);
    return pick(r, (z) => ({ k: int(z, 2, 6), a: int(z, 1, 4), b: int(z, 1, 7), v: 'y' }), (x) => gcd(x.a, x.b) === 1 && x.a * x.b > 1);
  },
  build(L, x) {
    const { k, a, b } = x; const vy = x.v === 'y';
    const hcf = T(k, vy ? 0 : 1, vy ? 1 : 0);
    const inner = [T(a * a, 2), T(-b * b)];
    const E = pmul([hcf], inner);
    const hT = tTex(hcf), hM = pMath([hcf]);
    const f1 = lin(a, b), f2 = lin(a, -b);
    const disp = `${hT}${br(f1)}${br(f2)}`;
    const value = `${hM}*${brM(f1)}*${brM(f2)}`;
    const steps = [
      { prompt: `Take out the highest common factor of \\(${pTex(E)}\\).`, subskill: 'B11.common-factor',
        answer: ans({ boxes: [hM, pMath([inner[0]]), String(-b * b)] }, `${hT}(${pTex(inner)})`) },
      { prompt: `Factorise \\(${pTex(inner)}\\).`, subskill: 'B17.dots', answer: ans({ boxes: [String(a), String(b), String(a), String(b)] }, `${br(f1)}${br(f2)}`) },
      { prompt: `Write \\(${pTex(E)}\\) fully factorised.`, subskill: 'B17.fully', answer: ans(value, disp) },
    ];
    return {
      prompt: `Factorise fully \\(${pTex(E)}\\).`, steps, answer: ans(value, disp),
      solution: [`The highest common factor is \\(${hT}\\): \\(${hT}(${pTex(inner)})\\)`,
        `\\(${pTex(inner)}\\) is a difference of two squares: \\(${br(f1)}${br(f2)}\\)`, `Answer: \\(${disp}\\)`],
    };
  },
};
export const fullProblems = { 'B17.fp-fully': fpFully };
