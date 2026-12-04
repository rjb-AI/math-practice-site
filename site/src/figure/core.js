// Figure core: SVG builder, colours, text size estimate, label placement with collision avoidance.
// Coordinates here are SVG user units. The figure is 340 units wide; a 16-unit label is 16 px
// when the figure is shown 340 px wide.

export const W = 340;
export const FONT = 16;           // every label, tick number included
export const C = { white: '#FFFFFF', blue: '#5AB0FF', yellow: '#FFE066', orange: '#FFB347' };
export const SERIES = [C.blue, C.orange, C.yellow, C.white];
export const DASHES = [null, '7 5', '2 4', '10 4 2 4'];
export const MINUS = '−';
export const HALO = '#121212'; // text halo so labels stay readable where they cross grid lines or curves
const FONT_FAMILY = "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";

export class FigureError extends Error {
  constructor(type, msg) { super(`renderFigure(${type}): ${msg}`); this.name = 'FigureError'; }
}

// ---------- numbers and text ----------
export function fmt(n, dp = 3) {
  if (typeof n === 'string') return n.replace(/^-/, MINUS);
  if (!Number.isFinite(n)) return String(n);
  let s = (Math.round(n * 10 ** dp) / 10 ** dp).toFixed(dp).replace(/\.?0+$/, '');
  if (s === '-0') s = '0';
  return s.replace(/^-/, MINUS);
}
const NARROW = new Set([...'il1.,:;\'|!()[]{} ftjrI°−-']);
const WIDE = new Set([...'mwMWG%@']);
// Conservative width estimate for the sans-serif stack above (also used by the tests).
export function textWidth(s, size = FONT) {
  let w = 0;
  for (const ch of String(s)) w += NARROW.has(ch) ? 0.36 : WIDE.has(ch) ? 0.86 : /[A-Z]/.test(ch) ? 0.68 : 0.58;
  return w * size;
}
export const textHeight = (size = FONT) => size * 1.2;
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const r2 = (v) => Math.round(v * 100) / 100;
export const rad = (d) => (d * Math.PI) / 180;
export const deg = (r) => (r * 180) / Math.PI;
export function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

// ---------- geometry helpers ----------
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const mul = (a, k) => [a[0] * k, a[1] * k];
export const norm = (a) => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; };
export const centroid = (pts) => pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]);
export function signedArea(pts) { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }

function segRect(x1, y1, x2, y2, r) { // Liang–Barsky: does segment touch rect {x0,y0,x1,y1}?
  let t0 = 0, t1 = 1; const dx = x2 - x1, dy = y2 - y1;
  const P = [-dx, dx, -dy, dy], Q = [x1 - r.x0, r.x1 - x1, y1 - r.y0, r.y1 - y1];
  for (let i = 0; i < 4; i++) {
    if (P[i] === 0) { if (Q[i] < 0) return false; continue; }
    const t = Q[i] / P[i];
    if (P[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return true;
}
export const boxesOverlap = (a, b, m = 0) => a.x0 < b.x1 + m && b.x0 < a.x1 + m && a.y0 < b.y1 + m && b.y0 < a.y1 + m;

// Fit model points (y up) into the figure width. Returns T(p) → screen point and the scale.
export function fitTransform(pts, { padX = 46, top = 30, maxH = 300, minScale = 0 } = {}) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const w = x1 - x0 || 1, h = y1 - y0 || 1;
  let s = Math.min((W - 2 * padX) / w, maxH / h); if (minScale) s = Math.max(s, minScale);
  const offX = (W - w * s) / 2;
  const T = (p) => [offX + (p[0] - x0) * s, top + (y1 - p[1]) * s];
  return { T, s, height: top + h * s };
}

// ---------- the SVG builder ----------
export class Fig {
  constructor(type, spec) {
    this.type = type; this.spec = spec || {};
    this.parts = []; this.segs = []; this.reqs = []; this.placed = [];
    this.ext = { y0: Infinity, y1: -Infinity };
    this.defs = []; this.id = 'f' + hash(type + JSON.stringify(spec, (k, v) => (typeof v === 'function' ? String(v) : v)));
    this.uid = 0;
  }
  nextId(p) { return `${this.id}-${p}${this.uid++}`; }
  grow(y) { if (Number.isFinite(y)) { this.ext.y0 = Math.min(this.ext.y0, y); this.ext.y1 = Math.max(this.ext.y1, y); } }
  obstacle(pts, closed = false) {
    for (let i = 0; i < pts.length - 1 + (closed ? 1 : 0); i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; this.segs.push([a[0], a[1], b[0], b[1]]); }
  }
  stroke(o = {}) {
    const c = o.color || C.white; const w = o.width ?? 2;
    return `stroke="${c}" stroke-width="${w}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${o.opacity ? ` stroke-opacity="${o.opacity}"` : ''} stroke-linecap="round" stroke-linejoin="round"`;
  }
  line(a, b, o = {}) {
    this.parts.push(`<line x1="${r2(a[0])}" y1="${r2(a[1])}" x2="${r2(b[0])}" y2="${r2(b[1])}" ${this.stroke(o)}/>`);
    if (o.obstacle !== false) this.obstacle([a, b]); this.grow(a[1]); this.grow(b[1]);
  }
  poly(pts, o = {}) { // polyline or polygon
    const d = pts.map((p) => `${r2(p[0])},${r2(p[1])}`).join(' ');
    const fill = o.fill ? `fill="${o.fill}" fill-opacity="${o.fillOpacity ?? 0.22}"` : 'fill="none"';
    this.parts.push(`<${o.closed ? 'polygon' : 'polyline'} points="${d}" ${fill} ${o.noStroke ? 'stroke="none"' : this.stroke(o)}/>`);
    if (o.obstacle !== false && !o.noStroke) this.obstacle(pts, o.closed); pts.forEach((p) => this.grow(p[1]));
  }
  path(d, o = {}, obstaclePts) {
    const fill = o.fill ? `fill="${o.fill}" fill-opacity="${o.fillOpacity ?? 0.22}"` : 'fill="none"';
    this.parts.push(`<path d="${d}" ${fill} ${o.noStroke ? 'stroke="none"' : this.stroke(o)}${o.attrs ? ' ' + o.attrs : ''}/>`);
    if (obstaclePts) { if (o.obstacle !== false) this.obstacle(obstaclePts); obstaclePts.forEach((p) => this.grow(p[1])); }
  }
  circle(c, r, o = {}) {
    const fill = o.fill ? `fill="${o.fill}" fill-opacity="${o.fillOpacity ?? 0.22}"` : 'fill="none"';
    this.parts.push(`<circle cx="${r2(c[0])}" cy="${r2(c[1])}" r="${r2(r)}" ${fill} ${o.noStroke ? 'stroke="none"' : this.stroke(o)}/>`);
    if (o.obstacle !== false && r > 6) this.obstacle(arcPts(c, r, 0, 360, 48), true);
    this.grow(c[1] - r); this.grow(c[1] + r);
  }
  dot(p, o = {}) { // solid dot, or open (hollow) dot
    const r = o.r ?? 5;
    this.parts.push(`<circle cx="${r2(p[0])}" cy="${r2(p[1])}" r="${r}" fill="${o.open ? 'none' : o.color || C.white}" stroke="${o.color || C.white}" stroke-width="2.5"/>`);
    this.grow(p[1] - r); this.grow(p[1] + r);
    this.placed.push({ x0: p[0] - r, x1: p[0] + r, y0: p[1] - r, y1: p[1] + r, dot: true });
  }
  // arc in screen space; angles in maths convention (degrees, anticlockwise, y up)
  arc(c, r, a0, a1, o = {}) {
    const pts = arcPts(c, r, a0, a1, Math.max(8, Math.ceil(Math.abs(a1 - a0) / 6)));
    const sweep = ((a1 - a0) % 360 + 360) % 360; const large = sweep > 180 ? 1 : 0;
    const p0 = pts[0], p1 = pts[pts.length - 1];
    if (sweep === 0) return this.circle(c, r, o);
    this.path(`M${r2(p0[0])} ${r2(p0[1])}A${r2(r)} ${r2(r)} 0 ${large} 0 ${r2(p1[0])} ${r2(p1[1])}`, o, pts);
    return pts;
  }
  arrow(a, b, o = {}) { // line with an arrowhead at b
    const hl = o.head ?? 11; const d = norm(sub(b, a)); const n = [-d[1], d[0]];
    const base = sub(b, mul(d, hl));
    this.line(a, base, o);
    const tri = [b, add(base, mul(n, hl * 0.45)), sub(base, mul(n, hl * 0.45))];
    this.parts.push(`<polygon points="${tri.map((p) => `${r2(p[0])},${r2(p[1])}`).join(' ')}" fill="${o.color || C.white}"/>`);
    if (o.obstacle !== false) this.obstacle(tri, true); tri.forEach((p) => this.grow(p[1]));
  }
  raw(s, y0, y1) { this.parts.push(s); if (y0 !== undefined) { this.grow(y0); this.grow(y1); } }
  // tick marks on a segment (equal-length marks), count 1–3
  ticks(a, b, count = 1) {
    const m = mid(a, b), d = norm(sub(b, a)), n = [-d[1], d[0]];
    for (let i = 0; i < count; i++) { const c = add(m, mul(d, (i - (count - 1) / 2) * 6)); this.line(add(c, mul(n, 7)), sub(c, mul(n, 7)), { width: 2, obstacle: true }); }
  }
  // parallel arrow marks (chevrons) at the middle of a segment
  chevrons(a, b, count = 1, at = 0.5) {
    const d = norm(sub(b, a)), n = [-d[1], d[0]];
    const m = add(a, mul(sub(b, a), at));
    for (let i = 0; i < count; i++) {
      const tip = add(m, mul(d, i * 8 + 4));
      this.poly([add(sub(tip, mul(d, 8)), mul(n, 6)), tip, sub(sub(tip, mul(d, 8)), mul(n, 6))], { width: 2 });
    }
  }
  // right-angle box at vertex v between unit directions d1, d2 (screen)
  rightAngle(v, d1, d2, s = 13) {
    const p1 = add(v, mul(d1, s)), p2 = add(add(v, mul(d1, s)), mul(d2, s)), p3 = add(v, mul(d2, s));
    this.poly([p1, p2, p3], { width: 1.8 });
  }

  // Ask for a label. Placed later (after all lines) by place().
  //   at: anchor point; dirs: preferred directions (unit vectors, screen); dist: gap from anchor
  //   cands: explicit candidate box centres (tried first); color, size; pri: lower = placed first
  label(text, at, o = {}) {
    if (text === undefined || text === null || text === '') return;
    this.reqs.push({ text: String(text), at, o, pri: o.pri ?? 5, n: this.reqs.length });
  }
  place() {
    const order = [...this.reqs].sort((a, b) => a.pri - b.pri || a.n - b.n);
    for (const q of order) {
      const size = q.o.size ?? FONT; const shown = q.text.replace(/_(?=[A-Za-z0-9]{1,3}$)/, ''); const w = textWidth(shown, size) + 2, h = textHeight(size) + (shown !== q.text ? 4 : 0);
      const cands = [];
      (q.o.cands || []).forEach((c) => cands.push(c));
      const dirs = q.o.dirs || DIRS8;
      const dists = q.o.dist !== undefined ? [q.o.dist, q.o.dist + 8, q.o.dist + 18, q.o.dist + 32] : [4, 10, 20, 34];
      if (!q.o.only) for (const dd of dists) for (const d of dirs) {
        const l = Math.hypot(d[0], d[1]) || 1; const u = [d[0] / l, d[1] / l];
        // push the box centre so its near edge sits dd away from the anchor
        const k = dd + Math.min(Math.abs(u[0]) > 1e-9 ? (w / 2) / Math.abs(u[0]) : Infinity, Math.abs(u[1]) > 1e-9 ? (h / 2) / Math.abs(u[1]) : Infinity);
        cands.push([q.at[0] + u[0] * k, q.at[1] + u[1] * k]);
      }
      if (!cands.length) cands.push(q.at);
      let best = null;
      for (let i = 0; i < cands.length; i++) {
        const c = cands[i]; const b = { x0: c[0] - w / 2, x1: c[0] + w / 2, y0: c[1] - h / 2, y1: c[1] + h / 2 };
        let pen = i * 0.001;
        if (b.x0 < 1 || b.x1 > W - 1) pen += 1000;
        if (q.o.yMin !== undefined && b.y0 < q.o.yMin) pen += 1000;
        if (q.o.yMax !== undefined && b.y1 > q.o.yMax) pen += 1000;
        for (const p of this.placed) if (boxesOverlap(b, p, 2)) pen += 200;
        if (!q.o.ignoreLines) for (const s of this.segs) if (segRect(s[0], s[1], s[2], s[3], { x0: b.x0 - 1, x1: b.x1 + 1, y0: b.y0 - 1, y1: b.y1 + 1 })) pen += 30;
        if (!best || pen < best.pen) best = { pen, c, b };
        if (pen < 1) break;
      }
      if (best.pen >= 200 && q.o.optional) continue;      // optional labels (tick numbers) are skipped if they cannot fit
      if (best.pen >= 200) { // still clashing: widen the search in a ring around the anchor
        for (const dd of [24, 40, 56, 74, 94, 120]) for (let k = 0; k < 16; k++) {
          const a = (k * Math.PI) / 8; const c = [q.at[0] + Math.cos(a) * (dd + w / 2), q.at[1] + Math.sin(a) * (dd + h / 2)];
          const b = { x0: c[0] - w / 2, x1: c[0] + w / 2, y0: c[1] - h / 2, y1: c[1] + h / 2 };
          let pen = 150 + dd * 0.5; if (b.x0 < 1 || b.x1 > W - 1) pen += 1000;
          for (const p of this.placed) if (boxesOverlap(b, p, 2)) pen += 200;
          if (!q.o.ignoreLines) for (const s of this.segs) if (segRect(s[0], s[1], s[2], s[3], { x0: b.x0 - 1, x1: b.x1 + 1, y0: b.y0 - 1, y1: b.y1 + 1 })) pen += 30;
          if (pen < best.pen) best = { pen, c, b };
        }
      }
      let { c, b } = best;
      if (b.x0 < 1) { c = [c[0] + 1 - b.x0, c[1]]; } else if (b.x1 > W - 1) { c = [c[0] - (b.x1 - W + 1), c[1]]; }
      const box = { x0: c[0] - w / 2, x1: c[0] + w / 2, y0: c[1] - h / 2, y1: c[1] + h / 2, text: q.text };
      this.placed.push(box); this.grow(box.y0); this.grow(box.y1);
      const weight = q.o.bold ? ' font-weight="700"' : q.o.italic ? ' font-style="italic"' : '';
      const m = q.text.match(/^(.*[^_ ])_([A-Za-z0-9]{1,3})$/);
      const body = m ? `${esc(m[1])}<tspan dy="5">${esc(m[2])}</tspan>` : esc(q.text);
      this.parts.push(`<text x="${r2(c[0] - (m ? 0 : 0))}" y="${r2(c[1] - (m ? 2 : 0))}" font-size="${size}" fill="${q.o.color || C.white}" text-anchor="middle" dominant-baseline="central"${weight} paint-order="stroke" stroke="${HALO}" stroke-width="4" stroke-linejoin="round">${body}</text>`);
    }
    this.reqs = [];
  }
  toSVG(title, desc, note) {
    if (note) this.label(note, [W / 2, this.ext.y1 + 14], { dirs: [[0, 1]], dist: 2, pri: 99, italic: true });
    this.place();
    const y0 = Math.floor((Number.isFinite(this.ext.y0) ? this.ext.y0 : 0) - 6);
    const y1 = Math.ceil((Number.isFinite(this.ext.y1) ? this.ext.y1 : 100) + 6);
    const t = this.id + '-t', d = this.id + '-d';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${y0} ${W} ${y1 - y0}" width="100%" role="img" aria-labelledby="${t} ${d}" font-family="${FONT_FAMILY}" class="figure figure-${this.type}" style="background:transparent;display:block">` +
      `<title id="${t}">${esc(title)}</title><desc id="${d}">${esc(desc)}</desc>` +
      (this.defs.length ? `<defs>${this.defs.join('')}</defs>` : '') + this.parts.join('') + '</svg>';
  }
}
const s2 = Math.SQRT1_2;
export const DIRS8 = [[0, -1], [1, 0], [0, 1], [-1, 0], [s2, -s2], [s2, s2], [-s2, s2], [-s2, -s2]];
export function arcPts(c, r, a0, a1, n = 24) {
  let sweep = ((a1 - a0) % 360 + 360) % 360; if (sweep === 0 && a1 !== a0) sweep = 360;
  if (a1 === a0) sweep = 360;
  const out = [];
  for (let i = 0; i <= n; i++) { const a = rad(a0 + (sweep * i) / n); out.push([c[0] + r * Math.cos(a), c[1] - r * Math.sin(a)]); }
  return out;
}
// direction (screen) for a maths angle in degrees
export const dirOf = (a) => [Math.cos(rad(a)), -Math.sin(rad(a))];
// maths angle (degrees, 0..360) of the screen vector from p to q
export const angleOf = (p, q) => ((deg(Math.atan2(-(q[1] - p[1]), q[0] - p[0])) % 360) + 360) % 360;

// Mark the angle at vertex v from screen point p to screen point q (anticlockwise from p to q, maths sense).
// Draws an arc (or a right-angle box when right) and places the label in the angle's mouth.
export function markAngle(fig, v, p, q, label, o = {}) {
  const a0 = angleOf(v, p); let a1 = angleOf(v, q); let sweep = ((a1 - a0) + 360) % 360;
  if (o.reflex === false && sweep > 180) { return markAngle(fig, v, q, p, label, { ...o, reflex: undefined }); }
  const r = o.r ?? (sweep < 40 ? 34 : sweep < 70 ? 28 : 24);
  const right = o.right ?? Math.abs(sweep - 90) < 0.5;
  if (right) fig.rightAngle(v, dirOf(a0), dirOf(a0 + 90), 14);
  else fig.arc(v, r, a0, a0 + sweep, { color: o.color || C.yellow, width: 2, obstacle: true });
  if (o.double && !right) fig.arc(v, r + 5, a0, a0 + sweep, { color: o.color || C.yellow, width: 2 });
  const bis = dirOf(a0 + sweep / 2);
  const rr = right ? 20 : r + (o.double ? 5 : 0);
  const cands = []; for (const k of [6, 12, 20, 30, 44]) { const w = textWidth(label || '', FONT) / 2, h = textHeight() / 2; const ext = Math.min(Math.abs(bis[0]) > 1e-6 ? w / Math.abs(bis[0]) : 1e9, Math.abs(bis[1]) > 1e-6 ? h / Math.abs(bis[1]) : 1e9); cands.push(add(v, mul(bis, rr + k + ext))); }
  for (const t of [-0.25, 0.25]) { const d = dirOf(a0 + sweep / 2 + sweep * t); cands.push(add(v, mul(d, rr + 24 + textWidth(label || '') / 2))); }
  fig.label(label, v, { cands, only: true, color: o.labelColor || C.yellow, pri: o.pri ?? 2 });
}
