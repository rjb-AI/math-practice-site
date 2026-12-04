# Cycle 3 — Teacher Review (final cycle)

Lens: experienced maths teacher and curriculum designer (secondary school and first-year engineering).
Reviewed: Stage 1 Topic Map v4, Generator Build Plan v4, `skills.json`, `teaching/A3.json`, `families.json`, with DECISIONS.md, CHANGELOG.md and my cycle 1 and cycle 2 reviews. Both check scripts pass on v4 (`check_topic_map.py`: 433 cells parsed, 0 failures; `check_batch_order.py`: all checks pass). Settled decisions are not reopened unless I give a new reason.

**What I checked.**
- Every Critical and Major item from cycle 2, plus cycle 1's one open item (T1-7).
- A learner's path from first visit through A3 into A4, with the engine rules simulated in Python: problems needed to reach "half" and "full", when reviews fall due, what happens after a wrong answer, and how the review pile grows over 200 days.
- All 35 A3 mistake messages and 15 worked examples, filled with concrete seeds (both A3 examples in sections below are real fills).
- Fingerprint survival for A3.compare and A3.order over 20,000 random seeds each.
- Recomputed with SymPy (a Python library for exact algebra) and SciPy: all four A3 full problems and their fingerprints, A6, A9, A10, B19, C28, C32, C34, D38, D41, D42, E49, E53, E54 and F60. All correct.
- 26 sub-skills not checked in cycles 1 or 2: A2.prime-factorise, A4.recurring-to-frac, A5.percent-change, A6.direct-inverse, A8.zero-neg-index, A9.compound-measures, A10.bin-hex, B13.flip, B15.elimination, B17.quad-a, B18.formula, B20.parallel-resistors, B22.mod-greater, C26.e-continuous, C28.db-voltage, C28.tau, C30.holes, C33.divide, C34.repeated, D39.vol-cone-pyramid, D42.area-volume-sf, D44.alt-segment, E48.atan2, E51.write, F58.cum-freq, F60.binomial-exact. Their maths and electrical engineering (EE) facts are all correct. Six have mistake entries that can't produce a wrong answer (T3-11).

---

## 1. Verdict

Cycle 2's fixes are in, and they are mostly done well. Review now starts at "half". Placement forgives a slip. The day-7 review pile-up is gone. "Next to learn" follows an interleaved study order. Topic mix practises choosing a method. Messages use the problem's own numbers. The maths stays clean: every example I recomputed is right.

The problems left are in **how the A3 pilot teaches**, and they matter because 59 topics will copy it:

1. The new seed-filled messages give away the answer on the **first** wrong try. The "Try again" that follows only asks the learner to copy it (T3-1).
2. On the second wrong try, the screen promises "worked steps", but nothing produces worked steps for a drill problem (T3-2).
3. A3 counts as learned without the learner ever subtracting mixed numbers or multiplying and dividing them, because those cases sit at Level 3 (T3-3). The A3 full-problem level rows also break the map's own rule (T3-4).
4. The collision ruling drops **both** mistakes when they give the same wrong answer. In A3.compare that leaves 2 seeds in 3 with no mistake message at all (T3-5).

All four are paper changes to v5 and are cheap to make now. Two more Major items (the review pile at a steady pace, and the Level 4 text) can wait until Batch 1.

---

## 2. Cycle 2 fix check

| Cycle 2 ID | Issue (short) | Status | Evidence in v4 |
|---|---|---|---|
| T2-1 | Collision ruling made pilot levels impossible | **Fixed, but introduced a new problem** | Mistakes have level tags (`[L2+]`). Generators never redraw to keep a fingerprint. The script checks every A3 level has a value mistake. New problem: a mistake that matches another mistake's answer is dropped, so both go (T3-5) |
| T2-2 | Static messages quoted another problem's numbers | **Fixed, but introduced a new problem** | All 35 A3 messages use slots (`{a}`, `{right}` …). The contract test checks every slot is filled. New problems: 30 of 35 messages show the answer before the retry (T3-1). The slots assume two numbers, but Level 4 has three (T3-7) |
| T2-3 | Review only from "full" | **Fixed** | Build plan 7.5: review starts at half and moves up to Level 3 when the sub-skill reaches full |
| T2-4 | One slip ended placement | **Fixed** | 7.8: a second problem after a miss; only direct dependants marked "suggested later"; Retest; pause at 40 |
| T2-5 | Review pile-up on day 7 | **Fixed, but introduced a new problem** | Placed reviews are spread over days 7–30, the daily cap is 15, and implicit review counts. New problem: at a steady pace of 3 new sub-skills a day, the cap hides a pile that keeps growing (T3-6) |
| T2-6 | Step mode marked you wrong for using the number on screen | **Fixed** | Map 5 "value as shown" ruling, `altStep` in contract 5.3; D38 (0.573 Ω) and E53 (23.5°) written into the chains. Recomputed: correct |
| T2-7 | "Next to learn" went strand by strand | **Fixed** | Map 6 study order: one interleaved list of 60 topics, checked by script (A1–A9 → D37, D38 → B11–B14 → F56, F59 → D39, D40, D43 …). 7.9 uses it, and the EE route filters it |
| T2-8 | Full-problem levels never defined | **Fixed, but introduced a new problem** | Map 4 gives the general rule; A3's four problems have level rows. New problem: two of the four rows break that rule, and a third tags a fraction step to whole-number subtraction (T3-4) |
| T2-9 | Too slow for someone relearning | **Fixed** | 7.2: fast track (3 of 3); learning a level marks the lower levels learned; later strands start at Level 2 with an Easier chip. Choice drills are left out of the fast track (T3-9) |
| T2-10 | No practice at choosing the method | **Fixed** | Topic mix uses the map's 15 mix groups and hides the sub-skill name until after Check. Quick mix never repeats a sub-skill twice in a row |
| T1-7 (cycle 1, was Partly fixed) | Mistakes that don't give one wrong answer | **Mostly fixed** | Vague entries in the pilot and Batch 1 were rewritten, and the banned-word list was extended. Six more entries in later batches still don't work (T3-11) |

**Tally (10 cycle 2 Major items + 1 open cycle 1 item):** 6 Fixed · 4 Fixed, but introduced a new problem · 1 Mostly fixed · 0 Not fixed.

**Minor items T2-11 to T2-20: all fixed.**
- T2-11: 7 `(form)` markers, a new A8.index-laws entry, and the standard form and engineering notation messages.
- T2-12: vague entries rewritten.
- T2-13 (a)–(e): reverse method line, "simplify" step, example split into lines, distinct divide messages, "give as an improper fraction" at L3–4.
- T2-14: gradients are exact through labelled grid points.
- T2-15: C32 is now "to 4 sf" = 1.010. SymPy gives the true value 1.0101525.
- T2-16: routed fix-ups use Level 2.
- T2-17: A8 calculator exceptions.
- T2-18: A6 now uses 1 400 kg, and D41 has a radius step.
- T2-19: `teaching/A3.json`, merged into `skills.json` by script.
- T2-20: form counts as wrong where rounding is the skill, and "full problem right" is defined.

---

## 3. A learner's path: first visit → A3 learned → A4

These are the engine rules from build plan 7, run as a learner would meet them.

1. **First open.** Welcome offers four ways in. The learner taps "Pick a topic" → A3. The topic page shows "Suggested first: A1, A2", which can be ignored. The A3.equivalent drill opens at Level 1, with the method card and worked example (first visit).
2. **Reaching half.** With 3 right first tries, Level 1 is learned (fast track). Level 2 follows; 3 more right and the sub-skill is at **half**, after 6 problems. It then enters review: due day 2, then days 5, 12, 33 and 93 if every review is right.
   - The minimum is 6 problems for each of 14 numeric sub-skills and 18 for A3.compare: about **102 problems** to half everywhere.
   - Simulated with first-try accuracy of 95/90/85% at Levels 1/2/3 (a strong adult): about **127 problems**, or 13 drill sessions.
   - At 90/80/70%: about **172**. Reaching full needs 211 and 343 problems.
   - Those numbers are reasonable for an adult. One exception: A3.compare alone takes about 10–16 problems per level, against 4–6 for a numeric drill (T3-9).
3. **A mistake.** A3.add-unlike, Level 2, seed 2/3 + 1/4. The learner types 3/7, which matches "adds tops and bottoms". The message reads: "You can't add the bottoms. Make them the same first: 2/3 + 1/4 = 8/12 + 3/12 = **11/12**." Then **Try again**. The answer is already on screen (T3-1). A second wrong answer promises "worked steps", which have no source (T3-2). A3.add-unlike goes on the Fix-ups list at Level 2.
4. **Topic learned.** This needs all 15 sub-skills at half plus one full problem right at Level 2 or above.
   - The learner can be at half everywhere without having done one mixed-number subtraction or one mixed × or ÷ (T3-3).
   - Nothing on Home sends them to the full problem they need (T3-10).
   - In A3.fp-sub-mixed at Level 2 they meet borrowing, which the A3.add-mixed drill only teaches at Level 3 (T3-4).
5. **Into A4.** "Next to learn" moves to A4 only if A1 and A2 are learned or placed; otherwise it says A1. That is correct. A4 starts at Level 1. A3's reviews keep coming at Level 2, so A3's Level 3 content is never practised unless the learner chooses it.
6. **Weeks later.** A learner who adds about 3 sub-skills a day and gets 90% of reviews right goes past the 15-a-day cap around day 100. The waiting pile then grows: about 70 waiting by day 120 and 170 by day 200 in my simulation (T3-6).

**Seed fills I checked by hand** (✓ reads well, ✗ problem):
- ✓ A3.common-denom at Level 4 (4, 6, 10; learner gives 240): "240 works, but it isn't the lowest. Count in 10s: 10, 20, 30, 40, 50, 60…"
- ✓ A3.divide at Level 1 (2/3 ÷ 4): the three mistakes give 6, 8/3 and 3/8, all different.
- ✓ A3.add-mixed borrow (3 ¼ − 1 ¾): "1/4 − 3/4 needs a borrow: 3 1/4 = 2 5/4."
- ✗ A3.improper-to-mixed at Level 3 (14/4): "the remainder 2 goes on top: 3 ½". This skips the simplifying step.
- ✗ A3.improper-to-mixed at Level 4 (−17/5): JavaScript floor division gives w = −4, r = 3.
- ✗ A3.add-unlike message 2 with 1/4 + 1/2: "1/4 = 1/4". The message names the fraction whose bottom didn't change.
- ✗ A3.add-mixed "adds tops and bottoms" at Level 3 (3 ¼ − 1 ¾): this gives (1 − 3)/(4 − 4), divide by zero.

---

## 4. Findings

Blockers for the A3 pilot are marked **(pilot blocker)**.

| ID | Severity | Plan | Section | Issue | Fix |
|---|---|---|---|---|---|
| T3-1 | Major **(pilot blocker)** | Both | Map 3.3 "Mistake message"; `teaching/A3.json`. Build plan 7.3 step 1 | **The first-wrong message gives away the answer, so the second try teaches nothing.** 28 of the 35 A3 messages end with `{right}`, and the two A3.equivalent messages fill in the blank (`{na}/{nb}`). Example: "…2/3 + 1/4 = 8/12 + 3/12 = 11/12", then "Try again". The second try was added (T1-3) so the learner fixes the error themselves. Copying the answer gets no credit, but it also does no learning, and every topic will copy this pattern | Split each message into a **nudge**, shown on the first wrong try, and the **answer**, shown on the second. Nudge rule: name what went wrong, give the right rule and **the first step with this problem's numbers**, but never `{right}` or the final blank. Example: "You can't add the bottoms. Make them the same first: 2/3 + 1/4 = 8/12 + 3/12. Now add." Script check: no `{right}` in nudges. The 7 A3 messages without `{right}` are already nudges and show the style |
| T3-2 | Major **(pilot blocker)** | Both | Build plan 7.3 step 2, 5.3; map 3.3 | **"Worked steps" on the second wrong try have no source.** A generator returns `steps` only for full problems. The teaching text holds one worked example with fixed `lines`, for its own inputs. So the drill screen can't show this problem worked out, and a builder will either invent lines or show the wrong example | Add a `solution` field to each sub-skill's teaching text: 2–5 lines with slots, the same lines as the worked example. The worked example then becomes `solution` filled from the example's inputs, which removes a duplicate and can never disagree with `fromInputs`. Contract test: for every seed, `solution` fills completely and its bold last line equals the answer. A3 needs 15 of these, each a short copy of its example |
| T3-3 | Major **(pilot blocker)** | Map (A3 level table; map 4); build plan 7.2 follows | A3 level table; spec-stage sign-off | **A3 is "learned" without its core skills.** A topic counts as learned at half, which is Level 2 (settled, D1-1). But A3 puts core cases at Level 3: subtracting mixed numbers with borrowing (A3.add-mixed), multiplying and dividing mixed numbers (A3.multiply, A3.divide), a fraction answer to "fraction of an amount", and simplifying in improper-to-mixed. Map 4 says Level 2 is "Standard … common variations" and Level 3 is "Stretch … awkward values". These are standard GCSE (General Certificate of Secondary Education) cases, not stretch. Reviews stay at Level 2, so they never come up. The generic Levels lines have the same pattern (A4: dividing by a decimal only at Level 3) | Move the core cases to Level 2 and keep Level 3 for awkward numbers. **A3.add-mixed:** L1 add or subtract with no carry or borrow; L2 carry **and** borrow, bottoms ≤ 6; L3 bottoms ≤ 12 sharing no factor, wholes ≤ 20. **A3.multiply / A3.divide:** L2 includes one mixed number with small values; L3 two mixed numbers and cancelling. **A3.of-amount:** L2 may give a mixed-number answer. **A3.improper-to-mixed:** simplifying at L2. Add to the spec reviewer's level-table sign-off: "the sub-skill's core case appears by Level 2" |
| T3-4 | Major **(pilot blocker)** | Map | A3 full-problem level table; map 4 | **The model full-problem rows break the model rule.** Map 4: "at Level n each step is that sub-skill at Level n". But **A3.fp-sub-mixed L2** "Borrow" needs A3.add-mixed borrowing, which is Level 3. **A3.fp-mult-div-mixed L2** "Mixed ÷ mixed" needs A3.divide with mixed numbers, also Level 3. **A3.fp-of-amount-word L3** "answer a fraction of a metre" subtracts fractions in a step tagged **A1.subtract**, which is whole numbers only. A3.fp-add-mixed L1 runs an "improper → mixed" step on a proper fraction (3/4). These are the rows the spec stage will copy for 59 topics | Mostly solved by T3-3: once borrowing and mixed ×/÷ are at Level 2, the L2 rows obey the rule. A3.fp-of-amount-word: tag the subtraction steps A3.add-mixed at L3 (or keep whole-metre answers at L3 and move fraction answers to L4). State that a step can be **skipped** at levels where it does nothing (fp-add-mixed L1 skips step 4). Script check: every full-problem level row's features fit its steps' level tables |
| T3-5 | Major **(pilot blocker, one-line ruling)** | Map 5 (ruling); build plan 5.3, layer 5 follow | Map 5 "Mistake collisions" | **Two mistakes with the same wrong answer both disappear.** The ruling drops a mistake whose answer equals "another mistake's answer". Both mistakes meet that test, so both go. Over 20,000 Level 2 seeds of **A3.compare** ("bigger bottom = bigger" and "compares only tops"), **67%** of seeds have no fingerprint, and the tops-only message can **never** show alone. A3.order Level 2 loses "orders by top" in 72% of seeds. On a three-option choice, mistakes often coincide, so no choice of number ranges fixes this | Change the ruling: drop a mistake only when its answer equals the **correct** answer. When two mistakes give the same wrong answer, show the **first listed** mistake's message and add its fix-up (or a shared message, if the spec writes one). Fingerprint matching is unchanged otherwise. The layer 5 drop rate then counts only "equals correct" drops |
| T3-6 | Major (fix before Batch 1) | Build plan | 7.5 Spaced review; 7.9; layer 15 | **At a steady pace the cap hides a growing pile.** In its first 92 days each sub-skill costs 5 reviews (days 1, 4, 11, 32, 92), and a wrong review starts it again from 1 day. At 3 new sub-skills a day (433 in about 5 months) that is 15 a day, exactly the cap, before any failures. Simulated over 200 days with 90% of reviews right: **0 waiting at day 60, about 70 at day 120, about 170 at day 200**. At 85% right: about 245. Two new sub-skills a day stays clear. The learner sees "Review: 15 today (170 waiting)" with no way to catch up. This is the quit risk T2-5 fixed for test-out, coming back by a different route | (a) **Pace guard:** when the waiting pile is more than the cap, Home puts Review above Next to learn and says so ("Reviews first: 40 waiting"). Next to learn stays tappable, because locks only advise. (b) A wrong review that is then put right (its fix-up cleared) goes back **one** interval step, not to day 1. In my simulation (a) and (b) together roughly halve the pile. (c) Layer 15: scripted learners at 2 and 3 new sub-skills a day for 200 days with a fake clock, reporting the waiting pile |
| T3-7 | Major (fix before Batch 1 switches A3 Level 4 on) | Map | `teaching/A3.json` slots and method cards; A3 mistakes | **The A3 text isn't written for Level 4.** (a) Level 4 has three terms or factors (add-like, add-unlike, add-mixed, multiply, divide), but every slot set names two numbers (`{f1}`, `{f2}`, `{a}`, `{b}`). The messages would show the first two numbers and look wrong, the same trust problem T2-2 fixed. (b) Negatives: no method card says "work with the size, then put the sign back". Slots `w`/`r` ("a ÷ b", "remainder") are undefined for −17/5, and JavaScript floor division gives −4 remainder 3, not −3 ⅖. The classic negative-mixed-number mistake isn't listed: −2 ¾ → −2 × 4 + 3 = −5/4 instead of −11/4 | (a) For three-term levels, use list slots (`{terms}`, `{rewritten}`) as A3.order already does, or write Level 4 messages of their own. (b) Add a method line "Negative: work with the size, then put the sign back" to A3.improper-to-mixed, mixed-to-improper, add-mixed, multiply and divide. Define `w` and `r` on the size. Add the mistake "treats −2 ¾ as −2 + ¾ (→ −5/4) [L4]" to A3.mixed-to-improper |
| T3-8 | Minor | Map | `teaching/A3.json`; map 3.2 rule 2 | **Smaller message defects found with real seeds.** (a) A3.improper-to-mixed message 1 at L3 (14/4): "remainder 2 goes on top: 3 ½". It should show 2/4 = ½. (b) A3.add-unlike message 2 always names `{f1}`, even when only the second fraction's bottom changes ("1/4 = 1/4"). (c) A3.add-mixed "adds tops and bottoms" is untagged, but at L3 (subtraction) it gives divide-by-zero or nonsense. (d) A3.simplify message 1 is written for a `(form)` mistake. Build plan 7.3 shows the standard form message for a form verdict, so it is unclear which one wins | (a) "…remainder {r}: {w} {r}/{b} = {right}". (b) Add slots `{changed}`/`{changedTo}` for the fraction whose bottom changes. (c) Tag it `[L1–2]`, or "addition only". (d) Rule: a form mistake's own message, if written, replaces the standard form message |
| T3-9 | Minor | Build plan | 7.2 "Choice drills" | **A3.compare is the slowest drill in the pilot.** With 8 of the last 9 and no fast track, it takes about 10.5 problems per level at 90% accuracy (simulated), against 4.2 for a numeric drill. That is about 27 problems to reach full on the easiest A3 idea. The 8-of-9 rule was set for **two**-option guessing; A3.compare has 3 options | Fast track for choice drills with 3 or more options: the first 5 first tries right (chance of guessing all 5 is 0.4%). Keep 8 of 9 after a miss, and for two-option drills |
| T3-10 | Minor | Build plan | 7.4, 7.5, 7.6, 7.9, 8.1 | **Gaps I hit walking through the engine.** (a) The Home **Review** card has no session rule: how many problems, in what order, whether mixed with fix-ups. (b) Inside a topic, what "Next to learn" opens is not stated. Once every sub-skill is at half, nothing sends the learner to the full problem they need for "learned". (c) "Step back one level" has no meaning at Level 1. (d) A routed fix-up whose target has **no** learned level (the learner skipped A2 and is routed to A2.lcm) has no level. (e) When a review drop takes a sub-skill below half, the topic's "learned" status is not defined (stays, or is reopened?) | (a) Review = up to 10 due items, oldest first, never the same sub-skill twice in a row. (b) Next to learn opens the first sub-skill in teaching order below half; when none are left, a full problem at Level 2 ("One full problem to finish A3"). (c) At Level 1, step back means the next problem shows the worked example first. (d) Use Level 1. (e) The topic stays learned; the sub-skill shows "review due". Add all five to the layer 15 scripted learners |
| T3-11 | Minor | Map | A4, A9, B17, C28, C30, E51, F58 mistakes | **Spot-check: six mistake entries in later batches still can't produce one wrong answer.** **A4.recurring-to-frac** "multiplies by 100 when only one digit repeats" gives the **right** answer (0.3̇ → 33/99 = 1/3), so it is dropped in every seed. **B17.quad-a** "forgets a common factor": the pattern `(_x + _)(_x + _)` can't hold the correct answer 2(2x + 3)(x + 1). **C30.holes**: "calls it an asymptote" isn't a point, and "the y-value from the uncancelled form" is 0/0. **F58.cum-freq** "plots at the midpoint": the site draws the graph. **C28.tau** "prefix error" and **A9.compound-measures** "mixes units" are vague. **E51.write** says "or R cos(θ − α)", but its pattern is sin only. Also, only 14 of 663 mistakes have level tags, all in A3 | Rewrite: A4 "writes the repeating digits over 9s ignoring the non-repeating part (0.16̇ → 16/99)"; B17.quad-a drop the entry (B17.fully covers it) or use pattern `_(_x + _)(_x + _)`; C30 "gives y from the cancelled form at the root of the **other** factor"; F58 "reads Q1 at n/2"; C28 "treats µF as 10⁻³ (10 kΩ × 100 µF → 1 000 s instead of 1 s)"; E51 `pattern={"_ sin(θ + _)" / "_ cos(θ − _)"}`. Script: every mistake needs an example with →, and level tags are part of the spec-stage sign-off |

---

## 5. Readiness verdict

**Batch 0 (the engine): ready to start**, provided v5 carries four engine-side edits that the engine builder needs from day one:
- the nudge / answer split in 7.3 (T3-1);
- a `solution` field in the contract (T3-2);
- the one-line collision change (T3-5);
- the small engine rules in T3-10.

None of them changes the architecture.

**A3 pilot: ready once these five paper fixes are in v5:**

| Blocker | What must change | Size |
|---|---|---|
| T3-1 | Rewrite the 35 A3 messages as nudges without `{right}`; script check | About 35 short edits |
| T3-2 | Add 15 slotted `solution` blocks; the worked example is filled from them | 15 short blocks |
| T3-3 | Move borrowing, mixed ×/÷ and simplifying to Level 2 in the A3 table; add the sign-off line | 5 table cells + 1 line |
| T3-4 | Fix A3.fp-of-amount-word's step tag; add the "skipped step" rule (the L2 rows come right with T3-3) | 2 lines |
| T3-5 | Collision ruling: drop only on "equals correct" | 1 line (map) + 1 line (build plan) |

T3-6 and T3-7 must be fixed before Batch 1 publishes, when A3 Level 4 switches on and the learner's pace goes up. T3-8 to T3-11 can go into the spec stage. Everything else about teaching is ready: the maths is correct, the engine rules are clear and testable, and A3 is a good model apart from the points above.

---

## 6. What improved across cycles 1–3 (teacher's view)

- **From question bank to course.** In v2 a wrong answer just showed the right value. Every sub-skill now has a method card, a worked example and one message per mistake, with a second try, fix-ups with "Back to your problem", and step help that fades from step-by-step to final answer only.
- **Mastery and review rules that can be tested.** "Learned" went from undefined to "5 of the last 6, or the first 3 right". Spaced review runs at 1, 3, 7, 21 and 60 days. It starts at half, spreads placed sub-skills over days 7–30, has a daily cap, and counts full-problem steps as reviews. Scripted learners in the test suite check every rule.
- **A fair route in for an adult engineer.** There is now test-out for any topic, a placement check that forgives one slip, an EE route, a fast track, later strands starting at Level 2, and locks that advise rather than block. In v2 an engineering graduate would have had to grind through column addition first.
- **A sensible study order and practice at choosing a method.** One interleaved 60-topic order replaces strand-by-strand, so all of precalculus no longer comes before Pythagoras. Topic mix sessions from 15 mix groups make the learner decide which method fits.
- **Mistakes the machine can actually spot.** About 50 vague entries became rules that give one wrong answer. Seven classic misconceptions were added (for example 2/5 × 3/5 = 6/5, and +20% then −20%). Value and form mistakes are separate, mistakes have level tags, and the messages use the problem's own numbers.
- **Marking that never feels unfair.** There are five verdicts, rulings for extra decimal places and trailing zeros, carry-on, and acceptance of rounded values as shown (`altStep`, `altFinal`). Graph readings have a tolerance, gradients are exact, and each topic has a calculator policy with an in-app calculator.
- **Prerequisites that hold.** Level gates (24 sub-skills), a prerequisite rule and the study order are all checked by script. A3 has no decimals, and its negatives are gated on A7.
- **Correct worked examples.** Six v2 examples didn't work (B18, B20, C35, E47, E53, A4); cycle 1 fixed them. Cycle 2 fixed a rounding tie (C32) and two broken chains (A6, D41). In cycle 3 I recomputed 18 more and found no errors.
