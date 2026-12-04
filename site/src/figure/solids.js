// 3D solids in one fixed oblique (cabinet) view: receding edges go up and to the right at 35°, half length.
// Hidden edges are dashed. Cones and pyramids label vertical height and slant height separately.
import { Fig, FigureError, C, W, fmt, add, sub, mul, norm, mid, centroid, signedArea, fitTransform, DIRS8, markAngle, arcPts, r2, rad } from './core.js';

const K = 0.5, ALPHA = rad(35);
const proj = (p) => [p[0] + p[2] * K * Math.cos(ALPHA), p[1] + p[2] * K * Math.sin(ALPHA)];
const VIEW = [-K * Math.cos(ALPHA), -K * Math.sin(ALPHA), 1];
const v3 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] };
const pos = (T, v, name) => { if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) throw new FigureError(T, `${name} must be a number greater than 0 (got ${JSON.stringify(v)})`); return v; };
const L = (v) => (v === undefined || v === null ? '' : typeof v === 'number' ? fmt(v) : String(v));
const DASH = '6 5';

// Draw a convex polyhedron; returns screen points of its vertices.
function polyhedron(fig, V, faces, tf) {
  const c3 = V.reduce((s, p) => [s[0] + p[0] / V.length, s[1] + p[1] / V.length, s[2] + p[2] / V.length], [0, 0, 0]);
  const vis = faces.map((f) => {
    let n = v3.cross(v3.sub(V[f[1]], V[f[0]]), v3.sub(V[f[2]], V[f[0]]));
    const fc = f.reduce((s, i) => [s[0] + V[i][0] / f.length, s[1] + V[i][1] / f.length, s[2] + V[i][2] / f.length], [0, 0, 0]);
    if (v3.dot(n, v3.sub(fc, c3)) < 0) n = n.map((x) => -x);
    return v3.dot(n, VIEW) < -1e-9;
  });
  const edges = new Map();
  faces.forEach((f, fi) => f.forEach((a, k) => { const b = f[(k + 1) % f.length]; const key = a < b ? `${a},${b}` : `${b},${a}`; if (!edges.has(key)) edges.set(key, []); edges.get(key).push(fi); }));
  const P = V.map((p) => tf(proj(p)));
  faces.forEach((f, fi) => { if (vis[fi]) fig.poly(f.map((i) => P[i]), { closed: true, fill: C.blue, fillOpacity: 0.1, noStroke: true }); });
  for (const [key, fs] of edges) { const [a, b] = key.split(',').map(Number); const hidden = fs.every((fi) => !vis[fi]); fig.line(P[a], P[b], { width: hidden ? 1.6 : 2.5, dash: hidden ? DASH : null, obstacle: true }); }
  return P;
}
const edgeLabel = (fig, a, b, text, cen, o = {}) => {
  if (!text) return; const d = norm(sub(b, a)); let n = [-d[1], d[0]]; const m = mid(a, b);
  if ((m[0] - cen[0]) * n[0] + (m[1] - cen[1]) * n[1] < 0) n = mul(n, -1);
  fig.label(text, m, { dirs: [n, ...DIRS8], dist: 5, pri: 3, color: o.color || C.yellow });
};

export function solid3d(s) {
  const T = 'solid3d'; const kind = s.solid; const fig = new Fig(T, s); const lab = s.labels || {};
  const desc = [];
  if (kind === 'cuboid' || kind === 'prism') {
    let sec, len;
    if (kind === 'cuboid') { const w = pos(T, s.width, 'width'), h = pos(T, s.height, 'height'); len = pos(T, s.depth, 'depth'); sec = [[0, 0], [w, 0], [w, h], [0, h]]; }
    else {
      len = pos(T, s.length, 'length'); sec = s.section;
      if (!Array.isArray(sec) || sec.length < 3) throw new FigureError(T, 'prism needs section: a list of 3+ [x, y] corners (the end face)');
      if (Math.abs(signedArea(sec)) < 1e-9) throw new FigureError(T, 'prism section has zero area');
      const sg = Math.sign(signedArea(sec));
      for (let i = 0; i < sec.length; i++) { const a = sec[i], b = sec[(i + 1) % sec.length], c = sec[(i + 2) % sec.length]; const cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (cr * sg < -1e-9) throw new FigureError(T, 'prism section must be convex (MVP)'); }
    }
    const n = sec.length; const V = [...sec.map((p) => [p[0], p[1], 0]), ...sec.map((p) => [p[0], p[1], len])];
    const faces = [sec.map((_, i) => i), sec.map((_, i) => n + i), ...sec.map((_, i) => [i, (i + 1) % n, n + (i + 1) % n, n + i])];
    const all = V.map(proj); const { T: tf } = fitTransform(all, { padX: 60, top: 40, maxH: 220 });
    const P = polyhedron(fig, V, faces, tf); const cen = centroid(P);
    if (kind === 'cuboid') {
      edgeLabel(fig, P[0], P[1], L(lab.width), cen); edgeLabel(fig, P[0], P[3], L(lab.height), cen); edgeLabel(fig, P[1], P[n + 1], L(lab.depth), cen);
      if (lab.diagonal !== undefined) { fig.line(P[0], P[n + 2], { color: C.orange, width: 2.5, dash: '8 4' }); fig.label(L(lab.diagonal), mid(P[0], P[n + 2]), { dirs: [[-0.7, -0.7], [0.7, 0.7], ...DIRS8], dist: 4, color: C.orange, pri: 2 }); }
      desc.push(`Cuboid${lab.width !== undefined ? `, width ${L(lab.width)}` : ''}${lab.height !== undefined ? `, height ${L(lab.height)}` : ''}${lab.depth !== undefined ? `, depth ${L(lab.depth)}` : ''}.`);
      if (lab.diagonal !== undefined) desc.push(`A diagonal through the inside from one corner to the opposite corner is labelled ${L(lab.diagonal)}.`);
    } else {
      (lab.sides || []).forEach((t, i) => edgeLabel(fig, P[i], P[(i + 1) % n], L(t), cen));
      // label the length on the receding edge nearest the bottom right
      let best = 0; for (let i = 0; i < n; i++) if (sec[i][0] - sec[i][1] > sec[best][0] - sec[best][1]) best = i;
      edgeLabel(fig, P[best], P[n + best], L(lab.length), cen);
      if (lab.altitude !== undefined) {
        let top = 0; sec.forEach((p, i) => { if (p[1] > sec[top][1]) top = i; }); const ymin = Math.min(...sec.map((p) => p[1]));
        const foot = tf(proj([sec[top][0], ymin, 0])); fig.line(P[top], foot, { width: 2, dash: DASH, color: C.orange });
        markAngle(fig, foot, add(foot, [10, 0]), P[top], '', { right: true });
        fig.label(L(lab.altitude), mid(P[top], foot), { dirs: [[-1, 0], [1, 0], ...DIRS8], dist: 5, color: C.orange, pri: 2 });
      }
      desc.push(`Prism with a ${n}-sided end face${lab.sides ? ` (sides ${lab.sides.filter((x) => x !== undefined && x !== '').map(L).join(', ')})` : ''}${lab.length !== undefined ? `, length ${L(lab.length)}` : ''}.`);
      if (lab.altitude !== undefined) desc.push(`The height of the end face is ${L(lab.altitude)}.`);
    }
    desc.push('Hidden edges are dashed.');
  } else if (kind === 'pyramid') {
    const w = pos(T, s.width, 'width'), dpt = pos(T, s.depth ?? s.width, 'depth'), h = pos(T, s.height, 'height');
    const V = [[0, 0, 0], [w, 0, 0], [w, 0, dpt], [0, 0, dpt], [w / 2, h, dpt / 2]];
    const faces = [[0, 1, 2, 3], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]];
    const { T: tf } = fitTransform(V.map(proj), { padX: 60, top: 40, maxH: 220 });
    const P = polyhedron(fig, V, faces, tf); const cen = centroid(P);
    edgeLabel(fig, P[0], P[1], L(lab.width), cen); edgeLabel(fig, P[1], P[2], L(lab.depth), cen);
    const base = tf(proj([w / 2, 0, dpt / 2]));
    if (lab.height !== undefined) {
      fig.line(P[4], base, { width: 2, dash: DASH, color: C.orange }); markAngle(fig, base, tf(proj([w, 0, dpt / 2])), P[4], '', { right: true, reflex: false });
      fig.label(L(lab.height), mid(P[4], base), { dirs: [[-1, 0], [-0.7, 0.7], ...DIRS8], dist: 5, color: C.orange, pri: 2 });
    }
    if (lab.slant !== undefined) { const m = tf(proj([w, 0, dpt / 2])); fig.line(P[4], m, { width: 2, color: C.blue }); fig.label(L(lab.slant), mid(P[4], m), { dirs: [[1, 0], [0.7, -0.7], [0.7, 0.7], ...DIRS8], dist: 5, color: C.blue, pri: 2 }); }
    desc.push(`Pyramid with a ${w === dpt ? 'square' : 'rectangular'} base${lab.width !== undefined ? ` ${L(lab.width)}` : ''}${lab.depth !== undefined ? ` by ${L(lab.depth)}` : ''}.`);
    if (lab.height !== undefined) desc.push(`Vertical height (dashed, from the top straight down to the centre of the base): ${L(lab.height)}.`);
    if (lab.slant !== undefined) desc.push(`Slant height (up the middle of the front face): ${L(lab.slant)}.`);
    desc.push('Hidden edges are dashed.');
  } else if (kind === 'cylinder' || kind === 'cone') {
    const r = pos(T, s.radius, 'radius'), h = pos(T, s.height, 'height');
    const k = Math.min(200 / (2 * r), 200 / h); const R = r * k, H = h * k, ry = R * 0.32; const cx = W / 2, yb = 40 + H + (kind === 'cylinder' ? ry : 0);
    const ell = (y, back) => `M${r2(cx - R)} ${r2(y)}A${r2(R)} ${r2(ry)} 0 0 ${back ? 1 : 0} ${r2(cx + R)} ${r2(y)}`;
    const ellPts = (y, a0, a1) => arcPts([cx, y], 1, a0, a1, 24).map((p) => [cx + (p[0] - cx) * R, y + (p[1] - y) * ry]);
    fig.path(ell(yb, false), { width: 2.5 }, ellPts(yb, 180, 360));
    fig.path(ell(yb, true), { width: 1.6, dash: DASH }, ellPts(yb, 0, 180));
    const Cb = [cx, yb];
    if (kind === 'cylinder') {
      const yt = yb - H;
      fig.path(`M${r2(cx - R)} ${r2(yt)}L${r2(cx - R)} ${r2(yb)}A${r2(R)} ${r2(ry)} 0 0 0 ${r2(cx + R)} ${r2(yb)}L${r2(cx + R)} ${r2(yt)}Z`, { fill: C.blue, fillOpacity: 0.1, noStroke: true });
      fig.raw(`<ellipse cx="${cx}" cy="${r2(yt)}" rx="${r2(R)}" ry="${r2(ry)}" fill="${C.blue}" fill-opacity="0.15" stroke="${C.white}" stroke-width="2.5"/>`, yt - ry, yt + ry);
      fig.obstacle(ellPts(yt, 0, 360));
      fig.line([cx - R, yt], [cx - R, yb], { width: 2.5 }); fig.line([cx + R, yt], [cx + R, yb], { width: 2.5 });
      const Ct = [cx, yt]; fig.dot(Ct, { r: 3 });
      if (lab.diameter !== undefined) { fig.line([cx - R, yt], [cx + R, yt], { width: 2.5, color: C.orange }); fig.label(L(lab.diameter), Ct, { dirs: [[0, -1]], dist: ry + 4, color: C.orange, pri: 2 }); }
      else if (lab.radius !== undefined) { fig.line(Ct, [cx + R, yt], { width: 2.5, color: C.orange }); fig.label(L(lab.radius), [cx + R / 2, yt], { dirs: [[0, -1], [0, 1]], dist: ry + 4, color: C.orange, pri: 2 }); }
      if (lab.height !== undefined) fig.label(L(lab.height), [cx + R, (yt + yb) / 2], { dirs: [[1, 0], [-1, 0]], dist: 6, color: C.yellow, pri: 2 });
      desc.push(`Cylinder${lab.radius !== undefined ? `, radius ${L(lab.radius)}` : ''}${lab.diameter !== undefined ? `, diameter ${L(lab.diameter)}` : ''}${lab.height !== undefined ? `, height ${L(lab.height)}` : ''}. The hidden back of the bottom edge is dashed.`);
    } else {
      const A = [cx, yb - H]; fig.path(`M${r2(A[0])} ${r2(A[1])}L${r2(cx - R)} ${r2(yb)}A${r2(R)} ${r2(ry)} 0 0 0 ${r2(cx + R)} ${r2(yb)}Z`, { fill: C.blue, fillOpacity: 0.1, noStroke: true }); fig.line(A, [cx - R, yb], { width: 2.5 }); fig.line(A, [cx + R, yb], { width: 2.5 }); fig.dot(Cb, { r: 3 });
      if (lab.radius !== undefined) { fig.line(Cb, [cx + R, yb], { width: 2.5, color: C.orange }); fig.label(L(lab.radius), [cx + R / 2, yb], { dirs: [[0, 1], [0, -1]], dist: ry + 4, color: C.orange, pri: 2 }); }
      if (lab.height !== undefined) { fig.line(A, Cb, { width: 2, dash: DASH, color: C.blue }); markAngle(fig, Cb, [cx + 20, yb], A, '', { right: true, reflex: false }); fig.label(L(lab.height), [cx, (A[1] + yb) / 2], { cands: [[cx - textWidthHalf(L(lab.height)) - 8, (A[1] + yb) / 2 + 10]], dirs: [[-1, 0]], dist: 6, color: C.blue, pri: 2 }); }
      if (lab.slant !== undefined) fig.label(L(lab.slant), mid(A, [cx + R, yb]), { dirs: [norm([H, R * 0.5]), [1, 0], ...DIRS8], dist: 6, color: C.yellow, pri: 2 });
      desc.push(`Cone${lab.radius !== undefined ? `, base radius ${L(lab.radius)}` : ''}${lab.height !== undefined ? `, vertical height ${L(lab.height)} (dashed, from the tip straight down to the centre of the base)` : ''}${lab.slant !== undefined ? `, slant height ${L(lab.slant)} (along the sloping side)` : ''}.`);
    }
  } else if (kind === 'sphere' || kind === 'hemisphere') {
    const r = pos(T, s.radius, 'radius'); const R = 100; const cx = W / 2, cy = 40 + R; const ry = R * 0.3;
    const ellPts = (a0, a1) => arcPts([cx, cy], 1, a0, a1, 24).map((p) => [cx + (p[0] - cx) * R, cy + (p[1] - cy) * ry]);
    if (kind === 'sphere') {
      fig.circle([cx, cy], R, { width: 2.5, fill: C.blue, fillOpacity: 0.1 });
      fig.path(`M${cx - R} ${cy}A${R} ${r2(ry)} 0 0 0 ${cx + R} ${cy}`, { width: 2 }, ellPts(180, 360));
      fig.path(`M${cx - R} ${cy}A${R} ${r2(ry)} 0 0 1 ${cx + R} ${cy}`, { width: 1.6, dash: DASH }, ellPts(0, 180));
    } else {
      fig.path(`M${cx - R} ${cy}A${R} ${R} 0 0 0 ${cx + R} ${cy}`, { width: 2.5, fill: C.blue, fillOpacity: 0.1 }, arcPts([cx, cy], R, 180, 360, 30));
      fig.raw(`<ellipse cx="${cx}" cy="${cy}" rx="${R}" ry="${r2(ry)}" fill="${C.blue}" fill-opacity="0.15" stroke="${C.white}" stroke-width="2.5"/>`, cy - ry, cy + ry);
      fig.obstacle(ellPts(0, 360));
    }
    fig.dot([cx, cy], { r: 3 });
    if (lab.radius !== undefined) { fig.line([cx, cy], [cx + R, cy], { width: 2.5, color: C.orange }); fig.label(L(lab.radius), [cx + R / 2, cy], { dirs: [[0, -1], [0, 1]], dist: kind === 'sphere' ? 4 : ry + 2, color: C.orange, pri: 2 }); }
    desc.push(`${kind === 'sphere' ? 'Sphere' : 'Hemisphere (half a sphere, flat face on top)'}${lab.radius !== undefined ? ` with radius ${L(lab.radius)}` : ''}.`);
    void r;
  } else throw new FigureError(T, `unknown solid "${kind}" (cuboid, prism, pyramid, cylinder, cone, sphere, hemisphere)`);
  return fig.toSVG(s.title || `3D ${kind}`, s.desc || desc.join(' '), s.notToScale && 'Not drawn to scale');
}
import { textWidth } from './core.js';
const textWidthHalf = (t) => textWidth(t) / 2;
