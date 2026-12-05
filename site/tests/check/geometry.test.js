// angle, complex, interval, point, vector
import { table } from './helpers.js';

const DEG = { type: 'angle', deg: true };
const DEG1 = { type: 'angle', deg: true, dp: 1 };
const ATAN2 = { type: 'angle', deg: true, dp: 1, range: '(−180°, 180°]', subskill: 'E48.atan2' };
const DIR = { type: 'angle', deg: true, dp: 1, range: '(−180°, 180°]', subskill: 'E54.size-direction' };
const RAD3 = { type: 'angle', rad: true, sf: 3 };
table('angle', [
  [DEG, '35', '35', 'correct'],
  [DEG, '35', '35°', 'correct'],
  [DEG, '35', '35.0', 'correct'],
  [DEG, '35', '35.04', 'wrong'], // an exact angle with no stated rounding must be exact
  [DEG, '35', '395', 'wrong'], // no range stated: 395° is a different answer
  [DEG, '72.5', '72.5', 'correct'],
  [DEG, '72.5', '72.46', 'correct'], // default accuracy 1 dp
  [DEG1, '128.6', '128.57', 'correct-note', /1 dp/],
  [DEG1, '128.6', '128.6', 'correct'],
  [DEG1, '128.6', '128.5', 'wrong'],
  [DEG1, '30.0', '30', 'correct'],
  [DIR, '-53.1', '-53.1', 'correct'],
  [DIR, '-53.1', '306.9', 'correct-note', /range \(−180°, 180°\]/],
  [DIR, '-53.1', '306.87', 'correct-note'],
  [DIR, '-53.1', '53.1', 'wrong'],
  [ATAN2, '-53.1', '306.9', 'wrong', /outside the range/], // the range is the skill
  [ATAN2, '-53.1', '−53.1', 'correct'],
  [ATAN2, '180.0', '-180', 'wrong'],
  [DIR, '180.0', '-180', 'correct-note'],
  [{ type: 'angle', deg: true, range: 'principal', subskill: 'E48.principal' }, '-30', '330', 'wrong'],
  [{ type: 'angle', deg: true, range: 'principal', subskill: 'D99.other' }, '-30', '330', 'correct-note', /principal range/],
  [RAD3, '1.05', '1.05', 'correct'],
  [RAD3, '1.05', '1.0472', 'correct-note'],
  [RAD3, '1.05', 'π/3', 'correct-note', /3 sf/],
  [RAD3, '1.05', '1.04', 'wrong'],
  [{ type: 'angle', rad: true }, 'pi/3', 'π/3', 'correct'],
  [{ type: 'angle', rad: true }, 'pi/3', '1.047', 'correct'], // default 3 sf in radians
  [{ type: 'angle', rad: true }, 'pi/3', '1.05', 'correct'],
  [{ type: 'angle', rad: true }, 'pi/3', '1.1', 'wrong'],
  [{ type: 'angle', rad: true, sf: 3, range: '(−π, π]', subskill: 'E99.x' }, '-1.57', '4.71', 'correct-note'],
  [{ type: 'angle', deg: true, bearing: true, subskill: 'E46.bearings' }, '045', '045', 'correct'],
  [{ type: 'angle', deg: true, bearing: true, subskill: 'E46.bearings' }, '045', '45', 'right-value', /three figures/],
  [{ type: 'angle', deg: true, bearing: true, subskill: 'E46.bearings' }, '315', '-45', 'wrong'],
  [{ type: 'angle', deg: true, bearing: true, subskill: 'E46.bearings' }, '315', '315°', 'correct'],
  [{ type: 'angle', deg: true, bearing: true, dp: 1, subskill: 'E53.bearings' }, '075.5', '075.5', 'correct'],
  [{ type: 'angle', deg: true, bearing: true, dp: 1, subskill: 'E53.bearings' }, '075.5', '435.5', 'correct-note'],
  [{ type: 'angle', deg: true, bearing: true, dp: 1, subskill: 'E53.bearings' }, '075.5', '75.5', 'right-value'],
]);

const RECT = { type: 'complex', rect: true };
const RECTX = { type: 'complex', rect: true, exact: true };
const RECT3 = { type: 'complex', rect: true, sf: 3, subskill: 'E55.polar-to-rect' };
const POL3 = { type: 'complex', polar: true, sf: 3, deg: true, subskill: 'E55.rect-to-polar' };
const POL = { type: 'complex', polar: true, deg: true, subskill: 'E55.mult-div' };
table('complex', [
  [RECT, '3+4j', '3+4j', 'correct'],
  [RECT, '3+4j', '3+4i', 'correct'], // j or i
  [RECT, '3+4j', '4j+3', 'correct'],
  [RECT, '3+4j', '3+j4', 'correct'], // EE order
  [RECT, '3+4j', '3 + 4 j', 'correct'],
  [RECT, '3+4j', '3−4j', 'wrong'],
  [RECT, '3-4j', '3−4j', 'correct'],
  [RECT, '-2-j', '-2-j', 'correct'],
  [RECT, '-2-j', '−2 − 1j', 'correct'],
  [RECT, '5', '5', 'correct'],
  [RECT, '5', '5+0j', 'correct'],
  [RECT, '4j', '4j', 'correct'],
  [RECT, '4j', '0+4j', 'correct'],
  [RECT, '3+4j', '5∠53.13', 'right-value', /a \+ bj/],
  [RECT, '3+4j', 'three', 'wrong', 'unreadable'],
  [RECTX, '1/2+3/2j', '1/2+3/2j', 'correct'],
  [RECTX, '1/2+3/2j', '0.5+1.5j', 'right-value', /exact/],
  [RECTX, '1/2+3/2j', '2/4+3/2j', 'right-value', /simplify/],
  [RECTX, '1/2+3/2j', '1/2+1/2j', 'wrong'],
  [RECT3, '2.5+4.33j', '2.5+4.33j', 'correct'],
  [RECT3, '2.5+4.33j', '2.5+4.330j', 'correct'],
  [RECT3, '2.5+4.33j', '2.5+4.3301j', 'correct-note'],
  [RECT3, '2.5+4.33j', '2.5+4.3j', 'wrong'],
  [POL3, { mod: '5', arg: '53.1' }, { mod: '5', arg: '53.1' }, 'correct'],
  [POL3, { mod: '5', arg: '53.1' }, '5∠53.1', 'correct'],
  [POL3, { mod: '5', arg: '53.1' }, '5∠53.1°', 'correct'],
  [POL3, { mod: '5', arg: '53.1' }, '5∠53.13', 'correct'],
  [POL3, { mod: '5', arg: '53.1' }, '5∠-306.9', 'wrong'], // E55: the range is the skill
  [POL3, { mod: '5', arg: '53.1' }, '5∠126.9', 'wrong'],
  [POL3, { mod: '5', arg: '53.1' }, '3+4j', 'right-value', /polar/],
  [POL3, { mod: '7.07', arg: '-45.0' }, '7.07∠-45', 'correct'],
  [POL3, { mod: '7.07', arg: '-45.0' }, '7.071∠-45', 'correct-note'],
  [POL, '6∠75', '6∠75', 'correct'],
  [POL, '6∠75', '6∠75°', 'correct'],
  [POL, '6∠75', '6∠-285', 'wrong'],
  [{ type: 'complex', polar: true, deg: true, subskill: 'C99.x' }, '6∠75', '6∠-285', 'correct-note'],
  [{ type: 'complex', polar: true, rad: true, subskill: 'E55.euler' }, '2∠pi/4', '2∠π/4', 'correct'],
  [{ type: 'complex', polar: true, rad: true, subskill: 'E55.euler' }, '2∠pi/4', '2∠0.785', 'correct'],
]);

const IV = { type: 'interval' };
table('interval', [
  [IV, '(2, inf)', '(2, ∞)', 'correct'],
  [IV, '(2, inf)', '(2,inf)', 'correct'],
  [IV, '(2, inf)', '[2, ∞)', 'wrong'],
  [IV, '(2, inf)', '(2, ∞]', 'right-value', /round bracket/],
  [IV, '(2, inf)', '(3, ∞)', 'wrong'],
  [IV, '[-1, 3)', '[−1, 3)', 'correct'],
  [IV, '[-1, 3)', '[-1, 3]', 'wrong'],
  [IV, '[-1, 3)', '(-1, 3)', 'wrong'],
  [IV, '(-inf, 1) U (3, inf)', '(−∞, 1) ∪ (3, ∞)', 'correct'],
  [IV, '(-inf, 1) U (3, inf)', '(3,∞)∪(−∞,1)', 'correct'],
  [IV, '(-inf, 1) U (3, inf)', '(−∞, 1]∪(3, ∞)', 'wrong'],
  [IV, '(-inf, 1) U (3, inf)', '(−∞, ∞)', 'wrong'],
  [IV, '(-1, 3)', '(-1, 1] ∪ (1, 3)', 'correct'], // same set
  [IV, '(-1/2, 3)', '(−0.5, 3)', 'correct'],
  [IV, '(-1/2, 3)', '(−1/2, 3)', 'correct'],
  [IV, '(1 - sqrt(2), 1 + sqrt(2))', '(1−√2, 1+√2)', 'correct'],
  [IV, '(1 - sqrt(2), 1 + sqrt(2))', '(−0.414, 2.41)', 'correct'], // default 3 sf
  [IV, '(1 - sqrt(2), 1 + sqrt(2))', '(−0.4, 2.4)', 'wrong'],
  [IV, '(-inf, inf)', 'ℝ', 'correct'],
  [IV, '(-inf, inf)', '(-∞, ∞)', 'correct'],
  [IV, '[0, 0]', '[0, 0]', 'correct'],
  [IV, '(2, 3)', '(3, 2)', 'wrong'],
  [IV, '(2, 3)', '2 < x < 3', 'wrong', 'unreadable'],
  [{ type: 'interval', dp: 2 }, '[1.41, 1.42]', '[1.41, 1.42]', 'correct'],
  // exact endpoints are compared exactly, like template boxes (algebra release, item 3)
  [IV, '(275.8, 280)', '(275.9, 280)', 'wrong'],
  [IV, '(275.8, 280)', '(275.80, 280)', 'correct'],
  [IV, '(1/3, 2)', '(0.333, 2)', 'wrong'],
  [IV, '(1234, inf)', '(1230, ∞)', 'wrong'],
  [{ type: 'interval', sf: 3 }, '(1234, inf)', '(1230, ∞)', 'correct'],
  [{ type: 'graph-input', match: 'interval', fallback: { type: 'interval' } }, '[0, 5)', '[0, 5)', 'correct'],
]);

const PT = { type: 'point' };
table('point and vector', [
  [PT, ['3', '-1'], ['3', '-1'], 'correct'],
  [PT, ['3', '-1'], ['3', '−1'], 'correct'],
  [PT, ['3', '-1'], ['-1', '3'], 'wrong'],
  [PT, ['3', '-1'], '(3, -1)', 'correct'],
  [PT, ['1/2', '3'], ['0.5', '3'], 'correct'],
  [PT, ['1/2', '3'], ['2/4', '3'], 'correct'],
  [PT, ['2.33', '0'], ['2.333', '0'], 'correct'], // default 3 sf
  [PT, ['7/3', '0'], ['2.33', '0'], 'correct'],
  [PT, ['7/3', '0'], ['2.3', '0'], 'wrong'],
  [PT, ['3', '-1'], ['3', ''], 'wrong', 'unreadable'],
  [PT, ['3', '-1'], ['3'], 'wrong'],
  [{ type: 'vector', sf: 3 }, ['4.33', '2.5'], ['4.33', '2.50'], 'correct'],
  [{ type: 'vector', sf: 3 }, ['4.33', '2.5'], ['4.330', '2.5'], 'correct'],
  [{ type: 'vector', sf: 3 }, ['4.33', '2.5'], ['4.3301', '2.5'], 'correct-note'],
  [{ type: 'vector', sf: 3 }, ['4.33', '2.5'], ['4.34', '2.5'], 'wrong'],
  [{ type: 'vector' }, ['1', '2', '3'], ['1', '2', '3'], 'correct'],
  [{ type: 'vector' }, ['1', '2', '3'], ['1', '2', '4'], 'wrong'],
  [{ type: 'vector', dims: 3 }, ['1', '-2', '0'], ['1', '−2', '0'], 'correct'],
]);
