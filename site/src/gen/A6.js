// A6 Ratio, proportion and rates — generators (Topic Map v5.1 §A6). Calculator from L3.
// L1 whole-number ratios, two parts → L2 three parts, unit changes → L3 fractions and decimals, inverse → L4 stories, powers.
import { int, choose, pick } from '../core/rng.js';
import { F, gcd, key, texQ, exactKey } from '../core/num.js';
import { Q, isTerm, dstr, rhu, rsf, dn, dpOf, tx, nt, pt, approx, showQ } from './A4.js';

const NAMES = ['Amir', 'Bea', 'Chen', 'Dana', 'Ella', 'Farah', 'Gus', 'Hana', 'Ivan', 'Jo'];
const names = (q, n) => { const xs = []; while (xs.length < n) { const x = choose(q, NAMES); if (!xs.includes(x)) xs.push(x); } return xs; };
const coprimeSet = (xs) => xs.reduce((g, x) => gcd(g, x), 0) === 1;
const ratioTex = (xs) => xs.map((x) => (String(x).includes('/') ? texQ(Q(x)) : nt(x))).join(' : ');
const dpN = (n) => `${n} decimal place${n > 1 ? 's' : ''}`;
const sumQ = (xs) => xs.reduce((a, x) => a.add(Q(x)), F(0));

// ------------------------------------------------------------------ A6.simplify-ratio
// unit -> size in its base (cm-length, g, min, mL, p); pairs share a base
const UNITS = { mm: ['len', 1], cm: ['len', 10], m: ['len', 1000], km: ['len', 1000000], g: ['mass', 1], kg: ['mass', 1000], min: ['time', 1], h: ['time', 60], mL: ['vol', 1], L: ['vol', 1000], p: ['money', 1], '£': ['money', 100] };
const PAIRS = [['cm', 'm'], ['g', 'kg'], ['min', 'h'], ['mm', 'cm'], ['mL', 'L'], ['p', '£'], ['m', 'km']];
const numT = (v) => (String(v).includes('/') ? texQ(Q(v)) : nt(v));
const qty = (v, u) => (u === null ? numT(v) : u === '£' ? `\\pounds${Q(v).d === 1n ? nt(v) : rhu(Q(v), 2)}` : u === 'p' ? `${nt(v)}\\text{p}` : `${numT(v)}\\text{ ${u}}`);
const gSimplify = {
  version: 1,
  inputs: '{a: string, b: string (whole, decimal or fraction "p/q"), unitA: string|null, unitB: string|null (units from: mm, cm, m, km, g, kg, min, h, mL, L, p, £; 1 cm = 10 mm, 1 m = 100 cm, 1 km = 1000 m, 1 kg = 1000 g, 1 h = 60 min, 1 L = 1000 mL, £1 = 100p), context: int|null (display only)}; answer a : b in the smaller unit, as whole numbers with no common factor',
  draw(L, r) {
    if (L === 1) return pick(r, (q) => { const g = int(q, 2, 12), x = int(q, 1, 10), y = int(q, 1, 10); return { a: String(g * x), b: String(g * y), unitA: null, unitB: null, context: null }; }, (v) => v.a !== v.b);
    if (L === 2 || L === 4) {
      return pick(r, (q) => {
        const [sm, bg] = choose(q, PAIRS); const fct = UNITS[bg][1] / UNITS[sm][1];
        const big = L === 2 ? String(int(q, 1, 5)) : dn(int(q, 11, 49), 1);
        const small = String(choose(q, [int(q, 1, 9) * Math.max(1, fct / 20), int(q, 2, 99) * 5]));
        const swap = int(q, 0, 1) === 1;
        return swap ? { a: big, b: small, unitA: bg, unitB: sm, context: L === 4 ? int(q, 0, 2) : null } : { a: small, b: big, unitA: sm, unitB: bg, context: L === 4 ? int(q, 0, 2) : null };
      }, (v) => { const A = Q(v.a).mul(UNITS[v.unitA][1]), B = Q(v.b).mul(UNITS[v.unitB][1]); return !A.equals(B) && A.d === 1n && B.d === 1n && gcd(Number(A.n), Number(B.n)) > 1; });
    }
    return pick(r, (q) => {
      if (int(q, 0, 1)) { const k = choose(q, [2, 4, 10]); const x = int(q, 1, 12), y = int(q, 1, 12); const g = int(q, 1, 5); return { a: dstr(F(x * g, k)), b: dstr(F(y * g, k)), unitA: null, unitB: null, context: null }; }
      const [d1, d2] = [int(q, 2, 9), int(q, 2, 9)]; return { a: key(F(int(q, 1, d1 * 2), d1)), b: key(F(int(q, 1, d2 * 2), d2)), unitA: null, unitB: null, context: null };
    }, (v) => !Q(v.a).equals(Q(v.b)) && (v.a.includes('.') || v.b.includes('.') || v.a.includes('/') || v.b.includes('/')));
  },
  build(L, inp) {
    const sz = (u) => (u === null ? 1 : UNITS[u][1]); const base = Math.min(sz(inp.unitA), sz(inp.unitB));
    const A = Q(inp.a).mul(sz(inp.unitA)).div(base), B = Q(inp.b).mul(sz(inp.unitB)).div(base); const rr = A.div(B);
    const x = String(rr.n), y = String(rr.d); const smallU = inp.unitA === null ? null : (sz(inp.unitA) <= sz(inp.unitB) ? inp.unitA : inp.unitB);
    const shown = `${qty(inp.a, inp.unitA)} : ${qty(inp.b, inp.unitB)}`;
    const CTX = { len: 'Two lengths of cable are {a} and {b}.', mass: 'A mix uses {a} of cement to {b} of sand.', time: 'One job takes {a} and another takes {b}.', vol: 'A drink uses {a} of squash to {b} of water.', money: 'Amir has {a} and Bea has {b}.' };
    const sol = [];
    if (inp.unitA !== null && inp.unitA !== inp.unitB) sol.push(`Change to the same unit (${smallU}): ${tx(`${nt(dstr(A))} : ${nt(dstr(B))}`)}`);
    const m = Number((A.d * B.d) / BigInt(gcd(Number(A.d), Number(B.d)))); const Ai = A.mul(m), Bi = B.mul(m);
    if (m > 1) sol.push(`Multiply both by ${m} to clear the ${String(inp.a + inp.b).includes('/') ? 'fractions' : 'decimals'}: ${tx(`${nt(dstr(Ai))} : ${nt(dstr(Bi))}`)}`);
    const h = dstr(Ai.div(Number(rr.n)));
    sol.push(h === '1' ? `${tx(`${x} : ${y}`)} has no common factor, so it is already simplest.` : `The highest common factor of ${pt(dstr(Ai))} and ${pt(dstr(Bi))} is ${h}; divide both by ${h}: ${tx(`${x} : ${y}`)}`, `Answer: ${tx(`${x} : ${y}`)}`);
    let prompt = `Simplify the ratio ${tx(shown)}.`;
    if (inp.context !== null && inp.context !== undefined) prompt = CTX[UNITS[inp.unitA][0]].replace('{a}', tx(qty(inp.a, inp.unitA))).replace('{b}', tx(qty(inp.b, inp.unitB))) + ' Write the ratio of the first to the second in its simplest form.';
    return { prompt, answer: { value: { boxes: [x, y] }, display: `${x} : ${y}` }, solution: sol };
  },
};

// ------------------------------------------------------------------ A6.ratio-fraction
const RF_CTX = [['juice', 'water', 'syrup'], ['copper', 'zinc', 'tin'], ['cement', 'sand', 'gravel'], ['red', 'white', 'blue']];
const gRatioFrac = {
  version: 1,
  inputs: '{ratio: string[] (2 or 3 parts; whole numbers or decimals), ask: int (0-based index of the part asked about), labels: string[]|null (display only)}; answer ratio[ask] ÷ sum(ratio)',
  draw(L, r) {
    return pick(r, (q) => {
      const n = L === 1 ? 2 : L === 2 ? 3 : int(q, 2, 3); let ratio = Array.from({ length: n }, () => int(q, 1, 9));
      if (L === 3) { if (int(q, 0, 1)) { const k = int(q, 2, 5); ratio = ratio.map((x) => String(x * k)); } else ratio = ratio.map((x) => dn(x * int(q, 1, 3), 1)); }
      else ratio = ratio.map(String);
      const c = L === 4 ? int(q, 0, RF_CTX.length - 1) : null;
      return { ratio, ask: int(q, 0, n - 1), labels: c === null ? null : RF_CTX[c].slice(0, n) };
    }, (x) => new Set(x.ratio).size > 1 && (L === 3 || coprimeSet(x.ratio.map(Number))) && (L !== 3 || x.ratio.some((v) => v.includes('.')) || !coprimeSet(x.ratio.map(Number))));
  },
  build(L, inp) {
    const tot = sumQ(inp.ratio); const v = Q(inp.ratio[inp.ask]).div(tot);
    const which = inp.labels ? inp.labels[inp.ask] : ['first', 'second', 'third'][inp.ask];
    const prompt = inp.labels ? `A mixture is made from ${inp.labels.slice(0, -1).join(', ')} and ${inp.labels[inp.labels.length - 1]} in the ratio ${tx(ratioTex(inp.ratio))}. What fraction of the mixture is ${which}? Give it in its simplest form.`
      : `Two or more amounts are in the ratio ${tx(ratioTex(inp.ratio))}. What fraction of the whole is the ${which} part? Give it in its simplest form.`;
    return {
      prompt: inp.labels ? prompt : prompt.replace('Two or more amounts are', `${inp.ratio.length === 2 ? 'Two' : 'Three'} amounts are`),
      answer: { value: key(v), display: texQ(v) },
      solution: [`Total parts: ${tx(`${inp.ratio.map(nt).join(' + ')} = ${nt(dstr(tot))}`)}`,
        `The ${which} part is ${tx(nt(inp.ratio[inp.ask]))} of them: ${tx(`\\frac{${nt(inp.ratio[inp.ask])}}{${nt(dstr(tot))}}${`${inp.ratio[inp.ask]}/${dstr(tot)}` === key(v) ? '' : ` = ${texQ(v)}`}`)}`, `Answer: ${tx(texQ(v))}`],
    };
  },
};

// ------------------------------------------------------------------ A6.share
const SH_CTX = ['£{a} is shared between {names} in the ratio {r}.', '{names} share £{a} in the ratio {r}.', 'A bonus of £{a} is split between {names} in the ratio {r}.'];
const listNames = (ns) => (ns.length === 2 ? `${ns[0]} and ${ns[1]}` : `${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]}`);
const gShare = {
  version: 1,
  inputs: '{given: "total"|"part"|"difference", amount: string (£), ratio: string[] (whole numbers or decimals), names: string[] (same length, display only), index: int|null (given "part": the person whose share is amount), index2: int|null (given "difference": share[index] − share[index2] = amount)}; answer every share in the order of names',
  draw(L, r) {
    return pick(r, (q) => {
      const n = L === 1 ? 2 : L === 2 ? 3 : int(q, 2, 3); let ratio = Array.from({ length: n }, () => int(q, 1, 9)); const ns = names(q, n);
      if (L === 3 && int(q, 0, 2) === 0) ratio = ratio.map((x) => dn(x * 5, 1)); else ratio = ratio.map(String);
      const tot = sumQ(ratio); let unit;
      if (L <= 2) unit = F(int(q, 1, 25) * (L === 2 ? int(q, 1, 4) : 1)); else unit = F(int(q, 101, 4999), 100);
      if (L < 4) return { given: 'total', amount: dstr(tot.mul(unit)), ratio, names: ns, index: null, index2: null };
      const g = choose(q, ['total', 'part', 'difference']); const i = int(q, 0, n - 1); let j = int(q, 0, n - 1);
      if (g === 'part') return { given: g, amount: dstr(Q(ratio[i]).mul(unit)), ratio, names: ns, index: i, index2: null };
      if (g === 'difference') { if (Q(ratio[i]).compare(Q(ratio[j])) <= 0) j = -1; return { given: g, amount: j < 0 ? '0' : dstr(Q(ratio[i]).sub(Q(ratio[j])).mul(unit)), ratio, names: ns, index: i, index2: j }; }
      return { given: g, amount: dstr(tot.mul(unit)), ratio, names: ns, index: null, index2: null };
    }, (x) => new Set(x.ratio).size > 1 && Q(x.amount).compare(0) > 0 && (x.ratio.some((v) => v.includes('.')) || coprimeSet(x.ratio.map(Number))) && dpOf(x.amount) <= 2
      && x.ratio.every((v) => { const t = x.given === 'total' ? Q(x.amount).div(sumQ(x.ratio)) : x.given === 'part' ? Q(x.amount).div(Q(x.ratio[x.index])) : Q(x.amount).div(Q(x.ratio[x.index]).sub(Q(x.ratio[x.index2]))); return dpOf(dstr(Q(v).mul(t))) <= 2; }));
  },
  build(L, inp) {
    const tot = sumQ(inp.ratio); let unit; const nm = inp.names; const a$ = (s) => (Q(s).d === 1n ? pt(s) : rhu(Q(s), 2));
    let prompt, first;
    if (inp.given === 'total') { unit = Q(inp.amount).div(tot); prompt = SH_CTX[(nm[0].length + nm.length) % 3].replace('{a}', a$(inp.amount)).replace('{names}', listNames(nm)).replace('{r}', tx(ratioTex(inp.ratio)));
      first = `Total parts: ${tx(`${inp.ratio.map(nt).join(' + ')} = ${nt(dstr(tot))}`)}; one part is ${tx(`${nt(inp.amount)} \\div ${nt(dstr(tot))} = ${nt(dstr(unit))}`)}`; }
    else if (inp.given === 'part') { unit = Q(inp.amount).div(Q(inp.ratio[inp.index])); prompt = `${listNames(nm)} share some money in the ratio ${tx(ratioTex(inp.ratio))}. ${nm[inp.index]} gets £${a$(inp.amount)}.`;
      first = `${nm[inp.index]} has ${tx(nt(inp.ratio[inp.index]))} parts, so one part is ${tx(`${nt(inp.amount)} \\div ${nt(inp.ratio[inp.index])} = ${nt(dstr(unit))}`)}`; }
    else { const dd = Q(inp.ratio[inp.index]).sub(Q(inp.ratio[inp.index2])); unit = Q(inp.amount).div(dd);
      prompt = `${listNames(nm)} share some money in the ratio ${tx(ratioTex(inp.ratio))}. ${nm[inp.index]} gets £${a$(inp.amount)} more than ${nm[inp.index2]}.`;
      first = `The difference is ${tx(`${nt(inp.ratio[inp.index])} - ${nt(inp.ratio[inp.index2])} = ${nt(dstr(dd))}`)} parts, so one part is ${tx(`${nt(inp.amount)} \\div ${nt(dstr(dd))} = ${nt(dstr(unit))}`)}`; }
    const shares = inp.ratio.map((x) => dstr(Q(x).mul(unit)));
    return {
      prompt: `${prompt} Work out each person's share in £, in the order ${listNames(nm)}.`,
      // money (Topic Map §5): every share keeps 2 dp; the list shows one box per person
      answer: { value: shares.map((s) => rhu(Q(s), 2)), display: shares.map((s) => `\\pounds${nt(rhu(Q(s), 2))}`).join(',\\ '), params: { n: shares.length, items: { type: 'decimal', exact: true, money: true } } },
      solution: [first, `Multiply each ratio number by one part: ${tx(inp.ratio.map((x, i) => `${nt(x)} \\times ${nt(dstr(unit))} = ${nt(shares[i])}`).join(',\\ '))}`,
        `Answer: ${nm.map((x, i) => `${x} £${pt(rhu(Q(shares[i]), 2))}`).join(', ')}`],
    };
  },
};

// ------------------------------------------------------------------ A6.unit-rate
const UR_T = [
  // [prompt, answer unit text]; rate = top ÷ bottom × per
  ['{b} pens cost £{t}. Find the cost of 1 pen, in £.', 'money'],
  ['A van travels {t} km in {b} hours. Find its average speed, in km per hour.', 'num'],
  ['A {b} g bag of rice costs £{t}. Find the cost per 100 g, in £.', 'money'],
  ['You get {t} bolts for £{b}. How many bolts is that per £1?', 'num'],
  ['A pump moves {t} litres in {b} minutes. Find its rate, in litres per minute.', 'num'],
  ['A bill of £{t} is for {b} kWh of electricity. Find the cost per kWh, in £.', 'money'],
];
const gUnitRate = {
  version: 1,
  inputs: '{mode: "rate", template: int 0–5, top: string, bottom: string, per: string} answer top ÷ bottom × per; or {mode: "best", packs: {qty: string (g), price: string (£)}[2], per: "100"} answer the lower of price ÷ qty × 100 (cost per 100 g of the better buy); both to 2 dp',
  draw(L, r) {
    if (L === 4 && int(r, 0, 1)) {
      return pick(r, (q) => ({ mode: 'best', packs: [0, 1].map(() => ({ qty: String(choose(q, [250, 400, 500, 650, 750, 800, 1000, 1200, 1500])), price: dn(int(q, 80, 699), 2) })), per: '100' }),
        (x) => { const [a, b] = x.packs.map((p) => Q(p.price).div(Q(p.qty)).mul(100)); return x.packs[0].qty !== x.packs[1].qty && rhu(a, 2) !== rhu(b, 2) && Math.abs(a.sub(b).valueOf()) < 0.15; });
    }
    const tpl = L === 1 ? choose(r, [0, 1]) : L === 2 ? int(r, 0, 5) : choose(r, [1, 2, 3, 4, 5]);
    const per = tpl === 2 ? '100' : '1';
    return pick(r, (q) => {
      let top, bottom;
      if (tpl === 0) { bottom = String(int(q, 2, 12)); top = L === 1 ? dstr(F(int(q, 11, 99) * +bottom, 100)) : dn(int(q, 100, 1999), 2); }
      else if (tpl === 1) { bottom = L <= 2 ? String(int(q, 2, 6)) : dn(int(q, 15, 65), 1); top = L === 1 ? String(int(q, 30, 90) * +bottom) : String(int(q, 60, 500)); }
      else if (tpl === 2) { bottom = String(choose(q, [250, 400, 500, 750, 800, 1200, 1500])); top = dn(int(q, 80, 699), 2); }
      else if (tpl === 3) { top = String(int(q, 6, 60)); bottom = dn(int(q, 100, 999), 2); }
      else if (tpl === 4) { top = String(int(q, 100, 2000)); bottom = L <= 2 ? String(int(q, 3, 30)) : dn(int(q, 25, 400), 1); }
      else { top = dn(int(q, 2000, 30000), 2); bottom = String(int(q, 50, 900)); }
      return { mode: 'rate', template: tpl, top, bottom, per };
    }, (x) => Q(x.bottom).compare(0) > 0 && (L > 1 || isTerm(Q(x.top).div(Q(x.bottom)))));
  },
  build(L, inp) {
    if (inp.mode === 'best') {
      const rates = inp.packs.map((p) => Q(p.price).div(Q(p.qty)).mul(100)); const bi = rates[0].compare(rates[1]) < 0 ? 0 : 1; const v = rhu(rates[bi], 2);
      return {
        prompt: `Pack A: ${inp.packs[0].qty} g for £${rhu(Q(inp.packs[0].price), 2)}. Pack B: ${inp.packs[1].qty} g for £${rhu(Q(inp.packs[1].price), 2)}. Which pack is the better buy? Give the cost per 100 g of the better buy, in £, to 2 decimal places.`,
        answer: { value: v, display: `\\pounds${nt(v)}`, params: { dp: 2, money: true, exact: exactKey(rates[bi]) } },
        solution: [`Pack A: ${tx(`${nt(inp.packs[0].price)} \\div ${inp.packs[0].qty} \\times 100 = ${approx(rates[0])}`)}`, `Pack B: ${tx(`${nt(inp.packs[1].price)} \\div ${inp.packs[1].qty} \\times 100 = ${approx(rates[1])}`)}`,
          `Pack ${'AB'[bi]} costs less per 100 g, so it is the better buy: ${tx(nt(v))} to 2 dp.`, `Answer: Pack ${'AB'[bi]}, £${v} per 100 g`],
      };
    }
    const t = UR_T[inp.template]; const v = Q(inp.top).div(Q(inp.bottom)).mul(Q(inp.per)); const isM = (k) => (k === 't' ? [0, 2, 5].includes(inp.template) : inp.template === 3);
    const prompt = t[0].replace('{t}', isM('t') ? rhu(Q(inp.top), 2) : pt(inp.top)).replace('{b}', isM('b') ? rhu(Q(inp.bottom), 2) : pt(inp.bottom)) + ` Give your answer to 2 decimal places.`;
    return {
      prompt, answer: t[1] === 'money' ? { value: rhu(v, 2), display: `\\pounds${nt(rhu(v, 2))}`, params: { dp: 2, money: true, exact: exactKey(v) } } : { value: rhu(v, 2), display: nt(rhu(v, 2)), params: { dp: 2, exact: exactKey(v) } },
      solution: [`Divide what you want "per" by the other amount: ${tx(`${nt(inp.top)} \\div ${nt(inp.bottom)}${inp.per !== '1' ? ` \\times ${inp.per}` : ''} = ${approx(v)}`)}`,
        isTerm(v) && dpOf(dstr(v)) <= 2 ? `This is exact; to 2 dp: ${tx(nt(rhu(v, 2)))}` : `Round to 2 decimal places: ${tx(nt(rhu(v, 2)))}`, `Answer: ${tx(nt(rhu(v, 2)))}`],
    };
  },
};

// ------------------------------------------------------------------ A6.proportion
const PR_CTX = [
  ['{a} m of cable weighs {b} kg. How much do {c} m weigh, in kg?', 'kg'],
  ['{a} identical bolts cost £{b}. How much do {c} bolts cost, in £?', '£'],
  ['A motor turns {a} times in {b} seconds. How many seconds does it take to turn {c} times?', 's'],
];
const gProportion = {
  version: 1,
  inputs: '{a: string, b: string, c: string, d: string; exactly one of them is "x"} meaning a/b = c/d; answer x (fraction, any equivalent form); context: int|null (display only; for stories the equation is a/b = c/x)',
  draw(L, r) {
    if (L === 1) return pick(r, (q) => { const b = int(q, 2, 12), k = int(q, 2, 10), a = int(q, 1, 3 * b); return { a: String(a), b: String(b), c: 'x', d: String(b * k), context: null }; }, (x) => gcd(+x.a, +x.b) === 1 && x.a !== x.b);
    if (L === 3) { // decimals shown, whole-number answer (R2-17h): a/b = (a·t)/(b·t) with x in a whole-number place
      return pick(r, (q) => {
        const a = String(int(q, 2, 30)), b = dn(pick(q, (z) => int(z, 5, 99), (z) => z % 10 !== 0), 1), t = choose(q, ['1.5', '2.5', '0.5', '1.2', '3', '4', '0.4', '0.6']);
        const all = [a, b, dstr(Q(a).mul(Q(t))), dstr(Q(b).mul(Q(t)))];
        const spots = [0, 2].filter((i) => !all[i].includes('.')); const i = choose(q, spots); all[i] = 'x';
        return int(q, 0, 1) ? { a: all[0], b: all[1], c: all[2], d: all[3], context: null } : { a: all[2], b: all[3], c: all[0], d: all[1], context: null };
      }, (x) => [x.a, x.b, x.c, x.d].filter((s) => s !== 'x').some((s) => s.includes('.')));
    }
    const pos = int(r, 0, 3);
    return pick(r, (q) => {
      const v = L === 2 ? [int(q, 1, 20), int(q, 1, 20), int(q, 1, 20)].map(String) : L === 3 ? [dn(int(q, 5, 99), 1), String(int(q, 2, 30)), dn(int(q, 5, 150), int(q, 0, 1))] : [String(int(q, 2, 20)), dn(int(q, 11, 99), 1), String(int(q, 3, 40))];
      if (L === 4) { const c = int(q, 0, 2); return { a: v[0], b: c === 1 ? dn(int(q, 101, 999), 2) : v[1], c: v[2], d: 'x', context: c }; }
      const all = [...v]; all.splice(pos, 0, 'x'); return { a: all[0], b: all[1], c: all[2], d: all[3], context: null };
    }, (x) => [x.a, x.b, x.c, x.d].every((s) => s === 'x' || Q(s).compare(0) > 0) && (L !== 2 || !Q(x.a === 'x' ? 0 : x.a).equals(Q(x.b === 'x' ? 0 : x.b))) && (L < 3 || [x.a, x.b, x.c, x.d].some((s) => s.includes('.'))));
  },
  build(L, inp) {
    const { a, b, c, d } = inp; let num, den;
    if (a === 'x') { num = [c, b]; den = d; } else if (b === 'x') { num = [a, d]; den = c; } else if (c === 'x') { num = [a, d]; den = b; } else { num = [b, c]; den = a; }
    const v = Q(num[0]).mul(Q(num[1])).div(Q(den)); const T = (s) => (s === 'x' ? 'x' : nt(s));
    const eq = `\\frac{${T(a)}}{${T(b)}} = \\frac{${T(c)}}{${T(d)}}`;
    const isMoney = inp.context === 1; // money is a decimal to the nearest penny, not a fraction (finding R1-08)
    const prompt = inp.context === null || inp.context === undefined ? `Solve ${tx(eq)}. Give ${tx('x')} as a fraction or whole number.`
      : PR_CTX[inp.context][0].replace('{a}', pt(a)).replace('{b}', isMoney ? rhu(Q(b), 2) : pt(b)).replace('{c}', pt(c)) + (isMoney ? ' Give your answer to the nearest penny.' : ' Give your answer as a fraction or whole number.');
    const lines = [];
    if (inp.context !== null && inp.context !== undefined) lines.push(`Set up the proportion: ${tx(eq)}`);
    lines.push(`Cross-multiply: ${tx(`${T(a)} \\times ${T(d)} = ${T(b)} \\times ${T(c)}`)}`,
      `${tx(`x = \\frac{${nt(num[0])} \\times ${nt(num[1])}}{${nt(den)}} = ${texQ(v)}`)}`, `Answer: ${tx(`x = ${texQ(v)}`)}`);
    if (isMoney) {
      const m = rhu(v, 2);
      lines.splice(lines.length - 1, 1, `To the nearest penny: ${tx(`\\pounds${nt(m)}`)}`, `Answer: ${tx(`\\pounds${nt(m)}`)}`);
      return { prompt, answer: { value: m, display: `\\pounds${nt(m)}`, params: { type: 'decimal', dp: 2, money: true } }, solution: lines };
    }
    return { prompt, answer: { value: key(v), display: texQ(v) }, solution: lines };
  },
};

// ------------------------------------------------------------------ A6.scale
const CM = { mm: F(1, 10), cm: F(1), m: F(100), km: F(100000) };
const gScale = {
  version: 1,
  inputs: '{n: int (scale 1 : n), dir: "toReal"|"toMap", given: string, givenUnit: "mm"|"cm"|"m"|"km", answerUnit: "mm"|"cm"|"m"|"km", form: "ratio"|"represents" (display only), context: int|null (display only)}; toReal: answer = given × n, toMap: answer = given ÷ n, converted from givenUnit to answerUnit (1 cm = 10 mm, 1 m = 100 cm, 1 km = 1000 m)',
  draw(L, r) {
    if (L === 1) return { n: choose(r, [10, 20, 25, 50, 100]), dir: 'toReal', given: String(int(r, 1, 30)), givenUnit: 'cm', answerUnit: 'cm', form: 'ratio', context: null };
    if (L === 2) { const n = choose(r, [100, 200, 500, 1000, 2000, 5000, 10000, 25000, 50000, 100000]); return { n, dir: 'toReal', given: dn(int(r, 11, 200), int(r, 0, 1)), givenUnit: 'cm', answerUnit: n >= 10000 ? 'km' : 'm', form: 'ratio', context: null }; }
    return pick(r, (q) => {
      const n = choose(q, [50, 200, 250, 500, 2500, 5000, 20000, 25000, 50000, 200000, 250000]); const dir = L === 3 ? choose(q, ['toMap', 'toMap', 'toReal']) : choose(q, ['toMap', 'toReal']);
      const big = n >= 20000 ? 'km' : 'm';
      if (dir === 'toReal') return { n, dir, given: dn(int(q, 11, 250), 1), givenUnit: choose(q, ['cm', 'mm']), answerUnit: big, form: L === 4 && n >= 100 ? choose(q, ['ratio', 'represents']) : 'ratio', context: L === 4 ? int(q, 0, 2) : null };
      const mapCm = F(int(q, 5, 250), 10); const real = mapCm.mul(n).div(CM[big]);
      return { n, dir, given: dstr(real), givenUnit: big, answerUnit: choose(q, ['cm', 'cm', 'mm']), form: L === 4 && n >= 100 ? choose(q, ['ratio', 'represents']) : 'ratio', context: L === 4 ? int(q, 0, 2) : null };
    }, (x) => x.given !== '0');
  },
  build(L, inp) {
    const g = Q(inp.given).mul(CM[inp.givenUnit]); const resCm = inp.dir === 'toReal' ? g.mul(inp.n) : g.div(inp.n); const v = dstr(resCm.div(CM[inp.answerUnit]));
    const nCm = F(inp.n); const repU = inp.n >= 100000 ? 'km' : 'm';
    const scaleTxt = inp.form === 'represents' ? `1 cm represents ${pt(dstr(nCm.div(CM[repU])))} ${repU}` : `${tx(`1 : ${nt(String(inp.n))}`)}`;
    const small = inp.n < 1000; // 1 : 50 is a plan scale, not a map scale (R2-17b)
    const thing = [small ? 'plan' : 'map', 'plan of a substation', 'site drawing'][inp.context ?? 0];
    const what = [small ? 'a wall' : 'a road', 'a cable trench', 'a fence'][inp.context ?? 0];
    const prompt = inp.dir === 'toReal'
      ? `A ${inp.context === null ? (inp.n >= 1000 ? 'map' : 'drawing') : thing} has scale ${scaleTxt}. ${inp.context === null ? 'A line' : what[0].toUpperCase() + what.slice(1)} is ${pt(inp.given)} ${inp.givenUnit} long on it. How long is it in real life, in ${inp.answerUnit}?`
      : `A ${inp.context === null ? (inp.n >= 1000 ? 'map' : 'drawing') : thing} has scale ${scaleTxt}. ${inp.context === null ? 'A real distance' : 'In real life ' + what} is ${pt(inp.given)} ${inp.givenUnit}${inp.context === null ? '' : ' long'}. How long is it on the ${inp.context === null ? (inp.n >= 1000 ? 'map' : 'drawing') : thing.split(' ')[0]}, in ${inp.answerUnit}?`;
    const sol = [];
    if (inp.form === 'represents') sol.push(`1 cm represents ${pt(dstr(nCm.div(CM[repU])))} ${repU} = ${pt(String(inp.n))} cm, so the scale is ${tx(`1 : ${nt(String(inp.n))}`)}`);
    if (inp.givenUnit !== 'cm') sol.push(`In cm: ${tx(`${nt(inp.given)}\\text{ ${inp.givenUnit}} = ${nt(dstr(g))}\\text{ cm}`)}`);
    sol.push(inp.dir === 'toReal' ? `Real length: ${tx(`${nt(dstr(g))} \\times ${nt(String(inp.n))} = ${nt(dstr(resCm))}\\text{ cm}`)}` : `Map length: ${tx(`${nt(dstr(g))} \\div ${nt(String(inp.n))} = ${nt(dstr(resCm))}\\text{ cm}`)}`);
    if (inp.answerUnit !== 'cm') sol.push(`In ${inp.answerUnit}: ${tx(`${nt(dstr(resCm))}\\text{ cm} = ${nt(v)}\\text{ ${inp.answerUnit}}`)}`);
    sol.push(`Answer: ${tx(`${nt(v)}\\text{ ${inp.answerUnit}}`)}`);
    return { prompt, answer: { value: v, display: `${nt(v)}\\text{ ${inp.answerUnit}}`, params: { unit: inp.answerUnit } }, solution: sol.slice(-6) };
  },
};

// ------------------------------------------------------------------ A6.direct-inverse
const DI_CTX = {
  direct: [['y', 'x', '', '', 'y is directly proportional to x.'], ['I', 'V', 'A', 'V', 'The current I through a resistor is directly proportional to the voltage V across it.'], ['m', 'L', 'kg', 'm', 'The mass m of a cable is directly proportional to its length L.']],
  inverse: [['y', 'x', '', '', 'y is inversely proportional to x.'], ['I', 'R', 'A', 'Ω', 'At a fixed voltage, the current I is inversely proportional to the resistance R.'], ['t', 'n', 'h', 'workers', 'The time t a job takes is inversely proportional to the number of workers n.']],
  square: [['y', 'x', '', '', 'y is directly proportional to the square of x.'], ['P', 'I', 'W', 'A', 'The power P in a resistor is proportional to the square of the current I.']],
  'inv-square': [['y', 'x', '', '', 'y is inversely proportional to the square of x.'], ['E', 'd', 'lux', 'm', 'The light level E is inversely proportional to the square of the distance d from the lamp.']],
};
const gDirectInverse = {
  version: 1,
  inputs: '{kind: "direct"|"inverse"|"square"|"inv-square", x1: string, y1: string, x2: string, context: int (display only)}; direct y = kx, inverse y = k/x, square y = kx², inv-square y = k/x²; k from (x1, y1); answer y at x2 to 3 sf',
  draw(L, r) {
    const kind = L === 1 ? 'direct' : L === 2 ? choose(r, ['direct', 'inverse']) : L === 3 ? choose(r, ['direct', 'inverse', 'inverse']) : choose(r, ['square', 'inv-square', 'direct', 'inverse']);
    const ctxN = DI_CTX[kind].length; const context = L === 1 ? 0 : int(r, 0, ctxN - 1);
    return pick(r, (q) => {
      if (L === 1) { const x1 = int(q, 2, 10), k = int(q, 2, 12); return { kind, x1: String(x1), y1: String(k * x1), x2: String(int(q, 2, 20)), context }; }
      if (L === 2) return { kind, x1: String(int(q, 2, 20)), y1: String(int(q, 2, 60)), x2: String(int(q, 2, 30)), context };
      if (context === 2 && kind === 'inverse') return { kind, x1: String(int(q, 2, 12)), y1: dn(int(q, 10, 200), 1), x2: String(int(q, 2, 15)), context };
      return { kind, x1: dn(int(q, 5, 200), int(q, 0, 1)), y1: dn(int(q, 5, 999), context === 1 && kind !== 'square' ? 2 : int(q, 1, 2)), x2: dn(int(q, 5, 300), int(q, 0, 1)), context };
    }, (x) => x.x1 !== x.x2 && Q(x.x1).compare(0) > 0 && Q(x.x2).compare(0) > 0 && Q(x.y1).compare(0) > 0);
  },
  build(L, inp) {
    const [yv, xv, yu, xu, sentence] = DI_CTX[inp.kind][inp.context]; const x1 = Q(inp.x1), y1 = Q(inp.y1), x2 = Q(inp.x2);
    const pw = inp.kind === 'square' || inp.kind === 'inv-square' ? 2 : 1; const inv = inp.kind === 'inverse' || inp.kind === 'inv-square';
    const xp1 = x1.pow(pw), xp2 = x2.pow(pw); const k = inv ? y1.mul(xp1) : y1.div(xp1); const y2 = inv ? k.div(xp2) : k.mul(xp2); const v = rsf(y2, 3);
    // Ω in math mode: no KaTeX strict warning (R1-12)
    const u = (s) => (s === 'Ω' ? '\\,\\Omega' : s ? `\\text{ ${s}}` : ''); const xs = pw === 2 ? `${xv}^2` : xv;
    const law = inv ? `${yv} = \\frac{k}{${xs}}` : `${yv} = k${xs}`;
    return {
      prompt: `${sentence} When ${tx(`${xv} = ${nt(inp.x1)}${u(xu)}`)}, ${tx(`${yv} = ${nt(inp.y1)}${u(yu)}`)}. Find ${tx(yv)} when ${tx(`${xv} = ${nt(inp.x2)}${u(xu)}`)}. Give your answer to 3 significant figures.`,
      answer: { value: v, display: `${nt(v)}${u(yu)}`, params: { sf: 3, exact: exactKey(y2) } },
      solution: [`Write the rule: ${tx(law)}`,
        `Find k: ${tx(inv ? `k = ${nt(inp.y1)} \\times ${nt(inp.x1)}${pw === 2 ? '^2' : ''} = ${showQ(k)}` : `k = ${nt(inp.y1)} \\div ${nt(inp.x1)}${pw === 2 ? '^2' : ''} = ${showQ(k)}`)}`,
        `Use k: ${tx(inv ? `${yv} = ${showQ(k)} \\div ${nt(inp.x2)}${pw === 2 ? '^2' : ''} = ${approx(y2)}` : `${yv} = ${showQ(k)} \\times ${nt(inp.x2)}${pw === 2 ? '^2' : ''} = ${approx(y2)}`)}`,
        `To 3 significant figures: ${tx(nt(v))}`, `Answer: ${tx(`${yv} = ${nt(v)}${u(yu)}`)}`],
    };
  },
};

export const gens = {
  'A6.simplify-ratio': gSimplify, 'A6.ratio-fraction': gRatioFrac, 'A6.share': gShare, 'A6.unit-rate': gUnitRate,
  'A6.proportion': gProportion, 'A6.scale': gScale, 'A6.direct-inverse': gDirectInverse,
};

// ------------------------------------------------------------------ A6.fp-concrete
const MIX = [['Concrete', ['cement', 'sand', 'gravel'], 'kg'], ['Mortar', ['lime', 'cement', 'sand'], 'kg'], ['A paint', ['red', 'yellow', 'white'], 'litres'], ['An alloy', ['copper', 'tin', 'zinc'], 'kg']];
export const fullProblems = {
  'A6.fp-concrete': {
    version: 1,
    inputs: '{mix: int (0–3, display only: names the product and its three parts), ratio: int[3], ask: int (0-based part asked about), total: int}; step 1 fraction = ratio[ask]/sum (simplest), step 2 amount = fraction × total',
    draw(L, r) {
      return pick(r, (q) => {
        const ratio = L === 1 ? [1, int(q, 2, 3), int(q, 3, 5)] : L === 2 ? [int(q, 1, 3), int(q, 1, 5), int(q, 2, 8)] : [int(q, 1, 9), int(q, 1, 9), int(q, 1, 9)];
        if (L === 3 && int(q, 0, 1)) { const k = int(q, 2, 4); for (let i = 0; i < 3; i++) ratio[i] *= k; }
        const s = ratio.reduce((a, b) => a + b, 0); const mult = L === 1 ? int(q, 1, 10) * 10 : L === 2 ? int(q, 2, 60) * 10 : int(q, 7, 400);
        return { mix: L === 4 ? int(q, 0, 3) : 0, ratio, ask: int(q, 0, 2), total: s * (L >= 3 ? mult : mult) };
      }, (x) => new Set(x.ratio).size > 1 && (L === 3 || coprimeSet(x.ratio)));
    },
    build(L, inp) {
      const [prod, parts, unit] = MIX[inp.mix]; const s = inp.ratio.reduce((a, b) => a + b, 0); const fr = F(inp.ratio[inp.ask], s); const amt = fr.mul(inp.total); const a = dstr(amt);
      return {
        prompt: `${prod} uses ${parts[0]}, ${parts[1]} and ${parts[2]} in the ratio ${tx(inp.ratio.join(' : '))}. How much ${parts[inp.ask]} is in ${pt(String(inp.total))} ${unit} of ${prod.toLowerCase().replace(/^an? /, '')}?`,
        steps: [
          { prompt: `What fraction of the ${prod.toLowerCase().replace(/^an? /, '')} is ${parts[inp.ask]}? Give it in its simplest form.`, subskill: 'A6.ratio-fraction', answer: { value: key(fr), display: texQ(fr) } },
          { prompt: `Work out ${tx(`${texQ(fr)}`)} of ${pt(String(inp.total))} ${unit}.`, subskill: 'A3.of-amount', answer: { value: a, display: `${nt(a)}\\text{ ${unit}}` } },
        ],
        answer: { value: a, display: `${nt(a)}\\text{ ${unit}}` },
        solution: [`Total parts: ${tx(`${inp.ratio.join(' + ')} = ${s}`)}`, `${parts[inp.ask][0].toUpperCase() + parts[inp.ask].slice(1)} is ${tx(`\\frac{${inp.ratio[inp.ask]}}{${s}}${fr.d !== BigInt(s) ? ` = ${texQ(fr)}` : ''}`)} of the mix.`,
          `${tx(`${texQ(fr)} \\times ${nt(String(inp.total))} = ${nt(a)}`)}`, `Answer: ${pt(a)} ${unit}`],
      };
    },
  },
};
