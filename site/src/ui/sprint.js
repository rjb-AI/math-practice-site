// Fluency sprint: 60 seconds on one sub-skill you have already learned. One try each; best score kept per sub-skill
// in the engine state (sprintPool / recordSprint), so it travels with export/import.
import { h, clear, armTapGuard } from './dom.js';
import { mathHTML } from './math.js';
import { askAnswer } from './answer.js';
import { ctx, makeProblem, persist, topicOf, subName } from './ctx.js';
import { loadingCard } from './session.js';

const seconds = () => ctx.engine.RULES?.sprintSeconds || 60;

export function sprintScreen(view, params = {}) {
  ctx.cleanup?.();
  let pool = [];
  try { pool = ctx.engine.sprintPool(ctx.state, ctx.catalog) || []; } catch (e) { console.warn('sprintPool failed', e); }
  pool = pool.filter((x) => !ctx.badTopics.has(topicOf(x.subskill)));
  const pick = params.sub && pool.find((x) => x.subskill === params.sub);
  if (pick) return start(view, pick);
  clear(view).append(h('h1', 'Fluency sprint'));
  if (!pool.length) {
    view.append(h('div.card', h('p', 'Sprints use levels you’ve already learned. Train first, then come back to build speed.')),
      h('a.btn.primary', { href: '#train' }, 'Train'), h('a.btn', { href: '#home' }, 'Home'));
    return;
  }
  view.append(h('p', `${seconds()} seconds on one sub-skill. How many can you get right? One try each. Sprints don’t change your levels.`));
  for (const x of pool) {
    const best = ctx.state.sprint?.[x.subskill]?.best;
    view.append(h('a.row.card', { href: `#sprint?sub=${encodeURIComponent(x.subskill)}` },
      h('span', `${subName(x.subskill)} · Level ${x.level}`), h('span.go', best != null ? `Best ${best} ›` : 'Start ›')));
  }
  view.append(h('a.btn', { href: '#home' }, 'Home'));
}

function start(view, it) {
  const s = { end: Date.now() + seconds() * 1000, right: 0, tried: 0, over: false };
  const clock = h('span.clock');
  let ans = null;
  const tick = () => {
    const left = Math.max(0, Math.ceil((s.end - Date.now()) / 1000));
    clock.textContent = `${left} s left`;
    if (left <= 0) stop();
  };
  const timer = setInterval(tick, 250);
  function stop() { if (s.over) return; s.over = true; clearInterval(timer); ans?.destroy(); ctx.cleanup = null; result(view, it, s); }
  ctx.cleanup = () => { clearInterval(timer); ans?.destroy(); s.over = true; ctx.cleanup = null; };

  async function next() {
    if (s.over) return;
    const box = h('div', loadingCard('Next'));
    const area = h('div.answer-area'), fbEl = h('div.fbwrap', { 'aria-live': 'polite' }), spacer = h('div.kp-spacer');
    clear(view).append(h('p.hdr', h('b', 'Sprint'), h('span', '·'), clock, h('span', '·'), h('span', `${s.right} right`)),
      h('p.sub', `${subName(it.subskill)} · Level ${it.level}`), box, area, fbEl,
      h('div.foot', h('button.btn', { onclick: stop }, 'Stop')), spacer);
    armTapGuard(); // R3-1
    tick();
    let prob;
    try { prob = await makeProblem(it.subskill, it.level); } catch (e) { console.warn(e); return stop(); }
    if (s.over) return;
    clear(box).append(h('div.card.problem', h('div.prompt', { html: mathHTML(prob.prompt) })));
    ans = askAnswer(area, fbEl, {
      spec: prob.spec, answer: prob.answer, tries: 1, spacer, autoNext: true,
      onAttempt: (r) => { s.tried++; if (r.firstTry) s.right++; return {}; },
      onNext: () => next(),
    });
  }
  next();
}

function result(view, it, s) {
  let best = false;
  try {
    const out = ctx.engine.recordSprint(ctx.state, { subskill: it.subskill, score: s.right, at: Date.now() });
    best = out.best; persist(out.state);
  } catch (e) { console.warn('recordSprint failed', e); }
  const prev = ctx.state.sprint?.[it.subskill]?.best ?? s.right;
  clear(view).append(
    h('h1', 'Sprint done'),
    h('div.card.summary', h('p.big', `${s.right} right`), h('p', `${s.tried} tried in ${seconds()} seconds. ${subName(it.subskill)}.`),
      h('p', best ? 'New best score.' : `Best score: ${prev}`)),
    h('button.btn.primary.big', { onclick: () => start(view, it) }, 'Go again'),
    h('a.btn', { href: '#sprint' }, 'Other sprints'),
    h('a.btn', { href: '#home' }, 'Home'));
  scrollTo(0, 0);
}
