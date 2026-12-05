// A1 Whole-number operations — generators (Contract §3). Levels from Topic Map v5.1, A1 Levels line:
// L1 numbers to 100, no carrying or borrowing, tables to 5 → L2 three-digit with carrying, tables to 10
// → L3 four- or five-digit, zeros in the middle, all tables to 12 → L4 two operations in a one-line context.
import { int, choose, pick } from '../core/rng.js';

const MINUS = '−';
// LaTeX integer with thin-space thousands groups: 3742 → 3\,742; −5 → -5
export const nf = (n) => { const s = String(Math.abs(n)); const g = s.length >= 4 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,') : s; return (n < 0 ? '-' : '') + g; };
const m = (t) => `\\(${t}\\)`;
const digits = (n) => String(n).split('').map(Number);
const ans = (v) => ({ value: String(v), display: nf(v) });
const OPS = { '+': '+', '-': '-', '*': '\\times', '/': '\\div' };
const evalLR = (terms, ops) => terms.slice(1).reduce((a, t, i) => (ops[i] === '+' ? a + t : a - t), terms[0]);
const exprTex = (terms, ops) => terms.map((t, i) => (i ? ` ${OPS[ops[i - 1]]} ` : '') + nf(t)).join('');
const PLACE = ['units', 'tens', 'hundreds', 'thousands', 'ten-thousands', 'hundred-thousands', 'millions'];
const randDigits = (r, len, { lead = 1 } = {}) => { const d = [int(r, lead, 9)]; for (let i = 1; i < len; i++) d.push(int(r, 0, 9)); return +d.join(''); };
const hasInnerZero = (n) => { const s = String(n); return s.length >= 3 && s.slice(1, -1).includes('0'); };

// column addition: describe each column, right to left
function addColumns(terms) {
  const ds = terms.map((t) => digits(t).reverse()); const len = Math.max(...ds.map((d) => d.length));
  let carry = 0; const parts = [];
  for (let i = 0; i < len; i++) {
    const col = ds.map((d) => d[i]).filter((x) => x !== undefined); const s = col.reduce((a, b) => a + b, 0) + carry;
    const sum = col.join(' + ') + (carry ? ` + ${carry}` : '');
    const nc = Math.floor(s / 10);
    parts.push(col.length === 1 && !carry ? `${PLACE[i]}: bring down ${m(s)}` : `${PLACE[i]} ${m(`${sum} = ${s}`)}${nc ? `, write ${m(s % 10)} carry ${m(nc)}` : ''}`);
    carry = nc;
  }
  if (carry) parts.push(`carry ${m(carry)} to the ${PLACE[len]}`);
  return parts;
}
// column subtraction a − b (a > b), with borrowing (across zeros as needed); a reduced digit is shown ("4 becomes 3")
function subColumns(a, b) {
  const da = digits(a).reverse(), db = digits(b).reverse(); const parts = []; let borrow = 0;
  for (let i = 0; i < da.length; i++) {
    const had = borrow; let top = da[i]; const bot = db[i] || 0; const pre = [];
    if (i >= db.length && !had) { if (da.slice(i).some((x) => x)) parts.push(`bring down the rest`); break; }
    borrow = 0;
    if (had) {
      if (top > 0) { pre.push(`${m(top)} becomes ${m(top - 1)}`); top -= 1; }
      else { pre.push(`${m(0)} becomes ${m(9)} (it borrows from the next column too)`); top = 9; borrow = 1; }
    }
    if (i === da.length - 1 && i >= db.length && top === 0) break;
    let work;
    if (top < bot) { borrow = 1; work = `${m(`${top} - ${bot}`)} needs a borrow: ${m(`${top + 10} - ${bot} = ${top + 10 - bot}`)}`; }
    else work = m(`${top} - ${bot} = ${top - bot}`);
    parts.push(`${PLACE[i]} ${pre.length ? pre.join('') + ', then ' : ''}${work}`);
  }
  return parts;
}
const chunk = (parts, n) => { const out = []; for (let i = 0; i < parts.length; i += n) out.push(parts.slice(i, i + n).join('; ')); return out; };
const cap = (s) => s[0].toUpperCase() + s.slice(1);

export const gens = {};

// ------------------------------------------------------------------ A1.place-value
gens['A1.place-value'] = {
  version: 1,
  inputs: '{n: int, pos: int (0 = units, 1 = tens, ...; the digit of n at that place is asked), ctx: int (0 = bare; ≥1 = context sentence, L4)}',
  draw(L, r) {
    const len = [2, 3, int(r, 4, 5), int(r, 6, 7)][L - 1];
    return pick(r, (q) => { const n = randDigits(q, len); return { n, pos: int(q, 0, len - 1), ctx: L === 4 ? int(q, 1, 3) : 0 }; },
      ({ n, pos }) => { const d = digits(n).reverse(); const x = d[pos]; return x !== 0 && d.filter((y) => y === x).length === 1 && (L !== 3 || hasInnerZero(n)); });
  },
  build(L, { n, pos, ctx }) {
    const dg = digits(n).reverse()[pos]; const v = dg * 10 ** pos;
    const pre = ['', `A town has ${m(nf(n))} people. `, `A cable drum holds ${m(nf(n))} mm of wire. `, `A meter reads ${m(nf(n))} units. `][ctx];
    const prompt = ctx ? `${pre}What is the digit ${m(dg)} in ${m(nf(n))} worth?` : `What is the value of the digit ${m(dg)} in ${m(nf(n))}?`;
    return { prompt, answer: ans(v), solution: [
      `${m(nf(n))}: count places from the right, starting with the units.`,
      `The ${m(dg)} is in the ${PLACE[pos]} column, so it is worth ${m(`${dg} \\times ${nf(10 ** pos)}`)}.`,
      `Answer: ${m(nf(v))}`] };
  },
};

// ------------------------------------------------------------------ A1.round-whole
gens['A1.round-whole'] = {
  version: 1,
  inputs: '{n: int, to: 10|100|1000 (round n to the nearest `to`, half up), ctx: int (0 bare; ≥1 context, L4)}',
  draw(L, r) {
    const kind = r(); // L3: 3 in 10 exact halfway, 3 in 10 roll over 9s
    return pick(r, (q) => {
      if (L === 1) return { n: int(q, 11, 99), to: 10, ctx: 0 };
      if (L === 2) return { n: int(q, 100, 999), to: choose(q, [10, 100]), ctx: 0 };
      const len = L === 3 ? int(q, 4, 5) : int(q, 5, 6); const to = choose(q, [10, 100, 1000]); let n = randDigits(q, len);
      if (kind < 0.3) n = Math.floor(n / to) * to + to / 2;
      else if (kind < 0.6) { const base = Math.floor(n / (to * 10)) * to * 10; n = base + 9 * to + int(q, to / 2, to - 1); }
      return { n, to, ctx: L === 4 ? int(q, 1, 3) : 0 };
    }, ({ n, to }) => n % to !== 0 && n > to);
  },
  build(L, { n, to, ctx }) {
    const lo = Math.floor(n / to) * to, hi = lo + to, d = Math.floor((n % to) / (to / 10)); const v = d >= 5 ? hi : lo;
    const pre = ['', `A crowd of ${m(nf(n))} people attends a match. `, `A cable is ${m(nf(n))} m long. `, `A tank holds ${m(nf(n))} litres. `][ctx];
    return { prompt: `${pre}Round ${m(nf(n))} to the nearest ${m(nf(to))}.`, answer: ans(v), solution: [
      `${m(nf(n))} lies between ${m(nf(lo))} and ${m(nf(hi))}.`,
      `The deciding digit (the next place to the right) is ${m(d)}: ${d >= 5 ? '5 or more, so round up' : 'less than 5, so round down'}.`,
      `Answer: ${m(nf(v))}`] };
  },
};

// ------------------------------------------------------------------ A1.add
const anyCarry = (ts) => { const ds = ts.map((t) => digits(t).reverse()); const len = Math.max(...ds.map((d) => d.length));
  for (let i = 0; i < len; i++) if (ds.reduce((a, d) => a + (d[i] || 0), 0) >= 10) return true; return false; };
const ADD_CTX = ['', 'A store has {0} bolts, {1} nuts and {2} washers. How many items is that in total?',
  'A site uses {0} m of cable on Monday, {1} m on Tuesday and {2} m on Wednesday. How many metres in total?',
  'Three tanks hold {0}, {1} and {2} litres. How many litres altogether?'];
const fillCtx = (t, xs) => t.replace(/\{(\d)\}/g, (_, i) => m(nf(xs[+i])));
gens['A1.add'] = {
  version: 1,
  inputs: '{terms: int[] (all added), ctx: int (0 bare; ≥1 context, L4)}',
  draw(L, r) {
    if (L === 1) return pick(r, (q) => ({ terms: [int(q, 10, 89), int(q, 10, 89)], ctx: 0 }), (x) => x.terms[0] + x.terms[1] <= 99 && !anyCarry(x.terms));
    if (L === 2) return pick(r, (q) => ({ terms: [int(q, 100, 999), int(q, 100, 999)], ctx: 0 }), (x) => anyCarry(x.terms));
    if (L === 3) return pick(r, (q) => { const len = int(q, 4, 5); return { terms: [randDigits(q, len), randDigits(q, int(q, 3, len))], ctx: 0 }; },
      (x) => anyCarry(x.terms) && x.terms.some(hasInnerZero));
    return pick(r, (q) => ({ terms: [int(q, 100, 9999), int(q, 100, 9999), int(q, 100, 999)], ctx: int(q, 1, 3) }), (x) => anyCarry(x.terms));
  },
  build(L, { terms, ctx }) {
    const v = terms.reduce((a, b) => a + b, 0); const ops = terms.slice(1).map(() => '+');
    const prompt = ctx ? fillCtx(ADD_CTX[ctx], terms) : `Work out ${m(exprTex(terms, ops))}.`;
    return { prompt, answer: ans(v), solution: [m(exprTex(terms, ops)), ...chunk(addColumns(terms), 3).map((s, i) => (i ? 'Then ' : 'Columns from the right: ') + s), `Answer: ${m(nf(v))}`] };
  },
};

// ------------------------------------------------------------------ A1.subtract
const anyBorrow = (a, b) => { const da = digits(a).reverse(), db = digits(b).reverse(); return db.some((x, i) => x > da[i]); };
const SUB_CTX = ['', 'A reel holds {0} m of cable. {1} m is used, then {2} m more. How many metres are left?',
  'A tank holds {0} litres. {1} litres are added and {2} litres are drained. How many litres are in it now?',
  'A store has {0} bolts. It sells {1} and then {2} more. How many are left?'];
gens['A1.subtract'] = {
  version: 1,
  inputs: '{terms: int[], ops: ("+"|"-")[] (worked left to right: terms[0] ops[0] terms[1] ...), ctx: int (0 bare; ≥1 context, L4)}',
  draw(L, r) {
    if (L === 1) return pick(r, (q) => ({ terms: [int(q, 20, 99), int(q, 10, 89)], ops: ['-'], ctx: 0 }), (x) => x.terms[0] > x.terms[1] && !anyBorrow(...x.terms));
    if (L === 2) return pick(r, (q) => ({ terms: [int(q, 200, 999), int(q, 100, 899)], ops: ['-'], ctx: 0 }), (x) => x.terms[0] - x.terms[1] >= 10 && anyBorrow(...x.terms));
    if (L === 3) return pick(r, (q) => { const len = int(q, 4, 5); return { terms: [randDigits(q, len), randDigits(q, int(q, 3, len))], ops: ['-'], ctx: 0 }; },
      (x) => x.terms[0] - x.terms[1] >= 100 && hasInnerZero(x.terms[0]) && anyBorrow(...x.terms));
    const ctx = int(r, 1, 3);
    return pick(r, (q) => ({ terms: [int(q, 1000, 9999), int(q, 100, 2999), int(q, 100, 999)], ops: [ctx === 2 ? '+' : '-', '-'], ctx }),
      (x) => { const mid = evalLR(x.terms.slice(0, 2), x.ops.slice(0, 1)); return evalLR(x.terms, x.ops) >= 10 && (x.ops[0] === '+' || anyBorrow(x.terms[0], x.terms[1])) && anyBorrow(mid, x.terms[2]); });
  },
  build(L, { terms, ops, ctx }) {
    const v = evalLR(terms, ops); const sol = [m(exprTex(terms, ops))];
    let acc = terms[0];
    ops.forEach((o, i) => {
      const t = terms[i + 1]; const nx = o === '+' ? acc + t : acc - t;
      if (o === '-') sol.push(`${ops.length > 1 ? `${m(`${nf(acc)} - ${nf(t)}`)}, columns` : 'Columns'} from the right: ${subColumns(acc, t).join('; ')}. So ${m(`${nf(acc)} - ${nf(t)} = ${nf(nx)}`)}`);
      else sol.push(`${m(`${nf(acc)} + ${nf(t)} = ${nf(nx)}`)}`);
      acc = nx;
    });
    sol.push(`Answer: ${m(nf(v))}`);
    return { prompt: ctx ? fillCtx(SUB_CTX[ctx], terms) : `Work out ${m(exprTex(terms, ops))}.`, answer: ans(v), solution: sol };
  },
};

// ------------------------------------------------------------------ A1.times-tables
const TT_CTX = ['', 'A rack has {a} rows of {b} fuses and {c} rows of {d} fuses. How many fuses in total?',
  'A crew lays {a} boxes of {b} tiles and then {c} boxes of {d} tiles. How many tiles is that?',
  'A shop sells {a} packs of {b} batteries and {c} packs of {d} batteries. How many batteries?'];
gens['A1.times-tables'] = {
  version: 1,
  inputs: '{kind: "product", a: int, b: int} → a × b | {kind: "missing", b: int, p: int} → the missing factor in _ × b = p (p ÷ b) | {kind: "sum", a, b, c, d: int, ctx: int} → a × b + c × d',
  draw(L, r) {
    if (L === 1) return { kind: 'product', a: int(r, 2, 5), b: int(r, 1, 10) };
    if (L === 2) return { kind: 'product', a: int(r, 2, 10), b: int(r, 2, 10) };
    if (L === 3) { const a = int(r, 2, 12), b = int(r, 2, 12); return r() < 0.5 ? { kind: 'product', a, b } : { kind: 'missing', b, p: a * b }; }
    return { kind: 'sum', a: int(r, 3, 12), b: int(r, 3, 12), c: int(r, 3, 12), d: int(r, 3, 12), ctx: int(r, 1, 3) };
  },
  build(L, x) {
    if (x.kind === 'product') { const v = x.a * x.b; const ord = x.a >= x.b ? [x.a, x.b] : [x.b, x.a];
      return { prompt: `Work out ${m(`${x.a} \\times ${x.b}`)}.`, answer: ans(v),
        solution: [m(`${x.a} \\times ${x.b}`), `The ${m(ord[0])} times table: ${m(`${ord[1]} \\times ${ord[0]} = ${v}`)}`, `Answer: ${m(v)}`] }; }
    if (x.kind === 'missing') { const v = x.p / x.b;
      return { prompt: `Find the missing number: ${m(`\\square \\times ${x.b} = ${x.p}`)}`, answer: ans(v),
        solution: [m(`\\square \\times ${x.b} = ${x.p}`), `Which number times ${m(x.b)} makes ${m(x.p)}? ${m(`${x.p} \\div ${x.b} = ${v}`)}`, `Check: ${m(`${v} \\times ${x.b} = ${x.p}`)}`, `Answer: ${m(v)}`] }; }
    const p1 = x.a * x.b, p2 = x.c * x.d, v = p1 + p2;
    return { prompt: TT_CTX[x.ctx].replace(/\{(\w)\}/g, (_, k) => m(x[k])), answer: ans(v),
      solution: [m(`${x.a} \\times ${x.b} + ${x.c} \\times ${x.d}`), `Multiply first: ${m(`${x.a} \\times ${x.b} = ${p1}`)} and ${m(`${x.c} \\times ${x.d} = ${p2}`)}`, `Add: ${m(`${p1} + ${p2} = ${v}`)}`, `Answer: ${m(v)}`] };
  },
};

// ------------------------------------------------------------------ A1.long-mult
const multCarry = (a, b) => digits(b).some((y) => digits(a).some((x) => x * y >= 10)) || anyCarry([a * (b % 10), b >= 10 ? a * (b - (b % 10)) : 0]);
const LM_CTX = ['', 'A crate holds {a} boxes of {b} bolts, and {c} loose bolts are added. How many bolts in total?',
  'A warehouse has {a} rolls of {b} m of cable. {c} m is cut off. How many metres are left?',
  'A school orders {a} packs of {b} pens and {c} extra pens. How many pens is that?'];
gens['A1.long-mult'] = {
  version: 1,
  inputs: '{a: int, b: int, c?: int, op?: "+"|"-", ctx: int} → a × b, then (L4) op c: a × b + c or a × b − c',
  draw(L, r) {
    if (L === 1) return pick(r, (q) => ({ a: int(q, 11, 49), b: int(q, 2, 4), ctx: 0 }), (x) => !multCarry(x.a, x.b) && x.a * x.b < 100);
    if (L === 2) return pick(r, (q) => (q() < 0.5 ? { a: int(q, 100, 999), b: int(q, 3, 9), ctx: 0 } : { a: int(q, 12, 99), b: int(q, 12, 99), ctx: 0 }),
      (x) => multCarry(x.a, x.b) && x.a % 10 !== 0 && x.b % 10 !== 0);
    if (L === 3) return pick(r, (q) => (q() < 0.5 ? { a: randDigits(q, 4), b: int(q, 12, 99), ctx: 0 } : { a: randDigits(q, 3), b: randDigits(q, 3), ctx: 0 }),
      (x) => (hasInnerZero(x.a) || hasInnerZero(x.b)) && x.b % 10 !== 0 && x.a % 10 !== 0);
    const ctx = int(r, 1, 3);
    return pick(r, (q) => ({ a: int(q, 12, 99), b: int(q, 12, 99), c: int(q, 10, 999), op: ctx === 2 ? '-' : '+', ctx }), (x) => x.a * x.b - x.c > 0 && x.b % 10 !== 0);
  },
  build(L, { a, b, c, op, ctx }) {
    const p = a * b; const v = c === undefined ? p : op === '+' ? p + c : p - c;
    const bd = digits(b).reverse(); const rows = bd.map((y, i) => ({ y: y * 10 ** i, val: a * y * 10 ** i })).filter((x) => x.y);
    const sol = [m(`${nf(a)} \\times ${nf(b)}`)];
    if (rows.length === 1) sol.push(`${m(`${nf(a)} \\times ${b} = ${nf(p)}`)}`);
    else { sol.push('Rows: ' + rows.map((x) => m(`${nf(a)} \\times ${nf(x.y)} = ${nf(x.val)}`)).join(', '));
      sol.push(`Add the rows: ${m(`${rows.map((x) => nf(x.val)).join(' + ')} = ${nf(p)}`)}`); }
    if (c !== undefined) sol.push(`Then ${m(`${nf(p)} ${op === '+' ? '+' : '-'} ${nf(c)} = ${nf(v)}`)}`);
    sol.push(`Answer: ${m(nf(v))}`);
    return { prompt: ctx ? LM_CTX[ctx].replace(/\{(\w)\}/g, (_, k) => m(nf({ a, b, c }[k]))) : `Work out ${m(`${nf(a)} \\times ${nf(b)}`)}.`, answer: ans(v), solution: sol };
  },
};

// ------------------------------------------------------------------ A1.long-div
const LD_CTX = ['', '{n} bolts are packed into boxes of {d}. How many full boxes are there, and how many bolts are left over?',
  '{n} m of cable is cut into lengths of {d} m. How many full lengths, and how many metres are left over?',
  '{n} people need seats in rows of {d}. How many full rows, and how many people are left over?'];
function divSteps(n, d) {
  const ds = digits(n); let rem = 0; const parts = []; let started = false;
  for (const x of ds) { const cur = rem * 10 + x; const q = Math.floor(cur / d); rem = cur - q * d;
    if (q > 0 || started) { started = true; parts.push(m(`${cur} \\div ${d} = ${q}\\text{ r }${rem}`)); } }
  return parts;
}
gens['A1.long-div'] = {
  version: 1,
  inputs: '{n: int, d: int, ctx: int} → n ÷ d as quotient and remainder (0 ≤ remainder < d); answer boxes [quotient, remainder]',
  draw(L, r) {
    if (L === 1) return pick(r, (q) => ({ n: int(q, 20, 99), d: int(q, 2, 5), ctx: 0 }), (x) => Math.floor(x.n / 10) % x.d === 0 && x.n % x.d !== 0);
    if (L === 2) return pick(r, (q) => ({ n: int(q, 100, 999), d: int(q, 3, 9), ctx: 0 }), (x) => x.n % x.d !== 0);
    if (L === 3) return pick(r, (q) => ({ n: randDigits(q, int(q, 4, 5)), d: choose(q, [3, 4, 5, 6, 7, 8, 9, 11, 12]), ctx: 0 }), (x) => String(Math.floor(x.n / x.d)).slice(1, -1).includes('0') && x.n % x.d !== 0);
    return pick(r, (q) => ({ n: int(q, 100, 2000), d: int(q, 6, 25), ctx: int(q, 1, 3) }), (x) => x.d !== 10 && x.d !== 20 && (x.n % x.d !== 0 || x.n % 7 === 0));
  },
  build(L, { n, d, ctx }) {
    const q = Math.floor(n / d), rem = n % d;
    const prompt = ctx ? LD_CTX[ctx].replace(/\{(\w)\}/g, (_, k) => m(nf({ n, d }[k]))) : `Work out ${m(`${nf(n)} \\div ${d}`)}. Give the answer as a quotient and a remainder.`;
    const st = divSteps(n, d);
    return { prompt, answer: { value: { boxes: [String(q), String(rem)] }, display: `${nf(q)}\\text{ remainder }${rem}` },
      solution: [m(`${nf(n)} \\div ${d}`), 'Divide digit by digit, carrying each remainder: ' + st.join(', '),
        `Check: ${m(`${d} \\times ${nf(q)} + ${rem} = ${nf(n)}`)}`, `Answer: ${m(`${nf(q)}\\text{ remainder }${rem}`)}`] };
  },
};

// ------------------------------------------------------------------ A1.order-ops
// Expressions are ASCII strings: integers, + - * / ^, brackets; a negative number is written "(-3)"; a leading "-" before
// a power means −(a^b). Parsed with the usual precedence: ^ (right-assoc) > unary minus > * / (left to right) > + - (left to right).
function parse(s) {
  const toks = s.match(/\d+|[-+*/^()]/g); let i = 0;
  const peek = () => toks[i], next = () => toks[i++];
  function expr() { let l = term(); while (peek() === '+' || peek() === '-') { const o = next(); l = { op: o, l, r: term() }; } return l; }
  function term() { let l = unary(); while (peek() === '*' || peek() === '/') { const o = next(); l = { op: o, l, r: unary() }; } return l; }
  function unary() { if (peek() === '-') { next(); const x = unary(); return x.num !== undefined && x.lit ? { num: -x.num, lit: true, neg: true } : { op: 'neg', x }; } return power(); }
  function power() { const b = atom(); if (peek() === '^') { next(); return { op: '^', l: b, r: unary() }; } return b; }
  function atom() { const t = next(); if (t === '(') { const e = expr(); next(); if (e.num !== undefined && e.lit) return { ...e, paren: true }; return { ...e, paren: true }; } return { num: +t, lit: true }; }
  const e = expr(); return e;
}
const PREC = { '+': 1, '-': 1, '*': 2, '/': 2, neg: 3, '^': 4 };
function ev(n) { if (n.num !== undefined) return n.num; if (n.op === 'neg') return -ev(n.x); const a = ev(n.l), b = ev(n.r);
  return n.op === '+' ? a + b : n.op === '-' ? a - b : n.op === '*' ? a * b : n.op === '/' ? a / b : a ** b; }
function tex(n, top = true) {
  if (n.num !== undefined) { const t = nf(n.num); return n.num < 0 && !top ? `(${t})` : n.paren && n.num < 0 ? `(${t})` : t; }
  let s;
  if (n.op === 'neg') s = `-${tex(n.x, false)}`;
  else if (n.op === '^') s = `${tex(n.l, false)}^{${tex(n.r, true)}}`;
  else s = `${tex(n.l, top && !n.paren)} ${OPS[n.op]} ${tex(n.r, false)}`;
  return n.paren ? `\\left(${s}\\right)` : s;
}
// one BIDMAS step: reduce the ready node (children numbers) inside the deepest brackets, highest precedence, leftmost
function step(root) {
  let best = null; let order = 0;
  (function walk(n, depth) {
    if (n.num !== undefined) return; const d2 = depth + (n.paren ? 1 : 0);
    if (n.op === 'neg') { walk(n.x, d2); } else { walk(n.l, d2); walk(n.r, d2); }
    const ready = n.op === 'neg' ? n.x.num !== undefined : n.l.num !== undefined && n.r.num !== undefined;
    if (ready) { const k = [d2, PREC[n.op], -order++]; if (!best || k[0] > best.k[0] || (k[0] === best.k[0] && (k[1] > best.k[1] || (k[1] === best.k[1] && k[2] > best.k[2])))) best = { n, k }; }
  })(root, 0);
  const n = best.n; const v = ev(n); const paren = n.paren; for (const k of Object.keys(n)) delete n[k]; n.num = v; n.paren = paren && v < 0;
}
const OO_T = {
  1: [(q) => `${int(q, 1, 20)} + ${int(q, 2, 5)} * ${int(q, 2, 10)}`, (q) => `${int(q, 2, 5)} * ${int(q, 2, 10)} - ${int(q, 1, 9)}`,
    (q) => `${int(q, 30, 60)} - ${int(q, 2, 5)} * ${int(q, 2, 5)}`, (q) => { const b = int(q, 2, 5); return `${int(q, 1, 20)} + ${b * int(q, 2, 5)} / ${b}`; }],
  2: [(q) => `(${int(q, 2, 12)} + ${int(q, 2, 12)}) * ${int(q, 2, 9)}`, (q) => `${int(q, 2, 9)} * (${int(q, 10, 20)} - ${int(q, 2, 9)})`,
    (q) => `${int(q, 2, 30)} + ${int(q, 2, 10)} * ${int(q, 2, 10)} - ${int(q, 2, 20)}`, (q) => `${int(q, 2, 10)} * ${int(q, 2, 10)} + ${int(q, 2, 10)} * ${int(q, 2, 10)}`,
    (q) => { const c = int(q, 2, 9); const s = c * int(q, 2, 9); const a = int(q, 1, s - 1); return `(${a} + ${s - a}) / ${c}`; },
    (q) => { const b = int(q, 2, 9); return `${b * int(q, 2, 9)} / ${b} + ${int(q, 2, 9)} * ${int(q, 2, 9)}`; }],
  3: [(q) => `${int(q, 2, 20)} + ${int(q, 2, 5)}^2 * ${int(q, 2, 5)}`, (q) => `(${int(q, 2, 9)} - ${int(q, 10, 20)})^2`, (q) => `${int(q, 2, 9)} - ${int(q, 3, 9)} * ${int(q, 3, 9)}`,
    (q) => `(-${int(q, 2, 9)})^2 - ${int(q, 2, 30)}`, (q) => `-${int(q, 2, 9)}^2 + ${int(q, 2, 30)}`, (q) => `${int(q, 2, 9)} * (-${int(q, 2, 9)}) + ${int(q, 2, 20)}`,
    (q) => `${int(q, 2, 4)}^3 - ${int(q, 2, 9)} * ${int(q, 2, 9)}`],
  4: [(q) => { const c = int(q, 2, 6); return `(${int(q, 1, 9)} + ${int(q, 1, 9)})^2 / ${c} - ${int(q, 2, 9)} * ${int(q, 2, 9)}`; },
    (q) => { const e = int(q, 2, 5); return `${int(q, 2, 6)} * (${int(q, 1, 9)} - ${int(q, 2, 12)})^2 + ${e * int(q, 2, 9)} / ${e}`; },
    (q) => `-${int(q, 2, 6)}^2 + (${int(q, 2, 9)} - ${int(q, 10, 20)}) * ${int(q, 2, 6)}`,
    (q) => { const b = int(q, 2, 6); return `${b * int(q, 2, 12)} / (-${b}) + ${int(q, 2, 5)}^2 * ${int(q, 2, 4)}`; },
    (q) => `(${int(q, 2, 5)}^2 - ${int(q, 2, 9)} * ${int(q, 2, 9)}) * (-${int(q, 2, 4)})`],
};
function exactInts(n) { if (n.num !== undefined) return true; if (n.op === 'neg') return exactInts(n.x);
  if (!exactInts(n.l) || !exactInts(n.r)) return false; if (n.op === '/') { const b = ev(n.r); return b !== 0 && ev(n.l) % b === 0; } return true; }
gens['A1.order-ops'] = {
  version: 1,
  inputs: '{expr: string} — ASCII integer expression: + - * / ^ and brackets; "(-3)" is a negative number; "-3^2" at the start means −(3²). Evaluate with BIDMAS; every division is exact',
  draw(L, r) {
    return pick(r, (q) => ({ expr: choose(q, OO_T[L])(q) }), (x) => { const t = parse(x.expr); const v = ev(t); return exactInts(t) && Number.isInteger(v) && (L >= 3 || v > 0) && Math.abs(v) <= 2000; });
  },
  build(L, { expr }) {
    const t = parse(expr); const v = ev(t); const lines = [];
    const start = tex(t);
    while (t.num === undefined) { step(t); lines.push(tex(t)); }
    // keep at most 4 working lines: merge from the start
    while (lines.length > 4) lines.splice(0, 2, lines[1]);
    return { prompt: `Work out ${m(start)}.`, answer: ans(v),
      solution: [m(start), ...lines.slice(0, -1).map((s) => m(`= ${s}`)), `${m(`= ${nf(v)}`)} (brackets, then powers, then × and ÷, then + and −)`, `Answer: ${m(nf(v))}`] };
  },
};

// ------------------------------------------------------------------ full problem A1.fp-crate
export const fullProblems = {
  'A1.fp-crate': {
    version: 1,
    inputs: '{boxes: int, per: int, used: int[]} → boxes × per bolts, then subtract each used amount in turn',
    draw(L, r) {
      if (L === 1) return pick(r, (q) => ({ boxes: int(q, 2, 4), per: int(q, 11, 30), used: [int(q, 10, 40)] }),
        (x) => { const t = x.boxes * x.per; return t < 100 && !multCarry(x.per, x.boxes) && t > x.used[0] && !anyBorrow(t, x.used[0]); });
      if (L === 2) return pick(r, (q) => ({ boxes: int(q, 12, 40), per: int(q, 12, 50), used: [int(q, 100, 300)] }),
        (x) => { const t = x.boxes * x.per; return t - x.used[0] > 50 && anyBorrow(t, x.used[0]); });
      if (L === 3) return pick(r, (q) => ({ boxes: int(q, 12, 99), per: int(q, 101, 250), used: [int(q, 1000, 4000)] }),
        (x) => { const t = x.boxes * x.per; return t - x.used[0] > 100 && anyBorrow(t, x.used[0]); });
      return pick(r, (q) => ({ boxes: int(q, 12, 60), per: int(q, 12, 99), used: [int(q, 100, 900), int(q, 100, 900)] }),
        (x) => x.boxes * x.per - x.used[0] - x.used[1] > 50);
    },
    build(L, { boxes, per, used }) {
      const total = boxes * per; const steps = [{ prompt: `Bolts in the crate: ${m(`${nf(boxes)} \\times ${nf(per)}`)}`, subskill: 'A1.long-mult', answer: ans(total) }];
      let left = total;
      used.forEach((u, i) => { const nx = left - u; steps.push({ prompt: `Bolts left${used.length > 1 ? ` after day ${i + 1}` : ''}: ${m(`${nf(left)} - ${nf(u)}`)}`, subskill: 'A1.subtract', answer: ans(nx) }); left = nx; });
      const prompt = used.length === 1
        ? `A crate holds ${m(nf(boxes))} boxes of ${m(nf(per))} bolts. ${m(nf(used[0]))} bolts are used. How many are left?`
        : `A crate holds ${m(nf(boxes))} boxes of ${m(nf(per))} bolts. A crew uses ${m(nf(used[0]))} bolts on Monday and ${m(nf(used[1]))} on Tuesday. How many bolts are left?`;
      return { prompt, steps, answer: ans(left), solution: [`Total: ${m(`${nf(boxes)} \\times ${nf(per)} = ${nf(total)}`)}`,
        ...used.map((u, i) => { const before = total - used.slice(0, i).reduce((a, b) => a + b, 0); return `Subtract: ${m(`${nf(before)} - ${nf(u)} = ${nf(before - u)}`)}`; }),
        `Answer: ${m(nf(left))}`] };
    },
  },
};
