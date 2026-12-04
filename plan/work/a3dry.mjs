// Dry run of the A3 pilot text against generated seeds (Topic Map v5, section 3.3 and section 5 rulings).
// Usage: node a3dry.mjs [seedsPerLevel=1000] > out/report.md ; python3 a3_oracle.py out/a3.jsonl ../skills.json
// Writes out/a3.jsonl (inputs, answers, mistake values) for the SymPy oracle and out/examples.md (worked examples filled from inputs).
import fs from 'node:fs';
import { IDS, generate, fromInputs, show } from './a3gen.mjs';
const NS = +(process.argv[2] || 1000);
const SK = JSON.parse(fs.readFileSync(new URL('../skills.json', import.meta.url)));
const TJ = JSON.parse(fs.readFileSync(new URL('../teaching/A3.json', import.meta.url)));
const sub = (id) => SK.subskills.find((s) => s.id === id);
const SLOT = /\{([A-Za-z0-9]+)\}/g;
const byLevel = (x, L) => { if (typeof x === 'string' || Array.isArray(x)) return x;
  for (const [k, v] of Object.entries(x)) { const [a, b] = k.split('-').map(Number); if (L >= a && L <= (b ?? a)) return v; } throw new Error('no level ' + L); };
const fill = (t, slots, extra) => t.replace(SLOT, (_, k) => { const v = k in extra ? extra[k] : slots[k]; if (v === undefined) throw new Error(`unfilled {${k}} in "${t}"`); return String(v); });
const emptyUsed = (t, slots, extra) => [...t.matchAll(SLOT)].map((m) => m[1]).filter((k) => String(k in extra ? extra[k] : slots[k]) === '');
// degenerate fills: "X = X", "X → X", empty slots, doubled spaces, dangling punctuation, "+ −"
const DEGEN = [/(^|[\s(:;])([^\s=,;:()]+) = \2(?=$|[\s.,;)])/, /(^|[\s(:;])([^\s=,;:()]+) → \2(?=$|[\s.,;)])/, / {2}/, / [.,:;]/, /[:=] *$/, /\( *\)/, /[+−×÷] [+−×÷]/, /\band (and|,|\.)/];
// an equation side is the text between clause breaks (: ; , . and so then) and " = " or " → "
const selfEqual = (s) => s.replace(/\*\*/g, '').split(/[:;,]|\. |\band\b|\bso\b|\bthen\b|\(|\)/).some((cl) => {
  const sides = cl.split(/ = | → /).map((x) => x.trim()); return sides.some((x, i) => i > 0 && x && x === sides[i - 1]); });
const degenerate = (s) => selfEqual(s) || DEGEN.slice(2).some((re) => re.test(s));
const tokenHas = (s, t) => new RegExp(`(^|[\\s(:;,])${t.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}(?=$|[\\s.,;:)])`).test(s);
const out = []; const rep = []; const examples = []; let problems = 0; const bad = { unfilled: 0, degenerate: 0, reveal: 0, solution: 0, lines: 0 }; const samples = [];
const note = (kind, id, text) => { bad[kind]++; if (samples.filter((x) => x.startsWith(kind)).length < 12) samples.push(`${kind}: ${id}: ${text}`); };

function checkText(kind, pid, t, slots, extra, mustFillAll = true) {
  let s; try { s = fill(t, slots, extra); } catch (e) { note('unfilled', pid, e.message); return null; }
  if (mustFillAll && emptyUsed(t, slots, extra).length) note('degenerate', pid, `${kind}: empty slot ${emptyUsed(t, slots, extra)} in "${s}"`);
  else if (degenerate(s)) note('degenerate', pid, `${kind}: "${s}"`);
  return s;
}
function solutionLines(sol, slots, extra) {
  return sol.filter((ln) => !ln.startsWith('?') || emptyUsed(ln.slice(1), slots, extra).length === 0).map((ln) => (ln.startsWith('?') ? ln.slice(1) : ln));
}
for (const id of IDS) {
  const S = sub(id), T = TJ.subskills[id];
  // worked example = the solution filled from the example's inputs
  const ex = fromInputs(id, T.example.level, T.example.inputs);
  const exLines = solutionLines(byLevel(T.solution, T.example.level), ex.slots, { right: ex.rightText }).map((l) => fill(l, ex.slots, { right: ex.rightText }));
  examples.push(`- **${id}** (L${T.example.level}, ${JSON.stringify(T.example.inputs)}): ${exLines.join(' / ')}`);
  if (!exLines[exLines.length - 1].includes(`**${ex.rightText}`) && !exLines[exLines.length - 1].includes(ex.rightText)) note('solution', id, 'worked example bold line');
  for (let L = 1; L <= 4; L++) {
    const st = { n: 0, distinct: new Set(), covNew: 0, covOld: 0, applicable: 0, dropCorrect: 0, combinedUsed: 0, shown: S.mistakes.map(() => 0), lines: [99, 0], form: 0 };
    for (let seed = 0; seed < NS; seed++) {
      const p = generate(id, L, seed); problems++; st.n++; st.distinct.add(JSON.stringify(p.inputs));
      const tagged = p.mistakes.filter((m) => S.mistakes[m.index].levels.includes(L) && S.mistakes[m.index].kind === 'value');
      out.push(JSON.stringify({ id, level: L, inputs: p.inputs, right: p.right, mistakes: tagged.map((m) => ({ index: m.index, key: m.key })) }));
      st.applicable += tagged.length;
      const live = tagged.filter((m) => m.key !== p.right); st.dropCorrect += tagged.length - live.length;
      // old ruling (v4): also drop any mistake whose answer equals another mistake's answer
      if (live.some((m) => !live.some((o) => o !== m && o.key === m.key))) st.covOld++;
      // new ruling (v5): group equal answers; combined message if written for exactly that set, else the first listed
      const groups = new Map(); for (const m of live) { if (!groups.has(m.key)) groups.set(m.key, []); groups.get(m.key).push(m.index); }
      if (groups.size) st.covNew++;
      const qText = checkText('question', p.id, byLevel(T.question, L), p.slots, {});
      for (const [k, idx] of groups) {
        idx.sort((a, b) => a - b);
        const comb = (T.combined || []).find((c) => c.mistakes.length === idx.length && c.mistakes.every((x) => idx.includes(x - 1)));
        const msg = comb || T.messages[idx[0]]; if (comb) st.combinedUsed++; st.shown[idx[0]]++;
        const wrongText = id === 'A3.order' ? k.split('|').map((kk) => show(p.inputs.fractions.find((f) => { try { return generateKey(f) === kk; } catch { return false; } }) ?? kk)).join(', ') : k.replace('-', '−');
        const extra = { right: p.rightText, wrong: wrongText };
        const nudge = checkText('nudge', p.id, msg.nudge, p.slots, extra); checkText('answer', p.id, msg.answer, p.slots, extra);
        if (nudge && !/^\d+$/.test(p.rightText) && id !== 'A3.compare' && tokenHas(nudge, p.rightText) && !tokenHas(qText, p.rightText)) note('reveal', p.id, `nudge "${nudge}" shows ${p.rightText}`);
      }
      for (const f of p.form || []) { st.form++; const m = T.messages[f.index]; const nudge = checkText('form nudge', p.id, m.nudge, p.slots, { right: p.rightText });
        checkText('form answer', p.id, m.answer, p.slots, { right: p.rightText }); if (nudge && tokenHas(nudge, p.rightText)) note('reveal', p.id, `form nudge "${nudge}"`); }
      const sol = solutionLines(byLevel(T.solution, L), p.slots, { right: p.rightText });
      sol.forEach((ln) => checkText('solution', p.id, ln, p.slots, { right: p.rightText }));
      st.lines = [Math.min(st.lines[0], sol.length), Math.max(st.lines[1], sol.length)];
      if (sol.length < 2 || sol.length > 5) note('lines', p.id, `${sol.length} solution lines`);
      const last = fill(sol[sol.length - 1], p.slots, { right: p.rightText });
      if (!/\*\*.+\*\*/.test(last) || !last.includes(p.rightText)) note('solution', p.id, `last line "${last}" lacks ${p.rightText}`);
      if (seed === 0 && L === 2) examples.push(`  - seed 0, L2: ${qText} → ${sol.map((l) => fill(l, p.slots, { right: p.rightText })).join(' / ')}`);
    }
    rep.push({ id, L, n: st.n, distinct: st.distinct.size, covNew: st.covNew / st.n, covOld: st.covOld / st.n, drop: st.applicable ? st.dropCorrect / st.applicable : 0,
      shown: st.shown.map((x) => x / st.n), combined: st.combinedUsed, form: st.form, lines: st.lines });
  }
}
import { parseQ } from './a3gen.mjs';
function generateKey(f) { return parseQ(f).toFraction(); }
fs.mkdirSync(new URL('./out/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('./out/a3.jsonl', import.meta.url), out.join('\n'));
fs.writeFileSync(new URL('./out/examples.md', import.meta.url), examples.join('\n') + '\n');
const pct = (x) => (x * 100).toFixed(0).padStart(3) + '%';
console.log('| Sub-skill | L | distinct inputs | message coverage v5 (v4 ruling) | drop = correct | shown per mistake | combined | form msgs | solution lines |');
console.log('|---|---|---|---|---|---|---|---|---|');
for (const r of rep) console.log(`| ${r.id} | ${r.L} | ${r.distinct} | ${pct(r.covNew)} (${pct(r.covOld)}) | ${pct(r.drop)} | ${r.shown.map(pct).join(' / ')} | ${r.combined} | ${r.form} | ${r.lines[0]}–${r.lines[1]} |`);
console.log(`\nProblems: ${problems}. Unfilled slots: ${bad.unfilled}. Degenerate fills: ${bad.degenerate}. Nudges showing the answer: ${bad.reveal}. Solutions not ending in the bold answer: ${bad.solution}. Solutions outside 2–5 lines: ${bad.lines}.`);
if (samples.length) console.log(samples.join('\n'));
