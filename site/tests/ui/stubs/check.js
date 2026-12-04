// THROWAWAY stub of src/check/index.js for UI tests only. Exact string match after light normalising;
// fractions: equal value but not simplest -> right-value.
import Fr from '../../../vendor/fraction.js';
const norm = (s) => String(s).replace(/−/g, '-').replace(/\s+/g, ' ').trim();
const same = (a, b) => JSON.stringify(a, (k, v) => (typeof v === 'string' ? norm(v) : v)) === JSON.stringify(b, (k, v) => (typeof v === 'string' ? norm(v) : v));
export function check(spec, expected, input) {
  if (same(expected, input)) return { verdict: 'correct' };
  if (spec && spec.type === 'fraction' && typeof input === 'string') {
    try { if (new Fr(norm(input)).equals(new Fr(norm(expected)))) return { verdict: 'right-value', note: 'Right value. Now simplify it.' }; } catch { /* not a fraction */ }
  }
  return { verdict: 'wrong' };
}
