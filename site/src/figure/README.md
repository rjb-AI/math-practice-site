# Figures (`src/figure/`)

```js
import { renderFigure } from './src/figure/index.js';
const svg = renderFigure({ type: 'triangle', a: 7, b: 8, c: 9, labels: { a: '7 cm', A: 'x' } }); // → SVG string
```

- Read-only figures (MVP). Every SVG is `viewBox="0 y0 340 h"` with `width="100%"`: show it in a container **at least 340 px wide** and every label is ≥ 16 px. Height follows the content.
- Transparent background. Lines and text use only `#FFFFFF`, `#5AB0FF`, `#FFE066`, `#FFB347` (all ≥ 7:1 on `#121212`). Text has a thin `#121212` halo so it stays readable where it crosses a grid line. Grid lines are white at 16% opacity, and shading is a light fill; neither carries meaning on its own.
- Every SVG has `<title>` and `<desc>` (linked with `aria-labelledby`). Both are built from the spec. Override them with `title` / `desc`.
- Figures are drawn from the real numbers, then labelled with the text you give, so **labels are strings** (`'7 cm'`, `'x'`, `'3x + 10'`). A number is formatted for you (up to 3 dp, Unicode minus). `name_R` shows `R` as a subscript.
- Label placement tries spots around each anchor and avoids other labels, dots and drawn lines. Tick numbers that would clash are dropped.
- Impossible input throws a `FigureError` whose message starts `renderFigure(<type>): …` (triangle inequality, angles that don't add up, self-crossing polygons, points off the grid, and similar). Generators should catch it and redraw.
- `notToScale: true` (geometry types) prints "Not drawn to scale" under the figure.
- Common fields on every type: `type`, optional `title`, `desc`.
- Examples of every type: `src/figure/examples.js`. Gallery: `dev/figures.html`.

Angles are in degrees, measured anticlockwise from "east" (maths convention), unless stated.

---

## numberLine
| field | meaning |
|---|---|
| `min`, `max`, `step` (1) | range and tick spacing; at most 40 steps |
| `labelEvery` | label every n-th tick (auto) |
| `points` | `[{value, label?, open?, color?}]` dots on the line |
| `intervals` | `[{from?, to?, fromOpen?, toOpen?, color?}]` shaded above the line. Leave out `from`/`to` for an arrow to the end (∞) |

```js
{ type: 'numberLine', min: -5, max: 5, intervals: [{ from: -2, to: 3, fromOpen: true }] }
```

## angleAtPoint
| field | meaning |
|---|---|
| `mode` | `'point'` (angles add to 360), `'line'` (rays on a straight line, add to 180), `'cross'` (two crossing lines), `'single'` |
| `angles` | point/line: `[{size, label?}]` in order anticlockwise; label defaults to `'<size>°'` |
| `angle`, `labels` | cross: the angle between the lines; `labels` = 4 strings (or null) for the angles starting at that angle, going anticlockwise |
| `angle`, `label` | single: one angle 0–360 (reflex allowed) |
| `start`, `rotate` | turn the whole figure |

```js
{ type: 'angleAtPoint', mode: 'point', angles: [{ size: 130 }, { size: 95 }, { size: 135, label: 'x' }] }
```

## parallelLines
Two parallel lines (arrow marks) and a transversal.

| field | meaning |
|---|---|
| `angle` | angle between the parallel lines (pointing right) and the transversal (pointing up), 0–180 |
| `marks` | `[{line: 1 (upper) or 2, pos: 'ur'/'ul'/'ll'/'lr', label?, value?}]`. If `value` is given it must equal the true angle at that spot, or it throws |
| `tilt` | rotate the figure (degrees) |
| `lineNames` | optional names at the right end of the lines |

```js
{ type: 'parallelLines', angle: 62, marks: [{ line: 1, pos: 'ur', label: '62°' }, { line: 2, pos: 'ur', label: 'x' }] }
```

## triangle
Side `a` is opposite corner `A`, etc. Give any set that fixes a triangle: SSS, SAS, ASA/AAS, or SSA (`ambiguous: 'second'` picks the obtuse case). Extra values are checked for consistency.

| field | meaning |
|---|---|
| `a`, `b`, `c`, `A`, `B`, `C` | true sizes (numbers) |
| `labels` | `{a, b, c, A, B, C}` text to show. Angles get an arc; a 90° angle gets a box |
| `names` | corner names, default `['A','B','C']` |
| `ticks` | `{a: 1, b: 1}` equal-side marks; `doubleArcs: {B: true}` |
| `rotate` | turn the figure |

```js
{ type: 'triangle', A: 40, B: 75, c: 10, labels: { A: '40°', B: '75°', C: 'y' } }
```

## rightTriangle
Right angle at the bottom-left corner (bottom-right with `flip: true`).

| field | meaning |
|---|---|
| `base`, `height`, `hyp` | any two (or all three, checked) |
| `labels` | `{base, height, hyp, angle, otherAngle}` |
| `angleAt` | `'base'` (default, the far end of the base) or `'top'` |
| `names` | `[rightAngleCorner, baseEnd, topEnd]` |
| `flip`, `rotate` | orientation |

```js
{ type: 'rightTriangle', base: 8, height: 6, labels: { base: '8 cm', height: '6 cm', hyp: 'x' } }
```

## polygon
| field | meaning |
|---|---|
| `points` | `[[x, y], …]` corners in order (any direction), or `regular: n` (3–20) with `rotate` |
| `sideLabels[i]` | label for side i → i+1 |
| `angleLabels[i]` | interior angle label at corner i (reflex allowed) |
| `angles` | optional true interior angles to check: must add to (n−2)×180 and be within 10° of the drawing |
| `exterior` | `[{at: i, label}]` extends the side before corner i (dashed) and marks the exterior angle |
| `names`, `ticks` | corner names; equal-side marks per side |

```js
{ type: 'polygon', regular: 5, exterior: [{ at: 1, label: 'e' }], angleLabels: [null, 'i'] }
```

## circle
Centre `O` at (0, 0). A *point reference* is an angle on the circle (number), `'O'`, `[x, y]`, or a name from `points`.

| field | meaning |
|---|---|
| `radius` | true radius |
| `points` | `{A: 200, B: 340, P: [7, 0]}` named points (dots + names) |
| `centreLabel` | default `'O'`; `null` hides |
| `parts` | list, each `{kind, …}`: |
| | `radius {to or angle, label}` · `diameter {angle, label}` · `chord {from, to, label}` · `segment {from, to, label, dashed}` |
| | `arc {from, to, label}` (angles, anticlockwise) · `sector {from, to, label, angleLabel}` |
| | `tangent {at, length (× radius, 1.3), oneSided, label}` (radius dashed, right-angle box) |
| | `tangentsFrom {angle, distance (> radius), pointLabel, label, label2, radii (true), join}` |
| | `angle {at, from, to, label, reflex?}` marks an angle at a point (circle theorems) |

```js
{ type: 'circle', radius: 4, points: { A: 200, B: 340, C: 100 }, parts: [
  { kind: 'segment', from: 'A', to: 'C' }, { kind: 'segment', from: 'B', to: 'C' },
  { kind: 'segment', from: 'A', to: 'O' }, { kind: 'segment', from: 'B', to: 'O' },
  { kind: 'angle', at: 'O', from: 'A', to: 'B', label: '2x' }, { kind: 'angle', at: 'C', from: 'A', to: 'B', label: 'x' } ] }
```

## compositeShape
Parts are joined (`op: 'add'`, default) or cut out (`op: 'cut'`). Only the outer outline and the cut edges are drawn.

| field | meaning |
|---|---|
| `parts` | `rect {x, y, w, h}` · `circle {cx, cy, r}` · `semicircle {cx, cy, r, dir: 'up'/'down'/'left'/'right'}` (flat side through the centre) · `quarter {cx, cy, r, from}` · `sector {cx, cy, r, from, to}` · `triangle`/`polygon {points}` |
| `dims` | `[{from: [x,y], to: [x,y], label, offset (16), inside?, line (true)}]` dimension arrows outside the shape |
| `dividers` | `[[[x,y],[x,y]], …]` dashed split lines |
| `labels` | `[{at: [x, y], text}]` free text |

```js
{ type: 'compositeShape', parts: [{ shape: 'rect', x: 0, y: 0, w: 12, h: 8 }, { shape: 'circle', cx: 6, cy: 4, r: 2.5, op: 'cut' }],
  dims: [{ from: [0, 0], to: [12, 0], label: '12 cm' }, { from: [12, 0], to: [12, 8], label: '8 cm' }] }
```

## solid3d
One fixed oblique view (receding edges up-right at 35°, half length). Hidden edges dashed.

| `solid` | fields | `labels` |
|---|---|---|
| `cuboid` | `width, height, depth` | `width, height, depth, diagonal` (space diagonal, dashed) |
| `prism` | `section: [[x,y],…]` (convex end face), `length` | `sides[i]` (end-face edges), `length`, `altitude` (end-face height, dashed) |
| `pyramid` | `width, depth (= width), height` | `width, depth, height` (vertical, dashed), `slant` (on the right face) |
| `cylinder` | `radius, height` | `radius` or `diameter`, `height` |
| `cone` | `radius, height` | `radius`, `height` (vertical, dashed), `slant` |
| `sphere`, `hemisphere` | `radius` | `radius` |

```js
{ type: 'solid3d', solid: 'cone', radius: 4, height: 9, labels: { radius: '4', height: '9', slant: 'l' } }
```

## grid (coordinate plane)
| field | meaning |
|---|---|
| `xMin, xMax, yMin, yMax` | ranges |
| `xStep, yStep` | grid spacing (1 for small ranges, else auto); `xLabelEvery`, `yLabelEvery` |
| `xTicks`, `yTicks` | override: `[{value, label}]` (e.g. π labels) |
| `xLabel`, `yLabel` | axis names (default `x`, `y`) |
| `style` | `'cartesian'` (axes through 0, arrows) or `'frame'` (axes on the left/bottom) |
| `equal` | equal unit lengths (auto when ranges are similar) |
| `points` | `[{x, y, label?, showCoords?, open?, marker: 'cross'?, color?}]` |
| `segments` | `[{from, to, label?, dashed?, arrow?, color?}]` |
| `lines` | `[{m, c} or {x} (vertical) or {through: [[x1,y1],[x2,y2]]}, label?, dashed?, color?}]` across the grid |
| `curves` | `[{fn: x => …, from?, to?} or {points: [[x,y],…]}, label?, labelAt?, dashed?, color?]` — fn is sampled 480 times; gaps (asymptotes) are split |
| `polygons` | `[{points, label?, names?, dashed?, color?}]` (transformations) |
| `vlines`, `hlines` | `[{x or y, label?, dashed (true)}]` asymptotes |
| `shade` | `[{fn or points, from, to, base (0), label?}]` area under a graph |
| `vectors` | `[{from?, to or comp, label?}]` arrows |

```js
{ type: 'grid', xMin: -6, xMax: 6, yMin: -6, yMax: 6, curves: [{ fn: (x) => 1 / (x - 1) + 2, label: 'y = 1/(x − 1) + 2' }],
  vlines: [{ x: 1, label: 'x = 1' }], hlines: [{ y: 2, label: 'y = 2' }] }
```
Note: `fn` is a function, so a spec with a curve is not plain JSON. Use `points` when it must be stored.

## barChart
| field | meaning |
|---|---|
| `categories` | names along the bottom (two staggered rows if they don't fit) |
| `values` or `series: [{name, values}]` | non-negative numbers; series get colour **and** pattern (solid, hatched, dotted) and a legend |
| `yMax`, `yStep`, `yLabel`, `xLabel`, `showValues` | axis options |

```js
{ type: 'barChart', categories: ['Mon', 'Tue', 'Wed'], values: [12, 18, 9], yLabel: 'Faults logged' }
```

## histogram
| field | meaning |
|---|---|
| `bins` | `[{from, to, freq}]`, touching, ascending |
| `density` | default true: bar height = freq ÷ width (frequency density); `false` = plain frequency |
| `xLabel`, `yLabel`, `yMax`, `yStep` | axis options |

```js
{ type: 'histogram', bins: [{ from: 0, to: 10, freq: 8 }, { from: 10, to: 15, freq: 12 }], xLabel: 'Time (min)' }
```

## boxPlot
`{min, q1, median, q3, max, outliers?}` or `plots: [{name, min, …}]` for comparison. Options: `axisMin`, `axisMax`, `step`, `xLabel`, `showValues`.

```js
{ type: 'boxPlot', plots: [{ name: 'Boys', min: 3, q1: 7, median: 10, q3: 14, max: 19 }, { name: 'Girls', min: 5, q1: 9, median: 11, q3: 13, max: 17 }] }
```

## scatter
`points: [[x, y], …]`, `bestFit: true` (least squares) or `{m, c, label?}`, `fitLabel`, `xLabel`, `yLabel`, ranges/steps (auto).

```js
{ type: 'scatter', points: [[2, 30], [3, 35], [4, 42]], bestFit: true, xLabel: 'Hours revised', yLabel: 'Mark' }
```

## unitCircle
| field | meaning |
|---|---|
| `angle` | degrees (−720…720), or radians with `unit: 'rad'` |
| `angleLabel` | default `'<angle>°'` |
| `reference` | default true: reference angle to the nearest x-axis (orange arc); `referenceLabel` |
| `showCoords` / `pointLabel` | label the point (e.g. `'(−√3/2, 1/2)'`) |
| `quadrants` | show I–IV |

```js
{ type: 'unitCircle', angle: 150, pointLabel: '(−√3/2, 1/2)' }
```

## vectorDiagram
On a square grid sized to fit. Vectors chain tip to tail from `start` ([0,0]) unless `chain: false`.

`vectors: [{comp: [dx, dy], label?, color?, from?}]`, `resultant: {label}` (dashed orange, first tail to last head), `components: true` (dashed across/up parts with values).

```js
{ type: 'vectorDiagram', vectors: [{ comp: [3, 1], label: 'a' }, { comp: [1, 3], label: 'b' }], resultant: { label: 'a + b' } }
```

## phasorDiagram
`phasors: [{mag, angle, label?, angleLabel?, color?}]` from a common origin, with a dashed reference line (`referenceLabel`, default `'ref'`, `null` hides). `showAngles` (true) marks each angle from the reference. `sum: {label}` draws the resultant (white; dashed parallelogram for two phasors).

```js
{ type: 'phasorDiagram', phasors: [{ mag: 8, angle: 0, label: 'V_R' }, { mag: 6, angle: 90, label: 'V_L' }], sum: { label: 'V' } }
```

## sineWave
y = offset + amplitude · sin(2π(t − shift)/period + phase), or cos with `kind: 'cos'`.

| field | meaning |
|---|---|
| `waves` | `[{amplitude, period or frequency, phase (deg), shift, offset, kind, label, color}]` — each wave gets its own colour **and** dash |
| `xUnit` | `'time'` (default), `'deg'` (period defaults to 360, ticks every 90°), `'rad'` (period 2π, ticks in π/2) |
| `tMin`, `tMax` / `cycles` (2) | horizontal range; at most 12 cycles |
| `xTicks`, `yTicks`, `xLabel`, `yLabel`, `yMax`, `plotHeight` | axis options; y ticks default to ±each amplitude |

```js
{ type: 'sineWave', waves: [{ amplitude: 10, period: 20, label: 'v' }, { amplitude: 6, period: 20, phase: -60, label: 'i' }], xLabel: 't (ms)' }
```

---

## Tests
- `node --test tests/figure/*.test.mjs` — valid SVG, title/desc, labels ≥ 16 px and inside the viewBox, no label overlaps (estimated boxes), palette contrast, determinism, 49 impossible specs throw, seeded fuzz of 600 random triangles, right triangles, parallel-line and angle figures.
- `node tests/figure/screenshot.mjs` — renders `dev/figures.html` in Chrome at 390 px, measures the real text boxes (inside, ≥ 15 px, no overlaps) and saves one PNG per figure in `tests/figure/shots/`.
