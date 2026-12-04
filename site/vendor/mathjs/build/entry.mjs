// Trimmed math.js (number-only) for the expression checker. Rebuild with: node build.mjs
import {
  create, parseDependencies, compileDependencies, evaluateDependencies,
  addDependencies, subtractDependencies, multiplyDependencies, divideDependencies,
  unaryMinusDependencies, unaryPlusDependencies, powDependencies, sqrtDependencies, cbrtDependencies, nthRootDependencies,
  sinDependencies, cosDependencies, tanDependencies, secDependencies, cscDependencies, cotDependencies,
  asinDependencies, acosDependencies, atanDependencies,
  logDependencies, log10Dependencies, log2Dependencies, expDependencies, absDependencies,
  piDependencies, eDependencies,
} from 'mathjs/number';
const deps = {
  parseDependencies, compileDependencies, evaluateDependencies,
  addDependencies, subtractDependencies, multiplyDependencies, divideDependencies,
  unaryMinusDependencies, unaryPlusDependencies, powDependencies, sqrtDependencies, cbrtDependencies, nthRootDependencies,
  sinDependencies, cosDependencies, tanDependencies, secDependencies, cscDependencies, cotDependencies,
  asinDependencies, acosDependencies, atanDependencies,
  logDependencies, log10Dependencies, log2Dependencies, expDependencies, absDependencies,
  piDependencies, eDependencies,
};
export const math = create(deps, { predictable: true });
export default math;
