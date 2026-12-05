"""Oracle for B14 Straight-line graphs (Topic Map B14 + data/specs/B14.md)."""
from sympy import Symbol
from common import R, num, Unclear
from alg import TemplExprV, DecV, X, canon_num


def grad(A, B):
    xa, ya, xb, yb = num(A[0]), num(A[1]), num(B[0]), num(B[1])
    if xa == xb:
        raise Unclear('vertical line')
    return (yb - ya) / (xb - xa)


def gradient_2pts(level, inp):
    return grad(inp['A'], inp['B'])


def rate(level, inp):
    g = grad(inp['A'], inp['B'])
    if g <= 0:
        raise Unclear(f'spec violation: gradient {g}, but data/specs/B14.md says it is always positive')
    return DecV(g, sf=3)


def mc(inp):
    f = inp['form']
    g = lambda k: num(inp[k])
    if f in ('ymxc', 'ycmx'):
        return g('m'), g('c')
    if f == 'ay':
        return g('b') / g('a'), g('k') / g('a')
    if f == 'std':
        return -g('a') / g('b'), g('k') / g('b')
    if f == 'zero':
        return -g('a') / g('b'), -g('k') / g('b')
    if f == 'point':
        p0, p1 = num(inp['p'][0]), num(inp['p'][1])
        return g('m'), p1 - g('m') * p0
    raise Unclear(f'form {f}')


def m_and_c(level, inp):
    m, c = mc(inp)
    return {'boxes': [m, c]}


def line(m, c):
    return TemplExprV(m * X + c, [canon_num(m), canon_num(c)], 'y = _x + _')


def point_gradient(level, inp):
    m = num(inp['m'])
    x1, y1 = num(inp['P'][0]), num(inp['P'][1])
    return line(m, y1 - m * x1)


def two_points(level, inp):
    m = grad(inp['A'], inp['B'])
    return line(m, num(inp['A'][1]) - m * num(inp['A'][0]))


def intercepts(level, inp):
    f = inp['form']
    if f == 'ymxc':
        m, c = num(inp['m']), num(inp['c'])
        return [[-c / m, 0], [0, c]]
    if f == 'std':
        a, b, k = num(inp['a']), num(inp['b']), num(inp['k'])
        return [[k / a, 0], [0, k / b]]
    raise Unclear(f'form {f}')


def parallel_perp(level, inp):
    f = inp['form']
    if f == 'ymxc':
        m0 = num(inp['m'])
    elif f == 'std':
        m0 = -num(inp['a']) / num(inp['b'])
    elif f == 'two':
        m0 = grad(inp['A'], inp['B'])
    else:
        raise Unclear(f'form {f}')
    if inp['rel'] == 'parallel':
        return m0
    if m0 == 0:
        raise Unclear('perpendicular to a horizontal line')
    return -1 / m0


def plot_line(level, inp):
    f = inp['form']
    if f in ('ymxc',) or 'xs' in inp:
        m, c = num(inp['m']), num(inp['c'])
        x0, x1 = (num(v) for v in inp['xs'])
        return {'a': [x0, m * x0 + c], 'b': [x1, m * x1 + c]}
    if f == 'std':
        a, b, k = num(inp['a']), num(inp['b']), num(inp['k'])
        return {'a': [0, k / b], 'b': [k / a, 0]}
    raise Unclear(f'form {f}')


def fp_perpendicular(level, inp):
    m, c = mc(inp)
    mp = -1 / m
    x1, y1 = num(inp['P'][0]), num(inp['P'][1])
    c2 = y1 - mp * x1
    return {'value': line(mp, c2), 'steps': [('B14.m-and-c', [m, c]), ('B14.parallel-perp', mp),
                                             ('B14.point-gradient', line(mp, c2))]}


REGISTRY = {
    'B14.gradient-2pts': gradient_2pts,
    'B14.gradient-graph': gradient_2pts,
    'B14.rate': rate,
    'B14.m-and-c': m_and_c,
    'B14.point-gradient': point_gradient,
    'B14.two-points': two_points,
    'B14.intercepts': intercepts,
    'B14.parallel-perp': parallel_perp,
    'B14.plot-line': plot_line,
    'B14.fp-perpendicular': fp_perpendicular,
}
