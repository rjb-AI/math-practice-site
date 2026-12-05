// Expression answers: value by evaluation at sample points, form by the shape of the parsed tree.
// Needs the math.js instance (vendor/mathjs/mathjs.js), passed in by ./index.js after a lazy import.
import { Fr, Unreadable, gcdB, isqrt, squareFree } from './num.js';
import { normalise } from './normalise.js';

const CONSTS = new Set(['pi', 'e', 'Infinity']);
const NOT_EXACT = { notExact: true };
const UNDEF = { undef: true };

// ---------- parsing ----------
export function parseExpected(math, value, fns = []) {
  const { text } = normalise(String(value), { logIsLn: true, fns });
  return math.parse(text);
}
export function parseInput(math, value, fns = []) {
  const { text, lhs } = normalise(String(value), { logIsLn: false, fns });
  try { return { node: math.parse(text), lhs }; } catch (e) { throw new Unreadable("Can't read this."); }
}

// ---------- tree helpers ----------
export const strip = (n) => { while (n && n.type === 'ParenthesisNode') n = n.content; return n; };
const isOp = (n, fn) => n && n.type === 'OperatorNode' && n.fn === fn;
export function varsOf(n, out = new Set()) {
  n = strip(n);
  if (!n) return out;
  if (n.type === 'SymbolNode') { if (!CONSTS.has(n.name)) out.add(n.name); return out; }
  if (n.type === 'FunctionNode') { n.args.forEach((a) => varsOf(a, out)); return out; }
  if (n.type === 'OperatorNode') n.args.forEach((a) => varsOf(a, out));
  return out;
}
const hasVars = (n) => varsOf(n).size > 0;
const isConstNode = (n) => strip(n) && strip(n).type === 'ConstantNode';
const constVal = (n) => { const s = strip(n); return s.type === 'ConstantNode' ? s.value : NaN; };
// integer constant, allowing a unary minus: 3, -3
function intOf(n) {
  n = strip(n);
  if (n.type === 'ConstantNode' && Number.isInteger(n.value)) return BigInt(n.value);
  if (isOp(n, 'unaryMinus')) { const v = intOf(n.args[0]); return v === null ? null : -v; }
  return null;
}

// ---------- evaluation ----------
// Exact evaluation with fractions (no √, π, e, trig, logs, or non-whole powers).
function exEval(n, scope) {
  switch (n.type) {
    case 'ParenthesisNode': return exEval(n.content, scope);
    case 'ConstantNode': {
      const s = String(n.value); if (/e/i.test(s)) throw NOT_EXACT; return new Fr(s);
    }
    case 'SymbolNode': if (n.name in scope) return scope[n.name]; throw NOT_EXACT;
    case 'FunctionNode': if (n.fn.name === 'abs' && n.args.length === 1) return exEval(n.args[0], scope).abs(); throw NOT_EXACT;
    case 'OperatorNode': {
      const a = n.args.map((x) => exEval(x, scope));
      switch (n.fn) {
        case 'add': return a[0].add(a[1]);
        case 'subtract': return a[0].sub(a[1]);
        case 'multiply': return a.reduce((p, q) => p.mul(q));
        case 'divide': if (a[1].n === 0n) throw UNDEF; return a[0].div(a[1]);
        case 'unaryMinus': return a[0].neg();
        case 'unaryPlus': return a[0];
        case 'pow': {
          if (a[1].d !== 1n || a[1].abs().valueOf() > 60) throw NOT_EXACT;
          if (a[0].n === 0n && a[1].s < 0n) throw UNDEF;
          return a[0].pow(a[1]);
        }
        default: throw NOT_EXACT;
      }
    }
    default: throw NOT_EXACT;
  }
}
function rng(seed) { // mulberry32: fixed seed, so a verdict never depends on luck
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const DENS = [7, 11, 13, 17, 19]; // fractional points: removable poles (x = 1, x = −2 …) are never hit
const unitStep = (t) => (t >= 0 ? 1 : 0);
const closeEnough = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

/**
 * Are two parsed expressions equal? 8 sample points; a point where the expected side is undefined is
 * redrawn (up to 20 draws); a point where only the typed side is undefined makes it wrong.
 * Exact mode (fractions) unless either side has √, π, e, trig, logs or a non-whole power; then floats to 1 part in 10⁹.
 */
export function equivalent(math, eNode, iNode, { extraScope = {}, positive = false } = {}) {
  const vars = [...new Set([...varsOf(eNode), ...varsOf(iNode)])].sort();
  const R = rng(0x5eed + vars.length);
  let exact = true;
  let good = 0, draws = 0;
  // exact pass
  while (exact && good < 8 && draws < 20) {
    draws++;
    const scope = {};
    for (const v of vars) { const d = DENS[Math.floor(R() * DENS.length)]; let k = Math.floor(R() * 81) - 40; if (k % d === 0) k += 1; if (positive && k < 0) k = -k; scope[v] = new Fr(k, d); }
    let ev, iv;
    try { ev = exEval(eNode, scope); } catch (e) { if (e === NOT_EXACT) { exact = false; break; } if (e === UNDEF) continue; throw e; }
    try { iv = exEval(iNode, scope); } catch (e) { if (e === NOT_EXACT) { exact = false; break; } if (e === UNDEF) return { equal: false, undefinedInput: true }; throw e; }
    if (!ev.equals(iv)) return { equal: false };
    good++;
  }
  if (exact) return { equal: good >= 3, points: good, mode: 'exact' };
  // float pass
  const ce = eNode.compile(), ci = iNode.compile();
  good = 0; draws = 0;
  while (good < 8 && draws < 20) {
    draws++;
    const scope = { u: unitStep, ...extraScope };
    // odd draws: every letter positive (so √x and ln x get points); even draws: sign patterns with negatives
    // every sign pattern, all-negative included, cycles through the even draws (mask = draws/2 mod 2^n)
    const mask = (draws >> 1) % (2 ** Math.min(vars.length, 8));
    vars.forEach((v, j) => { const neg = !positive && draws % 2 === 0 && ((mask >> j) & 1) === 1; scope[v] = (neg ? -1 : 1) * (0.15 + R() * 3); });
    let ev, iv;
    try { ev = ce.evaluate(scope); } catch (e) { continue; }
    if (typeof ev !== 'number' || !Number.isFinite(ev)) continue;
    try { iv = ci.evaluate(scope); } catch (e) { return { equal: false, undefinedInput: true }; }
    if (typeof iv !== 'number' || !Number.isFinite(iv)) return { equal: false, undefinedInput: true };
    if (!closeEnough(ev, iv)) return { equal: false };
    good++;
  }
  return { equal: good >= 3, points: good, mode: 'float' };
}

// ---------- polynomials (for form checks) ----------
// A polynomial is a Map from monomial key ("x^2 y^1") to {m: {x: 2, y: 1}, c: Fraction}.
const mkey = (m) => Object.keys(m).sort().map((v) => `${v}^${m[v]}`).join(' ');
const P = {
  constant(c) { const p = new Map(); if (c.n !== 0n) p.set('', { m: {}, c }); return p; },
  variable(v) { return new Map([[mkey({ [v]: 1 }), { m: { [v]: 1 }, c: new Fr(1) }]]); },
  add(a, b, sg = 1) {
    const p = new Map([...a].map(([k, t]) => [k, { m: t.m, c: t.c }]));
    for (const [k, t] of b) {
      const c = (p.get(k)?.c || new Fr(0)).add(sg > 0 ? t.c : t.c.neg());
      if (c.n === 0n) p.delete(k); else p.set(k, { m: t.m, c });
    }
    return p;
  },
  mul(a, b) {
    let p = new Map();
    for (const [, s] of a) for (const [, t] of b) {
      const m = { ...s.m }; for (const v in t.m) m[v] = (m[v] || 0) + t.m[v];
      p = P.add(p, new Map([[mkey(m), { m, c: s.c.mul(t.c) }]]));
    }
    return p;
  },
  scale(a, c) { return P.mul(a, P.constant(c)); },
};
// Polynomial with rational coefficients, or null if the tree isn't one.
export function toPoly(n) {
  n = strip(n);
  switch (n.type) {
    case 'ConstantNode': { const s = String(n.value); if (/e/i.test(s)) return null; return P.constant(new Fr(s)); }
    case 'SymbolNode': return CONSTS.has(n.name) ? null : P.variable(n.name);
    case 'OperatorNode': {
      if (n.fn === 'unaryMinus') { const a = toPoly(n.args[0]); return a && P.scale(a, new Fr(-1)); }
      if (n.fn === 'unaryPlus') return toPoly(n.args[0]);
      const a = n.args.map(toPoly); if (a.some((x) => !x)) return null;
      if (n.fn === 'add') return P.add(a[0], a[1]);
      if (n.fn === 'subtract') return P.add(a[0], a[1], -1);
      if (n.fn === 'multiply') return a.reduce(P.mul);
      if (n.fn === 'divide') { const d = a[1]; if (d.size !== 1 || !d.has('')) return null; return P.scale(a[0], new Fr(1).div(d.get('').c)); }
      if (n.fn === 'pow') {
        const e = a[1]; if (e.size > 1 || (e.size === 1 && !e.has(''))) return null;
        const k = e.size ? e.get('').c : new Fr(0); if (k.d !== 1n || k.s < 0n || k.valueOf() > 30) return null;
        let r = P.constant(new Fr(1)); for (let i = 0; i < k.valueOf(); i++) r = P.mul(r, a[0]); return r;
      }
      return null;
    }
    default: return null;
  }
}
const pvars = (p) => { const s = new Set(); for (const [, t] of p) Object.keys(t.m).forEach((v) => s.add(v)); return [...s].sort(); };
const tdeg = (t) => Object.values(t.m).reduce((a, b) => a + b, 0);
// Univariate coefficient array (index = power) for variable v, others must be absent.
function uni(p, v) {
  const c = [];
  for (const [, t] of p) { const k = t.m[v] || 0; c[k] = (c[k] || new Fr(0)).add(t.c); }
  for (let i = 0; i < c.length; i++) if (!c[i]) c[i] = new Fr(0);
  while (c.length && c[c.length - 1].n === 0n) c.pop();
  return c;
}
const udeg = (c) => c.length - 1;
function urem(a, b) {
  a = a.slice();
  while (a.length >= b.length && a.length) {
    const f = a[a.length - 1].div(b[b.length - 1]); const s = a.length - b.length;
    for (let i = 0; i < b.length; i++) a[s + i] = a[s + i].sub(f.mul(b[i]));
    a.pop(); while (a.length && a[a.length - 1].n === 0n) a.pop();
  }
  return a;
}
function ugcdDeg(a, b) {
  while (b.length) { const r = urem(a, b); a = b; b = r; }
  return udeg(a);
}
const contentOf = (p) => { let g = 0n; for (const [, t] of p) g = gcdB(g, t.c.n); return g; };
const allInt = (p) => [...p.values()].every((t) => t.c.d === 1n);
function commonMonomial(p) {
  const vs = pvars(p);
  return vs.some((v) => [...p.values()].every((t) => (t.m[v] || 0) > 0));
}
function divisors(n) {
  n = n < 0n ? -n : n; if (n === 0n || n > 10n ** 12n) return null;
  const out = [];
  for (let k = 1n; k * k <= n; k++) if (n % k === 0n) { out.push(k); if (k * k !== n) out.push(n / k); }
  return out;
}
function hasRationalRoot(c) { // c: integer coefficients (Fractions with d = 1)
  if (c[0].n === 0n) return true;
  const ps = divisors(c[0].n), qs = divisors(c[c.length - 1].n);
  if (!ps || !qs) return false;
  for (const p of ps) for (const q of qs) for (const sg of [1n, -1n]) {
    const r = new Fr(sg * p, q);
    let v = new Fr(0); for (let i = c.length - 1; i >= 0; i--) v = v.mul(r).add(c[i]);
    if (v.n === 0n) return true;
  }
  return false;
}
function reducibleUni(c) {
  const d = udeg(c);
  if (d <= 1) return false;
  if (hasRationalRoot(c)) return true;
  if (d <= 3) return false;
  // biquadratic a x⁴ + b x² + c, as a quadratic in x²
  if (d === 4 && c[1].n === 0n && c[3].n === 0n) {
    if (hasRationalRoot([c[0], c[2], c[4]])) return true;
    // x⁴ + k² type factorings (Sophie Germain etc.) are not searched: see README
  }
  return false;
}
// Is a primitive integer polynomial (no common monomial) reducible over the integers?
function reducible(p) {
  const vs = pvars(p);
  const degs = [...p.values()].map(tdeg);
  if (Math.max(...degs) <= 1) return false;
  if (vs.length === 1) return reducibleUni(uni(p, vs[0]));
  if (vs.length === 2 && new Set(degs).size === 1) { // homogeneous in two letters: set the second to 1
    const [x, y] = vs; const q = new Map();
    for (const [, t] of p) { const m = { [x]: t.m[x] || 0 }; if (!m[x]) delete m[x]; q.set(mkey(m), { m, c: t.c }); }
    return reducibleUni(uni(q, x));
  }
  // linear in some letter: p = A·v + B is reducible when A and B share a factor
  for (const v of vs) {
    const c = uni(p, v);
    if (udeg(c) !== 1) continue;
    const A = new Map(), B = new Map();
    for (const [, t] of p) { const m = { ...t.m }; const k = m[v] || 0; delete m[v]; (k ? A : B).set(mkey(m), { m, c: t.c }); }
    const others = [...new Set([...pvars(A), ...pvars(B)])];
    if (others.length === 1 && A.size && B.size) {
      const g = ugcdDeg(uni(A, others[0]), uni(B, others[0]));
      if (g >= 1) return true;
    }
  }
  return false; // not searched further (README: limits)
}

// ---------- shape helpers ----------
function flattenSum(n, out = []) {
  n = strip(n);
  if (isOp(n, 'add') || isOp(n, 'subtract')) { flattenSum(n.args[0], out); flattenSum(n.args[1], out); }
  else out.push(n);
  return out;
}
function flattenProduct(n, out = []) {
  n = strip(n);
  if (isOp(n, 'multiply')) n.args.forEach((a) => flattenProduct(a, out));
  else if (isOp(n, 'unaryMinus') || isOp(n, 'unaryPlus')) flattenProduct(n.args[0], out);
  else out.push(n);
  return out;
}
function isMonomial(n) {
  n = strip(n);
  if (!hasVars(n)) return true;
  if (n.type === 'SymbolNode') return true;
  if (isOp(n, 'unaryMinus') || isOp(n, 'unaryPlus')) return isMonomial(n.args[0]);
  if (isOp(n, 'multiply')) return n.args.every(isMonomial);
  if (isOp(n, 'divide')) return isMonomial(n.args[0]) && !hasVars(n.args[1]);
  if (isOp(n, 'pow')) return strip(n.args[0]).type === 'SymbolNode' && !hasVars(n.args[1]);
  return false;
}
// Like-term key: the letters part of a term, ignoring its number.
function termKey(n) {
  n = strip(n);
  const p = isMonomial(n) ? toPoly(n) : null;
  if (p && p.size === 1) return [...p.keys()][0];
  if (p && p.size === 0) return '';
  const rest = flattenProduct(n).filter(hasVars).map((f) => f.toString()).sort();
  return '#' + rest.join('*');
}
const hasDup = (keys) => new Set(keys).size !== keys.length;
function walk(n, f) {
  f(n);
  if (n.type === 'ParenthesisNode') walk(n.content, f);
  else if (n.type === 'OperatorNode' || n.type === 'FunctionNode') n.args.forEach((a) => walk(a, f));
}
// Arithmetic left undone on numbers: 2*3, 4/2, 6/8, 2+3, 2^3, √8, 1/√2.
function numericJunk(root) {
  let bad = false;
  const irrAtom = (n) => { n = strip(n); if (n.type === 'SymbolNode' && (n.name === 'pi' || n.name === 'e')) return true;
    if (n.type === 'FunctionNode' && n.fn.name === 'sqrt') { const k = intOf(n.args[0]); return k !== null && k > 1n && squareFree(k); }
    return false; };
  const coefTimesIrr = (n) => { n = strip(n); if (irrAtom(n)) return true; if (isOp(n, 'unaryMinus')) return coefTimesIrr(n.args[0]);
    return isOp(n, 'multiply') && n.args.length === 2 && intOf(n.args[0]) !== null && irrAtom(n.args[1]); };
  walk(root, (n) => {
    if (bad || n.type === 'ParenthesisNode') return;
    if (n.type === 'FunctionNode' && n.fn.name === 'sqrt') {
      const k = intOf(n.args[0]);
      if (k !== null && (k < 2n || !squareFree(k))) bad = true;
      return;
    }
    if (n.type === 'OperatorNode' && n.fn === 'divide' && hasVars(n.args[0]) && !hasVars(n.args[1])) { // 3x/6, (2x+2)/4
      const d = intOf(n.args[1]); const p = toPoly(n.args[0]);
      if (d !== null && (d === 1n || (p && allInt(p) && gcdB(contentOf(p), d) > 1n))) bad = true;
      return;
    }
    if (n.type !== 'OperatorNode' || hasVars(n)) return;
    if (n.fn === 'unaryMinus' && (isConstNode(n.args[0]) || coefTimesIrr(n.args[0]))) return;
    if (n.fn === 'divide') {
      const a = intOf(n.args[0]), b = intOf(n.args[1]);
      if (a !== null && b !== null) { if (b <= 1n || gcdB(a, b) !== 1n) bad = true; return; }
      if (b !== null && b > 1n && coefTimesIrr(n.args[0])) {
        const num = strip(n.args[0]); const c = isOp(num, 'multiply') ? intOf(num.args[0]) : 1n;
        if (gcdB(c, b) !== 1n) bad = true; return;
      }
      if (strip(n.args[1]).type === 'FunctionNode' && strip(n.args[1]).fn.name === 'sqrt') { bad = true; return; } // root on the bottom
      if (b !== null && strip(n.args[0]).type === 'SymbolNode') return; // pi/2
      bad = true; return;
    }
    if (n.fn === 'multiply' && coefTimesIrr(n)) return;
    bad = true;
  });
  return bad;
}
// Steps that change nothing: 1x, x*1, x+0, x^1, x^0, x/1, --x, (x^2)^3, x*x, x^2*x.
function identityJunk(root) {
  let bad = false;
  walk(root, (n) => {
    if (bad || n.type !== 'OperatorNode' || !hasVars(n)) return;
    const c = n.args.map((a) => (isConstNode(a) ? constVal(a) : null));
    if (n.fn === 'multiply' && c.some((v) => v === 1 || v === 0)) bad = true;
    if ((n.fn === 'add' || n.fn === 'subtract') && c.some((v) => v === 0)) bad = true;
    if (n.fn === 'pow' && (c[1] === 1 || c[1] === 0)) bad = true;
    if (n.fn === 'pow' && isOp(strip(n.args[0]), 'pow') && !hasVars(n.args[1])) bad = true;
    if (n.fn === 'divide' && c[1] === 1) bad = true;
    if (n.fn === 'unaryMinus' && isOp(strip(n.args[0]), 'unaryMinus')) bad = true;
    if (n.fn === 'multiply') {
      const bases = flattenProduct(n).filter(hasVars).map((f) => { f = strip(f); return (isOp(f, 'pow') ? strip(f.args[0]) : f).toString(); });
      if (hasDup(bases)) bad = true;
    }
  });
  return bad;
}
function likeTermsLeft(root) {
  let bad = false;
  const visit = (n) => {
    n = strip(n);
    if (bad || !n) return;
    if (isOp(n, 'add') || isOp(n, 'subtract')) {
      const terms = flattenSum(n);
      if (hasDup(terms.map(termKey))) { bad = true; return; }
      terms.forEach(visit); return;
    }
    if (n.type === 'OperatorNode' || n.type === 'FunctionNode') n.args.forEach(visit);
  };
  visit(root);
  return bad;
}
export function isExpanded(n) {
  const terms = flattenSum(strip(n));
  return terms.every(isMonomial) && !hasDup(terms.map(termKey));
}
const topDivide = (n) => { n = strip(n); while (isOp(n, 'unaryMinus')) n = strip(n.args[0]); return isOp(n, 'divide') && hasVars(n.args[1]) ? n : null; };
function nestedFraction(root) {
  let bad = false;
  walk(root, (n) => {
    if (isOp(n, 'divide') && hasVars(n.args[1])) {
      walk(n.args[0], (m) => { if (isOp(m, 'divide') && hasVars(m.args[1])) bad = true; });
      walk(n.args[1], (m) => { if (isOp(m, 'divide')) bad = true; });
    }
  });
  return bad;
}
// Do the top and bottom of a fraction share a factor?
function commonFactor(num, den) {
  const a = toPoly(num), b = toPoly(den);
  if (!a || !b || !a.size || !b.size) return false;
  const vs = [...new Set([...pvars(a), ...pvars(b)])];
  if (vs.some((v) => [...a.values()].every((t) => (t.m[v] || 0) > 0) && [...b.values()].every((t) => (t.m[v] || 0) > 0))) return true;
  if (allInt(a) && allInt(b) && gcdB(contentOf(a), contentOf(b)) > 1n) return true;
  if (vs.length === 1) return ugcdDeg(uni(a, vs[0]), uni(b, vs[0])) >= 1;
  // several letters: substitute small primes for all but one letter, twice; a shared factor survives both
  for (const main of vs) {
    let hits = 0;
    for (const sub of [[3, 5, 7, 11], [13, 17, 19, 23]]) {
      const fix = (p) => { let q = new Map(); for (const [, t] of p) { let c = t.c; const m = {}; let j = 0;
        for (const v of vs) { if (v === main) { if (t.m[v]) m[v] = t.m[v]; } else { c = c.mul(new Fr(sub[j % 4]).pow(t.m[v] || 0)); j++; } }
        q = P.add(q, new Map([[mkey(m), { m, c }]])); } return q; };
      const ua = uni(fix(a), main), ub = uni(fix(b), main);
      if (udeg(ua) >= 1 && udeg(ub) >= 1 && ugcdDeg(ua, ub) >= 1) hits++;
    }
    if (hits === 2) return true;
  }
  return false;
}

// A bracket's contents still share a factor: a whole number above 1 or a letter in every term (x(6x + 9),
// 3(2x² + 3x)). Used by factorise templates such as _(_ + _) (algebra release, item 4).
export function bracketCommonFactor(node) {
  const p = toPoly(node);
  if (!p || p.size < 2 || !allInt(p)) return false;
  return contentOf(p) > 1n || commonMonomial(p);
}
// The bracket is a polynomial with a coefficient that is not a whole number (x + 5y/2).
export function bracketFractional(node) {
  const p = toPoly(node);
  return !!p && !allInt(p);
}

// ---------- form checks ----------
export const MSG = {
  simplify: 'Right value. Now simplify it.',
  collect: 'Right value. Now collect like terms.',
  expand: 'Right value. Now expand the brackets.',
  expandSimplify: 'Right value. Now expand and simplify it.',
  factorise: 'Right value. Now factorise it fully.',
  single: 'Right value. Write it as a single fraction.',
  cancel: 'Right value. Cancel the common factor.',
};
export function factoredMessage(node) {
  let top = strip(node);
  while (isOp(top, 'unaryMinus')) top = strip(top.args[0]);
  if (isOp(top, 'divide')) return MSG.factorise;
  const factors = [];
  for (const f of flattenProduct(top)) {
    const g = strip(f);
    if (isOp(g, 'pow') && !hasVars(g.args[1])) factors.push(strip(g.args[0])); else factors.push(g);
  }
  for (const f of factors) {
    if (!hasVars(f)) { try { const v = exEval(f, {}); if (v.d !== 1n) return MSG.factorise; } catch (e) { return MSG.factorise; } continue; }
    if (isMonomial(f)) continue;
    const p = toPoly(f);
    if (!p || !allInt(p)) return MSG.factorise;
    if (contentOf(p) > 1n || commonMonomial(p) || reducible(p)) return MSG.factorise;
  }
  return null;
}
export function expandedMessage(node) {
  const terms = flattenSum(strip(node));
  if (!terms.every(isMonomial)) return MSG.expand;
  if (hasDup(terms.map(termKey))) return MSG.collect;
  if (numericJunk(node) || identityJunk(node)) return MSG.simplify;
  return null;
}
export function simplifiedMessage(node, expected) {
  if (numericJunk(node) || identityJunk(node)) return MSG.simplify;
  if (likeTermsLeft(node)) return MSG.collect;
  const ep = toPoly(expected);
  if (ep && isExpanded(expected) && !isExpanded(node)) return MSG.expandSimplify;
  if (topDivide(expected) && (!topDivide(node) || nestedFraction(node))) return MSG.single;
  if (nestedFraction(node)) return MSG.single;
  let cancel = false;
  walk(node, (n) => { if (!cancel && isOp(n, 'divide') && hasVars(n.args[1]) && commonFactor(n.args[0], n.args[1])) cancel = true; });
  if (cancel) return MSG.cancel;
  return null;
}
export function formMessage(form, node, expected) {
  if (form === 'factored') return factoredMessage(node);
  if (form === 'expanded') return expandedMessage(node);
  if (form === 'simplified') return simplifiedMessage(node, expected);
  return null;
}

// ---------- the expression checker ----------
export function checkExpression(math, spec, expected, input) {
  const fns = spec.fns || [];
  const e = parseExpected(math, expected, fns);
  let parsed;
  try { parsed = parseInput(math, input, fns); } catch (err) { if (err.unreadable) return unreadable(err.message); throw err; }
  const eq = equivalent(math, e, parsed.node, { positive: spec.domain === 'positive' });
  if (!eq.equal) return { verdict: 'wrong' };
  const form = spec.factored ? 'factored' : spec.expanded ? 'expanded' : spec.simplified ? 'simplified' : spec.form || 'any';
  const msg = formMessage(form, parsed.node, e);
  return msg ? { verdict: 'right-value', note: msg } : { verdict: 'correct' };
}
export const unreadable = (msg) => ({ verdict: 'wrong', note: msg || "Can't read this.", unreadable: true });
