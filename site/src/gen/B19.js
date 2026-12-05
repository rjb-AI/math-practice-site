// B19 Quadratic inequalities and non-linear simultaneous equations (Topic Map v5.1 B19). Contract §3. No calculator.
import { F, key, texQ, gcd } from '../core/num.js';
import { int, choose, pick } from '../core/rng.js';
import { P, ptex, pmath } from './B20.js';
import { ivBetween, ivOutside } from './B22.js';

const ans = (value, display, params) => (params ? { value, display, params } : { value, display });
const fin = (lines, display) => [...lines, `Answer: \\(${display}\\)`];
const nz = (r, lo, hi) => pick(r, () => int(r, lo, hi), (x) => x !== 0);
const OPT = { '<': '<', '<=': '\\le', '>': '>', '>=': '\\ge' };
// (d x − n) factor text for the root n/d, with d > 0
const rootFac = (v) => { const d = Number(v.d), n = Number(v.n) * (v.s < 0n ? -1 : 1); const p = P.lin(d, -n); return { d, n, tex: ptex(p), poly: p }; };
const pointTex = (pt) => `(${texQ(pt[0])}, ${texQ(pt[1])})`;
const ptsDisp = (pts) => pts.map(pointTex).join('\\text{ and }');
const ptsVal = (pts) => pts.map((p) => [key(p[0]), key(p[1])]);
const yLine = (m, c) => `y = ${ptex(P.of([c, m]))}`;

// ------------------------------------------------------------------ B19.quad-ineq
// s·(p1 x − q1)(p2 x − q2) (op) 0, shown factored, expanded, or with the constant moved across; roots q1/p1 < q2/p2
function qiPoly(x) { return P.scale(P.mul(P.lin(x.f[0][0], -x.f[0][1]), P.lin(x.f[1][0], -x.f[1][1])), x.s); }
function qiRoots(x) { const a = F(x.f[0][1], x.f[0][0]), b = F(x.f[1][1], x.f[1][0]); return a.compare(b) < 0 ? [a, b] : [b, a]; }
function qiAnswer(lead, op, lo, hi) { // lead > 0: '<' between; flips when lead < 0
  const less = op === '<' || op === '<=', closed = op.endsWith('=');
  const between = lead > 0 ? less : !less;
  return { between, iv: between ? ivBetween(lo, hi, closed) : ivOutside(lo, hi, closed) };
}
const facTexQI = (x) => { const fs = x.f.map(([p, q]) => `(${ptex(P.lin(p, -q))})`).join(''); return x.s === 1 ? fs : x.s === -1 ? `-${fs}` : `${x.s}${fs}`; };
const gQuadIneq = {
  version: 1,
  inputs: '{s: int (±1, ±2, ±3), f: [[p1, q1], [p2, q2]] (factors p·x − q, p ≥ 1, roots q/p distinct), op: "<"|"<="|">"|">=", form: "factored"|"expanded"|"moved"|"ball", u?: int, h?: int}; inequality s(p1x − q1)(p2x − q2) op 0 (form "moved": the constant term is shown on the right; form "ball": h = u·t − 5t² op h0 with roots t, see spec)',
  draw(L, r) {
    const op = choose(r, ['<', '<=', '>', '>=']);
    const ints = (lo, hi) => pick(r, () => [int(r, lo, hi), int(r, lo, hi)], (v) => v[0] !== v[1]);
    if (L === 1) { const [a, b] = ints(-6, 9); return { s: 1, f: [[1, a], [1, b]], op, form: 'factored' }; }
    if (L === 2) {
      const [a, b] = ints(-7, 9); const s = choose(r, [1, 1, 1, 2, 3]);
      return pick(r, () => ({ s, f: [[1, a], [1, b]], op, form: choose(r, ['expanded', 'expanded', 'moved']) }), (x) => x.form !== 'moved' || a * b !== 0);
    }
    const l3 = () => pick(r, () => {
      const s = choose(r, [-1, -1, -2, -3, 1, 2]); const p1 = choose(r, [1, 1, 2, 3]); const q1 = nz(r, -7, 7);
      return { s, f: [[p1, q1], [1, int(r, -6, 7)]], op, form: choose(r, ['expanded', 'moved']) };
    }, (x) => gcd(x.f[0][0], x.f[0][1]) === 1 && !qiRoots(x)[0].equals(qiRoots(x)[1]) && (x.s < 0 || x.f[0][0] > 1) && (x.form !== 'moved' || !qiPoly(x)[0].equals(0)));
    if (L === 3) return l3();
    if (int(r, 0, 2) > 0) return l3();
    // L4 context: a ball thrown up at u m/s has height h = u t − 5t²; when is it above (at least) h0?
    const t1 = int(r, 1, 3), t2 = t1 + int(r, 1, 4);
    return { s: -5, f: [[1, t1], [1, t2]], op: choose(r, ['>', '>=']), form: 'ball' };
  },
  build(L, x) {
    const poly = qiPoly(x); const [lo, hi] = qiRoots(x); const lead = x.s * x.f[0][0] * x.f[1][0];
    const { between, iv } = qiAnswer(lead, x.op, lo, hi);
    let prompt; const lines = [];
    const v = x.form === 'ball' ? 't' : 'x';
    if (x.form === 'factored') prompt = `Solve \\(${facTexQI(x)} ${OPT[x.op]} 0\\).`;
    else if (x.form === 'expanded') prompt = `Solve \\(${ptex(poly)} ${OPT[x.op]} 0\\).`;
    else if (x.form === 'moved') prompt = `Solve \\(${ptex(P.add(poly, [poly[0].neg()]))} ${OPT[x.op]} ${texQ(poly[0].neg())}\\).`;
    else {
      const u = 5 * (x.f[0][1] + x.f[1][1]), h0 = 5 * x.f[0][1] * x.f[1][1];
      prompt = `A ball is thrown straight up. Its height after \\(t\\) seconds is \\(h = ${u}t - 5t^{2}\\) metres. For which times is the ball ${x.op === '>' ? 'higher than' : 'at a height of at least'} \\(${h0}\\) m? Give your answer as an interval.`;
      lines.push(`Write it as an inequality: \\(${u}t - 5t^{2} ${OPT[x.op]} ${h0}\\), so \\(-5t^{2} + ${u}t - ${h0} ${OPT[x.op]} 0\\)`);
    }
    if (x.form === 'moved') lines.push(`Move everything to one side: \\(${ptex(poly)} ${OPT[x.op]} 0\\)`);
    if (x.form !== 'factored') lines.push(`Factorise: \\(${facTexQI(x).replace(/x/g, v)} ${OPT[x.op]} 0\\)`);
    lines.push(`The critical values are \\(${v} = ${texQ(lo)}\\) and \\(${v} = ${texQ(hi)}\\)`);
    const shape = lead > 0 ? '∪-shaped' : '∩-shaped';
    const want = x.op.startsWith('<') ? 'below' : 'above';
    lines.push(`The graph is ${shape}, so it is ${want} the axis ${between ? 'between the roots' : 'outside the roots'}`);
    return { prompt, answer: ans(iv.value, iv.display), solution: fin(lines, iv.display) };
  },
};

// ------------------------------------------------------------------ B19.quad-ineq-graph
const gQuadIneqGraph = {
  version: 1,
  inputs: '{a: int (±1), r1: int, r2: int (r1 < r2), k: int, op: "<"|"<="|">"|">="}; the graph shows y = f(x) = a(x − r1)(x − r2) + k; solve f(x) op k',
  draw(L, r) {
    const op = L === 1 ? choose(r, ['<', '>']) : choose(r, ['<', '<=', '>', '>=']);
    return pick(r, () => { const r1 = int(r, -5, 4), r2 = r1 + int(r, 2, 6); return { a: L >= 3 && int(r, 0, 1) ? -1 : 1, r1, r2, k: L === 4 ? nz(r, -4, 4) : 0, op }; }, (x) => x.r2 <= 7 && (x.r2 - x.r1) ** 2 / 4 <= 9);
  },
  build(L, x) {
    const f = (t) => x.a * (t - x.r1) * (t - x.r2) + x.k;
    const xMin = Math.min(x.r1 - 2, -1), xMax = Math.max(x.r2 + 2, 1);
    const vy = f((x.r1 + x.r2) / 2);
    const ys = [f(xMin), f(xMax), vy, x.k, 0];
    let yMin = Math.floor(Math.min(...ys)) - 1, yMax = Math.ceil(Math.max(...ys)) + 1;
    yMin = Math.max(yMin, -12); yMax = Math.min(yMax, 12); if (yMin > -1) yMin = -1; if (yMax < 1) yMax = 1;
    // sample the curve only where it stays on the grid
    const pts = [];
    for (let i = 0; i <= 120; i++) { const t = xMin + ((xMax - xMin) * i) / 120; const y = f(t); if (y >= yMin - 0.001 && y <= yMax + 0.001) pts.push([Math.round(t * 1000) / 1000, Math.round(y * 1000) / 1000]); }
    const figure = { type: 'grid', xMin, xMax, yMin, yMax, xStep: 1, yStep: (yMax - yMin) > 16 ? 2 : 1,
      curves: [{ points: pts, label: 'y = f(x)' }], points: [{ x: x.r1, y: x.k }, { x: x.r2, y: x.k }],
      ...(x.k !== 0 ? { lines: [{ m: 0, c: x.k, dashed: true, label: `y = ${x.k < 0 ? '−' + -x.k : x.k}` }] } : {}) };
    const { between, iv } = qiAnswer(x.a, x.op, F(x.r1), F(x.r2));
    const level = x.k === 0 ? 'the x-axis' : `the line \\(y = ${x.k}\\)`;
    const prompt = `The graph of \\(y = f(x)\\) is shown. Use the graph to solve \\(f(x) ${OPT[x.op]} ${x.k}\\). Give your answer in interval notation.`;
    const lines = [`The curve meets ${level} at \\(x = ${x.r1}\\) and \\(x = ${x.r2}\\) (read the \\(x\\)-values)`,
      `\\(f(x) ${OPT[x.op]} ${x.k}\\) where the curve is ${x.op.startsWith('<') ? 'below' : 'above'} ${level}${x.op.endsWith('=') ? ' or on it' : ''}: ${between ? 'between' : 'outside'} these \\(x\\)-values`];
    return { prompt, answer: ans(iv.value, iv.display), solution: fin(lines, iv.display), figure };
  },
};

// ------------------------------------------------------------------ B19.line-quadratic
// curve y = a x² + b x + c, line y = m x + k (or written as αx + βy = γ at L4); meets where a x² + (b − m) x + (c − k) = 0
export function lqPoints(x) {
  const A = F(x.a), B = F(x.b - x.m), C = F(x.c - x.k);
  const D = B.mul(B).sub(A.mul(C).mul(4));
  if (D.s < 0n) return []; const sq = isqF(D); if (!sq) throw new Error('line-quadratic: irrational');
  const xs = [B.neg().sub(sq).div(A.mul(2)), B.neg().add(sq).div(A.mul(2))].filter((v, i, arr) => i === 0 || !v.equals(arr[0]));
  return xs.sort((u, w) => u.compare(w)).map((t) => [t, F(x.m).mul(t).add(x.k)]);
}
function isqF(q) { const s = (n) => { let r = BigInt(Math.floor(Math.sqrt(Number(n)))); while (r * r > n) r--; while ((r + 1n) * (r + 1n) <= n) r++; return r * r === n ? r : null; };
  const a = s(q.n), b = s(q.d); return a === null || b === null ? null : F(a).div(F(b)); }
const lineGeneral = (x) => { // the line as αx + βy = γ text (L4): β·y = β(m x + k)
  const b = x.beta; const lhs = P.of([0, -b * x.m]); const xs = ptex(lhs); return `${xs === '0' ? '' : xs + ' '}${b > 0 ? '+' : '-'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}y = ${b * x.k}`.replace(/^\+ /, '').replace(/^- /, '-'); };
const gLineQuad = {
  version: 1,
  inputs: '{a, b, c, m, k: int, beta?: int} (curve y = ax² + bx + c, line y = mx + k; with beta the line is shown as −β·m·x + β·y = β·k); answer the meeting points (x, y)',
  draw(L, r) {
    const mk = (a, x1, x2, m, k) => ({ a, b: m - a * (x1 + x2), c: k + a * x1 * x2, m, k }); // a(x − x1)(x − x2) = 0 after subtracting the line
    if (L === 1) return pick(r, () => { const x1 = int(r, 0, 5), x2 = int(r, 0, 5); return mk(1, x1, x2, int(r, 0, 1) ? 0 : int(r, 1, 3), int(r, 0, 6)); }, (x) => lqPoints(x).length === 2);
    if (L === 2) return pick(r, () => mk(1, int(r, -5, 5), int(r, -5, 5), nz(r, -4, 4), int(r, -6, 6)), (x) => lqPoints(x).length === 2);
    const l3 = () => pick(r, () => {
      const t = int(r, 0, 3);
      if (t === 0) { const x1 = int(r, -4, 4); return mk(1, x1, x1, nz(r, -4, 4), int(r, -6, 6)); } // a tangent: one point
      const a = choose(r, [2, 3, -1, -2]); const x1 = int(r, -4, 4); const n = nz(r, -7, 7);
      // second root n/a so the coefficients stay whole: a(x − x1)(x − n/a) = (x − x1)(a x − n)
      const m = nz(r, -4, 4), k = int(r, -6, 6);
      return { a, b: m - (a * x1 + n), c: k + x1 * n, m, k };
    }, (x) => lqPoints(x).length >= 1 && Math.abs(x.b) <= 20 && Math.abs(x.c) <= 30);
    if (L === 3) return l3();
    const base = int(r, 0, 1) ? l3() : mk(1, int(r, -5, 5), int(r, -5, 5), nz(r, -4, 4), int(r, -6, 6));
    return { ...base, beta: choose(r, [1, 1, 2, -1]) };
  },
  build(L, x) {
    const pts = lqPoints(x); const curve = `y = ${ptex(P.of([x.c, x.b, x.a]))}`;
    const line = x.beta ? lineGeneral(x) : yLine(x.m, x.k);
    const lines = [];
    if (x.beta) lines.push(`Rearrange the line: \\(${yLine(x.m, x.k)}\\)`);
    const q = P.of([x.c - x.k, x.b - x.m, x.a]);
    lines.push(x.m === 0 && x.k === 0 ? `The line \\(y = 0\\) is the \\(x\\)-axis, so solve \\(${ptex(q)} = 0\\)` : `Set the curve equal to the line: \\(${ptex(P.of([x.c, x.b, x.a]))} = ${ptex(P.of([x.k, x.m]))}\\), so \\(${ptex(q)} = 0\\)`);
    lines.push(pts.length === 1 ? `This is a perfect square: one root, \\(x = ${texQ(pts[0][0])}\\) (the line is a tangent)` : `Solve: \\(x = ${texQ(pts[0][0])}\\) or \\(x = ${texQ(pts[1][0])}\\)`);
    lines.push(`Put each \\(x\\) into the line \\(${yLine(x.m, x.k)}\\): ${pts.map((p) => `\\(y = ${texQ(p[1])}\\)`).join(' and ')}`);
    const disp = ptsDisp(pts);
    return { prompt: `Find the coordinates of every point where the line \\(${line}\\) meets the curve \\(${curve}\\).`,
      answer: ans(ptsVal(pts), disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B19.line-circle
const LATTICE = [2, 5, 8, 10, 13, 17, 18, 20, 25, 26, 29, 34, 37, 40, 41, 45, 50, 52, 53, 58, 61, 65];
const latticePts = (R2) => { const out = []; for (let a = -8; a <= 8; a++) for (let b = -8; b <= 8; b++) if (a * a + b * b === R2) out.push([a, b]); return out; };
export function lcPoints(x) { // x² + y² = R2, line y = m x + k
  const A = 1 + x.m * x.m, B = 2 * x.m * x.k, C = x.k * x.k - x.R2; const D = B * B - 4 * A * C;
  if (D < 0) return []; const s = Math.round(Math.sqrt(D)); if (s * s !== D) throw new Error('line-circle: irrational');
  const xs = [F(-B - s, 2 * A), F(-B + s, 2 * A)].filter((v, i, arr) => i === 0 || !v.equals(arr[0]));
  return xs.map((t) => [t, F(x.m).mul(t).add(x.k)]);
}
const gLineCircle = {
  version: 1,
  inputs: '{R2: int (r²), m: int, k: int, form?: "y"|"sum"} (circle x² + y² = R2, line y = mx + k; form "sum" shows the line as x + y = k when m = −1); answer the meeting points',
  draw(L, r) {
    const r2s = L === 1 ? [2, 5, 10, 13, 25] : L === 2 ? [5, 10, 13, 17, 20, 25, 26, 29] : LATTICE;
    return pick(r, () => {
      const R2 = choose(r, r2s); const ps = latticePts(R2); const P1 = choose(r, ps);
      let P2 = choose(r, ps);
      if (L >= 3 && int(r, 0, 4) === 0) P2 = P1; // tangent at P1 (needs an integer gradient −x/y)
      let m, k;
      if (P1[0] === P2[0] && P1[1] === P2[1]) { if (P1[1] === 0 || P1[0] % P1[1] !== 0) return null; m = -P1[0] / P1[1]; k = P1[1] - m * P1[0]; }
      else { if (P1[0] === P2[0] || (P2[1] - P1[1]) % (P2[0] - P1[0]) !== 0) return null; m = (P2[1] - P1[1]) / (P2[0] - P1[0]); k = P1[1] - m * P1[0]; }
      const form = L >= 3 && m === -1 && int(r, 0, 1) ? 'sum' : 'y';
      return { R2, m, k, form };
    }, (x) => x !== null && Math.abs(x.m) <= (L === 1 ? 1 : 3) && (L > 1 || x.m !== 0 || true) && Math.abs(x.k) <= 12 && lcPoints(x).length >= (L <= 2 ? 2 : 1));
  },
  build(L, x) {
    const pts = lcPoints(x).sort((u, w) => u[0].compare(w[0]));
    const line = x.form === 'sum' ? `x + y = ${x.k}` : yLine(x.m, x.k);
    const A = 1 + x.m * x.m, B = 2 * x.m * x.k, C = x.k * x.k - x.R2;
    const g = Math.abs(gcd(gcd(A, B), C)) || 1;
    const lines = [];
    if (x.form === 'sum') lines.push(`Rearrange the line: \\(${yLine(x.m, x.k)}\\)`);
    const yt = ptex(P.of([x.k, x.m]));
    lines.push(`Substitute into the circle: \\(x^{2} + ${x.m === 0 && x.k >= 0 ? `${x.k}^{2}` : `(${yt})^{2}`} = ${x.R2}\\)`);
    lines.push(`Expand and collect: \\(${ptex(P.of([C, B, A]))} = 0\\)${g > 1 ? `, so \\(${ptex(P.of([C / g, B / g, A / g]))} = 0\\)` : ''}`);
    lines.push(pts.length === 1 ? `One repeated root, \\(x = ${texQ(pts[0][0])}\\): the line is a tangent` : `Solve: \\(x = ${texQ(pts[0][0])}\\) or \\(x = ${texQ(pts[1][0])}\\)`);
    lines.push(`Use \\(${yLine(x.m, x.k)}\\): ${pts.map((p) => `\\(x = ${texQ(p[0])}\\) gives \\(y = ${texQ(p[1])}\\)`).join('; ')}`);
    const disp = ptsDisp(pts);
    return { prompt: `Find the coordinates of every point where the line \\(${line}\\) meets the circle \\(x^{2} + y^{2} = ${x.R2}\\).`, answer: ans(ptsVal(pts), disp), solution: fin(lines, disp) };
  },
};

// ------------------------------------------------------------------ B19.tangency
const TOPT = ['crosses at two points', 'touches at one point', 'does not meet'];
const gTangency = {
  version: 1,
  inputs: '{curve: "quad", a, b, c, m, k} (curve y = ax² + bx + c, line y = mx + k) | {curve: "circle", R2, m, k} (x² + y² = R2) | {curve: "findk", b, c, m} (L4: find k so y = mx + k is a tangent to y = x² + bx + c; options are numbers)',
  draw(L, r) {
    if (L === 4) return pick(r, () => ({ curve: 'findk', b: nz(r, -8, 8), c: int(r, -6, 9), m: nz(r, -6, 6) }), (x) => (x.b - x.m) % 2 === 0 && x.b !== x.m && (x.b * x.b) % 4 === 0 && findkOpts(x).length === 4);
    const target = int(r, 0, 2); // 0 two, 1 tangent, 2 miss: spread the answers evenly
    if (L === 3 && int(r, 0, 1)) return pick(r, () => ({ curve: 'circle', R2: choose(r, [4, 5, 8, 9, 10, 13, 16, 18, 20, 25]), m: int(r, -3, 3), k: int(r, -8, 8) }), (x) => discOf(x) === 0 ? target === 1 : discOf(x) > 0 ? target === 0 : target === 2);
    return pick(r, () => {
      const a = L === 1 ? 1 : L === 2 ? choose(r, [1, 1, 2, -1]) : choose(r, [1, 2, 3, -1, -2]);
      const m = L === 1 ? 0 : nz(r, -5, 5);
      if (target === 1) { const x1 = int(r, -4, 4); const k = int(r, -6, 6); const b = m - 2 * a * x1; return { curve: 'quad', a, b, c: k + a * x1 * x1, m, k }; }
      return { curve: 'quad', a, b: L === 1 ? 0 : int(r, -6, 6), c: int(r, -6, 6), m, k: int(r, -8, 8) };
    }, (x) => (target === 1 ? discOf(x) === 0 : target === 0 ? discOf(x) > 0 : discOf(x) < 0) && Math.abs(x.b) <= 12 && Math.abs(x.c) <= 25);
  },
  build(L, x) {
    if (x.curve === 'findk') {
      const opts = findkOpts(x); const k = trueK(x);
      const B = x.b - x.m;
      return { prompt: `The line \\(y = ${ptex(P.of([0, x.m]))} + k\\) is a tangent to the curve \\(y = ${ptex(P.of([x.c, x.b, 1]))}\\). Which is the value of \\(k\\)?`,
        answer: ans(String(k), String(k), { options: opts.map(String) }),
        solution: fin([`Set them equal and collect: \\(${ptex(P.of([0, B, 1]))} + (${x.c} - k) = 0\\)`,
          `A tangent touches once, so the discriminant is 0: \\(${B < 0 ? `(${B})` : B}^{2} - 4(${x.c} - k) = 0\\)`,
          `\\(${B * B} = 4(${x.c} - k)\\), so \\(${x.c} - k = ${B * B / 4}\\) and \\(k = ${k}\\)`], `k = ${k}`) };
    }
    const d = discOf(x); const ansT = d > 0 ? TOPT[0] : d === 0 ? TOPT[1] : TOPT[2];
    let prompt; const lines = [];
    if (x.curve === 'quad') {
      prompt = `Does the line \\(${yLine(x.m, x.k)}\\) cross, touch or miss the curve \\(y = ${ptex(P.of([x.c, x.b, x.a]))}\\)?`;
      const A = x.a, B = x.b - x.m, C = x.c - x.k;
      lines.push(`Set them equal and collect: \\(${ptex(P.of([C, B, A]))} = 0\\)`, `Discriminant: \\(b^{2} - 4ac = ${B < 0 ? `(${B})` : B}^{2} - 4 \\times ${A < 0 ? `(${A})` : A} \\times ${C < 0 ? `(${C})` : C} = ${d}\\)`);
    } else {
      prompt = `Does the line \\(${yLine(x.m, x.k)}\\) cross, touch or miss the circle \\(x^{2} + y^{2} = ${x.R2}\\)?`;
      const A = 1 + x.m * x.m, B = 2 * x.m * x.k, C = x.k * x.k - x.R2;
      lines.push(`Substitute the line into the circle and collect: \\(${ptex(P.of([C, B, A]))} = 0\\)`, `Discriminant: \\(${B < 0 ? `(${B})` : B}^{2} - 4 \\times ${A} \\times ${C < 0 ? `(${C})` : C} = ${d}\\)`);
    }
    lines.push(d > 0 ? 'Positive, so two roots: it crosses at two points' : d === 0 ? 'Zero, so one repeated root: it touches (a tangent)' : 'Negative, so no real roots: it does not meet');
    return { prompt, answer: ans(ansT, ansT, { options: TOPT }), solution: fin(lines, `\\text{${ansT}}`) };
  },
};
function discOf(x) {
  if (x.curve === 'circle') { const A = 1 + x.m * x.m, B = 2 * x.m * x.k, C = x.k * x.k - x.R2; return B * B - 4 * A * C; }
  const A = x.a, B = x.b - x.m, C = x.c - x.k; return B * B - 4 * A * C;
}
const trueK = (x) => x.c - (x.b - x.m) ** 2 / 4;
function findkOpts(x) { // the right k, the original-coefficients mistake, the sign slip, and the wrong-sign square
  const k = trueK(x); const set = [k, x.c - (x.b * x.b) / 4, x.c + (x.b - x.m) ** 2 / 4, k + (x.b - x.m) ** 2 / 2 + 1];
  const u = [...new Set(set)]; return u.length === 4 ? u.sort((a, b) => a - b) : [];
}

export const gens = { 'B19.quad-ineq': gQuadIneq, 'B19.quad-ineq-graph': gQuadIneqGraph, 'B19.line-quadratic': gLineQuad, 'B19.line-circle': gLineCircle, 'B19.tangency': gTangency };

// ------------------------------------------------------------------ B19.fp-line-circle
const fpLineCircle = {
  version: 1,
  inputs: '{R2: int, m: int (≠ 0), k: int} (line y = mx + k meets x² + y² = R2 at two lattice points)',
  draw(L, r) {
    const r2s = L <= 2 ? [5, 10, 13, 25] : LATTICE;
    return pick(r, () => { const R2 = choose(r, r2s); const ps = latticePts(R2); const P1 = choose(r, ps), P2 = choose(r, ps);
      if (P1[0] === P2[0] || (P2[1] - P1[1]) % (P2[0] - P1[0]) !== 0) return null; const m = (P2[1] - P1[1]) / (P2[0] - P1[0]); return { R2, m, k: P1[1] - m * P1[0] }; },
    (x) => x !== null && x.m !== 0 && Math.abs(x.m) <= (L <= 2 ? 1 : 3) && x.k !== 0 && lcPoints(x).length === 2);
  },
  build(L, x) {
    const pts = lcPoints(x).sort((u, w) => u[0].compare(w[0]));
    const A = 1 + x.m * x.m, B = 2 * x.m * x.k, C = x.k * x.k - x.R2; const g = Math.abs(gcd(gcd(A, B), C));
    const red = P.of([C / g, B / g, A / g]); const monic = A / g === 1;
    const qv = pmath(red); const yt = ptex(P.of([x.k, x.m]));
    const steps = [
      { prompt: `Substitute \\(y = ${yt}\\) into \\(x^{2} + y^{2} = ${x.R2}\\). Expand, collect the terms on one side and divide by any common factor. Enter the left side of the equation ${monic ? '\\(x^{2} + bx + c = 0\\)' : '\\(ax^{2} + bx + c = 0\\)'}.`, subskill: 'B19.line-circle',
        answer: ans(qv, ptex(red), { type: 'expression', expanded: true }) },
      { prompt: `Solve \\(${ptex(red)} = 0\\).`, subskill: 'B18.factor-solve', answer: ans(pts.map((p) => key(p[0])), pts.map((p) => `x = ${texQ(p[0])}`).join('\\text{ or }')) },
      ...pts.map((p) => ({ prompt: `Substitute \\(x = ${texQ(p[0])}\\) into \\(y = ${yt}\\). Find \\(y\\).`, subskill: 'B11.substitute', answer: ans(key(p[1]), texQ(p[1])) })),
    ];
    const disp = ptsDisp(pts);
    return { prompt: `Find where the line \\(${yLine(x.m, x.k)}\\) meets the circle \\(x^{2} + y^{2} = ${x.R2}\\).`, steps, answer: ans(ptsVal(pts), disp, { type: 'list', unordered: true, items: { type: 'point' } }),
      solution: [`Substitute: \\(x^{2} + (${yt})^{2} = ${x.R2}\\)`, `Collect: \\(${ptex(red)} = 0\\)`, `Solve: \\(${pts.map((p) => `x = ${texQ(p[0])}`).join('\\text{ or }')}\\)`,
        `Find each \\(y\\) from the line: ${pts.map((p) => `\\(${pointTex(p)}\\)`).join(' and ')}`, `Answer: \\(${disp}\\)`] };
  },
};
export const fullProblems = { 'B19.fp-line-circle': fpLineCircle };
