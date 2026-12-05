# Algebra release (B11–B22): integration fixes

Date: 2026-12-05. Work list: "Algebra release (B) integration items" in `INTEGRATION-NOTES.md`. Nothing committed. `oracle/` not touched.

## Contents

- [Results](#results)
- [Items](#items)
- [Contract and test changes](#contract-and-test-changes)
- [Left open](#left-open)

## Results

| Suite | Command | Result |
|---|---|---|
| Contract checks | `node tools/stress.mjs <T> --seeds=1000`, one command per topic, all 23 | ALL CONTRACT CHECKS PASS ×23, 0 FAIL lines (each 0–5 s) |
| SymPy oracle | `python3 oracle/run.py <T>`, one command per topic, all 23 | ORACLE AGREES ×23: 0 value, 0 form, 0 unclear, 0 error (slowest B21 266 s) |
| Round trip | `node tests/integration/roundtrip.mjs` (100 seeds, all 23 topics, 254 sub-skills / steps) | right 98 533 / 98 533; wrong rejected 112 087 / 112 087; form 57 101 / 57 101; equivalents 18 664 / 18 664. Output: `qa/algebra-roundtrip.txt` |
| Engine, input, figure | `node --test tests/engine/*.test.mjs tests/input/*.test.mjs tests/figure/*.test.mjs` | 65 / 65 |
| Checker | `node --test tests/check/` | 656 / 656 (22 new) |
| UI walk | `node tests/ui/walk-real.cjs` | ALL UI CHECKS PASS |
| Browser spot check | `node tests/integration/site-spot.cjs` | 25 / 25 Correct (7 new algebra checks) |
| Round 3 fix checks | `node qa/r3/fix-verify3.cjs` | ALL ROUND-3 FIX CHECKS PASS (24 checks) |
| Render, log/ln | `node tests/integration/render.mjs --seeds=10`, `logln.mjs` | ALL RENDER CHECKS PASS; log/ln as expected |
| Builder extras | `tests/gen/B11-B14-checks.mjs`, `B15-B18-roundtrip.mjs`, `B15-B18-variants.mjs`, `B19-B22.roundtrip.mjs`, `python3 -I tests/gen/B11-B14-oracle.py`, `B15-B18-sympy.py` | all pass (6 400 self-checks incl. 302 non-highest factors flagged; 22 682 variants; 0 disagreements) |

Before these fixes the round trip on B11–B22 alone (20 seeds) had 7 272 / 8 920 right answers accepted: every interval "cannot enter", every expression with a power typed into the exponent, "no solution" reversed letter by letter, and 95 form failures.

## Items

| # | Change | Files | Evidence |
|---|---|---|---|
| 1 | **Round-trip mirror.** (a) Interval widget: ( / [ toggles, lower and upper number boxes with a/b, −∞ and ∞, "+ ∪ another piece". (b) Expressions are parsed and typed the way the algebra pad works: a/b, ^, √, \|x\| and function keys open a slot and **→ leaves it**; letters use the xy layer; implicit products (3x, 2(x + 1)) need no ×. The key logic now lives in `tests/integration/keys.mjs`, shared with `site-spot.cjs`. (c) A worded answer ("no solution") is entered with its button and never reversed or bumped; its wrong variants are another word or a number. New wrong variants: interval end +1, bracket flipped, extra digit on a decimal end; expressions +1 and ×2. Equivalents: pieces in the other order, an end written "n.0". `--samples` prints one typed key sequence per sub-skill. `tests/gen/B15-B18-roundtrip.mjs` (an out-of-date copy of the mirror) now just runs the shared one for B15–B18. | `tests/integration/roundtrip.mjs`, `tests/integration/keys.mjs` (new), `tests/gen/B15-B18-roundtrip.mjs` | All 23 topics, 100 % right accepted, 0 wrong accepted (table above). Samples: `"x^3 + 16*x^2 + 85*x + 150"` ⇒ `x ^ 3 → + 1 6 x ^ 2 → + 8 5 x + 1 5 0`; `"sqrt(2*E/m)"` ⇒ `√ a/b 2 E → m → →`; `"(-inf, -2/3) U (3, inf)"` ⇒ `( −∞ , − a/b 2 → 3 → ) ∪ ( 3 , ∞ )` |
| 2 | **Minus on the bottom.** Topic Map §5: "Negative fractions are written −3/4; input accepts −3/4 or (−3)/4." So 3/−4 is **right value, wrong form** ("Put the minus sign at the front."), also where any equivalent fraction is accepted (`any`). The checker accepted it under `any`; now it doesn't. The input can only produce it from a nested number box, as `(3)/(-4)`, which reads the same. | `src/check/index.js`, `tests/check/numbers.test.js` | checker tests `[FA, '-1/2', '1/-2', 'right-value']` and `'(1)/(-2)'`; round trip "minus on bottom → not correct" passes for B12 (was 95 failures) |
| 3 | **Exact interval endpoints** are compared exactly, like template boxes: dp/sf apply only when stated; the 3-sf default only for endpoints that are not exact (surds). B22's `{sf: 12}` workaround removed from `mod-less` L4 and `fp-shaft`. | `src/check/index.js`, `src/gen/B22.js`, `data/specs/B22.md`, `tests/check/geometry.test.js` | (275.8, 280) vs (275.9, 280) → wrong; (1/3, 2) vs (0.333, 2) → wrong; (1234, ∞) vs (1230, ∞) wrong, correct with `sf: 3`; surd endpoints still pass at 3 sf. Round trip B22.fp-shaft: 220 / 220 wrong rejected incl. "extra digit on a decimal end"; oracle B22 agrees |
| 4 | **Factorise templates with letters.** For each bracket that is a factor (not a numerator, not under √, ^ or a function), the bracket's polynomial is built from the boxes: if the expected bracket has no common factor and the typed one has a whole number > 1 or a letter in every term → right-value "Take the highest common factor out of the bracket."; a non-whole coefficient → "Use whole numbers in the brackets." | `src/check/template.js` (`bracketFactorForm`), `src/check/expr.js` (`bracketCommonFactor`, `bracketFractional`), `tests/check/template.test.js`, `tests/gen/B11-B14-checks.mjs` | x(6x + 9) and 3(2x² + 3x) for 3x(2x + 3) → right-value; xy(6x + 15y), 3x(2xy + 5y²) → right-value; 6xy(x + 5y/2) → right-value; 2(x² − 8x + 7) stays correct. B11.common-factor self-check: 302 non-highest factors (a prime taken back into the bracket, or a letter) all right-value |
| 5 | **Natural order in B11/B12 values.** Terms come in the displayed order (highest power first in B11.collect), monomials alphabetical (`a^2*b`); B12.rearrange roots are `sqrt(P/R)`, `sqrt(A/pi)`, `sqrt(2*E/m)`, `sqrt(P*R)`, `sqrt(2*s/a)` instead of `√(P÷R)`. | `src/gen/B11.js` (`termsJs`, `monoJs`), `src/gen/B12.js` (REARR), `data/specs/B11.md`, `data/specs/B12.md` | stress B11, B12 pass; oracle B11 28 800 / 28 800, B12 28 800 / 28 800 agree (the oracle already had `sqrt(P/R)`); browser: `sqrt(2*s/a)` typed `√ a/b 2 s → a → →` → Correct |
| 6 | **Algebra boxes in boxes templates**: params `{alg: true}` gives every box the algebra keypad, so a pattern like "quotient _, remainder _" can hold a polynomial per box; the checker already compares letter boxes by value. **B16.long-division keeps its per-coefficient boxes**, for three reasons: (1) the oracle (`oracle/B16.py`) computes exactly those boxes and pattern, so switching would need an oracle rewrite, which this fixer may not do; (2) the skill's second listed mistake is "leaves no place for a missing power (0x²)": a box per power makes that mistake visible, a free polynomial box hides it; (3) the concrete pattern is the skill's own pattern with the quotient and remainder spelled out (`quotient _x² + _x + _, remainder _`), on the faster number pad. | `src/input/index.js` (templateWidget), `tests/integration/roundtrip.mjs`, `tests/check/template.test.js`, `CONTRACT.md` | 6 checker tests (quotient/remainder polynomials, in any order of terms; wrong quotient or remainder rejected) |
| 7 | **B14.rate flat lines.** The filter was `m.s > 0n`, but a zero Fraction has `s = 1n`, so gradient 0 passed (85 L2 items in 1 000). Now `m.compare(0) > 0` at L2, L3 and L4. | `src/gen/B14.js`, `tests/gen/B11-B14-checks.mjs` (new positive-gradient check) | 0 non-positive gradients in 1 000 seeds × 4 levels; stress and oracle B14 pass |
| 8 | **Variety** (distinct inputs per 1 000 seeds). B11.show-that (the work list's "B12.show-that"; the skill is in B11) L3 14 → 25 (nsq p any odd 1..19, twoN p 2..15), L4 14 → 38 (sqdiff a 2..12, b 0..10). B17.cubes L1 10 → 20, L2 10 → 20: the number term may come first (27 + x³, −27 + x³), same answer; a = 1 and one letter stay (Map: L3 brings a ≠ 1, L4 two letters). B21.frac-index L1 18 → 24 (roots up to 15, 6, 4, 3). B22.mod-eq L1 15 → 39 (c 1..30; 1 in 10 \|x\| = negative, "no solution"). | `src/gen/B11.js`, `B17.js`, `B21.js`, `B22.js`, their `data/specs/*.md` | stress output; oracle agrees for each topic |

**Browser spot checks (new).** Each typed with real keypad clicks at 390 × 780 and screenshotted (`tests/integration/shots/<id>-L<n>-entered.png`, `-verdict.png`); I looked at each:

| Check | Typed | Verdict |
|---|---|---|
| Expanded expression, B16.double-brackets L2 | `x ^ 2 → − 2 x − 3` | Correct; box shows x² − 2x − 3, exponent closed |
| Factorised expression, B17.fully L2 | `3 ( x + 2 ) ( x − 2 )` | Correct |
| Interval, B19.quad-ineq L1 | `[+ ∪ piece] [ ] ] −∞ , − 1 [ [ ] 5 , ∞` | Correct; two pieces with toggled brackets |
| Simultaneous equations point, B15.elimination L2 | `0`, `− 8` | Correct |
| Surd, B21.surd-mult L2 | `1 4`, `3`, `7` in `_ + _√_` | Correct (see layout note below) |
| Modulus inequality, B22.mod-greater L2 | `(−∞, 3] ∪ [15, ∞)` with brackets and a second piece | Correct |
| Formula with √, B12.rearrange L4 | `√ a/b 2 [xy] s → a → →` | Correct; √(2s/a) shown |

## Contract and test changes

- **CONTRACT.md §3.1:** fraction (minus on the bottom is right-value, also under `any`); interval (exact endpoints compared exactly); template (params `{alg: true}` for algebra boxes; factorise templates flag a bracket that keeps a common factor).
- **Checker tests:** 16 template tests (highest common factor with letters; algebra-box quotient/remainder), 5 interval tests, 1 fraction test changed and 1 added.
- **New:** `tests/integration/keys.mjs`. **Changed:** `roundtrip.mjs` (interval, →, words, variants, `--samples`), `site-spot.cjs` (7 algebra targets; intervals, points and expressions), `tests/gen/B11-B14-checks.mjs` (non-highest factor, positive gradient), `tests/gen/B15-B18-roundtrip.mjs` (wrapper).
- `INTEGRATION-NOTES.md`: algebra items marked done or partly done.

## Left open

- **B12.rearrange** still has 5–6 formulas per level. `oracle/B12.py` keeps a fixed table of formula ids, so any new formula is "unclear" until the oracle owner adds it. Candidates fitting the Map: L1 `P = IV` for V, `d = st` for t; L2 `y = mx + c` for c, `V = E − Ir` for E; L3 `C = 2πr` for r; L4 `E = ½CV²` for V, `T = 2π√(l/g)` for l.
- **B16.long-division** keeps per-coefficient boxes (item 6). If an algebra-box version is wanted, `oracle/B16.py long_division` must return `{boxes: [quotient, remainder]}` with the pattern `"quotient _, remainder _"` first.
- Not on the work list and unchanged: B17.dots / perfect-square (15–20), B16.special-products (12–24), B22.mod-less / mod-greater L1 (24).
- Boxes templates with algebra boxes compare letter boxes by value only (no "expand it" form check); fine for a quotient and remainder, but add a form flag if a later skill needs one.
- **Layout seen in the screenshots:** in `_ + _√_` (B21) the algebra boxes are wide, so the radicand box wraps to a second line at 390 px; it reads as "14 + 3 √" then "7" below. Narrower template boxes for kind expr would fix it. A point answer is echoed as "Your answer: 0, −8" without brackets.
- A sign convention for the outside factor of a factorise template (−3x(−2x − 3) for 3x(2x + 3)) is still accepted as correct; the Map doesn't rule on it.
