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
export function migrate(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.v !== 'number') throw new Error('Not a progress file');
  if (raw.v > STATE_VERSION) throw new Error(`Progress file is from a newer version (v${raw.v})`);
  const base = createState();
  const s = { ...base, ...raw, v: STATE_VERSION };
  s.settings = { ...base.settings, ...(raw.settings || {}) };
  s.pending = { ...base.pending, ...(raw.pending || {}) };
  s.session = { ...base.session, ...(raw.session || {}) };
  s.coast = { ...base.coast, ...(raw.coast || {}) };
  s.stats = { ...base.stats, ...(raw.stats || {}) };
  for (const k of ['skills', 'sprint']) if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = {};
  if (!Array.isArray(s.log)) s.log = [];
  return s;
}

function storage() {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
}

export function saveState(state) {
  try { const ls = storage(); if (!ls) return false; ls.setItem(STORAGE_KEY, JSON.stringify(state)); return true; }
  catch { return false; }
}

export function loadState() {
  try { const ls = storage(); if (!ls) return null; const t = ls.getItem(STORAGE_KEY); return t ? migrate(JSON.parse(t)) : null; }
  catch { return null; }
}

export const exportState = (state) => JSON.stringify(state, null, 1);

// Throws a plain-language Error if the text isn't a valid progress file.
export function importState(text) {
  let raw;
  try { raw = JSON.parse(text); } catch { throw new Error('That file is not valid progress data'); }
  return migrate(raw);
}
