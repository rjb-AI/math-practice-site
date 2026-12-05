// Round-trip integration test: generator → keypad tokens → input model → checker.
// Usage: node tests/integration/roundtrip.mjs [--seeds=100] [--topics=A1,A2] [--json=out.json]
//
// The DOM widget tree of src/input/index.js is mirrored here as a "virtual input" built from the same
// pure pieces (src/input/model.js: newField, applyKey, readField, compose*, parsePattern, padLayout).
// Each answer box is filled by pressing keys that exist on the keypad that box shows; choice/toggle
// widgets are "clicked". The composed value then goes through check(). The mirror follows index.js
// line by line (build(), listWidget fixed-count rule, templateWidget, digitsTemplate = ONE box split per digit,
// stackedFraction, intervalWidget, worded-answer buttons); if index.js changes, update the mirror.
// Algebra release: expressions are typed the way a learner does it on the algebra pad: a/b, ^, √, |x| and the
// function keys open a slot, and → leaves it (keysForExpr parses the value and emits those keys).
import fs from 'node:fs';
import { rngFor } from '../../src/core/rng.js';
import { problemId } from '../../src/core/ids.js';
import { specFor, resolveSpec, digitsPattern } from '../../src/core/spec.js';
import { TOPIC_FILES } from '../../src/gen/index.js';
import * as M from '../../src/input/model.js';
import { check } from '../../src/check/index.js';
import Fr from '../../vendor/fraction.js';
import { InputError, keysForExpr, keysForNumber } from './keys.mjs';

const args = process.argv.slice(2);
const arg = (k, d) => { const a = args.find((x) => x.startsWith(`--${k}=`)); return a ? a.split('=').slice(1).join('=') : d; };
const NS = Number(arg('seeds', '100'));
const TOPICS = arg('topics', Object.keys(TOPIC_FILES).join(',')).split(',');
const JSON_OUT = arg('json', null);
const SAMPLES = args.includes('--samples'); // print one typed key sequence per sub-skill (L4, first seed)
const SITE = new URL('../../', import.meta.url);
const skills = JSON.parse(fs.readFileSync(new URL('data/skills.json', SITE)));
const fpData = new Map((skills.fullProblems || []).map((f) => [f.id, f]));

// ---------------------------------------------------------------- virtual input (mirror of index.js)

function resolveIn(spec, level) { // index.js resolve()
  if (spec && spec.typeByLevel) {
    const entries = Object.entries(spec.typeByLevel);
    for (const [range, s] of entries) { const [a, b] = range.split('-').map(Number); if (level >= a && level <= (b || a)) return resolveIn(s, level); }
    return resolveIn(entries[0][1], level);
  }
  if (spec && spec.type === 'graph-input' && spec.fallback) return resolveIn({ ...spec.fallback, ...(spec.params || {}) }, level);
  return spec;
}

function mountVirtual(spec) {
  const level = spec.level || 1;
  const vars = spec.vars || [];
  const fields = [];
  const addField = (kind, label, opts = {}) => { const f = M.newField(kind, { label, opts, ...(opts.group ? { group: opts.group } : {}), ...(opts.role ? { role: opts.role } : {}) }); fields.push(f); return f; };

  const numBox = (label, opts = {}) => { const f = addField('num', label, opts); return { kind: 'num', f, get: () => M.readField(f) }; };
  const algBox = (label) => { const f = addField('alg', label, {}); return { kind: 'alg', f, get: () => M.readField(f) }; };
  const stackedFraction = (label, mixed) => {
    const group = { neg: false };
    const whole = mixed ? addField('fracpad', `${label}, whole`, { group, role: 'whole' }) : null;
    const top = addField('fracpad', `${label}, top`, { group, role: 'top' });
    const bot = addField('fracpad', `${label}, bottom`, { group, role: 'bottom' });
    const r = (f) => (f ? M.readField(f) : null);
    return { kind: mixed ? 'mixed' : 'frac', whole, top, bot, group, get: () => (mixed ? M.composeMixed(r(whole), r(top), r(bot), group.neg) : M.composeFraction(r(top), r(bot), group.neg)) };
  };
  const choiceW = (s) => {
    const opts = s.options || []; const multi = !!s.multi; let sel = multi ? new Set() : null;
    return { kind: 'choice', opts, multi, click: (o) => { if (!opts.includes(o)) throw new InputError(`option "${o}" is not among the buttons ${JSON.stringify(opts)}`); if (multi) { sel.has(o) ? sel.delete(o) : sel.add(o); } else sel = o; }, get: () => (multi ? (sel.size ? opts.filter((o) => sel.has(o)) : null) : sel) };
  };
  const toggleW = (options) => { let sel = null; return { kind: 'toggle', options, click: (o) => { const oo = o === '' ? '—' : o; if (!options.includes(oo)) throw new InputError(`toggle has no "${o}" (has ${options.join(' ')})`); sel = oo; }, get: () => (sel === null ? null : sel === '—' ? '' : sel) }; };
  const templateW = (s) => {
    const kind = s.kind || 'boxes'; const pattern = s.pattern;
    const dg = digitsPattern(s);
    if (dg) { // index.js digitsTemplate: one wide box, value split one digit per box
      const b = numBox('digits', { hex: dg.base === 16, cls: 'mi-wide' });
      return { kind: 'template', slots: [b], digitsOneBox: true, get: () => M.digitsValue(b.get()) };
    }
    if (pattern && typeof pattern === 'object' && !Array.isArray(pattern)) {
      let rows = Number(s.rows || 2), cols = Number(s.cols || 2);
      const m = /^(\d+)\s*[×x]\s*(\d+)$/.exec(String(pattern.size || '')); if (m) { rows = +m[1]; cols = +m[2]; }
      if (pattern.size === 'row') { rows = 1; cols = Number(s.cols || 3); }
      const boxes = []; for (let i = 0; i < rows * cols; i++) boxes.push(numBox('cell', { frac: true }));
      return { kind: 'template', slots: boxes, get: () => { const v = boxes.map((b) => b.get()); return v.includes(null) ? null : { boxes: v }; } };
    }
    const forms = Array.isArray(pattern) ? pattern : [pattern === 'shown' || !pattern ? '_' : pattern];
    const algBoxes = kind === 'expr' || s.alg === true; // index.js: params {alg: true} gives a boxes template algebra boxes
    const boxOpts = algBoxes ? null : { frac: true };
    const built = forms.map((p) => {
      const slots = [];
      for (const it of M.parsePattern(p)) {
        if (it.text) continue;
        if (it.choice) { slots.push(toggleW(it.choice)); continue; }
        slots.push(algBoxes ? algBox('box') : numBox('box', { ...boxOpts }));
      }
      return slots;
    });
    let form = 0;
    return { kind: 'template', forms, built, setForm: (i) => { form = i; }, get slots() { return built[form]; }, get: () => { const b = built[form].map((x, i) => { const v = x.get(); return v === null && kind === 'recurring' && i === 1 ? '' : v; }); if (b.includes(null)) return null; return forms.length > 1 ? { form, boxes: b } : { boxes: b }; } };
  };
  const listW = (s) => {
    const itemSpec = resolveIn(s.items || { type: 'decimal' }, level);
    const labels = s.labels || null;
    const fixed = M.listFixedCount(s);
    const items = [];
    const add = () => { const w = build(itemSpec, true); items.push(w); return w; };
    for (let i = 0; i < (fixed || 1); i++) add();
    return { kind: 'list', fixed, items, add: () => { if (fixed !== null) throw new InputError(`list has a fixed ${fixed} boxes and no "+ add another" button`); return add(); }, get: () => { const v = items.map((w) => w.get()); return v.includes(null) ? null : v; } };
  };
  const intervalW = () => { // index.js intervalWidget: ( / [ toggle, lower box, upper box, ) / ] toggle; "+ ∪ another piece"
    const pieces = [];
    const add = () => { const p = { left: '(', right: ')', lo: numBox('lower end', { frac: true, inf: true }), hi: numBox('upper end', { frac: true, inf: true }) }; pieces.push(p); return p; };
    add();
    return { kind: 'interval', pieces, add, get: () => M.composeInterval(pieces.map((p) => ({ left: p.left, right: p.right, lo: p.lo.get(), hi: p.hi.get() }))) };
  };
  const partsW = (s) => {
    const parts = s.parts.map((p, i) => ({ key: String.fromCharCode(97 + i), w: build(resolveIn(p.spec, level), false) }));
    return { kind: 'parts', parts, get: () => { const o = {}; for (const p of parts) { const v = p.w.get(); if (v === null) return null; o[p.key] = v; } return o; } };
  };
  function build(s, nested) {
    s = resolveIn(s, level);
    if (s.parts) return partsW(s);
    switch (s.type) {
      case 'integer': case 'decimal': return numBox('n', {});
      case 'angle': return numBox('angle', { deg: !s.rad });
      case 'fraction': return nested ? numBox('f', { frac: true }) : stackedFraction('f', false);
      case 'mixed-number': return nested ? numBox('m', { frac: true }) : stackedFraction('m', true);
      case 'choice': return choiceW(s);
      case 'list': return listW(s);
      case 'expression': return algBox('expr');
      case 'template': return templateW(s);
      case 'interval': return intervalW();
      case 'point': case 'vector': { const bs = Array.from({ length: Number(s.dim || 2) }, () => numBox('c', { frac: true })); return { kind: 'coords', bs, get: () => { const v = bs.map((b) => b.get()); return v.includes(null) ? null : v; } }; }
      default: return numBox('?', { frac: true });
    }
  }
  const top = build(spec, false);
  const ed = M.newEditor(fields);
  return { top, ed, fields, vars, special: spec.special || [] };
}

// ---------------------------------------------------------------- keys
function padKeys(f, vars) {
  const flat = (L) => [...L.strip, ...L.rows.flat().map((k) => (Array.isArray(k) ? k[0] : k))];
  if (f.kind === 'alg') return new Set([...flat(M.padLayout('alg123', { vars })), ...flat(M.padLayout('algxy', { vars }))]);
  if (f.kind === 'fracpad') return new Set(flat(M.padLayout('fraction', {})));
  return new Set(flat(M.padLayout('number', f.opts || {})));
}
// ---- keys for one box: tests/integration/keys.mjs (algebra boxes leave ^ / √ / a/b slots with →)
function typeInto(v, f, str) {
  M.setCursor(v.ed, v.fields.indexOf(f), 'end'); // tap the box
  const keys = f.kind === 'alg' ? keysForExpr(str) : keysForNumber(str);
  const avail = padKeys(f, v.vars);
  for (const k of keys) if (!avail.has(k)) throw new InputError(`key "${k}" is not on the ${f.kind === 'alg' ? 'algebra' : f.kind === 'fracpad' ? 'fraction' : 'number'} pad for this box (needed for "${str}")`);
  for (const k of keys) M.applyKey(v.ed, k);
  return keys;
}
function typeFracpad(v, w, str) {
  const p = M.parseFractionValue(str);
  const keys = [];
  const put = (f, txt) => { if (txt == null || txt === '') return; M.setCursor(v.ed, v.fields.indexOf(f), 'end'); for (const c of String(txt)) { if (!/[0-9]/.test(c)) throw new InputError(`"${c}" can't be typed on the fraction pad (value "${str}")`); M.applyKey(v.ed, c); keys.push(c); } keys.push('|'); };
  if (w.kind === 'frac' && p.whole) throw new InputError(`fraction box has no whole-number box for "${str}"`);
  if (w.whole) put(w.whole, p.whole);
  put(w.top, p.top); put(w.bot, p.bottom);
  if (p.neg) { M.setCursor(v.ed, v.fields.indexOf(w.top), 'end'); M.applyKey(v.ed, '±'); keys.unshift('±'); }
  return keys;
}
// Enter a value into widget w; returns a token log.
function enter(v, w, value) {
  switch (w.kind) {
    case 'num': case 'alg': return typeInto(v, w.f, value).join(' ');
    case 'frac': case 'mixed': return typeFracpad(v, w, value).join(' ');
    case 'choice': {
      const vals = Array.isArray(value) ? value : [value];
      if (!w.multi && vals.length !== 1) throw new InputError('single choice given a list');
      for (const o of vals) w.click(o);
      return 'click ' + vals.join(',');
    }
    case 'toggle': w.click(value); return `chip ${value === '' ? '—' : value}`;
    case 'list': {
      if (!Array.isArray(value)) throw new InputError('list value is not an array');
      while (w.items.length < value.length) w.add();
      if (w.items.length > value.length) throw new InputError(`list shows ${w.items.length} boxes, answer has ${value.length} items (extra boxes stay empty → can't submit)`);
      return value.map((x, i) => enter(v, w.items[i], x)).join(' ; ');
    }
    case 'template': {
      if (!value || !Array.isArray(value.boxes)) throw new InputError('template value has no boxes');
      if (value.form !== undefined && w.setForm) w.setForm(value.form);
      const slots = w.slots;
      if (w.digitsOneBox) return enter(v, slots[0], value.boxes.join('')); // the learner types all digits in the one box
      if (slots.length !== value.boxes.length) throw new InputError(`template shows ${slots.length} boxes, value has ${value.boxes.length}`);
      return value.boxes.map((x, i) => (x === '' ? '∅' : enter(v, slots[i], x))).join(' | ');
    }
    case 'coords': return value.map((x, i) => enter(v, w.bs[i], x)).join(' , ');
    case 'interval': {
      const ps = M.parseInterval(value);
      while (w.pieces.length < ps.length) w.add(); // "+ ∪ another piece"
      return ps.map((q, i) => { const p = w.pieces[i]; p.left = q.left; p.right = q.right; return `${q.left} ${enter(v, p.lo, q.lo)} , ${enter(v, p.hi, q.hi)} ${q.right}`; }).join(' ∪ ');
    }
    case 'parts': return w.parts.map((p) => enter(v, p.w, value[p.key])).join(' ; ');
    default: throw new InputError('unknown widget ' + w.kind);
  }
}
function roundTrip(spec, value) {
  const v = mountVirtual(spec);
  let tokens;
  if (typeof value === 'string' && v.special.includes(value)) return { got: value, tokens: 'word ' + value };
  tokens = enter(v, v.top, value);
  const got = v.top.get();
  return { got, tokens };
}

// ---------------------------------------------------------------- wrong / equivalent inputs
const bump = (s, d = 1) => { // last digit ±1 on a numeric string
  const m = /^(.*?)(\d)(\D*)$/.exec(String(s)); if (!m) return null;
  let n = Number(m[2]) + d; if (n > 9) n = n - 2; if (n < 0) n = 1;
  return m[1] + n + m[3];
};
function variants(spec, value) {
  const wrong = [], equiv = [], formWrong = [];
  const t = spec.type;
  // a worded answer ("no solution"): another word or a number is wrong; it is never reversed or bumped as a list
  if (typeof value === 'string' && (spec.special || []).includes(value)) {
    const other = spec.special.find((w) => w !== value);
    if (other) wrong.push(['the other word', other]);
    wrong.push(['a number instead of the word', t === 'list' ? ['0'] : t === 'interval' ? '(0, 1)' : '0']);
    return { wrong, equiv, formWrong };
  }
  if (Array.isArray(spec.special) && spec.special.length && value !== null && typeof value !== 'object') wrong.push([`the word "${spec.special[0]}"`, spec.special[0]]);
  else if (Array.isArray(spec.special) && spec.special.length && Array.isArray(value)) wrong.push([`the word "${spec.special[0]}"`, spec.special[0]]);
  if (t === 'interval') {
    const ps = M.parseInterval(value);
    const fin = ps.findIndex((p) => !/inf/.test(p.lo) || !/inf/.test(p.hi));
    const show = (L) => L.map((p) => `${p.left}${p.lo}, ${p.hi}${p.right}`).join(' U ');
    if (fin >= 0) {
      const p = ps[fin];
      const end = !/inf/.test(p.hi) ? 'hi' : 'lo';
      const q = { ...p, [end]: bump(p[end]) };
      wrong.push(['an end +1 in its last digit', show(ps.map((x, i) => (i === fin ? q : x)))]);
      const flip = end === 'hi' ? { ...p, right: p.right === ')' ? ']' : ')' } : { ...p, left: p.left === '(' ? '[' : '(' };
      wrong.push(['a bracket flipped', show(ps.map((x, i) => (i === fin ? flip : x)))]);
      // exact ends are compared exactly (algebra release, item 3): one more decimal place that changes the value is wrong
      if (/^-?\d+(\.\d+)?$/.test(p[end]) && p[end].includes('.')) wrong.push(['an extra digit on a decimal end', show(ps.map((x, i) => (i === fin ? { ...p, [end]: p[end] + '1' } : x)))]);
      if (/^-?\d+$/.test(p[end])) equiv.push(['an end written with .0', show(ps.map((x, i) => (i === fin ? { ...p, [end]: p[end] + '.0' } : x)))]);
    }
    if (ps.length > 1) equiv.push(['pieces in the other order', show([...ps].reverse())]);
    if (ps.some((p) => /inf/.test(p.hi))) formWrong.push(['square bracket at ∞', show(ps.map((p) => (/inf/.test(p.hi) ? { ...p, right: ']' } : p))), 'right-value']);
  }
  if (t === 'expression' && typeof value === 'string') {
    wrong.push(['plus 1', `${value} + 1`]);
    if (!/[A-Za-z]/.test(value.replace(/\b(sqrt|pi|abs|log|ln)\b/g, ''))) {} else wrong.push(['times 2', `2*(${value})`]);
  }
  if (t === 'integer') { wrong.push(['off by one', String(BigInt(value) + 1n)]); formWrong.push(['as fraction n/1', `${value}/1`, 'right-value']); }
  if (t === 'decimal') {
    if (spec.sf !== undefined && /^\d+$/.test(String(value))) { // a rounded whole number: change the last significant digit
      const sf = Number(spec.sf === 'asked' ? String(value).replace(/0+$/, '').length : spec.sf); const v = String(value);
      const i = Math.min(sf, v.length) - 1; const d = (Number(v[i]) + 1) % 10;
      wrong.push(['last significant digit +1', v.slice(0, i) + d + v.slice(i + 1)]);
    } else wrong.push(['last digit +1', bump(value)]);
    const dp = (String(value).split('.')[1] || '').length;
    // Topic Map §5: trailing zeros are required only where rounding is the skill and for money
    const roundingSkill = ['A1.round-whole', 'A4.round-dp', 'A8.sig-figs', 'A8.estimate'].includes(spec.subskill);
    if ((spec.money || (roundingSkill && (spec.dp !== undefined || spec.sf !== undefined))) && /\.\d*0$/.test(value)) formWrong.push(['missing trailing zero (money / rounding skill)', String(value).replace(/0$/, '').replace(/\.$/, ''), 'right-value']);
    if (spec.dp !== undefined && typeof spec.dp === 'number' && dp > 0 && !/\.\d*0$/.test(value)) formWrong.push(['one fewer dp (rounded wrongly)', String(value).slice(0, -1).replace(/\.$/, ''), 'not-correct']);
    // R1-13: extra digits that don't match the unrounded value (params.exact) are wrong; matching ones are not
    if (typeof spec.exact === 'string' && String(value).includes('.') && !String(value).startsWith('-')) {
      const X = new Fr(spec.exact); const k = dp + 1;
      const near = (str) => new Fr(str).sub(X).abs().compare(new Fr(1, 10 ** k)) < 0;
      const bad = ['4', '0', '3', '1', '2'].map((d) => String(value) + d).find((str) => !near(str));
      if (bad) formWrong.push(['extra digit not matching the exact value', bad, 'not-correct']);
      const good = ['0', '1', '2', '3', '4'].map((d) => String(value) + d).find((str) => near(str) && new Fr(str).compare(new Fr(value)) !== 0);
      if (good) formWrong.push(['extra digit matching the exact value', good, roundingSkill ? 'right-value' : 'correct-note']);
    }
    // money keeps exactly 2 dp (Topic Map §5), so a third decimal place is not an equivalent money form (round 1 fix)
    if (spec.exact && !spec.dp && !spec.sf && !spec.money) equiv.push(['extra trailing zero', String(value).includes('.') ? value + '0' : value + '.0']);
  }
  if (t === 'fraction') {
    const p = M.parseFractionValue(value);
    if (p.bottom) {
      wrong.push(['top +1', `${p.neg ? '-' : ''}${Number(p.top) + 1}/${p.bottom}`]);
      const dbl = `${p.neg ? '-' : ''}${Number(p.top) * 2}/${Number(p.bottom) * 2}`;
      if (spec.simplest) formWrong.push(['unsimplified', dbl, 'right-value']); else equiv.push(['unsimplified (any allowed)', dbl]);
      const den = Number(p.bottom); let d2 = den; while (d2 % 2 === 0) d2 /= 2; while (d2 % 5 === 0) d2 /= 5;
      if (d2 === 1) formWrong.push(['as decimal', String((p.neg ? -1 : 1) * Number(p.top) / den), 'not-correct']);
      if (p.neg) formWrong.push(['minus on bottom', `${p.top}/-${p.bottom}`, 'not-correct']);
    } else wrong.push(['whole +1', String(Number(value) + 1)]);
  }
  if (t === 'mixed-number') {
    const p = M.parseFractionValue(value);
    if (p.whole) {
      wrong.push(['whole +1', `${p.neg ? '-' : ''}${Number(p.whole) + 1} ${p.top}/${p.bottom}`]);
      formWrong.push(['improper fraction', `${p.neg ? '-' : ''}${Number(p.whole) * Number(p.bottom) + Number(p.top)}/${p.bottom}`, 'right-value']);
      formWrong.push(['fraction part unsimplified', `${p.neg ? '-' : ''}${p.whole} ${Number(p.top) * 2}/${Number(p.bottom) * 2}`, 'right-value']);
    } else if (p.bottom) wrong.push(['top +1', `${p.neg ? '-' : ''}${Number(p.top) + 1}/${p.bottom}`]);
    else wrong.push(['+1', String(Number(value) + 1)]);
  }
  if (t === 'choice') {
    const opts = spec.options || [];
    if (Array.isArray(value)) {
      if (value.length > 1) wrong.push(['one option missing', value.slice(0, -1)]);
      const extra = opts.find((o) => !value.includes(o)); if (extra) wrong.push(['one extra option', opts.filter((o) => value.includes(o) || o === extra)]);
    } else { const o = opts.find((x) => x !== value); if (o) wrong.push(['other option', o]); }
  }
  if (t === 'list') {
    const it = resolveIn(spec.items || { type: 'decimal' }, spec.level);
    if (value.length > 1) {
      const rev = [...value].reverse();
      if (spec.ordered && JSON.stringify(rev) !== JSON.stringify(value)) formWrong.push(['wrong order (reversed)', rev, 'not-correct']);
      if (!spec.ordered) equiv.push(['shuffled (unordered)', rev]);
      if (!spec.ordered) wrong.push(['one item missing', value.slice(1)]);
    }
    const one = variants({ ...it, level: spec.level }, value[0]).wrong[0];
    if (one) wrong.push([`item 1 ${one[0]}`, [one[1], ...value.slice(1)]]);
    if (it.type === 'fraction' && it.any) { const p = M.parseFractionValue(value[0]); if (p.bottom) equiv.push(['item 1 unsimplified (any)', [`${p.neg ? '-' : ''}${Number(p.top) * 3}/${Number(p.bottom) * 3}`, ...value.slice(1)]]); }
  }
  if (t === 'template') {
    const b = value.boxes; const k = spec.kind || 'boxes';
    if (k === 'digits') {
      const i = b.length - 1; const base = Number(spec.base) || 16;
      const d = parseInt(b[i], 16); const nd = ((d + 1) % base).toString(16).toUpperCase();
      wrong.push(['last digit changed', { boxes: [...b.slice(0, i), nd] }]);
      if (spec.width) { // the question states the number of digits: leading zeros are required (R1-13)
        formWrong.push(['leading zero added (fixed width)', { boxes: ['0', ...b] }, 'right-value']);
        const lz = b.findIndex((x) => x !== '0');
        if (lz > 0) formWrong.push(['leading zeros dropped (fixed width)', { boxes: b.slice(lz) }, 'right-value']);
      } else equiv.push(['leading zero added', { boxes: ['0', ...b] }]);
    } else if (k === 'recurring') {
      wrong.push(['repeating block digit changed', { boxes: [b[0], b[1], bump(b[2])] }]);
      formWrong.push(['block written twice', { boxes: [b[0], b[1], b[2] + b[2]] }, 'right-value']);
      formWrong.push(['block started one late', { boxes: [b[0], b[1] + b[2][0], b[2].slice(1) + b[2][0]] }, 'right-value']);
    } else if (k === 'ratio') {
      formWrong.push(['not simplified (×2)', { boxes: b.map((x) => String(Number(x) * 2)) }, 'right-value']);
      wrong.push(['first +1', { boxes: [String(Number(b[0]) + 1), ...b.slice(1)] }]);
      if (b.length === 2 && b[0] !== b[1]) wrong.push(['swapped', { boxes: [b[1], b[0]] }]);
    } else if (k === 'prefix') {
      wrong.push(['number +1 digit', { boxes: [bump(b[0]), b[1]] }]);
      const other = b[1] === 'k' ? 'M' : 'k'; wrong.push(['other prefix', { boxes: [b[0], other] }]);
      const ex = { G: 9, M: 6, k: 3, '': 0, m: -3, 'µ': -6, n: -9, p: -12 }[b[1]];
      const lower = Object.entries({ G: 9, M: 6, k: 3, '': 0, m: -3, 'µ': -6, n: -9, p: -12 }).find(([, e]) => e === ex - 3);
      if (lower) equiv.push(['same value, smaller prefix (should be right-value)', { boxes: [String(Number(b[0]) * 1000), lower[0]] }]);
    } else if (k === 'expr' && /^\s*_\s*[×x*]\s*10\s*\^\s*_\s*$/.test(spec.pattern || '')) {
      wrong.push(['exponent +1', { boxes: [b[0], String(Number(b[1]) + 1)] }]);
      const a = Number(b[0]);
      if (Math.abs(a) >= 1) formWrong.push(['a not in [1,10)', { boxes: [String(+(a * 10).toPrecision(12)), String(Number(b[1]) - 1)] }, 'right-value']);
    } else {
      const i = b.findIndex((x) => /^-?\d+(\.\d+)?$/.test(x));
      if (i >= 0) wrong.push([`box ${i + 1} +1`, { ...value, boxes: b.map((x, j) => (j === i ? bump(x) : x)) }]);
    }
  }
  return { wrong: wrong.filter((x) => x[1] !== null), equiv, formWrong };
}

// ---------------------------------------------------------------- run
const stats = new Map(); // key sub|step → {n, rt, wrongOk, formOk, equivOk, fails:[]}
const st = (k) => { if (!stats.has(k)) stats.set(k, { n: 0, rtPass: 0, wrongN: 0, wrongPass: 0, formN: 0, formPass: 0, equivN: 0, equivPass: 0, fails: [], byLevel: {} }); return stats.get(k); };
const failRec = (S, rec) => { const key = rec.what + '|' + rec.level; S.byLevel[key] = (S.byLevel[key] || 0) + 1; if (S.fails.filter((f) => f.what === rec.what && f.level === rec.level).length < 2) S.fails.push(rec); };
const isRight = (v) => v === 'correct' || v === 'correct-note';
const safe = async (spec, e, t) => { try { return await check(spec, e, t); } catch (err) { return { verdict: 'THREW', note: err.message }; } };

const MONEY = /\bin (£|KD\b)|cost of 1 .*in £|, in £/; // the question asks for an amount of money
async function testOne(key, pid, level, spec, value, prompt = '') {
  const S = st(key); S.n++;
  // estimates ("Estimate the cost, in £ … to 1 significant figure") are rounding answers, not amounts to the penny (round 1 fix)
  if (MONEY.test(prompt) && !/\bEstimate\b/.test(prompt) && !spec.money && (spec.type === 'decimal' || (spec.type === 'list' && spec.items && spec.items.type === 'decimal' && !spec.items.money))) {
    S.moneyN = (S.moneyN || 0) + 1;
    failRec(S, { what: 'money answer ("in £" asked) but spec has no money:true', level, pid, value, spec: brief(spec), note: prompt.slice(0, 120) });
  }
  let rt;
  try { rt = roundTrip(spec, value); } catch (err) {
    failRec(S, { what: 'cannot enter', level, pid, value, spec: brief(spec), note: err.inputError ? err.message : 'THREW ' + err.message });
    return;
  }
  if (!S.sample || level === 4 && S.sample.level !== 4) S.sample = { level, value, tokens: rt.tokens, got: rt.got };
  const r = rt.got === null ? { verdict: 'INCOMPLETE', note: 'getValue() returned null (cannot submit)' } : await safe(spec, value, rt.got);
  if (r.verdict === 'correct') S.rtPass++;
  else failRec(S, { what: r.verdict === 'INCOMPLETE' ? 'cannot submit' : `round-trip → ${r.verdict}`, level, pid, value, tokens: rt.tokens, got: rt.got, verdict: r.verdict, note: r.note, spec: brief(spec) });
  // wrong / form / equivalent variants go straight to the checker (they are value-level variants)
  const V = variants(spec, value);
  for (const [label, w] of V.wrong) {
    S.wrongN++; const r2 = await safe(spec, value, w);
    if (!isRight(r2.verdict) && r2.verdict !== 'THREW') S.wrongPass++;
    else failRec(S, { what: `wrong input accepted: ${label}`, level, pid, value, input: w, verdict: r2.verdict, note: r2.note });
  }
  for (const [label, w, want] of V.formWrong) {
    S.formN++; const r2 = await safe(spec, value, w);
    const ok = want === 'right-value' ? r2.verdict === 'right-value' : want === 'correct-note' ? r2.verdict === 'correct-note' : r2.verdict !== 'correct' && r2.verdict !== 'THREW';
    if (ok) S.formPass++;
    else failRec(S, { what: `form: ${label} → ${r2.verdict} (want ${want})`, level, pid, value, input: w, verdict: r2.verdict, note: r2.note });
  }
  for (const [label, w] of V.equiv) {
    S.equivN++; const r2 = await safe(spec, value, w);
    const want = /should be right-value/.test(label) ? r2.verdict === 'right-value' : isRight(r2.verdict);
    if (want) S.equivPass++;
    else failRec(S, { what: `equivalent: ${label} → ${r2.verdict}`, level, pid, value, input: w, verdict: r2.verdict, note: r2.note });
  }
}
const brief = (s) => { const { subskill, ...r } = s; return r; };

const t0 = Date.now();
for (const t of TOPICS) {
  const mod = await import(new URL('src/gen/' + TOPIC_FILES[t].slice(2), SITE));
  for (const [id, g] of Object.entries(mod.gens)) {
    for (let L = 1; L <= 4; L++) for (let seed = 0; seed < NS; seed++) {
      const pid = problemId(id, g.version, L, seed);
      let p; try { p = g.build(L, g.draw(L, rngFor(pid))); } catch (e) { failRec(st(id), { what: 'generator threw', level: L, pid, note: e.message }); continue; }
      const spec = specFor(skills, id, L, p.answer.params);
      await testOne(id, pid, L, spec, p.answer.value, p.prompt);
    }
  }
  for (const [fid, g] of Object.entries(mod.fullProblems || {})) {
    const data = fpData.get(fid);
    for (let L = 1; L <= 4; L++) for (let seed = 0; seed < NS; seed++) {
      const pid = problemId(fid, g.version, L, seed);
      let p; try { p = g.build(L, g.draw(L, rngFor(pid))); } catch (e) { failRec(st(fid), { what: 'generator threw', level: L, pid, note: e.message }); continue; }
      for (const [i, s] of (p.steps || []).entries()) {
        // the same resolution as src/ui/ctx.js makeFullProblem (+ level/subskill, which the UI omits on the data branch)
        const d = data?.steps?.[i];
        let spec;
        if (d && d.subskill === s.subskill && d.specFrom !== 'subskill' && d.answerSpec) spec = { ...resolveSpec(d.answerSpec, L), ...(s.answer?.params || {}), level: L, subskill: s.subskill, _fromData: true };
        else spec = specFor(skills, s.subskill, L, s.answer?.params);
        await testOne(`${fid} step ${i + 1} (${s.subskill})`, pid, L, spec, s.answer.value, s.prompt || '');
      }
    }
  }
}

// ---------------------------------------------------------------- report
let tot = 0, totPass = 0, wN = 0, wP = 0, fN = 0, fP = 0, eN = 0, eP = 0;
const rows = [];
for (const [k, S] of stats) {
  tot += S.n; totPass += S.rtPass; wN += S.wrongN; wP += S.wrongPass; fN += S.formN; fP += S.formPass; eN += S.equivN; eP += S.equivPass;
  const flag = S.rtPass === S.n && S.wrongPass === S.wrongN && S.formPass === S.formN && S.equivPass === S.equivN && !S.moneyN ? 'ok ' : 'BAD';
  rows.push(`${flag} ${k.padEnd(48)} rt ${S.rtPass}/${S.n}  wrong-rejected ${S.wrongPass}/${S.wrongN}  form ${S.formPass}/${S.formN}  equiv ${S.equivPass}/${S.equivN}${S.moneyN ? `  money-flag-missing ${S.moneyN}` : ''}`);
}
console.log(rows.join('\n'));
if (SAMPLES) { console.log('\n---- typed samples ----'); for (const [k, S] of stats) if (S.sample) console.log(`${k}: ${JSON.stringify(S.sample.value)} ⇒ keys [${S.sample.tokens}] ⇒ ${JSON.stringify(S.sample.got)}`); }
console.log(`\nTOTAL round-trip ${totPass}/${tot}; wrong rejected ${wP}/${wN}; form checks ${fP}/${fN}; equivalents accepted ${eP}/${eN}  (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
console.log('\n---- failures (max 2 samples per failure kind and level) ----');
for (const [k, S] of stats) {
  if (!S.fails.length) continue;
  console.log(`\n## ${k}`);
  for (const [kk, n] of Object.entries(S.byLevel)) console.log(`   count ${n}: ${kk}`);
  for (const f of S.fails) console.log('   ' + JSON.stringify(f));
}
if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(Object.fromEntries(stats), null, 1));
process.exit(totPass === tot && wP === wN && fP === fN && eP === eN ? 0 : 1);
