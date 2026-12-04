// Stress run + contract check for generator topics (Contract §3).
// Usage: node tools/stress.mjs A3 [A4 ...] [--seeds=1000]
// Writes out/<topic>.jsonl (one line per problem: id, sub, level, seed, inputs, answer.value, spec) for the SymPy oracle.
import fs from 'node:fs';
import { rngFor } from '../src/core/rng.js';
import { problemId } from '../src/core/ids.js';
import { specFor } from '../src/core/spec.js';
import { TOPIC_FILES } from '../src/gen/index.js';
const args = process.argv.slice(2); const NS = +((args.find((a) => a.startsWith('--seeds=')) || '--seeds=1000').split('=')[1]);
const topics = args.filter((a) => !a.startsWith('--'));
const skills = JSON.parse(fs.readFileSync(new URL('../data/skills.json', import.meta.url)));
let fails = 0; const fail = (m) => { fails++; if (fails < 40) console.log('FAIL', m); };
const isStr = (x) => typeof x === 'string' && x.length > 0;
for (const t of topics) {
  const mod = await import(new URL('../src/gen/' + TOPIC_FILES[t].slice(2), import.meta.url));
  const out = fs.createWriteStream(new URL(`../out/${t}.jsonl`, import.meta.url));
  const expected = skills.subskills.filter((s) => s.topic === t).map((s) => s.id);
  for (const id of expected) if (!mod.gens[id]) fail(`${t}: missing generator ${id}`);
  for (const [id, g] of Object.entries(mod.gens)) {
    if (!expected.includes(id)) fail(`${id}: not a sub-skill of ${t}`);
    if (!Number.isInteger(g.version)) fail(`${id}: version missing`);
    const row = [];
    for (let L = 1; L <= 4; L++) {
      const seen = new Set(); let n = 0;
      for (let seed = 0; seed < NS; seed++) {
        const pid = problemId(id, g.version, L, seed);
        let inputs, p;
        try { inputs = g.draw(L, rngFor(pid)); p = g.build(L, JSON.parse(JSON.stringify(inputs))); }
        catch (e) { fail(`${pid}: threw ${e.message}`); continue; }
        if (!isStr(p.prompt)) fail(`${pid}: prompt`);
        if (!p.answer || p.answer.value === undefined || p.answer.value === null) fail(`${pid}: answer.value`);
        if (!isStr(p.answer && p.answer.display)) fail(`${pid}: answer.display`);
        if (!Array.isArray(p.solution) || !p.solution.length || !p.solution.every(isStr)) fail(`${pid}: solution`);
        if (/NaN|undefined|Infinity|\[object/.test(JSON.stringify(p))) fail(`${pid}: bad text ${JSON.stringify(p).slice(0, 160)}`);
        const p2 = g.build(L, JSON.parse(JSON.stringify(inputs)));
        if (JSON.stringify(p2) !== JSON.stringify(p)) fail(`${pid}: build not deterministic from inputs`);
        let spec; try { spec = specFor(skills, id, L, p.answer.params); } catch (e) { fail(`${pid}: spec ${e.message}`); }
        const k = JSON.stringify(inputs); if (!seen.has(k)) { seen.add(k); n++; }
        out.write(JSON.stringify({ id: pid, sub: id, level: L, seed, inputs, value: p.answer.value, spec }) + '\n');
      }
      row.push(`L${L} ${n}`);
    }
    console.log(`${id}: distinct inputs per ${NS} seeds: ${row.join(', ')}`);
  }
  for (const [fid, fp] of Object.entries(mod.fullProblems || {})) {
    for (let L = 1; L <= 4; L++) for (let seed = 0; seed < Math.min(NS, 200); seed++) {
      const pid = problemId(fid, fp.version, L, seed);
      try { const inp = fp.draw(L, rngFor(pid)); const p = fp.build(L, inp);
        if (!isStr(p.prompt) || !Array.isArray(p.steps) || !p.steps.length) fail(`${pid}: full-problem shape`);
        for (const st of p.steps) if (!isStr(st.subskill) || !st.answer || st.answer.value === undefined) fail(`${pid}: step shape`);
        out.write(JSON.stringify({ id: pid, sub: fid, level: L, seed, inputs: inp, value: p.answer.value, steps: p.steps.map((s) => ({ sub: s.subskill, value: s.answer.value })) }) + '\n');
      } catch (e) { fail(`${pid}: threw ${e.message}`); }
    }
  }
  await new Promise((r) => out.end(r));
}
console.log(fails ? `${fails} FAILURES` : 'ALL CONTRACT CHECKS PASS');
process.exit(fails ? 1 : 0);
