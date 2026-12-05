// Session screens: Train (engine-built), Free practice (endless, one sub-skill), Test-out (short check per topic).
// Train serves the engine's pending items first (nextUp: rescue, prerequisite detour, jump test), then the
// planned list, each refreshed with serveItem just before it is shown.
import { h, clear } from './dom.js';
import { mathHTML } from './math.js';
import { askAnswer } from './answer.js';
import {
  ctx, record, evType, makeProblem, hintFor, figureSVG, frontierList, weeklyInfo, frontierLabel,
  topicOf, topicName, subName, workingLevel, persist, saveTrainSession, dropTrainSession, activeTrain, setPlacement,
  topicPlaced, nextPlacementTopic,
} from './ctx.js';
import { rngFor } from '../core/rng.js';

const KIND_TAG = {
  stretch: ['Stretch', 'One level up. Mistakes here don’t count against you.'],
  preview: ['Preview', 'A first look at the next sub-skill. Mistakes here don’t count against you.'],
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
  return { tries: 2, ...o, total: o.total ?? o.items.length, id: `${o.mode}:${Date.now()}`, i: 0, served: 0, cur: null, done: false,
    stats: { answered: 0, firstRight: 0, levelUps: [], results: [] } };
}

// ---------- Train ----------
export const TRAIN_SIZE = 20; // a Train session is always exactly 20 problems (R2-2)
export function trainScreen(view, params) {
  let sess = params.new ? null : activeTrain();
  if (!sess) {
    let items = [];
    try {
      items = ctx.engine.buildSession(ctx.state, ctx.catalog, { size: TRAIN_SIZE, now: Date.now(), rng: rngFor('session.' + Date.now()), mode: 'train' }) || [];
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
    sess = ctx.active.train = newSession({ key: 'train', mode: 'train', title: 'Train', items, total: TRAIN_SIZE });
    setPlacement({ done: true }); // training has started: Home stops offering the placement walk
    saveTrainSession(sess);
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
export function testOutScreen(view, topic, extra = {}) {
  let items;
  try { items = ctx.engine.testOutItems(ctx.catalog, topic); } catch (e) { items = []; console.warn(e); }
  if (!items.length) {
    clear(view).append(errorCard('No test-out for this topic yet.', null, [h('a.btn', { href: extra.placement ? '#train?new=1' : '#topics' }, extra.placement ? 'Train' : 'Topics')]));
    return;
  }
  const sess = ctx.active.testout = newSession({ key: 'testout', mode: 'testout', title: `Test out of ${topic}`, items, tries: 1, topic, ...extra });
  runSession(view, sess);
}

// ---------- Placement (first visit, R2-1) ----------
// Walks the study order: each built topic offers its test-out ("Know this already?") or "Start here" (Train).
export function placementScreen(view, params) {
  ctx.cleanup?.();
  if (params.testout) return testOutScreen(view, params.testout, { placement: true, back: params.back || null });
  const t = nextPlacementTopic();
  const order = ctx.skills.studyOrder.filter((x) => ctx.builtTopics.includes(x));
  if (!t) {
    clear(view).append(h('h1', 'Placement'), h('div.card', h('p', 'You’ve tested out of every built topic. Training now works on the last level of each sub-skill.')),
      h('a.btn.primary.big', { href: '#train?new=1' }, 'Start training'), h('a.btn', { href: '#home' }, 'Home'));
    return;
  }
  const subs = ctx.skills.subskills.filter((s) => s.topic === t);
  clear(view).append(
    h('h1', 'Quick placement'),
    h('p', `Topic ${order.indexOf(t) + 1} of ${order.length} in the study order. Skip what you already know: each test-out is 6 problems at Level 3, and a pass marks Levels 1–3 of the whole topic as done.`),
    h('div.card.frontier',
      h('p.big', `${t} ${topicName(t)}`),
      h('p', subs.map((s) => s.name).join(' · '))),
    h('a.btn.primary.big', { href: `#placement?testout=${t}` }, `Know this already? Test out of ${t}`),
    h('a.btn', { href: '#train?new=1' }, `Start here: train from ${t}`),
    h('a.btn', { href: '#home' }, 'Home'));
  scrollTo(0, 0);
}

// The next item to serve, or null when the session is over.
function pick(sess) {
  if (sess.endless) return { item: { subskill: sess.sub, level: sess.level, kind: 'practice' }, pending: false };
  if (sess.mode === 'train') {
    // rescue, detour and jump-test problems take slots from the 20: the session never grows (R2-2)
    if (sess.served >= sess.total) return null;
    const nu = ctx.engine.nextUp(ctx.state);
    if (nu && !sess.stuck) return { item: nu, pending: true };
    while (sess.i < sess.items.length) {
      const rest = sess.items.slice(sess.i + 1).filter((x) => x.kind === 'frontier').map((x) => x.subskill);
      const it = ctx.engine.serveItem(ctx.state, ctx.catalog, sess.items[sess.i], { exclude: new Set(rest) });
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
  if (sess.mode === 'train') saveTrainSession(sess);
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
  // restored after a reload with its last answer already final: that problem is done, move on
  if (sess.cur.tried?.final) return advance(view, sess);
  const { item } = sess.cur;
  const fbEl = h('div.fbwrap', { 'aria-live': 'polite' });
  const area = h('div.answer-area');
  const spacer = h('div.kp-spacer');
  const probBox = h('div', loadingCard('Making a problem'));
  clear(view).append(...header(view, sess, item), probBox, area, fbEl, footer(view, sess), spacer);

  let p = sess.cur.problem;
  if (!p) {
    try { p = sess.cur.problem = await makeProblem(item.subskill, item.level); if (sess.mode === 'train') saveTrainSession(sess); }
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
    priorAttempts: sess.cur.tried?.attempts || 0, summary: p.prompt,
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
  else if (sess.mode === 'train') count = `${Math.min(sess.served + 1, sess.total)} of ${sess.total}`;
  else {
    const left = sess.items.length - sess.i + (sess.cur?.pending ? 1 : 0);
    count = `${sess.served + 1} of ${sess.served + Math.max(1, left)}`;
  }
  const kind = item.prereq ? 'detour' : item.preview ? 'preview' : item.kind;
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
  if (sess.mode === 'train' && sess.cur) { sess.cur.tried = { attempts: r.attempts, final: r.final }; saveTrainSession(sess); }

  // a passed jump test folds its level-ups into one line (R2-13)
  const jp = events.find((e) => evType(e) === 'jump-test-passed');
  const upsOf = (sub) => events.filter((e) => evType(e) === 'level-up' && (e.subskill || item.subskill) === sub).map((e) => e.level).sort((a, b) => a - b);
  for (const e of events) {
    const t = evType(e);
    const nm = subName(e.subskill || item.subskill);
    const other = e.subskill && e.subskill !== item.subskill ? ` on ${nm}` : '';
    if (t === 'level-up') {
      sess.stats.levelUps.push(e);
      if (jp && (e.subskill || item.subskill) === (jp.subskill || item.subskill)) continue;
      lines.push(`Level ${e.level} learned${other}.${e.next ? ` Level ${e.next} unlocked.` : ''}`);
    } else if (t === 'mastered') lines.push(`${nm}: all 4 levels done.`);
    else if (t === 'jump-test-offered') {
      lines.push(`You’re cruising. Jump test next: ${e.problems || 3} problems at Level ${e.level}${other}. Pass to skip ahead.`);
      actions.push(declineButton());
      const off = topicOffer(item.subskill);
      if (off) actions.push(off);
    } else if (t === 'jump-test-passed') {
      const ls = upsOf(e.subskill || item.subskill);
      const done = ls.length > 1 ? `Levels ${ls[0]}–${ls[ls.length - 1]}` : `Level ${ls[0] ?? e.level}`;
      const top = ls.length ? ls[ls.length - 1] : e.level;
      lines.push(`Jump test passed${other}: ${done} done.${top < 4 ? ` Level ${top + 1} unlocked.` : ''}`);
    } else if (t === 'jump-test-failed') lines.push('Jump test over. Back to the frontier.');
    else if (t === 'rescue') lines.push('Next: a fresh one of the same kind. Get it right to carry on.');
    else if (t === 'rescue-cleared') lines.push('Back on track.');
    else if (t === 'rescue-ended') lines.push('Read the worked solution above. We’ll move on for now; this one comes back in review tomorrow.');
    else if (t === 'prerequisite-suggested') {
      lines.push(`This one keeps catching you. Short detour first: ${e.problems || 3} problems on ${nm} (Level ${e.level}), then straight back.`);
    } else if (t === 'detour-done') lines.push(`Detour done. Back to ${subName(e.returnTo)}.`);
  }
  return { lines, actions };
}

// "Not now" on a jump-test offer (R2-11): the engine drops the pending test; it can be offered again later.
function declineButton() {
  const b = h('button.btn', { onclick: () => {
    try { persist(ctx.engine.declineJumpTest(ctx.state)); } catch (e) { console.warn('declineJumpTest failed', e); }
    b.replaceWith(h('p', 'Jump test skipped. Training carries on as planned.'));
  } }, 'Not now');
  return b;
}

// Coasting on one of a topic's first sub-skills: offer to test out of the whole topic (R2-1).
const RULES_FIRST = 2; // "first sub-skills": the topic's first working set (its first 3 sub-skills)
function topicOffer(sub) {
  const t = topicOf(sub);
  const subs = ctx.skills.subskills.filter((s) => s.topic === t).map((s) => s.id);
  if (subs.indexOf(sub) > RULES_FIRST || topicPlaced(t) || ctx.badTopics.has(t)) return null;
  return h('a.btn', { href: `#placement?testout=${t}&back=train` }, `Test out of all of ${t} ${topicName(t)} instead`);
}

// ---------- end of session ----------
function finish(view, sess) {
  ctx.cleanup?.();
  sess.done = true;
  if (ctx.active[sess.key] === sess) delete ctx.active[sess.key];
  if (sess.mode === 'train') dropTrainSession();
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
  const next = passed ? nextPlacementTopic() : null;
  let buttons;
  if (sess.back === 'train') buttons = [h('a.btn.primary', { href: '#train' }, 'Back to your session'), h('a.btn', { href: '#home' }, 'Home')];
  else if (sess.placement && passed && next) buttons = [h('a.btn.primary.big', { href: `#placement?testout=${next}` }, `Next: test out of ${next} ${topicName(next)}`),
    h('a.btn', { href: '#train?new=1' }, `Start here: train from ${next}`)];
  else if (sess.placement) buttons = [h('a.btn.primary.big', { href: '#train?new=1' }, passed ? 'Start training' : `Start training at ${sess.topic}`), h('a.btn', { href: '#home' }, 'Home')];
  else buttons = [h('a.btn.primary', { href: '#train?new=1' }, 'Train'), h('a.btn', { href: '#topics' }, 'Topics')];
  clear(view).append(
    h('h1', `Test-out: ${sess.topic} ${topicName(sess.topic)}`),
    h(`div.card.fb.${passed ? 'ok' : 'bad'}`,
      h('p.verdict', h('span.icon', { 'aria-hidden': 'true' }, passed ? '✓' : '✗'), passed ? ' Passed' : ' Not this time'),
      h('p', `${right} of ${total} right${sess.stats.results.length < total ? ` (${total - sess.stats.results.length} not answered)` : ''}.`),
      h('p', passed ? 'Levels 1 to 3 of every sub-skill here are marked as placed. Training moves past them; reviews will check they stick.'
        : sess.placement ? 'Nothing changed. This is where your training starts.' : 'Nothing changed. Training will cover this topic.')),
    ...buttons,
  );
  scrollTo(0, 0);
}
