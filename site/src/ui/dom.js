// Small DOM helpers shared by every screen.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// h('button.btn.primary', {onclick}, 'Train') -> element. Children: strings (text), nodes, arrays, null.
export function h(tag, attrs, ...kids) {
  const [name, ...cls] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'class') el.className += (el.className ? ' ' : '') + v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  const add = (k) => { if (k == null || k === false) return; if (Array.isArray(k)) k.forEach(add); else el.append(k instanceof Node ? k : document.createTextNode(String(k))); };
  kids.forEach(add);
  return el;
}

export const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };
// Replace an element's children, skipping null/false (Node.append would print them as text).
export const put = (el, ...kids) => { clear(el).append(...kids.flat().filter((k) => k != null && k !== false)); return el; };

// Jump links for long pages: [{id, label}]
export const jumpLinks = (items) => h('nav.jump', { 'aria-label': 'Jump to section' },
  items.map((i) => h('a', { href: '#', 'data-jump': i.id, onclick: (e) => { e.preventDefault(); document.getElementById(i.id)?.scrollIntoView(); } }, i.label)));

// Verdict styles (icon + word + colour, colour-blind safe)
export const VERDICT = {
  correct: { icon: '✓', word: 'Correct', cls: 'ok' },
  'correct-note': { icon: '✓', word: 'Correct', cls: 'ok' },
  'right-value': { icon: '≈', word: 'Right value', cls: 'near' },
  wrong: { icon: '✗', word: 'Not quite', cls: 'bad' },
};

// Answer value (contract §3.1 shapes) -> plain display text with Unicode minus
export function valueText(v) {
  if (v == null) return '';
  if (typeof v === 'string') return v.replace(/-/g, '−').replace(/\binf\b/g, '∞');
  if (Array.isArray(v)) return v.map(valueText).join(', ');
  if (typeof v === 'object') {
    if (Array.isArray(v.boxes)) return v.boxes.map(valueText).join(', ');
    if ('mod' in v && 'arg' in v) return `${valueText(v.mod)} ∠ ${valueText(v.arg)}°`;
    return Object.entries(v).map(([k, x]) => `(${k}) ${valueText(x)}`).join('  ');
  }
  return String(v);
}
