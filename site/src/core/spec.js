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

// Digits templates (A10): ONE canonical encoding shared by generators, the input and the checker.
//   value  {boxes: [one digit each, most significant first]}, hex digits upper case
//   params {pattern: "digits(N)" | "digits(fit)", base}   (skills.json may carry {form:'digits', size:'N'|'fit'})
// The input shows one wide box and splits what was typed into one digit per box.
// Returns {n: number|null, base: number|null} for a digits template spec, else null.
export function digitsPattern(spec) {
  if (!spec) return null;
  const p = spec.pattern;
  let size = null, isDigits = spec.kind === 'digits';
  if (typeof p === 'string') { const m = /^\s*digits\((\d+|fit)\)\s*$/.exec(p); if (m) { isDigits = true; size = m[1]; } }
  else if (p && typeof p === 'object' && !Array.isArray(p) && p.form === 'digits') { isDigits = true; size = String(p.size ?? 'fit'); }
  if (!isDigits) return null;
  const b = spec.base === 'shown' ? (spec.params || {}).base : spec.base;
  return { n: size && /^\d+$/.test(size) ? Number(size) : null, base: Number.isInteger(Number(b)) && Number(b) > 1 ? Number(b) : null };
}
