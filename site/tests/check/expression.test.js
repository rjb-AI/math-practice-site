// expression answers: value by evaluation, form (factored / expanded / simplified / any), and the normaliser
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { table } from './helpers.js';
import { normalise } from '../../src/check/normalise.js';

const ANY = { type: 'expression', any: true };
const EXP = { type: 'expression', expanded: true };
const FAC = { type: 'expression', factored: true };
const SIM = { type: 'expression', simplified: true };

table('expression any', [
  [ANY, 'x^2 + 3*x', 'x²+3x', 'correct'],
  [ANY, 'x^2 + 3*x', 'x(x+3)', 'correct'],
  [ANY, 'x^2 + 3*x', 'x^2+3x+1', 'wrong'],
  [ANY, '2*x*y', '2xy', 'correct'],
  [ANY, '2*x*y', 'yx2', 'wrong', 'unreadable'], // number after a letter
  [ANY, '2*x*y', '2yx', 'correct'],
  [ANY, 'V/I', 'R = V/I', 'correct'],
  [ANY, 'V/I', 'V/I', 'correct'],
  [ANY, 'V/I', 'I/V', 'wrong'],
  [ANY, 'sqrt(P/R)', '√(P/R)', 'correct'],
  [ANY, 'sqrt(P/R)', 'sqrt(P)/sqrt(R)', 'wrong'], // undefined for P, R < 0 where the answer is defined (plan §6)
  [{ ...ANY, domain: 'positive' }, 'sqrt(P/R)', 'sqrt(P)/sqrt(R)', 'correct'], // physical quantities: positive letters only
  [ANY, 'log(x*y)', 'ln x + ln y', 'wrong'],
  [{ ...ANY, domain: 'positive' }, 'log(x*y)', 'ln x + ln y', 'correct'],
  [ANY, '(x + 3)/(x + 2)', '(x^2+x-6)/(x^2-4)', 'correct'], // removable pole at x = 2 is never sampled
  [ANY, 'log(x)', 'ln x', 'correct'], // generator values are math.js: log = ln
  [ANY, 'log(x)', 'log x', 'wrong'], // learner's log is base 10
  [ANY, 'log10(x)', 'log(x)', 'correct'],
  [ANY, 'log(x, 2)', 'log₂(x)', 'correct'],
  [ANY, 'log(x, 2)', 'log_2(x)', 'correct'],
  [ANY, 'abs(x - 1)', '|x − 1|', 'correct'],
  [ANY, 'abs(x - 1)', '|1-x|', 'correct'],
  [ANY, 'abs(x - 1)', 'x-1', 'wrong'],
  [ANY, '2*abs(x)', '2|x|', 'correct'],
  [ANY, 'abs(x) + abs(y)', '|x|+|y|', 'correct'],
  [ANY, 'sin(2*x)', 'sin 2x', 'correct'],
  [ANY, 'sin(2*x)', '2sin x cos x', 'correct'],
  [ANY, 'sin(x)^2', 'sin(x)²', 'correct'],
  [ANY, 'sin(x)^2', '1 − cos(x)^2', 'correct'],
  [ANY, '2*pi*r', '2πr', 'correct'],
  [ANY, 'pi*r^2', 'πr²', 'correct'],
  [ANY, 'e^x', 'e^x', 'correct'],
  [ANY, 'exp(2*x)', '(e^x)^2', 'correct'],
  [ANY, '1/(x + 1)', '1/(x+1)', 'correct'],
  [ANY, '1/(x + 1)', '(x+1)⁻¹', 'correct'],
  [ANY, 'x/2', '½x', 'correct'],
  [ANY, '(x+1)/2', '1/2x+1/2', 'correct'],
  [ANY, '-9', '-3^2', 'correct'], // −3² = −(3²)
  [ANY, '-9', '(−3)²', 'wrong'],
  [ANY, 'I*R', 'IR', 'correct'], // capital I is a variable
  [ANY, 'I*R', 'iR', 'wrong'],
  [ANY, 'theta + 1', 'θ+1', 'correct'],
  [ANY, '3*x', '3×x', 'correct'],
  [ANY, '3*x', '3·x', 'correct'],
  [ANY, 'x/3', 'x÷3', 'correct'],
  [ANY, 'sqrt(x)', 'x^(1/2)', 'correct'],
  [ANY, 'sqrt(x) + 1', '√x+1', 'correct'],
  [ANY, 'sqrt(x)', '1/sqrt(x)', 'wrong'],
  [ANY, 'x + 1', '(x+1', 'wrong', 'unreadable'],
  [ANY, 'x + 1', 'x+', 'wrong', 'unreadable'],
  [ANY, 'x + 1', '', 'wrong', 'unreadable'],
  [ANY, 'x + 1', 'x $ 1', 'wrong', 'unreadable'],
  [ANY, '1/x', '1/x', 'correct'],
  [ANY, '1/x', 'x/x^2', 'correct'], // equal wherever both are defined
  [ANY, 'sqrt(x^2)', '|x|', 'correct'],
  [ANY, 'sqrt(x^2)', 'x', 'wrong'],
  [ANY, '1000000*x', '1 000 000x', 'correct'],
  [ANY, '(a + b)^2', '(a+b)(a+b)', 'correct'],
  [ANY, 'u(t - 2)', 'u(t-2)', 'correct', undefined],
]);

table('expression expanded', [
  [EXP, 'x^2 + 3*x + 2', 'x^2+3x+2', 'correct'],
  [EXP, 'x^2 + 3*x + 2', '2+3x+x^2', 'correct'],
  [EXP, 'x^2 + 3*x + 2', '(x+1)(x+2)', 'right-value', /expand/],
  [EXP, 'x^2 + 3*x + 2', 'x^2+x+2x+2', 'right-value', /like terms/],
  [EXP, 'x^2 + 3*x + 2', 'x(x+3)+2', 'right-value', /expand/],
  [EXP, 'x^2 + 3*x + 2', 'x^2+3x+3', 'wrong'],
  [EXP, '6*x^2 - x - 2', '6x²−x−2', 'correct'],
  [EXP, '6*x^2 - x - 2', '(2x+1)(3x-2)', 'right-value'],
  [EXP, '3*x + 6', '3x+6', 'correct'],
  [EXP, '3*x + 6', '3(x+2)', 'right-value'],
  [EXP, 'x^2 - 9', 'x^2-9', 'correct'],
  [EXP, 'x^2 - 9', 'x^2-3x+3x-9', 'right-value', /like terms/],
  [EXP, 'a^2 + 2*a*b + b^2', 'a²+2ab+b²', 'correct'],
  [EXP, 'a^2 + 2*a*b + b^2', 'a^2+ab+ba+b^2', 'right-value', /like terms/],
  [EXP, 'x^3 + 6*x^2 + 11*x + 6', 'x^3+6x^2+11x+6', 'correct'],
  [EXP, 'x^3 + 6*x^2 + 11*x + 6', '(x+1)(x^2+5x+6)', 'right-value'],
  [EXP, '-2*x + 8', '8-2x', 'correct'],
  [EXP, '-2*x + 8', '-2(x-4)', 'right-value'],
  [EXP, 'x^2/2 + x', 'x^2/2+x', 'correct'],
  [EXP, '4*x^2', '2*2x^2', 'right-value', /simplify/],
  [EXP, 'x^2 + x', 'x*x + x', 'right-value'],
]);

table('expression factored', [
  [FAC, '2*(x - 2)*(x + 2)', '2(x−2)(x+2)', 'correct'],
  [FAC, '2*(x - 2)*(x + 2)', '2(x+2)(x-2)', 'correct'],
  [FAC, '2*(x - 2)*(x + 2)', '2(x^2-4)', 'right-value', /factorise it fully/],
  [FAC, '2*(x - 2)*(x + 2)', '(2x-4)(x+2)', 'right-value'],
  [FAC, '2*(x - 2)*(x + 2)', '2x^2-8', 'right-value'],
  [FAC, '2*(x - 2)*(x + 2)', '-2(2-x)(x+2)', 'correct'], // a sign moved between brackets
  [FAC, '2*(x - 2)*(x + 2)', '2(x-2)(x+3)', 'wrong'],
  [FAC, '3*x*(x - 2)*(x + 2)', '3x(x-2)(x+2)', 'correct'],
  [FAC, '3*x*(x - 2)*(x + 2)', 'x(3x^2-12)', 'right-value'],
  [FAC, '3*x*(x - 2)*(x + 2)', '3(x^3-4x)', 'right-value'],
  [FAC, '(x + 1)^2', '(x+1)^2', 'correct'],
  [FAC, '(x + 1)^2', '(x+1)(x+1)', 'correct'],
  [FAC, '(x + 1)^2', '(x+1)²', 'correct'],
  [FAC, '(2*x + 1)*(x - 3)', '(2x+1)(x-3)', 'correct'],
  [FAC, '(2*x + 1)*(x - 3)', '(x-3)(2x+1)', 'correct'],
  [FAC, '(2*x + 1)*(x - 3)', '2(x+1/2)(x-3)', 'right-value'],
  [FAC, 'x^2 + 1', 'x^2+1', 'correct'], // irreducible
  [FAC, '(x - y)*(x + y)', '(x-y)(x+y)', 'correct'],
  [FAC, '(x - y)*(x + y)', 'x^2-y^2', 'right-value'],
  [FAC, '(x + 1)*(y + 1)', '(x+1)(y+1)', 'correct'],
  [FAC, '(x + 1)*(y + 1)', 'xy+x+y+1', 'right-value'],
  [FAC, '5*(x^2 + 1)', '5(x^2+1)', 'correct'],
  [FAC, '(x^2 + 1)*(x - 1)', '(x^2+1)(x-1)', 'correct'],
  [FAC, '(x - 1)*(x^2 + x + 1)', '(x-1)(x^2+x+1)', 'correct'],
  [FAC, '(x - 1)*(x + 1)*(x^2 + 1)', '(x^2-1)(x^2+1)', 'right-value'],
  [FAC, '(x - 1)*(x + 1)*(x^2 + 1)', '(x-1)(x+1)(x^2+1)', 'correct'],
  [FAC, 'x*(x + 4)', 'x(x+4)', 'correct'],
  [FAC, 'x*(x + 4)', '(x^2+4x)', 'right-value'],
]);

table('expression simplified', [
  [SIM, '5*x + 6', '5x+6', 'correct'],
  [SIM, '5*x + 6', '3x+2x+6', 'right-value', /like terms/],
  [SIM, '5*x + 6', '3(x+2)+2x', 'right-value'],
  [SIM, '5*x + 6', '6+5x', 'correct'],
  [SIM, '5*x + 6', '5x+4+2', 'right-value'],
  [SIM, '5*x + 6', '5x+6+0', 'right-value'],
  [SIM, '5*x + 6', '1*5x+6', 'right-value'],
  [SIM, '3*x^2 - 2*x', '3x^2-2x', 'correct'],
  [SIM, '3*x^2 - 2*x', 'x(3x-2)', 'right-value'], // expected is expanded
  [SIM, '(x + 1)/(x - 2)', '(x+1)/(x-2)', 'correct'],
  [SIM, '(x + 1)/(x - 2)', '(x^2+3x+2)/((x+2)(x-2))', 'right-value', /common factor/],
  [SIM, '(x + 1)/(x - 2)', '(x^2+3x+2)/(x^2-4)', 'right-value', /common factor/],
  [SIM, '(x + 1)/(x - 2)', '(2x+2)/(2x-4)', 'right-value'],
  [SIM, '(x + 1)/(x - 2)', '(x+1)/(x+2)', 'wrong'],
  [SIM, '(2*x + 1)/((x + 1)*(x - 1))', '(2x+1)/((x+1)(x-1))', 'correct'],
  [SIM, '(2*x + 1)/((x + 1)*(x - 1))', '(2x+1)/(x^2-1)', 'correct'],
  [SIM, '(2*x + 1)/((x + 1)*(x - 1))', '1/(x-1)+1/(x^2-1)+ (x-1)/(x^2-1)', 'right-value', /single fraction/],
  [SIM, '(2*x + 1)/((x + 1)*(x - 1))', '((2x+1)/(x+1))/(x-1)', 'right-value', /single fraction/],
  [SIM, '3/(x*y)', '3/(xy)', 'correct'],
  [SIM, '3/(x*y)', '3x/(x^2y)', 'right-value'],
  [SIM, '(x + y)/(x - y)', '(x^2+2xy+y^2)/(x^2-y^2)', 'right-value'],
  [SIM, 'x^5', 'x^2*x^3', 'right-value'],
  [SIM, 'x^6', '(x^2)^3', 'right-value'],
  [SIM, 'x^6', 'x^6', 'correct'],
  [SIM, '6*x', '2*3x', 'right-value'],
  [SIM, 'x/2', 'x/2', 'correct'],
  [SIM, 'x/2', '3x/6', 'right-value'],
  [SIM, '(2*x + 1)^2 + 3', '(2x+1)^2+3', 'correct'], // expected not expanded: either form
  [SIM, '(2*x + 1)^2 + 3', '4x^2+4x+4', 'correct'],
  [SIM, '2*sqrt(3)*x', '2√3x', 'correct'],
  [SIM, '2*sqrt(3)*x', '√12x', 'right-value'],
  [SIM, '(3*x + 2)/(x + 4)', '(3x+2)/(x+4)', 'correct'],
]);

// ----- normaliser rules (README) -----
const N = [
  ['2x', '2*x'], ['xy', 'x*y'], ['x(x+1)', 'x*(x + 1)'], ['(x+1)(x-2)', '(x + 1)*(x - 2)'], ['2(x+1)', '2*(x + 1)'],
  ['x²', 'x^(2)'], ['x²y', 'x^(2)*y'], ['x⁻¹', 'x^(-1)'], ['√12', 'sqrt(12)'], ['2√3', '2*sqrt(3)'], ['√(x+1)', 'sqrt(x + 1)'],
  ['|x−1|', 'abs(x - 1)'], ['2|x|', '2*abs(x)'], ['ln x', 'log(x)'], ['log x', 'log10(x)'], ['log₂ 8', 'log(8, 2)'],
  ['sin 2x', 'sin(2*x)'], ['sin x cos x', 'sin(x)*cos(x)'], ['πr²', 'pi*r^(2)'], ['3e', '3*e'], ['θ', 'theta'],
  ['y = 2x + 1', '2*x + 1'], ['3 × 4 ÷ 2', '3 * 4 / 2'], ['−x', ' - x'], ['½x', '(1/2)*x'], ['1,000x', '1000*x'],
];
for (const [inp, out] of N) {
  test(`normalise ${inp}`, () => { assert.equal(normalise(inp).text.replace(/\s+/g, ''), out.replace(/\s+/g, '')); });
}
for (const bad of ['x2', '(x+1)2', '|x', '(x+1', 'a = b = c', '#']) {
  test(`normalise rejects ${bad}`, () => { assert.throws(() => normalise(bad), (e) => e.unreadable === true); });
}
test('normalise keeps the left side of =', () => { assert.equal(normalise('R = V/I').lhs, 'R'); });
test('generator values: log is ln', () => { assert.equal(normalise('log(x)', { logIsLn: true }).text, 'log(x)'); });
