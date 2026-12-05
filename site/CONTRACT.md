# Site Contract (MVP, v1)

The one document every builder follows. The orchestrator owns this file, `src/core/**`, `src/gen/index.js` and `tools/stress.mjs`; nobody else edits them. If you need a change here, write it under "Requests" in your report instead.

Product: the lean MVP in `../plan/MVP Plan.md` (read sections 2–4). Content source of truth: `../plan/Stage 1 Topic Map v5.md` (v5.1) and `data/skills.json` (generated from it). Marking rulings: Topic Map §5. Mistake fingerprints, two-tier messages, teaching JSON, graph-input answers, story templates, accessibility extras and review bundles are **out of scope** for the MVP.

## 1. Ground rules

- Plain ES modules, no build step, no framework. Relative imports only (`./`, `../`), so the site runs from any static host (Claude artifact now, Netlify later). Node 22 runs the same files for tests.
- No network at run time. Libraries live in `vendor/` (already there: `vendor/fraction.js`, `vendor/katex/`). The site imports `vendor/katex/katex.min.js`, an `esbuild --minify` copy of `katex.js` (same output; round 3, R3-7).
- **Exact arithmetic** in all generation logic: `src/core/num.js` (fraction.js) or integers. Floats only for display or measured values that the spec says are rounded.
- **Determinism:** a problem is fully fixed by `(sub-skill id, version, level, seed)`. `draw` uses only the `rng` it is given; `build` is a pure function of `(level, inputs)`.
- Page style (user's rules): dark only, `#121212` background set explicitly on html and body, text `#FFFFFF` at full opacity, root font 20px, nothing `position: sticky/fixed` at the top (the bottom keypad is the only fixed element), jump links on long pages, 48px keys/targets. One exception (round 3, R3-3): on screens under 480 CSS px tall that are not in the landscape layout (in practice, browser zoom), keypad keys shrink with the height down to 36 px so the keypad stays near half the screen.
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
| fraction | `"7/12"`, `"-7/12"`, `"3"` | spec `simplest: true` → form check. A minus on the bottom (`3/-4`, `(3)/(-4)`) is `right-value` ("Put the minus sign at the front."), also under `any` (Topic Map §5: −3/4 or (−3)/4; algebra release) |
| mixed-number | `"2 3/4"`, `"-2 3/4"`, `"3/4"`, `"3"` | |
| choice | `"<"`; multi-select: array of option strings in option order | params `{options: ["<","=",">"]}` if not in spec |
| list | `["1/2","2/3"]` | spec says ordered/unordered and item type; `count: "shown"` lists pass params `{n: value.length}` (the input shows n boxes; with no n it shows "+ add another"); money items: params `{items: {type: 'decimal', exact: true, money: true}}` |
| expression | math.js syntax `"x^2 + 3*x"` | spec `form`: factored / expanded / simplified / any-equivalent |
| angle | `"35.5"` | degrees unless spec says radians; params `{dp}` |
| complex | `"3+4j"` or `{"mod":"5","arg":"53.1"}` | |
| interval | `"(2, inf)"`, `"[-1, 3)"` | exact endpoints (integers, fractions, terminating decimals) are compared **exactly**, like template boxes; params `{dp}` / `{sf}` only when the question states a rounding; the 3-sf default is only for endpoints that are not exact (surds) (algebra release) |
| point / vector | `["3","-1"]` | |
| template | `{"boxes": ["15","12"]}` | params `{pattern: "2 _/12"}`. Numeric boxes are compared **exactly** for exact numbers; a box holding a rounded value needs params `{sf}` or `{dp}` (no 3-sf default for exact numbers). Kinds: **digits** (one encoding for generator, input and checker, `core/spec.js digitsPattern`): `{boxes: [one digit each]}`, hex upper case, params `{pattern: "digits(N)" or "digits(fit)", base}` (skills.json's `{form:'digits', size}` means the same); the input shows ONE wide box and splits the typed digits one per box; the checker compares the digit strings, leading zeros aside, whatever the box count; when the question states the number of digits, params `{width: N}` makes the leading zeros required (fewer or more digits → `right-value`, "Write all N digits"); **prefix** `{boxes: ["4.7", "m"]}` (micro = µ U+00B5); **standard form** `{boxes: [a, n]}`; recurring decimal `{boxes: [whole, nonrep, rep]}` (nonrep may be `""`: the input lets the middle box stay empty and sends `""`). **Algebra boxes in a boxes template** (algebra release): params `{alg: true}` gives every box the algebra keypad (e.g. `"quotient _, remainder _"` with a polynomial in each box); boxes holding letters are compared by value. **Factorise templates** (`kind: expr`): a bracket that is a factor must not keep a common factor (a number or a letter in every term) or a non-whole coefficient when the expected bracket has none → `right-value` |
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
Renders the answer boxes for the spec and the bottom keypad (fixed bottom, 48px keys, no system keyboard: `inputmode="none"` / readonly boxes). Short screens (round 3, R3-3; `KP_SIDE`, `KP_SHORT` exported): landscape with height ≤ 560 px and width ≥ 480 px puts the keypad in the right half (`min(50vw, 440px)`, still fixed at the bottom) and the page column to its left while answering (`body.answering main`); height < 480 px otherwise gives a compact keypad (class `mi-compact`, keys 36–48 px; number and fraction pads fold the strip keys and a tall Check into a 5th column). The keypad lays itself out again on resize. `getValue()` returns the `value` shape of §3.1 (strings), or `null` while incomplete. The caller passes a fully resolved spec (nested `typeByLevel` resolved) with `spec.level` set. Extra shapes (agreed with the input module): template with a pattern array → `{form, boxes}`; matrix → `boxes` flat, row by row (needs `params.rows/cols`); worded answer → the string itself; interval union → `" U "`; parts keys `a`, `b`, `c`. Keys `log` → `log10()`, `ln` → `ln()` (the checker reads learner input with `log` = base 10 and `ln` = natural log; generator values keep math.js syntax, where `log` = ln). Reference layout: the mock-up in `/home/claude/scratch-design/mock.html` and Build Plan v5 §9 (simplify to the MVP: no graph input).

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
saveState(state) → bool / loadState() / exportState(state) → string / importState(string, repairs?)  // localStorage with try/catch; export is gzip-free JSON text
loadStateInfo() → {state, status: 'none'|'ok'|'repaired'|'unreadable', repairs, error?}   // round 3: what was on the device
migrate(raw, repairs?)                                  // round 3: repairs damaged parts; pushes a note per repair into repairs
```
`migrate` (round 3, R3-4) rebuilds each sub-skill record as `{mastered: 0..4, placed: 0..4, hist: {"1".."4": boolean[]}, review: valid or null}`, drops pending items without a sub-skill id and a level 1–4, clamps `weeklyTarget` to 1–40, and resets malformed `coast`, `session`, `stats` and `log` entries. Unknown sub-skill ids are kept (dropped only at use). A valid state passes through unchanged. An unreadable stored copy (not JSON, newer version) is kept under `BACKUP_KEY` before the app starts fresh.
`serveItem(state, catalog, item, {exclude})`: a finished frontier slot goes to the first frontier sub-skill not in `exclude` (the session's working set). Stretch items that preview the next sub-skill carry `preview: true`. The app's Train session is always exactly 20 problems: rescue, detour and jump-test problems take slots from the 20; the session (items, position, stats, current problem) is saved in localStorage and dropped after 24 h. Rules: MVP Plan §2 and §3 (5 of last 6 → level up; coasting detector 10 in a row or ≥ 90% of last 20 → 3-problem jump test; 2–3 stretch per session; stuck rescue after 2 wrong, capped at 3 failed rescue problems (then move on, sub-skill due for review tomorrow, event `rescue-ended`); spaced review at 1, 3, 7, 21 days; session mix 60/25/15; weekly target default 8; free practice never counts as progress). Defaults live in one exported `RULES` object.

## 7. Figure API (`src/figure/index.js`)

```js
renderFigure(spec) → SVG string (dark-mode colours, labels ≥ 16px, has <title> and <desc>)
```
Spec types (MVP): `numberLine`, `angleAtPoint`, `parallelLines`, `triangle` (sides/angles labelled, roughly to scale), `rightTriangle`, `polygon`, `circle` (radius, chord, arc, sector, tangent), `compositeShape`, `solid3d` (prism, cylinder, cone, pyramid, sphere), `grid` (coordinate plane with points/lines/curves), `barChart`, `histogram`, `boxPlot`, `scatter`, `unitCircle`, `vectorDiagram`, `phasorDiagram`, `sineWave`. Each with a documented spec shape in `src/figure/README.md`. Impossible inputs throw a clear error. Figures need a container at least 340px wide so labels stay at 16px or more; labels carry a thin `#121212` outline, so place figures on the page background.

## 8. UI (app agent)

Screens: Home (Train, Free practice, Fluency sprint, Full problems, Topics, Settings, weekly target, frontier), Session (one problem at a time, keypad at bottom, feedback card, worked solution on reveal, stuck rescue, stretch label), Topics list (status per sub-skill: levels gained), Settings (weekly target, export/import progress). First visit: Home leads with a placement walk (`#placement`) that offers each built topic's test-out in study order. Hash routes `#home`, `#train`, `#placement`, `#practice`, `#sprint`, `#full`, `#topics`, `#settings` (`#settings?go=export` scrolls to Export).

Round 3 additions:
- **Leaving a session** (R3-1): "End session" (Train), "Stop the test" (test-out) and "Leave this problem" (full problems) sit in a collapsible "Session options" menu at the end of the page and need a second tap on an inline "Yes, …" button (`dom.js sessionMenu`). No `confirm()`.
- **Double-tap guard** (R3-1, `dom.js armTapGuard`): armed whenever a tap changes the screen (feedback card, Try again, new problem, route change). For 400 ms, a tap within 32 px of the tap that caused the change is ignored when it is a touch or pen tap, or the second click of a mouse double-click. A feedback card's Next acts only for the problem it was built for.
- **Storage** (R3-2): start-up probes localStorage; `persist()` returns `saveState`'s result. Once a save fails in a visit, `ctx.saveFailed` stays true and the page says "Progress isn’t being saved on this device. Use Settings → Export to keep a copy." on Home, in the session header (short form), in Settings and at the end of a session or test-out, which also offers "Copy export". The placement flag is kept in memory too. Notices are in the page flow, never pinned.
- **Saved data notices** (R3-4, R3-5): repaired or unreadable progress and a dropped Train session give a one-off notice on Home ("OK" dismisses it). The saved Train session carries `fmt: 2` and is checked for shape (`ctx.validTrainSession`); a restored session that still fails is dropped and a new one starts.
- **Start-up** (R3-7, R3-8): `index.html` loads the classic script `src/boot.js` before `main.js`. It shows a progress bar that `main.js` drives (`window.__mp.progress`), "Still loading" after 8 s, a "Try again" button after 25 s, and, if a module script can't be fetched (e.g. a sandboxed iframe without same-origin on a host without CORS), "This page couldn’t start here" with "Try again" and "Open it in its own tab".
- **Offline** (R3-6): a topic whose code can't be fetched because of the connection says so ("You’re offline, and A7 … hasn’t been downloaded to this device yet"), isn't marked broken, and Train serves planned items from loaded topics first.
- **Test-out** (R3-10): Back/Forward or leaving and coming back resumes the same test-out (in memory, not across a reload). KaTeX from `vendor/katex/`. The UI only calls the APIs in §4–7 and `src/gen/index.js`; until a module exists, code against the documented API.

## 9. Tests

- Generators: `node tools/stress.mjs <Topic> --seeds=1000` must print `ALL CONTRACT CHECKS PASS`. It writes `out/<Topic>.jsonl`.
- Oracle: `python3 oracle/run.py <Topic>` reads `out/<Topic>.jsonl`, recomputes every answer from `inputs` with SymPy, prints disagreements; must be 0.
- Each module: `node --test tests/<area>/*.test.mjs` with node's built-in test runner.

## 10. Report back

End with: files written, test commands and results, open issues, and any **Requests** for changes to this contract.
