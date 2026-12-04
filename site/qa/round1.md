# QA round 1: generator → keypad → checker round trip

Date: 2026-12-05. Tester only (no code fixed). Scope: topics A1–A10 and F56, every sub-skill and every full-problem step, levels 1–4.

## How to rerun

| Test | Command | Time |
|---|---|---|
| Round trip (100 seeds × 4 levels, every sub-skill and full-problem step) | `node tests/integration/roundtrip.mjs --seeds=100` (add `--json=FILE` for per-skill counts) | ~3 s |
| Render (KaTeX on every prompt, solution line, answer.display, step prompt/display, choice option; figures) | `node tests/integration/render.mjs --seeds=50` | ~60 s |
| Browser spot check (system Chrome, real keypad clicks) | `node tests/integration/site-spot.cjs` → `tests/integration/shots/` | ~40 s |

The round-trip test mirrors the widget tree of `src/input/index.js` with the pure pieces of `src/input/model.js` (`newField`, `applyKey`, `readField`, `compose*`, `parsePattern`, `padLayout`). Each box is filled only with keys that exist on the keypad that box shows; choice buttons and chips are "clicked". The browser spot check (18 cases, same verdicts as the mirror in every case) confirms the mirror matches the real DOM.

## Summary

| Check | Result |
|---|---|
| Round trip: right answer typed on the keypad → `check()` = correct | **50 086 / 53 933** (92.9 %). 115 of 142 sub-skill/step rows clean, 27 failing |
| Plausible wrong inputs rejected (off by one, other option, missing option, wrong digit …) | **50 832 / 51 827** (995 wrong answers marked correct) |
| Form checks (unsimplified → right-value, improper for mixed → right-value, reversed order → not correct, money/rounding-skill trailing zero → right-value, standard form a ∉ [1,10) → right-value, non-shortest recurring block → right-value) | **36 476 / 36 476** |
| Equivalent forms accepted (shuffled unordered list, extra trailing zero on exact decimals, unsimplified where `any`, leading zero on digits, smaller prefix → right-value) | **7 669 / 8 069** (all 400 misses = A10.dec-to-bin leading zero, finding R1-02) |
| KaTeX render, 50 seeds × 4 levels | 106 673 text items, 159 078 KaTeX renders, **0 errors**, 0 LaTeX left outside `\( \)`; 1 strict-mode warning kind (R1-12) |
| Figures | **No generator in A1–A10/F56 returns a figure** (A7.number-line has none yet). `renderFigure` renders all 74 specs in `src/figure/examples.js` (svg, `<title>`, `<desc>`, no NaN) |
| Browser spot check (keypad clicks → verdict) | **14 / 18 Correct**; the 4 failures are R1-01, R1-02, R1-03, R1-04 |

## Findings

| ID | Severity | Module | What fails | Repro (problem id, inputs, tokens) | Suggested fix |
|---|---|---|---|---|---|
| R1-01 | Blocker | gen A10 + input | Digits templates whose generator sends a **string** pattern `"digits(N)"` in `answer.params` render **no boxes at all**: the page shows the literal text "digits(8)" and a Check button (screenshot `A10.bin-hex-L2-no-boxes.png`). `templateWidget` only treats an *object* pattern `{form:'digits'}` as digits; the string goes to `parsePattern`, which finds no `_`. Pressing Check sends `{boxes: []}` → always "Not quite". 100 % of A10.bin-hex, A10.bin-add, A10.hex-dec L3–4, A10.fp-hex-add steps 1–2 (2 000/2 000 problems in the test). | `A10.bin-hex@v1.L1.0` value `{"boxes":["7"]}`, spec `{kind:"digits", base:16, pattern:"digits(1)"}` → 0 boxes. `A10.bin-add@v1.L1.0` value 5 digits, pattern `"digits(5)"`. `A10.hex-dec@v1.L3.0` value `["F","6"]`, pattern `"digits(2)"`. `A10.fp-hex-add@v1.L1.0` step 1 pattern `"digits(8)"`, base 2 | Pick one shape. Either generators send `pattern: {form:'digits', size:'N'}` (as skills.json has) or the input module also accepts the string `digits(N)` (regex `^digits\((\d+)\)$`) and sets `hex` from `base`. Do it together with R1-02. |
| R1-02 | Blocker | input ↔ check (known CONFLICT) | Where digits boxes do render (object pattern: A10.dec-to-bin), the input gives **one** box and returns `{boxes:["0010"]}`; the generator value and checker expect one digit per box (`{boxes:["0","0","1","0"]}`). `checkTemplate` rejects on `tb.length !== eb.length` before `digitsKind` runs → the right answer is **always "Not quite"** (400/400; browser confirms). Also a learner who leaves off leading zeros ("10" for 0010) can never match even after the length is fixed unless the checker joins digits. | `A10.dec-to-bin@v1.L1.0` value `{"boxes":["1","1","1","1"]}`, tokens `[box1] 1 1 1 1` → input `{"boxes":["1111"]}` → wrong. Browser: `A10.dec-to-bin-L1-verdict.png` (value 0010, typed 0 0 1 0 → ✗ Not quite) | In `checkTemplate`, for `kind==='digits'` skip the length test and compare `eb.join('')` with `tb.join('')` after stripping leading zeros (digitsKind already strips); validate each typed character as a digit of `base`. Keep input as one box (simpler on a phone). Update CONTRACT §3.1 wording ("digits: one box, value may be one string"). |
| R1-03 | Blocker | input (+ gen A4) | Recurring template: when the non-repeating part is empty (`nonrep: ""`, e.g. 1/3 = 0.(3)), the learner must leave the middle box empty, but `templateWidget.get()` returns `null` if any box is empty → "Fill in every box first." and Check does nothing. Hits 228/400 problems (all of L1, ~50 % of L2–4). | `A4.frac-to-recurring@v1.L1.0` value `{"boxes":["0","","2"]}`, tokens `[box1] 0 [box3] 2` → `getValue()` null. Browser: `A4.frac-to-recurring-L1-check-blocked.png` (live region "Fill in every box first.") | In `templateWidget` allow empty boxes when `spec.kind === 'recurring'` (box 2 only): return `""` for it. The checker already accepts `""` (recurringValue). Optionally label box 2 "leave empty if none". |
| R1-04 | Blocker | input ↔ skills.json / gen (A3, A4, A6, A7) | Lists with `count: "shown"` and no `n` get a **fixed 2 boxes** and no "+ add another" button (`listWidget`: `fixed = spec.n \|\| 2`). Every answer with 3+ items cannot be entered. A3.order 400/400, A4.order 400/400, A7.number-line 400/400, A6.share 219/400 (all 3-person shares). | `A3.order@v1.L1.0` value `["1/4","1/2","3/4"]` → 2 boxes. `A4.order@v1.L3.0` 5 items. `A7.number-line@v1.L1.0` value `["-9","-5","-1","3"]`. `A6.share@v1.L2.0` value `["675","150","600"]`. Browser: `A3.order-L1-error.png` | Generators add `answer.params.n = value.length` for these four sub-skills (the count is shown in the question anyway). Defensive: in `listWidget`, if `count === 'shown'` and no `n`, fall back to the add-another list instead of 2 fixed boxes. |
| R1-05 | Major | check (template boxes) | Numeric template boxes are compared with `compareNumber(..., {defaultSf: 3})`, so **wrong values that agree to 3 sf are marked correct** (not even a note). Affects long-division quotients ≥ 1000 and every bounds answer. 995 wrong inputs accepted in the run. | `A1.long-div@v1.L3.0` value `{"boxes":["2023","1"]}`, input `["2024","1"]` → correct. `A8.bounds@v1.L1.3` value `["4550","4650"]`, input `["4551","4650"]` → correct. `A8.fp-cable-bound@v1.L1.0` step 2 value `["0.1635","0.1645"]`, input `["0.1636","0.1645"]` → correct | In `compareBox`, when the expected box text is an exact integer/decimal and the spec gives no `sf`/`dp`, compare exactly (use `exact: true`, no `defaultSf`). Keep the 3-sf default only for boxes whose expected value is irrational/rounded and say so with `spec.sf`. |
| R1-06 | Major | gen A4, A5, A6 (money flag) | Answers asked "in £" have no `money: true` (Topic Map §5: money needs both decimals). So "6.6" is accepted for £6.60 and some expected values themselves drop the zero (`"169.2"`, `"0.2"`, `"135.6"`; displays show 169.2 and 0.2). Counts (problems in run): A4.add-sub L4 25, A4.multiply L4 30, A4.fp-pens steps 3–4 400+400, A5.percent-of L4 23, A5.multiplier L4 82, A5.reverse L4 100, A5.repeated-change 330, A5.fp-vat steps 1–2 400+400, A6.share 400 (all; known suspect), A6.unit-rate 215. Borderline: A8.estimate L4 (estimating a cost, 22). | `A4.multiply@v1.L4.1` "Find the cost of 20 m of cable, in £" value `"169.2"`, display `169.2`. `A4.fp-pens@v1.L1.0` step 4 value `"0.2"`. `A6.share@v1.L3.2` value `["84.75","16.95","135.6"]` (display shows £135.60). `A5.fp-vat@v1.L1.0` step 2 value `"106"` | Where the question asks for an amount of money, add `params: {money: true}` (for A6.share: `items: {type:'decimal', money:true}` — the checker reads `money` on the item spec) and write the value with 2 dp (`"169.20"`, `"0.20"`, `"135.60"`, `"106.00"`). Same for the display. |
| R1-07 | Major (latent) | input ↔ check | `ln` key: the input writes `log(x)` (math.js meaning, CONTRACT §5), but the checker reads learner input with `log` = base 10 (`normalise` `logIsLn:false`). So **ln x typed on the keypad is marked as log₁₀ x**: right answers marked wrong and log₁₀ answers marked right. No A1–A10/F56 answer uses logs yet, so it bites when later topics land. | Spec `{type:'expression'}`: expected `log(x)` (ln), keys `ln x` → input `"log(x)"` → **wrong**; expected `log10(x)`, keys `ln x` → **correct** (`node tests/integration/logln.mjs`) | Change `FN_OUT.ln` in `src/input/model.js` to `'ln'` (the checker maps `ln`→natural log; `parseText` already maps `ln` back). Update CONTRACT §5 ("`ln` → `ln()`"). Add a unit test. |
| R1-08 | Minor | gen A6 | A6.proportion L4 money question asks for "a fraction or whole number" (£15.39 as 1539/100). The fraction pad has no "." so 15.39 can't be typed, and the checker would say "Give it as a fraction". Unnatural for money. | `A6.proportion@v1.L4.2` "10 identical bolts cost £8.55. How much do 18 bolts cost, in £?" value `"1539/100"` | Make money cases decimal with `money:true` (or keep fraction answers for non-money contexts only). |
| R1-09 | Minor | input | The `.` key is not on the first layer (`alg123`) of the algebra pad, but `kind:'expr'` templates (A8.standard-form, A8.standard-form-calc, A9.area-units/volume-units L3–4, A9.si-prefix) use algebra boxes for numbers like 4.9. The learner has to switch to the letters layer to find "." and back for digits. Works (browser confirms) but is clumsy. | `A8.standard-form` L1, value `["6.3","3"]`, tokens `[box1] 6 [layer] . [layer] 3 [box2] 3` | Add "." to the `alg123` layout (e.g. replace one of the two layer-switch positions or the π key), or use number boxes for template boxes that hold only numbers. |
| R1-10 | Minor | ui | "Your answer" line for templates shows the raw boxes joined by commas ("6.3, 3" for 6.3 × 10³; recurring would read "0, , 3"). | `src/ui/dom.js valueText` → `v.boxes.join(', ')`; screenshot `A8.standard-form-L1-verdict.png` | Fill the spec's pattern with the typed boxes (replace each `_`), or render it with KaTeX. |
| R1-11 | Minor | ui (ctx) | Full-problem steps whose spec comes from skills.json (`specFrom: "step"`, e.g. A3.fp-add-mixed step 2/3) get a spec **without `level` and `subskill`** (`makeFullProblem` data branch). The input then falls back to level 1 and the checker can't apply sub-skill rulings. No wrong verdict seen in A3 today (those specs have no nested typeByLevel). | `src/ui/ctx.js` lines 145–147 | Add `level, subskill: s.subskill` to the data-branch spec, as `specFor` does. |
| R1-12 | Minor | gen A6 | KaTeX strict-mode warning (console noise, renders fine): `Ω` inside `\text{}`. 54 per 200 problems. | `A6.direct-inverse@v1.L2.2` prompt `R = 10\text{ Ω}` | Use `\Omega` (`10\,\Omega`). |
| R1-13 | Info | check (ruling) | For "to 3 sf" answers that are whole numbers (A6.direct-inverse, A9.compound-measures), typing 1611 for 1610 is **correct with a note** ("Round to 3 sf next time"), because 1611 rounds to 1610. This follows the "extra decimal places" ruling, so not counted as a failure, but a learner who is off by one in the 4th figure is told "Correct". | `A6.direct-inverse@v1.L3.39` value `"1610"`, input `"1611"` → correct-note | Product decision: the ruling could carry the unrounded value (`params.exact`) so the checker only accepts extra digits that match it. |

## Per sub-skill counts (100 seeds × levels 1–4)

`rt` = right answer typed on the keypad and marked correct; `wrong` = wrong inputs rejected; `form` = form checks behaving as ruled; `equiv` = equivalent forms accepted. Full-problem step rows are keyed by the step's position in the generated problem (steps can shift when a step is skipped).

| Sub-skill / step | rt | wrong | form | equiv | status |
|---|---|---|---|---|---|
| A1.place-value | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A1.round-whole | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A1.add | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A1.subtract | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A1.times-tables | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A1.long-mult | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A1.long-div | 400/400 | 323/400 | 0/0 | 0/0 | **fail** |
| A1.order-ops | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A1.fp-crate step 1 (A1.long-mult) | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A1.fp-crate step 2 (A1.subtract) | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A1.fp-crate step 3 (A1.subtract) | 100/100 | 100/100 | 100/100 | 0/0 | ok |
| A2.divisibility | 400/400 | 713/713 | 0/0 | 0/0 | ok |
| A2.list-factors | 400/400 | 800/800 | 0/0 | 400/400 | ok |
| A2.prime-test | 400/400 | 400/400 | 0/0 | 0/0 | ok |
| A2.prime-factorise | 400/400 | 400/400 | 0/0 | 0/0 | ok |
| A2.hcf | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A2.lcm | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A2.fp-hcf-lcm step 1 (A2.prime-factorise) | 400/400 | 400/400 | 0/0 | 0/0 | ok |
| A2.fp-hcf-lcm step 2 (A2.prime-factorise) | 400/400 | 400/400 | 0/0 | 0/0 | ok |
| A2.fp-hcf-lcm step 3 (A2.hcf) | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A2.fp-hcf-lcm step 4 (A2.lcm) | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A3.equivalent | 400/400 | 400/400 | 200/200 | 0/0 | ok |
| A3.simplify | 400/400 | 400/400 | 570/570 | 0/0 | ok |
| A3.improper-to-mixed | 400/400 | 400/400 | 800/800 | 0/0 | ok |
| A3.mixed-to-improper | 400/400 | 400/400 | 716/716 | 0/0 | ok |
| A3.reciprocal | 400/400 | 400/400 | 556/556 | 0/0 | ok |
| A3.common-denom | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A3.compare | 400/400 | 400/400 | 0/0 | 0/0 | ok |
| A3.order | 0/400 | 0/0 | 0/0 | 0/0 | **fail** |
| A3.add-like | 400/400 | 400/400 | 576/576 | 0/0 | ok |
| A3.add-unlike | 400/400 | 400/400 | 551/551 | 0/0 | ok |
| A3.add-mixed | 400/400 | 400/400 | 766/766 | 0/0 | ok |
| A3.multiply | 400/400 | 400/400 | 636/636 | 0/0 | ok |
| A3.divide | 400/400 | 400/400 | 573/573 | 0/0 | ok |
| A3.of-amount | 400/400 | 400/400 | 156/156 | 119/119 | ok |
| A3.express-as-fraction | 400/400 | 400/400 | 631/631 | 0/0 | ok |
| A3.fp-add-mixed step 1 (A3.common-denom) | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A3.fp-add-mixed step 2 (A3.equivalent) | 400/400 | 400/400 | 0/0 | 0/0 | ok |
| A3.fp-add-mixed step 3 (A3.add-like) | 400/400 | 400/400 | 123/123 | 400/400 | ok |
| A3.fp-add-mixed step 4 (A3.add-mixed) | 155/155 | 155/155 | 310/310 | 0/0 | ok |
| A3.fp-add-mixed step 4 (A3.improper-to-mixed) | 245/245 | 245/245 | 490/490 | 0/0 | ok |
| A3.fp-add-mixed step 5 (A3.add-mixed) | 245/245 | 245/245 | 490/490 | 0/0 | ok |
| A3.fp-sub-mixed step 1 (A3.common-denom) | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A3.fp-sub-mixed step 2 (A3.equivalent) | 400/400 | 400/400 | 0/0 | 0/0 | ok |
| A3.fp-sub-mixed step 3 (A3.add-like) | 163/163 | 163/163 | 59/59 | 163/163 | ok |
| A3.fp-sub-mixed step 4 (A3.add-mixed) | 163/163 | 163/163 | 326/326 | 0/0 | ok |
| A3.fp-sub-mixed step 3 (A3.add-mixed) | 237/237 | 237/237 | 0/0 | 0/0 | ok |
| A3.fp-sub-mixed step 4 (A3.add-like) | 237/237 | 237/237 | 53/53 | 237/237 | ok |
| A3.fp-sub-mixed step 5 (A3.add-mixed) | 237/237 | 237/237 | 474/474 | 0/0 | ok |
| A3.fp-mult-div-mixed step 1 (A3.mixed-to-improper) | 400/400 | 0/0 | 0/0 | 0/0 | ok |
| A3.fp-mult-div-mixed step 2 (A3.divide) | 400/400 | 400/400 | 533/533 | 0/0 | ok |
| A3.fp-mult-div-mixed step 3 (A3.improper-to-mixed) | 251/251 | 251/251 | 502/502 | 0/0 | ok |
| A3.fp-of-amount-word step 1 (A3.of-amount) | 400/400 | 400/400 | 100/100 | 0/0 | ok |
| A3.fp-of-amount-word step 2 (A1.subtract) | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A3.fp-of-amount-word step 3 (A3.of-amount) | 400/400 | 400/400 | 100/100 | 0/0 | ok |
| A3.fp-of-amount-word step 4 (A1.subtract) | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A3.fp-of-amount-word step 5 (A3.of-amount) | 100/100 | 100/100 | 0/0 | 0/0 | ok |
| A3.fp-of-amount-word step 6 (A1.subtract) | 100/100 | 100/100 | 100/100 | 0/0 | ok |
| A4.place-value | 400/400 | 400/400 | 0/0 | 400/400 | ok |
| A4.order | 0/400 | 0/0 | 0/0 | 0/0 | **fail** |
| A4.frac-to-dec | 400/400 | 400/400 | 0/0 | 400/400 | ok |
| A4.frac-to-recurring | 172/400 | 400/400 | 800/800 | 0/0 | **fail** |
| A4.dec-to-frac | 400/400 | 400/400 | 800/800 | 0/0 | ok |
| A4.recurring-to-frac | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A4.add-sub | 400/400 | 400/400 | 0/0 | 400/400 | **fail** |
| A4.multiply | 400/400 | 400/400 | 0/0 | 400/400 | **fail** |
| A4.divide | 400/400 | 400/400 | 174/174 | 200/200 | ok |
| A4.round-dp | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A4.fp-pens step 1 (A4.divide) | 400/400 | 400/400 | 185/185 | 200/200 | ok |
| A4.fp-pens step 2 (A4.divide) | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A4.fp-pens step 3 (A4.multiply) | 400/400 | 400/400 | 0/0 | 400/400 | **fail** |
| A4.fp-pens step 4 (A4.add-sub) | 400/400 | 400/400 | 0/0 | 400/400 | **fail** |
| A5.convert | 400/400 | 400/400 | 200/200 | 300/300 | ok |
| A5.percent-of | 400/400 | 400/400 | 237/237 | 0/0 | **fail** |
| A5.as-percent | 400/400 | 400/400 | 178/178 | 0/0 | ok |
| A5.multiplier | 400/400 | 400/400 | 231/231 | 0/0 | **fail** |
| A5.percent-change | 400/400 | 400/400 | 16/16 | 0/0 | ok |
| A5.reverse | 400/400 | 400/400 | 173/173 | 0/0 | **fail** |
| A5.simple-interest | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A5.repeated-change | 400/400 | 400/400 | 273/273 | 0/0 | **fail** |
| A5.percent-error | 400/400 | 400/400 | 171/171 | 0/0 | ok |
| A5.fp-vat step 1 (A5.reverse) | 400/400 | 400/400 | 68/68 | 0/0 | **fail** |
| A5.fp-vat step 2 (A4.add-sub) | 400/400 | 400/400 | 0/0 | 400/400 | **fail** |
| A6.simplify-ratio | 400/400 | 800/800 | 400/400 | 0/0 | ok |
| A6.ratio-fraction | 400/400 | 400/400 | 501/501 | 0/0 | ok |
| A6.share | 181/400 | 181/181 | 181/181 | 0/0 | **fail** |
| A6.unit-rate | 400/400 | 400/400 | 289/289 | 0/0 | **fail** |
| A6.proportion | 400/400 | 400/400 | 114/114 | 269/269 | ok |
| A6.scale | 400/400 | 400/400 | 0/0 | 400/400 | ok |
| A6.direct-inverse | 400/400 | 400/400 | 0/0 | 0/0 | ok |
| A6.fp-concrete step 1 (A6.ratio-fraction) | 400/400 | 400/400 | 530/530 | 0/0 | ok |
| A6.fp-concrete step 2 (A3.of-amount) | 400/400 | 400/400 | 100/100 | 0/0 | ok |
| A7.number-line | 0/400 | 0/0 | 0/0 | 0/0 | **fail** |
| A7.add-sub | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A7.mult-div | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A7.abs | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A7.signed-fractions | 400/400 | 400/400 | 691/691 | 0/0 | ok |
| A7.fp-temperature step 1 (A7.mult-div) | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A7.fp-temperature step 2 (A7.add-sub) | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A7.fp-temperature step 3 (A7.add-sub) | 100/100 | 100/100 | 100/100 | 0/0 | ok |
| A8.powers | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A8.neg-base | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A8.index-laws | 400/400 | 400/400 | 0/0 | 0/0 | ok |
| A8.zero-neg-index | 400/400 | 400/400 | 524/524 | 0/0 | ok |
| A8.roots | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A8.surd-simplify | 400/400 | 400/400 | 0/0 | 0/0 | ok |
| A8.standard-form | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A8.standard-form-calc | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A8.sig-figs | 400/400 | 400/400 | 45/45 | 0/0 | ok |
| A8.estimate | 400/400 | 400/400 | 0/0 | 400/400 | **fail** |
| A8.bounds | 400/400 | 154/400 | 0/0 | 0/0 | **fail** |
| A8.tolerance | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A8.fp-cable-bound step 1 (A8.bounds) | 400/400 | 126/400 | 0/0 | 0/0 | **fail** |
| A8.fp-cable-bound step 2 (A8.bounds) | 400/400 | 2/400 | 0/0 | 0/0 | **fail** |
| A8.fp-cable-bound step 3 (A4.multiply) | 400/400 | 400/400 | 0/0 | 400/400 | ok |
| A8.fp-cable-bound step 4 (A8.sig-figs) | 400/400 | 400/400 | 32/32 | 0/0 | ok |
| A9.metric | 400/400 | 400/400 | 0/0 | 400/400 | ok |
| A9.area-units | 400/400 | 400/400 | 200/200 | 200/200 | ok |
| A9.volume-units | 400/400 | 400/400 | 200/200 | 200/200 | ok |
| A9.si-prefix | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A9.eng-notation | 400/400 | 800/800 | 0/0 | 381/381 | ok |
| A9.time | 400/400 | 400/400 | 172/172 | 0/0 | ok |
| A9.compound-measures | 400/400 | 400/400 | 0/0 | 0/0 | ok |
| A9.unit-analysis | 400/400 | 400/400 | 0/0 | 0/0 | ok |
| A9.fp-current-density step 1 (A9.area-units) | 400/400 | 400/400 | 200/200 | 200/200 | ok |
| A9.fp-current-density step 2 (A8.standard-form-calc) | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A10.bin-to-dec | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| A10.dec-to-bin | 0/400 | 400/400 | 0/0 | 0/400 | **fail** |
| A10.hex-dec | 200/400 | 200/200 | 200/200 | 0/0 | **fail** |
| A10.bin-hex | 0/400 | 0/0 | 0/0 | 0/0 | **fail** |
| A10.bin-add | 0/400 | 0/0 | 0/0 | 0/0 | **fail** |
| A10.fp-hex-add step 1 (A10.bin-hex) | 0/400 | 0/0 | 0/0 | 0/0 | **fail** |
| A10.fp-hex-add step 2 (A10.bin-add) | 0/400 | 0/0 | 0/0 | 0/0 | **fail** |
| A10.fp-hex-add step 3 (A10.bin-to-dec) | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| F56.product-rule | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| F56.factorial | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| F56.permutations | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| F56.combinations | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| F56.repeats | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| F56.fp-team step 1 (F56.combinations) | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| F56.fp-team step 2 (F56.combinations) | 400/400 | 400/400 | 400/400 | 0/0 | ok |
| F56.fp-team step 3 (F56.product-rule) | 400/400 | 400/400 | 400/400 | 0/0 | ok |

## Browser spot check (tests/integration/site-spot.cjs, 390 × 780, system Chrome)

| Sub-skill | Level | Answer type | Value (live problem) | Keypad clicks | Verdict |
|---|---|---|---|---|---|
| A10.hex-dec | 1 | integer | 14 | `[box1] 1 4` | ✓ Correct |
| A10.dec-to-bin | 1 | digits (object pattern) | 0010 (4 boxes in value) | `[box1] 0 0 1 0` | ✗ Not quite (R1-02) |
| A10.bin-hex | 2 | digits (string pattern) | 88 | no boxes shown | cannot answer (R1-01) |
| A4.frac-to-recurring | 1 | recurring | 0.(3) `["0","","3"]` | `[box1] 0 [box3] 3` | Check blocked, "Fill in every box first." (R1-03) |
| A6.unit-rate | 1 | decimal 2 dp (money) | 0.69 | `[box1] 0 . 6 9` | ✓ Correct |
| A6.share | 1 | list of 2 | 136, 119 | `[box1] 1 3 6 [box2] 1 1 9` | ✓ Correct |
| A5.simple-interest | 2 | decimal, money:true | 34.87 | `[box1] 3 4 . 8 7` | ✓ Correct |
| A8.standard-form | 1 | standard-form template | 6.3 × 10³ | `[box1] 6 [layer] . [layer] 3 [box2] 3` | ✓ Correct |
| A3.improper-to-mixed | 1 | mixed number | 3 2/3 | `[box1] 3 [box2] 2 [box3] 3` | ✓ Correct |
| A7.signed-fractions | 4 | signed mixed number | −5 5/6 | `[box1] 5 [box2] 5 [box3] 6 [box2] ±` | ✓ Correct |
| A3.compare | 1 | choice | < | `[opt <]` | ✓ Correct |
| A2.divisibility | 2 | multi choice | [3] | `[opt 3]` | ✓ Correct |
| A2.list-factors | 1 | unordered list | 1, 2, 4, 8, 16 | `[+add]×4 [box1] 1 … [box5] 1 6` | ✓ Correct |
| A3.order | 1 | ordered list, count shown | 1/6, 1/3, 5/6 | only 2 boxes | cannot answer (R1-04) |
| A1.long-div | 2 | boxes template | 43 r 2 | `[box1] 4 3 [box2] 2` | ✓ Correct |
| A9.eng-notation | 1 | prefix template | 914 k | `[box1] 9 1 4 [chip k]` | ✓ Correct |
| A8.surd-simplify | 1 | surd template | 3√3 | `[box1] 3 [box2] 3` | ✓ Correct |
| A4.round-dp | 2 | decimal dp asked | 24.67 | `[box1] 2 4 . 6 7` | ✓ Correct |

Screenshots: `tests/integration/shots/<sub>-L<level>-entered.png` and `-verdict.png` (plus `A10.bin-hex-L2-no-boxes.png`, `A4.frac-to-recurring-L1-check-blocked.png`, `A3.order-L1-error.png`). No page errors during the run.

## Known suspects from INTEGRATION-NOTES.md

| Suspect | Status |
|---|---|
| Digits template (generator one digit per box vs input one box) | Confirmed, worse than noted: R1-01 (string patterns show no boxes) + R1-02 (one-box value always wrong) |
| Empty middle box in recurring template | Confirmed: R1-03 (input blocks submit; checker side is fine) |
| Money trailing zeros | Confirmed and wider than A6.share: R1-06 |
| log/ln meaning | Confirmed mismatch: R1-07 (latent until a topic has log answers) |
