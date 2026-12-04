// parts, typeByLevel, graph-input fallback, lazy loading, and every answerSpec in data/skills.json
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { check, checkSync, needsMath, prepare, deepResolve, mathLoaded } from '../../src/check/index.js';
import { table } from './helpers.js';
import { canonicalRecurring } from '../../src/check/template.js';
import { Fr } from '../../src/check/num.js';

test('lazy math.js: number answers are synchronous, expression answers return a Promise until loaded', async () => {
  const r = check({ type: 'integer' }, '5', '5');
  assert.equal(typeof r.then, 'undefined');
  assert.equal(r.verdict, 'correct');
  assert.equal(needsMath({ type: 'expression', any: true }, 'x'), true);
  assert.equal(needsMath({ type: 'fraction', simplest: true }, '1/2'), false);
  assert.equal(needsMath({ type: 'template', kind: 'ratio' }, { boxes: ['1', '2'] }), false);
  const before = mathLoaded(); // false when this file runs alone
  const p = check({ type: 'expression', any: true }, 'x + 1', '1 + x');
  assert.equal(typeof p.then === 'function', !before);
  assert.equal((await p).verdict, 'correct');
  const r2 = check({ type: 'expression', any: true }, 'x + 1', '1 + x'); // now loaded: synchronous
  assert.equal(r2.verdict, 'correct');
  assert.equal(await prepare({ type: 'expression' }, 'x'), true);
  assert.equal(checkSync({ type: 'expression', any: true }, '2*x', 'x+x').verdict, 'correct');
});

const PARTS = { parts: [{ label: 'b² − 4ac', spec: { type: 'integer' } }, { label: null, spec: { type: 'choice', single: true, options: ['2 real roots', '1 repeated root', 'no real roots'] } }] };
test('parts: verdict per part and overall', async () => {
  const r = await check(PARTS, { a: '-7', b: 'no real roots' }, { a: '-7', b: 'no real roots' });
  assert.equal(r.verdict, 'correct'); assert.equal(r.parts.a.verdict, 'correct'); assert.equal(r.parts.b.verdict, 'correct');
  const r2 = await check(PARTS, { a: '-7', b: 'no real roots' }, { a: '-7', b: '2 real roots' });
  assert.equal(r2.verdict, 'wrong'); assert.equal(r2.parts.a.verdict, 'correct'); assert.equal(r2.parts.b.verdict, 'wrong');
  const r3 = await check(PARTS, { a: '-7', b: 'no real roots' }, { a: '-7' }); // one part at a time
  assert.equal(r3.verdict, 'correct'); assert.deepEqual(Object.keys(r3.parts), ['a']);
  const r4 = await check(PARTS, { a: '-7', b: 'no real roots' }, { a: 'x' });
  assert.equal(r4.parts.a.unreadable, true);
});
table('parts and typeByLevel', [
  [{ parts: [{ spec: { type: 'point' } }, { spec: { type: 'point' } }] }, { a: ['0', '1'], b: ['2', '5'] }, { a: ['0', '1'], b: ['2', '5'] }, 'correct'],
  [{ parts: [{ spec: { type: 'fraction', simplest: true } }, { spec: { type: 'interval' } }] }, { a: '1/2', b: '(-1, 1)' }, { a: '2/4', b: '(-1, 1)' }, 'right-value'],
  [{ parts: [{ spec: { type: 'template', kind: 'expr', pattern: '1 + _x + _x²' } }, { spec: { type: 'interval' } }] }, { a: { boxes: ['-3', '6'] }, b: '(-1, 1)' }, { a: { boxes: ['-3', '6'] }, b: '(−1, 1)' }, 'correct'],
  [{ typeByLevel: { '1-2': { type: 'integer' }, '3-4': { type: 'fraction', simplest: true } }, level: 3 }, '3/4', '6/8', 'right-value'],
  [{ typeByLevel: { '1-2': { type: 'integer' }, '3-4': { type: 'fraction', simplest: true } }, level: 1 }, '3', '3', 'correct'],
  [{ typeByLevel: { 1: { type: 'integer' }, '2-4': { type: 'fraction', any: true } }, level: 2 }, '3/4', '6/8', 'correct'],
  [{ type: 'graph-input', match: 'point', fallback: { type: 'complex', rect: true } }, '2+3j', '2+3i', 'correct'],
  [{ type: 'graph-input', match: 'point', fallback: { type: 'point' } }, ['2', '3'], ['2', '3'], 'correct'],
]);
test('typeByLevel without a level throws a clear error', () => {
  assert.throws(() => checkSync({ typeByLevel: { '1-4': { type: 'integer' } } }, '1', '1'), /typeByLevel/);
});
test('unknown types throw', () => { assert.throws(() => checkSync({ type: 'nope' }, '1', '1'), /unknown answer type/); });

test('canonical recurring decimals', () => {
  const c = (a, b) => { const r = canonicalRecurring(new Fr(a, b)); return `${r.whole}.${r.nonrep}(${r.rep})`; };
  assert.equal(c(1, 3), '0.(3)'); assert.equal(c(1, 6), '0.1(6)'); assert.equal(c(5, 11), '0.(45)'); assert.equal(c(1, 7), '0.(142857)');
  assert.equal(c(1, 4), '0.25()'); assert.equal(c(7, 12), '0.58(3)'); assert.equal(c(22, 7), '3.(142857)');
});

// ---- every answerSpec in skills.json: a synthetic value checked against itself must be correct ----
const skills = JSON.parse(readFileSync(new URL('../../data/skills.json', import.meta.url)));
const KNOWN = new Set(['integer', 'decimal', 'fraction', 'mixed-number', 'choice', 'list', 'expression', 'angle', 'complex', 'interval', 'point', 'vector', 'template', 'graph-input']);
function sample(spec) {
  if (spec.parts) { const o = {}; spec.parts.forEach((p, i) => { o[String.fromCharCode(97 + i)] = sample(p.spec); }); return o; }
  switch (spec.type) {
    case 'integer': return '-12';
    case 'decimal': return spec.dp !== undefined && typeof spec.dp === 'number' ? (2.5).toFixed(spec.dp) : spec.sf ? '2.51' : '2.5';
    case 'fraction': return '-3/4';
    case 'mixed-number': return '-2 3/4';
    case 'choice': return spec.multi ? ['a', 'b'] : (spec.options ? spec.options[0] : 'yes');
    case 'list': return [sample(spec.items), ...(spec.unordered ? [] : [sample(spec.items)])];
    case 'expression': return spec.factored ? '2*(x - 1)*(x + 3)' : spec.expanded ? 'x^2 + 2*x - 3' : '(x + 1)/(x - 2)';
    case 'angle': return spec.bearing ? '045' : spec.rad ? '1.05' : '-53.1';
    case 'complex': return spec.polar ? { mod: '5', arg: '53.1' } : '3-4j';
    case 'interval': return '(-inf, 1] U (3, inf)';
    case 'point': case 'vector': return ['3', '-1'];
    case 'graph-input': return sample(spec.fallback);
    case 'template': {
      const kind = spec.kind;
      if (kind === 'digits') return { boxes: spec.base === 16 ? ['3', 'F'] : ['1', '0', '1'] };
      if (kind === 'matrix') return { boxes: ['1', '2', '3', '4'] };
      if (kind === 'recurring') return { boxes: ['0', '1', '6'] };
      if (kind === 'prefix') return { boxes: ['4.7', 'm'] };
      if (kind === 'ratio') return { boxes: ['2', '3'] };
      const pats = Array.isArray(spec.pattern) ? spec.pattern : [spec.pattern];
      const p = pats[0];
      if (typeof p !== 'string' || p === 'shown') return null;
      const n = (p.match(/_/g) || []).length;
      return { boxes: Array.from({ length: n }, (_, i) => (/\{/.test(p) && kind === 'boxes' ? String(i + 2) : String(i + 2))) };
    }
    default: return null;
  }
}
function concrete(spec) { // a pattern list → one concrete pattern; "…" is dropped
  if (spec.type === 'template' && Array.isArray(spec.pattern)) return { ...spec, pattern: spec.pattern[0] };
  if (spec.type === 'template' && typeof spec.pattern === 'string') return { ...spec, pattern: spec.pattern.replace(/\s*×?\s*…/, '') };
  if (spec.parts) return { ...spec, parts: spec.parts.map((p) => ({ ...p, spec: concrete(p.spec) })) };
  if (spec.type === 'list' && spec.items) return { ...spec, items: concrete(spec.items) };
  if (spec.type === 'graph-input') return { ...spec, fallback: concrete(spec.fallback) };
  return spec;
}
const leaves = [];
const addSpec = (id, s) => {
  const seen = new Set();
  for (const L of [1, 2, 3, 4]) {
    const r = deepResolve(s, L); const k = JSON.stringify(r);
    if (!seen.has(k)) { seen.add(k); leaves.push([`${id}@L${L}`, concrete(r)]); }
  }
};
for (const s of skills.subskills) addSpec(s.id, s.answerSpec);
for (const f of skills.fullProblems) (f.steps || []).forEach((st, i) => st.answerSpec && addSpec(`${f.id}.step${i + 1}`, st.answerSpec));
test(`skills.json: all ${leaves.length} answer specs use known types and self-check as correct`, async () => {
  const bad = [];
  const walkTypes = (s) => { if (s.parts) return s.parts.every((p) => walkTypes(p.spec)); if (s.type === 'list') return KNOWN.has('list') && walkTypes(s.items || { type: 'decimal' }); if (s.type === 'graph-input') return walkTypes(s.fallback); return KNOWN.has(s.type); };
  let checked = 0;
  for (const [id, spec] of leaves) {
    if (!walkTypes(spec)) { bad.push(`${id}: unknown type`); continue; }
    const v = sample(spec);
    if (v === null || (spec.parts && Object.values(v).some((x) => x === null))) continue; // pattern=shown: the generator supplies it
    const sp = { ...spec, subskill: id.split('@')[0] };
    const r = await check(sp, v, v);
    checked++;
    if (r.verdict !== 'correct') bad.push(`${id}: ${JSON.stringify(v)} → ${r.verdict} ${r.note || ''}`);
  }
  assert.deepEqual(bad, []);
  assert.ok(checked > 450, `checked ${checked}`);
  console.log(`# self-checked ${checked} of ${leaves.length} resolved answer specs`);
});
table('nested typeByLevel (list items, parts) resolved with spec.level', [
  [{ type: 'list', unordered: true, items: { typeByLevel: { '1-2': { type: 'fraction', any: true }, '3-4': { type: 'template', kind: 'expr', pattern: '_ + _√_' } } }, level: 3 },
    [{ boxes: ['2', '2', '3'] }, { boxes: ['2', '-2', '3'] }], [{ boxes: ['2', '-2', '3'] }, { boxes: ['2', '2', '3'] }], 'correct'],
  [{ type: 'list', unordered: true, items: { typeByLevel: { '1-2': { type: 'fraction', any: true }, '3-4': { type: 'template', kind: 'expr', pattern: '_ + _√_' } } }, level: 1 },
    ['5', '-1'], ['-1', '5'], 'correct'],
  [{ parts: [{ spec: { type: 'point' } }, { spec: { typeByLevel: { '1-2': { type: 'integer' }, '3-4': { type: 'template', kind: 'expr', pattern: '_√_' } } } }], level: 4 },
    { a: ['1', '2'], b: { boxes: ['2', '3'] } }, { a: ['1', '2'], b: { boxes: ['', '12'] } }, 'right-value'],
]);
