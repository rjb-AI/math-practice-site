// B12 Linear equations (Topic Map v5.1 B12). Contract §3. No calculator.
// Equations are stored as two sides of "items"; the solver and the worked lines are shared by the sub-skills.
import { F, key, texQ, lcmA, decStr, gcd } from '../core/num.js';
import { int, choose, pick } from '../core/rng.js';
import { ans, fin, shuffle } from './A8.js';
import { T, termsTex, collect, scaleTerms, eans, dq } from './B11.js';

// ------------------------------------------------------------------ equation helpers
// item: {k: string rational (multiplier), in: term[] (in the letter v or numbers), d: int ≥ 1 (denominator)}; value k·(Σ in)/d
const it = (k, terms, d = 1) => ({ k: key(F(k)), in: terms, d });
const lin = (a, b, v) => [...(a ? [T(a, v)] : []), ...(b ? [T(b)] : [])];
function itemTex(item, first) {
  const k = F(item.k); const neg = k.s < 0n; const ak = k.abs();
  const inner = termsTex(item.in);
  let body;
  if (item.d > 1) body = `${ak.equals(1) ? '' : texQ(ak)}\\frac{${inner}}{${item.d}}`;
  else if (item.in.length > 1) body = ak.equals(1) && !neg ? inner : `${ak.equals(1) ? '' : texQ(ak)}(${inner})`;
  else { // a single term: fold the multiplier in
    const t = scaleTerms(item.k, '', item.in)[0]; const tt = termsTex([t]);
    return first ? tt : tt.startsWith('-') ? ` - ${tt.slice(1)}` : ` + ${tt}`;
  }
  return first ? (neg ? '-' : '') + body : (neg ? ' - ' : ' + ') + body;
}
export const sideTex = (items) => (items.length ? items.map((x, i) => itemTex(x, i === 0)).join('') : '0');
export const eqTex = (l, r) => `${sideTex(l)} = ${sideTex(r)}`;
// coefficient of v and number of a side
export function sideVal(items) {
  let a = F(0), b = F(0);
  for (const x of items) for (const t of x.in) { const c = F(x.k).mul(F(t.c)).div(x.d); if (t.m) a = a.add(c); else b = b.add(c); }
  return { a, b };
}
export const solveEq = (l, r) => { const L = sideVal(l), R = sideVal(r); return R.b.sub(L.b).div(L.a.sub(R.a)); };
const cTerm = (c, v) => termsTex([T(key(c), v)]);
// Worked lines: clear fractions, expand brackets, collect, divide. Returns {lines, x}.
export function workLines(l, r, v) {
  const lines = [];
  const all = [...l, ...r];
  const D = lcmA(all.map((x) => x.d));
  if (D > 1) {
    const mul = (items) => items.map((x) => it(F(x.k).mul(D).div(x.d), x.in, 1));
    l = mul(l); r = mul(r);
    lines.push(`Multiply every term by \\(${D}\\) to clear the fractions: \\(${eqTex(l, r)}\\)`);
  }
  if ([...l, ...r].some((x) => x.in.length > 1 && !F(x.k).equals(1))) {
    const ex = (items) => collect(items.flatMap((x) => scaleTerms(x.k, '', x.in)));
    const el = ex(l), er = ex(r);
    lines.push(`Expand the brackets and tidy each side: \\(${termsTex(el)} = ${er.length ? termsTex(er) : '0'}\\)`);
  }
  if (lines.length < 2 || D === 1) {
    const ex = (items) => collect(items.flatMap((x) => scaleTerms(x.k, '', x.in)));
    const raw = (items) => items.flatMap((x) => scaleTerms(x.k, '', x.in));
    if (!lines.some((ln) => ln.startsWith('Expand')) && [l, r].some((s) => { const t = raw(s); return t.filter((u) => u.m).length > 1 || t.filter((u) => !u.m).length > 1; })) {
      lines.push(`Collect like terms on each side: \\(${termsTex(ex(l))} = ${ex(r).length ? termsTex(ex(r)) : '0'}\\)`);
    }
  }
  const L = sideVal(l), R = sideVal(r);
  const a = L.a.sub(R.a), b = R.b.sub(L.b);
  const ops = [];
  if (!R.a.equals(0)) ops.push(R.a.s < 0n ? `add \\(${cTerm(R.a.neg(), v)}\\)` : `subtract \\(${cTerm(R.a, v)}\\)`);
  if (!L.b.equals(0)) ops.push(L.b.s < 0n ? `add \\(${texQ(L.b.neg())}\\)` : `subtract \\(${texQ(L.b)}\\)`);
  if (ops.length) lines.push(`${ops.join(' and ').replace(/^./, (c) => c.toUpperCase())} on both sides: \\(${cTerm(a, v)} = ${texQ(b)}\\)`);
  const x = b.div(a);
  if (!a.equals(1)) {
    const g = b.d === 1n && a.d === 1n ? gcd(Number(b.n), Number(a.n)) : 1;
    const show = x.d !== 1n && g > 1 ? `${x.s < 0n ? '-' : ''}\\frac{${b.abs().toFraction()}}{${a.abs().toFraction()}} = ${texQ(x)}` : texQ(x);
    lines.push(`Divide both sides by \\(${texQ(a)}\\): \\(${v} = ${show}\\)`);
  }
  return { lines, x };
}
const ansX = (x, v) => ans(key(x), `${v} = ${texQ(x)}`);
const pickV = (r) => choose(r, ['x', 'x', 'y', 'a', 'n', 't']);
const nzr = (r, lo, hi) => pick(r, () => int(r, lo, hi), (u) => u !== 0);
const valid = (l, r, test) => { const L = sideVal(l), R = sideVal(r); if (L.a.equals(R.a)) return false; const x = solveEq(l, r); return test(x); };
const whole = (x) => x.d === 1n;
const wholePos = (x) => x.d === 1n && x.s > 0n && !x.equals(0);
const notWholePos = (x) => !wholePos(x);
const small = (x, lim = 30) => x.abs().compare(lim) <= 0;

// ------------------------------------------------------------------ B12.one-step
const gOneStep = {
  version: 1,
  inputs: '{form: "add"|"sub"|"mul"|"div", v: letter, a: string rational (≠ 0), b: string rational, ctx?: "share"|"cut"|"temp"} add: v + a = b; sub: v − a = b; mul: a·v = b; div: v / a = b',
  draw(L, r) {
    const v = pickV(r);
    if (L === 1) {
      const form = choose(r, ['add', 'sub', 'mul', 'div']); const x = int(r, 1, 15);
      if (form === 'add') { const a = int(r, 1, 20); return { form, v, a: String(a), b: String(x + a) }; }
      if (form === 'sub') { const a = int(r, 1, 20); return { form, v, a: String(a), b: String(x - a) }; }
      if (form === 'mul') { const a = int(r, 2, 12); return { form, v, a: String(a), b: String(a * x) }; }
      const a = int(r, 2, 10); return { form, v, a: String(a), b: String(x) };
    }
    if (L === 2) {
      const form = choose(r, ['add', 'sub', 'mul', 'mul', 'div']);
      if (form === 'add') { const a = int(r, 5, 20); return { form, v, a: String(a), b: String(int(r, -10, a - 1)) }; }
      if (form === 'sub') { const a = int(r, 2, 15); return { form, v, a: String(a), b: String(-int(r, a + 1, a + 15)) }; }
      if (form === 'mul') return pick(r, () => ({ form, v, a: String(int(r, 2, 12)), b: String(nzr(r, -40, 40)) }), (u) => notWholePos(F(u.b).div(F(u.a))));
      return { form, v, a: String(int(r, 2, 10)), b: String(-int(r, 1, 12)) };
    }
    if (L === 3) {
      const form = choose(r, ['mul', 'div', 'fmul', 'add']);
      if (form === 'mul') return { form, v, a: String(-int(r, 2, 12)), b: String(nzr(r, -60, 60)) };
      if (form === 'div') return { form, v, a: String(-int(r, 2, 9)), b: String(nzr(r, -12, 12)) };
      if (form === 'fmul') return pick(r, () => { const q = int(r, 2, 7), p = choose(r, [1, -1]) * int(r, 1, q * 2); return { form: 'mul', v, a: key(F(p, q)), b: String(nzr(r, -30, 30)) }; }, (u) => F(u.a).d !== 1n && F(u.b).div(F(u.a)).abs().compare(60) <= 0);
      return { form, v, a: String(-int(r, 3, 30)), b: String(-int(r, 3, 30)) };
    }
    const ctx = choose(r, ['share', 'cut', 'temp']);
    if (ctx === 'share') return pick(r, () => ({ form: 'mul', v, ctx, a: String(int(r, 3, 12)), b: String(10 * int(r, 3, 60)) }), (u) => F(u.b).div(F(u.a)).d <= 4n);
    if (ctx === 'cut') return pick(r, () => ({ form: 'mul', v, ctx, a: String(int(r, 3, 9)), b: String(int(r, 10, 60)) }), (u) => !whole(F(u.b).div(F(u.a))));
    return { form: 'sub', v: 'T', ctx, a: String(int(r, 3, 15)), b: String(int(r, -12, 6)) };
  },
  build(L, x) {
    const a = F(x.a), b = F(x.b), v = x.v;
    const sol = { add: b.sub(a), sub: b.add(a), mul: b.div(a), div: b.mul(a) }[x.form];
    const at = texQ(a), bt = texQ(b);
    const eq = { add: `${v} ${a.s < 0n ? '-' : '+'} ${texQ(a.abs())} = ${bt}`, sub: `${v} - ${at} = ${bt}`, mul: `${a.d !== 1n ? `${at}${v}` : a.equals(-1) ? `-${v}` : `${at}${v}`} = ${bt}`, div: `\\frac{${v}}{${at}} = ${bt}` }[x.form];
    const how = {
      add: a.s < 0n ? `The opposite of subtracting \\(${texQ(a.abs())}\\) is adding it: \\(${v} = ${bt} + ${texQ(a.abs())} = ${texQ(sol)}\\)` : `The opposite of adding \\(${at}\\) is subtracting it: \\(${v} = ${bt} - ${at} = ${texQ(sol)}\\)`,
      sub: `The opposite of subtracting \\(${at}\\) is adding it: \\(${v} = ${b.s < 0n ? `${bt}` : bt} + ${at} = ${texQ(sol)}\\)`,
      mul: `The opposite of multiplying by \\(${at}\\) is dividing by it: \\(${v} = ${b.s < 0n ? `(${bt})` : bt} \\div ${a.s < 0n || a.d !== 1n ? `(${at})` : at} = ${texQ(sol)}\\)`,
      div: `The opposite of dividing by \\(${at}\\) is multiplying by it: \\(${v} = ${b.s < 0n ? `(${bt})` : bt} \\times ${a.s < 0n ? `(${at})` : at} = ${texQ(sol)}\\)`,
    }[x.form];
    let prompt = `Solve \\(${eq}\\).`;
    if (x.ctx === 'share') prompt = `£\\(${x.b}\\) is shared equally between \\(${x.a}\\) people. Each person gets £\\(${v}\\). Write an equation and solve it to find \\(${v}\\) (a fraction is fine).`;
    if (x.ctx === 'cut') prompt = `A \\(${x.b}\\) m cable is cut into \\(${x.a}\\) equal pieces, each \\(${v}\\) m long. Solve \\(${eq}\\) to find \\(${v}\\), as a fraction.`;
    if (x.ctx === 'temp') prompt = `The temperature falls by \\(${x.a}\\) °C to \\(${x.b}\\) °C. The starting temperature \\(T\\) satisfies \\(${eq}\\). Find \\(T\\).`;
    const lines = [how];
    if (x.ctx === 'share') lines.unshift(`\\(${x.a}\\) shares of £\\(${v}\\) make £\\(${x.b}\\): \\(${eq}\\)`);
    return { prompt, answer: ansX(sol, v), solution: fin(lines, `${v} = ${texQ(sol)}`) };
  },
};

// ------------------------------------------------------------------ generic "items" equations (two-step, both-sides, brackets, fractions)
// inputs {v, l: item[], r: item[], ctx?, ctxData?}; answer: the solution of l = r
const eqGen = (prompts) => ({
  build(L, x) {
    const { lines, x: sol } = workLines(x.l, x.r, x.v);
    const eq = eqTex(x.l, x.r);
    const prompt = prompts && x.ctx ? prompts[x.ctx](x, eq) : `Solve \\(${eq}\\).`;
    const pre = prompts && x.ctx && prompts.pre ? [prompts.pre(x, eq)] : [];
    return { prompt, answer: ansX(sol, x.v), solution: fin([...pre, ...lines].slice(0, 5), `${x.v} = ${texQ(sol)}`) };
  },
});
const ITEMS = '{v: letter, l: item[], r: item[], ctx?: string, c?: object}; item = {k: rational string, in: {c, m}[], d: int} meaning k × (Σ in) ÷ d; the equation is Σ l = Σ r; answer = its solution for v';

const gTwoStep = {
  version: 1, inputs: ITEMS,
  ...eqGen({
    think: (x) => `I think of a number \\(${x.v}\\). I multiply it by \\(${x.c.a}\\) and then ${x.c.b < 0 ? 'subtract' : 'add'} \\(${Math.abs(x.c.b)}\\). The answer is \\(${x.c.c}\\). Find the number.`,
    bill: (x) => `A plumber charges a call-out fee of £\\(${x.c.b}\\) plus £\\(${x.c.a}\\) for each hour. A bill is £\\(${x.c.c}\\). How many hours, \\(${x.v}\\), did the job take?`,
    pre: (x, eq) => `Write the equation: \\(${eq}\\)`,
  }),
  draw(L, r) {
    const v = pickV(r);
    const mk = (form, a, b, c) => (form === 'axb' ? { v, l: [it(1, [T(a, v)]), it(1, [T(b)])], r: [it(1, [T(c)])] }
      : form === 'divb' ? { v, l: [it(Math.sign(a), [T(1, v)], Math.abs(a)), it(1, [T(b)])], r: [it(1, [T(c)])] }
        : { v, l: [it(1, [T(b)]), it(1, [T(a, v)])], r: [it(1, [T(c)])] });
    if (L === 1) return pick(r, () => {
      const form = choose(r, ['axb', 'axb', 'divb']); const a = int(r, 2, 9), b = choose(r, [1, -1]) * int(r, 1, 20), k = int(r, 1, 12);
      return form === 'divb' ? mk(form, a, b, k + b) : mk(form, a, b, a * k + b);
    }, (u) => valid(u.l, u.r, wholePos) && +u.r[0].in[0].c > 0);
    if (L === 2) return pick(r, () => { const form = choose(r, ['axb', 'axb', 'divb']); return mk(form, int(r, 2, 9), nzr(r, -20, 20), nzr(r, -30, 30)); }, (u) => valid(u.l, u.r, (x) => notWholePos(x) && small(x)));
    if (L === 3) return pick(r, () => { const form = choose(r, ['axb', 'bmax', 'divb']); const a = form === 'divb' ? -int(r, 2, 9) : -int(r, 2, 9); return mk(form, a, nzr(r, -20, 20), nzr(r, -30, 30)); }, (u) => valid(u.l, u.r, (x) => small(x) && !x.equals(0)));
    const ctx = choose(r, ['think', 'bill']);
    if (ctx === 'think') { const a = int(r, 2, 9), b = nzr(r, -20, 20), x = int(r, 2, 25); return { v: 'n', ctx, c: { a, b, c: a * x + b }, l: [it(1, [T(a, 'n')]), it(1, [T(b)])], r: [it(1, [T(a * x + b)])] }; }
    const a = choose(r, [25, 30, 35, 40, 45, 50]), b = choose(r, [30, 40, 50, 60, 75]), x = int(r, 1, 8);
    return { v: 'h', ctx, c: { a, b, c: a * x + b }, l: [it(1, [T(a, 'h')]), it(1, [T(b)])], r: [it(1, [T(a * x + b)])] };
  },
};

const gBothSides = {
  version: 1, inputs: ITEMS,
  ...eqGen({
    think: (x) => `\\(${x.c.a}\\) times a number \\(n\\), ${x.c.b < 0 ? 'minus' : 'plus'} \\(${Math.abs(x.c.b)}\\), equals \\(${x.c.c}\\) times the number ${x.c.d < 0 ? 'minus' : 'plus'} \\(${Math.abs(x.c.d)}\\). Find the number.`,
    plans: (x) => `Phone plan A costs £\\(${x.c.b}\\) plus £\\(${x.c.a}\\) a month. Plan B costs £\\(${x.c.d}\\) plus £\\(${x.c.c}\\) a month. After how many months, \\(m\\), do they cost the same?`,
    pre: (x, eq) => `Write the equation: \\(${eq}\\)`,
  }),
  draw(L, r) {
    const v = pickV(r);
    const mk = (a, b, c, d) => ({ v, l: [it(1, [T(a, v)]), ...(b ? [it(1, [T(b)])] : [])], r: [it(1, [T(c, v)]), ...(d ? [it(1, [T(d)])] : [])] });
    if (L === 1) return pick(r, () => { const c = int(r, 1, 7), a = int(r, c + 1, 10), x = int(r, 1, 12), b = int(r, 1, 20); return mk(a, b, c, (a - c) * x + b); }, (u) => valid(u.l, u.r, wholePos));
    if (L === 2) return pick(r, () => mk(int(r, 2, 10), nzr(r, -20, 20), int(r, 1, 9), nzr(r, -20, 20)), (u) => valid(u.l, u.r, (x) => notWholePos(x) && small(x)));
    if (L === 3) return pick(r, () => mk(nzr(r, -9, 9), nzr(r, -20, 20), nzr(r, -9, 12), nzr(r, -20, 20)), (u) => (+u.l[0].in[0].c < 0 || +u.r[0].in[0].c > +u.l[0].in[0].c) && valid(u.l, u.r, (x) => small(x) && !x.equals(0)));
    const ctx = choose(r, ['think', 'plans']);
    if (ctx === 'think') return pick(r, () => { const a = int(r, 3, 9), c = int(r, 1, a - 1), x = int(r, 2, 20), b = nzr(r, -20, 20); const d = (a - c) * x + b; return { v: 'n', ctx, c: { a, b, c, d }, l: [it(1, [T(a, 'n')]), it(1, [T(b)])], r: [it(1, [T(c, 'n')]), it(1, [T(d)])] }; }, (u) => u.c.d !== 0);
    return pick(r, () => { const a = int(r, 8, 25), c = int(r, 3, a - 2), x = int(r, 2, 24), b = int(r, 0, 40); const d = (a - c) * x + b; return { v: 'm', ctx, c: { a, b, c, d }, l: [it(1, [T(a, 'm')]), ...(b ? [it(1, [T(b)])] : [])], r: [it(1, [T(c, 'm')]), it(1, [T(d)])] }; }, (u) => u.c.d <= 300);
  },
};

const gBrackets = {
  version: 1, inputs: ITEMS,
  ...eqGen({
    rect: (x) => `A rectangle is \\((${termsTex(x.l[0].in)})\\) cm long and \\((${termsTex(x.l[1].in)})\\) cm wide. Its perimeter is \\(${x.c.P}\\) cm. Find \\(x\\).`,
    pre: (x, eq) => `Perimeter = 2 × length + 2 × width: \\(${eq}\\)`,
  }),
  draw(L, r) {
    const v = pickV(r);
    if (L === 1) return pick(r, () => { const a = int(r, 2, 9), b = int(r, 1, 5), c = choose(r, [1, -1]) * int(r, 1, 9), x = int(r, 1, 10); return { v, l: [it(a, lin(b, c, v))], r: [it(1, [T(a * (b * x + c))])] }; }, (u) => valid(u.l, u.r, wholePos) && +u.r[0].in[0].c > 0);
    if (L === 2) return pick(r, () => {
      if (int(r, 0, 1)) return { v, l: [it(nzr(r, -9, 9), lin(int(r, 1, 6), nzr(r, -9, 9), v))], r: [it(1, [T(nzr(r, -40, 40))])] };
      return { v, l: [it(int(r, 2, 9), lin(int(r, 1, 5), nzr(r, -9, 9), v))], r: [it(1, [T(int(r, 1, 9), v)]), it(1, [T(nzr(r, -20, 20))])] };
    }, (u) => !(F(u.l[0].k).abs().equals(1)) && valid(u.l, u.r, (x) => notWholePos(x) && small(x)));
    if (L === 3) return pick(r, () => {
      if (int(r, 0, 1)) return { v, l: [it(int(r, 2, 9), lin(int(r, 1, 5), nzr(r, -9, 9), v)), it(-int(r, 2, 9), lin(int(r, 1, 5), nzr(r, -9, 9), v))], r: [it(1, [T(nzr(r, -30, 30))])] };
      return { v, l: [it(int(r, 2, 9), lin(int(r, 1, 5), nzr(r, -9, 9), v))], r: [it(nzr(r, -9, 9), lin(int(r, 1, 5), nzr(r, -9, 9), v))] };
    }, (u) => !(u.r.length === 1 && F(u.r[0].k).abs().equals(1) && u.r[0].in.length > 1) && valid(u.l, u.r, (x) => small(x) && !x.equals(0)));
    return pick(r, () => { const p = int(r, 1, 5), q = nzr(r, -6, 12), s = int(r, 1, 4), t = nzr(r, -6, 10), x = int(r, 2, 15);
      return { v: 'x', ctx: 'rect', c: { P: 2 * (p * x + q) + 2 * (s * x + t) }, l: [it(2, lin(p, q, 'x')), it(2, lin(s, t, 'x'))], r: [it(1, [T(2 * (p * x + q) + 2 * (s * x + t))])] }; },
    (u) => { const x = solveEq(u.l, u.r); return [u.l[0], u.l[1]].every((i) => F(i.in[0].c).mul(x).add(F(i.in[1].c)).compare(0) > 0); });
  },
};

const gFractions = {
  version: 1, inputs: ITEMS,
  ...eqGen({
    parts: (x) => `${['', '', 'Half', 'A third', 'A quarter', 'A fifth', 'A sixth'][x.l[0].d]} of a number \\(n\\) plus ${['', '', 'half', 'a third', 'a quarter', 'a fifth', 'a sixth'][x.l[1].d]} of it is \\(${x.r[0].in[0].c}\\). Find the number.`,
    pre: (x, eq) => `Write the equation: \\(${eq}\\)`,
  }),
  draw(L, r) {
    const v = pickV(r);
    if (L === 1) return pick(r, () => { const d = int(r, 2, 6), b = choose(r, [1, -1]) * int(r, 1, 9), x = int(r, 1, 20); return { v, l: [it(1, lin(1, b, v), d)], r: [it(1, [T((x + b) / d)])] }; }, (u) => Number.isInteger(+u.r[0].in[0].c) && valid(u.l, u.r, wholePos) && +u.r[0].in[0].c > 0);
    if (L === 2) return pick(r, () => {
      if (int(r, 0, 1)) { const [d1, d2] = [int(r, 2, 6), int(r, 2, 6)]; return { v, l: [it(1, [T(1, v)], d1), it(choose(r, [1, -1]), [T(1, v)], d2)], r: [it(1, [T(nzr(r, -12, 12))])] }; }
      return { v, l: [it(1, lin(int(r, 2, 5), nzr(r, -9, 9), v), int(r, 2, 6))], r: [it(1, [T(nzr(r, -12, 12))])] };
    }, (u) => (u.l.length === 1 || u.l[0].d !== u.l[1].d) && valid(u.l, u.r, (x) => small(x, 60) && !x.equals(0)));
    if (L === 3) return pick(r, () => ({ v, l: [it(1, lin(1, nzr(r, -9, 9), v), int(r, 2, 6)), it(choose(r, [1, -1]), lin(1, nzr(r, -9, 9), v), int(r, 2, 6))], r: [it(1, [T(nzr(r, -6, 6))])] }),
      (u) => u.l[0].d !== u.l[1].d && valid(u.l, u.r, (x) => small(x, 60) && !x.equals(0)));
    if (int(r, 0, 2) === 0) return pick(r, () => { const d1 = int(r, 2, 6), d2 = int(r, 2, 6), x = lcmA([d1, d2]) * int(r, 1, 6); return { v: 'n', ctx: 'parts', l: [it(1, [T(1, 'n')], d1), it(1, [T(1, 'n')], d2)], r: [it(1, [T(x / d1 + x / d2)])] }; }, (u) => u.l[0].d < u.l[1].d);
    return pick(r, () => ({ v, l: [it(1, lin(int(r, 1, 5), nzr(r, -9, 9), v), int(r, 2, 7))], r: [it(1, lin(int(r, 1, 5), nzr(r, -9, 9), v), int(r, 2, 7))] }),
      (u) => u.l[0].d !== u.r[0].d && valid(u.l, u.r, (x) => small(x, 60) && !x.equals(0)));
  },
};

// ------------------------------------------------------------------ B12.form-solve
// Angle and perimeter problems. Expressions p·x + q (p int ≥ 1, q int). Answer x, or the asked quantity (L4).
const exT = (e) => termsTex(lin(e[0], e[1], 'x'));
const exV = (e, x) => F(e[0]).mul(x).add(F(e[1]));
const FS_TOTAL = { line: 180, point: 360, tri: 180 };
const gFormSolve = {
  version: 1,
  inputs: '{kind: "line"|"point"|"tri"|"rect", e: [p, q][] (expressions p·x + q), ask: "x"|"largest"|"smallest"|"length"|"width", P?: int (rect perimeter)}',
  draw(L, r) {
    const kinds = { 1: ['line'], 2: ['point', 'tri', 'line'], 3: ['line', 'point', 'tri', 'rect'], 4: ['point', 'tri', 'rect', 'line'] }[L];
    const kind = choose(r, kinds);
    const xs = () => (L <= 2 ? F(int(r, 5, 40)) : F(2 * int(r, 5, 40) + 1, 2));
    const ask = L < 4 ? 'x' : kind === 'rect' ? choose(r, ['length', 'width']) : choose(r, ['largest', 'smallest']);
    if (kind === 'rect') return pick(r, () => { const x = xs(); const e = [[int(r, 2, 5), nzr(r, -5, 12)], [int(r, 1, 3), nzr(r, -5, 8)]]; return { kind, e, ask, P: 0, _x: x }; },
      (u) => { const a = exV(u.e[0], u._x), b = exV(u.e[1], u._x); u.P = a.add(b).mul(2); if (u.P.d !== 1n) return false; u.P = Number(u.P.toFraction()); delete u._x; return a.compare(b) > 0 && b.compare(2) >= 0 && a.compare(b.mul(4)) < 0; });
    const n = kind === 'line' ? (L === 1 ? 2 : choose(r, [2, 3])) : 3;
    const tot = FS_TOTAL[kind];
    return pick(r, () => {
      const x = xs(); const e = [];
      for (let i = 0; i < n - 1; i++) e.push([int(r, 1, 4), nzr(r, -20, 40)]);
      const p = int(r, 1, 4); const rest = F(tot).sub(e.reduce((s, ee) => s.add(exV(ee, x)), F(0))).sub(F(p).mul(x));
      if (rest.d !== 1n) return null;
      e.push([p, Number(rest.toFraction())]);
      return { kind, e, ask, _x: x };
    }, (u) => {
      if (!u) return false; const ang = u.e.map((ee) => exV(ee, u._x));
      const ok = ang.every((a) => a.compare(20) >= 0 && a.compare(kind === 'point' ? 200 : 150) <= 0) && Math.abs(u.e[u.e.length - 1][1]) <= 120;
      const sizes = ang.map((a) => a.toFraction()); if (ask !== 'x' && new Set(sizes).size !== sizes.length) return false;
      if (ok) delete u._x; return ok;
    });
  },
  build(L, x) {
    const P = x.kind === 'rect' ? x.P : FS_TOTAL[x.kind];
    // solve Σ e = P (rect: 2(e0 + e1) = P)
    const a = x.e.reduce((s, e) => s + e[0], 0) * (x.kind === 'rect' ? 2 : 1), b = x.e.reduce((s, e) => s + e[1], 0) * (x.kind === 'rect' ? 2 : 1);
    const xv = F(P - b, a); const vals = x.e.map((e) => exV(e, xv));
    const labels = x.e.map((e) => (x.kind === 'rect' ? `(${exT(e).replace(/-/g, '−')}) cm` : `(${exT(e).replace(/-/g, '−')})°`));
    let prompt, figure, first;
    const sumTex = x.e.map((e) => `(${exT(e)})`).join(' + ');
    const askTxt = { x: 'Find \\(x\\).', largest: 'Find the size of the largest angle, in degrees.', smallest: 'Find the size of the smallest angle, in degrees.', length: 'Find the length of the rectangle, in cm.', width: 'Find the width of the rectangle, in cm.' }[x.ask];
    if (x.kind === 'line') { figure = { type: 'angleAtPoint', mode: 'line', angles: vals.map((v, i) => ({ size: Number(v.valueOf()), label: labels[i] })) }; prompt = `The angles lie on a straight line. ${askTxt}`; first = `Angles on a straight line add up to \\(180^{\\circ}\\): \\(${sumTex} = 180\\)`; }
    if (x.kind === 'point') { figure = { type: 'angleAtPoint', mode: 'point', angles: vals.map((v, i) => ({ size: Number(v.valueOf()), label: labels[i] })) }; prompt = `The angles meet at a point. ${askTxt}`; first = `Angles around a point add up to \\(360^{\\circ}\\): \\(${sumTex} = 360\\)`; }
    if (x.kind === 'tri') { figure = { type: 'triangle', A: Number(vals[0].valueOf()), B: Number(vals[1].valueOf()), c: 10, labels: { A: labels[0], B: labels[1], C: labels[2] } }; prompt = `The angles of the triangle are shown. ${askTxt}`; first = `Angles in a triangle add up to \\(180^{\\circ}\\): \\(${sumTex} = 180\\)`; }
    if (x.kind === 'rect') {
      const w = Number(vals[0].valueOf()), h = Number(vals[1].valueOf());
      figure = { type: 'polygon', points: [[0, 0], [w, 0], [w, h], [0, h]], sideLabels: [labels[0], labels[1], null, null] };
      prompt = `The rectangle has length \\((${exT(x.e[0])})\\) cm, width \\((${exT(x.e[1])})\\) cm and perimeter \\(${P}\\) cm. ${askTxt}`;
      first = `Perimeter = 2 × length + 2 × width: \\(2(${exT(x.e[0])}) + 2(${exT(x.e[1])}) = ${P}\\)`;
    }
    const lines = [first, `Collect: \\(${termsTex(lin(a, b, 'x'))} = ${P}\\)`, `\\(${a}x = ${P - b}\\), so \\(x = ${decStr(xv)}\\)`];
    let res = xv; let disp = `x = ${decStr(xv)}`;
    if (x.ask !== 'x') {
      const idx = x.ask === 'largest' || x.ask === 'length' ? vals.reduce((m, v, i) => (v.compare(vals[m]) > 0 ? i : m), 0) : vals.reduce((m, v, i) => (v.compare(vals[m]) < 0 ? i : m), 0);
      const wantIdx = x.ask === 'length' ? 0 : x.ask === 'width' ? 1 : idx;
      res = vals[wantIdx]; disp = decStr(res);
      const [pp, qq] = x.e[wantIdx];
      lines.push(`${x.ask === 'length' || x.ask === 'width' ? capitalize(x.ask) : capitalize(x.ask) + ' angle'}: \\(${pp === 1 ? '' : `${pp} \\times `}${decStr(xv)} ${qq < 0 ? '-' : '+'} ${Math.abs(qq)} = ${disp}\\)`);
      if (x.kind !== 'rect') disp = `${disp}^{\\circ}`;
    }
    return { prompt, answer: ans(decStr(res), disp), solution: fin(lines, disp), figure };
  },
};
const capitalize = (s) => s[0].toUpperCase() + s.slice(1);

// ------------------------------------------------------------------ B12.rearrange
// Formula table: id → {f: LaTeX formula, subj: letter, js: answer (math.js text, natural order), tex: answer LaTeX, lines: worked lines}
export const REARR = {
  'VIR-R': { L: 1, f: 'V = IR', subj: 'R', js: 'V/I', tex: '\\frac{V}{I}', lines: ['\\(R\\) is multiplied by \\(I\\), so divide both sides by \\(I\\): \\(\\frac{V}{I} = R\\)'] },
  'VIR-I': { L: 1, f: 'V = IR', subj: 'I', js: 'V/R', tex: '\\frac{V}{R}', lines: ['\\(I\\) is multiplied by \\(R\\), so divide both sides by \\(R\\): \\(\\frac{V}{R} = I\\)'] },
  'PVI-I': { L: 1, f: 'P = VI', subj: 'I', js: 'P/V', tex: '\\frac{P}{V}', lines: ['\\(I\\) is multiplied by \\(V\\), so divide both sides by \\(V\\): \\(\\frac{P}{V} = I\\)'] },
  'Fma-a': { L: 1, f: 'F = ma', subj: 'a', js: 'F/m', tex: '\\frac{F}{m}', lines: ['\\(a\\) is multiplied by \\(m\\), so divide both sides by \\(m\\): \\(\\frac{F}{m} = a\\)'] },
  'QIt-t': { L: 1, f: 'Q = It', subj: 't', js: 'Q/I', tex: '\\frac{Q}{I}', lines: ['\\(t\\) is multiplied by \\(I\\), so divide both sides by \\(I\\): \\(\\frac{Q}{I} = t\\)'] },
  'abc-b': { L: 1, f: 'a = b + c', subj: 'b', js: 'a - c', tex: 'a - c', lines: ['\\(c\\) is added to \\(b\\), so subtract \\(c\\) from both sides: \\(a - c = b\\)'] },
  'vuat-t': { L: 2, f: 'v = u + at', subj: 't', js: '(v - u)/a', tex: '\\frac{v - u}{a}', lines: ['Subtract \\(u\\) from both sides: \\(v - u = at\\)', 'Divide both sides by \\(a\\): \\(\\frac{v - u}{a} = t\\)'] },
  'vuat-u': { L: 2, f: 'v = u + at', subj: 'u', js: 'v - a*t', tex: 'v - at', lines: ['\\(at\\) is added to \\(u\\), so subtract \\(at\\) from both sides: \\(v - at = u\\)'] },
  'ymxc-x': { L: 2, f: 'y = mx + c', subj: 'x', js: '(y - c)/m', tex: '\\frac{y - c}{m}', lines: ['Subtract \\(c\\) from both sides: \\(y - c = mx\\)', 'Divide both sides by \\(m\\): \\(\\frac{y - c}{m} = x\\)'] },
  'VEIr-r': { L: 2, f: 'V = E - Ir', subj: 'r', js: '(E - V)/I', tex: '\\frac{E - V}{I}', lines: ['Add \\(Ir\\) and subtract \\(V\\) on both sides: \\(Ir = E - V\\)', 'Divide both sides by \\(I\\): \\(r = \\frac{E - V}{I}\\)'] },
  'P2l2w-w': { L: 2, f: 'P = 2l + 2w', subj: 'w', js: '(P - 2*l)/2', tex: '\\frac{P - 2l}{2}', lines: ['Subtract \\(2l\\) from both sides: \\(P - 2l = 2w\\)', 'Divide both sides by \\(2\\): \\(\\frac{P - 2l}{2} = w\\)'] },
  'Abh-h': { L: 3, f: 'A = \\frac{1}{2}bh', subj: 'h', js: '2*A/b', tex: '\\frac{2A}{b}', lines: ['Multiply both sides by \\(2\\): \\(2A = bh\\)', 'Divide both sides by \\(b\\): \\(\\frac{2A}{b} = h\\)'] },
  'FC-C': { L: 3, f: 'F = \\frac{9C}{5} + 32', subj: 'C', js: '5*(F - 32)/9', tex: '\\frac{5(F - 32)}{9}', lines: ['Subtract \\(32\\) from both sides: \\(F - 32 = \\frac{9C}{5}\\)', 'Multiply both sides by \\(5\\): \\(5(F - 32) = 9C\\)', 'Divide both sides by \\(9\\): \\(\\frac{5(F - 32)}{9} = C\\)'] },
  'P2lw-l': { L: 3, f: 'P = 2(l + w)', subj: 'l', js: '(P - 2*w)/2', tex: '\\frac{P - 2w}{2}', lines: ['Expand the bracket: \\(P = 2l + 2w\\)', 'Subtract \\(2w\\): \\(P - 2w = 2l\\)', 'Divide by \\(2\\): \\(\\frac{P - 2w}{2} = l\\)'] },
  'Atrap-h': { L: 3, f: 'A = \\frac{(a + b)h}{2}', subj: 'h', js: '2*A/(a + b)', tex: '\\frac{2A}{a + b}', lines: ['Multiply both sides by \\(2\\): \\(2A = (a + b)h\\)', 'Divide both sides by the bracket \\((a + b)\\): \\(\\frac{2A}{a + b} = h\\)'] },
  'suvt-t': { L: 3, f: 's = \\frac{(u + v)t}{2}', subj: 't', js: '2*s/(u + v)', tex: '\\frac{2s}{u + v}', lines: ['Multiply both sides by \\(2\\): \\(2s = (u + v)t\\)', 'Divide both sides by \\((u + v)\\): \\(\\frac{2s}{u + v} = t\\)'] },
  'PI2R-I': { L: 4, f: 'P = I^{2}R', subj: 'I', js: 'sqrt(P/R)', tex: '\\sqrt{\\frac{P}{R}}', lines: ['Divide both sides by \\(R\\): \\(\\frac{P}{R} = I^{2}\\)', 'Square root both sides: \\(I = \\sqrt{\\frac{P}{R}}\\)'] },
  'PI2R-R': { L: 4, f: 'P = I^{2}R', subj: 'R', js: 'P/I^2', tex: '\\frac{P}{I^{2}}', lines: ['\\(R\\) is multiplied by \\(I^{2}\\), so divide both sides by \\(I^{2}\\): \\(R = \\frac{P}{I^{2}}\\)'] },
  'Apir2-r': { L: 4, f: 'A = \\pi r^{2}', subj: 'r', js: 'sqrt(A/pi)', tex: '\\sqrt{\\frac{A}{\\pi}}', lines: ['Divide both sides by \\(\\pi\\): \\(\\frac{A}{\\pi} = r^{2}\\)', 'Square root both sides: \\(r = \\sqrt{\\frac{A}{\\pi}}\\)'] },
  'Emv2-v': { L: 4, f: 'E = \\frac{1}{2}mv^{2}', subj: 'v', js: 'sqrt(2*E/m)', tex: '\\sqrt{\\frac{2E}{m}}', lines: ['Multiply both sides by \\(2\\): \\(2E = mv^{2}\\)', 'Divide both sides by \\(m\\): \\(\\frac{2E}{m} = v^{2}\\)', 'Square root both sides: \\(v = \\sqrt{\\frac{2E}{m}}\\)'] },
  'PV2R-V': { L: 4, f: 'P = \\frac{V^{2}}{R}', subj: 'V', js: 'sqrt(P*R)', tex: '\\sqrt{PR}', lines: ['Multiply both sides by \\(R\\): \\(PR = V^{2}\\)', 'Square root both sides: \\(V = \\sqrt{PR}\\)'] },
  'sat2-t': { L: 4, f: 's = \\frac{1}{2}at^{2}', subj: 't', js: 'sqrt(2*s/a)', tex: '\\sqrt{\\frac{2s}{a}}', lines: ['Multiply both sides by \\(2\\): \\(2s = at^{2}\\)', 'Divide both sides by \\(a\\): \\(\\frac{2s}{a} = t^{2}\\)', 'Square root both sides: \\(t = \\sqrt{\\frac{2s}{a}}\\)'] },
};
const gRearrange = {
  version: 1,
  inputs: '{id: formula id (table in data/specs/B12.md)}',
  draw(L, r) { return { id: choose(r, Object.keys(REARR).filter((k) => REARR[k].L === L)) }; },
  build(L, x) {
    const R = REARR[x.id];
    const disp = `${R.subj} = ${R.tex}`;
    const a = eans(R.js, disp, { domain: 'positive' });
    a.params.vars = [...new Set([R.subj, ...a.params.vars])];
    return { prompt: `Make \\(${R.subj}\\) the subject of \\(${R.f}\\).`, answer: a, solution: fin(R.lines, disp) };
  },
};

export const gens = {
  'B12.one-step': gOneStep, 'B12.two-step': gTwoStep, 'B12.both-sides': gBothSides, 'B12.brackets': gBrackets,
  'B12.fractions': gFractions, 'B12.form-solve': gFormSolve, 'B12.rearrange': gRearrange,
};

// ------------------------------------------------------------------ B12.fp-fractions
// (x + a)/b ± (x + c)/d = e  → LCD, multiply through (right side), expand and collect (number on the left), solve
const fpFractions = {
  version: 1,
  inputs: '{p: int ≥ 1 (x coefficient in both tops), a: int, b: int, s: 1|-1, c: int, d: int, e: int} equation (p·x + a)/b + s·(p·x + c)/d = e',
  draw(L, r) {
    return pick(r, () => {
      const [b, d] = L === 1 ? choose(r, [[2, 4], [3, 6], [2, 3], [4, 2]]) : [int(r, 2, L <= 2 ? 6 : 8), int(r, 2, L <= 2 ? 6 : 8)];
      const p = L <= 2 ? 1 : int(r, 1, 3);
      return { p, a: nzr(r, -9, 9), b, s: L === 1 ? 1 : choose(r, [1, -1]), c: nzr(r, -9, 9), d, e: L === 1 ? int(r, 1, 6) : nzr(r, -6, 6) };
    }, (u) => {
      if (u.b === u.d) return false;
      const D = lcmA([u.b, u.d]); const A = (D / u.b) * u.p + u.s * (D / u.d) * u.p; if (A === 0) return false;
      const B = (D / u.b) * u.a + u.s * (D / u.d) * u.c; if (B === 0) return false;
      const x = F(D * u.e - B, A);
      if (L <= 2) return x.d === 1n && x.abs().compare(40) <= 0 && (L > 1 || x.s > 0n);
      return x.abs().compare(40) <= 0 && (L === 3 ? true : x.d !== 1n || A !== 1);
    });
  },
  build(L, u) {
    const v = 'x'; const D = lcmA([u.b, u.d]); const m1 = D / u.b, m2 = (D / u.d) * u.s;
    const l = [it(1, lin(u.p, u.a, v), u.b), it(u.s, lin(u.p, u.c, v), u.d)], rr = [it(1, [T(u.e)])];
    const eq = eqTex(l, rr);
    const A = m1 * u.p + m2 * u.p, B = m1 * u.a + m2 * u.c, RHS = D * u.e; const x = F(RHS - B, A);
    const leftT = termsTex(lin(A, B, v)); const mid = sideTex([it(m1, lin(u.p, u.a, v)), it(m2, lin(u.p, u.c, v))]);
    const steps = [
      { prompt: `Find the lowest common denominator of \\(\\frac{1}{${u.b}}\\) and \\(\\frac{1}{${u.d}}\\).`, subskill: 'A3.common-denom', answer: ans(String(D), String(D)) },
      { prompt: `Multiply every term of \\(${eq}\\) by \\(${D}\\). What number is the right-hand side now?`, subskill: 'B12.fractions', answer: ans(String(RHS), String(RHS)) },
      { prompt: `Expand and simplify the left-hand side \\(${mid}\\). It is \\(${termsTex(lin(A, 0, v))} + \\square\\). What number goes in the box?`, subskill: 'B12.brackets', answer: ans(String(B), String(B)) },
      { prompt: `Solve \\(${leftT} = ${RHS}\\).`, subskill: 'B12.both-sides', answer: ansX(x, v) },
    ];
    const solution = [`The lowest common denominator of \\(${u.b}\\) and \\(${u.d}\\) is \\(${D}\\)`,
      `Multiply every term by \\(${D}\\): \\(${mid} = ${RHS}\\)`,
      `Expand and collect: \\(${leftT} = ${RHS}\\)`, `\\(${termsTex(lin(A, 0, v))} = ${RHS - B}\\), so \\(x = ${texQ(x)}\\)`, `Answer: \\(x = ${texQ(x)}\\)`];
    return { prompt: `Solve \\(${eq}\\).`, steps, answer: ansX(x, v), solution };
  },
};
export const fullProblems = { 'B12.fp-fractions': fpFractions };
export { it, lin, workLines as solveLines, dq };
