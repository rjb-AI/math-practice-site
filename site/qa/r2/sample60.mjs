// 60 random problems spread over the 90 sub-skills and 4 levels, for reading as a teacher.
import { TOPIC_FILES, loadTopic } from '../../src/gen/index.js';
import { problemId } from '../../src/core/ids.js';
import { rngFor } from '../../src/core/rng.js';
import fs from 'fs';
const skills = JSON.parse(fs.readFileSync(new URL('../../data/skills.json', import.meta.url)));
const subs = skills.subskills.filter((s) => TOPIC_FILES[s.topic]);
let x = 20261205; const rnd = () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648);
const order = subs.map((s) => [rnd(), s]).sort((a, b) => a[0] - b[0]).map((a) => a[1]).slice(0, 60);
order.sort((a, b) => subs.indexOf(a) - subs.indexOf(b));
const out = [];
let i = 0;
for (const s of order) {
  const m = await loadTopic(s.topic); const g = m.gens[s.id];
  const level = (i++ % 4) + 1; const seed = Math.floor(rnd() * 1e6);
  const pid = problemId(s.id, g.version, level, seed);
  const inp = g.draw(level, rngFor(pid)); const p = g.build(level, inp);
  out.push(`### ${pid}  (${s.name})\nPROMPT: ${p.prompt}\nANSWER: ${JSON.stringify(p.answer.value)}  display ${p.answer.display}  params ${JSON.stringify(p.answer.params || {})}\nSOLUTION:\n${(p.solution || []).map((l) => '  - ' + l).join('\n')}${p.figure ? '\nFIGURE: ' + p.figure.type : ''}\n`);
}
console.log(subs.length, 'subs');
fs.writeFileSync(new URL('./sample60.txt', import.meta.url), out.join('\n'));
