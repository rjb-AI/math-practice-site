// cyrb128 + sfc32 (Build Plan §5.1). GUESS: exact variant (bryc's public-domain cyrb128); test vectors not given.
export function cyrb128(str) {
  const bytes = new TextEncoder().encode(str); // UTF-8 per §5.1
  let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
  for (let i = 0; i < bytes.length; i++) {
    const k = bytes[i];
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067); h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213); h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067); h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213); h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= (h2 ^ h3 ^ h4); h2 ^= h1; h3 ^= h1; h4 ^= h1;
  return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
}
export function sfc32(a, b, c, d) {
  return function () {
    a |= 0; b |= 0; c |= 0; d |= 0;
    const t = (((a + b) | 0) + d) | 0; d = (d + 1) | 0;
    a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
}
export const rngFor = (problemId) => sfc32(...cyrb128(problemId));
export const int = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
export const choose = (rng, arr) => arr[Math.floor(rng() * arr.length)];
// §5.5 rule 4: capped redraws
export function pick(rng, drawFn, okFn, cap = 1000) {
  for (let i = 0; i < cap; i++) { const x = drawFn(rng); if (okFn(x)) return x; }
  throw new Error('pick: no valid draw after ' + cap + ' tries');
}
