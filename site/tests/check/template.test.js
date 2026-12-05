// template answers: every kind in Topic Map §2 (boxes, expr, ratio, digits, recurring, prefix, matrix)
import { table } from './helpers.js';

const B = (pattern, extra = {}) => ({ type: 'template', kind: 'boxes', pattern, ...extra });
const X = (pattern, extra = {}) => ({ type: 'template', kind: 'expr', pattern, ...extra });
const b = (...boxes) => ({ boxes });

table('template boxes', [
  [B('_ remainder _'), b('15', '3'), b('15', '3'), 'correct'],
  [B('_ remainder _'), b('15', '3'), b('3', '15'), 'wrong'], // boxes never swap
  [B('_ remainder _'), b('15', '3'), b('15', '4'), 'wrong'],
  [B('_ remainder _'), b('15', '3'), ['15', '3'], 'correct'],
  [B('2^_ × 3^_ × 5^_ × …'), b('3', '2', '0'), b('3', '2', '0'), 'correct'],
  [B('2^_ × 3^_ × 5^_ × …'), b('3', '2', '0'), b('2', '3', '0'), 'wrong'],
  [B('_ ≤ x < _'), b('119.5', '120.5'), b('119.5', '120.5'), 'correct'],
  [B('_ ≤ x < _'), b('119.5', '120.5'), b('119.50', '120.5'), 'correct'],
  [B('_ ≤ x < _'), b('119.5', '120.5'), b('119', '121'), 'wrong'],
  [B('_ h _ min'), b('1', '30'), b('1', '30'), 'correct'],
  [B('_ h _ min'), b('1', '30'), b('0', '90'), 'right-value', /less than 60/],
  [B('_ h _ min'), b('1', '30'), b('1', '50'), 'wrong'],
  [B('m = _, c = _'), b('2', '-3'), b('2', '−3'), 'correct'],
  [B('m = _, c = _'), b('1/2', '-3'), b('2/4', '-3'), 'right-value', /simplify/],
  [B('m = _, c = _'), b('1/2', '-3'), b('0.5', '-3'), 'correct'],
  [B('x = {_, _} + _n', { unordered: '1,2' }), b('30', '150', '360'), b('150', '30', '360'), 'correct'],
  [B('x = {_, _} + _n', { unordered: '1,2' }), b('30', '150', '360'), b('30', '360', '150'), 'wrong'],
  [B('_ × _'), b('2', '3'), b('2', '3'), 'correct'],
  [B('_ × _'), b('2', '3'), b('3', '2'), 'wrong'],
  [B('_° {clockwise / anticlockwise} about (_, _)'), b('90', 'clockwise', '0', '0'), b('90', 'Clockwise', '0', '0'), 'correct'],
  [B('_° {clockwise / anticlockwise} about (_, _)'), b('90', 'clockwise', '0', '0'), b('90', 'anticlockwise', '0', '0'), 'wrong'],
  [B('mirror line _'), b('y = -x'), b('y = −x'), 'correct'],
  [B('mirror line _'), b('y = -x'), b('-x = y'), 'correct'],
  [B('mirror line _'), b('y = -x'), b('y = x'), 'wrong'],
  [B('mirror line _'), b('x = 3'), b('x = 3'), 'correct'],
  [B('v = _ sin(_t + _)', { sf: 3 }), b('10', '314', '0.785'), b('10', '314', '0.7854'), 'correct-note'], // rounded boxes state sf (R1-05)
  [B('_ r _'), b('2023', '1'), b('2024', '1'), 'wrong'], // exact numbers compare exactly (R1-05)
  [B('_ ≤ x < _'), b('4550', '4650'), b('4551', '4650'), 'wrong'],
  [B('_ ≤ x < _'), b('0.1635', '0.1645'), b('0.1636', '0.1645'), 'wrong'],
  [B('_√_'), b('2', '3'), b('2', '3'), 'correct'],
  [B('v = _ sin(_t + _)'), b('10', '314', '0.785'), b('10', '314', '0.8'), 'wrong'],
  [B('y = _ + _x'), b('2.5', '0.75'), b('2.5', '0.75'), 'correct'],
  [B('_ remainder _'), b('15', '3'), b('15', ''), 'wrong'],
  [B('_ remainder _'), b('15', '0'), b('15', '0'), 'correct'],
  [B('_ remainder _'), b('15', '3'), b('15'), 'wrong'],
]);

table('template expr', [
  [X('_ × 10^_'), b('4.5', '3'), b('4.5', '3'), 'correct'],
  [X('_ × 10^_'), b('4.5', '3'), b('45', '2'), 'right-value', /1 ≤ a < 10/],
  [X('_ × 10^_'), b('4.5', '3'), b('0.45', '4'), 'right-value'],
  [X('_ × 10^_'), b('4.5', '3'), b('4.5', '-3'), 'wrong'],
  [X('_ × 10^_'), b('4', '-3'), b('4', '−3'), 'correct'],
  [X('_ × 10^_'), b('4.7', '-6'), b('4.70', '-6'), 'correct'],
  [X('_√_'), b('2', '3'), b('2', '3'), 'correct'],
  [X('_√_'), b('2', '3'), b('', '12'), 'right-value', /surd/],
  [X('_√_'), b('2', '3'), b('1', '12'), 'right-value'],
  [X('_√_'), b('2', '3'), b('3', '2'), 'wrong'],
  [X('_√_'), b('', '5'), b('1', '5'), 'correct'], // empty coefficient = 1
  [X('_√_'), b('6', ''), b('6', ''), 'correct'], // empty √ box: no surd
  [X('_√_'), b('6', ''), b('6', '1'), 'right-value'],
  [X('_√_'), b('6', ''), b('3', '4'), 'right-value'],
  [X('(x + _)(x + _)'), b('2', '3'), b('2', '3'), 'correct'],
  [X('(x + _)(x + _)'), b('2', '3'), b('3', '2'), 'correct'], // brackets swapped
  [X('(x + _)(x + _)'), b('2', '-3'), b('−3', '2'), 'correct'],
  [X('(x + _)(x + _)'), b('2', '3'), b('1', '6'), 'wrong'],
  [X('(_x + _)(_x + _)'), b('2', '1', '1', '-3'), b('1', '-3', '2', '1'), 'correct'],
  [X('(_x + _)(_x + _)'), b('2', '1', '1', '-3'), b('-2', '-1', '-1', '3'), 'right-value', /positive/],
  [X('(_x + _)(_x + _)'), b('2', '1', '1', '-3'), b('4', '2', '1/2', '-3/2'), 'right-value'],
  [X('(_x + _)(_x + _)'), b('1', '1', '2', '-6'), b('2', '2', '1', '-3'), 'right-value', /common factor/],
  [X('(_x + _)(_x − _)'), b('3', '2', '3', '2'), b('3', '2', '3', '2'), 'correct'],
  [X('(_x + _)(_x − _)'), b('3', '2', '3', '2'), b('3', '-2', '3', '-2'), 'correct'], // sign moved between brackets
  [X('(_x + _)²'), b('2', '3'), b('2', '3'), 'correct'],
  [X('(_x + _)²'), b('2', '3'), b('-2', '-3'), 'right-value'],
  [X('_(x + _)² + _'), b('2', '3', '-5'), b('2', '3', '-5'), 'correct'],
  [X('_(x + _)² + _'), b('2', '3', '-5'), b('2', '-3', '-5'), 'wrong'],
  [X('_π'), b('25'), b('25'), 'correct'],
  [X('_π'), b('25'), b('24'), 'wrong'],
  [X('_π'), b('1/2'), b('0.5'), 'correct'],
  [X('(_/_)π'), b('1', '3'), b('1', '3'), 'correct'],
  [X('(_/_)π'), b('1', '3'), b('2', '6'), 'right-value', /simplify/],
  [X('(_/_)π'), b('5', '6'), b('10', '12'), 'right-value'],
  [X('_√_/_'), b('', '3', '2'), b('', '3', '2'), 'correct'],
  [X('_√_/_'), b('', '3', '2'), b('1', '3', '2'), 'correct'],
  [X('_√_/_'), b('', '3', '2'), b('2', '3', '4'), 'right-value', /simplify/],
  [X('_√_/_'), b('', '2', '2'), b('', '8', '4'), 'right-value'],
  [X('_√_/_'), b('', '3', '2'), b('', '3', '-2'), 'wrong'],
  [X('_√_/_', { special: ['undefined'] }), 'undefined', 'undefined', 'correct'],
  [X('_√_/_', { special: ['undefined'] }), 'undefined', b('1', '', '1'), 'wrong'],
  [X('_√_/_', { special: ['undefined'] }), b('', '3', '2'), 'undefined', 'wrong'],
  [X('y = _x + _'), b('2', '-1'), b('2', '-1'), 'correct'],
  [X('y = _x + _'), b('2', '0'), b('2', ''), 'correct'], // empty constant = 0
  [X('y = _x + _'), b('1/2', '3'), b('0.5', '3'), 'correct'],
  [X('y = _x + _'), b('-1', '3'), b('-', '3'), 'correct'],
  [X('(_ + _√_)/_'), b('-3', '1', '5', '2'), b('-3', '1', '5', '2'), 'correct'],
  [X('(_ + _√_)/_'), b('-3', '1', '5', '2'), b('-6', '2', '5', '4'), 'right-value'],
  [X('f⁻¹(x) = (_x + _)/_'), b('1', '-3', '2'), b('1', '-3', '2'), 'correct'],
  [X('f⁻¹(x) = (_x + _)/_'), b('1', '-3', '2'), b('2', '-6', '4'), 'right-value'],
  [X('_u(t − _) + _u(t − _)'), b('5', '1', '-5', '3'), b('5', '1', '-5', '3'), 'correct'],
  [X('_u(t − _) + _u(t − _)'), b('5', '1', '-5', '3'), b('-5', '3', '5', '1'), 'correct'],
  [X('_u(t − _) + _u(t − _)'), b('5', '1', '-5', '3'), b('5', '3', '-5', '1'), 'wrong'],
  [X('log _'), b('8'), b('8'), 'correct'],
  [X('log _'), b('8'), b('2'), 'wrong'],
  [X('_/(x + _) + _/(x + _)'), b('2', '1', '3', '-2'), b('3', '-2', '2', '1'), 'correct'],
  [X('_n² + _n + _'), b('2', '-1', '3'), b('2', '-1', '3'), 'correct'],
  [X('_ × _^(n − 1)'), b('3', '2'), b('3', '2'), 'correct'],
  [X('_ × _^(n − 1)'), b('3', '2'), b('2', '3'), 'wrong'],
  [X('½[sin _x + sin _x]'), b('5', '1'), b('1', '5'), 'correct'],
  [X('½[sin _x + sin _x]'), b('5', '1'), b('5', '2'), 'wrong'],
  [X('a^_'), b('7'), b('7'), 'correct'],
  [X('a^_'), b('7'), b('12'), 'wrong'],
  [X('1 + _x + _x²'), b('1/2', '-1/8'), b('0.5', '-0.125'), 'correct'], // whole-number rule only where the answer is whole
  [X('1 + _x + _x²'), b('-3', '6'), b('-6/2', '6'), 'right-value', /whole numbers/],
  [X('1 + _x + _x²'), b('-3', '6'), b('-3', '6'), 'correct'],
  [X('_ + _√_'), b('3', '2', '5'), b('3', '2', '5'), 'correct'],
  [X('_ + _√_'), b('3', '2', '5'), b('3', '1', '20'), 'right-value'],
]);

table('template ratio, digits, recurring, prefix, matrix', [
  [{ type: 'template', kind: 'ratio', pattern: '_ : _' }, b('2', '3'), b('2', '3'), 'correct'],
  [{ type: 'template', kind: 'ratio', pattern: '_ : _' }, b('2', '3'), b('4', '6'), 'right-value', /simplify/],
  [{ type: 'template', kind: 'ratio', pattern: '_ : _' }, b('2', '3'), b('1', '1.5'), 'right-value', /whole numbers/],
  [{ type: 'template', kind: 'ratio', pattern: '_ : _' }, b('2', '3'), b('3', '2'), 'wrong'],
  [{ type: 'template', kind: 'ratio', pattern: '_ : _ : _' }, b('1', '2', '4'), b('2', '4', '8'), 'right-value'],
  [{ type: 'template', kind: 'ratio', pattern: '_ : _ : _' }, b('1', '2', '4'), b('1', '2', '5'), 'wrong'],
  [{ type: 'template', kind: 'digits', base: 2 }, b('0', '1', '0', '1'), b('0', '1', '0', '1'), 'correct'],
  [{ type: 'template', kind: 'digits', base: 2 }, b('0', '1', '0', '1'), b('0', '1', '1', '0'), 'wrong'],
  [{ type: 'template', kind: 'digits', base: 2 }, b('0', '1', '0', '1'), b('0', '1', '0', '2'), 'wrong'],
  [{ type: 'template', kind: 'digits', base: 2 }, b('0', '0', '1', '1'), b('', '', '1', '1'), 'correct'], // leading empties
  [{ type: 'template', kind: 'digits', base: 16 }, b('3', 'F'), b('3', 'f'), 'correct'],
  [{ type: 'template', kind: 'digits', base: 16 }, b('3', 'F'), b('3', 'G'), 'wrong'],
  [{ type: 'template', kind: 'digits', base: 'shown' }, b('3', 'F'), b('3', 'F'), 'correct'],
  [{ type: 'template', kind: 'digits', base: 2, pattern: 'digits(4)' }, b('0', '0', '1', '0'), b('0', '0', '1', '0'), 'correct'], // R1-01/02
  [{ type: 'template', kind: 'digits', base: 2, pattern: 'digits(4)' }, b('0', '0', '1', '0'), b('0010'), 'correct'], // one-box value read the same
  [{ type: 'template', base: 16, pattern: 'digits(2)' }, b('F', '6'), b('F', '6'), 'correct'], // kind from the pattern
  [{ type: 'template', kind: 'digits', base: 16, pattern: 'digits(2)' }, b('F', '6'), b('0', 'F', '6'), 'correct'], // extra leading zero
  [{ type: 'template', kind: 'digits', base: 2, pattern: 'digits(5)' }, b('1', '0', '0', '1', '1'), b('1', '0', '0', '1', '0'), 'wrong'],
  [{ type: 'template', kind: 'recurring' }, b('0', '', '3'), b('0', '', '3'), 'correct'],
  [{ type: 'template', kind: 'recurring' }, b('0', '', '3'), b('0', '', '33'), 'right-value', /shortest/],
  [{ type: 'template', kind: 'recurring' }, b('0', '', '3'), b('0', '3', '3'), 'right-value'],
  [{ type: 'template', kind: 'recurring' }, b('0', '1', '6'), b('0', '1', '6'), 'correct'],
  [{ type: 'template', kind: 'recurring' }, b('0', '1', '6'), b('0', '', '16'), 'wrong'], // 0.161616… ≠ 1/6
  [{ type: 'template', kind: 'recurring' }, b('0', '', '45'), b('0', '', '45'), 'correct'],
  [{ type: 'template', kind: 'recurring' }, b('0', '', '45'), b('0', '4', '54'), 'right-value'],
  [{ type: 'template', kind: 'recurring' }, b('0', '', '3'), b('0', '33', ''), 'wrong'], // rounded, not recurring
  [{ type: 'template', kind: 'prefix' }, b('4.7', 'm'), b('4.7', 'm'), 'correct'],
  [{ type: 'template', kind: 'prefix' }, b('4.7', 'm'), b('4700', 'µ'), 'right-value', /1 000/],
  [{ type: 'template', kind: 'prefix' }, b('4.7', 'm'), b('4700', 'μ'), 'right-value'],
  [{ type: 'template', kind: 'prefix' }, b('4.7', 'm'), b('4.7', 'µ'), 'wrong'],
  [{ type: 'template', kind: 'prefix' }, b('22', 'k'), b('22', 'k'), 'correct'],
  [{ type: 'template', kind: 'prefix' }, b('22', 'k'), b('0.022', 'M'), 'right-value'],
  [{ type: 'template', kind: 'prefix' }, b('22', 'k'), b('22', 'K'), 'wrong', 'unreadable'],
  [{ type: 'template', kind: 'prefix' }, b('47', 'n'), b('4.7', 'c'), 'wrong'],
  [{ type: 'template', kind: 'prefix', sf: 3 }, b('2.08', 'k'), b('2.0786', 'k'), 'correct-note'],
  [{ type: 'template', kind: 'matrix' }, b('1', '2', '3', '4'), b('1', '2', '3', '4'), 'correct'],
  [{ type: 'template', kind: 'matrix' }, b('1', '2', '3', '4'), b('1', '3', '2', '4'), 'wrong'],
  [{ type: 'template', kind: 'matrix' }, b('1/2', '0', '0', '1'), b('2/4', '0', '0', '1'), 'right-value'],
  [{ type: 'template', kind: 'matrix' }, b('-1/2', '0', '0', '1'), b('-0.5', '0', '0', '1'), 'correct'],
]);

// R1-13 (round 2): params.width (the question states the number of digits) makes leading zeros part of the answer
import { table as table2 } from './helpers.js';
const bw = (...d) => ({ boxes: d });
table2('digits with a stated width', [
  [{ type: 'template', pattern: 'digits(8)', base: 2, width: 8 }, bw('0', '0', '0', '0', '1', '0', '1', '1'), bw('0', '0', '0', '0', '1', '0', '1', '1'), 'correct'],
  [{ type: 'template', pattern: 'digits(8)', base: 2, width: 8 }, bw('0', '0', '0', '0', '1', '0', '1', '1'), bw('1', '0', '1', '1'), 'right-value', /leading zeros/],
  [{ type: 'template', pattern: 'digits(8)', base: 2, width: 8 }, bw('0', '0', '0', '0', '1', '0', '1', '1'), bw('1', '0', '1', '0'), 'wrong'],
  [{ type: 'template', pattern: 'digits(4)', base: 2 }, bw('0', '1', '0', '1'), bw('1', '0', '1'), 'correct'], // no width: zeros optional
]);

// Algebra release, item 4: factorise templates whose boxes hold letters must take out the HIGHEST common factor
table2('factorise template with letters: highest common factor', [
  [X('_(_ + _)'), b('3x', '2x', '3'), b('3x', '2x', '3'), 'correct'],
  [X('_(_ + _)'), b('3x', '2x', '3'), b('3x', '3', '2x'), 'correct'],
  [X('_(_ + _)'), b('3x', '2x', '3'), b('x', '6x', '9'), 'right-value', /highest common factor/],
  [X('_(_ + _)'), b('3x', '2x', '3'), b('3', '2x^2', '3x'), 'right-value', /highest common factor/],
  [X('_(_ + _)'), b('3x', '2x', '3'), b('x', '6x', '8'), 'wrong'],
  [X('_(_ + _)'), b('3xy', '2x', '5y'), b('xy', '6x', '15y'), 'right-value', /highest common factor/],
  [X('_(_ + _)'), b('3xy', '2x', '5y'), b('3x', '2xy', '5y^2'), 'right-value', /highest common factor/],
  [X('_(_ + _)'), b('3xy', '2x', '5y'), b('6xy', 'x', '5y/2'), 'right-value', /whole numbers/],
  [X('_(_ − _)'), b('4a', 'a', '3b'), b('2a', '2a', '6b'), 'right-value', /highest common factor/],
  [X('_(_ + _)'), b('2', 'x^2 - 8*x', '7'), b('2', 'x^2 - 8x', '7'), 'correct'], // a bracket with a common x inside that the expected keeps too
]);

// Algebra release, item 6: a boxes template whose boxes hold polynomials (params {alg: true} gives algebra-keypad boxes)
const QR = B('quotient _, remainder _', { alg: true, vars: ['x'] });
table2('boxes template with algebra boxes (quotient, remainder)', [
  [QR, b('x^2 + 5*x + 3', '2'), b('x^2+5*x+3', '2'), 'correct'],
  [QR, b('x^2 + 5*x + 3', '2'), b('3 + 5*x + x^2', '2'), 'correct'],
  [QR, b('x^2 + 5*x + 3', '2'), b('x^2+5*x+4', '2'), 'wrong'],
  [QR, b('x^2 + 5*x + 3', '2'), b('x^2+5*x+3', '-2'), 'wrong'],
  [QR, b('2*x^2 - 4*x + 1', '-x - 1'), b('2*x^2-4*x+1', '-x-1'), 'correct'],
  [QR, b('2*x^2 - 4*x + 1', '-x - 1'), b('2*x^2-4*x+1', '-x+1'), 'wrong'],
]);
