# QA round 1: fixes

Date: 2026-12-05. Fixer for round 1 of 3. Findings from `qa/round1.md`. Nothing committed.

## Results after the fixes

| Suite | Command | Result |
|---|---|---|
| Contract checks | `node tools/stress.mjs A1 A2 A3 A4 A5 A6 A7 A8 A9 A10 F56 --seeds=1000` | ALL CONTRACT CHECKS PASS |
| SymPy oracle | `python3 oracle/run.py <Topic>` for all 11 topics | ORACLE AGREES ×11 (0 disagreements) |
| Round trip | `node tests/integration/roundtrip.mjs --seeds=100` | right answers 53 933 / 53 933 marked correct (was 50 086); wrong inputs rejected 55 046 / 55 046 (was 995 accepted); form checks 38 945 / 38 945; equivalents 8 978 / 8 978 |
| Browser spot check | `node tests/integration/site-spot.cjs` | 18 / 18 Correct (was 14 / 18) |
| Render | `node tests/integration/render.mjs --seeds=20` | ALL RENDER CHECKS PASS, no KaTeX strict warnings, A7.number-line figures 154 / 154 |
| log / ln | `node tests/integration/logln.mjs` | ln x → correct, log₁₀ x → correct, crossed keys → wrong |
| Engine | `node --test tests/engine/*.test.mjs` | 34 / 34 (1 new) |
| Input | `node --test tests/input/*.test.mjs` | 22 / 22 (1 new) |
| Figure | `node --test tests/figure/*.test.mjs` | 5 / 5 |
| Checker | `node --test tests/check/` | 620 / 620 (9 new) |
| UI | `node tests/ui/walk-real.cjs` | ALL UI CHECKS PASS |

## Findings

| ID | Fix | Files | Evidence |
|---|---|---|---|
| R1-01 Blocker | One canonical digits encoding, `digitsPattern(spec)` in `src/core/spec.js`. It reads both the string `"digits(N)"` / `"digits(fit)"` (generators, CONTRACT) and skills.json's `{form:'digits', size}`. The input's new `digitsTemplate` uses it, so string patterns now show the one wide box (hex keys when base 16, "(base N)" label). Generators unchanged. | `src/core/spec.js`, `src/input/index.js` | A10.bin-hex, bin-add, hex-dec L3–4 and fp-hex-add steps 1–2: 0 → 400/400 each; browser A10.bin-hex L2 ✓ |
| R1-02 Blocker | The value stays one digit per box (CONTRACT unchanged). The input splits what was typed into one digit per box (`model.js digitsValue`, upper case). The checker no longer rejects on box count for digits. It joins the digits, checks each against the base and compares with leading zeros ignored, so an old one-box value is read the same way. | `src/input/model.js`, `src/input/index.js`, `src/check/template.js` | A10.dec-to-bin 0 → 400/400; equivalent "leading zero added" 400/400; new checker table rows; browser ✓ |
| R1-03 Blocker | In a recurring template, the middle box (digits before the repeating block) may stay empty. The input sends `""` for it, and its label says "leave empty if…". | `src/input/index.js` | A4.frac-to-recurring 172 → 400/400; browser `[box1] 0 [box3] 6` ✓ |
| R1-04 Blocker | Generators pass `params.n = value.length` for A3.order, A4.order, A7.number-line and A6.share. The input's new `listFixedCount` uses n. With `count:"shown"` and no n it falls back to "+ add another" and never guesses 2 boxes. | `src/gen/A3.js`, `A4.js`, `A6.js`, `A7.js`, `src/input/model.js`, `src/input/index.js` | A3.order, A4.order, A7.number-line 0 → 400/400; A6.share 181 → 400/400; browser A3.order 3 boxes ✓ |
| R1-05 Major | `compareBox` compares exact expected numbers (integers, decimals, fractions) exactly. The 3-sf default now applies only to non-exact values (√, π). A box holding a rounded value must state `sf`/`dp` in the spec. One checker test was updated to carry `{sf: 3}` (it now gives correct-note for an extra digit), and 4 rows were added (2023 vs 2024, bounds). | `src/check/template.js`, `tests/check/template.test.js` | wrong-rejected: A1.long-div 323 → 400/400, A8.bounds 154 → 400/400, fp-cable-bound steps 126/2 → 400/400 |
| R1-06 Major | Added `moneyAnswer(f)` to `core/num.js` (2-dp value, `\pounds` display, `{money:true}`). Applied it, or added `money:true` with 2-dp values, to: A4.add-sub L4 money stories, A4.multiply L4 cable cost, A4.fp-pens steps 3–4, A5.percent-of L4 bill, A5.multiplier L4 money stories, A5.reverse L4, A5.simple-interest, A5.repeated-change (money stories and L4), A5.fp-vat steps 1–2, A6.share (items `{type:'decimal', exact:true, money:true}`, values `"136.00"`), A6.unit-rate money templates and "best buy". A8.estimate L4 is left alone: it is a 1-sf estimate, not an amount to the penny. | `src/core/num.js`, `src/gen/A4.js`, `A5.js`, `A6.js` | no "money flag missing" rows; oracle agrees A4–A6; browser A6.share `18.00, 8.00` ✓ |
| R1-07 Major | The `ln` key now writes `ln(x)`. `parseText` maps `log(` back to the log key. CONTRACT §5 is updated. | `src/input/model.js`, `tests/input/model.test.mjs` | `logln.mjs` all as expected; new input unit test |
| R1-08 Minor | A6.proportion L4 bolts-cost story is money: "to the nearest penny", answer `{type:'decimal', dp:2, money:true}`, 2-dp value. | `src/gen/A6.js` | oracle A6 agrees; round trip A6.proportion 400/400 |
| R1-09 Minor | `.` is now in the strip of the first algebra layer (`alg123`). | `src/input/model.js` | input unit test; browser A8.standard-form ✓ |
| R1-10 Minor | `valueText(v, spec)` puts template boxes back into their pattern ("6.3 × 10^3", "43 r 2", "914 kΩ"). Digits are joined, and recurring shows as `0.1(6)`. `answer.js` passes the spec. | `src/ui/dom.js`, `src/ui/answer.js` | node check of the 5 shapes; UI walk passes |
| R1-11 Minor | The `makeFullProblem` data-branch spec now carries `level` and `subskill`. | `src/ui/ctx.js` | UI walk passes |
| R1-12 Minor | Ω is now `\,\Omega` in math mode in A6.direct-inverse. | `src/gen/A6.js` | render: no strict warnings |
| R1-13 Info | Not changed (product decision). Fixing it needs the generator to send the unrounded value (`params.exact`) and the checker to accept extra digits only when they match it. | — | — |

## INTEGRATION-NOTES items cleared

- Rounding helpers: `decStr`, `terminates`, `roundDp`, `exp10`, `roundSf`, `pow10` and `sform` now live in `src/core/num.js`. A8.js re-exports them and A4's `rhu`/`rsf` wrap them. Regenerated A4, A5, A6, A8 and A9 at 1000 seeds before the money changes: the output was **byte-identical**.
- Rescue cap: `RULES.rescueMaxFailed = 3`. A rescue problem keeps its two tries, so a wrong first try no longer re-triggers a rescue. After the third failed rescue problem, the pending rescue is cleared and the sub-skill's review is set to stage 0, due tomorrow. The engine emits `rescue-ended`, and the UI shows "Read the worked solution below…" (the solution is already on the final card). Files: `src/engine/rules.js`, `record.js`, `README.md`, `src/ui/session.js`, plus a new test in `tests/engine/rules.test.mjs`.
- A7.number-line figure: a blank `numberLine` that covers 0 and the numbers in at most 20 steps (step 1, 2, 5, 10, 20, 25, 50 or 100). It has no points, because points would give the order away.

## Contract and test changes (please review)

- CONTRACT §3.1 changes:
  - decimal: money answers always have 2 dp and carry `money:true`.
  - list: `count:"shown"` → `params.n`; money list items.
  - template: exact boxes are compared exactly; the one digits encoding; the empty recurring middle box.
  - §5: `ln` → `ln()`.
  - §6: the rescue cap.
- `oracle/` was not touched. Value formats changed only from "0.2" to "0.20", and the oracle compares those numerically.
- `tests/integration/roundtrip.mjs` changes:
  - The mirror now follows the new `digitsTemplate`, the recurring empty box and `listFixedCount`.
  - "Extra trailing zero" is no longer counted as an equivalent for money answers. Topic Map §5 says money is exactly 2 dp, so 169.200 is not a money form.
  - The money-flag probe skips prompts that say "Estimate", and it reads `money` on list items.
- `data/specs/A4.md`, `A5.md`, `A6.md` and `A7.md` now record the new money values and params, and the number-line figure.

## Not fixed / open

- R1-13 (info, above).
- Ruling choice: on a fixed-width digits answer (e.g. 8 bits), leaving off the leading zeros is still marked correct. This keeps the existing checker ruling and test, even though the prompt asks for the leading zeros. Changing it to right-value is one line in `digitsKind` if wanted.
- Untouched INTEGRATION-NOTES items: UI reading `mastered` directly, low-variety L1 levels, missing later figures, A8.standard-form one direction, A3 fp-mult-div-mixed step-3 rule, and the checker notes for later topics.
