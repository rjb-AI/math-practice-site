// Keys a learner presses to type an answer value into one box (shared by roundtrip.mjs and site-spot.cjs).
// Algebra boxes: the value (math.js text, generator syntax: log = ln) is parsed and typed the way the algebra pad
// works: a/b, ^, √, |x| and the function keys open a slot, and → leaves it. Number boxes: digits, −, a/b, ∞, −∞.
export class InputError extends Error { constructor(m) { super(m); this.inputError = true; } }
const FUNC_KEY = { sqrt: '√', abs: '|x|', sin: 'sin', cos: 'cos', tan: 'tan', log: 'ln', ln: 'ln', log10: 'log' };
export function parseExpr(src) {
  const s = String(src).replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/').replace(/\s+/g, '');
  let i = 0;
  const peek = () => s[i];
  const fail = (m) => { throw new InputError(`can't type "${src}" on the algebra pad: ${m}`); };
  const startsAtom = (c) => c !== undefined && /[0-9.A-Za-zθπ(√]/.test(c);
  function sum() {
    let a = (peek() === '-' || peek() === '+') ? null : product();
    if (a === null) { const op = s[i++]; const t = product(); a = op === '-' ? { t: 'neg', a: t } : t; }
    while (peek() === '+' || peek() === '-') { const op = s[i++]; a = { t: 'add', op, a, b: product() }; }
    return a;
  }
  function product() {
    let a = unary();
    for (;;) {
      if (peek() === '*') { i++; a = { t: 'mul', a, b: unary(), explicit: true }; }
      else if (peek() === '/') { i++; a = { t: 'div', a, b: unary() }; }
      else if (startsAtom(peek())) a = { t: 'mul', a, b: power() };
      else return a;
    }
  }
  function unary() { if (peek() === '-') { i++; return { t: 'neg', a: unary() }; } if (peek() === '+') { i++; return unary(); } return power(); }
  function power() {
    const base = atom();
    if (peek() === '^') { i++; return { t: 'pow', a: base, e: unary() }; }
    return base;
  }
  function atom() {
    const c = peek();
    if (c === undefined) fail('ends too early');
    let m;
    if ((m = /^[0-9]*\.?[0-9]+/.exec(s.slice(i)))) { i += m[0].length; return { t: 'num', v: m[0] }; }
    if (c === '(') { i++; const x = sum(); if (s[i++] !== ')') fail('unbalanced bracket'); return { t: 'paren', a: x }; }
    if (c === '√') { i++; const x = peek() === '(' ? (i++, (() => { const y = sum(); if (s[i++] !== ')') fail('unbalanced √'); return y; })()) : atom(); return { t: 'fn', name: 'sqrt', a: x }; }
    if (c === '|') { i++; const x = sum(); if (s[i++] !== '|') fail('unbalanced |'); return { t: 'fn', name: 'abs', a: x }; }
    if ((m = /^(sqrt|abs|sin|cos|tan|log10|log|ln)\(/.exec(s.slice(i)))) { i += m[1].length + 1; const x = sum(); if (s[i++] !== ')') fail('unbalanced ' + m[1]); return { t: 'fn', name: m[1], a: x }; }
    if ((m = /^(pi|theta|Infinity|inf)(?![A-Za-z(])/.exec(s.slice(i)))) { i += m[1].length; return { t: 'sym', v: { pi: 'π', theta: 'θ', Infinity: '∞', inf: '∞' }[m[1]] }; }
    if (/[A-Za-zθπ]/.test(c)) { i++; return { t: 'sym', v: c }; } // one letter; "xy" is x times y
    fail(`"${c}"`);
  }
  const tree = sum();
  if (i < s.length) fail(`"${s.slice(i)}" left over`);
  return tree;
}
const unparen = (n) => (n.t === 'paren' ? unparen(n.a) : n);
function exprKeys(n) {
  switch (n.t) {
    case 'num': return [...n.v];
    case 'sym': return [n.v];
    case 'paren': return ['(', ...exprKeys(n.a), ')'];
    case 'neg': return ['−', ...exprKeys(n.a)];
    case 'add': return [...exprKeys(n.a), n.op === '-' ? '−' : '+', ...exprKeys(n.b)];
    case 'mul': {
      const L = exprKeys(n.a), R = exprKeys(n.b);
      // a learner writes 3x, 2(x + 1), x√2 without ×; × only where the keys would merge (two numbers) or a minus follows
      const implicit = !/^[0-9.]$/.test(R[0]) && R[0] !== '−' && !(n.b.t === 'sym' && n.b.v === 'e');
      return [...L, ...(implicit ? [] : ['×']), ...R];
    }
    case 'div': return ['a/b', ...exprKeys(unparen(n.a)), '→', ...exprKeys(unparen(n.b)), '→'];
    case 'pow': return [...exprKeys(n.a), '^', ...exprKeys(unparen(n.e)), '→'];
    case 'fn': { const k = FUNC_KEY[n.name]; if (!k) throw new InputError('no key for ' + n.name); return [k, ...exprKeys(unparen(n.a)), '→']; }
    default: throw new InputError('unknown node ' + n.t);
  }
}
export const keysForExpr = (str) => exprKeys(parseExpr(str));
// ---- number boxes: digits, −, a/b (top → bottom →), ∞ and −∞
export function keysForNumber(str) {
  const s = String(str).trim();
  if (s === 'inf' || s === 'Infinity' || s === '∞') return ['∞'];
  if (s === '-inf' || s === '-Infinity' || s === '−∞') return ['−∞'];
  const digits = (t) => [...t].filter((c) => c !== ' ').map((c) => (c === '-' ? '−' : c === '*' ? '×' : c));
  const m = /^(-?)([^/]+)\/([^/]+)$/.exec(s);
  if (m) return [...(m[1] ? ['−'] : []), 'a/b', ...digits(m[2]), '→', ...digits(m[3]), '→'];
  return digits(s);
}
