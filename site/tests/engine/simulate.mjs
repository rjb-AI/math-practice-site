// Scripted learners over a simulated clock. Run directly for a report:
//   node tests/engine/simulate.mjs [days]
import * as E from '../../src/engine/index.js';
import { skills, BUILT, rngOf } from './helpers.mjs';
import { cyrb128 } from '../../src/core/rng.js';

export const PROFILES = {
  strong:  { base: [0.92, 0.88, 0.84, 0.80], learn: 0.010, cap: 0.97, review: 0.93, days: () => true },
  weak:    { base: [0.70, 0.60, 0.50, 0.42], learn: 0.012, cap: 0.88, review: 0.75, days: () => true },
  coaster: { base: [0.98, 0.97, 0.96, 0.95], learn: 0.000, cap: 0.99, review: 0.97, days: () => true },
  // practises on ~45% of days and takes a 10-day break (days 20–29); forgets more after gaps
  skipper: { base: [0.85, 0.78, 0.70, 0.62], learn: 0.010, cap: 0.93, review: 0.85, days: (d, rng) => !(d >= 20 && d < 30) && rng() < 0.45 },
};

const START = new Date(2027, 0, 4, 19, 0, 0); // a Monday, 7 pm local

export function simulate(name, { days = 60, seed = 1, built = BUILT } = {}) {
  const prof = PROFILES[name];
  const cat = E.catalogFrom(skills, built);
  const rng = rngOf(seed * 101 + name.length);
  const tries = {};                                  // practice count per sub-skill|level (learning)
  const diff = (id) => (cyrb128(id)[0] / 4294967296 - 0.5) * 0.1; // fixed ±0.05 per sub-skill
  let lastDay = -1;
  const pOf = (id, level, kind, day) => {
    if (kind === 'review') return Math.max(0.3, prof.review + diff(id) - (day - lastDay > 3 ? 0.08 : 0));
    const k = `${id}|${level}`;
    let p = Math.min(prof.cap, prof.base[level - 1] + diff(id) + prof.learn * (tries[k] || 0));
    if (kind === 'rescue') p = Math.min(prof.cap, p + 0.1);  // just saw the worked solution
    return p;
  };
  let st = E.createState();
  const daily = [];
  let served = 0, sessions = 0;
  for (let day = 0; day < days; day++) {
    const sessionStart = new Date(START.getFullYear(), START.getMonth(), START.getDate() + day, 19, 0, 0).getTime();
    const pile = E.reviewPile(st, sessionStart);
    if (!prof.days(day, rng)) { daily.push({ day, practised: false, ...pile, mastered: totalMastered(st) }); continue; }
    sessions++;
    let t = sessionStart;
    const plan = E.buildSession(st, cat, { now: t, rng });
    let n = 0;
    const answer = (item) => {
      const k = `${item.subskill}|${item.level}`;
      const p = pOf(item.subskill, item.level, item.kind, day);
      const c1 = rng() < p;
      const meta = { subskill: item.subskill, level: item.level, kind: item.kind, prereq: item.prereq, mode: 'train', session: `s${day}` };
      st = E.recordAnswer(st, { ...meta, correct: c1, at: (t += 60000) }, cat).state;
      if (!c1 && (item.kind === 'frontier' || item.kind === 'review')) {
        const c2 = rng() < p * 0.5;
        st = E.recordAnswer(st, { ...meta, correct: c2, at: (t += 60000), attempt: 2 }, cat).state;
      }
      tries[k] = (tries[k] || 0) + 1;
      n++; served++;
    };
    for (const planned of plan) {
      let u;
      while ((u = E.nextUp(st)) && n < 40) answer(u);
      if (n >= 40) break;
      const it = E.serveItem(st, cat, planned);
      if (it) answer(it);
    }
    lastDay = day;
    daily.push({ day, practised: true, ...pile, mastered: totalMastered(st), served: n });
  }
  const end = START.getTime() + days * 86400000;
  const weeks = [];
  for (let w = 0; w < Math.ceil(days / 7); w++) {
    const wEnd = new Date(START.getFullYear(), START.getMonth(), START.getDate() + w * 7 + 6, 23, 0, 0).getTime();
    weeks.push(E.weekly(st, Math.min(wEnd, end)).gained);
  }
  const placedLevels = Object.values(st.skills).reduce((a, s) => a + s.placed, 0);
  return {
    name, days, sessions, served,
    levelsGained: totalMastered(st) - placedLevels,
    subskillsDone: Object.values(st.skills).filter((s) => s.mastered === 4).length,
    maxDue: Math.max(...daily.map((d) => d.due)), maxScheduled: Math.max(...daily.map((d) => d.scheduled)),
    duePerWeek: weeks.map((_, w) => Math.max(0, ...daily.slice(w * 7, w * 7 + 7).map((d) => d.due))),
    weeklyGained: weeks,
    stats: { ...st.stats }, daily, state: st,
  };
}

const totalMastered = (st) => Object.values(st.skills).reduce((a, s) => a + s.mastered, 0);

export function report(rs) {
  const lines = [];
  for (const r of rs) {
    lines.push(`${r.name.padEnd(8)} sessions ${String(r.sessions).padStart(2)}, problems ${r.served}, levels gained ${r.levelsGained} (${r.subskillsDone} sub-skills done)`);
    lines.push(`         weekly gained: ${r.weeklyGained.join(' ')}`);
    lines.push(`         review due (max per week): ${r.duePerWeek.join(' ')} | max due ${r.maxDue}, max scheduled ${r.maxScheduled}`);
    const s = r.stats;
    lines.push(`         rescues ${s.rescues} (${(s.rescues / r.sessions).toFixed(2)}/session), prereq detours ${s.prereqSuggested}, jump tests offered ${s.jumpOffered} (passed ${s.jumpPassed}, failed ${s.jumpFailed})`);
  }
  return lines.join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const days = Number(process.argv[2]) || 60;
  console.log(report(Object.keys(PROFILES).map((n) => simulate(n, { days }))));
}
