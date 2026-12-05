// One answer cycle: boxes + keypad (mountInput) -> Check -> feedback card -> Try again / Next.
// Used by sessions, full-problem steps, sprints and test-outs.
import { mountInput } from '../input/index.js';
import { h, clear, VERDICT, valueText, armTapGuard } from './dom.js';
import { mathHTML, texHTML } from './math.js';
import { checkAnswer } from './ctx.js';

const isRight = (v) => v === 'correct' || v === 'correct-note';

// Height of whatever the input module fixed to the bottom of the screen (the keypad) over the column `col`.
// In landscape on a short screen the keypad sits in the right half beside the question (R3-3): it covers
// nothing in the page column, so it counts as 0.
function keypadHeight(col) {
  let max = 0;
  const c = col && col.getBoundingClientRect();
  for (const el of document.body.querySelectorAll('*')) {
    if (getComputedStyle(el).position !== 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (!r.height || (c && c.width && (r.left >= c.right - 1 || r.right <= c.left + 1))) continue;
    if (r.bottom >= innerHeight - 2) max = Math.max(max, innerHeight - r.top);
  }
  return max;
}

/**
 * opts: {spec, answer:{value, display}, tries=2, solution:[], spacer (element),
 *        onAttempt(result) -> {lines?:[string|Node], actions?:[Node]} (called after every Check, before its card),
 *        onNext(result), nextLabel='Next', autoNext=false (sprint: skip the card when right)}
 * result: {firstTry, solved, attempts, verdict, input, final}
 */
export function askAnswer(area, fb, opts) {
  const tries = opts.tries ?? 2;
  let attempts = opts.priorAttempts || 0, firstTry = false, input = null, last = null; // priorAttempts: restored after a reload
  const box = h('div.answer-boxes');
  const msg = h('p.inline-msg', { 'aria-live': 'polite' });
  // R2-4: when the question scrolls off the top while answering, a one-line summary of it sits just above the
  // boxes (tap to read it all). It is part of the page, never pinned.
  const sumText = opts.summary ? h('span.qsum-t', { html: mathHTML(opts.summary) }) : null;
  const sum = opts.summary ? h('button.qsum', { type: 'button', hidden: true, 'aria-expanded': 'false', onclick: () => {
    const open = !sum.classList.contains('open'); sum.classList.toggle('open', open); sum.setAttribute('aria-expanded', String(open));
    sumHint.textContent = open ? '▾' : '▸';
  } }, h('span.qsum-k', 'Question'), null, sumText) : null;
  // R3-9: a chevron instead of "Show all", so the row stays one line at 200% text and on narrow screens
  const sumHint = h('span.qsum-h', { 'aria-hidden': 'true' }, '▸');
  if (sum) { sum.setAttribute('aria-label', 'Question: tap to show it all'); sum.insertBefore(sumHint, sumText); }
  clear(area).append(...(sum ? [sum] : []), box, msg);
  clear(fb);

  function mount(prev) {
    clear(box); msg.textContent = '';
    input = mountInput(box, opts.spec, { onChange() { msg.textContent = ''; }, onSubmit: submit, spacer: false });
    if (prev != null) { try { input.setValue(prev); } catch { /* ignore */ } }
    if (attempts > 0 && attempts < tries && prev == null) msg.textContent = 'You’ve had one try at this one already.';
    document.body.classList.add('answering');
    addEventListener('resize', onResize); // turning the phone moves the keypad (R3-3): make room again
    if (sum) {
      addEventListener('scroll', onScroll, { passive: true });
      const items = box.querySelector('.mi-items');
      if (items && typeof MutationObserver === 'function') { mo = new MutationObserver(() => { sizeList(); place(); }); mo.observe(items, { childList: true }); }
      sizeList();
    }
    try { input.focus(); } catch { /* ignore */ }
    place();
    requestAnimationFrame(() => { sizeList(); place(); }); // again after fonts/KaTeX settle
  }

  // reserve room for the keypad and keep the answer boxes 8 px above it
  function place() {
    if (!input) return;
    const kh = keypadHeight(area);
    if (opts.spacer) opts.spacer.style.height = (kh ? kh + 8 : 0) + 'px';
    const fit = () => { const r = box.getBoundingClientRect(); const want = r.bottom - (innerHeight - kh - 8); if (want > 0) scrollBy(0, want); };
    fit();
    if (sum) { // show the summary only when the question itself is out of view
      const pe = opts.promptEl || area.parentElement?.querySelector('.prompt');
      const pr = pe ? pe.getBoundingClientRect() : null;
      const hidden = !pr || pr.top >= 0;
      if (sum.hidden !== hidden) { sum.hidden = hidden; fit(); }
      // a list scrolling inside itself: shrink it until the summary row is on screen too
      const items = box.querySelector('.mi-items');
      if (!sum.hidden && items && items.style.maxHeight) {
        const t = sum.getBoundingClientRect().top;
        if (t < 0) { items.style.maxHeight = Math.max(54, parseFloat(items.style.maxHeight) + t - 8) + 'px'; scrollBy(0, t - 8); }
      }
    }
  }
  // While answering, the summary follows the scroll (adding a box can push the question off the top). Showing or
  // hiding it is offset by scrolling the same amount, so the boxes never move under the finger.
  let rafId = 0;
  function syncSum() {
    rafId = 0;
    if (!sum || !input) return;
    const pe = opts.promptEl || area.parentElement?.querySelector('.prompt');
    if (!pe) return;
    const off = pe.getBoundingClientRect().top < 0;
    if (off === !sum.hidden) return;
    const y0 = box.getBoundingClientRect().top;
    sum.hidden = !off;
    const dy = box.getBoundingClientRect().top - y0;
    if (dy) scrollBy(0, dy);
  }
  const onScroll = () => { if (!rafId) rafId = requestAnimationFrame(syncSum); };

  // A list taller than the room above the keypad scrolls inside itself, so the summary row, the boxes and
  // "+ add another" all stay in view together (R2-4).
  let mo = null;
  function sizeList() {
    const items = box.querySelector('.mi-items');
    if (!items || !sum) return;
    items.style.maxHeight = ''; items.style.overflowY = '';
    const kh = keypadHeight(area);
    const room = innerHeight - kh - 16 - 56 - (box.getBoundingClientRect().height - items.getBoundingClientRect().height);
    if (items.scrollHeight > room + 1 && room >= 54) { items.style.maxHeight = room + 'px'; items.style.overflowY = 'auto'; }
  }

  let resizeRaf = 0;
  const onResize = () => { if (!resizeRaf) resizeRaf = requestAnimationFrame(() => { resizeRaf = 0; sizeList(); place(); }); };
  function unmount() {
    removeEventListener('resize', onResize); if (resizeRaf) cancelAnimationFrame(resizeRaf); resizeRaf = 0;
    if (sum) { removeEventListener('scroll', onScroll); if (rafId) cancelAnimationFrame(rafId); rafId = 0; }
    if (mo) { mo.disconnect(); mo = null; }
    try { input?.destroy(); } catch (e) { console.warn('input destroy failed', e); }
    input = null;
    document.body.classList.remove('answering');
    if (opts.spacer) opts.spacer.style.height = '0px';
  }

  let busy = false;
  async function submit(value) {
    if (value == null) { msg.textContent = 'Fill in every box first.'; return; }
    if (busy) return; busy = true;
    let res; try { res = await checkAnswer(opts.spec, opts.answer.value, value); } finally { busy = false; }
    if (res.unreadable) { msg.textContent = res.note || "Couldn't read that answer. Check it and try again."; return; }
    last = value; attempts++;
    const v = res.verdict;
    if (attempts === 1) firstTry = isRight(v);
    if (sum) sum.hidden = true;
    unmount();
    clear(box).append(h('p.your', 'Your answer: ', h('b', valueText(value, opts.spec))));
    const final = isRight(v) || attempts >= tries;
    const result = { firstTry, solved: isRight(v), attempts, verdict: v, input: value, final };
    const extra = opts.onAttempt?.(result) || {};
    if (!final) return showRetry(v, res.note, extra);
    if (opts.autoNext && isRight(v)) return opts.onNext(result);
    showFinal(result, res.note, extra);
  }

  // topFirst: the card starts with something to read (the worked solution), so its top is scrolled into view
  function card(v, kids, { topFirst = false, focus = null } = {}) {
    const s = VERDICT[v] || VERDICT.wrong;
    const c = h(`div.fb.${s.cls}`, { role: 'status' }, h('p.verdict', h('span.icon', { 'aria-hidden': 'true' }, s.icon), ' ', s.word), ...kids);
    clear(fb).append(c);
    armTapGuard(); // the card replaces the boxes under the finger: a second tap of a double tap is ignored (R3-1)
    requestAnimationFrame(() => {
      const top = c.getBoundingClientRect().top;
      const btn = focus || c.querySelector('button');
      const bb = btn ? btn.getBoundingClientRect().bottom : c.getBoundingClientRect().bottom;
      if (topFirst) { if (top < 0 || top > innerHeight * 0.4) scrollBy(0, top - 8); }
      else if (bb > innerHeight || top < 0) scrollBy(0, Math.min(top - 8, bb - innerHeight + 16));
      btn?.focus({ preventScroll: true });
    });
    return c;
  }

  function showRetry(v, note, extra) {
    const again = h('button.btn.primary', { onclick: () => { clear(fb); mount(last); armTapGuard(); } }, 'Try again');
    const lines = [];
    if (note) lines.push(h('p', note));
    else if (v === 'right-value') lines.push(h('p', 'Right value, wrong form. Check the form asked for.'));
    for (const l of extra.lines || []) lines.push(typeof l === 'string' ? h('p.event', l) : l);
    card(v, [again, ...(extra.actions || []), ...lines]);
  }

  function showFinal(result, note, extra) {
    const next = h('button.btn.primary', { onclick: () => opts.onNext(result) }, opts.nextLabel || 'Next');
    const info = [];
    if (note) info.push(h('p', note));
    for (const l of extra.lines || []) info.push(typeof l === 'string' ? h('p.event', l) : l);
    if (result.solved) return card(result.verdict, [next, ...(extra.actions || []), ...info]);
    // not solved (R2-9): what to read comes first (answer and worked solution), then Next at the bottom
    const kids = [...info, h('div.side',
      h('div', h('span.k', 'You'), h('div.val', valueText(result.input, opts.spec))),
      h('div', h('span.k', 'Answer'), answerView()))];
    if (opts.solution?.length) kids.push(h('div.solution', h('p.k', 'Worked solution'), opts.solution.map((l) => h('p', { html: mathHTML(l) }))));
    kids.push(next, ...(extra.actions || []));
    card('wrong', kids, { topFirst: true, focus: next });
  }

  // the expected answer; a list is shown item by item so a long one wraps instead of scrolling sideways (R2-8)
  function answerView() {
    const d = opts.answer.display;
    if (d && Array.isArray(opts.answer.value) && /,\\\s?/.test(d)) {
      const parts = d.split(/,\\\s?/);
      return h('div.val.items', parts.map((x, i) => h('span.item', { html: texHTML(x.trim()) + (i < parts.length - 1 ? ',' : '') })));
    }
    return h('div.val', { html: d ? texHTML(d) : valueText(opts.answer.value, opts.spec) });
  }

  mount(null);
  return { destroy: unmount };
}
