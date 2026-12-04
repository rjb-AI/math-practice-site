// Graphs and charts: grid, barChart, histogram, boxPlot, scatter, unitCircle, vectorDiagram, phasorDiagram, sineWave.
import { Fig, FigureError, C, W, FONT, SERIES, DASHES, fmt, textWidth, textHeight, add, sub, mul, norm, mid, dist, DIRS8, markAngle, dirOf, rad, r2, fitTransform, arcPts } from './core.js';

const fin = (T, v, name) => { if (typeof v !== 'number' || !Number.isFinite(v)) throw new FigureError(T, `${name} must be a finite number (got ${JSON.stringify(v)})`); return v; };
const posn = (T, v, name) => { fin(T, v, name); if (v <= 0) throw new FigureError(T, `${name} must be greater than 0 (got ${v})`); return v; };
export function niceStep(range, target = 5) {
  const raw = range / target; const p = 10 ** Math.floor(Math.log10(raw)); const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
}
const near = (a, b) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
const L = (v) => (v === undefined || v === null ? '' : typeof v === 'number' ? fmt(v) : String(v));
const GRID = `stroke="${C.white}" stroke-opacity="0.16" stroke-width="1"`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Clip segment p→q to rect; returns [p', q'] or null.
function clipSeg(p, q, r) {
  let t0 = 0, t1 = 1; const dx = q[0] - p[0], dy = q[1] - p[1];
  const P = [-dx, dx, -dy, dy], Q = [p[0] - r.x0, r.x1 - p[0], p[1] - r.y0, r.y1 - p[1]];
  for (let i = 0; i < 4; i++) {
    if (P[i] === 0) { if (Q[i] < 0) return null; continue; }
    const t = Q[i] / P[i]; if (P[i] < 0) { if (t > t1) return null; if (t > t0) t0 = t; } else { if (t < t0) return null; if (t < t1) t1 = t; }
  }
  return [[p[0] + t0 * dx, p[1] + t0 * dy], [p[0] + t1 * dx, p[1] + t1 * dy], t0 > 0, t1 < 1];
}

// ---------- axes ----------
// o: xMin,xMax,yMin,yMax,xStep,yStep,xLabelEvery,yLabelEvery,xTicks,yTicks,xLabel,yLabel,style('cartesian'|'frame'),equal,plotHeight,grid,noYAxis
export function makeAxes(fig, T, o) {
  const { xMin, xMax, yMin, yMax } = o;
  ['xMin', 'xMax', 'yMin', 'yMax'].forEach((k) => fin(T, o[k], k));
  if (!(xMax > xMin)) throw new FigureError(T, `xMax (${xMax}) must be greater than xMin (${xMin})`);
  if (!o.noYAxis && !(yMax > yMin)) throw new FigureError(T, `yMax (${yMax}) must be greater than yMin (${yMin})`);
  const xStep = o.xStep ? posn(T, o.xStep, 'xStep') : niceStep(xMax - xMin, 8);
  const yStep = o.yStep ? posn(T, o.yStep, 'yStep') : niceStep(yMax - yMin, 6);
  if ((xMax - xMin) / xStep > 80 || (!o.noYAxis && (yMax - yMin) / yStep > 80)) throw new FigureError(T, 'too many grid lines; use a bigger step');
  const ticksOf = (lo, hi, st) => { const out = []; for (let k = Math.ceil(lo / st - 1e-9); k * st <= hi + 1e-9 * st; k++) out.push(+(k * st).toPrecision(12)); return out; };
  const xT = o.xTicks ? o.xTicks.map((t) => (typeof t === 'number' ? { value: t, label: fmt(t) } : t)) : ticksOf(xMin, xMax, xStep).map((v) => ({ value: v, label: fmt(v) }));
  const yT = o.noYAxis ? [] : o.yTicks ? o.yTicks.map((t) => (typeof t === 'number' ? { value: t, label: fmt(t) } : t)) : ticksOf(yMin, yMax, yStep).map((v) => ({ value: v, label: fmt(v) }));
  const frame = o.style === 'frame';
  const yAxisAtLeft = frame || !(xMin < 0 && xMax > 0);
  const maxYW = Math.max(0, ...yT.map((t) => textWidth(t.label)));
  const left = o.noYAxis ? (o.left ?? 16) : yAxisAtLeft ? maxYW + 18 : 16;
  const xl = o.xLabel ? textWidth(o.xLabel) : 0;
  const right = W - (o.right ?? (frame ? Math.max(18, textWidth(xT.at(-1)?.label || '') / 2 + 6) : xl ? Math.max(20, xl + 16) : 18));
  const top = o.top ?? (o.yLabel ? 40 : 22);
  const sx = (right - left) / (xMax - xMin);
  let sy = o.noYAxis ? 1 : o.equal ? sx : (o.plotHeight ?? 220) / (yMax - yMin);
  if (!o.noYAxis && (yMax - yMin) * sy > (o.maxHeight ?? 380)) sy = (o.maxHeight ?? 380) / (yMax - yMin);
  const X = (v) => left + (v - xMin) * sx, Y = (v) => top + (yMax - v) * sy;
  const bottom = o.noYAxis ? top : Y(yMin);
  const rect = { x0: left, x1: right, y0: top, y1: bottom };
  // grid lines
  if (o.grid !== false) {
    const g = []; for (const v of ticksOf(xMin, xMax, o.gridX ?? xStep)) g.push(`<line x1="${r2(X(v))}" y1="${r2(top)}" x2="${r2(X(v))}" y2="${r2(bottom)}" ${GRID}/>`);
    if (!o.noYAxis) for (const v of ticksOf(yMin, yMax, o.gridY ?? yStep)) g.push(`<line x1="${r2(left)}" y1="${r2(Y(v))}" x2="${r2(right)}" y2="${r2(Y(v))}" ${GRID}/>`);
    fig.raw(g.join(''), top, bottom);
  }
  // axes
  const ax0 = yAxisAtLeft ? xMin : 0; const ay0 = frame || o.noYAxis ? yMin : (yMin < 0 && yMax > 0 ? 0 : yMin > 0 ? yMin : yMax);
  const xAxisY = o.noYAxis ? bottom : Y(ay0), yAxisX = X(ax0);
  if (frame || o.noYAxis) { fig.line([left, xAxisY], [right, xAxisY], { width: 2 }); if (!o.noYAxis) fig.line([yAxisX, top], [yAxisX, bottom], { width: 2 }); }
  else { fig.arrow([left - 8, xAxisY], [right + 12, xAxisY], { width: 2, head: 9 }); fig.arrow([yAxisX, bottom + 8], [yAxisX, top - 12], { width: 2, head: 9 }); }
  // tick marks + numbers (placed first, fixed positions)
  const every = (ts, sp, lw, given) => given ?? Math.max(1, Math.ceil((lw + 10) / sp));
  const xSp = xT.length > 1 ? Math.abs(X(xT[1].value) - X(xT[0].value)) : 999;
  const xe = every(xT, xSp, Math.max(...xT.map((t) => textWidth(t.label))), o.xLabelEvery);
  xT.forEach((t, i) => {
    const x = X(t.value); if (x < left - 0.5 || x > right + 0.5) return;
    fig.line([x, xAxisY - 4], [x, xAxisY + 4], { width: 1.6, obstacle: false });
    if (i % xe !== 0 || t.label === '') return;
    if (!frame && !yAxisAtLeft && near(t.value, 0)) return; // origin handled below
    const below = !(frame || o.noYAxis) && ay0 === yMax ? -1 : 1;
    fig.label(t.label, [x, xAxisY], { cands: [[x, xAxisY + below * 19]], only: true, pri: 0, ignoreLines: true, optional: true });
  });
  if (!o.noYAxis) {
    const ySp = yT.length > 1 ? Math.abs(Y(yT[1].value) - Y(yT[0].value)) : 999;
    const ye = every(yT, ySp, textHeight() - 4, o.yLabelEvery);
    yT.forEach((t, i) => {
      const y = Y(t.value); if (y < top - 0.5 || y > bottom + 0.5) return;
      fig.line([yAxisX - 4, y], [yAxisX + 4, y], { width: 1.6, obstacle: false });
      if (i % ye !== 0 || t.label === '') return;
      if (!frame && !yAxisAtLeft && near(t.value, 0)) return;
      if (!frame && yAxisAtLeft && near(t.value, ay0) && near(xMin, ax0) && !near(t.value, 0) === false) { /* fallthrough */ }
      const w = textWidth(t.label);
      fig.label(t.label, [yAxisX, y], { cands: [[yAxisX - 10 - w / 2, y]], only: true, pri: 0, ignoreLines: true, optional: true });
    });
    if (!frame && !yAxisAtLeft && yMin < 0 && yMax > 0) fig.label('0', [yAxisX, xAxisY], { cands: [[yAxisX - 10, xAxisY + 14]], only: true, pri: 0, ignoreLines: true, optional: true });
    if (o.yLabel) fig.label(o.yLabel, [yAxisX, top], { cands: [[clamp(yAxisX, textWidth(o.yLabel) / 2 + 2, W - textWidth(o.yLabel) / 2 - 2), top - 26]], dirs: [[0, -1], [1, -1]], dist: 14, pri: 1, italic: true });
  }
  if (o.xLabel) {
    if (frame || o.noYAxis) fig.label(o.xLabel, [(left + right) / 2, xAxisY], { cands: [[(left + right) / 2, xAxisY + 40]], dirs: [[0, 1]], dist: 34, pri: 1, italic: true });
    else fig.label(o.xLabel, [right + 12, xAxisY], { cands: [[right + 16 + xl / 2, xAxisY], [right + 4 + xl / 2 - 6, xAxisY - 16], [right - xl / 2, xAxisY - 16], [right - xl / 2, xAxisY + 36]], only: true, pri: 1, italic: true });
  }
  return { X, Y, rect, sx, sy, xAxisY, yAxisX, left, right, top, bottom };
}

// polyline through data points, split at gaps and clipped to the plot rect (screen coords returned as runs)
function curveRuns(A, pts, yRange, jumps = true) {
  const runs = []; let cur = null;
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1];
    if (!p || !q || !Number.isFinite(p[1]) || !Number.isFinite(q[1]) || (jumps && Math.abs(q[1] - p[1]) > 4 * yRange)) { cur = null; continue; }
    const c = clipSeg([A.X(p[0]), A.Y(p[1])], [A.X(q[0]), A.Y(q[1])], A.rect);
    if (!c) { cur = null; continue; }
    if (!cur || c[2]) { cur = [c[0]]; runs.push(cur); }
    cur.push(c[1]); if (c[3]) cur = null;
  }
  return runs.filter((r) => r.length > 1);
}
function sampleFn(T, fn, a, b, n = 480) {
  if (typeof fn !== 'function') throw new FigureError(T, 'curve fn must be a function of x');
  const out = []; for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n; let y; try { y = fn(x); } catch { y = NaN; } out.push([x, y]); }
  return out;
}

// ---------- grid (coordinate plane) ----------
export function drawPlane(fig, T, s, A) {
  const desc = [];
  const yR = s.yMax - s.yMin; const inside = (p, what) => {
    fin(T, p[0], `${what} x`); fin(T, p[1], `${what} y`);
    if (p[0] < s.xMin - 1e-9 || p[0] > s.xMax + 1e-9 || p[1] < s.yMin - 1e-9 || p[1] > s.yMax + 1e-9) throw new FigureError(T, `${what} (${fmt(p[0])}, ${fmt(p[1])}) is outside the grid`);
  };
  const P = (p) => [A.X(p[0]), A.Y(p[1])];
  const labelNear = (text, at, color, dirs, pri = 3) => fig.label(text, at, { dirs: dirs || [[0.7, -0.7], [-0.7, -0.7], [0.7, 0.7], [-0.7, 0.7], ...DIRS8], dist: 5, color, pri });
  (s.shade || []).forEach((sh, i) => {
    const pts = sh.points || sampleFn(T, sh.fn, sh.from, sh.to, 200); const base = sh.base ?? 0;
    const poly = [[pts[0][0], base], ...pts, [pts.at(-1)[0], base]].map((p) => [clamp(A.X(p[0]), A.rect.x0, A.rect.x1), clamp(A.Y(p[1]), A.rect.y0, A.rect.y1)]);
    fig.poly(poly, { closed: true, fill: sh.color || C.blue, fillOpacity: 0.28, noStroke: true, obstacle: false });
    if (sh.label) fig.label(sh.label, [ (poly[0][0] + poly.at(-1)[0]) / 2, (A.Y(base) + A.Y(pts[Math.floor(pts.length / 2)][1])) / 2], { dirs: [[0, 0.001]], dist: 0, pri: 2 });
    desc.push(`Shaded area${sh.label ? ' ' + sh.label : ''} between the graph and ${base === 0 ? 'the x-axis' : 'y = ' + fmt(base)} from x = ${fmt(pts[0][0])} to x = ${fmt(pts.at(-1)[0])}.`);
  });
  (s.vlines || []).forEach((v) => { fin(T, v.x, 'vline x'); fig.line([A.X(v.x), A.rect.y0], [A.X(v.x), A.rect.y1], { width: 2, dash: v.dashed === false ? null : '7 5', color: v.color || C.orange }); if (v.label) labelNear(v.label, [A.X(v.x), A.rect.y0 + 10], v.color || C.orange, [[1, 0], [-1, 0]]); desc.push(`Vertical ${v.dashed === false ? 'line' : 'dashed line (asymptote)'} x = ${fmt(v.x)}.`); });
  (s.hlines || []).forEach((v) => { fin(T, v.y, 'hline y'); fig.line([A.rect.x0, A.Y(v.y)], [A.rect.x1, A.Y(v.y)], { width: 2, dash: v.dashed === false ? null : '7 5', color: v.color || C.orange }); if (v.label) labelNear(v.label, [A.rect.x1 - 20, A.Y(v.y)], v.color || C.orange, [[0, -1], [0, 1]]); desc.push(`Horizontal ${v.dashed === false ? 'line' : 'dashed line (asymptote)'} y = ${fmt(v.y)}.`); });
  const series = [...(s.lines || []).map((l) => ({ ...l, _line: true })), ...(s.curves || [])];
  series.forEach((c, i) => {
    const col = c.color || SERIES[i % SERIES.length]; const dash = c.dashed ? '8 5' : c.dash || null;
    let pts, name;
    if (c._line) {
      if (c.x !== undefined) { fin(T, c.x, 'line x'); pts = [[c.x, s.yMin - yR], [c.x, s.yMax + yR]]; name = `the vertical line x = ${fmt(c.x)}`; }
      else {
        let m = c.m, b = c.c;
        if (c.through) { const [p, q] = c.through; if (near(p[0], q[0]) && near(p[1], q[1])) throw new FigureError(T, 'line through two identical points'); if (near(p[0], q[0])) { pts = [[p[0], s.yMin - yR], [p[0], s.yMax + yR]]; } else { m = (q[1] - p[1]) / (q[0] - p[0]); b = p[1] - m * p[0]; } }
        if (!pts) { fin(T, m, 'line m'); fin(T, b, 'line c'); pts = [[s.xMin, m * s.xMin + b], [s.xMax, m * s.xMax + b]]; name = `the straight line y = ${fmt(m)}x ${b < 0 ? '−' : '+'} ${fmt(Math.abs(b))}`; }
        else name = 'a vertical line';
      }
    } else if (c.points) { if (!Array.isArray(c.points) || c.points.length < 2) throw new FigureError(T, 'curve points needs 2+ [x, y] pairs'); pts = c.points; name = 'a curve through given points'; }
    else pts = sampleFn(T, c.fn, c.from ?? s.xMin, c.to ?? s.xMax), name = 'a curve';
    const runs = curveRuns(A, pts, yR, !(c._line || c.points));
    if (!runs.length) throw new FigureError(T, `${c._line ? 'line' : 'curve'} ${i} does not pass through the visible grid`);
    for (const r of runs) fig.poly(r, { width: 2.8, color: col, dash });
    if (c.label) {
      const run = runs.reduce((a, b) => (b.length > a.length ? b : a)); const at = c.labelAt !== undefined ? P([c.labelAt, (c.fn ? c.fn(c.labelAt) : 0)]) : run[Math.floor(run.length * 0.85)];
      const cands = [];
      if (c.labelAt === undefined) for (const f of [0.85, 0.7, 0.95, 0.55, 0.3, 0.15]) { const q = run[Math.min(run.length - 1, Math.floor(run.length * f))]; for (const d of [[0.7, -0.7], [-0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]]) cands.push(add(q, mul(d, 18 + textWidth(c.label) / 2))); cands.push(add(q, [0, -20]), add(q, [0, 20])); }
      fig.label(c.label, at, { cands, dist: 6, color: col, pri: 3 });
    }
    desc.push(`${c.label ? c.label + ': ' : ''}${c.desc || name}${dash ? ' (dashed)' : ''}.`);
  });
  (s.polygons || []).forEach((g, i) => {
    g.points.forEach((p, k) => inside(p, `polygon ${i} corner ${k}`));
    const col = g.color || SERIES[i % SERIES.length]; const S = g.points.map(P);
    fig.poly(S, { closed: true, width: 2.5, color: col, dash: g.dashed ? '7 5' : null, fill: col, fillOpacity: 0.15 });
    if (g.label) { const top = S.reduce((a, b) => (b[1] < a[1] ? b : a)); labelNear(g.label, top, col, [[0, -1], [0.7, -0.7], [-0.7, -0.7], ...DIRS8], 2); }
    (g.names || []).forEach((n, k) => n && fig.label(n, S[k], { dirs: [norm(sub(S[k], S.reduce((a, b) => [a[0] + b[0] / S.length, a[1] + b[1] / S.length], [0, 0]))), ...DIRS8], dist: 3, color: col, pri: 2 }));
    desc.push(`Shape ${g.label || i + 1}${g.dashed ? ' (dashed)' : ''} with corners ${g.points.map((p) => `(${fmt(p[0])}, ${fmt(p[1])})`).join(', ')}.`);
  });
  (s.segments || []).forEach((g, i) => {
    inside(g.from, `segment ${i} start`); inside(g.to, `segment ${i} end`);
    const col = g.color || C.yellow; const a = P(g.from), b = P(g.to);
    if (g.arrow) fig.arrow(a, b, { width: 2.8, color: col, dash: g.dashed ? '7 5' : null }); else fig.line(a, b, { width: 2.8, color: col, dash: g.dashed ? '7 5' : null });
    if (g.label) { const d = norm(sub(b, a)); fig.label(g.label, mid(a, b), { dirs: [[d[1], -d[0]], [-d[1], d[0]], ...DIRS8], dist: 5, color: col, pri: 2 }); }
    desc.push(`${g.arrow ? 'Arrow' : 'Line segment'}${g.label ? ' ' + g.label : ''} from (${fmt(g.from[0])}, ${fmt(g.from[1])}) to (${fmt(g.to[0])}, ${fmt(g.to[1])}).`);
  });
  (s.points || []).forEach((p, i) => {
    const xy = [p.x, p.y]; inside(xy, `point ${i}`); const col = p.color || C.yellow; const q = P(xy);
    if (p.marker === 'cross') { fig.line(add(q, [-6, -6]), add(q, [6, 6]), { width: 2.5, color: col }); fig.line(add(q, [-6, 6]), add(q, [6, -6]), { width: 2.5, color: col }); }
    else fig.dot(q, { color: col, open: p.open, r: 5 });
    const text = p.label !== undefined ? p.label : p.showCoords ? `(${fmt(p.x)}, ${fmt(p.y)})` : '';
    if (text) labelNear(text, q, col, null, 1);
    desc.push(`Point${p.label ? ' ' + p.label : ''} at (${fmt(p.x)}, ${fmt(p.y)})${p.open ? ', open circle' : ''}.`);
  });
  return desc;
}

export function grid(s) {
  const T = 'grid'; const fig = new Fig(T, s);
  const equal = s.equal ?? (Math.abs((s.xMax - s.xMin) - (s.yMax - s.yMin)) <= 0.5 * Math.max(s.xMax - s.xMin, s.yMax - s.yMin));
  const A = makeAxes(fig, T, { ...s, xLabel: s.xLabel ?? 'x', yLabel: s.yLabel ?? 'y', style: s.style || 'cartesian', equal, xStep: s.xStep ?? (s.xMax - s.xMin <= 24 ? 1 : undefined), yStep: s.yStep ?? (s.yMax - s.yMin <= 24 ? 1 : undefined) });
  const desc = [`Coordinate grid, x from ${fmt(s.xMin)} to ${fmt(s.xMax)}, y from ${fmt(s.yMin)} to ${fmt(s.yMax)}.`, ...drawPlane(fig, T, s, A)];
  for (const v of s.vectors || []) desc.push(...vectorArrows(fig, T, s, A, [v]));
  return fig.toSVG(s.title || 'Graph on a coordinate grid', s.desc || desc.join(' '), s.notToScale && 'Not drawn to scale');
}
function vectorArrows(fig, T, s, A, vs) {
  const d = [];
  for (const v of vs) {
    const from = v.from || [0, 0]; const to = v.to || [from[0] + v.comp[0], from[1] + v.comp[1]];
    const a = [A.X(from[0]), A.Y(from[1])], b = [A.X(to[0]), A.Y(to[1])]; const col = v.color || C.blue;
    if (dist(a, b) < 1) throw new FigureError(T, 'a vector has zero length');
    fig.arrow(a, b, { width: 3, color: col, dash: v.dashed ? '8 5' : null, head: 13 });
    if (v.label) { const u = norm(sub(b, a)); fig.label(v.label, mid(a, b), { dirs: [[u[1], -u[0]], [-u[1], u[0]], ...DIRS8], dist: 6, color: col, pri: 1, bold: true }); }
    d.push(`Vector${v.label ? ' ' + v.label : ''} from (${fmt(from[0])}, ${fmt(from[1])}) to (${fmt(to[0])}, ${fmt(to[1])}), components (${fmt(to[0] - from[0])}, ${fmt(to[1] - from[1])})${v.dashed ? ', dashed' : ''}.`);
  }
  return d;
}

// ---------- vectorDiagram ----------
export function vectorDiagram(s) {
  const T = 'vectorDiagram'; const vs = s.vectors || []; if (!vs.length) throw new FigureError(T, 'needs at least one vector');
  let at = s.start || [0, 0]; const list = []; const pts = [at];
  for (const [i, v] of vs.entries()) {
    if (!Array.isArray(v.comp) || v.comp.length !== 2) throw new FigureError(T, `vectors[${i}].comp must be [dx, dy]`);
    fin(T, v.comp[0], `vectors[${i}].comp[0]`); fin(T, v.comp[1], `vectors[${i}].comp[1]`);
    if (v.comp[0] === 0 && v.comp[1] === 0) throw new FigureError(T, `vectors[${i}] is the zero vector`);
    const from = s.chain === false ? (v.from || s.start || [0, 0]) : at; const to = [from[0] + v.comp[0], from[1] + v.comp[1]];
    list.push({ ...v, from, to, color: v.color || [C.blue, C.yellow, C.white][i % 3] }); pts.push(from, to); at = to;
  }
  if (s.resultant) { const from = s.start || [0, 0]; list.push({ from, to: at, label: s.resultant.label, color: C.orange, dashed: true }); }
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const g = { xMin: Math.floor(Math.min(0, ...xs)) - 1, xMax: Math.ceil(Math.max(0, ...xs)) + 1, yMin: Math.floor(Math.min(0, ...ys)) - 1, yMax: Math.ceil(Math.max(0, ...ys)) + 1 };
  const fig = new Fig(T, s); const A = makeAxes(fig, T, { ...g, xStep: 1, yStep: 1, equal: true, xLabel: 'x', yLabel: 'y', style: 'cartesian', maxHeight: 320 });
  const desc = [];
  if (s.components) for (const v of list.slice(0, vs.length)) {
    const c = [v.to[0], v.from[1]]; const a = [A.X(v.from[0]), A.Y(v.from[1])], cc = [A.X(c[0]), A.Y(c[1])], b = [A.X(v.to[0]), A.Y(v.to[1])];
    if (dist(a, cc) > 1) { fig.line(a, cc, { width: 2, dash: '5 4', color: C.yellow }); fig.label(fmt(v.to[0] - v.from[0]), mid(a, cc), { dirs: [[0, 1], [0, -1]], dist: 4, color: C.yellow, pri: 2 }); }
    if (dist(cc, b) > 1) { fig.line(cc, b, { width: 2, dash: '5 4', color: C.yellow }); fig.label(fmt(v.to[1] - v.from[1]), mid(cc, b), { dirs: [[1, 0], [-1, 0]], dist: 4, color: C.yellow, pri: 2 }); }
    desc.push(`Dashed components: ${fmt(v.to[0] - v.from[0])} across and ${fmt(v.to[1] - v.from[1])} up.`);
  }
  desc.unshift(...vectorArrows(fig, T, s, A, list));
  if (s.resultant) desc.push('The dashed orange arrow is the resultant (the sum), from the first tail to the last head.');
  return fig.toSVG(s.title || 'Vector diagram', s.desc || desc.join(' '), null);
}

// ---------- scatter ----------
export function scatter(s) {
  const T = 'scatter'; const pts = s.points; if (!Array.isArray(pts) || pts.length < 2) throw new FigureError(T, 'points must list 2+ [x, y] pairs');
  pts.forEach((p, i) => { fin(T, p[0], `points[${i}] x`); fin(T, p[1], `points[${i}] y`); });
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const autoR = (lo, hi) => { const st = niceStep(hi - lo || 1, 6); let a = Math.floor((lo - 0.3 * st) / st) * st; if (lo >= 0 && a < 0) a = 0; return [a, Math.ceil((hi + 0.3 * st) / st) * st, st]; };
  const [ax0, ax1, axs] = autoR(Math.min(...xs), Math.max(...xs)); const [ay0, ay1, ays] = autoR(Math.min(...ys), Math.max(...ys));
  const o = { xMin: s.xMin ?? ax0, xMax: s.xMax ?? ax1, yMin: s.yMin ?? ay0, yMax: s.yMax ?? ay1, xStep: s.xStep ?? axs, yStep: s.yStep ?? ays, xLabel: s.xLabel, yLabel: s.yLabel, style: 'frame', plotHeight: 230 };
  const fig = new Fig(T, s); const A = makeAxes(fig, T, o);
  const desc = [`Scatter graph of ${pts.length} points${s.xLabel ? `, ${s.xLabel} across` : ''}${s.yLabel ? ` and ${s.yLabel} up` : ''}.`];
  let fit = s.bestFit;
  if (fit === true) { const n = pts.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n; const sxx = xs.reduce((a, x) => a + (x - mx) ** 2, 0); if (sxx === 0) throw new FigureError(T, 'cannot fit a line: all x values are equal'); const m = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / sxx; fit = { m, c: my - m * mx }; }
  const plane = { ...o, points: pts.map((p) => ({ x: p[0], y: p[1], marker: 'cross', color: C.blue })), lines: fit ? [{ m: fit.m, c: fit.c, color: C.orange, dashed: true, label: s.fitLabel || fit.label, desc: 'line of best fit' }] : [] };
  drawPlane(fig, T, plane, A);
  if (fit) desc.push(`A dashed line of best fit, y = ${fmt(fit.m, 2)}x ${fit.c < 0 ? '−' : '+'} ${fmt(Math.abs(fit.c), 2)}.`);
  const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
  const r = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / Math.sqrt(xs.reduce((a, x) => a + (x - mx) ** 2, 0) * ys.reduce((a, y) => a + (y - my) ** 2, 0) || 1);
  desc.push(Math.abs(r) < 0.3 ? 'Little or no correlation.' : `${Math.abs(r) > 0.8 ? 'Strong' : 'Weak'} ${r > 0 ? 'positive' : 'negative'} correlation.`);
  return fig.toSVG(s.title || 'Scatter graph', s.desc || desc.join(' '), null);
}

// ---------- barChart ----------
export function barChart(s) {
  const T = 'barChart'; const cats = s.categories; if (!Array.isArray(cats) || !cats.length) throw new FigureError(T, 'categories must be a non-empty list');
  const series = s.series || [{ name: s.seriesName, values: s.values }];
  series.forEach((sr, k) => { if (!Array.isArray(sr.values) || sr.values.length !== cats.length) throw new FigureError(T, `series ${k} must have one value per category (${cats.length})`); sr.values.forEach((v, i) => { fin(T, v, `value ${i}`); if (v < 0) throw new FigureError(T, `value ${i} is negative; bar charts start at 0`); }); });
  const vmax = Math.max(...series.flatMap((sr) => sr.values)); const yStep = s.yStep ?? niceStep(vmax || 1, 5); const yMax = s.yMax ?? Math.max(yStep, Math.ceil(vmax / yStep) * yStep);
  if (vmax > yMax + 1e-9) throw new FigureError(T, `yMax (${yMax}) is below the largest value (${vmax})`);
  const fig = new Fig(T, s); const legendH = series.length > 1 ? 30 : 0;
  const A = makeAxes(fig, T, { xMin: 0, xMax: cats.length, yMin: 0, yMax, yStep, xTicks: [], yLabel: s.yLabel, style: 'frame', plotHeight: 200, top: (s.yLabel ? 42 : 22) + legendH, right: 10 });
  const slot = A.sx; const gw = slot * 0.72; const bw = gw / series.length;
  const pid = fig.nextId('p');
  fig.defs.push(`<pattern id="${pid}h" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="${C.orange}" fill-opacity="0.25"/><line x1="0" y1="0" x2="0" y2="8" stroke="${C.orange}" stroke-width="3"/></pattern>`);
  fig.defs.push(`<pattern id="${pid}d" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="${C.yellow}" fill-opacity="0.2"/><circle cx="3.5" cy="3.5" r="1.6" fill="${C.yellow}"/></pattern>`);
  const fills = [`fill="${C.blue}" fill-opacity="0.75"`, `fill="url(#${pid}h)"`, `fill="url(#${pid}d)"`];
  const strokes = [C.blue, C.orange, C.yellow];
  const desc = [`Bar chart${s.yLabel ? ` of ${s.yLabel}` : ''}.`];
  series.forEach((sr, k) => sr.values.forEach((v, i) => {
    const x = A.X(i) + (slot - gw) / 2 + k * bw; const y = A.Y(v);
    fig.raw(`<rect x="${r2(x)}" y="${r2(y)}" width="${r2(bw - 2)}" height="${r2(A.Y(0) - y)}" ${fills[k % 3]} stroke="${strokes[k % 3]}" stroke-width="2"/>`, y, A.Y(0));
    fig.obstacle([[x, A.Y(0)], [x, y], [x + bw - 2, y], [x + bw - 2, A.Y(0)]]);
    if (s.showValues) fig.label(fmt(v), [x + bw / 2 - 1, y], { cands: [[x + bw / 2 - 1, y - 12]], dirs: [[0, -1]], dist: 3, pri: 2 });
  }));
  // category labels: one row if they fit, else two staggered rows
  const fits = cats.every((c) => textWidth(c) + 6 < slot);
  cats.forEach((c, i) => { const x = A.X(i + 0.5); const row = fits ? 0 : i % 2; fig.label(String(c), [x, A.Y(0)], { cands: [[x, A.Y(0) + 16 + row * 20]], only: true, pri: 0, ignoreLines: true }); });
  if (s.xLabel) fig.label(s.xLabel, [W / 2, A.Y(0)], { cands: [[(A.left + A.right) / 2, A.Y(0) + (fits ? 42 : 62)]], only: true, pri: 1, italic: true });
  if (series.length > 1) {
    let x = A.left; const y = (s.yLabel ? 42 : 22) - 4;
    series.forEach((sr, k) => { const w = textWidth(sr.name || `Series ${k + 1}`); fig.raw(`<rect x="${r2(x)}" y="${y - 8}" width="16" height="16" ${fills[k % 3]} stroke="${strokes[k % 3]}" stroke-width="2"/>`, y - 8, y + 8); fig.label(sr.name || `Series ${k + 1}`, [x + 22 + w / 2, y], { cands: [[x + 22 + w / 2, y]], only: true, pri: 0 }); x += w + 40; });
  }
  series.forEach((sr) => desc.push(`${sr.name ? sr.name + ': ' : ''}${cats.map((c, i) => `${c} ${fmt(sr.values[i])}`).join(', ')}.`));
  return fig.toSVG(s.title || 'Bar chart', s.desc || desc.join(' '), null);
}

// ---------- histogram ----------
export function histogram(s) {
  const T = 'histogram'; const bins = s.bins; if (!Array.isArray(bins) || !bins.length) throw new FigureError(T, 'bins must be a non-empty list of {from, to, freq}');
  bins.forEach((b, i) => { fin(T, b.from, `bins[${i}].from`); fin(T, b.to, `bins[${i}].to`); fin(T, b.freq, `bins[${i}].freq`); if (!(b.to > b.from)) throw new FigureError(T, `bins[${i}]: to must be greater than from`); if (b.freq < 0) throw new FigureError(T, `bins[${i}]: frequency is negative`); if (i && !near(b.from, bins[i - 1].to)) throw new FigureError(T, `bins[${i}] starts at ${b.from} but the previous bin ends at ${bins[i - 1].to}; bins must touch`); });
  const density = s.density !== false; const hts = bins.map((b) => (density ? b.freq / (b.to - b.from) : b.freq));
  const hmax = Math.max(...hts); const yStep = s.yStep ?? niceStep(hmax || 1, 7); const yMax = s.yMax ?? Math.ceil(hmax / yStep - 1e-9) * yStep;
  const xMin = bins[0].from, xMax = bins.at(-1).to;
  const edges = [xMin, ...bins.map((b) => b.to)];
  const fig = new Fig(T, s);
  const A = makeAxes(fig, T, { xMin, xMax, yMin: 0, yMax, yStep, xTicks: edges, xLabel: s.xLabel, yLabel: s.yLabel ?? (density ? 'Frequency density' : 'Frequency'), style: 'frame', plotHeight: 210 });
  bins.forEach((b, i) => { const x0 = A.X(b.from), x1 = A.X(b.to), y = A.Y(hts[i]); fig.raw(`<rect x="${r2(x0)}" y="${r2(y)}" width="${r2(x1 - x0)}" height="${r2(A.Y(0) - y)}" fill="${C.blue}" fill-opacity="0.45" stroke="${C.blue}" stroke-width="2"/>`, y, A.Y(0)); });
  const desc = [`Histogram${density ? ' (bar area shows frequency; height is frequency density)' : ''}. ${bins.map((b, i) => `${fmt(b.from)} to ${fmt(b.to)}: ${density ? 'density ' + fmt(hts[i]) + ', frequency ' : ''}${fmt(b.freq)}`).join('; ')}.`];
  return fig.toSVG(s.title || 'Histogram', s.desc || desc.join(' '), null);
}

// ---------- boxPlot ----------
export function boxPlot(s) {
  const T = 'boxPlot'; const plots = s.plots || [s];
  plots.forEach((p, i) => { const v = [p.min, p.q1, p.median, p.q3, p.max]; v.forEach((x, k) => fin(T, x, `plot ${i} ${['min', 'q1', 'median', 'q3', 'max'][k]}`)); for (let k = 1; k < 5; k++) if (v[k] < v[k - 1]) throw new FigureError(T, `plot ${i}: values must go min ≤ q1 ≤ median ≤ q3 ≤ max (got ${v.map(fmt).join(', ')})`); });
  const all = plots.flatMap((p) => [p.min, p.max, ...(p.outliers || [])]); const lo = Math.min(...all), hi = Math.max(...all);
  const st = s.step ?? niceStep(hi - lo || 1, 8); const xMin = s.axisMin ?? Math.floor(lo / st) * st, xMax = s.axisMax ?? Math.ceil(hi / st) * st;
  if (lo < xMin || hi > xMax) throw new FigureError(T, 'a value lies outside axisMin…axisMax');
  const names = plots.map((p) => p.name || ''); const nameW = Math.max(0, ...names.map((n) => textWidth(n))); const fig = new Fig(T, s);
  const rowH = 70; const top = 20; const axisY = top + rowH * plots.length;
  const A = makeAxes(fig, T, { xMin, xMax, yMin: 0, yMax: 1, xStep: st, noYAxis: true, left: nameW ? nameW + 18 : 16, top: axisY, xLabel: s.xLabel, grid: false });
  const g = []; for (let v = xMin; v <= xMax + 1e-9; v += st) g.push(`<line x1="${r2(A.X(v))}" y1="${top}" x2="${r2(A.X(v))}" y2="${axisY}" ${GRID}/>`); fig.raw(g.join(''), top, axisY);
  const desc = [];
  plots.forEach((p, i) => {
    const cy = top + rowH * i + rowH / 2; const h = 30; const col = SERIES[i % 2];
    fig.line([A.X(p.min), cy], [A.X(p.q1), cy], { width: 2.5, color: col }); fig.line([A.X(p.q3), cy], [A.X(p.max), cy], { width: 2.5, color: col });
    for (const v of [p.min, p.max]) fig.line([A.X(v), cy - h / 3], [A.X(v), cy + h / 3], { width: 2.5, color: col });
    fig.poly([[A.X(p.q1), cy - h / 2], [A.X(p.q3), cy - h / 2], [A.X(p.q3), cy + h / 2], [A.X(p.q1), cy + h / 2]], { closed: true, width: 2.5, color: col, fill: col, fillOpacity: 0.2 });
    fig.line([A.X(p.median), cy - h / 2], [A.X(p.median), cy + h / 2], { width: 3.5, color: C.yellow });
    for (const o of p.outliers || []) { const q = [A.X(o), cy]; fig.line(add(q, [-5, -5]), add(q, [5, 5]), { width: 2.5, color: col }); fig.line(add(q, [-5, 5]), add(q, [5, -5]), { width: 2.5, color: col }); }
    if (p.name) fig.label(p.name, [A.left - 10 - textWidth(p.name) / 2, cy], { cands: [[8 + textWidth(p.name) / 2, cy]], only: true, pri: 0 });
    if (s.showValues) [p.min, p.q1, p.median, p.q3, p.max].forEach((v, k) => fig.label(fmt(v), [A.X(v), cy - h / 2], { dirs: [[0, -1]], dist: 2, pri: 2, cands: [[A.X(v), cy - h / 2 - 12]] }));
    desc.push(`${p.name ? p.name + ': ' : 'Box plot: '}lowest ${fmt(p.min)}, lower quartile ${fmt(p.q1)}, median ${fmt(p.median)}, upper quartile ${fmt(p.q3)}, highest ${fmt(p.max)}${p.outliers?.length ? `, outliers ${p.outliers.map(fmt).join(', ')} (crosses)` : ''}.`);
  });
  return fig.toSVG(s.title || 'Box plot', s.desc || desc.join(' '), null);
}

// ---------- unitCircle ----------
export function unitCircle(s) {
  const T = 'unitCircle'; const a = fin(T, s.angle, 'angle'); const ad = s.unit === 'rad' ? (a * 180) / Math.PI : a;
  if (Math.abs(ad) > 720) throw new FigureError(T, 'angle must be between −720° and 720°');
  const fig = new Fig(T, s);
  const A = makeAxes(fig, T, { xMin: -1.35, xMax: 1.35, yMin: -1.35, yMax: 1.35, xTicks: [{ value: -1, label: '' }, { value: 1, label: '' }], yTicks: [{ value: -1, label: '' }, { value: 1, label: '' }], equal: true, grid: false, xLabel: 'x', yLabel: 'y' });
  const O = [A.X(0), A.Y(0)], R = A.sx; fig.circle(O, R, { width: 2.5 });
  for (const [t, p] of [['1', [O[0] + R + 9, O[1] + 14]], ['−1', [O[0] - R - 14, O[1] + 14]], ['1', [O[0] - 12, O[1] - R - 12]], ['−1', [O[0] - 18, O[1] + R + 12]]]) fig.label(t, p, { cands: [p], only: true, pri: 0, ignoreLines: true });
  const P = add(O, mul(dirOf(ad), R)); const x = Math.cos(rad(ad)), y = Math.sin(rad(ad));
  fig.line(O, P, { width: 3, color: C.blue });
  fig.line(P, [P[0], O[1]], { width: 2, dash: '6 4', color: C.yellow }); fig.line(P, [O[0], P[1]], { width: 2, dash: '6 4', color: C.yellow });
  fig.dot(P, { color: C.blue, r: 5 });
  const n = ((ad % 360) + 360) % 360;
  // the turn from the positive x-axis
  const sweepPts = []; const steps = Math.max(12, Math.ceil(Math.abs(ad) / 5)); const rr = 30;
  for (let i = 0; i <= steps; i++) { const t = (ad * i) / steps; const spiral = rr + (Math.abs(t) / 360) * 10; sweepPts.push(add(O, mul(dirOf(t), spiral))); }
  if (Math.abs(ad) > 0.5) { fig.poly(sweepPts, { width: 2, color: C.yellow }); const end = sweepPts.at(-1), pre = sweepPts.at(-2); fig.arrow(pre, end, { width: 2, color: C.yellow, head: 8, obstacle: false }); }
  const half = add(O, mul(dirOf(ad / 2), rr + 18));
  fig.label(s.angleLabel ?? `${fmt(a)}${s.unit === 'rad' ? '' : '°'}`, half, { cands: [add(O, mul(dirOf(Math.abs(ad) > 300 ? ad * 0.25 : ad / 2), rr + 14 + textWidth(s.angleLabel ?? fmt(a)) / 2))], dirs: DIRS8, dist: 4, color: C.yellow, pri: 1 });
  const desc = [`Unit circle (radius 1). The angle ${s.angleLabel ?? fmt(a) + (s.unit === 'rad' ? ' radians' : '°')} is turned ${ad >= 0 ? 'anticlockwise' : 'clockwise'} from the positive x-axis. The point on the circle has x = cos and y = sin of the angle; dashed lines drop to the axes.`];
  if (s.reference !== false && n % 90 !== 0) {
    const axisA = n < 90 ? 0 : n < 270 ? 180 : 360; const ref = Math.abs(n - axisA);
    const lo = Math.min(n, axisA), hi = Math.max(n, axisA);
    fig.arc(O, R * 0.62, lo, hi, { color: C.orange, width: 3 });
    const md = dirOf((lo + hi) / 2); const t = s.referenceLabel ?? `${fmt(ref)}°`;
    fig.label(t, add(O, mul(md, R * 0.62)), { dirs: [md, mul(md, -1), ...DIRS8], dist: 6, color: C.orange, pri: 2 });
    desc.push(`The reference angle (to the nearest x-axis) is marked ${t}.`);
  }
  if (s.pointLabel !== undefined || s.showCoords) { const t = s.pointLabel ?? `(${fmt(x, 3)}, ${fmt(y, 3)})`; const d = norm(sub(P, O)); fig.label(t, P, { dirs: [d, [Math.sign(d[0]) || 1, 0], [0, Math.sign(d[1]) || -1], ...DIRS8], dist: 6, color: C.blue, pri: 1 }); desc.push(`The point is labelled ${t}.`); }
  if (s.quadrants) [['I', 45], ['II', 135], ['III', 225], ['IV', 315]].forEach(([q, ang]) => fig.label(q, add(O, mul(dirOf(ang), R * 1.08)), { dirs: [dirOf(ang), ...DIRS8], dist: 2, pri: 4, italic: true }));
  return fig.toSVG(s.title || 'Unit circle', s.desc || desc.join(' '), null);
}

// ---------- phasorDiagram ----------
export function phasorDiagram(s) {
  const T = 'phasorDiagram'; const ph = s.phasors || []; if (!ph.length) throw new FigureError(T, 'needs at least one phasor');
  ph.forEach((p, i) => { posn(T, p.mag, `phasors[${i}].mag`); fin(T, p.angle, `phasors[${i}].angle`); });
  const tip = (p) => [p.mag * Math.cos(rad(p.angle)), p.mag * Math.sin(rad(p.angle))];
  const tips = ph.map(tip); let sum = null;
  if (s.sum) { sum = tips.reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]); if (Math.hypot(...sum) < 1e-9) throw new FigureError(T, 'the phasors add to zero, so there is no resultant to draw'); }
  const fig = new Fig(T, s); const all = [[0, 0], ...tips, ...(sum ? [sum] : [])];
  const m = Math.max(...all.map((p) => Math.hypot(p[0], p[1])));
  const { T: tf } = fitTransform([...all, [m * 0.3, 0], [-m * 0.1, 0]], { padX: 62, top: 44, maxH: 230 });
  const O = tf([0, 0]); const desc = [`Phasor diagram. Angles are measured anticlockwise from the reference line (dashed, pointing right).`];
  const xs = all.map((p) => tf(p)[0]); const refEnd = Math.min(W - 30, Math.max(...xs, O[0] + 60) + 20);
  fig.line([Math.max(12, Math.min(...xs) - 16), O[1]], [refEnd, O[1]], { width: 1.6, dash: '6 5' });
  if (s.referenceLabel !== null) fig.label(s.referenceLabel ?? 'ref', [refEnd, O[1]], { dirs: [[1, 0], [0, 1], [0, -1]], dist: 4, pri: 0, italic: true });
  ph.forEach((p, i) => {
    const b = tf(tips[i]); const col = p.color || SERIES[i % SERIES.length];
    fig.arrow(O, b, { width: 3, color: col, head: 13, dash: DASHES[i % 2] ? null : null });
    const d = norm(sub(b, O)); if (p.label) fig.label(p.label, b, { dirs: [d, [d[1], -d[0]], [-d[1], d[0]], ...DIRS8], dist: 6, color: col, pri: 1, bold: true });
    if (s.showAngles !== false && Math.abs(p.angle) > 0.5) { const r = 34 + i * 16; markAngle(fig, O, add(O, [50, 0]), b, p.angleLabel ?? `${fmt(p.angle)}°`, { r, color: col, labelColor: col, reflex: p.angle < 0 ? false : undefined }); }
    desc.push(`${p.label || 'Phasor ' + (i + 1)}: length ${fmt(p.mag)} at ${fmt(p.angle)}°${p.angle > 0 ? ' (leading the reference)' : p.angle < 0 ? ' (lagging the reference)' : ' (on the reference)'}.`);
  });
  if (sum) {
    const S = tf(sum);
    if (ph.length === 2) { const a = tf(tips[0]), b = tf(tips[1]); fig.line(a, S, { width: 1.6, dash: '4 4' }); fig.line(b, S, { width: 1.6, dash: '4 4' }); }
    fig.arrow(O, S, { width: 3.5, color: C.white, head: 14 }); const d = norm(sub(S, O));
    if (s.sum.label) fig.label(s.sum.label, S, { dirs: [d, [d[1], -d[0]], [-d[1], d[0]], ...DIRS8], dist: 6, color: C.white, pri: 1, bold: true });
    desc.push(`The white arrow${s.sum.label ? ' ' + s.sum.label : ''} is the sum of the phasors${ph.length === 2 ? ', drawn as the diagonal of the dashed parallelogram' : ''}.`);
  }
  fig.dot(O, { r: 3.5 });
  return fig.toSVG(s.title || 'Phasor diagram', s.desc || desc.join(' '), null);
}

// ---------- sineWave ----------
export function sineWave(s) {
  const T = 'sineWave'; const waves = s.waves || []; if (!waves.length) throw new FigureError(T, 'needs at least one wave');
  const unit = s.xUnit || 'time'; // 'time' | 'deg' | 'rad'
  const per = waves.map((w, i) => {
    posn(T, w.amplitude, `waves[${i}].amplitude`);
    const P = w.period !== undefined ? posn(T, w.period, `waves[${i}].period`) : w.frequency !== undefined ? 1 / posn(T, w.frequency, `waves[${i}].frequency`) : unit === 'deg' ? 360 : unit === 'rad' ? 2 * Math.PI : null;
    if (P === null) throw new FigureError(T, `waves[${i}] needs a period or frequency`);
    if (w.phase !== undefined) fin(T, w.phase, `waves[${i}].phase`); if (w.shift !== undefined) fin(T, w.shift, `waves[${i}].shift`);
    return P;
  });
  const Pm = Math.max(...per), Pmin = Math.min(...per);
  const tMin = s.tMin ?? 0, tMax = s.tMax ?? tMin + (s.cycles ?? 2) * Pm;
  if (!(tMax > tMin)) throw new FigureError(T, 'tMax must be greater than tMin');
  if ((tMax - tMin) / Pmin > 12) throw new FigureError(T, 'more than 12 cycles would be unreadable; shorten tMax');
  const ampMax = Math.max(...waves.map((w) => w.amplitude + Math.abs(w.offset || 0)));
  const yTop = s.yMax ?? ampMax * 1.25;
  // x ticks
  let xTicks = s.xTicks;
  if (!xTicks) {
    if (unit === 'rad') { xTicks = []; const q = Math.PI / 2; for (let k = Math.ceil(tMin / q - 1e-9); k * q <= tMax + 1e-9; k++) xTicks.push({ value: k * q, label: piLabel(k) }); }
    else { let st = unit === 'deg' ? 90 : Pmin / 4; const lw = Math.max(textWidth(fmt(tMax)), textWidth(fmt(tMin))) + 12; const pxPer = 280 / (tMax - tMin); while (st * pxPer < lw) st *= 2; xTicks = []; for (let k = Math.ceil(tMin / st - 1e-9); k * st <= tMax + 1e-9; k++) { const v = +(k * st).toPrecision(10); xTicks.push({ value: v, label: fmt(v) + (unit === 'deg' ? '°' : '') }); } }
  }
  const yVals = new Set(); waves.forEach((w) => { yVals.add(+(w.amplitude + (w.offset || 0)).toPrecision(10)); yVals.add(+(-w.amplitude + (w.offset || 0)).toPrecision(10)); });
  let yTicks = s.yTicks || [...yVals].sort((a, b) => a - b).map((v) => ({ value: v, label: fmt(v) }));
  // drop y tick labels that would collide (keep the outermost)
  const fig = new Fig(T, s);
  const A = makeAxes(fig, T, { xMin: tMin, xMax: tMax, yMin: -yTop, yMax: yTop, xTicks, yTicks, gridX: xTicks.length > 1 ? xTicks[1].value - xTicks[0].value : undefined, gridY: Math.max(...[...yVals].map(Math.abs)) / 2 || 1, xLabel: s.xLabel ?? (unit === 'time' ? 't' : unit === 'deg' ? 'θ' : 'x'), yLabel: s.yLabel ?? 'y', plotHeight: s.plotHeight ?? 200, style: 'cartesian' });
  const desc = [];
  const curves = waves.map((w, i) => {
    const P = per[i]; const ph = rad(w.phase ?? 0); const sh = w.shift ?? 0; const off = w.offset || 0; const f = w.kind === 'cos' ? Math.cos : Math.sin;
    return { fn: (t) => off + w.amplitude * f((2 * Math.PI * (t - sh)) / P + ph), label: w.label, color: w.color || SERIES[i % SERIES.length], dash: DASHES[i % DASHES.length], desc: `${w.kind === 'cos' ? 'cosine' : 'sine'} wave, amplitude ${fmt(w.amplitude)}, period ${unit === 'rad' ? piText(P) : fmt(P) + (unit === 'deg' ? '°' : '')}${w.phase ? `, phase ${w.phase > 0 ? '+' : '−'}${fmt(Math.abs(w.phase))}°${w.phase > 0 ? ' (leading)' : ' (lagging)'}` : ''}${sh ? `, shifted ${fmt(sh)} to the right` : ''}${off ? `, centre line y = ${fmt(off)}` : ''}` };
  });
  desc.push(`Graph of ${waves.length} wave${waves.length > 1 ? 's' : ''} from ${unit === 'rad' ? piText(tMin) : fmt(tMin)} to ${unit === 'rad' ? piText(tMax) : fmt(tMax)}${unit === 'deg' ? '°' : ''} along the horizontal axis.`);
  desc.push(...drawPlane(fig, T, { xMin: tMin, xMax: tMax, yMin: -yTop, yMax: yTop, curves }, A));
  if (waves.length > 1) desc.push('Each wave has its own colour and line style (solid, dashed, dotted).');
  return fig.toSVG(s.title || (waves.length > 1 ? 'Two waveforms' : 'Sine wave'), s.desc || desc.join(' '), null);
}
function piLabel(k) { // k quarter... k halves of π
  if (k === 0) return '0'; const neg = k < 0; k = Math.abs(k);
  const t = k % 2 === 0 ? (k / 2 === 1 ? 'π' : `${k / 2}π`) : `${k === 1 ? '' : k}π/2`;
  return (neg ? '−' : '') + t;
}
function piText(v) { const k = Math.round(v / (Math.PI / 2)); return near(k * Math.PI / 2, v) ? piLabel(k) : fmt(v); }
