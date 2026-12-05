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

// Answer value (contract §3.1 shapes) -> plain display text with Unicode minus.
// With the spec, template boxes are put back into their pattern ("6.3 × 10^3", "0.1(6)", "43 r 2").
export function valueText(v, spec) {
  if (v == null) return '';
  if (spec && spec.type === 'template' && v && Array.isArray(v.boxes)) {
    const b = v.boxes.map((x) => valueText(x));
    if (spec.kind === 'digits' || (typeof spec.pattern === 'object' && spec.pattern?.form === 'digits') || /^digits\(/.test(String(spec.pattern))) return b.join('');
    if (spec.kind === 'recurring') return `${b[0] || '0'}.${b[1] || ''}(${b[2] || ''})`;
    const pat = Array.isArray(spec.pattern) ? spec.pattern[v.form || 0] : spec.pattern;
    if (typeof pat === 'string' && pat !== 'shown') {
      let i = 0; const nxt = () => (i < b.length ? b[i++] : '');
      const out = pat.replace(/\[prefix\]|\{[^{}_]+\/[^{}_]+\}|_/g, () => nxt());
      if (i === b.length) return out.replace(/-/g, '−');
    }
  }
  if (typeof v === 'string') return v.replace(/-/g, '−').replace(/\binf\b/g, '∞');
  if (Array.isArray(v)) return v.map(valueText).join(', ');
  if (typeof v === 'object') {
    if (Array.isArray(v.boxes)) return v.boxes.map(valueText).join(', ');
    if ('mod' in v && 'arg' in v) return `${valueText(v.mod)} ∠ ${valueText(v.arg)}°`;
    return Object.entries(v).map(([k, x]) => `(${k}) ${valueText(x)}`).join('  ');
  }
  return String(v);
}

// ---------- double-tap guard (R3-1) ----------
// A tap that changes the screen (Next, Try again, Check, a link) is often followed by a second tap of the same
// double tap. For 400 ms after the screen changes, a tap that lands within 32 px of the tap that changed it is
// ignored when it is a touch or pen tap, or the second click of a mouse double-click. Taps elsewhere, and
// separate single mouse clicks, go through, so quick deliberate use is never blocked.
const GUARD_MS = 400, GUARD_PX = 32;
let lastTap = { x: -1e4, y: -1e4, t: -1e4, type: 'mouse' };
let guard = { until: 0, x: 0, y: 0 };
const tnow = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', (e) => { lastTap = { x: e.clientX, y: e.clientY, t: tnow(), type: e.pointerType || 'mouse' }; }, true);
  document.addEventListener('click', (e) => {
    if (tnow() >= guard.until || !e.isTrusted) return;
    const near = Math.hypot(e.clientX - guard.x, e.clientY - guard.y) <= GUARD_PX;
    const type = e.pointerType || lastTap.type;
    if (near && (type !== 'mouse' || e.detail > 1)) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
}
// Call when a tap has just changed the screen (a feedback card, a new problem, Try again).
export function armTapGuard(ms = GUARD_MS) {
  if (tnow() - lastTap.t > 700) return; // the change didn't come from a tap
  guard = { until: tnow() + ms, x: lastTap.x, y: lastTap.y };
}

// Scroll so `el` sits above the bottom keypad (when one covers it), never past its own top.
export function revealAboveKeypad(el) {
  requestAnimationFrame(() => {
    const r = el.getBoundingClientRect();
    const pad = [...document.querySelectorAll('.mi-pad, .mi-bar')].find((e) => !e.hidden && getComputedStyle(e).display !== 'none');
    const pr = pad && pad.getBoundingClientRect();
    const limit = pr && pr.left < r.right && pr.right > r.left ? pr.top : innerHeight;
    const dy = Math.min(r.bottom - (limit - 8), r.top - 8);
    if (dy > 0) scrollBy(0, dy);
  });
}

// ---------- session menu (R3-1) ----------
// The way out of a session sits in a small collapsible menu at the end of the page, never where Next or
// Try again appear, and needs a second tap on an inline "Yes" (no confirm() dialogs: blocked in the host).
export function sessionMenu({ label, ask, detail, yes, no = 'Keep going', onYes, summary = 'Session options' }) {
  const box = h('div.menu-confirm');
  const endBtn = h('button.btn', { type: 'button', onclick: () => {
    endBtn.hidden = true;
    const keep = h('button.btn', { type: 'button', onclick: () => { clear(box); endBtn.hidden = false; endBtn.focus(); } }, no);
    clear(box).append(h('div.card.fb.bad', { role: 'group', 'aria-label': ask },
      h('p.verdict', ask), detail ? h('p', detail) : null,
      h('button.btn.danger', { type: 'button', onclick: onYes }, yes), keep));
    keep.focus({ preventScroll: true });
    revealAboveKeypad(d);
  } }, label);
  const d = h('details.menu', h('summary', summary), endBtn, box);
  d.addEventListener('toggle', () => { if (!d.open) { clear(box); endBtn.hidden = false; } else revealAboveKeypad(d); });
  return d;
}
