# Programmer Review — cycle 3 (final)

Lens: senior software engineer / architect. Reviewed: `v4/Stage 1 Topic Map v4.md`, `v4/Generator Build Plan v4.md`, `v4/skills.json`, `v4/families.json`, `v4/answer_grammar.py`, `v4/check_topic_map.py`, `v4/check_batch_order.py` and `v4/teaching/A3.json`, against `cycles/DECISIONS.md`, `cycles/CHANGELOG.md` and my cycle 2 findings (P2-n).

**How claims were checked.** Everything is in `/home/claude/scratch-review3`. Fresh `npm install` of fraction.js 5, math.js 15 and KaTeX 0.19; SymPy 1.14 and mpmath 1.3 from the system Python. I:

- re-ran both check scripts on a copy of `v4/`;
- built a **cold-start dry run** of the A3 pilot's `A3.add-unlike` from the documents alone (section 3);
- wrote a prototype of the algebra-pad token normaliser and ran the plan's examples through math.js;
- re-simulated saved-progress size at full scope (`out/ls.mjs`);
- tested whether a probe sub-skill can get teaching text through the map's script (`mapcopy/`).

---

## 1. Verdict

The two plans are now **buildable**. Both check scripts pass, and `skills.json` regenerates byte for byte. Every Answer cell parses: 433 cells, 0 failures. Both Critical marking bugs from cycle 2 are fixed:

- graph input is now marked by what the handles define;
- templates are now compared by their `kind`.

The dry run produced a working A3 generator in about 250 lines. It had:

- a seed-stable random-number generator;
- answer specs taken from `skills.json`;
- messages filled from seed values (slots);
- a checker for the value and the form;
- keypad token round trips;
- a SymPy oracle (the independent answer checker).

At 1,000 seeds per level, every contract and round-trip check passed, and the oracle disagreed with none of the 4,000 problems. The worked example (1/2 + 1/3 = **5/6**) rebuilt from its stored inputs.

What's left is small and specific:

- **Two gaps would stop the pilot passing its own gates.** The contract probe can't get teaching text through the map's script (P3-1). Full-problem steps have no answer spec (P3-2).
- **One architecture question is unanswered.** How does `skills.json` reach the phone, and which size budget does it count against (P3-3)?
- **Two A3 data faults** were found by running the generator (P3-4, P3-5).
- **The rest is guesswork that the Batch 0 contract note must settle** (P3-6).

**Batch 0 can start now. The pilot can start once P3-1, P3-2, P3-4 and P3-5 are fixed** (section 5).

---

## 2. Cycle 2 fix check

All scripts re-run: `check_topic_map.py` → "ALL CHECKS PASS", output identical to `v4/skills.json`. `check_batch_order.py` → "All batch-order checks pass" (13 gated levels switch on in Batch 1).

**Tally.** Critical and Major (11): 9 Fixed, 1 Partly fixed, 1 Fixed with a new problem, 0 Not fixed. Minor (7): 7 Fixed or applied differently, with a sound reason.

| ID | Sev (c2) | Status | Evidence |
|---|---|---|---|
| P2-1 Graph input by handles | Critical | **Fixed** | Map §8.2 has a `match=` table (line, parabola, abs, sine, pieces, points, point, vector, interval). Every graph-input has a parsed `fallback` (B14.plot-line → parts of two points; B22.mod-graph → vertex + another point). Layer 8 round-trips a second, different correct placement |
| P2-2 Template comparison | Critical | **Fixed** | 7 template kinds, each with its own value and form rule. C35.size is now `kind: boxes`, so 3 × 2 ≠ 2 × 3. Counts in `skills.json`: expr 60, boxes 21, digits 4, matrix 4, ratio, recurring and prefix 1 each |
| P2-3 Cell grammar | Major | **Partly** | 9-line grammar, parsed by `answer_grammar.py` inside the map's script, parsed spec stored as `answerSpec`. Nesting works both ways (D41.centre-radius, C29.factor-thm). Labels moved to `label=`. **Left over:** 8 template patterns are still prose (P3-9) |
| P2-4 Structured `skills.json` | Major | **Fixed** | Mistakes are now `{text, kind, levels, routeTo, message}`. `uses`, `figure`, topic-level `calc` with exceptions, `gates` and `levelTable` are all present. Teaching text is merged from `teaching/A3.json`. Full-problem steps are structured but have no answer spec (P3-2) |
| P2-5 Seed stability | Major | **Fixed** | `fromInputs(level, inputs)`; worked examples are stored as inputs. **Dry run:** `fromInputs(2, {f1:"1/2", f2:"1/3", op:"+"})` → 5/6, matching the bold line |
| P2-6 Algebra keypad | Major | **Fixed** | 6 columns, two layers, with + × a/b ( ) and function keys. Every pad is "strip + 4 rows + Check" |
| P2-7 Normaliser readings | Major | **Fixed** | Keypads emit tokens; slots close with →. Prototype (`lib/normalise.js`): sin,2,x → `sin(2*x)`; √,x,→,+,1 → `sqrt(x)+1`; 2,^,3,→,x → `2^(3)*x`; −,3,^,2 → −9; x,(,x,) → `x*(x)`. All agree with the plan. Two small gaps remain (P3-6) |
| P2-8 Exact-fraction mode | Major | **Fixed** | §6 "Expression comparison": exact mode only without √, π, e, trig, log or non-whole powers. Decimal fallback; up to 20 redraws; "undefined where the expected answer is defined" = wrong |
| P2-9 Inputs schema | Major | **Fixed** | §4.2 has an inputs schema per member, checked by layer 1 and read by the oracle. Its type vocabulary isn't defined (P3-6) |
| P2-10 Contract probe | Major | **Fixed, new problem** | Six probe sub-skills added (§17.3). But they can't get teaching text without whole-topic files, so they fail layer 1 (P3-1) |
| P2-11 Run count | Major | **Fixed** | 89 typical / 112 at most. Recalibration rule after the pilot. Arithmetic checked in section 4 |
| P2-12 Mixed-type families | Minor | Applied differently | Work is sized in sub-skills; the skeleton script lists each family's types |
| P2-13 Storage layout | Minor | **Fixed** | Every field is listed; status and learned levels are stored with dates; last 20 seeds per version. My re-simulation gives 198,000 characters against the plan's 166,000, the same order (section 4) |
| P2-14 Missing version on resume | Minor | **Fixed** | §5.2 and §7.11: same level, new seed, no penalty |
| P2-15 Offline without a service worker | Minor | **Fixed** | Fonts loaded with `document.fonts.load`; an honest statement in §13.2; optional host-you-control row |
| P2-16 `conventions.json` by script | Minor | **Fixed** | `markingFlags` is read from Map §5 (4 rounding-is-skill, 21 range-is-skill); money rounding goes by currency |
| P2-17 Choice keys, repeated list items | Minor | **Fixed** | Stable option keys, shuffled by seed except natural orders; duplicates collapsed |
| P2-18 Solver budget | Minor | **Fixed** | Split by strand, 40 KB each |

---

## 3. Dry run: building A3.add-unlike from the documents alone

**What I built** (`/home/claude/scratch-review3`, about 18 KB of code in all):

| File | From |
|---|---|
| `lib/contract.d.ts` | Plan §5.3–5.4 (problem fields, answer spec, verdicts) |
| `lib/rng.js` | cyrb128 over the UTF-8 problem ID → sfc32; `pick` with a cap of 1,000 (§5.1, §5.5) |
| `lib/ids.js` | `A3.add-unlike@v1.L2.48213` (§5.1) |
| `lib/skills.js` | Reads `answerSpec`, mistakes, messages and teaching from `skills.json`; resolves `typeByLevel`; plain-text slot fill (§5.3) |
| `lib/checker.js` | Fraction-pad tokens → box; value exact (fraction.js); form `simplest`; mistakes matched by value; "Right value. Now simplify it." (§6, §9, Map §2, §5) |
| `lib/normalise.js` | Algebra-pad tokens → math.js text (§6 rules 1–7) |
| `gen/A/A3/add-unlike.js` | `draw`, `fromInputs`, `generate`; mistakes with the no-redraw collision rule; A3's edge-case list |
| `test/a3-add-unlike.test.mjs` | Parts of layer 1 (spec equals `answerSpec`, schema, `fromInputs` round trip, KaTeX with fail on error, slots filled), layer 5 drop rate, layer 8 token round trips, the worked-example contract test |
| `oracle/a3_add_unlike.py` | SymPy `Rational`, recomputing from `inputs` only (§14.2) |

**Results**

| Check | Result |
|---|---|
| 1,000 seeds × 4 levels: contract, KaTeX, `fromInputs` round trip, slots filled | All pass |
| Round trip: right answer as tokens → correct; ×2 (unsimplified) → right value, wrong form; each mistake value → that mistake | All pass |
| Worked example from stored inputs | 5/6 = bold line |
| SymPy oracle on 4,000 problems (answers and mistake values) | 0 disagreements, 0.3 s |
| Speed | About 0.2 ms per problem including KaTeX and tests (budget 5 ms) |
| Mistake drop rate | L1 0%, L2 13%, L3 5%, **L4 100%** (P3-5) |
| Distinct inputs | L1 117 and L2 208 (of 300); **L3 only 24 possible** with my guessed ranges (P3-7) |
| Message quality | **521 of 4,000** problems fill message 2 as "1/12 = 1/12, so the answer is …" (P3-4) |
| Normaliser prototype | 9 of 9 cases as the plan intends, including its three worked examples |

**What worked with no guessing.** The answer spec and the `typeByLevel` resolution came straight from `skills.json`. So did the mistakes, with their levels and routing, and the messages and slot names. ID format, seeding, the collision ruling, the edge cases, the simplest-form and whole-number rulings, the form message, the oracle method and the test layers were all clear enough to code straight away.

**Every guess I had to make** (none blocks Batch 0; most belong in the Batch 0 contract note, P3-6):

1. **How `answer.value` is written for each type.** I used `"5/6"`. Mixed numbers, choice keys, lists and templates are open.
2. **The inputs-schema type words** (`fraction`, `int`, `op`). A3.json has already fixed some of them by example: fractions as `"1/2"`, mixed numbers as `"1 3/4"`, quantities as `"15 min"`.
3. **The `op` symbol.** The plan's example uses "−" (U+2212); A3.json only ever shows "+".
4. **How messages are drawn.** I assumed plain text with "/" and U+2212 minus, and the same for `{right}` / `{wrong}`. The questions are LaTeX; whether messages are too is unstated.
5. **`features` schema.** None is given.
6. **`asks`** for a bare-number question. None is given.
7. **Question wording helper.** I used "Work out … Give your answer in its simplest form."
8. **Number ranges for every A3 level.** The map's A3 table gives features only, although the map says A3 is "written out" (P3-7).
9. **Which levels allow subtraction**, and that L1–3 answers stay positive.
10. **What "adds tops and adds bottoms" gives for subtraction.** I used (a − c)/(b − d) and dropped it if the bottom ≤ 0.
11. **The L4 three-term inputs shape, mistakes and slots** (P3-5).
12. **Family module export shape.** §4.1 says one module per family with a preset table; the contract interface is per sub-skill.
13. **Fraction-pad token names**, and what an empty top or a zero bottom gives. I chose "can't read".
14. **The a/b key's slots.** I assumed the first → moves from top to bottom and the second leaves. The plan says only "→ closes".
15. **Which cyrb128 variant**, and its ten test vectors (§5.1 says they exist; they're written in Batch 0).
16. **fraction.js 5 stores numbers as BigInt**, so `JSON.stringify` throws. Canonical serialisation must go through `toFraction()`. Worth one line in the library summary.
17. **Comparing the bold worked-example answer with the value.** A3.json's bold lines include "4 ¼", "2/3 > 3/5" and "2/5, 1/2, 3/4", so each type needs a parser.

**Places where the documents contradict the data**

- **Plan §5.4 / layer 1: "spec equals `answerSpec`"** can't be literal where `pattern=shown` (A3.equivalent L3–4) or `pattern={… / …}` (the generator picks one). The emitted spec must hold the actual pattern.
- **Plan §5.3: steps carry an "answer spec"**, but `skills.json` steps have only prose `box` and string `value` (P3-2).
- **Map §3.3: "every topic file must cover the whole topic"** conflicts with Plan §17.3: "six probe sub-skills through every layer", where layer 1 needs a message for every mistake (P3-1).

---

## 4. Run estimates and storage: sanity check

**Runs.** The 19.1 table adds up: typical 11 + 6 + 11 + 13 + 11 + 17 + 13 + 7 = **89**; at most 14 + 8 + 15 + 16 + 14 + 20 + 16 + 9 = **112**. Capacity per batch is consistent with the assumed per-run rates. For example, Batch 4 is 103 sub-skills: 5 builders ≈ 21 each, 3 spec writers ≈ 35 each, 3 reviewers ≈ 34 each.

Two notes:

- The pilot's "Most 8" is one more than its columns allow (1 + 1 + 2 + 1 + 1 + 1 = 7). That's harmless slack.
- **The softest numbers are Batch 0's engine builders.** Builder 1 does the checker for 14 types, the normaliser, every keypad and the calculator, all in 2–3 runs. In the dry run, the fraction checker alone (value, form, mistakes and tokens) was about 60 lines and simple. Graph-input matching, intervals, complex numbers and seven template kinds are each bigger. The pilot recalibration doesn't cover Batch 0. I'd keep "about 89" and tell the user that Batch 0 is the likeliest place to need 2–3 extra runs.

**Storage.** A full-scope simulation of §13.1's fields (433 sub-skills × 4 levels, 20 seeds each, 63 full problems, 30 reports) gives **198,000 characters, about 400 KB** in Safari's 2-byte storage. The plan says 166,000 characters, about 330 KB. My simulation uses generous field names, and both are far under the roughly 5 MB allowed. Export without seeds, reports and session: about 129,000 characters before gzip (the plan says 91,000), and much smaller after. **The storage numbers hold.**

**Offline size.**

- Libraries total about 343 KB gz (math.js 94.4 + KaTeX 80.4 + fonts 166 + fraction.js 2.5).
- One unminified generator is 2.2 KB gz. So 433 sub-skills in 161 shared-code families should come to about 300–450 KB.
- Add the engine, figures, and about 300 KB of content data once all teaching text exists (P3-3).

That makes about 1.2–1.4 MB. The plan's 1.2 MB is plausible, but the 1.5 MB budget is tight once the data is counted.

---

## 5. New findings

Severity uses the plan's own scale (§16.1): Critical = a wrong answer, or a correct answer marked wrong. Major = misleading message, broken gate or a gap that stops a stage passing. Minor = everything else.

| ID | Severity | Plan | Section | Issue | Fix |
|---|---|---|---|---|---|
| P3-1 | **Major** | Both | Map §3.3; Plan §5.3, §17.3, layer 1 | **The contract probe can't pass layer 1.** Layer 1 needs a message for every mistake. Messages come only from `teaching/<topic>.json`, and the map's script fails a topic file that doesn't cover the **whole** topic. Tested: a `teaching/B18.json` holding only B18.discriminant fails with 7 "no teaching text" errors. The 6 probe sub-skills sit in 6 topics (A8, B11, B13, B14, B18, E55; 52 sub-skills in all). So the probe either fails "every layer" or forces 52 sub-skills of teaching text into the pilot | Let a teaching file declare `"scope": "probe"`. The script then validates only the sub-skills listed, and the build excludes them from publishing. Say in §17.3 that probe messages are drafts, re-reviewed in their own batch |
| P3-2 | **Major** | Both | Map §3.1, A3 full problems; Plan §5.3 `steps`, §5.6, layer 7 | **Full-problem steps have no answer spec.** In `skills.json` a step is `{subskill, box: prose, value: "9, 10"}`. Step 2 of A3.fp-add-mixed is a two-box template, yet A3.equivalent's spec at L2 is `integer`, so "step spec = sub-skill spec" doesn't hold. Other A3 full problems (fp-sub-mixed, fp-mult-div-mixed) don't even have step tables. Parsing is also loose: `answer` is `"4 7/12."` (stray full stop) and `text` contains `**Answer:** 4 7/12.` The pilot has 6 full problems | Rule: a step's spec is its sub-skill's spec at that level unless the step row gives an answer cell in the Map §2 grammar. Add a `Spec` column to step tables (A3.fp-add-mixed step 2: `template(kind=boxes, pattern="¾ = _/12, ⅚ = _/12")`), parsed by the script. The spec writer writes step tables for the other pilot full problems. Strip "**Answer:**" and trailing punctuation in the script |
| P3-3 | **Major** | Plan | §3, §11 Loading and Budgets, §8.2 | **Nothing says how content data reaches the phone or which budget it counts against.** `skills.json` is 400 KB raw / 51 KB gz with only A3's teaching. A3's slice is 5.4 KB gz, so all 60 topics will be about 300 KB gz. Home, Next to learn, the skill map search and placement need names, gates, study order and placement for all 433 sub-skills **at first load**. The 250 KB first-load budget doesn't mention them, and it's unclear whether generators read specs at run time or copy them in | A build script splits the data. `data/index.json` (names, UK/US search terms, gates, status-relevant levels, study order, mix groups, placement) is budgeted in first load, at about 25 KB gz. `data/<topic>.json` (specs, mistakes, messages, teaching) loads with the topic's generators, inside its 40 KB budget. Generators read specs from data and never copy them. Count both in "everything stored for offline use" |
| P3-4 | **Major** | Map | `teaching/A3.json` (A3.add-unlike message 2) | **A message that says "1/12 = 1/12".** "When you change the bottom, change the top too: {f1} = {e1}…" assumes the first fraction changes. At L1 (one bottom a multiple of the other) the first fraction often already has the common bottom: **521 of 4,000** dry-run problems, about half of L1. The script's slot checks can't catch this | Use slots for the fraction that changes (`{fc} = {ec}`), or fix the order in the level table (L1: the smaller bottom comes first). Add to layer 1: no filled message contains "X = X" |
| P3-5 | **Major** | Map | A3 table and `teaching/A3.json` (L4 rows) | **A3's Level 4 doesn't fit A3's own mistakes, slots and inputs.** L4 has three terms or factors in add-like, add-unlike, add-mixed, multiply and divide (a/b ÷ c/d × e/f). But the worked-example inputs (`f1, f2, op`), the slots (`{f1} {op} {f2} = {e1} {op} {e2}`) and the untagged mistakes ("adds tops and adds bottoms") are all two-term. The script's "every level has a value mistake" check passes only because untagged means all levels. In the dry run, L4 had to drop every mistake: **100% drop rate**, so layer 5 fails | Either tag these mistakes `[L1–3]` and write one L4 mistake each with list slots (`{terms}`, `{rewritten}`), or define inputs as `terms: [...], ops: [...]` at every level with a worked example that uses it. Fix before the pilot spec stage, because L4 is built in the pilot and only switched on later |
| P3-6 | Minor | Plan | §5.3–5.4, §6 normaliser, §9, §15 "library summary" | **The dry run needed 17 guesses** (section 3). None is a design flaw, but each would differ between builders. The biggest: how `answer.value` is written for each type; the inputs-schema type words; `pattern=shown` and `pattern={…}` against "spec equals `answerSpec`"; message rendering and `{right}` formatting; the family module export shape; the a/b key's two slots; letter or closing bracket followed by a digit (`x2`, `(x+1)2`), which rule 2 doesn't cover; parsing bold worked-example answers for each type; fraction.js BigInt serialisation | List these explicitly as required sections of the Batch 0 "Contract and design note" (§17.2 row 1), and have the design-attack reviewer check that each one is answered. Let layer 1 compare a concrete `pattern` against `shown` or the alternatives |
| P3-7 | Minor | Both | Map A3 levels; Plan §4.2, layer 5 | **A3 has features but no number ranges, and "enough distinct inputs" has no number.** With bottoms 4–12, add-unlike L3 ("shared factor; needs simplifying") has only **24 possible inputs**. The level table also doesn't say which levels allow subtraction, and the "adds tops and bottoms" mistake isn't defined for subtraction | Say in Map §4 that A3's ranges are pilot spec-stage work. Give layer 5 a default: at least 200 distinct inputs per level, or a recorded reason; no answer more than 5% of seeds. State subtraction levels in A3's table |
| P3-8 | Minor | Both | Map §3.2; Plan §5.4 "each part routes its own mistakes" | **Mistakes in `parts` answers aren't tied to a part.** 25 sub-skills use `parts`. D45.describe's first mistake belongs to (a) and its second to (b), but `skills.json` has no `part` field. B18.discriminant is in the probe | Cell syntax `(a)` before a mistake, stored as `part`. Layer 1 checks that each part's mistakes are typeable in that part's shape |
| P3-9 | Minor | Map | §2; A10 and C35 cells | **8 template patterns are still prose**: "4 boxes at L1, 8 at L2, 16 at L3–4", "digit boxes in the target base", "matrix boxes", "row boxes after the stated operation" (A10 ×4, C35 ×4). A builder can't make boxes from these. Not pilot work | Grammar forms `pattern=digits(n)` (n by level) and `pattern=matrix(r×c)`. The script rejects a pattern with no `_` unless it's `shown` |

---

## 6. Readiness

| Step | Ready? | Blockers |
|---|---|---|
| **Batch 0, step 1: host check** | **Yes, now** | None. §17.1 is complete, the gate is clear (`STATUS.md`, fallbacks chosen), and your part is in §21 |
| **Batch 0: the engine** | **Yes** | None in the documents. The contract note must answer P3-3 (data packaging and budgets) and P3-6 (the guess list); the design attack should check both |
| **A3 pilot + probe** | **After 4 small fixes** | **P3-1** (probe teaching scope, a script change), **P3-2** (step specs for the 6 pilot full problems), **P3-4** and **P3-5** (A3.json and A3 mistake tags). All are map, data or script edits, about an hour in total. P3-7 is pilot spec-stage work, as planned |

The pilot builder can follow everything else in the documents without help. The dry run is proof: one sub-skill went from the documents to passing contract, round-trip and oracle checks with no contradictions outside those listed above.

---

## 7. What improved across cycles 1–3, from a programmer's view

- **One machine-checked source of truth.** v2 counts were stale and hand-copied. Now `check_topic_map.py` regenerates `skills.json` byte for byte, `check_batch_order.py` proves the build order, and the counts (60 / 433 / 63 / 161 families) agree across both plans and the data.
- **The answer contract went from free text to a grammar.** It started as 183 free-text Answer strings, about 20 of them impossible to express. Now a 9-line grammar is parsed for all 433 cells with 0 failures, and the parsed specs are stored in `skills.json`. A bad cell now fails the map check, not Batch 0.
- **Two kinds of wrong marking were designed out before any code.** Graph input is marked by what the handles define, and templates by their `kind`. Exact-fraction mode has explicit fallbacks. All three would have marked correct answers wrong.
- **Seeds became disposable.** `fromInputs`, worked examples stored as inputs, the math vs presentation hash split, and resume when a version is gone all mean a version bump no longer breaks teaching text or saved progress. The dry run rebuilt A3's worked example from its stored inputs.
- **Input became unambiguous by design.** Keypads emit tokens, slots close with →, there's no inline ÷, and e and i come only from their own keys. A prototype reproduces every example the plan gives.
- **Testing became feasible within the limits.** There's an oracle method per type, caching by fingerprint, an 8-minute resumable runner and token-stream SymPy pairs. The on-phone self-test is a required gate, and the probe of later answer types runs before the contract freezes.
- **Storage and offline claims became honest and measured.** Status is stored with dates, the seed list is 20 per version (166,000 against 866,000 characters), and migrations run in sequence. The plan states plainly what works without a service worker.
- **Run counts became realistic.** 78–94 became 89 typical / 112 at most, with triage counted and a recalibration rule after the pilot.
