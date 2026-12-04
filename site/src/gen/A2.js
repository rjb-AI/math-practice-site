// A2 Factors and multiples — generators (Contract §3). Levels from Topic Map v5.1, A2 Levels line:
// L1 numbers ≤ 50 → L2 ≤ 200 → L3 ≤ 1 000, three numbers for HCF/LCM → L4 from prime factorisations, one-line context.
import { int, choose, pick } from '../core/rng.js';
import { gcd, lcm } from '../core/num.js';

const m = (t) => `\\(${t}\\)`;
const nf = (n) => { const s = String(n); return s.length >= 4 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,') : s; };
const ans = (v) => ({ value: String(v), display: nf(v) });
const join = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
export function factorise(n) { const f = []; let x = n; for (let p = 2; p * p <= x; p++) while (x % p === 0) { const e = f.find((y) => y[0] === p); if (e) e[1]++; else f.push([p, 1]); x /= p; } if (x > 1) { const e = f.find((y) => y[0] === x); if (e) e[1]++; else f.push([x, 1]); } return f; }
const isPrime = (n) => n >= 2 && factorise(n).length === 1 && factorise(n)[0][1] === 1;
const omega = (n) => factorise(n).reduce((a, [, e]) => a + e, 0);
const pfTex = (n) => factorise(n).map(([p, e]) => (e > 1 ? `${p}^{${e}}` : `${p}`)).join(' \\times ');
const hcfA = (xs) => xs.reduce(gcd); const lcmA = (xs) => xs.reduce(lcm);
const divisors = (n) => { const d = []; for (let i = 1; i <= n; i++) if (n % i === 0) d.push(i); return d; };
// prime-factorise pattern: primes 2, 3, 5 always, then every prime above 5 that divides n, in increasing order
export function pfPattern(n) {
  const ps = [2, 3, 5, ...factorise(n).map(([p]) => p).filter((p) => p > 5)];
  const ex = ps.map((p) => { let e = 0, x = n; while (x % p === 0) { x /= p; e++; } return e; });
  return { ps, ex, pattern: ps.map((p) => `${p}^_`).join(' × '), filled: ps.map((p, i) => `${p}^{${ex[i]}}`).join(' \\times ') };
}
function ladder(n) { const out = []; let x = n; for (const [p, e] of factorise(n)) for (let i = 0; i < e; i++) { out.push(`${nf(x)} \\div ${p} = ${nf(x / p)}`); x /= p; } return out; }

export const gens = {};

// ------------------------------------------------------------------ A2.divisibility
const DIVS = [2, 3, 4, 5, 6, 9, 10];
const DV_CTX = ['', 'A batch of {n} bolts is to be packed into equal bags with none left over.', 'A cable of {n} mm is to be cut into equal whole-mm pieces.', '{n} people are to be split into equal teams.'];
const RANGES = [[10, 50], [51, 200], [201, 1000], [1001, 9999]];
gens['A2.divisibility'] = {
  version: 1,
  inputs: '{n: int, ctx: int (0 bare; ≥1 context sentence, L4)} → which of 2, 3, 4, 5, 6, 9, 10 divide n exactly',
  draw(L, r) {
    const [lo, hi] = RANGES[L - 1];
    return pick(r, (q) => ({ n: int(q, lo, hi), ctx: L === 4 ? int(q, 1, 3) : 0 }), (x) => DIVS.some((d) => x.n % d === 0) && (L === 1 || DIVS.filter((d) => x.n % d === 0).length >= 2 || x.n % 3 === 0));
  },
  build(L, { n, ctx }) {
    const yes = DIVS.filter((d) => n % d === 0); const ds = String(n).split('').map(Number); const s = ds.reduce((a, b) => a + b, 0); const last2 = n % 100;
    const yn = (d) => `${d} ${n % d === 0 ? 'yes' : 'no'}`;
    const pre = ctx ? DV_CTX[ctx].replace('{n}', m(nf(n))) + ' ' : '';
    return { prompt: `${pre}Which of \\(2, 3, 4, 5, 6, 9\\) and \\(10\\) divide ${m(nf(n))} exactly? Choose all that apply.`,
      answer: { value: yes.map(String), display: yes.join(',\\ '), params: { options: DIVS.map(String) } },
      solution: [
        `Last digit ${m(n % 10)}: ${yn(2)}, ${yn(5)}, ${yn(10)}. Last two digits ${m(last2)}: ${yn(4)}.`,
        `Digit sum ${m(`${ds.join(' + ')} = ${s}`)}: ${yn(3)}, ${yn(9)}.`,
        `${m(6)} needs both ${m(2)} and ${m(3)}: ${n % 6 === 0 ? 'yes' : 'no'}.`,
        `Answer: ${m(yes.join(',\\ '))}`] };
  },
};

// ------------------------------------------------------------------ A2.list-factors
gens['A2.list-factors'] = {
  version: 1,
  inputs: '{n: int, ctx: int (0 bare; 1 = team-size context, L4)} → every positive factor of n (including 1 and n)',
  draw(L, r) {
    if (L === 4) return pick(r, (q) => ({ n: int(q, 60, 500), ctx: 1 }), (x) => divisors(x.n).length >= 8 && divisors(x.n).length <= 24);
    const [lo, hi] = [[4, 50], [51, 200], [201, 1000]][L - 1]; const prime = r() < 0.1;
    return pick(r, (q) => ({ n: int(q, lo, hi), ctx: 0 }), (x) => (prime ? isPrime(x.n) : divisors(x.n).length >= 4 && divisors(x.n).length <= 20));
  },
  build(L, { n, ctx }) {
    const d = divisors(n); const pairs = d.filter((x) => x * x <= n).map((x) => `${x} \\times ${nf(n / x)}`);
    const prompt = ctx ? `A crew of ${m(n)} people is split into equal teams. List every possible team size (including ${m(1)} and ${m(n)}).` : `List all the factors of ${m(nf(n))}.`;
    return { prompt, answer: { value: d.map(String), display: d.map(nf).join(',\\ ') },
      solution: [`Find factor pairs, testing ${m(1)}, ${m(2)}, ${m(3)}, … until the pairs meet:`, m(pairs.join(',\\ ')), `Answer: ${m(d.map(nf).join(',\\ '))}`] };
  },
};

// ------------------------------------------------------------------ A2.prime-test
const PT_OPT = ['prime', 'not prime'];
gens['A2.prime-test'] = {
  version: 1,
  inputs: '{n: int, ctx: int (0 bare; 1 = code-number context, L4)} → "prime" if n is prime, else "not prime" (1 is not prime)',
  draw(L, r) {
    const [lo, hi] = [[1, 50], [51, 200], [201, 1000], [1001, 2000]][L - 1]; const want = r();
    return pick(r, (q) => ({ n: int(q, lo, hi), ctx: L === 4 ? 1 : 0 }), (x) => {
      if (want < 0.45) return isPrime(x.n);
      if (L === 1 && want < 0.52) return x.n === 1;
      // traps: odd, not a multiple of 3 or 5, so the quick tests don't settle it
      if (want < 0.8 && L >= 2) return !isPrime(x.n) && x.n % 2 && x.n % 3 && x.n % 5;
      return !isPrime(x.n) && x.n !== 1;
    });
  },
  build(L, { n, ctx }) {
    const v = isPrime(n) ? 'prime' : 'not prime'; const prompt = ctx ? `A part has code number ${m(nf(n))}. Is ${m(nf(n))} prime?` : `Is ${m(nf(n))} prime?`;
    const lim = Math.floor(Math.sqrt(n)); const ps = []; for (let p = 2; p <= lim; p++) if (isPrime(p)) ps.push(p);
    let sol;
    if (n === 1) sol = [`${m(1)} has only one factor (itself).`, 'A prime has exactly two factors, so 1 is not prime.'];
    else if (v === 'prime') sol = [`Test primes up to ${m(`\\sqrt{${nf(n)}}`)} ${ps.length ? `(${m(ps.join(', '))})` : ''}.`, `${ps.length ? 'None of them divides' : 'Nothing below it to test, so only 1 and itself divide'} ${m(nf(n))}, so it has exactly two factors.`];
    else { const p = factorise(n)[0][0]; sol = [`Test primes ${m(2)}, ${m(3)}, ${m(5)}, … up to ${m(`\\sqrt{${nf(n)}}`)}.`, `${m(`${nf(n)} = ${p} \\times ${nf(n / p)}`)}, so it has more than two factors.`]; }
    return { prompt, answer: { value: v, display: `\\text{${v}}`, params: { options: PT_OPT } }, solution: [...sol, `Answer: ${v}`] };
  },
};

// ------------------------------------------------------------------ A2.prime-factorise
gens['A2.prime-factorise'] = {
  version: 1,
  inputs: '{n: int} → exponents of each prime in the pattern: 2, 3, 5 always, then each prime > 5 dividing n, increasing (0 when the prime does not divide n)',
  draw(L, r) {
    const [lo, hi] = [[8, 50], [51, 200], [201, 1000], [1001, 5000]][L - 1];
    return pick(r, (q) => ({ n: int(q, lo, hi) }), (x) => { const f = factorise(x.n); const big = Math.max(...f.map(([p]) => p));
      return omega(x.n) >= (L >= 3 ? 4 : 3) && big <= [13, 19, 31, 31][L - 1] && (L < 4 || f.length >= 3); });
  },
  build(L, { n }) {
    const P = pfPattern(n); const lad = ladder(n);
    return { prompt: `Write ${m(nf(n))} as a product of prime factors in index form. Enter ${m(0)} for a prime that is not a factor.`,
      answer: { value: { boxes: P.ex.map(String) }, display: P.filled, params: { pattern: P.pattern } },
      solution: [`Divide by primes, smallest first: ${m(lad.join(',\\ '))}`, `So ${m(`${nf(n)} = ${pfTex(n)}`)}`, `Answer: ${m(P.filled)}`] };
  },
};

// ------------------------------------------------------------------ A2.hcf and A2.lcm
const fromPrimes = (q, maxN) => pick(q, (z) => { const ex = [int(z, 0, 4), int(z, 0, 3), int(z, 0, 2), int(z, 0, 1), z() < 0.2 ? 1 : 0]; return [2, 3, 5, 7, 11].reduce((a, p, i) => a * p ** ex[i], 1); }, (n) => n >= 6 && n <= maxN && omega(n) >= 2);
function hlSolution(nums, kind) {
  const all = [...new Set(nums.flatMap((n) => factorise(n).map(([p]) => p)))].sort((a, b) => a - b);
  const pw = (n, p) => { let e = 0; while (n % p === 0) { n /= p; e++; } return e; };
  const lines = [nums.map((n) => m(`${nf(n)} = ${pfTex(n)}`)).join(', ')];
  if (kind === 'hcf') { const common = all.filter((p) => nums.every((n) => n % p === 0)); const parts = common.map((p) => { const e = Math.min(...nums.map((n) => pw(n, p))); return e > 1 ? `${p}^{${e}}` : `${p}`; });
    lines.push(`Take each prime that is in every number, with its lowest power: ${m(parts.join(' \\times ') || '1')}`); }
  else { const parts = all.map((p) => { const e = Math.max(...nums.map((n) => pw(n, p))); return e > 1 ? `${p}^{${e}}` : `${p}`; });
    lines.push(`Take every prime that appears, with its highest power: ${m(parts.join(' \\times '))}`); }
  return lines;
}
const listTex = (nums) => join(nums.map((n) => m(nf(n))));
function hlDraw(kind) {
  return (L, r) => {
    if (L <= 2) { const hi = L === 1 ? 50 : 200; return pick(r, (q) => ({ nums: [int(q, 4, hi), int(q, 4, hi)], form: 'plain' }), (x) => { const [a, b] = x.nums; const h = gcd(a, b);
      return a !== b && h >= 2 && (kind === 'hcf' ? h < Math.min(a, b) : lcm(a, b) < a * b && lcm(a, b) !== Math.max(a, b)); }); }
    if (L === 3) return pick(r, (q) => { const h = int(q, 2, 40); return { nums: [h * int(q, 2, 25), h * int(q, 2, 25), h * int(q, 2, 25)], form: 'plain' }; }, (x) => { const h = hcfA(x.nums);
      if (x.nums.some((n) => n < 10 || n > 1000)) return false;
      return new Set(x.nums).size === 3 && h >= 2 && h < Math.min(...x.nums) && (kind === 'hcf' || (lcmA(x.nums) <= 10000 && lcmA(x.nums) > Math.max(...x.nums))); });
    if (kind === 'lcm' && r() < 0.5) return pick(r, (q) => ({ nums: [int(q, 6, 40), int(q, 6, 40)], form: 'bus' }), (x) => x.nums[0] !== x.nums[1] && gcd(...x.nums) >= 2 && lcm(...x.nums) !== Math.max(...x.nums) && lcm(...x.nums) <= 240);
    return pick(r, (q) => ({ nums: [fromPrimes(q, 50000), fromPrimes(q, 50000)], form: 'factorised' }), (x) => x.nums[0] !== x.nums[1] && gcd(...x.nums) >= 2 && (kind === 'lcm' || gcd(...x.nums) < Math.min(...x.nums)));
  };
}
function hlBuild(kind) {
  return (L, { nums, form }) => {
    const v = kind === 'hcf' ? hcfA(nums) : lcmA(nums); const name = kind === 'hcf' ? 'highest common factor (HCF)' : 'lowest common multiple (LCM)';
    let prompt;
    if (form === 'bus') prompt = `Two buses leave a depot together. One leaves every ${m(nums[0])} minutes and the other every ${m(nums[1])} minutes. After how many minutes do they next leave together?`;
    else if (form === 'factorised') prompt = `${m(`A = ${pfTex(nums[0])}`)} and ${m(`B = ${pfTex(nums[1])}`)}. Find the ${name} of ${m('A')} and ${m('B')}. Give it as an ordinary number.`;
    else prompt = `Find the ${name} of ${listTex(nums)}.`;
    const sol = hlSolution(nums, kind);
    if (form === 'factorised') sol[0] = `${m(`A = ${pfTex(nums[0])} = ${nf(nums[0])}`)}, ${m(`B = ${pfTex(nums[1])} = ${nf(nums[1])}`)}`;
    sol.push(`${kind === 'hcf' ? 'HCF' : 'LCM'} ${m(`= ${nf(v)}`)}`);
    return { prompt, answer: ans(v), solution: [...sol, `Answer: ${m(nf(v))}`] };
  };
}
gens['A2.hcf'] = { version: 1, inputs: '{nums: int[] (2 or 3 numbers), form: "plain"|"factorised" (L4: shown as prime factorisations A and B)} → HCF of nums', draw: hlDraw('hcf'), build: hlBuild('hcf') };
gens['A2.lcm'] = { version: 1, inputs: '{nums: int[] (2 or 3 numbers), form: "plain"|"factorised"|"bus" (L4: factorisations, or bus intervals in minutes)} → LCM of nums', draw: hlDraw('lcm'), build: hlBuild('lcm') };

// ------------------------------------------------------------------ full problem A2.fp-hcf-lcm
export const fullProblems = {
  'A2.fp-hcf-lcm': {
    version: 1,
    inputs: '{a: int, b: int} → prime-factorise a, prime-factorise b, HCF(a, b), LCM(a, b); answer parts {a: HCF, b: LCM}',
    draw(L, r) {
      const [lo, hi] = [[12, 50], [51, 200], [201, 1000], [500, 2000]][L - 1];
      return pick(r, (q) => ({ a: int(q, lo, hi), b: int(q, lo, hi) }), ({ a, b }) => {
        const big = Math.max(...factorise(a).concat(factorise(b)).map(([p]) => p)); const h = gcd(a, b);
        return a < b && h >= 2 && h < a && b % a !== 0 && omega(a) >= 3 && omega(b) >= 3 && big <= (L <= 2 ? 13 : 31) && (L < 4 || new Set([...factorise(a), ...factorise(b)].map(([p]) => p)).size >= 3);
      });
    },
    build(L, { a, b }) {
      const h = gcd(a, b), l = lcm(a, b); const Pa = pfPattern(a), Pb = pfPattern(b);
      const pfStep = (n, P) => ({ prompt: `${m(nf(n))} as a product of primes in index form (enter ${m(0)} for a prime that is not a factor)`, subskill: 'A2.prime-factorise',
        answer: { value: { boxes: P.ex.map(String) }, display: P.filled, params: { pattern: P.pattern } } });
      return {
        prompt: `Find the highest common factor (HCF) and the lowest common multiple (LCM) of ${m(nf(a))} and ${m(nf(b))}.`,
        steps: [pfStep(a, Pa), pfStep(b, Pb), { prompt: `HCF of ${m(nf(a))} and ${m(nf(b))}`, subskill: 'A2.hcf', answer: ans(h) }, { prompt: `LCM of ${m(nf(a))} and ${m(nf(b))}`, subskill: 'A2.lcm', answer: ans(l) }],
        answer: { value: { a: String(h), b: String(l) }, display: `\\text{HCF } ${nf(h)},\\ \\text{LCM } ${nf(l)}`,
          params: { type: 'parts', parts: { a: { type: 'integer', label: 'HCF' }, b: { type: 'integer', label: 'LCM' } } } },
        solution: [...hlSolution([a, b], 'hcf'), hlSolution([a, b], 'lcm')[1], `HCF ${m(`= ${nf(h)}`)}, LCM ${m(`= ${nf(l)}`)}`, `Answer: HCF ${m(nf(h))}, LCM ${m(nf(l))}`],
      };
    },
  },
};
