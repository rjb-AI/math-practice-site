"""Oracle for B15 Simultaneous linear equations (Topic Map B15 + data/specs/B15.md)."""
from sympy import Matrix, Rational
from common import R, num, Unclear


def std(E):
    f = E['f']
    if f == 'std':
        return R(E['a']), R(E['b']), R(E['c'])
    if f == 'y':
        return -num(E['m']), R(1), num(E['k'])
    if f == 'x':
        return R(1), -num(E['m']), num(E['k'])
    if f == 'ry':
        return -num(E['m']), num(E['a']), num(E['k'])
    if f == 'rx':
        return num(E['a']), -num(E['m']), num(E['k'])
    raise Unclear(f'equation form {f!r}')


def solve2(r1, r2):
    a1, b1, c1 = r1
    a2, b2, c2 = r2
    det = a1 * b2 - a2 * b1
    if det == 0:
        raise Unclear('no unique solution')
    return [(c1 * b2 - c2 * b1) / det, (a1 * c2 - a2 * c1) / det]


def pair(level, inp):
    E1, E2 = inp['eqs']
    return solve2(std(E1), std(E2))


def graphical(level, inp):
    X, Y = R(inp['X']), R(inp['Y'])
    m0, m1 = num(inp['m'][0]), num(inp['m'][1])
    if m0 == m1:
        raise Unclear('parallel lines')
    # each line through (X, Y): solve the two y = m x + k equations independently
    k0, k1 = Y - m0 * X, Y - m1 * X
    return solve2((-m0, R(1), k0), (-m1, R(1), k1))


def special(level, inp):
    (a1, b1, c1), (a2, b2, c2) = std(inp['eqs'][0]), std(inp['eqs'][1])
    if a1 * b2 - a2 * b1 != 0:
        return 'one solution'
    M = Matrix([[a1, b1, c1], [a2, b2, c2]])
    return 'infinitely many solutions' if M.rank() == 1 else 'no solution'


def form(level, inp):
    return solve2((R(inp['a']), R(inp['b']), R(inp['P'])), (R(inp['c']), R(inp['d']), R(inp['Q'])))


def three(level, inp):
    rows = inp['eqs']
    A = Matrix([[R(r[0]), R(r[1]), R(r[2])] for r in rows])
    b = Matrix([R(r[3]) for r in rows])
    if A.det() == 0:
        raise Unclear('singular system')
    return list(A.LUsolve(b))


def fp_loops(level, inp):
    (a, b, c), (d, f, g) = inp['e']
    v = solve2((R(a), R(b), R(c)), (R(d), R(f), R(g)))
    return {'value': v, 'steps': [('B15.elimination', v)]}


REGISTRY = {
    'B15.substitution': pair,
    'B15.elimination': pair,
    'B15.graphical': graphical,
    'B15.special': special,
    'B15.form': form,
    'B15.three-unknowns': three,
    'B15.fp-loops': fp_loops,
}
