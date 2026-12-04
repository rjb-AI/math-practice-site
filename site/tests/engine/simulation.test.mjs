import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate, report } from './simulate.mjs';

const R = Object.fromEntries(['strong', 'weak', 'coaster', 'skipper'].map((n) => [n, simulate(n, { days: 60 })]));

test('60-day scripted learners (A1–A10 + F56 built)', (t) => {
  for (const line of report(Object.values(R)).split('\n')) t.diagnostic(line);
  for (const r of Object.values(R)) {
    assert.ok(r.maxDue <= 20, `${r.name}: review pile due ${r.maxDue}`);          // bounded
    assert.ok(r.maxScheduled <= 60, `${r.name}: scheduled ${r.maxScheduled}`);
    assert.ok(r.levelsGained > 0, r.name);
  }
  assert.ok(R.coaster.levelsGained > R.strong.levelsGained && R.strong.levelsGained > R.weak.levelsGained);
  assert.ok(R.weak.levelsGained > R.skipper.levelsGained * 0.5);
  assert.ok(R.coaster.stats.jumpPassed > 20, 'coaster is pushed ahead by jump tests');
  assert.ok(R.weak.stats.rescues / R.weak.sessions > R.strong.stats.rescues / R.strong.sessions, 'weak learner gets more rescues');
  assert.ok(R.weak.stats.prereqSuggested > 0, 'weak learner gets prerequisite detours');
  assert.ok(R.strong.weeklyGained.slice(0, 8).every((g) => g >= 8), 'strong learner meets the default target of 8');
});

test('long run: the review pile stays bounded and drains for a learner who finishes', () => {
  const r = simulate('strong', { days: 180 });
  assert.ok(r.maxDue <= 20);
  assert.equal(r.subskillsDone, 90);
  assert.ok(r.daily.slice(-7).every((d) => d.due <= 2));
});

test('simulation is deterministic for a seed', () => {
  const a = simulate('skipper', { days: 30, seed: 4 }), b = simulate('skipper', { days: 30, seed: 4 });
  assert.deepEqual(a.state, b.state);
});
