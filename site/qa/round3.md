# QA round 3: regression, edge states and robustness

Date: 2026-12-05. Tester only: no site code was changed and nothing was committed. Browser runs used system Chrome through Playwright at 390×660 (other sizes where stated), with the site served by `python3 -m http.server`.

## Contents

- [Suite results](#suite-results)
- [Round 1 and round 2 fixes still in place](#round-1-and-round-2-fixes-still-in-place)
- [What was tested and what held up](#what-was-tested-and-what-held-up)
- [Findings](#findings)
- [Performance](#performance)
- [Items left open in round2-fixes.md](#items-left-open-in-round2-fixesmd)
- [How to rerun](#how-to-rerun)
- [Release-readiness verdict](#release-readiness-verdict)

## Suite results

| Suite | Command | Result |
|---|---|---|
| Contract checks | `node tools/stress.mjs <T> --seeds=1000`, run once per topic, all 11 | ALL CONTRACT CHECKS PASS ×11, 0 FAIL lines. Each run took 0–4 s |
| SymPy oracle | `python3 oracle/run.py <T>`, all 11 | ORACLE AGREES ×11. 371 200 lines, 0 value, form, unclear or error rows |
| Round trip | `node tests/integration/roundtrip.mjs --seeds=100` | right answers 53 933 / 53 933; wrong rejected 55 046 / 55 046; form checks 49 472 / 49 472; equivalents 7 093 / 7 093 |
| log / ln | `node tests/integration/logln.mjs` | all as expected |
| Render | `node tests/integration/render.mjs --seeds=20` | ALL RENDER CHECKS PASS (figures 154 / 154) |
| Engine | `node --test tests/engine/*.test.mjs` | 36 / 36 |
| Input | `node --test tests/input/*.test.mjs` | 22 / 22 |
| Figure | `node --test tests/figure/*.test.mjs` | 5 / 5 |
| Checker | `node --test tests/check/` | 634 / 634 |
| UI walk | `node tests/ui/walk-real.cjs` | **1 FAIL, in 4 of 4 runs**: "level-up line shown during session". This is the test, not the site (R3-11) |
| Browser spot check | `node tests/integration/site-spot.cjs` | 18 / 18 Correct |
| Round 2 fix checks | `node qa/r2/fix-verify.cjs` | ALL ROUND-2 FIX CHECKS PASS (96 checks). Rerunning it overwrote `qa/r2/fix-verify.txt` and `qa/shots-r2/fix-*.png` |
| Solution scan | `node qa/r2/solscan.mjs` | canned 10, selfEq 0, dupLine 0 (same as after round 2) |

## Round 1 and round 2 fixes still in place

All of them are still there. The suites above cover R1-01 to R1-08, R1-12, R1-13, R2-1 to R2-4, R2-8 to R2-11, R2-15, R2-16 and R2-19. The rest were checked in the code:

- R1-09: `.` is in the `alg123` strip.
- R1-10: `valueText`.
- R1-11: `makeFullProblem` passes `level` and `subskill`.
- R2-5: `carryLine`.
- R2-6 and R2-7: the solution scan.
- R2-10: `full.js` keeps the first result.
- R2-12: engine `preview`.
- R2-13: the jump-test line is folded.
- R2-14: `serveItem({exclude})`.
- R2-17a: "the decimal number".
- R2-18: the reviews-due line (seen on the day-60 Home).

## What was tested and what held up

| Area | Result |
|---|---|
| localStorage that throws on every call (property getter throws; every method throws; every `setItem` throws QuotaExceededError) | The app runs. Train marks answers, and Settings export holds this visit's answers. Import works in memory. No page errors, no dialogs, no downloads. **Nothing tells the learner that progress isn't being saved (R3-2).** |
| localStorage really full (filled to about 5 MB with other keys) | Answers are still marked and export works. In this run the small engine state still fitted, but the Train session save failed with a console warning only |
| Corrupted state: not JSON, `null`, `[]`, newer version `v:2`, wrong types, a ghost pending rescue, a jump test at level 9, junk placement key, train session not JSON | The app starts fresh or carries on. A pending item that can't be made gives "Couldn't make this one… Skip it". No crash |
| Older shape: `v:0`, or `v:1` with missing top-level parts | Migrated |
| Older shape: skill records missing `hist`, or with out-of-range values | **Breaks (R3-4)** |
| Saved Train session of an unexpected shape | **Breaks (R3-5)** |
| Offline after first load | Train on loaded topics carries on. Topics, Settings, Sprint, Full problems and Home all render. When the connection comes back, a topic that failed loads without a reload. See R3-6 for what goes wrong |
| Slow network | A bare "Loading…" for 34 s on Slow 3G and 10 s on Fast 3G (R3-7). The first problem then follows 0.7–1.4 s after tapping Train |
| Fast double taps on Check (real taps; and 3 clicks in one task) | One answer recorded each time ✓ |
| Fast double taps on Next / Try again | **Ends the session (R3-1)** |
| Back / Forward and hash changes mid-problem | Same problem and the same count after Back then Forward. A wrong first try is kept ("You've had one try at this one already"), and only one first try is recorded. Back/Forward on the feedback card moves on once. A hash jump to practice and back returns to the same Train problem. Odd hashes (`#nonsense`, unknown sub-skill, `level=99`, unknown full problem or topic) never crash. Test-out: see R3-10 |
| Landscape 844×390, 200% zoom (195×330) | **Question and boxes hidden by the keypad (R3-3)** |
| 200% text size at 390×660 | Usable: the question and the box are both above the keypad. Small overflow issues (R3-9) |
| 60 simulated days, about 80% right (`qa/r3/sim60.mjs`, the app's Train pick logic, 1 200 problems) | 0 errors. First-try accuracy 80.6%. 146 levels gained (about 2.4 a session, 17 a week against a target of 8). The frontier went through A1 → A2 → A3 → A4/A7. The review pile stayed small: 0–7 due, 26 scheduled at day 59, 14 retired. The mix was frontier 777, stretch 125, review 125, rescue 91, jump 73, detour 9 |
| State size over those 60 days | 872 B on day 0, 15.2 KB on day 59. Only `log` grows without limit, at about 250 B a day: about 130 KB for 2 years, which is fine |
| Day-60 state in the browser | Home appears in 130–166 ms, against 106–179 ms when empty. With a 2-year log (130 KB) it appears in 103–258 ms. Home says "3 reviews due: they're mixed into Train." A further Train session gave 20 problems, 2–3 reviews, 1–2 levels and no errors |
| Sandboxed iframe, `allow-scripts allow-same-origin` (cross-origin host) | Works, storage works. The only console error is the Clipboard API being blocked by the permissions policy, and Copy export falls back to "Text selected. Copy it with your phone's Copy." No alert, confirm or prompt and no download anywhere (the code has none) |
| Sandboxed iframe, `allow-scripts` only | Works when the host sends `Access-Control-Allow-Origin` (storage throws → R3-2 applies). Stuck on "Loading…" for ever when it doesn't (R3-8) |
| The real artifact viewer (emulated locally, publishable files only) | Loads. Modules, `fetch` and localStorage all work. Train → answer → Correct, and the state is saved. The page logged no errors of its own. `shots-r3/s4-artifact-viewer-*.png` |

## Findings

| ID | Severity | Area | Issue | Repro | Suggested fix |
|---|---|---|---|---|---|
| R3-1 | Major | Session / taps | **A double tap on "Next" or "Try again" ends the whole Train session.** The tap that replaces the card re-renders the page. The footer's "End session" button then sits where the Next or Try again button was (Next/Try again at y 284–341; End session at y 274–322 on the new screen). The second tap ends the session at once, with no confirmation. The session is dropped and a summary is shown ("Accuracy 0 of 0"). For Try again it happened in 3 of 3 runs. For Next it happens whenever the question is one line long (the first A1 problems). Check is safe. | `qa/r3/dbg-try.cjs` (3/3 sessions ended), `qa/r3/dbg-dbl.cjs`; s2 `dbl`; `shots-r3/s2-dbl-tryagain-*.png`, `s2-dbl-next-ended-session.png`, `s2-dbl-new-problem.png` | Ask before ending, inline: "End this session? / Keep going". Also ignore taps on the new screen for about 350 ms after it is drawn, or move "End session" below the keypad spacer so it is never under the old button. |
| R3-2 | Major | Storage | **When progress can't be saved, the learner is never told.** This happens when localStorage is blocked (sandbox without same-origin, private modes, a host that blocks storage) or full (QuotaExceededError). Every answer is lost at the next reload, and the only sign is a console warning. `persist()` returns `true` even when `saveState` returned `false`. Side effect: with storage blocked, the placement flag can't be saved, so Home offers "Start with a quick placement" again after every session. | `qa/r3/s1-storage.cjs` (blocked-prop, blocked-methods, quota-every-set, quota-real: every "says progress can't be saved" check fails); `shots-r3/s1-blocked-prop-*.png` | Probe storage once at boot (set and remove a test key), and use `saveState`'s return value in `persist`. When saving fails, show one line in the page flow (never pinned) on Home, the session header and Settings: "Progress can't be saved here. Use Settings → Export to keep it." Keep the placement flag in memory too. |
| R3-3 | Major | Layout | **In landscape and at 200% browser zoom, the keypad hides the question and the answer.** The keypad is a fixed 305 px tall, whatever the viewport. In landscape 844×390 that leaves 85 px: the question is scrolled off the top (prompt bottom at −76 px), and only one box and part of the summary row are visible. At 200% zoom (195×330 CSS px) it leaves 25 px, and the answer box sits behind the keypad (top −35 px). The keys are also 42 px wide there. | s2 `layout`; `shots-r3/s2-landscape-844x390-train.png`, `-list.png`, `s2-zoom200-195x330-typed.png` | When `innerHeight` < about 560 px, use a compact keypad: 40 px rows, with the strip folded into the top row. In landscape, put the keypad in the right half and the question and boxes in the left half. Never let the keypad be more than about 55% of the height. |
| R3-4 | Minor | Migration | `migrate` fills in missing top-level parts but not the parts of each sub-skill record. (1) A record with no `hist` (e.g. `{"mastered": 2}`) makes `recordAnswer` throw ("reading '3'" in `pushWindow`) on every answer for that sub-skill. The card says "Couldn't save that answer." and nothing is ever recorded. (2) `mastered: 9` or `placed: -1` crashes Topics ("Something went wrong… Invalid count value: -5"). (3) `mastered: "two"` makes the generator fail ("Couldn't make this one"). (4) `weeklyTarget: "abc"` is kept. `importState` accepts all of these, so a hand-edited or damaged export does the same. | s1 `corrupt:older-shape`, `corrupt:bad-skill-records`, `corrupt:wrong-types`; `shots-r3/s1-corrupt-bad-skill-records.png` | In `migrate`, rebuild each skill as `{mastered: clampInt(0..4), placed: clampInt(0..4), hist: object of boolean arrays, review: valid or null}`. Drop unknown sub-skill ids only at use, not on load. Clamp `weeklyTarget` to 1–40. |
| R3-5 | Minor | Saved session | `loadTrainSession` checks only that `items` is an array. A saved session of another shape crashes Train: with no `stats` it throws "reading 'answered'" (the screen shows "·1 of 1" with no card). With a `cur.problem` missing `spec` it throws "reading 'level'" (blank). Home keeps offering "Continue training" until the learner taps "Start a new session" or 24 h pass. Only the app writes this key, but a future app update that changes the shape would hit every learner with a session in progress. | s1 `corrupt:train-session-corrupt`, `corrupt:train-session-ghost`; `shots-r3/s1-corrupt-train-session-*.png` | Add a version to the key's value and check the shape (`stats` fields, each item `{subskill, level, kind}` with a known sub-skill, `cur.problem.spec`). Drop it when it doesn't match. Wrap `runSession` for a restored session in try/catch and fall back to a new session. |
| R3-6 | Minor | Offline | (a) A topic whose code wasn't loaded yet gives "Couldn't make this one. Here's another." (Train) or "…isn't available yet" (practice). Neither says the connection is the problem. (b) In Train, each failed item is skipped silently: an offline session with A7 items ended after **17** problems, not 20. (c) Reloading while offline shows the browser's "no internet" page, because there is no service worker. This doesn't matter inside the artifact viewer, but it does once the site is on Netlify: phones discard background tabs often. | s2 `offline`, `offline2`; `shots-r3/s2-offline2-error.png`, `s2-offline2-end.png`, `s2-offline-reload.png` | (a, b) When the import fails with a network error (`navigator.onLine === false` or "Failed to fetch"), say "You're offline: this topic hasn't been downloaded yet" and serve from loaded topics instead of burning planned items. (c) For the Netlify build, add a small service worker that precaches `src/`, `vendor/` and `data/`. |
| R3-7 | Minor | Performance / loading | The first load is 1.33 MB in 45 requests (uncompressed): `vendor/katex/katex.js` is 589 KB unminified and `data/skills.json` is 458 KB. All of it loads before Home, behind a bare "Loading…" that never changes and never times out. That is 34 s on Slow 3G and 10 s on Fast 3G. | s2 `slow`; `shots-r3/s2-slow-3g-*.png` | Use `katex.min.js` (about 270 KB). Ship a slim runtime `skills.json` (only the fields the app reads). Rely on host gzip (Netlify does it). Add an inline script in `index.html` that changes the text after 8 s to "Still loading… (slow connection)" and after 30 s offers a "Try again" button. |
| R3-8 | Minor | Sandbox | In an iframe with `sandbox="allow-scripts"` (no same-origin) on a host that sends no CORS header, ES module scripts are refused ("blocked by CORS policy… origin 'null'"). The page stays on "Loading…" for ever. The emulated artifact viewer does not do this, and a CORS host works (storage then throws → R3-2), so this is a risk only for other embeds. | `qa/r3/s4-iframe.cjs` "scripts only, plain server"; `shots-r3/s4-scripts-only-plain-server-home.png` | The inline fallback from R3-7 covers it: if `main.js` hasn't started after N seconds, show "This page couldn't start here. Open it in its own tab." |
| R3-9 | Minor | Text size 200% | With the root font at 40 px (Android font scaling), the Home `grid2` buttons ("Free practice", "Fluency sprint") overflow sideways (right edge 421 px > 390 px), so the page scrolls sideways. The question summary row cuts off "Show all" ("Show a"). A wide KaTeX prompt also scrolls sideways. | s2 `layout:text200`; `shots-r3/s2-text200-390x660-home.png`, `-list.png` | `grid2`: one column when the text doesn't fit (`grid-template-columns: repeat(auto-fit, minmax(9em, 1fr))`). Let the summary row wrap, or put "Show all" on its own line. Give `.prompt .katex-display` / long inline math `overflow-x: auto` inside the card. |
| R3-10 | Minor | Test-out | Back then Forward during a test-out restarts it with new problems ("Test out of A2 · 2 of 6" → "1 of 6"). The answers so far are thrown away, so a learner can redo a test-out until it passes. This is the round-2 open item "test-out not saved across a reload" seen from another side. | s2 `nav` | Keep `ctx.active.testout` when the route is the same test-out (`#placement?testout=A2`), the way Train is kept. Persist it like the Train session. |
| R3-11 | Minor | Tests | `tests/ui/walk-real.cjs` fails "level-up line shown during session" in 4 of 4 runs. Since R2-2 (20-problem cap) and R2-13 (folded jump-test line), the all-right walk often gains levels only through the jump test. That line says "Jump test passed: Levels 1–2 done", not "learned". The site is right; the test regex is stale. Round 2's "ALL UI CHECKS PASS" was a lucky run. | `node tests/ui/walk-real.cjs` ×4 | Match `/learned|Jump test passed/` on line 142. |
| R3-12 | Info | Console | Inside a sandboxed iframe, "Copy export" logs "Permissions policy violation: The Clipboard API has been blocked". The fallback (select the text) works. | s4 | Optional: check `document.featurePolicy?.allowsFeature?.('clipboard-write')` first, to keep the console clean. |
| R3-13 | Info | Session | Two `click()`s on the same Next element in one task skip a problem ("1 of 20 → 3 of 20"). Real taps can't do this (the second tap hits the new screen; see R3-1). | s2 `dbl` | Optional guard: in `advance`, ignore a call whose `sess.cur` is no longer the one the card was built for. |
| R3-14 | Info | Frontier | In the 60-day run, F56 (counting) entered the frontier on about day 20 while A2 was unfinished, because A3–A9 are held back until A2 reaches level 2. This is the documented "advice, not a lock" rule, and it looks reasonable. | `qa/r3/sim60.txt` | None needed. |

Not a finding: memory. In a Playwright-driven run, DOM nodes seemed to climb by about 190 a problem. Driving the same 80 problems without Playwright element handles showed no growth: nodes 366, listeners 50 and a heap of 4.5 MB after 20, 40, 60 and 80 problems (`qa/r3/dbg-mem2.cjs`). The climb came from Playwright's handles, not the site.

## Performance

| Measure | Value |
|---|---|
| First load to Home (cache off, uncompressed) | 1 328 KB, 45 requests |
| Extra transfer for each topic's first problem | A1 52 KB (includes the input module and fonts), A2 19, A3 85, A4 29, A5 27, A6 32, A7 170 (includes the figure module), A8 1 (already pulled in by A4), A9 33, A10 14, F56 22 |
| Largest files | `vendor/katex/katex.js` 589 KB, `data/skills.json` 458 KB, `src/gen/A3.js` 56 KB, `A8.js` 43 KB, `src/figure/charts.js` 40 KB, `geometry.js` 36 KB, `src/input/index.js` 33 KB, `A9.js` 32 KB, `A6.js` 31 KB, KaTeX AMS font 28 KB |
| Time to first problem (`#train?new=1`), local | cold 336 ms, warm 201 ms, then 177 ms |
| Time to first problem, Fast 3G | cold 9.9 s, warm 0.87 s |
| Memory | Home: 3.3 MB JS heap. After a 20-problem Train: 5.0 MB. After 20 more in practice: 5.7 MB. Steady at about 4.5 MB when not driven by Playwright handles |
| Engine speed (60-day state) | `buildSession` 0.1–1 ms. Load plus frontier 0.1 ms |

## Items left open in round2-fixes.md

In order of importance:

1. **R2-4 summary row is cut short.** This matters most of the open items. For order and number-line questions, the numbers to order are the whole question. With the boxes up, the learner sees "Write these 6 numbers in…" and must tap "Show all" to read them, then work from memory or tap again. One compact line with the items above the boxes would fix the most common long-answer case.
2. **R2-3 test-out, practice and full problems not saved across a reload.** Test-out matters: it is the placement path, and it also restarts on Back/Forward (R3-10). Practice doesn't matter, because it records nothing. Full problems matter a little (5 steps lost).
3. **`params.exact` missing for template boxes and list items.** It matters a little for marking: an extra digit on a standard-form answer still gets "correct-note" even when it is the wrong digit. It is rare and the verdict leans generous, so it can wait.
4. **R2-2 a pending jump test or rescue carries over to the next session.** It doesn't matter much: the next session starts with it, which reads as natural.
5. **R2-4 very long lists at 375×550 scroll inside themselves.** This is acceptable: the active box and the question row stay visible.
6. **`qa/r2/s6-types.cjs` ERR lines.** These come from the test script only, so they don't matter for users.

## How to rerun

Scripts are in `qa/r3/` (helpers in `lib3.cjs`, which reuse `qa/r2/lib.cjs`). Screenshots go to `qa/shots-r3/`.

| Script | What it covers |
|---|---|
| `node qa/r3/sim60.mjs` → `sim60.txt`, `sim60-state.json` | 60-day learner in the engine, following the UI's Train pick logic |
| `node qa/r3/s1-storage.cjs` → `s1-out.json` | Blocked or full storage; corrupted and older state |
| `node qa/r3/s2-robust.cjs [offline offline2 slow dbl nav layout]` → `s2-out-*.json` | Offline, slow network, double taps, back/forward and hashes, landscape and zoom |
| `node qa/r3/s3-perf.cjs [learner perf]` → `s3-out-*.json` | Day-60 and 2-year state in the browser; transfer, timing, memory |
| `node qa/r3/s4-iframe.cjs` → `s4-out.json` | Sandboxed iframes (uses `cors_server.py`) |
| `dbg-try.cjs`, `dbg-dbl.cjs`, `dbg-mem2.cjs` | Short repros for R3-1 and the memory check |

## Release-readiness verdict

**Ready to release as a Claude artifact after one small fix, R3-1. Nothing is a blocker.**

- **Content and marking are solid.** 11 topics × 1 000 seeds pass the contract checks. SymPy agrees on 371 200 problems. The round trip and the 634 checker tests are clean. Every round 1 and round 2 fix is still in place.
- **The engine holds up over 60 days.** There were no errors, the state stays small, and both the review pile and the frontier behave sensibly.
- **The real (emulated) artifact viewer works,** with storage.
- **Before release: R3-1.** A double tap that throws away a session is the one problem a real learner will hit within days. The fix is a confirmation or a short tap guard.
- **Next, in order:**
  1. **R3-2** (say when progress can't be saved): it is cheap, and it protects against silent data loss in embeds that block storage.
  2. **R3-3** (compact keypad), if the learner ever uses landscape or browser zoom.
  3. **R3-4 and R3-5** (sanitise loaded data), before any future change to the state shape.
- **Before a Netlify release:** R3-6c (offline reload) and R3-7 (load size) start to matter.
