# Review and Rewrite Process (3 cycles)

Inputs to cycle 1: `/home/claude/v2/Stage 1 Topic Map v2.md` and `/home/claude/v2/Generator Build Plan v2.md`.
Cycle N reads version N+1 and produces version N+2 (cycle 1 → v3, cycle 2 → v4, cycle 3 → v5), saved in `/home/claude/vN/`.

## Each cycle

1. **Review (3 agents in parallel).** Each reviews BOTH plans through one lens:
   - **Teacher:** order of learning, prerequisites, levels, common mistakes, explanations, word problems, motivation, whether drills actually build skill.
   - **Website designer:** phone user experience (UX), flows from menu to drill to feedback, input methods, dark mode, accessibility, skill map, figures on small screens.
   - **Programmer:** generator contract, architecture, testing, feasibility, environment limits, consistency between the two plans.
   Output: `/home/claude/cycles/cN/<lens> Review.md`, findings table (ID, Severity, Plan, Section, Issue, Fix), max ~25 findings, highest value first.
2. **Rewrite topic map (1 agent).** Applies findings that belong to the topic map. Writes the new version plus a change log.
3. **Rewrite build plan (1 agent, after step 2).** Applies findings that belong to the build plan, reading the new topic map so the two stay consistent.
4. **Decisions log.** Rewriters add every accepted or declined decision to `/home/claude/cycles/DECISIONS.md`. Reviewers read it so settled questions aren't reopened without a new reason.

## Guard rails
- No growth for its own sake: each rewrite should cut redundancy; the build plan must not grow more than 10% per cycle.
- Declined findings are logged with a reason, not silently dropped.
- Reviewers in cycles 2–3 also check that the previous cycle's fixes were done correctly.

## Cost
5 agent runs per cycle, 15 in total.

## Output
After cycle 3: `/home/claude/cycles/Improvements Summary.md`, listing what improved by lens and by cycle.
