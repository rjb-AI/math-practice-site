// log/ln keypad vs checker meaning (finding R1-07). Usage: node tests/integration/logln.mjs
import * as M from '../../src/input/model.js';
import { check } from '../../src/check/index.js';
const typed = (keys) => { const ed = M.newEditor([M.newField('alg')]); for (const k of keys) M.applyKey(ed, k); return M.readField(ed.fields[0]); };
const spec = { type: 'expression', form: 'any-equivalent', level: 1, subskill: 'X.test' };
for (const [exp, keys, label] of [['log(x)', ['ln','x'], 'ln key, expected ln x (math.js log)'], ['log10(x)', ['log','x'], 'log key, expected log10 x'], ['log(x)', ['log','x'], 'log key, expected ln x (should be wrong)'], ['log10(x)', ['ln','x'], 'ln key, expected log10 x (should be wrong)'], ['2*log(x)', ['ln','x','^','2'], 'ln(x^2) vs 2 ln x']]) {
  const inp = typed(keys); const r = await check(spec, exp, inp); console.log(label.padEnd(45), 'input', JSON.stringify(inp), '→', r.verdict, r.note || '');
}
