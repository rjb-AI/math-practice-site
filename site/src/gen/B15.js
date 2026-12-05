// B15 Simultaneous linear equations (Topic Map v5.1 B15). Contract §3. No calculator. All solving is exact (fractions).
import { F, key, texQ, gcd, lcm } from '../core/num.js';
import { int, choose, pick } from '../core/rng.js';

const nz = (r, lo, hi) => pick(r, (q) => int(q, lo, hi), (v) => v !== 0);
const ans = (value, display, params) => (params ? { value, display, params } : { value, display });
const fin = (lines, display) => [...lines, `Answer: \\(${display}\\)`];
const par = (n) => (F(n).s < 0n ? `(${texQ(F(n))})` : texQ(F(n)));
const CIRC = ['①', '②', '③'];

// a·u + b·v (+ c·w) with integer or fraction coefficients, LaTeX
function lhsTex(cs, vs) {
  const out = [];
  cs.forEach((c, i) => {
    c = F(c); if (c.equals(0)) return;
    const a = c.abs(); const body = (a.equals(1) ? '' : texQ(a)) + vs[i];
    out.push(out.length === 0 ? (c.s < 0n ? '-' : '') + body : (c.s < 0n ? ' - ' : ' + ') + body);
  });
  return out.length ? out.join('') : '0';
}
const eqTex = (cs, rhs, vs) => `${lhsTex(cs, vs)} = ${texQ(F(rhs))}`;
// m·x + k as LaTeX (gradient form)
const mxk = (m, k, v = 'x') => { const t = lhsTex([m], [v]); const K = F(k); return F(m).equals(0) ? texQ(K) : K.equals(0) ? t : `${t} ${K.s < 0n ? '-' : '+'} ${texQ(K.abs())}`; };
const ptTex = (x, y) => `(${texQ(x)}, ${texQ(y)})`;

// Equation forms (inputs): {f:"std",a,b,c}: a·x + b·y = c | {f:"y",m,k}: y = m·x + k | {f:"x",m,k}: x = m·y + k
// {f:"ry",a,m,k}: a·y = m·x + k | {f:"rx",a,m,k}: a·x = m·y + k
export function toStd(e) {
  if (e.f === 'std') return [F(e.a), F(e.b), F(e.c)];
  if (e.f === 'y') return [F(e.m).neg(), F(1), F(e.k)];
  if (e.f === 'x') return [F(1), F(e.m).neg(), F(e.k)];
  if (e.f === 'ry') return [F(e.m).neg(), F(e.a), F(e.k)];
  return [F(e.a), F(e.m).neg(), F(e.k)];
}
function formTex(e, vs = ['x', 'y']) {
  const [X, Y] = vs;
  if (e.f === 'std') return eqTex([e.a, e.b], e.c, vs);
  if (e.f === 'y') return `${Y} = ${mxk(e.m, e.k, X)}`;
  if (e.f === 'x') return `${X} = ${mxk(e.m, e.k, Y)}`;
  if (e.f === 'ry') return `${lhsTex([e.a], [Y])} = ${mxk(e.m, e.k, X)}`;
  return `${lhsTex([e.a], [X])} = ${mxk(e.m, e.k, Y)}`;
}
export function solve2(E1, E2) {
  const [a1, b1, c1] = E1, [a2, b2, c2] = E2; const det = a1.mul(b2).sub(a2.mul(b1));
  if (det.equals(0)) return null;
  return [c1.mul(b2).sub(c2.mul(b1)).div(det), a1.mul(c2).sub(a2.mul(c1)).div(det)];
}
const N = (f) => Number(f.s * f.n) / Number(f.d);
const isInt = (f) => f.d === 1n;

// Elimination worked from two standard-form equations with whole coefficients. Returns solution lines and [x, y].
export function elimLines(E1, E2, vs = ['x', 'y']) {
  const [a1, b1, c1] = E1.map(N), [a2, b2, c2] = E2.map(N);
  let k = 1; // eliminate y (index 1) unless the x coefficients already match in size and the y ones don't
  if (Math.abs(a1) === Math.abs(a2) && Math.abs(b1) !== Math.abs(b2)) k = 0;
  const e1 = [a1, b1, c1], e2 = [a2, b2, c2];
  const L = lcm(Math.abs(e1[k]), Math.abs(e2[k])); const m1 = L / Math.abs(e1[k]), m2 = L / Math.abs(e2[k]);
  const f1 = e1.map((v) => v * m1), f2 = e2.map((v) => v * m2);
  const same = Math.sign(f1[k]) === Math.sign(f2[k]);
  const res = f1.map((v, i) => (same ? v - f2[i] : v + f2[i]));
  const o = 1 - k; // the variable that is left
  const val = F(res[2], res[o]);
  const lines = [];
  const mul = [];
  if (m1 !== 1) mul.push(`① × ${m1}: \\(${eqTex([f1[0], f1[1]], f1[2], vs)}\\)`);
  if (m2 !== 1) mul.push(`② × ${m2}: \\(${eqTex([f2[0], f2[1]], f2[2], vs)}\\)`);
  if (mul.length) lines.push(`Make the \\(${vs[k]}\\) terms the same size. ${mul.join('; ')}`);
  lines.push(`${same ? 'Subtract' : 'Add'} the equations to remove \\(${vs[k]}\\): \\(${eqTex(o === 0 ? [res[0], 0] : [0, res[1]], res[2], vs)}\\), so \\(${vs[o]} = ${texQ(val)}\\)`);
  // substitute into ① (or ② when ① has no term in the other variable)
  const use = e1[k] !== 0 ? e1 : e2; const tag = use === e1 ? '①' : '②';
  const rest = F(use[2]).sub(F(use[o]).mul(val)); const other = rest.div(use[k]);
  const subT = `${use[o] === 1 ? '' : use[o] === -1 ? '-' : use[o]}${use[o] === 1 || use[o] === -1 ? par(val) : ` \\times ${par(val)}`}`;
  lines.push(`Substitute into ${tag}: \\(${subT} ${use[k] < 0 ? '-' : '+'} ${Math.abs(use[k]) === 1 ? '' : Math.abs(use[k])}${vs[k]} = ${use[2]}\\), so \\(${vs[k]} = ${texQ(other)}\\)`);
  const sol = k === 1 ? [val, other] : [other, val];
  return { lines, sol };
}

// ------------------------------------------------------------------ B15.substitution
const gSubst = {
  version: 1,
  inputs: '{eqs: [E1, E2]} — E1 is {f:"y",m,k} (y = m·x + k), {f:"x",m,k} (x = m·y + k) or {f:"std",a,b,c} with b = ±1; E2 is {f:"std",a,b,c} (a·x + b·y = c). Answer (x, y)',
  draw(L, r) {
    if (L === 1) return pick(r, (z) => { const X = int(z, 1, 9), Y = int(z, 1, 9), m = int(z, 1, 4), a = int(z, 1, 5), b = int(z, 1, 5);
      return { eqs: [{ f: 'y', m, k: Y - m * X }, { f: 'std', a, b, c: a * X + b * Y }] }; }, () => true);
    if (L === 2) return pick(r, (z) => { const X = int(z, -9, 9), Y = int(z, -9, 9), m = nz(z, -4, 4), a = nz(z, -6, 6), b = nz(z, -6, 6);
      return z() < 0.5 ? { eqs: [{ f: 'y', m, k: Y - m * X }, { f: 'std', a, b, c: a * X + b * Y }] } : { eqs: [{ f: 'x', m, k: X - m * Y }, { f: 'std', a, b, c: a * X + b * Y }] }; },
    (x) => (x.eqs[0].f === 'y' ? x.eqs[1].a + x.eqs[1].b * x.eqs[0].m : x.eqs[1].a * x.eqs[0].m + x.eqs[1].b) !== 0);
    if (L === 3) return pick(r, (z) => ({ eqs: [{ f: 'y', m: nz(z, -5, 5), k: int(z, -9, 9) }, { f: 'std', a: nz(z, -6, 6), b: nz(z, -6, 6), c: int(z, -20, 20) }] }),
      (x) => { const s = solve2(toStd(x.eqs[0]), toStd(x.eqs[1])); return s && !isInt(s[0]) && Number(s[0].d) <= 9; });
    return pick(r, (z) => { const X = int(z, -9, 9), Y = int(z, -9, 9), a1 = nz(z, -6, 6), b1 = choose(z, [1, -1]), a = nz(z, -7, 7), b = nz(z, -7, 7);
      return { eqs: [{ f: 'std', a: a1, b: b1, c: a1 * X + b1 * Y }, { f: 'std', a, b, c: a * X + b * Y }] }; },
    (x) => solve2(toStd(x.eqs[0]), toStd(x.eqs[1])) !== null && Math.abs(x.eqs[0].a) !== 1);
  },
  build(L, x) {
    const [E1, E2] = x.eqs; const S1 = toStd(E1), S2 = toStd(E2);
    const [X, Y] = solve2(S1, S2);
    const lines = [];
    let e1 = E1;
    if (E1.f === 'std') { // b = ±1: rearrange for y
      const m = F(-E1.a).div(E1.b), k = F(E1.c).div(E1.b);
      e1 = { f: 'y', m: N(m), k: N(k) };
      lines.push(`Rearrange the first equation for \\(y\\): \\(y = ${mxk(m, k)}\\)`);
    }
    const { a, b, c } = E2;
    if (e1.f === 'y') {
      const coef = F(a).add(F(b).mul(e1.m)), rhs = F(c).sub(F(b).mul(e1.k));
      lines.push(`Substitute into \\(${formTex(E2)}\\): \\(${lhsTex([a], ['x'])} ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}(${mxk(e1.m, e1.k)}) = ${c}\\)`);
      lines.push(`Expand and collect: \\(${lhsTex([coef], ['x'])} = ${texQ(rhs)}\\), so \\(x = ${texQ(X)}\\)`);
      lines.push(`Substitute back: \\(y = ${F(e1.m).equals(1) ? '' : F(e1.m).equals(-1) ? '-' : `${texQ(F(e1.m))} \\times `}${par(X)}${e1.k ? ` ${e1.k < 0 ? '-' : '+'} ${Math.abs(e1.k)}` : ''} = ${texQ(Y)}\\)`);
    } else {
      const coef = F(a).mul(e1.m).add(F(b)), rhs = F(c).sub(F(a).mul(e1.k));
      lines.push(`Substitute into \\(${formTex(E2)}\\): \\(${a === 1 ? '' : a === -1 ? '-' : a}(${mxk(e1.m, e1.k, 'y')}) ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}y = ${c}\\)`);
      lines.push(`Expand and collect: \\(${lhsTex([coef], ['y'])} = ${texQ(rhs)}\\), so \\(y = ${texQ(Y)}\\)`);
      lines.push(`Substitute back: \\(x = ${F(e1.m).equals(1) ? '' : F(e1.m).equals(-1) ? '-' : `${texQ(F(e1.m))} \\times `}${par(Y)}${e1.k ? ` ${e1.k < 0 ? '-' : '+'} ${Math.abs(e1.k)}` : ''} = ${texQ(X)}\\)`);
    }
    const disp = ptTex(X, Y);
    const pre = L === 4 ? 'Find the point where the lines ' : 'Solve by substitution: ';
    const prompt = L === 4 ? `${pre}\\(${formTex(E1)}\\) and \\(${formTex(E2)}\\) cross. Use substitution and give the point as \\((x, y)\\).`
      : `${pre}\\(${formTex(E1)}\\) and \\(${formTex(E2)}\\). Give the answer as \\((x, y)\\).`;
    return { prompt, answer: ans([key(X), key(Y)], disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B15.elimination
const gElim = {
  version: 1,
  inputs: '{eqs: [E1, E2]} — each {f:"std",a,b,c} (a·x + b·y = c) or, at L4, {f:"rx",a,m,k} (a·x = m·y + k) / {f:"ry",a,m,k} (a·y = m·x + k). Answer (x, y)',
  draw(L, r) {
    const whole = (A1, B1, A2, B2, lo, hi, z) => { const X = int(z, lo, hi), Y = int(z, lo, hi); return { eqs: [{ f: 'std', a: A1, b: B1, c: A1 * X + B1 * Y }, { f: 'std', a: A2, b: B2, c: A2 * X + B2 * Y }] }; };
    const det = (x) => solve2(toStd(x.eqs[0]), toStd(x.eqs[1])) !== null;
    if (L === 1) return pick(r, (z) => { const a1 = int(z, 1, 6), b1 = int(z, 1, 6), a2 = int(z, 1, 6); const b2 = choose(z, [b1, -b1]); return z() < 0.7 ? whole(a1, b1, a2, b2, 1, 9, z) : whole(a1, b1, choose(z, [a1, -a1]), int(z, 1, 6), 1, 9, z); }, det);
    if (L === 2) return pick(r, (z) => whole(nz(z, -6, 6), nz(z, -6, 6), nz(z, -6, 6), nz(z, -6, 6), -9, 9, z),
      (x) => { const [p, q] = x.eqs; const L1 = lcm(Math.abs(p.b), Math.abs(q.b)), L0 = lcm(Math.abs(p.a), Math.abs(q.a)); return det(x) && L1 > Math.max(Math.abs(p.b), Math.abs(q.b)) && L0 > Math.max(Math.abs(p.a), Math.abs(q.a)); });
    if (L === 3) return pick(r, (z) => ({ eqs: [{ f: 'std', a: nz(z, -7, 7), b: nz(z, -7, 7), c: int(z, -20, 20) }, { f: 'std', a: nz(z, -7, 7), b: nz(z, -7, 7), c: int(z, -20, 20) }] }),
      (x) => { const s = solve2(toStd(x.eqs[0]), toStd(x.eqs[1])); return s && (!isInt(s[0]) || !isInt(s[1])) && Number(s[0].d) <= 12 && Number(s[1].d) <= 12 && Math.abs(N(s[0])) <= 12 && Math.abs(N(s[1])) <= 12; });
    return pick(r, (z) => { const X = int(z, -9, 9), Y = int(z, -9, 9), a = int(z, 2, 9), m = nz(z, -9, 9), a2 = int(z, 2, 9), b2 = nz(z, -9, 9);
      return { eqs: [{ f: 'rx', a, m, k: a * X - m * Y }, { f: 'std', a: a2, b: b2, c: a2 * X + b2 * Y }] }; }, det);
  },
  build(L, x) {
    const S = x.eqs.map(toStd);
    const lines = [];
    if (x.eqs.some((e) => e.f !== 'std')) lines.push(`Line the equations up: ① \\(${eqTex([S[0][0], S[0][1]], S[0][2], ['x', 'y'])}\\), ② \\(${eqTex([S[1][0], S[1][1]], S[1][2], ['x', 'y'])}\\)`);
    else lines.push(`Label them: ① \\(${formTex(x.eqs[0])}\\), ② \\(${formTex(x.eqs[1])}\\)`);
    const el = elimLines(S[0], S[1]);
    const disp = ptTex(...el.sol);
    return { prompt: `Solve by elimination: \\(${formTex(x.eqs[0])}\\) and \\(${formTex(x.eqs[1])}\\). Give the answer as \\((x, y)\\).`,
      answer: ans(el.sol.map(key), disp), solution: fin([...lines, ...el.lines], disp) };
  },
};

// ------------------------------------------------------------------ B15.graphical
// y = m·x + k as a·x + b·y = c with whole numbers, a > 0 (or b > 0 when a = 0)
function stdOf(m, k) {
  const d = lcm(Number(m.d), Number(k.d)); // d·y = d·m·x + d·k → −d·m·x + d·y = d·k
  let a = -N(m) * d, b = d, c = N(k) * d; if (a < 0) { a = -a; b = -b; c = -c; } if (a === 0 && b < 0) { b = -b; c = -c; }
  return [a, b, c];
}
const gGraph = {
  version: 1,
  inputs: '{X: int, Y: int, m: [string, string] (gradients as fractions), form: "y"|"std"} — lines A and B pass through (X, Y) with gradients m[0], m[1]: y = m·x + (Y − m·X); form std labels them as a·x + b·y = c. Answer (X, Y)',
  draw(L, r) {
    const ok = (x) => x.m[0] !== x.m[1] && x.m.every((m) => { const k = F(x.Y).sub(F(m).mul(x.X)); return Math.abs(N(k)) <= 8; });
    if (L === 1) return pick(r, (z) => ({ X: int(z, 0, 5), Y: int(z, 0, 6), m: [String(int(z, 1, 3)), String(-int(z, 1, 3))], form: 'y' }), ok);
    if (L === 2) return pick(r, (z) => ({ X: int(z, -5, 5), Y: int(z, -5, 5), m: [String(int(z, -3, 3)), String(int(z, -3, 3))], form: 'y' }), ok);
    const M3 = ['1/2', '-1/2', '1/3', '-1/3', '2/3', '-2/3', '3/2', '-3/2', '2', '-2', '3', '-3', '1', '-1'];
    if (L === 3) return pick(r, (z) => ({ X: int(z, -5, 5), Y: int(z, -5, 5), m: [choose(z, M3.slice(0, 8)), choose(z, M3)], form: 'y' }), ok);
    return pick(r, (z) => ({ X: int(z, -5, 5), Y: int(z, -5, 5), m: [choose(z, M3), choose(z, M3)], form: 'std' }), ok);
  },
  build(L, x) {
    const X = F(x.X), Y = F(x.Y);
    const ls = x.m.map((ms) => { const m = F(ms); const k = Y.sub(m.mul(X)); return { m, k }; });
    const tex = ls.map(({ m, k }) => (x.form === 'y' ? `y = ${mxk(m, k)}` : (([a, b, c]) => eqTex([a, b], c, ['x', 'y']))(stdOf(m, k))));
    const figure = { type: 'grid', xMin: -8, xMax: 8, yMin: -8, yMax: 8, xStep: 1, yStep: 1, lines: ls.map(({ m, k }, i) => ({ m: N(m), c: N(k), label: i ? 'B' : 'A' })) };
    const chk = ls.map(({ m, k }, i) => {
      const name = `line ${i ? 'B' : 'A'}`;
      if (x.form === 'std') { const [a, b, c] = stdOf(m, k); return `${name}: \\(${a === 1 ? '' : a === -1 ? '-' : `${a} \\times `}${par(X)} ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : `${Math.abs(b)} \\times `}${par(Y)} = ${c}\\)`; }
      if (m.equals(1) && k.equals(0)) return `${name}: \\(y = x\\), and \\(x = ${texQ(X)}\\) gives \\(y = ${texQ(Y)}\\)`;
      if (m.equals(0)) return `${name}: \\(y = ${texQ(k)}\\) for every \\(x\\)`;
      if (X.equals(0)) return `${name}: \\(x = 0\\) gives \\(y = ${texQ(k)}\\), its \\(y\\)-intercept`;
      const mt = m.equals(0) ? '' : m.equals(1) ? par(X) : m.equals(-1) ? `-${par(X)}` : `${texQ(m)} \\times ${par(X)}`;
      const kt = k.equals(0) ? '' : mt ? ` ${k.s < 0n ? '-' : '+'} ${texQ(k.abs())}` : texQ(k);
      return `${name}: \\(y = ${mt}${kt} = ${texQ(Y)}\\)`;
    });
    const disp = ptTex(X, Y);
    const lines = [`The two lines cross at the grid point \\(${disp}\\)`, `Check it fits both: ${chk.join('; ')}`];
    return { prompt: `The graph shows line A, \\(${tex[0]}\\), and line B, \\(${tex[1]}\\). Use the graph to solve the two equations together. Give the answer as \\((x, y)\\).`,
      answer: ans([key(X), key(Y)], disp), solution: fin(lines, disp), figure };
  },
};

// ------------------------------------------------------------------ B15.special
const OPTS = ['one solution', 'no solution', 'infinitely many solutions'];
const gSpecial = {
  version: 1,
  inputs: '{eqs: [E1, E2]} — forms as B15.substitution / elimination ({f:"std"}, {f:"y"}, {f:"ry"}, {f:"rx"}); answer: the number of solutions, options "one solution" / "no solution" / "infinitely many solutions"',
  draw(L, r) {
    const want = choose(r, ['one', 'none', 'inf']);
    return pick(r, (z) => {
      const a = nz(z, -5, 5), b = nz(z, -5, 5), c = int(z, -12, 12);
      let k = L === 1 ? int(z, 1, 3) : choose(z, [-3, -2, 2, 3, 4]);
      if (want === 'none' && L === 1) k = choose(z, [1, 1, 2]);
      const c2 = want === 'inf' ? k * c : want === 'none' ? k * c + nz(z, -6, 6) : int(z, -12, 12);
      const [a2, b2] = want === 'one' ? [nz(z, -6, 6), nz(z, -6, 6)] : [k * a, k * b];
      if (L <= 2) return { eqs: [{ f: 'std', a: L === 1 ? Math.abs(a) : a, b: L === 1 ? Math.abs(b) : b, c }, { f: 'std', a: L === 1 && want !== 'one' ? k * Math.abs(a) : a2, b: L === 1 && want !== 'one' ? k * Math.abs(b) : b2, c: L === 1 && want === 'inf' ? k * c : c2 }], want };
      // L3: E1 as y = mx + k (b = 1 multiple); L4: both rearranged
      const m = nz(z, -4, 4), kk = int(z, -9, 9), t = choose(z, [-3, -2, 2, 3]);
      if (L === 3) { // y = m x + kk and t(−m x + y) = t·kk (+ shift)
        const E2 = want === 'one' ? { f: 'std', a: nz(z, -6, 6), b: nz(z, -6, 6), c: int(z, -12, 12) } : { f: 'std', a: -m * t, b: t, c: t * kk + (want === 'none' ? nz(z, -6, 6) : 0) };
        return { eqs: [{ f: 'y', m, k: kk }, E2], want };
      }
      const E1 = { f: 'ry', a: t, m: t * m, k: t * kk };
      const E2 = want === 'one' ? { f: 'rx', a: nz(z, 2, 6), m: nz(z, -6, 6), k: int(z, -12, 12) } : { f: 'std', a: -m, b: 1, c: kk + (want === 'none' ? nz(z, -6, 6) : 0) };
      return { eqs: [E1, E2], want };
    }, (x) => { const [A, B] = x.eqs.map(toStd); const det = A[0].mul(B[1]).sub(B[0].mul(A[1])); return x.want === 'one' ? !det.equals(0) && !A[1].equals(0) && !B[1].equals(0) : det.equals(0); });
  },
  build(L, x) {
    const [A, B] = x.eqs.map(toStd);
    const g = [A, B].map(([a, b, c]) => ({ m: a.neg().div(b), k: c.div(b) }));
    const det = A[0].mul(B[1]).sub(B[0].mul(A[1]));
    const v = !det.equals(0) ? OPTS[0] : g[0].k.equals(g[1].k) ? OPTS[2] : OPTS[1];
    const lines = [`Write both as \\(y = mx + c\\): \\(y = ${mxk(g[0].m, g[0].k)}\\) and \\(y = ${mxk(g[1].m, g[1].k)}\\)`];
    if (v === OPTS[0]) lines.push(`The gradients \\(${texQ(g[0].m)}\\) and \\(${texQ(g[1].m)}\\) are different, so the lines cross at exactly one point`);
    else if (v === OPTS[1]) lines.push(`Same gradient \\(${texQ(g[0].m)}\\) but different intercepts \\(${texQ(g[0].k)}\\) and \\(${texQ(g[1].k)}\\): parallel lines never meet`);
    else lines.push(`Same gradient \\(${texQ(g[0].m)}\\) and same intercept \\(${texQ(g[0].k)}\\): both equations are the same line`);
    return { prompt: `How many solutions do the equations \\(${formTex(x.eqs[0])}\\) and \\(${formTex(x.eqs[1])}\\) have together?`,
      answer: ans(v, `\\text{${v}}`, { options: OPTS }), solution: fin(lines, `\\text{${v}}`) };
  },
};

// ------------------------------------------------------------------ B15.form
const CTX = {
  sumdiff: { x: 'the larger number', y: 'the smaller number' },
  tickets: { x: 'the price of an adult ticket in £', y: 'the price of a child ticket in £' },
  pens: { x: 'the cost of a pen in pence', y: 'the cost of a pencil in pence' },
  farm: { x: 'the number of chickens', y: 'the number of cows' },
  lamps: { x: 'the power of a type A lamp in watts', y: 'the power of a type B lamp in watts' },
};
function formText(x) {
  const { a, b, c, d, P, Q } = x;
  if (x.ctx === 'sumdiff') return `Two numbers add up to \\(${P}\\) and differ by \\(${Q}\\).`;
  const n = (k, w) => `\\(${k}\\) ${w}${k === 1 ? '' : 's'}`;
  if (x.ctx === 'tickets') return `${n(a, 'adult ticket')} and ${n(b, 'child ticket')} cost £${P}. ${n(c, 'adult ticket')} and ${n(d, 'child ticket')} cost £${Q}.`;
  if (x.ctx === 'pens') return `${n(a, 'pen')} and ${n(b, 'pencil')} cost \\(${P}\\)p. ${n(c, 'pen')} and ${n(d, 'pencil')} cost \\(${Q}\\)p.`;
  if (x.ctx === 'farm') return `A farm has chickens and cows: \\(${P}\\) animals with \\(${Q}\\) legs in all. A chicken has 2 legs and a cow has 4.`;
  return `${n(a, 'type A lamp')} and ${n(b, 'type B lamp')} use \\(${P}\\) W. ${n(c, 'type A lamp')} and ${n(d, 'type B lamp')} use \\(${Q}\\) W.`;
}
const gForm = {
  version: 1,
  inputs: '{ctx: "sumdiff"|"tickets"|"pens"|"farm"|"lamps", a, b, c, d, P, Q: int} — the equations a·x + b·y = P and c·x + d·y = Q (sumdiff: 1,1,1,−1; farm: 1,1,2,4); x and y are named in the prompt (see spec). Answer (x, y)',
  draw(L, r) {
    const mk = (ctx, a, b, c, d, X, Y) => ({ ctx, a, b, c, d, P: a * X + b * Y, Q: c * X + d * Y });
    const ok = (x) => x.a * x.d - x.b * x.c !== 0;
    if (L === 1) { const Y = int(r, 1, 30), X = Y + int(r, 1, 30); return mk('sumdiff', 1, 1, 1, -1, X, Y); }
    const ctx = L === 2 ? choose(r, ['tickets', 'pens']) : L === 3 ? choose(r, ['tickets', 'pens', 'farm']) : choose(r, ['farm', 'lamps', 'tickets']);
    if (ctx === 'farm') { const X = int(r, 3, 40), Y = int(r, 2, 30); return mk('farm', 1, 1, 2, 4, X, Y); }
    return pick(r, (z) => {
      const n = () => int(z, 1, L === 2 ? 5 : 8);
      const X = ctx === 'tickets' ? int(z, 6, 25) : ctx === 'pens' ? int(z, 20, 120) : 5 * int(z, 2, 20);
      const Y = ctx === 'tickets' ? int(z, 2, X - 1) : ctx === 'pens' ? int(z, 5, X - 5) : 5 * int(z, 1, 20);
      return mk(ctx, n(), n(), n(), n(), X, Y);
    }, (x) => ok(x) && x.a !== x.c && x.b !== x.d);
  },
  build(L, x) {
    const S1 = [F(x.a), F(x.b), F(x.P)], S2 = [F(x.c), F(x.d), F(x.Q)];
    const el = elimLines(S1, S2);
    const disp = ptTex(...el.sol);
    const names = CTX[x.ctx];
    const lines = [`Equations: ① \\(${eqTex([x.a, x.b], x.P, ['x', 'y'])}\\) and ② \\(${eqTex([x.c, x.d], x.Q, ['x', 'y'])}\\)`, ...el.lines];
    return { prompt: `${formText(x)} Let \\(x\\) be ${names.x} and \\(y\\) be ${names.y}. Form two equations and solve them. Give the answer as \\((x, y)\\).`,
      answer: ans(el.sol.map(key), disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B15.three-unknowns
export function solve3(M) { // M: rows [a, b, c, d] (Fractions); Cramer's rule
  const det3 = (A) => A[0][0].mul(A[1][1].mul(A[2][2]).sub(A[1][2].mul(A[2][1]))).sub(A[0][1].mul(A[1][0].mul(A[2][2]).sub(A[1][2].mul(A[2][0])))).add(A[0][2].mul(A[1][0].mul(A[2][1]).sub(A[1][1].mul(A[2][0]))));
  const A = M.map((r) => r.slice(0, 3)); const D = det3(A); if (D.equals(0)) return null;
  return [0, 1, 2].map((j) => det3(A.map((r, i) => r.map((v, k) => (k === j ? M[i][3] : v)))).div(D));
}
const reduce = (row) => { const g = row.reduce((acc, v) => gcd(acc, Math.abs(v)), 0) || 1; const s = row.find((v) => v !== 0) < 0 ? -1 : 1; return row.map((v) => (v / g) * s); };
function elim3(eqs) { // returns {lines, sol} or null when the fixed route can't be used
  const E = eqs.map((r) => r.slice());
  if (E[0][0] === 0) return null;
  const parts = []; const R = [];
  for (const j of [1, 2]) {
    if (E[j][0] === 0) { R.push(E[j]); parts.push(`${CIRC[j]} has no \\(x\\)`); continue; }
    const row = reduce(E[j].map((v, i) => E[0][0] * v - E[j][0] * E[0][i]));
    R.push(row); parts.push(`\\(${E[0][0]}\\) × ${CIRC[j]} \\(-\\) \\(${par(E[j][0])}\\) × ① gives \\(${eqTex([row[1], row[2]], row[3], ['y', 'z'])}\\)`);
  }
  let [F2, F3] = R; if (F2[1] === 0) [F2, F3] = [F3, F2];
  if (F2[1] === 0) return null;
  const G = F3[1] === 0 ? F3 : reduce(F3.map((v, i) => F2[1] * v - F3[1] * F2[i]));
  if (G[2] === 0) return null;
  const z = F(G[3], G[2]);
  const y = F(F2[3]).sub(F(F2[2]).mul(z)).div(F2[1]);
  const x = F(E[0][3]).sub(F(E[0][1]).mul(y)).sub(F(E[0][2]).mul(z)).div(E[0][0]);
  const lines = [
    `Remove \\(x\\) using ①: ${parts.join('; ')}`,
    `${F3[1] === 0 ? 'One of these has no \\(y\\)' : 'Remove \\(y\\) from these two'}: ${G[2] === 1 ? `\\(z = ${texQ(z)}\\)` : `\\(${eqTex([0, G[2]], G[3], ['y', 'z'])}\\), so \\(z = ${texQ(z)}\\)`}`,
    `Substitute back: \\(${eqTex([F2[1], F2[2]], F2[3], ['y', 'z'])}\\) gives \\(y = ${texQ(y)}\\); then ① gives \\(x = ${texQ(x)}\\)`,
  ];
  return { lines, sol: [x, y, z] };
}
const gThree = {
  version: 1,
  inputs: '{eqs: [a, b, c, d][3], ctx: bool} — rows a·x + b·y + c·z = d (ctx: the same equations as mesh currents in amps). Answer [x, y, z]',
  draw(L, r) {
    const build = (z, rows, X, Y, Zv) => ({ eqs: rows.map(([a, b, c]) => [a, b, c, a * X + b * Y + c * Zv]), ctx: L === 4 });
    const good = (x) => { const s = solve3(x.eqs.map((rw) => rw.map((v) => F(v)))); return s && elim3(x.eqs) !== null; };
    if (L === 1) return pick(r, (z) => build(z, [[1, int(z, 0, 2), int(z, 0, 2)], [0, 1, int(z, 1, 2)], [0, 0, int(z, 1, 3)]], int(z, 1, 6), int(z, 1, 6), int(z, 1, 6)), good);
    if (L === 2) return pick(r, (z) => build(z, [0, 1, 2].map(() => [int(z, -2, 2), int(z, -2, 2), int(z, -2, 2)]), int(z, -5, 5), int(z, -5, 5), int(z, -5, 5)), (x) => good(x) && x.eqs[0][0] !== 0);
    if (L === 3) return pick(r, (z) => ({ eqs: [0, 1, 2].map(() => [int(z, -3, 3), int(z, -3, 3), int(z, -3, 3), int(z, -10, 10)]), ctx: false }),
      (x) => { if (!good(x)) return false; const s = solve3(x.eqs.map((rw) => rw.map((v) => F(v)))); return s.some((v) => !isInt(v)) && s.every((v) => Number(v.d) <= 12); });
    return pick(r, (z) => { const r1 = int(z, 1, 4), r2 = int(z, 1, 4); const R1 = r1 + int(z, 1, 6), R2 = r1 + r2 + int(z, 1, 6), R3 = r2 + int(z, 1, 6);
      return build(z, [[R1, -r1, 0], [-r1, R2, -r2], [0, -r2, R3]], int(z, 1, 6), int(z, 1, 6), int(z, 1, 6)); }, good);
  },
  build(L, x) {
    const el = elim3(x.eqs);
    const disp = `x = ${texQ(el.sol[0])},\\ y = ${texQ(el.sol[1])},\\ z = ${texQ(el.sol[2])}`;
    const eqs = x.eqs.map((rw, i) => `${CIRC[i]}\\ \\(${eqTex(rw.slice(0, 3), rw[3], ['x', 'y', 'z'])}\\)`).join(', ');
    const prompt = x.ctx ? `Mesh analysis of a circuit gives these equations for the loop currents \\(x\\), \\(y\\) and \\(z\\) (in amps): ${eqs}. Find \\(x\\), \\(y\\) and \\(z\\).`
      : `Solve the simultaneous equations ${eqs}.`;
    return { prompt, answer: ans(el.sol.map(key), disp, { n: 3 }), solution: fin(el.lines, disp) };
  },
};

export const gens = {
  'B15.substitution': gSubst, 'B15.elimination': gElim, 'B15.graphical': gGraph, 'B15.special': gSpecial,
  'B15.form': gForm, 'B15.three-unknowns': gThree,
};

// ------------------------------------------------------------------ B15.fp-loops
const fpLoops = {
  version: 1,
  inputs: '{e: [[a, b, c], [d, f, g]]} — loop equations a·I₁ + b·I₂ = c and d·I₁ + f·I₂ = g. Answer (I₁, I₂)',
  draw(L, r) {
    const mk = (z, a, b, d, f, X, Y) => ({ e: [[a, b, a * X + b * Y], [d, f, d * X + f * Y]] });
    const det = (x) => x.e[0][0] * x.e[1][1] - x.e[0][1] * x.e[1][0] !== 0;
    if (L === 1) return pick(r, (z) => mk(z, int(z, 2, 5), -1, -1, int(z, 2, 5), int(z, 1, 5), int(z, 1, 5)), det);
    if (L === 2) return pick(r, (z) => mk(z, int(z, 2, 9), -int(z, 2, 4), -int(z, 2, 4), int(z, 2, 9), int(z, 1, 6), int(z, -3, 6)), (x) => det(x) && Math.abs(x.e[0][1]) !== Math.abs(x.e[1][1]) && Math.abs(x.e[0][0]) !== Math.abs(x.e[1][0]));
    return pick(r, (z) => { const r12 = int(z, 1, 4); return { e: [[r12 + int(z, 1, 8), -r12, int(z, 1, 24)], [-r12, r12 + int(z, 1, 8), int(z, -6, 12)]] }; },
      (x) => { const s = solve2(...x.e.map((row) => row.map((v) => F(v)))); return s && (L === 4 || s.some((v) => !isInt(v))) && s.every((v) => Number(v.d) <= 20); });
  },
  build(L, x) {
    const S = x.e.map((row) => row.map((v) => F(v)));
    const vs = ['I_1', 'I_2'];
    const el = elimLines(S[0], S[1], vs);
    const disp = `I_1 = ${texQ(el.sol[0])},\\ I_2 = ${texQ(el.sol[1])}`;
    const e1 = eqTex([x.e[0][0], x.e[0][1]], x.e[0][2], vs), e2 = eqTex([x.e[1][0], x.e[1][1]], x.e[1][2], vs);
    const ctx = L === 4 ? 'Kirchhoff’s voltage law around the two loops of a circuit gives' : 'Two loops of a circuit give';
    const value = el.sol.map(key);
    const steps = [{ prompt: `Solve ① \\(${e1}\\) and ② \\(${e2}\\) by elimination. Give \\((I_1, I_2)\\) in amps.`, subskill: 'B15.elimination', answer: ans(value, `(${texQ(el.sol[0])}, ${texQ(el.sol[1])})`) }];
    return { prompt: `${ctx} \\(${e1}\\) and \\(${e2}\\) (currents in amps). Find \\(I_1\\) and \\(I_2\\).`, steps, answer: ans(value, disp),
      solution: fin([`Label them ① \\(${e1}\\) and ② \\(${e2}\\)`, ...el.lines], disp) };
  },
};
export const fullProblems = { 'B15.fp-loops': fpLoops };
