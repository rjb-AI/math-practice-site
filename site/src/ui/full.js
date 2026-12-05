// Full problems: multi-step, answered step by step. A wrong step offers "Drill this step" (free practice on that sub-skill).
import { h, clear, jumpLinks, valueText, sessionMenu, armTapGuard } from './dom.js';
import { mathHTML, texHTML } from './math.js';
import { askAnswer } from './answer.js';
import { ctx, record, makeFullProblem, figureSVG, frontierList, topicOf, topicName, subName } from './ctx.js';
import { loadingCard, errorCard } from './session.js';

// Leaving drops the steps done so far, so it sits in a small menu and asks first (R3-1)
const leaveMenu = () => h('div.foot', sessionMenu({ summary: 'Problem options', label: 'Leave this problem', ask: 'Leave this problem?', detail: 'The steps you’ve done on it aren’t kept.', yes: 'Yes, leave it',
  onYes: () => { delete ctx.active.full; location.hash = '#full?list=1'; } }));

export function fullScreen(view, params) {
  if (params.fp) return startOrResume(view, params.fp, +params.level || 0, !!params.new);
  if (ctx.active.full && !params.list) return run(view, ctx.active.full);
  listScreen(view);
}

function listScreen(view) {
  ctx.cleanup?.();
  const built = new Set(ctx.builtTopics);
  const fps = (ctx.skills.fullProblems || []).filter((f) => built.has(f.topic));
  const front = topicOf(frontierList()[0]?.subskill || '');
  const byTopic = new Map();
  for (const f of fps) { if (!byTopic.has(f.topic)) byTopic.set(f.topic, []); byTopic.get(f.topic).push(f); }
  const topics = [...byTopic.keys()].sort((a, b) => (a === front ? -1 : b === front ? 1 : ctx.skills.studyOrder.indexOf(a) - ctx.skills.studyOrder.indexOf(b)));
  clear(view).append(h('h1', 'Full problems'), h('p', 'Multi-step problems, answered one step at a time. A wrong step can send you to drill it.'));
  if (ctx.active.full) view.append(h('a.btn.primary', { href: '#full' }, 'Back to your problem'));
  if (!topics.length) { view.append(h('div.card', h('p', 'No full problems in the built topics yet.'))); return; }
  if (topics.length > 3) view.append(jumpLinks(topics.map((t) => ({ id: 'fp-' + t, label: t }))));
  for (const t of topics) {
    view.append(h('details.group', { id: 'fp-' + t, open: t === front || topics.length === 1 ? true : null },
      h('summary', `${t} ${topicName(t)}${t === front ? ' · your frontier' : ''}`),
      byTopic.get(t).map((f) => h('a.row', { href: `#full?fp=${encodeURIComponent(f.id)}&new=1` }, h('span', f.question || f.id), h('span.go', 'Start ›')))));
  }
}

async function startOrResume(view, fpId, level, fresh) {
  ctx.cleanup?.();
  const cur = ctx.active.full;
  if (cur && cur.fp.id === fpId && !fresh && (!level || level === cur.fp.level)) return run(view, cur);
  clear(view).append(loadingCard('Making the problem'));
  const lvl = level || defaultLevel(fpId);
  try {
    const fp = await makeFullProblem(fpId, lvl);
    ctx.active.full = { fp, step: 0, results: [] };
    history.replaceState(null, '', '#full');
    run(view, ctx.active.full);
  } catch (e) {
    console.warn('Full problem failed', fpId, e);
    clear(view).append(errorCard('Couldn’t make this problem.', `${fpId} isn’t available yet.`, [h('a.btn', { href: '#full?list=1' }, 'Full problems'), h('a.btn', { href: '#home' }, 'Home')]));
  }
}

function defaultLevel(fpId) {
  const t = topicOf(fpId);
  const f = frontierList().find((x) => topicOf(x.subskill) === t);
  return Math.max(2, Math.min(3, f?.level || 2));
}

async function run(view, s) {
  armTapGuard(); // R3-1: a double tap on "Next step" must not land on the new step
  ctx.cleanup?.();
  const { fp } = s;
  const card = h('div.card.problem', h('div.prompt', { html: mathHTML(fp.prompt) }));
  clear(view).append(
    h('p.hdr', h('b', 'Full problem'), h('span', '·'), h('span', `Level ${fp.level}`)),
    h('p.sub', `${topicOf(fp.id)} ${topicName(topicOf(fp.id))}`),
    card);
  if (fp.figure) { const svg = await figureSVG(fp.figure); if (svg) card.append(h('div.fig', { html: svg })); }
  const done = h('ol.steps');
  fp.steps.slice(0, s.step).forEach((st, i) => done.append(stepLine(st, s.results[i])));
  view.append(done);
  if (s.step >= fp.steps.length) return finishScreen(view, s);

  const st = fp.steps[s.step];
  if (s.results[s.step]) { // back from "Drill this step": the step is already finished, so show it done (R2-10)
    const r = s.results[s.step];
    view.append(h('p.step-prompt', h('b', `Step ${s.step + 1} of ${fp.steps.length}. `), h('span', { html: mathHTML(st.prompt) })),
      h(`div.card.fb.${r.firstTry ? 'ok' : 'bad'}`, h('p.verdict', r.firstTry ? '✓ Right first try' : r.solved ? '✓ Right on the second try' : '✗ Not solved'),
        h('p', 'Answer: ', h('span', { html: st.answer.display ? texHTML(st.answer.display) : valueText(st.answer.value, st.spec) })),
        h('button.btn.primary', { onclick: () => { s.step++; run(view, s); } }, s.step + 1 < fp.steps.length ? 'Next step' : 'See the answer')),
      leaveMenu());
    return;
  }
  const area = h('div.answer-area'), fbEl = h('div.fbwrap', { 'aria-live': 'polite' }), spacer = h('div.kp-spacer');
  const stepP = h('p.step-prompt', h('b', `Step ${s.step + 1} of ${fp.steps.length}. `), h('span', { html: mathHTML(st.prompt) }));
  view.append(
    stepP,
    h('p.sub', `Drills: ${subName(st.subskill)}`),
    area, fbEl,
    leaveMenu(),
    spacer);
  const ans = askAnswer(area, fbEl, {
    spec: st.spec, answer: st.answer, tries: 2, spacer, summary: st.prompt, promptEl: stepP,
    nextLabel: s.step + 1 < fp.steps.length ? 'Next step' : 'See the answer',
    onAttempt: (r) => {
      try { record({ subskill: st.subskill, level: fp.level, correct: r.solved, mode: 'full', kind: 'step', attempt: r.attempts, fullProblem: fp.id }); }
      catch (e) { console.warn('recordAnswer failed', e); }
      if (!r.final) return {};
      if (!s.results[s.step]) s.results[s.step] = r; // the first final result stands: re-asking after a drill can't overwrite it (R2-10)
      if (r.firstTry) return {};
      return {
        lines: [r.solved ? 'Right on the second try. A quick drill would make this step solid.' : 'This step drills one sub-skill. Practise it, then come back to this problem.'],
        actions: [h('a.btn', { href: `#practice?sub=${encodeURIComponent(st.subskill)}&level=${fp.level}&back=full` }, `Drill this step: ${subName(st.subskill)}`)],
      };
    },
    onNext: () => { s.step++; run(view, s); },
  });
  ctx.cleanup = () => { ans.destroy(); ctx.cleanup = null; };
}

function stepLine(st, r) {
  const ok = r?.firstTry;
  return h('li.done-step' + (ok ? '.ok' : '.bad'),
    h('span', { html: mathHTML(st.prompt) }), ' ',
    h('span.res', h('span', { 'aria-hidden': 'true' }, ok ? '✓ ' : '✗ '), ok ? 'right' : 'answer: ',
      ok ? '' : h('span', { html: st.answer.display ? texHTML(st.answer.display) : valueText(st.answer.value) })));
}

function finishScreen(view, s) {
  const { fp } = s;
  const right = s.results.filter((r) => r?.firstTry).length;
  delete ctx.active.full;
  view.append(
    h(`div.card.fb.${right === fp.steps.length ? 'ok' : 'near'}`,
      h('p.verdict', right === fp.steps.length ? '✓ Every step right first try' : `${right} of ${fp.steps.length} steps right first try`),
      fp.answer ? h('p', 'Answer: ', h('span', { html: fp.answer.display ? texHTML(fp.answer.display) : valueText(fp.answer.value) })) : null,
      fp.solution?.length ? h('div.solution', h('p.k', 'Worked solution'), fp.solution.map((l) => h('p', { html: mathHTML(l) }))) : null),
    h('a.btn.primary', { href: `#full?fp=${encodeURIComponent(fp.id)}&new=1` }, 'Another like this'),
    h('a.btn', { href: '#full?list=1' }, 'Full problems'),
    h('a.btn', { href: '#home' }, 'Home'));
}
