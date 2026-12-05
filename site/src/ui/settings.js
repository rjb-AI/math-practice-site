// Settings: weekly target, export (copy text), import (paste), reset. No alert/confirm/prompt: inline confirmations only.
import { h, clear, jumpLinks } from './dom.js';
import { ctx, persist, weeklyInfo, setWeeklyTarget, dropActive } from './ctx.js';

export function settingsScreen(view) {
  ctx.cleanup?.();
  const w = weeklyInfo();
  let target = w.target;
  const tVal = h('span.big', String(target));
  const tMsg = h('p.inline-msg', { 'aria-live': 'polite' });
  const step = (d) => { target = Math.max(1, Math.min(40, target + d)); tVal.textContent = String(target); tMsg.textContent = ''; };

  const exp = h('textarea.io', { readonly: true, rows: '4', 'aria-label': 'Progress export text' });
  const expMsg = h('p.inline-msg', { 'aria-live': 'polite' });
  const imp = h('textarea.io', { rows: '4', 'aria-label': 'Paste a progress export here', placeholder: 'Paste an export here' });
  const impMsg = h('p.inline-msg', { 'aria-live': 'polite' });
  const resetBox = h('div');

  const makeExport = () => { try { exp.value = ctx.engine.exportState(ctx.state); expMsg.textContent = ''; } catch (e) { expMsg.textContent = 'Couldn’t make an export.'; console.warn(e); } };

  async function copy() {
    makeExport();
    try { await navigator.clipboard.writeText(exp.value); expMsg.textContent = 'Copied. Paste it somewhere safe.'; }
    catch { exp.focus(); exp.select(); expMsg.textContent = 'Text selected. Copy it with your phone’s Copy.'; }
  }

  function doImport() {
    const text = imp.value.trim();
    if (!text) { impMsg.textContent = 'Paste an export first.'; return; }
    let s;
    try { s = ctx.engine.importState(text); } catch (e) { s = null; console.warn('import failed', e); }
    if (!s || typeof s !== 'object') { impMsg.textContent = 'This isn’t a progress export. Nothing was changed.'; return; }
    persist(s); dropActive(); imp.value = '';
    impMsg.textContent = 'Progress restored.';
  }

  function askReset() {
    clear(resetBox).append(h('div.card.fb.bad',
      h('p.verdict', 'Erase all progress?'), h('p', 'Levels, reviews and the weekly count go back to zero. Export first if you might want them back.'),
      h('button.btn.danger', { onclick: () => { persist(ctx.engine.createState()); dropActive({ erase: true }); clear(resetBox).append(h('p.inline-msg', 'Progress erased.')); } }, 'Yes, erase everything'),
      h('button.btn', { onclick: () => clear(resetBox) }, 'Keep my progress')));
  }

  clear(view).append(
    h('h1', 'Settings'),
    jumpLinks([{ id: 'set-target', label: 'Weekly target' }, { id: 'set-export', label: 'Export' }, { id: 'set-import', label: 'Import' }, { id: 'set-reset', label: 'Reset' }]),
    h('section', { id: 'set-target' }, h('h2', 'Weekly target'), h('p', 'New levels to gain each week.'),
      h('div.stepper', h('button.btn.sq', { 'aria-label': 'Fewer', onclick: () => step(-1) }, '−'), tVal, h('button.btn.sq', { 'aria-label': 'More', onclick: () => step(1) }, '+')),
      h('button.btn.primary', { onclick: () => { try { setWeeklyTarget(target); tMsg.textContent = `Saved: ${weeklyInfo().target} levels a week.`; } catch (e) { console.warn(e); tMsg.textContent = 'Couldn’t save the target.'; } } }, 'Save target'), tMsg),
    h('section', { id: 'set-export' }, h('h2', 'Export progress'), h('p', 'A backup as text. Keep it in your notes.'), h('button.btn.primary', { onclick: copy }, 'Copy export'), exp, expMsg),
    h('section', { id: 'set-import' }, h('h2', 'Import progress'), h('p', 'Replaces the progress on this device.'), imp, h('button.btn.primary', { onclick: doImport }, 'Import'), impMsg),
    h('section', { id: 'set-reset' }, h('h2', 'Reset'), h('button.btn.danger', { onclick: askReset }, 'Erase all progress'), resetBox),
    h('a.btn', { href: '#home' }, 'Home'));
  makeExport();
}
