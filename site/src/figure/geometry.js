// 2D geometry figures: numberLine, angleAtPoint, parallelLines, triangle, rightTriangle, polygon, circle, compositeShape.
import {
  Fig, FigureError, C, W, FONT, fmt, textWidth, add, sub, mul, norm, mid, dist, centroid, signedArea,
  fitTransform, markAngle, dirOf, angleOf, arcPts, rad, deg, DIRS8, r2,
} from './core.js';

const num = (type, v, name, { pos = false, nonneg = false } = {}) => {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new FigureError(type, `${name} must be a finite number (got ${JSON.stringify(v)})`);
  if (pos && !(v > 0)) throw new FigureError(type, `${name} must be greater than 0 (got ${v})`);
  if (nonneg && v < 0) throw new FigureError(type, `${name} must not be negative (got ${v})`);
  return v;
};
const NOTE = 'Not drawn to scale';
function inPoly(pt, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < ((b[0] - a[0]) * (pt[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
const outwardPoly = (a, b, P) => { const d = norm(sub(b, a)); let n = [-d[1], d[0]]; if (inPoly(add(mid(a, b), mul(n, 3)), P)) n = mul(n, -1); return n; };
const outward = (a, b, c) => { // unit normal of edge ab (screen) pointing away from point c
  const d = norm(sub(b, a)); let n = [-d[1], d[0]]; const m = mid(a, b);
  if ((m[0] - c[0]) * n[0] + (m[1] - c[1]) * n[1] < 0) n = mul(n, -1); return n;
};
// side label dirs: outward normal first, then outward diagonals, then the rest
const sideDirs = (n) => [n, norm(add(n, [n[1], -n[0]])), norm(add(n, [-n[1], n[0]])), ...DIRS8];

// ---------------- numberLine ----------------
export function numberLine(s) {
  const T = 'numberLine';
  const min = num(T, s.min, 'min'), max = num(T, s.max, 'max'); const step = num(T, s.step ?? 1, 'step', { pos: true });
  if (!(max > min)) throw new FigureError(T, `max (${max}) must be greater than min (${min})`);
  const n = Math.round((max - min) / step);
  if (Math.abs(n * step - (max - min)) > 1e-9 * Math.max(1, Math.abs(max - min))) throw new FigureError(T, 'max − min must be a whole number of steps');
  if (n > 40) throw new FigureError(T, `too many ticks (${n}); use a bigger step`);
  const fig = new Fig(T, s); const x0 = 26, x1 = W - 26, y = 70;
  const X = (v) => x0 + ((v - min) / (max - min)) * (x1 - x0);
  fig.line([6, y], [W - 6, y], { width: 2 });
  fig.arrow([30, y], [4, y], { head: 10 }); fig.arrow([W - 30, y], [W - 4, y], { head: 10 });
  const every = s.labelEvery ?? Math.max(1, Math.ceil(n / Math.floor((x1 - x0) / (Math.max(textWidth(fmt(min)), textWidth(fmt(max))) + 8))));
  for (let i = 0; i <= n; i++) {
    const v = min + i * step; const lab = i % every === 0;
    fig.line([X(v), y - (lab ? 9 : 6)], [X(v), y + (lab ? 9 : 6)], { width: 2, obstacle: false });
    if (lab) fig.label(fmt(v), [X(v), y + 10], { cands: [[X(v), y + 22]], only: true, pri: 6 });
  }
  const desc = [`Number line from ${fmt(min)} to ${fmt(max)} in steps of ${fmt(step)}.`];
  (s.intervals || []).forEach((iv, k) => {
    const lo = iv.from ?? -Infinity, hi = iv.to ?? Infinity;
    if (lo !== -Infinity) num(T, lo, 'interval from'); if (hi !== Infinity) num(T, hi, 'interval to');
    if (!(hi >= lo)) throw new FigureError(T, `interval ${k}: from (${lo}) is greater than to (${hi})`);
    if ((lo !== -Infinity && (lo < min || lo > max)) || (hi !== Infinity && (hi < min || hi > max))) throw new FigureError(T, `interval ${k} end point is outside ${fmt(min)}…${fmt(max)}`);
    const yy = y - 26; const col = iv.color || C.blue;
    const a = lo === -Infinity ? 6 : X(lo), b = hi === Infinity ? W - 6 : X(hi);
    if (lo === -Infinity) fig.arrow([b, yy], [6, yy], { color: col, width: 4 });
    else if (hi === Infinity) fig.arrow([a, yy], [W - 6, yy], { color: col, width: 4 });
    else fig.line([a, yy], [b, yy], { color: col, width: 4 });
    for (const [v, open] of [[lo, iv.fromOpen], [hi, iv.toOpen]]) if (Number.isFinite(v)) {
      fig.line([X(v), yy], [X(v), y], { color: col, width: 1.5, dash: '3 3', obstacle: false });
      fig.placed.push({ x0: X(v) - 8, x1: X(v) + 8, y0: yy - 8, y1: yy + 8, dot: true }); fig.grow(yy - 9); fig.parts.push(`<circle cx="${r2(X(v))}" cy="${yy}" r="7" fill="${open ? '#121212' : col}" fill-opacity="${open ? 0 : 1}" stroke="${col}" stroke-width="3"/>`);
    }
    desc.push(`Shaded ${Number.isFinite(lo) ? `from ${fmt(lo)} (${iv.fromOpen ? 'open circle, not included' : 'closed circle, included'})` : 'from the far left'} ${Number.isFinite(hi) ? `to ${fmt(hi)} (${iv.toOpen ? 'open circle, not included' : 'closed circle, included'})` : 'to the far right'}.`);
  });
  (s.points || []).forEach((p) => {
    num(T, p.value, 'point value'); if (p.value < min || p.value > max) throw new FigureError(T, `point ${p.value} is outside ${fmt(min)}…${fmt(max)}`);
    const col = p.color || C.yellow; fig.dot([X(p.value), y], { color: col, open: p.open, r: 6 });
    if (p.label !== undefined) fig.label(p.label, [X(p.value), y - 6], { dirs: [[0, -1], [0.6, -0.8], [-0.6, -0.8]], dist: (s.intervals || []).length ? 30 : 8, color: col, pri: 3 });
    desc.push(`Point${p.label ? ' ' + p.label : ''} at ${fmt(p.value)}${p.open ? ' (open circle)' : ''}.`);
  });
  return fig.toSVG(s.title || 'Number line', s.desc || desc.join(' '), s.notToScale && NOTE);
}

// ---------------- angleAtPoint ----------------
export function angleAtPoint(s) {
  const T = 'angleAtPoint'; const mode = s.mode || 'point'; const rot = s.rotate ?? 0;
  const fig = new Fig(T, s); const O = [W / 2, 150]; const L = 115;
  const desc = [];
  const ray = (a, o = {}) => { const e = add(O, mul(dirOf(a + rot), L)); fig.line(O, e, { width: 2.5, ...o }); return e; };
  let list = []; // {from, to (maths deg, before rotation), label, size}
  if (mode === 'point' || mode === 'line') {
    const total = mode === 'point' ? 360 : 180;
    const angs = s.angles || []; if (angs.length < (mode === 'point' ? 2 : 2)) throw new FigureError(T, `mode "${mode}" needs at least 2 angles`);
    let sum = 0; angs.forEach((a, i) => { num(T, a.size, `angles[${i}].size`, { pos: true }); sum += a.size; });
    if (Math.abs(sum - total) > 1e-6) throw new FigureError(T, `angles ${mode === 'point' ? 'around a point' : 'on a straight line'} must add to ${total}° (these add to ${fmt(sum)}°)`);
    let a = mode === 'line' ? 0 : (s.start ?? 15);
    for (const g of angs) { list.push({ from: a, to: a + g.size, label: g.label ?? `${fmt(g.size)}°`, size: g.size }); a += g.size; }
    if (mode === 'line') { const e1 = add(O, mul(dirOf(rot), L + 15)), e2 = add(O, mul(dirOf(rot + 180), L + 15)); fig.line(e2, e1, { width: 2.5 }); }
    for (const g of list) if (!(mode === 'line' && (g.from === 0 || g.from === 180))) ray(g.from);
    if (mode === 'point') ray(list[0].from);
    desc.push(`${angs.length} angles ${mode === 'point' ? 'around a point, adding to 360°' : 'on a straight line, adding to 180°'}: ${list.map((g) => g.label).join(', ')}.`);
  } else if (mode === 'cross') {
    const a = num(T, s.angle, 'angle', { pos: true }); if (a >= 180) throw new FigureError(T, 'cross angle must be between 0° and 180°');
    const labs = s.labels || [`${fmt(a)}°`];
    for (const d of [0, a, 180, 180 + a]) fig.line(O, add(O, mul(dirOf(d + rot), L + 10)), { width: 2.5 });
    const sizes = [a, 180 - a, a, 180 - a]; const starts = [0, a, 180, 180 + a];
    for (let i = 0; i < 4; i++) if (labs[i]) list.push({ from: starts[i], to: starts[i] + sizes[i], label: labs[i], size: sizes[i] });
    desc.push(`Two straight lines crossing at ${fmt(a)}° and ${fmt(180 - a)}°. Marked: ${list.map((g) => g.label).join(', ')}. Vertically opposite angles are equal.`);
  } else if (mode === 'single') {
    const a = num(T, s.angle, 'angle', { pos: true }); if (a >= 360) throw new FigureError(T, 'a single angle must be between 0° and 360°');
    ray(0); ray(a); list.push({ from: 0, to: a, label: s.label ?? `${fmt(a)}°`, size: a });
    const kind = a < 90 ? 'acute' : a === 90 ? 'right' : a < 180 ? 'obtuse' : a === 180 ? 'straight' : 'reflex';
    desc.push(`One angle between two rays, marked ${list[0].label} (a ${kind} angle).`);
  } else throw new FigureError(T, `unknown mode "${mode}" (use point, line, cross or single)`);
  fig.dot(O, { r: 4 });
  const RADII = [24, 44, 32, 54];
  for (const [i, g] of list.entries()) {
    const p = add(O, mul(dirOf(g.from + rot), 50)), q = add(O, mul(dirOf(g.to + rot), 50));
    markAngle(fig, O, p, q, g.label, { r: list.length > 1 ? RADII[i % 4] : g.size > 180 ? 22 : undefined, right: Math.abs(g.size - 90) < 1e-9 });
  }
  return fig.toSVG(s.title || 'Angles at a point', s.desc || desc.join(' '), s.notToScale && NOTE);
}

// ---------------- parallelLines ----------------
export function parallelLines(s) {
  const T = 'parallelLines'; const a = num(T, s.angle, 'angle', { pos: true });
  if (a >= 180) throw new FigureError(T, 'angle must be between 0° and 180°');
  const fig = new Fig(T, s); const tilt = s.tilt ?? 0; const gap = 110; const half = 150;
  const cen = [W / 2, 140];
  const R = (p) => { const c = Math.cos(rad(tilt)), sn = Math.sin(rad(tilt)); return [cen[0] + p[0] * c + p[1] * sn, cen[1] - p[0] * sn + p[1] * c]; };
  // model (x right, y down in screen sense before tilt); upper line y=-gap/2, lower y=+gap/2
  const dx = (gap / 2) / Math.tan(rad(a)); // transversal crosses upper line at +dx, lower at -dx
  const P1 = R([dx, -gap / 2]), P2 = R([-dx, gap / 2]);
  const lines = [[R([-half, -gap / 2]), R([half, -gap / 2])], [R([-half, gap / 2]), R([half, gap / 2])]];
  lines.forEach(([u, v]) => { fig.line(u, v, { width: 2.5 }); fig.chevrons(u, v, 1, 0.12); });
  const td = norm(sub(P1, P2)); const ext = 150 / Math.max(0.35, Math.sin(rad(a)));
  fig.line(sub(P2, mul(td, Math.min(ext, 95))), add(P1, mul(td, Math.min(ext, 95))), { width: 2.5, color: C.blue });
  const names = s.lineNames || [];
  if (names[0]) fig.label(names[0], lines[0][1], { dirs: [[0, -1]], dist: 4 });
  if (names[1]) fig.label(names[1], lines[1][1], { dirs: [[0, 1]], dist: 4 });
  const POS = { ur: [0, a], ul: [a, 180], ll: [180, 180 + a], lr: [180 + a, 360] };
  const desc = [`Two parallel lines (marked with arrows) cut by a crossing line (transversal) at ${fmt(a)}° and ${fmt(180 - a)}°.`];
  for (const m of s.marks || []) {
    const P = m.line === 2 ? P2 : P1; const pr = POS[m.pos];
    if (!pr) throw new FigureError(T, `mark pos must be ur, ul, ll or lr (got ${m.pos})`);
    const size = pr[1] - pr[0];
    if (m.value !== undefined && Math.abs(m.value - size) > 1e-6) throw new FigureError(T, `mark at line ${m.line ?? 1} ${m.pos} is ${fmt(size)}° in this figure, not ${fmt(m.value)}°`);
    const p = add(P, mul(dirOf(pr[0] + tilt), 40)), q = add(P, mul(dirOf(pr[1] + tilt), 40));
    markAngle(fig, P, p, q, m.label ?? `${fmt(size)}°`, { right: Math.abs(size - 90) < 1e-9, color: m.color });
    desc.push(`Angle ${m.label ?? fmt(size) + '°'} at the ${m.line === 2 ? 'lower' : 'upper'} crossing, ${{ ur: 'above right', ul: 'above left', ll: 'below left', lr: 'below right' }[m.pos]} of the crossing point.`);
  }
  return fig.toSVG(s.title || 'Parallel lines and a transversal', s.desc || desc.join(' '), s.notToScale && NOTE);
}

// ---------------- triangles ----------------
// Solve a triangle from any valid set of a,b,c (sides) and A,B,C (degrees). Throws if impossible or inconsistent.
export function solveTriangle(g, T = 'triangle') {
  const S = { a: g.a, b: g.b, c: g.c }, A = { a: g.A, b: g.B, c: g.C }; const keys = ['a', 'b', 'c'];
  for (const k of keys) { if (S[k] !== undefined) num(T, S[k], `side ${k}`, { pos: true }); if (A[k] !== undefined) num(T, A[k], `angle ${k.toUpperCase()}`, { pos: true }); }
  const given = { S: { ...S }, A: { ...A } };
  const nA = keys.filter((k) => A[k] !== undefined).length, nS = keys.filter((k) => S[k] !== undefined).length;
  if (nA === 3) { const sum = A.a + A.b + A.c; if (Math.abs(sum - 180) > 1e-6) throw new FigureError(T, `angles must add to 180° (these add to ${fmt(sum)}°)`); }
  if (nA === 2) { const k = keys.find((k) => A[k] === undefined); A[k] = 180 - keys.filter((j) => j !== k).reduce((t, j) => t + A[j], 0); if (A[k] <= 0) throw new FigureError(T, `the two given angles add to ${fmt(180 - A[k])}°, which leaves nothing for the third angle`); }
  const law = (k) => Math.sin(rad(A[k]));
  if (nS === 3) {
    const [x, y, z] = [S.a, S.b, S.c].sort((p, q) => p - q);
    if (x + y <= z + 1e-9) throw new FigureError(T, `sides ${fmt(S.a)}, ${fmt(S.b)}, ${fmt(S.c)} break the triangle inequality (${fmt(x)} + ${fmt(y)} must be more than ${fmt(z)})`);
    const cosr = (o, p, q) => deg(Math.acos(Math.max(-1, Math.min(1, (p * p + q * q - o * o) / (2 * p * q)))));
    const solved = { a: cosr(S.a, S.b, S.c), b: cosr(S.b, S.c, S.a) }; solved.c = 180 - solved.a - solved.b;
    for (const k of keys) if (given.A[k] !== undefined && Math.abs(given.A[k] - solved[k]) > 0.6) throw new FigureError(T, `angle ${k.toUpperCase()} = ${fmt(given.A[k])}° does not fit sides ${fmt(S.a)}, ${fmt(S.b)}, ${fmt(S.c)} (it would be ${fmt(solved[k], 1)}°)`);
    Object.assign(A, solved);
  } else if (keys.every((k) => A[k] !== undefined)) {
    if (nS === 0) throw new FigureError(T, 'three angles fix the shape but not the size: give at least one side');
    const k0 = keys.find((k) => S[k] !== undefined); const d = S[k0] / law(k0);
    for (const k of keys) { const v = d * law(k); if (S[k] !== undefined && Math.abs(S[k] - v) > 0.005 * v) throw new FigureError(T, `side ${k} = ${fmt(S[k])} does not fit the other values (it would be ${fmt(v, 2)})`); S[k] = v; }
  } else if (nS === 2) {
    const k = keys.find((j) => S[j] === undefined); const [p, q] = keys.filter((j) => j !== k);
    if (A[k] !== undefined) { // SAS
      S[k] = Math.sqrt(S[p] ** 2 + S[q] ** 2 - 2 * S[p] * S[q] * Math.cos(rad(A[k])));
      return solveTriangle({ a: S.a, b: S.b, c: S.c, A: g.A, B: g.B, C: g.C }, T);
    }
    const known = A[p] !== undefined ? p : q; const other = known === p ? q : p; // SSA
    const sinO = (S[other] * Math.sin(rad(A[known]))) / S[known];
    if (sinO > 1 + 1e-12) throw new FigureError(T, `no triangle has sides ${fmt(S[known])}, ${fmt(S[other])} with angle ${known.toUpperCase()} = ${fmt(A[known])}° (side ${known} is too short)`);
    const o1 = deg(Math.asin(Math.min(1, sinO))), o2 = 180 - o1;
    const ok2 = o2 + A[known] < 180 - 1e-9 && Math.abs(o2 - o1) > 1e-9;
    const pick = g.ambiguous === 'second' ? (ok2 ? o2 : null) : o1;
    if (pick === null) throw new FigureError(T, 'ambiguous: "second" was asked for, but only one triangle fits');
    if (o1 + A[known] >= 180) throw new FigureError(T, 'the given angle and the side lengths do not make a triangle');
    A[other] = pick; A[k] = 180 - A[known] - A[other]; S[k] = (S[known] / law(known)) * law(k);
  } else throw new FigureError(T, 'not enough information: give three sides, two sides and an angle, or two angles and a side');
  return { a: S.a, b: S.b, c: S.c, A: A.a, B: A.b, C: A.c };
}

// Draw a triangle from three screen points. o: {sides:[3], angles:[3], names:[3], ticks:[3], right: index|-1, arcs:[3 numbers for double arcs]}
function drawTriangle(fig, P, o) {
  const cen = centroid(P);
  fig.poly(P, { closed: true, width: 2.5, fill: C.blue, fillOpacity: 0.1 });
  for (let i = 0; i < 3; i++) {
    const p = P[(i + 1) % 3], q = P[(i + 2) % 3];
    if (o.ticks && o.ticks[i]) fig.ticks(p, q, o.ticks[i]);
    if (o.angles && (o.angles[i] || o.right === i)) {
      // ensure we mark the interior (sweep < 180) angle
      markAngle(fig, P[i], p, q, o.angles[i] || '', { reflex: false, right: o.right === i, double: o.double && o.double[i] });
    } else if (o.right === i) markAngle(fig, P[i], p, q, '', { reflex: false, right: true });
  }
  for (let i = 0; i < 3; i++) {
    const p = P[(i + 1) % 3], q = P[(i + 2) % 3];
    if (o.sides && o.sides[i]) fig.label(o.sides[i], mid(p, q), { dirs: sideDirs(outward(p, q, cen)), dist: 5, pri: 3 });
    if (o.names && o.names[i]) { const d = norm(sub(P[i], cen)); fig.label(o.names[i], P[i], { dirs: [d, ...DIRS8], dist: 3, pri: 1, bold: true }); }
  }
}
const lab = (v) => (v === undefined || v === null ? '' : typeof v === 'number' ? fmt(v) : String(v));

export function triangle(s) {
  const T = 'triangle'; const t = solveTriangle(s, T); const fig = new Fig(T, s);
  const rot = s.rotate ?? 0;
  const pts = [[0, 0], [t.c, 0], [t.b * Math.cos(rad(t.A)), t.b * Math.sin(rad(t.A))]] // A, B, C
    .map((p) => [p[0] * Math.cos(rad(rot)) - p[1] * Math.sin(rad(rot)), p[0] * Math.sin(rad(rot)) + p[1] * Math.cos(rad(rot))]);
  const { T: tf } = fitTransform(pts, { padX: 60, top: 40, maxH: 230 });
  const P = pts.map(tf); const L = s.labels || {};
  const right = [t.A, t.B, t.C].findIndex((x) => Math.abs(x - 90) < 0.01);
  const names = s.names || s.vertexNames || ['A', 'B', 'C'];
  drawTriangle(fig, P, { sides: [lab(L.a), lab(L.b), lab(L.c)], angles: [lab(L.A), lab(L.B), lab(L.C)], names, ticks: [s.ticks?.a, s.ticks?.b, s.ticks?.c], right, double: s.doubleArcs ? [s.doubleArcs.A, s.doubleArcs.B, s.doubleArcs.C] : null });
  const nm = names.join('');
  const d = [`Triangle ${nm}.`];
  ['a', 'b', 'c'].forEach((k, i) => { if (L[k] !== undefined) d.push(`Side ${names[(i + 1) % 3]}${names[(i + 2) % 3]} is labelled ${lab(L[k])}.`); });
  ['A', 'B', 'C'].forEach((k, i) => { if (L[k] !== undefined) d.push(`Angle at ${names[i]} is labelled ${lab(L[k])}.`); });
  if (right >= 0) d.push(`The angle at ${names[right]} is a right angle.`);
  if (s.ticks) d.push('Sides with the same number of dashes are equal.');
  return fig.toSVG(s.title || `Triangle ${nm}`, s.desc || d.join(' '), s.notToScale && NOTE);
}

export function rightTriangle(s) {
  const T = 'rightTriangle'; let { base, height, hyp } = s;
  for (const [k, v] of Object.entries({ base, height, hyp })) if (v !== undefined) num(T, v, k, { pos: true });
  const n = [base, height, hyp].filter((v) => v !== undefined).length;
  if (n < 2) throw new FigureError(T, 'give two of base, height, hyp');
  if (hyp !== undefined) {
    if (base !== undefined && base >= hyp) throw new FigureError(T, `the hypotenuse (${fmt(hyp)}) must be longer than the base (${fmt(base)})`);
    if (height !== undefined && height >= hyp) throw new FigureError(T, `the hypotenuse (${fmt(hyp)}) must be longer than the height (${fmt(height)})`);
    if (base === undefined) base = Math.sqrt(hyp * hyp - height * height);
    else if (height === undefined) height = Math.sqrt(hyp * hyp - base * base);
    else if (Math.abs(base * base + height * height - hyp * hyp) > 0.01 * hyp * hyp) throw new FigureError(T, `${fmt(base)}² + ${fmt(height)}² ≠ ${fmt(hyp)}², so this is not a right-angled triangle`);
  } else hyp = Math.hypot(base, height);
  const fig = new Fig(T, s); const flip = s.flip ? -1 : 1; const rot = s.rotate ?? 0;
  let pts = [[0, 0], [flip * base, 0], [0, height]]; // right-angle corner, base end, top end
  pts = pts.map((p) => [p[0] * Math.cos(rad(rot)) - p[1] * Math.sin(rad(rot)), p[0] * Math.sin(rad(rot)) + p[1] * Math.cos(rad(rot))]);
  const { T: tf } = fitTransform(pts, { padX: 60, top: 40, maxH: 230 }); const P = pts.map(tf);
  const L = s.labels || {}; const names = s.names || [];
  const ang = ['', '', '']; if (L.angle !== undefined) ang[s.angleAt === 'top' ? 2 : 1] = lab(L.angle);
  if (L.otherAngle !== undefined) ang[s.angleAt === 'top' ? 1 : 2] = lab(L.otherAngle);
  drawTriangle(fig, P, { sides: [lab(L.hyp), lab(L.height), lab(L.base)], angles: ang, names, right: 0 });
  const d = [`Right-angled triangle. The right angle is between the base and the height.`];
  if (L.base !== undefined) d.push(`Base: ${lab(L.base)}.`); if (L.height !== undefined) d.push(`Height: ${lab(L.height)}.`);
  if (L.hyp !== undefined) d.push(`Hypotenuse (longest side, opposite the right angle): ${lab(L.hyp)}.`);
  if (L.angle !== undefined) d.push(`Angle ${lab(L.angle)} is at the ${s.angleAt === 'top' ? 'top corner, between the height and the hypotenuse' : 'end of the base, between the base and the hypotenuse'}.`);
  return fig.toSVG(s.title || 'Right-angled triangle', s.desc || d.join(' '), s.notToScale && NOTE);
}

// ---------------- polygon ----------------
function segsCross(p1, p2, p3, p4) {
  const d = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const d1 = d(p3, p4, p1), d2 = d(p3, p4, p2), d3 = d(p1, p2, p3), d4 = d(p1, p2, p4);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}
export function polygon(s) {
  const T = 'polygon'; let pts;
  if (s.regular !== undefined) {
    const n = s.regular; if (!Number.isInteger(n) || n < 3 || n > 20) throw new FigureError(T, 'regular must be a whole number from 3 to 20');
    const r0 = -90 + 180 / n + (s.rotate ?? 0);
    pts = Array.from({ length: n }, (_, i) => [Math.cos(rad(r0 + (360 * i) / n)), Math.sin(rad(r0 + (360 * i) / n))]);
  } else {
    pts = s.points; if (!Array.isArray(pts) || pts.length < 3) throw new FigureError(T, 'points must list at least 3 [x, y] corners');
    pts.forEach((p, i) => { num(T, p[0], `points[${i}][0]`); num(T, p[1], `points[${i}][1]`); });
  }
  const n = pts.length;
  if (Math.abs(signedArea(pts)) < 1e-9) throw new FigureError(T, 'the corners are all on one line (zero area)');
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    if (j === i + 1 || (i === 0 && j === n - 1)) continue;
    if (segsCross(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) throw new FigureError(T, `edges ${i}–${(i + 1) % n} and ${j}–${(j + 1) % n} cross: a polygon must not cross itself`);
  }
  for (let i = 0; i < n; i++) if (dist(pts[i], pts[(i + 1) % n]) < 1e-9) throw new FigureError(T, `corners ${i} and ${(i + 1) % n} are the same point`);
  let order = pts.map((_, i) => i); if (signedArea(pts) < 0) order.reverse(); // make anticlockwise (model, y up)
  const ccw = order.map((i) => pts[i]);
  // interior angles (model), indexed by original corner
  const interior = new Array(n);
  order.forEach((oi, k) => { const v = ccw[k], nx = ccw[(k + 1) % n], pv = ccw[(k - 1 + n) % n];
    const a = ((deg(Math.atan2(pv[1] - v[1], pv[0] - v[0]) - Math.atan2(nx[1] - v[1], nx[0] - v[0])) % 360) + 360) % 360; interior[oi] = a; });
  if (s.angles) {
    if (s.angles.length !== n) throw new FigureError(T, `angles has ${s.angles.length} values but the polygon has ${n} corners`);
    const sum = s.angles.reduce((t, x) => t + x, 0), want = (n - 2) * 180;
    if (Math.abs(sum - want) > 1e-6) throw new FigureError(T, `the interior angles of a ${n}-sided polygon add to ${want}°, but these add to ${fmt(sum)}°`);
    s.angles.forEach((a, i) => { if (Math.abs(a - interior[i]) > 10) throw new FigureError(T, `angle ${i} is ${fmt(a)}° but the corners make it ${fmt(interior[i], 1)}° (more than 10° out)`); });
  }
  const fig = new Fig(T, s); const { T: tf } = fitTransform(pts, { padX: 58, top: 40, maxH: 240 }); const P = pts.map(tf); const cen = centroid(P);
  fig.poly(P, { closed: true, width: 2.5, fill: C.blue, fillOpacity: 0.1 });
  const SL = s.sideLabels || [], AL = s.angleLabels || [], NM = s.names || [], TK = s.ticks || [];
  const desc = [`${s.regular ? 'Regular ' : ''}${({ 3: 'triangle', 4: 'quadrilateral', 5: 'pentagon', 6: 'hexagon', 7: 'heptagon', 8: 'octagon', 9: 'nonagon', 10: 'decagon' })[n] || n + '-sided polygon'}${NM.length ? ' ' + NM.join('') : ''}.`];
  for (let i = 0; i < n; i++) if (TK[i]) fig.ticks(P[i], P[(i + 1) % n], TK[i]);
  // exterior angle: extend side (i-1 → i) beyond corner i
  for (const ex of [].concat(s.exterior || [])) {
    const i = ex.at; const v = P[i], prev = P[(i - 1 + n) % n], next = P[(i + 1) % n];
    const e = add(v, mul(norm(sub(v, prev)), 70)); fig.line(v, e, { width: 2, dash: '6 5' });
    const a1 = angleOf(v, e), a2 = angleOf(v, next); const sweep = (a2 - a1 + 360) % 360;
    if (sweep <= 180) markAngle(fig, v, e, next, ex.label, { color: C.orange, labelColor: C.orange }); else markAngle(fig, v, next, e, ex.label, { color: C.orange, labelColor: C.orange });
    desc.push(`Exterior angle ${ex.label} at corner ${NM[i] || i + 1}, between one side and the extension of the side before it.`);
  }
  // screen is y-down so the ccw-in-model order is clockwise on screen; markAngle wants anticlockwise-from p to q (maths sense, screen-up)
  const ccwModel = signedArea(pts) > 0;
  for (let i = 0; i < n; i++) {
    const nx = P[(i + 1) % n], pv = P[(i - 1 + n) % n];
    if (AL[i]) markAngle(fig, P[i], ccwModel ? nx : pv, ccwModel ? pv : nx, AL[i], { right: Math.abs(interior[i] - 90) < 1e-6 });
    if (SL[i]) fig.label(SL[i], mid(P[i], nx), { dirs: sideDirs(outwardPoly(P[i], nx, P)), dist: 5, pri: 3 });
    if (NM[i]) fig.label(NM[i], P[i], { dirs: [norm(sub(P[i], cen)), ...DIRS8], dist: 3, pri: 1, bold: true });
  }
  SL.forEach((l, i) => l && desc.push(`Side ${NM[i] && NM[(i + 1) % n] ? NM[i] + NM[(i + 1) % n] : i + 1}: ${l}.`));
  AL.forEach((l, i) => l && desc.push(`Interior angle at ${NM[i] || 'corner ' + (i + 1)}: ${l}.`));
  return fig.toSVG(s.title || 'Polygon', s.desc || desc.join(' '), s.notToScale && NOTE);
}

// ---------------- circle ----------------
export function circle(s) {
  const T = 'circle'; const r = num(T, s.radius ?? 1, 'radius', { pos: true }); const fig = new Fig(T, s);
  const named = s.points || {};
  const ref = (v, what) => {
    if (typeof v === 'number') return [r * Math.cos(rad(v)), r * Math.sin(rad(v))];
    if (v === 'O') return [0, 0];
    if (Array.isArray(v)) return v;
    if (typeof v === 'string' && named[v] !== undefined) return ref(named[v], what);
    throw new FigureError(T, `${what}: unknown point ${JSON.stringify(v)} (use an angle in degrees, "O", [x, y] or a name from points)`);
  };
  const box = [[-r, -r], [r, r]];
  const parts = s.parts || [];
  const tangentPts = [];
  for (const p of parts) {
    if (p.kind === 'tangent') { const t = ref(p.at, 'tangent'); const d = norm([-t[1], t[0]]); const len = (p.length ?? 1.3) * r; tangentPts.push([add(t, mul(d, len)), sub(t, mul(d, p.oneSided ? 0 : len))]); box.push(...tangentPts.at(-1)); }
    if (p.kind === 'tangentsFrom') {
      const dd = num(T, p.distance, 'tangentsFrom.distance', { pos: true }); if (dd <= r) throw new FigureError(T, `the outside point must be further than the radius from the centre (distance ${fmt(dd)} ≤ radius ${fmt(r)})`);
      box.push([dd * Math.cos(rad(p.angle ?? 0)), dd * Math.sin(rad(p.angle ?? 0))]);
    }
    if (p.kind === 'segment') { box.push(ref(p.from, 'segment'), ref(p.to, 'segment')); }
  }
  for (const v of Object.values(named)) if (Array.isArray(v)) box.push(v);
  const { T: tf, s: k } = fitTransform(box, { padX: 50, top: 40, maxH: 250 });
  const O = tf([0, 0]); const R = r * k; const S = (v, w) => tf(ref(v, w));
  fig.circle(O, R, { width: 2.5 });
  const desc = [`Circle with centre ${s.centreLabel ?? 'O'}.`];
  for (const [i, p] of parts.entries()) {
    const col = p.color || C.blue;
    switch (p.kind) {
      case 'radius': { const e = S(p.to ?? p.angle ?? 30, 'radius'); fig.line(O, e, { width: 2.5, color: col }); { const u = norm(sub(e, O)); fig.label(p.label, mid(O, e), { dirs: [[u[1], -u[0]], [-u[1], u[0]], ...DIRS8], dist: 4, color: col, pri: 3 }); } desc.push(`A radius${p.label ? ' labelled ' + p.label : ''}.`); break; }
      case 'diameter': { const a = p.angle ?? 0; const e1 = S(a), e2 = S(a + 180); fig.line(e1, e2, { width: 2.5, color: col }); const m = add(O, mul(sub(e1, O), 0.5)); fig.label(p.label, m, { dirs: [[-norm(sub(e1, e2))[1], norm(sub(e1, e2))[0]], ...DIRS8], dist: 4, color: col, pri: 3 }); desc.push(`A diameter${p.label ? ' labelled ' + p.label : ''}.`); break; }
      case 'chord': case 'segment': {
        const a = ref(p.from, p.kind), b = ref(p.to, p.kind); if (dist(a, b) < 1e-9) throw new FigureError(T, `${p.kind} ${i}: its two ends are the same point`);
        const A = tf(a), B = tf(b); fig.line(A, B, { width: 2.5, color: col, dash: p.dashed ? '7 5' : null });
        if (p.label) fig.label(p.label, mid(A, B), { dirs: sideDirs(outward(A, B, O)), dist: 4, color: col, pri: 3 });
        desc.push(`A ${p.kind === 'chord' ? 'chord' : 'line'}${p.label ? ' labelled ' + p.label : ''}.`); break;
      }
      case 'arc': case 'sector': {
        const a0 = num(T, p.from, `${p.kind}.from`), a1 = num(T, p.to, `${p.kind}.to`); const sw = ((a1 - a0) % 360 + 360) % 360;
        if (!(sw > 0)) throw new FigureError(T, `${p.kind} ${i}: from and to give a zero angle`);
        const pts = arcPts(O, R, a0, a0 + sw, 60);
        if (p.kind === 'sector') {
          fig.poly([O, ...pts], { closed: true, fill: col, fillOpacity: 0.28, width: 2.5, color: col });
          markAngle(fig, O, pts[0], pts[pts.length - 1], p.angleLabel ?? `${fmt(sw)}°`, { r: 26, right: Math.abs(sw - 90) < 1e-9 });
        } else fig.arc(O, R, a0, a0 + sw, { width: 5, color: col });
        const md = dirOf(a0 + sw / 2);
        if (p.label) fig.label(p.label, add(O, mul(md, R + 4)), { dirs: [md, ...DIRS8], dist: 4, color: col, pri: 3 });
        desc.push(`A${p.kind === 'arc' ? 'n arc' : ' sector'} of ${fmt(sw)}°${p.label ? ' labelled ' + p.label : ''}.`); break;
      }
      case 'tangent': {
        const t = S(p.at, 'tangent'); const [e1, e2] = tangentPts.shift().map(tf);
        fig.line(e2, e1, { width: 2.5, color: col }); fig.line(O, t, { width: 2, dash: '6 5' });
        markAngle(fig, t, O, e1, '', { right: true });
        if (p.label) fig.label(p.label, e1, { dirs: DIRS8, dist: 4, color: col, pri: 3 });
        desc.push('A tangent touching the circle; the radius to the touching point meets it at 90°.'); break;
      }
      case 'tangentsFrom': {
        const a = p.angle ?? 0, dd = p.distance; const Pm = [dd * Math.cos(rad(a)), dd * Math.sin(rad(a))]; const beta = deg(Math.acos(r / dd));
        const T1 = ref(a + beta), T2 = ref(a - beta); const Ps = tf(Pm), t1 = tf(T1), t2 = tf(T2);
        fig.line(Ps, t1, { width: 2.5, color: col }); fig.line(Ps, t2, { width: 2.5, color: col });
        if (p.radii !== false) { fig.line(O, t1, { width: 2, dash: '6 5' }); fig.line(O, t2, { width: 2, dash: '6 5' }); markAngle(fig, t1, O, Ps, '', { right: true, reflex: false }); markAngle(fig, t2, O, Ps, '', { right: true, reflex: false }); }
        if (p.join) fig.line(O, Ps, { width: 2, dash: '2 4' });
        fig.dot(Ps, { r: 4 });
        if (p.pointLabel) fig.label(p.pointLabel, Ps, { dirs: [norm(sub(Ps, O)), ...DIRS8], dist: 4, bold: true, pri: 1 });
        if (p.label) fig.label(p.label, mid(Ps, t1), { dirs: sideDirs(outward(Ps, t1, O)), dist: 4, color: col, pri: 3 });
        if (p.label2) fig.label(p.label2, mid(Ps, t2), { dirs: sideDirs(outward(Ps, t2, O)), dist: 4, color: col, pri: 3 });
        desc.push('Two tangents drawn from an outside point; they are equal in length and each meets its radius at 90°.'); break;
      }
      case 'angle': {
        const v = S(p.at, 'angle'), a = S(p.from, 'angle'), b = S(p.to, 'angle');
        markAngle(fig, v, a, b, p.label ?? '', { reflex: p.reflex ? undefined : false, right: p.right });
        desc.push(`Angle ${p.label || ''} marked at ${typeof p.at === 'string' ? p.at : 'a point'}.`); break;
      }
      default: throw new FigureError(T, `unknown part kind "${p.kind}"`);
    }
  }
  fig.dot(O, { r: 3.5 });
  if (s.centreLabel !== null) fig.label(s.centreLabel ?? 'O', O, { dirs: [[-0.7, 0.7], [0.7, 0.7], [-0.7, -0.7], [0.7, -0.7], ...DIRS8], dist: 3, bold: true, pri: 1 });
  for (const [name, v] of Object.entries(named)) {
    const q = S(v, name); const d = norm(sub(q, O)); fig.dot(q, { r: 3.5 });
    fig.label(name, q, { dirs: [d, ...DIRS8], dist: 4, bold: true, pri: 1 }); desc.push(`Point ${name} ${typeof v === 'number' ? 'on the circle' : ''}.`);
  }
  return fig.toSVG(s.title || 'Circle', s.desc || desc.join(' '), s.notToScale && NOTE);
}

// ---------------- compositeShape ----------------
export function compositeShape(s) {
  const T = 'compositeShape'; const parts = s.parts || [];
  if (!parts.some((p) => (p.op || 'add') === 'add')) throw new FigureError(T, 'needs at least one part with op "add"');
  const outline = (p, i) => { // model outline points (for bounds and obstacles)
    switch (p.shape) {
      case 'rect': num(T, p.w, `parts[${i}].w`, { pos: true }); num(T, p.h, `parts[${i}].h`, { pos: true });
        return [[p.x, p.y], [p.x + p.w, p.y], [p.x + p.w, p.y + p.h], [p.x, p.y + p.h]];
      case 'circle': num(T, p.r, `parts[${i}].r`, { pos: true }); return Array.from({ length: 48 }, (_, k) => [p.cx + p.r * Math.cos((k * Math.PI) / 24), p.cy + p.r * Math.sin((k * Math.PI) / 24)]);
      case 'semicircle': case 'quarter': case 'sector': {
        num(T, p.r, `parts[${i}].r`, { pos: true });
        const base = { up: 0, left: 90, down: 180, right: 270 }[p.dir || 'up'];
        let a0 = base, sw = 180; if (p.shape === 'quarter') { a0 = p.from ?? 0; sw = 90; } if (p.shape === 'sector') { a0 = p.from; sw = ((p.to - p.from) % 360 + 360) % 360; if (!(sw > 0)) throw new FigureError(T, `parts[${i}]: sector has zero angle`); }
        if (p.shape === 'semicircle' && p.dir === undefined && p.side) a0 = { up: 0, left: 90, down: 180, right: 270 }[p.side];
        const arc = Array.from({ length: 33 }, (_, k) => [p.cx + p.r * Math.cos(rad(a0 + (sw * k) / 32)), p.cy + p.r * Math.sin(rad(a0 + (sw * k) / 32))]);
        return sw === 180 ? arc : [[p.cx, p.cy], ...arc];
      }
      case 'triangle': case 'polygon': if (!p.points || p.points.length < 3) throw new FigureError(T, `parts[${i}] needs 3+ points`);
        if (Math.abs(signedArea(p.points)) < 1e-9) throw new FigureError(T, `parts[${i}] has zero area`); return p.points;
      default: throw new FigureError(T, `parts[${i}]: unknown shape "${p.shape}" (rect, circle, semicircle, quarter, sector, triangle, polygon)`);
    }
  };
  const outs = parts.map(outline);
  const { T: tf } = fitTransform(outs.flat(), { padX: 74, top: 40, maxH: 230 });
  const fig = new Fig(T, s);
  const pathOf = (pts) => 'M' + pts.map((q) => tf(q).map(r2).join(' ')).join('L') + 'Z';
  const adds = [], cuts = []; parts.forEach((p, i) => ((p.op || 'add') === 'add' ? adds : cuts).push(pathOf(outs[i])));
  const id = fig.nextId('m'); const big = `x="-10" y="-2000" width="${W + 20}" height="4000"`;
  const SW = 3;
  fig.defs.push(`<mask id="${id}a" maskUnits="userSpaceOnUse" ${big}><rect ${big} fill="black"/>${adds.map((d) => `<path d="${d}" fill="white" stroke="white" stroke-width="3"/>`).join('')}${cuts.map((d) => `<path d="${d}" fill="black"/>`).join('')}</mask>`);
  fig.defs.push(`<mask id="${id}b" maskUnits="userSpaceOnUse" ${big}><rect ${big} fill="black"/>${adds.map((d) => `<path d="${d}" fill="none" stroke="white" stroke-width="${SW * 2}" stroke-linejoin="round"/>`).join('')}${adds.map((d) => `<path d="${d}" fill="black" stroke="black" stroke-width="1.5"/>`).join('')}${cuts.map((d) => `<path d="${d}" fill="black"/>`).join('')}` +
    `<g mask="url(#${id}a)">${cuts.map((d) => `<path d="${d}" fill="none" stroke="white" stroke-width="${SW * 2}"/>`).join('')}</g></mask>`);
  fig.raw(`<rect ${big} fill="${C.blue}" fill-opacity="0.22" mask="url(#${id}a)"/>`);
  fig.raw(`<rect ${big} fill="${C.white}" mask="url(#${id}b)"/>`);
  outs.forEach((o) => { const P = o.map(tf); fig.obstacle(P, true); P.forEach((q) => fig.grow(q[1])); });
  for (const dv of s.dividers || []) fig.line(tf(dv[0]), tf(dv[1]), { width: 2, dash: '6 5' });
  const addPolys = outs.filter((_, i) => (parts[i].op || 'add') === 'add').map((o) => o.map(tf));
  const cen = centroid(addPolys.flat());
  const desc = [s.summary || `Compound shape made of ${parts.map((p) => `${(p.op || 'add') === 'cut' ? 'a cut-out ' : 'a '}${p.shape === 'rect' ? 'rectangle' : p.shape}`).join(', ')}.`];
  for (const d of s.dims || []) {
    const a = tf(d.from), b = tf(d.to); const dd = norm(sub(b, a)); let nUse = [-dd[1], dd[0]];
    const tp = add(mid(a, b), mul(nUse, 3)); if (addPolys.some((P) => inPoly(tp, P))) nUse = mul(nUse, -1);
    const off = d.offset ?? (d.inside ? 0 : 16);
    const nn = d.inside ? mul(nUse, -1) : nUse;
    if (d.line !== false && dist(a, b) > 30) {
      const a2 = add(a, mul(nn, off)), b2 = add(b, mul(nn, off));
      if (off) { fig.line(a, add(a, mul(nn, off + 5)), { width: 1.2, obstacle: false }); fig.line(b, add(b, mul(nn, off + 5)), { width: 1.2, obstacle: false }); }
      fig.arrow(mid(a2, b2), a2, { width: 1.6, head: 8, color: C.yellow }); fig.arrow(mid(a2, b2), b2, { width: 1.6, head: 8, color: C.yellow });
      fig.label(d.label, mid(a2, b2), { dirs: sideDirs(nn), dist: 3, pri: 3, color: C.yellow });
    } else fig.label(d.label, mid(a, b), { dirs: sideDirs(nn), dist: 5, pri: 3, color: C.yellow });
    desc.push(`Length ${d.label}.`);
  }
  for (const l of s.labels || []) { fig.label(l.text, tf(l.at), { dirs: [[0, 0.001], ...DIRS8], dist: 0, pri: 4 }); desc.push(l.text + '.'); }
  return fig.toSVG(s.title || 'Compound shape', s.desc || desc.join(' '), s.notToScale && NOTE);
}
