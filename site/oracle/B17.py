"""Oracle for B17 Factorising (Topic Map B17 + data/specs/B17.md)."""
from sympy import Symbol, expand, Integer, Mul
from common import R, Unclear
from alg import ExprV, TemplExprV, bracket_form, X, tex

Y = Symbol('y')


def U(two):
    return Y if two else Integer(1)


def bx(v):
    """Box text for a term like -3*y, 9*y^2, 5 (math.js text)."""
    return tex(v).replace(' ', '')


def T(value, boxes, pattern):
    return TemplExprV(value, [bx(b) for b in boxes], pattern,
                      form=lambda gb, p=pattern: bracket_form(p, gb))


def quad_a1(level, inp):
    p, q, u = inp['p'], inp['q'], U(inp.get('two'))
    v = expand(X ** 2 + (p + q) * X * u + p * q * u ** 2)
    return T(v, [p * u, q * u], '(x + _)(x + _)')


def quad_a(level, inp):
    a, b, c, d, u = inp['a'], inp['b'], inp['c'], inp['d'], U(inp.get('two'))
    v = expand((a * X + b * u) * (c * X + d * u))
    return T(v, [a, b * u, c, d * u], '(_x + _)(_x + _)')


def dots(level, inp):
    a, b, u = inp['a'], inp['b'], U(inp.get('two'))
    v = expand(a ** 2 * X ** 2 - b ** 2 * u ** 2)
    return T(v, [a, b * u, a, b * u], '(_x + _)(_x − _)')


def perfect(level, inp):
    a, b, u = inp['a'], inp['b'], U(inp.get('two'))
    v = expand((a * X + b * u) ** 2)
    return T(v, [a, b * u], '(_x + _)²')


def cubes(level, inp):
    a, b, u = inp['a'], inp['b'], U(inp.get('two'))
    v = expand(a ** 3 * X ** 3 + b ** 3 * u ** 3)
    return T(v, [a, b * u, a ** 2, -a * b * u, b ** 2 * u ** 2], '(_x + _)(_x² + _x + _)')


def grouping(level, inp):
    a, b, c, d = inp['a'], inp['b'], inp['c'], inp['d']
    if inp['kind'] == 'xy':
        Uu, V = X, Y
    elif inp['kind'] == 'x2':
        Uu, V = X ** 2, X
    else:
        raise Unclear('kind')
    terms4 = [a * c * Uu * V, a * d * Uu, b * c * V, b * d]
    shown = sum(terms4[i] for i in inp['order'])
    v = expand((a * Uu + b) * (c * V + d))
    assert expand(shown - v) == 0
    return T(v, [a * Uu, b, c * V, d], '(_ + _)(_ + _)')


def terms(ts):
    return sum(Integer(c) * X ** xp * Y ** yp for c, xp, yp in ts)


def fully(level, inp):
    k, xp, yp = inp['k'], inp['xp'], inp['yp']
    v = k * X ** xp * Y ** yp
    for f in inp['fs']:
        v *= terms(f)
    return ExprV(expand(v), 'factored')


def fp_fully(level, inp):
    k, a, b, v = inp['k'], inp['a'], inp['b'], inp['v']
    V = X if v == 'x' else Y
    expr = expand(k * V * (a ** 2 * X ** 2 - b ** 2))
    s1 = TemplExprV(expr, [bx(k * V), bx(a ** 2 * X ** 2), str(-b ** 2)], '_(_ + _)',
                    form=lambda gb: bracket_form('_(_ + _)', gb))
    s2 = TemplExprV(a ** 2 * X ** 2 - b ** 2, [str(a), str(b), str(a), str(b)], '(_x + _)(_x − _)',
                    form=lambda gb: bracket_form('(_x + _)(_x − _)', gb))
    s3 = ExprV(expr, 'factored')
    return {'value': s3, 'steps': [('B11.common-factor', s1), ('B17.dots', s2), ('B17.fully', s3)]}


REGISTRY = {
    'B17.quad-a1': quad_a1,
    'B17.quad-a': quad_a,
    'B17.dots': dots,
    'B17.perfect-square': perfect,
    'B17.cubes': cubes,
    'B17.grouping': grouping,
    'B17.fully': fully,
    'B17.fp-fully': fp_fully,
}
