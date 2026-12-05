// Scan worked solutions: canned lines (same text in >=80% of problems, with digits), "a = a" repeats, prompt repeated as line 1 twice, length.
import { TOPIC_FILES, loadTopic } from '../../src/gen/index.js';
import { rngFor } from '../../src/core/rng.js';
import fs from 'fs';
const skills = JSON.parse(fs.readFileSync(new URL('../../data/skills.json', import.meta.url)));
const subs = skills.subskills.filter((s) => TOPIC_FILES[s.topic]);
const rep = { canned: [], selfEq: [], dupLine: [], noMethod: [] };
for (const s of subs) {
  const m = await loadTopic(s.topic); const g = m.gens[s.id];
  for (const L of [1, 2, 3, 4]) {
    const cnt = new Map(); let N = 60; let selfEq = 0, dup = 0, short = 0, ex = {};
    for (let i = 0; i < N; i++) {
      const p = g.build(L, g.draw(L, rngFor(`scan.${s.id}.${L}.${i}`)));
      const sol = p.solution || [];
      new Set(sol).forEach((l) => cnt.set(l, (cnt.get(l) || 0) + 1));
      for (const l of sol) {
        const mm = l.match(/\\\(([^()]*?)\\\)/g) || [];
        for (const seg of mm) { const parts = seg.slice(2, -2).split(/\s=\s/); for (let k = 1; k < parts.length; k++) if (parts[k].trim() === parts[k - 1].trim() && parts[k].trim()) { selfEq++; ex.selfEq ||= l; } }
      }
      for (let k = 1; k < sol.length; k++) if (sol[k - 1] && sol[k].startsWith(sol[k - 1]) && sol[k] !== sol[k-1] && !/^Answer/.test(sol[k])) { dup++; ex.dup ||= sol.slice(0, 2).join(' || '); }
      if (sol.length <= 2) { short++; ex.short ||= p.prompt + ' => ' + sol.join(' || '); }
    }
    for (const [l, c] of cnt) if (c >= N * 0.8 && /\d/.test(l.replace(/\\\(|\\\)/g, '')) && !/^Answer/.test(l) && N > 5 ) rep.canned.push(`${s.id} L${L} (${c}/${N}): ${l}`);
    if (selfEq) rep.selfEq.push(`${s.id} L${L} ${selfEq}/${N}: ${ex.selfEq}`);
    if (dup) rep.dupLine.push(`${s.id} L${L} ${dup}/${N}: ${ex.dup}`);
    if (short) rep.noMethod.push(`${s.id} L${L} ${short}/${N}: ${ex.short}`);
  }
}
for (const k in rep) { console.log(`\n== ${k} (${rep[k].length})`); rep[k].forEach((x) => console.log(x.slice(0, 260))); }
