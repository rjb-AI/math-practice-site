// Recording answers: mastery windows, level-up, coasting -> jump test, stuck rescue, spaced review,
// test-out, fluency sprints and the weekly target. Every function returns a new state; inputs are never changed.
import { RULES } from './rules.js';
import { clone, skillOf } from './state.js';
import { dayNumber, weekStart } from './time.js';
import { frontier, weakestPrerequisite, masteredOf } from './catalog.js';

const LAST = RULES.levels;

function scheduleReview(st, id, level, at, events, { stage = 0, dueDay } = {}) {
  const sk = skillOf(st, id);
  const r = sk.review;
  if (r && !r.graduated) {
    r.level = Math.max(r.level, level);          // keep its place in the schedule; review the higher level
  } else {
    sk.review = { level, stage, dueDay: dueDay ?? dayNumber(at) + RULES.reviewIntervalsDays[stage] };
  }
  events.push({ type: 'review-scheduled', subskill: id, level: sk.review.level, dueDay: sk.review.dueDay });
}

// Mark every level up to `level` mastered. how: 'level' (5 of 6), 'jump' (jump test), 'placed' (test-out).
function masterUpTo(st, id, level, at, how, events, reviewOpts) {
  const sk = skillOf(st, id);
  if (level <= sk.mastered) return;
  for (let l = sk.mastered + 1; l <= level; l++) {
    st.log.push({ at, subskill: id, level: l, how });
    if (how !== 'placed') events.push({ type: 'level-up', subskill: id, level: l, next: l < LAST ? l + 1 : null, how });
    delete sk.hist[l];
  }
  sk.mastered = level;
  if (how === 'placed') sk.placed = Math.max(sk.placed, level);
  if (level >= LAST && how !== 'placed') events.push({ type: 'mastered', subskill: id });
  scheduleReview(st, id, level, at, events, reviewOpts);
}

function passReview(st, id, at, events) {
  const sk = skillOf(st, id), r = sk.review;
  r.stage++;
  if (r.stage >= RULES.reviewIntervalsDays.length && RULES.graduateAfterLast) {
    sk.review = { level: r.level, graduated: true };
    events.push({ type: 'review-graduated', subskill: id, level: r.level });
  } else {
    r.stage = Math.min(r.stage, RULES.reviewIntervalsDays.length - 1);
    r.dueDay = dayNumber(at) + RULES.reviewIntervalsDays[r.stage];
    events.push({ type: 'review-scheduled', subskill: id, level: r.level, dueDay: r.dueDay });
  }
}

function pushWindow(sk, level, correct) {
  const h = (sk.hist[level] = sk.hist[level] || []);
  h.push(!!correct);
  if (h.length > RULES.levelUpWindow) h.splice(0, h.length - RULES.levelUpWindow);
  return h.filter(Boolean).length >= RULES.levelUpRight;
}

function jumpTarget(st, catalog, id) {
  const fl = masteredOf(st, id) + 1;
  if (fl < LAST) return { subskill: id, level: fl + 1, fromLevel: fl };
  if (catalog) {
    const next = frontier(st, catalog).find((e) => e.subskill !== id && !e.heldBack);
    if (next) return { subskill: next.subskill, level: Math.min(next.level + 1, LAST), fromLevel: next.level };
  }
  if (fl === LAST) return { subskill: id, level: LAST, fromLevel: LAST };
  return null;
}

function updateCoast(st, catalog, id, correct, at, events) {
  const c = st.coast;
  c.streak = correct ? c.streak + 1 : 0;
  c.last.push(!!correct);
  if (c.last.length > RULES.coastWindow) c.last.splice(0, c.last.length - RULES.coastWindow);
  const rate = c.last.filter(Boolean).length / c.last.length;
  const coasting = c.streak >= RULES.coastStreak || (c.last.length >= RULES.coastWindow && rate >= RULES.coastRate);
  if (!coasting || st.pending.jump) return;
  st.coast = { streak: 0, last: [] };            // fresh evidence needed before the next offer
  const t = jumpTarget(st, catalog, id);
  if (!t) return;
  st.pending.jump = { ...t, asked: 0, right: 0, at };
  st.stats.jumpOffered++;
  events.push({ type: 'jump-test-offered', subskill: t.subskill, level: t.level, problems: RULES.jumpTestSize });
}

function triggerRescue(st, catalog, id, level, events, failed = 0) {
  st.pending.rescue = failed ? { subskill: id, level, failed } : { subskill: id, level };
  const n = (st.session.rescues[id] = (st.session.rescues[id] || 0) + 1);
  st.stats.rescues++;
  events.push({ type: 'rescue', subskill: id, level, count: n });
  if (n < RULES.rescuesBeforePrereq || st.session.prereqSuggested[id] || st.pending.detour) return;
  let target = catalog ? weakestPrerequisite(st, catalog, id, level) : null;
  let tLevel;
  if (target) tLevel = Math.min(masteredOf(st, target) + 1, LAST);
  else if (level > 1) { target = id; tLevel = level - 1; }   // no prerequisite: one level easier on the same drill
  else return;
  st.session.prereqSuggested[id] = true;
  st.stats.prereqSuggested++;
  st.pending.detour = { subskill: target, level: tLevel, left: RULES.prereqDetourSize, returnTo: id };
  events.push({ type: 'prerequisite-suggested', subskill: target, level: tLevel, returnTo: id, problems: RULES.prereqDetourSize });
}

/**
 * Record one answer. answer: {subskill, level, correct, mode='train', kind='frontier', at, attempt=1, session?}
 * `attempt` is the try number on the same problem (only the first try counts toward mastery).
 * `session` is any id for the current session (default: the local day). `catalog` is optional but
 * needed for prerequisite detours and for jump tests "into the next sub-skill".
 */
export function recordAnswer(state, answer, catalog = null) {
  const { subskill: id, level, correct, mode = 'train', kind = 'frontier', at, attempt = 1 } = answer;
  if (mode !== 'train') return { state, events: [] };   // free practice and sprints never count as progress
  if (typeof at !== 'number') throw new Error('recordAnswer needs `at` (a timestamp)');
  const st = clone(state);
  const events = [];
  const key = answer.session ?? `day:${dayNumber(at)}`;
  if (st.session.key !== key) st.session = { key, rescues: {}, prereqSuggested: {} };
  const sk = skillOf(st, id);
  const first = attempt <= 1;

  if (kind === 'jump-test') {
    const j = st.pending.jump;
    if (!j || j.subskill !== id || !first) return { state: st, events };
    j.asked++; if (correct) j.right++;
    if (j.right >= RULES.jumpTestPass) {
      st.pending.jump = null; st.stats.jumpPassed++;
      events.push({ type: 'jump-test-passed', subskill: id, level: j.level });
      masterUpTo(st, id, j.level, at, 'jump', events);
    } else if (j.asked - j.right > RULES.jumpTestSize - RULES.jumpTestPass) {
      st.pending.jump = null; st.stats.jumpFailed++;
      events.push({ type: 'jump-test-failed', subskill: id, level: j.level });
    }
    return { state: st, events };
  }

  if (kind === 'rescue') {
    const d = st.pending.detour;
    if (d && (answer.prereq || (id === d.subskill && level === d.level))) {   // prerequisite detour problem
      if (first && level > sk.mastered && pushWindow(sk, level, correct)) masterUpTo(st, id, level, at, 'level', events);
      if (first && --d.left <= 0) { st.pending.detour = null; events.push({ type: 'detour-done', returnTo: d.returnTo }); }
      return { state: st, events };
    }
    if (correct) { st.pending.rescue = null; events.push({ type: 'rescue-cleared', subskill: id, level }); return { state: st, events }; }
    if (attempt < RULES.rescueAfterWrongTries) return { state: st, events };   // a try is left on this problem
    // a failed rescue problem: another fresh one, up to a cap; then move on and review it tomorrow
    const failed = ((st.pending.rescue && st.pending.rescue.subskill === id ? st.pending.rescue.failed : 0) || 0) + 1;
    if (failed >= RULES.rescueMaxFailed) {
      st.pending.rescue = null;
      const sk2 = skillOf(st, id); const due = dayNumber(at) + RULES.reviewIntervalsDays[0];
      if (sk2.review && !sk2.review.graduated) { sk2.review.level = Math.max(sk2.review.level, level); sk2.review.stage = 0; sk2.review.dueDay = Math.min(sk2.review.dueDay, due); }
      else sk2.review = { level, stage: 0, dueDay: due };
      events.push({ type: 'rescue-ended', subskill: id, level, failed });
      events.push({ type: 'review-scheduled', subskill: id, level: sk2.review.level, dueDay: sk2.review.dueDay });
      return { state: st, events };
    }
    triggerRescue(st, catalog, id, level, events, failed);   // must get one right to carry on
    return { state: st, events };
  }

  if (kind === 'review') {
    const r = sk.review;
    if (first && r && !r.graduated) {
      const today = dayNumber(at);
      if (correct) passReview(st, id, at, events);
      else {
        r.stage = 0; r.dueDay = today + RULES.reviewIntervalsDays[0];
        events.push({ type: 'review-scheduled', subskill: id, level: r.level, dueDay: r.dueDay, reset: true });
      }
    }
    if (!correct && attempt >= RULES.rescueAfterWrongTries) triggerRescue(st, catalog, id, level, events);
    return { state: st, events };
  }

  // frontier, stretch (and anything else in Train)
  const isStretch = kind === 'stretch';
  if (first) {
    if (level > sk.mastered && !(isStretch && !correct)) {   // wrong stretch answers don't count against you
      if (pushWindow(sk, level, correct)) masterUpTo(st, id, level, at, 'level', events);
    }
    if (!(isStretch && !correct)) updateCoast(st, catalog, id, correct, at, events);
    // implicit review: a right first try above a due review level counts as passing that review
    const r = skillOf(st, id).review;
    if (correct && r && !r.graduated && level > r.level && r.dueDay <= dayNumber(at)) passReview(st, id, at, events);
  }
  if (!isStretch && !correct && attempt >= RULES.rescueAfterWrongTries) triggerRescue(st, catalog, id, level, events);
  return { state: st, events };
}

export function declineJumpTest(state) {
  const st = clone(state); st.pending.jump = null; return st;
}

// The problems for a topic test-out: `testOutPerSample` problems per placement sample, at `testOutLevel`.
export function testOutItems(catalog, topic) {
  const t = catalog.topics[topic];
  if (!t) throw new Error(`Unknown topic ${topic}`);
  return t.placement.flatMap((s) => Array.from({ length: RULES.testOutPerSample }, () => ({ subskill: s, level: RULES.testOutLevel, kind: 'test-out' })));
}

/**
 * results: [{subskill, correct, at?}] for the items from testOutItems. Pass = at least 5 of 6 right overall,
 * with no placement sample at 0. A pass marks levels 1..3 of every sub-skill in the topic as placed
 * (not counted toward the weekly target) and spreads their first reviews over days 3..14.
 */
export function testOut(state, catalog, topic, results, { now } = {}) {
  const t = catalog.topics[topic];
  if (!t) throw new Error(`Unknown topic ${topic}`);
  const at = now ?? Math.max(...results.map((r) => r.at).filter((x) => typeof x === 'number'));
  if (!Number.isFinite(at)) throw new Error('testOut needs `now` or results with `at`');
  const per = RULES.testOutPerSample;
  let right = 0, ok = true;
  for (const s of t.placement) {
    const rs = results.filter((r) => r.subskill === s).slice(0, per);
    const k = rs.filter((r) => r.correct).length;
    if (rs.length < per || k < RULES.testOutMinPerSample) ok = false;
    right += k;
  }
  const total = t.placement.length * per;
  const passed = ok && total > 0 && right >= Math.ceil(RULES.testOutMinRightShare * total - 1e-9);
  if (!passed) return { state, passed: false, right, total, events: [] };
  const st = clone(state);
  const events = [];
  const [lo, hi] = RULES.placedReviewSpreadDays;
  t.subskills.forEach((id, i) => {
    const dueDay = dayNumber(at) + lo + (i % (hi - lo + 1));
    masterUpTo(st, id, RULES.testOutLevel, at, 'placed', events, { stage: 1, dueDay });
  });
  events.push({ type: 'placed', topic, level: RULES.testOutLevel });
  return { state: st, passed: true, right, total, events };
}

// Sub-skills available for a fluency sprint (mastered at least level 1), at their mastered level.
export function sprintPool(state, catalog) {
  return catalog.order.filter((id) => masteredOf(state, id) >= 1).map((id) => ({ subskill: id, level: masteredOf(state, id), kind: 'sprint' }));
}

// Keep the best sprint score per sub-skill. Returns {state, best: true when it's a new best}.
export function recordSprint(state, { subskill, score, at }) {
  const prev = state.sprint[subskill];
  if (prev && prev.best >= score) return { state, best: false };
  const st = clone(state);
  st.sprint[subskill] = { best: score, at };
  return { state: st, best: true };
}

export function weekly(state, now) {
  const from = weekStart(now);
  const gained = state.log.filter((e) => e.how !== 'placed' && e.at >= from && e.at <= now).length;
  return { target: state.settings.weeklyTarget, gained, weekStart: from };
}

export function setWeeklyTarget(state, n) {
  const v = Math.max(1, Math.min(100, Math.round(Number(n) || RULES.weeklyTargetDefault)));
  const st = clone(state); st.settings.weeklyTarget = v; return st;
}
