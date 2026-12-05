// Learner state: versioned plain JSON. Storage wraps localStorage in try/catch, so in node
// (no localStorage) save/load are no-ops.
import { RULES } from './rules.js';

export const STATE_VERSION = 1;
export const STORAGE_KEY = 'math-practice.engine.v1';

export function createState() {
  return {
    v: STATE_VERSION,
    settings: { weeklyTarget: RULES.weeklyTargetDefault },
    // per sub-skill: { mastered: 0..4, placed: 0..4, hist: {"1": [bool...]}, review: null | {level, stage, dueDay} | {level, graduated: true} }
    skills: {},
    coast: { streak: 0, last: [] },
    // problems the engine wants served before the session continues
    pending: { rescue: null, detour: null, jump: null },
    // session-scoped counters (rescues per sub-skill), keyed by the session id or the local day
    session: { key: null, rescues: {}, prereqSuggested: {} },
    // progress log for the weekly target: {at, subskill, level, how: 'level' | 'jump' | 'placed'}
    log: [],
    sprint: {},                   // best fluency-sprint score per sub-skill: {best, at}
    stats: { rescues: 0, jumpOffered: 0, jumpPassed: 0, jumpFailed: 0, prereqSuggested: 0 },
  };
}

export const clone = (x) => JSON.parse(JSON.stringify(x));

export function skillOf(state, id) {
  if (!state.skills[id]) state.skills[id] = { mastered: 0, placed: 0, hist: {}, review: null };
  return state.skills[id];
}

// Bring older or partial state up to the current version. Throws on anything unusable.
// Damaged parts are repaired, not trusted (R3-4): each sub-skill record is rebuilt as
// {mastered: 0..4, placed: 0..4, hist: {"1".."4": bool[]}, review: valid or null}; pending items need a sub-skill
// id and a level 1..4; weeklyTarget is clamped to 1..40. Unknown sub-skill ids are kept (dropped only at use).
// `repairs` (optional array) collects a short note for each repair, so the app can say what it fixed.
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const intIn = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
const clampInt = (x, lo, hi, dflt) => { const n = typeof x === 'string' && x.trim() !== '' ? Number(x) : x; return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : dflt; };

function cleanSkill(id, rec, repairs) {
  if (!isObj(rec)) { repairs.push(`${id}: record replaced`); return { mastered: 0, placed: 0, hist: {}, review: null }; }
  const out = { ...rec };
  for (const k of ['mastered', 'placed']) {
    const v = rec[k] === undefined ? 0 : rec[k];
    out[k] = intIn(v, 0, RULES.levels) ? v : clampInt(v, 0, RULES.levels, 0);
    if (rec[k] !== undefined && out[k] !== rec[k]) repairs.push(`${id}: ${k}`);
  }
  out.hist = {};
  if (rec.hist !== undefined && !isObj(rec.hist)) repairs.push(`${id}: hist`);
  for (const [lv, arr] of Object.entries(isObj(rec.hist) ? rec.hist : {})) {
    if (!intIn(Number(lv), 1, RULES.levels) || !Array.isArray(arr)) { repairs.push(`${id}: hist ${lv}`); continue; }
    const a = arr.filter((b) => typeof b === 'boolean');
    if (a.length !== arr.length) repairs.push(`${id}: hist ${lv}`);
    out.hist[lv] = a;
  }
  const r = rec.review;
  if (r === null || r === undefined) out.review = null;
  else if (isObj(r) && intIn(r.level, 1, RULES.levels) && (r.graduated === true
    || (intIn(r.stage, 0, RULES.reviewIntervalsDays.length) && Number.isFinite(r.dueDay)))) out.review = r;
  else { out.review = null; repairs.push(`${id}: review`); }
  return out;
}

function cleanPending(p, k, repairs) {
  if (p === null || p === undefined) return null;
  if (isObj(p) && typeof p.subskill === 'string' && intIn(p.level, 1, RULES.levels)) return p;
  repairs.push(`pending ${k}`);
  return null;
}

export function migrate(raw, repairs = []) {
  if (!isObj(raw) || typeof raw.v !== 'number') throw new Error('Not a progress file');
  if (raw.v > STATE_VERSION) throw new Error(`Progress file is from a newer version (v${raw.v})`);
  const base = createState();
  const s = { ...base, ...raw, v: STATE_VERSION };
  const part = (k) => { if (raw[k] !== undefined && !isObj(raw[k])) repairs.push(k); return isObj(raw[k]) ? raw[k] : {}; };
  s.settings = { ...base.settings, ...part('settings') };
  if (!intIn(s.settings.weeklyTarget, 1, 40)) {
    s.settings.weeklyTarget = clampInt(s.settings.weeklyTarget, 1, 40, RULES.weeklyTargetDefault);
    repairs.push('weekly target');
  }
  const pend = { ...base.pending, ...part('pending') };
  s.pending = { ...pend, rescue: cleanPending(pend.rescue, 'rescue', repairs), detour: cleanPending(pend.detour, 'detour', repairs), jump: cleanPending(pend.jump, 'jump', repairs) };
  s.session = { ...base.session, ...part('session') };
  for (const k of ['rescues', 'prereqSuggested']) if (!isObj(s.session[k])) { s.session[k] = {}; repairs.push('session'); }
  s.coast = { ...base.coast, ...part('coast') };
  if (!Number.isFinite(s.coast.streak)) { s.coast.streak = 0; repairs.push('coast'); }
  if (!Array.isArray(s.coast.last)) { s.coast.last = []; repairs.push('coast'); }
  s.stats = { ...base.stats, ...part('stats') };
  for (const k of Object.keys(base.stats)) if (!Number.isFinite(s.stats[k])) { s.stats[k] = 0; repairs.push('stats'); }
  for (const k of ['skills', 'sprint']) if (!isObj(s[k])) { if (s[k] !== undefined) repairs.push(k); s[k] = {}; }
  const skills = {};
  for (const [id, rec] of Object.entries(s.skills)) skills[id] = cleanSkill(id, rec, repairs);
  s.skills = skills;
  if (!Array.isArray(s.log)) { if (raw.log !== undefined) repairs.push('log'); s.log = []; }
  else if (s.log.some((e) => !isObj(e) || !Number.isFinite(e.at))) { s.log = s.log.filter((e) => isObj(e) && Number.isFinite(e.at)); repairs.push('log'); }
  return s;
}

function storage() {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
}

export function saveState(state) {
  try { const ls = storage(); if (!ls) return false; ls.setItem(STORAGE_KEY, JSON.stringify(state)); return true; }
  catch { return false; }
}

export function loadState() { return loadStateInfo().state; }

// What was on this device: {state, status: 'none' | 'ok' | 'repaired' | 'unreadable', repairs: [...], error?}.
// An unreadable copy (not JSON, newer version) is kept under BACKUP_KEY before the app starts fresh, so a
// later version or a person can still recover it.
export const BACKUP_KEY = 'math-practice.engine.unreadable-backup';
export function loadStateInfo() {
  let t = null;
  try { const ls = storage(); if (!ls) return { state: null, status: 'none', repairs: [] }; t = ls.getItem(STORAGE_KEY); }
  catch { return { state: null, status: 'none', repairs: [] }; }
  if (!t) return { state: null, status: 'none', repairs: [] };
  const repairs = [];
  try {
    const state = migrate(JSON.parse(t), repairs);
    return { state, status: repairs.length ? 'repaired' : 'ok', repairs };
  } catch (e) {
    try { storage().setItem(BACKUP_KEY, t); } catch { /* full or blocked */ }
    return { state: null, status: 'unreadable', repairs, error: String(e.message || e) };
  }
}

export const exportState = (state) => JSON.stringify(state, null, 1);

// Throws a plain-language Error if the text isn't a valid progress file.
export function importState(text, repairs) {
  let raw;
  try { raw = JSON.parse(text); } catch { throw new Error('That file is not valid progress data'); }
  return migrate(raw, repairs);
}
