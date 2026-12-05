# Learning engine

The engine decides what you practise next and records how you did. It is plain JavaScript with no page code: every function takes the learner's state and returns a new one. It never reads the clock or makes random numbers itself; the app passes in the time (`now` / `at`, in milliseconds) and a random-number function (`rng`). Every number below lives in the `RULES` object in `rules.js`.

## Contents

- [Words used here](#words-used-here)
- [The rules](#the-rules)
- [What a Train session contains](#what-a-train-session-contains)
- [How the app uses it](#how-the-app-uses-it)
- [Saving](#saving)
- [Simulated learners](#simulated-learners)

## Words used here

- **Sub-skill:** one kind of problem, such as "add fractions with unlike bottoms". Each has levels 1 to 4.
- **Mastered level:** the highest level you have proven. A sub-skill is finished when level 4 is mastered.
- **Frontier:** for each unfinished sub-skill, the lowest level you haven't mastered. The list follows the study order in `skills.json`, but only for topics that are built.
- **First try:** only your first answer to a problem counts toward mastery. A second try can still trigger a rescue.

## The rules

1. **Level up.** Get 5 of your last 6 first tries right at a level and that level is mastered. You move up and Train never serves that easier level again, except as review.
2. **Coasting detector.** If you get 10 frontier or stretch problems right in a row, or at least 90% of your last 20, you are offered a **jump test**: 3 problems one level above your frontier on the sub-skill you were just doing. If that sub-skill is already on level 4, the test goes into the next sub-skill instead. Get all 3 right and you skip ahead: the levels up to the tested one are mastered and count toward your weekly target. The test stops at the first miss. After an offer, the detector starts counting again from zero, so it can't fire twice in a row. You can decline it.
   - *Why 3 of 3:* the test is a level above where you are. 2 of 3 is 67%, well below the 5-of-6 (83%) bar for ordinary level-ups, so anything less than all 3 isn't enough proof.
3. **Stretch problems.** Each Train session has 2 or 3 problems one level above your frontier, labelled "stretch". A wrong stretch answer is ignored completely. A right one is counted as evidence for that higher level and toward the coasting detector.
4. **Stuck rescue.** Two wrong tries on one problem: the app shows the worked solution, then one fresh problem of the same kind, which you must get right to carry on. A rescue problem has the usual two tries; failing it gives you another one. After 3 failed rescue problems in a row (`RULES.rescueMaxFailed`) the engine stops: the worked solution is shown, Train moves on, and the sub-skill is put in review for tomorrow (event `rescue-ended`). Rescue answers don't count toward mastery.
5. **Prerequisite detour.** On the 3rd rescue on one sub-skill in the same session, the engine suggests 3 problems on that sub-skill's weakest prerequisite (the prerequisite with the lowest mastered level), then brings you straight back to the rescue problem. Prerequisites are the sub-skill's listed `uses`, the sub-skills of its topic's `dependsOn` topics, and any topic a level gate needs. A sub-skill with no prerequisites (A1) gets 3 problems one level easier on the same drill instead. This happens at most once per sub-skill per session.
6. **Spaced review.** When you master a level, that sub-skill gets a review 1 day later, then 3, 7 and 21 days after each correct review. Passing the 21-day review retires it. A wrong review goes back to 1 day. Each sub-skill has one review item, for its highest mastered level; mastering a new level keeps the item's place in the schedule rather than restarting it. While a sub-skill is in your current frontier group its review waits, and a right first try one level above a due review counts as passing that review.
7. **Frontier advice.** A sub-skill is held back from the frontier until the topics it depends on (and the topics its level gates need) are mastered to level 2. This is advice, not a lock: free practice is always open, and if everything is held back the engine offers the held-back ones rather than nothing. Topics that aren't built never hold anything back.
8. **Weekly target.** Default 8 new levels a week. The week starts on Monday, in your local time. Levels from ordinary level-ups and jump tests count. Levels placed by a test-out don't, because they aren't new learning.
9. **Free practice and fluency sprints never count as progress.** Their answers change nothing in your record.
10. **Test-out.** Any topic can be tested out: 2 problems for each of its placement samples (listed in `skills.json`), at level 3. Pass by getting at least 5 of 6 right, with at least 1 right on every sample. A pass marks levels 1 to 3 of every sub-skill in that topic as placed; level 4 stays on your frontier. Their first reviews are spread over days 3 to 14 so they don't all arrive on one day.
11. **Fluency sprint.** 60 seconds on sub-skills you have mastered at least to level 1, at your mastered level. Your best score per sub-skill is kept.

## What a Train session contains

20 problems by default:

- Anything the engine is waiting on comes first: a pending rescue, prerequisite detour or jump test.
- **About 25% review** (5 problems): due reviews, most overdue first, shuffled. If more are due than that, up to 40% (8) to catch up.
- **2 or 3 stretch** problems.
- **The rest frontier** (about 12): rotating over the first 3 frontier sub-skills in study order.

The three kinds are spread evenly through the session, and the same sub-skill never appears twice in a row when that can be avoided.

Round 2: when the whole working set is on Level 4, the stretch items preview the next sub-skills and carry `preview: true` (the app labels them "Preview"). `serveItem(state, catalog, item, {exclude})` gives a finished sub-skill's planned slot to the first frontier sub-skill outside `exclude`, so the next new sub-skill comes in. The app keeps a Train session at exactly 20 problems: anything from `nextUp` (rescue, detour, jump test) uses one of the 20 slots.

## How the app uses it

```js
import * as E from './src/engine/index.js';
const catalog = E.catalogFrom(skills, builtTopicIds);
let state = E.loadState() ?? E.createState();
const plan = E.buildSession(state, catalog, { now: Date.now(), rng: Math.random });
for (const planned of plan) {
  let extra;
  while ((extra = E.nextUp(state))) serve(extra);              // rescue / detour / jump test first
  const item = E.serveItem(state, catalog, planned);           // refreshes the level; null = skip it
  if (item) serve(item);
}
// serve(item): show the problem, then for each try:
//   ({ state, events } = E.recordAnswer(state, { ...item, correct, mode: 'train', at: Date.now(), attempt, session }, catalog));
//   E.saveState(state);
```

- `recordAnswer(state, answer, catalog)` takes `{subskill, level, correct, mode, kind, at}` plus two optional fields: `attempt` (1 for the first try, 2 for the second) and `session` (any id for the current session; default is the local day). Pass the catalog as the third argument so detours and "next sub-skill" jump tests work.
- Events it returns: `level-up`, `mastered` (level 4 done), `jump-test-offered`, `jump-test-passed`, `jump-test-failed`, `rescue`, `rescue-cleared`, `rescue-ended`, `prerequisite-suggested`, `detour-done`, `review-scheduled`, `review-graduated`.
- Other helpers: `frontier`, `weekly(state, now) → {target, gained, weekStart}`, `setWeeklyTarget`, `testOutItems` + `testOut(state, catalog, topic, results, {now})`, `sprintPool`, `recordSprint`, `declineJumpTest`, `dueReviews`, `reviewPile`.
- `buildSession(..., {mode: 'sprint'})` returns mastered sub-skills in random order (kind `sprint`); `mode: 'practice'` returns `[]` because you choose free practice yourself.

## Saving

The state is versioned plain JSON (`{v: 1, ...}`). `saveState` / `loadState` use `localStorage` inside try/catch: if storage is missing (node) or blocked, they do nothing and return `false` / `null`. `exportState` gives JSON text for a backup file; `importState` reads it back, fills in any missing parts, and throws a plain-language error if the text isn't a progress file or comes from a newer version.

## Simulated learners

`node tests/engine/simulate.mjs 60` runs four scripted learners for 60 days, one 20-problem session a day, with topics A1 to A10 and F56 built (90 sub-skills, 360 levels). Results with seed 1:

| Learner | Sessions | Levels gained | Most reviews due on one day | Rescues per session | Jump tests offered (passed) |
|---|---|---|---|---|---|
| Strong | 60 | 225 | 11 | 1.1 | 61 (39) |
| Weak | 60 | 101 | 6 | 5.5 | 9 (1) |
| Coaster | 60 | 278 | 12 | 0.4 | 82 (69) |
| Skips days (22 sessions, 10-day break) | 22 | 60 | 7 | 2.5 | 9 (4) |

The review pile stays small: over 180 days no learner had more than 14 reviews due on a day, and it drains to almost nothing once a learner finishes everything.
