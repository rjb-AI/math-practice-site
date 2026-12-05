// A10 Number bases (binary and hexadecimal) (Topic Map v5.1 A10). Contract §3. No calculator.
// Digit-template answers: value {boxes: [one digit per box, most significant first]}, hex digits upper case "0"–"9", "A"–"F".
import { int, choose, pick } from '../core/rng.js';
import { ans, fin } from './A8.js';

const bin = (n, w) => n.toString(2).padStart(w || 0, '0');
const hex = (n, w) => n.toString(16).toUpperCase().padStart(w || 0, '0');
const grp = (s) => s.replace(/\B(?=(\d{4})+(?!\d))/g, '\\,'); // group binary digits in fours from the right
const bTex = (s) => `${grp(s)}_2`;
const hTex = (s) => `\\text{${s}}_{16}`;
// width: the question states how many digits to write, so leading zeros are required (CONTRACT §3.1 digits)
const digitsAns = (s, base, fixedPattern, width) => ans({ boxes: s.split('') }, base === 2 ? bTex(s) : hTex(s),
  fixedPattern ? (width ? { width } : undefined) : { pattern: `digits(${s.length})`, ...(base ? { base } : {}), ...(width ? { width } : {}) });
const placeSum = (s) => s.split('').map((d, i) => [d, s.length - 1 - i]).filter(([d]) => d === '1').map(([, p]) => 2 ** p);
const ord = (k) => `${k}${k % 10 === 1 && k !== 11 ? 'st' : k % 10 === 2 && k !== 12 ? 'nd' : k % 10 === 3 && k !== 13 ? 'rd' : 'th'}`;

// ------------------------------------------------------------------ A10.bin-to-dec
const gBinToDec = {
  version: 1,
  inputs: '{bits: string (binary digits as shown, leading zeros kept), kind: "value"|"digit", pos?: int (kind "digit": the digit is pos-th from the right, counting from 1; it is a 1), ctx?: "register"|"sensor"}',
  draw(L, r) {
    const w = [4, 8, 16, 8][L - 1]; const lo = [1, 16, 256, 1][L - 1];
    const bits = bin(int(r, lo, 2 ** w - 1), w);
    const ones = bits.split('').map((d, i) => (d === '1' ? w - i : 0)).filter((p) => p > 1);
    if (int(r, 0, 3) === 0 && ones.length) return { bits, kind: 'digit', pos: choose(r, ones) };
    if (L === 4) { const W = choose(r, [8, 16]); return { bits: bin(int(r, 1, 2 ** W - 1), W), kind: 'value', ctx: choose(r, ['register', 'sensor']) }; }
    return { bits, kind: 'value' };
  },
  build(L, x) {
    if (x.kind === 'digit') {
      const v = 2 ** (x.pos - 1);
      return { prompt: `In \\(${bTex(x.bits)}\\), what is the value (in decimal) of the 1 that is ${ord(x.pos)} digit from the right?`, answer: ans(String(v), String(v)),
        solution: fin(['Place values from the right are \\(2^0 = 1, 2^1 = 2, 2^2 = 4, \\dots\\)', `The ${ord(x.pos)} place from the right is \\(2^{${x.pos - 1}} = ${v}\\)`], String(v)) };
    }
    const parts = placeSum(x.bits); const v = parseInt(x.bits, 2);
    const prompt = x.ctx === 'register' ? `${x.bits.length === 8 ? "An" : "A"} ${x.bits.length}-bit register holds \\(${bTex(x.bits)}\\). What value does it hold, in decimal?`
      : x.ctx === 'sensor' ? `A sensor sends the ${x.bits.length}-bit reading \\(${bTex(x.bits)}\\). Write the reading in decimal.` : `Convert \\(${bTex(x.bits)}\\) to decimal.`;
    return { prompt, answer: ans(String(v), String(v)),
      solution: fin(['Place values from the right: 1, 2, 4, 8, 16, … (powers of 2 starting at \\(2^0\\))', parts.length > 1 ? `Add the place values where there is a 1: \\(${parts.join(' + ')} = ${v}\\)` : `There is only one 1, in the place worth \\(${v}\\)`], String(v)) };
  },
};

// ------------------------------------------------------------------ A10.dec-to-bin
const gDecToBin = {
  version: 1,
  inputs: '{n: int, ctx?: "register"} (answer: n in binary, padded with leading zeros to 4 digits at L1, 8 at L2, 16 at L3–4)',
  draw(L, r) {
    if (L === 1) return { n: int(r, 1, 15) };
    if (L === 2) return { n: int(r, 16, 255) };
    if (L === 3) return { n: int(r, 256, 9999) };
    return { n: int(r, 256, 65535), ctx: 'register' };
  },
  build(L, x) {
    const w = [4, 8, 16, 16][L - 1]; const s = bin(x.n, w);
    const steps = []; let q = x.n; while (q > 0) { steps.push(q % 2); q = Math.floor(q / 2); }
    const prompt = x.ctx ? `A program stores the number \\(${x.n}\\) in a 16-bit register. Write the 16 bits it stores.` : `Convert \\(${x.n}\\) to binary. Write it with ${w} digits (use leading zeros).`;
    const lines = [x.n <= 255 ? `Divide by 2 again and again, noting the remainders: ${steps.join(', ')} (first to last)` : `Subtract the biggest powers of 2 that fit: \\(${placeSum(bin(x.n)).join(' + ')} = ${x.n}\\)`,
      x.n <= 255 ? `Read the remainders from the last to the first: \\(${bin(x.n)}\\)` : `Put a 1 in each of those places and 0 elsewhere: \\(${bin(x.n)}\\)`,
      `Pad to ${w} digits: \\(${bTex(s)}\\)`];
    return { prompt, answer: digitsAns(s, 2, true, w), solution: fin(lines, bTex(s)) };
  },
};

// ------------------------------------------------------------------ A10.hex-dec
const HV = 'ABCDEF';
// First line of a hex → decimal solution, from the digits shown: the place values used and the letter digits' values.
function hexIntro(ds) {
  const pv = ds.map((_, i) => 16 ** (ds.length - 1 - i)).reverse().join(', ');
  const letters = [...new Set(ds.filter((d) => /[A-F]/.test(d)))].map((d) => `${d} = ${parseInt(d, 16)}`);
  return `Place values from the right: ${pv}${letters.length ? `; ${letters.join(', ')}` : ''}`;
}
const gHexDec = {
  version: 1,
  inputs: 'L1–2 {h: string (hex digits, upper case)} (hex → decimal); L3–4 {n: int, ctx?: "address"|"colour"} (decimal → hex; answer has as many digits as n needs in hex, no leading zeros)',
  draw(L, r) {
    if (L === 1) return { h: int(r, 0, 1) ? choose(r, HV.split('')) : hex(int(r, 16, 31)) };
    if (L === 2) return { h: hex(int(r, 32, 255)) };
    if (L === 3) return { n: int(r, 0, 1) ? int(r, 16, 255) : int(r, 256, 4095) };
    return int(r, 0, 1) ? { n: int(r, 4096, 65535), ctx: 'address' } : { n: int(r, 16, 255), ctx: 'colour' };
  },
  build(L, x) {
    if (x.h !== undefined) {
      const v = parseInt(x.h, 16); const ds = x.h.split('');
      const terms = ds.map((d, i) => `${parseInt(d, 16)} \\times ${16 ** (ds.length - 1 - i)}`);
      return { prompt: `Convert \\(${hTex(x.h)}\\) to decimal.`, answer: ans(String(v), String(v)),
        solution: fin([hexIntro(ds), `\\(${terms.join(' + ')} = ${v}\\)`], String(v)) };
    }
    const s = hex(x.n); const parts = []; let q = x.n; while (q > 0) { parts.push(q % 16); q = Math.floor(q / 16); }
    const prompt = x.ctx === 'address' ? `A memory address is \\(${x.n}\\) in decimal. Write it in hexadecimal.`
      : x.ctx === 'colour' ? `A colour channel has the value \\(${x.n}\\). Write it in hexadecimal (2 digits).` : `Convert the decimal number \\(${x.n}\\) to hexadecimal.`;
    return { prompt, answer: digitsAns(s, 16),
      solution: fin([`Divide by 16 again and again; the remainders are ${parts.join(', ')} (first to last)`, `Write remainders 10–15 as A–F and read from the last to the first: \\(${hTex(s)}\\)`], hTex(s)) };
  },
};

// ------------------------------------------------------------------ A10.bin-hex
const gBinHex = {
  version: 1,
  inputs: '{dir: "b2h"|"h2b", s: string (the number shown: binary digits for b2h, upper-case hex for h2b), ctx?: "register"|"status"} (b2h answer: hex digits, no leading zeros; h2b answer: 4 binary digits per hex digit, leading zeros kept)',
  draw(L, r) {
    const dir = choose(r, ['b2h', 'h2b']);
    if (L === 1) return dir === 'b2h' ? { dir, s: bin(int(r, 1, 15), 4) } : { dir, s: hex(int(r, 1, 15)) };
    if (L === 2) return dir === 'b2h' ? { dir, s: bin(int(r, 16, 255), 8) } : { dir, s: hex(int(r, 16, 255)) };
    if (L === 3) return dir === 'b2h' ? { dir, s: pick(r, () => bin(int(r, 16, 65535)), (t) => t.length % 4 !== 0) } : { dir, s: hex(int(r, 256, 65535)) };
    return dir === 'b2h' ? { dir, s: bin(int(r, 16, 255), 8), ctx: 'status' } : { dir, s: hex(int(r, 4096, 65535)), ctx: 'register' };
  },
  build(L, x) {
    if (x.dir === 'b2h') {
      const v = parseInt(x.s, 2); const h = hex(v); const pad = bin(v, 4 * h.length); const groups = pad.match(/.{4}/g);
      const prompt = x.ctx ? `A status byte reads \\(${bTex(x.s)}\\). Write it in hexadecimal.` : `Convert \\(${bTex(x.s)}\\) to hexadecimal.`;
      return { prompt, answer: digitsAns(h, 16),
        solution: fin([`Split into groups of 4 from the right${pad.length > x.s.length ? ', adding zeros at the left' : ''}: ${groups.join(' ')}`, `Each group is one hex digit: ${groups.map((g) => `${g} = ${hex(parseInt(g, 2))}`).join(', ')}`], hTex(h)) };
    }
    const b = x.s.split('').map((d) => bin(parseInt(d, 16), 4)).join('');
    const prompt = x.ctx ? `A register holds \\(\\text{0x${x.s}}\\) (hexadecimal). Write the value in binary, 4 bits for each hex digit.` : `Convert \\(${hTex(x.s)}\\) to binary. Write 4 binary digits for each hex digit.`;
    return { prompt, answer: digitsAns(b, 2, false, b.length),
      solution: fin([`Each hex digit becomes 4 binary digits: ${x.s.split('').map((d) => `${d} = ${bin(parseInt(d, 16), 4)}`).join(', ')}`, `Join them: \\(${bTex(b)}\\)`], bTex(b)) };
  },
};

// ------------------------------------------------------------------ A10.bin-add
// The columns that carry, worked from the inputs: "column 1: 1 + 1 = 10, write 0 carry 1; …" (column 1 = units).
function carryLine(a, b) {
  const w = a.length; const out = []; let c = 0;
  for (let i = 1; i <= w; i++) {
    const p = +a[w - i], q = +b[w - i]; const t = p + q + c; const nc = t >> 1;
    if (c || nc) out.push(`column ${i}: ${[p, q, ...(c ? [1] : [])].join(' + ')} = ${nc ? (t & 1 ? '11' : '10') : String(t)}${nc ? `, write ${t & 1} carry 1` : ''}`);
    c = nc;
  }
  if (c) out.push(`the last carry 1 goes into column ${w + 1}`);
  return `Add column by column from the right (column 1 is the units). Columns with a carry: ${out.join('; ')}`;
}
const gBinAdd = {
  version: 1,
  inputs: '{a: string, b: string (binary, both padded to the same width w), hex?: [string, string] (L4: the numbers were given in hex)} (answer: a + b in binary, padded with leading zeros to w + 1 digits)',
  draw(L, r) {
    const w = [4, 8, 12, 8][L - 1];
    const carries = (a, b) => { let c = 0, n = 0; for (let i = 0; i < w; i++) { const s = ((a >> i) & 1) + ((b >> i) & 1) + c; c = s >> 1; n += c; } return n; };
    const [a, b] = pick(r, () => [int(r, 1, 2 ** w - 1), int(r, 1, 2 ** w - 1)], ([p, q]) => carries(p, q) >= (L === 1 ? 1 : 2));
    if (L === 4 && int(r, 0, 1)) return { a: bin(a, w), b: bin(b, w), hex: [hex(a, 2), hex(b, 2)] };
    return { a: bin(a, w), b: bin(b, w) };
  },
  build(L, x) {
    const w = x.a.length; const s = bin(parseInt(x.a, 2) + parseInt(x.b, 2), w + 1);
    const lines = [];
    if (x.hex) lines.push(`Change each hex digit to 4 bits: \\(${hTex(x.hex[0])} = ${bTex(x.a)}\\), \\(${hTex(x.hex[1])} = ${bTex(x.b)}\\)`);
    lines.push(carryLine(x.a, x.b), `\\(${bTex(x.a)} + ${bTex(x.b)} = ${bTex(s)}\\)`);
    const prompt = x.hex ? `Add \\(\\text{0x${x.hex[0]}}\\) and \\(\\text{0x${x.hex[1]}}\\) (two bytes in hexadecimal). Give the sum in binary with ${w + 1} digits.`
      : `Work out \\(${bTex(x.a)} + ${bTex(x.b)}\\). Give the answer in binary with ${w + 1} digits (use leading zeros).`;
    return { prompt, answer: digitsAns(s, 2, false, w + 1), solution: fin(lines, bTex(s)) };
  },
};

export const gens = { 'A10.bin-to-dec': gBinToDec, 'A10.dec-to-bin': gDecToBin, 'A10.hex-dec': gHexDec, 'A10.bin-hex': gBinHex, 'A10.bin-add': gBinAdd };

// ------------------------------------------------------------------ A10.fp-hex-add
const fpHexAdd = {
  version: 1,
  inputs: '{h: string (upper-case hex, 2 or 4 digits), add: string (binary number added, no leading zeros), ctx?: "counter"}',
  draw(L, r) {
    if (L === 1) return { h: hex(int(r, 16, 254), 2), add: '1' };
    if (L === 2) return pick(r, () => ({ h: hex(int(r, 16, 255), 2), add: bin(int(r, 2, 15)) }), (u) => parseInt(u.h, 16) + parseInt(u.add, 2) <= 511);
    const h = hex(int(r, 4096, 65000), 4);
    return { h, add: bin(int(r, 16, 255)), ...(L === 4 ? { ctx: 'counter' } : {}) };
  },
  build(L, x) {
    const v = parseInt(x.h, 16), w = 4 * x.h.length, b = bin(v, w), a = bin(parseInt(x.add, 2), w);
    const sum = v + parseInt(x.add, 2); const sb = bin(sum, w + 1);
    const prompt = x.ctx ? `A 16-bit counter reads \\(\\text{0x${x.h}}\\). It goes up by \\(${bTex(x.add)}\\). What is the new value, in decimal?`
      : `Convert \\(\\text{0x${x.h}}\\) to binary, add \\(${bTex(x.add)}\\), and give the result in decimal.`;
    const steps = [
      { prompt: `Write \\(\\text{0x${x.h}}\\) in binary (4 bits per hex digit).`, subskill: 'A10.bin-hex', answer: digitsAns(b, 2, false, w) },
      { prompt: `Work out \\(${bTex(b)} + ${bTex(a)}\\) with ${w + 1} digits.`, subskill: 'A10.bin-add', answer: digitsAns(sb, 2, false, w + 1) },
      { prompt: `Convert \\(${bTex(sb)}\\) to decimal.`, subskill: 'A10.bin-to-dec', answer: ans(String(sum), String(sum)) },
    ];
    return { prompt, steps, answer: ans(String(sum), String(sum)),
      solution: [`\\(\\text{0x${x.h}} = ${bTex(b)}\\)`, `\\(${bTex(b)} + ${bTex(a)} = ${bTex(sb)}\\)`, `\\(${bTex(sb)} = ${sum}\\)`, `Answer: \\(${sum}\\)`] };
  },
};
export const fullProblems = { 'A10.fp-hex-add': fpHexAdd };
