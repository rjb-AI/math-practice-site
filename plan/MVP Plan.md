# Math Practice Site — Lean Version (MVP Plan)

An MVP (minimum viable product) is the smallest version that does the real job well. Here the job is to **train you in math and keep pushing you forward**, so you don't settle into practising what you can already do.

## Contents

- [1. The idea in one paragraph](#1-the-idea-in-one-paragraph)
- [2. How the site pushes you forward](#2-how-the-site-pushes-you-forward)
- [3. What a session looks like](#3-what-a-session-looks-like)
- [4. What's in the MVP](#4-whats-in-the-mvp)
- [5. What's stripped away from the full plan](#5-whats-stripped-away-from-the-full-plan)
- [6. How it gets built](#6-how-it-gets-built)
- [7. Releases](#7-releases)
- [8. Cost](#8-cost)
- [9. What to decide](#9-what-to-decide)

---

## 1. The idea in one paragraph

The site always knows your **frontier**: the hardest level you haven't mastered yet on your study path. Most of every session is spent there. Once you master a level, the site moves you up automatically and stops offering the easy one in training. If you're coasting (getting almost everything right), it pushes you up faster. If you're stuck, it shows you how, gives you one fresh problem to prove you've got it, and sends you back to the frontier. Practice on old material is always open, but it's labelled as practice, and it doesn't count as progress.

---

## 2. How the site pushes you forward

| Rule | What it does | Why |
|---|---|---|
| **Auto level-up** | 5 of your last 6 right at a level → you move to the next level. Training never serves that easier level again, except in review. | You can't linger where it's comfortable |
| **Coasting detector** | 10 right in a row, or 90%+ over the last 20 → a 3-problem **jump test** one level higher, or into the next sub-skill. Pass it and you skip ahead. | Stops you grinding material you already own |
| **Stretch problem** | Every session includes 2–3 problems one level **above** your frontier, marked "stretch". Wrong answers there don't count against you. | Regular contact with what's next |
| **Stuck rescue** | 2 wrong on the same problem → the worked solution. Then one fresh problem of the same kind, which you must get right to carry on. 3 rescues on one sub-skill in a session → it suggests the prerequisite drill, then brings you straight back. | Being stuck turns into a short detour, not a wall |
| **Frontier-first sessions** | The site builds the session. You don't pick (unless you choose free practice). | Removes the pull toward easy topics |
| **Weekly target** | You set a target of new levels per week, for example 8. Home shows "5 of 8 this week". No streaks, no guilt messages. | A clear measure of forward movement, not just time spent |
| **Fluency sprints** | Optional 60-second sprints on mastered sub-skills: how many can you get right? Your best score is kept. | "Grease the groove": speed and automatic recall, without getting stuck in it |
| **Test-out anywhere** | Any topic can be tested out with a short check, so as an engineer you don't have to start at column addition. | Your starting point is set by what you can actually do |

---

## 3. What a session looks like

A default **Train** session is 20 problems, or about 20 minutes:

- **About 60% frontier:** your lowest unmastered levels, following the study order
- **About 25% review:** sub-skills that are due, mixed together (spaced at 1, 3, 7 and 21 days), so you have to recognise which method fits
- **About 15% stretch:** one level up, or a preview of the next topic

**At the end:** levels gained, accuracy, the next frontier, and the weekly target.

**Other modes:** **Free practice** (any drill, any level, unlimited; doesn't count as progress), **Fluency sprint**, and **Full problem** (multi-step, answered step by step; a wrong step links to that sub-skill's drill).

---

## 4. What's in the MVP

**Kept from the full plan, because it's essential:**

- **Endless problems from code, always correct.** Each sub-skill is a generator with 4 levels. Every answer is double-checked by the separate answer-checker (a Python program using SymPy, a library that does exact math), which never sees the builder's code.
- **Proper answer checking:** both the value and the form, so "Simplify 6/8" rejects 2/4. This is the one piece that can't be cut.
- **Worked solutions for every problem,** generated step by step from the same code that makes the problem.
- **Full problems with step-by-step mode,** where a wrong step sends you to its sub-skill. This is your original "drillable sub-skills" idea, and it replaces most of the mistake-message system.
- **A one-line method hint per sub-skill,** like "Keep the bottom; add the tops; simplify."
- **Phone keypads** for numbers, fractions, algebra and angles. The keyboard never pops up.
- **Figures** for geometry and trigonometry, as pictures you read. Answers are typed.
- **Your page rules:** dark mode, white text, 20 px or larger, nothing pinned at the top.
- **Progress saved in the browser,** with an export/import backup. Later, optionally, your Supabase account for syncing across devices once it's self-hosted.
- **Plain static files,** so it can move to Netlify whenever you like.

**The content scope stays the same:** all 60 topics and 434 sub-skills are still the target. They're just built in releases (section 7), and each sub-skill costs far less to build.

---

## 5. What's stripped away from the full plan

| Full plan | MVP | Saving |
|---|---|---|
| 670 written mistakes, with two-tier hint messages tied to each wrong answer | **Removed.** Worked solution + step routing + stuck rescue. Mistake hints can come back later for the 20–30 sub-skills where you actually get stuck | The biggest single cut in writing and review work |
| Method card + worked example + solution template, written and reviewed per sub-skill | One-line hint per sub-skill; solutions generated by code | About 70% less text per sub-skill |
| Placement test, fast track, EE route, mix groups, review bundles, review throttle | Frontier rules (section 2), test-out, simple spaced review | The learning engine becomes roughly a third of the size |
| Graph-input answers (drag lines and points), typed fallback, answer-on-figure | Typed answers only; figures are read-only | A whole input system removed |
| 100 story templates for word problems | 1–2 word problems per topic, written as full problems | About 90% less |
| Screen-reader support (MathML, live regions), reduced-motion modes, multiple text sizes | Good contrast and large text only | Accessibility work for other users removed |
| Versioned problem IDs, data migrations, golden-seed snapshots, 9 test layers | Seed-based problems; a simple version number; 4 test layers (contract, stress run, SymPy answer-checker, phone check) | Test effort roughly halved |
| Skill map with 4 status icons per sub-skill, searchable | A plain list of topics with levels gained | — |
| 162 generator families, built by a full agent team (spec writers, spec reviewers, builders, fixers, oracle writers, reviewers) | Same families; **one builder per strand + one independent checker**; I fix | Most of the cost saving |
| A review cycle and reviewer team per batch | One review pass per release, on a sample sheet | — |

**Overall:** about **60–70% of the work is stripped away**. Almost all of it is content-writing and process. None of it affects whether the math is correct.

---

## 6. How it gets built

- **Engine (built in this chat):** the problem contract, answer checker and keypads, the frontier and session rules, saving, and the pages. The 15 Fractions generators already built in the dry run become the first content.
- **Per strand:** one builder agent per roughly 25 sub-skills writes the generators, levels, hints and full problems. One separate agent writes the SymPy answer-checker from the topic map alone, then runs it against thousands of generated problems. I fix whatever fails.
- **Gate per release:** all automatic tests pass, the SymPy answer-checker agrees on every answer, and you do a 10-minute phone check.
- **Backups:** every session is pushed to `rjb-AI/math-practice-site`.

---

## 7. Releases

| Release | Contents | Sub-skills | What you can do afterwards |
|---|---|---|---|
| **R0** | Engine + Fractions (A1–A3) | 29 | Train fractions with every push rule working |
| **R1** | Rest of Number (A4–A10, F56) + Algebra (B) | 136 | Train arithmetic through quadratics |
| **R2** | Geometry (D) + Trigonometry (E), with figures | 125 | Right-angle trigonometry through phasors |
| **R3** | Functions and Precalculus (C) + Statistics (F57–F60) | 144 | All of Stage 1 |

You can use the site from R0 onwards. Each release only adds topics.

---

## 8. Cost

**Prices** (Opus 5.5, per million tokens): $4 input, $20 output, $0.20 for cached re-reading. Sonnet 5.5 is half the input and output price.

**Agent runs:** about **30–40** in total (engine and R0: 3–5; R1: 8–11; R2: 8–11; R3: 9–12), against 100–130 for the full plan. Each run is also lighter, because there's much less text to write.

| | Full plan | MVP (Opus) | MVP (Sonnet builders, Opus checkers) |
|---|---|---|---|
| Agent runs | 100–130 | 30–40 | 30–40 |
| Cost of runs | $300–900 | $90–200 | $60–140 |
| Coordinating sessions | $150–450 | $60–150 | $60–150 |
| **Total** | **$500–1,500 (about $800)** | **$150–350 (about $250)** | **$120–290 (about $200)** |
| In Kuwaiti dinars (approx.) | about 245 KD | about 75 KD | about 60 KD |
| Machine time, non-stop | 4–7 days | 1.5–3 days | 1.5–3 days |

**R0 alone** (the engine and Fractions, enough to judge whether the push rules work for you) is about **$30–60**.

These are estimates, based on the token use measured for agents earlier in this chat. Fix loops are the biggest unknown, so it's worth setting a spending limit in the Claude Console.

---

## 9. What to decide

1. **Push strength.** The default is 5 of 6 to level up and a 20-problem session. Stricter: 6 of 7, or no free practice until the weekly target is met. Softer: 4 of 5.
2. **Weekly target:** how many new levels a week, to start with.
3. **Fluency sprints:** in R0, or later.
4. **Which plan to build:** this MVP, with mistake hints added later only where you get stuck, or the full plan.
