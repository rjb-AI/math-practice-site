// integer, decimal (dp / sf / exact / money / read / normal / rounding-is-skill), fraction, mixed number
import { table } from './helpers.js';

const I = { type: 'integer' };
table('integer', [
  [I, '12', '12', 'correct'],
  [I, '12', '13', 'wrong'],
  [I, '-3', '−3', 'correct'],
  [I, '-3', '-3', 'correct'],
  [I, '-3', '3', 'wrong'],
  [I, '1200', '1,200', 'correct'],
  [I, '1200', '1 200', 'correct'],
  [I, '1000000', '1 000 000', 'correct'],
  [I, '12', ' 12 ', 'correct'],
  [I, '12', '12.0', 'correct'],
  [I, '12', '24/2', 'right-value', /whole number/],
  [I, '0', '0', 'correct'],
  [I, '0', '-0', 'correct'],
  [I, '7', '', 'wrong', 'unreadable'],
  [I, '7', 'seven', 'wrong', 'unreadable'],
  [I, '700', '7', 'wrong'],
  [I, '5', '+5', 'correct'],
  [I, '12', '1,2', 'correct'], // commas inside numbers are ignored (Map §5)
]);

const D2 = { type: 'decimal', dp: 2 };
const S3 = { type: 'decimal', sf: 3 };
const EX = { type: 'decimal', exact: true };
table('decimal dp', [
  [D2, '3.14', '3.14', 'correct'],
  [D2, '3.14', '3.14159', 'correct-note', /Round to 2 dp next time/],
  [D2, '3.14', '3.145', 'wrong'], // rounds to 3.15
  [D2, '3.15', '3.145', 'correct-note'], // half up
  [D2, '-3.15', '-3.145', 'correct-note'], // half away from zero
  [D2, '3.14', '3.1', 'wrong'],
  [D2, '3.10', '3.1', 'correct'], // trailing zeros not required
  [D2, '6.00', '6', 'correct'],
  [D2, '3.14', '3.140', 'correct'],
  [D2, '3.14', '3.13', 'wrong'],
  [D2, '1.01', '1.005', 'correct-note'], // exact decimal rounding, not float 1.00499…
  [D2, '0.30', '0.3', 'correct'],
  [D2, '0.30', '.3', 'correct'],
  [D2, '1234.57', '1,234.567', 'correct-note'],
  [D2, '3.14', '22/7', 'wrong'],
  [D2, '0.50', '1/2', 'right-value', /as a decimal/],
  [{ type: 'decimal', dp: 0 }, '3', '3.4', 'correct-note', /nearest whole number/],
  [{ type: 'decimal', dp: 'asked' }, '2.718', '2.7183', 'correct-note', /3 dp/],
  [{ type: 'decimal', dp: 1 }, '-0.1', '−0.14', 'correct-note'],
]);
table('decimal sf', [
  [S3, '2.08', '2.08', 'correct'],
  [S3, '2.08', '2.078625', 'correct-note', /3 sf/],
  [S3, '2.08', '2.07', 'wrong'],
  [S3, '0.00450', '0.0045', 'correct'],
  [S3, '0.00450', '0.004503', 'correct-note'],
  [S3, '1260', '1260', 'correct'],
  [S3, '1260', '1258', 'correct-note'],
  [S3, '1260', '1250', 'wrong'],
  [S3, '0.123', '0.1234', 'correct-note'],
  [S3, '0.123', '0.12', 'wrong'],
  [S3, '100', '100', 'correct'],
  [S3, '100', '99.96', 'correct-note'],
  [S3, '-4.57', '-4.5678', 'correct-note'],
  [{ type: 'decimal', sf: 2 }, '0.0047', '0.00472', 'correct-note'],
]);
const RD = { type: 'decimal', dp: 2, subskill: 'A4.round-dp' };
const SF = { type: 'decimal', sf: 3, subskill: 'A8.sig-figs' };
table('decimal: rounding is the skill', [
  [RD, '3.14', '3.14', 'correct'],
  [RD, '3.14', '3.14159', 'right-value', /Give it to 2 dp/],
  [RD, '3.10', '3.1', 'right-value', /Give it to 2 dp/],
  [RD, '3.10', '3.10', 'correct'],
  [RD, '3.14', '3.140', 'right-value'],
  [RD, '3.14', '3.15', 'wrong'],
  [SF, '0.00450', '0.0045', 'right-value', /3 sf/],
  [SF, '0.00450', '0.00450', 'correct'],
  [SF, '2.00', '2', 'right-value'],
  [SF, '1300', '1300', 'correct'],
  [SF, '1350', '1347', 'right-value'],
  [{ type: 'decimal', dp: 2, roundingIsSkill: true }, '2.50', '2.5', 'right-value'],
  [{ type: 'decimal', sf: 2, subskill: 'A8.estimate' }, '20', '20', 'correct'],
]);
table('decimal: money, exact, read, normal', [
  [{ type: 'decimal', dp: 2, money: true }, '6.00', '6', 'right-value', /2 dp/],
  [{ type: 'decimal', dp: 2, money: true }, '6.00', '6.00', 'correct'],
  [{ type: 'decimal', dp: 2, money: true }, '6.50', '6.5', 'right-value'],
  [{ type: 'decimal', dp: 3, money: true }, '1.250', '1.250', 'correct'], // KD: 3 dp
  [{ type: 'decimal', dp: 2, money: true }, '6.00', '6.004', 'correct-note'],
  [EX, '0.375', '0.375', 'correct'],
  [EX, '0.375', '0.3750', 'correct'],
  [EX, '0.375', '0.38', 'wrong'],
  [EX, '0.375', '3/8', 'right-value', /decimal/],
  [EX, '12.5', '12.5', 'correct'],
  [{ type: 'decimal', exact: true, unit: '%' }, '37.5', '37.5', 'correct'],
  [{ type: 'decimal', read: true, step: 0.5 }, '3.5', '3.6', 'correct'],
  [{ type: 'decimal', read: true, step: 0.5 }, '3.5', '3.8', 'wrong'],
  [{ type: 'decimal', read: true, tol: 0.1 }, '2', '2.1', 'correct'],
  [{ type: 'decimal', dp: 4, normal: true }, '0.8413', '0.8414', 'correct'],
  [{ type: 'decimal', dp: 4, normal: true }, '0.8413', '0.8416', 'wrong'],
  [{ type: 'decimal', dp: 2, alt: ['0.57'] }, '0.58', '0.57', 'correct'], // altFinal / altStep
  [{ type: 'decimal', dp: 2, alt: ['0.57'] }, '0.58', '0.56', 'wrong'],
]);

const FS = { type: 'fraction', simplest: true };
const FA = { type: 'fraction', any: true };
table('fraction', [
  [FS, '3/4', '3/4', 'correct'],
  [FS, '3/4', '6/8', 'right-value', /simplify/],
  [FS, '3/4', '4/3', 'wrong'],
  [FS, '-3/4', '-3/4', 'correct'],
  [FS, '-3/4', '−3/4', 'correct'],
  [FS, '-3/4', '(-3)/4', 'correct'],
  [FS, '-3/4', '(−3)/4', 'correct'],
  [FS, '-3/4', '3/-4', 'right-value', /minus sign/],
  [FS, '-3/4', '3/4', 'wrong'],
  [FS, '3', '3', 'correct'],
  [FS, '3', '3/', 'correct'],
  [FS, '3', '3/1', 'right-value', /simplify/],
  [FS, '3', '48/16', 'right-value'],
  [FS, '7/4', '1 3/4', 'right-value', /improper/],
  [FS, '3/4', '0.75', 'right-value', /fraction/],
  [FS, '1/3', '0.333', 'wrong'],
  [FS, '3/4', '3/0', 'wrong', 'unreadable'],
  [FS, '0', '0', 'correct'],
  [FS, '0', '0/5', 'right-value'],
  [FA, '3/4', '6/8', 'correct'],
  [FA, '3/4', '75/100', 'correct'],
  [FA, '7/4', '1 3/4', 'correct'], // mixed numbers also accepted
  [FA, '7/4', '14/8', 'correct'],
  [FA, '-1/2', '1/-2', 'right-value', /minus sign/], // Topic Map §5: −3/4 or (−3)/4 only (algebra release)
  [FA, '-1/2', '(1)/(-2)', 'right-value', /minus sign/],
  [FA, '3/4', '3/5', 'wrong'],
  [{ type: 'fraction', simplest: true, special: ["doesn't exist"] }, "doesn't exist", "doesn’t exist", 'correct'],
  [{ type: 'fraction', simplest: true, special: ["doesn't exist"] }, '2/3', "doesn't exist", 'wrong'],
  [{ type: 'fraction', simplest: true, special: ["doesn't exist"] }, "doesn't exist", '2/3', 'wrong'],
]);

const MX = { type: 'mixed-number' };
table('mixed number', [
  [MX, '2 3/4', '2 3/4', 'correct'],
  [MX, '2 3/4', '11/4', 'right-value', /mixed number/],
  [MX, '2 3/4', '2 6/8', 'right-value', /simplify/],
  [MX, '2 3/4', '1 7/4', 'right-value', /proper fraction/],
  [MX, '2 3/4', '2 1/4', 'wrong'],
  [MX, '-2 3/4', '-2 3/4', 'correct'],
  [MX, '-2 3/4', '−2 3/4', 'correct'],
  [MX, '-2 3/4', '-11/4', 'right-value'],
  [MX, '3/4', '3/4', 'correct'], // empty whole part
  [MX, '3/4', '6/8', 'right-value', /simplify/],
  [MX, '3/4', '0 3/4', 'correct'],
  [MX, '3', '3', 'correct'], // empty fraction part
  [MX, '3', '3/1', 'right-value'],
  [MX, '3', '3 0/4', 'right-value'],
  [MX, '2 3/4', '2.75', 'right-value', /mixed number/],
  [MX, '2 3/4', '3 3/4', 'wrong'],
  [MX, '-3/4', '-3/4', 'correct'],
]);

// R1-13 (round 2): params.exact is the unrounded value; extra digits count only when they match it
const D2X = { type: 'decimal', dp: 2, exact: '3.14159' };
const S3X = { type: 'decimal', sf: 3, exact: '1234/7' }; // 176.2857…
table('decimal with params.exact', [
  [D2X, '3.14', '3.14', 'correct'],
  [D2X, '3.14', '3.1416', 'correct-note', /Round to 2 dp next time/],
  [D2X, '3.14', '3.141', 'correct-note'],
  [D2X, '3.14', '3.144', 'wrong', /Round to 2 dp as asked/],
  [D2X, '3.14', '3.140', 'wrong', /as asked/],
  [D2X, '3.14', '3.15', 'wrong'],
  [S3X, '176', '176.29', 'correct-note'],
  [S3X, '176', '176.4', 'wrong', /as asked/],
  [{ type: 'decimal', dp: 2, money: true, exact: '169.2' }, '169.20', '169.200', 'right-value'],
  [{ type: 'decimal', dp: 2, exact: true }, '3.14', '3.1416', 'correct-note'], // the boolean flag is not a value
]);
