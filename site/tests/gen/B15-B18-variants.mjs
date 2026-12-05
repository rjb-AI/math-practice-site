// Extra wrong/form checks for B15–B18 answers that the shared round trip does not vary
// (expression, point, parts, choice): node tests/gen/B15-B18-variants.mjs [--seeds=100]
import fs from 'node:fs';
import { rngFor } from '../../src/core/rng.js';
import { problemId } from '../../src/core/ids.js';
import { specFor } from '../../src/core/spec.js';
import { check } from '../../src/check/index.js';
import { pmul, pprod, fromArr, T, pMath, lin } from '../../src/gen/B16.js';

const NS = Number((process.argv.find((a) => a.startsWith('--seeds=')) || '--seeds=100').split('=')[1]);
const skills = JSON.parse(fs.readFileSync(new URL('../../data/skills.json', import.meta.url)));
const right = (v) => v === 'correct' || v === 'correct-note';
let n = 0, bad = 0; const fails = [];
const expect = async (tag, spec, value, input, want) => {
  n++; const r = await check(spec, value, input);
  const ok = want === 'wrong' ? !right(r.verdict) : want === 'right' ? right(r.verdict) : r.verdict === want;
  if (!ok) { bad++; if (fails.length < 30) fails.push({ tag, value, input, got: r.verdict, note: r.note, want }); }
};
const bumpQ = (s) => { const m = /^(-?\d+)(\/\d+)?$/.exec(s); return m ? `${Number(m[1]) + 1}${m[2] || ''}` : s + '+1'; };
// expanded polynomial of a factored answer, recomputed from the inputs
function expandedOf(id, x) {
  if (id === 'B17.fully') return pMath(pmul([T(x.k, x.xp, x.yp)], pprod(x.fs.map(fromArr))));
  if (id === 'B17.fp-fully') return pMath(pmul([T(x.k, x.v === 'y' ? 0 : 1, x.v === 'y' ? 1 : 0)], pmul(lin(x.a, x.b), lin(x.a, -x.b))));
  return null;
}
async function variants(tag, id, spec, value, inputs) {
  const t = spec.type === 'graph-input' ? 'parts' : spec.type;
  if (t === 'expression') {
    await expect(tag + ' +1', spec, value, `(${value}) + 1`, 'wrong');
    await expect(tag + ' x-swap', spec, value, `(${value}) + x`, 'wrong');
    if (spec.expanded || spec.simplified) await expect(tag + ' unexpanded', spec, value, `(x + 1)*(${value}) - x*(${value})`, 'right-value');
    if (spec.factored) { const e = expandedOf(id, inputs); if (e) await expect(tag + ' expanded', spec, value, e, 'right-value'); }
    await expect(tag + ' same', spec, value, value, 'correct');
  } else if (t === 'point') {
    await expect(tag + ' x+1', spec, value, [bumpQ(value[0]), value[1]], 'wrong');
    if (value[0] !== value[1]) await expect(tag + ' swapped', spec, value, [value[1], value[0]], 'wrong');
  } else if (spec.parts || t === 'parts') {
    const k = Object.keys(value);
    const v2 = { ...value };
    if (Array.isArray(value.b)) v2.b = [value.b[0], bumpQ(value.b[1])]; else v2.b = ['2 real roots', '1 repeated root', 'no real roots'].find((o) => o !== value.b);
    await expect(tag + ' part b wrong', spec, value, v2, 'wrong');
    const v1 = { ...value, a: Array.isArray(value.a) ? [bumpQ(value.a[0]), value.a[1]] : bumpQ(value.a) };
    await expect(tag + ' part a wrong', spec, value, v1, 'wrong');
    await expect(tag + ' same', spec, value, value, 'correct'); void k;
  } else if (t === 'choice') {
    for (const o of spec.options) if (o !== value) await expect(tag + ' other option', spec, value, o, 'wrong');
  } else if (t === 'list' && spec.ordered) {
    await expect(tag + ' z+1', spec, value, [value[0], value[1], bumpQ(value[2])], 'wrong');
  }
}
for (const T0 of ['B15', 'B16', 'B17', 'B18']) {
  const mod = await import(`../../src/gen/${T0}.js`);
  for (const [id, g] of Object.entries(mod.gens)) for (let L = 1; L <= 4; L++) for (let s = 0; s < NS; s++) {
    const pid = problemId(id, g.version, L, s); const x = g.draw(L, rngFor(pid)); const p = g.build(L, x);
    await variants(`${id} L${L}`, id, specFor(skills, id, L, p.answer.params), p.answer.value, x);
  }
  for (const [id, g] of Object.entries(mod.fullProblems)) for (let L = 1; L <= 4; L++) for (let s = 0; s < NS; s++) {
    const pid = problemId(id, g.version, L, s); const x = g.draw(L, rngFor(pid)); const p = g.build(L, x);
    for (const st of p.steps) await variants(`${id}/${st.subskill} L${L}`, st.subskill === 'B17.fully' ? id : st.subskill, specFor(skills, st.subskill, L, st.answer.params), st.answer.value, x);
  }
}
console.log(fails.map((f) => JSON.stringify(f)).join('\n'));
console.log(bad ? `${bad} of ${n} VARIANT CHECKS FAILED` : `ALL ${n} VARIANT CHECKS PASS`);
process.exit(bad ? 1 : 0);
