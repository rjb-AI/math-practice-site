// B13 Linear inequalities (Topic Map v5.1 B13). Contract §3. No calculator.
// Interval answers: "(a, inf)", "[a, inf)", "(-inf, a)", "(-inf, a]", "[a, b)" …; ends are exact ("7/3", "-2").
import { F, key, texQ } from '../core/num.js';
import { int, choose, pick } from '../core/rng.js';
import { ans, fin } from './A8.js';
import { T, termsTex } from './B11.js';

// ------------------------------------------------------------------ helpers
const OPS = { '<': '<', '<=': '\\le', '>': '>', '>=': '\\ge' };
const FLIP = { '<': '>', '<=': '>=', '>': '<', '>=': '<=' };
const nz = (r, lo, hi) => pick(r, () => int(r, lo, hi), (u) => u !== 0);
// interval for "v op k"
export function rayInterval(op, k) {
  const kk = key(F(k));
  if (op === '<') return `(-inf, ${kk})`; if (op === '<=') return `(-inf, ${kk}]`;
  if (op === '>') return `(${kk}, inf)`; return `[${kk}, inf)`;
}
// interval for "lo op1 v op2 hi" (op1, op2 in < <=)
export const boxInterval = (lo, op1, hi, op2) => `${op1 === '<' ? '(' : '['}${key(F(lo))}, ${key(F(hi))}${op2 === '<' ? ')' : ']'}`;
// LaTeX of an interval value
export const ivTex = (s) => s.replace(/inf/g, '∞').replace(/∞/g, '\\infty').replace(/(-?\d+)\/(\d+)/g, (m, a, b) => (a.startsWith('-') ? `-\\frac{${a.slice(1)}}{${b}}` : `\\frac{${a}}{${b}}`));
const lin = (a, b, v) => termsTex([...(a ? [T(a, v)] : []), ...(b ? [T(b)] : [])]) || '0';
const cT = (c, v) => termsTex([T(key(F(c)), v)]);
// Solve a·v + b OP c·v + d. Returns {lines, op, k}
export function solveLinIneq(a, b, op, c, d, v) {
  const A = F(a).sub(F(c)), B = F(d).sub(F(b));
  const lines = [];
  const moves = [];
  if (!F(c).equals(0)) moves.push(F(c).s < 0n ? `add \\(${cT(F(c).neg(), v)}\\)` : `subtract \\(${cT(c, v)}\\)`);
  if (!F(b).equals(0)) moves.push(F(b).s < 0n ? `add \\(${texQ(F(b).neg())}\\)` : `subtract \\(${texQ(F(b))}\\)`);
  if (moves.length) lines.push(`${moves.join(' and ').replace(/^./, (u) => u.toUpperCase())} on both sides: \\(${cT(A, v)} ${OPS[op]} ${texQ(B)}\\)`);
  const k = B.div(A); let op2 = op;
  if (A.s < 0n) { op2 = FLIP[op]; lines.push(`Divide both sides by \\(${texQ(A)}\\). Dividing by a negative number flips the sign: \\(${v} ${OPS[op2]} ${texQ(k)}\\)`); }
  else if (!A.equals(1)) lines.push(`Divide both sides by \\(${texQ(A)}\\): \\(${v} ${OPS[op2]} ${texQ(k)}\\)`);
  return { lines, op: op2, k };
}
const ivAns = (iv, ineqTex) => ans(iv, ivTex(iv));
const finIv = (lines, iv, ineq) => [...lines, `As an interval: \\(${ineq}\\) is \\(${ivTex(iv)}\\)`, `Answer: \\(${ivTex(iv)}\\)`];
const pickOp = (r) => choose(r, ['<', '<=', '>', '>=']);
const pickV = (r) => choose(r, ['x', 'x', 'y', 'n', 't']);
const ineqTex = (v, op, k) => `${v} ${OPS[op]} ${texQ(F(k))}`;

// a generic one-variable linear inequality a·v + b OP c·v + d
const INEQ = '{v: letter, a: int, b: int, op: "<"|"<="|">"|">=", c: int, d: int, ctx?: string} meaning a·v + b op c·v + d; answer the solution set as an interval';
function buildIneq(x, ctxPrompt) {
  const { lines, op, k } = solveLinIneq(x.a, x.b, x.op, x.c, x.d, x.v);
  const iv = rayInterval(op, k);
  const q = `${lin(x.a, x.b, x.v)} ${OPS[x.op]} ${lin(x.c, x.d, x.v)}`;
  const prompt = ctxPrompt ? ctxPrompt(x, q) : `Solve \\(${q}\\). Give your answer in interval notation.`;
  const pre = ctxPrompt ? [`Write the inequality: \\(${q}\\)`] : [];
  return { prompt, answer: ivAns(iv), solution: finIv([...pre, ...lines], iv, ineqTex(x.v, op, k)).slice(-6) };
}
const solveOf = (x) => solveLinIneq(x.a, x.b, x.op, x.c, x.d, x.v);

// ------------------------------------------------------------------ B13.solve (positive coefficient after collecting: no flip)
const SOLVE_CTX = {
  taxi: (x) => `A taxi charges £\\(${x.b}\\) plus £\\(${x.a}\\) per mile. Sam can spend at most £\\(${x.d}\\). Solve \\(${x.a}m + ${x.b} \\le ${x.d}\\) for the number of miles \\(m\\), as an interval.`,
  lift: (x) => `A lift can carry at most \\(${x.d}\\) kg. A worker of \\(${x.b}\\) kg rides with boxes of \\(${x.a}\\) kg each. Solve \\(${x.a}n + ${x.b} \\le ${x.d}\\) for the number of boxes \\(n\\), as an interval.`,
};
const gSolve = {
  version: 1, inputs: INEQ,
  draw(L, r) {
    const v = pickV(r);
    if (L === 1) return pick(r, () => { const a = int(r, 2, 9), k = int(r, 1, 12), b = int(r, 1, 15); return { v, a, b, op: pickOp(r), c: 0, d: a * k + b }; }, () => true);
    if (L === 2) return pick(r, () => ({ v, a: int(r, 2, 9), b: nz(r, -20, 20), op: pickOp(r), c: 0, d: nz(r, -30, 30) }), (x) => { const k = solveOf(x).k; return k.d !== 1n || k.s < 0n; });
    if (L === 3) return pick(r, () => { const c = nz(r, -6, 8); return { v, a: c + int(r, 1, 6), b: nz(r, -20, 20), op: pickOp(r), c, d: nz(r, -20, 20) }; }, (x) => x.a !== 0 && !solveOf(x).k.equals(0));
    const ctx = choose(r, ['taxi', 'lift']);
    if (ctx === 'taxi') { const a = int(r, 2, 4), b = int(r, 2, 6), k = int(r, 3, 15); return { v: 'm', ctx, a, b, op: '<=', c: 0, d: a * k + b }; }
    const a = choose(r, [10, 15, 20, 25]), b = int(r, 60, 95), k = int(r, 5, 30); return { v: 'n', ctx, a, b, op: '<=', c: 0, d: a * k + b };
  },
  build(L, x) { return buildIneq(x, x.ctx ? SOLVE_CTX[x.ctx] : null); },
};

// ------------------------------------------------------------------ B13.flip (the v coefficient ends up negative)
const gFlip = {
  version: 1, inputs: INEQ,
  draw(L, r) {
    const v = pickV(r);
    if (L === 1) return pick(r, () => { const a = -int(r, 2, 9), k = nz(r, -10, 10); return { v, a, b: 0, op: pickOp(r), c: 0, d: a * k }; }, () => true);
    if (L === 2) return pick(r, () => ({ v, b: nz(r, -20, 20), a: -int(r, 2, 9), op: pickOp(r), c: 0, d: nz(r, -30, 30), front: true }), (x) => !solveOf(x).k.equals(0));
    if (L === 3) return pick(r, () => { const a = nz(r, -8, 8); return { v, a, b: nz(r, -20, 20), op: pickOp(r), c: a + int(r, 1, 6), d: nz(r, -20, 20) }; }, (x) => x.c !== 0 && !solveOf(x).k.equals(0));
    return pick(r, () => { const a = -int(r, 2, 5), k = int(r, 2, 12), b = int(r, 10, 40); return { v: 't', ctx: 'cool', a, b, op: choose(r, ['>', '>=']), c: 0, d: a * k + b }; }, (x) => x.d < 10);
  },
  build(L, x) {
    const { lines, op, k } = solveOf(x);
    const iv = rayInterval(op, k);
    const left = x.front ? `${x.b} - ${-x.a}${x.v}` : lin(x.a, x.b, x.v);
    const q = `${left} ${OPS[x.op]} ${lin(x.c, x.d, x.v)}`;
    let prompt = `Solve \\(${q}\\). Give your answer in interval notation.`;
    if (x.ctx === 'cool') prompt = `A drink at \\(${x.b}\\) °C cools by \\(${-x.a}\\) °C each minute. Its temperature after \\(t\\) minutes is \\(${x.b} - ${-x.a}t\\). Solve \\(${x.b} - ${-x.a}t ${OPS[x.op]} ${x.d}\\) to find when it is still ${x.op === '>' ? 'above' : 'at least'} \\(${x.d}\\) °C, as an interval (ignore \\(t < 0\\)).`;
    return { prompt, answer: ivAns(iv), solution: finIv(lines, iv, ineqTex(x.v, op, k)) };
  },
};

// ------------------------------------------------------------------ B13.double
// lo op1 a·v + b op2 hi
const gDouble = {
  version: 1,
  inputs: '{v: letter, lo: int, op1: "<"|"<=", a: int ≠ 0, b: int, op2: "<"|"<=", hi: int, ctx?: "temp"} meaning lo op1 a·v + b op2 hi (lo < hi); answer interval',
  draw(L, r) {
    const v = pickV(r); const o = () => choose(r, ['<', '<=']);
    if (L === 1) { const lo = int(r, -5, 10); return { v, lo, op1: o(), a: 1, b: nz(r, -9, 9), op2: o(), hi: lo + int(r, 2, 10) }; }
    if (L === 2) return pick(r, () => { const a = int(r, 2, 6), b = nz(r, -9, 9), p = int(r, -6, 3), q = p + int(r, 1, 6); return { v, lo: a * p + b, op1: o(), a, b, op2: o(), hi: a * q + b }; }, () => true);
    if (L === 3) { const a = choose(r, [-1, -2, -3, -4, -5, 2, 3, 4]); const lo = int(r, -15, 5); return { v, lo, op1: o(), a, b: nz(r, -9, 9), op2: o(), hi: lo + int(r, 3, 20) }; }
    return pick(r, () => { const a = int(r, 2, 5), b = int(r, 10, 30), p = int(r, 1, 10), q = p + int(r, 2, 10); return { v: 'n', ctx: 'temp', lo: a * p + b, op1: '<=', a, b, op2: '<=', hi: a * q + b }; }, () => true);
  },
  build(L, x) {
    const v = x.v; const mid = lin(x.a, x.b, v);
    const q = `${x.lo} ${OPS[x.op1]} ${mid} ${OPS[x.op2]} ${x.hi}`;
    const lo2 = F(x.lo - x.b), hi2 = F(x.hi - x.b);
    const lines = [];
    if (x.b) lines.push(`${x.b > 0 ? `Subtract \\(${x.b}\\) from` : `Add \\(${-x.b}\\) to`} all three parts: \\(${texQ(lo2)} ${OPS[x.op1]} ${cT(x.a, v)} ${OPS[x.op2]} ${texQ(hi2)}\\)`);
    let lo = lo2.div(x.a), hi = hi2.div(x.a), op1 = x.op1, op2 = x.op2;
    if (x.a < 0) {
      lines.push(`Divide all three parts by \\(${x.a}\\) and flip both signs: \\(${texQ(lo)} ${OPS[FLIP[op1]]} ${v} ${OPS[FLIP[op2]]} ${texQ(hi)}\\)`);
      [lo, hi, op1, op2] = [hi, lo, op2, op1];
      lines.push(`Written smallest first: \\(${texQ(lo)} ${OPS[op1]} ${v} ${OPS[op2]} ${texQ(hi)}\\)`);
    } else if (x.a !== 1) lines.push(`Divide all three parts by \\(${x.a}\\): \\(${texQ(lo)} ${OPS[op1]} ${v} ${OPS[op2]} ${texQ(hi)}\\)`);
    const iv = boxInterval(lo, op1, hi, op2);
    let prompt = `Solve \\(${q}\\). Give your answer in interval notation.`;
    if (x.ctx === 'temp') prompt = `An oven starts at \\(${x.b}\\) °C and warms by \\(${x.a}\\) °C each minute, so after \\(n\\) minutes it is at \\(${mid}\\) °C. Solve \\(${q}\\) to find when it is between \\(${x.lo}\\) °C and \\(${x.hi}\\) °C inclusive, as an interval.`;
    return { prompt, answer: ivAns(iv), solution: finIv(lines, iv, `${texQ(lo)} ${OPS[op1]} ${v} ${OPS[op2]} ${texQ(hi)}`) };
  },
};

// ------------------------------------------------------------------ B13.notation
// kind ray: v op k ; rev: k op v (number first) ; box: lo op1 v op2 hi ; words (L4)
const WORDS = {
  atLeast: { op: '>=', w: (k, v) => `\\(${v}\\) is at least \\(${k}\\)` },
  atMost: { op: '<=', w: (k, v) => `\\(${v}\\) is at most \\(${k}\\)` },
  more: { op: '>', w: (k, v) => `\\(${v}\\) is more than \\(${k}\\)` },
  less: { op: '<', w: (k, v) => `\\(${v}\\) is less than \\(${k}\\)` },
};
const gNotation = {
  version: 1,
  inputs: '{kind: "ray"|"rev"|"box"|"words"|"volt", v: letter, op?, k?: string rational, lo?, op1?, hi?, op2?, w?: "atLeast"|"atMost"|"more"|"less"}',
  draw(L, r) {
    const v = pickV(r); const o = () => choose(r, ['<', '<=']);
    if (L === 1) return { kind: 'ray', v, op: pickOp(r), k: String(int(r, 1, 12)) };
    if (L === 2) {
      if (int(r, 0, 1)) return { kind: 'ray', v, op: pickOp(r), k: String(int(r, -12, -1)) };
      const lo = int(r, -9, 3); return { kind: 'box', v, lo: String(lo), op1: o(), hi: String(lo + int(r, 1, 9)), op2: o() };
    }
    if (L === 3) {
      const fr = () => key(F(nz(r, -19, 19), choose(r, [2, 3, 4])));
      if (int(r, 0, 1)) return { kind: 'rev', v, op: pickOp(r), k: int(r, 0, 1) ? fr() : String(nz(r, -12, 12)) };
      return pick(r, () => ({ kind: 'box', v, lo: fr(), op1: o(), hi: fr(), op2: o() }), (x) => F(x.lo).compare(F(x.hi)) < 0);
    }
    if (int(r, 0, 2) === 0) { const lo = choose(r, ['4.5', '5', '9', '11.5', '3.3']); return { kind: 'volt', v: 'V', lo, op1: '<', hi: choose(r, ['12', '15', '24']), op2: '<=' }; }
    return { kind: 'words', v, w: choose(r, Object.keys(WORDS)), k: String(nz(r, -20, 20)) };
  },
  build(L, x) {
    const v = x.v; let iv, q, prompt, line;
    if (x.kind === 'ray' || x.kind === 'rev') {
      const op = x.kind === 'rev' ? FLIP[x.op] : x.op; const kt = texQ(F(x.k));
      iv = rayInterval(op, x.k);
      q = x.kind === 'ray' ? ineqTex(v, x.op, x.k) : `${kt} ${OPS[x.op]} ${v}`;
      prompt = `Write \\(${q}\\) in interval notation.`;
      line = `${x.kind === 'rev' ? `Read it from \\(${v}\\): \\(${ineqTex(v, op, x.k)}\\). ` : ''}${op.startsWith('<') ? `All numbers below \\(${kt}\\), down to \\(-\\infty\\)` : `All numbers above \\(${kt}\\), up to \\(\\infty\\)`}; \\(${kt}\\) is ${op.includes('=') ? 'included, so a square bracket' : 'not included, so a round bracket'}; always a round bracket at \\(\\infty\\)`;
    } else if (x.kind === 'words') {
      const W = WORDS[x.w]; iv = rayInterval(W.op, x.k);
      prompt = `${W.w(x.k, v).replace(/^./, (c) => c.toUpperCase())}. Write the possible values of \\(${v}\\) in interval notation.`;
      q = ineqTex(v, W.op, x.k);
      line = `As an inequality: \\(${q}\\); ${W.op.includes('=') ? `\\(${x.k}\\) is allowed, so a square bracket` : `\\(${x.k}\\) is not allowed, so a round bracket`}`;
    } else {
      iv = boxInterval(x.lo, x.op1, x.hi, x.op2);
      q = `${texQ(F(x.lo))} ${OPS[x.op1]} ${v} ${OPS[x.op2]} ${texQ(F(x.hi))}`;
      prompt = x.kind === 'volt' ? `A supply voltage \\(V\\) must be more than \\(${x.lo}\\) V and at most \\(${x.hi}\\) V. Write the allowed values of \\(V\\) in interval notation.` : `Write \\(${q}\\) in interval notation.`;
      line = `${x.kind === 'volt' ? `As an inequality: \\(${q}\\). ` : ''}Left end \\(${texQ(F(x.lo))}\\) ${x.op1 === '<=' ? 'included: [' : 'not included: ('}; right end \\(${texQ(F(x.hi))}\\) ${x.op2 === '<=' ? 'included: ]' : 'not included: )'}`;
    }
    return { prompt, answer: ivAns(iv), solution: fin([line], ivTex(iv)) };
  },
};

// ------------------------------------------------------------------ B13.integers
// lo op1 a·v + b op2 hi (a > 0 or < 0), or two conditions (L4); list every whole number that fits
const intsIn = (lo, op1, hi, op2) => { const out = []; for (let n = Math.ceil(Number(lo.valueOf())) - 1; n <= Math.floor(Number(hi.valueOf())) + 1; n++) { const f = F(n); if ((op1 === '<' ? f.compare(lo) > 0 : f.compare(lo) >= 0) && (op2 === '<' ? f.compare(hi) < 0 : f.compare(hi) <= 0)) out.push(n); } return out; };
const gIntegers = {
  version: 1,
  inputs: '{v: letter, lo: int, op1: "<"|"<=", a: int ≠ 0, b: int, op2: "<"|"<=", hi: int} meaning lo op1 a·v + b op2 hi; answer every whole number v that fits (unordered list). L4 adds ctx "two": the conditions a·v + b op1… are written as two inequalities',
  draw(L, r) {
    const v = pickV(r); const o = () => choose(r, ['<', '<=']);
    const ok = (x) => { const s = solveBox(x); const n = intsIn(s.lo, s.op1, s.hi, s.op2); return n.length >= 2 && n.length <= 9; };
    if (L === 1) return pick(r, () => { const lo = int(r, 0, 8); return { v, lo, op1: o(), a: 1, b: 0, op2: o(), hi: lo + int(r, 3, 7) }; }, ok);
    if (L === 2) return pick(r, () => { const lo = int(r, -6, -1); return { v, lo, op1: o(), a: 1, b: 0, op2: o(), hi: int(r, 1, 5) }; }, ok);
    if (L === 3) return pick(r, () => ({ v, lo: int(r, -15, 5), op1: o(), a: choose(r, [2, 3, -2, 3]), b: nz(r, -7, 7), op2: o(), hi: int(r, 0, 20) }), (x) => x.lo < x.hi && ok(x) && solveBox(x).lo.d + solveBox(x).hi.d > 2n);
    return pick(r, () => ({ v: 'n', ctx: 'two', lo: int(r, -5, 15), op1: o(), a: int(r, 2, 5), b: nz(r, -9, 9), op2: o(), hi: int(r, 10, 40) }), (x) => x.lo < x.hi && ok(x));
  },
  build(L, x) {
    const s = solveBox(x); const ns = intsIn(s.lo, s.op1, s.hi, s.op2); const v = x.v;
    const mid = lin(x.a, x.b, v);
    let prompt, lines = [];
    if (x.ctx === 'two') {
      prompt = `\\(n\\) is a whole number with \\(${mid} ${OPS[FLIP[x.op1]]} ${x.lo}\\) and \\(${mid} ${OPS[x.op2]} ${x.hi}\\). List all the possible values of \\(n\\).`;
      lines.push(`Both together: \\(${x.lo} ${OPS[x.op1]} ${mid} ${OPS[x.op2]} ${x.hi}\\)`);
    } else prompt = `List all the whole numbers \\(${v}\\) with \\(${x.lo} ${OPS[x.op1]} ${mid} ${OPS[x.op2]} ${x.hi}\\).`;
    if (x.a !== 1 || x.b !== 0) lines.push(...s.lines);
    const endWhy = (e, op, isLo) => (e.d !== 1n ? `the first whole number ${isLo ? 'above' : 'below'} \\(${texQ(e)}\\)` : op === '<' ? `\\(${texQ(e)}\\) itself is not allowed (strict \\(<\\))` : `\\(${texQ(e)}\\) is allowed (\\(\\le\\))`);
    lines.push(`Smallest: \\(${ns[0]}\\), ${endWhy(s.lo, s.op1, true)}; largest: \\(${ns[ns.length - 1]}\\), ${endWhy(s.hi, s.op2, false)}${ns.includes(0) ? '; \\(0\\) counts' : ''}`);
    const disp = ns.join(',\\ ');
    return { prompt, answer: ans(ns.map(String), disp), solution: fin(lines.slice(-5), disp) };
  },
};
function solveBox(x) {
  const lines = []; const v = x.v;
  const lo2 = F(x.lo - x.b), hi2 = F(x.hi - x.b);
  if (x.b) lines.push(`${x.b > 0 ? `Subtract \\(${x.b}\\) from` : `Add \\(${-x.b}\\) to`} all three parts: \\(${texQ(lo2)} ${OPS[x.op1]} ${cT(x.a, v)} ${OPS[x.op2]} ${texQ(hi2)}\\)`);
  let lo = lo2.div(x.a), hi = hi2.div(x.a), op1 = x.op1, op2 = x.op2;
  if (x.a < 0) { [lo, hi, op1, op2] = [hi, lo, op2, op1]; lines.push(`Divide by \\(${x.a}\\) and flip the signs: \\(${texQ(lo)} ${OPS[op1]} ${v} ${OPS[op2]} ${texQ(hi)}\\)`); }
  else if (x.a !== 1) lines.push(`Divide all three parts by \\(${x.a}\\): \\(${texQ(lo)} ${OPS[op1]} ${v} ${OPS[op2]} ${texQ(hi)}\\)`);
  return { lo, hi, op1, op2, lines };
}

// ------------------------------------------------------------------ B13.number-line (typed fallback: the interval)
const gNumberLine = {
  version: 1,
  inputs: '{v: letter, form: "ray"|"solve"|"box"|"solvebox", op?, k?, a?, b?, c?, lo?, op1?, hi?, op2?} ray: v op k; solve: a·v + b op c; box: lo op1 v op2 hi; solvebox: lo op1 a·v + b op2 hi',
  draw(L, r) {
    const v = pickV(r); const o = () => choose(r, ['<', '<=']);
    if (L === 1) return { v, form: 'ray', op: pickOp(r), k: int(r, -6, 6) };
    if (L === 2) { const a = choose(r, [1, 2, 3, -2, -3]), b = nz(r, -8, 8); return { v, form: 'solve', a, b, op: pickOp(r), c: b + a * int(r, -6, 6) }; }
    if (L === 3) { const lo = int(r, -8, 4); return { v, form: 'box', lo, op1: o(), hi: lo + int(r, 2, 9), op2: o() }; }
    return pick(r, () => { const a = choose(r, [2, 3, -2]), b = nz(r, -7, 7), p = int(r, -6, 2), q = p + int(r, 2, 6); return { v, form: 'solvebox', lo: a > 0 ? a * p + b : a * q + b, op1: o(), a, b, op2: o(), hi: a > 0 ? a * q + b : a * p + b }; }, () => true);
  },
  build(L, x) {
    const v = x.v; let iv, q, lines = [], lo, hi;
    if (x.form === 'ray') { iv = rayInterval(x.op, x.k); q = ineqTex(v, x.op, x.k); lo = x.k; hi = x.k; }
    else if (x.form === 'solve') { const s = solveLinIneq(x.a, x.b, x.op, 0, x.c, v); iv = rayInterval(s.op, s.k); q = `${lin(x.a, x.b, v)} ${OPS[x.op]} ${x.c}`; lines = s.lines; lo = hi = Number(s.k.valueOf()); }
    else if (x.form === 'box') { iv = boxInterval(x.lo, x.op1, x.hi, x.op2); q = `${x.lo} ${OPS[x.op1]} ${v} ${OPS[x.op2]} ${x.hi}`; lo = x.lo; hi = x.hi; }
    else { const s = solveBox(x); iv = boxInterval(s.lo, s.op1, s.hi, s.op2); q = `${x.lo} ${OPS[x.op1]} ${lin(x.a, x.b, v)} ${OPS[x.op2]} ${x.hi}`; lines = s.lines; lo = Number(s.lo.valueOf()); hi = Number(s.hi.valueOf()); }
    const closed = (ch) => (ch === '[' || ch === ']');
    const L0 = iv[0], R0 = iv[iv.length - 1];
    const ends = iv.includes('inf') ? (iv.startsWith('(-inf') ? `an arrow to the left from \\(${texQ(F(iv.slice(iv.indexOf(',') + 1, -1).trim()))}\\) with ${closed(R0) ? 'a filled (closed) circle' : 'an open circle'}` : `${closed(L0) ? 'a filled (closed) circle' : 'an open circle'} at \\(${texQ(F(iv.slice(1, iv.indexOf(','))))}\\) and an arrow to the right`)
      : `${closed(L0) ? 'a filled' : 'an open'} circle at the left end and ${closed(R0) ? 'a filled' : 'an open'} circle at the right end, shaded between`;
    lines.push(`On the number line: ${ends}`);
    const fig = { type: 'numberLine', min: Math.floor(Math.min(lo, hi, 0)) - 3, max: Math.ceil(Math.max(lo, hi, 0)) + 3, step: 1 };
    return { prompt: `Show \\(${q}\\) on the number line${x.form.startsWith('solve') ? ' (solve it first)' : ''}. Type it as an interval.`, answer: ivAns(iv), solution: fin(lines.slice(-5), ivTex(iv)), figure: fig };
  },
};

export const gens = {
  'B13.solve': gSolve, 'B13.flip': gFlip, 'B13.double': gDouble, 'B13.notation': gNotation,
  'B13.integers': gIntegers, 'B13.number-line': gNumberLine,
};

// ------------------------------------------------------------------ B13.fp-list
// p − q·v OP s·v − t, with q, s > 0: x on the right gives (p + t) OP (q + s)v (no flip); x on the left gives −(q + s)v OP −(p + t) (flip)
const fpList = {
  version: 1,
  inputs: '{p: int, q: int > 0, op: ">="|">", s: int > 0, t: int} inequality p − q·x op s·x − t; then the positive whole-number solutions',
  draw(L, r) {
    return pick(r, () => {
      const q = int(r, 1, L <= 2 ? 4 : 6), s = int(r, 1, L <= 2 ? 4 : 6); const m = q + s;
      if (L <= 2) { const k = int(r, 2, 6); const p = int(r, 1, 15); return { p, q, op: L === 1 ? '>=' : choose(r, ['>=', '>']), s, t: m * k - p }; }
      return { p: nz(r, -10, 20), q, op: choose(r, ['>=', '>']), s, t: nz(r, -10, 30) };
    }, (u) => { const k = F(u.p + u.t, u.q + u.s); const n = Math.floor(Number(k.valueOf())) - (u.op === '>' && k.d === 1n ? 1 : 0); return n >= 1 && n <= 8 && (L < 3 || k.d !== 1n || u.op === '>'); });
  },
  build(L, u) {
    const m = u.q + u.s, P = u.p + u.t; const k = F(P, m);
    const op = u.op === '>=' ? '<=' : '<';
    const iv = rayInterval(op, k);
    const n = []; for (let i = 1; F(i).compare(k) < 0 || (op === '<=' && F(i).equals(k)); i++) n.push(i);
    const q = `${u.p} - ${u.q === 1 ? '' : u.q}x ${OPS[u.op]} ${u.s === 1 ? '' : u.s}x ${u.t < 0 ? '+' : '-'} ${Math.abs(u.t)}`;
    const steps = [
      { prompt: `Collect the \\(x\\) terms on the right: \\(${P} ${OPS[u.op]} ${m === 1 ? '' : m}x\\). Solve this and give the answer as an interval.`, subskill: 'B13.solve', answer: ivAns(iv) },
      { prompt: `Check another way: collect the \\(x\\) terms on the left, \\(${-m}x ${OPS[u.op]} ${-P}\\). Solve this, giving an interval.`, subskill: 'B13.flip', answer: ivAns(iv) },
      { prompt: `List the positive whole numbers in \\(${ivTex(iv)}\\).`, subskill: 'B13.integers', answer: ans(n.map(String), n.join(',\\ ')) },
    ];
    const solution = [`Add \\(${u.q === 1 ? '' : u.q}x\\) and ${u.t < 0 ? `subtract \\(${-u.t}\\)` : `add \\(${u.t}\\)`} on both sides: \\(${P} ${OPS[u.op]} ${m}x\\)`,
      `Divide by \\(${m}\\): \\(x ${OPS[op]} ${texQ(k)}\\), the interval \\(${ivTex(iv)}\\)`,
      `The other way, \\(${-m}x ${OPS[u.op]} ${-P}\\): dividing by \\(${-m}\\) flips the sign, giving the same answer`,
      `Positive whole numbers: \\(${n.join(',\\ ')}\\)`, `Answer: \\(${n.join(',\\ ')}\\)`];
    return { prompt: `Solve \\(${q}\\) and list the positive whole-number solutions.`, steps, answer: ans(n.map(String), n.join(',\\ ')), solution };
  },
};
export const fullProblems = { 'B13.fp-list': fpList };
