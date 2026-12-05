// A9 Units and measurement (Topic Map v5.1 A9). Contract §3. Calculator from L3.
import { F, exactKey } from '../core/num.js';
import { int, choose, pick } from '../core/rng.js';
import { decStr, roundDp, roundSf, numTex, dtex, sfTex, sform, sfAnswer, dstr, pow10, terminates, shuffle, ans, fin } from './A8.js';

// LaTeX for a unit (with optional prefix): \\text for letters, \\Omega, \\mu, powers as ^{2}
export const uTex = (u) => `\\text{${u}}`.replace(/Ω/g, '}\\Omega\\text{').replace(/µ/g, '}\\mu\\text{').replace(/([²³])/g, (c) => `}^{${c === '²' ? 2 : 3}}\\text{`).replace(/\\text\{\}/g, '');
const sigInt = (r, digits) => pick(r, () => int(r, 10 ** (digits - 1), 10 ** digits - 1), (d) => d % 10 !== 0);
const sigNum = (r, digits, p) => decStr(F(sigInt(r, digits)).mul(pow10(p)));
// conversion line: from unit u1 to u2 with factors f1, f2 (size of one unit in a common base)
function convLine(q, u1, u2, f1, f2, sq = '') {
  const ratio = F(f1).div(F(f2));
  if (ratio.compare(1) > 0) return `\\(1\\) ${u1} = \\(${dtex(ratio)}\\) ${u2}, so multiply: \\(${numTex(q)} \\times ${dtex(ratio)} = ${dtex(F(q).mul(ratio))}\\)${sq}`;
  const inv = ratio.inverse();
  return `\\(1\\) ${u2} = \\(${dtex(inv)}\\) ${u1}, so divide: \\(${numTex(q)} \\div ${dtex(inv)} = ${dtex(F(q).mul(ratio))}\\)${sq}`;
}

// ------------------------------------------------------------------ A9.metric
const MET = {
  length: { mm: 1, cm: 10, m: 1000, km: 1000000 },
  mass: { g: 1, kg: 1000, t: 1000000 },
  capacity: { ml: 1, 'cm³': 1, l: 1000 },
};
const ADJ = { length: [['mm', 'cm'], ['cm', 'm'], ['m', 'km']], mass: [['g', 'kg'], ['kg', 't']], capacity: [['ml', 'l'], ['cm³', 'l']] };
const FAR = { length: [['mm', 'm'], ['cm', 'km'], ['mm', 'km'], ['cm', 'm'], ['m', 'km']], mass: [['g', 't'], ['g', 'kg'], ['kg', 't']], capacity: [['ml', 'l'], ['cm³', 'l']] };
const metAmt = (r, from, to, cat, dpMax) => {
  const f = MET[cat][from] / MET[cat][to];
  return f > 1 ? dstr(int(r, 1, 9999), int(r, Math.max(0, dpMax - 1), dpMax)) : decStr(F(int(r, 1, 999)).mul(F(int(r, 1, 3) === 1 ? 1 : 10 ** int(r, 0, 2))));
};
const gMetric = {
  version: 1,
  inputs: 'L1–3 {cat: "length"|"mass"|"capacity", q: string, from: string, to: string}; L4 {cat, q1: string, u1: string, q2: string, u2: string, op: "+"|"-", to: string} (answer = q1 u1 op q2 u2, in unit "to"). Units: length mm, cm, m, km; mass g, kg, t; capacity ml, cm³, l (1 ml = 1 cm³, 1 l = 1000 ml)',
  draw(L, r) {
    if (L === 1) {
      const [a, b] = choose(r, ADJ.length); const down = int(r, 0, 1) === 1; const f = MET.length[b] / MET.length[a];
      return down ? { cat: 'length', q: String(int(r, 1, 99)), from: b, to: a } : { cat: 'length', q: String(int(r, 1, 99) * f), from: a, to: b };
    }
    if (L === 2) {
      const cat = choose(r, ['mass', 'capacity']); const [a, b] = choose(r, ADJ[cat]); const [from, to] = int(r, 0, 1) ? [a, b] : [b, a];
      return { cat, q: from === b ? dstr(int(r, 11, 999), int(r, 1, 2)) : String(int(r, 1, 99) * choose(r, [1, 5, 10, 25])), from, to };
    }
    if (L === 3) {
      const cat = choose(r, ['length', 'length', 'mass', 'capacity']); const [a, b] = choose(r, FAR[cat]); const [from, to] = int(r, 0, 1) ? [a, b] : [b, a];
      return { cat, q: MET[cat][from] > MET[cat][to] ? dstr(int(r, 1, 9999), int(r, 1, 3)) : String(int(r, 1, 9999)), from, to };
    }
    const cat = choose(r, ['length', 'mass', 'capacity']); const [a, b] = choose(r, ADJ[cat].filter((p) => !p.includes('cm³')));
    const [u1, u2] = int(r, 0, 1) ? [a, b] : [b, a]; const to = choose(r, [a, b]);
    return pick(r, () => ({ cat, q1: dstr(int(r, 11, 999), int(r, 0, 2)), u1, q2: dstr(int(r, 11, 999), int(r, 0, 2)), u2, op: choose(r, ['+', '-']), to }),
      (u) => u.op === '+' || F(u.q1).mul(MET[cat][u.u1]).compare(F(u.q2).mul(MET[cat][u.u2])) > 0);
  },
  build(L, x) {
    const M = MET[x.cat];
    if (x.q1 !== undefined) {
      const a = F(x.q1).mul(M[x.u1]).div(M[x.to]), b = F(x.q2).mul(M[x.u2]).div(M[x.to]);
      const res = x.op === '+' ? a.add(b) : a.sub(b);
      const prompt = x.op === '+' ? `Add \\(${numTex(x.q1)}\\) ${x.u1} and \\(${numTex(x.q2)}\\) ${x.u2}. Give the total in ${x.to}.`
        : `\\(${numTex(x.q2)}\\) ${x.u2} is taken away from \\(${numTex(x.q1)}\\) ${x.u1}. How much is left, in ${x.to}?`;
      const lines = [];
      if (x.u1 !== x.to) lines.push(convLine(x.q1, x.u1, x.to, M[x.u1], M[x.to]) + ` ${x.to}`);
      if (x.u2 !== x.to) lines.push(convLine(x.q2, x.u2, x.to, M[x.u2], M[x.to]) + ` ${x.to}`);
      lines.push(`\\(${dtex(a)} ${x.op} ${dtex(b)} = ${dtex(res)}\\) ${x.to}`);
      return { prompt, answer: ans(decStr(res), dtex(res)), solution: fin(lines, dtex(res)) };
    }
    const res = F(x.q).mul(M[x.from]).div(M[x.to]);
    return { prompt: `Convert \\(${numTex(x.q)}\\) ${x.from} to ${x.to}.`, answer: ans(decStr(res), dtex(res)),
      solution: fin([`Converting to a ${M[x.from] > M[x.to] ? 'smaller unit gives a bigger number' : 'bigger unit gives a smaller number'}`, convLine(x.q, x.from, x.to, M[x.from], M[x.to]) + ` ${x.to}`], dtex(res)) };
  },
};

// ------------------------------------------------------------------ A9.area-units / A9.volume-units (shared engine)
const AREA = { 'mm²': 1, 'cm²': 100, 'm²': 1000000 };
const VOL = { 'mm³': 1, 'cm³': 1000, 'm³': 1000000000 };
const LEN = { mm: 1, cm: 10, m: 1000 };
function makeAV(T, sq) { // sq: '²' or '³'
  const n = sq === '²' ? 2 : 3; const lin = (u) => u.replace(sq, '');
  return {
    version: 1,
    inputs: sq === '²'
      ? 'L1–3 {q: string, from: "mm²"|"cm²"|"m²", to: same set}; L4 {dims: {v: string, u: "mm"|"cm"|"m"}[2], to: "m²"} (area of a rectangle with these sides, in m²)'
      : 'L1–3 {q: string, from: "mm³"|"cm³"|"m³", to: same set}; L4 {dims: {v: string, u: "mm"|"cm"|"m"}[3], to: "m³"} (volume of a cuboid with these edges, in m³)',
    draw(L, r) {
      const big = `m${sq}`, mid = `cm${sq}`, small = `mm${sq}`;
      if (L === 1) {
        if (sq === '²') {
          const t = int(r, 0, 3);
          if (t === 0) return { q: String(int(r, 1, 50)), from: mid, to: small };
          if (t === 1) return { q: String(int(r, 1, 50) * 100), from: small, to: mid };
          if (t === 2) return { q: String(int(r, 1, 9)), from: big, to: mid };
          return { q: String(int(r, 1, 9) * 10000), from: mid, to: big };
        }
        return int(r, 0, 1) ? { q: String(int(r, 1, 50)), from: big, to: mid } : { q: String(int(r, 1, 50) * 1000000), from: mid, to: big };
      }
      if (L === 2) {
        if (sq === '²') {
          const [a, b] = choose(r, [[small, mid], [mid, big], [mid, small], [big, mid]]);
          return { q: T[a] > T[b] ? dstr(int(r, 11, 999), int(r, 1, 2)) : String(int(r, 1, 999) * choose(r, [10, 100, 1000])), from: a, to: b };
        }
        return int(r, 0, 1) ? { q: dstr(int(r, 1, 999), int(r, 1, 2)), from: big, to: mid } : { q: String(int(r, 1, 999) * 10000), from: mid, to: big };
      }
      if (L === 3) {
        const pairs = sq === '²' ? [[small, big], [big, small], [mid, big], [big, mid], [small, mid]] : [[mid, big], [big, mid], [small, big], [big, small], [small, mid]];
        const [from, to] = choose(r, pairs);
        return { q: sigNum(r, int(r, 1, 3), int(r, -3, 2)), from, to };
      }
      const units = ['mm', 'cm', 'm'];
      const dims = Array.from({ length: n }, () => { const u = choose(r, units); return { v: u === 'm' ? dstr(int(r, 1, 99), 2) : u === 'cm' ? dstr(int(r, 5, 500), 1) : String(int(r, 2, 400)) , u }; });
      return { dims, to: big };
    },
    build(L, x) {
      let res, prompt; const lines = [];
      if (x.dims) {
        const inM = x.dims.map((d) => F(d.v).mul(LEN[d.u]).div(1000));
        res = inM.reduce((a, b) => a.mul(b), F(1));
        prompt = sq === '²' ? `A rectangular cross-section measures \\(${numTex(x.dims[0].v)}\\) ${x.dims[0].u} by \\(${numTex(x.dims[1].v)}\\) ${x.dims[1].u}. Work out its area in m². Give your answer in standard form.`
          : `A box is a cuboid with edges \\(${numTex(x.dims[0].v)}\\) ${x.dims[0].u}, \\(${numTex(x.dims[1].v)}\\) ${x.dims[1].u} and \\(${numTex(x.dims[2].v)}\\) ${x.dims[2].u}. Work out its volume in m³. Give your answer in standard form.`;
        const conv = x.dims.map((d, i) => [d, i]).filter(([d]) => d.u !== 'm').map(([d, i]) => `\\(${numTex(d.v)}\\) ${d.u} = \\(${dtex(inM[i])}\\) m`);
        lines.push(conv.length ? `Change every length to metres first: ${conv.join(', ')}` : 'All the lengths are already in metres');
        lines.push(`Multiply: \\(${inM.map(dtex).join(' \\times ')} = ${dtex(res)}\\) ${sq === '²' ? 'm²' : 'm³'}`);
      } else {
        res = F(x.q).mul(T[x.from]).div(T[x.to]);
        prompt = `Convert \\(${numTex(x.q)}\\) ${x.from} to ${x.to}.${L >= 3 ? ' Give your answer in standard form.' : ''}`;
        const k = F(T[lin(x.from) + sq] ? LEN[lin(x.from)] : 1).div(LEN[lin(x.to)]);
        const kk = k.compare(1) > 0 ? k : k.inverse();
        lines.push(`\\(1\\) ${k.compare(1) > 0 ? lin(x.from) : lin(x.to)} = \\(${dtex(kk)}\\) ${k.compare(1) > 0 ? lin(x.to) : lin(x.from)}, so \\(1\\) ${k.compare(1) > 0 ? x.from : x.to} = \\(${dtex(kk)}^{${n}} = ${dtex(kk.pow(n))}\\) ${k.compare(1) > 0 ? x.to : x.from}`);
        lines.push(convLine(x.q, x.from, x.to, T[x.from], T[x.to]) + ` ${x.to}`);
      }
      if (L >= 3) {
        const a = sfAnswer(res);
        lines.push(`In standard form: \\(${a.display}\\)`);
        return { prompt, answer: a, solution: fin(lines, a.display) };
      }
      return { prompt, answer: ans(decStr(res), dtex(res)), solution: fin(lines, dtex(res)) };
    },
  };
}

// ------------------------------------------------------------------ A9.si-prefix
export const PFX = { p: -12, n: -9, 'µ': -6, m: -3, k: 3, M: 6, G: 9, T: 12 };
export const PNAME = { p: 'pico', n: 'nano', 'µ': 'micro', m: 'milli', k: 'kilo', M: 'mega', G: 'giga', T: 'tera' };
const UNAME = { 'Ω': 'ohms', F: 'farads', H: 'henrys', A: 'amps', V: 'volts', Hz: 'hertz', W: 'watts', s: 'seconds' };
const gSiPrefix = {
  version: 1,
  inputs: '{m: string (number shown), p: prefix symbol ("p"|"n"|"µ"|"m"|"k"|"M"|"G"|"T"), unit: "Ω"|"F"|"H"|"A"|"V"|"Hz"|"W"|"s", to?: prefix symbol (L4: convert to this prefix of the same unit; absent = the base unit)}',
  draw(L, r) {
    const unit = choose(r, Object.keys(UNAME));
    if (L === 1) return { m: String(int(r, 1, 9)), p: choose(r, ['k', 'M', 'm']), unit };
    if (L === 2) return { m: dstr(int(r, 11, 99), 1), p: choose(r, ['k', 'M', 'G', 'm', 'µ', 'n']), unit };
    if (L === 3) return { m: int(r, 0, 3) === 0 ? dstr(int(r, 1, 99), 2) : sigNum(r, int(r, 2, 3), int(r, 0, 1)), p: choose(r, Object.keys(PFX)), unit };
    return pick(r, () => ({ m: sigNum(r, int(r, 1, 2), int(r, 0, 3)), p: choose(r, Object.keys(PFX)), unit, to: choose(r, Object.keys(PFX)) }), (u) => u.p !== u.to && Math.abs(PFX[u.p] - PFX[u.to]) <= 9);
  },
  build(L, x) {
    const e = PFX[x.p] - (x.to ? PFX[x.to] : 0); const val = F(x.m).mul(pow10(e));
    const a = sfAnswer(val); const target = x.to ? `${x.to}${x.unit}` : `${UNAME[x.unit]} (${x.unit})`;
    const lines = [`${PNAME[x.p]} (${x.p}) means \\(\\times 10^{${PFX[x.p]}}\\)${x.to ? `; ${PNAME[x.to]} (${x.to}) means \\(\\times 10^{${PFX[x.to]}}\\)` : ''}`];
    if (x.to) lines.push(`Moving from ${x.p} to ${x.to} multiplies the number by \\(10^{${PFX[x.p]} - (${PFX[x.to]})} = 10^{${e}}\\)`);
    lines.push(`\\(${numTex(x.m)} \\times 10^{${e}}\\)${F(x.m).compare(1) >= 0 && F(x.m).compare(10) < 0 ? '' : ` \\(= ${a.display}\\)`}`);
    return { prompt: `Write \\(${numTex(x.m)}\\) ${x.p}${x.unit} in ${target}. Give your answer in standard form.`, answer: a, solution: fin(lines, a.display) };
  },
};

// ------------------------------------------------------------------ A9.eng-notation
const SYM = { '-12': 'p', '-9': 'n', '-6': 'µ', '-3': 'm', 3: 'k', 6: 'M', 9: 'G' };
const ENGU = ['Ω', 'F', 'H', 'A', 'V', 'Hz', 'W'];
function engOf(v) { const e = Math.floor(sform(v).e / 3) * 3; return { n: v.div(pow10(e)), e }; }
const gEng = {
  version: 1,
  inputs: '{x: string, unit: string} (ordinary number) | {m: string, e: int, unit} (number given as m × 10^e) | {q: string, p: prefix symbol, unit} (L4: q with prefix p) | {V: string, I_mA: string} (L4: R = V ÷ I in Ω, I given in mA). Answer boxes [number with 1 ≤ number < 1000, prefix symbol from p n µ m k M G]',
  draw(L, r) {
    const unit = choose(r, ENGU);
    const mk = (digits, k) => ({ n: decStr(F(sigInt(r, digits)).mul(pow10(int(r, 0, 2) - digits + 1))), k });
    if (L === 1) { const k = choose(r, [3, 6, -3]); return { x: decStr(F(int(r, 1, 999)).mul(pow10(k))), unit }; }
    if (L === 2) { const k = choose(r, [-6, -3, 3, 6, 9]); const t = mk(int(r, 1, 2), k); return { x: decStr(F(t.n).mul(pow10(k))), unit }; }
    if (L === 3) {
      const k = choose(r, [-12, -9, -6, -3, 3, 6, 9]); const t = mk(int(r, 2, 3), k); const v = F(t.n).mul(pow10(k));
      if (int(r, 0, 1)) { const s = sform(v); return { m: decStr(s.m), e: s.e, unit }; }
      return { x: decStr(v), unit };
    }
    if (int(r, 0, 2) === 0) return pick(r, () => ({ V: choose(r, ['5', '9', '12', '24', '48', '230']), I_mA: dstr(int(r, 1, 500), int(r, 0, 1)) }), (u) => { const R = F(u.V).div(F(u.I_mA).div(1000)); return terminates(R) && R.compare(1000) >= 0 && decStr(engOf(R).n).length <= 6; });
    return pick(r, () => { const k = choose(r, [-12, -9, -6, -3, 3, 6, 9]); const t = mk(int(r, 1, 2), k); const p = SYM[k + choose(r, [-3, 3].filter((d) => SYM[k + d]))]; return { q: decStr(F(t.n).mul(pow10(k - PFX[p]))), p, unit }; },
      (u) => u.p !== undefined);
  },
  build(L, x) {
    let v, prompt; const lines = [];
    if (x.V !== undefined) {
      v = F(x.V).div(F(x.I_mA).div(1000));
      prompt = `A \\(${x.V}\\) V supply drives a current of \\(${numTex(x.I_mA)}\\) mA through a resistor. Work out the resistance \\(R = V \\div I\\) and write it in engineering notation with a prefix (Ω).`;
      lines.push(`Change the current to amps: \\(${numTex(x.I_mA)}\\) mA = \\(${dtex(F(x.I_mA).div(1000))}\\) A`, `\\(R = ${x.V} \\div ${dtex(F(x.I_mA).div(1000))} = ${dtex(v)}\\) Ω`);
    } else if (x.p !== undefined) {
      v = F(x.q).mul(pow10(PFX[x.p]));
      prompt = `Write \\(${numTex(x.q)}\\) ${x.p}${x.unit} in engineering notation, using the prefix that gives a number from 1 to less than 1000.`;
      lines.push(`\\(${numTex(x.q)}\\) ${x.p}${x.unit} = \\(${numTex(x.q)} \\times 10^{${PFX[x.p]}}\\) ${x.unit} = \\(${sfTex(decStr(sform(v).m), sform(v).e)}\\) ${x.unit}`);
    } else {
      v = x.x !== undefined ? F(x.x) : F(x.m).mul(pow10(x.e));
      const shown = x.x !== undefined ? numTex(x.x) : sfTex(x.m, x.e);
      prompt = `Write \\(${shown}\\) ${x.unit} in engineering notation with a prefix (a number from 1 to less than 1000, then the prefix).`;
      lines.push(`In standard form: \\(${sfTex(decStr(sform(v).m), sform(v).e)}\\) ${x.unit}`);
    }
    const { n, e } = engOf(v); const sym = SYM[e]; const ns = decStr(n);
    const unitShown = x.V !== undefined ? 'Ω' : x.unit;
    lines.push(`Use a power that is a multiple of 3: \\(${numTex(ns)} \\times 10^{${e}}\\), and \\(10^{${e}}\\) is ${PNAME[sym]} (${sym})`);
    const disp = `${numTex(ns)}\\ ${uTex(sym + unitShown)}`;
    return { prompt, answer: ans({ boxes: [ns, sym] }, disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ A9.time
const gTime = {
  version: 1,
  inputs: '{kind: "dech", h: string} (decimal hours → h min) | {kind: "mins", m: int} (minutes → h min) | {kind: "secs", s: int} (seconds → h min at L2, → decimal hours at L3) | {kind: "hm", h: int, m: int} (h min → decimal hours) | {kind: "ms", m: int, s: int} (min s → decimal hours) | {kind: "sum", parts: [int, int][]} (total of h-min pairs, in hours) | {kind: "trip", d: int (km), v: int (km/h)} (time = d ÷ v, in hours)',
  draw(L, r) {
    if (L === 1) return int(r, 0, 1) ? { kind: 'dech', h: decStr(F(int(r, 1, 9)).add(F(int(r, 1, 3), 4))) } : { kind: 'mins', m: 5 * int(r, 13, 100) };
    if (L === 2) {
      const t = int(r, 0, 2);
      if (t === 0) return { kind: 'dech', h: decStr(F(int(r, 0, 9)).add(F(pick(r, () => int(r, 1, 19), (k) => k % 5 !== 0), 20))) };
      if (t === 1) return { kind: 'mins', m: int(r, 100, 600) };
      return { kind: 'secs', s: 60 * int(r, 61, 300) };
    }
    if (L === 3) {
      const t = int(r, 0, 2);
      if (t === 0) return { kind: 'hm', h: int(r, 0, 9), m: pick(r, () => int(r, 1, 59), (m) => m % 15 !== 0) };
      if (t === 1) return { kind: 'ms', m: int(r, 1, 59), s: int(r, 1, 59) };
      return { kind: 'secs', s: int(r, 1000, 20000) };
    }
    if (int(r, 0, 1)) return { kind: 'sum', parts: [[int(r, 0, 5), int(r, 1, 59)], [int(r, 0, 5), int(r, 1, 59)]] };
    return { kind: 'trip', d: int(r, 20, 600), v: int(r, 30, 120) };
  },
  build(L, x) {
    if (L <= 2) {
      let total, prompt; const lines = [];
      if (x.kind === 'dech') { total = F(x.h).mul(60); prompt = `Write \\(${x.h}\\) hours in hours and minutes.`; lines.push(`The whole part is the hours: \\(${F(x.h).floor().toFraction()}\\) h`, `The decimal part times 60 gives minutes: \\(${dtex(F(x.h).sub(F(x.h).floor()))} \\times 60 = ${dtex(F(x.h).sub(F(x.h).floor()).mul(60))}\\) min`); }
      else if (x.kind === 'mins') { total = F(x.m); prompt = `Write \\(${x.m}\\) minutes in hours and minutes.`; lines.push(`There are 60 minutes in an hour: \\(${x.m} \\div 60 = ${Math.floor(x.m / 60)}\\) remainder \\(${x.m % 60}\\)`); }
      else { total = F(x.s, 60); prompt = `Write \\(${numTex(String(x.s))}\\) seconds in hours and minutes.`; lines.push(`First change to minutes: \\(${numTex(String(x.s))} \\div 60 = ${x.s / 60}\\) min`, `\\(${x.s / 60} \\div 60 = ${Math.floor(x.s / 3600)}\\) remainder \\(${(x.s / 60) % 60}\\)`); }
      const m = Number(total.valueOf()); const h = Math.floor(m / 60), mm = m % 60;
      const disp = `${h}\\text{ h } ${mm}\\text{ min}`;
      return { prompt, answer: ans({ boxes: [String(h), String(mm)] }, disp), solution: fin(lines, disp) };
    }
    let hrs, prompt; const lines = [];
    if (x.kind === 'hm') { hrs = F(x.h).add(F(x.m, 60)); prompt = `Write \\(${x.h}\\) h \\(${x.m}\\) min in hours.`; lines.push(`Minutes to hours: divide by 60, \\(${x.m} \\div 60 = ${roundDp(F(x.m, 60), 4)}\\dots\\)`, `\\(${x.h} + ${roundDp(F(x.m, 60), 4)}\\dots = ${roundDp(hrs, 4)}\\dots\\)`); }
    else if (x.kind === 'ms') { hrs = F(x.m * 60 + x.s, 3600); prompt = `A test runs for \\(${x.m}\\) min \\(${x.s}\\) s. Write this time in hours.`; lines.push(`Change to seconds: \\(${x.m} \\times 60 + ${x.s} = ${x.m * 60 + x.s}\\) s`, `There are 3600 s in an hour: \\(${x.m * 60 + x.s} \\div 3600 = ${roundDp(hrs, 4)}\\dots\\)`); }
    else if (x.kind === 'secs') { hrs = F(x.s, 3600); prompt = `A motor runs for \\(${numTex(String(x.s))}\\) s. Write this time in hours.`; lines.push(`There are \\(60 \\times 60 = 3600\\) s in an hour`, `\\(${numTex(String(x.s))} \\div 3600 = ${roundDp(hrs, 4)}\\dots\\)`); }
    else if (x.kind === 'sum') { const tm = x.parts.reduce((a, [h, m]) => a + h * 60 + m, 0); hrs = F(tm, 60); prompt = `A job takes \\(${x.parts[0][0]}\\) h \\(${x.parts[0][1]}\\) min, then another \\(${x.parts[1][0]}\\) h \\(${x.parts[1][1]}\\) min. What is the total time in hours?`; lines.push(`Total in minutes: \\(${x.parts.map(([h, m]) => `${h} \\times 60 + ${m}`).join(' + ')} = ${tm}\\) min`, `\\(${tm} \\div 60 = ${roundDp(hrs, 4)}\\dots\\) h`); }
    else { hrs = F(x.d, x.v); prompt = `A van travels \\(${x.d}\\) km at an average speed of \\(${x.v}\\) km/h. How long does the journey take, in hours?`; lines.push(`Time = distance ÷ speed`, `\\(${x.d} \\div ${x.v} = ${roundDp(hrs, 4)}\\dots\\) h`); }
    const v = roundDp(hrs, 2);
    return { prompt: `${prompt} Give your answer to 2 decimal places.`, answer: ans(v, `${v}\\text{ h}`, { dp: 2, exact: exactKey(hrs) }), solution: fin(lines, `${v}\\text{ h}`) };
  },
};

// ------------------------------------------------------------------ A9.compound-measures
// base units: m, s, kg, m³, N, m²
const CU = {
  km: F(1000), m: F(1), cm: F(1, 100), s: F(1), min: F(60), h: F(3600), kg: F(1), g: F(1, 1000), 'm³': F(1), 'cm³': F(1, 1000000), N: F(1), 'm²': F(1), 'cm²': F(1, 10000),
  'km/h': F(1000, 3600), 'm/s': F(1), 'g/cm³': F(1000), 'kg/m³': F(1), 'N/m²': F(1), 'N/cm²': F(10000),
};
const MEAS = {
  speed: { names: ['distance', 'time', 'speed'], obj: 'A vehicle', sets: [['km', 'h', 'km/h'], ['m', 's', 'm/s']], conv: [['km', 's', 'm/s'], ['km', 'min', 'km/h'], ['m', 'min', 'm/s'], ['km', 'h', 'm/s']] },
  density: { names: ['mass', 'volume', 'density'], obj: 'A sample', sets: [['g', 'cm³', 'g/cm³'], ['kg', 'm³', 'kg/m³']], conv: [['kg', 'cm³', 'g/cm³'], ['g', 'cm³', 'kg/m³'], ['kg', 'cm³', 'kg/m³']] },
  pressure: { names: ['force', 'area', 'pressure'], obj: 'A load on a surface', sets: [['N', 'm²', 'N/m²'], ['N', 'cm²', 'N/cm²']], conv: [['N', 'cm²', 'N/m²'], ['N', 'm²', 'N/cm²']] },
};
const showQ = (f) => (terminates(f) && decStr(f).length <= 12 ? dtex(f) : numTex(roundSf(f, 6)) + '\\dots');
const BASEU = { speed: ['m', 's', 'm/s'], density: ['kg', 'm³', 'kg/m³'], pressure: ['N', 'm²', 'N/m²'] };
const gCompound = {
  version: 1,
  inputs: 'L1–3 {meas: "speed"|"density"|"pressure", find: 0|1|2 (0 top: distance/mass/force; 1 bottom: time/volume/area; 2 rate: speed/density/pressure), given: {i: 0|1|2, v: string, u: string}[2], ask: string (unit of the answer)} with top = rate × bottom; L4 {kind: "avg", legs: [km: string, min: int][2]} (average speed in km/h) | {kind: "cuboid", mass_g: string, dims_cm: string[3]} (density in g/cm³) | {kind: "weight", mass_kg: string, area_cm2: string} (pressure in N/m² with force = mass × 9.8)',
  draw(L, r) {
    const meas = choose(r, Object.keys(MEAS)); const M = MEAS[meas];
    if (L <= 3) {
      const units = L === 3 ? choose(r, M.conv) : choose(r, M.sets); const find = L === 1 ? 2 : int(r, 0, 2);
      const val = (i) => (L === 1 ? String(int(r, 2, i === 0 ? 900 : 60)) : dstr(int(r, 11, i === 0 ? 9999 : 999), int(r, 1, 2)));
      if (meas === 'density') { // a solid: density 0.5–11 g/cm³ (wood to lead), mass worked from it to 3 sf (R2-17c)
        const d = F(int(r, 50, 1100), 100).mul(1000); const vol = val(1); const massBase = d.mul(F(vol).mul(CU[units[1]]));
        const vals = [roundSf(massBase.div(CU[units[0]]), 3), vol, roundSf(d.div(CU[units[2]]), 3)];
        return { meas, find, given: [0, 1, 2].filter((i) => i !== find).map((i) => ({ i, v: vals[i], u: units[i] })), ask: units[find] };
      }
      const given = [0, 1, 2].filter((i) => i !== find).map((i) => ({ i, v: val(i), u: units[i] }));
      return { meas, find, given, ask: units[find] };
    }
    if (meas === 'speed') return { kind: 'avg', legs: [[dstr(int(r, 10, 999), 1), int(r, 10, 150)], [dstr(int(r, 10, 999), 1), int(r, 10, 150)]] };
    if (meas === 'density') return pick(r, () => { // mass from a solid's density, 0.5–11 g/cm³ (R2-17c)
      const dims_cm = [dstr(int(r, 10, 200), 1), dstr(int(r, 10, 200), 1), dstr(int(r, 10, 200), 1)];
      const V = dims_cm.map((t) => F(t)).reduce((a, b) => a.mul(b));
      return { kind: 'cuboid', mass_g: roundDp(V.mul(F(int(r, 50, 1100), 100)), 0), dims_cm };
    }, (u) => +u.mass_g >= 10);
    return { kind: 'weight', mass_kg: String(int(r, 5, 900)), area_cm2: String(int(r, 20, 5000)) };
  },
  build(L, x) {
    let exact, prompt, ask; const lines = [];
    if (x.kind === 'avg') {
      const d = F(x.legs[0][0]).add(F(x.legs[1][0])), t = x.legs[0][1] + x.legs[1][1]; exact = d.div(F(t, 60)); ask = 'km/h';
      prompt = `A delivery van drives \\(${numTex(x.legs[0][0])}\\) km in \\(${x.legs[0][1]}\\) min, then \\(${numTex(x.legs[1][0])}\\) km in \\(${x.legs[1][1]}\\) min. Work out its average speed for the whole trip in km/h.`;
      lines.push(`Total distance \\(${dtex(d)}\\) km; total time \\(${t}\\) min = \\(\\frac{${t}}{60}\\) h`, `Average speed = total distance ÷ total time = \\(${dtex(d)} \\div \\frac{${t}}{60}\\)`);
    } else if (x.kind === 'cuboid') {
      const V = x.dims_cm.map((s) => F(s)).reduce((a, b) => a.mul(b)); exact = F(x.mass_g).div(V); ask = 'g/cm³';
      prompt = `A block of mass \\(${numTex(x.mass_g)}\\) g is a cuboid measuring \\(${x.dims_cm.map(numTex).join(' \\times ')}\\) cm. Work out its density in g/cm³.`;
      lines.push(`Volume \\(= ${x.dims_cm.map(numTex).join(' \\times ')} = ${dtex(V)}\\) cm³`, `Density = mass ÷ volume = \\(${numTex(x.mass_g)} \\div ${dtex(V)}\\)`);
    } else if (x.kind === 'weight') {
      const Fz = F(x.mass_kg).mul(F('9.8')); exact = Fz.div(F(x.area_cm2).div(10000)); ask = 'N/m²';
      prompt = `A machine of mass \\(${x.mass_kg}\\) kg stands on a base of area \\(${numTex(x.area_cm2)}\\) cm². Its weight is mass × 9.8 N. Work out the pressure on the floor in N/m².`;
      lines.push(`Force \\(= ${x.mass_kg} \\times 9.8 = ${dtex(Fz)}\\) N; area \\(= ${numTex(x.area_cm2)} \\div 10\\,000 = ${dtex(F(x.area_cm2).div(10000))}\\) m²`, `Pressure = force ÷ area = \\(${dtex(Fz)} \\div ${dtex(F(x.area_cm2).div(10000))}\\)`);
    } else {
      const M = MEAS[x.meas]; ask = x.ask;
      const base = {}; x.given.forEach((g) => { base[g.i] = F(g.v).mul(CU[g.u]); });
      const val = x.find === 2 ? base[0].div(base[1]) : x.find === 0 ? base[2].mul(base[1]) : base[0].div(base[2]);
      exact = val.div(CU[ask]);
      const formula = x.find === 2 ? `${M.names[2]} = ${M.names[0]} ÷ ${M.names[1]}` : x.find === 0 ? `${M.names[0]} = ${M.names[2]} × ${M.names[1]}` : `${M.names[1]} = ${M.names[0]} ÷ ${M.names[2]}`;
      prompt = `${M.obj}: ${x.given.map((g) => `${M.names[g.i]} \\(${numTex(g.v)}\\) ${g.u}`).join(', ')}. Work out the ${M.names[x.find]} in ${ask}.`;
      const needConv = L >= 3 && (x.given.some((g) => !CU[g.u].equals(1)) || !CU[ask].equals(1));
      if (needConv) {
        x.given.filter((g) => !CU[g.u].equals(1)).forEach((g) => lines.push(`Convert: \\(${numTex(g.v)}\\) ${g.u} = \\(${showQ(base[g.i])}\\) ${BASEU[x.meas][g.i]}`));
        lines.push(`Use ${formula}: \\(${showQ(val)}\\) ${BASEU[x.meas][x.find]}`);
        if (!CU[ask].equals(1)) lines.push(`Convert to ${ask}: \\(${showQ(val)}\\) ${BASEU[x.meas][x.find]} = \\(${showQ(exact)}\\) ${ask}`);
      } else lines.push(`Use ${formula}: ` + (x.find === 0 ? `\\(${numTex(x.given[1].v)} \\times ${numTex(x.given[0].v)}\\)` : `\\(${numTex(x.given[0].v)} \\div ${numTex(x.given[1].v)}\\)`));
    }
    const v = roundSf(exact, 3);
    lines.push(`\\(${showQ(exact)}\\) ${ask} is \\(${numTex(v)}\\) to 3 sf`);
    return { prompt: `${prompt} Give your answer to 3 significant figures.`, answer: ans(v, `${numTex(v)}\\ ${uTex(ask)}`, { sf: 3, exact: exactKey(exact) }), solution: fin(lines, `${numTex(v)}\\ ${uTex(ask)}`) };
  },
};

// ------------------------------------------------------------------ A9.unit-analysis
// [question, answer, distractors]
export const UA = {
  1: [['V ÷ A', 'Ω', ['V·A', 'W', 'A']], ['J ÷ s', 'W', ['J·s', 'C', 'Hz']], ['m ÷ s', 'm/s', ['m·s', 's/m', 'm/s²']], ['kg ÷ m³', 'kg/m³', ['kg·m³', 'm³/kg', 'kg/m²']],
    ['N ÷ m²', 'Pa', ['N·m²', 'J', 'W']], ['V × A', 'W', ['V/A', 'Ω', 'J']], ['A × s', 'C', ['A/s', 'J', 'W']], ['W × s', 'J', ['W/s', 'C', 'V']]],
  2: [['W ÷ V', 'A', ['W·V', 'Ω', 'J']], ['W ÷ A', 'V', ['W·A', 'Ω', 'C']], ['J ÷ C', 'V', ['J·C', 'A', 'W']], ['C ÷ s', 'A', ['C·s', 'V', 'F']], ['C ÷ V', 'F', ['C·V', 'J', 'A']],
    ['V ÷ Ω', 'A', ['V·Ω', 'W', 'F']], ['Ω × A', 'V', ['Ω/A', 'W', 'C']], ['J ÷ W', 's', ['J·W', 'Hz', 'C']], ['m ÷ (m/s)', 's', ['m²/s', 'm/s', 'Hz']], ['(m/s) × s', 'm', ['m/s²', 'm·s²', 's']]],
  3: [['V × V ÷ Ω', 'W', ['V²·Ω', 'A', 'J']], ['A × A × Ω', 'W', ['A²/Ω', 'V', 'J']], ['(m/s) ÷ s', 'm/s²', ['m', 'm/s', 'm·s']], ['kg × (m/s²)', 'N', ['J', 'Pa', 'kg/s²']],
    ['N × m', 'J', ['N/m', 'W', 'Pa']], ['Ω × F', 's', ['Hz', 'C', 'Ω/F']], ['1 ÷ s', 'Hz', ['s', 'W', 'A']], ['J ÷ (V × A)', 's', ['Hz', 'J·W', 'C']], ['V × s ÷ A', 'H', ['F', 'Ω', 'C']]],
  4: [['In \\(P = I^2 R\\), \\(I\\) is in A and \\(R\\) is in Ω. What is the unit of \\(P\\)?', 'W', ['V', 'J', 'A²/Ω']], ['In \\(Q = CV\\), \\(C\\) is in F and \\(V\\) is in V. What is the unit of \\(Q\\)?', 'C', ['J', 'A', 'F/V']],
    ['In \\(\\tau = RC\\), \\(R\\) is in Ω and \\(C\\) is in F. What is the unit of \\(\\tau\\)?', 's', ['Hz', 'C', 'Ω/F']], ['In \\(E = Pt\\), \\(P\\) is in W and \\(t\\) is in s. What is the unit of \\(E\\)?', 'J', ['W/s', 'C', 'V']],
    ['In \\(f = 1/T\\), \\(T\\) is in s. What is the unit of \\(f\\)?', 'Hz', ['s', 'W', 'm/s']], ['In \\(F = ma\\), \\(m\\) is in kg and \\(a\\) is in m/s². What is the unit of \\(F\\)?', 'N', ['J', 'Pa', 'kg/s²']],
    ['In \\(p = F/A\\), \\(F\\) is in N and \\(A\\) is in m². What is the unit of \\(p\\)?', 'Pa', ['N·m²', 'J', 'W']], ['In \\(I = Q/t\\), \\(Q\\) is in C and \\(t\\) is in s. What is the unit of \\(I\\)?', 'A', ['C·s', 'V', 'W']],
    ['In \\(R = V/I\\), \\(V\\) is in V and \\(I\\) is in A. What is the unit of \\(R\\)?', 'Ω', ['V·A', 'W', 'S']], ['In \\(E = QV\\), \\(Q\\) is in C and \\(V\\) is in V. What is the unit of \\(E\\)?', 'J', ['C/V', 'W', 'F']]],
};
const gUnitAnalysis = {
  version: 1,
  inputs: '{i: int (row of the level table in the spec), order: int[4] (option order: 0 = the answer, 1–3 = the distractors in table order)}',
  draw(L, r) { return { i: int(r, 0, UA[L].length - 1), order: shuffle(r, [0, 1, 2, 3]) }; },
  build(L, x) {
    const [q, a, ds] = UA[L][x.i]; const all = [a, ...ds]; const options = x.order.map((k) => all[k]);
    const prompt = L === 4 ? q : `What unit do you get from ${q}?`;
    const why = { 'Ω': 'V ÷ A is the ohm (Ω)', W: 'a watt is a joule per second, which is also a volt × amp', 'm/s': 'distance ÷ time gives metres per second', 'kg/m³': 'mass ÷ volume gives kg/m³', Pa: 'a pascal is a newton per square metre',
      C: 'a coulomb is an amp × second', J: 'a joule is a watt × second, or a newton × metre, or a coulomb × volt', A: 'an amp is a coulomb per second (and W ÷ V, V ÷ Ω)', V: 'a volt is a joule per coulomb (and W ÷ A, Ω × A)',
      F: 'a farad is a coulomb per volt', s: 'the units cancel to seconds', m: 'the seconds cancel, leaving metres', 'm/s²': 'speed ÷ time gives m/s²', N: 'a newton is kg × m/s²', Hz: 'a hertz is one per second', H: 'a henry is a volt-second per amp' }[a];
    return { prompt, answer: ans(a, uTex(a), { options }), solution: fin([`Write what each unit means and combine them`, `Here ${why}`], uTex(a)) };
  },
};

export const gens = {
  'A9.metric': gMetric, 'A9.area-units': makeAV(AREA, '²'), 'A9.volume-units': makeAV(VOL, '³'), 'A9.si-prefix': gSiPrefix,
  'A9.eng-notation': gEng, 'A9.time': gTime, 'A9.compound-measures': gCompound, 'A9.unit-analysis': gUnitAnalysis,
};

// ------------------------------------------------------------------ A9.fp-current-density
const fpCurrent = {
  version: 1,
  inputs: '{a: string (cross-section in mm²), I: string (current in A)}',
  draw(L, r) {
    const as = [['1', '2', '4', '5'], ['1.5', '2.5', '4', '6'], ['0.5', '0.75', '1', '1.5', '2.5', '4', '6', '10', '16', '25'], ['0.75', '1.5', '2.5', '4', '6', '10', '16', '25', '35']][L - 1];
    return pick(r, () => ({ a: choose(r, as), I: L === 1 ? String(int(r, 1, 20)) : L === 2 ? String(int(r, 10, 40)) : dstr(int(r, 5, 999), int(r, 0, 1)) }),
      (u) => terminates(F(u.I).div(F(u.a))) && decStr(sform(F(u.I).div(F(u.a))).m).length <= 6);
  },
  build(L, x) {
    const A = F(x.a).div(1000000); const J = F(x.I).div(A);
    const stepA = L <= 2 ? ans(decStr(A), dtex(A)) : sfAnswer(A); const aShown = L <= 2 ? dtex(A) : stepA.display;
    const jA = sfAnswer(J);
    const ctx = L === 4 ? 'A cable feeding a motor control panel' : 'A conductor';
    const prompt = `${ctx} has a cross-section of \\(${numTex(x.a)}\\) mm² and carries \\(${numTex(x.I)}\\) A. Find the current density (current ÷ area) in A/m². Give your answer in standard form.`;
    const steps = [
      { prompt: `Convert \\(${numTex(x.a)}\\) mm² to m²${L >= 3 ? ', in standard form' : ''}.`, subskill: 'A9.area-units', answer: stepA },
      { prompt: `Work out \\(${numTex(x.I)} \\div ${L <= 2 ? aShown : `(${aShown})`}\\) in standard form.`, subskill: 'A8.standard-form-calc', answer: jA },
    ];
    return { prompt, steps, answer: jA,
      solution: [`\\(1\\) m² = \\(1\\,000\\,000\\) mm², so \\(${numTex(x.a)}\\) mm² = \\(${aShown}\\) m²`, `Current density = \\(${numTex(x.I)} \\div ${L <= 2 ? aShown : `(${aShown})`} = ${jA.display}\\)`, `Answer: \\(${jA.display}\\) A/m²`] };
  },
};
export const fullProblems = { 'A9.fp-current-density': fpCurrent };
