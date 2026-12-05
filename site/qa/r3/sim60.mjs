// Round 3: a learner who trains one 20-problem session a day for 60 days (~80% right first try,
// second try right half the time), following the app's Train pick logic (session.js pick/advance).
// Writes qa/r3/sim60-state.json (final state) and prints daily size, timing, review pile and frontier.
import fs from 'node:fs';
import * as E from '../../src/engine/index.js';
import { sfc32 } from '../../src/core/rng.js';
const skills = JSON.parse(fs.readFileSync(new URL('../../data/skills.json', import.meta.url)));
const BUILT = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10', 'F56'];
const cat = E.catalogFrom(skills, BUILT);
const rng = sfc32(7, 8, 9, 10);
const P = +(process.argv[2] || 0.8);
const START = new Date(2027, 0, 4, 19, 0, 0);
let st = E.createState();
const rows = []; let errors = 0, totalServed = 0, firstRight = 0, firstTotal = 0;
const kinds = {}; const evs = {};
for (let day = 0; day < 60; day++) {
  let t = new Date(START.getFullYear(), START.getMonth(), START.getDate() + day, 19, 0, 0).getTime();
  const t0 = performance.now();
  const items = E.buildSession(st, cat, { size: 20, now: t, rng, mode: 'train' });
  const tBuild = performance.now() - t0;
  const sess = { i: 0, served: 0, id: 'train:' + t };
  let stuck = false;
  while (sess.served < 20) {
    let item, pending = false;
    const nu = E.nextUp(st);
    if (nu && !stuck) { item = nu; pending = true; }
    else {
      while (sess.i < items.length) {
        const rest = items.slice(sess.i + 1).filter((x) => x.kind === 'frontier').map((x) => x.subskill);
        const it = E.serveItem(st, cat, items[sess.i], { exclude: new Set(rest) });
        if (it) { item = it; break; }
        sess.i++;
      }
    }
    if (!item) break;
    kinds[item.prereq ? 'detour' : item.preview ? 'preview' : item.kind] = (kinds[item.prereq ? 'detour' : item.preview ? 'preview' : item.kind] || 0) + 1;
    try {
      const c1 = rng() < P;
      firstTotal++; if (c1) firstRight++;
      const meta = { subskill: item.subskill, level: item.level, kind: item.kind, mode: 'train', session: sess.id, ...(item.prereq ? { prereq: true } : {}) };
      let r = E.recordAnswer(st, { ...meta, correct: c1, at: (t += 45000), attempt: 1 }, cat); st = r.state;
      for (const e of r.events || []) evs[e.type || e] = (evs[e.type || e] || 0) + 1;
      if (!c1) { const c2 = rng() < 0.5; r = E.recordAnswer(st, { ...meta, correct: c2, at: (t += 30000), attempt: 2 }, cat); st = r.state; for (const e of r.events || []) evs[e.type || e] = (evs[e.type || e] || 0) + 1; }
      // the UI saves on every answer: round-trip through JSON like localStorage does
      st = E.migrate(JSON.parse(JSON.stringify(st)));
    } catch (e) { errors++; console.log('ERR', day, item, e.message); }
    if (!pending) sess.i++;
    sess.served++; totalServed++;
  }
  const json = JSON.stringify(st);
  const t1 = performance.now(); E.migrate(JSON.parse(json)); const fr = E.frontier(st, cat); const tLoad = performance.now() - t1;
  const pile = E.reviewPile ? E.reviewPile(st, t) : null;
  const due = E.dueReviews(st, t + 86400000 / 2).length;
  const mastered = Object.values(st.skills).reduce((n, s) => n + (s.mastered || 0), 0);
  rows.push({ day, served: sess.served, bytes: json.length, logLen: st.log.length, mastered, due, frontier: fr.slice(0, 3).map((f) => `${f.subskill}@${f.level}`).join(' '), tBuild: +tBuild.toFixed(1), tLoad: +tLoad.toFixed(1), pile });
}
for (const r of rows) if (r.day % 5 === 0 || r.day === 59) console.log(`day ${String(r.day).padStart(2)} served ${r.served} state ${r.bytes} B log ${r.logLen} levels ${r.mastered} due ${r.due} build ${r.tBuild}ms load ${r.tLoad}ms | ${r.frontier} | pile ${JSON.stringify(r.pile)}`);
console.log('first-try accuracy', (firstRight / firstTotal).toFixed(3), 'served', totalServed, 'errors', errors);
console.log('kinds', JSON.stringify(kinds));
console.log('events', JSON.stringify(evs));
const hl = Object.values(st.skills).map((s) => Object.values(s.hist || {}).reduce((n, a) => n + a.length, 0));
console.log('skills', Object.keys(st.skills).length, 'max hist entries per skill', Math.max(...hl), 'coast.last', st.coast.last.length, 'session', JSON.stringify(st.session).length, 'B');
const sizeParts = Object.fromEntries(Object.entries(st).map(([k, v]) => [k, JSON.stringify(v).length]));
console.log('size by part', JSON.stringify(sizeParts));
fs.writeFileSync(new URL('./sim60-state.json', import.meta.url), JSON.stringify(st));
