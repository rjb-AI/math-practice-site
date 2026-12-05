# Site Contract (MVP, v1)

The one document every builder follows. The orchestrator owns this file, `src/core/**`, `src/gen/index.js` and `tools/stress.mjs`; nobody else edits them. If you need a change here, write it under "Requests" in your report instead.

Product: the lean MVP in `../plan/MVP Plan.md` (read sections 2–4). Content source of truth: `../plan/Stage 1 Topic Map v5.md` (v5.1) and `data/skills.json` (generated from it). Marking rulings: Topic Map §5. Mistake fingerprints, two-tier messages, teaching JSON, graph-input answers, story templates, accessibility extras and review bundles are **out of scope** for the MVP.

## 1. Ground rules

- Plain ES modules, no build step, no framework. Relative imports only (`./`, `../`), so the site runs from any static host (Claude artifact now, Netlify later). Node 22 runs the same files for tests.
- No network at run time. Libraries live in `vendor/` (already there: `vendor/fraction.js`, `vendor/katex/`).
- **Exact arithmetic** in all generation logic: `src/core/num.js` (fraction.js) or integers. Floats only for display or measured values that the spec says are rounded.
- **Determinism:** a problem is fully fixed by `(sub-skill id, version, level, seed)`. `draw` uses only the `rng` it is given; `build` is a pure function of `(level, inputs)`.
- Page style (user's rules): dark only, `#121212` background set explicitly on html and body, text `#FFFFFF` at full opacity, root font 20px, nothing `position: sticky/fixed` at the top (the bottom keypad is the only fixed element), jump links on long pages, 48px keys/targets.
- Never put the user's name in anything public-facing.

## 2. Folder ownership (write only inside yours)

| Owner | Files |
|---|---|
| Orchestrator | `CONTRACT.md`, `src/core/**`, `src/gen/index.js`, `tools/stress.mjs`, `data/skills.json` |
| Checker agent | `src/check/**`, `vendor/mathjs/**`, `tests/check/**` |
| Input agent | `src/input/**`, `tests/input/**` |
| Engine agent | `src/engine/**`, `tests/engine/**` |
| App agent | `index.html`, `app.css`, `src/main.js`, `src/ui/**`, `tests/ui/**` |
| Figure agent | `src/figure/**`, `tests/figure/**`, `dev/figures.html` |
| Generator agents | `src/gen/<Topic>.js` for their topics, `data/hints/<Topic>.json`, `data/specs/<Topic>.md`, `tests/gen/<Topic>*` |
| Oracle agents | `oracle/<Topic>.py`, `oracle/run.py` (first oracle agent creates it; the second only adds topic files) |

## 3. Generator contract

A topic file `src/gen/A3.js` exports:

```js
export const gens = {
  'A3.add-like': {
    version: 1,
    inputs: '{terms: string[] (fractions "a/b"), ops: ("+"|"-")[]}',   // schema, documented for the oracle
    draw(level, rng) { /* uses rng only; returns plain JSON inputs */ },
    build(level, inputs) { return {
      prompt: 'Work out \\(\\frac{2}{7} + \\frac{3}{7}\\). Give your answer in its simplest form.',
      answer: { value: '5/7', display: '\\frac{5}{7}', params: { /* optional per-problem spec additions */ } },
      solution: ['\\(\\frac{2}{7} + \\frac{3}{7}\\)', 'Add the tops, keep the bottom: \\(\\frac{5}{7}\\)', 'Answer: \\(\\frac{5}{7}\\)'],
      figure: undefined,            // or a figure spec (§7)
    }; },
  },
};
export const fullProblems = { 'A3.fp-add-mixed': { version: 1, inputs: '…', draw, build } };
```

- `prompt` and `solution` lines: plain text with math inside `\( … \)` (KaTeX inline). Unicode minus `−` in plain text; `-` inside LaTeX.
- `solution`: 2–6 lines, worked from the inputs, last line `Answer: …`.
- Levels 1–4 follow the Topic Map level lines/tables for that topic. Level gates (`gate: L4+ needs A7`) mean that level may use the gated skill.
- One-line method hint per sub-skill in `data/hints/<Topic>.json`: `{"A3.add-like": "Keep the bottom; add or subtract the tops; simplify."}` (≤ 90 characters).
- A short spec per topic in `data/specs/<Topic>.md`: for each sub-skill, the level ranges you implemented and the `inputs` schema (the oracle agent reads this and the Topic Map, **never your code**).

**Full problems** `build(level, inputs)` returns `{prompt, steps: [{prompt, subskill, answer}], answer, solution, figure?}`; each step's `answer` has the same shape as above, and `subskill` is the sub-skill ID the step drills. A wrong step routes the learner to that drill.

### 3.1 Answer values (`answer.value`, canonical, ASCII minus)

The checker compares the learner's input to `answer.value` under the resolved spec (`src/core/spec.js`: the sub-skill's `answerSpec` for that level, merged with `answer.params`).

| Type | `value` | Notes / params |
|---|---|---|
| integer | `"12"`, `"-3"` | |
| decimal | `"3.14"` | params `{dp: 2}` or `{sf: 3}` when the problem states rounding, plus `exact`: the unrounded value as a string (`core/num.js exactKey`: decimal text if it terminates, else `"p/q"`); the checker accepts extra digits (trailing zeros included) only when they are within one unit of the last typed digit of `exact`, otherwise `wrong` with the note "Round to … as asked" (`exact: true` stays the older boolean "exact only" flag); the value keeps trailing zeros (`"2.10"`, `"10.0"`); money answers (an amount in £ asked for) add `{money: true}` and the value and display always have 2 dp (`"169.20"`, `"106.00"`; `core/num.js moneyAnswer`). Estimates in £ are rounding answers, not money |
| fraction | `"7/12"`, `"-7/12"`, `"3"` | spec `simplest: true` → form check |
| mixed-number | `"2 3/4"`, `"-2 3/4"`, `"3/4"`, `"3"` | |
| choice | `"<"`; multi-select: array of option strings in option order | params `{options: ["<","=",">"]}` if not in spec |
| list | `["1/2","2/3"]` | spec says ordered/unordered and item type; `count: "shown"` lists pass params `{n: value.length}` (the input shows n boxes; with no n it shows "+ add another"); money items: params `{items: {type: 'decimal', exact: true, money: true}}` |
| expression | math.js syntax `"x^2 + 3*x"` | spec `form`: factored / expanded / simplified / any-equivalent |
| angle | `"35.5"` | degrees unless spec says radians; params `{dp}` |
| complex | `"3+4j"` or `{"mod":"5","arg":"53.1"}` | |
| interval | `"(2, inf)"`, `"[-1, 3)"` | |
| point / vector | `["3","-1"]` | |
| template | `{"boxes": ["15","12"]}` | params `{pattern: "2 _/12"}`. Numeric boxes are compared **exactly** for exact numbers; a box holding a rounded value needs params `{sf}` or `{dp}` (no 3-sf default for exact numbers). Kinds: **digits** (one encoding for generator, input and checker, `core/spec.js digitsPattern`): `{boxes: [one digit each]}`, hex upper case, params `{pattern: "digits(N)" or "digits(fit)", base}` (skills.json's `{form:'digits', size}` means the same); the input shows ONE wide box and splits the typed digits one per box; the checker compares the digit strings, leading zeros aside, whatever the box count; when the question states the number of digits, params `{width: N}` makes the leading zeros required (fewer or more digits → `right-value`, "Write all N digits"); **prefix** `{boxes: ["4.7", "m"]}` (micro = µ U+00B5); **standard form** `{boxes: [a, n]}`; recurring decimal `{boxes: [whole, nonrep, rep]}` (nonrep may be `""`: the input lets the middle box stay empty and sends `""`) |
| parts | `{"a": <value>, "b": <value>}` | spec gives each part's type |

`answer.display` is the LaTeX shown when revealing the answer.

**Spec resolution** (`specFor`): the sub-skill's spec for the level, merged with `answer.params`, plus `level`. If `params` contains `type`, it is the complete spec instead (full-problem steps with their own answer cell).

## 4. Checker API (`src/check/index.js`)

```js
check(spec, expectedValue, input) → Promise<{ verdict, note?, unreadable?, parts? }>   // await it (math.js loads lazily)
prepare(spec) → Promise; checkSync(spec, expectedValue, input) → result                 // sync path after prepare
```
`unreadable: true` → show the note, don't count the answer. `parts` gives a verdict per part. Specs from `specFor` carry `level` and `subskill` (switches on the "rounding/range is the skill" rulings). Expression input: `log` = base 10.
`input` has the same shape as `value` (strings), produced by the input module. `right-value` = equal value, wrong form (e.g. not simplified); `note` is one short plain sentence ("Right value. Now simplify it."). Rulings from Topic Map §5 (extra decimal places, trailing zeros, angle ranges, etc.). Expression answers use a trimmed math.js build loaded lazily from `vendor/mathjs/` (only when an expression spec appears).

## 5. Input API (`src/input/index.js`)

```js
mountInput(container, spec, { onChange(value), onSubmit(value) }) → { getValue(), setValue(v), clear(), focus(), destroy() }
```
Renders the answer boxes for the spec and the bottom keypad (fixed bottom, 48px keys, no system keyboard: `inputmode="none"` / readonly boxes). `getValue()` returns the `value` shape of §3.1 (strings), or `null` while incomplete. The caller passes a fully resolved spec (nested `typeByLevel` resolved) with `spec.level` set. Extra shapes (agreed with the input module): template with a pattern array → `{form, boxes}`; matrix → `boxes` flat, row by row (needs `params.rows/cols`); worded answer → the string itself; interval union → `" U "`; parts keys `a`, `b`, `c`. Keys `log` → `log10()`, `ln` → `ln()` (the checker reads learner input with `log` = base 10 and `ln` = natural log; generator values keep math.js syntax, where `log` = ln). Reference layout: the mock-up in `/home/claude/scratch-design/mock.html` and Build Plan v5 §9 (simplify to the MVP: no graph input).

## 6. Engine API (`src/engine/index.js`, pure functions, no DOM)

```js
createState() → state                                   // plain JSON, versioned {v: 1, ...}
catalogFrom(skills, builtTopics) → catalog              // study order, topics, sub-skills, prerequisites, built flags
recordAnswer(state, {subskill, level, correct, mode, kind, at, attempt?, session?}, catalog?) → {state, events}   // events: see src/engine/README.md
serveItem, nextUp, testOutItems, sprintPool, recordSprint, setWeeklyTarget, masteredOf   // used by the UI; see src/engine/README.md; item kind may also be 'sprint'
buildSession(state, catalog, {size = 20, now, rng, mode = 'train'}) → [{subskill, level, kind}]  // kind: frontier | review | stretch | jump-test | rescue
frontier(state, catalog) → [{subskill, level}]
weekly(state, now) → {target, gained}
testOut(state, catalog, topic, results) → {state, passed}
saveState(state) / loadState() / exportState(state) → string / importState(string)  // localStorage with try/catch; export is gzip-free JSON text
```
`serveItem(state, catalog, item, {exclude})`: a finished frontier slot goes to the first frontier sub-skill not in `exclude` (the session's working set). Stretch items that preview the next sub-skill carry `preview: true`. The app's Train session is always exactly 20 problems: rescue, detour and jump-test problems take slots from the 20; the session (items, position, stats, current problem) is saved in localStorage and dropped after 24 h. Rules: MVP Plan §2 and §3 (5 of last 6 → level up; coasting detector 10 in a row or ≥ 90% of last 20 → 3-problem jump test; 2–3 stretch per session; stuck rescue after 2 wrong, capped at 3 failed rescue problems (then move on, sub-skill due for review tomorrow, event `rescue-ended`); spaced review at 1, 3, 7, 21 days; session mix 60/25/15; weekly target default 8; free practice never counts as progress). Defaults live in one exported `RULES` object.

## 7. Figure API (`src/figure/index.js`)

```js
renderFigure(spec) → SVG string (dark-mode colours, labels ≥ 16px, has <title> and <desc>)
```
Spec types (MVP): `numberLine`, `angleAtPoint`, `parallelLines`, `triangle` (sides/angles labelled, roughly to scale), `rightTriangle`, `polygon`, `circle` (radius, chord, arc, sector, tangent), `compositeShape`, `solid3d` (prism, cylinder, cone, pyramid, sphere), `grid` (coordinate plane with points/lines/curves), `barChart`, `histogram`, `boxPlot`, `scatter`, `unitCircle`, `vectorDiagram`, `phasorDiagram`, `sineWave`. Each with a documented spec shape in `src/figure/README.md`. Impossible inputs throw a clear error. Figures need a container at least 340px wide so labels stay at 16px or more; labels carry a thin `#121212` outline, so place figures on the page background.

## 8. UI (app agent)

Screens: Home (Train, Free practice, Fluency sprint, Full problems, Topics, Settings, weekly target, frontier), Session (one problem at a time, keypad at bottom, feedback card, worked solution on reveal, stuck rescue, stretch label), Topics list (status per sub-skill: levels gained), Settings (weekly target, export/import progress). First visit: Home leads with a placement walk (`#placement`) that offers each built topic's test-out in study order. Hash routes `#home`, `#train`, `#placement`, `#practice`, `#sprint`, `#full`, `#topics`, `#settings`. KaTeX from `vendor/katex/`. The UI only calls the APIs in §4–7 and `src/gen/index.js`; until a module exists, code against the documented API.

## 9. Tests

- Generators: `node tools/stress.mjs <Topic> --seeds=1000` must print `ALL CONTRACT CHECKS PASS`. It writes `out/<Topic>.jsonl`.
- Oracle: `python3 oracle/run.py <Topic>` reads `out/<Topic>.jsonl`, recomputes every answer from `inputs` with SymPy, prints disagreements; must be 0.
- Each module: `node --test tests/<area>/*.test.mjs` with node's built-in test runner.

## 10. Report back

End with: files written, test commands and results, open issues, and any **Requests** for changes to this contract.
