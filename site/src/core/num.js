// Exact rational helpers shared by every generator. Never use floating point for generation logic.
import Fr from '../../vendor/fraction.mjs';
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
