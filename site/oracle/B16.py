"""Oracle for B16 Expanding and dividing polynomials (Topic Map B16 + data/specs/B16.md)."""
from sympy import Symbol, expand, div, Poly, Integer
from common import R, Unclear
from alg import ExprV, X

Y = Symbol('y')


def terms(ts):
    return sum(Integer(c) * X ** xp * Y ** yp for c, xp, yp in ts)


def add_sub(level, inp):
    p, q = terms(inp['p']), terms(inp['q'])
    op = inp['op'].replace('−', '-')
    v = p + q if op == '+' else p - q if op == '-' else None
    if v is None:
        raise Unclear(f'op {op}')
    return ExprV(expand(v), 'collected')


def double(level, inp):
    a, b, c, d = inp['f']
    u = Y if inp.get('two') else 1
    return ExprV(expand((a * X + b * u) * (c * X + d * u)), 'expanded')


def special_val(kind, a, b, two):
    u = Y if two else 1
    if kind == 'sq+':
        return expand((a * X + b * u) ** 2)
    if kind == 'sq-':
        return expand((a * X - b * u) ** 2)
    if kind == 'diff':
        return expand((a * X + b * u) * (a * X - b * u))
    raise Unclear(f'kind {kind}')


def special(level, inp):
    return ExprV(special_val(inp['kind'], inp['a'], inp['b'], inp.get('two')), 'expanded')


def triple(level, inp):
    v = 1
    for a, b in inp['f']:
        v *= a * X + b
    f = inp['f']
    if inp.get('form') == 'sq' and f[0] != f[1]:
        raise Unclear('form sq but f[0] != f[1]')
    if inp.get('form') == 'cube' and not (f[0] == f[1] == f[2]):
        raise Unclear('form cube but brackets differ')
    return ExprV(expand(v), 'expanded')


def long_division(level, inp):
    n = Poly(inp['num'], X)
    d = Poly(inp['den'], X)
    q, r = div(n, d)
    dq = q.degree()
    qc = [q.coeff_monomial(X ** k) for k in range(dq, -1, -1)]
    rdeg = d.degree() - 1
    rc = [r.coeff_monomial(X ** k) for k in range(rdeg, -1, -1)]
    qpat = {2: '_x² + _x + _', 1: '_x + _', 3: '_x³ + _x² + _x + _', 0: '_'}[dq]
    rpat = '_' if rdeg == 0 else '_x + _'
    return {'boxes': qc + rc, 'pattern': f'quotient {qpat}, remainder {rpat}'}


def fp_expand(level, inp):
    a, b, c, d = inp['f']
    p, e = inp['g']
    s1 = expand((a * X + b) * (c * X + d))
    if inp['kind'] == 'sq':
        s2 = expand((p * X + e) ** 2)
    elif inp['kind'] == 'diff':
        s2 = expand((p * X + abs(e)) * (p * X - abs(e)))
    else:
        raise Unclear('kind')
    s3 = expand(s1 - s2)
    return {'value': ExprV(s3, 'collected'),
            'steps': [('B16.double-brackets', ExprV(s1, 'expanded')),
                      ('B16.special-products', ExprV(s2, 'expanded')),
                      ('B16.add-sub', ExprV(s3, 'collected'))]}


REGISTRY = {
    'B16.add-sub': add_sub,
    'B16.double-brackets': double,
    'B16.special-products': special,
    'B16.triple-brackets': triple,
    'B16.long-division': long_division,
    'B16.fp-expand': fp_expand,
}
