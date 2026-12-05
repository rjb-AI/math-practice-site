// Answer input: boxes for every answer type (contract §3.1) and one custom keypad fixed at the bottom.
// mountInput(container, spec, {onChange, onSubmit}) → {getValue, setValue, clear, focus, destroy}
// Pure editing logic lives in ./model.js; this file is DOM only. Needs vendor/katex/katex.min.css and
// ./input.css on the page.
import katex from '../../vendor/katex/katex.min.js'; // esbuild --minify of katex.js (same output, 268 KB instead of 603 KB; R3-7)
import * as M from './model.js';
import { digitsPattern } from '../core/spec.js';

let activeMount = null; // only the active mount shows its keypad
// Short screens (R3-3). Landscape on a short screen: the keypad sits in the right half beside the question
// (input.css, KP_SIDE). Short and not side by side (browser zoom, small windows): compact keys, and Check moves
// into the strip when the strip has room, so the keypad keeps to about 55% of the height.
export const KP_SIDE = '(orientation: landscape) and (min-width: 480px) and (max-height: 560px)';
export const KP_SHORT = '(max-height: 479px)';
const mq = (q) => typeof matchMedia === 'function' && matchMedia(q).matches;
let uid = 0;

const h = (tag, cls, attrs = {}) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'text') e.textContent = v;
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v);
  }
  return e;
};
const KATEX_OPTS = { trust: (c) => c.command === '\\htmlClass', strict: 'ignore', throwOnError: true, output: 'htmlAndMathml' };

// Text that may contain \( … \) math (choice options, labels)
function mathText(el, s) {
  const parts = String(s).split(/\\\((.*?)\\\)/s);
  el.textContent = '';
  parts.forEach((p, i) => {
    if (i % 2 === 0) { if (p) el.append(p); return; }
    const span = h('span');
    try { span.innerHTML = katex.renderToString(p, { ...KATEX_OPTS, output: 'htmlAndMathml' }); } catch { span.textContent = p; }
    el.append(span);
  });
}
const letter = (i) => String.fromCharCode(97 + i);

// Resolve a nested spec that still has typeByLevel (contract Request: specs should arrive resolved).
function resolve(spec, level) {
  if (spec && spec.typeByLevel) {
    const entries = Object.entries(spec.typeByLevel);
    for (const [range, s] of entries) {
      const [a, b] = range.split('-').map(Number);
      if (level >= a && level <= (b || a)) return resolve(s, level);
    }
    return resolve(entries[0][1], level);
  }
  if (spec && spec.type === 'graph-input' && spec.fallback) return resolve({ ...spec.fallback, ...(spec.params || {}) }, level);
  return spec;
}

export function mountInput(container, spec, { onChange = () => {}, onSubmit = () => {}, spacer = true } = {}) {
  const id = ++uid;
  const level = spec.level || 1;
  const vars = spec.vars || [];
  const root = h('div', 'mi-root');
  const area = h('div', 'mi-area');
  const live = h('div', 'mi-live', { 'aria-live': 'polite', role: 'status' });
  const pad = h('div', 'mi-pad', { role: 'region', 'aria-label': 'Keypad' });
  const bar = h('div', 'mi-bar', { role: 'region', 'aria-label': 'Keypad hidden' });
  const space = h('div', 'mi-spacer');
  root.append(area, live, pad, bar);
  if (spacer) root.append(space);
  container.append(root);

  const fieldOf = new Map(); // box element → field
  const ed = M.newEditor([]);
  let layer = '123';
  let padHidden = false;
  let padKey = '';
  let word = null; // selected worded answer
  let wordButtons = [];

  // ---------- boxes ----------
  function addBox(kind, label, opts = {}) {
    const f = M.newField(kind, { label, opts, ...(opts.group ? { group: opts.group } : {}), ...(opts.role ? { role: opts.role } : {}) });
    const el = h('span', 'mi-box' + (kind === 'alg' ? ' mi-alg' : '') + (opts.cls ? ' ' + opts.cls : ''),
      { role: 'textbox', tabindex: '0', 'aria-label': label + ', empty', 'data-mi': String(id) });
    if (opts.hint) el.setAttribute('aria-description', opts.hint);
    f.el = el;
    fieldOf.set(el, f);
    el.addEventListener('click', () => { activate(); refreshFields(); M.setCursor(ed, ed.fields.indexOf(f), 'end'); afterMove(); });
    el.addEventListener('focus', () => { if (activeMount !== api) activate(); });
    return { el, f };
  }
  function refreshFields() {
    const cur = ed.fields[ed.cur.f];
    ed.fields = [...area.querySelectorAll('.mi-box')].filter((e) => e.closest('.mi-root') === root && fieldOf.has(e)).map((e) => fieldOf.get(e));
    const i = cur ? ed.fields.indexOf(cur) : -1;
    if (i >= 0) ed.cur.f = i;
    else M.setCursor(ed, 0, 'end');
  }
  function renderBox(f) {
    const isCur = ed.fields[ed.cur.f] === f && activeMount === api;
    let tex = isCur ? M.toLatex(f.seq, ed.cur.path, ed.cur.pos) : M.toLatex(f.seq);
    if (f.kind !== 'alg' && tex) tex = `\\mathrm{${tex}}`;
    f.el.classList.toggle('mi-active', isCur);
    f.el.classList.toggle('mi-empty', f.seq.length === 0);
    if (!tex) f.el.innerHTML = '';
    else {
      try { f.el.innerHTML = katex.renderToString(tex, KATEX_OPTS); } catch { f.el.textContent = M.toDisplayText(f.seq); }
    }
    f.el.setAttribute('aria-label', `${f.label}, ${M.speakField(f)}`);
    const g = f.group && f.group.signEl;
    if (g) g.textContent = f.group.neg ? '−' : '';
  }
  const renderAll = () => ed.fields.forEach(renderBox);

  // ---------- widgets ----------
  // build(spec, label, nested) → {el, get, set, clear}
  function numBox(label, opts = {}, suffix) {
    const { el, f } = addBox('num', label, opts);
    const wrap = h('span', 'mi-inline');
    wrap.append(el);
    if (suffix) wrap.append(h('span', 'mi-unit', { text: suffix }));
    return {
      el: wrap,
      get: () => M.readField(f),
      set: (v) => { f.seq = M.parseText(String(v), { number: true }); },
      clear: () => M.clearField(f),
    };
  }
  function algBox(label, cls) {
    const { el, f } = addBox('alg', label, { cls });
    return { el, get: () => M.readField(f), set: (v) => { f.seq = M.parseText(String(v)); }, clear: () => M.clearField(f) };
  }
  function stackedFraction(label, mixed) {
    const group = { neg: false };
    const wrap = h('span', 'mi-inline mi-fracwrap');
    const sign = h('span', 'mi-sign', { 'aria-hidden': 'true' });
    group.signEl = sign;
    wrap.append(sign);
    let whole = null;
    if (mixed) {
      whole = addBox('fracpad', `${label}, whole number`, { group, role: 'whole', cls: 'mi-whole', hint: 'Leave empty if there is no whole number' });
      wrap.append(whole.el);
    }
    const fr = h('span', 'mi-frac');
    const top = addBox('fracpad', `${label}, top of fraction`, { group, role: 'top' });
    const bot = addBox('fracpad', `${label}, bottom of fraction`, { group, role: 'bottom', hint: 'Leave empty for a whole number' });
    fr.append(top.el, h('span', 'mi-bar-line', { 'aria-hidden': 'true' }), bot.el);
    wrap.append(fr);
    const r = (x) => (x ? M.readField(x.f) : null);
    return {
      el: wrap,
      get: () => (mixed ? M.composeMixed(r(whole), r(top), r(bot), group.neg) : M.composeFraction(r(top), r(bot), group.neg)),
      set: (v) => {
        const p = M.parseFractionValue(v);
        group.neg = p.neg;
        const seqOf = (s) => (s == null ? [] : String(s).split('').map(M.ch));
        if (mixed) whole.f.seq = seqOf(p.whole);
        top.f.seq = seqOf(p.top);
        bot.f.seq = seqOf(p.bottom);
      },
      clear: () => { [whole, top, bot].forEach((x) => x && M.clearField(x.f)); group.neg = false; },
    };
  }
  function row(...kids) { const r = h('span', 'mi-row'); r.append(...kids); return r; }
  const txt = (s, cls = 'mi-txt') => h('span', cls, { text: s, 'aria-hidden': 'true' });

  function choiceWidget(spec, label) {
    const opts = spec.options || [];
    const multi = !!spec.multi;
    const wrap = h('div', 'mi-choices', { role: multi ? 'group' : 'radiogroup', 'aria-label': label });
    let sel = multi ? new Set() : null;
    const btns = opts.map((o) => {
      const b = h('button', 'mi-choice', { type: 'button', role: multi ? 'checkbox' : 'radio', 'aria-checked': 'false' });
      mathText(b, o);
      b.addEventListener('click', () => {
        if (multi) { sel.has(o) ? sel.delete(o) : sel.add(o); } else sel = o;
        paint(); changed(`${label}: ${o}${multi && !sel.has(o) ? ' cleared' : ''}`);
      });
      wrap.append(b);
      return b;
    });
    if (!opts.length) wrap.append(h('p', 'mi-note', { text: 'No options were given for this question.' }));
    const paint = () => btns.forEach((b, i) => {
      const on = multi ? sel.has(opts[i]) : sel === opts[i];
      b.classList.toggle('mi-on', on);
      b.setAttribute('aria-checked', String(on));
    });
    return {
      el: wrap,
      get: () => (multi ? (sel.size ? opts.filter((o) => sel.has(o)) : null) : sel),
      set: (v) => { if (multi) sel = new Set(v); else sel = v; paint(); },
      clear: () => { sel = multi ? new Set() : null; paint(); },
    };
  }

  function toggleWidget(options, label, cls = 'mi-toggle') {
    // inline cycle button: ( / [, clockwise / anticlockwise, prefixes
    const wrap = h('span', 'mi-togglegrp', { role: 'radiogroup', 'aria-label': label });
    let sel = null;
    const btns = options.map((o) => {
      const b = h('button', cls, { type: 'button', role: 'radio', 'aria-checked': 'false', text: o, 'aria-label': o === '—' ? 'no prefix' : o });
      b.addEventListener('click', () => { sel = o; paint(); changed(`${label}: ${o === '—' ? 'no prefix' : o}`); });
      wrap.append(b);
      return b;
    });
    const paint = () => btns.forEach((b, i) => { const on = sel === options[i]; b.classList.toggle('mi-on', on); b.setAttribute('aria-checked', String(on)); });
    return {
      el: wrap,
      get: () => (sel === null ? null : sel === '—' ? '' : sel),
      set: (v) => { sel = v === '' ? '—' : v; paint(); },
      clear: () => { sel = null; paint(); },
    };
  }

  function bracketToggle(initial, pair, label) {
    // one 48-px button that flips ( ↔ [
    let v = initial;
    const b = h('button', 'mi-brk', { type: 'button' });
    const paint = () => { b.textContent = v; b.setAttribute('aria-label', `${label}: ${v === pair[0] ? 'open, not included' : 'closed, included'}. Tap to change`); };
    b.addEventListener('click', () => { v = v === pair[0] ? pair[1] : pair[0]; paint(); changed(b.getAttribute('aria-label')); });
    paint();
    return { el: b, get: () => v, set: (x) => { v = x; paint(); }, clear: () => { v = initial; paint(); } };
  }

  function intervalWidget(spec, label) {
    const wrap = h('div', 'mi-interval');
    const list = h('div', 'mi-pieces');
    const pieces = [];
    const add = () => {
      const n = pieces.length + 1;
      const L = `${label}, piece ${n}`;
      const left = bracketToggle('(', ['(', '['], `${L}, left end`);
      const lo = numBox(`${L}, lower end`, { frac: true, inf: true });
      const hi = numBox(`${L}, upper end`, { frac: true, inf: true });
      const right = bracketToggle(')', [')', ']'], `${L}, right end`);
      const r = row(left.el, lo.el, txt(','), hi.el, right.el);
      const p = { left, lo, hi, right, el: r };
      if (pieces.length) {
        r.prepend(txt('∪', 'mi-txt mi-cup'));
        const rm = h('button', 'mi-small', { type: 'button', text: '✕', 'aria-label': `Remove piece ${n}` });
        rm.addEventListener('click', () => { pieces.splice(pieces.indexOf(p), 1); r.remove(); structureChanged(); });
        r.append(rm);
      }
      pieces.push(p);
      list.append(r);
      return p;
    };
    add();
    const more = h('button', 'mi-add', { type: 'button', text: '+ ∪ another piece' });
    more.addEventListener('click', () => { const p = add(); structureChanged(p.lo.el.querySelector('.mi-box')); });
    wrap.append(list, more);
    return {
      el: wrap,
      get: () => M.composeInterval(pieces.map((p) => ({ left: p.left.get(), lo: p.lo.get(), hi: p.hi.get(), right: p.right.get() }))),
      set: (v) => {
        const ps = M.parseInterval(v);
        while (pieces.length < ps.length) add();
        while (pieces.length > ps.length) pieces.pop().el.remove();
        ps.forEach((q, i) => { pieces[i].left.set(q.left); pieces[i].right.set(q.right); pieces[i].lo.set(q.lo); pieces[i].hi.set(q.hi); });
      },
      clear: () => { while (pieces.length > 1) pieces.pop().el.remove(); const p = pieces[0]; [p.left, p.lo, p.hi, p.right].forEach((x) => x.clear()); },
    };
  }

  function coordsWidget(label, n, vector) {
    const boxes = Array.from({ length: n }, (_, i) => numBox(`${label}, ${vector ? 'component' : 'coordinate'} ${i + 1}`, { frac: true }));
    let el;
    if (vector) {
      el = h('span', 'mi-vector');
      boxes.forEach((b) => el.append(b.el));
    } else {
      el = row(txt('('));
      boxes.forEach((b, i) => { if (i) el.append(txt(',')); el.append(b.el); });
      el.append(txt(')'));
    }
    return {
      el,
      get: () => { const v = boxes.map((b) => b.get()); return v.includes(null) ? null : v; },
      set: (v) => v.forEach((x, i) => boxes[i] && boxes[i].set(x)),
      clear: () => boxes.forEach((b) => b.clear()),
    };
  }

  function complexWidget(spec, label) {
    const wrap = h('div', 'mi-complex');
    const j = spec.unit === 'i' || spec.i ? 'i' : 'j';
    const rectRow = (() => {
      const a = numBox(`${label}, real part`, { frac: !!spec.exact });
      const b = numBox(`${label}, imaginary part`, { frac: !!spec.exact });
      return { el: row(a.el, txt('+'), b.el, txt(j)), a, b };
    })();
    const polarRow = (() => {
      const deg = !spec.rad;
      const r = numBox(`${label}, size r`, { frac: !!spec.exact });
      const t = numBox(`${label}, angle θ${deg ? ' in degrees' : ' in radians'}`, { deg }, deg ? '' : 'rad');
      return { el: row(r.el, txt('∠'), t.el), r, t };
    })();
    let form = spec.polar ? 'polar' : 'rect';
    const both = !spec.polar && !spec.rect;
    if (both) {
      const tg = h('div', 'mi-forms', { role: 'radiogroup', 'aria-label': 'Answer form' });
      const mk = (f, t) => {
        const b = h('button', 'mi-choice mi-form', { type: 'button', role: 'radio', text: t });
        b.addEventListener('click', () => { form = f; paint(); structureChanged(); });
        tg.append(b);
        return b;
      };
      const br = mk('rect', `a + b${j}`), bp = mk('polar', 'r∠θ');
      var paint = () => {
        br.classList.toggle('mi-on', form === 'rect'); br.setAttribute('aria-checked', String(form === 'rect'));
        bp.classList.toggle('mi-on', form === 'polar'); bp.setAttribute('aria-checked', String(form === 'polar'));
        rectRow.el.hidden = form !== 'rect'; polarRow.el.hidden = form !== 'polar';
        (form === 'rect' ? polarRow.el : rectRow.el).remove();
        wrap.append(form === 'rect' ? rectRow.el : polarRow.el);
      };
      wrap.append(tg);
      paint();
    } else wrap.append(form === 'rect' ? rectRow.el : polarRow.el);
    return {
      el: wrap,
      get: () => {
        if (form === 'rect') return M.composeComplexRect(rectRow.a.get(), rectRow.b.get());
        const mod = polarRow.r.get(), arg = polarRow.t.get();
        return mod === null || arg === null ? null : { mod, arg };
      },
      set: (v) => {
        if (typeof v === 'object') { polarRow.r.set(v.mod); polarRow.t.set(v.arg); if (both) { form = 'polar'; paint(); } }
        else { const p = M.parseComplexRect(v); rectRow.a.set(p.a); rectRow.b.set(p.b); if (both) { form = 'rect'; paint(); } }
      },
      clear: () => { [rectRow.a, rectRow.b, polarRow.r, polarRow.t].forEach((x) => x.clear()); },
    };
  }

  function templateWidget(spec, label) {
    const kind = spec.kind || 'boxes';
    let pattern = spec.pattern;
    if (digitsPattern(spec)) return digitsTemplate(spec, label);
    if (pattern && typeof pattern === 'object' && !Array.isArray(pattern)) return gridTemplate(spec, label, pattern);
    const forms = Array.isArray(pattern) ? pattern : [pattern === 'shown' || !pattern ? '_' : pattern];
    // algebra-keypad boxes: kind expr, or a boxes template with params {alg: true} (e.g. "quotient _, remainder _"
    // with a polynomial in each box; algebra release, item 6)
    const algBoxes = kind === 'expr' || spec.alg === true;
    const boxOpts = algBoxes ? null : { frac: true };
    const wrap = h('div', 'mi-template');
    const built = forms.map((p, fi) => {
      const items = M.parsePattern(p);
      const line = h('div', 'mi-tline');
      const slots = [];
      let n = 0;
      for (const it of items) {
        if (it.text) { line.append(txt(it.text)); continue; }
        n++;
        const L = `${label}${forms.length > 1 ? `, form ${fi + 1}` : ''}, box ${n}${kind === 'recurring' && n === 2 ? ' (leave empty if no digits come before the repeating block)' : ''}`;
        if (it.choice) { const w = toggleWidget(it.choice, L, it.prefix ? 'mi-toggle mi-chip' : 'mi-toggle'); slots.push(w); line.append(w.el); continue; }
        const w = algBoxes ? algBox(L, it.sup ? 'mi-sup' : it.sub ? 'mi-sub' : '') : numBox(L, { ...boxOpts, cls: it.sup ? 'mi-sup' : it.sub ? 'mi-sub' : '' });
        if (it.sup || it.sub) w.el.classList.add(it.sup ? 'mi-supwrap' : 'mi-subwrap');
        slots.push(w);
        line.append(w.el);
      }
      return { line, slots };
    });
    let form = 0;
    let paint = () => {};
    if (forms.length > 1) {
      const tg = h('div', 'mi-forms', { role: 'radiogroup', 'aria-label': 'Answer form' });
      const bs = forms.map((p, i) => {
        const b = h('button', 'mi-choice mi-form', { type: 'button', role: 'radio', text: p.replace(/_/g, '▢').replace(/\{([^{}]*)\}/g, (m, x) => x.replace(/\s*\/\s*/g, ' or ')) });
        b.addEventListener('click', () => { form = i; paint(); structureChanged(); });
        tg.append(b);
        return b;
      });
      paint = () => {
        bs.forEach((b, i) => { b.classList.toggle('mi-on', i === form); b.setAttribute('aria-checked', String(i === form)); });
        built.forEach((b, i) => { if (i === form) wrap.append(b.line); else b.line.remove(); });
      };
      wrap.append(tg);
      paint();
    } else wrap.append(built[0].line);
    const cur = () => built[form].slots;
    return {
      el: wrap,
      get: () => {
        // recurring decimals: the middle box (digits before the repeating block) may be left empty
        const boxes = cur().map((s, i) => { const v = s.get(); return v === null && kind === 'recurring' && i === 1 ? '' : v; });
        if (boxes.includes(null)) return null;
        return forms.length > 1 ? { form, boxes } : { boxes };
      },
      set: (v) => {
        if (v.form !== undefined && forms.length > 1) { form = v.form; paint(); }
        v.boxes.forEach((x, i) => cur()[i] && cur()[i].set(x));
      },
      clear: () => built.forEach((b) => b.slots.forEach((s) => s.clear())),
    };
  }

  // Digits template: one wide box; the value is one digit per box (core/spec.js digitsPattern).
  function digitsTemplate(spec, label) {
    const { n, base } = digitsPattern(spec);
    const b = numBox(`${label}, ${n ? `${n} ` : ''}digits${base ? ` in base ${base}` : ''}`, { hex: base === 16, cls: 'mi-wide' }, base ? `(base ${base})` : '');
    return { el: row(b.el), get: () => M.digitsValue(b.get()), set: (v) => b.set((v.boxes || []).join('')), clear: b.clear };
  }
  function gridTemplate(spec, label, pattern) {
    // matrix: "2×2", "row", "fit" (size from params.rows / params.cols)
    let rows = Number(spec.rows || 2), cols = Number(spec.cols || 2);
    const m = /^(\d+)\s*[×x]\s*(\d+)$/.exec(String(pattern.size || ''));
    if (m) { rows = +m[1]; cols = +m[2]; }
    if (pattern.size === 'row') { rows = 1; cols = Number(spec.cols || 3); }
    const grid = h('span', 'mi-matrix');
    grid.style.gridTemplateColumns = `repeat(${cols}, auto)`;
    const boxes = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const b = numBox(`${label}, row ${r + 1}, column ${c + 1}`, { frac: true });
      boxes.push(b);
      grid.append(b.el);
    }
    return {
      el: row(grid),
      get: () => { const v = boxes.map((b) => b.get()); return v.includes(null) ? null : { boxes: v }; },
      set: (v) => v.boxes.forEach((x, i) => boxes[i] && boxes[i].set(x)),
      clear: () => boxes.forEach((b) => b.clear()),
    };
  }

  function listWidget(spec, label) {
    const itemSpec = resolve(spec.items || { type: 'decimal' }, level);
    const labels = spec.labels || null;
    const fixed = M.listFixedCount(spec);
    const wrap = h('div', 'mi-list');
    const box = h('div', 'mi-items');
    const items = [];
    const add = () => {
      const i = items.length;
      const L = labels ? `${label}, ${labels[i]}` : `${label}, item ${i + 1}`;
      const w = build(itemSpec, L, true);
      const r = h('div', 'mi-item');
      r.append(h('span', 'mi-itemlabel', { text: labels ? `${labels[i]} =` : `${i + 1}.`, 'aria-hidden': 'true' }), w.el);
      const it = { w, el: r };
      // round 2 (R2-4): no ✕ on each item, so 3 items fit in a row on a phone; "Remove last" sits beside "+ add another"
      items.push(it);
      box.append(r);
      return it;
    };
    for (let i = 0; i < (fixed || 1); i++) add();
    wrap.append(box);
    let less = null;
    const paintLess = () => { if (less) less.hidden = items.length < 2; };
    if (fixed === null) {
      const more = h('button', 'mi-add', { type: 'button', text: '+ add another' });
      more.addEventListener('click', () => { const it = add(); paintLess(); structureChanged(it.el.querySelector('.mi-box')); });
      less = h('button', 'mi-less', { type: 'button', text: '− remove last', 'aria-label': 'Remove the last item' });
      less.addEventListener('click', () => { if (items.length > 1) { items.pop().el.remove(); paintLess(); structureChanged(); } });
      const row2 = h('div', 'mi-addrow'); row2.append(more, less); wrap.append(row2); paintLess();
    }
    return {
      el: wrap,
      get: () => { const v = items.map((it) => it.w.get()); return v.includes(null) ? null : v; },
      set: (v) => {
        if (fixed === null) { while (items.length < v.length) add(); while (items.length > v.length) items.pop().el.remove(); paintLess(); }
        v.forEach((x, i) => items[i] && items[i].w.set(x));
      },
      clear: () => { if (fixed === null) while (items.length > 1) items.pop().el.remove(); paintLess(); items.forEach((it) => it.w.clear()); },
    };
  }

  function partsWidget(spec, label) {
    const wrap = h('div', 'mi-parts');
    const parts = spec.parts.map((p, i) => {
      const key = letter(i);
      const L = `Part ${key}${p.label ? `, ${p.label}` : ''}`;
      const sec = h('div', 'mi-part');
      sec.append(h('p', 'mi-partlabel', { text: `(${key})${p.label ? ' ' + p.label : ''}` }));
      const w = build(resolve(p.spec, level), L, false);
      sec.append(w.el);
      wrap.append(sec);
      return { key, w };
    });
    return {
      el: wrap,
      get: () => { const o = {}; for (const p of parts) { const v = p.w.get(); if (v === null) return null; o[p.key] = v; } return o; },
      set: (v) => parts.forEach((p) => v[p.key] !== undefined && p.w.set(v[p.key])),
      clear: () => parts.forEach((p) => p.w.clear()),
    };
  }

  function build(s, label, nested) {
    s = resolve(s, level);
    if (s.parts) return partsWidget(s, label);
    const unit = s.unit && s.unit !== 'shown' ? s.unit : s.unit === 'shown' && s.unitText ? s.unitText : '';
    const pre = (w) => {
      // a short label like "k" becomes "k =" before the box
      if (!nested && s.label && s.label.length <= 3) { const r = row(txt(`${s.label} =`), w.el); return { ...w, el: r }; }
      return w;
    };
    switch (s.type) {
      case 'integer': return pre(numBox(label, {}, unit));
      case 'decimal': return pre(numBox(label, {}, unit));
      case 'angle': return pre(numBox(label + (s.rad ? ', in radians' : ', in degrees'), { deg: !s.rad }, s.rad ? 'rad' : ''));
      case 'fraction': return pre(nested ? numBox(label, { frac: true }, unit) : stackedFraction(label, false));
      case 'mixed-number': return pre(nested ? numBox(label, { frac: true }, unit) : stackedFraction(label, true));
      case 'choice': return choiceWidget(s, label);
      case 'list': return listWidget(s, label);
      case 'expression': return pre(algBox(label, 'mi-expr'));
      case 'complex': return complexWidget(s, label);
      case 'interval': return intervalWidget(s, label);
      case 'point': return coordsWidget(label, Number(s.dim || 2), false);
      case 'vector': return coordsWidget(label, Number(s.dim || 2), true);
      case 'template': return templateWidget(s, label);
      default: return numBox(label, { frac: true });
    }
  }

  // ---------- the widget for this spec ----------
  const top = build(spec, 'Answer', false);
  area.append(top.el);
  if (Array.isArray(spec.special) && spec.special.length) {
    const words = h('div', 'mi-words');
    wordButtons = spec.special.map((w) => {
      const b = h('button', 'mi-word', { type: 'button', 'aria-pressed': 'false' });
      b.textContent = w.charAt(0).toUpperCase() + w.slice(1);
      b.addEventListener('click', () => {
        word = word === w ? null : w;
        if (word) { top.clear(); }
        paintWords(); renderAll(); changed(word ? `Selected: ${w}` : `Cleared: ${w}`);
      });
      words.append(b);
      return b;
    });
    area.append(words);
  }
  function paintWords() {
    wordButtons.forEach((b, i) => { const on = word === spec.special[i]; b.classList.toggle('mi-on', on); b.setAttribute('aria-pressed', String(on)); });
    area.classList.toggle('mi-worded', !!word);
  }
  let inlineCheck = null;

  refreshFields();
  const hasBoxes = () => ed.fields.length > 0;
  if (!hasBoxes()) {
    // choice-only: no keypad, a full-width Check under the options
    inlineCheck = h('button', 'mi-check mi-inline-check', { type: 'button', text: 'Check' });
    inlineCheck.addEventListener('click', submit);
    area.append(inlineCheck);
  }

  // ---------- keypad ----------
  function currentPad() {
    const f = ed.fields[ed.cur.f];
    if (!f) return null;
    if (f.kind === 'alg') return { name: layer === 'xy' ? 'algxy' : 'alg123', opts: { vars } };
    if (f.kind === 'fracpad') return { name: 'fraction', opts: {} };
    return { name: 'number', opts: f.opts || {} };
  }
  function renderPad() {
    const p = currentPad();
    const show = activeMount === api && hasBoxes();
    pad.hidden = !show || padHidden;
    bar.hidden = !show || !padHidden;
    space.style.height = !show ? '0px' : padHidden ? 'calc(48px + env(safe-area-inset-bottom))' : 'calc(301px + env(safe-area-inset-bottom))';
    if (!p) return;
    const L = M.padLayout(p.name, p.opts);
    const compact = mq(KP_SHORT) && !mq(KP_SIDE);
    // compact number/fraction pads: no strip; its keys and a tall Check form a 5th column (4 rows instead of 6)
    const side = compact && L.strip.length <= 2 && L.rows.length === 4;
    const key = p.name + JSON.stringify(p.opts) + (compact ? ':compact' : '');
    if (key === padKey) return;
    padKey = key;
    pad.innerHTML = '';
    pad.classList.toggle('mi-compact', compact);
    const strip = h('div', 'mi-strip');
    if (!side) for (const k of L.strip) strip.append(keyBtn(k, 'mi-skey'));
    const grid = h('div', 'mi-grid');
    grid.style.gridTemplateColumns = side ? `repeat(${L.cols}, 1fr) 1.2fr` : `repeat(${L.cols}, 1fr)`;
    const chk = keyBtn('Check', 'mi-key mi-check');
    L.rows.forEach((r, i) => {
      for (const k of r) {
        const b = Array.isArray(k) ? keyBtn(k[0], 'mi-key') : keyBtn(k, 'mi-key');
        if (Array.isArray(k)) b.style.gridColumn = `span ${k[1]}`;
        if (k === 'xy' || k === '123') b.classList.add('mi-layer');
        grid.append(b);
      }
      if (!side) return;
      if (i < L.strip.length) grid.append(keyBtn(L.strip[i], 'mi-key mi-fn'));
      else if (i === L.strip.length) { chk.style.gridRow = `span ${L.rows.length - i}`; chk.classList.add('mi-tall'); grid.append(chk); }
    });
    if (!side) { chk.style.gridColumn = '1 / -1'; grid.append(chk); }
    pad.append(...(side ? [] : [strip]), grid);
    if (side) grid.style.paddingTop = '4px';
  }
  // the screen turned or was resized past a breakpoint: lay the keypad out again
  const onResize = () => { const k = padKey; padKey = ''; if (activeMount === api) { renderPad(); if (!padKey) padKey = k; } };
  addEventListener('resize', onResize);
  function keyBtn(k, cls) {
    const b = h('button', cls, { type: 'button', 'data-k': k, 'aria-label': M.keyName(k), text: k });
    if (k.length > 2 && /^[a-z]/.test(k)) b.classList.add('mi-fn');
    return b;
  }
  // keep focus on the box: don't let key taps steal it
  pad.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
  pad.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) press(b.dataset.k); });
  const barShow = h('button', 'mi-key', { type: 'button', text: '▴ Keypad', 'aria-label': 'Show keypad' });
  const barCheck = h('button', 'mi-key mi-check', { type: 'button', text: 'Check' });
  barShow.addEventListener('click', () => { padHidden = false; renderPad(); renderAll(); });
  barCheck.addEventListener('click', submit);
  bar.append(barShow, barCheck);

  function press(k) {
    if (k === 'Check') return submit();
    if (k === '▾') { padHidden = true; renderPad(); return; }
    if (k === 'xy' || k === '123') { layer = k; renderPad(); announce(k === 'xy' ? 'Letters' : 'Numbers'); return; }
    if (!hasBoxes()) return;
    if (word) { word = null; paintWords(); }
    const before = ed.cur.f;
    M.applyKey(ed, k);
    afterMove(before !== ed.cur.f || /^[←→↓]$/.test(k) ? 'move' : 'edit');
  }
  function afterMove(kind = 'move') {
    renderAll();
    renderPad();
    const f = ed.fields[ed.cur.f];
    if (f) {
      announce(`${f.label}: ${M.speakField(f)}`);
      if (document.activeElement !== f.el && (document.activeElement === document.body || root.contains(document.activeElement))) f.el.focus({ preventScroll: true });
      keepVisible(f.el);
    }
    if (kind === 'edit' || kind === 'move') onChange(getValue());
  }
  function changed(msg) { if (msg) announce(msg); onChange(getValue()); }
  function announce(s) { live.textContent = s; }
  // While answering, the whole answer area (boxes + worded buttons) sits 8 px above the keypad when it fits;
  // otherwise the box with the cursor is kept in view.
  function keepVisible(el) {
    // a long list may scroll inside itself (the page sets a max-height): bring the box into view there first
    const sc = el.closest && el.closest('.mi-items');
    if (sc && sc.scrollHeight > sc.clientHeight + 1) {
      const cr = sc.getBoundingClientRect(), er = el.getBoundingClientRect();
      if (er.top < cr.top) sc.scrollTop += er.top - cr.top - 4; else if (er.bottom > cr.bottom) sc.scrollTop += er.bottom - cr.bottom + 4;
    }
    const a = area.getBoundingClientRect();
    const kp = pad.hidden ? (bar.hidden ? null : bar.getBoundingClientRect()) : pad.getBoundingClientRect();
    // a keypad beside the answer area (landscape, R3-3) covers none of it
    const padTop = !kp || kp.left >= a.right - 1 || kp.right <= a.left + 1 ? innerHeight : kp.top;
    const r = a.height <= padTop - 8 ? a : el.getBoundingClientRect();
    if (r.bottom > padTop - 8) window.scrollBy(0, r.bottom - (padTop - 8));
    else if (r.top < 0) window.scrollBy(0, r.top - 8);
  }
  function structureChanged(focusEl) {
    refreshFields();
    if (focusEl && fieldOf.has(focusEl)) { activate(); M.setCursor(ed, ed.fields.indexOf(fieldOf.get(focusEl)), 'end'); }
    afterMove();
  }

  function submit() {
    const v = getValue();
    if (v === null) {
      const i = ed.fields.findIndex((f) => M.readField(f) === null && !(f.role === 'bottom' || f.role === 'whole'));
      announce('Fill in every box first.');
      if (i >= 0) { M.setCursor(ed, i, 'end'); renderAll(); renderPad(); ed.fields[i].el.focus({ preventScroll: true }); keepVisible(ed.fields[i].el); }
      root.classList.remove('mi-shake'); void root.offsetWidth; root.classList.add('mi-shake');
      return;
    }
    onSubmit(v);
  }

  // physical keyboard (desktop testing, external keyboards)
  function onKey(e) {
    if (activeMount !== api || !hasBoxes()) return;
    if (!root.contains(document.activeElement) && document.activeElement !== document.body) return;
    if (e.target.closest && e.target.closest('button') && e.key === 'Enter') return;
    const f = ed.fields[ed.cur.f];
    const map = { ArrowLeft: '←', ArrowRight: '→', Backspace: '⌫', '-': '−', '*': '×', '/': f && f.kind === 'alg' ? 'a/b' : 'a/b', ArrowDown: '↓' };
    let k = map[e.key] || null;
    if (e.key === 'Enter') { e.preventDefault(); submit(); return; }
    if (!k && e.key.length === 1) {
      if (/[0-9]/.test(e.key)) k = e.key;
      else if (e.key === '.') k = f && f.kind === 'fracpad' ? '↓' : '.';
      else if ('+()^,'.includes(e.key) && f && f.kind === 'alg') k = e.key;
      else if (/[a-zA-Z]/.test(e.key) && f) {
        if (f.kind === 'alg') k = e.key;
        else if (f.opts && f.opts.hex && /[a-fA-F]/.test(e.key)) k = e.key.toUpperCase();
      }
    }
    if (k === '↓' && f && f.kind !== 'fracpad') k = null;
    if (k === 'a/b' && f && f.kind === 'num' && !(f.opts && f.opts.frac)) k = null;
    if (k === 'a/b' && f && f.kind === 'fracpad') k = '↓';
    if (!k) return;
    e.preventDefault();
    press(k);
  }
  document.addEventListener('keydown', onKey);

  function activate() {
    if (activeMount && activeMount !== api) activeMount._deactivate();
    activeMount = api;
    renderPad();
  }

  // ---------- API ----------
  function getValue() {
    if (word) return word;
    return top.get();
  }
  const api = {
    getValue,
    setValue(v) {
      top.clear();
      word = null;
      if (typeof v === 'string' && Array.isArray(spec.special) && spec.special.includes(v)) word = v;
      else if (v !== null && v !== undefined) top.set(v);
      paintWords();
      refreshFields();
      M.setCursor(ed, Math.max(0, ed.cur.f), 'end');
      renderAll();
    },
    clear() {
      top.clear(); word = null; paintWords();
      refreshFields(); M.setCursor(ed, 0, 'end');
      renderAll(); renderPad();
    },
    focus() {
      activate();
      padHidden = false;
      refreshFields();
      if (hasBoxes()) {
        M.setCursor(ed, ed.cur.f || 0, 'end');
        renderAll(); renderPad();
        const f = ed.fields[ed.cur.f];
        f.el.focus({ preventScroll: true });
        keepVisible(f.el);
      } else {
        const b = area.querySelector('button');
        if (b) b.focus();
      }
    },
    destroy() {
      document.removeEventListener('keydown', onKey);
      removeEventListener('resize', onResize);
      if (activeMount === api) activeMount = null;
      root.remove();
    },
    _deactivate() { renderAll(); pad.hidden = true; bar.hidden = true; space.style.height = '0px'; },
  };
  if (!activeMount) activeMount = api;
  renderAll();
  renderPad();
  return api;
}
