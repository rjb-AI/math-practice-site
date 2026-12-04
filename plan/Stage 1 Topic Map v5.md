# Math Practice Site — Stage 1 Topic Map, version 5.1 (Kindergarten to Grade 12)

**Stage 1** covers school math, from Kindergarten to Grade 12 (K–12). In UK terms that runs from primary school through GCSE (General Certificate of Secondary Education, the exams taken at 16) to A-level (Advanced level, the exams taken at 18). **Stage 2** is university math for electrical engineering (EE). **Stage 3** is applied EE.

Every **topic** gives you full problems. Every **sub-skill** under a topic is a drill you can practise on its own, with endless new problems made by code from a seed (a number that fixes the random choices, so the same seed always gives the same problem).

This is version 5.1: version 5 (review cycle 3, the last) plus the user's five decisions of 5 December 2026. What changed is in `cycles/CHANGELOG.md`; accepted and declined decisions are in `cycles/DECISIONS.md`. This map owns the content and the marking rulings; the **Generator Build Plan** owns the engine (see "Ownership rules" in DECISIONS.md). Each refers to the other by section.

**Data beside this map:** `check_topic_map.py` reads this file and `teaching/*.json` and writes `skills.json` (everything below as structured data, including parsed answer specs, mistakes, step specs and teaching text). `work/` holds the A3 dry run ([section 10](#10-totals-and-checks)). `families.json` and `check_batch_order.py` belong to the build plan.

---

## Contents

[1. How to read](#1-how-to-read-this-map) · [2. Answer types](#2-answer-types-and-answer-cells) · [3. Full problems, mistakes, teaching text](#3-full-problems-mistakes-and-teaching-text) · [4. Levels](#4-levels-1-to-4) · [5. Conventions and rulings](#5-conventions-and-marking-rulings) · [6. Prerequisites and study order](#6-prerequisites-level-gates-calculator-placement-and-study-order)

Topics: [A. Number](#a-number-and-arithmetic) (A1–A10; [A3 pilot](#a3-fractions--the-pilot-topic)) · [B. Algebra](#b-algebra) (B11–B22) · [C. Functions](#c-functions-and-precalculus) (C23–C36) · [D. Geometry](#d-geometry) (D37–D45) · [E. Trigonometry](#e-trigonometry-vectors-and-phasors) (E46–E55) · [F. Statistics](#f-statistics-and-probability) (F56–F60)

[7. Word problems](#7-word-problems) · [8. Figures](#8-figures-and-graphs) · [9. Left out](#9-left-out-of-stage-1) · [10. Totals and checks](#10-totals-and-checks) · [11. Ready to build](#11-ready-to-build)

---

## 1. How to read this map

**IDs.** Every topic has an ID made of its strand letter and a topic number, like **A3**. Topic numbers run 1 to 60 across the whole of Stage 1, so the first algebra topic is **B11**, not B1. Every sub-skill has an ID made of the topic ID, a dot and a short hyphenated name, like **A3.simplify**. Every full problem has an ID with the reserved prefix `fp-`, like **A3.fp-add-mixed**. IDs are permanent: saved progress, problem IDs (for example `A3.fp-add-mixed@v1.L3.12345`), the skill map and Stage 2/3 links all use them. The on-screen name can change; the ID cannot. **One skill, one ID.** If two topics need the same skill, it lives in one place and the other points to it ("uses B11.common-factor"). Where a skill reappears as a step in another topic's context, its mistakes **route** to the home sub-skill (written "→ A2.lcm" after the mistake).

**Tables.** Each topic has one table: **ID**, **Sub-skill** (what you practise), **Answer** (an answer cell, [section 2](#2-answer-types-and-answer-cells)), **Common mistakes** (1 to 3, [3.2](#32-common-mistakes-and-fingerprints)) and **Notes** (markers, links and gates). Under it: a **Levels** line (how this topic's levels differ, on top of [section 4](#4-levels-1-to-4)) and a **Full problem** line (its ID, an example, the chain of steps written `→ sub-skill (value)`, and the checked answer).

**Markers in the Notes column.** **[shared]** comes back in Stage 2 or 3 and is reused by its ID ("→ Laplace" says where; on a topic heading it covers every sub-skill). **[EE]** has an electrical engineering flavour or uses an EE formula. **uses X** relies on sub-skill X from another topic. **gate: L4+ needs A7** keeps Level 4 and above locked until topic A7 is learned; **gate: needs A9** locks the whole sub-skill. Gates are how a sub-skill uses a topic outside its topic's prerequisite list ([section 6](#6-prerequisites-level-gates-calculator-placement-and-study-order)).

**Terms.** UK terms come first, with the US term in brackets the first time, for example "gradient (US: slope)". The list is in [Conventions](#5-conventions-and-marking-rulings). In tables, modulus bars are written ∣x∣ so that the tables stay machine-readable.

---

## 2. Answer types and answer cells

Each type has its own keypad (the build plan designs it). The checker tests two things: **is the value right**, and **is it in the form asked for**. So "Simplify 6/8" does not accept 6/8, even though it equals 3/4.

| Answer type | What you enter | Settings it allows in a cell | Example cell |
|---|---|---|---|
| **integer** | A whole number | — | `integer` |
| **decimal** | A number with a decimal point; the unit is printed beside the box | Exactly one of `dp=N`, `sf=N`, `exact`, `dp=asked`, `sf=asked` (stated in the question), `read` (a graph reading, [section 5](#5-conventions-and-marking-rulings)). Optional `unit="…"` or `unit=shown`, `money`, `normal` (the normal-distribution ruling) | `decimal(sf=3, unit="Ω")` |
| **fraction** | Top and bottom. **An empty bottom means a whole number** | `simplest` or `any` (any equivalent; mixed numbers also accepted); `special=` | `fraction(simplest)` |
| **mixed-number** | Whole part, then a proper fraction in simplest form. **Either part may be left empty** (¾ has no whole part; 4 has no fraction part) | — | `mixed-number` |
| **expression** | Algebra on a math keypad | `simplified`, `expanded`, `factored` or `any` | `expression(expanded)` |
| **template** | Numbers in boxes inside a fixed pattern | `kind=` (table below); `pattern="…"`, `pattern=shown` (the question's own equation holds the boxes), `pattern={"…" / "…"}` (the generator picks one), `pattern=digits(N or fit)` or `pattern=matrix(R×C, fit or row)`; `base=`, `unordered="i,j"`, `special=`, `sf=N` | `template(kind=expr, pattern="(x + _)(x + _)")` |
| **point** | (x, y) | `sf=N` | `point` |
| **angle** | A number with a unit | `deg` or `rad`; `dp=N` or `sf=N`; `range="…"` or `range=principal`; `bearing` (three figures, 000°–359°) | `angle(deg, dp=1)` |
| **complex** | a + bj, or r∠θ | `rect` or `polar`; `sf=N`; for polar, `deg` or `rad`; `exact` (parts as simplest fractions) | `complex(polar, sf=3, deg)` |
| **interval** | Interval notation with ( ) [ ] ∞ ∪ | — | `interval` |
| **choice** | Tap one option, or several | `single` or `multi`; `options={… / …}` | `choice(single, options={yes / no})` |
| **list** | Several answers | `ordered` or `unordered`; `items=<shape>`; `count=shown` (only when the question shows how many); `labels={… / …}` (only with `count=shown`); `special=` | `list(unordered, items=point)` |
| **graph-input** | Place handles on a grid | `place="…"`; `match=` (what is marked, [8.2](#82-answering-on-the-figure)); `fallback=<shape>` (the typed answer) | `graph-input(place="vertex + one point", match=parabola, fallback=…)` |
| **vector** | Components in boxes | `sf=N`; `dims=3` for 3D | `vector(sf=3)` |

Every type also takes `label="…"`, text beside the box that means nothing to the checker. **Answer-cell grammar.** Every Answer cell is exactly one `shape`:

```
shape    = single | parts | bylevel
single   = TYPE [ "(" setting { ", " setting } ")" ]
setting  = WORD | KEY "=" value
value    = WORD | NUMBER | QUOTED | "{" item { " / " item } "}" | shape
parts    = "parts[" part " ; " part { " ; " part } "]"        2 to 4 parts, lettered (a), (b), (c), (d) in order
part     = "(" LETTER ") " [ LABEL ": " ] shape
bylevel  = "typeByLevel[" lvl " ; " lvl { " ; " lvl } "]"
lvl      = "L" DIGIT [ "–" DIGIT ] " " shape                  the ranges cover Levels 1–4, each exactly once
```

TYPE is one of the 14 types, and each takes only the settings in the table. `parts` and `typeByLevel` may nest inside each other and inside `items=` and `fallback=`. `check_topic_map.py` parses every cell with this grammar and writes the result into `skills.json` as `answerSpec`; the build plan's contract implements the same grammar.

**Rules for shapes**

- The learner never chooses the form; the question says which form it wants. There is no "or" between types.
- **Parts** are answered in order. A part appears only after the part before it has its final verdict, and then carries on from the correct value (so part (b) of D45.describe can't give (a) away). A two-option choice always comes after a numeric part, so it can't be guessed.
- **Lists don't give the count away**, unless the question already shows it (`count=shown`: "the three currents", "Q1, median, Q3"). Where blanks sit inside an equation the question shows, use a template, not a list. A repeated item (a double root) is entered once.
- **Special answers** are buttons, allowed only where a cell names them in `special={…}`: no solution, all real numbers, undefined (tan 90°), doesn't exist (a sum to infinity with ∣r∣ ≥ 1), none (no outliers). They can be the correct answer.
- **Default accuracy.** A number in a point, angle, complex, vector, interval or template box that isn't exact and has no stated rounding uses the Conventions' defaults: angles 1 dp in degrees or 3 sf in radians, anything else 3 sf. A `decimal` always states its rounding.

**How template boxes are compared** (`kind=`). In a pattern, `_` is a box and `…` means the generator extends the pattern as the problem needs, shown in full on screen; every quoted pattern has at least one box (script). `digits(N)` is N one-digit boxes and `digits(fit)` as many as the largest answer for the question's input size needs (leading zeros allowed); `matrix(fit)` is the result's size and `matrix(row)` one row. With `shown`, a set or `fit`, the generator emits the concrete pattern it shows.

| kind | Right value when | Form rule (otherwise "right value, wrong form") | Used for, for example |
|---|---|---|---|
| `expr` | The filled-in pattern equals the expected expression. Any equal arrangement passes (brackets swapped, a sign moved between brackets) | Whole numbers; no common factor left in a bracket; leading coefficient positive; surds simplest; standard form 1 ≤ a < 10. An empty √ box means "no surd" | Factorised forms, lines, surds, standard form, partial fractions, multiples of π |
| `boxes` | Each box equals the expected box **at its position**: numbers by value, an expression box as an expression, a choice box by its option. Boxes never swap, except those named in `unordered="i,j"` | Each number in simplest form; minutes < 60 | Remainders, h and min, bounds, matrix size, Σ, sine-wave boxes |
| `ratio` | The boxes are in the same proportion (4 : 6 for 2 : 3) | Whole numbers with no common factor | A6.simplify-ratio |
| `digits` | Each box holds one digit of `base=` 2 or 16 (`base=shown` when the question names it); the digits read as one number. Leading zeros allowed | — | A10 |
| `recurring` | The recurring decimal has the expected value | Shortest non-repeating part and shortest repeating block | A4.frac-to-recurring |
| `prefix` | Number × the chosen SI prefix equals the expected value | 1 ≤ number < 1 000 | A9.eng-notation |
| `matrix` | Entry by entry at its position | Fractions in simplest form | C35 |

---

## 3. Full problems, mistakes and teaching text

### 3.1 Full problems

A full problem is a chain of steps, each with its own box tagged with the sub-skill it uses. **Step by step** is the default; **final answer only** is a mode. How each mode is marked is set by the marking rulings in [section 5](#5-conventions-and-marking-rulings) (carry-on and values as shown in step mode, fingerprints in final-answer mode). Steps follow one standard method, shown in the worked solution; final-answer mode accepts any correct method. Full problems call shared solver functions and never copy logic from drill generators.

Every topic has at least one full problem with an ID; the spec stage may add more, each with a new `fp-` ID added here first. The example under each topic was recomputed with SymPy (a Python library for exact algebra) and its answer is printed.

**Steps.** Steps are written as a chain, `→ sub-skill (value)`, or as a step table (Step, Box, Correct answer, Sub-skill tag, Spec), as A3's are. **A step's answer cell is its sub-skill's cell at the problem's level**, unless the Spec column gives one in the [section 2](#2-answer-types-and-answer-cells) grammar (a two-box template; `fraction(any)` for a sum that a later step simplifies). A step marked "(skipped when …)" drops out of seeds where it does nothing, and the next step takes its input as it is. The script stores each step as `{subskill, box, value, answerSpec, specFrom, skipWhen}`, and each problem's `question` and `answer`. The spec stage writes step tables for every full problem whose steps need a box other than the plain sub-skill cell. Full-problem levels are in [section 4](#4-levels-1-to-4).

**Review bundles (user decision, v5.1).** Besides each topic's full problems, the spec stage writes **review bundles**: multi-step problems, with `fp-` IDs and `review: true`, built so that **every sub-skill appears as a step in at least one full problem or review bundle**. The idea is to "grease the groove": one problem exercises several skills, so review time goes further. Today 148 of 434 sub-skills appear as a step; the rest need bundles (about 50 to 100, estimated). Bundles follow the step rules above and may join sub-skills from one topic and its prerequisites. A step counts as its sub-skill's review only under the build plan's strict credit rule (right first try, in step-by-step mode, at or above the review level). `check_topic_map.py` reports coverage as a number now; once a strand's bundles are written, coverage below 100% for that strand fails the check.

### 3.2 Common mistakes and fingerprints

1. **A mistake is a rule, not a category.** Each one turns the right method into exactly one wrong answer that the generator can compute, ideally with an example: "moves +6 across without changing its sign: 2x + 6 = 14 → 2x = 20 → x = 10". The script flags vague entries ("sign error", "arithmetic error", "neighbouring", "wrong number of", "wrong total", an example with two answers).
2. **Value mistakes and form mistakes.** A value mistake must change the value and be typeable in the answer shape. A mistake that gives the right value in the wrong form ends with **(form)**; the form check catches it with its own message, and it is never a fingerprint.
3. **Levels and scope.** A mistake may be tagged with the levels where it can happen: `[L3+]`, `[L4]`, `[L1–3]`, `[L1, L3–4]`. Untagged means every level. A mistake whose rule doesn't apply to a seed (a carry mistake when nothing carries; "in an addition" on a subtraction) is not computed for it.
4. **Cell format.** Mistakes are separated by `; ` and each is written `[(a)] text [(form)] [levels] [→ ID]`. A leading `(a)` ties the mistake to that part of a `parts` answer, whose value is then its `{right}`. The script stores each as `{text, kind, levels, routeTo, part}`.
5. **Fingerprints** (final-answer mode). The final answers each mistake would produce are pre-computed by running the solver chain with that one mistake switched on, and matched **by value**. A fingerprint may also name a **whole-problem misconception** sub-skill that is not one of the steps (A3.add-unlike for "added the tops and the bottoms"); the topic's full-problem line says so.
6. **Collisions** are settled by one ruling in [section 5](#5-conventions-and-marking-rulings). **Routing.** "→ X" after a mistake sends it to sub-skill X instead of the sub-skill it appears in. The target must obey the prerequisite rule in [section 6](#6-prerequisites-level-gates-calculator-placement-and-study-order).

### 3.3 Teaching text

Every sub-skill has the short, static fields below. No artificial intelligence (AI) runs on the site; this text is written once, reviewed, and shipped. It lives in `teaching/<topic>.json`, which this map owns; `check_topic_map.py` validates it and merges it into `skills.json`. A field may vary by level, written like `typeByLevel` (`{"1-2": …, "3-4": …}`).

| Field | When it is shown | Length and format |
|---|---|---|
| **Inputs** | Never: the named, typed values a seed draws | Types `int`, `fraction` ("3/4", "-3/4"), `mixed` ("2 3/4"), `text`, `quantity` ("15 min"), `bool`, `op` ("+", "-", "*", "/"); "X or Y"; "list of X" |
| **Question stem** | Every problem | One line with slots, using the command words in [section 5](#5-conventions-and-marking-rulings) |
| **Method card** | Before the first problem, and behind a "How?" button | 1 to 3 numbered steps, at most 40 words in total. Plain words. Uses only symbols the questions use |
| **Solution** | After the second wrong try, and as the worked example | 2 to 5 lines shown, one step per line, filled from the seed. A line starting `?` is shown only when its slots are all non-empty (a step that does nothing is left out). The last line holds the answer in **bold** |
| **Worked example** | Before the first problem, and on request | One Level 1 or 2 seed, stored as its level and `inputs` only; its lines are the solution filled from them, so they can't disagree with the generator |
| **Mistake message** | When a wrong answer matches that mistake | One per mistake, in cell order, in two tiers of at most 25 words. **Nudge** (first wrong try): what went wrong, the right rule and the first step with this problem's numbers, never the answer. **Answer** (second wrong try, above the solution): the rule again, ending with the answer |
| **Combined message** | When two or more mistakes give the same wrong answer | Optional, for a named set (`"mistakes": [1, 2]`, counted from 1 in cell order), in the same two tiers. Without one, the first listed mistake's message is shown |

**Slots and filled text.** Slots are `{right}` (the correct answer), `{wrong}` (the learner's answer) and the slots the sub-skill declares; `answerSlots` names declared slots that show the answer. A nudge never uses `{right}` or an answer slot; an answer tier always does. A message uses slots or starts its fixed example with "For example". Filled text is plain text: fractions a/b, mixed numbers "2 3/4", the minus sign −, × and ÷, a negative after an operator in brackets (3 × (−2/5)), a template answer as its filled pattern, a choice as its option. **No filled text may read "X = X"**: a slot that lists conversions lists only those that change (1/4 = 3/12, never 1/12 = 1/12), and a step that changes nothing goes on a `?` line. A form mistake's own message, where written, replaces the standard form message. Each topic also has one **"Where this is used"** line (at most 20 words), from its [shared] and [EE] notes; topics with neither have none.

**Standard form messages** (used everywhere, so a right value never feels like a wrong answer): "Right value. Now simplify it." · "Right value. Give it as a mixed number." · "Right value. Write the fraction part as a proper fraction." · "Right value. Give it to 2 dp." (any stated rounding) · "Right value. Use the range (−180°, 180°]." (any stated range) · "Right value. Write it as a × 10ⁿ with 1 ≤ a < 10." · "Right value. Use a power that is a multiple of 3."

**Who writes it.** All of A3's teaching text is written (`teaching/A3.json`, `"scope": "full"`). For every other topic the spec writer drafts these fields per sub-skill and the "Where this is used" line, the spec reviewer checks them, and they are added as `teaching/<topic>.json`. A file with `"scope": "probe"` covers only the sub-skills it lists (the pilot's contract probe); its text is a draft, re-reviewed in its topic's batch, and nothing is published from it. The script fails a file with a missing message or tier, an undeclared slot, an answer in a nudge, a solution without a bold answer line, an input type outside the list, or a field over its limit. Filled text is checked by running the generator: the A3 dry run in [section 10](#10-totals-and-checks) is the model.

---

## 4. Levels 1 to 4

General meanings. Each topic's **Levels** line adds detail.

| Level | Name | Numbers | Steps and cases | Context |
|---|---|---|---|---|
| **1** | Warm-up | Small whole numbers, friendly values, no negatives unless the topic is about negatives | One step, standard case | Bare question. Figures to scale |
| **2** | Standard | Textbook sizes. Negatives and fractions where natural | One or two steps, common variations | Bare question or simple figure |
| **3** | Stretch | Awkward values: larger numbers, decimals, surds (roots like √2), negatives everywhere | Multi-step. Special cases (zero, repeated roots, quadrants II–IV). Reverse questions | May include a figure or a one-line context |
| **4** | Exam | Any | Mixes in earlier skills, extra information, several steps | GCSE Higher / A-level style: figure, one-line context or story |

**Context or story.** A **one-line context** is a single sentence of setting that a sub-skill's own generator writes ("A shaft must be less than 0.05 mm from 25 mm"). A **story** is a multi-sentence word problem from a story template; only the 27 topics in [section 7](#7-word-problems) have them. Levels lines say "context" or "story" to make clear which is meant.

**Per-sub-skill level tables.** A3 has a level table for each sub-skill, with number ranges. For every other topic, the spec stage writes one in the same form, with 2 to 4 measurable features per level. The spec reviewer signs it off against this section before building starts, checking that **the sub-skill's core case appears by Level 2**: Level 3 adds awkward numbers and special cases, never the everyday case (A3 borrows, and multiplies mixed numbers, at Level 2). A level may use a skill from a topic outside the prerequisite list only through a gate ([section 6](#6-prerequisites-level-gates-calculator-placement-and-study-order)).

**Full-problem levels.** At Level n each step uses a case from its sub-skill's Levels 1 to n (never above n, and never a gated level that is still locked). The problem's own Levels row says what else changes and may narrow a step (whole answers only). Level 2 uses the worked example's number sizes; Level 4 adds a context or story where the topic has them. A full-problem level is gated if any of its steps is gated at that level. A3's four rows are written ([A3](#a3-fractions--the-pilot-topic)); the spec stage writes the rest in the same form, and the reviewer checks each row against its steps' level tables.

---

## 5. Conventions and marking rulings

These rules apply everywhere unless a sub-skill says otherwise. Generators, the checker and the independent answer-checker ("oracle") all follow them. Where the build plan needs a setting for one of these (for example a tolerance), it takes it from here.

**Marking rulings** (one ruling each; nothing else overrides them)

| Ruling | Detail |
|---|---|
| **Verdicts** | The checker returns one of five verdicts: **correct**; **correct with a note**; **right value, wrong form**; **matches a mistake** (names it); **wrong**. Only "correct" and "correct with a note" count as right |
| **Extra decimal places** | An answer with more digits than asked, which rounds to the right value, is **correct with a note** ("round to 2 dp next time"). **Exception:** where rounding is the skill (A1.round-whole, A4.round-dp, A8.sig-figs, A8.estimate), it is **right value, wrong form** |
| **Trailing zeros** | Not required ("6" is accepted for 6.00), except where rounding is the skill (as above) and for money in word problems and money contexts (£6.00 then needs both digits) |
| **Step mode: carry on** | In step-by-step mode, a wrong step shows the correct value for that step, and later steps are worked from the **correct** value. There is no follow-through marking against your own wrong value |
| **Step mode: value as shown** | A step is also **correct** if it equals the standard method worked from the previous step's value **as shown** on screen (rounded). Generators give this as `altStep` for each step that follows a rounded one. D38.fp-wire: 0.575 Ω from the exact area, and 0.573 Ω from the 1.50 mm² shown |
| **Final-answer mode: rounded intermediates** | A final answer is also **correct** if it equals the result of the standard method with each intermediate rounded as the worked solution shows it. No other tolerance is added (no "±1 in the last digit") |
| **Out-of-range angles** | An angle equal to the right one but outside the stated range (306.9° for −53.1°) is **correct with a note** ("use the range (−180°, 180°]"). **Exception:** where the range is the skill (all of E48, E52 and E55, and E46.bearings), it is **wrong**. In trig equations an angle outside the range is a different solution, so it is wrong |
| **Whole numbers in fraction and mixed-number boxes** | When a fraction answer's value is a whole number, the whole number is the simplest form (48/16 = 3, entered with the bottom left empty); "3/1" is right value, wrong form. A mixed-number answer leaves its fraction part empty when it is whole (4) and its whole part empty when it is less than 1 (¾) |
| **Mistake collisions** | A mistake applies only at the levels its tag names and only where its rule applies to the seed ([3.2](#32-common-mistakes-and-fingerprints)). If its wrong answer equals the **correct** answer, it is **dropped for that seed**. If two or more mistakes give the **same wrong answer**, none is dropped: the learner sees the combined message written for that set, or else the first listed mistake's message, and the fix-up goes to the first listed mistake's route. The generator **never redraws to keep a fingerprint**: a seed with no mistake left is still a good problem, and a wrong answer to it gets the method card as its nudge. Specs choose number ranges so the mistakes survive in most seeds (A3.compare sets traps); the build plan's tests report the drop rate per level, over the mistakes that apply |
| **Reading from a graph** | Values read from a figure are designed to land on a labelled grid line where possible. The checker accepts ± half the smallest grid division, and the question says so ("read to the nearest 0.5"). A gradient from a drawn chord or tangent is not a reading: the line passes through two labelled grid points, so the gradient is exact |
| **Normal distribution** | Generators choose values so that z = (x − μ)/σ is exact to 2 dp, so tables and calculators agree. Probabilities are given to 4 dp; an answer within ±0.0001 is accepted, to allow for 4-dp table values being subtracted. Inverse-normal questions use a probability that a 2-dp z produces, and the answer is x to 3 sf |
| **Calculator policy** | Each topic is **no-calc**, **calc**, or **calc from L3**, with named exceptions that may start at a level (`A8.bounds L3+`) ([section 6](#6-prerequisites-level-gates-calculator-placement-and-study-order)). On calc drills the site's own calculator is shown (degrees/radians switch; for F60 also normal, inverse-normal and binomial functions). The build plan builds it. "Calculator in the wrong angle mode" stays a valid mistake on calc drills |
| **Approximations** | In C32.approx the accuracy asked is at least 10 times coarser than the truncation error, so the expansion and the true value round the same way |

**Rounding and accuracy**

| Rule | Detail |
|---|---|
| Rounding method | **Round half up**: a 5 rounds away from zero (2.5 → 3, 2.45 → 2.5 to 1 dp, −2.5 → −3). One shared rounding function works on exact decimals, not computer floating point (which turns 1.005 into 1.00499…) |
| Accuracy is stated in the question | Every rounded answer says how ("to 2 dp", "to 3 sf") |
| Keep full accuracy in the middle | Steps show rounded values; the expected next step is worked from the exact value (the value worked from the shown one is also accepted: step-mode ruling) |
| Exact answers | "Exact" means a fraction, surd or multiple of π, never a decimal. "In terms of π" uses a template like _π |
| Money | Rounding follows the currency in the question: £ (the default) 2 dp; KD (Kuwaiti dinar, in some word problems) 3 dp |
| Standard form | a × 10ⁿ with 1 ≤ a < 10 |
| Engineering notation | a × 10ⁿ with n a multiple of 3 and 1 ≤ a < 1000, usually with a prefix: 4.7 kΩ, 220 nF |
| Significant figures | Leading zeros don't count (0.00450 has 3 sf); trailing zeros after the point do |

**Numbers and algebra**

| Rule | Detail |
|---|---|
| Fractions | Negative fractions are written −3/4; input accepts −3/4 or (−3)/4. An empty bottom means a whole number. Improper fractions are accepted unless a mixed number is asked for |
| Simplest form | Fraction: no common factor. Surd: no square factor under the root, no root on the bottom. Algebraic fraction: no common factor top and bottom |
| Factored form | A product of factors with integer coefficients that can't be factored further over the integers, common number taken out first |
| Recurring decimals | A dot or bar over the repeating digits: 0.3̇ = 0.333… |
| Order of operations | **BIDMAS** (UK) = Brackets, Indices (powers), Division and Multiplication (left to right), Addition and Subtraction (left to right). US: PEMDAS. −3² means −(3²) = −9 |
| log and ln | **log** means base 10, **ln** means base e. Other bases are written log₂ and so on |
| Percentage change | Divided by the **original** value |
| Percentage error | (measured − reference) ÷ reference × 100, as a positive size unless the sign is asked for |
| Tolerance band | 4.7 kΩ ± 5% has minimum 4.465 kΩ and maximum 4.935 kΩ. Not the same as percentage error |

**Angles, trig and complex numbers**

| Rule | Detail |
|---|---|
| Default unit | Degrees in geometry and right-angled trig. Radians whenever ω (angular frequency) or ωt appears. The question always says which |
| Angle accuracy | Degrees to 1 dp unless stated. Radians to 3 sf, or exact as a multiple of π |
| Principal ranges of inverse trig | arcsin [−90°, 90°], arccos [0°, 180°], arctan (−90°, 90°). Radians: [−π/2, π/2], [0, π], (−π/2, π/2) |
| Argument of a complex number, direction of a vector | (−180°, 180°] (radians (−π, π]), found with quadrant care ("atan2"), not arctan(y/x) alone |
| Trig equation ranges | Stated in each question, usually [0°, 360°) or [0, 2π) |
| Bearings | Three figures, clockwise from north, 000° to 359°. Back bearing = bearing ± 180° |
| Imaginary unit | **j** in EE contexts (i is current), **i** in pure math. Input accepts either; the display choice is a setting (build plan). Letters are case-sensitive, so capital I (current, as in B12.rearrange) is a variable |
| Unit vectors | **i, j, k**, in bold to tell j (unit vector) from j (imaginary unit) |
| Polar form | r∠θ, θ in degrees unless stated. Euler form re^{jθ} uses radians |
| Sine wave phase | In v(t) = Vₘ sin(ωt + φ), a positive φ **leads**. The time shift is −φ/ω (graph moves left). φ is in radians when used with ω in rad/s |
| RMS (root mean square) | Vrms = Vₘ/√2, for sine waves only |
| Power triangle | Real power P (W, watts), reactive power Q (var, volt-amperes reactive), apparent power S (VA, volt-amperes). S² = P² + Q². Power factor pf = cos φ = P/S. Q is positive for inductive (lagging) loads |
| Decibels (dB) | Power ratio 10 log(P₂/P₁). Voltage or current ratio 20 log(V₂/V₁), equal to the power ratio in dB only across equal impedances |

**Statistics and probability**

| Rule | Detail |
|---|---|
| Standard deviation | **Population** σ (divide by n) by default. **Sample** s (divide by n − 1) only when the question says "sample" |
| Variance | The square of the matching standard deviation |
| Median | Middle of the sorted data; for an even count, the mean of the middle two |
| Quartiles (raw data) | **Median of halves, leaving the median out** when n is odd. At Levels 1–2, n = 7, 11, 15 … (n = 4k + 3), where this and the (n + 1)/4 method agree |
| Quartiles (grouped data) | Read from the cumulative frequency graph at n/4, n/2 and 3n/4 |
| Outliers | Below Q1 − 1.5 × IQR or above Q3 + 1.5 × IQR (IQR = interquartile range = Q3 − Q1) |
| Mode | Data has exactly one mode, unless the question is "which values are modes?" or offers "no mode" |
| Probability answers | Fraction (any equivalent) when exact. Decimal to 4 dp for binomial and normal |

**Units, terms and command words**

| Rule | Detail |
|---|---|
| Units | SI units (the International System of Units). The unit is printed beside the box; you type only the number |
| Number input | Commas and spaces inside numbers are ignored. − (minus) and - (hyphen) are both accepted |
| Command words | **Work out** / **Calculate**: find a value (calc rules apply). **Find**: same, often in algebra. **Show that**: fill in the given steps. **Give your answer to …**: sets the rounding. **Exact**: no decimals. Nothing else is used |
| UK terms first, US in brackets | gradient (slope); y = mx + c (y = mx + b); highest common factor, HCF (greatest common factor); lowest common multiple, LCM (least common multiple); brackets (parentheses); indices (exponents); standard form (scientific notation); surd (radical); factorise (factor); simultaneous equations (systems of equations); trapezium (trapezoid); cuboid (rectangular prism); enlargement (dilation); modulus (absolute value) |

---

## 6. Prerequisites, level gates, calculator, placement and study order

**Prerequisite rule** (checked by a script, [section 10](#10-totals-and-checks)):

1. The topic graph below has no loops, and every topic it names exists.
2. Every sub-skill ID a row refers to (in "uses", in a routed mistake "→ X", or in a full problem's chain) belongs to the same topic, to a topic reachable through "Depends on", or to a topic named in that row's **gate**.
3. A gate may name a topic that itself depends on this one (A1.order-ops L3+ needs A8). Gated levels are therefore **not** needed for this topic to count as learned; the build plan's learned rule must leave them out.
4. The build plan's batch order must also respect rule 2: a batch can't contain a sub-skill whose prerequisites or gates come in a later batch, except that gated levels may be switched on later (as a version change).
5. The study order (below) lists every topic once, after all the topics it depends on.

**One deliberate jump.** **C32 Binomial expansion** needs **F56 Counting** (for nCr). F56 needs only A1, so it can be studied, and must be built, before C32. **Calc column:** the calculator policy ([section 5](#5-conventions-and-marking-rulings)). **Placement sample:** the sub-skills a placement or test-out check for this topic draws from, at Level 3; they are the ones that best show the topic is known. Calculator exceptions may start at a level (`A8.bounds L3+`). How many problems and the pass mark are engine rules (build plan).

| Topic | Name | Depends on | Calc | Placement sample |
|---|---|---|---|---|
| A1 | Whole-number operations | — | no-calc | A1.long-mult, A1.long-div, A1.order-ops |
| A2 | Factors and multiples | A1 | no-calc | A2.prime-factorise, A2.hcf, A2.lcm |
| A3 | Fractions | A1, A2 | no-calc | A3.add-unlike, A3.add-mixed, A3.divide |
| A4 | Decimals | A1, A3 | no-calc | A4.multiply, A4.divide, A4.recurring-to-frac |
| A5 | Percentages | A3, A4 | calc from L3 | A5.multiplier, A5.percent-change, A5.reverse |
| A6 | Ratio, proportion and rates | A3, A4 | calc from L3 | A6.share, A6.proportion, A6.direct-inverse |
| A7 | Negative numbers | A1, A3 | no-calc | A7.add-sub, A7.mult-div |
| A8 | Powers, roots, standard form and accuracy | A1, A4, A5, A7 | no-calc (calc: A8.bounds L3+, A8.tolerance) | A8.zero-neg-index, A8.standard-form-calc, A8.bounds |
| A9 | Units and measurement | A4, A8 | calc from L3 | A9.area-units, A9.si-prefix, A9.compound-measures |
| A10 | Number bases (binary and hex) | A1, A8 | no-calc | A10.bin-to-dec, A10.dec-to-bin, A10.bin-hex |
| B11 | Expressions | A3, A7, A8 | no-calc | B11.collect, B11.expand-single, B11.common-factor |
| B12 | Linear equations | B11 | no-calc | B12.both-sides, B12.fractions, B12.rearrange |
| B13 | Linear inequalities | B12 | no-calc | B13.flip, B13.double |
| B14 | Straight-line graphs | A3, B12 | no-calc | B14.gradient-2pts, B14.two-points, B14.parallel-perp |
| B15 | Simultaneous linear equations | B12, B14 | no-calc | B15.elimination, B15.form |
| B16 | Expanding and dividing polynomials | B11 | no-calc | B16.double-brackets, B16.long-division |
| B17 | Factorising | B11, B16 | no-calc | B17.quad-a1, B17.quad-a, B17.dots |
| B18 | Quadratic equations | A8, B17 | no-calc (calc: B18.formula, B18.form-solve) | B18.factor-solve, B18.complete-square, B18.formula |
| B19 | Quadratic inequalities and non-linear simultaneous equations | B13, B15, B18 | no-calc | B19.quad-ineq, B19.line-quadratic |
| B20 | Algebraic fractions | A3, B17, B18 | no-calc (calc: B20.parallel-resistors) | B20.simplify, B20.add-sub, B20.solve |
| B21 | Surds and fractional indices | A8, B16 | no-calc | B21.frac-index, B21.surd-mult, B21.rationalise-conj |
| B22 | Modulus equations and inequalities | A7, B13 | no-calc | B22.mod-eq, B22.mod-greater |
| C23 | Function basics | B12, B14 | no-calc | C23.composite, C23.inverse, C23.domain |
| C24 | Graph transformations | C23 | no-calc | C24.combined, C24.write-eq |
| C25 | Special functions | A7, B22, C23 | no-calc | C25.piecewise-eval, C25.unit-step, C25.even-odd |
| C26 | Exponential functions | A5, A8, C23 | calc | C26.model, C26.e-continuous |
| C27 | Logarithms | C26 | calc (no-calc: C27.convert, C27.evaluate, C27.laws) | C27.laws, C27.solve-exp, C27.ln |
| C28 | Exponentials and logs in circuits | A9, C27 | calc | C28.tau, C28.find-t, C28.db-voltage |
| C29 | Polynomial functions | B16, B17, B18 | no-calc | C29.remainder, C29.factor-cubic |
| C30 | Rational functions | B20, C29 | no-calc | C30.vertical, C30.horizontal, C30.holes |
| C31 | Sequences, series and recurrence relations | B12, C26 | calc from L3 | C31.arith-sum, C31.geo-sum, C31.recur-limit |
| C32 | Binomial expansion | B16, F56 | no-calc (calc: C32.approx) | C32.expand, C32.term, C32.rational-n |
| C33 | Complex numbers: algebra | B18, B21 | no-calc | C33.multiply, C33.divide, C33.quad-roots |
| C34 | Partial fractions | B15, B20, C29 | no-calc | C34.distinct, C34.repeated |
| C35 | Matrices | B15 | no-calc | C35.multiply, C35.det2, C35.inverse2 |
| C36 | Numerical methods (introduction) | A8, C23 | calc | C36.sign-change, C36.iteration |
| D37 | Angles and lines | A1 | no-calc | D37.parallel, D37.triangle, D37.polygon-interior |
| D38 | Perimeter and area | A4, A9, D37 | calc | D38.para-trap, D38.circle-area, D38.composite |
| D39 | Volume and surface area | D38 | calc | D39.vol-prism, D39.vol-cone-pyramid, D39.sa-cone-pyramid |
| D40 | Pythagoras | A8, D38 | calc | D40.hypotenuse, D40.leg, D40.3d |
| D41 | Coordinate geometry and circles | B14, B18, D40 | calc | D41.distance, D41.circle-eq, D41.centre-radius |
| D42 | Similarity and congruence | A6, D38 | calc | D42.similar-triangles, D42.area-volume-sf |
| D43 | Arcs, sectors and radians | A3, D38 | calc | D43.deg-rad, D43.arc-length, D43.sector-area |
| D44 | Circle theorems | D37 | no-calc | D44.centre, D44.cyclic-quad, D44.alt-segment |
| D45 | Transformations | A6, A7, D37 | no-calc | D45.rotate-point, D45.enlarge, D45.describe |
| E46 | Right-angled triangle trigonometry | B12, D40 | calc | E46.missing-side, E46.missing-angle, E46.power-triangle |
| E47 | Unit circle and exact values | B21, D43, E46 | no-calc (calc: E47.small-angle) | E47.exact, E47.any-angle |
| E48 | Inverse trig and quadrants | E47 | calc | E48.principal, E48.atan2 |
| E49 | Sine waves | A9, D43, E47 | calc | E49.peak-rms, E49.period-freq, E49.phase-shift |
| E50 | Trig identities (as calculations) | B21, E47, E48 | no-calc | E50.pythagorean, E50.compound-exact, E50.double |
| E51 | Harmonic form | E48, E49, E50 | calc | E51.write, E51.solve |
| E52 | Trig equations | B18, E48, E50 | calc | E52.basic, E52.quadratic, E52.identity-sub |
| E53 | Non-right-angled triangles | E46, E48 | calc | E53.sine-side, E53.cosine-side, E53.cosine-angle |
| E54 | Vectors | D40, E46, E48 | calc | E54.components, E54.size-direction, E54.dot |
| E55 | Complex numbers: polar form and phasors | C33, E48, E54 | calc | E55.rect-to-polar, E55.mult-div, E55.phasor-add |
| F56 | Counting | A1 | calc from L3 | F56.permutations, F56.combinations |
| F57 | Averages and spread | A4 | calc | F57.freq-mean, F57.sd, F57.quartiles |
| F58 | Data displays | F57 | calc | F58.histogram, F58.cum-freq |
| F59 | Probability | A3, A4 | no-calc | F59.tree, F59.conditional |
| F60 | Probability distributions | F56, F57, F59 | calc (with distribution functions) | F60.binomial-exact, F60.normal-prob |

**Suggested study order** (the order "Next to learn" follows, an engine rule in the build plan; the EE route is this list filtered to its topics). It mixes the strands the way a course would, and every topic comes after the topics it depends on (the script checks):

**Study order:** A1, A2, A3, A4, A5, A6, A7, A8, A9, D37, D38, B11, B12, B13, B14, F56, F59, D39, D40, D43, A10, B15, B16, B17, B18, F57, E46, D41, D42, D44, D45, C23, C26, C27, C28, B19, B20, B21, B22, E47, E48, E49, F58, C24, C25, C29, C30, C31, C32, C33, E50, E51, E52, E53, E54, E55, C34, C35, C36, F60

**Mix groups.** Sub-skills whose problems look alike, so choosing the method is part of the skill; members come from the topic or a prerequisite (B11.common-factor in B17). A mixed session within a topic (an engine rule) draws from these; a topic not listed mixes all its sub-skills.

| Topic | Mix group |
|---|---|
| A3 | A3.add-unlike, A3.add-mixed, A3.multiply, A3.divide, A3.of-amount |
| A5 | A5.percent-of, A5.multiplier, A5.percent-change, A5.reverse, A5.repeated-change |
| A6 | A6.share, A6.unit-rate, A6.proportion, A6.direct-inverse |
| B12 | B12.two-step, B12.both-sides, B12.brackets, B12.fractions |
| B15 | B15.substitution, B15.elimination, B15.special |
| B17 | B11.common-factor, B17.quad-a1, B17.quad-a, B17.dots, B17.perfect-square, B17.grouping, B17.fully |
| B18 | B18.factor-solve, B18.sqrt-method, B18.complete-square, B18.formula |
| B22 | B22.mod-eq, B22.mod-less, B22.mod-greater |
| C27 | C27.laws, C27.change-base, C27.solve-exp, C27.solve-log |
| D38 | D38.rect-tri, D38.para-trap, D38.circumference, D38.circle-area |
| D44 | D44.centre, D44.semicircle, D44.same-segment, D44.cyclic-quad, D44.tangent, D44.alt-segment |
| E52 | E52.basic, E52.multiple, E52.quadratic, E52.identity-sub |
| E53 | E53.sine-side, E53.sine-angle, E53.cosine-side, E53.cosine-angle, E53.area |
| F56 | F56.product-rule, F56.permutations, F56.combinations, F56.repeats |
| F59 | F59.or-rule, F59.and-rule, F59.tree, F59.conditional |

---

## A. Number and Arithmetic

### A1 Whole-number operations

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| A1.place-value | Value of a digit (the 7 in 3 742 is worth 700) | integer | Gives the digit (7) not its value; counts places from the left |  |
| A1.round-whole | Round to the nearest 10, 100 or 1 000 | integer | Rounds down at 5; cuts off digits instead of rounding |  |
| A1.add | Column addition with carrying | integer | Forgets the carry (58 + 67 → 115); adds the carry from the units to the hundreds column instead of the tens (58 + 67 → 215) |  |
| A1.subtract | Column subtraction with borrowing | integer | Takes the smaller digit from the larger in each column (93 − 47 = 54); borrowing across a zero |  |
| A1.times-tables | Times tables up to 12 × 12 | integer | Gives the fact one row down, a × (b − 1) (7 × 8 → 49) |  |
| A1.long-mult | Long multiplication | integer | Forgets the placeholder zero on the second row (24 × 36 → 144 + 72 = 216); ignores carries (writes only the units digit of each product) |  |
| A1.long-div | Long division with remainders | template(kind=boxes, pattern="_ remainder _") | Drops a zero in the quotient (618 ÷ 6 = 13); makes the quotient one too small, leaving a remainder bigger than the divisor (59 ÷ 7 → 7 remainder 10) |  |
| A1.order-ops | Order of operations (BIDMAS) | integer | Works left to right ignoring BIDMAS; adds before multiplying | Levels 1–2 have no powers or negatives. gate: L3+ needs A7, A8 |

**Levels:** L1 numbers to 100, no carrying or borrowing, tables to 5 → L2 three-digit with carrying, tables to 10 → L3 four- or five-digit, zeros in the middle, all tables to 12 → L4 two operations in a one-line context or story.
**Full problem** `A1.fp-crate`: "A crate holds 24 boxes of 36 bolts. 150 bolts are used. How many are left?" → A1.long-mult → A1.subtract. **Answer:** 714.

### A2 Factors and multiples

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| A2.divisibility | Which of 2, 3, 4, 5, 6, 9, 10 divide a number? | choice(multi) | Uses the last digit to test for 3 (should add the digits); ticks 6 when only 2 or only 3 divides |  |
| A2.list-factors | List all factors of a number | list(unordered, items=integer) | Leaves out 1 and the number itself; lists only the prime factors |  |
| A2.prime-test | Is it prime? | choice(single) | Calls 1 prime; calls 51 or 91 prime |  |
| A2.prime-factorise | Prime factorisation in index form | template(kind=boxes, pattern="2^_ × 3^_ × 5^_ × …") | Counts each prime once (72 → 2¹ × 3¹); gives the power of the first prime to every prime (72 → 2³ × 3³) |  |
| A2.hcf | Highest common factor (HCF) | integer | Gives the LCM; uses the highest power of each common prime |  |
| A2.lcm | Lowest common multiple (LCM) | integer | Multiplies the two numbers; gives the HCF |  |

**Levels:** L1 numbers ≤ 50 → L2 ≤ 200 → L3 ≤ 1 000, three numbers for HCF/LCM → L4 from prime factorisations, one-line context (buses leaving together).
**Full problem** `A2.fp-hcf-lcm`: "Find the HCF and LCM of 84 and 90" → A2.prime-factorise (×2) → A2.hcf → A2.lcm. **Answer:** HCF 6, LCM 1 260.

### A3 Fractions — the pilot topic

A3 is built first, end to end, as the model for every other topic, so everything is written out: answers, mistakes with their levels, gates, number ranges per level, full problems with step specs and levels, fingerprints and edge cases. Its teaching text (inputs, question stems, method cards, solutions, two-tier messages, the "Where this is used" line) is in `teaching/A3.json`.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| A3.equivalent | Equivalent fractions: fill the missing number (3/4 = _/20) | typeByLevel[L1–2 integer ; L3–4 template(kind=boxes, pattern=shown)] | Adds the same number to top and bottom (3/4 = _/20 → 19); changes only the given number, copying the other across (3/4 = 3/20) | Figure (fraction bar) at L1 |
| A3.simplify | Simplify a fraction to simplest form | fraction(simplest) | Stops early, dividing by a common factor that isn't the highest (12/18 → 6/9) (form) [L2+]; divides only the top by the HCF (12/18 → 2/18) | gate: L4+ needs A7 |
| A3.improper-to-mixed | Improper fraction → mixed number | mixed-number | Swaps quotient and remainder (17/5 → 2 3/5); keeps the old top as the new bottom (17/5 → 3 2/17); leaves the fraction part unsimplified (14/4 → 3 2/4) (form) [L2+] | gate: L4+ needs A7 |
| A3.mixed-to-improper | Mixed number → improper fraction | fraction(simplest) | Adds the whole number to the top (2 ¾ → 5/4); multiplies whole by bottom but doesn't add the top (2 ¾ → 8/4); treats −2 ¾ as −2 + ¾ (→ −5/4) [L4] | gate: L4+ needs A7 |
| A3.reciprocal | Reciprocal (1 ÷ the number) of a fraction, whole number or mixed number | fraction(simplest) | Flips the fraction part of a mixed number only (2 ⅓ → 2 3/1 = 5) [L3+]; gives the negative instead (¾ → −¾) | [shared] → parallel resistors, impedance. gate: L4+ needs A7 |
| A3.common-denom | Lowest common denominator (LCD) of two or three fractions | integer | Multiplies the denominators (6, 8 → 48) → A2.lcm; gives the highest common factor instead (6, 8 → 2) → A2.lcm | [shared] → B20, C34 |
| A3.compare | Compare two fractions: <, = or > | choice(single, options={< / = / >}) | Thinks a bigger bottom means a bigger fraction [L1–3]; compares only the tops [L1–3]; ignores the minus signs (−2/3 ? −3/4 → <) [L4] | gate: L4+ needs A7 |
| A3.order | Put 3–5 fractions in order, smallest first | list(ordered, count=shown, items=fraction(any)) | Orders by bottom, smallest bottom first [L2–3]; orders by top, smallest top first [L2–3]; lists them largest first | gate: L4+ needs A7 |
| A3.add-like | Add or subtract fractions with the same denominator | fraction(simplest) | Adds the bottoms too, in an addition (1/5 + 2/5 = 3/10); takes the smaller top from the larger whenever the running top goes below zero (2/7 − 5/7 → 3/7) [L4]; adds the tops in a subtraction (5/7 − 2/7 → 7/7 = 1) [L2+] | gate: L4+ needs A7 |
| A3.add-unlike | Add or subtract fractions with different denominators | fraction(simplest) | Adds (or subtracts) tops and bottoms (1/2 + 1/3 = 2/5); changes the bottoms but not the tops (1/2 + 1/3 → 1/6 + 1/6 = 1/3) → A3.equivalent | gate: L4+ needs A7 |
| A3.add-mixed | Add or subtract mixed numbers | mixed-number | Drops the carried 1 when the fraction parts make 1 or more (1 ¾ + 2 ½ → 3 ¼) [L2+]; takes the smaller fraction from the larger instead of borrowing (3 ¼ − 1 ¾ → 2 ½) [L2+]; adds tops and bottoms of the fraction parts, in an addition (1 ¼ + 2 ½ → 3 2/6) → A3.add-unlike | One method at every level: carry or borrow one whole. Negative answers are drilled in topic A7 (signed fractions) |
| A3.multiply | Multiply fractions, including by whole numbers and mixed numbers | fraction(simplest) | Multiplies a whole number into top and bottom (3 × 2/5 = 6/15) [L2+]; multiplies whole parts and fraction parts separately (2 ½ × 1 ⅓ → 2 ⅙; 2 ½ × ¾ → 2 3/8) [L2+]; keeps a shared bottom as if adding (2/5 × 3/5 = 6/5) | gate: L4+ needs A7 |
| A3.divide | Divide fractions | fraction(simplest) | Flips the first fraction instead of the second (2/3 ÷ 4/5 → 3/2 × 4/5 = 6/5); doesn't flip, multiplying straight across (2/3 ÷ 4/5 → 8/15); flips both (2/3 ÷ 4/5 → 3/2 × 5/4 = 15/8) | gate: L4+ needs A7 |
| A3.of-amount | Fraction of an amount (⅗ of 40) | typeByLevel[L1 integer ; L2–4 fraction(any)] | Divides by the top and multiplies by the bottom (⅗ of 40 → 40 ÷ 3 × 5) [L1–3]; finds only one part (⅗ of 40 → 8) [L2–3]; in a reverse question, takes the fraction of the given amount (⅗ of a number is 24 → 14 ⅖) [L4] |  |
| A3.express-as-fraction | One quantity as a fraction of another (15 min as a fraction of an hour) | fraction(simplest) | Doesn't change to the same unit (15 min of 1 h → 15/1) [L2+]; writes it upside down (60/15 → 4) | From L2 the question gives the conversion fact ("1 h = 60 min"), so no A9 skill is needed |

**Levels for each A3 sub-skill.** Each sub-skill's core case is in by Level 2; Level 3 adds awkward numbers. Every Level 4 that uses negatives is gated on A7. No A3 level uses decimals. "Bottom" ranges are for the fractions as asked; tops are simplest proper unless a cell says otherwise; answers are positive at Levels 1–3 and never 0, ±1 or whole by accident.

| ID | Level 1 | Level 2 | Level 3 | Level 4 |
|---|---|---|---|---|
| A3.equivalent | Missing top; bottom 2–10, scale ×2 to ×5. Fraction-bar figure | Missing top or bottom, scaling up or down by 2–12; bottom ≤ 12 | Chain with two blanks (3/4 = _/12 = 15/_); bottom ≤ 10, two different scales 2–6 | Two blanks from a non-simplest fraction (6/8 = _/12 = _/20); simplest bottom ≤ 6, scales ≤ 12 |
| A3.simplify | HCF 2, 3 or 5; numbers ≤ 30 | HCF 4–12; numbers ≤ 100 | HCF 12–60 that is not prime (24 tempts stepwise cancelling); numbers ≤ 500; 3 in 10 improper | Negative, improper or whole answer (48/16 = 3); numbers ≤ 200 |
| A3.improper-to-mixed | Bottom 2–5, answer < 5, fraction part already simplest | Bottom ≤ 12, top ≤ 100; half need the fraction part simplified (14/4 = 3 ½) | Bottom 13–144, whole part ≤ 9 | Negative (−17/5 = −3 ⅖); bottom ≤ 12, top ≤ 100 |
| A3.mixed-to-improper | Bottom 2–5, whole 1–4 | Bottom ≤ 12, whole ≤ 10 | Bottom ≤ 12, whole 11–25 | Negative; bottom ≤ 12, whole ≤ 10 |
| A3.reciprocal | Unit fractions, or whole numbers 2–12 | Proper fractions, bottom ≤ 12 | Mixed numbers, whole 1–5, bottom ≤ 9 | Negative fractions or mixed numbers |
| A3.common-denom | One bottom a multiple of the other (3, 6), bottoms ≤ 24 | Two bottoms ≤ 10, neither dividing the other: half share no factor (4, 5), half share one (4, 6 → 12) | Two bottoms 6–20 sharing a factor (12, 18 → 36) | Three bottoms ≤ 15, LCD ≤ 120 and below their product (4, 6, 10 → 60) |
| A3.compare | Same bottom, or same top; bottoms ≤ 12 | Different bottoms ≤ 12; 1 in 10 equal (2/4, 3/6); 8 in 10 of the rest chosen so a bigger bottom or a bigger top points the wrong way | Values less than 1/20 apart (5/8, 7/11); bottoms 5–12; traps as at L2 | Both negative, fractions or mixed numbers (whole 1–3); bottoms ≤ 12 |
| A3.order | Three, same bottom 4–12 | Three, different bottoms ≤ 12 | Four, one or more improper; bottoms ≤ 12 | Five, with negatives and mixed numbers (whole 1–3) |
| A3.add-like | Two terms, +, bottom 3–12, answer < 1 and already simplest | Two terms, + or −; bottom ≤ 12; answer may need simplifying or be improper | Two terms, +, bottom 12–144 (as a common denominator gives); answer improper | Three terms with at least one −; bottom ≤ 12; answer negative in 7 of 10 |
| A3.add-unlike | +, one bottom 2–6 times 2–4 (bottoms ≤ 12); answer < 1 | + or − (4 in 10 −); bottoms ≤ 10 sharing no factor | + or −; bottoms 4–15 sharing a factor, neither dividing the other; answer may be improper | Three terms, + and −; bottoms ≤ 12; the first term may be negative |
| A3.add-mixed | + or − with no carry or borrow; bottoms ≤ 6, one dividing the other; wholes ≤ 5 | + with a carry, or − with a borrow (half each); bottoms ≤ 6; wholes ≤ 10 | Carry or borrow; bottoms ≤ 12 sharing no factor; wholes ≤ 20 | Three terms, + and −; bottoms ≤ 12, wholes ≤ 9; answer always positive; the fraction parts total more than −1 and less than 2, so at most one carry or one borrow; 8 in 10 need one |
| A3.multiply | Proper × proper, bottoms ≤ 6 (half share a bottom) | Fraction × whole number 2–9, or a mixed number (whole 1–3) × a proper fraction; bottoms ≤ 6 | Mixed × mixed, wholes ≤ 5, bottoms ≤ 12; 7 in 10 allow cancelling | Three factors with negatives and a mixed number |
| A3.divide | Fraction ÷ whole number 2–9 or ÷ unit fraction; bottoms ≤ 9 | Fraction ÷ fraction, proper or improper, bottoms ≤ 10; 1 in 4 a mixed number (whole 1–3) ÷ a fraction | Mixed ÷ mixed, wholes ≤ 5, bottoms ≤ 12 | Negatives; half are a/b ÷ c/d × e/f |
| A3.of-amount | Unit fraction of a multiple (⅕ of 40), amount ≤ 100 | Non-unit fraction, bottom ≤ 10, amount ≤ 100; half have a fraction answer | Bottom ≤ 12, amount 20–1 000; 7 in 10 have a fraction answer | Reverse: "⅗ of a number is 24. Find the number" (own method line and mistake); whole answer |
| A3.express-as-fraction | Same units, whole ≤ 50 | Part of one unit, fact given (min of an hour, cm of a metre, g of a kg) | Part of one unit, fact given, needing simplifying; numbers to 1 000 (360 g of a kg) | Whole is 2–5 units, fact given (45 min of 3 h; 250 m of 2 km) |

**Full problem** `A3.fp-add-mixed`: "Work out 2 ¾ + 1 ⅚. Give your answer as a mixed number in simplest form." **Answer:** 4 7/12

| Step | Box | Correct answer | Sub-skill tag | Spec |
|---|---|---|---|---|
| 1 | Lowest common denominator of 4 and 6 | 12 | A3.common-denom | — |
| 2 | ¾ = _/12, ⅚ = _/12 (only fractions whose bottom changes) | 9, 10 | A3.equivalent | template(kind=boxes, pattern=shown) |
| 3 | 9/12 + 10/12 = _ | 19/12 | A3.add-like | fraction(any) |
| 4 | 19/12 as a mixed number (skipped when step 3 is less than 1) | 1 7/12 | A3.improper-to-mixed | — |
| 5 | 2 + 1 + 1 7/12 = _ | 4 7/12 | A3.add-mixed | — |

*Fingerprints (matched by value):* 3 4/5 (shown as 3 8/10 before simplifying) → A3.add-unlike, a whole-problem misconception: added tops and bottoms. 3 7/12 → A3.add-mixed: dropped the carried 1. 3 2/3 → A3.equivalent: changed the bottoms but not the tops (3/12 + 5/12). *Form mistakes (right value):* 3 19/12 → "write the fraction part as a proper fraction" (A3.improper-to-mixed); 4 14/24 → "now simplify it" (A3.simplify).

**Full problem** `A3.fp-sub-mixed`: "Work out 3 ¼ − 1 ⅚. Give your answer as a mixed number in simplest form." **Answer:** 1 5/12

| Step | Box | Correct answer | Sub-skill tag | Spec |
|---|---|---|---|---|
| 1 | Lowest common denominator of 4 and 6 | 12 | A3.common-denom | — |
| 2 | ¼ = _/12, ⅚ = _/12 | 3, 10 | A3.equivalent | template(kind=boxes, pattern=shown) |
| 3 | Borrow: 3 3/12 = 2 _/12 (skipped when no borrow is needed) | 15 | A3.add-mixed | template(kind=boxes, pattern=shown) |
| 4 | 15/12 − 10/12 = _ | 5/12 | A3.add-like | fraction(any) |
| 5 | 2 − 1 + 5/12 = _ | 1 5/12 | A3.add-mixed | — |

*Fingerprints:* 2 7/12 → A3.add-mixed: took the smaller fraction from the larger (10/12 − 3/12) instead of borrowing.

**Full problem** `A3.fp-mult-div-mixed`: "Work out 2 ½ ÷ 1 ⅞. Give your answer as a mixed number in simplest form." **Answer:** 1 1/3

| Step | Box | Correct answer | Sub-skill tag | Spec |
|---|---|---|---|---|
| 1 | 2 ½ = _, 1 ⅞ = _ as improper fractions | 5/2, 15/8 | A3.mixed-to-improper | template(kind=boxes, pattern=shown) |
| 2 | 5/2 ÷ 15/8 = _ | 4/3 | A3.divide | — |
| 3 | 4/3 as a mixed number (skipped when step 2 is less than 1) | 1 1/3 | A3.improper-to-mixed | — |

*Fingerprints:* 3/4 → A3.divide: flipped the first fraction; 4 11/16 → A3.divide: multiplied straight across; 16/75 → A3.divide: flipped both.

**Full problem** `A3.fp-of-amount-word`: "A reel holds 60 m of cable. ⅖ is used on Monday and ¼ of what is left on Tuesday. How many metres are left?" → A3.of-amount (24) → A1.subtract (36) → A3.of-amount (9) → A1.subtract. **Answer:** 27 m

| Full problem | Level 1 | Level 2 | Level 3 | Level 4 |
|---|---|---|---|---|
| A3.fp-add-mixed | One bottom divides the other, no carry (1 ¼ + 2 ½); step 4 skipped | Bottoms ≤ 6, carry (the example) | Bottoms ≤ 12 sharing no factor, wholes ≤ 20 | Three mixed numbers in a one-line context |
| A3.fp-sub-mixed | One bottom divides the other, no borrow; step 3 skipped | Borrow (the example) | Bottoms ≤ 12 sharing no factor, wholes ≤ 20 | Cable-length context, wholes ≤ 20 |
| A3.fp-mult-div-mixed | Mixed number ÷ whole number (2 ½ ÷ 5) | Mixed ÷ mixed, small values (the example) | Mixed ÷ mixed, wholes ≤ 5, bottoms ≤ 12 | a ÷ b × c with mixed numbers; negatives gated on A7 |
| A3.fp-of-amount-word | Unit fractions, two stages, no borrowing in the subtractions | Non-unit fractions, whole answers (the example) | Amounts to 1 000, bottoms ≤ 12, whole answers | Three stages ("then ⅓ of what is left") in a story, whole answers |

**Edge cases the A3 generators must avoid:** a zero bottom; answers that are whole by accident at L1–2 (unless intended); fractions equal to 1 by accident; "−0"; the same fraction twice in a compare or order question; an answer equal to a number in the question (or its reciprocal, in A3.divide). Mistake collisions follow the ruling in [section 5](#5-conventions-and-marking-rulings).

**A3 figure:** a fraction bar or circle split into equal parts, some shaded, at L1 of A3.equivalent and A3.simplify ("what fraction is shaded? Simplify it"). Read-the-figure only. **A3 stories (4 templates):** scaling a recipe; sharing out a pizza or a budget; cutting cable lengths from a reel (including "a fraction of what is left"); time spent on tasks in a shift.

### A4 Decimals

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| A4.place-value | Value of a digit after the point | decimal(exact) | Names the wrong place (hundredths for tenths); gives the digit itself |  |
| A4.order | Put decimals in order | list(ordered, count=shown, items=decimal(exact)) | Thinks longer means bigger (0.125 > 0.5); ignores a zero placeholder (0.07 read as 0.7) |  |
| A4.frac-to-dec | Fraction → terminating decimal | decimal(exact) | Divides the bottom by the top (1/8 → 8); writes the bottom as the decimal digits (1/8 → 0.8) |  |
| A4.frac-to-recurring | Fraction → recurring decimal (1/3, 5/11, 1/6) | template(kind=recurring, pattern="_._ then the repeating block _") | Rounds instead of marking the repeat (1/3 → 0.33); marks the whole decimal part as repeating (1/6 → 0.1̇6̇ instead of 0.16̇) |  |
| A4.dec-to-frac | Terminating decimal → fraction | fraction(simplest) | Writes the digits over the digits (0.25 → 1/25); uses the wrong power of ten (0.25 → 25/10 = 5/2) |  |
| A4.recurring-to-frac | Recurring decimal → fraction | fraction(simplest) | Writes 0.3̇ = 3/10; puts the digits after the point over 9s, ignoring the part that doesn't repeat (0.16̇ → 16/99) |  |
| A4.add-sub | Add and subtract decimals | decimal(exact) | Lines up the last digits instead of the points |  |
| A4.multiply | Multiply decimals | decimal(exact) | Counts only the first number's decimal places (0.3 × 0.4 → 1.2) |  |
| A4.divide | Divide decimals | typeByLevel[L1–2 decimal(exact) ; L3–4 decimal(dp=2)] | Moves the point in only one number |  |
| A4.round-dp | Round to a number of decimal places | decimal(dp=asked) | Cuts off instead of rounding (3.146 → 3.14); drops a needed trailing zero (3.10 → 3.1 for 2 dp) (form) |  |

**Levels:** L1 one or two dp, no carrying → L2 two or three dp, dividing by a one-dp decimal → L3 dividing by a two-dp decimal, longer recurring blocks → L4 money and measurement stories. (A4 has no negatives: A7 is not one of its prerequisites.)
**Full problem** `A4.fp-pens`: "Pens cost £1.35. How many can you buy with £10, and what change is left?" → A4.divide (7.407…) → whole pens you can buy (integer step, tagged A4.divide) → A4.multiply (£9.45) → A4.add-sub. **Answer:** 7 pens, £0.55 change.

### A5 Percentages

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| A5.convert | Percentage ↔ fraction ↔ decimal | typeByLevel[L1 decimal(exact, label="from a percentage") ; L2 fraction(simplest, label="from a percentage") ; L3–4 decimal(exact, unit="%", label="from a fraction or a decimal")] | Writes 5% as 0.5; writes 0.125 as 0.125% instead of 12.5% | [shared] → per-unit values (Stage 3) |
| A5.percent-of | Percentage of an amount | decimal(dp=2) | Divides the amount by the percentage (15% of 40 → 40 ÷ 15); moves the point the wrong way (15% → 1.5, giving 60) |  |
| A5.as-percent | One number as a percentage of another | decimal(dp=1) | Puts it upside down; forgets × 100 |  |
| A5.multiplier | Increase or decrease using a multiplier (×1.15, ×0.85), including discounts and tax (VAT, value added tax) | decimal(dp=2) | Uses 0.15 instead of 1.15; uses 1.15 for a decrease; gives the change instead of the new amount (the discount, not the sale price) | Discount and tax appear as contexts |
| A5.percent-change | Find the percentage change | decimal(dp=1) | Divides by the new value; gives the actual change, not the percentage |  |
| A5.reverse | Reverse percentage: find the original | decimal(dp=2) | Takes the percentage of the new amount (120 after a 20% rise → 120 − 24 = 96) |  |
| A5.simple-interest | Simple interest | decimal(dp=2, money) | Compounds it; uses months as years |  |
| A5.repeated-change | Repeated percentage change (compound interest, depreciation) | decimal(dp=2) | Adds the percentage each year as simple interest; uses n − 1 years; thinks +20% then −20% returns to the start (L4) | Formula form in C26 |
| A5.percent-error | Percentage error of a measurement against a reference | decimal(dp=1) | Divides by the measured value; forgets × 100 | [EE] (meter readings) |

**Levels:** L1 multiples of 10% on easy amounts → L2 any whole percentage → L3 decimals and reverse problems → L4 several changes in a row, stories.
**Full problem** `A5.fp-vat`: "A motor costs £480 including 20% VAT. Find the price before VAT and the VAT paid" → A5.reverse → A4.add-sub. **Answer:** £400 and £80.

### A6 Ratio, proportion and rates

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| A6.simplify-ratio | Simplify a ratio (change units first if needed) | template(kind=ratio, pattern="_ : _") | Doesn't change to the same units; divides by a factor that isn't the highest |  |
| A6.ratio-fraction | Ratio → fraction of the whole (2 : 3 → ⅖ and ⅗) | fraction(simplest) | Writes 2 : 3 as ⅔ |  |
| A6.share | Share an amount in a ratio | list(ordered, count=shown, items=decimal(exact)) | Divides by the number of terms (2) instead of the total parts (5) |  |
| A6.unit-rate | Unit rate and best buy | decimal(dp=2) | Works out the rate upside down (items per £ vs £ per item) |  |
| A6.proportion | Solve a proportion by cross-multiplying | fraction(any) | Multiplies across the wrong pair (a/b = x/d → x = bd/a) | [shared] → per-unit system, scaling |
| A6.scale | Scale drawings and maps | decimal(exact, unit=shown) | Forgets to convert cm to km; uses the scale upside down |  |
| A6.direct-inverse | Direct (y = kx) and inverse (y = k/x) proportion: find k, then a value | decimal(sf=3) | Uses direct when the link is inverse; finds k but doesn't use it | [EE] (Ohm's law I ∝ V; I ∝ 1/R) |

**Levels:** L1 whole-number ratios with two parts → L2 three parts, unit changes → L3 fractions and decimals in ratios, inverse proportion → L4 multi-step stories, and proportion to a power (y ∝ x², y ∝ 1/x²: P = I²R, the inverse square law).
**Full problem** `A6.fp-concrete`: "Concrete uses cement, sand and gravel in the ratio 1 : 2 : 4. How much sand is in 1 400 kg of concrete?" → A6.ratio-fraction (2/7) → A3.of-amount (400). **Answer:** 400 kg.

### A7 Negative numbers

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| A7.number-line | Put integers in order on a number line | list(ordered, count=shown, items=integer) | Thinks −7 > −3 | Figure: number line |
| A7.add-sub | Add and subtract negatives | integer | −3 − (−5) = −8; 4 + (−6) = 10 |  |
| A7.mult-div | Multiply and divide with signs | integer | Two negatives give a negative; sign of the answer forgotten in division |  |
| A7.abs | Absolute value (size, ignoring sign) | integer | Writes ∣−3∣ = −3; works out ∣a − b∣ as ∣a∣ − ∣b∣ |  |
| A7.signed-fractions | Add and subtract signed fractions and mixed numbers | typeByLevel[L1–2 fraction(simplest) ; L3–4 mixed-number] | Ignores a minus sign in front of a fraction (−1/4 + 3/4 → 1); takes the smaller from the larger when the answer should be negative (1/4 − 3/4 → 1/2); treats −2 ¾ as −2 + ¾ (−2 ¾ + 1 → −¼) [L3+] → A3.mixed-to-improper | uses A3.add-unlike. [EE] signed currents and phase angles |

**Levels:** L1 numbers −10 to 10 → L2 −50 to 50 → L3 chains of three operations (add-sub, mult-div); larger values for number-line and abs → L4 one-line context (temperature, bank balance). A7.signed-fractions: L1 same bottom ≤ 12 → L2 different bottoms ≤ 12 → L3 signed mixed numbers, two terms → L4 three terms, or a one-line context.
**Full problem** `A7.fp-temperature`: "Overnight the temperature fell from 4 °C by 3 °C an hour for 5 hours. What is it now?" → A7.mult-div → A7.add-sub. **Answer:** −11 °C.

### A8 Powers, roots, standard form and accuracy

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| A8.powers | Whole-number powers (2⁵) | integer | Multiplies base by power (2⁵ = 10) |  |
| A8.neg-base | Powers of negative numbers: (−3)², −3², (−2)³ | integer | −3² = 9; (−2)³ = 8 |  |
| A8.index-laws | Index laws (US: exponent laws): multiply, divide, power of a power | template(kind=expr, pattern="a^_") | Adds the powers when dividing (a⁶ ÷ a² → a⁸); multiplies powers when multiplying (a² × a³ = a⁶) | [shared] |
| A8.zero-neg-index | Zero and negative indices | fraction(simplest) | 2⁻³ = −8; 5⁰ = 0 | [shared] |
| A8.roots | Square and cube roots of perfect squares and cubes | integer | Halves instead of square-rooting; ∛27 = 9 |  |
| A8.surd-simplify | Simplify a square root (√12 = 2√3) | template(kind=expr, pattern="_√_") | Takes a factor out without rooting it (√12 = 4√3); uses a square factor that isn't the largest (√72 = 2√18) | One home for this skill; B21 builds on it |
| A8.standard-form | Write in standard form (US: scientific notation), both directions | template(kind=expr, pattern="_ × 10^_") | Leaves the first number outside 1 to 10 (45 × 10³) (form); flips the sign of the power for small numbers (0.004 → 4 × 10³) | [shared] |
| A8.standard-form-calc | Calculate in standard form | template(kind=expr, pattern="_ × 10^_") | Adds the powers when adding numbers (2 × 10³ + 3 × 10³ → 5 × 10⁶); doesn't re-adjust (12 × 10⁵) (form) | [shared] |
| A8.sig-figs | Round to significant figures (sf) | decimal(sf=asked) | Counts leading zeros; drops placeholder zeros (45 600 → 456) |  |
| A8.estimate | Estimate by rounding each number to 1 sf | decimal(exact) | Rounds to 1 dp instead of 1 sf; rounds the answer instead of the inputs |  |
| A8.bounds | Upper and lower bounds (error interval) | template(kind=boxes, pattern="_ ≤ x < _") | Uses ± a whole unit instead of ± half a unit; uses ≤ at the top |  |
| A8.tolerance | Tolerance band: 4.7 kΩ ± 5% → minimum and maximum | list(ordered, count=shown, items=decimal(exact), labels={minimum / maximum}) | Gives only the ± amount; applies the percentage to the wrong value | [EE] [shared] → component tolerances |

**Levels:** L1 small whole numbers → L2 negative and zero powers, simple surds → L3 standard form calculations, bounds of a calculation → L4 mixed with units and context.
**Full problem** `A8.fp-cable-bound`: "A cable is 120 m to the nearest metre and its resistance per metre is 0.0172 Ω to 3 sf. Find the upper bound of its resistance, to 3 sf" → A8.bounds (×2) → A4.multiply → A8.sig-figs. **Answer:** 120.5 × 0.01725 = 2.078625, so 2.08 Ω.

### A9 Units and measurement

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| A9.metric | Metric conversions: length (mm, cm, m, km), mass (g, kg, t) and capacity (ml, l, cm³) | decimal(exact) | Multiplies when it should divide; uses 100 where the factor is 1 000 (m → km, g → kg, ml → l) | L1 length, L2 mass and capacity, L3–4 mixed |
| A9.area-units | Area units: mm² ↔ cm² ↔ m² | typeByLevel[L1–2 decimal(exact) ; L3–4 template(kind=expr, pattern="_ × 10^_")] | Uses 1 000 instead of 1 000 000 for mm² → m² | [EE] [shared] → cable cross-section |
| A9.volume-units | Volume units: cm³ ↔ m³ | typeByLevel[L1–2 decimal(exact) ; L3–4 template(kind=expr, pattern="_ × 10^_")] | Uses 100 instead of 1 000 000 |  |
| A9.si-prefix | SI prefixes from pico (10⁻¹²) to tera (10¹²) | template(kind=expr, pattern="_ × 10^_") | Mixes milli and micro; nano = 10⁻⁶ | [EE] [shared] |
| A9.eng-notation | Engineering notation with a prefix (0.0047 F → 4.7 mF; 22 000 Ω → 22 kΩ) | template(kind=prefix, pattern="_ [prefix]") | Keeps a number of 1 000 or more with a smaller prefix (0.0047 F → 4 700 µF) (form); uses the next smaller prefix for the same number (0.0047 F → 4.7 µF) | [EE] [shared] |
| A9.time | Time: h, min, s (1.5 h = 1 h 30 min) | typeByLevel[L1–2 template(kind=boxes, pattern="_ h _ min") ; L3–4 decimal(dp=2, unit="h")] | Reads 1.5 h as 1 h 50 min; uses 100 minutes in an hour |  |
| A9.compound-measures | Speed, density and pressure | decimal(sf=3) | Uses the formula upside down; divides km by s without converting (3 km in 150 s → 0.02 m/s, not 20 m/s) |  |
| A9.unit-analysis | What unit comes out (V ÷ A → Ω, J ÷ s → W) | choice(single) | Multiplies units that should divide | [shared] |

**Levels:** L1 one step, whole numbers → L2 decimals → L3 area/volume units and prefixes across several powers → L4 chains (km/h → m/s, mm² → m² inside a formula).
**Full problem** `A9.fp-current-density`: "A 2.5 mm² conductor carries 16 A. Find the current density in A/m²" → A9.area-units → A8.standard-form-calc. **Answer:** 6.4 × 10⁶ A/m².

### A10 Number bases (binary and hexadecimal)

Not core school math, but needed for digital electronics. [EE] [shared] → Stage 3 digital systems.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| A10.bin-to-dec | Binary → decimal, including the value of one digit | integer | Starts the powers at 2¹ instead of 2⁰; reads the place values from the left |  |
| A10.dec-to-bin | Decimal → binary | typeByLevel[L1 template(kind=digits, base=2, pattern=digits(4)) ; L2 template(kind=digits, base=2, pattern=digits(8)) ; L3–4 template(kind=digits, base=2, pattern=digits(16))] | Reads the remainders top to bottom instead of bottom to top |  |
| A10.hex-dec | Hexadecimal (base 16) ↔ decimal | typeByLevel[L1–2 integer(label="hex → decimal") ; L3–4 template(kind=digits, base=16, pattern=digits(fit))] | Uses A = 11; uses powers of 10 |  |
| A10.bin-hex | Binary ↔ hexadecimal by groups of 4 | template(kind=digits, base=shown, pattern=digits(fit)) | Groups from the left instead of the right |  |
| A10.bin-add | Binary addition | template(kind=digits, base=2, pattern=digits(fit)) | Writes 1 + 1 = 2; forgets the carry |  |

**Levels:** L1 4-bit → L2 8-bit → L3 16-bit and hex → L4 mixed conversions in a one-line context (memory addresses, register values).
**Full problem** `A10.fp-hex-add`: "Convert 0x3F to binary, add 1, and give the result in decimal" → A10.bin-hex → A10.bin-add → A10.bin-to-dec. **Answer:** 0011 1111 + 1 = 0100 0000 = 64.

---
## B. Algebra

### B11 Expressions

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| B11.notation | Algebra notation (3a means 3 × a; a² is not 2a) | choice(single) | Reads a² as 2a; reads 3a with a = 4 as 34 |  |
| B11.write-expr | Write an expression from words | expression(any) | "5 less than x" written as 5 − x; "twice the sum" written without brackets |  |
| B11.collect | Collect like terms | expression(simplified) | Adds unlike terms (3x + 2y = 5xy); adds powers (x² + x = x³); drops the letter (3x − x = 3) |  |
| B11.substitute | Substitute values, including negatives | typeByLevel[L1–2 integer ; L3–4 decimal(exact)] | Squares before applying the minus (−x² with x = −3 → 9); adds the coefficient (2x with x = −3 → −1) | [shared] |
| B11.expand-single | Expand a single bracket | expression(expanded) | Multiplies only the first term; −(a − b) = −a − b |  |
| B11.common-factor | Factorise by taking out the highest common factor | template(kind=expr, pattern="_(_ + _)") | Takes out a factor that isn't the highest; leaves nothing for the 1 (3x + 3 = 3(x)) | One home; B17 and others use it |
| B11.show-that | Fill-in "show that" steps (n² + n = n(n + _), so it is a product of consecutive numbers, so it is even) | template(kind=expr, pattern=shown) | Fills the bracket with −1 instead of +1; takes out n² (n²(1 + 1/n)) | Replaces checkable algebraic proof |

**Levels:** L1 one letter, positive whole numbers → L2 two letters, negatives → L3 powers and fractions → L4 multi-step with substitution and a context formula.
**Full problem** `B11.fp-simplify-sub`: "Simplify 3(2x − 4) − 2(x − 5), then find its value when x = −2" → B11.expand-single → B11.collect → B11.substitute. **Answer:** 4x − 2; −10.

### B12 Linear equations

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| B12.one-step | One-step equations | fraction(any) | Does the same operation instead of the opposite (x + 5 = 12 → x = 17) |  |
| B12.two-step | Two-step equations | fraction(any) | Divides before subtracting (2x + 6 = 14 → x + 6 = 7 → x = 1); moves +6 across without changing its sign (2x = 20 → x = 10) |  |
| B12.both-sides | Unknowns on both sides | fraction(any) | Moves a term across without changing its sign (5x = 2x + 9 → 7x = 9) |  |
| B12.brackets | Equations with brackets | fraction(any) | Multiplies only the first term inside the bracket | uses B11.expand-single |
| B12.fractions | Equations with fractions | fraction(any) | Multiplies only some terms by the common denominator | uses A3.common-denom |
| B12.form-solve | Form and solve from words or a figure (angles, perimeters) | decimal(exact) | Uses 180° as the total for angles around a point (should be 360°); answers x instead of the quantity asked |  |
| B12.rearrange | Rearrange a formula (change the subject): V = IR for R; P = I²R for I | expression(any) | Divides the wrong way; forgets the square root | [EE] [shared] |

**Levels:** L1 whole-number answers → L2 negative or fraction answers → L3 brackets and fractions together → L4 formulas with powers and roots, word problems.
**Full problem** `B12.fp-fractions`: "Solve (x + 3)/4 − (x − 1)/6 = 2" → A3.common-denom → B12.fractions → B12.brackets → B12.both-sides. **Answer:** x = 13.

### B13 Linear inequalities

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| B13.solve | Solve a linear inequality | interval | Treats it as an equation and gives one value |  |
| B13.flip | Flip the sign when multiplying or dividing by a negative | interval | Doesn't flip; flips when adding a negative |  |
| B13.double | Double inequality (−3 < 2x + 1 ≤ 7) | interval | Applies the operation to only one side |  |
| B13.notation | Inequality ↔ interval notation, including ∞ | interval | Uses [ at ∞; uses ( for ≤ | Shared interval keypad |
| B13.integers | List the whole numbers that fit | list(unordered, items=integer) | Includes an end that is not allowed (x < 3 → includes 3); leaves out 0 |  |
| B13.number-line | Show the answer on a number line | graph-input(place="end points with open/closed toggles, then shade", match=interval, fallback=interval) | Swaps open and closed circles; shades the wrong way | Figure: number line |

**Levels:** L1 positive coefficients → L2 negative coefficients (flip) → L3 unknowns on both sides, double inequalities → L4 one-line context with whole-number answers.
**Full problem** `B13.fp-list`: "Solve 5 − 3x ≥ 2x − 10 and list the positive whole-number solutions" → B13.solve → B13.flip → B13.integers. **Answer:** x ≤ 3; 1, 2, 3.

### B14 Straight-line graphs

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| B14.gradient-2pts | Gradient (US: slope) from two points | fraction(simplest) | Does Δx/Δy; subtracts in a different order on top and bottom | [shared] → derivative |
| B14.gradient-graph | Gradient read from a graph | fraction(simplest) | Counts grid squares, ignoring the axis scale; gives the opposite sign for a falling line | Figure: line on grid through two labelled grid points |
| B14.rate | Gradient as a rate with units (speed from a distance–time graph, resistance from a V–I graph) | decimal(sf=3, unit=shown) | Divides the run by the rise (time ÷ distance); divides one point's coordinates instead of the change (line not through the origin) | [shared] → derivative. [EE]. Figure: line on grid through two labelled grid points |
| B14.m-and-c | Gradient and y-intercept from an equation (rearrange first) | template(kind=boxes, pattern="m = _, c = _") | Reads 2y = 4x + 6 as m = 4; takes the x-coefficient from ax + by = c directly |  |
| B14.point-gradient | Equation from a point and a gradient | template(kind=expr, pattern="y = _x + _") | Works out c as y₁ + m·x₁ instead of y₁ − m·x₁ |  |
| B14.two-points | Equation from two points | template(kind=expr, pattern="y = _x + _") | Gradient upside down; uses the wrong point for c |  |
| B14.intercepts | Where the line crosses the axes | list(ordered, count=shown, items=point, labels={x-intercept / y-intercept}) | Swaps x and y; sets x = 0 to find the x-intercept |  |
| B14.parallel-perp | Parallel and perpendicular gradients | fraction(simplest) | Perpendicular gradient = −m (not −1/m); = 1/m |  |
| B14.plot-line | Draw a line from its equation | graph-input(place="line by 2 points", match=line, fallback=parts[(a) point ; (b) point]) | Plots (c, 0) instead of (0, c); gradient upside down |  |

**Levels:** L1 whole-number gradients, positive → L2 negative and fraction gradients, rates with units → L3 ax + by = c form, parallel and perpendicular → L4 stories (cost graphs, V–I graphs).
**Full problem** `B14.fp-perpendicular`: "Find the equation of the line through (2, 5) perpendicular to y = 2x − 1" → B14.m-and-c → B14.parallel-perp → B14.point-gradient. **Answer:** y = −½x + 6.

### B15 Simultaneous linear equations

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| B15.substitution | Solve by substitution | point | Substitutes back into the same equation; drops the minus when expanding (−2(x − 3) → −2x − 6) |  |
| B15.elimination | Solve by elimination | point | Adds when the signs need subtracting; multiplies only the left side of an equation |  |
| B15.graphical | Solve by reading where two lines cross | point | Reads the y-intercept instead of the crossing | Figure: two lines |
| B15.special | No solution or infinitely many (parallel or identical lines) | choice(single) | Reports a single answer after 0 = 5 |  |
| B15.form | Form two equations from words, then solve | point | Mixes up which quantity is x |  |
| B15.three-unknowns | Three equations, three unknowns | list(ordered, count=shown, items=fraction(any), labels={x / y / z}) | When subtracting two equations, adds the constant terms | [EE] [shared] → nodal and mesh circuit analysis |

**Levels:** L1 whole-number answers, one equation ready to use → L2 both equations need multiplying → L3 fraction answers, special cases → L4 three unknowns, word problems.
**Full problem** `B15.fp-loops`: "Two loops of a circuit give 3I₁ − I₂ = 5 and −I₁ + 4I₂ = 2. Find I₁ and I₂" → B15.elimination. **Answer:** I₁ = 2, I₂ = 1.

### B16 Expanding and dividing polynomials

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| B16.add-sub | Add and subtract polynomials | expression(simplified) | Only the first term of the second bracket is subtracted |  |
| B16.double-brackets | Expand two brackets (ax + b)(cx + d) | expression(expanded) | Misses the middle terms ((x + 3)(x + 2) → x² + 6); adds the sizes of the inside numbers, ignoring signs ((x − 3)(x + 2) → x² + 5x − 6) |  |
| B16.special-products | (a + b)², (a − b)², (a + b)(a − b) | expression(expanded) | (a + b)² = a² + b² |  |
| B16.triple-brackets | Expand three brackets | expression(expanded) | Expands two brackets, then multiplies only the first term by the third |  |
| B16.long-division | Polynomial long division (by any linear or quadratic divisor) | template(kind=boxes, pattern="quotient _, remainder _") | Adds instead of subtracting at the first step; leaves no place for a missing power (0x²) | [shared] → partial fractions, Laplace |

**Levels:** L1 positive coefficients, x only → L2 negatives → L3 leading coefficients ≠ 1, two letters → L4 division with missing terms and remainders.
**Full problem** `B16.fp-expand`: "Expand (2x − 3)(x + 4) − (x − 1)²" → B16.double-brackets → B16.special-products → B16.add-sub. **Answer:** x² + 7x − 13.

### B17 Factorising

Taking out a common factor is **B11.common-factor** (one ID, used here).

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| B17.quad-a1 | Quadratics x² + bx + c | template(kind=expr, pattern="(x + _)(x + _)") | Swaps the signs in both brackets ((x − 2)(x + 3) for x² + x − 6); finds a pair that adds to c and multiplies to b |  |
| B17.quad-a | Quadratics ax² + bx + c, a ≠ 1 | template(kind=expr, pattern="(_x + _)(_x + _)") | Uses the a = 1 method; swaps the number terms between the brackets ((2x + 1)(3x + 2) → (2x + 2)(3x + 1)) |  |
| B17.dots | Difference of two squares | template(kind=expr, pattern="(_x + _)(_x − _)") | Writes (x − 3)² for x² − 9; doesn't take out 2 first in 2x² − 18 |  |
| B17.perfect-square | Perfect square quadratics | template(kind=expr, pattern="(_x + _)²") | Uses + inside the bracket when the middle term is negative ((x + 3)² for x² − 6x + 9) |  |
| B17.cubes | Sum and difference of cubes | template(kind=expr, pattern="(_x + _)(_x² + _x + _)") | Copies the first bracket's sign into the middle term of the second ((a − b)(a² − ab + b²)) |  |
| B17.grouping | Factorise by grouping | template(kind=expr, pattern="(_ + _)(_ + _)") | Takes out a negative from the second pair without changing the signs inside |  |
| B17.fully | Factorise fully (common factor first, then another method) | expression(factored) | Stops after the common factor (form); leaves a difference of two squares inside (form) |  |

**Levels:** L1 positive constants → L2 negative constants → L3 a ≠ 1, common factor first → L4 two methods in a row, two letters.
**Full problem** `B17.fp-fully`: "Factorise fully 3x³ − 12x" → B11.common-factor → B17.dots → B17.fully. **Answer:** 3x(x − 2)(x + 2).

### B18 Quadratic equations

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| B18.factor-solve | Solve by factorising | list(unordered, items=fraction(any)) | Gives the bracket's number as the root ((x − 3) → x = −3); divides by x and loses x = 0 |  |
| B18.sqrt-method | Square-root method, (x − a)² = b | list(unordered, items=typeByLevel[L1–2 fraction(any) ; L3–4 template(kind=expr, pattern="_ + _√_")]) | Forgets ± (gives one root) |  |
| B18.complete-square | Complete the square: a(x + p)² + q | template(kind=expr, pattern="_(x + _)² + _") | Uses p = b instead of b/2; sign of q wrong; forgets to take out a | [shared] → Laplace transforms |
| B18.formula | Quadratic formula | typeByLevel[L1–3 list(unordered, items=decimal(sf=3)) ; L4 list(unordered, items=template(kind=expr, pattern="(_ + _√_)/_"))] | Writes −b² for (−b)²; divides only the √ part by 2a | [shared] → characteristic equations |
| B18.discriminant | Discriminant b² − 4ac: number and type of roots | parts[(a) b² − 4ac: integer ; (b) choice(single, options={2 real roots / 1 repeated root / no real roots})] | (a) uses b instead of b²; (a) works out b² + 4ac | [shared] [EE] → over-, critically and under-damped circuits |
| B18.turning-point | Turning point (vertex) and line of symmetry | point | Sign of the x-coordinate wrong; uses −b/a instead of −b/2a |  |
| B18.sketch | Sketch a parabola from its key features | graph-input(place="vertex + one point", match=parabola, fallback=parts[(a) vertex: point ; (b) another point on the curve: point]) | Draws ∪ when a < 0; puts the y-intercept at the vertex |  |
| B18.form-solve | Form and solve a quadratic from a context (areas, projectiles) | decimal(sf=3) | Keeps the negative root as a length |  |

**Levels:** L1 a = 1, whole roots → L2 negative roots, a ≠ 1 → L3 surd and decimal roots, completing the square with a ≠ 1 → L4 context, damping-type word problem (from the sign of the discriminant).
**Full problem** `B18.fp-complete-square`: "Solve 2x² − 8x − 16 = 0 by completing the square. Give exact answers" → B11.common-factor (2(x² − 4x − 8)) → B18.complete-square ((x − 2)² − 12) → B18.sqrt-method (x − 2 = ±√12) → A8.surd-simplify. **Answer:** x = 2 ± 2√3.

### B19 Quadratic inequalities and non-linear simultaneous equations

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| B19.quad-ineq | Solve a quadratic inequality | interval | Gives "between the roots" when it should be outside; doesn't account for a < 0 | Shared interval keypad |
| B19.quad-ineq-graph | Read the solution from a graph | interval | Reads the y-values instead of the x-values | Figure: parabola |
| B19.line-quadratic | A line and a quadratic | list(unordered, items=point) | Pairs each x-value with the other solution's y-value; gives the x-values as points (x, 0) |  |
| B19.line-circle | A line and a circle x² + y² = r² | list(unordered, items=point) | Squares the bracket wrongly ((x + 2)² = x² + 4) |  |
| B19.tangency | Does a line cross, touch or miss a curve? (use the discriminant) | choice(single) | Uses the original equation's coefficients instead of the combined one | uses B18.discriminant |

**Levels:** L1 roots given in factored form → L2 factorise first → L3 a < 0, circle cases → L4 find k so a line is a tangent.
**Full problem** `B19.fp-line-circle`: "Find where y = x + 1 meets x² + y² = 13" → B19.line-circle → B18.factor-solve → B11.substitute. **Answer:** (2, 3) and (−3, −2).

### B20 Algebraic fractions

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| B20.simplify | Simplify by factorising and cancelling | expression(simplified) | Cancels terms, not factors ((x + 3)/3 = x) |  |
| B20.mult-div | Multiply and divide | expression(simplified) | Forgets to flip when dividing |  |
| B20.add-sub | Add and subtract (as one fraction) | expression(simplified) | Adds the bottoms (1/x + 1/y → 2/(x + y)); subtracts only the first term of a whole top (… − (x − 1) → … − x − 1) | uses A3.common-denom |
| B20.solve | Solve equations with algebraic fractions | list(unordered, items=fraction(any)) | Keeps a root that makes a bottom zero |  |
| B20.parallel-resistors | Parallel resistors: 1/R = 1/R₁ + 1/R₂, so R = R₁R₂/(R₁ + R₂) | decimal(sf=3, unit="Ω") | Adds R₁ + R₂; forgets the final flip (gives 1/R) | [EE] [shared] |

**Levels:** L1 number bottoms → L2 single-letter bottoms → L3 quadratic bottoms → L4 equations and three-resistor networks.
**Full problem** `B20.fp-solve`: "Solve 2/(x − 1) + 3/(x + 2) = 2" → B20.add-sub → B17.quad-a (2x² − 3x − 5 = (2x − 5)(x + 1)) → B18.factor-solve → B20.solve (neither root makes a bottom zero). **Answer:** x = 5/2 or x = −1.

### B21 Surds and fractional indices

Simplifying a single surd is **A8.surd-simplify**.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| B21.frac-index | Fractional indices: 8^(2/3), 16^(−3/4) | fraction(simplest) | 8^(2/3) = 16/3; ignores the minus sign | [shared] |
| B21.surd-add | Add and subtract surds | template(kind=expr, pattern="_√_") | Adds the numbers under the roots (√2 + √8 → √10) |  |
| B21.surd-mult | Multiply surds and expand brackets with surds | template(kind=expr, pattern="_ + _√_") | √a × √a = a²; (1 + √2)² = 1 + 2 |  |
| B21.rationalise | Rationalise k/√a | template(kind=expr, pattern="_√_ / _") | Multiplies only the top by √a | [shared] |
| B21.rationalise-conj | Rationalise k/(a + √b) with the conjugate | template(kind=expr, pattern="(_ + _√_) / _") | Multiplies by the same bracket instead of the conjugate; bottom worked out as a² + b | [shared] → complex division (C33.divide) |
| B21.radical-eq | Solve equations with square roots, rejecting false roots | list(unordered, items=fraction(any), special={no solution}) | Doesn't check, so keeps a false root; squares each term separately |  |

**Levels:** L1 small square factors → L2 two-term brackets → L3 conjugates, negative fractional indices → L4 mixed surd and index expressions, exact answers.
**Full problem** `B21.fp-rationalise`: "Write (3 + √5)/(2 − √5) in the form a + b√5" → B21.rationalise-conj → B21.surd-mult. **Answer:** −11 − 5√5.

### B22 Modulus (absolute value) equations and inequalities

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| B22.mod-eq | Solve ∣x − a∣ = b | list(unordered, items=fraction(any), special={no solution}) | Gives only the positive case |  |
| B22.mod-less | Solve ∣x − a∣ < b | interval | Gives "outside" instead of "between" |  |
| B22.mod-greater | Solve ∣x − a∣ > b | interval | Gives "between" instead of "outside" |  |
| B22.mod-graph | Graph y = ∣x − a∣ + k | graph-input(place="vertex + one point", match=abs, fallback=parts[(a) vertex: point ; (b) another point on the graph: point]) | Puts the vertex at (−a, k); draws ∧ instead of ∨ |  |

**Levels:** L1 ∣x∣ = b → L2 ∣x − a∣ → L3 ∣ax + b∣ → L4 x on both sides, one-line tolerance context.
**Full problem** `B22.fp-shaft`: "A shaft must be less than 0.05 mm from 25 mm. Write and solve the inequality for allowed lengths" → B22.mod-less. **Answer:** ∣x − 25∣ < 0.05, so (24.95, 25.05).

---
## C. Functions and Precalculus

### C23 Function basics

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| C23.evaluate | Evaluate f(a), including f(−2) and f(a + 1) | typeByLevel[L1–2 integer ; L3–4 expression(simplified)] | Works out f(a + 1) as f(a) + 1; squares a negative without brackets (f(−2) for x² → −4) |  |
| C23.solve-f | Solve f(x) = k (find the input) | list(unordered, items=fraction(any)) | Works out f(k) instead |  |
| C23.read-graph | Read f(a), and solve f(x) = k, from a graph | list(unordered, items=decimal(read)) | Swaps input and output; gives only one solution | Figure: function graph |
| C23.graph-shapes | Recognise standard graph shapes: y = x², x³, 1/x, √x, eˣ | choice(single) | Picks y = x² for y = x³; picks eˣ for 1/x | [shared] → Stage 2 calculus. Figure: function graphs |
| C23.domain | Domain of a standard function (√, 1/x, log) | interval | Includes the excluded point; uses ( for an included end | Shared interval keypad |
| C23.range | Range of known families only: line on an interval, quadratic, √, exponential, shifted 1/x | interval | For a quadratic, uses the end values and misses the vertex |  |
| C23.composite | Composite function f(g(x)): a value, then an expression | typeByLevel[L1–2 integer ; L3–4 expression(simplified)] | Does g(f(x)); multiplies f and g |  |
| C23.inverse | Inverse function | template(kind=expr, pattern="f⁻¹(x) = (_x + _)/_") | Gives 1/f(x); swaps x and y but doesn't rearrange |  |
| C23.chord-tangent | Rate of change from a curve: gradient of a chord (average rate) or of a drawn tangent (rate at a point) | decimal(sf=2) | Gives the y-value at the point instead of a gradient; uses the chord when the tangent is asked | [shared] → differentiation. uses B14.gradient-graph. Figure: curve with a chord or tangent through two labelled grid points |

**Levels:** L1 linear functions, read straight-line graphs → L2 quadratics, standard shapes → L3 fractions and roots, chords and tangents → L4 composite and inverse together, domain restrictions.
**Full problem** `C23.fp-composite`: "f(x) = 2x + 3, g(x) = x². Find fg(−2) and f⁻¹(11)" → C23.composite → C23.inverse → C23.evaluate. **Answer:** 11 and 4.

### C24 Graph transformations [shared]

Shared → time shifting f(t − a), scaling, and the shift theorems in Laplace transforms.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| C24.shift-up | y = f(x) + a: image of a point | point | Moves it sideways |  |
| C24.shift-side | y = f(x − a): image of a point | point | Moves it the wrong way (right for f(x + a)) |  |
| C24.stretch-up | y = af(x): image of a point | point | Stretches x instead of y |  |
| C24.stretch-side | y = f(ax): image of a point | point | Scales by a instead of 1/a |  |
| C24.reflect | y = −f(x) and y = f(−x) | point | Reflects in the wrong axis |  |
| C24.combined | Two transformations together | point | Applies them in the wrong order |  |
| C24.write-eq | Write the equation of a transformed graph | template(kind=boxes, pattern="y = _f(x − _) + _") | Sign of the shift inside the bracket | Figure: before and after graphs |

**Levels:** L1 one shift → L2 one stretch or reflection → L3 two transformations → L4 three, given as a graph.
**Full problem** `C24.fp-max`: "The graph y = f(x) has a maximum at (2, 5). Find the maximum of y = 3f(x + 1) − 2" → C24.shift-side → C24.stretch-up → C24.shift-up. **Answer:** (1, 13).

### C25 Special functions [shared]

Shared → step inputs in Laplace transforms, and symmetry in Fourier series.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| C25.piecewise-eval | Evaluate a piecewise function (a function with different rules on different intervals) | decimal(exact) | Uses the wrong piece at a boundary |  |
| C25.piecewise-graph | Draw a piecewise function | graph-input(place="each piece by its 2 end points, with open/closed ends", match=pieces, fallback=list(ordered, count=shown, items=parts[(a) left end: point ; (b) choice(single, options={open / closed}) ; (c) right end: point ; (d) choice(single, options={open / closed})])) | Swaps open and closed ends |  |
| C25.unit-step | Unit step u(t − a), and pulses written as u(t − a) − u(t − b) | typeByLevel[L1–2 decimal(exact, label="evaluate") ; L3–4 template(kind=expr, pattern="_u(t − _) + _u(t − _)", label="write a pulse")] | Puts the step at t = −a; adds when it should subtract | [EE] |
| C25.ramp | Ramp function r(t) = t·u(t): evaluate and shift | decimal(exact) | Gives a value before the ramp starts | [EE] |
| C25.even-odd | Even, odd or neither (from a formula or graph) | choice(single) | Calls any symmetric-looking graph even; tests only f(−x) = f(x), so calls an odd function neither |  |
| C25.period | Period of a periodic function (from a graph or formula) | typeByLevel[L1–2 decimal(exact, label="from a graph") ; L3–4 template(kind=expr, pattern="_π", label="from a formula")] | Gives half the period; gives the frequency |  |
| C25.modulus-graph | Graph y = ∣f(x)∣ from y = f(x) | choice(single) | Reflects in the y-axis instead of flipping the negative part | Figure: graph pair |
| C25.area-under | Area under a straight-line or piecewise graph (distance from a speed–time graph, charge from a current–time graph) | decimal(sf=3) | Uses a rectangle for a sloping piece (forgets the ½); multiplies the end values | [shared] → integration. [EE]. gate: needs D38. Figure: step and ramp graphs |

**Levels:** L1 two pieces, whole numbers → L2 three pieces, areas of rectangles and triangles under a graph → L3 steps and ramps combined → L4 write the formula for a given pulse or waveform.
**Full problem** `C25.fp-pulse`: "Write the pulse of height 5 from t = 2 to t = 6 using unit steps, then find its value at t = 4" → C25.unit-step → C25.piecewise-eval. **Answer:** 5u(t − 2) − 5u(t − 6); 5.

### C26 Exponential functions

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| C26.evaluate | Evaluate a·bˣ, including negative x | decimal(sf=3) | Works out (ab)ˣ; b⁻ˣ as −bˣ |  |
| C26.growth-decay | Growth factor from a percentage (5% decay → × 0.95) | decimal(exact) | Uses 0.05; uses 1.05 for decay | uses A5.multiplier |
| C26.model | Build a model y = a·bˣ from two facts | template(kind=expr, pattern="y = _ × _^x") | Uses the second value as a |  |
| C26.e-continuous | The number e and continuous growth, A = Pe^(rt) | decimal(sf=3) | Works out e^r × t; uses the percentage as r (5 instead of 0.05) | [shared] |
| C26.graph | Key features of y = a·bˣ and y = e^(kx): y-intercept, asymptote, growth or decay | choice(single) | Puts the asymptote at y = a | Figure: exponential graph |

**Levels:** L1 whole-number bases, positive x → L2 decimals, negative x → L3 e and building models → L4 context (population, cooling, compound interest by formula).
**Full problem** `C26.fp-depreciation`: "A machine loses 12% of its value each year. It cost £18 000. Write a model and find its value after 5 years, to the nearest pound" → C26.growth-decay → C26.model → C26.evaluate. **Answer:** y = 18 000 × 0.88ˣ; £9 499.

### C27 Logarithms [shared]

Shared → Bode plots, ln in solving circuits, and log scales.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| C27.convert | Log form ↔ index form | template(kind=boxes, pattern={"log_(_) _ = _" / "_^_ = _"}) | Multiplies base and answer (log₂ 8 = 16) |  |
| C27.evaluate | Evaluate a log exactly (including fraction and negative answers) | fraction(simplest) | log₂(1/8) = 1/3 |  |
| C27.laws | Log laws: combine into one log, or split up | template(kind=expr, pattern="log _") | log(a + b) = log a + log b; log a ÷ log b = log(a/b) |  |
| C27.change-base | Change of base | decimal(sf=4) | Divides the wrong way round |  |
| C27.ln | Natural log ln and eˣ as inverses | decimal(sf=3) | ln(e³) = e³; takes ln of a negative |  |
| C27.solve-exp | Solve aˣ = b and e^(kx) = c | decimal(sf=3) | Divides b by a; takes the log of one side only |  |
| C27.solve-log | Solve log equations, rejecting invalid roots | list(unordered, items=fraction(any)) | Keeps a root that makes a log's input negative |  |
| C27.doubling | Doubling time and half-life | decimal(sf=3) | Uses 2 instead of ln 2 |  |
| C27.log-scale | Read a log (semilog) axis: decades and values between grid lines | decimal(sf=2) | Treats the axis as evenly spaced (halfway between 10 and 100 = 55, not 31.6) | [EE] → Bode plots. Figure: log axis |
| C27.log-linear | Straight-line models from log graphs (log y against x, or log y against log x) | template(kind=boxes, pattern={"y = _ × _^x" / "y = _x^_"}) | Uses the gradient as b instead of 10^(gradient) |  |

**Levels:** L1 exact whole-number logs → L2 log laws, simple equations → L3 ln, change of base, invalid roots → L4 modelling from data and log graphs.
**Full problem** `C27.fp-solve-exp`: "Solve 3^(2x − 1) = 20, to 3 sf" → C27.solve-exp → C27.change-base. **Answer:** x = 1.86.

### C28 Exponentials and logs in circuits [EE] [shared]

Shared → transient analysis and amplifier gain in Stages 2 and 3. Here τ (tau) is the **time constant**: the time for a charging circuit to reach 63.2% of its final value.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| C28.tau | Time constant: τ = RC (resistor–capacitor) or τ = L/R (inductor–resistor), in seconds | decimal(sf=3, unit="s") | Treats µ as 10⁻³ (10 kΩ × 100 µF → 1 000 s instead of 1 s); uses R/L | uses A9.si-prefix |
| C28.charge | Charging: v = V(1 − e^(−t/τ)), also RL current rise i = I(1 − e^(−t/τ)) | decimal(sf=3) | Uses e^(−τ/t); forgets the "1 −" |  |
| C28.discharge | Discharging: v = V₀e^(−t/τ) | decimal(sf=3) | Uses the charging formula |  |
| C28.n-tau | Percentage of the final value after nτ (63.2% at 1τ, 86.5% at 2τ, 99.3% at 5τ) | decimal(dp=1) | Gives the discharge percentage for a charge question | Figure: charge curve with τ marks |
| C28.find-t | Time to reach a value: t = τ ln(V/(V − v)) for charging, t = τ ln(V₀/v) for discharging (half-way: t = τ ln 2) | decimal(sf=3) | Takes ln of the upside-down ratio (a negative time); uses log instead of ln | uses C27.ln |
| C28.db-power | Power ratio in decibels (dB): 10 log(P₂/P₁) | decimal(dp=1) | Uses 20 log |  |
| C28.db-voltage | Voltage or current ratio in dB: 20 log(V₂/V₁), across equal impedances | decimal(dp=1) | Uses 10 log |  |
| C28.db-inverse | dB back to a ratio; stages in a row add their dB | decimal(sf=3) | Multiplies dB values; divides by 20 for a power ratio |  |

**Levels:** L1 evaluate at t = τ, 2τ → L2 any t, prefixes → L3 find t, dB both ways → L4 multi-stage amplifiers, circuits with switching.
**Full problem** `C28.fp-charge-time`: "A 10 µF capacitor charges through 47 kΩ from 12 V. How long until it reaches 9 V?" → C28.tau (0.47 s) → C28.find-t (0.47 ln 4). **Answer:** 0.652 s.

### C29 Polynomial functions

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| C29.end-behaviour | End behaviour (what the graph does far left and far right) | choice(single) | Looks at the constant instead of the leading term; ignores the sign |  |
| C29.multiplicity | Zeros and multiplicity: for a named zero, its multiplicity and whether the graph crosses or touches | parts[(a) multiplicity: integer ; (b) choice(single, options={crosses / touches})] | Counts a repeated root once; says a double root crosses |  |
| C29.remainder | Remainder theorem: remainder when divided by (x − a) | integer | Works out f(−a) | [shared] |
| C29.factor-thm | Factor theorem: is (x − a) a factor? Find k so that it is | typeByLevel[L1–2 parts[(a) f(a): integer ; (b) choice(single, options={factor / not a factor})] ; L3–4 integer(label="k")] | Tests f(−a) | [shared] → poles and zeros |
| C29.factor-cubic | Factorise a cubic fully (find one root, divide, factorise) | template(kind=expr, pattern="(x + _)(x + _)(x + _)") | Stops after dividing | uses B16.long-division |
| C29.rational-root | Find a rational root | typeByLevel[L1–2 choice(single, label="which of these is a root?") ; L3–4 fraction(simplest)] | Tries only whole numbers; puts factors of the leading coefficient on top |  |
| C29.sketch | Sketch a polynomial from factored form | parts[(a) graph-input(place="zeros and y-intercept as points", match=points, fallback=list(unordered, items=point)) ; (b) end behaviour: choice(single)] | Wrong end behaviour for the sign of the leading term; crosses at a double root |  |

**Levels:** L1 cubics with whole roots given factored → L2 find one root by trial → L3 repeated roots, quartics → L4 find unknown coefficients from given facts.
**Full problem** `C29.fp-cubic`: "Show (x − 2) is a factor of x³ − 3x² − 4x + 12, factorise fully and solve" → C29.factor-thm → B16.long-division → C29.factor-cubic. **Answer:** (x − 2)(x − 3)(x + 2); x = 2, 3, −2.

### C30 Rational functions [shared]

Shared → poles (where a function blows up) in Laplace and filter analysis.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| C30.vertical | Vertical asymptotes | list(unordered, items=fraction(any)) | Includes a cancelled factor (that is a hole) |  |
| C30.horizontal | Horizontal asymptote (compare degrees) | template(kind=boxes, pattern="y = _") | Uses the constant terms; says none when degrees are equal |  |
| C30.slant | Slant (oblique) asymptote by division | template(kind=expr, pattern="y = _x + _") | Includes the remainder | uses B16.long-division |
| C30.holes | Holes (points removed by cancelling) | point | Puts the hole on the x-axis, as if the cancelled factor were a root ((x − 2) cancelled → (2, 0)); takes y from the top's other factor alone, leaving out the bottom |  |
| C30.intercepts | Intercepts | parts[(a) x-intercepts: list(unordered, items=fraction(any)) ; (b) y-intercept: fraction(any)] | Sets the bottom to zero for the x-intercept |  |
| C30.match-graph | Match a rational function to its graph | choice(single) | Matches on asymptotes but ignores sign | Figure: four graphs |

**Levels:** L1 one vertical asymptote → L2 horizontal asymptotes → L3 holes, slant asymptotes → L4 all features of one function.
**Full problem** `C30.fp-features`: "For f(x) = (x² − 1)/(x² − x − 2), find the asymptotes and the hole" → B17.quad-a1 → C30.holes → C30.vertical → C30.horizontal. **Answer:** hole (−1, 2/3); x = 2; y = 1.

### C31 Sequences, series and recurrence relations

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| C31.arith-term | Arithmetic sequence: nth term | template(kind=expr, pattern="_n + _") | Uses a + nd instead of a + (n − 1)d |  |
| C31.arith-sum | Arithmetic series: sum | integer | Counts the gaps instead of the terms (3, 6, …, 99 → 32 terms, not 33) |  |
| C31.geo-term | Geometric sequence: nth term | template(kind=expr, pattern="_ × _^(n − 1)") | Uses rⁿ instead of rⁿ⁻¹ |  |
| C31.geo-sum | Geometric series: sum | typeByLevel[L1–3 fraction(simplest) ; L4 decimal(sf=4)] | Uses (rⁿ − 1)/(1 − r), flipping the sign of the sum; uses rⁿ⁻¹ instead of rⁿ |  |
| C31.sum-infinity | Sum to infinity, and whether it exists (∣r∣ < 1) | fraction(simplest, special={doesn't exist}) | Uses the formula when ∣r∣ ≥ 1 | [shared] → Z-transforms |
| C31.quad-seq | nth term of a quadratic sequence | template(kind=expr, pattern="_n² + _n + _") | Uses the second difference as the n² coefficient (not half of it) |  |
| C31.sigma-eval | Evaluate a sum written with Σ (sigma) | typeByLevel[L1–2 integer ; L3–4 fraction(simplest)] | Miscounts terms (k = 0 to n is n + 1 terms) | [shared] → Fourier series |
| C31.sigma-fill | Write a sum in Σ form, starting at k = 1 | template(kind=boxes, pattern="Σ from k = 1 to _ of (_k + _)") | Off-by-one at the top | Only the k = 1 start is accepted, so the answer is unique |
| C31.recur-iterate | Work out terms of a recurrence relation uₙ₊₁ = a·uₙ + b | list(ordered, count=shown, items=decimal(exact)) | Index off by one; adds b before multiplying | [shared] → difference equations |
| C31.recur-limit | Limit (fixed point) of uₙ₊₁ = a·uₙ + b when ∣a∣ < 1: L = b/(1 − a) | fraction(simplest) | Uses b/(1 + a) |  |
| C31.recur-closed | Closed form uₙ = A·aⁿ + B for a first-order linear recurrence | template(kind=expr, pattern="_ × _^n + _") | Sets A = u₀ | [shared] → Z-transforms |

**Levels:** L1 whole numbers, first few terms → L2 sums and nth terms → L3 fractions, infinite sums, recurrences → L4 context (savings plans, loan balances, settling values).
**Full problem** `C31.fp-tank`: "A tank loses 10% of its water each hour and 20 litres are added. Starting from 100 litres, find the amount after 3 hours and the long-run amount" → C31.recur-iterate → C31.recur-limit. **Answer:** 110, 119, 127.1 litres; 200 litres.

### C32 Binomial expansion

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| C32.pascal | Rows of Pascal's triangle and binomial coefficients | list(ordered, items=integer) | Starts counting rows at 1 | uses F56.combinations |
| C32.expand | Expand (a + b)ⁿ for small whole n | expression(expanded) | Forgets to raise the coefficient in (2x)ᵏ | [shared] |
| C32.term | A single term, or the coefficient of xᵏ in (a + bx)ⁿ | integer | Leaves out bᵏ; uses the wrong k |  |
| C32.rational-n | (1 + x)ⁿ for fraction or negative n: first 3 terms, and when it is valid (∣x∣ < 1) | parts[(a) template(kind=expr, pattern="1 + _x + _x²") ; (b) validity: interval] | Uses nCr with non-whole n; gives validity ∣x∣ < n | [shared] → small-signal approximations |
| C32.approx | Use an expansion to estimate (√1.02, 1/0.98) | decimal(sf=4) | Picks x outside the valid range | [EE]. Accuracy: the approximations ruling in section 5 |

**Levels:** L1 n ≤ 4, coefficient 1 → L2 n ≤ 6, coefficients ≠ 1 → L3 specific terms, negative signs → L4 fractional n and approximations.
**Full problem** `C32.fp-estimate`: "Find the first three terms of (1 − 2x)^(−1/2), state when it is valid, and use it to estimate 1/√0.98 to 4 sf" → C32.rational-n → C32.approx (x = 0.01: 1 + 0.01 + 0.00015 = 1.01015). **Answer:** 1 + x + 1.5x², valid for ∣x∣ < ½; 1.010.

### C33 Complex numbers: algebra [shared]

Polar form needs trig, so it comes later in **E55**. Here, complex numbers are written a + bj (EE) or a + bi (math).

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| C33.powers-j | Powers of j (or i) | choice(single, options={1 / j / −1 / −j}) | j² = 1; uses the power mod 2 instead of mod 4 |  |
| C33.add-sub | Add and subtract | complex(rect) | Adds real to imaginary |  |
| C33.multiply | Multiply | complex(rect) | Uses j² = +1; multiplies real × real and imaginary × imaginary only |  |
| C33.conjugate | Complex conjugate | complex(rect) | Changes the sign of the real part |  |
| C33.divide | Divide (multiply top and bottom by the conjugate) | complex(rect, exact) | Multiplies only the top by the conjugate | uses B21.rationalise-conj |
| C33.quad-roots | Complex roots of quadratics (negative discriminant) | list(unordered, items=complex(rect)) | Drops the j; forgets ± | uses B18.discriminant |
| C33.argand | Plot a + bj on an Argand diagram (complex plane) | graph-input(place="point", match=point, fallback=complex(rect)) | Swaps real and imaginary axes |  |
| C33.equate | Equate real and imaginary parts to find unknowns | list(ordered, count=shown, items=fraction(any)) | Equates real part to imaginary part |  |

**Levels:** L1 whole numbers, add and subtract → L2 multiply → L3 divide, roots of quadratics → L4 equations with unknowns in both parts.
**Full problem** `C33.fp-divide`: "Find (3 + 4j)/(1 − 2j) in the form a + bj" → C33.conjugate → C33.multiply → C33.divide. **Answer:** −1 + 2j.

### C34 Partial fractions [shared]

Shared → inverse Laplace transforms.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| C34.distinct | Distinct linear factors | template(kind=expr, pattern="_/(x + _) + _/(x + _)") | Covers up with x = −a instead of x = a for the bracket (x − a) |  |
| C34.repeated | A repeated linear factor | template(kind=expr, pattern="_/(x + _) + _/(x + _)² + _/(x + _)") | Leaves out the single-power term |  |
| C34.quadratic | A quadratic factor that can't be factorised | template(kind=expr, pattern="_/(x + _) + (_x + _)/(x² + _)") | Puts only a number over the quadratic |  |
| C34.improper | Top degree ≥ bottom degree: divide first | template(kind=expr, pattern="_ + _/(x + _) + _/(x + _)") | Skips the division | uses B16.long-division |

**Levels:** L1 two distinct factors, given factored → L2 factorise the bottom first → L3 repeated factors → L4 quadratic factors, improper.
**Full problem** `C34.fp-distinct`: "Express (5x + 1)/((x − 1)(x + 2)) in partial fractions" → C34.distinct. **Answer:** 2/(x − 1) + 3/(x + 2).

### C35 Matrices [shared]

Shared → circuit analysis, state-space and linear algebra in Stage 2.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| C35.add-scalar | Add matrices; multiply by a number | template(kind=matrix, pattern=matrix(fit)) | Multiplies only the first row |  |
| C35.size | Can two matrices be multiplied? Size of the product | template(kind=boxes, pattern="_ × _") | Checks rows of the first against rows of the second |  |
| C35.multiply | Multiply two matrices | template(kind=matrix, pattern=matrix(fit)) | Multiplies matching entries; does BA instead of AB |  |
| C35.identity | Identity matrix: check whether AB = I | choice(single) | Checks only the diagonal entries |  |
| C35.det2 | 2 × 2 determinant | integer | ad + bc |  |
| C35.det3 | 3 × 3 determinant (expand along the top row) | integer | Forgets the − sign on the middle term |  |
| C35.inverse2 | 2 × 2 inverse | template(kind=matrix, pattern=matrix(2×2)) | Doesn't swap a and d, or doesn't negate b and c; forgets 1/det |  |
| C35.solve-inverse | Solve a 2 × 2 system with the inverse matrix | list(ordered, count=shown, items=fraction(any)) | Multiplies in the wrong order (b·A⁻¹) |  |
| C35.cramer | Cramer's rule (a determinant method for solving systems) | list(ordered, count=shown, items=fraction(any)) | Replaces a row instead of a column | [EE] |
| C35.row-reduce | Row reduction (Gaussian elimination): the row after a given row operation, then the solution | parts[(a) template(kind=matrix, pattern=matrix(row)) ; (b) list(ordered, count=shown, items=fraction(any))] | Adds instead of subtracting (R₂ + 3R₁ for R₂ − 3R₁); writes the result into R₁ instead of R₂ |  |
| C35.transform | A 2 × 2 matrix as a transformation: image of a point | point | Uses the matrix as row × column the wrong way |  |

**Levels:** L1 2 × 2 whole numbers → L2 determinants and inverses → L3 3 × 3 determinants and row reduction → L4 3 × 3 systems in a one-line circuit context.
**Full problem** `C35.fp-row-reduce`: "Solve x + y + z = 6, 2x − y + z = 3, x + 2y − z = 2 by row reduction" → C35.row-reduce (R₂ − 2R₁ → [0 −3 −1 ∣ −9]; R₃ − R₁ → [0 1 −2 ∣ −4]; 3R₃ + R₂ → [0 0 −7 ∣ −21]) → B11.substitute (back-substitution). **Answer:** x = 1, y = 2, z = 3.

### C36 Numerical methods (introduction) [shared]

Shared → Stage 2 numerical methods. Newton–Raphson and the trapezium rule need calculus, so they start in Stage 2.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| C36.sign-change | Find the interval where a root lies (change of sign) | choice(single) | Picks an interval where the signs are the same |  |
| C36.bisection | One or two steps of bisection (halving the interval) | interval | Keeps the half where the signs are the same |  |
| C36.iteration | Fixed-point iteration xₙ₊₁ = g(xₙ) | decimal(dp=4) | Rounds each step before using it; substitutes into f instead of g |  |
| C36.interpolation | Linear interpolation from a table or two points | decimal(sf=3) | Interpolates from the nearest point only (uses its value); works out the ratio upside down | [EE] (reading data sheets) |

**Levels:** L1 polynomial functions, whole-number intervals → L2 1 dp intervals → L3 iteration to a given accuracy → L4 functions with roots and powers, iteration to 4 dp.
**Full problem** `C36.fp-iterate`: "Show the root of x³ − x − 3 = 0 lies between 1 and 2, then iterate xₙ₊₁ = ∛(xₙ + 3) from x₀ = 1.5 to 4 dp" → C36.sign-change (f(1) = −3, f(2) = 3) → C36.iteration. **Answer:** 1.6717.

---
## D. Geometry

All angle answers in strand D are `angle(deg)`, whole numbers unless stated. Every figure is drawn from real geometry, then labelled (see [section 8](#8-figures-and-graphs)).

### D37 Angles and lines

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| D37.types | Name the angle type (acute, right, obtuse, reflex) | choice(single) | Calls a reflex angle obtuse | Figure |
| D37.angle-facts | Angles on a line, around a point, vertically opposite, complementary (add to 90°), supplementary (add to 180°) | angle(deg) | Uses 180° for complementary; treats vertically opposite angles as supplementary | Figure. L1 line and point; L2 vertically opposite; L3–4 complementary and supplementary with algebra. gate: L3+ needs B12 |
| D37.parallel | Angles on parallel lines: alternate, corresponding, co-interior | angle(deg) | Treats co-interior angles as equal | Figure. gate: L3+ needs B12 |
| D37.triangle | Angles in a triangle, isosceles triangles, exterior angle = sum of the two opposite interior angles | angle(deg) | Takes the marked-unequal angle as one of the equal pair in an isosceles triangle | Figure. gate: L3+ needs B12 |
| D37.polygon-interior | Interior angle sum (n − 2) × 180°, and each interior angle of a regular polygon | angle(deg, dp=1) | Uses n × 180°; divides by n − 2 | gate: L3+ needs B12 |
| D37.polygon-exterior | Exterior angle of a regular polygon; number of sides from an angle | integer | Divides 180° by the angle instead of 360° |  |

**Levels:** L1 one fact, figure to scale → L2 two facts → L3 algebra in the angles (3x + 10; gated on B12) → L4 chains of 3+ facts, reason chosen from a list.
**Full problem** `D37.fp-parallel-isosceles`: "Find x in a figure with parallel lines and an isosceles triangle" (generated) → D37.parallel → D37.triangle (one box per angle). **Answer:** depends on the seed; each step box is checked.

### D38 Perimeter and area

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| D38.rect-tri | Area of rectangles and triangles | decimal(sf=3) | Forgets ½ for a triangle; uses the slanted side as the height |  |
| D38.para-trap | Area of parallelograms and trapeziums (US: trapezoids) | decimal(sf=3) | Forgets ½ in the trapezium formula; uses the slanted side |  |
| D38.perimeter | Perimeter of polygons and compound shapes (find missing sides first) | decimal(sf=3) | Includes inside edges; leaves out the side that had to be worked out |  |
| D38.circumference | Circumference of a circle | typeByLevel[L1–3 decimal(sf=3) ; L4 template(kind=expr, pattern="_π")] | Uses πr; uses the radius in πd |  |
| D38.circle-area | Area of a circle | typeByLevel[L1–3 decimal(sf=3) ; L4 template(kind=expr, pattern="_π")] | Uses the diameter in πr²; uses 2πr; works out (πr)² |  |
| D38.composite | Area of compound shapes (cut-outs, semicircles) | decimal(sf=3) | Counts an overlap twice; uses a full circle instead of a semicircle | Figure |
| D38.cross-section | Conductor cross-section area from its diameter, in mm² | decimal(sf=3, unit="mm²") | Uses the diameter as the radius | [EE] |
| D38.resistance | Resistance of a conductor: R = ρL/A (ρ = resistivity) | decimal(sf=3, unit="Ω") | Leaves A in mm² when ρ is in Ω·m; uses the diameter as the radius | [EE] [shared]. uses A9.area-units, B12.rearrange. gate: L4+ needs B12 (find L or the diameter) |

**Levels:** L1 whole numbers, single shapes → L2 decimals, circles → L3 compound shapes, reverse problems (radius from area) → L4 exact answers in π, cable problems.
**Full problem** `D38.fp-wire`: "A copper wire 50 m long has diameter 1.38 mm. ρ = 1.72 × 10⁻⁸ Ω·m. Find its resistance" → D38.cross-section (1.50 mm²) → A9.area-units → D38.resistance (0.575 Ω; 0.573 Ω, worked from the 1.50 shown, is also accepted). **Answer:** 0.575 Ω.

### D39 Volume and surface area

Solids are drawn in a fixed oblique view with hidden edges dashed. Cones and pyramids always label **both** the vertical height and the slant height when both could be used.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| D39.vol-prism | Volume of prisms (including cuboids; US: rectangular prisms) and cylinders | decimal(sf=3) | Uses the side area instead of the cross-section; uses the diameter | Figure |
| D39.sa-prism | Surface area of prisms and cylinders | decimal(sf=3) | Leaves out one end face; writes the curved part of a cylinder as 2πr² | Figure |
| D39.vol-cone-pyramid | Volume of cones and pyramids (⅓ × base × height) | decimal(sf=3) | Forgets ⅓; uses the slant height | Figure |
| D39.sa-cone-pyramid | Surface area of cones (curved part πrl) and pyramids | decimal(sf=3) | Uses the vertical height for l; forgets the base | Figure |
| D39.vol-sphere | Volume of spheres and hemispheres | decimal(sf=3) | Uses the diameter; forgets to halve for a hemisphere |  |
| D39.sa-sphere | Surface area of spheres and hemispheres | decimal(sf=3) | Leaves out the flat face of a hemisphere |  |

**Levels:** L1 cuboids and cylinders, whole numbers → L2 cones and pyramids → L3 spheres, reverse problems (radius from volume) → L4 compound solids, unit changes.
**Full problem** `D39.fp-tank`: "A cylindrical tank 1.2 m across and 2 m high is topped with a hemisphere. Find its capacity in litres, to 3 sf" → D39.vol-prism → D39.vol-sphere → A9.volume-units. **Answer:** 2 710 litres.

### D40 Pythagoras

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| D40.hypotenuse | Find the longest side (hypotenuse) | typeByLevel[L1 integer ; L2 decimal(sf=3) ; L3 template(kind=expr, pattern="_√_") ; L4 decimal(sf=3)] | Adds the sides without squaring; forgets the square root | Figure |
| D40.leg | Find a shorter side | typeByLevel[L1 integer ; L2 decimal(sf=3) ; L3 template(kind=expr, pattern="_√_") ; L4 decimal(sf=3)] | Adds the squares instead of subtracting | Figure |
| D40.is-right | Is the triangle right-angled? (the converse) | parts[(a) sum of the squares of the two shorter sides: integer ; (b) longest side squared: integer ; (c) choice(single, options={yes / no})] | Uses the longest side as one of the two "shorter" sides |  |
| D40.3d | Pythagoras in 3D (diagonal of a cuboid) | decimal(sf=3) | Uses only two of the three dimensions | Figure |

**Levels:** L1 whole-number (Pythagorean) triples → L2 decimal answers → L3 exact surd answers, isosceles triangles → L4 3D, multi-step.
**Full problem** `D40.fp-rod`: "Find the longest rod that fits in a 30 cm × 40 cm × 120 cm box" → D40.hypotenuse (50) → D40.3d. **Answer:** 130 cm.

### D41 Coordinate geometry and circles

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| D41.distance | Distance between two points | typeByLevel[L1–2 decimal(sf=3) ; L3–4 template(kind=expr, pattern="_√_")] | Adds the differences without squaring |  |
| D41.midpoint | Midpoint | point | Subtracts instead of adds |  |
| D41.perp-bisector | Perpendicular bisector of two points | template(kind=expr, pattern="y = _x + _") | Uses the gradient of the segment, not the perpendicular | uses B14.parallel-perp |
| D41.circle-eq | Equation of a circle from its centre and radius | template(kind=boxes, pattern="(x − _)² + (y − _)² = _") | Uses r instead of r²; wrong sign for the centre |  |
| D41.centre-radius | Centre and radius from x² + y² + ax + by + c = 0 (complete the square) | parts[(a) centre: point ; (b) radius: typeByLevel[L1–2 integer ; L3–4 template(kind=expr, pattern="_√_")]] | Takes the centre's signs from the equation unchanged; forgets to subtract the added squares | uses B18.complete-square |
| D41.tangent | Tangent to a circle at a point | template(kind=expr, pattern="y = _x + _") | Uses the radius's gradient instead of the perpendicular |  |

**Levels:** L1 whole numbers, first quadrant → L2 negatives → L3 fractions, completing the square → L4 tangents and intersections combined.
**Full problem** `D41.fp-circle`: "A circle has diameter from (−1, 2) to (5, 10). Find its equation" → D41.midpoint (centre (2, 6)) → D41.distance (centre to (5, 10): radius 5) → D41.circle-eq. **Answer:** (x − 2)² + (y − 6)² = 25.

### D42 Similarity and congruence

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| D42.scale-factor | Scale factor and a missing side in similar shapes | decimal(sf=3) | Uses the difference of lengths, not the ratio | Figure |
| D42.similar-triangles | Missing side in nested or crossed similar triangles | decimal(sf=3) | Uses the length of the small triangle's extra piece instead of the whole side | Figure |
| D42.area-volume-sf | Area and volume from the length scale factor (k² and k³) | decimal(sf=3) | Uses k for area |  |
| D42.length-from-ratio | Length scale factor from an area or volume ratio | decimal(sf=3) | Doesn't take the square or cube root |  |
| D42.congruence | Which test shows congruence: SSS, SAS, ASA, RHS (S = side, A = angle, R = right angle, H = hypotenuse) | choice(single) | Picks SSA or AAA, which don't prove congruence | Figure |

**Levels:** L1 whole-number scale factors → L2 fraction scale factors → L3 nested triangles, area ratios → L4 volume ratios in context.
**Full problem** `D42.fp-bottles`: "Two similar bottles hold 250 ml and 2 l. The small one is 12 cm tall. How tall is the large one?" → D42.length-from-ratio → D42.scale-factor. **Answer:** 24 cm.

### D43 Arcs, sectors and radians

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| D43.deg-rad | Degrees ↔ radians | typeByLevel[L1–2 template(kind=expr, pattern="(_/_)π", label="degrees → radians, multiples of 15°") ; L3 angle(deg, dp=1, label="radians → degrees") ; L4 decimal(sf=3, label="any angle → radians")] | Multiplies by 180/π the wrong way | [shared] |
| D43.arc-length | Arc length (degrees, and s = rθ in radians) | typeByLevel[L1–2 decimal(sf=3) ; L3 template(kind=expr, pattern="_π") ; L4 decimal(sf=3)] | Uses degrees in s = rθ | Figure |
| D43.sector-area | Sector area (degrees, and ½r²θ in radians) | typeByLevel[L1–2 decimal(sf=3) ; L3 template(kind=expr, pattern="_π") ; L4 decimal(sf=3)] | Uses ½rθ; uses degrees in the radian formula | Figure |
| D43.reverse | Find the angle or radius from an arc length or area | decimal(sf=3) | Forgets to divide by the ½ |  |

**Levels:** L1 degrees, simple fractions of a circle → L2 radians → L3 exact answers, reverse problems → L4 perimeters of sectors, compound shapes.
**Full problem** `D43.fp-sector`: "A sector has radius 8 cm and area 40 cm². Find the angle in radians and the perimeter" → D43.reverse → D43.arc-length → D38.perimeter. **Answer:** 1.25 rad; 26 cm.

### D44 Circle theorems

Questions ask you to find an angle, which is checkable. Proving the theorems is left out.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| D44.centre | Angle at the centre is twice the angle at the edge (circumference) | angle(deg) | Halves when it should double | Figure. gate: L4+ needs B12 |
| D44.semicircle | Angle in a semicircle is 90° | angle(deg) | Doesn't spot the diameter, so uses the triangle sum without the 90° | Figure. gate: L4+ needs B12 |
| D44.same-segment | Angles in the same segment are equal | angle(deg) | Uses the angle from the other segment (180° − the angle) | Figure. gate: L4+ needs B12 |
| D44.cyclic-quad | Opposite angles of a cyclic quadrilateral (four corners on a circle) add to 180° | angle(deg) | Treats opposite angles as equal; uses adjacent angles | Figure. gate: L4+ needs B12 |
| D44.tangent | Tangent meets radius at 90°; two tangents from a point are equal | typeByLevel[L1–2 angle(deg) ; L3–4 decimal(sf=3, label="tangent length")] | Forgets the 90°; gives the radius as the tangent length | Figure. gate: L3+ needs D40. gate: L4+ needs B12 |
| D44.alt-segment | Alternate segment theorem (angle between tangent and chord equals the angle in the opposite segment) | angle(deg) | Picks the angle in the wrong segment | Figure. gate: L4+ needs B12 |
| D44.which-theorem | Which theorem gives this angle? | choice(single) | Names a theorem that gives the right number by chance |  |

**Levels:** L1 one theorem, labelled → L2 one theorem plus a triangle fact → L3 two theorems → L4 chains with algebra (gated on B12) and the reason chosen at each step.
**Full problem** `D44.fp-tangent-cyclic`: "Find angle x in a figure with a tangent and a cyclic quadrilateral" (generated) → D44.tangent → D44.cyclic-quad → D37.triangle (one box per step, each with a reason chosen). **Answer:** depends on the seed.

### D45 Transformations

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| D45.translate | Translate by a column vector | point | Moves x by the y-value | Figure: grid |
| D45.reflect | Reflect in the axes, y = x, y = −x, or x = a | point | Mixes up y = x and y = −x; reflects in the wrong axis | Figure: grid |
| D45.rotate-origin | Rotate 90°, 180°, 270° about the origin | point | Turns clockwise instead of anticlockwise | Figure: grid |
| D45.rotate-point | Rotate about any point | point | Rotates about the origin anyway | Figure: grid |
| D45.enlarge | Enlargement (US: dilation) from a centre, including fraction and negative scale factors | point | Measures from the origin instead of the centre | Figure: grid |
| D45.describe | Describe a single transformation (type, then its details) | parts[(a) type: choice(single, options={translation / reflection / rotation / enlargement}) ; (b) details: template(kind=boxes, pattern={"vector (_, _)" / "mirror line _" / "_° {clockwise / anticlockwise} about (_, _)" / "scale factor _, centre (_, _)"})] | (a) calls a rotation a reflection; (b) gives the centre of a rotation or enlargement as (0, 0) | Figure: grid |

**Levels:** L1 translations and reflections in the axes → L2 rotations about the origin → L3 any centre, enlargements → L4 two transformations, then describe the single one that matches.
**Full problem** `D45.fp-combined`: "Reflect triangle A in y = x, then rotate it 90° clockwise about the origin. Describe the single transformation that maps A to the result" → D45.reflect → D45.rotate-origin → D45.describe. **Answer:** reflection in the x-axis.

---
## E. Trigonometry, Vectors and Phasors

Trig needs angle conventions; they are in [Conventions](#5-conventions-and-marking-rulings). Calculator-mode mistakes (degrees vs radians) are a common mistake wherever both could apply.

### E46 Right-angled triangle trigonometry

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| E46.choose-ratio | Choose sin, cos or tan (SOH-CAH-TOA: Sin = Opposite/Hypotenuse, Cos = Adjacent/Hypotenuse, Tan = Opposite/Adjacent) | choice(single) | Labels opposite and adjacent from the wrong angle | Figure. Choice drill, so it needs more correct answers to count as learned |
| E46.missing-side | Find a missing side | decimal(sf=3) | Multiplies instead of divides when the unknown is on the bottom; calculator in radians | Figure |
| E46.missing-angle | Find a missing angle | angle(deg, dp=1) | Uses sin instead of sin⁻¹; calculator in radians | Figure |
| E46.elevation | Angles of elevation and depression | decimal(sf=3) | Puts the angle of depression at the wrong corner | Figure |
| E46.bearings | Bearings: read from a figure, and back bearings | angle(deg, bearing) | Measures anticlockwise; finds the back bearing by subtracting from 360° | Figure |
| E46.bearing-distance | Bearing-and-distance journeys: how far north and east | list(ordered, count=shown, items=decimal(sf=3), labels={north / east}) | Swaps sin and cos for the east part |  |
| E46.power-triangle | Power triangle: S² = P² + Q², pf = cos φ = P/S, with units W, var, VA | decimal(sf=3) | S = P + Q; pf = Q/S | [EE] [shared]. Figure |
| E46.pf-correction | Reactive power needed to raise the power factor from one value to another (Levels 3–4) | decimal(sf=3, unit="kvar") | Subtracts the power factors instead of the Q values | [EE] |

**Levels:** L1 whole-number sides, find a side → L2 find an angle → L3 two triangles in one figure → L4 bearings journeys, power-factor correction, stories.
**Full problem** `E46.fp-pf-correction`: "A 50 kW load has power factor 0.8 lagging. Find S and Q, then the kvar needed to raise pf to 0.95" → E46.power-triangle → E46.pf-correction. **Answer:** 62.5 kVA, 37.5 kvar; 21.1 kvar.

### E47 Unit circle and exact values

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| E47.exact | Exact values of sin, cos and tan at 0°, 30°, 45°, 60°, 90° | template(kind=expr, pattern="_√_/_", special={undefined}) | Swaps sin 30° and cos 30°; gives cos 0° as 0 | [shared] |
| E47.reference | Reference angle (the acute angle to the x-axis) | angle(deg) | Measures to the y-axis | Figure: unit circle |
| E47.cast | Sign of sin, cos and tan in each quadrant (CAST: the positive one in each quadrant, anticlockwise from the 4th: Cos, All, Sin, Tan) | choice(single) | Gives cos as positive in quadrant II |  |
| E47.any-angle | Exact value at any multiple of 30° or 45°, in degrees or radians | template(kind=expr, pattern="_√_/_", special={undefined}) | Gives the reference angle's value without the quadrant's sign |  |
| E47.reciprocal | sec, cosec (csc) and cot: sec = 1/cos, cosec = 1/sin, cot = 1/tan | typeByLevel[L1–3 template(kind=expr, pattern="_√_/_", special={undefined}) ; L4 decimal(sf=3)] | sec = 1/sin | [shared] |
| E47.small-angle | Small-angle approximations (radians): sin θ ≈ θ, tan θ ≈ θ, cos θ ≈ 1 − θ²/2 | decimal(sf=4) | Uses degrees; cos θ ≈ 1 − θ | [shared] |
| E47.graphs | Graphs of y = sin x, cos x and tan x: shape, period, zeros and asymptotes | choice(single) | Gives tan x a period of 360°; puts the asymptotes of tan x at 0° and 180° | Figure: trig graphs |

**Levels:** L1 first quadrant, degrees → L2 all quadrants, trig graphs → L3 radians, reciprocal functions → L4 mixed expressions (exact value of sin 150° × sec 300°).
**Full problem** `E47.fp-sum`: "Find the exact value of cos 210° + sin 330°" → E47.reference → E47.cast → E47.any-angle (one box per term) → final box, template ((_ + _√_)/_). **Answer:** (−1 − √3)/2.

### E48 Inverse trig and quadrants [shared]

Getting the quadrant right is the most common error when converting to polar form, so this has its own topic.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| E48.principal | Principal value of arcsin, arccos, arctan | typeByLevel[L1–2 angle(deg, range=principal) ; L3–4 angle(rad, sf=3, range=principal)] | Gives an angle outside the range (arcsin(−½) = 330°); arccos(−½) = −60° |  |
| E48.second-angle | The other angle in [0°, 360°) with the same sin or cos | angle(deg, dp=1) | Uses 180° − θ for cos (should be 360° − θ) |  |
| E48.atan2 | Angle of the point (x, y) in any quadrant | angle(deg, dp=1, range="(−180°, 180°]") | Uses arctan(y/x) alone, so x < 0 lands in the wrong quadrant; gives 0° to 360° | [shared] → phasors, vectors |
| E48.from-ratio | Given sin A = 3/5 and A's quadrant, find cos A and tan A | fraction(simplest) | Wrong sign for the quadrant |  |

**Levels:** L1 exact values in quadrant I → L2 negative inputs → L3 all quadrants, radians → L4 mixed with vectors and complex numbers.
**Full problem** `E48.fp-angle`: "Find the angle of the point (−3, −4)" → E47.reference → E48.atan2. **Answer:** −126.9°.

### E49 Sine waves [EE] [shared]

Shared → AC circuit analysis and signals. In v(t) = Vₘ sin(ωt + φ): Vₘ is the peak, ω (omega) is the angular frequency in rad/s, and φ (phi) is the phase angle.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| E49.read-eq | Read the amplitude (peak) and the DC offset (a steady direct-current part) from an equation | list(ordered, count=shown, items=decimal(sf=3), labels={amplitude / offset}) | Includes the offset in the amplitude; gives the peak value as the offset |  |
| E49.peak-rms | Peak ↔ peak-to-peak ↔ RMS: Vrms = Vₘ/√2; half-cycle average 2Vₘ/π | decimal(sf=3) | Divides by 2 for RMS; uses peak-to-peak in Vₘ/√2 |  |
| E49.period-freq | T = 1/f and ω = 2πf, all directions | decimal(sf=3, unit=shown) | ω = f/(2π); takes ω as the frequency in Hz; ms vs s | uses A9.si-prefix |
| E49.phase-shift | Phase angle φ: time shift −φ/ω; leading or lagging | parts[(a) time shift: decimal(sf=3, unit="s") ; (b) choice(single, options={leads / lags})] | Gives +φ/ω (shift the wrong way); uses φ in degrees with ω in rad/s |  |
| E49.read-graph | Read Vₘ, T and offset from a waveform graph | list(ordered, count=shown, items=decimal(read), labels={Vₘ / T / offset}) | Reads peak-to-peak as amplitude; reads half a period as T | Figure: waveform |
| E49.write-eq | Write v(t) from Vₘ, f and φ | template(kind=boxes, pattern="v = _ sin(_t + _)") | Uses f instead of ω; φ in degrees |  |
| E49.instant | Instantaneous value v(t) at a given time | decimal(sf=3) | Calculator in degrees |  |
| E49.phase-diff | Phase difference between two waves, in degrees and as a time; which leads | parts[(a) angle(deg) ; (b) decimal(sf=3, unit="s") ; (c) which wave leads: choice(single)] | Subtracts in the wrong order, so says the wrong wave leads | Figure: two waveforms |
| E49.sketch | Place a sine wave on axes | graph-input(place="peak, zero-crossing and period handles", match=sine, fallback=template(kind=boxes, pattern="v = _ sin(_t + _)")) | Shifts the wave the wrong way (uses +φ/ω) |  |

**Levels:** L1 sin(ωt), no phase → L2 phase in degrees → L3 phase in radians, two waves → L4 full waveform stories with RMS and time shifts.
**Full problem** `E49.fp-mains`: "v = 325 sin(100πt + π/6). Find the RMS value, the frequency, and the time shift" → E49.peak-rms → E49.period-freq → E49.phase-shift. **Answer:** 230 V; 50 Hz; −1.67 ms (leads).

### E50 Trig identities (as calculations)

Proving identities can't be auto-checked, so each identity is practised as a calculation with one right answer.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| E50.pythagorean | Use sin²θ + cos²θ = 1: find cos θ from sin θ and the quadrant | typeByLevel[L1–2 fraction(simplest) ; L3–4 template(kind=expr, pattern="_√_/_")] | Gives the positive root in every quadrant; uses sin θ + cos θ = 1 |  |
| E50.compound-exact | Sum and difference formulas: exact values like sin 75° | template(kind=expr, pattern="(_√_ + _√_)/_") | sin(A + B) = sin A + sin B | [shared] |
| E50.compound-given | sin(A + B) or cos(A − B) from given ratios and quadrants | fraction(simplest) | Uses cos A cos B − sin A sin B for cos(A − B) |  |
| E50.double | Double-angle formulas: sin 2A, cos 2A, tan 2A from sin A and the quadrant | fraction(simplest) | sin 2A = 2 sin A; wrong form of cos 2A | [shared] |
| E50.product-sum | Product to sum: write sin a cos b as ½[sin _ + sin _] | template(kind=expr, pattern="½[sin _x + sin _x]") | Adds instead of subtracting angles; loses the ½ | [EE] → AC power, mixing signals |
| E50.which | Which identity turns X into Y? | choice(single) | Picks the matching formula with the opposite sign in the middle |  |

**Levels:** L1 exact values from one formula → L2 given ratios in quadrant I → L3 other quadrants → L4 two identities in a row.
**Full problem** `E50.fp-double`: "sin A = 3/5, A obtuse. Find exactly cos A, sin 2A and cos 2A" → E50.pythagorean → E50.double (one box each). **Answer:** −4/5, −24/25, 7/25.

### E51 Harmonic form [EE] [shared]

Writing a sin θ + b cos θ as a single wave R sin(θ + α). This is how two sine waves of the same frequency are added in AC circuits. Shared → phasor-to-time conversion.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| E51.find-r | R = √(a² + b²) | typeByLevel[L1–2 decimal(sf=3) ; L3–4 template(kind=expr, pattern="_√_")] | R = a + b → D40.hypotenuse; forgets the square root → D40.hypotenuse |  |
| E51.find-alpha | α, with the right quadrant (tan α = b/a for R sin(θ + α)) | typeByLevel[L1–2 angle(deg, dp=1) ; L3–4 angle(rad, sf=3)] | Uses a/b; uses arctan(b/a) alone when a < 0 → E48.atan2 | uses E48.atan2 |
| E51.write | Write a sin θ + b cos θ as R sin(θ + α) or R cos(θ − α) | template(kind=boxes, pattern={"_ sin(θ + _)" / "_ cos(θ − _)"}) | Swaps a and b in tan α, giving 90° − α (3 sin θ + 4 cos θ → 5 sin(θ + 36.9°), not 53.1°) |  |
| E51.max-min | Maximum and minimum values and where they happen | parts[(a) maximum: decimal(sf=3) ; (b) where: angle(deg, dp=1)] | Gives the angle α instead of 90° − α |  |
| E51.solve | Solve a sin θ + b cos θ = c in a range | list(unordered, items=angle(deg, dp=1)) | Finds only one solution; forgets to subtract α |  |
| E51.add-waves | Add two sine waves of the same frequency | template(kind=boxes, pattern="_ sin(ωt + _)") | Adds the amplitudes directly |  |

**Levels:** L1 positive a and b, degrees → L2 one negative → L3 radians, solving → L4 two waves of different phase added, in a one-line circuit context.
**Full problem** `E51.fp-harmonic`: "Write 3 sin ωt + 4 cos ωt as R sin(ωt + α), α in radians, and find the peak value" → E51.find-r → E51.find-alpha → E51.write. **Answer:** 5 sin(ωt + 0.927); peak 5.

### E52 Trig equations

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| E52.basic | sin x = k, cos x = k, tan x = k in [0°, 360°) | list(unordered, items=angle(deg, dp=1)) | Gives only one solution; uses 180° + θ instead of 180° − θ for sin |  |
| E52.multiple | Multiple angles: sin 2x = k, cos(x − 30°) = k | list(unordered, items=angle(deg, dp=1)) | Doesn't widen the range before solving |  |
| E52.quadratic | Quadratic in a trig function: 2sin²x − sin x − 1 = 0 | list(unordered, items=angle(deg, dp=1)) | Keeps the impossible root (sin x = 2 gives an angle); solves only the first factor |  |
| E52.identity-sub | Use an identity first (cos²x = 1 − sin²x, tan = sin/cos) | list(unordered, items=angle(deg, dp=1)) | Uses cos²x = sin²x − 1; divides by sin x and loses the sin x = 0 roots |  |
| E52.general | General solution, given in boxes: the base angles in [0°, 360°) and the repeat period | template(kind=boxes, pattern="x = {_, _} + _n", unordered="1,2") | Period 180° for sin; misses the second base angle | Replaces typed general solutions |
| E52.radians | Solve in [0, 2π) | list(unordered, items=typeByLevel[L1–2 template(kind=expr, pattern="(_/_)π") ; L3–4 angle(rad, sf=3)]) | Gives degrees |  |

**Levels:** L1 exact values in degrees → L2 decimal answers, all quadrants → L3 multiple angles, quadratics → L4 identities and radians.
**Full problem** `E52.fp-identity`: "Solve 2cos²x + 3sin x = 3 for 0° ≤ x < 360°" → E52.identity-sub (2sin²x − 3sin x + 1 = 0) → B18.factor-solve → E52.basic. **Answer:** 30°, 90°, 150°.

### E53 Non-right-angled triangles

Triangles where two sides and a non-included angle are given (SSA: side, side, angle) can have two answers. The generators only make SSA triangles in **E53.ambiguous**; elsewhere they are rejected.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| E53.sine-side | Sine rule: missing side | decimal(sf=3) | Pairs a side with the wrong angle | Figure |
| E53.sine-angle | Sine rule: missing angle (one answer only) | angle(deg, dp=1) | Flips the fraction; calculator in radians | Figure |
| E53.ambiguous | Ambiguous case: how many triangles (0, 1 or 2), then each angle | parts[(a) how many triangles: choice(single, options={0 / 1 / 2}) ; (b) list(unordered, items=angle(deg, dp=1))] | Gives only the acute angle | Figure shows both triangles once answered |
| E53.cosine-side | Cosine rule: missing side | decimal(sf=3) | Works out (b² + c² − 2bc) cos A | Figure |
| E53.cosine-angle | Cosine rule: missing angle | angle(deg, dp=1) | Uses (a² − b² − c²)/(2bc) instead of (b² + c² − a²)/(2bc) | Figure |
| E53.area | Area = ½ab sin C | decimal(sf=3) | Uses an angle that isn't between the two sides | Figure |
| E53.choose-rule | Sine rule or cosine rule? | choice(single) | Picks the sine rule with no matching side–angle pair |  |
| E53.bearings | Bearing problems with non-right-angled triangles | parts[(a) distance: decimal(sf=3) ; (b) bearing: angle(deg, bearing, dp=1)] | Uses the bearing itself as the triangle's angle | uses E46.bearings |

**Levels:** L1 one rule, labelled figure → L2 pick the rule → L3 two steps, area → L4 bearings and ambiguous cases.
**Full problem** `E53.fp-ship`: "A ship sails 12 km on 040°, then 8 km on 100°. How far is it from the start and on what bearing?" → E53.bearings (angle at the turn 120°) → E53.cosine-side (17.4 km) → E53.sine-angle (23.4°; 23.5°, worked from the 17.4 shown, is also accepted) → E46.bearings. **Answer:** 17.4 km on 063.4°.

### E54 Vectors [shared]

Shared → forces, fields and electromagnetism. The cross product starts in Stage 2.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| E54.components | Resolve a vector into components (from size and angle) | vector(sf=3) | Swaps sin and cos |  |
| E54.size-direction | Size (magnitude) and direction from components | parts[(a) size: decimal(sf=3) ; (b) direction: angle(deg, dp=1, range="(−180°, 180°]")] | Uses arctan(y/x) alone, so x < 0 lands in the wrong quadrant → E48.atan2 | uses E48.atan2 |
| E54.add-sub | Add, subtract and scale column vectors | vector | Subtracts in the wrong order |  |
| E54.add-diagram | Add vectors on a diagram (tip to tail) | graph-input(place="vector head (tail fixed)", match=vector, fallback=vector) | Joins tail to tail | Figure: grid |
| E54.unit | Unit vector (size 1) | vector(sf=3) | Divides by the sum of components instead of the size |  |
| E54.size-3d | Size of a 3D vector | decimal(sf=3) | Leaves out the third component |  |
| E54.dot | Dot (scalar) product | integer | Gives a vector | [shared] |
| E54.angle-between | Angle between two vectors using the dot product | angle(deg, dp=1, range="[0°, 180°]") | Forgets to divide by both sizes |  |
| E54.line | Vector equation of a line r = a + tb: point for a given t, or t for a given point | typeByLevel[L1–2 vector(label="point for a given t") ; L3–4 fraction(any, label="t for a given point")] | Adds a and b before multiplying by t |  |

**Levels:** L1 2D, whole numbers → L2 sizes and directions → L3 3D, dot product → L4 forces in equilibrium (one-line context), lines.
**Full problem** `E54.fp-resultant`: "Forces of 10 N at 30° and 15 N at 120° act on a point. Find the resultant" → E54.components (×2) → E54.add-sub → E54.size-direction. **Answer:** 18.0 N at 86.3°.

### E55 Complex numbers: polar form and phasors [EE] [shared]

Comes after trig so polar form can use it. A **phasor** is a complex number that stands for a sine wave's size and phase. Shared → AC circuit analysis.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| E55.modulus | Modulus ∣z∣ (size) | typeByLevel[L1–2 decimal(sf=3) ; L3–4 template(kind=expr, pattern="_√_")] | Adds a and b → E54.size-direction; forgets the square root → E54.size-direction |  |
| E55.argument | Argument arg z (angle) in any quadrant | angle(deg, dp=1, range="(−180°, 180°]") | Uses arctan(b/a) alone for a negative real part → E48.atan2 | uses E48.atan2 |
| E55.rect-to-polar | Rectangular → polar (r∠θ) | complex(polar, sf=3, deg) | Uses arctan(b/a) alone (wrong quadrant) → E48.atan2; r = a + b |  |
| E55.polar-to-rect | Polar → rectangular | complex(rect, sf=3) | Swaps cos and sin |  |
| E55.euler | Euler form re^(jθ) ↔ r∠θ ↔ a + bj | typeByLevel[L1–2 complex(polar, rad, label="Euler → polar") ; L3–4 complex(rect, sf=3, label="Euler → rect")] | Uses degrees in the exponent |  |
| E55.mult-div | Multiply and divide in polar form | complex(polar, deg) | Multiplies the angles; adds the sizes |  |
| E55.de-moivre | Powers with De Moivre's theorem (zⁿ = rⁿ∠nθ) | complex(polar, deg) | Multiplies r by n |  |
| E55.roots-unity | Roots of unity; the three-phase operator a = 1∠120° | list(unordered, items=complex(polar, deg)) | Gives one root only; spaces the roots 360°/(n − 1) apart | [EE] |
| E55.phasor-add | Add phasors (convert, add parts, convert back) | complex(polar, deg) | Adds the sizes and the angles (10∠30° + 5∠−60° → 15∠−30°); converts back with arctan alone → E48.atan2 | uses E55.rect-to-polar |
| E55.phasor-diagram | Read a phasor diagram: by how much, then which leads | parts[(a) phase difference: angle(deg) ; (b) choice(single, options={leads / lags})] | Measures clockwise | Figure: phasor diagram |

**Levels:** L1 quadrant I, whole numbers → L2 all quadrants → L3 multiply, divide, Euler form → L4 phasor sums and three-phase problems.
**Full problem** `E55.fp-phasor-sum`: "Add 10∠30° V and 5∠−60° V. Give the result in polar form" → E55.polar-to-rect (×2) → C33.add-sub → E55.rect-to-polar. **Answer:** 11.2∠3.4° V.

---
## F. Statistics and Probability

### F56 Counting

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| F56.product-rule | Counting by multiplying choices (3 shirts × 4 trousers) | integer | Adds instead of multiplying |  |
| F56.factorial | Factorials, and simplifying n!/(n − 2)! | integer | Works out n!/(n − 2)! as 1/2!; 0! = 0 | [shared] → Taylor series |
| F56.permutations | Permutations nPr (order matters) | integer | Uses nCr |  |
| F56.combinations | Combinations nCr (order doesn't matter) | integer | Uses nPr; works out n!/r! | [shared] → binomial, probability |
| F56.repeats | Arrangements with repeated items (letters of LETTER) | integer | Doesn't divide for the repeats |  |

**Levels:** L1 small numbers, product rule → L2 factorials and nPr → L3 nCr, choosing which to use → L4 restrictions ("two people must sit together").
**Full problem** `F56.fp-team`: "A team of 4 is chosen from 6 engineers and 5 technicians. How many teams have exactly 2 engineers?" → F56.combinations (×2) → F56.product-rule. **Answer:** 15 × 10 = 150.

### F57 Averages and spread

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| F57.mean | Mean | decimal(dp=2) | Divides by the wrong count | [shared] |
| F57.median | Median | decimal(exact) | Doesn't sort first; for an even count, picks one middle value |  |
| F57.mode-range | Mode and range | list(ordered, count=shown, items=integer, labels={mode / range}) | Gives the largest value as the range; gives the highest frequency, not the value, as the mode |  |
| F57.freq-mean | Mean from a frequency table | decimal(dp=2) | Divides by the number of rows; adds the values without multiplying by frequency |  |
| F57.grouped-mean | Estimated mean from grouped data (using midpoints) | decimal(dp=2) | Uses the top of each class instead of the midpoint |  |
| F57.classes | Modal class, and the class containing the median | choice(single) | Picks the class with the widest range |  |
| F57.weighted-mean | Weighted mean | decimal(dp=2) | Takes the plain mean of the values |  |
| F57.sd | Standard deviation and variance (population σ; sample s only when stated) | decimal(sf=3) | Uses n − 1 when not asked (or n when asked for sample); forgets the square root (gives the variance) | [shared]. L1–2 ask for the variance; L3–4 the standard deviation |
| F57.quartiles | Quartiles and interquartile range (IQR) | list(ordered, count=shown, items=decimal(exact), labels={Q1 / Q3 / IQR}) | Includes the median in both halves when n is odd; doesn't sort first | Method in Conventions |
| F57.outliers | Outliers by the 1.5 × IQR rule | list(unordered, items=decimal(exact), special={none}) | Uses 1.5 × range |  |
| F57.compare | Compare two data sets using an average and a spread | choice(single) | Compares only the averages |  |

**Levels:** L1 5–7 whole-number values → L2 up to 15 values, frequency tables → L3 grouped data, standard deviation, quartiles → L4 compare and interpret, missing values ("the mean of 5 numbers is 12; four are …").
**Full problem** `F57.fp-resistors`: "For this frequency table of resistor readings, find the mean and the standard deviation" (generated) → F57.freq-mean → F57.sd. **Answer:** depends on the seed.

### F58 Data displays

Every chart in this list has a figure type in [section 8](#8-figures-and-graphs).

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| F58.bar | Read bar charts and pictograms | integer | Reads the bar to the left of the one asked; counts grid lines, ignoring the scale | Figure |
| F58.two-way | Complete a two-way table | integer | Adds across when the total is down |  |
| F58.pie | Pie charts: angle ↔ frequency | integer | Uses 100 instead of 360 | Figure |
| F58.histogram | Histograms with frequency density (frequency ÷ class width) | decimal(dp=2) | Uses bar height as the frequency; divides the wrong way | Figure |
| F58.cum-freq | Cumulative frequency: build the table, then read the median and quartiles from the graph the site draws | parts[(a) running totals: list(ordered, count=shown, items=integer) ; (b) list(ordered, count=shown, items=decimal(read), labels={Q1 / median / Q3})] | (a) copies the class frequencies instead of the running totals; (b) reads Q1 at n/2 instead of n/4 | Figure |
| F58.box-plot | Box plots: read the five values | list(ordered, count=shown, items=decimal(exact), labels={min / Q1 / median / Q3 / max}) | Reads the box ends as min and max | Figure |
| F58.scatter | Scatter graphs: type and strength of correlation | choice(single) | Says correlation proves cause | Figure |
| F58.best-fit | Line of best fit (drawn by the site): predict a value; is it safe (inside the data) or unsafe (outside)? | parts[(a) prediction: decimal(read) ; (b) choice(single, options={safe / unsafe})] | Trusts a prediction far outside the data | Figure |
| F58.regression | Regression line y = a + bx from given summary values; meaning of the correlation coefficient r | parts[(a) template(kind=boxes, pattern="y = _ + _x") ; (b) strength and direction of r: choice(single)] | Swaps a and b; reads r = −0.9 as weak | [shared] |
| F58.sampling | Sampling methods and bias (random, stratified, convenience) | choice(single) | Calls a convenience sample random |  |

**Levels:** L1 read one value → L2 complete a chart or table → L3 histograms with unequal widths, cumulative frequency → L4 compare two distributions, regression in a one-line context.
**Full problem** `F58.fp-cum-freq`: "From this grouped table, complete the cumulative frequency column and estimate the median and IQR" (generated) → F58.cum-freq → F57.quartiles. **Answer:** depends on the seed.

### F59 Probability [shared]

Shared → Stage 2 probability and reliability.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| F59.single | Probability of one event | fraction(any) | Uses favourable ÷ unfavourable |  |
| F59.complement | Probability it doesn't happen (complement): 1 − P | fraction(any) | Gives P itself |  |
| F59.sample-space | Sample space diagrams (two dice, two spinners) | fraction(any) | Counts 6 + 6 = 12 outcomes instead of 36 | Figure: grid |
| F59.relative-freq | Relative frequency (probability from an experiment) and expected frequency (n × P) | decimal(sf=3) | Divides by the number of times the event did not happen instead of the total number of trials |  |
| F59.venn | Venn diagrams and set notation (∩ = and, ∪ = or, A′ = not A) | fraction(any) | Counts the overlap twice | Figure |
| F59.or-rule | "Or": P(A ∪ B) = P(A) + P(B) − P(A ∩ B); mutually exclusive events (can't both happen) | fraction(any) | Forgets to subtract the overlap |  |
| F59.and-rule | "And" for independent events (one doesn't affect the other) | fraction(any) | Adds instead of multiplying |  |
| F59.tree | Tree diagrams, with and without replacement | fraction(any) | Doesn't reduce the total for "without replacement"; adds along branches | Figure |
| F59.conditional | Conditional probability P(A ∣ B) from tables, trees and the formula | fraction(any) | Divides by the whole total instead of P(B); gives P(B ∣ A) instead |  |
| F59.excl-vs-indep | Mutually exclusive or independent? (test with numbers) | parts[(a) P(A) × P(B): fraction(any) ; (b) choice(single, options={independent / not independent})] | Thinks mutually exclusive means independent |  |

**Levels:** L1 single events → L2 two events, "and" and "or" → L3 trees without replacement, Venn diagrams → L4 conditional probability in context (fault testing).
**Full problem** `F59.fp-fuses`: "A batch has 3 faulty fuses in 20. Two are picked without replacement. Find P(at least one faulty)" → F59.tree (P(none) = 17/20 × 16/19) → F59.complement. **Answer:** 27/95.

### F60 Probability distributions [shared]

Shared → Stage 2 statistics, reliability and noise.

| ID | Sub-skill | Answer | Common mistakes | Notes |
|---|---|---|---|---|
| F60.discrete-table | Discrete probability table: find a missing probability (they add to 1) | typeByLevel[L1–2 fraction(any) ; L3–4 decimal(exact)] | Makes the values add to 1 instead of the probabilities |  |
| F60.expected | Expected value E(X) = Σ x·P(x) | decimal(sf=3) | Averages the x-values | [shared] |
| F60.binomial-when | When does the binomial model fit? (fixed n, two outcomes, fixed p, independent trials) | choice(single) | Uses it when p changes (without replacement) |  |
| F60.binomial-exact | Binomial P(X = r) = nCr pʳ(1 − p)ⁿ⁻ʳ | decimal(dp=4) | Forgets nCr; swaps p and 1 − p | uses F56.combinations |
| F60.binomial-cumul | Binomial P(X ≤ r), P(X ≥ r) | decimal(dp=4) | P(X ≥ r) = 1 − P(X ≤ r) (off by one) |  |
| F60.binomial-mean-var | Binomial mean np and variance np(1 − p) | decimal(sf=3) | Gives the standard deviation for variance |  |
| F60.z-score | z-score z = (x − μ)/σ (μ = mean, σ = standard deviation) | decimal(dp=2) | Divides by the variance |  |
| F60.normal-prob | Normal distribution: P(X < x), P(X > x), P(a < X < b) | decimal(dp=4, normal) | Uses the wrong tail (gives 1 − p); subtracts the larger area from the smaller (a negative) | Figure: shaded normal curve |
| F60.normal-inverse | Normal distribution: find x for a given probability | decimal(sf=3) | Uses +z for a lower-tail probability |  |
| F60.normal-rule | 68–95–99.7 rule (share of data within 1, 2, 3 standard deviations) | decimal(dp=1, unit="%") | Uses 95% for one standard deviation |  |

**Levels:** L1 discrete tables, the 68–95–99.7 rule → L2 binomial exact, z-scores → L3 cumulative binomial, normal probabilities → L4 inverse normal, choosing the model, context (component tolerances, failure rates).
**Full problem** `F60.fp-resistor-spread`: "Resistor values are normal with mean 100 Ω and standard deviation 2 Ω. What share is outside 97–103 Ω?" → F60.z-score (±1.5) → F60.normal-prob (0.8664) → F59.complement. **Answer:** 0.1336.

---
## 7. Word problems

There are **100 story templates** in total. This is the whole count: templates written early (for example while the engine is built) count towards their topic's allocation below, not on top of it. Each template swaps in new numbers, names, objects and units every time, and lists the sub-skills it uses, so a wrong step still routes to the right drill.

Contexts are mixed: **everyday** (shopping, cooking, travel, sport, savings), **workplace** (maintenance schedules, manpower and billing, materials, shifts) and **engineering** (circuits, motors, cables, fuel, pumps). Engineering numbers are realistic so they build number sense: E12 resistor values (10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82), cable sizes 1.5, 2.5, 4 and 6 mm², 230 V / 50 Hz mains, power factors 0.7 to 0.95.

Only the 27 topics below have stories; each has at least 3. Templates are written alongside each strand's generators, not saved for the end. Every other topic uses bare questions, figures and one-line contexts ([section 4](#4-levels-1-to-4)).

| Strand | Topics with stories (templates each) | Templates |
|---|---|---|
| A | A1 (3), A3 (4), A4 (3), A5 (6, including discounts and tax), A6 (5), A8 (3), A9 (4) | 28 |
| B | B12 (4), B14 (3), B15 (4), B18 (4, including one circuit-damping story from the discriminant), B20 (3) | 18 |
| C | C26 (3), C27 (3), C28 (5), C31 (3) | 14 |
| D | D38 (4), D39 (4), D40 (3), D42 (3) | 14 |
| E | E46 (6), E49 (4), E53 (3), E55 (3) | 16 |
| F | F57 (3), F59 (4), F60 (3) | 10 |
| **Total** | **27 topics** | **100** |

---

## 8. Figures and graphs

Every figure is an SVG (Scalable Vector Graphics, a sharp image that stays crisp when zoomed) drawn by code with new values each time. A figure is used in one of two ways: **read the figure** (find a side, angle, gradient or amplitude from its labels), or **answer on the figure** (a graph-input answer).

### 8.1 Rules every figure follows

| Rule | What it means |
|---|---|
| **Drawn from true geometry** | The generator builds the real shape first, then labels it. An angle labelled 100° looks obtuse; "parallel" lines are parallel |
| **Impossible-figure guards** | Checked before showing: triangle inequality, angle sums, polygons that don't cross themselves, labels inside the frame and not overlapping. A figure that fails is regenerated |
| **To scale, or says it isn't** | Angles within ±10° of their label and lengths within 25% of their true ratio; otherwise the figure prints "Not drawn to scale" |
| **Ambiguous cases handled** | Side-side-angle (SSA) triangles appear only in E53.ambiguous, where both triangles are shown after answering. Circle-theorem figures are built from points on a real circle |
| **3D solids** | One fixed oblique view, hidden edges dashed. Cones and pyramids label vertical height and slant height separately |
| **Dark-mode safe** | Lines and text use the page's theme colours (SVG `currentColor`), and every figure sets its own background colour |
| **No colour-only meaning** | Colours always come with a second cue (dashed vs solid, a label, a marker shape). Two waveforms are labelled "v" and "i" |
| **Readable on a phone** | At 360 px width, labels at least 16 px and axis numbers at least 14 px. Figure labels are the only text below the 20 px body size; View figure zooms them. Each figure has a text description for screen readers |
| **Axis scales shown** | Every graph shows numbered axes. Readings are checked in the graph's own units, with the reading tolerance in [section 5](#5-conventions-and-marking-rulings) |

### 8.2 Answering on the figure

How dragging feels on a phone (handle size, magnifier, nudge buttons) is build plan work. The content rules are:

| Rule | What it means |
|---|---|
| **Snap to grid** | Points, line handles and vector heads snap to grid points. Correct answers are always on grid points |
| **Marked by what the handles define** | After snapping, the answer is compared in graph units by its `match` kind (table below), not by where the handles sit: any two grid points on the right line are right |
| **Few handles** | Line: 2 points. Parabola: vertex + 1 point. Modulus graph: vertex + 1 point. Sine wave: peak, zero-crossing and period. Vector: head only (tail fixed). Number line: end points with open/closed toggles |
| **Angle snapping** | On the unit circle and in angle drags, 15° steps at Levels 1–2 |
| **Typed fallback** | Every graph-input has a "type it instead" option whose shape is the cell's `fallback=`. It must capture everything the drag does (B22.mod-graph asks for the vertex **and** another point, so ∨ and ∧ differ) and is marked by the same `match` |

| match | Right when | Used by |
|---|---|---|
| `interval` | End points, open/closed ends and the shaded side all match | B13.number-line |
| `line` | Two distinct grid points, both on the line | B14.plot-line |
| `parabola` | First handle at the vertex; second handle any other point on the parabola | B18.sketch |
| `abs` | First handle at the vertex; second handle any other point on the graph | B22.mod-graph |
| `pieces` | Each piece's end points, and each end's open or closed state, match | C25.piecewise-graph |
| `points` | The set of points placed equals the set asked | C29.sketch |
| `point` | The point matches | C33.argand |
| `sine` | Same amplitude and period, and the phase equal modulo the period: the same curve | E49.sketch |
| `vector` | Same components | E54.add-diagram |

### 8.3 Figure types and the sub-skills that use them

| Figure type | Used by |
|---|---|
| Fraction bars and circles | A3.equivalent, A3.simplify |
| Number line (with open and closed end points) | A7.number-line, B13.number-line |
| Angle figures: lines at a point, parallel lines with a crossing line, triangles, polygons | D37 (all) |
| Composite 2D shapes, circles, sectors | D38.composite, D38.circumference, D38.circle-area, D43.arc-length, D43.sector-area |
| 3D solids (oblique view) | D39 (all), D40.3d |
| Right-angled triangles | D40.hypotenuse, D40.leg, E46.missing-side, E46.missing-angle, E46.choose-ratio |
| Similar and congruent shapes side by side | D42.scale-factor, D42.similar-triangles, D42.congruence |
| Circle-theorem figures | D44 (all) |
| Transformations on a grid | D45 (all) |
| Elevation, depression and bearings scenes | E46.elevation, E46.bearings, E53.bearings |
| Power triangle | E46.power-triangle |
| Unit circle with reference angle | E47.reference, E48.atan2 |
| Non-right-angled triangles (including both SSA triangles) | E53 (all) |
| Vectors tip to tail on a grid | E54.add-diagram, E54.components |
| Argand diagram | C33.argand |
| Phasor diagram | E55.phasor-diagram, E55.phasor-add |
| Straight lines and pairs of lines | B14.gradient-graph, B14.rate, B14.plot-line, B15.graphical |
| Parabolas, polynomials, modulus graphs | B18.sketch, B19.quad-ineq-graph, B22.mod-graph, C29.sketch |
| Function graphs, standard shapes, chords and tangents, transformations | C23.read-graph, C23.graph-shapes, C23.chord-tangent, C24.write-eq, C25.modulus-graph, C25.piecewise-graph |
| Step, ramp and pulse graphs (with shaded area) | C25.unit-step, C25.ramp, C25.area-under |
| Exponential and charge/discharge curves (with τ marks) | C26.graph, C28.n-tau |
| Log (semilog) axes | C27.log-scale, C27.log-linear |
| Rational functions with asymptotes | C30.match-graph |
| Trig graphs and sine waves, single and pairs | E47.graphs, E49.read-graph, E49.phase-diff, E49.sketch |
| Bar charts and pictograms, pie charts | F58.bar, F58.pie |
| Histograms (frequency density) | F58.histogram |
| Cumulative frequency graphs | F58.cum-freq |
| Box plots | F58.box-plot |
| Scatter graphs with line of best fit | F58.scatter, F58.best-fit |
| Venn diagrams, tree diagrams, sample-space grids | F59.venn, F59.tree, F59.sample-space |
| Normal curve with shaded area | F60.normal-prob |

---

## 9. Left out of Stage 1

| Left out | Why | Where it goes |
|---|---|---|
| **Geometric constructions** (compass and ruler) | Can't be checked automatically on a phone | Not planned |
| **Written proofs** | Can't be checked automatically. Proof-like ideas stay as fill-in steps (B11.show-that) or calculations (E50) | Not planned |
| **Plans and elevations** (3D views from front, side and top) | Hard to draw and check on a phone | Not planned |
| **Drawing a box plot** | Five crowded handles on a phone; reading box plots stays (F58.box-plot) | Not planned |
| **Calculus**, including Newton–Raphson and the trapezium rule | Starts in Stage 2. Stage 1 bridges to it with rates (B14.rate, C23.chord-tangent) and areas under graphs (C25.area-under) | Stage 2 |
| **3 × 3 inverse by cofactors** | Nine fraction boxes on a phone, and repeated in Stage 2 linear algebra | Stage 2 |
| **Synthetic division** | A US shortcut for the same task as B16.long-division | Not planned |
| **Vector cross product** | Needed for electromagnetism, not school math | Stage 2 |
| **Hypothesis testing** (A-level statistics) | Builds on Stage 1 distributions | Stage 2 |
| **Very early skills**: counting objects, telling time from a clock face | Too basic for this user | Not planned |

---

## 10. Totals and checks

Counted by `check_topic_map.py` (saved beside this file), which reads every table row whose first cell is a sub-skill ID, every `fp-` ID on a Full problem line, and `teaching/*.json`. Each sub-skill is counted once, in its home topic. The same script writes `skills.json`.

| Strand | Topics | Sub-skills | Full problems | Sub-skills in each topic |
|---|---|---|---|---|
| A. Number and Arithmetic | 10 | 85 | 13 | A1 8, A2 6, A3 15, A4 10, A5 9, A6 7, A7 5, A8 12, A9 8, A10 5 |
| B. Algebra | 12 | 75 | 12 | B11 7, B12 7, B13 6, B14 9, B15 6, B16 5, B17 7, B18 8, B19 5, B20 5, B21 6, B22 4 |
| C. Functions and Precalculus | 14 | 103 | 14 | C23 9, C24 7, C25 8, C26 5, C27 10, C28 8, C29 7, C30 6, C31 11, C32 5, C33 8, C34 4, C35 11, C36 4 |
| D. Geometry | 9 | 52 | 9 | D37 6, D38 8, D39 6, D40 4, D41 6, D42 5, D43 4, D44 7, D45 6 |
| E. Trigonometry, Vectors and Phasors | 10 | 73 | 10 | E46 8, E47 7, E48 4, E49 9, E50 6, E51 6, E52 6, E53 8, E54 9, E55 10 |
| F. Statistics and Probability | 5 | 46 | 5 | F56 5, F57 11, F58 10, F59 10, F60 10 |
| **Total** | **60** | **434** | **63** | |

Answer cells: 434 parsed by the grammar, 0 failures; 376 have one type, 38 use `typeByLevel`, 20 use `parts`. Common mistakes: 670 (8 form mistakes, 20 tagged with levels, 14 routed, 6 tied to a part). Level gates: 23 sub-skills. Full-problem steps: 170, 6 with their own answer cell. Teaching text written: 15 sub-skills (A3); probe drafts: 0.

**Checks the script runs (all pass):** IDs unique and under their own topic, with at least one sub-skill and one full problem per topic; every Answer cell and step Spec parses with the [section 2](#2-answer-types-and-answer-cells) grammar using only the settings each type allows, and every quoted pattern has a box; 1 to 3 mistakes per sub-skill in the cell format, no banned vague wording, part tags only on `parts` cells, and a value mistake that can happen at every A3 level; a loop-free 60-topic graph, a study order with each topic after its prerequisites, and mix groups inside the topic and its prerequisites; every ID resolves, and every "uses", routed mistake and step obeys the prerequisite rule; every gate names a real topic that isn't already a prerequisite; placement samples and calculator exceptions belong to their topic; 100 story templates over 27 topics, at least 3 each; every teaching file meets [3.3](#33-teaching-text).

**A3 dry run** (`work/a3gen.mjs`: generators for all 15 A3 sub-skills written from the A3 tables and `teaching/A3.json`, adapted from the cycle 3 programmer review; `work/a3dry.mjs`; `work/a3_oracle.py`; report in `work/out/report.md`). At 1,000 seeds per level (60,000 problems): 0 unfilled slots, 0 degenerate fills ("X = X", empty slots, stray signs), 0 nudges showing the answer, every solution 2 to 5 lines ending in the bold answer, and all 15 worked examples rebuilt from their inputs. The SymPy oracle recomputed all 60,000 answers and 98,349 mistake values (and which mistakes apply) from the inputs alone: 0 disagreements. Message coverage (seeds where a matching wrong answer gets a mistake message) was 100% at 51 of 60 levels in v5; the lowest are A3.compare L1 48% (over a shared bottom the tops rule is right), A3.multiply L1 59% and A3.add-mixed L1 62% (their one Level 1 mistake needs a shared bottom or an addition), all accepted by the user. **v5.1 re-run:** the new subtraction mistake takes A3.add-like L2 from 71% to 100%; A3.add-mixed L4, now positive-only with at most one carry or borrow, is 88% (subtractions with no borrow have no listed mistake). 0 unfilled, 0 degenerate, 0 revealing nudges; the oracle agrees on all 60,000 answers and 99,655 mistake values. A3.compare L2 is 93%, against 34% under the v4 collision ruling. Distinct inputs in 1,000 seeds are under 200 at 13 levels (nine Level 1s, A3.reciprocal L2–4 and A3.compare L3), all small by design: A3.reciprocal L1 has 22.

---

## 11. Ready to build

**Settled.** Scope (60 topics, 434 sub-skills, 63 full problems, plus review bundles to be written), prerequisites, gates, study order, mix groups, placement samples and calculator policy, all checked by script. One answer-cell grammar for every cell and every full-problem step, with no prose patterns left. The marking rulings in [section 5](#5-conventions-and-marking-rulings), including the v5 collision ruling. The teaching-text format for all topics ([3.3](#33-teaching-text)): inputs, question stems, method cards, solutions, two-tier messages, combined messages, and probe files for the pilot's contract probe. The A3 pilot in full (level tables with ranges, tagged mistakes, text, step specs), verified by the dry run above.

**Left to the spec stage, by design.** Level tables, teaching text and step tables for the other 59 topics, each written to the A3 model and signed off; the six probe sub-skills' draft text (`"scope": "probe"`).

**Decided by the user (5 December 2026).**
1. Low mistake coverage at the three Level 1 cases is accepted; a subtraction mistake was added to A3.add-like.
2. A3.add-mixed uses one method (carry or borrow one whole) with positive answers at every level; negative fractions get their own drill, A7.signed-fractions (434 sub-skills).
3. Review bundles so every sub-skill is reviewed inside multi-step problems ([3.1](#31-full-problems)); drilling is always unlimited.
