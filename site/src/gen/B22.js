// B22 Modulus (absolute value) equations and inequalities (Topic Map v5.1 B22). Contract §3. No calculator.
import { F, key, texQ, decStr } from '../core/num.js';
import { int, choose, pick } from '../core/rng.js';

const ans = (value, display, params) => (params ? { value, display, params } : { value, display });
const fin = (lines, display) => [...lines, `Answer: \\(${display}\\)`];
const nz = (r, lo, hi) => pick(r, () => int(r, lo, hi), (x) => x !== 0);
// p·x + q as LaTeX ("2x - 3", "x", "-x + 4")
const lin = (p, q) => { const s = p === 0 ? '' : `${p === 1 ? '' : p === -1 ? '-' : p}x`; if (!s) return String(q); return q === 0 ? s : `${s} ${q < 0 ? '-' : '+'} ${Math.abs(q)}`; };
const bars = (t) => `\\left|${t}\\right|`;
// interval value (ASCII, "inf") and LaTeX
const ep = (v) => (typeof v === 'string' ? v : key(v)); // endpoint: Fraction or exact decimal string
const et = (v) => (typeof v === 'string' ? v.replace(/^-/, '-') : texQ(v));
export const ivBetween = (lo, hi, closed) => ({ value: `${closed ? '[' : '('}${ep(lo)}, ${ep(hi)}${closed ? ']' : ')'}`, display: `${closed ? '\\left[' : '\\left('}${et(lo)}, ${et(hi)}${closed ? '\\right]' : '\\right)'}` });
export const ivOutside = (lo, hi, closed) => ({ value: `(-inf, ${ep(lo)}${closed ? ']' : ')'} U ${closed ? '[' : '('}${ep(hi)}, inf)`,
  display: `\\left(-\\infty, ${et(lo)}${closed ? '\\right]' : '\\right)'} \\cup ${closed ? '\\left[' : '\\left('}${et(hi)}, \\infty\\right)` });
const OPT = { '<': '<', '<=': '\\le', '>': '>', '>=': '\\ge' };
// Decimal endpoints (contexts) are typed exactly: the interval checker compares exact endpoints exactly
// (algebra release, item 3), so these answers need no params (the old {sf: 12} workaround is gone).

// ------------------------------------------------------------------ B22.mod-eq
// k·|p x + q| + m = c   or   |p x + q| = r x + s   or   |p x + q| = |r x + s|
export function modEqRoots(x) {
  if (x.form === 'basic') { const R = F(x.c - x.m, x.k); if (R.s < 0n) return { cand: [], ok: [], R };
    const vs = [R.neg().sub(x.q).div(x.p), R.sub(x.q).div(x.p)]; const ok = vs.filter((v, i) => i === 0 || !v.equals(vs[0])).sort((a, b) => a.compare(b)); return { cand: ok, ok, R }; }
  const c1 = x.p !== x.r ? F(x.s - x.q, x.p - x.r) : null; // p x + q = r x + s
  const c2 = x.p !== -x.r ? F(-x.s - x.q, x.p + x.r) : null; // p x + q = −(r x + s)
  const cand = [c1, c2].filter(Boolean);
  const ok = [];
  for (const v of cand) {
    const good = x.form === 'abs2' ? true : F(x.r).mul(v).add(x.s).s >= 0n;
    if (good && !ok.some((o) => o.equals(v))) ok.push(v);
  }
  return { cand, ok: ok.sort((a, b) => a.compare(b)) };
}
function modEqTex(x) {
  if (x.form === 'basic') return `${x.k === 1 ? '' : x.k}${bars(lin(x.p, x.q))}${x.m === 0 ? '' : ` ${x.m < 0 ? '-' : '+'} ${Math.abs(x.m)}`} = ${x.c}`;
  if (x.form === 'abs1') return `${bars(lin(x.p, x.q))} = ${lin(x.r, x.s)}`;
  return `${bars(lin(x.p, x.q))} = ${bars(lin(x.r, x.s))}`;
}
const gModEq = {
  version: 1,
  inputs: '{form: "basic", k, p, q, m, c} (k|px + q| + m = c) | {form: "abs1", p, q, r, s} (|px + q| = rx + s; a case counts only if rx + s ≥ 0 there) | {form: "abs2", p, q, r, s} (|px + q| = |rx + s|); answer the solutions as fractions, or "no solution"',
  draw(L, r) {
    // L1 widened in the algebra release (item 8): c 1..30, and 1 in 10 |x| = negative ("no solution")
    if (L === 1) return { form: 'basic', k: 1, p: 1, q: 0, m: 0, c: int(r, 0, 9) === 0 ? -int(r, 1, 9) : int(r, 1, 30) };
    if (L === 2) { const neg = int(r, 0, 9) === 0; return { form: 'basic', k: 1, p: 1, q: nz(r, -9, 9), m: 0, c: neg ? -int(r, 1, 9) : int(r, 1, 12) }; }
    if (L === 3) {
      if (int(r, 0, 2) === 0) return pick(r, () => ({ form: 'basic', k: int(r, 2, 4), p: 1, q: nz(r, -8, 8), m: int(r, -6, 6), c: int(r, -4, 20) }), (x) => (x.c - x.m) % x.k === 0 && x.c - x.m !== 0);
      return { form: 'basic', k: 1, p: choose(r, [2, 3, 4, 5, -2, -3]), q: nz(r, -9, 9), m: 0, c: int(r, 1, 12) };
    }
    if (int(r, 0, 2) === 0) return pick(r, () => ({ form: 'abs2', p: 1, q: nz(r, -9, 9), r: choose(r, [1, 2, 3]), s: nz(r, -9, 9) }), (x) => !(x.p === x.r && x.q === x.s) && modEqRoots(x).ok.length >= 1);
    return pick(r, () => ({ form: 'abs1', p: choose(r, [1, 2, 3]), q: nz(r, -9, 9), r: choose(r, [1, 2, -1]), s: int(r, -6, 9) }), (x) => x.p !== x.r && x.p !== -x.r && modEqRoots(x).ok.length >= 1);
  },
  build(L, x) {
    const R = modEqRoots(x); const lines = []; const inner = lin(x.p, x.q);
    if (x.form === 'basic') {
      if (x.k !== 1 || x.m !== 0) lines.push(`Get the modulus on its own: \\(${bars(inner)} = ${texQ(R.R)}\\)`);
      if (R.R.s < 0n) lines.push(`A modulus is never negative, so there is no solution`);
      else if (R.R.equals(0)) lines.push(`Only \\(${inner} = 0\\) works`);
      else {
        lines.push(`Two cases: \\(${inner} = ${texQ(R.R)}\\) or \\(${inner} = ${texQ(R.R.neg())}\\)`);
        if (x.p !== 1 || x.q !== 0) lines.push(`So \\(x = ${texQ(R.R.sub(x.q).div(x.p))}\\) or \\(x = ${texQ(R.R.neg().sub(x.q).div(x.p))}\\)`);
      }
    } else {
      const rhs = lin(x.r, x.s);
      const c1 = x.p !== x.r ? F(x.s - x.q, x.p - x.r) : null, c2 = x.p !== -x.r ? F(-x.s - x.q, x.p + x.r) : null;
      const one = (lab, c) => (c === null ? `${lab} has no solution` : `${lab} gives \\(x = ${texQ(c)}\\)`);
      lines.push(`Case 1: \\(${inner} = ${rhs}\\). Case 2: \\(${inner} = -(${rhs})\\)`);
      lines.push(`${one('Case 1', c1)}; ${one('case 2', c2)}`);
      if (x.form === 'abs1') {
        const chk = [c1, c2].filter(Boolean).map((v) => { const t = F(x.r).mul(v).add(x.s); return `at \\(x = ${texQ(v)}\\), \\(${rhs} = ${texQ(t)}\\)${t.s < 0n ? ', negative, so reject it' : ' ✓'}`; });
        lines.push(`Check the right side is not negative: ${chk.join('; ')}`);
      }
    }
    const none = R.ok.length === 0;
    const disp = none ? '\\text{no solution}' : R.ok.map((v) => `x = ${texQ(v)}`).join('\\text{ or }');
    return { prompt: `Solve \\(${modEqTex(x)}\\).`, answer: ans(none ? 'no solution' : R.ok.map(key), disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B22.mod-less / B22.mod-greater
// k·|p x + q| + m (op) c  →  |p x + q| (op) R with R = (c − m)/k > 0  →  ends (−R − q)/p and (R − q)/p (sorted)
function ineqEnds(x) {
  const R = F(x.c - x.m, x.k); const a = R.neg().sub(x.q).div(x.p), b = R.sub(x.q).div(x.p);
  return { R, lo: a.compare(b) < 0 ? a : b, hi: a.compare(b) < 0 ? b : a };
}
const CTX_LESS = [
  { t: (a, d, s) => `A shaft must be ${s ? 'less than' : 'at most'} \\(${d}\\) mm from \\(${a}\\) mm. Its length is \\(x\\) mm.`, u: 'mm' },
  { t: (a, d, s) => `A resistor is accepted if its resistance \\(x\\) Ω is ${s ? 'less than' : 'at most'} \\(${d}\\) Ω from \\(${a}\\) Ω.`, u: 'Ω' },
  { t: (a, d, s) => `A supply voltage \\(x\\) V must stay ${s ? 'less than' : 'at most'} \\(${d}\\) V from \\(${a}\\) V.`, u: 'V' },
];
const CTX_MORE = [
  { t: (a, d, s) => `A meter reading \\(x\\) V is flagged when it is ${s ? 'more than' : 'at least'} \\(${d}\\) V from \\(${a}\\) V.` },
  { t: (a, d, s) => `A bolt of length \\(x\\) mm is rejected when it is ${s ? 'more than' : 'at least'} \\(${d}\\) mm from \\(${a}\\) mm.` },
  { t: (a, d, s) => `A temperature \\(x\\) °C sets off an alarm when it is ${s ? 'more than' : 'at least'} \\(${d}\\) °C from \\(${a}\\) °C.` },
];
const ctxDraw = (r, L) => {
  const dp = choose(r, [1, 2]);
  const a = dp === 1 ? int(r, 5, 400) : int(r, 2, 60); // target, whole number
  const d = dp === 1 ? decStr(F(int(r, 1, 30), 10)) : decStr(F(int(r, 1, 99), 100));
  return { ctx: int(r, 0, 2), a: String(a), d, strict: int(r, 0, 1) === 1 };
};
function modIneq(less) {
  const gate = less ? '<' : '>';
  return {
    version: 1,
    inputs: `{k, p, q, m, c, strict: bool} (k|px + q| + m ${less ? '<' : '>'} c, or ${less ? '≤' : '≥'} when strict is false; (c − m)/k > 0) | {ctx: 0|1|2, a: string (target), d: string (allowed distance, exact decimal), strict: bool} (|x − a| ${less ? '<' : '>'} d, ${less ? '≤' : '≥'} when strict is false); answer ${less ? 'the interval between the ends' : 'the two outside rays'}`,
    draw(L, r) {
      const strict = int(r, 0, 2) > 0;
      if (L === 1) return { k: 1, p: 1, q: 0, m: 0, c: int(r, 1, 12), strict };
      if (L === 2) return { k: 1, p: 1, q: nz(r, -9, 9), m: 0, c: int(r, 1, 10), strict };
      const l3 = () => (int(r, 0, 2) === 0
        ? pick(r, () => ({ k: int(r, 2, 4), p: 1, q: nz(r, -8, 8), m: int(r, -6, 6), c: int(r, -2, 20), strict }), (x) => (x.c - x.m) > 0 && (x.c - x.m) % x.k === 0)
        : { k: 1, p: choose(r, [2, 3, 4, 5, -2, -3]), q: nz(r, -9, 9), m: 0, c: int(r, 1, 12), strict });
      if (L === 3) return l3();
      return int(r, 0, 2) === 0 ? l3() : ctxDraw(r, L);
    },
    build(L, x) {
      if (x.ctx !== undefined) {
        const lo = decStr(F(x.a).sub(F(x.d))), hi = decStr(F(x.a).add(F(x.d)));
        const op = less ? (x.strict ? '<' : '\\le') : (x.strict ? '>' : '\\ge');
        const iv = less ? ivBetween(lo, hi, !x.strict) : ivOutside(lo, hi, !x.strict);
        const C = (less ? CTX_LESS : CTX_MORE)[x.ctx];
        const lines = [`Distance from \\(${x.a}\\) is \\(${bars(`x - ${x.a}`)}\\), so \\(${bars(`x - ${x.a}`)} ${op} ${x.d}\\)`,
          less ? `So \\(${x.a} - ${x.d} ${op} x ${op} ${x.a} + ${x.d}\\), that is \\(${lo} ${op} x ${op} ${hi}\\)`
            : `So \\(x ${x.strict ? '<' : '\\le'} ${x.a} - ${x.d} = ${lo}\\) or \\(x ${op} ${x.a} + ${x.d} = ${hi}\\)`];
        return { prompt: `${C.t(x.a, x.d, x.strict)} Write an inequality for \\(x\\) using a modulus, and solve it. ${less ? 'Give the allowed values of \\(x\\) as an interval.' : 'Give the values of \\(x\\) for which this happens in interval notation.'}`, answer: ans(iv.value, iv.display), solution: fin(lines, iv.display) };
      }
      const { R, lo, hi } = ineqEnds(x); const opS = x.strict ? gate : gate + '=';
      const inner = lin(x.p, x.q);
      const lhs = `${x.k === 1 ? '' : x.k}${bars(inner)}${x.m === 0 ? '' : ` ${x.m < 0 ? '-' : '+'} ${Math.abs(x.m)}`}`;
      const lines = [];
      if (x.k !== 1 || x.m !== 0) lines.push(`Get the modulus on its own: \\(${bars(inner)} ${OPT[opS]} ${texQ(R)}\\)`);
      const O = OPT[x.strict ? '<' : '<='];
      if (less) {
        lines.push(`Less than: the inside is between \\(${texQ(R.neg())}\\) and \\(${texQ(R)}\\): \\(${texQ(R.neg())} ${O} ${inner} ${O} ${texQ(R)}\\)`);
        if (x.p !== 1 || x.q !== 0) {
          const acts = [];
          if (x.q !== 0) acts.push(x.q > 0 ? `subtract \\(${x.q}\\)` : `add \\(${-x.q}\\)`);
          if (x.p !== 1) acts.push(`divide by \\(${x.p}\\)${x.p < 0 ? ' (dividing by a negative turns the signs round)' : ''}`);
          const t = acts.join(', then ');
          lines.push(`${t[0].toUpperCase()}${t.slice(1)}: \\(${texQ(lo)} ${O} x ${O} ${texQ(hi)}\\)`);
        }
      } else {
        const G = OPT[x.strict ? '>' : '>='];
        lines.push(`More than: the inside is outside \\(${texQ(R.neg())}\\) to \\(${texQ(R)}\\): \\(${inner} ${O} ${texQ(R.neg())}\\) or \\(${inner} ${G} ${texQ(R)}\\)`);
        if (x.p !== 1 || x.q !== 0) lines.push(`Solve each: \\(x ${O} ${texQ(lo)}\\) or \\(x ${G} ${texQ(hi)}\\)`);
      }
      const iv = less ? ivBetween(lo, hi, !x.strict) : ivOutside(lo, hi, !x.strict);
      return { prompt: `Solve \\(${lhs} ${OPT[opS]} ${x.c}\\). Give your answer in interval notation.`, answer: ans(iv.value, iv.display), solution: fin(lines, iv.display) };
    },
  };
}
const gModLess = modIneq(true), gModGreater = modIneq(false);

// ------------------------------------------------------------------ B22.mod-graph (graph-input; typed fallback: vertex, then a named point)
const gModGraph = {
  version: 1,
  inputs: '{c: int (±1, ±2, ±3), p: int ≥ 1, q: int, k: int, x0: int} for y = c|px + q| + k; vertex (−q/p, k); part (b) is the point on the graph with x = x0 (x0 = 0: where it crosses the y-axis)',
  draw(L, r) {
    if (L === 1) return int(r, 0, 1) ? { c: 1, p: 1, q: nz(r, -6, 6), k: 0, x0: 0 } : { c: 1, p: 1, q: 0, k: nz(r, -6, 6), x0: nz(r, -4, 4) };
    if (L === 2) return pick(r, () => ({ c: 1, p: 1, q: nz(r, -6, 6), k: nz(r, -6, 6), x0: int(r, -5, 5) }), (x) => x.x0 !== -x.q);
    if (L === 3) return pick(r, () => ({ c: choose(r, [-1, -1, 2, -2, 3]), p: 1, q: nz(r, -6, 6), k: int(r, -6, 6), x0: int(r, -5, 5) }), (x) => x.x0 !== -x.q);
    return pick(r, () => ({ c: choose(r, [1, -1, 2]), p: choose(r, [2, 3]), q: nz(r, -9, 9), k: int(r, -6, 6), x0: 0 }), (x) => x.q % x.p !== 0);
  },
  build(L, x) {
    const vx = F(-x.q, x.p); const y0 = F(x.c * Math.abs(x.p * x.x0 + x.q) + x.k);
    const eq = `y = ${x.c === 1 ? '' : x.c === -1 ? '-' : x.c}${bars(lin(x.p, x.q))}${x.k === 0 ? '' : ` ${x.k < 0 ? '-' : '+'} ${Math.abs(x.k)}`}`;
    const pb = x.x0 === 0 ? 'the point where the graph crosses the \\(y\\)-axis' : `the point on the graph where \\(x = ${x.x0}\\)`;
    const val = { a: [key(vx), String(x.k)], b: [String(x.x0), key(y0)] };
    const disp = `\\text{(a) } (${texQ(vx)}, ${x.k}),\\ \\text{(b) } (${x.x0}, ${texQ(y0)})`;
    const lines = [`The vertex is where the inside is zero: \\(${lin(x.p, x.q)} = 0\\) at \\(x = ${texQ(vx)}\\), and there \\(y = ${x.k}\\)`,
      `The graph is ${x.c > 0 ? 'V-shaped (∨), opening up' : 'upside down (∧), opening down'}${Math.abs(x.c) !== 1 ? `, with sides of gradient ±${Math.abs(x.c * x.p)}` : x.p !== 1 ? `, with sides of gradient ±${x.p}` : ''}`,
      `At \\(x = ${x.x0}\\): \\(y = ${x.c === 1 ? '' : x.c === -1 ? '-' : x.c}${bars(texQ(F(x.p * x.x0 + x.q)))}${x.k === 0 ? '' : ` ${x.k < 0 ? '-' : '+'} ${Math.abs(x.k)}`} = ${texQ(y0)}\\)`];
    return { prompt: `Sketch the graph of \\(${eq}\\). Give (a) the coordinates of its vertex and (b) the coordinates of ${pb}.`, answer: ans(val, disp), solution: fin(lines, disp) };
  },
};

export const gens = { 'B22.mod-eq': gModEq, 'B22.mod-less': gModLess, 'B22.mod-greater': gModGreater, 'B22.mod-graph': gModGraph };

// ------------------------------------------------------------------ B22.fp-shaft
const fpShaft = {
  version: 1,
  inputs: '{a: string (target length, mm), d: string (allowed distance, mm, exact decimal), strict: bool}; |x − a| < d (≤ when strict is false), answer the interval',
  draw(L, r) {
    if (L === 1) return { a: String(int(r, 10, 90)), d: String(int(r, 1, 5)), strict: true };
    if (L === 2) return { a: String(int(r, 10, 200)), d: decStr(F(int(r, 1, 9), 10)), strict: true };
    if (L === 3) return { a: String(int(r, 5, 80)), d: decStr(F(int(r, 1, 9), 100)), strict: int(r, 0, 1) === 1 };
    return { a: decStr(F(int(r, 50, 400), 10)), d: decStr(F(int(r, 1, 99), 1000)), strict: int(r, 0, 1) === 1 };
  },
  build(L, x) {
    const lo = decStr(F(x.a).sub(F(x.d))), hi = decStr(F(x.a).add(F(x.d)));
    const iv = ivBetween(lo, hi, !x.strict); const op = x.strict ? '<' : '\\le';
    const who = L === 4 ? 'A precision shaft for a motor' : 'A shaft';
    const prompt = `${who} must be ${x.strict ? 'less than' : 'at most'} \\(${x.d}\\) mm from \\(${x.a}\\) mm in length. Write and solve the inequality for the allowed lengths \\(x\\) mm. Give your answer as an interval.`;
    const steps = [{ prompt: `Solve \\(${bars(`x - ${x.a}`)} ${op} ${x.d}\\). Give your answer in interval notation.`, subskill: 'B22.mod-less', answer: ans(iv.value, iv.display) }];
    return { prompt, steps, answer: ans(iv.value, iv.display),
      solution: [`The distance from \\(${x.a}\\) is \\(${bars(`x - ${x.a}`)}\\), so \\(${bars(`x - ${x.a}`)} ${op} ${x.d}\\)`, `So \\(${x.a} - ${x.d} ${op} x ${op} ${x.a} + ${x.d}\\), that is \\(${lo} ${op} x ${op} ${hi}\\)`, `Answer: \\(${iv.display}\\)`] };
  },
};
export const fullProblems = { 'B22.fp-shaft': fpShaft };
