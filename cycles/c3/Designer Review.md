# Designer Review — Cycle 3 (final)

Lens: senior website and product designer (mobile user experience (UX) and accessibility).
Plans reviewed: Stage 1 Topic Map v4 (TM) and Generator Build Plan v4 (BP). Settled decisions in DECISIONS.md were respected; nothing below reopens one.

Screen sizes used: **390 × 660 px** (pixels; what Safari leaves on a 390 × 844 iPhone with its toolbar) and **375 × 550 px** (a smaller phone), as BP 8.3 and layer 16 specify.

## 1. Verdict

v4 is the first version where a builder could open section 9 and draw every keypad, and the vertical-space rules, states table, page style and VoiceOver (the iPhone screen reader) script are all real. The throwaway mock-up confirms the core claim: **the keypad is 292 px at every text size and the box plus its prompt fit above it at 20 px on both phones.** It also shows where the plan's own layer 16 test would fail: at the 28 px text setting the feedback button lands off screen on both phones, the second-wrong "Next" button is off screen at 375 × 550 even at 20 px, and the figure thumbnail that "stays visible while answering" scrolls away on both phones. The key-by-key check found two kinds of correct answer that still can't be typed: formulas in V, I, R, P (B12.rearrange) and exact fractions in number-pad boxes (complex `exact`, interval bounds, matrix inverses). All of this is fixable with about a page of text in v5 or the Batch 0 design note; none needs new architecture.

## 2. Cycle 2 fix check

All 14 Critical and Major cycle 2 findings, plus the 5 Minor ones. Tally: **10 Fixed, 2 Fixed but with a new problem, 2 Partly, 0 Not fixed**; Minor: 4 Fixed, 1 declined with a sound reason.

| c2 ID | Sev. | What was asked | Where in v4 | Result | Note |
|---|---|---|---|---|---|
| D2-1 | Critical | Feedback and keypad collide; vertical-space rule; layout tests | BP 8.3, 14.1 layer 16 | **Fixed, new problem** | Rule and test are right. Mock-up: test would fail at 28 px (feedback button off screen) and for the second-wrong card at 375 × 550 (D3-3); prompt off screen with a stacked-fraction template at 28 px (D3-5) |
| D2-2 | Major | One grid per keypad; strip; preview place | BP 9 | **Fixed, new problem** | Grids clean and consistent (strip + 4 rows + Check = 292 px, measured). Strip overflows and is under touch size (D3-6); algebra editing model unwritten (D3-7) |
| D2-3 | Major | Text size must not grow the keypad | BP 10 | **Fixed** | Measured 292–293 px at 20 and 28 px |
| D2-4 | Major | Whole numbers in fraction boxes; empty mixed parts | TM 2; BP 6, 9, layer 8 | **Fixed** | Placeholder, checker and round trip all named |
| D2-5 | Major | Templates where the question shows the blanks | TM 2; A3.equivalent; A3.fp-add-mixed step 2 | **Fixed** | |
| D2-6 | Major | Figure visible while answering; summary source | BP 8.3, 5.3 `asks` | **Partly** | Summary from `asks`: fixed. Thumbnail scrolls off on both phones (D3-4) |
| D2-7 | Major | Modal views, Close at bottom, landscape | BP 8.3, 10 | **Fixed** | |
| D2-8 | Major | States table | BP 8.4 | **Fixed** | |
| D2-9 | Major | Returning after 2 weeks | BP 7.8, 7.11, 8.1 | **Fixed** | Catch-up uses the daily cap of 15 instead of 10: fine |
| D2-10 | Major | Export as a file, smaller | BP 13.1 | **Fixed** | |
| D2-11 | Major | Graph gestures | BP 9 "Graph input" | **Fixed** | Small-screen touch test missing (in D3-10) |
| D2-12 | Major | Fallback captures everything the drag does | TM 8.2, B22.mod-graph | **Fixed** | "Vertex + another point" is better than my choice suggestion |
| D2-13 | Major | Screen-reader gaps | BP 9, 10, 21 | **Partly** | Roles, names, focus, reduced motion, VoiceOver script: done. Typing gives no spoken echo; keypad far from the box in reading order (D3-8) |
| D2-14 | Major | Light theme fails contrast | BP 10, 22 | **Fixed** | Cut |
| D2-15 | Minor | Drill header, End session, method card rule | BP 7.6, 8.1 | Fixed | "How?" hides behind the keypad (D3-9) |
| D2-16 | Minor | Topic rows; skill map duplication | BP 8.1, 8.2 | Fixed | |
| D2-17 | Minor | Placement cap | BP 7.8 | Declined with reason | Pause at 40 plus direct-only skipping is acceptable |
| D2-18 | Minor | Safe area | BP 10, 17.1 | Fixed | |
| D2-19 | Minor | Figure label sizes | TM 8.1; BP 12.1 | Fixed | |

The cycle 1 "Partly" items now stand as: D1-5 step layout → Partly (via D2-6); D1-9 keypads → Fixed; D1-14 graph gestures → Fixed; D1-19 screen reader → Partly (via D2-13).

## 3. Mock-up results

**What was built.** `/home/claude/scratch-design/mock.html`: the drill screen and the step-by-step screen, with the BP 9 keypad grids exactly as drawn (strip 36 px, four 48-px key rows, full-width 48-px Check, 4-px gaps), body text 20 px (and the 28 px setting), math 22 px, background `#121212`, white text, keypad the only fixed element, keys in px so text size doesn't scale them. The page scrolls as BP 8.3 says: the active box sits just above the keypad. Feedback replaces the keypad under the box. Rendered with Playwright and system Chrome by `/home/claude/scratch-design/shoot.js`; measurements in `/home/claude/scratch-design/measure.json`; 44 screenshots in `/home/claude/scratch-design/shots/`. Fonts were Noto/DejaVu Sans (Safari's SF font is a little narrower, so real wrapping may be up to one line shorter).

**Scenes:** drill A3 add fractions (fraction pad); drill with a 220-px triangle figure (number pad); full problem with a figure and an expression step (algebra pad); A3.fp-add-mixed step 2 (two stacked-fraction template boxes); interval answer; hex digits. Feedback: first wrong (24-word mistake message + Try again) and second wrong (side-by-side answers, 3 worked steps, level line, Next).

| Check (from BP 8.3 / layer 16) | 390 × 660, 20 px | 390 × 660, 28 px | 375 × 550, 20 px | 375 × 550, 28 px |
|---|---|---|---|---|
| Keypad ≤ 292 px | 292 (+1 px border) ✓ | ✓ | ✓ | ✓ |
| Space left above keypad | 367 px | 367 px | 257 px | 257 px |
| Drill: question, box visible with keypad | ✓ | ✓ (header scrolls off) | ✓ | ✓ |
| Step: prompt's first line + box visible | ✓ | ✓ | ✓ | **✗ fraction template: prompt top at −39 px** |
| Step: figure thumbnail visible while answering | **✗ top 21 px cut** | **✗ gone** | **✗ gone** | **✗ gone** |
| Drill: 220-px figure visible while answering | ✓ | ✓ (top edge) | **✗ top 95 px cut** | **✗ top 109 px cut** |
| First-wrong feedback: first line and button visible | ✓ (button ends 546–587) | **✗ button ends 731** | ✓ (ends 477) | **✗ button ends 663** |
| Second-wrong feedback: Next visible | ✓ (ends 634–675, tight) | **✗ ends 927** | **✗ ends 565** | **✗ ends 817** |
| Strip fits its width | Interval strip **✗** 417 px of content in 374 px (at 18-px labels; worse at the plan's 22 px) | | same, 359 px | |

Screenshots worth opening:
- `/home/claude/scratch-design/shots/step-alg_answer_20px_390x660.png` — thumbnail half off the top while answering
- `/home/claude/scratch-design/shots/step-frac_answer_28px_375x550.png` — prompt pushed off screen by the duplicate preview line
- `/home/claude/scratch-design/shots/drill-frac_fb1_28px_390x660.png` — mistake message fills the screen, Try again below the fold
- `/home/claude/scratch-design/shots/drill-frac_fb2_20px_375x550.png` — Next button cut off at 20 px
- `/home/claude/scratch-design/shots/interval_answer_20px_390x660.png` — "All real numbers" clipped in the strip
- `/home/claude/scratch-design/shots/drill-fig_answer_20px_375x550.png` — figure top cut while answering

**Keypad grids, key by key, against the answer types (TM 2):**

| Pad | Serves | Result |
|---|---|---|
| Number (`7 8 9 ⌫ / 4 5 6 − / 1 2 3 . / ← 0 →`) | integer, decimal, angle, bearing (leading zeros), point, vector, complex rect/polar, unit printed beside | ✓ for decimal answers. **✗ no way to type an exact fraction**: C33.divide `complex(rect, exact)` (e.g. 11/5 − 2/5 j); interval bounds (B13 L2 gives x > 5/3; B13.solve is in the contract probe); C35.inverse2 "fractions allowed"; B15 L3 "fraction answers" in a `point` must be typed as 3-sf decimals (D3-2) |
| Fraction (`.`→`↓`, `−`→`±`) | fraction, mixed-number, A3 templates | ✓. ↓ goes top → bottom; going back up is ← (worth one line in BP 9) |
| Algebra 123 layer | numbers, operators, a/b, ^, √, π, brackets | ✓. Stacked fraction has no ↓: how to move top → bottom is unstated (D3-7) |
| Algebra xy layer (`x y a b t n θ e`, sin cos tan log ln \|x\|) | expressions, `expr` template boxes | **✗ B12.rearrange** ("V = IR for R; P = I²R for I") needs V, I, R, P, and rule 7 forbids an i/j key, so current I can't be typed (D3-1). Typing x² + 5x − 3 needs 4 layer switches (D3-12) |
| Strip | ▾, Calc, special answers, −∞ ∞, A–F, prefix chips | **✗** overflows for intervals; 36-px height is under the 44-px minimum touch target, though its buttons can be the answer (D3-6) |
| Template `boxes` / `matrix` | per-box pads | **?** The grammar doesn't say what type each box is, so the builder can't pick its pad (E49.write-eq's phase might be π/6; C35.inverse2 needs fractions) (D3-2) |
| Choice, list, parts, graph input | — | ✓ |

## 4. Journeys re-walked

**Returning user (2 weeks away).** Storage wiped → Welcome → **Restore from an export** → file or pasted text → Home. Storage kept → Home shows Continue (24-hour Resume / Start fresh), "Review: 15 today (23 waiting)", Fix-ups, Next to learn; method cards reopen after 14 days. This journey is now complete. One gap: the host check tests sharing a file out but not **picking a file in** (Restore depends on it, especially in the Claude app viewer) (D3-11).

**Screen reader (VoiceOver).** Open drill → hear question (MathML) → swipe to box ("Answer, top of fraction, empty") → the keypad is the last thing on the page, so the user swipes past feedback area, level chips, How? and End session to reach the keys → tap "3" → **nothing says the box now holds 3** → swipe back to the box to check → Check → focus to feedback, verdict read ✓ → Try again → focus to first box ✓ → Next → focus unstated. In a full problem, after a right step, focus is also unstated. (D3-8)

## 5. Findings

| ID | Severity | Plan | Section | Issue | Fix |
|---|---|---|---|---|---|
| D3-1 | Major | BP (+TM note) | 9 algebra pad; 6 normaliser rule 7 | **Formulas in V, I, R, P can't be typed.** B12.rearrange ([EE], shared) expects R = V/I and I = √(P/R); the xy layer has only x y a b t n θ e, and rule 7 bans an i/j key, which would also block a capital I for current. | Letters are a **per-problem set**: the generator lists the variables its answer and question use (`asks.vars`, e.g. V, I, R, P); the xy layer's first row shows those (falling back to x y a b t). Letter tokens are case-sensitive named variables; capital I is allowed, j/i stay banned only as the imaginary unit. Layer 8 round trip includes B12.rearrange. |
| D3-2 | Major | BP (+TM one word) | 9 number pad, template builder; TM 2 default accuracy | **Exact fractions can't be typed in number-pad boxes, and template boxes have no pad.** C33.divide `exact`; interval bounds like 5/3 (B13.solve is a contract-probe item, so the pilot will hit this); C35.inverse2; B15 L3 points. TM 2's default-accuracy rule lists point, angle, complex, vector, template but **not interval**. Per-box types in `boxes`/`matrix` templates are undeclared. | Every number box accepts a fraction: the number pad's strip gets **a/b** (a stacked fraction in that box) whenever the expected value can be a non-whole rational. The generator emits each template box's pad (`number`, `fraction`, `algebra`) from its value, so no grammar change is needed. TM adds `interval` to the default-accuracy list. |
| D3-3 | Major | BP | 7.3, 8.3, layer 16 | **Feedback buttons fall off screen.** Mock-up: at 28 px, Try again ends at 731 px (of 660) and 663 px (of 550); the second-wrong card's Next ends at 565 px of 550 even at 20 px. Layer 16 as written would fail, and a builder would "fix" it by shrinking text. | Fixed card order: **verdict line → action button (Try again / Next) → message → side-by-side answers → worked steps (collapsed after the first 2 lines at 28 px) → ⋯**. After Check, if the card won't fit, scroll so the box's top sits at the top of the screen. Layer 16 asserts this for the second-wrong card too. |
| D3-4 | Major | BP | 8.3 figure rule; 8.1 Drill | **The figure doesn't stay visible while answering.** The thumbnail sits in the collapsed problem card at the top; the scroll rule puts the box just above the keypad, so the thumbnail is half off (390 × 660) or fully off (375 × 550). Drills with figures have no rule at all: a 220-px figure is cut by 95–109 px on the small phone. | Move the thumbnail, don't pin it: while the keypad is up, the summary and thumbnail form **one 80-px row placed directly above the current prompt** (thumbnail left, summary right), scrolling with it. This fits: 80 + prompt 60 + box 52–94 + gaps ≤ 257 px. Drills use the same row once the first key is pressed; before that, the figure shows in full. Layer 16 asserts "thumbnail visible with keypad shown". |
| D3-5 | Major | BP | 9 "All keypads" (live preview) | **The live preview repeats the boxes for non-expression types** and costs 40–100 px. With two stacked-fraction boxes at 28 px on 375 × 550 it pushes the step prompt off screen, failing layer 16. | Show the live preview **only for expression and `expr` template boxes**, where slots make it necessary; keep it to one line that scrolls sideways, never wraps. |
| D3-6 | Major | BP | 9 strip; 8.3 keypad budget | **The strip overflows and is too small to tap.** The interval strip (▾ −∞ ∞ No solution All real numbers) needs ~420–500 px in 358–374 px; the strip is 36 px tall, under the 44-px touch minimum, yet "No solution" can be the correct answer. | Strip becomes **44 px** and holds only short tokens: ▾, Calc, −∞, ∞, A–F, a/b (D3-2), prefix chips. **Worded special answers** ("No solution", "All real numbers", "undefined", "doesn't exist", "none") move into the content as full-width 48-px buttons under the box ("Or answer: No solution"), marked like a choice. Keypad budget → 300 px; update 8.3 and layer 16. |
| D3-7 | Major | BP | 6 normaliser rule 3; 9 algebra pad | **The algebra editing model is unwritten.** Unstated: what ← and → do inside and between slots; how a stacked fraction goes top → bottom on the algebra pad (no ↓); what ⌫ does at a slot edge; whether the xy layer returns to 123 after a letter. The checker builder and the SymPy pair generator (who never sees the checker) must make identical token streams, so they will diverge. | Add a 6-row **editing model** table to section 9: cursor moves through tokens; → at a slot's end leaves it (in a fraction: top → bottom → out); ← enters a slot from the right; ⌫ at a slot's start removes the empty slot, otherwise the token before the cursor; layer stays until switched (or see D3-12). Layer 12 uses the same table. |
| D3-8 | Major | BP | 9, 10 "Screen readers", 21 script | **Typing is silent for screen-reader users, and the keypad is far from the box.** No key echoes the box's new content; the fixed keypad is last in reading order, after feedback, chips and End session; focus after Next and after a right step is unstated. | After each key, a polite live region says the box and its content ("Top of fraction: 37"). The keypad's DOM sits right after the active answer area (still drawn fixed at the bottom), as a region named "Keypad". Focus after Next → new question; after a right step → next step's prompt. Add "type 3 and hear 'top: 3'" to the section 21 VoiceOver script. |
| D3-9 | Minor | BP | 8.1 Drill; 9 strip ▾ | **"How?" sits behind the keypad, and hiding the keypad hides Check.** Level chips, How? and End session are under the box, covered while answering; ▾ hides the whole pad including Check, with no stated way back. | Put **How?** at the end of the drill header line. A hidden keypad leaves a 48-px bottom bar: "▴ Keypad · Check" (bottom elements are allowed). |
| D3-10 | Minor | BP | 14.1 layers 13, 16 | **Layout tests use easy fixtures.** Layer 16 doesn't name the worst cases the mock-up found; layer 13's touch tests run at 360 × 740, never at 375 × 550, where Check under the nudge buttons will be below the fold. | Layer 16 fixtures: stacked-fraction template step, figure step, second-wrong card, interval strip, at both sizes and 20/28 px. Layer 13 touch tests also at 375 × 550 and assert Check is reachable by scrolling the graph background. |
| D3-11 | Minor | BP | 17.1 host check | **Restore depends on picking a file, which the host check doesn't test**, and the Claude app viewer may block file inputs. | Add a host-check row: "Choose a file (Restore); paste a long text". If it fails, Welcome's Restore opens the paste box directly. |
| D3-12 | Minor | BP | 9 algebra pad | **Typing ordinary algebra is slow.** 2x² + 5x − 3 needs four layer switches. | Put **x** on the 123 layer in place of **.** (a decimal point is rare in expressions and stays on the xy layer), or return to 123 after one letter, as phone keyboards return after a symbol. |
| D3-13 | Minor | TM | A3.fp-sub-mixed (pilot) | **The borrow step has no workable box.** "3 3/12 = 2 15/12" tagged A3.add-mixed would be a mixed-number box, where 2 15/12 is "right value, wrong form", and typing 3 3/12 back passes on value. | Give the step a template box like A3.fp-add-mixed's table: "3 3/12 = 2 _/12" (`kind=boxes`). Spec stage writes step boxes for all four A3 problems before the pilot. |

## 6. Readiness verdict

**Ready to start Batch 0, step 1 (host check) now.** Nothing on the UX side blocks the host-check page.

**Ready for the Batch 0 engine builders once these land** (in v5, or in the Batch 0 "contract and design note", which BP 17.2 already gates with a design attack on paper). They are about a page of text, no new architecture:

1. D3-1 per-problem letter set (Engine builder 1, keypads and normaliser)
2. D3-2 fraction entry in number boxes and per-box pads (Engine builder 1)
3. D3-7 editing model table (Engine builder 1 and the layer 12 pair generator)
4. D3-6 strip size and where worded special answers go (Engine builders 1 and 2; changes the 292-px budget)
5. D3-3, D3-4, D3-5 feedback order, figure row, preview only for expressions (Engine builder 2, screens; otherwise layer 16 fails on day one)

D3-8 should ride along, since the pilot gate includes the VoiceOver script. D3-9 to D3-13 can wait for the pilot.

## 7. What improved across cycles 1–3 from a designer's view

- **From "phone-first" as a slogan to measured screens.** Cycle 1 had no screen list; v4 has every screen, a states table, and layout tests at the two real Safari sizes, and the mock-up shows the 292-px keypad and box really fit at 20 px.
- **Keypads went from prose to drawable grids.** Contradictory "4 rows / 6 rows" text became one grid per pad, a strip, a fixed key size that text size can't inflate, and token-based input that can't be ambiguous (no inline ÷, slots closed by →).
- **Every answer the learner sees as one thing is entered as one thing.** Templates for blanks shown in the question, empty fraction bottoms for whole numbers, typed fallbacks that capture everything the drag does, and lists that only show their count when the question does.
- **Feedback became kind and readable.** Five verdicts with icon + word + colour, all colours passing 7:1, "Right value. Now simplify it.", two tries, Fix-ups with "Back to your problem", and level changes as a quiet line, not a pop-up.
- **The user's page rules became testable requirements.** Dark only, `#121212` set explicitly, full-opacity white text, 20 px root, nothing pinned at the top, modals closing from the bottom, jump links on long pages, all checked in layer 16.
- **Coming back is designed.** Restore on Welcome, 24-hour resume, a daily review cap with a catch-up count, method cards reopening after 14 days, a small gzip export through the share sheet.
- **Screen-reader support grew from "figures have descriptions" to a real script.** MathML, live feedback, named boxes, focus rules, reduced motion, and a VoiceOver walk-through as part of the pilot gate.
- **Less to read.** Light theme, duplicate sub-skill lists, overloaded topic rows and change logs inside the plans were cut, so the build plan shrank in cycle 2 while gaining the states and keypad sections.
