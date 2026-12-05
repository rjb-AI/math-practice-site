# QA round 3: fixes

Date: 2026-12-05. Fixer for round 3 of 3 (final). Findings from `qa/round3.md`. Nothing committed. `oracle/` not touched.

## Contents

- [Results after the fixes](#results-after-the-fixes)
- [Findings](#findings)
- [Contract, test and script changes](#contract-test-and-script-changes)
- [Not fixed or partly fixed](#not-fixed-or-partly-fixed)

## Results after the fixes

| Suite | Command | Result |
|---|---|---|
| Contract checks | `node tools/stress.mjs <T> --seeds=1000`, once per topic, all 11 | ALL CONTRACT CHECKS PASS ×11, 0 FAIL lines |
| SymPy oracle | `python3 oracle/run.py <T>`, all 11 | ORACLE AGREES ×11 (0 disagreements) |
| Round trip | `node tests/integration/roundtrip.mjs --seeds=100` | right 53 933 / 53 933; wrong rejected 55 046 / 55 046; form 49 472 / 49 472; equivalents 7 093 / 7 093 |
| Render | `node tests/integration/render.mjs --seeds=20` | ALL RENDER CHECKS PASS (now renders with the shipped `katex.min.js`) |
| log / ln | `node tests/integration/logln.mjs` | all as expected |
| Engine | `node --test tests/engine/*.test.mjs` | 38 / 38 (2 new: migration repairs, `loadStateInfo`) |
| Input | `node --test tests/input/*.test.mjs` | 22 / 22 |
| Figure | `node --test tests/figure/*.test.mjs` | 5 / 5 |
| Checker | `node --test tests/check/` | 634 / 634 |
| UI walk | `node tests/ui/walk-real.cjs` | ALL UI CHECKS PASS (3 runs in a row) |
| Browser spot check | `node tests/integration/site-spot.cjs` | 18 / 18 Correct |
| Round 2 fix checks | `node qa/r2/fix-verify.cjs` | ALL ROUND-2 FIX CHECKS PASS (95 lines) |
| **Round 3 fix checks (new)** | `node qa/r3/fix-verify3.cjs` → `qa/r3/fix-verify3.json` | **ALL ROUND-3 FIX CHECKS PASS (24 checks)**, 3 runs in a row |
| Storage | `node qa/r3/s1-storage.cjs` | 46 PASS, 1 FAIL that is not a site defect (see below) |
| Robustness | `node qa/r3/s2-robust.cjs dbl nav layout` | 16 PASS, 0 FAIL |
| Offline | `node qa/r3/s2-robust.cjs offline offline2` | all PASS except "reload while offline shows the app" (no service worker, left open) |
| Slow network | `node qa/r3/s2-robust.cjs slow` | progress bar and "Still loading" shown; Slow 3G Home 32.5 s → 25.9 s, first load 1 357 KB → 1 030 KB |
| Sandboxed iframes | `node qa/r3/s4-iframe.cjs` | 4 / 4 PASS |
| Short repros | `qa/r3/dbg-try.cjs`, `dbg-dbl.cjs` | 0 of 3 sessions ended (was 3 of 3) |

The one s1 FAIL, "state NOT saved while full (unchanged in storage)", is a check on Chrome, not on the site. With storage filled to the byte, the engine state (477 → 587 characters) still fitted in this run, so it was saved. The Train session save failed, and the learner is now told ("learner is told progress isn’t being saved": PASS). Round 3's own run hit the same thing.

## Findings

| ID | Change | Files | Evidence |
|---|---|---|---|
| R3-1 Major | (1) **"End session" has moved.** It now sits in a collapsible "Session options" menu at the end of the page. Tapping it shows an inline card, "End this session? Answers so far are kept…", with "Yes, end it" and "Keep going". There is no `confirm()`. "Stop the test" (test-out) and "Leave this problem" (full problems) work the same way. Opening the menu or the card scrolls it above the keypad. (2) **Double-tap guard.** Whenever a tap changes the screen (feedback card, Try again, new problem, new step, sprint problem, route change), a second tap within 400 ms that lands within 32 px of the first is ignored. This applies to a touch or pen tap, or to the second click of a mouse double-click. Taps somewhere else, and separate single clicks, still go through. That way fast deliberate use, and the automated suites, are never blocked. (3) R3-13: a feedback card's Next works only for the problem it was built for. | `src/ui/dom.js` (`armTapGuard`, `sessionMenu`, `revealAboveKeypad`), `session.js`, `answer.js`, `full.js`, `sprint.js`, `main.js`, `app.css` | fix-verify3: touch double tap and mouse double-click on Next, 4 times: served moves on by exactly 1 each time, the menu stays shut, and the session never ends. Try again (touch and mouse): back to the boxes. "End session" is not visible until the menu opens. Keep going stays. Yes ends. Two clicks queued on one Next element: served 0 → 1. No dialogs. s2 `dbl`: all PASS. `dbg-try.cjs`: 0 of 3 sessions ended. Shots: `fix3-r3-1-after-double-tap-next.png`, `-try-again.png`, `-menu-closed.png`, `fix3-r3-1-confirm.png` |
| R3-2 Major | **Storage.** Start-up probes storage with a test write. `persist()` uses `saveState`'s return value, and a failed Train-session save counts too. Once a save fails in a visit, the notice stays up for the rest of that visit. (With storage nearly full, small and large saves can fail and succeed in turn, so a notice that came and went would be missed.) The text "Progress isn’t being saved on this device. Use Settings → Export to keep a copy." appears on Home (with a "Settings → Export" button that scrolls to Export), at the top of Settings, and at the end of a Train session or test-out. The end-of-session notice has its own "Copy export" (clipboard, or selected text when the clipboard is blocked). The session header carries a short form of the line. Everything is in the page flow, never pinned. The placement flag is kept in memory, so Home stops re-offering the placement. Import says when the restored progress can't be kept. | `src/ui/ctx.js` (`probeStorage`, `persist`, `SAVE_NOTICE`, placement memory), `home.js`, `settings.js` (`exportWidget`), `session.js` (`saveNoticeLine`, `saveNoticeCard`), `app.css` | s1: blocked-prop, blocked-methods and quota-every-set now PASS "Home / session screen / Settings says progress can’t be saved", including after a reload. quota-real: "learner is told" PASS. fix3 at 390×660, 844×390 and 195×330: notice on Home, in the session and at the end, and the export holds this visit's skills. Shots: `fix3-r3-2-<size>-home.png`, `-train.png`, `-session-end.png` |
| R3-3 Major | **Keypad layout on short screens.** (1) **Landscape** (height ≤ 560 px, width ≥ 480 px): the keypad takes the right half, `min(50vw, 440px)`, with full 48 px keys, still fixed at the bottom. While answering, the question and boxes use the left half. `answer.js` and the input module count a keypad beside the column as covering nothing. (2) **Short screens otherwise** (under 480 px tall, i.e. 200% zoom): compact keypad. Keys shrink with the height, from 48 px down to 36 px. Number and fraction pads fold the strip (▾, a/b) and a tall vertical Check into a 5th column, so 6 rows become 4. At 195×330 the keypad is 162 px (49%), against 305 px before. (3) The question summary row stays on one line, with "Question ▸" (or just ▸ under 300 px wide) instead of "Show all". (4) Lists may scroll inside themselves down to one row. (5) Level chips wrap. The keypad lays itself out again when the screen turns. Nothing is pinned at the top. | `src/input/index.js` (`KP_SIDE`, `KP_SHORT`, compact layout, resize), `src/input/input.css`, `src/ui/answer.js`, `app.css` | s2 `layout`: landscape 844×390 PASS (prompt 122–183, boxes 206–258, keypad beside them); zoom 195×330 PASS (prompt bottom 29, summary row 52–100, boxes 108–160 above the 162 px keypad; no sideways scroll); text200 PASS. fix3: all 3 sizes PASS, before and after typing, plus the A7 6-box list. Shots: `fix3-r3-3-390x660-*.png`, `fix3-r3-3-844x390-*.png` (train, typed, feedback, list), `fix3-r3-3-zoom200-195x330-*.png`, and `s2-landscape-*`, `s2-zoom200-*` |
| R3-4 Minor | **Migration.** `migrate` rebuilds each sub-skill record (`mastered` and `placed` 0–4; `hist` as level → boolean arrays; `review` valid or null). It drops malformed pending items, clamps `weeklyTarget` to 1–40, and resets bad `coast`, `session`, `stats` and `log` entries. Each repair is noted. `loadStateInfo()` reports `ok`, `repaired` or `unreadable`. A repaired state is saved back, and Home says "Some saved progress on this device was damaged. It has been repaired…". An unreadable copy (not JSON, or a newer version) is kept under `math-practice.engine.unreadable-backup`, and Home says the app started fresh. Import goes through the same repair and says so. A valid state passes through unchanged (the real 60-day state: 0 repairs). | `src/engine/state.js`, `src/engine/index.js`, `src/ui/ctx.js`, `home.js`, `settings.js` | 2 new engine tests. fix3 R3-4: `mastered: 9` → 4, `placed: -1` → 0, `weeklyTarget: "abc"` → 8, saved back. Notice on Home, Topics renders, 4 Train answers saved. s1 `corrupt:*`: 14 / 14 PASS. Shot: `fix3-r3-4-notice.png` |
| R3-5 Minor | The saved Train session now carries `fmt: 2` and must pass a shape check (`validTrainSession`): known sub-skills, levels 1–4, counters, `stats`, `cur.problem` with prompt, spec, answer and solution. Anything else is dropped, and Home says "Your last Train session couldn’t be restored…". A restored session that still throws is caught: it is dropped and a new session starts. | `src/ui/ctx.js`, `session.js` | s1 `corrupt:train-session-corrupt` and `-ghost` PASS (they were blank screens before) |
| R3-6 Minor | (a) A topic that can't be fetched because of the connection now says "You’re offline, and A7 Negative numbers hasn’t been downloaded to this device yet" in practice, Train and pending items. Practice and pending items get a Try again button. The topic is not marked as broken, so it loads once the connection is back. (b) In Train, the slot is swapped with a later planned item that is served from a loaded topic. The swap checks what `serveItem` would actually serve, it is announced once per topic, and it stops after one pass. When only unloaded topics are left, the card offers "Try again" or "End the session here". | `src/ui/ctx.js` (`isNetworkError`), `session.js` | s2 `offline2`: one notice at problem 3, then problems 3–17 all served from A4 with no notices. At 18 of 20 only A7 was left, and the learner sees the card with Try again. Before the fix: 7 silent skips and the session ended at 17 |
| R3-7 Minor | **First load.** (1) A real loading indicator: a progress bar and percentage driven by `main.js`. Steps: app code; `skills.json` streamed byte by byte; the screens. After 8 s it adds "Still loading. The connection seems slow." After 25 s it adds a "Try again" button and keeps loading. (2) KaTeX ships as `vendor/katex/katex.min.js` (`esbuild --minify` of `katex.js`, identical output): 603 KB → 268 KB. | `index.html`, `src/boot.js` (new), `src/main.js`, `src/ui/ctx.js` (`readWithProgress`), `src/ui/math.js`, `src/input/index.js`, `vendor/katex/katex.min.js` | s2 `slow`: "Loading the app… 2%" → "Loading the topics… 32%" → "Getting ready… 75%". First load 1 357 → 1 030 KB. Slow 3G Home 32.5 → 25.9 s. Shot: `s2-slow-3g-10s.png` |
| R3-8 Minor | `src/boot.js` is a classic script, so it runs where module scripts are refused. If `main.js` or one of its imports can't be fetched, the page shows "This page couldn’t start here. Its files were blocked…" with "Try again" and "Open it in its own tab", not an endless "Loading…". It has offline wording when `navigator.onLine` is false, and a message for browsers without modules. Start-up errors inside `main.js` keep their own card with Try again, and the wording now depends on whether the browser reports being offline. | `src/boot.js`, `index.html`, `src/main.js` | s4 "scripts only, plain server": PASS, the error card appears at once. Shot: `s4-scripts-only-plain-server-home.png` |
| R3-9 Minor | Home's `grid2` uses `auto-fit, minmax(min(9em, 100%), 1fr)`, so it drops to one column at large text. The question row stays on one line (see R3-3). Display math scrolls inside the card. Level chips wrap. | `app.css` | s2 `layout:text200` and zoom: no sideways scroll on Home or practice |
| R3-10 Minor | A test-out is resumed when its route comes back. This covers Back/Forward, and leaving and coming back. It works in memory only, so a reload still restarts it. | `src/ui/session.js` (`testOutScreen`) | fix3 R3-10: "Test out of A2 · 2 of 6" → "2 of 6" (was "1 of 6"). s2 `nav` note: same |
| R3-11 Minor | The `walk-real.cjs` regex is `/learned\|Jump test passed/` | `tests/ui/walk-real.cjs` | ALL UI CHECKS PASS, 3 runs in a row |
| R3-12 Info | "Copy export" checks `document.featurePolicy.allowsFeature('clipboard-write')` before using the Clipboard API | `src/ui/settings.js` | s4: the same-origin sandbox now logs no console errors |
| R3-13 Info | See R3-1 (3) | `session.js` | fix3 R3-13 |
| R3-14 Info | No change needed | | |

## Contract, test and script changes

- **CONTRACT.md:**
  - §1: the minified KaTeX, and the compact-keypad exception to 48 px targets (under 480 px tall, keys of 36 px or more).
  - §5: the short-screen keypad layouts.
  - §6: `loadStateInfo`, `migrate(raw, repairs)`, `importState(text, repairs)`, the repair rules, `BACKUP_KEY`, `saveState → bool`.
  - §8: "Round 3 additions" (session menu, tap guard, storage notices, saved-data notices, start-up loader, offline, test-out).
- New: `src/boot.js`, `vendor/katex/katex.min.js`, `qa/r3/fix-verify3.cjs`. Two engine tests in `tests/engine/rules.test.mjs`.
- `tests/integration/render.mjs` renders with `katex.min.js`, the build the site ships.
- **QA scripts** (each change is marked "round-3 fix" in the code):
  - `qa/r3/s1-storage.cjs`: the "can't be saved" pattern also matches "isn’t being saved", the wording now used.
  - `qa/r3/s2-robust.cjs`:
    - the layout check measures only the part of the keypad that covers the question column (in landscape it sits beside it);
    - "Check clicked 3×" counts the session's answers, not `hist`. Now that two queued Next clicks no longer skip a problem, that check can land on a rescue problem, which is not written to `hist`;
    - `offline2` runs 45 steps instead of 25.
  - `qa/r3/s4-iframe.cjs`: the "scripts only, plain server" case checks for the "couldn’t start here" card, because the app can't load there at all.

## Not fixed or partly fixed

- **R3-6c (reload while offline):** there is still no service worker, so a reload while offline shows the browser's offline page. It doesn't matter in the artifact viewer. Before a Netlify release, add a small service worker that precaches `src/`, `vendor/` and `data/`.
- **R3-7, part:** `data/skills.json` (458 KB) is still shipped whole. A slim runtime copy was not made, because the checker and spec code read several fields and a mistake there would affect marking. Rely on host gzip, or slim it with a test.
- **R3-3, part:** on 200% zoom the compact keys are 31–36 px wide and 36 px tall in CSS px (about 62–72 device px at that zoom). The algebra pad (6 columns, 3 strip keys) keeps Check as a full row, so it is taller (about 70% of 330 px). Long lists at 195×330 scroll inside themselves about one row at a time.
- **R3-1 guard:** it ignores only a repeat tap near the first one. A stray tap far from the first one within 400 ms goes through. It can no longer end a session, because ending needs "Yes, end it".
- **R3-10:** a test-out is not saved across a reload (as R2-3).
- **R3-9:** very long *inline* math in a prompt can still be wider than the card at 200% text. Only display math scrolls inside the card. Making the prompt scroll would stop it wrapping around the floated Hint button.
- **R3-2:** the notice is per visit. If storage frees up later in the same visit, the notice stays until the page is reloaded.
- Open items carried from round 2 (`round3.md`, "Items left open"): the R2-4 summary row is still one line (now "Question ▸ …"); `params.exact` for template boxes and list items; a pending jump test or rescue carries over to the next session; the `s6-types.cjs` script ERR lines.
- `qa/r3/sim60.mjs` and `s3-perf.cjs` were not re-run. The engine's session logic is unchanged. The 60-day state goes through the new migration with 0 repairs and comes out unchanged.
