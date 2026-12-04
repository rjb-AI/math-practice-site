// A4 Decimals — generators (Topic Map v5.1 §A4). No calculator. No negatives.
// Also exports the exact-decimal helpers used by A5.js and A6.js (one shared round-half-up).
import { int, choose, pick } from '../core/rng.js';
import { F, Fr, gcd, key, texQ } from '../core/num.js';

// ------------------------------------------------------------------ exact decimal helpers
const P10 = (k) => 10n ** BigInt(k);
export const Q = (s) => (s instanceof Fr ? s : new Fr(String(s))); // "1.35", "3/8", 7 -> exact rational
export const isTerm = (f) => { let d = Q(f).d; while (d % 2n === 0n) d /= 2n; while (d % 5n === 0n) d /= 5n; return d === 1n; };
const fixed = (m, k) => { const s = m.toString().padStart(k + 1, '0'); return k > 0 ? s.slice(0, -k) + '.' + s.slice(-k) : s; };
// exact terminating decimal string, no trailing zeros ("0.125", "12")
export function dstr(f) {
  f = Q(f); const neg = f.s < 0n; let k = 0;
  while (P10(k) % f.d !== 0n) { k++; if (k > 40) throw new Error('dstr: not terminating ' + f.toFraction()); }
  const m = f.n * (P10(k) / f.d); let s = fixed(m, k); if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  return (neg && m !== 0n ? '-' : '') + s;
}
// THE rounding helper: round half up (away from zero) on exact values, exactly dp places ("6.00")
export function rhu(f, dp) {
  f = Q(f); const neg = f.s < 0n; const n = f.n, d = f.d;
  const m = (2n * n * P10(dp) + d) / (2n * d);
  return (neg && m !== 0n ? '-' : '') + fixed(m, dp);
}
// round to sf significant figures (half up), keeping the significant trailing zeros ("12.0", "0.0450", "12300")
export function rsf(f, sf) {
  f = Q(f); if (f.n === 0n) return '0'; const neg = f.s < 0n; const n = f.n, d = f.d;
  let e = n.toString().length - d.toString().length; // 10^e <= x < 10^(e+1)
  const ge = (e) => (e >= 0 ? n >= d * P10(e) : n * P10(-e) >= d);
  while (!ge(e)) e--; while (ge(e + 1)) e++;
  let dp = sf - 1 - e;
  const rnd = (dp) => (dp >= 0 ? (2n * n * P10(dp) + d) / (2n * d) : (2n * n + d * P10(-dp)) / (2n * d * P10(-dp)));
  let m = rnd(dp); if (m >= P10(sf)) { dp -= 1; m = rnd(dp); }
  const s = dp >= 0 ? fixed(m, dp) : (m * P10(-dp)).toString();
  return (neg ? '-' : '') + s;
}
export const dn = (n, k) => dstr(F(n).div(F(10).pow(k)));           // integer n / 10^k as a decimal string
export const dpOf = (s) => { const t = String(s).split('.')[1]; return t ? t.length : 0; };
export const tx = (s) => `\\(${s}\\)`;
// LaTeX for a decimal string: thin-space thousands groups when the whole part has 5+ digits
export function nt(s) {
  s = String(s); const neg = s.startsWith('-'); if (neg) s = s.slice(1);
  let [i, f] = s.split('.'); if (i.length >= 5) i = i.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,');
  return (neg ? '-' : '') + i + (f !== undefined ? '.' + f : '');
}
// plain-text number with space groups (5+ digit whole part)
export function pt(s) { s = String(s); let [i, f] = s.split('.'); if (i.length >= 5) i = i.replace(/\B(?=(\d{3})+(?!\d))/g, ' '); return i + (f !== undefined ? '.' + f : ''); }
export const showQ = (f) => (isTerm(f) ? nt(dstr(f)) : texQ(Q(f)));
// "19.629\ldots" (truncated to k dp) or the exact decimal if it has at most k dp
export function approx(f, k = 4) {
  f = Q(f); if (isTerm(f) && dpOf(dstr(f)) <= k) return nt(dstr(f));
  const m = (f.n * P10(k)) / f.d; return nt(fixed(m, k)) + '\\ldots';
}
export const money = (s) => '£' + pt(rhu(Q(s), 2));                  // plain-text money (£ default, 2 dp)
export const moneyT = (s) => '\\pounds' + nt(rhu(Q(s), 2));          // LaTeX money
const PLACE = ['', 'tenths', 'hundredths', 'thousandths', 'ten-thousandths', 'hundred-thousandths'];

// ------------------------------------------------------------------ A4.place-value
const PV_CTX = [null, ['A micrometer reads', 'mm'], ['A cable is', 'm long'], ['A sample has a mass of', 'kg'], ['A timer shows', 's']];
const gPlace = {
  version: 1,
  inputs: '{number: string (decimal), digit: int 1–9 (appears exactly once in number, after the point), context: string|null}',
  draw(L, r) {
    const cfg = [null, [1, 2, 0, 9, false], [2, 3, 0, 99, true], [3, 4, 0, 999, true], [3, 4, 1, 99, true]][L];
    return pick(r, (q) => {
      const k = int(q, cfg[0], cfg[1]); const w = int(q, cfg[2], cfg[3]);
      let fd = ''; for (let i = 0; i < k; i++) fd += cfg[4] ? int(q, 0, 9) : int(q, 1, 9);
      if (fd.endsWith('0')) fd = fd.slice(0, -1) + int(q, 1, 9);
      const minPos = L >= 3 ? 2 : 1; const pos = int(q, minPos, k);
      const number = `${w}.${fd}`; const digit = +fd[pos - 1];
      return { number, digit, context: L === 4 ? choose(q, PV_CTX.slice(1)).join('|') : null };
    }, (x) => x.digit > 0 && x.number.split(String(x.digit)).length === 2);
  },
  build(L, inp) {
    const fd = inp.number.split('.')[1]; const pos = fd.indexOf(String(inp.digit)) + 1;
    const v = dstr(F(inp.digit, 10 ** pos));
    const ctx = inp.context ? inp.context.split('|') : null;
    const lead = ctx ? `${ctx[0]} ${tx(nt(inp.number))} ${ctx[1]}. ` : '';
    return {
      prompt: ctx ? `${lead}What is the value of the digit ${inp.digit} in this reading? Give it as a decimal.` : `What is the value of the digit ${inp.digit} in ${tx(nt(inp.number))}? Give it as a decimal.`,
      answer: { value: v, display: v },
      solution: [
        `In ${tx(nt(inp.number))} the ${inp.digit} is ${pos} place${pos > 1 ? 's' : ''} after the point: the ${PLACE[pos]} place.`,
        `So it is worth ${inp.digit} ${PLACE[pos]}: ${tx(`${inp.digit} \\div ${10 ** pos} = ${v}`)}`,
        `Answer: ${tx(v)}`],
    };
  },
};

// ------------------------------------------------------------------ A4.order
function decForm(q, w, L) {
  const a = int(q, 1, 9), b = int(q, 1, 9), c = int(q, 0, 9);
  const forms = L === 1 ? [`${a}`, `${a}${b}`] : L === 2 ? [`${a}`, `${a}${b}`, `${a}${c}${b}`, `0${a}`]
    : [`${a}`, `0${a}`, `${a}${b}`, `${a}0${b}`, `00${a}`, `0${a}${b}`, `${a}${c}${b}`];
  return dstr(Q(`${w}.${choose(q, forms)}`));
}
const gOrder = {
  version: 1,
  inputs: '{numbers: string[] (decimals, distinct values), direction: "ascending"|"descending", context: string|null}',
  draw(L, r) {
    const n = [0, 3, 4, 5, 5][L];
    const direction = L === 1 ? 'ascending' : choose(r, ['ascending', 'descending']);
    const numbers = pick(r, (q) => {
      const w = L <= 2 ? (L === 1 ? 0 : int(q, 0, 5)) : 0; const xs = [];
      for (let i = 0; i < n; i++) xs.push(decForm(q, L >= 3 ? w + int(q, 0, L === 4 ? 2 : 1) : w, L));
      return xs;
    }, (xs) => new Set(xs.map((x) => Q(x).toFraction())).size === xs.length && xs.every((x) => x.includes('.'))
      && new Set(xs.map(dpOf)).size > 1);
    return { numbers, direction, context: L === 4 ? choose(r, ['lengths of five cables, in metres', 'masses of five parcels, in kilograms', 'times of five runners, in seconds']) : null };
  },
  build(L, inp) {
    const xs = inp.numbers; const asc = inp.direction === 'ascending';
    const sorted = [...xs].sort((a, b) => Q(a).compare(Q(b))); if (!asc) sorted.reverse();
    const m = Math.max(...xs.map(dpOf)); const pad = (s) => rhu(Q(s), m);
    const list = (ys) => ys.map(nt).join(',\\ ');
    const lead = inp.context ? `These are the ${inp.context}: ${tx(list(xs))}. ` : '';
    return {
      prompt: `${lead}Write ${inp.context ? 'them' : `these ${xs.length} numbers`} in order, ${asc ? 'smallest' : 'largest'} first${inp.context ? '.' : `: ${tx(list(xs))}`}`,
      answer: { value: sorted, display: list(sorted) },
      solution: [
        `Give every number ${m} decimal places: ${tx(list(xs.map(pad)))}`,
        `Compare the whole parts, then the digits after the point from left to right.`,
        `${asc ? 'Smallest' : 'Largest'} first: ${tx(list(sorted))}`,
        `Answer: ${tx(list(sorted))}`],
    };
  },
};

// ------------------------------------------------------------------ A4.frac-to-dec
const coprimeNum = (q, d, lo, hi) => pick(q, (z) => int(z, lo, hi), (a) => gcd(a, d) === 1 && a % d !== 0);
const FD_CTX = ['A drill bit is |inch across', 'A bolt is |inch long', 'A wire has a diameter of |inch', 'A recipe uses |kg of butter'];
const gFracDec = {
  version: 1,
  inputs: '{num: int, den: int (only prime factors 2 and 5; num/den in simplest form, not whole), context: string|null}',
  draw(L, r) {
    const den = choose(r, [null, [2, 4, 5, 10], [8, 20, 25, 50, 40, 100], [16, 40, 80, 125, 200, 250], [8, 16, 32, 125, 400]][L]);
    const num = coprimeNum(r, den, 1, L >= 3 ? 3 * den : den - 1);
    return { num, den, context: L === 4 ? choose(r, FD_CTX) : null };
  },
  build(L, inp) {
    const f = F(inp.num, inp.den); const v = dstr(f); let k = 0; while (10 ** k % inp.den) k++;
    const m = 10 ** k / inp.den; const fr = `\\frac{${inp.num}}{${inp.den}}`;
    const ctx = inp.context ? inp.context.split('|') : null;
    return {
      prompt: ctx ? `${ctx[0]}${tx(fr)} ${ctx[1]}. Write this as a decimal.` : `Write ${tx(fr)} as a decimal.`,
      answer: { value: v, display: nt(v) },
      solution: [
        m === 1 ? `The bottom is already ${10 ** k}.` : `Make the bottom a power of ten: multiply top and bottom by ${m}.`,
        tx(m === 1 ? `${fr} = ${nt(v)}` : `${fr} = \\frac{${inp.num * m}}{${nt(String(10 ** k))}} = ${nt(v)}`),
        `Answer: ${tx(nt(v))}`],
    };
  },
};

// ------------------------------------------------------------------ recurring helpers
// long division: whole part, shortest non-repeating digits, shortest repeating block
export function recur(f) {
  f = Q(f); const n = Number(f.n), d = Number(f.d); const whole = Math.floor(n / d); let rem = n % d;
  const seen = new Map(); let digits = '';
  while (rem !== 0 && !seen.has(rem)) { seen.set(rem, digits.length); rem *= 10; digits += Math.floor(rem / d); rem %= d; }
  if (rem === 0) return { whole, nonrep: digits, rep: '' };
  const at = seen.get(rem); return { whole, nonrep: digits.slice(0, at), rep: digits.slice(at) };
}
export const recTex = (x) => {
  const rp = x.rep.length === 1 ? `\\dot{${x.rep}}` : `\\dot{${x.rep[0]}}${x.rep.slice(1, -1)}\\dot{${x.rep.slice(-1)}}`;
  return `${x.whole}.${x.nonrep}${rp}`;
};
const recFrac = (L, r, dens) => {
  const den = choose(r, dens); const num = L === 4 ? coprimeNum(r, den, den + 1, 4 * den) : coprimeNum(r, den, 1, den - 1);
  return { num, den };
};
const REC_DENS = [null, [3, 9], [6, 11, 12, 15, 18, 30, 33], [7, 13, 21, 22, 24, 27, 36, 37, 45, 55, 74], [6, 7, 9, 11, 12, 15, 22, 27, 37]];

// ------------------------------------------------------------------ A4.frac-to-recurring
const gFracRec = {
  version: 1,
  inputs: '{num: int, den: int (num/den simplest; den has a prime factor other than 2 and 5)}',
  draw(L, r) { return recFrac(L, r, REC_DENS[L]); },
  build(L, inp) {
    const x = recur(F(inp.num, inp.den)); const fr = `\\frac{${inp.num}}{${inp.den}}`;
    const show = x.nonrep + x.rep + x.rep + (x.rep.length < 3 ? x.rep : '');
    return {
      prompt: `Write ${tx(fr)} as a recurring decimal. Fill in the whole part, the digits after the point that do not repeat (leave that box empty if there are none), then the repeating block.`,
      answer: { value: { boxes: [String(x.whole), x.nonrep, x.rep] }, display: recTex(x) },
      solution: [
        `Divide ${inp.num} by ${inp.den}: ${tx(`${inp.num} \\div ${inp.den} = ${x.whole}.${show}\\ldots`)}`,
        x.nonrep ? `The digits ${x.nonrep} do not repeat; then the block ${x.rep} repeats for ever.` : `The block ${x.rep} repeats for ever, straight after the point.`,
        `Put a dot over the first and last digit of the repeating block: ${tx(recTex(x))}`,
        `Answer: ${tx(recTex(x))}`],
    };
  },
};

// ------------------------------------------------------------------ A4.dec-to-frac
const gDecFrac = {
  version: 1,
  inputs: '{decimal: string (terminating, not a whole number), context: string|null}',
  draw(L, r) {
    return pick(r, (q) => {
      const k = [0, int(q, 1, 2), int(q, 2, 3), int(q, 2, 3), 3][L];
      const w = L <= 2 ? 0 : L === 3 ? int(q, 1, 9) : int(q, 0, 3);
      const fpart = int(q, 1, 10 ** k - 1);
      return { decimal: dstr(F(w).add(F(fpart, 10 ** k))), context: L === 4 ? choose(q, ['A gauge reads |inch.', 'A shim is |mm thick.', 'A bolt is |cm long.']) : null };
    }, (x) => dpOf(x.decimal) >= 1 && (L !== 1 || F(x.decimal).d !== 1n) && (L < 2 || dpOf(x.decimal) >= 2));
  },
  build(L, inp) {
    const k = dpOf(inp.decimal); const top = Number(inp.decimal.replace('.', '')); const bot = 10 ** k;
    const ans = Q(inp.decimal); const g = gcd(top, bot);
    const ctx = inp.context ? inp.context.split('|') : null;
    const lead = ctx ? `${ctx[0]}${tx(nt(inp.decimal))} ${ctx[1]} ` : '';
    return {
      prompt: ctx ? `${lead}Write this length as a fraction in its simplest form.` : `Write ${tx(nt(inp.decimal))} as a fraction in its simplest form.`,
      answer: { value: key(ans), display: texQ(ans) },
      solution: [
        `${k} decimal place${k > 1 ? 's' : ''}, so put the digits over ${bot}: ${tx(`${nt(inp.decimal)} = \\frac{${top}}{${bot}}`)}`,
        g > 1 ? `Divide top and bottom by ${g}: ${tx(texQ(ans))}` : `There is no common factor, so it is already simplest.`,
        `Answer: ${tx(texQ(ans))}`],
    };
  },
};

// ------------------------------------------------------------------ A4.recurring-to-frac
const gRecFrac = {
  version: 1,
  inputs: '{whole: int, nonrep: string (digits after the point that do not repeat, may be ""), rep: string (repeating block, non-empty); always the shortest form}',
  draw(L, r) {
    const dens = [null, [3, 9], [6, 11, 12, 15, 18, 30, 33, 45, 90, 99], [7, 22, 27, 36, 37, 55, 66, 74, 111, 135, 333], [6, 9, 11, 12, 15, 22, 27, 33, 37, 45]][L];
    const { num, den } = recFrac(L, r, dens); return recur(F(num, den));
  },
  build(L, inp) {
    const n = inp.nonrep.length, p = inp.rep.length; const A = BigInt(`${inp.whole}${inp.nonrep}${inp.rep}`), Bv = BigInt(`${inp.whole}${inp.nonrep}`);
    const K = 10 ** (n + p) - 10 ** n; const ans = new Fr(A - Bv, BigInt(K)); const disp = recTex(inp);
    const mx = (m) => (m === 0 ? 'x' : `${nt(String(10 ** m))}x`);
    return {
      prompt: `Write ${tx(disp)} as a fraction in its simplest form.`,
      answer: { value: key(ans), display: texQ(ans) },
      solution: [
        `Let ${tx(`x = ${disp}`)}. The block has ${p} digit${p > 1 ? 's' : ''}${n ? `, after ${n} digit${n > 1 ? 's' : ''} that do${n > 1 ? '' : 'es'} not repeat` : ''}.`,
        `Subtract so the repeats cancel: ${tx(`${mx(n + p)} - ${mx(n)} = ${A} - ${Bv}`)}, so ${tx(`${nt(String(K))}x = ${nt(String(A - Bv))}`)}`,
        `${tx(`x = \\frac{${nt(String(A - Bv))}}{${nt(String(K))}} = ${texQ(ans)}`)}`,
        `Answer: ${tx(texQ(ans))}`],
    };
  },
};

// ------------------------------------------------------------------ A4.add-sub
function noCarry(a, b, op) {
  const m = Math.max(dpOf(a), dpOf(b)); const A = rhu(Q(a), m).replace('.', ''), Bs = rhu(Q(b), m).replace('.', '');
  const len = Math.max(A.length, Bs.length); const x = A.padStart(len, '0'), y = Bs.padStart(len, '0');
  for (let i = 0; i < len; i++) { if (op === '+' ? +x[i] + +y[i] > 9 : +x[i] < +y[i]) return false; }
  return true;
}
const AS_CTX = [
  ['+', 'money', 'You buy two items costing £{a} and £{b}. How much do you spend in total, in £?'],
  ['-', 'money', 'You have £{a} and spend £{b}. How much is left, in £?'],
  ['-', 'm', 'A pipe is {a} m long. A piece {b} m long is cut off. How long is the rest, in m?'],
  ['+', 'm', 'Two cables, {a} m and {b} m long, are joined end to end. What is the total length, in m?'],
  ['-', 'kg', 'A drum of grease weighs {a} kg. After use it weighs {b} kg less. What does it weigh now, in kg?'],
];
const rdec = (q, maxWhole, k, nz = true) => { const n = int(q, nz ? 1 : 0, (maxWhole + 1) * 10 ** k - 1); return dn(n, k); };
const gAddSub = {
  version: 1,
  inputs: '{a: string (decimal), b: string (decimal), op: "+"|"-" (a ≥ b when "-"), context: int|null (story index, display only)}',
  draw(L, r) {
    if (L === 4) {
      const c = int(r, 0, AS_CTX.length - 1); const [op, kind] = AS_CTX[c];
      return pick(r, (q) => {
        const k = kind === 'money' ? 2 : int(q, 1, 3); const kb = kind === 'money' ? 2 : int(q, 1, 3);
        return { a: dn(int(q, 100, 9999), k), b: dn(int(q, 10, 999), kb), op, context: c };
      }, (x) => Q(x.a).compare(Q(x.b)) > 0 && dpOf(x.a) + dpOf(x.b) > 0);
    }
    return pick(r, (q) => {
      const op = choose(q, ['+', '-']); let a, b;
      if (L === 1) { a = rdec(q, 9, int(q, 1, 2)); b = rdec(q, 9, int(q, 1, 2)); }
      else if (L === 2) { a = rdec(q, 99, int(q, 1, 3)); b = rdec(q, 99, int(q, 1, 3)); }
      else {
        const kind = int(q, 0, 2);
        if (kind === 0) { a = String(int(q, 2, 50)); b = rdec(q, 20, int(q, 2, 3)); }
        else if (kind === 1) { a = rdec(q, 99, 1); b = rdec(q, 9, 3); }
        else { a = rdec(q, 99, 3); b = rdec(q, 99, 1); }
        if (op === '+' && int(q, 0, 1)) [a, b] = [b, a];
      }
      return { a, b, op, context: null };
    }, (x) => (x.op === '+' || Q(x.a).compare(Q(x.b)) > 0) && (x.a.includes('.') || x.b.includes('.'))
      && (L !== 1 || noCarry(x.a, x.b, x.op)) && (L !== 2 || dpOf(x.a) !== dpOf(x.b) || !noCarry(x.a, x.b, x.op)));
  },
  build(L, inp) {
    const res = inp.op === '+' ? Q(inp.a).add(Q(inp.b)) : Q(inp.a).sub(Q(inp.b)); const v = dstr(res);
    const m = Math.max(dpOf(inp.a), dpOf(inp.b)); const opT = inp.op === '+' ? '+' : '-';
    const expr = `${nt(inp.a)} ${opT} ${nt(inp.b)}`;
    const fm = (x) => (inp.context !== null && AS_CTX[inp.context][1] === 'money' ? rhu(Q(x), 2) : pt(x));
    const prompt = inp.context === null ? `Work out ${tx(expr)}.` : AS_CTX[inp.context][2].replace('{a}', fm(inp.a)).replace('{b}', fm(inp.b));
    return {
      prompt,
      answer: { value: v, display: nt(v) },
      solution: [
        `Line up the decimal points; fill gaps with zeros: ${tx(`${nt(rhu(Q(inp.a), m))} ${opT} ${nt(rhu(Q(inp.b), m))}`)}`,
        `${inp.op === '+' ? 'Add' : 'Subtract'} column by column from the right: ${tx(`${nt(rhu(res, m))}`)}`,
        `Answer: ${tx(nt(v))}`],
    };
  },
};

// ------------------------------------------------------------------ A4.multiply
const MUL_CTX = [
  ['Cable costs £{a} per metre. Find the cost of {b} m of cable, in £.', 'money'],
  ['A rectangular plate is {a} m long and {b} m wide. Find its area, in m².', 'area'],
  ['One bolt weighs {a} kg. Find the weight of {b} bolts, in kg.', 'count'],
];
const gMul = {
  version: 1,
  inputs: '{a: string (decimal), b: string (decimal or whole), context: int|null (story index, display only)}',
  draw(L, r) {
    if (L === 4) {
      const c = int(r, 0, 2);
      if (c === 0) return pick(r, (q) => ({ a: dn(int(q, 105, 995), 2), b: int(q, 0, 1) ? String(int(q, 2, 25)) : dn(int(q, 11, 99), 1), context: c }),
        (x) => x.b.includes('.') ? dpOf(dstr(Q(x.a).mul(Q(x.b)))) <= 2 && dpOf(x.a) === 2 : true);
      if (c === 1) return pick(r, (q) => ({ a: dn(int(q, 11, 99), 1), b: dn(int(q, 11, 199), int(q, 1, 2)), context: c }), (x) => x.a.includes('.') && x.b.includes('.'));
      return { a: dn(int(r, 11, 99), int(r, 2, 3)), b: String(int(r, 12, 60)), context: c };
    }
    return pick(r, (q) => {
      const kind = int(q, 0, 1);
      if (L === 1) return kind ? { a: dn(int(q, 1, 9), 1), b: dn(int(q, 1, 9), 1), context: null } : { a: dn(int(q, 11, 99), 1), b: String(int(q, 2, 9)), context: null };
      if (L === 2) return kind ? { a: dn(int(q, 11, 99), 1), b: dn(int(q, 2, 9), 1), context: null } : { a: dn(int(q, 11, 99), 2), b: choose(q, [String(int(q, 2, 9)), dn(int(q, 2, 9), 1)]), context: null };
      return kind ? { a: dn(int(q, 1, 999), 2), b: dn(int(q, 1, 99), 2), context: null } : { a: dn(int(q, 1, 999), 3), b: dn(int(q, 2, 99), 1), context: null };
    }, (x) => x.a.includes('.') && !/^1$|^0$/.test(x.b) && Q(x.b).compare(1) !== 0);
  },
  build(L, inp) {
    const p = Q(inp.a).mul(Q(inp.b)); const v = dstr(p); const da = dpOf(inp.a), db = dpOf(inp.b);
    const ia = Number(inp.a.replace('.', '')), ib = Number(inp.b.replace('.', '')); const prod = ia * ib;
    const prompt = inp.context === null ? `Work out ${tx(`${nt(inp.a)} \\times ${nt(inp.b)}`)}.` : MUL_CTX[inp.context][0].replace('{a}', MUL_CTX[inp.context][1] === 'money' ? rhu(Q(inp.a), 2) : inp.a).replace('{b}', inp.b);
    return {
      prompt,
      answer: { value: v, display: nt(v) },
      solution: [
        `Ignore the points: ${tx(`${ia} \\times ${ib} = ${nt(String(prod))}`)}`,
        `Decimal places: ${da} + ${db} = ${da + db}, so the answer is ${tx(nt(rhu(p, da + db)))}`,
        `Answer: ${tx(nt(v))}`],
    };
  },
};

// ------------------------------------------------------------------ A4.divide
const DIV_CTX = [
  'A generator uses {b} L of fuel per hour. How many hours will {a} L last?',
  'Cloth costs £{b} per metre. How many metres can you buy for £{a}?',
  'A pump moves {b} m³ of water per minute. How many minutes does it take to move {a} m³?',
  'A machine fills one bottle every {b} s. How many bottles does it fill in {a} s (as a decimal)?',
];
const gDiv = {
  version: 1,
  inputs: '{a: string (decimal), b: string (decimal or whole divisor), context: int|null (story index, display only)}; answer a ÷ b',
  draw(L, r) {
    if (L === 1) return pick(r, (q) => { const b = int(q, 2, 9); const qt = Q(dn(int(q, 1, 99), int(q, 1, 2))); return { a: dstr(qt.mul(b)), b: String(b), context: null }; }, (x) => x.a.includes('.'));
    if (L === 2) return pick(r, (q) => { const b = Q(dn(choose(q, [int(q, 2, 9), int(q, 11, 99)]), 1)); const qt = Q(dn(int(q, 2, 200), int(q, 0, 1)));
      return { a: dstr(qt.mul(b)), b: dstr(b), context: null }; }, (x) => x.b.includes('.') && dpOf(x.a) <= 3);
    return pick(r, (q) => {
      const b = dn(choose(q, [int(q, 11, 99), int(q, 101, 499)]), 2); const a = dn(int(q, 11, 999), int(q, 1, 2));
      return { a, b, context: L === 4 ? int(q, 0, DIV_CTX.length - 1) : null };
    }, (x) => x.b.includes('.') && dpOf(x.b) === 2 && Q(x.a).compare(Q(x.b)) > 0);
  },
  build(L, inp) {
    const qv = Q(inp.a).div(Q(inp.b)); const db = dpOf(inp.b); const s = 10 ** db;
    const A2 = dstr(Q(inp.a).mul(s)), B2 = dstr(Q(inp.b).mul(s)); const exact = L <= 2;
    const v = exact ? dstr(qv) : rhu(qv, 2);
    const prompt = inp.context === null || inp.context === undefined ? `Work out ${tx(`${nt(inp.a)} \\div ${nt(inp.b)}`)}.` : DIV_CTX[inp.context].replace('{a}', inp.context === 1 ? rhu(Q(inp.a), 2) : inp.a).replace('{b}', inp.context === 1 ? rhu(Q(inp.b), 2) : inp.b);
    const sol = [db ? `Multiply both numbers by ${s} so you divide by a whole number: ${tx(`${nt(inp.a)} \\div ${nt(inp.b)} = ${nt(A2)} \\div ${nt(B2)}`)}` : `Divide, keeping the point in line: ${tx(`${nt(inp.a)} \\div ${inp.b}`)}`,
      `${tx(`${nt(A2)} \\div ${nt(B2)} = ${approx(qv)}`)}`];
    if (!exact) sol.push(`Round to 2 decimal places: ${tx(nt(v))}`);
    sol.push(`Answer: ${tx(nt(v))}`);
    return {
      prompt: prompt + (exact ? '' : ' Give your answer to 2 decimal places.'),
      answer: exact ? { value: v, display: nt(v) } : { value: v, display: nt(v), params: { dp: 2 } },
      solution: sol,
    };
  },
};

// ------------------------------------------------------------------ A4.round-dp
const RD_CTX = ['A calculator shows {x} for a current in amps.', 'A scale shows a mass of {x} kg.', 'A meter shows {x} kWh.', 'A stopwatch shows {x} s.'];
const gRound = {
  version: 1,
  inputs: '{number: string (decimal with more than dp places), dp: int (places to round to), context: int|null (display only)}',
  draw(L, r) {
    if (L === 1) return pick(r, (q) => ({ number: dn(int(q, 101, 9999), int(q, 2, 3)), dp: 1, context: null }), (x) => dpOf(x.number) > 1);
    if (L === 2) return pick(r, (q) => ({ number: dn(int(q, 1001, 99999), int(q, 3, 4)), dp: int(q, 1, 2), context: null }), (x) => dpOf(x.number) > x.dp);
    return pick(r, (q) => {
      const dp = int(q, 1, 3); const e = int(q, 1, 2); let m;
      if (int(q, 0, 2) === 0) m = int(q, 1, 999); else m = int(q, 1, 99) * (int(q, 0, 2) ? 10 : 100);
      const h = 5 * 10 ** (e - 1); const delta = pick(q, (z) => int(z, -h, h - 1), (dd) => dd !== 0);
      const N = m * 10 ** e + delta; return { number: dn(N, dp + e), dp, context: L === 4 ? int(q, 0, RD_CTX.length - 1) : null };
    }, (x) => dpOf(x.number) > x.dp && Q(x.number).compare(0) > 0);
  },
  build(L, inp) {
    const v = rhu(Q(inp.number), inp.dp); const nextD = +(inp.number.split('.')[1][inp.dp] || 0);
    const lead = inp.context === null || inp.context === undefined ? '' : RD_CTX[inp.context].replace('{x}', tx(nt(inp.number))) + ' ';
    return {
      prompt: `${lead}Round ${lead ? 'this reading' : tx(nt(inp.number))} to ${inp.dp} decimal place${inp.dp > 1 ? 's' : ''}.`,
      answer: { value: v, display: nt(v), params: { dp: inp.dp } },
      solution: [
        `Look at decimal place ${inp.dp + 1}, the digit after the last one you keep: it is ${nextD}.`,
        nextD >= 5 ? `${nextD} is 5 or more, so round up (carry if a 9 becomes 10).` : `${nextD} is less than 5, so keep the digits you have.`,
        `Keep exactly ${inp.dp} decimal place${inp.dp > 1 ? 's' : ''}, zeros included: ${tx(nt(v))}`,
        `Answer: ${tx(nt(v))}`],
    };
  },
};

export const gens = {
  'A4.place-value': gPlace, 'A4.order': gOrder, 'A4.frac-to-dec': gFracDec, 'A4.frac-to-recurring': gFracRec,
  'A4.dec-to-frac': gDecFrac, 'A4.recurring-to-frac': gRecFrac, 'A4.add-sub': gAddSub, 'A4.multiply': gMul,
  'A4.divide': gDiv, 'A4.round-dp': gRound,
};

// ------------------------------------------------------------------ A4.fp-pens
const PEN_ITEMS = ['pens', 'fuses', 'notebooks', 'batteries', 'light bulbs'];
export const fullProblems = {
  'A4.fp-pens': {
    version: 1,
    inputs: '{item: string (plural, display only), price: string (£, 2 dp), budget: string (£, whole)}',
    draw(L, r) {
      return pick(r, (q) => {
        const budget = String(choose(q, L <= 2 ? [5, 10, 20] : [10, 20, 50]));
        const price = L <= 2 ? choose(q, ['0.40', '0.80', '1.25', '1.60', '0.64', '1.28', '0.32', '2.50', '0.16', '3.20', '0.75', '1.75'])
          : rhu(Q(dn(int(q, 35, 495), 2)), 2);
        return { item: L === 4 ? choose(q, PEN_ITEMS) : 'pens', price, budget };
      }, (x) => { const qv = Q(x.budget).div(Q(x.price)); return (L > 2 || isTerm(qv)) && qv.floor().compare(1) >= 0 && qv.compare(qv.floor()) !== 0; });
    },
    build(L, inp) {
      const qv = Q(inp.budget).div(Q(inp.price)); const nItems = qv.floor(); const cost = nItems.mul(Q(inp.price)); const change = Q(inp.budget).sub(cost);
      const exact = L <= 2; const s1 = exact ? { value: dstr(qv), display: nt(dstr(qv)) } : { value: rhu(qv, 2), display: nt(rhu(qv, 2)), params: { dp: 2 } };
      const n = dstr(nItems);
      return {
        prompt: `${inp.item[0].toUpperCase() + inp.item.slice(1)} cost ${money(inp.price)} each. How many can you buy with £${inp.budget}, and what change is left?`,
        steps: [
          { prompt: `Work out ${tx(`${inp.budget} \\div ${inp.price}`)}${exact ? '' : ' to 2 decimal places'}.`, subskill: 'A4.divide', answer: s1 },
          { prompt: `How many whole ${inp.item} can you buy?`, subskill: 'A4.divide', answer: { value: n, display: n, params: { type: 'integer' } } },
          { prompt: `What do ${n} ${inp.item} cost, in £? (${tx(`${n} \\times ${inp.price}`)})`, subskill: 'A4.multiply', answer: { value: dstr(cost), display: nt(dstr(cost)) } },
          { prompt: `What change is left from £${inp.budget}, in £?`, subskill: 'A4.add-sub', answer: { value: dstr(change), display: nt(dstr(change)) } },
        ],
        answer: { value: { a: n, b: rhu(change, 2) }, display: `${n}\\text{ ${inp.item}, }${moneyT(change)}\\text{ change}` },
        solution: [
          `${tx(`${inp.budget} \\div ${inp.price} = ${approx(qv)}`)}`,
          `You can only buy whole ${inp.item}: ${n}.`,
          `Cost: ${tx(`${n} \\times ${inp.price} = ${rhu(cost, 2)}`)}, so ${money(cost)}.`,
          `Change: ${tx(`${inp.budget} - ${rhu(cost, 2)} = ${rhu(change, 2)}`)}`,
          `Answer: ${n} ${inp.item}, ${money(change)} change`],
      };
    },
  },
};
