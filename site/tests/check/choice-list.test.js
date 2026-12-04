// choice (single / multi) and list (ordered / unordered, typed items, specials, double roots)
import { table } from './helpers.js';

const CH = { type: 'choice', single: true, options: ['<', '=', '>'] };
const YN = { type: 'choice', single: true, options: ['yes', 'no'] };
const MU = { type: 'choice', multi: true };
table('choice', [
  [CH, '<', '<', 'correct'],
  [CH, '<', '>', 'wrong'],
  [CH, '=', ' = ', 'correct'],
  [YN, 'yes', 'Yes', 'correct'],
  [YN, 'yes', 'no', 'wrong'],
  [{ type: 'choice', single: true }, '2 real roots', '2 real roots', 'correct'],
  [{ type: 'choice', single: true }, "doesn't exist", 'doesn’t exist', 'correct'],
  [{ type: 'choice', single: true }, 'x = −2', 'x = -2', 'correct'],
  [{ type: 'choice', single: true }, 'a', ['a'], 'correct'],
  [MU, ['2', '3', '6'], ['6', '2', '3'], 'correct'],
  [MU, ['2', '3', '6'], ['2', '3'], 'wrong'],
  [MU, ['2', '3', '6'], ['2', '3', '6', '9'], 'wrong'],
  [MU, ['2'], ['2'], 'correct'],
  [MU, ['2', '3'], ['3', '2', '2'], 'correct'],
]);

const UI = { type: 'list', unordered: true, items: { type: 'integer' } };
const OF = { type: 'list', ordered: true, count: 'shown', items: { type: 'fraction', any: true } };
const OD = { type: 'list', ordered: true, count: 'shown', items: { type: 'decimal', exact: true }, labels: ['minimum', 'maximum'] };
const UP = { type: 'list', unordered: true, items: { type: 'point' } };
const SP = { type: 'list', unordered: true, items: { type: 'fraction', any: true }, special: ['no solution'] };
table('list', [
  [UI, ['1', '2', '3', '4', '6', '12'], ['12', '6', '4', '3', '2', '1'], 'correct'],
  [UI, ['1', '2', '3', '4', '6', '12'], ['1', '2', '3', '4', '6'], 'wrong'],
  [UI, ['1', '2', '3', '4', '6', '12'], ['1', '2', '3', '4', '6', '12', '24'], 'wrong'],
  [UI, ['1', '2', '3'], ['3', '1', '2', '2'], 'correct'], // repeats collapse
  [UI, ['3'], ['3', '3'], 'correct'], // a double root entered twice
  [UI, ['-2', '5'], ['5', '−2'], 'correct'],
  [UI, ['-2', '5'], ['5', '2'], 'wrong'],
  [UI, ['-2', '5'], '5, -2', 'correct'],
  [UI, ['-2', '5'], ['5', ''], 'wrong', 'unreadable'],
  [OF, ['1/2', '2/3', '3/4'], ['1/2', '2/3', '3/4'], 'correct'],
  [OF, ['1/2', '2/3', '3/4'], ['2/4', '4/6', '6/8'], 'correct'], // any equivalent
  [OF, ['1/2', '2/3', '3/4'], ['3/4', '2/3', '1/2'], 'wrong', /wrong order/],
  [OF, ['1/2', '2/3', '3/4'], ['1/2', '2/3'], 'wrong'],
  [OD, ['4.465', '4.935'], ['4.465', '4.935'], 'correct'],
  [OD, ['4.465', '4.935'], ['4.935', '4.465'], 'wrong'],
  [OD, ['4.465', '4.935'], ['4.4650', '4.935'], 'correct'],
  [UP, [['1', '2'], ['3', '4']], [['3', '4'], ['1', '2']], 'correct'],
  [UP, [['1', '2'], ['3', '4']], [['3', '4'], ['2', '1']], 'wrong'],
  [SP, ['no solution'], ['no solution'], 'correct'],
  [SP, ['no solution'], 'no solution', 'correct'],
  [SP, ['no solution'], ['3'], 'wrong'],
  [SP, ['3', '1/2'], ['1/2', '3'], 'correct'],
  [SP, ['3', '1/2'], 'no solution', 'wrong'],
  [{ type: 'list', unordered: true, items: { type: 'fraction', simplest: true } }, ['1/2', '3'], ['2/4', '3'], 'right-value', /simplify/],
  [{ type: 'list', unordered: true, items: { type: 'complex', rect: true } }, ['1+2j', '1-2j'], ['1−2j', '1+2i'], 'correct'],
  [{ type: 'list', unordered: true, items: { type: 'complex', polar: true, deg: true, subskill: 'E55.roots-unity' } }, ['1∠0', '1∠120', '1∠-120'], ['1∠-120', '1∠0', '1∠120'], 'correct'],
  [{ type: 'list', ordered: true, items: { type: 'integer' } }, ['1', '4', '6', '4', '1'], ['1', '4', '6', '4', '1'], 'correct'],
  [{ type: 'list', unordered: true, items: { type: 'decimal', sf: 3 } }, ['1.41', '-1.41'], ['-1.414', '1.414'], 'correct-note'],
]);
