# Math Practice Site — Generator Build Plan, version 5.1

How the site is built: the problem generators, the answer checker, the learning engine, the screens, and how all of it is tested, reviewed, fixed and backed up.

Version 5 (review cycle 3, the last), matching **Topic Map v5** and its data. Changes: `cycles/CHANGELOG.md` ("Build plan v5"); decisions with reasons: `cycles/DECISIONS.md`. The map owns content and marking rulings, this plan the engine; "Map §N" points to the map without restating it.

## Contents

[Start here](#start-here) · [1. Key words](#1-key-words) · [2. Environment](#2-ground-rules-from-the-environment) · [3. Data](#3-sources-of-truth-and-how-data-reaches-the-phone) · [4. Families](#4-generator-families-and-spec-sheets) · [5. Contract](#5-the-generator-contract-version-5) · [6. Checking](#6-checking-answers) · [7. Engine](#7-the-learning-engine) · [8. Screens](#8-screens-navigation-and-states) · [9. Keypads](#9-keypads-and-answer-input) · [10. Style](#10-page-style-and-accessibility) · [11. Budgets](#11-libraries-loading-and-size-budget) · [12. Figures](#12-figures-and-word-problems) · [13. Saving](#13-saved-progress-offline-use-and-report-problem) · [14. Testing](#14-testing) · [15. Agents](#15-agents-and-parallel-building) · [16. Review](#16-review-and-fixing) · [17. Pipeline](#17-pipeline-stages-and-gates) · [18. Batches](#18-batch-order) · [19. Runs](#19-agent-runs-cost-and-timeline) · [20. Backups](#20-backups-and-keeping-state) · [21. Your part](#21-your-part) · [22. Left out](#22-included-and-left-out) · [Ready to build](#ready-to-build)

---

## Start here

The first working session does the **host check** (Batch 0, step 1). Each step has a gate; nothing moves on until it passes.

| # | Who | What | Gate |
|---|---|---|---|
| 1 | Me | Make the workspace: `STATUS.md`, git repository, and the v5 data (`skills.json`, `teaching/`, scripts, `families.json`, `work/`). Re-run `check_topic_map.py` and `check_batch_order.py` | Both pass; `skills.json` regenerates byte for byte |
| 2 | Me | Build the host-check page ([17.1](#171-batch-0-step-1-host-check)): one HTML file, a service worker, a font, an on-demand script and JSON file, a test keypad, and **Copy results**. Each test runs from a button and writes one result line | No console errors in system Chrome; the artifact screenshot tool shows it |
| 3 | Me | Publish it as a private artifact and send you the link | Link opens |
| 4 | You | Open it **in Safari** and **inside the Claude app**; run every test; try Add to Home Screen; paste the results. **Next day**, reopen and paste again | Two pastes |
| 5 | Me | Record results in `STATUS.md`; choose the fallback for every failed row | Every row has a result and a fallback |
| 6 | You | **Decided 5 Dec 2026:** backups to GitHub (`rjb-AI/math-practice-site`); self-host later (Netlify or similar, [13.2](#132-offline-use)); full team for Batch 0 and the pilot, then full, lean or middle per strand ([19](#19-agent-runs-cost-and-timeline)) | Recorded in `STATUS.md` |

Then Batch 0 proper starts with the contract and design note ([17.2](#172-batch-0-the-engine)).

---

## 1. Key words

**Generator:** code that makes endless problems of one kind from a level and a **seed** (0 to 999,999; same generator, version, level and seed = the same problem on any device). **Inputs:** the values a generator draws for one problem; the same inputs always rebuild it. **Family:** one generator module serving several sub-skills through a preset table. **Solver:** a plain function doing one piece of math (`addFractions(a, b)`), optionally with a named mistake switched on; drills and full problems share them. **Contract:** the fixed shape of every generator's output. **Oracle:** a separate Python program, written by a different agent, that works out each answer on its own. **Agent:** a separate copy of Claude given one job, starting cold; the **orchestrator** is me. **Gate:** a check that must pass before work moves on (not the map's **level gate**, `gate:`). **Token:** one key press as the keypad sends it (`"7"`, `"frac"`, `"var:I"`).

JavaScript (JS) runs in the browser, Node runs it outside one. Sizes are gzip-compressed (gz); KB = kilobyte, MB = megabyte, px = CSS pixel.

---

## 2. Ground rules from the environment

- The site is a private web artifact (a page hosted by Claude): HTML and JS, several files allowed, no server, no AI (artificial intelligence) at run time → everything (typesetting, checker, fonts, content data) is bundled; nothing is fetched from the internet.
- You mainly use an iPhone, probably Safari → phone-first screens, custom keypads, an on-phone self-test as a **required** publish gate ([14.4](#144-on-phone-self-test-required-gate)).
- It must work offline and keep progress → the host check proves what the host allows.
- My workspace reaches only package sites (npm, pip) → **WebKit (Safari's engine) can't be installed**; **system Chrome works** with `playwright-core` (Playwright drives a real browser from a script), so browser tests use Chrome.
- Commands run at most 10 minutes; background jobs stop soon after my reply; 2 cores → cached, resumable chunks under 8 minutes ([14.3](#143-test-volume-and-caching)); at most **3–4 agents at once**.
- Workspace files last about 30 days → backup every session ([20](#20-backups-and-keeping-state)).
- Agents start cold and use your usage allowance → short, self-contained briefs; honest run counts.

---

## 3. Sources of truth, and how data reaches the phone

**Scope (Map §10):** 60 topics, **434 sub-skills**, **63 full problems** plus **review bundles** (about 50–100, written at each strand's spec stage, Map §3.1), 100 story templates, 31 figure types, 23 gated sub-skills. Nothing is copied by hand from the map into code.

| File | Made by | Used for |
|---|---|---|
| `skills.json` | `check_topic_map.py` (map) | Parsed `answerSpec`; mistakes `{text, kind, levels, routeTo, part}`; uses, figure, calc, gates, level tables; teaching text from `teaching/<topic>.json` (inputs schema, slots, `answerSlots`, question stem, method, solution, worked example as level + inputs, two-tier and combined messages); per topic `placement`, `mixGroup`, `whereUsed`, `teachingScope`; full problems with `question`, `answer`, steps `{subskill, box, value, answerSpec, specFrom, skipWhen}`; `studyOrder`; `markingFlags` |
| `answer_grammar.py` | Map | The answer-cell grammar (Map §2) the contract implements |
| `families.json`, `check_batch_order.py` | This plan | Family grouping; proof of the batch order |
| `conventions.json` | A script, from `markingFlags` and Map §5 | `lib/conventions.js` and `oracle/conventions.py`: one copy for generators, checker and oracle |
| `work/` | Map (A3 dry run) | The pilot's reference generators ([17.3](#173-pilot-and-contract-probe)) |

A cell or field the engine can't use is fixed in the map, never guessed by a builder.

**How data reaches the phone.** `tools/pack-data` splits `skills.json` into the two files below. Generators read their data at run time through `lib/skills.js` and never copy specs or text into code. Publishing drops probe-only sub-skills (`teachingScope: probe`).

| Packed file | Holds | Loaded | Counts against |
|---|---|---|---|
| `data/index.json` | Names, UK/US search terms, IDs, prerequisites, gates, study order, mix groups, placement samples, calc policy, step tags, `whereUsed` | First load | First-load budget (16 KB measured; about 25 KB with search terms) |
| `data/<topic>.json` | That topic's specs, mistakes, level tables, teaching text, full-problem steps | With the topic's generators | The topic's 40 KB budget, with its generators (A3: 8.3 KB) |

Both count in "everything stored for offline use".

---

## 4. Generator families and spec sheets

### 4.1 Families

A **family** is one module with shared solvers and test harness, plus a preset table for its members; **each sub-skill keeps its own ID, version, levels, mistakes, text, snapshots and review row.** Families never cross topics. `families.json` has **161 families** (the spec stage may split some, up to about 190). Work is sized in **sub-skills**, since 76 families mix answer types. **Full problems** live in one `fp.js` per topic and only chain solvers.

**Module shape** (`gen/<strand>/<topic>/<family>.js`): `export default { family, members: { "A3.add-unlike": { version, draw(level, rng), build(level, inputs) }, … } }`. The engine wraps every member alike: `generate(id, level, seed) = build(level, draw(level, rngFor(problemId)))`; `fromInputs = build`. Solvers are imported from `solvers/<strand>.js`.

### 4.2 Spec sheets

A script fills each family's **skeleton** from `skills.json`. The spec writer adds only:

- **Level tables** in A3's form (ranges, 2–4 features per level, which levels subtract) and a **Levels row per full problem** (Map §4), signed off by the spec reviewer, who checks "core case by Level 2".
- **Step tables** with a Spec column where a step's box isn't its sub-skill's plain cell (Map §3.1).
- Ranges that keep the tagged mistakes alive (trap seeds where needed) and forced edge cases.
- **Teaching text drafts** for `teaching/<topic>.json` to Map §3.3, including combined messages and the "Where this is used" line; after review I add the file and re-run the map's script.
- **2 hand-worked examples per sub-skill** (L1, L4), confirmed with SymPy (a Python library for exact algebra, used only in testing).
- Signatures of the solvers it calls, for stand-ins.

---

## 5. The generator contract, version 5

### 5.1 IDs and seeds

Built by one function, never typed by hand: sub-skill or full problem from the map (`A3.simplify`, `A3.fp-add-mixed`); **generator** = ID + `@v` + version; **problem** = generator + level + seed (`A3.simplify@v2.L2.48213`). The random generator is **sfc32**, seeded with the four words of **cyrb128** (bryc's public-domain version, as in `work/lib/rng.js`) over the problem ID's UTF-8 bytes. Batch 0 freezes ten test vectors (ID → first three outputs) in `lib/test/vectors.json`.

### 5.2 Versions, snapshots and seed stability

Each generator has 20 **golden seeds** per level (saved outputs). A snapshot stores two hashes of a **canonical serialisation** (`lib/canon.js`: inputs as strings, values as in 5.3, figure coordinates to 2 dp). **Math hash** (inputs, answer, steps, mistake values): a change forces a version bump. **Presentation hash** (text, LaTeX, figure): a change needs a change-log line and a new build tag (`pub-N`).

**Seeds change meaning on a bump; inputs don't.** Worked examples are level + inputs, so a bump can't break one unless the schema changes. Golden snapshots of a bumped generator are re-recorded and logged. Progress is kept by sub-skill; a saved problem whose version is gone gets a new seed. Reports carry inputs.

**fraction.js 5 stores numbers as BigInt**, so `JSON.stringify` throws on a fraction: fractions are serialised only with `toFraction()` through `lib/canon.js`.

### 5.3 What a generator returns

- `id`, `inputs`: the complete problem ID; exactly the inputs schema (Map §3.3 types).
- `text`: The `question` stem filled from slots, math in LaTeX (the standard way to write math for screens).
- `asks`: `{quantity, unit, round, vars}`, each optional. `vars` lists the letters an expression answer may use (`["V", "I", "R"]`, [9.3](#93-algebra-pad)). Source of the one-line summary ("Find: the area, cm², 2 dp"); with no `quantity`, the filled stem cut to one line ("Work out 1/2 + 1/3 · simplest form"). Currency in `unit` sets money rounding.
- `figure`: A drawing description, or nothing.
- `answer`: This level's spec, patterns made concrete (`shown`, a set or `fit` become the actual pattern), with its value.
- `boxes`: Each box's pad (`number`, `number+frac`, `fraction`, `algebra`, `digits`, `choice`), from its value ([9.1](#91-all-keypads)).
- `slots`: Every slot the sub-skill declares, including the solution's.
- `mistakes`: Each mistake **that applies** to this seed and level (Map §3.2): `{index, value, routeTo, part}`. Dropped only when equal to the correct answer; shared wrong answers are all kept (Map §5). Never a redraw.
- `steps`: Full problems: tag, prompt, concrete `answerSpec` (its Spec cell, else the sub-skill's cell at this level), value, `altStep` after a rounded step; steps whose `skipWhen` holds are left out.
- `altFinal`: Full problems: the final answer worked from rounded intermediates as shown.
- `features`: `{name: number or boolean}`, names exactly as in the signed-off level table.

**Value encoding** (canonical strings for checker and oracle): integer and fraction `"5"`, `"-3/4"` (whole as `"3"`); mixed `"4 7/12"`, `"-3 2/5"`, `"4"`, `"3/4"`; decimal and angle `{exact: "1/8"}` or `{approx: "<30 significant digits>"}`, the rounded string computed by `roundHalfUp`; expression as normalised math.js text (`"2*x^2+5*x-3"`); point, vector, template and matrix as arrays of box values; complex `{re, im}` or `{r, theta}`; interval `[{lo, hi, loClosed, hiClosed}]` with `"-inf"`/`"inf"`; choice an option key (a sorted array for `multi`); list an array; graph input its `match=` object; special answers `{special: "no solution"}`.

**Teaching text is data**, filled as plain text in Map §3.3's formats: `{right}` and `{wrong}` from the engine, other slots from `slots`; a solution line starting `?` is dropped when any of its slots is empty. Contract tests: every mistake has both tiers; every used slot fills for every seed; no filled text reads "X = X"; no nudge holds `{right}` or an `answerSlots` value; the solution fills, has 2–5 lines, and its bold last line equals the answer; `fromInputs` accepts every worked example.

### 5.4 Answer specs

The contract implements Map §2's grammar from `answerSpec`:

```
Answer = { type, ...settings, value }                  one of 14 types, that type's settings only
       | { parts: [ { label, spec: Answer } ×2–4 ] }    in order; mistakes tied to a part by `part`
       | { typeByLevel: { "1-2": Answer, ... } }       resolved by the generator
```

- `parts` and `typeByLevel` nest both ways and inside `items=` and `fallback=`. Layer 1 checks the emitted spec equals `answerSpec` for the level, allowing a concrete pattern for `shown`, a set member or `fit`.
- **Parts** appear one at a time, after the previous part's final verdict, carrying on from the correct value; a part's mistakes match only in that part.
- **Templates** carry `kind=`, the concrete `pattern` and `unordered="i,j"`.
- **Choice** options get stable keys from their labels, shuffled by seed except natural orders (`< = >`, yes / no). **Lists** show their count only with `count=shown`; duplicates in unordered lists collapse.
- **Graph input** carries `match=` and `fallback=`, both marked by the match.
- **Marking flags** come from `conventions.json`; no spec sets its own tolerance.

### 5.5 Rules every generator follows

1. **Exact arithmetic for decisions** (whole numbers or exact fractions); only the tie guard and collision check compare rounded decimals, with a 10⁻⁶ margin.
2. **Tie guard:** a final value within 10⁻⁶ of a rounding boundary is redrawn.
3. **Lint bans** `Math.random`, the clock, `JSON.stringify` and direct decimal math in generator files; decimal functions come from one audited `real` helper.
4. **Capped redraws** through `pick`: an error after 1,000 tries.
5. **One rounding function**, `roundHalfUp`, on exact values, matched in the oracle; rounding stated in the text.
6. **Mistakes that don't apply aren't computed** (Map §3.2 rule 3); the oracle decides "applies" independently.

### 5.6 Full problems

A full problem chains solver calls, never drill generators. At Level n each step uses a case from its sub-skill's Levels 1 to n, narrowed by the problem's Levels row (Map §4). **Fingerprints** for final-answer mode come from running the chain with one mistake switched on, matched by value, plus whole-problem misconceptions the map names. A solver change changes the math hash of every full problem using it.

---

## 6. Checking answers

The checker returns one of the map's five verdicts and follows Map §5 exactly.

| Type | Value | Form | Oracle |
|---|---|---|---|
| integer, fraction, mixed-number | Exact (fraction.js); empty bottom = whole; either mixed part may be empty | Simplest, proper part | `Fraction` |
| decimal | Typed value rounded at the stated dp/sf equals the expected string | Digits, where rulings require | `Fraction` if rational, else **mpmath at 30 digits**; `ROUND_HALF_UP`; `round()` banned |
| expression | 8 sample points (below) | Tree shape: factors, expanded, simplified | SymPy `expand(a − b) == 0`, then `simplify`; form via `factor`, `expand` |
| template `expr` | Boxes filled into the pattern, as an expression | Map §2 `expr` rule | SymPy |
| template `boxes`, `matrix` | Position by position by type; only `unordered` boxes swap | Simplest numbers; minutes < 60 | Same |
| template `ratio`, `digits`, `recurring`, `prefix` | Same proportion; digits in the base; recurring value; number × prefix | Map §2 | Same |
| point, vector, angle, complex | Each component by its number rule; angles by the range ruling | Unit; rect or polar as asked | mpmath |
| interval | As sets, with ∞ and ∪ | Interval notation | SymPy `Interval`/`Union` |
| choice, list | Option key; lists in order or as a multiset | — | Option's meaning |
| graph-input | **What the handles define**, by `match=` (Map §8.2); the typed fallback becomes the same object | — | Exact grid values |
| full problems | Each step with `altStep`; final with `altFinal` and fingerprints | — | All recomputed |

**Fractions in number boxes.** A `number+frac` box takes a stacked fraction, compared exactly; a typed decimal is compared at the stated or default accuracy (Map §2).

**Mistake matching.** A wrong value is compared with every applicable mistake (in `parts`, that part's). One match: that mistake. Several: the combined message for that set if written, else the first listed; the fix-up follows the first listed mistake's route (Map §5). No match: "wrong", with the method card's first line as the nudge.

**Expression comparison.** Exact mode only if neither side contains √, π, e, trig, log or a non-whole power; otherwise, and on any conversion error, decimal mode to 1 part in 10⁹. A sample point where either side throws or isn't finite is replaced (up to 20 draws). Undefined where the expected answer is defined is **wrong**.

**Input normaliser** (tokens → fully bracketed math.js text):

1. Each letter key is one **named, case-sensitive variable** (`var:I`): `2`, `x`, `y` → `2*x*y`. Capital I is a variable (Map §5); i and j never are.
2. `*` goes between a number, letter, π, e, closing bracket or closed slot and a following bracket, letter, π, e or slot.
3. **A number after a letter, π, e, closing bracket or closed slot** (`x2`, `(x+1)2`): "Can't read this: put the number first".
4. **Slots** (functions, √, |x|, ^, stacked fraction) follow the editing model ([9.5](#95-editing-model)) and become `(top)/(bottom)`, `^(…)`, `sqrt(…)`, `abs(…)`. No inline ÷: division is the stacked fraction.
5. `log` → `log10`, `ln` → `log`, π → `pi`; **e only from its key**; one decimal point, no exponent letter.
6. − at the start or after an operator or opening bracket is a negative sign; −3² = −(3²).
7. Complex answers use the complex builder; unit vectors use vector boxes.

`∠` and intervals use small custom parsers. Unreadable entries (open brackets, rule 3, an empty fraction top, a zero bottom: "A bottom can't be 0") show "Can't read this" with the place highlighted and **are not marked wrong**. Units are printed beside the box.

---

## 7. The learning engine

Content (gates, placement samples, study order, mix groups, calc policy, teaching text) comes from the packed data.

### 7.1 What counts

- **First try only**: "correct" or "correct with a note", with no retry and no "Show steps". A `parts` answer needs every part right first try.
- "Right value, wrong form" never counts; where `roundingIsSkill` it is a wrong first try. Unreadable entries never count.
- **A full problem is right** in step mode when every step is right first try (`altStep` accepted); in final-answer mode when the final answer is.

### 7.2 Levels, mastery and status

| Rule | Detail |
|---|---|
| **Level learned** | 5 of the last 6 first tries. **Fast track:** the first 3 at a level all right. **Choice drills:** 8 of the last 9; fast track the first 5 right if there are 3 or more options, none for two |
| **Lower levels** | Learning a level marks lower ungated levels learned |
| **Starting level** | Strand A at Level 1; later strands at Level 2 with an **Easier** chip; level chips pick any level |
| **Level up / step back** | Learning moves you up one. After 2 wrong first tries in a row, the next 3 problems are one level lower; at Level 1 the next problem opens with the worked example. Learned levels are never lost this way |
| **Status** | ○ not started or learning · ◐ **half** = Level 2 · ● **full** = Level 3 · ★ Level 4. Stored with dates, never re-derived |
| **Gated levels** | Skipped until the gate topic is learned; "full" is then the highest ungated level up to 3. When a gate opens, status stays and a target chip appears ("L3 open") |
| **Topic learned** | Every sub-skill at least half, plus one full problem right at Level 2+ without "Show steps". It stays learned; a sub-skill that drops below half shows "review due" |

Level changes are one line in the feedback card ("Level 3 unlocked").

### 7.3 Wrong answers and the second try

1. **First wrong:** the matched mistake's **nudge** (or combined nudge), filled from this problem; with no match, the method card's first line. **Try again**.
2. **Second wrong:** the **answer** tier of the mistake matched now (else the one matched first; else none); your answer beside the correct one; then the **solution** filled from this problem. **Next**.
3. **Right value, wrong form:** the form mistake's own message if written, else the standard form message (Map §3.3); one retry, no credit.
4. Step mode: two tries per step, same tiers, then the step shows its value. Final-answer mode with no fingerprint match offers **Redo step by step**.

### 7.4 Fix-ups

Every matched mistake adds its routed sub-skill to **Fix-ups**, due now. It clears after 3 right first tries in a row: at the mistake's level in its own sub-skill; for a **routed** mistake, at the target's Level 2, or its highest learned level if lower, or **Level 1 if none**. In a full problem a wrong step offers **Practise this now**, with **Back to your problem**.

### 7.5 Spaced review

- A sub-skill enters review at **half**; a review is one problem at its highest learned level up to 3.
- Due after **1, 3, 7, 21, 60 days**, then every 120. Right first try: next interval. Wrong: a fix-up is added; if it clears the same day, the review goes back **one** interval, otherwise to 1 day. Two failed reviews in a row drop one status step.
- **Placed** sub-skills get first reviews spread over **days 7–30**.
- **Daily cap** 15 (a setting, 5–40); overflow waits, oldest first.
- **Implicit review (strict credit):** a full-problem or review-bundle step counts as its sub-skill's due review only if it was right first try, **in step-by-step mode**, at or above the review level. A wrong step counts as that sub-skill's failed review; steps after it that were never reached earn nothing. Final-answer-only mode earns no review credit.
- **Review bundles first:** when two or more due sub-skills share a review bundle (Map §3.1), Review and Quick mix serve the bundle that clears the most due items, so one problem does the work of several.
- **Drilling is never limited:** the cap and throttle only shape what Home *suggests*; every drill, at every level, stays open and endless.
- **New-learning throttle:** if reviews were left waiting at the end of yesterday, **Next to learn** suggests at most **1** new sub-skill today; if more than the cap are waiting, Home puts **Review** first ("Reviews first: 40 waiting") and Next to learn suggests none. It stays tappable: locks only advise.

**Simulated** (`work/backlog.py`, 200 days): at 3 new a day and 90% of reviews right, v4's rules left up to **94 waiting** (203 at 80%; 252 at 4 a day); v5's rules at most **7** (13 at 80%; 15 at 4 a day). The cost: all 433 learned around **day 173 instead of 144**. The pile is bounded because nothing new enters while more than a day's cap waits. **v5.1:** review bundles let one problem clear several due items, which should win back most of that delay; `work/backlog.py` is re-run with bundles at the first strand's spec stage, once real bundle sizes exist, and the result goes to the user.

### 7.6 Sessions

- **Drill:** 10 problems, then a summary ("8 of 10. Level 2 learned"); End session jumps to it. Progress saves after every answer.
- **Review:** up to 10 due items, oldest first, never the same sub-skill twice in a row.
- **Quick mix:** 10 problems: due reviews (up to 6), fix-ups (up to 3), then learned sub-skills from other topics; never the same sub-skill twice in a row; one full problem once any topic is learned.
- **Topic mix:** 10 problems from the topic's `mixGroup`, only sub-skills at half or better, name hidden until after Check; offered once the topic is learned.
- **Full problems:** sessions of 3. **No streaks by default**; a quiet weekly count.

### 7.7 Step help fades

Levels 1–3 use **step mode** until the full problem is solved right 3 times in it; then, and always at Level 4, **final-answer mode** with **Show steps** (no credit). A setting can force either.

### 7.8 Placement and test-out

Nothing is hard-locked. First open offers **Start at A1**, **Pick a topic**, **Placement check**, **Restore from an export**.

- **Test-out (any topic):** two Level 3 problems per placement sample plus one Level 3 full problem in final-answer mode. Pass (the full problem right, at most one other miss): every sub-skill is **placed** (shown full, marked), reviews spread as in 7.5; a failed first review drops it to half.
- **Placement check:** a strand or the **EE route** (electrical engineering: topics leading to C28, E49, E55), in study order; one Level 3 problem per sample, a second after a miss; a topic passes with at most one recovered miss. A failed topic marks only **direct** dependants "suggested later"; the walk stops after 2 failed topics in a row, offers **Retest**, and pauses at **40 problems**. Gated samples use their highest ungated level.

### 7.9 Next to learn, and locks that advise

**Next to learn** = the first topic in `studyOrder` that isn't learned and whose prerequisites are learned or placed (EE route filter optional). **Inside it**, it opens the first sub-skill in teaching order below half; when none is left, a full problem at Level 2 ("One full problem to finish A3"). The throttle in 7.5 applies. Unmet prerequisites show "Suggested first: B17"; a gated chip shows "L4 suggested after A7" and can still be chosen. Unbuilt levels are absent.

### 7.10 Calculator

On calc drills **Calc** swaps the keypad for a scientific calculator (DEG/RAD switch for degrees/radians, last answer, **Use** copies the result into the box). F60 adds normal, inverse-normal and binomial functions (Batch 6).

### 7.11 Coming back after a break

Storage wiped: Welcome offers **Restore from an export** (file or pasted text). A session over 24 hours old: "Resume (7 of 10) / Start fresh". Overdue reviews: cap and throttle apply ("Catch-up: 23 reviews, 15 a day"). After 14 days away from a sub-skill, its method card and worked example reopen.

---

## 8. Screens, navigation and states

### 8.1 Screen list

- **Welcome**: Four ways in ([7.8](#78-placement-and-test-out)); a one-time "Add to Home Screen" tip if the host check proved it works.
- **Home**: **Continue**, **Review**, **Fix-ups**, **Next to learn**, **Quick mix**; Skill map and Settings links; weekly count. Empty cards hidden; Review first when reviews wait beyond the cap.
- **Skill map**: Searchable, collapsible list ([8.2](#82-skill-map)).
- **Topic page**: "Where this is used"; **Full problems**, **Topic mix** (once learned), **Test out**; sub-skills in teaching order, name and status icon only.
- **Drill**: a header line that scrolls away, ending in **How?** ("A3 Add fractions · Level 2 · 4 of 10 · How?"); question, figure, box, keypad; level chips; **End session**. How? opens the method card and **Show me one** (the solution filled from the worked example), which also open by themselves on a first visit and after 14 days away.
- **Full problem**: Step layout ([8.3](#83-answering-layout)).
- **Session summary**: score, levels learned, fix-ups, Topic mix where offered, next suggestion.
- **Placement / test-out**: one problem per screen, "4 of 7", pause and resume.
- **Settings**: Answering mode, j or i, text size (20 / 24 / 28 px), review cap, streaks (off), Export / Import ("last exported: 12 days ago"), report history, Placement check, hidden **Self-test**.

**Navigation:** a back link and breadcrumb (Home › B Algebra › B17) that scroll away; no top bar.

### 8.2 Skill map

A list, not a node graph. A **search box** first (names, UK and US terms, IDs: "phasor", "HCF", "slope", "B17"); six strand rows with "23 of 84 learned" and a bar; each opens its topics as `<details>` rows with status icon, "3 fix-ups" or "review due" badges and "Suggested first: …"; a topic opens its page. An **EE route** filter. All from `data/index.json`.

### 8.3 Answering layout

For **390 × 660 px** (Safari on a 390 × 844 iPhone) and **375 × 550 px**. The mock-up in `scratch-design/` (`mock.html`, `shoot.js`) follows these rules and passes layer 16's checks in all 68 renders.

- **Keypad 300 px** (44-px strip, 4 key rows and a Check row of 48-px keys, 4-px gaps), plus a 1-px border and the safe-area inset, at every text size; 360 px stays free above it on the larger phone, 250 px on the smaller.
- **No separate preview line**: every box draws its own content (tokens as math, open slots outlined, a cursor).
- **While answering**, the answer area (box row, plus worded-answer buttons) sits 8 px above the keypad.
- **Full problems:** once answering starts, the problem card becomes **one 80-px row directly above the current step's prompt**: thumbnail (110 × 80) left, `asks` summary (at most 2 lines) right, scrolling with the step, never pinned. Finished steps sit above it, one line each. Without a figure the row is just the summary line. The thumbnail opens the full-screen view.
- **Drills:** before the first key the card shows in full, its figure scaled to the space left (120–220 px). After it, a drill with a figure uses the same row; one without keeps its card unless the question's first line would go off the top, when the card collapses to its summary line (tap to reopen).
- **After Check** the keypad slides away and feedback appears under the box in a fixed order: **verdict → action button (Try again / Next) → message → your answer beside the correct one → solution → ⋯**. If verdict and button still don't fit, the page scrolls the box row to the top. Try again brings the keypad back.
- **▾** hides the keypad, leaving a 48-px bottom bar "▴ Keypad · Check".
- **Landscape:** answering screens say "Rotate to answer"; the figure view allows landscape and pinch zoom.

### 8.4 States

- **Loading**: a card skeleton, spoken as "Loading".
- **First offline save** (no service worker): "Saving for offline: 60%"; if the connection drops, "Paused. The rest finishes next time you're online".
- **Topic not saved, offline**: "This topic isn't saved yet. Connect once to fetch it."
- **Generator error**: "Couldn't make this one. Here's another."; logged.
- **KaTeX error**: plain text; logged.
- **Storage full**: History trimmed; if still full, a message in the feedback area with **Export**.
- **Empty**: hidden cards; "No match. Try a topic ID like B17".
- **Bad import**: "This isn't a progress export. Nothing was changed."
- **New build**: "New version ready, refresh when you finish", on the summary only.

math.js loads when a drill that needs it opens, never on Check.

---

## 9. Keypads and answer input

### 9.1 All keypads

Answer boxes are `role="textbox"` elements (VoiceOver, the iPhone screen reader, calls read-only inputs "read-only"), so the phone keyboard never appears. Each box is named by position ("Answer, top of fraction, empty"). **Check** submits; nothing auto-submits. Keys are 48 px tall with 22-px labels, each also spoken; every pad is a **strip** + **4 rows** + a **full-width Check**.

**The strip** is 44 px tall with at most 7 buttons of at least 44 × 44 px, and holds only ▾ (hide), **Calc**, **a/b** (boxes that take fractions), **−∞ ∞** (intervals) and **A–F** (base 16).

**Worded answers** (no solution, all real numbers, undefined, doesn't exist, none), where `special=` allows, are buttons in the content directly under the box: one row, equal widths, labels may wrap, at least 48 px tall. One tap selects (the box shows it); Check marks it.

**Each box brings its pad**, from `boxes`: `number`; `number+frac` (number pad with **a/b**, for any value that can be a non-whole fraction: complex `exact`, interval bounds, matrix entries, fraction points); `fraction`; `algebra`; `digits` (A–F for base 16); `choice` (a prefix box: p n µ m — k M G as chips under the box).

### 9.2 Number and fraction pads

```
Number pad (4 columns)                 strip: ▾ [a/b] [−∞ ∞] [Calc]
7    8    9    ⌫
4    5    6    −
1    2    3    .
←    0 (2 wide)  →
Check (full width)
```

**Fraction pad** (fraction and mixed-number boxes): `.` becomes **↓** (top to bottom) and `−` becomes **±** (flips the whole fraction's sign). The bottom's placeholder says "leave empty for a whole number". A mixed number is three boxes (whole, top, bottom); ← → move between them, and ← from an empty bottom returns to the top.

### 9.3 Algebra pad

Expressions and `expr` template boxes; 6 columns, two layers swapped by **xy / 123**. **Letters come from the problem**: L1–L7 are `asks.vars` first, then x y a b t n θ, skipping repeats. L1 (x by default) is also on the 123 layer, so 2x² + 5x − 3 needs no layer switch. The layer stays until switched.

```
123 layer:                         xy layer:
7   8   9   (   )   ⌫             L1   L2   L3   L4   L5   ⌫
4   5   6   ×   a/b ^             L6   L7   e    .    a/b  ^
1   2   3   +   −   √             sin  cos  tan  log  ln   |x|
xy  0   L1  π   ←   →             123  +    −    ×    ←    →
Check (full width)                 Check (full width)
```

B12.rearrange ("V = IR for R") shows V I R x y on the xy layer and V on the 123 layer.

### 9.4 Builders

- **Template**: The pattern with inline boxes: (▢x + ▢)(▢x + ▢). Tap a box, or **→** at a box's end, to move; each box brings its pad. Matrices: a grid filled row by row.
- **Interval**: One row per piece: `[`/`(` toggle, lower box, comma, upper box, `]`/`)` toggle; **+ ∪ another piece**; worded answers below.
- **Complex**: Two boxes with an "a + bj" / "r∠θ" toggle; θ shows °; j or i per the setting, either accepted.
- **List**: One box and **+ add another**; with `count=shown`, that many labelled boxes. Ordering: **drag-to-reorder tiles** with ↑/↓ buttons.
- **Choice**: Full-width option buttons, no keypad; a full-width **Check** under them.
- **Parts**: (a), (b), (c) shown like steps, one at a time.

### 9.5 Editing model

One table for every pad; engine builder 1 and the layer 12 pair generator both follow it, so their token streams match.

| Action | Effect |
|---|---|
| Cursor | Sits between tokens; tapping a box puts it at the end |
| Slot key (a/b, ^, √, \|x\|, sin … ln) | Inserts an empty slot; the cursor goes into its first part (a/b: the top) |
| **→** | One token right; entering a slot goes to its start; at a part's end it leaves the part: fraction top → bottom → out after the fraction; any other slot → out |
| **←** | The mirror: fraction bottom start → end of top → out before the fraction |
| **⌫** | Deletes the token before the cursor; at a slot's start, removes the slot if all its parts are empty, else moves like ← |
| **↓** (fraction pad) | Same as → from the top box |
| Check | Closes open slots and reads the box |

### 9.6 Graph input

Handles and snapping per Map §8.2. `touch-action: none` on **handles only** (48-px hit area), so the background scrolls; a magnifier 80 px from the finger. Each handle is a focusable button named with its value ("Vertex, at 1, minus 4"); select one, then four arrow buttons nudge it a grid step. The position shows as text under the graph, then a full-width **Check**, reachable by scrolling at 375 × 550. **Type it instead** opens the `fallback` shape.

### 9.7 Screen readers on the keypad

After each key a polite live region says the box and its content ("Top of fraction: 37"). The keypad's markup sits right after the active answer area, as a region named "Keypad", though drawn fixed at the bottom. Focus: after Check → the verdict; Try again → the first box; Next → the new question; a right step → the next prompt.

---

## 10. Page style and accessibility

- **Dark mode only**: `#121212` set explicitly on `html` and `body`; no light theme in Stage 1.
- **Full-opacity text, strong contrast**: `#FFFFFF` at 100%; any other text colour at least 7:1.
- **Body text 20 px or larger**: Root 20 px (math 22 px) in `rem`; **the setting scales content only** (keys 48 px, strip 44 px, labels ≤ 24 px); pinch zoom never disabled; figure labels are the only smaller text (Map §8.1).
- **Nothing pinned at the top**: No `sticky` or `fixed` at the top; the bottom keypad (or its bar) is the only fixed element. **Modals** (figure, calculator) close from a **Close** button at the bottom.
- **Safe area**: `viewport-fit=cover`; keypad padded by `env(safe-area-inset-bottom)`.
- **Jump links**: Long pages (Skill map, Settings, topic pages) start with them.
- **Colour-blind-safe feedback**: Icon + word + colour: **Correct** ✓ `#5AB0FF` (8.1:1); **Correct, with a note** ✓ plus the note; **Right value** ≈ `#FFE066` (14.4:1); **Not quite** ✗ `#FFB347` (10.5:1).
- **Skill-map icons**: ● ◐ ○ ★, each with its status as text.
- **Screen readers**: KaTeX outputs HTML **and MathML** (which VoiceOver reads); feedback in an `aria-live` region; keypad echo and focus per 9.7; collapsed steps read as sentences.
- **Reduced motion**: Turns off keypad slide, scroll and magnifier animation.
- **Figures**: a text description on each.

---

## 11. Libraries, loading and size budget

| Library (measured, esbuild) | Use | Size (gz) |
|---|---|---|
| **math.js 15.3**, custom build | Evaluating normalised expressions | 94.4 KB |
| **KaTeX 0.19** + core fonts (11 WOFF2 faces) | Drawing math; MathML; offline fonts | 80.4 KB + 166 KB |
| **fraction.js 5** | The one exact fraction type (BigInt inside) | 2.5 KB |
| **sfc32** + **cyrb128** | Random numbers and seed hash | <1 KB |

**Loading.** One generator file and one data file per topic; solvers split **by strand**, and a full problem loads the strands its steps use. Without a service worker every file is preloaded on first open and the fonts are loaded with `document.fonts.load`.

**Budgets** (breaking one fails the publish gate):

| Item | Budget |
|---|---|
| First load: shell, KaTeX, number and fraction checker, `data/index.json` | under 250 KB plus fonts |
| One topic's generators **and** data file; one strand's solvers | under 40 KB each |
| Everything stored for offline use (libraries about 343 KB, code, figures, all data) | under 1.5 MB; projected after the pilot from A1–A3's size per sub-skill; above 1.4 MB, I bring you options before Batch 1 |
| One problem (slowest 1 in 100, Node) | under 5 ms |
| **On a phone** (Chrome, processor slowed 4×): first screen usable | 2 s first visit, 1 s after |
| Key to visible change / Check to feedback / next problem | 100 / 150 / 200 ms |

---

## 12. Figures and word problems

**Figures** (content rules: Map §8.1). **Batch 0 builds the figure core**: SVG (Scalable Vector Graphics) primitives, axes, grids, label placement, text descriptions, the **110 × 80 thumbnail**, the **graph-input core** (handles, match objects, fallback conversion), and the pilot's and Batch 1's figure types. Other types are plug-ins in `fig/<kind>/`, built in the batch that first uses them. Layer 13 renders every figure at 360 px and as a thumbnail, failing on a label under 16 px (full size), an axis number under 14 px, overlap, or anything outside the frame.

**Word problems.** Exactly the **100 templates** of Map §7. Batch 0 builds the template framework (names, objects, units, numbers, the map's EE value pools); each topic's builder writes its templates, each declaring its `asks` and the sub-skills it uses.

---

## 13. Saved progress, offline use and "Report problem"

### 13.1 Saved progress

`localStorage` key `mps:state`, by **sub-skill or full-problem ID**, never problem ID:

- `schemaVersion`.
- `skills[id]`: `r` (last 9 first-try results per level), `learned` (day per level), `status`, `placed`, `stepBack`, `rv` `{level, step, due, fails}`, `v` (version last used), `seeds` (last 20 at that version).
- `fp[id]`: step-mode right count, last right date and level. `fixups`: `{subskill, level, from, since}`.
- `session`, `placement` (for resume); `week` (last 8 weeks); `reports` (last 30); `settings`, last-export date, yesterday's waiting count (for the throttle).

**Size** at full scope: about 330–400 KB (two simulations) of about 5 MB allowed. **Migrations** ship with every schema change and are tested in sequence on every past layout; a rename list maps renamed IDs; a failed migration leaves the data untouched and offers Export.

**Export / Import.** Export leaves out seeds, reports and session, gzips, and offers a `.json` file through the share sheet, with copy-as-text as the fallback. Until storage is proven to survive, Home reminds you to export after 7 days. The site asks for persistent storage.

### 13.2 Offline use

With a service worker (a background script that serves files offline), the site reopens offline. **Without one, an open session keeps working but the site can't reopen offline**; offline then means the single-file download, if proven on your iPhone. Expect none in the Claude app's viewer. **Decided (5 Dec 2026): the user will self-host later (Netlify or similar).** So the build stays host-neutral: plain static files, relative paths only, no artifact-only features, and a service worker that registers on any host that serves HTTPS. On the user's own domain the service worker makes the site reopen offline.

### 13.3 "Report problem"

In the feedback card's **⋯** menu. One tap copies the problem ID, inputs, build, mode, level, LaTeX, expected answer and accepted forms, every entry with its verdict, and your browser (or shows it in a box if copying is blocked).

---

## 14. Testing

### 14.1 Layers

**Builders pass layers 1–10 at 200 seeds per level before handing back**; I run every layer after merging, at 1,000.

| # | Layer | What it checks |
|---|---|---|
| 1 | **Contract** | Fields well formed; spec equals `answerSpec`; inputs match the schema; `fromInputs` rebuilds the problem and every worked example; 5.3's teaching-text tests; pads fit values; KaTeX draws with "fail on error" |
| 2 | **Stress** | No "not a number", infinity, divide by zero, spec breaks or ugly output ("+ −3", "1x", "x^1", "−0", "1/1") |
| 3 | **Text matches inputs** | Shown values appear in the text; `asks` matches the answer |
| 4 | **Rounding** | Text matches the spec; tie guard and forced ties correct |
| 5 | **Variety and collisions** | At least **200 distinct inputs per level**, or a reason in the spec (the map lists 13 small A3 levels); no answer in more than 5% of seeds (choice excepted); drop rate per level counts only mistakes **equal to the correct answer**, over those that apply; message coverage reported |
| 6 | **Level features** | `features` match the signed-off tables |
| 7 | **Steps** | Every step recomputed; tags real; step specs from the Spec column or the sub-skill cell; `skipWhen` steps present exactly when they do something; `altStep`, `altFinal` recomputed |
| 8 | **Round trip** | The correct answer as **token streams** (per the editing model) and 3–5 other correct forms get the right verdict; wrong forms get "right value, wrong form"; every mistake answer matches its mistake or combined set and routes. Also empty fraction bottoms and mixed parts, fractions in `number+frac` boxes, worded answers, case-sensitive letters (B12.rearrange), a second correct graph placement, every typed fallback |
| 9 | **Golden snapshots** | Math hash unchanged, or version bumped |
| 10 | **Coverage and hang guard** | Every branch reached or marked unreachable with a reason; slowest 1 in 100 under 5 ms |
| 11 | **Oracle** | Python recomputes each answer, which mistakes apply and their values, from `inputs` ([14.2](#142-oracle)) |
| 12 | **Checker vs SymPy** | An agent who never sees the checker makes thousands of token-stream expression pairs from the editing model: equal, near-miss, equal-but-wrong-form, √, π, trig and undefined points. The checker must agree on all |
| 13 | **Figures and graph input** | Geometry, label sizes, frame, descriptions; touch tests at 360 × 740 **and 375 × 550** (drag, magnifier side, nudge, Check reachable by scrolling, focusable handles) |
| 14 | **On-phone self-test** | Required gate ([14.4](#144-on-phone-self-test-required-gate)) |
| 15 | **Storage and engine** | Migrations; storage full; export/import. Scripted learners with a fake clock check every rule in section 7 (including the c3 additions: choice fast track, step back at Level 1, one-step-back review, throttle, fix-ups to an unlearned target, Next to learn inside a topic). **Pace runs:** 2–4 new a day for 200 days at 80–90% review accuracy; the waiting pile stays at or under the cap |
| 16 | **Site, layout, accessibility** | Playwright in Chrome, processor slowed 4×: every screen and state; one problem per answer type by tapping keys; no console errors; budgets; axe-core (an accessibility checker); section 10. **At 390 × 660 and 375 × 550, 20 and 28 px**, with the mock-up's seven fixtures and both feedback cards: keypad ≤ 300 px; strip fits, buttons ≥ 44 px; while answering, the question's or prompt's first line, the figure row and the whole answer area are visible; after Check, verdict and button visible without scrolling |

### 14.2 Oracle

The oracle reads problems as lines of JSON and recomputes each answer from `inputs` by the Oracle column in section 6. For 50 problems per generator it also checks the numbers in the **rendered text** against `inputs`. **Disagreements are triaged, not assumed:** I decide whether generator, oracle or spec is wrong, with a short agent run and a hand-checked SymPy calculation when unclear, and log it in `DECISIONS.md`. Only this route may change the oracle.

### 14.3 Test volume and caching

A full run is about **2 million problems** (30–45 CPU-minutes), so every layer is **cached** by generator version + `lib/` and solver fingerprints; KaTeX runs on 100 seeds per level; the oracle on 1,000 per level for exact types and 200 for decimal, angle, complex and expression; Node **streams** 10,000-problem chunks that the oracle reads and deletes; a **budgeted runner** stops each job within 8 minutes and resumes, on both cores. Exact arithmetic and the self-test cover the Safari gap.

### 14.4 On-phone self-test (required gate)

A hidden Settings page regenerates every published generator's golden seeds on your phone (about 40,000 problems, about a minute), hashes them and compares them with the bundled list, topic by topic, showing **Pass** or the failing IDs, with Copy. **A publish is provisional until you paste a Pass**; a fail blocks the next batch until triaged.

---

## 15. Agents and parallel building

**Whoever checks the work never wrote it.**

| Role | Job | Sees | Never sees |
|---|---|---|---|
| **Orchestrator** (me) | Contract, library, design note; merges, tests, triage, publishing, backups | Everything | — |
| **Spec writer** | Level and step tables, ranges, teaching drafts, worked examples | `skills.json`, `families.json`, Topic Map v5, `teaching/A3.json` as the model | Code |
| **Spec reviewer + oracle writer** | Signs off tables, schemas and text; writes the oracle and confirms it on worked examples | Specs, Conventions, contract, oracle harness | Builders' code, `work/` |
| **Builders** (engine builders in Batch 0) | Families, solvers, full problems, templates, plug-ins; layers 1–10 | Their specs, contract, library summary, style guide, pilot code | Others' work in progress |
| **Reviewers** | The checklist ([16.1](#161-per-sub-skill-checklist)) | Specs, sample sheet, test report, `check` and `show` tools, flagged code | Builders' reasoning |
| **Fixer** / **Re-reviewer** | Fixes within limits / reviews only what changed | Findings, failing IDs, named files | — |

**Briefs are short** (2-page contract, style guide, library summary, own specs, test command). **Avoiding clashes:** builders write only in their own `gen/<strand>/<topic>/` and `fig/<kind>/` folders; work goes out in **dependency chains** (B11 → B12 → B13 to one builder), with stand-ins to given signatures swapped at merge (layers 8 and 11 re-run); **`lib/` is frozen** during building (fingerprint test; requests in `requests/<builder>.md`); each builder has its own **git worktree** (working copy and branch); a one-page **style guide** (command words, UK terms, signs, units, number formats) with a lint rule against hand-joined math strings; **the pilot's code** is the model.

---

## 16. Review and fixing

Each reviewer takes about 40 sub-skills. The sample sheet shows 2 problems per level per sub-skill as plain text (answer, steps, mistake answers, both message tiers, solution), with screenshots only for figures, graph input, stories and new answer types. **Each family's code is read once**, and only if flagged. Reviewers run `node tools/check <problemID> "<answer>"` and `node tools/show <problemID>`.

### 16.1 Per-sub-skill checklist

One row per sub-skill; a blank cell fails the gate. **Asked = computed** (right quantity and unit)? **Math** (answer, solution, every step)? **Steps** (clear order, each tagged to a drill that can produce this case)? **Mistakes** (real errors at their levels, one wrong answer each, routed; shared answers get a sensible combined or first-listed message)? **Messages** (nudge names the error without the answer; answer tier and solution clear, within limits)? **Level fit** (matches the signed-off table; core case by Level 2)? **Conventions and wording** (UK terms, command words)? **Other correct forms** (3 tried with `check`)? **Figure** (matches the text, readable at 360 px and as a thumbnail)?

**Severity:** Critical = wrong answer, or a correct answer marked wrong. Major = misleading step or message, wrong level or routing, broken figure. Minor = wording or style. Every finding names a problem ID.

### 16.2 Fixer limits

Per finding: reproduce; regression-test the **broken rule across all seeds**; fix; bump the version if the math hash changed; re-run tests and oracle.

- **May change:** generator, solver, full-problem and plug-in code in the named files; versions; golden snapshots of generators it bumped (logged); new regression tests.
- **May not change:** the oracle, contract tests, thresholds, `lib/`, `conventions.json`, `skills.json` or teaching files; unnamed files; test strength (checks counted before and after).
- A fix touching an inputs schema, a slot or teaching text goes to **triage**: I change the spec and teaching file through the map's script.

One commit per finding. **At most 2 fix rounds**; anything still open comes to you (hold back, or publish with a warning).

---

## 17. Pipeline stages and gates

### 17.1 Batch 0, step 1: host check

Run as in [Start here](#start-here), in Safari and inside the Claude app:

| Test | If it works | If it doesn't |
|---|---|---|
| Top-level page or in a frame? | Sets what the rest can expect | — |
| **Service worker**; reload in airplane mode | Full offline | Preload everything; single-file download if it runs on your iPhone |
| **Add to Home Screen**: full screen, storage kept | Tip on Welcome | No tip |
| Save; reload; **kill and relaunch**; **next day** | Normal saving | Export/Import is the main way; IndexedDB (a second browser store) tried |
| Persistent storage | Used | Export reminder stays on |
| Load a font, a script and a JSON file on demand | Separate files | Fonts in the CSS; data and scripts bundled within budget |
| Copy to clipboard; share a file | Report copies; export as a file | Text box; export as text |
| **Choose a file; paste 100 KB of text** | Restore offers both | Restore opens the paste box directly |
| A 300-px keypad and a 48-px bottom bar, in Safari and Home Screen mode | Check clears toolbar and home indicator | Safe-area padding adjusted |
| (Optional) The same page on a host you control | Offline option if the artifact host has none | — |

**Gate:** results in `STATUS.md`; fallbacks chosen.

### 17.2 Batch 0: the engine

| Step | Who | Gate |
|---|---|---|
| **Contract and design note**: sections 5–9 turned into the 2-page contract and library summary, with the canonical serialisation, token names (digits, `.`, `-`, `frac`, `down`, `pm`, `left`, `right`, `del`, `pow`, `sqrt`, `abs`, function names, `pi`, `e`, `var:<letter>`, brackets, operators) and the cyrb128 vectors | Me | Written |
| Design attack on paper: every answer type, verdict, editing action, engine rule and state; every dry-run guess in DECISIONS.md "c3 build plan" answered | 1 reviewer | No Critical or Major open |
| Shared library, conventions script, data packer, test and oracle harnesses, budgeted runner, style guide | Orchestrator | Library tests pass |
| Checker, normaliser, editing model, keypads and builders, calculator core | Engine builder 1 (2–3 runs) | Layers 8, 12 |
| Screens, states, navigation, learning engine with throttle, storage, Report problem, self-test page, page style | Engine builder 2 (2–3 runs) | Layers 15, 16 |
| Figure core, thumbnails, graph-input core, pilot and Batch 1 plug-ins, word-problem framework | Engine builder 3 (2–3 runs) | Layer 13 |
| Token-stream SymPy pair generator | 1 agent that never sees the checker | Layer 12: 100% |
| Engine review (screenshots of every screen and state), fixes | 1 reviewer, fixer if needed | No Critical or Major |
| Publish the site shell | Orchestrator | Layer 16; backup |

### 17.3 Pilot and contract probe

The pilot builds **A1, A2, A3**: **29 sub-skills, 12 families, 6 full problems**, 7 story templates, one builder through the full pipeline. A3's Level 4 and A1.order-ops Level 3+ (gated on A7/A8) switch on when Batch 1 publishes.

**Starting point: the A3 dry run.** `work/a3gen.mjs` generates all 15 A3 sub-skills (60,000 problems: no unfilled slots, degenerate fills or answer-giving nudges; 0 disagreements with a SymPy oracle). It is a sound **reference**, not shipping code: one file, no shared solvers, no LaTeX `text`, `asks`, `features`, `boxes` or `figure`. So:

- A3's spec is mostly done; the spec writer adds features, hand-worked examples and any missing step Spec cells, and writes A1 and A2.
- The pilot builder **ports** each A3 sub-skill into family modules on the contract, with solvers shared with `fp.js`, keeping the same inputs schemas and `draw` logic; the dry run's 60,000 answers and 98,349 mistake values become a cross-check fixture, and any difference is triaged.
- The oracle writer writes the pilot oracle fresh from the specs, without seeing `work/a3_oracle.py`; the dry-run oracle stays as a second check.
- `work/lib/rng.js` becomes `lib/rng.js` once its vectors are frozen.

**Contract probe.** A1–A3 use only integer, fraction, mixed-number, choice, list and template answers, so six later sub-skills go through every layer, **unpublished**: A8.sig-figs (decimal, rounding is the skill), B11.collect (expression), B18.discriminant (parts with a choice and part-tied mistakes), B14.plot-line (graph input), E55.rect-to-polar (complex and angle, range is the skill), B13.solve (interval with fraction bounds and worded answers). Text from `"scope": "probe"` files; other-topic solvers are stand-ins.

**Pilot gate (contract freeze):** pilot and probe pass every stage; you use the pilot and run the self-test and VoiceOver script; I update contract, style guide and thresholds, project the offline size and recalibrate runs. Then parallel building starts.

### 17.4 Each strand batch

| Stage | Who | Gate |
|---|---|---|
| 0. Triage your reports into findings | Orchestrator | Critical reports fixed first |
| 1. Spec: skeletons completed | Script, spec writers | Every sub-skill specced; `check_batch_order.py` passes |
| 2. Spec review; teaching files added, map script re-run; oracle written | Spec reviewer + oracle writer | Points resolved; oracle matches worked examples |
| 3. Build: solvers, families, full problems, templates, plug-ins | Builders (3–4 at once) | Layers 1–10 at 200 seeds |
| 4. Merge, swap stand-ins, all layers at 1,000 | Orchestrator | All pass |
| 5. Oracle check and triage | Orchestrator | 100% after triage |
| 6. Review | Reviewers | Every row filled |
| 7. Fix loop | Fixer, re-reviewer | No Critical or Major; at most 2 rounds |
| 8. Publish: pack data, build, budgets, site test, tag `pub-N`, switch on built gated levels | Orchestrator | Layers 13, 15, 16; backup |
| 9. Your check | You | Self-test Pass (required) |

---

## 18. Batch order

**Rule** (Map §6, rule 4): nothing in a batch depends on a later batch, except gated levels, which switch on when built. `check_batch_order.py` passes.

| Batch | Contents | Sub-skills | Families | Full problems | Why here |
|---|---|---|---|---|---|
| **0** | Host check, then the engine | — | — | — | Everything depends on it |
| **Pilot** | A1, A2, A3 (+ unpublished probe) | 29 | 12 | 6 | Proves the pipeline and every answer type |
| **1** | A4–A10, **F56** | 61 | 23 | 8 | F56 needs only A1 and must precede C32 |
| **2** | B11–B22 | 75 | 31 | 12 | Needs A |
| **3** | D37–D45 | 52 | 18 | 9 | **Before C**: C25.area-under is gated on D38 at every level |
| **4** | C23–C36 | 103 | 36 | 14 | Needs B, F56, D38 |
| **5** | E46–E55 | 73 | 27 | 10 | Needs D (D40, D43) and C (C33) |
| **6** | F57–F60 | 41 | 15 | 4 | F60 calculator functions here |
| **Total** | 60 topics | **434** | **162** | **63** | |

Unbuilt topics are absent from the site.

---

## 19. Agent runs, cost and timeline

**Capacity of one cold run** (estimates): builder about 15–25 sub-skills with their full problems, templates and plug-ins; spec writer about 35; spec reviewer + oracle writer about 45; reviewer about 40. **After the pilot**, later builder and spec-writer runs = planned runs × (20 ÷ measured sub-skills per run); new totals go to you before Batch 1.

**Full team:** every role is a separate agent. **Lean:** I write specs, build and fix in this chat; the independent checks stay (oracle writer, reviewers, SymPy pair writer, design attack, triage); reviewers sample 1 problem per level. **Middle path:** lean for D and F. A **session** is one sitting with me (a few hours).

**Chosen (5 Dec 2026):** full team for Batch 0 and the pilot (about 17 runs typical). After the pilot, measured runs per sub-skill go to the user with full, lean and middle totals for each remaining strand, including the review bundles (Map §3.1), which add work to every strand's spec and build stages; the user picks per strand.

| Batch | Full: runs typical / most | Lean: runs | Sessions: full / lean |
|---|---|---|---|
| 0 Engine | 11 / 14 (6–9 builder runs, design attack, engine review, SymPy pairs) | 3–4 | 5–6 / 7–9 |
| Pilot + probe | 6 / 8 | 2–3 | 3 / 4–5 |
| 1 A + F56 | 11 / 15 | 3–5 | 3 / 4–5 |
| 2 B | 13 / 16 | 4–6 | 3–4 / 5–6 |
| 3 D | 11 / 14 | 2–4 | 2–3 / 3–4 |
| 4 C | 17 / 20 | 5–8 | 5 / 7–8 |
| 5 E | 13 / 16 | 4–6 | 3–4 / 5–6 |
| 6 F | 7 / 9 | 2–3 | 2 / 3 |
| **Total** | **about 89 / 112** | **about 25–39** | **about 26–32 / 38–46** |

Unchanged from v4. **Batch 0 is the likeliest place to need 2–3 extra runs** (engine builder 1 now also owns the editing model and per-box pads); the A3 dry run should make the pilot cheaper, not dearer.

---

## 20. Backups and keeping state

**State on disk**: `STATUS.md` (batch, stage, open findings, next step, run counts), `DECISIONS.md`, `conventions.json`, specs and findings; I re-read `STATUS.md` at the start of each turn. **Backup at the end of every session** and batch: **A. your GitHub** (preferred; a private repository, once connected and named) or **B. a git bundle** (one file holding the whole history) sent to you.

---

## 21. Your part

- **Batch 0:** the host check ([Start here](#start-here)): Safari and the Claude app, Add to Home Screen, results today and next day; decisions on backups, hosting and path.
- **Pilot:** use the site; run the self-test and the **VoiceOver script**: open a drill and hear the question; reach the first box; type 3 and hear "Top of fraction: 3"; find the keypad right after the box; Check and hear the verdict; Try again lands in the first box; Next lands on the new question; open How?; hear a collapsed step as a sentence; nudge a graph handle (probe); open and close the figure view. Tell me what feels wrong.
- **After each batch:** paste the self-test result (**required**); use the site; Report problem for anything odd.
- **Decisions:** anything open after 2 fix rounds; any convention change (a map edit); the recalibrated runs and offline-size projection after the pilot; the open questions below.

---

## 22. Included and left out

**Included:** everything above. **Left out:** testing with real students and automatic difficulty tuning; testing on many devices (Chrome plus the self-test on your phone); a full CAS (computer algebra system) on the phone (the generator always knows the exact answer and form); typed units; a prerequisite graph view of the skill map; a light theme in Stage 1; streaks on by default; a separate live-preview line.

---

## Ready to build

**Settled.** Scope and batch order (both scripts pass). The contract, including value encoding, module shape, per-box pads, step specs, two-tier messages, solutions and the v5 collision ruling. Checker, normaliser and editing model. The learning engine with the review throttle (simulated pile under the cap). The answering layout (mock-up: 68 of 68 renders pass at both sizes and text sizes). Data packing and budgets. Testing, agents, gates, runs and timeline. The A3 dry run as the pilot's reference.

**First step:** the host check ([Start here](#start-here)).

**Decided by the user (5 December 2026)**

1. **Mistake coverage:** accepted; a subtraction mistake added to A3.add-like (L2 now 100%).
2. **Mixed numbers:** one method (carry or borrow) with positive answers; negative fractions in the new A7.signed-fractions drill.
3. **Review pace:** keep the cap and throttle as advice, add review bundles with strict credit (7.5), and never limit drilling.
4. **Staffing:** full team for Batch 0 and the pilot (about 17 runs); after the pilot's measured costs, full, lean or middle per strand.
5. **Backups and hosting:** GitHub (`rjb-AI/math-practice-site`); self-host later on Netlify or similar (13.2).
