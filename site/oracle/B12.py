"""Oracle for B12 Linear equations (Topic Map B12 + data/specs/B12.md)."""
from sympy import Symbol, solve, Integer, expand, Poly
from common import R, num, lcm, Unclear
from alg import ExprV, P


def side(items, V):
    tot = Integer(0)
    for it in items:
        inner = sum((num(t['c']) * (V if t['m'] else 1) for t in it['in']), Integer(0))
        if any(t['m'] and t['m'] != str(V) for t in it['in']):
            raise Unclear(f'term letter {it} != {V}')
        tot += num(it['k']) * inner / int(it['d'])
    return tot


def items_eq(level, inp):
    V = Symbol(inp['v'])
    e = expand(side(inp['l'], V) - side(inp['r'], V))
    p = Poly(e, V)
    if p.degree() != 1:
        raise Unclear(f'not linear: {e}')
    a, b = p.coeff_monomial(V), p.coeff_monomial(1)
    return -b / a


def one_step(level, inp):
    f, a, b = inp['form'], num(inp['a']), num(inp['b'])
    if f == 'add':
        return b - a
    if f == 'sub':
        return b + a
    if f == 'mul':
        return b / a
    if f == 'div':
        return a * b
    raise Unclear(f'form {f}')


def form_solve(level, inp):
    x = Symbol('x')
    kind, e = inp['kind'], [p * x + q for p, q in inp['e']]
    if kind in ('line', 'tri'):
        eq = sum(e) - 180
    elif kind == 'point':
        eq = sum(e) - 360
    elif kind == 'rect':
        eq = 2 * (e[0] + e[1]) - num(inp['P'])
    else:
        raise Unclear(f'kind {kind}')
    xs = solve(eq, x)
    if len(xs) != 1:
        raise Unclear('no unique x')
    xv = R(xs[0])
    vals = [ei.subs(x, xv) for ei in e]
    ask = inp['ask']
    if ask == 'x':
        return xv
    if ask == 'largest':
        return max(vals)
    if ask == 'smallest':
        return min(vals)
    if ask == 'length':
        return vals[0]
    if ask == 'width':
        return vals[1]
    raise Unclear(f'ask {ask}')


REARR = {
    'VIR-R': 'V/I', 'VIR-I': 'V/R', 'PVI-I': 'P/V', 'Fma-a': 'F/m', 'QIt-t': 'Q/I', 'abc-b': 'a - c',
    'vuat-t': '(v - u)/a', 'vuat-u': 'v - a*t', 'ymxc-x': '(y - c)/m', 'VEIr-r': '(E - V)/I',
    'P2l2w-w': '(P - 2*l)/2', 'Abh-h': '2*A/b', 'FC-C': '5*(F - 32)/9', 'P2lw-l': '(P - 2*w)/2',
    'Atrap-h': '2*A/(a + b)', 'suvt-t': '2*s/(u + v)', 'PI2R-I': 'sqrt(P/R)', 'PI2R-R': 'P/I^2',
    'Apir2-r': 'sqrt(A/pi)', 'Emv2-v': 'sqrt(2*E/m)', 'PV2R-V': 'sqrt(P*R)', 'sat2-t': 'sqrt(2*s/a)',
}


def rearrange(level, inp):
    i = inp['id']
    if i not in REARR:
        raise Unclear(f'formula id {i}')
    return ExprV(P(REARR[i]), 'any')


def fp_fractions(level, inp):
    p, a, b, s, c, d, e = (inp[k] for k in ('p', 'a', 'b', 's', 'c', 'd', 'e'))
    x = Symbol('x')
    D = lcm(b, d)
    lhs = expand(D * ((p * x + a) / R(b) + s * (p * x + c) / R(d)))
    A, B = lhs.coeff(x, 1), lhs.coeff(x, 0)
    sol = solve(lhs - D * e, x)
    if len(sol) != 1:
        raise Unclear('no unique solution')
    return {'value': R(sol[0]), 'steps': [('A3.common-denom', D), ('B12.fractions', D * e),
                                         ('B12.brackets', B), ('B12.both-sides', R(sol[0]))]}


REGISTRY = {
    'B12.one-step': one_step,
    'B12.two-step': items_eq,
    'B12.both-sides': items_eq,
    'B12.brackets': items_eq,
    'B12.fractions': items_eq,
    'B12.form-solve': form_solve,
    'B12.rearrange': rearrange,
    'B12.fp-fractions': fp_fractions,
}
