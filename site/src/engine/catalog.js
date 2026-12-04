// Catalog (what exists and in which order) and the frontier (what to learn next).
import { RULES } from './rules.js';

// skills: the parsed data/skills.json. builtTopics: array, Set, or {A1: true, ...}.
export function catalogFrom(skills, builtTopics = []) {
  const built = new Set(
    builtTopics instanceof Set ? [...builtTopics]
      : Array.isArray(builtTopics) ? builtTopics
        : Object.keys(builtTopics).filter((k) => builtTopics[k]));
  const topicIndex = new Map(skills.studyOrder.map((t, i) => [t, i]));
  const topics = {};
  for (const t of skills.topics) {
    topics[t.id] = {
      id: t.id, name: t.name, dependsOn: [...(t.dependsOn || [])], placement: [...(t.placement || [])],
      built: built.has(t.id), studyIndex: topicIndex.has(t.id) ? topicIndex.get(t.id) : 1e6, subskills: [],
    };
  }
  const subskills = {};
  skills.subskills.forEach((s, i) => {
    const t = topics[s.topic];
    if (!t) return;
    t.subskills.push(s.id);
    subskills[s.id] = {
      id: s.id, topic: s.topic, name: s.name, uses: [...(s.uses || [])],
      gates: (s.gates || []).map((g) => ({ fromLevel: g.fromLevel, needs: [...g.needs] })), fileIndex: i,
    };
  });
  const studyOrder = [...skills.studyOrder];
  const order = [];
  for (const tid of studyOrder) if (topics[tid] && topics[tid].built) order.push(...topics[tid].subskills);
  order.forEach((id, i) => { subskills[id].order = i; });
  return { studyOrder, builtTopics: studyOrder.filter((t) => topics[t] && topics[t].built), topics, subskills, order };
}

export const masteredOf = (state, id) => (state.skills[id] ? state.skills[id].mastered : 0);

// A topic is "ready" as a prerequisite when every sub-skill in it is mastered to `level`.
// Topics that aren't built can't be practised, so they never hold anything back.
export function topicReady(state, catalog, topicId, level = RULES.prereqTopicLevel) {
  const t = catalog.topics[topicId];
  if (!t || !t.built) return true;
  return t.subskills.every((id) => masteredOf(state, id) >= level);
}

// Topics that should be ready before `subskill` is practised at `level` (topic prerequisites + level gates).
export function neededTopics(catalog, subskill, level) {
  const s = catalog.subskills[subskill];
  const need = new Set(catalog.topics[s.topic].dependsOn);
  for (const g of s.gates) if (level >= g.fromLevel) g.needs.forEach((t) => need.add(t));
  need.delete(s.topic);
  return [...need];
}

export const isHeldBack = (state, catalog, subskill, level) =>
  neededTopics(catalog, subskill, level).some((t) => !topicReady(state, catalog, t));

// Frontier: every unfinished sub-skill of the built topics, in study order, at its lowest unmastered level.
// Entries whose prerequisite topics aren't ready yet are skipped (advice, not a lock); if that would
// leave nothing, the held-back entries are returned (flagged heldBack: true) rather than an empty list.
export function frontier(state, catalog) {
  const open = [], held = [];
  for (const id of catalog.order) {
    const m = masteredOf(state, id);
    if (m >= RULES.levels) continue;
    const e = { subskill: id, level: m + 1 };
    (isHeldBack(state, catalog, id, e.level) ? held : open).push(e);
  }
  return open.length ? open : held.map((e) => ({ ...e, heldBack: true }));
}

// All prerequisite sub-skills of a sub-skill at a level (explicit `uses`, prerequisite topics, gates).
export function prerequisitesOf(catalog, subskill, level) {
  const s = catalog.subskills[subskill];
  const out = new Set(s.uses.filter((u) => catalog.subskills[u] && catalog.topics[catalog.subskills[u].topic].built));
  for (const t of neededTopics(catalog, subskill, level)) {
    const tp = catalog.topics[t];
    if (tp && tp.built) tp.subskills.forEach((x) => out.add(x));
  }
  out.delete(subskill);
  return [...out];
}

// Weakest prerequisite: lowest mastered level; ties go to the poorer recent accuracy, then to the
// one closest to the sub-skill in study order. Returns null when there is none (e.g. A1).
export function weakestPrerequisite(state, catalog, subskill, level) {
  const cands = prerequisitesOf(catalog, subskill, level);
  if (!cands.length) return null;
  const acc = (id) => {
    const sk = state.skills[id];
    if (!sk) return 0;
    const all = Object.values(sk.hist).flat();
    return all.length ? all.filter(Boolean).length / all.length : 0;
  };
  const scored = cands.map((id) => ({ id, m: masteredOf(state, id), a: acc(id), o: catalog.subskills[id].order ?? -1 }));
  scored.sort((x, y) => x.m - y.m || x.a - y.a || y.o - x.o);
  return scored[0].id;
}
