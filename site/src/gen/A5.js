// A5 Percentages — generators (Topic Map v5.1 §A5). Calculator from L3.
// L1 multiples of 10% on easy amounts → L2 any whole percentage → L3 decimals and reverse problems → L4 several changes, stories.
import { int, choose, pick } from '../core/rng.js';
import { F, gcd, key, texQ, moneyAnswer, exactKey } from '../core/num.js';
import { Q, isTerm, dstr, rhu, dn, dpOf, tx, nt, pt, approx, money } from './A4.js';

const pc = (p) => `${nt(p)}\\%`;                                    // LaTeX "17.5\%"
const H = F(100);
const DEC_PCTS = ['2.5', '12.5', '17.5', '7.5', '0.5', '3.5', '4.5', '1.5', '22.5', '6.25', '8.5', '37.5'];
const dpN = (n) => `${n} decimal place${n > 1 ? 's' : ''}`;
const ask = (n) => ` Give your answer to ${dpN(n)}.`;
const m$ = (s) => (Q(s).d === 1n ? pt(dstr(Q(s))) : pt(rhu(Q(s), 2)));       // plain-text money amount: £800 or £12.50
const rounded = (f, n, isMoney = false) => { const v = rhu(f, n); return isMoney ? { value: v, display: '\\pounds' + nt(v), params: { dp: n, money: true, exact: exactKey(f) } } : { value: v, display: nt(v), params: { dp: n, exact: exactKey(f) } }; };
const roundLine = (f, n) => (isTerm(f) && dpOf(dstr(f)) <= n ? `This is exact; to ${dpN(n)}: ${tx(nt(rhu(f, n)))}` : `Round to ${dpN(n)}: ${tx(nt(rhu(f, n)))}`);
// the last solution line, with £ when the answer is money (R2-17g)
const ansLine = (f, n, isMoney) => `Answer: ${tx((isMoney ? '\\pounds' : '') + nt(rhu(f, n)))}`;
const wholePct = (q, lo, hi) => String(int(q, lo, hi));
const anyPct = (q) => (int(q, 0, 2) === 0 ? choose(q, DEC_PCTS) : String(int(q, 1, 60)));

// ------------------------------------------------------------------ A5.convert
const gConvert = {
  version: 1,
  inputs: '{from: "percent"|"fraction"|"decimal", to: "decimal"|"fraction"|"percent", value: string (percent: the number before % e.g. "35"; fraction "a/b"; decimal "0.125")}',
  draw(L, r) {
    if (L === 1) return { from: 'percent', to: 'decimal', value: String(choose(r, [int(r, 1, 9), 5 * int(r, 1, 20), int(r, 11, 99), 10 * int(r, 11, 20)])) };
    if (L === 2) return pick(r, (q) => ({ from: 'percent', to: 'fraction', value: String(int(q, 1, 150)) }), (x) => +x.value % 100 !== 0);
    return pick(r, (q) => {
      if (int(q, 0, 1)) {
        const den = choose(q, L === 3 ? [2, 4, 5, 8, 10, 20, 25, 40, 50] : [16, 32, 80, 125, 200, 400, 8, 40]);
        const num = int(q, 1, L === 3 ? den - 1 : 2 * den); return { from: 'fraction', to: 'percent', value: key(F(num, den)) };
      }
      const k = L === 3 ? int(q, 2, 3) : int(q, 3, 4); const n = L === 3 ? int(q, 1, Math.floor(1.5 * 10 ** k)) : choose(q, [int(q, 1, 99), int(q, 10 ** k, 4 * 10 ** k)]);
      return { from: 'decimal', to: 'percent', value: dn(n, k) };
    }, (x) => (x.from === 'fraction' ? x.value.includes('/') : dpOf(x.value) >= 2 && Q(x.value).compare(0) > 0));
  },
  build(L, inp) {
    const v = inp.from === 'percent' ? Q(inp.value).div(H) : Q(inp.value);
    if (inp.to === 'decimal') {
      const s = dstr(v);
      return { prompt: `Write ${tx(pc(inp.value))} as a decimal.`, answer: { value: s, display: nt(s) },
        solution: [`Per cent means out of 100, so divide by 100.`, tx(`${nt(inp.value)} \\div 100 = ${nt(s)}`), `Answer: ${tx(nt(s))}`] };
    }
    if (inp.to === 'fraction') {
      const g = gcd(+inp.value, 100);
      return { prompt: `Write ${tx(pc(inp.value))} as a fraction in its simplest form.`, answer: { value: key(v), display: texQ(v) },
        solution: [`Per cent means out of 100: ${tx(`${pc(inp.value)} = \\frac{${inp.value}}{100}`)}`,
          g > 1 ? `Divide top and bottom by ${g}: ${tx(texQ(v))}` : `There is no common factor, so it is already simplest.`, `Answer: ${tx(texQ(v))}`] };
    }
    const p = dstr(v.mul(H)); const shown = inp.from === 'fraction' ? texQ(v) : nt(inp.value);
    const sol = inp.from === 'fraction' ? [`Write the fraction as a decimal: ${tx(`${shown} = ${nt(dstr(v))}`)}`, `Multiply by 100: ${tx(`${nt(dstr(v))} \\times 100 = ${nt(p)}`)}`]
      : [`Multiply by 100 (move the point two places right): ${tx(`${nt(inp.value)} \\times 100 = ${nt(p)}`)}`];
    return { prompt: `Write ${tx(shown)} as a percentage.`, answer: { value: p, display: pc(p) }, solution: [...sol, `Answer: ${tx(pc(p))}`] };
  },
};

// ------------------------------------------------------------------ A5.percent-of
const PO_CTX = [
  'A cable drum holds {a} m of cable. {p}% of it has been used. How many metres have been used?',
  'A bill is £{a}. A service charge of {p}% is added. How much is the service charge, in £?',
  'A pipe is {a} m long. {p}% of it is cut off. How many metres are cut off?',
  'A tank holds {a} litres. It is {p}% full. How many litres are in it?',
];
const gPercentOf = {
  version: 1,
  inputs: '{percent: string, amount: string, context: int|null (story index, display only)}; answer percent/100 × amount',
  draw(L, r) {
    if (L === 1) return { percent: String(10 * int(r, 1, 9)), amount: String(10 * int(r, 1, 50)), context: null };
    if (L === 2) return { percent: wholePct(r, 1, 99), amount: String(int(r, 10, 500)), context: null };
    const c = L === 4 ? int(r, 0, PO_CTX.length - 1) : null;
    if (int(r, 0, 1)) return { percent: choose(r, DEC_PCTS), amount: String(int(r, 12, 999)), context: c };
    return { percent: wholePct(r, 1, 99), amount: c === 1 || c === null ? dn(int(r, 1001, 49999), 2) : dn(int(r, 101, 9999), 1), context: c };
  },
  build(L, inp) {
    const v = Q(inp.percent).div(H).mul(Q(inp.amount)); const m = dstr(Q(inp.percent).div(H));
    const prompt = inp.context === null ? `Work out ${tx(`${pc(inp.percent)}`)} of ${tx(nt(inp.amount))}.`
      : PO_CTX[inp.context].replace('{a}', inp.context === 1 ? m$(inp.amount) : pt(inp.amount)).replace('{p}', inp.percent);
    return {
      prompt: prompt + ask(2), answer: rounded(v, 2, inp.context === 1),
      solution: [`${tx(`${pc(inp.percent)} = ${nt(inp.percent)} \\div 100 = ${nt(m)}`)}`, tx(`${nt(m)} \\times ${nt(inp.amount)} = ${approx(v)}`), roundLine(v, 2), ansLine(v, 2, inp.context === 1)],
    };
  },
};

// ------------------------------------------------------------------ A5.as-percent
const AP_CTX = [
  'Of {b} motors tested, {a} failed. What percentage failed?',
  'A tank holds {b} litres and contains {a} litres. What percentage full is it?',
  'A crew worked {a} hours of overtime out of {b} hours in total. What percentage of the hours were overtime?',
  'A student scored {a} out of {b} in a test. What is this as a percentage?',
];
const gAsPercent = {
  version: 1,
  inputs: '{part: string, whole: string, context: int|null (display only)}; answer part ÷ whole × 100',
  draw(L, r) {
    if (L === 1) { const w = choose(r, [10, 20, 30, 40, 50, 60, 80, 100, 200]); return { part: String((w * int(r, 1, 9)) / 10), whole: String(w), context: null }; }
    if (L === 2) return pick(r, (q) => { const w = choose(q, [20, 25, 40, 50, 80, 200, 250, 400, 500]); const p = int(q, 1, 99); return { part: String((w * p) / 100), whole: String(w), context: null }; }, (x) => Number.isInteger(+x.part));
    return pick(r, (q) => {
      const c = L === 4 ? int(q, 0, AP_CTX.length - 1) : null; const w = int(q, 12, 400);
      const dec = L === 3 && int(q, 0, 2) === 0; const whole = dec ? dn(int(q, 21, 999), 1) : String(w);
      const part = dec ? dn(int(q, 1, Math.round(Q(whole).mul(13).valueOf())), 1) : String(int(q, 1, c !== null && c !== 2 ? w : Math.floor(w * 1.3)));
      return { part, whole, context: c };
    }, (x) => Q(x.part).compare(0) > 0 && !Q(x.part).equals(Q(x.whole)));
  },
  build(L, inp) {
    const v = Q(inp.part).div(Q(inp.whole)).mul(H);
    const prompt = inp.context === null ? `Write ${tx(nt(inp.part))} as a percentage of ${tx(nt(inp.whole))}.` : AP_CTX[inp.context].replace('{a}', pt(inp.part)).replace('{b}', pt(inp.whole));
    return {
      prompt: prompt + ask(1), answer: { ...rounded(v, 1), display: pc(rhu(v, 1)) },
      solution: [`Divide the part by the whole: ${tx(`${nt(inp.part)} \\div ${nt(inp.whole)} = ${approx(Q(inp.part).div(Q(inp.whole)), 5)}`)}`,
        `Multiply by 100: ${tx(approx(v))}`, roundLine(v, 1), `Answer: ${tx(pc(rhu(v, 1)))}`],
    };
  },
};

// ------------------------------------------------------------------ A5.multiplier
const MU_CTX = [
  ['down', 'A drill costs £{a}. In a sale it has {p}% off. Find the sale price, in £.'],
  ['up', 'A part costs £{a} before VAT. VAT of {p}% is added. Find the price including VAT, in £.'],
  ['up', 'A technician earns £{a} a week. She gets a {p}% pay rise. Find her new weekly pay, in £.'],
  ['down', 'A van is worth £{a}. Its value falls by {p}%. Find its new value, in £.'],
  ['up', 'A pump delivers {a} litres per hour. After a service its output rises by {p}%. Find the new output, in litres per hour.'],
];
const gMultiplier = {
  version: 1,
  inputs: '{amount: string, percent: string, dir: "up"|"down", context: int|null (display only)}; answer amount × (1 ± percent/100)',
  draw(L, r) {
    if (L === 1) return { amount: String(10 * int(r, 1, 50)), percent: String(10 * int(r, 1, 5)), dir: choose(r, ['up', 'down']), context: null };
    if (L === 2) return { amount: String(int(r, 10, 900)), percent: wholePct(r, 1, 60), dir: choose(r, ['up', 'down']), context: null };
    if (L === 3) return { amount: int(r, 0, 1) ? dn(int(r, 1001, 99999), 2) : String(int(r, 10, 2000)), percent: anyPct(r), dir: choose(r, ['up', 'down']), context: null };
    const c = int(r, 0, MU_CTX.length - 1);
    const amount = c === 4 ? String(int(r, 1200, 60000)) : c === 3 ? String(100 * int(r, 30, 300)) : dn(int(r, 1000, 99999), 2);
    const percent = c === 1 ? choose(r, ['20', '5', '17.5', '15']) : anyPct(r);
    return { amount, percent, dir: MU_CTX[c][0], context: c };
  },
  build(L, inp) {
    const p = Q(inp.percent).div(H); const mult = inp.dir === 'up' ? F(1).add(p) : F(1).sub(p); const v = Q(inp.amount).mul(mult);
    const isMoney = inp.context !== null && inp.context !== 4; const dp = inp.context === 4 ? 1 : 2; // pump output: 1 dp (R2-17d)
    const prompt = inp.context === null ? `${inp.dir === 'up' ? 'Increase' : 'Decrease'} ${tx(nt(inp.amount))} by ${tx(pc(inp.percent))} using a multiplier.`
      : MU_CTX[inp.context][1].replace('{a}', isMoney ? m$(inp.amount) : pt(inp.amount)).replace('{p}', inp.percent);
    return {
      prompt: prompt + ask(dp), answer: rounded(v, dp, isMoney),
      solution: [`Multiplier: ${tx(`1 ${inp.dir === 'up' ? '+' : '-'} ${nt(dstr(p))} = ${nt(dstr(mult))}`)}`,
        tx(`${nt(inp.amount)} \\times ${nt(dstr(mult))} = ${approx(v)}`), roundLine(v, dp), ansLine(v, dp, isMoney)],
    };
  },
};

// ------------------------------------------------------------------ A5.percent-change
const PC_CTX = [
  'A pump\'s output went from {a} L/min to {b} L/min.',
  'The price of a cable reel changed from £{a} to £{b}.',
  'A town\'s population changed from {a} to {b}.',
  'Monthly overtime changed from {a} hours to {b} hours.',
];
const gPctChange = {
  version: 1,
  inputs: '{original: string, new: string (≠ original), context: int|null (display only)}; answer |new − original| ÷ original × 100 (the prompt names "increase" or "decrease")',
  draw(L, r) {
    if (L === 1) { const o = 10 * int(r, 1, 30); const k = int(r, 1, 9) * (int(r, 0, 1) ? 1 : -1); return { original: String(o), new: String(o + (o * k) / 10), context: null }; }
    if (L === 2) return pick(r, (q) => { const o = choose(q, [20, 25, 40, 50, 80, 200, 250, 400, 500]); const p = int(q, 1, 99) * (int(q, 0, 1) ? 1 : -1); return { original: String(o), new: String(o + (o * p) / 100), context: null }; }, (x) => Number.isInteger(+x.new));
    return pick(r, (q) => {
      const c = L === 4 ? int(q, 0, PC_CTX.length - 1) : null;
      const money = c === 1 || (c === null && int(q, 0, 1));
      const o = money ? dn(int(q, 500, 20000), 2) : String(int(q, 20, 5000));
      const f = F(int(q, 40, 180), 100); const nw = money ? rhu(Q(o).mul(f), 2) : rhu(Q(o).mul(f), 0);
      return { original: o, new: dstr(Q(nw)), context: c };
    }, (x) => !Q(x.original).equals(Q(x.new)) && Q(x.new).compare(0) > 0);
  },
  build(L, inp) {
    const o = Q(inp.original), n = Q(inp.new); const up = n.compare(o) > 0; const d = up ? n.sub(o) : o.sub(n); const v = d.div(o).mul(H);
    const word = up ? 'increase' : 'decrease';
    const mon = inp.context === 1;
    const fm = (s) => (mon ? m$(s) : pt(s));
    const prompt = inp.context === null ? `A value changes from ${tx(nt(inp.original))} to ${tx(nt(inp.new))}. Find the percentage ${word}.`
      : PC_CTX[inp.context].replace('{a}', fm(inp.original)).replace('{b}', fm(inp.new)) + ` Find the percentage ${word}.`;
    return {
      prompt: prompt + ask(1), answer: { ...rounded(v, 1), display: pc(rhu(v, 1)) },
      solution: [`Change: ${tx(up ? `${nt(inp.new)} - ${nt(inp.original)} = ${nt(dstr(d))}` : `${nt(inp.original)} - ${nt(inp.new)} = ${nt(dstr(d))}`)}`,
        `Divide by the original and multiply by 100: ${tx(`${nt(dstr(d))} \\div ${nt(inp.original)} \\times 100 = ${approx(v)}`)}`,
        roundLine(v, 1), `Answer: ${tx(pc(rhu(v, 1)))} ${word}`],
    };
  },
};

// ------------------------------------------------------------------ A5.reverse
const RV_CTX = [
  ['up', 'A motor costs £{a} including VAT at {p}%. Find the price before VAT, in £.'],
  ['down', 'In a sale with {p}% off, a jacket costs £{a}. Find the price before the sale, in £.'],
  ['up', 'After a {p}% pay rise, a fitter earns £{a} a month. Find the pay before the rise, in £.'],
  ['down', 'A machine lost {p}% of its value and is now worth £{a}. Find its value before, in £.'],
];
const gReverse = {
  version: 1,
  inputs: '{final: string (the amount after the change), percent: string, dir: "up"|"down" (the change that happened), context: int|null (display only)}; answer final ÷ (1 ± percent/100)',
  draw(L, r) {
    const mk = (o, p, dir, c) => ({ final: dstr(Q(o).mul(dir === 'up' ? F(1).add(Q(p).div(H)) : F(1).sub(Q(p).div(H)))), percent: p, dir, context: c });
    if (L === 1) return mk(String(10 * int(r, 1, 50)), choose(r, ['10', '20', '50']), choose(r, ['up', 'down']), null);
    if (L === 2) return mk(String(int(r, 10, 900)), wholePct(r, 1, 60), choose(r, ['up', 'down']), null);
    if (L === 3) return { final: dn(int(r, 1000, 99999), 2), percent: anyPct(r), dir: choose(r, ['up', 'down']), context: null };
    const c = int(r, 0, RV_CTX.length - 1); const p = c === 0 ? choose(r, ['20', '5', '17.5']) : anyPct(r);
    return { final: dn(int(r, 1000, 99999), 2), percent: p, dir: RV_CTX[c][0], context: c };
  },
  build(L, inp) {
    const p = Q(inp.percent).div(H); const mult = inp.dir === 'up' ? F(1).add(p) : F(1).sub(p); const v = Q(inp.final).div(mult);
    const prompt = inp.context === null ? `After a ${tx(pc(inp.percent))} ${inp.dir === 'up' ? 'increase' : 'decrease'} an amount is ${tx(nt(inp.final))}. Find the original amount.`
      : RV_CTX[inp.context][1].replace('{a}', m$(inp.final)).replace('{p}', inp.percent);
    return {
      prompt: prompt + ask(2), answer: rounded(v, 2, inp.context !== null),
      solution: [`The multiplier for a ${pc(inp.percent).replace('\\%', '%')} ${inp.dir === 'up' ? 'increase' : 'decrease'} is ${tx(nt(dstr(mult)))}, so original ${tx(`\\times ${nt(dstr(mult))} = ${nt(inp.final)}`)}`,
        `Divide: ${tx(`${nt(inp.final)} \\div ${nt(dstr(mult))} = ${approx(v)}`)}`, roundLine(v, 2), ansLine(v, 2, inp.context !== null)],
    };
  },
};

// ------------------------------------------------------------------ A5.simple-interest
const gSimple = {
  version: 1,
  inputs: '{principal: string (£), rate: string (% per year), time: int, unit: "years"|"months", ask: "interest"|"total", context: int|null (display only)}; interest = principal × rate/100 × years (months ÷ 12); total = principal + interest',
  draw(L, r) {
    if (L === 1) return { principal: String(100 * int(r, 1, 20)), rate: String(int(r, 1, 10)), time: int(r, 1, 5), unit: 'years', ask: 'interest', context: null };
    if (L === 2) return { principal: String(int(r, 50, 5000)), rate: String(int(r, 1, 12)), time: int(r, 1, 10), unit: 'years', ask: choose(r, ['interest', 'total']), context: null };
    const months = int(r, 0, 1) === 1;
    return { principal: L === 3 && int(r, 0, 1) ? dn(int(r, 10000, 999999), 2) : String(int(r, 200, 20000)), rate: choose(r, ['1.5', '2.5', '3.2', '3.75', '4.5', '2.25', String(int(r, 1, 9))]),
      time: months ? choose(r, [3, 6, 9, 18, 30, 40]) : int(r, 2, 8), unit: months ? 'months' : 'years', ask: choose(r, ['interest', 'total']), context: L === 4 ? int(r, 0, 2) : null };
  },
  build(L, inp) {
    const yrs = inp.unit === 'years' ? F(inp.time) : F(inp.time, 12); const I = Q(inp.principal).mul(Q(inp.rate)).div(H).mul(yrs); const T = Q(inp.principal).add(I);
    const v = inp.ask === 'interest' ? I : T; const P = m$(inp.principal).replace(/ /g, ''); const tt = `${inp.time} ${inp.unit === 'years' ? (inp.time === 1 ? 'year' : 'years') : 'months'}`;
    const who = inp.context === null ? `£${pt(P)} is invested at ${inp.rate}% simple interest per year for ${tt}.`
      : [`A firm puts £${pt(P)} into an account paying ${inp.rate}% simple interest per year for ${tt}.`, `Sara saves £${pt(P)} in a bond paying ${inp.rate}% simple interest a year, for ${tt}.`, `A loan of £${pt(P)} is charged ${inp.rate}% simple interest per year for ${tt}.`][inp.context];
    const q = inp.ask === 'interest' ? (inp.context === 2 ? ' How much interest is charged, in £?' : ' How much interest is earned, in £?') : (inp.context === 2 ? ' How much is owed in total at the end, in £?' : ' How much is in the account at the end, in £?');
    const sol = [inp.unit === 'months' ? `Time in years: ${tx(`${inp.time} \\div 12 = ${texQ(yrs)}`)}` : `Interest each year: ${tx(`${nt(P)} \\times ${nt(inp.rate)} \\div 100 = ${approx(Q(inp.principal).mul(Q(inp.rate)).div(H))}`)}`,
      `Interest: ${tx(`${nt(P)} \\times ${nt(inp.rate)} \\div 100 \\times ${texQ(yrs)} = ${approx(I)}`)}`];
    if (inp.ask === 'total') sol.push(`Total: ${tx(`${nt(P)} + ${approx(I)} = ${approx(T)}`)}`);
    sol.push(roundLine(v, 2), `Answer: ${money(v)}`);
    return { prompt: who + q + ask(2), answer: rounded(v, 2, true), solution: sol.slice(0, 6) };
  },
};

// ------------------------------------------------------------------ A5.repeated-change
const RC_SAME = [
  ['up', '£{a} is invested at {p}% compound interest per year. Find its value after {n} years, in £.'],
  ['down', 'A car worth £{a} loses {p}% of its value each year. Find its value after {n} years, in £.'],
  ['down', 'A pump delivers {a} litres per hour. Wear cuts its output by {p}% each year. Find its output after {n} years, in litres per hour.'],
  ['down', 'A machine worth £{a} depreciates by {p}% a year. Find its value after {n} years, in £.'],
];
const gRepeated = {
  version: 1,
  inputs: '{amount: string, changes: {percent: string, dir: "up"|"down"}[] (applied in order), context: int|null (display only)}; answer amount × Π(1 ± percent/100)',
  draw(L, r) {
    if (L <= 3) {
      const c = int(r, 0, RC_SAME.length - 1); const n = L === 1 ? 2 : L === 2 ? int(r, 2, 4) : int(r, 2, 6);
      const p = L === 1 ? choose(r, ['10', '20', '50']) : L === 2 ? wholePct(r, 2, 25) : choose(r, ['2.5', '3.5', '1.75', '4.2', '6.5', '12.5', '8.25', String(int(r, 2, 15))]);
      const amount = c === 2 ? String(L === 1 ? 1000 * int(r, 1, 50) : int(r, 1000, 90000)) : L === 1 ? String(100 * int(r, 1, 50)) : L === 2 ? String(int(r, 100, 20000)) : dn(int(r, 10000, 9999999), 2);
      const dir = RC_SAME[c][0]; return { amount, changes: Array.from({ length: n }, () => ({ percent: p, dir })), context: c };
    }
    // L4: several different changes in a row (includes the +x% then −x% trap)
    const k = int(r, 2, 3); const amount = String(int(r, 40, 5000)); let changes;
    if (int(r, 0, 2) === 0) { const p = String(5 * int(r, 1, 8)); changes = [{ percent: p, dir: 'up' }, { percent: p, dir: 'down' }]; if (int(r, 0, 1)) changes.reverse(); }
    else changes = pick(r, (q) => Array.from({ length: k }, () => ({ percent: choose(q, [String(int(q, 2, 40)), '12.5', '17.5', '2.5']), dir: choose(q, ['up', 'down']) })), (cs) => new Set(cs.map((c) => c.percent + c.dir)).size > 1);
    return { amount, changes, context: null };
  },
  build(L, inp) {
    const mults = inp.changes.map((c) => (c.dir === 'up' ? F(1).add(Q(c.percent).div(H)) : F(1).sub(Q(c.percent).div(H))));
    const v = mults.reduce((a, m) => a.mul(m), Q(inp.amount)); const same = inp.context !== null; const n = inp.changes.length;
    let prompt, sol; const isMoney = !same || inp.context !== 2;
    if (same) {
      const t = RC_SAME[inp.context]; const isMoney = inp.context !== 2;
      prompt = t[1].replace('{a}', isMoney ? m$(inp.amount) : pt(inp.amount)).replace('{p}', inp.changes[0].percent).replace('{n}', n);
      sol = [`Multiplier each year: ${tx(nt(dstr(mults[0])))}`, `After ${n} years: ${tx(`${nt(inp.amount)} \\times ${nt(dstr(mults[0]))}^{${n}} = ${approx(v)}`)}`];
    } else {
      const words = inp.changes.map((c, i) => `${i === 0 ? '' : i === n - 1 ? ' and then ' : ', then '}${c.dir === 'up' ? 'increased' : 'decreased'} by ${c.percent}%`).join('');
      prompt = `A price of £${m$(inp.amount)} is ${words}. Find the final price, in £.`;
      sol = [`Multipliers: ${tx(mults.map((m) => nt(dstr(m))).join(',\\ '))}`, `${tx(`${nt(inp.amount)} \\times ${mults.map((m) => nt(dstr(m))).join(' \\times ')} = ${approx(v)}`)}`];
    }
    const dp = isMoney ? 2 : 1; // pump output (litres per hour): 1 dp (R2-17d)
    return { prompt: prompt + ask(dp), answer: rounded(v, dp, isMoney), solution: [...sol, roundLine(v, dp), ansLine(v, dp, isMoney)] };
  },
};

// ------------------------------------------------------------------ A5.percent-error
const PE_CTX = [
  ['V', 'A meter reads {m} V across a supply whose true voltage is {r} V.'],
  ['kΩ', 'A resistor marked {r} kΩ measures {m} kΩ.'],
  ['A', 'A clamp meter reads {m} A when the true current is {r} A.'],
  ['m', 'A cable measured as {m} m is really {r} m long.'],
];
const gPctError = {
  version: 1,
  inputs: '{measured: string, reference: string, context: int (0–3; unit and wording, display only)}; answer |measured − reference| ÷ reference × 100 (positive size)',
  draw(L, r) {
    const c = int(r, 0, PE_CTX.length - 1);
    if (L === 1) { const ref = choose(r, [10, 20, 50, 100, 200]); const k = int(r, 1, 3) * (int(r, 0, 1) ? 1 : -1); return { measured: String(ref + (ref * k) / 10), reference: String(ref), context: c }; }
    if (L === 2) return pick(r, (q) => { const ref = choose(q, [20, 25, 40, 50, 100, 200, 250, 400, 500]); const p = int(q, 1, 30) * (int(q, 0, 1) ? 1 : -1); return { measured: String(ref + (ref * p) / 100), reference: String(ref), context: c }; }, (x) => Number.isInteger(+x.measured));
    const refs = [['230', '12', '110', '400', '24', '415'], ['4.7', '2.2', '10', '3.3', '6.8', '1.5'], ['16', '32', '5', '13', '63', '2.5'], ['25', '50', '100', '12.5', '40', '75']][c];
    return pick(r, (q) => {
      const ref = choose(q, refs); const k = dpOf(ref) + int(q, 1, 2);
      const scaled = Q(ref).mul(10 ** k); const dev = int(q, 1, Math.max(2, Math.floor(Number(scaled.valueOf()) * 0.12)));
      return { measured: dn(Number(scaled.valueOf()) + dev * (int(q, 0, 1) ? 1 : -1), k), reference: ref, context: c };
    }, (x) => Q(x.measured).compare(0) > 0 && !Q(x.measured).equals(Q(x.reference)));
  },
  build(L, inp) {
    const m = Q(inp.measured), rf = Q(inp.reference); const d = m.sub(rf).abs(); const v = d.div(rf).mul(H);
    return {
      prompt: PE_CTX[inp.context][1].replace('{m}', inp.measured).replace('{r}', inp.reference) + ' Find the percentage error.' + ask(1),
      answer: { ...rounded(v, 1), display: pc(rhu(v, 1)) },
      solution: [`Error: ${tx(`${nt(inp.measured)} - ${nt(inp.reference)}`)}, size ${tx(nt(dstr(d)))}`,
        `Divide by the true (reference) value, then × 100: ${tx(`${nt(dstr(d))} \\div ${nt(inp.reference)} \\times 100 = ${approx(v)}`)}`,
        roundLine(v, 1), `Answer: ${tx(pc(rhu(v, 1)))}`],
    };
  },
};

export const gens = {
  'A5.convert': gConvert, 'A5.percent-of': gPercentOf, 'A5.as-percent': gAsPercent, 'A5.multiplier': gMultiplier,
  'A5.percent-change': gPctChange, 'A5.reverse': gReverse, 'A5.simple-interest': gSimple, 'A5.repeated-change': gRepeated,
  'A5.percent-error': gPctError,
};

// ------------------------------------------------------------------ A5.fp-vat
const VAT_ITEMS = ['motor', 'pump', 'drill', 'cable reel', 'welding set'];
export const fullProblems = {
  'A5.fp-vat': {
    version: 1,
    inputs: '{item: string (display only), total: string (£ including VAT), rate: string (VAT %)}; before = total ÷ (1 + rate/100), VAT = total − before (both exact to the penny by construction)',
    draw(L, r) {
      const rate = L === 1 ? '20' : L === 2 ? choose(r, ['20', '5', '15']) : choose(r, ['20', '17.5', '5', '12.5']);
      const before = pick(r, (q) => (L <= 2 ? F(L === 1 ? 10 * int(q, 3, 100) : int(q, 20, 2000)) : F(int(q, 2000, 200000), 100)),
        (b) => isTerm(b.mul(F(1).add(Q(rate).div(H)))) && dpOf(dstr(b.mul(F(1).add(Q(rate).div(H))))) <= 2);
      return { item: L === 4 ? choose(r, VAT_ITEMS) : 'motor', total: dstr(before.mul(F(1).add(Q(rate).div(H)))), rate };
    },
    build(L, inp) {
      const mult = F(1).add(Q(inp.rate).div(H)); const before = Q(inp.total).div(mult); const vat = Q(inp.total).sub(before);
      const b2 = rhu(before, 2), v2 = rhu(vat, 2);
      return {
        prompt: `A ${inp.item} costs £${m$(inp.total)} including ${inp.rate}% VAT. Find the price before VAT and the VAT paid.`,
        steps: [
          { prompt: `Find the price before VAT, in £. Give your answer to 2 decimal places.`, subskill: 'A5.reverse', answer: rounded(before, 2, true) },
          { prompt: `Find the VAT paid, in £.`, subskill: 'A4.add-sub', answer: moneyAnswer(vat) },
        ],
        answer: { value: { a: b2, b: v2 }, display: `\\pounds${nt(b2)}\\text{ and }\\pounds${nt(v2)}` },
        solution: [`Including VAT the multiplier is ${tx(nt(dstr(mult)))}.`, `Before VAT: ${tx(`${nt(rhu(Q(inp.total), 2))} \\div ${nt(dstr(mult))} = ${nt(b2)}`)}`,
          `VAT: ${tx(`${nt(rhu(Q(inp.total), 2))} - ${nt(b2)} = ${nt(v2)}`)}`, `Answer: ${money(before)} before VAT and ${money(vat)} VAT`],
      };
    },
  },
};
