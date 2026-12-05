"""Oracle for B19 Quadratic inequalities and non-linear simultaneous equations
(Topic Map B19 + data/specs/B19.md)."""
from sympy import Symbol, Poly, roots, expand, Integer, gcd_list, Lt, Le, Gt, Ge, solve_univariate_inequality
from common import R, num, Unclear
from alg import IntervalV, ExprV, UList, X, norm_rel

xr = Symbol('x', real=True)
REL = {'<': Lt, '<=': Le, '>': Gt, '>=': Ge}


def ineq(expr, op):
    return solve_univariate_inequality(REL[norm_rel(op)](expr.subs(X, xr), 0), xr, relational=False)


def quad_ineq(level, inp):
    s = inp['s']
    (p1, q1), (p2, q2) = inp['f']
    Q = s * (p1 * X - q1) * (p2 * X - q2)
    if inp.get('form') == 'ball':
        if not (s == -5 and p1 == p2 == 1):
            raise Unclear('ball form with s != -5 or p != 1')
    return IntervalV(ineq(Q, inp['op']))


def quad_ineq_graph(level, inp):
    a, r1, r2, k = inp['a'], inp['r1'], inp['r2'], inp['k']
    f = a * (X - r1) * (X - r2) + k
    return IntervalV(ineq(f - k, inp['op']))


def real_roots(e):
    p = Poly(expand(e), X)
    rs = roots(p)
    if sum(rs.values()) != p.degree():
        raise Unclear(f'roots of {e} not all found')
    out = [r for r in rs if r.is_real]
    if any(not r.is_Rational for r in out):
        raise Unclear(f'irrational intersection for {e}')
    return sorted(out)


def line_quadratic(level, inp):
    a, b, c, m, k = (inp[x] for x in 'abcmk')
    xs = real_roots(a * X ** 2 + b * X + c - (m * X + k))
    return [[x, m * x + k] for x in xs]


def circle_pts(R2, m, k):
    xs = real_roots(X ** 2 + (m * X + k) ** 2 - R2)
    return [[x, m * x + k] for x in xs]


def line_circle(level, inp):
    if inp.get('form') == 'sum' and inp['m'] != -1:
        raise Unclear('form sum but m != -1')
    return circle_pts(inp['R2'], inp['m'], inp['k'])


def tangency(level, inp):
    cv = inp['curve']
    if cv == 'quad':
        a, b, c, m, k = (inp[x] for x in 'abcmk')
        n = len(set(Poly(expand(a * X ** 2 + b * X + c - m * X - k), X).real_roots()))
    elif cv == 'circle':
        n = len(set(Poly(expand(X ** 2 + (inp['m'] * X + inp['k']) ** 2 - inp['R2']), X).real_roots()))
    elif cv == 'findk':
        b, c, m = inp['b'], inp['c'], inp['m']
        # k such that x^2 + (b - m) x + (c - k) has one repeated root
        K = Symbol('K')
        ks = [z for z in roots(Poly((b - m) ** 2 - 4 * (c - K), K))]
        if len(ks) != 1 or not ks[0].is_Integer:
            raise Unclear(f'k = {ks}')
        return str(ks[0])
    else:
        raise Unclear(f'curve {cv}')
    return ['does not meet', 'touches at one point', 'crosses at two points'][n]


def fp_line_circle(level, inp):
    R2, m, k = inp['R2'], inp['m'], inp['k']
    q = expand(X ** 2 + (m * X + k) ** 2 - R2)
    co = Poly(q, X).all_coeffs()
    g = gcd_list(co)
    q1 = expand(q / g)
    if Poly(q1, X).LC() < 0:
        q1 = -q1  # not expected: leading coefficient 1 + m² > 0
    pts = circle_pts(R2, m, k)
    if len(pts) != 2:
        raise Unclear('expected two points')
    xs = [p[0] for p in pts]
    return {'value': pts, 'steps': [('B19.line-circle', ExprV(q1, 'expanded')),
                                    ('B18.factor-solve', UList(xs)),
                                    ('B11.substitute', pts[0][1]), ('B11.substitute', pts[1][1])]}


REGISTRY = {
    'B19.quad-ineq': quad_ineq,
    'B19.quad-ineq-graph': quad_ineq_graph,
    'B19.line-quadratic': line_quadratic,
    'B19.line-circle': line_circle,
    'B19.tangency': tangency,
    'B19.fp-line-circle': fp_line_circle,
}
