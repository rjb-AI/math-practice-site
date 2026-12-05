# Status

**Updated:** 2026-12-05

## MVP status (5 Dec 2026, after Algebra release)
- **R0 + R1 done:** A1–A10, F56, B11–B22 = **165 of 434 sub-skills**, published (version "Algebra release").
- 3 test-and-fix rounds done (qa/round1–3); Algebra integration in qa/algebra-release.md.
- All 23 topics: stress pass, SymPy oracle agrees, keypad round trip 100%.
- Next: R2 (Geometry D + Trigonometry E, 125 sub-skills, figures ready). Leftovers: B12.rearrange variety, √ template wraps at phone width, point answer echoed without brackets, offline reload (needs self-hosting).

## MVP build (5 Dec 2026, round 1)
- Plan: **lean MVP** (`plan/MVP Plan.md`); contract in `site/CONTRACT.md`; open items in `site/INTEGRATION-NOTES.md`.
- Built: engine, answer checker (611 tests), keypads/inputs, figures (18 types), app screens, generators for **A1–A10 + F56 (90 sub-skills)**.
- Checks: stress run passes; independent SymPy oracle agrees on every answer for all 11 topics; UI walk on the real site passes at 390×660 and 375×550.
- Published privately: https://claude.ai/artifact/FXd7cUaptRnpeqUGTnKgXm
- Agent runs used in build: 10.

## Where we are (before the MVP decision)
- Plans: **version 5.1** (v5 after 3 review cycles + the user's 5 decisions of 5 Dec 2026). Checks pass; A3 dry run re-run clean.
- Batch: **0 (engine)**. Steps 1–3 done: workspace, host-check page (`hostcheck/`), published privately: https://claude.ai/artifact/WEPh8a1hW8spe31htMRgei
- Known before testing: the artifact viewer refuses service workers, downloads and Web Share (platform rules), so offline use is expected to need the self-hosted copy (Netlify or similar). The host check confirms what Safari and the Claude app actually do.
- Staffing: full team for Batch 0 and the A3 pilot; choose full / lean / middle per strand after the pilot.

## Next step
1. **User:** run the host check in Safari and in the Claude app; paste results. Repeat the next day (saving test).
2. Record results here; choose a fallback for every failed row (Build Plan §17.1 gate).
3. Then Batch 0 proper: contract and design note (§17.2), full team.

## Waiting on the user
- Host-check results (two pastes, a day apart).

## Open findings
- None blocking.

## Agent runs used
- Planning and reviews (before build): 22.
- Build: 0 (tonight's work done in the main session, no agent runs).

## Lock
- Free.
