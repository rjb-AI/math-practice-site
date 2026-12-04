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
  return answerSpec;
}
export const specFor = (skills, subskillId, level, params) => {
  const s = skills.subskills.find((x) => x.id === subskillId);
  if (!s) throw new Error('unknown sub-skill ' + subskillId);
  return { ...resolveSpec(s.answerSpec, level), ...(params || {}) };
};
