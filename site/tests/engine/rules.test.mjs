import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../../src/engine/index.js';
import { skills, BUILT, tiny, rngOf, at, T0, DAY } from './helpers.mjs';

const { RULES } = E;
const cat = () => E.catalogFrom(tiny, ['T1', 'T2', 'T3']);
const ans = (st, o, c = cat()) => E.recordAnswer(st, { mode: 'train', kind: 'frontier', at: at(0), ...o }, c);
function run(st, list, c = cat()) { const ev = []; for (const o of list) { const r = ans(st, o, c); st = r.state; ev.push(...r.events); } return { state: st, events: ev }; }
const rep = (n, o) => Array.from({ length: n }, () => ({ ...o }));

test('RULES holds every default and is frozen', () => {
  assert.equal(RULES.levelUpRight, 5); assert.equal(RULES.levelUpWindow, 6);
  assert.equal(RULES.coastStreak, 10); assert.equal(RULES.coastRate, 0.9); assert.equal(RULES.coastWindow, 20);
  assert.equal(RULES.jumpTestSize, 3); assert.deepEqual([...RULES.reviewIntervalsDays], [1, 3, 7, 21]);
  assert.equal(RULES.sessionSize, 20); assert.equal(RULES.weeklyTargetDefault, 8); assert.equal(RULES.sprintSeconds, 60);
  assert.throws(() => { RULES.levelUpRight = 1; });
});

test('createState is versioned plain JSON', () => {
  const s = E.createState();
  assert.equal(s.v, 1); assert.equal(s.settings.weeklyTarget, 8);
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
});

test('catalogFrom: study order over built topics only, with built flags', () => {
  const c = E.catalogFrom(skills, BUILT);
  assert.equal(c.topics.A3.built, true); assert.equal(c.topics.B11.built, false);
  assert.deepEqual(c.builtTopics, ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'F56', 'A10']);
  assert.equal(c.order.length, 90); assert.equal(c.order[0], 'A1.place-value');
  assert.ok(c.order.every((id) => BUILT.includes(c.subskills[id].topic)));
  assert.deepEqual(JSON.parse(JSON.stringify(c)), c);
  assert.equal(E.catalogFrom(skills, new Set(['A1'])).order.length, 8);
  assert.equal(E.catalogFrom(skills, { A1: true, A2: false }).order.length, 8);
});

test('level-up: 5 of last 6 right moves to the next level; 4 of 6 does not', () => {
  let st = E.createState();
  let r = run(st, [true, true, false, true, true].map((c) => ({ subskill: 'T1.a', level: 1, correct: c })));
  assert.equal(r.state.skills['T1.a'].mastered, 0);
  r = run(r.state, [{ subskill: 'T1.a', level: 1, correct: true }]);
  assert.equal(r.state.skills['T1.a'].mastered, 1);
  assert.ok(r.events.some((e) => e.type === 'level-up' && e.level === 1 && e.next === 2));
  assert.ok(r.events.some((e) => e.type === 'review-scheduled'));
  // only the last 6 count
  r = run(E.createState(), [true, true, true, true, false, false, true].map((c) => ({ subskill: 'T1.a', level: 1, correct: c })));
  assert.equal(r.state.skills['T1.a'].mastered, 0);
});

test('training never serves a mastered level: frontier moves up and serveItem bumps stale items', () => {
  const c = cat();
  const r = run(E.createState(), rep(5, { subskill: 'T1.a', level: 1, correct: true }));
  assert.deepEqual(E.frontier(r.state, c)[0], { subskill: 'T1.a', level: 2 });
  assert.deepEqual(E.serveItem(r.state, c, { subskill: 'T1.a', level: 1, kind: 'frontier' }), { subskill: 'T1.a', level: 2, kind: 'frontier' });
  assert.equal(E.serveItem(r.state, c, { subskill: 'T1.a', level: 2, kind: 'stretch' }).level, 3);
});

test('mastered event at level 4; only first tries count', () => {
  let st = E.createState();
  for (let l = 1; l <= 4; l++) st = run(st, rep(5, { subskill: 'T1.a', level: l, correct: true })).state;
  assert.equal(st.skills['T1.a'].mastered, 4);
  const r = run(E.createState(), rep(6, { subskill: 'T1.b', level: 1, correct: true, attempt: 2 }));
  assert.equal(r.state.skills['T1.b'].mastered, 0);
  let s2 = E.createState();
  for (let l = 1; l <= 3; l++) s2 = run(s2, rep(5, { subskill: 'T1.c', level: l, correct: true })).state;
  const last = run(s2, rep(5, { subskill: 'T1.c', level: 4, correct: true }));
  assert.ok(last.events.some((e) => e.type === 'mastered' && e.subskill === 'T1.c'));
});

test('free practice and sprints never count as progress', () => {
  const st = E.createState();
  for (const mode of ['practice', 'sprint']) {
    const r = run(st, rep(10, { subskill: 'T1.a', level: 1, correct: true, mode }));
    assert.equal(r.state, st); assert.equal(r.events.length, 0);
  }
});

test('coasting: 10 right in a row offers a 3-problem jump test one level higher', () => {
  const list = [];
  for (const s of ['T1.a', 'T1.b']) for (let i = 0; i < 5; i++) list.push({ subskill: s, level: 1, correct: true });
  const r = run(E.createState(), list);
  const off = r.events.filter((e) => e.type === 'jump-test-offered');
  assert.equal(off.length, 1);
  assert.deepEqual({ s: off[0].subskill, l: off[0].level }, { s: 'T1.b', l: 3 });
  assert.deepEqual(E.nextUp(r.state), { subskill: 'T1.b', level: 3, kind: 'jump-test' });
  assert.equal(r.state.coast.streak, 0);
});

test('coasting: 90% of the last 20 (no 10-streak) also fires', () => {
  const pattern = [];
  for (let i = 0; i < 20; i++) pattern.push(i === 8 || i === 17 ? false : true); // 18/20, longest streak 9
  const subs = ['T1.a', 'T1.b', 'T1.c'];
  // spread over sub-skills/levels so nothing finishes at level 4 first
  let st = E.createState(); const ev = [];
  pattern.forEach((c, i) => { const s = subs[i % 3]; const r = ans(st, { subskill: s, level: E.frontier(st, cat()).find((e) => e.subskill === s).level, correct: c }); st = r.state; ev.push(...r.events); });
  assert.equal(ev.filter((e) => e.type === 'jump-test-offered').length, 1);
});

test('jump test: 3 of 3 passes and skips ahead (counts as gained); a miss fails it', () => {
  let st = E.createState();
  st.pending.jump = { subskill: 'T1.a', level: 3, fromLevel: 2, asked: 0, right: 0, at: at(0) };
  st.skills['T1.a'] = { mastered: 1, placed: 0, hist: {}, review: null };
  let r = run(st, rep(3, { subskill: 'T1.a', level: 3, correct: true, kind: 'jump-test' }));
  assert.equal(r.state.skills['T1.a'].mastered, 3);
  assert.equal(r.state.pending.jump, null);
  assert.equal(r.events.filter((e) => e.type === 'level-up').length, 2);
  assert.equal(E.weekly(r.state, at(0, 5)).gained, 2);
  r = run(st, [{ subskill: 'T1.a', level: 3, correct: true, kind: 'jump-test' }, { subskill: 'T1.a', level: 3, correct: false, kind: 'jump-test' }]);
  assert.equal(r.state.pending.jump, null); assert.equal(r.state.skills['T1.a'].mastered, 1);
  assert.ok(r.events.some((e) => e.type === 'jump-test-failed'));
  assert.equal(E.declineJumpTest(st).pending.jump, null);
});

test('jump test at top level goes into the next sub-skill', () => {
  let st = E.createState();
  st.skills['T1.a'] = { mastered: 3, placed: 0, hist: {}, review: null };
  st.coast = { streak: 9, last: [] };
  const r = ans(st, { subskill: 'T1.a', level: 4, correct: true });
  const off = r.events.find((e) => e.type === 'jump-test-offered');
  assert.deepEqual({ s: off.subskill, l: off.level }, { s: 'T1.b', l: 2 });
});

test('stretch: wrong answers do not count against you; right ones do count', () => {
  let st = E.createState();
  st.coast = { streak: 4, last: [true, true, true, true] };
  let r = ans(st, { subskill: 'T1.a', level: 2, correct: false, kind: 'stretch' });
  assert.equal(r.state.coast.streak, 4); assert.equal(r.state.skills['T1.a'].hist[2], undefined);
  r = ans(st, { subskill: 'T1.a', level: 2, correct: true, kind: 'stretch' });
  assert.deepEqual(r.state.skills['T1.a'].hist[2], [true]); assert.equal(r.state.coast.streak, 5);
  r = ans(st, { subskill: 'T1.a', level: 2, correct: false, kind: 'stretch', attempt: 2 });
  assert.equal(r.state.pending.rescue, null);
});

test('stuck rescue: 2 wrong on one problem -> rescue; a fresh one must be right to carry on', () => {
  let r = run(E.createState(), [{ subskill: 'T1.a', level: 1, correct: false }, { subskill: 'T1.a', level: 1, correct: false, attempt: 2 }]);
  assert.ok(r.events.some((e) => e.type === 'rescue'));
  assert.deepEqual(E.nextUp(r.state), { subskill: 'T1.a', level: 1, kind: 'rescue' });
  const r2 = ans(r.state, { subskill: 'T1.a', level: 1, correct: false, kind: 'rescue' });
  assert.ok(E.nextUp(r2.state)); // still pending
  const r3 = ans(r2.state, { subskill: 'T1.a', level: 1, correct: true, kind: 'rescue' });
  assert.equal(E.nextUp(r3.state), null);
  assert.equal(r3.state.skills['T1.a'].hist[1].length, 1); // rescue answers don't touch the mastery window
});

test('rescue cap: 3 failed rescue problems -> move on, sub-skill due for review tomorrow', () => {
  let st = run(E.createState(), [{ subskill: 'T1.a', level: 2, correct: false }, { subskill: 'T1.a', level: 2, correct: false, attempt: 2 }]).state;
  const failRescue = (s) => run(s, [{ subskill: 'T1.a', level: 2, correct: false, kind: 'rescue' }, { subskill: 'T1.a', level: 2, correct: false, kind: 'rescue', attempt: 2 }]);
  let r = failRescue(st); assert.equal(r.state.pending.rescue.failed, 1);
  r = failRescue(r.state); assert.equal(r.state.pending.rescue.failed, 2);
  st = r.state; st.pending.detour = null; // (the detour on the 3rd rescue is tested below)
  r = failRescue(st);
  assert.equal(r.state.pending.rescue, null);
  assert.ok(r.events.some((e) => e.type === 'rescue-ended'));
  const rv = r.state.skills['T1.a'].review;
  assert.equal(rv.stage, 0); assert.equal(rv.level, 2);
  assert.equal(E.nextUp(r.state), null);
});

test('3 rescues on one sub-skill in a session -> weakest prerequisite detour, then back', () => {
  const c = cat();
  let st = E.createState();
  st.skills['T1.a'] = { mastered: 4, placed: 0, hist: {}, review: null };
  st.skills['T1.b'] = { mastered: 2, placed: 0, hist: {}, review: null };
  st.skills['T1.c'] = { mastered: 2, placed: 0, hist: {}, review: null };
  const wrong2 = [{ subskill: 'T2.d', level: 1, correct: false }, { subskill: 'T2.d', level: 1, correct: false, attempt: 2 }];
  let r = run(st, [...wrong2, ...wrong2, ...wrong2], c);
  const sug = r.events.find((e) => e.type === 'prerequisite-suggested');
  assert.ok(sug); assert.equal(sug.returnTo, 'T2.d');
  assert.ok(['T1.b', 'T1.c'].includes(sug.subskill)); assert.equal(sug.level, 3);
  const n = E.nextUp(r.state); assert.equal(n.prereq, true); assert.equal(n.kind, 'rescue');
  st = r.state;
  for (let i = 0; i < RULES.prereqDetourSize; i++) st = ans(st, { ...E.nextUp(st), correct: true }, c).state;
  assert.equal(st.pending.detour, null);
  assert.deepEqual(E.nextUp(st), { subskill: 'T2.d', level: 1, kind: 'rescue' });
  // a new session resets the count
  r = run(st, [...wrong2.map((o) => ({ ...o, at: at(1) }))], c);
  assert.equal(r.state.session.rescues['T2.d'], 1);
});

test('rescue detour with no prerequisite drops one level on the same drill', () => {
  let st = E.createState();
  st.skills['T1.a'] = { mastered: 2, placed: 0, hist: {}, review: null };
  const w = [{ subskill: 'T1.a', level: 3, correct: false }, { subskill: 'T1.a', level: 3, correct: false, attempt: 2 }];
  const r = run(st, [...w, ...w, ...w]);
  assert.deepEqual(E.nextUp(r.state), { subskill: 'T1.a', level: 2, kind: 'rescue', prereq: true, returnTo: 'T1.a' });
});

test('spaced review: 1, 3, 7, 21 days, graduate after 21; wrong goes back to 1 day', () => {
  let st = run(E.createState(), rep(5, { subskill: 'T1.a', level: 1, correct: true })).state;
  const d0 = E.dayNumber(at(0));
  assert.equal(st.skills['T1.a'].review.dueDay, d0 + 1);
  assert.equal(E.dueReviews(st, at(0)).length, 0);
  assert.equal(E.dueReviews(st, at(1)).length, 1);
  let day = 1;
  for (const gap of [3, 7, 21]) {
    st = ans(st, { subskill: 'T1.a', level: 1, correct: true, kind: 'review', at: at(day) }).state;
    assert.equal(st.skills['T1.a'].review.dueDay, d0 + day + gap); day += gap;
  }
  const wrong = ans(st, { subskill: 'T1.a', level: 1, correct: false, kind: 'review', at: at(day) }).state;
  assert.equal(wrong.skills['T1.a'].review.dueDay, d0 + day + 1); assert.equal(wrong.skills['T1.a'].review.stage, 0);
  const grad = ans(st, { subskill: 'T1.a', level: 1, correct: true, kind: 'review', at: at(day) });
  assert.equal(grad.state.skills['T1.a'].review.graduated, true);
  assert.equal(E.reviewPile(grad.state, at(day + 100)).scheduled, 0);
  // a new level on a graduated sub-skill starts a fresh schedule
  const again = run(grad.state, rep(5, { subskill: 'T1.a', level: 2, correct: true, at: at(day) })).state;
  assert.deepEqual(again.skills['T1.a'].review, { level: 2, stage: 0, dueDay: d0 + day + 1 });
});

test('level-up during an active review keeps its schedule but reviews the higher level', () => {
  let st = run(E.createState(), rep(5, { subskill: 'T1.a', level: 1, correct: true })).state;
  st = run(st, rep(5, { subskill: 'T1.a', level: 2, correct: true, at: at(0, 30) })).state;
  assert.deepEqual(st.skills['T1.a'].review, { level: 2, stage: 0, dueDay: E.dayNumber(at(0)) + 1 });
});

test('frontier follows study order, built topics only, and holds back unready prerequisites (advice)', () => {
  const c = cat();
  const st = E.createState();
  assert.deepEqual(E.frontier(st, c).map((e) => e.subskill), ['T1.a', 'T1.b', 'T1.c', 'T3.f']); // T2 waits for T1 at L2
  for (const s of ['T1.a', 'T1.b', 'T1.c']) st.skills[s] = { mastered: 2, placed: 0, hist: {}, review: null };
  assert.ok(E.frontier(st, c).some((e) => e.subskill === 'T2.e' && e.level === 1));
  st.skills['T2.e'] = { mastered: 2, placed: 0, hist: {}, review: null };
  assert.ok(!E.frontier(st, c).some((e) => e.subskill === 'T2.e')); // L3 gated on T3
  st.skills['T3.f'] = { mastered: 2, placed: 0, hist: {}, review: null };
  assert.ok(E.frontier(st, c).some((e) => e.subskill === 'T2.e' && e.level === 3));
  // unbuilt topics: not in the frontier, never hold anything back
  const c2 = E.catalogFrom(tiny, ['T2']);
  assert.deepEqual(E.frontier(E.createState(), c2).map((e) => e.subskill), ['T2.d', 'T2.e']);
  // everything held back -> held-back entries returned, flagged
  const c3 = E.catalogFrom({ ...tiny, subskills: tiny.subskills.map((s) => s.id === 'T1.a' ? { ...s, gates: [{ fromLevel: 1, needs: ['T3'] }] } : s) }, ['T1', 'T3']);
  const s3 = E.createState(); s3.skills['T3.f'] = { mastered: 4, placed: 0, hist: {}, review: null };
  ['T1.b', 'T1.c'].forEach((s) => { s3.skills[s] = { mastered: 4, placed: 0, hist: {}, review: null }; });
  assert.deepEqual(E.frontier(s3, c3), [{ subskill: 'T1.a', level: 1 }]); // T3 is ready, so not held
});

test('real catalog: A3 waits for A1 and A2 at level 2', () => {
  const c = E.catalogFrom(skills, BUILT);
  const f = E.frontier(E.createState(), c);
  assert.ok(f.every((e) => ['A1', 'F56'].includes(c.subskills[e.subskill].topic)), f.map((e) => e.subskill).join());
});

test('buildSession: 20 problems, ~60/25/15 mix, 2-3 stretch above frontier, reviews mixed', () => {
  const c = E.catalogFrom(skills, BUILT);
  let st = E.createState();
  // 5 sub-skills mastered to L2 with reviews due
  c.topics.A1.subskills.slice(3, 8).forEach((s) => { st.skills[s] = { mastered: 2, placed: 0, hist: {}, review: { level: 2, stage: 0, dueDay: E.dayNumber(T0) } }; });
  for (let seed = 1; seed <= 30; seed++) {
    const ses = E.buildSession(st, c, { now: T0, rng: rngOf(seed) });
    assert.equal(ses.length, 20);
    const n = (k) => ses.filter((x) => x.kind === k).length;
    assert.equal(n('review'), 5); assert.ok(n('stretch') >= 2 && n('stretch') <= 3); assert.equal(n('frontier'), 20 - 5 - n('stretch'));
    const fl = Object.fromEntries(E.frontier(st, c).map((e) => [e.subskill, e.level]));
    for (const x of ses) {
      if (x.kind === 'frontier') assert.equal(x.level, fl[x.subskill]);
      if (x.kind === 'stretch') assert.equal(x.level, fl[x.subskill] + 1);
    }
    for (let i = 1; i < ses.length; i++) assert.notEqual(ses[i].subskill, ses[i - 1].subskill, `seed ${seed} pos ${i}`);
  }
});

test('buildSession: review catch-up up to 40% when many are due; none due -> no review', () => {
  const c = E.catalogFrom(skills, BUILT);
  const st = E.createState();
  [...c.topics.A1.subskills, ...c.topics.A2.subskills].forEach((s) => { st.skills[s] = { mastered: 4, placed: 0, hist: {}, review: { level: 4, stage: 0, dueDay: E.dayNumber(T0) - 2 } }; });
  assert.equal(E.buildSession(st, c, { now: T0, rng: rngOf(1) }).filter((x) => x.kind === 'review').length, 8); // 14 due -> capped at 40%
  const six = E.createState(); c.topics.A2.subskills.forEach((s) => { six.skills[s] = st.skills[s]; });
  assert.equal(E.buildSession(six, c, { now: T0, rng: rngOf(1) }).filter((x) => x.kind === 'review').length, 6); // 6 due -> all 6
  const fresh = E.buildSession(E.createState(), c, { now: T0, rng: rngOf(1) });
  assert.equal(fresh.filter((x) => x.kind === 'review').length, 0);
  assert.equal(fresh.length, 20);
});

test('buildSession: pending jump test and rescue come first; practice is user-picked; sprint uses mastered only', () => {
  const c = cat();
  const st = E.createState();
  st.pending.jump = { subskill: 'T1.a', level: 2, fromLevel: 1, asked: 1, right: 1, at: T0 };
  st.pending.rescue = { subskill: 'T1.b', level: 1 };
  const ses = E.buildSession(st, c, { now: T0, rng: rngOf(2) });
  assert.deepEqual(ses.slice(0, 3).map((x) => x.kind), ['rescue', 'jump-test', 'jump-test']);
  assert.equal(ses.length, 20);
  assert.deepEqual(E.buildSession(st, c, { now: T0, rng: rngOf(2), mode: 'practice' }), []);
  assert.deepEqual(E.buildSession(E.createState(), c, { now: T0, rng: rngOf(2), mode: 'sprint' }), []);
  st.skills['T1.c'] = { mastered: 2, placed: 0, hist: {}, review: null };
  const sp = E.buildSession(st, c, { now: T0, rng: rngOf(2), mode: 'sprint', size: 5 });
  assert.ok(sp.every((x) => x.subskill === 'T1.c' && x.level === 2 && x.kind === 'sprint'));
  assert.throws(() => E.buildSession(st, c, {}));
});

test('buildSession is deterministic for the same rng', () => {
  const c = E.catalogFrom(skills, BUILT);
  assert.deepEqual(E.buildSession(E.createState(), c, { now: T0, rng: rngOf(9) }), E.buildSession(E.createState(), c, { now: T0, rng: rngOf(9) }));
});

test('weekly: Monday-start local week, default target 8, placed levels do not count', () => {
  let st = E.createState();
  st = run(st, rep(5, { subskill: 'T1.a', level: 1, correct: true, at: at(-1) })).state;   // Sunday: last week
  st = run(st, rep(5, { subskill: 'T1.b', level: 1, correct: true, at: at(0) })).state;    // Monday
  st = run(st, rep(5, { subskill: 'T1.c', level: 1, correct: true, at: at(6) })).state;    // Sunday
  assert.deepEqual(E.weekly(st, at(6, 30)), { target: 8, gained: 2, weekStart: new Date(2027, 0, 4).getTime() });
  assert.equal(E.weekly(st, at(7)).gained, 0);
  assert.equal(E.setWeeklyTarget(st, 12).settings.weeklyTarget, 12);
  const t = E.testOut(E.createState(), cat(), 'T1', ['T1.a', 'T1.a', 'T1.b', 'T1.b'].map((s) => ({ subskill: s, correct: true, at: at(0) })));
  assert.equal(E.weekly(t.state, at(0, 5)).gained, 0);
});

test('testOut: 2 per placement sample at level 3; pass marks levels 1-3 placed with spread reviews', () => {
  const c = cat();
  const items = E.testOutItems(c, 'T1');
  assert.deepEqual(items.map((x) => [x.subskill, x.level]), [['T1.a', 3], ['T1.a', 3], ['T1.b', 3], ['T1.b', 3]]);
  const res = (cs) => items.map((x, i) => ({ subskill: x.subskill, correct: cs[i] }));
  let r = E.testOut(E.createState(), c, 'T1', res([true, true, true, false]), { now: T0 }); // 3/4 < 5/6
  assert.equal(r.passed, false);
  r = E.testOut(E.createState(), c, 'T1', res([true, true, true, true]), { now: T0 });
  assert.equal(r.passed, true);
  for (const s of ['T1.a', 'T1.b', 'T1.c']) { assert.equal(r.state.skills[s].mastered, 3); assert.equal(r.state.skills[s].placed, 3); }
  const due = ['T1.a', 'T1.b', 'T1.c'].map((s) => r.state.skills[s].review.dueDay - E.dayNumber(T0));
  assert.deepEqual(due, [3, 4, 5]);
  assert.deepEqual(E.frontier(r.state, c)[0], { subskill: 'T1.a', level: 4 });
  // real catalog: A3 with 6 problems, 5 right but none on one sample -> fail; 5 right spread -> pass
  const rc = E.catalogFrom(skills, BUILT);
  const it = E.testOutItems(rc, 'A3'); assert.equal(it.length, 6);
  const mk = (cs) => it.map((x, i) => ({ subskill: x.subskill, correct: cs[i] }));
  assert.equal(E.testOut(E.createState(), rc, 'A3', mk([true, true, true, true, false, true]), { now: T0 }).passed, true);
  assert.equal(E.testOut(E.createState(), rc, 'A3', mk([true, true, true, true, false, false]), { now: T0 }).passed, false);
  assert.equal(E.testOut(E.createState(), rc, 'A3', mk([true, true, true, true, true]).slice(0, 5), { now: T0 }).passed, false); // incomplete
});

test('fluency sprint keeps the best score per sub-skill', () => {
  let st = E.createState();
  let r = E.recordSprint(st, { subskill: 'T1.a', score: 12, at: T0 }); assert.equal(r.best, true);
  r = E.recordSprint(r.state, { subskill: 'T1.a', score: 9, at: T0 }); assert.equal(r.best, false); assert.equal(r.state.sprint['T1.a'].best, 12);
  r = E.recordSprint(r.state, { subskill: 'T1.a', score: 15, at: T0 }); assert.equal(r.state.sprint['T1.a'].best, 15);
});

test('recordAnswer is pure: the input state is not changed', () => {
  const st = E.createState(); const before = JSON.stringify(st);
  ans(st, { subskill: 'T1.a', level: 1, correct: true });
  assert.equal(JSON.stringify(st), before);
  assert.throws(() => E.recordAnswer(st, { subskill: 'T1.a', level: 1, correct: true }));
});

test('save/load are safe no-ops without localStorage; export/import round-trip; bad imports throw', () => {
  const st = run(E.createState(), rep(5, { subskill: 'T1.a', level: 1, correct: true })).state;
  assert.equal(E.saveState(st), false); assert.equal(E.loadState(), null);
  assert.deepEqual(E.importState(E.exportState(st)), st);
  assert.throws(() => E.importState('nope'), /not valid/);
  assert.throws(() => E.importState('{"a":1}'), /Not a progress file/);
  assert.throws(() => E.importState('{"v":99}'), /newer/);
  const partial = E.importState('{"v":1,"skills":{"x":{"mastered":2,"placed":0,"hist":{},"review":null}}}');
  assert.equal(partial.settings.weeklyTarget, 8); assert.equal(partial.skills.x.mastered, 2);
});

test('save/load use localStorage when present', () => {
  const mem = {}; globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  try {
    const st = E.createState(); st.settings.weeklyTarget = 5;
    assert.equal(E.saveState(st), true); assert.equal(E.loadState().settings.weeklyTarget, 5);
    globalThis.localStorage = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('full'); } };
    assert.equal(E.saveState(st), false); assert.equal(E.loadState(), null);
  } finally { delete globalThis.localStorage; }
});

test('reviews of sub-skills in the frontier working set wait; a right first try above the review level counts as the review', () => {
  const c = cat();
  let st = E.createState();
  st.skills['T1.a'] = { mastered: 1, placed: 0, hist: {}, review: { level: 1, stage: 0, dueDay: E.dayNumber(T0) } };
  const ses = E.buildSession(st, c, { now: T0, rng: rngOf(3) });
  assert.equal(ses.filter((x) => x.kind === 'review').length, 0);
  const r = ans(st, { subskill: 'T1.a', level: 2, correct: true, at: T0 });
  assert.deepEqual(r.state.skills['T1.a'].review, { level: 1, stage: 1, dueDay: E.dayNumber(T0) + 3 });
  const w = ans(st, { subskill: 'T1.a', level: 2, correct: false, at: T0 });
  assert.equal(w.state.skills['T1.a'].review.stage, 0); // a miss one level up doesn't reset the review
});

test('round 2: a finished sub-skill hands its slot to a frontier sub-skill outside the working set (R2-14)', () => {
  const c = cat();
  let st = E.createState();
  for (let l = 1; l <= 4; l++) st = run(st, rep(5, { subskill: 'T1.a', level: l, correct: true })).state;
  const f = E.frontier(st, c);
  const item = { subskill: 'T1.a', level: 4, kind: 'frontier' };
  assert.equal(E.serveItem(st, c, item).subskill, f[0].subskill); // default unchanged
  const ex = new Set([f[0].subskill]);
  const got = E.serveItem(st, c, item, { exclude: ex });
  assert.ok(got && !ex.has(got.subskill), 'skips the sub-skill already in the working set');
});

test('round 2: preview items (whole working set on level 4) are marked preview (R2-12)', () => {
  const c = cat();
  let st = E.createState();
  for (const s of ['T1.a', 'T1.b', 'T1.c']) for (let l = 1; l <= 3; l++) st = run(st, rep(5, { subskill: s, level: l, correct: true })).state;
  const items = E.buildSession(st, c, { now: at(0), rng: rngOf(3), size: 20 });
  const st2 = items.filter((x) => x.kind === 'stretch');
  assert.ok(st2.length > 0);
  for (const x of st2) assert.equal(x.preview, true);
});

test('migrate repairs damaged sub-skill records and settings, and reports what it fixed (R3-4)', () => {
  const repairs = [];
  const s = E.migrate({ v: 1, settings: { weeklyTarget: 'abc' }, pending: { rescue: { subskill: 'T1.a', level: 9 }, detour: 5, jump: null },
    skills: { a: { mastered: 'two', hist: null, review: 5 }, b: { mastered: 9, placed: -1, hist: { 1: 'yes', 2: [true, 'x', false], 7: [true] }, review: { level: 3 } }, c: { mastered: 2 } },
    log: [{ at: 1, subskill: 'a', level: 1, how: 'level' }, 'junk'], coast: 7, stats: [] }, repairs);
  assert.deepEqual(s.skills.a, { mastered: 0, placed: 0, hist: {}, review: null });
  assert.deepEqual(s.skills.b, { mastered: 4, placed: 0, hist: { 2: [true, false] }, review: null });
  assert.deepEqual(s.skills.c, { mastered: 2, placed: 0, hist: {}, review: null });       // older shape: filled in quietly
  assert.equal(s.settings.weeklyTarget, 8);
  assert.equal(s.pending.rescue, null); assert.equal(s.pending.detour, null);
  assert.equal(s.log.length, 1); assert.deepEqual(s.coast, { streak: 0, last: [] });
  assert.ok(repairs.includes('weekly target') && repairs.includes('b: placed') && repairs.includes('pending rescue'));
  const ok = []; E.migrate(E.createState(), ok); assert.deepEqual(ok, []);                  // a good state needs no repair
  assert.equal(E.importState('{"v":1,"settings":{"weeklyTarget":99}}').settings.weeklyTarget, 40);
});

test('loadStateInfo: ok, repaired, and unreadable (kept as a backup)', () => {
  const mem = {}; globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); } };
  try {
    assert.equal(E.loadStateInfo().status, 'none');
    E.saveState(E.createState()); assert.equal(E.loadStateInfo().status, 'ok');
    mem[E.STORAGE_KEY] = JSON.stringify({ v: 1, skills: { x: { mastered: 'two' } } });
    const r = E.loadStateInfo(); assert.equal(r.status, 'repaired'); assert.equal(r.state.skills.x.mastered, 0);
    mem[E.STORAGE_KEY] = '{"v":2}';
    const u = E.loadStateInfo(); assert.equal(u.status, 'unreadable'); assert.equal(u.state, null); assert.equal(mem[E.BACKUP_KEY], '{"v":2}');
  } finally { delete globalThis.localStorage; }
});
