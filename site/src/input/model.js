// Pure token/editing logic for answer boxes (no DOM). Build Plan v5 §9.5.
//
// A box ("field") holds a sequence (seq) of nodes:
//   {t:'c', v:'7'}                       one character token: digit, '.', '-', '+', '*', '/', '(', ')', ',',
//                                        a letter, 'π', 'θ', 'e', '∞', '°'
//   {t:'frac', parts:[top, bottom]}      a/b slot
//   {t:'pow',  parts:[exp]}              ^ slot (attaches to the token before it)
//   {t:'sqrt', parts:[arg]}              √ slot
//   {t:'abs',  parts:[arg]}              |x| slot
//   {t:'fn', name:'sin', parts:[arg]}    sin cos tan log ln
// The cursor is {f, path, pos}: field index, the slots entered ([nodeIndex, partIndex] pairs) and
// a position between tokens in the innermost sequence.

export const SLOT_TYPES = ['frac', 'pow', 'sqrt', 'abs', 'fn'];
const PARTS = { frac: 2, pow: 1, sqrt: 1, abs: 1, fn: 1 };

export const ch = (v) => ({ t: 'c', v });
export const slot = (t, name) => ({ t, ...(name ? { name } : {}), parts: Array.from({ length: PARTS[t] }, () => []) });

export function newField(kind = 'num', extra = {}) {
  return { kind, seq: [], ...extra };
}
export function newEditor(fields = []) {
  return { fields, cur: { f: 0, path: [], pos: 0 } };
}

// ---- cursor helpers ----
function seqAt(field, path) {
  let s = field.seq;
  for (const [ni, pi] of path) s = s[ni].parts[pi];
  return s;
}
function parentOf(field, path) {
  const up = path.slice(0, -1);
  const [ni, pi] = path[path.length - 1];
  const ps = seqAt(field, up);
  return { up, ps, ni, pi, node: ps[ni] };
}
export function curSeq(ed) {
  const f = ed.fields[ed.cur.f];
  return f ? seqAt(f, ed.cur.path) : null;
}
export function curField(ed) {
  return ed.fields[ed.cur.f] || null;
}
export const isEmptyNode = (n) => n.t !== 'c' && n.parts.every((p) => p.length === 0);

export function setCursor(ed, f, where = 'end') {
  if (f < 0 || f >= ed.fields.length) return ed;
  ed.cur = { f, path: [], pos: where === 'start' ? 0 : ed.fields[f].seq.length };
  return ed;
}

// ---- editing ----
export function insertChar(ed, v) {
  const s = curSeq(ed);
  if (!s) return ed;
  s.splice(ed.cur.pos, 0, ch(v));
  ed.cur.pos++;
  return ed;
}
export function insertSlot(ed, t, name) {
  const s = curSeq(ed);
  if (!s) return ed;
  const n = slot(t, name);
  s.splice(ed.cur.pos, 0, n);
  ed.cur = { ...ed.cur, path: [...ed.cur.path, [ed.cur.pos, 0]], pos: 0 };
  return ed;
}

export function moveRight(ed) {
  const f = curField(ed);
  if (!f) return ed;
  const { path, pos } = ed.cur;
  const s = seqAt(f, path);
  if (pos < s.length) {
    const n = s[pos];
    if (n.t === 'c') ed.cur.pos = pos + 1;
    else ed.cur = { f: ed.cur.f, path: [...path, [pos, 0]], pos: 0 };
    return ed;
  }
  if (path.length === 0) {
    if (ed.cur.f < ed.fields.length - 1) setCursor(ed, ed.cur.f + 1, 'start');
    return ed;
  }
  const { up, ni, pi, node } = parentOf(f, path);
  if (pi < node.parts.length - 1) ed.cur = { f: ed.cur.f, path: [...up, [ni, pi + 1]], pos: 0 };
  else ed.cur = { f: ed.cur.f, path: up, pos: ni + 1 };
  return ed;
}

export function moveLeft(ed) {
  const f = curField(ed);
  if (!f) return ed;
  const { path, pos } = ed.cur;
  const s = seqAt(f, path);
  if (pos > 0) {
    const n = s[pos - 1];
    if (n.t === 'c') ed.cur.pos = pos - 1;
    else {
      const last = n.parts.length - 1;
      ed.cur = { f: ed.cur.f, path: [...path, [pos - 1, last]], pos: n.parts[last].length };
    }
    return ed;
  }
  if (path.length === 0) {
    if (ed.cur.f > 0) setCursor(ed, ed.cur.f - 1, 'end');
    return ed;
  }
  const { up, ni, pi, node } = parentOf(f, path);
  if (pi > 0) ed.cur = { f: ed.cur.f, path: [...up, [ni, pi - 1]], pos: node.parts[pi - 1].length };
  else ed.cur = { f: ed.cur.f, path: up, pos: ni };
  return ed;
}

export function backspace(ed) {
  const f = curField(ed);
  if (!f) return ed;
  const { path, pos } = ed.cur;
  const s = seqAt(f, path);
  if (pos > 0) {
    const n = s[pos - 1];
    if (n.t === 'c' || isEmptyNode(n)) {
      s.splice(pos - 1, 1);
      ed.cur.pos = pos - 1;
      return ed;
    }
    return moveLeft(ed); // a slot with content: step into it instead of deleting it whole
  }
  if (path.length === 0) return moveLeft(ed);
  const { up, ps, ni, node } = parentOf(f, path);
  if (isEmptyNode(node)) {
    ps.splice(ni, 1);
    ed.cur = { f: ed.cur.f, path: up, pos: ni };
    return ed;
  }
  return moveLeft(ed);
}

// ↓ on the fraction pad: the same as → from the top box (to the bottom); inside an a/b slot's top, to its bottom.
export function down(ed) {
  const f = curField(ed);
  if (!f) return ed;
  const { path } = ed.cur;
  if (path.length) {
    const { up, ni, pi, node } = parentOf(f, path);
    if (node.t === 'frac' && pi === 0) { ed.cur = { f: ed.cur.f, path: [...up, [ni, 1]], pos: 0 }; return ed; }
  }
  if (ed.cur.f < ed.fields.length - 1) setCursor(ed, ed.cur.f + 1, 'start');
  return ed;
}

// ± on the fraction pad flips the whole fraction's sign (field.group.neg); elsewhere it toggles a leading minus.
export function flipSign(ed) {
  const f = curField(ed);
  if (!f) return ed;
  if (f.group) { f.group.neg = !f.group.neg; return ed; }
  const s = f.seq;
  if (s[0] && s[0].t === 'c' && s[0].v === '-') {
    s.splice(0, 1);
    if (ed.cur.path.length === 0) ed.cur.pos = Math.max(0, ed.cur.pos - 1);
    else ed.cur.path[0][0]--;
  } else {
    s.unshift(ch('-'));
    if (ed.cur.path.length === 0) ed.cur.pos++;
    else ed.cur.path[0][0]++;
  }
  return ed;
}

export function clearField(f) { f.seq = []; if (f.group) f.group.neg = false; }

// ---- keys ----
// A key id is what a keypad button emits. Returns the editor (mutated).
const SLOT_KEYS = { 'a/b': ['frac'], '^': ['pow'], '√': ['sqrt'], '|x|': ['abs'],
  sin: ['fn', 'sin'], cos: ['fn', 'cos'], tan: ['fn', 'tan'], log: ['fn', 'log'], ln: ['fn', 'ln'] };
const CHAR_KEYS = { '−': '-', '×': '*', '÷': '/', '+': '+', '(': '(', ')': ')', '.': '.', ',': ',', 'π': 'π', 'e': 'e', '∞': '∞', '°': '°' };

export function applyKey(ed, key) {
  if (key === '←') return moveLeft(ed);
  if (key === '→') return moveRight(ed);
  if (key === '⌫') return backspace(ed);
  if (key === '↓') return down(ed);
  if (key === '±') return flipSign(ed);
  if (key === '−∞') { insertChar(ed, '-'); return insertChar(ed, '∞'); }
  if (key === '°') {
    const s = curSeq(ed);
    if (s && s.some((n) => n.t === 'c' && n.v === '°')) return ed; // only one degree sign
    return insertChar(ed, '°');
  }
  if (SLOT_KEYS[key]) return insertSlot(ed, ...SLOT_KEYS[key]);
  if (CHAR_KEYS[key]) return insertChar(ed, CHAR_KEYS[key]);
  if (/^[0-9A-Za-zθ]$/.test(key)) return insertChar(ed, key);
  return ed;
}

// ---- reading a box ----
export function hasEmptySlot(seq) {
  return seq.some((n) => n.t !== 'c' && n.parts.some((p) => p.length === 0 || hasEmptySlot(p)));
}
const isDigitish = (v) => /^[0-9.]$/.test(v);
const LETTER_NAMES = { 'π': 'pi', 'θ': 'theta', '∞': 'inf' };
// Does this token end an operand / start an operand (for explicit * between implicit products)?
function endsOperand(n) {
  if (n.t !== 'c') return true;
  return /^[0-9.A-Za-zπθ∞)]$/.test(n.v);
}
function startsOperand(n) {
  if (n.t === 'pow') return false;
  if (n.t !== 'c') return true;
  return /^[0-9.A-Za-zπθ∞(]$/.test(n.v);
}
const FN_OUT = { sin: 'sin', cos: 'cos', tan: 'tan', log: 'log10', ln: 'ln' }; // checker: log = base 10, ln = natural

// math.js syntax with ASCII minus. opts.number: a number box (letters only A–F digits, no implicit *).
export function toText(seq, opts = {}) {
  let out = '';
  let prev = null;
  for (const n of seq) {
    if (prev && !opts.number && endsOperand(prev) && startsOperand(n)) {
      const bothNum = prev.t === 'c' && n.t === 'c' && isDigitish(prev.v) && isDigitish(n.v);
      if (!bothNum) out += '*';
    }
    if (n.t === 'c') {
      if (n.v === '°') { prev = n; continue; }
      out += LETTER_NAMES[n.v] || n.v;
    } else if (n.t === 'frac') {
      const a = toText(n.parts[0], opts), b = toText(n.parts[1], opts);
      out += opts.number && /^-?[0-9.]+$/.test(a) && /^[0-9.]+$/.test(b) ? `${a}/${b}` : `(${a})/(${b})`;
    } else if (n.t === 'pow') {
      const a = toText(n.parts[0], opts);
      out += /^([0-9.]+|[A-Za-z]+)$/.test(a) ? `^${a}` : `^(${a})`;
    } else if (n.t === 'sqrt') out += `sqrt(${toText(n.parts[0], opts)})`;
    else if (n.t === 'abs') out += `abs(${toText(n.parts[0], opts)})`;
    else if (n.t === 'fn') out += `${FN_OUT[n.name]}(${toText(n.parts[0], opts)})`;
    prev = n;
  }
  return out;
}

// The string a box contributes to the answer value, or null if empty / has an empty slot.
export function readField(f) {
  if (!f.seq.length || hasEmptySlot(f.seq)) return null;
  let s = toText(f.seq, { number: f.kind !== 'alg' });
  if (f.kind !== 'alg') s = s.replace(/^-?\./, (m) => m.replace('.', '0.')); // ".5" → "0.5"
  return s;
}

// ---- LaTeX for display (cursor and open slots marked with \htmlClass, KaTeX trust on) ----
export const CUR = '\\htmlClass{mi-cur}{\\vphantom{0}}';
export const SLOT = '\\htmlClass{mi-slot}{\\phantom{0}}';
const CH_TEX = { '-': '-', '*': '\\times ', '/': '\\div ', 'π': '\\pi ', 'θ': '\\theta ', '∞': '\\infty ', '°': '^{\\circ}',
  '(': '(', ')': ')', ',': ',\\,', '+': '+', '.': '.' };
const FN_TEX = { sin: '\\sin', cos: '\\cos', tan: '\\tan', log: '\\log', ln: '\\ln' };

export function toLatex(seq, cursorPath = null, cursorPos = -1) {
  // cursorPath: remaining path into this seq, or null if the cursor isn't in it
  const here = cursorPath && cursorPath.length === 0;
  let out = '';
  seq.forEach((n, i) => {
    if (here && cursorPos === i) out += CUR;
    const sub = (pi) => {
      const inside = cursorPath && cursorPath.length > 0 && cursorPath[0][0] === i && cursorPath[0][1] === pi;
      const p = n.parts[pi];
      const body = toLatex(p, inside ? cursorPath.slice(1) : null, inside ? cursorPos : -1);
      return p.length === 0 ? (inside ? `${CUR}${SLOT}` : SLOT) : body;
    };
    if (n.t === 'c') out += CH_TEX[n.v] !== undefined ? CH_TEX[n.v] : n.v;
    else if (n.t === 'frac') out += `\\frac{${sub(0)}}{${sub(1)}}`;
    else if (n.t === 'pow') out += `{}^{${sub(0)}}`;
    else if (n.t === 'sqrt') out += `\\sqrt{${sub(0)}}`;
    else if (n.t === 'abs') out += `\\left|${sub(0)}\\right|`;
    else if (n.t === 'fn') out += `${FN_TEX[n.name]}\\left(${sub(0)}\\right)`;
  });
  if (here && cursorPos >= seq.length) out += CUR;
  return out;
}
// Plain-text fallback (KaTeX error): shows the box readably.
export function toDisplayText(seq) {
  return seq.map((n) => {
    if (n.t === 'c') return { '-': '−', '*': '×', '/': '÷' }[n.v] || n.v;
    const p = n.parts.map((x) => toDisplayText(x) || '▢');
    if (n.t === 'frac') return `(${p[0]})/(${p[1]})`;
    if (n.t === 'pow') return `^(${p[0]})`;
    if (n.t === 'sqrt') return `√(${p[0]})`;
    if (n.t === 'abs') return `|${p[0]}|`;
    return `${n.name}(${p[0]})`;
  }).join('');
}

// ---- parsing a value string back into tokens (setValue) ----
const FN_IN = { sin: 'sin', cos: 'cos', tan: 'tan', log10: 'log', log: 'log', ln: 'ln' };
export function parseText(str, opts = {}) {
  const s = String(str).replace(/−/g, '-').replace(/\s+/g, '');
  let i = 0;
  function group() { // reads "(...)" at s[i] === '(' and returns the inner seq
    i++;
    const inner = seq(')');
    i++;
    return inner;
  }
  function seq(stop) {
    const out = [];
    while (i < s.length && s[i] !== stop) {
      const rest = s.slice(i);
      let m;
      if ((m = /^(sqrt|abs|sin|cos|tan|log10|log|ln)\(/.exec(rest))) {
        i += m[1].length;
        const inner = group();
        if (m[1] === 'sqrt') out.push({ t: 'sqrt', parts: [inner] });
        else if (m[1] === 'abs') out.push({ t: 'abs', parts: [inner] });
        else out.push({ t: 'fn', name: FN_IN[m[1]], parts: [inner] });
      } else if ((m = /^(pi|theta|inf|Infinity)/.exec(rest))) {
        i += m[1].length;
        out.push(ch({ pi: 'π', theta: 'θ', inf: '∞', Infinity: '∞' }[m[1]]));
      } else if (s[i] === '^') {
        i++;
        if (s[i] === '(') out.push({ t: 'pow', parts: [group()] });
        else {
          const m2 = /^(-?[0-9.]+|[A-Za-z])/.exec(s.slice(i)) || [s[i]];
          i += m2[0].length;
          out.push({ t: 'pow', parts: [parseText(m2[0], opts)] });
        }
      } else if (s[i] === '*') {
        i++;
        // implicit products were written with * by toText; keep a visible × only between two numbers
        const prev = out[out.length - 1];
        const next = s[i];
        if (prev && prev.t === 'c' && isDigitish(prev.v) && next && /[0-9.]/.test(next)) out.push(ch('*'));
      } else if (opts.number && s[i] === '/' ) {
        // number box "a/b" → an a/b slot holding the parts on either side
        let j = out.length;
        while (j > 0 && out[j - 1].t === 'c' && /[0-9.A-F]/.test(out[j - 1].v)) j--;
        const top = out.splice(j);
        i++;
        const m2 = /^[0-9.A-F]+/.exec(s.slice(i)) || [''];
        i += m2[0].length;
        out.push({ t: 'frac', parts: [top, m2[0].split('').map(ch)] });
      } else {
        out.push(ch(s[i]));
        i++;
      }
    }
    return out;
  }
  return seq(null);
}

// ---- lists ----
// How many boxes a list shows: labels → one each; a number count → that many; count "shown" → params.n
// (generators pass it). With no n, the list grows with "+ add another" (null) instead of guessing.
export function listFixedCount(spec) {
  if (spec.labels) return spec.labels.length;
  if (typeof spec.count === 'number') return spec.count;
  if (/^\d+$/.test(String(spec.count ?? ''))) return Number(spec.count);
  if (spec.count === 'shown' && Number(spec.n) > 0) return Number(spec.n);
  return null;
}

// ---- answer value composers (strings, ASCII minus) ----
// Digits template: what was typed in the one wide box → {boxes: [one digit each]} (hex upper case).
export function digitsValue(typed) {
  if (typed === null || typed === undefined || typed === '') return null;
  return { boxes: String(typed).toUpperCase().split('') };
}
export function composeFraction(top, bottom, neg) {
  if (top === null) return null;
  const sign = neg ? '-' : '';
  if (bottom === null) return sign + top;
  return `${sign}${top}/${bottom}`;
}
export function composeMixed(whole, top, bottom, neg) {
  const sign = neg ? '-' : '';
  if (whole === null && top === null && bottom === null) return null;
  if (whole === null) return composeFraction(top, bottom, neg);
  if (top === null && bottom === null) return sign + whole;
  if (top === null || bottom === null) return null;
  return `${sign}${whole} ${top}/${bottom}`;
}
export function composeComplexRect(a, b) {
  if (a === null || b === null) return null;
  const bb = b.startsWith('-') ? b : '+' + b;
  return `${a}${bb}j`;
}
export function composeInterval(pieces) {
  // pieces: [{lo, hi, left:'('|'[', right:')'|']'}]
  const out = [];
  for (const p of pieces) {
    if (p.lo === null || p.hi === null) return null;
    out.push(`${p.left}${p.lo}, ${p.hi}${p.right}`);
  }
  return out.join(' U ');
}
export function parseInterval(str) {
  return String(str).split(/\s*[U∪]\s*/).map((piece) => {
    const m = /^\s*([[(])\s*(.*?)\s*,\s*(.*?)\s*([\])])\s*$/.exec(piece);
    if (!m) throw new Error('bad interval ' + piece);
    return { left: m[1], lo: m[2], hi: m[3], right: m[4] };
  });
}
export function parseFractionValue(str) {
  let s = String(str).replace(/−/g, '-').trim();
  const neg = s.startsWith('-');
  if (neg) s = s.slice(1);
  const mm = /^(\d+)\s+(\d+)\/(\d+)$/.exec(s);
  if (mm) return { neg, whole: mm[1], top: mm[2], bottom: mm[3] };
  const [top, bottom] = s.split('/');
  return { neg, whole: null, top, bottom: bottom ?? null };
}
export function parseComplexRect(str) {
  const s = String(str).replace(/−/g, '-').replace(/\s+/g, '').replace(/[ij]$/, '');
  const m = /^(-?[^+-]+)([+-].*)?$/.exec(s);
  if (!m) return { a: s, b: '0' };
  return { a: m[1], b: m[2] ? m[2].replace(/^\+/, '') : '0' };
}

// ---- template patterns ----
// "(_x + _)(_x − _)" → [{text:'('}, {box}, {text:'x + '}, ...]. Extras:
//   "^_"            a superscript box          "log_(_)"  a subscript box
//   "{a / b}"       an inline choice toggle    "[prefix]" SI prefix chips
export const PREFIXES = ['p', 'n', 'µ', 'm', '—', 'k', 'M', 'G'];
export function parsePattern(pattern) {
  const items = [];
  let text = '';
  const flush = () => { if (text) { items.push({ text }); text = ''; } };
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    const rest = pattern.slice(i);
    let m;
    if (rest.startsWith('[prefix]')) { flush(); items.push({ choice: PREFIXES, prefix: true }); i += 7; continue; }
    if ((m = /^\{([^{}_]+\/[^{}_]+)\}/.exec(rest))) {
      flush(); items.push({ choice: m[1].split('/').map((x) => x.trim()) }); i += m[0].length - 1; continue;
    }
    if (c === '^' && pattern[i + 1] === '_') { flush(); items.push({ box: true, sup: true }); i++; continue; }
    if (c === '_' && pattern[i + 1] === '(' && pattern[i + 2] === '_' && pattern[i + 3] === ')' && /[A-Za-z]/.test(pattern[i - 1] || '')) {
      flush(); items.push({ box: true, sub: true }); i += 3; continue;
    }
    if (c === '_') { flush(); items.push({ box: true }); continue; }
    text += c;
  }
  flush();
  return items;
}

// ---- keypad layouts (Build Plan §9.2, §9.3) ----
// letters: L1..L7 = vars first, then x y a b t n θ, skipping repeats
export function algebraLetters(vars = []) {
  const out = [];
  for (const v of [...vars, 'x', 'y', 'a', 'b', 't', 'n', 'θ']) if (!out.includes(v) && out.length < 7) out.push(v);
  return out;
}
export function padLayout(name, opts = {}) {
  if (name === 'fraction') {
    return { cols: 4, strip: ['▾'], rows: [['7', '8', '9', '⌫'], ['4', '5', '6', '±'], ['1', '2', '3', '↓'], ['←', ['0', 2], '→']] };
  }
  if (name === 'alg123' || name === 'algxy') {
    const L = algebraLetters(opts.vars);
    const strip = ['▾', '÷'];
    if (name === 'alg123') return { cols: 6, strip: [...strip, '.'], rows: [['7', '8', '9', '(', ')', '⌫'], ['4', '5', '6', '×', 'a/b', '^'], ['1', '2', '3', '+', '−', '√'], ['xy', '0', L[0], 'π', '←', '→']] };
    return { cols: 6, strip, rows: [[L[0], L[1], L[2], L[3], L[4], '⌫'], [L[5], L[6], 'e', '.', 'a/b', '^'], ['sin', 'cos', 'tan', 'log', 'ln', '|x|'], ['123', '+', '−', '×', '←', '→']] };
  }
  // number pad, strip extras from the box
  const strip = ['▾'];
  if (opts.frac) strip.push('a/b');
  if (opts.inf) strip.push('−∞', '∞');
  if (opts.deg) strip.push('°');
  if (opts.hex) strip.push('A', 'B', 'C', 'D', 'E', 'F');
  return { cols: 4, strip, rows: [['7', '8', '9', '⌫'], ['4', '5', '6', '−'], ['1', '2', '3', '.'], ['←', ['0', 2], '→']] };
}

export const KEY_NAMES = {
  '⌫': 'Delete', '←': 'Move left', '→': 'Move right', '−': 'Minus', '+': 'Plus', '×': 'Times', '÷': 'Divide',
  '.': 'Point', '±': 'Change sign', '↓': 'Down to the bottom', 'a/b': 'Fraction', '^': 'Power', '√': 'Square root',
  '|x|': 'Absolute value', '(': 'Open bracket', ')': 'Close bracket', 'π': 'pi', 'θ': 'theta', 'e': 'e',
  '▾': 'Hide keypad', 'xy': 'Letters', '123': 'Numbers', '−∞': 'Minus infinity', '∞': 'Infinity', '°': 'Degrees',
  sin: 'sine', cos: 'cosine', tan: 'tangent', log: 'log base 10', ln: 'natural log', Check: 'Check',
};
export const keyName = (k) => KEY_NAMES[k] || k;

// Words for the live region / box names: "Top of fraction: 37"
export function speakField(f) {
  const t = toDisplayText(f.seq);
  return t ? t.replace(/−/g, 'minus ') : 'empty';
}
