// Exact rational helpers shared by every generator. Never use floating point for generation logic.
import Fr from '../../vendor/fraction.js';
export { Fr };
export const MINUS = '−';
export const F = (a, b) => (b === undefined ? new Fr(a) : new Fr(a, b));
export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
export const lcm = (a, b) => (a / gcd(a, b)) * b;
export const lcmA = (xs) => xs.reduce(lcm, 1);
// canonical answer text (ASCII minus, used in answer.value): "7/12", "-7/12", "3"
export const key = (f) => f.toFraction();
// display text (Unicode minus): fraction "−7/12", mixed "−2 3/4"
export const ftxt = (f) => { const s = f.toFraction(); return s.startsWith('-') ? MINUS + s.slice(1) : s; };
export function mixedKey(f) { // canonical mixed-number value: "2 3/4", "-2 3/4", "3", "3/4"
  const neg = f.s < 0n; const a = f.abs(); const w = a.floor(); const r = a.sub(w);
  const t = r.equals(0) ? w.toFraction() : w.equals(0) ? r.toFraction() : `${w.toFraction()} ${r.toFraction()}`;
  return (neg ? '-' : '') + t;
}
export const mtxt = (f) => mixedKey(f).replace(/^-/, MINUS);
// LaTeX for a rational: \frac{7}{12}, -\frac{7}{12}, 3; mixed: 2\tfrac{3}{4}
export function texQ(f) { const s = f.toFraction(); const neg = s.startsWith('-'); const t = neg ? s.slice(1) : s;
  const m = t.match(/^(\d+)\/(\d+)$/); return (neg ? '-' : '') + (m ? `\\frac{${m[1]}}{${m[2]}}` : t); }
export function texMixed(f) { const k = mixedKey(f); const neg = k.startsWith('-'); const t = neg ? k.slice(1) : k;
  let m = t.match(/^(\d+) (\d+)\/(\d+)$/); if (m) return (neg ? '-' : '') + `${m[1]}\\tfrac{${m[2]}}{${m[3]}}`;
  m = t.match(/^(\d+)\/(\d+)$/); return (neg ? '-' : '') + (m ? `\\frac{${m[1]}}{${m[2]}}` : t); }
// parse "3/4", "-3/4", "2 3/4", "-2 3/4", "5"
export function parseQ(s) {
  s = String(s).trim().replace(MINUS, '-'); let neg = false; if (s[0] === '-') { neg = true; s = s.slice(1); }
  let v; const m = s.match(/^(\d+) (\d+)\/(\d+)$/);
  if (m) v = F(+m[1]).add(F(+m[2], +m[3])); else if (s.includes('/')) { const [a, b] = s.split('/'); v = F(+a, +b); } else v = F(s);
  return neg ? v.neg() : v;
}

// ---- exact decimal rounding (shared by A4–A9 generators; was duplicated in A4.js and A8.js) ----
const B10 = (k) => 10n ** BigInt(k);
const fixedPt = (q, k) => { let s = q.toString(); if (k <= 0) return s; s = s.padStart(k + 1, '0'); return s.slice(0, -k) + '.' + s.slice(-k); };
// exact decimal string of a terminating fraction ("0.0025", "-12.5", "300"); throws if it does not terminate
export function decStr(f) {
  const n = f.n, d = f.d; let dd = d;
  while (dd % 2n === 0n) dd /= 2n; while (dd % 5n === 0n) dd /= 5n;
  if (dd !== 1n) throw new Error('decStr: not a terminating decimal ' + f.toFraction());
  let k = 0; while (B10(k) % d !== 0n) k++;
  return (f.s < 0n && n !== 0n ? '-' : '') + fixedPt(n * (B10(k) / d), k);
}
export const terminates = (f) => { let d = f.d; while (d % 2n === 0n) d /= 2n; while (d % 5n === 0n) d /= 5n; return d === 1n; };
// THE rounding rule: round half up (a 5 rounds away from zero) to dp places, keeping trailing zeros ("6.00");
// dp < 0 rounds to tens, hundreds, ...
export function roundDp(f, dp) {
  const neg = f.s < 0n, n = f.n, d = f.d;
  let q, out;
  if (dp >= 0) { const num = n * B10(dp); q = num / d; if (2n * (num % d) >= d) q++; out = fixedPt(q, dp); }
  else { const den = d * B10(-dp); q = n / den; if (2n * (n % den) >= den) q++; out = (q * B10(-dp)).toString(); }
  return (neg && q !== 0n ? '-' : '') + out;
}
// floor(log10 |f|), f != 0
export function exp10(f) {
  const n = f.n, d = f.d; let e = n.toString().length - d.toString().length;
  const le = (k) => (k >= 0 ? B10(k) * d <= n : d <= n * B10(-k));
  while (!le(e)) e--; while (le(e + 1)) e++; return e;
}
// round half up to sf significant figures; keeps significant trailing zeros ("2.10", "10.0", "45600")
export function roundSf(f, sf) {
  if (f.n === 0n) return '0';
  const e = exp10(f); let s = roundDp(f, sf - 1 - e);
  if (exp10(F(s)) > e) s = roundDp(f, sf - 2 - e);
  return s;
}
export const pow10 = (e) => F(10).pow(e);
export function sform(f) { const e = exp10(f); return { m: f.div(pow10(e)), e }; }
// A money answer (Topic Map §5: £ has 2 dp and money needs both digits): value and display keep 2 dp.
export const moneyAnswer = (f) => { const v = roundDp(f, 2); return { value: v, display: `\\pounds ${v}`, params: { money: true } }; };
// The unrounded value of a rounded answer, for params.exact (CONTRACT §3.1): exact decimal text when it
// terminates ("12.3456"), otherwise the fraction ("1234/7"). The checker accepts extra digits only if they match it.
export const exactKey = (f) => (terminates(f) ? decStr(f) : f.toFraction());
