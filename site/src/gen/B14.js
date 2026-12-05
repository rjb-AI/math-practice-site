// B14 Straight-line graphs (Topic Map v5.1 B14). Contract §3. No calculator.
import { F, key, texQ, roundSf, exactKey, decStr, terminates } from '../core/num.js';
import { int, choose, pick } from '../core/rng.js';
import { ans, fin } from './A8.js';
import { T, termsTex } from './B11.js';

// ------------------------------------------------------------------ helpers
const nz = (r, lo, hi) => pick(r, () => int(r, lo, hi), (u) => u !== 0);
const pt = (p) => `(${texQ(F(p[0]))}, ${texQ(F(p[1]))})`;
const pm = (f) => (F(f).s < 0n ? `(${texQ(F(f))})` : texQ(F(f)));
// "\frac{dy}{dx} = m", or just "\frac{dy}{dx}" when that is already m in simplest form
const fracStep = (dy, dx) => { const m = F(dy).div(F(dx)); const raw = `\\frac{${texQ(F(dy))}}{${texQ(F(dx))}}`; return raw === texQ(m) ? raw : `${raw} = ${texQ(m)}`; };
const cx = (c, v) => termsTex([T(key(F(c)), v)]);
const gradOf = (A, B) => F(B[1]).sub(F(A[1])).div(F(B[0]).sub(F(A[0])));
// "y = mx + c" in LaTeX (m, c rationals)
export const lineTex = (m, c, y = 'y', x = 'x') => `${y} = ${termsTex([...(F(m).equals(0) ? [] : [T(key(F(m)), x)]), ...(F(c).equals(0) ? [] : [T(key(F(c)))])]) || '0'}`;
// "ax + by = c" in LaTeX
const stdTex = (a, b, c) => `${termsTex([T(a, 'x'), T(b, 'y')])} = ${c}`;
const mcAns = (m, c) => ans({ boxes: [key(F(m)), key(F(c))] }, `y = ${termsTex([T(key(F(m)), 'x'), ...(F(c).equals(0) ? [] : [T(key(F(c)))])])}`.replace(/^y = $/, 'y = 0'));
const mcBoxAns = (m, c) => ans({ boxes: [key(F(m)), key(F(c))] }, `m = ${texQ(F(m))},\\ c = ${texQ(F(c))}`);
const fracM = (r, L) => { // a gradient for the level
  if (L === 1) return F(int(r, 1, 5));
  if (L === 2) return int(r, 0, 1) ? F(-int(r, 1, 6)) : F(choose(r, [1, -1]) * int(r, 1, 5), int(r, 2, 4));
  return F(nz(r, -9, 9), int(r, 1, 5));
};

// ------------------------------------------------------------------ B14.gradient-2pts
const gGrad2 = {
  version: 1,
  inputs: '{A: [x, y], B: [x, y]} (rational strings; x1 ≠ x2); answer (y2 − y1)/(x2 − x1) simplest; ctx?: "road" (L4 heights in m)',
  draw(L, r) {
    const ok = (u) => { const dx = F(u.B[0]).sub(F(u.A[0])), dy = F(u.B[1]).sub(F(u.A[1])); return !dx.equals(0) && !dy.equals(0) && !dx.abs().equals(dy.abs()); };
    const S = (n) => String(n);
    if (L === 1) return pick(r, () => { const x1 = int(r, 0, 6), dx = int(r, 1, 5), m = int(r, 1, 4), y1 = int(r, 0, 8); return { A: [S(x1), S(y1)], B: [S(x1 + dx), S(y1 + m * dx)] }; }, ok);
    if (L === 2) return pick(r, () => ({ A: [S(int(r, -8, 8)), S(int(r, -8, 8))], B: [S(int(r, -8, 8)), S(int(r, -8, 8))] }), (u) => ok(u) && (gradOf(u.A, u.B).s < 0n || gradOf(u.A, u.B).d !== 1n));
    if (L === 3) return pick(r, () => ({ A: [S(int(r, -15, -1)), S(int(r, -20, 20))], B: [S(int(r, -10, 15)), S(int(r, -20, 20))] }), (u) => ok(u) && gradOf(u.A, u.B).d !== 1n);
    if (int(r, 0, 1)) return pick(r, () => ({ A: [key(F(int(r, -9, 9), 2)), key(F(int(r, -9, 9), 2))], B: [key(F(int(r, -9, 9), 2)), key(F(int(r, -9, 9), 2))] }), (u) => ok(u) && (F(u.A[0]).d !== 1n || F(u.B[1]).d !== 1n));
    return pick(r, () => { const x1 = int(r, 0, 50) * 10, x2 = x1 + int(r, 2, 30) * 10; return { ctx: 'road', A: [S(x1), S(int(r, 5, 60))], B: [S(x2), S(int(r, 5, 60))] }; }, ok);
  },
  build(L, x) {
    const m = gradOf(x.A, x.B); const dx = F(x.B[0]).sub(F(x.A[0])), dy = F(x.B[1]).sub(F(x.A[1]));
    const prompt = x.ctx === 'road'
      ? `A road passes through the points \\(${pt(x.A)}\\) and \\(${pt(x.B)}\\), where \\(x\\) is the distance along in metres and \\(y\\) is the height in metres. Find the gradient of the road as a fraction in its simplest form.`
      : `Find the gradient of the line through \\(${pt(x.A)}\\) and \\(${pt(x.B)}\\).`;
    const lines = [`Change in \\(y\\): \\(${texQ(F(x.B[1]))} - ${pm(x.A[1])} = ${texQ(dy)}\\)`, `Change in \\(x\\): \\(${texQ(F(x.B[0]))} - ${pm(x.A[0])} = ${texQ(dx)}\\)`,
      `Gradient \\(= \\frac{\\text{change in } y}{\\text{change in } x} = ${fracStep(dy, dx)}\\)`];
    return { prompt, answer: ans(key(m), texQ(m)), solution: fin(lines, texQ(m)) };
  },
};

// ------------------------------------------------------------------ B14.gradient-graph
// figure: a line on a grid through two labelled grid points
const gGradGraph = {
  version: 1,
  inputs: '{A: [int, int], B: [int, int], sx: int (x grid step), sy: int (y grid step), coords: bool (points labelled with coordinates; else named A, B)}',
  draw(L, r) {
    const [sx, sy] = L <= 2 ? [1, 1] : L === 3 ? choose(r, [[2, 5], [1, 5], [2, 10], [5, 2]]) : choose(r, [[5, 20], [10, 50], [2, 25], [5, 10]]);
    return pick(r, () => {
      const span = 6;
      const A = [sx * int(r, -span, span), sy * int(r, -span, span)];
      const B = [sx * int(r, -span, span), sy * int(r, -span, span)];
      return { A, B, sx, sy, coords: L <= 2 };
    }, (u) => {
      const dx = u.B[0] - u.A[0], dy = u.B[1] - u.A[1]; if (dx <= 0 || dy === 0) return false;
      const m = F(dy, dx);
      if (L === 1) return m.d === 1n && m.s > 0n && dx / u.sx >= 2;
      if (L === 2) return (m.s < 0n || m.d !== 1n) && dx >= 2;
      return dx / u.sx >= 2 && Math.abs(dy / u.sy) >= 2 && (u.sx !== u.sy);
    });
  },
  build(L, x) {
    const m = F(x.B[1] - x.A[1], x.B[0] - x.A[0]);
    const xs = [x.A[0], x.B[0], 0], ys = [x.A[1], x.B[1], 0];
    const fig = { type: 'grid', xMin: Math.min(...xs) - 2 * x.sx, xMax: Math.max(...xs) + 2 * x.sx, yMin: Math.min(...ys) - 2 * x.sy, yMax: Math.max(...ys) + 2 * x.sy, xStep: x.sx, yStep: x.sy,
      lines: [{ through: [x.A, x.B] }],
      points: [{ x: x.A[0], y: x.A[1], label: x.coords ? `A (${x.A[0]}, ${x.A[1]})`.replace(/-/g, '−') : 'A' }, { x: x.B[0], y: x.B[1], label: x.coords ? `B (${x.B[0]}, ${x.B[1]})`.replace(/-/g, '−') : 'B' }] };
    const dx = x.B[0] - x.A[0], dy = x.B[1] - x.A[1];
    const lines = [];
    if (!x.coords) lines.push(`Read the points from the axes (one square is \\(${x.sx}\\) across and \\(${x.sy}\\) up): A \\(= ${pt(x.A)}\\), B \\(= ${pt(x.B)}\\)`);
    lines.push(`From A to B: across \\(${x.B[0]} - ${pm(x.A[0])} = ${dx}\\), ${dy > 0 ? 'up' : 'down'} \\(${x.B[1]} - ${pm(x.A[1])} = ${dy}\\)${dy < 0 ? ' (the line falls, so the gradient is negative)' : ''}`);
    lines.push(`Gradient \\(= ${fracStep(dy, dx)}\\)`);
    return { prompt: `The graph shows a straight line through the points A and B. Find the gradient of the line.${x.coords ? '' : ' Read the scales on the axes carefully.'}`, answer: ans(key(m), texQ(m)), solution: fin(lines, texQ(m)), figure: fig };
  },
};

// ------------------------------------------------------------------ B14.rate
const RATE = {
  dt: { x: 'Time (s)', y: 'Distance (m)', ask: 'the speed of the object, in m/s', unit: 'm/s', what: 'Speed = gradient = distance ÷ time' },
  vi: { x: 'Current (A)', y: 'Voltage (V)', ask: 'the resistance, in Ω (the gradient of the V–I graph)', unit: 'Ω', what: 'Resistance = gradient = voltage ÷ current' },
  tank: { x: 'Time (min)', y: 'Volume (litres)', ask: 'the rate the tank fills, in litres per minute', unit: 'litres/min', what: 'Rate = gradient = volume ÷ time' },
  cost: { x: 'Time (h)', y: 'Cost (£)', ask: 'the hourly rate the electrician charges (pounds per hour)', unit: '£/h', what: 'Hourly rate = gradient = cost ÷ time' },
  charge: { x: 'Time (min)', y: 'Battery charge (%)', ask: 'the charging rate, in % per minute', unit: '%/min', what: 'Rate = gradient = charge gained ÷ time' },
};
const gRate = {
  version: 1,
  inputs: '{ctx: "dt"|"vi"|"tank"|"cost"|"charge", A: [x, y], B: [x, y] (numbers, may be decimals as strings), sx, sy: grid steps} answer (yB − yA)/(xB − xA) to 3 sf',
  // The gradient is always positive (spec). m.compare(0) > 0, not m.s > 0n: a zero Fraction has s = 1n, so the old
  // test let flat lines through (85 L2 items per 1000 seeds; algebra release, item 7).
  draw(L, r) {
    const ctx = L === 4 ? choose(r, ['cost', 'charge', 'vi']) : choose(r, ['dt', 'vi', 'tank']);
    const S = (n) => key(F(n));
    if (L === 1) { const sx = 1, m = int(r, 2, 9), x2 = int(r, 2, 8); return { ctx, A: ['0', '0'], B: [S(x2), S(m * x2)], sx, sy: m <= 3 ? 2 : 5 }; }
    if (L === 2) return pick(r, () => { const sx = 1, sy = 5; const x1 = int(r, 1, 4), x2 = x1 + int(r, 2, 6); return { ctx, A: [S(x1), S(sy * int(r, 1, 6))], B: [S(x2), S(sy * int(r, 2, 16))], sx, sy }; },
      (u) => { const m = gradOf(u.A, u.B); return m.compare(0) > 0 && terminates(m) && !(F(u.A[1]).div(F(u.A[0])).equals(m)); });
    if (L === 3) return pick(r, () => { const sx = 1, sy = choose(r, [2, 5, 10]); const x1 = int(r, 0, 4), x2 = x1 + int(r, 3, 7); return { ctx, A: [S(x1), S(sy * int(r, 0, 6))], B: [S(x2), S(sy * int(r, 3, 15))], sx, sy }; },
      (u) => { const m = gradOf(u.A, u.B); return m.compare(0) > 0 && !terminates(m); });
    return pick(r, () => {
      if (ctx === 'cost') { const sx = 1, sy = 20; return { ctx, A: ['0', S(sy * int(r, 1, 4))], B: [S(int(r, 3, 8)), S(sy * int(r, 6, 16))], sx, sy }; }
      if (ctx === 'charge') { const sx = 10, sy = 10; return { ctx, A: [S(sx * int(r, 0, 2)), S(sy * int(r, 1, 3))], B: [S(sx * int(r, 5, 9)), S(sy * int(r, 6, 10))], sx, sy }; }
      return { ctx, A: ['0', '0'], B: [S(F(int(r, 3, 8), 2)), S(int(r, 5, 24))], sx: '1/2', sy: 2 };
    }, (u) => { const m = gradOf(u.A, u.B); return m.compare(0) > 0; });
  },
  build(L, x) {
    const R = RATE[x.ctx]; const m = gradOf(x.A, x.B); const v = roundSf(m, 3);
    const n = (s) => Number(F(s).valueOf()); const sx = n(x.sx), sy = n(x.sy);
    const fig = { type: 'grid', style: 'frame', xMin: 0, xMax: n(x.B[0]) + sx, yMin: 0, yMax: n(x.B[1]) + 2 * sy, xStep: sx, yStep: sy, xLabel: R.x, yLabel: R.y,
      lines: [{ through: [[n(x.A[0]), n(x.A[1])], [n(x.B[0]), n(x.B[1])]] }],
      points: [x.A, x.B].map((p) => ({ x: n(p[0]), y: n(p[1]), showCoords: true })) };
    const dx = F(x.B[0]).sub(F(x.A[0])), dy = F(x.B[1]).sub(F(x.A[1]));
    const dd = (f) => (terminates(f) ? decStr(f) : texQ(f));
    const lines = [`${R.what}, using the two marked points`, `Change up: \\(${dd(F(x.B[1]))} - ${dd(F(x.A[1]))} = ${dd(dy)}\\); change across: \\(${dd(F(x.B[0]))} - ${dd(F(x.A[0]))} = ${dd(dx)}\\)`,
      `\\(${dd(dy)} \\div ${dd(dx)} = ${terminates(m) ? decStr(m) : `${texQ(m)} = ${roundSf(m, 6).replace(/0+$/, '')}\\ldots`}\\)${terminates(m) && decStr(m) === v ? '' : `, which is \\(${v}\\) to 3 significant figures`}`];
    const disp = `${v}${{ 'm/s': '\\text{ m/s}', 'Ω': '\\,\\Omega', 'litres/min': '\\text{ litres/min}', '£/h': '\\text{ \\pounds/h}', '%/min': '\\text{ \\%/min}' }[R.unit]}`;
    return { prompt: `The graph is a straight line. Use the marked points to find ${R.ask}. Give your answer to 3 significant figures.`, answer: ans(v, disp, { unit: R.unit, exact: exactKey(m) }), solution: fin(lines, disp), figure: fig };
  },
};

// ------------------------------------------------------------------ B14.m-and-c
// forms: ymxc (y = mx + c), ycmx (y = c + mx), ay (a·y = b·x + c), std (a·x + b·y = c), zero (a·x + b·y + c = 0), point (y − y1 = m(x − x1)), story (C = …d…)
const gMC = {
  version: 1,
  inputs: '{form: "ymxc"|"ycmx"|"ay"|"std"|"zero"|"point", m?: rational string, c?: int, a?: int, b?: int, k?: int, p?: [x1, y1]} — forms in data/specs/B14.md',
  draw(L, r) {
    if (L === 1) return { form: 'ymxc', m: String(int(r, 1, 9)), c: int(r, 0, 9) };
    if (L === 2) { const form = choose(r, ['ymxc', 'ycmx', 'ymxc']); return { form, m: key(fracM(r, 2)), c: nz(r, -9, 9) }; }
    if (L === 3) {
      const form = choose(r, ['ay', 'std', 'std']);
      if (form === 'ay') return pick(r, () => ({ form, a: int(r, 2, 5), b: nz(r, -12, 12), k: nz(r, -12, 12) }), (u) => u.b % u.a !== 0 || u.k % u.a === 0);
      return pick(r, () => ({ form, a: nz(r, -6, 6), b: nz(r, -6, 6), k: nz(r, -24, 24) }), (u) => u.b !== 1 && Math.abs(u.a) !== Math.abs(u.b));
    }
    const form = choose(r, ['zero', 'point', 'std']);
    if (form === 'point') return { form, m: key(fracM(r, 3)), p: [nz(r, -6, 6), nz(r, -9, 9)] };
    return pick(r, () => ({ form, a: nz(r, -8, 8), b: nz(r, -8, 8), k: nz(r, -20, 20) }), (u) => Math.abs(u.b) !== 1 && Math.abs(u.a) !== Math.abs(u.b));
  },
  build(L, x) {
    let m, c, eq, lines;
    if (x.form === 'ymxc' || x.form === 'ycmx') {
      m = F(x.m); c = F(x.c);
      eq = x.form === 'ymxc' ? lineTex(m, c) : `y = ${termsTex([...(c.equals(0) ? [] : [T(key(c))]), T(key(m), 'x')])}`;
      lines = [`In \\(y = mx + c\\), \\(m\\) is the number multiplying \\(x\\) and \\(c\\) is the number on its own${x.form === 'ycmx' ? ' (the order of the terms does not matter)' : ''}`, `Here \\(m = ${texQ(m)}\\) and \\(c = ${texQ(c)}\\)`];
    } else if (x.form === 'ay') {
      m = F(x.b, x.a); c = F(x.k, x.a);
      eq = `${x.a}y = ${termsTex([T(x.b, 'x'), T(x.k)])}`;
      lines = [`Make \\(y\\) the subject: divide every term by \\(${x.a}\\)`, `\\(${lineTex(m, c)}\\), so \\(m = ${texQ(m)}\\) and \\(c = ${texQ(c)}\\)`];
    } else if (x.form === 'std' || x.form === 'zero') {
      const k = x.form === 'zero' ? -x.k : x.k;
      m = F(-x.a, x.b); c = F(k, x.b);
      eq = x.form === 'std' ? stdTex(x.a, x.b, x.k) : `${termsTex([T(x.a, 'x'), T(x.b, 'y'), T(x.k)])} = 0`;
      lines = [`Make \\(y\\) the subject. Move the other terms: \\(${termsTex([T(x.b, 'y')])} = ${termsTex([T(-x.a, 'x'), T(k)])}\\)`, `Divide every term by \\(${x.b}\\): \\(${lineTex(m, c)}\\)`, `So \\(m = ${texQ(m)}\\) and \\(c = ${texQ(c)}\\)`];
    } else {
      m = F(x.m); const [x1, y1] = x.p; c = F(y1).sub(m.mul(x1));
      eq = `y ${y1 < 0 ? '+' : '-'} ${Math.abs(y1)} = ${F(m).equals(1) ? '' : F(m).equals(-1) ? '-' : texQ(m)}(x ${x1 < 0 ? '+' : '-'} ${Math.abs(x1)})`;
      lines = [`Expand the bracket: \\(y ${y1 < 0 ? '+' : '-'} ${Math.abs(y1)} = ${termsTex([T(key(m), 'x'), T(key(m.mul(-x1)))])}\\)`, `${y1 < 0 ? 'Subtract' : 'Add'} \\(${Math.abs(y1)}\\): \\(${lineTex(m, c)}\\)`, `So \\(m = ${texQ(m)}\\) and \\(c = ${texQ(c)}\\)`];
    }
    return { prompt: `Find the gradient \\(m\\) and the \\(y\\)-intercept \\(c\\) of the line \\(${eq}\\).`, answer: mcBoxAns(m, c), solution: fin(lines, `m = ${texQ(m)},\\ c = ${texQ(c)}`) };
  },
};

// ------------------------------------------------------------------ B14.point-gradient
const PG_CTX = {
  plumber: (x) => `A plumber's charge \\(y\\) (in pounds) for a job of \\(x\\) hours is a straight line with gradient \\(${x.m}\\). A \\(${x.P[0]}\\)-hour job costs £\\(${x.P[1]}\\). Find the equation of the line.`,
  spring: (x) => `The length \\(y\\) cm of a spring with a load of \\(x\\) N is a straight line with gradient \\(${texQ(F(x.m))}\\). With a load of \\(${x.P[0]}\\) N it is \\(${x.P[1]}\\) cm long. Find the equation of the line.`,
};
const gPointGrad = {
  version: 1,
  inputs: '{m: rational string, P: [x1, y1] ints, ctx?: "plumber"|"spring"} answer y = mx + c with c = y1 − m·x1',
  draw(L, r) {
    if (L === 1) return { m: String(int(r, 1, 5)), P: [int(r, 1, 6), int(r, 1, 20)] };
    if (L === 2) return { m: key(fracM(r, 2)), P: [nz(r, -6, 6), int(r, -9, 9)] };
    if (L === 3) return pick(r, () => ({ m: key(F(nz(r, -9, 9), int(r, 2, 5))), P: [nz(r, -9, 9), nz(r, -12, 12)] }), (u) => F(u.m).d !== 1n);
    const ctx = choose(r, ['plumber', 'spring']);
    if (ctx === 'plumber') { const m = choose(r, [25, 30, 35, 40, 45]), x1 = int(r, 2, 6), c0 = choose(r, [20, 30, 40, 50, 60]); return { ctx, m: String(m), P: [x1, m * x1 + c0] }; }
    const m = F(int(r, 1, 5), 2), x1 = 2 * int(r, 1, 6), c0 = int(r, 8, 20); return { ctx, m: key(m), P: [x1, Number(m.mul(x1).add(c0).valueOf())] };
  },
  build(L, x) {
    const m = F(x.m); const [x1, y1] = x.P; const c = F(y1).sub(m.mul(x1));
    const prompt = x.ctx ? PG_CTX[x.ctx](x) : `Find the equation of the line with gradient \\(${texQ(m)}\\) through the point \\(${pt(x.P)}\\). Give it in the form \\(y = mx + c\\).`;
    const lines = [`Put \\(m = ${texQ(m)}\\) and the point \\(${pt(x.P)}\\) into \\(y = mx + c\\): \\(${y1} = ${pm(m)} \\times ${pm(x1)} + c\\)`,
      `\\(${y1} = ${texQ(m.mul(x1))} + c\\), so \\(c = ${y1} - ${pm(m.mul(x1))} = ${texQ(c)}\\)`];
    const a = mcAns(m, c);
    return { prompt, answer: a, solution: fin(lines, a.display) };
  },
};

// ------------------------------------------------------------------ B14.two-points
const gTwoPts = {
  version: 1,
  inputs: '{A: [int, int], B: [int, int], ctx?: "taxi"} answer y = mx + c through A and B',
  draw(L, r) {
    const ok = (u, test) => u.A[0] !== u.B[0] && test(gradOf(u.A, u.B));
    if (L === 1) { const x1 = int(r, 0, 5), dx = int(r, 1, 4), m = int(r, 1, 4), y1 = int(r, 0, 9); return { A: [x1, y1], B: [x1 + dx, y1 + m * dx] }; }
    if (L === 2) return pick(r, () => ({ A: [int(r, -6, 6), int(r, -9, 9)], B: [int(r, -6, 6), int(r, -9, 9)] }), (u) => ok(u, (m) => (m.s < 0n || m.d !== 1n) && !m.equals(0)));
    if (L === 3) return pick(r, () => ({ A: [int(r, -9, 9), int(r, -12, 12)], B: [int(r, -9, 9), int(r, -12, 12)] }), (u) => ok(u, (m) => m.d !== 1n) && F(u.A[1]).sub(gradOf(u.A, u.B).mul(u.A[0])).d !== 1n);
    return pick(r, () => { const m = choose(r, [2, 3, 4, 5]), c0 = choose(r, [3, 4, 5, 6, 7, 8]); const x1 = int(r, 1, 4), x2 = x1 + int(r, 2, 6); return { ctx: 'taxi', A: [x1, m * x1 + c0], B: [x2, m * x2 + c0] }; }, () => true);
  },
  build(L, x) {
    const m = gradOf(x.A, x.B); const c = F(x.A[1]).sub(m.mul(x.A[0]));
    const P = (p) => `(${p.map((v) => texQ(F(v))).join(', ')})`;
    const prompt = x.ctx === 'taxi'
      ? `A taxi fare \\(y\\) (in pounds) for a trip of \\(x\\) miles follows a straight line. A \\(${x.A[0]}\\)-mile trip costs £\\(${x.A[1]}\\) and a \\(${x.B[0]}\\)-mile trip costs £\\(${x.B[1]}\\). Find the equation of the line.`
      : `Find the equation of the line through \\(${P(x.A)}\\) and \\(${P(x.B)}\\). Give it in the form \\(y = mx + c\\).`;
    const dy = F(x.B[1]).sub(F(x.A[1])), dx = F(x.B[0]).sub(F(x.A[0]));
    const lines = [`Gradient: \\(m = \\frac{${texQ(F(x.B[1]))} - ${pm(x.A[1])}}{${texQ(F(x.B[0]))} - ${pm(x.A[0])}} = ${fracStep(dy, dx)}\\)`,
      `Use \\(${P(x.A)}\\) to find \\(c\\): \\(${texQ(F(x.A[1]))} = ${pm(m)} \\times ${pm(x.A[0])} + c\\), so \\(c = ${texQ(c)}\\)`];
    const a = mcAns(m, c);
    return { prompt, answer: a, solution: fin(lines, a.display) };
  },
};

// ------------------------------------------------------------------ B14.intercepts
const gIntercepts = {
  version: 1,
  inputs: '{form: "ymxc"|"std", m?: rational string, c?: int, a?: int, b?: int, k?: int, ctx?: "budget"} — ymxc: y = mx + c; std: a·x + b·y = k',
  draw(L, r) {
    if (L === 1) { const m = int(r, 1, 5); return { form: 'ymxc', m: String(m), c: m * nz(r, -8, 8) }; }
    if (L === 2) return pick(r, () => ({ form: 'ymxc', m: key(fracM(r, 2)), c: nz(r, -9, 9) }), (u) => F(u.c).neg().div(F(u.m)).abs().compare(20) <= 0);
    if (L === 3) return pick(r, () => ({ form: 'std', a: nz(r, -8, 8), b: nz(r, -8, 8), k: nz(r, -24, 24) }), (u) => Math.abs(u.a) !== Math.abs(u.b));
    return pick(r, () => { const a = choose(r, [2, 3, 4, 5, 6]), b = choose(r, [3, 4, 5, 8, 10]); return { form: 'std', ctx: 'budget', a, b, k: a * b * int(r, 2, 6) }; }, (u) => u.a !== u.b);
  },
  build(L, x) {
    let eq, X, Y, lines;
    if (x.form === 'ymxc') {
      const m = F(x.m), c = F(x.c); eq = lineTex(m, c); X = c.neg().div(m); Y = c;
      lines = [`\\(y\\)-intercept: put \\(x = 0\\): \\(y = ${texQ(c)}\\)`, `\\(x\\)-intercept: put \\(y = 0\\): \\(0 = ${termsTex([T(key(m), 'x'), T(key(c))])}\\), so \\(x = ${texQ(X)}\\)`];
    } else {
      eq = stdTex(x.a, x.b, x.k); X = F(x.k, x.a); Y = F(x.k, x.b);
      lines = [`\\(x\\)-intercept: put \\(y = 0\\): \\(${cx(x.a, 'x')} = ${x.k}\\), so \\(x = ${texQ(X)}\\)`, `\\(y\\)-intercept: put \\(x = 0\\): \\(${cx(x.b, 'y')} = ${x.k}\\), so \\(y = ${texQ(Y)}\\)`];
    }
    const val = [[key(X), '0'], ['0', key(Y)]];
    const disp = `(${texQ(X)}, 0),\\ (0, ${texQ(Y)})`;
    const prompt = x.ctx === 'budget'
      ? `A shop spends £\\(${x.k}\\) on \\(x\\) shirts at £\\(${x.a}\\) and \\(y\\) hats at £\\(${x.b}\\): \\(${eq}\\). Find where this line crosses the \\(x\\)-axis and the \\(y\\)-axis (all shirts, or all hats).`
      : `Find where the line \\(${eq}\\) crosses the \\(x\\)-axis and the \\(y\\)-axis.`;
    return { prompt, answer: ans(val, disp, { n: 2 }), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B14.parallel-perp
const gParPerp = {
  version: 1,
  inputs: '{rel: "parallel"|"perpendicular", form: "ymxc"|"std"|"two", m?: rational string, c?: int, a?, b?, k?: int, A?: [int,int], B?: [int,int]}',
  draw(L, r) {
    if (L === 1) return { rel: int(r, 0, 2) ? 'parallel' : 'perpendicular', form: 'ymxc', m: String(int(r, 1, 6)), c: int(r, -9, 9) };
    if (L === 2) return { rel: choose(r, ['parallel', 'perpendicular', 'perpendicular']), form: 'ymxc', m: key(fracM(r, 2)), c: int(r, -9, 9) };
    if (L === 3) return pick(r, () => ({ rel: choose(r, ['parallel', 'perpendicular']), form: 'std', a: nz(r, -8, 8), b: nz(r, -8, 8), k: nz(r, -20, 20) }), (u) => Math.abs(u.a) !== Math.abs(u.b));
    return pick(r, () => ({ rel: 'perpendicular', form: 'two', A: [int(r, -8, 8), int(r, -8, 8)], B: [int(r, -8, 8), int(r, -8, 8)] }), (u) => u.A[0] !== u.B[0] && u.A[1] !== u.B[1]);
  },
  build(L, x) {
    let m, what, lines = [];
    if (x.form === 'ymxc') { m = F(x.m); what = `the line \\(${lineTex(m, x.c)}\\)`; lines.push(`The gradient of \\(${lineTex(m, x.c)}\\) is \\(${texQ(m)}\\)`); }
    else if (x.form === 'std') { m = F(-x.a, x.b); what = `the line \\(${stdTex(x.a, x.b, x.k)}\\)`; lines.push(`Make \\(y\\) the subject: \\(y = ${termsTex([T(key(m), 'x'), T(key(F(x.k, x.b)))])}\\), so its gradient is \\(${texQ(m)}\\)`); }
    else { m = gradOf(x.A, x.B); what = `the line through \\(${pt(x.A)}\\) and \\(${pt(x.B)}\\)`; lines.push(`Gradient of the line: \\(\\frac{${x.B[1]} - ${pm(x.A[1])}}{${x.B[0]} - ${pm(x.A[0])}} = ${fracStep(x.B[1] - x.A[1], x.B[0] - x.A[0])}\\)`); }
    const res = x.rel === 'parallel' ? m : F(-1).div(m);
    lines.push(x.rel === 'parallel' ? `Parallel lines have the same gradient: \\(${texQ(res)}\\)` : `Perpendicular: flip the fraction and change the sign, \\(-\\frac{1}{m}\\): \\(-1 \\div ${pm(m)} = ${texQ(res)}\\)`);
    return { prompt: `Find the gradient of a line ${x.rel} to ${what}.`, answer: ans(key(res), texQ(res)), solution: fin(lines, texQ(res)) };
  },
};

// ------------------------------------------------------------------ B14.plot-line (typed fallback: two points)
const gPlot = {
  version: 1,
  inputs: '{form: "ymxc"|"std", m?: rational string, c?: int, a?, b?, k?: int, xs: [x for A, x for B] (form ymxc), ctx?: "hire"}; std form uses the axis crossings (A on the y-axis, B on the x-axis)',
  draw(L, r) {
    if (L === 1) return { form: 'ymxc', m: String(int(r, 1, 3)), c: int(r, -3, 4), xs: [0, int(r, 1, 3)] };
    if (L === 2) return pick(r, () => { const m = fracM(r, 2); const d = Number(m.d); return { form: 'ymxc', m: key(m), c: int(r, -4, 5), xs: [0, d * choose(r, [1, 2]) * (d === 1 ? int(r, 1, 2) : 1)] }; }, (u) => { const y = F(u.m).mul(u.xs[1]).add(u.c); return y.abs().compare(10) <= 0; });
    if (L === 3) return pick(r, () => { const a = nz(r, -5, 5), b = nz(r, -5, 5); return { form: 'std', a, b, k: a * b * nz(r, -3, 3) }; }, (u) => Math.abs(u.a) !== Math.abs(u.b) && Math.abs(u.k / u.a) <= 10 && Math.abs(u.k / u.b) <= 10);
    const m = choose(r, [2, 3, 4, 5]), c = choose(r, [5, 10, 15, 20]); return { form: 'ymxc', ctx: 'hire', m: String(m), c, xs: [0, int(r, 2, 5)] };
  },
  build(L, x) {
    let A, B, eq, lines;
    if (x.form === 'ymxc') {
      const m = F(x.m); eq = lineTex(m, x.c);
      A = [F(x.xs[0]), m.mul(x.xs[0]).add(x.c)]; B = [F(x.xs[1]), m.mul(x.xs[1]).add(x.c)];
      lines = [`When \\(x = ${x.xs[0]}\\): \\(y = ${pm(m)} \\times ${x.xs[0]} ${x.c < 0 ? '-' : '+'} ${Math.abs(x.c)} = ${texQ(A[1])}\\)`, `When \\(x = ${x.xs[1]}\\): \\(y = ${pm(m)} \\times ${x.xs[1]} ${x.c < 0 ? '-' : '+'} ${Math.abs(x.c)} = ${texQ(B[1])}\\)`];
    } else {
      eq = stdTex(x.a, x.b, x.k); A = [F(0), F(x.k, x.b)]; B = [F(x.k, x.a), F(0)];
      lines = [`On the \\(y\\)-axis \\(x = 0\\): \\(${cx(x.b, 'y')} = ${x.k}\\), so \\(y = ${texQ(A[1])}\\)`, `On the \\(x\\)-axis \\(y = 0\\): \\(${cx(x.a, 'x')} = ${x.k}\\), so \\(x = ${texQ(B[0])}\\)`];
    }
    lines.push(`Plot \\(${pt(A)}\\) and \\(${pt(B)}\\) and draw a straight line through them`);
    const val = { a: A.map((f) => key(f)), b: B.map((f) => key(f)) };
    const disp = `${pt(A)},\\ ${pt(B)}`;
    const nums = [...A, ...B].map((f) => Number(f.valueOf()));
    const fig = { type: 'grid', xMin: Math.min(-2, nums[0], nums[2]) - 1, xMax: Math.max(2, nums[0], nums[2]) + 1, yMin: Math.min(-2, nums[1], nums[3]) - 1, yMax: Math.max(2, nums[1], nums[3]) + 1 };
    if (x.ctx === 'hire') { fig.style = 'frame'; fig.xMin = 0; fig.yMin = 0; fig.xLabel = 'Days'; fig.yLabel = 'Cost (£)'; fig.yStep = 5; }
    const ask = x.form === 'ymxc' ? `the points on it with \\(x = ${x.xs[0]}\\) (A) and \\(x = ${x.xs[1]}\\) (B)` : 'the points where it crosses the \\(y\\)-axis (A) and the \\(x\\)-axis (B)';
    const prompt = x.ctx === 'hire'
      ? `Hiring a mixer costs \\(y\\) pounds for \\(x\\) days, where \\(${eq}\\). To draw the graph, find ${ask}.`
      : `To draw the line \\(${eq}\\), find ${ask}.`;
    return { prompt, answer: ans(val, disp), solution: fin(lines, disp), figure: fig };
  },
};

export const gens = {
  'B14.gradient-2pts': gGrad2, 'B14.gradient-graph': gGradGraph, 'B14.rate': gRate, 'B14.m-and-c': gMC,
  'B14.point-gradient': gPointGrad, 'B14.two-points': gTwoPts, 'B14.intercepts': gIntercepts, 'B14.parallel-perp': gParPerp, 'B14.plot-line': gPlot,
};

// ------------------------------------------------------------------ B14.fp-perpendicular
const fpPerp = {
  version: 1,
  inputs: '{form: "ymxc"|"std", m?: rational string, c?: int, a?, b?, k?: int, P: [int, int]} given line (ymxc: y = mx + c; std: a·x + b·y = k); the answer line is perpendicular to it through P',
  draw(L, r) {
    const P = [nz(r, -6, 6), nz(r, -9, 9)];
    if (L === 1) return { form: 'ymxc', m: String(int(r, 1, 4)), c: nz(r, -6, 6), P: [int(r, 1, 4) * 2, int(r, 1, 9)] };
    if (L === 2) return { form: 'ymxc', m: String(nz(r, -5, 5)), c: nz(r, -9, 9), P };
    if (L === 3) return pick(r, () => ({ form: 'std', a: nz(r, -6, 6), b: nz(r, -6, 6), k: nz(r, -20, 20), P }), (u) => Math.abs(u.a) !== Math.abs(u.b));
    return pick(r, () => ({ form: 'ymxc', m: key(F(nz(r, -5, 5), int(r, 2, 5))), c: nz(r, -9, 9), P }), (u) => F(u.m).d !== 1n);
  },
  build(L, x) {
    const m = x.form === 'ymxc' ? F(x.m) : F(-x.a, x.b); const c0 = x.form === 'ymxc' ? F(x.c) : F(x.k, x.b);
    const eq = x.form === 'ymxc' ? lineTex(m, c0) : stdTex(x.a, x.b, x.k);
    const mp = F(-1).div(m); const [x1, y1] = x.P; const c = F(y1).sub(mp.mul(x1));
    const final = mcAns(mp, c);
    const steps = [
      { prompt: `Find the gradient \\(m\\) and the \\(y\\)-intercept \\(c\\) of \\(${eq}\\).`, subskill: 'B14.m-and-c', answer: mcBoxAns(m, c0) },
      { prompt: `Find the gradient of a line perpendicular to it.`, subskill: 'B14.parallel-perp', answer: ans(key(mp), texQ(mp)) },
      { prompt: `Find the equation of the line with that gradient through \\(${pt(x.P)}\\).`, subskill: 'B14.point-gradient', answer: final },
    ];
    const solution = [`${x.form === 'std' ? `Rearranged, \\(${lineTex(m, c0)}\\): the` : 'The'} gradient of \\(${eq}\\) is \\(${texQ(m)}\\)`,
      `Perpendicular gradient: \\(-1 \\div ${pm(m)} = ${texQ(mp)}\\)`,
      `Through \\(${pt(x.P)}\\): \\(${y1} = ${pm(mp)} \\times ${pm(x1)} + c\\), so \\(c = ${texQ(c)}\\)`, `Answer: \\(${final.display}\\)`];
    return { prompt: `Find the equation of the line through \\(${pt(x.P)}\\) perpendicular to \\(${eq}\\). Give it in the form \\(y = mx + c\\).`, steps, answer: final, solution };
  },
};
export const fullProblems = { 'B14.fp-perpendicular': fpPerp };
