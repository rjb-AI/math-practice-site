"""Oracle for B21 Surds and fractional indices (Topic Map B21 + data/specs/B21.md)."""
from sympy import sqrt, Integer, Rational, igcd, factorint, expand, Symbol, Poly, roots, nsimplify, root
from common import R, num, apply_ops, Unclear
from alg import TemplExprV, surd_ok, P, X, canon_num


def frac_index(level, inp):
    vals = []
    for t in inp['terms']:
        b, n, d = num(t['b']), int(t['n']), int(t['d'])
        r = root(b, d)
        if not r.is_Rational:
            raise Unclear(f'{b} is not an exact {d}-th power')
        vals.append(r ** n)
    acc = vals[0]
    for op, v in zip(inp['ops'], vals[1:]):
        acc = acc * v if op == '*' else acc / v if op == '/' else acc + v if op == '+' else None
        if acc is None:
            raise Unclear(f'op {op}')
    return acc


def split(S):
    c, d = 1, 1
    for p, m in factorint(int(S)).items():
        c *= p ** (m // 2)
        d *= p ** (m % 2)
    return c, d


def ints_and_surds(pattern):
    def f(gb):
        k, pos = 0, []
        for i, ch in enumerate(pattern):
            if ch == '_':
                if pattern[i - 1:i] == '√':
                    pos.append(k)
                k += 1
        for i, b in enumerate(gb):
            v = P(b) if str(b).strip() else Integer(1)
            if not v.is_Integer:
                return f'box {b!r} not whole'
            if i in pos and not surd_ok(b):
                return f'surd box {b!r} not simplest'
        return None
    return f


def T(value, boxes, pattern, extra=None):
    base = ints_and_surds(pattern)

    def form(gb):
        return base(gb) or (extra(gb) if extra else None)
    return TemplExprV(value, [str(b) for b in boxes], pattern, form=form)


def surd_add(level, inp):
    m = inp['m']
    vals = []
    for t in inp['terms']:
        c, k = t['c'], t['k']
        if t['kind'] == 'r':
            vals.append(c * sqrt(k * k * m))
        elif t['kind'] == 'f':
            vals.append(Integer(c * k * m) / sqrt(m))
        else:
            raise Unclear('term kind')
    v = vals[0]
    for op, x in zip(inp['ops'], vals[1:]):
        v = v + x if op == '+' else v - x
    v = expand(v)
    co = expand(v / sqrt(m))
    if not co.is_Integer or co == 0:
        raise Unclear(f'sum {v} not a whole multiple of √{m}')
    return T(v, [co, m], '_√_')


def ab_sqrt(v):
    """Write v = A + B√n with n square-free; return (A, B, n)."""
    v = expand(v)
    A = Integer(0)
    surds = {}
    for t in v.as_ordered_terms():
        c, rest = t.as_coeff_Mul()
        if rest == 1:
            A += c
        else:
            n2 = rest ** 2
            if not n2.is_Integer:
                raise Unclear(f'term {t}')
            surds[int(n2)] = surds.get(int(n2), 0) + c
    surds = {k: c for k, c in surds.items() if c != 0}
    if len(surds) != 1:
        raise Unclear(f'{v} not A + B√n')
    (n, B), = surds.items()
    return A, B, n


def surd_mult(level, inp):
    k = inp['kind']
    if k == 'single':
        c, m, a, b = (inp[x] for x in ('c', 'm', 'a', 'b'))
        v = c * sqrt(m) * (a + b * sqrt(m))
    elif k == 'pair':
        m, a, b, c, d = (inp[x] for x in 'mabcd')
        v = (a + b * sqrt(m)) * (c + d * sqrt(m))
    elif k == 'square':
        m, a, b = (inp[x] for x in 'mab')
        v = (a + b * sqrt(m)) ** 2
    elif k == 'roots':
        p, q, s = inp['p'], inp['q'], inp['s']
        v = (sqrt(p) + s * sqrt(q)) ** 2
    else:
        raise Unclear(f'kind {k}')
    A, B, n = ab_sqrt(v)
    return T(expand(v), [A, B, n], '_ + _√_')


def rationalise(level, inp):
    k, b, c, a = inp['k'], inp['b'], inp['c'], inp['a']
    v = k * sqrt(b) / (c * sqrt(a))
    s, t = split(a * b)
    top, bot = k * s, c * a
    g = igcd(top, bot)
    top, bot = top // g, bot // g
    assert expand(Integer(top) * sqrt(t) / bot - v) == 0 or (v - Integer(top) * sqrt(t) / bot).equals(0)

    def extra(gb):
        tp, bt = int(P(gb[0] or '1')), int(P(gb[2] or '1'))
        if bt <= 0:
            return 'bottom not positive'
        if igcd(tp, bt) != 1:
            return 'common factor top and bottom'
        return None
    return T(v, [top, t, bot], '_√_ / _', extra)


def conj(p, q, a, s, b):
    N1, N2, D = p * a - q * s * b, q * a - p * s, a * a - s * s * b
    if D < 0:
        N1, N2, D = -N1, -N2, -D
    g = igcd(igcd(abs(N1), abs(N2)), D)
    return N1 // g, N2 // g, D // g


def rationalise_conj(level, inp):
    p, q, a, s, b = (inp[x] for x in 'pqasb')
    v = (p + q * sqrt(b)) / (a + s * sqrt(b))
    N1, N2, D = conj(p, q, a, s, b)
    w = (N1 + N2 * sqrt(b)) / Integer(D)
    if not (v - w).equals(0):
        raise Unclear('conjugate formula disagrees with direct value')

    def extra(gb):
        n1, n2, d = (int(P(x or '1')) for x in (gb[0], gb[1], gb[3]))
        if d <= 0:
            return 'bottom not positive'
        if igcd(igcd(abs(n1), abs(n2)), d) != 1:
            return 'common factor top and bottom'
        return None
    return T(v, [N1, N2, b, D], '(_ + _√_) / _', extra)


def radical_eq(level, inp):
    f = inp['form']
    g = lambda k: Integer(inp[k])
    if f == 'lin':
        L, Rr = sqrt(g('a') * X + g('b')), g('c')
    elif f == 'iso':
        L, Rr = sqrt(g('a') * X + g('b')) + g('d'), g('c')
    elif f == 'two':
        L, Rr = sqrt(g('a') * X + g('b')), sqrt(g('c') * X + g('e'))
    elif f == 'quad':
        L, Rr = sqrt(g('p') * X + g('q')), X - g('b')
    elif f == 'sum':
        L, Rr = sqrt(X + g('a')), sqrt(X) + 1
    else:
        raise Unclear(f'form {f}')
    # candidates: square (twice for sum) and test in the original
    cands = set()
    if f == 'sum':
        cands = {R((inp['a'] - 1) ** 2, 4)}
    elif f == 'two':
        a, b, c, e = inp['a'], inp['b'], inp['c'], inp['e']
        if a == c:
            raise Unclear('a = c')
        cands = {R(e - b, a - c)}
    else:
        if f == 'iso':
            poly = g('a') * X + g('b') - (g('c') - g('d')) ** 2
        elif f == 'lin':
            poly = g('a') * X + g('b') - g('c') ** 2
        else:
            poly = g('p') * X + g('q') - (X - g('b')) ** 2
        rs = roots(Poly(expand(poly), X))
        cands = {r for r in rs if r.is_real}
    sol = []
    for r in cands:
        if not r.is_Rational:
            raise Unclear(f'irrational candidate {r}')
        lv, rv = L.subs(X, r), Rr.subs(X, r)
        if any(arg.is_negative for arg in (lv - 0,)) and False:
            pass
        if not (lv.is_real and rv.is_real):
            continue
        if (lv - rv).equals(0):
            sol.append(r)
    if not sol:
        return 'no solution'
    return sorted(sol)


def fp_rationalise(level, inp):
    p, q, a, s, b = (inp[x] for x in 'pqasb')
    N1, N2, D = p * a - q * s * b, q * a - p * s, a * a - s * s * b
    if N1 % D or N2 % D:
        raise Unclear('D does not divide N1, N2')
    v = (p + q * sqrt(b)) / (a + s * sqrt(b))
    s2 = T(N1 + N2 * sqrt(b), [N1, N2, b], '_ + _√_')
    s3 = T(v, [N1 // D, N2 // D, b], '_ + _√_')
    return {'value': s3, 'steps': [('B21.rationalise-conj', Integer(D)), ('B21.surd-mult', s2),
                                   ('B21.rationalise-conj', s3)]}


REGISTRY = {
    'B21.frac-index': frac_index,
    'B21.surd-add': surd_add,
    'B21.surd-mult': surd_mult,
    'B21.rationalise': rationalise,
    'B21.rationalise-conj': rationalise_conj,
    'B21.radical-eq': radical_eq,
    'B21.fp-rationalise': fp_rationalise,
}
