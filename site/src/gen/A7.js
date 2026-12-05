// A7 Negative numbers (Topic Map v5.1 A7, incl. A7.signed-fractions). Contract §3. No calculator.
import { F, key, mixedKey, texQ, texMixed, lcm } from '../core/num.js';
import { int, choose, pick } from '../core/rng.js';
import { shuffle, ans, fin } from './A8.js';

const pm = (n) => (n < 0 ? `(${n})` : `${n}`);
const nz = (r, lo, hi) => pick(r, () => int(r, lo, hi), (v) => v !== 0);
const OPT = { '+': '+', '-': '-', '*': '\\times', '/': '\\div' };
const ap = (u, op, w) => (op === '+' ? u + w : op === '-' ? u - w : op === '*' ? u * w : u / w);
const chainTex = (nums, ops) => nums.map((n, i) => (i ? ` ${OPT[ops[i - 1]]} ${pm(n)}` : `${n}`)).join('');

// ------------------------------------------------------------------ A7.number-line
// A blank number line (ticks and labels, no points: the points would give the order away) that covers the
// numbers with at most 20 steps, 0 always on it. Figure spec: src/figure/README.md numberLine.
function lineFor(nums) {
  const lo = Math.min(0, ...nums), hi = Math.max(0, ...nums);
  const step = [1, 2, 5, 10, 20, 25, 50, 100].find((s) => Math.ceil(hi / s) - Math.floor(lo / s) <= 20);
  return { type: 'numberLine', min: Math.floor(lo / step) * step, max: Math.ceil(hi / step) * step, step };
}
const temps = ['Oslo', 'Moscow', 'Ottawa', 'Reykjavik', 'Helsinki', 'Stockholm', 'Winnipeg', 'Anchorage', 'Ulaanbaatar', 'Tromsø'];
const gNumberLine = {
  version: 1,
  inputs: '{nums: int[] (shown in this order), order: "asc"|"desc", places?: string[] (L4: city names, nums are their temperatures in °C)}',
  draw(L, r) {
    const [n, lo, hi] = [[4, -10, 10], [5, -50, 50], [6, -200, 200], [5, -30, 20]][L - 1];
    const nums = pick(r, () => Array.from({ length: n }, () => int(r, lo, hi)),
      (a) => new Set(a).size === a.length && a.filter((v) => v < 0).length >= 2 && a.some((v) => v > 0));
    const order = L === 1 ? 'asc' : choose(r, ['asc', 'desc']);
    if (L === 4) return { nums, order, places: shuffle(r, temps).slice(0, n) };
    return { nums, order };
  },
  build(L, x) {
    const sorted = x.nums.slice().sort((a, b) => (x.order === 'asc' ? a - b : b - a));
    const shown = x.nums.map((v) => `\\(${v}\\)`).join(', ');
    const word = x.order === 'asc' ? 'smallest first' : 'largest first';
    const prompt = x.places
      ? `Midnight temperatures (°C): ${x.places.map((p, i) => `${p} \\(${x.nums[i]}\\)`).join(', ')}. Write the ${x.nums.length} temperatures in order, ${x.order === 'asc' ? 'coldest' : 'warmest'} first.`
      : `Write these ${x.nums.length} numbers in order, ${word}: ${shown}.`;
    const disp = sorted.join(',\\ ');
    const up = x.nums.slice().sort((a, b) => a - b); const neg = up.filter((v) => v < 0), pos = up.filter((v) => v > 0), zero = up.includes(0);
    return { prompt, answer: ans(sorted.map(String), disp, { n: sorted.length }), figure: lineFor(x.nums),
      solution: fin([`On a number line, further left is smaller. The negative with the biggest size, \\(${Math.min(...x.nums)}\\), is furthest left`,
        `Negatives: ${neg.map((v) => `\\(${v}\\)`).join(' < ')}${zero ? '; then \\(0\\)' : ''}; positives: ${pos.map((v) => `\\(${v}\\)`).join(' < ')}`, `${word[0].toUpperCase() + word.slice(1)}: \\(${disp}\\)`], disp) };
  },
};

// ------------------------------------------------------------------ A7.add-sub
const addCtx = {
  temp: (s, ch) => `At 6 am the temperature is \\(${s}\\) °C. ${ch.map((c, i) => (c > 0 ? `${i ? 'then it' : 'It'} rises by \\(${c}\\) °C` : `${i ? 'then it' : 'It'} falls by \\(${-c}\\) °C`)).join(', ')}. What is the temperature now, in °C?`,
  bank: (s, ch) => `A bank balance is £\\(${s}\\) (a negative balance is money owed). ${ch.map((c, i) => (i ? 'then ' : '') + (c > 0 ? `£\\(${c}\\) is paid in` : `£\\(${-c}\\) is spent`)).join(', ')}. What is the balance now, in £?`,
};
const gAddSub = {
  version: 1,
  inputs: 'L1–3 {nums: int[], ops: ("+"|"-")[]} (nums[0] op nums[1] op …, left to right; negative numbers after an operator are shown in brackets); L4 {ctx: "temp"|"bank", start: int, changes: int[]} (answer = start + Σ changes)',
  draw(L, r) {
    if (L <= 2) {
      const R = L === 1 ? 10 : 50;
      return pick(r, () => ({ nums: [int(r, -R, R), nz(r, -R, R)], ops: [choose(r, ['+', '-'])] }), (u) => u.nums.some((v) => v < 0) && u.nums[0] !== 0);
    }
    if (L === 3) return pick(r, () => ({ nums: Array.from({ length: 4 }, () => nz(r, -30, 30)), ops: Array.from({ length: 3 }, () => choose(r, ['+', '-'])) }), (u) => u.nums.filter((v) => v < 0).length >= 2);
    const ctx = choose(r, ['temp', 'bank']);
    if (ctx === 'temp') return pick(r, () => ({ ctx, start: int(r, -12, 8), changes: [nz(r, -15, 15), nz(r, -15, 15)] }), (u) => u.start + u.changes[0] + u.changes[1] < 0 || u.start < 0);
    return pick(r, () => ({ ctx, start: int(r, -150, 100), changes: [nz(r, -120, 120), nz(r, -120, 120)] }), (u) => u.start + u.changes[0] + u.changes[1] < 0 || u.start < 0);
  },
  build(L, x) {
    if (x.ctx) {
      const a = x.start + x.changes[0], res = a + x.changes[1];
      return { prompt: addCtx[x.ctx](x.start, x.changes), answer: ans(String(res), String(res)),
        solution: fin([`A rise or money in is \\(+\\), a fall or money out is \\(-\\): \\(${x.start} ${x.changes.map((c) => (c > 0 ? `+ ${c}` : `- ${-c}`)).join(' ')}\\)`,
          `\\(${x.start} ${x.changes[0] > 0 ? '+' : '-'} ${Math.abs(x.changes[0])} = ${a}\\)`, `\\(${a} ${x.changes[1] > 0 ? '+' : '-'} ${Math.abs(x.changes[1])} = ${res}\\)`], String(res)) };
    }
    const lines = []; let acc = x.nums[0];
    for (let i = 1; i < x.nums.length; i++) {
      const op = x.ops[i - 1], b = x.nums[i];
      const asAdd = op === '-' ? -b : b; const nxt = acc + asAdd;
      const rule = b < 0 ? (op === '-' ? `subtracting \\(${b}\\) is adding \\(${-b}\\)` : `adding \\(${b}\\) is subtracting \\(${-b}\\)`) : '';
      lines.push(`\\(${acc} ${OPT[op]} ${pm(b)}${b < 0 ? ` = ${acc} ${asAdd > 0 ? '+' : '-'} ${Math.abs(asAdd)}` : ''} = ${nxt}\\)${rule ? ` (${rule})` : ''}`);
      acc = nxt;
    }
    return { prompt: `Work out \\(${chainTex(x.nums, x.ops)}\\).`, answer: ans(String(acc), String(acc)), solution: fin(lines, String(acc)) };
  },
};

// ------------------------------------------------------------------ A7.mult-div
const mdCtx = {
  dive: (a, b) => `A diver goes down \\(${a}\\) m every minute for \\(${b}\\) minutes. What is the diver's change in height, in m? (Up is positive.)`,
  cool: (a, b) => `A freezer cools by \\(${a}\\) °C every hour for \\(${b}\\) hours. What is the total change in temperature, in °C?`,
  debt: (a, b) => `A debt of £\\(${a * b}\\) (a balance of £\\(${-a * b}\\)) is shared equally by \\(${b}\\) people. What is each person's share of the balance, in £?`,
  bill: (a, b) => `A fee of £\\(${a}\\) is taken from an account every month for \\(${b}\\) months. What is the total change in the balance, in £?`,
};
const gMultDiv = {
  version: 1,
  inputs: 'L1–3 {nums: int[], ops: ("*"|"/")[]} (left to right; every division is exact); L4 {ctx: "dive"|"cool"|"debt"|"bill", a: int > 0, b: int > 0} (dive, cool, bill: answer (−a) × b; debt: answer (−a·b) ÷ b = −a)',
  draw(L, r) {
    if (L <= 2) {
      const [m1, m2] = L === 1 ? [10, 10] : [12, 50];
      const op = choose(r, ['*', '/']);
      return pick(r, () => { const p = nz(r, -m1, m1), q = nz(r, -m2, m2); return op === '*' ? { nums: [q, p], ops: ['*'] } : { nums: [p * q, p], ops: ['/'] }; },
        (u) => u.nums.some((v) => v < 0) && Math.abs(u.nums[1]) > 1 && Math.abs(u.nums[0]) > 1);
    }
    if (L === 3) {
      return pick(r, () => {
        const nums = [nz(r, -12, 12)], ops = []; let acc = nums[0];
        for (let i = 0; i < 3; i++) {
          const op = choose(r, ['*', '/']);
          if (op === '/') { const ds = [2, 3, 4, 5, 6].filter((d) => acc % d === 0); if (!ds.length) { const m = choose(r, [-3, -2, 2, 3]); nums.push(m); ops.push('*'); acc *= m; continue; } const d = choose(r, ds) * choose(r, [1, -1]); nums.push(d); ops.push('/'); acc /= d; }
          else { const m = choose(r, [-5, -4, -3, -2, 2, 3, 4, 5]); nums.push(m); ops.push('*'); acc *= m; }
        }
        return { nums, ops };
      }, (u) => u.nums.filter((v) => v < 0).length >= 2 && u.ops.includes('/') && Math.abs(u.nums.reduce((a, v, i) => (i ? ap(a, u.ops[i - 1], v) : a), 0)) <= 500);
    }
    const ctx = choose(r, ['dive', 'cool', 'debt', 'bill']);
    return { ctx, a: ctx === 'bill' ? int(r, 5, 25) : int(r, 2, 9), b: int(r, 3, 12) };
  },
  build(L, x) {
    if (x.ctx) {
      const res = -x.a * x.b;
      if (x.ctx === 'debt') return { prompt: mdCtx.debt(x.a, x.b), answer: ans(String(-x.a), String(-x.a)),
        solution: fin([`Divide the balance by the number of people: \\(${res} \\div ${x.b}\\)`, `Negative ÷ positive = negative: \\(${res} \\div ${x.b} = ${-x.a}\\)`], String(-x.a)) };
      return { prompt: mdCtx[x.ctx](x.a, x.b), answer: ans(String(res), String(res)),
        solution: fin([`Each ${x.ctx === 'bill' ? 'month' : x.ctx === 'dive' ? 'minute' : 'hour'} the change is \\(-${x.a}\\)`, `Negative × positive = negative: \\((-${x.a}) \\times ${x.b} = ${res}\\)`], String(res)) };
    }
    const lines = []; let acc = x.nums[0];
    for (let i = 1; i < x.nums.length; i++) {
      const op = x.ops[i - 1], b = x.nums[i], nxt = ap(acc, op, b);
      const same = (acc < 0) === (b < 0);
      lines.push(`\\(${pm(acc)} ${OPT[op]} ${pm(b)} = ${nxt}\\) (${same ? 'same signs give a positive' : 'different signs give a negative'})`);
      acc = nxt;
    }
    return { prompt: `Work out \\(${chainTex(x.nums, x.ops)}\\).`, answer: ans(String(acc), String(acc)), solution: fin(lines, String(acc)) };
  },
};

// ------------------------------------------------------------------ A7.abs
const ab = (s) => `\\lvert ${s} \\rvert`;
const absForms = {
  one: { tex: (n) => ab(n[0]), val: (n) => Math.abs(n[0]) },
  sum: { tex: (n) => `${ab(n[0])} + ${ab(n[1])}`, val: (n) => Math.abs(n[0]) + Math.abs(n[1]) },
  diffIn: { tex: (n) => ab(`${n[0]} - ${pm(n[1])}`), val: (n) => Math.abs(n[0] - n[1]) },
  diffOut: { tex: (n) => `${ab(n[0])} - ${ab(n[1])}`, val: (n) => Math.abs(n[0]) - Math.abs(n[1]) },
  prod: { tex: (n) => ab(`${pm(n[0])} \\times ${pm(n[1])}`), val: (n) => Math.abs(n[0] * n[1]) },
  chain: { tex: (n) => `${ab(`${n[0]} - ${pm(n[1])}`)} - ${ab(n[2])}`, val: (n) => Math.abs(n[0] - n[1]) - Math.abs(n[2]) },
  sum3: { tex: (n) => ab(`${n[0]} + ${pm(n[1])} - ${pm(n[2])}`), val: (n) => Math.abs(n[0] + n[1] - n[2]) },
};
const gAbs = {
  version: 1,
  inputs: 'L1–3 {form: "one"|"sum"|"diffIn"|"diffOut"|"prod"|"chain"|"sum3", n: int[]} (one ∣n0∣; sum ∣n0∣+∣n1∣; diffIn ∣n0 − n1∣; diffOut ∣n0∣ − ∣n1∣; prod ∣n0 × n1∣; chain ∣n0 − n1∣ − ∣n2∣; sum3 ∣n0 + n1 − n2∣); L4 {form: "gap", places: string[2], n: int[2]} (difference between two temperatures = ∣n0 − n1∣)',
  draw(L, r) {
    if (L === 1) { const form = choose(r, ['one', 'one', 'sum']); return { form, n: form === 'one' ? [-int(r, 1, 10)] : [nz(r, -10, 10), -int(r, 1, 10)] }; }
    if (L === 2) {
      const form = choose(r, ['diffIn', 'diffOut', 'prod', 'one']);
      if (form === 'one') return { form, n: [-int(r, 11, 50)] };
      return pick(r, () => ({ form, n: form === 'prod' ? [nz(r, -12, 12), nz(r, -12, 12)] : [nz(r, -50, 50), nz(r, -50, 50)] }), (u) => u.n.some((v) => v < 0));
    }
    if (L === 3) {
      const form = choose(r, ['chain', 'sum3', 'diffIn', 'diffOut']);
      return pick(r, () => ({ form, n: Array.from({ length: form === 'chain' || form === 'sum3' ? 3 : 2 }, () => nz(r, -500, 500)) }), (u) => u.n.filter((v) => v < 0).length >= 1);
    }
    return pick(r, () => ({ form: 'gap', places: shuffle(r, temps).slice(0, 2), n: [int(r, -30, 15), int(r, -30, 20)] }), (u) => u.n[0] !== u.n[1] && u.n.some((v) => v < 0));
  },
  build(L, x) {
    if (x.form === 'gap') {
      const d = Math.abs(x.n[0] - x.n[1]);
      return { prompt: `At noon it is \\(${x.n[0]}\\) °C in ${x.places[0]} and \\(${x.n[1]}\\) °C in ${x.places[1]}. What is the difference between the two temperatures, in °C?`,
        answer: ans(String(d), String(d)), solution: fin([`The difference is the size of the gap: \\(${ab(`${x.n[0]} - ${pm(x.n[1])}`)}\\)`, `\\(${x.n[0]} - ${pm(x.n[1])} = ${x.n[0] - x.n[1]}\\), and \\(${ab(x.n[0] - x.n[1])} = ${d}\\)`], String(d)) };
    }
    const f = absForms[x.form]; const v = f.val(x.n); const n = x.n;
    const lines = [];
    if (x.form === 'diffIn' || x.form === 'chain') lines.push(`Work inside the bars first: \\(${n[0]} - ${pm(n[1])} = ${n[0] - n[1]}\\), so \\(${ab(n[0] - n[1])} = ${Math.abs(n[0] - n[1])}\\)`);
    if (x.form === 'sum3') lines.push(`Work inside the bars first: \\(${n[0]} + ${pm(n[1])} - ${pm(n[2])} = ${n[0] + n[1] - n[2]}\\)`);
    if (x.form === 'prod') lines.push(`Work inside the bars first: \\(${pm(n[0])} \\times ${pm(n[1])} = ${n[0] * n[1]}\\)`);
    if (['one', 'sum', 'diffOut'].includes(x.form)) lines.push(`The absolute value is the size, ignoring the sign: ${n.map((t) => `\\(${ab(t)} = ${Math.abs(t)}\\)`).join(', ')}`);
    if (x.form === 'chain') lines.push(`\\(${ab(n[2])} = ${Math.abs(n[2])}\\)`);
    if (x.form !== 'one') lines.push(`\\(${f.tex(n)} = ${v}\\)`);
    return { prompt: `Work out \\(${f.tex(n)}\\).`, answer: ans(String(v), String(v)), solution: fin(lines, String(v)) };
  },
};

// ------------------------------------------------------------------ A7.signed-fractions
const sfCtx = {
  temp: 'At dawn the temperature is \\(%0\\) °C. By noon it has %op \\(%1\\) °C. What is the temperature at noon, in °C?',
  level: 'A water level is \\(%0\\) m (below a marker when negative). It %op \\(%1\\) m. What is the new level, in m?',
};
const termTex = (s, L, i) => { const f = F(s); const t = L >= 3 ? texMixed(f) : texQ(f); return i > 0 && f.s < 0n ? `\\left(${t}\\right)` : t; };
const gSignedFr = {
  version: 1,
  inputs: '{terms: string[] (each a fraction "a/b" or mixed number "w a/b", with "-" for negatives), ops: ("+"|"-")[], ctx?: "temp"|"level" (L4, two terms; ops[0] "+" = rises, "-" = falls)}',
  draw(L, r) {
    const frac = (dmax, same) => { const d = same || int(r, 2, dmax); return { d, n: int(r, 1, d - 1) }; };
    const sgn = () => (int(r, 0, 1) ? -1 : 1);
    const fs = (n, d, s) => key(F(s * n, d));
    if (L === 1) {
      return pick(r, () => { const d = int(r, 3, 12); const a = frac(12, d), b = frac(12, d); return { terms: [fs(a.n, d, sgn()), fs(b.n, d, sgn())], ops: [choose(r, ['+', '-'])] }; },
        (u) => { const v = evalSF(u); return !v.equals(0) && (u.terms.some((t) => t.startsWith('-')) || v.s < 0n) && u.terms.every((t) => F(t).d > 1n); });
    }
    if (L === 2) {
      return pick(r, () => { const a = frac(12), b = frac(12); return { terms: [key(F(sgn() * a.n, a.d)), key(F(sgn() * b.n, b.d))], ops: [choose(r, ['+', '-'])] }; },
        (u) => { const v = evalSF(u); const da = F(u.terms[0]).d, db = F(u.terms[1]).d; return da !== db && da > 1n && db > 1n && !v.equals(0) && (u.terms.some((t) => t.startsWith('-')) || v.s < 0n) && lcm(Number(da), Number(db)) <= 60; });
    }
    const mixed = () => { const d = int(r, 2, 8); return mixedKey(F(sgn() * (int(r, 1, 5) * d + int(r, 1, d - 1)), d)).replace(/^(-?)(\d+) /, '$1$2 '); };
    const okMix = (u) => { const v = evalSF(u); return !v.equals(0) && v.d > 1n && u.terms.some((t) => t.startsWith('-')) && u.terms.every((t) => F(t).d > 1n); };
    if (L === 3) return pick(r, () => ({ terms: [mixed(), mixed()], ops: [choose(r, ['+', '-'])] }), okMix);
    if (int(r, 0, 1)) {
      const ctx = choose(r, ['temp', 'level']);
      return pick(r, () => ({ terms: [mixed(), mixedKey(F(int(r, 1, 5) * 4 + int(r, 1, 3), 4))], ops: [choose(r, ['+', '-'])], ctx }), (u) => okMix(u) && F(u.terms[0]).s < 0n);
    }
    return pick(r, () => ({ terms: [mixed(), key(F(sgn() * int(r, 1, 5), int(r, 2, 6))), mixed()], ops: [choose(r, ['+', '-']), choose(r, ['+', '-'])] }),
      (u) => okMix(u) && lcm(lcm(Number(F(u.terms[0]).d), Number(F(u.terms[1]).d)), Number(F(u.terms[2]).d)) <= 60 && F(u.terms[1]).d > 1n);
  },
  build(L, x) {
    const v = evalSF(x);
    const D = x.terms.map((t) => Number(F(t).d)).reduce(lcm, 1);
    const over = (f) => { const n = Number(f.mul(D).valueOf()); return `\\frac{${n}}{${D}}`; };
    const exprT = x.terms.map((t, i) => (i ? ` ${x.ops[i - 1]} ` : '') + termTex(t, L, i)).join('');
    const vals = x.terms.map((t) => F(t));
    const conv = vals.map((f, i) => (i ? ` ${x.ops[i - 1]} ` : '') + (f.s < 0n && i ? `\\left(${over(f)}\\right)` : over(f))).join('');
    const numSum = vals.map((f, i) => { const n = Number(f.mul(D).valueOf()); return i ? ` ${x.ops[i - 1]} ${pm(n)}` : `${n}`; }).join('');
    const top = Number(v.mul(D).valueOf());
    const mixedAns = L >= 3; const valueK = mixedAns ? mixedKey(v) : key(v); const disp = mixedAns ? texMixed(v) : texQ(v);
    const lines = [];
    if (L >= 3) lines.push(`Write each mixed number as an improper fraction, keeping its sign: \\(${vals.map((f) => texQ(f)).join(',\\ ')}\\)`);
    lines.push(`Use the common bottom ${D}: \\(${conv}\\)`, `Work out the tops: \\(${numSum} = ${top}\\), giving \\(\\frac{${top}}{${D}}\\)`);
    lines.push(mixedAns ? `Simplify and write as a mixed number: \\(${disp}\\)` : `Simplify: \\(${disp}\\)`);
    let prompt;
    if (x.ctx) {
      const t = sfCtx[x.ctx].replace('%0', texMixed(F(x.terms[0]))).replace('%1', texMixed(F(x.terms[1])))
        .replace('%op', x.ctx === 'temp' ? (x.ops[0] === '+' ? 'risen by' : 'fallen by') : (x.ops[0] === '+' ? 'rises by' : 'falls by'));
      prompt = `${t} Give your answer as a mixed number.`;
    } else prompt = `Work out \\(${exprT}\\). Give your answer ${mixedAns ? 'as a mixed number' : 'as a fraction in its simplest form'}.`;
    return { prompt, answer: ans(valueK, disp), solution: fin(lines, disp) };
  },
};
function evalSF(u) { return u.terms.slice(1).reduce((acc, t, i) => (u.ops[i] === '+' ? acc.add(F(t)) : acc.sub(F(t))), F(u.terms[0])); }

export const gens = { 'A7.number-line': gNumberLine, 'A7.add-sub': gAddSub, 'A7.mult-div': gMultDiv, 'A7.abs': gAbs, 'A7.signed-fractions': gSignedFr };

// ------------------------------------------------------------------ A7.fp-temperature
const fpTemp = {
  version: 1,
  inputs: '{start: int (°C), rate: int > 0 (°C fall per hour), hours: int > 0, rise?: int > 0 (L4: then rises by this many °C)}',
  draw(L, r) {
    if (L === 1) return { start: int(r, 0, 6), rate: int(r, 1, 3), hours: int(r, 2, 4) };
    if (L === 2) return { start: int(r, -5, 10), rate: int(r, 2, 6), hours: int(r, 2, 8) };
    if (L === 3) return { start: int(r, -10, 15), rate: int(r, 2, 9), hours: int(r, 3, 12) };
    return { start: int(r, -8, 12), rate: int(r, 2, 6), hours: int(r, 3, 9), rise: int(r, 3, 15) };
  },
  build(L, x) {
    const ch = -x.rate * x.hours, t1 = x.start + ch, fin_ = x.rise ? t1 + x.rise : t1;
    const prompt = `Overnight the temperature fell from \\(${x.start}\\) °C by \\(${x.rate}\\) °C an hour for \\(${x.hours}\\) hours.${x.rise ? ` After sunrise it rose by \\(${x.rise}\\) °C.` : ''} What is the temperature now, in °C?`;
    const steps = [
      { prompt: `Work out the total change overnight: \\((-${x.rate}) \\times ${x.hours}\\).`, subskill: 'A7.mult-div', answer: ans(String(ch), String(ch)) },
      { prompt: `Add the change to the start: \\(${x.start} + (${ch})\\).`, subskill: 'A7.add-sub', answer: ans(String(t1), String(t1)) },
    ];
    if (x.rise) steps.push({ prompt: `Add the rise: \\(${pm(t1)} + ${x.rise}\\).`, subskill: 'A7.add-sub', answer: ans(String(fin_), String(fin_)) });
    const sol = [`Change overnight: \\((-${x.rate}) \\times ${x.hours} = ${ch}\\)`, `\\(${x.start} + (${ch}) = ${t1}\\)`];
    if (x.rise) sol.push(`\\(${pm(t1)} + ${x.rise} = ${fin_}\\)`);
    sol.push(`Answer: \\(${fin_}\\) °C`);
    return { prompt, steps, answer: ans(String(fin_), String(fin_)), solution: sol };
  },
};
export const fullProblems = { 'A7.fp-temperature': fpTemp };
