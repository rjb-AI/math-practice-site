// Supplementary round trip for B19–B22 (generator agent). The shared tests/integration/roundtrip.mjs mirror
// has no interval widget, types "^" without leaving the exponent, and reverses a special word as a list; this
// file types those answers the way the real keypad does (src/input/model.js) and checks them with src/check.
// Usage: node tests/gen/B19-B22.roundtrip.mjs [--seeds=100]
import fs from 'node:fs';
import { rngFor } from '../../src/core/rng.js';
import { problemId } from '../../src/core/ids.js';
import { specFor } from '../../src/core/spec.js';
import * as M from '../../src/input/model.js';
import { check } from '../../src/check/index.js';

const NS = Number((process.argv.find((a) => a.startsWith('--seeds=')) || '--seeds=100').split('=')[1]);
const skills = JSON.parse(fs.readFileSync(new URL('../../data/skills.json', import.meta.url)));
const stripParens = (s) => { s = s.trim(); if (s[0] !== '(' || s[s.length - 1] !== ')') return s; let d = 0; for (let i = 0; i < s.length; i++) { if (s[i] === '(') d++; if (s[i] === ')') d--; if (d === 0 && i < s.length - 1) return s; } return s.slice(1, -1); };
function topSlash(s) { let d = 0; for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '(') d++; else if (c === ')') d--; else if (c === '/' && d === 0) return i; } return -1; }
// keys for an algebra box
function algKeys(s) {
  s = s.trim(); const k = topSlash(s);
  if (k >= 0) return ['a/b', ...algKeys(stripParens(s.slice(0, k))), '→', ...algKeys(stripParens(s.slice(k + 1))), '→'];
  const out = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === ' ') continue;
    if (c === '^') { out.push('^'); i++; while (i < s.length && /\d/.test(s[i])) out.push(s[i++]); i--; out.push('→'); continue; }
    out.push(c === '*' ? '×' : c === '-' ? '−' : c);
  }
  return out;
}
// keys for a number box (frac, inf)
function numKeys(s) {
  s = String(s).trim();
  if (s === 'inf') return ['∞']; if (s === '-inf') return ['−∞'];
  const m = /^(-?)(\d+)\/(\d+)$/.exec(s);
  if (m) return [...(m[1] ? ['−'] : []), 'a/b', ...m[2], '→', ...m[3], '→'];
  return [...s].map((c) => (c === '-' ? '−' : c));
}
function typeBox(kind, keys, padOpts) {
  const f = M.newField(kind, { opts: padOpts }); const ed = M.newEditor([f]);
  const L = kind === 'alg' ? [M.padLayout('alg123', {}), M.padLayout('algxy', {})] : [M.padLayout('number', padOpts)];
  const avail = new Set(L.flatMap((l) => [...l.strip, ...l.rows.flat().map((x) => (Array.isArray(x) ? x[0] : x))]));
  for (const k of keys) { if (!avail.has(k)) throw new Error(`key ${k} not on the pad`); M.applyKey(ed, k); }
  return M.readField(f);
}
function typeInterval(value) {
  const pieces = M.parseInterval(value).map((p) => ({ left: p.left, right: p.right, lo: typeBox('num', numKeys(p.lo), { frac: true, inf: true }), hi: typeBox('num', numKeys(p.hi), { frac: true, inf: true }) }));
  return M.composeInterval(pieces);
}
const typeExpr = (value) => typeBox('alg', algKeys(value), {});

const stats = {}; const fails = [];
const rec = (k, ok, info) => { stats[k] = stats[k] || { n: 0, ok: 0 }; stats[k].n++; if (ok) stats[k].ok++; else if (fails.length < 30) fails.push({ k, ...info }); };
const bump = (s) => s.replace(/(-?\d+)(?!.*\d)/, (m) => String(Number(m) + 1));
async function one(key, spec, value) {
  if (spec.type === 'interval') {
    const got = typeInterval(value); const r = await check(spec, value, got);
    rec(key + ' right', r.verdict === 'correct', { value, got, r });
    const wrongs = [bump(value), value.replace(/^\(/, '[').replace(/^\[-inf/, '(-inf').replace(/\[(?=-?\d)/, '(')];
    if (value.includes(' U ')) { const [a, b] = value.split(' U '); wrongs.push(`[${a.split(', ')[1].replace(/[)\]]/, '')}, ${b.split(', ')[0].replace(/[([]/, '')}]`); }
    else { const [lo, hi] = value.slice(1, -1).split(', '); wrongs.push(`(-inf, ${lo}) U (${hi}, inf)`); }
    for (const w of wrongs) if (w !== value) { const rw = await check(spec, value, typeInterval(w)); rec(key + ' wrong', rw.verdict === 'wrong', { value, w, rw }); }
  } else if (spec.type === 'expression') {
    const got = typeExpr(value); const r = await check(spec, value, got);
    rec(key + ' right', r.verdict === 'correct', { value, got, r });
    const k = topSlash(value);
    const w = k >= 0 ? `(${stripParens(value.slice(0, k))} + 1)/${value.slice(k + 1)}` : `${value} + 1`;
    const rw = await check(spec, value, typeExpr(w)); rec(key + ' wrong', rw.verdict === 'wrong', { value, w, rw });
    if (k >= 0 && spec.simplified) { // not cancelled: top and bottom times (x + 7)
      const u = `((${stripParens(value.slice(0, k))})*(x + 7))/((${stripParens(value.slice(k + 1))})*(x + 7))`;
      const ru = await check(spec, value, typeExpr(u)); rec(key + ' uncancelled→right-value', ru.verdict === 'right-value', { value, u, ru });
    }
  } else if (typeof value === 'string' && (spec.special || []).includes(value)) {
    const r = await check(spec, value, value); rec(key + ' special right', r.verdict === 'correct', { value, r });
    const rw = await check(spec, value, ['1']); rec(key + ' special wrong', rw.verdict === 'wrong', { value, rw });
  }
}
for (const t of ['B19', 'B20', 'B21', 'B22']) {
  const mod = await import(`../../src/gen/${t}.js`);
  for (const [id, g] of Object.entries(mod.gens)) for (let L = 1; L <= 4; L++) for (let s = 0; s < NS; s++) {
    const p = g.build(L, g.draw(L, rngFor(problemId(id, g.version, L, s))));
    await one(id, specFor(skills, id, L, p.answer.params), p.answer.value);
  }
  for (const [id, g] of Object.entries(mod.fullProblems)) for (let L = 1; L <= 4; L++) for (let s = 0; s < NS; s++) {
    const p = g.build(L, g.draw(L, rngFor(problemId(id, g.version, L, s))));
    for (const [i, st] of p.steps.entries()) await one(`${id} step ${i + 1}`, specFor(skills, st.subskill, L, st.answer.params), st.answer.value);
  }
}
let bad = 0;
for (const [k, v] of Object.entries(stats)) { const ok = v.ok === v.n; if (!ok) bad++; console.log(`${ok ? 'ok ' : 'BAD'} ${k.padEnd(52)} ${v.ok}/${v.n}`); }
for (const f of fails) console.log(JSON.stringify(f));
console.log(bad ? `${bad} BAD` : 'ALL SUPPLEMENTARY ROUND TRIPS PASS');
process.exit(bad ? 1 : 0);
