# Change log

Change history moved out of the plan documents. Newest last. Finding IDs refer to the review files in `cycles/cN/` (T = Teacher, D = Designer, P = Programmer).

## Topic map v3 (cycle 1; moved here from the v3 document)


v2's change log (from v1) is in Topic Map v2 and is not repeated here. Finding IDs refer to the cycle 1 reviews: T = Teacher, D = Designer, P = Programmer.

#### Main changes

- **Marking rulings in one place** ([section 5](#5-conventions-and-marking-rulings)): five verdicts; extra decimal places; trailing zeros; carry-on in step mode; rounded intermediates in final-answer mode (the "±1 in the last digit" allowance is gone); out-of-range angles; whole-number fractions; mistake collisions; graph-reading tolerance; normal distribution; calculator policy.
- **Teaching text** ([3.3](#33-teaching-text)): method card, worked example and one message per mistake for every sub-skill, plus a "Where this is used" line per topic and standard form messages. All 15 A3 sub-skills are fully written; the rest follow the template at spec stage.
- **Answer shapes** ([section 2](#2-answer-types-and-answer-shapes)): every Answer cell is now one type, `parts:` or `typeByLevel:`, and lists declare `items:`. No "or" between types is left (the script checks). Special answers now include "undefined", "doesn't exist" and "none".
- **Full-problem IDs** (`fp-` prefix): 63 in total, one per topic plus three more in A3. Every example was recomputed with SymPy and its answer printed. Fixed: B18 (now ends in 2 ± 2√3), B20 (now factorises), E53 (no longer a right angle), E47 (two-term final template), C35 (a real 3 × 3 system), A4 (whole-pens step).
- **Prerequisites and gates** ([section 6](#6-prerequisites-level-gates-calculator-and-placement)): a four-part rule the script checks; `gate:` notation for level locks (24 sub-skills). New edges: D38 needs A9; E51 needs E49; B20 needs B18. A3 no longer uses decimals or A9; its Level 4 negatives are gated on A7. Algebra levels in D37 and D44 are gated on B12. Levels lines that leaked (A4, A5, B21, C36) were rewritten.
- **Calculator and placement columns** added to the prerequisite table.
- **Mistakes**: about 45 vague entries rewritten as rules that give one wrong answer; 7 classic misconceptions added; 3 weak ones dropped; duplicated skills route their mistakes to the home sub-skill.
- **Scope**: 9 padding sub-skills merged or cut; 6 added (rates and areas under graphs as a bridge to calculus, standard graph shapes, trig graphs, recurring decimals split out). Net 436 → 433.
- **Machine-readable**: no escaped pipes; `check_topic_map.py` and the `skills.json` it writes are saved beside this file.

#### Merged, cut and added sub-skills

| Change | IDs |
|---|---|
| Merged | A9.length + A9.mass + A9.capacity → **A9.metric**; A5.discount and A5.tax → contexts of **A5.multiplier**; F57.variance → **F57.sd**; E49.amplitude + E49.offset → **E49.read-eq**; A10.place-value → **A10.bin-to-dec** |
| Cut | B16.synthetic, C35.inverse3 (see [section 9](#9-left-out-of-stage-1)) |
| Added | A4.frac-to-recurring, B14.rate, C23.graph-shapes, C23.chord-tangent, C25.area-under, E47.graphs |

No sub-skill ID has been published yet, so no rename list is needed.

#### Findings applied in this map

| Finding | What was done |
|---|---|
| T1-2 | Teaching text fields; A3 written in full (3.3, A3) |
| T1-4, P1-2 (map half), P1-20 | Gates, prerequisite rule, new edges, A3 forward links removed, C32/F56 note (section 6) |
| T1-5 | Levels lines that contradicted their sub-skills fixed (A1, A7, E46 and others); per-sub-skill level tables required at spec stage with sign-off (section 4) |
| T1-6 | All 63 full-problem examples recomputed; the six named ones fixed |
| T1-7 | Mistakes rewritten as single-answer rules; vague wordings banned by the script |
| T1-8 | Misconceptions added: A3.multiply, A5.repeated-change, F59.conditional, E55.phasor-add, B11.collect, D38.circle-area, E49.period-freq; weak ones dropped from A3.common-denom, C35.identity, E47.exact |
| T1-9 | Calculator policy ruling and per-topic Calc column, with F60 distribution functions |
| T1-11, D1-3 (map half) | Placement sample per topic |
| T1-12, P1-17 (map half) | One-line context vs story defined; 100 templates is the whole count |
| T1-13, D1-8, P1-5 | One verdict set and one ruling each for extra digits, trailing zeros, carry-on, angles, collisions, normal tolerance |
| T1-14 | Graph-reading tolerance |
| T1-15 | Carry-on in step mode; fingerprints may name a whole-problem misconception (A3) |
| T1-16 | B14.rate, C23.chord-tangent, C23.graph-shapes, C25.area-under |
| T1-17 | Routing: A3.common-denom → A2.lcm; E55.modulus → E54.size-direction; E51.find-r → D40.hypotenuse; E55.argument → E48.atan2 |
| T1-18 | Nine padding sub-skills merged or cut |
| T1-19 | A3 table: A3.equivalent and A3.of-amount use `typeByLevel`; whole-number answers ruled; A3.express-as-fraction L4 replaced, the old case moved to the A3 stories and `A3.fp-of-amount-word` |
| T1-20 | "undefined" special answer (E47) |
| T1-21 | Numeric part before a two-option choice: D40.is-right, F59.excl-vs-indep, C29.factor-thm, C29.multiplicity, E55.phasor-diagram |
| T1-22 | "3D" removed from E46 Levels; "measure" removed from E46.bearings; A6 powers at L4; E47.graphs added |
| T1-23 | A4.frac-to-dec split; D37.angle-facts and A5.convert state which fact or direction each level uses |
| T1-24 (map half) | "Where this is used" field; realistic EE number pools (section 7) |
| T1-25 (map half) | Command words given one meaning each (Conventions) |
| D1-12 (map half) | Lists never reveal how many answers |
| D1-13, P1-3 | `parts`, `typeByLevel`, list `items` |
| D1-15 (map half) | Figure labels at least 16 px, axis numbers at least 14 px |
| D1-21 (map half), D1-23 | Worked example field; standard "right value" messages |
| P1-6 | Full-problem IDs |
| P1-11 (map half) | Template defined as a pattern checked by value, with form conditions on the boxes |
| P1-19 | No escaped pipes; checking script and `skills.json` saved |
| P1-24 | Box-plot drawing dropped (and its 5-handle input); cumulative frequency graph drawn by the site |

#### Findings left to the build plan (engine, by the ownership rules)

T1-1, D1-1 (mastery, level-up and review: the only map-side constraint is that gated levels don't count towards "learned"), T1-3 (second try: the map supplies the mistake messages used as the nudge), T1-10 (fading step boxes), T1-11 and D1-3 engine parts (test-out, "EE route" view, never hard-lock), D1-2, D1-4 to D1-7, D1-9 to D1-11, D1-14, D1-16 to D1-20, D1-22, D1-24, D1-25, P1-1, P1-2 (batch order), P1-4, P1-7 to P1-10, P1-12 to P1-16, P1-18, P1-21 to P1-23, and the build-plan halves of the "Both" findings.

#### Declined, with reasons

| Finding | Reason |
|---|---|
| D1-1 (mastery table in the topic map) | The ownership rules give mastery to the build plan |
| T1-12 (move templates to B22 and E51) | Moving one template would leave those topics below the 3-template minimum; one-line contexts cover their Level 4 instead |
| T1-17 (merge E55.modulus, E55.argument, E51.find-r) | Kept as separate context drills, as the finding allowed, with mistakes routed; E51.find-r routes to D40.hypotenuse because E54 is not a prerequisite of E51 |
| T1-21 for E53.choose-rule | No natural numeric first step; it keeps the stricter choice-drill mastery bar instead |
| T1-22 (add E46.3d) | "3D" removed from the Levels line instead; 3D Pythagoras stays in D40.3d |
| P1-5 (±0.0005 for normal probabilities) | Replaced by a cleaner ruling: z is exact to 2 dp, so tables and calculators agree, and only ±0.0001 is needed |
| D1-8a / T1-15 (keep follow-through in final-answer mode) | Final-answer mode accepts the rounded-intermediate result instead, which is the only follow-through case that matters there |

## Topic map v4 (cycle 2)

v3 1,578 lines → v4 1,544 lines (28,035 → 27,245 words). Scope unchanged: 60 topics, 433 sub-skills, 63 full problems.

### Main changes
- **Answer-cell grammar** (section 2, P2-3): a 9-line formal grammar plus a settings table per type. All 433 cells rewritten to it (`decimal(sf=3)`, `template(kind=boxes, pattern="_ remainder _")`, `parts[(a) … ; (b) …]`, `typeByLevel[L1–2 … ; L3–4 …]`). `check_topic_map.py` parses every cell with `answer_grammar.py` (0 failures) and writes the parsed `answerSpec` into `skills.json`. Free-text labels moved to `label=`/`labels=`; nesting allowed both ways; list counts shown only with `count=shown`.
- **Template comparison** (P2-2): `kind=` expr / boxes / ratio / digits / recurring / prefix / matrix, each with its value and form rule. C35.size is now boxes (3 × 2 ≠ 2 × 3); remainders, h/min, bounds, Σ, sine-wave boxes compare position by position. Default accuracy for non-exact boxes (angles 1 dp deg / 3 sf rad, else 3 sf).
- **Graph input** (P2-1, D2-12): marked by what the handles define (`match=` line, parabola, abs, sine, pieces, points, point, vector, interval), table in 8.2. Every graph-input has `fallback=<shape>` capturing everything the drag does (B22.mod-graph: vertex and another point; B14.plot-line and B18.sketch: parts, not lists).
- **Fraction and mixed-number entry** (D2-4): empty bottom = whole number; either part of a mixed number may be empty. Ruling updated.
- **Templates, not lists, where the question shows the blanks** (D2-5): A3.equivalent L3–4 and A3.fp-add-mixed step 2. Lists that show their count say `count=shown`.
- **Mistakes** (T2-1, T2-11, T2-12): level tags (`[L2+]`, `[L4]`, `[L1, L3–4]`); `(form)` marker for 7 form mistakes; collision ruling no longer redraws (a seed with no fingerprint is fine; wrong answers get the method card). Vague entries rewritten (A1.add, A1.long-div, A1.times-tables, A3.order, A4.multiply, B12.form-solve, C31.arith-sum, F58.bar, F59.relative-freq); A8.index-laws untypeable mistake replaced; A9.eng-notation mistakes fit the prefix template. New A3 mistakes: A3.order "lists them largest first", A3.add-mixed "adds tops and bottoms of the fraction parts" (→ A3.add-unlike), A3.of-amount L4 reverse. Script bans "neighbouring", "wrong number of", "wrong total", "= X or Y" and checks every A3 level has a value mistake.
- **Teaching text as data** (P2-4, T2-2, T2-19, T2-13): `teaching/A3.json` holds A3's method cards, worked examples (level + inputs + lines), messages with seed slots (`{a}`, `{right}`, `{wrong}` …) and "Where this is used". Pilot fixes: reverse of-amount method line and mistake, "simplify" step in improper-to-mixed, add-mixed example split into lines, distinct divide messages, "give as an improper fraction" at A3.multiply L3–4. The script validates limits and slots and merges teaching text into `skills.json`; 17 lines of A3 prose left the document.
- **Structured `skills.json`**: mistakes `{text, kind, levels, routeTo, message}`, `uses`, `figure` (from 8.3), `calc` `{policy, exceptions[{subskill, policy, fromLevel}]}`, full-problem `steps` `{subskill, value[, box]}` and `answer`, `markingFlags` read from section 5, `studyOrder`, `mixGroup`, A3 level tables.
- **Rulings** (section 5): step mode accepts the value worked from the previous step's value as shown (`altStep`, T2-6; D38.fp-wire 0.573 Ω, E53.fp-ship 23.5°/063.5° noted); gradients from drawn chords/tangents are exact, not readings (T2-14); C32 approximation accuracy rule; money rounding by currency (P2-16).
- **Full-problem levels** (T2-8): general definition in section 4; A3's four problems have level rows.
- **Study order and mix groups** (data for T2-7, T2-10): one 60-topic interleaved order (script-checked against prerequisites) and 15 mix groups.
- **Fixed examples** (recomputed with SymPy): C32 now "to 4 sf", answer 1.010 (3-term estimate 20203/20000 sat on a 5-sf tie; true 1.0101525); A6.fp-concrete uses 1 400 kg → 400 kg (no decimals tagged to A3); D41.fp-circle adds the radius step (centre (2, 6) to (5, 10) = 5).
- **Calc** (T2-17): A8 "no-calc (calc: A8.bounds L3+, A8.tolerance)".
- **Figures** (D2-19): figure labels are the only text below 20 px.
- **Cuts**: "What changed in v3" (76 lines) moved here; ownership paragraph reduced to one sentence; section 1 column table folded into a sentence; A3 teaching prose moved to JSON.
- **Data files**: `answer_grammar.py` new; `check_batch_order.py` reads the v4 `skills.json` structure (passes); `families.json` unchanged (161 families, 433 members).

## Build plan v3 (cycle 1; moved here from the v3 document)

v2's change log (from v1) is in Build Plan v2 and is not repeated. Finding IDs refer to the cycle 1 reviews: T = Teacher, D = Designer, P = Programmer. Word count: v2 9,084; v3 10,903 (+20%, for the new learning-engine, screens and keypad sections).

#### Main changes

- **Scope** matches Topic Map v3 (60 / 433 / 63); F56 in Batch 1; D before C; pilot widened to A1–A3; `check_batch_order.py` proves the order.
- **161 generator families** with auto-filled spec skeletons.
- **Contract v3:** `parts`, `typeByLevel`, list `items`, teaching text as data, `fp-` full problems, math vs presentation hash.
- **New sections:** learning engine, screens, keypads, page style and accessibility.
- **Libraries:** working math.js build (94.4 KB) and input normaliser.
- **Testing:** oracle method per type, caching for ~2-million-problem runs, system Chrome, required on-phone self-test.
- **Runs:** full about 78–94, lean 25–32; about 22–28 sessions (full) or 36–44 (lean).

#### Findings applied

Programmer: P1-1 (4.1, 19), P1-2 batch-order half (17.3, 18), P1-3 (5.4, 9), P1-4 (6, 11, layers 8 and 12), P1-5 build half (5.3, 5.4, 6), P1-6 (5.1, 5.6), P1-7 (14.3), P1-8 (14.2), P1-9 (15, 17.4), P1-10 (4), P1-11 build half (5.4, 6), P1-12 (5.1, 5.2, 5.5), P1-13 (5.2), P1-14 (11, 13.2, 17.1), P1-15 (2, 14.4, 14.5), P1-16 (12.1, 17.2), P1-17 (12.2), P1-18 (2, 15, 14.1), P1-19 (3), P1-20 (3, 7.2, 7.9), P1-21 and P1-22 (11), P1-23 (20).

Teacher (build halves): T1-1 (7.1, 7.2, 7.5), T1-2 (5.3, 7.3, 16.1), T1-3 (7.3), T1-4 (18), T1-5 (4.2, 17.4), T1-9 (7.10), T1-10 (7.7), T1-11 (7.8, 7.9, 8.2), T1-12 (12.2), T1-13 and T1-15 (5.3, 5.4, 6), T1-14 (5.4), T1-20 (9), T1-24 (7.6, 8.1), T1-25 (15).

Designer: D1-1 (7.2), D1-2 and D1-25 (8.1), D1-3 (7.8), D1-4 (8.2), D1-5 (8.3), D1-6 (7.6), D1-7 (7.4), D1-8 build half (6), D1-9 to D1-11 (9), D1-12 build half (9), D1-13 build half (5.4, 9), D1-14 (9), D1-15 build half (12.1, layer 13), D1-16 (10, 11), D1-17 (13, 17.1), D1-18 (10), D1-19 (10, layer 16), D1-20 (10), D1-21 (7.3, 8.1), D1-22 (7.3), D1-23 (7.3), D1-24 (6, 9, 13.3).

#### Declined or applied differently

| Finding | Reason |
|---|---|
| P1-5 (per-spec `tol` overrides, logged) | Declined. Tolerances come only from the topic map's rulings; a per-spec override would bring back the two-rulebooks problem |
| P1-20 (`requiresByLevel` field) | Applied differently: the topic map's `gates` field (from level, needs topics) already says this |
| P1-1 (lean at 30–40 runs) | Applied differently: families and orchestrator-written specs bring lean to 25–32 |
| T1-1 ("learned" spread over 2 days; choice drills 12 of 15) | Declined. Retention is handled by the review queue (first review after 1 day), and a 2-day rule slows an adult relearning known material. Choice drills use 8 of 9, since two-option choices now come after a numeric part |
| T1-11 (test-out of 8 mixed L2–L3, 7 right) | Applied differently: built from the topic map's L3 placement samples plus one full problem, so the test matches what the map says best shows the topic |
| D1-3 (placement by one L3 full problem per topic, crediting each step) | Applied differently: full-problem steps include sub-skills from other topics, so crediting them would mark the wrong topics; placement uses the map's placement samples |
| D1-9 (comma key on the number pad) | Declined: commas inside numbers are ignored by the Conventions, and lists and points use separate boxes |
| D1-1 ("topic learned" = all sub-skills half) | Applied with one addition: one full problem of the topic right, so a topic isn't learned without putting its steps together |
| D1-6 (Quick mix wording) | Applied, with review items first, so the spaced-review queue drains |
| P1-10 (200–250 modules) | Applied more tightly: a table-by-table grouping gives 161, with headroom to about 190 if the spec stage splits families |

## Build plan v4 (cycle 2)

v3 10,903 words → v4 10,185 words (−7%). Scope unchanged (60 / 433 / 63; 161 families). Finding IDs: T = Teacher, D = Designer, P = Programmer (cycle 2 reviews).

### Main changes

- **Contract v4** implements the map's answer-cell grammar via `answerSpec` in `skills.json` (P2-3); Batch 0's own parser dropped. Template `kind=` comparisons (P2-2); graph input marked by `match=` with `fallback=` (P2-1); choice keys and list duplicates (P2-17); `slots` and seed-filled messages (T2-2); `altStep` (T2-6); level-tagged mistakes, no redraw for fingerprints, drop rate per level (T2-1); teaching text read from `skills.json` (P2-4, T2-19).
- **Seed stability** (P2-5): `fromInputs(level, inputs)`; worked examples stored as inputs; inputs schema per sub-skill (P2-9); fixer may re-record golden snapshots of bumped generators, schema changes go to triage.
- **Checker and normaliser** (P2-7, P2-8): keypads emit tokens; slot rules for sin2x, √x+1, 2^3x; stacked fraction replaces inline ÷; e only from its key; no i/j keys; exact-mode switch and sample-point redraws. Checker and oracle tables merged.
- **Keypads** (D2-2, P2-6, D2-4): one exact grid per pad (number, fraction with ↓ and ±, 6-column two-layer algebra pad with + × a/b and functions); strip for hide, specials, Calc; template boxes bring their own pad; `count=shown` lists.
- **Phone layout** (D2-1, D2-3, D2-6, D2-7, D2-11, D2-13, D2-18): keypad ≤ 292 px and slides away after Check; text size scales content only; figure thumbnail strip and `asks` summary; modal views allowed with Close at bottom; landscape rule; graph gestures, focusable handles; screen-reader rules; safe area; reduced motion; layout tests at 390 × 660 and 375 × 550 at 20 and 28 px.
- **States table** (D2-8): loading, offline save, missing topic, generator and KaTeX errors, storage full, empty, bad import, new build.
- **Learning engine:** review from half (T2-3); placement retry, direct-dependant skipping, pause at 40 (T2-4, D2-17 part); placed reviews spread over days 7–30, daily cap 15, implicit review (T2-5); Next to learn from `studyOrder` (T2-7); fast track (minimum 3), lower levels marked, later strands start at L2 (T2-9); Topic mix from mix groups, Quick mix never repeats a sub-skill (T2-10); routed fix-up level (T2-16); rounding-skill form verdicts and "full problem right" defined (T2-20); stored status with dates and gate-open rule (P2-13); coming back after a break (D2-9, P2-14); drill header, End session, first-visit method card (D2-15); topic rows simplified (D2-16).
- **Dark mode only** for Stage 1 (D2-14).
- **Storage** (P2-13, D2-10): every field listed; last 20 seeds per version instead of 50 IDs (166,000 vs 866,000 characters at full scope); migrations in sequence; gzip export as a `.json` file via the share sheet, text fallback.
- **Offline** (P2-15): fonts preloaded without a service worker; honest statement that only the single-file copy reopens offline; optional host-you-control row.
- **Pipeline:** pilot contract probe of 6 later sub-skills (P2-10); solver files split by strand with a budget (P2-18); conventions file made by script, money by currency (P2-16); builder work sized in sub-skills (P2-12).
- **Runs** (P2-11): full about 89 typical / 112 most (was 78 / 94); lean about 25–39 (was 25–32); timeline about 26–32 sessions full, 38–46 lean (was 22–28 / 36–44); recalibration rule after the pilot.
- **Cuts:** "What changed in v3" moved here; checker and oracle tables merged; §19.3 comparison folded; math.js history and repeated facts removed; Key words trimmed; family counts merged into the batch table; engine-builder row, light theme, skill-map sub-skill list and Self-test screen row removed.

### Declined or applied differently

| Finding | Reason |
|---|---|
| D2-17 (top-down placement walk) | Declined: passing an end topic would credit untested prerequisite sub-skills. The 40-problem cap becomes a pause point, and the retry and direct-dependant rules (T2-4) cut the cost of the bottom-up walk |
| D2-1 ("keypad ≤ 45% of visible height") | Applied as a fixed 292-px maximum (44% of 660 px) plus the visibility assertions, which also hold at 375 × 550 where 45% would be too small for 48-px keys |
| D2-2 (5-row algebra pad with 123/xy switch) | Applied with 6 columns so + × ( ) and the function keys fit on two layers; strip + 4 rows + Check everywhere |
| P2-7 (state a "/ before implicit product" rule) | Applied differently: no inline ÷ in expressions; the stacked fraction makes the grouping explicit |
| P2-12 (`answerTypes` in `families.json`) | Applied differently: the skeleton script lists types from `skills.json`; work sized in sub-skills |
| T2-10 (Topic mix from any learned topic) | Applied with the map's mix groups as the source, restricted to sub-skills at half or better |
| D2-9 ("Catch-up: 10 at a time") | Merged with T2-5's daily cap (15, a setting), so there is one limit, not two |
| P2-15 (another host) | Kept as an optional host-check row for the user to decide, not a default |

## Topic map v5 (cycle 3)

v4 1,544 lines → v5 1,541 lines (27,245 → 28,856 words; the growth is the A3 level ranges, step tables and the 3.3 rules). Scope unchanged: 60 topics, 433 sub-skills, 63 full problems. Mistakes 663 → 666 (8 form, 18 level-tagged, 13 routed, 6 tied to a part). All A3 teaching data is in `teaching/A3.json`, not the document.

### Main changes
- **Two-tier mistake messages** (T3-1): every A3 message is `{nudge, answer}`. The nudge (first wrong try) names the error, the rule and the first step with the seed's numbers, never `{right}` or an `answerSlots` slot; the answer tier (second try) ends with the answer. Script-checked for all topics.
- **Solutions** (T3-2): a slotted `solution` (2–5 lines shown, `?` lines dropped when they do nothing, bold answer last, may vary by level) for all 15 A3 sub-skills. The worked example is now just level + inputs; its lines are the solution filled from them (stored lines are rejected by the script). Also new per sub-skill: `inputs` schema (typed vocabulary in 3.3) and `question` stem.
- **Core cases by Level 2** (T3-3): A3 borrowing, carry, mixed × and ÷, simplifying in improper-to-mixed, fraction answers to "of an amount" (now `typeByLevel[L1 integer ; L2–4 fraction(any)]`), improper sums in add-like and shared-factor LCDs all moved to Level 2; spec sign-off line "core case by Level 2" in section 4; A4's Levels line divides by a decimal at L2. The A3 level table now carries number ranges and which levels subtract.
- **Full-problem levels and steps** (T3-4, P3-2, D3-13): rule changed to "each step uses a case from its sub-skill's Levels 1 to n"; rows may narrow a step; "(skipped when …)" steps. Step tables with a **Spec** column (parsed by the grammar, default = the sub-skill's cell) for A3.fp-add-mixed, fp-sub-mixed (borrow box `3 3/12 = 2 _/12`) and fp-mult-div-mixed. A3.fp-of-amount-word keeps whole-metre answers (no fraction subtraction under an A1 tag); fp-add-mixed and fp-sub-mixed L4 drop negatives; fp-mult-div-mixed L1 is mixed ÷ whole. Fingerprints recomputed with SymPy (fp-mult-div-mixed: 3/4, 4 11/16, 16/75; fp-sub-mixed: 2 7/12). `skills.json` full problems gain `question`, a clean `answer` (no stray full stop) and per-step `answerSpec`, `specFrom`, `skipWhen`.
- **Collision ruling** (T3-5): a mistake is dropped only when it equals the correct answer; mistakes sharing a wrong answer show a combined message if written (A3.compare and A3.order have one) or else the first listed. A3.compare L2 coverage 34% (v4 ruling) → 93% with v5 ruling and trap seeds.
- **Level 4 and negatives** (T3-7, P3-5): A3 inputs are `terms`/`ops` lists at every level; slots are list-shaped; mistakes defined for three terms (A3.add-like running-top rule, A3.add-unlike tops-and-bottoms with "not applicable when the bottom ≤ 0", A3.add-mixed carry/borrow on the wholes-and-fractions sums). "Negative? Work with the size, then put the sign back" in three method cards; `w` and `r` defined on the size; new mistakes A3.mixed-to-improper "treats −2 ¾ as −2 + ¾" [L4] and A3.compare "ignores the minus signs" [L4].
- **Degenerate fills** (P3-4): conversion slots list only fractions that change; "No filled text may read X = X"; negatives after an operator bracketed; plain-text formats fixed. Answers never equal a number in the question (edge case).
- **Probe scope** (P3-1): `"scope": "probe"` teaching files are validated for the sub-skills they list only; `skills.json` topics carry `teachingScope`. Tested with a B18.discriminant draft (not shipped).
- **Grammar** (P2-3 remainder, P3-9): `pattern=digits(N|fit)` and `pattern=matrix(R×C|fit|row)` replace the 8 prose patterns (A10 ×4, C35 ×4); every quoted pattern must contain a box. `interval` added to default accuracy (D3-2).
- **Mistake parts** (P3-8, part): `(a)` prefix stored as `part`; applied to B18.discriminant, D45.describe, F58.cum-freq.
- **Other A3 text fixes** (T3-8): simplifying step in improper-to-mixed messages and solution; `conv` slot for the fraction that changes; tops-and-bottoms in add-mixed only "in an addition"; form-mistake messages replace the standard form message; A3.improper-to-mixed gets the "leaves the fraction part unsimplified" form mistake. A3.mixed-to-improper answer is now `fraction(simplest)` (typing the mixed number back no longer passes).
- **Later-batch mistakes** (T3-11): A4.recurring-to-frac, A9.compound-measures, B17.quad-a, C28.tau, C30.holes, E51.write (sin and cos patterns), F58.cum-freq rewritten as single-answer rules.
- **Conventions**: letters are case-sensitive, so capital I (current) is a variable (D3-1 map note).
- **Dry run** (`v5/work/`): generators for all 15 A3 sub-skills (`a3gen.mjs`, adapted from `scratch-review3`), harness `a3dry.mjs`, SymPy oracle `a3_oracle.py`. 1,000 seeds × 4 levels × 15 sub-skills = 60,000 problems: 0 unfilled slots, 0 degenerate fills, 0 nudges showing the answer, all solutions 2–5 lines ending in the bold answer, worked examples rebuilt from inputs; oracle 60,000 answers + 98,349 mistake values, 0 disagreements. Coverage 100% at 51 of 60 levels, mean 96.5%, lowest A3.compare L1 48%.
- **Cuts**: contents and Notes-markers lists folded into paragraphs; section 10 check list folded; A3 fp-of-amount-word kept as a chain. New section 11 "Ready to build".

### Dry-run guesses (programmer review, section 3) resolved on the map side
| Guess | Resolution |
|---|---|
| 2 inputs-schema type words | 3.3 vocabulary (`int`, `fraction`, `mixed`, `text`, `quantity`, `bool`, `op`, "X or Y", "list of X"); A3 schemas in `teaching/A3.json` |
| 3 the `op` symbol | Inputs use ASCII "+", "-", "*", "/"; displayed text uses + − × ÷ |
| 4 message rendering | Plain text, formats in 3.3 (a/b, "2 3/4", −, brackets after an operator, template answer as filled pattern, choice as option) |
| 7 question wording | `question` stems per sub-skill in the teaching file |
| 8 A3 number ranges | A3 level table |
| 9 levels with subtraction; positive answers | A3 level table and its lead paragraph |
| 10 tops-and-bottoms on a subtraction | add-unlike: "(or subtracts)", not applicable when the bottom ≤ 0; add-like, add-mixed: "in an addition" only |
| 11 L4 three-term inputs, mistakes, slots | `terms`/`ops` lists at every level, list slots, mistakes defined for three terms |
| 17 parsing the bold worked-example answer | Gone: the worked example is the solution filled from inputs, with `{right}` in bold |
| "spec equals answerSpec" with `pattern=shown` / sets | Section 2: the generator emits the concrete pattern it shows (layer 1 compares that) |
| Steps carry an answer spec | Step Spec column; default the sub-skill's cell |
| Probe vs whole-topic teaching files | `"scope": "probe"` |

Guesses 1, 5, 6, 12–16 (value encoding, `features`, `asks`, module export, pad tokens, a/b slots, cyrb128 vectors, fraction.js BigInt) are contract and engine matters for the build plan.

## Build plan v5 (cycle 3)

v4 10,185 words → v5 10,167 words (`wc -w`). Scope unchanged (60 / 433 / 63; 161 families). Runs and timeline unchanged (about 89 / 112 full, 25–39 lean; 26–32 / 38–46 sessions), with a note that Batch 0 is the likeliest place for 2–3 extra runs. Finding IDs: T = Teacher, D = Designer, P = Programmer (cycle 3 reviews).

### Main changes
- **Start here** section: six gated steps for the first session (workspace and script re-run, host-check page, publish, your Safari and Claude-app runs today and next day, fallbacks recorded, your decisions).
- **Data packing** (P3-3): `tools/pack-data` splits `skills.json` into `data/index.json` (first load; 16 KB gz measured, about 25 KB with search terms) and `data/<topic>.json` (loaded with the topic, counted inside its 40 KB budget with its generators; A3 8.3 KB). Generators read data at run time; probe sub-skills are never published. Offline total projected after the pilot; options brought to the user above 1.4 MB.
- **Contract v5:** module shape and wrapper; cyrb128 variant and frozen vectors; value encoding per type; `asks` with `vars` and a summary rule for bare questions; per-box pads (`boxes`); `features` schema; concrete patterns accepted by layer 1; step `answerSpec`/`skipWhen` from the map (P3-2); `part`-tied mistakes; fraction.js BigInt serialisation through `lib/canon.js`; teaching-text contract tests for nudges, answer tiers, solutions and "X = X" (T3-1, T3-2, P3-4 engine halves).
- **Checker:** fractions in number boxes (D3-2); mistake matching under the v5 collision ruling with combined messages and first-listed routing (T3-5); normaliser rules for case-sensitive letters including capital I (D3-1) and "number after a letter" as unreadable (P3-6 rule-2 gap); empty top and zero bottom unreadable.
- **Engine:** two-tier messages and the solution after the second wrong try (T3-1, T3-2); choice fast track for 3+ options (T3-9); Review session rule, Next to learn inside a topic, step back at Level 1, routed fix-up to an unlearned target, topic stays learned (T3-10); one-step-back after a fixed failed review and a **new-learning throttle** (T3-6), simulated over 200 days (`scratch-bp5/backlog.py`): v4 rules up to 94 waiting at 3 a day and 90% right (252 at 4 a day, 80%); v5 rules at most 7 (15 in the worst case run), at the cost of finishing 433 sub-skills around day 173 instead of 144.
- **Layout** (D3-3 to D3-6, D3-9, D3-10): keypad 300 px with a 44-px strip that holds only short tokens; worded special answers as content buttons; prefix chips as a choice row; no separate preview line (boxes draw their own math); 80-px figure-and-summary row above the current prompt; drill card collapse rule; feedback order verdict → button → message → answers → solution; hidden-keypad bar; "How?" in the drill header. Mock-up updated (`scratch-design/mock.html`, `shoot.js`; v4 copies kept as `mock-v4.html`, `shoot-v4.js`, `measure-v4.json`, `shots/`) and re-rendered with Playwright and system Chrome at 390 × 660 and 375 × 550, 20 and 28 px: **68 of 68 renders pass** the layer 16 assertions (`measure-v5.json`, `shots-v5/`). The first pass failed 4 (drill and interval questions at 28 px, a summary line), fixed by the card collapse rule and drawing number-box fractions inside one box.
- **Keypads:** per-problem letters from `asks.vars` with the main variable on the 123 layer (D3-1, D3-12); `number+frac` pads (D3-2); editing model table shared by the checker builder and the layer 12 pair generator (D3-7, P3-6 guess 14); keypad echo, keypad reading order and focus rules (D3-8).
- **Testing:** layer 5 defaults (200 distinct inputs or a recorded reason; 5% answer cap; drop rate counts only "equals correct") (P3-7, T3-5); layer 7 step specs and skipped steps; layer 8 fractions in number boxes, worded answers, case-sensitive letters; layer 13 touch tests at 375 × 550; layer 15 pace runs; layer 16 fixtures from the mock-up (D3-10).
- **Host check:** file pick and long paste (D3-11); JSON on demand; 300-px keypad with bottom bar.
- **Pilot:** the 15 A3 dry-run generators in `v5/work` become the pilot's reference: ported to the contract with shared solvers and the same inputs schemas, their 60,000 answers kept as a cross-check fixture; the pilot oracle is still written fresh by the oracle writer.
- **Cuts:** key words to a paragraph; environment, screen list, states, builders, page style and generator fields as lists; the runs and timeline tables merged; math.js import list, storage character counts and repeated facts removed.

### Dry-run guesses (programmer review, section 3) resolved on the build side
| Guess | Resolution (plan section) |
|---|---|
| 1 how `answer.value` is written per type | Value encoding table (5.3) |
| 5 `features` schema | `{name: number or boolean}`, names from the signed-off level table; layer 6 (5.3) |
| 6 `asks` for a bare-number question | All keys optional; summary is the filled stem on one line (5.3) |
| 12 family module export shape | `{family, members: {id: {version, draw, build}}}` and the engine wrapper (4.1) |
| 13 fraction-pad token names; empty top or zero bottom | Token list in the contract note (17.2); both "Can't read this", not wrong (6) |
| 14 the a/b key's slots | Editing model (9.5): → goes top → bottom → out |
| 15 cyrb128 variant and vectors | bryc's public-domain cyrb128 over UTF-8 bytes, as in `work/lib/rng.js`; ten vectors frozen in Batch 0 (5.1) |
| 16 fraction.js BigInt and `JSON.stringify` | `lib/canon.js` with `toFraction()`; lint ban (5.2, 5.5) |
| P3-6 rule 2 gap (`x2`, `(x+1)2`) | Normaliser rule 3: unreadable, "put the number first" (6) |
| "Spec equals `answerSpec`" with `shown` / sets / `fit` | Layer 1 accepts the concrete pattern (5.4) |
| Steps carry an answer spec (engine half) | Generator emits each step's concrete spec from `answerSpec`/`specFrom`; `skipWhen` steps omitted; layer 7 (5.3) |
| Probe teaching scope (engine half) | Probe sub-skills tested through every layer, dropped at publish (3, 17.3) |

Guesses 2, 3, 4, 7–11 and 17 were resolved by Topic Map v5.

### Declined or applied differently
| Finding | Reason |
|---|---|
| D3-5 (preview only for expressions) | Applied differently: no preview line at all; every box draws its own content, which removes the duplicate for every type and frees the 40–50 px the expression step needed at 28 px |
| D3-6 (prefix chips in the strip) | Applied differently: 8 prefixes plus ▾ can't fit at 44 px each in 358 px, so a prefix box is a choice row under the box |
| D3-3 (collapse worked steps after 2 lines at 28 px) | Not needed: with the button straight after the verdict, every feedback render passes without collapsing the solution |
| D3-12 (x replaces `.` or return to 123 after a letter) | Applied as the problem's main variable on the 123 layer in place of `.`, which moves to the xy layer; layers stay until switched |
| D3-6 worded answers as stacked full-width buttons | Applied as one row of equal-width buttons whose labels may wrap, so two answers cost one row; verified at 28 px on 375 × 550 |
| T3-6 (a) pace guard only | Strengthened: a throttle (1 new a day with any backlog, none above the cap) as well as Review first, because the guard alone only halves the pile; (b) applied as "one step back if the fix-up clears the same day" |
| P3-3 "inside its 40 KB budget" | Applied as generators **plus** data under 40 KB per topic, so data growth can't hide |

## v5.1 (5 December 2026): the user's five decisions
- **Topic map:** A3.add-like gains a subtraction mistake (L2 coverage 71% → 100%); A3.add-mixed keeps one method (carry or borrow one whole) with positive answers at every level, L4 limited to at most one carry or borrow (coverage 88%), and drops its A7 gate; new sub-skill **A7.signed-fractions** (434 sub-skills; A7 now depends on A3); new family A7/signed-fractions (162 families); **review bundles** rule in §3.1; `check_topic_map.py` reports review coverage (148 of 434 today). Open questions replaced by the decisions.
- **Build plan:** strict review credit (step mode only), bundles served first in Review and Quick mix, drilling never limited; staffing chosen (full team for Batch 0 and the pilot, then per strand); self-hosting later on Netlify or similar, so the build stays host-neutral; batch totals updated; `work/backlog.py` copied in and to be re-run with bundles.
- **Dry run re-run:** 60,000 problems, 0 unfilled, 0 degenerate, 0 revealing nudges; oracle agrees on all answers and 99,655 mistake values.
