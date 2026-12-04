# Answer checker (`src/check/`)

Owner: checker agent. API: CONTRACT §4. Rulings: Topic Map §2 and §5; Build Plan §6.

```js
import { check, prepare, checkSync } from './src/check/index.js';
const r = await check(spec, answer.value, input);   // {verdict, note?, unreadable?, parts?}
```

- `verdict`: `correct` · `correct-note` · `right-value` · `wrong`. Only the first two count as right.
- `note`: one plain sentence (`"Right value. Now simplify it."`, `"Round to 2 dp next time."`).
- `unreadable: true`: the input can't be read ("Can't read this…" in `note`). **Don't count it as wrong**; show the note and let the learner fix it.
- `parts`: for `parts` answers, a verdict per part letter (`{a: {...}, b: {...}}`). Parts can be checked one at a time: pass only the letters answered so far.
- **Sync or async.** `check()` returns a plain object, except the first time an expression is checked (`expression`, `template kind=expr`, or a `boxes` template with a letter box such as "mirror line y = x"). Then it returns a Promise while `vendor/mathjs/mathjs.js` loads. `await check(...)` is always safe. Or call `await prepare(spec, value)` when the problem is shown, then `checkSync(...)`.

## Spec fields the checker reads

From `answerSpec` (merged with `answer.params`): the type and its settings, as `skills.json` has them. A few extra fields:

| Field | Meaning |
|---|---|
| `level` | Resolves `typeByLevel`, including nested ones inside `items` and `parts` (`core/spec.js` resolves only the top level). |
| `subskill` | Sub-skill ID. It switches on the "rounding is the skill" and "range is the skill" rulings (lists copied from `skills.json` `markingFlags`; also E48.*, E52.*, E55.*). Or pass `roundingIsSkill` / `rangeIsSkill` directly. |
| `alt` | Extra accepted values (`altStep` / `altFinal`: worked from rounded values as shown). |
| `dp`, `sf` | Concrete rounding. `dp: 'asked'` / `sf: 'asked'` is read from the expected value's digits if the params don't give a number. |
| `step` or `tol` | For `decimal(read)`: accept ± half of `step` (or ± `tol`). |
| `domain: 'positive'` | Expressions: sample only positive letters (physical formulas such as √(P/R) = √P/√R). |
| `pattern` | Templates: the **concrete** pattern (`shown`, `fit` and set patterns must come in `answer.params.pattern`). |
| `range` | Angles: `"(−180°, 180°]"`, `"[0, 2π)"`, or `principal`. |

## Rulings implemented (Topic Map §5)

- **Exact numbers.** All exact values are compared with fraction.js. Floats appear only for √, π, trig and logs, compared to 1 part in 10⁹ or after rounding.
- **Round half up** on exact decimals (1.005 → 1.01).
- **Extra decimal places** that round to the answer are `correct-note` ("Round to 2 dp next time."). Where rounding is the skill (A1.round-whole, A4.round-dp, A8.sig-figs, A8.estimate) they are `right-value` ("Right value. Give it to 2 dp."). An exact form (π/3, 7/3) where a rounded decimal was asked is also `correct-note`, except in `decimal` boxes.
- **Trailing zeros** are not required (6 for 6.00). They are required where rounding is the skill, and for `money` (then `right-value`).
- **Significant figures:** leading zeros don't count. Trailing zeros after the point do. A typed whole number counts all its digits.
- **Default accuracy** (no stated rounding, value not exact): 3 sf. Angles use 1 dp in degrees and 3 sf in radians. An exact whole-number angle with no stated rounding must be typed exactly.
- **Out-of-range angles:** an equivalent angle outside the stated range is `correct-note` ("Correct. Next time use the range (−180°, 180°]."). Where the range is the skill it is `wrong` with a note. Without a stated range, 395° is a different answer.
- **Bearings:** three figures. "45" for 045° is `right-value`.
- **Fractions:** an empty bottom means a whole number. "3/1" is `right-value`. −3/4 and (−3)/4 are accepted. 3/−4 is `right-value` under `simplest` and accepted under `any`. `fraction(any)` accepts mixed numbers. A decimal of the same value is `right-value` ("Give it as a fraction").
- **Mixed numbers:** either part may be empty. Improper, non-proper or unsimplified parts are `right-value` with the standard messages.
- **Number input:** commas and spaces inside numbers are ignored. − (U+2212), en dash and hyphen all count as minus.
- **j vs i:** both are accepted in complex answers. r∠θ, `{mod, arg}` and `r e^(jθ)` all read as polar. Rectangular typed where polar was asked (or the reverse) is `right-value`.
- **Lists:** ordered lists are compared position by position ("Right answers, wrong order." when only the order is off). Unordered lists are matched as sets, and a repeated item (a double root) counts once. The count is never revealed.
- **Special answers** (`special=`): matched as words (case, curly quotes and dashes ignored). The value is the special label itself.
- **Intervals:** compared as sets of reals (∪ pieces are merged, so (−1, 1] ∪ (1, 3) = (−1, 3)). [ next to ∞ is `right-value`. Endpoints may be fractions or surds.

## Expressions

**Value:** the answer and the input are evaluated at 8 sample points.
- **Exact mode** (fractions at non-integer rational points k/d, d ∈ {7, 11, 13, 17, 19}) is used when neither side has √, π, e, trig, logs or a non-whole power.
- **Float mode** (1 part in 10⁹) is used otherwise. It alternates all-positive points with every sign pattern, all-negative included.
- A point where the answer is undefined is redrawn (up to 20 draws).
- A point where only the input is undefined makes it `wrong`, so ln x + ln y ≠ ln(xy) unless `domain: 'positive'`.
- The seed is fixed, so a verdict never depends on luck.

**Form** (on the parsed tree):

| Form | Passes when | Otherwise |
|---|---|---|
| `expanded` | A sum of monomials (no brackets left), no like terms, no number arithmetic left (2·3x) | "Now expand the brackets." / "Now collect like terms." / "Now simplify it." |
| `factored` | A product of factors. Every bracket has integer coefficients, no common number, no common letter, and can't be factored further over the integers. No division at the top | "Now factorise it fully." |
| `simplified` | No number arithmetic left (2·3, 6/8, √8, 1/√2, 3x/6). No 1·x, x+0, x¹, x·x, (x²)³. No like terms. Expanded if the answer is an expanded polynomial. One fraction if the answer is one fraction. No common factor between top and bottom | "Now simplify it." / "Collect like terms." / "Expand and simplify." / "Write it as a single fraction." / "Cancel the common factor." |
| `any` | Value only | — |

**Irreducibility limits** (factored form). One letter: rational-root test, which is complete up to degree 3, plus biquadratics x⁴ + bx² + c treated as a quadratic in x². Two letters, homogeneous: the second letter is set to 1. Otherwise: only "linear in some letter with a shared factor" (xy + x + y + 1) is found. Quartics that split into two irreducible quadratics without that shape (x⁴ + 4) are not detected.

### Input normaliser (`normalise.js`)

The input is keypad text in human notation; generator values are math.js text. Both go through the same normaliser. The only difference is `log` (base 10 for the learner, ln for generator values).

1. **Letters.** Each letter is one case-sensitive variable: `2xy` → `2*x*y`. Capital `I` is a variable. `e` is Euler's number. Function names are read first (longest match): `sin cos tan sec csc cosec cot asin acos atan arcsin arccos arctan sqrt cbrt log log10 log2 ln exp abs`. So are `pi theta alpha beta omega lambda phi inf`. Greek letters θ φ ω α β λ μ τ Ω become names.
2. **Implicit ×** goes between a number, letter, constant or `)` and a following letter, constant, function or `(`: `x(x+1)`, `(x+1)(x−2)`, `2π r`, `2|x|`.
3. **A number right after a letter or `)`** (`x2`, `(x+1)2`) is unreadable: "put the number first". Two numbers in a row are unreadable. The exception is digit groups like `1 000`, which are read as one number.
4. **Symbols.** × · ∗ become *, ÷ becomes /, and − – — become -. `[ ]` and `{ }` act as brackets. `**` becomes `^`. Superscripts ² ³ ⁻¹ … become `^(…)`. ½ ⅓ ¼ ¾ … become `(1/2)` and so on.
5. **√ and ∛** take one item: `√x+1` = sqrt(x) + 1, `√(x+1)`, `2√3` = 2·sqrt(3).
6. **|…|** becomes `abs(…)`. A bar opens at the start, after an operator, `(` or a function, or when no bar is open. Otherwise it closes. An unclosed bar is unreadable.
7. **Functions without brackets** take the following run of implicitly multiplied items: `sin 2x` = sin(2x), `ln x^2` = ln(x²), `sin x cos x` = sin(x)·cos(x). With brackets they take the bracket: `sin(x)²` = (sin x)².
8. **Logs.** `log` is base 10. `ln` is natural. `log₂x`, `log_2(x)` and `log2(x)` are base 2 (math.js `log(x, 2)`).
9. **Negatives.** − at the start or after an operator or `(` is a negative sign, and −3² = −(3²) = −9 (math.js precedence).
10. **One `=` at the top level.** The right side is checked and the left side is returned as `lhs` (`R = V/I`, `y = 2x + 1`). More than one `=` is unreadable.
11. **Unreadable input.** Unclosed brackets, a stray `)`, an empty function, unknown characters, and `x2` are unreadable. They produce `{verdict: 'wrong', unreadable: true, note}`.

## Templates (`template.js`)

The value and the input are `{boxes: [...]}` (or a plain array), in pattern order.

| kind | Value | Form |
|---|---|---|
| `boxes` | Position by position. Numbers by value (default 3 sf, or `sf`), word boxes ({clockwise / anticlockwise}) by word, letter boxes as expressions (equations side by side, sides may swap). `unordered: "1,2"` lets those boxes swap. | Fractions in simplest form. `_ h _ min` with ≥ 60 min is `right-value`. |
| `expr` | The pattern is filled in and compared as an expression, so brackets may swap and signs may move between brackets. | The rules below. |
| `ratio` | Same proportion, same sign. | Whole numbers with no common factor. |
| `digits` | Digits read as one number in `base` (2 or 16; `shown` is inferred from the digits). Leading zeros and leading empty boxes are fine. A digit outside the base is wrong. | — |
| `recurring` | Boxes: whole part, non-repeating digits, repeating block. Compared by value. | Shortest non-repeating part and shortest block (from the exact fraction). |
| `prefix` | Boxes: number, prefix (T G M k – m µ/μ/u n p, plus h da d c). Number × 10^prefix is compared. `sf` applies. | Power a multiple of 3, then 1 ≤ number < 1 000. |
| `matrix` | Entry by entry, by position. | Fractions in simplest form. |

**Empty boxes in `expr` patterns.** An empty box means 1 when it is under √ ("no surd"), an exponent, a denominator, or a coefficient (before a letter, √, π or `(`). Anywhere else it means 0. A coefficient box holding only `−` means −1. The pattern's left side (`y =`, `f⁻¹(x) =`) is dropped. In a pattern, `log` means base 10. `u(t − _)` is the unit step.

**`expr` form rules.** Each rule is applied only where the expected boxes obey it, so a pattern that legitimately holds fractions is never forced to whole numbers.
- **Standard form.** `_ × 10^_` needs 1 ≤ |a| < 10.
- **Whole numbers** in the boxes.
- **Surds in simplest form.** No square factor and no √1.
- **Number over number.** No common factor between the numerator boxes and a single-box denominator (`_√_/_`, `(_/_)π`, `(_ + _√_)/_`), and the bottom is positive.
- **Factor brackets.** No common factor inside a bracket, and the first number in a bracket is positive.

## Files

- `index.js`: `check`, `checkSync`, `prepare`, `needsMath`, `deepResolve`, and the number, choice, list, angle, complex, interval, point, vector and parts checkers.
- `num.js`: number reading, exact rounding (`roundDp`, `roundSf`), and `compareNumber` (the shared number marking rule).
- `template.js`: template kinds. `expr.js`: expression equivalence and form checks. It is loaded lazily, with math.js.
- `normalise.js`: the input normaliser.
- `../../vendor/mathjs/mathjs.js`: the trimmed math.js 15.3 number-only build (parse, compile, evaluate, arithmetic, roots, trig, logs). It is 152 KB raw and **42.0 KB gzip**. Rebuild with `vendor/mathjs/build/build.mjs` (see the comment there).

## Tests

- `node --test tests/check/`: 611 tests. These are table cases for every type and ruling, plus a self-check of every resolved answerSpec in `skills.json` (667 of 673; the other 6 need a generator-supplied `pattern=shown`).
- `node tests/check/sympy/pairs.mjs && python3 -I tests/check/sympy/crosscheck.py`: 365 expression pairs (expanded, factored, simplified and any-form, including trig, logs, surds and domain cases) recomputed with SymPy.
