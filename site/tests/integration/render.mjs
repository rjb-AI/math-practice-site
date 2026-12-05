// Render check: every prompt, solution line, answer.display (and full-problem step prompts/displays, choice
// options) renders with vendor/katex/katex.js (throwOnError) and every figure renders via src/figure renderFigure.
// Usage: node tests/integration/render.mjs [--seeds=50]
import fs from 'node:fs';
import katex from '../../vendor/katex/katex.min.js'; // the build the site ships (R3-7)
import { rngFor } from '../../src/core/rng.js';
import { problemId } from '../../src/core/ids.js';
import { TOPIC_FILES } from '../../src/gen/index.js';
import { renderFigure } from '../../src/figure/index.js';

const NS = Number((process.argv.find((a) => a.startsWith('--seeds=')) || '--seeds=50').split('=')[1]);
const SITE = new URL('../../', import.meta.url);
const MATH = /\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]/g;
const OPTS = { throwOnError: true, output: 'htmlAndMathml' };
const fails = new Map(); let nText = 0, nTex = 0, nFig = 0, nFigOk = 0;
const fail = (k, rec) => { if (!fails.has(k)) fails.set(k, { n: 0, ex: [] }); const f = fails.get(k); f.n++; if (f.ex.length < 3) f.ex.push(rec); };

const warns = new Map();
let curWarn = null;
const origWarn = console.warn;
console.warn = (...a) => { if (curWarn) { const k = `${curWarn.where}: KaTeX strict warning: ${String(a[0]).replace(/^.*?: /, '').slice(0, 90)}`; if (!warns.has(k)) warns.set(k, { n: 0, ex: curWarn }); warns.get(k).n++; } else origWarn(...a); };
function tex(src, where, pid, display = false) {
  nTex++;
  curWarn = { where: where.replace(/ step \d+/, ' step'), pid, src: src.slice(0, 120) };
  try { katex.renderToString(src, { ...OPTS, displayMode: display }); }
  catch (e) { fail(`${where}: KaTeX error`, { pid, src: src.slice(0, 160), err: e.message.slice(0, 160) }); }
  curWarn = null;
}
// Text with \( … \) math, the way src/ui/math.js mathHTML renders it.
function text(s, where, pid) {
  nText++;
  s = String(s ?? '');
  let m, last = 0, outside = '';
  MATH.lastIndex = 0;
  while ((m = MATH.exec(s))) { outside += s.slice(last, m.index); tex(m[1] ?? m[2], where, pid, m[2] != null); last = m.index + m[0].length; }
  outside += s.slice(last);
  if (/\\\(|\\\)|\\\[|\\\]/.test(outside)) fail(`${where}: unbalanced \\( \\)`, { pid, s: s.slice(0, 160) });
  else if (/\\[a-zA-Z]+|\^\{|_\{|\$/.test(outside)) fail(`${where}: LaTeX outside \\( \\) (shown raw)`, { pid, s: s.slice(0, 160), outside: outside.match(/\\[a-zA-Z]+|\^\{|_\{|\$/)[0] });
  if (/\bNaN\b|undefined|\[object|Infinity/.test(s)) fail(`${where}: bad token`, { pid, s: s.slice(0, 160) });
}
function figure(spec, where, pid) {
  nFig++;
  try {
    const svg = renderFigure(spec);
    if (typeof svg !== 'string' || !/^<svg/.test(svg.trim())) throw new Error('not an <svg> string');
    if (!/<title[ >]/.test(svg) || !/<desc[ >]/.test(svg)) throw new Error('missing <title>/<desc>');
    if (/NaN|undefined/.test(svg)) throw new Error('NaN/undefined in SVG');
    nFigOk++;
  } catch (e) { fail(`${where}: figure ${spec && spec.type}`, { pid, err: e.message.slice(0, 200) }); }
}
function problem(p, id, pid) {
  text(p.prompt, `${id} prompt`, pid);
  for (const l of p.solution || []) text(l, `${id} solution`, pid);
  if (p.answer && p.answer.display !== undefined) tex(String(p.answer.display), `${id} answer.display`, pid);
  for (const o of (p.answer && p.answer.params && p.answer.params.options) || []) text(o, `${id} option`, pid);
  if (p.figure) figure(p.figure, id, pid);
  for (const [i, s] of (p.steps || []).entries()) {
    text(s.prompt, `${id} step ${i + 1} prompt`, pid);
    if (s.answer && s.answer.display !== undefined) tex(String(s.answer.display), `${id} step ${i + 1} answer.display`, pid);
    for (const l of s.solution || []) text(l, `${id} step ${i + 1} solution`, pid);
    if (s.figure) figure(s.figure, `${id} step ${i + 1}`, pid);
  }
}
const figGens = new Set();
for (const t of Object.keys(TOPIC_FILES)) {
  const mod = await import(new URL('src/gen/' + TOPIC_FILES[t].slice(2), SITE));
  for (const [id, g] of [...Object.entries(mod.gens), ...Object.entries(mod.fullProblems || {})]) {
    for (let L = 1; L <= 4; L++) for (let seed = 0; seed < NS; seed++) {
      const pid = problemId(id, g.version, L, seed);
      let p; try { p = g.build(L, g.draw(L, rngFor(pid))); } catch (e) { fail(`${id}: generator threw`, { pid, err: e.message }); continue; }
      if (p.figure) figGens.add(id);
      problem(p, id, pid);
    }
  }
}
// the figure renderer on its own documented examples (no generator in A1–A10/F56 returns a figure yet)
try {
  const ex = await import(new URL('src/figure/examples.js', SITE));
  const list = Object.entries(ex.EXAMPLES || ex.examples || ex.default || {});
  for (const [k, arr] of list) for (const [i, spec] of (Array.isArray(arr) ? arr : [arr]).entries()) figure(spec, `figure example ${k}`, `${k}#${i}`);
} catch (e) { console.log('examples.js not usable: ' + e.message); }
for (const [k, w] of warns) console.log(`WARN ${k}  ×${w.n}  e.g. ${JSON.stringify(w.ex)}`);
console.log(`text items ${nText}, KaTeX renders ${nTex}, figures ${nFigOk}/${nFig} (generators with figures: ${[...figGens].join(', ') || 'none'})`);
const fs2 = [...fails.entries()];
for (const [k, f] of fs2) { console.log(`FAIL ${k}  ×${f.n}`); for (const e of f.ex) console.log('     ' + JSON.stringify(e)); }
console.log(fs2.length ? `${fs2.length} FAILURE KINDS` : 'ALL RENDER CHECKS PASS');
process.exit(fs2.length ? 1 : 0);
