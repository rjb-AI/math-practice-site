// Building Train sessions and choosing what to serve next.
import { RULES } from './rules.js';
import { dayNumber } from './time.js';
import { frontier, masteredOf } from './catalog.js';
import { sprintPool } from './record.js';

// Reviews that are due today or overdue, most overdue first.
export function dueReviews(state, now) {
  const today = dayNumber(now);
  const out = [];
  for (const [id, sk] of Object.entries(state.skills)) {
    const r = sk.review;
    if (r && !r.graduated && r.dueDay <= today) out.push({ subskill: id, level: r.level, dueDay: r.dueDay });
  }
  return out.sort((a, b) => a.dueDay - b.dueDay || (a.subskill < b.subskill ? -1 : 1));
}

// Size of the review pile: due now, and all scheduled (not yet graduated).
export function reviewPile(state, now) {
  const scheduled = Object.values(state.skills).filter((s) => s.review && !s.review.graduated).length;
  return { due: dueReviews(state, now).length, scheduled };
}

// Problems the engine wants served before the session continues (call before every planned item):
// a prerequisite detour, then a pending rescue problem, then a jump test.
export function nextUp(state) {
  const { detour, rescue, jump } = state.pending;
  if (detour) return { subskill: detour.subskill, level: detour.level, kind: 'rescue', prereq: true, returnTo: detour.returnTo };
  if (rescue) return { subskill: rescue.subskill, level: rescue.level, kind: 'rescue' };
  if (jump) return { subskill: jump.subskill, level: jump.level, kind: 'jump-test' };
  return null;
}

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}

function stretchCandidates(f) {
  const work = f.slice(0, RULES.frontierWidth);
  const up = work.filter((e) => e.level < RULES.levels).map((e) => ({ subskill: e.subskill, level: e.level + 1 }));
  if (up.length) return up;
  // whole working set is on its top level: preview the next sub-skills instead
  return f.slice(RULES.frontierWidth, RULES.frontierWidth + 2).map((e) => ({ subskill: e.subskill, level: e.level, preview: true }));
}

// Spread the three kinds evenly through the session, then avoid the same sub-skill twice in a row.
function interleave(queues) {
  const total = Object.values(queues).reduce((n, q) => n + q.length, 0);
  const want = Object.fromEntries(Object.entries(queues).map(([k, q]) => [k, q.length]));
  const used = Object.fromEntries(Object.keys(queues).map((k) => [k, 0]));
  const out = [];
  for (let pos = 0; pos < total; pos++) {
    let best = null, bestScore = -Infinity;
    for (const k of Object.keys(queues)) {
      if (used[k] >= want[k]) continue;
      const score = (want[k] * (pos + 1)) / total - used[k];
      if (score > bestScore + 1e-9) { best = k; bestScore = score; }
    }
    out.push(queues[best][used[best]++]);
  }
  // greedy pass: take the next planned item whose sub-skill differs from the previous one
  const rest = out.slice(), res = [];
  while (rest.length) {
    const prev = res.length ? res[res.length - 1].subskill : null;
    let k = rest.findIndex((x) => x.subskill !== prev);
    if (k < 0) k = 0;
    res.push(rest.splice(k, 1)[0]);
  }
  return res;
}

/**
 * Build a session. Train: pending jump test / rescue first, then ~60% frontier, ~25% due review
 * (up to 40% when reviews have piled up), 2–3 stretch. Sprint: mastered sub-skills in random order.
 * Free practice ('practice') is chosen by the learner, so it returns [].
 */
export function buildSession(state, catalog, { size = RULES.sessionSize, now, rng, mode = 'train' } = {}) {
  if (typeof now !== 'number' || typeof rng !== 'function') throw new Error('buildSession needs `now` and `rng`');
  if (mode === 'practice') return [];
  if (mode === 'sprint') {
    const pool = shuffle(sprintPool(state, catalog), rng);
    return pool.length ? Array.from({ length: size }, (_, i) => pool[i % pool.length]) : [];
  }
  const head = [];
  const nu = nextUp(state);
  if (nu) head.push(nu);
  const j = state.pending.jump;
  if (j) for (let k = j.asked + (nu && nu.kind === 'jump-test' ? 1 : 0); k < RULES.jumpTestSize; k++) head.push({ subskill: j.subskill, level: j.level, kind: 'jump-test' });
  const room = Math.max(0, size - head.length);

  const f = frontier(state, catalog);
  const work = f.slice(0, RULES.frontierWidth);
  // a sub-skill being worked at its frontier is already practised one level up: its review waits
  const inWork = new Set(work.map((e) => e.subskill));
  const due = dueReviews(state, now).filter((r) => !inWork.has(r.subskill));
  let nRev = Math.min(due.length, Math.round(room * RULES.reviewShare));
  if (due.length > nRev) nRev = Math.min(due.length, Math.round(room * RULES.reviewMaxShare));
  const sc = work.length ? stretchCandidates(f) : [];
  let nStr = sc.length ? RULES.stretchMin + Math.floor(rng() * (RULES.stretchMax - RULES.stretchMin + 1)) : 0;
  nStr = Math.min(nStr, Math.max(0, room - nRev));
  let nFront = work.length ? room - nRev - nStr : 0;
  if (!work.length) nRev = Math.min(due.length, room);       // nothing left to learn: review only

  const frontierQ = Array.from({ length: nFront }, (_, i) => ({ ...work[i % work.length], kind: 'frontier' }));
  frontierQ.forEach((e) => delete e.heldBack);
  const reviewQ = shuffle(due.slice(0, nRev).map((r) => ({ subskill: r.subskill, level: r.level, kind: 'review' })), rng);
  const stretchQ = Array.from({ length: nStr }, (_, i) => ({ ...sc[i % sc.length], kind: 'stretch' }));
  return [...head, ...interleave({ frontier: frontierQ, review: reviewQ, stretch: stretchQ })];
}

/**
 * Bring a planned item up to date just before it is served (levels may have moved mid-session).
 * Frontier items never serve a level that is already mastered; stretch stays one above the frontier.
 * Returns null when the item no longer applies (e.g. a jump test that was already finished).
 */
export function serveItem(state, catalog, item, { exclude } = {}) {
  // exclude: sub-skills already in the session's working set. When a planned sub-skill is finished mid-session,
  // its slot goes to the first frontier sub-skill outside that set (R2-14), so the next new sub-skill comes in.
  const nextFrontier = () => { const f = frontier(state, catalog); return (exclude && f.find((e) => !exclude.has(e.subskill))) || f[0]; };
  const m = masteredOf(state, item.subskill);
  const L = RULES.levels;
  if (item.kind === 'jump-test') {
    const j = state.pending.jump;
    return j ? { subskill: j.subskill, level: j.level, kind: 'jump-test' } : null;
  }
  if (item.kind === 'rescue') return nextUp(state) && nextUp(state).kind === 'rescue' ? nextUp(state) : null;
  if (item.kind === 'frontier') {
    if (item.level > m) return item;
    if (m < L) return { ...item, level: m + 1 };
    const next = nextFrontier();
    return next ? { subskill: next.subskill, level: next.level, kind: 'frontier' } : null;
  }
  if (item.kind === 'stretch') {
    if (item.preview) return item.level > m ? item : (m < L ? { ...item, level: m + 1 } : null); // a first look at the next sub-skill
    if (item.level > m + 1) return item;
    if (m + 2 <= L) return { ...item, level: m + 2 };
    if (m + 1 <= L) return { ...item, level: m + 1 };
    const next = nextFrontier();
    return next ? { subskill: next.subskill, level: Math.min(next.level + 1, L), kind: 'stretch' } : null;
  }
  return item;
}
