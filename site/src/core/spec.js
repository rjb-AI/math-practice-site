// Resolve a sub-skill's answerSpec (from data/skills.json) for one level, then merge per-problem params
// returned by the generator (answer.params: e.g. choice options, rounding dp, template pattern).
export function resolveSpec(answerSpec, level) {
  if (answerSpec && answerSpec.typeByLevel) {
    for (const [range, spec] of Object.entries(answerSpec.typeByLevel)) {
      const [a, b] = range.split('-').map(Number);
      if (level >= a && level <= (b || a)) return resolveSpec(spec, level);
    }
    throw new Error('resolveSpec: no spec for level ' + level);
  }
  // resolve typeByLevel nested inside parts / list items / fallbacks too
  if (answerSpec && typeof answerSpec === 'object') {
    const out = Array.isArray(answerSpec) ? [] : {};
    for (const [k, v] of Object.entries(answerSpec)) out[k] = v && typeof v === 'object' ? resolveSpec(v, level) : v;
    return out;
  }
  return answerSpec;
}
export const specFor = (skills, subskillId, level, params) => {
  const s = skills.subskills.find((x) => x.id === subskillId);
  if (!s) throw new Error('unknown sub-skill ' + subskillId);
  // params with a `type` field are a complete spec (used by full-problem steps with their own cell); otherwise merged.
  if (params && params.type) return { ...params, level, subskill: subskillId };
  return { ...resolveSpec(s.answerSpec, level), ...(params || {}), level, subskill: subskillId };
};
