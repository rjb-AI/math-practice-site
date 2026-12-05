# QA round 2: fixes

Date: 2026-12-05. Fixer for round 2 of 3. Findings from `qa/round2.md`, plus the open round 1 item R1-13. Nothing committed.

## Contents

- [Results after the fixes](#results-after-the-fixes)
- [Findings](#findings)
- [Round 1 carry-over (R1-13)](#round-1-carry-over-r1-13)
- [Contract, test and spec changes](#contract-test-and-spec-changes)
- [Not fixed or partly fixed](#not-fixed-or-partly-fixed)

## Results after the fixes

| Suite | Command | Result |
|---|---|---|
| Contract checks | `node tools/stress.mjs A1 A2 A3 A4 A5 A6 A7 A8 A9 A10 F56 --seeds=1000` | ALL CONTRACT CHECKS PASS |
| SymPy oracle | `python3 oracle/run.py <Topic>`, run per topic, all 11 | ORACLE AGREES ×11 (0 disagreements) |
| Round trip | `node tests/integration/roundtrip.mjs --seeds=100` | right answers 53 933 / 53 933; wrong rejected 55 046 / 55 046 (0 accepted); form checks 49 472 / 49 472; equivalents 7 093 / 7 093 |
| Engine | `node --test tests/engine/*.test.mjs` | 36 / 36 (2 new) |
| Input | `node --test tests/input/*.test.mjs` | 22 / 22 |
| Figure | `node --test tests/figure/*.test.mjs` | 5 / 5 |
| Checker | `node --test tests/check/` | 634 / 634 (14 new) |
| UI walk | `node tests/ui/walk-real.cjs` | ALL UI CHECKS PASS |
| Browser spot check | `node tests/integration/site-spot.cjs` | 18 / 18 Correct |
| Round 2 fix checks | `node qa/r2/fix-verify.cjs` (new) → `qa/r2/fix-verify.txt` | ALL ROUND-2 FIX CHECKS PASS (96 checks, 390×660 and 375×550) |
| Solution scan | `node qa/r2/solscan.mjs` → `qa/r2/solscan-after.txt` | selfEq 11 → 0, dupLine 3 → 0, canned 23 → 10 (the 10 left are method lines, see R2-6) |

The round 2 scripts `s1`–`s5` and `s6-types` were re-run. Their screenshots in `qa/shots-r2/` are overwritten with the new runs. The new evidence screenshots are `qa/shots-r2/fix-*.png`.

## Findings

| ID | Change | Files | Evidence |
|---|---|---|---|
| R2-1 Major | **Placement walk.** On first visit, Home leads with "Start with a quick placement". The new `#placement` screen walks the built topics in study order. Each stop offers "Know this already? Test out of A1" or "Start here: train from A1". A passed test-out goes straight to the next topic's offer. Home then shows "Continue placement (A2)". The walk is offered until training starts. "Erase all progress" brings it back. **Coasting offer:** when the jump-test offer fires on one of a topic's first 3 sub-skills (its first working set) and the topic isn't placed yet, the card also offers "Test out of all of A1 instead". | `src/ui/home.js`, `session.js` (`placementScreen`, `topicOffer`, test-out result buttons), `ctx.js` (placement helpers), `main.js` (route), `settings.js` | fix-verify: 6 R2-1 checks, including "a passed placement test-out moves on to A2" and "coasting on A1's first sub-skills offers Test out of all of A1". `fix-r2-1-*.png`, `fix-r2-11-offer.png` |
| R2-2 Major | A Train session is always exactly 20 problems. `pick` stops when `served` reaches 20. Rescue, detour and jump-test problems use those slots, so later planned items drop off the end. The counter is "n of 20" and never goes past 20. | `src/ui/session.js` | s2 re-run (weak learner, about 50% wrong, 4 rescues, 1 detour, 1 rescue cap): "Train · 1 of 20" … "20 of 20", then the summary. Before the fix: 44 problems, "41 of 42" |
| R2-3 Major | The Train session (items, position, served, stats, the current problem and its tries so far, `stuck`) is saved to localStorage on every answer and every move. Reload and Home's "Continue training (9 of 20)" both restore it. A problem whose final answer was already recorded moves on rather than being asked again. Sessions older than 24 hours are dropped. Finishing, import and reset clear it. | `src/ui/ctx.js` (`saveTrainSession`, `loadTrainSession`, `activeTrain`, `dropActive`), `session.js`, `answer.js` (`priorAttempts`), `home.js`, `settings.js` | s3 re-run: before reload "Train · 9 of 20, Fresh one", after reload the same. Home: "Continue training (9 of 20)". Summary "16 of 20 right first try" (all 20 counted) |
| R2-4 Major | (1) List boxes wrap in rows (3 per row at 375 px). "+ add another" lists now have one "− remove last" button beside "+ add another" instead of a ✕ on every item. (2) When the question scrolls off the top, a one-line row "Question … Show all" appears just above the boxes. Tapping it shows the whole question. It follows the scroll, and showing or hiding it is offset by the same scroll, so the boxes don't move. It sits in the page and is never pinned. (3) A list too tall for the room above the keypad scrolls inside itself, so the summary row, the active box and the add/remove row all stay in view. The input keeps the active box in view inside that list. | `src/ui/answer.js`, `src/input/index.js` (`listWidget`, `keepVisible`), `src/input/input.css`, `app.css`; full-problem steps pass their step prompt too (`full.js`) | fix-verify at 390×660 and 375×550 on A7.number-line L3, A4.order L4, A6.share L3, A2.list-factors L4 (up to 18 boxes), A3.add-mixed, A2.prime-factorise: question or summary in view, active box above the keypad after each tap. `fix-r2-4-375-A7.number-line-L3.png` (6 boxes in 2 rows under the summary row), `…-expanded.png`, `fix-r2-4-375-A2.list-factors-L4.png` |
| R2-5 Major | A10.bin-add works the carry columns from the inputs, for example "column 3: 1 + 1 = 10, write 0 carry 1; column 4: 0 + 1 + 1 = 10, write 0 carry 1; the last carry 1 goes into column 5". Every generator was scanned for fixed or self-repeating lines (see R2-6 and R2-7). | `src/gen/A10.js` (`carryLine`) | `sample60.txt` A10.bin-add L1.373718 (0100₂ + 1110₂) now shows the right columns. The bin-add lines are gone from solscan's "canned" list |
| R2-6 Minor | A8.sig-figs names the deciding digit: "The next digit is 7: 5 or more, so round up". A10.hex-dec starts from the digits shown: "Place values from the right: 1, 16, 256; E = 14". A7.number-line names the furthest-left negative, then lists the negatives and the positives in order. | `src/gen/A8.js`, `A10.js`, `A7.js` | solscan canned 23 → 10. The 10 left are method lines that are correct for every input (A2.list-factors, A9.volume-units m³↔cm³, F56.repeats, A1.add "carry 1 to the thousands", A5.convert L1). QA rated list-factors and repeats as fine |
| R2-7 Minor | "= same" tails removed: A4.recurring-to-frac (`10x − x = 8.8̇ − 0.8̇ = 8`, then `x = 8/9` with no repeat), A8.zero-neg-index (`10⁻¹ = 1/10`), A1.add ("thousands: bring down 9"), A10.bin-to-dec ("There is only one 1, in the place worth 4"), F56.factorial (`4!/3! = 4 × 3!`, "cancels and leaves 4"), A9.area-units L4 ("All the lengths are already in metres" / converts only the non-metre ones). A1.subtract: line 2 starts "Columns from the right:" and shows each borrow ("hundreds 4 becomes 3, then 3 − 1 = 2"; across zeros "0 becomes 9 (it borrows from the next column too)"). | `src/gen/A1.js`, `A4.js`, `A8.js`, `A9.js`, `A10.js`, `F56.js` | solscan selfEq 11 → 0, dupLine 3 → 0 |
| R2-8 Minor | Below 480 px, "You" and "Answer" stack full width. Values wrap (`overflow-wrap: anywhere`). List answers render item by item, so they wrap after commas. | `app.css`, `src/ui/answer.js` (`answerView`) | fix-verify: A6.share L2, A10.dec-to-bin L3 (16 digits) and A7.number-line L3 at both sizes: stacked, nothing clipped. `fix-r2-8-*-wrong.png` |
| R2-9 Minor | On a final wrong card, the order is: event lines, You/Answer, worked solution, then Next and any actions. The card top is scrolled into view, and focus goes to Next without scrolling. On a right answer, Next stays first. The rescue-cap line now says "Read the worked solution above". | `src/ui/answer.js`, `session.js` | fix-verify: solution top < Next top and card top in view, at both sizes, for 3 types |
| R2-10 Minor | After "Drill this step" → "Back to your problem", a finished step shows as finished (verdict, answer, "Next step") instead of being asked again. The first final result of a step can't be overwritten. | `src/ui/full.js` | s5 re-run: after step 1 failed twice and the drill, the end card reads "4 of 5 steps right first try" (was "✓ Every step right first try") |
| R2-11 Minor | The jump-test offer card has a "Not now" button. It calls `declineJumpTest`, saves, and shows "Jump test skipped". | `src/ui/session.js` | fix-verify: the button is there, pending jump cleared in state, next problem is not a jump test |
| R2-12 Minor | The engine marks preview items (`preview: true`) when the whole working set is on Level 4. The UI tags them "Preview · A first look at the next sub-skill. Mistakes here don't count against you." `serveItem` keeps a preview item on that sub-skill's own frontier level. | `src/engine/session.js`, `src/ui/session.js` | s2 #14: "Preview A first look at the next sub-skill…" on A1.subtract L4. New engine test |
| R2-13 Minor | When `jump-test-passed` is present, its level-ups fold into one line: "Jump test passed: Levels 1–2 done. Level 3 unlocked." | `src/ui/session.js` | s1 #12 |
| R2-14 Minor | `serveItem(state, catalog, item, {exclude})`. When a planned sub-skill is finished, its slot goes to the first frontier sub-skill outside the session's remaining frontier set, so the next new sub-skill comes in. The default (no `exclude`) is unchanged. | `src/engine/session.js`, `src/ui/session.js` | New engine test |
| R2-15 Minor | Strip keys (▾ and others), fraction-pad boxes, super/subscript boxes and prefix chips are now at least 48 px. The keypad strip is 48 px, so the keypad is 4 px taller. | `src/input/input.css` | fix-verify R2-15 (every key and box ≥ 48 px, 12 layouts); walk-real target check passes |
| R2-16 Minor | Fixed by R2-4's rows and the in-list scrolling. Tapping a box that is already fully in view never moves it. | as R2-4 | fix-verify R2-16 at both sizes, 6 layouts (box screen position before and after each tap) |
| R2-17 Minor | (a) "Convert the decimal number 1510 to hexadecimal". (b) A6.scale context 0 with n < 1000 reads "A plan … a wall" (maps keep "map … a road"). (c) A9 density problems are solids at 0.5–11 g/cm³: the density is drawn first and the mass is worked from it (3 sf). The L4 cuboid mass is a whole number of grams from such a density. (d) Pump output (A5.multiplier L4, A5.repeated-change) is to 1 dp. (e) A whole positive base shows without brackets (`2⁻²`, not `(2)⁻²`). (f) No standard-form operand is "× 10⁰". (g) The A5 "Answer:" line has £ for money (percent-of, multiplier, reverse, repeated-change). (h) A6.proportion L3 has decimal knowns and a whole-number x. | `src/gen/A5.js`, `A6.js`, `A8.js`, `A9.js`, `A10.js`; `data/specs/A6.md`, `A9.md` | `sample60.txt` (regenerated), for example A6.proportion L3 "x/2.7 = 2.4/3.24 → 2". Oracle agrees on all topics |
| R2-18 Minor | Home shows "3 reviews due: they're mixed into Train." when reviews are due. | `src/ui/home.js`, `ctx.js` (`dueReviewCount`) | s4 re-run, day +1 and +10 Home text |
| R2-19 Info | `<link rel="icon" href="data:,">` added. | `index.html` | fix-verify: no 404s; walk-real console clean |

## Round 1 carry-over (R1-13)

- **Rounded answers.** Generators now pass `params.exact`, the unrounded value (`core/num.js exactKey`: exact decimal text, or `p/q` when it doesn't terminate). This covers A4.divide L3–4, A4.round-dp, A4.fp-pens, every A5 `rounded()` answer, A6.unit-rate and best buy, A6.direct-inverse, A8.sig-figs, A8.fp-cable-bound, A9.time and A9.compound-measures. The checker (`compareNumber`, `matchesExact`) accepts extra digits, trailing zeros included, only when they are within one unit of the last typed digit of `exact`. Otherwise the verdict is `wrong` with the note "Round to 2 dp as asked." Examples: 3.1416 for 3.14 (exact 3.14159) gets correct-note; 3.144 and 3.140 are wrong.
- **Fixed-width binary.** A10.dec-to-bin, A10.bin-add, A10.bin-hex (hex → binary) and fp-hex-add steps 1–2 pass `params.width`. Leaving out the leading zeros, or adding one, gives `right-value` with "Right value. Write all 8 digits, leading zeros included."
- Evidence: 14 new rows in `tests/check/numbers.test.js` and `template.test.js`. The round trip has new variants: "extra digit not matching the exact value" → not correct, "extra digit matching" → correct-note (right-value where rounding is the skill), and fixed-width leading zeros added or dropped → right-value. All pass.

## Contract, test and spec changes

- **CONTRACT §3.1:**
  - decimal `params.exact` (string value; `exact: true` stays the older "exact only" flag);
  - digits `params.width`.
- **CONTRACT §6:**
  - `serveItem(…, {exclude})`;
  - `preview: true`;
  - the fixed 20-problem Train session and the saved session.
- **CONTRACT §8:** the placement walk and the `#placement` route.
- `src/engine/README.md` notes the same.
- `src/core/num.js`: new `exactKey`.
- The checker treats only a string or number `spec.exact` as a value. The complex-number branch now tests `spec.exact === true`.
- `oracle/` is not touched. The dp change for pump answers comes through `params`, and the oracle agrees.
- `tests/integration/roundtrip.mjs`:
  - "leading zero added" is an equivalent only when there is no `width`;
  - new R1-13 variants, and `correct-note` as an expected verdict.
- `tests/ui/walk-real.cjs`: checks that the fresh Home leads with the placement, and clicks the "Train" link by its exact text.
- `qa/r2/lib.cjs`: `current()` also reads the test-out on the `#placement` route.
- `qa/r2/s1-strong.cjs`: clicks "Train", because the first big button is now the placement.
- New: `qa/r2/fix-verify.cjs`.

## Not fixed or partly fixed

- **R2-4 on very long lists at 375×550** (A2.list-factors L4, 10–18 items): the list scrolls inside itself, showing 2–3 rows at a time. The question row and the active box stay visible, but not every box is on screen at once.
- **R2-4 summary row:** the one-line summary is cut short ("Write these 6 numbers in…"). On order and number-line questions, the numbers themselves need a tap on "Show all". Repeating the items in their own line was not done.
- **R2-2:** a jump test or rescue still pending when the 20th problem ends carries over to the start of the next session. The session does not run past 20 to finish it.
- **R2-3:** answers given during a test-out, free practice or full problem are not saved across a reload. Only Train is saved, as asked.
- **`params.exact`:** template boxes (standard-form answers with sf, for example A9 L3–4 and A8.standard-form-calc) and list items don't carry it yet. Extra digits there keep the old "correct-note" rule.
- **`qa/r2/s6-types.cjs`:** it still logs `ERR` for A2.list-factors L4, A8.standard-form L3 and A2.divisibility L3. These come from the script, not the site: its second try types into the restored first answer without clearing it, so a box is left empty and no card appears. The same three errored in the round 2 run (they were missing from its `s6-out.json`). `fix-verify.cjs` covers list-factors instead.
