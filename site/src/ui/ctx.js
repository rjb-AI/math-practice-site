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
  storageOK: true,     // localStorage answered a test write at start-up
  saveFailed: false,   // the last save of progress (or of the Train session) failed: tell the learner (R3-2)
  notices: [],         // one-off messages for Home: repaired or unreadable saved data (R3-4, R3-5)
};

const dataURL = (p) => new URL('../../data/' + p, import.meta.url);

// Start-up. onProgress(fraction 0..1) is called as the big pieces arrive (skills.json streams its bytes).
export async function boot(onProgress = () => {}) {
  const res = await fetch(dataURL('skills.json'));
  if (!res.ok) throw new Error('skills.json: HTTP ' + res.status);
  const skills = JSON.parse(await readWithProgress(res, onProgress));
  ctx.skills = skills;
  for (const t of skills.topics) ctx.topicById.set(t.id, t);
  for (const s of skills.subskills) ctx.subById.set(s.id, s);
  for (const f of skills.fullProblems || []) ctx.fpById.set(f.id, f);
  ctx.builtTopics = await probeBuilt();
  ctx.catalog = engine.catalogFrom(skills, ctx.builtTopics);
  ctx.storageOK = probeStorage();
  ctx.saveFailed = !ctx.storageOK;
  let info = { state: null, status: 'none', repairs: [] };
  try { info = engine.loadStateInfo ? engine.loadStateInfo() : { state: engine.loadState(), status: 'ok', repairs: [] }; }
  catch (e) { console.warn('loadState failed, starting fresh', e); }
  if (info.status === 'repaired') {
    console.warn('Saved progress repaired:', info.repairs);
    ctx.notices.push('Some saved progress on this device was damaged. It has been repaired; levels you had may need a quick re-check.');
    persist(info.state);
  } else if (info.status === 'unreadable') {
    console.warn('Saved progress unreadable:', info.error);
    ctx.notices.push('Saved progress on this device couldn’t be read (it may be damaged, or from a newer version), so you’re starting fresh. The old copy is kept on this device, untouched.');
  }
  ctx.state = info.state || engine.createState();
}

async function readWithProgress(res, onProgress) {
  const total = +res.headers.get('content-length') || 0;
  if (!res.body || !total || typeof TextDecoder !== 'function') { const t = await res.text(); onProgress(1); return t; }
  const reader = res.body.getReader(); const dec = new TextDecoder(); let got = 0, text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    got += value.length; text += dec.decode(value, { stream: true });
    onProgress(Math.min(1, got / total));
  }
  return text + dec.decode();
}

// Can this page keep anything? (blocked in some embeds and private modes; full on some phones)
function probeStorage() {
  try { const k = 'mathPractice.__probe'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true; }
  catch { return false; }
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

// Save progress. Returns false (and flags it for the notices) when this device won't keep it (R3-2).
let stateSaveFailed = false, sessionSaveFailed = false;
// Once a save has failed in this visit the notice stays up: with storage nearly full, saves of different sizes
// can fail and succeed in turn, and a notice that comes and goes would be missed.
const syncSaveFlag = () => { ctx.saveFailed = ctx.saveFailed || !ctx.storageOK || stateSaveFailed || sessionSaveFailed; };
export function persist(state) {
  if (state) ctx.state = state;
  let ok = false;
  try { ok = engine.saveState(ctx.state) !== false; } catch (e) { console.warn('saveState failed', e); }
  if (!ok && !stateSaveFailed) console.warn('Progress could not be saved on this device (storage blocked or full).');
  stateSaveFailed = !ok; syncSaveFlag();
  return ok;
}
export const SAVE_NOTICE = 'Progress isn’t being saved on this device. Use Settings → Export to keep a copy.';

// A failed load caused by the connection (offline, host unreachable), not by the topic's code (R3-6).
export function isNetworkError(e) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  return /fetch|network|NetworkError|Load failed|import|ERR_INTERNET/i.test(String(e && (e.message || e)));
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
  catch (e) { if (!isNetworkError(e)) ctx.badTopics.add(t); throw e; } // offline: try again later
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
export const TRAIN_FORMAT = 2; // bump when the saved shape changes; a stored session that doesn't match is dropped
export function saveTrainSession(sess) {
  let ok = true;
  try {
    if (!sess || sess.done) { localStorage.removeItem(TRAIN_KEY); return true; }
    const { id, key, mode, title, items, i, served, total, stats, stuck, tries } = sess;
    const cur = sess.cur ? { item: sess.cur.item, pending: sess.cur.pending, problem: sess.cur.problem || null, tried: sess.cur.tried || null } : null;
    localStorage.setItem(TRAIN_KEY, JSON.stringify({ fmt: TRAIN_FORMAT, savedAt: Date.now(), sess: { id, key, mode, title, items, i, served, total, stats, stuck: !!stuck, tries, cur } }));
  } catch (e) { ok = false; if (!sessionSaveFailed) console.warn('Could not save the session', e); }
  sessionSaveFailed = !ok; syncSaveFlag();
  return ok;
}
// The saved session must have the shape this version writes (R3-5); anything else is dropped, with a notice.
const isItem = (x) => !!x && typeof x === 'object' && typeof x.subskill === 'string' && ctx.subById.has(x.subskill)
  && Number.isInteger(x.level) && x.level >= 1 && x.level <= 4 && typeof x.kind === 'string';
const isProblem = (p) => !!p && typeof p === 'object' && typeof p.prompt === 'string' && !!p.spec && typeof p.spec === 'object'
  && !!p.answer && typeof p.answer === 'object' && 'value' in p.answer && Array.isArray(p.solution);
export function validTrainSession(s) {
  if (!s || typeof s !== 'object' || s.mode !== 'train' || typeof s.id !== 'string') return false;
  if (!Array.isArray(s.items) || !s.items.length || !s.items.every(isItem)) return false;
  const nat = (x) => Number.isInteger(x) && x >= 0;
  if (!nat(s.i) || !nat(s.served) || !nat(s.total) || s.served > s.total || s.i > s.items.length) return false;
  const st = s.stats;
  if (!st || typeof st !== 'object' || !nat(st.answered) || !nat(st.firstRight) || !Array.isArray(st.levelUps) || !Array.isArray(st.results)) return false;
  if (s.cur != null) {
    if (typeof s.cur !== 'object' || !isItem(s.cur.item)) return false;
    if (s.cur.problem != null && !isProblem(s.cur.problem)) return false;
    if (s.cur.tried != null && (typeof s.cur.tried !== 'object' || !nat(s.cur.tried.attempts))) return false;
  }
  return true;
}
export function loadTrainSession() {
  let raw = null;
  try { raw = localStorage.getItem(TRAIN_KEY); } catch { return null; }
  if (!raw) return null;
  let o = null;
  try { o = JSON.parse(raw); } catch { /* damaged */ }
  const fresh = o && typeof o.savedAt === 'number' && Date.now() - o.savedAt < TRAIN_MAX_AGE && o.savedAt <= Date.now() + 60000;
  const fits = o && (o.fmt === undefined || o.fmt === TRAIN_FORMAT) && validTrainSession(o.sess);
  if (!fresh || !fits) {
    dropTrainSession();
    if (o && fresh && !fits) { console.warn('Saved Train session dropped: unexpected shape'); ctx.notices.push('Your last Train session couldn’t be restored, so the next one starts fresh. Your levels are safe.'); }
    else if (!o) console.warn('Saved Train session dropped: not readable');
    return null;
  }
  return { ...o.sess, done: false };
}
export function dropTrainSession() { try { localStorage.removeItem(TRAIN_KEY); } catch { /* storage blocked */ } }
// The Train session in memory, or the saved one after a reload.
export function activeTrain() {
  if (!ctx.active.train) { const s = loadTrainSession(); if (s) ctx.active.train = s; }
  return ctx.active.train && !ctx.active.train.done ? ctx.active.train : null;
}
// Progress replaced (import, reset): forget every session in progress.
export function dropActive({ erase = false } = {}) { ctx.active = {}; dropTrainSession(); if (erase) { placeMem = {}; try { localStorage.removeItem('mathPractice.placement.v1'); } catch { /* blocked */ } } }

// ---------- first-visit placement (R2-1) ----------
// {done: bool}: the placement walk is offered on Home until the learner starts training.
const PLACE_KEY = 'mathPractice.placement.v1';
// Kept in memory too, so a page that can't store anything still stops offering the walk once training starts (R3-2).
let placeMem = {};
export function placementState() {
  let stored = {};
  try { const o = JSON.parse(localStorage.getItem(PLACE_KEY) || 'null'); if (o && typeof o === 'object' && !Array.isArray(o)) stored = o; } catch { /* blocked or damaged */ }
  return { ...stored, ...placeMem };
}
export function setPlacement(o) { placeMem = { ...placeMem, ...o }; try { localStorage.setItem(PLACE_KEY, JSON.stringify(placementState())); } catch { /* storage blocked */ } }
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
