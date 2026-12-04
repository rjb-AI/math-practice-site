# Math Practice Site: What 3 Review Cycles Changed

Final plans: **Stage 1 Topic Map v5** and **Generator Build Plan v5**.

## Contents
- [1. The short version](#1-the-short-version)
- [2. Numbers at a glance](#2-numbers-at-a-glance)
- [3. Teacher's view](#3-teachers-view)
- [4. Website designer's view](#4-website-designers-view)
- [5. Programmer's view](#5-programmers-view)
- [6. What each cycle caught](#6-what-each-cycle-caught)
- [7. Proof it works](#7-proof-it-works)
- [8. Questions for you](#8-questions-for-you)

---

## 1. The short version

The plans started as a list of topics plus a testing idea. They are now a full course design with a checked build method:

- **It teaches, not just tests.** Every sub-skill has a method card, a worked example and a message for each common mistake. A wrong answer first gets a hint, and the second try shows the worked solution.
- **The screens are designed and measured.** Every screen, keypad and error state is specified, and a mock-up passed all 68 layout checks on two phone sizes at 20px and 28px text.
- **One real topic has been built as a test.** All 15 Fractions sub-skills were built from the documents and checked on 60,000 problems with zero errors.
- **All three reviewers say it's ready.** The host check and Batch 0 can start, and there are no blockers left.

---

## 2. Numbers at a glance

| | v1 (start) | v5 (final) |
|---|---|---|
| Topics | 46 | 60 |
| Sub-skills | 203 (I'd wrongly said about 240) | 433 |
| Full problems | not defined | 63, each with an ID |
| Code modules | 1 per sub-skill | 161 shared "generator families" |
| Common mistakes listed | none | 666 |
| Agent runs to build Stage 1 | 35–40 (too low) | about 89 (up to 112), or 25–39 with the lean option |
| Working sessions | not estimated | about 26–32 full, or 38–46 lean |

---

## 3. Teacher's view

- **From question bank to course.** Every sub-skill has a method card, a worked example and mistake messages that use the numbers from your own problem. The step-by-step help fades as you move up levels.
- **Clear mastery and review rules.** A sub-skill counts as "learned" after 5 of your last 6 answers are right. Reviews come back after 1, 3, 7, 21 and 60 days. Test learners built into the test suite check every rule.
- **A fair start for an engineer.** You can test out of any topic, and the placement check forgives one slip. Locked topics give advice instead of blocking you, so you don't have to grind through column addition first.
- **A better study order.** Strands are interleaved into one 60-topic order. "Topic mix" sessions make you choose which method fits.
- **Mistakes the site can actually spot.** Each mistake produces one specific wrong answer. Classic errors like 2/5 × 3/5 = 6/5 were added.
- **Fair marking.** There are rules for extra decimal places, carrying on after a slip, and using the rounded value shown on screen. Each topic has a calculator policy and an in-app calculator.
- **Correct worked examples.** Nine broken examples were fixed. All examples were recomputed with SymPy (a math library that does exact algebra).
- **The review backlog stays under control.** A 200-day simulation showed the old rules let 94 reviews pile up. The new rules keep the pile under 7, and the cost is finishing everything around day 173 instead of day 144.

## 4. Website designer's view

- **Every screen is specified.** There are seven screens, and a states table covers loading, empty, error, offline and storage-full states.
- **Exact keypads.** Each answer type has its own on-screen keypad with every key placed, and the phone keyboard never pops up. Variable keys like V, I, R and P are included.
- **What you see is what you type.** Fraction boxes take whole numbers, blanks in a question get matching boxes, and graph answers have a typed fallback.
- **Kind, readable feedback.** Feedback uses an icon, a word and a colour, so it never relies on colour alone, and all colours pass a 7:1 contrast check. The button sits right under the verdict.
- **Your page rules are built in as testable requirements.** Dark mode only, a background colour set explicitly, full-opacity text, 20px text, nothing pinned to the top, and jump links.
- **Coming back after a break is designed.** There's a progress restore, a catch-up count for overdue reviews, and a backup export to your phone.
- **Screen readers work.** Math is read out properly, and the focus order rules are written down.

## 5. Programmer's view

- **One checked source of truth.** Scripts rebuild the data file and prove the counts and the build order, so the two plans can't drift apart.
- **Answer formats follow a written grammar** (a set of exact rules). All 433 answer cells pass, so a bad cell fails a check instead of breaking the build.
- **Three ways of marking correct answers wrong were removed before any code existed.** They were in graph answers, fill-in templates and exact fractions.
- **Fixes don't break old problems.** Worked examples are stored as their raw numbers, so a version change no longer breaks teaching text or saved progress.
- **Input is unambiguous.** Keypads send exact tokens, so "sin2x" can't be misread.
- **Testing fits the limits of the workspace.** Test runs are cached and can resume. A self-test on your phone is required, because Safari can't be tested here.
- **Honest cost and storage numbers.** These were measured, not guessed.

---

## 6. What each cycle caught

| Cycle | Main catches |
|---|---|
| **1** | Mastery was defined nowhere, because each plan said the other owned it. There was no teaching layer and no placement test. Six worked examples were wrong. The build plan was out of step with the topic map (203 vs 436 sub-skills). The math.js build couldn't divide. |
| **2** | Graph answers were marked by handle position. Mistake messages quoted numbers from other problems. The keypad covered the feedback. One typo in placement could skip almost everything. The keypad had no + key. |
| **3** | Hints gave away the answer on the first try. Fractions could be "learned" without ever doing mixed numbers. Buttons went off screen at large text. The review backlog grew without limit. A build dry run found 17 places where the builder had to guess. |

Of about 70 critical and major fixes checked, none were missed entirely. Some needed a second round, and each later cycle found smaller problems.

---

## 7. Proof it works

- **Fractions dry run:** all 15 Fractions generators were built from the documents and run on 60,000 problems. The independent answer-checker agreed with every one. Zero numbers were filled in wrongly, and zero hints gave away the answer.
- **Layout test:** 68 of 68 screen renders passed, on 390×660 and 375×550 screens at 20px and 28px text.
- **Data checks:** every check script passes. That covers the counts, the grammar, the prerequisites (no loops) and the build order.

---

## 8. Questions for you

These are the only things the plans leave open:

1. **Mistake coverage.** At four Fractions levels, the hint messages only cover 48–71% of wrong answers, because some mistakes give the same wrong answer as each other. You could accept that, or allow a fourth listed mistake per sub-skill.
2. **Mixed-number method.** Adding mixed numbers uses one method at Levels 1–3 and another at Level 4. You could keep both, or move the negative-number cases to the negatives topic (A7).
3. **Review pace.** To keep reviews under control, the site slows new learning, so you'd finish around day 173 instead of day 144. The alternative is raising the daily review cap above 15.
4. **Build option.** The full team is about 89 agent runs. The lean option is 25–39 and slower, and there's also a middle path.
5. **Backups and hosting.** The plans need to know where code backups go (your GitHub, or zip files sent to you), and whether you want to host the site yourself later.
