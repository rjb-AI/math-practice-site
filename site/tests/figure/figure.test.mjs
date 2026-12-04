// node --test tests/figure/
import test from 'node:test';
import assert from 'node:assert/strict';
import { renderFigure, FIGURE_TYPES } from '../../src/figure/index.js';
import { EXAMPLES } from '../../src/figure/examples.js';
import { textWidth, textHeight, C, HALO } from '../../src/figure/core.js';

// ---- tiny SVG/XML checks ----
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
function wellFormed(xml) {
  const stack = []; const re = /<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+="[^"<]*")*)\s*(\/?)>/g; let m, last = 0;
  while ((m = re.exec(xml))) {
    const between = xml.slice(last, m.index); if (between.includes('<') || /&(?!amp;|lt;|gt;|quot;)/.test(between)) return `bad text near ${m.index}: ${between.slice(0, 40)}`;
    last = re.lastIndex;
    if (m[1]) { if (stack.pop() !== m[2]) return `mismatched </${m[2]}>`; } else if (!m[4]) stack.push(m[2]);
  }
  if (xml.slice(last).trim()) return 'trailing text'; if (stack.length) return `unclosed ${stack.join(',')}`;
  return null;
}
function texts(svg) {
  const out = []; const re = /<text ([^>]*)>(.*?)<\/text>/g; let m;
  while ((m = re.exec(svg))) {
    const a = Object.fromEntries([...m[1].matchAll(/([\w-]+)="([^"]*)"/g)].map((x) => [x[1], x[2]]));
    const sub = /<tspan/.test(m[2]); const t = unesc(m[2].replace(/<[^>]+>/g, ''));
    const size = +a['font-size']; const w = textWidth(t, size), h = textHeight(size) + (sub ? 4 : 0);
    out.push({ t, size, x0: +a.x - w / 2, x1: +a.x + w / 2, y0: +a.y - h / 2 + (sub ? 2 : 0), y1: +a.y + h / 2 + (sub ? 2 : 0) });
  }
  return out;
}
const viewBox = (svg) => svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
function checkSvg(svg, label) {
  assert.equal(wellFormed(svg), null, `${label}: not well-formed`);
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="/, `${label}: root`);
  const title = svg.match(/<title[^>]*>([^<]+)<\/title>/), desc = svg.match(/<desc[^>]*>([^<]+)<\/desc>/);
  assert.ok(title && title[1].trim().length > 2, `${label}: <title>`); assert.ok(desc && desc[1].trim().length > 10, `${label}: <desc>`);
  const [vx, vy, vw, vh] = viewBox(svg); assert.equal(vx, 0); assert.equal(vw, 340, `${label}: viewBox width 340`);
  const T = texts(svg);
  for (const b of T) {
    assert.ok(b.size >= 16, `${label}: label "${b.t}" is ${b.size}px`);
    assert.ok(b.x0 >= vx - 0.5 && b.x1 <= vx + vw + 0.5 && b.y0 >= vy - 0.5 && b.y1 <= vy + vh + 0.5, `${label}: label "${b.t}" outside the viewBox`);
  }
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
    const a = T[i], b = T[j]; const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    assert.ok(!(ox > 0.5 && oy > 0.5), `${label}: labels "${a.t}" and "${b.t}" overlap`);
  }
  // colours: only the palette (plus mask black/white and the text halo)
  const allowed = new Set([C.white, C.blue, C.yellow, C.orange, HALO, 'white', 'black', 'none', 'transparent']);
  for (const m of svg.matchAll(/(?:stroke|fill)="([^"]+)"/g)) if (!m[1].startsWith('url(')) assert.ok(allowed.has(m[1]), `${label}: colour ${m[1]}`);
}

test('every type has 3+ examples and each renders a valid, labelled, overlap-free SVG', () => {
  for (const type of FIGURE_TYPES) {
    assert.ok((EXAMPLES[type] || []).length >= 3, `${type} needs 3+ examples`);
    EXAMPLES[type].forEach((spec, i) => checkSvg(renderFigure(spec), `${type}#${i}`));
  }
});

test('palette colours have at least 7:1 contrast on #121212', () => {
  const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const bg = lum('#121212'); for (const c of Object.values(C)) assert.ok((lum(c) + 0.05) / (bg + 0.05) >= 7, c);
});

test('rendering is deterministic', () => {
  for (const type of FIGURE_TYPES) { const s = EXAMPLES[type][0]; assert.equal(renderFigure(s), renderFigure(s)); }
});

test('impossible specs throw clear errors', () => {
  const bad = [
    [{ type: 'nope' }, /unknown figure type/],
    [{ type: 'triangle', a: 2, b: 3, c: 6 }, /triangle inequality/],
    [{ type: 'triangle', A: 90, B: 60, C: 50, a: 3 }, /add to 180/],
    [{ type: 'triangle', A: 120, B: 70, c: 3 }, /nothing for the third angle/],
    [{ type: 'triangle', A: 50, B: 60, C: 70 }, /give at least one side/],
    [{ type: 'triangle', a: 2, b: 5, A: 60 }, /too short/],
    [{ type: 'triangle', a: 3, b: 4, c: 5, C: 60 }, /does not fit/],
    [{ type: 'triangle', a: -3, b: 4, c: 5 }, /greater than 0/],
    [{ type: 'rightTriangle', base: 5, hyp: 4 }, /hypotenuse/],
    [{ type: 'rightTriangle', base: 3, height: 4, hyp: 6 }, /not a right-angled/],
    [{ type: 'rightTriangle', base: 3 }, /two of/],
    [{ type: 'angleAtPoint', mode: 'point', angles: [{ size: 100 }, { size: 100 }, { size: 100 }] }, /add to 360/],
    [{ type: 'angleAtPoint', mode: 'line', angles: [{ size: 100 }, { size: 70 }] }, /add to 180/],
    [{ type: 'angleAtPoint', mode: 'cross', angle: 190 }, /between 0° and 180°/],
    [{ type: 'parallelLines', angle: 180 }, /between 0° and 180°/],
    [{ type: 'parallelLines', angle: 60, marks: [{ line: 1, pos: 'ur', value: 120 }] }, /is 60° in this figure/],
    [{ type: 'polygon', points: [[0, 0], [4, 4], [5, 0], [0, 3]] }, /cross/],
    [{ type: 'polygon', points: [[0, 0], [1, 1], [2, 2]] }, /one line/],
    [{ type: 'polygon', points: [[0, 0], [4, 0], [4, 4], [0, 4]], angles: [90, 90, 90, 80] }, /add to 360/],
    [{ type: 'polygon', points: [[0, 0], [4, 0], [4, 4], [0, 4]], angles: [120, 60, 90, 90] }, /more than 10°/],
    [{ type: 'circle', radius: 0 }, /greater than 0/],
    [{ type: 'circle', radius: 3, parts: [{ kind: 'tangentsFrom', distance: 2 }] }, /further than the radius/],
    [{ type: 'circle', radius: 3, parts: [{ kind: 'chord', from: 40, to: 40 }] }, /same point/],
    [{ type: 'circle', radius: 3, parts: [{ kind: 'sector', from: 40, to: 400 }] }, /zero angle/],
    [{ type: 'compositeShape', parts: [{ shape: 'rect', x: 0, y: 0, w: 2, h: 2, op: 'cut' }] }, /at least one part/],
    [{ type: 'compositeShape', parts: [{ shape: 'rect', x: 0, y: 0, w: -2, h: 2 }] }, /greater than 0/],
    [{ type: 'solid3d', solid: 'cone', radius: 3, height: 0 }, /greater than 0/],
    [{ type: 'solid3d', solid: 'prism', length: 4, section: [[0, 0], [4, 0], [2, 1], [4, 4], [0, 4]] }, /convex/],
    [{ type: 'solid3d', solid: 'dodecahedron' }, /unknown solid/],
    [{ type: 'numberLine', min: 5, max: 1 }, /greater than min/],
    [{ type: 'numberLine', min: 0, max: 10, points: [{ value: 12 }] }, /outside/],
    [{ type: 'numberLine', min: 0, max: 10, intervals: [{ from: 6, to: 2 }] }, /greater than to/],
    [{ type: 'grid', xMin: -5, xMax: 5, yMin: -5, yMax: 5, points: [{ x: 7, y: 0 }] }, /outside the grid/],
    [{ type: 'grid', xMin: 5, xMax: -5, yMin: -5, yMax: 5 }, /xMax/],
    [{ type: 'grid', xMin: -5, xMax: 5, yMin: -5, yMax: 5, curves: [{ fn: 'x^2' }] }, /function/],
    [{ type: 'grid', xMin: -5, xMax: 5, yMin: -5, yMax: 5, curves: [{ fn: (x) => x + 100 }] }, /does not pass through/],
    [{ type: 'barChart', categories: ['a', 'b'], values: [1] }, /one value per category/],
    [{ type: 'barChart', categories: ['a', 'b'], values: [1, -2] }, /negative/],
    [{ type: 'histogram', bins: [{ from: 0, to: 10, freq: 2 }, { from: 12, to: 20, freq: 3 }] }, /must touch/],
    [{ type: 'histogram', bins: [{ from: 10, to: 0, freq: 2 }] }, /greater than from/],
    [{ type: 'boxPlot', min: 1, q1: 5, median: 4, q3: 6, max: 9 }, /min ≤ q1 ≤ median/],
    [{ type: 'scatter', points: [[1, 2]] }, /2\+/],
    [{ type: 'unitCircle', angle: 1000 }, /between −720° and 720°/],
    [{ type: 'vectorDiagram', vectors: [{ comp: [0, 0] }] }, /zero vector/],
    [{ type: 'phasorDiagram', phasors: [{ mag: 0, angle: 0 }] }, /greater than 0/],
    [{ type: 'phasorDiagram', phasors: [{ mag: 2, angle: 0 }, { mag: 2, angle: 180 }], sum: {} }, /add to zero/],
    [{ type: 'sineWave', waves: [{ amplitude: -1, period: 2 }] }, /greater than 0/],
    [{ type: 'sineWave', waves: [{ amplitude: 1 }] }, /period or frequency/],
    [{ type: 'sineWave', waves: [{ amplitude: 1, period: 1 }], tMax: 50 }, /12 cycles/],
  ];
  for (const [spec, re] of bad) assert.throws(() => renderFigure(spec), (e) => e.name === 'FigureError' && re.test(e.message) && e.message.startsWith('renderFigure('), `${JSON.stringify(spec)} should throw ${re}`);
});

// Seeded fuzz: random valid triangles, right triangles and grids keep labels inside and apart.
function rng(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32); }
test('fuzz: random triangles, right triangles and angle figures stay readable', () => {
  const r = rng(12345); const ri = (a, b) => a + Math.floor(r() * (b - a + 1));
  for (let k = 0; k < 150; k++) {
    let a, b, c; do { a = ri(3, 15); b = ri(3, 15); c = ri(3, 15); } while (a + b <= c + 1 || a + c <= b + 1 || b + c <= a + 1);
    checkSvg(renderFigure({ type: 'triangle', a, b, c, labels: { a: `${a} cm`, b: `${b} cm`, c: 'x', A: 'θ' } }), `tri ${a},${b},${c}`);
    const base = ri(2, 20), height = ri(2, 20);
    checkSvg(renderFigure({ type: 'rightTriangle', base, height, labels: { base: `${base} m`, height: `${height} m`, hyp: 'h', angle: 'θ' }, angleAt: r() < 0.5 ? 'base' : 'top', flip: r() < 0.5 }), `rt ${base},${height}`);
    const x = ri(25, 155); checkSvg(renderFigure({ type: 'parallelLines', angle: x, marks: [{ line: 1, pos: 'ur', label: `${x}°` }, { line: 2, pos: ['ul', 'll', 'lr', 'ur'][k % 4], label: 'y' }] }), `par ${x}`);
    const p = ri(30, 150), q = ri(30, 330 - p - 30); checkSvg(renderFigure({ type: 'angleAtPoint', mode: 'point', angles: [{ size: p }, { size: q }, { size: 360 - p - q, label: 'x' }] }), `pt ${p},${q}`);
  }
});
