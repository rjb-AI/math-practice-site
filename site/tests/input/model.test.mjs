import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../../src/input/model.js';

const ed1 = (kind = 'alg') => M.newEditor([M.newField(kind)]);
const type = (ed, keys) => { for (const k of keys) M.applyKey(ed, k); return ed; };
const text = (ed, i = 0) => M.readField(ed.fields[i]);

test('typing 2x² + 5x − 3 on the algebra pad', () => {
  const ed = type(ed1(), ['2', 'x', '^', '2', '→', '+', '5', 'x', '−', '3']);
  assert.equal(text(ed), '2*x^2+5*x-3');
  assert.equal(M.hasEmptySlot(ed.fields[0].seq), false);
});

test('slot key puts cursor in first part; → walks top → bottom → out', () => {
  const ed = type(ed1(), ['a/b', '1']);
  assert.deepEqual(ed.cur.path, [[0, 0]]);
  M.applyKey(ed, '→');
  assert.deepEqual(ed.cur.path, [[0, 1]]);
  type(ed, ['2', '→']);
  assert.deepEqual(ed.cur.path, []);
  assert.equal(ed.cur.pos, 1);
  type(ed, ['+', 'x']);
  assert.equal(text(ed), '(1)/(2)+x');
});

test('← mirrors →: fraction bottom start → end of top → out before', () => {
  const ed = type(ed1(), ['a/b', '1', '2', '→', '3']);
  M.applyKey(ed, '←'); // bottom start
  assert.deepEqual([ed.cur.path, ed.cur.pos], [[[0, 1]], 0]);
  M.applyKey(ed, '←');
  assert.deepEqual([ed.cur.path, ed.cur.pos], [[[0, 0]], 2]);
  M.applyKey(ed, '←'); M.applyKey(ed, '←'); M.applyKey(ed, '←');
  assert.deepEqual([ed.cur.path, ed.cur.pos], [[], 0]);
  M.applyKey(ed, '←'); // already at start of the only box: stays
  assert.deepEqual([ed.cur.path, ed.cur.pos], [[], 0]);
});

test('← from the end enters a slot at its last part end', () => {
  const ed = type(ed1(), ['√', '9', '→']);
  M.applyKey(ed, '←');
  assert.deepEqual([ed.cur.path, ed.cur.pos], [[[0, 0]], 1]);
});

test('⌫ deletes the token before; at an empty slot start removes the slot', () => {
  const ed = type(ed1(), ['3', '√']);
  M.applyKey(ed, '⌫');
  assert.deepEqual(ed.fields[0].seq, [M.ch('3')]);
  assert.deepEqual([ed.cur.path, ed.cur.pos], [[], 1]);
  M.applyKey(ed, '⌫');
  assert.equal(ed.fields[0].seq.length, 0);
});

test('⌫ at a non-empty slot start moves like ←', () => {
  const ed = type(ed1(), ['a/b', '1', '→']); // in empty bottom, top has 1
  M.applyKey(ed, '⌫');
  assert.deepEqual([ed.cur.path, ed.cur.pos], [[[0, 0]], 1]);
  assert.equal(ed.fields[0].seq.length, 1);
});

test('⌫ after a filled slot steps into it instead of deleting', () => {
  const ed = type(ed1(), ['√', '4', '→']);
  M.applyKey(ed, '⌫');
  assert.deepEqual(ed.cur.path, [[0, 0]]);
  type(ed, ['⌫', '⌫']);
  assert.equal(ed.fields[0].seq.length, 0);
});

test('open slots make a box incomplete', () => {
  const ed = type(ed1(), ['2', '^']);
  assert.equal(text(ed), null);
  assert.equal(text(ed1()), null);
});

test('cursor crosses boxes: → at end goes to next box start, ← at start to previous end', () => {
  const ed = M.newEditor([M.newField('num'), M.newField('num')]);
  type(ed, ['1', '2', '→']);
  assert.equal(ed.cur.f, 1);
  type(ed, ['5', '←', '←']);
  assert.deepEqual([ed.cur.f, ed.cur.pos], [0, 2]);
});

test('fraction pad: ↓ goes top → bottom, ← from empty bottom returns to top, ± flips sign', () => {
  const g = { neg: false };
  const ed = M.newEditor([M.newField('fracpad', { role: 'top', group: g }), M.newField('fracpad', { role: 'bottom', group: g })]);
  type(ed, ['7', '↓']);
  assert.equal(ed.cur.f, 1);
  M.applyKey(ed, '←');
  assert.deepEqual([ed.cur.f, ed.cur.pos], [0, 1]);
  type(ed, ['↓', '1', '2', '±']);
  assert.equal(M.composeFraction(text(ed, 0), text(ed, 1), g.neg), '-7/12');
  M.applyKey(ed, '±');
  assert.equal(M.composeFraction(text(ed, 0), text(ed, 1), g.neg), '7/12');
});

test('number boxes: minus, leading point, a/b slot', () => {
  const ed = M.newEditor([M.newField('num')]);
  type(ed, ['−', '.', '5']);
  assert.equal(text(ed), '-0.5');
  const e2 = M.newEditor([M.newField('num')]);
  type(e2, ['−', 'a/b', '7', '→', '3']);
  assert.equal(text(e2), '-7/3');
  const e3 = M.newEditor([M.newField('num')]);
  type(e3, ['−∞']);
  assert.equal(text(e3), '-inf');
});

test('± without a group toggles a leading minus', () => {
  const ed = M.newEditor([M.newField('num')]);
  type(ed, ['4', '±']);
  assert.equal(text(ed), '-4');
  M.applyKey(ed, '±');
  assert.equal(text(ed), '4');
  assert.equal(ed.cur.pos, 1);
});

test('degree sign: only one, dropped from the value', () => {
  const ed = M.newEditor([M.newField('num')]);
  type(ed, ['3', '5', '.', '5', '°', '°']);
  assert.equal(ed.fields[0].seq.length, 5);
  assert.equal(text(ed), '35.5');
});

test('functions, roots, abs, pi, letters → math.js text', () => {
  const ed = type(ed1(), ['3', 'sin', 'x', '→', '+', 'ln', '2', '→', '−', 'log', '1', '0', '0', '→', '+', '√', 'x', '→', '+', '|x|', '−', '2', '→', 'π']);
  assert.equal(text(ed), '3*sin(x)+ln(2)-log10(100)+sqrt(x)+abs(-2)*pi');
  const e2 = type(ed1(), ['V', 'I', '(', 'R', '+', '2', ')', '(', 'x', ')']);
  assert.equal(text(e2), 'V*I*(R+2)*(x)');
});

test('powers with compound exponents get brackets', () => {
  const ed = type(ed1(), ['x', '^', '2', 'n', '→']);
  assert.equal(text(ed), 'x^(2*n)');
  const e2 = type(ed1(), ['2', '^', '−', '1', '→']);
  assert.equal(text(e2), '2^(-1)');
});

test('toLatex marks cursor and open slots', () => {
  const ed = type(ed1(), ['a/b', '1', '→']);
  const f = ed.fields[0];
  const tex = M.toLatex(f.seq, ed.cur.path, ed.cur.pos);
  assert.equal(tex, `\\frac{1}{${M.CUR}${M.SLOT}}`);
  assert.equal(M.toLatex([M.ch('2'), M.ch('*'), M.ch('π')], [], 3), `2\\times \\pi ${M.CUR}`);
});

test('parseText round-trips getValue strings', () => {
  for (const s of ['2*x^2+5*x-3', '(1)/(2)+x', '3*sin(x)+ln(2)-log10(100)+sqrt(x)', 'x^(2*n)', 'abs(x-1)*pi', '12*3']) {
    const f = M.newField('alg', { seq: M.parseText(s) });
    assert.equal(M.readField(f), s, s);
  }
  for (const s of ['-7/12', '3.5', '-inf', '12']) {
    const f = M.newField('num', { seq: M.parseText(s, { number: true }) });
    assert.equal(M.readField(f), s, s);
  }
  const f = M.newField('num', { seq: M.parseText('-7/12', { number: true }) });
  assert.equal(f.seq[1].t, 'frac');
});

test('composers', () => {
  assert.equal(M.composeFraction('3', null, false), '3');
  assert.equal(M.composeFraction(null, '4', false), null);
  assert.equal(M.composeMixed('2', '3', '4', true), '-2 3/4');
  assert.equal(M.composeMixed(null, '3', '4', false), '3/4');
  assert.equal(M.composeMixed('3', null, null, false), '3');
  assert.equal(M.composeMixed('3', '1', null, false), null);
  assert.equal(M.composeMixed(null, null, null, false), null);
  assert.equal(M.composeComplexRect('3', '-4'), '3-4j');
  assert.equal(M.composeComplexRect('3', '4'), '3+4j');
  assert.equal(M.composeInterval([{ left: '(', lo: '2', hi: 'inf', right: ')' }]), '(2, inf)');
  assert.equal(M.composeInterval([{ left: '(', lo: '-inf', hi: '1', right: ']' }, { left: '[', lo: '3', hi: 'inf', right: ')' }]), '(-inf, 1] U [3, inf)');
  assert.equal(M.composeInterval([{ left: '(', lo: null, hi: '1', right: ']' }]), null);
});

test('value parsers', () => {
  assert.deepEqual(M.parseFractionValue('-2 3/4'), { neg: true, whole: '2', top: '3', bottom: '4' });
  assert.deepEqual(M.parseFractionValue('7/12'), { neg: false, whole: null, top: '7', bottom: '12' });
  assert.deepEqual(M.parseFractionValue('3'), { neg: false, whole: null, top: '3', bottom: null });
  assert.deepEqual(M.parseInterval('[-1, 3)'), [{ left: '[', lo: '-1', hi: '3', right: ')' }]);
  assert.equal(M.parseInterval('(-inf, 1] U [3, inf)').length, 2);
  assert.deepEqual(M.parseComplexRect('3-4j'), { a: '3', b: '-4' });
  assert.deepEqual(M.parseComplexRect('-2+0.5j'), { a: '-2', b: '0.5' });
});

test('template patterns', () => {
  assert.deepEqual(M.parsePattern('(_x + _)(_x − _)'),
    [{ text: '(' }, { box: true }, { text: 'x + ' }, { box: true }, { text: ')(' }, { box: true }, { text: 'x − ' }, { box: true }, { text: ')' }]);
  assert.deepEqual(M.parsePattern('_ × 10^_'), [{ box: true }, { text: ' × 10' }, { box: true, sup: true }]);
  assert.deepEqual(M.parsePattern('log_(_) _ = _').filter((x) => x.box).length, 3);
  assert.equal(M.parsePattern('log_(_) _ = _')[1].sub, true);
  const rot = M.parsePattern('_° {clockwise / anticlockwise} about (_, _)');
  assert.deepEqual(rot.find((x) => x.choice).choice, ['clockwise', 'anticlockwise']);
  assert.equal(M.parsePattern('x = {_, _} + _n').filter((x) => x.box).length, 3);
  assert.ok(M.parsePattern('_ [prefix]').some((x) => x.prefix));
});

test('keypad layouts: rows of 4/6 keys, letters from the problem', () => {
  assert.deepEqual(M.algebraLetters(['V', 'I', 'R']), ['V', 'I', 'R', 'x', 'y', 'a', 'b']);
  assert.deepEqual(M.algebraLetters(), ['x', 'y', 'a', 'b', 't', 'n', 'θ']);
  const a = M.padLayout('alg123', { vars: ['V', 'I', 'R'] });
  assert.equal(a.rows[3][2], 'V');
  for (const name of ['number', 'fraction', 'alg123', 'algxy']) {
    const p = M.padLayout(name, { frac: true, inf: true });
    for (const r of p.rows) assert.equal(r.reduce((n, k) => n + (Array.isArray(k) ? k[1] : 1), 0), p.cols, name);
    assert.ok(p.strip.length <= 7);
  }
  assert.deepEqual(M.padLayout('number', { hex: true }).strip, ['▾', 'A', 'B', 'C', 'D', 'E', 'F']);
});

test('round 1 fixes: ln key → ln(), digits value split per digit, list count, "." on the first algebra layer', () => {
  const ed = type(ed1(), ['ln', 'x']);
  assert.equal(text(ed), 'ln(x)'); // R1-07: the checker reads ln as natural log, log as base 10
  assert.deepEqual(M.digitsValue('00a1'), { boxes: ['0', '0', 'A', '1'] }); // R1-01/02
  assert.equal(M.digitsValue(null), null);
  assert.equal(M.listFixedCount({ count: 'shown', n: 3 }), 3); // R1-04
  assert.equal(M.listFixedCount({ count: 'shown' }), null); // no n: "+ add another", never a guessed 2
  assert.equal(M.listFixedCount({ labels: ['a', 'b'] }), 2);
  assert.ok(M.padLayout('alg123', {}).strip.includes('.')); // R1-09
});
