// App context: data, engine state, saving, and the adapters between the UI and the other modules.
// Every call into another agent's module goes through this file, so integration fixes live in one place.
import * as engine from '../engine/index.js';
import { check } from '../check/index.js';
import { loadTopic, TOPIC_FILES } from '../gen/index.js';
import { problemId, genId } from '../core/ids.js';
import { rngFor } from '../core/rng.js';
import { specFor, resolveSpec } from '../core/spec.js';

export const STRANDS = {
  A: 'Number and Arithmetic', B: 'Algebra', C: 'Functions and Precalculus',
  D: 'Geometry', E: 'Trigonometry, Vectors and Phasors', F: 'Statistics and Probability',
};

export const topicOf = (id) => String(id).split('.')[0];
export const evType = (e) => (typeof e === 'string' ? e : e && (e.type || e.kind || e.event));

export const ctx = {
  engine, skills: null, catalog: null, state: null,
  subById: new Map(), topicById: new Map(), fpById: new Map(),
  builtTopics: Object.keys(TOPIC_FILES),
  mods: new Map(), hints: new Map(), badTopics: new Set(),
  active: {},          // in-progress sessions by route, so leaving and coming back resumes
};

const dataURL = (p) => new URL('../../data/' + p, import.meta.url);

export async function boot() {
  const res = await fetch(dataURL('skills.json'));
  if (!res.ok) throw new Error('skills.json: HTTP ' + res.status);
  const skills = await res.json();
  ctx.skills = skills;
  for (const t of skills.topics) ctx.topicById.set(t.id, t);
  for (const s of skills.subskills) ctx.subById.set(s.id, s);
  for (const f of skills.fullProblems || []) ctx.fpById.set(f.id, f);
  ctx.builtTopics = await probeBuilt();
  ctx.catalog = engine.catalogFrom(skills, ctx.builtTopics);
  let st = null;
  try { st = engine.loadState(); } catch (e) { console.warn('loadState failed, starting fresh', e); }
  ctx.state = st || engine.createState();
}

// A topic counts as built when its generator file is registered and present (HEAD request, no code loaded).
async function probeBuilt() {
  const ids = Object.keys(TOPIC_FILES);
  const ok = await Promise.all(ids.map(async (t) => {
    try { const r = await fetch(new URL('../gen/' + TOPIC_FILES[t].replace(/^\.\//, ''), import.meta.url), { method: 'HEAD' }); return r.ok || r.status === 405; }
    catch { return true; } // host can't answer HEAD: assume built; a failed load is handled per problem
  }));
  return ids.filter((t, i) => ok[i]);
}

export function persist(state) {
  if (state) ctx.state = state;
  try { engine.saveState(ctx.state); return true; } catch (e) { console.warn('saveState failed', e); return false; }
}

// ---------- engine adapters ----------
export function record(ans) {
  const { state, events } = engine.recordAnswer(ctx.state, { at: Date.now(), ...ans }, ctx.catalog);
  persist(state);
  return events || [];
}

export function frontierList() {
  try { return engine.frontier(ctx.state, ctx.catalog) || []; } catch (e) { console.warn('frontier failed', e); return []; }
}

export function weeklyInfo() {
  try { const w = engine.weekly(ctx.state, Date.now()) || {}; return { target: w.target ?? 8, gained: w.gained ?? 0 }; }
  catch (e) { console.warn('weekly failed', e); return { target: 8, gained: 0 }; }
}

// Levels gained on a sub-skill (0–4). Uses engine.levelsGained if the engine exports it; otherwise reads common state shapes.
export function levelsGained(sub) {
  if (typeof engine.levelsGained === 'function') return engine.levelsGained(ctx.state, sub) || 0;
  const s = ctx.state || {};
  const rec = s.skills?.[sub] ?? s.subskills?.[sub] ?? s.subs?.[sub] ?? s.progress?.[sub];
  if (!rec) return 0;
  for (const k of ['mastered', 'learned', 'levelsLearned', 'gained']) {
    if (Array.isArray(rec[k])) return rec[k].length;
    if (typeof rec[k] === 'number') return rec[k];
  }
  if (typeof rec.highest === 'number') return rec.highest;
  if (typeof rec.level === 'number') return Math.max(0, rec.level - 1);
  return 0;
}

// Current working level for free practice (frontier level if on the frontier, else levels gained + 1, max 4)
export function workingLevel(sub) {
  const f = frontierList().find((x) => x.subskill === sub);
  return f ? f.level : Math.min(4, levelsGained(sub) + 1);
}

export function setWeeklyTarget(n) { persist(engine.setWeeklyTarget(ctx.state, n)); }

// ---------- names ----------
export const topicName = (t) => ctx.topicById.get(t)?.name || t;
export function subName(sub) { return ctx.subById.get(sub)?.name || sub; }
export const frontierLabel = (f) => `${topicOf(f.subskill)} ${topicName(topicOf(f.subskill))} · ${subName(f.subskill)} · Level ${f.level}`;

// ---------- generators ----------
export async function topicModule(t) {
  if (ctx.mods.has(t)) return ctx.mods.get(t);
  if (!TOPIC_FILES[t]) throw new Error(`Topic ${t} isn't built yet`);
  try { const m = await loadTopic(t); ctx.mods.set(t, m); return m; }
  catch (e) { ctx.badTopics.add(t); throw e; }
}

const seed = () => Math.floor(Math.random() * 2147483647);

// One problem for (sub, level). Retries a few seeds; throws if the generator keeps failing.
export async function makeProblem(sub, level) {
  const mod = await topicModule(topicOf(sub));
  const g = mod.gens?.[sub];
  if (!g) throw new Error('No generator for ' + sub);
  let err;
  for (let i = 0; i < 4; i++) {
    const pid = problemId(sub, g.version, level, seed());
    try {
      const inputs = g.draw(level, rngFor(pid));
      const p = g.build(level, inputs);
      const spec = specFor(ctx.skills, sub, level, p.answer?.params);
      return { pid, sub, level, prompt: p.prompt, answer: p.answer, solution: p.solution || [], figure: p.figure, spec };
    } catch (e) { err = e; console.warn('Generator failed for', pid, e); }
  }
  throw err;
}

export async function listFullProblems(t) {
  const mod = await topicModule(t);
  return Object.keys(mod.fullProblems || {});
}

export async function makeFullProblem(fpId, level) {
  const t = topicOf(fpId);
  const mod = await topicModule(t);
  const g = mod.fullProblems?.[fpId];
  if (!g) throw new Error('No full problem ' + fpId);
  const pid = problemId(fpId, g.version, level, seed());
  const p = g.build(level, g.draw(level, rngFor(pid)));
  const data = ctx.fpById.get(fpId);
  const steps = (p.steps || []).map((s, i) => {
    const d = data?.steps?.[i];
    let spec;
    if (d && d.subskill === s.subskill && d.specFrom !== 'subskill' && d.answerSpec) spec = { ...resolveSpec(d.answerSpec, level), ...(s.answer?.params || {}), level, subskill: s.subskill };
    else spec = specFor(ctx.skills, s.subskill, level, s.answer?.params);
    return { ...s, spec };
  });
  return { pid, id: fpId, level, prompt: p.prompt, steps, answer: p.answer, solution: p.solution || [], figure: p.figure };
}

export async function checkAnswer(spec, expected, input) {
  try { return (await check(spec, expected, input)) || { verdict: 'wrong' }; }
  catch (e) { console.warn('check failed', e); return { verdict: 'wrong', note: "Couldn't read that answer." }; }
}

// ---------- hints and figures ----------
export async function hintFor(sub) {
  const t = topicOf(sub);
  if (!ctx.hints.has(t)) {
    ctx.hints.set(t, fetch(dataURL(`hints/${t}.json`)).then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
  }
  return (await ctx.hints.get(t))[sub] || null;
}

let figMod = null;
export async function figureSVG(spec) {
  if (!spec) return null;
  try { figMod ||= await import('../figure/index.js'); return figMod.renderFigure(spec); }
  catch (e) { console.warn('Figure failed', e); return null; }
}

export { genId };
