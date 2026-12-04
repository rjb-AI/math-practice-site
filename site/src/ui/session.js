// Session screens: Train (engine-built), Free practice (endless, one sub-skill), Test-out (short check per topic).
// Train serves the engine's pending items first (nextUp: rescue, prerequisite detour, jump test), then the
// planned list, each refreshed with serveItem just before it is shown.
import { h, clear } from './dom.js';
import { mathHTML } from './math.js';
import { askAnswer } from './answer.js';
import {
  ctx, record, evType, makeProblem, hintFor, figureSVG, frontierList, weeklyInfo, frontierLabel,
  topicOf, topicName, subName, workingLevel, persist,
} from './ctx.js';
import { rngFor } from '../core/rng.js';

const KIND_TAG = {
  stretch: ['Stretch', 'One level up. Mistakes here don’t count against you.'],
  review: ['Review', 'Due for review.'],
  'jump-test': ['Jump test', 'You’ve been getting these right. Pass 3 to skip ahead.'],
  rescue: ['Fresh one', 'Get this one right to carry on.'],
  detour: ['Detour', 'A quick drill on a building block, then straight back.'],
};

export function loadingCard(text = 'Loading') {
  return h('div.card.skeleton', { 'aria-busy': 'true' }, h('p', text + '…'), h('div.sk-line'), h('div.sk-line.short'));
}

export function errorCard(title, detail, actions = []) {
  return h('div.card.error', { role: 'alert' }, h('p.verdict', title), detail && h('p', detail), ...actions);
}

export function weekBar(w) {
  const pct = w.target ? Math.min(100, Math.round((100 * w.gained) / w.target)) : 0;
  return h('div.bar', { role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(w.target), 'aria-valuenow': String(w.gained), 'aria-label': 'Weekly target' }, h('div.fill', { style: { width: pct + '%' } }));
}

function newSession(o) {
  return { tries: 2, ...o, id: `${o.mode}:${Date.now()}`, i: 0, served: 0, cur: null, done: false,
    stats: { answered: 0, firstRight: 0, levelUps: [], results: [] } };
}

// ---------- Train ----------
export function trainScreen(view, params) {
  let sess = ctx.active.train;
  if (!sess || params.new) {
    let items = [];
    try {
      items = ctx.engine.buildSession(ctx.state, ctx.catalog, { size: 20, now: Date.now(), rng: rngFor('session.' + Date.now()), mode: 'train' }) || [];
    } catch (e) {
      console.warn('buildSession failed', e);
      clear(view).append(errorCard('Couldn’t build a session.', String(e.message || e), [h('a.btn', { href: '#home' }, 'Home')]));
      return;
    }
    if (!items.length) {
      clear(view).append(h('h1', 'Train'), h('div.card', h('p', 'Nothing to train in the built topics right now. Free practice and sprints stay open.')),
        h('a.btn.primary', { href: '#topics' }, 'Topics'), h('a.btn', { href: '#home' }, 'Home'));
      return;
    }
    sess = ctx.active.train = newSession({ key: 'train', mode: 'train', title: 'Train', items });
    if (params.new) history.replaceState(null, '', '#train');
  }
  runSession(view, sess);
}

// ---------- Free practice ----------
export function practiceScreen(view, params) {
  const sub = params.sub || frontierList()[0]?.subskill;
  if (!sub || !ctx.subById.has(sub)) {
    clear(view).append(h('h1', 'Free practice'), h('div.card', h('p', 'Pick a sub-skill from Topics to practise.')), h('a.btn.primary', { href: '#topics' }, 'Topics'));
    return;
  }
  let sess = ctx.active.practice;
  const level = Math.min(4, Math.max(1, +params.level || 0)) || null;
  if (!sess || sess.sub !== sub || (level && level !== sess.level) || (params.back || null) !== (sess.back || null)) {
    sess = ctx.active.practice = newSession({ key: 'practice', mode: 'practice', title: 'Free practice', items: [], endless: true, back: params.back || null });
    sess.sub = sub; sess.level = level || workingLevel(sub);
  }
  runSession(view, sess);
}

// ---------- Test-out ----------
export function testOutScreen(view, topic) {
  let items;
  try { items = ctx.engine.testOutItems(ctx.catalog, topic); } catch (e) { items = []; console.warn(e); }
  if (!items.length) {
    clear(view).append(errorCard('No test-out for this topic yet.', null, [h('a.btn', { href: '#topics' }, 'Topics')]));
    return;
  }
  const sess = ctx.active.testout = newSession({ key: 'testout', mode: 'testout', title: `Test out of ${topic}`, items, tries: 1, topic });
  runSession(view, sess);
}

// The next item to serve, or null when the session is over.
function pick(sess) {
  if (sess.endless) return { item: { subskill: sess.sub, level: sess.level, kind: 'practice' }, pending: false };
  if (sess.mode === 'train') {
    const nu = ctx.engine.nextUp(ctx.state);
    if (nu && !sess.stuck) return { item: nu, pending: true };
    while (sess.i < sess.items.length) {
      const it = ctx.engine.serveItem(ctx.state, ctx.catalog, sess.items[sess.i]);
      if (it) return { item: it, pending: false };
      sess.i++;
    }
    return null;
  }
  return sess.i < sess.items.length ? { item: sess.items[sess.i], pending: false } : null;
}

function advance(view, sess) {
  if (sess.cur && !sess.cur.pending) sess.i++;
  sess.served++; sess.cur = null;
  runSession(view, sess);
}

// ---------- the problem screen ----------
async function runSession(view, sess) {
  ctx.cleanup?.();
  if (!sess.cur) {
    const next = pick(sess);
    if (!next) return finish(view, sess);
    sess.cur = next;
  }
  const { item } = sess.cur;
  const fbEl = h('div.fbwrap', { 'aria-live': 'polite' });
  const area = h('div.answer-area');
  const spacer = h('div.kp-spacer');
  const probBox = h('div', loadingCard('Making a problem'));
  clear(view).append(...header(view, sess, item), probBox, area, fbEl, footer(view, sess), spacer);

  let p = sess.cur.problem;
  if (!p) {
    try { p = sess.cur.problem = await makeProblem(item.subskill, item.level); }
    catch (e) {
      console.warn('Could not make problem', item, e);
      if (sess.mode === 'practice' || sess.cur.pending) {
        // an engine-pending item would come straight back if skipped: let the learner move past it for this session
        clear(probBox).append(errorCard('Couldn’t make this one.', `${subName(item.subskill)}, Level ${item.level}, isn’t available yet.`,
          [sess.cur.pending ? h('button.btn.primary', { onclick: () => { sess.stuck = true; sess.cur = null; runSession(view, sess); } }, 'Skip it')
            : h('a.btn', { href: '#topics' }, 'Topics')]));
        return;
      }
      clear(probBox).append(errorCard('Couldn’t make this one. Here’s another.'));
      setTimeout(() => { if (view.contains(probBox)) { sess.i++; sess.cur = null; runSession(view, sess); } }, 900);
      return;
    }
  }
  if (!view.contains(probBox)) return; // navigated away while loading

  const card = h('div.card.problem', h('div.prompt', { html: mathHTML(p.prompt) }));
  clear(probBox).append(card);
  if (p.figure) {
    const svg = await figureSVG(p.figure);
    card.append(svg ? h('div.fig', { html: svg }) : h('p', 'The figure couldn’t be drawn.'));
  }
  const hint = sess.mode === 'testout' ? null : await hintFor(item.subskill);
  if (hint) {
    // floated inside the card so it costs no extra row on small phones
    const line = h('p.hint', { hidden: true, html: mathHTML(hint) });
    const btn = h('button.btn.small.hintbtn', { 'aria-expanded': 'false', onclick: () => {
      line.hidden = !line.hidden; btn.setAttribute('aria-expanded', String(!line.hidden)); btn.textContent = line.hidden ? 'Hint' : 'Hide hint';
    } }, 'Hint');
    card.prepend(btn); card.append(line);
  }
  if (!view.contains(probBox)) return;

  const ans = askAnswer(area, fbEl, {
    spec: p.spec, answer: p.answer, solution: p.solution, tries: sess.tries, spacer,
    nextLabel: 'Next',
    onAttempt: (r) => onAttempt(sess, item, r),
    onNext: () => advance(view, sess),
  });
  ctx.cleanup = () => { ans.destroy(); ctx.cleanup = null; };
}

function header(view, sess, item) {
  const out = [];
  const t = topicOf(item.subskill);
  let count;
  if (sess.endless) count = `${sess.stats.answered} done · ${sess.stats.firstRight} right first try`;
  else {
    const left = sess.items.length - sess.i + (sess.cur?.pending ? 1 : 0);
    count = `${sess.served + 1} of ${sess.served + Math.max(1, left)}`;
  }
  const kind = item.prereq ? 'detour' : item.kind;
  const tag = KIND_TAG[kind];
  out.push(h('p.hdr', h('b', sess.title), h('span', '·'), h('span', count)));
  out.push(h('p.sub', `${t} · ${subName(item.subskill)} · Level ${item.level}`));
  if (sess.mode === 'practice') out.push(h('p.tagline', 'Practice doesn’t count as progress.'));
  if (tag) out.push(h('p.tagline', h('span.tag.' + kind, tag[0]), ' ', tag[1]));
  if (sess.mode === 'practice') {
    out.push(h('div.chips', { role: 'group', 'aria-label': 'Level' }, [1, 2, 3, 4].map((L) =>
      h('button.chip' + (L === sess.level ? '.on' : ''), { 'aria-pressed': String(L === sess.level), 'aria-label': 'Level ' + L,
        onclick: () => { sess.level = L; sess.cur = null; runSession(view, sess); } }, 'L' + L))));
  }
  return out;
}

function footer(view, sess) {
  const f = h('div.foot');
  if (sess.back) f.append(h('a.btn.primary', { href: '#' + sess.back }, sess.back === 'full' ? 'Back to your problem' : 'Back to your session'));
  if (sess.mode === 'practice') f.append(h('a.btn', { href: '#topics' }, 'Pick another'), h('a.btn', { href: '#home' }, 'Home'));
  else f.append(h('button.btn', { onclick: () => finish(view, sess) }, sess.mode === 'testout' ? 'Stop the test' : 'End session'));
  return f;
}

function onAttempt(sess, item, r) {
  if (r.final) { sess.stats.answered++; if (r.firstTry) sess.stats.firstRight++; }
  if (sess.mode === 'testout') { if (r.final) sess.stats.results.push({ subskill: item.subskill, level: item.level, correct: r.firstTry, at: Date.now() }); return {}; }

  let events = [];
  const lines = [], actions = [];
  try {
    events = record({ subskill: item.subskill, level: item.level, correct: r.solved, mode: sess.mode, kind: item.kind,
      attempt: r.attempts, session: sess.id, ...(item.prereq ? { prereq: true } : {}) });
  } catch (e) { console.warn('recordAnswer failed', e); lines.push('Couldn’t save that answer.'); }

  for (const e of events) {
    const t = evType(e);
    const nm = subName(e.subskill || item.subskill);
    const other = e.subskill && e.subskill !== item.subskill ? ` on ${nm}` : '';
    if (t === 'level-up') { sess.stats.levelUps.push(e); lines.push(`Level ${e.level} learned${other}.${e.next ? ` Level ${e.next} unlocked.` : ''}`); }
    else if (t === 'mastered') lines.push(`${nm}: all 4 levels done.`);
    else if (t === 'jump-test-offered') lines.push(`You’re cruising. Jump test next: ${e.problems || 3} problems at Level ${e.level}${other}. Pass to skip ahead.`);
    else if (t === 'jump-test-passed') lines.push(`Jump test passed${other}. You skip ahead: Level ${e.level} done.`);
    else if (t === 'jump-test-failed') lines.push('Jump test over. Back to the frontier.');
    else if (t === 'rescue') lines.push('Next: a fresh one of the same kind. Get it right to carry on.');
    else if (t === 'rescue-cleared') lines.push('Back on track.');
    else if (t === 'rescue-ended') lines.push('Read the worked solution below. We’ll move on for now; this one comes back in review tomorrow.');
    else if (t === 'prerequisite-suggested') {
      lines.push(`This one keeps catching you. Short detour first: ${e.problems || 3} problems on ${nm} (Level ${e.level}), then straight back.`);
    } else if (t === 'detour-done') lines.push(`Detour done. Back to ${subName(e.returnTo)}.`);
  }
  return { lines, actions };
}

// ---------- end of session ----------
function finish(view, sess) {
  ctx.cleanup?.();
  sess.done = true;
  if (ctx.active[sess.key] === sess) delete ctx.active[sess.key];
  if (sess.mode === 'testout') return testOutResult(view, sess);
  const s = sess.stats;
  const acc = s.answered ? Math.round((100 * s.firstRight) / s.answered) : 0;
  const nf = frontierList()[0];
  const w = weeklyInfo();
  const n = s.levelUps.length;
  clear(view).append(
    h('h1', sess.mode === 'practice' ? 'Practice done' : 'Session done'),
    h('div.card.summary',
      sess.mode === 'train' ? h('p.big', `${n} level${n === 1 ? '' : 's'} gained`) : h('p', 'Practice doesn’t count as progress.'),
      levelsBySub(s.levelUps).map(([sub, ls]) => h('p', `${subName(sub)}: Level${ls.length > 1 ? 's' : ''} ${ls.length > 1 ? ls[0] + '–' + ls[ls.length - 1] : ls[0]}`)),
      h('p', `Accuracy: ${s.firstRight} of ${s.answered} right first try (${acc}%)`),
      h('p', 'Weekly target: ', h('b', `${w.gained} of ${w.target} levels this week`)),
      weekBar(w),
      nf ? h('p', 'Next: ', h('b', frontierLabel(nf))) : h('p', 'No frontier left in the built topics.')),
    h('a.btn.primary.big', { href: '#train?new=1' }, 'Train again'),
    h('a.btn', { href: '#home' }, 'Home'),
  );
  scrollTo(0, 0);
}

function levelsBySub(ups) {
  const m = new Map();
  for (const e of ups) { if (!m.has(e.subskill)) m.set(e.subskill, []); m.get(e.subskill).push(e.level); }
  return [...m].map(([k, ls]) => [k, ls.sort((a, b) => a - b)]);
}

function testOutResult(view, sess) {
  let out = null;
  try {
    out = ctx.engine.testOut(ctx.state, ctx.catalog, sess.topic, sess.stats.results, { now: Date.now() });
    if (out?.passed) persist(out.state);
  } catch (e) { console.warn('testOut failed', e); }
  const passed = !!out?.passed;
  const right = sess.stats.results.filter((r) => r.correct).length;
  const total = sess.items.length;
  clear(view).append(
    h('h1', `Test-out: ${sess.topic} ${topicName(sess.topic)}`),
    h(`div.card.fb.${passed ? 'ok' : 'bad'}`,
      h('p.verdict', h('span.icon', { 'aria-hidden': 'true' }, passed ? '✓' : '✗'), passed ? ' Passed' : ' Not this time'),
      h('p', `${right} of ${total} right${sess.stats.results.length < total ? ` (${total - sess.stats.results.length} not answered)` : ''}.`),
      h('p', passed ? 'Levels 1 to 3 of every sub-skill here are marked as placed. Training moves past them; reviews will check they stick.'
        : 'Nothing changed. Training will cover this topic.')),
    h('a.btn.primary', { href: '#train?new=1' }, 'Train'),
    h('a.btn', { href: '#topics' }, 'Topics'),
  );
  scrollTo(0, 0);
}
