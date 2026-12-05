// F56 Counting (Topic Map v5.1 F56). Contract §3. Calculator from L3. Exact BigInt counts.
import { int, choose, pick } from '../core/rng.js';
import { shuffle, ans, fin } from './A8.js';

export const fact = (n) => { let p = 1n; for (let i = 2n; i <= BigInt(n); i++) p *= i; return p; };
export const nPr = (n, r) => fact(n) / fact(n - r);
export const nCr = (n, r) => (r < 0 || r > n ? 0n : fact(n) / (fact(r) * fact(n - r)));
const S = (b) => b.toString();
const T = (b) => { const s = S(b); return s.length >= 5 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,') : s; };
const P_ = (n, r) => `{}^{${n}}P_{${r}}`;
const C_ = (n, r) => `{}^{${n}}C_{${r}}`;
const prodTex = (n, k) => Array.from({ length: k }, (_, i) => n - i).join(' \\times ');

// ------------------------------------------------------------------ F56.product-rule
const MENU = [
  { items: ['shirts', 'pairs of trousers', 'jackets'], q2: 'choose one shirt and one pair of trousers', q3: 'choose one shirt, one pair of trousers and one jacket' },
  { items: ['starters', 'main courses', 'desserts'], q2: 'choose one starter and one main course', q3: 'choose one starter, one main course and one dessert' },
  { items: ['breaker types', 'cable sizes', 'enclosure types'], q2: 'choose one breaker type and one cable size', q3: 'choose one breaker type, one cable size and one enclosure type' },
  { items: ['routes from A to B', 'routes from B to C', 'routes from C to D'], q2: 'travel from A to C through B', q3: 'travel from A to D through B and C' },
];
const gProduct = {
  version: 1,
  inputs: '{kind: "menu", m: int (row of the menu table in the spec), counts: int[2 or 3]} | {kind: "code", letters: int, digits: int} (letters A–Z then digits 0–9, repeats allowed) | {kind: "norep", k: int} (k-digit codes from 0–9, no digit repeated) | {kind: "firstnz", k: int} (k-digit whole numbers: first digit not 0) | {kind: "even"|"odd", k: int} (k-digit even / odd whole numbers, first digit not 0); norep also has pool: 10 (digits 0–9, a PIN) | 26 (letters A–Z); a missing pool means 10',
  draw(L, r) {
    const m = int(r, 0, MENU.length - 1);
    if (L === 1) return { kind: 'menu', m, counts: [int(r, 2, 6), int(r, 2, 6)] };
    if (L === 2) return int(r, 0, 2) ? { kind: 'menu', m, counts: [int(r, 2, 9), int(r, 2, 9), int(r, 2, 9)] } : { kind: 'code', letters: 0, digits: int(r, 2, 5) };
    if (L === 3) return int(r, 0, 1) ? pick(r, () => ({ kind: 'code', letters: int(r, 1, 3), digits: int(r, 1, 4) }), (u) => u.letters + u.digits >= 3)
      : { kind: 'menu', m, counts: [int(r, 5, 15), int(r, 5, 15), int(r, 5, 15)] };
    const kind = choose(r, ['norep', 'norep', 'firstnz', 'even', 'odd']);
    return kind === 'norep' ? { kind, k: int(r, 3, 5), pool: choose(r, [10, 26]) } : { kind, k: int(r, 3, 6) };
  },
  build(L, x) {
    let prompt, factors, why;
    if (x.kind === 'menu') {
      const row = MENU[x.m]; const n = x.counts.length;
      const list = x.counts.map((c, k) => `\\(${c}\\) ${row.items[k]}`);
      prompt = `There are ${n === 2 ? list.join(' and ') : `${list[0]}, ${list[1]} and ${list[2]}`}. How many different ways are there to ${n === 2 ? row.q2 : row.q3}?`;
      factors = x.counts; why = 'Each choice can go with every other choice, so multiply';
    } else if (x.kind === 'code') {
      const desc = x.letters ? `\\(${x.letters}\\) letter${x.letters > 1 ? 's' : ''} (A–Z) followed by \\(${x.digits}\\) digit${x.digits > 1 ? 's' : ''} (0–9)` : `\\(${x.digits}\\) digits (0–9)`;
      prompt = `A code is ${desc}. Letters and digits may repeat. How many different codes are possible?`;
      factors = [...Array(x.letters).fill(26), ...Array(x.digits).fill(10)]; why = 'Each place is chosen independently: 26 choices for a letter, 10 for a digit';
    } else if (x.kind === 'norep') {
      prompt = x.pool === 26 ? `A code is \\(${x.k}\\) letters (A–Z), and no letter may be used twice. How many codes are possible?`
        : `A \\(${x.k}\\)-digit PIN uses the digits 0–9, and no digit may be used twice. How many PINs are possible?`;
      factors = Array.from({ length: x.k }, (_, i) => x.pool - i); why = 'Each item used leaves one fewer choice for the next place';
    } else if (x.kind === 'firstnz') {
      prompt = `How many \\(${x.k}\\)-digit whole numbers are there? (The first digit cannot be 0.)`;
      factors = [9, ...Array(x.k - 1).fill(10)]; why = 'The first place has 9 choices (1–9); every other place has 10';
    } else if (x.kind === 'odd') {
      prompt = `How many \\(${x.k}\\)-digit odd whole numbers are there? (The first digit cannot be 0.)`;
      factors = [9, ...Array(x.k - 2).fill(10), 5]; why = 'First place 9 choices (1–9), last place 5 choices (1, 3, 5, 7, 9), the rest 10';
    } else {
      prompt = `How many \\(${x.k}\\)-digit even whole numbers are there? (The first digit cannot be 0.)`;
      factors = [9, ...Array(x.k - 2).fill(10), 5]; why = 'First place 9 choices (1–9), last place 5 choices (0, 2, 4, 6, 8), the rest 10';
    }
    const v = factors.reduce((a, b) => a * BigInt(b), 1n);
    return { prompt, answer: ans(S(v), T(v)), solution: fin([why, `\\(${factors.join(' \\times ')} = ${T(v)}\\)`], T(v)) };
  },
};

// ------------------------------------------------------------------ F56.factorial
const gFactorial = {
  version: 1,
  inputs: '{kind: "fact", n: int} (n!) | {kind: "ratio", n: int, m: int} (n! ÷ m!, m < n) | {kind: "ratio2", n: int, a: int, b: int} (n! ÷ (a! × b!), a + b = n)',
  draw(L, r) {
    if (L === 1) return { kind: 'fact', n: int(r, 0, 6) };
    if (L === 2) return int(r, 0, 2) === 0 ? { kind: 'fact', n: int(r, 7, 8) } : (() => { const n = int(r, 4, 12); return { kind: 'ratio', n, m: n - int(r, 1, 3) }; })();
    if (L === 3) return int(r, 0, 2) === 0 ? { kind: 'fact', n: int(r, 9, 12) } : (() => { const n = int(r, 10, 20); return { kind: 'ratio', n, m: n - int(r, 2, 4) }; })();
    return int(r, 0, 1) ? (() => { const n = int(r, 6, 14); const a = int(r, 2, Math.min(4, n - 2)); return { kind: 'ratio2', n, a, b: n - a }; })()
      : (() => { const n = int(r, 15, 25); return { kind: 'ratio', n, m: n - int(r, 2, 3) }; })();
  },
  build(L, x) {
    if (x.kind === 'fact') {
      const v = fact(x.n);
      return { prompt: `Work out \\(${x.n}!\\)`, answer: ans(S(v), T(v)),
        solution: fin(x.n <= 1 ? [`By definition \\(0! = 1\\) and \\(1! = 1\\)`] : [`\\(${x.n}! = ${prodTex(x.n, x.n)}\\)`, `\\(= ${T(v)}\\)`], T(v)) };
    }
    if (x.kind === 'ratio') {
      const v = fact(x.n) / fact(x.m); const k = x.n - x.m;
      return { prompt: `Work out \\(\\dfrac{${x.n}!}{${x.m}!}\\)`, answer: ans(S(v), T(v)),
        solution: fin(k === 1 ? [`\\(${x.n}! = ${x.n} \\times ${x.m}!\\), so the \\(${x.m}!\\) cancels and leaves \\(${x.n}\\)`]
          : [`\\(${x.n}! = ${prodTex(x.n, k)} \\times ${x.m}!\\), so the \\(${x.m}!\\) cancels`, `\\(${prodTex(x.n, k)} = ${T(v)}\\)`], T(v)) };
    }
    const v = fact(x.n) / (fact(x.a) * fact(x.b));
    return { prompt: `Work out \\(\\dfrac{${x.n}!}{${x.a}! \\times ${x.b}!}\\)`, answer: ans(S(v), T(v)),
      solution: fin([`Cancel \\(${x.b}!\\): \\(\\dfrac{${x.n}!}{${x.b}!} = ${prodTex(x.n, x.a)} = ${T(nPr(x.n, x.a))}\\)`, `Divide by \\(${x.a}! = ${fact(x.a)}\\): \\(${T(nPr(x.n, x.a))} \\div ${fact(x.a)} = ${T(v)}\\)`], T(v)) };
  },
};

// ------------------------------------------------------------------ F56.permutations
const andList = (a) => (a.length === 1 ? a[0] : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const ORD = ['1st', '2nd', '3rd', '4th', '5th'];
const JOBS = ['a chair', 'a secretary', 'a treasurer', 'a safety officer', 'a press officer'];
const PCTX = [
  (n, r) => `\\(${n}\\) runners are in a race. In how many different ways can the ${andList(ORD.slice(0, r))} places be filled?`,
  (n, r) => `A club of \\(${n}\\) members chooses ${andList(JOBS.slice(0, r))} (different people). In how many ways can the ${r} jobs be given out?`,
  (n, r) => `In how many ways can \\(${r}\\) of \\(${n}\\) different books be placed in a row on a shelf?`,
  (n, r) => `A technician must test \\(${r}\\) of \\(${n}\\) different circuits, one after another. How many different test orders are possible?`,
];
const gPerm = {
  version: 1,
  inputs: '{kind: "arrange", n: int} (n different items in a row: n!) | {kind: "npr", n: int, r: int, ctx: int|null} (nPr; ctx = context row in the spec or null for the bare nPr) | {kind: "together", n: int} (n people in a row, two must sit together: 2 × (n−1)!) | {kind: "apart", n: int} (two must not sit together: n! − 2 × (n−1)!) | {kind: "first", n: int, r: int} (r of n in order, one named item must be first: (n−1)P(r−1))',
  draw(L, r) {
    if (L === 1) return int(r, 0, 1) ? { kind: 'arrange', n: int(r, 3, 5) } : { kind: 'npr', n: int(r, 4, 6), r: int(r, 2, 3), ctx: int(r, 0, PCTX.length - 1) };
    if (L === 2) { const n = int(r, 5, 10); return { kind: 'npr', n, r: int(r, 2, Math.min(4, n - 1)), ctx: int(r, 0, 2) === 0 ? null : int(r, 0, PCTX.length - 1) }; }
    if (L === 3) { const n = int(r, 10, 20); return int(r, 0, 3) === 0 ? { kind: 'arrange', n: int(r, 6, 10) } : { kind: 'npr', n, r: int(r, 3, 5), ctx: int(r, 0, 2) === 0 ? null : int(r, 0, PCTX.length - 1) }; }
    const kind = choose(r, ['together', 'apart', 'first']);
    return kind === 'first' ? { kind, n: int(r, 6, 15), r: int(r, 3, 5) } : { kind, n: int(r, 4, 10) };
  },
  build(L, x) {
    let prompt, v, lines;
    if (x.kind === 'arrange') {
      v = fact(x.n); prompt = `In how many different orders can \\(${x.n}\\) different parcels be placed in a row?`;
      lines = [`${x.n} choices for the first place, ${x.n - 1} for the next, and so on: \\(${x.n}!\\)`, `\\(${prodTex(x.n, x.n)} = ${T(v)}\\)`];
    } else if (x.kind === 'npr') {
      v = nPr(x.n, x.r); prompt = x.ctx === null ? `Work out \\(${P_(x.n, x.r)}\\).` : PCTX[x.ctx](x.n, x.r);
      lines = [`Order matters, so use \\(${P_(x.n, x.r)} = \\dfrac{${x.n}!}{${x.n - x.r}!}\\)`, `\\(${prodTex(x.n, x.r)} = ${T(v)}\\)`];
    } else if (x.kind === 'together') {
      v = 2n * fact(x.n - 1); prompt = `\\(${x.n}\\) people sit in a row. Two of them, Ali and Bea, must sit next to each other. How many different seating orders are possible?`;
      lines = [`Glue Ali and Bea into one block: now arrange \\(${x.n - 1}\\) items, \\(${x.n - 1}! = ${T(fact(x.n - 1))}\\)`, `The pair can sit as AB or BA, so multiply by 2: \\(2 \\times ${T(fact(x.n - 1))} = ${T(v)}\\)`];
    } else if (x.kind === 'apart') {
      v = fact(x.n) - 2n * fact(x.n - 1); prompt = `\\(${x.n}\\) people sit in a row. Two of them, Ali and Bea, must NOT sit next to each other. How many different seating orders are possible?`;
      lines = [`All orders: \\(${x.n}! = ${T(fact(x.n))}\\)`, `Orders with the pair together: \\(2 \\times ${x.n - 1}! = ${T(2n * fact(x.n - 1))}\\)`, `Subtract: \\(${T(fact(x.n))} - ${T(2n * fact(x.n - 1))} = ${T(v)}\\)`];
    } else {
      v = nPr(x.n - 1, x.r - 1); prompt = `A team of \\(${x.n}\\) engineers sends \\(${x.r}\\) of them, in order, to check \\(${x.r}\\) substations. Sara must check the first one. How many different orders are possible?`;
      lines = [`Sara is fixed in the first place, leaving \\(${x.r - 1}\\) places for the other \\(${x.n - 1}\\) people`, `\\(${P_(x.n - 1, x.r - 1)} = ${prodTex(x.n - 1, x.r - 1)} = ${T(v)}\\)`];
    }
    return { prompt, answer: ans(S(v), T(v)), solution: fin(lines, T(v)) };
  },
};

// ------------------------------------------------------------------ F56.combinations
const CCTX = [
  (n, r) => `A committee of \\(${r}\\) is chosen from \\(${n}\\) people. How many different committees are possible?`,
  (n, r) => `A student chooses \\(${r}\\) of \\(${n}\\) optional modules. How many different choices are there?`,
  (n, r) => `A quality inspector picks \\(${r}\\) of \\(${n}\\) cables to test. How many different selections are there?`,
  (n, r) => `A pizza has \\(${r}\\) different toppings chosen from \\(${n}\\). How many different pizzas are possible?`,
];
const gComb = {
  version: 1,
  inputs: '{kind: "ncr", n: int, r: int, ctx: int|null} (nCr; ctx = context row in the spec or null for the bare nCr) | {kind: "include", n, r} (committee of r from n must include one named person: (n−1)C(r−1)) | {kind: "exclude", n, r} (must not include one named person: (n−1)Cr) | {kind: "notboth", n, r} (must not include both of two named people: nCr − (n−2)C(r−2)) | {kind: "atleast", n: int, w: int, r: int} (n people of whom w are women; at least one woman: nCr − (n−w)Cr)',
  draw(L, r) {
    if (L === 1) { const n = int(r, 4, 6); return { kind: 'ncr', n, r: int(r, 2, Math.min(3, n - 1)), ctx: int(r, 0, CCTX.length - 1) }; }
    if (L === 2) { const n = int(r, 6, 10); return { kind: 'ncr', n, r: int(r, 2, 4), ctx: int(r, 0, 2) === 0 ? null : int(r, 0, CCTX.length - 1) }; }
    if (L === 3) { const n = int(r, 10, 25); return { kind: 'ncr', n, r: int(r, 3, 6), ctx: int(r, 0, 2) === 0 ? null : int(r, 0, CCTX.length - 1) }; }
    const kind = choose(r, ['include', 'exclude', 'notboth', 'atleast']); const n = int(r, 7, 14); const rr = int(r, 3, 5);
    return kind === 'atleast' ? { kind, n, w: int(r, 2, n - rr), r: rr } : { kind, n, r: rr };
  },
  build(L, x) {
    let prompt, v, lines;
    if (x.kind === 'ncr') {
      v = nCr(x.n, x.r); prompt = x.ctx === null ? `Work out \\(${C_(x.n, x.r)}\\).` : CCTX[x.ctx](x.n, x.r);
      lines = [`Order does not matter, so use \\(${C_(x.n, x.r)} = \\dfrac{${x.n}!}{${x.r}! \\times ${x.n - x.r}!}\\)`, `\\(\\dfrac{${prodTex(x.n, x.r)}}{${prodTex(x.r, x.r)}} = \\dfrac{${T(nPr(x.n, x.r))}}{${fact(x.r)}} = ${T(v)}\\)`];
    } else if (x.kind === 'include') {
      v = nCr(x.n - 1, x.r - 1); prompt = `A committee of \\(${x.r}\\) is chosen from \\(${x.n}\\) people, and Omar must be on it. How many different committees are possible?`;
      lines = [`Omar takes one place, so choose the other \\(${x.r - 1}\\) from the other \\(${x.n - 1}\\) people`, `\\(${C_(x.n - 1, x.r - 1)} = ${T(v)}\\)`];
    } else if (x.kind === 'exclude') {
      v = nCr(x.n - 1, x.r); prompt = `A committee of \\(${x.r}\\) is chosen from \\(${x.n}\\) people, but Omar cannot be on it. How many different committees are possible?`;
      lines = [`Leave Omar out and choose all \\(${x.r}\\) from the other \\(${x.n - 1}\\) people`, `\\(${C_(x.n - 1, x.r)} = ${T(v)}\\)`];
    } else if (x.kind === 'notboth') {
      v = nCr(x.n, x.r) - nCr(x.n - 2, x.r - 2); prompt = `A committee of \\(${x.r}\\) is chosen from \\(${x.n}\\) people. Omar and Huda refuse to serve together. How many different committees are possible?`;
      lines = [`All committees: \\(${C_(x.n, x.r)} = ${T(nCr(x.n, x.r))}\\)`, `Committees with both of them: choose the other \\(${x.r - 2}\\) from \\(${x.n - 2}\\): \\(${C_(x.n - 2, x.r - 2)} = ${T(nCr(x.n - 2, x.r - 2))}\\)`, `Subtract: \\(${T(nCr(x.n, x.r))} - ${T(nCr(x.n - 2, x.r - 2))} = ${T(v)}\\)`];
    } else {
      v = nCr(x.n, x.r) - nCr(x.n - x.w, x.r); prompt = `A group of \\(${x.n}\\) people has \\(${x.w}\\) women and \\(${x.n - x.w}\\) men. A team of \\(${x.r}\\) is chosen. How many teams include at least one woman?`;
      lines = [`All teams: \\(${C_(x.n, x.r)} = ${T(nCr(x.n, x.r))}\\)`, `Teams with no women (all men): \\(${C_(x.n - x.w, x.r)} = ${T(nCr(x.n - x.w, x.r))}\\)`, `Subtract: \\(${T(nCr(x.n, x.r))} - ${T(nCr(x.n - x.w, x.r))} = ${T(v)}\\)`];
    }
    return { prompt, answer: ans(S(v), T(v)), solution: fin(lines, T(v)) };
  },
};

// ------------------------------------------------------------------ F56.repeats
const WORDS = {
  1: ['BOOK', 'DOOR', 'BALL', 'TOOL', 'SEEN', 'TEST', 'NOON', 'ADD', 'SEE', 'TOO'],
  2: ['LETTER', 'APPLE', 'COFFEE', 'LEVEL', 'BANANA', 'PEPPER', 'TOMATO', 'CIRCLE', 'SUMMER', 'BUBBLE', 'RADAR', 'CANNON'],
  3: ['STATISTICS', 'MISSISSIPPI', 'ENGINEERING', 'PARALLEL', 'CALCULUS', 'ELECTRICAL', 'RESISTOR', 'CAPACITOR', 'TRANSISTOR', 'VOLTMETER', 'ACCELERATE', 'POSSESSION'],
};
const counts = (w) => { const c = {}; for (const ch of w) c[ch] = (c[ch] || 0) + 1; return c; };
const multinom = (w) => Object.values(counts(w)).reduce((a, k) => a / fact(k), fact(w.length));
const repTex = (w) => Object.entries(counts(w)).filter(([, k]) => k > 1).map(([ch, k]) => `${k}!`);
const gRepeats = {
  version: 1,
  inputs: '{kind: "all", w: string (a word, or tiles written as their letters/digits), tiles: bool (true: shown as separate cards, e.g. "A, A, B, C")} (n! ÷ product of (count!) for each repeated item) | {kind: "start", w: string, ch: string} (arrangements of the word that begin with ch) | {kind: "together", w: string, ch: string} (ch occurs exactly twice; arrangements with the two ch next to each other)',
  draw(L, r) {
    if (L <= 3 && int(r, 0, 2) === 0) {
      const len = [4, 6, 7][L - 1];
      const pool = int(r, 0, 1) ? 'ABCDE' : '12345';
      return pick(r, () => ({ kind: 'all', w: Array.from({ length: len }, () => pool[int(r, 0, L === 1 ? 2 : 3)]).sort().join(''), tiles: true }),
        (u) => Object.values(counts(u.w)).some((k) => k > 1) && Object.keys(counts(u.w)).length > 1);
    }
    if (L <= 3) return { kind: 'all', w: choose(r, WORDS[L]), tiles: false };
    const w = choose(r, [...WORDS[2], ...WORDS[3]]); const c = counts(w);
    const pairs = Object.keys(c).filter((ch) => c[ch] === 2);
    if (pairs.length && int(r, 0, 1)) return { kind: 'together', w, ch: choose(r, pairs) };
    return { kind: 'start', w, ch: choose(r, Object.keys(c)) };
  },
  build(L, x) {
    const n = x.w.length; const shown = x.tiles ? x.w.split('').join(', ') : x.w;
    let v, prompt, lines;
    if (x.kind === 'all') {
      v = multinom(x.w); const rs = repTex(x.w);
      prompt = x.tiles ? `How many different arrangements of the ${n} cards ${shown} are there, in a row?` : `How many different arrangements are there of the letters of the word ${shown}?`;
      lines = [`There are ${n} items, so \\(${n}!\\) orders if they were all different`, `Repeated items: ${Object.entries(counts(x.w)).filter(([, k]) => k > 1).map(([ch, k]) => `${ch} × ${k}`).join(', ')}; divide by \\(${rs.join(' \\times ')}\\)`,
        `\\(\\dfrac{${n}!}{${rs.join(' \\times ')}} = ${T(v)}\\)`];
    } else if (x.kind === 'start') {
      const rest = x.w.replace(x.ch, ''); v = multinom(rest); const rs = repTex(rest);
      prompt = `How many arrangements of the letters of ${x.w} begin with ${x.ch}?`;
      lines = [`Put one ${x.ch} first, then arrange the other ${rest.length} letters: ${rest.split('').sort().join('')}`, rs.length ? `\\(\\dfrac{${rest.length}!}{${rs.join(' \\times ')}} = ${T(v)}\\)` : `\\(${rest.length}! = ${T(v)}\\)`];
    } else {
      const rest = x.w.replace(x.ch, '').replace(x.ch, ''); const items = rest + '#'; v = multinom(items); const rs = repTex(items);
      prompt = `How many arrangements of the letters of ${x.w} have the two ${x.ch}s next to each other?`;
      lines = [`Treat ${x.ch}${x.ch} as one block: arrange the block and the other ${rest.length} letters, \\(${items.length}\\) items`, rs.length ? `\\(\\dfrac{${items.length}!}{${rs.join(' \\times ')}} = ${T(v)}\\)` : `\\(${items.length}! = ${T(v)}\\)`];
    }
    return { prompt, answer: ans(S(v), T(v)), solution: fin(lines, T(v)) };
  },
};

export const gens = { 'F56.product-rule': gProduct, 'F56.factorial': gFactorial, 'F56.permutations': gPerm, 'F56.combinations': gComb, 'F56.repeats': gRepeats };

// ------------------------------------------------------------------ F56.fp-team
const GROUPS = [['engineers', 'technicians'], ['women', 'men'], ['electricians', 'fitters'], ['Year 12 students', 'Year 13 students']];
const ONE = { engineers: 'engineer', women: 'woman', electricians: 'electrician', 'Year 12 students': 'Year 12 student' };
const fpTeam = {
  version: 1,
  inputs: '{g: int (row of the group names in the spec), n1: int, n2: int, k: int (team size), j: int (exactly j from the first group, k − j from the second)}',
  draw(L, r) {
    const [lo, hi, klo, khi] = [[3, 5, 2, 3], [4, 7, 3, 4], [6, 12, 3, 5], [5, 12, 3, 6]][L - 1];
    return pick(r, () => { const k = int(r, klo, khi); return { g: L === 4 ? int(r, 1, GROUPS.length - 1) : 0, n1: int(r, lo, hi), n2: int(r, lo, hi), k, j: int(r, 1, k - 1) }; },
      (u) => u.j <= u.n1 && u.k - u.j <= u.n2 && u.j < u.n1 && u.k - u.j < u.n2);
  },
  build(L, x) {
    const [A, B] = GROUPS[x.g]; const c1 = nCr(x.n1, x.j), c2 = nCr(x.n2, x.k - x.j), v = c1 * c2;
    const prompt = `A team of \\(${x.k}\\) is chosen from \\(${x.n1}\\) ${A} and \\(${x.n2}\\) ${B}. How many different teams have exactly \\(${x.j}\\) ${x.j === 1 ? ONE[A] : A}?`;
    const steps = [
      { prompt: `How many ways are there to choose \\(${x.j}\\) of the \\(${x.n1}\\) ${A}? (\\(${C_(x.n1, x.j)}\\))`, subskill: 'F56.combinations', answer: ans(S(c1), T(c1)) },
      { prompt: `How many ways are there to choose \\(${x.k - x.j}\\) of the \\(${x.n2}\\) ${B}? (\\(${C_(x.n2, x.k - x.j)}\\))`, subskill: 'F56.combinations', answer: ans(S(c2), T(c2)) },
      { prompt: `Each choice of ${A} goes with each choice of ${B}. How many teams is that?`, subskill: 'F56.product-rule', answer: ans(S(v), T(v)) },
    ];
    return { prompt, steps, answer: ans(S(v), T(v)),
      solution: [`Choose the ${A}: \\(${C_(x.n1, x.j)} = ${T(c1)}\\)`, `Choose the ${B}: \\(${C_(x.n2, x.k - x.j)} = ${T(c2)}\\)`, `Multiply: \\(${T(c1)} \\times ${T(c2)} = ${T(v)}\\)`, `Answer: \\(${T(v)}\\)`] };
  },
};
export const fullProblems = { 'F56.fp-team': fpTeam };
