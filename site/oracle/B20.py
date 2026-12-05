"""Oracle for B20 Algebraic fractions (Topic Map B20 + data/specs/B20.md)."""
from sympy import Symbol, Poly, roots, expand, Integer, together, cancel, fraction, sympify, numer, denom, factor
from common import R, num, Unclear
from alg import ExprV, TemplExprV, DecV, UList, X, bracket_form, canon_num


def operand(o):
    top = Integer(o['kt'])
    for p, q in o['top']:
        top *= p * X + q
    bot = Integer(o['kb'])
    for p, q in o['bot']:
        bot *= p * X + q
    if bot == 0:
        raise Unclear('zero bottom')
    return top / bot


def simp(e):
    return ExprV(cancel(together(e)), 'one-fraction')


def simplify_(level, inp):
    return simp(operand(inp['o']))


def mult_div(level, inp):
    a, b = operand(inp['a']), operand(inp['b'])
    op = inp['op']
    if op == '*':
        return simp(a * b)
    if op == '/':
        return simp(a / b)
    raise Unclear(f'op {op}')


def add_sub(level, inp):
    ts = [operand(o) for o in inp['terms']]
    v = ts[0]
    for op, t in zip(inp['ops'], ts[1:]):
        v = v + t if op == '+' else v - t if op == '-' else None
        if v is None:
            raise Unclear(f'op {op}')
    return simp(v)


def solutions(lhs, rhs, excluded):
    """Real rational solutions of lhs = rhs (rational functions), excluding bottom zeros."""
    e = together(lhs - rhs)
    n, d = fraction(e)
    n = expand(n)
    if n == 0:
        raise Unclear('identity')
    p = Poly(n, X)
    rs = roots(p)
    if sum(rs.values()) != p.degree():
        raise Unclear(f'roots of {n} not all found')
    out = []
    for r in rs:
        if not r.is_real:
            continue
        if not r.is_Rational:
            raise Unclear(f'irrational root {r}')
        if r in excluded or d.subs(X, r) == 0:
            continue
        # check in the original equation
        if cancel(lhs.subs(X, r) - rhs.subs(X, r)) != 0:
            continue
        out.append(r)
    return sorted(set(out))


def solve_(level, inp):
    f = inp['form']
    if f == 'num':
        t0, t1 = inp['t']
        lhs0 = (t0['a'] * X + t0['b']) / Integer(t0['m'])
        lhs1 = (t1['a'] * X + t1['b']) / Integer(t1['m'])
        lhs = lhs0 + lhs1 if inp['op'] == '+' else lhs0 - lhs1
        rhs, ex = Integer(inp['k']), []
    elif f == 'letter':
        lhs = Integer(inp['a']) / X + Integer(inp['b']) / (inp['c'] * X)
        rhs, ex = Integer(inp['k']), [0]
    elif f == 'recip':
        lhs, rhs, ex = Integer(inp['a']) / X, X - inp['b'], [0]
    elif f == 'two':
        A, B, C, p, q = (inp[k] for k in 'ABCpq')
        lhs, rhs, ex = A / (X - p) + B / (X - q), Integer(C), [p, q]
    elif f == 'false':
        B, C, p, q = (inp[k] for k in 'BCpq')
        lhs, rhs, ex = X / (X - p) + B / (X - q), C / ((X - p) * (X - q)), [p, q]
    else:
        raise Unclear(f'form {f}')
    sol = solutions(lhs, rhs, ex)
    if not sol:
        raise Unclear('no valid solution (spec has no "no solution" special for B20.solve)')
    return sol


def par(*rs):
    return 1 / sum(R(1) / r for r in rs)


def resistors(level, inp):
    k = inp['kind']
    if k == 'two':
        v = par(*[num(r) for r in inp['r']])
    elif k == 'find':
        Rt, r1 = num(inp['R']), num(inp['r1'])
        v = 1 / (1 / Rt - 1 / r1)
        if v <= 0:
            raise Unclear('negative resistor')
    elif k == 'three':
        v = par(*[num(r) for r in inp['r']])
    elif k == 'sp':
        r = [num(x) for x in inp['r']]
        v = r[0] + par(r[1], r[2])
    elif k == 'ps':
        r = [num(x) for x in inp['r']]
        v = par(r[0] + r[1], r[2])
    else:
        raise Unclear(f'kind {k}')
    return DecV(v, sf=3)


def fp_solve(level, inp):
    A, B, C, p, q = (inp[k] for k in 'ABCpq')
    s1 = simp(A / (X - p) + B / (X - q))
    quad = expand(C * (X - p) * (X - q) - A * (X - q) - B * (X - p))
    sol = solutions(A / (X - p) + B / (X - q), Integer(C), [p, q])
    if len(sol) != 2:
        raise Unclear('expected two roots')
    boxes = []
    for r in sol:
        boxes += [str(r.q), str(-r.p)]
    pat = '(_x + _)(_x + _)'
    s2 = TemplExprV(quad, boxes, pat, form=lambda gb: bracket_form(pat, gb))
    return {'value': UList(sol), 'steps': [('B20.add-sub', s1), ('B17.quad-a', s2),
                                           ('B18.factor-solve', UList(sol)), ('B20.solve', UList(sol))]}


REGISTRY = {
    'B20.simplify': simplify_,
    'B20.mult-div': mult_div,
    'B20.add-sub': add_sub,
    'B20.solve': solve_,
    'B20.parallel-resistors': resistors,
    'B20.fp-solve': fp_solve,
}
