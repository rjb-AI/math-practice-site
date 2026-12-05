# QA round 2: learner play-through, phone layout, push rules, problem reading

Date: 2026-12-05. Tester only (no code changed, nothing committed). System Chrome via Playwright, 390×660 (spot checks at 375×550), site served with `python3 -m http.server`. All answers were entered by tapping on-screen keys and boxes. The answer itself was read from the live problem in `ctx`.

## Contents

- [How to rerun](#how-to-rerun)
- [What was played](#what-was-played)
- [Findings](#findings)
- [What works](#what-works)
- [Push rules verdict](#push-rules-verdict)

## How to rerun

Scripts are in `qa/r2/` (shared helpers in `lib.cjs`). Each script takes under 3 minutes. Screenshots go to `qa/shots-r2/`.

| Script | What it does |
|---|---|
| `s1-strong.cjs` | Fresh learner, one Train session, every answer right |
| `s2-weak.cjs` | Fresh learner: tests out of A1, then a Train session with about 50% wrong (two wrong tries each time), including the first rescue chain to the cap |
| `s3-mixed.cjs` | Continues from s1's progress, about 80% right, reloads the page mid-session right after a rescue starts |
| `s4-time.cjs` | Continues from s3's progress with the clock moved +1 day (Sunday), +2 days (Monday) and +10 days |
| `s5-modes.cjs` | Free practice, fluency sprint, a full problem with a wrong step → "Drill this step" → back, then settings export → reset → bad import → import |
| `s6-types.cjs`, `s6b.cjs`, `s6c.cjs` | 18 answer types at 390×660 and 375×550, keypad geometry, then two wrong tries to show the feedback card |
| `sample60.mjs` → `sample60.txt` | 60 random problems (spread over sub-skills, levels 1 to 4) for reading |
| `solscan.mjs` | All 90 sub-skills × 4 levels × 60 seeds: scans for canned solution lines, "a = a" lines and duplicated lines |

The clock is moved with an init script that shifts `Date` by `localStorage.__qa_off`.

## What was played

| Run | Problems served | Levels gained | Notes |
|---|---|---|---|
| s1: all right, fresh | 26 (20 planned + 2 jump tests) | 6 | Jump tests at #10 and #23, both passed. Stretch at #4, #14 and #20 |
| s2: test-out A1, then about 50% wrong | 44 (20 planned) | 0 | 13 rescues, 3 prerequisite detours, 1 rescue cap reached (`rescue-ended`) |
| s3: about 80% right, reload at #9 | 8 + 22 | 4 | Reload restarted the count at "1 of 21". The pending rescue came back first |
| s4 +1 day (Sun) | 26 | 7 | 3 reviews due; 1 served (the other 2 wait because those sub-skills are in the frontier set). Weekly showed "17 of 8" |
| s4 +2 days (Mon) | (plan only) | — | Weekly reset to "0 of 8" ✓ |
| s4 +10 days | 26 | 7 | Same 3 reviews due; the most overdue one was served |
| Free practice A3.add-mixed | 3 + level change | — | Saved state byte-identical afterwards ✓ |
| Sprint | 9 tried / 8 right | — | "New best score" kept ✓ (the low count is the harness's speed) |
| Full problem A3.fp-add-mixed | 5 steps | — | Drill route works; final score is wrong (R2-10) |
| Settings | export 2 182 chars → reset → bad import refused → import | — | Progress restored and survives a reload ✓ |

## Findings

| ID | Severity | Area | Issue | Repro / screenshot | Suggested fix |
|---|---|---|---|---|---|
| R2-1 | Major | Push / Home | A fresh learner is never offered a test-out. Home says "Next: A1 · Value of a digit · Level 1" and the first problem is "What is the value of the digit 1 in 10?". Test-out exists only inside Topics → A1 → "Test out of A1". A learner who gets everything right needs 26 problems to gain 6 of the 360 levels (s1). This works against the MVP Plan's "Test-out anywhere… so as an engineer you don't have to start at column addition". | `shots-r2/s1-home-fresh.png`; s1 log | On Home, while the frontier topic has no levels yet, show "Already know this? Test out of A1" under the frontier card. Also offer "Test out of the next topic" on the end-of-session summary when accuracy is 90% or higher. |
| R2-2 | Major | Push / session | Sessions grow without limit for a weak learner. Each item failed twice adds a rescue problem, and each detour adds 3 more. A planned 20 became **44** problems, and the counter kept moving ("Train · 41 of 42"). The MVP Plan promises "20 problems, or about 20 minutes". It is also demoralising: the end never gets closer. | s2 log (#0–#43); `shots-r2/s2-02.png` ("3 of 22") | Let rescue and detour problems use up planned frontier slots: skip one planned frontier item per rescue or detour problem served. Or cap the session at `size + 5` and keep the counter fixed at "n of 20". |
| R2-3 | Major | Session / reload | Reloading the page (or the phone discarding the tab, which mobile browsers do often) loses the session. `ctx.active.train` is memory only. After the reload the screen said "Train · 1 of 21" and a new 20-problem plan was built. The first 8 answers vanished from the end summary ("Accuracy 18 of 22"), and Home offered "Continue training (1 of 20)". Engine state was fine: the pending rescue came back first. | s3: before reload "9 of 22", after reload "1 of 21"; `shots-r2/s3-before-reload.png`, `s3-after-reload.png`, `s3-home-after-reload.png` | Save `{items, i, served, stats, id}` of the active Train session to localStorage on every answer and restore it in `trainScreen`. Drop it once it is more than about 12 hours old. |
| R2-4 | Major | Phone UX / input | Long list answers hide the question. With the keypad up (301 px), the list boxes stack one per 58 px row. At 375×550 on A7.number-line L3 (6 numbers), the prompt holding the numbers to put in order is completely off-screen, and boxes 1–2 are above the top edge. At 390×660 the prompt is also off-screen (prompt bottom at −82 px). A2.list-factors L4 (up to 12 boxes), A4.order and A6.share (3 people) behave the same way. The learner has to keep scrolling up to read the numbers. | `shots-r2/s6-375-A7.number-line-L3-ask.png` (only boxes 3–6 and the keypad are visible); s6 geometry `promptVisible:false` | Lay list boxes out in a wrapping row (flex-wrap, 3–4 per row at 375 px). For order and number-line questions, repeat the items in one compact line just above the boxes. Or, when the answer area is taller than the space above the keypad, keep the prompt in view and scroll only the boxes. |
| R2-5 | Major | Content: worked solution | The A10.bin-add worked solution is canned, and wrong for most problems. Every problem at every level (240/240 per level) says "Add column by column from the right: 1 + 1 = 10 (write 0, carry 1); 1 + 1 + 1 = 11 (write 1, carry 1)". For 1001₂ + 1010₂ there is no 1 + 1 + 1 column at all. For 0100₂ + 1110₂ the second carry column is 0 + 1 + 1 = 10, not 11. CONTRACT §3 says solutions are "worked from the inputs". | `qa/r2/solscan.mjs` (canned list); `A10.bin-add@v1.L1.373718` in `sample60.txt` | Generate the column line from the inputs: list each column that carries, with its actual digits (e.g. "column 3: 1 + 1 = 10, write 0 carry 1; column 4: 0 + 1 + 1 = 10, write 0 carry 1; carry 1 into column 5"). |
| R2-6 | Minor | Content: worked solution | Other solution lines are generic: the same text in 80–100% of problems, with nothing from the problem in them. A8.sig-figs L1/L3/L4 ("Look at the next digit: 5 or more rounds up…" but never says which digit it is, e.g. "the next digit is 4, so round down"). A10.hex-dec L1–2 (lists the digit table but never shows 5×256 + 14×16 + 6). A7.number-line (one rule sentence only). A2.list-factors (fine). F56.repeats L1–2 (fine). | `qa/r2/solscan.mjs` output, "canned" section | A8.sig-figs: name the deciding digit and the rounding direction. A10.hex-dec: show the place-value sum (or the division chain). A7.number-line: give the negatives in order, then the positives. |
| R2-7 | Minor | Content: worked solution | Some solution lines repeat themselves or say "a = a". A4.recurring-to-frac (`x = \frac{8}{9} = \frac{8}{9}`, 31/60 at L1). A8.zero-neg-index (`10^{-1} = \frac{1}{10} = \frac{1}{10}`, about 50%). A1.add L3 ("Then thousands 9 = 9"). A10.bin-to-dec ("8 = 8"). F56.factorial L2 ("4 = 4"). A9.area-units L4 ("0.44 m = 0.44 m"). In A1.subtract, line 2 repeats line 1 in every problem. Its borrowing line uses the reduced digit without saying so: for 429 − 159 it says "hundreds 3 − 1 = 2", but the 4 → 3 step is never shown. | solscan "selfEq" and "dupLine" sections; `sample60.txt` A1.subtract L3, A4.recurring-to-frac L1 | Drop "= same" tails. In A1.subtract, start line 2 with "Columns from the right:" and write the borrow as "4 becomes 3; 3 − 1 = 2". A4.recurring-to-frac: write "10x − x = 8.\dot{8} − 0.\dot{8} = 8". |
| R2-8 | Minor | Feedback card layout | The "You / Answer" side-by-side boxes clip long answers. A6.share L2 shows "£17.00, £51.0" and the rest is hidden in a horizontal scroll with no cue. The same overflow (`.side > div` scrollWidth > clientWidth) shows on A10.dec-to-bin (16 digits), A7.number-line, A8.bounds, A5.repeated-change and A1.long-div at 390 px. This is the correct answer the learner most needs to read. | `shots-r2/s6-390-A6.share-L2-wrong.png` | Below about 480 px, stack "You" and "Answer" vertically (full width). Allow KaTeX to break after commas (render list answers as separate items). |
| R2-9 | Minor | Rescue UX | After two wrong tries, the card is ordered: Next button, event lines, You/Answer, then the worked solution. Focus goes to Next and the card scrolls so Next is visible. The solution starts 100–250 px further down (e.g. card top 292, solution top 503 at 390×660; on rescue cards with two event lines it is below the fold). The "stuck rescue" rule relies on the learner reading the solution, but the obvious action skips it. | `shots-r2/s2-06.png` (the solution heading is cut at the bottom); s6 `fbGeo` | When not solved, put the worked solution before the Next button, or put Next at the bottom of the card. Keep "Try again" at the top for the first wrong try. |
| R2-10 | Minor | Full problems | After "Drill this step" → practice → "Back to your problem", step 1 is asked again as a new question. Answering it right overwrites `results[0]`, so the end card says "✓ Every step right first try", although step 1 was wrong twice. | s5 log ("step1 ✗ ✗" … "FULL DONE … ✓ Every step right first try"); `shots-r2/s5-full-step1-wrong.png`, `s5-full-back.png`, `s5-full-done.png` | When returning, show the step's finished card (with "Next step") rather than asking again. Or keep the first final result: in `onAttempt`, set `s.results[s.step]` only if it isn't set yet. |
| R2-11 | Minor | Jump test | A jump test can't be declined. The engine has `declineJumpTest` and its README says "You can decline it", but the offer line has no action, and the next 3 problems are the test. | `shots-r2/s1-09.png` | Add a "Not now" button to the offer card that calls `declineJumpTest` and persists. |
| R2-12 | Minor | Stretch label | When the whole working set is on Level 4, a stretch item is a preview of the next sub-skill at its own frontier level (A1.subtract L4 after the A1 test-out). It is still labelled "Stretch · One level up. Mistakes here don't count against you." That isn't true: it is the same level. | s2 #10 and #38 | Give preview items their own tag ("Preview · next sub-skill") or have the engine mark them `preview: true`. |
| R2-13 | Minor | Copy | Passing a jump test gives three bold lines that say the same thing: "Jump test passed. You skip ahead: Level 2 done." / "Level 1 learned. Level 2 unlocked." / "Level 2 learned. Level 3 unlocked." After a fourth level it adds "…: all 4 levels done." | `shots-r2/s1-12.png` | When a `jump-test-passed` event is present, fold the `level-up` events into one line: "Jump test passed: Levels 1–2 done. Level 3 unlocked." |
| R2-14 | Minor | Session plan | When a sub-skill finishes mid-session, its remaining frontier slots go to `frontier()[0]`, a sub-skill that is already in the rotation. The next new sub-skill doesn't come in. The result is the same sub-skill twice in a row (s3b #20 and #21: Value of a digit L4 twice), and A1.subtract never appeared in that session. | s3 log; `serveItem` frontier branch | In `serveItem`, pick the first frontier entry that isn't in the session's current working set. Fall back to `[0]`. |
| R2-15 | Minor | Tap targets | The keypad's "▾" (hide keypad) key is 44×44. Mixed-number whole boxes are 64×44, and the A2.prime-factorise index boxes are 48×44. All are below the 48 px rule. | s6 geometry (`small`); `shots-r2/s5-practice-keypad.png` | Set min-height 48 px on `.mi-skey` and `.mi-box` (including `.mi-sup`). |
| R2-16 | Minor | Scroll jumps | Tapping each box in a long list scrolls the page by about 58 px (scrollY 94 → 152 → 210 → …), so the next box moves under the finger. In one run, taps landed on the keypad and produced "1.85.116" in box 1. It's flaky, but it is what a fast thumb would do. | `qa/r2/s6c.cjs` log; `shots-r2/s6b-A2.list-factors-right.png` | Mostly fixed by R2-4 (boxes in rows). Also, don't scroll when the tapped box is already fully above the keypad. |
| R2-17 | Minor | Problem wording | (a) A10.hex-dec L3: "Convert 1510 to hexadecimal" doesn't say 1510 is decimal (write "the decimal number 1510" or 1510₁₀). (b) A6.scale L4: "A map has scale 1 : 50" (that's a drawing or plan scale). (c) A9.compound-measures: "density 9.72 kg/m³" for a solid sample, giving 35 600 cm³ from 346 g (not believable for an engineer). (d) A5.repeated-change L2: pump output in litres per hour to 2 dp. (e) A8.zero-neg-index L3: "Work out (2)^{-1}" (brackets around a positive). (f) A8.standard-form-calc L3: an operand "4.4 × 10⁰". (g) A5.multiplier L4: the "Answer:" line drops the £ that the display has. (h) A6.proportion L3: decimal inputs (x/2.7 = 16/11.1) but the answer must be the fraction 144/37 on the fraction pad. | `qa/r2/sample60.txt` | (a, e, f, g): wording and number-range tweaks in the generators. (b) "plan" or "drawing". (c) use a solid density range (2 000–9 000 kg/m³). (h) at L3 use integer or fraction inputs, or ask for 3 sf. |
| R2-18 | Minor | Return after a break | After 10 days away, Home looks the same as yesterday. Nothing says reviews are due (3 were due; Train served 1, because the other 2 sub-skills are in the frontier set and their review "waits"). Fine as a rule, but the learner can't see it. | `shots-r2/s4-d10-home.png`; s4 STATE | Optional: one line on Home, "3 reviews due: they're mixed into Train". |
| R2-19 | Info | Console | Every load logs one 404 (no favicon; `/favicon.ico`). Harmless, but it is noise in "no console errors" checks. | s1–s5 `ERRORS` | Add `<link rel="icon" href="data:,">` to `index.html`. |

## What works

These were checked and found correct:

- Level-up at 5 of the last 6.
- Mastered levels aren't served again in Train.
- Coasting fires after 10 right in a row and offers a jump test (3 of 3 to pass).
- Wrong stretch answers aren't counted.
- Rescue after 2 wrong tries, with a "Fresh one" tag.
- The rescue cap: after 3 failed rescue problems → `rescue-ended`, Train moves on, review tomorrow.
- Prerequisite detour after 3 rescues. On A1 it is the same drill one level lower. In a node check, A3.add-unlike sent the learner to A2.lcm L1.
- Spaced review served on day 1 and day 10, most overdue first.
- A right answer above a due review counts as passing that review.
- The weekly target resets on Monday in local time.
- Test-out A1 (6 of 6 → levels 1–3 placed, not counted toward the weekly target).
- Free practice leaves the state untouched.
- The sprint keeps the best score.
- Export, reset, bad import (refused with a plain message) and import all work.
- Nothing is pinned at the top, there's no sideways scroll, all text is 20 px or larger, the background is set explicitly, and there are no page errors.

Teacher's read of the 60 sampled problems: they are correct, and their levels match the Topic Map level lines. The issues are those in R2-5 to R2-7 and R2-17.

## Push rules verdict

The rules are wired correctly in the engine and the UI. For a strong learner they push hard. Jump tests fire about every 10 problems. A whole sub-skill can go from Level 1 to 4 in one session (A1.subtract in s4), and a 100% learner gains 6–7 levels a session against a default target of 8 a week. That is the intended pressure.

Two things blunt the push for the actual user, an adult engineer:

1. **Start-up (R2-1).** Nothing on Home sends him to test-out, so he begins at "the value of the 1 in 10". At 6–7 levels a session, the 360 built levels would take about 50 sessions unless he finds Topics → Test out on his own.
2. **Weak spots (R2-2, R2-3).** The rescue and detour rules fire as written, but they add problems instead of replacing them. A struggling 20-problem session doubled to 44 with 0 levels gained. A reload silently restarts the session.

The rescue cap and the detours keep a learner from being stuck on one wall: he moves on and the sub-skill comes back tomorrow. What's missing is a sense of a finish line. With R2-1 and R2-2 fixed, plus a visible worked solution in rescues (R2-9), the push rules would do what the MVP Plan describes.
