// One answer cycle: boxes + keypad (mountInput) -> Check -> feedback card -> Try again / Next.
// Used by sessions, full-problem steps, sprints and test-outs.
import { mountInput } from '../input/index.js';
import { h, clear, VERDICT, valueText } from './dom.js';
import { mathHTML, texHTML } from './math.js';
import { checkAnswer } from './ctx.js';

const isRight = (v) => v === 'correct' || v === 'correct-note';

// Height of whatever the input module fixed to the bottom of the screen (the keypad).
function keypadHeight() {
  let max = 0;
  for (const el of document.body.querySelectorAll('*')) {
    if (getComputedStyle(el).position !== 'fixed') continue;
    const r = el.getBoundingClientRect();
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
  let attempts = 0, firstTry = false, input = null, last = null;
  const box = h('div.answer-boxes');
  const msg = h('p.inline-msg', { 'aria-live': 'polite' });
  clear(area).append(box, msg);
  clear(fb);

  function mount(prev) {
    clear(box); msg.textContent = '';
    input = mountInput(box, opts.spec, { onChange() { msg.textContent = ''; }, onSubmit: submit, spacer: false });
    if (prev != null) { try { input.setValue(prev); } catch { /* ignore */ } }
    document.body.classList.add('answering');
    try { input.focus(); } catch { /* ignore */ }
    place();
    requestAnimationFrame(place); // again after fonts/KaTeX settle
  }

  // reserve room for the keypad and keep the answer boxes 8 px above it
  function place() {
    if (!input) return;
    const kh = keypadHeight();
    if (opts.spacer) opts.spacer.style.height = (kh ? kh + 8 : 0) + 'px';
    const r = box.getBoundingClientRect();
    const want = r.bottom - (innerHeight - kh - 8);
    if (want > 0) scrollBy(0, want);
  }

  function unmount() {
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
    unmount();
    clear(box).append(h('p.your', 'Your answer: ', h('b', valueText(value, opts.spec))));
    const final = isRight(v) || attempts >= tries;
    const result = { firstTry, solved: isRight(v), attempts, verdict: v, input: value, final };
    const extra = opts.onAttempt?.(result) || {};
    if (!final) return showRetry(v, res.note, extra);
    if (opts.autoNext && isRight(v)) return opts.onNext(result);
    showFinal(result, res.note, extra);
  }

  function card(v, ...kids) {
    const s = VERDICT[v] || VERDICT.wrong;
    const c = h(`div.fb.${s.cls}`, { role: 'status' }, h('p.verdict', h('span.icon', { 'aria-hidden': 'true' }, s.icon), ' ', s.word), ...kids);
    clear(fb).append(c);
    requestAnimationFrame(() => {
      const top = c.getBoundingClientRect().top;
      const btn = c.querySelector('button');
      const bb = btn ? btn.getBoundingClientRect().bottom : c.getBoundingClientRect().bottom;
      if (bb > innerHeight || top < 0) scrollBy(0, Math.min(top - 8, bb - innerHeight + 16));
      btn?.focus({ preventScroll: true });
    });
    return c;
  }

  function showRetry(v, note, extra) {
    const again = h('button.btn.primary', { onclick: () => { clear(fb); mount(last); } }, 'Try again');
    const lines = [];
    if (note) lines.push(h('p', note));
    else if (v === 'right-value') lines.push(h('p', 'Right value, wrong form. Check the form asked for.'));
    for (const l of extra.lines || []) lines.push(typeof l === 'string' ? h('p.event', l) : l);
    card(v, again, ...(extra.actions || []), ...lines);
  }

  function showFinal(result, note, extra) {
    const next = h('button.btn.primary', { onclick: () => opts.onNext(result) }, opts.nextLabel || 'Next');
    const kids = [next, ...(extra.actions || [])];
    if (note) kids.push(h('p', note));
    for (const l of extra.lines || []) kids.push(typeof l === 'string' ? h('p.event', l) : l);
    if (!result.solved) {
      kids.push(h('div.side',
        h('div', h('span.k', 'You'), h('div', valueText(result.input, opts.spec))),
        h('div', h('span.k', 'Answer'), h('div', { html: opts.answer.display ? texHTML(opts.answer.display) : valueText(opts.answer.value, opts.spec) }))));
      if (opts.solution?.length) kids.push(h('div.solution', h('p.k', 'Worked solution'), opts.solution.map((l) => h('p', { html: mathHTML(l) }))));
    }
    card(result.solved ? result.verdict : 'wrong', ...kids);
  }

  mount(null);
  return { destroy: unmount };
}
