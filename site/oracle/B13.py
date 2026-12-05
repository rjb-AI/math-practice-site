"""Oracle for B13 Linear inequalities (Topic Map B13 + data/specs/B13.md)."""
from sympy import Interval, oo, floor, ceiling, Integer, Symbol, solve_univariate_inequality, Lt, Le, Gt, Ge
from common import R, num, Unclear
from alg import IntervalV, norm_rel

x = Symbol('x', real=True)
REL = {'<': Lt, '<=': Le, '>': Gt, '>=': Ge}


def solve_set(lhs, rel, rhs):
    """Solve a linear inequality lhs rel rhs in x, as a set on the reals: write it as
    A·x + B rel 0; divide by A (flip when A < 0)."""
    from sympy import Poly, sympify
    from alg import interval_from_ineq, flip
    e = sympify(lhs) - sympify(rhs)
    p = Poly(e, x)
    if p.degree() != 1:
        raise Unclear(f'not linear in x: {e}')
    A, B = p.coeff_monomial(x), p.coeff_monomial(1)
    r = norm_rel(rel)
    return interval_from_ineq(r if A > 0 else flip(r), -B / A)


def lin(level, inp):
    a, b, c, d = (num(inp[k]) for k in 'abcd')
    if a == c:
        raise Unclear('no x term')
    return solve_set(a * x + b, inp['op'], c * x + d)


def double_set(inp):
    lo, a, b, hi = num(inp['lo']), num(inp['a']), num(inp['b']), num(inp['hi'])
    s1 = solve_set(lo, inp['op1'], a * x + b)
    s2 = solve_set(a * x + b, inp['op2'], hi)
    return s1.intersect(s2)


def solve_(level, inp):
    if num(inp['a']) - num(inp['c']) <= 0:
        raise Unclear('B13.solve expects a − c > 0')
    return IntervalV(lin(level, inp))


def flip(level, inp):
    if num(inp['a']) - num(inp['c']) >= 0:
        raise Unclear('B13.flip expects a − c < 0')
    return IntervalV(lin(level, inp))


def double(level, inp):
    return IntervalV(double_set(inp))


def notation(level, inp):
    k = inp['kind']
    if k == 'ray':
        return IntervalV(solve_set(x, inp['op'], num(inp['k'])))
    if k == 'rev':
        return IntervalV(solve_set(num(inp['k']), inp['op'], x))
    if k in ('box', 'volt'):
        s = solve_set(num(inp['lo']), inp['op1'], x).intersect(solve_set(x, inp['op2'], num(inp['hi'])))
        return IntervalV(s)
    if k == 'words':
        op = {'atLeast': '>=', 'atMost': '<=', 'more': '>', 'less': '<'}[inp['w']]
        return IntervalV(solve_set(x, op, num(inp['k'])))
    raise Unclear(f'kind {k}')


def integers_in(s):
    if s.measure == oo or s.is_empty:
        raise Unclear(f'set {s} not bounded')
    lo, hi = s.inf, s.sup
    return [Integer(n) for n in range(int(floor(lo)) - 1, int(ceiling(hi)) + 2) if s.contains(n)]


def integers(level, inp):
    return integers_in(double_set(inp))


def number_line(level, inp):
    f = inp['form']
    if f == 'ray':
        return IntervalV(solve_set(x, inp['op'], num(inp['k'])))
    if f == 'solve':
        return IntervalV(solve_set(num(inp['a']) * x + num(inp['b']), inp['op'], num(inp['c'])))
    if f == 'box':
        s = solve_set(num(inp['lo']), inp['op1'], x).intersect(solve_set(x, inp['op2'], num(inp['hi'])))
        return IntervalV(s)
    if f == 'solvebox':
        return IntervalV(double_set(inp))
    raise Unclear(f'form {f}')


def fp_list(level, inp):
    p, q, s, t = (num(inp[k]) for k in 'pqst')
    st = solve_set(p - q * x, inp['op'], s * x - t)
    pos = [n for n in integers_in(st.intersect(Interval(1, 10 ** 6)))]
    return {'value': pos, 'steps': [('B13.solve', IntervalV(st)), ('B13.flip', IntervalV(st)),
                                    ('B13.integers', pos)]}


REGISTRY = {
    'B13.solve': solve_,
    'B13.flip': flip,
    'B13.double': double,
    'B13.notation': notation,
    'B13.integers': integers,
    'B13.number-line': number_line,
    'B13.fp-list': fp_list,
}
