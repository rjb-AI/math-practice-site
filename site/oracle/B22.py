"""Oracle for B22 Modulus equations and inequalities (Topic Map B22 + data/specs/B22.md).

Solved by the two-case method (inside of |…| ≥ 0 or < 0), each candidate checked in the
original equation; intervals from the case analysis of |u| < R / |u| > R."""
from sympy import Interval, Union, oo
from common import R, num, Unclear
from alg import IntervalV


def lin_root(a, b):
    """root of a·x + b = 0, or None."""
    return None if a == 0 else -b / a


def mod_eq(level, inp):
    f = inp['form']
    g = lambda k: num(inp[k])
    if f == 'basic':
        k, p, q, m, c = g('k'), g('p'), g('q'), g('m'), g('c')
        lhs = lambda t: k * abs(p * t + q) + m
        rhs = lambda t: c
        cands = [lin_root(k * p, k * q + m - c), lin_root(-k * p, -k * q + m - c)]
    elif f == 'abs1':
        p, q, r, s = g('p'), g('q'), g('r'), g('s')
        lhs = lambda t: abs(p * t + q)
        rhs = lambda t: r * t + s
        cands = [lin_root(p - r, q - s), lin_root(p + r, q + s)]
    elif f == 'abs2':
        p, q, r, s = g('p'), g('q'), g('r'), g('s')
        lhs = lambda t: abs(p * t + q)
        rhs = lambda t: abs(r * t + s)
        cands = [lin_root(p - r, q - s), lin_root(p + r, q + s)]
    else:
        raise Unclear(f'form {f}')
    sol = sorted({t for t in cands if t is not None and lhs(t) == rhs(t)})
    return sol if sol else 'no solution'


def mod_set(inp, less):
    strict = inp['strict']
    if 'ctx' in inp:
        a, d = num(inp['a']), num(inp['d'])
        if d <= 0:
            raise Unclear('d <= 0')
        lo, hi, dec = a - d, a + d, True
    else:
        k, p, q, m, c = (num(inp[v]) for v in 'kpqmc')
        Rr = (c - m) / k
        if Rr <= 0 or k <= 0:
            raise Unclear(f'R = {Rr}, k = {k}')
        e1, e2 = (-Rr - q) / p, (Rr - q) / p
        lo, hi, dec = min(e1, e2), max(e1, e2), False
    if less:
        st = Interval(lo, hi, strict, strict)
    else:
        st = Union(Interval(-oo, lo, True, strict), Interval(hi, oo, strict, True))
    return IntervalV(st, dec_ok=dec)


def mod_less(level, inp):
    return mod_set(inp, True)


def mod_greater(level, inp):
    return mod_set(inp, False)


def mod_graph(level, inp):
    c, p, q, k, x0 = (num(inp[v]) for v in ('c', 'p', 'q', 'k', 'x0'))
    return {'a': [-q / p, k], 'b': [x0, c * abs(p * x0 + q) + k]}


def fp_shaft(level, inp):
    v = mod_set({'ctx': 0, 'a': inp['a'], 'd': inp['d'], 'strict': inp['strict']}, True)
    return {'value': v, 'steps': [('B22.mod-less', v)]}


REGISTRY = {
    'B22.mod-eq': mod_eq,
    'B22.mod-less': mod_less,
    'B22.mod-greater': mod_greater,
    'B22.mod-graph': mod_graph,
    'B22.fp-shaft': fp_shaft,
}
