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

// ---------- the in-progress Train session survives a reload (R2-3) ----------
// Saved on every answer: {savedAt, sess: {id, items, i, served, total, stats, stuck, cur}}. Older than a day: dropped.
const TRAIN_KEY = 'mathPractice.trainSession.v1';
const TRAIN_MAX_AGE = 24 * 3600 * 1000;
export function saveTrainSession(sess) {
  try {
    if (!sess || sess.done) { localStorage.removeItem(TRAIN_KEY); return; }
    const { id, key, mode, title, items, i, served, total, stats, stuck, tries } = sess;
    const cur = sess.cur ? { item: sess.cur.item, pending: sess.cur.pending, problem: sess.cur.problem || null, tried: sess.cur.tried || null } : null;
    localStorage.setItem(TRAIN_KEY, JSON.stringify({ savedAt: Date.now(), sess: { id, key, mode, title, items, i, served, total, stats, stuck: !!stuck, tries, cur } }));
  } catch (e) { console.warn('Could not save the session', e); }
}
export function loadTrainSession() {
  try {
    const raw = localStorage.getItem(TRAIN_KEY);
    if (!raw) return null;
    const o = JSON.parse(raw);
    if (!o || !o.sess || !Array.isArray(o.sess.items) || !(Date.now() - o.savedAt < TRAIN_MAX_AGE) || o.savedAt > Date.now() + 60000) { localStorage.removeItem(TRAIN_KEY); return null; }
    return { ...o.sess, done: false };
  } catch { return null; }
}
export function dropTrainSession() { try { localStorage.removeItem(TRAIN_KEY); } catch { /* storage blocked */ } }
// The Train session in memory, or the saved one after a reload.
export function activeTrain() {
  if (!ctx.active.train) { const s = loadTrainSession(); if (s) ctx.active.train = s; }
  return ctx.active.train && !ctx.active.train.done ? ctx.active.train : null;
}
// Progress replaced (import, reset): forget every session in progress.
export function dropActive({ erase = false } = {}) { ctx.active = {}; dropTrainSession(); if (erase) try { localStorage.removeItem('mathPractice.placement.v1'); } catch { /* blocked */ } }

// ---------- first-visit placement (R2-1) ----------
// {done: bool}: the placement walk is offered on Home until the learner starts training.
const PLACE_KEY = 'mathPractice.placement.v1';
export function placementState() { try { return JSON.parse(localStorage.getItem(PLACE_KEY) || 'null') || {}; } catch { return {}; } }
export function setPlacement(o) { try { localStorage.setItem(PLACE_KEY, JSON.stringify({ ...placementState(), ...o })); } catch { /* storage blocked */ } }
export function totalLevels() { return ctx.skills.subskills.reduce((n, s) => n + levelsGained(s.id), 0); }
// A topic counts as placed when every sub-skill has at least the test-out levels (1–3).
export function topicPlaced(t) {
  const subs = ctx.skills.subskills.filter((s) => s.topic === t);
  return subs.length > 0 && subs.every((s) => levelsGained(s.id) >= 3);
}
// The next built topic in study order that isn't placed yet (the placement walk's current stop).
export function nextPlacementTopic() {
  const built = new Set(ctx.builtTopics.filter((t) => !ctx.badTopics.has(t)));
  return ctx.skills.studyOrder.find((t) => built.has(t) && !topicPlaced(t)) || null;
}
export function dueReviewCount() {
  try { return (engine.dueReviews(ctx.state, Date.now()) || []).length; } catch { return 0; }
}
