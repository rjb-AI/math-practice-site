// Input normaliser: typed or keypad text → fully explicit math.js text. Rules are in ./README.md.
// No math.js needed here; the result is parsed by math.js in ./expr.js.
import { Unreadable } from './num.js';

const FN = {
  sin: 'sin', cos: 'cos', tan: 'tan', sec: 'sec', csc: 'csc', cosec: 'csc', cot: 'cot',
  asin: 'asin', acos: 'acos', atan: 'atan', arcsin: 'asin', arccos: 'acos', arctan: 'atan',
  sqrt: 'sqrt', cbrt: 'cbrt', log: 'log10', log10: 'log10', log2: 'log2', ln: 'log', exp: 'exp', abs: 'abs',
};
const NAMED = { pi: 'pi', theta: 'theta', alpha: 'alpha', beta: 'beta', omega: 'omega', lambda: 'lambda', phi: 'phi', Infinity: 'Infinity', inf: 'Infinity' };
const GREEK = { 'θ': 'theta', 'φ': 'phi', 'ϕ': 'phi', 'ω': 'omega', 'α': 'alpha', 'β': 'beta', 'λ': 'lambda', 'μ': 'mu', 'τ': 'tau', 'Ω': 'Omega', 'π': 'pi', '∞': 'Infinity' };
const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '+' };
const SUB = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
const VULGAR = { '½': '(1/2)', '⅓': '(1/3)', '⅔': '(2/3)', '¼': '(1/4)', '¾': '(3/4)', '⅕': '(1/5)', '⅛': '(1/8)' };
const CONSTS = new Set(['pi', 'e', 'Infinity']);

/**
 * normalise(text, {logIsLn = false, fns = []}) → {text, lhs}
 *   logIsLn: true for generator values (math.js syntax, where log = ln); false for learner input (log = base 10).
 *   fns: extra one-letter function names allowed before a bracket (e.g. ['u'] for the unit step in templates).
 *   lhs: the text left of a single top-level '=' (y, f(x), R …), or null. The returned text is the right side.
 * Throws Unreadable for text the learner must fix ("Can't read this").
 */
export function normalise(src, opts = {}) {
  const { logIsLn = false, fns = [] } = opts;
  if (src === null || src === undefined || String(src).trim() === '') throw new Unreadable("Can't read this: it's empty.");
  let s = String(src).normalize('NFC');
  s = s.replace(/[−–—‒]/g, '-').replace(/[×·⋅∗✕]/g, '*').replace(/÷/g, '/').replace(/∣/g, '|')
    .replace(/[[{]/g, '(').replace(/[\]}]/g, ')').replace(/\*\*/g, '^').replace(/√/g, ' sqrt').replace(/∛/g, ' cbrt')
    .replace(/f⁻¹\s*\(/g, 'finv(').replace(/[½⅓⅔¼¾⅕⅛]/g, (c) => VULGAR[c]);
  s = s.replace(/(\d),(?=\d{3}(?!\d))/g, '$1'); // thousands commas
  const toks = tokenize(s, logIsLn, fns);
  const t1 = bars(toks);
  const t2 = implicit(t1);
  const { lhs, rhs } = splitEq(t2);
  const text = emit(rhs);
  return { text, lhs: lhs ? emit(lhs) : null };
}

function tokenize(s, logIsLn, fns) {
  const out = []; let i = 0;
  const words = [...Object.keys(FN), ...Object.keys(NAMED)].sort((a, b) => b.length - a.length);
  while (i < s.length) {
    const c = s[i];
    if (c === ' ' || c === '\t' || c === '\n') { i++; continue; }
    const num = s.slice(i).match(/^(\d+(?:\.\d*)?|\.\d+)/);
    if (num) {
      let v = num[0]; i += v.length;
      // spaces inside numbers are ignored: "1 000 000"
      while (/^ \d{3}(?!\d)/.test(s.slice(i)) && out.length >= 0 && /^\d+$/.test(v.replace('.', '')) && !v.includes('.')) { v += s.slice(i + 1, i + 4); i += 4; }
      if (v.endsWith('.')) v = v.slice(0, -1);
      out.push({ t: 'num', v }); continue;
    }
    if (SUP[c]) {
      let j = i, d = '';
      while (j < s.length && SUP[s[j]]) d += SUP[s[j++]];
      if (!/^[-+]?\d+$/.test(d)) throw new Unreadable("Can't read this power.");
      out.push({ t: 'pow' }, { t: 'lp' }, { t: 'num', v: d.replace(/^\+/, '') }, { t: 'rp' });
      if (d.startsWith('-')) { out.splice(out.length - 2, 1, { t: 'op', v: '-' }, { t: 'num', v: d.slice(1) }); }
      i = j; continue;
    }
    if (GREEK[c]) { const n = GREEK[c]; out.push(CONSTS.has(n) ? { t: 'const', v: n } : { t: 'var', v: n }); i++; continue; }
    if (/[A-Za-z]/.test(c)) {
      const w = words.find((w) => s.startsWith(w, i));
      if (w && FN[w]) {
        i += w.length;
        let name = FN[w];
        if (w === 'log' && logIsLn) name = 'log';
        let base = null;
        if (w === 'log' || w === 'log10' || w === 'log2') {
          if (s[i] === '_') { const m = s.slice(i + 1).match(/^(\d+|\(\d+\))/); if (!m) throw new Unreadable("Can't read the log base."); base = m[0].replace(/[()]/g, ''); i += 1 + m[0].length; }
          else if (SUB[s[i]]) { base = ''; while (SUB[s[i]]) base += SUB[s[i++]]; }
        }
        out.push({ t: 'fn', v: base ? 'log' : name, base }); continue;
      }
      if (w && NAMED[w]) { i += w.length; const n = NAMED[w]; out.push(CONSTS.has(n) ? { t: 'const', v: n } : { t: 'var', v: n }); continue; }
      if (s.startsWith('finv', i)) { out.push({ t: 'var', v: 'finv' }); i += 4; continue; }
      if (fns.includes(c) && s[i + 1] === '(') { out.push({ t: 'fn', v: c }); i++; continue; }
      out.push(c === 'e' ? { t: 'const', v: 'e' } : { t: 'var', v: c }); i++; continue;
    }
    if (c === '^') { out.push({ t: 'pow' }); i++; continue; }
    if ('+-*/'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; }
    if (c === '(') { out.push({ t: 'lp' }); i++; continue; }
    if (c === ')') { out.push({ t: 'rp' }); i++; continue; }
    if (c === '|') { out.push({ t: 'bar' }); i++; continue; }
    if (c === ',') { out.push({ t: 'comma' }); i++; continue; }
    if (c === '=') { out.push({ t: 'eq' }); i++; continue; }
    if (c === '!') { out.push({ t: 'bang' }); i++; continue; }
    throw new Unreadable(`Can't read "${c}".`);
  }
  return out;
}

// |…| → abs(…). A bar opens at the start, after an operator, '(' , ',' or a function, or when none is open.
function bars(toks) {
  const out = []; let open = 0;
  for (const tk of toks) {
    if (tk.t !== 'bar') { out.push(tk); continue; }
    const prev = out[out.length - 1];
    const opening = open === 0 || !prev || ['op', 'pow', 'lp', 'comma', 'eq', 'fn'].includes(prev.t);
    if (opening) { out.push({ t: 'fn', v: 'abs' }, { t: 'lp', bar: true }); open++; }
    else { out.push({ t: 'rp', bar: true }); open--; }
  }
  if (open) throw new Unreadable("Can't read this: a | bar isn't closed.");
  return out;
}

const ENDS = (t) => t && (t.t === 'num' || t.t === 'var' || t.t === 'const' || t.t === 'rp');
const STARTS = (t) => t && (t.t === 'var' || t.t === 'const' || t.t === 'fn' || t.t === 'lp');
function implicit(toks) {
  const out = [];
  for (let k = 0; k < toks.length; k++) {
    const tk = toks[k], prev = out[out.length - 1];
    if (tk.t === 'num' && ENDS(prev)) {
      if (prev.t === 'num') throw new Unreadable("Can't read this: two numbers in a row.");
      throw new Unreadable("Can't read this: put the number first (2x, not x2).");
    }
    // a one-letter function name used as a function: f(x) only when followed by '(' and declared — handled in tokenize
    if (STARTS(tk) && ENDS(prev)) out.push({ t: 'op', v: '*', implicit: true });
    out.push(tk);
  }
  return out;
}

function splitEq(toks) {
  let depth = 0; const eqs = [];
  toks.forEach((t, k) => { if (t.t === 'lp') depth++; if (t.t === 'rp') depth--; if (t.t === 'eq' && depth === 0) eqs.push(k); });
  if (depth !== 0) throw new Unreadable("Can't read this: a bracket isn't closed.");
  if (eqs.length === 0) return { lhs: null, rhs: toks };
  if (eqs.length > 1) throw new Unreadable("Can't read this: more than one = sign.");
  const lhs = toks.slice(0, eqs[0]), rhs = toks.slice(eqs[0] + 1);
  if (!lhs.length || !rhs.length) throw new Unreadable("Can't read this: something is missing next to =.");
  return { lhs, rhs };
}

// Emit math.js text. Functions written without brackets take the next term as their argument:
// sin 2x → sin(2*x), ln x^2 → log(x^2), √x + 1 → sqrt(x) + 1 (√ takes one item only).
function emit(toks) {
  let k = 0;
  const out = [];
  function group() { // toks[k] is 'lp': copy through to the matching rp, emitting nested functions
    const parts = ['(']; k++;
    let depth = 1;
    while (k < toks.length) {
      const t = toks[k];
      if (t.t === 'rp') { depth--; k++; if (depth === 0) { parts.push(')'); return parts.join(''); } parts.push(')'); continue; }
      if (t.t === 'lp') { parts.push(group()); continue; }
      if (t.t === 'fn') { parts.push(fn()); continue; }
      parts.push(tokText(t)); k++;
    }
    throw new Unreadable("Can't read this: a bracket isn't closed.");
  }
  function atom() {
    const t = toks[k];
    if (!t) throw new Unreadable("Can't read this: something is missing at the end.");
    if (t.t === 'lp') return group();
    if (t.t === 'fn') return fn();
    if (t.t === 'num' || t.t === 'var' || t.t === 'const') { k++; return tokText(t); }
    if (t.t === 'op' && (t.v === '-' || t.v === '+')) { k++; return t.v + atom(); }
    throw new Unreadable("Can't read this.");
  }
  function powTail(a) {
    while (toks[k] && toks[k].t === 'pow') { k++; let neg = ''; if (toks[k] && toks[k].t === 'op' && toks[k].v === '-') { neg = '-'; k++; } a = `${a}^(${neg}${atom()})`; }
    return a;
  }
  function fn() {
    const f = toks[k]; k++;
    const name = f.v;
    let arg;
    if (toks[k] && toks[k].t === 'lp') {
      arg = group().slice(1, -1);
      if (toks[k] && toks[k].t === 'pow' && name !== 'abs' && name !== 'sqrt' && name !== 'cbrt') { // sin(x)^2 → sin(x)^2
        return powTail(`${name}(${arg}${f.base ? ', ' + f.base : ''})`);
      }
    } else if (name === 'sqrt' || name === 'cbrt') {
      arg = atom();
    } else { // a run of implicitly multiplied items: sin 2x, ln x^2
      if (!toks[k]) throw new Unreadable(`Can't read this: ${name} needs something after it.`);
      const parts = [powTail(atom())];
      while (toks[k] && toks[k].t === 'op' && toks[k].implicit && toks[k + 1] && toks[k + 1].t !== 'fn') { k++; parts.push(powTail(atom())); }
      arg = parts.join('*');
    }
    if (arg.trim() === '') throw new Unreadable(`Can't read this: ${name}( ) is empty.`);
    return `${name}(${arg}${f.base ? ', ' + f.base : ''})`;
  }
  while (k < toks.length) {
    const t = toks[k];
    if (t.t === 'fn') { out.push(fn()); continue; }
    if (t.t === 'lp') { out.push(group()); continue; }
    if (t.t === 'rp') throw new Unreadable("Can't read this: a ) has no matching (.");
    out.push(tokText(t)); k++;
  }
  return out.join('');
}
function tokText(t) {
  switch (t.t) {
    case 'num': case 'var': case 'const': return t.v;
    case 'op': return t.v === '*' ? '*' : ` ${t.v} `.replace(/^ (-) $/, ' - ');
    case 'pow': return '^';
    case 'comma': return ', ';
    case 'bang': return '!';
    case 'eq': return ' = ';
    default: throw new Unreadable("Can't read this.");
  }
}
