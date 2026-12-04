// Every tunable number of the learning engine lives here (CONTRACT §6, MVP Plan §2–3).
// Change a value here and every rule follows it. Frozen so nothing changes it by accident.
const deepFreeze = (o) => { Object.values(o).forEach((v) => v && typeof v === 'object' && deepFreeze(v)); return Object.freeze(o); };

export const RULES = deepFreeze({
  levels: 4,                      // every sub-skill has levels 1..4

  // Auto level-up: `levelUpRight` right among the last `levelUpWindow` first tries at that level.
  levelUpWindow: 6,
  levelUpRight: 5,

  // Coasting detector (counts first tries on frontier and stretch problems in Train).
  coastStreak: 10,                // 10 right in a row, or
  coastWindow: 20,                // at least 90% of the last 20
  coastRate: 0.9,

  // Jump test: 3 problems one level above the frontier. Pass = 3 of 3 (stops at the first miss).
  jumpTestSize: 3,
  jumpTestPass: 3,

  // Stretch problems per Train session (one level above the frontier).
  stretchMin: 2,
  stretchMax: 3,

  // Stuck rescue: 2 wrong tries on one problem -> worked solution + one fresh problem that must be right.
  rescueAfterWrongTries: 2,
  rescuesBeforePrereq: 3,         // 3 rescues on one sub-skill in a session -> prerequisite detour
  rescueMaxFailed: 3,             // 3 failed rescue problems in a row -> show the solution, move on, review it tomorrow
  prereqDetourSize: 3,            // problems in that detour, then straight back

  // Spaced review of mastered levels (days). A wrong review goes back to the first interval.
  reviewIntervalsDays: [1, 3, 7, 21],
  graduateAfterLast: true,        // passing the 21-day review retires the item (keeps the pile bounded)
  placedReviewSpreadDays: [3, 14],// test-out: first reviews spread over these days so they don't all land at once

  // Session mix (Train).
  sessionSize: 20,
  reviewShare: 0.25,
  reviewMaxShare: 0.4,            // catch-up ceiling when more reviews are due than the normal share
  frontierWidth: 3,               // frontier problems rotate over the first 3 frontier sub-skills

  // Frontier advice: a sub-skill is held back until its prerequisite topics reach this level.
  prereqTopicLevel: 2,

  // Weekly target (new levels per Monday-start week, local time).
  weeklyTargetDefault: 8,

  // Test-out per topic: 2 problems per placement sample at level 3; pass = 5 of 6 with no sample at 0 of 2.
  testOutPerSample: 2,
  testOutLevel: 3,
  testOutMinRightShare: 5 / 6,
  testOutMinPerSample: 1,

  // Fluency sprint.
  sprintSeconds: 60,
});

export const MODES = Object.freeze(['train', 'practice', 'sprint']);
export const KINDS = Object.freeze(['frontier', 'review', 'stretch', 'jump-test', 'rescue']);
